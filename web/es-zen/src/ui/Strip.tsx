/** A446: Leiste „an welchen Tagen“ – ein Aussehen für Tagesziele, Gewohnheiten und „So oft genommen“ (Rechnung in model/strip.ts) */
import { useMemo } from 'react';
import * as D from '../model/data';
import type { Use } from '../model/habitRate';
import { type Cell, ofDays, oftenText, stripOf } from '../model/strip';
import { Ticks, usePick } from './Charts';

const wd = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
export interface Mark { /** Klasse am Tag, z. B. `is-pause` */ cls?: string; /** Wort im Feld, nur wenn Platz ist */ word?: string; /** Text zum Vorlesen und beim Zeigen mit der Maus */ say: string }
export function Strip(props: { name: string; days: string[]; parts: readonly number[]; first: string; skip?: (i: number) => boolean; mark: (i: number) => Mark }) {
  const { days, first } = props; const { cells, unit } = stripOf(days, props.parts, first, props.skip); const cols = cells.map((c) => c.col); const n = cells.length;
  const pick = usePick(cols, (i) => cells[i]!.of > 0); const day = unit === 'Tag'; const wide = n <= 10;
  const say = (c: Cell) => { const i = c.col.at[0]!; return `${c.col.long}: ${!day ? (c.of ? ofDays(c.n, c.of) : 'zählt nicht') : days[i]! < first ? 'vor dem ersten Tag mit ES-zen' : props.mark(i).say}`; };
  const row = (
    <div className={`aimday__row${n > 31 ? ' is-tight' : ''}`} {...(day ? { 'aria-hidden': true } : { ...pick.props, 'aria-label': `${props.name}. Mit den Pfeiltasten ${unit} für ${unit}.`, 'aria-valuetext': pick.i >= 0 ? say(cells[pick.i]!) : '' })}>
      {cells.map((c, k) => { const i = c.col.at[0]!; const none = day ? days[i]! < first || !first : !c.of; const m = day && !none ? props.mark(i) : null;
        return <i key={c.col.key} title={say(c)} className={[none && 'is-leer', !none && (day ? c.part >= 1 : c.n > 0) && 'is-done', m?.cls, !day && k === pick.i && 'is-at'].filter(Boolean).join(' ') || undefined}><i style={{ height: `${c.part * 100}%` }} />{wide && m?.word && <small>{m.word}</small>}</i>; })}
    </div>
  );
  return (
    <div className="strip">
      {!day && pick.i >= 0 && <p className="hint hint--left strip__say" aria-hidden="true">{say(cells[pick.i]!)}</p>}
      {row}
      {day && n <= 7 ? <div className="aimday__names" aria-hidden="true">{cols.map((c) => <span key={c.key}>{wd(days[c.at[0]!]!)}</span>)}</div> : <Ticks days={cols} />}
      {day && <p className="sr-only">{cells.map(say).join('; ')}</p>}
    </div>
  );
}
/** A446: Zählung und Leiste je Stoff bzw. Art; der gewählte Zeitraum zählt mit, nicht nur 7 und 30 Tage. Nur gezählt, nie bewertet. */
export function HowOften(props: { name: string; uses: Use[]; group: string; days: string[]; first: string }) {
  const { uses, group, days, first } = props; const day = days.at(-1)!;
  const has = useMemo(() => new Set(uses.filter((x) => x.group === group).map((x) => x.day)), [uses, group]);
  return <><p className="habit__head"><b>{props.name}</b><span>{oftenText(has, day, first, days.length)}</span></p>
    {days.length > 1 && <Strip name={props.name} days={days} parts={days.map((d) => (has.has(d) ? 1 : 0))} first={first} mark={(i) => ({ say: has.has(days[i]!) ? 'eingetragen' : 'nichts eingetragen' })} />}</>;
}
export const stripKey = (n: number): string => (n > 1 ? ` Leiste: gefüllt heißt eingetragen${n > 45 ? ', je voller, desto mehr Tage' : ''}.` : '');
