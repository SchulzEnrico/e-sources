/** A363 (F-282, Doc A362, S1–S10): Bereich „Gewohnheiten“ – Einwilligung, Kacheln, Eintragen, Warnung beim Mischen, Hinweise, Überblick. */
import { SollRow } from './Soll';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as R from '../model/habitRate';
import { MEDS_PAGE, MOVE_GROUPS } from '../model/meds';
/** A401 (Doc A399 MB2/MB9): Mit der Seite „Medikamente“ verlassen die sechs Medikamenten-Gruppen die Gewohnheiten; GHB und „Andere Droge“ bleiben */
export const habitGroup = (g: string): boolean => !MEDS_PAGE || !MOVE_GROUPS.includes(g);
import { nameKey } from '../model/medSame';
import * as H from '../model/habits';
import * as T from '../model/screen';
import { current, update } from '../model/store';
import { connOf, wipeHabits } from '../model/sync';
import { de, range, typedNumber } from '../model/units';
import { Clock } from './EntrySheet';
import { GrowText } from './GrowText';
import type { Ask } from './Screen';
import { ApplyChanges } from './Apply';
import { useRenamed } from './Renamed';
import { Chips, Sheet } from './Sheet';
import { Wheel } from './Wheel';
import { isGuest } from '../model/keep';
import * as O from '../model/often';
import { PinMark, pinSay } from './Often';
import { focusSoon } from './focusSoon';
import { HowOften, stripKey } from './Strip';
import { countDays, firstDay, ofDays } from '../model/strip';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
export const useUses = (s: D.State, p: D.Profile): R.Use[] => useMemo(() => R.usesOf(s, p), [s.foods, p.habits, p.habitSet, p.entries, p.meds]); // eslint-disable-line react-hooks/exhaustive-deps
/** A375 (M6): für die Warnung beim Mischen – dazu die abgehakten Medikamente */
export const useMixUses = (s: D.State, p: D.Profile): R.Use[] => useMemo(() => R.mixUses(s, p), [s.foods, p.habits, p.habitSet, p.entries, p.meds]); // eslint-disable-line react-hooks/exhaustive-deps
export const Src = ({ s }: { s: R.Source }) => <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>;

/** Kein Vorwurf, kein Rot, aber nicht zu übersehen. Lässt sich nicht abschalten. */
export function MixNote({ mix }: { mix: R.Mix | null }) {
  if (!mix) return null;
  return (
    <div className="mix" role="alert" data-fb="Hinweis beim Mischen">
      <p><b>Nicht zusammen nehmen: {R.listText(mix.names)}</b></p>
      <p>Auch nicht mit Abstand. Zusammen können sie die Atmung so stark dämpfen, dass es lebensgefährlich wird.</p>
      {mix.rx && <p>Frag deine Praxis oder Apotheke, bevor du weiter davon nimmst. Setz Verordnetes nicht von dir aus ab.</p>}
      <p>Bei Atemnot, oder wenn jemand bewusstlos oder nicht wach zu bekommen ist: <a href="tel:112">112 rufen</a>.</p>
    </div>
  );
}
/** Früher Hinweis (S7), einmal, unter dem Eintrag, der ihn auslöst */
export function HintRow(props: { profile: D.Profile; hint: R.Hint; day: string; onHelp: () => void; onTest: (a: Ask) => void }) {
  const { hint: h } = props; const test = T.offer(props.profile, h.group, props.day);
  const read = () => edit(props.profile.id, (p) => H.editSet(p, { seen: test ? T.offered(R.ack(p, h, props.day), h.group, props.day) : R.ack(p, h, props.day) }));
  return (
    <li className="row row--hint" role="note" data-fb="Hinweis Gewohnheiten">
      <p><b>{h.title}</b></p><p>{h.text}</p>
      {h.source && <p className="hint hint--left">Quelle: <Src s={h.source} />. Ob jemand abhängig ist, stellt nur eine Ärztin oder ein Arzt fest.</p>}
      {test && <p>Möchtest du es genauer wissen? Der {T.bogenOf(test.id).name} hilft beim Einschätzen.</p>}
      <div><button type="button" className="btn" onClick={read}><Icon name="check" size={16} /> Gelesen</button>{test && <button type="button" className="btn" onClick={() => { read(); props.onTest(test); }}>Fragebogen ansehen</button>}{h.help && <button type="button" className="link" onClick={props.onHelp}>Hilfe und Beratung</button>}</div>
    </li>
  );
}
export function HabitRow(props: { habit: H.Habit; fresh: boolean; onOpen: () => void }) {
  const { habit: h } = props; const g = R.gramsIn(h); const much = R.habitAmount(h);
  const small = ['Gewohnheiten', h.name !== H.groupOf(h.group).name && H.groupOf(h.group).med ? H.groupOf(h.group).name : '', h.way, R.weedText(h), h.rx && 'ärztlich verordnet', h.ml && !/\d (l|cl)$/.test(h.name) ? `je ${R.sizeText(h.ml)}` : '', h.mg && !/mg$/.test(h.name) ? `je ${de(h.mg)} mg` : '', g ? `rund ${de(Math.round(g))} g Alkohol` : ''].filter(Boolean).join(' · ');
  return <li className={props.fresh ? 'row is-fresh' : 'row'} id={`e-${h.id}`}><button type="button" onClick={props.onOpen} aria-label={`${h.time || 'ohne Uhrzeit'}, ${H.habitTitle(h)}${much ? `, ${much}` : ''}, ${small} – ändern`}><span className="row__time">{h.time || '–'}</span><span className="row__what"><b>{H.habitTitle(h)}</b><small>{small}</small>{h.note && <small className="row__note">{h.note}</small>}</span><span className="row__qty">{much}</span></button></li>;
}

// ---------------------------------------------------------------- Einwilligung
export function HabitAsk(props: { profile: D.Profile; onPrivacy: () => void; onNo: () => void }) {
  const { profile: p } = props; const sync = !!connOf(p.id);
  return (
    <section className="consent" aria-label="Einwilligung für den Bereich Gewohnheiten">
      <h3>Bevor es losgeht</h3>
      <p>Hier kannst du festhalten, was sonst leicht untergeht: Alkohol, Zigaretten, Koffein{MEDS_PAGE ? ', Cannabis und andere Drogen. Medikamente haben einen eigenen Bereich mit eigener Einwilligung.' : ', Medikamente und anderes.'} ES-zen zählt mit und sagt dir früh, ab wann es ungesund werden kann.</p>
      <p>Das sind besonders geschützte Gesundheitsdaten. Deshalb braucht ES-zen vorher dein Ja.</p>
      <ul className="plain">
        <li><b>Was gespeichert wird:</b> was du einträgst, mit Tag, und wenn du magst mit Uhrzeit, Menge und Notiz. {MEDS_PAGE ? '' : 'Bei Medikamenten reicht die Gruppe. '}Nach Grund oder Diagnose fragt ES-zen nie. Von Fragebögen nur Tag und Punkte, und nur, wenn du „Merken“ antippst. Bier, Wein und Kaffee aus „Trinken“ zählen hier mit.</li>
        <li><b>Wo:</b> {sync ? 'auf deinen Geräten, dazu verschlüsselt im Abgleich in deinem eigenen GitHub-Konto.' : 'nur auf diesem Gerät. Richtest du später den Abgleich ein, auch verschlüsselt in deinem eigenen GitHub-Konto.'}</li>
        <li><b>Wer es sieht:</b> nur du. In einen verbundenen Ordner kommt dieser Bereich nie, in Bericht und Tabellen nur, wenn du ihn dort antippst.</li>
        <li><b>Zurücknehmen:</b> jederzeit unter „Einstellen“. Dann wird alles aus diesem Bereich gelöscht.</li>
      </ul>
      <p className="hint hint--left">Das ist freiwillig, alles andere in ES-zen geht auch ohne. Bist du unter 16, müssen deine Eltern mit einverstanden sein.</p>
      <button type="button" className="go" onClick={() => { edit(p.id, H.agree); focusSoon('[role="group"][aria-label="Gewohnheiten einstellen"] .add'); }}>Ja, ich bin einverstanden</button>
      <div className="consent__more"><button type="button" className="btn" onClick={props.onNo}>Nein, lieber nicht</button><button type="button" className="link" onClick={props.onPrivacy}>Datenschutz lesen</button></div>
    </section>
  );
}

// ---------------------------------------------------------------- Kacheln
export function HabitTiles(props: { profile: D.Profile; onOpen: (t: H.HabitTile) => void; onSetup: () => void; onHelp: () => void; onTests: () => void }) {
  const l = H.tilesOf(props.profile).filter((t) => habitGroup(t.group));
  return (
    <>
      <div className="tiles tiles--body" role="group" aria-label="Kacheln Gewohnheiten">
        {l.map((t) => <button key={t.id} type="button" className="tile" data-fb="Kachel Gewohnheiten" onClick={() => props.onOpen(t)}>{t.name}<PinMark on={O.isPinned(props.profile, `h:${t.id}`)} />{O.isPinned(props.profile, `h:${t.id}`) && <span className="sr">{pinSay(true)}</span>}</button>)}
      </div>
      {!l.length && <p className="hint">Wähle unten aus, was du mitzählen möchtest.</p>}
      <p className="hint">Was schon unter „Trinken“ steht, zählt hier mit. Trag es nur einmal ein.</p>
      <div className="adds" role="group" aria-label="Gewohnheiten einstellen">
        <button type="button" className="add" onClick={props.onSetup}><Icon name="sliders" size={22} /><span><b>Einstellen</b><small>Kacheln wählen, eigene anlegen, Einwilligung und Löschen</small></span></button>
        <button type="button" className="add" onClick={props.onTests}><Icon name="doc" size={22} /><span><b>Fragebögen</b><small>Einschätzen, ob etwas zur Abhängigkeit wird</small></span></button>
        <button type="button" className="add" onClick={props.onHelp}><Icon name="help" size={22} /><span><b>Hilfe und Beratung</b><small>Nummern, die rund um die Uhr erreichbar sind</small></span></button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Eintragen
export function HabitSheet(props: { state: D.State; profile: D.Profile; tile: H.HabitTile; habit?: H.Habit; day: string; today: string; onClose: () => void; onSaved: (id: string) => void; onDeleted: (x: H.Habit) => void }) {
  const { profile: p, tile, habit: x } = props; const g = H.groupOf(tile.group); const day = x?.day ?? props.day;
  const steps = useMemo(() => { const l = g.unit ? range(g.step ?? 1, g.max ?? 20, g.step ?? 1) : []; return x?.n !== undefined && g.unit && !l.includes(x.n) ? [...l, x.n].sort((a, b) => a - b) : l; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [n, setN] = useState(x?.n ?? 1);
  const [time, setTime] = useState(x?.time || D.clock(new Date())); const [timed, setTimed] = useState(!!x?.time || (!x && day === props.today && !g.med));
  const [split] = useState(() => (x ? (x.name !== g.name ? (x.str || !g.med ? { name: x.name, str: x.str } : H.splitStr(x.name)) : { name: '' }) : g.med || g.id === 'droge' ? H.fromOwnTile(tile) : { name: '' })); // A399: eigene Kachel „Zopiclon 7,5 mg“ füllt Name und Stärke
  const [name, setName] = useState(split.name); const [str, setStr] = useState(split.str ?? ''); const recent = useMemo(() => (g.med || g.id === 'droge' ? H.recentOf(p, tile.group) : []), [p.habitSet?.hidden]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastAt = name.trim() ? recent.findIndex((r) => nameKey(r.name, tile.group, r.str) === nameKey(name, tile.group, str)) : -1; // A505: orange ist das letzte Mal desselben Mittels, nicht das Letzte von allen
  const [gone, setGone] = useState(''); const goneT = useRef(0); useEffect(() => () => window.clearTimeout(goneT.current), []); // A399: entfernt, 2 s Rückgängig am Ort
  const pick = (r: H.Recent) => { setName(r.name); if (g.med) { setStr(r.str ?? ''); setDose(r.dose ?? ''); setRx(!!r.rx); } }; const [dose, setDose] = useState(x?.dose ?? ''); const [rx, setRx] = useState(!!x?.rx); const [way, setWay] = useState<string>(x?.way ?? '');
  const [note, setNote] = useState(x?.note ?? ''); const [done, setDone] = useState(false);
  const free = !!g.med || g.id === 'droge'; const sizes = H.sizesOf(tile); const koff = tile.group === 'koff';
  // Größe und Alkoholgehalt stehen immer offen da (Enrico 17.12. 16:52); die Knöpfe füllen nur das Feld
  const [first] = useState(() => (x || !sizes.length || tile.set ? tile : H.lastSize(p, tile))); // A409 (K6): selbst festgelegte Vorgabe geht vor „wie letztes Mal“
  const [many, setMany] = useState(() => { const v = koff ? first.mg : first.ml; return v ? de(v) : ''; }); const [vol, setVol] = useState(first.vol ? de(first.vol) : '');
  const va = many.trim() ? typedNumber(many, 1, koff ? 2000 : 5000) : undefined; const vb = vol.trim() ? typedNumber(vol, 0.1, 96) : undefined;
  const isAlk = tile.group === 'alk'; const half = isAlk && (va === undefined) !== (vb === undefined); const bad = (isAlk || koff) && (va === null || (isAlk && (vb === null || half)));
  const size = bad ? {} : { ...(isAlk && va && vb ? { ml: va, vol: vb } : {}), ...(koff && va ? { mg: va } : {}) };
  const isCan = g.id === 'can'; const [weed, setWeed] = useState<WeedText>(() => weedIn(x ?? p.habitSet?.weed ?? {})); const wv = weedOut(weed);
  const title = tile.set ? tile.name : H.presetOf(tile)?.name ?? tile.name;
  const others = useMixUses(props.state, p).filter((u) => u.id !== x?.id);
  const mix = R.isFree(tile.group, bad ? undefined : (vb ?? undefined)) ? null : R.mixOf(others, day, { group: tile.group, rx }); // A526: Alkoholfreies warnt nicht
  const alk = tile.group === 'alk' ? R.gramsIn({ ...size, n }) : null;
  // A409 (Doc A409 K6): Kachel ändern – Name, Größe, % vol, Koffein; bei Cannabis die üblichen Werte (gelten für alle Cannabis-Kacheln)
  const [kName, setKName] = useState(title);
  const sizeNow = bad ? null : size; const kNow = { name: kName.trim(), ...(sizeNow ?? {}), ...(isCan && !wv.bad ? { weed: wv.v } : {}) };
  const [kBase, setKBase] = useState(() => JSON.stringify({ name: title, ...(isAlk && first.ml && first.vol ? { ml: first.ml, vol: first.vol } : {}), ...(koff && first.mg ? { mg: first.mg } : {}), ...(isCan ? { weed: weedOut(weedIn(x ?? p.habitSet?.weed ?? {})).v } : {}) }));
  const kDiffers = !!kName.trim() && sizeNow !== null && !(isCan && wv.bad) && JSON.stringify(kNow) !== kBase;
  const kWhat = isAlk ? 'Name, Größe oder Stärke' : koff ? 'Name oder Koffein' : isCan ? 'Name, Menge oder Gehalt' : 'den Namen';
  // A449: Eine vorgegebene Kachel bekommt beim ersten Ändern eine neue Kennung – ein zweites Ändern im selben Fenster fand sie nicht mehr. `label`: Name, unter dem danach eingetragen wird
  const [tid, setTid] = useState(tile.id); const [label, setLabel] = useState(''); const ren = useRenamed(p.id);
  const applyTile = (): string => {
    if (!kDiffers) return 'Nichts geändert';
    const i = H.tilesOf(p).findIndex((t) => t.id === tid); const was = (JSON.parse(kBase) as { name: string }).name;
    let hit = false; edit(p.id, (y) => { let r = H.editHabitTile(y, tid, { name: kName, ...(sizeNow ?? {}) }); if (isCan) r = H.editSet(r, { weed: Object.keys(wv.v).length ? wv.v : undefined }); hit = r !== y; return r; });
    if (!hit) return 'Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.';
    const y = current().profiles.find((z) => z.id === p.id); const t = y && H.tilesOf(y)[i]; if (t) { setTid(t.id); if (t.name !== was) { setLabel(t.name); ren.ask('habit', t.id, { name: was }, tid); } }
    setKBase(JSON.stringify(kNow)); return 'Kachel geändert ✓';
  };
  const save = () => {
    if (done) return; const bad = document.querySelector<HTMLElement>('dialog.sheet input[aria-invalid=true]'); if (bad) { bad.focus(); return; } const id = x?.id ?? D.newId();
    // A398: „Zopiclon 7,5 mg“ im Namen und Stärke leer → beim Speichern getrennt
    const sp = g.med && !str.trim() && name.trim() ? H.splitStr(name) : { name: name.trim(), str: str.trim() };
    edit(p.id, (y) => H.putHabit(y, { id, day, group: tile.group, created: x?.created ?? Date.now(), name: free && sp.name ? sp.name : label || (sizes.length ? title : tile.name), ...size, ...(g.unit ? { n } : {}), ...(g.med && sp.str ? { str: sp.str } : {}), ...(g.med && dose.trim() ? { dose: dose.trim() } : {}), ...(g.med && rx ? { rx: true as const } : {}), ...(isCan && way ? { way: way as H.Way } : {}), ...(isCan ? wv.v : {}), time: timed ? time : '', ...(note.trim() ? { note } : {}) }));
    setDone(true); window.setTimeout(() => props.onSaved(id), 450);
  };
  return (
    <Sheet place={x ? 'Gewohnheit ändern' : 'Gewohnheit eintragen'} title={title} sub={`${x ? 'Eintrag ändern' : 'Eintragen'} · ${D.dayName(day, props.today)}`} onClose={props.onClose}
      foot={<button type="button" className="go" onClick={save}>{done ? (x ? 'Gespeichert ✓' : 'Eingetragen ✓') : x ? 'Speichern' : 'Eintragen'}</button>}>
      <MixNote mix={mix} />
      {(isAlk || koff) && (
        <fieldset className="chips chips--size"><legend>{koff ? 'Wie viel Koffein je Portion?' : 'Wie groß und wie stark?'}</legend>
          {sizes.map((v) => <button key={v} type="button" className="chip" aria-pressed={va === v} onClick={() => setMany(de(v))}>{koff ? `${de(v)} mg` : R.sizeText(v)}</button>)}
          <div className="nutri nutri--2">
            <label className="field">{koff ? 'Koffein in mg' : 'Größe in ml'}<input inputMode="decimal" autoComplete="off" value={many} aria-invalid={va === null || (half && va === undefined)} placeholder={koff ? 'steht auf der Packung' : 'z. B. 330'} onChange={(e) => setMany(e.target.value)} /></label>
            {isAlk && <label className="field">Alkohol in %<input inputMode="decimal" autoComplete="off" value={vol} aria-invalid={vb === null || (half && vb === undefined)} placeholder="steht auf der Flasche" onChange={(e) => setVol(e.target.value)} /></label>}
          </div>
          {bad && <p className="err" role="alert">{half ? 'Bitte beides angeben oder beides leer lassen.' : 'Bitte prüfen: Diese Zahl ist nicht möglich.'}</p>}
        </fieldset>
      )}
      {g.unit && <div className="wheels wheels--one"><Wheel autoFocus label={g.unit[0] === 'Mal' ? 'Wie oft' : 'Menge'} values={steps} value={n} format={(v) => `${de(v)} ${v <= 1 ? g.unit![0] : g.unit![1]}`} onChange={setN} type={{ max: g.max ?? 20, done: (v) => setN(g.step ? v : Math.max(1, Math.round(v))) }} /></div>}
      {alk !== null && <p className="hint">Rund {de(Math.round(alk))} g reiner Alkohol</p>}
      {isAlk && !bad && alk === null && <p className="hint">Ohne Größe und Stärke zählt nur, dass es Alkohol war, nicht wie viel.</p>}
      {g.id === 'can' && <Chips label="Wie hast du es genommen? (wenn du magst)" options={[...H.WAYS]} value={way} onChange={setWay} />}
      {isCan && <WeedFields value={weed} onChange={setWeed} legend="Menge und Gehalt (wenn du magst)" />}
      {isCan && R.thcIn({ ...wv.v, n }) !== null && <p className="hint">Darin sind rund {de(Math.round(R.thcIn({ ...wv.v, n })!))} mg THC</p>}
      {g.id === 'can' && way === 'gegessen' && !R.isCbd({ group: 'can', ...wv.v }) && <p className="hint hint--left">Gegessen wirkt es erst viel später und dann länger. Spürst du noch nichts, nimm nicht nach.</p>}
      {g.med && <p className="hint hint--left">Mehr als die Gruppe braucht es nicht. Alles Weitere ist freiwillig.</p>}
      {free && recent.length > 0 && <fieldset className="chips habit__recent" data-fb="Zuletzt genommen"><legend>Zuletzt genommen: antippen übernimmt {g.med ? 'Name, Stärke und Menge' : 'den Namen'}</legend>
        {recent.map((r, i) => { const t = H.habitTitle(r); const last = i === lastAt; const on = name.trim() === r.name && (!g.med || str.trim() === (r.str ?? '')); return <span key={t} className="recent__item"><button type="button" className={last ? 'chip is-last' : 'chip'} aria-pressed={on} onClick={() => pick(r)}>{r.str ? H.habitTitle({ ...r, str: r.str.replace(/ /g, '\u00a0') }) : t}{r.dose ? <small>{/^[\d.,]+$/.test(r.dose) ? `Menge ${r.dose}` : r.dose}</small> : null}{last && <small className="is-last__say">letztes Mal</small>}</button><button type="button" className="recent__drop" aria-label={`„${t}“ aus „Zuletzt genommen“ entfernen`} title="Aus der Auswahl entfernen – deine Einträge bleiben" onClick={() => { edit(p.id, (y) => H.hideRecent(y, tile.group, t)); setGone(t); window.clearTimeout(goneT.current); goneT.current = window.setTimeout(() => setGone(''), 2000); }}><Icon name="close" size={14} /></button></span>; })}
        {gone && <p className="took" role="status">„{gone}“ entfernt <button type="button" className="link" onClick={() => { edit(p.id, (y) => H.showRecent(y, tile.group, gone)); setGone(''); }}>Rückgängig</button></p>}
      </fieldset>}
      {free && gone && recent.length === 0 && <p className="took" role="status">„{gone}“ entfernt <button type="button" className="link" onClick={() => { edit(p.id, (y) => H.showRecent(y, tile.group, gone)); setGone(''); }}>Rückgängig</button></p>}
      {free && <label className="field">Name (wenn du magst)<input data-first="" value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>}
      {g.med && <label className="field">Stärke (wenn du magst)<input value={str} autoComplete="off" placeholder="z. B. 7,5 mg – steht auf der Packung" onChange={(e) => setStr(e.target.value)} /></label>}
      {g.med && <label className="field">Menge (wenn du magst)<input value={dose} autoComplete="off" placeholder="so, wie du es nennst" onChange={(e) => setDose(e.target.value)} /></label>}
      {g.med && <label className="check"><input type="checkbox" checked={rx} onChange={(e) => setRx(e.target.checked)} /> Ärztlich verordnet</label>}
      {g.med && rx && <p className="hint hint--left">Dann ordnet ES-zen nichts ein. Fragen zu Dosis und Dauer klärst du mit deiner Praxis oder Apotheke.</p>}
      {timed ? <><div className="wheels wheels--time"><Clock name="" value={time} onChange={setTime} /></div><p className="hint">Uhrzeit: {time} <button type="button" className="link" onClick={() => setTimed(false)}>ohne Uhrzeit</button></p></> : <p className="hint">Ohne Uhrzeit <button type="button" className="link" onClick={() => setTimed(true)}>Uhrzeit angeben</button></p>}
      {!g.med && H.agreed(p) && <ApplyChanges label="Kachel ändern" differs={kDiffers} onApply={applyTile} hint={`Änderst du ${kWhat}, ist der Knopf rot umrandet. „Änderungen übernehmen“ merkt das für die Kachel, beim nächsten Antippen ist es so eingestellt. Eingetragen wird erst unten.`}
        lead={<><label className="field">Name der Kachel<input value={kName} autoComplete="off" maxLength={80} onChange={(e) => setKName(e.target.value)} /></label>
        {!kName.trim() && <p className="hint hint--left" role="status">Bitte einen Namen eintragen.</p>}</>} />}
      {ren.el}
      <GrowText label="Notiz (wenn du magst)" value={note} onChange={setNote} rows={1} />
      {x && <button data-del="" type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => H.dropHabit(y, x.id)); props.onDeleted(x); }}>Eintrag löschen</button>}
    </Sheet>
  );
}

type WeedText = Record<'gr' | 'thc' | 'cbd', string>;
const WEED = [['gr', 'Menge in g', 0.01, 50], ['thc', 'THC in %', 0, 100], ['cbd', 'CBD in %', 0, 100]] as const;
const weedIn = (w: H.Weed): WeedText => ({ gr: w.gr === undefined ? '' : de(w.gr), thc: w.thc === undefined ? '' : de(w.thc), cbd: w.cbd === undefined ? '' : de(w.cbd) });
const weedOut = (t: WeedText): { v: H.Weed; bad: boolean } => { const l = WEED.map(([k, , lo, hi]) => [k, t[k].trim() ? typedNumber(t[k], lo, hi) : undefined] as const); return { v: Object.fromEntries(l.filter(([, n]) => n != null)) as H.Weed, bad: l.some(([, n]) => n === null) }; };
/** Cannabis: Gramm, THC, CBD. Nur festhalten – ES-zen nennt dazu keine Grenze. */
function WeedFields(props: { value: WeedText; onChange: (t: WeedText) => void; legend: string }) {
  const bad = weedOut(props.value).bad;
  return (
    <fieldset className="chips"><legend>{props.legend}</legend>
      <div className="nutri nutri--3">{WEED.map(([k, name, lo, hi]) => <label key={k} className="field">{name}<input inputMode="decimal" autoComplete="off" value={props.value[k]} aria-invalid={!!props.value[k].trim() && typedNumber(props.value[k], lo, hi) === null} onChange={(e) => props.onChange({ ...props.value, [k]: e.target.value })} /></label>)}</div>
      {bad && <p className="err" role="alert">Bitte prüfen: Diese Zahl ist nicht möglich.</p>}
    </fieldset>
  );
}
function UsualWeed({ profile: p }: { profile: D.Profile }) {
  const [t, setT] = useState(() => weedIn(p.habitSet?.weed ?? {}));
  return (
    <>
      <h3>Cannabis: deine üblichen Werte</h3>
      <p className="hint hint--left">Sie stehen beim Eintragen schon da und lassen sich dort jedes Mal ändern. THC und CBD stehen auf der Packung.</p>
      <WeedFields legend="Je Mal" value={t} onChange={(n) => { setT(n); const o = weedOut(n); if (!o.bad) edit(p.id, (x) => H.editSet(x, { weed: Object.keys(o.v).length ? o.v : undefined })); }} />
    </>
  );
}

// ---------------------------------------------------------------- Einstellen
export function HabitSetup(props: { profile: D.Profile; onClose: () => void; onPrivacy: () => void; onWiped: (how: 'here' | 'all' | 'later') => void }) {
  const { profile: p } = props; const shown = H.tilesOf(p); const own = shown.filter((t) => !H.PRESETS.some((x) => x.id === t.id));
  const set = (tiles: H.HabitTile[]) => edit(p.id, (x) => H.editSet(x, { tiles }));
  const flip = (t: H.HabitTile) => { const on = new Set(shown.map((x) => x.id)); if (on.has(t.id)) on.delete(t.id); else on.add(t.id); set([...H.PRESETS.filter((x) => on.has(x.id)), ...own]); };
  return (
    <Sheet title="Gewohnheiten einstellen" sub="Was du mitzählst und wie ES-zen damit umgeht" onClose={props.onClose}>
      <fieldset className="choices"><legend>Was möchtest du mitzählen?</legend>
        {H.PRESETS.filter((t) => habitGroup(t.group)).map((t) => { const on = shown.some((x) => x.id === t.id); const g = H.groupOf(t.group); return <button key={t.id} type="button" className="pick" aria-pressed={on} onClick={() => flip(t)}><span>{t.name}<small>{t.vol ? `Größe und Stärke wählst du beim Eintragen, voreingestellt ${de(t.vol)} %` : g.hint}</small></span>{on && <Icon name="check" size={18} />}</button>; })}
      </fieldset>
      {own.length > 0 && <><h3>Deine eigenen</h3><ul className="order" data-fb="Eigene Kacheln Gewohnheiten">{own.map((t) => <li key={t.id}><span>{t.name}{t.vol ? `, ${de(t.ml!)} ml mit ${de(t.vol)} %` : ''}</span><button type="button" className="round" aria-label={`Kachel ${t.name} entfernen`} title="Kachel entfernen, die Einträge bleiben" onClick={() => set(shown.filter((x) => x.id !== t.id))}><Icon name="trash" size={18} /></button></li>)}</ul></>}
      <OwnTile profile={p} onAdd={(t) => set([...shown, t])} />
      {shown.some((t) => t.group === 'can') && <UsualWeed profile={p} />}
      <h3>Einordnung</h3>
      <label className="check"><input type="checkbox" checked={!p.habitSet?.plain} onChange={(e) => edit(p.id, (x) => H.editSet(x, { plain: e.target.checked ? undefined : true }))} /> Nach amtlichen Grenzen einordnen und früh darauf hinweisen</label>
      <p className="hint hint--left">Ausgeschaltet zählt ES-zen nur. Die Warnung beim Mischen bleibt immer an, weil sie Leben schützen kann.</p>
      <h3>Einwilligung</h3>
      <p>Erteilt am {new Date(p.habitSet?.ok?.at ?? 0).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}. <button type="button" className="link" onClick={props.onPrivacy}>Datenschutz lesen</button></p>
      <Wipe profile={p} onDone={props.onWiped} />
    </Sheet>
  );
}
function OwnTile(props: { profile: D.Profile; onAdd: (t: H.HabitTile) => void }) {
  const [group, setGroup] = useState<H.GroupId>('alk'); const [name, setName] = useState(''); const [a, setA] = useState(''); const [b, setB] = useState(''); const [said, setSaid] = useState('');
  const alk = group === 'alk', koff = group === 'koff'; const va = a.trim() ? typedNumber(a, 1, alk ? 5000 : 2000) : undefined; const vb = b.trim() ? typedNumber(b, 0.1, 96) : undefined;
  const half = alk && (va === undefined) !== (vb === undefined); const bad = (alk || koff) && (va === null || (alk && (vb === null || half)));
  const add = () => {
    if (!name.trim() || bad) { document.querySelector<HTMLElement>('.owntile [aria-invalid=true], .owntile input')?.focus(); return; }
    props.onAdd({ id: D.newId(), group, name: name.trim(), ...(alk && va && vb ? { ml: va, vol: vb } : {}), ...(koff && va ? { mg: va } : {}) });
    setName(''); setA(''); setB(''); setSaid('Kachel angelegt ✓'); window.setTimeout(() => setSaid(''), 2000);
  };
  return (
    <details className="more owntile"><summary>Eigene Kachel anlegen</summary>
      <label className="field">Wozu gehört es?<select value={group} onChange={(e) => setGroup(e.target.value as H.GroupId)}>{H.GROUPS.filter((g) => habitGroup(g.id)).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <p className="hint hint--left">{H.groupOf(group).name}: {H.groupOf(group).hint}</p>
      {/* A422 (Enrico 17:12): „Schon eingetragen“ entfällt beim Anlegen */}
      <label className="field">Name<input value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
      {alk && <div className="nutri"><label className="field">Größe in ml<input inputMode="decimal" autoComplete="off" value={a} aria-invalid={va === null || (half && va === undefined)} placeholder="z. B. 200" onChange={(e) => setA(e.target.value)} /></label><label className="field">Alkohol in %<input inputMode="decimal" autoComplete="off" value={b} aria-invalid={vb === null || (half && vb === undefined)} placeholder="z. B. 5" onChange={(e) => setB(e.target.value)} /></label></div>}
      {koff && <label className="field">Koffein je Portion in mg<input inputMode="decimal" autoComplete="off" value={a} aria-invalid={va === null} placeholder="steht auf der Packung" onChange={(e) => setA(e.target.value)} /></label>}
      {bad && <p className="err" role="alert">{half ? 'Bitte beides angeben oder beides leer lassen.' : 'Bitte prüfen: Diese Zahl ist nicht möglich.'}</p>}
      <button type="button" className="btn" aria-disabled={!name.trim() || bad} onClick={add}><Icon name="plus" size={16} /> Anlegen</button> <span role="status">{said}</span>
    </details>
  );
}
/** Einwilligung zurücknehmen = alles löschen; mit Abgleich überall */
function Wipe(props: { profile: D.Profile; onDone: (how: 'here' | 'all' | 'later') => void }) {
  const { profile: p } = props; const [sure, setSure] = useState(false); const [busy, setBusy] = useState(false); const sync = !!connOf(p.id); const n = (p.habits?.length ?? 0) + T.testsOf(p).length;
  if (!sure) return <button type="button" className="btn" onClick={() => setSure(true)}><Icon name="trash" size={18} /> Zurücknehmen und alles löschen …</button>;
  return (
    <div className="ask" role="group" aria-label="Gewohnheiten wirklich löschen?">
      <p><b>{n ? `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}, deine Kacheln und Einstellungen aus „Gewohnheiten“ löschen?` : 'Kacheln und Einstellungen aus „Gewohnheiten“ löschen?'}</b> Das lässt sich nicht zurückholen. Alles andere in ES-zen bleibt, auch Bier und Kaffee unter „Trinken“.</p>
      <p>{sync ? 'Gelöscht wird auch auf deinen anderen Geräten, sobald sie das nächste Mal abgleichen. Das Gist bei GitHub wird mit allen älteren Ständen gelöscht und neu angelegt. Soll es nur auf diesem Gerät weg, beende hier zuerst den Abgleich.' : 'Auf diesem Gerät gibt es keinen Abgleich, also wird nur hier gelöscht.'}</p>
      <p>Dateien, die du selbst gesichert hast, kann ES-zen nicht löschen.</p>
      <button type="button" className="btn" autoFocus aria-disabled={busy} onClick={() => !busy && setSure(false)}>Behalten</button>
      {isGuest() ? <p className="hint hint--left">Das geht nur am eigenen Gerät: Als Gast würde dabei der Abgleich neu angelegt.</p> : <button type="button" className="btn" aria-disabled={busy} onClick={() => { if (busy) return; setBusy(true); void wipeHabits(p.id).then(props.onDone); }}>{busy ? 'Wird gelöscht …' : sync ? 'Überall löschen' : 'Endgültig löschen'}</button>}
    </div>
  );
}
export const WIPED = { here: 'Auf diesem Gerät ist alles aus „Gewohnheiten“ gelöscht.', all: 'Hier und bei GitHub ist alles aus „Gewohnheiten“ gelöscht. Deine anderen Geräte löschen es beim nächsten Abgleich.', later: 'Hier ist alles gelöscht. GitHub war gerade nicht erreichbar, dort und auf deinen anderen Geräten wird es beim nächsten Abgleich nachgeholt.' } as const;

// ---------------------------------------------------------------- Überblick
export function HabitCard(props: { state: D.State; profile: D.Profile; days: string[]; today: string; onHelp: () => void; onTests: () => void; /** steht da, wenn es hier nichts gibt */ none?: ReactNode }) {
  const { profile: p, days } = props; const day = days.at(-1)!; const first = firstDay(p); const l = useUses(props.state, p); const mixL = useMixUses(props.state, p);
  const groups = R.groupsIn(l, day, H.GROUPS.filter((g) => habitGroup(g.id)).map((g) => g.id), days.length); const tests = T.testsOf(p).filter((t, i, all) => t.day <= day && all.findIndex((x) => x.day <= day && x.kind === t.kind && x.sub === t.sub) === i); if (!groups.length && !tests.length) return props.none ?? null;
  const week = Math.min(7, Math.max(1, R.gapDays(first || day, day) + 1)); /* A446: nie mehr Tage, als ES-zen benutzt wird */ const drunk = R.daysWith(l, 'alk', day, week); const used = l.some((x) => x.group === 'alk');
  const rates = groups.map((g) => [g, R.rateOf(p, l, g, day)] as const);
  return (
    <section className="card c-habits" tabIndex={-1} aria-label="Gewohnheiten">
      <header className="card__head"><span className="card__icon" aria-hidden="true"><Icon name="catClock" size={22} /></span><h3>Gewohnheiten</h3></header>
      <SollRow state={props.state} profile={p} ids={['alk', 'koff']} days={[day]} today={props.today} small />
      <p className="hint hint--left">{`Stand ${D.dayAt(day, props.today)}`}. Nur was du eingetragen hast, Mengen geschätzt.{groups.length > 0 && stripKey(countDays(days, first).length)}</p>
      <MixNote mix={R.mixOf(mixL, day)} />
      {rates.map(([g, r]) => (
        <div key={g} className="habit">
          <HowOften name={H.groupOf(g).name} uses={l} group={g} days={days} first={first} />
          {r && <p>{r.word && <b>{r.word}: </b>}{r.text}</p>}
          {g === 'alk' && !p.habitSet?.plain && <p>An {ofDays(week - drunk, week)} steht kein Alkohol. Empfohlen sind mindestens zwei bis drei alkoholfreie Tage in der Woche (<Src s={R.SOURCES.free} />).</p>}
          {r?.source && <p className="hint hint--left">Quelle: <Src s={r.source} />{g === 'alk' && <>; „weniger ist besser“: <Src s={R.SOURCES.dhs} /></>}</p>}
        </div>
      ))}
      {tests.length > 0 && (
        <div className="habit">
          <p className="habit__head"><b>Fragebögen</b></p>
          {tests.map((t) => { const r = T.resultOf(t); return <p key={t.id}>{T.testName(t)} ({D.dayName(t.day, props.today, false)}): {t.points} von {T.maxOf(t.kind, t.sub)} Punkten{!p.habitSet?.plain && r.word ? `, ${r.word}` : ''}.{r.level && r.safe ? ` ${r.safe}` : ''}</p>; })}
        </div>
      )}
      {used && l.some((x) => x.drink) && <p className="hint hint--left">Getränke aus „Trinken“ sind mitgezählt.</p>}
      {!p.habitSet?.plain && <p className="hint hint--left">Das ersetzt keine Ärztin und keinen Arzt. Ob jemand abhängig ist, lässt sich nur dort feststellen.</p>}
      <div className="habit__go"><button type="button" className="btn" onClick={props.onTests}><Icon name="doc" size={16} /> Fragebögen</button><button type="button" className="btn" onClick={props.onHelp}><Icon name="help" size={16} /> Hilfe und Beratung</button></div>
      <p className="hint hint--left">In Bericht und Tabellen ist dieser Bereich nur dabei, wenn du ihn unter „Was soll dabei sein?“ antippst.</p>
    </section>
  );
}
