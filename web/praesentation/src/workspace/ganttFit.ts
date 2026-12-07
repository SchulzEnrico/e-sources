/**
 * V220 (F-251, Enrico: 27"- und 49"-Monitor): Maßstab „Ganzes Projekt“ im Gantt – wie „Zoom › Gesamtes Projekt“ in MS Project.
 * Die Zeitachse füllt die freie Breite neben der Tabelle; auf 5120 px blieben mit „Monate“ sonst rund 1700 px leer.
 * Beschriftung und Wochenend-Schattierung richten sich nach der entstehenden Tagesbreite (wie Tage, Wochen oder Monate).
 */
export type FitLook = 'day' | 'week' | 'month';

/** Grenzen der Tagesbreite in px: darunter wird es unleserlich, darüber bringt mehr Breite nichts. */
export const FIT_MIN = 1.2;
export const FIT_MAX = 40;
/** Ab dieser Tagesbreite sieht „Ganzes Projekt“ aus wie „Tage“ bzw. „Wochen“. */
export const FIT_DAY_FROM = 18;
export const FIT_WEEK_FROM = 5;
/** Tagesbreite, solange die freie Breite noch nicht gemessen ist (wie „Wochen“). */
export const FIT_FALLBACK = 7;

/** Tagesbreite in px, damit `span` Kalendertage in `avail` px passen. */
export function fitDayWidth(avail: number, span: number): number {
  if (!(avail > 0) || !(span > 0)) return FIT_FALLBACK;
  const w = avail / span;
  return Math.floor(Math.min(FIT_MAX, Math.max(FIT_MIN, w)) * 100) / 100;
}

/** Welche Beschriftung zur Tagesbreite passt. */
export function fitLook(dayW: number): FitLook {
  if (dayW >= FIT_DAY_FROM) return 'day';
  if (dayW >= FIT_WEEK_FROM) return 'week';
  return 'month';
}
