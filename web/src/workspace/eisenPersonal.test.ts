import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Sh from './sheets';
import * as TD from './taskDesk';
import * as Fk from './formKit';
import * as Sm from './samples';
import * as S from './sampleProject';
import type { Workspace } from './types';

/** V190 (Doc „V190 – Eisenhower-Matrix nur für persönliche Aufgaben“, Option B, E1–E7). */
function base(): Workspace {
  let ws = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Einkauf', { id: 'td' }).ws;
  ws = No.createView(ws, 'eisenhower', 'Meine Woche', { id: 'pm' }).ws;
  for (const t of ['Milch', 'Arzt anrufen']) {
    ws = No.createNote(ws, { title: t }, { id: t, now: 1 }).ws;
    ws = (No.placeNote(ws, t, { view: 'td' }) as { ws: Workspace }).ws;
  }
  ws = No.createNote(ws, { title: 'Steuer', important: true }, { id: 'st', now: 1 }).ws;
  ws = No.createNote(ws, { title: 'AP 3.1', important: true, project: 'pj-x' }, { id: 'ap', now: 1 }).ws;
  ws = (No.placeNote(ws, 'ap', { view: 'td' }) as { ws: Workspace }).ws;
  return ws;
}

describe('V190: Eisenhower-Matrix nur für persönliche Aufgaben', () => {
  it('E3: die persönliche Matrix sammelt nur Notizen ohne Projekt ein', () => {
    const ws = base();
    const ids = Sh.matrixEntries(ws, No.viewById(ws, 'pm')!).map((e) => e.note.id);
    expect(ids).toContain('st');
    expect(ids).not.toContain('ap');
  });
  it('E4: „Aus To-do-Liste übernehmen“ – offene Einträge ohne Projekt, dieselben Notizen', () => {
    let ws = base();
    const c = Sh.todoCandidates(ws, 'pm');
    expect(c.map((g) => g.list.id)).toEqual(['td']);
    expect(c[0].notes.map((n) => n.id)).toEqual(['Milch', 'Arzt anrufen']);
    ws = Sh.takeIntoMatrix(ws, 'pm', ['Milch', 'ap']);
    expect(No.viewById(ws, 'pm')!.ids).toEqual(['Milch']);
    expect(No.viewById(ws, 'td')!.ids).toContain('Milch');
    expect(Sh.todoCandidates(ws, 'pm')[0].notes.map((n) => n.id)).toEqual(['Arzt anrufen']);
  });
  it('E2: Projekt-Priorisierung steht nicht im Task Desk, heißt neu und behält ihre Arbeitspakete', () => {
    const ws = Sm.toggleSample(W.defaultWorkspace(), 'cg', true);
    const prio = Sh.matricesOf(ws).find((v) => Sh.isProjectMatrix(v))!;
    expect(prio.name).toBe('Priorisierung der Projektaufgaben – ColorGentlemen');
    expect(prio.ids.length).toBeGreaterThan(0);
    expect(TD.isTaskSheet(prio)).toBe(false);
    expect(TD.taskSheets(ws).some((t) => t.view.id === prio.id)).toBe(false);
  });
  it('Beim Laden: alter Name wird umgestellt, Vorgänge verlassen persönliche Matrizen, eisenMaps entfällt', () => {
    let ws = Fk.ensureMatrices(S.addSampleProject(W.defaultWorkspace(), 5, { open: true }));
    const pid = S.SAMPLE_PROJECT;
    ws = { ...ws, noteViews: No.viewsOf(ws).map((v) => (Sh.isProjectMatrix(v) ? { ...v, name: 'Eisenhower-Matrix ColorGentlemen' } : v)) };
    ws = No.createView(ws, 'eisenhower', 'Persönlich', { id: 'pm' }).ws;
    ws = { ...ws, noteViews: No.viewsOf(ws).map((v) => (v.id === 'pm' ? { ...v, ids: ['cg-11'] } : v)), projects: ws.projects!.map((p) => (p.id === pid ? { ...p, eisenMaps: ['pm'], eisenSel: 'pm' } : p)) };
    const out = Fk.personalMatrices(ws);
    expect(Sh.matricesOf(out).find((v) => Sh.isProjectMatrix(v))!.name).toBe('Priorisierung der Projektaufgaben – ColorGentlemen');
    expect(No.viewById(out, 'pm')!.ids).toEqual([]);
    const p = out.projects!.find((x) => x.id === pid)!;
    expect([p.eisenMaps, p.eisenSel]).toEqual([undefined, undefined]);
    expect(No.noteById(out, 'cg-11')).toBeDefined();
    expect(Fk.personalMatrices(out)).toBe(out);
  });
});
