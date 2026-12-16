/** A353 (Enrico 16:49–16:52): „Dazu“ – was mitgegessen oder eingemischt wird, jedes mit eigener Menge bzw. eigenem Anteil. */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { POOL, poolById, searchPool, suggestAdds } from '../model/pool';
import { type Cat, UNITS, qty } from '../model/units';
import { Wheel } from './Wheel';

interface Opt { name: string; ref: string; cat: Cat; units: string[]; group: string; own?: boolean }
export function AddsEdit(props: { state: D.State; tile: D.Tile; adds: D.Add[]; onChange: (a: D.Add[]) => void; onPhoto?: () => void }) {
  const { adds, tile } = props;
  const [find, setFind] = useState(false);
  const [q, setQ] = useState('');
  const own: Opt[] = props.state.foods.filter((f) => f.id !== tile.ref).map((f) => ({ name: f.name, ref: f.id, cat: f.cat, units: D.foodUnits(f), group: 'Eigene Produkte', own: true }));
  const pool = (l: typeof POOL): Opt[] => l.filter((p) => p.base && p.id !== tile.ref).map((p) => ({ name: p.name, ref: p.id, cat: p.cat, units: p.units, group: p.group }));
  const has = (o: { ref?: string; name: string }) => adds.some((a) => (a.ref ? a.ref === o.ref : a.name === o.name));
  // eigene Produkte derselben Art zuerst (z. B. deine Hafermilch), dann übliche
  const quick = [...own.filter((o) => o.cat === 'trinken' || tile.cat === 'essen').slice(-4), ...pool(suggestAdds(tile.ref, tile.cat))].filter((o) => !has(o));
  const hits = q.trim() ? searchPool([...own, ...pool(POOL)], q).filter((o) => !has(o)).slice(0, 8) : [];
  const add = (o: Opt) => {
    const share = tile.cat === 'trinken' && o.cat === 'trinken'; // Getränk in Getränk: Anteil; sonst eigene Menge
    const unit = share ? '' : o.cat === 'trinken' ? 'ml' : o.units[0]!;
    const left = 95 - adds.reduce((a, x) => a + (x.part ?? 0), 0);
    if (share && left < 5) return;
    props.onChange([...adds, share ? { name: o.name, ref: o.ref, part: left >= 33 ? 33 : 5 } : { name: o.name, ref: o.ref, unit, amount: UNITS[unit]?.start ?? 1 }]);
    setQ(''); setFind(false);
  };
  const set = (i: number, a: D.Add) => props.onChange(adds.map((x, k) => (k === i ? a : x)));
  return (
    <fieldset className="chips adds-edit">
      <legend>{tile.cat === 'trinken' ? 'Gemischt mit oder dazu' : 'Dazu'} (wenn du magst)</legend>
      {adds.map((a, i) => {
        const others = adds.reduce((s, x, k) => s + (k === i ? 0 : (x.part ?? 0)), 0);
        const parts = [...new Set([...D.PARTS.map(([p]) => p), a.part ?? 5])].filter((p) => p + others <= 95 || p === a.part).sort((x, y) => x - y);
        const unit = a.unit ?? '';
        const vals = UNITS[unit]?.values ?? [1];
        const units = [...new Set([unit, ...(poolById(a.ref)?.units ?? own.find((o) => o.ref === a.ref)?.units ?? [])])].filter((u) => u && D.knownUnit(u));
        return (
          <div key={a.ref ?? a.name} className="addrow">
            <div className="addrow__head"><b>{a.name}</b><button type="button" className="round" aria-label={`${a.name} weglassen`} title="Weglassen" onClick={() => props.onChange(adds.filter((_, k) => k !== i))}><Icon name="close" size={16} /></button></div>
            {a.part !== undefined
              ? <Wheel short label={`Anteil ${a.name}`} values={parts} value={a.part} format={D.partName} onChange={(part) => set(i, { ...a, part })} />
              : <Wheel short label={`Menge ${a.name}`} values={vals.includes(a.amount!) ? vals : [...vals, a.amount!].sort((x, y) => x - y)} value={a.amount!} format={(v) => qty(v, unit)} onChange={(amount) => set(i, { ...a, amount })} />}
            {units.length > 1 && <div className="addrow__units">{units.map((u) => <button key={u} type="button" className="link" aria-pressed={u === unit} onClick={() => u !== unit && set(i, { ...a, unit: u, amount: UNITS[u]!.start })}>{UNITS[u]!.many}</button>)}</div>}
          </div>
        );
      })}
      {quick.slice(0, 8).map((o) => <button key={o.ref} type="button" className="chip" onClick={() => add(o)}><Icon name="plus" size={14} />{o.name}</button>)}
      <button type="button" className="chip chip--find" aria-expanded={find} onClick={() => setFind(!find)}><Icon name="search" size={16} />Anderes suchen</button>
      {find && (
        <div className="addfind">
          <label className="field">Was kommt dazu?<input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) { e.preventDefault(); add(hits[0]); } }} placeholder="z. B. Dip, Butter, Sahne" autoComplete="off" /></label>
          {hits.map((o) => <button key={o.ref} type="button" className="pick" onClick={() => add(o)}><span>{o.name}<small>{o.group}</small></span><Icon name="plus" size={16} /></button>)}
          {q.trim() && !hits.length && <p className="hint hint--left">Nicht in der Liste.</p>}
          {props.onPhoto && <button type="button" className="btn btn--wide" onClick={props.onPhoto}><Icon name="catPhoto" size={18} /> Neues Produkt per Foto anlegen</button>}
        </div>
      )}
    </fieldset>
  );
}
