/**
 * A394 (F-282, Doc A390 E12, Enrico 19.12. „Wie Vorschlag“): Workouts aus Apple Health über den Kurzbefehl „ES-zen Werte“.
 *
 * Zeile (eine je Workout, Teile mit „;“, Tab oder „|“):  Workout; Laufen; 32 min; 2026-12-19T07:30:00+01:00
 * Die Art darf deutsch oder englisch sein, wie Apple sie nennt („Outdoor Run“, „Traditional Strength Training“, „Funktionelles Krafttraining“).
 * Die Dauer darf als Minuten, Sekunden („1834“, „1834 s“), „0:32:14“ oder „32 min 14 s“ kommen.
 *
 * Regeln (E12):
 * - Jedes Workout wird ein Bewegungseintrag „bitte prüfen“ – nichts von selbst. Danach zählt es wie jede Bewegung mit MET (energy.ts).
 * - Steht dieselbe Bewegung am selben Tag schon da (gleiche Art, Beginn höchstens 30 Min. auseinander, oder ohne Uhrzeit mit fast gleicher Dauer),
 *   heißt es „schon eingetragen“ und ist nicht vorgewählt.
 * - Arten ohne passenden Eintrag im Compendium behalten ihren Namen und zählen nicht – wie von Hand (nie raten).
 * - Schritte zählen nicht extra: Der Alltag steckt schon im PAL. Sie stehen nur zur Info da und werden nicht gespeichert.
 */
import type * as D from './data';
import { MET } from './energy';
import { POOL } from './pool';
import { TEXT_MAX, whenOf } from './vitalLink';

export interface Workout { name: string; ref?: string; /** Art wie in Health, falls anders benannt */ from: string; min: number; day?: string; time?: string; line: string }
export interface Steps { n: number; day?: string; line: string }

/** Art in Health → Aktivität in ES-zen (Name wie in `MET`). Reihenfolge zählt: Genaues vor Allgemeinem. */
const KINDS: [RegExp, string][] = [
  [/high\s*intensity|hiit|hochintensiv/i, 'HIIT'],
  [/functional\s*strength|funktionelles?\s*kraft/i, 'Functional Training'],
  [/strength|kraft/i, 'Krafttraining'],
  [/core|rumpf/i, 'Kraftübungen'],
  [/cross\s*country\s*ski|langlauf/i, 'Langlauf'],
  [/downhill\s*ski|\bski(ing|fahren)\b|alpin/i, 'Skifahren'],
  [/snowboard/i, 'Snowboard'],
  [/indoor\s*cycl|spinning/i, 'Ergometer'],
  [/hand\s*cycl/i, '__'],
  [/cycl|rad\s*fahr|radfahren|\bbike|fahrrad/i, 'Radfahren'],
  [/hik|wander/i, 'Wandern'],
  [/run|lauf|jogg/i, 'Laufen'],
  [/walk|gehen/i, 'Gehen'],
  [/swim|schwimm/i, 'Schwimmen'],
  [/rowing|ruder/i, 'Rudergerät'],
  [/elliptical|crosstrainer|ellipsen/i, 'Crosstrainer'],
  [/stair|stepper|treppen/i, 'Stepper'],
  [/jump\s*rope|seil\s*spring/i, 'Seilspringen'],
  [/kickbox/i, 'Kickboxen'],
  [/box/i, 'Boxen'],
  [/yoga/i, 'Yoga'],
  [/pilates/i, 'Pilates'],
  [/flexib|beweglichkeit|stretch|dehn/i, 'Dehnen'],
  [/dance|tanz/i, 'Tanzen'],
  [/soccer|fußball|fussball/i, 'Fußball'],
  [/table\s*tennis|tischtennis/i, 'Tischtennis'],
  [/tennis/i, 'Tennis'],
  [/badminton/i, 'Badminton'],
  [/squash/i, 'Squash'],
  [/basketball/i, 'Basketball'],
  [/volleyball/i, 'Volleyball'],
  [/handball/i, 'Handball'],
  [/hockey/i, 'Hockey'],
  [/climb|kletter/i, 'Klettern'],
  [/golf/i, 'Golf'],
  [/skat|inline/i, 'Inlineskaten'],
  [/paddl/i, 'Stand-up-Paddling'],
  [/aerobic/i, 'Aerobic'],
];
const KEEP = /^workout$|^training$|^sport$/i;

/** Health-Art → Name und Pool-Kennung; ohne Treffer bleibt der Name (zählt dann nicht) */
export function kindOfWorkout(raw: string): { name: string; ref?: string } {
  const t = raw.replace(/^HKWorkoutActivityType/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  const hit = KINDS.find(([re]) => re.test(t))?.[1];
  if (!hit || hit === '__' || !MET[hit]) return { name: t };
  const pool = POOL.find((x) => x.cat === 'bewegung' && x.name === hit);
  return { name: hit, ...(pool ? { ref: pool.id } : {}) };
}

/** Dauer in Minuten; nur 1 Min. bis 24 Std., sonst undefined (lieber nichts als falsch) */
export function minutesIn(s: string): number | undefined {
  const t = s.replace(',', '.').trim().toLowerCase(); let m: number | undefined;
  const clock = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t);
  if (clock) m = clock[3] === undefined ? +clock[1]! * 60 + +clock[2]! : +clock[1]! * 60 + +clock[2]! + +clock[3]! / 60; // h:mm bzw. h:mm:ss
  else if (/[a-zäöü]/.test(t)) {
    const h = /(\d+(?:\.\d+)?)\s*(h|std|stunden?|hours?|hr)\b/.exec(t), mi = /(\d+(?:\.\d+)?)\s*(min|minuten?|minutes?|m)\b/.exec(t), se = /(\d+(?:\.\d+)?)\s*(s|sek|sekunden?|sec|seconds?)\b/.exec(t);
    if (h || mi || se) m = (h ? +h[1]! * 60 : 0) + (mi ? +mi[1]! : 0) + (se ? +se[1]! / 60 : 0);
  } else if (/^\d+(\.\d+)?$/.test(t)) m = +t / 60; // nackte Zahl: Sekunden, so liefert Apple die Dauer
  return m !== undefined && m >= 1 && m <= 1440 ? Math.round(m) : undefined;
}

/** Workout- und Schritte-Zeilen aus dem Text des Kurzbefehls; andere Zeilen liest `readShortcut` */
export function readWorkouts(text: string, today: string): { moves: Workout[]; steps: Steps[] } {
  const moves: Workout[] = []; const steps: Steps[] = []; const seen = new Set<string>();
  for (const raw of text.slice(0, TEXT_MAX).split(/\r?\n/)) {
    const p = raw.split(/[;\t|]/).map((x) => x.replace(/\s+/g, ' ').trim()); const line = p.filter(Boolean).join('; ').slice(0, 80);
    if (/^(workout|training)$/i.test(p[0] ?? '') && p.length >= 3) {
      const at = whenOf(p.slice(3).join(' '), today); if (at.future) continue;
      const min = minutesIn(p[2]!); if (!min || !p[1] || KEEP.test(p[1])) continue;
      const k = kindOfWorkout(p[1]); const key = `${k.name}|${at.day ?? ''}|${at.time ?? ''}`; if (seen.has(key)) continue; seen.add(key);
      moves.push({ ...k, from: p[1], min, line, ...(at.day ? { day: at.day } : {}), ...(at.time ? { time: at.time } : {}) });
    } else if (/^(schritte|steps|step count)$/i.test(p[0] ?? '') && p.length >= 2) {
      const n = Math.round(Number((p[1] ?? '').replace(/[^\d]/g, ''))); const at = whenOf(p.slice(2).join(' '), today);
      if (n > 0 && n < 200_000 && !at.future) steps.push({ n, line, ...(at.day ? { day: at.day } : {}) });
    }
  }
  return { moves: moves.sort((a, b) => `${a.day ?? ''}${a.time ?? ''}`.localeCompare(`${b.day ?? ''}${b.time ?? ''}`)), steps };
}

const minOf = (t?: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(t ?? ''); return m ? +m[1]! * 60 + +m[2]! : null; };
/** Steht diese Bewegung an dem Tag schon da (von Hand oder schon übernommen)? */
export function workoutKnown(entries: readonly D.Entry[], w: Workout & { day: string }): boolean {
  return entries.some((e) => {
    if (e.cat !== 'bewegung' || e.day !== w.day) return false;
    if (!(w.ref ? e.ref === w.ref : false) && e.name.toLowerCase() !== w.name.toLowerCase()) return false;
    const a = minOf(e.time), b = minOf(w.time);
    if (a !== null && b !== null) return Math.abs(a - b) <= 30;
    return e.unit === 'min' && e.amount != null && Math.abs(e.amount - w.min) <= 5;
  });
}
/** Info-Zeile zu Schritten – zählt nie mit */
export const stepsText = (s: Steps[]): string => (s.length ? `Schritte laut Health: ${s.map((x) => `${x.n.toLocaleString('de-DE')}${x.day ? ` (${x.day.slice(8, 10)}.${x.day.slice(5, 7)}.)` : ''}`).join(', ')}. Sie zählen nicht extra: Der Alltag steckt schon in deiner Alltagsaktivität.` : '');
