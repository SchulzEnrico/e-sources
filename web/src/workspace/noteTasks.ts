/**
 * V289 (F-273, Vorschlag Claude – Recherche/Notizen → Tasks): Die offenen Punkte ☐ einer Notiz als Aufgaben in ein
 * Aufgaben-Sheet (To-do, Kanban, Matrix) übernehmen. Jede Aufgabe trägt den Punkt als Titel und im Text einen Verweis
 * `[[…]]` zurück auf die Notiz – so steht die Notiz bei der Aufgabe, und die Notiz zeigt die Aufgaben unter
 * „Erwähnt in“ (F-268). Punkte, die im Ziel-Sheet schon als Aufgabe stehen (gleicher Titel), werden übersprungen, damit
 * zweimaliges Übernehmen nichts doppelt anlegt. Rein (ohne Browser), für Tests.
 */
import * as ND from './noteDoc';
import { idsIn, noteById, notesOf, titleOf, updateNote, viewsOf, type Act } from './notes';
import { isTaskSheet } from './taskDesk';
import type { Note, NoteView, Workspace } from './types';

/** Schlichter Titel eines Punktes (Formatierung weg, Verweise als Titel). */
const plainPoint = (text: string, title?: (id: string) => string | undefined): string =>
  ND.plainOf(ND.parseInline(ND.refsPlain(text, title))).replace(/\s+/g, ' ').trim();

/** V290: Kennung, wenn der Punkt nur aus einem Verweis besteht (`[[Titel|id]]`), sonst undefined. */
export function pointRef(text: string): string | undefined {
  const m = /^\s*\[\[[^[\]|\n]+\|([^[\]|\n\s]+)\]\]\s*$/.exec(text);
  return m?.[1];
}

/**
 * Offene Punkte ☐ des Textes als schlichte Titel (Formatierung weg, Verweise als Titel), ohne leere und doppelte.
 * V290 (F-273 Rückweg): `isTask` – Punkte, die nur noch auf eine Aufgabe verweisen, sind schon übernommen und zählen nicht.
 */
export function openPoints(md: string, title?: (id: string) => string | undefined, isTask?: (id: string) => boolean): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const b of ND.parseDoc(md)) {
    if (b.k !== 'task' || b.done) continue;
    const r = pointRef(b.text);
    if (r && isTask?.(r)) continue;
    const t = plainPoint(b.text, title);
    const key = t.toLowerCase();
    if (!t || seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/** Ziele: alle Aufgaben-Sheets; Sheets, in denen die Notiz selbst steht, zuerst, sonst nach Name. */
export function taskTargets(ws: Workspace, noteId: string, q = ''): NoteView[] {
  const s = q.trim().toLowerCase();
  const all = viewsOf(ws).filter((v) => isTaskSheet(v) && (!s || v.name.toLowerCase().includes(s)));
  const home = (v: NoteView) => (idsIn(v).includes(noteId) ? 0 : 1);
  return all.sort((a, b) => home(a) - home(b) || a.name.localeCompare(b.name));
}

/** Welche Punkte neu sind und welche im Sheet schon als Aufgabe (gleicher Titel, Groß/klein egal) stehen. */
export function splitPoints(ws: Workspace, v: NoteView, points: string[]): { add: string[]; skip: string[]; skipIds: string[] } {
  const have = new Map<string, string>();
  for (const id of idsIn(v)) {
    const n = noteById(ws, id);
    const k = n ? titleOf(n).trim().toLowerCase() : '';
    if (k && !have.has(k)) have.set(k, id);
  }
  const add: string[] = [];
  const skip: string[] = [];
  const skipIds: string[] = [];
  for (const p of points) {
    const id = have.get(p.toLowerCase());
    if (id) {
      skip.push(p);
      skipIds.push(id);
    } else add.push(p);
  }
  return { add, skip, skipIds };
}

/** Ist die Notiz eine Aufgabe (steht sie in einem Aufgaben-Sheet)? */
export const isTaskNote = (ws: Workspace, id: string): boolean => viewsOf(ws).some((v) => isTaskSheet(v) && idsIn(v).includes(id));

/** Ein übernommener Punkt: sein schlichter Titel (klein) → Kennung und Titel der Aufgabe. */
export interface PointLink {
  key: string;
  id: string;
  title: string;
}

/**
 * V290 (F-273 Rückweg, Vorschlag Claude): Offene Punkte, die eben Aufgabe wurden (oder dort schon standen), werden im
 * Text zum Verweis auf ihre Aufgabe – `☐ [[Titel|id]]`. Der Punkt bleibt lesbar, führt per Klick zur Aufgabe, und
 * die Aufgabe zeigt die Notiz unter „Erwähnt in“. Punkte mit eigenem Verweis bleiben unberührt (nichts geht verloren).
 * `back` merkt den alten Wortlaut je Aufgabe – für Rückgängig.
 */
export function linkPoints(md: string, links: PointLink[], title?: (id: string) => string | undefined): { md: string; back: Record<string, string> } {
  const back: Record<string, string> = {};
  if (!links.length) return { md, back };
  const todo = new Map(links.map((l) => [l.key, l]));
  let hit = false;
  const blocks = ND.parseDoc(md).map((b) => {
    if (b.k !== 'task' || b.done || ND.refIds(b.text).length) return b;
    const l = todo.get(plainPoint(b.text, title).toLowerCase());
    if (!l) return b;
    todo.delete(l.key);
    back[l.id] = b.text;
    hit = true;
    return { ...b, text: ND.refMd(l.title, l.id) };
  });
  return hit ? { md: ND.serializeDoc(blocks), back } : { md, back };
}

/** Rückgängig zu `linkPoints`: Punkte, die nur auf eine dieser Aufgaben verweisen, bekommen ihren alten Wortlaut zurück. */
export function unlinkPoints(md: string, back: Record<string, string>): string {
  let hit = false;
  const blocks = ND.parseDoc(md).map((b) => {
    const r = b.k === 'task' ? pointRef(b.text) : undefined;
    if (!r || !(r in back)) return b;
    hit = true;
    return { ...b, text: back[r] };
  });
  return hit ? ND.serializeDoc(blocks) : md;
}

/** Auf Text und Entwurf der Notiz anwenden (der Entwurf soll den gespeicherten Text nicht wieder zurückholen). */
function onNote(ws: Workspace, id: string, f: (md: string) => string, act: Act): Workspace {
  const n = noteById(ws, id);
  if (!n) return ws;
  const text = f(n.text ?? '');
  let out = text !== (n.text ?? '') ? updateNote(ws, id, { text }, act) : ws;
  const dt = n.draft?.fields.text;
  if (typeof dt === 'string') {
    const nd = f(dt);
    if (nd !== dt) out = { ...out, notes: (out.notes ?? []).map((x: Note) => (x.id === id && x.draft ? { ...x, draft: { ...x.draft, fields: { ...x.draft.fields, text: nd } } } : x)) };
  }
  return out;
}

export function linkNotePoints(ws: Workspace, id: string, links: PointLink[], act: Act = {}): Workspace {
  const title = (rid: string) => {
    const n = noteById(ws, rid);
    return n ? titleOf(n) : undefined;
  };
  return onNote(ws, id, (md) => linkPoints(md, links, title).md, act);
}

export function unlinkNotePoints(ws: Workspace, id: string, back: Record<string, string>, act: Act = {}): Workspace {
  return onNote(ws, id, (md) => unlinkPoints(md, back), act);
}

/**
 * V291 (F-273 Rückweg für den Zustand, Vorschlag Claude): Haken des Punktes, der nur auf diese Aufgabe verweist, auf
 * `done` setzen. Nur Punkte, die genau ein Verweis sind (`☐ [[Titel|id]]`) – anderer Text bleibt, wie er ist.
 */
export function tickPoints(md: string, taskId: string, done: boolean): string {
  if (!md.includes(`|${taskId}]]`)) return md;
  let hit = false;
  const blocks = ND.parseDoc(md).map((b) => {
    if (b.k !== 'task' || b.done === done || pointRef(b.text) !== taskId) return b;
    hit = true;
    return { ...b, done };
  });
  return hit ? ND.serializeDoc(blocks) : md;
}

/** Haken der Verweis-Punkte im Text: Aufgabe → abgehakt? (doppelte Verweise: der letzte zählt). */
export function pointTicks(md: string): Map<string, boolean> {
  const out = new Map<string, boolean>();
  if (!md.includes(']]')) return out;
  for (const b of ND.parseDoc(md)) {
    const r = b.k === 'task' ? pointRef(b.text) : undefined;
    if (r) out.set(r, !!b.done);
  }
  return out;
}

/**
 * V292 (allgemeine Regel „Eine Aufgabe zeigt, woher sie kommt“): Notizen, in deren gespeichertem Text ein Punkt auf
 * diese Aufgabe verweist (`☐/☑︎ [[Titel|id]]`) – zuletzt geänderte zuerst, archivierte und die Aufgabe selbst nicht.
 * Gilt unabhängig vom Wortlaut der Aufgabe (auch für Punkte, die auf eine schon vorhandene Aufgabe verweisen).
 */
export function pointOrigins(ws: Workspace, taskId: string): Note[] {
  const tag = `|${taskId}]]`;
  return notesOf(ws)
    .filter((n) => n.id !== taskId && !n.unsaved && n.state !== 'archived' && n.text.includes(tag) && pointTicks(n.text).has(taskId))
    .sort((a, b) => b.changed - a.changed);
}

/** V293: Titel der zuletzt geänderten Herkunfts-Notiz einer Aufgabe – leer, wenn sie aus keinem Punkt kommt. */
export function originTitle(ws: Workspace, taskId: string, untitled = ''): string {
  const o = pointOrigins(ws, taskId)[0];
  return o ? titleOf(o) || untitled : '';
}

const isDone = (n: Note | undefined): boolean => n?.state === 'done';

/**
 * V291 (F-273, allgemeine Regel „Punkt und Aufgabe zeigen denselben Stand“): Läuft nach jeder Änderung im Reducer.
 * (1) Ein gespeicherter Haken an einem Verweis-Punkt, der sich geändert hat, setzt seine Aufgabe auf erledigt bzw.
 * wieder offen (`setDone` – Zustand über setState, Boards ziehen mit). (2) Wird eine Aufgabe erledigt oder wieder
 * geöffnet (egal wo: Board, Liste, Regel, Feierabend …), bekommen alle Verweis-Punkte auf sie in allen Notizen den
 * passenden Haken – im Text und im Entwurf. Wiederkehrende Aufgaben und „in Prüfung“ sind nicht erledigt: ihr Punkt
 * bleibt so, wie man ihn gesetzt hat. Nur Aufgaben (Notizen in einem Aufgaben-Sheet) werden über Punkte gesetzt.
 */
export function syncPoints(before: Workspace, after: Workspace, setDone: (ws: Workspace, id: string, done: boolean) => Workspace): Workspace {
  if (before.notes === after.notes) return after;
  const old = new Map((before.notes ?? []).map((n) => [n.id, n]));
  let ws = after;
  // (1) Punkt → Aufgabe
  const want = new Map<string, boolean>();
  for (const n of after.notes ?? []) {
    const o = old.get(n.id);
    if (!o || o === n || (o.text ?? '') === (n.text ?? '')) continue;
    const a = pointTicks(o.text ?? '');
    if (!a.size) continue;
    for (const [id, d] of pointTicks(n.text ?? '')) if (a.has(id) && a.get(id) !== d) want.set(id, d);
  }
  for (const [id, d] of want) {
    const t = noteById(ws, id);
    if (!t || isDone(t) === d || t.state === 'archived' || !isTaskNote(ws, id)) continue;
    ws = setDone(ws, id, d);
  }
  // (2) Aufgabe → Punkte
  const flips: [string, boolean][] = [];
  for (const n of ws.notes ?? []) {
    const o = old.get(n.id);
    if (o && o !== n && isDone(o) !== isDone(n)) flips.push([n.id, isDone(n)]);
  }
  for (const [id, d] of flips) {
    for (const m of ws.notes ?? []) {
      if (m.id === id || !((m.text ?? '').includes(`|${id}]]`) || String(m.draft?.fields.text ?? '').includes(`|${id}]]`))) continue;
      ws = onNote(ws, m.id, (md) => tickPoints(md, id, d), {});
    }
  }
  return ws;
}

/**
 * V291 (F-273, Vorschlag Claude): Was die neuen Aufgaben von der Notiz mitbekommen – Rad „Mitgeben“ in der Auswahl.
 * Nur Stellungen, die es bei dieser Notiz gibt (ohne Fälligkeit kein „mit Fälligkeit“); ohne beides kein Rad.
 */
export type Carry = 'none' | 'due' | 'who' | 'both';
export function carryChoices(n: Pick<Note, 'due' | 'assignee'>): Carry[] {
  const due = !!n.due;
  const who = !!n.assignee;
  if (!due && !who) return [];
  return ['none', ...(due ? (['due'] as const) : []), ...(who ? (['who'] as const) : []), ...(due && who ? (['both'] as const) : [])];
}
/** Felder für jede neue Aufgabe (Fälligkeit samt Uhrzeit, Zuständig); leer bei „nur die Punkte“. */
export function carryPatch(n: Pick<Note, 'due' | 'dueTime' | 'assignee'>, c: Carry): { due?: string; dueTime?: string; assignee?: string } {
  const out: { due?: string; dueTime?: string; assignee?: string } = {};
  if ((c === 'due' || c === 'both') && n.due) {
    out.due = n.due;
    if (n.dueTime) out.dueTime = n.dueTime;
  }
  if ((c === 'who' || c === 'both') && n.assignee) out.assignee = n.assignee;
  return out;
}

/** Text der neuen Aufgabe: Herkunft als Verweis auf die Notiz. */
export const pointBody = (label: string, noteTitle: string, noteId: string): string => `${label} ${ND.refMd(noteTitle, noteId)}`;
