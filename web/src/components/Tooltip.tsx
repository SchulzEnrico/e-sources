/**
 * F-142: schnelle Tooltips. Die eingebauten Tooltips (title) erscheinen erst nach rund einer
 * Sekunde, und das lässt sich nicht einstellen. Diese Komponente zeigt den title jedes Elements
 * nach kurzer Pause selbst an – bei Maus und bei Tastaturfokus (NF-03).
 *
 * Solange der eigene Tooltip steht, wird der title kurz geleert (sonst käme der eingebaute
 * zusätzlich) und danach wieder gesetzt. A456: geleert statt entfernt – nur so ist zu sehen, ob React
 * ihn inzwischen geändert oder weggenommen hat; vorher kam der alte Text zurück und blieb stehen. Bei Fokus verweist aria-describedby auf den Tooltip.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { glossFor } from '../workspace/glossary';
import { GLOSS_TIP } from '../workspace/terms';
import { tipPlace } from '../workspace/tipPlace';

const DELAY = 300;
const TIP_ID = 'es-tooltip';

/**
 * A460 (Lehre 350): Fokus, den die Anwendung nach einer Aktion selbst setzt – ohne Tooltip, sonst liegt er über dem, was
 * gerade entstanden ist. Der `title` bleibt für Bildschirmleser stehen; Zeigen mit der Maus und Zurückkehren mit Tab
 * zeigen den Tooltip wie immer.
 */
let quiet: HTMLElement | null = null;
export function focusQuiet(el: HTMLElement | null, opts?: FocusOptions): void {
  if (!el) return;
  quiet = el;
  try {
    el.focus(opts);
  } finally {
    quiet = null;
  }
}

interface Tip {
  text: string;
  x: number;
  y: number;
  below: boolean;
  /** V310: Ober- und Unterkante des Elements – zum Umklappen, wenn der Tooltip oben oder unten nicht ins Fenster passt */
  top: number;
  bottom: number;
  /** V92 (Enrico: „Tooltip taucht hinter dem Fenster auf“): in einem offenen Dialog (oberste Ebene) dorthin hängen */
  host: HTMLElement;
}

export function Tooltips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const owner = useRef<HTMLElement | null>(null);
  const watch = useRef<MutationObserver | null>(null);

  useEffect(() => {
    const release = () => {
      window.clearTimeout(timer.current);
      watch.current?.disconnect();
      const el = owner.current;
      if (el) {
        const text = el.dataset.tip;
        if (text !== undefined && el.getAttribute('title') === '') el.setAttribute('title', text);
        delete el.dataset.tip;
        if (el.getAttribute('aria-describedby') === TIP_ID) el.removeAttribute('aria-describedby');
      }
      owner.current = null;
      setTip(null);
    };

    const grab = (el: HTMLElement, viaFocus: boolean) => {
      if (owner.current === el) return;
      release();
      const text = el.getAttribute('title');
      if (!text) return;
      owner.current = el;
      // title sofort leeren, damit der langsame eingebaute Tooltip nicht zusätzlich erscheint
      el.dataset.tip = text;
      el.setAttribute('title', '');
      watch.current = new MutationObserver(() => {
        if (owner.current !== el) return;
        const now = el.getAttribute('title');
        if (now === null) return release();
        if (!now) return;
        el.dataset.tip = now;
        el.setAttribute('title', '');
        setTip((t) => t && { ...t, text: now });
      });
      watch.current.observe(el, { attributes: true, attributeFilter: ['title'] });
      timer.current = window.setTimeout(
        () => {
          if (owner.current !== el || !el.isConnected) return;
          const r = el.getBoundingClientRect();
          const below = r.top < 60;
          setTip({ text: el.dataset.tip ?? text, x: r.left + r.width / 2, y: below ? r.bottom + 6 : r.top - 6, below, top: r.top, bottom: r.bottom, host: (el.closest('dialog[open]') as HTMLElement | null) ?? document.body });
          if (viaFocus && !el.hasAttribute('aria-describedby')) el.setAttribute('aria-describedby', TIP_ID);
        },
        viaFocus ? 0 : DELAY,
      );
    };

    const target = (e: Event) => (e.target instanceof Element ? (e.target.closest('[title]') as HTMLElement | null) : null);
    const onOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = target(e);
      if (el) grab(el, false);
      else if (owner.current && !(e.target instanceof Node && owner.current.contains(e.target))) release();
    };
    // Maus verlässt das Element – auch in ein iframe hinein, wo kein pointerover mehr ankommt.
    const onOut = (e: PointerEvent) => {
      const el = owner.current;
      if (!el || !(e.target instanceof Node) || !el.contains(e.target)) return;
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
      if (el === document.activeElement && el.getAttribute('aria-describedby') === TIP_ID) return;
      release();
    };
    const onFocus = (e: FocusEvent) => {
      if (quiet && e.target === quiet) return;
      const el = target(e);
      // Nur bei Tastaturfokus, nicht nach Mausklick
      if (el && el instanceof HTMLElement && el.matches(':focus-visible')) grab(el, true);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && owner.current && setTip(null);

    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('pointerdown', release, true);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', release);
    document.addEventListener('scroll', release, true);
    window.addEventListener('blur', release);
    document.addEventListener('keydown', onKey);
    return () => {
      release();
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('pointerdown', release, true);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', release);
      document.removeEventListener('scroll', release, true);
      window.removeEventListener('blur', release);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Am Bildschirmrand nach innen schieben, damit nichts abgeschnitten wird.
  const box = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    if (!tip || !box.current) return setShift(0);
    const r = box.current.getBoundingClientRect();
    const left = r.left - shift;
    const right = r.right - shift;
    setShift(left < 8 ? 8 - left : right > window.innerWidth - 8 ? window.innerWidth - 8 - right : 0);
    // V310 (Enrico 13:00 „Tooltip läuft oben aus dem Bild“): immer ganz im Fenster – oben kein Platz → unter das Element
    const place = tipPlace(tip.top, tip.bottom, r.height, window.innerHeight, tip.below);
    if (place.below !== tip.below || place.y !== tip.y) setTip({ ...tip, ...place });
    // A507: nach Werten, nicht nach dem Objekt. Ändert sich `title` mitten im Tippen, rechnet React die Textänderung bei jedem
    // Durchlauf neu und liefert jedes Mal ein neues Objekt: endlose Schleife, die ganze Oberfläche verschwand (React-Fehler 185).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tip?.text, tip?.x, tip?.y, tip?.below, tip?.top, tip?.bottom, tip?.host]);

  if (!tip) return null;
  const gloss = glossFor(tip.text);
  // Direkt an body, damit keine Kopfleiste (eigener Stapelkontext) darüber liegt.
  return createPortal(
    <div
      ref={box}
      id={TIP_ID}
      role="tooltip"
      className={tip.below ? 'tooltip tooltip--below' : 'tooltip'}
      data-gloss={gloss?.id}
      style={{ left: tip.x + shift, top: tip.y }}
    >
      {tip.text}
      {/* V174 (F-208): Erklärt der Tooltip einen Begriff, führt „?“ zu ihm ins Glossar (App.tsx liest data-gloss) */}
      {gloss && <span className="tooltip__gloss">{GLOSS_TIP.hint}</span>}
    </div>,
    tip.host,
  );
}
