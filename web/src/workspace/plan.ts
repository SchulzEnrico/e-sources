/**
 * V321 (F-276, Entscheidungs-Doc V320 „Aufgaben verteilen“ `eab4e164-0a06-4dba-80c6-a82b1775bb72`, Abschnitt 1–3, alle
 * zwölf Fragen nach Claudes Vorschlag): **Verteilplan am Sheet** – offene Aufgaben eines Sheets bis zu einer Deadline
 * auf Tage (und Personen) verteilen und jeden Morgen nachführen. Baut auf `dayBoards.ts` (V320) auf.
 *
 * Rechenweg (Doc Abschnitt „Rechenweg“):
 *  1. Tage = Start bis Deadline, nur Arbeitstage (B3), ohne Feiertage des Bundeslands und eigene freie Tage des
 *     Arbeitskalenders, ohne „Frei“ (B4), minus Puffer (die letzten n Arbeitstage); je Person ohne ihre Abwesenheit.
 *  2. Reihenfolge nach B5 (stabil); Vorgänger rücken vor ihre Nachfolger.
 *  3. Gewicht je Tag: gleichmäßig 1; „anfangs mehr“ linear von r (erster) bis 1 (letzter Tag); „zum Ende mehr“
 *     umgekehrt. Soll = Gesamtmenge × Gewicht / Summe; bei Anzahl ganze Zahlen (größter Rest zuerst, bei Gleichstand
 *     der frühere Tag). „Feste Menge je Tag“: jeder Tag bekommt die Menge, das Ende ergibt sich.
 *     Gibt es eine Grenze je Tag (Stunden nach Kapazität der Personen), wird das Soll auf sie gekappt.
 *  4. Zuteilen in Reihenfolge: frühester Tag, an dem Soll (und Kapazität der Person) noch frei ist, nie vor einem
 *     Vorgänger; passt nichts mehr, bleibt die Aufgabe „ohne Platz“ → Warnung mit Vorschlag (Deadline oder Menge je Tag).
 *  5. Nachführen: siehe `followPlan`.
 *
 * Regel „Der Plan überschreibt nie, was du von Hand gesetzt hast“: Der Plan merkt sich je Aufgabe den Tag, den er
 * gesetzt hat (`tasks`). Weicht „fällig am“ davon ab, hast du ihn selbst geändert – die Aufgabe gehört nicht mehr zum
 * Plan (`planOwns`); sie zählt nur noch als belegte Menge an ihrem Tag.
 *
 * Reine Funktionen (kein Datum aus der Uhr außer über Parameter).
 */
import type { Note, NoteView, Person, SheetPlan, Workspace } from './types';
import * as No from './notes';
import * as Cal from './calendar';
import { meId, personsOf } from './persons';
import * as Db from './dayBoards';

export * from './planBase';
import { CAPACITY_DEFAULT, defaultSettings, RATIO_MAX, RATIO_MIN, type PlanCurve, type PlanMeasure, type PlanSettings } from './planBase';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v));
const addDays = (d: string, n: number): string => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const weekday = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();

// ---------------------------------------------------------------- 1. Tage

/** Wochentage (0 = So) für die Wahl B3. */
export function weekDays(s: Pick<PlanSettings, 'week' | 'days'>): number[] {
  if (s.week === 'mf') return [1, 2, 3, 4, 5];
  if (s.week === 'ms') return [1, 2, 3, 4, 5, 6];
  if (s.week === 'all') return [0, 1, 2, 3, 4, 5, 6];
  return s.days?.length ? s.days : [1, 2, 3, 4, 5];
}

/** Gesetzliche Feiertage (nach Bundesland) und eigene freie Tage des Arbeitskalenders im Bereich, als Tag → Name. */
export function offDays(ws: Workspace, s: Pick<PlanSettings, 'holidays' | 'region'>, from: string, to: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!s.holidays || !isDay(from) || !isDay(to)) return out;
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) for (const h of Cal.holidays(y, s.region)) if (h.day >= from && h.day <= to) out.set(h.day, h.name);
  for (const f of Cal.calendarOf(ws)?.free ?? []) if (f.day >= from && f.day <= to && !out.has(f.day)) out.set(f.day, f.name || 'frei');
  return out;
}

const inRanges = (d: string, r: { from: string; to: string }[] | undefined) => !!r?.some((x) => d >= x.from && d <= x.to);

export interface PlanDay {
  day: string;
  /** zählt als Arbeitstag des Plans */
  work: boolean;
  /** warum frei: 'week' (kein Arbeitstag), 'holiday' (Name), 'free', 'buffer' */
  off?: { why: 'week' | 'holiday' | 'free' | 'buffer'; name?: string };
}

/** Alle Kalendertage von–bis mit Kennzeichen, ob gearbeitet wird (höchstens 366). */
export function planDays(ws: Workspace, s: PlanSettings): PlanDay[] {
  if (!isDay(s.from) || !isDay(s.to) || s.to < s.from) return [];
  const wd = new Set(weekDays(s));
  const hol = offDays(ws, s, s.from, s.to);
  const out: PlanDay[] = [];
  for (let d = s.from; d <= s.to && out.length < 366; d = addDays(d, 1)) {
    const name = hol.get(d);
    if (!wd.has(weekday(d))) out.push({ day: d, work: false, off: { why: 'week' } });
    else if (name) out.push({ day: d, work: false, off: { why: 'holiday', name } });
    else if (inRanges(d, s.free)) out.push({ day: d, work: false, off: { why: 'free' } });
    else out.push({ day: d, work: true });
  }
  // Puffer: die letzten n Arbeitstage bleiben frei
  let left = Math.max(0, Math.floor(s.buffer));
  for (let i = out.length - 1; i >= 0 && left > 0; i--) if (out[i].work) (out[i] = { day: out[i].day, work: false, off: { why: 'buffer' } }), left--;
  return out;
}

/** Nur die Arbeitstage. */
export const workDays = (ws: Workspace, s: PlanSettings): string[] => planDays(ws, s).filter((d) => d.work).map((d) => d.day);

// ---------------------------------------------------------------- Personen

export interface PlanPerson {
  id: string;
  name: string;
  /** Stunden je Arbeitstag */
  hours: number;
  away: { from: string; to: string }[];
  /** V322: eigene Arbeitstage (0 = So); fehlt = alle Plantage */
  days?: number[];
}

/** Personen des Plans – Teams werden zu ihren Mitgliedern, Claude zählt nicht (V304 C4). */
export function planPeople(ws: Workspace, s: PlanSettings): PlanPerson[] {
  if (s.who === 'keep') return [];
  const all = personsOf(ws);
  const byId = new Map(all.map((p) => [p.id, p]));
  const ids = s.who === 'me' ? [meId(ws)] : s.people;
  const flat: string[] = [];
  const add = (id: string, depth = 0) => {
    const p = byId.get(id);
    if (p?.kind === 'team' || p?.kind === 'role') for (const m of p.members ?? []) depth < 3 && add(m, depth + 1);
    else if (p?.kind !== 'assistant' && !flat.includes(id)) flat.push(id);
  };
  for (const id of ids) add(id);
  const plan = weekDays(s);
  return flat.map((id) => {
    const p: Person | undefined = byId.get(id);
    const name = p?.name || (id === meId(ws) ? 'Ich' : id);
    // V322 (F-276, Abschnitt 4): mit eigenen Arbeitstagen arbeitet die Person nur an denen (Schnitt mit den Plantagen)
    // und ihre Wochenkapazität verteilt sich auf ihre Tage; ohne eigene Wahl wie bisher auf die Plantage
    const own = p?.workDays?.length ? [...p.workDays].sort((a, b) => a - b) : undefined;
    const perWeek = (own ? own.length : plan.length) || 5;
    return {
      id,
      name,
      hours: Math.round(((p?.capacity && p.capacity > 0 ? p.capacity : CAPACITY_DEFAULT) / perWeek) * 100) / 100,
      away: (p?.away ?? []).map((a) => ({ from: a.from, to: a.to })),
      ...(own ? { days: own } : {}),
    };
  });
}

// ---------------------------------------------------------------- 2. Reihenfolge

/** Rang nach wichtig/dringend: wichtig+dringend 0, wichtig 1, dringend 2, Rest 3. */
export const rankOf = (n: Pick<Note, 'important' | 'urgent'>): number => (n.important && n.urgent ? 0 : n.important ? 1 : n.urgent ? 2 : 3);

/** Menge einer Aufgabe nach Maß B6. */
export const sizeOf = (n: Pick<Note, 'effort'> | undefined, s: Pick<PlanSettings, 'measure' | 'hoursDefault'>): number =>
  s.measure === 'count' ? 1 : n?.effort?.plan && n.effort.plan > 0 ? n.effort.plan : s.hoursDefault;

/** Reihenfolge nach B5 (stabil), danach Vorgänger vor Nachfolger (stabil; bei Kreisen bleibt die Reihenfolge). */
export function orderTasks(ws: Workspace, ids: string[], s: Pick<PlanSettings, 'order' | 'measure' | 'hoursDefault'>): string[] {
  const notes = new Map(ids.map((id) => [id, No.noteById(ws, id)]));
  const pos = new Map(ids.map((id, i) => [id, i]));
  const key = (id: string): number => {
    const n = notes.get(id);
    if (!n) return 0;
    if (s.order === 'important') return rankOf(n);
    if (s.order === 'due') return n.due ? Date.parse(n.due) / 864e5 : 1e9;
    if (s.order === 'short') return sizeOf(n, { measure: 'hours', hoursDefault: s.hoursDefault });
    if (s.order === 'long') return -sizeOf(n, { measure: 'hours', hoursDefault: s.hoursDefault });
    return 0;
  };
  const sorted = [...ids].sort((a, b) => key(a) - key(b) || pos.get(a)! - pos.get(b)!);
  // Vorgänger zuerst: jeweils die erste Aufgabe nehmen, deren Vorgänger (im Plan) schon dran waren
  const inSet = new Set(ids);
  const preds = new Map(sorted.map((id) => [id, (notes.get(id)?.after ?? []).map((l) => l.id).filter((p) => inSet.has(p) && p !== id)]));
  const out: string[] = [];
  const done = new Set<string>();
  const rest = [...sorted];
  while (rest.length) {
    const i = rest.findIndex((id) => preds.get(id)!.every((p) => done.has(p)));
    const at = i < 0 ? 0 : i; // Kreis: in der Reihenfolge weiter
    const [id] = rest.splice(at, 1);
    out.push(id);
    done.add(id);
  }
  return out;
}

// ---------------------------------------------------------------- 3. Gewichte und Soll

/** Gewichte je Arbeitstag nach Verlauf B7 (feste Menge: alle 1). */
export function weights(n: number, curve: PlanCurve, ratio: number): number[] {
  if (n <= 0) return [];
  if (n === 1 || curve === 'even' || curve === 'fixed') return Array.from({ length: n }, () => 1);
  const r = Math.min(RATIO_MAX, Math.max(RATIO_MIN, ratio));
  const lin = Array.from({ length: n }, (_, i) => r + ((1 - r) * i) / (n - 1)); // r … 1
  return curve === 'front' ? lin : lin.reverse();
}

/** Menge auf Tage nach Gewicht: ganze Zahlen mit größtem Rest zuerst (Gleichstand: früherer Tag), sonst auf 0,25 h. */
export function shareBy(total: number, w: number[], whole: boolean): number[] {
  const sum = w.reduce((a, b) => a + b, 0);
  if (!w.length || sum <= 0 || total <= 0) return w.map(() => 0);
  const raw = w.map((x) => (total * x) / sum);
  if (!whole) return raw.map((x) => Math.round(x * 100) / 100);
  const base = raw.map(Math.floor);
  let left = Math.round(total - base.reduce((a, b) => a + b, 0));
  const order = raw.map((x, i) => ({ i, f: x - Math.floor(x) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; left > 0 && k < order.length; k++, left--) base[order[k].i]++;
  return base;
}

// ---------------------------------------------------------------- 4. Zuteilen

export interface PlanPlace {
  id: string;
  day: string;
  /** Person (bei „ich“ bzw. Personen/Teams) */
  person?: string;
  size: number;
}

export interface PlanResult {
  /** Arbeitstage und freie Tage im Zeitraum */
  days: PlanDay[];
  /** Soll je Arbeitstag (gleiche Reihenfolge wie die Arbeitstage) */
  target: Record<string, number>;
  /** belegt durch Aufgaben, die ihren Termin behalten (je Tag) */
  kept: Record<string, number>;
  /** neu gesetzte Tage */
  places: PlanPlace[];
  /** Aufgaben ohne Platz bis zur Deadline (Reihenfolge) */
  unplaced: string[];
  /** Menge der Aufgaben ohne Platz */
  short: number;
  /** Vorschläge, wenn etwas nicht passt: spätere Deadline bzw. Menge je Tag */
  needTo?: string;
  needPerDay?: number;
  /** Gesamtmenge der zu verteilenden Aufgaben */
  total: number;
  measure: PlanMeasure;
  people: PlanPerson[];
  /** Grund, warum nichts verteilt werden kann */
  /** V322: `allDated` = es gäbe Aufgaben, aber alle behalten ihren Termin (Rad „Termine behalten“) */
  empty?: 'noDays' | 'noTasks' | 'noPeople' | 'allDated';
}

/** Offene Aufgaben eines Sheets in Listenreihenfolge (ohne Unterpunkte, ohne „in Prüfung“). */
export function openIn(ws: Workspace, v: NoteView): string[] {
  // Kanban: nur aktive Spalten (archivierte Spalten verteilt der Plan nicht)
  return No.activeIdsIn(v).filter((id) => {
    const n = No.noteById(ws, id);
    return !!n && !n.parent && !No.isFinished(n.state) && n.state !== 'review' && !n.repeat;
  });
}

/** Welche Aufgaben kommen in den Plan, welche behalten ihren Termin (B1, F2). Wiederkehrende bleiben außen vor. */
export function candidates(ws: Workspace, ids: string[], s: PlanSettings, owned: Record<string, string> = {}): { move: string[]; keep: string[] } {
  const pool = s.scope === 'pick' ? ids.filter((id) => s.pick?.includes(id)) : ids;
  const move: string[] = [];
  const keep: string[] = [];
  for (const id of pool) {
    const n = No.noteById(ws, id);
    if (!n) continue;
    const dated = !!n.due && owned[id] !== n.due; // vom Plan gesetzte Termine gelten nicht als „vorhanden“
    if (dated && (s.scope === 'undated' || s.keepDated)) keep.push(id);
    else move.push(id);
  }
  return { move, keep };
}

/**
 * Den Plan rechnen. `ids` = offene Aufgaben (Listenreihenfolge), `owned` = Tage, die ein gespeicherter Plan schon
 * gesetzt hat (die gelten als frei verschiebbar).
 */
export function computePlan(ws: Workspace, ids: string[], s: PlanSettings, owned: Record<string, string> = {}): PlanResult {
  const days = planDays(ws, s);
  const work = days.filter((d) => d.work).map((d) => d.day);
  const people = planPeople(ws, s);
  const { move, keep } = candidates(ws, ids, s, owned);
  const ordered = orderTasks(ws, move, s);
  const size = new Map(ordered.map((id) => [id, sizeOf(No.noteById(ws, id), s)]));
  const total = ordered.reduce((a, id) => a + size.get(id)!, 0);
  const base: PlanResult = { days, target: {}, kept: {}, places: [], unplaced: [], short: 0, total, measure: s.measure, people };
  if (!work.length) return { ...base, unplaced: ordered, short: total, empty: 'noDays' };
  if (!ordered.length) return { ...base, empty: keep.length ? 'allDated' : 'noTasks' };
  if (s.who === 'people' && !people.length) return { ...base, unplaced: ordered, short: total, empty: 'noPeople' };

  // belegte Menge durch behaltene Termine
  const kept: Record<string, number> = {};
  for (const id of keep) {
    const n = No.noteById(ws, id);
    if (n?.due && work.includes(n.due)) kept[n.due] = (kept[n.due] ?? 0) + sizeOf(n, s);
  }
  const keptSum = Object.values(kept).reduce((a, b) => a + b, 0);

  // Personen je Tag: wer arbeitet, mit Stunden
  const avail = (day: string) => people.filter((p) => !inRanges(day, p.away) && (!p.days || p.days.includes(weekday(day))));
  const capOf = (day: string): number | undefined => (s.measure === 'hours' && people.length ? avail(day).reduce((a, p) => a + p.hours, 0) : undefined);

  // Soll je Tag
  const whole = s.measure === 'count';
  let target: number[];
  if (s.curve === 'fixed') target = work.map(() => s.perDay);
  else target = shareBy(total + keptSum, weights(work.length, s.curve, s.ratio), whole);
  target = target.map((t, i) => {
    const cap = capOf(work[i]);
    return cap === undefined ? t : Math.min(t, cap);
  });
  const tgt: Record<string, number> = {};
  work.forEach((d, i) => (tgt[d] = target[i]));

  // freie Menge je Tag (und je Person)
  const used: Record<string, number> = { ...kept };
  const pUsed = new Map<string, number>(); // `${day}|${person}`
  const pShare = (day: string, p: PlanPerson, list: PlanPerson[]): number => {
    if (s.split === 'capacity' || s.measure === 'hours') {
      const sum = list.reduce((a, x) => a + (s.split === 'capacity' ? x.hours : 1), 0);
      return (tgt[day] * (s.split === 'capacity' ? p.hours : 1)) / (sum || 1);
    }
    return tgt[day] / list.length;
  };
  let turn = 0;
  const places: PlanPlace[] = [];
  const dayOf = new Map<string, string>();
  const unplaced: string[] = [];
  const EPS = 1e-6;
  for (const id of ordered) {
    const n = No.noteById(ws, id);
    const k = size.get(id)!;
    // frühester erlaubter Tag: nicht vor einem Vorgänger (geplant oder mit Termin)
    let min = work[0];
    for (const l of n?.after ?? []) {
      const pd = dayOf.get(l.id) ?? No.noteById(ws, l.id)?.due;
      if (pd && pd > min) min = pd;
    }
    let placed = false;
    for (const d of work) {
      if (d < min) continue;
      const room = tgt[d] - (used[d] ?? 0);
      // bei Stunden passt eine Aufgabe, die größer ist als ein ganzer Tag, an einen leeren Tag
      const fits = room + EPS >= k || (s.measure === 'hours' && (used[d] ?? 0) < EPS && tgt[d] > EPS && s.curve !== 'fixed');
      if (!fits) continue;
      let person: string | undefined;
      if (people.length) {
        const list = avail(d);
        if (!list.length) continue;
        const free = list.map((p) => ({ p, left: pShare(d, p, list) - (pUsed.get(`${d}|${p.id}`) ?? 0) }));
        let pick: { p: PlanPerson; left: number } | undefined;
        if (s.split === 'turn') {
          for (let t = 0; t < list.length && !pick; t++) {
            const c = free[(turn + t) % list.length];
            if (c.left + EPS >= Math.min(k, 1) || s.measure === 'hours') pick = c;
          }
          if (pick) turn = (list.indexOf(pick.p) + 1) % list.length;
        } else pick = [...free].sort((a, b) => b.left - a.left)[0];
        if (!pick) continue;
        person = pick.p.id;
        pUsed.set(`${d}|${person}`, (pUsed.get(`${d}|${person}`) ?? 0) + k);
      }
      used[d] = (used[d] ?? 0) + k;
      dayOf.set(id, d);
      places.push({ id, day: d, ...(person ? { person } : {}), size: k });
      placed = true;
      break;
    }
    if (!placed) unplaced.push(id);
  }
  const short = unplaced.reduce((a, id) => a + size.get(id)!, 0);
  const out: PlanResult = { ...base, target: tgt, kept, places, unplaced, short };
  if (short > EPS) {
    // Vorschlag 1: Menge je Tag so, dass alles bis zur Deadline passt
    const allSum = total + keptSum;
    const per = allSum / work.length;
    out.needPerDay = whole ? Math.ceil(per) : Math.ceil(per * 4) / 4;
    // Vorschlag 2: Deadline schieben (gleiches Soll je Tag wie bisher im Schnitt, höchstens ein Jahr)
    const avg = Math.max(EPS, s.curve === 'fixed' ? s.perDay : target.reduce((a, b) => a + b, 0) / target.length);
    const more = Math.ceil(short / avg - EPS);
    let to = s.to;
    let got = 0;
    const wd = new Set(weekDays(s));
    const hol = offDays(ws, s, addDays(s.to, 1), addDays(s.to, 400));
    for (let i = 0; got < more && i < 400; i++) {
      to = addDays(to, 1);
      if (wd.has(weekday(to)) && !hol.has(to) && !inRanges(to, s.free)) got++;
    }
    if (got >= more) out.needTo = to;
  }
  return out;
}

/** Je Tag: Menge, je Person, erste Titel – für die Vorschau. */
export function previewRows(ws: Workspace, r: PlanResult, titles = 3): { day: string; work: boolean; off?: PlanDay['off']; sum: number; kept: number; target: number; byPerson: Record<string, number>; titles: string[]; count: number }[] {
  return r.days.map((d) => {
    const here = r.places.filter((p) => p.day === d.day);
    const byPerson: Record<string, number> = {};
    for (const p of here) byPerson[p.person ?? ''] = (byPerson[p.person ?? ''] ?? 0) + p.size;
    return {
      day: d.day,
      work: d.work,
      ...(d.off ? { off: d.off } : {}),
      sum: here.reduce((a, p) => a + p.size, 0),
      kept: r.kept[d.day] ?? 0,
      target: r.target[d.day] ?? 0,
      byPerson,
      titles: here.slice(0, titles).map((p) => {
        const n = No.noteById(ws, p.id);
        return n ? No.titleOf(n) : '…';
      }),
      count: here.length,
    };
  });
}

// ---------------------------------------------------------------- Übernehmen, gespeicherter Plan

/** Rückgängig: was vor dem Übernehmen galt. */
export interface PlanUndo {
  view?: string;
  plan?: SheetPlan;
  dayBoards?: boolean;
  /** V340: dueTime nur bei „Termine entfernen“ gemerkt */
  notes: { id: string; due?: string; dueTime?: string; assignee?: string }[];
}

/** Gehört die Aufgabe (noch) zum Plan? – Termin, den der Plan gesetzt hat, unverändert. */
export function planOwns(ws: Workspace, plan: SheetPlan, id: string): boolean {
  const day = plan.tasks[id];
  const n = No.noteById(ws, id);
  if (!day || !n) return false;
  return n.due === (plan.mode === 'pull' ? plan.to : day);
}

/**
 * Ergebnis übernehmen: „fällig am“ (bei Pull: die Deadline als „spätestens“) und Zuständige setzen; mit `view` wird
 * der Plan am Sheet gespeichert (Tagesboard an, außer bei Push). Gibt das Rückgängig mit.
 */
export function applyResult(ws: Workspace, r: PlanResult, s: PlanSettings, opts: { view?: string; save?: boolean; now: number; today: string; by?: string }): { ws: Workspace; undo: PlanUndo; count: number; days: number } {
  const act: No.Act = { now: opts.now, ...(opts.by ? { by: opts.by } : {}) };
  const v = opts.view ? No.viewById(ws, opts.view) : undefined;
  const undo: PlanUndo = { notes: [], ...(v ? { view: v.id, dayBoards: !!v.dayBoards, ...(v.plan ? { plan: v.plan } : {}) } : {}) };
  let out = ws;
  const tasks: Record<string, string> = {};
  for (const p of r.places) {
    const n = No.noteById(out, p.id);
    if (!n) continue;
    undo.notes.push({ id: p.id, ...(n.due ? { due: n.due } : {}), ...(n.assignee ? { assignee: n.assignee } : {}) });
    const due = s.mode === 'pull' ? s.to : p.day;
    const patch: No.NotePatch = {};
    if (n.due !== due) patch.due = due;
    if (p.person && n.assignee !== p.person) patch.assignee = p.person;
    if (Object.keys(patch).length) out = No.updateNote(out, p.id, patch, act);
    tasks[p.id] = p.day;
  }
  const days = new Set(r.places.map((p) => p.day)).size;
  if (v && opts.save !== false) {
    const old = v.plan;
    // Aufgaben, die ein früherer Plan gesetzt hat und die jetzt nicht neu verteilt wurden, bleiben im Plan (erledigte zählen für den Stand)
    const keepOld: Record<string, string> = {};
    for (const [id, d] of Object.entries(old?.tasks ?? {})) if (!(id in tasks) && (No.isFinished(No.noteById(out, id)?.state ?? 'open') || planOwns(out, old!, id))) keepOld[id] = d;
    // Nur eine Auswahl verteilt und schon ein Plan da: der Plan behält seine Wahlen, die Auswahl kommt dazu
    const keepWahl = s.scope === 'pick' && old ? settingsOf(old) : s;
    const plan: SheetPlan = { ...keepWahl, tasks: { ...keepOld, ...tasks }, base: { ...(old?.base ?? {}), ...tasks }, made: old?.made ?? opts.now, followed: opts.today };
    if (plan.scope !== 'pick') delete plan.pick;
    out = {
      ...out,
      noteViews: No.viewsOf(out).map((x) => (x.id === v.id ? { ...x, plan, ...(s.mode !== 'push' ? { dayBoards: true as const } : {}) } : x)),
    };
  }
  return { ws: out, undo, count: r.places.length, days };
}

/**
 * V322 (F-276 F12, „Prüfliste auf den Plan umstellen“): die Termine, die schon im Sheet stehen, als Plan übernehmen –
 * keine Aufgabe bekommt einen neuen Termin; danach gibt es Planzeile, Stand und Nachführen. Zeitraum von–bis, alle
 * Tage (so wurden sie V320 verteilt), Tagesboard an. Aufgaben mit Termin außerhalb des Zeitraums bleiben draußen.
 */
export function adoptPlan(ws: Workspace, viewId: string, from: string, to: string, opts: { now: number; today: string }): Workspace {
  const v = No.viewById(ws, viewId);
  if (!v) return ws;
  const tasks: Record<string, string> = {};
  for (const id of Db.openTasks(ws, viewId)) {
    const d = No.noteById(ws, id)?.due;
    if (d && d >= from && d <= to) tasks[id] = d;
  }
  const s: PlanSettings = { ...defaultSettings(ws, opts.today), from, to, week: 'all', keepDated: true, order: 'list' };
  const plan: SheetPlan = { ...s, tasks, base: { ...tasks }, made: opts.now, followed: opts.today };
  return { ...ws, noteViews: No.viewsOf(ws).map((x) => (x.id === viewId ? { ...x, plan, dayBoards: true as const } : x)) };
}

/** Rückgängig: Termine, Zuständige, Plan und Tagesboard-Schalter wie vorher. */
export function undoApply(ws: Workspace, u: PlanUndo, act: No.Act = {}): Workspace {
  let out = ws;
  for (const x of u.notes) {
    const n = No.noteById(out, x.id);
    if (!n) continue;
    const patch: No.NotePatch = {};
    if (n.due !== x.due) patch.due = x.due ?? '';
    if (n.assignee !== x.assignee) patch.assignee = x.assignee ?? '';
    if (x.dueTime !== undefined && n.dueTime !== x.dueTime) patch.dueTime = x.dueTime;
    if (Object.keys(patch).length) out = No.updateNote(out, x.id, patch, act);
  }
  if (u.view) {
    out = {
      ...out,
      noteViews: No.viewsOf(out).map((v) => {
        if (v.id !== u.view) return v;
        const { plan: _p, dayBoards: _d, ...rest } = v;
        void _p;
        void _d;
        return { ...rest, ...(u.plan ? { plan: u.plan } : {}), ...(u.dayBoards ? { dayBoards: true as const } : {}) };
      }),
    };
  }
  return out;
}

/** Plan vom Sheet nehmen (Termine bleiben). */
export function dropPlan(ws: Workspace, view: string): Workspace {
  return {
    ...ws,
    noteViews: No.viewsOf(ws).map((v) => {
      if (v.id !== view || !v.plan) return v;
      const { plan: _p, ...rest } = v;
      void _p;
      return rest;
    }),
  };
}

/**
 * V340 (Enrico 08.12.2026: „Nimm bei den Aufgaben der Prüfliste bitte wieder alle Termine raus … Lass sie in dem Kanban
 * aber alle stehen … Ich arbeite sie immer dann ab, sobald ich die Zeit dafür habe“) – allgemein für jedes Sheet mit Plan:
 * Plan beenden **und** die Termine aller unerledigten Aufgaben des Sheets entfernen; es kommen keine neuen Tagesboards
 * mehr. Die Karten bleiben, wo sie sind (im Sheet und auf vorhandenen Tagesboards). Erledigte behalten ihren Termin,
 * wiederkehrende auch (ihre Serie hängt am Termin). Rückgängig über `undoApply` (Termin, Uhrzeit, Plan, Tagesboard).
 */
export function clearDates(ws: Workspace, viewId: string, act: No.Act = {}): { ws: Workspace; undo: PlanUndo; count: number } {
  const v = No.viewById(ws, viewId);
  const undo: PlanUndo = { view: viewId, ...(v?.plan ? { plan: v.plan } : {}), ...(v?.dayBoards ? { dayBoards: true } : {}), notes: [] };
  if (!v) return { ws, undo, count: 0 };
  let out = ws;
  for (const id of No.activeIdsIn(v)) {
    const n = No.noteById(out, id);
    if (!n || n.parent || No.isFinished(n.state) || n.repeat || !n.due) continue;
    undo.notes.push({ id, due: n.due, dueTime: n.dueTime ?? '', ...(n.assignee ? { assignee: n.assignee } : {}) });
    out = No.updateNote(out, id, { due: '', dueTime: '' }, act);
  }
  out = {
    ...out,
    noteViews: No.viewsOf(out).map((x) => {
      if (x.id !== viewId) return x;
      const { plan: _p, dayBoards: _d, ...rest } = x;
      void _p;
      void _d;
      return rest;
    }),
  };
  return { ws: out, undo, count: undo.notes.length };
}

/** Wahlen eines gespeicherten Plans (ohne die Aufgabenliste). */
export function settingsOf(p: SheetPlan): PlanSettings {
  const { tasks: _t, base: _b, made: _m, followed: _f, ...s } = p;
  void _t;
  void _b;
  void _m;
  void _f;
  return s;
}

// ---------------------------------------------------------------- Stand und Nachführen

export interface PlanState {
  /** Plan-Aufgaben insgesamt, davon erledigt */
  total: number;
  done: number;
  /** heute fällige offene Plan-Aufgaben */
  today: number;
  /** offene Aufgaben, die laut ursprünglichem Plan vor heute dran waren */
  behind: number;
  /** Plan zu Ende (Deadline vorbei oder alles erledigt) */
  over: boolean;
}

/** Stand „im Plan / n hinterher“ (Plan-Aufgaben, die du von Hand umterminiert hast, zählen nicht mehr). */
export function planState(ws: Workspace, plan: SheetPlan, today: string): PlanState {
  let total = 0, done = 0, now = 0, behind = 0;
  for (const [id, day] of Object.entries(plan.tasks)) {
    const n = No.noteById(ws, id);
    if (!n) continue;
    const fin = No.isFinished(n.state);
    if (!fin && !planOwns(ws, plan, id)) continue;
    total++;
    if (fin) done++;
    else {
      if (day === today) now++;
      if ((plan.base?.[id] ?? day) < today) behind++;
    }
  }
  return { total, done, today: now, behind, over: today > plan.to || (total > 0 && done === total) };
}

/** Offene Plan-Aufgaben in der Reihenfolge ihres Plan-Tags. */
const openOwned = (ws: Workspace, plan: SheetPlan): string[] =>
  Object.entries(plan.tasks)
    .filter(([id]) => !No.isFinished(No.noteById(ws, id)?.state ?? 'done') && planOwns(ws, plan, id))
    .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
    .map(([id]) => id);

/**
 * Nachführen (B10, jeden Morgen zusammen mit dem Tagesboard): Unerledigtes mit Plan-Tag vor heute wird je nach Wahl
 * neu auf die Resttage verteilt (zusammen mit den noch offenen späteren Plan-Aufgaben, Reihenfolge bleibt), auf heute
 * genommen oder bleibt liegen. Danach ist `followed` = heute. Tage, die du von Hand geändert hast, bleiben unberührt.
 */
export function followPlan(ws: Workspace, view: string, today: string, act: No.Act = {}): { ws: Workspace; moved: number } {
  const v = No.viewById(ws, view);
  const plan = v?.plan;
  if (!v || !plan || plan.followed === today) return { ws, moved: 0 };
  const mark = (w: Workspace, p: SheetPlan): Workspace => ({ ...w, noteViews: No.viewsOf(w).map((x) => (x.id === view ? { ...x, plan: p } : x)) });
  const late = openOwned(ws, plan).filter((id) => plan.tasks[id] < today);
  if (!late.length || plan.catchUp === 'leave' || today > plan.to) return { ws: mark(ws, { ...plan, followed: today }), moved: 0 };
  let out = ws;
  const tasks = { ...plan.tasks };
  const setDay = (id: string, day: string) => {
    tasks[id] = day;
    if (plan.mode !== 'pull' && No.noteById(out, id)?.due !== day) out = No.updateNote(out, id, { due: day }, act);
  };
  if (plan.catchUp === 'today') {
    for (const id of late) setDay(id, today);
    return { ws: mark(out, { ...plan, tasks, followed: today }), moved: late.length };
  }
  // neu auf die Resttage: alle offenen Plan-Aufgaben ab heute, Reihenfolge wie bisher (nach Plan-Tag)
  const rest = openOwned(ws, plan);
  const s: PlanSettings = { ...settingsOf(plan), from: today > plan.from ? today : plan.from, scope: 'open', keepDated: true, order: 'list' };
  // Die Plan-Tage gelten als frei verschiebbar; nur die Plan-Aufgaben werden neu gelegt, Personen bleiben
  const r = computePlan(out, rest, { ...s, who: 'keep' }, Object.fromEntries(rest.map((id) => [id, plan.mode === 'pull' ? plan.to : plan.tasks[id]])));
  let moved = 0;
  for (const p of r.places) {
    if (tasks[p.id] !== p.day) moved++;
    setDay(p.id, p.day);
  }
  return { ws: mark(out, { ...plan, tasks, followed: today }), moved };
}

/** Sheets mit Plan, die heute (ab 5 Uhr) noch nachzuführen sind. */
export function duePlans(ws: Workspace, today: string): string[] {
  return No.viewsOf(ws)
    .filter((v) => v.plan && v.plan.followed !== today)
    .map((v) => v.id);
}

/** Alle fälligen Pläne nachführen. */
export function followAll(ws: Workspace, today: string, act: No.Act = {}): Workspace {
  let out = ws;
  for (const id of duePlans(ws, today)) out = followPlan(out, id, today, act).ws;
  return out;
}

/**
 * „Neu verteilen“: die offenen Aufgaben des Sheets mit den gespeicherten Wahlen ab heute (bzw. ab Start) noch einmal
 * verteilen – Termine, die du selbst gesetzt hast, bleiben (F2).
 */
export function redoSettings(plan: SheetPlan, today: string): PlanSettings {
  const s = settingsOf(plan);
  return { ...s, from: today > s.from ? today : s.from, to: s.to < today ? today : s.to };
}


/** Morgens fällig? (ab 5 Uhr: ein Plan ist nachzuführen oder ein Tagesboard fehlt) */
export function morningDue(ws: Workspace, now: number): boolean {
  if (new Date(now).getHours() < Db.DAY_START_HOUR) return false;
  // V322 (F11): auch, wenn ein leeres altes Tagesboard zu archivieren ist
  return duePlans(ws, Db.localDay(now)).length > 0 || Db.dueDayBoards(ws, now).length > 0 || Db.staleDayBoards(ws, Db.localDay(now)).length > 0;
}

/** Jeden Morgen: erst die Pläne nachführen, dann die Tagesboards anlegen (so stehen die nachgeführten Aufgaben schon im Board). */
export function morning(ws: Workspace, now: number, act: No.Act = {}): Workspace {
  if (new Date(now).getHours() < Db.DAY_START_HOUR) return ws;
  return Db.ensureDayBoards(followAll(ws, Db.localDay(now), act), now, act);
}
