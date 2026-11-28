/**
 * V175 (F-157 B5 „Zeig es mir“): rahmt ein Teil auf dem echten Desk ein, wie die Tour (F-95). Die Meldung „Hier: …“
 * steht direkt am Rahmen (Meldung am Ort, F-214); Esc, eine andere Taste oder ein Klick beendet. Bildschirmleser
 * hören „… ist eingerahmt“; ist das Teil bedienbar, bekommt es den Fokus.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { findShown, PIC_TEXT } from '../workspace/termPics';

interface Props {
  selector: string;
  term: string;
  onEnd: () => void;
  say: (text: string) => void;
}

const PAD = 6;

export function ShowMe({ selector, term, onEnd, say }: Props) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const tag = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = findShown(selector);
    if (!el) {
      onEnd();
      return;
    }
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const upd = () => setRect(el.getBoundingClientRect());
    upd();
    const focusable = el.matches('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable) el.focus();
    else tag.current?.focus();
    say(PIC_TEXT.showMeSay(term));
    window.addEventListener('resize', upd);
    window.addEventListener('scroll', upd, true);
    return () => {
      window.removeEventListener('resize', upd);
      window.removeEventListener('scroll', upd, true);
    };
    // nur beim Öffnen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const end = () => onEnd();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Shift') return; // weiterlaufen lassen, Rahmen bleibt bis zur nächsten Taste
      if (e.key === 'Escape') e.preventDefault();
      onEnd();
    };
    window.addEventListener('pointerdown', end, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointerdown', end, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [onEnd]);

  if (!rect) return null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Rahmen im Fenster halten (z. B. „Desk“ = ganze Fläche)
  const x = Math.max(2, rect.left - PAD);
  const y = Math.max(2, rect.top - PAD);
  const w = Math.min(vw - 2, rect.right + PAD) - x;
  const h = Math.min(vh - 2, rect.bottom + PAD) - y;
  // Meldung am Ort: unter dem Rahmen, sonst darüber, sonst innen oben
  const below = y + h + 40 < vh;
  const above = y > 44;
  const tagTop = below ? y + h + 6 : above ? y - 38 : y + 8;
  const tagLeft = Math.min(Math.max(8, x), Math.max(8, vw - 280));
  return (
    <div className="showme" aria-hidden="false">
      <div className="showme__ring" style={{ left: x, top: y, width: w, height: h }} />
      <div ref={tag} className="showme__tag" tabIndex={-1} role="status" style={{ left: tagLeft, top: tagTop }}>
        <strong>{PIC_TEXT.showMeAt(term)}</strong>
        <span className="showme__end"> · {PIC_TEXT.showMeEnd}</span>
      </div>
    </div>
  );
}
