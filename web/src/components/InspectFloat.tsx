/**
 * A467 (F-200, Doc A466): „Untersuchen“ als schwebendes Fenster – ein Reiter je untersuchtem Portal, frei verschiebbar und
 * in der Größe änderbar (Maus und Pfeiltasten) wie das Fenster mit ES-zen. Die Main Stage bleibt frei (`floatRect`).
 * NF-03: nicht-modaler Dialog, X oben links, Esc schließt.
 */
import { type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { FLOAT_MIN, type InspectPrefs, type Rect, floatRect } from '../workspace/inspectPlace';
import { devColorVars } from '../workspace/dev';
import { INSPECT_TEXT as T } from '../workspace/terms';
import type { PanelMeta } from '../workspace/types';
import { Icon } from './Icon';
import { focusShown } from './Overflow';

const same = (a: Rect | null, b: Rect | null) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

/** Lage der sichtbaren Main Stage auf dem Bildschirm; wird nach jedem Zeichnen nachgemessen. */
function useStageRect(on: boolean): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  const last = useRef<Rect | null>(null);
  const read = () => {
    const el = on ? [...document.querySelectorAll<HTMLElement>('main .win--stage')].find((e) => !e.closest('.is-back') && e.getClientRects().length) : undefined;
    const b = el?.getBoundingClientRect();
    const next = b ? { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) } : null;
    // Nur bei echter Änderung melden: Der Aufruf nach jedem Zeichnen riefe sich sonst selbst immer wieder auf
    if (same(last.current, next)) return;
    last.current = next;
    setRect(next);
  };
  const ref = useRef(read);
  ref.current = read;
  useLayoutEffect(() => read());
  useLayoutEffect(() => {
    const f = () => ref.current();
    window.addEventListener('resize', f);
    window.addEventListener('transitionend', f);
    return () => (window.removeEventListener('resize', f), window.removeEventListener('transitionend', f));
  }, []);
  return rect;
}

/** Wo das Fenster gerade liegt; null = neben der Main Stage ist kein Platz. */
export function useFloatRect(prefs: InspectPrefs, on: boolean): Rect | null {
  const stage = useStageRect(on);
  return on ? floatRect(prefs, window.innerWidth, window.innerHeight, stage) : null;
}

const STEP = 20;

export function InspectFloat({ rect: r, tabs, front, onFront, onCloseTab, onClose, onRect, say, children }: {
  rect: Rect;
  /** untersuchte Portale, je eines ein Reiter */
  tabs: PanelMeta[];
  front: string;
  onFront: (id: string) => void;
  onCloseTab: (id: string) => void;
  onClose: () => void;
  onRect: (r: Rect) => void;
  say: (t: string) => void;
  children: ReactNode;
}) {
  const drag = useRef<{ id: number; px: number; py: number; from: Rect; size: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const start = (size: boolean) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (!size && (e.target as HTMLElement).closest('button:not(.inspwin__grip)'))) return;
    drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, from: r, size };
    e.currentTarget.setPointerCapture(e.pointerId);
    // Über einer Seite kämen die Bewegungen sonst dort an
    document.body.classList.add('gesture');
    setBusy(true);
  };
  const by = (from: Rect, dx: number, dy: number, size: boolean): Rect =>
    size
      ? { ...from, w: Math.max(FLOAT_MIN.w, Math.min(from.w + dx, window.innerWidth - from.x - 8)), h: Math.max(FLOAT_MIN.h, Math.min(from.h + dy, window.innerHeight - from.y - 8)) }
      : { ...from, x: Math.max(8, Math.min(from.x + dx, window.innerWidth - from.w - 8)), y: Math.max(8, Math.min(from.y + dy, window.innerHeight - from.h - 8)) };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d && d.id === e.pointerId) onRect(by(d.from, e.clientX - d.px, e.clientY - d.py, d.size));
  };
  const end = () => {
    if (!drag.current) return;
    drag.current = null;
    document.body.classList.remove('gesture');
    setBusy(false);
  };
  useLayoutEffect(() => () => void (drag.current && document.body.classList.remove('gesture')), []);
  const arrows = (size: boolean) => (e: KeyboardEvent) => {
    const k = e.shiftKey ? STEP * 5 : STEP;
    const d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const next = by(r, d[0], d[1], size);
    onRect(next);
    say(size ? T.sized(next.w, next.h) : T.moved(next.x, next.y));
  };
  const drags = { onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end };
  const tabKey = (i: number) => (e: KeyboardEvent<HTMLElement>) => {
    const n = tabs.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    onFront(tabs[to].id);
    focusShown(e.currentTarget.closest('[role="tablist"]')?.querySelectorAll<HTMLElement>('[role="tab"]')[to]);
  };
  return (
    <section
      className={busy ? 'inspwin is-busy' : 'inspwin'}
      style={{ left: r.x, top: r.y, width: r.w, height: r.h, ...devColorVars(tabs.find((m) => m.id === front)?.devView?.color) } as CSSProperties}
      role="dialog"
      aria-label={T.window}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
    >
      <header className="inspwin__head" onPointerDown={start(false)} {...drags}>
        <button type="button" className="inspwin__x" onClick={onClose} title={T.windowClose} aria-label={T.windowClose}>
          <Icon name="close" size={14} />
        </button>
        <button type="button" className="inspwin__grip" onKeyDown={arrows(false)} title={T.windowGrip} aria-label={T.windowGrip}>⠿</button>
        <strong>{T.slot(tabs.find((m) => m.id === front)?.name ?? '')}</strong>
      </header>
      {tabs.length > 1 && (
        <div className="inspwin__tabs" role="tablist" aria-label={T.windowTabs}>
          {tabs.map((m, i) => (
            <span key={m.id} role="presentation">
              <button type="button" role="tab" aria-selected={m.id === front} tabIndex={m.id === front ? 0 : -1} onClick={() => onFront(m.id)} onKeyDown={tabKey(i)}>{m.name}</button>
              <button type="button" onClick={() => onCloseTab(m.id)} title={T.closeOf(m.name)} aria-label={T.closeOf(m.name)}>×</button>
            </span>
          ))}
        </div>
      )}
      <div className="inspwin__body">{children}</div>
      <button type="button" className="zenwin__size" onPointerDown={start(true)} {...drags} onKeyDown={arrows(true)} title={T.windowSize} aria-label={T.windowSize}>
        <span aria-hidden="true" />
      </button>
    </section>
  );
}
