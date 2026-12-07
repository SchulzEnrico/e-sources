/**
 * F-243 (V177, Doc „V177 – F-243 Abkürzungsverzeichnis/Glossar im Report“, A7): Abkürzungen in den Projekt-Ansichten
 * erklären sich am Ort. Bekannte Abkürzungen bekommen eine feine gepunktete Unterlinie – über die CSS-Highlight-
 * Schnittstelle, also ohne in den Text einzugreifen (React bleibt Herr über das DOM). Maus darüber zeigt
 * „PL – Projektleitung“ am Wort, Tastaturfokus auf einem Element mit Abkürzungen zeigt sie am Element (NF-03:
 * aria-describedby). „?“ führt ins Abkürzungsverzeichnis des Projekts; ein Kürzel ohne Bedeutung nimmt „?“ dort auf
 * (A4). In Eingabefeldern und Grafiken nicht. Touch (V178): Tippen auf ein Kürzel außerhalb von Knöpfen und Links
 * zeigt den Tooltip mit einem Knopf „Im Abkürzungsverzeichnis zeigen“ bzw. „Als Abkürzung aufnehmen“ (statt „?“).
 *
 * Eingehängt wird ein unsichtbarer Marker; geprüft wird sein Elternelement (die Ansicht, in der er steht).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Project } from '../workspace/types';
import { ABBREV_TEXT, abbrevMap, findAbbrevs } from '../workspace/abbrevs';
import { tipPlace } from '../workspace/tipPlace';

const DELAY = 300;
const TIP_ID = 'es-abktip';
const HL = 'es-abk';
/** Hier nicht: Eingaben, Grafiken, Tooltips, eigene Ausnahmen */
const SKIP = 'input, textarea, select, [contenteditable="true"], [role="slider"], svg, script, style, .tooltip, [data-noabk]'; // V179: Umschalt-Räder (Slider) wie Eingabefelder

interface Tip {
  code: string;
  meaning?: string;
  lines: string[];
  x: number;
  y: number;
  below: boolean;
  /** V310: Kanten des Elements – Tooltip klappt um, wenn er oben oder unten nicht ins Fenster passt */
  top?: number;
  bottom?: number;
  /** Element mit Tastaturfokus (für aria-describedby) */
  el?: HTMLElement;
  /** V178: auf Touch getippt – Tooltip mit Knopf */
  touch?: boolean;
}

/** Hier zeigt ein Tippen keinen Tooltip – das Tippen gehört dem Knopf bzw. Link */
const TAP_SKIP = 'button, a, label, summary, [role="button"], [role="tab"], [role="option"], [role="menuitem"]';

// Alle eingehängten Ansichten teilen sich ein Highlight (der Name ist global)
const RANGES = new Map<number, Range[]>();
let nextId = 1;
type HighlightCtor = new (...r: Range[]) => unknown;
function publish() {
  const reg = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
  const H = (window as unknown as { Highlight?: HighlightCtor }).Highlight;
  if (!reg || !H) return;
  const all = [...RANGES.values()].flat();
  if (all.length) reg.set(HL, new H(...all));
  else reg.delete(HL);
}

function textNodes(root: Element): Text[] {
  const out: Text[] = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(SKIP) || !/[A-ZÄÖÜ]{2}/.test((n as Text).data) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n as Text);
  return out;
}

function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const cp = d.caretPositionFromPoint?.(x, y);
  if (cp) return { node: cp.offsetNode, offset: cp.offset };
  const r = document.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

export function AbbrevTips({ p, onOpen }: { p: Project; onOpen: (code: string, known: boolean) => void }) {
  const mark = useRef<HTMLSpanElement>(null);
  const known = useMemo(() => abbrevMap(p), [p.abbrevs]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tip, setTip] = useState<Tip | null>(null);
  const tipRef = useRef<Tip | null>(null);
  tipRef.current = tip;
  const openRef = useRef(onOpen);
  openRef.current = onOpen;

  // Unterlinie: alle bekannten Abkürzungen der Ansicht, neu nach Änderungen (gebündelt)
  useEffect(() => {
    const root = mark.current?.parentElement;
    if (!root) return;
    const id = nextId++;
    let t: number | undefined;
    const paint = () => {
      const ranges: Range[] = [];
      for (const n of textNodes(root))
        for (const a of findAbbrevs(n.data, known)) {
          if (!a.meaning) continue;
          const r = document.createRange();
          r.setStart(n, a.at);
          r.setEnd(n, a.at + a.code.length);
          ranges.push(r);
        }
      RANGES.set(id, ranges);
      publish();
    };
    paint();
    const mo = new MutationObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(paint, 250);
    });
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    return () => {
      mo.disconnect();
      window.clearTimeout(t);
      RANGES.delete(id);
      publish();
    };
  }, [known]);

  // Maus und Tastatur
  useEffect(() => {
    const root = mark.current?.parentElement;
    if (!root) return;
    let timer: number | undefined;
    let frame = 0;
    let over = '';
    const hide = () => {
      window.clearTimeout(timer);
      over = '';
      const el = tipRef.current?.el;
      if (el?.getAttribute('aria-describedby') === TIP_ID) el.removeAttribute('aria-describedby');
      setTip(null);
    };
    const show = (t: Tip, wait: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTip(t), wait);
    };
    const lineOf = (code: string, meaning?: string) => (meaning ? ABBREV_TEXT.tip(code, meaning) : ABBREV_TEXT.unknown(code));

    /** Kürzel unter dem Punkt (x, y) mit seinem Rechteck */
    const hitAt = (x: number, y: number) => {
      const c = caretAt(x, y);
      const node = c?.node;
      if (!c || !(node instanceof Text) || !root.contains(node) || node.parentElement?.closest(SKIP)) return null;
      const hit = findAbbrevs(node.data, known).find((a) => c.offset >= a.at && c.offset <= a.at + a.code.length);
      if (!hit) return null;
      const r = document.createRange();
      r.setStart(node, hit.at);
      r.setEnd(node, hit.at + hit.code.length);
      const b = r.getBoundingClientRect();
      if (x < b.left - 2 || x > b.right + 2 || y < b.top - 2 || y > b.bottom + 2) return null;
      return { hit, b };
    };
    // V178: Tippen auf Touch – nur ein echtes Tippen (kein Wischen), nicht auf Knöpfen und Links
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : null;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10;
      down = null;
      const tgt = e.target instanceof Element ? e.target : null;
      if (moved || !tgt || tgt.closest(SKIP) || tgt.closest(TAP_SKIP)) return;
      const h = hitAt(e.clientX, e.clientY);
      if (!h) return;
      const below = h.b.top < 110;
      over = '';
      show({ code: h.hit.code, meaning: h.hit.meaning, lines: [lineOf(h.hit.code, h.hit.meaning)], x: h.b.left + h.b.width / 2, y: below ? h.b.bottom + 6 : h.b.top - 6, below, top: h.b.top, bottom: h.b.bottom, touch: true }, 0);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || frame) return;
      const { clientX: x, clientY: y } = e;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const tgt = e.target instanceof Element ? e.target : null;
        // eigener title des Elements hat Vorrang (der allgemeine Tooltip zeigt ihn)
        if (!tgt || tgt.closest(SKIP) || tgt.closest('[title], [data-tip]')) return over && hide();
        const h = hitAt(x, y);
        if (!h) return over && hide();
        const { hit, b } = h;
        const key = `${hit.code}@${Math.round(b.left)},${Math.round(b.top)}`;
        if (key === over) return;
        over = key;
        const below = b.top < 60;
        show({ code: hit.code, meaning: hit.meaning, lines: [lineOf(hit.code, hit.meaning)], x: b.left + b.width / 2, y: below ? b.bottom + 6 : b.top - 6, below, top: b.top, bottom: b.bottom }, tipRef.current ? 0 : DELAY);
      });
    };
    const onFocus = (e: FocusEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (!el || !root.contains(el) || el.closest(SKIP) || el.hasAttribute('title') || !el.matches(':focus-visible')) return;
      const list = findAbbrevs(el.innerText || el.textContent || '', known).filter((a) => a.meaning);
      const seen = [...new Map(list.map((a) => [a.code, a])).values()].slice(0, 3);
      if (!seen.length) return;
      const b = el.getBoundingClientRect();
      const below = b.top < 60;
      el.setAttribute('aria-describedby', TIP_ID);
      show({ code: seen[0].code, meaning: seen[0].meaning, lines: seen.map((a) => lineOf(a.code, a.meaning)), x: b.left + Math.min(b.width / 2, 120), y: below ? b.bottom + 6 : b.top - 6, below, top: b.top, bottom: b.bottom, el }, 0);
    };
    const onKey = (e: KeyboardEvent) => {
      const t = tipRef.current;
      if (!t) return;
      if (e.key === 'Escape') return hide();
      const tg = e.target as HTMLElement | null;
      const typing = !!tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
      if (e.key === '?' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // vor der Hilfe (App hört auf window, Bubble-Phase): hier geht „?“ ins Abkürzungsverzeichnis
        e.preventDefault();
        e.stopPropagation();
        hide();
        openRef.current(t.code, !!t.meaning);
      }
    };
    // Tippen in den Tooltip (Knopf) schließt ihn nicht vorher
    const onDocDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest(`#${TIP_ID}`)) return;
      hide();
    };
    const onBlur = (e: FocusEvent) => {
      const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (tipRef.current?.touch || to?.closest(`#${TIP_ID}`)) return;
      hide();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') hide();
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerdown', onDown, { passive: true });
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('focusin', onFocus);
    root.addEventListener('focusout', onBlur);
    document.addEventListener('pointerdown', onDocDown, true);
    document.addEventListener('scroll', hide, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(frame);
      hide();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('focusout', onBlur);
      document.removeEventListener('pointerdown', onDocDown, true);
      document.removeEventListener('scroll', hide, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [known]);

  // Am Bildschirmrand nach innen schieben, damit nichts abgeschnitten wird (wie Tooltip.tsx)
  const box = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useEffect(() => {
    if (!tip || !box.current) return setShift(0);
    const r = box.current.getBoundingClientRect();
    const left = r.left - shift;
    const right = r.right - shift;
    setShift(left < 8 ? 8 - left : right > window.innerWidth - 8 ? window.innerWidth - 8 - right : 0);
    // V310: immer ganz im Fenster (wie Tooltip.tsx)
    if (tip.top !== undefined && tip.bottom !== undefined) {
      const place = tipPlace(tip.top, tip.bottom, r.height, window.innerHeight, tip.below);
      if (place.below !== tip.below || place.y !== tip.y) setTip({ ...tip, ...place });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tip]);

  return (
    <>
      <span ref={mark} hidden aria-hidden="true" className="abktips__mark" />
      {tip &&
        createPortal(
          <div
            ref={box}
            id={TIP_ID}
            role={tip.touch ? 'dialog' : 'tooltip'}
            aria-label={tip.touch ? tip.lines[0] : undefined}
            className={`tooltip${tip.below ? ' tooltip--below' : ''}${tip.touch ? ' tooltip--touch' : ''}`}
            style={{ left: tip.x + shift, top: tip.y }}
          >
            {tip.lines.join('\n')}
            {tip.touch ? (
              <button
                type="button"
                className="tooltip__act"
                onClick={() => {
                  const t = tip;
                  setTip(null);
                  openRef.current(t.code, !!t.meaning);
                }}
              >
                {tip.meaning ? ABBREV_TEXT.touchShow : ABBREV_TEXT.touchAdd}
              </button>
            ) : (
              <span className="tooltip__gloss">{tip.meaning ? ABBREV_TEXT.tipHint : ABBREV_TEXT.unknownHint}</span>
            )}
          </div>,
          (tip.el?.closest('dialog[open]') as HTMLElement | null) ?? document.body,
        )}
    </>
  );
}
