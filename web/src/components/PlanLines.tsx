/** A535, seit A537 eigener Baustein: Trennlinien im kleinen Bild, ziehen oder Pfeiltasten. Plan eines Case und Stammplatz nutzen dieselben */
import { type KeyboardEvent, type PointerEvent as RPointer, type RefObject } from 'react';
import * as E from '../workspace/planEdit';
import { PLAN_EDIT_TEXT as T } from '../workspace/terms';
import * as Tr from '../workspace/tree';

const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
/** `onDraw` zeigt den Zwischenstand, `onDone` übernimmt ihn, `from` ist der Baum vor dem Ziehen */
export function PlanLines(p: { tree: Tr.Node; num: (id: string) => number; pic: RefObject<HTMLDivElement | null>; onDraw: (t: Tr.Node) => void; onDone: (t: Tr.Node, from: Tr.Node) => void }) {
  const rects = Tr.rects(p.tree);
  const pull = (l: E.Line) => (e: RPointer<HTMLElement>) => {
    if (e.button !== 0) return; e.preventDefault(); e.currentTarget.focus(); const b = p.pic.current!.getBoundingClientRect(); const s = l.edge === 'right' ? e.clientX : e.clientY; const from = p.tree; let now = from; const id = e.pointerId;
    const move = (m: PointerEvent) => { if (m.pointerId !== id) return; now = E.moveEdge(from, l, l.edge === 'right' ? (m.clientX - s) / b.width : (m.clientY - s) / b.height); p.onDraw(now); };
    const off = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); };
    const up = (u: PointerEvent) => { if (u.pointerId !== id) return; off(); if (now !== from) p.onDone(now, from); }; const cancel = () => { off(); p.onDraw(from); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  };
  const key = (l: E.Line) => (e: KeyboardEvent) => { const d: Record<string, number> = l.edge === 'right' ? { ArrowLeft: -0.05, ArrowRight: 0.05 } : { ArrowUp: -0.05, ArrowDown: 0.05 }; const v = d[e.key]; if (!v) return; e.preventDefault(); e.stopPropagation(); p.onDone(E.moveEdge(p.tree, l, v), p.tree); };
  return <>{E.lines(p.tree).map((l) => { const r = rects.get(l.leaf)!; const v = l.edge === 'right'; return (
    <span key={`${l.leaf}-${l.edge}`} role="separator" tabIndex={0} className={`planed__line${v ? '' : ' is-flat'}`} aria-orientation={v ? 'vertical' : 'horizontal'} aria-label={T.line(p.num(l.leaf), v)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((v ? r.x + r.w : r.y + r.h) * 100)}
      style={v ? { left: pc(l.x), top: pc(l.y), height: pc(l.len) } : { left: pc(l.x), top: pc(l.y), width: pc(l.len) }} onPointerDown={pull(l)} onKeyDown={key(l)} />
  ); })}</>;
}
