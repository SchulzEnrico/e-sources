/** A365 (F-282, Doc A362, Schritt 6): „Arbeit und Erholung“ – Kacheln, Arbeitszeit am Scrollrad, Zeile in der Tagesansicht. Schlaf ist derselbe Eintrag wie unter „Befinden“. */
import { useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as O from '../model/often';
import { young } from '../model/habitRate';
import { update } from '../model/store';
import { de, range } from '../model/units';
import * as W from '../model/work';
import { Clock } from './EntrySheet';
import { GrowText } from './GrowText';
import { PinMark, pinSay } from './Often';
import { useHold } from './TileMenu';
import { Sheet } from './Sheet';
import { Wheel } from './Wheel';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const PAUSES = [...range(0, 120, 5), ...range(135, 300, 15)];

export function WorkTiles(props: { profile: D.Profile; day: string; today: string; onWork: () => void; onSleep: () => void; onSetup: () => void; /** A427: Kachel-Menü (lange drücken, Rechtsklick) */ onMenu?: (key: 'w:arbeit' | 't:schlaf') => void }) {
  const { profile: p, day } = props; const x = W.workDay(p, day); const w = W.workWeek(p, day);
  const slept = p.entries.filter((e) => e.sleep && e.day === day).reduce((a, e) => a + D.sleepMinutes(e.sleep!), 0); const on = day === props.today ? 'heute' : D.dayName(day, props.today, false);
  const work = useHold(props.onMenu && (() => props.onMenu!('w:arbeit')), props.onWork);
  const sleep = useHold(props.onMenu && (() => props.onMenu!('t:schlaf')), props.onSleep);
  return (
    <>
      <div className="tiles tiles--body" role="group" aria-label="Kacheln Arbeit und Erholung">
        <button type="button" className="tile" data-fb="Kachel Arbeitszeit" {...work}>Arbeitszeit<small>{x ? `${D.hours(x.worked)}, ${on}` : 'mit Pause'}</small><PinMark on={O.isPinned(p, 'w:arbeit')} />{O.isPinned(p, 'w:arbeit') && <span className="sr">{pinSay(true)}</span>}</button>
        <button type="button" className="tile" data-fb="Kachel Schlaf" {...sleep}>Schlaf<small>{slept ? `${D.hours(slept)}, ${on}` : 'zu Bett und auf'}</small><PinMark on={O.isPinned(p, 't:schlaf')} />{O.isPinned(p, 't:schlaf') && <span className="sr">{pinSay(true)}</span>}</button>
      </div>
      {w.days > 0 && <p className="hint">In 7 Tagen: {D.hours(w.worked)} Arbeit an {w.days} {w.days === 1 ? 'Tag' : 'Tagen'}</p>}
      <div className="adds" role="group" aria-label="Arbeit und Erholung einstellen">
        <button type="button" className="add" onClick={props.onSetup}><Icon name="sliders" size={22} /><span><b>Hinweise einstellen</b><small>Arbeitszeit, Pausen, Schlaf und mehr einzeln abschalten</small></span></button>
      </div>
    </>
  );
}

export function WorkRow(props: { shift: W.Shift; fresh: boolean; onOpen: () => void }) {
  const { shift: x } = props; const much = D.hours(W.workedOf(x)); const small = `Arbeit · bis ${x.to} · ${W.pauseText(x.pause)}`;
  return <li className={props.fresh ? 'row is-fresh' : 'row'} id={`e-${x.id}`}><button type="button" onClick={props.onOpen} aria-label={`${x.from}, Arbeitszeit, ${much}, ${small} – ändern`}><span className="row__time">{x.from}</span><span className="row__what"><b>Arbeitszeit</b><small>{small}</small>{x.note && <small className="row__note">{x.note}</small>}</span><span className="row__qty">{much}</span></button></li>;
}

export function WorkSheet(props: { profile: D.Profile; shift?: W.Shift; day: string; today: string; onClose: () => void; onSaved: (id: string) => void; onDeleted: (x: W.Shift) => void }) {
  const { profile: p, shift: x } = props; const day = x?.day ?? props.day;
  const last = useMemo(() => x ?? W.lastShift(p), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [from, setFrom] = useState(last?.from ?? '08:00'); const [to, setTo] = useState(last?.to ?? '16:30'); const [pause, setPause] = useState(last?.pause ?? 30);
  const [note, setNote] = useState(x?.note ?? ''); const [done, setDone] = useState(false); const [id] = useState(() => x?.id ?? D.newId());
  const now: W.Shift = { id, day, from, to, pause, ...(note.trim() ? { note } : {}), created: x?.created ?? Date.now() };
  const span = W.spanOf(now); const other = span ? W.clash(p, now) : undefined;
  const bad = !span ? 'Beginn und Ende sind gleich.' : pause >= span ? 'Die Pause ist so lang wie die ganze Zeit.' : other ? `Das überschneidet sich mit deinem Eintrag von ${other.from} bis ${other.to}${other.day === day ? '' : ` (${D.dayName(other.day, props.today, false)})`}.` : '';
  const pauses = PAUSES.includes(pause) ? PAUSES : [...PAUSES, pause].sort((a, b) => a - b);
  const save = () => { if (done || bad) return; edit(p.id, (y) => W.putShift(y, now)); setDone(true); window.setTimeout(() => props.onSaved(id), 450); };
  return (
    <Sheet place={x ? 'Arbeitszeit ändern' : 'Arbeitszeit eintragen'} title="Arbeitszeit" sub={`${x ? 'Eintrag ändern' : 'Eintragen'} · ${D.dayName(day, props.today)}`} onClose={props.onClose}
      foot={<button type="button" className="go" aria-disabled={!!bad} onClick={save}>{done ? (x ? 'Gespeichert ✓' : 'Eingetragen ✓') : x ? 'Speichern' : 'Eintragen'}</button>}>
      <div className="wheels wheels--sleep"><Clock first name="Beginn, " value={from} onChange={setFrom} /><Clock name="Ende, " value={to} onChange={setTo} /></div>
      <div className="wheels wheels--one"><Wheel label="Pause zusammen" values={pauses} value={pause} format={(v) => (v ? `${de(v)} Min.` : 'keine')} onChange={setPause} type={{ max: 600, done: (v) => setPause(Math.round(v)) }} /></div>
      <p className="hint" role="status">{from} bis {to}{to < from ? ' am nächsten Tag' : ''}{!bad || other ? `: ${D.hours(W.workedOf(now))} Arbeit, ${W.pauseText(pause)}` : ''}</p>
      {bad && <p className="err" role="alert">{bad}</p>}
      <p className="hint hint--left">Zähl als Pause alles ab 15 Minuten am Stück. Hast du an einem Tag zweimal gearbeitet, trag beides einzeln ein.</p>
      {young(p) && <p className="hint hint--left">Unter 18 gilt das Jugendarbeitsschutzgesetz. Es ist strenger, deshalb ordnet ES-zen hier nichts ein.</p>}
      <GrowText label="Notiz (wenn du magst)" value={note} onChange={setNote} rows={1} />
      {x && <button data-del="" type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => W.dropShift(y, x.id)); props.onDeleted(x); }}>Eintrag löschen</button>}
    </Sheet>
  );
}
