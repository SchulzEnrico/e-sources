/**
 * V282 (F-267, allgemeine Regel „Ein Platzhalter ist ganz lesbar“): Such- und Filterfelder (`input[type=search]`) sind
 * mindestens so breit wie ihr Platzhalter – höchstens so breit wie der Platz (`min(100%, …)`). Vorher schnitt z. B. das
 * Filterfeld im Task Desk „Filtern: Aufgabe, Sheet, Proj…“ ab. Gemessen wird mit der Schrift des Felds; vergrößert wird
 * nur, wenn die eigene Mindestbreite nicht reicht (eigene Breiten bleiben). Neue Felder und geänderte Platzhalter
 * (Sprache) erfasst ein MutationObserver.
 */
let ctx: CanvasRenderingContext2D | null | undefined;

/** Benötigte Breite in px: Text + Innenabstand + Rahmen + Platz für das Löschen-Kreuz des Suchfelds. */
export const phNeed = (text: number, padding: number, border: number, cancel = 18): number => Math.ceil(text + padding + border + cancel);

function fit(el: Element): void {
  if (!(el instanceof HTMLInputElement) || el.type !== 'search') return;
  const ph = el.getAttribute('placeholder') ?? '';
  if (el.dataset.phFit) {
    el.style.removeProperty('min-width');
    delete el.dataset.phFit;
  }
  if (!ph || !el.isConnected) return;
  if (ctx === undefined) ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return;
  const cs = getComputedStyle(el);
  ctx.font = cs.font || `${cs.fontSize} ${cs.fontFamily}`;
  const px = (v: string) => parseFloat(v) || 0;
  const need = phNeed(ctx.measureText(ph).width, px(cs.paddingLeft) + px(cs.paddingRight), px(cs.borderLeftWidth) + px(cs.borderRightWidth));
  const own = cs.boxSizing === 'border-box' ? px(cs.minWidth) : px(cs.minWidth) + px(cs.paddingLeft) + px(cs.paddingRight);
  if (need <= own || need <= el.offsetWidth) return;
  el.style.minWidth = `min(100%, ${need}px)`;
  el.dataset.phFit = '1';
}

export function installPlaceholderFit(root: Document = document): void {
  if (typeof MutationObserver === 'undefined' || !root.body) return;
  const all = () => root.querySelectorAll('input[type="search"]').forEach(fit);
  all();
  // Schriften laden später – danach noch einmal messen
  root.fonts?.ready.then(all).catch(() => undefined);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') fit(m.target as Element);
      else
        m.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          fit(n);
          n.querySelectorAll('input[type="search"]').forEach(fit);
        });
    }
  }).observe(root.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['placeholder', 'type'] });
}
