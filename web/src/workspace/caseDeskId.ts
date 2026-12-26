/**
 * A533 (F-290, Doc A531, P6): Jeder Case hat seinen eigenen Desk. Seine Kennung entsteht aus dem Case, deshalb braucht es kein weiteres
 * Feld am Arbeitsstand, und zweimal Aufrufen führt immer zum selben Desk. Eigene Datei ohne Importe, damit auch `pads.ts` sie nutzen kann.
 */
const PRE = 'case-';
export const caseDesk = (caseId: string): string => PRE + caseId;
export const isCaseDesk = (win: string | undefined): boolean => !!win?.startsWith(PRE);
/** Case zu diesem Desk; '' = kein Desk eines Case */
export const caseIdOf = (win: string | undefined): string => (win && isCaseDesk(win) ? win.slice(PRE.length) : '');
/** Ein Sheet liegt höchstens in einem Pad, gezählt je Bereich: alle freien Desks zusammen, jeder Case für sich (P6: der freie Desk bleibt, wie er ist) */
export const sheetRealm = (win: string | undefined): string => (isCaseDesk(win) ? win! : '');
