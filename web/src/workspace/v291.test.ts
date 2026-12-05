import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as NT from './noteTasks';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import { reducer } from './useWorkspace';
import { NOTE_DOCS_TEXT } from './terms';
import { EN } from './terms.en';

/** V291 (F-273, allgemeine Regel): Verweis-Punkt in der Notiz und seine Aufgabe zeigen denselben Stand */
describe('V291 Punkt und Aufgabe zeigen denselben Stand', () => {
  it('tickPoints setzt nur Punkte, die genau ein Verweis auf die Aufgabe sind', () => {
    const md = '- [ ] [[A|t1]]\n- [ ] mit [[A|t1]] reden\n- [ ] [[B|t2]]\nText [[A|t1]]';
    const out = NT.tickPoints(md, 't1', true);
    expect(out.split('\n')).toEqual(['- [x] [[A|t1]]', '- [ ] mit [[A|t1]] reden', '- [ ] [[B|t2]]', 'Text [[A|t1]]']);
    expect(NT.tickPoints(out, 't1', false)).toBe(md);
    expect(NT.tickPoints('nichts', 't1', true)).toBe('nichts');
  });
  it('pointTicks liest die Haken der Verweis-Punkte', () => {
    const m = NT.pointTicks('- [x] [[A|t1]]\n- [ ] [[B|t2]]\n- [ ] Text');
    expect([...m]).toEqual([['t1', true], ['t2', false]]);
  });

  const setup = (): Workspace => {
    let ws: Workspace = W.defaultWorkspace();
    ws = No.createView(ws, 'kanban', 'Board', { id: 'kb' }).ws;
    const c = No.createNote(ws, { title: 'BAFA anrufen' }, { id: 't1' });
    const r = Sh.moveCard(c.ws, 'kb', 't1', No.viewById(c.ws, 'kb')!.cols![0].id);
    if (!r.ok) throw new Error('setup');
    ws = r.ws;
    ws = No.createNote(ws, { title: 'Recherche', text: '- [ ] [[BAFA anrufen|t1]]\n- [ ] [[Recherche 2|n2]]\n- [ ] Termin' }, { id: 'n1' }).ws;
    ws = No.createNote(ws, { title: 'Recherche 2', text: 'Siehe auch\n- [ ] [[BAFA anrufen|t1]]' }, { id: 'n2' }).ws;
    return ws;
  };
  const text = (ws: Workspace, id: string) => No.noteById(ws, id)!.text;
  const col = (ws: Workspace) => Sh.colOf(No.viewById(ws, 'kb')!, 't1');

  it('Aufgabe erledigt (Board, Liste, Regel …) → Punkt in allen Notizen abgehakt; wieder offen → Haken weg', () => {
    let ws = reducer(setup(), { type: 'noteState', id: 't1', state: 'done' } as any);
    expect(No.noteById(ws, 't1')!.state).toBe('done');
    expect(text(ws, 'n1')).toContain('- [x] [[BAFA anrufen|t1]]');
    expect(text(ws, 'n2')).toContain('- [x] [[BAFA anrufen|t1]]');
    expect(text(ws, 'n1')).toContain('- [ ] Termin');
    ws = reducer(ws, { type: 'noteState', id: 't1', state: 'open' } as any);
    expect(text(ws, 'n1')).toContain('- [ ] [[BAFA anrufen|t1]]');
    expect(text(ws, 'n2')).toContain('- [ ] [[BAFA anrufen|t1]]');
  });
  it('Punkt in der Notiz abgehakt und gespeichert → Aufgabe erledigt, Karte zieht in „Erledigt“, andere Notiz zieht mit', () => {
    const ws0 = setup();
    const before = col(ws0)?.id;
    const ws = reducer(ws0, { type: 'noteEdit', id: 'n1', patch: { text: '- [x] [[BAFA anrufen|t1]]\n- [ ] [[Recherche 2|n2]]\n- [ ] Termin' } } as any);
    expect(No.noteById(ws, 't1')!.state).toBe('done');
    expect(col(ws)?.id).not.toBe(before);
    expect(text(ws, 'n2')).toContain('- [x] [[BAFA anrufen|t1]]');
    // Haken wieder weg → Aufgabe wieder offen
    const back = reducer(ws, { type: 'noteEdit', id: 'n1', patch: { text: '- [ ] [[BAFA anrufen|t1]]\n- [ ] [[Recherche 2|n2]]\n- [ ] Termin' } } as any);
    expect(No.noteById(back, 't1')!.state).toBe('open');
    expect(text(back, 'n2')).toContain('- [ ] [[BAFA anrufen|t1]]');
  });
  it('Verweis auf eine Notiz, die keine Aufgabe ist: Haken ändert nichts an ihr', () => {
    const ws = reducer(setup(), { type: 'noteEdit', id: 'n1', patch: { text: '- [ ] [[BAFA anrufen|t1]]\n- [x] [[Recherche 2|n2]]\n- [ ] Termin' } } as any);
    expect(No.noteById(ws, 'n2')!.state).toBe('open');
  });
  it('Entwurf der Notiz zieht mit; ein Haken nur im Entwurf setzt die Aufgabe noch nicht', () => {
    let ws = setup();
    ws = No.setDraft(ws, 'n1', { text: '- [ ] [[BAFA anrufen|t1]]\n- [ ] neu' });
    ws = reducer(ws, { type: 'noteState', id: 't1', state: 'done' } as any);
    expect(No.noteById(ws, 'n1')!.draft!.fields.text).toBe('- [x] [[BAFA anrufen|t1]]\n- [ ] neu');
    const d = reducer(setup(), { type: 'noteDraft', id: 'n1', patch: { text: '- [x] [[BAFA anrufen|t1]]' } } as any);
    expect(No.noteById(d, 't1')!.state).toBe('open');
  });
  it('Neue Notiz mit Verweis zählt nicht als Änderung; Abgleich (remote) gleicht nicht ab', () => {
    const ws = setup();
    const done = { ...ws, notes: ws.notes!.map((n) => (n.id === 't1' ? { ...n, state: 'done' as const } : n)) };
    const r = reducer(ws, { type: 'remote', ws: done } as any);
    expect(text(r, 'n1')).toContain('- [ ] [[BAFA anrufen|t1]]');
  });
});

/** V291 (F-273, Vorschlag Claude): Rad „Mitgeben“ – Fälligkeit/Zuständig der Notiz an die neuen Aufgaben */
describe('V291 Mitgeben', () => {
  it('nur Stellungen, die es bei der Notiz gibt; ohne beides kein Rad', () => {
    expect(NT.carryChoices({})).toEqual([]);
    expect(NT.carryChoices({ due: '2026-12-12' })).toEqual(['none', 'due']);
    expect(NT.carryChoices({ assignee: 'p1' })).toEqual(['none', 'who']);
    expect(NT.carryChoices({ due: '2026-12-12', assignee: 'p1' })).toEqual(['none', 'due', 'who', 'both']);
  });
  it('Felder je Stellung, Uhrzeit fährt mit der Fälligkeit mit', () => {
    const n = { due: '2026-12-12', dueTime: '09:30', assignee: 'p1' };
    expect(NT.carryPatch(n, 'none')).toEqual({});
    expect(NT.carryPatch(n, 'due')).toEqual({ due: '2026-12-12', dueTime: '09:30' });
    expect(NT.carryPatch(n, 'who')).toEqual({ assignee: 'p1' });
    expect(NT.carryPatch(n, 'both')).toEqual({ due: '2026-12-12', dueTime: '09:30', assignee: 'p1' });
  });
  it('Texte de/en, Rad in der Auswahl, Pfeile im Rad drehen das Rad (nicht die Liste), Erklär-Katalog', async () => {
    for (const T of [NOTE_DOCS_TEXT, (EN as any).NOTE_DOCS_TEXT]) {
      expect(T.ptCarry.length).toBeGreaterThan(0);
      for (const c of ['none', 'due', 'who', 'both'] as const) expect(T.ptCarryOpt[c].length).toBeGreaterThan(10);
      expect(T.ptCarryName('due', '12.12.', 'Ich')).toContain('12.12.');
      expect(T.ptCarryName('both', '12.12.', 'Ich')).toContain('Ich');
      expect(T.ptLinked).toMatch(/abgehakt|ticked/);
    }
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const root = String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '');
    const c = String(fs.readFileSync(root + '/src/components/NoteTaskOut.tsx', 'utf8'));
    expect(c).toContain('<ModeWheel');
    expect(c).toContain("closest?.('.mwheel')");
    expect(c).toContain('NT.carryPatch(note, how)');
    expect(String(fs.readFileSync(root + '/src/workspace/explain.ts', 'utf8'))).toContain("id: 'noteTaskCarry'");
    expect(String(fs.readFileSync(root + '/src/workspace/useWorkspace.ts', 'utf8'))).toContain('NK.syncPoints(ws, next00');
  });
});
