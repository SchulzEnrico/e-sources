/**
 * V264 (F-116, Doc V218 Option B, FS1–FS8): Space am Desk mit Erbe und Schalter „Arbeit · Feierabend“.
 *
 * - Jeder Desk kann einen Space haben (`deskSpaces`, Main Desk = ''); ohne Space gilt er als privat (FS8).
 * - Portale, Pads, Sheets, Notizen, Dokumente und Projekte erben ihren Space; ein eigener Wert weicht ab
 *   ('' = bewusst ohne Space). Portale nutzen das vorbereitete Feld `sphere`, alle anderen `space`.
 *   Erbe: Portal → Desk · Pad → Desk · Sheet → Pad → Notes-Desk-Board des Desks · Projekt → Case → gebundener Desk
 *   → Eltern-Projekt · Notiz → Projekt → Eltern-Notiz → erstes Sheet · Dokument → Vorgang → Projekt.
 * - Ein Space mit `work` ist ein Arbeits-Space (FS2, vorbelegt bei „Geschäftlich“).
 * - „Feierabend“ blendet alles aus Arbeits-Spaces aus (FS3) – nichts wird gelöscht. Die Stellung von Hand ist
 *   geräteeigen (`afterWork`, FS7); der Zeitplan (`workPlan`, FS5) wird abgeglichen. Eine Stellung von Hand gegen den
 *   Zeitplan gilt bis zu dessen nächstem Wechsel (FS6).
 * - A542: Ein Space mit `priv` ruht umgekehrt bei der Arbeit. Im Urlaub (`vacation`) gilt durchgehend Feierabend, auch ohne
 *   Zeitplan; wer dann doch arbeitet, tut es bis Mitternacht.
 */
import { caseIdOf } from './caseDeskId';
import { restSpace } from './caseSpaces';
import type { AfterWork, Case, Note, NoteView, PanelMeta, Pad, Project, Space, Vacation, WorkPlan, Workspace } from './types';
import type { DocFile } from './docs';

export type { AfterWork, Vacation, WorkPlan } from './types';

/** Arten von Elementen mit eigenem Space. */
export type SpaceKind = 'panel' | 'pad' | 'sheet' | 'note' | 'doc' | 'project';

/** Namen, bei denen ein neuer Space gleich als Arbeit gilt (FS2). */
const WORK_NAMES = /^(geschäftlich|geschaeftlich|arbeit|beruf|beruflich|firma|büro|buero|job|business|work|office)$/i;
export const isWorkName = (name: string): boolean => WORK_NAMES.test(name.trim());

/** Zeitplan ab Werk, wenn man ihn einschaltet: Feierabend ab 17:30, Arbeit ab 08:00, Sa + So frei. */
export const PLAN_DEFAULT: WorkPlan = { off: '17:30', on: '08:00', free: [0, 6] };

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const toMin = (t: string): number => {
  const m = HHMM.exec(t);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
};

// ---------------------------------------------------------------- Lesen aus dem Speicher

/** Space je Desk; nur bekannte Desks ('' = Main Desk) und bekannte Spaces. */
export function parseDeskSpaces(v: unknown, deskIds: ReadonlySet<string>, spaceIds: ReadonlySet<string>): Record<string, string> | undefined {
  if (!isObj(v)) return undefined;
  const out: Record<string, string> = {};
  for (const [desk, s] of Object.entries(v)) if ((desk === '' || deskIds.has(desk)) && typeof s === 'string' && spaceIds.has(s)) out[desk] = s;
  return Object.keys(out).length ? out : undefined;
}

export function parseWorkPlan(v: unknown): WorkPlan | undefined {
  if (!isObj(v) || typeof v.off !== 'string' || typeof v.on !== 'string' || !HHMM.test(v.off) || !HHMM.test(v.on)) return undefined;
  const free = Array.isArray(v.free) ? [...new Set(v.free.filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort() : [];
  return { off: v.off, on: v.on, free };
}

export function parseAfterWork(v: unknown): AfterWork | undefined {
  if (!isObj(v) || typeof v.off !== 'boolean') return undefined;
  return { off: v.off, ...(typeof v.until === 'number' && Number.isFinite(v.until) ? { until: v.until } : {}) };
}

/** Eigener Space eines Elements: bekannte Id oder '' (bewusst ohne); sonst nichts (= erbt). */
export function spaceField(v: unknown, spaceIds: ReadonlySet<string>): string | undefined {
  return typeof v === 'string' && (v === '' || spaceIds.has(v)) ? v : undefined;
}

/**
 * Übernimmt das Feld `space` aus den gespeicherten Rohdaten in die gelesenen Elemente (die Leser der einzelnen
 * Arten kennen das Feld nicht). Gleiche Ids, unbekannte Spaces fallen weg.
 */
export function carrySpaces<T extends { id: string; space?: string }>(raw: unknown, list: T[], spaceIds: ReadonlySet<string>): T[] {
  if (!Array.isArray(raw) || !list.length) return list;
  const found = new Map<string, string>();
  for (const r of raw) if (isObj(r) && typeof r.id === 'string') {
    const s = spaceField(r.space, spaceIds);
    if (s !== undefined && !found.has(r.id)) found.set(r.id, s);
  }
  if (!found.size) return list;
  return list.map((x) => (found.has(x.id) ? { ...x, space: found.get(x.id) as string } : x));
}

// ---------------------------------------------------------------- Spaces

export const spaceById = (ws: Workspace, id: string | undefined): Space | undefined => (id ? ws.spheres.find((s) => s.id === id) : undefined);
export const isWorkSpace = (ws: Workspace, id: string | undefined): boolean => spaceById(ws, id)?.work === true;
/** FS4: Das Rad erscheint, sobald ein Space im Feierabend oder (A542) bei der Arbeit ruht. */
export const hasWork = (ws: Pick<Workspace, 'spheres'>): boolean => ws.spheres.some((s) => s.work || s.priv);
/** Ruht in dieser Stellung überhaupt etwas? Danach richtet sich, was beim Umschalten gesagt wird. */
export const restsIn = (ws: Workspace, off: boolean): boolean => ws.spheres.some((s) => (off ? s.work : s.priv));

/** Arbeit an einem Space ein- oder ausschalten. */
export function setSpaceWork(ws: Workspace, id: string, work: boolean): Workspace {
  if (!ws.spheres.some((s) => s.id === id)) return ws;
  const spheres = ws.spheres.map((s) => {
    if (s.id !== id) return s;
    const { work: _w, ...rest } = s; // eslint-disable-line @typescript-eslint/no-unused-vars
    if (!work) return rest;
    const { priv: _p, ...plain } = rest; // eslint-disable-line @typescript-eslint/no-unused-vars
    return { ...plain, work: true as const };
  });
  return dropStaleHand({ ...ws, spheres });
}

/** A542: Space bei der Arbeit ausblenden oder nicht. Ein Arbeits-Space kann das nicht. */
export function setSpacePriv(ws: Workspace, id: string, priv: boolean): Workspace {
  const s = ws.spheres.find((x) => x.id === id);
  if (!s || s.work || !!s.priv === priv) return ws;
  const { priv: _p, ...rest } = s; // eslint-disable-line @typescript-eslint/no-unused-vars
  return dropStaleHand({ ...ws, spheres: ws.spheres.map((x) => (x.id !== id ? x : priv ? { ...rest, priv: true as const } : rest)) });
}

/** Ohne Arbeits-Space gibt es keinen Feierabend – eine alte Stellung von Hand fällt weg. */
function dropStaleHand(ws: Workspace): Workspace {
  if (hasWork(ws) || !ws.afterWork) return ws;
  const { afterWork: _a, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

// ---------------------------------------------------------------- Space am Desk

/** A539: Liegt der Case dieses Desks in mehreren Spaces, gilt immer der Case, sonst was am Desk steht */
export const multiCaseOf = (ws: Workspace, desk: string): Case | undefined => { const id = caseIdOf(desk); return id ? ws.scenarios.find((c) => c.id === id && c.more?.length) : undefined; };
export const deskSpaceOf = (ws: Workspace, desk: string): string => { const c = multiCaseOf(ws, desk); return c ? restSpace(ws, c) : ws.deskSpaces?.[desk] ?? ''; };

/** Space eines Desks setzen (null bzw. '' = ohne Space). */
export function setDeskSpace(ws: Workspace, desk: string, space: string | null): Workspace {
  const known = desk === '' || ws.windows.some((w) => w.id === desk);
  if (!known) return ws;
  const all = { ...ws.deskSpaces };
  if (space && ws.spheres.some((s) => s.id === space)) all[desk] = space;
  else delete all[desk];
  const { deskSpaces: _d, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return Object.keys(all).length ? { ...rest, deskSpaces: all } : rest;
}

// ---------------------------------------------------------------- Erbe

/** Space eines Portals: eigener Wert, sonst der seines Desks. */
export const spaceOfPanel = (ws: Workspace, p: PanelMeta): string => p.sphere ?? deskSpaceOf(ws, p.win ?? '');

export const spaceOfPad = (ws: Workspace, pad: Pad): string => pad.space ?? deskSpaceOf(ws, pad.desk);

/** Sheet: eigener Wert → Pad, in dem es liegt → Notes & Docs Desk, dessen Board es zeigt → ohne. */
export function spaceOfSheet(ws: Workspace, view: NoteView): string {
  if (view.space !== undefined) return view.space;
  const pad = ws.pads?.find((p) => p.sheets.includes(view.id));
  if (pad) return spaceOfPad(ws, pad);
  for (const [desk, dn] of Object.entries(ws.deskNotes ?? {})) if (JSON.stringify(dn.board ?? null).includes(`"${view.id}"`)) return deskSpaceOf(ws, desk);
  return '';
}

/** Projekt: eigener Wert → Case → Desk, an den es gebunden ist → Eltern-Projekt → ohne. */
export function spaceOfProject(ws: Workspace, pr: Project, seen = new Set<string>()): string {
  if (pr.space !== undefined) return pr.space;
  const c = pr.scope ? ws.scenarios.find((x) => x.id === pr.scope) : undefined;
  if (c) return restSpace(ws, c);
  const bound = Object.entries(ws.deskProjects ?? {}).find(([, b]) => b.project === pr.id);
  if (bound && deskSpaceOf(ws, bound[0])) return deskSpaceOf(ws, bound[0]);
  if (pr.parent && !seen.has(pr.id)) {
    seen.add(pr.id);
    const up = ws.projects?.find((x) => x.id === pr.parent);
    if (up) return spaceOfProject(ws, up, seen);
  }
  return '';
}

/** Notiz: eigener Wert → Projekt → Eltern-Notiz → erstes Sheet, in dem sie liegt → ohne. */
export function spaceOfNote(ws: Workspace, n: Note, seen = new Set<string>()): string {
  if (n.space !== undefined) return n.space;
  if (n.project) {
    const pr = ws.projects?.find((x) => x.id === n.project);
    if (pr) return spaceOfProject(ws, pr);
  }
  if (n.parent && !seen.has(n.id)) {
    seen.add(n.id);
    const up = ws.notes?.find((x) => x.id === n.parent);
    if (up) return spaceOfNote(ws, up, seen);
  }
  const view = ws.noteViews?.find((v) => v.ids.includes(n.id) || v.cols?.some((c) => c.ids.includes(n.id)));
  return view ? spaceOfSheet(ws, view) : '';
}

/** Dokument: eigener Wert → Vorgang → Projekt → ohne. */
export function spaceOfDoc(ws: Workspace, d: DocFile): string {
  if (d.space !== undefined) return d.space;
  const task = d.task ? ws.notes?.find((n) => n.id === d.task) : undefined;
  if (task) return spaceOfNote(ws, task);
  const pr = d.project ? ws.projects?.find((x) => x.id === d.project) : undefined;
  return pr ? spaceOfProject(ws, pr) : '';
}

/** Space eines Elements nach Art und Id ('' = ohne bzw. unbekannt). */
export function spaceOf(ws: Workspace, kind: SpaceKind | 'desk', id: string): string {
  switch (kind) {
    case 'desk': return deskSpaceOf(ws, id);
    case 'panel': { const p = ws.panels.find((x) => x.id === id); return p ? spaceOfPanel(ws, p) : ''; }
    case 'pad': { const p = ws.pads?.find((x) => x.id === id); return p ? spaceOfPad(ws, p) : ''; }
    case 'sheet': { const v = ws.noteViews?.find((x) => x.id === id); return v ? spaceOfSheet(ws, v) : ''; }
    case 'note': { const n = ws.notes?.find((x) => x.id === id); return n ? spaceOfNote(ws, n) : ''; }
    case 'doc': { const d = ws.docs?.find((x) => x.id === id); return d ? spaceOfDoc(ws, d) : ''; }
    case 'project': { const p = ws.projects?.find((x) => x.id === id); return p ? spaceOfProject(ws, p) : ''; }
  }
}

/** Erbt das Element (kein eigener Wert)? */
export function inherits(ws: Workspace, kind: SpaceKind, id: string): boolean {
  const own = ownSpace(ws, kind, id);
  return own === undefined;
}

function ownSpace(ws: Workspace, kind: SpaceKind, id: string): string | undefined {
  const pick = <T extends { id: string }>(list: T[] | undefined, f: (x: T) => string | undefined) => {
    const x = list?.find((e) => e.id === id);
    return x ? f(x) : undefined;
  };
  switch (kind) {
    case 'panel': return pick(ws.panels, (p) => p.sphere);
    case 'pad': return pick(ws.pads, (p) => p.space);
    case 'sheet': return pick(ws.noteViews, (v) => v.space);
    case 'note': return pick(ws.notes, (n) => n.space);
    case 'doc': return pick(ws.docs, (d) => d.space);
    case 'project': return pick(ws.projects, (p) => p.space);
  }
}

/** Eigenen Space eines Elements setzen: Id, '' (bewusst ohne) oder null (wieder erben). */
export function setSpace(ws: Workspace, kind: SpaceKind, id: string, space: string | null): Workspace {
  if (space && !ws.spheres.some((s) => s.id === space)) return ws;
  const put = <T extends { id: string }>(list: T[], field: string): T[] =>
    list.map((x) => {
      if (x.id !== id) return x;
      const { [field]: _old, ...rest } = x as Record<string, unknown>; // eslint-disable-line @typescript-eslint/no-unused-vars
      return (space === null ? rest : { ...rest, [field]: space }) as T;
    });
  switch (kind) {
    case 'panel': return { ...ws, panels: put(ws.panels, 'sphere') };
    case 'pad': return ws.pads ? { ...ws, pads: put(ws.pads, 'space') } : ws;
    case 'sheet': return ws.noteViews ? { ...ws, noteViews: put(ws.noteViews, 'space') } : ws;
    case 'note': return ws.notes ? { ...ws, notes: put(ws.notes, 'space') } : ws;
    case 'doc': return ws.docs ? { ...ws, docs: put(ws.docs, 'space') } : ws;
    case 'project': return ws.projects ? { ...ws, projects: put(ws.projects, 'space') } : ws;
  }
}

/** Verweise auf nicht (mehr) vorhandene Spaces entfernen – nach dem Löschen eines Space und beim Laden. */
export function cleanSpaces(ws: Workspace): Workspace {
  const ids = new Set(ws.spheres.map((s) => s.id));
  const bad = (v: string | undefined) => v !== undefined && v !== '' && !ids.has(v);
  const strip = <T extends object>(list: T[] | undefined, field: string): T[] | undefined => {
    if (!list || !list.some((x) => bad((x as Record<string, string | undefined>)[field]))) return list;
    return list.map((x) => {
      if (!bad((x as Record<string, string | undefined>)[field])) return x;
      const { [field]: _old, ...rest } = x as Record<string, unknown>; // eslint-disable-line @typescript-eslint/no-unused-vars
      return rest as T;
    });
  };
  let next: Workspace = { ...ws, panels: strip(ws.panels, 'sphere') as PanelMeta[] };
  const lists = { pads: strip(ws.pads, 'space'), noteViews: strip(ws.noteViews, 'space'), notes: strip(ws.notes, 'space'), docs: strip(ws.docs, 'space'), projects: strip(ws.projects, 'space') };
  for (const [k, v] of Object.entries(lists)) if (v) next = { ...next, [k]: v };
  if (ws.deskSpaces && Object.values(ws.deskSpaces).some((s) => !ids.has(s))) {
    const deskSpaces = Object.fromEntries(Object.entries(ws.deskSpaces).filter(([, s]) => ids.has(s)));
    const { deskSpaces: _d, ...rest } = next; // eslint-disable-line @typescript-eslint/no-unused-vars
    next = Object.keys(deskSpaces).length ? { ...rest, deskSpaces } : rest;
  }
  return dropStaleHand(next);
}

// ---------------------------------------------------------------- Zeitplan und Schalter

/** Sagt der Zeitplan zu diesem Zeitpunkt „Feierabend“? */
export function plannedOff(plan: WorkPlan, at: Date): boolean {
  if (plan.free.includes(at.getDay())) return true;
  const min = at.getHours() * 60 + at.getMinutes();
  const off = toMin(plan.off);
  const on = toMin(plan.on);
  if (off === on) return false;
  return on < off ? min >= off || min < on : min >= off && min < on;
}

/** Nächster Zeitpunkt (ms), an dem der Zeitplan wechselt; undefined = wechselt nie (z. B. alle Tage frei). */
export function nextChange(plan: WorkPlan, now: number): number | undefined {
  const start = new Date(now);
  const cur = plannedOff(plan, start);
  const times: number[] = [];
  for (let d = 0; d <= 8; d++) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d);
    for (const t of ['00:00', plan.on, plan.off]) {
      const m = toMin(t);
      times.push(new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60).getTime());
    }
  }
  return [...new Set(times)].sort((a, b) => a - b).find((t) => t > now && plannedOff(plan, new Date(t)) !== cur);
}

// ---------------------------------------------------------------- Urlaub (A542)

/** So viele Urlaube lassen sich eintragen */
export const VACATION_MAX = 12;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** Kalendertag der Uhr dieses Geräts als JJJJ-MM-TT */
export const dayKey = (ms: number): string => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const midnightAfter = (now: number): number => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
const realDay = (v: unknown): v is string => { if (typeof v !== 'string' || !DAY.test(v)) return false; const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).getDate() === d; };
const dayAfter = (day: string): string => { const [y, m, d] = day.split('-').map(Number); return dayKey(new Date(y, m - 1, d + 1).getTime()); };

/** Sortiert, ohne Unsinn; was sich überschneidet oder direkt anschließt, wird ein Urlaub. */
export function parseVacation(v: unknown): Vacation[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Vacation[] = [];
  for (const x of v.flatMap((o) => (isObj(o) && realDay(o.from) && realDay(o.to) && o.from <= o.to ? [{ from: o.from, to: o.to }] : [])).sort((a, b) => a.from.localeCompare(b.from))) {
    const last = out[out.length - 1];
    if (last && x.from <= dayAfter(last.to)) last.to = x.to > last.to ? x.to : last.to;
    else out.push(x);
  }
  return out.length ? out.slice(0, VACATION_MAX) : undefined;
}

/** Der Urlaub, der gerade läuft */
export const vacationNow = (ws: Workspace, now: number): Vacation | undefined => { const d = dayKey(now); return ws.vacation?.find((v) => v.from <= d && d <= v.to); };

/** Urlaube setzen. Vergangene fallen weg; läuft danach einer, gilt er sofort, auch gegen eine Stellung von Hand. */
export function setVacation(ws: Workspace, list: readonly Vacation[], now: number): Workspace {
  const { vacation: _v, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  const clean = parseVacation(list.filter((v) => v.to >= dayKey(now)));
  const next: Workspace = clean ? { ...rest, vacation: clean } : rest;
  if (!vacationNow(next, now) || vacationNow(ws, now) || !next.afterWork) return next;
  const { afterWork: _a, ...free } = next; // eslint-disable-line @typescript-eslint/no-unused-vars
  return free;
}

/** Was gilt gerade ohne Stellung von Hand? Urlaub geht vor Zeitplan, ohne beides ist Arbeit. */
const dueOff = (ws: Workspace, now: number): boolean => !!vacationNow(ws, now) || (!!ws.workPlan && plannedOff(ws.workPlan, new Date(now)));

/** Ist jetzt Feierabend? Stellung von Hand (solange gültig) → Zeitplan → Arbeit. Ohne Arbeits-Space nie. */
export function isOff(ws: Workspace, now: number): boolean {
  if (!hasWork(ws)) return false;
  const hand = ws.afterWork;
  if (hand && (hand.until === undefined || now < hand.until)) return hand.off;
  return dueOff(ws, now);
}

/** Woher kommt die Stellung? 'hand' = von Hand, 'plan' = Zeitplan, null = Arbeit ohne Zeitplan. */
export function offSource(ws: Workspace, now: number): 'hand' | 'plan' | null {
  const hand = ws.afterWork;
  if (hasWork(ws) && hand && (hand.until === undefined || now < hand.until)) return 'hand';
  return (ws.workPlan || ws.vacation?.length) && hasWork(ws) ? 'plan' : null;
}

/**
 * Schalter umlegen (geräteeigen). Stimmt die Wahl mit dem Zeitplan überein, folgt das Gerät wieder dem Plan;
 * sonst gilt die Wahl bis zum nächsten Wechsel im Plan (FS6). Ohne Plan gilt „Feierabend“ bis zum nächsten Umschalten.
 */
export function setOff(ws: Workspace, off: boolean, now: number): Workspace {
  const { afterWork: _a, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  if (!hasWork(ws)) return rest;
  // A542: im Urlaub gilt „Arbeit“ nur bis Mitternacht, morgen ist wieder Urlaub
  if (vacationNow(ws, now)) return off ? rest : { ...rest, afterWork: { off, until: midnightAfter(now) } };
  const plan = ws.workPlan;
  if (plan) {
    if (plannedOff(plan, new Date(now)) === off) return rest;
    const until = nextChange(plan, now);
    return { ...rest, afterWork: { off, ...(until !== undefined ? { until } : {}) } };
  }
  return off ? { ...rest, afterWork: { off: true } } : rest;
}

/** FS6: Zurück zur Arbeit, während der Zeitplan Feierabend sagt → kurze Frage am Ort („Jetzt doch arbeiten?“). */
export const asksBack = (ws: Workspace, now: number): boolean => isOff(ws, now) && dueOff(ws, now);

/**
 * Zeitplan setzen (null = aus). Wer einen Plan setzt oder ändert, folgt ab dann dem Plan (eine Stellung von Hand fällt
 * weg); wer ihn ausschaltet, behält die Stellung, die gerade gilt.
 */
export function setWorkPlan(ws: Workspace, plan: WorkPlan | null, now: number): Workspace {
  const was = isOff(ws, now);
  const { workPlan: _p, afterWork: _a, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  const clean = plan ? parseWorkPlan(plan) : undefined;
  if (clean) return { ...rest, workPlan: clean };
  return plan ? ws : setOff(rest, was, now);
}

/** Abgelaufene Stellung von Hand wegräumen (beim Laden, im Takt der Uhr). */
export function tidyHand(ws: Workspace, now: number): Workspace {
  const hand = ws.afterWork;
  if (!hand || hand.until === undefined || now < hand.until) return dropStaleHand(ws);
  const { afterWork: _a, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

// ---------------------------------------------------------------- Ausblenden (FS3)

/** Prüfer dafür, was gerade ruht: im Feierabend die Arbeit, bei der Arbeit (A542) Spaces mit `priv`; null = nichts. */
export interface OffFilter {
  desk: (id: string) => boolean;
  panel: (p: PanelMeta) => boolean;
  pad: (p: Pad) => boolean;
  sheet: (v: NoteView) => boolean;
  note: (n: Note) => boolean;
  doc: (d: DocFile) => boolean;
  project: (p: Project) => boolean;
  space: (id: string | undefined) => boolean;
}

/** Ein Satz Prüfer für den Augenblick `now`: true = ausblenden. */
export function offFilter(ws: Workspace, now: number): OffFilter | null {
  const off = isOff(ws, now);
  if (!off && !restsIn(ws, false)) return null;
  const work = new Set(ws.spheres.filter((s) => (off ? s.work : s.priv)).map((s) => s.id));
  const w = (s: string | undefined) => !!s && work.has(s);
  return {
    desk: (id) => w(deskSpaceOf(ws, id)),
    panel: (p) => w(spaceOfPanel(ws, p)),
    // V265 (allgemeine Regel): ein Pad ruht auch, wenn alle seine Sheets ruhen – sonst stünde ein leeres Pad da
    pad: (p0) => { const p = ws.pads?.find((x) => x.id === p0.id) ?? p0; return w(spaceOfPad(ws, p)) || (p.sheets.length > 0 && p.sheets.every((id) => { const v = ws.noteViews?.find((x) => x.id === id); return !!v && w(spaceOfSheet(ws, v)); })); },
    sheet: (v) => w(spaceOfSheet(ws, v)),
    note: (n) => w(spaceOfNote(ws, n)),
    doc: (d) => w(spaceOfDoc(ws, d)),
    project: (p) => w(spaceOfProject(ws, p)),
    space: w,
  };
}

/**
 * V265 (FS3): Arbeitsfläche, wie sie im Feierabend zu sehen ist – Notizen, Sheets, Dokumente und Projekte aus
 * Arbeits-Spaces fehlen. Verweise (Sheet → Notiz-Ids, Pads → Sheets) bleiben stehen; Listen überspringen fehlende Ids.
 * Nur zum Anzeigen: was davon zurückgeschrieben wird, läuft über `keepHidden`.
 */
export function shownWs(ws: Workspace, f: OffFilter | null): Workspace {
  if (!f) return ws;
  let next = ws;
  const cut = <K extends 'notes' | 'noteViews' | 'docs' | 'projects'>(key: K, hide: (x: NonNullable<Workspace[K]>[number]) => boolean) => {
    const list = ws[key] as NonNullable<Workspace[K]>[number][] | undefined;
    if (!list || !list.some(hide)) return;
    next = { ...next, [key]: list.filter((x) => !hide(x)) };
  };
  cut('notes', (n) => f.note(n as Note));
  cut('noteViews', (v) => f.sheet(v as NoteView));
  cut('docs', (d) => f.doc(d as DocFile));
  cut('projects', (p) => f.project(p as Project));
  // Entscheidungen eines ruhenden Projekts ruhen mit (Suche, Listen)
  const goneProjects = new Set((ws.projects ?? []).filter((p) => f.project(p)).map((p) => p.id));
  if (goneProjects.size && ws.decisions?.some((d) => d.projectId && goneProjects.has(d.projectId))) {
    next = { ...next, decisions: ws.decisions.filter((d) => !(d.projectId && goneProjects.has(d.projectId))) };
  }
  // V266 (allgemeine Regel): Sheets und Spalten zeigen nur sichtbare Karten – Zähler, Positionen und „Alle …“
  // rechnen so mit dem, was zu sehen ist; `mapShown` übersetzt Positionen zurück, `keepHidden` holt die Karten zurück
  const goneNotes = new Set((ws.notes ?? []).filter((x) => f.note(x)).map((x) => x.id));
  if (goneNotes.size && next.noteViews?.some((v) => v.ids.some((id) => goneNotes.has(id)) || v.cols?.some((c) => c.ids.some((id) => goneNotes.has(id))))) {
    const keep = (ids: string[]) => (ids.some((id) => goneNotes.has(id)) ? ids.filter((id) => !goneNotes.has(id)) : ids);
    next = { ...next, noteViews: next.noteViews.map((v) => ({ ...v, ids: keep(v.ids), ...(v.cols ? { cols: v.cols.map((c) => ({ ...c, ids: keep(c.ids) })) } : {}) })) };
  }
  // V266: Meldungen zu ruhenden Projekten ruhen mit
  if (goneProjects.size && ws.feedback?.some((x) => x.project && goneProjects.has(x.project))) {
    next = { ...next, feedback: ws.feedback.filter((x) => !(x.project && goneProjects.has(x.project))) };
  }
  // V266: Personen, die nur über ruhende Projekte bzw. Karten vorkommen, ruhen mit (nie das eigene Profil)
  if (ws.persons?.length && (goneProjects.size || goneNotes.size)) {
    const seen = new Set<string>();
    const hid = new Set<string>();
    for (const pj of ws.projects ?? []) for (const r of pj.roles ?? []) if (r.person) (goneProjects.has(pj.id) ? hid : seen).add(r.person);
    for (const x of ws.notes ?? []) for (const id of [x.assignee, x.delegated?.person]) if (id) (goneNotes.has(x.id) ? hid : seen).add(id);
    for (const x of next.feedback ?? []) if (x.to) seen.add(x.to);
    const off = (pe: { id: string; me?: boolean }) => !pe.me && hid.has(pe.id) && !seen.has(pe.id);
    if (ws.persons.some(off)) next = { ...next, persons: ws.persons.filter((pe) => !off(pe)) };
  }
  // Pads zeigen nur Sheets, die nicht ruhen; das aktive Sheet rückt auf das erste sichtbare
  const gone = new Set((ws.noteViews ?? []).filter((v) => f.sheet(v)).map((v) => v.id));
  if (gone.size && ws.pads?.some((p) => p.sheets.some((id) => gone.has(id)))) {
    next = {
      ...next,
      pads: ws.pads.map((p) => {
        if (!p.sheets.some((id) => gone.has(id))) return p;
        const sheets = p.sheets.filter((id) => !gone.has(id));
        return { ...p, sheets, active: p.active && !gone.has(p.active) ? p.active : (sheets[0] ?? p.active) };
      }),
    };
  }
  return next;
}

/**
 * Gegenstück zu `shownWs`: Schreibt eine Ansicht eine ganze Arbeitsfläche zurück (Aktion `replace`), kommen die im
 * Feierabend ausgeblendeten Elemente aus `full` wieder hinein – Feierabend löscht nie etwas.
 */
export function keepHidden(full: Workspace, shown: Workspace, next: Workspace): Workspace {
  let out = next;
  for (const key of ['notes', 'noteViews', 'docs', 'projects', 'decisions', 'feedback', 'persons'] as const) {
    const all = (full[key] ?? []) as { id: string }[];
    const seen = new Set(((shown[key] ?? []) as { id: string }[]).map((x) => x.id));
    const have = new Set(((out[key] ?? []) as { id: string }[]).map((x) => x.id));
    const back = all.filter((x) => !seen.has(x.id) && !have.has(x.id));
    if (back.length) out = { ...out, [key]: [...((out[key] ?? []) as { id: string }[]), ...back] };
  }
  // ausgeblendete Sheets kommen in ihre Pads zurück (an ihre alte Stelle, soweit möglich), das aktive Sheet bleibt
  if (out.pads && full.pads) {
    const before = new Map(full.pads.map((p) => [p.id, p]));
    const seenPad = new Map((shown.pads ?? []).map((p) => [p.id, p]));
    out = {
      ...out,
      pads: out.pads.map((p) => {
        const old = before.get(p.id);
        const was = seenPad.get(p.id);
        if (!old || !was) return p;
        const sheets = reinsert(old.sheets, was.sheets, p.sheets);
        if (sheets === p.sheets) return p;
        return { ...p, sheets, active: p.active === was.active && old.active !== was.active ? old.active : p.active };
      }),
    };
  }
  // V266: ausgeblendete Karten kommen in ihre Sheets und Spalten zurück
  if (out.noteViews && full.noteViews) {
    const before = new Map(full.noteViews.map((v) => [v.id, v]));
    const seenView = new Map((shown.noteViews ?? []).map((v) => [v.id, v]));
    out = {
      ...out,
      noteViews: out.noteViews.map((v) => {
        const old = before.get(v.id);
        const was = seenView.get(v.id);
        return old && was && old !== was ? mergeView(old, was, v) : v;
      }),
    };
  }
  return out;
}

/** V266: Karten eines Sheets, die in der Ansicht (`was`) fehlten, kommen aus `old` in `v` zurück (Liste und Spalten). */
export function mergeView(old: NoteView, was: NoteView, v: NoteView): NoteView {
  const ids = reinsert(old.ids, was.ids, v.ids);
  const cols = v.cols?.map((c) => {
    const oc = old.cols?.find((x) => x.id === c.id);
    const wc = was.cols?.find((x) => x.id === c.id);
    const cids = oc && wc ? reinsert(oc.ids, wc.ids, c.ids) : c.ids;
    return cids === c.ids ? c : { ...c, ids: cids };
  });
  return ids === v.ids && (!cols || cols.every((c, i) => c === v.cols?.[i])) ? v : { ...v, ids, ...(cols ? { cols } : {}) };
}

/** V266: Was in `old` stand, in der Ansicht `was` fehlte und in `now` nicht neu vorkommt, kommt an seine alte Stelle zurück. */
export function reinsert(old: string[], was: string[], now: string[]): string[] {
  const hidden = old.filter((id) => !was.includes(id) && !now.includes(id));
  if (!hidden.length) return now;
  const out = [...now];
  // hinter den nächsten Vorgänger aus `old`, der noch da ist (sonst an den Anfang)
  for (const id of hidden) {
    let k = old.indexOf(id) - 1;
    while (k >= 0 && !out.includes(old[k])) k--;
    out.splice(k < 0 ? 0 : out.indexOf(old[k]) + 1, 0, id);
  }
  return out;
}

/**
 * V266 (allgemeine Regel): Stelle `to` in der sichtbaren Liste → Stelle in der ganzen Liste (beide ohne `id`, das
 * verschoben wird). Ziel ist der Platz vor dem sichtbaren Nachbarn bzw. direkt hinter dem letzten sichtbaren.
 */
export function fullIndex(full: string[], shown: string[], id: string | undefined, to: number): number {
  const vs = shown.filter((x) => x !== id);
  const fs = full.filter((x) => x !== id);
  if (to < vs.length) { const i = fs.indexOf(vs[Math.max(0, to)]); return i < 0 ? to : i; }
  if (!vs.length) { const i = id ? full.indexOf(id) : -1; return i < 0 ? fs.length : i; }
  const i = fs.indexOf(vs[vs.length - 1]);
  return i < 0 ? fs.length : i + 1;
}

/** Aktionen mit Positionen in Listen, die im Feierabend gefiltert sind (Rechnung nur über die Felder, nicht über den Typ). */
type PosAction = { type: string; [k: string]: unknown };

/**
 * V266 (allgemeine Regel): übersetzt eine Aktion aus einer gefilterten Ansicht (`shown`) auf die ganze Arbeitsfläche
 * (`full`) – Positionen in Pads, Sheets und Spalten; ein Pad mit ruhenden Sheets schließt nur seine sichtbaren Sheets
 * (es ruht dann weiter). Liefert die auszuführenden Aktionen (meist genau eine).
 */
export function mapShown<A extends PosAction>(full: Workspace, shown: Workspace, a: A): A[] {
  if (full === shown) return [a];
  const pad = (ws: Workspace, id: unknown) => ws.pads?.find((p) => p.id === id);
  const view = (ws: Workspace, id: unknown) => ws.noteViews?.find((v) => v.id === id);
  const list = (ws: Workspace, v: unknown, col: unknown): string[] | undefined => {
    const x = view(ws, v);
    return col ? x?.cols?.find((c) => c.id === col)?.ids : x?.ids;
  };
  const at = (v: unknown, col: unknown, id: unknown, idx: unknown): number | undefined => {
    if (typeof idx !== 'number') return undefined;
    const fl = list(full, v, col);
    const sl = list(shown, v, col);
    return fl && sl ? fullIndex(fl, sl, typeof id === 'string' ? id : undefined, idx) : idx;
  };
  switch (a.type) {
    case 'padMoveSheet': {
      const f = pad(full, a.id);
      const s = pad(shown, a.id);
      return f && s ? [{ ...a, to: fullIndex(f.sheets, s.sheets, a.sheet as string, a.to as number) }] : [a];
    }
    case 'padClose': {
      const f = pad(full, a.id);
      const s = pad(shown, a.id);
      if (!f || !s || f.sheets.length === s.sheets.length) return [a];
      return s.sheets.map((sheet) => ({ type: 'padCloseSheet', id: a.id, sheet }) as unknown as A);
    }
    case 'padRestoreSheet': {
      const u = a.undo as { padId?: string; sheet?: string; index?: number } | undefined;
      if (!u?.padId || typeof u.index !== 'number') return [a];
      const f = pad(full, u.padId);
      const s = pad(shown, u.padId);
      return f && s ? [{ ...a, undo: { ...u, index: fullIndex(f.sheets, s.sheets, u.sheet, u.index) } }] : [a];
    }
    case 'cardMove':
      return [{ ...a, index: at(a.view, a.col, a.note, a.index) }];
    case 'sheetAdd':
      return [{ ...a, index: at(a.view, a.col, undefined, a.index) }];
    case 'cardCopy':
      return [{ ...a, index: at(a.to ?? a.view, a.col, undefined, a.index) }];
    case 'colMoveAll':
    case 'colToSheet': {
      // Spaltenweite Aktionen betreffen im Feierabend nur die sichtbaren Karten
      const fl = list(full, a.view, a.col);
      const sl = list(shown, a.view, a.col);
      if (!fl || !sl || fl.length === sl.length) return [a];
      return sl.map((note) => (a.type === 'colMoveAll'
        ? { type: 'cardMove', view: a.view, note, col: a.to, ...(a.by ? { by: a.by } : {}) }
        : { type: 'sheetMoveTo', note, from: a.view, to: a.to, ...(a.by ? { by: a.by } : {}) }) as unknown as A);
    }
    case 'sheetRestore': {
      // Schnappschuss aus der Ansicht: ruhende Karten bleiben im Sheet
      const v = a.view as NoteView | undefined;
      const old = v && view(full, v.id);
      const was = v && view(shown, v.id);
      return v && old && was && old !== was ? [{ ...a, view: mergeView(old, was, v) }] : [a];
    }
    case 'sheetShift': {
      // Schritt über ruhende Karten hinweg: Ziel ist der sichtbare Nachbar
      const v = view(shown, a.view);
      if (!v || v.kind === 'eisenhower' || typeof a.by !== 'number') return [a];
      const col = v.cols?.find((c) => c.ids.includes(a.note as string));
      const sl = col ? col.ids : v.ids;
      const fl = list(full, a.view, col?.id);
      const i = sl.indexOf(a.note as string);
      if (!fl || i < 0) return [a];
      const j = Math.max(0, Math.min(sl.length - 1, i + a.by));
      const by = fl.indexOf(sl[j]) - fl.indexOf(a.note as string);
      return [{ ...a, by }];
    }
    default:
      return [a];
  }
}

/** Eine Wahl im Menü „Space: …“ eines Elements. `space`: null = erben, '' = bewusst ohne, sonst Space-Id. */
export interface SpaceChoice { space: string | null; name: string; work: boolean; /** A542 */ priv?: boolean; checked: boolean }

/**
 * V265 (FS1): Wahlen für den eigenen Space eines Elements – „erbt“ (mit dem Space, den es dann hätte), „ohne Space“
 * und jeder Space. Gleicher Aufbau für Portal, Pad, Sheet, Notiz, Dokument und Projekt.
 */
export function spaceChoices(ws: Workspace, kind: SpaceKind, id: string): { from: SpaceChoice; list: SpaceChoice[]; now: string } {
  const own = ownSpace(ws, kind, id);
  const inherited = spaceOf(setSpace(ws, kind, id, null), kind, id);
  const sp = spaceById(ws, inherited);
  const from: SpaceChoice = { space: null, name: sp?.name ?? '', work: !!sp?.work, ...(sp?.priv ? { priv: true } : {}), checked: own === undefined };
  const list: SpaceChoice[] = [
    { space: '', name: '', work: false, checked: own === '' },
    ...ws.spheres.map((s) => ({ space: s.id, name: s.name, work: !!s.work, ...(s.priv ? { priv: true } : {}), checked: own === s.id })),
  ];
  return { from, list, now: spaceById(ws, own ?? inherited)?.name ?? '' };
}

/** Name des Arbeits-Space, wegen dem ein Pad ruht (eigener bzw. geerbter Space, sonst der seines ersten ruhenden Sheets). */
export function offSpaceOfPad(ws: Workspace, pad: Pad, off = true): string {
  const rests = (s: Space) => !!(off ? s.work : s.priv);
  const own = spaceById(ws, spaceOfPad(ws, pad));
  if (own && rests(own)) return own.name;
  for (const id of pad.sheets) {
    const v = ws.noteViews?.find((x) => x.id === id);
    const sp = v ? spaceById(ws, spaceOfSheet(ws, v)) : undefined;
    if (sp && rests(sp)) return sp.name;
  }
  return own?.name ?? '';
}
