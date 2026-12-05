/**
 * V141 (F-230 F7, entschieden V118 „danach CSV/Excel und iCal“): Projekt als Tabelle (CSV für Excel, Numbers,
 * Google Sheets und den CSV-Import von MS Project) und als Kalender (iCal .ics für Apple-, Google- und
 * Outlook-Kalender) – hin und zurück.
 *
 * CSV: Spalten wie MS Project „Tabelle: Eingabe“ (Nr., PSP-Code, Name, Dauer, Anfang, Ende, Vorgänger, Ressourcen …),
 * Semikolon und UTF-8 mit BOM, damit deutsches Excel die Datei direkt richtig öffnet; Datum TT.MM.JJJJ. Die letzte
 * Spalte „E-Sources-Id“ hilft beim Wiedereinlesen. Import erkennt deutsche und englische Spaltennamen (MS Project,
 * Excel), Trenner ; , oder Tab und legt – wie alle Importe (F4) – ein neues Projekt an.
 * iCal: ein Termin (ganztägig) je Vorgang, Meilensteine als Tagestermin; Import: jeder Termin wird ein Vorgang.
 * CSV und iCal tragen weniger als MSPDI – „ohne Verlust“ bleibt MSPDI bzw. Trello-JSON vorbehalten (Hinweis am Ort).
 */
import { refsPlain } from './noteDoc'; // V283 (F-268): Verweise [[Titel|Kennung]] in Ausgaben als Titel
import type { Note, NoteLink, NoteRel, Project, Workspace } from './types';
import { ganttOf, type GanttRow } from './gantt';
import { planCost, planHours } from './gpm';
import { progressOf } from './gpmCalc';
import { createNote, notesOf } from './notes';
import { addPerson, personById } from './persons';
import { addProject, projectById, projectsOf } from './projects';
import { addDays, workdaysBetween } from './schedule';
import { cleanPoints, scrumOn, sprintsOf } from './sprints';
import { scrumIcsEvents } from './scrumEvents';
import { newId } from './workspace';

const fold = (s: string) => s.trim().toLocaleLowerCase('de');
const dmy = (d: string | undefined) => (d ? d.split('-').reverse().join('.') : '');
/** TT.MM.JJJJ, TT.MM.JJ, JJJJ-MM-TT, MM/TT/JJJJ (englisch), auch mit Wochentag oder Uhrzeit davor/dahinter. */
export function parseDay(s: string): string | undefined {
  const t = s.trim();
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(t);
  if (m) return `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(t);
  if (m) return `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return undefined;
}
const num = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const c = s.replace(/[^\d,.-]/g, '');
  if (!c) return undefined;
  // 1.234,5 (deutsch) bzw. 1,234.5 (englisch)
  const n = Number(/,\d{1,2}$/.test(c) || (c.includes(',') && !c.includes('.')) ? c.replace(/\./g, '').replace(',', '.') : c.replace(/,/g, ''));
  return Number.isFinite(n) ? n : undefined;
};

// ---------- Vorgänger wie MS Project: „3EA+2 Tage; 5AA“ ----------

const REL_EN: Record<string, NoteRel> = { FS: 'EA', SS: 'AA', FF: 'EE', SF: 'AE', EA: 'EA', AA: 'AA', EE: 'EE', AE: 'AE' };
export function predText(row: GanttRow): string {
  return row.preds
    .filter((p) => p.nr > 0)
    .map((p) => `${p.nr}${p.rel === 'EA' && !p.lag ? '' : p.rel}${p.lag ? `${p.lag > 0 ? '+' : ''}${p.lag} Tage` : ''}`)
    .join(';');
}
export function parsePreds(s: string): { nr: number; rel: NoteRel; lag: number }[] {
  const out: { nr: number; rel: NoteRel; lag: number }[] = [];
  for (const part of s.split(/[;,]/)) {
    const m = /^\s*(\d+)\s*([A-Za-z]{2})?\s*(?:([+-])\s*(\d+(?:[.,]\d+)?))?/.exec(part);
    if (!m) continue;
    const rel = REL_EN[(m[2] ?? 'EA').toUpperCase()] ?? 'EA';
    const lag = m[4] ? Math.round(Number(m[4].replace(',', '.'))) * (m[3] === '-' ? -1 : 1) : 0;
    out.push({ nr: Number(m[1]), rel, lag });
  }
  return out;
}

// ---------- CSV schreiben ----------

export const CSV_HEAD = ['Nr.', 'PSP-Code', 'Name', 'Gliederungsebene', 'Dauer', 'Anfang', 'Ende', 'Vorgänger', 'Ressourcennamen', 'Arbeit (h)', 'Kosten (€)', '% abgeschlossen', 'Meilenstein', 'Sammelvorgang', 'Fällig am', 'Notizen', 'E-Sources-Id'];

const cell = (v: string | number, sep: string) => {
  const s = String(v);
  return /["\r\n]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
};
const deNum = (n: number | undefined) => (n === undefined || !Number.isFinite(n) ? '' : String(Math.round(n * 100) / 100).replace('.', ','));

function namesOf(ws: Workspace, n: Note | undefined): string {
  if (!n) return '';
  const ids = n.use?.length ? n.use.map((u) => u.person) : n.assignee ? [n.assignee] : [];
  return ids.map((id) => personById(ws, id)?.name).filter(Boolean).join(';');
}

/** Projekt als CSV (Semikolon, UTF-8 mit BOM). */
export function exportCsv(ws: Workspace, pid: string, o: { today?: string; bom?: boolean } = {}): string {
  const p = projectById(ws, pid);
  if (!p) return '';
  const g = ganttOf(ws, pid, o.today);
  const notes = new Map(notesOf(ws).map((n) => [n.id, n]));
  const sep = ';';
  const lines = [CSV_HEAD.map((h) => cell(h, sep)).join(sep)];
  for (const r of g.rows) {
    const n = r.node.kind === 'task' ? notes.get(r.id) : undefined;
    const pc = n ? progressOf(ws, n) : undefined;
    lines.push(
      [
        r.nr,
        r.node.code,
        r.node.title,
        r.node.depth + 1,
        r.planned ? `${r.node.milestone ? 0 : r.days} Tage` : '',
        r.planned ? dmy(r.start) : '',
        r.planned ? dmy(r.end) : '',
        predText(r),
        namesOf(ws, n),
        n && !r.node.summary ? deNum(planHours(ws, n)) : '',
        n && !r.node.summary ? deNum(planCost(ws, n)) : '',
        pc === undefined ? '' : `${Math.round(pc)} %`,
        r.node.milestone ? 'Ja' : 'Nein',
        r.node.summary ? 'Ja' : 'Nein',
        dmy(n?.due),
        refsPlain(n?.text ?? ''),
        r.id,
      ]
        .map((v) => cell(v, sep))
        .join(sep),
    );
  }
  return `${o.bom === false ? '' : '\uFEFF'}${lines.join('\r\n')}\r\n`;
}

// ---------- V209 (F-209): CSV für Asana und Jira ----------

/** Zeilen mit Vorfahren (Gantt-Reihenfolge ist Tiefe zuerst). */
function withAncestors(ws: Workspace, pid: string, today?: string) {
  const g = ganttOf(ws, pid, today);
  const notes = new Map(notesOf(ws).map((n) => [n.id, n]));
  const stack: GanttRow[] = [];
  return g.rows.map((r) => {
    stack.length = r.node.depth;
    const up = [...stack];
    stack[r.node.depth] = r;
    return { r, up, n: r.node.kind === 'task' ? notes.get(r.id) : undefined, sum: r.node.summary || r.node.kind === 'project' };
  });
}
const enc = (lines: (string | number)[][], bom: boolean) => `${bom ? '\uFEFF' : ''}${lines.map((l) => l.map((v) => cell(v, ',')).join(',')).join('\r\n')}\r\n`;

export const ASANA_HEAD = ['Task ID', 'Name', 'Section/Column', 'Parent task', 'Assignee', 'Start Date', 'Due Date', 'Completed At', 'Tags', 'Notes'];

/**
 * Asana-CSV (Komma, Datum JJJJ-MM-TT, Spalten wie Asanas eigener Export): oberste Sammelvorgänge werden Abschnitte,
 * tiefere Sammelvorgänge Eltern-Aufgaben („Parent task“), Meilensteine bekommen den Tag „Meilenstein“.
 * Fällig = „fällig am“, sonst geplantes Ende. Vorgänger, Aufwand und Kosten gehen nicht mit.
 */
export function exportAsanaCsv(ws: Workspace, pid: string, o: { today?: string; bom?: boolean } = {}): string {
  if (!projectById(ws, pid)) return '';
  const lines: (string | number)[][] = [ASANA_HEAD];
  for (const { r, up, n, sum } of withAncestors(ws, pid, o.today)) {
    if (sum && r.node.depth === 0) continue;
    const section = up[0] && (up[0].node.summary || up[0].node.kind === 'project') ? up[0].node.title : '';
    const parent = up.length > 1 ? up[up.length - 1].node.title : '';
    const tags = [...(n?.tags ?? []), ...(r.node.milestone ? ['Meilenstein'] : [])];
    const done = n?.state === 'done' || n?.state === 'archived';
    lines.push([
      r.nr,
      r.node.title,
      section,
      parent,
      namesOf(ws, n).split(';')[0] ?? '',
      r.planned && !r.node.milestone ? r.start : '',
      n?.due ?? (r.planned ? r.end : ''),
      done ? (r.planned ? r.end : o.today ?? new Date().toISOString().slice(0, 10)) : '',
      tags.join(','),
      refsPlain(n?.text ?? ''),
    ]);
  }
  return enc(lines, o.bom ?? false);
}

/**
 * Jira-CSV für den CSV-Import von Jira (Komma, Datum JJJJ-MM-TT – im Import als Datumsformat „yyyy-MM-dd“ angeben):
 * oberste Sammelvorgänge = Epic, Ebene 2 = Task, tiefer = Sub-task am Task darüber („Parent Id“ zeigt auf „Issue Id“).
 * Status To Do / In Progress / Done, Labels ohne Leerzeichen in gleichnamigen Spalten, Meilensteine mit Label „Meilenstein“.
 * V213 (F-104, Doc V211): hat das Projekt Sprints oder Story Points, kommen „Sprint“ (Name) und „Story Points“ dazu –
 * die Felder heißen in Jira Scrum so und lassen sich im CSV-Import direkt zuordnen.
 */
export function exportJiraCsv(ws: Workspace, pid: string, o: { today?: string; bom?: boolean } = {}): string {
  if (!projectById(ws, pid)) return '';
  const rows = withAncestors(ws, pid, o.today);
  const labelsOf = (x: (typeof rows)[number]) => [...new Set([...(x.n?.tags ?? []), ...(x.r.node.milestone ? ['Meilenstein'] : [])].map((t) => t.trim().replace(/\s+/g, '_')).filter(Boolean))];
  const most = Math.max(1, ...rows.map((x) => labelsOf(x).length));
  const p = projectById(ws, pid)!;
  const sprintName = new Map(sprintsOf(p).map((sp) => [sp.id, sp.name]));
  const scrum = sprintName.size > 0 || rows.some((x) => x.n?.storyPoints !== undefined);
  const lines: (string | number)[][] = [['Issue Id', 'Parent Id', 'Issue Type', 'Summary', 'Description', 'Assignee', 'Status', 'Start date', 'Due date', ...(scrum ? ['Sprint', 'Story Points'] : []), ...Array<string>(most).fill('Labels')]];
  for (const x of rows) {
    const { r, up, n, sum } = x;
    const d = r.node.depth;
    const type = d === 0 ? (sum ? 'Epic' : 'Task') : d === 1 ? 'Task' : 'Sub-task';
    // Sub-tasks hängen am Task der Ebene 2 (Jira kennt keine tieferen Ebenen), Tasks am Epic darüber
    const parent = d === 0 ? undefined : d === 1 ? up[0] : up[1];
    const st = n?.state === 'done' || n?.state === 'archived' ? 'Done' : n?.state === 'doing' || n?.state === 'review' ? 'In Progress' : 'To Do';
    const labels = labelsOf(x);
    lines.push([
      r.nr,
      parent ? parent.nr : '',
      type,
      r.node.title,
      refsPlain(n?.text ?? ''),
      namesOf(ws, n).split(';')[0] ?? '',
      st,
      r.planned && !r.node.milestone ? r.start : '',
      n?.due ?? (r.planned ? r.end : ''),
      ...(scrum ? [(n?.sprint && sprintName.get(n.sprint)) || '', n?.storyPoints ?? ''] : []),
      ...Array.from({ length: most }, (_, i) => labels[i] ?? ''),
    ]);
  }
  return enc(lines, o.bom ?? false);
}

// ---------- CSV lesen ----------

/** CSV in Zeilen und Zellen (Anführungszeichen, Zeilenumbrüche in Zellen); Trenner wird aus der Kopfzeile erkannt. */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, '');
  const head = t.split(/\r?\n/, 1)[0] ?? '';
  const count = (c: string) => head.split(c).length - 1;
  const sep = [';', '\t', ','].sort((a, b) => count(b) - count(a))[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') (cur += '"'), i++;
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) row.push(cur), (cur = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur || row.length) row.push(cur), rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** Spalten: deutsche und englische Namen (MS Project, Excel, Trello-CSV, eigene Ausgabe). */
const COLS: Record<string, string[]> = {
  nr: ['nr.', 'nr', 'id', 'nummer'],
  code: ['psp-code', 'psp', 'wbs', 'psp code'],
  // V208 (F-209): auch Asana (Name), Jira (Summary), Planner (Task Name/Aufgabenname), Todoist (CONTENT)
  name: ['name', 'vorgangsname', 'task name', 'titel', 'title', 'aufgabe', 'vorgang', 'card name', 'summary', 'zusammenfassung', 'aufgabenname', 'content'],
  level: ['gliederungsebene', 'outline level', 'ebene', 'level', 'indent'],
  duration: ['dauer', 'duration'],
  start: ['anfang', 'start', 'beginn', 'start date', 'startdatum'],
  end: ['ende', 'finish', 'end', 'end date', 'enddatum'],
  preds: ['vorgänger', 'predecessors'],
  res: ['ressourcennamen', 'resource names', 'ressourcen', 'zuständig', 'assigned to', 'members', 'mitglieder', 'assignee', 'zugewiesen an', 'bearbeiter', 'responsible', 'verantwortlich'],
  work: ['arbeit (h)', 'arbeit', 'work', 'aufwand'],
  cost: ['kosten (€)', 'kosten', 'cost'],
  pc: ['% abgeschlossen', '% complete', 'fortschritt', 'progress'],
  ms: ['meilenstein', 'milestone'],
  due: ['fällig am', 'stichtag', 'deadline', 'due date', 'due', 'fällig', 'fälligkeitsdatum', 'date'],
  notes: ['notizen', 'notes', 'beschreibung', 'description', 'card description'],
  id: ['e-sources-id'],
  // V208 (F-209): Abschnitt/Bucket → Sammelvorgang, Status, erledigt am, Labels → Tags, Zeilenart (Todoist)
  group: ['section/column', 'section', 'abschnitt', 'bucket name', 'bucketname', 'bucket', 'list name', 'liste', 'list'],
  status: ['status', 'zustand'],
  doneAt: ['completed at', 'completed date', 'abgeschlossen am', 'erledigt am', 'resolved'],
  tags: ['tags', 'labels', 'bezeichnungen', 'etiketten', 'schlagworte'],
  type: ['type'],
  // V209 (F-209): Hierarchie über Verweise – Jira „Issue Id“/„Parent Id“, Asana „Parent task“ (Name der Eltern-Aufgabe)
  key: ['issue id', 'issue key', 'task id', 'vorgangs-id', 'schlüssel'],
  parent: ['parent id', 'parent', 'parent task', 'übergeordnet', 'übergeordnete aufgabe'],
  // V213 (F-104): Scrum-Felder aus Jira („Story point estimate“ heißt das Feld in neueren Jira-Projekten)
  sprint: ['sprint'],
  points: ['story points', 'story point estimate', 'story-points', 'punkte'],
};
const yes = (s: string | undefined) => !!s && /^(ja|yes|true|wahr|1|x)$/i.test(s.trim());

export type TableImport = { ok: true; ws: Workspace; project: string; tasks: number; links: number; persons: number; skipped: number; /** V216: Sprints und Stories mit Points (Jira) */ sprints?: number; stories?: number };
export type TableResult = TableImport | { ok: false; error: 'empty' | 'noName' | 'full' | 'ics' };

function newProjectName(ws: Workspace, base: string): string {
  const taken = new Set(projectsOf(ws).map((p) => fold(p.name)));
  if (!taken.has(fold(base))) return base;
  let k = 1;
  let cand = `${base} (Import)`;
  while (taken.has(fold(cand))) cand = `${base} (Import ${++k})`;
  return cand;
}
const baseName = (file: string | undefined, fallback: string) => (file ?? '').replace(/(\.(asana|jira))?\.(csv|tsv|txt|ics|ical)$/i, '').trim() || fallback;

interface TaskIn {
  title: string;
  /** V222 (F-230 D): Spalte „E-Sources-Id“ der eigenen Ausgabe – Kennung für den Abgleich */
  esid?: string;
  text?: string;
  level: number;
  duration?: number;
  start?: string;
  end?: string;
  preds?: string;
  res?: string[];
  work?: number;
  cost?: number;
  pc?: number;
  milestone?: boolean;
  due?: string;
  nr?: number;
  /** V208 (F-209): Zustand aus einer Status-Spalte (Jira, Planner …), wenn kein Fortschritt in % da ist */
  state?: 'doing' | 'done';
  tags?: string[];
  /** V213: Sprint-Name und Story Points (Jira) */
  sprint?: string;
  points?: number;
}

/** Vorgänge anlegen: Gliederung, Dauer, „nicht vor“ für Vorgänge ohne Vorgänger, Personen (gleiche Namen = dieselbe Person, F5). */
function build(ws0: Workspace, name: string, tasks: TaskIn[], now: number, merge?: ReadonlySet<string>): TableResult {
  if (!tasks.length) return { ok: false, error: 'empty' };
  const before = (ws0.persons ?? []).length;
  const pr = addProject(ws0, name, {}, now);
  if (!pr) return { ok: false, error: 'full' };
  let ws = pr.ws;
  const pid = pr.id;
  const stack: string[] = [];
  const order: Record<string, string[]> = {};
  const idByNr = new Map<number, string>();
  const ids: string[] = [];
  // V148: gleiche Namen wie vorhandene Personen nur nach Rückfrage zusammenführen (`merge`, wie XML/Trello F5);
  // ohne Angabe wie bisher zusammenführen. Nicht gewählte kommen als „Name (Import)“ dazu – je Name einmal.
  const had = new Set((ws0.persons ?? []).map((p) => fold(p.name)));
  const made = new Map<string, string>();
  const personFor = (raw: string): { ws: Workspace; id: string } | null => {
    const key = fold(raw);
    if (!key) return null;
    const done = made.get(key);
    if (done) return { ws, id: done };
    let nm = raw;
    if (merge && had.has(key) && !merge.has(key)) {
      const taken = new Set((ws.persons ?? []).map((p) => fold(p.name)));
      let k = 1;
      nm = `${raw} (Import)`;
      while (taken.has(fold(nm))) nm = `${raw} (Import ${++k})`;
    }
    const a = addPerson(ws, nm, 'person');
    if (a) made.set(key, a.id);
    return a;
  };
  const starts = tasks.map((t) => t.start).filter((d): d is string => !!d).sort();
  const pStart = starts[0];
  tasks.forEach((t, i) => {
    const level = Math.max(1, Math.min(10, t.level || 1));
    stack.length = Math.min(stack.length, level - 1);
    const parent = stack[level - 2];
    const isSum = (tasks[i + 1]?.level ?? 0) > level;
    let use: { person: string; hours?: number }[] = [];
    for (const r of t.res ?? []) {
      const a = personFor(r.replace(/\[[^\]]*\]$/, '').trim());
      if (!a) continue;
      ws = a.ws;
      if (!use.some((u) => u.person === a.id)) use.push({ person: a.id });
    }
    if (isSum) use = [];
    if (use.length && t.work) use = use.map((u) => ({ ...u, hours: Math.round((t.work! / use.length) * 100) / 100 }));
    const dur = t.duration ?? (t.start && t.end ? workdaysBetween(t.start, t.end) : undefined);
    const ms = t.milestone || (dur === 0 && !isSum);
    const hasPreds = !!t.preds && parsePreds(t.preds).length > 0;
    const r = createNote(
      ws,
      {
        title: t.title.slice(0, 200) || 'Vorgang',
        text: t.text ?? '',
        project: pid,
        ...(parent ? { parent } : {}),
        ...(ms ? { milestone: true } : isSum ? {} : { duration: Math.max(1, dur ?? 1) }),
        ...(!isSum && !hasPreds && t.start && t.start !== pStart ? { notBefore: t.start } : {}),
        ...(t.due ? { due: t.due } : {}),
        ...(!isSum && t.work !== undefined && !use.length ? { effort: { plan: t.work } } : {}),
        ...(!isSum && t.cost ? { cost: { plan: t.cost } } : {}),
        ...(use.length ? { use, assignee: use[0].person } : {}),
        ...(!isSum && t.pc !== undefined ? { wp: { progress: Math.max(0, Math.min(100, t.pc)) }, ...(t.pc >= 100 ? { state: 'done' as const } : t.pc > 0 ? { state: 'doing' as const } : {}) } : {}),
        ...(!isSum && t.pc === undefined && t.state ? { state: t.state } : {}),
        ...(t.tags?.length ? { tags: t.tags } : {}),
        ...(t.esid ? { foreign: { esid: t.esid } } : {}),
      },
      { now, via: 'import' },
    );
    ws = r.ws;
    ids.push(r.id);
    idByNr.set(t.nr ?? i + 1, r.id);
    stack[level - 1] = r.id;
    (order[parent ?? ''] ??= []).push(r.id);
  });
  let links = 0;
  const after = new Map<string, NoteLink[]>();
  tasks.forEach((t, i) => {
    if (!t.preds) return;
    const list: NoteLink[] = [];
    for (const p of parsePreds(t.preds)) {
      const from = idByNr.get(p.nr);
      if (!from || from === ids[i]) continue;
      list.push({ id: from, rel: p.rel, ...(p.lag ? { lag: p.lag } : {}) });
      links++;
    }
    if (list.length) after.set(ids[i], list);
  });
  // V213 (F-104): Sprints nach Namen anlegen (Reihenfolge des ersten Auftretens, Zustand „geplant“), Points setzen;
  // dann ist das Projekt hybrid (Balkenplan und Sprints), damit die Ansicht „Backlog“ gleich zeigt, was kam
  const sprintIds = new Map<string, string>();
  const scrumOf = new Map<string, { sprint?: string; storyPoints?: number }>();
  tasks.forEach((t, i) => {
    if (!t.sprint && t.points === undefined) return;
    let sid: string | undefined;
    if (t.sprint) {
      const k = fold(t.sprint);
      if (!sprintIds.has(k) && sprintIds.size < SPRINTS_IN) sprintIds.set(k, newId());
      sid = sprintIds.get(k);
    }
    scrumOf.set(ids[i], { ...(sid ? { sprint: sid } : {}), ...(t.points !== undefined ? { storyPoints: t.points } : {}) });
  });
  const sprintNames = new Map<string, string>();
  tasks.forEach((t) => t.sprint && !sprintNames.has(fold(t.sprint)) && sprintNames.set(fold(t.sprint), t.sprint.trim().slice(0, 60)));
  const sprints = [...sprintIds].map(([k, id]) => ({ id, name: sprintNames.get(k) ?? k, state: 'planned' as const }));
  const scrum = scrumOf.size > 0;
  ws = {
    ...ws,
    notes: (ws.notes ?? []).map((n) => {
      const sc = scrumOf.get(n.id);
      const a = after.has(n.id) ? { ...n, after: after.get(n.id)! } : n;
      return sc ? { ...a, ...sc } : a;
    }),
    projects: (ws.projects ?? []).map((p): Project =>
      p.id === pid
        ? { ...p, order, ...(pStart ? { start: pStart } : {}), ...(sprints.length ? { sprints } : {}), ...(scrum ? { charter: { ...p.charter, model: p.charter?.model ?? 'hybrid' } } : {}) }
        : p,
    ),
  };
  return { ok: true, ws, project: pid, tasks: ids.length, links, persons: (ws.persons ?? []).length - before, skipped: 0, sprints: sprints.length, stories: [...scrumOf.values()].filter((v) => v.storyPoints !== undefined).length };
}

/** V213: höchstens so viele Sprints aus einer Datei */
const SPRINTS_IN = 200;
/** Jira schreibt mehrere Sprints einer Story (weitergegeben) als „Sprint 1, Sprint 2“ bzw. in gleichnamige Spalten – der letzte zählt. */
const lastSprint = (v: string) => (v.split(/[,;]/).map((x) => x.trim()).filter(Boolean).pop() ?? '').slice(0, 60);

/** CSV als neues Projekt (F4). Ohne Spalte „Name“ geht es nicht. */
/** Zeilen einer CSV-Datei als Vorgänge (ohne anzulegen). */
function csvTasks(text: string): { tasks: TaskIn[]; skipped: number } | { error: 'empty' | 'noName' } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { error: 'empty' };
  const head = rows[0].map((h) => fold(h.replace(/^\uFEFF/, '')));
  const at = (k: string) => head.findIndex((h) => COLS[k].includes(h));
  const ix = Object.fromEntries(Object.keys(COLS).map((k) => [k, at(k)])) as Record<string, number>;
  if (ix.name < 0) return { error: 'noName' };
  const get = (r: string[], k: string) => (ix[k] >= 0 ? (r[ix[k]] ?? '').trim() : '');
  // V208 (F-209): Labels stehen bei Jira in mehreren gleichnamigen Spalten – alle einsammeln
  const tagCols = head.map((h, i) => (COLS.tags.includes(h) ? i : -1)).filter((i) => i >= 0);
  const tagsOf = (r: string[]) => [...new Set(tagCols.flatMap((i) => (r[i] ?? '').split(/[;,]/)).map((x) => x.trim()).filter(Boolean))].slice(0, 20);
  // Abschnitte/Buckets werden Sammelvorgänge, wenn die Datei keine eigene Gliederung hat (Asana, Planner)
  const byGroup = ix.group >= 0 && ix.level < 0 && ix.code < 0;
  const todo = ix.type >= 0;
  // V209: Eltern-Verweise (Jira, Asana) bauen die Gliederung, wenn die Datei keine eigene hat
  const byParent = ix.parent >= 0 && ix.level < 0 && ix.code < 0 && !todo;
  let skipped = 0;
  let section = false;
  const tasks: TaskIn[] = [];
  const groups = new Map<string, TaskIn[]>();
  const loose: TaskIn[] = [];
  const items: { t: TaskIn; group: string; keys: string[]; pref: string }[] = [];
  // Jira hat „Issue key“ (ES-1) und „Issue id“ (10001) – der Eltern-Verweis kann auf beide zeigen
  const keyCols = head.map((h, i) => (COLS.key.includes(h) ? i : -1)).filter((i) => i >= 0);
  for (const r of rows.slice(1)) {
    const title = get(r, 'name');
    const kind = todo ? fold(get(r, 'type')) : 'task';
    if (!title || (todo && kind !== 'task' && kind !== 'section')) {
      skipped++;
      continue;
    }
    // Todoist: Zeile „section“ = Abschnitt; Aufgaben darunter eine Ebene tiefer
    if (todo && kind === 'section') {
      section = true;
      tasks.push({ title, level: 1 });
      continue;
    }
    const code = get(r, 'code');
    const lvl = (num(get(r, 'level')) ?? (code ? code.split('.').filter(Boolean).length - (/^[A-Za-z]/.test(code) ? 1 : 0) : 1)) + (section ? 1 : 0);
    const dur = get(r, 'duration');
    // Planner (englisch) schreibt den Stand als Text in „Progress“ – dann wie Status lesen
    const st = fold(get(r, 'status') || (num(get(r, 'pc')) === undefined ? get(r, 'pc') : ''));
    const done = !!get(r, 'doneAt') || /^(done|erledigt|abgeschlossen|completed|closed|geschlossen|resolved|gelöst|fertig)$/.test(st);
    const doing = !done && !/\b(nicht|not)\b/.test(st) && /(in progress|in bearbeitung|in arbeit|begonnen|doing|gestartet|in review|review)/.test(st);
    const tags = tagsOf(r);
    const t: TaskIn = {
      title,
      text: get(r, 'notes'),
      ...(get(r, 'id') && get(r, 'id')!.length <= 80 ? { esid: get(r, 'id') } : {}),
      level: Math.max(1, Math.round(lvl)),
      ...(dur ? { duration: Math.round((num(dur) ?? 0) * (/woch|wk|week/i.test(dur) ? 5 : /std|hr|hour|\bh\b/i.test(dur) ? 1 / 8 : 1)) } : {}),
      start: parseDay(get(r, 'start')),
      end: parseDay(get(r, 'end')),
      preds: get(r, 'preds'),
      res: get(r, 'res').split(/[;,]/).map((x) => x.trim()).filter(Boolean),
      work: num(get(r, 'work')),
      cost: num(get(r, 'cost')),
      pc: num(get(r, 'pc')),
      milestone: yes(get(r, 'ms')),
      due: parseDay(get(r, 'due')),
      ...(num(get(r, 'nr')) !== undefined ? { nr: num(get(r, 'nr')) } : {}),
      ...(done ? { state: 'done' as const } : doing ? { state: 'doing' as const } : {}),
      ...(tags.length ? { tags } : {}),
      ...(get(r, 'sprint') ? { sprint: lastSprint(get(r, 'sprint')) } : {}),
      ...(cleanPoints(num(get(r, 'points'))) !== undefined ? { points: cleanPoints(num(get(r, 'points'))) } : {}),
    };
    if (byParent) items.push({ t, group: byGroup ? get(r, 'group') : '', keys: keyCols.map((i) => fold(r[i] ?? '')).filter(Boolean), pref: get(r, 'parent') });
    else if (!byGroup) tasks.push(t);
    else {
      const g = get(r, 'group');
      if (!g) loose.push(t);
      else {
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g)!.push({ ...t, level: 2 });
      }
    }
  }
  if (byParent) {
    // Eltern zuerst über die Kennung, sonst über den Namen (nächste Zeile davor mit diesem Namen); Kreise werden Wurzeln
    const byKey = new Map(items.flatMap((x, i) => x.keys.map((k) => [k, i] as const)));
    const up = items.map((x, i) => {
      if (!x.pref) return -1;
      const k = byKey.get(fold(x.pref));
      if (k !== undefined && k !== i) return k;
      for (let j = i - 1; j >= 0; j--) if (fold(items[j].t.title) === fold(x.pref)) return j;
      const j = items.findIndex((y, m) => m !== i && fold(y.t.title) === fold(x.pref));
      return j;
    });
    for (let i = 0; i < up.length; i++) {
      const seen = new Set([i]);
      for (let k = up[i]; k >= 0; k = up[k]) {
        if (seen.has(k)) {
          up[i] = -1;
          break;
        }
        seen.add(k);
      }
    }
    const kids = new Map<number, number[]>();
    up.forEach((u, i) => u >= 0 && (kids.get(u) ?? kids.set(u, []).get(u)!).push(i));
    const tree = (i: number, lvl: number): TaskIn[] => [{ ...items[i].t, level: lvl }, ...(kids.get(i) ?? []).flatMap((c) => tree(c, lvl + 1))];
    const roots = items.map((_, i) => i).filter((i) => up[i] < 0);
    const grp = new Map<string, number[]>();
    for (const i of roots) {
      const g = items[i].group;
      if (!g) tasks.push(...tree(i, 1));
      else (grp.get(g) ?? grp.set(g, []).get(g)!).push(i);
    }
    for (const [g, list] of grp) tasks.push({ title: g, level: 1 }, ...list.flatMap((i) => tree(i, 2)));
  }
  if (byGroup && !byParent) {
    tasks.push(...loose);
    for (const [g, list] of groups) tasks.push({ title: g, level: 1 }, ...list);
  }
  return { tasks, skipped };
}

/** V148: Personen der CSV-Datei, die es dem Namen nach schon gibt (Rückfrage „zusammenführen?“ wie bei XML/Trello). */
export function csvNameClashes(ws: Workspace, text: string): string[] {
  const t = csvTasks(text);
  if ('error' in t) return [];
  const have = new Set((ws.persons ?? []).map((p) => fold(p.name)));
  const out = new Map<string, string>();
  for (const x of t.tasks) for (const r of x.res ?? []) {
    const n = r.replace(/\[[^\]]*\]$/, '').trim();
    if (n && have.has(fold(n)) && !out.has(fold(n))) out.set(fold(n), n);
  }
  return [...out.values()];
}

/** CSV/Excel als neues Projekt. `merge`: Namen, die mit vorhandenen Personen zusammengeführt werden (ohne Angabe alle). */
export function importCsv(ws: Workspace, text: string, o: { name?: string; now?: number; merge?: string[] } = {}): TableResult {
  const t = csvTasks(text);
  if ('error' in t) return { ok: false, error: t.error };
  const out = build(ws, newProjectName(ws, o.name ? baseName(o.name, 'CSV-Import') : 'CSV-Import'), t.tasks, o.now ?? Date.now(), o.merge ? new Set(o.merge.map(fold)) : undefined);
  return out.ok ? { ...out, skipped: t.skipped } : out;
}

// ---------- iCal ----------

const icsEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsUnesc = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([;,\\])/g, '$1');
const icsDay = (d: string) => d.replace(/-/g, '');
/** Zeilen höchstens 75 Zeichen (RFC 5545), Fortsetzung mit Leerzeichen. */
function fold75(line: string): string {
  const out: string[] = [];
  let s = line;
  while (s.length > 74) out.push(s.slice(0, 74)), (s = ` ${s.slice(74)}`);
  out.push(s);
  return out.join('\r\n');
}
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Projekt als Kalender: ein ganztägiger Termin je Vorgang (Sammelvorgänge nur mit `withSummary`). */
export function exportIcs(ws: Workspace, pid: string, o: { today?: string; now?: number; generator?: string; withSummary?: boolean; withScrum?: boolean } = {}): string {
  const p = projectById(ws, pid);
  if (!p) return '';
  const g = ganttOf(ws, pid, o.today);
  const notes = new Map(notesOf(ws).map((n) => [n.id, n]));
  const now = stamp(o.now ?? Date.now());
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//E-Sources//${o.generator ?? 'E-Sources'}//DE`, 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsEsc(p.name)}`];
  for (const r of g.rows) {
    if (!r.planned || (r.node.summary && !o.withSummary)) continue;
    const n = notes.get(r.id);
    const desc = [r.node.code, n?.text?.trim(), predText(r) ? `Vorgänger: ${predText(r)}` : ''].filter(Boolean).join('\n');
    L.push(
      'BEGIN:VEVENT',
      `UID:${r.id}@e-sources`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${icsDay(r.start)}`,
      `DTEND;VALUE=DATE:${icsDay(addDays(r.end, 1))}`,
      `SUMMARY:${icsEsc(`${r.node.milestone ? '◆ ' : ''}${r.node.title}`)}`,
      ...(desc ? [`DESCRIPTION:${icsEsc(desc)}`] : []),
      `CATEGORIES:${icsEsc(p.name)}`,
      ...(r.node.done ? ['STATUS:CONFIRMED', 'X-E-SOURCES-DONE:1'] : []),
      ...(r.node.milestone ? ['X-E-SOURCES-MILESTONE:1'] : []),
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  // S10 (V214): Scrum-Termine (Planning, Daily, Review, Retrospektive) bei agilem/hybridem Vorgehen
  if (scrumOn(p) && o.withScrum !== false) L.push(...scrumIcsEvents(ws, pid, now, icsEsc));
  L.push('END:VCALENDAR');
  return `${L.map(fold75).join('\r\n')}\r\n`;
}

/** Erkennt eine iCal-Datei am Inhalt. */
export const isIcs = (text: string) => /^\uFEFF?BEGIN:VCALENDAR/i.test(text.trim());

/** iCal als neues Projekt: jeder Termin (VEVENT, auch VTODO mit Datum) wird ein Vorgang, nach Beginn sortiert. */
export function importIcs(ws: Workspace, text: string, o: { name?: string; now?: number } = {}): TableResult {
  if (!isIcs(text)) return { ok: false, error: 'ics' };
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const items: { start?: string; end?: string; title: string; text: string; ms: boolean; allDay: boolean }[] = [];
  let cur: Record<string, string> | null = null;
  let calName = '';
  for (const l of lines) {
    const i = l.indexOf(':');
    if (i < 0) continue;
    const key = l.slice(0, i).split(';')[0].toUpperCase();
    const val = l.slice(i + 1);
    if (key === 'BEGIN' && /VEVENT|VTODO/i.test(val)) cur = {};
    else if (key === 'END' && /VEVENT|VTODO/i.test(val) && cur) {
      // S10 (V214): eigene Scrum-Termine sind keine Vorgänge
      if (cur['X-E-SOURCES-SCRUM'] === '1') {
        cur = null;
        continue;
      }
      const start = parseIcsDay(cur.DTSTART);
      const allDay = /^\d{8}$/.test((cur.DTSTART ?? '').trim());
      let end = parseIcsDay(cur.DTEND ?? cur.DUE);
      // ganztägig: DTEND ist der Tag danach
      if (end && allDay && start && end > start) end = addDays(end, -1);
      items.push({ start, end: end ?? start, title: icsUnesc(cur.SUMMARY ?? '').replace(/^◆\s*/, '').trim(), text: icsUnesc(cur.DESCRIPTION ?? ''), ms: cur['X-E-SOURCES-MILESTONE'] === '1' || /^◆/.test(cur.SUMMARY ?? ''), allDay });
      cur = null;
    } else if (cur) cur[key] = val;
    else if (key === 'X-WR-CALNAME') calName = icsUnesc(val).trim();
  }
  const list = items.filter((x) => x.title && x.start).sort((a, b) => (a.start! < b.start! ? -1 : a.start! > b.start! ? 1 : 0));
  if (!list.length) return { ok: false, error: 'empty' };
  const tasks: TaskIn[] = list.map((x) => ({ title: x.title, text: x.text, level: 1, start: x.start, end: x.end, milestone: x.ms, ...(x.ms ? { duration: 0 } : {}) }));
  const out = build(ws, newProjectName(ws, calName || baseName(o.name, 'Kalender-Import')), tasks, o.now ?? Date.now());
  return out.ok ? { ...out, skipped: items.length - list.length } : out;
}
function parseIcsDay(v: string | undefined): string | undefined {
  const m = /(\d{4})(\d{2})(\d{2})/.exec(v ?? '');
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
}
