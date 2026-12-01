import { describe, expect, it } from 'vitest';
import type { Decision, Note, Project, Workspace } from './types';
import * as W from './workspace';
import * as Pj from './projects';
import * as Pr from './projectCopyRun';
import { pspTree } from './psp';

const note = (id: string, extra: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...extra }) as Note;
const pj = (ws: Workspace, id: string): Project => ws.projects!.find((p) => p.id === id)!;
const patch = (ws: Workspace, id: string, x: Partial<Project>): Workspace => ({ ...ws, projects: ws.projects!.map((p) => (p.id === id ? { ...p, ...x } : p)) });

function setup(): { ws: Workspace; alt: string; neu: string } {
  let ws = { ...W.defaultWorkspace(), notes: [] } as Workspace;
  const a = Pj.addProject(ws, 'Alt', { start: '2026-11-30' })!;
  const b = Pj.addProject(a.ws, 'Neu', { start: '2027-01-04' })!;
  ws = patch(b.ws, a.id, {
    goals: [{ id: 'g1', text: 'Kunden gewinnen' }, { id: 'g2', text: 'Umsatz +10 %', parent: 'g1' }],
    docs: [{ id: 'd1', title: 'Pflichtenheft', state: 'released', version: '2.0' }],
    brief: { goal: 'Ein Werkzeug bauen' },
  } as Partial<Project>);
  ws = patch(ws, b.id, { goals: [{ id: 'h1', text: 'Alt bleibt' }] } as Partial<Project>);
  const d: Decision = { id: 'e1', title: 'Werkzeug', state: 'done', at: '2026-11-01T00:00:00.000Z', projectId: a.id, options: [{ id: 'o1', name: 'A' }], criteria: [] } as unknown as Decision;
  ws = {
    ...ws,
    decisions: [d],
    notes: [
      note('t1', { project: a.id, title: 'Planung', state: 'done' }),
      note('t2', { project: a.id, parent: 't1', title: 'Ziele klären' }),
      note('n1', { project: b.id, title: 'Start' }),
    ],
  } as Workspace;
  return { ws, alt: a.id, neu: b.id };
}
const ids = () => { let i = 0; return () => `k${++i}`; };

describe('F-260 Schritt 3: eine Regel für alles Übernehmen (V250)', () => {
  it('prüft gezogene Inhalte', () => {
    expect(Pr.isCopyPayload({ kind: 'rows', form: 'f1', ids: ['a'], from: 'p' })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'rows', ids: ['a'], from: 'p' })).toBe(false);
    expect(Pr.isCopyPayload({ kind: 'form', form: 'f1', mode: 'x', from: 'p' })).toBe(false);
    expect(Pr.isCopyPayload({ kind: 'brief', from: 'p' })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'böse', from: 'p' })).toBe(false);
  });

  it('Vorgänge: Probelauf und zweiter Lauf mit denselben Ids ergeben dasselbe; Rückgängig stellt alles her', () => {
    const { ws, neu } = setup();
    const a = Pr.runCopy(ws, { kind: 'tasks', ids: ['t1'], from: ws.projects![0].id }, neu, { now: 5, makeId: ids() })!;
    expect(a.made).toEqual(['k1', 'k2']);
    expect(a.info).toMatchObject({ kind: 'tasks', count: 1, total: 2 });
    let k = 0;
    const b = Pr.runCopy(ws, { kind: 'tasks', ids: ['t1'], from: ws.projects![0].id }, neu, { now: 5, makeId: () => a.made[k++] })!;
    expect(b.ws.notes!.map((n) => n.id)).toEqual(a.ws.notes!.map((n) => n.id));
    const u = Pr.copyUndoOf(ws, b.ws);
    expect(u.notes).toEqual(['k1', 'k2']);
    const back = Pr.revertCopy(b.ws, u);
    expect(back.notes!.map((n) => n.id)).toEqual(ws.notes!.map((n) => n.id));
    expect(pspTree(back, neu).map((x) => x.id)).toEqual(['n1']);
  });

  it('Formularzeilen und ganzes Formular (ersetzen) mit Rückgängig', () => {
    const { ws, alt, neu } = setup();
    const r = Pr.runCopy(ws, { kind: 'rows', form: 'docs', ids: ['d1'], from: alt }, neu, { now: 5, makeId: ids() });
    expect(r).not.toBeNull();
    if (r) {
      expect((pj(r.ws, neu).docs ?? []).length).toBe(1);
      const back = Pr.revertCopy(r.ws, Pr.copyUndoOf(ws, r.ws));
      expect(pj(back, neu).docs).toBeUndefined();
    }
    const f = Pr.runCopy(ws, { kind: 'form', form: 'goals', mode: 'replace', from: alt }, neu, { now: 5, makeId: ids() });
    expect(f).not.toBeNull();
    if (f) {
      expect(pj(f.ws, neu).goals!.some((g) => g.id === 'h1')).toBe(false);
      const back = Pr.revertCopy(f.ws, Pr.copyUndoOf(ws, f.ws));
      expect(pj(back, neu).goals).toEqual([{ id: 'h1', text: 'Alt bleibt' }]);
    }
  });

  it('Steckbrief, Entscheidung, Verschieben und gesperrtes Ziel', () => {
    const { ws, alt, neu } = setup();
    const s = Pr.runCopy(ws, { kind: 'brief', from: alt }, neu, { now: 5 })!;
    expect(pj(s.ws, neu).brief?.goal).toBe('Ein Werkzeug bauen');
    expect(pj(Pr.revertCopy(s.ws, Pr.copyUndoOf(ws, s.ws)), neu).brief).toBeUndefined();
    const d = Pr.runCopy(ws, { kind: 'decision', ids: ['e1'], from: alt }, neu, { now: 5, makeId: ids() })!;
    expect(d.ws.decisions!.find((x) => x.id === 'k1')!.projectId).toBe(neu);
    expect(Pr.revertCopy(d.ws, Pr.copyUndoOf(ws, d.ws)).decisions!.map((x) => x.id)).toEqual(['e1']);
    const m = Pr.runCopy(ws, { kind: 'move', ids: ['t1'], from: alt }, neu, { now: 5 })!;
    expect(m.ws.notes!.find((n) => n.id === 't2')!.project).toBe(neu);
    expect(m.ws.notes!.find((n) => n.id === 't1')!.state).toBe('done');
    const mb = Pr.revertCopy(m.ws, Pr.copyUndoOf(ws, m.ws));
    expect(mb.notes!.find((n) => n.id === 't2')!.project).toBe(alt);
    expect(pspTree(mb, alt).map((x) => x.id)).toEqual(['t1']);
    const locked = patch(ws, neu, { state: 'done' });
    expect(Pr.runCopy(locked, { kind: 'brief', from: alt }, neu)).toBeNull();
    expect(Pr.runCopy(ws, { kind: 'brief', from: alt }, alt)).toBeNull();
  });
});

describe('F-260 Schritt 3: Reducer (V250)', () => {
  it('projectCopyRun vergibt die Ids des Probelaufs, projectCopyRevert nimmt zurück', async () => {
    const { reducer } = await import('./useWorkspace');
    const { ws, alt, neu } = setup();
    const dry = Pr.runCopy(ws, { kind: 'decision', ids: ['e1'], from: alt }, neu, { now: 7 })!;
    const out = reducer(ws, { type: 'projectCopyRun', payload: { kind: 'decision', ids: ['e1'], from: alt }, target: neu, made: dry.made, at: 7 });
    expect(out.decisions!.map((d) => d.id)).toEqual(dry.ws.decisions!.map((d) => d.id));
    const back = reducer(out, { type: 'projectCopyRevert', undo: Pr.copyUndoOf(ws, dry.ws) });
    expect(back.decisions!.map((d) => d.id)).toEqual(['e1']);
  });
});
