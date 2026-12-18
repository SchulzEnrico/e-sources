/**
 * A380 (F-282, Doc A379 SC1–SC6): Strichcode übergeordnet – ein Knopf auf der ersten Ansicht für Essen, Trinken und Genussmittel.
 * Ablauf wie in „Strichcode“ (A371). Neu: Nach dem Lesen fragt „Wohin gehört es?“ mit drei Knöpfen. Vorgewählt ist nur, was
 * Open Food Facts nahelegt (immer „bitte prüfen“); nicht erkannt → nichts vorgewählt. Der Bereich ist immer von Hand wählbar,
 * auch zum Korrigieren eines schon angelegten Produkts. Genussmittel = Gewohnheiten (nur mit Einwilligung, Doc A362).
 */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as H from '../model/habits';
import { type OffFood } from '../model/openFood';
import { pznOfEan } from '../model/medLabel';
import type { Med } from '../model/meds';
import { type Art, ARTS, artName, artOf, artOfFood, GENUSS_VOL, moveFood } from '../model/scanArt';
import { update } from '../model/store';
import { CodeSheet } from './CodeSheet';
import { FoodForm } from './FoodForm';
import { Sheet } from './Sheet';

/** Gruppen, die man über einen Strichcode anlegen kann (Medikamente kommen über „Medikamente“) */
const GENUSS: H.GroupId[] = ['alk', 'nik', 'vape', 'koff', 'can', 'eigen'];

export function ScanBar(props: { onOpen: () => void }) {
  return (
    <div className="syncbar scanbar" data-fb="Strichcode übergeordnet">
      <button type="button" className="btn" onClick={props.onOpen}><Icon name="barcode" size={20} /> Strichcode</button>
      <p>Essen, Trinken oder Genussmittel – wiederfinden oder neu anlegen</p>
    </div>
  );
}

/** SC6: drei Knöpfe, immer von Hand wählbar */
export function ArtPick(props: { value: Art | null; onChange: (a: Art) => void; label?: string }) {
  return (
    <fieldset className="chips arts">
      <legend>{props.label ?? 'Wohin gehört es?'}</legend>
      {ARTS.map((a) => <button key={a.id} type="button" className="chip" data-fb={`Art: ${a.name}`} aria-pressed={props.value === a.id} onClick={() => props.onChange(a.id)}><span>{a.name}<small>{a.hint}</small></span></button>)}
    </fieldset>
  );
}

type View = { k: 'scan' } | { k: 'art'; code: string; off?: OffFood } | { k: 'form'; cat: 'essen' | 'trinken'; code?: string; off?: OffFood; food?: D.Food; name?: string; from: 'scan' | 'art' };

export function ScanAll(props: { state: D.State; profile: D.Profile; onClose: () => void; onBack?: () => void;
  onEat: (t: D.Tile) => void; onHabit: (t: H.HabitTile) => void; /** Gewohnheiten einrichten */ onSetup: () => void; /** A380 Teil B: in den Medikamenten-Plan */ onMed: (seed: Partial<Med>) => void }) {
  const { state, profile } = props;
  const [view, setView] = useState<View>({ k: 'scan' });
  if (view.k === 'form') return <FoodForm food={view.food} name={view.name} code={view.code} off={view.off} cat={view.cat} profile={profile} onBack={() => setView(view.from === 'art' && view.code ? { k: 'art', code: view.code, off: view.off } : { k: 'scan' })} onClose={props.onClose} onEat={props.onEat} />;
  if (view.k === 'art') return <ArtStep {...props} code={view.code} off={view.off} onBack={() => setView({ k: 'scan' })} onForm={(cat, name) => setView({ k: 'form', cat, code: view.code, off: view.off, name, from: 'art' })} />;
  return (
    <CodeSheet state={state} profile={profile} onBack={props.onBack} onClose={props.onClose}
      onEat={(f) => props.onEat(profile.tiles.find((t) => t.ref === f.id) ?? D.tileFromFood(f))}
      onTile={(f) => update((s) => { const t = profile.tiles.find((x) => x.ref === f.id); return t ? D.removeTile(s, profile.id, t.id) : D.addTile(s, profile.id, D.tileFromFood(f)); })}
      onEdit={(f) => setView({ k: 'form', cat: f.cat, food: f, from: 'scan' })}
      onNew={(code, off) => setView({ k: 'art', code, ...(off ? { off } : {}) })}
      art={(f) => <FoundArt key={f.id} food={f} onEdit={(x) => setView({ k: 'form', cat: x.cat, food: x, from: 'scan' })} />}
      other={(code) => { const pzn = pznOfEan(code); if (pzn) return <MedHit key={code} pzn={pzn} onMed={props.onMed} />; const t = H.habitByCode(profile, code); return t ? <HabitHit key={t.id} tile={t} profile={profile} onHabit={props.onHabit} onForm={(cat) => setView({ k: 'form', cat, code, name: t.name, from: 'scan' })} /> : null; }} />
  );
}

/** Schon angelegtes Produkt: Bereich zeigen und korrigieren */
function FoundArt(props: { food: D.Food; onEdit: (f: D.Food) => void }) {
  const f = props.food;
  const now = artOfFood(f);
  const [want, setWant] = useState<Art>(now);
  const [moved, setMoved] = useState('');
  const move = (cat: 'essen' | 'trinken') => { update((s) => moveFood(s, f.id, cat)); setMoved(`nach ${artName(cat)} verschoben ✓`); window.setTimeout(() => setMoved(''), 1500); };
  return (
    <>
      <ArtPick label="Bereich – bei Bedarf ändern" value={want} onChange={setWant} />
      {moved && <p className="took" role="status"><Icon name="check" size={18} /> {moved}</p>}
      {want !== now && (want === 'genuss'
        ? <><p className="hint hint--left">Genussmittel heißen in ES-zen „Gewohnheiten“. Ein Getränk zählt dort, wenn im Produkt mehr als 0,5 % vol Alkohol stehen – es bleibt dabei unter Trinken und zählt als Trinkmenge. Tabak, Vape und Ähnliches legst du unter Gewohnheiten als Kachel an.</p>
          <button type="button" className="btn btn--wide" data-fb="Strichcode: Alkohol eintragen" onClick={() => { if (f.cat !== 'trinken') update((s) => moveFood(s, f.id, 'trinken')); props.onEdit({ ...f, cat: 'trinken' }); }}><Icon name="rename" size={18} /> {f.cat === 'trinken' ? 'Alkohol im Produkt eintragen' : 'Nach Trinken verschieben und Alkohol eintragen'}</button></>
        : now === 'genuss' && want === 'trinken'
          ? <><p className="hint hint--left">Mit {String(f.vol?.v ?? '').replace('.', ',')} % vol zählt es als Trinkmenge und – bei eingerichteten Gewohnheiten – zugleich als Alkohol. Stimmt der Wert nicht, ändere ihn im Produkt (alkoholfrei: „&lt; 0,5“).</p>
            <button type="button" className="btn btn--wide" data-fb="Strichcode: Produkt ändern" onClick={() => props.onEdit(f)}><Icon name="rename" size={18} /> Alkohol im Produkt ändern</button></>
          : <button type="button" className="btn btn--wide" data-fb="Strichcode: verschieben" onClick={() => { move(want as 'essen' | 'trinken'); setWant(want); }}><Icon name="arrowRight" size={18} /> Nach {artName(want)} verschieben</button>)}
    </>
  );
}

/** Strichcode gehört zu einer Kachel unter Gewohnheiten */
function HabitHit(props: { tile: H.HabitTile; profile: D.Profile; onHabit: (t: H.HabitTile) => void; onForm: (cat: 'essen' | 'trinken') => void }) {
  const t = props.tile;
  const [want, setWant] = useState<Art>('genuss');
  return (
    <div className="codehit" role="status">
      <p>Das ist <b data-fb="Strichcode: Gewohnheit">{t.name}</b> (Genussmittel · Gewohnheiten · {H.groupOf(t.group).name}).</p>
      <button type="button" className="go" data-fb="Strichcode: Gewohnheit eintragen" onClick={() => props.onHabit(t)}>Eintragen</button>
      <ArtPick label="Bereich – bei Bedarf ändern" value={want} onChange={setWant} />
      {want !== 'genuss' && <button type="button" className="btn btn--wide" data-fb="Strichcode: als Produkt anlegen" onClick={() => { update((s) => D.editProfile(s, props.profile.id, (p) => H.dropHabitCode(p, t.code!))); props.onForm(want); }}><Icon name="plus" size={18} /> <span>Als Produkt unter {artName(want)} anlegen<small className="soft">Der Strichcode wandert mit, die Kachel unter Gewohnheiten bleibt.</small></span></button>}
    </div>
  );
}

/** „Wohin gehört es?“ – nach dem Nachsehen bei Open Food Facts oder bei „Selbst anlegen“ */
function ArtStep(props: { state: D.State; profile: D.Profile; code: string; off?: OffFood; onBack: () => void; onClose: () => void; onForm: (cat: 'essen' | 'trinken', name: string) => void; onHabit: (t: H.HabitTile) => void; onSetup: () => void; onMed: (seed: Partial<Med>) => void }) {
  const { profile, off } = props;
  const guess = off ? artOf(off) : { art: null, why: '' };
  const [art, setArt] = useState<Art | null>(guess.art);
  const [group, setGroup] = useState<H.GroupId | ''>(guess.art === 'genuss' ? 'alk' : '');
  const [name, setName] = useState(off?.name ?? '');
  const [tried, setTried] = useState(false);
  const ok = H.agreed(profile);
  const said = guess.art ? `Vorschlag laut Open Food Facts: ${artName(guess.art)} (${guess.why}). Bitte prüfen – du kannst es hier ändern.`
    : guess.supp ? 'Laut Open Food Facts ein Nahrungsergänzungsmittel. Bitte wähle selbst, wohin es gehört.'
      : off ? 'Open Food Facts nennt keine Art. Bitte wähle selbst, wohin es gehört.' : 'Bitte wähle, wohin es gehört.';
  const asTile = () => {
    setTried(true);
    if (!name.trim() || !group || group === 'alk') return;
    const tile: H.HabitTile = { id: D.newId(), group, name: name.trim(), code: props.code };
    update((s) => D.editProfile(s, profile.id, (p) => H.addHabitTile(p, tile)));
    props.onHabit(tile);
  };
  return (
    <Sheet place="Wohin gehört es?" title="Wohin gehört es?" sub={off?.name || 'Neues Produkt zum Strichcode'} onClose={props.onClose} onBack={props.onBack}>
      <p className="looked" role="status">{said}</p>
      {guess.supp && <button type="button" className="btn btn--wide" data-fb="Strichcode: Nahrungsergänzung" onClick={() => props.onMed({ name: name.trim() || undefined, group: 'erg', code: props.code })}><Icon name="catHealth" size={18} /> <span>Als Nahrungsergänzung in den Medikamenten-Plan<small className="soft">mit Einnahmezeiten und Erinnerung wie bei Medikamenten</small></span></button>}
      <ArtPick value={art} onChange={(a) => { setArt(a); if (a === 'genuss' && !group) setGroup(guess.art === 'genuss' ? 'alk' : ''); }} />
      {art === 'genuss' && (
        <fieldset className="chips arts">
          <legend>Was ist es?</legend>
          {GENUSS.map((g) => <button key={g} type="button" className="chip" aria-pressed={group === g} onClick={() => setGroup(g)}><span>{H.groupOf(g).name}<small>{g === 'alk' ? `Getränk über ${String(GENUSS_VOL).replace('.', ',')} % vol` : H.groupOf(g).hint}</small></span></button>)}
        </fieldset>
      )}
      {art === 'genuss' && group === 'alk' && <>
        <p className="hint hint--left">Es steht unter Trinken und zählt als Trinkmenge. Mit eingerichteten Gewohnheiten zählt es zugleich unter Gewohnheiten · Alkohol. Trag dafür im nächsten Schritt den Alkohol von der Packung ein.</p>
        {!ok && <p className="hint hint--left">Gewohnheiten sind noch nicht eingerichtet. Bis dahin steht es nur unter Trinken, Alkohol wird nicht gezählt.</p>}
        {!ok && <button type="button" className="btn btn--wide" onClick={props.onSetup}><Icon name="sliders" size={18} /> Gewohnheiten einrichten</button>}
      </>}
      {art === 'genuss' && group && group !== 'alk' && (ok
        ? <label className="field">Name der Kachel<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" aria-invalid={tried && !name.trim()} placeholder="z. B. Zigaretten Marke X" /></label>
        : <><p className="hint hint--left">Dafür müssen die Gewohnheiten eingerichtet sein. Das geht nur mit deiner Einwilligung.</p><button type="button" className="btn btn--wide" onClick={props.onSetup}><Icon name="sliders" size={18} /> Gewohnheiten einrichten</button></>)}
      {tried && art === 'genuss' && group && group !== 'alk' && !name.trim() && <p className="err" role="alert">Bitte einen Namen eintragen.</p>}
      {art === 'genuss' && !group && <p className="hint">Bitte oben wählen, was es ist.</p>}
      {!art && <p className="hint">Bitte oben einen Bereich wählen.</p>}
      {(art === 'essen' || art === 'trinken' || (art === 'genuss' && group === 'alk')) && <button type="button" className="go" onClick={() => props.onForm(art === 'essen' ? 'essen' : 'trinken', name)}>{art === 'genuss' && !ok ? 'Unter Trinken anlegen' : 'Weiter – Produkt anlegen'}</button>}
      {art === 'genuss' && group && group !== 'alk' && ok && <button type="button" className="go" onClick={asTile}>Als Kachel unter Gewohnheiten anlegen</button>}
    </Sheet>
  );
}

/** A380 Teil B: Der Strichcode ist die NTIN einer PZN – ein Arzneimittel, kein Lebensmittel */
function MedHit(props: { pzn: string; onMed: (seed: Partial<Med>) => void }) {
  return (
    <div className="codehit" role="status">
      <p>Das ist ein Arzneimittel (PZN {props.pzn}). Arzneimittel gehören in den Medikamenten-Plan, nicht unter Essen oder Trinken.</p>
      <button type="button" className="go" data-fb="Strichcode: Medikament" onClick={() => props.onMed({ pzn: props.pzn })}>In den Medikamenten-Plan</button>
      <p className="hint hint--left">Name und Angaben stehen auf der Packung. Dort kannst du sie fotografieren oder beim BfArM nachsehen.</p>
    </div>
  );
}
