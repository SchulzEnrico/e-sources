/**
 * V219 (Enrico 30.11.2026, 27"- und 49"-Monitor): Inhaltsbreite von Task Desk, Projekt-Ansicht und Pads.
 * Bis V218 fest 1600 px (Pads 1800 px) – auf 5120 px blieben 3500 px leer.
 * Gilt je Gerät (wie das Rad „Größe“ der Blätter), nicht je Desk: die Breite hängt am Bildschirm, nicht am Inhalt.
 * „Automatisch“ lässt bis 2560 px alles wie bisher und wächst darüber mit dem Fenster (62,5 %).
 */
export type ContentWidth = 'auto' | 'read' | 'full';

export const CONTENT_WIDTHS: readonly ContentWidth[] = ['auto', 'read', 'full'];
export const CONTENT_WIDTH_DEFAULT: ContentWidth = 'auto';
export const CONTENT_WIDTH_KEY = 'esource.contentWidth.v1';

/** Lesebreite in px: Desks und Projekt-Ansicht, Pads etwas breiter (wie bisher). */
export const READ_PX = 1600;
export const READ_PAD_PX = 1800;
/** Anteil der Fensterbreite bei „Automatisch“ – 2560 × 0,625 = 1600, also bis 27" unverändert. */
export const AUTO_SHARE = 0.625;
/**
 * V220 (F-251): Lesespalte für fließenden Text (Notiz, To-do-Liste) in em – wächst mit der Schriftgröße mit.
 * Vorher hatte eine Notiz im Pad keine Grenze: auf 49" liefen Zeilen über 1670 px (rund 250 Zeichen).
 * Boards (Kanban, Matrix), Gantt und Blätter bleiben bei --content-max/--pad-max.
 */
export const NOTE_AUTO_EM = 70;
export const NOTE_READ_EM = 56;
/**
 * V220 (F-251): Tabellen (Projektliste, PSP, Register …) strecken sich höchstens auf diese Breite –
 * auf 49" lagen sonst rund 1000 px zwischen Vorgangsname und Zahlen. Braucht der Inhalt mehr, wird die Tabelle trotzdem breiter.
 */
export const TABLE_PX = 1600;

export function parseContentWidth(v: unknown): ContentWidth {
  return typeof v === 'string' && (CONTENT_WIDTHS as readonly string[]).includes(v) ? (v as ContentWidth) : CONTENT_WIDTH_DEFAULT;
}

/** Größte Inhaltsbreite in px für eine Fensterbreite (Infinity = ganze Breite). */
export function contentMax(w: ContentWidth, viewport: number, pad = false): number {
  const read = pad ? READ_PAD_PX : READ_PX;
  if (w === 'full') return Infinity;
  if (w === 'read') return read;
  return Math.max(read, Math.round(viewport * AUTO_SHARE));
}

/** CSS-Werte für die Variablen `--content-max`, `--pad-max`, `--note-max` und `--table-max` (am Wurzelelement). */
export function contentVars(w: ContentWidth): { content: string; pad: string; note: string; table: string } {
  if (w === 'full') return { content: 'none', pad: 'none', note: 'none', table: 'none' };
  if (w === 'read') return { content: `${READ_PX}px`, pad: `${READ_PAD_PX}px`, note: `${NOTE_READ_EM}em`, table: `${TABLE_PX}px` };
  const vw = `${AUTO_SHARE * 100}vw`;
  return { content: `max(${READ_PX}px, ${vw})`, pad: `max(${READ_PAD_PX}px, ${vw})`, note: `${NOTE_AUTO_EM}em`, table: `${TABLE_PX}px` };
}
