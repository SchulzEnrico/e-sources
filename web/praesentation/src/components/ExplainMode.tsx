/**
 * V234 (F-256, Doc „V234 – F-256 Erklär-Modus“, Option B, EM1–EM6): Erklär-Modus.
 * An: Zahnrad › Touren › „Erklären durch Anklicken“ oder Alt/⌥+? – oben ein Streifen, das Element unter der Maus
 * (bzw. mit dem Tastaturfokus) bekommt Rahmen und Namensschild. Ein Klick (Enter) löst nichts aus, sondern startet die
 * Mini-Tour aus explain.ts: Was ist das · Was tut es · Wirkt auf … · Mehr dazu. Der Modus bleibt an, bis Esc (EM5).
 * Telefon/iPad: erster Tipp zeigt das Schild, der zweite erklärt. Barrierefreiheit: Streifen und Wechsel werden angesagt.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EXPLAIN_TEXT as T } from '../workspace/terms';
import { type ExplainEntry, HERE, controlOf, explainFor, explainSteps, labelOf, textOf } from '../workspace/explain';
import { requestTour, type TourStep } from '../workspace/tour';
import { Tour } from './Tour';

let toggleHandler: ((on?: boolean) => void) | null = null;
/** Alt/⌥+? und Zahnrad › Touren: Erklär-Modus an/aus */
export const toggleExplain = (on?: boolean) => toggleHandler?.(on);

export type Pick = { el: Element; entry: ExplainEntry | null; name: string };
// V348: der rote Kreis in der Präsentation (CrmView) beendet den Modus wie „Beenden (Esc)“ – er wird nicht erklärt
const OWN = '.explain__strip, .explain__tag, .crm__explaindot';

/** Sichtbarer Teil des Elements – an Vorfahren mit `overflow` beschnitten (z. B. die Suchlasche unter der Kopfleiste). */
export function visibleRect(el: Element): DOMRect {
  let { left, top, right, bottom } = el.getBoundingClientRect();
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const o = getComputedStyle(n);
    if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
    const r = n.getBoundingClientRect();
    left = Math.max(left, r.left); top = Math.max(top, r.top); right = Math.min(right, r.right); bottom = Math.min(bottom, r.bottom);
  }
  return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
}

export function pick(target: EventTarget | null): Pick | null {
  const t = target instanceof Element ? target : null;
  if (!t || t.closest(OWN)) return null;
  const hit = explainFor(t);
  if (hit) return { el: hit.el, entry: hit.entry, name: textOf(hit.entry.id)?.name ?? labelOf(hit.el) };
  const c = controlOf(t);
  return c ? { el: c, entry: null, name: labelOf(c) } : null;
}

export function ExplainMode({ onHelp, say }: { onHelp: (id: string) => void; say: (t: string) => void }) {
  const [on, setOn] = useState(false);
  const [hover, setHover] = useState<Pick | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const [entry, setEntry] = useState<ExplainEntry | null>(null);
  const here = useRef<Element | null>(null);
  const touch = useRef(false);
  const touched = useRef<Element | null>(null);
  const first = useRef(true);

  useEffect(() => {
    toggleHandler = (v) => setOn((x) => (v === undefined ? !x : v));
    return () => void (toggleHandler = null);
  }, []);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    say(on ? T.on : T.off);
    document.body.classList.toggle('is-explaining', on);
    if (!on) (setHover(null), setRect(null), (touched.current = null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  const show = (p: Pick | null) => {
    setHover(p);
    setRect(p ? visibleRect(p.el) : null);
  };
  const start = (p: Pick) => {
    here.current?.removeAttribute(HERE);
    p.el.setAttribute(HERE, '');
    here.current = p.el;
    const c = controlOf(p.el) ?? p.el;
    const hint = c.getAttribute('title') || c.getAttribute('data-tip') || c.getAttribute('aria-label') || '';
    setEntry(p.entry);
    setSteps(explainSteps(p.entry, { name: p.name, hint }));
    setRect(null);
  };
  const stopTour = () => {
    here.current?.removeAttribute(HERE);
    here.current = null;
    setSteps(null);
  };

  useEffect(() => {
    if (!on || steps) return;
    const block = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(OWN)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const p = pick(e.target);
      if (p?.el !== hover?.el) show(p);
    };
    const onDown = (e: PointerEvent) => {
      touch.current = e.pointerType === 'touch';
      block(e);
    };
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest(OWN)) return;
      block(e);
      const p = pick(e.target);
      if (!p) return;
      // Telefon/iPad: erster Tipp zeigt das Schild, der zweite erklärt
      if (touch.current && touched.current !== p.el) {
        touched.current = p.el;
        return show(p);
      }
      touched.current = null;
      start(p);
    };
    const onFocus = (e: FocusEvent) => show(pick(e.target));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        block(e);
        return setOn(false);
      }
      if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof Element && e.target.closest(OWN))) {
        const p = pick(document.activeElement);
        if (!p) return;
        block(e);
        start(p);
      }
    };
    const onScroll = () => hover && setRect(visibleRect(hover.el));
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('mousedown', block, true);
    window.addEventListener('mouseup', block, true);
    window.addEventListener('click', onClick, true);
    window.addEventListener('dblclick', block, true);
    window.addEventListener('contextmenu', block, true);
    window.addEventListener('dragstart', block, true);
    window.addEventListener('focusin', onFocus, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('mousedown', block, true);
      window.removeEventListener('mouseup', block, true);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('dblclick', block, true);
      window.removeEventListener('contextmenu', block, true);
      window.removeEventListener('dragstart', block, true);
      window.removeEventListener('focusin', onFocus, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, steps, hover]);

  if (!on) return null;
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  return createPortal(
    <>
      <div className="explain__strip" role="region" aria-label={T.menu}>
        <span className="explain__say" aria-live="polite">{coarse ? T.stripTouch : T.strip}</span>
        <button type="button" className="explain__end" onClick={() => setOn(false)}>
          {T.end}
        </button>
      </div>
      {rect && hover && !steps && (
        <>
          <div className="explain__ring" aria-hidden="true" style={{ left: rect.left - 3, top: rect.top - 3, width: rect.width + 6, height: rect.height + 6 }} />
          <div className="explain__tag" aria-hidden="true" style={{ left: Math.max(4, Math.min(rect.left, window.innerWidth - 220)), top: rect.bottom + 8 > window.innerHeight - 32 ? rect.top - 30 : rect.bottom + 8 }}>
            {hover.name}
          </div>
        </>
      )}
      {steps && (
        <Tour
          key={steps.map((s) => s.id).join() + (entry?.id ?? '')}
          steps={steps}
          onClose={stopTour}
          onAction={(id) => {
            if (id !== 'more' || !entry) return;
            stopTour();
            setOn(false);
            if (entry.help) onHelp(entry.help);
            else if (entry.tour) requestTour(entry.tour);
          }}
        />
      )}
    </>,
    document.body,
  );
}
