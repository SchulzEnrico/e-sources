/** A353 (F-282, F1/F2, A2, M1/M2): Eintragen und Ändern – Menge und Uhrzeit per Scrollrad. */
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as N from '../model/night';
import { BLS_SHORT, BLS_SOURCE, isBls } from '../model/bls';
import { update } from '../model/store';
import { EFFORT, EFFORT_HINT, SHARES, UNITS, canShare, shareName, de, nearest, qty, range, typedNumber, unitName } from '../model/units';
import { extraAmount, sumExtras } from '../model/extras';
import { isCalm } from '../model/stats';
import { AddsEdit, Weighed } from './AddsEdit';
import { pieceName, richtOf, richtText, richtUnits } from '../model/richt';
import { ApplyChanges } from './Apply';
import { CalmTimer } from './CalmTimer';
import { clearDraft, draft, setDraft } from './drafts';
import { GrowText } from './GrowText';
import { Chips, Choices, Sheet } from './Sheet';
import { GUARD_HINT, ModeDial, Wheel } from './Wheel';
import { putVital } from '../model/vitals';
import type { Mix } from '../model/habitRate';
import { MixNote } from './Habits';
import { DishGaps, Ingredients } from './DishSheet';
import { SleepWords, toBed } from './Night';
import { AroundNote, type Extra, MoveVitals, readExtras } from './Body';

const HOW: Record<string, string[]> = {
  essen: ['Ging gut', 'Ging schwer', 'Mir wurde übel', 'Nicht geschafft'],
  trinken: ['Ging gut', 'Ging schwer', 'Mir wurde übel', 'Nicht geschafft'],
  bewegung: ['Tat gut', 'War anstrengend', 'Musste abbrechen'],
};
export const SLEEP = 'Schlaf';
const H = range(0, 23, 1);
const M = range(0, 59, 1);
const p2 = (n: number) => String(n).padStart(2, '0');
/** Getippt darf es mehr sein als am Rad, aber kein Vertipper mit einer Null zu viel */
const TYPE_MAX = (u: string) => Math.max(100, (UNITS[u]?.values.at(-1) ?? 100) * 2);
const split = (t: string) => t.split(':').map(Number) as [number, number];

export function Clock(props: { /** A503: erst antippen, dann drehen */ guard?: boolean; first?: boolean; name: string; value: string; onChange: (t: string) => void }) {
  const [h, m] = split(props.value);
  return (
    <>
      <Wheel guard={props.guard} autoFocus={props.first} label={`${props.name}Stunde`} values={H} value={h} format={p2} onChange={(x) => props.onChange(`${p2(x)}:${p2(m)}`)} />
      <Wheel guard={props.guard} label={`${props.name}Minute`} values={M} value={m} format={p2} onChange={(x) => props.onChange(`${p2(h)}:${p2(x)}`)} />
    </>
  );
}

interface Props { state: D.State; profile: D.Profile; day: string; today: string; tile: D.Tile; entry?: D.Entry; /** A503: die Nacht, nach der gerade gefragt wird */ night?: N.Night; onClose: () => void; onSaved: (id: string) => void; onDeleted: (id: string) => void; onPhoto?: (cat: 'essen' | 'trinken') => void; /** Alkohol zu Beruhigungsmitteln, Opioiden oder GHB (habitRate.ts) */ mixing?: (e: D.Entry) => Mix | null }

export function EntrySheet(props: Props) {
  const { profile, tile, entry, night } = props;
  const sleep = tile.name === SLEEP && tile.cat === 'befinden';
  const last0 = night ? D.lastOf(profile, tile)?.sleep?.up : undefined; const [woke] = useState(() => (night ? N.upOf(night, last0) : null));
  const [bed, setBed] = useState<D.Sleep>(() => { if (entry?.sleep) return entry.sleep; if (night && woke) return { to: D.clock(new Date(night.to)), up: woke.up }; const l = D.lastOf(profile, tile)?.sleep; return { to: l?.to ?? '23:00', up: l?.up ?? '07:00' }; });
  const day = night ? N.dayOfNight(night.to, bed.up) : props.day;
  const key = entry ? `e:${entry.id}` : `n:${profile.id}:${day}:${tile.cat}:${tile.name}`;
  const last = useMemo(() => D.lastOf(profile, tile), []); // eslint-disable-line react-hooks/exhaustive-deps
  // A409 (Doc A409 K1/K2/K7): Vorgabe der Kachel geht vor „wie letztes Mal“; beim Ändern eines alten Eintrags gilt der Eintrag
  const live = profile.tiles.find((t) => t.id === tile.id);
  const [use0] = useState(() => (entry ? undefined : live?.use));
  // A423 (Offen aus A420): Richtgewichte auch beim normalen Eintragen einer BLS-Kachel – Stück zuerst, wenn es eins gibt
  const richt = useMemo(() => (isBls(tile.ref) ? richtUnits(tile.ref) : []), [tile]);
  const units = useMemo(() => [...new Set([...(richt.includes('st') ? ['st'] : []), ...tile.units, ...richt, ...(entry?.unit ? [entry.unit] : [])])].filter(D.knownUnit), [tile, entry, richt]);
  const start = (u: string, want?: number | null) => { const v = UNITS[u]?.values ?? [1]; return v[nearest(v, want ?? (use0?.unit === u ? use0.amount : last?.unit === u ? last.amount! : UNITS[u]?.start ?? 1))]!; };
  const [unit, setUnit] = useState(entry?.unit || (use0 && units.includes(use0.unit) ? use0.unit : last && units.includes(last.unit) ? last.unit : units[0] ?? 'st'));
  const [amount, setAmount] = useState(() => entry?.amount ?? (use0?.unit === unit ? use0.amount : start(unit)));
  const [touched, setTouched] = useState(false);
  const [time, setTime] = useState(entry?.time || D.clock(new Date()));
  const [timed, setTimed] = useState(!!entry?.time);
  const [how, setHow] = useState(entry?.how ?? '');
  const [was, setWas] = useState(() => (entry?.sleep ? N.wordsOf(entry) : [])); const [wc, setWc] = useState(entry?.sleep?.wc ?? 1);
  const [effort, setEffort] = useState(entry?.effort ? EFFORT[entry.effort - 1]! : use0?.effort ? EFFORT[use0.effort - 1] ?? '' : '');
  const [extras, setExtras] = useState<Extra[]>([]); const vit = readExtras(extras, profile.body?.mmol);
  const [note, setNote] = useState(draft(key) ?? entry?.note ?? '');
  // einmal eingestellt, beim nächsten Mal wieder so; fertige Mischungen (Kaffee mit Hafermilch) fragen sonst nach dem Anteil
  const known = entry ? entry.adds : use0 ? (use0.adds ?? []) : last?.adds;
  const ask = !use0 && !known?.length && !!D.mixedOf(tile.ref);
  const [adds, setAdds] = useState<D.Add[]>(known ?? D.mixedOf(tile.ref) ?? []);
  const [done, setDone] = useState(false);
  const mixes = useMemo(() => (tile.cat === 'essen' || tile.cat === 'trinken' ? D.mixesOf(profile, tile, entry?.id) : []), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Werte, die nicht auf einer Raste liegen (z. B. aus einer Datei), bleiben als eigene Raste erhalten
  const values = useMemo(() => { const v = UNITS[unit]?.values ?? [1]; return v.includes(amount) ? v : [...v, amount].sort((a, b) => a - b); }, [unit, amount]);
  const isNow = !entry && day === props.today;
  const timeHint = timed ? `Uhrzeit: ${time}` : entry ? (entry.label ? `Uhrzeit: ${entry.label}` : 'Ohne Uhrzeit') : isNow ? 'Uhrzeit: jetzt' : 'Ohne Uhrzeit – oder am Rad einstellen';

  // Gericht: eine eigene Abschrift der Zutaten – ändern gilt nur für diesen Eintrag, außer man merkt es sich fürs nächste Mal
  const food = props.state.foods.find((f) => f.id === tile.ref);
  const [dish, setDish] = useState<D.Dish | undefined>(entry ? (entry.dish ?? food?.dish) : food?.dish);
  const differs = !!dish && !!food?.dish && JSON.stringify(dish.parts) !== JSON.stringify(food.dish.parts);
  const at = { cat: tile.cat, ...(dish ? { dish } : {}) };
  const info = tile.ref ? D.foodInfo(props.state, tile.ref) : null;
  // A423: selbst gewogen (je Einheit) geht vor dem Richtgewicht und wird über `lastPer` fürs nächste Mal gemerkt
  const [weigh, setWeigh] = useState<Record<string, number | undefined>>({});
  const hasRicht = !!richtOf(tile.ref, unit);
  const own = unit in weigh ? weigh[unit] : entry?.per && entry.unit === unit ? entry.per : tile.per?.[unit] ?? (hasRicht ? D.lastPer(props.state, profile, tile.ref, unit) : undefined); // deine Tasse, deine Scheibe
  const approx = hasRicht && !own; const ap = approx ? '≈ ' : '';
  const total = D.gramsOf(props.state, { ref: tile.ref, unit, amount, ...(own ? { per: own } : {}), ...at });
  const nut = info && D.showsNumbers(profile) ? D.sumNutrients(D.partsOf(props.state, tile.ref, total, adds, at)) : {};
  const all = D.NUTRIENTS.filter(([id]) => nut[id] !== undefined).map(([id, n, u]) => [n, `${nut[id]! > 0 ? ap : ''}${de(Math.round(nut[id]! * 10) / 10)} ${u}`] as const);
  const extra = info && D.showsNumbers(profile) ? sumExtras(D.partsOf(props.state, tile.ref, total, adds, at)).map((x) => [x.name, extraAmount(x)] as const) : [];
  const source = D.sourceOf(tile.ref);

  // Eigenes Produkt ohne Gewicht je Portion: hier gleich nachtragen, sonst gibt es keine Nährwerte
  const sizeless = !!food?.per100 && !food.portion && !own && !!unit && unit !== food.base && D.showsNumbers(profile);
  const [size, setSize] = useState('');
  const sizeOk = typedNumber(size, 0.1, 5000);

  const build = (run?: { minutes: number; from: string }): D.Entry => ({
      id: entry?.id ?? D.newId(), day, cat: tile.cat, name: tile.name, created: entry?.created ?? Date.now(),
      ...(sleep
        ? { unit: 'schlaf', amount: D.sleepMinutes(bed), time: bed.up, sleep: { to: bed.to, up: bed.up, ...(was.length ? { was } : {}), ...(wc > 1 && was.includes(N.WC) ? { wc } : {}), ...(bed.woke?.length ? { woke: bed.woke } : {}) } }
        : run ? { unit: 'min', amount: run.minutes, time: run.from }
        : { unit, amount: entry && entry.amount === null && !touched ? null : amount, time: timed ? time : isNow ? D.clock(new Date()) : '' }),
      ...(entry?.label && !timed ? { label: entry.label, sort: entry.sort } : {}),
      ...(dish ? { dish } : {}), ...(adds.length ? { adds } : {}), ...(own ? { per: own } : {}), ...(sleep ? (was.length ? { how: N.wordsText(was, wc) } : {}) : how ? { how } : {}), ...(effort ? { effort: EFFORT.indexOf(effort) + 1 } : {}), ...(note.trim() ? { note } : {}), ...(tile.ref ? { ref: tile.ref } : {}),
  });
  const save = (run?: { minutes: number; from: string }) => {
    if (!vit) { document.querySelector<HTMLElement>('.movevit [aria-invalid=true]')?.focus(); return; }
    if (done) return;
    const b = build(run); const e = night ? N.nightEntry(night, b.sleep!, b.created, { ...(b.how ? { how: b.how } : {}), ...(b.note ? { note: b.note } : {}) }) : b;
    // Körperwerte zur Bewegung: „dabei“ und „danach“ liegen hinter dem Beginn, gemerkt wird die Uhrzeit des Eintrags
    update((s) => D.editProfile(D.putEntry(s, profile.id, e), profile.id, (p) => vit.reduce((x, v, i) => putVital(x, { id: D.newId(), day, time: e.time, entry: e.id, created: Date.now() + i, ...v }), night ? N.closeNight(p, night.id) : p)));
    clearDraft(key);
    setDone(true);
    window.setTimeout(() => props.onSaved(e.id), 450);
  };
  // A503: Auf einem anderen Gerät beantwortet – hier nicht noch einmal fragen
  const answered = !!night && (profile.night?.id !== night.id || !!profile.night.done);
  useEffect(() => { if (answered && !done) props.onClose(); }, [answered]); // eslint-disable-line react-hooks/exhaustive-deps
  // A3: ruhiger Timer – nur bei Ruhe-Aktivitäten, beim neuen Eintrag von heute
  const [calm, setCalm] = useState('');
  const canTime = !entry && isNow && unit === 'min' && isCalm({ cat: tile.cat, name: tile.name, unit, ref: tile.ref });
  const changeUnit = (u: string) => {
    const g = tile.ref ? D.foodInfo(props.state, tile.ref) : null;
    const a = tile.per?.[unit] ?? g?.gram(unit);
    const b = tile.per?.[u] ?? g?.gram(u);
    setUnit(u);
    setTouched(true);
    setAmount(start(u, a != null && b ? (amount * a) / b : null)); // 2 Scheiben Brot → etwa 90 g
  };

  // A409 (K1/K2/K7): Vorgabe der Kachel – Einheit, Menge, „Dazu“, Anstrengung
  const useNow: D.TileUse = { unit, amount: amount ?? 0, ...(adds.length ? { adds } : {}), ...(tile.cat === 'bewegung' && effort ? { effort: EFFORT.indexOf(effort) + 1 } : {}) };
  const [useBase, setUseBase] = useState<D.TileUse>(() => live?.use ?? useNow);
  const useDiffers = !D.sameUse(useNow, useBase);
  const useWhat = tile.cat === 'bewegung' ? 'Einheit, Menge oder Anstrengung' : tile.cat === 'essen' || tile.cat === 'trinken' ? 'Einheit, Menge oder „Dazu“' : 'Einheit oder Menge';
  const applyUse = (): string => { if (!live) return 'Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.'; update((s) => D.setTileUse(s, profile.id, live.id, useNow)); setUseBase(useNow); return 'Für die Kachel gemerkt ✓'; };
  return (
    <Sheet place={entry ? 'Eintrag ändern' : 'Eintragen'} title={tile.name} sub={`${night ? `Nacht zu ${D.dayLower(day, props.today, true)}` : `${entry ? 'Eintrag ändern' : 'Eintragen'} · ${D.dayName(day, props.today)}`}`} onClose={props.onClose}
      foot={<>{all.length > 0 && <p className="foot__nut">{ap}{D.shortNutrients(nut)}</p>}<button type="button" className="go" onClick={() => save()}>{done ? (entry ? 'Gespeichert ✓' : 'Eingetragen ✓') : entry ? 'Speichern' : 'Eintragen'}</button></>}>
      <MixNote mix={sleep ? null : (props.mixing?.(build()) ?? null)} />
      {!sleep && units.length > 1 && <ModeDial small label="Womit zählst du?" options={units.map((u) => ({ id: u, name: unitName(u) }))} value={unit} onChange={changeUnit} />}
      {sleep ? (
        <>
          {!entry && !night && !N.isOpen(profile.night) && props.day === props.today && <button type="button" className="btn btn--wide" data-fb="Zu Bett gegangen" onClick={() => { toBed(profile); props.onClose(); }}><Icon name="moon" size={18} /> <span>Jetzt zu Bett gegangen<small className="soft">Hält die Uhrzeit fest. Beim Aufstehen fragt ES-zen, wie der Schlaf war.</small></span></button>}
          {night && !!night.up && <button type="button" className="btn btn--wide" data-fb="Noch Nacht" onClick={() => { update((s) => D.editProfile(s, profile.id, (p) => N.stillNight(p, Date.now()))); props.onClose(); }}><Icon name="moon" size={18} /> <span>Noch Nacht<small className="soft">Nur kurz wach. ES-zen fragt später noch einmal.</small></span></button>}
          <div className="wheels wheels--sleep"><Clock guard={!!night} first={!night} name="Zu Bett, " value={bed.to} onChange={(to) => setBed({ ...bed, to })} /><Clock guard={!!night} name="Auf, " value={bed.up} onChange={(up) => setBed({ ...bed, up })} /></div>
          <p className="hint" role="status">{bed.to} bis {bed.up} – {D.hours(D.sleepMinutes(bed))}{night?.woke.length ? `, wach um ${N.wokeText(night)}` : bed.woke?.length ? `, wach um ${bed.woke.join(', ')}` : ''}</p>
          {night && <p className="hint">{GUARD_HINT}</p>}
          {woke?.guess && <p className="hint">ES-zen wurde erst später geöffnet. Stell ein, wann du aufgestanden bist.</p>}
        </>
      ) : (
        <>
          <div className="wheels">
            <Wheel autoFocus label={unit === 'stufe' ? 'Wie stark' : 'Menge'} values={values} value={amount} format={(v) => qty(v, unit)} onChange={(v) => { setTouched(true); setAmount(v); }} type={unit === 'stufe' ? undefined : { max: TYPE_MAX(unit), done: (v) => { setTouched(true); setAmount(v); } }} />
            <Clock name="" value={time} onChange={(t) => { setTimed(true); setTime(t); }} />
          </div>
          {unit !== 'stufe' && <p className="hint">Menge drehen oder in der Mitte antippen und die Zahl tippen</p>}
          {(tile.cat === 'essen' || tile.cat === 'trinken') && canShare(unit) && <Chips label={`Nur ein Teil von 1 ${UNITS[unit]!.one}?`} options={SHARES.map(([, n]) => n)} value={shareName(amount)} onChange={(n) => { setTouched(true); setAmount(SHARES.find(([, x]) => x === n)?.[0] ?? 1); }} />}
          <p className="hint">{timeHint}{timed && <button type="button" className="link" onClick={() => setTimed(false)}>{isNow ? 'auf jetzt stellen' : 'ohne Uhrzeit'}</button>}</p>
        </>
      )}
      {dish && (tile.cat === 'essen' || tile.cat === 'trinken') && (
        <details className="more dishbox" data-fb="Das ist drin">
          <summary><span>Das ist drin<small className="soft">{D.dishText(dish).slice(4)}</small></span></summary>
          <Ingredients state={props.state} profile={profile} cat={tile.cat} foodId={tile.ref} keepOne label={dish.makes === 1 ? `Für 1 ${UNITS[food?.portion?.unit ?? unit]?.one ?? 'Portion'}` : `Für ${qty(dish.makes, food?.portion?.unit ?? unit)} zusammen`} parts={dish.parts} onChange={(parts) => setDish({ ...dish, parts })} />
          {D.showsNumbers(profile) && <DishGaps state={props.state} dish={dish} />}
          <p className="hint hint--left">Was du hier änderst, gilt nur für diesen Eintrag.</p>
          {food?.dish && <ApplyChanges label="Gericht ändern" fb="Gericht ändern" differs={differs} onApply={() => { update((s) => D.putFood(s, D.dishFood(s, { id: food.id, name: food.name, cat: food.cat, unit: food.portion!.unit, dish: dish!, created: food.created, ...(food.shared ? { shared: food.shared } : {}), ...(food.steps ? { steps: food.steps } : {}) }))); return 'Fürs nächste Mal gemerkt ✓'; }}
            hint="Änderst du die Zutaten, ist der Knopf rot umrandet. „Änderungen übernehmen“ merkt sie fürs nächste Mal, eingetragen wird erst unten." />}
        </details>
      )}
      {food?.dish && food.steps?.trim() && <details className="more dishbox" data-fb="Zubereitung"><summary>Zubereitung</summary><p className="steps__text">{food.steps}</p></details>}
      {hasRicht && (tile.cat === 'essen' || tile.cat === 'trinken') && <Weighed key={unit} a={own ? { per: own } : {}} unit={unit} label={unit === 'st' ? (pieceName(tile.ref) ?? UNITS[unit]!.one) : UNITS[unit]!.one} hint={richtText(tile.ref, unit, UNITS[unit]!.one)} onSet={(per) => setWeigh((w) => ({ ...w, [unit]: per }))} />}
      {sizeless && <div className="sizeask"><label className="field">Wie viel {food.base} {food.base === 'g' ? 'wiegt' : 'hat'} 1 {UNITS[unit]?.one}?<input value={size} inputMode="decimal" autoComplete="off" onChange={(e) => setSize(e.target.value)} placeholder={food.base === 'g' ? 'z. B. 35' : 'z. B. 250'} /></label><button type="button" className="btn" aria-disabled={sizeOk === null} onClick={() => sizeOk !== null && update((s) => D.putFood(s, { ...food, portion: { unit, amount: sizeOk } }))}>Übernehmen</button><p className="hint hint--left">Dann stimmen die Nährwerte für deine Menge, auch beim nächsten Mal.</p></div>}
      {canTime && <button type="button" className="btn btn--wide" onClick={() => setCalm(D.clock(new Date()))}><Icon name="play" size={18} /> Timer für {qty(amount, 'min')} starten<small className="soft">trägt am Ende von selbst ein</small></button>}
      {calm && <CalmTimer name={tile.name} minutes={amount} onClose={() => setCalm('')} onDone={(minutes) => { save({ minutes, from: calm }); setCalm(''); }} />}
      {(tile.cat === 'trinken' || tile.cat === 'essen') && <AddsEdit mixes={mixes} state={props.state} tile={tile} adds={adds} onChange={setAdds} onPhoto={props.onPhoto} total={tile.cat === 'trinken' ? total : null} ask={ask} onTake={entry ? () => update((s) => D.putEntry(s, profile.id, build())) : undefined} numbers={D.showsNumbers(profile)} />}
      {all.length + extra.length > 0 && <details className="more"><summary>Alle Nährwerte dieser Menge</summary><dl className="vals">{[...all, ...extra].map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>{approx && <p className="hint hint--left">„≈“: mit Richtgewicht gerechnet. Wiegen macht es genauer – trag dein Gewicht oben unter „Selbst gewogen“ ein.</p>}{source && <p className="hint hint--left">{isBls(tile.ref) ? <>Werte aus: {BLS_SOURCE.name} („{source.slice(BLS_SHORT.length + 2)}“), Lizenz <a href={BLS_SOURCE.licenseUrl} target="_blank" rel="noreferrer">{BLS_SOURCE.license}</a>.</> : <>Richtwerte aus: {D.SOURCE}, „{source}“.</>}</p>}{dish && <p className="hint hint--left">Gerechnet aus den Zutaten. Richtwerte für Zutaten aus der Liste: {D.SOURCE}; aus dem BLS: {BLS_SOURCE.name} ({BLS_SOURCE.license}).</p>}</details>}
      {sleep ? <SleepWords profile={profile} was={was} wc={wc} onChange={(w, n) => { setWas(w); setWc(n); }} />
        : HOW[tile.cat] && <Chips label="Wie ging es? (wenn du magst)" options={HOW[tile.cat]!} value={how} onChange={setHow} />}
      {tile.cat === 'bewegung' && unit !== 'steps' && <Choices label="Anstrengung (wenn du magst)" options={EFFORT.map((e, i) => ({ id: e, name: e, hint: EFFORT_HINT[i]! }))} value={effort} onChange={(e) => setEffort(e ?? '')} />}
      {entry && tile.cat === 'bewegung' && <AroundNote state={props.state} profile={profile} entry={entry} />}
      {tile.cat === 'bewegung' && <MoveVitals profile={profile} entry={entry} list={extras} onChange={setExtras} />}
      {live && !sleep && amount !== null && <ApplyChanges label="Kachel ändern" differs={useDiffers} onApply={applyUse} hint={`Änderst du ${useWhat} oben, ist der Knopf rot umrandet. „Änderungen übernehmen“ merkt das als Vorgabe dieser Kachel fürs nächste Antippen. Eingetragen wird erst unten.`} />}
      <GrowText label="Notiz (wenn du magst)" value={note} onChange={(t) => { setNote(t); setDraft(key, t); }} rows={1} />
      {entry && <button data-del="" type="button" className="link link--wide" onClick={() => { clearDraft(key); props.onDeleted(entry.id); }}>Eintrag löschen</button>}
    </Sheet>
  );
}
