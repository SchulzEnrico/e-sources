import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import * as Pl from './plan';
import * as Pe from './persons';
import * as Pr from './pruefliste';
import { APP_VERSION } from './feedback';

// V321 (F-276): Verteilplan – Rechenkern, Übernehmen, Rückgängig, Nachführen, Laden.

const setup = (n: number): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
  for (let i = 1; i <= n; i++) ws = Sh.addTask(ws, 'td', `Punkt ${i}`, { id: `p${i}` })!.ws;
  return ws;
};
const after = (ws: Workspace, id: string, pred: string): Workspace => ({ ...ws, notes: No.notesOf(ws).map((n) => (n.id === id ? { ...n, after: [{ id: pred, rel: 'EA' as const }] } : n)) });
const S = (ws: Workspace, over: Partial<Pl.PlanSettings> = {}): Pl.PlanSettings => ({ ...Pl.defaultSettings(ws, '2026-12-06'), ...over });
const ids = (ws: Workspace) => Pl.openIn(ws, No.viewById(ws, 'td')!);
const perDay = (r: Pl.PlanResult) => {
  const m: Record<string, number> = {};
  for (const p of r.places) m[p.day] = (m[p.day] ?? 0) + p.size;
  return m;
};

describe('V321 Verteilplan – Tage', () => {
  it('Standard: morgen bis in 7 Tagen, Mo–Fr, Hamburg, wichtig zuerst, beides, neu auf die Resttage', () => {
    const s = S(setup(0));
    expect([s.from, s.to, s.week, s.region, s.order, s.mode, s.catchUp, s.curve, s.ratio, s.keepDated, s.hoursDefault]).toEqual(['2026-12-07', '2026-12-13', 'mf', 'HH', 'important', 'both', 'spread', 'even', 2, true, 0.5]);
  });
  it('Arbeitstage, alle Tage, eigene Tage, Puffer', () => {
    const ws = setup(0);
    expect(Pl.workDays(ws, S(ws))).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    expect(Pl.workDays(ws, S(ws, { week: 'all' }))).toHaveLength(7);
    expect(Pl.workDays(ws, S(ws, { week: 'own', days: [1, 3] }))).toEqual(['2026-12-07', '2026-12-09']);
    const d = Pl.planDays(ws, S(ws, { buffer: 1 }));
    expect(d.filter((x) => x.work)).toHaveLength(4);
    expect(d.find((x) => x.day === '2026-12-11')!.off).toEqual({ why: 'buffer' });
  });
  it('Feiertage (Hamburg) und Urlaub zählen nicht; Feiertage abschaltbar', () => {
    const ws = setup(0);
    const s = S(ws, { from: '2026-12-21', to: '2026-12-31' });
    expect(Pl.workDays(ws, s)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']);
    expect(Pl.planDays(ws, s).find((x) => x.day === '2026-12-25')!.off!.why).toBe('holiday');
    expect(Pl.workDays(ws, { ...s, holidays: false })).toContain('2026-12-25');
    expect(Pl.workDays(ws, { ...s, free: [{ from: '2026-12-28', to: '2027-01-01' }] })).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
    // Bundesland: Heilige Drei Könige nur z. B. in Bayern
    const j = S(ws, { from: '2027-01-04', to: '2027-01-08' });
    expect(Pl.workDays(ws, j)).toContain('2027-01-06');
    expect(Pl.workDays(ws, { ...j, region: 'BY' })).not.toContain('2027-01-06');
  });
});

describe('V321 Verteilplan – Reihenfolge, Gewichte', () => {
  it('wichtig zuerst (wichtig+dringend, wichtig, dringend, Rest), sonst Liste; Vorgänger vor Nachfolger', () => {
    let ws = setup(5);
    ws = No.updateNote(ws, 'p4', { important: true, urgent: true });
    ws = No.updateNote(ws, 'p2', { important: true });
    ws = No.updateNote(ws, 'p5', { urgent: true });
    expect(Pl.orderTasks(ws, ids(ws), S(ws))).toEqual(['p4', 'p2', 'p5', 'p1', 'p3']);
    expect(Pl.orderTasks(ws, ids(ws), S(ws, { order: 'list' }))).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    ws = after(ws, 'p4', 'p3');
    expect(Pl.orderTasks(ws, ids(ws), S(ws))).toEqual(['p2', 'p5', 'p1', 'p3', 'p4']);
  });
  it('kurz/lang zuerst nach Aufwand', () => {
    let ws = setup(3);
    ws = No.updateNote(ws, 'p1', { effort: { plan: 4 } });
    ws = No.updateNote(ws, 'p3', { effort: { plan: 1 } });
    expect(Pl.orderTasks(ws, ids(ws), S(ws, { order: 'short' }))).toEqual(['p2', 'p3', 'p1']);
    expect(Pl.orderTasks(ws, ids(ws), S(ws, { order: 'long' }))).toEqual(['p1', 'p3', 'p2']);
  });
  it('Gewichte und Anteile (größter Rest zuerst)', () => {
    expect(Pl.weights(3, 'front', 2)).toEqual([2, 1.5, 1]);
    expect(Pl.weights(3, 'back', 3)).toEqual([1, 2, 3]);
    expect(Pl.shareBy(26, [1, 1, 1, 1, 1, 1, 1], true)).toEqual([4, 4, 4, 4, 4, 3, 3]);
    expect(Pl.shareBy(10, [2, 1.5, 1], true).reduce((a, b) => a + b)).toBe(10);
  });
});

describe('V321 Verteilplan – Zuteilen', () => {
  it('gleichmäßig auf Mo–Fr, Rest auf die ersten Tage', () => {
    const ws = setup(12);
    const r = Pl.computePlan(ws, ids(ws), S(ws));
    expect(r.places).toHaveLength(12);
    expect(Object.values(perDay(r))).toEqual([3, 3, 2, 2, 2]);
    expect(r.short).toBe(0);
  });
  it('anfangs mehr: erster Tag etwa doppelt so viel wie der letzte', () => {
    const ws = setup(30);
    const m = perDay(Pl.computePlan(ws, ids(ws), S(ws, { curve: 'front' })));
    const v = Object.values(m);
    expect(v.reduce((a, b) => a + b)).toBe(30);
    expect(v[0]).toBe(8);
    expect(v[4]).toBe(4);
  });
  it('vorhandene Termine bleiben und zählen als belegt; „neu setzen“ nimmt sie mit', () => {
    let ws = setup(10);
    ws = No.updateNote(ws, 'p10', { due: '2026-12-07' });
    const r = Pl.computePlan(ws, ids(ws), S(ws));
    expect(r.places.map((p) => p.id)).not.toContain('p10');
    expect(r.kept['2026-12-07']).toBe(1);
    expect(perDay(r)['2026-12-07']).toBe(1); // Soll 2, einer schon belegt
    expect(Pl.computePlan(ws, ids(ws), S(ws, { keepDated: false })).places).toHaveLength(10);
    expect(Pl.computePlan(ws, ids(ws), S(ws, { scope: 'undated', keepDated: false })).places).toHaveLength(9);
  });
  it('nur die Auswahl', () => {
    const ws = setup(6);
    const r = Pl.computePlan(ws, ids(ws), S(ws, { scope: 'pick', pick: ['p2', 'p5'] }));
    expect(r.places.map((p) => p.id).sort()).toEqual(['p2', 'p5']);
  });
  it('Nachfolger nie vor dem Vorgänger', () => {
    let ws = setup(5);
    ws = after(ws, 'p1', 'p5');
    const r = Pl.computePlan(ws, ids(ws), S(ws, { order: 'list' }));
    const d = Object.fromEntries(r.places.map((p) => [p.id, p.day]));
    expect(d.p1 >= d.p5).toBe(true);
  });
  it('feste Menge je Tag: Ende ergibt sich, Zuviel wird gemeldet', () => {
    const ws = setup(10);
    const r = Pl.computePlan(ws, ids(ws), S(ws, { curve: 'fixed', perDay: 3 }));
    expect(Object.values(perDay(r))).toEqual([3, 3, 3, 1]);
    const r2 = Pl.computePlan(ws, ids(ws), S(ws, { curve: 'fixed', perDay: 1 }));
    expect(r2.unplaced).toHaveLength(5);
    expect(r2.needPerDay).toBe(2);
    expect(r2.needTo).toBe('2026-12-18'); // 5 Arbeitstage mehr
  });
  it('Stunden nach Kapazität: reicht die Zeit nicht, gibt es beide Vorschläge', () => {
    let ws = setup(10);
    ws = Pe.ensureMe(ws);
    ws = Pe.editPerson(ws, Pe.meId(ws), { capacity: 20 });
    for (let i = 1; i <= 10; i++) ws = No.updateNote(ws, `p${i}`, { effort: { plan: 3 } });
    const r = Pl.computePlan(ws, ids(ws), S(ws, { measure: 'hours', who: 'me' }));
    expect(r.people[0].hours).toBe(4);
    expect(r.short).toBeGreaterThan(0);
    expect(r.needPerDay).toBe(6);
    expect(r.needTo! > '2026-12-13').toBe(true);
    expect(r.places.every((p) => p.person === Pe.meId(ws))).toBe(true);
  });
  it('mehrere Personen und Teams: gleich, nach Kapazität, abwechselnd; Abwesenheit zählt', () => {
    let ws = setup(10);
    const a = Pe.addPerson(ws, 'Anna', 'person', { capacity: 30 })!;
    ws = a.ws;
    const b = Pe.addPerson(ws, 'Ben', 'person', { capacity: 10, away: [{ from: '2026-12-07', to: '2026-12-07' }] })!;
    ws = b.ws;
    const t = Pe.addPerson(ws, 'Team X', 'team', { members: [a.id, b.id] })!;
    ws = t.ws;
    const r = Pl.computePlan(ws, ids(ws), S(ws, { who: 'people', people: [t.id] }));
    expect(r.people.map((p) => p.id)).toEqual([a.id, b.id]);
    expect(r.places.filter((p) => p.day === '2026-12-07').every((p) => p.person === a.id)).toBe(true);
    const turn = Pl.computePlan(ws, ids(ws), S(ws, { who: 'people', people: [a.id, b.id], split: 'turn', week: 'all', from: '2026-12-08', to: '2026-12-08' }));
    expect(turn.places.map((p) => p.person)).toEqual(Array.from({ length: 10 }, (_, i) => (i % 2 ? b.id : a.id)));
    const cap = Pl.computePlan(ws, ids(ws), S(ws, { who: 'people', people: [a.id, b.id], split: 'capacity', from: '2026-12-08', to: '2026-12-08' }));
    const an = cap.places.filter((p) => p.person === a.id).length;
    expect(an).toBeGreaterThanOrEqual(7);
    expect(Pl.computePlan(ws, ids(ws), S(ws, { who: 'people', people: [] })).empty).toBe('noPeople');
  });
  it('kein Arbeitstag / keine Aufgabe', () => {
    const ws = setup(3);
    expect(Pl.computePlan(ws, ids(ws), S(ws, { from: '2026-12-12', to: '2026-12-13' })).empty).toBe('noDays');
    expect(Pl.computePlan(setup(0), [], S(ws)).empty).toBe('noTasks');
  });
});

describe('V321 Verteilplan – Übernehmen, Plan, Nachführen', () => {
  const made = () => {
    const ws = setup(10);
    const s = S(ws);
    const r = Pl.computePlan(ws, ids(ws), s);
    return { ...Pl.applyResult(ws, r, s, { view: 'td', now: 1, today: '2026-12-06' }), s };
  };
  it('setzt Termine, speichert den Plan, schaltet das Tagesboard ein; Rückgängig stellt alles her', () => {
    const { ws, undo, count, days } = made();
    expect([count, days]).toEqual([10, 5]);
    expect(No.noteById(ws, 'p1')!.due).toBe('2026-12-07');
    const v = No.viewById(ws, 'td')!;
    expect(v.dayBoards).toBe(true);
    expect(Object.keys(v.plan!.tasks)).toHaveLength(10);
    const back = Pl.undoApply(ws, undo);
    expect(No.noteById(back, 'p1')!.due).toBeUndefined();
    expect(No.viewById(back, 'td')!.plan).toBeUndefined();
    expect(No.viewById(back, 'td')!.dayBoards).toBeUndefined();
  });
  it('Pull: Termin = Deadline („spätestens“), Tag bleibt im Plan', () => {
    const ws = setup(4);
    const s = S(ws, { mode: 'pull' });
    const out = Pl.applyResult(ws, Pl.computePlan(ws, ids(ws), s), s, { view: 'td', now: 1, today: '2026-12-06' }).ws;
    expect(No.noteById(out, 'p1')!.due).toBe('2026-12-13');
    expect(No.viewById(out, 'td')!.plan!.tasks.p1).toBe('2026-12-07');
    expect(Pl.planOwns(out, No.viewById(out, 'td')!.plan!, 'p1')).toBe(true);
  });
  it('von Hand umterminiert → gehört nicht mehr zum Plan, wird nie überschrieben', () => {
    let { ws } = made();
    ws = No.updateNote(ws, 'p1', { due: '2026-12-20' });
    const plan = No.viewById(ws, 'td')!.plan!;
    expect(Pl.planOwns(ws, plan, 'p1')).toBe(false);
    ws = Pl.followPlan(ws, 'td', '2026-12-09').ws;
    expect(No.noteById(ws, 'p1')!.due).toBe('2026-12-20');
  });
  it('Stand: heute n, im Plan / n hinterher', () => {
    let { ws } = made();
    const plan = () => No.viewById(ws, 'td')!.plan!;
    expect(Pl.planState(ws, plan(), '2026-12-07')).toMatchObject({ total: 10, today: 2, behind: 0 });
    ws = No.setState(ws, 'p1', 'done');
    expect(Pl.planState(ws, plan(), '2026-12-08')).toMatchObject({ done: 1, behind: 1 });
  });
  it('Nachführen: Unerledigtes von gestern neu auf die Resttage; einmal je Tag; „auf heute“; „liegen lassen“', () => {
    const { ws } = made();
    const f = Pl.followPlan(ws, 'td', '2026-12-08');
    expect(f.moved).toBeGreaterThan(0);
    const dues = Pl.openIn(f.ws, No.viewById(f.ws, 'td')!).map((id) => No.noteById(f.ws, id)!.due!);
    expect(dues.every((d) => d >= '2026-12-08')).toBe(true);
    expect(No.viewById(f.ws, 'td')!.plan!.followed).toBe('2026-12-08');
    expect(Pl.followPlan(f.ws, 'td', '2026-12-08').ws).toBe(f.ws);
    expect(Pl.duePlans(f.ws, '2026-12-08')).toEqual([]);
    const setCatch = (c: Pl.PlanCatch) => ({ ...ws, noteViews: No.viewsOf(ws).map((v) => (v.id === 'td' ? { ...v, plan: { ...v.plan!, catchUp: c } } : v)) });
    const t = Pl.followPlan(setCatch('today'), 'td', '2026-12-08');
    expect(No.noteById(t.ws, 'p1')!.due).toBe('2026-12-08');
    const l = Pl.followPlan(setCatch('leave'), 'td', '2026-12-08');
    expect(No.noteById(l.ws, 'p1')!.due).toBe('2026-12-07');
  });
  it('Plan übersteht Speichern und Laden', () => {
    const { ws } = made();
    const all = new Set(No.notesOf(ws).map((n) => n.id));
    const back = No.parseNoteViews(JSON.parse(JSON.stringify(ws.noteViews)), all, new Set());
    const p = back.find((v) => v.id === 'td')!.plan!;
    expect(p.tasks.p1).toBe('2026-12-07');
    expect([p.order, p.mode, p.region, p.followed]).toEqual(['important', 'both', 'HH', '2026-12-06']);
  });
  it('morgens: erst nachführen, dann das Tagesboard mit den nachgeführten Aufgaben (nicht vor 5 Uhr)', () => {
    const { ws } = made();
    const at = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:30:00`).getTime();
    expect(Pl.morningDue(ws, at('2026-12-08', 4))).toBe(false);
    expect(Pl.morningDue(ws, at('2026-12-08', 6))).toBe(true);
    const out = Pl.morning(ws, at('2026-12-08', 6));
    const board = No.viewsOf(out).find((v) => v.dayOf?.date === '2026-12-08')!;
    expect(board).toBeTruthy();
    expect(No.idsIn(board).length).toBeGreaterThan(2); // Montag nachgeführt + Dienstag
    expect(Pl.morningDue(out, at('2026-12-08', 7))).toBe(false);
  });
  it('Kanban: archivierte Spalten werden nicht verteilt', () => {
    let ws: Workspace = W.defaultWorkspace();
    ws = No.createView(ws, 'kanban', 'Board', { id: 'kb' }).ws;
    for (let i = 1; i <= 3; i++) ws = Sh.addTask(ws, 'kb', `K ${i}`, { id: `k${i}` })!.ws;
    const v = No.viewById(ws, 'kb')!;
    ws = { ...ws, noteViews: No.viewsOf(ws).map((x) => (x.id === 'kb' ? { ...x, archivedCols: [{ id: 'ac', name: 'Alt', ids: ['k3'] }], cols: v.cols!.map((c) => ({ ...c, ids: c.ids.filter((id) => id !== 'k3') })) } : x)) };
    expect(Pl.openIn(ws, No.viewById(ws, 'kb')!)).toEqual(['k1', 'k2']);
  });
  it('Auswahl verteilen bei vorhandenem Plan: Wahlen des Plans bleiben, Auswahl kommt dazu', () => {
    const { ws, s } = made();
    const s2 = { ...s, scope: 'pick' as const, pick: ['p11'], to: '2026-12-20' };
    let w = No.updateNote(ws, 'p11', {});
    w = Sh.addTask(w, 'td', 'Neu', { id: 'p11' })!.ws;
    const out = Pl.applyResult(w, Pl.computePlan(w, Pl.openIn(w, No.viewById(w, 'td')!), s2, No.viewById(w, 'td')!.plan!.tasks), s2, { view: 'td', now: 2, today: '2026-12-06' }).ws;
    const p = No.viewById(out, 'td')!.plan!;
    expect([p.scope, p.to, p.pick]).toEqual(['open', '2026-12-13', undefined]);
    expect(Object.keys(p.tasks)).toHaveLength(11);
  });
});

describe('V321 Prüfliste und Version', () => {
  it('neue Punkte 196–199 am Ende', () => {
    expect(Pr.PRUEFLISTE.slice(195, 199).map((p) => p.nr)).toEqual([196, 197, 198, 199]);
    expect(Pr.PRUEFLISTE.length).toBeGreaterThanOrEqual(199);
  });
  it('APP_VERSION ab V321', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(321));
});
