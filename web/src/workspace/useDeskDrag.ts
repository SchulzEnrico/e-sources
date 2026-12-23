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
  | { t: 'at'; key: string; from: string; what: DragWhat; sx: number; sy: number; pick: string | null }
  | { t: 'hit'; key: string; win: string; hit: Hit | null; inside: boolean; focus: number; why?: string }
  | { t: 'drop'; key: string; win: string; what: DragWhat; sx: number; sy: number }
  | { t: 'off'; key: string };
const CHANNEL = PROBE ? 'esource.deskdrag.test' : 'esource.deskdrag';
const EMBEDDED = typeof window !== 'undefined' && window.self !== window.top;
const frame = (): PageFrame => window;

export interface DeskDragTarget {
  /** Stelle prüfen (Koordinaten dieser Seite). */
  hit: (what: DragWhat, x: number, y: number) => Hit | null;
  /** Andock-Anzeige setzen oder entfernen. */
  show: (d: { what: DragWhat; x: number; y: number; hit: Hit | null } | null) => void;
  drop: (what: DragWhat, x: number, y: number) => void;
  /** A486: Warum dieser Desk das Gezogene in der gezeigten Ansicht nicht aufnimmt. */
  why?: (what: DragWhat) => string | undefined;
}

export function useDeskDrag(win: string, target: DeskDragTarget) {
  const ref = useRef(target);
  ref.current = target;
  const ch = useRef<BroadcastChannel | null>(null);
  const run = useRef<{ key: string; what: DragWhat; sx: number; sy: number; pick: string | null; hits: Map<string, { win: string; hit: Hit | null; focus: number; why?: string }> } | null>(null);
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
        const r = run.current;
        if (!r || r.key !== m.key) return;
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
        c.postMessage({ t: 'hit', key: m.key, win, hit, inside: !!p, focus, why: hit?.ok ? undefined : ref.current.why?.(m.what) } satisfies Msg);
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
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pointermove', onMouse);
      window.removeEventListener('resize', onResize);
      c.close();
      ch.current = null;
    };
  }, [win]); // eslint-disable-line react-hooks/exhaustive-deps
  const post = (r: NonNullable<typeof run.current>) => ch.current?.postMessage({ t: 'at', key: r.key, from: win, what: r.what, sx: r.sx, sy: r.sy, pick: r.pick } satisfies Msg);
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
      run.current ??= { key: `${win}:${Date.now()}`, what, sx: 0, sy: 0, pick: null, hits: new Map() };
      Object.assign(run.current, { sx: e.screenX, sy: e.screenY });
      post(run.current);
      return true;
    },
    /** Loslassen. 'done' = ein anderer Desk nimmt es, 'none' = dort geht es nicht oder kein Desk darunter. */
    drop: (): 'done' | 'none' => {
      const r = run.current;
      // Der Main Desk hat die Kennung '' – darum auf null prüfen, nicht auf „leer“
      const h = r && r.pick !== null ? r.hits.get(r.pick) : null;
      why.current = h?.why;
      if (!r || !h?.hit?.ok) {
        off();
        return 'none';
      }
      ch.current?.postMessage({ t: 'drop', key: r.key, win: h.win, what: r.what, sx: r.sx, sy: r.sy } satisfies Msg);
      off();
      return 'done';
    },
    off,
    /** Grund des Ziels nach einem „none“ – steht in der Meldung am Griff. */
    why: () => why.current,
  };
}
