/**
 * A373 (Doc A372, F1–F10): Ringe zum Soll und das Fenster „Soll und Grenzen“.
 * Ein Ring schließt sich zum Soll hin. Unterwegs gedämpft, erreicht in voller Farbe mit Haken, darüber ein zweiter dünner Umlauf.
 * Über einer Grenze Bernstein mit Wort – nie Rot, nie Farbe allein, nie „noch … übrig“. In Bericht und Arzttermin gibt es keine Ringe.
 */
import { useId, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import type { Source } from '../model/habitRate';
import { agreed } from '../model/habits';
import * as R from '../model/soll';
import { type Arzt, HABIT_SOLL } from '../model/sollData';
import { update } from '../model/store';
import { Sheet } from './Sheet';
import { ClashNote, History, MedsPart, PraxenPart, PraxisPick, RatsPart } from './Meds';
import { praxisName } from '../model/meds';
import { ENERGY_ON } from '../model/energy';
import { EnergySheet } from './Energy';

const RAD = 42; const LEN = 2 * Math.PI * RAD;
const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const Src = ({ s }: { s: Source }) => <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>;
/** Farbe je Ring wie die Bereiche (zen.css); Alkohol und Koffein wie die Gewohnheiten */
const CLASS: Record<R.SollId, string> = { trinken: 'c-trinken', bewegung: 'c-bewegung', essen: 'c-essen', ruhe: 'c-ruhe', books: 'c-books', koff: 'c-habits', alk: 'c-habits', arbeit: 'c-arbeit', ballast: 'c-naehr', salz: 'c-naehr', eiweiss: 'c-naehr', kcal: 'c-naehr', kh: 'c-naehr', fett: 'c-naehr', schlaf: 'c-schlaf', gewicht: 'c-gewicht', kraft: 'c-bewegung', strecke: 'c-bewegung' };

export function SollRing({ r, calm, named, onOpen }: { r: R.Ring; calm: boolean; /** Name dazuschreiben, wenn mehrere Ringe nebeneinander stehen */ named?: boolean; onOpen: () => void }) {
  const done = r.look === 'geschafft' || r.look === 'darueber';
  const say = [r.name, r.text, r.word, r.note, r.from].filter(Boolean).join(', ');
  return (
    <button type="button" className={`soll ${CLASS[r.id]} is-${r.look}${calm ? ' is-calm' : ''}`} data-fb="Ring zum Soll" aria-label={`${say}. Soll und Grenzen öffnen`} title="Soll und Grenzen" onClick={onOpen}>
      <span className="soll__pic" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={RAD} className="soll__track" />
          {r.part > 0 && <circle cx="50" cy="50" r={RAD} className="soll__arc" strokeDasharray={`${LEN * r.part} ${LEN}`} />}
          {r.more > 0 && <circle cx="50" cy="50" r={RAD - 11} className="soll__more" strokeDasharray={`${2 * Math.PI * (RAD - 11) * r.more} ${LEN}`} />}
        </svg>
        {done ? <Icon name="check" size={22} /> : r.look === 'grenze' ? <b>!</b> : null}
      </span>
      <span className="soll__text" aria-hidden="true">{named && <span className="soll__name">{r.name}</span>}<b>{r.text}</b>{r.word && <em>{r.word}</em>}{r.note && <small className="soll__note">{r.note}</small>}{r.soll.from !== 'standard' && <small>{r.from}</small>}</span>
    </button>
  );
}

/** A374: Platzhalter, wo es keinen offiziellen Standard gibt – führt zum Festlegen */
function FreeRing({ id, named, onOpen }: { id: R.SollId; named?: boolean; onOpen: () => void }) {
  const k = R.kindOf(id); const doc = R.ARZT_ONLY.includes(id); const kc = id === 'kcal'; // A393: Energie – Grunddaten fehlen oder Praxis gefragt
  const head = kc ? 'Noch kein Energieziel' : 'Kein offizieller Standard'; const act = kc ? 'Energieziel einrichten' : doc ? 'Ärztlichen Wert festlegen' : 'Eigenes Ziel festlegen';
  return (
    <button type="button" className={`soll soll--free ${CLASS[id]}`} data-fb="Ring zum Soll festlegen" aria-label={`${k.name}: ${head}. ${act}`} title={kc ? 'Energieziel' : 'Soll und Grenzen'} onClick={onOpen}>
      <span className="soll__pic" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={RAD} className="soll__track soll__track--free" /></svg><Icon name="plus" size={18} /></span>
      <span className="soll__text" aria-hidden="true">{named && <span className="soll__name">{k.name}</span>}<b>{head}</b><small>{act}</small></span>
    </button>
  );
}

/** Ringe für die genannten Bereiche; `small` = Seite „Tag“ */
export function SollRow(props: { state: D.State; profile: D.Profile; ids: R.SollId[]; days: string[]; today: string; small?: boolean; /** A423: ein Knopf als letztes Feld im Raster (Nährwerte: „Nährwerte berechnen“) */ more?: React.ReactNode }) {
  const [open, setOpen] = useState<R.SollId | null>(null);
  const l = R.ringsOf(props.state, props.profile, props.ids, props.days, props.today);
  const free = R.openOf(props.profile, props.ids);
  // A408: Verschwinden die Ringe (z. B. „Ich esse gerade sehr wenig“), bleibt ein offenes Fenster stehen
  if (!l.length && !free.length && props.more) return <div className={`solls${props.small ? ' solls--small' : ''}`}>{props.more}</div>; // A425: der Knopf bleibt auch ohne Ringe
  if (!l.length && !free.length) return open ? <OpenSoll state={props.state} profile={props.profile} id={open} day={props.days.length === 1 ? props.days[0] : undefined} today={props.today} onClose={() => setOpen(null)} /> : null;
  return (
    <div className={`solls${props.small ? ' solls--small' : ''}`} role="group" aria-label="Ringe zum Soll">
      {l.map((r) => <SollRing key={r.id} r={r} calm={R.calmOf(props.profile)} named={props.ids.length > 1} onOpen={() => setOpen(r.id)} />)}
      {free.map((id) => <FreeRing key={id} id={id} named={props.ids.length > 1} onOpen={() => setOpen(id)} />)}
      {props.more}
      {open && <OpenSoll state={props.state} profile={props.profile} id={open} day={props.days.length === 1 ? props.days[0] : undefined} today={props.today} onClose={() => setOpen(null)} />}
    </div>
  );
}
/** A393: Der Ring „Energie“ führt ins Fenster „Energieziel“ (Rechnung mit Quellen), alle anderen nach „Soll und Grenzen“ */
function OpenSoll(props: { state: D.State; profile: D.Profile; id: R.SollId; day?: string; today: string; onClose: () => void }) {
  if (props.id === 'kcal' && ENERGY_ON) return <EnergySheet profile={props.profile} day={props.day} today={props.today} onClose={props.onClose} />;
  return <SollSheet state={props.state} profile={props.profile} focus={props.id} today={props.today} onClose={props.onClose} />;
}

/** Die zwei Schalter (F6) – stehen auch unter „Hinweise einstellen“ */
export function SollSwitches({ profile: p }: { profile: D.Profile }) {
  return (
    <>
      <div className="tipset">
        <label className="check"><input type="checkbox" checked={!p.soll?.off} onChange={(e) => edit(p.id, (y) => R.setSwitch(y, 'off', !e.target.checked))} /> <b>Ringe zum Soll zeigen</b></label>
        <p className="hint hint--left">Ein Ring je Bereich, der sich zum Soll hin schließt. Ab Werk an, sobald du ein Ziel hast oder den Bereich benutzt. Im Bericht und beim Arzttermin gibt es keine Ringe.</p>
      </div>
      <div className="tipset">
        <label className="check"><input type="checkbox" checked={!p.soll?.calm} disabled={!!p.soll?.off} onChange={(e) => edit(p.id, (y) => R.setSwitch(y, 'calm', !e.target.checked))} /> <b>Warnfarbe über Grenzen</b></label>
        <p className="hint hint--left">Bernstein, wenn Koffein, Alkohol oder Arbeitszeit über dem Richtwert oder deinem ärztlichen Wert liegen. Ohne Haken bleibt das Wort „über dem Richtwert“ stehen. Die Warnung beim Mischen bleibt immer an.</p>
      </div>
    </>
  );
}

/** F10: Je Soll und Grenze der offizielle Standard mit Quelle, dein Ziel und „Ärztlich festgelegt“ */
export function SollSheet(props: { state: D.State; profile: D.Profile; today: string; focus?: R.SollId; onClose: () => void; onBack?: () => void; onPrivacy?: () => void; /** A374: als „Ärztliche Empfehlungen“ – alle Werte zum Eintragen auf einen Blick */ arzt?: boolean }) {
  const p = props.profile;
  if (props.arzt) return <ArztSheet {...props} />;
  // Vom Ring aus geöffnet: dieser Bereich steht oben, damit er ohne Suchen zu sehen ist
  const ids = R.KINDS.map((k) => k.id).filter((id) => !HABIT_SOLL.includes(id) || agreed(p)).sort((a, b) => Number(b === props.focus) - Number(a === props.focus));
  return (
    <Sheet title="Soll und Grenzen" sub="Offizielle Werte, deine Ziele, ärztlicher Rat" onClose={props.onClose} foot={<button type="button" className="go" onClick={props.onClose}>Fertig</button>}>
      <p className="hint hint--left">Der Standard kommt immer aus einer offiziellen Quelle. Hat deine Ärztin oder dein Arzt etwas anderes gesagt, trag es hier ein: Das geht immer vor, auch außerhalb der üblichen Werte und auch als Höchstwert.</p>
      <SollSwitches profile={p} />
      {ids.map((id) => <SollBlock key={id} profile={p} id={id} today={props.today} first={id === props.focus} />)}
    </Sheet>
  );
}

function SollBlock({ profile: p, id, today, first }: { profile: D.Profile; id: R.SollId; today: string; first: boolean }) {
  const k = R.kindOf(id); const only = R.ARZT_ONLY.includes(id); const std = only ? null : R.stdOf(p, id); const per = std?.week ? ' in 7 Tagen' : id === 'gewicht' ? '' : ' am Tag'; const a = p.soll?.arzt?.[id]; const now = R.sollOf(p, id); const uid = useId();
  // A396: eigenes Ziel auch je Woche, Kräftigen, Strecke, Schlaf (move.ts) – ohne den ärztlichen Wert gerechnet
  const mine = ((x) => (x?.from === 'eigen' ? x : null))(R.sollOf({ ...p, soll: undefined }, id)); const own = mine?.v;
  const [text, setText] = useState(a ? String(a.v).replace('.', ',') : '');
  const set = (x: Partial<Arzt>) => edit(p.id, (y) => { const old = y.soll?.arzt?.[id]; const v = x.v ?? old?.v; return v ? R.setArzt(y, id, { day: today, ...old, ...x, v }) : y; });
  const typed = (t: string) => { setText(t); const v = Number(t.replace(/\./g, '').replace(',', '.')); if (Number.isFinite(v) && v > 0) set({ v }); };
  const unitWord = k.clock ? 'Minuten' : k.unit;
  return (
    <div className={`sollset ${CLASS[id]}`} data-first={first ? '' : undefined} tabIndex={first ? -1 : undefined}>
      <p className="sollset__head"><b>{k.name}</b>{now && <span>{now.max ? 'höchstens' : 'mindestens'} {k.show(now.v)}{now.week ? ' in 7 Tagen' : id === 'gewicht' ? '' : ' am Tag'}</span>}</p>
      {id === 'kcal' && ENERGY_ON ? <p className="hint hint--left">Standard: dein Bedarf aus Grundumsatz, Alltag und eingetragener Bewegung, mit Quellen im Fenster „Energieziel“ (Ring „Energie“ antippen oder unter „Tagesziele“). Dort legst du auch ein eigenes Ziel fest.{now && now.from !== 'arzt' ? ` Heute: ${k.show(now.v)}.` : ''}</p> : std ? <p className="hint hint--left">Standard: {std.say} Quelle: <Src s={std.source} />.</p> : only ? <p className="hint hint--left">{id === 'kcal' ? 'Für Energie' : 'Für das Gewicht'} gibt es in ES-zen keinen Standard und kein eigenes Ziel – das kommt erst zusammen mit den Schutzregeln. Hat deine Ärztin oder dein Arzt einen Wert genannt, trag ihn hier ein; dann zeigt ein Ring ihn an.</p> : <p className="hint hint--left">Dafür gibt es keinen offiziellen Standard. Ein Ring erscheint, wenn du unter „Tagesziele“ ein Ziel wählst{own ? ` (gerade: mindestens ${k.show(own)})` : ''} oder hier einen ärztlichen Wert einträgst.</p>}
      {own && std && <p className="hint hint--left">Dein {mine?.week ? 'Ziel' : 'Tagesziel'}: mindestens {k.show(own)}{mine?.week ? ' in 7 Tagen' : ''}. Es gilt vor dem Standard{a ? ', der ärztliche Wert gilt vor beiden' : ''}.</p>}
      <label className="check"><input type="checkbox" checked={!!a} onChange={(e) => { if (e.target.checked) { const v = now?.v ?? std?.v ?? k.step; setText(String(v)); edit(p.id, (y) => R.setArzt(y, id, { v, day: today, ...(now?.max ? { max: true as const } : {}) })); } else { setText(''); edit(p.id, (y) => R.setArzt(y, id, undefined)); } }} /> <b>Ärztlich festgelegt</b></label>
      {a && (
        <div className="sollset__arzt">
          <div className="chips" role="group" aria-label={`${k.name}: Mindest- oder Höchstwert`}>
            <button type="button" className="chip" aria-pressed={!a.max} onClick={() => set({ max: undefined })}>Mindestens</button>
            <button type="button" className="chip" aria-pressed={!!a.max} onClick={() => set({ max: true })}>Höchstens</button>
          </div>
          <label className="field" htmlFor={`${uid}-v`}>Wert in {unitWord}{per}<input id={`${uid}-v`} inputMode="decimal" value={text} onChange={(e) => typed(e.target.value)} aria-describedby={`${uid}-h`} /></label>
          <p id={`${uid}-h`} className="hint hint--left">Frei eintippen, auch außerhalb der üblichen Werte.{id === 'arbeit' ? ' Zum Beispiel 360 für 6 Stunden.' : id === 'schlaf' ? ' Zum Beispiel 480 für 8 Stunden.' : ''}</p>
          <label className="field" htmlFor={`${uid}-d`}>Seit<input id={`${uid}-d`} type="date" max={today} value={a.day} onChange={(e) => e.target.value && set({ day: e.target.value })} /></label>
          <PraxisPick profile={p} value={a.praxis} onChange={(praxis) => set({ praxis })} label="Festgelegt von" />
          <label className="field" htmlFor={`${uid}-n`}>Vermerk (freiwillig)<input id={`${uid}-n`} value={a.note ?? ''} maxLength={300} placeholder="z. B. Praxis Dr. …, wegen …" onChange={(e) => set({ note: e.target.value || undefined })} /></label>
          <ClashNote profile={p} clash={R.arztClash(a)} onClear={() => set({ clear: true })} />
          {a.day < today && <button type="button" className="btn" onClick={() => edit(p.id, (y) => R.renewArzt(y, id, { v: a.v, ...(a.max ? { max: true as const } : {}), day: today, ...(a.praxis ? { praxis: a.praxis } : {}) }))}><Icon name="plus" size={16} /> Neue Angabe ab heute (z. B. von einer anderen Praxis)</button>}
          {!!a.was?.length && <History rows={[...a.was].reverse().map((w) => ({ key: w.until, text: `${w.day.split('-').reverse().join('.')} bis ${w.until.split('-').reverse().join('.')}: ${w.max ? 'höchstens' : 'mindestens'} ${k.show(w.v)}`, praxis: praxisName(p, w.praxis) }))} />}
          <button type="button" className="btn" onClick={() => { setText(''); edit(p.id, (y) => R.setArzt(y, id, undefined)); }}><Icon name="undo" size={16} /> {own ? 'Zurück auf dein Tagesziel' : std ? 'Zurück auf den offiziellen Standard' : 'Ärztlichen Wert entfernen'}</button>
        </div>
      )}
    </div>
  );
}

/**
 * A374 (Enrico 18.12. 08:32 „ein Bereich, in dem wir ärztliche Empfehlungen schnell eintragen können … alle Empfehlungen gleichzeitig“):
 * alle Werte untereinander, jeder mit Haken „Ärztlich festgelegt“. Gleicher Baustein wie in „Soll und Grenzen“, damit beides gleich aussieht.
 */
function ArztSheet(props: { state: D.State; profile: D.Profile; today: string; onClose: () => void; onBack?: () => void; onPrivacy?: () => void }) {
  const p = props.profile;
  const ids = R.KINDS.map((k) => k.id).filter((id) => !HABIT_SOLL.includes(id) || agreed(p));
  const set = ids.filter((id) => p.soll?.arzt?.[id]).length + M_count(p);
  return (
    <Sheet title="Ärztliche Empfehlungen" sub={set ? `${set} eingetragen` : 'Noch nichts eingetragen'} place="Ärztliche Empfehlungen" onClose={props.onClose} onBack={props.onBack} foot={<button type="button" className="go" onClick={props.onClose}>Fertig</button>}>
      <p className="hint hint--left">Was deine Ärztin oder dein Arzt gesagt hat, trägst du hier für alle Bereiche auf einmal ein: Haken setzen, Wert eintippen, fertig. Das geht immer vor dem offiziellen Standard und deinem Tagesziel – auch außerhalb der üblichen Werte und auch als Höchstwert.</p>
      <nav className="chips jumps" aria-label="Springen zu">{[['arzt-meds', 'Medikamente'], ['arzt-praxen', 'Meine Praxen'], ['arzt-rats', 'Empfehlungen ohne Zahl'], ['arzt-werte', 'Werte']].map(([to, name]) => <button key={to} type="button" className="chip" onClick={() => document.getElementById(to!)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>{name}</button>)}</nav>
      <MedsPart profile={p} today={props.today} onPrivacy={props.onPrivacy} />
      <PraxenPart profile={p} />
      <RatsPart profile={p} today={props.today} />
      <h3 id="arzt-werte">Werte</h3>
      {!agreed(p) && <p className="hint hint--left">Alkohol und Koffein erscheinen hier, sobald du den Bereich „Gewohnheiten“ eingerichtet hast.</p>}
      {ids.map((id) => <SollBlock key={id} profile={p} id={id} today={props.today} first={false} />)}
    </Sheet>
  );
}

const M_count = (p: D.Profile): number => (p.meds?.list ?? []).filter((m) => !m.gone).length + (p.rats ?? []).filter((x) => !x.gone).length;

/**
 * A375 (Enrico 18.12. 09:04 „oben unter dem Header die Ringe für den Tag auch klein … Essen, trinken, Schlaf, Bewegung. Sollten Gewohnheiten zu
 * viel werden, werden diese auch mit angezeigt … ab 80%“): kleine Ringe für den Tag. Alkohol und Koffein nur ab 80 % ihrer Grenze.
 */
const { DAY_IDS } = R;
const dayRingsOf = R.dayRingsOf;
export function DayRings(props: { state: D.State; profile: D.Profile; day: string; today: string }) {
  const [open, setOpen] = useState<R.SollId | null>(null);
  const { rings, free } = dayRingsOf(props.state, props.profile, props.day, props.today);
  if (!rings.length && !free.length) return open ? <OpenSoll state={props.state} profile={props.profile} id={open} day={props.day} today={props.today} onClose={() => setOpen(null)} /> : null;
  const calm = R.calmOf(props.profile); const order = (id: R.SollId) => [...DAY_IDS.flatMap((x) => (x === 'essen' ? ['essen', 'kcal'] : [x])), ...HABIT_SOLL].indexOf(id);
  const all = [...rings.map((r) => ({ id: r.id, r })), ...free.map((id) => ({ id, r: null }))].sort((a, b) => order(a.id) - order(b.id));
  return (
    <div className="solls dayrings" role="group" aria-label={props.day === props.today ? 'Ringe für heute' : 'Ringe für diesen Tag'}>
      {all.map(({ id, r }) => (r ? <MiniRing key={id} r={r} calm={calm} onOpen={() => setOpen(id)} /> : <MiniFree key={id} id={id} onOpen={() => setOpen(id)} />))}
      {open && <OpenSoll state={props.state} profile={props.profile} id={open} day={props.day} today={props.today} onClose={() => setOpen(null)} />}
    </div>
  );
}
function MiniRing({ r, calm, onOpen }: { r: R.Ring; calm: boolean; onOpen: () => void }) {
  const done = r.look === 'geschafft' || r.look === 'darueber';
  return (
    <button type="button" className={`soll ${CLASS[r.id]} is-${r.look}${calm ? ' is-calm' : ''}`} data-fb="Kleiner Ring zum Soll" aria-label={`${[r.name, r.text, r.word, r.from].filter(Boolean).join(', ')}. Soll und Grenzen öffnen`} title={`${r.name}: ${r.text}`} onClick={onOpen}>
      <span className="soll__pic" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={RAD} className="soll__track" />{r.part > 0 && <circle cx="50" cy="50" r={RAD} className="soll__arc" strokeDasharray={`${LEN * r.part} ${LEN}`} />}{r.more > 0 && <circle cx="50" cy="50" r={RAD - 11} className="soll__more" strokeDasharray={`${2 * Math.PI * (RAD - 11) * r.more} ${LEN}`} />}</svg>{done ? <Icon name="check" size={14} /> : r.look === 'grenze' ? <b>!</b> : null}</span>
      <span className="soll__text" aria-hidden="true"><b>{r.name}</b><small>{r.word || (r.soll.max || r.id === 'kcal' ? r.text : `${Math.round(r.part * 100)} %`)}</small></span>
    </button>
  );
}
function MiniFree({ id, onOpen }: { id: R.SollId; onOpen: () => void }) {
  const k = R.kindOf(id); const kc = id === 'kcal';
  return (
    <button type="button" className={`soll soll--free ${CLASS[id]}`} data-fb="Kleiner Ring festlegen" aria-label={kc ? 'Energie: noch kein Energieziel. Energieziel einrichten' : `${k.name}: kein offizieller Standard. Eigenes Ziel festlegen`} title={`${k.name}: ${kc ? 'Energieziel einrichten' : 'Ziel festlegen'}`} onClick={onOpen}>
      <span className="soll__pic" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={RAD} className="soll__track soll__track--free" /></svg><Icon name="plus" size={14} /></span>
      <span className="soll__text" aria-hidden="true"><b>{k.name}</b><small>{kc ? 'einrichten' : 'Ziel festlegen'}</small></span>
    </button>
  );
}
