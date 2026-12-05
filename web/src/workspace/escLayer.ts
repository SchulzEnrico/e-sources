/**
 * V273 (F-267, allgemeine Regel): Esc schließt immer nur die innerste offene Ebene.
 *
 * Ein Behälter (Notiz, Fenster, Pad) schließt mit Esc nur, wenn kein Element darin das Esc schon selbst
 * genommen hat – eine offene Auswahl („+ Dokument …“), ein Menü, „Wann?“/„Wo?“, ein gewähltes Bild oder
 * eine Rückfrage. Innere Elemente melden das wie üblich mit `preventDefault()` bzw. `stopPropagation()`;
 * der Behälter hört deshalb in der normalen Phase (onKeyDown) und nicht in der Einfang-Phase
 * (onKeyDownCapture) – dort sähe er das Esc vor allen anderen und schlösse zu viel.
 */
export interface EscState {
  key: string;
  /** schon von einem inneren Element genommen */
  defaultPrevented: boolean;
  /** der Behälter kann gerade überhaupt schließen (z. B. Notiz im Bearbeiten) */
  canClose: boolean;
  /** eine eigene Rückfrage des Behälters ist offen – Esc gehört ihr */
  asking?: boolean;
}

export function escClosesLayer(s: EscState): boolean {
  return s.key === 'Escape' && s.canClose && !s.defaultPrevented && !s.asking;
}
