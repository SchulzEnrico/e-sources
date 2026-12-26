/** A361 (F-282, K1–K9): Bereich „Körper“ – Kacheln, Eintragen mit Einordnung und Quelle, Einstellungen; dazu Körperwerte bei einer Bewegung. */
import { useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as O from '../model/often';
import { update } from '../model/store';
import { isCalm, mlOf } from '../model/stats';
import { de, typedNumber } from '../model/units';
import * as V from '../model/vitals';
import { Clock } from './EntrySheet';
import { GrowText } from './GrowText';
import { PinMark, pinSay } from './Often';
import { useHold } from './TileMenu';
import { Chips, Sheet } from './Sheet';
import { Wheel } from './Wheel';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const setBody = (id: string, b: Partial<V.Body>) => edit(id, (p) => { const body = Object.fromEntries(Object.entries({ ...p.body, ...b }).filter(([, v]) => v !== undefined)) as V.Body; return { ...p, body: Object.keys(body).length ? body : undefined }; });
const when = (d: string, today: string) => (d === today ? 'heute' : D.dayName(d, today, false));

export function BodyTiles(props: { profile: D.Profile; today: string; day: string; onOpen: (k: V.VitalId | 'gewicht') => void; onSetup: () => void; /** A375 (M8): Medikamente und ärztliche Empfehlungen */ onArzt?: () => void; /** A386: Werte aus Screenshot oder Foto */ onScan?: () => void; /** A388: Werte aus Health (Kurzbefehl), auf gleicher Ebene */ onHealth?: () => void; /** A427: Kachel-Menü (lange drücken, Rechtsklick) */ onMenu?: (k: V.VitalId | 'gewicht') => void }) {
  const { profile: p, today } = props;
  const last = (k: V.VitalId | 'gewicht'): string => {
    if (k === 'gewicht') { const w = p.base.weights.at(-1); return w ? `${de(w.kg)} kg, ${when(w.day, today)}` : ''; }
    const x = V.lastVital(p, k); return x ? `${V.vitalText(x, p.body?.mmol)}, ${when(x.day, today)}` : '';
  };
  const list = V.shownKinds(p);
  return (
    <>
      <div className="tiles tiles--body" role="group" aria-label="Kacheln Körper">
        {list.map((k) => <BodyTile key={k} k={k} on={O.isPinned(p, `v:${k}`)} last={last(k)} onOpen={() => props.onOpen(k)} onMenu={props.onMenu && (() => props.onMenu!(k))} />)}
      </div>
      {!list.length && <p className="hint">Wähle unten aus, welche Werte du messen kannst.</p>}
      <div className="adds" role="group" aria-label="Körperwerte einstellen">
        {props.onArzt && <button type="button" className="add" onClick={props.onArzt}><Icon name="catHealth" size={22} /><span><b>Medikamente und ärztliche Empfehlungen</b><small>Einnahmeplan, Praxen, Werte und Empfehlungen</small></span></button>}
        {props.onHealth && <button type="button" className="add" onClick={props.onHealth}><Icon name="pulse" size={22} /><span><b>Werte aus Health</b><small>Puls und Blutsauerstoff vom Kurzbefehl „ES-zen-Werte“</small></span></button>}
        {props.onScan && <button type="button" className="add" onClick={props.onScan}><Icon name="image" size={22} /><span><b>Werte aus Bild</b><small>Screenshot aus Apple Health oder Foto vom Messgerät</small></span></button>}
        <button type="button" className="add" onClick={props.onSetup}><Icon name="pulse" size={22} /><span><b>Werte auswählen</b><small>Blutdruck, Temperatur, Blutzucker und mehr, dazu eigene Grenzen</small></span></button>
      </div>
    </>
  );
}

function BodyTile(props: { k: V.VitalId | 'gewicht'; on: boolean; last: string; onOpen: () => void; onMenu?: () => void }) {
  const hold = useHold(props.onMenu, props.onOpen);
  return <button type="button" className="tile" data-fb="Kachel Körper" {...hold}>{bodyName(props.k)}<small>{props.last || 'noch kein Wert'}</small><PinMark on={props.on} />{props.on && <span className="sr">{pinSay(true)}</span>}</button>;
}
export const bodyName = (k: V.VitalId | 'gewicht'): string => (k === 'gewicht' ? 'Gewicht' : V.kindOf(k).name);

/** Wert einordnen: Text, Quelle und immer der Hinweis auf die Praxis (K6) */
function Rated(props: { r: V.Rating | null; kind: V.Kind; hidden: string }) {
  const { r, kind } = props;
  return (
    <div className={r ? `rated rated--${r.level}` : 'rated'} role="status">
      {r ? <><p><b>{r.level === 'ok' ? 'Üblich' : r.own ? 'Deine Grenze' : r.level === 'far' ? 'Bitte beachten' : 'Zum Beobachten'}</b> {r.text}</p>
        {!r.own && <p className="hint hint--left">Üblicher Bereich für Erwachsene nach: <a href={kind.source.url} target="_blank" rel="noreferrer">{kind.source.name}</a>. Das ersetzt keine Ärztin und keinen Arzt. Was für dich gilt, weiß deine Praxis.</p>}</>
        : <p className="hint hint--left">{props.hidden}</p>}
    </div>
  );
}

export function VitalSheet(props: { profile: D.Profile; kind: V.VitalId; vital?: V.Vital; day: string; today: string; onClose: () => void; onSaved: (id: string) => void; onDeleted: (x: V.Vital) => void }) {
  const { profile: p, vital: x } = props;
  const k = V.kindOf(props.kind); const mmol = p.body?.mmol; const day = x?.day ?? props.day;
  const last = useMemo(() => x ?? V.lastVital(p, k.id), []); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useMemo(() => V.stepsOf(k, mmol), [k, mmol]);
  const [v, setV] = useState(() => V.fit(k, V.toShown(k.id, last?.v ?? k.start, mmol), mmol) ?? steps[0]!);
  const [v2, setV2] = useState(last?.v2 ?? V.DIA.start);
  const [at, setAt] = useState(x?.when ?? (last?.when && k.when.includes(last.when) ? last.when : k.when[0] ?? ''));
  const [time, setTime] = useState(x?.time || D.clock(new Date())); const [timed, setTimed] = useState(!!x?.time || (!x && day === props.today));
  const [note, setNote] = useState(x?.note ?? ''); const [done, setDone] = useState(false);
  const raw = V.fromShown(k.id, v, mmol);
  const bad = k.id === 'rr' && v2 >= v;
  const now: Pick<V.Vital, 'kind' | 'v' | 'v2' | 'when'> = { kind: k.id, v: raw, ...(k.id === 'rr' ? { v2 } : {}), ...(at ? { when: at } : {}) };
  const save = () => {
    if (done || bad) return;
    const id = x?.id ?? D.newId();
    edit(p.id, (y) => V.putVital(y, { id, day, created: x?.created ?? Date.now(), ...(x?.entry ? { entry: x.entry } : {}), ...now, time: timed ? time : '', ...(note.trim() ? { note } : {}) }));
    setDone(true); window.setTimeout(() => props.onSaved(id), 450);
  };
  const type = (max: number, text: string, set: (n: number) => void) => ({ max, now: text, done: set });
  return (
    <Sheet place={x ? 'Körperwert ändern' : 'Körperwert eintragen'} title={k.name} sub={`${x ? 'Wert ändern' : 'Eintragen'} · ${D.dayName(day, props.today)}`} onClose={props.onClose}
      foot={<button type="button" className="go" aria-disabled={bad} onClick={save}>{done ? (x ? 'Gespeichert ✓' : 'Eingetragen ✓') : x ? 'Speichern' : 'Eintragen'}</button>}>
      <div className={k.id === 'rr' ? 'wheels wheels--rr' : 'wheels wheels--one'}>
        <Wheel autoFocus label={k.id === 'rr' ? 'Oberer Wert' : V.unitOf(k, mmol)} values={steps} value={v} format={de} onChange={setV} type={type(steps.at(-1)!, de(v), (n) => { const f = V.fit(k, n, mmol); if (f !== null) setV(f); })} />
        {k.id === 'rr' && <Wheel label="Unterer Wert" values={DIAS} value={v2} format={de} onChange={setV2} type={type(V.DIA.hi, de(v2), (n) => { if (n >= V.DIA.lo) setV2(Math.round(n)); })} />}
      </div>
      <p className="hint">{V.vitalText(now as V.Vital, mmol)} – drehen oder in der Mitte antippen und tippen</p>
      {bad && <p className="err" role="alert">Der obere Wert muss größer sein als der untere.</p>}
      {k.when.length > 0 && <Chips label="Wann gemessen?" options={k.when} value={at} onChange={(t) => t && setAt(t)} />}
      {!bad && <Rated r={V.rate(p, now)} kind={k} hidden={p.body?.plain ? 'Die Einordnung ist ausgeschaltet.' : k.rest.length && !k.rest.includes(at) ? `Eine Einordnung gibt es nur für Werte „${k.rest[0]}“.` : 'Für unter 19-Jährige gibt es hier keine Einordnung.'} />}
      {timed ? <><div className="wheels wheels--time"><Clock name="" value={time} onChange={setTime} /></div><p className="hint">Uhrzeit: {time} <button type="button" className="link" onClick={() => setTimed(false)}>ohne Uhrzeit</button></p></> : <p className="hint">Ohne Uhrzeit <button type="button" className="link" onClick={() => setTimed(true)}>Uhrzeit angeben</button></p>}
      <GrowText label="Notiz (wenn du magst)" value={note} onChange={setNote} rows={1} />
      <p className="hint hint--left">Woher der Wert kommt: {k.from}.</p>
      {x && <button data-del="" type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => V.dropVital(y, x.id)); props.onDeleted(x); }}>Wert löschen</button>}
    </Sheet>
  );
}
const DIAS = Array.from({ length: V.DIA.hi - V.DIA.lo + 1 }, (_, i) => V.DIA.lo + i);

const HOURS: [number, string][] = [[60, '1 Std.'], [120, '2 Std.'], [180, '3 Std.'], [240, '4 Std.'], [360, '6 Std.']];
export function BodySetup(props: { profile: D.Profile; onClose: () => void }) {
  const { profile: p } = props; const b = p.body ?? {}; const shown = V.shownKinds(p);
  const all: { id: V.VitalId | 'gewicht'; name: string; from: string }[] = [...V.KINDS, { id: 'gewicht', name: 'Gewicht', from: 'Waage' }];
  const flip = (id: V.VitalId | 'gewicht') => setBody(p.id, { kinds: all.map((k) => k.id).filter((k) => (k === id ? !shown.includes(k) : shown.includes(k))) });
  const limit = (id: V.VitalId, part: Partial<V.Limit>) => { const l = Object.fromEntries(Object.entries({ ...b.limits?.[id], ...part }).filter(([, v]) => v !== undefined && v !== '')) as V.Limit; const limits = { ...b.limits, [id]: l }; if (!Object.keys(l).length) delete limits[id]; setBody(p.id, { limits: Object.keys(limits).length ? limits : undefined }); };
  return (
    <Sheet title="Körperwerte einstellen" sub="Was du misst und wie ES-zen damit umgeht" onClose={props.onClose}>
      <fieldset className="choices"><legend>Welche Werte kannst du messen?</legend>
        {all.map((k) => <button key={k.id} type="button" className="pick" aria-pressed={shown.includes(k.id)} onClick={() => flip(k.id)}><span>{k.name}<small>{k.from}</small></span>{shown.includes(k.id) && <Icon name="check" size={18} />}</button>)}
      </fieldset>
      <label className="check"><input type="checkbox" checked={!b.plain} onChange={(e) => setBody(p.id, { plain: e.target.checked ? undefined : true })} /> Werte nach offiziellen Richtwerten einordnen</label>
      <p className="hint hint--left">Nur für Werte in Ruhe und nur für Erwachsene, immer mit Quelle. Das Gewicht ordnet ES-zen nie ein. Es ersetzt keine Ärztin und keinen Arzt.</p>
      {shown.includes('zucker') && <Chips label="Blutzucker in" options={['mg/dl', 'mmol/l']} value={b.mmol ? 'mmol/l' : 'mg/dl'} onChange={(v) => v && setBody(p.id, { mmol: v === 'mmol/l' ? true : undefined })} />}
      <details className="more"><summary>Eigene Grenzen</summary>
        <p className="hint hint--left">Trag hier nur ein, was du mit deiner Ärztin oder deinem Arzt festgelegt hast. Dann gelten diese Grenzen statt der Richtwerte.</p>
        {V.KINDS.filter((k) => shown.includes(k.id)).map((k) => <Limits key={`${k.id}${b.mmol ? 'm' : ''}`} kind={k} mmol={b.mmol} value={b.limits?.[k.id] ?? {}} onChange={(x) => limit(k.id, x)} />)}
      </details>
      <details className="more"><summary>Essen und Bewegung verbinden</summary>
        <Chips label="Als „davor“ zählt" options={HOURS.map(([, n]) => n)} value={HOURS.find(([m]) => m === (b.before ?? V.BEFORE))?.[1] ?? ''} onChange={(v) => v && setBody(p.id, { before: HOURS.find(([, n]) => n === v)![0] })} />
        <Chips label="Als „danach“ zählt" options={HOURS.map(([, n]) => n)} value={HOURS.find(([m]) => m === (b.after ?? V.AFTER))?.[1] ?? ''} onChange={(v) => v && setBody(p.id, { after: HOURS.find(([, n]) => n === v)![0] })} />
        <label className="check"><input type="checkbox" checked={!b.quiet} onChange={(e) => setBody(p.id, { quiet: e.target.checked ? undefined : true })} /> Einmal am Tag nachfragen, wenn Bewegung, aber keine Mahlzeit eingetragen ist</label>
      </details>
    </Sheet>
  );
}
function Limits(props: { kind: V.Kind; mmol?: boolean; value: V.Limit; onChange: (x: Partial<V.Limit>) => void }) {
  const { kind: k, mmol, value } = props; const rr = k.id === 'rr';
  const show = (n: number | undefined) => (n === undefined ? '' : de(V.toShown(k.id, n, mmol)));
  const [t, setT] = useState<Record<string, string>>({ lo: show(value.lo), hi: show(value.hi), lo2: show(value.lo2), hi2: show(value.hi2) });
  const read = (key: string, s: string): number | null => { const n = typedNumber(s, 0.1, 600); if (n === null) return null; if (key.endsWith('2')) return n >= V.DIA.lo && n <= V.DIA.hi ? Math.round(n) : null; const f = V.fit(k, n, mmol); return f === null ? null : V.fromShown(k.id, f, mmol); };
  const field = (key: 'lo' | 'hi' | 'lo2' | 'hi2', label: string) => { const bad = !!t[key]!.trim() && read(key, t[key]!) === null; return <label className="field">{label}<input inputMode="decimal" autoComplete="off" value={t[key]} aria-invalid={bad} placeholder="keine" onChange={(e) => { const s = e.target.value; setT({ ...t, [key]: s }); if (!s.trim()) props.onChange({ [key]: undefined }); else { const n = read(key, s); if (n !== null) props.onChange({ [key]: n }); } }} /></label>; };
  return (
    <fieldset className="limits"><legend>{k.name} ({V.unitOf(k, mmol)})</legend>
      <div className="nutri">{field('lo', rr ? 'Oberer Wert nicht unter' : 'Nicht unter')}{field('hi', rr ? 'Oberer Wert nicht über' : 'Nicht über')}{rr && field('lo2', 'Unterer Wert nicht unter')}{rr && field('hi2', 'Unterer Wert nicht über')}</div>
      <label className="field">Was dann dastehen soll<input value={value.say ?? ''} autoComplete="off" placeholder="z. B. Praxis anrufen" onChange={(e) => props.onChange({ say: e.target.value || undefined })} /></label>
    </fieldset>
  );
}

// ---------------------------------------------------------------- bei einer Bewegung (K4: „auch im Bereich Bewegung“)
export interface Extra { kind: V.VitalId; text: string; text2: string; when: string }
const MOVE = { davor: 'in Ruhe', dabei: 'bei Bewegung', danach: 'danach' } as const;
/** Fertige Werte aus den Feldern; null, wenn etwas nicht lesbar ist */
export function readExtras(l: Extra[], mmol?: boolean): Pick<V.Vital, 'kind' | 'v' | 'v2' | 'when'>[] | null {
  const out: Pick<V.Vital, 'kind' | 'v' | 'v2' | 'when'>[] = [];
  for (const x of l) {
    if (!x.text.trim() && !x.text2.trim()) continue;
    const k = V.kindOf(x.kind); const n = typedNumber(x.text, 0.1, 600); const v = n === null ? null : V.fit(k, n, mmol);
    const d = x.kind === 'rr' ? typedNumber(x.text2, V.DIA.lo, V.DIA.hi) : null;
    if (v === null || (x.kind === 'rr' && (d === null || d >= v))) return null;
    out.push({ kind: x.kind, v: V.fromShown(x.kind, v, mmol), ...(d !== null ? { v2: Math.round(d) } : {}), ...(x.when ? { when: x.when } : {}) });
  }
  return out;
}
export function MoveVitals(props: { profile: D.Profile; entry?: D.Entry; list: Extra[]; onChange: (l: Extra[]) => void }) {
  const { profile: p, list } = props; const mmol = p.body?.mmol;
  const kinds = V.shownKinds(p).filter((k): k is V.VitalId => k !== 'gewicht'); if (!kinds.length) return null;
  const mine = props.entry ? (p.vitals ?? []).filter((x) => x.entry === props.entry!.id) : [];
  const set = (i: number, x: Partial<Extra>) => props.onChange(list.map((y, j) => (j === i ? { ...y, ...x } : y)));
  return (
    <fieldset className="chips movevit"><legend>Körperwerte dazu (wenn du magst)</legend>
      {mine.map((x) => <p key={x.id} className="fact">{V.vitalLine({ ...x, time: '' }, mmol, false)}</p>)}
      {list.map((x, i) => {
        const k = V.kindOf(x.kind); const bad = !!(x.text.trim() || x.text2.trim()) && readExtras([x], mmol) === null;
        const stops = (Object.entries(MOVE) as [string, string][]).filter(([, w]) => k.when.includes(w));
        return (
          <div key={i} className="movevit__one" role="group" aria-label={k.name}>
            <label className="field">{k.name} ({x.kind === 'rr' ? 'oberer Wert' : V.unitOf(k, mmol)})<input data-new={i === list.length - 1 ? '' : undefined} inputMode="decimal" autoComplete="off" value={x.text} aria-invalid={bad} onChange={(e) => set(i, { text: e.target.value })} /></label>
            {x.kind === 'rr' && <label className="field">unterer Wert<input inputMode="decimal" autoComplete="off" value={x.text2} aria-invalid={bad} onChange={(e) => set(i, { text2: e.target.value })} /></label>}
            <button type="button" className="round" aria-label={`${k.name} entfernen`} title="Entfernen" onClick={() => props.onChange(list.filter((_, j) => j !== i))}><Icon name="close" size={16} /></button>
            {stops.length > 1 && <div className="movevit__when" role="group" aria-label={`${k.name}: wann gemessen?`}>{stops.map(([n, w]) => <button key={n} type="button" className="chip" aria-pressed={x.when === w} onClick={() => set(i, { when: w })}>{n}</button>)}</div>}
            {bad && <p className="err" role="alert">Bitte prüfen: Dieser Wert ist nicht möglich.</p>}
          </div>
        );
      })}
      <div className="movevit__add">{kinds.map((id) => { const k = V.kindOf(id); return <button key={id} type="button" className="chip" onClick={() => props.onChange([...list, { kind: id, text: '', text2: '', when: k.when.includes('bei Bewegung') ? 'bei Bewegung' : k.when.includes('danach') ? 'danach' : '' }])}><Icon name="plus" size={14} />{k.name}</button>; })}</div>
    </fieldset>
  );
}
/** Was rund um die Bewegung gegessen und getrunken wurde (Weg A) */
export const aroundLines = (s: D.State, p: D.Profile, e: D.Entry): string[] => { const a = V.around(p, e, (x) => mlOf(s, x)); return a ? V.aroundText(a) : []; };
export function AroundNote(props: { state: D.State; profile: D.Profile; entry: D.Entry }) {
  const l = aroundLines(props.state, props.profile, props.entry);
  return l.length > 0 && <span className="around" data-fb="Davor und danach">{l.map((t) => <small key={t}>{t}</small>)}</span>;
}
/** K3: Bewegung, aber keine Mahlzeit – eine Frage, keine Behauptung */
export function FedAsk(props: { profile: D.Profile; today: string; onEat: () => void }) {
  const { profile: p, today } = props; const m = V.unfed(p, today, isCalm);
  if (!m) return null;
  return (
    <div className="fedask" role="note" data-fb="Frage nach der Mahlzeit">
      <p>Heute stehen {de(m)} Minuten Bewegung und noch keine Mahlzeit. Hast du etwas gegessen und es nicht eingetragen?</p>
      <div><button type="button" className="btn" onClick={props.onEat}><Icon name="plus" size={16} /> Essen eintragen</button><button type="button" className="link" onClick={() => setBody(p.id, { asked: today })}>Heute nicht mehr fragen</button></div>
    </div>
  );
}
