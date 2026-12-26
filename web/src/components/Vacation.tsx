/**
 * A542 (F-116, Enrico 26.12.2026): Urlaub im Dialog „Cases & Spaces“, unter dem Zeitplan. In dieser Zeit ist durchgehend Feierabend,
 * die Rechnung steht in `afterWork.ts`. Entfernen geht ohne Rückfrage, „Rückgängig“ steht am Ort.
 */
import { type FormEvent, useRef, useState } from 'react';
import * as AW from '../workspace/afterWork';
import { AFTER_WORK_TEXT as AT } from '../workspace/terms';
import type { Vacation, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { dayText } from '../workspace/dayText';
import { Icon } from './Icon';

const rangeOf = (v: Vacation) => AT.vacRange(dayText(v.from), dayText(v.to));

export function VacationPart({ ws, dispatch, say }: { ws: Workspace; dispatch: (a: Action) => void; say: (text: string) => void }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const [undo, setUndo] = useState<{ list: Vacation[]; range: string } | null>(null);
  const box = useRef<HTMLElement>(null);
  const now = Date.now();
  const today = AW.dayKey(now);
  const list = (ws.vacation ?? []).filter((v) => v.to >= today);
  const put = (next: Vacation[]) => dispatch({ type: 'vacation', list: next, now: Date.now() });
  const focus = (sel: string) => window.setTimeout(() => box.current?.querySelector<HTMLElement>(sel)?.focus(), 0);
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!from || !to) return setError(AT.vacNeed);
    if (to < from) return setError(AT.vacOrder);
    if (to < today) return setError(AT.vacPast);
    const next = AW.parseVacation([...list, { from, to }]) ?? [];
    if ([...list, { from, to }].some((x) => !next.some((v) => v.from <= x.from && x.to <= v.to))) return setError(AT.vacFull(AW.VACATION_MAX));
    put(next);
    say(AT.vacAdded(rangeOf({ from, to })));
    setFrom('');
    setTo('');
    setError('');
    setUndo(null);
    focus('input[type=date]');
  };
  const remove = (v: Vacation) => {
    setUndo({ list, range: rangeOf(v) });
    put(list.filter((x) => x !== v));
    say(AT.vacRemoved(rangeOf(v)));
    focus('.cases__undo button');
  };
  return (
    <section ref={box} className="cases__space cases__vac" aria-labelledby="cases-vac">
      <h3 id="cases-vac" className="cases__subhead">{AT.vacHead}</h3>
      <p className="help__text">{AT.vacIntro}</p>
      {undo && (
        <p className="layouts__undo cases__undo" role="status">
          {AT.vacRemoved(undo.range)}{' '}
          <button type="button" className="help__run" onClick={() => { put(undo.list); say(AT.vacBack(undo.range)); setUndo(null); focus('input[type=date]'); }}>{AT.vacUndo}</button>
        </p>
      )}
      {list.length > 0 && (
        <ul className="cases__list" aria-label={AT.vacList}>
          {list.map((v) => (
            <li key={v.from} className="cases__vacrow">
              <span>{rangeOf(v)}{v.from <= today ? ` · ${AT.vacRuns}` : ''}</span>
              <button type="button" className="help__run" aria-label={AT.vacRemoveOf(rangeOf(v))} onClick={() => remove(v)}>{AT.vacRemove}</button>
            </li>
          ))}
        </ul>
      )}
      <form className="cases__planrow" onSubmit={add} noValidate>
        <label className="cases__time">
          <span>{AT.vacFrom}</span>
          <input type="date" value={from} max={to || undefined} aria-invalid={!!error} onChange={(e) => { setFrom(e.target.value); setError(''); }} />
        </label>
        <label className="cases__time">
          <span>{AT.vacTo}</span>
          <input type="date" value={to} min={from || today} aria-invalid={!!error} onChange={(e) => { setTo(e.target.value); setError(''); }} />
        </label>
        <button type="submit" className="help__run"><Icon name="plus" size={13} className="icon icon--inline" /> {AT.vacAdd}</button>
        {error && <span className="layouts__error" role="alert">{error}</span>}
      </form>
    </section>
  );
}
