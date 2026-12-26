/**
 * A537 (F-290, Doc A531, P4): Feld „Stammplatz“ an der Karte einer Collection. Dasselbe kleine Bild wie beim Plan eines Case: Aufteilung wählen,
 * dann den Platz. Jede Änderung gilt sofort, „Rückgängig“ geht Schritt für Schritt zurück. Gerechnet wird in `homePlace.ts`.
 */
import { type CSSProperties, useRef, useState } from 'react';
import { homeFromDesk, homeOf, homeRect, whereOf } from '../workspace/homePlace';
import * as E from '../workspace/planEdit';
import type { ScreenSetup } from '../workspace/screen';
import { CASE_TEXT as CT, HOME_TEXT as H, PLAN_EDIT_TEXT as T } from '../workspace/terms';
import * as Tr from '../workspace/tree';
import type { PortalSet, SetHome, Workspace } from '../workspace/types';
import { Icon } from './Icon';
import { PlanLines } from './PlanLines';

const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
const at = (r: Tr.FRect): CSSProperties => ({ left: pc(r.x), top: pc(r.y), width: pc(r.w), height: pc(r.h) });
/** Plätze gleich so benannt wie im gespeicherten Bild, sonst entstünden die Knöpfe bei der ersten Wahl neu und der Fokus ginge verloren */
const TEMPLATES = E.TEMPLATES.filter((t) => t.id !== 'one').map((t) => ({ ...t, tree: homeOf(t.tree, Tr.leaves(t.tree)[0]!)!.tree }));
/** „rechts oben“; ohne Stammplatz leer */
export const homeName = (h: SetHome | undefined): string => { const r = homeRect(h); if (!r) return ''; const w = whereOf(r); return H.place(w.x, w.y); };

/** Kleines Bild in der Karte, der Text daneben sagt dasselbe */
export const HomePic = ({ home }: { home: SetHome }) => <span className="homeplace__pic" aria-hidden="true">{[...Tr.rects(home.tree)].map(([id, r]) => <i key={id} className={id === home.slot ? 'is-home' : undefined} style={at(r)} />)}</span>;

export function HomeEdit({ ws, set, desk, onSet, say, onClose }: { ws: Workspace; set: PortalSet; desk?: () => ScreenSetup; onSet: (h: SetHome | undefined) => void; say: (t: string) => void; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null); const pic = useRef<HTMLDivElement>(null);
  // Vor der ersten Wahl steht eine Aufteilung da, gespeichert ist noch nichts
  const [tree, setTree] = useState<Tr.Node>(() => TEMPLATES[0]!.tree); const [live, setLive] = useState<Tr.Node | null>(null); const [past, setPast] = useState<{ home?: SetHome; tree: Tr.Node }[]>([]);
  const saved = set.home?.tree ?? tree; const shown = live ?? saved; const slot = set.home?.slot; const order = Tr.readingOrder(shown); const rects = Tr.rects(shown); const num = (id: string) => order.indexOf(id) + 1; const tpl = E.templateOf({ tree: shown, slots: {} });
  const tint = set.tint?.accent ?? set.tint?.frame; const now = desk ? homeFromDesk(ws, desk(), set.id) : undefined;
  const commit = (home: SetHome | undefined, text: string, next = saved) => { setPast([...past.slice(-29), { tree: saved, ...(set.home ? { home: set.home } : {}) }]); setTree(next); setLive(null); onSet(home); say(text); };
  const pick = (h: SetHome | undefined) => { if (h) commit(h, H.said(set.name, homeName(h))); };
  const undo = () => { const l = past.at(-1); if (!l) return; setPast(past.slice(0, -1)); setTree(l.tree); onSet(l.home); say(T.undone); };
  const layout = (t: (typeof TEMPLATES)[number]) => {
    if (tpl === t.id) return; const text = T.chosen(T.templates[t.id]!); if (!set.home) { setTree(t.tree); return say(text); }
    // Der Platz wandert dorthin mit, wo er dem bisherigen am nächsten liegt
    commit(E.nearestHome(t.tree, homeRect(set.home)!), text, t.tree);
  };
  return (
    <div ref={root} className="planed homeplace" role="group" aria-label={H.label(set.name)} onKeyDown={(e) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); onClose(); }}>
      <p>{H.intro}</p>
      <div className="planed__tpls" role="group" aria-label={T.layout}><span className="planed__cap">{T.layout}</span>
        {TEMPLATES.map((t) => <button key={t.id} type="button" className="planed__tpl" data-tpl={t.id} aria-pressed={tpl === t.id} title={T.templates[t.id]} aria-label={T.templates[t.id]} onClick={() => layout(t)}>
          {[...Tr.rects(t.tree)].map(([id, r]) => <i key={id} style={at(r)} aria-hidden="true" />)}</button>)}
      </div>
      <div ref={pic} className="ccard__pic planed__pic homeplace__big">
        {order.map((id) => { const on = id === slot; const w = whereOf(rects.get(id)!); const name = H.place(w.x, w.y); return (
          <button key={id} type="button" className={`ccard__slot planed__slot${on ? '' : ' is-free'}`} data-homeslot={id} aria-pressed={on} aria-label={H.slot(num(id), name)} style={{ ...at(rects.get(id)!), ...(on && tint ? { '--cc': tint } : {}) } as CSSProperties} onClick={() => { if (on) return; pick(homeOf(shown, id)); window.setTimeout(() => root.current?.querySelector<HTMLElement>('.planed__slot[aria-pressed=true]')?.focus(), 0); }}>
            <span>{on ? set.name : H.here}</span></button>
        ); })}
        <PlanLines tree={shown} num={num} pic={pic} onDraw={setLive} onDone={(t) => { if (t === saved) return setLive(null); if (slot) commit({ tree: t, slot }, T.resized, t); else { setTree(t); setLive(null); say(T.resized); } }} />
      </div>
      <div className="planed__foot">
        <span className="kbar planed__bar" role="group" aria-label={H.label(set.name)}>
          <button type="button" className="homeplace__now" aria-disabled={!now} title={now ? H.nowHint : H.nowNone} onClick={() => (now ? pick(now) : say(H.nowNone))}>{H.now}</button>
          <button type="button" className="homeplace__off" data-del="" aria-disabled={!set.home} onClick={() => { if (set.home) commit(undefined, H.gone(set.name)); }}>{H.off}</button>
        </span>
        <button type="button" className="planed__undo" aria-disabled={!past.length} onClick={undo}><Icon name="undo" className="icon icon--inline" /> {CT.undo}</button>
        <span className="help__text">{set.home ? H.at(homeName(set.home)) : H.none}</span>
      </div>
    </div>
  );
}
