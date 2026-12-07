/**
 * V278 (F-267, allgemeine Regel „Ein Ablegen gehört dem innersten Ziel“): Ablege-Ziele liegen ineinander – die Zeile
 * „Dokumente“ in der Notiz, die Notiz im Pad, das Pad über dem Desk; Quellen-Zeile in einer Notiz im Portal-Fenster.
 * Nimmt ein inneres Ziel das Ablegen an (`preventDefault`), übergehen alle äußeren es. Vorher legte man ein Dokument in
 * „Dokumente“ ab, und das Pad öffnete es zusätzlich als eigenen Reiter über der Notiz (Prüfliste 20).
 */
export type DropLike = { defaultPrevented: boolean; nativeEvent?: { defaultPrevented: boolean } };

/** Hat ein inneres Ziel dieses Ziehen/Ablegen schon genommen? (React-Ereignis oder natives Ereignis) */
export const dropTaken = (e: DropLike): boolean => e.defaultPrevented || !!e.nativeEvent?.defaultPrevented;

/**
 * Soll ein Ziel ein Ziehen annehmen? Nur wenn es die Art trägt, die das Ziel kennt, und noch niemand innen es nahm.
 * `types` = `dataTransfer.types`.
 */
export const dropFor = (e: DropLike, types: readonly string[] | DOMStringList, kind: string): boolean =>
  !dropTaken(e) && [...(types as readonly string[])].includes(kind);
