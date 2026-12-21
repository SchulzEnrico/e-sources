/**
 * A441 (Enrico 21.12. 11:29 „Der Stand muss jetzt einmal glattgezogen werden“): Fenster „Einträge glattziehen“ (Menü). Rechnung in model/tidy.ts.
 * Oben, was sicher passt (schon eingeschaltet), darunter Vorschläge, die erst mit einem Ja zählen, zuletzt alles ohne passende Kachel.
 */
import { useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { poolById } from '../model/pool';
import { current, update } from '../model/store';
import * as T from '../model/tidy';
import { focusSoon } from './focusSoon';
import { useNote } from './Meds';
import { Sheet } from './Sheet';
import { daysText } from './MedSame';

const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;

/** „7,5 mg“ bricht nicht zwischen Zahl und Einheit um */
const tight = (s: string): string => s.replace(/(\d) (?=(?:mg|µg|g|ml|l)\b)/g, '$1\u00a0');

export function TidySheet({ state, profile: p, onClose, onBack }: { state: D.State; profile: D.Profile; onClose: () => void; onBack: () => void }) {
  const rows = useMemo(() => T.rowsOf(state, p), [state.foods, p]);
  const [own, setOwn] = useState<Record<string, string>>({}); const [off, setOff] = useState<string[]>([]); const [snap, setSnap] = useState(() => T.readSnap(p.id)); const [said, say] = useNote();
  const pick = (r: T.Row): string => own[r.key] ?? ''; const on = (r: T.Row): boolean => (r.sure ? !off.includes(r.key) : !!pick(r));
  const goal = (r: T.Row): string => pick(r) || r.to?.key || '';
  const set = (r: T.Row, k: string) => { setOwn((x) => ({ ...x, [r.key]: k })); setOff((l) => l.filter((x) => x !== r.key)); };
  const flip = (r: T.Row) => { if (on(r)) { if (r.sure) setOff((l) => [...l, r.key]); else setOwn(({ [r.key]: _, ...x }) => x); } else if (goal(r)) set(r, goal(r)); };
  const sure = rows.filter((r) => r.sure); const maybe = rows.filter((r) => !r.sure && r.to); const open = rows.filter((r) => !r.sure && !r.to); const chosen = rows.filter((r) => on(r) && goal(r)); const free = maybe.filter((r) => !r.note && r.kind !== 'med' && !on(r)) /* Mittel immer einzeln ansehen – der Bericht geht zum Arzt */;
  const go = () => {
    if (!chosen.length) return; const r = T.tidy(current(), p.id, Object.fromEntries(chosen.map((x) => [x.key, goal(x)]))); if (!r) { say('Es war nichts zu ändern.'); return; }
    const kept = T.keepSnap(r.snap); if (!kept && !window.confirm('Auf diesem Gerät ist kein Platz, um den Stand davor zu merken. Trotzdem glattziehen? Zurückholen geht dann nicht.')) return;
    update(() => r.state); setSnap(kept ? r.snap : null); setOwn({}); setOff([]); say(`${many(r.snap.n, 'Eintrag', 'Einträge')} angepasst`); focusSoon('.tidy__back, .tidy h3');
  };
  const back = () => { if (!snap) return; update((s) => T.untidy(s, snap)); T.dropSnap(p.id); setSnap(null); say('Stand davor ist zurück'); focusSoon('.tidy h3'); };
  const row = (r: T.Row) => {
    const now = r.goals.find((g) => g.key === goal(r)) ?? r.to; const id = `tidy-${r.key}`; const fixed = r.sure || r.goals.length < 2;
    return (
      <li key={r.key} className={`tidy__row${on(r) ? ' is-on' : ''}`} data-fb="Glattziehen: Zeile">
        <p id={id}><b>„{tight(r.name)}“</b><small className="soft">{r.kind === 'add' ? 'Dazu oder Zutat · ' : `${r.area} · `}{r.days.length ? daysText(r.days) : r.kind === 'plan' ? 'früherer Stand' : 'nur in der Auswahl'}</small></p>
        {r.note && <p className="hint hint--left">{r.note}</p>}
        {fixed ? <p className="tidy__to">{now && (now.name === r.name ? 'bekommt die heutigen Angaben der Kachel' : <>wird zu <b>„{tight(now.name)}“</b></>)}</p>
          : <label className="field">wird zu<select value={goal(r)} onChange={(e) => (e.target.value ? set(r, e.target.value) : setOwn(({ [r.key]: _, ...x }) => x))}>{!r.to && <option value="">Nicht ändern</option>}{r.goals.map((g) => <option key={g.key} value={g.key}>{g.name}</option>)}</select></label>}
        <button type="button" className="chip" aria-pressed={on(r)} aria-describedby={id} aria-disabled={!goal(r) || undefined} onClick={() => flip(r)}>Anpassen</button>
      </li>
    );
  };
  const hidden = p.off ?? [];
  return (
    <Sheet title="Einträge glattziehen" sub={p.name} onClose={onClose} onBack={onBack} foot={<button type="button" className="go" aria-disabled={!chosen.length || undefined} onClick={go}>{chosen.length ? `${many(chosen.length, 'Zeile', 'Zeilen')} glattziehen` : 'Nichts ausgewählt'}</button>}>
      <div className="tidy">
        <p className="took" role="status">{said && <><Icon name="check" size={16} /> {said}</>}</p>
        <p className="hint hint--left">Hier passt du frühere Einträge an deine heutigen Kacheln an: Name, Stärke und Nährwerte. Tage, Uhrzeiten und Mengen bleiben, wie du sie eingetragen hast; eine fehlende Menge kommt aus der Kachel. Die früheren Namen stehen danach nicht mehr zur Auswahl.</p>
        {snap && <button type="button" className="btn btn--wide tidy__back" onClick={back}><Icon name="undo" size={18} /> <span>Stand davor zurückholen<small className="soft">{many(snap.n, 'Eintrag', 'Einträge')}, glattgezogen am {new Date(snap.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></span></button>}
        {!rows.length && <><h3 tabIndex={-1}>Alles glatt</h3><p>Alle Einträge passen zu deinen Kacheln.</p></>}
        {sure.length > 0 && <><h3 tabIndex={-1}>Passt sicher</h3><ul className="tidy__list">{sure.map(row)}</ul></>}
        {maybe.length > 0 && <><h3 tabIndex={-1}>Ist das dasselbe?</h3>{free.length > 1 && <button type="button" className="btn tidy__all" onClick={() => { setOwn((x) => ({ ...x, ...Object.fromEntries(free.map((r) => [r.key, goal(r)])) })); focusSoon('.sheet__foot button'); }}><Icon name="check" size={16} /> Alle {free.length} Vorschläge annehmen</button>}{maybe.some((r) => r.note || r.kind === 'med') && <p className="hint hint--left">Medikamente und Zeilen mit einem Hinweis schaltest du einzeln ein.</p>}<ul className="tidy__list">{maybe.map(row)}</ul></>}
        {open.length > 0 && <details className="more"><summary>Ohne passende Kachel ({open.length})</summary><p className="hint hint--left">Diese Einträge bleiben, wie sie sind, solange du keine Kachel wählst.</p><ul className="tidy__list">{open.map(row)}</ul></details>}
        {hidden.length > 0 && <details className="more tidy__off"><summary>Nicht mehr in der Auswahl ({hidden.length})</summary><ul className="order">{hidden.map((k) => { const name = poolById(k)?.name ?? state.foods.find((f) => f.id === k)?.name ?? 'Früheres Produkt'; return <li key={k}><span>{name}</span><button type="button" className="btn" aria-label={`${name} wieder zeigen`} onClick={() => { update((s) => D.editProfile(s, p.id, (x) => { const l = (x.off ?? []).filter((y) => y !== k); return { ...x, off: l.length ? l : undefined }; })); say(`Wieder da: ${name}`); focusSoon('.tidy__off summary, .tidy h3'); }}>Wieder zeigen</button></li>; })}</ul></details>}
      </div>
    </Sheet>
  );
}
