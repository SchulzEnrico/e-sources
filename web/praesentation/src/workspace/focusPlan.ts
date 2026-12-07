/**
 * V275 (F-267, „Fokus geht nie verloren“): reine Regeln, wohin der Fokus nach „Rückgängig“ bzw. nach einem
 * sich sperrenden oder verschwindenden Knopf geht. Ausführung im Browser: components/keepFocus.ts.
 */
/** V275: Karte bzw. Zeile einer Notiz in Kanban, Eisenhower und To-do (data-card / data-row). */
export const cardSel = (id: string) => `[data-card="${id}"], [data-row="${id}"]`;

export type UndoStep = { kind: 'sel'; sel: string } | { kind: 'el'; el: Element };
export const UNDO_FALLBACK = ['[data-card], [data-row]', 'button:not([disabled]), [href], input:not([disabled]), textarea, [tabindex="0"]'];

/** V275: Reihenfolge der Ziele nach „Rückgängig“ (rein, für Tests). */
export function undoOrder(plan: { focus?: string; back?: Element | null }): UndoStep[] {
  return [
    ...(plan.focus ? [{ kind: 'sel' as const, sel: plan.focus }] : []),
    ...(plan.back ? [{ kind: 'el' as const, el: plan.back }] : []),
    ...UNDO_FALLBACK.map((sel) => ({ kind: 'sel' as const, sel })),
  ];
}

const TEXT_FIELD = 'textarea:not([disabled]), input:not([disabled]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="range"]), [contenteditable="true"]';
const ANY_FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"], [contenteditable="true"]';

/**
 * V275: Reihenfolge der Ziele für die Fokus-Wache (rein, für Tests). Sperrt sich der Knopf am Ort (Speichern,
 * Hinzufügen …), geht es mit dem Schreiben weiter – Textfeld zuerst. Verschwindet er mit seinem Eintrag (Löschen,
 * Rückgängig …), ist die nächste Karte bzw. Zeile das natürliche Ziel.
 */
export function guardTiers(removed: boolean): string[] {
  const cards = '[data-card], [data-row]';
  return removed ? [cards, TEXT_FIELD, ANY_FOCUSABLE] : [TEXT_FIELD, cards, ANY_FOCUSABLE];
}
