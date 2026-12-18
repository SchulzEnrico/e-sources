/** A365 (F-282, Doc A362, Schritt 6): Hinweise gesammelt im Überblick, jeder mit seiner Kategorie; einzeln abschaltbar. */
import { useState } from 'react';
import { SollSheet, SollSwitches } from './Soll';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { type Source } from '../model/habitRate';
import { agreed, editSet } from '../model/habits';
import { update } from '../model/store';
import * as T from '../model/tips';
import { WORK_SOURCES, type WorkNote } from '../model/work';
import { useUses } from './Habits';
import { Sheet } from './Sheet';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
function From({ s }: { s: Source }) {
  return <p className="hint hint--left">Quelle: <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>.{s === WORK_SOURCES.law ? ' Es gilt für Angestellte, Tarifverträge können abweichen. Das ist keine Rechtsauskunft.' : ' Das ersetzt keine Ärztin und keinen Arzt.'}</p>;
}
/** Unter dem Arbeitstag, der ihn auslöst */
export function TipRow(props: { profile: D.Profile; note: WorkNote; today: string }) {
  const { note: n } = props;
  return <li className="row row--hint" role="note" data-fb="Hinweis Arbeit und Erholung"><p><b>{n.title}</b></p><p>{n.text}</p><From s={n.source} /><div><button type="button" className="btn" onClick={() => edit(props.profile.id, (p) => T.readTip(p, n.id, props.today))}><Icon name="check" size={16} /> Gelesen</button></div></li>;
}
export function TipCard(props: { state: D.State; profile: D.Profile; day: string; today: string; onSetup: () => void }) {
  const { profile: p } = props; const l = T.tipsOf(props.state, p, useUses(props.state, p), props.day, props.today);
  if (!l.length) return null;
  const jump = () => { const c = document.querySelector<HTMLElement>('.card.c-habits'); c?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); c?.focus({ preventScroll: true }); };
  return (
    <section className="tips" aria-label="Hinweise" data-fb="Hinweise">
      <h3>Hinweise</h3>
      {l.length > 1 && <p className="hint hint--left">Antippen zum Lesen</p>}
      <ul>
        {l.map((x) => (
          <li key={x.id}>
            {x.habit ? <button type="button" className="tips__go" onClick={jump}><span><small>{x.area}</small><b>{x.title}</b></span><em>Zur Karte</em></button> : <details open={l.length === 1}><summary><span><small>{x.area}</small><b>{x.title}</b></span></summary>
            <p>{x.text}</p>
            {x.source && <From s={x.source} />}
            <div><button type="button" className="btn" aria-label={`${x.title}: gelesen`} title="Ruht danach vier Wochen" onClick={() => edit(p.id, (y) => T.readTip(y, x.id, props.today))}><Icon name="check" size={16} /> Gelesen</button></div></details>}
          </li>
        ))}
      </ul>
      <button type="button" className="link" onClick={props.onSetup}>Hinweise einstellen</button>
    </section>
  );
}
export function TipSheet(props: { state: D.State; profile: D.Profile; onClose: () => void }) {
  const { profile: p } = props; const numbers = D.showsNumbers(p); const [soll, setSoll] = useState(false);
  return (
    <Sheet title="Hinweise einstellen" sub="Was ES-zen dir sagen darf" onClose={props.onClose} foot={<button type="button" className="go" onClick={props.onClose}>Fertig</button>}>
      <p className="hint hint--left">Jeder Hinweis nennt seine Quelle. Nach „Gelesen“ ruht er vier Wochen. Die Einträge selbst bleiben, auch wenn du hier etwas abschaltest.</p>
      {T.SWITCHES.map((x) => { const food = x.id === 'zucker' || x.id === 'gesf'; return (
        <div key={x.id} className="tipset">
          <label className="check"><input type="checkbox" checked={T.tipOn(p, x.id)} onChange={(e) => edit(p.id, (y) => T.switchTip(y, x.id, e.target.checked))} /> <b>{x.name}</b></label>
          <p className="hint hint--left">{x.hint}{food && !numbers ? ' Gerade ruht er, weil die Nährwerte in deinem Profil ausgeblendet sind.' : ''}</p>
        </div>
      ); })}
      <h3 className="tipset__group">Ringe zum Soll</h3>
      <SollSwitches profile={p} />
      <button type="button" className="btn btn--wide" aria-haspopup="dialog" onClick={() => setSoll(true)}><Icon name="sliders" size={18} /> <span>Soll und Grenzen<small className="soft">Offizielle Werte mit Quelle, ärztlich festlegen</small></span></button>
      {soll && <SollSheet state={props.state} profile={p} today={D.dayKey(new Date())} onClose={() => setSoll(false)} />}
      {agreed(p) && (
        <div className="tipset">
          <label className="check"><input type="checkbox" checked={!p.habitSet?.plain} onChange={(e) => edit(p.id, (y) => editSet(y, { plain: e.target.checked ? undefined : true }))} /> <b>Gewohnheiten</b></label>
          <p className="hint hint--left">Alkohol, Koffein, Medikamente und mehr. Die Warnung beim Mischen bleibt immer an, weil sie Leben schützen kann.</p>
        </div>
      )}
    </Sheet>
  );
}
