/**
 * A391 (F-282, Doc A390 P1–P11, Stufe 1): Trainingspläne – reine Logik. Eigenes Feld `train` am Profil, nie unter `entries`
 * (wie Körperwerte und Arbeit: ältere Fassungen würfen unbekannte Bereiche weg, der Abgleich hielte das für gelöscht).
 *
 * Ein Plan hat Übungen; ein Training ist ein Tag mit Werten je Übung. Jedes Training trägt eine Abschrift der Übung (Name,
 * Zählart, Gruppe): Ändert sich der Plan, bleibt an alten Tagen stehen, was damals galt (wie bei Gerichten). Leer = nicht
 * gemacht, nie 0. Keine Bewertung, kein Rot, keine Serie. Übungen mit Einträgen werden nur ausgeblendet, nie gelöscht.
 */
import { addDays, dayDate, newId } from './data';
import { mergeById } from './meds';
import { de } from './units';

/** Wiederholungen · Sekunden · erledigt */
export type Count = 'wdh' | 'sek' | 'ok';
export const COUNTS: { id: Count; name: string; hint: string }[] = [
  { id: 'wdh', name: 'Wiederholungen', hint: 'z. B. 12 Kniebeugen' },
  { id: 'sek', name: 'Sekunden', hint: 'z. B. 30 Sekunden Plank, mit Timer' },
  { id: 'ok', name: 'Erledigt', hint: 'nur abhaken, z. B. Dehnen' },
];
export interface Exercise {
  id: string; name: string; count: Count;
  /** zuschaltbar (P2): Anzahl Sätze, Gewicht in kg, Band oder Hilfsmittel, je Seite */
  sets?: number; kg?: true; band?: string; side?: true;
  /** A416 (Enrico 20.12. 14:30 „Feld, in dem ich ein Gewicht mit angeben kann … beschweren … Hanteln“): Gewicht in kg als Vorgabe im Training – startet das Rad, solange es keinen letzten Wert gibt; nie bewertet */
  kgStd?: number;
  /** Zielwert in eigenen Worten, z. B. „3 × 12“ – nur zur Erinnerung, nie bewertet */
  goal?: string;
  /** Übungsbeschreibung (A413: hinter dem „i“), Links darin werden anklickbar */
  how?: string;
  /** z. B. „Dehnen“ – Übungen derselben Gruppe stehen zusammen */
  group?: string;
  /** A416 (Enrico 20.12. 14:32 „Mehrfachauswahl bei der Gruppe“, gewählt: eine Übung, mehrere Gruppen): weitere Gruppen; `group` bleibt die erste und bestimmt den Platz in Plan und Tabelle */
  also?: string[];
  /** ausgeblendet: hat Einträge, bleibt deshalb stehen */
  off?: true;
  /** A409 (Doc A409 K9): ersetzt – `by` neue Übung (an der alten), `of` alte Übung (an der neuen), `day` Tag des Ersetzens. Werte bleiben getrennt */
  swap?: { by?: string; of?: string; day: string };
}
export interface Plan { id: string; name: string; ex: Exercise[]; /** Satzpause in Sekunden für den Timer */ rest?: number; created: number; changed?: number; gone?: true }
/** Werte einer Übung an einem Tag. `v` je Satz (ohne Sätze genau einer); bei „erledigt“ [1]. Abschrift von Name, Zählart und Gruppe. */
export interface Done { ex: string; name: string; count: Count; group?: string; side?: true; v: number[]; kg?: number; band?: string }
export interface Session {
  id: string; day: string; plan: string; /** Abschrift des Plan-Namens */ planName: string;
  /** „Training starten“ (Uhrzeit) und Dauer in Minuten bis „Fertig“ – von Hand änderbar (P6) */
  start?: string; min?: number;
  done: Done[]; note?: string; created: number; changed?: number; gone?: true;
}
export interface TrainArea { plans?: Plan[]; sessions?: Session[] }

export const REST_DEFAULT = 60;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown, n: number): string | undefined => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined);
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isCount = (x: unknown): x is Count => x === 'wdh' || x === 'sek' || x === 'ok';
const num = (x: unknown, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? Math.round(x * 10) / 10 : undefined);
/** Höchstwerte: lieber nichts als Unsinn */
export const MAX = { wdh: 9999, sek: 36000, kg: 1000, sets: 20, min: 1440 } as const;
/** A413: Übungsbeschreibung darf länger sein (vorher 600 Zeichen „kurze Anleitung“) */
export const HOW_MAX = 2000;

function cleanEx(x: unknown): Exercise | null {
  if (!isObj(x) || typeof x.id !== 'string') return null;
  const name = str(x.name, 80); if (!name) return null;
  const e: Exercise = { id: x.id, name, count: isCount(x.count) ? x.count : 'wdh' };
  const sets = num(x.sets, 1, MAX.sets); if (sets) e.sets = Math.round(sets);
  if (x.kg === true) e.kg = true;
  const kgStd = num(x.kgStd, 0.5, MAX.kg); if (kgStd) e.kgStd = kgStd;
  if (x.side === true) e.side = true;
  for (const k of ['band', 'goal', 'group'] as const) { const v = str(x[k], 60); if (v) e[k] = v; }
  if (Array.isArray(x.also) && e.group) { const seen = new Set([low(e.group)]); const also = x.also.flatMap((y): string[] => { const v = str(y, 60); if (!v || seen.has(low(v))) return []; seen.add(low(v)); return [v]; }).slice(0, ALSO_MAX); if (also.length) e.also = also; }
  const how = str(x.how, HOW_MAX); if (how) e.how = how;
  if (x.off === true) e.off = true;
  if (isObj(x.swap) && typeof x.swap.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.swap.day)) { const w = x.swap as Record<string, unknown>; e.swap = { day: x.swap.day as string, ...(typeof w.by === 'string' ? { by: w.by } : {}), ...(typeof w.of === 'string' ? { of: w.of } : {}) }; }
  return e;
}
function cleanDone(x: unknown): Done | null {
  if (!isObj(x) || typeof x.ex !== 'string' || !isCount(x.count)) return null;
  const name = str(x.name, 80); if (!name) return null;
  const top = x.count === 'sek' ? MAX.sek : MAX.wdh;
  const v = (Array.isArray(x.v) ? x.v : []).map((y) => num(y, 0, top)).filter((y): y is number => y !== undefined && y > 0).slice(0, MAX.sets);
  if (!v.length) return null; // leer = nicht gemacht
  const d: Done = { ex: x.ex, name, count: x.count, v: x.count === 'ok' ? [1] : v };
  const g = str(x.group, 60); if (g) d.group = g;
  if (x.side === true) d.side = true;
  const kg = num(x.kg, 0, MAX.kg); if (kg) d.kg = kg;
  const b = str(x.band, 60); if (b) d.band = b;
  return d;
}
export function cleanTrain(x: unknown): TrainArea | undefined {
  if (!isObj(x)) return undefined;
  const plans = (Array.isArray(x.plans) ? x.plans : []).flatMap((p): Plan[] => {
    if (!isObj(p) || typeof p.id !== 'string') return [];
    const base = { id: p.id, created: Number(p.created) || 0, ...(typeof p.changed === 'number' ? { changed: p.changed } : {}) };
    if (p.gone === true) return [{ ...base, name: str(p.name, 80) ?? 'Plan', ex: [], gone: true }];
    const ex = (Array.isArray(p.ex) ? p.ex : []).map(cleanEx).filter((e): e is Exercise => !!e);
    const seen = new Set<string>(); const uniq = ex.filter((e) => !seen.has(e.id) && !!seen.add(e.id));
    const rest = num(p.rest, 5, 600);
    return [{ ...base, name: str(p.name, 80) ?? 'Trainingsplan', ex: uniq, ...(rest ? { rest: Math.round(rest) } : {}) }];
  });
  const sessions = (Array.isArray(x.sessions) ? x.sessions : []).flatMap((s): Session[] => {
    if (!isObj(s) || typeof s.id !== 'string' || !isDay(s.day) || typeof s.plan !== 'string') return [];
    const base = { id: s.id, day: s.day, plan: s.plan, planName: str(s.planName, 80) ?? 'Training', created: Number(s.created) || 0, ...(typeof s.changed === 'number' ? { changed: s.changed } : {}) };
    if (s.gone === true) return [{ ...base, done: [], gone: true }];
    const done = (Array.isArray(s.done) ? s.done : []).map(cleanDone).filter((d): d is Done => !!d);
    const o: Session = { ...base, done };
    if (typeof s.start === 'string' && /^\d{2}:\d{2}$/.test(s.start)) o.start = s.start;
    const min = num(s.min, 1, MAX.min); if (min) o.min = Math.round(min);
    const note = str(s.note, 2000); if (note) o.note = note;
    return [o];
  });
  return plans.length || sessions.length ? { ...(plans.length ? { plans } : {}), ...(sessions.length ? { sessions } : {}) } : undefined;
}
/** Beide Geräte haben geändert: alles bleibt, bei demselben Plan oder Training gilt der neuere, Gelöschtes bleibt gelöscht */
export const mergeTrain = (a: TrainArea = {}, b: TrainArea = {}): TrainArea => cleanTrain({ plans: mergeById(a.plans, b.plans), sessions: mergeById(a.sessions, b.sessions) }) ?? {};

type P = { train?: TrainArea };
export const plansOf = (p: P): Plan[] => (p.train?.plans ?? []).filter((x) => !x.gone);
export const planOf = (p: P, id: string): Plan | undefined => plansOf(p).find((x) => x.id === id);
/** A395 (Enrico 16:02 „Das Workout, was man gerade macht, wechselt man ja eher nie“): der Plan des letzten Trainings, sonst der zuletzt angelegte mit Übungen */
export function currentPlan(p: P): Plan | undefined {
  const plans = plansOf(p).filter((x) => shownEx(x).length); const last = sessionsOf(p).at(-1);
  return (last && plans.find((x) => x.id === last.plan)) ?? plans.at(-1);
}
/** A447: Trainings nach Tagen, einmal je Stand gerechnet – Ringe, Serien und „Kräftigen“ fragen mit einem Jahr Daten Hunderte Male danach */
const BY_DAY = new WeakMap<Session[], { n: number; all: Session[]; day: Map<string, Session[]> }>();
function sorted(l: Session[]): { all: Session[]; day: Map<string, Session[]> } {
  let k = BY_DAY.get(l);
  if (!k || k.n !== l.length) {
    const all = l.filter((s) => !s.gone).sort((a, b) => a.day.localeCompare(b.day) || (a.start ?? '').localeCompare(b.start ?? '') || a.created - b.created);
    const day = new Map<string, Session[]>(); for (const s of all) { const x = day.get(s.day); if (x) x.push(s); else day.set(s.day, [s]); }
    k = { n: l.length, all, day }; BY_DAY.set(l, k);
  }
  return k;
}
export const sessionsOf = (p: P, plan?: string): Session[] => { const l = p.train?.sessions; if (!l) return []; const { all } = sorted(l); return plan ? all.filter((s) => s.plan === plan) : [...all]; };
export const sessionsOn = (p: P, day: string): Session[] => { const l = p.train?.sessions; return l ? [...(sorted(l).day.get(day) ?? [])] : []; };
/** Übungen, die im Plan zu sehen sind – Gruppen zusammen, in der Reihenfolge ihres ersten Auftretens */
export function shownEx(plan: Plan): Exercise[] {
  const on = plan.ex.filter((e) => !e.off); const groups: (string | undefined)[] = [];
  for (const e of on) if (!groups.includes(e.group)) groups.push(e.group);
  return groups.flatMap((g) => on.filter((e) => e.group === g));
}
const used = (p: P, ex: string): boolean => sessionsOf(p).some((s) => s.done.some((d) => d.ex === ex));
const stamp = <X extends { changed?: number }>(x: X): X => ({ ...x, changed: Date.now() });
const withTrain = <X extends P>(p: X, t: TrainArea): X => ({ ...p, train: cleanTrain(t) });

export const newPlan = (name = 'Startplan'): Plan => ({ id: newId(), name, ex: [], rest: REST_DEFAULT, created: Date.now() });
export const newEx = (name: string, count: Count = 'wdh'): Exercise => ({ id: newId(), name: name.trim(), count });
// ---------------------------------------------------------------- A399: Wiederkehrendes nie zweimal tippen (Regel A398, Enrico 19.12. 18:09/18:10)
const low = (t: string): string => t.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
const newestFirst = (p: P, first?: string): Plan[] => plansOf(p).sort((a, b) => (a.id === first ? -1 : b.id === first ? 1 : (b.changed ?? b.created) - (a.changed ?? a.created)));
/** Übungen aus anderen Plänen, die in diesem Plan (auch ausgeblendet) noch nicht stehen – zuletzt geänderte Pläne zuerst, jeder Name einmal */
export function otherEx(p: P, planId: string, max = 8): Exercise[] {
  const here = new Set((planOf(p, planId)?.ex ?? []).map((e) => low(e.name))); const out: Exercise[] = [];
  for (const pl of newestFirst(p).filter((x) => x.id !== planId)) for (const e of pl.ex) {
    const k = low(e.name); if (e.off || !k || here.has(k)) continue; here.add(k); out.push(e); if (out.length >= max) return out;
  }
  return out;
}
/** Übernimmt eine Übung mit allen Feldern als neue Übung (eigene Kennung, nie ausgeblendet) – alte Tage bleiben beim anderen Plan */
export const copyEx = (e: Exercise): Exercise => { const { id: _i, off: _o, ...r } = e; return { ...r, id: newId() }; };
export const ALSO_MAX = 8;
/** Alle Gruppen einer Übung, die erste zuerst */
export const groupsOf = (e: Pick<Exercise, 'group' | 'also'>): string[] => (e.group ? [e.group, ...(e.also ?? [])] : []);
/** A416: Gruppe an- oder abwählen – ohne Gruppe wird sie die erste; wird die erste abgewählt, rückt die nächste nach */
export function toggleGroup<E extends Exercise>(e: E, v: string): E {
  const t = v.trim(); if (!t) return e;
  const l = groupsOf(e); const has = l.some((g) => low(g) === low(t));
  const next = has ? l.filter((g) => low(g) !== low(t)) : [...l, t].slice(0, ALSO_MAX + 1);
  const { group: _g, also: _a, ...r } = e;
  return { ...r, ...(next[0] ? { group: next[0] } : {}), ...(next.length > 1 ? { also: next.slice(1) } : {}) } as E;
}
/** A416 (Enrico 14:34 „Die Historie ist nicht global … das muss überall anklickbar sein“): was im offenen Fenster schon eingetippt ist, zuerst – dann das Gespeicherte; jedes einmal (Schreibweise wie zuerst gefunden) */
export function withOpen(open: (string | undefined)[], saved: string[], max = 12): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const v of [...open, ...saved]) { const t = v?.trim(); if (!t || seen.has(low(t))) continue; seen.add(low(t)); out.push(t); if (out.length >= max) break; }
  return out;
}
/** Schon benutzte Gruppen oder Bänder: dieser Plan zuerst, dann die übrigen, jedes einmal (Schreibweise wie zuerst gefunden) */
export function usedOf(p: P, planId: string, field: 'group' | 'band', max = 6): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const pl of newestFirst(p, planId)) for (const e of pl.ex) {
    for (const w of field === 'group' ? groupsOf(e) : [e.band]) { const v = w?.trim(); if (!v || seen.has(low(v))) continue; seen.add(low(v)); out.push(v); if (out.length >= max) return out; }
  }
  return out;
}
export function putPlan<X extends P>(p: X, plan: Plan): X {
  const l = p.train?.plans ?? [];
  return withTrain(p, { ...p.train, plans: l.some((x) => x.id === plan.id) ? l.map((x) => (x.id === plan.id ? stamp(plan) : x)) : [...l, plan] });
}
/** Plan löschen: die Trainings bleiben mit ihrer Abschrift stehen */
/** A395 (Enrico 16:22): Pläne ohne Übungen und ohne Training – entstehen, wenn man „Neuen Plan anlegen“ antippt und nichts einträgt */
export const emptyPlans = (p: P): Plan[] => plansOf(p).filter((x) => !x.ex.length && !sessionsOf(p, x.id).length);
export function dropPlan<X extends P>(p: X, id: string): X {
  return withTrain(p, { ...p.train, plans: (p.train?.plans ?? []).map((x) => (x.id === id ? { id, name: x.name, ex: [], created: x.created, changed: Date.now(), gone: true as const } : x)) });
}
/** Übung entfernen: mit Einträgen nur ausblenden (P3) */
export function dropEx<X extends P>(p: X, planId: string, ex: string): X {
  const plan = planOf(p, planId); if (!plan) return p;
  return putPlan(p, { ...plan, ex: used(p, ex) ? plan.ex.map((e) => (e.id === ex ? { ...e, off: true as const } : e)) : plan.ex.filter((e) => e.id !== ex) });
}
export const showEx = <X extends P>(p: X, planId: string, ex: string): X => { const plan = planOf(p, planId); return plan ? putPlan(p, { ...plan, ex: plan.ex.map((e) => (e.id === ex ? (({ off: _, ...r }) => r)(e) : e)) }) : p; };
/**
 * Gruppe nach dem Verschieben. Wer über eine Gruppengrenze gezogen wird, wechselt in die Gruppe der neuen Nachbarn.
 * A414 (beim Prüfen gefunden): `home` ist die Gruppe im gespeicherten Plan. Steht ein Nachbar in dieser Gruppe, gilt sie wieder;
 * am Rand der Liste ohne Nachbar dieser Gruppe ebenfalls – sonst ging eine Gruppe mit nur einer Übung (z. B. „Rumpf“) beim
 * Hin- und Zurückschieben (Pfeil hoch, Pfeil runter) für immer verloren.
 */
/** Gruppe einer Übung im gespeicherten Plan: '' = ohne Gruppe, undefined = dort noch nicht vorhanden */
export const homeGroup = (plan: Plan | undefined, ex: string): string | undefined => { const e = plan?.ex.find((x) => x.id === ex); return e ? e.group ?? '' : undefined; };
export function groupAt(prev: Exercise | undefined, next: Exercise | undefined, own: string | undefined, home?: string): string | undefined {
  const back = home !== undefined ? home || undefined : own;
  if ((prev && prev.group === back) || (next && next.group === back)) return back;
  if ((!prev || !next) && home !== undefined && back !== own) return back;
  if ((prev && prev.group === own) || (next && next.group === own)) return own;
  return (prev ?? next)?.group;
}
/** Verschieben um `by` Plätze unter den sichtbaren Übungen (Tastatur) oder an die Stelle `to` (Ziehen) */
export function moveEx(plan: Plan, ex: string, to: number, home?: string): Plan {
  const shown = shownEx(plan); const from = shown.findIndex((e) => e.id === ex); if (from < 0) return plan;
  const at = Math.max(0, Math.min(shown.length - 1, to)); if (at === from) return plan;
  const l = shown.filter((e) => e.id !== ex); const moved = shown[from]!; l.splice(at, 0, moved);
  const fixed: Exercise = { ...moved, group: groupAt(l[at - 1], l[at + 1], moved.group, home) };
  if (!fixed.group) delete fixed.group;
  return { ...plan, ex: [...l.map((e) => (e.id === ex ? fixed : e)), ...plan.ex.filter((e) => e.off)] };
}

export function putSession<X extends P>(p: X, s: Session): X {
  const l = p.train?.sessions ?? [];
  return withTrain(p, { ...p.train, sessions: l.some((x) => x.id === s.id) ? l.map((x) => (x.id === s.id ? stamp(s) : x)) : [...l, s] });
}
export function dropSession<X extends P>(p: X, id: string): X {
  return withTrain(p, { ...p.train, sessions: (p.train?.sessions ?? []).map((x) => (x.id === id ? { id, day: x.day, plan: x.plan, planName: x.planName, done: [], created: x.created, changed: Date.now(), gone: true as const } : x)) });
}
/** Werte einer Übung beim letzten Mal vor `day` (über alle Pläne, gleiche Kennung) – für „wie letztes Mal“ */
export function lastDone(p: P, ex: string, day: string): Done | undefined {
  const l = sessionsOf(p).filter((s) => s.day < day); for (let i = l.length - 1; i >= 0; i--) { const d = l[i]!.done.find((x) => x.ex === ex); if (d) return d; }
  return undefined;
}
/** Abschrift der Übung zum Speichern (P3: alte Tage behalten, was damals galt) */
export const doneOf = (e: Exercise, v: number[], kg?: number, band?: string): Done | null => cleanDone({ ex: e.id, name: e.name, count: e.count, group: e.group, side: e.side, v, kg, band: band ?? e.band });

/** Wie ein Wert dasteht: „12“, „10 · 12 · 8“, „30 s“, „erledigt“, „je Seite“, „+ 5 kg“ */
export function doneText(d: Pick<Done, 'count' | 'v' | 'kg' | 'side'>): string {
  if (d.count === 'ok') return 'erledigt';
  const v = d.v.map((x) => de(x)).join(' · ');
  return `${v}${d.count === 'sek' ? ' s' : ''}${d.side ? ' je Seite' : ''}${d.kg ? `, ${de(d.kg)} kg` : ''}`;
}
/** Summe für die Kurve: Wiederholungen bzw. Sekunden über alle Sätze; „erledigt“ = 1 */
export const totalOf = (d: Done): number => (d.count === 'ok' ? 1 : d.v.reduce((a, x) => a + x, 0));

export interface TableRow { ex: string; name: string; group?: string; off?: boolean; cells: (Done | null)[] }
/** Tabelle wie das Blatt (P5): Übungen × Tage mit Training. Ausgeblendete Übungen nur, wenn sie in diesen Tagen Werte haben. */
/** A392: `only` = Tage des Zeitraums im Überblick; ohne alle Trainings */
export function tableOf(p: P, planId: string, last = 14, only?: string[]): { days: string[]; sessions: Session[]; rows: TableRow[]; more: number } {
  const set = only && new Set(only); const all = sessionsOf(p, planId).filter((s) => !set || set.has(s.day)); const sessions = all.slice(-last); const days = sessions.map((s) => s.day);
  const plan = (p.train?.plans ?? []).find((x) => x.id === planId);
  const rows: TableRow[] = (plan && !plan.gone ? [...shownEx(plan), ...plan.ex.filter((e) => e.off)] : []).map((e) => ({ ex: e.id, name: e.name, group: e.group, ...(e.off ? { off: true } : {}), cells: sessions.map((s) => s.done.find((d) => d.ex === e.id) ?? null) }));
  // Übungen, die es im Plan nicht mehr gibt: aus der Abschrift
  for (const s of sessions) for (const d of s.done) if (!rows.some((r) => r.ex === d.ex)) rows.push({ ex: d.ex, name: d.name, group: d.group, off: true, cells: sessions.map((t) => t.done.find((x) => x.ex === d.ex) ?? null) });
  return { days, sessions, rows: rows.filter((r) => !r.off || r.cells.some(Boolean)), more: all.length - sessions.length };
}
/** A445: „Sit-Ups“, „SitUps“ und „sit ups“ sind dieselbe Übung; „Sit-Ups reverse“ ist eine andere */
export const exKey = (name: string): string => name.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]/gu, '');
/**
 * Punkte je Übung für die Kurve: je Training die Summe, Tage ohne Wert fehlen (Lücke, keine 0). `ex` = Kennung im Plan.
 * A445 (Enrico 21.12. 14:55 „SitUps habe ich aber mindestens 2 mal gemacht“): Mit `name` zählt auch dieselbe Übung aus einem anderen
 * Plan oder unter ihrer früheren Schreibweise mit – nur bei gleicher Zählart, sonst stünden Sekunden neben Wiederholungen.
 */
export function pointsOf(p: P, ex: string, only?: string[], name?: string): { day: string; v: number; text: string }[] {
  const l = sessionsOf(p).filter((s) => !only || only.includes(s.day)); const own = l.flatMap((s) => s.done.filter((x) => x.ex === ex)); const last = own.at(-1);
  const plan = (p.train?.plans ?? []).flatMap((x) => x.ex).find((e) => e.id === ex); const like = last ?? plan; const key = name ? exKey(name) : '';
  const same = (d: Done) => !!key && exKey(d.name) === key && (!like || (d.count === like.count && !!d.side === !!like.side));
  return l.flatMap((s) => { const d = s.done.find((x) => x.ex === ex) ?? s.done.find(same); return d ? [{ day: s.day, v: totalOf(d), text: doneText(d) }] : []; });
}

/** Dauer von „Training starten“ bis „Fertig“ in Minuten, mindestens 1 */
export const minutesBetween = (from: number, to: number): number => Math.max(1, Math.min(MAX.min, Math.round((to - from) / 60_000)));
export const sessionText = (s: Session): string => [`${s.done.length} ${s.done.length === 1 ? 'Übung' : 'Übungen'}`, s.min ? `${s.min} Min.` : ''].filter(Boolean).join(' · ');
/** Tage mit Training in den letzten `n` Tagen bis `day` – nur Anzahl, keine Serie */
export const trainDays = (p: P, day: string, n = 7): number => new Set(sessionsOf(p).filter((s) => s.day <= day && s.day > addDays(day, -n)).map((s) => s.day)).size;
export const dayLabel = (k: string): string => dayDate(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
/** A392: ein Training als Zeile für Überblick, Bericht und Arzttermin – Uhrzeit, Plan, Dauer, jede Übung mit ihren Werten; nie bewertet */
export const trainLine = (s: Session, notes = false): string => `${s.start ? `${s.start}  ` : ''}${s.planName}${s.min ? `, ${s.min} Min.` : ''}${s.done.length ? `: ${s.done.map((d) => `${d.name} ${doneText(d)}`).join(' · ')}` : ''}${notes && s.note ? ` – ${s.note}` : ''}`;

// ---------------------------------------------------------------- A409 (Doc A409 K8/K9, Enrico 20.12. 07:46)
/** Übung im Entwurf entfernen: mit Einträgen nur ausblenden (wie `dropEx`, aber ohne zu speichern) */
export const dropExIn = (p: P, plan: Plan, ex: string): Plan => ({ ...plan, ex: used(p, ex) ? plan.ex.map((e) => (e.id === ex ? { ...e, off: true as const } : e)) : plan.ex.filter((e) => e.id !== ex) });
export const showExIn = (plan: Plan, ex: string): Plan => ({ ...plan, ex: plan.ex.map((e) => (e.id === ex ? (({ off: _, ...r }) => r)(e) : e)) });
/**
 * K9 „Übung ersetzen“: die neue Übung steht an derselben Stelle mit Zählart und Feldern der alten. Hat die alte Einträge, wird sie
 * ausgeblendet und bleibt mit ihren Werten getrennt (Kurve, Tabelle) – beide tragen `swap` mit dem Tag. Ohne Einträge geht die alte einfach weg.
 */
export function replaceEx(p: P, plan: Plan, ex: string, name: string, day: string): Plan {
  const old = plan.ex.find((e) => e.id === ex); const n = name.trim(); if (!old || !n || n === old.name) return plan;
  const { id: _i, off: _o, swap: _s, goal: _g, how: _h, ...keep } = old;
  const nu: Exercise = { ...keep, id: newId(), name: n.slice(0, 80) };
  if (!used(p, ex)) return { ...plan, ex: plan.ex.map((e) => (e.id === ex ? nu : e)) };
  nu.swap = { of: ex, day };
  const i = plan.ex.findIndex((e) => e.id === ex);
  const rest = plan.ex.filter((e) => e.id !== ex);
  rest.splice(i, 0, nu);
  return { ...plan, ex: [...rest.filter((e) => !e.off), ...rest.filter((e) => e.off), { ...old, off: true, swap: { by: nu.id, day } }] };
}

// ---------------------------------------------------------------- A413 (Enrico 20.12. 12:11): Training wie auf dem Blatt – sortieren, Gewicht, Hilfsmittel, Beschreibung
/** Band oder Hilfsmittel nie zweimal tippen: erst die dieser Übung (neueste zuerst), dann aus anderen Trainings, dann aus den Plänen – jedes einmal */
export function bandsOf(p: P, ex: string, max = 6): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  const add = (v?: string) => { const t = v?.trim(); if (!t || seen.has(low(t)) || out.length >= max) return; seen.add(low(t)); out.push(t); };
  const ss = sessionsOf(p).slice().reverse();
  for (const s of ss) for (const d of s.done) if (d.ex === ex) add(d.band);
  for (const s of ss) for (const d of s.done) add(d.band);
  for (const pl of newestFirst(p)) for (const e of pl.ex) add(e.band);
  return out;
}
/** Reihenfolge und Gruppen der sichtbaren Übungen – gleich heißt: im Training nichts umsortiert */
export const orderKey = (plan: Plan): string => shownEx(plan).map((e) => `${e.id}|${e.group ?? ''}`).join(',');
/** Reihenfolge aus dem Training in den gespeicherten Plan: nur Stelle und Gruppe ändern sich, alle anderen Felder bleiben wie gespeichert */
/**
 * A415 (Doc A415 R1, Enrico 20.12. 13:07 „io“): Reihenfolge eines gespeicherten Trainings – die Übungen mit Werten stehen in der
 * Reihenfolge, in der sie gespeichert sind (`s.done`), mit der Gruppe von damals; Übungen ohne Werte bleiben an ihrem Platz im Plan.
 * Nur Stelle und Gruppe – die Tabelle folgt weiter dem Plan.
 */
export function sessionOrder(plan: Plan, s: Pick<Session, 'done'>): Plan {
  const shown = shownEx(plan); const ids = new Set(shown.map((e) => e.id)); const by = new Map(shown.map((e) => [e.id, e]));
  const done = s.done.filter((d) => ids.has(d.ex)); if (!done.length) return plan;
  const slots = shown.flatMap((e, i) => (done.some((d) => d.ex === e.id) ? [i] : []));
  const out = [...shown];
  slots.forEach((at, k) => { const d = done[k]!; const y: Exercise = { ...by.get(d.ex)! }; if (d.group) y.group = d.group; else delete y.group; out[at] = y; });
  return { ...plan, ex: [...out, ...plan.ex.filter((e) => e.off)] };
}
export function takeOrder(stored: Plan, local: Plan): Plan {
  const by = new Map(stored.ex.map((e) => [e.id, e])); const out: Exercise[] = [];
  for (const e of shownEx(local)) { const x = by.get(e.id); if (!x || x.off) continue; const y: Exercise = { ...x, ...(e.group ? { group: e.group } : {}) }; if (!e.group) delete y.group; out.push(y); by.delete(e.id); }
  return { ...stored, ex: [...out, ...[...by.values()].filter((e) => !e.off), ...stored.ex.filter((e) => e.off)] };
}
/** Teile einer Beschreibung: Text und Links (nur http/https), damit Links anklickbar sind, ohne HTML zu bauen */
export function howParts(t: string): { text: string; url?: true }[] {
  const out: { text: string; url?: true }[] = []; const re = /https?:\/\/[^\s<>"]+/g; let at = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(t))) { const u = m[0].replace(/[.,;:!?)]+$/, ''); if (m.index > at) out.push({ text: t.slice(at, m.index) }); out.push({ text: u, url: true }); at = m.index + u.length; re.lastIndex = at; }
  if (at < t.length) out.push({ text: t.slice(at) });
  return out;
}

/**
 * A413 (Enrico 20.12. 12:31 „Wenn der Name geändert wurde, soll das auch überall in der Eintragungshistorie der neue Name sein“):
 * Plan speichern und den neuen Namen in alle Trainings dieses Plans übernehmen. Nur der Name – Übungen und Werte bleiben, wie sie damals waren.
 */
export function putPlanNamed<X extends P>(p: X, plan: Plan): X {
  const name = plan.name.trim(); const q = putPlan(p, plan);
  if (!name) return q;
  const l = q.train?.sessions ?? [];
  if (!l.some((s) => s.plan === plan.id && !s.gone && s.planName !== name)) return q;
  return withTrain(q, { ...q.train, sessions: l.map((s) => (s.plan === plan.id && !s.gone && s.planName !== name ? stamp({ ...s, planName: name }) : s)) });
}
