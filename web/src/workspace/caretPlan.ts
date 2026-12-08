/**
 * V344 (Enrico 08.12.2026 08:57/08:58, allgemeine Regel „Was ich schreibe, sehe ich“): „Was mir fehlt ist, dass das
 * Fenster des Textes in den Notizen beim Schreiben automatisch mit hoch läuft … Das soll überall so sein, wo geschrieben
 * werden kann.“ Der Browser rollt die Schreibmarke nur bis an den Rand des Scrollbereichs – eine klebende Leiste
 * (`position: sticky`, z. B. „Speichern · Verwerfen · Schließen“ unten in der Notiz) liegt dann über der Zeile, in der
 * man schreibt. Reine Rechnung zu `components/caretKeep.ts`.
 */
export type Band = { top: number; bottom: number };

/** Abstand der Schreibmarke zum sichtbaren Rand (etwa eine halbe Zeile). */
export const CARET_GAP = 12;

/**
 * Sichtbarer Streifen eines Scrollbereichs ohne die Leisten, die darüber kleben: Eine Leiste in der unteren Hälfte
 * kürzt den Streifen unten, eine in der oberen Hälfte oben. Leisten außerhalb des Bereichs zählen nicht.
 */
export function visibleBand(box: Band, overlays: Band[]): Band {
  let { top, bottom } = box;
  const mid2 = box.top + box.bottom;
  for (const o of overlays) {
    if (o.bottom <= box.top || o.top >= box.bottom || o.bottom <= o.top) continue;
    if (o.top + o.bottom >= mid2) bottom = Math.min(bottom, o.top);
    else top = Math.max(top, o.bottom);
  }
  return bottom > top ? { top, bottom } : box;
}

/**
 * Wie weit der Bereich rollen muss, damit die Schreibmarke mit Abstand im sichtbaren Streifen steht:
 * positiv = nach unten rollen (Text läuft hoch), negativ = nach oben, 0 = bleibt stehen.
 */
export function caretScroll(caret: Band, band: Band, gap = CARET_GAP): number {
  const room = band.bottom - band.top - (caret.bottom - caret.top);
  const g = Math.max(0, Math.min(gap, room / 2));
  if (caret.bottom + g > band.bottom) return Math.ceil(caret.bottom + g - band.bottom);
  if (caret.top - g < band.top) return Math.floor(caret.top - g - band.top);
  return 0;
}
