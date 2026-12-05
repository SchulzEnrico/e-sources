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

/**
 * V274 (F-267): Wann nimmt eine Ebene, die auch ohne Fokus offen sein kann (knappe Leiste per Maus, Hinweis der
 * Sprach-Eingabe), das Esc? Liegt der Fokus in ihr, ist sie die innerste Ebene und nimmt es vor allen anderen
 * (Einfang-Phase). Liegt der Fokus woanders, ist sie die äußerste: Sie nimmt das Esc erst, wenn es bis ganz oben
 * kommt (normale Phase) und niemand es schon genommen hat – eine Notiz, ein Fenster, eine Auswahl gehen vor.
 */
export function escForLoose(s: { key: string; phase: 'capture' | 'bubble'; focusInside: boolean; defaultPrevented: boolean }): boolean {
  if (s.key !== 'Escape') return false;
  return s.phase === 'capture' ? s.focusInside : !s.focusInside && !s.defaultPrevented;
}
