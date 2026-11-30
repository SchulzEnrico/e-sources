/**
 * F-104 Scrum (V212) – nach Entscheidungs-Doc V211 „E-Sources – Scrum (F-104)“, Option B „Scrum im Projekt“.
 * Vorbilder: Ablauf und Ansichten wie Jira Scrum (Backlog, Sprint starten/abschließen, Burndown, Velocity),
 * Sprint als Feld am Vorgang wie MS Project (Agile), Begriffe nach IPMA ICB4 (agiles Vorgehensmodell, Iteration).
 *
 * - S2: Sprints gibt es, wenn das Vorgehensmodell im Steckbrief „agil“ oder „hybrid“ ist (`scrumOn`).
 * - S3: Eine Story ist der Vorgang selbst (`Note.sprint`, `Note.storyPoints`) – keine neue Kartenart.
 * - S4: Story Points als Zahl, Fibonacci-Vorschläge `FIB`; „1 Punkt = n Stunden“ des Projekts rechnet um.
 * - S5: Sprint-Länge 1–4 Wochen (Standard 2), Arbeitskalender des Projekts zählt.
 * - S6: Abschließen wie Jira – offene Vorgänge in den nächsten Sprint oder zurück ins Backlog, mit Rückgängig.
 * - S8: Burndown (ideal gegen Ist) und Velocity der letzten 6 Sprints.
 *
 * Alles hier ist rein; Tests in sprints.test.ts.
 */
import type { Note, Project, ProjectRole, Sprint, SprintMeet, Workspace } from './types';
import { dayOf, isFinished, notesOf } from './notes';
import { editProject, projectById, rolesOf, ROLES_MAX, tasksOfProject } from './projects';
import { addDays, isWorkday, workdayFrom } from './schedule';
import { calendarFor, withCalendar } from './calendar';

export const FIB = [1, 2, 3, 5, 8, 13, 21] as const;
export const SPRINTS_MAX = 200;
export const POINTS_MAX = 999;
export const SPRINT_WEEKS = 2;
export const VELOCITY_SPAN = 6;
export const SPRINT_STATES: Sprint['state'][] = ['planned', 'active', 'closed'];

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const oneLine = (s: string, max: number) => s.replace(/\s+/g, ' ').trim().slice(0, max);
const randomId = () => `sp-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** S2: Bietet das Projekt Sprints an? (Vorgehensmodell im Steckbrief „agil“ oder „hybrid“) */
export const scrumOn = (p: Project | undefined): boolean => p?.charter?.model === 'agile' || p?.charter?.model === 'hybrid';
export const sprintsOf = (p: Project | undefined): Sprint[] => p?.sprints ?? [];
export const sprintById = (p: Project | undefined, sid: string | undefined): Sprint | undefined => (sid ? sprintsOf(p).find((s) => s.id === sid) : undefined);
export const activeSprint = (p: Project | undefined): Sprint | undefined => sprintsOf(p).find((s) => s.state === 'active');
/** S5: Sprint-Länge in Wochen (1–4, Standard 2). */
export const weeksOf = (p: Project | undefined): number => Math.min(4, Math.max(1, Math.round(p?.sprintWeeks ?? SPRINT_WEEKS)));

/** S4: Story Points säubern – Zahl 0–999, eine Nachkommastelle; sonst keine. */
export function cleanPoints(v: unknown): number | undefined {
  if (!isNum(v) || v < 0) return undefined;
  return Math.round(Math.min(POINTS_MAX, v) * 10) / 10;
}

/** S4: Story Points in Stunden – nur, wenn das Projekt „1 Punkt = n Stunden“ kennt. */
export const pointsToHours = (p: Project | undefined, pts: number | undefined): number | undefined => (p?.points && isNum(pts) ? pts * p.points : undefined);

export function setSprints(ws: Workspace, pid: string, sprints: Sprint[], now: number): Workspace {
  return editProject(ws, pid, { sprints: sprints.length ? sprints : undefined }, now);
}

/** Vorschlag für Start und Ende des nächsten Sprints (S5): nach dem letzten Sprint, sonst ab heute; Arbeitskalender zählt. */
export function nextSprintDates(ws: Workspace, pid: string, today = dayOf()): { start: string; end: string } {
  const p = projectById(ws, pid);
  return withCalendar(calendarFor(ws, pid), () => {
    const ends = sprintsOf(p).map((s) => s.end).filter(isDay).sort();
    const after = ends.length ? addDays(ends[ends.length - 1], 1) : today;
    const start = workdayFrom(after < today && !ends.length ? today : after);
    const end = workdayFrom(addDays(start, weeksOf(p) * 7 - 1), true);
    return { start, end: end < start ? start : end };
  });
}

/** Neuer Sprint „Sprint n“ (geplant), Termine nach `nextSprintDates`. */
export function addSprint(ws: Workspace, pid: string, opts: { name?: string; goal?: string; makeId?: () => string; now?: number; today?: string } = {}): { ws: Workspace; id: string } | null {
  const p = projectById(ws, pid);
  if (!p) return null;
  const list = sprintsOf(p);
  if (list.length >= SPRINTS_MAX) return null;
  const now = opts.now ?? Date.now();
  const taken = new Set(list.map((s) => s.name.toLocaleLowerCase('de')));
  let n = list.length + 1;
  while (taken.has(`sprint ${n}`)) n++;
  const name = oneLine(opts.name ?? '', 60) || `Sprint ${n}`;
  const ids = new Set(list.map((s) => s.id));
  let id = (opts.makeId ?? randomId)();
  while (ids.has(id)) id = `${id}x`;
  const goal = oneLine(opts.goal ?? '', 500);
  const s: Sprint = { id, name, state: 'planned', ...nextSprintDates(ws, pid, opts.today), ...(goal ? { goal } : {}) };
  return { ws: setSprints(ws, pid, [...list, s], now), id };
}

/** Name, Ziel und Termine ändern (leer = Feld entfernen; Name bleibt bei leer; Ende vor Start wird nicht übernommen). */
export function editSprint(ws: Workspace, pid: string, sid: string, patch: Partial<Pick<Sprint, 'name' | 'goal' | 'start' | 'end'>>, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  const list = sprintsOf(p);
  const i = list.findIndex((s) => s.id === sid);
  if (i < 0) return ws;
  const s: Sprint = { ...list[i] };
  if (patch.name !== undefined) {
    const n = oneLine(patch.name, 60);
    if (n) s.name = n;
  }
  if (patch.goal !== undefined) {
    const g = oneLine(patch.goal, 500);
    if (g) s.goal = g;
    else delete s.goal;
  }
  for (const k of ['start', 'end'] as const) {
    if (patch[k] === undefined) continue;
    const v = patch[k];
    if (v === '') delete s[k];
    else if (isDay(v)) s[k] = v;
  }
  if (s.start && s.end && s.end < s.start) return ws;
  const next = [...list];
  next[i] = s;
  return setSprints(ws, pid, next, now);
}

/** S11 (V214, Doc V211): Scrum-Rollen als Instanzen der Projektorganisation (Scrum Guide 2020) – feste Ids. */
export const SCRUM_ROLES: readonly ProjectRole[] = [
  { id: 'po', name: 'Product Owner', parent: 'lead', tasks: 'Product Backlog pflegen und ordnen, Stories und Sprint-Ziel mit dem Team formulieren, Stakeholder einbinden', powers: 'Entscheidet über Reihenfolge im Product Backlog und Abnahme der Stories', duty: 'Wert des Produkts' },
  { id: 'sm', name: 'Scrum Master', parent: 'lead', kind: 'staff', link: 'tech', tasks: 'Scrum einführen, Scrum-Termine ermöglichen und moderieren, Hindernisse beseitigen', powers: 'Leitet die Scrum-Termine, darf Hindernisse eskalieren', duty: 'Wirksamkeit des Scrum-Teams' },
  { id: 'dev', name: 'Entwicklungsteam', parent: 'po', tasks: 'Sprint planen, Stories umsetzen, täglich im Daily Scrum abstimmen', powers: 'Entscheidet selbst, wie die Arbeit im Sprint erledigt wird', duty: 'Fertiges Inkrement nach der Definition of Done' },
];
export const SCRUM_ROLE_IDS = SCRUM_ROLES.map((r) => r.id);
/** Welche Scrum-Rollen fehlen im Projekt? */
export const missingScrumRoles = (p: Project | undefined): ProjectRole[] => {
  const have = new Set(rolesOf(p).map((r) => r.id));
  return SCRUM_ROLES.filter((r) => !have.has(r.id));
};
/** S11: fehlende Scrum-Rollen anlegen (Übergeordnete nur, wenn vorhanden; vorhandene bleiben, wie sie sind). */
export function addScrumRoles(ws: Workspace, pid: string, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  const miss = missingScrumRoles(p);
  if (!p || !miss.length) return ws;
  const roles = rolesOf(p);
  for (const r of miss) {
    if (roles.length >= ROLES_MAX) break;
    const up = r.parent && roles.some((x) => x.id === r.parent) ? r.parent : undefined;
    const { parent: _p, ...rest } = r; // eslint-disable-line @typescript-eslint/no-unused-vars
    roles.push({ ...rest, ...(up ? { parent: up } : {}) });
  }
  return editProject(ws, pid, { roles }, now);
}

/** S9 (V214): Texte für Sprint-Bericht und Retrospektive. */
export const SPRINT_TEXT_KEYS = ['review', 'good', 'improve', 'actions'] as const;
export type SprintTextKey = (typeof SPRINT_TEXT_KEYS)[number];
export const SPRINT_TEXT_MAX = 4000;
const cleanLong = (v: string) => v.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, SPRINT_TEXT_MAX);

/** Text eines Sprints für Bericht/Retro lesen. */
export function sprintText(s: Sprint | undefined, key: SprintTextKey): string | undefined {
  if (!s) return undefined;
  return key === 'review' ? s.review : s.retro?.[key];
}

/** S9 (V214): Ergebnis des Reviews bzw. Retro-Feld setzen (leer = entfernen). Auch bei abgeschlossenen Sprints erlaubt. */
export function setSprintText(ws: Workspace, pid: string, sid: string, key: SprintTextKey, v: string, now = Date.now()): Workspace {
  const list = sprintsOf(projectById(ws, pid));
  const i = list.findIndex((x) => x.id === sid);
  if (i < 0 || !SPRINT_TEXT_KEYS.includes(key)) return ws;
  const t = cleanLong(v);
  const s: Sprint = { ...list[i] };
  if (key === 'review') {
    if (t) s.review = t;
    else delete s.review;
  } else {
    const r = { ...(s.retro ?? {}) };
    if (t) r[key] = t;
    else delete r[key];
    if (Object.keys(r).length) s.retro = r;
    else delete s.retro;
  }
  if (sprintText(list[i], key) === (t || undefined)) return ws;
  const next = [...list];
  next[i] = s;
  return setSprints(ws, pid, next, now);
}

/** S9 (V214): Sprints für Sprint-Bericht und Retrospektive – laufender und abgeschlossene, neueste zuerst. */
export function reportSprints(p: Project | undefined): Sprint[] {
  const rank = (s: Sprint) => (s.state === 'active' ? Infinity : s.closed?.at ?? 0);
  return sprintsOf(p).filter((s) => s.state !== 'planned').sort((a, b) => rank(b) - rank(a));
}

/** S5: Sprint-Länge des Projekts (1–4 Wochen). */
export const setSprintWeeks = (ws: Workspace, pid: string, weeks: number, now = Date.now()): Workspace =>
  editProject(ws, pid, { sprintWeeks: weeks === SPRINT_WEEKS ? undefined : Math.min(4, Math.max(1, Math.round(weeks))) }, now);

export interface SprintUndo {
  pid: string;
  sprint: Sprint;
  index: number;
  notes: string[];
}

/** Sprint löschen: seine Vorgänge gehen ins Product Backlog zurück. */
export function removeSprint(ws: Workspace, pid: string, sid: string, now = Date.now()): { ws: Workspace; undo: SprintUndo } | null {
  const p = projectById(ws, pid);
  const list = sprintsOf(p);
  const index = list.findIndex((s) => s.id === sid);
  if (index < 0) return null;
  const hit = notesOf(ws).filter((n) => n.project === pid && n.sprint === sid).map((n) => n.id);
  const out = setSprints(ws, pid, list.filter((s) => s.id !== sid), now);
  return { ws: { ...out, notes: notesOf(out).map((n) => (hit.includes(n.id) ? withSprint(n, undefined, now) : n)) }, undo: { pid, sprint: list[index], index, notes: hit } };
}

export function undoRemoveSprint(ws: Workspace, u: SprintUndo, now = Date.now()): Workspace {
  const p = projectById(ws, u.pid);
  if (!p) return ws;
  const list = sprintsOf(p).filter((s) => s.id !== u.sprint.id);
  // nur ein laufender Sprint: kam inzwischen einer dazu, kehrt der gelöschte als geplant zurück
  const back: Sprint = u.sprint.state === 'active' && activeSprint(p) ? { ...u.sprint, state: 'planned' } : u.sprint;
  list.splice(Math.min(u.index, list.length), 0, back);
  const out = setSprints(ws, u.pid, list, now);
  return { ...out, notes: notesOf(out).map((n) => (u.notes.includes(n.id) && n.project === u.pid && !n.sprint ? withSprint(n, u.sprint.id, now) : n)) };
}

function withSprint(n: Note, sid: string | undefined, now: number): Note {
  if (sid) return { ...n, sprint: sid, changed: now };
  const { sprint: _s, ...rest } = n; // eslint-disable-line @typescript-eslint/no-unused-vars
  return { ...rest, changed: now };
}

/** Vorgang einem Sprint zuordnen (leer = zurück ins Product Backlog). Abgeschlossene Sprints nehmen nichts mehr auf. */
export function setNoteSprint(ws: Workspace, noteId: string, sid: string | undefined, now = Date.now()): Workspace {
  const n = notesOf(ws).find((x) => x.id === noteId);
  if (!n?.project || (n.sprint ?? undefined) === (sid || undefined)) return ws;
  const p = projectById(ws, n.project);
  if (sid) {
    const s = sprintById(p, sid);
    if (!s || s.state === 'closed') return ws;
  }
  return { ...ws, notes: notesOf(ws).map((x) => (x.id === noteId ? withSprint(x, sid || undefined, now) : x)) };
}

/** S4: Story Points setzen (undefined/ungültig = entfernen). */
export function setStoryPoints(ws: Workspace, noteId: string, pts: number | undefined, now = Date.now()): Workspace {
  const v = cleanPoints(pts);
  return {
    ...ws,
    notes: notesOf(ws).map((n) => {
      if (n.id !== noteId || n.storyPoints === v) return n;
      if (v !== undefined) return { ...n, storyPoints: v, changed: now };
      const { storyPoints: _p, ...rest } = n; // eslint-disable-line @typescript-eslint/no-unused-vars
      return { ...rest, changed: now };
    }),
  };
}

/** Vorgänge mit Unter-Vorgängen sind Sammelvorgänge (PSP) – keine Stories. */
function storiesOf(ws: Workspace, pid: string): Note[] {
  const all = tasksOfProject(ws, pid);
  const parents = new Set(all.map((n) => n.parent).filter((x): x is string => !!x));
  return all.filter((n) => !parents.has(n.id) && !n.template);
}

/** Vorgänge eines Sprints (Reihenfolge wie in der Library). */
export const sprintTasks = (ws: Workspace, pid: string, sid: string): Note[] => storiesOf(ws, pid).filter((n) => n.sprint === sid);

/** S7: Product Backlog – offene Stories ohne (gültigen) Sprint, in der Reihenfolge `Project.backlog`, Rest dahinter. */
export function backlogTasks(ws: Workspace, pid: string): Note[] {
  const p = projectById(ws, pid);
  const known = new Set(sprintsOf(p).map((s) => s.id));
  const open = storiesOf(ws, pid).filter((n) => !isFinished(n.state) && !(n.sprint && known.has(n.sprint)));
  const rank = new Map((p?.backlog ?? []).map((id, i) => [id, i]));
  return open
    .map((n, i) => ({ n, r: rank.get(n.id) ?? rank.size + i }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.n);
}

/** S7: Vorgang im Product Backlog verschieben (Ziehen bzw. Alt+Pfeile); `to` = neue Stelle in der sichtbaren Liste. */
export function moveInBacklog(ws: Workspace, pid: string, noteId: string, to: number, now = Date.now()): Workspace {
  const ids = backlogTasks(ws, pid).map((n) => n.id);
  const from = ids.indexOf(noteId);
  if (from < 0) return ws;
  const at = Math.max(0, Math.min(ids.length - 1, Math.round(to)));
  if (at === from) return ws;
  ids.splice(from, 1);
  ids.splice(at, 0, noteId);
  return editProject(ws, pid, { backlog: ids }, now);
}

export interface SprintSum {
  /** Stories im Sprint / davon erledigt */
  count: number;
  doneCount: number;
  /** Summe Story Points / davon erledigt */
  points: number;
  done: number;
  /** Stories ohne Schätzung */
  unestimated: number;
}

export function sumOf(notes: readonly Note[]): SprintSum {
  const fin = notes.filter((n) => isFinished(n.state));
  const pts = (l: readonly Note[]) => Math.round(l.reduce((s, n) => s + (n.storyPoints ?? 0), 0) * 10) / 10;
  return { count: notes.length, doneCount: fin.length, points: pts(notes), done: pts(fin), unestimated: notes.filter((n) => n.storyPoints === undefined).length };
}

export const sprintSum = (ws: Workspace, pid: string, sid: string): SprintSum => sumOf(sprintTasks(ws, pid, sid));

export type StartResult = { ws: Workspace } | { error: 'missing' | 'active' | 'closed' };

/** Sprint starten: nur einer läuft; Zusage = Summe der Points; fehlende Termine nach S5. */
export function startSprint(ws: Workspace, pid: string, sid: string, opts: { now?: number; today?: string } = {}): StartResult {
  const p = projectById(ws, pid);
  const list = sprintsOf(p);
  const i = list.findIndex((s) => s.id === sid);
  if (i < 0) return { error: 'missing' };
  if (list[i].state === 'closed') return { error: 'closed' };
  const run = activeSprint(p);
  if (run && run.id !== sid) return { error: 'active' };
  if (list[i].state === 'active') return { ws };
  const today = opts.today ?? dayOf(opts.now);
  const now = opts.now ?? Date.now();
  const start = list[i].start ?? today;
  const end = list[i].end ?? withCalendar(calendarFor(ws, pid), () => workdayFrom(addDays(start, weeksOf(p) * 7 - 1), true));
  const s: Sprint = { ...list[i], state: 'active', start, end: end < start ? start : end, committed: sprintSum(ws, pid, sid).points };
  const next = [...list];
  next[i] = s;
  return { ws: setSprints(ws, pid, next, now) };
}

export interface CloseUndo {
  pid: string;
  /** Sprints vor dem Abschluss (auch ein neu angelegter Folgesprint verschwindet wieder) */
  sprints: Sprint[];
  /** Vorgänge, die verschoben wurden → ihr Sprint vorher */
  moved: string[];
  from: string;
}

export type CloseResult = { ws: Workspace; undo: CloseUndo; carried: number; next?: string } | null;

/**
 * S6: Sprint abschließen wie Jira – erledigte Stories bleiben im Sprint (Velocity), offene gehen
 * `to: 'next'` in den nächsten geplanten Sprint (fehlt einer, wird er angelegt) oder `to: 'backlog'` zurück ins Backlog.
 */
export function closeSprint(ws: Workspace, pid: string, sid: string, to: 'next' | 'backlog', opts: { now?: number; today?: string; makeId?: () => string } = {}): CloseResult {
  const p = projectById(ws, pid);
  const s = sprintById(p, sid);
  if (!p || !s || s.state !== 'active') return null;
  const now = opts.now ?? Date.now();
  const today = opts.today ?? dayOf(now);
  const before = sprintsOf(p);
  const tasks = sprintTasks(ws, pid, sid);
  const open = tasks.filter((n) => !isFinished(n.state)).map((n) => n.id);
  const sum = sumOf(tasks);
  const closed: Sprint = { ...s, state: 'closed', end: s.end ?? today, closed: { at: now, done: sum.done, carried: open.length } };
  let out = setSprints(ws, pid, before.map((x) => (x.id === sid ? closed : x)), now);
  let next: string | undefined;
  if (to === 'next' && open.length) {
    next = sprintsOf(projectById(out, pid)).find((x) => x.state === 'planned')?.id;
    if (!next) {
      const made = addSprint(out, pid, { now, today, makeId: opts.makeId });
      if (made) {
        out = made.ws;
        next = made.id;
      }
    }
  }
  const dest = to === 'next' ? next : undefined;
  out = { ...out, notes: notesOf(out).map((n) => (open.includes(n.id) ? withSprint(n, dest, now) : n)) };
  return { ws: out, undo: { pid, sprints: before, moved: open, from: sid }, carried: open.length, ...(dest ? { next: dest } : {}) };
}

/** Rückgängig für `closeSprint`: Sprints wie vorher, verschobene Vorgänge zurück in den Sprint. */
export function undoCloseSprint(ws: Workspace, u: CloseUndo, now = Date.now()): Workspace {
  if (!projectById(ws, u.pid)) return ws;
  const out = setSprints(ws, u.pid, u.sprints, now);
  return { ...out, notes: notesOf(out).map((n) => (u.moved.includes(n.id) && n.project === u.pid ? withSprint(n, u.from, now) : n)) };
}

/** Tag, an dem ein Vorgang erledigt wurde (letzter Zustandswechsel auf erledigt/archiviert im Verlauf). */
export function finishedDay(n: Note): string | undefined {
  if (!isFinished(n.state)) return undefined;
  for (let i = n.trail.length - 1; i >= 0; i--) {
    const e = n.trail[i];
    if (e.what === 'state' && (e.detail === 'done' || e.detail === 'archived')) return dayOf(e.at);
  }
  return dayOf(n.changed);
}

export interface BurnPoint {
  day: string;
  /** ideale Rest-Points am Ende des Tages */
  ideal: number;
  /** tatsächliche Rest-Points am Ende des Tages (nur bis heute) */
  actual?: number;
}

/**
 * S8: Burndown eines Sprints über seine Arbeitstage (Arbeitskalender des Projekts). Umfang = Points der Stories
 * im Sprint; ideal fällt gleichmäßig auf 0, Ist = Umfang minus bis zum Tag erledigte Points.
 */
export function burndown(ws: Workspace, pid: string, sid: string, today = dayOf()): { total: number; points: BurnPoint[] } | null {
  const s = sprintById(projectById(ws, pid), sid);
  if (!s?.start || !s.end) return null;
  const tasks = sprintTasks(ws, pid, sid);
  // V213: abgeschlossen = Umfang der Zusage (weitergegebene Stories zählen als nicht erledigt, wie in Jira)
  const closed = s.state === 'closed' && s.closed;
  const total = closed && s.committed !== undefined ? Math.max(s.committed, sumOf(tasks).done) : sumOf(tasks).points;
  const days = withCalendar(calendarFor(ws, pid), () => {
    const out: string[] = [];
    for (let d = s.start!; d <= s.end! && out.length < 400; d = addDays(d, 1)) if (isWorkday(d)) out.push(d);
    return out;
  });
  if (!days.length) return { total, points: [] };
  const fin = tasks.map((n) => ({ d: finishedDay(n), pts: n.storyPoints ?? 0 })).filter((x) => x.d);
  const r1 = (v: number) => Math.round(v * 10) / 10;
  // abgeschlossen: Ist bis zum Abschlusstag (höchstens bis zum Ende)
  const last = closed ? (dayOf(s.closed!.at) < s.end ? dayOf(s.closed!.at) : s.end) : today;
  return {
    total,
    points: days.map((day, i) => {
      const ideal = r1(total * (1 - (i + 1) / days.length));
      if (day > last!) return { day, ideal };
      const done = fin.filter((x) => x.d! <= day).reduce((a, x) => a + x.pts, 0);
      return { day, ideal, actual: r1(total - done) };
    }),
  };
}

export interface VelocityRow {
  id: string;
  name: string;
  committed: number;
  done: number;
}

/** S8: Velocity – zugesagte und erledigte Points der letzten abgeschlossenen Sprints (höchstens `span`), mit Schnitt. */
export function velocity(p: Project | undefined, span = VELOCITY_SPAN): { rows: VelocityRow[]; average: number } {
  const rows = sprintsOf(p)
    .filter((s) => s.state === 'closed' && s.closed)
    .sort((a, b) => a.closed!.at - b.closed!.at)
    .slice(-span)
    .map((s) => ({ id: s.id, name: s.name, committed: s.committed ?? 0, done: s.closed!.done }));
  const average = rows.length ? Math.round((rows.reduce((a, r) => a + r.done, 0) / rows.length) * 10) / 10 : 0;
  return { rows, average };
}

// ---------------------------------------------------------------- geprüftes Laden

/** Sprints aus gespeicherten Daten: nur gültige Einträge, Ids eindeutig, höchstens ein laufender Sprint. */
/** V217 (F-104): Wer unterschreibt welches Sprint-Blatt – 12.2 Product Owner, 12.3 Scrum Master. */
export const SPRINT_SIGN = { sprintReport: { key: 'inkPo', role: 'po', label: 'Unterschrift Product Owner' }, retro: { key: 'inkSm', role: 'sm', label: 'Unterschrift Scrum Master' } } as const;
export type SprintInkKey = 'inkPo' | 'inkSm';

/** V217 (F-104): Tinte der Unterschrift setzen (null = entfernen). Auch bei abgeschlossenen Sprints erlaubt. */
export function setSprintInk(ws: Workspace, pid: string, sid: string, key: SprintInkKey, ref: string | null, now = Date.now()): Workspace {
  if (key !== 'inkPo' && key !== 'inkSm') return ws;
  const list = sprintsOf(projectById(ws, pid));
  const i = list.findIndex((x) => x.id === sid);
  if (i < 0) return ws;
  const v = typeof ref === 'string' && ref ? ref.slice(0, 120) : undefined;
  if (list[i][key] === v) return ws;
  const s: Sprint = { ...list[i] };
  if (v) s[key] = v;
  else delete s[key];
  const next = [...list];
  next[i] = s;
  return setSprints(ws, pid, next, now);
}

const MEET_KEY = /^(planning|daily|review|retro):\d{4}-\d{2}-\d{2}$/;
const MEET_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** V218 (F-104): gespeicherte Ausnahmen der Scrum-Termine prüfen (höchstens 400). */
export function parseSprintMeets(v: unknown): Sprint['meets'] | undefined {
  if (!isObj(v)) return undefined;
  const out: NonNullable<Sprint['meets']> = {};
  for (const [k, r] of Object.entries(v)) {
    if (Object.keys(out).length >= 400) break;
    if (!MEET_KEY.test(k) || !isObj(r)) continue;
    const m: SprintMeet = {};
    if (r.off === true) m.off = true;
    if (isDay(r.day)) m.day = r.day;
    if (typeof r.start === 'string' && MEET_TIME.test(r.start)) m.start = r.start;
    if (Object.keys(m).length) out[k] = m;
  }
  return Object.keys(out).length ? out : undefined;
}

export function parseSprints(v: unknown): Sprint[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Sprint[] = [];
  for (const r of v) {
    if (out.length >= SPRINTS_MAX) break;
    if (!isObj(r) || typeof r.id !== 'string' || !r.id || out.some((s) => s.id === r.id)) continue;
    const state = SPRINT_STATES.includes(r.state as Sprint['state']) ? (r.state as Sprint['state']) : 'planned';
    const s: Sprint = { id: r.id, name: (typeof r.name === 'string' && oneLine(r.name, 60)) || 'Sprint', state: state === 'active' && out.some((x) => x.state === 'active') ? 'planned' : state };
    if (typeof r.goal === 'string' && oneLine(r.goal, 500)) s.goal = oneLine(r.goal, 500);
    if (isDay(r.start)) s.start = r.start;
    if (isDay(r.end) && !(s.start && r.end < s.start)) s.end = r.end;
    const c = cleanPoints(r.committed);
    if (c !== undefined) s.committed = c;
    if (s.state === 'closed' && isObj(r.closed) && isNum(r.closed.at)) {
      s.closed = { at: r.closed.at, done: cleanPoints(r.closed.done) ?? 0, carried: isNum(r.closed.carried) && r.closed.carried >= 0 ? Math.floor(r.closed.carried) : 0 };
    }
    // S9 (V214): Review und Retrospektive
    if (typeof r.review === 'string' && cleanLong(r.review)) s.review = cleanLong(r.review);
    if (isObj(r.retro)) {
      const rt: NonNullable<Sprint['retro']> = {};
      for (const k of ['good', 'improve', 'actions'] as const) if (typeof r.retro[k] === 'string' && cleanLong(r.retro[k] as string)) rt[k] = cleanLong(r.retro[k] as string);
      if (Object.keys(rt).length) s.retro = rt;
    }
    for (const k of ['inkPo', 'inkSm'] as const) if (typeof r[k] === 'string' && r[k]) s[k] = (r[k] as string).slice(0, 120);
    const meets = parseSprintMeets(r.meets);
    if (meets) s.meets = meets;
    out.push(s);
  }
  return out.length ? out : undefined;
}

/** Felder `sprints`, `sprintWeeks`, `backlog` eines gespeicherten Projekts. */
export function parseProjectScrum(r: Record<string, unknown>): Partial<Pick<Project, 'sprints' | 'sprintWeeks' | 'backlog'>> {
  const out: Partial<Pick<Project, 'sprints' | 'sprintWeeks' | 'backlog'>> = {};
  const sprints = parseSprints(r.sprints);
  if (sprints) out.sprints = sprints;
  if (isNum(r.sprintWeeks) && r.sprintWeeks >= 1 && r.sprintWeeks <= 4) out.sprintWeeks = Math.round(r.sprintWeeks);
  if (Array.isArray(r.backlog)) {
    const ids = [...new Set(r.backlog.filter((x): x is string => typeof x === 'string' && !!x))].slice(0, 5000);
    if (ids.length) out.backlog = ids;
  }
  return out;
}

/** Felder `sprint`, `storyPoints` einer gespeicherten Notiz (ob der Sprint zum Projekt gehört, prüft `cleanSprintRef`). */
export function parseNoteScrum(v: Record<string, unknown>): Partial<Pick<Note, 'sprint' | 'storyPoints'>> {
  const out: Partial<Pick<Note, 'sprint' | 'storyPoints'>> = {};
  if (typeof v.sprint === 'string' && v.sprint) out.sprint = v.sprint;
  const pts = cleanPoints(v.storyPoints);
  if (pts !== undefined) out.storyPoints = pts;
  return out;
}

/** Sprint der Notiz entfernen, wenn er nicht (mehr) zu ihrem Projekt gehört. */
export function cleanSprintRef(n: Note, projects: ReadonlyMap<string, Project>): Note {
  if (!n.sprint || (n.project && sprintById(projects.get(n.project), n.sprint))) return n;
  const { sprint: _s, ...rest } = n; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

/** Backlog-Reihenfolge auf vorhandene Notizen kürzen. */
export function cleanBacklog(p: Project, noteIds: ReadonlySet<string>): Project {
  if (!p.backlog) return p;
  const backlog = p.backlog.filter((id) => noteIds.has(id));
  if (backlog.length === p.backlog.length) return p;
  const out = { ...p };
  if (backlog.length) out.backlog = backlog;
  else delete out.backlog;
  return out;
}

// ---------------------------------------------------------------- Aktion für den Workspace-Reducer

/** Eine Scrum-Änderung (Ids und Tag kommen aus der Oberfläche, damit alles rein und wiederholbar bleibt). */
export type ScrumOp =
  | { op: 'model'; pid: string; model: 'agile' | 'hybrid' }
  | { op: 'roles'; pid: string }
  | { op: 'add'; pid: string; id: string; today: string; name?: string; goal?: string }
  | { op: 'edit'; pid: string; sid: string; patch: Partial<Pick<Sprint, 'name' | 'goal' | 'start' | 'end'>> }
  | { op: 'weeks'; pid: string; weeks: number }
  | { op: 'text'; pid: string; sid: string; key: SprintTextKey; value: string }
  | { op: 'remove'; pid: string; sid: string }
  | { op: 'restore'; undo: SprintUndo }
  | { op: 'assign'; note: string; sid?: string }
  | { op: 'points'; note: string; pts?: number }
  | { op: 'rank'; pid: string; note: string; to: number }
  | { op: 'start'; pid: string; sid: string; today: string }
  | { op: 'close'; pid: string; sid: string; to: 'next' | 'backlog'; today: string; nextId: string }
  | { op: 'reopen'; undo: CloseUndo };

export function applyScrum(ws: Workspace, o: ScrumOp, now = Date.now()): Workspace {
  switch (o.op) {
    case 'model': {
      // S11 (V214): mit dem Vorgehen kommen Product Owner, Scrum Master und Entwicklungsteam in die Rollenliste
      const p = projectById(ws, o.pid);
      return p ? addScrumRoles(editProject(ws, o.pid, { charter: { ...p.charter, model: o.model } }, now), o.pid, now) : ws;
    }
    case 'roles':
      return addScrumRoles(ws, o.pid, now);
    case 'add':
      return addSprint(ws, o.pid, { name: o.name, goal: o.goal, makeId: () => o.id, now, today: o.today })?.ws ?? ws;
    case 'edit':
      return editSprint(ws, o.pid, o.sid, o.patch, now);
    case 'weeks':
      return setSprintWeeks(ws, o.pid, o.weeks, now);
    case 'text':
      return setSprintText(ws, o.pid, o.sid, o.key, o.value, now);
    case 'remove':
      return removeSprint(ws, o.pid, o.sid, now)?.ws ?? ws;
    case 'restore':
      return undoRemoveSprint(ws, o.undo, now);
    case 'assign':
      return setNoteSprint(ws, o.note, o.sid, now);
    case 'points':
      return setStoryPoints(ws, o.note, o.pts, now);
    case 'rank':
      return moveInBacklog(ws, o.pid, o.note, o.to, now);
    case 'start': {
      const r = startSprint(ws, o.pid, o.sid, { now, today: o.today });
      return 'ws' in r ? r.ws : ws;
    }
    case 'close':
      return closeSprint(ws, o.pid, o.sid, o.to, { now, today: o.today, makeId: () => o.nextId })?.ws ?? ws;
    case 'reopen':
      return undoCloseSprint(ws, o.undo, now);
  }
}
