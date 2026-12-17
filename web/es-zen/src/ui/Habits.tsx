/** A363 (F-282, Doc A362, S1–S10): Bereich „Gewohnheiten“ – Einwilligung, Kacheln, Eintragen, Warnung beim Mischen, Hinweise, Überblick. */
import { type ReactNode, useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as R from '../model/habitRate';
import * as H from '../model/habits';
import { update } from '../model/store';
import { connOf, wipeHabits } from '../model/sync';
import { de, range, typedNumber } from '../model/units';
import { Clock } from './EntrySheet';
import { GrowText } from './GrowText';
import { Sheet } from './Sheet';
import { Wheel } from './Wheel';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
export const useUses = (s: D.State, p: D.Profile): R.Use[] => useMemo(() => R.usesOf(s, p), [s.foods, p.habits, p.habitSet, p.entries]); // eslint-disable-line react-hooks/exhaustive-deps
const Src = ({ s }: { s: R.Source }) => <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>;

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
export function HintRow(props: { profile: D.Profile; hint: R.Hint; day: string; onHelp: () => void }) {
  const { hint: h } = props;
  return (
    <li className="row row--hint" role="note" data-fb="Hinweis Gewohnheiten">
      <p><b>{h.title}</b></p><p>{h.text}</p>
      {h.source && <p className="hint hint--left">Quelle: <Src s={h.source} />. Ob jemand abhängig ist, stellt nur eine Ärztin oder ein Arzt fest.</p>}
      <div><button type="button" className="btn" onClick={() => edit(props.profile.id, (p) => H.editSet(p, { seen: R.ack(p, h, props.day) }))}><Icon name="check" size={16} /> Gelesen</button>{h.help && <button type="button" className="link" onClick={props.onHelp}>Hilfe und Beratung</button>}</div>
    </li>
  );
}
export function HabitRow(props: { habit: H.Habit; fresh: boolean; onOpen: () => void }) {
  const { habit: h } = props; const g = R.gramsIn(h); const much = R.habitAmount(h);
  const small = ['Gewohnheiten', h.name !== H.groupOf(h.group).name && H.groupOf(h.group).med ? H.groupOf(h.group).name : '', h.rx && 'ärztlich verordnet', g ? `rund ${de(Math.round(g))} g Alkohol` : ''].filter(Boolean).join(' · ');
  return <li className={props.fresh ? 'row is-fresh' : 'row'} id={`e-${h.id}`}><button type="button" onClick={props.onOpen} aria-label={`${h.time || 'ohne Uhrzeit'}, ${h.name}${much ? `, ${much}` : ''}, ${small} – ändern`}><span className="row__time">{h.time || '–'}</span><span className="row__what"><b>{h.name}</b><small>{small}</small>{h.note && <small className="row__note">{h.note}</small>}</span><span className="row__qty">{much}</span></button></li>;
}

// ---------------------------------------------------------------- Einwilligung
export function HabitAsk(props: { profile: D.Profile; onPrivacy: () => void; onNo: () => void }) {
  const { profile: p } = props; const sync = !!connOf(p.id);
  return (
    <section className="consent" aria-label="Einwilligung für den Bereich Gewohnheiten">
      <h3>Bevor es losgeht</h3>
      <p>Hier kannst du festhalten, was sonst leicht untergeht: Alkohol, Zigaretten, Koffein, Medikamente und anderes. ES-zen zählt mit und sagt dir früh, ab wann es ungesund werden kann.</p>
      <p>Das sind besonders geschützte Gesundheitsdaten. Deshalb braucht ES-zen vorher dein Ja.</p>
      <ul className="plain">
        <li><b>Was gespeichert wird:</b> was du einträgst, mit Tag, und wenn du magst mit Uhrzeit, Menge und Notiz. Bei Medikamenten reicht die Gruppe. Nach Grund oder Diagnose fragt ES-zen nie. Bier, Wein und Kaffee aus „Trinken“ zählen hier mit.</li>
        <li><b>Wo:</b> {sync ? 'auf deinen Geräten, dazu verschlüsselt im Abgleich in deinem eigenen GitHub-Konto.' : 'nur auf diesem Gerät. Richtest du später den Abgleich ein, auch verschlüsselt in deinem eigenen GitHub-Konto.'}</li>
        <li><b>Wer es sieht:</b> nur du. In einen verbundenen Ordner kommt dieser Bereich nie.</li>
        <li><b>Zurücknehmen:</b> jederzeit unter „Einstellen“. Dann wird alles aus diesem Bereich gelöscht.</li>
      </ul>
      <p className="hint hint--left">Das ist freiwillig, alles andere in ES-zen geht auch ohne. Bist du unter 16, müssen deine Eltern mit einverstanden sein.</p>
      <button type="button" className="go" onClick={() => edit(p.id, H.agree)}>Ja, ich bin einverstanden</button>
      <div className="consent__more"><button type="button" className="btn" onClick={props.onNo}>Nein, lieber nicht</button><button type="button" className="link" onClick={props.onPrivacy}>Datenschutz lesen</button></div>
    </section>
  );
}

// ---------------------------------------------------------------- Kacheln
export function HabitTiles(props: { profile: D.Profile; onOpen: (t: H.HabitTile) => void; onSetup: () => void; onHelp: () => void }) {
  const l = H.tilesOf(props.profile);
  return (
    <>
      <div className="tiles tiles--body" role="group" aria-label="Kacheln Gewohnheiten">
        {l.map((t) => <button key={t.id} type="button" className="tile" data-fb="Kachel Gewohnheiten" onClick={() => props.onOpen(t)}>{t.name}</button>)}
      </div>
      {!l.length && <p className="hint">Wähle unten aus, was du mitzählen möchtest.</p>}
      <p className="hint">Was schon unter „Trinken“ steht, zählt hier mit. Trag es nur einmal ein.</p>
      <div className="adds" role="group" aria-label="Gewohnheiten einstellen">
        <button type="button" className="add" onClick={props.onSetup}><Icon name="sliders" size={22} /><span><b>Einstellen</b><small>Kacheln wählen, eigene anlegen, Einwilligung und Löschen</small></span></button>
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
  const [name, setName] = useState(x && x.name !== g.name ? x.name : ''); const [dose, setDose] = useState(x?.dose ?? ''); const [rx, setRx] = useState(!!x?.rx);
  const [note, setNote] = useState(x?.note ?? ''); const [done, setDone] = useState(false);
  const free = !!g.med || g.id === 'droge'; const size = { ...(tile.ml ? { ml: tile.ml, vol: tile.vol } : {}), ...(tile.mg ? { mg: tile.mg } : {}) };
  const others = useUses(props.state, p).filter((u) => u.id !== x?.id);
  const mix = R.mixOf(others, day, { group: tile.group, rx });
  const alk = tile.group === 'alk' ? R.gramsIn({ ...size, n }) : null;
  const save = () => {
    if (done) return; const id = x?.id ?? D.newId();
    edit(p.id, (y) => H.putHabit(y, { id, day, group: tile.group, created: x?.created ?? Date.now(), name: free && name.trim() ? name.trim() : tile.name, ...size, ...(g.unit ? { n } : {}), ...(g.med && dose.trim() ? { dose: dose.trim() } : {}), ...(g.med && rx ? { rx: true as const } : {}), time: timed ? time : '', ...(note.trim() ? { note } : {}) }));
    setDone(true); window.setTimeout(() => props.onSaved(id), 450);
  };
  return (
    <Sheet place={x ? 'Gewohnheit ändern' : 'Gewohnheit eintragen'} title={tile.name} sub={`${x ? 'Eintrag ändern' : 'Eintragen'} · ${D.dayName(day, props.today)}`} onClose={props.onClose}
      foot={<button type="button" className="go" onClick={save}>{done ? (x ? 'Gespeichert ✓' : 'Eingetragen ✓') : x ? 'Speichern' : 'Eintragen'}</button>}>
      <MixNote mix={mix} />
      {g.unit && <div className="wheels wheels--one"><Wheel autoFocus label="Menge" values={steps} value={n} format={(v) => `${de(v)} ${v <= 1 ? g.unit![0] : g.unit![1]}`} onChange={setN} type={{ max: g.max ?? 20, done: (v) => setN(g.step ? v : Math.max(1, Math.round(v))) }} /></div>}
      {alk !== null && <p className="hint">Rund {de(Math.round(alk))} g reiner Alkohol, gerechnet mit {de(tile.vol!)} %</p>}
      {tile.group === 'alk' && alk === null && <p className="hint">Ohne Größe und Stärke zählt nur, dass es Alkohol war, nicht wie viel.</p>}
      {g.med && <p className="hint hint--left">Mehr als die Gruppe braucht es nicht. Alles Weitere ist freiwillig.</p>}
      {free && <label className="field">Name (wenn du magst)<input data-first="" value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>}
      {g.med && <label className="field">Menge (wenn du magst)<input value={dose} autoComplete="off" placeholder="so, wie du es nennst" onChange={(e) => setDose(e.target.value)} /></label>}
      {g.med && <label className="check"><input type="checkbox" checked={rx} onChange={(e) => setRx(e.target.checked)} /> Ärztlich verordnet</label>}
      {g.med && rx && <p className="hint hint--left">Dann ordnet ES-zen nichts ein. Fragen zu Dosis und Dauer klärst du mit deiner Praxis oder Apotheke.</p>}
      {timed ? <><div className="wheels wheels--time"><Clock name="" value={time} onChange={setTime} /></div><p className="hint">Uhrzeit: {time} <button type="button" className="link" onClick={() => setTimed(false)}>ohne Uhrzeit</button></p></> : <p className="hint">Ohne Uhrzeit <button type="button" className="link" onClick={() => setTimed(true)}>Uhrzeit angeben</button></p>}
      <GrowText label="Notiz (wenn du magst)" value={note} onChange={setNote} rows={1} />
      {x && <button type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => H.dropHabit(y, x.id)); props.onDeleted(x); }}>Eintrag löschen</button>}
    </Sheet>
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
        {H.PRESETS.map((t) => { const on = shown.some((x) => x.id === t.id); const g = H.groupOf(t.group); return <button key={t.id} type="button" className="pick" aria-pressed={on} onClick={() => flip(t)}><span>{t.name}<small>{t.vol ? `gerechnet mit ${de(t.vol)} % Alkohol` : g.hint}</small></span>{on && <Icon name="check" size={18} />}</button>; })}
      </fieldset>
      {own.length > 0 && <><h3>Deine eigenen</h3><ul className="order" data-fb="Eigene Kacheln Gewohnheiten">{own.map((t) => <li key={t.id}><span>{t.name}{t.vol ? `, ${de(t.ml!)} ml mit ${de(t.vol)} %` : ''}</span><button type="button" className="round" aria-label={`Kachel ${t.name} entfernen`} title="Kachel entfernen, die Einträge bleiben" onClick={() => set(shown.filter((x) => x.id !== t.id))}><Icon name="trash" size={18} /></button></li>)}</ul></>}
      <OwnTile onAdd={(t) => set([...shown, t])} />
      <h3>Einordnung</h3>
      <label className="check"><input type="checkbox" checked={!p.habitSet?.plain} onChange={(e) => edit(p.id, (x) => H.editSet(x, { plain: e.target.checked ? undefined : true }))} /> Nach amtlichen Grenzen einordnen und früh darauf hinweisen</label>
      <p className="hint hint--left">Ausgeschaltet zählt ES-zen nur. Die Warnung beim Mischen bleibt immer an, weil sie Leben schützen kann.</p>
      <h3>Einwilligung</h3>
      <p>Erteilt am {new Date(p.habitSet?.ok?.at ?? 0).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}. <button type="button" className="link" onClick={props.onPrivacy}>Datenschutz lesen</button></p>
      <Wipe profile={p} onDone={props.onWiped} />
    </Sheet>
  );
}
function OwnTile(props: { onAdd: (t: H.HabitTile) => void }) {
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
      <label className="field">Wozu gehört es?<select value={group} onChange={(e) => setGroup(e.target.value as H.GroupId)}>{H.GROUPS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <p className="hint hint--left">{H.groupOf(group).name}: {H.groupOf(group).hint}</p>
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
  const { profile: p } = props; const [sure, setSure] = useState(false); const [busy, setBusy] = useState(false); const sync = !!connOf(p.id); const n = p.habits?.length ?? 0;
  if (!sure) return <button type="button" className="btn" onClick={() => setSure(true)}><Icon name="trash" size={18} /> Zurücknehmen und alles löschen …</button>;
  return (
    <div className="ask" role="group" aria-label="Gewohnheiten wirklich löschen?">
      <p><b>{n ? `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}, deine Kacheln und Einstellungen aus „Gewohnheiten“ löschen?` : 'Kacheln und Einstellungen aus „Gewohnheiten“ löschen?'}</b> Das lässt sich nicht zurückholen. Alles andere in ES-zen bleibt, auch Bier und Kaffee unter „Trinken“.</p>
      <p>{sync ? 'Gelöscht wird auch auf deinen anderen Geräten, sobald sie das nächste Mal abgleichen. Das Gist bei GitHub wird mit allen älteren Ständen gelöscht und neu angelegt. Soll es nur auf diesem Gerät weg, beende hier zuerst den Abgleich.' : 'Auf diesem Gerät gibt es keinen Abgleich, also wird nur hier gelöscht.'}</p>
      <p>Dateien, die du selbst gesichert hast, kann ES-zen nicht löschen.</p>
      <button type="button" className="btn" autoFocus aria-disabled={busy} onClick={() => !busy && setSure(false)}>Behalten</button>
      <button type="button" className="btn" aria-disabled={busy} onClick={() => { if (busy) return; setBusy(true); void wipeHabits(p.id).then(props.onDone); }}>{busy ? 'Wird gelöscht …' : sync ? 'Überall löschen' : 'Endgültig löschen'}</button>
    </div>
  );
}
export const WIPED = { here: 'Auf diesem Gerät ist alles aus „Gewohnheiten“ gelöscht.', all: 'Hier und bei GitHub ist alles aus „Gewohnheiten“ gelöscht. Deine anderen Geräte löschen es beim nächsten Abgleich.', later: 'Hier ist alles gelöscht. GitHub war gerade nicht erreichbar, dort und auf deinen anderen Geräten wird es beim nächsten Abgleich nachgeholt.' } as const;

// ---------------------------------------------------------------- Überblick
export function HabitCard(props: { state: D.State; profile: D.Profile; day: string; today: string; onHelp: () => void; /** steht da, wenn es hier nichts gibt */ none?: ReactNode }) {
  const { profile: p, day } = props; const l = useUses(props.state, p);
  const groups = R.groupsIn(l, day, H.GROUPS.map((g) => g.id)); if (!groups.length) return props.none ?? null;
  const drunk = R.daysWith(l, 'alk', day, 7); const used = l.some((x) => x.group === 'alk');
  const rates = groups.map((g) => [g, R.rateOf(p, l, g, day)] as const);
  return (
    <section className="card c-habits" aria-label="Gewohnheiten">
      <header className="card__head"><span className="card__icon" aria-hidden="true"><Icon name="catClock" size={22} /></span><h3>Gewohnheiten</h3></header>
      <p className="hint hint--left">{day === props.today ? 'Stand heute' : `Stand am ${D.dayName(day, props.today)}`}. Nur was du eingetragen hast, Mengen geschätzt.</p>
      <MixNote mix={R.mixOf(l, day)} />
      {rates.map(([g, r]) => (
        <div key={g} className="habit">
          <p className="habit__head"><b>{H.groupOf(g).name}</b><span>{R.daysWith(l, g, day, 7)} von 7 Tagen · {R.daysWith(l, g, day, 30)} von 30</span></p>
          {r && <p>{r.word && <b>{r.word}: </b>}{r.text}</p>}
          {g === 'alk' && !p.habitSet?.plain && <p>An {7 - drunk} von 7 Tagen steht kein Alkohol. Empfohlen sind mindestens zwei bis drei alkoholfreie Tage in der Woche (<Src s={R.SOURCES.free} />).</p>}
          {r?.source && <p className="hint hint--left">Quelle: <Src s={r.source} />{g === 'alk' && <>; „weniger ist besser“: <Src s={R.SOURCES.dhs} /></>}</p>}
        </div>
      ))}
      {used && l.some((x) => x.drink) && <p className="hint hint--left">Getränke aus „Trinken“ sind mitgezählt.</p>}
      {!p.habitSet?.plain && <p className="hint hint--left">Das ersetzt keine Ärztin und keinen Arzt. Ob jemand abhängig ist, lässt sich nur dort feststellen.</p>}
      <button type="button" className="btn" onClick={props.onHelp}><Icon name="help" size={16} /> Hilfe und Beratung</button>
      <p className="hint hint--left">Nur hier zu sehen: In Bericht und Tabellen ist dieser Bereich nicht dabei.</p>
    </section>
  );
}
