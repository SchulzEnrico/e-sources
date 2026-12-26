/** A534, seit A540 eigener Baustein: kleines Bild eines Plans für die Karten im Cockpit, am Projekt und die Vorschau einer Case-Vorlage */
import { evenTree } from '../workspace/planEdit';
import { CASE_SET_TEXT as ST } from '../workspace/terms';
import * as T from '../workspace/tree';
import type { Case, PortalSet } from '../workspace/types';
import { Icon } from './Icon';

type PicSet = Pick<PortalSet, 'id' | 'name' | 'tint' | 'home'>;
const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
const at = (r: { x: number; y: number; w: number; h: number }) => ({ left: pc(r.x), top: pc(r.y), width: pc(r.w), height: pc(r.h) });

/** Kleines Bild: Slots mit der vorderen Collection, Pads mit festem Platz daneben, schwebende gestrichelt darüber. Ohne Plan gleich große Slots, mit Stammplatz dort. Der Text daneben sagt dasselbe */
export function PlanPic({ c, sets, title }: { c: Pick<Case, 'plan'>; sets: PicSet[]; title: (sheet: string) => string | undefined }) {
  const plan = c.plan; const known = (id: string) => sets.find((s) => s.id === id);
  let slots: { id: string; list: PicSet[]; r: T.FRect }[] = [];
  if (plan?.tree) slots = [...T.rects(plan.tree)].filter(([id]) => plan.slots[id]).map(([id, r]) => ({ id, r, list: (plan.slots[id] ?? []).flatMap((s) => known(s) ?? []) }));
  else if (sets.length) slots = [...T.rects(evenTree(sets))].map(([id, r]) => ({ id, r, list: known(id) ? [known(id)!] : [] }));
  const pads = (plan?.pads ?? []).filter((p) => p.place && !p.docked);
  return (
    <div className={`ccard__pic${plan ? '' : ' is-even'}`} aria-hidden="true">
      {!slots.length && !pads.length && <span className="ccard__none">{ST.picNone}</span>}
      {slots.map((s) => { const tint = s.list[0]?.tint?.accent ?? s.list[0]?.tint?.frame; return (
        <span key={s.id} className={`ccard__slot${plan?.stage === s.id ? ' is-stage' : ''}`} style={{ ...at(s.r), ...(tint ? { '--cc': tint } : {}) } as React.CSSProperties}>
          <span>{s.list[0]?.name}{s.list.length > 1 && <b> +{s.list.length - 1}</b>}</span>
        </span>
      ); })}
      {pads.map((p, i) => <span key={i} className={`ccard__pad${p.slot ? ' is-fixed' : ''}`} style={at(p.place!)}><span><Icon name="note" size={12} className="icon icon--inline" /> {title(p.active ?? p.sheets[0]!)}</span></span>)}
    </div>
  );
}
