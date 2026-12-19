/**
 * A396 – Stufe 4: Ziele für Bewegung und Balance (Doc A396 „ES-zen: Stufe 4 – Ziele für Bewegung und Balance“, B1–B12, entschieden Enrico 19.12.2026 16:58
 * „Das bauen wir nach deinen Vorschlägen. Da gibt es genug andere Apps, wo du dir das abgucken kannst, was gut ist.“). Reine Rechnung, kein Browser.
 * - B2: Im Ring mit WHO-Standard zählen kräftige Minuten (ab 6 MET, WHO-Glossar) doppelt – 75 kräftige wie 150 mäßige. Die eigene Angabe am Eintrag
 *   („stark“ bzw. „leicht“/„mittel“) geht vor dem Compendium. Unbekanntes und Leichtes zählt einfach. Eigene Ziele zählen echte Minuten.
 * - B3: Trainings mit Dauer zählen als Bewegung (Krafttraining 3,5 MET = mäßig); ohne Dauer werden sie genannt.
 * - B4: Kräftigen = ein Tag mit Training oder Kraft-Aktivität, Standard 2 Tage in 7 (WHO).
 * - B5–B7: eigene Wochenziele, Schlafziel, Strecke in km; Schritte bleiben ohne Ziel (A394: nie gespeichert).
 * - B8/B9: Serien ab Werk aus (`series`), nie „gerissen“; Pause (`pause`) zählt nicht und bricht nichts.
 * Nie in den verbundenen Ordner (folderData), geht mit dem Abgleich (`s/move`).
 */
import type * as D from './data';
import { metOf } from './energy';
import { poolById } from './pool';
import { isCalm } from './stats';
import { sessionsOn, sessionsOf } from './training';

export const SERIES_IDS = ['bewegung', 'kraft', 'strecke', 'ruhe', 'schlaf', 'trinken'] as const;
export type SeriesId = (typeof SERIES_IDS)[number];
export const PAUSE_WHY = ['krank', 'unterwegs', 'Ruhe'] as const;
export interface Pause { from: string; to?: string; why?: (typeof PAUSE_WHY)[number] }
export interface MoveSet {
  /** B5: eigene Ziele je Woche (Minuten); ersetzt das Tagesziel desselben Bereichs */
  week?: { bewegung?: number; ruhe?: number };
  /** B4: Tage mit Kräftigen je 7 Tage */
  kraft?: number;
  /** B7: Kilometer je 7 Tage */
  km?: number;
  /** B6: Schlaf mindestens, in Minuten */
  schlaf?: number;
  /** B8: Serien, ab Werk aus */
  series?: SeriesId[];
  /** B9: Pausen (bis einschließlich `to`; ohne `to` offen) */
  pause?: Pause[];
  changed?: number;
}
export const WHO_SOURCE = { name: 'WHO 2020', url: 'https://www.who.int/europe/news-room/fact-sheets/item/physical-activity' };
export const VIG_SOURCE = { name: 'WHO 2020, Glossar', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/table/T1' };
/** Ab 6 MET gilt Bewegung als kräftig (WHO 2020, Glossar) */
export const VIG_MET = 6;
/** B4: Kraft-Aktivitäten aus dem Pool (Gruppe „Kraft und Geräte“ ohne Ausdauergeräte) */
export const KRAFT = ['Krafttraining', 'Kraftübungen', 'Kraftgeräte', 'Hanteltraining', 'Kettlebell', 'Liegestütze', 'Functional Training', 'CrossFit'];
export const RANGE = { week: { bewegung: [30, 600, 10], ruhe: [10, 420, 10] }, kraft: [1, 7, 1], km: [1, 200, 1], schlaf: [360, 600, 30] } as const;
export const START = { week: { bewegung: 150, ruhe: 60 }, kraft: 2, km: 10, schlaf: 420 } as const;

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const num = (x: unknown, [lo, hi]: readonly [number, number, number]): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.min(hi, Math.max(lo, Math.round(x))) : undefined);
export function cleanMove(x: unknown): MoveSet | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>; const w = (o.week && typeof o.week === 'object' ? o.week : {}) as Record<string, unknown>;
  const week = { ...(num(w.bewegung, RANGE.week.bewegung) ? { bewegung: num(w.bewegung, RANGE.week.bewegung) } : {}), ...(num(w.ruhe, RANGE.week.ruhe) ? { ruhe: num(w.ruhe, RANGE.week.ruhe) } : {}) };
  const series = Array.isArray(o.series) ? [...new Set(o.series.filter((s): s is SeriesId => (SERIES_IDS as readonly string[]).includes(s as string)))] : [];
  const pause = (Array.isArray(o.pause) ? o.pause : []).flatMap((y): Pause[] => {
    const z = y as Partial<Pause>; if (!z || !isDay(z.from) || (z.to !== undefined && (!isDay(z.to) || z.to < z.from))) return [];
    return [{ from: z.from, ...(z.to ? { to: z.to } : {}), ...(PAUSE_WHY.includes(z.why as Pause['why'] & string) ? { why: z.why } : {}) }];
  }).slice(-50);
  const out: MoveSet = {
    ...(Object.keys(week).length ? { week } : {}), ...(num(o.kraft, RANGE.kraft) ? { kraft: num(o.kraft, RANGE.kraft) } : {}), ...(num(o.km, RANGE.km) ? { km: num(o.km, RANGE.km) } : {}),
    ...(num(o.schlaf, RANGE.schlaf) ? { schlaf: num(o.schlaf, RANGE.schlaf) } : {}), ...(series.length ? { series } : {}), ...(pause.length ? { pause } : {}),
  };
  return Object.keys(out).length ? { ...out, ...(typeof o.changed === 'number' ? { changed: o.changed } : {}) } : undefined;
}
/** Ändern mit Zeitstempel; leere Felder fallen weg */
export const editMove = <X extends { move?: MoveSet }>(p: X, f: (m: MoveSet) => MoveSet): X => ({ ...p, move: cleanMove({ ...f(p.move ?? {}), changed: Date.now() }) });

/** B2: kräftig? Eigene Angabe vor dem Compendium */
export function vigorous(e: Pick<D.Entry, 'name' | 'ref' | 'effort'>): boolean {
  if (e.effort) return e.effort === 3;
  const m = metOf(e); return Array.isArray(m) && m[0] >= VIG_MET;
}
const moving = (e: D.Entry) => e.cat === 'bewegung' && e.unit === 'min' && !!e.amount && !isCalm(e);
/** Echte Bewegungsminuten eines Tages: Einträge (ohne Ruhe) und Trainings mit Dauer (B3) */
export const trainMin = (p: Pick<D.Profile, 'train'>, day: string): number => sessionsOn(p, day).reduce((a, s) => a + (s.min ?? 0), 0);
/** Trainings ohne Dauer an diesem Tag – zählen nicht mit und werden genannt */
export const trainNoMin = (p: Pick<D.Profile, 'train'>, day: string): string[] => sessionsOn(p, day).filter((s) => !s.min && s.done.length).map((s) => s.planName);
/** Kräftige Minuten eines Tages (B2) – Training (3,5 MET) ist mäßig */
export const vigMin = (p: Pick<D.Profile, 'entries'>, day: string): number => p.entries.filter((e) => e.day === day && moving(e) && vigorous(e)).reduce((a, e) => a + e.amount!, 0);
/** B4: Tag mit Kräftigen – ein Training mit Einträgen oder eine Kraft-Aktivität */
export function kraftOn(p: Pick<D.Profile, 'entries' | 'train'>, day: string): boolean {
  if (sessionsOn(p, day).some((s) => s.done.length)) return true;
  return p.entries.some((e) => e.day === day && e.cat === 'bewegung' && KRAFT.includes(poolById(e.ref)?.name ?? e.name));
}
/** Kräftigen in den letzten 30 Tagen benutzt? (Ring erscheint) */
export const kraftUsed = (p: Pick<D.Profile, 'entries' | 'train'>, from: string, to: string): boolean => sessionsOf(p).some((s) => s.day >= from && s.day <= to) || p.entries.some((e) => e.day >= from && e.day <= to && e.cat === 'bewegung' && KRAFT.includes(poolById(e.ref)?.name ?? e.name));
/** B7: Kilometer eines Tages */
export const kmOn = (p: Pick<D.Profile, 'entries'>, day: string): number => p.entries.filter((e) => e.day === day && e.cat === 'bewegung' && e.unit === 'km').reduce((a, e) => a + (e.amount ?? 0), 0);
/** B9: an diesem Tag pausiert? */
export const pausedOn = (p: { move?: MoveSet }, day: string): boolean => (p.move?.pause ?? []).some((x) => day >= x.from && (!x.to || day <= x.to));
export const pauseNow = (p: { move?: MoveSet }, today: string): Pause | undefined => (p.move?.pause ?? []).find((x) => today >= x.from && (!x.to || today <= x.to));
/** Pause ab heute (oder bis `to`) */
export const startPause = <X extends { move?: MoveSet }>(p: X, today: string, why?: Pause['why'], to?: string): X => editMove(p, (m) => ({ ...m, pause: [...(m.pause ?? []).filter((x) => !(today >= x.from && (!x.to || today <= x.to))), { from: today, ...(to && to >= today ? { to } : {}), ...(why ? { why } : {}) }] }));
/** „Weiter“: endet gestern; begann sie heute, fällt sie weg */
export const endPause = <X extends { move?: MoveSet }>(p: X, today: string, yesterday: string): X => editMove(p, (m) => ({ ...m, pause: (m.pause ?? []).flatMap((x) => (today >= x.from && (!x.to || today <= x.to) ? (x.from >= today ? [] : [{ ...x, to: yesterday }]) : [x])) }));
/** A397: ruhiger Satz zur Pause – nie „verpasst“ */
export const pauseText = (x: Pause): string => {
  const d = (k: string) => `${Number(k.slice(8, 10))}.${Number(k.slice(5, 7))}.`;
  return `Pause seit ${d(x.from)}${x.to ? ` bis ${d(x.to)}` : ''}${x.why ? ` (${x.why})` : ''}. Diese Tage zählen nicht und brechen keine Serie.`;
};
/** A397 (B9): Pausentage in den 7 Tagen bis `day` */
export const pausedIn = (p: { move?: MoveSet }, day: string, addDays: (d: string, n: number) => string): number => Array.from({ length: 7 }, (_, i) => addDays(day, -i)).filter((d) => pausedOn(p, d)).length;
export const seriesOn = (p: { move?: MoveSet }, id: SeriesId): boolean => !!p.move?.series?.includes(id);
export const setSeries = <X extends { move?: MoveSet }>(p: X, id: SeriesId, on: boolean): X => editMove(p, (m) => ({ ...m, series: [...(m.series ?? []).filter((x) => x !== id), ...(on ? [id] : [])] }));
/** B8: Serie als ruhiger Satz; unter 2 nichts */
export const seriesText = (n: number, week: boolean): string => (n < 2 ? '' : `${n} ${week ? 'Wochen' : 'Tage'} in Folge`);
