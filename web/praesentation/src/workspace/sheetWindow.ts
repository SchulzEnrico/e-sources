/**
 * V315 (Übergabe V314 (c), Prüfpunkt 10 „ohne Einschränkung“): Excel-Tabellen jeder Größe im Dokument-Fenster.
 * Bisher zeigte es höchstens 1000 Zeilen und 100 Spalten. Jetzt gelten Excels eigene Grenzen; gezeichnet wird nur ein
 * Fenster um die sichtbare Stelle (virtuelles Rollen), darüber, darunter und links davon halten Platzhalter die
 * Rollbalken richtig. Verbundene Zellen, die über den Rand des Fensters reichen, werden am Rand abgeschnitten.
 * Rein und mit Test (`v315.test.ts`).
 */
import type { XSheet } from './xlsxRead';

/** Grenzen wie in Excel (seit 2007). */
export const SHEET_MAX_ROWS = 1_048_576;
export const SHEET_MAX_COLS = 16_384;
/** So viele Zeilen bzw. Spalten werden höchstens gezeichnet. */
export const WIN_ROWS = 120;
export const WIN_COLS = 60;
/** Vorlauf über bzw. links der sichtbaren Stelle. */
export const WIN_EDGE = 20;

/** Erste gezeichnete Zeile bzw. Spalte (ab 1) für eine Rollstelle `pos` (px) bei geschätzter Größe `size` (px). */
export function windowStart(pos: number, size: number, total: number, win: number, edge = WIN_EDGE): number {
  if (total <= win) return 1;
  const first = Math.floor(Math.max(0, pos) / Math.max(1, size)) + 1;
  return Math.max(1, Math.min(total - win + 1, first - edge));
}

/** Fenster so verschieben, dass `target` darin liegt (Tastatur, Sprung) – sonst unverändert. */
export function windowFollow(start: number, target: number, total: number, win: number): number {
  if (total <= win) return 1;
  if (target >= start && target <= start + win - 1) return start;
  return Math.max(1, Math.min(total - win + 1, target - Math.floor(win / 2)));
}

export interface Win {
  r0: number;
  r1: number;
  c0: number;
  c1: number;
}

/** Fenster aus Start und Gesamtzahl. */
export const winOf = (rStart: number, cStart: number, rows: number, cols: number): Win => ({
  r0: rStart,
  r1: Math.min(rows, rStart + WIN_ROWS - 1),
  c0: cStart,
  c1: Math.min(cols, cStart + WIN_COLS - 1),
});

/**
 * Wie `mergeAt`, aber im Fenster: Reicht ein Verbund über den Rand, ist die erste Zelle im Fenster sein Anker und die
 * Spannweite endet am Rand – so fehlt keine Zelle und keine ragt hinaus.
 */
export function mergeIn(s: Pick<XSheet, 'merges'>, r: number, c: number, w: Win): { hidden: boolean; rowSpan?: number; colSpan?: number } {
  for (const m of s.merges) {
    if (r < m.r0 || r > m.r1 || c < m.c0 || c > m.c1) continue;
    const ar = Math.max(m.r0, w.r0);
    const ac = Math.max(m.c0, w.c0);
    if (r === ar && c === ac) return { hidden: false, rowSpan: Math.min(m.r1, w.r1) - ar + 1, colSpan: Math.min(m.c1, w.c1) - ac + 1 };
    return { hidden: true };
  }
  return { hidden: false };
}

/** Bereich `from`…`to` als Liste (für das Zeichnen). */
export const span = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, i) => from + i));
