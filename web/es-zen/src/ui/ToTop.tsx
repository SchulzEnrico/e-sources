import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';

/**
 * A445 (Enrico 21.12. 15:06 „Wir brauchen auch noch einen Pfeil Button ‚Nach Oben‘“): erscheint, sobald man mehr als eine Bildschirmhöhe
 * weiter unten ist. `inSheet` = im Fenster (rollt `.sheet__body`), sonst die Seite. Der Fokus geht mit nach oben auf den Titel.
 */
export function ToTop({ inSheet }: { inSheet?: boolean }) {
  const at = useRef<HTMLDivElement>(null); const [on, setOn] = useState(false);
  const box = (): HTMLElement | null => (inSheet ? (at.current?.parentElement?.querySelector<HTMLElement>('.sheet__body') ?? null) : (document.scrollingElement as HTMLElement | null));
  useEffect(() => {
    const e = box(); if (!e) return; const from: HTMLElement | Window = inSheet ? e : window;
    const look = () => setOn(e.scrollTop > Math.max(320, e.clientHeight)); look();
    from.addEventListener('scroll', look, { passive: true }); return () => from.removeEventListener('scroll', look);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; box()?.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    const h = (inSheet ? at.current?.closest('dialog') : document.querySelector('main'))?.querySelector<HTMLElement>(inSheet ? 'h2' : 'h1, h2'); if (h) { if (h.tabIndex < 0) h.tabIndex = -1; h.focus({ preventScroll: true }); }
  };
  return <div ref={at} className={inSheet ? 'totop totop--sheet' : 'totop'}>{on && <button type="button" className="round totop__do" aria-label="Nach oben" title="Nach oben" onClick={go}><Icon name="arrowLeft" size={20} /></button>}</div>;
}
