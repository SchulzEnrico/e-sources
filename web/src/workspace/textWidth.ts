/**
 * A445 (Enrico 21.12. „Keine Silbentrennung“): Breite von Text ohne Browser schätzen – für Tabellen des Projektberichts und
 * die Kästen der Grafiken. Zeichenbreiten (Anteil der Schriftgröße) nach Helvetica, mit etwas Luft für andere Systemschriften.
 */
const GLYPHS: readonly [string, number][] = [["ijl'|.,:;!Iítf/()[] ", 0.29], ['r-\u2060"„“', 0.35], ['cksvxyzJ', 0.52], ['ABEKPSVXYÄ&', 0.69], ['CDHNRUÜw', 0.75], ['GOQÖmM%', 0.86], ['W@—', 0.98]];
const GLYPH = new Map(GLYPHS.flatMap(([l, w]) => [...l].map((c) => [c, w] as const)));
/** Breite in Anteilen der Schriftgröße */
export const wordEm = (s: string, bold = false): number => [...s].reduce((a, c) => a + (GLYPH.get(c) ?? 0.58), 0) * (bold ? 1.11 : 1.05);
