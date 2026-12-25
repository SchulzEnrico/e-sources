/**
 * F-206: Notizen und Ansichten – Datenmodell (Schritt 1).
 *
 * Eine Notiz ist ein eigenes Objekt (Workspace.notes); ein Tab zeigt nur darauf (Tab.note).
 * Ansichten (Notizblock, To-do-Liste, Kanban-Board, Eisenhower-Matrix) ordnen Notizen nur an
 * (Workspace.noteViews); eine Notiz kann in mehreren Ansichten zugleich liegen, ohne Kopie.
 * Alles hier sind reine Funktionen: Workspace rein, neuer Workspace raus.
 */
import * as PB from './planBase';
import { REST_TEXT as R } from './terms';
import { inScope, newNoteProject } from './deskProject';
import type {
  Note,
  NoteAttachment,
  NoteDraft,
  NoteDraftField,
  NoteColumn,
  ColState,
  NoteEvent,
  NoteEventKind,
  NoteLink,
  NoteRel,
  NoteOrigin,
  NoteState,
  NoteView,
  NoteViewKind,
  PanelMeta,
  Tab,
  Workspace,
} from './types';
import { DOCS_ALL, TAB_MAX, newId } from './workspace';
import * as ND from './noteDoc';
import { wsMediaRefs } from './fieldMedia';
import { parseNoteExtras, parseSheetExtras, parseWip } from './noteObjects';
import { cleanFieldDefs } from './cardFields';
import { parseColColor } from './columnLook';
import { cleanWatch } from './watch';
import { cleanMirrors } from './mirrors';
import * as FT from './focusTimer';
import * as Rp from './repeat';
import { BOARD_START_TEXT, SHEET_NAME_TEXT } from './terms';

/** Höchstens so viele Notizen je Ansicht (Unter-Notizen zählen nicht). V326: 1000 statt 200 – die Prüfliste (208 Punkte)
 *  lief an die alte Grenze, die Punkte ab 201 kamen still nicht an. */
export const VIEW_MAX = 1000;
/** Höchstens so viele Spalten je Kanban-Board. */
export const COLUMN_MAX = 20;
/** V121 (F-231 K3): so viele archivierte Spalten bleiben je Board. */
export const ARCHIVED_COL_MAX = 50;
/** Höchstens so viele Einträge in der Spur einer Notiz (älteste fallen weg). */
export const TRAIL_MAX = 200;
/** Textänderungen derselben Person innerhalb dieser Zeit ergeben einen Spur-Eintrag. */
export const EDIT_MERGE_MS = 10 * 60 * 1000;
/** Länge des Titel-Vorschlags aus der ersten Zeile. */
export const TITLE_MAX = 80;

export const NOTE_STATES: readonly NoteState[] = ['open', 'waiting', 'doing', 'review', 'done', 'archived'];
export const VIEW_KINDS: readonly NoteViewKind[] = ['block', 'todo', 'kanban', 'eisenhower'];
/** Spalten eines neuen Kanban-Boards. */
export const KANBAN_START: readonly string[] = BOARD_START_TEXT.start; // V242 (NF-04): in der Sprache der Oberfläche
/** V86 (K2): Bedeutung der Start-Spalten. */
export const KANBAN_STATES: readonly ColState[] = ['open', 'doing', 'done'];
const COL_STATES: readonly ColState[] = ['open', 'doing', 'review', 'done'];

/** Wer und wann – für die Spur. */
export interface Act {
  now?: number;
  by?: string;
}

export const notesOf = (ws: Workspace): Note[] => ws.notes ?? [];
export const viewsOf = (ws: Workspace): NoteView[] => ws.noteViews ?? [];
export const noteById = (ws: Workspace, id: string): Note | undefined => notesOf(ws).find((n) => n.id === id);
export const viewById = (ws: Workspace, id: string): NoteView | undefined => viewsOf(ws).find((v) => v.id === id);

/** Erledigt im Sinne von Vorgängern und Fortschritt. */
export const isFinished = (s: NoteState) => s === 'done' || s === 'archived';
/**
 * V185 (Doc „W3 und laufende Projekte“, ICB4): Zählt die Notiz mit? Archivierte Notizen eines Projekts bleiben
 * Teil seiner Dokumentation (PSP, Phasen, Fortschritt, Register, Formulare); nur freie Notizen fallen heraus.
 */
export const countsIn = (n: Note) => n.state !== 'archived' || !!n.project;

/** Lokales Datum JJJJ-MM-TT. */
export function dayOf(now: number = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Titel oder Vorschlag aus der ersten Zeile mit Inhalt (ohne Markdown-Zeichen am Anfang). */
/** V79: Bild-Zeile (`![…](es-img:…)`) zählt weder für Titel noch für die Suche */
const IMG_ONLY = /^!\[(?:[^\]\\]|\\.)*\]\(es-img:[A-Za-z0-9_-]+\)\s*$/;

export function titleOf(n: Pick<Note, 'title' | 'text'>): string {
  const own = n.title.trim();
  if (own) return own;
  // V283 (F-268): Verweise [[Titel|Kennung]] zählen mit ihrem Titel
  const line = ND.refsPlain(n.text)
    .split('\n')
    .map((l) => l.replace(IMG_ONLY, '').replace(/^\s*(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+|>\s*)/, '').replace(/\\(.)/g, '$1').replace(/[*_`~]/g, '').trim())
    .find((l) => l.length > 0);
  if (!line) return '';
  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1).trimEnd()}…` : line;
}

/** Leere Notiz (wird beim Schließen des Tabs still verworfen). */
export function isEmptyNote(ws: Workspace, n: Note): boolean {
  return !n.title.trim() && !n.text.trim() && !(n.attach?.length) && !notesOf(ws).some((c) => c.parent === n.id);
}

function withNotes(ws: Workspace, notes: Note[]): Workspace {
  return { ...ws, notes };
}

function withViews(ws: Workspace, views: NoteView[]): Workspace {
  return { ...ws, noteViews: views };
}

/** Spur um einen Eintrag ergänzen; Textänderungen derselben Person werden zusammengefasst. */
export function addEvent(trail: readonly NoteEvent[], what: NoteEventKind, act: Act = {}, detail?: string): NoteEvent[] {
  const at = act.now ?? Date.now();
  const last = trail[trail.length - 1];
  if (what === 'edited' && last && last.what === 'edited' && last.by === act.by && at - last.at < EDIT_MERGE_MS) {
    return [...trail.slice(0, -1), { ...last, at }];
  }
  const ev: NoteEvent = { at, what, ...(act.by ? { by: act.by } : {}), ...(detail ? { detail } : {}) };
  return trimTrail([...trail, ev]);
}

/** V122 (F-231 K7): höchstens so viele Kommentare je Notiz (zählen nicht gegen TRAIL_MAX). */
export const COMMENTS_MAX = 500;

/** Spur kürzen: übrige Ereignisse auf TRAIL_MAX, Kommentare auf COMMENTS_MAX – älteste fallen zuerst weg. */
export function trimTrail(trail: readonly NoteEvent[]): NoteEvent[] {
  const ev = trail.filter((e) => e.what !== 'comment').length;
  const cm = trail.length - ev;
  if (ev <= TRAIL_MAX && cm <= COMMENTS_MAX) return [...trail];
  let dropEv = Math.max(0, ev - TRAIL_MAX);
  let dropCm = Math.max(0, cm - COMMENTS_MAX);
  return trail.filter((e) => {
    if (e.what === 'comment') return dropCm > 0 ? (dropCm--, false) : true;
    return dropEv > 0 ? (dropEv--, false) : true;
  });
}

function patchNote(ws: Workspace, id: string, fn: (n: Note) => Note): Workspace {
  let hit = false;
  const notes = notesOf(ws).map((n) => {
    if (n.id !== id) return n;
    hit = true;
    return fn(n);
  });
  return hit ? withNotes(ws, notes) : ws;
}

function note(ws: Workspace, id: string, ev: NoteEventKind, act: Act, detail: string | undefined, fn: (n: Note) => Note): Workspace {
  const at = act.now ?? Date.now();
  return patchNote(ws, id, (n) => ({ ...fn(n), changed: at, trail: addEvent(n.trail, ev, act, detail) }));
}

// ---------- Anlegen und ändern ----------

export type NoteInit = Partial<Omit<Note, 'id' | 'trail' | 'created' | 'changed'>>;

/** Neue Notiz (am Ende der Library). */
export function createNote(ws: Workspace, init: NoteInit = {}, act: Act & { id?: string; via?: NoteOrigin['via'] } = {}): { ws: Workspace; id: string } {
  const at = act.now ?? Date.now();
  const id = act.id ?? newId();
  const n: Note = {
    title: '',
    text: '',
    state: 'open',
    ...init,
    id,
    trail: addEvent([], 'created', act),
    created: at,
    changed: at,
  };
  // V117 (PD4): auf einem gebundenen Desk bekommt eine neue Notiz das gezeigte Projekt
  if (!('project' in init)) {
    const pj = newNoteProject();
    if (pj && ws.projects?.some((p) => p.id === pj)) n.project = pj;
  }
  if (!n.origin) n.origin = { via: act.via ?? 'hand', at: new Date(at).toISOString(), ...(act.by ? { by: act.by } : {}) };
  if (n.parent && !noteById(ws, n.parent)) delete n.parent;
  return { ws: withNotes(ws, [...notesOf(ws), n]), id };
}

/** Felder, die sich frei ändern lassen (Zustand, Eltern und Vorgänger haben eigene Funktionen). */
export type NotePatch = Partial<
  Pick<Note, 'title' | 'text' | 'category' | 'tags' | 'important' | 'urgent' | 'notBefore' | 'due' | 'dueTime' | 'repeat' | 'waitReason' | 'attach' | 'delegated' | 'remind' | 'place' | 'origin' | 'assignee' | 'effort' | 'cover' | 'fields' | 'votes'>
>;

/** Notiz ändern; `undefined` im Patch entfernt das Feld. */
export function updateNote(ws: Workspace, id: string, patch: NotePatch, act: Act = {}): Workspace {
  const keys = Object.keys(patch) as (keyof NotePatch)[];
  if (keys.length === 0) return ws;
  const ev: NoteEventKind = 'delegated' in patch ? 'delegated' : 'attach' in patch ? 'attached' : 'edited';
  const detail = ev === 'delegated' ? patch.delegated?.to : undefined;
  return note(ws, id, ev, act, detail, (n) => {
    const out: Note = { ...n };
    for (const k of keys) {
      const v = patch[k];
      if (v === undefined || (k !== 'title' && k !== 'text' && v === '')) delete (out as unknown as Record<string, unknown>)[k];
      else (out as unknown as Record<string, unknown>)[k] = v;
    }
    // V186 (F-107, T8): Ist von Hand geändert → Differenz als Eintrag „von Hand“
    return 'effort' in patch ? FT.handDiff(n, out, Date.now()) : out;
  });
}

/** Weitergeleitet an … (Teilen-Menü, anderes Gerät, eigenes Board). */
export function markForwarded(ws: Workspace, id: string, to: string, act: Act = {}): Workspace {
  const at = act.now ?? Date.now();
  return note(ws, id, 'forwarded', act, to, (n) => ({ ...n, forwarded: [...(n.forwarded ?? []), { at, to }] }));
}

// ---------- Zustand ----------

/** Liegt die Notiz in einer Ansicht mit Regel „Abnahme nötig“? */
export function needsReview(ws: Workspace, id: string): boolean {
  return viewsWith(ws, id).some((v) => v.review);
}

/**
 * Zustand setzen. Bei Regel „Abnahme nötig“ wird aus „erledigt“ erst „in Prüfung“
 * (bestätigen mit confirmReview). „wartet“ ohne Grund ist erlaubt.
 */
export function setState(ws: Workspace, id: string, state: NoteState, act: Act = {}, reason?: string): Workspace {
  const n = noteById(ws, id);
  if (!n) return ws;
  const next: NoteState = state === 'done' && n.state !== 'review' && needsReview(ws, id) ? 'review' : state;
  if (next === n.state && (next !== 'waiting' || reason === n.waitReason)) return ws;
  // V287 (F-271): wiederkehrende Aufgabe – erledigt zählt in der Spur, die Notiz bleibt offen mit dem nächsten Termin
  if (next === 'done' && Rp.repeats(n)) return note(ws, id, 'state', act, 'done', (x) => Rp.repeatNote(x, dayOf(act.now)));
  return note(ws, id, 'state', act, next, (x) => {
    const out: Note = { ...x, state: next };
    if (next === 'waiting' && reason?.trim()) out.waitReason = reason.trim();
    else delete out.waitReason;
    return out;
  });
}

/** „in Prüfung“ bestätigen → erledigt. */
export function confirmReview(ws: Workspace, id: string, act: Act = {}): Workspace {
  const n = noteById(ws, id);
  if (!n || n.state !== 'review') return ws;
  if (Rp.repeats(n)) return note(ws, id, 'state', act, 'done', (x) => Rp.repeatNote(x, dayOf(act.now)));
  return note(ws, id, 'state', act, 'done', (x) => ({ ...x, state: 'done' }));
}

export type WaitCause = 'hand' | 'after' | 'date' | 'notBefore';

export interface StateInfo {
  state: NoteState;
  /** Warum „wartet“ (nur bei wartet). */
  cause?: WaitCause;
  /** Grund von Hand bzw. Ids der offenen Vorgänger. */
  reason?: string;
  blockers?: string[];
  /** Frühester Beginn (JJJJ-MM-TT), wenn er in der Zukunft liegt. */
  from?: string;
}

/** Tag (JJJJ-MM-TT) um `days` Tage verschieben. */
export function shiftDay(day: string, days: number): string {
  if (!days) return day;
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Frühester Beginn: „nicht beginnen vor“ und die Vorgänger (V65, M3: jede Anordnungsbeziehung plant
 * den Termin). EA: „fällig am“ des Vorgängers + Zeitabstand; AA: dessen „nicht beginnen vor“ +
 * Zeitabstand. EE und AE begrenzen das Ende, nicht den Beginn (kommt mit dem Netzplan).
 */
export function earliestStart(ws: Workspace, n: Note): string | undefined {
  let best = n.notBefore;
  for (const l of n.after ?? []) {
    const p = noteById(ws, l.id);
    if (!p || isFinished(p.state)) continue;
    const base = l.rel === 'EA' ? p.due : l.rel === 'AA' ? p.notBefore : undefined;
    if (!base) continue;
    const day = shiftDay(base, l.lag ?? 0);
    if (!best || day > best) best = day;
  }
  return best;
}

/** Hält `l` den Beginn des Nachfolgers auf? EA: bis der Vorgänger erledigt ist, AA: bis er begonnen hat. */
function blocks(l: NoteLink, p: Note): boolean {
  if (!l.wait) return false;
  if (l.rel === 'EA') return !isFinished(p.state);
  if (l.rel === 'AA') return p.state === 'open' || p.state === 'waiting';
  return false; // EE/AE sperren erst das Abhaken (kommt mit Kanban)
}

/** Angezeigter Zustand: „offen“ wird von selbst zu „wartet“ bei offenem Vorgänger oder vor dem frühesten Beginn. */
export function stateOf(ws: Workspace, n: Note, today: string = dayOf()): StateInfo {
  if (n.state === 'waiting') return { state: 'waiting', cause: 'hand', ...(n.waitReason ? { reason: n.waitReason } : {}) };
  if (n.state !== 'open') return { state: n.state };
  const blockers = (n.after ?? [])
    .filter((l) => {
      const p = noteById(ws, l.id);
      return !!p && blocks(l, p);
    })
    .map((l) => l.id);
  if (blockers.length) return { state: 'waiting', cause: 'after', blockers };
  const from = earliestStart(ws, n);
  if (from && from > today) return { state: 'waiting', cause: from === n.notBefore ? 'notBefore' : 'date', from };
  return { state: 'open' };
}

// ---------- Unter-Notizen ----------

export const childrenOf = (ws: Workspace, id: string): Note[] => notesOf(ws).filter((n) => n.parent === id);

/** Alle Nachkommen (Tiefensuche, in Reihenfolge der Library). */
export function descendantsOf(ws: Workspace, id: string): Note[] {
  const out: Note[] = [];
  const seen = new Set<string>([id]);
  const walk = (pid: string) => {
    for (const c of childrenOf(ws, pid)) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      out.push(c);
      walk(c.id);
    }
  };
  walk(id);
  return out;
}

/** Fortschritt über die direkten Unter-Notizen. */
export function progress(ws: Workspace, id: string): { done: number; total: number } {
  const kids = childrenOf(ws, id).filter(countsIn);
  return { done: kids.filter((c) => isFinished(c.state)).length, total: kids.length };
}

/** Die nächsten offenen Unter-Notizen (für die Karte, schrittweise blasser). */
export function nextOpenChildren(ws: Workspace, id: string, max = 3): Note[] {
  return childrenOf(ws, id)
    .filter((c) => !isFinished(c.state))
    .slice(0, max);
}

export type LinkResult = { ok: true; ws: Workspace } | { ok: false; reason: 'self' | 'missing' | 'circle'; path?: string[] };

/**
 * Eltern-Notiz setzen (genau eine) oder mit `undefined` lösen. Kreise (Notiz unter ihre eigene
 * Unter-Notiz) werden verhindert; `path` zeigt den Weg von der Notiz bis zur gewünschten Eltern-Notiz.
 */
export function setParent(ws: Workspace, id: string, parent: string | undefined, act: Act = {}): LinkResult {
  const n = noteById(ws, id);
  if (!n) return { ok: false, reason: 'missing' };
  if (parent === undefined) {
    if (!n.parent) return { ok: true, ws };
    return { ok: true, ws: note(ws, id, 'parent', act, undefined, (x) => {
      const { parent: _p, ...rest } = x;
      return rest;
    }) };
  }
  if (parent === id) return { ok: false, reason: 'self' };
  if (!noteById(ws, parent)) return { ok: false, reason: 'missing' };
  // Weg nach oben von der gewünschten Eltern-Notiz – trifft er die Notiz selbst, wäre es ein Kreis
  const up: string[] = [parent];
  let cur = noteById(ws, parent);
  while (cur?.parent && up.length <= notesOf(ws).length) {
    if (cur.parent === id) return { ok: false, reason: 'circle', path: [id, ...up.reverse()] };
    up.push(cur.parent);
    cur = noteById(ws, cur.parent);
  }
  if (n.parent === parent) return { ok: true, ws };
  return { ok: true, ws: note(ws, id, 'parent', act, parent, (x) => ({ ...x, parent })) };
}

// ---------- Vorgänger (Netzplan) ----------

/** Nachfolger: Notizen, die `id` als Vorgänger haben. */
export function successorsOf(ws: Workspace, id: string): { note: Note; link: NoteLink }[] {
  const out: { note: Note; link: NoteLink }[] = [];
  for (const n of notesOf(ws)) {
    const l = n.after?.find((x) => x.id === id);
    if (l) out.push({ note: n, link: l });
  }
  return out;
}

/** Wie ein Vorgänger eingetragen wird; fehlt die Art, gilt EA (Normalfolge). */
export interface LinkSpec {
  rel?: NoteRel;
  lag?: number;
  wait?: boolean;
}

export const NOTE_RELS: readonly NoteRel[] = ['EA', 'AA', 'EE', 'AE'];

/** Vorgänger in gespeicherter Form (ohne leere Angaben). */
export function linkOf(id: string, spec: LinkSpec = {}): NoteLink {
  const lag = spec.lag && Number.isFinite(spec.lag) ? Math.round(spec.lag) : 0;
  return { id, rel: spec.rel ?? 'EA', ...(lag ? { lag } : {}), ...(spec.wait ? { wait: true } : {}) };
}

/** Weg über Vorgänger von `from` zurück bis `to` (Breitensuche), sonst null. */
function predPath(ws: Workspace, from: string, to: string): string[] | null {
  const prev = new Map<string, string>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) {
      const path = [cur];
      let k = cur;
      while (prev.has(k)) {
        k = prev.get(k)!;
        path.push(k);
      }
      return path.reverse();
    }
    for (const l of noteById(ws, cur)?.after ?? []) {
      if (seen.has(l.id)) continue;
      seen.add(l.id);
      prev.set(l.id, cur);
      queue.push(l.id);
    }
  }
  return null;
}

/**
 * Vorgänger `pred` für `id` eintragen (pred kommt vor id). Gibt es den Bezug schon, ändert sich
 * nur die Art. Kreise werden verhindert: `path` ist der Kreis in Reihenfolge „kommt vor“,
 * beginnend und endend mit `id` (z. B. [id, pred, …, id]).
 */
export function addLink(ws: Workspace, id: string, pred: string, spec: LinkSpec = {}, act: Act = {}): LinkResult {
  if (id === pred) return { ok: false, reason: 'self' };
  const n = noteById(ws, id);
  if (!n || !noteById(ws, pred)) return { ok: false, reason: 'missing' };
  // Kreis, wenn id schon (über Vorgänger) vor pred kommt: Weg pred → … → id rückwärts über „after“
  const back = predPath(ws, pred, id);
  if (back) return { ok: false, reason: 'circle', path: [...back.reverse(), id] };
  const had = n.after?.find((l) => l.id === pred);
  const link = linkOf(pred, spec);
  if (had && JSON.stringify(had) === JSON.stringify(link)) return { ok: true, ws };
  const after: NoteLink[] = had ? (n.after ?? []).map((l) => (l.id === pred ? link : l)) : [...(n.after ?? []), link];
  return { ok: true, ws: note(ws, id, 'link', act, pred, (x) => ({ ...x, after })) };
}

export function removeLink(ws: Workspace, id: string, pred: string, act: Act = {}): Workspace {
  const n = noteById(ws, id);
  if (!n?.after?.some((l) => l.id === pred)) return ws;
  return note(ws, id, 'unlink', act, pred, (x) => {
    const after = (x.after ?? []).filter((l) => l.id !== pred);
    const out: Note = { ...x, after };
    if (after.length === 0) delete out.after;
    return out;
  });
}

// ---------- Ansichten ----------

export function createView(ws: Workspace, kind: NoteViewKind, name: string, opts: { id?: string; category?: string; makeId?: () => string } = {}): { ws: Workspace; id: string } {
  const make = opts.makeId ?? newId;
  const id = opts.id ?? make();
  const v: NoteView = { id, kind, name: name.trim() || defaultViewName(ws, kind), ids: [] };
  if (opts.category) v.category = opts.category;
  if (kind === 'kanban') v.cols = KANBAN_START.map((c, i) => ({ id: make(), name: c, ids: [], state: KANBAN_STATES[i] }));
  return { ws: withViews(ws, [...viewsOf(ws), v]), id };
}

/** V240 (NF-04 4b): Anzeige in der gewählten Sprache (terms.ts); VIEW_BASE_DE erkennt ältere deutsche Standardnamen. */
export const VIEW_BASE: Record<NoteViewKind, string> = SHEET_NAME_TEXT.viewBase;
export const VIEW_BASE_DE: Record<NoteViewKind, string> = { block: 'Notizblock', todo: 'To-do-Liste', kanban: 'Kanban-Board', eisenhower: 'Eisenhower-Matrix' };

/** „To-do-Liste“, „To-do-Liste 2“ … */
export function defaultViewName(ws: Workspace, kind: NoteViewKind): string {
  const base = VIEW_BASE[kind];
  const taken = new Set(viewsOf(ws).map((v) => v.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let n = 2;
  while (taken.has(`${base} ${n}`.toLowerCase())) n++;
  return `${base} ${n}`;
}

function patchView(ws: Workspace, id: string, fn: (v: NoteView) => NoteView): Workspace {
  let hit = false;
  const views = viewsOf(ws).map((v) => {
    if (v.id !== id) return v;
    hit = true;
    return fn(v);
  });
  return hit ? withViews(ws, views) : ws;
}

export function updateView(ws: Workspace, id: string, patch: Partial<Pick<NoteView, 'name' | 'category' | 'review'>> & { star?: boolean; notAll?: boolean }): Workspace {
  return patchView(ws, id, (v) => {
    const out: NoteView = { ...v };
    if (patch.name !== undefined && patch.name.trim()) out.name = patch.name.trim();
    if ('category' in patch) {
      if (patch.category) out.category = patch.category;
      else delete out.category;
    }
    if ('review' in patch) {
      if (patch.review) out.review = true;
      else delete out.review;
    }
    // V128 (F-231 K12): Stern
    if ('star' in patch) {
      if (patch.star) out.star = true;
      else delete out.star;
    }
    // V286: nicht in „Alle Aufgaben“
    if ('notAll' in patch) {
      if (patch.notAll) out.notAll = true;
      else delete out.notAll;
    }
    return out;
  });
}

/** Alle Ids einer Ansicht (Kanban: über alle Spalten). */
export function idsIn(v: NoteView): string[] {
  return v.kind === 'kanban' ? [...(v.cols ?? []), ...(v.archivedCols ?? [])].flatMap((c) => c.ids) : v.ids;
}

/** V289 (F-272): Ids der sichtbaren Notizen – Kanban nur aktive Spalten (archivierte Spalten zählen nicht). */
export function activeIdsIn(v: NoteView): string[] {
  return v.kind === 'kanban' ? (v.cols ?? []).flatMap((c) => c.ids) : v.ids;
}

/** Zählt für die Grenze VIEW_MAX – Unter-Notizen zählen nicht. */
export function countIn(ws: Workspace, v: NoteView): number {
  return idsIn(v).filter((id) => !noteById(ws, id)?.parent).length;
}

export const viewsWith = (ws: Workspace, noteId: string): NoteView[] => viewsOf(ws).filter((v) => idsIn(v).includes(noteId));

function without(v: NoteView, noteId: string): NoteView {
  const strip = (list: NoteColumn[]) => list.map((c) => (c.ids.includes(noteId) ? { ...c, ids: c.ids.filter((x) => x !== noteId) } : c));
  if (v.kind === 'kanban') {
    // V127 (K9): mit der Karte geht auch ihr Spiegel-Kennzeichen
    const mirrors = v.mirrors?.filter((x) => x !== noteId);
    const { mirrors: _m, ...rest } = v;
    void _m;
    return { ...rest, cols: strip(v.cols ?? []), ...(v.archivedCols ? { archivedCols: strip(v.archivedCols) } : {}), ...(mirrors?.length ? { mirrors } : {}) };
  }
  return v.ids.includes(noteId) ? { ...v, ids: v.ids.filter((x) => x !== noteId) } : v;
}

function insertAt(list: string[], id: string, index?: number): string[] {
  const i = index === undefined ? list.length : Math.max(0, Math.min(list.length, Math.floor(index)));
  return [...list.slice(0, i), id, ...list.slice(i)];
}

export interface PlaceTarget {
  view: string;
  /** Kanban: Spalte; fehlt = erste Spalte (bzw. die bisherige, wenn die Notiz schon im Board liegt). */
  col?: string;
  /** Position; fehlt = am Ende. */
  index?: number;
}

export type PlaceResult = { ok: true; ws: Workspace } | { ok: false; reason: 'missing' | 'full' };

/**
 * Notiz in eine Ansicht legen. Mit `from` wird sie dort herausgenommen (Verschieben); mit
 * `also` bleibt sie dort (Alt/⌥ bzw. „Auch hier zeigen …“). Liegt sie schon in der Ziel-Ansicht,
 * ändert sich nur der Platz (Grenze greift dann nicht).
 */
export function placeNote(ws: Workspace, noteId: string, to: PlaceTarget, opts: Act & { from?: string; also?: boolean } = {}): PlaceResult {
  const n = noteById(ws, noteId);
  const target = viewById(ws, to.view);
  if (!n || !target) return { ok: false, reason: 'missing' };
  const already = idsIn(target).includes(noteId);
  if (!already && !n.parent && countIn(ws, target) >= VIEW_MAX) return { ok: false, reason: 'full' };
  let next = ws;
  if (opts.from && opts.from !== to.view && !opts.also) next = patchView(next, opts.from, (v) => without(v, noteId));
  next = patchView(next, to.view, (v) => {
    if (v.kind !== 'kanban') {
      const ids = v.ids.filter((x) => x !== noteId);
      // Index bezieht sich auf die Liste ohne die Notiz selbst
      return { ...v, ids: insertAt(ids, noteId, to.index) };
    }
    const cols = v.cols ?? [];
    if (cols.length === 0) return v;
    const current = cols.find((c) => c.ids.includes(noteId));
    const colId = to.col && cols.some((c) => c.id === to.col) ? to.col : (current?.id ?? cols[0].id);
    // V121 (K3): lag die Karte in einer archivierten Spalte, kommt sie dort heraus
    const arch = v.archivedCols?.some((c) => c.ids.includes(noteId)) ? { archivedCols: v.archivedCols.map((c) => ({ ...c, ids: c.ids.filter((x) => x !== noteId) })) } : {};
    return {
      ...v,
      ...arch,
      cols: cols.map((c) => {
        const ids = c.ids.filter((x) => x !== noteId);
        return c.id === colId ? { ...c, ids: insertAt(ids, noteId, to.index) } : ids.length === c.ids.length ? c : { ...c, ids };
      }),
    };
  });
  const moved = !!opts.from && opts.from !== to.view && !opts.also;
  if (!already || moved) next = note(next, noteId, moved ? 'moved' : 'placed', opts, target.name, (x) => x);
  return { ok: true, ws: next };
}

/** Notiz aus einer Ansicht nehmen (die Notiz selbst bleibt in der Library). */
export function removeFromView(ws: Workspace, noteId: string, viewId: string, act: Act = {}): Workspace {
  const v = viewById(ws, viewId);
  if (!v || !idsIn(v).includes(noteId)) return ws;
  return note(patchView(ws, viewId, (x) => without(x, noteId)), noteId, 'removed', act, v.name, (x) => x);
}

export type ColumnResult = { ok: true; ws: Workspace; id: string } | { ok: false; reason: 'missing' | 'full' | 'last' };

export function addColumn(ws: Workspace, viewId: string, name: string, opts: { index?: number; makeId?: () => string } = {}): ColumnResult {
  const v = viewById(ws, viewId);
  if (!v || v.kind !== 'kanban') return { ok: false, reason: 'missing' };
  const cols = v.cols ?? [];
  if (cols.length >= COLUMN_MAX) return { ok: false, reason: 'full' };
  const id = (opts.makeId ?? newId)();
  const col: NoteColumn = { id, name: name.trim() || R.columnNo(cols.length + 1), ids: [] };
  const i = opts.index === undefined ? cols.length : Math.max(0, Math.min(cols.length, opts.index));
  return { ok: true, id, ws: patchView(ws, viewId, (x) => ({ ...x, cols: [...cols.slice(0, i), col, ...cols.slice(i)] })) };
}

export function renameColumn(ws: Workspace, viewId: string, colId: string, name: string): Workspace {
  if (!name.trim()) return ws;
  return patchView(ws, viewId, (v) => ({ ...v, cols: (v.cols ?? []).map((c) => (c.id === colId ? { ...c, name: name.trim() } : c)) }));
}

/** Spalte an neue Stelle (Tastatur: eins nach links/rechts). */
export function moveColumn(ws: Workspace, viewId: string, colId: string, index: number): Workspace {
  return patchView(ws, viewId, (v) => {
    const cols = v.cols ?? [];
    const c = cols.find((x) => x.id === colId);
    if (!c) return v;
    const rest = cols.filter((x) => x.id !== colId);
    const i = Math.max(0, Math.min(rest.length, index));
    return { ...v, cols: [...rest.slice(0, i), c, ...rest.slice(i)] };
  });
}

/** Spalte löschen – ihre Karten gehen an den linken Nachbarn (ganz links: an den rechten). Die letzte Spalte bleibt. */
export function removeColumn(ws: Workspace, viewId: string, colId: string): ColumnResult {
  const v = viewById(ws, viewId);
  const cols = v?.cols ?? [];
  const i = cols.findIndex((c) => c.id === colId);
  if (!v || i < 0) return { ok: false, reason: 'missing' };
  if (cols.length <= 1) return { ok: false, reason: 'last' };
  const to = i > 0 ? i - 1 : 1;
  const out = cols.map((c, k) => (k === to ? { ...c, ids: [...c.ids, ...cols[i].ids] } : c)).filter((_, k) => k !== i);
  return { ok: true, id: cols[to].id, ws: patchView(ws, viewId, (x) => ({ ...x, cols: out })) };
}

/** Eisenhower: Feld aus wichtig/dringend (1 = wichtig und dringend … 4 = weder noch). */
export function quadrantOf(n: Pick<Note, 'important' | 'urgent'>): 1 | 2 | 3 | 4 {
  if (n.important) return n.urgent ? 1 : 2;
  return n.urgent ? 3 : 4;
}

// ---------- Löschen und Rückgängig ----------

export interface NoteUndo {
  /** Gelöschte Notizen mit ihrer alten Stelle in der Library. */
  notes: { note: Note; index: number }[];
  /** Ansichten vor dem Löschen (nur die betroffenen). */
  views: NoteView[];
  /** Vorgänger-Listen anderer Notizen vor dem Löschen. */
  links: { id: string; after: NoteLink[] }[];
  /** Eltern der Unter-Notizen vor dem Hochziehen (nur bei keepChildren). */
  parents?: { id: string; parent?: string }[];
  /** Tabs, die auf eine gelöschte Notiz zeigten. */
  tabs: { panel: string; tab: string; note: string }[];
}

function clearTabRefs(panels: PanelMeta[], ids: Set<string>, key: 'note' | 'view', hit: { panel: string; tab: string; note: string }[]): PanelMeta[] {
  return panels.map((p) => {
    if (!p.tabs.some((t) => t[key] && ids.has(t[key]!))) return p;
    return {
      ...p,
      tabs: p.tabs.map((t) => {
        if (!t[key] || !ids.has(t[key]!)) return t;
        hit.push({ panel: p.id, tab: t.id, note: t[key]! });
        const { [key]: _x, ...rest } = t;
        return rest;
      }),
    };
  });
}

/** Unter-Notizen (alle Ebenen), die noch nicht erledigt oder archiviert sind. */
export function openDescendants(ws: Workspace, id: string): Note[] {
  return descendantsOf(ws, id).filter((d) => d.state !== 'done' && d.state !== 'archived');
}

/**
 * Notiz löschen – samt Unter-Notizen, oder mit `keepChildren` ohne sie: Die direkten
 * Unter-Notizen rutschen dann eine Ebene hoch (Eltern = Eltern der gelöschten Notiz).
 * Bezüge (Ansichten, Vorgänger, Anhänge, Tabs) werden gelöst; `undo` holt alles mit
 * restoreNotes zurück.
 */
export function deleteNote(ws: Workspace, id: string, opts: { keepChildren?: boolean } = {}): { ws: Workspace; undo: NoteUndo } | null {
  const n = noteById(ws, id);
  if (!n) return null;
  const gone = new Set([id, ...(opts.keepChildren ? [] : descendantsOf(ws, id).map((d) => d.id))]);
  const all = notesOf(ws);
  const undo: NoteUndo = { notes: [], views: [], links: [], tabs: [] };
  all.forEach((x, index) => gone.has(x.id) && undo.notes.push({ note: x, index }));
  const notes = all
    .filter((x) => !gone.has(x.id))
    .map((x) => {
      let out = x;
      if (x.parent === id) {
        (undo.parents ??= []).push({ id: x.id, parent: x.parent });
        out = { ...out };
        if (n.parent) out.parent = n.parent;
        else delete out.parent;
      }
      if (x.after?.some((l) => gone.has(l.id))) {
        undo.links.push({ id: x.id, after: x.after });
        const after = x.after.filter((l) => !gone.has(l.id));
        out = { ...out, after };
        if (after.length === 0) delete out.after;
      }
      if (x.attach?.some((a) => a.kind === 'note' && gone.has(a.ref))) {
        out = { ...out, attach: x.attach.filter((a) => !(a.kind === 'note' && gone.has(a.ref))) };
        if (!out.attach?.length) delete out.attach;
      }
      return out;
    });
  const views = viewsOf(ws).map((v) => {
    if (!idsIn(v).some((x) => gone.has(x))) return v;
    undo.views.push(v);
    let out = v;
    for (const g of gone) out = without(out, g);
    return out;
  });
  const panels = clearTabRefs(ws.panels, gone, 'note', undo.tabs);
  return { ws: { ...ws, panels, notes, noteViews: views }, undo };
}

/** Rückgängig für deleteNote. Zwischenzeitliche Änderungen an genau diesen Bezügen gehen dabei verloren. */
export function restoreNotes(ws: Workspace, undo: NoteUndo, act: Act = {}): Workspace {
  const notes = [...notesOf(ws)];
  const back = new Set(undo.notes.map((x) => x.note.id));
  for (const { note: n, index } of [...undo.notes].sort((a, b) => a.index - b.index)) {
    if (notes.some((x) => x.id === n.id)) continue;
    notes.splice(Math.min(index, notes.length), 0, { ...n, trail: addEvent(n.trail, 'restored', act) });
  }
  const links = new Map(undo.links.map((l) => [l.id, l.after]));
  const parents = new Map((undo.parents ?? []).map((p) => [p.id, p.parent]));
  const fixed = notes.map((x) => {
    let out = x;
    if (parents.has(x.id) && back.has(parents.get(x.id)!)) out = { ...out, parent: parents.get(x.id) };
    const after = links.get(x.id);
    if (after) out = { ...out, after: after.filter((l) => l.id === x.id || notes.some((y) => y.id === l.id)) };
    return out;
  });
  const before = new Map(undo.views.map((v) => [v.id, v]));
  const views = viewsOf(ws).map((v) => before.get(v.id) ?? v);
  const tabRefs = new Map(undo.tabs.map((t) => [`${t.panel}|${t.tab}`, t.note]));
  const panels = ws.panels.map((p) =>
    p.tabs.some((t) => tabRefs.has(`${p.id}|${t.id}`))
      ? { ...p, tabs: p.tabs.map((t) => (tabRefs.has(`${p.id}|${t.id}`) && !t.url && !t.view && back.has(tabRefs.get(`${p.id}|${t.id}`)!) ? { ...t, note: tabRefs.get(`${p.id}|${t.id}`)! } : t)) }
      : p,
  );
  return { ...ws, panels, notes: fixed, noteViews: views };
}

export interface ViewUndo {
  view: NoteView;
  index: number;
  tabs: { panel: string; tab: string; note: string }[];
}

/** Ansicht löschen – die Notizen darin bleiben in der Library. */
export function deleteView(ws: Workspace, id: string): { ws: Workspace; undo: ViewUndo } | null {
  // V141 (K14 I2): der Eingang ist nicht löschbar
  if (id === 'inbox') return null;
  const all = viewsOf(ws);
  const index = all.findIndex((v) => v.id === id);
  if (index < 0) return null;
  const tabs: ViewUndo['tabs'] = [];
  const panels = clearTabRefs(ws.panels, new Set([id]), 'view', tabs);
  const notes = notesOf(ws).map((n) => (n.delegated?.view === id ? { ...n, delegated: { to: n.delegated.to } } : n));
  return { ws: { ...ws, panels, notes, noteViews: all.filter((v) => v.id !== id) }, undo: { view: all[index], index, tabs } };
}

export function restoreView(ws: Workspace, undo: ViewUndo): Workspace {
  const views = [...viewsOf(ws)];
  if (views.some((v) => v.id === undo.view.id)) return ws;
  const known = new Set(notesOf(ws).map((n) => n.id));
  const keep = (ids: string[]) => ids.filter((x) => known.has(x));
  const v: NoteView = { ...undo.view, ids: keep(undo.view.ids), ...(undo.view.cols ? { cols: undo.view.cols.map((c) => ({ ...c, ids: keep(c.ids) })) } : {}), ...(undo.view.archivedCols ? { archivedCols: undo.view.archivedCols.map((c) => ({ ...c, ids: keep(c.ids) })) } : {}) };
  views.splice(Math.min(undo.index, views.length), 0, v);
  const refs = new Map(undo.tabs.map((t) => [`${t.panel}|${t.tab}`, t.note]));
  const panels = ws.panels.map((p) => ({
    ...p,
    tabs: p.tabs.map((t) => (refs.has(`${p.id}|${t.id}`) && !t.url && !t.note ? { ...t, view: refs.get(`${p.id}|${t.id}`)! } : t)),
  }));
  return { ...ws, panels, noteViews: views };
}

// ---------- Speicher (parse) ----------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
/** V304 (Doc V303 C3): Gelesen-Karte säubern (Laden): Person-Id → ms, höchstens 50. Leere Karte bleibt (= „wird geführt“). */
export function cleanPersonTimes(v: unknown): Record<string, number> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out: Record<string, number> = {};
  for (const [k, t] of Object.entries(v as Record<string, unknown>).slice(0, 50)) if (k && k.length <= 60 && typeof t === 'number' && Number.isFinite(t)) out[k] = t;
  return out;
}

const EVENT_KINDS = new Set<NoteEventKind>(['created', 'edited', 'state', 'parent', 'link', 'unlink', 'placed', 'moved', 'removed', 'delegated', 'forwarded', 'attached', 'restored', 'comment']);
const ORIGIN_VIA = new Set<NoteOrigin['via']>(['hand', 'quick', 'voice', 'ink', 'slot', 'import']);

/** Vorgänger lesen; bis v7 hieß die Art `kind` ('done' = EA + wartet, 'date' = EA). */
function parseLink(l: unknown, self: string): NoteLink | null {
  if (!isObj(l) || typeof l.id !== 'string' || !l.id || l.id === self) return null;
  if (l.kind === 'done') return linkOf(l.id, { wait: true });
  if (l.kind === 'date') return linkOf(l.id);
  if (!NOTE_RELS.includes(l.rel as NoteRel)) return null;
  return linkOf(l.id, { rel: l.rel as NoteRel, lag: isNum(l.lag) ? l.lag : 0, wait: l.wait === true });
}

function parseNote(v: unknown, catIds: Set<string>): Note | null {
  if (!isObj(v) || typeof v.id !== 'string' || !v.id) return null;
  const now = Date.now();
  const n: Note = {
    id: v.id,
    title: typeof v.title === 'string' ? v.title : '',
    text: typeof v.text === 'string' ? v.text : '',
    state: NOTE_STATES.includes(v.state as NoteState) ? (v.state as NoteState) : 'open',
    trail: Array.isArray(v.trail)
      ? trimTrail(
          v.trail
          .filter((e): e is Record<string, unknown> => isObj(e) && isNum(e.at) && EVENT_KINDS.has(e.what as NoteEventKind))
          .filter((e) => e.what !== 'comment' || (typeof e.id === 'string' && typeof e.text === 'string'))
          .map((e) => ({
            at: e.at as number,
            what: e.what as NoteEventKind,
            ...(typeof e.by === 'string' ? { by: e.by } : {}),
            ...(typeof e.detail === 'string' ? { detail: e.detail } : {}),
            // V122 (K7): Kommentar
            ...(e.what === 'comment' ? { id: e.id as string, text: (e.text as string).slice(0, 5000), ...(isNum(e.edited) ? { edited: e.edited as number } : {}), ...(typeof e.ref === 'string' ? { ref: e.ref } : {}), ...(cleanPersonTimes(e.seen) ? { seen: cleanPersonTimes(e.seen)! } : {}), ...(cleanPersonTimes(e.done) && Object.keys(cleanPersonTimes(e.done)!).length ? { done: cleanPersonTimes(e.done)! } : {}) } : {}),
          })),
        )
      : [],
    created: isNum(v.created) ? v.created : now,
    changed: isNum(v.changed) ? v.changed : isNum(v.created) ? v.created : now,
  };
  if (n.state === 'waiting' && typeof v.waitReason === 'string' && v.waitReason.trim()) n.waitReason = v.waitReason;
  if (typeof v.parent === 'string' && v.parent !== n.id) n.parent = v.parent;
  if (Array.isArray(v.after)) {
    const after = v.after.map((l) => parseLink(l, n.id)).filter((l): l is NoteLink => !!l);
    if (after.length) n.after = after;
  }
  if (typeof v.category === 'string' && catIds.has(v.category)) n.category = v.category;
  if (Array.isArray(v.tags)) {
    const tags = [...new Set(v.tags.filter((t): t is string => typeof t === 'string' && !!t.trim()).map((t) => t.trim()))];
    if (tags.length) n.tags = tags;
  }
  if (isObj(v.origin) && ORIGIN_VIA.has(v.origin.via as NoteOrigin['via']) && typeof v.origin.at === 'string') {
    n.origin = { via: v.origin.via as NoteOrigin['via'], at: v.origin.at, ...(typeof v.origin.by === 'string' ? { by: v.origin.by } : {}), ...(typeof v.origin.from === 'string' ? { from: v.origin.from } : {}) };
  }
  if (v.important === true) n.important = true;
  if (v.urgent === true) n.urgent = true;
  if (Array.isArray(v.attach)) {
    const attach = v.attach
      .filter((a): a is Record<string, unknown> => isObj(a) && (a.kind === 'file' || a.kind === 'doc' || a.kind === 'note' || a.kind === 'source' || a.kind === 'audio' || a.kind === 'ink') && typeof a.ref === 'string')
      .map((a) => ({
        kind: a.kind as NoteAttachment['kind'],
        ref: a.ref as string,
        ...(typeof a.name === 'string' ? { name: a.name } : {}),
        ...(a.kind === 'audio' && isNum(a.dur) && a.dur >= 0 ? { dur: a.dur } : {}),
        ...((a.kind === 'audio' || a.kind === 'ink') && typeof a.at === 'string' ? { at: a.at } : {}),
        ...((a.kind === 'audio' || a.kind === 'ink') && typeof a.dev === 'string' ? { dev: a.dev } : {}),
        ...(a.kind === 'ink' && isNum(a.w) && a.w > 0 ? { w: a.w } : {}),
        ...(a.kind === 'ink' && isNum(a.h) && a.h > 0 ? { h: a.h } : {}),
        ...(a.kind === 'ink' && typeof a.text === 'string' && a.text ? { text: a.text } : {}),
        ...(a.kind === 'audio' && typeof a.mime === 'string' ? { mime: a.mime } : {}),
      }));
    if (attach.length) n.attach = attach;
  }
  if (isObj(v.delegated) && typeof v.delegated.to === 'string' && v.delegated.to.trim())
    n.delegated = {
      to: v.delegated.to,
      ...(typeof v.delegated.person === 'string' && v.delegated.person ? { person: v.delegated.person } : {}),
      ...(typeof v.delegated.view === 'string' ? { view: v.delegated.view } : {}),
    };
  if (Array.isArray(v.forwarded)) {
    const fw = v.forwarded.filter((f): f is Record<string, unknown> => isObj(f) && isNum(f.at) && typeof f.to === 'string').map((f) => ({ at: f.at as number, to: f.to as string }));
    if (fw.length) n.forwarded = fw;
  }
  if (isDay(v.notBefore)) n.notBefore = v.notBefore;
  if (isDay(v.due)) n.due = v.due;
  const draft = parseDraft(v.draft);
  if (draft) n.draft = draft;
  if (v.unsaved === true) n.unsaved = true;
  // F-278 (V333, Z3): andere Fassung aus dem Abgleich
  if (isObj(v.alt) && typeof v.alt.text === 'string' && isNum(v.alt.at)) n.alt = { text: v.alt.text, at: v.alt.at as number, from: typeof v.alt.from === 'string' ? v.alt.from : 'dort', ...(typeof v.alt.title === 'string' && v.alt.title ? { title: v.alt.title } : {}) };
  return { ...n, ...parseNoteExtras(v) };
}

/** Notizen prüfen: Doppelte Ids fallen weg, Bezüge auf Unbekanntes werden gelöst, Eltern-Kreise aufgebrochen. */
export function parseNotes(v: unknown, catIds: Set<string>): Note[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const notes: Note[] = [];
  for (const raw of v) {
    const n = parseNote(raw, catIds);
    if (!n || seen.has(n.id)) continue;
    seen.add(n.id);
    notes.push(n);
  }
  const byId = new Map(notes.map((n) => [n.id, n]));
  for (const n of notes) {
    if (n.parent && !byId.has(n.parent)) delete n.parent;
    if (n.after) {
      n.after = n.after.filter((l, i, a) => byId.has(l.id) && a.findIndex((x) => x.id === l.id) === i);
      if (!n.after.length) delete n.after;
    }
  }
  // Eltern-Kreise (nur durch kaputte Daten möglich): am Kreis lösen
  for (const n of notes) {
    const path = new Set<string>([n.id]);
    let cur = n;
    while (cur.parent) {
      if (path.has(cur.parent)) {
        delete cur.parent;
        break;
      }
      path.add(cur.parent);
      cur = byId.get(cur.parent)!;
    }
  }
  // Vorgänger-Kreise: Bezug, der einen Kreis schließt, fällt weg
  const ws = { notes } as Workspace;
  for (const n of notes) {
    if (!n.after) continue;
    n.after = n.after.filter((l) => {
      const keep = !predPath(ws, l.id, n.id);
      return keep;
    });
    if (!n.after.length) delete n.after;
  }
  return notes;
}

/** Ansichten prüfen: nur bekannte Notizen, jede höchstens einmal je Ansicht, Grenzen eingehalten. */
export function parseNoteViews(v: unknown, noteIds: Set<string>, catIds: Set<string>): NoteView[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: NoteView[] = [];
  const clean = (ids: unknown, used: Set<string>) =>
    (Array.isArray(ids) ? ids : []).filter((x): x is string => typeof x === 'string' && noteIds.has(x) && !used.has(x) && !!used.add(x));
  for (const raw of v) {
    if (!isObj(raw) || typeof raw.id !== 'string' || seen.has(raw.id) || !VIEW_KINDS.includes(raw.kind as NoteViewKind)) continue;
    seen.add(raw.id);
    const kind = raw.kind as NoteViewKind;
    const used = new Set<string>();
    const view: NoteView = { id: raw.id, kind, name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : VIEW_BASE[kind], ids: [] };
    if (kind === 'kanban') {
      const colIds = new Set<string>();
      const cols = (Array.isArray(raw.cols) ? raw.cols : [])
        .filter((c): c is Record<string, unknown> => isObj(c) && typeof c.id === 'string' && !colIds.has(c.id) && !!colIds.add(c.id))
        .slice(0, COLUMN_MAX)
        .map((c) => {
          const wip = parseWip(c.wip);
          const color = parseColColor(c.color);
          const watch = cleanWatch(c.watch); // V132 (K10d)
          return { id: c.id as string, name: typeof c.name === 'string' && c.name.trim() ? c.name : R.column, ids: clean(c.ids, used), ...(wip ? { wip } : {}), ...(COL_STATES.includes(c.state as ColState) ? { state: c.state as ColState } : {}), ...(color ? { color } : {}), ...(watch ? { watch } : {}) };
        });
      view.cols = cols.length ? cols : [{ id: `${raw.id}-1`, name: KANBAN_START[0], ids: [] }];
      // V121 (K3): archivierte Spalten
      const arch = (Array.isArray(raw.archivedCols) ? raw.archivedCols : [])
        .filter((c): c is Record<string, unknown> => isObj(c) && typeof c.id === 'string' && !colIds.has(c.id) && !!colIds.add(c.id))
        .slice(0, ARCHIVED_COL_MAX)
        .map((c) => {
          const wip = parseWip(c.wip);
          return {
            id: c.id as string,
            name: typeof c.name === 'string' && c.name.trim() ? c.name : R.column,
            ids: clean(c.ids, used),
            ...(wip ? { wip } : {}),
            ...(COL_STATES.includes(c.state as ColState) ? { state: c.state as ColState } : {}),
            ...(typeof c.archivedAt === 'number' ? { archivedAt: c.archivedAt } : {}),
            ...(typeof c.archivedFrom === 'number' && c.archivedFrom >= 0 ? { archivedFrom: Math.floor(c.archivedFrom) } : {}),
            ...(parseColColor(c.color) ? { color: parseColColor(c.color) } : {}),
          };
        });
      if (arch.length) view.archivedCols = arch;
    } else view.ids = clean(raw.ids, used);
    if (typeof raw.category === 'string' && catIds.has(raw.category)) view.category = raw.category;
    if (raw.review === true) view.review = true;
    if (raw.star === true) view.star = true;
    // V286: nicht in „Alle Aufgaben“
    if (raw.notAll === true) view.notAll = true;
    if (raw.dayBoards === true) view.dayBoards = true;
    if (kind === 'kanban' && isObj(raw.dayOf)) {
      const d = raw.dayOf as Record<string, unknown>;
      if (typeof d.sheet === 'string' && typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) view.dayOf = { sheet: d.sheet.slice(0, 80), date: d.date };
    }
    // V321 (F-276): Verteilplan (nur Aufgaben-Sheets)
    if (kind !== 'block' && isObj(raw.plan)) {
      const p = PB.parsePlan(raw.plan, undefined, new Date().toISOString().slice(0, 10));
      if (p) view.plan = p;
    }
    // V312 (F-274): Notizblock „Recherche“ je Projekt
    if (kind === 'block' && isObj(raw.research)) view.research = typeof (raw.research as Record<string, unknown>).project === 'string' && (raw.research as Record<string, unknown>).project ? { project: (raw.research as Record<string, unknown>).project as string } : {};
    // V122 (F-231 K4): im Board ausgeblendete Tags
    if (Array.isArray(raw.hiddenTags)) {
      const hidden = [...new Set((raw.hiddenTags as unknown[]).filter((t): t is string => typeof t === 'string' && !!t.trim()).map((t) => t.trim().toLocaleLowerCase('de')))].sort();
      if (hidden.length) view.hiddenTags = hidden;
    }
    // V124/V125 (F-231 K6, K8): Titelbilder aus (fehlte beim Laden bis V124), eigene Felder, Abstimmen
    if (raw.noCovers === true) view.noCovers = true;
    // V140 (F-237 H2): Person und Datum einer Eisenhower-Matrix
    if (kind === 'eisenhower') {
      if (typeof raw.person === 'string' && raw.person.trim()) view.person = raw.person.trim().slice(0, 80);
      if (typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)) view.date = raw.date;
    }
    if (kind === 'kanban') {
      const fields = cleanFieldDefs(raw.fields);
      if (fields) view.fields = fields;
      if (raw.votes === true) view.votes = true;
      const watch = cleanWatch(raw.watch); // V132 (K10d): Beobachter des Boards
      if (watch) view.watch = watch;
      // V127 (F-231 K9): Spiegel nur, wenn die Karte auf dem Board liegt
      const mirrors = cleanMirrors(raw.mirrors, new Set(idsIn(view)));
      if (mirrors) view.mirrors = mirrors;
    }
    out.push({ ...view, ...parseSheetExtras(raw) });
  }
  // Delegiert an ein Board, das es nicht mehr gibt → nur der Name bleibt (Aufrufer setzt das an den Notizen)
  return out;
}

/** Nach dem Laden: Board-Bezüge in „delegiert“ auf bekannte Ansichten beschränken. */
export function fixDelegated(notes: Note[], viewIds: Set<string>): Note[] {
  return notes.map((n) => {
    if (!n.delegated?.view || viewIds.has(n.delegated.view)) return n;
    const { view: _v, ...rest } = n.delegated;
    return { ...n, delegated: rest };
  });
}

// ---------- Slot-Datei (F-158) ----------

/** Notizen und Ansichten, auf die die Tabs dieser Portale zeigen (Notizen samt Unter-Notizen, Ansichten samt ihrer Notizen). */
export function notesForPanels(ws: Workspace, panels: readonly PanelMeta[]): { notes: Note[]; views: NoteView[] } {
  const viewIds = new Set(panels.flatMap((p) => p.tabs.map((t) => t.view).filter((x): x is string => !!x)));
  const views = viewsOf(ws).filter((v) => viewIds.has(v.id));
  const roots = new Set([...panels.flatMap((p) => p.tabs.map((t) => t.note).filter((x): x is string => !!x)), ...views.flatMap(idsIn)]);
  const ids = new Set<string>();
  for (const r of roots) {
    if (!noteById(ws, r)) continue;
    ids.add(r);
    for (const d of descendantsOf(ws, r)) ids.add(d.id);
  }
  return { notes: notesOf(ws).filter((n) => ids.has(n.id)), views };
}

/** A514: Verweise `[[Titel|Id]]` im Text umschreiben; `to` = neue Id, null = nur der Titel bleibt, undefined = unverändert. */
export const mapRefs = (text: string, to: (id: string) => string | null | undefined): string =>
  text.replace(/\[\[([^[\]|\n]+)\|([^[\]|\n\s]+)\]\]/g, (all, title: string, id: string) => {
    const next = to(id);
    return next === undefined ? all : next === null ? title : `[[${title}|${next}]]`;
  });

/**
 * Notizen und Ansichten aus einer Datei mit neuen Ids übernehmen. Bezüge nach draußen
 * (Eltern, Vorgänger, Anhänge auf Notizen, Boards) fallen weg, wenn das Ziel nicht mitkam.
 * `catMap` ordnet Kategorie-Ids der Datei denen dieses Geräts zu.
 */
export function importNotes(
  ws: Workspace,
  notes: readonly Note[],
  views: readonly NoteView[],
  catMap: ReadonlyMap<string, string>,
  makeId: () => string = newId,
): { ws: Workspace; noteIds: Map<string, string>; viewIds: Map<string, string> } {
  const noteIds = new Map(notes.map((n) => [n.id, makeId()]));
  const viewIds = new Map(views.map((v) => [v.id, makeId()]));
  const mapIds = (ids: string[]) => ids.map((x) => noteIds.get(x)).filter((x): x is string => !!x);
  const outNotes: Note[] = notes.map((n) => {
    // A514: Verweise auf mitgebrachte Notizen zeigen auf die neuen, vorher auf die alten Ids
    const out: Note = { ...n, id: noteIds.get(n.id)!, text: mapRefs(n.text, (id) => noteIds.get(id)) };
    if (n.parent) {
      const p = noteIds.get(n.parent);
      if (p) out.parent = p;
      else delete out.parent;
    }
    if (n.after) {
      const after = n.after.filter((l) => noteIds.has(l.id)).map((l) => ({ ...l, id: noteIds.get(l.id)! }));
      if (after.length) out.after = after;
      else delete out.after;
    }
    if (n.attach) {
      const attach = n.attach.filter((a) => a.kind !== 'note' || noteIds.has(a.ref)).map((a) => (a.kind === 'note' ? { ...a, ref: noteIds.get(a.ref)! } : a));
      if (attach.length) out.attach = attach;
      else delete out.attach;
    }
    if (n.category) {
      const c = catMap.get(n.category);
      if (c) out.category = c;
      else delete out.category;
    }
    if (n.delegated) {
      // Personen der Datei gibt es hier nicht: nur der Name bleibt (wird beim Laden wieder zur Person)
      const view = n.delegated.view ? viewIds.get(n.delegated.view) : undefined;
      out.delegated = { to: n.delegated.to, ...(view ? { view } : {}) };
    }
    // Projekte und Personen gehören zur Arbeitsfläche der Datei
    delete out.project;
    delete out.assignee;
    return out;
  });
  const outViews: NoteView[] = views.map((v) => {
    const out: NoteView = { ...v, id: viewIds.get(v.id)!, ids: mapIds(v.ids) };
    // Besitzer und Bereich zeigen auf die Arbeitsfläche der Datei
    delete out.owner;
    delete out.range;
    if (v.cols) out.cols = v.cols.map((c) => ({ ...c, id: makeId(), ids: mapIds(c.ids) }));
    if (v.archivedCols) out.archivedCols = v.archivedCols.map((c) => ({ ...c, id: makeId(), ids: mapIds(c.ids) }));
    if (v.category) {
      const c = catMap.get(v.category);
      if (c) out.category = c;
      else delete out.category;
    }
    return out;
  });
  return { ws: { ...ws, notes: [...notesOf(ws), ...outNotes], noteViews: [...viewsOf(ws), ...outViews] }, noteIds, viewIds };
}

// ---------------------------------------------------------------- Schritt 3: Library und Suche

/** Höchstzahl der Notiz-Treffer in der Suche. */
export const NOTE_SEARCH_MAX = 20;

/** Treffer der Suche: eine Notiz oder eine Ansicht. */
export type NoteHit = { kind: 'note'; note: Note; title: string; snippet: string } | { kind: 'view'; view: NoteView };

/**
 * V78 (F-215 Schritt 4, „Suche“ im Halbkreis): passt die Notiz zur Suche im Notizblock?
 * Alle Wörter müssen vorkommen – in Titel, Text oder Tags (# davor erlaubt), Groß/klein egal. Leere Suche = alle.
 */
export function noteMatches(n: Pick<Note, 'title' | 'text' | 'tags' | 'attach'>, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).map((w) => w.replace(/^#/, '')).filter(Boolean);
  if (!words.length) return true;
  // V143 (F-238): umgewandelter Text der Handschrift zählt mit
  const ink = (n.attach ?? []).filter((a) => a.kind === 'ink' && a.text).map((a) => a.text as string);
  const hay = [titleOf(n), plainText(n.text), ...(n.tags ?? []), ...ink].join(' ').toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** Text ohne Markdown-Zeichen (für Suche und Vorschau). */
export function plainText(md: string): string {
  // V283 (F-268): Verweise nur mit ihrem Titel (Suche findet eine Notiz auch über Notizen, die auf sie verweisen)
  return ND.refsPlain(md)
    .split('\n')
    .map((l) => l.replace(IMG_ONLY, '').replace(/^\s*(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+|>\s*|```.*)/, '').replace(/\\(.)/g, '$1').replace(/[*_`~]/g, '').trim())
    .filter(Boolean)
    .join(' ');
}

/** Ausschnitt um das erste Suchwort (für die Trefferliste), höchstens `len` Zeichen. */
function snippetOf(text: string, word: string, len = 70): string {
  if (!text) return '';
  const i = word ? text.toLowerCase().indexOf(word) : -1;
  const start = i > 20 ? i - 20 : 0;
  const cut = text.slice(start, start + len).trim();
  return `${start > 0 ? '…' : ''}${cut}${start + len < text.length ? '…' : ''}`;
}

/**
 * F-206 Schritt 3: Notizen und Ansichten finden – über Titel, Text (ohne Markdown-Zeichen), Tags,
 * Kategorie, „delegiert an“; Ansichten über ihren Namen und ihre Art. Alle Wörter müssen passen.
 * Treffer im Titel stehen vorn, sonst zuletzt geänderte zuerst; Archiviertes und leere Notizen am Ende bzw. gar nicht.
 */
export function searchNotes(ws: Workspace, query: string, max = NOTE_SEARCH_MAX, kindName: Record<string, string> = VIEW_BASE): NoteHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/^#/, '')).filter(Boolean);
  if (!words.length) return [];
  const cat = (id?: string) => (id ? (ws.categories.find((c) => c.id === id)?.name ?? '') : '');
  const notes = notesOf(ws)
    // V117 (PD5): auf einem gebundenen Desk ab Werk nur das gezeigte Projekt
    .filter((n) => !isEmptyNote(ws, n) && inScope(n))
    .map((n) => {
      const title = titleOf(n);
      const body = plainText(n.text);
      const hay = [title, body, ...(n.tags ?? []), cat(n.category), n.delegated?.to ?? ''].join(' ').toLowerCase();
      return { n, title, body, hay };
    })
    .filter((x) => words.every((w) => x.hay.includes(w)));
  const inTitle = (t: string) => words.every((w) => t.toLowerCase().includes(w));
  const rank = (x: { n: Note; title: string }) => (x.n.state === 'archived' ? 2 : inTitle(x.title) ? 0 : 1);
  notes.sort((a, b) => rank(a) - rank(b) || b.n.changed - a.n.changed);
  const views = viewsOf(ws).filter((v) => {
    const hay = [v.name, kindName[v.kind] ?? '', cat(v.category)].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const out: NoteHit[] = [
    ...views.map((view) => ({ kind: 'view' as const, view })),
    ...notes.map((x) => {
      // Ausschnitt ohne die erste Zeile, wenn sie nur den Titel wiederholt
      const rest = x.body.startsWith(x.title) ? x.body.slice(x.title.length).trim() : x.body;
      return { kind: 'note' as const, note: x.n, title: x.title, snippet: snippetOf(rest, inTitle(x.title) ? '' : words[0]) };
    }),
  ];
  return out.slice(0, max);
}

/** Was ein Tab zeigen soll: eine Notiz oder eine Ansicht. */
export type NoteRef = { note: string; view?: undefined } | { view: string; note?: undefined };

/** Tab, der die Notiz bzw. Ansicht schon zeigt (bevorzugt im Portal `prefer`). */
export function tabShowing(ws: Workspace, ref: NoteRef, prefer?: string): { panel: string; tab: string } | null {
  const hit = (t: { url?: string; note?: string; view?: string }) => !t.url && (ref.note ? t.note === ref.note : t.view === ref.view);
  const order = [...ws.panels].sort((a, b) => (b.id === prefer ? 1 : 0) - (a.id === prefer ? 1 : 0));
  for (const p of order) {
    const t = p.tabs.find(hit);
    if (t) return { panel: p.id, tab: t.id };
  }
  return null;
}

export type OpenNoteResult = { result: 'shown' | 'opened'; ws: Workspace; panel: string; tab: string } | { result: 'full' | 'missing'; ws: Workspace };

/**
 * F-206 Schritt 3: Notiz bzw. Ansicht in einem Tab zeigen. Zeigt sie schon ein Tab (irgendwo), wird
 * nur dieser genannt („shown“). Sonst kommt sie in den sichtbaren Tab des Portals, wenn der leer ist,
 * sonst in einen neuen Tab („opened“; bei TAB_MAX Tabs „full“).
 */
export function openNoteIn(ws: Workspace, panelId: string, ref: NoteRef): OpenNoteResult {
  if (ref.note ? !noteById(ws, ref.note) : !viewById(ws, ref.view!)) return { result: 'missing', ws };
  const there = tabShowing(ws, ref, panelId);
  if (there) return { result: 'shown', ws, ...there };
  const p = ws.panels.find((x) => x.id === panelId);
  if (!p) return { result: 'missing', ws };
  const cur = p.tabs.find((t) => t.id === p.activeTab);
  const set = (t: PanelMeta['tabs'][number]) => ({ ...t, ...(ref.note ? { note: ref.note } : { view: ref.view }) });
  if (cur && !cur.url && !cur.note && !cur.view && !cur.project) {
    const next = { ...ws, panels: ws.panels.map((x) => (x.id === panelId ? { ...x, tabs: x.tabs.map((t) => (t.id === cur.id ? set(t) : t)) } : x)) };
    return { result: 'opened', ws: next, panel: panelId, tab: cur.id };
  }
  if (p.tabs.length >= TAB_MAX) return { result: 'full', ws };
  const tab = set({ id: newId() });
  const next = { ...ws, panels: ws.panels.map((x) => (x.id === panelId ? { ...x, tabs: [...x.tabs, tab], activeTab: tab.id } : x)) };
  return { result: 'opened', ws: next, panel: panelId, tab: tab.id };
}

/**
 * Leere Notiz still verwerfen (Tab schließen, Adresse im Notiz-Tab, F-206): nur wenn sie in keiner
 * Ansicht liegt und kein anderer Tab als `exceptTab` sie zeigt.
 */
export function dropIfEmpty(ws: Workspace, noteId: string | undefined, exceptTab?: string): Workspace {
  const n = noteId ? noteById(ws, noteId) : undefined;
  // V141 (K14): der Eingang hält eine leere Notiz nicht fest (sie kam nur mit dem Tab dorthin)
  if (!n || !isEmptyNote(ws, n) || viewsWith(ws, n.id).some((v) => v.id !== 'inbox')) return ws;
  if (ws.panels.some((p) => p.tabs.some((t) => t.id !== exceptTab && !t.url && t.note === n.id))) return ws;
  return deleteNote(ws, n.id)?.ws ?? ws;
}

/**
 * Tab wieder leer machen („Zurück zur Auswahl“): Notiz bzw. Ansicht bleibt erhalten, außer sie ist
 * leer und sonst nirgends offen (leere Notiz; Ansicht ohne Notizen) – dann wird sie still verworfen.
 */
export function leaveTab(ws: Workspace, panelId: string, tabId: string): Workspace {
  const t = ws.panels.find((p) => p.id === panelId)?.tabs.find((x) => x.id === tabId);
  if (!t || t.url || (!t.note && !t.view && !t.project && !t.doc && !t.folder)) return ws;
  const cleared = { ...ws, panels: ws.panels.map((p) => (p.id !== panelId ? p : { ...p, tabs: p.tabs.map((x) => (x.id === tabId ? { id: x.id } : x)) })) };
  if (t.project || t.doc || t.folder) return cleared;
  if (t.note) return dropIfEmpty(cleared, t.note);
  // V167 (Fehler, Entscheidung V159 „Portale zeigen nur“): Leeren löscht nie ein Sheet – auch kein leeres ohne Pad.
  // Vorher fiel z. B. die (leere) Eisenhower-Matrix eines Projekts weg, wenn ein Tab sie gezeigt hatte.
  return cleared;
}

/**
 * V160 (Entscheidung V159 „Portale“, Option B, P2–P5): ein leerer Tab zeigt ein vorhandenes Sheet bzw. Board oder ein
 * Projekt mit Ansicht – nur Verweis, nichts wird angelegt. Unbekannte Ziele und Tabs mit Seite bleiben unverändert.
 */
export function showInTab(
  ws: Workspace,
  panelId: string,
  tabId: string,
  what: { view: string } | { project: string; projectView?: string } | { doc: string } | { folder: string },
): Workspace {
  const t = ws.panels.find((p) => p.id === panelId)?.tabs.find((x) => x.id === tabId);
  if (!t || t.url) return ws;
  if ('view' in what && !viewById(ws, what.view)) return ws;
  if ('project' in what && !(ws.projects ?? []).some((p) => p.id === what.project)) return ws;
  // V193 (F-148 D1, Doc V188 W8): Dokument im Tab – nur Verweis
  if ('doc' in what && what.doc !== DOCS_ALL && !(ws.docs ?? []).some((d) => d.id === what.doc)) return ws;
  // V347 (F-281): Weiterbildungsordner – Pfad wechseln, ohne den Tab erst zu leeren
  if ('folder' in what) {
    if (!what.folder || what.folder.split('/').includes('..')) return ws;
    const base0 = t.note || t.view || t.project || t.doc ? leaveTab(ws, panelId, tabId) : ws;
    return { ...base0, panels: base0.panels.map((p) => (p.id !== panelId ? p : { ...p, tabs: p.tabs.map((x) => (x.id === tabId ? { id: tabId, folder: what.folder } : x)) })) };
  }
  const base = t.note || t.view || t.project || t.doc || t.folder ? leaveTab(ws, panelId, tabId) : ws;
  const next: Tab =
    'view' in what
      ? { id: tabId, view: what.view }
      : 'doc' in what
        ? { id: tabId, doc: what.doc }
        : { id: tabId, project: what.project, ...(what.projectView ? { projectView: what.projectView } : {}) };
  return { ...base, panels: base.panels.map((p) => (p.id !== panelId ? p : { ...p, tabs: p.tabs.map((x) => (x.id === tabId ? next : x)) })) };
}

/** V193 (W8): In welchem Tab ein Dokument schon steht (bevorzugt im genannten Portal). */
export function tabWithDoc(ws: Workspace, docId: string, prefer?: string): { panel: string; tab: string } | null {
  const all = ws.panels.flatMap((p) => p.tabs.filter((t) => !t.url && t.doc === docId).map((t) => ({ panel: p.id, tab: t.id })));
  return all.find((x) => x.panel === prefer) ?? all[0] ?? null;
}

/** V160: Ansicht des Projekts in einem Projekt-Tab wechseln (gemerkt je Tab). */
export function tabProjectView(ws: Workspace, panelId: string, tabId: string, projectView: string): Workspace {
  const t = ws.panels.find((p) => p.id === panelId)?.tabs.find((x) => x.id === tabId);
  if (!t || t.url || !t.project || t.projectView === projectView) return ws;
  return { ...ws, panels: ws.panels.map((p) => (p.id !== panelId ? p : { ...p, tabs: p.tabs.map((x) => (x.id === tabId ? { ...x, projectView } : x)) })) };
}


// ---------- F-213 (V68): Entwurf bis „Speichern“ (Option C, Entscheidungs-Doc F-213) ----------

export const DRAFT_FIELDS: readonly NoteDraftField[] = ['title', 'text', 'state', 'waitReason', 'important', 'urgent', 'notBefore', 'due', 'dueTime', 'repeat', 'remind', 'place', 'assignee', 'effort'];
export type DraftPatch = NoteDraft['fields'];

/** Wert vergleichbar machen: leer, false und null zählen als „nicht gesetzt“ (Titel/Text: leerer Text). */
function norm(k: NoteDraftField, v: unknown): unknown {
  if (k === 'title' || k === 'text') return typeof v === 'string' ? v : '';
  if (v === null || v === undefined || v === '' || v === false) return undefined;
  // V72: Erinnerung ist ein Objekt – als Text vergleichbar (Reihenfolge der Felder fest)
  if (k === 'remind' && isObj(v)) {
    const r = v as Record<string, unknown>;
    return JSON.stringify([r.at, r.repeat ?? null, r.snooze ?? null]);
  }
  // V94 (Schritt 8): Aufwand Plan/Ist als Text vergleichbar; leer = kein Aufwand
  if (k === 'effort' && isObj(v)) {
    const e = v as Record<string, unknown>;
    if (!isNum(e.plan) && !isNum(e.actual)) return undefined;
    return JSON.stringify([isNum(e.plan) ? e.plan : null, isNum(e.actual) ? e.actual : null]);
  }
  return v;
}

/** Hat die Note einen Entwurf (oder wurde sie nie gespeichert)? */
export const hasDraft = (n: Note): boolean => !!n.unsaved || !!(n.draft && Object.keys(n.draft.fields).length);

/** Die Note so, wie der Entwurf sie zeigt (ohne Entwurf: unverändert). */
export function shownNote(n: Note): Note {
  if (!n.draft) return n;
  const out: Note = { ...n };
  for (const k of Object.keys(n.draft.fields) as NoteDraftField[]) {
    const v = norm(k, n.draft.fields[k]);
    if (v === undefined) delete (out as unknown as Record<string, unknown>)[k];
    else (out as unknown as Record<string, unknown>)[k] = k === 'remind' || k === 'effort' ? n.draft.fields[k] : v;
  }
  if (out.state !== 'waiting') delete out.waitReason;
  return out;
}

/** Entwurf ändern; Felder, die wieder dem gespeicherten Stand entsprechen, fallen aus dem Entwurf. */
export function setDraft(ws: Workspace, id: string, patch: DraftPatch, act: Act = {}): Workspace {
  const n = noteById(ws, id);
  if (!n) return ws;
  const fields: DraftPatch = { ...n.draft?.fields };
  for (const k of Object.keys(patch) as NoteDraftField[]) {
    const v = patch[k];
    if (norm(k, v) === norm(k, n[k])) delete fields[k];
    else (fields as Record<string, unknown>)[k] = v === undefined ? null : v;
  }
  return withNotes(
    ws,
    notesOf(ws).map((x) => {
      if (x.id !== id) return x;
      const out: Note = { ...x };
      if (Object.keys(fields).length) out.draft = { fields, at: act.now ?? Date.now(), ...(act.by ? { by: act.by } : {}) };
      else delete out.draft;
      return out;
    }),
  );
}

/** Entwurf übernehmen (Zustand über setState, damit Spur und Regeln stimmen); danach gilt die Note als gespeichert. */
export function saveDraft(ws: Workspace, id: string, act: Act = {}): Workspace {
  const n = noteById(ws, id);
  if (!n || !hasDraft(n)) return ws;
  const f = n.draft?.fields ?? {};
  const patch: NotePatch = {};
  for (const k of ['title', 'text', 'important', 'urgent', 'notBefore', 'due', 'dueTime', 'repeat', 'remind', 'place', 'assignee', 'effort'] as const) {
    if (!(k in f)) continue;
    const v = k === 'remind' || k === 'effort' ? (norm(k, f[k]) === undefined ? undefined : f[k]) : norm(k, f[k]);
    (patch as Record<string, unknown>)[k] = v;
  }
  let out = Object.keys(patch).length ? updateNote(ws, id, patch, act) : ws;
  const state = 'state' in f ? (norm('state', f.state) as NoteState | undefined) : undefined;
  const reason = 'waitReason' in f ? ((norm('waitReason', f.waitReason) as string | undefined) ?? '') : undefined;
  if (state && state !== n.state) out = setState(out, id, state, act, reason);
  else if (reason !== undefined && (state ?? n.state) === 'waiting') out = setState(out, id, 'waiting', act, reason);
  return withNotes(
    out,
    notesOf(out).map((x) => {
      if (x.id !== id) return x;
      const y: Note = { ...x };
      delete y.draft;
      delete y.unsaved;
      return y;
    }),
  );
}

export type DraftUndo = { kind: 'draft'; id: string; draft?: NoteDraft } | { kind: 'note'; undo: NoteUndo };

/** Entwurf verwerfen: gespeicherter Stand bleibt; eine nie gespeicherte Note verschwindet ganz (S4). */
export function discardDraft(ws: Workspace, id: string): { ws: Workspace; undo: DraftUndo } | null {
  const n = noteById(ws, id);
  if (!n || !hasDraft(n)) return null;
  if (n.unsaved) {
    const r = deleteNote(ws, id, { keepChildren: true });
    return r ? { ws: r.ws, undo: { kind: 'note', undo: r.undo } } : null;
  }
  const notes = notesOf(ws).map((x) => {
    if (x.id !== id) return x;
    const y: Note = { ...x };
    delete y.draft;
    return y;
  });
  return { ws: withNotes(ws, notes), undo: { kind: 'draft', id, draft: n.draft } };
}

/** „Rückgängig“ nach dem Verwerfen. */
export function undoDiscard(ws: Workspace, undo: DraftUndo, act: Act = {}): Workspace {
  if (undo.kind === 'note') return restoreNotes(ws, undo.undo, act);
  return withNotes(
    ws,
    notesOf(ws).map((x) => (x.id === undo.id && undo.draft ? { ...x, draft: undo.draft } : x)),
  );
}

/** Ein leerer, nie gespeicherter Entwurf (beim Schließen still entfernen). */
export function isEmptyDraft(ws: Workspace, n: Note): boolean {
  return !!n.unsaved && isEmptyNote(ws, shownNote(n));
}

/** V277: so alt muss ein leerer Entwurf sein, bevor er beim Start wegfällt – ein gerade in einem anderen Fenster geöffneter bleibt */
export const STALE_DRAFT_MS = 2 * 60 * 1000;

/**
 * V277 (Prüfliste 24): Leere, nie gespeicherte Entwürfe, deren Sitzung endete (Seite neu geladen, Fenster zu, während die
 * Notiz offen war), stünden sonst für immer als „Ohne Titel · Entwurf“ in der Liste. Beim Start fallen sie weg – dieselbe
 * Regel wie beim leeren Schließen (isEmptyDraft); was Text, Titel, Anhang oder Unternotizen hat, bleibt.
 */
export function staleEmptyDrafts(ws: Workspace, now: number, minAge = STALE_DRAFT_MS): string[] {
  return notesOf(ws)
    .filter((n) => isEmptyDraft(ws, n) && now - n.created >= minAge)
    .map((n) => n.id);
}

function parseDraft(v: unknown): NoteDraft | undefined {
  if (!isObj(v) || !isObj(v.fields) || !isNum(v.at)) return undefined;
  const fields: DraftPatch = {};
  const f = v.fields as Record<string, unknown>;
  for (const k of DRAFT_FIELDS) {
    if (!(k in f)) continue;
    const x = f[k];
    const ok =
      x === null ||
      ((k === 'title' || k === 'text' || k === 'waitReason') && typeof x === 'string') ||
      (k === 'state' && NOTE_STATES.includes(x as NoteState)) ||
      ((k === 'important' || k === 'urgent') && typeof x === 'boolean') ||
      ((k === 'notBefore' || k === 'due') && isDay(x)) ||
      (k === 'dueTime' && typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x)) ||
      (k === 'repeat' && Rp.isRepeat(x)) ||
      (k === 'place' && typeof x === 'string') ||
      (k === 'assignee' && typeof x === 'string') ||
      (k === 'effort' && isObj(x)) ||
      (k === 'remind' && isObj(x) && typeof x.at === 'string' && !Number.isNaN(Date.parse(x.at)));
    if (ok) (fields as Record<string, unknown>)[k] = x;
  }
  if (!Object.keys(fields).length) return undefined;
  return { fields, at: v.at as number, ...(typeof v.by === 'string' ? { by: v.by } : {}) };
}

// ---------- F-215 (V79): Tonaufnahme an der Notiz ----------

/** Tonaufnahmen einer Notiz in der Reihenfolge der Aufnahme (T4). */
export function audioOf(n: Pick<Note, 'attach'>): NoteAttachment[] {
  return (n.attach ?? []).filter((a) => a.kind === 'audio');
}
/** Enthält die Notiz eine Tonaufnahme? (T10: eigene Farbe des Chips in der Liste) */
export const hasAudio = (n: Pick<Note, 'attach'>) => (n.attach ?? []).some((a) => a.kind === 'audio');
/** Wurde die Notiz gesprochen angelegt? (T10: Herkunft) */
export const isVoiceNote = (n: Pick<Note, 'origin'>) => n.origin?.via === 'voice';
/** Alle Ton-Schlüssel, auf die eine Notiz der Library zeigt – der Rest im Gerätespeicher darf weg (T8). */
export function audioRefs(ws: Workspace): Set<string> {
  const out = new Set<string>();
  for (const n of notesOf(ws)) for (const a of audioOf(n)) out.add(a.ref);
  return out;
}
/** Tonaufnahme anhängen (am Ende, T4). */
export function addAudio(n: Pick<Note, 'attach'>, a: NoteAttachment): NoteAttachment[] {
  return [...(n.attach ?? []).filter((x) => !(x.kind === 'audio' && x.ref === a.ref)), { ...a, kind: 'audio' }];
}
/** Tonaufnahme entfernen; leer = undefined (Feld fällt weg). */
export function dropAudio(n: Pick<Note, 'attach'>, ref: string): NoteAttachment[] | undefined {
  const out = (n.attach ?? []).filter((x) => !(x.kind === 'audio' && x.ref === ref));
  return out.length ? out : undefined;
}

// ---------- F-215 (V79): Bilder im Text ----------

/** Alle Bild-Schlüssel der Library – auch in Entwürfen (dort landen neue Bilder zuerst). */
export function imageRefs(ws: Workspace): Set<string> {
  const out = new Set<string>();
  for (const n of notesOf(ws)) {
    for (const r of ND.imgRefs(n.text)) out.add(r);
    const d = n.draft?.fields.text;
    if (typeof d === 'string') for (const r of ND.imgRefs(d)) out.add(r);
  }
  // V124 (F-231 K6): Titelbilder
  for (const n of notesOf(ws)) if (n.cover?.img) out.add(n.cover.img);
  // F-221 (FB7): Bilder an Feedback-Meldungen
  for (const f of ws.feedback ?? []) for (const p of f.pics ?? []) out.add(p);
  // V154 (F-232 P12): Medien in den Feldern der Blätter und Logos der Kopfzeile
  for (const r of wsMediaRefs(ws)) out.add(r);
  return out;
}
/** Enthält die (gezeigte) Notiz ein Bild? (B5: Symbol in der Liste) */
export const hasImage = (n: Pick<Note, 'text'>) => ND.imgRefs(n.text).length > 0;

/** V80 (F-215 S1/S2): Text zum Teilen – Bild-Zeilen fallen weg (Bilder gehen als Dateien mit), Markdown bleibt.
 *  `clip` für die Zwischenablage: mit Titel, wenn der Titel nicht schon die erste Zeile ist. */
export function shareText(n: Pick<Note, 'title' | 'text'>): { title: string; text: string; clip: string } {
  const title = titleOf(n);
  const text = n.text
    .split('\n')
    .filter((l) => !IMG_ONLY.test(l))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const first = titleOf({ title: '', text });
  return { title, text, clip: !title || first === title ? text : text ? `${title}\n\n${text}` : title };
}
