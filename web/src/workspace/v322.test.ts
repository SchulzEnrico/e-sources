import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import * as Pl from './plan';
import * as Pe from './persons';
import * as Db from './dayBoards';
import * as Mb from './mailbox';
import * as Pr from './pruefliste';
import { APP_VERSION } from './feedback';

// V322 (F-276, Doc V320 Abschnitte 4 und 5): Arbeitstage je Person, Tagesvorrat, Unerledigtes wandert mit,
// „Nächste holen“, leere alte Tagesboards archivieren.

const setup = (n: number): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
  for (let i = 1; i <= n; i++) ws = Sh.addTask(ws, 'td', `Punkt ${i}`, { id: `p${i}` })!.ws;
  return { ...ws, noteViews: No.viewsOf(ws).map((v) => (v.id === 'td' ? { ...v, dayBoards: true as const } : v)) };
};
const S = (ws: Workspace, over: Partial<Pl.PlanSettings> = {}): Pl.PlanSettings => ({ ...Pl.defaultSettings(ws, '2026-12-06'), ...over });
const cards = (ws: Workspace, id: string) => (No.viewById(ws, id)?.cols ?? []).flatMap((c) => c.ids);
const at = (day: string, h = 8) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime();

describe('V322 Arbeitstage je Person', () => {
  it('ohne eigene Wahl Mo–Fr; Kapazität verteilt sich auf die eigenen Tage', () => {
    expect(Pe.workDaysOf(undefined)).toEqual([1, 2, 3, 4, 5]);
    expect(Pe.workDaysOf({ workDays: [3, 1] })).toEqual([1, 3]);
    let ws = setup(0);
    const a = Pe.addPerson(ws, 'Anna', 'person', { capacity: 30, workDays: [1, 2, 3] })!;
    ws = a.ws;
    const p = Pe.personById(ws, a.id)!;
    expect(Pe.capacityOn(ws, p, '2026-12-07')).toBe(10); // Mo
    expect(Pe.capacityOn(ws, p, '2026-12-10')).toBe(0); // Do
    const sa = { ...p, workDays: [6] };
    expect(Pe.capacityOn(ws, sa, '2026-12-12')).toBe(30); // Sa
  });
  it('Verteilen: eine Person bekommt nur Aufgaben an ihren Arbeitstagen', () => {
    let ws = setup(10);
    const a = Pe.addPerson(ws, 'Anna', 'person', { capacity: 40 })!;
    ws = a.ws;
    const b = Pe.addPerson(ws, 'Ben', 'person', { capacity: 8, workDays: [1] })!;
    ws = b.ws;
    const r = Pl.computePlan(ws, Pl.openIn(ws, No.viewById(ws, 'td')!), S(ws, { who: 'people', people: [a.id, b.id], split: 'turn' }));
    expect(r.people.find((x) => x.id === b.id)!.hours).toBe(8);
    expect(r.places.filter((x) => x.person === b.id).every((x) => x.day === '2026-12-07')).toBe(true);
    expect(r.places.filter((x) => x.person === b.id).length).toBeGreaterThan(0);
  });
});

describe('V322 Tagesvorrat und Tagesboard', () => {
  it('Unerledigtes von gestern wandert ins neue Board, Erledigtes bleibt', () => {
    let ws = setup(3);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p2', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p3', { due: '2026-12-08' });
    const mo = Db.makeDayBoard(ws, 'td', '2026-12-07', { id: 'b1' })!;
    ws = mo.ws;
    expect(cards(ws, 'b1')).toEqual(['p1', 'p2']);
    ws = No.setState(ws, 'p1', 'done');
    expect(Db.dayStock(ws, 'td', '2026-12-08')).toEqual({ carry: [{ id: 'p2', from: 'b1' }], fresh: ['p3'] });
    ws = Db.makeDayBoard(ws, 'td', '2026-12-08', { id: 'b2' })!.ws;
    expect(cards(ws, 'b2').sort()).toEqual(['p2', 'p3']);
    expect(cards(ws, 'b1')).toEqual(['p1']);
    // p2 steht weiter im Sheet
    expect(No.idsIn(No.viewById(ws, 'td')!)).toContain('p2');
  });
  it('nur Unerledigtes von gestern reicht für ein neues Board', () => {
    let ws = setup(1);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-07' });
    ws = Db.makeDayBoard(ws, 'td', '2026-12-07', { id: 'b1' })!.ws;
    expect(Db.dueDayBoards(ws, at('2026-12-08'))).toEqual(['td']);
    expect(Db.dueDayBoards(ws, at('2026-12-08', 4))).toEqual([]);
  });
  it('Pull: Tagesvorrat nach Plan-Tag und in Plan-Reihenfolge, Termin bleibt die Deadline', () => {
    let ws = setup(6);
    ws = No.updateNote(ws, 'p5', { important: true });
    const s = S(ws, { mode: 'pull' });
    const r = Pl.computePlan(ws, Pl.openIn(ws, No.viewById(ws, 'td')!), s);
    ws = Pl.applyResult(ws, r, s, { view: 'td', now: 1, today: '2026-12-06' }).ws;
    expect(No.noteById(ws, 'p5')!.due).toBe('2026-12-13');
    const mo = Object.entries(No.viewById(ws, 'td')!.plan!.tasks).filter(([, d]) => d === '2026-12-07').map(([id]) => id);
    expect(mo[0]).toBe('p5');
    expect(Db.dayStock(ws, 'td', '2026-12-07').fresh).toEqual(mo);
  });
});

describe('V322 Nächste holen', () => {
  it('holt die nächste Aufgabe (Termin heute), Rückgängig stellt alles her', () => {
    let ws = setup(3);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p3', { due: '2026-12-09' });
    ws = Db.makeDayBoard(ws, 'td', '2026-12-07', { id: 'b1' })!.ws;
    const r = Db.pullNext(ws, 'b1')!;
    expect(r.id).toBe('p3'); // mit Termin vor ohne Termin
    expect(cards(r.ws, 'b1')).toEqual(['p1', 'p3']);
    expect(No.noteById(r.ws, 'p3')!.due).toBe('2026-12-07');
    const back = Db.undoPull(r.ws, r.undo);
    expect(cards(back, 'b1')).toEqual(['p1']);
    expect(No.noteById(back, 'p3')!.due).toBe('2026-12-09');
    const r2 = Db.pullNext(r.ws, 'b1')!;
    expect(r2.id).toBe('p2');
    expect(Db.pullNext(r2.ws, 'b1')).toBeNull();
  });
  it('mit Plan: nächster Plan-Tag zuerst, der Plan merkt sich den neuen Tag (kein „von Hand“)', () => {
    let ws = setup(10);
    const s = S(ws);
    ws = Pl.applyResult(ws, Pl.computePlan(ws, Pl.openIn(ws, No.viewById(ws, 'td')!), s), s, { view: 'td', now: 1, today: '2026-12-06' }).ws;
    ws = Db.makeDayBoard(ws, 'td', '2026-12-07', { id: 'b1' })!.ws;
    const plan = No.viewById(ws, 'td')!.plan!;
    const tue = Object.entries(plan.tasks).find(([, d]) => d === '2026-12-08')![0];
    const r = Db.pullNext(ws, 'b1')!;
    expect(r.id).toBe(tue);
    const p2 = No.viewById(r.ws, 'td')!.plan!;
    expect(p2.tasks[tue]).toBe('2026-12-07');
    expect(Pl.planOwns(r.ws, p2, tue)).toBe(true);
  });
});

describe('V322 Alte Tagesboards archivieren', () => {
  it('leer und älter als 7 Tage → archiviert; mit Unerledigtem oder jünger → bleibt', () => {
    let ws = setup(2);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p2', { due: '2026-12-08' });
    ws = Db.makeDayBoard(ws, 'td', '2026-12-07', { id: 'b1' })!.ws;
    ws = Db.makeDayBoard(ws, 'td', '2026-12-08', { id: 'b2' })!.ws; // p1 wandert mit
    ws = No.setState(ws, 'p1', 'done');
    expect(Db.staleDayBoards(ws, '2026-12-13').map((v) => v.id)).toEqual([]);
    expect(Db.staleDayBoards(ws, '2026-12-14').map((v) => v.id)).toEqual(['b1']);
    const r = Db.archiveDayBoards(ws, '2026-12-15');
    expect(r.names).toEqual(['Liste · Mo 07.12.']);
    expect(No.viewById(r.ws, 'b1')).toBeUndefined();
    expect(No.viewById(r.ws, 'b2')).toBeDefined(); // p2 ist offen
    expect(No.noteById(r.ws, 'p1')).toBeDefined();
    expect(Pl.morningDue(ws, at('2026-12-15'))).toBe(true);
  });
});

describe('V322 Prüfliste auf den Plan (F12)', () => {
  it('vorhandene Termine werden zum Plan – kein Termin ändert sich, alle gehören dem Plan', () => {
    let ws = setup(4);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p2', { due: '2026-12-12' });
    ws = No.updateNote(ws, 'p3', { due: '2026-12-20' });
    const out = Pl.adoptPlan(ws, 'td', '2026-12-07', '2026-12-13', { now: 1, today: '2026-12-06' });
    const plan = No.viewById(out, 'td')!.plan!;
    expect(plan.tasks).toEqual({ p1: '2026-12-07', p2: '2026-12-12' });
    expect([plan.week, plan.mode, plan.catchUp, plan.to]).toEqual(['all', 'both', 'spread', '2026-12-13']);
    expect(No.noteById(out, 'p2')!.due).toBe('2026-12-12');
    expect(Pl.planOwns(out, plan, 'p1')).toBe(true);
    expect(Pl.planState(out, plan, '2026-12-07').today).toBe(1);
  });
  it('Briefkasten: „plan“ übernimmt die Termine statt neu zu verteilen', () => {
    let ws = setup(2);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-09' });
    const me = Pe.personById(ws, Pe.CLAUDE_ID) ?? { id: Pe.CLAUDE_ID, name: Pe.CLAUDE_NAME, kind: 'assistant' as const };
    const r = Mb.parseReplies(ws, { von: Pe.CLAUDE_NAME, antworten: [{ id: 'v322-1', aufgabe: 'p1', plan: { von: '2026-12-07', bis: '2026-12-13' } }] }, me);
    expect(r[0]?.plan).toEqual({ from: '2026-12-07', to: '2026-12-13', boards: true, adopt: true });
    const out = Mb.applyReplies(ws, r, at('2026-12-06', 20)).ws;
    expect(No.noteById(out, 'p1')!.due).toBe('2026-12-09');
    expect(No.noteById(out, 'p2')!.due).toBeUndefined();
    expect(No.viewById(out, 'td')!.plan?.tasks).toEqual({ p1: '2026-12-09' });
  });
});

describe('V322 Prüfliste und Version', () => {
  it('neue Punkte 200–203 am Ende', () => {
    expect(Pr.PRUEFLISTE.slice(199, 203).map((p) => p.nr)).toEqual([200, 201, 202, 203]);
    expect(Pr.PRUEFLISTE.length).toBeGreaterThanOrEqual(203);
  });
  it('APP_VERSION ab V322', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(322));
});

describe('V322 Leer-Grund „alle haben schon einen Termin“', () => {
  it('Auswahl nur mit Terminen und „behalten“ → allDated; „neu setzen“ verteilt', () => {
    let ws = setup(3);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-08' });
    ws = No.updateNote(ws, 'p2', { due: '2026-12-09' });
    const ids = Pl.openIn(ws, No.viewById(ws, 'td')!);
    expect(Pl.computePlan(ws, ids, S(ws, { scope: 'pick', pick: ['p1', 'p2'] })).empty).toBe('allDated');
    expect(Pl.computePlan(ws, ids, S(ws, { scope: 'pick', pick: ['p1', 'p2'], keepDated: false })).places).toHaveLength(2);
    expect(Pl.computePlan(ws, [], S(ws)).empty).toBe('noTasks');
  });
});
