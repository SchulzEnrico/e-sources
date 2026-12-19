/**
 * A396 – Stufe 4: Ziele für Bewegung und Balance (Doc A396 B4–B9) im Fenster „Tagesziele“.
 * Kräftigen (WHO 2 Tage), Strecke (km je Woche), Schlafziel, Serien (ab Werk aus) und Pause. Kein Rot, kein Lob, nie „gerissen“.
 */
import { useId, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as MV from '../model/move';
import { sollOf } from '../model/soll';
import { update } from '../model/store';
import { de, range } from '../model/units';
import { ModeDial, Wheel } from './Wheel';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const hm = (m: number) => `${de(Math.floor(m / 60))}${m % 60 ? `,${m % 60 === 30 ? '5' : String(Math.round((m % 60) / 6))}` : ''} Std.`;
const dayText = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });

/** B5: Rad „je Tag · je Woche“ für Bewegung und Ruhe – ersetzt das andere Ziel desselben Bereichs */
export function PerDial({ profile: p, id }: { profile: D.Profile; id: 'bewegung' | 'ruhe' }) {
  const week = p.move?.week?.[id]; const r = MV.RANGE.week[id];
  const pick = (w: 'tag' | 'woche') => edit(p.id, (x) => (w === 'woche'
    ? MV.editMove({ ...x, aims: (({ [id]: _, ...a }) => (Object.keys(a).length ? a : undefined))(x.aims ?? {}) }, (m) => ({ ...m, week: { ...m.week, [id]: MV.START.week[id] } }))
    : MV.editMove({ ...x, aims: { ...x.aims, [id]: id === 'bewegung' ? 20 : 10 } }, (m) => ({ ...m, week: (({ [id]: _, ...w2 }) => w2)(m.week ?? {}) }))));
  return (
    <div className="aimset__per">
      <ModeDial small label={`${id === 'bewegung' ? 'Bewegung' : 'Ruhe'}: Ziel je Tag oder je Woche`} options={[{ id: 'tag' as const, name: 'Je Tag' }, { id: 'woche' as const, name: 'Je Woche' }]} value={week ? 'woche' : 'tag'} onChange={pick} />
      {week && <Wheel short label={`${id === 'bewegung' ? 'Bewegung' : 'Ruhe'} in 7 Tagen`} values={range(r[0], r[1], r[2])} value={week} format={(v) => `mindestens ${de(v)} Min. in 7 Tagen`} onChange={(v) => edit(p.id, (x) => MV.editMove(x, (m) => ({ ...m, week: { ...m.week, [id]: v } })))} />}
      {week && <p className="hint hint--left">Gezählt werden heute und die 6 Tage davor – ein freier Tag verdirbt nichts.</p>}
    </div>
  );
}

/** Kräftigen, Strecke, Schlaf, Serien, Pause */
export function MoveAims({ profile: p, today }: { profile: D.Profile; today: string }) {
  const m = p.move ?? {}; const set = (f: (m: MV.MoveSet) => MV.MoveSet) => edit(p.id, (x) => MV.editMove(x, f));
  const old = !!p.base.birthYear && Number(today.slice(0, 4)) - p.base.birthYear >= 65;
  const ser = MV.SERIES_IDS.filter((id) => sollOf(p, id, today) && !sollOf(p, id, today)!.max);
  const NAME: Record<MV.SeriesId, string> = { bewegung: 'Bewegung', kraft: 'Kräftigen', strecke: 'Strecke', ruhe: 'Ruhe', schlaf: 'Schlaf', trinken: 'Trinken' };
  return (
    <>
      <h3 className="aims__head">Bewegung und Balance</h3>
      <div className="aimset aimset--kraft c-bewegung" data-fb="Ziel Kräftigen">
        <label className="check"><input type="checkbox" checked={!!m.kraft} onChange={(e) => set((x) => ({ ...x, kraft: e.target.checked ? MV.START.kraft : undefined }))} /> <b>Kräftigen</b> <span className="soft">(Tage je Woche)</span></label>
        <p className="hint hint--left">Ein Tag zählt mit einem Training oder einer Kraft-Aktivität wie Krafttraining oder Hanteln. Die WHO empfiehlt Erwachsenen mindestens 2 Tage in der Woche – ohne eigenes Ziel zeigt der Ring diesen Standard, sobald du trainierst.{old ? ' Ab 65 Jahren empfiehlt sie dazu Übungen für Gleichgewicht und Kraft an 3 Tagen.' : ''}</p>
        {m.kraft && <Wheel short label="Kräftigen an Tagen in 7 Tagen" values={range(1, 7, 1)} value={m.kraft} format={(v) => `an mindestens ${v} ${v === 1 ? 'Tag' : 'Tagen'}`} onChange={(v) => set((x) => ({ ...x, kraft: v }))} />}
      </div>
      <div className="aimset aimset--km c-bewegung" data-fb="Ziel Strecke">
        <label className="check"><input type="checkbox" checked={!!m.km} onChange={(e) => set((x) => ({ ...x, km: e.target.checked ? MV.START.km : undefined }))} /> <b>Strecke</b> <span className="soft">(km je Woche)</span></label>
        <p className="hint hint--left">Zählt alles, was du unter „Bewegung“ in Kilometern einträgst, zum Beispiel Gehen oder Radfahren. Dafür gibt es keinen offiziellen Standard. Schritte bekommen kein Ziel – 10.000 ist kein offizieller Wert.</p>
        {m.km && <Wheel short label="Strecke in 7 Tagen" values={range(1, 200, 1)} value={m.km} format={(v) => `mindestens ${de(v)} km in 7 Tagen`} onChange={(v) => set((x) => ({ ...x, km: v }))} type={{ max: 200, done: (v) => set((x) => ({ ...x, km: Math.round(v) })) }} />}
      </div>
      <div className="aimset aimset--sleep c-schlaf" data-fb="Ziel Schlaf">
        <label className="check"><input type="checkbox" checked={!!m.schlaf} onChange={(e) => set((x) => ({ ...x, schlaf: e.target.checked ? MV.START.schlaf : undefined }))} /> <b>Schlaf</b></label>
        <p className="hint hint--left">Ohne eigenes Ziel gilt der Standard: Erwachsene sollten regelmäßig 7 Stunden oder mehr schlafen (AASM und SRS).</p>
        {m.schlaf && <Wheel short label="Schlaf am Tag" values={range(360, 600, 30)} value={m.schlaf} format={(v) => `mindestens ${hm(v)}`} onChange={(v) => set((x) => ({ ...x, schlaf: v }))} />}
      </div>
      <div className="aimset aimset--series" data-fb="Serien">
        <p><b>Serien</b> <span className="soft">(ab Werk aus)</span></p>
        <p className="hint hint--left">Zeigt unter dem Ring still, wie viele Tage oder Wochen in Folge du dein Ziel erreicht hast. Heute und die laufende Woche brechen nie etwas, Pausen auch nicht. Endet eine Serie, steht dort einfach nichts.</p>
        {ser.length ? <div className="chips" role="group" aria-label="Serien zeigen für">{ser.map((id) => <button key={id} type="button" className="chip" aria-pressed={MV.seriesOn(p, id)} onClick={() => edit(p.id, (x) => MV.setSeries(x, id, !MV.seriesOn(p, id)))}>{NAME[id]}</button>)}</div> : <p className="hint hint--left">Sobald ein Bereich ein Ziel oder einen Standard hat, kannst du hier seine Serie einschalten.</p>}
      </div>
      <PausePart profile={p} today={today} />
    </>
  );
}

/** B9: Pause – krank, unterwegs, Ruhe. Zählt nicht und bricht nichts. */
function PausePart({ profile: p, today }: { profile: D.Profile; today: string }) {
  const now = MV.pauseNow(p, today); const uid = useId();
  const [why, setWhy] = useState<MV.Pause['why']>(); const [to, setTo] = useState('');
  return (
    <div className="aimset aimset--pause" data-fb="Pause">
      <p><b>Pause</b></p>
      {now ? (
        <>
          <p className="hint hint--left" role="status">Pause seit {dayText(now.from)}{now.to ? ` bis ${dayText(now.to)}` : ''}{now.why ? ` (${now.why})` : ''}. Diese Tage zählen nicht und brechen keine Serie.</p>
          <button type="button" className="btn" onClick={() => edit(p.id, (x) => MV.endPause(x, today, D.addDays(today, -1)))}><Icon name="undo" size={18} /> Weiter</button>
        </>
      ) : (
        <>
          <p className="hint hint--left">Krank, unterwegs oder einfach Ruhe? Pausierte Tage zählen nicht und brechen keine Serie.</p>
          <div className="chips" role="group" aria-label="Grund (freiwillig)">{MV.PAUSE_WHY.map((w) => <button key={w} type="button" className="chip" aria-pressed={why === w} onClick={() => setWhy(why === w ? undefined : w)}>{w}</button>)}</div>
          <label className="field" htmlFor={`${uid}-to`}>Bis (freiwillig)<input id={`${uid}-to`} type="date" min={today} value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <button type="button" className="btn" onClick={() => edit(p.id, (x) => MV.startPause(x, today, why, to || undefined))}><Icon name="clock" size={18} /> Pause ab heute</button>
        </>
      )}
    </div>
  );
}
