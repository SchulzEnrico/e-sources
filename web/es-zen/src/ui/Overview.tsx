/** A355 (F-282, E1/E2/E4/E5, M9): Überblick – Zeitraum und Kategorien gelten für Ansicht, Bericht und Tabellen gleich. */
import { Icon } from '../../../src/components/Icon';
import type { IconName } from '../../../src/workspace/icons';
import type { AimId } from '../model/aims';
import { AimBoard, AimDays } from './Aims';
import { type KeyboardEvent, type PointerEvent, useMemo, useState } from 'react';
import * as D from '../model/data';
import { scale } from '../model/report';
import * as S from '../model/stats';
import { tables } from '../model/table';
import { update } from '../model/store';
import { FileButton, PdfButton, tableFile } from './PdfButton';
import { ModeDial } from './Wheel';

/** Zeichen je Bereich; die Farbe kommt aus der Klasse `c-…` (zen.css) und bleibt überall dieselbe */
const LOOK: Record<S.CatId, IconName> = { essen: 'catFood', trinken: 'drop', naehr: 'catChart', gewicht: 'stats', aktiv: 'catSport', medi: 'catPlant', befinden: 'catHeart', schlaf: 'moon', notizen: 'note', momente: 'doc' };
const AIM_AT: Record<string, AimId> = { 'Getrunken am Tag': 'trinken', 'Minuten am Tag': 'bewegung' };
/** Die eine Zahl je Karte: Summe bei Bewegung, sonst der Schnitt der Tage mit Eintrag */
function big(x: S.Section): [string, string] | null {
  const c = x.charts[0]; const l = (c?.values ?? []).filter((v): v is number => v !== null);
  if (!c || !l.length || x.id === 'essen') return null;
  if (x.id === 'gewicht') return [c.show(l.at(-1)!), 'zuletzt'];
  const all = l.reduce((a, b) => a + b, 0);
  if (c.values.length === 1) return [c.show(all), 'an diesem Tag'];
  return x.id === 'aktiv' || x.id === 'medi' ? [c.show(+all.toFixed(2)), 'insgesamt'] : [c.show(+(all / l.length).toFixed(x.id === 'schlaf' ? 2 : 0)), 'im Schnitt'];
}

const dm = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
const wd = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });

export function Overview(props: { state: D.State; profile: D.Profile; today: string; onDay: (d: string) => void }) {
  const { state, profile: p, today } = props;
  const view = p.view;
  const span = S.SPANS.find((s) => s.id === view?.span)?.id ?? 'w';
  const [pick, setPick] = useState(''); // Zeitraum „Tag“: beginnt immer bei heute
  const days = useMemo(() => S.daysOf(view, today, pick), [view, today, pick]);
  const one = span === 't' ? days[0]! : '';
  const list = useMemo(() => S.sections(state, p, days), [state, p, days]);
  const want = (c: S.CatId) => S.isOn(p, c);
  const set = (v: Partial<NonNullable<D.Profile['view']>>) => update((s) => D.editProfile(s, p.id, (x) => ({ ...x, view: { ...x.view, ...v } })));
  const empty = !list.length;
  const csv = async () => {
    const t = tables(state, p, days, want);
    return tableFile(t, `ES-zen_Tabellen_${days[0]}${days.length > 1 ? `_bis_${days.at(-1)}` : ''}`);
  };
  return (
    <div className="pad__body over">
      <div className="over__top">
        <div>
          <ModeDial small label="Zeitraum" options={S.SPANS.map((s) => ({ id: s.id, name: s.name }))} value={span} onChange={(id) => set({ span: id, ...(id === 'frei' && !view?.from ? { from: days[0], to: days.at(-1) } : {}) })} />
          {one && <div className="oneday"><button type="button" className="round" aria-label="Einen Tag zurück" title="Einen Tag zurück" onClick={() => setPick(D.addDays(one, -1))}><Icon name="arrowLeft" size={20} /></button><label className="field">Welcher Tag?<input type="date" max={today} value={one} onChange={(e) => e.target.value && setPick(e.target.value)} /></label><button type="button" className="round" aria-label="Einen Tag vor" title="Einen Tag vor" aria-disabled={one >= today} onClick={() => one < today && setPick(D.addDays(one, 1))}><Icon name="arrowRight" size={20} /></button></div>}
          {span === 'frei' && <div className="nutri"><label className="field">Von<input type="date" max={today} value={days[0]} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label><label className="field">Bis<input type="date" max={today} value={days.at(-1)} onChange={(e) => e.target.value && set({ to: e.target.value })} /></label></div>}
          <p className="hint" role="status">{one ? D.dayName(one, today) : S.spanText(days)}</p>
        </div>
      </div>
      <AimBoard state={state} profile={p} day={one || today} today={today} label={one ? undefined : 'Heute'} />
      {!one && <AimDays state={state} profile={p} days={days} show={wd} />}
      {empty && <p className="over__none">{one ? 'An diesem Tag ist hier nichts eingetragen.' : 'In diesem Zeitraum ist hier nichts eingetragen.'}</p>}
      <div className="cards">
        {list.map((x) => (
          <section key={x.id} className={`card c-${x.id}`} aria-label={x.name}>
            <header className="card__head"><span className="card__icon" aria-hidden="true"><Icon name={LOOK[x.id]} size={22} /></span><h3>{x.name}</h3>{big(x) && <p className="card__big"><b>{big(x)![0]}</b><small>{big(x)![1]}</small></p>}</header>
            {days.length === 1 ? <OneDay x={x} onDay={props.onDay} /> : <>
            <p className="hint hint--left">Eingetragen an {x.used} von {days.length} {days.length === 1 ? 'Tag' : 'Tagen'}</p>
            {x.charts.map((c) => <DayChart key={c.name} chart={c} days={days} aim={AIM_AT[c.name] && (c.name !== 'Minuten am Tag' || x.id === 'aktiv' || x.id === 'medi') ? p.aims?.[x.id === 'medi' ? 'ruhe' : AIM_AT[c.name]!] : undefined} />)}
            {x.dots && <DotChart rows={x.dots} days={days} />}
            {x.facts.map((f) => <p key={f} className="fact">{f}</p>)}
            <details className="more"><summary>Tag für Tag</summary><ul className="rows" data-fb="Überblick: Tag">{[...x.rows].reverse().map((r) => <li key={r.day} className="row"><button type="button" aria-label={`${wd(r.day)} öffnen: ${r.lines.join(', ')}`} onClick={() => props.onDay(r.day)}><span className="row__time row__time--day">{wd(r.day)}</span><span className="row__what">{r.lines.map((l, i) => <small key={i}>{l}</small>)}</span></button></li>)}</ul></details>
            </>}
          </section>
        ))}
      </div>
      <h3 className="over__more">Auswahl und Mitnehmen</h3>
        <fieldset className="chips"><legend>Was soll dabei sein?</legend>
          {S.catsFor(p).map((c) => <button key={c.id} type="button" className="chip" aria-pressed={want(c.id)} onClick={() => update((s) => D.editProfile(s, p.id, (x) => S.toggleCat(x, c.id)))}>{c.name}</button>)}
        </fieldset>
      <div className="files" role="group" aria-label="Mitnehmen">
        <PdfButton label={one ? 'Tagesbericht als PDF' : 'Bericht als PDF'} hint="Zum Beispiel für den Arzttermin" off={empty} make={(m) => m.healthPdf(state, p, days, want)} />
        <FileButton label="Tabellen für Excel" hint="Je Bereich eine CSV-Datei" icon="table" what="Datei" off={empty} make={csv} />
      </div>
      <p className="hint hint--left">Bericht und Tabellen enthalten genau das, was hier gewählt ist. Notizen und Workbooks sind nur dabei, wenn du sie antippst. Verschickt wird nichts von selbst.</p>
    </div>
  );
}

/** Zeitraum „Tag“: Summen und alle Zeilen, ohne Grafik */
function OneDay({ x, onDay }: { x: S.Section; onDay: (d: string) => void }) {
  const r = x.rows[0];
  return <>{S.dayFacts(x).map((f) => <p key={f} className="fact">{f}</p>)}{r && <ul className="oneday__list">{r.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}{r && <button type="button" className="link" onClick={() => onDay(r.day)}>Diesen Tag öffnen</button>}</>;
}
/** Zeiger und Pfeiltasten wählen einen Tag; sein Wert steht darunter (kein schwebendes Fenster, geht auch mit dem Finger) */
function usePick(days: string[], has: (i: number) => boolean) {
  const [at, setAt] = useState(-1);
  const i = at < days.length ? at : -1;
  const point = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - r.left) / r.width) * days.length)))); };
  const key = (e: KeyboardEvent) => {
    const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? days.length - 1 : step ? Math.max(0, Math.min(days.length - 1, (i < 0 ? (step > 0 ? -1 : days.length) : i) + step)) : -1;
    if (to >= 0) { e.preventDefault(); setAt(to); }
  };
  const last = days.reduce((a, _, k) => (has(k) ? k : a), -1);
  return { i: i < 0 ? last : i, props: { tabIndex: 0, role: 'slider' as const, 'aria-valuemin': 1, 'aria-valuemax': days.length, 'aria-valuenow': (i < 0 ? last : i) + 1, onPointerDown: point, onPointerMove: (e: PointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse' || e.buttons) point(e); }, onKeyDown: key } };
}
const Ticks = ({ days }: { days: string[] }) => { const step = Math.max(1, Math.ceil(days.length / 4)); return <div className="plot__x" aria-hidden="true">{days.map((d, i) => (i % step === 0 ? <span key={d} style={{ left: `${((i + 0.5) / days.length) * 100}%` }}>{dm(d)}</span> : null))}</div>; };

function DayChart({ chart: c, days, aim }: { chart: S.Chart; days: string[]; aim?: number }) {
  const { lo, hi, marks } = scale(aim ? { ...c, values: [...c.values, aim] } : c);
  const pick = usePick(days, (i) => c.values[i] != null);
  const y = (v: number) => ((v - lo) / (hi - lo)) * 100;
  const x = (i: number) => ((i + 0.5) / days.length) * 100;
  const v = c.values[pick.i];
  const read = pick.i < 0 ? '' : `${wd(days[pick.i]!)}: ${v == null ? 'nichts eingetragen' : c.show(v)}`;
  const pts = c.values.flatMap((n, i) => (n === null ? [] : [[x(i), 100 - y(n)] as const]));
  return (
    <figure className="chart">
      <figcaption><b>{c.name}{aim ? <small className="soft">Linie: dein Ziel, {c.show(aim)}</small> : null}</b><span aria-hidden="true">{read}</span></figcaption>
      <div className="plot">
        <div className="plot__y" aria-hidden="true">{marks.map((m) => <span key={m} style={{ bottom: `${y(m)}%` }}>{c.show(m)}</span>)}</div>
        <div className="plot__in" {...pick.props} aria-label={`${c.name}. Mit den Pfeiltasten Tag für Tag.`} aria-valuetext={read}>
          {marks.map((m) => <i key={m} className="plot__line" style={{ bottom: `${y(m)}%` }} />)}
          {aim ? <i className="plot__aim" style={{ bottom: `${y(aim)}%` }} /> : null}
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${(pick.i / days.length) * 100}%`, width: `${100 / days.length}%` }} />}
          {c.kind === 'bar'
            ? c.values.map((n, i) => (n ? <i key={days[i]} className={aim && n < aim ? 'plot__bar is-part' : 'plot__bar'} style={{ left: `${x(i)}%`, height: `${y(n)}%`, width: `min(24px, ${72 / days.length}%)` }} /> : null))
            : <><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts.map((q) => q.join(',')).join(' ')} /></svg>{pts.map((q) => <i key={q[0]} className="plot__dot" style={{ left: `${q[0]}%`, top: `${q[1]}%` }} />)}</>}
        </div>
      </div>
      <Ticks days={days} />
    </figure>
  );
}

function DotChart({ rows, days }: { rows: S.DotRow[]; days: string[] }) {
  const [all, setAll] = useState(false);
  const pick = usePick(days, (i) => rows.some((r) => r.values[i]));
  const read = pick.i < 0 ? '' : `${wd(days[pick.i]!)}: ${rows.filter((r) => r.values[pick.i]).map((r) => `${r.name} (${S.levelText(r.values[pick.i]!)})`).join(', ') || 'nichts eingetragen'}`;
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <figure className="chart chart--dots">
      <figcaption><b>Wann war was</b><span aria-hidden="true">{read}</span></figcaption>
      <p className="hint hint--left">Je größer der Punkt, desto stärker: etwas · deutlich · stark</p>
      <div className="dots">
        <div className="dots__names" aria-hidden="true">{shown.map((r) => <span key={r.name}>{r.name}</span>)}</div>
        <div className="dots__in" {...pick.props} aria-label="Befinden. Mit den Pfeiltasten Tag für Tag." aria-valuetext={read}>
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${(pick.i / days.length) * 100}%`, width: `${100 / days.length}%` }} />}
          {shown.map((r) => <div key={r.name} className="dots__row">{r.values.map((v, i) => (v ? <i key={days[i]} data-v={v} style={{ left: `${((i + 0.5) / days.length) * 100}%` }} /> : null))}</div>)}
        </div>
      </div>
      <Ticks days={days} />
      {rows.length > 8 && <button type="button" className="link link--wide" onClick={() => setAll(!all)}>{all ? 'Weniger zeigen' : `Alle ${rows.length} zeigen`}</button>}
    </figure>
  );
}
