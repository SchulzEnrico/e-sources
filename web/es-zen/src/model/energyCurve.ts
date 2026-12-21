/**
 * A394 (F-282, Doc A390 E11, Enrico 19.12. 10:34): Kurve „gegessen und getrunken“ und Bedarf im Überblick, gezeichnet von `TimeChart`.
 *
 * - Zeitraum „Tag“: Linie „gegessen und getrunken“ über die Uhrzeit, die mit jedem Eintrag steigt (bei heute bis jetzt), dazu der Bedarf
 *   als gestrichelte Stufenlinie, die mit jeder Bewegung höher wird. Eigenes oder ärztliches Ziel: eine gerade Linie.
 * - Woche, Monat, eigener Zeitraum: je Tag ein Punkt „gegessen“ und eine Linie „Bedarf“; im Jahr je Monat der Schnitt der Tage mit Werten.
 * - Ohne Farbe für drüber oder drunter, kein Wort dazu (Schutzregeln E8). Tage ohne Nährwerte sind eine Lücke, nie 0.
 * - Nie in der Ausnahmesituation (`inHalt`) und nur, wenn das Tagesziel „Mahlzeiten“ auf „Energie“ steht (`byEnergy`, damit auch nur mit
 *   sichtbaren Nährwerten). Nicht in Bericht, Tabellen und Arzttermin.
 */
import * as D from './data';
import { byEnergy, goalOf, inHalt } from './energy';
import { noValues, sollOf } from './soll';
import * as S from './stats';
import { de } from './units';
import { type Curve, type CurveLine, type CurvePoint, type CurveTick, PAD } from './vitalCurve';

const DAY = 1440;
const minOf = (t: string | undefined): number | null => { const m = /^(\d{1,2}):(\d{2})/.exec(t ?? ''); return m ? Math.min(DAY, +m[1]! * 60 + +m[2]!) : null; };
const posOf = (min: number) => PAD + (min / DAY) * (1 - 2 * PAD);
const kcal = (n: number) => `${de(Math.round(n))} kcal`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
/** Wie die zweite Linie heißt – je nach Herkunft des Ziels */
const goalName = (from: 'arzt' | 'eigen' | 'standard' | undefined) => (from === 'arzt' ? 'ärztlich festgelegt' : from === 'eigen' ? 'dein Ziel' : 'Bedarf');

type St = Pick<D.State, 'foods'>;
const eats = (s: St, p: D.Profile, day: string) => D.entriesOf(p, day).filter((e) => e.cat === 'essen' || e.cat === 'trinken').map((e) => ({ e, k: D.entryNutrients(s, e).kcal })).filter((x): x is { e: D.Entry; k: number } => x.k != null);

/** Darf die Kurve überhaupt erscheinen? (Ausnahmesituation, Rad „Energie · Anzahl“, Nährwerte) */
export const energyCurveOn = (p: D.Profile, today: string): boolean => byEnergy(p) && !inHalt(p, today) && D.showsNumbers(p);

export function energyCurveOf(s: St, p: D.Profile, days: string[], today: string, now = nowMin()): Curve | null {
  if (!days.length || !energyCurveOn(p, today)) return null;
  return days.length === 1 ? dayCurve(s, p, days[0]!, today, now) : spanCurve(s, p, days);
}

function dayCurve(s: St, p: D.Profile, day: string, today: string, now: number): Curve | null {
  const l = eats(s, p, day).map((x) => ({ ...x, m: minOf(x.e.time || x.e.sort) })).sort((a, b) => (a.m ?? DAY / 2) - (b.m ?? DAY / 2));
  if (!l.length) return null;
  const end = day === today ? Math.max(now, ...l.map((x) => x.m ?? DAY / 2)) : DAY;
  const goal = sollOf(p, 'kcal', day);
  // Bedarf: ohne Sport ab 0 Uhr, jede Bewegung hebt ihn zu ihrer Uhrzeit; ohne Uhrzeit zählt sie von Anfang an
  const need = goal?.from === 'standard' ? goalOf(p, day)?.need : undefined;
  const steps = need ? need.moves.map((m) => ({ m: minOf(m.time), k: m.kcal })) : [];
  const needAt = (min: number) => (need ? need.base + steps.filter((x) => x.m === null || x.m <= min).reduce((a, x) => a + x.k, 0) : goal?.v ?? 0);
  let sum = 0;
  const points: CurvePoint[] = l.map(({ e, k, m }) => {
    sum += k; const at = posOf(m ?? DAY / 2);
    return { at, v: sum, rest: true, day, time: e.time, text: `${e.time || e.label || 'ohne Uhrzeit'}: ${e.name} (+${kcal(k)}). ${day === today ? 'Bisher' : 'Bis dahin'} ${kcal(sum)} gegessen und getrunken${goal ? `. ${need ? 'Bedarf mit der Bewegung bis dahin' : goalName(goal.from) === 'dein Ziel' ? 'Dein Ziel' : 'Ärztlich festgelegt'}: ${kcal(needAt(m ?? DAY / 2))}` : ''}` };
  });
  const eaten: CurveLine = { name: 'gegessen und getrunken', step: true, pts: [{ at: posOf(0), v: 0 }, ...points.map((q) => ({ at: q.at, v: q.v })), { at: posOf(end), v: sum }] };
  const lines: CurveLine[] = [eaten];
  if (goal) {
    const marks = [0, ...steps.flatMap((x) => (x.m === null || x.m === 0 ? [] : [x.m])).sort((a, b) => a - b), DAY];
    lines.push({ name: goalName(goal.from), step: true, soft: true, pts: marks.map((m) => ({ at: posOf(m), v: needAt(m) })) });
  }
  const open = noValues(s, p, [day]);
  return {
    kind: 'energie', name: 'Energie über den Tag', unit: 'kcal', plain: true, points, lines, each: 'Eintrag für Eintrag',
    sub: `${l.length === 1 ? '1 Eintrag' : `${l.length} Einträge`} mit Werten${open ? `, ${open === 1 ? '1 Eintrag' : `${open} Einträge`} ohne Werte zählen nicht mit` : ''}`,
    hint: `Durchgezogen: gegessen und getrunken, soweit angegeben – steigt mit jedem Eintrag.${goal ? ` Gestrichelt: ${need ? 'dein Bedarf an diesem Tag – steigt mit jeder Bewegung' : goal.from === 'arzt' ? 'ärztlich festgelegt' : 'dein Ziel'}.` : ''}`,
    ticks: [0, 6, 12, 18, 24].map((h) => ({ at: posOf(h * 60), label: `${h} Uhr` })),
  };
}

function spanCurve(s: St, p: D.Profile, days: string[]): Curve | null {
  const ate = days.map((d) => { const l = eats(s, p, d); return l.length ? l.reduce((a, x) => a + x.k, 0) : null; });
  const cols = S.viewCols(days, [ate]); const unit = S.unitOfCols(cols); const month = unit !== 'Tag'; const cut = S.cutText(cols, days);
  const goals = days.map((d) => sollOf(p, 'kcal', d));
  const ateC = S.perCol(cols, ate); const needC = S.perCol(cols, goals.map((g) => g?.v ?? null));
  const n = cols.length; const at = (i: number) => (n === 1 ? 0.5 : PAD + (i / (n - 1)) * (1 - 2 * PAD));
  const name = goalName(goals.filter(Boolean).at(-1)?.from);
  const points: CurvePoint[] = cols.flatMap((c, i): CurvePoint[] => {
    const v = ateC[i]; if (v == null) return [];
    const g = needC[i]; const day = days[c.at.at(-1)!]!; const open = month ? 0 : noValues(s, p, [day]);
    return [{ at: at(i), v, rest: true, day, time: '', text: month
      ? `${c.long}: im Schnitt ${kcal(v)} je Tag mit Werten${g == null ? '' : `. ${name === 'Bedarf' ? 'Bedarf' : name === 'dein Ziel' ? 'Dein Ziel' : 'Ärztlich festgelegt'} im Schnitt ${kcal(g)}`}`
      : `${c.long}: ${kcal(v)} gegessen und getrunken${open ? `, ${open === 1 ? '1 Eintrag' : `${open} Einträge`} ohne Werte` : ''}${g == null ? '' : `. ${name === 'Bedarf' ? 'Bedarf an diesem Tag' : name === 'dein Ziel' ? 'Dein Ziel' : 'Ärztlich festgelegt'}: ${kcal(g)}`}` }];
  });
  if (!points.length) return null;
  const lines: CurveLine[] = needC.some((v) => v != null) ? [{ name, soft: true, pts: needC.map((v, i) => ({ at: at(i), v })) }] : [];
  const ticks: CurveTick[] = S.tickAt(n).map((i) => ({ at: at(i), label: cols[i]!.tick }));
  const open = noValues(s, p, days);
  return {
    kind: 'energie', name: 'Gegessen und Bedarf', unit: 'kcal', plain: true, points, lines, ticks, each: unit === 'Monat' ? 'Monat für Monat' : unit === 'Woche' ? 'Woche für Woche' : 'Tag für Tag',
    sub: `${points.length} ${unit === 'Monat' ? (points.length === 1 ? 'Monat' : 'Monate') : unit === 'Woche' ? (points.length === 1 ? 'Woche' : 'Wochen') : points.length === 1 ? 'Tag' : 'Tage'} mit Werten${open ? `, ${open === 1 ? '1 Eintrag' : `${de(open)} Einträge`} ohne Werte zählen nicht mit` : ''}${cut ? `. ${cut}` : ''}`,
    hint: `Punkte: gegessen und getrunken ${month ? 'im Schnitt je Tag' : 'je Tag'}, soweit angegeben. Tage ohne Werte bleiben leer.${lines.length ? ` Gestrichelt: ${name === 'Bedarf' ? 'dein Bedarf je Tag, mit Bewegung' : name}.` : ''}`,
  };
}
