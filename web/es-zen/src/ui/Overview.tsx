/** A355 (F-282, E1/E2/E4/E5, M9): Überblick – Zeitraum und Kategorien gelten für Ansicht, Bericht und Tabellen gleich. */
import { Icon } from '../../../src/components/Icon';
import type { IconName } from '../../../src/workspace/icons';
import type { Aims } from '../model/aims';
import { AimBoard, AimDays } from './Aims';
import { HabitCard } from './Habits';
import { TipCard, TipSheet } from './Tips';
import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useState } from 'react';
import * as D from '../model/data';
import { scale } from '../model/report';
import * as S from '../model/stats';
import { tables } from '../model/table';
import { update } from '../model/store';
import { KINDS } from '../model/vitals';
import { FileButton, PdfButton, tableFile } from './PdfButton';

/** Zeichen je Bereich; die Farbe kommt aus der Klasse `c-…` (zen.css) und bleibt überall dieselbe */
const LOOK: Record<S.CatId, IconName> = { essen: 'catFood', trinken: 'drop', naehr: 'catChart', gewicht: 'stats', koerper: 'pulse', aktiv: 'catSport', medi: 'catPlant', befinden: 'catHeart', schlaf: 'moon', arbeit: 'catJobs', notizen: 'note', momente: 'doc', gewohn: 'catClock' };
const AIM_AT: Record<string, keyof Aims> = { 'Getrunken am Tag': 'trinken', 'Minuten am Tag': 'bewegung' };
/** Die eine Zahl je Karte: Summe bei Bewegung, sonst der Schnitt der Tage mit Eintrag */
function big(x: S.Section): [string, string] | null {
  const c = x.charts[0]; const l = (c?.values ?? []).filter((v): v is number => v !== null);
  if (!c || !l.length || x.id === 'essen') return null;
  if (x.id === 'koerper') return null; // mehrere Werte: keine gemeinsame Zahl
  if (x.id === 'gewicht') return [c.show(l.at(-1)!), 'zuletzt'];
  const all = l.reduce((a, b) => a + b, 0);
  if (c.values.length === 1) return [c.show(all), 'an diesem Tag'];
  return x.id === 'aktiv' || x.id === 'medi' || x.id === 'arbeit' ? [c.show(+all.toFixed(2)), 'insgesamt'] : [c.show(+(all / l.length).toFixed(x.id === 'schlaf' ? 2 : 0)), 'im Schnitt'];
}

const STEP: Record<string, string> = { t: 'Einen Tag', w: 'Eine Woche', m: 'Einen Monat', j: 'Ein Jahr' };
const LAST: Record<string, string> = { w: 'Letzte 7 Tage', m: 'Letzte 30 Tage', j: 'Letzte 12 Monate' };
const wd = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });

export function Overview(props: { state: D.State; profile: D.Profile; today: string; onDay: (d: string) => void; onHelp: () => void; onTests: () => void }) {
  const { state, profile: p, today } = props;
  const view = p.view;
  const span = S.SPANS.find((s) => s.id === view?.span)?.id ?? 'w';
  const [pick, setPick] = useState(''); // letzter Tag des Zeitraums; leer = heute
  useEffect(() => setPick(''), [span]);
  const days = useMemo(() => S.daysOf(view, today, pick), [view, today, pick]);
  const one = span === 't' ? days[0]! : '';
  const all = useMemo(() => S.sections(state, p, days), [state, p, days]); const list = all.filter((x) => x.id !== 'gewohn'); // die Gewohnheiten haben oben immer ihre eigene Karte
  const cols = useMemo(() => S.colsOf(days), [days]);
  const want = (c: S.CatId) => S.isOn(p, c);
  const set = (v: Partial<NonNullable<D.Profile['view']>>) => update((s) => D.editProfile(s, p.id, (x) => ({ ...x, view: { ...x.view, ...v } })));
  const [setup, setSetup] = useState(false);
  const empty = !all.length; const habits = want('gewohn'); const parts = habits ? S.habitParts(state, p) : []; const kinds = KINDS.filter((k) => p.vitals?.some((v) => v.kind === k.id));
  const csv = async () => {
    const t = tables(state, p, days, want);
    return tableFile(t, `ES-zen_Tabellen_${days[0]}${days.length > 1 ? `_bis_${days.at(-1)}` : ''}`);
  };
  return (
    <div className="pad__body over">
      <nav className="days" aria-label="Zeitraum verschieben">
        {span !== 'frei' && <button type="button" className="round" aria-label={`${STEP[span]} zurück`} title={`${STEP[span]} zurück`} onClick={() => setPick(D.addDays(days.at(-1)!, -days.length))}><Icon name="arrowLeft" size={18} /></button>}
        <div className="days__now">
          <h2 aria-live="polite">{one ? D.dayName(one, today) : span === 'frei' ? 'Eigener Zeitraum' : days.at(-1) === today ? LAST[span] : S.SPANS.find((x) => x.id === span)!.name}</h2>
          {!one && <p className="days__from">{S.spanText(days)}</p>}
          {one && <span className="days__pick"><input type="date" aria-label="Tag aus dem Kalender wählen" max={today} value={one} onChange={(e) => e.target.value && setPick(e.target.value)} /></span>}
          {span !== 'frei' && days.at(-1) !== today && <button type="button" className="link" onClick={() => setPick('')}>Zurück zu heute</button>}
        </div>
        {span !== 'frei' && <button type="button" className="round" aria-label={`${STEP[span]} vor`} title={`${STEP[span]} vor`} aria-disabled={days.at(-1)! >= today} onClick={() => days.at(-1)! < today && setPick(D.addDays(days.at(-1)!, days.length))}><Icon name="arrowRight" size={18} /></button>}
      </nav>
      {span === 'frei'
        ? <div className="nutri over__free"><label className="field">Von<input type="date" max={today} value={days[0]} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label><label className="field">Bis<input type="date" max={today} value={days.at(-1)} onChange={(e) => e.target.value && set({ to: e.target.value })} /></label></div>
        : <button type="button" className="link link--tiles" onClick={() => set({ span: 'frei', from: days[0], to: days.at(-1) })}>Eigenen Zeitraum wählen</button>}
      <AimBoard state={state} profile={p} day={one || today} today={today} label={one ? undefined : 'Heute'} />
      {!one && <AimDays state={state} profile={p} days={days} show={wd} />}
      <TipCard state={state} profile={p} day={days.at(-1)!} today={today} onSetup={() => setSetup(true)} />
      <div className="cards">
        {list.map((x) => (
          <section key={x.id} className={`card c-${x.id}`} aria-label={x.name}>
            <header className="card__head"><span className="card__icon" aria-hidden="true"><Icon name={LOOK[x.id]} size={22} /></span><h3>{x.name}</h3>{big(x) && <p className="card__big"><b>{big(x)![0]}</b><small>{big(x)![1]}</small></p>}</header>
            {days.length === 1 ? <OneDay x={x} onDay={props.onDay} /> : <>
            <p className="hint hint--left">Eingetragen an {x.used} von {days.length} {days.length === 1 ? 'Tag' : 'Tagen'}</p>
            {x.charts.map((c) => <DayChart key={c.name} chart={c} cols={cols} aim={AIM_AT[c.name] && (c.name !== 'Minuten am Tag' || x.id === 'aktiv' || x.id === 'medi') ? p.aims?.[x.id === 'medi' ? 'ruhe' : AIM_AT[c.name]!] : undefined} />)}
            {x.dots && <DotChart rows={x.dots} cols={cols} />}
            {x.facts.map((f) => <p key={f} className="fact">{f}</p>)}
            <details className="more"><summary>Tag für Tag</summary><ul className="rows" data-fb="Überblick: Tag">{[...x.rows].reverse().map((r) => <li key={r.day} className="row"><button type="button" aria-label={`${wd(r.day)} öffnen: ${r.lines.join(', ')}`} onClick={() => props.onDay(r.day)}><span className="row__time row__time--day">{wd(r.day)}</span><span className="row__what">{r.lines.map((l, i) => <small key={i}>{l}</small>)}</span></button></li>)}</ul></details>
            </>}
          </section>
        ))}
        <HabitCard state={state} profile={p} day={days.at(-1)!} today={today} onHelp={props.onHelp} onTests={props.onTests} none={!list.length && <p className="over__none">{one ? 'An diesem Tag ist hier nichts eingetragen.' : 'In diesem Zeitraum ist hier nichts eingetragen.'}</p>} />
      </div>
      <h3 className="over__more">Auswahl und Mitnehmen</h3>
        <fieldset className="chips"><legend>Was soll dabei sein?</legend>
          {S.catsFor(p).map((c) => <button key={c.id} type="button" className="chip" aria-pressed={want(c.id)} onClick={() => update((s) => D.editProfile(s, p.id, (x) => S.toggleCat(x, c.id)))}>{c.name}</button>)}
        </fieldset>
        {want('koerper') && kinds.length > 1 && <fieldset className="chips"><legend>Welche Körperwerte?</legend>{kinds.map((k) => <button key={k.id} type="button" className="chip" aria-pressed={S.vitalOn(p, k.id)} onClick={() => update((s) => D.editProfile(s, p.id, (x) => S.toggleVital(x, k.id)))}>{k.name}</button>)}</fieldset>}
        {parts.length > 1 && <fieldset className="chips"><legend>Welche Gewohnheiten?</legend>{parts.map((k) => <button key={k.id} type="button" className="chip" aria-pressed={S.habitOn(p, k.id)} onClick={() => update((s) => D.editProfile(s, p.id, (x) => S.toggleHabit(x, k.id)))}>{k.name}</button>)}</fieldset>}
      <button type="button" className="btn btn--wide" onClick={() => setSetup(true)}><Icon name="sliders" size={18} /> <span>Hinweise einstellen<small className="soft">Zucker, Fette, Arbeitszeit und Schlaf einzeln abschalten</small></span></button>
      {setup && <TipSheet profile={p} onClose={() => setSetup(false)} />}
      <div className="files" role="group" aria-label="Mitnehmen">
        <PdfButton label={one ? 'Tagesbericht als PDF' : 'Bericht als PDF'} hint={habits ? 'Mit Gewohnheiten. Nicht verschlüsselt.' : 'Zum Beispiel für den Arzttermin. Nicht verschlüsselt.'} off={empty} make={(m) => m.healthPdf(state, p, days, want)} />
        <FileButton label="Tabellen für Excel" hint={habits ? 'Mit Gewohnheiten. Nicht verschlüsselt.' : 'Je Bereich eine CSV-Datei. Nicht verschlüsselt.'} icon="table" what="Datei" off={empty} make={csv} />
      </div>
      <p className="hint hint--left">Bericht und Tabellen enthalten genau das, was hier gewählt ist. Notizen, Workbooks und Gewohnheiten sind nur dabei, wenn du sie antippst. Verschickt wird nichts von selbst.</p>
    </div>
  );
}

/** Zeitraum „Tag“: Summen und alle Zeilen, ohne Grafik */
function OneDay({ x, onDay }: { x: S.Section; onDay: (d: string) => void }) {
  const r = x.rows[0];
  return <>{S.dayFacts(x).map((f) => <p key={f} className="fact">{f}</p>)}{r && <ul className="oneday__list">{r.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}{r && <button type="button" className="link" onClick={() => onDay(r.day)}>Diesen Tag öffnen</button>}</>;
}
/** Zeiger und Pfeiltasten wählen einen Tag; sein Wert steht darunter (kein schwebendes Fenster, geht auch mit dem Finger) */
function usePick(days: S.Col[], has: (i: number) => boolean) {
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
const Ticks = ({ days }: { days: S.Col[] }) => { const step = Math.max(1, Math.ceil(days.length / 4)); return <div className="plot__x" aria-hidden="true">{days.map((d, i) => (i % step === 0 ? <span key={d.key} style={{ left: `${((i + 0.5) / days.length) * 100}%` }}>{d.tick}</span> : null))}</div>; };

/** `each` und `range` nutzt der Überblick je Workbook: eine Spalte ist dort ein Eintrag, die Skala geht immer von 0 bis 10 */
export function DayChart({ chart, cols: days, aim, each, range }: { chart: S.Chart; cols: S.Col[]; aim?: number; each?: string; range?: ReturnType<typeof scale> }) {
  const month = days.some((d) => d.at.length > 1);
  const c = month ? { ...chart, values: S.perCol(days, chart.values) } : chart;
  const { lo, hi, marks } = range ?? scale(aim ? { ...c, values: [...c.values, aim] } : c);
  const pick = usePick(days, (i) => c.values[i] != null);
  const y = (v: number) => ((v - lo) / (hi - lo)) * 100;
  const x = (i: number) => ((i + 0.5) / days.length) * 100;
  const v = c.values[pick.i];
  const read = pick.i < 0 ? '' : `${days[pick.i]!.long}: ${v == null ? 'nichts eingetragen' : c.show(v)}`;
  const pts = c.values.flatMap((n, i) => (n === null ? [] : [[x(i), 100 - y(n)] as const]));
  return (
    <figure className="chart">
      <figcaption><b>{c.name}{month ? <small className="soft">Tagesschnitt je Monat</small> : null}{aim ? <small className="soft">Linie: dein Ziel, {c.show(aim)}</small> : null}</b><span aria-hidden="true">{read}</span></figcaption>
      <div className="plot">
        <div className="plot__y" aria-hidden="true">{marks.map((m) => <span key={m} style={{ bottom: `${y(m)}%` }}>{(c.axis ?? c.show)(m)}</span>)}</div>
        <div className="plot__in" {...pick.props} aria-label={`${c.name}. Mit den Pfeiltasten ${each ?? (month ? 'Monat für Monat' : 'Tag für Tag')}.`} aria-valuetext={read}>
          {marks.map((m) => <i key={m} className="plot__line" style={{ bottom: `${y(m)}%` }} />)}
          {aim ? <i className="plot__aim" style={{ bottom: `${y(aim)}%` }} /> : null}
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${(pick.i / days.length) * 100}%`, width: `${100 / days.length}%` }} />}
          {c.kind === 'bar'
            ? c.values.map((n, i) => (n ? <i key={days[i]!.key} className={aim && n < aim ? 'plot__bar is-part' : 'plot__bar'} style={{ left: `${x(i)}%`, height: `${y(n)}%`, width: `min(24px, ${72 / days.length}%)` }} /> : null))
            : <><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts.map((q) => q.join(',')).join(' ')} /></svg>{pts.map((q) => <i key={q[0]} className="plot__dot" style={{ left: `${q[0]}%`, top: `${q[1]}%` }} />)}</>}
        </div>
      </div>
      <Ticks days={days} />
    </figure>
  );
}

function DotChart({ rows: raw, cols: days }: { rows: S.DotRow[]; cols: S.Col[] }) {
  const month = days.some((d) => d.at.length > 1);
  const rows = month ? raw.map((r) => ({ ...r, values: S.perCol(days, r.values, true) })) : raw;
  const [all, setAll] = useState(false);
  const pick = usePick(days, (i) => rows.some((r) => r.values[i]));
  const read = pick.i < 0 ? '' : `${days[pick.i]!.long}: ${rows.filter((r) => r.values[pick.i]).map((r) => `${r.name} (${S.levelText(r.values[pick.i]!)})`).join(', ') || 'nichts eingetragen'}`;
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <figure className="chart chart--dots">
      <figcaption><b>Wann war was</b><span aria-hidden="true">{read}</span></figcaption>
      <p className="hint hint--left">Je größer der Punkt, desto stärker: etwas · deutlich · stark{month ? '. Je Monat zählt der stärkste Tag.' : ''}</p>
      <div className="dots">
        <div className="dots__names" aria-hidden="true">{shown.map((r) => <span key={r.name}>{r.name}</span>)}</div>
        <div className="dots__in" {...pick.props} aria-label={`Befinden. Mit den Pfeiltasten ${month ? 'Monat für Monat' : 'Tag für Tag'}.`} aria-valuetext={read}>
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${(pick.i / days.length) * 100}%`, width: `${100 / days.length}%` }} />}
          {shown.map((r) => <div key={r.name} className="dots__row">{r.values.map((v, i) => (v ? <i key={days[i]!.key} data-v={v} style={{ left: `${((i + 0.5) / days.length) * 100}%` }} /> : null))}</div>)}
        </div>
      </div>
      <Ticks days={days} />
      {rows.length > 8 && <button type="button" className="link link--wide" onClick={() => setAll(!all)}>{all ? 'Weniger zeigen' : `Alle ${rows.length} zeigen`}</button>}
    </figure>
  );
}
