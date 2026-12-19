/**
 * A393 (F-282, Doc A390 E1–E10, Stufe 2): Fenster „Energieziel“ – Rechnung mit Quellen, Rad „Energie · Anzahl“ (E5), eigenes Ziel mit Untergrenze (E7),
 * „Schwanger oder stillend“ und die Ausnahmesituation (Z9, E10). Schutzregeln: nie „verdient“, nie „übrig“, kein Rot; fehlende Angaben werden
 * genannt, nie geraten. In der Ausnahmesituation steht hier keine Zahl – nur der feste Hinweis und der Weg zurück.
 */
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as E from '../model/energy';
import { arztOf } from '../model/sollData';
import { update } from '../model/store';
import { de, range } from '../model/units';
import { Sheet } from './Sheet';
import { ModeDial, Wheel } from './Wheel';

const edit = (id: string, x: Partial<E.EnergySet>) => update((s) => D.editProfile(s, id, (p) => E.setEnergy(p, x)));
const kcal = (n: number) => `${de(n)} kcal`;
const Src = ({ s }: { s: { name: string; url: string } }) => <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>;
const MODES = [{ id: 'energie' as const, name: 'Energie' }, { id: 'anzahl' as const, name: 'Anzahl' }];

/** E5: Tagesziel „Mahlzeiten“ als Energie oder als Anzahl – steht im Fenster „Energieziel“ und bei den Tageszielen */
export function EnergyDial({ profile: p }: { profile: D.Profile }) {
  const on = p.numbers !== false;
  return (
    <div className="energy__dial" data-fb="Rad Energie oder Anzahl">
      <p className="qname">Tagesziel „Mahlzeiten“ als</p>
      <ModeDial small label="Tagesziel Mahlzeiten als Energie oder Anzahl" options={MODES} value={p.energy?.count || !on ? 'anzahl' : 'energie'} onChange={(id) => edit(p.id, { count: id === 'anzahl' ? true : undefined })} />
      <p className="hint hint--left">{on ? 'Energie: ein Ring „bisher … von … kcal“ auf der Karte „Essen“ und oben bei den kleinen Ringen. Anzahl: wie oft du isst, als dein eigenes Tagesziel.' : 'Die Nährwerte sind in deinem Profil ausgeblendet – dann zählt ES-zen nur die Anzahl. Einschalten unter „Profil und Grunddaten“ › „Anzeige“.'}</p>
    </div>
  );
}

export function EnergySheet(props: { profile: D.Profile; today: string; day?: string; onClose: () => void; onBack?: () => void }) {
  const p = props.profile; const day = props.day ?? props.today; const why = E.ENERGY_ON ? E.haltWhy(p, props.today) : null;
  return (
    <Sheet title="Energieziel" sub={why ? 'Gerade ohne Zahlen' : day === props.today ? 'Bedarf heute' : `Bedarf am ${D.dayDate(day).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}`} place="Energieziel" onClose={props.onClose} onBack={props.onBack} foot={<button type="button" className="go" onClick={props.onClose}>Fertig</button>}>
      {why ? <Halt profile={p} why={why} today={props.today} /> : <Reckon profile={p} day={day} />}
    </Sheet>
  );
}

/** Ausnahmesituation (Z9): keine Kalorien, keine Ringe, keine Ziele – ruhige Sprache, fester Hinweis */
function Halt({ profile: p, why, today }: { profile: D.Profile; why: 'selbst' | 'verlust'; today: string }) {
  return (
    <div className="energy__halt" role="status">
      <p><b>{E.HALT_TEXT}</b></p>
      {why === 'verlust' && <p>Dein Gewicht ist in den letzten sechs Monaten um mehr als 5 % gesunken. Das sollte sich deine Praxis ansehen (GLIM-Kriterien, <Src s={E.SOURCES.glim} />).</p>}
      <p>{E.REFEED_TEXT}</p>
      <p className="hint hint--left">Was du einträgst, bleibt gespeichert. Ringe, Tagesziele, Nährwerte und Hinweise zu Zucker und Fett kommen wieder, sobald du das hier beendest.</p>
      {why === 'selbst' ? (
        <button type="button" className="btn btn--wide" onClick={() => edit(p.id, { halt: undefined })}><Icon name="undo" size={18} /> Ich esse wieder wie sonst – Zahlen wieder zeigen</button>
      ) : (
        <button type="button" className="btn btn--wide" onClick={() => edit(p.id, { talked: today })}><Icon name="check" size={18} /> <span>Mit meiner Praxis besprochen<small className="soft">Zahlen kommen zurück; nimmst du danach wieder stark ab, meldet sich ES-zen erneut</small></span></button>
      )}
    </div>
  );
}

function Reckon({ profile: p, day }: { profile: D.Profile; day: string }) {
  const n = E.needOf(p, day); const a = arztOf(p, 'kcal');
  const need = E.isNeed(n) ? n : null; const floor = need ? E.ownFloor(need) : null; const own = p.energy?.own;
  const goal = E.goalOf(p, day);
  return (
    <>
      <p className="hint hint--left">Dein Energieziel ist der Bedarf ohne Sport plus die Bewegung, die du einträgst. Es steigt mit jeder Bewegung. Über dem Ziel bleibt der Ring einfach voll – es gibt kein „zu viel“ und kein „übrig“.</p>
      <EnergyDial profile={p} />
      {a && <p className="hint hint--left"><b>Ärztlich festgelegt: {a.max ? 'höchstens' : 'mindestens'} {kcal(a.v)} am Tag.</b> Das gilt vor der Rechnung und vor deinem eigenen Ziel. Ändern unter „Soll und Grenzen“.</p>}
      {!need ? (
        <p className="energy__lack" role="status">{E.lackText((n as { lack: E.Lack[] }).lack)}</p>
      ) : (
        <>
          {need.praxis && <p className="energy__lack" role="status">{E.PRAXIS_TEXT[need.praxis]}</p>}
          <div className="ttable__wrap">
            <table className="ttable ttable--energy">
              <caption className="sr-only">So rechnet ES-zen</caption>
              <tbody>
                <tr><th scope="row">Grundumsatz<small>Gewicht {de(Math.round(need.kg * 10) / 10)} kg, {need.age} Jahre</small></th><td>{kcal(need.bmr)}</td></tr>
                <tr><th scope="row">Bedarf ohne Sport<small>× {de(need.pal)} für deinen Alltag</small></th><td>{kcal(need.base)}</td></tr>
                {need.moves.map((m, i) => <tr key={i}><th scope="row" data-fb="Bewegung im Energieziel">{E.moveLine(m)}<small>{de(m.min)} Min., {de(m.met)} MET (Compendium {m.code})</small></th><td>+{kcal(m.kcal)}</td></tr>)}
                <tr className="is-sum"><th scope="row">{need.praxis ? 'Rechnung (kein Standard)' : 'Dein Bedarf'}</th><td>{kcal(need.total)}</td></tr>
              </tbody>
            </table>
          </div>
          {!!need.skipped.length && (
            <div className="energy__skip" data-fb="Zählt nicht mit">
              <p className="qname">Zählt nicht mit</p>
              <ul>{need.skipped.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {goal && !a && <p className="energy__goal"><b>Ziel {day === D.dayKey(new Date()) ? 'heute' : 'an diesem Tag'}: {kcal(goal.v)}</b> {goal.from === 'eigen' ? '(dein eigenes Ziel)' : ''}</p>}
          <h3>Eigenes Ziel</h3>
          {floor === null ? (
            <p className="hint hint--left">Ein eigenes Ziel legst du hier nicht fest. Bitte mit deiner Praxis festlegen und unter „Soll und Grenzen“ › „Ärztlich festgelegt“ eintragen.</p>
          ) : (
            <>
              <label className="check"><input type="checkbox" checked={!!own} onChange={(e) => edit(p.id, { own: e.target.checked ? Math.max(Math.ceil(need.total / 50) * 50, floor) : undefined })} /> <b>Eigenes Ziel statt der Rechnung</b></label>
              <p className="hint hint--left">Nie unter {need.praxis === 'untergewicht' ? 'deinem Bedarf ohne Sport' : 'deinem Grundumsatz'} ({kcal(floor)}) – darunter darf nur deine Praxis gehen. Ein eigenes Ziel steigt nicht mit der Bewegung.</p>
              {own && <Wheel short type={{ max: 10000, done: (v) => edit(p.id, { own: Math.max(Math.round(v), floor) }) }} label="Eigenes Ziel" values={((l) => (l.includes(Math.max(own, floor)) ? l : [...l, Math.max(own, floor)].sort((x, y) => x - y)))(range(Math.ceil(floor / 50) * 50, 5000, 50))} value={Math.max(own, floor)} format={(v) => kcal(v)} onChange={(v) => edit(p.id, { own: v })} />}
            </>
          )}
        </>
      )}
      <h3>Wenn es gerade anders ist</h3>
      <label className="check"><input type="checkbox" checked={!!p.energy?.pregnant} onChange={(e) => edit(p.id, { pregnant: e.target.checked ? true : undefined })} /> <b>Schwanger oder stillend</b></label>
      <p className="hint hint--left">Dann gibt ES-zen keinen Standard. Bitte mit der Praxis festlegen.</p>
      <label className="check"><input type="checkbox" checked={false} onChange={(e) => e.target.checked && edit(p.id, { halt: D.dayKey(new Date()) })} /> <b>Ich esse gerade sehr wenig</b></label>
      <p className="hint hint--left">Dann zeigt ES-zen keine Kalorien, keine Ringe und keine Ziele – nur, was du einträgst. Du kannst das jederzeit hier beenden.</p>
      <h3>Quellen</h3>
      <ul className="energy__src">
        <li>Grundumsatz: <Src s={E.SOURCES.bmr} /></li>
        <li>Alltag ohne Sport: <Src s={E.SOURCES.pal} /></li>
        <li>Bewegung (MET): <Src s={E.SOURCES.met} /> – Alltagswege und Schritte stecken schon im Alltag und zählen nicht noch einmal.</li>
        <li>Starker Gewichtsverlust: <Src s={E.SOURCES.glim} /></li>
      </ul>
      <p className="hint hint--left">Gegessen zählt nur, wofür Nährwerte da sind – Einträge ohne Werte werden am Ring genannt. Im Bericht, in den Tabellen und beim Arzttermin steht das Energieziel nicht.</p>
    </>
  );
}
