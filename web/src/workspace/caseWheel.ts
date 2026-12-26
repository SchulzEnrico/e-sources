/**
 * A534 (F-290, Doc A531, P16): Rasten des Scrollbuttons „Case“ in der Kopfleiste: zuerst der freie Desk, dann alle offenen Cases.
 *
 * Es kann mehrere freie Desks geben. Gemeint ist der, von dem du gekommen bist, sonst der Main Desk. Gemerkt wird er je Fenster.
 */
import { caseOfDesk } from './caseOpen';
import { isCaseDesk } from './caseDeskId';
import type { Case, Workspace } from './types';

/** Kennung der Raste „Freier Desk“: nie leer, der Main Desk hat als Desk die Kennung '' */
export const FREE_STOP = 'free';
const KEY = 'esource.freeDesk';

/** Freier Desk zu diesem Fenster: der gezeigte selbst, sonst der zuletzt gezeigte, wenn es ihn noch gibt, sonst der Main Desk */
export function freeDeskOf(ws: Workspace, here: string, last: string): string {
  if (!isCaseDesk(here)) return here;
  return !isCaseDesk(last) && ws.windows.some((w) => w.id === last) ? last : '';
}

export interface CaseStop { id: string; win: string; case?: Case; /** offener Desk eines gelöschten Case, sonst käme man nicht mehr davon weg */ lost?: true }
/** Alle Rasten; leer = kein Case offen, dann gibt es nichts umzuschalten. `hidden` = im Feierabend ausgeblendet, der gezeigte Desk bleibt immer */
export function caseStops(ws: Workspace, here: string, last: string, hidden?: (win: string) => boolean): CaseStop[] {
  const cases = ws.windows.flatMap((w): CaseStop[] => { const c = caseOfDesk(ws, w.id); if (!c && isCaseDesk(w.id)) return [{ id: w.id, win: w.id, lost: true }]; return c && (w.id === here || !hidden?.(w.id)) ? [{ id: w.id, win: w.id, case: c }] : []; });
  return cases.length ? [{ id: FREE_STOP, win: freeDeskOf(ws, here, last) }, ...cases] : [];
}
export const stopHere = (here: string): string => (isCaseDesk(here) ? here : FREE_STOP);

export function loadFreeDesk(): string { try { return sessionStorage.getItem(KEY) ?? ''; } catch { return ''; } }
export function saveFreeDesk(win: string): void { if (isCaseDesk(win)) return; try { sessionStorage.setItem(KEY, win); } catch { /* ohne Speicher: Main Desk */ } }

/** Der Desk-Wechsel baut die Oberfläche neu auf. Wer am Rad mit der Tastatur dreht, soll danach weiterdrehen können */
let turnedTo: { win: string; at: number } | null = null;
export const noteTurn = (win: string | null, now = Date.now()): void => { turnedTo = win === null ? null : { win, at: now }; };
export const turnedHere = (win: string, now = Date.now()): boolean => !!turnedTo && turnedTo.win === win && now - turnedTo.at < 3000;
