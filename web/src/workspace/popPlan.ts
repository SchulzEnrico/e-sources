/** V282 (F-267, Regel „Eine Auswahl passt in ihren Behälter“): reine Rechnung zu `components/popFit.ts`. */
export const POP_MIN = 240;
const GAP = 6;

/** Neue Lage (Verschiebung nach links und Breite) aus Behälter und Auswahl – reine Rechnung. */
export function popPlan(box: { left: number; right: number }, pop: { left: number; width: number }, min = POP_MIN): { shift: number; max: number } | null {
  const room = box.right - GAP - pop.left;
  if (pop.width <= room) return null;
  if (room >= min) return { shift: 0, max: Math.floor(room) };
  const shift = Math.max(0, Math.min(pop.left - (box.left + GAP), min - room));
  return { shift: Math.floor(shift), max: Math.floor(room + shift) };
}
