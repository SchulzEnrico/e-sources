/**
 * V168 (Enrico 17:50: „Das Logo darf nicht durch Teile des Inhalts durchscheinen“): ES-Zeichen nur in der wirklich
 * freien Fläche. Das Bauteil misst im Elternelement, wo der sichtbare Inhalt endet (z. B. Kanban-Spalten eines leeren
 * Boards), und legt das Zeichen mittig in den Rest darunter. Ist dort kein Platz (z. B. Eisenhower-Quadranten füllen
 * alles), erscheint es gar nicht. Ersetzt das feste Hintergrund-Zeichen aus V162 hinter leeren Sheets.
 */
import { type RefObject, useLayoutEffect, useRef, useState } from 'react';

const GAP = 16; // Abstand zum Inhalt und zum unteren Rand (Rollbalken)
const MIN = 72; // kleiner als das wirkt das Zeichen wie ein Fleck – dann lieber keins
const MAX = 220;

/** Unterkante des sichtbaren Inhalts in `box` (ohne das Zeichen selbst und ohne Rahmen/Rollflächen, die fast alles füllen). */
export function contentBottom(box: HTMLElement, skip: Element): number {
  const r = box.getBoundingClientRect();
  let bottom = r.top;
  for (const d of Array.from(box.querySelectorAll<HTMLElement>('*'))) {
    if (d === skip || skip.contains(d)) continue;
    const b = d.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    if (b.height >= r.height * 0.85) continue;
    if (b.bottom <= r.top || b.top >= r.bottom) continue;
    const cs = getComputedStyle(d);
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
    bottom = Math.max(bottom, Math.min(b.bottom, r.bottom));
  }
  return bottom - r.top;
}

/** Freie Fläche → Lage und Größe des Zeichens; `null`, wenn zu wenig Platz ist. */
export function markBox(width: number, height: number, used: number): { top: number; size: number } | null {
  const top = used > 0 ? used + GAP : 0;
  const avail = height - top - GAP;
  const size = Math.min(width * 0.42, MAX, avail);
  return size >= MIN ? { top, size } : null;
}

/**
 * V190 (Enrico 11:37, global: „Das Hintergrund-Logo soll immer aufgeführt sein, wenn die Ansicht noch leer ist. Sobald
 * sich etwas im Fenster befindet, soll das ES-Logo verschwinden“ – leer heißt: keine Einträge, leere Felder oder
 * Spalten zählen nicht): Das Zeichen steht groß in der Mitte der leeren Ansicht, als Ebene hinter Feldern und Leisten.
 * Wer es einsetzt, zeigt es nur, solange die Ansicht keine Einträge hat. Ersetzt das Messen der freien Fläche aus V168.
 */
export function FreeMark() {
  const ref = useRef<HTMLSpanElement>(null);
  // V228: Zeichen unter der Mitte des Pads (der Bildschirmmitte, wenn das Pad den Desk füllt)
  useCenterOnPad(ref, (me) => Math.min(me.getBoundingClientRect().width * 0.42, 220), []);
  return <span ref={ref} className="esmark esmark--bg" aria-hidden="true" />;
}

/** Wie weit `want` sich verschieben lässt, ohne dass etwas der Breite `inner` aus `outer` (mit Rand) herausragt. */
export function centerShift(want: number, outer: number, inner: number, edge = 12): number {
  const room = Math.max(0, (outer - inner) / 2 - edge);
  return Math.round(Math.max(-room, Math.min(room, want)));
}

/**
 * V228 (Enrico 01.12. 09:46/09:5x „alle Elemente mittig wie der Rest“): Zeichen, Leiste und Hinweis eines leeren Sheets
 * richten sich an der Mitte des ganzen Pads aus – nicht an der Fläche neben der Notizliste. Füllt das Pad den Desk,
 * stehen sie damit unter der Uhr. Sie rücken nur so weit, wie in ihrer Fläche Platz ist (nie unter die Liste).
 * Setzt `--cx` am Element; CSS verschiebt damit Hintergrund bzw. Kinder.
 */
export function useCenterOnPad(ref: RefObject<HTMLElement | null>, widthOf: (me: HTMLElement) => number, deps: unknown[]) {
  useLayoutEffect(() => {
    const me = ref.current;
    const host = me?.parentElement;
    const pad = me?.closest<HTMLElement>('.pad');
    if (!me || !host || !pad) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = host.getBoundingClientRect();
        const p = pad.getBoundingClientRect();
        me.style.setProperty('--cx', `${centerShift(p.left + p.width / 2 - (h.left + h.width / 2), h.width, widthOf(me))}px`);
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    ro.observe(pad);
    measure();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * V170 (offen aus V168, Bilder Enrico 18:01/18:02: Zeichen im leeren Tab fehlte trotz Platz): Das Zeichen im leeren Tab
 * steht im Fluss über Name und Leiste und füllt die freie Höhe (bis 292 px). Vorher blendete eine Container-Abfrage
 * („Höhe ≤ 300 px“) es aus – sie rechnete mit der Innenhöhe nach einem Abstand, der sich nach dem ganzen Desk richtete,
 * und traf so auch Portale mit genug Platz; mit mehr Rädern schrumpfte es zudem auf 28 px. Jetzt entscheidet die
 * wirklich freie Höhe: unter FLOW_MIN bleibt der Platz leer (unsichtbar, damit nichts springt), sonst ist es da.
 */
export const FLOW_MIN = 48;
export function flowShows(height: number): boolean {
  return height >= FLOW_MIN;
}

export function FlowMark() {
  const ref = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(true);
  useLayoutEffect(() => {
    const me = ref.current;
    if (!me) return;
    const measure = () => setOn(flowShows(me.getBoundingClientRect().height));
    const ro = new ResizeObserver(measure);
    ro.observe(me);
    measure();
    return () => ro.disconnect();
  }, []);
  return <span ref={ref} className={on ? 'esmark esmark--flow' : 'esmark esmark--flow is-off'} aria-hidden="true" />;
}

/**
 * F-241 (V171): freie Fläche eines leeren Sheets mit Zeichen **und** Leiste (wie der leere Tab, NF-08). Misst wie
 * FreeMark, wo der Inhalt endet, und füllt den Rest darunter: oben das Zeichen (FlowMark, nie hinter Inhalt), darunter
 * die Kinder (Leiste, Hinweis). Reicht der Rest nicht für die Leiste (`min`), bleibt die Fläche leer.
 */
export function FreeArea({ children, min = 120, mark = true }: { children: React.ReactNode; min?: number; /** V190: Zeichen hier (false = es steht als FreeMark groß dahinter) */ mark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const me = ref.current;
    const host = me?.parentElement;
    if (!me || !host) return;
    let raf = 0;
    let last = -2;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = host.getBoundingClientRect();
        const used = contentBottom(host, me);
        const t = used > 0 ? used + GAP : 0;
        const next = r.height - t - GAP >= min ? t : -1;
        if (next !== last) {
          last = next;
          setTop(next < 0 ? null : next);
        }
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    for (const c of Array.from(host.children)) if (c !== me) ro.observe(c);
    const mo = new MutationObserver((recs) => {
      if (recs.every((x) => me.contains(x.target))) return; // eigene Änderungen (Räder drehen) nicht messen
      measure();
    });
    mo.observe(host, { childList: true, subtree: true });
    measure();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
    };
  }, [min]);
  // V228: Leiste und Hinweis unter der Mitte des Pads (siehe useCenterOnPad)
  // Breite des Sichtbaren: je Kind die breiteste Zeile darin (die Leiste selbst ist so breit wie die Fläche)
  const w = (e: Element): number => (e.children.length ? Math.max(...Array.from(e.children).map((c) => c.getBoundingClientRect().width)) : e.getBoundingClientRect().width);
  useCenterOnPad(ref, (me) => Math.max(0, ...Array.from(me.children).map(w)), [top]);
  return (
    <div ref={ref} className={top === null ? 'esfree is-off' : 'esfree'} style={top === null ? undefined : { top, bottom: GAP }}>
      {top !== null && (
        <>
          {mark && <FlowMark />}
          {children}
        </>
      )}
    </div>
  );
}
