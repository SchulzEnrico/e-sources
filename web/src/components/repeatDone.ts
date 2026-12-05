import type { Dispatch } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as Rp from '../workspace/repeat';
import { DUE_TEXT } from '../workspace/terms';

const day = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;

/**
 * V287 (F-271): Erledigen einer wiederkehrenden Aufgabe – Meldung „… erledigt – wieder fällig 12.12.“ und ein
 * „Rückgängig“, das Termin, Beginn, Erinnerung und Text zurückholt (nicht noch einmal abhakt). null = keine Wiederholung.
 */
export function repeatDone(ws: Workspace, n: Note, title: string, dispatch: Dispatch<Action>, by?: string): { text: string; undo: () => void } | null {
  // mit Regel „Abnahme nötig“ geht es erst nach „in Prüfung“ – die Wiederholung kommt dann beim Bestätigen
  if (!Rp.repeats(n) || No.isFinished(n.state) || n.state === 'review' || No.needsReview(ws, n.id)) return null;
  const next = Rp.nextDue(n.due!, n.repeat!, No.dayOf());
  const old = { due: n.due, notBefore: n.notBefore, remind: n.remind, text: n.text };
  return { text: DUE_TEXT.repeatMsg(title, day(next)), undo: () => dispatch({ type: 'noteEdit', id: n.id, patch: old, by }) };
}
