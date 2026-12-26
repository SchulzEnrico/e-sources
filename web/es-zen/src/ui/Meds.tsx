/**
 * A375 (F-282, Doc A374, M1–M11): Medikamente, „Meine Praxen“ und Empfehlungen ohne Zahl im Fenster „Ärztliche Empfehlungen“,
 * dazu die Zeilen auf der Seite „Tag“. Nie bewerten: kein Rot, kein „verpasst“, kein Rat zum Nachholen (M5).
 */
import { type ChangeEvent, useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { WirkList } from './MedWirk';
import { shareOrDownload } from './out';
import * as D from '../model/data';
import * as M from '../model/meds';
import { GROUPS, splitStr } from '../model/habits';
import { update } from '../model/store';
import { connOf, wipeMedsAll } from '../model/sync';
import { reportLine } from '../model/praxisReport';
import { PraxisReportSheet } from './PraxisReport';
import { Sheet } from './Sheet';
import { isGuest } from '../model/keep';
import { cleanCode } from '../model/barcode';
import { AMICE_URL, ASK_THERE, cleanPzn, FUER_SRC, type FuerSrc, type MedRead, pznOfEan, readMedLabel } from '../model/medLabel';
import { askOff, OFF_NAME, offWhy } from '../model/openFood';
import { LiveScan } from './LiveScan';
import { canLive } from './scan';
import { MedGood } from './Good';
import { focusSoon } from './focusSoon';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const short = (d: string) => { const [y, m, t] = d.split('-'); return `${t}.${m}.${y}`; };
const isMedGroup = (g: string) => !!GROUPS.find((x) => x.id === g)?.med;
/** Meldung am Ort des Geschehens, höchstens 2 Sekunden */
export function useNote(): [string, (t: string) => void] {
  const [t, setT] = useState(''); const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [t, (x) => { setT(x); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setT(''), 2000); }];
}

/** Auswahl der Praxis – überall gleich (M11) */
/** A424: nennt nur, was fehlt („Bitte Name und Menge je Einnahme ausfüllen.“) – vorher stand bei „Bei Bedarf“ „… und ausfüllen“ */
export function missingText(l: (string | false)[], dates: boolean): string {
  const m = l.filter((x): x is string => !!x);
  const what = m.length < 2 ? m.join('') : `${m.slice(0, -1).join(', ')} und ${m.at(-1)}`;
  return [m.length ? `Bitte ${what} ausfüllen` : '', dates ? '„Bis“ liegt vor „Seit“' : ''].filter(Boolean).join('; ') + (m.length || dates ? '.' : '');
}

export function PraxisPick({ profile: p, value, onChange, label = 'Praxis' }: { profile: D.Profile; value?: string; onChange: (id: string | undefined) => void; label?: string }) {
  const uid = useId(); const l = M.praxenOf(p); const gone = value && !l.some((x) => x.id === value);
  return (
    <label className="field" htmlFor={uid}>{label}
      <select id={uid} value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Keine Angabe</option>
        {l.map((x) => <option key={x.id} value={x.id}>{M.praxisName(p, x.id)}</option>)}
        {gone && <option value={value}>{M.praxisName(p, value) || 'Entfernte Praxis'}</option>}
      </select>
      {!l.length && <small className="hint hint--left">Praxen legst du unter „Meine Praxen“ an.</small>}
    </label>
  );
}

/** M11: Widerspruch zweier Praxen – beide stehen da, es gilt der zuletzt eingetragene */
export function ClashNote({ profile: p, clash, onClear }: { profile: D.Profile; clash: M.Clash | null; onClear: () => void }) {
  if (!clash) return null;
  return (
    <div className="clash" role="note">
      <p><b>{M.CLARIFY}</b></p>
      <p>{M.praxisName(p, clash.old.praxis) || 'Eine Praxis'} hat es bis {short(clash.old.until)} anders festgelegt, {M.praxisName(p, clash.now.praxis) || 'eine andere Praxis'} seit {short(clash.now.day)}. Es gilt der zuletzt eingetragene Stand.</p>
      <button type="button" className="btn" onClick={onClear}><Icon name="check" size={16} /> Geklärt</button>
    </div>
  );
}

// ---------------------------------------------------------------- Medikamente im Fenster (M1, M2, M4, M8, M9)
/** A432 (beim Prüfen gefunden: nach „Ja, Medikamente einrichten“ auf der Seite „Eintragen“ lag der Fokus auf `body`, Lehre 294/298):
 * `focusTo` = Ziel der neuen Ansicht dort, wo die Einwilligung steht (ohne Angabe die Überschrift im Fenster); `onAgreed` meldet „Eingerichtet“ am neuen Ort,
 * weil die Meldung hier mit der Einwilligung verschwindet. */
export function MedsPart(props: { profile: D.Profile; today: string; onPrivacy?: () => void; focusTo?: string; onAgreed?: () => void }) {
  const { profile: p, today } = props; const [open, setOpen] = useState<M.Med | 'new' | null>(null); const [note, say] = useNote(); const [lost, setLost] = useState<M.Med | null>(null);
  const [ask, setAsk] = useState(false);
  if (!M.medsOk(p)) return (
    <section className="consent" aria-label="Einwilligung für den Bereich Medikamente" id="arzt-meds">
      <h3>Medikamente</h3>
      <p>Hier legst du deinen Einnahmeplan an: was, wie viel, wann und von welcher Praxis. Über den Knopf „Oft genutzt“ oben auf der Seite „Eintragen“ hakst du jede Einnahme mit einem Tippen ab. Unter „Etwas genommen“ trägst du auch ein, was du ohne Plan oder nur einmal nimmst, zum Beispiel Schmerzmittel, Schlafmittel oder Nasenspray.</p>
      {p.meds?.ok && <p className="hint hint--left">Der Text ist ergänzt, deshalb fragt ES-zen noch einmal. Deine Einträge bleiben.</p>}
      <p>Das sind besonders geschützte Gesundheitsdaten. Deshalb braucht ES-zen vorher dein Ja, getrennt von den Gewohnheiten.</p>
      <ul className="plain">
        <li><b>Was gespeichert wird:</b> Name, Art, Stärke, Menge, Uhrzeiten, seit und bis, Praxis, dein Vermerk und wann du eine Einnahme abgehakt hast. Bei „Etwas genommen“: Art, Tag, wenn du magst Uhrzeit, Name, Stärke, Menge, „ärztlich verordnet“ und Notiz; dazu eigene Kacheln. Freiwillig dazu: wofür das Mittel laut Packung, Beipackzettel oder Praxis ist, Wirkstoff, Form, Hersteller und PZN, und unter „Meine Erfahrung“ in deinen Worten, wobei es dir hilft, mit Datum. Nach Grund oder Diagnose fragt ES-zen nie.</li>
        <li><b>Fotos:</b> Ein Foto von Packung oder Beipackzettel wird nur auf dem Gerät gelesen und nicht gespeichert.</li>
        <li><b>Wo:</b> {connOf(p.id) ? 'auf deinen Geräten, dazu verschlüsselt im Abgleich in deinem eigenen GitHub-Konto.' : 'nur auf diesem Gerät. Richtest du später den Abgleich ein, auch verschlüsselt in deinem eigenen GitHub-Konto.'}</li>
        <li><b>Wer es sieht:</b> nur du. In einen verbundenen Ordner kommt dieser Bereich nie, in Bericht und Tabellen nur, wenn du ihn dort antippst.</li>
        <li><b>Warnung beim Mischen:</b> Sie liest dafür abgehakte und eingetragene Medikamente und Getränke mit Alkohol unter „Trinken“, nur für diese Warnung.</li>
        <li><b>Einordnung:</b> Bei Schlaf- und Beruhigungsmitteln, Opioiden, Schmerzmitteln und Nasenspray zählt ES-zen die Tage und nennt Hinweise aus amtlichen Quellen – nie bei ärztlich Verordnetem.</li>
        <li><b>Zurücknehmen:</b> jederzeit hier. Dann wird nur dieser Bereich gelöscht.</li>
      </ul>
      <button type="button" className="go" onClick={() => { edit(p.id, M.agreeMeds); say('Eingerichtet'); props.onAgreed?.(); focusSoon(props.focusTo ?? 'section.medset > h3'); }}>Ja, Medikamente einrichten</button>
      {props.onPrivacy && <div className="consent__more"><button type="button" className="link" onClick={props.onPrivacy}>Datenschutz lesen</button></div>}
    </section>
  );
  const l = M.medsOf(p); const now = l.filter((m) => !m.to || m.to >= today); const old = l.filter((m) => m.to && m.to < today);
  const cal = async () => {
    const t = M.icsOf(now, today); if (!now.some((m) => !m.need && m.times.length)) { say('Kein Medikament mit Uhrzeit'); return; }
    const how = await shareOrDownload(new Blob([t], { type: 'text/calendar' }), 'ES-zen_Medikamente.ics'); say(how === 'shared' ? 'Geteilt' : 'Gesichert, zum Öffnen antippen');
  };
  const row = (m: M.Med) => (
    <li key={m.id} className="row"><button type="button" data-fb="Medikament im Plan" onClick={() => setOpen(m)} aria-label={`${M.planText(m)}${m.praxis ? `, ${M.praxisName(p, m.praxis)}` : ''}${M.medClash(m) ? `. ${M.CLARIFY}` : ''} – ändern`}>
      <span className="row__time"><Icon name="catHealth" size={16} /></span>
      <span className="row__what"><b>{[m.name, m.strength].filter(Boolean).join(' ')}</b><small>{[m.dose, M.planText({ ...m, name: undefined, strength: undefined, dose: '' }), m.praxis && M.praxisName(p, m.praxis), m.to ? `bis ${short(m.to)}` : ''].filter(Boolean).join(' · ')}</small>{M.medClash(m) && <small className="row__nut">{M.CLARIFY}</small>}</span>
    </button></li>
  );
  return (
    <section className="medset" aria-label="Medikamente" id="arzt-meds">
      <h3>Medikamente</h3>
      <ul className="rows" data-fb="Medikamente im Plan">{now.map(row)}</ul>
      {lost && <p className="row row--gone" role="status"><span>„{lost.name}“ entfernt</span><button type="button" className="btn" onClick={() => { edit(p.id, (y) => M.putMed(y, lost)); setLost(null); }}><Icon name="undo" size={16} /> Rückgängig</button></p>}
      {!now.length && <p className="hint hint--left">Noch kein Medikament im Plan.</p>}
      <div className="adds" role="group" aria-label="Medikamente">
        <button type="button" className="add" onClick={() => setOpen('new')}><Icon name="plus" size={20} /><span><b>Medikament</b><small>Name, Menge, Uhrzeiten, Praxis</small></span></button>
        <button type="button" className="add" onClick={cal}><Icon name="calendarView" size={20} /><span><b>In den Kalender</b><small>Datei mit den Einnahmezeiten für iPhone und Mac, mit Erinnerung</small></span></button>
      </div>
      {note && <p className="took" role="status"><Icon name="check" size={18} /> {note}</p>}
      <p className="hint hint--left">ES-zen läuft ohne Server und kann deshalb nicht selbst erinnern. Die Kalender-Datei übernimmt das: einmal öffnen, „Hinzufügen“ wählen. Ändert sich der Plan, die alten Termine im Kalender löschen und die Datei neu sichern.</p>
      {old.length > 0 && <details className="medset__old"><summary>Beendet ({old.length})</summary><ul className="rows">{old.map(row)}</ul></details>}
      {!ask ? <button type="button" className="link" onClick={() => setAsk(true)}>Einwilligung zurücknehmen</button> : (
        <div className="clash" role="group" aria-label="Einwilligung zurücknehmen">
          <p>Damit werden Plan, alle abgehakten Einnahmen und deine Erfahrungen mit Mitteln gelöscht{connOf(p.id) ? ', auf allen Geräten und im Abgleich' : ''}. Praxen, ärztliche Werte und Empfehlungen bleiben.</p>
          <div className="consent__more"><button type="button" className="btn" autoFocus onClick={() => setAsk(false)}>Abbrechen</button>{isGuest() ? <p className="hint hint--left">Das geht nur am eigenen Gerät: Als Gast würde dabei der Abgleich neu angelegt.</p> : <button data-del="" type="button" className="go" onClick={() => { setAsk(false); void wipeMedsAll(p.id); }}>Löschen und zurücknehmen</button>}</div>
        </div>
      )}
      {open && <MedForm profile={p} today={today} med={open === 'new' ? undefined : open} onClose={() => setOpen(null)} onDropped={(m) => { setOpen(null); setLost(m); window.setTimeout(() => setLost(null), 2000); }} />}
    </section>
  );
}

const T0 = '08:00';
/** A380: neues Medikament mit Vorgaben (vom Strichcode) – ohne Einwilligung erst die Einwilligung */
export function MedNew(props: { profile: D.Profile; today: string; seed: Partial<M.Med>; onClose: () => void }) {
  if (!M.medsOk(props.profile)) return <Sheet title="Medikamente" place="Medikamente einrichten" sub="Zuerst dein Ja" onClose={props.onClose}><MedsPart profile={props.profile} today={props.today} /></Sheet>;
  return <MedForm profile={props.profile} today={props.today} seed={props.seed} onClose={props.onClose} onDropped={props.onClose} />;
}

function MedForm(props: { profile: D.Profile; today: string; med?: M.Med; /** A380: vorausgefüllt (bitte prüfen) */ seed?: Partial<M.Med>; onClose: () => void; onDropped: (m: M.Med) => void }) {
  const { profile: p, today, med: m, seed } = props; const uid = useId();
  const [name, setName] = useState(m?.name ?? seed?.name ?? ''); const [strength, setStrength] = useState(m?.strength ?? seed?.strength ?? ''); const [dose, setDose] = useState(m?.dose ?? '');
  const [need, setNeed] = useState(!!m?.need); const [times, setTimes] = useState<string[]>(m?.times.length ? m.times : [T0]); const [days, setDays] = useState<number[]>(m?.days ?? []);
  const [from, setFrom] = useState(m?.from ?? today); const [to, setTo] = useState(m?.to ?? ''); const [praxis, setPraxis] = useState(m?.praxis); const [note, setNote] = useState(m?.note ?? ''); const [group, setGroup] = useState<M.MedGroup>(m?.group ?? seed?.group ?? 'med');
  // A380 (Doc A379 MD1–MD4): Angaben zum Mittel – vom Foto, vom Strichcode oder von Hand; Vorausgefülltes ist markiert
  const [fuer, setFuer] = useState(m?.fuer?.text ?? seed?.fuer?.text ?? ''); const [fuerSrc, setFuerSrc] = useState<FuerSrc | ''>(m?.fuer?.src ?? seed?.fuer?.src ?? '');
  const [wirks, setWirks] = useState<M.Wirk[]>(() => M.mergeStr(M.wirksOf(m ?? { wirk: seed?.wirk }), m?.strength ?? seed?.strength)); /* A420: mehrere Wirkstoffe; A421: die Stärke steht nur noch dort */ const [loose, setLoose] = useState(() => !!(m?.strength ?? seed?.strength)?.trim() && !M.strOfWirks(M.mergeStr(M.wirksOf(m ?? { wirk: seed?.wirk }), m?.strength ?? seed?.strength))); const strNow = M.strOfWirks(M.cleanWirks(wirks)) || (loose ? strength.trim() : ''); const [form, setForm] = useState(m?.form ?? seed?.form ?? ''); const [herst, setHerst] = useState(m?.herst ?? seed?.herst ?? '');
  const [pzn, setPzn] = useState(m?.pzn ?? seed?.pzn ?? ''); const [code, setCode] = useState(m?.code ?? seed?.code ?? '');
  const [check, setCheck] = useState<string[]>(() => (seed ? Object.keys(seed).map((k) => (k === 'fuer' ? 'fuer' : k)) : []));
  const [look, setLook] = useState<{ busy?: 'foto' | 'off'; msg: string }>({ msg: seed && Object.keys(seed).length ? 'Vorausgefüllt – bitte mit der Packung vergleichen, vor allem die markierten Felder.' : '' });
  const [live, setLive] = useState(false); const shot = useRef<HTMLInputElement>(null); const pickImg = useRef<HTMLInputElement>(null);
  const [said, say2] = useNote();
  const pznBad = !!pzn.trim() && !cleanPzn(pzn);
  const seen = (k: string) => setCheck((c) => c.filter((x) => x !== k));
  const fill = (r: MedRead) => {
    const got: string[] = [];
    const put = (k: string, now: string, v: string | undefined, set: (x: string) => void) => { if (v && !now.trim()) { set(v); got.push(k); } };
    put('name', name, r.name, setName); put('form', form, r.form, setForm); { /* A421: Wirkstoff und Stärke vom Foto in die Wirkstoffe */ let w = wirks; if (r.wirk && !M.wirkText(M.cleanWirks(wirks) ?? [])) { w = [{ name: r.wirk }]; got.push('wirk'); } if (r.strength && !strNow) { const n = M.mergeStr(w, r.strength); if (n !== w) { w = n; got.push('wirk'); } else if (!strength.trim()) { setStrength(r.strength); setLoose(true); got.push('strength'); } } if (w !== wirks) setWirks(w); } put('herst', herst, r.herst, setHerst); put('pzn', pzn, r.pzn, setPzn);
    if (r.fuer && !fuer.trim()) { setFuer(r.fuer.text); setFuerSrc(r.fuer.src); got.push('fuer'); }
    if (r.kind && !m && group === 'med') { setGroup(r.kind); got.push('group'); }
    setCheck((c) => [...new Set([...c, ...got])]);
    return got.length;
  };
  const photo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file || look.busy) return;
    setLook({ busy: 'foto', msg: 'Wird gelesen … das dauert beim ersten Mal etwas.' });
    try {
      const { readTexts } = await import('./ocr');
      const texts = await Promise.race([readTexts(file), new Promise<never>((_, no) => window.setTimeout(() => no(new Error('Zeit')), 60_000))]);
      const n = fill(readMedLabel(texts));
      setLook({ msg: n ? `${n} ${n === 1 ? 'Angabe' : 'Angaben'} vom Foto übernommen. Bitte mit der Packung vergleichen, vor allem die markierten Felder.` : 'Auf dem Foto war nichts sicher zu lesen. Es hilft: nah heran, gerade, ohne Spiegelung. Du kannst alles auch von Hand eintragen.' });
    } catch { setLook({ msg: 'Das Foto ließ sich nicht lesen. Du kannst alles von Hand eintragen.' }); }
  };
  const onCode = async (c: string) => {
    setLive(false);
    const fromEan = pznOfEan(c);
    if (fromEan) { if (!pzn.trim()) { setPzn(fromEan); setCheck((x) => [...x, 'pzn']); } setLook({ msg: `Das ist eine PZN (${fromEan}) – ein Arzneimittel. Name und Angaben stehen auf der Packung, oder du siehst beim BfArM nach.` }); return; }
    setCode(c); setLook({ busy: 'off', msg: `Strichcode ${c}. Frage bei ${OFF_NAME} nach …` });
    const r = await askOff(c);
    if (!r.ok) { setLook({ msg: offWhy[r.why] }); return; }
    const n = fill({ name: r.food.name || undefined, kind: 'erg' });
    setLook({ msg: n ? `Von ${OFF_NAME}: ${r.food.name}. Dort tragen Menschen die Angaben selbst ein, bitte mit der Packung vergleichen.` : `${OFF_NAME} kennt es als ${r.food.name || 'Produkt ohne Namen'}. Deine Angaben bleiben, wie sie sind.` });
  };
  const bfarm = () => {
    const c = cleanPzn(pzn);
    if (c) void navigator.clipboard?.writeText(c).then(() => say2(`PZN ${c} kopiert, dort ins Feld PZN einfügen`), () => say2(`Dort die PZN ${c} eintragen`));
    window.open(AMICE_URL, '_blank', 'noopener,noreferrer');
  };
  const [tried, setTried] = useState(false);
  const offer = m ? [] : M.fromHabits(p, isMedGroup).slice(0, 8);
  const bad = !name.trim() || !dose.trim() || (!need && !times.some(Boolean)) || (!!to && to < from) || pznBad;
  const save = () => {
    if (bad) { setTried(true); return; }
    const x: M.Med = { id: m?.id ?? D.newId(), name: name.trim(), created: m?.created ?? Date.now(), strength: strNow || undefined, dose: dose.trim(), times: need ? [] : [...new Set(times.filter(Boolean))].sort(), days: need || !days.length || days.length === 7 ? undefined : [...days].sort(), need: need ? true : undefined, from, to: to || undefined, praxis, note: note.trim() || undefined, group: group === 'med' ? undefined : group,
      fuer: fuer.trim() ? { text: fuer.trim().slice(0, 600), src: fuerSrc || 'selbst' } : undefined, wirks: M.cleanWirks(wirks), wirk: M.cleanWirks(wirks) ? M.wirkText(M.cleanWirks(wirks)!).slice(0, 120) : undefined, form: form.trim() || undefined, herst: herst.trim() || undefined, pzn: cleanPzn(pzn) ?? undefined, code: cleanCode(code) ?? undefined };
    // A381: Stichworte („Meine Erfahrung“) werden direkt gespeichert und bleiben beim Speichern des Plans erhalten
    edit(p.id, (y) => M.putMed(y, { ...x, tags: m ? M.medOf(y, m.id)?.tags : undefined })); props.onClose();
  };
  const renew = !!m && from !== m.from && from > m.from;
  return (
    <Sheet title={m ? m.name : 'Medikament'} place="Medikament" sub={m ? 'Plan ändern' : 'Neu im Plan'} onClose={props.onClose} foot={<button type="button" className="go" onClick={save}>Speichern</button>}>
      {m && <ClashNote profile={p} clash={M.medClash(m)} onClear={() => edit(p.id, (y) => M.clearMed(y, m.id))} />}
      <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void photo(e)} />
      <input ref={pickImg} type="file" accept="image/*" hidden onChange={(e) => void photo(e)} />
      {live ? <LiveScan onCode={(c) => void onCode(c)} onEnd={(msg) => { setLive(false); setLook({ msg: msg ?? '' }); }} /> : (
        <div className="adds medread" role="group" aria-label="Von der Packung lesen">
          <button type="button" className="add" aria-busy={look.busy === 'foto'} onClick={() => !look.busy && shot.current?.click()}><Icon name="catPhoto" size={22} /><span><b>{look.busy === 'foto' ? 'Wird gelesen …' : 'Packung oder Beipackzettel fotografieren'}</b><small>Liest Name, Stärke, Form, Wirkstoff, PZN und wofür, nur was klar dasteht. Das Foto bleibt auf dem Gerät.</small></span></button>
          <button type="button" className="btn btn--wide" onClick={() => !look.busy && pickImg.current?.click()}><Icon name="image" size={18} /> Bild oder Screenshot wählen</button>
          {canLive() && <button type="button" className="btn btn--wide" aria-busy={look.busy === 'off'} onClick={() => { if (!look.busy) { setLook({ msg: '' }); setLive(true); } }}><Icon name="barcode" size={18} /> <span>Strichcode lesen<small className="soft">Nahrungsergänzung: Name von {OFF_NAME}. Arzneimittel: PZN.</small></span></button>}
        </div>
      )}
      {!live && <p className="looked" role="status">{look.msg}</p>}
      <label className={check.includes('name') ? 'field is-check' : 'field'} htmlFor={`${uid}-n`}>Name{check.includes('name') && <em> bitte prüfen</em>}<input id={`${uid}-n`} data-first="" value={name} maxLength={80} aria-invalid={tried && !name.trim()} onChange={(e) => { setName(e.target.value); seen('name'); }} /></label>
      {offer.length > 0 && <fieldset className="chips"><legend>Aus „Gewohnheiten“ übernehmen</legend>{offer.map((n) => <button key={n} type="button" className="chip" data-fb="Name aus Gewohnheiten" aria-pressed={[name.trim(), strNow].filter(Boolean).join(' ') === n} onClick={() => { const sp = splitStr(n); setName(sp.name); if (sp.str) { const w = M.mergeStr(wirks, sp.str); if (w !== wirks) setWirks(w); else if (!strNow) { setStrength(sp.str); setLoose(true); } } }}>{n}</button>)}</fieldset>}
      <fieldset className="chips"><legend>Art{check.includes('group') && <em> bitte prüfen</em>}<small className="soft"> – auch für die Warnung beim Mischen</small></legend>{M.MED_GROUPS.map((g) => <button key={g.id} type="button" className="chip" aria-pressed={group === g.id} onClick={() => { setGroup(g.id); seen('group'); }}>{g.name}</button>)}</fieldset>
      <label className={check.includes('fuer') ? 'field is-check' : 'field'} htmlFor={`${uid}-w`}>Indikation (freiwillig, mehrere mit Komma){check.includes('fuer') && <em> bitte prüfen</em>}<textarea id={`${uid}-w`} rows={3} value={fuer} maxLength={600} placeholder="so, wie es auf Packung, Beipackzettel oder bei der Praxis steht" onChange={(e) => { setFuer(e.target.value); seen('fuer'); }} /></label>
      {fuer.trim() && <fieldset className="chips"><legend>Woher steht das?</legend>{FUER_SRC.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={(fuerSrc || 'selbst') === x.id} onClick={() => setFuerSrc(x.id)}>{x.name}</button>)}</fieldset>}
      <p className="hint hint--left">{ASK_THERE}</p>
      {loose && <label className={check.includes('strength') ? 'field is-check' : 'field'} htmlFor={`${uid}-s`}>Stärke (bisher, bitte bei den Wirkstoffen eintragen){check.includes('strength') && <em> bitte prüfen</em>}<input id={`${uid}-s`} value={strength} maxLength={60} onChange={(e) => { setStrength(e.target.value); seen('strength'); }} /></label>}
      {check.includes('wirk') && <p className="hint hint--left is-check"><em>Wirkstoff und Stärke bitte prüfen</em> – vom Foto gelesen.</p>}
      <WirkList potenz={group === 'homoe'} value={wirks} onChange={(l) => { setWirks(l); seen('wirk'); if (M.strOfWirks(M.cleanWirks(l))) setLoose(false); }} />
      <label className="field" htmlFor={`${uid}-d`}>Menge je Einnahme<input id={`${uid}-d`} value={dose} maxLength={80} placeholder="z. B. 1 Tablette" aria-invalid={tried && !dose.trim()} onChange={(e) => setDose(e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={need} onChange={(e) => setNeed(e.target.checked)} /> <b>Bei Bedarf</b> (ohne feste Uhrzeit)</label>
      {!need && <>
        <fieldset className="medset__times"><legend>Uhrzeiten</legend>
          {times.map((t, i) => <span key={i} className="medset__time"><input type="time" aria-label={`Uhrzeit ${i + 1}`} value={t} onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))} />{times.length > 1 && <button type="button" className="btn" aria-label={`Uhrzeit ${t} entfernen`} onClick={() => setTimes(times.filter((_, j) => j !== i))}><Icon name="close" size={16} /></button>}</span>)}
          <button type="button" className="btn" onClick={() => setTimes([...times, ''])}><Icon name="plus" size={16} /> Uhrzeit dazu</button>
        </fieldset>
        <fieldset className="chips chips--week"><legend>Wochentage</legend>
          <button type="button" className="chip chip--all" aria-pressed={!days.length || days.length === 7} onClick={() => setDays([])}>Jeden Tag</button>
          {M.WEEK.map((w, i) => <button key={w} type="button" className="chip" aria-pressed={days.includes(i + 1)} onClick={() => setDays(days.includes(i + 1) ? days.filter((d) => d !== i + 1) : [...days, i + 1])}>{w}</button>)}
        </fieldset>
      </>}
      <label className="field" htmlFor={`${uid}-f`}>Seit<input id={`${uid}-f`} type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
      {m && <p className="hint hint--left">{renew ? `Neue Verordnung ab ${short(from)}: Der bisherige Plan bleibt bis zum Vortag im Verlauf.` : 'Ändert sich die Verordnung, trag bei „Seit“ das neue Datum ein. Der bisherige Plan bleibt dann im Verlauf.'}</p>}
      <label className="field" htmlFor={`${uid}-t`}>Bis (freiwillig)<input id={`${uid}-t`} type="date" min={from} value={to} aria-invalid={tried && !!to && to < from} onChange={(e) => setTo(e.target.value)} /></label>
      <PraxisPick profile={p} value={praxis} onChange={setPraxis} label="Verordnet von" />
      <label className="field" htmlFor={`${uid}-v`}>Vermerk (freiwillig)<input id={`${uid}-v`} value={note} maxLength={300} placeholder="z. B. zum Essen" onChange={(e) => setNote(e.target.value)} /></label>
      <details className="more" open={['form', 'herst', 'pzn'].some((k) => check.includes(k)) || pznBad}><summary>Mehr zum Mittel (freiwillig): Form, Hersteller, PZN</summary>
        {([['form', 'Form', form, setForm, 'z. B. Filmtabletten, Globuli'], ['herst', 'Hersteller', herst, setHerst, '']] as const).map(([k, label, v, set, ph]) => <label key={k} className={check.includes(k) ? 'field is-check' : 'field'}>{label}{check.includes(k) && <em> bitte prüfen</em>}<input value={v} maxLength={120} placeholder={ph} onChange={(e) => { set(e.target.value); seen(k); }} /></label>)}
        <label className={check.includes('pzn') ? 'field is-check' : 'field'}>PZN (Pharmazentralnummer){check.includes('pzn') && <em> bitte prüfen</em>}<input value={pzn} inputMode="numeric" autoComplete="off" maxLength={14} placeholder="8 Ziffern, z. B. 03752864" aria-invalid={pznBad} onChange={(e) => { setPzn(e.target.value); seen('pzn'); }} /></label>
        {pznBad && <p className="err" role="alert">Die PZN hat 8 Ziffern, die letzte ist eine Prüfziffer. Bitte noch einmal von der Packung abschreiben.</p>}
        <button type="button" className="btn btn--wide" onClick={bfarm}><Icon name="search" size={18} /> <span>Beim BfArM nachsehen<small className="soft">Öffnet die amtliche Arzneimittel-Datenbank (AMIce) im Browser{cleanPzn(pzn) ? ' und kopiert die PZN' : ''}. ES-zen übernimmt von dort nichts von selbst.</small></span></button>
        {said && <p className="took" role="status"><Icon name="check" size={18} /> {said}</p>}
        {code && <p className="hint hint--left">Strichcode: {code}</p>}
      </details>
      {m && <MedGood profile={p} med={M.medOf(p, m.id) ?? m} today={today} />}
      {tried && bad && <p className="hint hint--left" role="alert">{missingText([!name.trim() && 'Name', !dose.trim() && 'Menge je Einnahme', !need && !times.some(Boolean) && 'mindestens eine Uhrzeit'], !!to && to < from)}</p>}
      {!!m?.was?.length && <History rows={[...m.was].reverse().map((w) => ({ key: w.until, text: `${short(w.from)} bis ${short(w.until)}: ${M.planText(w)}`, praxis: M.praxisName(p, w.praxis) }))} />}
      {m && <button type="button" className="btn" onClick={() => { edit(p.id, (y) => M.dropMed(y, m.id)); props.onDropped(m); }}><Icon name="trash" size={16} /> Aus dem Plan entfernen</button>}
    </Sheet>
  );
}

/** Verlauf: frühere Angaben mit Datum und Praxis (M11) */
export function History({ rows }: { rows: { key: string; text: string; praxis: string }[] }) {
  return <details className="medset__old"><summary>Verlauf ({rows.length})</summary><ul className="plain">{rows.map((r) => <li key={r.key}>{r.text}{r.praxis ? `, ${r.praxis}` : ''}</li>)}</ul></details>;
}

// ---------------------------------------------------------------- Meine Praxen (M11)
export function PraxenPart({ profile: p }: { profile: D.Profile }) {
  const [open, setOpen] = useState<M.Praxis | 'new' | null>(null); const l = M.praxenOf(p);
  return (
    <section className="medset" aria-label="Meine Praxen" id="arzt-praxen">
      <h3>Meine Praxen</h3>
      <p className="hint hint--left">Jedes Medikament, jeder ärztliche Wert und jede Empfehlung kann die Praxis nennen. Sagt eine andere Praxis später etwas anderes, gilt das Neue und das Alte bleibt mit Datum und Praxis im Verlauf.</p>
      <ul className="rows">{l.map((x) => <li key={x.id} className="row"><button type="button" data-fb="Praxis" onClick={() => setOpen(x)}><span className="row__time"><Icon name="rename" size={16} /></span><span className="row__what"><b>{x.name}</b><small>{[x.fach, x.tel, x.report && 'Bericht festgelegt'].filter(Boolean).join(' · ') || 'ändern'}</small></span></button></li>)}</ul>
      <div className="adds"><button type="button" className="add" onClick={() => setOpen('new')}><Icon name="plus" size={20} /><span><b>Arzt, Praxis oder Institut</b><small>Name, Fachrichtung, freiwillig Telefon und was im Bericht stehen soll</small></span></button></div>
      {open && <PraxisForm profile={p} x={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </section>
  );
}
/** A437: auch aus dem Fenster „Was soll in den Bericht?“ (`onMade`) */
export function PraxisForm({ profile: p, x, onClose, onMade }: { profile: D.Profile; x?: M.Praxis; onClose: () => void; onMade?: (id: string) => void }) {
  const [rep, setRep] = useState(false); const [sure, setSure] = useState(false); const now = x && (M.praxenOf(p).find((y) => y.id === x.id) ?? x);
  const uid = useId(); const [name, setName] = useState(x?.name ?? ''); const [fach, setFach] = useState(x?.fach ?? ''); const [tel, setTel] = useState(x?.tel ?? ''); const [tried, setTried] = useState(false);
  const save = () => { if (!name.trim()) { setTried(true); return; } const id = x?.id ?? D.newId(); edit(p.id, (y) => M.putPraxis(y, { id, name: name.trim(), fach: fach.trim() || undefined, tel: tel.trim() || undefined, ...(now?.report ? { report: now.report } : {}), created: x?.created ?? Date.now() })); onClose(); if (!x) onMade?.(id); };
  return (
    <Sheet title={x ? x.name : 'Arzt, Praxis oder Institut'} place="Praxis" sub={x ? 'Ändern' : 'Neu'} onClose={onClose} foot={<button type="button" className="go" onClick={save}>Speichern</button>}>
      <label className="field" htmlFor={`${uid}-n`}>Name<input id={`${uid}-n`} data-first="" value={name} maxLength={80} placeholder="z. B. Dr. Muster oder Labor Mitte" aria-invalid={tried && !name.trim()} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field" htmlFor={`${uid}-f`}>Fachrichtung (freiwillig)<input id={`${uid}-f`} value={fach} maxLength={60} placeholder="z. B. Hausarzt" onChange={(e) => setFach(e.target.value)} /></label>
      <label className="field" htmlFor={`${uid}-t`}>Telefon (freiwillig)<input id={`${uid}-t`} type="tel" value={tel} maxLength={40} onChange={(e) => setTel(e.target.value)} /></label>
      {tried && !name.trim() && <p className="hint hint--left" role="alert">Bitte einen Namen eintragen.</p>}
      {now && <button type="button" className="btn btn--wide praxis__rep" onClick={() => setRep(true)}><Icon name="docPdf" size={18} /> <span>Was im Bericht stehen soll<small className="soft">{reportLine(p, now) || 'Noch nicht festgelegt – mit der Praxis besprechen und hier speichern'}</small></span></button>}
      {now && rep && <PraxisReportSheet profile={p} x={now} onClose={() => setRep(false)} />}
      {/* A438: seit A437 hängt an der Praxis die gespeicherte Auswahl für den Bericht – deshalb erst nachfragen */}
      {x && !sure && <button type="button" className="btn" onClick={() => setSure(true)}><Icon name="trash" size={16} /> Praxis entfernen …</button>}
      {x && sure && (
        <div className="ask" role="group" aria-label="Praxis entfernen?">
          <p>„{x.name}“ entfernen?{now?.report ? ' Auch die gespeicherte Auswahl für den Bericht ist dann weg.' : ''}</p>
          <button type="button" className="btn" autoFocus onClick={() => setSure(false)}>Behalten</button><button type="button" className="btn" onClick={() => { edit(p.id, (y) => M.dropPraxis(y, x.id)); onClose(); }}>Entfernen</button>
        </div>
      )}
      {x && <p className="hint hint--left">Was schon mit dieser Praxis eingetragen ist, behält ihren Namen.</p>}
    </Sheet>
  );
}

// ---------------------------------------------------------------- Empfehlungen ohne Zahl (M10)
export function RatsPart({ profile: p, today }: { profile: D.Profile; today: string }) {
  const [open, setOpen] = useState<M.Rat | 'new' | null>(null); const l = M.ratsOf(p);
  return (
    <section className="medset" aria-label="Empfehlungen ohne Zahl" id="arzt-rats">
      <h3>Empfehlungen ohne Zahl</h3>
      <p className="hint hint--left">Zum Beispiel „2 Wochen kein Sport“ oder „salzarm essen“. Solange sie gilt, steht sie oben auf der Seite „Tag“.</p>
      <ul className="rows">{l.map((x) => <li key={x.id} className="row"><button type="button" data-fb="Empfehlung ohne Zahl" onClick={() => setOpen(x)}><span className="row__time"><Icon name="rename" size={16} /></span><span className="row__what"><b>{x.text}</b><small>{[`seit ${short(x.from)}`, x.to && `bis ${short(x.to)}`, x.praxis && M.praxisName(p, x.praxis), x.to && x.to < today ? 'beendet' : ''].filter(Boolean).join(' · ')}</small></span></button></li>)}</ul>
      <div className="adds"><button type="button" className="add" onClick={() => setOpen('new')}><Icon name="plus" size={20} /><span><b>Empfehlung</b><small>Freitext mit seit, bis und Praxis</small></span></button></div>
      {open && <RatForm profile={p} today={today} x={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </section>
  );
}
function RatForm({ profile: p, today, x, onClose }: { profile: D.Profile; today: string; x?: M.Rat; onClose: () => void }) {
  const uid = useId(); const [text, setText] = useState(x?.text ?? ''); const [from, setFrom] = useState(x?.from ?? today); const [to, setTo] = useState(x?.to ?? ''); const [praxis, setPraxis] = useState(x?.praxis); const [tried, setTried] = useState(false);
  const bad = !text.trim() || (!!to && to < from);
  const save = () => { if (bad) { setTried(true); return; } edit(p.id, (y) => M.putRat(y, { id: x?.id ?? D.newId(), text: text.trim(), from, to: to || undefined, praxis, created: x?.created ?? Date.now() })); onClose(); };
  return (
    <Sheet title="Empfehlung" place="Empfehlung ohne Zahl" sub={x ? 'Ändern' : 'Neu'} onClose={onClose} foot={<button type="button" className="go" onClick={save}>Speichern</button>}>
      <label className="field" htmlFor={`${uid}-x`}>Was wurde empfohlen?<textarea id={`${uid}-x`} data-first="" rows={3} value={text} maxLength={500} aria-invalid={tried && !text.trim()} onChange={(e) => setText(e.target.value)} /></label>
      <label className="field" htmlFor={`${uid}-f`}>Seit<input id={`${uid}-f`} type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
      <label className="field" htmlFor={`${uid}-t`}>Bis (freiwillig)<input id={`${uid}-t`} type="date" min={from} value={to} aria-invalid={tried && !!to && to < from} onChange={(e) => setTo(e.target.value)} /></label>
      <PraxisPick profile={p} value={praxis} onChange={setPraxis} label="Empfohlen von" />
      {tried && bad && <p className="hint hint--left" role="alert">{!text.trim() ? 'Bitte die Empfehlung eintragen.' : '„Bis“ liegt vor „Seit“.'}</p>}
      {x && <button type="button" className="btn" onClick={() => { edit(p.id, (y) => M.dropRat(y, x.id)); onClose(); }}><Icon name="trash" size={16} /> Empfehlung entfernen</button>}
    </Sheet>
  );
}

// ---------------------------------------------------------------- Seite „Tag“ (M3, M5, M10)
export function RatsDay({ profile: p, day, onOpen }: { profile: D.Profile; day: string; onOpen: () => void }) {
  const l = M.ratsOn(p, day); if (!l.length) return null;
  return (
    <button type="button" className="ratday" data-fb="Ärztliche Empfehlung am Tag" onClick={onOpen} aria-label={`Ärztliche Empfehlung: ${l.map((x) => x.text).join('; ')}. Ärztliche Empfehlungen öffnen`}>
      <Icon name="pulse" size={18} /><span>{l.map((x) => <span key={x.id}><b>{x.text}</b>{(x.to || x.praxis) && <small>{[x.to && `bis ${short(x.to)}`, x.praxis && M.praxisName(p, x.praxis)].filter(Boolean).join(' · ')}</small>}</span>)}</span>
    </button>
  );
}
/**
 * A439: Einnahmen bei Bedarf an diesem Tag, immer in EINER Zeile. Ab der dritten steht vorn „+2“ für die früheren und dahinter die letzte –
 * vorher brach die Zeile um und schob beim Abhaken alles darunter weg (Lehre 304). Aufklappen ist ein eigener Tipp, dann darf die Kachel wachsen.
 */
export const TAKES_SHOWN = 2;
function NeedTakes({ name, takes, onDrop }: { name: string; takes: M.Take[]; onDrop: (t: M.Take) => void }) {
  const [all, setAll] = useState(false); const many = takes.length > TAKES_SHOWN;
  const list = [...takes].sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.created - b.created); const shown = many && !all ? list.slice(-1) : list; const more = list.length - 1;
  return (
    <span className="medday__takes" role="group" aria-label={`${name}: Einnahmen an diesem Tag, ${list.length} insgesamt`}>
      {many && <button type="button" className="chip medday__more" aria-expanded={all} title={all ? 'Nur die letzte zeigen' : 'Frühere Einnahmen zeigen'} aria-label={all ? 'Frühere Einnahmen zuklappen' : `${more} frühere Einnahmen zeigen`} onClick={() => setAll(!all)}>{all ? 'weniger' : `+${more}`}</button>}
      {shown.map((t) => <button key={t.id} type="button" className="chip" aria-label={`Einnahme ${t.time || 'ohne Uhrzeit'} entfernen`} onClick={() => onDrop(t)}>{t.time || 'ohne Zeit'} <Icon name="close" size={12} /></button>)}
    </span>
  );
}
export function MedDay({ profile: p, day, today }: { profile: D.Profile; day: string; today: string }) {
  const l = M.dueOf(p, day); const [note, say] = useNote(); const missed = useRef(false); if (!l.length) return null;
  const clock = new Date(); const nowT = `${String(clock.getHours()).padStart(2, '0')}:${String(clock.getMinutes()).padStart(2, '0')}`;
  const take = (r: M.DueRow) => { const time = day === today ? nowT : (r.slot ?? ''); edit(p.id, (y) => M.takeMed(y, { id: D.newId(), med: r.med.id, day, time, ...(r.slot ? { slot: r.slot } : {}), dose: r.med.dose, created: Date.now() })); say(`Abgehakt: ${r.med.name}`); };
  /** A439: nach „Einnahme entfernen“ bleibt der Fokus in der Kachel – auf der letzten Einnahme, die noch da ist, sonst auf dem Haken. Vorher sprang er auf die Überschrift */
  const toRow = (id: string) => focusSoon(`.medday [data-medrow="${CSS.escape(id)}"] .medday__takes .chip:last-child, .medday [data-medrow="${CSS.escape(id)}"]:not(:has(.medday__takes .chip)) .btn--take`);
  const open = l.some((r) => r.slot && !r.take && (day < today || (day === today && r.slot < nowT)));
  if (open) missed.current = true;
  return (
    <section className="medday" aria-label="Medikamente an diesem Tag" data-fb="Medikamente am Tag">
      {/* A436: Meldung rechts neben der Überschrift – unter der Liste schob sie „Oft genutzt“ für 2 s nach unten, der nächste Tipp traf die falsche Kachel */}
      <div className="medday__head"><h3>Medikamente</h3><p className="medday__said" role="status">{note && <><Icon name="check" size={16} /> <span>{note}</span></>}</p></div>
      <ul className="rows medday__list">
        {l.map((r) => (
          <li key={`${r.med.id}-${r.slot ?? 'b'}`} className="row medday__row" data-medrow={r.med.id} data-slot={r.slot ?? ''}>
            {/* A435 (Enrico 21.12. 07:47 „zu groß … zuviel Platz“, 07:49 „nur einen Haken … wenn genommen, dann soll der Button Orange werden … zweireihig nebeneinander“): halbe Breite, rechts nur der Haken; wann genommen steht klein über dem Namen */}
            <span className="row__what"><small className="medday__when"><span className="row__time">{r.slot ?? 'Bedarf'}</span>{r.med.dose && ` · ${r.med.dose}`}</small>{r.slot && <small className="medday__when medday__state">{r.take?.time ? `um ${r.take.time}` : r.take ? 'genommen' : day < today || (day === today && r.slot < nowT) ? 'nicht abgehakt' : 'noch offen'}</small>}<b>{[r.med.name, r.med.strength].filter(Boolean).join(' ')}</b></span>
            {/* A394 (Enrico 19.12. 12:42 „Warum sind da immer diese zurück Pfeile, oder das Zurück?“): abgehakt bleibt der Haken stehen, nochmal tippen hakt ab; bei Bedarf jede Einnahme als „11:05 ✕“ */}
            {r.take ? <button type="button" className="btn btn--take is-done" aria-pressed="true" title="Genommen – nochmal antippen nimmt den Haken zurück" aria-label={`${r.med.name} ${r.slot}: genommen${r.take.time ? ` um ${r.take.time}` : ''}. Antippen nimmt den Haken zurück`} onClick={() => { edit(p.id, (y) => M.untake(y, r.take!.id)); say(`Haken entfernt: ${r.med.name}`); }}><Icon name="check" size={20} /></button>
              : <button type="button" className={`btn btn--take${r.takes?.length ? ' is-done' : ''}`} aria-pressed={r.slot ? 'false' : undefined} title={r.takes?.length ? 'Noch einmal genommen' : 'Genommen'} aria-label={r.slot ? `${r.med.name} ${r.slot}: genommen` : `${r.med.name}: ${r.takes?.length ? 'noch eine Einnahme eintragen' : 'Einnahme eintragen'}`} onClick={() => take(r)}><Icon name="check" size={20} /></button>}
            {/* A438 (Lehre 304): „um 09:51“ und „nicht abgehakt“ haben oben eine eigene Zeile mit festem Platz; die Zeile für die Einnahmen steht bei Bedarf-Mitteln von Anfang an – kam sie erst mit dem Haken dazu, rutschte alles darunter weg (Lehre 304) */}
            {!r.slot && !r.takes?.length && <small className="medday__takes medday__none">{day === today ? 'heute noch nicht' : 'nicht eingetragen'}</small>}
            {r.takes?.length ? <NeedTakes name={r.med.name} takes={r.takes} onDrop={(t) => { edit(p.id, (y) => M.untake(y, t.id)); toRow(r.med.id); say(`Einnahme ${t.time || ''} entfernt`.replace('  ', ' ')); }} /> : null}
          </li>
        ))}
      </ul>
      {/* A437: einmal gezeigt, bleibt der Hinweis bis zum Schließen – beim letzten Haken rutschte sonst alles darunter hoch */}
      {missed.current && <p className="hint hint--left">{M.NOT_TICKED}</p>}
    </section>
  );
}
