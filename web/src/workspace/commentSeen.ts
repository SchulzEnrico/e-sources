/**
 * V303 (Wunsch Enrico 06.12. 09:46): Neue Kommentare laufen in der Aufgabenzeile durch – ohne die Aufgabe zu öffnen.
 * Wunsch Enrico 09:47: Das Laufband zeigt einen Kommentar nur der Person, die darin erwähnt ist (@Name).
 * „Neu“ vorerst je Gerät: ein Kommentar einer anderen Person, der nach dem letzten Öffnen der Aufgabe (Kartenfenster)
 * kam. Gelesen je Person (für Mehrbenutzer und Claude als Person) entscheidet das Doc V303 – dann wandert der Stand
 * vom Gerät in den Arbeitsstand.
 * Gerätespeicher `esource.commentSeen.v1`: { since: ms (erster Start dieser Regel), notes: { [noteId]: ms } }.
 */
import type { Note, NoteEvent, Workspace } from './types';
import { commentsOf, mentionsIn } from './comments';
import { meId } from './persons';
import { deviceStore, type Store } from './drafts';

export const SEEN_KEY = 'esource.commentSeen.v1';
export const SEEN_EVENT = 'esource:commentSeen';

export interface Seen {
  since: number;
  notes: Record<string, number>;
}

export function readSeen(store: Store = deviceStore(), now = Date.now()): Seen {
  try {
    const x = JSON.parse(store.getItem(SEEN_KEY) || 'null') as Partial<Seen> | null;
    if (x && typeof x.since === 'number') return { since: x.since, notes: x.notes && typeof x.notes === 'object' ? x.notes : {} };
  } catch {
    /* unlesbar */
  }
  // Erster Start: was vorher da war, gilt als gelesen
  const s = { since: now, notes: {} };
  try {
    store.setItem(SEEN_KEY, JSON.stringify(s));
  } catch {
    /* gesperrt */
  }
  return s;
}

/** Aufgabe gelesen (Kartenfenster geöffnet bzw. geschlossen). */
export function markSeen(noteId: string, store: Store = deviceStore(), now = Date.now()): void {
  const s = readSeen(store, now);
  s.notes[noteId] = now;
  try {
    store.setItem(SEEN_KEY, JSON.stringify(s));
    (globalThis as { dispatchEvent?: (e: Event) => boolean }).dispatchEvent?.(new Event(SEEN_EVENT));
  } catch {
    /* gesperrt oder ohne Fenster */
  }
}

/** Neue Kommentare: von anderen (nicht vom eigenen Profilnamen), nach dem letzten Lesen; älteste zuerst. */
export function unseenComments(n: Pick<Note, 'id' | 'trail'>, seen: Seen, me?: string): NoteEvent[] {
  const after = seen.notes[n.id] ?? seen.since;
  return commentsOf(n).filter((c) => c.at > after && (!me || (c.by ?? '') !== me));
}

/** Text für das Laufband: „Maik: Bitte prüfen · Claude: erledigt“ (Zeilenumbrüche zu Leerzeichen). */
export function tickerText(cs: NoteEvent[], me = 'Ich'): string {
  return cs.map((c) => `${c.by || me}: ${(c.text ?? '').replace(/\s+/g, ' ').trim()}`).join('  ·  ');
}

/** Neue Kommentare, in denen ich erwähnt bin (meine Person oder mein Profilname) – nur die laufen in der Zeile durch. */
export function newsForMe(ws: Workspace, n: Pick<Note, 'id' | 'trail'>, seen: Seen): NoteEvent[] {
  const me = meId(ws);
  const name = (ws.profile?.name ?? '').trim().toLowerCase();
  return unseenComments(n, seen, ws.profile?.name || undefined).filter((c) =>
    mentionsIn(ws, c.text ?? '').some((p) => p.id === me || p.me || (!!name && p.name.trim().toLowerCase() === name)),
  );
}
