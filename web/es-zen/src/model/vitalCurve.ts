/**
 * A389 (Enrico 19.12. 08:54 „Hier fehlt mir auch noch eine Kurve wie beim Gewicht“): Kurve je Körperwert im Überblick.
 * Jede Messung ist ein Punkt an ihrer echten Uhrzeit – auch wenn alle an einem Tag liegen, wo die Grafik je Tag nur einen Punkt hätte.
 * Kein Schnitt, keine Bewertung: Ob in Ruhe gemessen wurde, zeigt nur die Form des Punkts (voll = in Ruhe bzw. nüchtern).
 * Blutdruck mit zwei Linien (oberer und unterer Wert).
 */
import type { Profile } from './data';
import * as D from './data';
import { KINDS, type Vital, type VitalId, toShown, unitOf } from './vitals';

export interface CurvePoint { /** Lage 0…1 auf der Zeitachse der Kurve */ at: number; v: number; v2?: number; /** in Ruhe bzw. nüchtern (oder ohne solche Angabe beim Wert) */ rest: boolean; day: string; time: string; when?: string; /** A394 (E11): eigener Text unter der Grafik statt `pointText` */ text?: string }
export interface CurveTick { at: number; label: string }
/** A394 (E11): eine gezeichnete Linie; `v: null` = Lücke. `step`: waagerecht bis zum nächsten Punkt, dann senkrecht. `soft`: gestrichelt und blass */
export interface CurveLine { name: string; pts: { at: number; v: number | null }[]; step?: true; soft?: true }
export interface Curve {
  kind: VitalId | 'energie' | 'mind' | 'uebung'; name: string; unit: string; points: CurvePoint[]; /** Wert ohne Bezug zur Ruhe (Temperatur) */ plain: boolean; ticks: CurveTick[];
  /** A394 (E11): statt der Linie durch die Punkte diese Linien (die Punkte bleiben zum Auswählen) */ lines?: CurveLine[];
  /** A394: Zeile unter dem Namen statt „n Messungen, …“; `hint` = Erklärung über der Grafik; `each` = „Eintrag für Eintrag“ */ sub?: string; hint?: string; each?: string;
  /** A422: feste Achse (z. B. 0 bis Höchstwert eines Fragebogens) */ range?: [number, number];
}

const DAY_MIN = 1440;
/** Ohne Uhrzeit steht ein Wert in der Mitte des Tages */
const minOf = (t: string): number => { const m = /^(\d{1,2}):(\d{2})/.exec(t); return m ? Math.min(DAY_MIN - 1, +m[1]! * 60 + +m[2]!) : DAY_MIN / 2; };
/** Minuten seit 1970 nach der Uhr an der Wand (ohne Sommerzeit-Sprung) */
const abs = (day: string, time: string): number => { const [a, b, c] = day.split('-').map(Number) as [number, number, number]; return Date.UTC(a, b - 1, c) / 60000 + minOf(time); };
const wall = (n: number) => new Date(n * 60000);
const two = (n: number) => String(n).padStart(2, '0');
/** Rand links und rechts, damit der erste und letzte Punkt nicht am Rand kleben */
export const PAD = 0.04;
const STEPS = [5, 10, 15, 30, 60, 120, 180, 360, 720, DAY_MIN, 2 * DAY_MIN, 7 * DAY_MIN, 14 * DAY_MIN, 30 * DAY_MIN, 61 * DAY_MIN, 91 * DAY_MIN];

/**
 * Beschriftung der Zeitachse von `a` bis `b` (Minuten): höchstens fünf Marken. Unter einem Tag Uhrzeiten (über Mitternacht mit Datum),
 * sonst Tage, bei langen Zeiträumen Monate.
 */
export function ticksOf(a: number, b: number): CurveTick[] {
  const w = Math.max(1, b - a); const step = STEPS.find((s) => w / s <= 4) ?? STEPS.at(-1)!;
  const pos = (n: number) => PAD + ((n - a) / w) * (1 - 2 * PAD);
  const out: CurveTick[] = [];
  if (step < DAY_MIN) {
    for (let n = Math.ceil(a / step) * step; n <= b; n += step) { const d = wall(n); out.push({ at: pos(n), label: n % DAY_MIN === 0 ? `${d.getUTCDate()}.${d.getUTCMonth() + 1}.` : `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}` }); }
  } else if (step < 30 * DAY_MIN) {
    const days = step / DAY_MIN;
    for (let n = Math.ceil(a / DAY_MIN) * DAY_MIN, k = 0; n <= b; n += DAY_MIN, k++) { if (k % days) continue; const d = wall(n); out.push({ at: pos(n), label: `${d.getUTCDate()}.${d.getUTCMonth() + 1}.` }); }
  } else {
    const months = Math.round(step / (30 * DAY_MIN)); const d = wall(a); let y = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
    for (let k = 0; ; k++, m++) { if (m > 11) { m = 0; y++; } const n = Date.UTC(y, m, 1) / 60000; if (n > b) break; if (k % months) continue; out.push({ at: pos(n), label: wall(n).toLocaleDateString('de-DE', { month: 'short', timeZone: 'UTC' }) }); }
  }
  return out.filter((t) => t.at >= 0 && t.at <= 1);
}

/**
 * Kurven für die Tage `days`; `on` entscheidet, welcher Körperwert gezeigt wird. Nur ab zwei Messungen.
 * Die Zeitachse geht von der ersten bis zur letzten Messung (Enrico 19.12. 10:08: 10 Werte an einem Morgen in der Woche – über
 * sieben Tage verteilt wären sie ein einziger Klumpen). Die Beschriftung nennt, wann.
 */
export function curvesOf(p: Pick<Profile, 'vitals' | 'body'>, days: string[], on: (k: VitalId) => boolean = () => true): Curve[] {
  const inside = new Set(days); const mmol = p.body?.mmol;
  return KINDS.filter((k) => on(k.id)).flatMap((k): Curve[] => {
    const l = (p.vitals ?? []).filter((x): x is Vital => x.kind === k.id && inside.has(x.day) && (k.id !== 'rr' || x.v2 !== undefined))
      .map((x) => ({ x, n: abs(x.day, x.time) })).sort((a, b) => a.n - b.n || a.x.created - b.x.created);
    if (l.length < 2) return [];
    const a = l[0]!.n, b = l.at(-1)!.n; const w = Math.max(1, b - a);
    const points = l.map(({ x, n }): CurvePoint => ({ at: PAD + ((n - a) / w) * (1 - 2 * PAD), v: toShown(k.id, x.v, mmol), ...(x.v2 === undefined ? {} : { v2: x.v2 }), rest: !k.rest.length || k.rest.includes(x.when ?? ''), day: x.day, time: x.time, ...(x.when ? { when: x.when } : {}) }));
    return [{ kind: k.id, name: k.id === 'rr' ? 'Blutdruck, oberer und unterer Wert' : k.name, unit: unitOf(k, mmol), points, plain: !k.rest.length, ticks: ticksOf(a, b) }];
  });
}

/** Zeitraum der Kurve in Worten, z. B. „Sa., 19.12., 07:33 bis 08:15“ */
export function spanOf(c: Curve): string {
  const a = c.points[0]!, b = c.points.at(-1)!; const year = a.day.slice(0, 4) !== b.day.slice(0, 4); // A446: „26.12. bis 21.12.“ klang rückwärts
  const f = (x: CurvePoint) => D.dayDate(x.day).toLocaleDateString('de-DE', year ? { day: 'numeric', month: 'numeric', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'numeric' });
  return a.day === b.day ? `${f(a)}, ${a.time || 'ohne Uhrzeit'} bis ${b.time || 'ohne Uhrzeit'}` : `${f(a)} bis ${f(b)}`;
}

/** Was unter der Grafik zum gewählten Punkt steht */
export function pointText(c: Curve, x: CurvePoint): string {
  if (x.text) return x.text;
  const d = D.dayDate(x.day).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
  const n = (v: number) => v.toLocaleString('de-DE');
  return `${d}, ${x.time || 'ohne Uhrzeit'}: ${n(x.v)}${x.v2 === undefined ? '' : ` zu ${n(x.v2)}`} ${c.unit}${x.when ? ` (${x.when})` : ''}`;
}
