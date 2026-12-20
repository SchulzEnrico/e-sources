/**
 * A428 (beim Prüfen gefunden: nach „Ja, Medikamente einrichten“ lag der Fokus auf `body`, Lehre 287/294):
 * Wer mit einem Knopf eine Ansicht austauscht (Einwilligung → Bereich), setzt den Fokus nach dem nächsten Bild
 * auf ein Ziel, das es nur in der neuen Ansicht gibt. Ein Ziel, das sonst keinen Fokus nimmt (Überschrift), bekommt
 * `tabIndex = -1`. Findet sich kein Ziel, bleibt der Fokus, wo er ist – nur wenn er auf `body` gefallen ist, geht er
 * auf die Überschrift des offenen Fensters.
 */
export function focusSoon(sel: string): void {
  let tries = 0;
  const go = (): void => {
    const t = document.querySelector<HTMLElement>(sel);
    if (t) {
      if (!t.hasAttribute('tabindex') && t.tabIndex < 0) t.tabIndex = -1;
      t.focus();
      return;
    }
    if (++tries < 6) { requestAnimationFrame(go); return; }
    if (document.activeElement && document.activeElement !== document.body) return;
    const h = document.querySelector<HTMLElement>('dialog[open] h2');
    if (h) { h.tabIndex = -1; h.focus(); }
  };
  requestAnimationFrame(go);
}
