import { useCallback, useRef } from 'react';

/**
 * A401 (Enrico 19.12. 19:03 „Beim Überblick sollen dort keine Lücken zwischen den Containern sein“): Mauerwerk – Zeilen von 2 px, jede Karte
 * spannt so viele, wie sie hoch ist. Reihenfolge im Quelltext (und damit Tab-Folge und Vorlesen) bleibt links → rechts. Eine Spalte: normal.
 * A438: eigener Baustein, auch für „Beim Arzttermin zeigen“ – dort blieb neben einer kurzen Karte eine halbe Seite leer.
 */
export function useMason(): (el: HTMLDivElement | null) => void {
  const obs = useRef<ResizeObserver | null>(null); const mo = useRef<MutationObserver | null>(null);
  return useCallback((el: HTMLDivElement | null) => {
    obs.current?.disconnect(); mo.current?.disconnect(); if (!el || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      const cols = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
      for (const c of Array.from(el.children) as HTMLElement[]) c.style.gridRowEnd = cols > 1 ? `span ${Math.ceil((c.getBoundingClientRect().height + 18) / 2)}` : '';
      el.classList.toggle('is-mason', cols > 1);
    };
    const ro = new ResizeObserver(() => requestAnimationFrame(fit)); obs.current = ro; ro.observe(el);
    const watch = () => { for (const c of Array.from(el.children)) ro.observe(c); };
    const m = new MutationObserver(() => { watch(); requestAnimationFrame(fit); }); mo.current = m; m.observe(el, { childList: true }); watch(); fit();
  }, []);
}
