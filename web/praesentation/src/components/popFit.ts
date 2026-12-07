/**
 * V282 (F-267, allgemeine Regel „Eine Auswahl passt in ihren Behälter“): Aufklappende Auswahlen an Chips (`.srcpick` –
 * „+ Quelle“, „Zuständig“, „Projekt“) sind höchstens so breit wie der Bereich, der sie umschließt (Notiz, Pad,
 * Kartenfenster). Vorher war „+ Quelle“ 420 px breit in einer 364 px schmalen Notiz: der Inhalt rollte seitlich
 * („ustand“ statt „Zustand“), rechts waren die Portalnamen abgeschnitten. Reicht der Platz rechts nicht für `MIN`,
 * rückt die Auswahl nach links. Neue Auswahlen erfasst ein MutationObserver.
 */
import { popPlan } from '../workspace/popPlan';

export const POP_SEL = '.srcpick';
/**
 * Nächster Vorfahr, der seitlich abschneidet oder rollt (sonst das Fenster): Innenfläche ohne Rollbalken; `scroll` =
 * wie weit er schon seitlich gerollt ist (die Auswahl selbst kann das ausgelöst haben).
 */
function clipBox(el: HTMLElement): { left: number; right: number; scroll: number } {
  for (let b = el.parentElement; b && b !== document.body; b = b.parentElement) {
    if (getComputedStyle(b).overflowX === 'visible') continue;
    const r = b.getBoundingClientRect();
    const left = r.left + b.clientLeft;
    return { left, right: left + b.clientWidth, scroll: b.scrollLeft };
  }
  return { left: 0, right: document.documentElement.clientWidth, scroll: 0 };
}

export function fitPop(el: HTMLElement): void {
  el.style.removeProperty('max-width');
  el.style.removeProperty('translate');
  const r = el.getBoundingClientRect();
  const box = clipBox(el);
  // Lage wie ungerollt rechnen – passt die Auswahl danach hinein, rollt der Behälter von selbst zurück
  const plan = popPlan(box, { left: r.left + box.scroll, width: r.width });
  if (!plan) return;
  el.style.maxWidth = `${plan.max}px`;
  if (plan.shift) el.style.translate = `${-plan.shift}px 0`;
}

export function installPopFit(root: Document = document): void {
  if (typeof MutationObserver === 'undefined' || !root.body) return;
  new MutationObserver((list) => {
    for (const m of list)
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        const pops = n.matches(POP_SEL) ? [n] : [...n.querySelectorAll<HTMLElement>(POP_SEL)];
        pops.forEach((p) => requestAnimationFrame(() => fitPop(p)));
      });
  }).observe(root.body, { subtree: true, childList: true });
}
