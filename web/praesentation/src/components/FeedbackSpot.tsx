/**
 * V293 (Enrico 05.12.: „sowas wie in der Tour dort einbauen, dass man dort etwas anklicken kann … den Fehler
 * reproduzieren und wissen immer direkt, worum es geht“):
 * - `SpotPick`: Zeige-Modus fürs Feedback – wie der Erklär-Modus (Streifen, Rahmen, Namensschild unter Maus bzw.
 *   Tastaturfokus); ein Klick (Enter) löst nichts aus, sondern übernimmt den Namen des Elements. Esc bricht ab.
 * - `startTrail`/`takeTrail`: merkt sich still die letzten Bedienschritte (feedbackTrail.ts) – nur Namen von
 *   Bedienelementen und Tasten, nichts Getipptes, nichts aus dem Feedback-Fenster selbst.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FEEDBACK_CARD_TEXT as C, FEEDBACK_TEXT as T } from '../workspace/terms';
import { EXPLAIN, controlOf, labelOf } from '../workspace/explain';
import { keyStep, pushStep, recentSteps, type TrailStep } from '../workspace/feedbackTrail';
import { pick, visibleRect, type Pick } from './ExplainMode';

const OWN = '.fbq, .fbspot, .explain__strip';
let trail: TrailStep[] = [];
let started = false;

/** Bereich um ein Element: nächstes benanntes Fenster bzw. nächster benannter Bereich (kurz). */
function areaOf(el: Element): string | undefined {
  const a = el.parentElement?.closest('dialog[aria-label], [role="dialog"][aria-label], section[aria-label], aside[aria-label], [role="region"][aria-label]');
  const n = a?.getAttribute('aria-label')?.split(/ [–(]/)[0].trim();
  return n ? n.slice(0, 50) : undefined;
}

export function startTrail() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener(
    'pointerdown',
    (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t || t.closest(OWN) || document.body.classList.contains('is-explaining')) return;
      const c = controlOf(t);
      if (!c) return;
      trail = pushStep(trail, { k: 'click', name: labelOf(c), where: areaOf(c), at: Date.now() });
    },
    true,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (t?.closest(OWN) || e.repeat) return;
      const name = keyStep(e.key, { alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey });
      if (name) trail = pushStep(trail, { k: 'key', name, at: Date.now() });
    },
    true,
  );
}

/** Die Schritte der letzten Minuten – ohne den Schritt, der das Feedback geöffnet hat (Knopf bzw. Alt+F). */
export function takeTrail(now = Date.now()): TrailStep[] {
  const list = recentSteps(trail, now);
  const last = list[list.length - 1];
  return last && (/feedback/i.test(last.name) || last.name === 'Alt+F') ? list.slice(0, -1) : list;
}

export function SpotPick(props: { onPick: (name: string) => void; onCancel: () => void }) {
  const [hover, setHover] = useState<Pick | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const show = (p: Pick | null) => (setHover(p), setRect(p ? visibleRect(p.el) : null));

  useEffect(() => {
    const block = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('.fbspot')) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const p = pick(e.target);
      if (p?.el !== hover?.el) show(p);
    };
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('.fbspot')) return;
      block(e);
      const p = pick(e.target);
      if (p) props.onPick(p.name);
    };
    const onFocus = (e: FocusEvent) => show(pick(e.target));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return void (block(e), props.onCancel());
      if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof Element && e.target.closest('.fbspot'))) {
        const p = pick(document.activeElement);
        if (!p) return;
        block(e);
        props.onPick(p.name);
      }
    };
    const onScroll = () => hover && setRect(visibleRect(hover.el));
    const evs: [string, EventListener][] = [
      ['pointermove', onMove as EventListener],
      ['pointerdown', block],
      ['mousedown', block],
      ['mouseup', block],
      ['click', onClick as EventListener],
      ['dblclick', block],
      ['contextmenu', block],
      ['dragstart', block],
      ['focusin', onFocus as EventListener],
      ['keydown', onKey as EventListener],
      ['scroll', onScroll],
    ];
    for (const [n, f] of evs) window.addEventListener(n, f, true);
    return () => {
      for (const [n, f] of evs) window.removeEventListener(n, f, true);
    };
  }, [hover, props]);

  return createPortal(
    <>
      <div className="explain__strip fbspot" role="region" aria-label={T.spotBtn}>
        <span className="explain__say" aria-live="polite">
          {T.spotStrip}
        </span>
        <button type="button" className="explain__end" onClick={props.onCancel}>
          {T.cancel}
        </button>
      </div>
      {rect && hover && (
        <>
          <div className="explain__ring" aria-hidden="true" style={{ left: rect.left - 3, top: rect.top - 3, width: rect.width + 6, height: rect.height + 6 }} />
          <div className="explain__tag" aria-hidden="true" style={{ left: Math.max(4, Math.min(rect.left, window.innerWidth - 220)), top: rect.bottom + 8 > window.innerHeight - 32 ? rect.top - 30 : rect.bottom + 8 }}>
            {hover.name}
          </div>
        </>
      )}
    </>,
    document.body,
  );
}

const CONTROLS = 'button, a[href], input, select, textarea, [role="slider"], [role="tab"], [role="button"], [tabindex]:not([tabindex="-1"])';

/**
 * V294 („Stelle zeigen“ rückwärts): das Element, dessen Name als Stelle gemeldet wurde – gleicher Name wie beim
 * Zeigen (`pick`), sichtbar, nicht in Feedback-Fenstern. Gibt es die Stelle gerade nicht, `null`.
 */
export function findSpot(name: string): Element | null {
  const n = name.trim();
  if (!n || typeof document === 'undefined') return null;
  const sel = [CONTROLS, ...EXPLAIN.map((e) => e.sel)].join(', ');
  let list: Element[];
  try {
    list = [...document.querySelectorAll(sel)];
  } catch {
    list = [...document.querySelectorAll(CONTROLS)];
  }
  for (const el of list) {
    if (el.closest('.fbc, .fbq, .fbspot, .explain__strip')) continue;
    const p = pick(el);
    if (!p || p.name !== n) continue;
    const r = visibleRect(p.el);
    if (r.width >= 2 && r.height >= 2) return p.el;
  }
  return null;
}

/** Leuchtrahmen um die gemeldete Stelle – endet mit Esc, Enter, Leertaste, Klick oder nach 6 s. */
export function SpotFlash(props: { el: Element; name: string; onDone: () => void }) {
  const [rect, setRect] = useState<DOMRect>(() => visibleRect(props.el));
  useEffect(() => {
    props.el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    setRect(visibleRect(props.el));
    const done = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      props.onDone();
    };
    const onKey = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && done(e);
    const onScroll = () => setRect(visibleRect(props.el));
    const t = window.setTimeout(props.onDone, 6000);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', done, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', done, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [props]);
  return createPortal(
    <>
      <div className="explain__ring fbspot__flash" aria-hidden="true" style={{ left: rect.left - 3, top: rect.top - 3, width: rect.width + 6, height: rect.height + 6 }} />
      <div className="explain__tag fbspot" role="status" style={{ left: Math.max(4, Math.min(rect.left, window.innerWidth - 260)), top: rect.bottom + 8 > window.innerHeight - 48 ? Math.max(4, rect.top - 52) : rect.bottom + 8 }}>
        {C.spotHere(props.name)}
      </div>
    </>,
    document.body,
  );
}
