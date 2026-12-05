/**
 * V274 (F-267, allgemeine Regel „Fokus geht nie verloren“): Sperrt sich ein Knopf nach dem Klick selbst (Speichern,
 * Verwerfen) oder verschwindet er (Rückgängig in einer Meldung), fiele der Fokus auf die ganze Seite – Tastatur-
 * und Vorlese-Nutzer stünden dann am Anfang. Nach dem nächsten Zeichnen bekommt deshalb das erste vorhandene,
 * nicht gesperrte Ziel aus `targets` den Fokus – nur wenn der Fokus wirklich verloren ging.
 */
export function keepFocus(root: HTMLElement | null | undefined, ...targets: string[]): void {
  window.setTimeout(() => {
    if (!root?.isConnected) return;
    const a = document.activeElement as HTMLElement | null;
    const lost = !a || a === document.body || (a as HTMLButtonElement).disabled === true || !a.isConnected;
    if (!lost) return;
    for (const sel of targets) {
      const el = root.querySelector<HTMLElement>(sel);
      if (el && !(el as HTMLButtonElement).disabled) return el.focus({ preventScroll: true });
    }
  }, 0);
}
