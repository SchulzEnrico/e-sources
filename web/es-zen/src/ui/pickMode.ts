/** A366: „Etwas antippen, ohne es auszulösen“ – gemeinsam für „Stelle zeigen“ im Feedback und „Erklären durch Antippen“. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const SCROLL = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
const TURNS = '[role="slider"], [role="spinbutton"], input, textarea, select, summary';
export function usePickMode(on: boolean, props: { /** Teile, die weiter normal gehen */ own: string; show: (t: EventTarget | null) => void; pick: (t: EventTarget | null) => void; cancel: () => void }) {
  const cb = useRef(props);
  cb.current = props;
  useEffect(() => {
    if (!on) return;
    const own = (e: Event) => e.target instanceof Element && !!e.target.closest(cb.current.own);
    const block = (e: Event) => { if (own(e)) return; e.preventDefault(); e.stopImmediatePropagation(); };
    const show = (e: Event) => { if (!own(e) && e instanceof PointerEvent) e.stopImmediatePropagation(); cb.current.show(own(e) ? null : e.target); };
    const click = (e: Event) => { if (own(e)) return; block(e); cb.current.pick(e.target); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cb.current.cancel(); return; }
      if (own(e)) return;
      if (e.key === 'Enter' || e.key === ' ') { block(e); cb.current.pick(document.activeElement); return; }
      e.stopImmediatePropagation(); // kein Kürzel der App, kein Drehen am Rad, kein Tippen ins Feld
      if (e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!SCROLL.has(e.key) || (e.target instanceof Element && e.target.closest(TURNS))) e.preventDefault();
    };
    const wheel = (e: Event) => { if (e.target instanceof Element && e.target.closest('.dial__band, .wheel__band')) e.stopImmediatePropagation(); };
    const evs: [string, (e: never) => void][] = [['pointerdown', block], ['mousedown', block], ['pointerup', block], ['mouseup', block], ['dblclick', block], ['contextmenu', block], ['dragstart', block], ['cancel', block], ['paste', block], ['click', click], ['pointermove', show], ['focusin', show], ['keydown', key]];
    for (const [n, f] of evs) window.addEventListener(n, f as EventListener, true);
    window.addEventListener('wheel', wheel, { capture: true, passive: true });
    document.documentElement.toggleAttribute('data-picking', true); // Räder stehen still, jede Stelle ist antippbar (zen.css)
    return () => {
      for (const [n, f] of evs) window.removeEventListener(n, f as EventListener, true);
      window.removeEventListener('wheel', wheel, true);
      document.documentElement.removeAttribute('data-picking');
    };
  }, [on]);
}
/** Oberstes offenes Fenster – nur dort sind eigene Teile über einem `dialog` sichtbar und bedienbar */
export const topLayer = (): Element => [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
/** Erst nach dem Einhängen nachsehen: Beim ersten Zeichnen steht das eben geschlossene Fenster noch da, und der Streifen hinge an ihm (Befund A366) */
export function useTopLayer(): Element | null {
  const [host, set] = useState<Element | null>(null);
  useLayoutEffect(() => set(topLayer()), []);
  return host;
}
