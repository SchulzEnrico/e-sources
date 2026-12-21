/**
 * A370 (F-282, E6): der Bericht im Vollbild zum Zeigen, etwa beim Arzttermin – ohne Bedienelemente, nur das X oben links (auch Esc).
 * Derselbe Inhalt wie das PDF (`reportHead`, `sections`): nur Eingetragenes, keine Hinweise, keine Einordnung, keine Ziele.
 * Immer hell wie Papier, damit es auch in einer hellen Praxis lesbar ist.
 */
import { type CSSProperties, useLayoutEffect, useMemo, useRef } from 'react';
import { Icon } from '../../../src/components/Icon';
import { accentVars } from '../../../src/workspace/look';
import * as D from '../model/data';
import { atGlance, dayByDay, focus, medSplit, reportHead } from '../model/report';
import * as S from '../model/stats';
import { CardHead, DayChart, DotChart } from './Charts';
import { useAwake } from './useAwake';
import { useMason } from './useMason';

const when = (d: string, year: boolean) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', ...(year ? { year: '2-digit' } : {}) });
const Lines = ({ l }: { l: string[] }) => <>{l.map((t, i) => <span key={i}>{t}</span>)}</>;

export function Show(props: { state: D.State; profile: D.Profile; days: string[]; want: (c: S.CatId) => boolean; wem?: string; onClose: () => void }) {
  const { state, profile: p, days, want } = props;
  const ref = useRef<HTMLDialogElement>(null);
  useAwake(); const mason = useMason();
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); // Vorlesen beginnt beim Namen, die Pfeiltasten scrollen gleich
    return () => d.close(); // vor dem Abbau, sonst kehrt der Fokus nicht zum Knopf zurück
  }, []);
  const head = reportHead(p, days, want, props.wem); const one = days.length === 1;
  const { list, none } = useMemo(() => focus(S.sections(state, p, days, want, true), days), [state, p, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const cols = useMemo(() => S.colsOf(days), [days]);
  const glance = one ? list : list.filter(atGlance);
  return (
    <dialog ref={ref} className="show" data-theme="light" data-place="Beim Arzttermin zeigen" data-fb="Ansicht beim Arzttermin" style={accentVars(p.accent, 'light') as CSSProperties} aria-labelledby="show-name" onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); props.onClose(); }}>
      <header className="show__head">
        <button type="button" className="round" data-fb="Schließen" aria-label="Schließen" title="Schließen (Esc)" onClick={props.onClose}><Icon name="close" size={20} /></button>
        <div><h1 id="show-name" tabIndex={-1}>{head.title}</h1><p>{head.span}</p></div>
      </header>
      <div className="show__body">
        {head.facts && <p className="show__facts">{head.facts}</p>}
        <p className="show__note">{head.note}</p>
        <div className="cards" ref={mason}>
          {glance.map((x) => (
            <section key={x.id} className={`card c-${x.id}`} aria-label={x.name}>
              <CardHead x={x} />
              {x.empty ? x.facts.map((f) => <p key={f} className="fact">{f}</p>) : one ? <>{S.dayFacts(x).map((f) => <p key={f} className="fact">{f}</p>)}<ul className="show__rows">{x.rows[0]?.lines.map((l, i) => <li key={i}>{l}</li>)}</ul></> : <>
                <p className="show__note">{S.usedText(x, days.length)}</p>
                {x.charts.map((c) => <DayChart key={c.name} chart={c} cols={cols} />)}
                {x.dots && <DotChart full rows={x.dots} cols={cols} />}
                {x.facts.map((f) => { const [a, b] = x.id === 'medikation' ? medSplit(f) : ['', f]; return <p key={f} className="fact">{a && <><b>{a}</b><br /></>}{b}</p>; })}
              </>}
            </section>
          ))}
        </div>
        {none && <p className="show__note show__none">{none}</p>}
        {!one && dayByDay(list, p).length > 0 && <>
          <h2>Tag für Tag</h2>
          <p className="show__note">Alle Einträge zum Nachlesen, die neuesten zuerst</p>
          {dayByDay(list, p).map((x) => (
            <section key={x.id} className={`show__days c-${x.id}`} aria-label={`${x.name}, Tag für Tag`}>
              <h3>{x.name}</h3>
              {x.id === 'naehr' && x.facts.map((f) => <p key={f} className="show__note">{f}</p>)}
              <dl className="show__rows">{[...x.rows].reverse().map((r) => <div key={r.day}><dt>{when(r.day, days.length > 366)}</dt><dd><Lines l={r.lines} /></dd></div>)}</dl>
            </section>
          ))}
        </>}
      </div>
    </dialog>
  );
}
