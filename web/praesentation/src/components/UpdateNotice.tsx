/**
 * F-168: Ruhiger Hinweis „Neue Version verfügbar“. Kein Dialog, nimmt den Fokus nicht
 * weg; App sagt ihn höflich an (NF-03). Per Tab erreichbar, Esc oder „Später“ blendet ihn aus.
 * V165 (F-214 Rest): steht unter der Hilfe „?“ in der Kopfleiste (dort wohnt „Neu laden“); liegt die Hilfe unter
 * „weitere Elemente“, unter diesem Knopf; fehlt beides, wie bisher unten links.
 * V166: Steht gerade die Begrüßung oben rechts, rückt der Hinweis unter sie (`clearOf`) und wieder hoch,
 * sobald sie weg ist oder sich in der Größe ändert („Mehr …“).
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { barSpot, clearOf, placeBelow } from '../workspace/flash';
import { TERMS } from '../workspace/terms';
import { FIXED_TEXT } from '../workspace/terms';

interface Props {
  onReload: () => void;
  onLater: () => void;
}

const detail = TERMS.update.replace(/^[^=]*=\s*/, '');

export function UpdateNotice({ onReload, onLater }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    let greet: Element | null = null;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => place()) : null;
    const place = () => {
      const help = barSpot('.tb-gear');
      const w = ref.current?.offsetWidth ?? 340;
      const h = ref.current?.offsetHeight ?? 150;
      const at = placeBelow(help ? help.getBoundingClientRect() : null, w, innerWidth, innerHeight);
      const g = document.querySelector('.greeting');
      if (g !== greet) {
        if (greet) ro?.unobserve(greet);
        if (g) ro?.observe(g);
        greet = g;
      }
      setAt(at ? clearOf(at, w, h, g ? g.getBoundingClientRect() : null, innerHeight) : null);
    };
    place();
    // Begrüßung kommt und geht unabhängig vom Hinweis – auf ihr Erscheinen/Verschwinden achten
    const mo = new MutationObserver(() => document.querySelector('.greeting') !== greet && place());
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
      mo.disconnect();
      ro?.disconnect();
    };
  }, []);
  return (
    <section
      ref={ref}
      className={`update${at ? ' update--at' : ''}`}
      style={at ? { top: at.top, left: at.left } : undefined}
      aria-labelledby="update-title"
      aria-describedby="update-text"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onLater();
        }
      }}
    >
      <h2 id="update-title" className="update__title">
        {FIXED_TEXT.updateTitle}
      </h2>
      <p id="update-text" className="update__text">
        {detail.charAt(0).toUpperCase() + detail.slice(1)}.
      </p>
      <div className="update__actions">
        <button type="button" className="update__go" onClick={onReload} aria-label={FIXED_TEXT.reloadLabel}>
          {FIXED_TEXT.reload}
        </button>
        <button type="button" onClick={onLater} title={FIXED_TEXT.laterHint}>
          {FIXED_TEXT.later}
        </button>
      </div>
    </section>
  );
}
