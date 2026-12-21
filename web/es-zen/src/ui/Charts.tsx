/** Karten und Grafiken für Überblick, Überblick je Workbook und die Ansicht beim Arzttermin (A370 aus Overview.tsx herausgelöst). */
import { type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import type { IconName } from '../../../src/workspace/icons';
import { MED_GROUPS, groupColor } from '../model/meds';
import { fixedScale, medSplit, scale } from '../model/report';
import { type Bands, IN_COL, SMALL, bandText, bandsOf } from '../model/bands';
import * as S from '../model/stats';
import { type Curve, type CurveLine, pointText, spanOf } from '../model/vitalCurve';

/** Zeichen je Bereich; die Farbe kommt aus der Klasse `c-…` (zen.css) und bleibt überall dieselbe */
const LOOK: Record<S.CatId, IconName> = { medikation: 'catHealth', essen: 'catFood', trinken: 'drop', naehr: 'catChart', gewicht: 'stats', koerper: 'pulse', aktiv: 'catSport', training: 'list', medi: 'catPlant', befinden: 'catHeart', schlaf: 'moon', arbeit: 'catJobs', notizen: 'note', momente: 'doc', gewohn: 'catClock', guttut: 'catGift', mind: 'catHeart' };
/** Die eine Zahl je Karte: Summe bei Bewegung, sonst der Schnitt der Tage mit Eintrag */
function big(x: S.Section): [string, string] | null {
  const c = x.charts[0]; const l = (c?.values ?? []).filter((v): v is number => v !== null);
  if (!c || !l.length || x.id === 'essen') return null;
  if (x.id === 'koerper') return null; // mehrere Werte: keine gemeinsame Zahl
  if (x.id === 'gewicht') return [c.show(l.at(-1)!), 'zuletzt'];
  const all = l.reduce((a, b) => a + b, 0);
  if (c.values.length === 1) return [c.show(all), 'an diesem Tag'];
  return x.id === 'aktiv' || x.id === 'training' || x.id === 'medi' || x.id === 'arbeit' ? [c.show(+all.toFixed(2)), 'insgesamt'] : [c.show(+(all / l.length).toFixed(x.id === 'schlaf' ? 2 : 0)), 'im Schnitt'];
}
/** Kopf einer Karte: Zeichen, Name und die eine Zahl */
/** A373 (F3): Steht ein Ring zum Soll da, nimmt er den Platz der einen Zahl ein – er nennt sie selbst */
export function CardHead({ x, ring }: { x: S.Section; ring?: ReactNode }) {
  const n = ring ? null : big(x);
  return <header className="card__head"><span className="card__icon" aria-hidden="true"><Icon name={LOOK[x.id]} size={22} /></span><h3>{x.name}</h3>{n && <p className="card__big"><b>{n[0]}</b><small>{n[1]}</small></p>}{ring}</header>;
}

/** A442 (Enrico 21.12. 12:15 „Farben der Medikamente und eine Legende … vorne immer nur einen farbigen Balken davor“): nur Erkennungszeichen der Art, keine Bewertung. Vorgelesen wird die Art als Wort */
const bar = (g: string) => ({ '--med': groupColor(g) }) as CSSProperties;
const Art = ({ g, t }: { g: string; t: string }) => { const n = MED_GROUPS.find((x) => x.id === g)?.name; return n && !t.includes(n) ? <span className="sr-only"> Art: {n}</span> : null; };
/** Sätze eines Abschnitts; bei Medikamenten der Name fett, davor der Balken */
export const Facts = ({ x }: { x: S.Section }) => <>{x.facts.map((f, i) => { const g = x.tones?.[i]; if (!g) return <p key={f} className="fact">{f}</p>; const [a, b] = medSplit(f); return <p key={f} className="fact medbar" style={bar(g)}><b>{a}</b><Art g={g} t={a} /><br />{b}</p>; })}</>;
/** Zeilen eines Tages */
export const DayLines = ({ r }: { r: S.Section['rows'][number] }) => <>{r.lines.map((t, i) => { const g = r.tones?.[i]; return <span key={i} className={g ? 'medbar' : undefined} style={g ? bar(g) : undefined}>{t}{g && <Art g={g} t={t} />}</span>; })}</>;
/** Legende „Farbe = Art“ zu den Balken */
export function MedKey({ x }: { x: S.Section }) { const l = S.tonesOf(x); return l.length ? <p className="medkey" data-fb="Farben der Arten"><span className="soft">Farbe = Art:</span>{l.map((g) => <span key={g.id} className="medkey__item medbar" style={bar(g.id)}>{g.name}</span>)}</p> : null; }

/** Zeiger und Pfeiltasten wählen einen Tag; sein Wert steht darunter (kein schwebendes Fenster, geht auch mit dem Finger) */
export function usePick(days: S.Col[], has: (i: number) => boolean) {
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
/** Erste und letzte Marke bündig am Rand, sobald die Spalten schmaler sind als ihr Datum (A445) */
export const Ticks = ({ days }: { days: S.Col[] }) => { const n = days.length, tight = n > 5, l = S.tickAt(n); return <div className="plot__x" aria-hidden="true">{l.map((i) => <span key={days[i]!.key} className={tight && n > 1 ? (i === 0 ? 'is-first' : i === n - 1 ? 'is-last' : undefined) : undefined} style={tight && i === 0 ? { left: 0 } : tight && i === n - 1 ? { right: 0 } : { left: `${((i + 0.5) / n) * 100}%` }}>{days[i]!.tick}</span>)}</div>; };
const PER = { Tag: 'Tag für Tag', Woche: 'Woche für Woche', Monat: 'Monat für Monat' };

/** `each` und `range` nutzt der Überblick je Workbook: eine Spalte ist dort ein Eintrag, die Skala geht immer von 0 bis 10 */
/**
 * A373 (F5): `aim` = Mindest-Soll je Tag, `limit` = Grenze je Tag. Tage mit erreichtem Soll bekommen einen Haken; blass werden Tage nur bei einem
 * eigenen Ziel (`pale`, wie seit A358) – nie beim offiziellen Standard. Über einer Grenze Bernstein (abschaltbar mit `calm`), immer mit Linie und Wort.
 */
export function DayChart({ chart, cols, days: span, aim, limit, pale = true, calm, say, each, range, mark }: { chart: S.Chart; /** Eigene Spalten (Workbook: ein Eintrag je Spalte) */ cols?: S.Col[]; /** Tage des Zeitraums – die Spalten wählt dann `viewCols` */ days?: string[]; aim?: number; limit?: number; pale?: boolean; calm?: boolean; /** Wort zur Linie, z. B. „Soll (DGE)“ */ say?: string; each?: string; range?: ReturnType<typeof scale>; /** A395 (G9): neutrale gestrichelte Linie ohne Haken, z. B. Zielgewicht */ mark?: { v: number; say: string } }) {
  const days = cols ?? S.viewCols(span ?? [], [chart.values]); const unit = S.unitOfCols(days); const cut = span && !cols ? S.cutText(days, span) : '';
  const c = span && !cols ? { ...chart, values: S.perCol(days, chart.values) } : chart;
  const line = aim ?? limit;
  const { lo, hi, marks } = range ?? scale(line || mark ? { ...c, values: [...c.values, ...(line ? [line] : []), ...(mark ? [mark.v] : [])] } : c);
  const pick = usePick(days, (i) => c.values[i] != null);
  const y = (v: number) => ((v - lo) / (hi - lo)) * 100;
  const x = (i: number) => ((i + 0.5) / days.length) * 100;
  const v = c.values[pick.i];
  const read = pick.i < 0 ? '' : `${days[pick.i]!.long}: ${v == null ? 'nichts eingetragen' : c.show(v)}`;
  const pts = c.values.flatMap((n, i) => (n === null ? [] : [[x(i), 100 - y(n)] as const]));
  return (
    <figure className="chart">
      <figcaption><b>{c.name}{unit !== 'Tag' ? <small className="soft">Tagesschnitt je {unit}</small> : null}{cut ? <small className="soft">{cut}</small> : null}{line ? <small className="soft">Linie: {say ?? 'dein Ziel'}, {limit ? 'höchstens' : 'mindestens'} {c.show(line).replace(/\.$/, '')}{limit ? '. Darüber mit Ausrufezeichen' : '. Erreicht mit Haken'}</small> : null}{mark && !line ? <small className="soft">Gestrichelt: {mark.say}</small> : null}</b><span aria-hidden="true">{read}</span></figcaption>
      <div className="plot">
        <div className="plot__y" aria-hidden="true">{marks.map((m) => <span key={m} style={{ bottom: `${y(m)}%` }}>{(c.axis ?? c.show)(m)}</span>)}</div>
        <div className="plot__in" {...pick.props} aria-label={`${c.name}. Mit den Pfeiltasten ${each ?? PER[unit]}.`} aria-valuetext={read}>
          {marks.map((m) => <i key={m} className="plot__line" style={{ bottom: `${y(m)}%` }} />)}
          {line ? <i className={limit ? 'plot__aim plot__aim--limit' : 'plot__aim'} style={{ bottom: `${y(line)}%` }} /> : null}
          {mark && !line ? <i className="plot__aim" style={{ bottom: `${y(mark.v)}%` }} /> : null}
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${(pick.i / days.length) * 100}%`, width: `${100 / days.length}%` }} />}
          {c.kind === 'bar'
            ? c.values.map((n, i) => (n ? <i key={days[i]!.key} className={`plot__bar${aim && n < aim && pale ? ' is-part' : ''}${aim && n >= aim ? ' is-done' : ''}${limit && n > limit ? ` is-over${calm ? ' is-calm' : ''}` : ''}`} style={{ left: `${x(i)}%`, height: `${y(n)}%`, width: `min(24px, ${72 / days.length}%)` }} /> : null))
            : <><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts.map((q) => q.join(',')).join(' ')} /></svg>{pts.map((q) => <i key={q[0]} className="plot__dot" style={{ left: `${q[0]}%`, top: `${q[1]}%` }} />)}</>}
        </div>
        <Ticks days={days} />
      </div>
    </figure>
  );
}

/** `full` = alle Zeilen, ohne Knopf zum Aufklappen (Ansicht beim Arzttermin) */
export function DotChart({ rows: raw, days: span, full }: { rows: S.DotRow[]; days: string[]; full?: boolean }) {
  const days = S.viewCols(span, raw.map((r) => r.values)); const unit = S.unitOfCols(days); const cut = S.cutText(days, span);
  const rows = raw.map((r) => ({ ...r, values: S.perCol(days, r.values, true) }));
  const sums = unit === 'Tag' ? null : S.dotSums(days, raw); const most = Math.max(1, ...(sums ?? []).flatMap((x) => x.days));
  const bars = !!sums || days.length > 10; // A445: viele Spalten – Säulen statt Punkte, die sich sonst überdecken
  const [all, setAll] = useState(!!full);
  const pick = usePick(days, (i) => rows.some((r) => r.values[i]));
  const some = sums && pick.i >= 0 ? sums.filter((x) => x.days[pick.i]).sort((x, y) => y.days[pick.i]! - x.days[pick.i]!) : [];
  const read = pick.i < 0 ? '' : `${days[pick.i]!.long}: ${(sums
    ? some.slice(0, 5).map((x) => `${x.name} an ${x.days[pick.i]} ${x.days[pick.i] === 1 ? 'Tag' : 'Tagen'} (${x.days[pick.i] === 1 ? '' : 'bis '}${S.levelText(x.top[pick.i]!)})`).join(', ') + (some.length > 5 ? ` und ${some.length - 5} weitere` : '')
    : rows.filter((r) => r.values[pick.i]).map((r) => `${r.name} (${S.levelText(r.values[pick.i]!)})`).join(', ')) || 'nichts eingetragen'}`;
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <figure className="chart chart--dots">
      <figcaption><b>Wann war was{cut ? <small className="soft">{cut}</small> : null}</b><span aria-hidden="true">{read}</span></figcaption>
      <p className="hint hint--left">{sums ? `Je höher die Säule, desto mehr Tage in ${unit === 'Monat' ? 'diesem Monat' : 'dieser Woche'} (höchstens ${most}).` : `${bars ? 'Je höher die Säule' : 'Je größer der Punkt'}, desto stärker: etwas · deutlich · stark`}</p>
      <div className={bars ? 'dots is-bars' : 'dots'}>
        <div className="dots__names" aria-hidden="true">{shown.map((r) => <span key={r.name}>{r.name}</span>)}</div>
        <div className="dots__in" {...pick.props} aria-label={`Befinden. Mit den Pfeiltasten ${PER[unit]}.`} aria-valuetext={read}>
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${(pick.i / days.length) * 100}%`, width: `${100 / days.length}%` }} />}
          {shown.map((r, k) => <div key={r.name} className="dots__row">{r.values.map((v, i) => (v ? <i key={days[i]!.key} data-v={v} style={{ left: `${((i + 0.5) / days.length) * 100}%`, ...(bars ? { width: `min(14px, ${74 / days.length}%)` } : {}), ...(sums ? { height: `${4 + (sums[k]!.days[i]! / most) * 19}px` } : {}) }} /> : null))}</div>)}
        </div>
        <Ticks days={days} />
      </div>
      {rows.length > 8 && !full && <button type="button" className="link link--wide" onClick={() => setAll(!all)}>{all ? 'Weniger zeigen' : `Alle ${rows.length} zeigen`}</button>}
    </figure>
  );
}

/**
 * A389: Kurve je Körperwert – jede Messung an ihrer Uhrzeit. Voller Punkt = in Ruhe (bzw. nüchtern), leerer Punkt = bei Bewegung, danach,
 * nachts oder ohne Angabe. Blutdruck: durchgezogen der obere, gestrichelt der untere Wert. Pfeiltasten gehen Messung für Messung.
 */
export function TimeChart({ curve: c }: { curve: Curve }) {
  const b = useMemo(() => bandsOf(c), [c]); // A446: viele Messungen – Balken je Tag, Woche oder Monat
  if (!b) return <PointChart curve={c} />;
  const rr = c.kind === 'rr'; const other = c.points.filter((q) => !q.rest).length; const calm = c.kind === 'zucker' ? 'nüchtern' : 'in Ruhe'; const not = c.kind === 'zucker' ? 'nach dem Essen, sonst' : 'bei Bewegung, danach, nachts';
  const key = rr ? ` Gefüllt der obere, umrandet der untere Wert.${other ? ` ${other} ${other === 1 ? 'Messung' : 'Messungen'} ${not} oder ohne Angabe sind dabei.` : ''}` : c.plain ? '' : other && other < c.points.length ? ` Gefüllt: ${calm}. Umrandet: ${not} oder ohne Angabe.` : ` ${other ? `Alle ${not} oder ohne Angabe` : `Alle ${calm}`} gemessen.`;
  return <BandChart name={c.name} sub={`${c.points.length} Messungen, ${spanOf(c)}`} hint={`Jeder Balken geht vom niedrigsten bis zum höchsten Wert ${IN_COL[b.unit]}.${key}`} bands={b} unit={c.unit} one="Messung" many="Messungen" range={c.range} />;
}
/** A446: Balken vom niedrigsten bis zum höchsten Wert – für Körperwerte und Skalen im Workbook */
export function BandChart(props: { name: string; sub?: string; hint: string; bands: Bands; unit: string; one: string; many: string; range?: [number, number] }) {
  const b = props.bands; const n = b.cols.length; const l = b.rows.flatMap((r) => r.spans.flatMap((s) => (s ? [s.lo, s.hi] : [])));
  const { lo, hi, marks } = props.range ? fixedScale(props.range[0], props.range[1]) : scale({ kind: 'line', values: l });
  const y = (v: number) => ((v - lo) / (hi - lo)) * 100; const pick = usePick(b.cols, (i) => b.count[i]! > 0); const read = bandText(b, pick.i, props.unit, props.one, props.many);
  const most = Math.max(1, ...(b.times ?? []).flatMap((m) => [...m.values()])); const side = b.rows.length > 1 && b.rows[1]!.name === 'sonst'; const slot = 100 / n;
  const by = side && n <= 20 ? `min(5px, ${slot * 0.22}%)` : ''; // in Ruhe und sonst dicht nebeneinander, bei vielen Spalten übereinander
  return (
    <figure className="chart chart--time chart--bands">
      <figcaption><b>{props.name}{props.sub && <small className="soft">{props.sub}</small>}</b><span aria-hidden="true">{read}</span></figcaption>
      <p className="hint hint--left">{props.hint}</p>
      <div className="plot">
        <div className="plot__y" aria-hidden="true">{marks.map((m) => <span key={m} style={{ bottom: `${y(m)}%` }}>{de(m)}</span>)}</div>
        <div className="plot__in" {...pick.props} aria-label={`${props.name}${props.unit ? ` in ${props.unit}` : ''}. Mit den Pfeiltasten ${PER[b.unit]}.`} aria-valuetext={read}>
          {marks.map((m) => <i key={m} className="plot__line" style={{ bottom: `${y(m)}%` }} />)}
          {pick.i >= 0 && <i className="plot__at" style={{ left: `${pick.i * slot}%`, width: `${slot}%` }} />}
          {b.times ? b.times.map((m, i) => [...m].map(([v, t]) => <i key={`${b.cols[i]!.key}-${v}`} className="plot__times" style={{ left: `${(i + 0.5) * slot}%`, bottom: `${y(v)}%`, width: `min(${(4 + (t / most) * 8).toFixed(1)}px, ${slot * 0.9}%)` }} />)) : b.rows.map((r, k) => r.spans.map((s, i) => (s ? <i key={`${k}-${b.cols[i]!.key}`} className={`plot__band${r.open ? ' is-open' : ''}`} style={{ left: `${(i + 0.5) * slot}%`, ...(by ? { marginLeft: k ? by : `calc(-1 * ${by})` } : {}), bottom: `${y(s.lo)}%`, height: `calc(${y(s.hi) - y(s.lo)}% + 6px)`, width: `min(10px, ${slot * (by ? 0.38 : 0.72)}%)` }} /> : null)))}
        </div>
        <Ticks days={b.cols} />
      </div>
    </figure>
  );
}
/** Kurve durch einzelne Punkte, ohne Zusammenfassen zu Balken – A447 auch für die Übungen (Enrico „immer in Gänze“) */
export function PointChart({ curve: c }: { curve: Curve }) {
  const [at, setAt] = useState(-1);
  const n = c.points.length; const i = at >= 0 && at < n ? at : n - 1; const x = c.points[i]!;
  const { lo, hi, marks } = c.range ? fixedScale(c.range[0], c.range[1]) /* A423: feste Achse bleibt genau so */ : scale({ kind: 'line', values: [...c.points.flatMap((q) => (q.v2 === undefined ? [q.v] : [q.v, q.v2])), ...(c.lines ?? []).flatMap((l) => l.pts.flatMap((q) => (q.v === null ? [] : [q.v])))] });
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const X = (q: { at: number }) => q.at * 100;
  const near = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); const f = (e.clientX - r.left) / r.width; setAt(c.points.reduce((b, q, k) => (Math.abs(q.at - f) < Math.abs(c.points[b]!.at - f) ? k : b), 0)); };
  const key = (e: KeyboardEvent) => {
    const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : step ? Math.max(0, Math.min(n - 1, i + step)) : -1;
    if (to >= 0) { e.preventDefault(); setAt(to); }
  };
  const read = pointText(c, x); const two = c.kind === 'rr'; const mixed = !c.plain && c.points.some((q) => !q.rest);
  const line = (get: (q: Curve['points'][number]) => number | undefined) => c.points.flatMap((q) => { const v = get(q); return v === undefined ? [] : [`${X(q)},${y(v)}`]; }).join(' ');
  const dot = (q: Curve['points'][number], v: number, k: number, lower?: true) => <i key={`${k}${lower ? 'u' : 'o'}`} className={`plot__dot${q.rest ? '' : ' is-open'}${k === i ? ' is-at' : ''}`} style={{ left: `${X(q)}%`, top: `${y(v)}%` }} />;
  return (
    <figure className={`chart chart--time${c.kind === 'energie' ? ' chart--energy' : ''}${n > SMALL ? ' is-many' : ''}`}>
      <figcaption><b>{c.name}<small className="soft">{c.sub ?? `${n} Messungen, ${spanOf(c)}`}</small></b><span aria-hidden="true">{read}</span></figcaption>
      {c.hint && <p className="hint hint--left">{c.hint}</p>}
      {(mixed || two) && <p className="hint hint--left">{[two && 'Durchgezogen der obere, gestrichelt der untere Wert.', mixed && `Voller Punkt: ${c.kind === 'zucker' ? 'nüchtern' : 'in Ruhe'} gemessen. Leerer Punkt: ${c.kind === 'zucker' ? 'nach dem Essen, sonst' : 'bei Bewegung, danach, nachts'} oder ohne Angabe.`].filter(Boolean).join(' ')}</p>}
      <div className="plot">
        <div className="plot__y" aria-hidden="true">{marks.map((m) => <span key={m} style={{ bottom: `${100 - y(m)}%` }}>{de(m)}</span>)}</div>
        <div className="plot__in" tabIndex={0} role="slider" aria-valuemin={1} aria-valuemax={n} aria-valuenow={i + 1} aria-valuetext={read}
          aria-label={`${c.name} in ${c.unit}. Mit den Pfeiltasten ${c.each ?? 'Messung für Messung'}.`}
          onPointerDown={near} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) near(e); }} onKeyDown={key}>
          {marks.map((m) => <i key={m} className="plot__line" style={{ bottom: `${100 - y(m)}%` }} />)}
          <i className="plot__at plot__at--thin" style={{ left: `${X(x)}%` }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{c.lines
            ? c.lines.flatMap((l, k) => parts(l, y).map((pts, j) => <polyline key={`${k}-${j}`} className={l.soft ? 'is-soft' : undefined} points={pts} />))
            : <><polyline points={line((q) => q.v)} />{two && <polyline className="is-lower" points={line((q) => q.v2)} />}</>}</svg>
          {c.points.map((q, k) => dot(q, q.v, k))}
          {two && c.points.map((q, k) => (q.v2 === undefined ? null : dot(q, q.v2, k, true)))}
        </div>
      </div>
      <div className="plot__x" aria-hidden="true">{c.ticks.map((t) => <span key={t.label + t.at} style={{ left: `${t.at * 100}%` }}>{t.label}</span>)}</div>
    </figure>
  );
}
const de = (v: number) => v.toLocaleString('de-DE');
/** A394 (E11): eine Linie in zusammenhängende Stücke zerlegt (Lücke bei `null`), auf Wunsch als Stufen */
export function parts(l: CurveLine, y: (v: number) => number): string[] {
  const out: string[][] = []; let cur: string[] | null = null; let prev: number | null = null;
  for (const q of l.pts) {
    if (q.v === null) { cur = null; prev = null; continue; }
    if (!cur) { cur = []; out.push(cur); } else if (l.step && prev !== null && prev !== q.v) cur.push(`${q.at * 100},${y(prev)}`);
    cur.push(`${q.at * 100},${y(q.v)}`); prev = q.v;
  }
  return out.map((x) => (x.length === 1 ? [x[0]!, x[0]!] : x).join(' '));
}
