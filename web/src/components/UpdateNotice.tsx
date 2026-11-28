/**
 * F-168: Ruhiger Hinweis „Neue Version verfügbar“. Kein Dialog, nimmt den Fokus nicht
 * weg; App sagt ihn höflich an (NF-03). Per Tab erreichbar, Esc oder „Später“ blendet ihn aus.
 * V165 (F-214 Rest): steht unter der Hilfe „?“ in der Kopfleiste (dort wohnt „Neu laden“); liegt die Hilfe unter
 * „weitere Elemente“, unter diesem Knopf; fehlt beides, wie bisher unten links.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { barSpot, placeBelow } from '../workspace/flash';
import { TERMS } from '../workspace/terms';

interface Props {
  onReload: () => void;
  onLater: () => void;
}

const detail = TERMS.update.replace(/^[^=]*=\s*/, '');

export function UpdateNotice({ onReload, onLater }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const help = barSpot('.tb-help');
      const w = ref.current?.offsetWidth ?? 340;
      setAt(placeBelow(help ? help.getBoundingClientRect() : null, w, innerWidth, innerHeight));
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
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
        Neue Version verfügbar
      </h2>
      <p id="update-text" className="update__text">
        {detail.charAt(0).toUpperCase() + detail.slice(1)}.
      </p>
      <div className="update__actions">
        <button type="button" className="update__go" onClick={onReload} aria-label="E-Sources neu laden">
          Neu laden
        </button>
        <button type="button" onClick={onLater} title="Hinweis ausblenden (Esc); erscheint wieder bei einer noch neueren Version">
          Später
        </button>
      </div>
    </section>
  );
}
