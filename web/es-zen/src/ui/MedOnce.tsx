/**
 * A400 (F-282, Doc A399 MB1–MB3, MB7): Seite „Medikamente“ im Rad „Was möchtest du eintragen?“ – Kacheln für die Mittel aus dem Plan
 * und „Etwas genommen“ für alles ohne Plan, mit „Zuletzt genommen“ (✕, Rückgängig 2 s am Ort). Noch hinter `MEDS_PAGE` (MB10).
 * ES-zen erklärt oder bewertet nie, wofür ein Mittel ist; kein Vorwurf. Rot nur als Farbe der Art auf Kachel, Punkt und „Farbe = Art:“ (A407, `RED_GROUPS`). Die Warnung beim Mischen liest beide Stellen.
 */
import { countDays, firstDay } from '../model/strip';
import { HowOften, stripKey } from './Strip';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { WirkList } from './MedWirk';
import * as D from '../model/data';
import * as R from '../model/habitRate';
import type { GroupId } from '../model/habits';
import * as M from '../model/meds';
import { ASK_THERE, FUER_SRC, type FuerSrc } from '../model/medLabel';
import * as T from '../model/tips';
import { update } from '../model/store';
import { Clock } from './EntrySheet';
import { GrowText } from './GrowText';
import * as H from '../model/habits';
import { MixNote, Src, useMixUses, useUses } from './Habits';
import { MedsPart, useNote } from './Meds';
import { APPLY, ApplyChanges } from './Apply';
import { useRenamed } from './Renamed';
import { Sheet } from './Sheet';
import { MedAbout } from './MedAbout';
import { SameAsk, SamePart } from './MedSame';
import { askSame, doseShow, lastKey, lastsOf } from '../model/medSame';
import * as O from '../model/often';
import { PinMark, pinSay } from './Often';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
/** Was ein Antippen vorausfüllt: aus dem Plan, aus „Zuletzt genommen“ oder leer */
/** A411: Hinweis der gewählten Art (z. B. „mit Codein … unter Opioide“) – stand seit dem Umzug (MB6) nur noch bei den Gewohnheiten */
export const artHint = (group?: string | null): string => (group ? H.GROUPS.find((g) => g.id === group)?.hint ?? '' : '');
function ArtHint(props: { group?: string | null }) { const t = artHint(props.group); return t ? <p className="hint hint--left art__hint" data-fb="Hinweis zur Art">{t}</p> : null; }
export type OnceSeed = Partial<Pick<M.Once, 'group' | 'name' | 'str' | 'dose' | 'rx'>> & { /** A409 (K5): Hersteller der eigenen Kachel */ herst?: string; /** A401: von einer eigenen Kachel (MB9) */ tile?: string; /** A406: eigene Kachel (auch noch nicht umgezogen) – Art, Name, Stärke übernehmen */ kachel?: string; /** A406: Mittel aus dem Plan – Art übernehmen */ plan?: string };

/** Inhalt der Seite: ohne Einwilligung nur die Einwilligung (MB5), sonst Kacheln aus dem Plan und „Etwas genommen“ */
export function MedTiles(props: { state: D.State; profile: D.Profile; day: string; today: string; onOnce: (seed: OnceSeed) => void; onPlan: () => void; onPrivacy: () => void; onHelp: () => void; onTests: () => void }) {
  const p = props.profile; const [said, say] = useNote();
  // A432: nach dem Ja Fokus auf „Etwas genommen“ und „Eingerichtet“ hier am Ort (2 s) – vorher fiel der Fokus auf `body`
  if (!M.medsOk(p)) return <MedsPart profile={p} today={props.today} onPrivacy={props.onPrivacy} focusTo='.adds[aria-label="Medikamente"] [data-fb="Etwas genommen"]' onAgreed={() => say('Eingerichtet')} />;
  const plan = M.medsOf(p).filter((m) => M.activeOn(m, props.today)); const own: M.OnceTile[] = [...M.tilesOfMeds(p), ...M.movableOf(p, H.isPresetTile).tiles.map((x) => { const sp = H.fromOwnTile(x as never); return { id: x.id, group: x.group as M.MedGroup, name: sp.name || x.name, ...(sp.str ? { str: sp.str } : {}), created: 0 }; })]; // noch nicht umgezogene eigene Kacheln stehen auch hier (MB9); A407: Stärke aus dem alten Namen getrennt, damit „Für die Kachel übernehmen“ Name und Stärke einzeln ändert
  const colors = M.tileColors(p);
  // A423 (Enrico 20.12. 17:27 „Die Medikamente sollen sich nach Häufigkeit der Anwendung sortieren“): Plan-Mittel und eigene Kacheln je für sich nach `byUse` (letzte 30 Tage, dann alle, dann zuletzt)
  const seen = new Map<string, number>(); for (const x of [...plan, ...own]) { const k = x.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de'); seen.set(k, (seen.get(k) ?? 0) + 1); }
  const twins = new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
  const planS = M.byUse(p, plan.map((m) => ({ ...m, group: m.group ?? 'med', ...(m.strength ? { str: m.strength } : {}) })), props.today, twins); const ownS = M.byUse(p, own, props.today, twins);
  return (
    <>
      <MoveOffer profile={p} today={props.today} />
      <SameAsk profile={p} />
      {plan.length > 0 && <div className="tiles" role="group" aria-label="Mittel aus deinem Plan">
        {planS.map((m) => <MedTile key={m.id} profile={p} colors={colors} x={{ id: m.id, group: m.group ?? 'med', name: m.name, ...(m.strength ? { str: m.strength } : {}), ...(m.fuer ? { fuer: m.fuer } : {}) }} fb="Mittel aus dem Plan" pin={`p:${m.id}`} onClick={() => props.onOnce({ group: m.group ?? 'med', name: m.name, ...(m.strength ? { str: m.strength } : {}), ...(m.dose ? { dose: m.dose } : {}), rx: true, plan: m.id })} />)}
      </div>}
      {own.length > 0 && <div className="tiles" role="group" aria-label="Deine Kacheln" data-fb="Eigene Kacheln Medikamente">
        {ownS.map((x) => <MedTile key={x.id} profile={p} colors={colors} x={x} pin={`m:${x.id}`} onClick={() => props.onOnce({ group: x.group, name: x.name, ...(x.str ? { str: x.str } : {}), ...(x.dose ? { dose: x.dose } : {}), ...(x.rx ? { rx: true } : {}), ...((x as M.OnceTile).herst ? { herst: (x as M.OnceTile).herst } : {}), ...(x.created ? { tile: x.id } : {}), kachel: x.id })} />)}
      </div>}
      <ColorKey groups={[...plan.map((m) => m.group ?? 'med'), ...own.map((x) => x.group)]} />
      <div className="adds" role="group" aria-label="Medikamente">
        <button type="button" className="add" data-fb="Etwas genommen" onClick={() => props.onOnce({})}><Icon name="plus" size={22} /><span><b>Etwas genommen</b><small>Ein Mittel ohne Plan, auch einmalig – mit „Zuletzt genommen“</small></span></button>
        <button type="button" className="add" data-fb="Medikamenten-Plan" onClick={props.onPlan}><Icon name="list" size={22} /><span><b>Medikamenten-Plan</b><small>Mittel mit Uhrzeiten oder bei Bedarf, Praxen, Verlauf</small></span></button>
      </div>
      {said && <p className="took" role="status"><Icon name="check" size={18} /> {said}</p>}
      <MedOwnTile profile={p} />
      <SamePart profile={p} />
      {/* A402 (Enrico 19.12. 19:15): „So oft genommen“ nicht mehr hier – nur im Überblick, dort abschaltbar */}
    </>
  );
}

/**
 * A402 (Enrico 19.12. 19:16): „Eigene Kachel anlegen“ im Bereich Medikamente – Art, Name, Stärke; schon Eingetragenes zum Antippen
 * (nie zweimal tippen); eigene Kacheln mit ✕ entfernen, Rückgängig 2 s am Ort. Die Einträge bleiben immer.
 */
/** A403: Auf Kacheln bricht die Stärke nicht um („7,5 mg“ bleibt zusammen) */
const tileTitle = (x: { name: string; str?: string }): string => M.onceTitle({ name: x.name, ...(x.str ? { str: x.str.replace(/ /g, '\u00a0') } : {}) });
const groupName = (g: string): string => M.MED_GROUPS.find((x) => x.id === g)?.name ?? '';
const srcLong = (f: NonNullable<M.MedInfo['fuer']>): string => FUER_SRC.find((y) => y.id === f.src)?.long ?? '';

/**
 * A404 (Enrico 19.12. 20:04): Kachel eines Mittels – ohne die Art („Homöopathisch“ stand im Weg und klebte am Namen), dafür mit der
 * Akzentfarbe ihrer Art (`tileColors`, A405) und „Wofür“ nur aus deinen Angaben mit Quelle (`fuerOf`). Die Art steht weiter im Vorlesetext.
 */
function MedTile(props: { profile: D.Profile; colors: Map<string, string>; x: { id: string; group: string; name: string; str?: string; fuer?: M.MedInfo['fuer'] }; fb?: string; /** A425 (O8) */ pin?: string; onClick: () => void }) {
  // A449 (Enrico 21.12. „Nur ein Streifen links“): Farbe der Art nur als Balken wie in Bericht und Überblick, ohne Rahmen und ohne rote Fläche (A410–A422)
  // A409 (Enrico 20.12. 07:58 „Diese Angaben sollen nicht auf der Kachel zu sehen sein. Immer erst wenn man die Kachel öffnet“): nur Name und Stärke
  const { x } = props; const c = props.colors.get(x.id) ?? M.groupColor(x.group);
  const pinned = !!props.pin && O.isPinned(props.profile, props.pin); const label = `${M.onceTitle(x)}, ${groupName(x.group)}${pinSay(pinned)}`;
  /** A421: gibt es den Namen zweimal (z. B. Ibuprofen 400 und 600), bleibt die Stärke stehen, sonst wären die Kacheln nicht zu unterscheiden */
  const key = x.name.trim().toLocaleLowerCase('de'); const twin = !!x.str && [...M.tilesOfMeds(props.profile), ...M.medsOf(props.profile)].filter((y) => y.name.trim().toLocaleLowerCase('de') === key).length > 1;
  return (
    <button type="button" className="tile tile--med" style={c ? ({ '--med': c } as React.CSSProperties) : undefined} aria-label={label} data-fb={props.fb ?? 'Eigene Kachel Medikament'} onClick={props.onClick}>
      {/* A421 (Enrico 16:57 „Schreib mal die Wirkstoffmengen nicht mit auf die Kacheln“): nur der Name; die Stärke steht im Vorlesetext und im geöffneten Fenster */}
      <span className="tile__name">{twin ? tileTitle(x) : x.name}</span><PinMark on={pinned} />
    </button>
  );
}

/** A405 (Enrico 19.12. 20:28 „eine Farbe je Art“, Art nicht auf der Kachel): kleine Erklärung der Farben, nur für Arten mit Kachel */
function ColorKey(props: { groups: string[] }) {
  const ids = M.MED_GROUPS.filter((g) => props.groups.includes(g.id));
  if (!ids.length) return null;
  return <p className="medkey" data-fb="Farben der Arten"><span className="soft">Farbe = Art:</span>{ids.map((g) => <span key={g.id} className="medkey__item"><span className="order__dot" style={{ background: M.groupColor(g.id) }} aria-hidden="true" />{g.name}</span>)}</p>;
}

/** A404: „Wofür“ eintragen – wörtlich von Packung, Beipackzettel oder Praxis, mit Quelle; ES-zen erklärt nichts selbst */
function FuerField(props: { id: string; text: string; src: FuerSrc | ''; onText: (t: string) => void; onSrc: (s: FuerSrc) => void }) {
  return (
    <>
      <label className="field" htmlFor={props.id}>Indikation (freiwillig, mehrere mit Komma)<textarea id={props.id} rows={2} maxLength={600} value={props.text} placeholder="so, wie es auf Packung, Beipackzettel oder bei der Praxis steht" onChange={(e) => props.onText(e.target.value)} /></label>
      <p className="soft">{ASK_THERE}</p>
      {props.text.trim() && <fieldset className="chips"><legend>Woher steht das?</legend>{FUER_SRC.map((y) => <button key={y.id} type="button" className="chip" aria-pressed={(props.src || 'selbst') === y.id} onClick={() => props.onSrc(y.id)}>{y.name}</button>)}</fieldset>}
    </>
  );
}

/**
 * A404: „Wofür“ an einer vorhandenen Kachel nachtragen oder ändern – direkt in der Liste „Deine Kacheln“.
 * A406 (Enrico 20.12. 06:13 „Es fehlt ein Button, für Einstellungen übernehmen“): auch Art, Name und Stärke; alles mit „Übernehmen“.
 */
function TileFuer(props: { profile: D.Profile; x: M.OnceTile; /** A449 */ onRenamed: (old: { name: string; group: string; str?: string }) => void; onDone: (said: string) => void }) {
  const { x } = props; const f = M.fuerOf(props.profile, x); const [text, setText] = useState(f?.text ?? ''); const [src, setSrc] = useState<FuerSrc | ''>(f?.src ?? '');
  const [group, setGroup] = useState<M.MedGroup>(x.group); const [name, setName] = useState(x.name); const [str, setStr] = useState(x.str ?? ''); const [err, setErr] = useState('');
  // A421: Stärke nur noch bei den Wirkstoffen; eine nicht lesbare alte Angabe bleibt als Feld
  const [w0] = useState(() => M.mergeStr(M.wirksOf(x), x.str)); const [wirks, setWirks] = useState<M.Wirk[]>(w0); const [loose, setLoose] = useState(!!x.str?.trim() && !M.strOfWirks(w0)); const strNow = M.strOfWirks(M.cleanWirks(wirks)) || (loose ? str.trim() : ''); const wirkMoved = M.wirkText(M.cleanWirks(wirks) ?? []) !== M.wirkText(M.wirksOf(x));
  // A409: derselbe Knopf „Änderungen übernehmen“ wie überall – rot umrandet, sobald Art, Name, Stärke oder „Wofür“ abweichen
  const differs = group !== x.group || name.trim() !== x.name || strNow !== (x.str ?? '') || wirkMoved || text.trim() !== (f?.text ?? '') || (!!text.trim() && (src || 'selbst') !== (f?.src ?? 'selbst'));
  const save = () => {
    if (!name.trim()) { setErr('Bitte einen Namen eintragen.'); document.getElementById(`tname-${x.id}`)?.focus(); return; }
    const art = group !== x.group || name.trim() !== x.name || strNow !== (x.str ?? '') || wirkMoved; let twin = false; let miss = false;
    edit(props.profile.id, (y) => { const r = art ? M.editOnceTile(y, x.id, { group, name, str: strNow, wirks: M.cleanWirks(wirks) ?? [] }) : y; if (r === 'twin') { twin = true; return y; } if (art && r === y) { miss = true; return y; } return M.setTileFuer(askSame(r, x, { name, group, str: strNow }), x.id, text.trim() ? { text, src: src || 'selbst' } : undefined); });
    if (twin) { setErr(`${M.onceTitle({ name: name.trim(), str: strNow })} gibt es schon als Kachel.`); return; }
    if (miss) { setErr('Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.'); return; } // A407: nie „geändert ✓“ ohne Änderung
    if (name.trim() !== x.name) props.onRenamed({ name: x.name, group: x.group, ...(x.str ? { str: x.str } : {}) });
    props.onDone(art ? 'Kachel geändert ✓' : text.trim() ? 'Indikation gespeichert ✓' : f ? 'Indikation entfernt' : 'Nichts geändert');
  };
  return (
    <div className="tilefuer" role="group" aria-label={`Kachel ${M.onceTitle(x)} ändern`}>
      <label className="field">Was für ein Mittel?<select value={group} onChange={(e) => setGroup(e.target.value as M.MedGroup)}>{M.MED_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label><ArtHint group={group} />
      <label className="field" htmlFor={`tname-${x.id}`}>Name<input id={`tname-${x.id}`} value={name} autoComplete="off" onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
      {loose && <label className="field">Stärke (bisher, bitte bei den Wirkstoffen eintragen)<input value={str} autoComplete="off" onChange={(e) => { setStr(e.target.value); setErr(''); }} /></label>}
      <WirkList potenz={group === 'homoe'} value={wirks} onChange={(l) => { setWirks(l); setErr(''); if (M.strOfWirks(M.cleanWirks(l))) setLoose(false); }} />
      <FuerField id={`fuer-${x.id}`} text={text} src={src} onText={setText} onSrc={setSrc} />
      {err && <p className="err" role="alert">{err}</p>}
      <button type="button" className={`btn tileapply__go${differs ? ' is-changed' : ''}`} aria-disabled={!differs} onClick={() => (differs ? save() : setErr('Nichts geändert.'))}><Icon name="check" size={16} /> {APPLY}</button>
    </div>
  );
}

function MedOwnTile(props: { profile: D.Profile }) {
  const p = props.profile; const [group, setGroup] = useState<M.MedGroup>('med'); const [name, setName] = useState(''); const [str, setStr] = useState(''); /* A421 (Enrico 16:37 „Ich will ein Schmerzmittel anlegen. Kann da aber die Stärke und den Wirkstoff nicht eingeben“): Wirkstoffe mit Stärke beim Anlegen */ const [wirks, setWirks] = useState<M.Wirk[]>([]); const strNow = M.strOfWirks(M.cleanWirks(wirks)) || str.trim(); const [said, setSaid] = useState(''); const [fuer, setFuer] = useState(''); const [fuerSrc, setFuerSrc] = useState<FuerSrc | ''>(''); const [open, setOpen] = useState('');
  const [gone, setGone] = useState<M.OnceTile | null>(null); const [at, setAt] = useState<{ id: string; text: string } | null>(null); const t = useRef(0); const t2 = useRef(0); useEffect(() => () => window.clearTimeout(t2.current), []); useEffect(() => () => window.clearTimeout(t.current), []);
  const own = M.tilesOfMeds(p); const colors = M.tileColors(p); const ren = useRenamed(p.id, '.owntile [data-pen]');
  /** A403: gibt es diese Kachel (Art, Name mit Stärke) schon? Dann nicht still nichts tun, sondern es sagen */
  const twin = !!name.trim() && own.some((x) => x.group === group && M.onceTitle(x).toLocaleLowerCase('de') === M.onceTitle({ name: name.trim(), str: strNow }).toLocaleLowerCase('de'));
  const flash = (x: string) => { setSaid(x); window.clearTimeout(t.current); t.current = window.setTimeout(() => { setSaid(''); setGone(null); }, 2000); };
  const add = () => {
    if (!name.trim()) { document.querySelector<HTMLElement>('.medtile input')?.focus(); return; }
    if (twin) { setGone(null); flash(`${M.onceTitle({ name: name.trim(), str: strNow })} gibt es schon als Kachel`); return; }
    edit(p.id, (y) => M.addOnceTile(y, { id: D.newId(), group, name, ...(strNow ? { str: strNow } : {}), ...(M.cleanWirks(wirks) ? { wirks: M.cleanWirks(wirks) } : {}), ...(fuer.trim() ? { fuer: { text: fuer, src: fuerSrc || 'selbst' } } : {}), created: Date.now() }));
    setName(''); setStr(''); setWirks([]); setFuer(''); setFuerSrc(''); setGone(null); flash('Kachel angelegt ✓');
  };
  const drop = (x: M.OnceTile) => { edit(p.id, (y) => M.dropOnceTile(y, x.id)); setGone(x); flash(`${M.onceTitle(x)} entfernt`); };
  const undo = () => { if (gone) edit(p.id, (y) => M.addOnceTile(y, { ...gone, id: D.newId(), created: Date.now() })); setGone(null); setSaid(''); };
  return (
    <details className="more owntile medtile" data-fb="Eigene Kachel Medikamente">{/* A421 (Enrico 16:39 „überhaupt nicht auffällig genug. Das muss ich immer suchen“): groß wie „Neue Kachel“ bei Essen */}<summary className="add owntile__open"><Icon name="plus" size={22} /><span><b>Eigene Kachel anlegen</b><small>Mittel mit Name, Wirkstoff und Stärke – steht danach oben zum Antippen</small></span></summary>
      <label className="field">Was für ein Mittel?<select value={group} onChange={(e) => setGroup(e.target.value as M.MedGroup)}>{M.MED_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label><ArtHint group={group} />
      {/* A422 (Enrico 20.12. 17:12 „diese Schon eingetragen braucht keiner. Mach die da weg“): keine Liste beim Anlegen */}
      <label className="field">Name<input value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
      {!!str.trim() && !M.strOfWirks(M.cleanWirks(wirks)) && <label className="field">Stärke (bisher, bitte bei den Wirkstoffen eintragen)<input value={str} autoComplete="off" onChange={(e) => setStr(e.target.value)} /></label>}
      <WirkList potenz={group === 'homoe'} value={wirks} onChange={setWirks} />
      <FuerField id="fuer-neu" text={fuer} src={fuerSrc} onText={setFuer} onSrc={setFuerSrc} />
      <button type="button" className="btn btn--go owntile__add" aria-disabled={!name.trim() || twin} onClick={add}><Icon name="plus" size={16} /> Kachel anlegen</button>{/* A421 (Enrico 17:03 „Da muss Kachel Anlegen hin. und das sollte dann auch farblich hervorgehoben werden“) */} <span role="status">{said}{gone && <> <button type="button" className="link" onClick={undo}>Rückgängig</button></>}</span>
      {own.length > 0 && <><h4>Deine Kacheln</h4><ul className="order" data-fb="Eigene Kacheln Medikamente">{own.map((x) => { const f = M.fuerOf(p, x); const c = colors.get(x.id) ?? M.groupColor(x.group); return <li key={x.id} className="order__med">
        <span className="order__dot" style={c ? { background: c } : undefined} aria-hidden="true" />
        <span>{M.onceTitle(x)}<small className="tile__sub">{groupName(x.group)}</small>{f ? <small className="tile__sub">Indikation ({srcLong(f)}): {f.text}</small> : <small className="tile__sub soft">Indikation: noch nichts eingetragen</small>}</span>
        <button type="button" className="round" data-pen={x.id} aria-expanded={open === x.id} aria-label={`Kachel ${M.onceTitle(x)} ändern: Art, Name, Stärke, Indikation`} title="Kachel ändern: Art, Name, Stärke, Indikation" onClick={() => setOpen(open === x.id ? '' : x.id)}><Icon name="pen" size={18} /></button>
        <button type="button" className="round" aria-label={`Kachel ${M.onceTitle(x)} entfernen`} title="Kachel entfernen, die Einträge bleiben" onClick={() => drop(x)}><Icon name="trash" size={18} /></button>
        {open === x.id && <TileFuer profile={p} x={x} onRenamed={(old) => ren.ask('med', x.id, old)} onDone={(said) => { setOpen(''); setAt({ id: x.id, text: said }); window.clearTimeout(t2.current); t2.current = window.setTimeout(() => setAt(null), 2000); window.setTimeout(() => document.querySelector<HTMLElement>(`[data-pen="${x.id}"]`)?.focus(), 0); }} />}
        <span role="status" className="order__said">{at?.id === x.id ? at.text : ''}</span>
        {ren.id === x.id && open !== x.id && ren.el}
      </li>; })}</ul></>}
    </details>
  );
}

/**
 * A401 (Doc A399 MB4): Schlaf- und Beruhigungsmittel, Opioide, kombinierte Schmerzmittel (`RISKY`) – und wie bisher Schmerzmittel und
 * Nasenspray – bekommen hier dieselbe ruhige Einordnung wie früher bei den Gewohnheiten: Tage, an denen genommen, Hinweis nach amtlichen
 * Quellen, Fragebogen-Angebot. Nie Rot, nie Vorwurf; Verordnetes wird nicht eingeordnet (`rateOf`). Liest beide Stellen (`medUses`).
 */
export function MedRates(props: { state: D.State; profile: D.Profile; days: string[]; today: string; onHelp: () => void; onTests: () => void }) {
  const { profile: p, days } = props; const day = days.at(-1)!; const first = firstDay(p); const all = useUses(props.state, p);
  const l = useMemo(() => all.filter((x) => H.groupOf(x.group).med), [all]);
  const groups = R.groupsIn(l, day, R.MED_RATED, days.length); if (!groups.length || !T.tipOn(p, 'medrates')) return null;
  const rates = groups.map((g) => [g, R.rateOf(p, l, g, day)] as const);
  return (
    <section className="card c-habits medrates" aria-label="Einordnung Medikamente" data-fb="Einordnung Medikamente">
      <h3>So oft genommen</h3>
      <p className="hint hint--left">{`Stand ${D.dayAt(day, props.today)}`}. Nur was du eingetragen hast.{stripKey(countDays(days, first).length)}</p>
      {rates.map(([g, r]) => (
        <div key={g} className="habit">
          <HowOften name={H.groupOf(g).name} uses={l} group={g} days={days} first={first} />
          {r && <p>{r.word && <b>{r.word}: </b>}{r.text}</p>}
          {r?.source && <p className="hint hint--left">Quelle: <Src s={r.source} /></p>}
        </div>
      ))}
      {!p.habitSet?.plain && <p className="hint hint--left">Das ersetzt keine Ärztin und keinen Arzt. Ob jemand abhängig ist, lässt sich nur dort feststellen.</p>}
      <div className="habit__go">{H.agreed(p) && <button type="button" className="btn" onClick={props.onTests}><Icon name="doc" size={16} /> Fragebögen</button>}<button type="button" className="btn" onClick={props.onHelp}><Icon name="help" size={16} /> Hilfe und Beratung</button><button type="button" className="btn" data-fb="So oft genommen ausblenden" onClick={() => edit(p.id, (y) => T.switchTip(y, 'medrates', false))}><Icon name="hide" size={16} /> Ausblenden</button></div>
      <p className="hint hint--left">Wieder einschalten: unten im Überblick „Hinweise einstellen“.</p>
    </section>
  );
}

/** A408: Was umzieht, richtig gezählt – auch wenn es nur Kacheln sind (vorher „0 Einträge … und 1 Kachel“ bzw. „1 Eintrag steht“) */
export const movedText = (h: number, t: number): string => [h ? (h === 1 ? '1 Eintrag' : `${h} Einträge`) : '', t ? (t === 1 ? '1 Kachel' : `${t} Kacheln`) : ''].filter(Boolean).join(' und ');
export const movedDone = (h: number, t: number): string => `${movedText(h, t)} ${h + t === 1 ? 'steht' : 'stehen'}`;
/**
 * A401 (Doc A399 MB6/MB9): Nach dem Ja einmal „Deine X Einträge zu Medikamenten aus ‚Gewohnheiten‘ übernehmen?“ mit Vorschau –
 * erst nach Antippen umziehen. „Nicht jetzt“ lässt alles, wo es ist; danach bleibt nur ein leiser Knopf, solange etwas umziehen könnte.
 */
export function MoveOffer(props: { profile: D.Profile; today: string }) {
  const p = props.profile; const [open, setOpen] = useState(false); const [done, setDone] = useState('');
  const { habits, tiles } = M.movableOf(p, H.isPresetTile); const n = habits.length + tiles.length;
  if (done) return <p className="took" role="status">{done} jetzt unter „Medikamente“.</p>;
  if (!n) return null;
  if (p.meds?.asked && !open) return <button type="button" className="link link--wide" data-fb="Aus Gewohnheiten übernehmen" onClick={() => setOpen(true)}>{movedText(habits.length, tiles.length)} zu Medikamenten aus „Gewohnheiten“ übernehmen …</button>;
  const w = [habits.length ? (habits.length === 1 ? 'deinen Eintrag' : `deine ${habits.length} Einträge`) : '', tiles.length ? (tiles.length === 1 ? 'deine Kachel' : `deine ${tiles.length} Kacheln`) : ''].filter(Boolean).join(' und ');
  const what = w.charAt(0).toUpperCase() + w.slice(1); // A408: nur Kacheln → „Deine Kachel …“, nie klein am Satzanfang
  const take = () => { const said = movedDone(habits.length, tiles.length); edit(p.id, (y) => M.moveFromHabits(y, H.isPresetTile)); setDone(said); };
  return (
    <section className="consent moveoffer" aria-label="Aus Gewohnheiten übernehmen" data-fb="Aus Gewohnheiten übernehmen">
      <h3>{what} zu Medikamenten aus „Gewohnheiten“ übernehmen?</h3>
      <p>Medikamente haben jetzt diesen eigenen Bereich. Übernommen wird alles mit Tag, Uhrzeit, Name, Stärke und Menge. Unter „Gewohnheiten“ steht es danach nicht mehr.</p>
      <ul className="plain moveoffer__list">
        {habits.slice(0, 8).map((h) => { const o = M.onceFromHabit(h); return <li key={h.id}>{D.dayName(h.day, props.today, false)}{h.time ? `, ${h.time}` : ''}: <b>{M.onceTitle(o) || M.MED_GROUPS.find((g) => g.id === h.group)?.name}</b>{o.dose ? `, ${o.dose}` : ''}{o.rx ? ', ärztlich verordnet' : ''}</li>; })}
        {habits.length > 8 && <li>und {habits.length - 8} weitere</li>}
        {tiles.map((x) => <li key={x.id}>Kachel <b>{x.name}</b></li>)}
      </ul>
      <button type="button" className="go" onClick={take}>Übernehmen</button>
      <div className="consent__more"><button type="button" className="btn" onClick={() => { setOpen(false); if (!p.meds?.asked) edit(p.id, M.askedMove); }}>Nicht jetzt</button></div>
      <p className="hint hint--left">Ohne „Übernehmen“ bleibt alles, wo es ist. Die Warnung beim Mischen liest beide Stellen.</p>
    </section>
  );
}

/** Zeile in der Tagesansicht */
export function OnceRow(props: { once: M.Once; fresh: boolean; onOpen: () => void }) {
  const { once: x } = props; const art = M.MED_GROUPS.find((g) => g.id === x.group)?.name ?? 'Medikament';
  const small = ['Medikamente', art, x.dose, x.rx && 'ärztlich verordnet'].filter(Boolean).join(' · ');
  return <li className={props.fresh ? 'row is-fresh' : 'row'} id={`e-${x.id}`}><button type="button" data-fb="Medikament in der Tagesansicht" onClick={props.onOpen} aria-label={`${M.timeText(x) || 'ohne Uhrzeit'}, ${M.onceTitle(x) || art}, ${small} – ändern`}><span className="row__time">{x.time || '–'}{x.till && <><br />–{x.till}</>}</span><span className="row__what"><b>{M.onceTitle(x) || art}</b><small>{small}</small>{x.note && <small className="row__note">{x.note}</small>}</span></button></li>;
}

export function OnceSheet(props: { state: D.State; profile: D.Profile; once?: M.Once; seed?: OnceSeed; day: string; today: string; onClose: () => void; onSaved: (id: string) => void; onDeleted: (x: M.Once) => void }) {
  const { profile: p, once: x } = props; const s0 = x ?? props.seed ?? {}; const day = x?.day ?? props.day;
  const [group, setGroup] = useState<M.MedGroup | ''>(s0.group ?? '');
  const [name, setName] = useState(s0.name ?? ''); const [str, setStr] = useState(s0.str ?? ''); const [dose, setDose] = useState(s0.dose ?? ''); const [rx, setRx] = useState(!!s0.rx);
  const [time, setTime] = useState(x?.time || D.clock(new Date())); const [timed, setTimed] = useState(!!x?.time || (!x && day === props.today));
  const [note, setNote] = useState(x?.note ?? ''); const [done, setDone] = useState(false); const [miss, setMiss] = useState(false);
  /** A406: Stand der Kachel bzw. des Plans, an dem „übernehmen“ misst; danach der neue Stand */
  const seed = x ? undefined : props.seed; const herst0 = seed?.herst ?? (seed?.plan && !seed.kachel ? M.medOf(p, seed.plan)?.herst : undefined) ?? ''; /* A415: Plan-Mittel bringen ihren Hersteller mit */ const wirks0 = x?.wirks ?? (seed?.kachel ? (M.tilesOfMeds(p).find((y) => y.id === seed.kachel)?.wirks ?? []) : seed?.plan ? M.wirksOf(M.medOf(p, seed.plan) ?? {}) : []); /* A420 */ /* A421: alte Stärke liegt jetzt bei den Wirkstoffen */ const wirksS = M.mergeStr(x ? M.wirksOf(x) : wirks0, s0.str); const loose0 = !!s0.str?.trim() && !M.strOfWirks(wirksS); const [base, setBase] = useState({ group: seed?.group ?? '', name: seed?.name ?? '', str: seed ? (M.strOfWirks(M.cleanWirks(wirksS)) || seed.str || '') : '', dose: seed?.dose ?? '', rx: !!seed?.rx, herst: herst0, wirk: M.wirkText(wirksS) }); const [herst, setHerst] = useState(herst0); const [wirks, setWirks] = useState<M.Wirk[]>(wirksS); const wirkNow = M.wirkText(M.cleanWirks(wirks) ?? []); const [loose, setLoose] = useState(loose0); /** A421: Stärke = aus den Wirkstoffen; nur eine nicht lesbare alte Angabe bleibt als eigenes Feld */ const strNow = M.strOfWirks(M.cleanWirks(wirks)) || (loose ? str.trim() : ''); 
  const forTile = !!seed?.kachel; const forPlan = !forTile && !!seed?.plan;
  const seedFuer = forTile ? (() => { const t = M.tilesOfMeds(p).find((y) => y.id === seed!.kachel); return t ? M.fuerOf(p, t) : undefined; })() : forPlan ? M.medOf(p, seed!.plan!)?.fuer : undefined;
  // A408 (Enrico 20.12. 07:15): „Änderungen übernehmen“ für alle Angaben der Kachel – Art, Name, Stärke, Menge, bei eigenen Kacheln auch „ärztlich verordnet“
  const changed = !!group && (group !== base.group || name.trim() !== base.name || strNow !== base.str || dose.trim() !== base.dose || (forTile && rx !== base.rx) || ((forTile || forPlan) && (herst.trim() !== base.herst || wirkNow !== base.wirk)));
  const differs = (forTile || forPlan) && changed && !!name.trim();
  const planDose = forPlan && (strNow !== base.str || dose.trim() !== base.dose);
  const [artOpen, setArtOpen] = useState(!s0.group); // A408 (Enrico 07:16 „Der Bereich Was für ein Mittel, soll einklappbar sein“): zu, wenn die Art schon feststeht
  const ren = useRenamed(p.id, ':is([aria-label="Kachel ändern"], [aria-label="Mittel im Plan ändern"]) .tileapply__go'); const asks = () => { if (name.trim() !== base.name && (forTile || forPlan)) ren.ask(forTile ? 'med' : 'plan', forTile ? seed!.kachel! : seed!.plan!, { name: base.name, group: base.group || group || 'med', ...(base.str ? { str: base.str } : {}) }); }; // A449
  // A409: Meldung und Rahmen kommen aus dem gemeinsamen Baustein `ApplyChanges` (ui/Apply.tsx)
  const apply = (): string => {
    if (!differs || !group) return 'Nichts geändert';
    const now = { group, name: name.trim(), str: strNow, dose: dose.trim(), rx, herst: herst.trim(), wirks: M.cleanWirks(wirks) ?? [] };
    if (forPlan) { let hit = false; edit(p.id, (y) => { const r = M.editPlanMed(y, seed!.plan!, now, props.today); hit = r !== y; return hit ? askSame(r, { name: base.name, group: base.group || group, str: base.str }, now) : r; }); if (!hit) return 'Nicht übernommen: Mittel nicht gefunden. Bitte die Seite neu laden.'; asks(); setBase({ ...now, rx: base.rx, wirk: wirkNow }); return 'Im Plan übernommen ✓'; }
    let twin = false; let hit = false; edit(p.id, (y) => { const r = M.editOnceTile(y, seed!.kachel!, now); if (r === 'twin') { twin = true; return y; } hit = r !== y; return hit ? askSame(r, { name: base.name, group: base.group || group, str: base.str }, now) : r; });
    if (twin) return `${M.onceTitle({ name: name.trim(), str: strNow })} gibt es schon als Kachel`;
    if (!hit) return 'Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.'; // A407: nie „geändert ✓“, wenn sich nichts geändert hat
    asks(); setBase({ ...now, wirk: wirkNow }); return 'Kachel geändert ✓';
  };
  const recent = useMemo(() => (group ? M.onceRecentOf(p, group) : []), [group, p.meds?.hidden, p.meds?.once, p.habits]); // eslint-disable-line react-hooks/exhaustive-deps
  const [gone, setGone] = useState(''); const goneT = useRef(0); useEffect(() => () => window.clearTimeout(goneT.current), []);
  const others = useMixUses(props.state, p).filter((u) => u.id !== x?.id);
  const mix = group && !M.NOT_MIXED.includes(group) ? R.mixOf(others, day, { group: group as GroupId, rx }) : null;
  const pick = (r: M.OnceRecent) => { setName(r.name); const w = M.mergeStr([], r.str); setWirks(w); setStr(w.length ? '' : r.str ?? ''); setLoose(!w.length && !!r.str?.trim()); setDose(r.dose ?? ''); setRx(!!r.rx); };
  /** A505: dasselbe Mittel, wie es schon genommen wurde. Antippen setzt Stärke und Menge, die Namen der Wirkstoffe bleiben */
  const lasts = useMemo(() => (group && name.trim() ? lastsOf(p, { name: name.trim(), group, str: strNow }, x) : []), [group, name, strNow, x, p.meds, p.habits]); // eslint-disable-line react-hooks/exhaustive-deps
  const again = (l: { str: string; dose: string }) => { if (lastKey(l.str, '') !== lastKey(strNow, '')) { const w = M.mergeStr(wirks.map(({ menge: _, unit: __, ...r }) => r), l.str); const read = !!M.strOfWirks(w); setWirks(w); setStr(read ? '' : l.str); setLoose(!read && !!l.str); } setDose(l.dose); };
  const undo = () => { if (group) edit(p.id, (y) => M.showOnceRecent(y, group, gone)); setGone(''); };
  const save = () => {
    if (done) return; if (!group) { setMiss(true); setArtOpen(true); window.setTimeout(() => document.querySelector<HTMLElement>('[data-fb="Art des Mittels"] button')?.focus(), 0); return; }
    const id = x?.id ?? D.newId();
    edit(p.id, (y) => M.putOnce(y, { id, day, group, time: timed ? time : '', ...(timed && x?.till && time === x.time ? { till: x.till } : {}), name: name.trim(), created: x?.created ?? Date.now(), ...(strNow ? { str: strNow } : {}), ...(dose.trim() ? { dose: dose.trim() } : {}), ...(rx ? { rx: true as const } : {}), ...(note.trim() ? { note } : {}), ...(!forTile && !forPlan && M.cleanWirks(wirks) ? { wirks: M.cleanWirks(wirks) } : {}) }));
    setDone(true); window.setTimeout(() => props.onSaved(id), 450);
  };
  const goneNote = gone && <p className="took" role="status">„{gone}“ entfernt <button type="button" className="link" onClick={undo}>Rückgängig</button></p>;
  return (
    <Sheet place={x ? 'Medikament ändern' : 'Etwas genommen'} title={x ? M.onceTitle(x) || 'Medikament' : 'Etwas genommen'} sub={`${x ? 'Eintrag ändern' : 'Medikamente'} · ${D.dayName(day, props.today)}`} onClose={props.onClose}
      foot={<button type="button" className="go" onClick={save}>{done ? (x ? 'Gespeichert ✓' : 'Eingetragen ✓') : x ? 'Speichern' : 'Eintragen'}</button>}>
      <MixNote mix={mix} />
      {/* A409 (Enrico 20.12. 07:58 „Immer erst wenn man die Kachel öffnet“): „Wofür“ steht nicht auf der Kachel, sondern hier */}
      {/* A410 (Doc A409b W5): „Über dieses Mittel“ – Indikation, Wirkung, „Hilft auch bei“, Erfahrung, frühere Notizen; ohne Kachel oder Plan nur die Zeile */}
      {forTile || forPlan ? <MedAbout profile={p} id={forTile ? seed!.kachel! : seed!.plan!} today={props.today} /> : seedFuer && <p className="hint hint--left once__fuer" data-fb="Indikation">Indikation ({srcLong(seedFuer)}): {seedFuer.text}</p>}
      <details className="artpick" open={artOpen} onToggle={(e) => setArtOpen((e.target as HTMLDetailsElement).open)}>
        <summary>Was für ein Mittel?{group ? <>{' '}<span className="artpick__now">{M.MED_GROUPS.find((g) => g.id === group)?.name}</span></> : null}</summary>
        <fieldset className="chips" data-fb="Art des Mittels"><legend className="sr-only">Was für ein Mittel?</legend>
          {M.MED_GROUPS.map((g) => <button key={g.id} type="button" className="chip" aria-pressed={group === g.id} onClick={() => { setGroup(g.id); setMiss(false); }}>{g.name}</button>)}
        </fieldset>
      </details>
      <ArtHint group={group} />
      {miss && <p className="err" role="alert">Bitte zuerst die Art wählen. Mehr braucht es nicht, alles Weitere ist freiwillig.</p>}
      {lasts.length > 0 && <fieldset className="chips once__last" data-fb="Letztes Mal"><legend>{name.trim()}, wie zuletzt: antippen übernimmt Stärke und Menge</legend>
        <div className="mixes">{lasts.map((l, i) => <button key={lastKey(l.str, l.dose)} type="button" className={`chip mixes__it${i ? '' : ' is-last'}`} aria-pressed={lastKey(l.str, l.dose) === lastKey(strNow, dose)} onClick={() => again(l)}><span>{!i && <small>Letztes Mal</small>}{[l.str.replace(/ /g, '\u00a0'), doseShow(l.dose).replace(/^Menge /, 'Menge\u00a0')].filter(Boolean).join(' · ')}<small>{D.dayLower(l.day, props.today)}</small></span></button>)}</div>
      </fieldset>}
      {/* A505: Steht das Mittel durch Kachel oder Plan fest, sind andere Mittel hier fehl am Platz */}
      {!forTile && !forPlan && recent.length > 0 && <fieldset className="chips habit__recent" data-fb="Zuletzt genommen"><legend>Zuletzt genommen: antippen übernimmt Name, Stärke und Menge</legend>
        {recent.map((r) => { const t = M.onceTitle(r); const on = name.trim() === r.name && strNow === (r.str ?? ''); return <span key={t} className="recent__item"><button type="button" className="chip" aria-pressed={on} onClick={() => pick(r)}>{tileTitle(r)}{r.dose ? <small>{/^[\d.,]+$/.test(r.dose) ? `Menge ${r.dose}` : r.dose}</small> : null}</button><button type="button" className="recent__drop" aria-label={`„${t}“ aus „Zuletzt genommen“ entfernen`} title="Aus der Auswahl entfernen – deine Einträge bleiben" onClick={() => { if (group) edit(p.id, (y) => M.hideOnceRecent(y, group, t)); setGone(t); window.clearTimeout(goneT.current); goneT.current = window.setTimeout(() => setGone(''), 2000); }}><Icon name="close" size={14} /></button></span>; })}
        {goneNote}
      </fieldset>}
      {recent.length === 0 && goneNote}
      <label className="field">Name (wenn du magst)<input data-first="" value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
      {loose && <label className="field">Stärke (bisher, bitte unten bei den Wirkstoffen eintragen)<input value={str} autoComplete="off" onChange={(e) => setStr(e.target.value)} /></label>}
      <WirkList potenz={group === 'homoe'} value={wirks} onChange={(l) => { setWirks(l); if (M.strOfWirks(M.cleanWirks(l))) setLoose(false); }} />
      <label className="field">Menge (wenn du magst)<input value={dose} autoComplete="off" placeholder="so, wie du es nennst" onChange={(e) => setDose(e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={rx} onChange={(e) => setRx(e.target.checked)} /> Ärztlich verordnet</label>
      {rx && <p className="hint hint--left">Dann ordnet ES-zen nichts ein. Fragen zu Dosis und Dauer klärst du mit deiner Praxis oder Apotheke.</p>}
      {(forTile || forPlan) && <label className="field">Hersteller (wenn du magst)<input value={herst} autoComplete="off" maxLength={80} placeholder="steht auf der Packung" onChange={(e) => setHerst(e.target.value)} /></label>}
      {(forTile || forPlan) && <ApplyChanges label={forTile ? 'Kachel ändern' : 'Mittel im Plan ändern'} differs={differs} onApply={apply}
        hint={forTile ? 'Änderst du oben etwas, ist der Knopf rot umrandet. „Änderungen übernehmen“ ändert nur die Kachel, eingetragen wird nichts.' : 'Änderst du oben etwas, ist der Knopf rot umrandet. „Änderungen übernehmen“ ändert das Mittel im Medikamenten-Plan, eingetragen wird nichts.'}>
        {planDose && <p className="hint hint--left" role="status">Eine andere Stärke oder Menge gilt ab heute – der bisherige Stand bleibt im Verlauf des Plans.</p>}
        {differs ? null : changed && !name.trim() ? <p className="hint hint--left" role="status">Bitte einen Namen eintragen.</p> : null}
      </ApplyChanges>}
      {ren.el}
      {timed ? <><div className="wheels wheels--time"><Clock name="" value={time} onChange={setTime} /></div><p className="hint">Uhrzeit: {time} <button type="button" className="link" onClick={() => setTimed(false)}>ohne Uhrzeit</button></p></> : <p className="hint">Ohne Uhrzeit <button type="button" className="link" onClick={() => setTimed(true)}>Uhrzeit angeben</button></p>}
      <GrowText label="Notiz (wenn du magst)" value={note} onChange={setNote} rows={1} />
      {x && <button data-del="" type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => M.dropOnce(y, x.id)); props.onDeleted(x); }}>Eintrag löschen</button>}
      {!x && props.seed?.tile && <button type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => M.dropOnceTile(y, props.seed!.tile!)); props.onClose(); }}>Diese Kachel entfernen (Einträge bleiben)</button>}
    </Sheet>
  );
}
