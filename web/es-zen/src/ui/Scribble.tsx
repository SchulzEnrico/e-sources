/** A355 (F-282, W2): Raum zum Kritzeln – mit Finger, Stift oder Maus. Eigenes Fenster, damit das Blatt beim Malen nicht wegrollt. */
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { INKS, INK_H, INK_W, type Ink, type Stroke, inkSpan } from '../model/books';
import { Sheet } from './Sheet';

const WIDTHS = [['Dünn', 4], ['Mittel', 8], ['Dick', 18]] as const;
const COLORS = ['Schriftfarbe', 'Rot', 'Blau', 'Grün'];
export const strokePath = (p: number[]): string => { let d = `M${p[0]} ${p[1]}`; if (p.length < 4) return `${d}l.1 0`; for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`; return d; };
const Line = ({ s }: { s: Stroke }) => <path d={strokePath(s.p)} stroke={INKS[s.c] || 'currentColor'} strokeWidth={s.w} />;
export function InkView({ ink }: { ink: Ink }) { const [a, b] = inkSpan(ink); return <svg className="ink ink--view" viewBox={`0 ${a} ${INK_W} ${b - a}`} role="img" aria-label={`Gekritzeltes, ${ink.s.length} ${ink.s.length === 1 ? 'Strich' : 'Striche'}`}>{ink.s.map((s, i) => <Line key={i} s={s} />)}</svg>; }

const dist = (x: number, y: number, p: number[]) => { let m = 1e9; for (let i = 0; i < p.length; i += 2) { const ax = p[i]!, ay = p[i + 1]!, bx = p[i + 2] ?? ax, by = p[i + 3] ?? ay; const l = (bx - ax) ** 2 + (by - ay) ** 2; const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); } return m; };

export function ScribbleSheet(props: { title: string; hint?: string; value?: Ink; onChange: (v: Ink) => void; onClose: () => void }) {
  const [ink, setInk] = useState<Ink>(props.value ?? { s: [] });
  const [past, setPast] = useState<Ink[]>([]);
  const [c, setC] = useState(0);
  const [w, setW] = useState<number>(8);
  const [rub, setRub] = useState(false);
  const [live, setLive] = useState<Stroke | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const cur = useRef<Stroke | null>(null);
  const before = useRef<Ink | null>(null);
  const now = useRef(ink);
  const finger = useRef<number | null>(null);
  const pen = useRef(false); // Stift benutzt → aufgelegte Hand malt nicht mit
  const keep = (n: Ink, from: Ink) => { setPast((l) => [...l.slice(-49), from]); now.current = n; setInk(n); props.onChange(n); };
  const at = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * INK_W), Math.round(((e.clientY - r.top) / r.height) * INK_H)] as const; };
  const wipe = (x: number, y: number) => { const s = now.current.s.filter((k) => dist(x, y, k.p) > 14 + k.w / 2); if (s.length !== now.current.s.length) { now.current = { s }; setInk(now.current); } };
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'pen') pen.current = true;
    if (finger.current !== null || e.button !== 0 || (pen.current && e.pointerType === 'touch')) return;
    e.preventDefault();
    finger.current = e.pointerId;
    svg.current!.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    before.current = now.current;
    if (rub) wipe(x, y); else { cur.current = { c, w, p: [x, y] }; setLive(cur.current); }
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const k of all.length ? all : [e.nativeEvent]) {
      const [x, y] = at(k);
      if (rub) { wipe(x, y); continue; }
      const s = cur.current; if (!s) return;
      const n = s.p.length;
      if (Math.hypot(x - s.p[n - 2]!, y - s.p[n - 1]!) >= 4) cur.current = { ...s, p: [...s.p, x, y] };
    }
    if (!rub) setLive(cur.current);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    finger.current = null;
    const from = before.current ?? now.current;
    if (cur.current) keep({ s: [...now.current.s, cur.current] }, from); else if (now.current !== from) keep(now.current, from);
    cur.current = null; before.current = null; setLive(null);
  };
  const undo = () => { const last = past.at(-1); if (!last) return; setPast(past.slice(0, -1)); now.current = last; setInk(last); props.onChange(last); };
  // Strg/⌘+Z im Fenster; das Seiten-Rückgängig dahinter bleibt aus
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopImmediatePropagation(); undo(); } }; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); });
  return (
    <Sheet title={props.title} sub={props.hint} place="Raum zum Kritzeln" onClose={props.onClose} foot={<button type="button" className="go" onClick={props.onClose}>Fertig</button>}>
      <div className="inkbar" role="toolbar" aria-label="Werkzeug">
        {COLORS.map((n, i) => <button key={n} type="button" className="round inkbar__c" aria-label={`Farbe ${n}`} title={n} aria-pressed={!rub && c === i} onClick={() => { setC(i); setRub(false); }}><span style={{ background: INKS[i] || 'var(--text)' }} /></button>)}
        {WIDTHS.map(([n, v]) => <button key={n} type="button" className="round" aria-label={`Strich ${n}`} title={n} aria-pressed={!rub && w === v} onClick={() => { setW(v); setRub(false); }}><span className="inkbar__w" style={{ height: Math.max(2, v / 2) }} /></button>)}
        <button type="button" className="round" aria-label="Radieren" title="Radieren – über einen Strich fahren" aria-pressed={rub} onClick={() => setRub(!rub)}><Icon name="eraser" size={18} /></button>
        <button type="button" className="round" aria-label="Rückgängig" title="Rückgängig (Strg/⌘+Z)" aria-disabled={!past.length} onClick={undo}><Icon name="undo" size={18} /></button>
        <button type="button" className="btn" aria-disabled={!ink.s.length} onClick={() => ink.s.length && keep({ s: [] }, now.current)}>Alles weg</button>
      </div>
      <svg ref={svg} className={rub ? 'ink ink--draw is-rub' : 'ink ink--draw'} viewBox={`0 0 ${INK_W} ${INK_H}`} role="img" aria-label="Fläche zum Kritzeln" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {ink.s.map((s, i) => <Line key={i} s={s} />)}{live && <Line s={live} />}
      </svg>
      <p className="hint hint--left">Wird nach jedem Strich gespeichert. Ohne Maus oder Finger nimmst du die Textfelder – oder sprichst hinein.</p>
    </Sheet>
  );
}
