/** Gewicht zu einem Tag eintragen – von der Seite „Tag“ aus, am Scrollrad (Enrico 17.12. 05:34: „kann man nirgends eingeben“). */
import { useMemo, useState } from 'react';
import * as D from '../model/data';
import { update } from '../model/store';
import { de, range } from '../model/units';
import { Sheet } from './Sheet';
import { Wheel } from './Wheel';

const KG = range(20, 400, 1); const TENTH = range(0, 9, 1);
export const weightOn = (p: D.Profile, day: string): number | undefined => p.base.weights.find((w) => w.day === day)?.kg;

export function WeightSheet(props: { profile: D.Profile; day: string; today: string; onClose: () => void; /** A426: nach dem Eintragen – aus „Oft genutzt“ zurück mit „Eingetragen“ */ onSaved?: () => void }) {
  const { profile: p, day } = props;
  const now = weightOn(p, day);
  // Beginnt beim letzten bekannten Gewicht – dann sind es nur ein paar Rasten
  const start = useMemo(() => now ?? p.base.weights.filter((w) => w.day <= day).at(-1)?.kg ?? p.base.weights[0]?.kg ?? 70, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [t, setT] = useState(Math.round(start * 10)); // in Zehntel-Kilo, damit nichts ungenau wird
  const [done, setDone] = useState(false);
  const set = (kg: number | null) => update((s) => D.editProfile(s, p.id, (x) => ({ ...x, base: D.setWeight(x.base, day, kg) })));
  const save = () => { if (done) return; set(t / 10); setDone(true); window.setTimeout(props.onSaved ?? props.onClose, 450); };
  return (
    <Sheet title="Gewicht" sub={D.dayName(day, props.today)} onClose={props.onClose}>
      <div className="wheels wheels--kg">
        <Wheel autoFocus label="Kilogramm" values={KG} value={Math.floor(t / 10)} format={(v) => `${v} kg`} onChange={(v) => setT(v * 10 + (t % 10))} type={{ max: 400, now: de(t / 10), done: (v) => v >= 20 && setT(Math.round(v * 10)) }} />
        <Wheel label="Hundert Gramm" values={TENTH} value={t % 10} format={(v) => `,${v}`} onChange={(v) => setT(Math.floor(t / 10) * 10 + v)} />
      </div>
      <p className="hint" role="status">{de(t / 10)} kg</p>
      <p className="hint hint--tight">Drehen oder links in der Mitte antippen und das Gewicht tippen, zum Beispiel 71,5</p>
      <button type="button" className="go" onClick={save}>{done ? 'Eingetragen ✓' : now === undefined ? 'Eintragen' : 'Speichern'}</button>
      {now !== undefined && <button data-del="" type="button" className="link link--wide" onClick={() => { set(null); props.onClose(); }}>Gewicht an diesem Tag löschen</button>}
      <p className="hint hint--left">Den Verlauf siehst du im Überblick unter „Gewicht“.</p>
    </Sheet>
  );
}
