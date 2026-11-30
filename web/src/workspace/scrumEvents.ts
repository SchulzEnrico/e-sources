/**
 * F-104 Scrum (V214) – S10 Scrum-Termine nach Entscheidungs-Doc V211 („im Projektkalender (iCal), Daily mit Fokus-Timer 15 min“).
 * Vorbild Scrum Guide 2020 (Timeboxen je Monats-Sprint: Planning 8 Std., Review 4 Std., Retrospektive 3 Std., Daily 15 min;
 * kürzere Sprints anteilig) und Jira/MS Project (Termine im Kalender). Die Termine werden aus den Sprints gerechnet, nicht
 * gespeichert – nur die Uhrzeiten stehen am Projekt (`Project.scrumAt`). Arbeitskalender des Projekts zählt.
 * V218: einzelne Termine verschieben oder entfallen lassen (`Sprint.meets`, `moveScrumEvent`).
 * Rein; Tests in scrumEvents.test.ts.
 */
import type { Project, Sprint, SprintMeet, Workspace } from './types';
import { editProject, projectById } from './projects';
import { addDays, isWorkday } from './schedule';
import { calendarFor, withCalendar } from './calendar';
import { setSprints, sprintsOf } from './sprints';

export type ScrumEventKind = 'planning' | 'daily' | 'review' | 'retro';
export type ScrumTimeKey = 'planning' | 'daily' | 'review';
export const SCRUM_TIME_KEYS: readonly ScrumTimeKey[] = ['planning', 'daily', 'review'];
/** Vorgaben: Planning morgens am ersten Tag, Daily jeden Tag, Review und Retrospektive nachmittags am letzten Tag. */
export const SCRUM_TIMES: Record<ScrumTimeKey, string> = { planning: '09:00', daily: '09:30', review: '13:00' };
/** Timeboxen in Minuten für einen Sprint von 4 Wochen (Scrum Guide 2020). */
export const SCRUM_BOX: Record<ScrumEventKind, number> = { planning: 480, daily: 15, review: 240, retro: 180 };

export interface ScrumEvent {
  /** eindeutig: Sprint, Art, Tag */
  id: string;
  sprint: string;
  sprintName: string;
  kind: ScrumEventKind;
  /** JJJJ-MM-TT */
  day: string;
  /** HH:MM */
  start: string;
  /** Dauer in Minuten */
  min: number;
  /** V218: Schlüssel der Ausnahme „Art:geplanter Tag“ (bleibt beim Verschieben gleich, wie `id`) */
  key: string;
  /** V218: verschoben – geplanter Tag und Uhrzeit laut Sprint */
  plan?: { day: string; start: string };
  /** V218: entfällt (nur mit `withOff`) */
  off?: true;
}

const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m: number) => {
  const x = Math.max(0, Math.min(23 * 60 + 59, Math.round(m)));
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

/** Uhrzeit eines Termins (eigene des Projekts, sonst Vorgabe). */
export const timeOf = (p: Project | undefined, k: ScrumTimeKey): string => (isTime(p?.scrumAt?.[k]) ? p!.scrumAt![k]! : SCRUM_TIMES[k]);

/** Sprint-Länge in Wochen aus seinen Terminen (1–4, für die Timebox). */
export function sprintWeeksOf(s: Pick<Sprint, 'start' | 'end'>): number {
  if (!s.start || !s.end) return 2;
  const days = Math.round((Date.parse(`${s.end}T12:00:00Z`) - Date.parse(`${s.start}T12:00:00Z`)) / 86400000) + 1;
  return Math.min(4, Math.max(1, Math.round(days / 7)));
}

/** Timebox eines Termins in Minuten: anteilig zur Sprint-Länge, auf 15 min gerundet (Daily immer 15 min). */
export function boxOf(kind: ScrumEventKind, weeks: number): number {
  if (kind === 'daily') return SCRUM_BOX.daily;
  return Math.max(30, Math.round((SCRUM_BOX[kind] * Math.min(4, Math.max(1, weeks))) / 4 / 15) * 15);
}

/** Arbeitstage eines Sprints (Arbeitskalender des Projekts). */
function workdays(ws: Workspace, pid: string, s: Sprint): string[] {
  if (!s.start || !s.end || s.end < s.start) return [];
  return withCalendar(calendarFor(ws, pid), () => {
    const out: string[] = [];
    for (let d = s.start!; d <= s.end! && out.length < 400; d = addDays(d, 1)) if (isWorkday(d)) out.push(d);
    return out;
  });
}

/** V218: Arbeitstag laut Arbeitskalender des Projekts (Hinweis beim Verschieben). */
export const isSprintWorkday = (ws: Workspace, pid: string, day: string): boolean => withCalendar(calendarFor(ws, pid), () => isWorkday(day));

/** Geplante Termine eines Sprints (ohne Ausnahmen): Planning am ersten Arbeitstag, Daily an jedem weiteren, Review und danach Retrospektive am letzten. */
function plannedEvents(ws: Workspace, pid: string, s: Sprint): ScrumEvent[] {
  const p = projectById(ws, pid);
  const days = workdays(ws, pid, s);
  if (!days.length) return [];
  const w = sprintWeeksOf(s);
  const ev = (kind: ScrumEventKind, day: string, start: string): ScrumEvent => ({ id: `${s.id}:${kind}:${day}`, key: `${kind}:${day}`, sprint: s.id, sprintName: s.name, kind, day, start, min: boxOf(kind, w) });
  const out: ScrumEvent[] = [ev('planning', days[0], timeOf(p, 'planning'))];
  for (const d of days.slice(1)) out.push(ev('daily', d, timeOf(p, 'daily')));
  const last = days[days.length - 1];
  const review = ev('review', last, timeOf(p, 'review'));
  out.push(review, ev('retro', last, toTime(toMin(review.start) + review.min)));
  return out;
}

const byTime = (a: ScrumEvent, b: ScrumEvent) => (a.day + a.start < b.day + b.start ? -1 : a.day + a.start > b.day + b.start ? 1 : 0);
const inSprint = (s: Sprint, d: string | undefined) => !!d && (!s.start || d >= s.start) && (!s.end || d <= s.end);

/**
 * Termine eines Sprints mit den Ausnahmen (V218): verschobene Termine stehen am neuen Tag/zur neuen Uhrzeit (`plan` nennt
 * den geplanten), entfallene fehlen (mit `withOff` dabei, `off`). Eine Ausnahme außerhalb des Sprints zählt nicht. Die
 * Retrospektive folgt einem verschobenen Review, solange sie nicht selbst verschoben ist.
 */
export function sprintEvents(ws: Workspace, pid: string, s: Sprint, o: { withOff?: boolean } = {}): ScrumEvent[] {
  const m = s.meets ?? {};
  let review: ScrumEvent | undefined;
  const out: ScrumEvent[] = [];
  for (const e of plannedEvents(ws, pid, s)) {
    const x = m[e.key];
    const day = x && inSprint(s, x.day) ? x.day! : e.day;
    let start = x?.start ?? e.start;
    let d = day;
    if (e.kind === 'retro' && review?.plan && !(x?.day || x?.start)) {
      d = review.day;
      start = toTime(toMin(review.start) + review.min);
    }
    const moved = d !== e.day || start !== e.start;
    const r: ScrumEvent = { ...e, day: d, start, ...(moved ? { plan: { day: e.day, start: e.start } } : {}), ...(x?.off ? { off: true as const } : {}) };
    if (e.kind === 'review') review = r;
    if (!r.off || o.withOff) out.push(r);
  }
  return out.sort(byTime);
}

/** Alle Scrum-Termine des Projekts (ohne abgeschlossene Sprints, außer `withClosed`), nach Zeit sortiert. */
export function scrumEvents(ws: Workspace, pid: string, o: { withClosed?: boolean; from?: string; withOff?: boolean } = {}): ScrumEvent[] {
  const p = projectById(ws, pid);
  const out = sprintsOf(p)
    .filter((s) => o.withClosed || s.state !== 'closed')
    .flatMap((s) => sprintEvents(ws, pid, s, { withOff: o.withOff }))
    .filter((e) => !o.from || e.day >= o.from);
  return out.sort(byTime);
}

/** Nächster Termin je Art eines Sprints ab `today` (für die Zeile im Backlog). */
export function nextOfSprint(ws: Workspace, pid: string, s: Sprint, today: string): Partial<Record<ScrumEventKind, ScrumEvent>> {
  const out: Partial<Record<ScrumEventKind, ScrumEvent>> = {};
  for (const e of sprintEvents(ws, pid, s)) if (e.day >= today && !out[e.kind]) out[e.kind] = e;
  return out;
}

/** Uhrzeit setzen (leer = Vorgabe). */
export function setScrumTime(ws: Workspace, pid: string, k: ScrumTimeKey, v: string, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  if (!p || !SCRUM_TIME_KEYS.includes(k)) return ws;
  if (v && !isTime(v)) return ws;
  const at = { ...(p.scrumAt ?? {}) };
  if (!v || v === SCRUM_TIMES[k]) delete at[k];
  else at[k] = v;
  if ((p.scrumAt?.[k] ?? '') === (at[k] ?? '')) return ws;
  return editProject(ws, pid, { scrumAt: Object.keys(at).length ? at : undefined }, now);
}

/**
 * V218 (F-104): einen Termin einzeln ändern – anderer Tag (im Sprint) und/oder andere Uhrzeit, entfällt (`off`), oder
 * `null` = wieder wie geplant. Wie Ausnahmen einer Serie in Outlook/MS Project; die UID im iCal bleibt gleich. Nicht bei
 * abgeschlossenen Sprints. Gleicht die Änderung dem Plan, verschwindet die Ausnahme.
 */
export function moveScrumEvent(ws: Workspace, pid: string, sid: string, key: string, patch: { day?: string; start?: string; off?: boolean } | null, now = Date.now()): Workspace {
  const list = sprintsOf(projectById(ws, pid));
  const i = list.findIndex((x) => x.id === sid);
  const s = list[i];
  if (!s || s.state === 'closed') return ws;
  const planned = plannedEvents(ws, pid, s);
  const e = planned.find((x) => x.key === key);
  if (!e) return ws;
  const meets: Record<string, SprintMeet> = {};
  for (const [k, v] of Object.entries(s.meets ?? {})) if (planned.some((x) => x.key === k)) meets[k] = v; // Reste alter Termine fallen weg
  if (patch === null) delete meets[key];
  else {
    if (patch.day !== undefined && !(/^\d{4}-\d{2}-\d{2}$/.test(patch.day) && inSprint(s, patch.day))) return ws;
    if (patch.start !== undefined && !isTime(patch.start)) return ws;
    const m: SprintMeet = { ...(meets[key] ?? {}) };
    if (patch.day !== undefined) {
      if (patch.day === e.day) delete m.day;
      else m.day = patch.day;
    }
    if (patch.start !== undefined) {
      if (patch.start === e.start) delete m.start;
      else m.start = patch.start;
    }
    if (patch.off !== undefined) {
      if (patch.off) m.off = true;
      else delete m.off;
    }
    if (Object.keys(m).length) meets[key] = m;
    else delete meets[key];
  }
  if (JSON.stringify(meets) === JSON.stringify(s.meets ?? {})) return ws;
  const next = [...list];
  const ns: Sprint = { ...s };
  if (Object.keys(meets).length) ns.meets = meets;
  else delete ns.meets;
  next[i] = ns;
  return setSprints(ws, pid, next, now);
}

/** Gespeicherte Uhrzeiten prüfen. */
export function parseScrumAt(v: unknown): Project['scrumAt'] | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const r = v as Record<string, unknown>;
  const out: NonNullable<Project['scrumAt']> = {};
  for (const k of SCRUM_TIME_KEYS) if (isTime(r[k])) out[k] = r[k] as string;
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------- iCal

/** Kalendername der Termine (SUMMARY) – deutsch wie im Glossar. */
export const SCRUM_EVENT_NAME: Record<ScrumEventKind, string> = { planning: 'Sprint Planning', daily: 'Daily Scrum', review: 'Sprint Review', retro: 'Sprint-Retrospektive' };

/** VEVENT-Zeilen (ohne Falten) für die Termine; Uhrzeit als örtliche Zeit (ohne Zone), gekennzeichnet mit X-E-SOURCES-SCRUM. */
export function scrumIcsEvents(ws: Workspace, pid: string, stamp: string, esc: (s: string) => string): string[] {
  const p = projectById(ws, pid);
  if (!p) return [];
  const dt = (day: string, t: string) => `${day.replace(/-/g, '')}T${t.replace(':', '')}00`;
  const L: string[] = [];
  for (const e of scrumEvents(ws, pid, { withOff: true })) {
    const s = sprintsOf(p).find((x) => x.id === e.sprint);
    const desc = [e.kind === 'planning' && s?.goal ? `Sprint-Ziel: ${s.goal}` : '', `Timebox ${e.min} min`].filter(Boolean).join('\n');
    L.push(
      'BEGIN:VEVENT',
      `UID:${e.id.replace(/:/g, '-')}@e-sources`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dt(e.day, e.start)}`,
      `DTEND:${dt(e.day, toTime(toMin(e.start) + e.min))}`,
      `SUMMARY:${esc(`${SCRUM_EVENT_NAME[e.kind]} – ${e.sprintName}`)}`,
      `DESCRIPTION:${esc(desc)}`,
      `CATEGORIES:${esc(p.name)},Scrum`,
      ...(e.off ? ['STATUS:CANCELLED'] : []),
      'X-E-SOURCES-SCRUM:1',
      'END:VEVENT',
    );
  }
  return L;
}
