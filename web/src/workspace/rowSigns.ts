/**
 * V303 (Wunsch Enrico 06.12. 09:40): In jeder Aufgabenzeile muss zu sehen sein, dass es Kommentare und Erwähnungen
 * gibt, ob die Aufgabe auf etwas wartet (und worauf) und ob ein ungespeicherter Entwurf darin steckt.
 * Reine Ableitung aus Notiz und Arbeitsstand – die Darstellung macht `Signs` (components/SheetViews.tsx) und alle
 * Listen, die dieselben Zeichen zeigen.
 */
import type { Note, Workspace } from './types';
import * as Cm from './comments';
import * as No from './notes';
import { hasDraftFor, commentDraftKey, type Drafts } from './drafts';
import { ROW_SIGN_TEXT as T } from './terms';

export interface RowSigns {
  /** Anzahl Kommentare. */
  comments: number;
  /** Namen der in Kommentaren erwähnten Personen (ohne Doppelte, in Reihenfolge). */
  mentions: string[];
  /** Worauf die Aufgabe wartet – Text mit Grund, oder undefined. */
  waits?: string;
  /** Ungespeicherter Entwurf (z. B. Kommentar) liegt im Gerätespeicher. */
  draft: boolean;
}

export function rowSigns(ws: Workspace, n: Note, drafts: Drafts = {}, today?: string): RowSigns {
  const cs = Cm.commentsOf(n);
  const seen = new Map<string, string>();
  for (const c of cs) for (const p of Cm.mentionsIn(ws, c.text ?? '')) seen.set(p.id, p.name);
  const st = No.stateOf(ws, n, today);
  let waits: string | undefined;
  if (st.state === 'waiting') {
    if (st.cause === 'after') {
      const names = (st.blockers ?? []).map((id) => No.noteById(ws, id)?.title || T.untitled);
      waits = T.waitAfter(names);
    } else if (st.cause === 'notBefore' || st.cause === 'date') waits = T.waitFrom(st.from ?? '');
    else waits = st.reason ? T.waitReason(st.reason) : T.wait;
  }
  return { comments: cs.length, mentions: [...seen.values()], ...(waits ? { waits } : {}), draft: hasDraftFor(commentDraftKey(n.id), drafts) };
}

/** Kurztext für Erwähnungen in der Zeile: „@Claude“, „@Claude, @Maik“, „@Claude +2“. */
export function mentionShort(names: string[]): string {
  if (!names.length) return '';
  const head = names.slice(0, 2).map((x) => '@' + x).join(', ');
  return names.length > 2 ? `${head} +${names.length - 2}` : head;
}
