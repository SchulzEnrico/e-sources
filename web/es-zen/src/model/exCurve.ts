/**
 * A447 (F-282): Kurve je Übung im selben Aufbau wie alle anderen Kurven – mit Achse, Tagen und Antippen (Leitsatz „weitestgehend gleicher
 * Aufbau“). Immer über alle Trainings (Enrico 21.12. 14:55 und 14:57 „immer in Gänze“), jedes Training ein Punkt, nie Balken je Woche oder
 * Monat, nie bewertet. Reine Rechnung, kein Browser.
 */
import * as D from './data';
import { pointsOf } from './training';
import { de } from './units';
import { type Curve, type CurvePoint, PAD, ticksOf } from './vitalCurve';

const long = (d: string, year: boolean) => D.dayDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', ...(year ? { year: 'numeric' as const } : {}) });
const noon = (d: string): number => { const [y, m, t] = d.split('-').map(Number) as [number, number, number]; return Date.UTC(y, m - 1, t) / 60000 + 720; };

/** `none` = Satz statt Kurve (weniger als zwei Trainings oder eine Übung, die nur abgehakt wird) */
export function exCurve(p: Parameters<typeof pointsOf>[0], ex: string, name: string, all = false): { curve?: Curve; none?: string } {
  const l = pointsOf(p, ex, undefined, name);
  if (!l.length) return { none: `Noch kein Training mit „${name}“. Ab zwei Trainings steht hier die Kurve.` };
  const year = l[0]!.day.slice(0, 4) !== l.at(-1)!.day.slice(0, 4); const first = long(l[0]!.day, year), last = long(l.at(-1)!.day, year);
  if (l.every((x) => x.text === 'erledigt')) return { none: `„${name}“ wird nur abgehakt: ${l.length === 1 ? `ein Training, am ${first}` : `${l.length} Trainings, ${first === last ? `am ${first}` : `${first} bis ${last}`}`}. Eine Kurve gibt es bei Wiederholungen oder Sekunden.` };
  if (l.length < 2) return { none: `Bisher ein Training mit „${name}“ (${first}). Ab zwei Trainings steht hier die Kurve.` };
  const sek = l.some((x) => / s(?:$|,| je)/.test(x.text)); const unit = sek ? 'Sekunden' : 'Wiederholungen'; const sets = l.some((x) => x.text.includes(' · '));
  const n = l.map((x, k) => noon(x.day) + k * 0.001); const a = n[0]!, b = n.at(-1)!; const w = Math.max(1, b - a); const v = l.map((x) => x.v);
  const points = l.map((x, k): CurvePoint => ({ at: PAD + ((n[k]! - a) / w) * (1 - 2 * PAD), v: x.v, rest: true, day: x.day, time: '', text: `${long(x.day, year)}: ${x.text}${x.text.includes(' · ') ? `, zusammen ${de(x.v)}${sek ? ' s' : ''}` : ''}` }));
  return { curve: { kind: 'uebung', name, unit, points, plain: true, ticks: ticksOf(a - 720, b - 720) /* Punkte ohne Uhrzeit liegen mittags – so steht der Tag genau darunter */, each: 'Training für Training',
    sub: `${l.length} Trainings, ${first === last ? first : `${first} bis ${last}`}${all ? ' (alle, nicht nur der Zeitraum)' : ''}`,
    hint: `${unit}${sets ? ', alle Sätze zusammen' : ' je Training'}. Höchster Wert ${de(Math.max(...v))}, niedrigster ${de(Math.min(...v))}.` } };
}
