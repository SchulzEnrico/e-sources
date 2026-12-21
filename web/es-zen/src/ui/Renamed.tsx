/**
 * A449 (Enrico 21.12.2026 „Ja, gleich anbieten“): Nach dem Umbenennen einer Kachel direkt unter „Änderungen übernehmen“ fragen, ob die früheren
 * Einträge mitkommen – ein Baustein für alle Kacheln. Rechnung in model/rename.ts. „Rückgängig“ bleibt stehen, solange das Fenster offen ist.
 */
import { type ReactNode, useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as R from '../model/rename';
import { current, update, useZen } from '../model/store';
import { type Snap, untidy } from '../model/tidy';
import { focusSoon } from './focusSoon';
import { daysText } from './MedSame';

const many = (n: number): string => `${n} ${n === 1 ? 'früherer Eintrag' : 'frühere Einträge'}`;

export interface Renamed { /** Frage samt Antwort, sonst nichts */ el: ReactNode; id?: string; /** nach dem Umbenennen aufrufen; `before` = Kennung davor, falls sie sich dabei geändert hat. Sagt, ob es etwas zu fragen gibt */ ask: (kind: R.RenKind, id: string, old: R.OldName, before?: string) => boolean }
/** `back`: wohin der Fokus nach „So lassen“ geht */
export function useRenamed(pid: string, back = '.tileapply__go'): Renamed {
  const zen = useZen(); const [at, setAt] = useState<R.RenAt | null>(null); const [snap, setSnap] = useState<Snap | null>(null);
  const r = useMemo(() => (at ? R.renamesOf(zen, pid, at) : null), [zen, pid, at]);
  const ask: Renamed['ask'] = (kind, id, old, before = id) => { const next: R.RenAt = { kind, id, olds: at && at.kind === kind && at.id === before ? [...at.olds, old] : [old] }; const x = R.renamesOf(current(), pid, next); setSnap(null); setAt(next); return x.n + x.skip > 0; };
  const go = () => { if (!at) return; const x = R.rename(current(), pid, at); if (!x) return; update(() => x.state); setSnap(x.snap); focusSoon('.renamed button'); };
  const undo = () => { if (!snap) return; update((s) => untidy(s, snap)); setSnap(null); focusSoon('.renamed button'); };
  const med = at?.kind === 'med' || at?.kind === 'plan'; const olds = [...new Set(at?.olds.map((x) => x.name))].filter((x) => x !== r?.name).map((x) => `„${x}“`).join(' oder ');
  const more = r && r.skip > 0 && <p className="hint hint--left">{r.skip === 1 ? '1 Eintrag bleibt, wie er ist, weil sich damit mehr ändern würde als der Name.' : `${r.skip} Einträge bleiben, wie sie sind, weil sich damit mehr ändern würde als der Name.`} Ansehen kannst du das im Menü unter „Frühere Einträge anpassen“.</p>;
  const el = !at || !r || (!r.n && !r.skip && !snap) ? null : (
    <div className="ask renamed" role="group" aria-label="Frühere Einträge mit umbenennen?" data-fb="Frühere Einträge mit umbenennen">
      {snap ? <>
        <p role="status">{snap.n === 1 ? '1 Eintrag heißt' : `${snap.n} Einträge heißen`} jetzt <b>„{r.name}“</b>.</p>
        <button type="button" className="btn" onClick={undo}><Icon name="undo" size={16} /> Rückgängig</button>
      </> : r.n > 0 && <>
        <p role="status"><b>{many(r.n)}</b> ({daysText(r.days)}) {r.n === 1 ? 'heißt' : 'heißen'} noch {olds}. Auch in <b>„{r.name}“</b> umbenennen?</p>
        <p className="hint hint--left">{med ? 'Sag nur Ja, wenn es dasselbe Mittel ist. ' : ''}Es ändert sich nur der Name. Tage, Uhrzeiten und Mengen bleiben.</p>
        <button type="button" className="btn" onClick={go}><Icon name="check" size={16} /> Ja, mit umbenennen</button>
        <button type="button" className="btn" onClick={() => { setAt(null); focusSoon(back); }}>So lassen</button>
      </>}
      {more}
    </div>
  );
  return { el, ask, ...(at ? { id: at.id } : {}) };
}
