import { useEffect, useRef } from 'react';
import { type PageFrame, onWindow, toPage, topHit, zoomOf } from './deskDrag';
import type { DragWhat, Hit } from './deskDragTypes';
import { PROBE } from './probe';

/**
 * A484 (F-286, Z1): Die Fenster stimmen sich beim Ziehen ab. Solange die Maustaste gedrückt ist, bekommt nur das
 * Startfenster die Bewegung, auch über anderen Fenstern. Es meldet die Stelle auf dem Bildschirm; jeder andere Desk
 * rechnet sie um und antwortet, ob sie bei ihm liegt. Das Startfenster wählt den obersten, nur der zeigt die Andock-Anzeige.
 */
type Msg =
  | { t: 'at'; key: string; from: string; what: DragWhat; sx: number; sy: number; pick: string | null; n?: number }
  | { t: 'hit'; key: string; win: string; hit: Hit | null; inside: boolean; focus: number; why?: string; n?: number }
  | { t: 'drop'; key: string; win: string; what: DragWhat; sx: number; sy: number }
  | { t: 'off'; key: string };
const CHANNEL = PROBE ? 'esource.deskdrag.test' : 'esource.deskdrag';
const EMBEDDED = typeof window !== 'undefined' && window.self !== window.top;
const frame = (): PageFrame => window;

/** A487: 'wait' = der andere Desk hat noch nicht geantwortet, das Ergebnis kommt über `late`. */
export type FarDrop = 'done' | 'none' | 'wait';
/** So lange darf die Antwort nach dem Loslassen brauchen (gemessen: bis 0,6 s, wenn der Rechner viel zu tun hat). */
export const LATE_MS = 1000;

type Seen = { win: string; hit: Hit | null; focus: number; why?: string; n?: number };
interface Run {
  key: string;
  what: DragWhat;
  sx: number;
  sy: number;
  pick: string | null;
  /** laufende Nummer der gemeldeten Stelle; eine Antwort mit kleinerer Nummer gilt einer früheren */
  n: number;
  hits: Map<string, Seen>;
  /** letzte beantwortete Nummer je Desk, auch wenn die Stelle nicht bei ihm liegt */
  seen: Map<string, number>;
}
/** Gilt die Antwort der letzten Stelle? Fenster mit älterer Fassung schicken keine Nummer. */
export const fresh = (h: { n?: number }, n: number): boolean => h.n === undefined || h.n >= n;

export interface DeskDragTarget {
  /** Stelle prüfen (Koordinaten dieser Seite). */
  hit: (what: DragWhat, x: number, y: number) => Hit | null;
  /** Andock-Anzeige setzen oder entfernen. */
  show: (d: { what: DragWhat; x: number; y: number; hit: Hit | null } | null) => void;
  drop: (what: DragWhat, x: number, y: number) => void;
  /** A486: Warum dieser Desk das Gezogene in der gezeigten Ansicht nicht aufnimmt. */
  why?: (what: DragWhat) => string | undefined;
  /** A487: Wie viele andere Desks offen sind. Haben alle geantwortet, steht das Ergebnis fest. */
  others?: () => number;
}

export function useDeskDrag(win: string, target: DeskDragTarget) {
  const ref = useRef(target);
  ref.current = target;
  const ch = useRef<BroadcastChannel | null>(null);
  const run = useRef<Run | null>(null);
  /** A487: losgelassen, aber die Antwort des anderen Desks steht noch aus */
  const late = useRef<{ r: Run; end: (far: 'done' | 'none') => void; timer: number } | null>(null);
  const why = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (EMBEDDED || typeof BroadcastChannel === 'undefined') return;
    const c = new BroadcastChannel(CHANNEL);
    ch.current = c;
    let focus = document.hasFocus() ? Date.now() : 0;
    let rel: { x: number; y: number } | null = null;
    let shown = '';
    let timer = 0;
    const onFocus = () => (focus = Date.now());
    // Echte Lage der Seite im Fenster (Titelleiste, Adressleiste, Entwicklerwerkzeuge) an jedem Mausereignis messen
    const onMouse = (e: PointerEvent) => {
      const z = zoomOf(window);
      if (e.isTrusted) rel = { x: e.screenX - window.screenX - e.clientX * z, y: e.screenY - window.screenY - e.clientY * z };
    };
    const onResize = () => (rel = null);
    const clear = () => {
      window.clearTimeout(timer);
      if (shown) ref.current.show(null);
      shown = '';
    };
    c.onmessage = (e: MessageEvent<Msg>) => {
      const m = e.data;
      if (!m || typeof m.key !== 'string') return;
      if (m.t === 'hit') {
        const w = late.current;
        if (w?.r.key === m.key) {
          if (!fresh(m, w.r.n)) return;
          w.r.seen.set(m.win, w.r.n);
          if (m.inside) w.r.hits.set(m.win, m);
          else w.r.hits.delete(m.win);
          // Liegen Desks übereinander, zählt der oberste: auf alle warten, die zuletzt darunter lagen
          if ((w.r.hits.size && [...w.r.hits.values()].every((h) => fresh(h, w.r.n))) || all(w.r)) settle();
          return;
        }
        const r = run.current;
        if (!r || r.key !== m.key) return;
        r.seen.set(m.win, m.n ?? r.n);
        if (m.inside) r.hits.set(m.win, m);
        else r.hits.delete(m.win);
        const pick = topHit(r.hits.values())?.win ?? null;
        if (pick !== r.pick) {
          r.pick = pick;
          post(r);
        }
        return;
      }
      if (m.t === 'off') return clear();
      if (m.t === 'at') {
        if (m.from === win) return;
        const p = document.visibilityState === 'hidden' ? null : toPage(window, m.sx, m.sy, rel);
        const hit = p ? ref.current.hit(m.what, p.x, p.y) : null;
        c.postMessage({ t: 'hit', key: m.key, win, hit, inside: !!p, focus, why: hit?.ok ? undefined : ref.current.why?.(m.what), n: m.n } satisfies Msg);
        if (!p || m.pick !== win) return clear();
        shown = m.key;
        ref.current.show({ what: m.what, x: p.x, y: p.y, hit });
        // Startfenster geschlossen oder abgestürzt: Anzeige nicht stehen lassen
        window.clearTimeout(timer);
        timer = window.setTimeout(clear, 8000);
        return;
      }
      clear();
      const p = m.win === win ? toPage(window, m.sx, m.sy, rel) : null;
      if (p) ref.current.drop(m.what, p.x, p.y);
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('pointermove', onMouse, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(late.current?.timer);
      late.current = null;
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pointermove', onMouse);
      window.removeEventListener('resize', onResize);
      c.close();
      ch.current = null;
    };
  }, [win]); // eslint-disable-line react-hooks/exhaustive-deps
  const post = (r: NonNullable<typeof run.current>) => ch.current?.postMessage({ t: 'at', key: r.key, from: win, what: r.what, sx: r.sx, sy: r.sy, pick: r.pick, n: r.n } satisfies Msg);
  const all = (r: Run): boolean => {
    const n = ref.current.others?.();
    return n !== undefined && [...r.seen.values()].filter((x) => x >= r.n).length >= n;
  };
  /** Abschließen: der gewählte Desk nimmt es, oder es geht dort nicht. */
  const finish = (r: Run): 'done' | 'none' => {
    const h = topHit(r.hits.values());
    why.current = h?.why;
    const ok = !!h?.hit?.ok;
    ch.current?.postMessage((ok ? { t: 'drop', key: r.key, win: h.win, what: r.what, sx: r.sx, sy: r.sy } : { t: 'off', key: r.key }) satisfies Msg);
    return ok ? 'done' : 'none';
  };
  const settle = () => {
    const w = late.current;
    if (!w) return;
    window.clearTimeout(w.timer);
    late.current = null;
    w.end(finish(w.r));
  };
  const off = () => {
    if (run.current) ch.current?.postMessage({ t: 'off', key: run.current.key } satisfies Msg);
    run.current = null;
  };
  return {
    /** Bewegung melden. true = die Maus ist außerhalb dieses Fensters. */
    move: (what: DragWhat, e: PointerEvent): boolean => {
      if (!ch.current || onWindow(frame(), e.screenX, e.screenY)) {
        off();
        return false;
      }
      run.current ??= { key: `${win}:${Date.now()}`, what, sx: 0, sy: 0, pick: null, n: 0, hits: new Map(), seen: new Map() };
      Object.assign(run.current, { sx: e.screenX, sy: e.screenY, n: run.current.n + 1 });
      post(run.current);
      return true;
    },
    /**
     * Loslassen. 'done' = ein anderer Desk nimmt es, 'none' = dort geht es nicht oder kein Desk darunter.
     * A487: Hat für die letzte Stelle noch kein Desk geantwortet, 'wait' – `end` bekommt das Ergebnis. Vorher hieß es
     * dann „Hier geht es nicht“, obwohl das Ziel stimmte (WebKit, Antwort 0,57 s nach dem Loslassen).
     */
    drop: (end: (far: 'done' | 'none') => void): FarDrop => {
      const r = run.current;
      run.current = null;
      why.current = undefined;
      if (!r) return 'none';
      const h = topHit(r.hits.values());
      if ((h && fresh(h, r.n)) || all(r)) return finish(r);
      settle(); // ein noch wartendes Loslassen zuerst abschließen
      late.current = { r, end, timer: window.setTimeout(settle, LATE_MS) };
      return 'wait';
    },
    off,
    /** Grund des Ziels nach einem „none“ – steht in der Meldung am Griff. */
    why: () => why.current,
  };
}
