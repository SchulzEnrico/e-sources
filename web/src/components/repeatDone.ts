import type { Dispatch } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as Rp from '../workspace/repeat';
import { DUE_TEXT } from '../workspace/terms';

/** A526 (F-271): „täglich“ bzw. „täglich bis 31.01.2027“ – überall dasselbe Wort. */
export const repeatWord = (n: Pick<Note, 'repeat' | 'repeatEnd'>): string =>
  !n.repeat ? '' : `${DUE_TEXT.repeats[n.repeat]}${n.repeatEnd ? ` ${DUE_TEXT.repeatTill(`${day(n.repeatEnd)}${n.repeatEnd.slice(0, 4)}`)}` : ''}`;

const day = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;

/**
 * V287 (F-271): Erledigen einer wiederkehrenden Aufgabe – Meldung „… erledigt – wieder fällig 12.12.“ und ein
 * „Rückgängig“, das Termin, Beginn, Erinnerung und Text zurückholt (nicht noch einmal abhakt). null = keine Wiederholung oder letzter Termin.
 */
export function repeatDone(ws: Workspace, n: Note, title: string, dispatch: Dispatch<Action>, by?: string): { text: string; undo: () => void } | null {
  // mit Regel „Abnahme nötig“ geht es erst nach „in Prüfung“ – die Wiederholung kommt dann beim Bestätigen
  if (!Rp.goesOn(n, No.dayOf()) || No.isFinished(n.state) || n.state === 'review' || No.needsReview(ws, n.id)) return null;
  const next = Rp.nextDue(n.due!, n.repeat!, No.dayOf());
  const old = { due: n.due, notBefore: n.notBefore, remind: n.remind, text: n.text };
  return { text: DUE_TEXT.repeatMsg(title, day(next)), undo: () => dispatch({ type: 'noteEdit', id: n.id, patch: old, by }) };
}
