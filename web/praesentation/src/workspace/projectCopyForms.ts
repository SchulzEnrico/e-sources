/**
 * F-260 Schritt 1 Rest (V246, Entscheidungs-Doc V245 „Zwei Projekte nebeneinander“, ZP2–ZP4, ZP7):
 * Herüberholen aus einem anderen Projekt jenseits der Vorgänge (die stehen in projectCopy.ts).
 *
 * - `copyRows`: Formularzeilen als Kopie (Listen wie Ziele, Stakeholder, Phasen, Dokumentation …; Risiken,
 *   Beschaffung, Arbeitspakete und Meilensteine über `copyTasks`). Eigene Felder und ihre Werte gehen mit –
 *   fehlt das Formular im Ziel, kommen seine eigenen Felder aus der Quelle dazu (ZP3). Herkunft in `Project.copied`.
 * - `copyForm`: ganzes Formular bzw. Kapiteltext – ersetzen oder anhängen.
 * - `appendBrief`: Steckbrief-Felder anhängen (leere Felder füllen, lange Texte anhängen, sonst behalten).
 * - `copyDecision`: Entscheidung ohne Bewertungen in ein anderes Projekt.
 * - `moveTasks`: Verschieben (nur nach Nachfrage in der Oberfläche) – Zustand bleibt, Vorgänger nach außen fallen weg.
 * - `projectFrom`: „Neues Projekt aus „Quelle“ …“ – Aufbau ohne Ist-Stand.
 * - `compareRows`: Vergleich eines Formulars in zwei Projekten (ZP7).
 * Zurückgesetzt wird nach ZP4: Status, Freigabe, Ist-Werte, Termine einer Durchführung.
 */
import type { CopiedFrom, Decision, FormDef, FormSource, Note, Project, ProjectForms, Workspace } from './types';
import { notesOf, noteById, type Act } from './notes';
import { projectById, projectsOf } from './projects';
import { GPM_LIST_MAX, parseItem, type GpmList, type ItemOf } from './gpm';
import { DECISIONS_MAX, decisionsOf } from './decisions';
import { branchIds, copyTasks, topOf, undoCopy, type CompareEntry, type CopyOpts } from './projectCopy';
import { newId } from './workspace';
import { noteKey } from './formKit';

/** Formularquellen, deren Zeilen als Listen-Einträge am Projekt liegen (kopierbar). */
export const LIST_OF: Partial<Record<FormSource, GpmList>> = {
  goals: 'goals', conflicts: 'conflicts', stakeholders: 'stakeholders', phases: 'phases', comms: 'comms', docs: 'docs',
  checks: 'checks', lessons: 'lessons', changes: 'changes', rules: 'rules', teamRoles: 'teamRoles', messages: 'messages',
  moderations: 'moderations', actions: 'actions', annexes: 'annexes', abbrevs: 'abbrevs',
};
/** Formularquellen, hinter deren Zeilen Notizen stehen (Kopie über copyTasks). */
export const NOTE_SOURCES: readonly FormSource[] = ['tasks', 'milestones', 'wp', 'risks', 'procure'];
/** Lässt sich eine Zeile dieses Formulars in ein anderes Projekt übernehmen? (Berichte, Rechnungen u. Ä. nicht) */
export const canCopyRows = (form: Pick<FormDef, 'source'>): boolean => !!LIST_OF[form.source] || NOTE_SOURCES.includes(form.source);

/** ZP4: Felder je Liste, die eine Kopie nicht mitnimmt (Status, Freigabe, Ist, Termine der Durchführung). */
const RESET: Partial<Record<GpmList, string[]>> = {
  phases: ['release'],
  docs: ['state', 'date', 'version'],
  checks: ['result', 'date', 'defects', 'action', 'due'],
  lessons: ['actualH', 'shared'],
  changes: ['state', 'due'],
  rules: ['state', 'due'],
  actions: ['state', 'due'],
};

export interface RowCopyResult {
  ws: Workspace;
  /** neue Zeilen-Ids (Listen) bzw. Notiz-Ids (Vorgänge) – für Rückgängig */
  ids: string[];
  /** wie `ids`, nur Listen: in welcher Liste */
  list?: GpmList;
  /** weggelassen: Vorgänger nach außen, Zielkonflikte ohne beide Ziele, volle Liste */
  dropped: number;
  /** Formular gibt es in der Vorlage des Ziels nicht – eigene Felder kamen aus der Quelle */
  formAdded?: boolean;
}

const fromOf = (p: Project, now: number, row?: string): CopiedFrom => ({ project: p.id, name: p.name, at: now, ...(row ? { note: row } : {}) });

function patchProject(ws: Workspace, pid: string, fn: (p: Project) => Project): Workspace {
  return { ...ws, projects: projectsOf(ws).map((p) => (p.id === pid ? fn(p) : p)) };
}

/** Eigene Felder des Formulars in der Quelle, die im Ziel fehlen, dazunehmen; Werte der Zeilen umschreiben. */
function carryForms(src: Project, dst: Project, formId: string, map: ReadonlyMap<string, string>): { forms?: ProjectForms; added: boolean } {
  const sf = src.forms ?? {};
  const df: ProjectForms = { ...(dst.forms ?? {}) };
  let added = false;
  const extra = sf.extra?.[formId];
  if (extra?.length) {
    const have = df.extra?.[formId] ?? [];
    const more = extra.filter((f) => !have.some((h) => h.id === f.id));
    if (more.length) {
      df.extra = { ...(df.extra ?? {}), [formId]: [...have, ...more.map((f) => ({ ...f }))] };
      added = true;
    }
  }
  const vals = { ...(df.values ?? {}) };
  let any = false;
  for (const [from, to] of map) {
    const v = sf.values?.[from];
    if (v && Object.keys(v).length) { vals[to] = { ...v }; any = true; }
  }
  if (any) df.values = vals;
  return { forms: Object.keys(df).length ? df : undefined, added };
}

/** Liegt das Formular (gleiche Id) in der Vorlage des Ziels? */
const formIn = (ws: Workspace, p: Project, formId: string, has?: (ws: Workspace, p: Project, id: string) => boolean): boolean => (has ? has(ws, p, formId) : true);

export interface RowOpts extends Act {
  makeId?: () => string;
  /** Prüft, ob die Vorlage des Ziels das Formular hat (aus formKit, hier entkoppelt) */
  hasForm?: (ws: Workspace, p: Project, formId: string) => boolean;
  /** Vorgänge: Ziel-Zeile wie bei copyTasks */
  after?: string;
  under?: string;
}

/**
 * Zeilen eines Formulars aus Projekt `src` als Kopie nach `target`. Gibt `null` zurück, wenn das Formular keine
 * übernehmbaren Zeilen hat, Quelle und Ziel gleich sind oder keine der Zeilen existiert.
 */
export function copyRows(ws: Workspace, src: string, form: Pick<FormDef, 'id' | 'source'>, rowIds: readonly string[], target: string, opts: RowOpts = {}): RowCopyResult | null {
  const S = projectById(ws, src);
  const T = projectById(ws, target);
  if (!S || !T || src === target || !rowIds.length) return null;
  const now = opts.now ?? Date.now();
  const make = opts.makeId ?? newId;
  if (NOTE_SOURCES.includes(form.source)) {
    const ids = rowIds.filter((id) => noteById(ws, id)?.project === src);
    if (!ids.length) return null;
    const r = copyTasks(ws, ids, target, { ...opts, makeId: make } as CopyOpts);
    if (!r) return null;
    return { ws: r.ws, ids: r.ids, dropped: r.dropped };
  }
  const l = LIST_OF[form.source];
  if (!l) return null;
  const items = (S[l] ?? []) as ItemOf<typeof l>[];
  const want = new Set(rowIds);
  const pick = items.filter((x) => want.has(x.id));
  if (!pick.length) return null;
  const map = new Map<string, string>();
  pick.forEach((x) => map.set(x.id, make()));
  const goalMap = new Map(map);
  let dropped = 0;
  const have = ((T[l] ?? []) as ItemOf<typeof l>[]).length;
  const copies: ItemOf<typeof l>[] = [];
  for (const x of pick) {
    if (have + copies.length >= GPM_LIST_MAX) { dropped += 1; map.delete(x.id); continue; }
    const c = JSON.parse(JSON.stringify(x)) as Record<string, unknown>;
    c.id = map.get(x.id);
    for (const k of RESET[l] ?? []) delete c[k];
    if (l === 'goals' && typeof c.parent === 'string') {
      if (goalMap.has(c.parent)) c.parent = goalMap.get(c.parent);
      else delete c.parent;
    }
    if (l === 'conflicts') {
      const a = goalMap.get(c.a as string) ?? (T.goals?.some((g) => g.id === c.a) ? c.a : undefined);
      const b = goalMap.get(c.b as string) ?? (T.goals?.some((g) => g.id === c.b) ? c.b : undefined);
      if (!a || !b) { dropped += 1; map.delete(x.id); continue; }
      c.a = a;
      c.b = b;
    }
    const ok = parseItem(l, c);
    if (!ok) { dropped += 1; map.delete(x.id); continue; }
    copies.push(ok);
  }
  if (!copies.length) return null;
  const formAdded = !formIn(ws, T, form.id, opts.hasForm);
  const out = patchProject(ws, target, (p) => {
    const { forms } = carryForms(S, p, form.id, map);
    const copied = { ...(p.copied ?? {}) };
    for (const [from, to] of map) copied[to] = fromOf(S, now, from);
    const next: Project = { ...p, [l]: [...((p[l] ?? []) as unknown[]), ...copies], copied, changed: now } as Project;
    if (forms) next.forms = forms;
    return next;
  });
  return { ws: out, ids: [...map.values()], list: l, dropped, ...(formAdded ? { formAdded } : {}) };
}

/** Rückgängig für `copyRows`/`copyForm`: Listen-Zeilen samt Werten und Herkunft, Vorgänge über undoCopy. */
export function undoRows(ws: Workspace, target: string, r: Pick<RowCopyResult, 'ids' | 'list'>): Workspace {
  if (!r.list) return undoCopy(ws, r.ids);
  const gone = new Set(r.ids);
  const l = r.list;
  return patchProject(ws, target, (p) => {
    const next = { ...p } as Project;
    const left = ((p[l] ?? []) as { id: string }[]).filter((x) => !gone.has(x.id));
    if (left.length) (next as unknown as Record<string, unknown>)[l] = left;
    else delete next[l];
    if (p.copied) {
      const c = Object.fromEntries(Object.entries(p.copied).filter(([k]) => !gone.has(k)));
      if (Object.keys(c).length) next.copied = c;
      else delete next.copied;
    }
    if (p.forms?.values) {
      const v = Object.fromEntries(Object.entries(p.forms.values).filter(([k]) => !gone.has(k)));
      next.forms = { ...p.forms, values: v };
    }
    return next;
  });
}

// ---------------------------------------------------------------- ganzes Formular, Kapiteltext, Steckbrief

/** Rückgängig für ganze Formulare und den Steckbrief: Felder des Zielprojekts wie vorher. */
export function restoreKeys(ws: Workspace, pid: string, before: Project, keys: readonly (keyof Project)[]): Workspace {
  return patchProject(ws, pid, (p) => {
    const next = { ...p } as Record<string, unknown>;
    for (const k of keys) {
      if (before[k] === undefined) delete next[k];
      else next[k] = before[k];
    }
    return next as unknown as Project;
  });
}

export type FormMode = 'replace' | 'append';
export interface FormCopyResult extends RowCopyResult {
  /** Zielprojekt vorher und betroffene Felder – für Rückgängig über restoreKeys */
  before: Project;
  keys: (keyof Project)[];
}

const joinText = (a: string | undefined, b: string): string => (!a?.trim() ? b : a.includes(b) ? a : `${a.trimEnd()}\n\n${b}`);

/**
 * Ganzes Formular bzw. Kapiteltext (ZP3): Listen ersetzen oder anhängen, Kapiteltext ersetzen oder anhängen,
 * Steckbrief anhängen, Vorgänge immer anhängen. `rowIds` = alle Zeilen der Quelle (aus formKit `rowsOf`).
 */
export function copyForm(ws: Workspace, src: string, form: Pick<FormDef, 'id' | 'source' | 'filter'>, rowIds: readonly string[], target: string, mode: FormMode, opts: RowOpts = {}): FormCopyResult | null {
  const S = projectById(ws, src);
  const T = projectById(ws, target);
  if (!S || !T || src === target) return null;
  const now = opts.now ?? Date.now();
  if (form.source === 'charter') {
    const r = appendBrief(ws, src, target, now);
    return r && { ...r, ids: [], dropped: 0 };
  }
  if (form.source === 'texts') {
    const t = S.texts?.[form.id]?.trim();
    if (!t) return null;
    const text = (mode === 'replace' ? t : joinText(T.texts?.[form.id], t)).slice(0, 20000);
    const out = patchProject(ws, target, (p) => ({ ...p, texts: { ...(p.texts ?? {}), [form.id]: text }, changed: now }));
    return { ws: withNote(out, S, target, form.id, mode, now), ids: [], dropped: 0, before: T, keys: ['texts'] };
  }
  const l = LIST_OF[form.source];
  let base = ws;
  if (l && mode === 'replace') {
    const kinds = l === 'goals' && form.filter ? form.filter.split(',') : undefined;
    base = patchProject(ws, target, (p) => {
      const next = { ...p } as Project;
      const keep = ((p[l] ?? []) as { id: string; kind?: string }[]).filter((x) => kinds && !kinds.includes(x.kind ?? 'perf'));
      if (keep.length) (next as unknown as Record<string, unknown>)[l] = keep;
      else delete next[l];
      if (l === 'goals') {
        const ids = new Set(keep.map((g) => g.id));
        const c = (p.conflicts ?? []).filter((x) => ids.has(x.a) && ids.has(x.b));
        if (c.length) next.conflicts = c;
        else delete next.conflicts;
      }
      return next;
    });
  }
  const r = copyRows(base, src, form, rowIds, target, opts);
  // V268 (F-253 Schritt 5): Die Erläuterung am Blatt wandert mit – auch wenn das Blatt selbst keine Zeilen hat (Grafik)
  const note = S.texts?.[noteKey(form.id)]?.trim();
  if (!r) return note ? { ws: withNote(ws, S, target, form.id, mode, now), ids: [], dropped: 0, before: T, keys: ['texts'] } : null;
  const keys: (keyof Project)[] = r.list ? [r.list, 'copied', 'forms', ...(r.list === 'goals' ? (['conflicts'] as const) : [])] : [];
  return { ...r, ws: note ? withNote(r.ws, S, target, form.id, mode, now) : r.ws, before: T, keys: note ? [...keys, 'texts'] : keys };
}
/** V268 (F-253 Schritt 5): Erläuterungs-Absatz eines Blatts ins Zielprojekt (ersetzen bzw. anhängen wie der Kapiteltext). */
function withNote(ws: Workspace, S: Project, target: string, formId: string, mode: FormMode, now: number): Workspace {
  const k = noteKey(formId);
  const t = S.texts?.[k]?.trim();
  if (!t) return ws;
  return patchProject(ws, target, (p) => ({ ...p, texts: { ...(p.texts ?? {}), [k]: (mode === 'replace' ? t : joinText(p.texts?.[k], t)).slice(0, 20000) }, changed: now }));
}

/** Steckbrief-Felder, die nie herüberkommen (Kennung, Logo, Deckblatt-Daten des eigenen Berichts). */
const BRIEF_SKIP = new Set(['logo', 'no', 'coverPic', 'coverSub', 'submitted', 'author']);
/** Lange Texte – werden angehängt; kurze Felder werden nur gefüllt, wenn sie im Ziel leer sind. */
const BRIEF_LONG = new Set(['benefit', 'benefitMeasure', 'businessCase']);

/** Steckbrief anhängen (ZP3): Text (Ziel, Vorgehen, Organisation) und Steckbrief-Felder. */
export function appendBrief(ws: Workspace, src: string, target: string, now = Date.now()): (Omit<FormCopyResult, 'ids' | 'dropped'> & { set: number; appended: number; kept: number }) | null {
  const S = projectById(ws, src);
  const T = projectById(ws, target);
  if (!S || !T || src === target) return null;
  let set = 0;
  let appended = 0;
  let kept = 0;
  const brief = { ...(T.brief ?? {}) } as Record<string, string | undefined>;
  for (const [k, v] of Object.entries(S.brief ?? {})) {
    if (typeof v !== 'string' || !v.trim()) continue;
    const before = brief[k];
    const next = joinText(before, v.trim());
    if (next === before) continue;
    if (before?.trim()) appended++;
    else set++;
    brief[k] = next;
  }
  const charter = { ...(T.charter ?? {}) } as Record<string, unknown>;
  for (const [k, v] of Object.entries(S.charter ?? {})) {
    if (BRIEF_SKIP.has(k) || v === undefined || v === '') continue;
    const have = charter[k];
    if (have === undefined || have === '') { charter[k] = v; set++; continue; }
    if (typeof v === 'string' && typeof have === 'string' && BRIEF_LONG.has(k)) {
      const next = joinText(have, v.trim());
      if (next !== have) { charter[k] = next; appended++; }
      continue;
    }
    if (have !== v) kept++;
  }
  if (!set && !appended) return null;
  const out = patchProject(ws, target, (p) => ({ ...p, brief: brief as Project['brief'], charter: charter as Project['charter'], changed: now }));
  return { ws: out, before: T, keys: ['brief', 'charter'], set, appended, kept };
}

// ---------------------------------------------------------------- Entscheidung

/** Entscheidung als Kopie ohne Bewertungen (ZP3): Kriterien und Gewichte bleiben, Punkte, Wahl und Spur nicht. */
export function copyDecision(ws: Workspace, id: string, target: string, opts: { now?: Date; makeId?: () => string } = {}): { ws: Workspace; id: string } | null {
  const d = decisionsOf(ws).find((x) => x.id === id);
  if (!d || !projectById(ws, target) || decisionsOf(ws).length >= DECISIONS_MAX) return null;
  const now = (opts.now ?? new Date()).toISOString();
  const nid = (opts.makeId ?? newId)();
  const c = JSON.parse(JSON.stringify(d)) as Decision;
  delete c.scores;
  delete c.chosen;
  delete c.why;
  delete c.locked;
  delete c.marks;
  delete c.changed;
  c.options = c.options.map(({ fails: _f, ...o }) => o); // eslint-disable-line @typescript-eslint/no-unused-vars
  const copy: Decision = { ...c, id: nid, state: 'draft', at: now, projectId: target };
  return { ws: { ...ws, decisions: [...decisionsOf(ws), copy] }, id: nid };
}

// ---------------------------------------------------------------- Verschieben

/**
 * Vorgänge samt Unter-Vorgängen in ein anderes Projekt verschieben (ZP2: nur mit Nachfrage). Zustand, Ist und
 * Termine bleiben; Vorgänger-Beziehungen über die Grenze der Zweige fallen in beide Richtungen weg (`dropped`).
 */
export function moveTasks(ws: Workspace, ids: readonly string[], target: string, opts: CopyOpts = {}): { ws: Workspace; ids: string[]; dropped: number; from: string } | null {
  const tops = topOf(ws, ids);
  const first = tops[0] ? noteById(ws, tops[0]) : undefined;
  if (!first?.project || first.project === target) return null;
  const from = first.project;
  const order = branchIds(ws, ids);
  let k = 0;
  const r = copyTasks(ws, ids, target, { ...opts, makeId: () => order[k++] });
  if (!r) return null;
  const moved = new Set(order);
  const now = opts.now ?? Date.now();
  const placed = new Map(r.ws.notes!.slice(notesOf(ws).length).map((c) => [c.id, c]));
  let dropped = r.dropped;
  const notes: Note[] = notesOf(ws).map((n) => {
    const c = placed.get(n.id);
    if (c) {
      const next: Note = { ...n, project: c.project, changed: now };
      if (c.parent) next.parent = c.parent;
      else delete next.parent;
      if (c.after) next.after = c.after;
      else delete next.after;
      return next;
    }
    const keep = n.after?.filter((l) => !moved.has(l.id));
    if (!n.after || keep!.length === n.after.length) return n;
    dropped += n.after.length - keep!.length;
    const next = { ...n, changed: now };
    if (keep!.length) next.after = keep;
    else delete next.after;
    return next;
  });
  // Ordnung: im Ziel wie von copyTasks gesetzt, in der Quelle die verschobenen Ids heraus
  const owners = new Set([...placed.values()].map((c) => c.project));
  const projects = projectsOf(r.ws).map((p) => {
    if (owners.has(p.id) || !p.order) return p;
    const o: Record<string, string[]> = {};
    for (const [key, v] of Object.entries(p.order)) if (!moved.has(key)) o[key] = v.filter((x) => !moved.has(x));
    return { ...p, order: o };
  });
  return { ws: { ...r.ws, notes, projects }, ids: order, dropped, from };
}

// ---------------------------------------------------------------- Neues Projekt aus einem anderen

/** Projektfelder, die ein neues Projekt aus einer Quelle nicht übernimmt (Ist-Stand, Berichte, Bindungen). */
const FROM_SKIP: (keyof Project)[] = ['id', 'name', 'state', 'baseline', 'reports', 'wpReports', 'close', 'sprints', 'order', 'copied', 'eisenMaps', 'eisenSel', 'eisenInit', 'created', 'changed', 'parent', 'figLayout', 'figTone'];

/**
 * „Neues Projekt aus „Quelle“ …“ (ZP3): Aufbau ohne Ist-Stand – Steckbrief (ohne Projektnummer), Listen der
 * Formulare mit neuen Ids und eigenen Feldern, Kapiteltexte, Vorgänge, Risiken und Beschaffung als Kopie nach ZP4.
 * Unterprojekte kommen nicht mit (`skipped`). Das neue Projekt ist „geplant“.
 */
export function projectFrom(ws: Workspace, src: string, name: string, opts: { now?: number; makeId?: () => string; by?: string } = {}): { ws: Workspace; id: string; skipped: number; dropped: number } | null {
  const S = projectById(ws, src);
  const nm = name.trim().slice(0, 200);
  if (!S || !nm) return null;
  const now = opts.now ?? Date.now();
  const make = opts.makeId ?? newId;
  const id = make();
  const p: Project = { id, name: nm, state: 'planned', created: now, changed: now } as Project;
  for (const [k, v] of Object.entries(S) as [keyof Project, unknown][]) {
    if (FROM_SKIP.includes(k) || v === undefined) continue;
    (p as unknown as Record<string, unknown>)[k] = JSON.parse(JSON.stringify(v));
  }
  if (p.charter) {
    delete p.charter.no;
    delete p.charter.submitted;
  }
  // Listen mit neuen Ids (Ziele und Konflikte zusammen umschreiben), Werte eigener Felder mitnehmen
  const rowMap = new Map<string, string>();
  const copied: Record<string, CopiedFrom> = {};
  for (const l of Object.values(LIST_OF) as GpmList[]) {
    const items = (S[l] ?? []) as { id: string }[];
    if (!items.length) continue;
    for (const x of items) rowMap.set(x.id, make());
  }
  for (const l of Object.values(LIST_OF) as GpmList[]) {
    const items = (S[l] ?? []) as unknown as Record<string, unknown>[];
    if (!items.length) continue;
    const next: unknown[] = [];
    for (const x of items) {
      const c = JSON.parse(JSON.stringify(x)) as Record<string, unknown>;
      c.id = rowMap.get(x.id as string);
      for (const k of RESET[l] ?? []) delete c[k];
      if (typeof c.parent === 'string') c.parent = rowMap.get(c.parent) ?? undefined;
      if (l === 'conflicts') { c.a = rowMap.get(c.a as string); c.b = rowMap.get(c.b as string); }
      const ok = parseItem(l, c);
      if (ok) { next.push(ok); copied[c.id as string] = fromOf(S, now, x.id as string); }
    }
    if (next.length) (p as unknown as Record<string, unknown>)[l] = next;
    else delete p[l];
  }
  if (S.forms?.values) {
    const vals: NonNullable<ProjectForms['values']> = {};
    for (const [k, v] of Object.entries(S.forms.values)) {
      const to = rowMap.get(k);
      if (to) vals[to] = { ...v };
    }
    p.forms = { ...(p.forms ?? {}), values: vals };
  }
  if (Object.keys(copied).length) p.copied = copied;
  let out: Workspace = { ...ws, projects: [...projectsOf(ws), p] };
  // Vorgänge, Risiken, Beschaffung: oberste Notizen des Projekts als Kopie (Unterprojekte nicht)
  const tops = notesOf(ws).filter((n) => n.project === src && !n.parent && (!n.type || n.type === 'risk' || n.type === 'procurement')).map((n) => n.id);
  let dropped = 0;
  if (tops.length) {
    const r = copyTasks(out, tops, id, { now, by: opts.by, makeId: make });
    if (r) { out = r.ws; dropped = r.dropped; }
  }
  const skipped = projectsOf(ws).filter((x) => x.parent === src).length;
  return { ws: out, id, skipped, dropped };
}

// ---------------------------------------------------------------- Vergleich eines Formulars

/** Felder, an denen zwei Zeilen als „dieselbe“ erkannt werden – das erste vorhandene Textfeld. */
const KEY_FIELDS = ['name', 'title', 'topic', 'content', 'object', 'area', 'occasion', 'text', 'code'];
const rowKey = (x: Record<string, unknown>): string => {
  for (const k of KEY_FIELDS) if (typeof x[k] === 'string' && (x[k] as string).trim()) return (x[k] as string).trim().toLowerCase().replace(/\s+/g, ' ');
  return '';
};
const showVal = (v: unknown): string => (v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));

export interface RowCompare {
  a: Map<string, Omit<CompareEntry, 'diff'> & { diff: Record<string, string> }>;
  b: Map<string, Omit<CompareEntry, 'diff'> & { diff: Record<string, string> }>;
  onlyA: string[];
  onlyB: string[];
}

/** ZP7: Zeilen eines Listen-Formulars in zwei Projekten vergleichen (gleich, anders mit Werten der anderen Seite, nur auf einer Seite). */
export function compareRows(ws: Workspace, a: string, b: string, form: Pick<FormDef, 'source' | 'filter'>): RowCompare | null {
  const l = LIST_OF[form.source];
  const A = projectById(ws, a);
  const B = projectById(ws, b);
  if (!l || !A || !B) return null;
  const kinds = l === 'goals' && form.filter ? form.filter.split(',') : undefined;
  const of = (p: Project) => ((p[l] ?? []) as unknown as Record<string, unknown>[]).filter((x) => !kinds || kinds.includes((x.kind as string) ?? 'perf'));
  const pool = new Map<string, Record<string, unknown>[]>();
  for (const x of of(B)) { const k = rowKey(x); if (k) pool.set(k, [...(pool.get(k) ?? []), x]); }
  const res: RowCompare = { a: new Map(), b: new Map(), onlyA: [], onlyB: [] };
  // Verweise auf andere Zeilen (Ober-Ziel, Konflikt-Ziele) und Ids zählen nicht als Unterschied
  const skip = new Set(['id', 'parent', 'a', 'b']);
  for (const x of of(A)) {
    const k = rowKey(x);
    const m = k ? pool.get(k)?.shift() : undefined;
    if (!m) { res.onlyA.push(x.id as string); continue; }
    const da: Record<string, string> = {};
    const db: Record<string, string> = {};
    for (const f of new Set([...Object.keys(x), ...Object.keys(m)])) {
      if (skip.has(f)) continue;
      const va = showVal(x[f]);
      const vb = showVal(m[f]);
      // der Schlüssel selbst zählt nur, wenn er mehr als Groß/Klein oder Leerzeichen abweicht
      if (KEY_FIELDS.includes(f) && va.trim().toLowerCase().replace(/\s+/g, ' ') === vb.trim().toLowerCase().replace(/\s+/g, ' ')) continue;
      if (va !== vb) { da[f] = vb; db[f] = va; }
    }
    const mark = Object.keys(da).length ? 'diff' : 'same';
    res.a.set(x.id as string, { mark, other: m.id as string, diff: da });
    res.b.set(m.id as string, { mark, other: x.id as string, diff: db });
  }
  res.onlyB = of(B).filter((x) => !res.b.has(x.id as string)).map((x) => x.id as string);
  return res;
}
