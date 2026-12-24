/** A353 (Enrico 16:49–16:52): „Dazu“ – was mitgegessen oder eingemischt wird, jedes mit eigener Menge bzw. eigenem Anteil. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { isOff } from '../model/tidy';
import { POOL, foundAs, poolById, searchPool, suggestAdds, suggestParts } from '../model/pool';
import { type Cat, UNITS, de, qty } from '../model/units';
import { Wheel } from './Wheel';
import { BLS_SHORT, blsAll } from '../model/bls';
import { useBls } from './useBls';
import { pieceName, richtOf, richtText, richtUnits } from '../model/richt';

const keyOf = (a: D.Add) => a.ref ?? a.name;
const de1 = (g: number) => de(g >= 10 ? Math.round(g) : Math.round(g * 10) / 10);
/** A420: Richtgewicht mit Quelle zeigen und das selbst gewogene Gewicht für 1 Einheit eintragen (geht vor, wird gemerkt) */
/** A423: auch beim normalen Eintragen einer BLS-Kachel (EntrySheet) */
export function Weighed(props: { a: Pick<D.Add, 'per'>; unit: string; label: string; hint: string; onSet: (per: number | undefined) => void }) {
  const [v, setV] = useState(props.a.per ? de(props.a.per) : '');
  const n = Number(v.replace(',', '.')); const bad = !!v.trim() && !(n > 0 && n <= 10000);
  return (
    <div className="weighed">
      {props.hint && <p className="hint hint--left">{props.hint}{props.a.per ? ' – du hast selbst gewogen, das gilt.' : '. Wiegen macht es genauer.'}</p>}
      <label className="field">Selbst gewogen: 1 {props.label} wiegt … g<input inputMode="decimal" autoComplete="off" value={v} aria-invalid={bad} placeholder="z. B. 18" onChange={(e) => { setV(e.target.value); const x = Number(e.target.value.replace(',', '.')); props.onSet(x > 0 && x <= 10000 ? x : undefined); }} /></label>
      {bad && <p className="err" role="alert">Bitte eine Zahl größer als 0.</p>}
    </div>
  );
}
interface Opt { name: string; ref: string; cat: Cat; units: string[]; group: string; own?: boolean; /** A419: aus dem BLS 4.0 */ bls?: true }
export function AddsEdit(props: { /** A503: frühere Kombinationen dieser Kachel, die letzte zuerst; leere Liste = pur */ mixes?: D.Add[][]; state: D.State; tile: D.Tile; adds: D.Add[]; onChange: (a: D.Add[]) => void; onPhoto?: (cat: 'essen' | 'trinken') => void; /** Zutaten eines Gerichts (A369): Überschrift dazu, alles in eigener Menge, keine Gerichte darin */ dish?: string; /** die letzte Zutat bleibt */ keepOne?: boolean; /** eben neu angelegtes Produkt: Menge gleich einstellen */ fresh?: string; /** ganze Menge in ml */ total?: number | null; /** beim Öffnen schon aufgeklappt, z. B. der vorgeschlagene Anteil */ ask?: boolean; /** Übernehmen speichert gleich mit (beim Ändern) */ onTake?: () => void; numbers?: boolean }) {
  const { adds, tile } = props;
  const mix = tile.cat === 'trinken' && !props.dish; // nur „Dazu“ beim Getränk rechnet in Anteilen
  const box = useRef<HTMLFieldSetElement>(null);
  const drop = (i: number) => { const el = box.current; props.onChange(adds.filter((_, j) => j !== i)); window.setTimeout(() => { const l = el?.querySelectorAll<HTMLElement>('.addrow--set .btn'); (l?.[Math.min(i, l.length - 1)] ?? el?.querySelector<HTMLElement>('.chip'))?.focus({ preventScroll: true }); }); };
  const gone = (a: D.Add, i: number) => (!props.keepOne || adds.length > 1) && <button type="button" className="round" aria-label={`${a.name} weglassen`} title="Weglassen" onClick={() => drop(i)}><Icon name="close" size={16} /></button>;
  const [find, setFind] = useState<'' | 'all' | 'drink'>('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string[]>(() => (props.ask ? adds.map(keyOf) : []));
  const [took, setTook] = useState('');
  const { fresh } = props;
  useEffect(() => { if (fresh) { setOpen([fresh]); setFind(''); setQ(''); } }, [fresh]);
  const take = (k: string) => { setOpen((l) => l.filter((x) => x !== k)); setTook(k); window.setTimeout(() => setTook((x) => (x === k ? '' : x)), 2000); window.setTimeout(() => [...(box.current?.querySelectorAll<HTMLElement>('.addrow--set') ?? [])].find((x) => x.dataset.k === k)?.querySelector('button')?.focus({ preventScroll: true })); props.onTake?.(); };
  const who = D.activeProfile(props.state); // A441: Weggenommenes nicht mehr anbieten
  const own: Opt[] = D.shownFoods(props.state).filter((f) => !isOff(who, f.id) && f.id !== tile.ref && !(props.dish && f.dish)).map((f) => ({ name: f.name, ref: f.id, cat: f.cat, units: D.foodUnits(f), group: 'Eigene Produkte', own: true }));
  const pool = (l: typeof POOL): Opt[] => l.filter((p) => p.base && !isOff(who, p.id) && p.id !== tile.ref && !(props.dish && D.mixedOf(p.id))).map((p) => ({ name: p.name, ref: p.id, cat: p.cat, units: p.units, group: p.group }));
  const has = (o: { ref?: string; name: string }) => adds.some((a) => (a.ref ? a.ref === o.ref : a.name === o.name));
  // eigene Produkte derselben Art zuerst (z. B. deine Hafermilch), dann übliche
  // Gericht: zuerst, was du ohnehin als Kachel hast
  const tiles: Opt[] = !props.dish ? [] : (D.activeProfile(props.state)?.tiles ?? []).filter((t) => t.ref !== tile.ref && (t.cat === 'essen' || (t.cat === 'trinken' && tile.cat === 'trinken'))).flatMap((t) => { const p = poolById(t.ref); return p ? pool([p]) : own.filter((o) => o.ref === t.ref); });
  const quick = props.dish ? [...tiles, ...pool(suggestParts(tile.cat))].filter((o, i, l) => !has(o) && l.findIndex((x) => x.ref === o.ref) === i) : [...own.filter((o) => o.cat === 'trinken' || tile.cat === 'essen').slice(-4), ...pool(suggestAdds(tile.ref, tile.cat))].filter((o, i, l) => !has(o) && l.findIndex((x) => x.name.toLocaleLowerCase('de') === o.name.toLocaleLowerCase('de')) === i); // A503: „Mayonnaise“ stand zweimal da, einmal eigen, einmal aus der Liste
  // „Flüssigkeit wählen“: zuerst die eigenen Getränke und Kacheln, dann alles aus der Liste
  const wet = (l: Opt[]) => l.filter((o) => o.cat === 'trinken');
  const mine = (D.activeProfile(props.state)?.tiles ?? []).flatMap((t) => { const p = t.cat === 'trinken' ? poolById(t.ref) : undefined; return p?.base ? pool([p]) : []; });
  const from = find === 'drink' ? wet([...own, ...pool(POOL)]) : [...own, ...pool(POOL)];
  // A419 (Doc A418 N6): eigene › Liste (Schweizer Werte) › BLS 4.0 – der BLS lädt erst, wenn gesucht wird, und steht immer danach
  const blsOn = useBls(!!find);
  const blsOpts = useMemo((): Opt[] => (blsOn ? blsAll().map((b) => { const r = richtUnits(b.id); return { name: b.name, ref: b.id, cat: b.cat, units: r.includes('st') ? ['st', b.base, ...r.filter((u) => u !== 'st')] : [b.base, ...r], group: b.group, bls: true as const }; }) : []), [blsOn]);
  const blsHits: Opt[] = q.trim().length >= 2 ? searchPool(blsOpts.filter((b) => (find !== 'drink' || b.cat === 'trinken') && b.ref !== tile.ref), q).filter((o) => !has(o)).slice(0, 12) : [];
  const hits = (q.trim() ? searchPool(from, q) : find === 'drink' ? [...wet(own), ...mine, ...pool(suggestAdds(undefined, 'trinken')).filter((o) => o.cat === 'trinken' && !mine.some((m) => m.ref === o.ref))] : []).filter((o) => !has(o)).slice(0, 8);
  const add = (o: Opt) => {
    const share = mix && o.cat === 'trinken'; // Getränk in Getränk: Anteil; sonst eigene Menge
    const left = 95 - adds.reduce((a, x) => a + (x.part ?? 0), 0);
    if (share && left < 5) return;
    // A379 (Enrico 13:59): Einheit und Menge wie beim letzten Mal – ml bleibt ml, statt auf die erste Einheit zurückzuspringen
    const me = D.activeProfile(props.state); const prev = me ? D.lastAdd(me, o.ref) : null;
    const was = prev && !share && prev.part === undefined && prev.unit && prev.amount && (o.units.includes(prev.unit) || (o.cat === 'trinken' && prev.unit === 'ml')) ? prev : null;
    const unit = was ? was.unit! : share ? '' : o.cat === 'trinken' ? 'ml' : o.units[0]!;
    const part = share && prev?.part && prev.part <= left ? prev.part : left >= 33 ? 33 : 5;
    const per = share ? undefined : (was?.per ?? D.lastPer(props.state, me, o.ref, unit)); // A420: selbst gewogen geht vor dem Richtgewicht
    props.onChange([...adds, share ? { name: o.name, ref: o.ref, part } : { name: o.name, ref: o.ref, unit, amount: was ? was.amount! : UNITS[unit]?.start ?? 1, ...(per && unit !== 'g' && unit !== 'ml' ? { per } : {}) }]);
    setOpen((l) => (props.dish ? [o.ref] : [...l, o.ref])); setQ(''); setFind('');
  };
  const set = (i: number, a: D.Add) => props.onChange(adds.map((x, k) => (k === i ? a : x)));
  // A503 (Enrico 24.12. 17:59): Die letzte Kombination steht immer da, orange – war es pur, ohne Orange. Danach, wie es sonst schon gemischt war
  const mixes = props.mixes ?? []; const say = (l: D.Add[]) => (l.length ? D.addsText(l, props.total) : tile.cat === 'trinken' ? 'pur' : 'ohne etwas dazu');
  const again = (l: D.Add[]) => { props.onChange(l.map((a) => ({ ...a }))); setOpen([]); setFind(''); };
  const mixBtn = (l: D.Add[], last: boolean) => <button key={say(l)} type="button" className={`chip mixes__it${last && l.length ? ' is-last' : ''}`} aria-pressed={D.sameMix(adds, l)} onClick={() => again(l)}><span>{last && <small>Letztes Mal</small>}{say(l)}</span></button>;
  return (
    <fieldset ref={box} className={props.dish ? 'chips adds-edit adds-edit--dish' : 'chips adds-edit'}>
      <legend>{props.dish ?? `${tile.cat === 'trinken' ? 'Gemischt mit oder dazu' : 'Dazu'} (wenn du magst)`}</legend>
      {mixes.length > 0 && <div className="mixes" role="group" aria-label="So war es schon" data-fb="So war es schon">{mixes.map((l, i) => mixBtn(l, i === 0))}</div>}
      {adds.map((a, i) => {
        const others = adds.reduce((s, x, k) => s + (k === i ? 0 : (x.part ?? 0)), 0);
        const parts = [...new Set([...D.PARTS.map(([p]) => p), a.part ?? 5])].filter((p) => p + others <= 95 || p === a.part).sort((x, y) => x - y);
        const unit = a.unit ?? '';
        const share = mix && (poolById(a.ref)?.cat ?? own.find((o) => o.ref === a.ref)?.cat) === 'trinken' && others <= 90;
        const vals = UNITS[unit]?.values ?? [1];
        const units = [...new Set([unit, ...(poolById(a.ref)?.units ?? own.find((o) => o.ref === a.ref)?.units ?? (a.ref?.startsWith('bls-') ? [D.poolCat(a.ref) === 'trinken' ? 'ml' : 'g', ...richtUnits(a.ref)] : []))])].filter((u) => u && D.knownUnit(u));
        const r = a.part === undefined ? richtOf(a.ref, unit) : undefined; const one = a.per ?? r?.g; // g für 1 Einheit
        const k = keyOf(a);
        const much = a.part !== undefined ? `${D.partName(a.part)}${props.total ? ` (${D.partMl(a.part, props.total)})` : ''}` : qty(a.amount, unit);
        if (!open.includes(k)) return (
          <div key={k} data-k={k} className="addrow addrow--set">
            <span><b>{a.name}</b><small role="status">{took === k ? `${props.onTake ? 'Gespeichert' : 'Übernommen'} ✓ ` : ''}{much}</small></span>
            <button type="button" className="btn" aria-label={`Menge ${a.name} ändern`} onClick={() => setOpen([...open, k])}>Ändern</button>
            {gone(a, i)}
          </div>
        );
        return (
          <div key={k} className="addrow">
            <div className="addrow__head"><b>Wie viel {a.name}?</b>{gone(a, i)}</div>
            {a.part !== undefined
              ? <Wheel short label={`Anteil ${a.name}`} values={parts} value={a.part} format={D.partName} onChange={(part) => set(i, { ...a, part })} />
              : <Wheel short label={`Menge ${a.name}`} values={vals.includes(a.amount!) ? vals : [...vals, a.amount!].sort((x, y) => x - y)} value={a.amount!} format={(v) => (one ? `${qty(v, unit)} · ${a.per ? '' : 'etwa '}${de1(one * v)} g` : qty(v, unit))} onChange={(amount) => set(i, { ...a, amount })} type={{ max: Math.max(100, vals.at(-1)! * 2), done: (amount) => set(i, { ...a, amount }) }} />}
            {a.part === undefined && <p className="hint hint--tight">In der Mitte antippen, um die Zahl zu tippen</p>}
            {a.part === undefined && (r || a.per) && <Weighed a={a} unit={unit} label={unit === 'st' ? (pieceName(a.ref) ?? UNITS[unit]!.one) : UNITS[unit]!.one} hint={richtText(a.ref, unit, UNITS[unit]!.one)} onSet={(per) => { const { per: _, ...rest } = a; set(i, per ? { ...rest, per } : rest); }} />}
            {(units.length > 1 || (share && units.length > 0)) && <div className="dial__all" role="group" aria-label={`${a.name}: womit zählst du?`}>{share && <button type="button" aria-pressed={a.part !== undefined} onClick={() => a.part === undefined && set(i, { name: a.name, ref: a.ref, part: 95 - others >= 33 ? 33 : 5 })}>Anteil</button>}{units.map((u) => <button key={u} type="button" aria-pressed={u === unit} onClick={() => { if (u === unit) return; const per = u === 'g' || u === 'ml' ? undefined : D.lastPer(props.state, D.activeProfile(props.state), a.ref, u); set(i, { name: a.name, ref: a.ref, unit: u, amount: UNITS[u]!.start, ...(per ? { per } : {}) }); }}>{UNITS[u]!.many}</button>)}</div>}
            <button type="button" className="go go--take" onClick={() => take(k)}>Übernehmen: {much}</button>
          </div>
        );
      })}
      {!mix && <button type="button" className="chip chip--find" aria-expanded={find === 'drink'} onClick={() => { setQ(''); setFind(find === 'drink' ? '' : 'drink'); }}><Icon name="plus" size={16} />Flüssigkeit wählen</button>}
      {quick.slice(0, 8).map((o) => <button key={o.ref} type="button" className="chip" onClick={() => add(o)}><Icon name="plus" size={14} />{o.name}</button>)}
      <button type="button" className="chip chip--find" aria-expanded={find === 'all'} onClick={() => { setQ(''); setFind(find === 'all' ? '' : 'all'); }}><Icon name="search" size={16} />{props.dish ? 'Zutat suchen' : 'Anderes suchen'}</button>
      {find && (
        <div className="addfind">
          <label className="field">{find === 'drink' ? 'Womit angerührt oder gemischt?' : props.dish ? 'Welche Zutat?' : 'Was kommt dazu?'}<input type="search" autoFocus={find === 'all'} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { const first = hits[0] ?? blsHits[0]; if (e.key === 'Enter' && first) { e.preventDefault(); add(first); } }} placeholder={find === 'drink' ? 'Getränk suchen' : props.dish ? 'z. B. Kartoffeln, Ei, Butter' : 'z. B. Dip, Butter, Sahne'} autoComplete="off" /></label>
          {find === 'drink' && !q.trim() && <p className="hint hint--left">Deine Getränke stehen oben.</p>}
          {hits.map((o) => <button key={o.ref} type="button" className="pick" onClick={() => add(o)}><span>{o.name}{q.trim() && foundAs(o.name, q) && <small className="via">gefunden über „{foundAs(o.name, q)}“</small>}<small>{(props.numbers && D.per100Text(props.state, o.ref)) || o.group}</small></span><Icon name="plus" size={16} /></button>)}
          {blsHits.length > 0 && <p className="pick__head">Aus dem {BLS_SHORT} (Max Rubner-Institut)</p>}
          {blsHits.map((o) => <button key={o.ref} type="button" className="pick" onClick={() => add(o)}><span>{o.name}<small>{(props.numbers && D.per100Text(props.state, o.ref)) || o.group}</small><small className="pick__src">{BLS_SHORT} · {o.group}</small></span><Icon name="plus" size={16} /></button>)}
          {q.trim() && !blsOn && find && <p className="hint hint--left" role="status">Weitere Lebensmittel aus dem {BLS_SHORT} werden geladen …</p>}
          {q.trim() && blsOn && !hits.length && !blsHits.length && <p className="hint hint--left">Nicht in der Liste und nicht im {BLS_SHORT}.</p>}
          {props.onPhoto && <button type="button" className="btn btn--wide" onClick={() => props.onPhoto!(find === 'drink' ? 'trinken' : 'essen')}><Icon name="catPhoto" size={18} /> {props.dish ? 'Neues Produkt anlegen, per Foto oder von Hand' : 'Neues Produkt per Foto anlegen'}</button>}
        </div>
      )}
    </fieldset>
  );
}
