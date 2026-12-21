/** A449: Zeiträume zum Drucken eines Trainingsplans – klein gehalten, weil die Seite „Training“ sie immer lädt (das PDF selbst: planPrint.ts) */
import { addDays, dayDate } from './data';
import { sessionsOf } from './training';
import type { Profile } from './data';

export type PrintSpan = 't' | 'w' | 'm' | 'j' | 'a';
export const PRINT_SPANS: { id: PrintSpan; name: string }[] = [{ id: 't', name: 'Tag' }, { id: 'w', name: 'Woche' }, { id: 'm', name: 'Monat' }, { id: 'j', name: 'Jahr' }, { id: 'a', name: 'Alles' }];
const LONG: Record<Exclude<PrintSpan, 'a'>, number> = { t: 1, w: 7, m: 30, j: 365 };
/** Alle Tage des Zeitraums, der letzte ist der gewählte Tag – wie im Überblick */
export function printDays(p: Pick<Profile, 'train'>, plan: string, span: PrintSpan, day: string): string[] {
  const first = span === 'a' ? sessionsOf(p, plan)[0]?.day ?? day : addDays(day, 1 - LONG[span]); const out: string[] = [];
  for (let d = first <= day ? first : day; d <= day; d = addDays(d, 1)) out.push(d); return out;
}
const long = (d: string, o: Intl.DateTimeFormatOptions = {}) => dayDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', ...o });
export const printSay = (span: PrintSpan, days: string[]): string => (days.length === 1 ? long(days[0]!, { weekday: 'long' }) : `${span === 'a' ? 'Alle Trainings, ' : ''}${long(days[0]!)} bis ${long(days.at(-1)!)}`);
