/** A353 (F-282, N6/N7/N1b, F3): „+ Kachel“ – aus dem Pool, neu von Hand; Kacheln ordnen und entfernen. */
import { richtUnits } from '../model/richt';
import { type ReactNode, useDeferredValue, useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { isOff } from '../model/tidy';
import { POOL, foundAs, searchPool } from '../model/pool';
import { update } from '../model/store';
import { type Cat, CATS, unitName } from '../model/units';
import { cleanCode } from '../model/barcode';
import { type OffFood } from '../model/openFood';
import { CodeSheet } from './CodeSheet';
import { DishForm } from './DishSheet';
import { FoodForm, PLAIN } from './FoodForm';
import { Chips, Sheet } from './Sheet';
import { ModeDial } from './Wheel';
import { BLS_ML, BLS_SHORT, BLS_SOURCE, blsAll } from '../model/bls';
import { useBls } from './useBls';
import * as O from '../model/often';

type Row = { key: string; name: string; group: string; tile: () => D.Tile; food?: D.Food };

export function TileSheet(props: { state: D.State; profile: D.Profile; cat: Cat; make?: boolean; /** gleich ein neues Gericht bzw. eine Mischung */ dish?: boolean; food?: D.Food; /** A371: gleich das Fenster „Strichcode“ */ scan?: boolean; onClose: () => void; /** nach dem Anlegen gleich Menge und Uhrzeit einstellen */ onEat?: (t: D.Tile) => void }) {
  const { profile, cat, state } = props;
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  const [scan, setScan] = useState(!!props.scan);
  const [form, setForm] = useState<{ food?: D.Food; name?: string; dish?: boolean; code?: string; off?: OffFood } | null>(props.food ? { food: props.food } : props.dish ? { dish: true } : props.make ? {} : null);
  const eat = cat === 'essen' || cat === 'trinken';
  const rows = useMemo<Row[]>(() => [
    ...D.shownFoods(state).filter((f) => f.cat === cat && !isOff(profile, f.id)).sort((a, b) => Number(!a.dish) - Number(!b.dish)).map((f) => ({ key: f.id, name: f.name, group: !f.dish ? 'Eigene Produkte auf diesem Gerät' : cat === 'essen' ? 'Eigene Gerichte' : 'Eigene Mischungen', tile: () => D.tileFromFood(f), food: f })),
    ...POOL.filter((p) => p.cat === cat && !isOff(profile, p.id)).map((p) => ({ key: p.id, name: p.name, group: p.group, tile: () => D.tileFromPool(p) })),
  ], [state.foods, cat, profile.off]);
  // A371: Ziffern eines Strichcodes finden das eigene Produkt dazu
  const asCode = cleanCode(query);
  const byCode = asCode ? rows.filter((r) => r.food?.code === asCode) : [];
  const hits = byCode.length ? byCode : searchPool(rows, query);
  // A419 (Doc A418 N6): danach der BLS 4.0 – lädt erst beim Suchen, eigene Gruppe mit Quelle
  const blsOn = useBls(eat && query.trim().length >= 2);
  const blsRows = useMemo<Row[]>(() => (blsOn ? blsAll().filter((b) => b.cat === cat).map((b) => ({ key: b.id, name: b.name, group: b.group, tile: () => { const r = richtUnits(b.id); return { id: D.newId(), cat: b.cat, name: b.name, units: r.includes('st') ? ['st', b.base, ...r.filter((u) => u !== 'st')] : [b.base, ...r], ref: b.id }; } })) : []), [blsOn, cat]);
  const blsHits = eat && !byCode.length && query.trim().length >= 2 ? searchPool(blsRows, query).slice(0, 30) : [];
  const groups = query.trim() ? [...(hits.length || !blsHits.length ? [['Treffer', hits] as const] : []) /* A424: leere „Treffer“ nur, wenn auch der BLS nichts hat */, ...(blsHits.length ? [[`Aus dem ${BLS_SHORT} (Max Rubner-Institut)`, blsHits] as const] : [])] : [...new Set(hits.map((h) => h.group))].map((g) => [g, hits.filter((h) => h.group === g)] as const);
  // A410: Kachel einer Zeile über ihre Kennung erkennen, nicht über den Namen – sonst zeigte Pool-„Brot“ neben dem eigenen „Brot“ auch „✓ Kachel“,
  // und Antippen entfernte die Kachel des eigenen Produkts. Nur Kacheln ohne Kennung (alt) über den Namen.
  const mine = (r: Row) => profile.tiles.find((t) => t.cat === cat && (t.ref ? t.ref === r.key : D.sameTile(t, { name: r.name, cat })));
  const named = (r: Row) => !mine(r) && profile.tiles.some((t) => D.sameTile(t, { name: r.name, cat }));
  const name = CATS.find((c) => c.id === cat)!.name;

  const back = (props.make || props.dish || props.food) && !scan ? undefined : () => setForm(null); // direkt geöffnet: X und Esc schließen, kein Umweg über die Liste
  if (scan && eat && !form) return (
    <CodeSheet state={state} profile={profile} cat={cat} onBack={props.scan ? undefined : () => setScan(false)} onClose={props.onClose}
      onEat={props.onEat ? (f) => props.onEat!(profile.tiles.find((t) => t.ref === f.id) ?? D.tileFromFood(f)) : undefined}
      onTile={(f) => update((s) => { const t = profile.tiles.find((x) => x.ref === f.id); return t ? D.removeTile(s, profile.id, t.id) : D.addTile(s, profile.id, D.tileFromFood(f)); })}
      onEdit={(f) => setForm({ food: f })} onNew={(code, off) => setForm({ code, ...(off ? { off, name: off.name } : {}) })} />
  );
  if (form && eat && (form.dish || form.food?.dish)) return <DishForm state={state} food={form.food} name={form.name} cat={cat} profile={profile} onBack={back} onClose={props.onClose} onEat={props.onEat} />;
  if (form) return eat
    ? <FoodForm {...form} cat={cat} profile={profile} onBack={back} onClose={props.onClose} onEat={props.onEat} />
    : <PlainForm name={form.name ?? ''} cat={cat} profile={profile} onBack={back} onClose={props.onClose} />;
  return (
    <Sheet title="Kachel hinzufügen" sub={`Bereich ${name} · ${profile.name}`} onClose={props.onClose}>
      <label className="field">Suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={eat ? 'z. B. Brot, Joghurt, Tee' : ''} autoComplete="off" enterKeyHint="search" /></label>
      <button type="button" className="btn btn--wide" onClick={() => setForm({ name: q.trim() })}><Icon name="plus" size={18} /> {q.trim() ? `„${q.trim()}“ neu anlegen` : 'Neu anlegen'}{eat ? ' – per Foto oder von Hand' : ''}</button>
      {eat && <button type="button" className="btn btn--wide" onClick={() => setScan(true)}><Icon name="barcode" size={18} /> Strichcode – wiederfinden oder neu anlegen</button>}
      {eat && <button type="button" className="btn btn--wide" onClick={() => setForm({ name: q.trim(), dish: true })}><Icon name="stack" size={18} /> {cat === 'essen' ? 'Gericht zusammenstellen' : 'Getränk mischen'} – aus mehreren Zutaten</button>}
      <p className="sr" role="status">{query.trim() ? `${hits.length + blsHits.length} Treffer` : ''}</p>
      {groups.map(([g, list]) => (
        <Group key={g} name={g} open={!!query.trim() || groups.length === 1 || g.startsWith('Eigene')} count={list.length} chosen={list.filter((r) => mine(r)).length}>
          <ul>
            {list.map((r) => {
              const t = mine(r); const clash = named(r);
              return (
                <li key={r.key}>
                  <button type="button" className="pick" aria-pressed={!!t} aria-disabled={clash || undefined} onClick={() => { if (clash) return; update((s) => (t ? D.removeTile(s, profile.id, t.id) : D.addTile(s, profile.id, r.tile()))); }}>
                    <span>{r.name}{query.trim() && foundAs(r.name, query) && <small className="via">gefunden über „{foundAs(r.name, query)}“</small>}{r.food?.dish && <small>{D.dishText(r.food.dish)}</small>}{eat && D.showsNumbers(profile) && <small>{D.per100Text(state, r.key)}</small>}</span><span className="pick__state">{t ? <><Icon name="check" size={16} /> Kachel</> : clash ? <small>Name schon als Kachel</small> : <Icon name="plus" size={16} />}</span>
                  </button>
                  {r.food && <button type="button" className="round" data-fb="Eigenes Produkt ändern" aria-label={`${r.name} ändern`} title="Ändern" onClick={() => setForm({ food: r.food })}><Icon name="rename" size={16} /></button>}
                </li>
              );
            })}
          </ul>
        </Group>
      ))}
      {eat && D.showsNumbers(profile) && <p className="hint hint--left">Richtwerte aus: {D.SOURCE}{blsHits.length ? <>; Gruppe „Aus dem {BLS_SHORT}“: {BLS_SOURCE.name}, Lizenz <a href={BLS_SOURCE.licenseUrl} target="_blank" rel="noreferrer">{BLS_SOURCE.license}</a>{cat === 'trinken' ? `. ${BLS_ML}` : ''}</> : null}. Wo nichts steht, gibt es dort keinen passenden Eintrag.</p>}
      {eat && query.trim().length >= 2 && !blsOn && <p className="hint hint--left" role="status">Weitere Lebensmittel aus dem {BLS_SHORT} werden geladen …</p>}
      {query.trim() && !hits.length && !blsHits.length && (!eat || blsOn || query.trim().length < 2) && <p className="hint">Nichts gefunden. Du kannst es oben neu anlegen.</p>}
    </Sheet>
  );
}

/** A355: Gruppen zum Auf- und Zuklappen, mit Anzahl; Treffer der Suche stehen immer offen */
function Group(props: { name: string; open: boolean; count: number; chosen: number; children: ReactNode }) {
  if (props.open) return <section className="group" aria-label={props.name}><h3>{props.name}</h3>{props.children}</section>;
  return <details className="group more"><summary>{props.name} ({props.count}){props.chosen ? ` · ${props.chosen} ${props.chosen === 1 ? 'Kachel' : 'Kacheln'}` : ''}</summary>{props.children}</details>;
}

function PlainForm(props: { name: string; cat: Cat; profile: D.Profile; onBack?: () => void; onClose: () => void }) {
  const [name, setName] = useState(props.name);
  const [unit, setUnit] = useState(PLAIN[props.cat][0]!);
  return (
    <Sheet title={props.cat === 'bewegung' ? 'Eigene Aktivität' : 'Eigenes Befinden'} onClose={props.onClose} onBack={props.onBack}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update((s) => D.addTile(s, props.profile.id, { id: D.newId(), cat: props.cat, name: name.trim(), units: [unit] })); props.onClose(); }}>
        <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} required data-first="" autoComplete="off" /></label>
        {PLAIN[props.cat].length > 1 && <Chips label="Womit zählst du es?" options={PLAIN[props.cat].map(unitName)} value={unitName(unit)} onChange={(v) => setUnit(PLAIN[props.cat].find((u) => unitName(u) === v) ?? unit)} />}
        <button className="go">Kachel anlegen</button>
      </form>
    </Sheet>
  );
}

export function OrderSheet(props: { profile: D.Profile; cat: Cat; onClose: () => void; onAdd: (cat: Cat) => void }) {
  const { profile } = props;
  const [cat, setCat] = useState(props.cat);
  const tiles = profile.tiles.filter((t) => t.cat === cat);
  const [gone, setGone] = useState<D.Tile[]>([]);
  return (
    <Sheet title="Kacheln ordnen und entfernen" sub="Einträge bleiben, auch wenn die Kachel weg ist" onClose={props.onClose}>
      <ModeDial small label="Bereich" options={CATS} value={cat} onChange={setCat} />
      <ul className="order" data-fb="Kacheln ordnen: Zeile">
        {tiles.map((t, i) => (
          <li key={t.id}>
            <span>{t.name}</span>
            <button type="button" className="round" aria-label={`${t.name} nach vorn`} title="Nach vorn" aria-disabled={i === 0} onClick={() => update((s) => D.moveTile(s, profile.id, t.id, -1))}><Icon name="chevronUp" size={18} /></button>
            <button type="button" className="round" aria-label={`${t.name} nach hinten`} title="Nach hinten" aria-disabled={i === tiles.length - 1} onClick={() => update((s) => D.moveTile(s, profile.id, t.id, 1))}><Icon name="chevronDown" size={18} /></button>
            {/* A425 (O8, O10): Stecknadel für „Oft genutzt“; dort Ausgeblendetes wieder zeigen */}
            <button type="button" className={`round${O.isPinned(profile, `t:${t.id}`) ? ' is-on' : ''}`} aria-pressed={O.isPinned(profile, `t:${t.id}`)} aria-label={`${t.name} in „Oft genutzt“ anheften`} title="In „Oft genutzt“ anheften" onClick={() => update((s) => D.editProfile(s, profile.id, (x) => O.togglePin(x, `t:${t.id}`)))}><Icon name="pin" size={18} /></button>
            {O.isHidden(profile, `t:${t.id}`) && <button type="button" className="round" aria-label={`${t.name} in „Oft genutzt“ wieder zeigen`} title="In „Oft genutzt“ wieder zeigen" onClick={() => update((s) => D.editProfile(s, profile.id, (x) => O.showHere(x, `t:${t.id}`)))}><Icon name="show" size={18} /></button>}
            <button type="button" className="round" aria-label={`Kachel ${t.name} entfernen`} title="Kachel entfernen" onClick={() => { setGone([t, ...gone]); update((s) => D.removeTile(s, profile.id, t.id)); }}><Icon name="trash" size={18} /></button>
          </li>
        ))}
      </ul>
      {gone.filter((t) => t.cat === cat).map((t) => <button key={t.id} type="button" className="btn btn--wide" data-fb="Kachel zurückholen" onClick={() => { setGone(gone.filter((x) => x !== t)); update((s) => D.addTile(s, profile.id, t)); }}><Icon name="undo" size={18} /> „{t.name}“ zurückholen</button>)}
      {!tiles.length && <p className="hint">Hier gibt es noch keine Kacheln.</p>}
      <button type="button" className="btn btn--wide" onClick={() => props.onAdd(cat)}><Icon name="plus" size={18} /> Kachel hinzufügen</button>
    </Sheet>
  );
}
