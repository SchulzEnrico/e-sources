/**
 * F-90 Rest / F-107 (V187, Doc „V187 – Zeiteinträge, Stundenzettel und Aktuelle Arbeit“, Option B mit S und L, Z1–Z23):
 * - Zeiteinträge einer Karte sehen und berichtigen (Z2, Z3), jeder Eintrag mit Person (Z4; ohne Person = das eigene Profil).
 * - Stundenzettel je Person und Woche Mo–So (Z5, Z6, Z9, Z12): Zeilen = Karten, Spalten = Tage; tippen legt die Differenz an.
 * - Stechuhr nur in E-Sources, je Gerät (Z10, Z11, Z20–Z22): Kommen · Pause · Weiter · Gehen, Änderungen im Verlauf,
 *   Hinweis nach ArbZG § 4 (ab 6 h 30 min, ab 9 h 45 min Pause).
 * - Lessons Learned (Z15–Z19, Z23): Auswertung Plan gegen Ist je Vorgang, Phase und Art; große Abweichungen als Lesson
 *   übernehmen; Erfahrungswert aus abgeschlossenen Projekten für ähnliche Vorgänge (Analogie-Schätzung), mit Faktor.
 * Ist-Aufwand (`effort.actual`) bleibt immer die Summe der Einträge (wie V186).
 */
import type { ClockDay, Lesson, Note, Stamp, StampKind, TimeEntry, Workspace } from './types';
import { logOf, sumHours } from './focusTimer';
import { planHours } from './gpm';
import { entryKindOf } from './projectSearch';

const ME = 'pn-ich'; // = persons.ME_ID (kein Import, sonst Kreis über notes)
const meOf = (ws: Workspace): string => (ws.persons ?? []).find((p) => p.me)?.id ?? ME;
/** Z4: Person eines Eintrags – ohne Angabe das eigene Profil (alte Einträge aus V186). */
export const entryPerson = (ws: Workspace, e: TimeEntry): string => e.person ?? meOf(ws);

export const pad2 = (n: number) => String(n).padStart(2, '0');
export const dayOf = (now: number) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
export const timeOf = (now: number) => {
  const d = new Date(now);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isTime = (s: unknown): s is string => typeof s === 'string' && /^\d{2}:\d{2}$/.test(s) && toMin(s) < 24 * 60;
/** Minuten als „7:30 h“. */
export const hm = (min: number) => `${min < 0 ? '−' : ''}${Math.floor(Math.abs(min) / 60)}:${pad2(Math.abs(min) % 60)} h`;

// ------------------------------------------------------------------ Einträge einer Karte (Z2, Z3, Z9)

export type LogOp =
  | { k: 'add'; e: TimeEntry }
  | { k: 'edit'; i: number; e: TimeEntry }
  | { k: 'remove'; i: number }
  | { k: 'restore'; i: number; e: TimeEntry }
  | { k: 'cell'; person: string; day: string; min: number };

/** Neue Liste auf die Karte legen: Ist = Summe; leer → ohne Einträge und ohne Ist. */
export function withLog(n: Note, log: TimeEntry[]): Note {
  const out: Note = { ...n };
  const effort = { ...n.effort };
  if (log.length) {
    out.timeLog = log;
    effort.actual = sumHours(log);
  } else {
    delete out.timeLog;
    delete effort.actual;
  }
  if (Object.keys(effort).length) out.effort = effort;
  else delete out.effort;
  return out;
}

const cleanEntry = (e: TimeEntry): TimeEntry | null => {
  const min = Math.round(e.min);
  if (!Number.isFinite(min) || !min || (e.day !== '' && !isDay(e.day))) return null;
  return { day: e.day, min, src: e.src === 'timer' ? 'timer' : 'hand', ...(e.person ? { person: e.person } : {}) };
};

/** Minuten einer Karte für Person und Tag (Z6). */
export const cellMin = (ws: Workspace, n: Note, person: string, day: string) =>
  logOf(n).reduce((s, e) => (e.day === day && entryPerson(ws, e) === person ? s + e.min : s), 0);

/** Eine Änderung an den Einträgen einer Karte; gibt `ws` unverändert zurück, wenn nichts passt. */
export function applyLog(ws: Workspace, id: string, op: LogOp, now: number): Workspace {
  const notes = ws.notes ?? [];
  const i = notes.findIndex((n) => n.id === id);
  if (i < 0) return ws;
  const n = notes[i];
  const log = logOf(n).slice();
  if (op.k === 'add' || op.k === 'restore') {
    const e = cleanEntry(op.e);
    if (!e) return ws;
    if (op.k === 'restore') log.splice(Math.min(Math.max(0, op.i), log.length), 0, e);
    else log.push(e);
  } else if (op.k === 'edit') {
    if (!log[op.i]) return ws;
    const e = cleanEntry(op.e);
    if (e) log[op.i] = e;
    else log.splice(op.i, 1);
  } else if (op.k === 'remove') {
    if (!log[op.i]) return ws;
    log.splice(op.i, 1);
  } else {
    if (!isDay(op.day)) return ws;
    const diff = Math.round(op.min) - cellMin(ws, n, op.person, op.day);
    if (!diff) return ws;
    log.push({ day: op.day, min: diff, src: 'hand', ...(op.person !== meOf(ws) ? { person: op.person } : {}) });
  }
  const next = notes.slice();
  next[i] = { ...withLog(n, log), changed: now };
  return { ...ws, notes: next };
}

// ------------------------------------------------------------------ Stundenzettel (Z5, Z6, Z12)

/** Montag der Woche (JJJJ-MM-TT). */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dayOf(d.getTime());
}
export function addDays(day: string, k: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + k);
  return dayOf(d.getTime());
}
/** Kalenderwoche nach ISO 8601. */
export function isoWeek(day: string): number {
  const d = new Date(`${mondayOf(day)}T12:00:00`);
  d.setDate(d.getDate() + 3); // Donnerstag
  const jan1 = new Date(d.getFullYear(), 0, 1, 12);
  return Math.floor(Math.round((d.getTime() - jan1.getTime()) / 86_400_000) / 7) + 1;
}

export interface SheetRow {
  note: string;
  title: string;
  project?: string;
  min: number[];
  total: number;
}
export interface Sheet {
  person: string;
  days: string[];
  rows: SheetRow[];
  dayTotals: number[];
  total: number;
  /** Z12: Anwesenheit laut Stechuhr je Tag (Minuten; null = nicht gestempelt) und noch keiner Karte zugeordnet. */
  present: (number | null)[];
  open: (number | null)[];
}

export const titleOf = (n: Note) => n.title || n.text.split('\n')[0]?.replace(/^[#\s*-]+/, '').slice(0, 80) || 'Ohne Titel';

/** Stundenzettel einer Person für die Woche ab `monday`; `project` = nur dieses Projekt (Projekt-Cockpit). */
export function sheetOf(ws: Workspace, person: string, monday: string, o: { project?: string; now?: number } = {}): Sheet {
  const days = Array.from({ length: 7 }, (_, k) => addDays(monday, k));
  const rows: SheetRow[] = [];
  for (const n of ws.notes ?? []) {
    if (o.project && n.project !== o.project) continue;
    const min = days.map(() => 0);
    let hit = false;
    for (const e of logOf(n)) {
      const k = days.indexOf(e.day);
      if (k < 0 || entryPerson(ws, e) !== person) continue;
      min[k] += e.min;
      hit = true;
    }
    if (hit) rows.push({ note: n.id, title: titleOf(n), ...(n.project ? { project: n.project } : {}), min, total: min.reduce((s, v) => s + v, 0) });
  }
  rows.sort((a, b) => (a.project ?? '').localeCompare(b.project ?? '') || a.title.localeCompare(b.title, 'de'));
  const dayTotals = days.map((_, k) => rows.reduce((s, r) => s + r.min[k], 0));
  const present = days.map((d) => {
    const c = clockDay(ws, person, d);
    return c && c.stamps.length ? presence(c, o.now).work : null;
  });
  return {
    person,
    days,
    rows,
    dayTotals,
    total: dayTotals.reduce((s, v) => s + v, 0),
    present,
    open: present.map((p, k) => (p === null ? null : p - dayTotals[k])),
  };
}

/**
 * V195 (Z5, „nur dieses Projekt“): Wer hat auf Karten dieses Projekts gebucht? Das eigene Profil steht immer zuerst,
 * danach alle anderen Personen mit Einträgen in Namensreihenfolge – für das Rad „Person“ im Projekt-Stundenzettel.
 */
export function sheetPersons(ws: Workspace, project: string): string[] {
  const me = meOf(ws);
  const seen = new Set<string>();
  for (const n of ws.notes ?? []) {
    if (n.project !== project) continue;
    for (const e of logOf(n)) seen.add(entryPerson(ws, e));
  }
  seen.delete(me);
  const name = (id: string) => (ws.persons ?? []).find((p) => p.id === id)?.name ?? id;
  return [me, ...[...seen].sort((a, b) => name(a).localeCompare(name(b), 'de'))];
}

/** Z7: Stundenzettel als Tabelle (CSV mit Semikolon, wie die Tabellen-Dateien). */
export function sheetCsv(ws: Workspace, s: Sheet): string {
  const name = (ws.persons ?? []).find((p) => p.id === s.person)?.name ?? 'Ich';
  const proj = (id?: string) => (id ? (ws.projects ?? []).find((p) => p.id === id)?.name ?? '' : '');
  const q = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const h = (m: number) => (m / 60).toFixed(2).replace('.', ',');
  const lines = [
    [`Stundenzettel ${name}`, `KW ${isoWeek(s.days[0])}`].map(q).join(';'),
    ['Karte', 'Projekt', ...s.days, 'Summe (h)'].map(q).join(';'),
    ...s.rows.map((r) => [r.title, proj(r.project), ...r.min.map(h), h(r.total)].map(q).join(';')),
    ['Gebucht', '', ...s.dayTotals.map(h), h(s.total)].map(q).join(';'),
  ];
  if (s.present.some((p) => p !== null)) {
    lines.push(['Anwesend', '', ...s.present.map((p) => (p === null ? '' : h(p))), ''].map(q).join(';'));
    lines.push(['Noch keiner Karte zugeordnet', '', ...s.open.map((p) => (p === null ? '' : h(p))), ''].map(q).join(';'));
  }
  return lines.join('\n') + '\n';
}

// ------------------------------------------------------------------ Stechuhr (Z10, Z11, Z20, Z21, Z22)

export const STAMP_LABEL: Record<StampKind, string> = { in: 'Kommen', pause: 'Pause', back: 'Weiter', out: 'Gehen' };
export type ClockState = 'out' | 'in' | 'pause';

export const clockDay = (ws: Workspace, person: string, day: string): ClockDay | undefined =>
  (ws.clock ?? []).find((c) => c.person === person && c.day === day);

const sorted = (s: readonly Stamp[]) => s.slice().sort((a, b) => toMin(a.t) - toMin(b.t));

/** Zustand nach dem letzten Stempel. */
export function clockState(c: ClockDay | undefined): ClockState {
  const last = c ? sorted(c.stamps).at(-1) : undefined;
  return !last || last.k === 'out' ? 'out' : last.k === 'pause' ? 'pause' : 'in';
}
/** Was als Nächstes geht (Knöpfe der Stechuhr). */
export const nextStamps = (s: ClockState): StampKind[] => (s === 'out' ? ['in'] : s === 'in' ? ['pause', 'out'] : ['back', 'out']);

/** Arbeit und Pause eines Tages in Minuten; ein offenes Stück läuft bis `now` (nur am selben Tag). */
export function presence(c: ClockDay, now?: number): { work: number; pause: number } {
  let work = 0;
  let pause = 0;
  let from: number | null = null;
  let mode: ClockState = 'out';
  for (const s of sorted(c.stamps)) {
    const t = toMin(s.t);
    if (from !== null) {
      if (mode === 'in') work += t - from;
      else if (mode === 'pause') pause += t - from;
    }
    mode = s.k === 'out' ? 'out' : s.k === 'pause' ? 'pause' : 'in';
    from = mode === 'out' ? null : t;
  }
  if (from !== null && now !== undefined && dayOf(now) === c.day) {
    const t = toMin(timeOf(now));
    if (mode === 'in') work += Math.max(0, t - from);
    else pause += Math.max(0, t - from);
  }
  return { work, pause };
}

/** Z21: ArbZG § 4 – mehr als 6 h Arbeit brauchen 30 min Pause, mehr als 9 h 45 min. */
export function arbzgHint(c: ClockDay | undefined, now?: number): '6h' | '9h' | null {
  if (!c || clockState(c) !== 'in') return null;
  const { work, pause } = presence(c, now);
  if (work > 9 * 60 && pause < 45) return '9h';
  if (work > 6 * 60 && pause < 30) return '6h';
  return null;
}
export const ARBZG_TEXT = {
  '6h': 'Mehr als 6 Stunden gearbeitet – nach dem Arbeitszeitgesetz (§ 4) stehen dir mindestens 30 Minuten Pause zu.',
  '9h': 'Mehr als 9 Stunden gearbeitet – nach dem Arbeitszeitgesetz (§ 4) stehen dir mindestens 45 Minuten Pause zu.',
} as const;

export type ClockOp =
  | { k: 'stamp'; person: string; kind: StampKind; at?: string; day?: string }
  | { k: 'edit'; person: string; day: string; i: number; t: string }
  | { k: 'remove'; person: string; day: string; i: number };

/** Änderungen an der Stechuhr; Stempel am selben Tag (Z11), jede spätere Änderung im Verlauf (Z20). */
export function applyClock(ws: Workspace, op: ClockOp, now: number): Workspace {
  const day = op.k === 'stamp' ? op.day ?? dayOf(now) : op.day;
  if (!isDay(day)) return ws;
  const list = (ws.clock ?? []).slice();
  let j = list.findIndex((c) => c.person === op.person && c.day === day);
  const cur: ClockDay = j >= 0 ? { ...list[j], stamps: sorted(list[j].stamps) } : { person: op.person, day, stamps: [] };
  const edits = (cur.edits ?? []).slice();
  if (op.k === 'stamp') {
    const t = op.at ?? timeOf(now);
    if (!isTime(t) || !nextStamps(clockState(cur)).includes(op.kind)) return ws;
    const later = op.at !== undefined || day !== dayOf(now);
    cur.stamps = sorted([...cur.stamps, { k: op.kind, t, ...(later ? { edited: true as const } : {}) }]);
    if (later) edits.push({ at: now, k: op.kind, to: t });
  } else {
    const s = cur.stamps[op.i];
    if (!s) return ws;
    if (op.k === 'edit') {
      if (!isTime(op.t) || op.t === s.t) return ws;
      cur.stamps = sorted(cur.stamps.map((x, k) => (k === op.i ? { ...x, t: op.t, edited: true as const } : x)));
      edits.push({ at: now, k: s.k, from: s.t, to: op.t });
    } else {
      cur.stamps = cur.stamps.filter((_, k) => k !== op.i);
      edits.push({ at: now, k: s.k, from: s.t });
    }
  }
  const out: ClockDay = { ...cur, ...(edits.length ? { edits: edits.slice(-50) } : {}) };
  if (j >= 0) list[j] = out;
  else {
    list.push(out);
    j = list.length - 1;
  }
  return { ...ws, clock: list.slice(-800) };
}

/** Stechuhr säubern (Laden). */
export function parseClock(v: unknown): ClockDay[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: ClockDay[] = [];
  for (const r of v) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    if (typeof o.person !== 'string' || !o.person || !isDay(o.day) || !Array.isArray(o.stamps)) continue;
    const stamps: Stamp[] = [];
    for (const s of o.stamps as unknown[]) {
      const x = s as Record<string, unknown>;
      if (!x || !isTime(x.t) || !(x.k === 'in' || x.k === 'pause' || x.k === 'back' || x.k === 'out')) continue;
      stamps.push({ k: x.k, t: x.t, ...(x.edited === true ? { edited: true as const } : {}) });
    }
    const edits = Array.isArray(o.edits)
      ? (o.edits as unknown[]).flatMap((e) => {
          const x = e as Record<string, unknown>;
          if (!x || typeof x.at !== 'number' || !(x.k === 'in' || x.k === 'pause' || x.k === 'back' || x.k === 'out')) return [];
          return [{ at: x.at, k: x.k as StampKind, ...(isTime(x.from) ? { from: x.from } : {}), ...(isTime(x.to) ? { to: x.to } : {}) }];
        })
      : [];
    out.push({ person: o.person, day: o.day, stamps: sorted(stamps), ...(edits.length ? { edits: edits.slice(-50) } : {}) });
  }
  return out.length ? out.slice(-800) : undefined;
}

// ------------------------------------------------------------------ Lessons Learned: Plan gegen Ist (Z15–Z17)

export interface DevLimit {
  pct: number;
  h: number;
}
/** Z16: ab ±20 % und mindestens 2 h. */
export const DEV_DEFAULT: DevLimit = { pct: 20, h: 2 };
export const devLimitOf = (ws: Workspace): DevLimit => ({ ...DEV_DEFAULT, ...ws.devLimit });

export interface DevRow {
  note: string;
  title: string;
  phase?: string;
  kind: string;
  plan: number;
  actual: number;
  dev: number;
  pct: number | null;
  big: boolean;
}
export interface DevSum {
  name: string;
  plan: number;
  actual: number;
  dev: number;
  pct: number | null;
}
const r2 = (h: number) => Math.round(h * 100) / 100;
const pctOf = (plan: number, dev: number) => (plan > 0 ? Math.round((dev / plan) * 100) : null);

/** Auswertung eines Projekts: jeder Vorgang mit Plan oder Ist (ohne Sammelvorgänge). */
export function deviations(ws: Workspace, pid: string): { rows: DevRow[]; phases: DevSum[]; kinds: DevSum[]; total: DevSum } {
  const lim = devLimitOf(ws);
  const notes = (ws.notes ?? []).filter((n) => n.project === pid);
  const parents = new Set(notes.map((n) => n.parent).filter(Boolean));
  const p = (ws.projects ?? []).find((x) => x.id === pid);
  const phaseName = (id?: string) => (id ? p?.phases?.find((x) => x.id === id)?.name : undefined);
  const rows: DevRow[] = [];
  for (const n of notes) {
    if (parents.has(n.id) || n.milestone) continue;
    const plan = planHours(ws, n) ?? 0;
    const actual = n.effort?.actual ?? 0;
    if (!plan && !actual) continue;
    const dev = r2(actual - plan);
    const pct = pctOf(plan, dev);
    rows.push({
      note: n.id,
      title: titleOf(n),
      ...(phaseName(n.phase) ? { phase: phaseName(n.phase) } : {}),
      kind: entryKindOf(n),
      plan: r2(plan),
      actual: r2(actual),
      dev,
      pct,
      big: Math.abs(dev) >= lim.h && (pct === null || Math.abs(pct) >= lim.pct),
    });
  }
  rows.sort((a, b) => Math.abs(b.dev) - Math.abs(a.dev));
  const sum = (name: string, list: DevRow[]): DevSum => {
    const plan = r2(list.reduce((s, r) => s + r.plan, 0));
    const actual = r2(list.reduce((s, r) => s + r.actual, 0));
    return { name, plan, actual, dev: r2(actual - plan), pct: pctOf(plan, actual - plan) };
  };
  const group = (key: (r: DevRow) => string) => {
    const m = new Map<string, DevRow[]>();
    for (const r of rows) m.set(key(r), [...(m.get(key(r)) ?? []), r]);
    return [...m].map(([k, l]) => sum(k, l));
  };
  return { rows, phases: group((r) => r.phase ?? 'ohne Phase'), kinds: group((r) => r.kind), total: sum('Gesamt', rows) };
}

/** Z17: Inhalt einer übernommenen Lesson. */
export function lessonOf(ws: Workspace, r: DevRow, id: string): Lesson {
  const n = (ws.notes ?? []).find((x) => x.id === r.note);
  const sign = r.dev > 0 ? 'mehr' : 'weniger';
  return {
    id,
    topic: r.title,
    kind: 'improve',
    ...(n?.phase ? { phase: n.phase } : {}),
    what: `Aufwand Plan ${fmtH(r.plan)}, Ist ${fmtH(r.actual)} – ${fmtH(Math.abs(r.dev))} ${sign}${r.pct !== null ? ` (${r.pct > 0 ? '+' : ''}${r.pct} %)` : ''}.`,
    planH: r.plan,
    actualH: r.actual,
    note: r.note,
  };
}
export const fmtH = (h: number) => `${String(Math.round(h * 100) / 100).replace('.', ',')} h`;

// ------------------------------------------------------------------ Erfahrungswert (Z18, Z19, Z23)

export interface Estimate {
  note: string;
  title: string;
  project: string;
  projectName: string;
  plan: number;
  actual: number;
  why: string;
}
const words = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .split(/[^a-zäöüß0-9]+/)
      .filter((w) => w.length >= 4),
  );

/** Ähnliche Vorgänge aus abgeschlossenen Projekten (gleiche Art und gemeinsames Wort im Namen oder gleiche Phase). */
export function estimatesFor(ws: Workspace, id: string): Estimate[] {
  const n = (ws.notes ?? []).find((x) => x.id === id);
  if (!n?.project) return [];
  const closed = new Map((ws.projects ?? []).filter((p) => p.id !== n.project && (p.close?.date || p.close?.archived)).map((p) => [p.id, p]));
  if (!closed.size) return [];
  const own = words(titleOf(n));
  const myPhase = (ws.projects ?? []).find((p) => p.id === n.project)?.phases?.find((x) => x.id === n.phase)?.name?.toLowerCase();
  const kind = entryKindOf(n);
  const out: (Estimate & { score: number })[] = [];
  for (const m of ws.notes ?? []) {
    const p = m.project ? closed.get(m.project) : undefined;
    if (!p || m.milestone || entryKindOf(m) !== kind || !(m.effort?.actual ?? 0)) continue;
    const common = [...words(titleOf(m))].filter((w) => own.has(w));
    const phase = p.phases?.find((x) => x.id === m.phase)?.name?.toLowerCase();
    const samePhase = !!myPhase && phase === myPhase;
    if (!common.length && !samePhase) continue;
    out.push({
      note: m.id,
      title: titleOf(m),
      project: p.id,
      projectName: p.name,
      plan: r2(planHours(ws, m) ?? 0),
      actual: r2(m.effort!.actual!),
      why: common.length ? `gleiches Wort „${common[0]}“` : `gleiche Phase „${phase}“`,
      score: common.length * 2 + (samePhase ? 1 : 0),
    });
  }
  return out
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'de'))
    .slice(0, 5)
    .map(({ score: _s, ...e }) => e);
}

/** Z19/Z23: Erfahrungswert übernehmen – Plan = früheres Ist × Faktor; Quelle und Faktor in den Text der Karte. */
export function adoptEstimate(ws: Workspace, id: string, est: Estimate, factor: number, now: number): Workspace {
  const f = Number.isFinite(factor) && factor > 0 ? Math.round(factor * 100) / 100 : 1;
  const plan = r2(est.actual * f);
  const line = `Erfahrungswert: ${fmtH(plan)} aus „${est.title}“ (${est.projectName}, Ist ${fmtH(est.actual)}${f !== 1 ? `, Faktor ${String(f).replace('.', ',')}` : ''}).`;
  return {
    ...ws,
    notes: (ws.notes ?? []).map((n) =>
      n.id === id ? { ...n, effort: { ...n.effort, plan }, text: n.text ? `${n.text.replace(/\s+$/, '')}\n\n${line}` : line, changed: now } : n,
    ),
  };
}
