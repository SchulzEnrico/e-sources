import { SPREAD_TEXT } from '../workspace/terms';
import { useMemo, useState } from 'react';
import * as Ps from '../workspace/persons';
import type { Workspace } from '../workspace/types';
import { shiftDay } from '../workspace/notes';
import { TASKS_TEXT as TX } from '../workspace/terms';

/**
 * V297 (Leitsatz „weitestgehend gleicher Aufbau“): eine Leiste für die Mehrfachauswahl von Aufgaben – in „Alle Aufgaben“
 * (Task Desk, Cockpit) und in jeder To-do-Liste gleich: Zahl, „Erledigt“, „Auf morgen“, „Fällig am …“, „Zuständig“,
 * „Alle gezeigten wählen“/„Keine wählen“, „Fertig“ (Esc). Meldungen und „Rückgängig“ zeigt der Ort, der die Leiste trägt.
 */
export function TaskPickBar(p: {
  ws: Workspace;
  today: string;
  count: number;
  total: number;
  /** „Auf morgen“ möglich (eine gewählte ist überfällig oder heute fällig) */
  canLater: boolean;
  onCheck: () => void;
  onLater?: () => void;
  onDue?: (day: string) => void;
  onWho?: (person: string) => void;
  /** V321 (F-276): Auswahl verteilen … (To-do und Kanban) */
  onSpread?: () => void;
  onAll: () => void;
  onNone: () => void;
  onEnd: () => void;
}) {
  const [dueSet, setDueSet] = useState(() => shiftDay(p.today, 1));
  const [whoSet, setWhoSet] = useState('');
  // gleiche Liste wie „Zuständig“ in der Notiz: „ich“ zuerst, dann nach Name
  const people = useMemo(() => Ps.personList(p.ws), [p.ws]);
  const all = p.count === p.total && p.total > 0;
  const due = () => p.count && dueSet && p.onDue?.(dueSet);
  const who = () => p.count && p.onWho?.(whoSet);
  return (
    <div className="tdk__pickbar" role="group" aria-label={TX.pickBar} onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), p.onEnd())}>
      <span className="tdk__pickn" role="status">{TX.picked(p.count)}</span>
      <button type="button" className="help__run" disabled={!p.count} onClick={p.onCheck} title={TX.checkManyHint(p.count)}>
        <span aria-hidden="true">☑︎</span> {TX.checkMany}
      </button>
      {p.onLater && (
        <button type="button" className="help__run" disabled={!p.canLater} onClick={p.onLater} title={TX.laterManyHint}>
          <span aria-hidden="true">→</span> {TX.laterMany}
        </button>
      )}
      {p.onDue && (
        <span className="tdk__pickset" role="group" aria-label={TX.dueManyHint}>
          <label className="tdk__picklbl">
            {TX.dueMany}
            <input type="date" value={dueSet} onChange={(e) => setDueSet(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), due())} />
          </label>
          <button type="button" className="help__run" disabled={!p.count || !dueSet} onClick={due} title={TX.dueManyHint}>
            {TX.dueManySet}
          </button>
        </span>
      )}
      {p.onWho && (
        <span className="tdk__pickset" role="group" aria-label={TX.whoManyHint}>
          <label className="tdk__picklbl">
            {TX.whoMany}
            <select value={whoSet} onChange={(e) => setWhoSet(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), who())}>
              <option value="">{TX.whoNobody}</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="help__run" disabled={!p.count} onClick={who} title={TX.whoManyHint}>
            {TX.whoManySet}
          </button>
        </span>
      )}
      {p.onSpread && (
        <button type="button" className="help__run tdk__spread" disabled={!p.count} onClick={p.onSpread} title={SPREAD_TEXT.menuHint}>
          {SPREAD_TEXT.menuPick(p.count)}
        </button>
      )}
      <button type="button" className="help__run" onClick={all ? p.onNone : p.onAll}>
        {all ? TX.pickNone : TX.pickAll}
      </button>
      <button type="button" className="help__run tdk__pickend" onClick={p.onEnd} title={TX.pickDoneHint}>
        {TX.pickDone}
      </button>
    </div>
  );
}

/** V297: Name der Person für Meldungen („jetzt bei …“) – leer = niemand. */
export const personName = (ws: Workspace, id: string): string => (id ? Ps.personById(ws, id)?.name ?? '' : '');
