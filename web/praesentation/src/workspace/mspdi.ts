/**
 * F-230 (V118, Option C, Bauplan 2–3): Austausch mit MS Project, iTaskX und anderen Planern über MSPDI-XML
 * (Microsoft Project XML). Ein Projekt (Inside, PD10) ↔︎ eine Datei.
 *
 * Export: Projekt, Kalender mit freien Tagen, Vorgänge mit Gliederung (WBS), Termine aus dem Gantt, Dauer, Aufwand,
 * Kosten, Fortschritt, manuelle Planung, „Anfang nicht früher als“, Stichtag, Notizen, Vorgänger mit Art und Abstand,
 * Basisplan 0, Personen (Kapazität, Stundensatz), Zuordnungen.
 * Import: dasselbe zurück in ein neues Projekt (F4); alles, was E-Sources nicht kennt, bleibt als Fremddaten am
 * Projekt, Vorgang bzw. an der Person und geht beim nächsten Export an seinem Platz zurück („ohne Verlust“).
 * Ein unveränderter Kalender wird im Original zurückgeschrieben (`calSig`).
 * Reine Funktionen; Tests in mspdi.test.ts.
 */
import { refsPlain } from './noteDoc'; // V283 (F-268): Verweise [[Titel|Kennung]] in Ausgaben als Titel
import type { ForeignBag, ForeignEl, MsOrig, Note, NoteLink, NoteRel, Person, Project, TimeEntry, WorkCalendar, Workspace } from './types';
import { ganttOf, type GanttRow } from './gantt';
import { planCost, planHours } from './gpm';
import { progressOf } from './gpmCalc';
import { createNote, notesOf } from './notes';
import { addPerson, personById } from './persons';
import { initialsOf } from './profile';
import { addProject, projectById, projectsOf } from './projects';
import { calendarFor, FREE_MAX, offBetween, withCalendar } from './calendar';
import { logOf, sumHours } from './focusTimer';
import { entryPerson } from './timeSheet';
import { child, kids, local, parseXml, val, type XNode } from './xmlLite';
import { cleanPoints, sprintsOf } from './sprints';
import { newId } from './workspace';

export const MSPDI_NS = 'http://schemas.microsoft.com/project';
const DAY_START = '08:00:00';
const DAY_END = '17:00:00';
/** Art der Anordnungsbeziehung: E-Sources (DIN 69900) → MSPDI (0 EE/FF, 1 EA/FS, 2 AE/SF, 3 AA/SS). */
export const REL_TO_MSPDI = { EE: 0, EA: 1, AE: 2, AA: 3 } as const;
const MSPDI_TO_REL: NoteRel[] = ['EE', 'EA', 'AE', 'AA'];

// ---------------------------------------------------------------- Reihenfolge laut Schema (MS Project 2010+)

const PROJECT_ORDER = 'SaveVersion UID GUID Name Title Subject Category Company Manager Author CreationDate Revision LastSaved ScheduleFromStart StartDate FinishDate FYStartDate CriticalSlackLimit CurrencyDigits CurrencySymbol CurrencyCode CurrencySymbolPosition CalendarUID DefaultStartTime DefaultFinishTime MinutesPerDay MinutesPerWeek DaysPerMonth DefaultTaskType DefaultFixedCostAccrual DefaultStandardRate DefaultOvertimeRate DurationFormat WorkFormat EditableActualCosts HonorConstraints EarnedValueMethod InsertedProjectsLikeSummary MultipleCriticalPaths NewTasksEffortDriven NewTasksEstimated SplitsInProgressTasks SpreadActualCost SpreadPercentComplete TaskUpdatesResource FiscalYearStart WeekStartDay MoveCompletedEndsBack MoveRemainingStartsBack MoveRemainingStartsForward MoveCompletedEndsForward BaselineForEarnedValue AutoAddNewResourcesAndTasks StatusDate CurrentDate MicrosoftProjectServerURL Autolink NewTaskStartDate NewTasksAreManual DefaultTaskEVMethod ProjectExternallyEdited ExtendedCreationDate ActualsInSync RemoveFileProperties AdminProject UpdateManuallyScheduledTasksWhenEditingLinks KeepTaskOnNearestWorkingTimeWhenMadeAutoScheduled OutlineCodes WBSMasks ExtendedAttributes Calendars Tasks Resources Assignments'.split(' ');
const TASK_ORDER = 'UID GUID ID Name Active Manual Type IsNull CreateDate Contact WBS WBSLevel OutlineNumber OutlineLevel Priority Start Finish Duration ManualStart ManualFinish ManualDuration DurationFormat Work Stop Resume ResumeValid EffortDriven Recurring OverAllocated Estimated Milestone Summary DisplayAsSummary Critical IsSubproject IsSubprojectReadOnly SubprojectName ExternalTask ExternalTaskProject EarlyStart EarlyFinish LateStart LateFinish StartVariance FinishVariance WorkVariance FreeSlack TotalSlack StartSlack FinishSlack FixedCost FixedCostAccrual PercentComplete PercentWorkComplete Cost OvertimeCost OvertimeWork ActualStart ActualFinish ActualDuration ActualCost ActualOvertimeCost ActualWork ActualOvertimeWork RegularWork RemainingDuration RemainingCost RemainingWork RemainingOvertimeCost RemainingOvertimeWork ACWP CV ConstraintType CalendarUID ConstraintDate Deadline LevelAssignments LevelingCanSplit LevelingDelay LevelingDelayFormat PreLeveledStart PreLeveledFinish Hyperlink HyperlinkAddress HyperlinkSubAddress IgnoreResourceCalendar Notes HideBar Rollup BCWS BCWP PhysicalPercentComplete EarnedValueMethod PredecessorLink ActualWorkProtected ActualOvertimeWorkProtected ExtendedAttribute Baseline OutlineCode IsPublished StatusManager CommitmentStart CommitmentFinish CommitmentType TimephasedData'.split(' ');
const RESOURCE_ORDER = 'UID GUID ID Name Type IsNull Initials Phonetics NTAccount MaterialLabel Code Group WorkGroup EmailAddress Hyperlink HyperlinkAddress HyperlinkSubAddress MaxUnits PeakUnits OverAllocated AvailableFrom AvailableTo Start Finish CanLevel AccrueAt Work RegularWork OvertimeWork ActualWork RemainingWork ActualOvertimeWork RemainingOvertimeWork PercentWorkComplete StandardRate StandardRateFormat Cost OvertimeRate OvertimeRateFormat OvertimeCost CostPerUse ActualCost ActualOvertimeCost RemainingCost RemainingOvertimeCost WorkVariance CostVariance SV CV ACWP CalendarUID Notes BCWS BCWP IsGeneric IsInactive IsEnterprise BookingType ActualWorkProtected ActualOvertimeWorkProtected ActiveDirectoryGUID CreationDate ExtendedAttribute Baseline OutlineCode IsCostResource AssnOwner AssnOwnerGuid IsBudget AvailabilityPeriods Rates TimephasedData'.split(' ');
const ASSIGN_ORDER = 'UID GUID TaskUID ResourceUID PercentWorkComplete ActualCost ActualFinish ActualOvertimeCost ActualOvertimeWork ActualStart ActualWork ACWP Confirmed Cost CostRateTable RateScale CostVariance CV Delay Finish FinishVariance Hyperlink HyperlinkAddress HyperlinkSubAddress WorkVariance HasFixedRateUnits FixedMaterial LevelingDelay LevelingDelayFormat LinkedFields Milestone Notes Overallocated OvertimeCost OvertimeWork PeakUnits RegularWork RemainingCost RemainingOvertimeCost RemainingOvertimeWork RemainingWork ResponsePending Start Stop Resume StartVariance Summary SV Units UpdateNeeded VAC Work WorkContour BCWS BCWP BookingType ActualWorkProtected ActualOvertimeWorkProtected CreationDate AssnOwner AssnOwnerGuid BudgetCost BudgetWork ExtendedAttribute Baseline TimephasedData'.split(' ');

/** Elemente, die mehrfach vorkommen dürfen – mitgeführte bleiben neben den eigenen stehen. */
const MULTI = new Set(['PredecessorLink', 'ExtendedAttribute', 'Baseline', 'OutlineCode', 'TimephasedData']);

/** Was E-Sources je Ebene selbst liest und schreibt (alles andere wird beim Import mitgeführt). */
const OWN_PROJECT = new Set(['Name', 'Title', 'Company', 'StartDate', 'FinishDate', 'Calendars', 'Tasks', 'Resources', 'Assignments']);
const OWN_TASK = new Set(['UID', 'ID', 'Name', 'OutlineNumber', 'OutlineLevel', 'Summary', 'Milestone', 'Start', 'Finish', 'Duration', 'Work', 'ActualWork', 'Cost', 'FixedCost', 'ActualCost', 'PercentComplete', 'Manual', 'ManualStart', 'ManualFinish', 'ManualDuration', 'ConstraintType', 'ConstraintDate', 'Deadline', 'Notes', 'Critical']);
const OWN_RESOURCE = new Set(['UID', 'ID', 'Name', 'MaxUnits', 'StandardRate']);
const OWN_ASSIGN = new Set(['UID', 'TaskUID', 'ResourceUID', 'Units', 'Work', 'Start', 'Finish']);
/** V222 (F-230 D): Einschränkungen, die E-Sources nicht selbst abbildet (1 so spät wie möglich, 2 muss anfangen am, 3 muss enden am, 5 Anfang nicht später als, 6 Ende nicht früher als, 7 Ende nicht später als) */
const CONS_KEEP = new Set(['1', '2', '3', '5', '6', '7']);

// ---------------------------------------------------------------- Bausteine

const x = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
/** Ein Element: Name, XML; `weak` = nur, wenn die Datei es nicht schon mitbringt (Vorgaben wie MinutesPerDay). */
type El = { n: string; x: string; weak?: boolean };
const el = (n: string, v: string | number | boolean | undefined, weak = false): El[] =>
  v === undefined || v === '' ? [] : [{ n, x: `<${n}>${typeof v === 'boolean' ? (v ? 1 : 0) : typeof v === 'number' ? v : x(v)}</${n}>`, ...(weak ? { weak } : {}) }];
const raw = (n: string, xml: string, weak = false): El => ({ n, x: xml, ...(weak ? { weak } : {}) });
/** Dauer bzw. Arbeit als ISO-8601-Zeitspanne in Stunden (MSPDI-Schreibweise „PT16H0M0S“). */
export const ptHours = (h: number): string => {
  const total = Math.max(0, Math.round(h * 60));
  return `PT${Math.floor(total / 60)}H${total % 60}M0S`;
};
/** „PT16H30M0S“ → 16,5 Stunden; Tage und Sekunden auch („P1DT2H“). */
export const hoursOf = (pt: string): number => {
  const t = pt.trim();
  const m = /^-?P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(t);
  if (!m) return 0;
  return (Number(m[1] ?? 0) * 24 + Number(m[2] ?? 0) + Number(m[3] ?? 0) / 60 + Number(m[4] ?? 0) / 3600) * (t.startsWith('-') ? -1 : 1);
};
const money = (v: number | undefined) => (v === undefined ? undefined : Math.round(v * 100) / 100);
const dayOf = (s: string): string | undefined => (/^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined);
const fold = (s: string) => s.trim().toLocaleLowerCase('de');

/** Eigene und mitgeführte Elemente zusammenlegen, in Schema-Reihenfolge. */
export function mergeEls(own: El[], foreign: ForeignEl[] | undefined, order: string[]): string {
  const ownNames = new Set(own.filter((e) => !e.weak).map((e) => e.n));
  const fNames = new Set((foreign ?? []).map((f) => f.n));
  const list: { n: string; x: string; after?: string; i: number }[] = [];
  let k = 0;
  for (const e of own) if (!e.weak || !fNames.has(e.n)) list.push({ n: e.n, x: e.x, i: k++ });
  for (const f of foreign ?? []) if (MULTI.has(f.n) || !ownNames.has(f.n)) list.push({ n: f.n, x: f.x, after: f.after, i: k++ });
  const pos = (e: { n: string; after?: string }): number => {
    const p = order.indexOf(e.n);
    if (p >= 0) return p;
    // unbekannter Name: hinter das Element, hinter dem es in der Datei stand
    const a = e.after ? order.indexOf(e.after) : -1;
    return a >= 0 ? a + 0.5 : order.length;
  };
  return list
    .sort((a, b) => pos(a) - pos(b) || a.i - b.i)
    .map((e) => e.x)
    .join('');
}

// ---------------------------------------------------------------- V216 (F-104, Doc V215): Sprint und Story Points

/**
 * Feldkennungen (FieldID) der Vorgangsfelder in MSPDI: Vorgang = 0x0B400000 + Index. Gesucht wird „ab Text30 abwärts“
 * bzw. „ab Zahl20 abwärts“ (Doc V215 M2) – die hinteren Felder sind in der Praxis am seltensten belegt.
 */
export const TEXT_FIELDS: readonly (readonly [string, number])[] = [
  ...Array.from({ length: 20 }, (_, i) => [`Text${30 - i}`, 188744016 - i] as const), // Text30 … Text11
  ...([[10, 188743750], [9, 188743749], [8, 188743748], [7, 188743747], [6, 188743746], [5, 188743743], [4, 188743740], [3, 188743737], [2, 188743734], [1, 188743731]] as const).map(([k, id]) => [`Text${k}`, id] as const),
];
export const NUMBER_FIELDS: readonly (readonly [string, number])[] = [
  ...Array.from({ length: 15 }, (_, i) => [`Number${20 - i}`, 188743996 - i] as const), // Number20 … Number6
  ...Array.from({ length: 5 }, (_, i) => [`Number${5 - i}`, 188743771 - i] as const), // Number5 … Number1
];
/** M4: Erkennung am Feldnamen (Alias), Groß-/Kleinschreibung egal – wie beim Jira-Import */
const SPRINT_ALIAS = new Set(['sprint']);
const POINTS_ALIAS = new Set(['story points', 'story point estimate', 'story-points', 'storypoints']);
/** höchstens so viele Sprints aus einer Datei (wie Jira) */
const SPRINTS_IN = 200;

export interface ScrumField {
  id: number;
  /** interner Feldname, z. B. „Text30“ */
  field: string;
  alias: string;
  /** Definition fehlt in der Datei und wird beim Export ergänzt */
  add: boolean;
}
/** Feldname wie in der deutschen Oberfläche von MS Project („Zahl20“ statt „Number20“). */
export const fieldLabel = (f: string): string => f.replace(/^Number/, 'Zahl');

const fieldIdOf = (xml: string): string => /<(?:\w+:)?FieldID>\s*(\d+)\s*</.exec(xml)?.[1] ?? '';
const defsOf = (xml: string | undefined): { id: string; field: string; alias: string }[] => {
  if (!xml) return [];
  try {
    return kids(parseXml(xml), 'ExtendedAttribute').map((d) => ({ id: val(d, 'FieldID'), field: val(d, 'FieldName'), alias: val(d, 'Alias') }));
  } catch {
    return [];
  }
};

/**
 * M2/M3: Welche Felder Sprint und Story Points beim Export bekommen – nur, wenn das Projekt Scrum-Daten hat.
 * Gibt es in der Originaldatei schon ein Feld mit dem Namen „Sprint“ bzw. „Story Points“, wird es weiterbenutzt;
 * sonst das erste freie (belegte Felder aus der Datei bleiben unberührt). `null` = keine Scrum-Daten.
 */
export function mspdiScrumFields(ws: Workspace, pid: string): { sprint?: ScrumField; points?: ScrumField } | null {
  const p = projectById(ws, pid);
  if (!p) return null;
  const notes = notesOf(ws).filter((n) => n.project === pid);
  const hasSprints = sprintsOf(p).length > 0;
  const hasPoints = notes.some((n) => n.storyPoints !== undefined);
  if (!hasSprints && !hasPoints) return null;
  const defs = defsOf(p.foreign?.mspdi?.find((e) => e.n === 'ExtendedAttributes')?.x);
  const used = new Set(defs.map((d) => d.id));
  const scan = (els: ForeignEl[] | undefined) => els?.forEach((e) => e.n === 'ExtendedAttribute' && used.add(fieldIdOf(e.x)));
  scan(p.foreign?.summary);
  notes.forEach((n) => scan(n.foreign?.mspdi));
  const pick = (aliases: Set<string>, list: typeof TEXT_FIELDS, alias: string): ScrumField | undefined => {
    const have = defs.find((d) => aliases.has(fold(d.alias)) && d.id);
    if (have) return { id: Number(have.id), field: have.field || list.find(([, id]) => String(id) === have.id)?.[0] || alias, alias: have.alias, add: false };
    const free = list.find(([, id]) => !used.has(String(id)));
    if (!free) return undefined;
    used.add(String(free[1]));
    return { id: free[1], field: free[0], alias, add: true };
  };
  // beide Felder zusammen (wie die Spalten beim Jira-Export)
  const sprint = pick(SPRINT_ALIAS, TEXT_FIELDS, 'Sprint');
  const points = pick(POINTS_ALIAS, NUMBER_FIELDS, 'Story Points');
  return { ...(sprint ? { sprint } : {}), ...(points ? { points } : {}) };
}

// ---------------------------------------------------------------- Export

export interface MspdiOptions {
  /** Stichtag für den Gantt (JJJJ-MM-TT), sonst heute */
  today?: string;
  /** Anwendung und Version – als Kommentar am Anfang */
  generator?: string;
}

interface TaskOut {
  uid: number;
  /** Zeilennummer (MS Project „ID“) */
  nr: number;
  row: GanttRow;
  note?: Note;
  level: number;
  outline: string;
}

/** Kennung eines Kalenders, wie E-Sources ihn versteht – gleich wie beim Import = unverändert. */
export const calSigOf = (c: WorkCalendar | undefined): string => JSON.stringify({ region: c?.region ?? null, free: (c?.free ?? []).map((f) => f.day) });

/** Projekt `pid` als MSPDI-XML; '' wenn es das Projekt nicht gibt. */
export function exportMspdi(ws: Workspace, pid: string, o: MspdiOptions = {}): string {
  return exportMspdiStamped(ws, pid, o).xml;
}

/** V222 (F-230 D): vergebene UIDs je Vorgang, Person und Zuordnung – `markExported` merkt sie am Arbeitsstand. */
export interface MspdiStamps {
  tasks: Map<string, number>;
  persons: Map<string, number>;
  /** Schlüssel `<Notiz-Id>\u0000<Person-Id>` */
  asg: Map<string, number>;
}

/** V222 (F-230 D): Export samt vergebener UIDs. */
export function exportMspdiStamped(ws: Workspace, pid: string, o: MspdiOptions = {}): { xml: string; stamps: MspdiStamps } {
  const stamps: MspdiStamps = { tasks: new Map(), persons: new Map(), asg: new Map() };
  if (!projectById(ws, pid)) return { xml: '', stamps };
  const xml = withCalendar(calendarFor(ws, pid), () => exportCalc(ws, pid, o, stamps));
  return { xml, stamps };
}

/** V222 (F-230 D): feste GUID aus einer E-Sources-Id (FNV-1a, 128 Bit) – gleiche Id, gleiche GUID. */
export function guidOf(id: string): string {
  const h = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b];
  for (let i = 0; i < id.length; i++) for (let k = 0; k < 4; k++) h[k] = Math.imul(h[k] ^ (id.charCodeAt(i) + k * 131), 0x01000193 + k * 2) >>> 0;
  const hex = h.map((v) => v.toString(16).padStart(8, '0')).join('').toUpperCase();
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function exportCalc(ws: Workspace, pid: string, o: MspdiOptions, stamps: MspdiStamps): string {
  const p = projectById(ws, pid)!;
  const g = ganttOf(ws, pid, o.today);
  const notes = new Map(notesOf(ws).map((n) => [n.id, n]));
  const pf = p.foreign;
  const fVal = (name: string) => {
    const f = pf?.mspdi?.find((e) => e.n === name);
    return f ? /^<[^>]+>([\s\S]*)<\/[^>]+>$/.exec(f.x)?.[1]?.trim() : undefined;
  };
  // Stunden je Arbeitstag wie in der Datei (Vorgabe 8)
  const mpd = Number(fVal('MinutesPerDay')) || 480;
  const hpd = mpd / 60;
  // Kalender: seit dem Import unverändert → Original zurück; sonst Standardkalender mit unseren freien Tagen
  const origCal = pf?.calSig !== undefined && pf.calSig === calSigOf(calendarFor(ws, pid)) ? pf.mspdi?.find((e) => e.n === 'Calendars') : undefined;
  const calUid = Number(fVal('CalendarUID')) || 1;
  /** ohne Originalkalender verweisen fremde CalendarUIDs ins Leere – dann weglassen */
  const fx = (els: ForeignEl[] | undefined) => (origCal ? els : els?.filter((e) => e.n !== 'CalendarUID'));
  const pfx = origCal ? pf?.mspdi : pf?.mspdi?.filter((e) => e.n !== 'Calendars');

  // V216 (F-104, Doc V215 B): Sprint und Story Points als benutzerdefinierte Felder
  const sf = mspdiScrumFields(ws, pid);
  const sprintName = new Map(sprintsOf(p).map((s) => [s.id, s.name]));
  const ownIds = new Set([sf?.sprint?.id, sf?.points?.id].filter((v): v is number => v !== undefined).map(String));
  const scrumEls = (n: Note | undefined): El[] => {
    if (!n || !sf) return [];
    const out: El[] = [];
    const name = n.sprint ? sprintName.get(n.sprint) : undefined;
    if (sf.sprint && name) out.push(raw('ExtendedAttribute', `<ExtendedAttribute><FieldID>${sf.sprint.id}</FieldID><Value>${x(name)}</Value></ExtendedAttribute>`));
    if (sf.points && n.storyPoints !== undefined) out.push(raw('ExtendedAttribute', `<ExtendedAttribute><FieldID>${sf.points.id}</FieldID><Value>${n.storyPoints}</Value></ExtendedAttribute>`));
    return out;
  };
  /** Werte unserer Felder schreibt E-Sources selbst – mitgeführte gleiche Felder nicht doppelt */
  const fxT = (els: ForeignEl[] | undefined) => fx(els)?.filter((e) => !(e.n === 'ExtendedAttribute' && ownIds.has(fieldIdOf(e.x))));
  const newDefs = [sf?.sprint, sf?.points]
    .filter((f): f is ScrumField => !!f?.add)
    .map((f) => `<ExtendedAttribute><FieldID>${f.id}</FieldID><FieldName>${f.field}</FieldName><Alias>${x(f.alias)}</Alias></ExtendedAttribute>`)
    .join('');
  const oldDefs = pf?.mspdi?.find((e) => e.n === 'ExtendedAttributes')?.x;
  const defsEl: El[] = !newDefs
    ? []
    : [
        raw(
          'ExtendedAttributes',
          !oldDefs
            ? `<ExtendedAttributes>${newDefs}</ExtendedAttributes>`
            : /<\/(?:\w+:)?ExtendedAttributes>\s*$/.test(oldDefs)
              ? oldDefs.replace(/(<\/(?:\w+:)?ExtendedAttributes>)\s*$/, `${newDefs}$1`)
              : oldDefs.replace(/\/>\s*$/, `>${newDefs}</ExtendedAttributes>`),
        ),
      ];

  const tasks: TaskOut[] = [];
  const counters: number[] = [];
  // V222 (F-230 D): UID bleibt über Export und Import gleich; neue Vorgänge bekommen die nächste freie
  const usedT = new Set<number>();
  const keepUid = g.rows.map((row) => {
    const u = row.node.kind === 'task' ? notes.get(row.id)?.foreign?.ms?.uid : undefined;
    return u && u > 0 && !usedT.has(u) ? (usedT.add(u), u) : 0;
  });
  let nextT = Math.max(0, ...usedT) + 1;
  g.rows.forEach((row, i) => {
    const level = row.node.depth + 1;
    counters.length = level;
    counters[level - 1] = (counters[level - 1] ?? 0) + 1;
    for (let k = 0; k < level - 1; k++) counters[k] = counters[k] ?? 1;
    tasks.push({ uid: keepUid[i] || nextT++, nr: i + 1, row, note: row.node.kind === 'task' ? notes.get(row.id) : undefined, level, outline: counters.join('.') });
  });
  const uidOf = new Map(tasks.map((t) => [t.row.id, t.uid]));
  for (const t of tasks) if (t.note) stamps.tasks.set(t.note.id, t.uid);

  const resIds: string[] = [];
  const addRes = (id: string | undefined) => id && personById(ws, id) && !resIds.includes(id) && resIds.push(id);
  for (const t of tasks) {
    if (!t.note) continue;
    if (t.note.use?.length) t.note.use.forEach((u) => addRes(u.person));
    else addRes(t.note.assignee);
  }
  const usedR = new Set<number>();
  const keepR = resIds.map((id) => {
    const u = personById(ws, id)?.foreign?.ms?.uid;
    return u && u > 0 && !usedR.has(u) ? (usedR.add(u), u) : 0;
  });
  let nextR = Math.max(0, ...usedR) + 1;
  const resUid = new Map(resIds.map((id, i) => [id, keepR[i] || nextR++]));
  for (const [id, u] of resUid) stamps.persons.set(id, u);

  const start = p.start ?? g.start;
  const finish = g.end || p.end || start;
  const anchor = g.anchor || start || '';

  // Tasks – UID 0 ist die Projektsammelzeile
  const taskXml: string[] = [];
  const sum: El[] = [
    ...el('UID', 0),
    ...el('ID', 0),
    ...el('Name', p.name),
    ...el('Type', 1, true),
    ...el('IsNull', false, true),
    ...el('OutlineNumber', '0'),
    ...el('OutlineLevel', 0),
    ...el('Summary', true),
    ...(start ? el('Start', `${start}T${DAY_START}`) : []),
    ...(finish ? el('Finish', `${finish}T${DAY_END}`) : []),
    ...(p.brief?.goal ? el('Notes', p.brief.goal) : []),
  ];
  if (p.baseline && (p.baseline.start || p.baseline.end)) {
    sum.push(raw('Baseline', `<Baseline><Number>0</Number>${p.baseline.start ? `<Start>${p.baseline.start}T${DAY_START}</Start>` : ''}${p.baseline.end ? `<Finish>${p.baseline.end}T${DAY_END}</Finish>` : ''}${p.baseline.budget !== undefined ? `<Cost>${money(p.baseline.budget)}</Cost>` : ''}</Baseline>`));
  }
  taskXml.push(`<Task>${mergeEls(sum, fx(pf?.summary), TASK_ORDER)}</Task>`);
  for (const t of tasks) taskXml.push(`<Task>${mergeEls([...taskEls(ws, p, t, uidOf, anchor, hpd), ...scrumEls(t.note)], fxT(t.note?.foreign?.mspdi), TASK_ORDER)}</Task>`);

  // Resources
  const resXml = resIds.map((id) => {
    const r = personById(ws, id)!;
    const units = r.capacity ? Math.round((r.capacity / (hpd * 5)) * 100) / 100 : 1;
    const own: El[] = [
      ...el('UID', resUid.get(id)!),
      ...el('ID', resIds.indexOf(id) + 1),
      ...el('Name', r.name),
      ...el('Type', 1, true),
      ...el('IsNull', false, true),
      ...el('Initials', initialsOf(r.name), true),
      ...el('MaxUnits', units),
      ...(r.rate ? [...el('StandardRate', r.rate), ...el('StandardRateFormat', 2, true)] : []),
      ...el('CalendarUID', calUid, true),
    ];
    return `<Resource>${mergeEls(own, fx(r.foreign?.mspdi), RESOURCE_ORDER)}</Resource>`;
  });

  // Assignments
  const asgXml: string[] = [];
  const usedA = new Set<number>();
  for (const t of tasks) for (const u of Object.values(t.note?.foreign?.ms?.asg ?? {})) if (u > 0) usedA.add(u);
  let aUid = Math.max(0, ...usedA) + 1;
  const takenA = new Set<number>();
  for (const t of tasks) {
    const n = t.note;
    if (!n || t.row.node.summary) continue;
    const days = Math.max(1, t.row.days);
    const list: { person: string; hours?: number }[] = n.use?.length ? n.use : n.assignee ? [{ person: n.assignee, hours: planHours(ws, n) }] : [];
    // V187 (Z8): Einträge je Person; fremde Personen landen bei der ersten Zuordnung
    const log = logOf(n);
    const mine = (pid: string, first: boolean) => log.filter((e) => entryPerson(ws, e) === pid || (first && !list.some((x) => x.person === entryPerson(ws, e))));
    for (const [ui, u] of list.entries()) {
      const r = resUid.get(u.person);
      if (!r) continue;
      const h = u.hours ?? 0;
      const units = h > 0 && !n.milestone ? Math.round((h / (days * hpd)) * 100) / 100 : 1;
      const want = n.foreign?.ms?.asg?.[u.person];
      const uid = want && !takenA.has(want) ? want : aUid++;
      takenA.add(uid);
      stamps.asg.set(`${n.id}\u0000${u.person}`, uid);
      const ents = mine(u.person, ui === 0);
      const perDay = new Map<string, number>();
      for (const e of ents) if (e.day) perDay.set(e.day, (perDay.get(e.day) ?? 0) + e.min);
      const own: El[] = [
        ...el('UID', uid),
        ...el('TaskUID', t.uid),
        ...el('ResourceUID', r),
        ...(perDay.size ? el('ActualStart', `${[...perDay.keys()].sort()[0]}T${DAY_START}`, true) : []),
        ...(ents.length ? el('ActualWork', ptHours(sumHours(ents))) : []),
        ...el('Units', units),
        ...(h ? el('Work', ptHours(h)) : []),
        ...el('Start', `${t.row.start}T${DAY_START}`),
        ...el('Finish', `${t.row.end}T${DAY_END}`),
        // Z8: Tageswerte der Ist-Arbeit (TimephasedData Typ 2 = AssignmentActualWork)
        ...[...perDay].sort(([a], [b]) => a.localeCompare(b)).filter(([, m]) => m > 0).map(([d, m]) =>
          raw('TimephasedData', `<TimephasedData><Type>2</Type><UID>${uid}</UID><Start>${d}T${DAY_START}</Start><Finish>${d}T${DAY_END}</Finish><Unit>2</Unit><Value>${ptHours(m / 60)}</Value></TimephasedData>`),
        ),
      ];
      asgXml.push(`<Assignment>${mergeEls(own, n.foreign?.assign?.[u.person], ASSIGN_ORDER)}</Assignment>`);
    }
  }

  const projEls: El[] = [
    ...el('SaveVersion', 14, true),
    ...el('Name', `${p.name}.xml`, true),
    ...el('Title', p.name),
    ...(p.charter?.client ? el('Company', p.charter.client) : []),
    ...el('ScheduleFromStart', true, true),
    ...(start ? el('StartDate', `${start}T${DAY_START}`) : []),
    ...(finish ? el('FinishDate', `${finish}T${DAY_END}`) : []),
    ...el('CurrencyDigits', 2, true),
    ...el('CurrencySymbol', '€', true),
    ...el('CurrencyCode', 'EUR', true),
    ...el('CalendarUID', calUid, true),
    ...el('DefaultStartTime', DAY_START, true),
    ...el('DefaultFinishTime', DAY_END, true),
    ...el('MinutesPerDay', mpd, true),
    ...el('MinutesPerWeek', mpd * 5, true),
    ...el('DaysPerMonth', 20, true),
    ...el('DurationFormat', 7, true),
    ...el('WorkFormat', 2, true),
    ...el('NewTasksAreManual', false, true),
    ...defsEl,
    raw('Calendars', origCal ? origCal.x : calendarXml(calUid, start, finish)),
    raw('Tasks', `<Tasks>${taskXml.join('')}</Tasks>`),
    raw('Resources', `<Resources>${resXml.join('')}</Resources>`),
    raw('Assignments', `<Assignments>${asgXml.join('')}</Assignments>`),
  ];
  const head = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ...(o.generator ? [`<!-- ${x(o.generator)} -->`] : [])];
  return `${head.join('\n')}\n<Project xmlns="${MSPDI_NS}">${mergeEls(projEls, defsEl.length ? pfx?.filter((e) => e.n !== 'ExtendedAttributes') : pfx, PROJECT_ORDER)}</Project>\n`;
}

function taskEls(ws: Workspace, p: Project, t: TaskOut, uidOf: Map<string, number>, anchor: string, hpd: number): El[] {
  const { row, note: n } = t;
  const isMs = !!row.node.milestone;
  const out: El[] = [...el('UID', t.uid), ...el('ID', t.nr), ...el('Name', row.node.title), ...el('Type', 0, true), ...el('IsNull', false, true)];
  // V222 (F-230 D): Vorgänge aus E-Sources bekommen eine feste GUID aus ihrer Id – so findet der Abgleich sie wieder
  if (n && !n.foreign?.mspdi?.some((e) => e.n === 'GUID')) out.push(...el('GUID', guidOf(n.id)));
  const mo = n?.foreign?.ms;
  out.push(...el('WBS', row.node.code, true), ...el('OutlineNumber', t.outline), ...el('OutlineLevel', t.level));
  out.push(...el('Summary', row.node.summary || row.node.kind === 'project'), ...el('Milestone', isMs));
  if (row.planned) {
    // Meilenstein nach einem Vorgänger liegt am Ende von dessen letztem Tag (17 Uhr), sonst am Morgen
    const msAt = isMs && row.preds.length ? `${row.end}T${DAY_END}` : `${row.start}T${DAY_START}`;
    out.push(...el('Start', isMs ? msAt : `${row.start}T${DAY_START}`), ...el('Finish', isMs ? msAt : `${row.end}T${DAY_END}`));
    // V222: Dauer unter einem Tag u. Ä. im Original, solange die Tage in E-Sources gleich sind
    const durRaw = !isMs && mo?.dur && mo.dur[0] === row.days ? mo.dur[1] : undefined;
    out.push(...el('Duration', durRaw ?? ptHours(isMs ? 0 : row.days * hpd)), ...el('DurationFormat', 7, true));
  }
  if (n) {
    const h = planHours(ws, n);
    if (h !== undefined) out.push(...el('Work', ptHours(h)));
    if (n.effort?.actual !== undefined) out.push(...el('ActualWork', ptHours(n.effort.actual)));
    const firstDay = logOf(n).map((e) => e.day).filter(Boolean).sort()[0];
    if (firstDay && !row.node.summary) out.push(...el('ActualStart', `${firstDay}T${DAY_START}`, true));
    const c = planCost(ws, n);
    if (c !== undefined) out.push(...el('Cost', money(c)));
    if (n.cost?.plan !== undefined && !n.use?.length) out.push(...el('FixedCost', money(n.cost.plan)));
    if (n.cost?.actual !== undefined) out.push(...el('ActualCost', money(n.cost.actual)));
    if (!row.node.summary) out.push(...el('PercentComplete', progressOf(ws, n)));
    const cons = mo?.cons;
    if (row.manual) out.push(...el('Manual', true), ...el('ManualStart', `${row.start}T${DAY_START}`), ...el('ManualFinish', `${row.end}T${DAY_END}`), ...el('ManualDuration', mo?.dur && mo.dur[0] === row.days ? mo.dur[1] : ptHours(row.days * hpd)));
    // V222: „Muss anfangen am“ zurück, solange das Datum gleich ist; andere unbekannte Einschränkungen, solange kein „nicht vor“ gesetzt ist
    else if (cons && cons[0] === '2' && n.notBefore && cons[1].slice(0, 10) === n.notBefore) out.push(...el('ConstraintType', 2), ...el('ConstraintDate', cons[1]));
    // „nicht vor“ = Anfang nicht früher als (MS Project: ConstraintType 4)
    else if (n.notBefore && n.notBefore > anchor) out.push(...el('ConstraintType', 4), ...el('ConstraintDate', `${n.notBefore}T${DAY_START}`));
    else if (cons && cons[0] !== '2') out.push(...el('ConstraintType', Number(cons[0])), ...el('ConstraintDate', cons[1]));
    // V121 (F-231 K5): Uhrzeit an „fällig“ reist als Uhrzeit der Deadline
    if (n.due) out.push(...el('Deadline', `${n.due}T${n.dueTime ? `${n.dueTime}:00` : DAY_END}`));
    const text = refsPlain(n.text ?? '').trim();
    if (text) out.push(...el('Notes', text));
    const link = n.sources?.find((s) => s.url);
    if (link) out.push(...el('Hyperlink', link.title), ...el('HyperlinkAddress', link.url));
  }
  out.push(...el('Critical', row.critical));
  for (const pr of row.preds) {
    const from = uidOf.get(pr.id);
    if (!from) continue;
    // V222: Abstand im Original (Stunden, Prozent, fortlaufend), solange die Tage gleich sind
    const ml = mo?.lag?.[String(from)];
    const [lag, fmt] = ml && ml[0] === (pr.lag ?? 0) ? [ml[1], ml[2]] : [String(Math.round(pr.lag * hpd * 600)), '7'];
    out.push(raw('PredecessorLink', `<PredecessorLink><PredecessorUID>${from}</PredecessorUID><Type>${REL_TO_MSPDI[pr.rel]}</Type><CrossProject>0</CrossProject><LinkLag>${lag}</LinkLag><LagFormat>${fmt}</LagFormat></PredecessorLink>`));
  }
  const b = row.node.kind === 'task' ? p.baseline?.tasks[row.id] : undefined;
  if (b && (b.start || b.end)) {
    out.push(
      raw(
        'Baseline',
        `<Baseline><Number>0</Number>${b.start ? `<Start>${b.start}T${DAY_START}</Start>` : ''}${b.end ? `<Finish>${b.end}T${DAY_END}</Finish>` : ''}${b.duration !== undefined ? `<Duration>${ptHours(b.duration * hpd)}</Duration><DurationFormat>7</DurationFormat>` : ''}${b.effort !== undefined ? `<Work>${ptHours(b.effort)}</Work>` : ''}${b.cost !== undefined ? `<Cost>${money(b.cost)}</Cost>` : ''}</Baseline>`,
      ),
    );
  }
  return out;
}

/** Standardkalender Mo–Fr 8–12, 13–17 Uhr; freie Werktage (Feiertage, eigene) als Ausnahmen im Projektzeitraum ± 1 Jahr. */
function calendarXml(uid: number, start: string | undefined, finish: string | undefined): string {
  const work = '<WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>12:00:00</ToTime></WorkingTime><WorkingTime><FromTime>13:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes>';
  const days: string[] = [];
  for (let d = 1; d <= 7; d++) {
    const working = d >= 2 && d <= 6; // 1 = Sonntag
    days.push(`<WeekDay><DayType>${d}</DayType><DayWorking>${working ? 1 : 0}</DayWorking>${working ? work : ''}</WeekDay>`);
  }
  if (start && finish) {
    const lo = `${Number(start.slice(0, 4)) - 1}${start.slice(4)}`;
    const hi = `${Number(finish.slice(0, 4)) + 1}${finish.slice(4)}`;
    for (const f of offBetween(lo, hi)) days.push(`<WeekDay><DayType>0</DayType><DayWorking>0</DayWorking><TimePeriod><FromDate>${f.day}T00:00:00</FromDate><ToDate>${f.day}T23:59:00</ToDate></TimePeriod></WeekDay>`);
  }
  return `<Calendars><Calendar><UID>${uid}</UID><Name>Standard</Name><IsBaseCalendar>1</IsBaseCalendar><BaseCalendarUID>-1</BaseCalendarUID><WeekDays>${days.join('')}</WeekDays></Calendar></Calendars>`;
}

// ---------------------------------------------------------------- Import

export interface MspdiImport {
  ok: true;
  ws: Workspace;
  project: string;
  /** Zahlen für die Meldung am Ort */
  tasks: number;
  persons: number;
  merged: string[];
  links: number;
  /** mitgeführte Elemente (Projekt, Vorgänge, Personen, Zuordnungen) */
  kept: number;
  /** Hinweise, z. B. `calTooMany:140` (mehr freie Tage, als E-Sources fasst – der Originalkalender bleibt trotzdem erhalten) */
  notes: string[];
  /** V216 (F-104): angelegte Sprints und Stories mit Story Points (Felder „Sprint“/„Story Points“) */
  sprints: number;
  stories: number;
}
export type MspdiResult = MspdiImport | { ok: false; error: 'xml' | 'notMspdi' | 'empty' | 'full'; detail?: string };

const resourcesOf = (root: XNode): XNode[] => kids(child(root, 'Resources'), 'Resource').filter((r) => val(r, 'Name') && val(r, 'IsNull') !== '1' && val(r, 'UID') !== '0');

/** Personen der Datei, die es dem Namen nach schon gibt (F5: „… gibt es schon – zusammenführen?“). */
export function mspdiNameClashes(ws: Workspace, xml: string): string[] {
  let root: XNode;
  try {
    root = parseXml(xml);
  } catch {
    return [];
  }
  const have = new Set((ws.persons ?? []).map((p) => fold(p.name)));
  return resourcesOf(root)
    .map((r) => val(r, 'Name'))
    .filter((n) => n && have.has(fold(n)));
}

/** Kinder, die E-Sources nicht selbst liest, roh mit Namen und Vorgänger-Namen. */
/** V187 (Z8): Einträge aus Tageswerten; was ActualWork des Vorgangs darüber hinaus hat, bleibt „früher erfasst“. */
function logInit(log: TimeEntry[], actH: number | undefined, effort: Note['effort']): Pick<Note, 'timeLog' | 'effort'> {
  const sum = log.reduce((s, e) => s + e.min, 0);
  const rest = actH !== undefined ? Math.round(actH * 60) - sum : 0;
  const timeLog: TimeEntry[] = rest > 0 ? [{ day: '', min: rest, src: 'hand' }, ...log] : log;
  return { timeLog, effort: { ...effort, actual: sumHours(timeLog) } };
}
const foreignOf = (node: XNode, own: Set<string>, skip?: (c: XNode) => boolean): ForeignEl[] => {
  const out: ForeignEl[] = [];
  let prev: string | undefined;
  for (const c of node.children) {
    const n = local(c.name);
    if (!own.has(n) && !(skip && skip(c))) out.push({ n, x: c.raw, ...(prev ? { after: prev } : {}) });
    prev = n;
  }
  return out;
};

/**
 * MSPDI-Datei als neues Projekt mit allem, was dazugehört (F4). `merge`: Namen von Personen, die mit vorhandenen
 * zusammengeführt werden (F5); die anderen kommen als „Name (Import)“ dazu. `name`: Dateiname für die Herkunft.
 */
export function importMspdi(ws: Workspace, xml: string, o: { merge?: string[]; name?: string; now?: number } = {}): MspdiResult {
  let root: XNode;
  try {
    root = parseXml(xml);
  } catch (e) {
    return { ok: false, error: 'xml', detail: (e as Error).message };
  }
  if (local(root.name) !== 'Project' || !child(root, 'Tasks')) return { ok: false, error: 'notMspdi' };
  const now = o.now ?? Date.now();
  const at = new Date(now).toISOString();
  const mpd = Number(val(root, 'MinutesPerDay')) || 480;
  const hpd = mpd / 60;
  const notes: string[] = [];
  let kept = 0;
  const count = (els: ForeignEl[]): ForeignEl[] => ((kept += els.length), els);

  const tasksX = kids(child(root, 'Tasks'), 'Task').filter((t) => val(t, 'IsNull') !== '1');
  const sumX = tasksX.find((t) => val(t, 'UID') === '0' || val(t, 'OutlineLevel') === '0');
  const work = tasksX.filter((t) => t !== sumX).sort((a, b) => Number(val(a, 'ID')) - Number(val(b, 'ID')));
  if (!work.length) return { ok: false, error: 'empty' };
  const workUids = new Set(work.map((t) => val(t, 'UID')));

  // Projekt: Name; Gleichnamiges bekommt „(Import)“ (F4)
  let name = val(root, 'Title') || (sumX ? val(sumX, 'Name') : '') || val(root, 'Name').replace(/\.(xml|mpp)$/i, '') || 'Import';
  const taken = new Set(projectsOf(ws).map((p) => fold(p.name)));
  if (taken.has(fold(name))) {
    let k = 1;
    let cand = `${name} (Import)`;
    while (taken.has(fold(cand))) cand = `${name} (Import ${++k})`;
    name = cand;
  }
  const start = dayOf(val(root, 'StartDate'));
  const end = dayOf(val(root, 'FinishDate'));
  const made = addProject(ws, name, { state: 'planned', ...(start ? { start } : {}), ...(end ? { end } : {}) }, now);
  if (!made) return { ok: false, error: 'full' };
  ws = made.ws;
  const pid = made.id;

  // Kalender des Projekts (Basiskalender laut CalendarUID): freie Werktage als eigener Kalender (F6)
  const calX = kids(child(root, 'Calendars'), 'Calendar');
  const baseCal = calX.find((c) => val(c, 'UID') === val(root, 'CalendarUID')) ?? calX.find((c) => val(c, 'IsBaseCalendar') === '1');
  const free = baseCal ? freeDaysOf(baseCal) : [];
  if (free.length > FREE_MAX) notes.push(`calTooMany:${free.length}`);
  const calendar: WorkCalendar = free.length ? { free: free.slice(0, FREE_MAX).map((d) => ({ day: d.day, ...(d.name ? { name: d.name } : {}) })) } : {};

  const company = val(root, 'Company');
  const pForeign: ForeignBag = {
    from: { kind: 'mspdi', at, ...(o.name ? { name: o.name.slice(0, 200) } : {}), ...(val(root, 'SaveVersion') ? { app: `MSPDI ${val(root, 'SaveVersion')}` } : {}) },
    calSig: calSigOf(calendar),
  };
  // Kalender roh mitführen (Original zurück, solange unverändert); der Rest des Projekts, den E-Sources nicht liest
  const projForeign = count(foreignOf(root, new Set([...OWN_PROJECT].filter((n) => n !== 'Calendars'))));
  if (projForeign.length) pForeign.mspdi = projForeign;
  if (sumX) {
    const sf = count(foreignOf(sumX, OWN_TASK, (c) => local(c.name) === 'Baseline' && val(c, 'Number') === '0'));
    if (sf.length) pForeign.summary = sf;
  }
  const sumBase = sumX ? kids(sumX, 'Baseline').find((b) => val(b, 'Number') === '0') : undefined;

  // V216 (F-104, Doc V215 M4): Felder „Sprint“ und „Story Points“ am Namen (Alias) erkennen
  const defs = kids(child(root, 'ExtendedAttributes'), 'ExtendedAttribute');
  const fieldFor = (aliases: Set<string>) => defs.find((d) => aliases.has(fold(val(d, 'Alias'))) && val(d, 'FieldID'));
  const sprintField = fieldFor(SPRINT_ALIAS) ? val(fieldFor(SPRINT_ALIAS)!, 'FieldID') : '';
  const pointsField = fieldFor(POINTS_ALIAS) ? val(fieldFor(POINTS_ALIAS)!, 'FieldID') : '';
  const scrumAttr = (c: XNode) => local(c.name) === 'ExtendedAttribute' && !!val(c, 'FieldID') && (val(c, 'FieldID') === sprintField || val(c, 'FieldID') === pointsField);
  const attrOf = (t: XNode, id: string) => (id ? val(kids(t, 'ExtendedAttribute').find((a) => val(a, 'FieldID') === id) ?? t, 'Value') : '').trim();
  const scrumIn: { id: string; sprint?: string; points?: number }[] = [];

  // Personen (Ressourcen): zusammenführen nach Wunsch (F5), sonst „(Import)“
  const mergeSet = new Set((o.merge ?? []).map(fold));
  const resByUid = new Map<string, string>();
  const mergedNames: string[] = [];
  let personsAdded = 0;
  for (const r of resourcesOf(root)) {
    const rName = val(r, 'Name');
    const exists = (ws.persons ?? []).find((p) => fold(p.name) === fold(rName));
    if (exists && mergeSet.has(fold(rName))) {
      resByUid.set(val(r, 'UID'), exists.id);
      mergedNames.push(exists.name);
      continue;
    }
    const units = Number(val(r, 'MaxUnits'));
    const rate = Number(val(r, 'StandardRate'));
    const extra: Partial<Person> = { ...(units > 0 ? { capacity: Math.round(units * hpd * 5 * 10) / 10 } : {}), ...(rate > 0 ? { rate } : {}) };
    const fr = count(foreignOf(r, OWN_RESOURCE));
    // V222 (F-230 D): UID der Ressource bleibt
    const rUid = Number(val(r, 'UID'));
    extra.foreign = { ...(fr.length ? { mspdi: fr } : {}), ...(rUid > 0 ? { ms: { uid: rUid } } : {}) };
    let nm = rName;
    if (exists) {
      let k = 1;
      nm = `${rName} (Import)`;
      while ((ws.persons ?? []).some((p) => fold(p.name) === fold(nm))) nm = `${rName} (Import ${++k})`;
    }
    const a = addPerson(ws, nm, 'person', extra);
    if (!a) continue;
    ws = a.ws;
    resByUid.set(val(r, 'UID'), a.id);
    personsAdded++;
  }

  // Vorgänge in Dateireihenfolge; Gliederung über OutlineLevel
  const asgAll = kids(child(root, 'Assignments'), 'Assignment');
  const idByUid = new Map<string, string>();
  const stack: string[] = [];
  const order: Record<string, string[]> = {};
  const baseline: NonNullable<Project['baseline']> = { at, tasks: {} };
  if (sumBase) {
    const bs = dayOf(val(sumBase, 'Start'));
    const be = dayOf(val(sumBase, 'Finish'));
    if (bs) baseline.start = bs;
    if (be) baseline.end = be;
    if (val(sumBase, 'Cost')) baseline.budget = Number(val(sumBase, 'Cost'));
  }
  for (const t of work) {
    const level = Math.max(1, Number(val(t, 'OutlineLevel')) || 1);
    stack.length = level - 1;
    const parent = stack[level - 2];
    const summary = val(t, 'Summary') === '1';
    const isMs = val(t, 'Milestone') === '1';
    const manual = val(t, 'Manual') === '1';
    const dur = Math.max(0, Math.round(hoursOf(val(t, 'Duration')) / hpd));
    const s = dayOf(val(t, manual && val(t, 'ManualStart') ? 'ManualStart' : 'Start'));
    const ct = Number(val(t, 'ConstraintType'));
    const cd = dayOf(val(t, 'ConstraintDate'));
    const workH = val(t, 'Work') ? hoursOf(val(t, 'Work')) : undefined;
    const actH = val(t, 'ActualWork') ? hoursOf(val(t, 'ActualWork')) : undefined;
    const fixed = Number(val(t, 'FixedCost'));
    const act = val(t, 'ActualCost') ? Number(val(t, 'ActualCost')) : undefined;
    const pc = val(t, 'PercentComplete') ? Number(val(t, 'PercentComplete')) : undefined;
    const due = dayOf(val(t, 'Deadline'));
    const dlTime = /T(\d{2}:\d{2})/.exec(val(t, 'Deadline'))?.[1];
    const dueTime = due && dlTime && `${dlTime}:00` !== DAY_END ? dlTime : undefined;
    const asg = asgAll.filter((a) => val(a, 'TaskUID') === val(t, 'UID') && resByUid.has(val(a, 'ResourceUID')));
    const use = summary ? [] : asg.map((a) => ({ person: resByUid.get(val(a, 'ResourceUID'))!, ...(val(a, 'Work') ? { hours: Math.round(hoursOf(val(a, 'Work')) * 100) / 100 } : {}) }));
    const assign: Record<string, ForeignEl[]> = {};
    // V187 (Z8): Tageswerte der Ist-Arbeit werden Einträge (von Hand, mit Person); ihre Summe ersetzt ActualWork der Zuordnung
    const timeLog: TimeEntry[] = [];
    for (const a of asg) {
      const person = resByUid.get(val(a, 'ResourceUID'))!;
      const tp = kids(a, 'TimephasedData').filter((d) => val(d, 'Type') === '2');
      for (const d of tp) {
        const day = dayOf(val(d, 'Start'));
        const min = Math.round(hoursOf(val(d, 'Value')) * 60);
        if (day && min) timeLog.push({ day, min, src: 'hand', person });
      }
      const fa = count(foreignOf(a, OWN_ASSIGN, (c) => (local(c.name) === 'TimephasedData' && val(c, 'Type') === '2') || (tp.length > 0 && local(c.name) === 'ActualWork')));
      if (fa.length) assign[person] = fa;
    }
    // Vorgängerverweise im Projekt liest E-Sources selbst – nur fremde (andere Projekte) mitführen
    const fm = count(foreignOf(t, OWN_TASK, (c) => (local(c.name) === 'Baseline' && val(c, 'Number') === '0') || (local(c.name) === 'PredecessorLink' && val(c, 'CrossProject') !== '1' && workUids.has(val(c, 'PredecessorUID'))) || scrumAttr(c)));
    // V222 (F-230 D): UID, Dauer unter einem Tag, unbekannte Einschränkungen und UIDs der Zuordnungen bleiben
    const ms: MsOrig = {};
    const tUid = Number(val(t, 'UID'));
    if (tUid > 0) ms.uid = tUid;
    if (!isMs && !summary && val(t, 'Duration') && Math.round(hoursOf(val(t, 'Duration')) * 60) !== dur * mpd) ms.dur = [dur, val(t, 'Duration')];
    if (!manual && CONS_KEEP.has(String(ct))) ms.cons = [String(ct), val(t, 'ConstraintDate')];
    const asgUid: Record<string, number> = {};
    for (const a of asg) if (Number(val(a, 'UID')) > 0) asgUid[resByUid.get(val(a, 'ResourceUID'))!] = Number(val(a, 'UID'));
    if (Object.keys(asgUid).length && !summary) ms.asg = asgUid;
    const fb: ForeignBag | undefined =
      fm.length || Object.keys(assign).length || Object.keys(ms).length
        ? { ...(fm.length ? { mspdi: fm } : {}), ...(Object.keys(assign).length ? { assign } : {}), ...(Object.keys(ms).length ? { ms } : {}) }
        : undefined;
    const effort = !summary && (workH !== undefined || actH !== undefined) ? { ...(workH !== undefined && !use.length ? { plan: Math.round(workH * 100) / 100 } : {}), ...(actH !== undefined ? { actual: Math.round(actH * 100) / 100 } : {}) } : undefined;
    const cost = !summary && (fixed > 0 || act !== undefined) ? { ...(fixed > 0 ? { plan: fixed } : {}), ...(act !== undefined ? { actual: act } : {}) } : undefined;
    const r = createNote(
      ws,
      {
        title: val(t, 'Name') || 'Vorgang',
        text: child(t, 'Notes')?.text.trim() ?? '',
        project: pid,
        ...(parent ? { parent } : {}),
        ...(isMs ? { milestone: true } : summary ? {} : { duration: dur }),
        ...(manual ? { manual: true, ...(s ? { notBefore: s } : {}) } : (ct === 4 || ct === 2) && cd ? { notBefore: cd } : {}),
        ...(due ? { due } : {}),
        ...(dueTime ? { dueTime } : {}),
        ...(effort && Object.keys(effort).length ? { effort } : {}),
        ...(timeLog.length && !summary ? logInit(timeLog, actH, effort) : {}),
        ...(cost && Object.keys(cost).length ? { cost } : {}),
        ...(use.length ? { use, assignee: use[0].person } : {}),
        ...(pc !== undefined && !summary ? { wp: { progress: Math.max(0, Math.min(100, pc)) }, ...(pc >= 100 ? { state: 'done' as const } : pc > 0 ? { state: 'doing' as const } : {}) } : {}),
        ...(fb ? { foreign: fb } : {}),
      },
      { now },
    );
    ws = r.ws;
    idByUid.set(val(t, 'UID'), r.id);
    const spName = attrOf(t, sprintField).slice(0, 60);
    const pts = pointsField && attrOf(t, pointsField) ? cleanPoints(Number(attrOf(t, pointsField).replace(',', '.'))) : undefined;
    if (spName || pts !== undefined) scrumIn.push({ id: r.id, ...(spName ? { sprint: spName } : {}), ...(pts !== undefined ? { points: pts } : {}) });
    stack[level - 1] = r.id;
    (order[parent ?? ''] ??= []).push(r.id);
    const b0 = kids(t, 'Baseline').find((b) => val(b, 'Number') === '0');
    if (b0) {
      const bs = dayOf(val(b0, 'Start'));
      const be = dayOf(val(b0, 'Finish'));
      baseline.tasks[r.id] = {
        ...(bs ? { start: bs } : {}),
        ...(be ? { end: be } : {}),
        ...(val(b0, 'Duration') ? { duration: Math.round(hoursOf(val(b0, 'Duration')) / hpd) } : {}),
        ...(val(b0, 'Work') ? { effort: Math.round(hoursOf(val(b0, 'Work')) * 100) / 100 } : {}),
        ...(val(b0, 'Cost') ? { cost: Number(val(b0, 'Cost')) } : {}),
      };
    }
  }
  // Vorgänger erst jetzt (sie können auf spätere Vorgänge zeigen)
  let links = 0;
  const after = new Map<string, NoteLink[]>();
  const lagOf = new Map<string, NonNullable<MsOrig['lag']>>();
  for (const t of work) {
    const id = idByUid.get(val(t, 'UID'));
    if (!id) continue;
    for (const l of kids(t, 'PredecessorLink')) {
      const from = idByUid.get(val(l, 'PredecessorUID'));
      if (!from || from === id || val(l, 'CrossProject') === '1') continue;
      const type = Number(val(l, 'Type') || 1);
      const lagDays = Math.round(Number(val(l, 'LinkLag') || 0) / 10 / mpd);
      // V222 (F-230 D): Abstand in Stunden u. Ä. – Original merken, solange der gerundete Abstand gleich bleibt
      const rawLag = val(l, 'LinkLag') || '0';
      const fmt = val(l, 'LagFormat') || '7';
      if (Number(rawLag) !== lagDays * mpd * 10 || (fmt !== '7' && Number(rawLag) !== 0)) {
        const m = lagOf.get(id) ?? {};
        m[val(l, 'PredecessorUID')] = [lagDays, rawLag, fmt];
        lagOf.set(id, m);
      }
      const list = after.get(id) ?? [];
      list.push({ id: from, rel: MSPDI_TO_REL[type] ?? 'EA', ...(lagDays ? { lag: lagDays } : {}) });
      after.set(id, list);
      links++;
    }
  }
  const goal = sumX ? child(sumX, 'Notes')?.text.trim() : '';
  // M5: wie Jira – Sprints nach Namen anlegen (Reihenfolge des ersten Auftretens, „geplant“), Points setzen, Projekt hybrid
  const sprintIds = new Map<string, { id: string; name: string }>();
  const scrumOf = new Map<string, Partial<Pick<Note, 'sprint' | 'storyPoints'>>>();
  for (const e of scrumIn) {
    let sid: string | undefined;
    if (e.sprint) {
      const k = fold(e.sprint);
      if (!sprintIds.has(k) && sprintIds.size < SPRINTS_IN) sprintIds.set(k, { id: newId(), name: e.sprint });
      sid = sprintIds.get(k)?.id;
    }
    scrumOf.set(e.id, { ...(sid ? { sprint: sid } : {}), ...(e.points !== undefined ? { storyPoints: e.points } : {}) });
  }
  const sprints = [...sprintIds.values()].map((v) => ({ id: v.id, name: v.name, state: 'planned' as const }));
  const scrum = scrumOf.size > 0;
  ws = {
    ...ws,
    notes: (ws.notes ?? []).map((n) => {
      const a0 = after.has(n.id) ? { ...n, after: after.get(n.id)! } : n;
      const a = lagOf.has(n.id) ? { ...a0, foreign: { ...a0.foreign, ms: { ...a0.foreign?.ms, lag: lagOf.get(n.id)! } } } : a0;
      const sc = scrumOf.get(n.id);
      return sc ? { ...a, ...sc } : a;
    }),
    projects: (ws.projects ?? []).map((p) =>
      p.id === pid
        ? {
            ...p,
            calendar,
            order,
            ...(company || scrum ? { charter: { ...p.charter, ...(company ? { client: company } : {}), ...(scrum ? { model: p.charter?.model ?? ('hybrid' as const) } : {}) } } : {}),
            ...(sprints.length ? { sprints } : {}),
            ...(Object.keys(baseline.tasks).length || baseline.start ? { baseline } : {}),
            ...(goal ? { brief: { goal } } : {}),
            foreign: pForeign,
          }
        : p,
    ),
  };
  return { ok: true, ws, project: pid, tasks: work.length, persons: personsAdded, merged: mergedNames, links, kept, notes, sprints: sprints.length, stories: [...scrumOf.values()].filter((v) => v.storyPoints !== undefined).length };
}

/** Freie Werktage eines MSPDI-Kalenders: Ausnahmen alt (WeekDay DayType 0) und neu (Exceptions), nur Mo–Fr. */
function freeDaysOf(cal: XNode): { day: string; name?: string }[] {
  const out = new Map<string, string | undefined>();
  const range = (from: string, to: string, nm?: string) => {
    const a = dayOf(from);
    const b = dayOf(to);
    if (!a || !b) return;
    const t = new Date(`${a}T12:00:00Z`);
    for (let i = 0; i < 3660; i++) {
      const d = t.toISOString().slice(0, 10);
      if (d > b) break;
      const wd = t.getUTCDay();
      if (wd !== 0 && wd !== 6) out.set(d, nm);
      t.setUTCDate(t.getUTCDate() + 1);
    }
  };
  for (const w of kids(child(cal, 'WeekDays'), 'WeekDay')) {
    if (val(w, 'DayType') !== '0' || val(w, 'DayWorking') === '1') continue;
    const tp = child(w, 'TimePeriod');
    range(val(tp, 'FromDate'), val(tp, 'ToDate'));
  }
  for (const e of kids(child(cal, 'Exceptions'), 'Exception')) {
    if (val(e, 'DayWorking') === '1') continue;
    const tp = child(e, 'TimePeriod');
    range(val(tp, 'FromDate'), val(tp, 'ToDate'), val(e, 'Name') || undefined);
  }
  return [...out.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([day, name]) => ({ day, ...(name ? { name: name.slice(0, 40) } : {}) }));
}
