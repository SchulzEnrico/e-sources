/**
 * A353 (F-282): Scrollrad für Mengen und Uhrzeiten (aus dem Prototyp „Mein Tag“) und Umschalt-Rad als Glasknopf.
 * Bedienung überall gleich: wischen, Mausrad, Klick auf einen Wert, Pfeiltasten, Bild hoch/runter (5), Pos1/Ende.
 */
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { carry, isNotch, restAt, roundTrip, slowDown, stepper } from '../model/spin';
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

/** Umschalt-Rad: wenige Stellungen, der Browser scrollt und rastet selbst ein */
function useBand(count: number, index: number, onIndex: (i: number) => void, row = ROW) {
  const box = useRef<HTMLDivElement>(null);
  const at = useRef(index);
  const lock = useRef(0);
  const rolled = useRef(0); // A436: zuletzt von Hand gescrollt – dann nicht zurückstellen, das nimmt den Schwung
  const cb = useRef(onIndex);
  const want = useRef(index); want.current = index;
  const check = useRef(0);
  // A437: Nimmt die Seite eine Stellung nicht an, dreht das Rad zurück – es zeigt nie etwas anderes, als gilt
  cb.current = (i) => {
    onIndex(i); window.clearTimeout(check.current);
    check.current = window.setTimeout(() => { if (at.current === want.current || !box.current) return; at.current = want.current; lock.current = Date.now() + 90; box.current.scrollTop = at.current * row; }, 600);
  };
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
    if (at.current === index && (Date.now() < lock.current || Date.now() - rolled.current < 250)) return;
    at.current = clamp(index);
    lock.current = Date.now() + 90;
    if (box.current) box.current.scrollTop = at.current * row;
  }, [index, count]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const step = stepper();
    const scroll = () => {
      if (Date.now() < lock.current) return;
      rolled.current = Date.now();
      const n = clamp(Math.round(b.scrollTop / row));
      if (n !== at.current) { at.current = n; cb.current(n); }
    };
    // A436 (Enrico 08:19): ein Dreh = eine Stellung, auch ganz vorsichtig; Schwung zählt nicht mit (`stepper`)
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      const t = Date.now();
      // A415 (R3): laufendes Scrollen der Seite geht weiter an die Seite, das Rad bleibt stehen
      if (pageLatched(t, pageAt)) { pageAt = t; scrollerOf(b).scrollBy({ top: e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, behavior: 'instant' }); return; }
      const n = step(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, e.timeStamp); // Zeit der Maus, nicht der Verarbeitung: baut die Seite gerade um, sähe Nachlauf sonst wie neue Klicks aus
      if (n) go(at.current + n, false);
    };
    // Das Rad entsteht, bevor sein Fenster offen ist – erst mit einer Höhe lässt es sich auf den Wert stellen
    const size = new ResizeObserver(() => { if (!b.clientHeight) return; lock.current = Date.now() + 90; b.scrollTop = at.current * row; });
    size.observe(b);
    b.addEventListener('scroll', scroll, { passive: true });
    b.addEventListener('wheel', wheel, { passive: false });
    return () => { window.clearTimeout(check.current); size.disconnect(); b.removeEventListener('scroll', scroll); b.removeEventListener('wheel', wheel); };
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

/**
 * A436 (Enrico 21.12. 08:18): Rad für Mengen und Uhrzeiten mit eigenem Schwung wie bei Apple. Schnell wischen lässt es weiterlaufen,
 * es wird langsam langsamer; antippen hält es sofort an (und wählt dabei nichts anderes). Noch einmal wischen gibt mehr Schwung.
 * Vorher scrollte der Browser, und jede Raste stellte das Rad zurück – das nahm ihm den Schwung.
 * Stunden und Minuten laufen rund (`roundTrip`): dafür stehen die Werte dreimal da, gezeigt wird immer der mittlere Satz.
 */
const TELL = 120; // so oft (ms) erfährt das Fenster während des Laufens den neuen Wert – am Ende immer
function useSpin(count: number, index: number, onIndex: (i: number) => void, loop: boolean, /** A449: gesperrt – Wischen und Mausrad rollen die Liste, nie den Wert */ locked: { current: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onIndex); cb.current = onIndex;
  const api = useRef<{ set: (i: number) => void; by: (rows: number, smooth: boolean) => void; at: () => number; mark: () => void; busy: () => boolean } | null>(null);
  useLayoutEffect(() => {
    const b = box.current; if (!b) return;
    const span = count * ROW; const end = (count - 1) * ROW; const off = loop ? span : 0;
    let pos = 0; let at = -1; let told = index; let toldAt = 0; let later = 0;
    let raf = 0; let fast = false; let goal = 0; let speed = 0; // px je ms, für „noch einmal wischen“
    let hold: { id: number; y: number; from: number; drag: boolean; was: number; pts: [number, number][] } | null = null;
    let swallow = false; let mute = false; let wheelAt = 0; let wheelTs = -1e9; let idle = 0;
    const cell = (k: number, on: boolean) => { for (let c = 0; c < (loop ? 3 : 1); c++) b.children[k + c * count]?.classList.toggle('is-on', on); };
    const mark = () => { for (let k = 0; k < count; k++) cell(k, k === at); };
    const flush = () => { window.clearTimeout(later); later = 0; if (told !== at) { told = at; toldAt = Date.now(); cb.current(at); } };
    const tell = () => { if (Date.now() - toldAt >= TELL) flush(); else if (!later) later = window.setTimeout(flush, TELL); };
    const paint = (p: number) => {
      pos = loop ? ((p % span) + span) % span : Math.max(0, Math.min(end, p));
      b.scrollTop = pos + off;
      const n = Math.round(pos / ROW) % count;
      if (n !== at) { if (at >= 0) cell(at, false); at = n; cell(at, true); return true; }
      return false;
    };
    const halt = () => { cancelAnimationFrame(raf); raf = 0; fast = false; speed = 0; };
    const glide = (to: number, long: number) => {
      halt(); goal = to; let rem = to - pos; fast = Math.abs(rem) > ROW && long > 300; let t0 = performance.now();
      const frame = (t: number) => {
        const dt = Math.min(64, Math.max(1, t - t0)); t0 = t;
        const was = rem; rem = slowDown(rem, dt, long, ROW); speed = (was - rem) / dt;
        if (Math.abs(rem) < 0.5) { halt(); paint(to); flush(); return; }
        if (Math.abs(rem) < ROW / 2) fast = false; // so gut wie da: ein Tippen wählt wieder
        if (paint(to - rem)) tell();
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    const settle = () => glide(Math.round(pos / ROW) * ROW, 140);
    /** sofort fertig: laufend = nächste Raste, sonst das Ziel */
    const finish = () => { window.clearTimeout(idle); if (raf) { const to = fast ? Math.round(pos / ROW) * ROW : goal; halt(); paint(to); } else if (!hold) paint(Math.round(pos / ROW) * ROW); flush(); };
    const picking = () => document.documentElement.hasAttribute('data-picking');

    const down = (e: PointerEvent) => {
      if (locked.current || picking() || hold || e.button) return;
      const rolling = fast || Date.now() - wheelAt < 150;
      swallow = rolling; mute = Date.now() - wheelAt < 150; window.clearTimeout(idle);
      hold = { id: e.pointerId, y: e.clientY, from: pos, drag: false, was: fast ? speed : 0, pts: [[e.timeStamp, e.clientY]] };
      if (rolling) { halt(); flush(); }
    };
    const move = (e: PointerEvent) => {
      if (!hold || e.pointerId !== hold.id) return;
      if (!hold.drag) { if (Math.abs(e.clientY - hold.y) < 5) return; halt(); hold.drag = true; hold.y = e.clientY; hold.from = pos; try { b.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } }
      hold.pts.push([e.timeStamp, e.clientY]); if (hold.pts.length > 12) hold.pts.shift();
      if (paint(hold.from + hold.y - e.clientY)) tell();
    };
    const up = (e: PointerEvent) => {
      if (!hold || e.pointerId !== hold.id) return;
      const h = hold; hold = null;
      if (!h.drag) { if (swallow) settle(); return; }
      swallow = true;
      const pts = h.pts.filter(([t]) => e.timeStamp - t < 100); const a = pts[0]; const z = pts.at(-1);
      let v = a && z && z[0] > a[0] && e.timeStamp - z[0] < 60 ? (a[1] - z[1]) / (z[0] - a[0]) : 0;
      if (Math.abs(v) < 0.15) { settle(); return; }
      if (v * h.was > 0) v += h.was * 0.7;
      v = Math.max(-9, Math.min(9, v));
      glide(restAt(pos, v, ROW, loop ? undefined : end), carry(v));
    };
    const click = (e: MouseEvent) => { if (!swallow) return; swallow = false; e.preventDefault(); e.stopPropagation(); };
    // Mausrad: ein Dreh = eine Raste; Trackpad und schnelles Drehen laufen Punkt für Punkt mit, der Schwung kommt dann vom System
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (locked.current) { pageAt = Date.now(); return; } // die Seite rollt weiter, auch über das nächste Rad hinweg
      e.preventDefault();
      const t = Date.now(); const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; const gap = e.timeStamp - wheelTs;
      if (pageLatched(t, pageAt)) { pageAt = t; scrollerOf(b).scrollBy({ top: d, behavior: 'instant' }); return; } // A415 (R3)
      wheelAt = t; wheelTs = e.timeStamp;
      if (mute) { if (gap < 150) return; mute = false; } // angetippt: der restliche Schwung zählt nicht mehr
      window.clearTimeout(idle);
      if (isNotch(d, gap)) { const from = raf && !fast ? goal : Math.round(pos / ROW) * ROW; halt(); paint(from + Math.sign(d) * ROW); tell(); return; }
      halt(); if (paint(pos + d)) tell();
      idle = window.setTimeout(settle, 110);
    };
    // Scrollt etwas anderes das Rad (Vorlesefunktion), gilt die neue Stelle
    const scroll = () => { if (raf || hold || Math.abs(b.scrollTop - pos - off) < 2 || !b.clientHeight) return; if (paint(b.scrollTop - off)) tell(); window.clearTimeout(idle); idle = window.setTimeout(settle, 110); };
    // Tippen oder Taste irgendwo sonst: anhalten und den Wert übernehmen, bevor z. B. „Eintragen“ ihn liest
    const elsewhere = (e: Event) => { if ((raf || later) && !(e.type === 'pointerdown' && e.target instanceof Node && b.contains(e.target))) finish(); };

    // Das Rad entsteht, bevor sein Fenster offen ist – erst mit einer Höhe lässt es sich auf den Wert stellen
    const size = new ResizeObserver(() => { if (b.clientHeight && !raf && !hold) paint(pos); });
    size.observe(b);
    const clampI = (i: number) => Math.max(0, Math.min(count - 1, i));
    paint(clampI(index) * ROW); mark(); told = at;
    api.current = {
      set: (i) => { if (i === at && !raf) return; halt(); paint(clampI(i) * ROW); told = at; },
      by: (rows, smooth) => { finish(); const to = pos + rows * ROW; const t = loop ? to : Math.max(0, Math.min(end, to)); if (smooth && !calm()) glide(t, 140); else { paint(t); flush(); } },
      at: () => at, mark, busy: () => !!raf || !!hold || !!later || Date.now() - wheelAt < 110,
    };
    b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('click', click, true); b.addEventListener('wheel', wheel, { passive: false }); b.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('pointerdown', elsewhere, true); window.addEventListener('keydown', elsewhere, true);
    return () => {
      halt(); window.clearTimeout(later); window.clearTimeout(idle); size.disconnect(); api.current = null;
      b.removeEventListener('pointerdown', down); b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
      b.removeEventListener('click', click, true); b.removeEventListener('wheel', wheel); b.removeEventListener('scroll', scroll);
      window.removeEventListener('pointerdown', elsewhere, true); window.removeEventListener('keydown', elsewhere, true);
    };
  }, [count, loop]); // eslint-disable-line react-hooks/exhaustive-deps
  // Wert von außen: Rad nachstellen, ohne etwas zu melden – nie, solange es läuft
  useLayoutEffect(() => { if (api.current && !api.current.busy()) api.current.set(index); }, [index]);
  useLayoutEffect(() => { api.current?.mark(); }); // beim Neuzeichnen setzt React die Hervorhebung auf den gemeldeten Wert, das Rad kann schon weiter sein
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !api.current) return;
    const at = api.current.at();
    const s = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 5, PageUp: -5, Home: -at, End: count - 1 - at } as Record<string, number>)[e.key];
    if (s === undefined) return;
    e.preventDefault();
    if (s) api.current.by(s, false);
  };
  return { box, key, by: (rows: number) => api.current?.by(rows, true), at: () => api.current?.at() ?? index };
}

/**
 * A449: Räder in langen Listen (Training, seit A453 auch Ziele, Energieziel und Skalen im Workbook) sind gesperrt, bis man sie antippt. Gesperrt rollt Wischen und Mausrad die Liste. Entsperrt ist immer nur
 * eines; es sperrt sich wieder, sobald man woanders tippt, die Liste rollt oder 5 Sekunden nichts dreht. Pfeiltasten gehen immer.
 */
export const GUARD_MS = 5000;
/** A453: steht einmal in jedem langen Fenster mit gesperrten Rädern (Ziele, Energieziel, Skalen im Workbook) */
export const GUARD_HINT = 'Räder erst antippen, dann drehen – so verstellt sich beim Scrollen nichts.';
function useGuard(on: boolean, value: number) {
  const [armed, setArmed] = useState(false); const lock = useRef(on); lock.current = on && !armed;
  const el = useRef<HTMLDivElement>(null); const last = useRef(0); const seen = useRef(value); if (seen.current !== value) { seen.current = value; last.current = Date.now(); }
  useEffect(() => {
    if (!on || !armed) return; last.current = Date.now(); const off = () => { lock.current = true; setArmed(false); };
    const out = (e: Event) => { if (!(e.target instanceof Node && el.current?.contains(e.target))) off(); }; const use = () => { last.current = Date.now(); };
    const t = window.setInterval(() => { if (Date.now() - last.current > GUARD_MS && !el.current?.querySelector('input')) off(); }, 500); const w = el.current;
    window.addEventListener('pointerdown', out, true); window.addEventListener('scroll', out, true); w?.addEventListener('pointermove', use); w?.addEventListener('wheel', use, { passive: true });
    return () => { window.clearInterval(t); window.removeEventListener('pointerdown', out, true); window.removeEventListener('scroll', out, true); w?.removeEventListener('pointermove', use); w?.removeEventListener('wheel', use); };
  }, [on, armed]);
  const win = (focus: () => void) => ({ ref: el, ...(on ? { title: armed ? undefined : 'Antippen, dann drehen', onClickCapture: (e: { stopPropagation: () => void }) => { if (!lock.current) return; e.stopPropagation(); lock.current = false; setArmed(true); focus(); } } : {}) });
  return { armed, lock, win };
}

export function Wheel(props: { label: string; values: number[]; value: number; format: (v: number) => string; onChange: (v: number) => void; autoFocus?: boolean; short?: boolean; /** A449 (Enrico 21.12. 18:46 „Oft kommt man dabei auf die Scrollräder … Das darf nicht passieren“): erst antippen, dann drehen */ guard?: boolean;
  /** Mitte antippen (oder eine Ziffer tippen) öffnet das Zahlenfeld – auch für Werte zwischen den Rasten (Enrico 17.12. 05:46) */ type?: { max: number; now?: string; done: (v: number) => void } }) {
  const { values, value, format, type } = props;
  const [text, setText] = useState<string | null>(null);
  const dropped = useRef(false); // Esc: das Feld verliert beim Verschwinden den Fokus – dann nichts übernehmen
  const index = Math.max(0, values.indexOf(value));
  const loop = roundTrip(values); const n = values.length;
  const { armed, lock, win } = useGuard(!!props.guard, value);
  const { box, key, by, at } = useSpin(n, index, (i) => props.onChange(values[i]!), loop, lock);
  const bad = !!text && !!type && typedNumber(text, 0.01, type.max) === null;
  const finish = (back: boolean) => { if (dropped.current) { dropped.current = false; return; } const n = text && type ? typedNumber(text, 0.01, type.max) : null; setText(null); if (n !== null) type!.done(n); if (back) box.current?.focus({ preventScroll: true }); };
  return (
    <div className={`wheel${props.short ? ' wheel--short' : ''}${props.guard ? (armed ? ' is-armed' : ' is-locked') : ''}`}>
      <span className="wheel__label" aria-hidden="true">{props.label}</span>
      <div className={type ? 'wheel__win wheel__win--type' : 'wheel__win'} {...win(() => box.current?.focus({ preventScroll: true }))}>
        <div ref={box} className="wheel__band" role="spinbutton" tabIndex={0} data-first={props.autoFocus ? '' : undefined} aria-label={props.label} aria-valuemin={values[0]} aria-valuemax={values.at(-1)} aria-valuenow={value} aria-valuetext={format(value)} onKeyDown={(e) => { if (type && /^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setText(e.key); } else if (type && e.key === 'Enter') { e.preventDefault(); setText(''); } else key(e); }}>
          {(loop ? [...values, ...values, ...values] : values).map((v, k) => (
            <div key={k} className={k % n === index ? 'wheel__item is-on' : 'wheel__item'} aria-hidden="true" onClick={() => { const d = k - at() - (loop ? n : 0); if (d) by(d); else if (type) setText(''); }}>{format(v)}</div>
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
