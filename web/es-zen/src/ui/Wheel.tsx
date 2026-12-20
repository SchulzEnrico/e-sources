/**
 * A353 (F-282): Scrollrad für Mengen und Uhrzeiten (aus dem Prototyp „Mein Tag“) und Umschalt-Rad als Glasknopf.
 * Bedienung überall gleich: wischen, Mausrad, Klick auf einen Wert, Pfeiltasten, Bild hoch/runter (5), Pos1/Ende.
 */
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { typedNumber } from '../model/units';

const ROW = 44;
const DIAL = 34; // Umschalt-Rad: flacher als das Mengen-Rad (Enrico 17.12. 12:19), Höhe wie `.dial__band` in zen.css
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A415 (Doc A415 R3, Enrico 20.12. 13:07 „io“): Scrollen, das außerhalb eines Rads begonnen hat, scrollt weiter die Seite –
 * auch wenn der Zeiger dabei über ein Rad kommt. Erst ein neues Scrollen nach einer Pause (`PAGE_LATCH`) dreht das Rad.
 * Gilt für alle Räder gleich (Werte und Umschalten).
 */
export const PAGE_LATCH = 350;
let pageAt = 0;
/** Läuft noch ein Scrollen der Seite? (rein, damit testbar) */
export const pageLatched = (now: number, last: number) => now - last < PAGE_LATCH;
if (typeof window !== 'undefined') window.addEventListener('wheel', (e) => { if (!(e.target instanceof Element && e.target.closest('.wheel__band, .dial__band'))) pageAt = Date.now(); }, { capture: true, passive: true });
/** Nächster scrollbarer Vorfahre (Fenster oder Seite) – dorthin geht ein durchgereichtes Scrollen */
function scrollerOf(el: HTMLElement): HTMLElement {
  for (let x = el.parentElement; x; x = x.parentElement) { const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x; }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

function useBand(count: number, index: number, onIndex: (i: number) => void, row = ROW) {
  const box = useRef<HTMLDivElement>(null);
  const at = useRef(index);
  const lock = useRef(0);
  const cb = useRef(onIndex);
  cb.current = onIndex;
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  const go = (i: number, smooth: boolean) => {
    const n = clamp(i);
    const same = n === at.current;
    at.current = n;
    lock.current = Date.now() + (smooth ? 380 : 90);
    box.current?.scrollTo({ top: n * row, behavior: smooth && !calm() ? 'smooth' : 'instant' });
    if (!same) cb.current(n);
  };
  // Wert oder Werte von außen: Rad nachstellen, ohne etwas zu melden
  useLayoutEffect(() => {
    if (at.current === index && box.current && Math.abs(box.current.scrollTop - index * row) < 2) return;
    if (at.current === index && Date.now() < lock.current) return;
    at.current = clamp(index);
    lock.current = Date.now() + 90;
    if (box.current) box.current.scrollTop = at.current * row;
  }, [index, count]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    let acc = 0;
    let last = 0;
    const scroll = () => {
      if (Date.now() < lock.current) return;
      const n = clamp(Math.round(b.scrollTop / row));
      if (n !== at.current) { at.current = n; cb.current(n); }
    };
    // Mausrad: eine Raste je Klick; Trackpad: feiner Weg wird gesammelt
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      const t = Date.now();
      // A415 (R3): laufendes Scrollen der Seite geht weiter an die Seite, das Rad bleibt stehen
      if (pageLatched(t, pageAt)) { pageAt = t; scrollerOf(b).scrollBy({ top: e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, behavior: 'instant' }); return; }
      if (t - last > 250) acc = 0;
      last = t;
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (Math.abs(d) >= 80) { acc = 0; go(at.current + Math.sign(d), false); return; }
      acc += d;
      const s = Math.trunc(acc / 24);
      if (s) { acc -= s * 24; go(at.current + s, false); }
    };
    // Das Rad entsteht, bevor sein Fenster offen ist – erst mit einer Höhe lässt es sich auf den Wert stellen
    const size = new ResizeObserver(() => { if (!b.clientHeight) return; lock.current = Date.now() + 90; b.scrollTop = at.current * row; });
    size.observe(b);
    b.addEventListener('scroll', scroll, { passive: true });
    b.addEventListener('wheel', wheel, { passive: false });
    return () => { size.disconnect(); b.removeEventListener('scroll', scroll); b.removeEventListener('wheel', wheel); };
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return false;
    const s = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 5, PageUp: -5, Home: -1e5, End: 1e5 } as Record<string, number>)[e.key];
    if (!s) return false;
    e.preventDefault();
    go(at.current + s, false);
    return true;
  };
  return { box, go, key, at };
}

export function Wheel(props: { label: string; values: number[]; value: number; format: (v: number) => string; onChange: (v: number) => void; autoFocus?: boolean; short?: boolean;
  /** Mitte antippen (oder eine Ziffer tippen) öffnet das Zahlenfeld – auch für Werte zwischen den Rasten (Enrico 17.12. 05:46) */ type?: { max: number; now?: string; done: (v: number) => void } }) {
  const { values, value, format, type } = props;
  const [text, setText] = useState<string | null>(null);
  const dropped = useRef(false); // Esc: das Feld verliert beim Verschwinden den Fokus – dann nichts übernehmen
  const index = Math.max(0, values.indexOf(value));
  const { box, go, key } = useBand(values.length, index, (i) => props.onChange(values[i]!));
  const bad = !!text && !!type && typedNumber(text, 0.01, type.max) === null;
  const finish = (back: boolean) => { if (dropped.current) { dropped.current = false; return; } const n = text && type ? typedNumber(text, 0.01, type.max) : null; setText(null); if (n !== null) type!.done(n); if (back) box.current?.focus({ preventScroll: true }); };
  return (
    <div className={props.short ? 'wheel wheel--short' : 'wheel'}>
      <span className="wheel__label" aria-hidden="true">{props.label}</span>
      <div className={type ? 'wheel__win wheel__win--type' : 'wheel__win'}>
        <div ref={box} className="wheel__band" role="spinbutton" tabIndex={0} data-first={props.autoFocus ? '' : undefined} aria-label={props.label} aria-valuemin={values[0]} aria-valuemax={values.at(-1)} aria-valuenow={value} aria-valuetext={format(value)} onKeyDown={(e) => { if (type && /^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setText(e.key); } else if (type && e.key === 'Enter') { e.preventDefault(); setText(''); } else key(e); }}>
          {values.map((v, i) => (
            <div key={v} className={i === index ? 'wheel__item is-on' : 'wheel__item'} aria-hidden="true" onClick={() => (type && i === index ? setText('') : go(i, true))}>{format(v)}</div>
          ))}
        </div>
        {text !== null && type && <input className="wheel__type" autoFocus inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label={`${props.label} eintippen`} aria-invalid={bad} placeholder={type.now ?? String(value).replace('.', ',')} value={text} onFocus={() => { dropped.current = false; }} onChange={(e) => setText(e.target.value)} onBlur={() => finish(false)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!bad) finish(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dropped.current = true; setText(null); box.current?.focus({ preventScroll: true }); } }} />}
      </div>
    </div>
  );
}

/** Umschalt-Rad als Glasknopf (Regel aus E-Sources): drehen oder klicken = nächster; darunter stehen alle Stellungen. */
export function ModeDial<T extends string>(props: { label: string; options: { id: T; name: string }[]; value: T; onChange: (id: T) => void; small?: boolean; /** nur das Rad, ohne Knöpfe darunter */ bare?: boolean }) {
  const { options, value } = props;
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const { box, go, key, at } = useBand(options.length, index, (i) => props.onChange(options[i]!.id), DIAL);
  const next = (dir: 1 | -1) => go((at.current + dir + options.length) % options.length, true);
  return (
    <div className={props.small ? 'dial dial--small' : 'dial'}>
      <div
        className="dial__glass"
        role="slider"
        tabIndex={0}
        aria-label={props.label}
        aria-valuemin={1}
        aria-valuemax={options.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${options[index]!.name}, ${index + 1} von ${options.length}`}
        onClick={(e) => next(e.shiftKey ? -1 : 1)}
        onKeyDown={(e) => { if (!key(e) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(e.shiftKey ? -1 : 1); } }}
      >
        <div ref={box} className="dial__band">
          {options.map((o) => <div key={o.id} className="dial__item">{o.name}</div>)}
        </div>
        <span className="dial__turn" aria-hidden="true">▴<br />▾</span>
      </div>
      {/* A357 (Enrico 17.12.: „viel zu klein auf dem Handy“): jede Stellung ist ein eigener Knopf. Tastatur geht über das Rad. */}
      {!props.bare && <div className="dial__all" role="group" aria-label={props.label}>{options.map((o, i) => <button key={o.id} type="button" tabIndex={-1} aria-pressed={i === index} onClick={() => go(i, true)}>{o.name}</button>)}</div>}
    </div>
  );
}
