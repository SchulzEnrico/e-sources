/**
 * F-260 Schritt 3 Rest (V251, ZP3): weitere Inhalte, die zwischen zwei Projekten übernommen werden – alle laufen durch
 * `runCopy` (projectCopyRun.ts) und damit durch dasselbe Rückgängig.
 * - Kanban-Aufbau: Spalten (Name, Bedeutung, WIP-Limit, Farbe), Regel „Abnahme nötig“ und eigene Felder – keine Karten.
 *   Hat das Ziel noch kein Board, entsteht eines und seine Vorgänge kommen nach Zustand hinein (wie „Kanban-Board anlegen“).
 *   Sonst: gleich benannte Spalten bekommen Bedeutung, Limit und Farbe der Quelle, fehlende kommen leer dazu.
 * - Layout und Arbeitskalender „Wie in „Quelle““.
 * - Einsatz: eine Person (Ressource) auch im Zielprojekt einsetzen – an den gleichnamigen Vorgängen mit den Plan-Stunden
 *   der Quelle (Ist-Stunden nie), dazu ihre Rollen, wo das Ziel die gleiche Rolle noch ohne Person hat.
 * - Dokument: Verknüpfung (dasselbe Dokument) an einem Vorgang des Ziels – kein zweites Dokument.
 *   V253: „Als Kopie“ – ein eigenes Dokument des Ziels (Herkunft `copiedFrom`, ohne frühere Fassungen); den Inhalt im
 *   Gerätespeicher kopiert die Oberfläche (`pairs`). War das Original am Vorgang verknüpft, tritt die Kopie an seine Stelle.
 * Reine Funktionen.
 */
import type { CardFieldDef, Note, NoteColumn, NoteUse, NoteView, Project, Workspace } from './types';
import { COLUMN_MAX, createView, notesOf, viewsOf } from './notes';
import { boardCandidates, projectBoards } from './projectKanban';
import { moveToSheet } from './sheets';
import { projectById, projectsOf, rolesOf } from './projects';
import { compareKey } from './projectCopy';
import { addDoc, attachDocRef, detachDocRef, docById, docsOf, type DocFile } from './docs';
import { newId } from './workspace';

type Make = () => string;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const low = (s: string) => s.trim().toLowerCase();

const withViews = (ws: Workspace, fn: (v: NoteView) => NoteView): Workspace => ({ ...ws, noteViews: viewsOf(ws).map(fn) });
const touch = (ws: Workspace, id: string, now: number, patch: (p: Project) => Project): Workspace => ({
  ...ws,
  projects: projectsOf(ws).map((p) => (p.id === id ? { ...patch(p), changed: now } : p)),
});

// ---------------------------------------------------------------- Kanban-Aufbau

export interface BoardCopy {
  ws: Workspace;
  /** Board im Ziel neu angelegt */
  made: boolean;
  /** Spalten neu dazu bzw. angeglichen */
  added: number;
  matched: number;
  /** Spalten, die wegen des Limits nicht mehr passten */
  dropped: number;
  /** Karten, die beim Anlegen einsortiert wurden */
  cards: number;
}

/** Eigene Felder mit neuen Ids (auch die Wahlen) – Werte an Karten gehören zum Quell-Board und kommen nicht mit. */
function freshFields(defs: CardFieldDef[], make: Make): CardFieldDef[] {
  return defs.map((d) => ({ ...clone(d), id: make(), ...(d.options ? { options: d.options.map((o) => ({ ...o, id: make() })) } : {}) }));
}

const colOf = (c: NoteColumn, id: string): NoteColumn => ({
  id,
  name: c.name,
  ids: [],
  ...(c.state ? { state: c.state } : {}),
  ...(c.wip ? { wip: c.wip } : {}),
  ...(c.color ? { color: c.color } : {}),
});

export function copyBoard(ws: Workspace, from: string, target: string, opts: { makeId?: Make; by?: string; now?: number } = {}): BoardCopy | null {
  const make = opts.makeId ?? newId;
  const src = projectBoards(ws, from)[0];
  const T = projectById(ws, target);
  if (!src?.cols?.length || !T) return null;
  const have = projectBoards(ws, target)[0];
  if (!have) {
    const made = createView(ws, 'kanban', T.name, { makeId: make });
    const cols = src.cols.map((c) => colOf(c, make()));
    const fields = src.fields?.length ? freshFields(src.fields, make) : undefined;
    let next = withViews(made.ws, (v) => {
      if (v.id !== made.id) return v;
      const out: NoteView = { ...v, owner: { kind: 'project', id: target }, cols };
      if (src.review) out.review = true;
      if (fields) out.fields = fields;
      return out;
    });
    const order = new Map(notesOf(ws).map((n, i) => [n.id, i]));
    let cards = 0;
    for (const n of [...boardCandidates(ws, target).cards].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))) {
      const r = moveToSheet(next, n.id, '', made.id, { by: opts.by, now: opts.now });
      if (r.ok) { next = r.ws; cards++; }
    }
    return { ws: next, made: true, added: cols.length, matched: 0, dropped: 0, cards };
  }
  // Board vorhanden: angleichen, Karten bleiben, wo sie sind
  const cols = [...(have.cols ?? [])];
  let added = 0, matched = 0, dropped = 0;
  for (const c of src.cols) {
    const i = cols.findIndex((x) => low(x.name) === low(c.name));
    if (i >= 0) {
      const x = { ...cols[i] };
      for (const k of ['state', 'wip', 'color'] as const) {
        if (c[k] !== undefined) (x as Record<string, unknown>)[k] = c[k];
        else delete x[k];
      }
      cols[i] = x;
      matched++;
    } else if (cols.length < COLUMN_MAX) {
      cols.push(colOf(c, make()));
      added++;
    } else dropped++;
  }
  const names = new Set((have.fields ?? []).map((f) => low(f.name)));
  const extra = (src.fields ?? []).filter((f) => !names.has(low(f.name)));
  const next = withViews(ws, (v) => {
    if (v.id !== have.id) return v;
    const out: NoteView = { ...v, cols };
    if (src.review) out.review = true;
    if (extra.length) out.fields = [...(v.fields ?? []), ...freshFields(extra, make)];
    return out;
  });
  return { ws: next, made: false, added, matched, dropped, cards: 0 };
}

// ---------------------------------------------------------------- Layout und Kalender

export type SetupPart = 'layout' | 'calendar';

/** „Wie in „Quelle““: Layout-Vorlage bzw. Arbeitskalender der Quelle (fehlt er dort, gilt auch im Ziel der gemeinsame). */
export function copySetup(ws: Workspace, from: string, target: string, part: SetupPart, now = Date.now()): Workspace | null {
  const S = projectById(ws, from);
  const T = projectById(ws, target);
  if (!S || !T) return null;
  if (JSON.stringify(S[part] ?? null) === JSON.stringify(T[part] ?? null)) return null;
  return touch(ws, target, now, (p) => {
    const out = { ...p };
    if (S[part] === undefined) delete out[part];
    else (out as Record<string, unknown>)[part] = clone(S[part]);
    return out;
  });
}

// ---------------------------------------------------------------- Einsatz (Person, Rolle, Team)

export interface StaffCopy {
  ws: Workspace;
  /** Vorgänge im Ziel, an denen die Person(en) jetzt eingesetzt sind */
  tasks: number;
  /** Rollen im Ziel, die die Person(en) übernommen haben */
  roles: number;
  /** Vorgänge der Quelle ohne gleichnamigen Vorgang im Ziel */
  missing: number;
}

const usesOf = (n: Note, person: string): NoteUse | null => {
  const u = n.use?.find((x) => x.person === person);
  if (u) return u;
  if ((n.assignee ?? n.delegated?.person) === person && !n.use?.length) return { person, ...(n.effort?.plan ? { hours: n.effort.plan } : {}) };
  return null;
};

export function copyStaff(ws: Workspace, from: string, target: string, persons: string[], now = Date.now()): StaffCopy | null {
  const S = projectById(ws, from);
  const T = projectById(ws, target);
  if (!S || !T || !persons.length) return null;
  const inT = new Map<string, Note>();
  for (const n of notesOf(ws)) if (n.project === target && !inT.has(compareKey(n))) inT.set(compareKey(n), n);
  const patch = new Map<string, Note>();
  let missing = 0;
  for (const n of notesOf(ws)) {
    if (n.project !== from) continue;
    for (const person of persons) {
      const u = usesOf(n, person);
      if (!u) continue;
      const t0 = inT.get(compareKey(n));
      if (!t0) { missing++; continue; }
      const t = patch.get(t0.id) ?? t0;
      if (t.use?.some((x) => x.person === person) || (!t.use?.length && (t.assignee ?? t.delegated?.person) === person)) continue;
      // ohne Zuständigen und ohne Einsätze: Zuständig, sonst Einsatz mit den Plan-Stunden der Quelle (Kosten von Hand nicht)
      const next: Note = !t.assignee && !t.delegated && !t.use?.length
        ? { ...t, assignee: person }
        : { ...t, use: [...(t.use?.length ? t.use : t.assignee ? [{ person: t.assignee, ...(t.effort?.plan ? { hours: t.effort.plan } : {}) }] : []), { person, ...(u.hours ? { hours: u.hours } : {}) }] };
      patch.set(t0.id, { ...next, changed: now });
    }
  }
  // Rollen: gleicher Name, im Ziel noch ohne Person
  let roles = 0;
  const sr = rolesOf(S).filter((r) => r.person && persons.includes(r.person));
  let tr = rolesOf(T);
  if (sr.length) {
    tr = tr.map((r) => {
      if (r.person) return r;
      const hit = sr.find((x) => low(x.name) === low(r.name));
      if (!hit) return r;
      roles++;
      return { ...r, person: hit.person };
    });
  }
  if (!patch.size && !roles) return null;
  let out: Workspace = patch.size ? { ...ws, notes: notesOf(ws).map((n) => patch.get(n.id) ?? n) } : ws;
  if (roles) out = touch(out, target, now, (p) => ({ ...p, roles: tr }));
  return { ws: out, tasks: patch.size, roles, missing };
}

// ---------------------------------------------------------------- Dokument (Verknüpfung)

/** Dokumente an einen Vorgang des Ziels hängen (dasselbe Dokument). `null`, wenn kein Vorgang des Ziels oder nichts neu. */
export function linkDocs(ws: Workspace, ids: string[], target: string, task: string | undefined, now = Date.now()): { ws: Workspace; linked: number; had: number } | null {
  const n = task ? notesOf(ws).find((x) => x.id === task) : undefined;
  if (!n || n.project !== target) return null;
  let attach = n.attach ?? [];
  let linked = 0, had = 0;
  for (const id of ids) {
    const d = docById(ws, id);
    if (!d) continue;
    const next = attachDocRef({ attach }, d);
    if (next === attach) had++;
    else { attach = next; linked++; }
  }
  if (!linked) return null;
  return { ws: { ...ws, notes: notesOf(ws).map((x) => (x.id === n.id ? { ...x, attach, changed: now } : x)) }, linked, had };
}

/**
 * V253 (F-260 ZP3, „Als Kopie“): Dokumente als eigene Kopie an einen Vorgang des Ziels. `pairs` = [Original, Kopie] –
 * die Oberfläche kopiert damit den Inhalt im Gerätespeicher. `null`, wenn kein Vorgang des Ziels oder kein Dokument.
 */
export function copyDocs(ws: Workspace, ids: string[], target: string, task: string | undefined, opts: { now?: number; by?: string; makeId: Make }): { ws: Workspace; pairs: [string, string][] } | null {
  const n = task ? notesOf(ws).find((x) => x.id === task) : undefined;
  if (!n || n.project !== target) return null;
  const now = opts.now ?? Date.now();
  const at = new Date(now).toISOString();
  let out = ws;
  let attach = n.attach ?? [];
  const pairs: [string, string][] = [];
  for (const id of ids) {
    const d = docById(ws, id);
    if (!d) continue;
    const nid = opts.makeId();
    const { ver: _v, saved: _s, savedBy: _sb, copiedFrom: _c, ...rest } = d;
    const copy: DocFile = { ...rest, id: nid, at, project: target, task: n.id, ...(opts.by ? { by: opts.by } : {}), copiedFrom: { doc: d.id, name: d.name, at, ...(d.project ? { project: d.project } : {}) } };
    out = addDoc(out, copy);
    if (docsOf(out).every((x) => x.id !== nid)) continue;
    attach = attachDocRef({ attach: detachDocRef({ attach }, d.id) }, copy);
    pairs.push([d.id, nid]);
  }
  if (!pairs.length) return null;
  return { ws: { ...out, notes: notesOf(out).map((x) => (x.id === n.id ? { ...x, attach, changed: now } : x)) }, pairs };
}

// ---------------------------------------------------------------- Neues Projekt: Termine relativ zum neuen Start

/** Start und Ende eines Projekts auf einen neuen Start schieben (Ende um denselben Abstand). */
export function shiftProject(ws: Workspace, id: string, start: string): Workspace {
  const p = projectById(ws, id);
  if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return ws;
  const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  const end = p.start && p.end ? iso(day(p.end) + day(start) - day(p.start)) : p.end;
  // V252: alle festen Termine des Plans ziehen mit – Phasen (Anfang/Ende) und Stichtage der Vorgänge; sonst stehen sie im neuen
  // Projekt auf den alten Daten (Gantt und gekoppelte Zeitachse reichten Jahre zurück)
  const off = p.start ? day(start) - day(p.start) : 0;
  const mv = (d: string | undefined) => (off && d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? iso(day(d) + off) : d);
  const phases = p.phases?.map((ph) => ({ ...ph, ...(ph.start ? { start: mv(ph.start) } : {}), ...(ph.end ? { end: mv(ph.end) } : {}) }));
  const notes = off ? notesOf(ws).map((n) => (n.project === id && n.due ? { ...n, due: mv(n.due) } : n)) : ws.notes;
  return { ...ws, notes, projects: projectsOf(ws).map((x) => (x.id === id ? { ...x, start, ...(end ? { end } : {}), ...(phases ? { phases } : {}) } : x)) };
}
