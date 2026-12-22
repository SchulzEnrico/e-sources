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

/**
 * V277 (Prüfliste 24/25: neue Notiz zur Seite lag unsichtbar hinter dem Portal): Was hält eine aufgeklappte Leiste
 * (Overflow „»“) offen? Ein Menü oder eine Liste, die aus ihr geöffnet ist, oder ein Tour-Schritt – nie der eigene Knopf
 * „»“ (er trägt aria-expanded, solange die Leiste offen ist; vorher hielt er sie dadurch immer fest, Wegfahren und
 * Fokusverlust schlossen nichts, und das Fenster blieb über allen Pads angehoben).
 */
export const OVF_HOLD = ':not(.ovf__knob)[aria-expanded="true"], [data-menu-open], .is-tour-target';

/**
 * A460: Ist das Pad oder Portal einer offenen Leiste gewandert (versetzt, Vollbild, getauscht)? Die Leiste schwebt an der
 * Stelle, an der sie aufging – danach gehörte sie sichtbar zu etwas anderem. Kleine Rundungen zählen nicht.
 */
export function ovfMoved(a: { left: number; top: number; width: number }, b: { left: number; top: number; width: number }): boolean {
  return Math.abs(a.left - b.left) > 4 || Math.abs(a.top - b.top) > 4 || Math.abs(a.width - b.width) > 4;
}

/**
 * A462 (beim Online-Prüfen gefunden): Wohin der Fokus geht, wenn „»“ mit der Tastatur geöffnet wird – auf das erste Element,
 * das vorher verborgen war; dafür öffnet man die Leiste. Bisher war es „Pad schließen“ bzw. „Portal schließen“: Ein zweites
 * oder gehaltenes Enter schloss das Fenster. War nichts verborgen, das erste, das nicht schließt; Reiter-Listen wie bisher.
 */
export function ovfFirst<E>(all: readonly E[], was: ReadonlySet<E>, closes: (x: E) => boolean, drop = false): E | null {
  if (drop) return all[0] ?? null;
  return all.find((x) => !was.has(x) && !closes(x)) ?? all.find((x) => !closes(x)) ?? null;
}

/**
 * A463 (beim Online-Prüfen gefunden): Felder, denen die offene Leiste das Esc überlässt – nur solche, in die man schreibt
 * (Esc verwirft dort die Eingabe). Regler und Häkchen sind auch `input`, machen mit Esc aber nichts: Es lief weiter zum
 * Pad, und Esc auf „Deckkraft der Pads“ schloss das ganze Pad statt der Leiste.
 */
export const ESC_FIELD = 'textarea, input:not([type="range"], [type="checkbox"], [type="radio"], [type="color"], [type="button"])';

/** V277: Leiste schließen, wenn der Fokus außerhalb liegt, nichts sie hält und die Maus nicht darauf ist. */
export function ovfMayClose(s: { focusInside: boolean; held: boolean; hover: boolean }): boolean {
  return !s.focusInside && !s.held && !s.hover;
}
