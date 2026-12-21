/**
 * A379 (Enrico 18.12. 13:55 „Wenn ich eine Kachel ändern möchte, weil ich z.B. eine neue Hafermilch habe, die ich schon angelegt habe … ist wieder
 * die alte Hafermilch drin“): Kachel austauschen – gegen ein eigenes Produkt, das es schon gibt, oder eine neue Sorte. Die Kachel bleibt an
 * ihrem Platz, alte Einträge bleiben, wie sie waren; Menge und Einheit vom letzten Mal gehen mit (`was` an der Kachel).
 */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { fold } from '../model/alias';
import * as D from '../model/data';
import { isOff } from '../model/tidy';
import { update } from '../model/store';
import { FoodForm } from './FoodForm';
import { Sheet } from './Sheet';

export function SwapSheet(props: { state: D.State; profile: D.Profile; tile: D.Tile; onClose: () => void; onBack: () => void }) {
  const { tile, profile } = props;
  const cat = tile.cat as 'essen' | 'trinken';
  const [make, setMake] = useState(false);
  const [done, setDone] = useState('');
  const [q, setQ] = useState('');
  const list = D.shownFoods(props.state).filter((f) => !isOff(D.activeProfile(props.state), f.id) && f.cat === cat && f.id !== tile.ref && (!q.trim() || fold(f.name).includes(fold(q.trim())))).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const swap = (f: D.Food) => { if (done) return; update((s) => D.swapTile(s, profile.id, tile.id, f)); setDone(f.id); window.setTimeout(props.onClose, 600); };
  if (make) return <FoodForm cat={cat} profile={profile} name="" onBack={() => setMake(false)} onClose={props.onClose} madeText="Anlegen und Kachel austauschen" onMade={(f) => { update((s) => D.swapTile(s, profile.id, tile.id, f)); props.onClose(); }} />;
  return (
    <Sheet place="Kachel austauschen" title="Kachel austauschen" sub={tile.name} onClose={props.onClose} onBack={props.onBack}>
      <p className="hint hint--left">Die Kachel bleibt an ihrem Platz. Einträge von früher bleiben, wie sie waren. Menge und Einheit vom letzten Mal werden wieder vorgeschlagen.</p>
      <button type="button" className="btn btn--wide" data-first="" onClick={() => setMake(true)}><Icon name="catPhoto" size={18} /> <span>Neue Sorte anlegen<small className="soft">Nährwerttabelle fotografieren, Strichcode oder von Hand</small></span></button>
      {D.shownFoods(props.state).some((f) => f.cat === cat && f.id !== tile.ref) ? <>
        <label className="field">Eigenes Produkt suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" /></label>
        <ul className="swaplist" aria-label="Eigene Produkte">
          {list.map((f) => {
            const has = profile.tiles.some((t) => t.ref === f.id);
            const vals = D.shortNutrients(D.nutrientsOf(f.per100, 100));
            return (
              <li key={f.id}>
                <button type="button" className="btn btn--wide" data-fb="Kachel austauschen: eigenes Produkt" aria-disabled={!!done} onClick={() => swap(f)}>
                  <Icon name={done === f.id ? 'check' : 'sync'} size={18} /> <span>{f.name}{done === f.id ? ' – ausgetauscht ✓' : ''}<small className="soft">{[vals && `je 100 ${f.base}: ${vals}`, has && 'hat schon eine Kachel – die wandert hierher'].filter(Boolean).join(' · ') || 'ohne Nährwerte'}</small></span>
                </button>
              </li>
            );
          })}
        </ul>
        {!list.length && <p className="looked">Nichts gefunden.</p>}
      </> : <p className="hint hint--left">Noch keine anderen eigenen Produkte in diesem Bereich.</p>}
    </Sheet>
  );
}
