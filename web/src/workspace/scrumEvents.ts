/**
 * F-104 Scrum (V214) – S10 Scrum-Termine nach Entscheidungs-Doc V211 („im Projektkalender (iCal), Daily mit Fokus-Timer 15 min“).
 * Vorbild Scrum Guide 2020 (Timeboxen je Monats-Sprint: Planning 8 Std., Review 4 Std., Retrospektive 3 Std., Daily 15 min;
 * kürzere Sprints anteilig) und Jira/MS Project (Termine im Kalender). Die Termine werden aus den Sprints gerechnet, nicht
 * gespeichert – nur die Uhrzeiten stehen am Projekt (`Project.scrumAt`). Arbeitskalender des Projekts zählt.
 * Rein; Tests in scrumEvents.test.ts.
 */
import type { Project, Sprint, Workspace } from './types';
import { editProject, projectById } from './projects';
import { addDays, isWorkday } from './schedule';
import { calendarFor, withCalendar } from './calendar';
import { sprintsOf } from './sprints';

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

/** Termine eines Sprints: Planning am ersten Arbeitstag, Daily an jedem weiteren, Review und danach Retrospektive am letzten. */
export function sprintEvents(ws: Workspace, pid: string, s: Sprint): ScrumEvent[] {
  const p = projectById(ws, pid);
  const days = workdays(ws, pid, s);
  if (!days.length) return [];
  const w = sprintWeeksOf(s);
  const ev = (kind: ScrumEventKind, day: string, start: string): ScrumEvent => ({ id: `${s.id}:${kind}:${day}`, sprint: s.id, sprintName: s.name, kind, day, start, min: boxOf(kind, w) });
  const out: ScrumEvent[] = [ev('planning', days[0], timeOf(p, 'planning'))];
  for (const d of days.slice(1)) out.push(ev('daily', d, timeOf(p, 'daily')));
  const last = days[days.length - 1];
  const review = ev('review', last, timeOf(p, 'review'));
  out.push(review, ev('retro', last, toTime(toMin(review.start) + review.min)));
  return out.sort((a, b) => (a.day + a.start < b.day + b.start ? -1 : a.day + a.start > b.day + b.start ? 1 : 0));
}

/** Alle Scrum-Termine des Projekts (ohne abgeschlossene Sprints, außer `withClosed`), nach Zeit sortiert. */
export function scrumEvents(ws: Workspace, pid: string, o: { withClosed?: boolean; from?: string } = {}): ScrumEvent[] {
  const p = projectById(ws, pid);
  const out = sprintsOf(p)
    .filter((s) => o.withClosed || s.state !== 'closed')
    .flatMap((s) => sprintEvents(ws, pid, s))
    .filter((e) => !o.from || e.day >= o.from);
  return out.sort((a, b) => (a.day + a.start < b.day + b.start ? -1 : a.day + a.start > b.day + b.start ? 1 : 0));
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
  for (const e of scrumEvents(ws, pid)) {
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
      'X-E-SOURCES-SCRUM:1',
      'END:VEVENT',
    );
  }
  return L;
}
