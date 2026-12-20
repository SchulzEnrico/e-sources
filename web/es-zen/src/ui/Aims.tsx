/** Tagesziele zeigen und wählen (Feedback Enrico 17.12. 07:16: hervorgehoben, farbig, „noch bis“, motivierend) */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as A from '../model/aims';
import * as D from '../model/data';
import { usesOf } from '../model/habitRate';
import { agreed, editSet } from '../model/habits';
import { GATE, freeGate } from '../model/screen';
import { update } from '../model/store';
import { Sheet } from './Sheet';
import { Wheel } from './Wheel';
import { ENERGY_ON, HALT_TEXT, byEnergy, inHalt } from '../model/energy';
import { EnergyDial, EnergySheet } from './Energy';
import { MoveAims, PerDial } from './Move';
import * as MV from '../model/move';

const R = 42; const LEN = 2 * Math.PI * R;
function Ring({ x }: { x: A.Step }) {
  return (
    <li className={`ring c-${x.aim.id === 'frei' ? 'habits' : x.aim.id}${x.done ? ' is-done' : ''}`} aria-label={`${x.aim.name}: ${x.aim.show(x.has)} von ${x.aim.show(x.want)}, ${x.left}`}>
      <span className="ring__pic" aria-hidden="true">
        <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={R} className="ring__track" />{x.part > 0 && <circle cx="50" cy="50" r={R} className="ring__arc" strokeDasharray={`${LEN * x.part} ${LEN}`} />}</svg>
        {x.done ? <Icon name="check" size={34} /> : <b>{Math.floor(x.part * 100)}<small>%</small></b>}
      </span>
      <span aria-hidden="true"><b>{x.aim.name}</b><small>{x.aim.show(x.has)} von {x.aim.show(x.want)}{x.aim.id === 'frei' ? ' in 7 Tagen' : ''}</small><em>{x.left}</em></span>
    </li>
  );
}
/** Großer Kasten oben im Überblick, schmal auf der Seite „Tag“ */
export function AimBoard(props: { state: D.State; profile: D.Profile; day: string; today: string; small?: boolean; /** in Woche, Monat …: dazusagen, dass die Ringe für heute gelten */ label?: string }) {
  const { profile: p, day } = props;
  const [edit, setEdit] = useState(false); const [energy, setEnergy] = useState(false);
  // A395 (Enrico 16:40 „die Anzeige mit dem Alkohol soll nur im Überblick sein“): auf „Eintragen“ (small) ohne „Tage ohne Alkohol“
  const l = A.steps(props.state, p, day, props.today).filter((x) => !props.small || x.aim.id !== 'frei');
  // A393 (Z9): Ausnahmesituation – keine Ziele, nur der ruhige Satz und der Weg ins Fenster „Energieziel“
  if (inHalt(p, props.today)) return props.small ? (energy ? <EnergySheet profile={p} today={props.today} onClose={() => setEnergy(false)} /> : null) : (
    <section className="aims aims--halt" aria-label="Tagesziele ruhen">
      <p className="aims__say">{HALT_TEXT}</p>
      <button type="button" className="btn" onClick={() => setEnergy(true)}><Icon name="sliders" size={18} /> Mehr dazu</button>
      {energy && <EnergySheet profile={p} today={props.today} onClose={() => setEnergy(false)} />}
    </section>
  );
  const now = day === props.today;
  const all = l.length > 0 && l.every((x) => x.done);
  // A397 (Selbstprüfung Stufe 4): Pause am Tag ruhig nennen; Ziele nur je Woche oder für Bewegung und Balance sind auch Ziele
  const pause = MV.pauseNow(p, day); const pauseText = pause ? MV.pauseText(pause) : '';
  const balance = !!(p.move?.week?.bewegung || p.move?.week?.ruhe || p.move?.kraft || p.move?.km || p.move?.schlaf);
  if (props.small && !l.length) return null;
  return (
    <section className={`aims${props.small ? ' aims--small' : ''}${all ? ' is-all' : ''}`} aria-label="Tagesziele">
      {l.length ? (
        <>
          {props.label && <p className="aims__day">{props.label}</p>}
          <p className="aims__say" role="status">{pause ? pauseText : A.cheer(l, now)}</p>
          <ul className="rings">{l.map((x) => <Ring key={x.aim.id} x={x} />)}</ul>
          {!props.small && <button type="button" className="btn" onClick={() => setEdit(true)}><Icon name="sliders" size={18} /> Ziele ändern</button>}
        </>
      ) : pause || balance ? (
        <>
          <p className="aims__say" role="status">{pause ? pauseText : 'Deine Ziele gelten je Woche.'}</p>
          <p className="hint hint--left">{balance ? 'Wie weit du bist, zeigen die Ringe auf den Karten hier im Überblick und unter „Eintragen“.' : 'Ein Tagesziel kannst du jederzeit dazunehmen.'}</p>
          <button type="button" className="btn" onClick={() => setEdit(true)}><Icon name="sliders" size={18} /> Ziele ändern</button>
        </>
      ) : (
        <>
          <p className="aims__say">Was möchtest du heute schaffen?</p>
          <p className="hint hint--left">Wähle ein oder mehrere Tagesziele. Du siehst dann auf einen Blick, wie weit du bist und was noch fehlt.</p>
          <button type="button" className="go" onClick={() => setEdit(true)}>Tagesziele wählen</button>
        </>
      )}
      {edit && <AimsSheet state={props.state} profile={p} today={props.today} onClose={() => setEdit(false)} />}
    </section>
  );
}

export function AimsSheet(props: { state: D.State; profile: D.Profile; today: string; onClose: () => void }) {
  const p = props.profile; const gate = agreed(p) ? freeGate(p, usesOf(props.state, p), props.today) : null; const free = p.habitSet?.free;
  const setFree = (n: number | undefined) => update((s) => D.editProfile(s, p.id, (x) => editSet(x, { free: n })));
  const set = (id: keyof A.Aims, n: number | undefined) => update((s) => D.editProfile(s, p.id, (x) => ({ ...x, aims: A.cleanAims({ ...x.aims, [id]: n }) })));
  const [energy, setEnergy] = useState(false); const kc = byEnergy(p);
  return (
    <Sheet title="Tagesziele" sub="Du bestimmst, was zählt" onClose={props.onClose} foot={<button type="button" className="go" onClick={props.onClose}>Fertig</button>}>
      <p className="hint hint--left">Jedes Ziel ist ein „mindestens“. Fang lieber klein an, ändern geht jederzeit. Hat dir dein Arzt etwas anderes gesagt, gilt das.</p>
      {A.AIMS.map((a) => {
        const n = p.aims?.[a.id]; const wk = a.id === 'bewegung' || a.id === 'ruhe' ? p.move?.week?.[a.id] : undefined; // A396 (B5): auch je Woche
        return (
          <div key={a.id} className={`aimset c-${a.id}`}>
            {a.id === 'essen' && ENERGY_ON && <EnergyDial profile={p} />}
            {a.id === 'essen' && kc ? <><p><b>{a.name} als Energie</b></p><p className="hint hint--left">Dein Ziel ist dein Bedarf – er steigt mit jeder Bewegung. Rechnung, Quellen und eigenes Ziel stehen im Fenster „Energieziel“.</p><button type="button" className="btn" aria-haspopup="dialog" onClick={() => setEnergy(true)}><Icon name="sliders" size={18} /> Energieziel öffnen</button></> : <>
            <label className="check"><input type="checkbox" checked={!!n || !!wk} onChange={(e) => { if (e.target.checked) set(a.id, a.start); else { set(a.id, undefined); if (wk) update((s) => D.editProfile(s, p.id, (x) => MV.editMove(x, (m) => ({ ...m, week: (({ [a.id as 'ruhe']: _, ...w }) => w)(m.week ?? {}) })))); } }} /> <b>{a.name}</b></label>
            <p className="hint hint--left">{a.hint}</p>
            {p.soll?.arzt?.[a.id] && <p className="hint hint--left"><b>Ärztlich festgelegt: {p.soll.arzt[a.id]!.max ? 'höchstens' : 'mindestens'} {a.show(p.soll.arzt[a.id]!.v)}.</b> Das gilt vor deinem Ziel{p.soll.arzt[a.id]!.max ? '. Als Höchstwert steht es nicht bei den Tageszielen, sondern als Ring auf der Karte' : ''}. Ändern unter „Hinweise einstellen“ › „Soll und Grenzen“.</p>}
            {(n || wk) && (a.id === 'bewegung' || a.id === 'ruhe') && <PerDial profile={p} id={a.id} />}
            {n && <Wheel short label={a.ask} values={a.values.includes(n) ? a.values : [...a.values, n].sort((x, y) => x - y)} value={n} format={(v) => `mindestens ${a.show(v)}`} onChange={(v) => set(a.id, v)} />}
            </>}
          </div>
        );
      })}
      <MoveAims profile={p} today={props.today} />
      {gate && (
        <div className="aimset c-habits">
          {gate === 'ok' ? <label className="check"><input type="checkbox" checked={!!free} onChange={(e) => setFree(e.target.checked ? A.FREE.start : undefined)} /> <b>{A.FREE.name}</b></label> : <p><b>{A.FREE.name}</b></p>}
          <p className="hint hint--left">{gate === 'ok' ? A.FREE.hint : GATE[gate]}</p>
          {gate === 'ok' && free && <Wheel short label={A.FREE.ask} values={A.FREE.values} value={free} format={(v) => `mindestens ${v} von 7 Tagen`} onChange={setFree} />}
          {gate === 'ok' && <p className="hint hint--left">Trinkst du seit Längerem viel, hör nicht plötzlich auf. Sprich vorher mit deiner Praxis.</p>}
        </div>
      )}
      {energy && <EnergySheet profile={p} today={props.today} onClose={() => setEnergy(false)} onBack={() => setEnergy(false)} />}
    </Sheet>
  );
}

/** Woche, Monat …: je Ziel die Tage, an denen es erreicht ist */
export function AimDays(props: { state: D.State; profile: D.Profile; days: string[]; show: (d: string) => string }) {
  const { profile: p, days } = props;
  const on = [...A.AIMS, A.FREE].filter((a) => A.wantOf(props.state, p, a.id)); const today = D.dayKey(new Date());
  if (!on.length) return null;
  return (
    <section className="aimdays" aria-label="Ziele im Zeitraum">
      <h3>So oft geschafft</h3>
      {on.map((a) => {
        const r = A.reached(props.state, p, days, a.id);
        // A397 (B9): Pausentage zählen nicht – sie stehen als „Pause“ da und nicht als verfehlt
        const pz = (d: string) => a.id !== 'frei' && MV.pausedOn(p, d) && !(r.parts[days.indexOf(d)]! >= 1); const nP = days.filter(pz).length;
        return (
          <div key={a.id} className={`aimday c-${a.id === 'frei' ? 'habits' : a.id}`}>
            <p><b>{a.name}</b><span>{r.days} von {days.length - nP} Tagen{nP ? ` · ${nP === 1 ? '1 Tag' : `${nP} Tage`} Pause` : ''}{r.more ? ` · ${r.more} mehr als davor` : ''}</span></p>
            <div className="aimday__row" aria-hidden="true">{days.length <= 31 ? r.parts.map((x, i) => { const f = a.id === 'frei' ? A.freeDayOf(props.state, p, days[i]!, today) : null; const ps = pz(days[i]!); return <i key={days[i]} title={`${props.show(days[i]!)}: ${f ? A.FREE_WORD[f] : ps ? 'Pause' : x >= 1 ? 'geschafft' : `${Math.floor(x * 100)} %`}`} className={[x >= 1 && 'is-done', f && f !== 'frei' && `is-${f}`, ps && 'is-pause'].filter(Boolean).join(' ') || undefined}><i style={{ height: `${x * 100}%` }} />{f === 'heute' && <small>heute</small>}{ps && <small>Pause</small>}</i>; }) : <span className="aimday__bar"><i style={{ width: `${(r.days / days.length) * 100}%` }} /></span>}</div>
            {days.length <= 31 && <div className="aimday__names" aria-hidden="true">{days.map((d) => <span key={d}>{days.length <= 7 ? D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '') : D.dayDate(d).getDate()}</span>)}</div>}
            {a.id === 'frei' && days.length <= 31 && <p className="hint hint--left aimday__key">Gefüllt: ohne Alkohol, auch an Tagen ohne Eintrag. Leer: Alkohol eingetragen. Heute zählt erst ab morgen.</p>}
            <p className="sr-only">{days.length <= 31 ? days.map((d, i) => `${props.show(d)}: ${a.id === 'frei' ? A.FREE_WORD[A.freeDayOf(props.state, p, d, today)] : pz(d) ? 'Pause' : r.parts[i]! >= 1 ? 'geschafft' : `${Math.floor(r.parts[i]! * 100)} %`}`).join('; ') : ''}</p>
          </div>
        );
      })}
    </section>
  );
}
