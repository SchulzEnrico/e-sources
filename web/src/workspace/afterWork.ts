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
 */
import type { AfterWork, Note, NoteView, PanelMeta, Pad, Project, Space, WorkPlan, Workspace } from './types';
import type { DocFile } from './docs';

export type { AfterWork, WorkPlan } from './types';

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
/** FS4: Das Rad erscheint, sobald ein Space als Arbeit markiert ist. */
export const hasWork = (ws: Workspace): boolean => ws.spheres.some((s) => s.work);

/** Arbeit an einem Space ein- oder ausschalten. */
export function setSpaceWork(ws: Workspace, id: string, work: boolean): Workspace {
  if (!ws.spheres.some((s) => s.id === id)) return ws;
  const spheres = ws.spheres.map((s) => {
    if (s.id !== id) return s;
    const { work: _w, ...rest } = s; // eslint-disable-line @typescript-eslint/no-unused-vars
    return work ? { ...rest, work: true as const } : rest;
  });
  return dropStaleHand({ ...ws, spheres });
}

/** Ohne Arbeits-Space gibt es keinen Feierabend – eine alte Stellung von Hand fällt weg. */
function dropStaleHand(ws: Workspace): Workspace {
  if (hasWork(ws) || !ws.afterWork) return ws;
  const { afterWork: _a, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

// ---------------------------------------------------------------- Space am Desk

export const deskSpaceOf = (ws: Workspace, desk: string): string => ws.deskSpaces?.[desk] ?? '';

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
  if (c) return c.space;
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

/** Ist jetzt Feierabend? Stellung von Hand (solange gültig) → Zeitplan → Arbeit. Ohne Arbeits-Space nie. */
export function isOff(ws: Workspace, now: number): boolean {
  if (!hasWork(ws)) return false;
  const hand = ws.afterWork;
  if (hand && (hand.until === undefined || now < hand.until)) return hand.off;
  return ws.workPlan ? plannedOff(ws.workPlan, new Date(now)) : false;
}

/** Woher kommt die Stellung? 'hand' = von Hand, 'plan' = Zeitplan, null = Arbeit ohne Zeitplan. */
export function offSource(ws: Workspace, now: number): 'hand' | 'plan' | null {
  const hand = ws.afterWork;
  if (hasWork(ws) && hand && (hand.until === undefined || now < hand.until)) return 'hand';
  return ws.workPlan && hasWork(ws) ? 'plan' : null;
}

/**
 * Schalter umlegen (geräteeigen). Stimmt die Wahl mit dem Zeitplan überein, folgt das Gerät wieder dem Plan;
 * sonst gilt die Wahl bis zum nächsten Wechsel im Plan (FS6). Ohne Plan gilt „Feierabend“ bis zum nächsten Umschalten.
 */
export function setOff(ws: Workspace, off: boolean, now: number): Workspace {
  const { afterWork: _a, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  if (!hasWork(ws)) return rest;
  const plan = ws.workPlan;
  if (plan) {
    if (plannedOff(plan, new Date(now)) === off) return rest;
    const until = nextChange(plan, now);
    return { ...rest, afterWork: { off, ...(until !== undefined ? { until } : {}) } };
  }
  return off ? { ...rest, afterWork: { off: true } } : rest;
}

/** FS6: Zurück zur Arbeit, während der Zeitplan Feierabend sagt → kurze Frage am Ort („Jetzt doch arbeiten?“). */
export const asksBack = (ws: Workspace, now: number): boolean => isOff(ws, now) && !!ws.workPlan && plannedOff(ws.workPlan, new Date(now));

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

/** Prüfer für „Feierabend blendet aus“; null = gerade Arbeit (nichts ausblenden). */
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
  if (!isOff(ws, now)) return null;
  const work = new Set(ws.spheres.filter((s) => s.work).map((s) => s.id));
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
  for (const key of ['notes', 'noteViews', 'docs', 'projects', 'decisions'] as const) {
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
        const hidden = old.sheets.filter((id) => !was.sheets.includes(id) && !p.sheets.includes(id));
        if (!hidden.length) return p;
        const sheets = [...p.sheets];
        for (const id of hidden) sheets.splice(Math.min(old.sheets.indexOf(id), sheets.length), 0, id);
        return { ...p, sheets, active: p.active === was.active && old.active !== was.active ? old.active : p.active };
      }),
    };
  }
  return out;
}

/** Eine Wahl im Menü „Space: …“ eines Elements. `space`: null = erben, '' = bewusst ohne, sonst Space-Id. */
export interface SpaceChoice { space: string | null; name: string; work: boolean; checked: boolean }

/**
 * V265 (FS1): Wahlen für den eigenen Space eines Elements – „erbt“ (mit dem Space, den es dann hätte), „ohne Space“
 * und jeder Space. Gleicher Aufbau für Portal, Pad, Sheet, Notiz, Dokument und Projekt.
 */
export function spaceChoices(ws: Workspace, kind: SpaceKind, id: string): { from: SpaceChoice; list: SpaceChoice[]; now: string } {
  const own = ownSpace(ws, kind, id);
  const inherited = spaceOf(setSpace(ws, kind, id, null), kind, id);
  const sp = spaceById(ws, inherited);
  const from: SpaceChoice = { space: null, name: sp?.name ?? '', work: !!sp?.work, checked: own === undefined };
  const list: SpaceChoice[] = [
    { space: '', name: '', work: false, checked: own === '' },
    ...ws.spheres.map((s) => ({ space: s.id, name: s.name, work: !!s.work, checked: own === s.id })),
  ];
  return { from, list, now: spaceById(ws, own ?? inherited)?.name ?? '' };
}

/** Name des Arbeits-Space, wegen dem ein Pad ruht (eigener bzw. geerbter Space, sonst der seines ersten ruhenden Sheets). */
export function offSpaceOfPad(ws: Workspace, pad: Pad): string {
  const own = spaceById(ws, spaceOfPad(ws, pad));
  if (own?.work) return own.name;
  for (const id of pad.sheets) {
    const v = ws.noteViews?.find((x) => x.id === id);
    const sp = v ? spaceById(ws, spaceOfSheet(ws, v)) : undefined;
    if (sp?.work) return sp.name;
  }
  return own?.name ?? '';
}
