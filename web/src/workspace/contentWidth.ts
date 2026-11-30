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

/** CSS-Werte für die Variablen `--content-max` und `--pad-max` (am Wurzelelement). */
export function contentVars(w: ContentWidth): { content: string; pad: string } {
  if (w === 'full') return { content: 'none', pad: 'none' };
  if (w === 'read') return { content: `${READ_PX}px`, pad: `${READ_PAD_PX}px` };
  const vw = `${AUTO_SHARE * 100}vw`;
  return { content: `max(${READ_PX}px, ${vw})`, pad: `max(${READ_PAD_PX}px, ${vw})` };
}
