/**
 * A413 (Enrico 20.12. 12:11 „Übungen müssen im Plan per Drag & Drop verschiebbar sein. Auch innerhalb der Maske, wenn man im Training ist“):
 * Sortieren am Griff – mit Maus, Finger und Stift (Pointer-Ereignisse; das alte HTML-Ziehen ging auf dem iPhone nicht und griff in Eingabefelder).
 * Tastatur: Griff fokussieren, Pfeil hoch/runter verschiebt um einen Platz, der Fokus bleibt am Griff.
 * Die Liste trägt `data-sortlist`, jede Zeile `data-sort="<id>"`. Während des Ziehens scrollt das Fenster am Rand mit.
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';

export type DragState = { id: string; from: number; to: number } | null;

const scrollerOf = (el: HTMLElement): HTMLElement | null => {
  for (let x = el.parentElement; x; x = x.parentElement) { const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x; }
  return null;
};

export function useDragSort(onMove: (id: string, to: number) => void) {
  const [drag, setDrag] = useState<DragState>(null);
  const stop = useRef<() => void>(() => undefined);
  useEffect(() => () => stop.current(), []);
  const begin = (id: string, ev: React.PointerEvent<HTMLElement>) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const handle = ev.currentTarget; const list = handle.closest<HTMLElement>('[data-sortlist]'); if (!list) return;
    ev.preventDefault();
    const rows = () => [...list.querySelectorAll<HTMLElement>(':scope > [data-sort]')];
    const from = rows().findIndex((r) => r.dataset.sort === id); if (from < 0) return;
    let to = from; let y = ev.clientY; let raf = 0;
    const box = scrollerOf(list);
    const where = () => {
      const l = rows(); let at = l.length;
      for (let i = 0; i < l.length; i++) { const r = l[i]!.getBoundingClientRect(); if (y < r.top + r.height / 2) { at = i; break; } }
      const pos = at > from ? at - 1 : at; if (pos !== to) { to = pos; setDrag({ id, from, to }); }
    };
    const tick = () => {
      const top = box ? box.getBoundingClientRect().top : 0; const bottom = box ? box.getBoundingClientRect().bottom : window.innerHeight;
      const d = y < top + 56 ? -10 : y > bottom - 56 ? 10 : 0;
      if (d) { if (box) box.scrollTop += d; else window.scrollBy(0, d); where(); }
      raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => { y = e.clientY; where(); };
    const end = (keep: boolean) => { cancelAnimationFrame(raf); handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', cancel); stop.current = () => undefined; setDrag(null); if (keep && to !== from) onMove(id, to); };
    const up = () => end(true); const cancel = () => end(false);
    try { handle.setPointerCapture(ev.pointerId); } catch { /* ohne Capture geht es trotzdem */ }
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', cancel);
    stop.current = () => end(false);
    setDrag({ id, from, to }); raf = requestAnimationFrame(tick);
  };
  /** Klassen für eine Zeile: gezogen, bzw. Linie, wo sie landet */
  const rowClass = (id: string, i: number): string => {
    if (!drag) return ''; if (drag.id === id) return ' is-drag';
    if (drag.to === drag.from) return '';
    if (drag.to < drag.from && i === drag.to) return ' is-drop-before';
    if (drag.to > drag.from && i === drag.to) return ' is-drop-after';
    return '';
  };
  return { drag, begin, rowClass };
}

/** Griff zum Ziehen; Pfeil hoch/runter verschiebt per Tastatur. `name` für den Vorlesetext. */
export function Grip(props: { id: string; name: string; index: number; count: number; begin: (id: string, ev: React.PointerEvent<HTMLElement>) => void; onMove: (id: string, to: number) => void }) {
  const key = (ev: React.KeyboardEvent<HTMLButtonElement>) => {
    const to = ev.key === 'ArrowUp' ? props.index - 1 : ev.key === 'ArrowDown' ? props.index + 1 : null;
    if (to === null) return; ev.preventDefault(); if (to < 0 || to >= props.count) return;
    props.onMove(props.id, to);
    window.setTimeout(() => document.querySelector<HTMLElement>(`[data-sort="${CSS.escape(props.id)}"] .grip`)?.focus(), 0);
  };
  return (
    <button type="button" className="round grip" aria-label={`${props.name} verschieben, Platz ${props.index + 1} von ${props.count}: Pfeil hoch oder runter`} title="Ziehen zum Verschieben (oder Pfeiltasten hoch/runter)"
      onPointerDown={(ev) => props.begin(props.id, ev)} onKeyDown={key} onClick={(ev) => ev.preventDefault()}>
      <Icon name="dragMove" size={18} />
    </button>
  );
}
