/**
 * A509 (F-117, Stufe 1): Ein Case schlägt sich zu seiner Uhrzeit vor, z. B. „Bewerbung“ Mo–Fr von 9 bis 12 Uhr.
 *
 * Nur ein Vorschlag, nie ein Wechsel von selbst: In der Kopfleiste steht ein Knopf, solange die Zeit passt. Aufrufen oder „Heute nicht“
 * gilt bis zur nächsten Zeit, auf allen Desks dieses Geräts. Die Zeit (`Case.when`) reist im Abgleich mit, die Antwort nicht.
 *
 * A511 (Stufe 2, Kalender): Mit `Case.meets` schlägt er sich auch vor Terminen vor. Ein Termin ist eine offene Aufgabe mit Tag und Uhrzeit
 * aus einem Projekt, das zu dem Case gehört (`Project.scope`). Woher die Termine kommen, regelt deskCalendar.ts.
 */
import { type OffFilter } from './afterWork';
import { setsOfCase } from './caseSets';
import { restSpace } from './caseSpaces';
import { casesOf } from './cases';
import { calendarItems } from './deskCalendar';
import { isoDay } from './kanbanViews';
import type { Case, CaseWhen, Project, Workspace } from './types';

/** Beim Einschalten: werktags vormittags */
export const WHEN_DEFAULT: CaseWhen = { from: '09:00', to: '12:00', days: [1, 2, 3, 4, 5] };
/** Reihenfolge der Tage in der Anzeige, Montag zuerst (0 = Sonntag) */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const mins = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export function parseWhen(v: unknown): CaseWhen | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  if (typeof o.from !== 'string' || typeof o.to !== 'string' || !HHMM.test(o.from) || !HHMM.test(o.to) || !Array.isArray(o.days)) return undefined;
  return { from: o.from, to: o.to, days: WEEK.filter((d) => (o.days as unknown[]).includes(d)) };
}

/** Zeit setzen, ändern oder mit null wegnehmen */
export function setCaseWhen(ws: Workspace, caseId: string, when: CaseWhen | null): Workspace {
  if (!casesOf(ws).some((c) => c.id === caseId)) return ws;
  const ok = when ? parseWhen(when) : undefined;
  if (when && !ok) return ws;
  return { ...ws, scenarios: casesOf(ws).map((c) => { if (c.id !== caseId) return c; const { when: _w, ...rest } = c; return ok ? { ...rest, when: ok } : rest; }) }; // eslint-disable-line @typescript-eslint/no-unused-vars
}

/**
 * Beginn der Zeit, in der `now` liegt, sonst null. Über Mitternacht zählt der Tag, an dem sie beginnt (Fr 22–02 Uhr gilt noch am Samstag um 1).
 * Gleiche Uhrzeiten = rund um die Uhr. Gerechnet wird mit der Uhr an der Wand, auch bei der Zeitumstellung.
 */
export function startedAt(w: CaseWhen, now: Date): Date | null {
  const m = now.getHours() * 60 + now.getMinutes(); const from = mins(w.from); const to = mins(w.to);
  const back = from < to ? (m >= from && m < to ? 0 : null) : m >= from ? 0 : m < to ? 1 : null;
  if (back === null) return null;
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, Math.floor(from / 60), from % 60);
  return w.days.includes(day.getDay()) ? day : null;
}

/** Schon beantwortete Zeiten: Case → Kennung der Zeit. Eine geänderte Zeit fragt neu. */
export type CaseSeen = Record<string, string>;
const p2 = (n: number) => String(n).padStart(2, '0');
export const slotKey = (w: CaseWhen, at: Date): string => `${at.getFullYear()}-${p2(at.getMonth() + 1)}-${p2(at.getDate())}|${w.from}|${w.to}`;

/** Kennung der laufenden Zeit eines Cases, sonst null */
export function runningKey(c: Case | undefined, now: number): string | null {
  const at = c?.when ? startedAt(c.when, new Date(now)) : null;
  return at ? slotKey(c!.when!, at) : null;
}

// ---------------------------------------------------------------- A511: Termine
/** Minuten vor und nach dem Beginn eines Termins, in denen der Case vorgeschlagen wird */
export const MEET_BEFORE = 15;
export const MEET_AFTER = 30;

/** Ein Termin eines Cases; `start` = Beginn (ms), `key` = „JJJJ-MM-TTThh:mm“, nach der Zeit sortierbar */
export interface CaseMeet { caseId: string; start: number; time: string; title: string; key: string }

export function setCaseMeets(ws: Workspace, caseId: string, on: boolean): Workspace {
  const c = casesOf(ws).find((x) => x.id === caseId);
  if (!c || !!c.meets === on) return ws;
  return { ...ws, scenarios: casesOf(ws).map((x) => { if (x.id !== caseId) return x; const { meets: _m, ...rest } = x; return on ? { ...rest, meets: true as const } : rest; }) }; // eslint-disable-line @typescript-eslint/no-unused-vars
}

/** Case eines Projekts; ohne eigenen gilt der des übergeordneten Projekts */
function caseOfProject(ws: Workspace, id: string): string | null {
  const seen = new Set<string>();
  for (let p: Project | undefined = ws.projects?.find((x) => x.id === id); p && !seen.has(p.id); p = ws.projects?.find((x) => x.id === p!.parent)) {
    if (p.scope && casesOf(ws).some((c) => c.id === p!.scope)) return p.scope;
    seen.add(p.id);
  }
  return null;
}

/** Laufende Projekte eines Cases – aus ihnen kommen seine Termine */
export const projectsOfCase = (ws: Workspace, caseId: string): Project[] => (ws.projects ?? []).filter((p) => p.state !== 'stopped' && p.state !== 'done' && (caseOfProject(ws, p.id) === caseId || casesOf(ws).some((c) => c.id === caseId && c.project === p.id)));

/** Termine, die gerade anstehen, für alle Cases mit `meets` */
export function meetsNow(ws: Workspace, now: number): CaseMeet[] {
  // A538: Ein Projekt kann mehrere Cases haben, jeder mit Haken schlägt sich vor
  const on = new Map<string, string[]>(); for (const c of casesOf(ws)) if (c.meets) for (const p of projectsOfCase(ws, c.id)) on.set(p.id, [...(on.get(p.id) ?? []), c.id]);
  if (!on.size) return [];
  const from = now - MEET_AFTER * 60000; const to = now + MEET_BEFORE * 60000; const out: CaseMeet[] = [];
  for (const list of calendarItems(ws, isoDay(from), isoDay(to), { kinds: new Set(['project'] as const) }).values()) for (const x of list) {
    const ids = x.project && on.get(x.project);
    if (!ids || !x.time || x.done) continue;
    const key = `${x.day}T${x.time}`; const start = new Date(`${key}:00`).getTime();
    if (start > from && start <= to) for (const caseId of ids) out.push({ caseId, start, time: x.time, title: x.title, key });
  }
  return out;
}

const meetSlot = (id: string) => `${id}|t`;

/** Was jetzt passt: der Case und, wenn es deswegen ist, sein Termin */
export interface CaseFit { c: Case; meet?: CaseMeet }

/**
 * Zuerst der nächstliegende Termin, sonst der zuletzt begonnene Case zur Uhrzeit. Beide nur, solange sie nicht beantwortet sind, der Case
 * Portale hat und nicht im Feierabend ruht.
 */
export function suggestFit(ws: Workspace, now: number, seen: CaseSeen, off?: Pick<OffFilter, 'space'> | null): CaseFit | null {
  const ok = (c: Case) => !off?.space(restSpace(ws, c)) && setsOfCase(ws, c).length > 0;
  let near: CaseFit | null = null;
  for (const m of meetsNow(ws, now)) {
    const c = casesOf(ws).find((x) => x.id === m.caseId);
    if (!c || (seen[meetSlot(c.id)] ?? '') >= m.key || !ok(c)) continue;
    if (!near || Math.abs(m.start - now) < Math.abs(near.meet!.start - now)) near = { c, meet: m };
  }
  if (near) return near;
  let best: { c: Case; at: number } | null = null;
  for (const c of casesOf(ws)) {
    const at = c.when ? startedAt(c.when, new Date(now)) : null;
    if (!at || seen[c.id] === slotKey(c.when!, at) || !ok(c)) continue;
    if (!best || at.getTime() > best.at) best = { c, at: at.getTime() };
  }
  return best && { c: best.c };
}
export const suggestCase = (...a: Parameters<typeof suggestFit>): Case | null => suggestFit(...a)?.c ?? null;

/** Antwort auf alles, was bei diesem Case gerade ansteht: seine Uhrzeit und seine Termine */
export function answerOf(ws: Workspace, c: Case, now: number): CaseSeen {
  const key = runningKey(c, now); const meet = meetsNow(ws, now).filter((m) => m.caseId === c.id).map((m) => m.key).sort().pop();
  return { ...(key ? { [c.id]: key } : {}), ...(meet ? { [meetSlot(c.id)]: meet } : {}) };
}

/** Tage kurz: „Mo–Fr“, „Mo, Mi“, „täglich“ */
export function daysText(days: readonly number[], short: readonly string[], daily: string): string {
  const at = WEEK.map((d, i) => (days.includes(d) ? i : -1)).filter((i) => i >= 0);
  if (at.length === 7) return daily;
  const runs: number[][] = [];
  for (const i of at) { const r = runs[runs.length - 1]; if (r && r[r.length - 1] === i - 1) r.push(i); else runs.push([i]); }
  const n = (i: number) => short[WEEK[i]!]!;
  return runs.map((r) => (r.length > 2 ? `${n(r[0]!)}–${n(r[r.length - 1]!)}` : r.map(n).join(', '))).join(', ');
}

// ---------------------------------------------------------------- Antwort je Gerät
export const CASE_SEEN_KEY = 'esource.caseTime.v1';
export function readSeen(): CaseSeen {
  try {
    const v = JSON.parse(localStorage.getItem(CASE_SEEN_KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'string')) as CaseSeen) : {};
  } catch { return {}; }
}
/** Antwort merken; Einträge gelöschter Cases fallen dabei weg */
export function writeSeen(ws: Workspace, add: CaseSeen): CaseSeen {
  const next = Object.fromEntries(Object.entries({ ...readSeen(), ...add }).filter(([k]) => casesOf(ws).some((c) => k === c.id || k === meetSlot(c.id))));
  try { localStorage.setItem(CASE_SEEN_KEY, JSON.stringify(next)); } catch { /* voll oder gesperrt: gilt dann nur bis zum Neuladen */ }
  return next;
}
