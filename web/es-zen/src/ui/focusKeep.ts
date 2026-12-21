/**
 * A433 (F-282, beim Prüfen von A432 gefunden, Lehre 299): Fokus-Netz für ganz ES-zen – der Fokus fällt nie auf `body`.
 * Verschwindet der Knopf mit dem Fokus (Nachfrage „Behalten“, Zurück, Profil gelöscht, Zeile weg …), geht der Fokus:
 *   1. auf den Knopf, der die Ansicht geöffnet hatte, wenn er an derselben Stelle wieder da ist („Behalten“ → „… löschen“),
 *   2. sonst auf die Überschrift der nächsten Umgebung, die es noch gibt – im offenen Fenster, sonst auf der Seite.
 * Genaue Ziele (`focusSoon`) gehen weiter vor: Das Netz wartet zwei Bilder und greift nur, wenn der Fokus dann wirklich verloren ist.
 * Klickt jemand bewusst ins Leere, greift es nicht.
 */
const label = (e: Element): string => (e.getAttribute('aria-label') ?? e.textContent ?? '').replace(/\s+/g, ' ').trim();
/** Der Fokus steht auf nichts */
export const lost = (): boolean => !document.activeElement || document.activeElement === document.body;
const chainOf = (e: Element): Element[] => { const l: Element[] = []; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) l.push(x); return l; };

interface Spot { el: HTMLElement; label: string; chain: Element[] }
const alive = (s: Spot): boolean => s.el.isConnected && !s.el.matches(':disabled');

/** Überschrift der nächsten Umgebung, die es noch gibt */
export function headOf(chain: Element[], root: Element): HTMLElement | null {
  for (const x of chain) {
    if (!x.isConnected || !(x === root || root.contains(x))) continue;
    const seen = (sel: string) => [...x.querySelectorAll<HTMLElement>(sel)].find((y) => y.getClientRects().length > 0);
    const h = seen('h2, h3, h4') ?? seen('h1'); // h1 ist nur der Name der App
    if (h) return h;
  }
  return root.querySelector<HTMLElement>('h2, h1');
}

export function watchFocus(): () => void {
  let last: Spot | null = null; // hier stand der Fokus zuletzt
  let page: Spot | null = null; // … und zuletzt außerhalb eines Fensters
  let opener: Spot | null = null; // Knopf, der mit seiner Ansicht verschwunden ist
  let keys = false; let due = false;
  const onIn = (e: FocusEvent): void => {
    const el = e.target; if (!(el instanceof HTMLElement) || el === document.body) return;
    if (last && !last.el.isConnected && last.el.matches('button, summary, a')) opener = last;
    last = { el, label: label(el), chain: chainOf(el) };
    if (!el.closest('dialog')) page = last;
  };
  // bewusst weggeklickt: der Knopf steht noch da – dann nichts nachholen
  const onOut = (): void => { const was = last; window.setTimeout(() => { if (was && last === was && lost() && alive(was)) last = null; }, 0); };
  const rescue = (): void => {
    due = false;
    if (!last || alive(last) || !lost()) return;
    const open = [...document.querySelectorAll<HTMLElement>('dialog[open]')].at(-1);
    const root = open ?? document.querySelector('.app') ?? document.body;
    const chain = [...last.chain, ...(open ? [] : page?.chain ?? [])];
    const near = opener?.chain.slice(0, 3).find((x) => x.isConnected); // nur dieselbe Stelle, nie die ganze Seite
    const back = near && root.contains(near) && !near.matches('main, .app') && chain.includes(near) ? [...near.querySelectorAll<HTMLElement>('button, summary, a[href]')].find((b) => label(b) === opener!.label && !b.matches(':disabled')) : undefined;
    // stand der Fokus auf der Seite und ist ihr Auslöser noch da, dorthin
    const from = !open && page && page !== last && alive(page) ? page.el : undefined;
    const to = back ?? from ?? headOf(chain, root);
    opener = null; last = null;
    if (!to) return;
    if (!to.hasAttribute('tabindex') && to.tabIndex < 0) to.tabIndex = -1;
    to.focus({ preventScroll: true });
    if (keys) to.scrollIntoView({ block: 'nearest' }); // beim Tippen mit dem Finger springt die Seite nicht
  };
  const look = new MutationObserver(() => {
    if (due || !last || alive(last)) return;
    due = true; requestAnimationFrame(() => requestAnimationFrame(rescue));
  });
  const onKey = (): void => { keys = true; }; const onDown = (): void => { keys = false; };
  document.addEventListener('focusin', onIn); document.addEventListener('focusout', onOut);
  document.addEventListener('keydown', onKey, true); document.addEventListener('pointerdown', onDown, true);
  look.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
  return () => {
    look.disconnect();
    document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut);
    document.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onDown, true);
  };
}
