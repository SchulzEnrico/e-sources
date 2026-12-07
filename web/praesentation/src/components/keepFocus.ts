/**
 * V274 (F-267, allgemeine Regel „Fokus geht nie verloren“): Sperrt sich ein Knopf nach dem Klick selbst (Speichern,
 * Verwerfen) oder verschwindet er (Rückgängig in einer Meldung), fiele der Fokus auf die ganze Seite – Tastatur-
 * und Vorlese-Nutzer stünden dann am Anfang. Nach dem nächsten Zeichnen bekommt deshalb das erste vorhandene,
 * nicht gesperrte Ziel aus `targets` den Fokus – nur wenn der Fokus wirklich verloren ging.
 */
import { cardSel, guardTiers, undoOrder } from '../workspace/focusPlan';
export { cardSel };

export function keepFocus(root: HTMLElement | null | undefined, ...targets: string[]): void {
  window.setTimeout(() => {
    if (!root?.isConnected) return;
    const a = document.activeElement as HTMLElement | null;
    const lost = !a || a === document.body || (a as HTMLButtonElement).disabled === true || !a.isConnected;
    if (!lost) return;
    // V296 (Regel „Fokus nur auf Sichtbares“): ein verstecktes Ziel (z. B. in zugeklappten „Details“) nimmt keinen
    // Fokus an – dann das nächste Ziel der Liste
    for (const sel of targets) {
      const el = [...root.querySelectorAll<HTMLElement>(sel)].find((x) => !(x as HTMLButtonElement).disabled && x.getClientRects().length > 0);
      if (el) return el.focus({ preventScroll: true });
    }
  }, 0);
}

/**
 * V286 (allgemeine Regel „Ein Fenster öffnet immer oben“): Ein Fenster (Kartenfenster, Dialog) bekommt beim Öffnen
 * den Fokus auf sein erstes Ziel (z. B. das X oben links). Setzt ein Inhalt darin vorher selbst den Fokus (eine leere
 * Notiz in ihre Schreibfläche), rollt das Fenster dorthin – Kopf und X lägen dann außer Sicht, obwohl der Fokus dort
 * steht. Deshalb: Fokus ohne Rollen setzen und das Fenster samt allen gerollten Ebenen darin wieder nach oben holen –
 * sofort und nach dem nächsten Zeichnen (spätere Fokus-Sprünge der Inhalte).
 */
export function openAtTop(box: HTMLElement | null | undefined, sel: string): void {
  if (!box) return;
  const top = () => {
    if (!box.isConnected) return;
    box.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
    box.scrollTop = 0;
    box.querySelectorAll<HTMLElement>('*').forEach((el) => {
      if (el.scrollTop > 0 && !el.matches('[contenteditable="true"], textarea')) el.scrollTop = 0;
    });
  };
  top();
  window.requestAnimationFrame(top);
}

/** V275: Ziel ist brauchbar – auf der Seite, nicht gesperrt, sichtbar. */
export const usable = (el: Element | null | undefined): el is HTMLElement =>
  !!el && el.isConnected && !(el as HTMLButtonElement).disabled && (el as HTMLElement).getClientRects().length > 0;


/** V275: Treffer von `from` aus nach außen gesucht – der nächstgelegene gewinnt (dieselbe Notiz kann in mehreren Sheets stehen). */
export function nearest(from: Element | null | undefined, sel: string): HTMLElement | null {
  for (let r: Element | null | undefined = from; r; r = r.parentElement) {
    const hit = [...r.querySelectorAll(sel)].find(usable);
    if (hit) return hit as HTMLElement;
  }
  return null;
}

/**
 * V275 (F-267, allgemeine Regel „Fokus geht nie verloren“ für jede Meldung am Ort): „Rückgängig“ verschwindet nach
 * dem Klick. Der Fokus geht dann der Reihe nach an das in `plan` genannte Ziel (meist die Karte, um die es ging),
 * an das Element, das beim Melden den Fokus hatte, an die nächste Karte und zuletzt an das erste bedienbare
 * Element am Ort der Meldung – nur wenn der Fokus wirklich verloren ging.
 */
export function focusAfterUndo(home: Element | null | undefined, plan: { focus?: string; back?: Element | null }): void {
  window.setTimeout(() => {
    const a = document.activeElement as HTMLElement | null;
    if (a && a !== document.body && a.isConnected && !(a as HTMLButtonElement).disabled) return;
    for (const step of undoOrder(plan)) {
      const el = step.kind === 'el' ? (usable(step.el) ? step.el : null) : nearest(home, step.sel);
      if (el) return el.focus({ preventScroll: false });
    }
  }, 0);
}


/**
 * V281 (F-267, allgemeine Regel „Nach dem Verwerfen ist Rückgängig erreichbar“, erweitert V274/V278): Verwirft man
 * etwas und verschwindet dabei der Ort, an dem man stand (neue Notiz verworfen, Notiz nach „Verwerfen“ geschlossen),
 * oder sperrt sich der Knopf, geht der Fokus auf „Rückgängig“ der Meldung am Ort – gesucht vom nächsten noch
 * vorhandenen Vorfahren von `from` nach außen, nie über das eigene Fenster bzw. Pad hinaus; geht das Fenster selbst zu
 * (Kartenfenster), bleibt es bei dessen Regel (Fokus zum Auslöser, V276). Läuft vor der Fokus-Wache.
 */
export function focusUndo(from: Element | null | undefined, sel = '.note__undo'): void {
  const chain: Element[] = [];
  for (let r = from ?? null; r; r = r.parentElement) chain.push(r);
  const home = from?.closest(BOUNDARY); // ging das ganze Fenster zu (Kartenfenster), gilt dessen eigene Regel (V276)
  window.setTimeout(() => window.setTimeout(() => {
    const start = chain.find((r) => r.isConnected);
    if (!start || !home?.isConnected) return;
    const stop = start.closest(BOUNDARY);
    for (let r: Element | null = start; r; r = r.parentElement) {
      const hit = [...r.querySelectorAll(sel)].find(usable);
      if (hit) return (hit as HTMLElement).focus({ preventScroll: true });
      if (r === stop) break;
    }
  }, 0), 0);
}

/** V275: Grenze der Suche – über ein Fenster, Pad oder die Arbeitsfläche hinaus springt der Fokus nie. */
const BOUNDARY = '[role="dialog"], [role="alertdialog"], .pad, .cardwin, main, body';

let guarded = false;
/**
 * V275 (F-267, allgemeine Regel „Fokus geht nie verloren“ – überall, ohne jede Stelle einzeln): Hatte das angeklickte
 * Element den Fokus und ist es danach gesperrt oder fort, fällt der Fokus nicht auf die Seite, sondern auf das
 * nächstgelegene passende Ziel innerhalb desselben Fensters bzw. Pads (`guardTiers`). Eigene Ziele einzelner Stellen
 * (`keepFocus`, `focusAfterUndo`) laufen vorher und gewinnen; mit der Maus in Safari (Knöpfe nehmen dort keinen Fokus)
 * greift die Wache nicht.
 */
export function installFocusGuard(): void {
  if (guarded || typeof window === 'undefined') return;
  guarded = true;
  let had: { el: Element; chain: Element[] } | null = null;
  document.addEventListener(
    'click',
    (e) => {
      const t = e.target as Element | null;
      const a = document.activeElement;
      if (!t || !a || a === document.body || !(a === t || a.contains(t))) return void (had = null);
      const chain: Element[] = [];
      for (let r = a.parentElement; r; r = r.parentElement) chain.push(r);
      had = { el: a, chain };
    },
    true,
  );
  window.addEventListener('click', () => {
    const h = had;
    had = null;
    if (!h) return;
    window.setTimeout(() => window.setTimeout(() => {
      const a = document.activeElement as HTMLElement | null;
      if (a && a !== document.body && a.isConnected && !(a as HTMLButtonElement).disabled) return;
      const removed = !h.el.isConnected;
      const from = removed ? h.chain.find((r) => r.isConnected) : h.el.parentElement;
      if (!from) return;
      const stop = from.closest(BOUNDARY);
      for (const sel of guardTiers(removed)) {
        for (let r: Element | null = from; r; r = r.parentElement) {
          const hit = [...r.querySelectorAll(sel)].find((x) => x !== h.el && usable(x));
          if (hit) return (hit as HTMLElement).focus({ preventScroll: true });
          if (r === stop) break;
        }
      }
    }, 0), 0);
  });
}
