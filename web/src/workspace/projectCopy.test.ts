import { describe, expect, it } from 'vitest';
import type { Note, Workspace } from './types';
import * as W from './workspace';
import * as Pj from './projects';
import * as Pc from './projectCopy';
import { pspTree } from './psp';

const note = (id: string, extra: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...extra }) as Note;

function setup(): { ws: Workspace; alt: string; neu: string } {
  let ws = { ...W.defaultWorkspace(), notes: [] } as Workspace;
  const a = Pj.addProject(ws, 'Alt', { start: '2026-11-30' })!;
  const b = Pj.addProject(a.ws, 'Neu', { start: '2027-01-04' })!;
  ws = {
    ...b.ws,
    notes: [
      note('s', { project: a.id, title: 'Planung' }),
      note('s1', { project: a.id, parent: 's', title: 'Ziele klären', duration: 3, effort: { plan: 8, actual: 6 }, state: 'done' }),
      note('s2', { project: a.id, parent: 's', title: 'Freigabe', milestone: true, after: [{ id: 's1', rel: 'EA' }, { id: 'x', rel: 'EA' }] }),
      note('x', { project: a.id, title: 'Außen', notBefore: '2026-12-01', due: '2026-12-04' }),
      note('n1', { project: b.id, title: 'Start' }),
    ],
  } as Workspace;
  return { ws, alt: a.id, neu: b.id };
}

describe('F-260 Kopieren zwischen Projekten (V245)', () => {
  it('kopiert einen PSP-Zweig mit Vermerk, setzt Ist-Werte zurück und lässt Vorgänger nach außen weg', () => {
    const { ws, alt, neu } = setup();
    let i = 0;
    const r = Pc.copyTasks(ws, ['s', 's1'], neu, { after: 'n1', now: 5, makeId: () => `c${++i}` })!;
    expect(r.top).toEqual(['c1']);
    expect(r.ids).toHaveLength(3);
    expect(r.dropped).toBe(1);
    const c1 = r.ws.notes!.find((n) => n.id === 'c2')!;
    expect(c1.project).toBe(neu);
    expect(c1.parent).toBe('c1');
    expect(c1.state).toBe('open');
    expect(c1.effort).toEqual({ plan: 8 });
    expect(c1.copiedFrom).toEqual({ project: alt, name: 'Alt', at: 5, note: 's1' });
    const c3 = r.ws.notes!.find((n) => n.id === 'c3')!;
    expect(c3.after).toEqual([{ id: 'c2', rel: 'EA' }]);
    expect(pspTree(r.ws, neu).map((x) => x.id)).toEqual(['n1', 'c1']);
    expect(pspTree(r.ws, neu)[1].children.map((x) => x.id)).toEqual(['c2', 'c3']);
    // Original unverändert
    expect(r.ws.notes!.find((n) => n.id === 's1')!.state).toBe('done');
    // Rückgängig
    const u = Pc.undoCopy(r.ws, r.ids);
    expect(u.notes!.map((n) => n.id)).toEqual(ws.notes!.map((n) => n.id));
    expect(pspTree(u, neu).map((x) => x.id)).toEqual(['n1']);
  });

  it('feste Termine werden zur Dauer; Ziel im eigenen Zweig wird abgelehnt', () => {
    const { ws, neu } = setup();
    const r = Pc.copyTasks(ws, ['x'], neu, { under: 'n1', now: 5, makeId: () => 'k' })!;
    const k = r.ws.notes!.find((n) => n.id === 'k')!;
    expect(k.notBefore).toBeUndefined();
    expect(k.due).toBeUndefined();
    expect(k.duration).toBe(4);
    expect(k.parent).toBe('n1');
    expect(Pc.copyTasks(ws, ['s'], neu, { after: 's1' })).toBeNull();
  });

  it('vergleicht zwei Projekte: gleich, anders, nur auf einer Seite', () => {
    const { ws, alt, neu } = setup();
    let i = 0;
    const r = Pc.copyTasks(ws, ['s'], neu, { makeId: () => `c${++i}` })!;
    let w = r.ws;
    w = { ...w, notes: w.notes!.map((n) => (n.id === 'c2' ? { ...n, duration: 5 } : n)) };
    const v = Pc.compareTasks(w, alt, neu);
    expect(v.a.get('s')!.mark).toBe('same');
    expect(v.a.get('s1')!.mark).toBe('diff');
    expect(v.a.get('s1')!.diff.duration).toBe('5');
    expect(v.b.get('c2')!.diff.duration).toBe('3');
    expect(v.onlyA).toEqual(['x']);
    expect(v.onlyB).toEqual(['n1']);
  });
});

describe('F-260 Schritt 3: Übernehmen über den Workspace (V249)', () => {
  it('reducer legt mit den vorab vergebenen Ids genau dieselben Kopien an, Rückgängig nimmt sie wieder heraus', async () => {
    const { reducer } = await import('./useWorkspace');
    const { ws, neu } = setup();
    const dry = Pc.copyTasks(ws, ['s'], neu, { after: 'n1', now: 7 })!;
    const out = reducer(ws, { type: 'projectCopyTasks', ids: ['s'], target: neu, after: 'n1', made: dry.ids, at: 7 });
    const made = out.notes!.filter((n) => n.copiedFrom).map((n) => n.id).sort();
    expect(made).toEqual([...dry.ids].sort());
    expect(out.notes!.find((n) => n.id === dry.top[0])!.title).toBe('Planung');
    const back = reducer(out, { type: 'projectCopyUndo', ids: dry.ids });
    expect(back.notes!.length).toBe(ws.notes!.length);
    expect(back.notes!.some((n) => n.copiedFrom)).toBe(false);
  });
});
