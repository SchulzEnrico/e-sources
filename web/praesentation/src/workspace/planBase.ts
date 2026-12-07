/**
 * V321 (F-276): Wahlen eines Verteilplans (Doc V320 B1–B10) – Typen, Standard, Säubern beim Laden. Ohne Abhängigkeit zu
 * `notes.ts`, damit `notes.ts` beim Laden darauf zugreifen kann (Rechenkern: `plan.ts`).
 */
import type { SheetPlan, Workspace } from './types';
import * as Cal from './calendar';

export type PlanScope = 'open' | 'undated' | 'pick';
export type PlanWeek = 'mf' | 'ms' | 'all' | 'own';
export type PlanOrder = 'important' | 'list' | 'due' | 'short' | 'long';
export type PlanMeasure = 'count' | 'hours';
export type PlanCurve = 'even' | 'front' | 'back' | 'fixed';
export type PlanWho = 'keep' | 'me' | 'people';
export type PlanSplit = 'even' | 'capacity' | 'turn';
export type PlanMode = 'both' | 'push' | 'pull';
export type PlanCatch = 'spread' | 'today' | 'leave';

export const PLAN_SCOPES: readonly PlanScope[] = ['open', 'undated', 'pick'];
export const PLAN_WEEKS: readonly PlanWeek[] = ['mf', 'ms', 'all', 'own'];
export const PLAN_ORDERS: readonly PlanOrder[] = ['important', 'list', 'due', 'short', 'long'];
export const PLAN_MEASURES: readonly PlanMeasure[] = ['count', 'hours'];
export const PLAN_CURVES: readonly PlanCurve[] = ['even', 'front', 'back', 'fixed'];
export const PLAN_WHOS: readonly PlanWho[] = ['keep', 'me', 'people'];
export const PLAN_SPLITS: readonly PlanSplit[] = ['even', 'capacity', 'turn'];
export const PLAN_MODES: readonly PlanMode[] = ['both', 'push', 'pull'];
export const PLAN_CATCHES: readonly PlanCatch[] = ['spread', 'today', 'leave'];

/** Alle Wahlen des Dialogs (Standard = Vorschlag im Doc V320). */
export interface PlanSettings {
  /** B1: welche Aufgaben; `pick` = die Auswahl aus „Mehrere …“ (`pick`). */
  scope: PlanScope;
  /** B1/F2: vorhandene Termine behalten (zählen als belegte Menge) oder neu setzen. */
  keepDated: boolean;
  /** B2: Start und Deadline (JJJJ-MM-TT, je einschließlich), Puffer = die letzten n Arbeitstage frei. */
  from: string;
  to: string;
  buffer: number;
  /** B3: Arbeitstage; bei `own` die Wochentage (0 = So … 6 = Sa). */
  week: PlanWeek;
  days?: number[];
  /** B3/F3: Feiertage berücksichtigen und Bundesland. */
  holidays: boolean;
  region: Cal.Region;
  /** B4/F4: freie Zeiträume für diesen Plan. */
  free: { from: string; to: string }[];
  /** B5/F6 */
  order: PlanOrder;
  /** B6/F8: Maß; Aufwand ohne Angabe zählt `hoursDefault` Stunden. */
  measure: PlanMeasure;
  hoursDefault: number;
  /** B7/F7: Verlauf; `ratio` = erster : letzter Tag (1–3); `perDay` bei „feste Menge je Tag“. */
  curve: PlanCurve;
  ratio: number;
  perDay: number;
  /** B8/F5: Personen bzw. Teams (Teams = ihre Mitglieder), Aufteilung. */
  who: PlanWho;
  people: string[];
  split: PlanSplit;
  /** B9/F9 */
  mode: PlanMode;
  /** B10/F10 */
  catchUp: PlanCatch;
  /** nur bei `scope: 'pick'`: die gewählten Aufgaben */
  pick?: string[];
}

export const RATIO_MIN = 1;
export const RATIO_MAX = 3;
export const BUFFER_MAX = 30;
export const FREE_MAX = 20;
export const PER_DAY_MAX = 999;
export const HOURS_DEFAULT = 0.5;
/** Stunden je Woche, wenn eine Person keine Kapazität hat */
export const CAPACITY_DEFAULT = 40;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v));

const addDays = (d: string, n: number): string => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

/** Standard für einen neuen Plan (Vorschläge F1–F12): morgen bis in 7 Tagen. */
export function defaultSettings(ws: Workspace | undefined, today: string): PlanSettings {
  const region = ((ws && Cal.calendarOf(ws)?.region) || 'HH') as Cal.Region;
  return {
    scope: 'open',
    keepDated: true,
    from: addDays(today, 1),
    to: addDays(today, 7),
    buffer: 0,
    week: 'mf',
    holidays: true,
    region,
    free: [],
    order: 'important',
    measure: 'count',
    hoursDefault: HOURS_DEFAULT,
    curve: 'even',
    ratio: 2,
    perDay: 5,
    who: 'keep',
    people: [],
    split: 'even',
    mode: 'both',
    catchUp: 'spread',
  };
}

const pickOf = <T extends string>(v: unknown, list: readonly T[], dflt: T): T => (list.includes(v as T) ? (v as T) : dflt);
const clamp = (v: unknown, lo: number, hi: number, dflt: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);

/** Gespeicherte Wahlen säubern (Laden, Briefkasten). */
export function cleanSettings(raw: unknown, base: PlanSettings): PlanSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const from = isDay(r.from) ? r.from : base.from;
  const to = isDay(r.to) && r.to >= from ? r.to : from > base.to ? from : base.to;
  const days = Array.isArray(r.days) ? [...new Set(r.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : undefined;
  const free = Array.isArray(r.free)
    ? r.free
        .filter((f): f is { from: string; to: string } => !!f && typeof f === 'object' && isDay((f as { from: unknown }).from) && isDay((f as { to: unknown }).to))
        .map((f) => (f.to < f.from ? { from: f.to, to: f.from } : { from: f.from, to: f.to }))
        .slice(0, FREE_MAX)
    : base.free;
  const people = Array.isArray(r.people) ? [...new Set(r.people.filter((p): p is string => typeof p === 'string' && !!p))].slice(0, 50) : base.people;
  const pick = Array.isArray(r.pick) ? [...new Set(r.pick.filter((p): p is string => typeof p === 'string' && !!p))] : undefined;
  return {
    scope: pickOf(r.scope, PLAN_SCOPES, base.scope),
    keepDated: typeof r.keepDated === 'boolean' ? r.keepDated : base.keepDated,
    from,
    to,
    buffer: Math.round(clamp(r.buffer, 0, BUFFER_MAX, base.buffer)),
    week: pickOf(r.week, PLAN_WEEKS, base.week),
    ...(days && days.length ? { days } : base.days ? { days: base.days } : {}),
    holidays: typeof r.holidays === 'boolean' ? r.holidays : base.holidays,
    region: pickOf(r.region, Cal.REGIONS, base.region),
    free,
    order: pickOf(r.order, PLAN_ORDERS, base.order),
    measure: pickOf(r.measure, PLAN_MEASURES, base.measure),
    hoursDefault: clamp(r.hoursDefault, 0.25, 40, base.hoursDefault),
    curve: pickOf(r.curve, PLAN_CURVES, base.curve),
    ratio: clamp(r.ratio, RATIO_MIN, RATIO_MAX, base.ratio),
    perDay: clamp(r.perDay, 0.25, PER_DAY_MAX, base.perDay),
    who: pickOf(r.who, PLAN_WHOS, base.who),
    people,
    split: pickOf(r.split, PLAN_SPLITS, base.split),
    mode: pickOf(r.mode, PLAN_MODES, base.mode),
    catchUp: pickOf(r.catchUp, PLAN_CATCHES, base.catchUp),
    ...(pick ? { pick } : {}),
  };
}


/** Plan-Wahlen beim Laden säubern. */
export function parsePlan(raw: unknown, ws: Workspace | undefined, today: string): SheetPlan | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const s = cleanSettings(r, defaultSettings(ws, today));
  const days = (o: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (o && typeof o === 'object') for (const [k, d] of Object.entries(o as Record<string, unknown>)) if (isDay(d)) out[k] = d;
    return out;
  };
  return { ...s, tasks: days(r.tasks), base: days(r.base), made: typeof r.made === 'number' ? r.made : 0, ...(isDay(r.followed) ? { followed: r.followed } : {}) };
}
