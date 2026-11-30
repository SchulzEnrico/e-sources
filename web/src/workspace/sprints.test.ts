import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as Pj from './projects';
import * as No from './notes';
import * as W from './workspace';
import * as Sp from './sprints';
import { parseWorkspace } from './storage';
import * as Ct from './contents';
import { searchProjects } from './projectSearch';

const NOON = Date.UTC(2026, 10, 30, 12); // Mo 30.11.2026
const day = (d: number) => NOON + d * 86400000;

const setup = (model: 'agile' | 'hybrid' | 'classic' = 'agile') => {
  let ws: Workspace = W.defaultWorkspace();
  const made = Pj.addProject(ws, 'Alpha', {}, NOON)!;
  ws = Pj.editProject(made.ws, made.id, { charter: { model } }, NOON);
  const pid = made.id;
  const mk = (title: string, extra: Partial<Parameters<typeof No.createNote>[1]> = {}) => {
    const c = No.createNote(ws, { title, project: pid, ...extra }, { now: NOON });
    ws = c.ws;
    return c.id;
  };
  const a = mk('A');
  const b = mk('B');
  const c = mk('C');
  const g = mk('G Gruppe');
  const u = mk('U Unter', { parent: g });
  const get = () => ws;
  const set = (next: Workspace) => (ws = next);
  return { pid, a, b, c, g, u, get, set };
};

let n = 0;
const ids = () => `s${++n}`;

describe('F-104 Scrum (V212) – Sprints im Projekt', () => {
  it('S2: Sprints nur bei Vorgehensmodell agil oder hybrid', () => {
    expect(Sp.scrumOn(Pj.projectById(setup('agile').get(), setup('agile').pid))).toBe(true);
    const h = setup('hybrid');
    expect(Sp.scrumOn(Pj.projectById(h.get(), h.pid))).toBe(true);
    const k = setup('classic');
    expect(Sp.scrumOn(Pj.projectById(k.get(), k.pid))).toBe(false);
    expect(Sp.scrumOn(undefined)).toBe(false);
  });

  it('S5: legt „Sprint n“ mit 2 Wochen an, der nächste schließt an', () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: ids, now: NOON, today: '2026-11-30' })!;
    const p1 = Pj.projectById(r1.ws, s.pid)!;
    expect(p1.sprints).toEqual([{ id: r1.id, name: 'Sprint 1', state: 'planned', start: '2026-11-30', end: '2026-12-11' }]);
    const r2 = Sp.addSprint(r1.ws, s.pid, { makeId: ids, now: NOON, today: '2026-11-30', goal: '  Ziel  zwei ' })!;
    const s2 = Sp.sprintById(Pj.projectById(r2.ws, s.pid), r2.id)!;
    expect(s2.name).toBe('Sprint 2');
    expect(s2.start).toBe('2026-12-14');
    expect(s2.goal).toBe('Ziel zwei');
    // Länge 1 Woche
    const w1 = Sp.setSprintWeeks(s.get(), s.pid, 1, NOON);
    expect(Sp.weeksOf(Pj.projectById(w1, s.pid))).toBe(1);
    expect(Sp.nextSprintDates(w1, s.pid, '2026-11-30')).toEqual({ start: '2026-11-30', end: '2026-12-04' });
    expect(Pj.projectById(Sp.setSprintWeeks(w1, s.pid, 2), s.pid)!.sprintWeeks).toBeUndefined();
  });

  it('editSprint: Ende vor Start wird nicht übernommen, leeres Ziel entfernt', () => {
    const s = setup();
    const r = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30', goal: 'x' })!;
    const bad = Sp.editSprint(r.ws, s.pid, r.id, { end: '2026-11-01' });
    expect(bad).toBe(r.ws);
    const ok = Sp.editSprint(r.ws, s.pid, r.id, { name: ' Start ', goal: '' });
    const sp = Sp.sprintById(Pj.projectById(ok, s.pid), r.id)!;
    expect(sp.name).toBe('Start');
    expect(sp.goal).toBeUndefined();
  });

  it('S3/S4/S7: Stories zuordnen, Points säubern, Product Backlog ordnen', () => {
    const s = setup();
    const r = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    let ws = Sp.setNoteSprint(r.ws, s.a, r.id);
    ws = Sp.setStoryPoints(ws, s.a, 5);
    ws = Sp.setStoryPoints(ws, s.b, 3.14159);
    ws = Sp.setStoryPoints(ws, s.c, -2);
    expect(No.noteById(ws, s.a)!.sprint).toBe(r.id);
    expect(No.noteById(ws, s.b)!.storyPoints).toBe(3.1);
    expect(No.noteById(ws, s.c)!.storyPoints).toBeUndefined();
    expect(Sp.cleanPoints(5000)).toBe(999);
    // Backlog: ohne Sprint-Story A, ohne Sammelvorgang G
    expect(Sp.backlogTasks(ws, s.pid).map((x) => x.id)).toEqual([s.b, s.c, s.u]);
    ws = Sp.moveInBacklog(ws, s.pid, s.u, 0);
    expect(Sp.backlogTasks(ws, s.pid).map((x) => x.id)).toEqual([s.u, s.b, s.c]);
    // erledigt fällt aus dem Backlog
    ws = No.setState(ws, s.b, 'done');
    expect(Sp.backlogTasks(ws, s.pid).map((x) => x.id)).toEqual([s.u, s.c]);
    expect(Sp.sprintSum(ws, s.pid, r.id)).toEqual({ count: 1, doneCount: 0, points: 5, done: 0, unestimated: 0 });
    // zurück ins Backlog
    ws = Sp.setNoteSprint(ws, s.a, undefined);
    expect(No.noteById(ws, s.a)!.sprint).toBeUndefined();
  });

  it('startSprint: Zusage = Points, nur ein laufender Sprint', () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    const r2 = Sp.addSprint(r1.ws, s.pid, { makeId: ids, today: '2026-11-30' })!;
    let ws = Sp.setStoryPoints(Sp.setNoteSprint(r2.ws, s.a, r1.id), s.a, 8);
    const st = Sp.startSprint(ws, s.pid, r1.id, { now: NOON, today: '2026-11-30' });
    expect('ws' in st).toBe(true);
    ws = (st as { ws: Workspace }).ws;
    const run = Sp.activeSprint(Pj.projectById(ws, s.pid))!;
    expect(run.id).toBe(r1.id);
    expect(run.committed).toBe(8);
    expect(Sp.startSprint(ws, s.pid, r2.id)).toEqual({ error: 'active' });
    expect(Sp.startSprint(ws, s.pid, 'gibt-es-nicht')).toEqual({ error: 'missing' });
  });

  it('S6: abschließen – offene in den nächsten Sprint (neu angelegt), Rückgängig', () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    let ws = r1.ws;
    for (const [id, pts] of [[s.a, 5], [s.b, 3], [s.c, 2]] as const) ws = Sp.setStoryPoints(Sp.setNoteSprint(ws, id, r1.id), id, pts);
    ws = (Sp.startSprint(ws, s.pid, r1.id, { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    ws = No.setState(ws, s.a, 'done', { now: day(2) });
    const before = ws;
    const c = Sp.closeSprint(ws, s.pid, r1.id, 'next', { now: day(11), today: '2026-12-11', makeId: () => 'neu' })!;
    expect(c.carried).toBe(2);
    expect(c.next).toBe('neu');
    const p = Pj.projectById(c.ws, s.pid)!;
    expect(Sp.sprintById(p, r1.id)!.state).toBe('closed');
    expect(Sp.sprintById(p, r1.id)!.closed).toEqual({ at: day(11), done: 5, carried: 2 });
    expect(No.noteById(c.ws, s.a)!.sprint).toBe(r1.id);
    expect(No.noteById(c.ws, s.b)!.sprint).toBe('neu');
    expect(No.noteById(c.ws, s.c)!.sprint).toBe('neu');
    expect(Sp.setNoteSprint(c.ws, s.u, r1.id)).toBe(c.ws); // abgeschlossener Sprint nimmt nichts mehr auf
    const back = Sp.undoCloseSprint(c.ws, c.undo);
    expect(Pj.projectById(back, s.pid)!.sprints).toEqual(Pj.projectById(before, s.pid)!.sprints);
    expect(No.noteById(back, s.b)!.sprint).toBe(r1.id);
    // nur ein laufender Sprint lässt sich abschließen
    expect(Sp.closeSprint(c.ws, s.pid, r1.id, 'next')).toBeNull();
  });

  it('S6: abschließen – offene zurück ins Backlog', () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    let ws = Sp.setNoteSprint(Sp.setNoteSprint(r1.ws, s.a, r1.id), s.b, r1.id);
    ws = (Sp.startSprint(ws, s.pid, r1.id, { today: '2026-11-30' }) as { ws: Workspace }).ws;
    const c = Sp.closeSprint(ws, s.pid, r1.id, 'backlog', { today: '2026-12-11' })!;
    expect(c.next).toBeUndefined();
    expect(Pj.projectById(c.ws, s.pid)!.sprints).toHaveLength(1);
    expect(Sp.backlogTasks(c.ws, s.pid).map((x) => x.id)).toContain(s.a);
  });

  it('S8: Burndown über die Arbeitstage und Velocity', () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    let ws = r1.ws;
    for (const [id, pts] of [[s.a, 6], [s.b, 4]] as const) ws = Sp.setStoryPoints(Sp.setNoteSprint(ws, id, r1.id), id, pts);
    ws = (Sp.startSprint(ws, s.pid, r1.id, { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    ws = No.setState(ws, s.a, 'done', { now: day(1) }); // Di 01.12.
    const b = Sp.burndown(ws, s.pid, r1.id, '2026-12-02')!;
    expect(b.total).toBe(10);
    expect(b.points).toHaveLength(10); // 10 Arbeitstage
    expect(b.points[0]).toEqual({ day: '2026-11-30', ideal: 9, actual: 10 });
    expect(b.points[1]).toEqual({ day: '2026-12-01', ideal: 8, actual: 4 });
    expect(b.points[2].actual).toBe(4);
    expect(b.points[3].actual).toBeUndefined();
    expect(b.points[9].ideal).toBe(0);
    const c = Sp.closeSprint(ws, s.pid, r1.id, 'backlog', { now: day(11), today: '2026-12-11' })!;
    const v = Sp.velocity(Pj.projectById(c.ws, s.pid));
    expect(v.rows).toEqual([{ id: r1.id, name: 'Sprint 1', committed: 10, done: 6 }]);
    expect(v.average).toBe(6);
    // V213: abgeschlossen = Umfang der Zusage; B ist weitergegeben und zählt als nicht erledigt
    const bc = Sp.burndown(c.ws, s.pid, r1.id, '2026-12-20')!;
    expect(bc.total).toBe(10);
    expect(bc.points[9].actual).toBe(4);
  });

  it('S8 (V213): früh abgeschlossen – Ist endet am Abschlusstag', () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    let ws = Sp.setStoryPoints(Sp.setNoteSprint(r1.ws, s.a, r1.id), s.a, 5);
    ws = (Sp.startSprint(ws, s.pid, r1.id, { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    const c = Sp.closeSprint(ws, s.pid, r1.id, 'next', { now: day(2), today: '2026-12-02', makeId: ids })!;
    const b = Sp.burndown(c.ws, s.pid, r1.id, '2026-12-09')!;
    expect(b.total).toBe(5);
    expect(b.points[2]).toMatchObject({ day: '2026-12-02', actual: 5 });
    expect(b.points[3].actual).toBeUndefined();
  });

  it('Sprint löschen bringt Stories ins Backlog, Rückgängig ordnet sie wieder zu; Projektwechsel löst den Sprint', () => {
    const s = setup();
    const r = Sp.addSprint(s.get(), s.pid, { makeId: ids, today: '2026-11-30' })!;
    const ws = Sp.setNoteSprint(r.ws, s.a, r.id);
    const rm = Sp.removeSprint(ws, s.pid, r.id)!;
    expect(Pj.projectById(rm.ws, s.pid)!.sprints).toBeUndefined();
    expect(No.noteById(rm.ws, s.a)!.sprint).toBeUndefined();
    const back = Sp.undoRemoveSprint(rm.ws, rm.undo);
    expect(No.noteById(back, s.a)!.sprint).toBe(r.id);
    const other = Pj.addProject(back, 'Beta')!;
    const moved = Pj.setNoteProject(other.ws, s.a, other.id);
    expect(No.noteById(moved, s.a)!.sprint).toBeUndefined();
    expect(No.noteById(Pj.setNoteProject(back, s.a, s.pid), s.a)!.sprint).toBe(r.id);
  });

  it('geprüftes Laden: Sprints, Points, Bezüge und Backlog', () => {
    const s = setup();
    const r = Sp.addSprint(s.get(), s.pid, { makeId: () => 'sp1', today: '2026-11-30' })!;
    let ws = Sp.setStoryPoints(Sp.setNoteSprint(r.ws, s.a, 'sp1'), s.a, 5);
    ws = Sp.moveInBacklog(ws, s.pid, s.c, 0);
    const raw = JSON.parse(JSON.stringify(ws));
    const p = raw.projects[0];
    p.sprints.push({ id: 'sp2', name: 'Zwei', state: 'active' }, { id: 'sp3', name: 'Drei', state: 'active' }, { id: 'sp2', name: 'doppelt' }, { name: 'ohne Id' });
    p.sprints[0].state = 'quatsch';
    p.sprintWeeks = 9;
    p.backlog.push('weg');
    raw.notes.find((x: { id: string }) => x.id === s.b).sprint = 'fremd';
    raw.notes.find((x: { id: string }) => x.id === s.c).storyPoints = 'viel';
    const back = parseWorkspace(raw)!;
    const q = Pj.projectById(back, s.pid)!;
    expect(q.sprints!.map((x) => [x.id, x.state])).toEqual([['sp1', 'planned'], ['sp2', 'active'], ['sp3', 'planned']]);
    expect(q.sprintWeeks).toBeUndefined();
    expect(q.backlog).toEqual([s.c, s.b, s.u]); // „weg“ fällt heraus
    expect(No.noteById(back, s.a)!.sprint).toBe('sp1');
    expect(No.noteById(back, s.a)!.storyPoints).toBe(5);
    expect(No.noteById(back, s.b)!.sprint).toBeUndefined();
    expect(No.noteById(back, s.c)!.storyPoints).toBeUndefined();
  });
});

describe('F-104 Scrum (V212) – Aktion applyScrum', () => {
  it('schaltet das Vorgehen um, legt an, startet und schließt ab wie die Einzelfunktionen', () => {
    const s = setup('classic');
    let ws = Sp.applyScrum(s.get(), { op: 'model', pid: s.pid, model: 'hybrid' }, NOON);
    expect(Pj.projectById(ws, s.pid)!.charter!.model).toBe('hybrid');
    ws = Sp.applyScrum(ws, { op: 'add', pid: s.pid, id: 'x1', today: '2026-11-30' }, NOON);
    ws = Sp.applyScrum(ws, { op: 'assign', note: s.a, sid: 'x1' }, NOON);
    ws = Sp.applyScrum(ws, { op: 'points', note: s.a, pts: 13 }, NOON);
    ws = Sp.applyScrum(ws, { op: 'start', pid: s.pid, sid: 'x1', today: '2026-11-30' }, NOON);
    expect(Sp.activeSprint(Pj.projectById(ws, s.pid))!.committed).toBe(13);
    ws = Sp.applyScrum(ws, { op: 'close', pid: s.pid, sid: 'x1', to: 'next', today: '2026-12-11', nextId: 'x2' }, day(11));
    expect(No.noteById(ws, s.a)!.sprint).toBe('x2');
    expect(Sp.sprintById(Pj.projectById(ws, s.pid), 'x2')!.name).toBe('Sprint 2');
  });
});

describe('F-104 Scrum (V213) – Inhalt und Suche', () => {
  it('„Product Backlog und Sprints“ steht nur bei agil/hybrid im Inhalt und in der Projekt-Suche', () => {
    const k = setup('classic');
    const pk = Pj.projectById(k.get(), k.pid)!;
    expect(Ct.contentsNames(k.get(), pk).some((c) => c.view === 'backlog')).toBe(false);
    const a = setup('agile');
    let ws = Sp.applyScrum(a.get(), { op: 'add', pid: a.pid, id: 'y1', today: '2026-11-30' }, NOON);
    const pa = Pj.projectById(ws, a.pid)!;
    const e = Ct.contentsOf(ws, pa).find((c) => c.view === 'backlog')!;
    expect(e).toMatchObject({ id: 'v-backlog', name: 'Product Backlog und Sprints', count: 1, group: 'views' });
    const hits = searchProjects(ws, 'Backlog', { scope: a.pid });
    expect(hits.some((h) => h.kind === 'form' && h.view === 'backlog')).toBe(true);
  });
});
