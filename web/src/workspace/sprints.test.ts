import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as Pj from './projects';
import * as No from './notes';
import * as W from './workspace';
import * as Sp from './sprints';
import { parseWorkspace } from './storage';
import * as Ct from './contents';
import { searchProjects } from './projectSearch';
import * as Fk from './formKit';
import * as Gf from './gpmFigures';
import * as Pk from './projectKanban';
import * as SP from './sheetPrefs';
import { boundProject, bindDesk } from './deskProject';
import { inkRefs } from './ink';
import * as Rp from './gpmReport';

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

describe('F-104 Scrum (V214) – Sprint-Bericht und Retrospektive (S9)', () => {
  const run = () => {
    const s = setup();
    const r1 = Sp.addSprint(s.get(), s.pid, { makeId: () => 'sp1', now: NOON, today: '2026-11-30', goal: 'Login fertig' })!;
    let ws = r1.ws;
    for (const [id, pts] of [[s.a, 5], [s.b, 3]] as const) ws = Sp.setStoryPoints(Sp.setNoteSprint(ws, id, 'sp1'), id, pts);
    ws = (Sp.startSprint(ws, s.pid, 'sp1', { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    ws = No.setState(ws, s.a, 'done', { now: day(1) });
    return { ...s, ws };
  };

  it('Texte setzen, leeren, säubern und geprüft laden', () => {
    const s = run();
    let ws = Sp.setSprintText(s.ws, s.pid, 'sp1', 'review', '  Demo gezeigt\r\n\n\n\nAG zufrieden  ', NOON);
    ws = Sp.setSprintText(ws, s.pid, 'sp1', 'good', 'Daily kurz', NOON);
    ws = Sp.setSprintText(ws, s.pid, 'sp1', 'actions', 'Tests früher\nDefinition of Done', NOON);
    const sp = Sp.sprintById(Pj.projectById(ws, s.pid), 'sp1')!;
    expect(sp.review).toBe('Demo gezeigt\n\nAG zufrieden');
    expect(sp.retro).toEqual({ good: 'Daily kurz', actions: 'Tests früher\nDefinition of Done' });
    // gleicher Text ändert nichts
    expect(Sp.setSprintText(ws, s.pid, 'sp1', 'good', 'Daily kurz', NOON)).toBe(ws);
    // leer entfernt, leere Retro verschwindet
    let w2 = Sp.setSprintText(ws, s.pid, 'sp1', 'good', '', NOON);
    w2 = Sp.setSprintText(w2, s.pid, 'sp1', 'actions', '   ', NOON);
    expect(Sp.sprintById(Pj.projectById(w2, s.pid), 'sp1')!.retro).toBeUndefined();
    // Laden
    const back = Sp.parseSprints([{ id: 'x', name: 'S', state: 'closed', review: ' R ', retro: { good: 'g', improve: 5, actions: '' } }])!;
    expect(back[0].review).toBe('R');
    expect(back[0].retro).toEqual({ good: 'g' });
    const ld = parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
    expect(Sp.sprintById(Pj.projectById(ld, s.pid), 'sp1')!.retro?.actions).toBe('Tests früher\nDefinition of Done');
  });

  it('Formulare 12.2 und 12.3: nur bei agil/hybrid, Zeilen = laufende und abgeschlossene Sprints', () => {
    const s = run();
    const p = Pj.projectById(s.ws, s.pid)!;
    const forms = Fk.templateOf(s.ws, p).forms;
    const rep = forms.find((f) => f.id === 'sprintReport')!;
    const ret = forms.find((f) => f.id === 'retro')!;
    expect(rep.chapter).toBe('12.2');
    expect(ret.chapter).toBe('12.3');
    expect(forms.findIndex((f) => f.id === 'sprintReport')).toBe(forms.findIndex((f) => f.id === 'wpReports') + 1);
    expect(Fk.rowsOf(s.ws, s.pid, rep)).toEqual([{ id: 'sp1' }]);
    expect(Fk.canAddRow(rep)).toBe(false);
    expect(Fk.cellValue(s.ws, s.pid, rep, 'sp1', 'committed')).toBe(8);
    expect(Fk.cellValue(s.ws, s.pid, rep, 'sp1', 'done')).toBe(5);
    expect(Fk.cellValue(s.ws, s.pid, rep, 'sp1', 'stories')).toBe('1 von 2');
    // schreiben über das Formular
    let ws = Fk.setCell(s.ws, s.pid, ret, 'sp1', 'improve', 'Schätzen üben');
    ws = Fk.setCell(ws, s.pid, rep, 'sp1', 'goal', 'Login und Logout');
    ws = Fk.setCell(ws, s.pid, rep, 'sp1', 'committed', 99);
    const sp = Sp.sprintById(Pj.projectById(ws, s.pid), 'sp1')!;
    expect(sp.retro?.improve).toBe('Schätzen üben');
    expect(sp.goal).toBe('Login und Logout');
    expect(sp.committed).toBe(8);
    // geplante Sprints erscheinen nicht; klassisch: Formulare fehlen
    const r2 = Sp.addSprint(ws, s.pid, { makeId: () => 'sp2', now: NOON, today: '2026-11-30' })!;
    expect(Fk.rowsOf(r2.ws, s.pid, rep).map((r) => r.id)).toEqual(['sp1']);
    const k = setup('classic');
    expect(Fk.templateOf(k.get(), Pj.projectById(k.get(), k.pid)).forms.some((f) => f.source === 'sprints')).toBe(false);
    expect(Fk.GPM_D.forms.some((f) => f.id === 'retro')).toBe(true);
  });

  it('Blätter: Sprint-Bericht mit Burndown, Retrospektive mit Maßnahmen', () => {
    const s = run();
    let ws = Sp.setSprintText(s.ws, s.pid, 'sp1', 'actions', '- Tests früher\nPairing', NOON);
    ws = Sp.setSprintText(ws, s.pid, 'sp1', 'review', 'Demo gezeigt', NOON);
    const rep = Gf.figureSvg(ws, s.pid, 'sprintReport', { row: 'sp1', day: '2026-12-02' });
    expect(rep).toContain('Sprint-Bericht Sprint 1');
    expect(rep).toContain('Burndown (Story Points)');
    expect(rep).toContain('Login fertig');
    expect(rep).toContain('Demo gezeigt');
    expect(rep).toContain('5 von 8 Story Points erledigt');
    expect(rep).toContain('Unterschrift Product Owner');
    const ret = Gf.figureSvg(ws, s.pid, 'retro', { row: 'sp1' });
    expect(ret).toContain('Sprint-Retrospektive Sprint 1');
    expect(ret).toContain('• Tests früher');
    expect(ret).toContain('• Pairing');
    expect(ret).toContain('2 Maßnahmen');
    expect(Gf.figureSvg(ws, s.pid, 'retro', { row: 'gibtsnicht' })).toBe('');
  });

  it('V217: Unterschrift als Tinte – 12.2 Product Owner, 12.3 Scrum Master; Blatt, Bericht, Laden, Aufräumschutz', () => {
    const s = run();
    const p = Pj.projectById(s.ws, s.pid)!;
    const forms = Fk.templateOf(s.ws, p).forms;
    const rep = forms.find((f) => f.id === 'sprintReport')!;
    const ret = forms.find((f) => f.id === 'retro')!;
    let ws = Fk.setSignInk(s.ws, s.pid, rep, 'sp1', 'inkPo', 'tinte-po', NOON);
    ws = Fk.setSignInk(ws, s.pid, ret, 'sp1', 'inkSm', 'tinte-sm', NOON);
    expect(Fk.setSignInk(ws, s.pid, rep, 'sp1', 'inkPl', 'falsch', NOON)).toBe(ws);
    const sp = Sp.sprintById(Pj.projectById(ws, s.pid), 'sp1')!;
    expect([sp.inkPo, sp.inkSm]).toEqual(['tinte-po', 'tinte-sm']);
    expect(Fk.cellValue(ws, s.pid, rep, 'sp1', 'inkPo')).toBe('tinte-po');
    // Blatt zeigt die Tinte über der Linie
    const inks = new Map([['tinte-po', '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L9 9"/></svg>']]);
    const svg = Gf.figureSvg(ws, s.pid, 'sprintReport', { row: 'sp1', day: '2026-12-02', inks });
    expect(svg).toContain('<image');
    expect(Gf.figureSvg(ws, s.pid, 'retro', { row: 'sp1', inks })).toContain('Unterschrift Scrum Master');
    // Bericht lädt die Tinten vorab; Aufräumen lässt sie stehen
    const pp = Pj.projectById(ws, s.pid)!;
    expect(Rp.reportSigns(ws, pp, rep, 'sp1')[0]).toMatchObject({ label: 'Unterschrift Product Owner', ref: 'tinte-po' });
    expect(Rp.reportSigns(ws, pp, ret, 'sp1')[0]).toMatchObject({ label: 'Unterschrift Scrum Master', ref: 'tinte-sm' });
    expect(Rp.reportInkRefs(ws, s.pid).sort()).toEqual(['tinte-po', 'tinte-sm']);
    expect([...inkRefs(ws)].filter((r) => r.startsWith('tinte'))).toEqual(['tinte-po', 'tinte-sm']);
    // geprüft laden; entfernen löscht das Feld
    const back = Sp.sprintById(Pj.projectById(parseWorkspace(JSON.parse(JSON.stringify(ws)))!, s.pid), 'sp1')!;
    expect([back.inkPo, back.inkSm]).toEqual(['tinte-po', 'tinte-sm']);
    const off = Sp.sprintById(Pj.projectById(Fk.setSignInk(ws, s.pid, rep, 'sp1', 'inkPo', null, NOON), s.pid), 'sp1')!;
    expect('inkPo' in off).toBe(false);
  });
});

describe('F-104 Scrum (V214) – S11 Rollen', () => {
  it('Vorgehen agil legt Product Owner, Scrum Master und Entwicklungsteam an – einmal, mit AKV', () => {
    const k = setup('classic');
    let ws = Sp.applyScrum(k.get(), { op: 'model', pid: k.pid, model: 'hybrid' }, NOON);
    const roles = Pj.rolesOf(Pj.projectById(ws, k.pid));
    expect(roles.map((r) => r.id)).toEqual(['lead', 'steering', 'client', 'po', 'sm', 'dev']);
    expect(roles.find((r) => r.id === 'sm')).toMatchObject({ name: 'Scrum Master', parent: 'lead', kind: 'staff' });
    expect(roles.find((r) => r.id === 'dev')!.parent).toBe('po');
    expect(roles.find((r) => r.id === 'po')!.powers).toContain('Product Backlog');
    // zweimal ändert nichts; umbenannte bleiben
    ws = Pj.editRoles(ws, k.pid, { kind: 'name', role: 'po', name: 'PO Marketing' });
    const again = Sp.applyScrum(ws, { op: 'roles', pid: k.pid }, NOON);
    expect(again).toBe(ws);
    expect(Sp.missingScrumRoles(Pj.projectById(ws, k.pid))).toEqual([]);
    // gelöschte Projektleitung: Rollen ohne Übergeordnete
    const s = setup();
    let w2 = Pj.editRoles(s.get(), s.pid, { kind: 'remove', role: 'lead' });
    w2 = Sp.addScrumRoles(w2, s.pid, NOON);
    expect(Pj.rolesOf(Pj.projectById(w2, s.pid)).find((r) => r.id === 'po')!.parent).toBeUndefined();
  });

  it('Sprint-Bericht und Retro nennen Product Owner und Scrum Master', () => {
    const s = setup();
    let ws = Sp.addScrumRoles(s.get(), s.pid, NOON);
    const me = ws.persons?.[0]?.id;
    ws = Sp.addSprint(ws, s.pid, { makeId: () => 'sp1', now: NOON, today: '2026-11-30' })!.ws;
    ws = (Sp.startSprint(ws, s.pid, 'sp1', { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    if (me) ws = Pj.editRoles(ws, s.pid, { kind: 'person', role: 'sm', person: me });
    const ret = Gf.figureSvg(ws, s.pid, 'retro', { row: 'sp1' });
    expect(ret).toContain('Scrum Master');
    expect(ret).toContain('Product Owner');
  });
});

describe('F-104 Scrum (V215) – S12 persönliche Kanban-Sheets mit Inside', () => {
  const board = (ws: Workspace, ids: string[]) => {
    const r = No.createView(ws, 'kanban', 'Mein Board', { id: 'mine' });
    const v = No.viewById(r.ws, 'mine')!;
    const cols = v.cols?.length ? v.cols.map((c, i) => (i === 0 ? { ...c, ids } : c)) : [{ id: 'c1', name: 'Offen', ids }];
    return { ...r.ws, noteViews: (r.ws.noteViews ?? []).map((x) => (x.id === 'mine' ? { ...x, cols } : x)) } as Workspace;
  };
  it('gilt nur auf gebundenem Desk mit laufendem Sprint, nie für Projekt-Boards', () => {
    const s = setup();
    const r = Sp.addSprint(s.get(), s.pid, { makeId: ids, now: NOON, today: '2026-11-30' })!;
    let ws = Sp.applyScrum(r.ws, { op: 'assign', note: s.a, sid: r.id }, NOON);
    ws = board(ws, [s.a, s.b]);
    expect(Pk.insideSprint(ws, '', 'mine')).toBeUndefined(); // Desk nicht gebunden
    ws = bindDesk(ws, '', s.pid);
    expect(boundProject(ws, '')).toBe(s.pid);
    expect(Pk.insideSprint(ws, '', 'mine')).toBeUndefined(); // Sprint noch geplant
    const st = Sp.startSprint(ws, s.pid, r.id, { now: NOON, today: '2026-11-30' });
    ws = 'ws' in st ? st.ws : ws;
    const hit = Pk.insideSprint(ws, '', 'mine')!;
    expect(hit.p.id).toBe(s.pid);
    expect(hit.run.id).toBe(r.id);
    expect(Pk.sprintCards(ws, 'mine', r.id)).toBe(1);
    expect(Pk.insideSprint(ws, 'anderer', 'mine')).toBeUndefined();
    // Projekt-Board: regelt das ProjectKanban selbst
    const pb = Pk.makeProjectBoard(ws, s.pid, { id: 'pb' })!;
    expect(Pk.insideSprint(pb.ws, '', 'pb')).toBeUndefined();
    // klassisch: keine Sprints
    const cl = Pj.editProject(ws, s.pid, { charter: { model: 'classic' } }, NOON);
    expect(Pk.insideSprint(cl, '', 'mine')).toBeUndefined();
  });
  it('V218: „Sprint-Stories hierher holen …“ – fehlende Stories, Spiegel bei Heimat-Board, sonst passende Spalte, Rückgängig', () => {
    const s = setup();
    const r = Sp.addSprint(s.get(), s.pid, { makeId: ids, now: NOON, today: '2026-11-30' })!;
    let ws = r.ws;
    for (const id of [s.a, s.b, s.c]) ws = Sp.applyScrum(ws, { op: 'assign', note: id, sid: r.id }, NOON);
    ws = No.setState(ws, s.c, 'done', { now: NOON });
    ws = board(ws, [s.a]);
    // b liegt schon auf einem anderen Kanban (Heimat) → kommt als Spiegel; c ohne Board → Spalte nach Zustand
    ws = No.createView(ws, 'kanban', 'Team', { id: 'team' }).ws;
    ws = (No.placeNote(ws, s.b, { view: 'team' }) as { ws: Workspace }).ws;
    const miss = Pk.sprintStoriesMissing(ws, 'mine', s.pid, r.id).map((n) => n.id);
    expect(miss).toEqual([s.b, s.c]);
    const colState = (c: { name: string }) => (/erledigt|fertig|done/i.test(c.name) ? 'done' : 'open');
    const got = Pk.pullSprintStories(ws, 'mine', miss, { now: NOON, colState });
    expect(got.mirrored).toEqual([s.b]);
    expect(got.placed).toEqual([s.c]);
    const v = No.viewById(got.ws, 'mine')!;
    expect(v.mirrors).toEqual([s.b]);
    const colOfC = v.cols!.find((c) => c.ids.includes(s.c))!;
    if (v.cols!.some((c) => colState(c) === 'done')) expect(colState(colOfC)).toBe('done');
    expect(No.noteById(got.ws, s.c)!.state).toBe('done'); // Zustand bleibt
    expect(Pk.sprintStoriesMissing(got.ws, 'mine', s.pid, r.id)).toEqual([]);
    // noch einmal holen ändert nichts
    expect(Pk.pullSprintStories(got.ws, 'mine', miss, { now: NOON, colState }).placed).toEqual([]);
    // Rückgängig: nur dieses Board, Heimat „team“ bleibt
    const back = Pk.unpullSprintStories(got.ws, 'mine', [...got.mirrored, ...got.placed], { now: NOON });
    expect(No.idsIn(No.viewById(back, 'mine')!)).toEqual([s.a]);
    expect('mirrors' in No.viewById(back, 'mine')!).toBe(false);
    expect(No.idsIn(No.viewById(back, 'team')!)).toContain(s.b);
  });
  it('merkt die Wahl „Zeigt: Sprint“ je Sheet (nur true wird gespeichert)', () => {
    expect(SP.parseSheetPrefs({ a: { sprint: true }, b: { sprint: 'ja' } })).toEqual({ a: { sprint: true } });
  });
});
