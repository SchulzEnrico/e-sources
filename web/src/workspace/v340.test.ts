import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import * as Pl from './plan';
import * as Db from './dayBoards';
import { APP_VERSION } from './feedback';
import { SPREAD_TEXT } from './terms';
import { EXPLAIN } from './explain';

// V340 (Enrico 08.12.2026): „Nimm bei den Aufgaben der Prüfliste bitte wieder alle Termine raus … Lass sie in dem
// Kanban aber alle stehen“ – Planzeile „Termine entfernen“: Plan beenden, Termine weg, Karten bleiben.

const NOW = new Date('2026-12-08T08:00:00').getTime();
const setup = (): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
  for (let i = 1; i <= 6; i++) ws = Sh.addTask(ws, 'td', `Punkt ${i}`, { id: `p${i}` })!.ws;
  const s: Pl.PlanSettings = { ...Pl.defaultSettings(ws, '2026-12-07'), from: '2026-12-08', to: '2026-12-10', week: 'all', mode: 'both' };
  const r = Pl.computePlan(ws, Pl.openIn(ws, No.viewById(ws, 'td')!), s);
  ws = Pl.applyResult(ws, r, s, { view: 'td', save: true, now: NOW, today: '2026-12-08' }).ws;
  ws = { ...ws, noteViews: No.viewsOf(ws).map((v) => (v.id === 'td' ? { ...v, dayBoards: true as const } : v)) };
  ws = No.setState(ws, 'p6', 'done');
  ws = No.updateNote(ws, 'p5', { dueTime: '09:30' });
  return Db.makeDayBoard(ws, 'td', '2026-12-08', { id: 'tb' })!.ws;
};
const due = (ws: Workspace, id: string) => No.noteById(ws, id)?.due;

describe('V340 Termine entfernen', () => {
  it('Ausgangslage: Plan, Tagesboard, alle mit Termin', () => {
    const ws = setup();
    expect(No.viewById(ws, 'td')!.plan).toBeDefined();
    expect(['p1', 'p2', 'p3', 'p4', 'p5'].every((id) => !!due(ws, id))).toBe(true);
    expect(No.activeIdsIn(No.viewById(ws, 'tb')!).length).toBeGreaterThan(0);
  });
  it('nimmt allen Unerledigten den Termin (auch die Uhrzeit), beendet Plan und Tagesboards', () => {
    const ws0 = setup();
    const doneDue = due(ws0, 'p6');
    const onBoard = No.activeIdsIn(No.viewById(ws0, 'tb')!);
    const r = Pl.clearDates(ws0, 'td');
    expect(r.count).toBe(5);
    for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) expect(due(r.ws, id)).toBeUndefined();
    expect(No.noteById(r.ws, 'p5')!.dueTime).toBeUndefined();
    expect(due(r.ws, 'p6')).toBe(doneDue);
    const v = No.viewById(r.ws, 'td')!;
    expect(v.plan).toBeUndefined();
    expect(v.dayBoards).toBeUndefined();
    // Karten bleiben: im Sheet alle sechs, auf dem Tagesboard dieselben wie vorher
    expect(No.activeIdsIn(v)).toHaveLength(6);
    expect(No.activeIdsIn(No.viewById(r.ws, 'tb')!)).toEqual(onBoard);
    // morgen kein neues Tagesboard
    expect(Db.dueDayBoards(r.ws, new Date('2026-12-09T08:00:00').getTime())).toEqual([]);
  });
  it('Rückgängig bringt Termine, Uhrzeit, Plan und Tagesboard zurück', () => {
    const ws0 = setup();
    const r = Pl.clearDates(ws0, 'td');
    const back = Pl.undoApply(r.ws, r.undo);
    for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) expect(due(back, id)).toBe(due(ws0, id));
    expect(No.noteById(back, 'p5')!.dueTime).toBe('09:30');
    expect(No.viewById(back, 'td')!.plan).toEqual(No.viewById(ws0, 'td')!.plan);
    expect(No.viewById(back, 'td')!.dayBoards).toBe(true);
  });
  it('Texte und Erklärung', () => {
    expect(SPREAD_TEXT.clear).toBe('Termine entfernen');
    expect(SPREAD_TEXT.cleared(204)).toBe('Plan beendet · 204 Termine entfernt – die Karten bleiben.');
    expect(EXPLAIN.some((e: { id: string; sel: string }) => e.id === 'planClear' && e.sel === '.planbar__clear')).toBe(true);
  });
});

describe('V340 Prüfliste und Fassung', () => {
  it('Punkt 224', async () => {
    const P = await import('./pruefliste');
    expect(P.PRUEFLISTE.slice(222, 224).map((p) => p.nr)).toEqual([223, 224]);
    expect(P.PRUEFLISTE.length).toBeGreaterThanOrEqual(224);
  });
  it('APP_VERSION ≥ V340', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(340));
});
