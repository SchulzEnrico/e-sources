/**
 * F-260 (V245, Entscheidungs-Doc „Zwei Projekte nebeneinander im Project Desk“, Option A, ZP1–ZP12):
 * Logik zum Herüberziehen aus einem anderen Projekt und zum Vergleichen zweier Projekte.
 *
 * - `copyTasks`: Vorgänge bzw. ganze PSP-Zweige als **Kopie** in ein Zielprojekt (ZP2, ZP3). Kopien tragen
 *   `copiedFrom` (Projekt, Name, Zeitpunkt, Original). Zurückgesetzt wird nach ZP4: erledigt/Zustand, Fortschritt,
 *   Ist-Aufwand und Ist-Kosten, Zeiteinträge, Sprint, Phase, Termine (feste Termine werden zur Dauer), Erinnerung,
 *   Delegieren, Stimmen, Beobachter, Entwurf, Fremddaten; Abnahmekriterien ohne Haken. Vorgänger **innerhalb** der
 *   kopierten Zweige werden umgehängt, Vorgänger nach außen fallen weg (`dropped`).
 * - `undoCopy`: nimmt die Kopien wieder heraus (Rückgängig am Ort).
 * - `compareTasks`: Vergleich zweier Projekte (ZP7) – gleich (=), anders (≠, mit den Werten der anderen Seite) oder
 *   nur in einem der beiden Projekte; Schlüssel ist der Titel (Groß/Klein und Leerzeichen egal).
 */
import type { Note, Workspace } from './types';
import { notesOf, noteById, titleOf, type Act } from './notes';
import { projectById, projectsOf } from './projects';
import { findPsp, pspTree } from './psp';
import { durationOf } from './schedule';
import { newId } from './workspace';

export interface CopyOpts extends Act {
  /** Ziel-Zeile: dahinter (auf ihrer Ebene). */
  after?: string;
  /** Ziel-Zeile: darunter (als Unter-Vorgänge, am Ende). */
  under?: string;
  /** für Tests: feste Ids */
  makeId?: () => string;
}

export interface CopyResult {
  ws: Workspace;
  /** alle neuen Ids (Zweige samt Kindern) */
  ids: string[];
  /** neue Ids der obersten Kopien, in Reihenfolge */
  top: string[];
  /** Vorgänger nach außerhalb der Zweige, die weggelassen wurden */
  dropped: number;
}

/** Felder, die eine Kopie nicht mitnimmt (ZP4). */
const DROP: (keyof Note)[] = [
  'state', 'waitReason', 'delegated', 'forwarded', 'notBefore', 'due', 'dueTime', 'repeatEnd', 'remind', 'sprint', 'phase',
  'timeLog', 'votes', 'watch', 'draft', 'unsaved', 'foreign', 'template', 'manual', 'trail', 'parent', 'after', 'copiedFrom',
];

/** Kinder einer Notiz in der Reihenfolge des Projekts (`order[parent]`), sonst in der Reihenfolge der Notizen. */
function childrenOf(ws: Workspace, id: string): Note[] {
  const kids = notesOf(ws).filter((n) => n.parent === id);
  const pj = kids[0]?.project ? projectById(ws, kids[0].project) : undefined;
  const order = pj?.order?.[id];
  if (!order?.length) return kids;
  const pos = new Map(order.map((x, i) => [x, i]));
  return [...kids].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
}

/** Oberste Auswahl: Ids, deren Vorfahr nicht selbst gewählt ist; unbekannte fallen weg. */
export function topOf(ws: Workspace, ids: readonly string[]): string[] {
  const set = new Set(ids);
  const out: string[] = [];
  for (const id of ids) {
    const n = noteById(ws, id);
    if (!n || out.includes(id)) continue;
    let p = n.parent;
    let inside = false;
    const seen = new Set<string>();
    while (p && !seen.has(p)) {
      if (set.has(p)) { inside = true; break; }
      seen.add(p);
      p = noteById(ws, p)?.parent;
    }
    if (!inside) out.push(id);
  }
  return out;
}

/** Zweig: Notiz und alle Nachfahren, Eltern vor Kindern. */
function branchOf(ws: Workspace, id: string, seen = new Set<string>()): Note[] {
  const n = noteById(ws, id);
  if (!n || seen.has(id)) return [];
  seen.add(id);
  return [n, ...childrenOf(ws, id).flatMap((c) => branchOf(ws, c.id, seen))];
}

/** V246: Ids der gewählten Zweige in der Reihenfolge, in der `copyTasks` neue Ids vergibt (für Verschieben). */
export const branchIds = (ws: Workspace, ids: readonly string[]): string[] => topOf(ws, ids).flatMap((t) => branchOf(ws, t)).map((n) => n.id);

/** Eine Notiz als Kopie nach ZP4. */
function cloneNote(n: Note, id: string, from: { project: string; name: string }, now: number, by?: string): Note {
  const c = JSON.parse(JSON.stringify(n)) as Note;
  // feste Termine werden zur Dauer
  if (!n.milestone && n.duration === undefined && (n.notBefore || n.due)) c.duration = durationOf(n);
  for (const k of DROP) delete (c as unknown as Record<string, unknown>)[k];
  if (c.effort) { delete c.effort.actual; if (c.effort.plan === undefined) delete c.effort; }
  if (c.cost) { delete c.cost.actual; if (c.cost.plan === undefined) delete c.cost; }
  if (c.accept) c.accept = c.accept.map(({ ok: _ok, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
  return {
    ...c,
    id,
    state: 'open',
    trail: [{ at: now, what: 'created', ...(by ? { by } : {}) } as Note['trail'][number]],
    copiedFrom: { project: from.project, name: from.name, at: now, note: n.id },
    created: now,
    changed: now,
  };
}

function setOrder(ws: Workspace, owner: string, level: string, ids: string[], now: number): Workspace {
  return { ...ws, projects: projectsOf(ws).map((p) => (p.id === owner ? { ...p, order: { ...(p.order ?? {}), [level]: ids }, changed: now } : p)) };
}

/**
 * Vorgänge (samt Unter-Vorgängen) als Kopie ins Projekt `target` (Wurzel des Zielbaums). Ohne `after`/`under`
 * landen sie oben am Ende. Gibt `null` zurück, wenn nichts zu kopieren ist oder das Ziel in den Zweigen liegt.
 */
export function copyTasks(ws: Workspace, ids: readonly string[], target: string, opts: CopyOpts = {}): CopyResult | null {
  if (!projectById(ws, target)) return null;
  const tops = topOf(ws, ids);
  if (!tops.length) return null;
  const now = opts.now ?? Date.now();
  const make = opts.makeId ?? newId;
  const branches = tops.map((t) => branchOf(ws, t));
  const all = branches.flat();
  const inBranch = new Set(all.map((n) => n.id));
  const anchor = opts.under ?? opts.after;
  if (anchor && inBranch.has(anchor)) return null;
  // Ziel-Ebene wie addPspTask
  const tree = pspTree(ws, target);
  const f = anchor ? findPsp(tree, anchor) : null;
  let owner = target;
  let parent: string | undefined;
  let level = '';
  let siblings = tree.map((s) => s.id);
  if (f && opts.under) {
    if (f.node.kind === 'project') owner = f.node.id;
    else { owner = f.node.owner; parent = f.node.id; level = f.node.id; }
    siblings = f.node.children.map((c) => c.id);
  } else if (f) {
    owner = f.node.owner;
    level = f.node.level;
    parent = level || undefined;
    siblings = f.siblings.map((s) => s.id);
  }
  const map = new Map<string, string>();
  all.forEach((n) => map.set(n.id, make()));
  let dropped = 0;
  const copies: Note[] = all.map((n) => {
    const src = n.project ? projectById(ws, n.project) : undefined;
    const c = cloneNote(n, map.get(n.id)!, { project: src?.id ?? '', name: src?.name ?? '' }, now, opts.by);
    c.project = owner;
    const p = n.parent && map.get(n.parent);
    if (p) c.parent = p;
    else if (parent) c.parent = parent;
    const links = (n.after ?? []).filter((l) => {
      if (map.has(l.id)) return true;
      dropped += 1;
      return false;
    });
    if (links.length) c.after = links.map((l) => ({ ...l, id: map.get(l.id)! }));
    return c;
  });
  let out: Workspace = { ...ws, notes: [...notesOf(ws), ...copies] };
  // Reihenfolge der Ebene im Ziel
  const top = tops.map((t) => map.get(t)!);
  const at = f && !opts.under ? siblings.indexOf(f.node.id) + 1 : siblings.length;
  const lvl = [...siblings];
  lvl.splice(at, 0, ...top);
  out = setOrder(out, owner, level, lvl, now);
  // Reihenfolge innerhalb der Zweige übernehmen
  for (const n of all) {
    const kids = childrenOf(ws, n.id);
    if (kids.length) out = setOrder(out, owner, map.get(n.id)!, kids.map((k) => map.get(k.id)!).filter(Boolean), now);
  }
  return { ws: out, ids: [...map.values()], top, dropped };
}

/** Kopien wieder herausnehmen (Rückgängig am Ort): Notizen und ihre Einträge in `order`. */
export function undoCopy(ws: Workspace, ids: readonly string[]): Workspace {
  const gone = new Set(ids);
  const notes = notesOf(ws).filter((n) => !gone.has(n.id));
  const projects = projectsOf(ws).map((p) => {
    if (!p.order) return p;
    const order: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(p.order)) if (!gone.has(k)) order[k] = v.filter((x) => !gone.has(x));
    return { ...p, order };
  });
  return { ...ws, notes, projects };
}

export type CompareMark = 'same' | 'diff';
export interface CompareEntry {
  mark: CompareMark;
  /** passende Notiz im anderen Projekt */
  other: string;
  /** abweichende Werte der anderen Seite (Feld → Wert als Text) */
  diff: Partial<Record<CompareField, string>>;
}
export type CompareField = 'duration' | 'effort' | 'cost' | 'milestone' | 'text';

/** Schlüssel zum Vergleich: Titel ohne Groß/Klein und doppelte Leerzeichen. */
export const compareKey = (n: Pick<Note, 'title' | 'text'>): string => titleOf(n).trim().toLowerCase().replace(/\s+/g, ' ');

/** Vorgänge eines Projekts samt Unterprojekten (ohne Register-Einträge). */
function tasksIn(ws: Workspace, root: string): Note[] {
  const ids = new Set<string>([root]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of projectsOf(ws)) if (p.parent && ids.has(p.parent) && !ids.has(p.id)) { ids.add(p.id); grew = true; }
  }
  return notesOf(ws).filter((n) => !n.type && n.project && ids.has(n.project));
}

function valuesOf(n: Note): Record<CompareField, string> {
  return {
    duration: String(durationOf(n)),
    effort: String(n.effort?.plan ?? ''),
    cost: String(n.cost?.plan ?? ''),
    milestone: n.milestone ? '1' : '',
    text: n.text.split('\n').slice(1).join('\n').trim(),
  };
}

/**
 * ZP7: Vergleich zweier Projekte. `a`/`b` = Notiz-Id → Eintrag für die Vorgänge, die es auf beiden Seiten gibt;
 * `onlyA`/`onlyB` = Vorgänge, die es nur auf einer Seite gibt (blasse Leerzeile „nur in …“ auf der anderen).
 * Gibt es denselben Titel mehrfach, wird der Reihe nach gepaart.
 */
export function compareTasks(ws: Workspace, a: string, b: string): { a: Map<string, CompareEntry>; b: Map<string, CompareEntry>; onlyA: string[]; onlyB: string[] } {
  const A = tasksIn(ws, a);
  const B = tasksIn(ws, b);
  const pool = new Map<string, Note[]>();
  for (const n of B) {
    const k = compareKey(n);
    if (k) pool.set(k, [...(pool.get(k) ?? []), n]);
  }
  const ra = new Map<string, CompareEntry>();
  const rb = new Map<string, CompareEntry>();
  const onlyA: string[] = [];
  for (const n of A) {
    const k = compareKey(n);
    const m = k ? pool.get(k)?.shift() : undefined;
    if (!m) { onlyA.push(n.id); continue; }
    const va = valuesOf(n);
    const vb = valuesOf(m);
    const da: CompareEntry['diff'] = {};
    const db: CompareEntry['diff'] = {};
    (Object.keys(va) as CompareField[]).forEach((f) => {
      if (va[f] !== vb[f]) { da[f] = vb[f]; db[f] = va[f]; }
    });
    const mark: CompareMark = Object.keys(da).length ? 'diff' : 'same';
    ra.set(n.id, { mark, other: m.id, diff: da });
    rb.set(m.id, { mark, other: n.id, diff: db });
  }
  const onlyB = B.filter((n) => !rb.has(n.id)).map((n) => n.id);
  return { a: ra, b: rb, onlyA, onlyB };
}
