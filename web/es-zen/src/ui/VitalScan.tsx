/**
 * A386 (F-282, Doc A361 Schritt 3, K8): Körperwerte aus einem Screenshot (Apple Health, Uhr, App) oder einem Foto vom Messgerät.
 * Texterkennung nur auf dem Gerät (ui/ocr.ts), das Bild wird weder gespeichert noch verschickt. Gelesenes ist nur ein Vorschlag:
 * jede Zeile „bitte prüfen“, änderbar, abwählbar – eingetragen wird erst mit dem Knopf unten.
 */
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { update } from '../model/store';
import { de, typedNumber } from '../model/units';
import * as V from '../model/vitals';
import { type Found, GEWICHT, type ReadKind, readVitals } from '../model/vitalRead';
import { SHORTCUT_NAME, VITALS_HASH, knownIn, markPending, minuteTaken, readPasted, shortcutUrl, textOfLink } from '../model/vitalLink';
import { Sheet } from './Sheet';
import { type Workout, readWorkouts, stepsText, workoutKnown } from '../model/workoutRead';
import { metOf } from '../model/energy';

/** A394 (E12): Workout aus Health als Bewegung zum Prüfen */
interface MoveRow { id: string; on: boolean; known: boolean; name: string; ref?: string; from: string; min: string; day: string; time: string; line: string }

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
interface Row { id: string; on: boolean; /** A388: steht schon so im Profil */ known: boolean; /** A395: weitere Messung derselben Minute */ same: boolean; kind: ReadKind; text: string; text2: string; when: string; day: string; time: string; line: string }
const nameOf = (k: ReadKind) => (k === 'gewicht' ? 'Gewicht' : V.kindOf(k).name);
const unitOf = (k: ReadKind, mmol?: boolean) => (k === 'gewicht' ? 'kg' : V.unitOf(V.kindOf(k), mmol));

/** Fertiger Wert aus einer Zeile; null = nicht möglich */
function valueOf(r: Row, mmol?: boolean): { v: number; v2?: number } | null {
  const n = typedNumber(r.text, 0.1, 600);
  if (n === null) return null;
  if (r.kind === 'gewicht') return n >= GEWICHT.lo && n <= GEWICHT.hi ? { v: Math.round(n * 10) / 10 } : null;
  const k = V.kindOf(r.kind); const f = V.fit(k, n, mmol);
  if (f === null) return null;
  if (r.kind !== 'rr') return { v: V.fromShown(r.kind, f, mmol) };
  const d = typedNumber(r.text2, V.DIA.lo, V.DIA.hi);
  return d !== null && d < f ? { v: f, v2: Math.round(d) } : null;
}

export const SHORT_BTN = 'Einfügen';
export const HEALTH = 'Werte aus Health';
export const GET_BTN = 'Werte aus Health holen';
/** A388: Kurzbefehl „ES-zen Werte“ starten; beim Zurückkommen öffnet App.tsx „Werte aus Health“ von selbst */
export function runShortcut() { markPending(Date.now()); window.location.href = shortcutUrl(); }

/**
 * A386/A388: „Werte aus Bild“ (Screenshot, Foto) und „Werte aus Health“ (Kurzbefehl, Zwischenablage, Link) – dasselbe Fenster,
 * je nach `health` mit anderen Knöpfen oben. `back`: gerade vom Kurzbefehl zurück, „Einfügen“ ist hervorgehoben.
 */
export function VitalScan(props: { profile: D.Profile; day: string; today: string; /** A387: Text aus einem Link `#werte=…` */ seed?: string; health?: boolean; back?: boolean; onClose: () => void; onSaved: (id: string) => void }) {
  const { profile: p, today } = props; const mmol = p.body?.mmol;
  const shot = useRef<HTMLInputElement>(null); const pick = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [rows, setRows] = useState<Row[]>([]); const [done, setDone] = useState(false);
  const [moves, setMoves] = useState<MoveRow[]>([]); const [stepInfo, setStepInfo] = useState('');
  const [paste, setPaste] = useState<string | null>(null); // Feld zum Einfügen, wenn der Browser die Zwischenablage nicht hergibt
  const show = (found: Found[], from = '') => {
    setDone(false);
    const vit = p.vitals ?? [];
    // A392 (Enrico 19.12. 11:33: Herzfrequenz aus mehreren Tagen stand komplett am heutigen Tag): kein Tag erkannt = Feld leer, nie still der geöffnete Tag
    // A395: je Art und Minute nur eine Messung vorgewählt – weitere derselben Minute (auch schon im Profil) stehen als „gleiche Minute“ da
    setRows(found.map((f) => { const known = !!f.day && knownIn(vit, p.base.weights, f as Found & { day: string }); const same = !known && (!!f.same || minuteTaken(vit, f)); return { id: D.newId(), on: !known && !same, known, same, kind: f.kind, text: de(f.kind === 'gewicht' ? f.v : V.toShown(f.kind, f.v, mmol)), text2: f.v2 === undefined ? '' : String(f.v2), when: f.when ?? '', day: f.day ?? '', time: f.time ?? '', line: `${from}${f.line}` }; }));
    const old = found.filter((f) => !!f.day && knownIn(vit, p.base.weights, f as Found & { day: string })).length;
    return { old, same: found.filter((f) => !(f.day && knownIn(vit, p.base.weights, f as Found & { day: string })) && (f.same || minuteTaken(vit, f))).length };
  };
  // A387: Text vom Kurzbefehl (Zwischenablage, Feld oder Link) – erst das feste Format, sonst wie ein Bild gelesen
  const take = (text: string, how: 'link' | 'paste') => {
    const w = readWorkouts(textOfLink(text) ?? text, today); const sport = w.moves.length + w.steps.length > 0;
    const r = readPasted(text, today); const strict = r.strict || sport; const found = r.strict || !sport ? r.found : []; // A394: mit Workouts nie wie ein Bild lesen
    const { old, same } = show(found, strict ? 'Kurzbefehl: ' : 'Eingefügt: '); const neu = found.length - old - same;
    const mv = w.moves.map((x: Workout): MoveRow => { const known = !!x.day && workoutKnown(p.entries, x as Workout & { day: string }); return { id: D.newId(), on: !known, known, name: x.name, ...(x.ref ? { ref: x.ref } : {}), from: x.from, min: String(x.min), day: x.day ?? '', time: x.time ?? '', line: x.line }; });
    setMoves(mv); setStepInfo(stepsText(w.steps));
    const mOld = mv.filter((x) => x.known).length;
    setPaste(null);
    setMsg(found.length || mv.length ? [found.length ? `${found.length} ${found.length === 1 ? 'Wert' : 'Werte'} ${how === 'link' || strict ? 'vom Kurzbefehl' : 'aus dem Text'}${old || same ? `: ${[`${neu} neu`, old ? `${old} schon eingetragen` : '', same ? `${same} aus derselben Minute` : ''].filter(Boolean).join(', ')} (nicht ausgewählt)` : ''}.` : '', mv.length ? `${mv.length} ${mv.length === 1 ? 'Workout' : 'Workouts'}${mOld ? `: ${mv.length - mOld} neu, ${mOld} schon eingetragen (nicht ausgewählt)` : ''}.` : '', 'Bitte mit Apple Health vergleichen, bevor du einträgst.'].filter(Boolean).join(' ') : sport ? 'Nur Schritte gefunden – sie zählen nicht extra, siehe unten.' : 'In dem Text war kein Wert sicher zu lesen. Jede Zeile braucht Bezeichnung, Wert und Zeit, getrennt mit „;“ – zum Beispiel „Herzfrequenz; 72; 18.12.2026 20:15“.');
  };
  useEffect(() => { if (props.seed) take(props.seed, 'link'); }, [props.seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const fromClip = async () => {
    if (busy) return;
    try { const t = await navigator.clipboard.readText(); if (t.trim()) { take(t, 'paste'); return; } } catch { /* nicht erlaubt: Feld zum Einfügen */ }
    setPaste('');
  };
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file || busy) return;
    setBusy(true); setMsg('Wird gelesen … das dauert beim ersten Mal etwas.');
    try {
      const { readTexts } = await import('./ocr');
      const texts = await Promise.race([readTexts(file), new Promise<never>((_, no) => window.setTimeout(() => no(new Error('Zeit')), 60_000))]);
      const found = readVitals(texts, today);
      show(found);
      setMsg(found.length ? `${found.length} ${found.length === 1 ? 'Wert' : 'Werte'} gefunden. Bitte mit dem Bild vergleichen, bevor du einträgst.` : 'Auf dem Bild war kein Wert sicher zu lesen. Es hilft: Zahl und Bezeichnung zusammen im Bild, gerade, ohne Spiegelung. Du kannst alles auch von Hand eintragen.');
    } catch { setMsg('Das Bild ließ sich nicht lesen. Du kannst alles von Hand eintragen.'); }
    setBusy(false);
  };
  const set = (id: string, x: Partial<Row>) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...x } : r)));
  const chosen = rows.filter((r) => r.on);
  const setMove = (id: string, x: Partial<MoveRow>) => setMoves((l) => l.map((r) => (r.id === id ? { ...r, ...x } : r)));
  const mins = (r: MoveRow) => { const n = typedNumber(r.min, 1, 1440); return n !== null ? Math.round(n) : null; };
  const pickedMoves = moves.filter((r) => r.on); const badMove = (r: MoveRow) => mins(r) === null || !r.day || r.day > today;
  const bad = chosen.some((r) => valueOf(r, mmol) === null || !r.day || r.day > today) || pickedMoves.some(badMove);
  const save = () => {
    if (done || bad || !(chosen.length + pickedMoves.length)) return;
    let last = '';
    // A394 (E12): Workouts werden Bewegungseinträge – sie zählen dann mit MET wie von Hand eingetragen
    for (const r of pickedMoves) update((st) => D.putEntry(st, p.id, { id: D.newId(), day: r.day, cat: 'bewegung', name: r.name, ...(r.ref ? { ref: r.ref } : {}), unit: 'min', amount: mins(r)!, time: r.time, note: 'aus Apple Health', created: Date.now() }));
    if (!chosen.length) { setDone(true); window.setTimeout(() => props.onSaved(''), 450); return; }
    edit(p.id, (y) => {
      let q = y;
      for (const r of chosen) {
        const val = valueOf(r, mmol)!;
        if (r.kind === 'gewicht') { q = { ...q, base: D.setWeight(q.base, r.day, val.v) }; continue; }
        last = D.newId();
        q = V.putVital(q, { id: last, day: r.day, time: r.time, kind: r.kind, v: val.v, ...(val.v2 !== undefined ? { v2: val.v2 } : {}), ...(r.when ? { when: r.when } : {}), created: Date.now() });
      }
      // Was gelesen wurde, bekommt seine Kachel, falls sie noch fehlt
      const shown = V.shownKinds(q); const add = chosen.map((r) => r.kind).filter((k) => !shown.includes(k));
      return add.length ? { ...q, body: { ...q.body, kinds: [...shown, ...new Set(add)] } } : q;
    });
    setDone(true); window.setTimeout(() => props.onSaved(last), 450);
  };
  const n = chosen.length + pickedMoves.length;
  return (
    <Sheet place={props.health ? HEALTH : 'Werte aus Bild'} title={props.health ? HEALTH : 'Werte aus Bild'} sub={props.health ? `Vom Kurzbefehl „${SHORTCUT_NAME}“ auf dem iPhone` : 'Screenshot oder Foto vom Messgerät'} onClose={props.onClose}
      foot={rows.length + moves.length > 0 && <button type="button" className="go" aria-disabled={bad || !n} onClick={save}>{done ? 'Eingetragen ✓' : n ? `${n} ${n === 1 ? 'Eintrag' : 'Einträge'} eintragen` : 'Nichts ausgewählt'}</button>}>
      <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void read(e)} />
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => void read(e)} />
      {props.health ? (
        <div className="adds vitread__health" role="group" aria-label={HEALTH}>
          {props.back && !rows.length && <p className="looked vitread__back" role="status">Zurück vom Kurzbefehl. Die Werte liegen in der Zwischenablage – tippe auf „{SHORT_BTN}“.</p>}
          <button type="button" className={`btn btn--wide vitread__short${props.back && !rows.length ? ' is-next' : ''}`} autoFocus={props.back} onClick={() => void fromClip()}><Icon name="copy" size={18} /> {SHORT_BTN}<small className="soft">Werte aus der Zwischenablage lesen</small></button>
          <button type="button" className="add vitread__get" onClick={runShortcut}><Icon name="pulse" size={22} /><span><b>{GET_BTN}</b><small>Startet den Kurzbefehl „{SHORTCUT_NAME}“. Danach oben links mit „◀ ES-zen“ zurück und „{SHORT_BTN}“ tippen.</small></span></button>
        </div>
      ) : (
        <div className="adds vitread__pick" role="group" aria-label="Bild wählen">
          <button type="button" className="add" aria-busy={busy} onClick={() => !busy && pick.current?.click()}><Icon name="image" size={22} /><span><b>{busy ? 'Wird gelesen …' : 'Screenshot oder Bild wählen'}</b><small>Zum Beispiel aus Apple Health: Wert mit Bezeichnung und Uhrzeit im Bild</small></span></button>
          <button type="button" className="btn btn--wide" onClick={() => !busy && shot.current?.click()}><Icon name="catPhoto" size={18} /> Messgerät fotografieren</button>
        </div>
      )}
      {paste !== null && (
        <div className="vitread__paste">
          {/* A394 (Enrico 19.12. 12:44, Bildschirmfoto: Beispieltext im Feld sah wie echte Werte aus, „wie speichert er das jetzt?“): klare Anleitung, beim Einsetzen sofort lesen */}
          <p className="hint hint--left" role="status">Der Browser hat die Zwischenablage nicht freigegeben. Tippe ins Feld und setze den Text ein (iPhone: Finger kurz halten › „Einsetzen“, am Rechner: ⌘V oder Strg+V) – ES-zen liest dann sofort.</p>
          <label className="field">Hier einsetzen<textarea rows={3} autoFocus value={paste} placeholder="Finger halten › Einsetzen" onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t.trim()) { e.preventDefault(); take(t, 'paste'); } }} onChange={(e) => setPaste(e.target.value)} /></label>
          <button type="button" className="btn btn--wide" aria-disabled={!paste.trim()} onClick={() => paste.trim() && take(paste, 'paste')}><Icon name="check" size={18} /> Werte lesen</button>
        </div>
      )}
      <p className="looked" role="status">{msg}</p>
      {rows.some((r) => !r.day) && <div className="vitread__noday" role="group" aria-label="Werte ohne Tag">
        <p className="hint hint--left" role="alert">Bei {rows.filter((r) => !r.day).length === 1 ? '1 Wert' : `${rows.filter((r) => !r.day).length} Werten`} steht kein Tag dabei. Bitte in Apple Health nachsehen und den Tag eintragen – ES-zen rät ihn nicht.</p>
        <button type="button" className="btn" onClick={() => setRows((l) => l.map((r) => (r.day ? r : { ...r, day: props.day })))}><Icon name="catCalendar" size={18} /> Alle ohne Tag: {D.dayName(props.day, today)}</button>
      </div>}
      {rows.length > 0 && (
        <ul className="vitread" aria-label="Gefundene Werte">
          {rows.map((r) => {
            const k = r.kind; const val = valueOf(r, mmol); const wrong = r.on && (val === null || !r.day || r.day > today);
            const opts = k === 'gewicht' ? [] : V.kindOf(k).when;
            const rate = r.on && val && k !== 'gewicht' ? V.ratingWord(V.rate(p, { kind: k, v: val.v, v2: val.v2, when: r.when || undefined })) : '';
            const hasW = k === 'gewicht' && p.base.weights.some((w) => w.day === r.day);
            return (
              <li key={r.id} className={`vitread__row is-check${r.known || r.same ? ' is-known' : ''}`} data-fb="Wert aus Bild" role="group" aria-label={nameOf(k)}>
                <label className="check"><input type="checkbox" checked={r.on} onChange={(e) => set(r.id, { on: e.target.checked })} /> <b>{nameOf(k)}</b><em>{r.known ? ' schon eingetragen' : r.same ? ` gleiche Minute${r.time ? ` (${r.time})` : ''}` : ' bitte prüfen'}</em></label>
                <div className="nutri">
                  <label className="field">{k === 'rr' ? 'Oberer Wert' : unitOf(k, mmol)}<input inputMode="decimal" autoComplete="off" value={r.text} aria-invalid={wrong} onChange={(e) => set(r.id, { text: e.target.value })} /></label>
                  {k === 'rr' && <label className="field">Unterer Wert<input inputMode="decimal" autoComplete="off" value={r.text2} aria-invalid={wrong} onChange={(e) => set(r.id, { text2: e.target.value })} /></label>}
                  <label className="field">Tag<input type="date" max={today} value={r.day} aria-invalid={r.on && (!r.day || r.day > today)} onChange={(e) => set(r.id, { day: e.target.value })} /></label>
                  {k !== 'gewicht' && <label className="field">Uhrzeit<input type="time" value={r.time} onChange={(e) => set(r.id, { time: e.target.value })} /></label>}
                </div>
                {opts.length > 0 && <div className="movevit__when" role="group" aria-label={`${nameOf(k)}: wann gemessen?`}><span className="soft">Wann gemessen?</span>{opts.map((w) => <button key={w} type="button" className="chip" aria-pressed={r.when === w} onClick={() => set(r.id, { when: r.when === w ? '' : w })}>{w}</button>)}</div>}
                <p className="hint hint--left">{/^(Kurzbefehl|Eingefügt): /.test(r.line) ? 'Aus' : 'Gelesen aus'}: „{r.line.replace(/^(Kurzbefehl|Eingefügt): /, '')}“{rate ? ` · ${rate}` : ''}{hasW ? ' · ersetzt das Gewicht an diesem Tag' : ''}</p>
                {wrong && <p className="err" role="alert">Bitte prüfen: Dieser Wert oder Tag ist nicht möglich.</p>}
              </li>
            );
          })}
        </ul>
      )}
      {moves.length > 0 && (
        <ul className="vitread vitread--moves" aria-label="Workouts aus Health">
          {moves.map((r) => {
            const m = metOf({ name: r.name, ref: r.ref }); const counts = Array.isArray(m); const wrong = r.on && badMove(r);
            return (
              <li key={r.id} className={`vitread__row is-check${r.known ? ' is-known' : ''}`} data-fb="Workout aus Health" role="group" aria-label={`Workout ${r.name}`}>
                <label className="check"><input type="checkbox" checked={r.on} onChange={(e) => setMove(r.id, { on: e.target.checked })} /> <b>{r.name}</b><em>{r.known ? ' schon eingetragen' : ' bitte prüfen'}</em></label>
                <div className="nutri">
                  <label className="field">Minuten<input inputMode="numeric" autoComplete="off" value={r.min} aria-invalid={r.on && mins(r) === null} onChange={(e) => setMove(r.id, { min: e.target.value })} /></label>
                  <label className="field">Tag<input type="date" max={today} value={r.day} aria-invalid={r.on && (!r.day || r.day > today)} onChange={(e) => setMove(r.id, { day: e.target.value })} /></label>
                  <label className="field">Beginn<input type="time" value={r.time} onChange={(e) => setMove(r.id, { time: e.target.value })} /></label>
                </div>
                <p className="hint hint--left">Aus: „{r.line}“{r.from !== r.name ? ` · in Health „${r.from}“` : ''} · {counts ? 'zählt beim Energieziel mit' : 'zählt beim Energieziel nicht mit: kein Wert im Compendium'}</p>
                {wrong && <p className="err" role="alert">Bitte prüfen: Minuten oder Tag fehlen oder sind nicht möglich.</p>}
              </li>
            );
          })}
        </ul>
      )}
      {stepInfo && <p className="hint hint--left vitread__steps">{stepInfo}</p>}
      {rows.length + moves.length > 0 && !done && <p className="hint hint--left vitread__save">Prüfen, Haken setzen oder wegnehmen – gespeichert wird mit dem Knopf ganz unten.</p>}
      <p className="hint hint--left">ES-zen liest Bild und Text nur auf diesem Gerät und speichert sie erst, wenn du unten tippst. Ohne „Wann gemessen?“ gibt es keine Einordnung. Was nicht dabei ist, trägst du an der Kachel von Hand ein.</p>
    </Sheet>
  );
}

// ---------------------------------------------------------------- A387: Link `#werte=…` vom Kurzbefehl
/**
 * Öffnet der Kurzbefehl ES-zen mit `#werte=…`, landet das in Safari. Die Adresse samt Werten wird sofort aus der Adresszeile
 * genommen (`replaceState`); ob Safari sie in seinem Verlauf behält, liegt nicht bei ES-zen (Datenschutz nennt das). Gibt es hier ein Profil, öffnet sich „Werte aus Bild“
 * mit den Zeilen „bitte prüfen“. Sonst (Safari und die App vom Home-Bildschirm haben auf iPhone/iPad getrennte Speicher, KT4):
 * Link kopieren und in der App oben „Werte aus Health“ › „Einfügen“ (A388). Nichts geht ins Netz.
 */
export function useVitalLink(): [string | null, () => void] {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      if (!location.hash.startsWith(`#${VITALS_HASH}=`)) return;
      const t = textOfLink(location.hash);
      history.replaceState(null, '', location.pathname + location.search);
      if (t) setV(t);
    };
    read(); window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return [v, () => setV(null)];
}
export const VITAL_TO_APP = 'In meine ES-zen-App übernehmen';
export function VitalLinkSheet(props: { text: string; onClose: () => void }) {
  const [copied, setCopied] = useState('');
  const link = `${location.origin}${location.pathname}#${VITALS_HASH}=${encodeURIComponent(props.text)}`;
  const toApp = async () => { try { await navigator.clipboard.writeText(link); setCopied('ok'); } catch { setCopied('Kopieren ging in diesem Browser nicht.'); } };
  return (
    <Sheet place="Werte vom Kurzbefehl" title="Werte vom Kurzbefehl" sub="Noch nichts eingetragen" onClose={props.onClose}>
      <p className="hint hint--left sharenote" role="note"><Icon name="lock" size={16} /> Hier gibt es noch kein Profil. Auf iPhone und iPad hat die App vom Home-Bildschirm einen eigenen Speicher – deine Werte gehören dorthin.</p>
      <button type="button" className="shoot" autoFocus data-fb="Werte-Link: App" onClick={() => void toApp()}><Icon name="copy" size={26} /><span><b>{VITAL_TO_APP}</b><small>Kopiert die Werte, damit du sie in der App einfügen kannst</small></span></button>
      <ol className="steps" aria-label="So geht es weiter">
        <li data-done={copied === 'ok' || undefined}><b>1</b> <span>Werte kopieren{copied === 'ok' ? ' ✓' : ''}</span></li>
        <li><b>2</b> <span>ES-zen vom Home-Bildschirm öffnen › oben „{HEALTH}“ › „{SHORT_BTN}“</span></li>
      </ol>
      {copied && copied !== 'ok' && <p className="took" role="status">{copied}</p>}
      <p className="hint hint--left soft">Tipp: Lässt der Kurzbefehl die Werte gleich kopieren, statt ES-zen in Safari zu öffnen, entfällt dieser Umweg.</p>
      <button type="button" className="btn btn--wide btn--quiet" onClick={props.onClose}><Icon name="close" size={18} /> Schließen</button>
    </Sheet>
  );
}

/** A388: Knopf ganz oben auf jeder Seite, neben „Synchronisieren“ und „Strichcode“ */
export function HealthBar(props: { onOpen: () => void }) {
  return (
    <div className="syncbar scanbar healthbar" data-fb="Werte aus Health übergeordnet">
      <button type="button" className="btn" onClick={props.onOpen}><Icon name="pulse" size={20} /> {HEALTH}</button>
      <p>Puls und Blutsauerstoff vom Kurzbefehl – prüfen, dann eintragen</p>
    </div>
  );
}
