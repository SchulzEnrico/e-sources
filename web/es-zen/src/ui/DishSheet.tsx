/**
 * A369 (F-282, N4): Gericht aus mehreren Lebensmitteln bzw. Mischung aus Getränk und Zutaten. Die Werte kommen immer aus den Zutaten.
 * `Ingredients` steht auch beim Eintragen („Das ist drin“): Dort gilt eine Änderung nur für diesen Eintrag.
 */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { FREE_VOL, volFor } from '../model/habitRate';
import { agreed } from '../model/habits';
import { current, update } from '../model/store';
import { UNITS, qty, range } from '../model/units';
import { AddsEdit } from './AddsEdit';
import { FoodForm, PLAIN } from './FoodForm';
import { useRenamed } from './Renamed';
import { useNote } from './Meds';
import { Chips, Sheet } from './Sheet';
import { Wheel } from './Wheel';
import { GrowText } from './GrowText';
import { nutriTable } from '../model/nutriTable';
import { NutriTableView } from './NutriCalc';

const MAKES = range(1, 20, 1);
type Eat = 'essen' | 'trinken';

export function Ingredients(props: { state: D.State; profile: D.Profile; cat: Eat; foodId?: string; label: string; parts: D.Add[]; keepOne?: boolean; onChange: (l: D.Add[]) => void }) {
  const [make, setMake] = useState<Eat | null>(null);
  const [fresh, setFresh] = useState('');
  const made = (f: D.Food) => { const unit = D.foodUnits(f)[0]!; props.onChange([...props.parts, { name: f.name, ref: f.id, unit, amount: UNITS[unit]?.start ?? 1 }]); setMake(null); setFresh(f.id); };
  return (
    <>
      <AddsEdit dish={props.label} keepOne={props.keepOne} fresh={fresh} state={props.state} tile={{ id: '', name: '', units: [], cat: props.cat, ref: props.foodId }} adds={props.parts} onChange={props.onChange} onPhoto={setMake} numbers={D.showsNumbers(props.profile)} />
      {make && <FoodForm cat={make} profile={props.profile} onClose={() => setMake(null)} onMade={made} />}
    </>
  );
}
/** Was fehlt, damit gerechnet werden kann */
export function DishGaps({ state, dish }: { state: D.State; dish: D.Dish }) {
  const gaps = D.dishGaps(state, dish);
  return gaps.length > 0 && <p className="hint hint--left">Ohne Nährwerte oder Gewicht: {gaps.join(', ')}. Deshalb steht hier keine Summe.</p>;
}

export function DishForm(props: { state: D.State; profile: D.Profile; cat: Eat; food?: D.Food; name?: string; /** A419: aus „Nährwerte berechnen“ */ parts?: D.Add[]; makes?: number; /** A420: aus „Rezept übernehmen“ */ steps?: string; onBack?: () => void; onClose: () => void; onEat?: (t: D.Tile) => void }) {
  const { state, profile, cat, food: f } = props; const eat = cat === 'essen';
  const [name, setName] = useState(f?.name ?? props.name ?? '');
  const [parts, setParts] = useState<D.Add[]>(f?.dish?.parts ?? props.parts ?? []);
  const [makes, setMakes] = useState(f?.dish?.makes ?? props.makes ?? 1);
  const units = PLAIN[cat].filter((u) => !['g', 'ml', 'lo', 'hv'].includes(u));
  const [unit, setUnit] = useState(f?.portion?.unit ?? (eat ? 'por' : 'gl'));
  const [tried, setTried] = useState(false);
  const [steps, setSteps] = useState(f?.steps ?? props.steps ?? '');
  const dish: D.Dish = { parts, makes };
  // A449: umbenannt und es gibt frühere Einträge – dann bleibt das Fenster für die Frage offen, der Knopf unten heißt „Fertig“
  const ren = useRenamed(profile.id, '.sheet .go'); const [said, say] = useNote(); const [kept, setKept] = useState(''); const now = JSON.stringify([name.trim(), parts, makes, unit, steps]); const leave = () => { if (f && props.onBack) props.onBack(); else props.onClose(); };
  const twin = profile.tiles.some((t) => D.sameTile(t, { name: name.trim(), cat }) && t.ref !== f?.id);
  const size = parts.length ? D.dishSize(state, dish, cat) : null;
  const dry = !eat && parts.length > 0 && !size;
  const bad = !name.trim() || twin || !parts.length || dry;
  const word = UNITS[unit]!;
  const one = parts.length ? D.shortNutrients(D.dishNutrients(state, dish, 1)) : ''; const all = parts.length ? D.shortNutrients(D.dishNutrients(state, dish, makes)) : '';
  const wet = eat && parts.some((a) => (state.foods.find((x) => x.id === a.ref)?.cat ?? D.poolCat(a.ref)) === 'trinken');
  const boozy = wet && agreed(profile) && parts.some((a) => volFor(state, a.name, a.ref) > FREE_VOL);
  const save = (eatNow?: boolean) => {
    if (kept === now) { leave(); return; }
    setTried(true);
    if (bad) { window.setTimeout(() => [...document.querySelectorAll('dialog[open]')].at(-1)?.querySelector('.err')?.scrollIntoView({ block: 'center' })); return; } // steht weiter oben als der Knopf
    const food = D.dishFood(state, { id: f?.id ?? D.newId(), name: name.trim(), cat, unit, dish, created: f?.created ?? Date.now(), ...(f?.shared ? { shared: f.shared } : {}), ...(steps.trim() ? { steps } : {}) }); const tile = D.tileFromFood(food);
    const was = f && profile.tiles.find((t) => t.ref === f.id);
    update((s) => { const t = D.putFood(s, food); return f ? t : D.addTile(t, profile.id, tile); });
    if (eatNow && props.onEat) { props.onEat(tile); return; }
    const own = was && current().profiles.find((x) => x.id === profile.id)?.tiles.find((t) => t.id === was.id);
    if (was && own && own.name !== was.name && ren.ask('tile', was.id, { name: was.name })) { setKept(now); say('Gespeichert ✓'); return; }
    leave();
  };
  const values = [...MAKES, ...(MAKES.includes(makes) ? [] : [makes])].sort((a, b) => a - b);
  return (
    <Sheet title={f ? (eat ? 'Gericht ändern' : 'Mischung ändern') : eat ? 'Neues Gericht' : 'Neue Mischung'} sub={eat ? 'Aus mehreren Lebensmitteln' : 'Zum Beispiel Pulver und Hafermilch'} onClose={props.onClose} onBack={props.onBack}>
      <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} data-first={f ? undefined : ''} autoComplete="off" aria-invalid={tried && (!name.trim() || twin)} placeholder={eat ? 'z. B. Kartoffeln mit Steak und Bohnen' : 'z. B. Protein-Drink'} /></label>
      {twin ? <p className="err" role="alert">Eine Kachel mit diesem Namen gibt es hier schon.</p> : tried && !name.trim() && <p className="err" role="alert">Bitte einen Namen eingeben.</p>}
      <Ingredients state={state} profile={profile} cat={cat} foodId={f?.id} label={parts.length ? 'Das kommt hinein' : 'Was kommt hinein?'} parts={parts} onChange={setParts} />
      {tried && !parts.length && <p className="err" role="alert">Bitte mindestens eine Zutat dazunehmen.</p>}
      {dry && <p className={tried ? 'err' : 'hint hint--left'} role={tried ? 'alert' : undefined}>Es fehlt noch ein Getränk, zum Beispiel Wasser oder Milch. Daraus ergibt sich die Trinkmenge.</p>}
      {wet && <p className="hint hint--left">Flüssiges im Gericht zählt nicht zur Trinkmenge. Für einen Shake nimm im Bereich „Trinken“ den Knopf „Getränk mischen“.</p>}
      {boozy && <p className="hint hint--left">Alkohol im Gericht zählt bei den Gewohnheiten nicht mit. Beim Kochen verfliegt ein Teil, und wie viel übrig bleibt, lässt sich nicht bestimmen. Kommt er ungekocht hinein, zum Beispiel im Rumtopf, trag ihn unter „Trinken“ ein.</p>}
      <Chips label="Womit zählst du es?" options={units.map((u) => UNITS[u]!.one)} value={word.one} onChange={(v) => setUnit(units.find((u) => UNITS[u]!.one === v) ?? unit)} />
      <div className="makes"><p className="qname" aria-hidden="true">Wie viele {word.many} werden daraus?</p><Wheel short label={`Wie viele ${word.many} werden daraus?`} values={values} value={makes} format={(v) => qty(v, unit)} onChange={setMakes} type={{ max: 100, done: setMakes }} /></div>
      <p className="hint hint--left">Kochst du für mehrere oder für mehrere Tage, stell hier alles zusammen ein. Beim Eintragen wählst du, wie viel du davon hattest.</p>
      {D.showsNumbers(profile) && parts.length > 0 && <>
        {(one || all) && <div className="percalc" role="status"><p><b>1 {word.one}{!eat && size ? ` (etwa ${Math.round(size)} ml)` : ''}</b>{one}</p>{makes !== 1 && <p><b>Alles zusammen</b>{all}</p>}</div>}
        <DishGaps state={state} dish={dish} />
        <details className="more ntab__more"><summary>Nährwerttabelle wie auf der Packung</summary><NutriTableView t={nutriTable(D.calcParts(state, parts), { portions: makes })} unit={eat ? 'g' : 'ml'} portions={makes} portionWord={word.one} /></details>
      </>}
      {eat && <GrowText label="Zubereitung (wenn du magst)" hint="z. B. Zwiebeln anschwitzen, 20 Minuten köcheln" value={steps} onChange={setSteps} instant />}
      {f && <p className="hint hint--left">Das gilt ab dem nächsten Eintrag. Was schon eingetragen ist, bleibt, wie es war. Bei einem neuen Namen fragt ES-zen, ob frühere Einträge mit umbenannt werden sollen.</p>}
      {f && <p className="took" role="status">{said}</p>}
      {ren.el}
      <button type="button" className="go" onClick={() => save()}>{f ? kept === now ? 'Fertig' : 'Speichern' : 'Anlegen und als Kachel zeigen'}</button>
      {!f && props.onEat && <button type="button" className="btn btn--wide" onClick={() => save(true)}><Icon name={eat ? 'catFood' : 'drop'} size={18} /> <span>Anlegen und gleich eintragen<small className="soft">Danach wählst du, wie viel du davon {eat ? 'gegessen' : 'getrunken'} hast</small></span></button>}
    </Sheet>
  );
}
