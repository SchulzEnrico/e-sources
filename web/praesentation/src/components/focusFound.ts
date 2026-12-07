/**
 * V182 (F-141, Sprung aus der Suche): Fokus auf den gefundenen Eintrag und ihn mittig in den sichtbaren Bereich holen.
 * Die Ansicht baut sich nach dem Sprung noch auf (Details, Spalten) – deshalb zwei Bildwechsel abwarten und dann
 * noch einmal ausrichten; sonst lag die Zeile im langen PSP unterhalb des Bildschirms (im Browser gemessen: 810 px bei 768 px).
 */
export function focusFound(get: () => HTMLElement | null | undefined): void {
  window.setTimeout(() => {
    const el = get();
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center' });
    requestAnimationFrame(() => requestAnimationFrame(() => get()?.scrollIntoView({ block: 'center' })));
  }, 0);
}
