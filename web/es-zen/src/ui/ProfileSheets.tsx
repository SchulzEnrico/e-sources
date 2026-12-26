/** A353 (F-282, P1/P1b, Z1, P2, M6): Profil anlegen und ändern, Grunddaten, Datei sichern und laden, Menü, Hilfe. */
import { markSaved } from '../model/safe';
import { SyncBar } from './SyncSheet';
import { HealthBar } from './VitalScan';
import * as M from '../model/mailbox';
import { FRIENDS_SUB, FRIENDS_TITLE, waitText } from './Friends';
import { hasPin } from '../model/pin';
import { type ChangeEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { shareOrDownload } from './out';
import { addOnces, asksOf } from '../model/medSame';
import { medsOk, putOnce } from '../model/meds';
import * as D from '../model/data';
import { canFolder } from '../model/folder';
import { agreed } from '../model/habits';
import { mark, remember } from '../model/folderData';
import type { Page } from '../model/books';
import { POOL, STARTERS } from '../model/pool';
import { update } from '../model/store';
import { type Cat, CATS, de } from '../model/units';
import { type FromES, fromES } from '../model/esources';
import { clearProfileDrafts } from './drafts';
import { forgetProfile } from '../model/forget';
import { dropSnap } from '../model/tidy';
import { AccentPick, Avatar, AvatarPick } from './Looks';
import { connOf, disconnect } from '../model/sync';
import { HoldPlan } from './Books';
import { GoodFind } from './Good';
import { askGuide } from './guideTools';
import { useFolder } from './FolderSheet';
import { APP_VERSION } from '../../../src/workspace/version';
import { REINSTALL_OFF, useSync, when } from './SyncSheet';
import { focusSoon } from './focusSoon';
import { Chips, Choices, Sheet } from './Sheet';
import { ModeDial } from './Wheel';
import { ENERGY_ON, inHalt } from '../model/energy';
import { EnergySheet } from './Energy';
import { isGuest } from '../model/keep';
import { leaveGuest } from '../model/guest';
import { offerShare, readShare } from '../model/share';
import { GET_SUB, GET_TITLE } from './GetShare';

/** Erstes Öffnen und „Neues Profil“ */
export function NewProfile(props: { state: D.State; onDone: () => void; onAccent?: (hex: string) => void }) {
  // Erstes Profil auf diesem Gerät: gibt es eins in E-Sources, kommt alles von dort (Enrico 16:48)
  const [es] = useState<FromES | null>(() => (props.state.profiles.length ? null : fromES()));
  const [name, setName] = useState(es?.name ?? '');
  const [kenn, setKenn] = useState<D.Kenn>(es?.kenn ?? { color: props.state.profiles.length % 8 });
  const [accent, setAccent] = useState(es?.accent ?? D.ACCENT_DEFAULT);
  useEffect(() => { props.onAccent?.(accent); }, [accent]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (es) update((s) => ({ ...s, look: es.look })); }, [es]);
  const [picked, setPicked] = useState<string[]>([]);
  const [base, setBase] = useState<D.Base>({ weights: [] });
  const today = D.dayKey(new Date());
  const [tried, setTried] = useState(false);
  const [numbers, setNumbers] = useState(true);
  const flip = (id: string) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); const form = e.currentTarget; if (!name.trim()) { form.querySelector('input')?.focus(); return; } if (stopAtBad(form)) return; update((s) => { const n = D.addProfile(s, name, { kenn, accent }, [...STARTERS, ...POOL.filter((i) => !STARTERS.includes(i))].filter((i) => picked.includes(i.id)).map(D.tileFromPool), base); return numbers ? n : D.editProfile(n, n.active!, (p) => ({ ...p, numbers: false })); }); props.onDone(); }}>
      <label className="field">Dein Name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" aria-invalid={tried && !name.trim()} /></label>
      {tried && !name.trim() && <p className="err" role="alert">Bitte einen Namen eingeben.</p>}
      {es && <p className="took"><Icon name="check" size={18} /> Name, Avatar und Farben kommen aus deinem E-Sources-Profil. Du kannst alles ändern.</p>}
      <AvatarPick name={name} kenn={kenn} onChange={setKenn} />
      <AccentPick value={accent} onChange={setAccent} />
      <h3>Über dich</h3>
      <p className="hint hint--left">Freiwillig und jederzeit im Menü zu ändern. Daraus rechnet ES-zen später deine Grundwerte aus; noch wertet die App nichts aus.</p>
      <BaseFields base={base} today={today} onChange={setBase} />
      <h3>Kacheln zum Start</h3>
      <p className="hint hint--left">Tippe an, was du oft einträgst. Du kannst auch ohne Kacheln beginnen und sie später anlegen.</p>
      {CATS.map((c) => (
        <fieldset key={c.id} className="chips chips--start"><legend>{c.name}</legend>
          {STARTERS.filter((i) => i.cat === c.id).map((i) => <button key={i.id} type="button" className="chip" aria-pressed={picked.includes(i.id)} onClick={() => flip(i.id)}>{i.name}</button>)}
          <MoreTiles cat={c.id} picked={picked} onFlip={flip} />
        </fieldset>
      ))}
      <h3>Anzeige</h3>
      <label className="check"><input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} /> Nährwerte (kcal, Fett, Kohlenhydrate, Eiweiß) bei Essen und Trinken zeigen. Das lässt sich jederzeit im Profil ändern.</label>
      <button className="go">{picked.length ? `Beginnen mit ${picked.length} ${picked.length === 1 ? 'Kachel' : 'Kacheln'}` : 'Ohne Kacheln beginnen'}</button>
    </form>
  );
}

/** A355 (Enrico 16.12. 16:39): unter den häufigsten alles Übrige, nach Gruppen zum Aufklappen */
function MoreTiles(props: { cat: Cat; picked: string[]; onFlip: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const rest = POOL.filter((i) => i.cat === props.cat && !STARTERS.includes(i));
  const groups = [...new Set(rest.map((i) => i.group))];
  const n = rest.filter((i) => props.picked.includes(i.id)).length;
  return (
    <details className="more more--tiles" onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}><summary>Mehr zur Auswahl ({rest.length}){n ? ` · ${n} gewählt` : ''}</summary>
      {open && groups.map((g) => { const l = rest.filter((i) => i.group === g); const k = l.filter((i) => props.picked.includes(i.id)).length; return <details key={g} className="more"><summary>{g} ({l.length}){k ? ` · ${k} gewählt` : ''}</summary><div className="chipset">{l.map((i) => <button key={i.id} type="button" className="chip" aria-pressed={props.picked.includes(i.id)} onClick={() => props.onFlip(i.id)}>{i.name}</button>)}</div></details>; })}
    </details>
  );
}

const num = (t: string): number | null => { const n = Number(t.replace(',', '.').replace(/[^\d.]/g, '')); return t.trim() && Number.isFinite(n) && n > 0 ? n : null; };
/** Zahl, die beim Verlassen des Felds gespeichert wird; Unpassendes wird gezeigt und nicht übernommen */
function NumField(props: { label: string; value: number | undefined; min: number; max: number; unit: string; onChange: (n: number | undefined) => void }) {
  const show = props.value === undefined ? '' : String(props.value).replace('.', ',');
  const [text, setText] = useState(show);
  const n = num(text);
  const bad = !!text.trim() && (n === null || n < props.min || n > props.max);
  return (
    <div>
      <label className="field">{props.label}<input value={text} inputMode="decimal" autoComplete="off" aria-invalid={bad} onChange={(e) => { const t = e.target.value; setText(t); const x = num(t); if (!t.trim()) props.onChange(undefined); else if (x !== null && x >= props.min && x <= props.max) props.onChange(x); }} /></label>
      {bad && <p className="err" role="alert">Bitte eine Zahl zwischen {props.min} und {props.max} {props.unit}.</p>}
    </div>
  );
}

/** Grunddaten (Z1) – dieselben Fragen beim ersten Öffnen und im Profil */
function BaseFields(props: { base: D.Base; today: string; onChange: (f: (b: D.Base) => D.Base) => void }) {
  const { base: b, today } = props;
  const set = (part: Partial<D.Base>) => props.onChange((x) => ({ ...x, ...part }));
  return (
    <>
      <div className="nutri">
        <NumField label="Geburtsjahr" value={b.birthYear} min={1900} max={Number(today.slice(0, 4))} unit="" onChange={(birthYear) => set({ birthYear })} />
        <NumField label="Größe (cm)" value={b.height} min={50} max={250} unit="cm" onChange={(height) => set({ height })} />
        <NumField key={today} label="Gewicht heute (kg)" value={b.weights.find((w) => w.day === today)?.kg} min={20} max={400} unit="kg" onChange={(kg) => props.onChange((x) => D.setWeight(x, today, kg ?? null))} />
      </div>
      {b.weights.some((w) => w.day !== today) && (
        <details className="more"><summary>Gewicht bisher ({b.weights.length})</summary>
          <ul className="order" data-fb="Gewicht bisher">{[...b.weights].reverse().map((w) => <li key={w.day}><span>{D.dayName(w.day, today)}: {de(w.kg)} kg</span><button type="button" className="round" aria-label={`Gewicht vom ${D.dayName(w.day, today)} entfernen`} title="Entfernen" onClick={() => props.onChange((x) => D.setWeight(x, w.day, null))}><Icon name="trash" size={18} /></button></li>)}</ul>
        </details>
      )}
      <Chips label="Geschlecht (nur für die Formel)" options={['Weiblich', 'Männlich']} value={b.sex === 'w' ? 'Weiblich' : b.sex === 'm' ? 'Männlich' : ''} onChange={(v) => set({ sex: v === 'Weiblich' ? 'w' : v ? 'm' : undefined })} />
      <Choices label="Wie sieht ein normaler Tag bei dir aus?" sub="Ohne Sport und Spaziergänge – die trägst du unter „Bewegung“ ein. Nimm, was am ehesten passt." options={D.ACTIVITY} value={b.activity} onChange={(activity) => set({ activity })} />
    </>
  );
}
/** Steht in einem Feld etwas Unpassendes? Dann dorthin springen statt es still wegzulassen. */
function stopAtBad(root: ParentNode | null | undefined): boolean {
  const bad = root?.querySelector<HTMLElement>('input[aria-invalid="true"]');
  bad?.focus();
  return !!bad;
}

export function ProfileSheet(props: { profile: D.Profile; today: string; onClose: () => void; onBack: () => void }) {
  const { profile: p, today } = props;
  const edit = (f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, p.id, f));
  const [name, setName] = useState(p.name);
  const [sure, setSure] = useState(false);
  const es = fromES();
  const [done, setDone] = useState(false); const [energy, setEnergy] = useState(false);
  const save = () => { if (done || stopAtBad(document.querySelector('dialog.sheet'))) return; setDone(true); window.setTimeout(props.onClose, 600); };
  return (
    <Sheet title="Profil und Grunddaten" onClose={props.onClose} onBack={props.onBack} foot={<button type="button" className="go" onClick={save}>{done ? 'Gespeichert ✓' : 'Speichern'}</button>}>
      <label className="field">Name<input value={name} autoComplete="off" onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) edit((x) => ({ ...x, name: e.target.value.trim() })); }} onBlur={() => setName(p.name)} /></label>
      <AvatarPick name={p.name} kenn={p.kenn} onChange={(kenn) => edit((x) => ({ ...x, kenn }))} />
      <AccentPick value={p.accent} onChange={(accent) => edit((x) => ({ ...x, accent }))} />
      {es && <button type="button" className="btn btn--wide" onClick={() => { update((s) => ({ ...D.editProfile(s, p.id, (x) => ({ ...x, kenn: es.kenn, accent: es.accent })), look: es.look })); }}><Icon name="import" size={18} /> Avatar und Farben aus E-Sources übernehmen</button>}
      <h3>Grunddaten</h3>
      <p className="hint hint--left">Alles ist freiwillig. Geburtsjahr, Größe, Gewicht, Geschlecht und Alltag braucht das Energieziel; fehlt etwas, sagt ES-zen das, statt zu raten.</p>
      <BaseFields base={p.base} today={today} onChange={(f) => edit((x) => ({ ...x, base: f(x.base) }))} />
      <h3>Anzeige</h3>
      <label className="check"><input type="checkbox" checked={p.numbers !== false} onChange={(e) => edit((x) => ({ ...x, numbers: e.target.checked }))} /> Nährwerte (kcal, Fett, Kohlenhydrate, Eiweiß) bei Essen und Trinken zeigen</label>
      {ENERGY_ON && inHalt(p, today) && <p className="hint hint--left">Gerade ruhen die Nährwerte, weil das Fenster „Energieziel“ auf „ohne Zahlen“ steht.</p>}
      {ENERGY_ON && <button type="button" className="btn btn--wide" aria-haspopup="dialog" onClick={() => setEnergy(true)}><Icon name="sliders" size={18} /> <span>Energieziel<small className="soft">Bedarf mit Quellen, eigenes Ziel, „Ich esse gerade sehr wenig“</small></span></button>}
      {energy && <EnergySheet profile={p} today={today} onClose={() => setEnergy(false)} onBack={() => setEnergy(false)} />}
      <h3>Profil löschen</h3>
      {sure ? (
        <div className="ask" role="group" aria-label="Profil wirklich löschen?">
          <p>{D.dropText(p)} Das lässt sich nicht zurückholen. Sichere vorher eine Datei, wenn du unsicher bist.</p>
          <button type="button" className="btn" autoFocus onClick={() => setSure(false)}>Behalten</button>
          <button data-del="" type="button" className="btn" onClick={() => { clearProfileDrafts(p.id, p.entries.map((e) => e.id)); dropSnap(p.id); forgetProfile(p.id); { const t = connOf(p.id)?.token; if (t) void M.dropBox(p.id, t); } /* A384: Briefkasten mit löschen */ disconnect(p.id); update((s) => D.removeProfile(s, p.id)); props.onClose(); }}>Endgültig löschen</button>
        </div>
      ) : <button type="button" className="btn" onClick={() => setSure(true)}><Icon name="trash" size={18} /> Dieses Profil löschen …</button>}
    </Sheet>
  );
}

/** Datei wählen und laden; bei vorhandenem Profil erst fragen */
export function LoadFile(props: { state: D.State; onDone?: () => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<D.ZenFile | null>(null);
  const text = useRef('');
  const [msg, setMsg] = useState(''); const msgT = useRef(0); useEffect(() => () => window.clearTimeout(msgT.current), []);
  const take = (f: D.ZenFile, how: 'add' | 'replace') => { update((s) => { const n = D.loadFile(s, f, how); return f.into ? D.editProfile(n, f.profile.id, (p) => remember(p, mark(text.current))) : n; }); const here = props.state.profiles.find((p) => p.id === f.profile.id); setFile(null); focusSoon('[data-load]'); const no = !!here && !!f.profile.habits?.length && !agreed(here); /* A439 */ const once = f.into ? f.profile.meds?.once ?? [] : []; const med = !once.length || !here ? '' : !medsOk(here) ? ' Die Medikamente sind nicht dabei: Dafür fehlt dein Ja im Bereich „Medikamente“. Lade die Datei danach noch einmal.' : (({ r }) => `${!r.added && !r.filled && !r.there.length ? ' Diese Einnahmen waren alle schon da.' : r.added || !r.filled ? ` ${r.added} ${r.added === 1 ? 'Einnahme' : 'Einnahmen'} nachgetragen.` : ''}${r.filled ? ` Stärke oder Menge ergänzt: ${r.filled}.` : ''}${r.there.length ? ` An ${r.there.length} ${r.there.length === 1 ? 'Tag' : 'Tagen'} stand schon etwas (${r.there.map((d) => `${d.slice(8)}.${d.slice(5, 7)}.`).join(', ')}), dort blieb dein Eintrag.` : ''}${asksOf(addOnces(here, once, putOnce).p).length ? ' Schau im Bereich „Medikamente“: Dort fragt ES-zen, ob es dasselbe Mittel ist.' : ''}`)(addOnces(here, once, putOnce)); window.clearTimeout(msgT.current); if (!no && !med) msgT.current = window.setTimeout(() => setMsg(''), 2000); /* A434: reine Bestätigung höchstens 2 s */ setMsg(`„${f.profile.name}“ ist geladen.${no ? ' Die Gewohnheiten aus der Datei sind nicht dabei: Dafür fehlt hier dein Ja. Gib es im Bereich „Gewohnheiten“ und lade die Datei dann noch einmal.' : ''}${med}`); props.onDone?.(); };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    window.clearTimeout(msgT.current);
    text.current = await f.text();
    const x = D.readFile(text.current);
    if (!x) { setFile(null); const sh = readShare(text.current); if (sh) { setMsg(''); offerShare(sh); return; } setMsg('Das ist keine Datei aus ES-zen. Es wurde nichts geändert.'); return; }
    setMsg('');
    if (x.into) {
      const me = D.activeProfile(props.state);
      if (!me) { setMsg('Diese Datei enthält nur Einträge. Leg zuerst dein Profil an und lade sie dann im Menü.'); return; }
      setFile({ ...x, profile: { ...x.profile, id: me.id, name: me.name } }); return;
    }
    if (props.state.profiles.some((p) => p.id === x.profile.id)) setFile(x); else take(x, 'add');
  };
  return (
    <div>
      <button type="button" className="btn btn--wide" data-load="" onClick={() => input.current?.click()}><Icon name="import" size={18} /> {props.label ?? 'Datei laden …'}</button>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => void pick(e)} />
      {file && (
        <div className="ask" role="group" aria-label="Wie laden?">
          <p>{file.into ? `${[[file.profile.entries.length, 'Einträge im Tag'], [file.profile.pages.length, 'Einträge in Workbooks'], [file.profile.rules.list.length, 'Sätze zum Merken'], [file.profile.meds?.once?.length ?? 0, 'Einnahmen von Medikamenten']].filter(([n]) => n).map(([n, w]) => `${n} ${w}`).join(', ')} in dein Profil „${file.profile.name}“ übernehmen? Was schon da ist, bleibt.` : `Das Profil „${file.profile.name}“ gibt es hier schon. Die Datei hat ${file.profile.entries.length} Einträge.`}</p>
          <button type="button" className="btn" autoFocus onClick={() => take(file, 'add')}>{file.into ? 'Übernehmen' : 'Ergänzen – nichts geht verloren'}</button>
          {!file.into && <button type="button" className="btn" onClick={() => take(file, 'replace')}>Ersetzen – der Stand der Datei gilt</button>}
          <button type="button" className="btn btn--quiet" onClick={() => { setFile(null); focusSoon('[data-load]'); }}>Nicht laden</button>
        </div>
      )}
      <p className="hint hint--left" role="status">{msg}</p>
    </div>
  );
}

export const PHONES = [['112', 'Notruf', 'bei akuter Gefahr, überall und kostenlos'], ['01806 313031', 'Sucht- und Drogen-Hotline', 'rund um die Uhr, 20 Cent je Anruf, mobil bis 60 Cent'], ['0800 1110111', 'Telefonseelsorge', 'kostenlos, rund um die Uhr, anonym'], ['0800 1110222', 'Telefonseelsorge, zweite Nummer', 'kostenlos, rund um die Uhr, anonym']] as const;
export function HelpSheet(props: { plain?: boolean; profile: D.Profile | null | undefined; /** fehlt, wenn darunter noch ein Fenster offen ist */ onPlan?: (p: Page) => void; /** A381: Sammlung „Was mir guttut“ öffnen */ onGood?: () => void; onClose: () => void; /** A431: nur, wenn die Hilfe aus einem anderen Fenster kam (Menü, Fragebögen) */ onBack?: () => void }) {
  return (
    <Sheet title="Wenn es zu viel wird" plain={props.plain} onClose={props.onClose} onBack={props.onBack}>
      <p>Du musst das nicht allein tragen. Hier erreichst du sofort einen Menschen:</p>
      <ul className="phones">{PHONES.map(([n, who, what]) => <li key={n}><a href={`tel:${n.replace(/ /g, '')}`}><b>{n}</b><span>{who}</span><small>{what}</small></a></li>)}</ul>
      <p><a href="https://www.dhs.de/service/suchthilfeverzeichnis/" target="_blank" rel="noreferrer">Suchtberatung in deiner Nähe finden</a> (Verzeichnis der Deutschen Hauptstelle für Suchtfragen)</p>
      {props.profile && <HoldPlan profile={props.profile} onOpen={props.onPlan} />}
      {/* A381 (Doc A380 GT2, GT8): Nummern bleiben oben, die Suche darunter */}
      {props.profile && <GoodFind profile={props.profile} onOpen={props.onGood} />}
      <p className="hint hint--left">Die Nummern gelten in Deutschland. ES-zen ersetzt keine ärztliche oder therapeutische Behandlung.</p>
    </Sheet>
  );
}

export function MenuSheet(props: { state: D.State; profile: D.Profile; onClose: () => void; /** A430: Eintrag, aus dem man zurückkommt – bekommt den Fokus */ at?: string; go: (to: 'calc' | 'profile' | 'new' | 'order' | 'tidy' | 'shares' | 'help' | 'sync' | 'folder' | 'privacy' | 'pin' | 'arzt' | 'guest' | 'good' | 'getshare' | 'friends' | 'health') => void }) {
  const { state, profile } = props;
  const sync = useSync(profile.id);
  const folder = useFolder(profile.id);
  const [msg, setMsg] = useState('');
  // A430 (beim Prüfen von A429): Zurück aus einem Fenster des Menüs setzt den Fokus auf den Eintrag, aus dem man kam – nicht auf das X
  const at = (k: string) => (props.at === k ? { 'data-go': k, 'data-first': true } : { 'data-go': k });
  useLayoutEffect(() => { if (props.at) document.querySelector<HTMLElement>(`.sheet [data-go="${props.at}"]`)?.scrollIntoView({ block: 'nearest' }); }, []);
  const save = async () => {
    const how = await shareOrDownload(new Blob([JSON.stringify(D.fileOf(state, profile), null, 1)], { type: 'application/json' }), D.fileName(profile));
    if (how === 'saved') markSaved(profile.id); // A412 (V6)
    setMsg(how === 'saved' ? 'Datei gesichert ✓' : '');
    window.setTimeout(() => setMsg(''), 2000);
  };
  return (
    <Sheet title="Menü" sub={profile.name} onClose={props.onClose} head={isGuest()
      ? <button type="button" className="btn gs-head" title="Erst senden, dann ist hier nichts mehr" onClick={() => { props.onClose(); void leaveGuest(); }}><Icon name="close" size={18} /> Abmelden</button>
      : <button type="button" className="btn gs-head" title="Am fremden Gerät: nur für eine Sitzung, danach bleibt dort nichts" {...at('guest')} onClick={() => props.go('guest')}><Icon name="lock" size={18} /> Als Gast</button>}>
      {/* A472 (F-284, Enrico 22.12. 17:07 „mach das ins Menü ganz oben rein“): Versionsnummer, dieselbe wie in E-Sources */}
      <p className="menu__ver">ES-zen, Version {APP_VERSION}</p>
      {/* A395 (Enrico 16:39): Synchronisieren und Werte aus Health ganz oben im Menü statt auf jeder Seite */}
      {!isGuest() && <div className="menu__top"><SyncBar pid={profile.id} onSetup={() => props.go('sync')} /><HealthBar onOpen={() => props.go('health')} /></div>}
      <h3>Profil</h3>
      <button type="button" className="btn btn--wide" {...at('arzt')} onClick={() => props.go('arzt')}><Icon name="catHeart" size={18} /> <span>Ärztliche Empfehlungen<small className="soft">Alle Werte deiner Praxis auf einmal eintragen</small></span></button>
      <button type="button" className="btn btn--wide" {...at('profile')} onClick={() => props.go('profile')}><Icon name="profile" size={18} /> Profil und Grunddaten</button>
      {state.profiles.length > 1 && !isGuest() && (
        <fieldset className="chips"><legend>Profil wechseln</legend>
          {state.profiles.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={p.id === profile.id} onClick={() => update((s) => ({ ...s, active: p.id }))}><Avatar p={p} size={24} />{p.name}</button>)}
        </fieldset>
      )}
      {!isGuest() && <button type="button" className="btn btn--wide" {...at('new')} onClick={() => props.go('new')}><Icon name="plus" size={18} /> Neues Profil für eine andere Person</button>}
      <button type="button" className="btn btn--wide" {...at('pin')} onClick={() => props.go('pin')}><Icon name="lock" size={18} /> <span>PIN für Workbooks<small className="soft">{hasPin(profile) ? 'Eingeschaltet' : 'Aus – auf Wunsch eigene PIN nur für Workbooks'}</small></span></button>
      <h3>Einträge und Kacheln</h3>
      {/* A419 (Doc A418 N3): Rechner ohne Eintrag */}
      <button type="button" className="btn btn--wide" {...at('calc')} onClick={() => props.go('calc')}><Icon name="catFood" size={18} /> <span>Nährwerte berechnen<small className="soft">Zutaten in Gramm, Tabelle wie auf der Packung – ohne etwas einzutragen</small></span></button>
      <button type="button" className="btn btn--wide" {...at('order')} onClick={() => props.go('order')}><Icon name="menu" size={18} /> Kacheln ordnen und entfernen</button>
      <button type="button" className="btn btn--wide" {...at('tidy')} onClick={() => props.go('tidy')}><Icon name="check" size={18} /> <span>Frühere Einträge anpassen<small className="soft">Namen und Angaben von früher auf den Stand deiner heutigen Kacheln bringen</small></span></button>
      {/* A382 (KT2): dasselbe Fenster wie unter „Neue Kachel“ – Link einfügen, QR-Code scannen, Bild wählen */}
      <button type="button" className="btn btn--wide" {...at('getshare')} onClick={() => props.go('getshare')}><Icon name="import" size={18} /> <span>{GET_TITLE}<small className="soft">{GET_SUB}</small></span></button>
      {/* A383 (D1): Freunde mit Briefkasten */}
      {!isGuest() && <button type="button" className="btn btn--wide" {...at('friends')} onClick={() => props.go('friends')}><Icon name="catPeople" size={18} /> <span>{FRIENDS_TITLE}<small className="soft">{waitText(M.waiting(profile.id)) || FRIENDS_SUB}</small></span></button>}
      <button type="button" className="btn btn--wide" {...at('shares')} onClick={() => props.go('shares')}><Icon name="share" size={18} /> <span>Mehrere Kacheln teilen<small className="soft">Eigene Produkte, Gerichte, Mischungen – als Datei</small></span></button>
      {state.trash?.profile === profile.id && <button type="button" className="btn btn--wide" data-fb="Zuletzt gelöschtes zurückholen" onClick={() => update(D.undoDrop)}><Icon name="undo" size={18} /> „{state.trash.entry.name}“ zurückholen (zuletzt gelöscht)</button>}
      {state.bin?.profile === profile.id && <button type="button" className="btn btn--wide" data-fb="Aus den Workbooks zurückholen" onClick={() => update(D.undoBin)}><Icon name="undo" size={18} /> {state.bin.name} zurückholen (zuletzt gelöscht)</button>}
      <h3>Abgleich</h3>
      <button type="button" className="btn btn--wide" {...at('sync')} onClick={() => props.go('sync')}><Icon name="sync" size={18} /> <span>Auf allen meinen Geräten<small className="soft">{sync.status === 'off' ? 'Noch nicht eingerichtet' : sync.status === 'error' ? 'Braucht deinen Blick' : sync.at ? `Zuletzt abgeglichen ${when(sync.at)}` : 'Wird abgeglichen …'}</small></span></button>
      {canFolder() && !isGuest() && <button type="button" className="btn btn--wide" {...at('folder')} onClick={() => props.go('folder')}><Icon name="inbox" size={18} /> <span>Mit einem Ordner auf diesem Rechner<small className="soft">{folder.status === 'off' ? 'Dateien von selbst holen und sichern' : folder.status === 'ask' ? 'Braucht dein Ja' : `„${folder.name}“ ist verbunden`}</small></span></button>}
      <h3>Sichern</h3>
      <p className="hint hint--left">{sync.status === 'off' ? 'Deine Einträge liegen nur in diesem Browser auf diesem Gerät. Auf iPhone und iPad haben Safari und das Symbol auf dem Home-Bildschirm getrennte Speicher. Löschst du die Browserdaten, sind die Einträge weg – sichere deshalb ab und zu eine Datei oder richte den Abgleich ein. ' + REINSTALL_OFF : 'Zusätzlich zum Abgleich kannst du alles als Datei sichern.'} Die Datei enthält alles, auch Workbooks, Notizen und Gewohnheiten, und ist nicht verschlüsselt. Berichte als PDF und Tabellen für Excel stehen unter „Überblick“.</p>
      <button type="button" className="btn btn--wide" onClick={() => void save()}><Icon name="export" size={18} /> {msg || 'Als Datei sichern'}</button>
      <p className="sr" role="status">{msg}</p>
      <LoadFile state={state} />
      <h3>Darstellung</h3>
      <ModeDial small label="Darstellung" options={[{ id: 'auto', name: 'Wie das Gerät' }, { id: 'light', name: 'Hell' }, { id: 'dark', name: 'Dunkel' }]} value={state.look} onChange={(look) => update((s) => ({ ...s, look }))} />
      <h3>Hilfe</h3>
      <button type="button" className="btn btn--wide" {...at('help')} onClick={() => props.go('help')}><Icon name="catHeart" size={18} /> Wenn es zu viel wird</button>
      <button type="button" className="btn btn--wide" {...at('good')} onClick={() => props.go('good')}><Icon name="rename" size={18} /> <span>Was mir guttut<small className="soft">Sammeln, was dir selbst guttut – mit Stichworten und Erfahrungen</small></span></button>
      <button type="button" className="btn btn--wide" onClick={() => { props.onClose(); requestAnimationFrame(() => askGuide()); }}><Icon name="help" size={18} /> <span>Hilfe zu ES-zen<small className="soft">Rundgang, Erklären durch Antippen, alle Themen</small></span></button>
      <button type="button" className="btn btn--wide" {...at('privacy')} onClick={() => props.go('privacy')}><Icon name="lock" size={18} /> Datenschutz</button>
    </Sheet>
  );
}
