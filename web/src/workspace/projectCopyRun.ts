/**
 * F-260 Schritt 3 (V250): eine Regel für alles, was zwischen zwei Projekten übernommen wird.
 * Jede Art (Vorgänge, Formularzeilen, ganzes Formular/Kapiteltext, Steckbrief, Entscheidung, Verschieben) läuft durch
 * `runCopy` – in der Oberfläche als Probelauf (vergibt die Ids), im Reducer mit denselben Ids (`made`). Rückgängig
 * ist ebenfalls allgemein: `copyUndoOf` merkt sich, was sich geändert hat (neue Notizen/Entscheidungen/Projekte,
 * geänderte Notizen, geänderte Projektfelder), `revertCopy` nimmt genau das zurück – andere Änderungen bleiben.
 */
import type { Decision, Note, Project, Workspace } from './types';
import { notesOf } from './notes';
import { projectById, projectsOf } from './projects';
import { decisionsOf } from './decisions';
import { rowsOf, templateOf } from './formKit';
import { copyTasks } from './projectCopy';
import { appendBrief, copyDecision, copyForm, copyRows, moveTasks, projectFrom, type FormMode } from './projectCopyForms';
import { copyBoard, copyDocs, copySetup, copyStaff, linkDocs, shiftProject, type SetupPart } from './projectCopyMore';
import { docsOf } from './docs';
import { viewsOf } from './notes';
import { newId } from './workspace';

/** Was übernommen wird. `from` = Quellprojekt. */
export type CopyPayload =
  | { kind: 'tasks'; ids: string[]; from: string }
  | { kind: 'move'; ids: string[]; from: string }
  | { kind: 'rows'; form: string; ids: string[]; from: string }
  | { kind: 'form'; form: string; mode: FormMode; from: string }
  | { kind: 'brief'; from: string }
  | { kind: 'decision'; ids: string[]; from: string }
  // V251 (Schritt 3 Rest)
  | { kind: 'board'; from: string }
  | { kind: 'setup'; part: SetupPart; from: string }
  | { kind: 'staff'; ids: string[]; from: string }
  | { kind: 'doc'; ids: string[]; from: string; copy?: true }
  | { kind: 'project'; from: string; name: string; start?: string };

export const COPY_KINDS: readonly CopyPayload['kind'][] = ['tasks', 'move', 'rows', 'form', 'brief', 'decision', 'board', 'setup', 'staff', 'doc', 'project'];

/** Gültiger Inhalt (beim Ablegen aus dem Ziehen gelesen)? */
export function isCopyPayload(p: unknown): p is CopyPayload {
  const x = p as Record<string, unknown> | null;
  if (!x || typeof x !== 'object' || typeof x.from !== 'string' || !COPY_KINDS.includes(x.kind as CopyPayload['kind'])) return false;
  const ids = Array.isArray(x.ids) && (x.ids as unknown[]).every((i) => typeof i === 'string');
  switch (x.kind) {
    case 'tasks': case 'move': case 'decision': case 'staff': return ids;
    case 'doc': return ids && (x.copy === undefined || x.copy === true);
    case 'setup': return x.part === 'layout' || x.part === 'calendar';
    case 'project': return typeof x.name === 'string' && (x.start === undefined || typeof x.start === 'string');
    case 'rows': return ids && typeof x.form === 'string';
    case 'form': return typeof x.form === 'string' && (x.mode === 'replace' || x.mode === 'append');
    default: return true;
  }
}

export interface CopyRunOpts {
  after?: string;
  under?: string;
  now?: number;
  by?: string;
  makeId?: () => string;
}

/** Was die Meldung braucht. */
export interface CopyInfo {
  kind: CopyPayload['kind'];
  /** Anzahl übernommener Einträge (oberste) bzw. Felder */
  count: number;
  /** davon samt Unter-Einträgen */
  total: number;
  /** weggelassen (Vorgänger nach außen, volle Liste …) */
  dropped: number;
  /** Formular kam mit eigenen Feldern aus der Quelle dazu */
  formAdded?: boolean;
  /** Steckbrief: gefüllt / angehängt / behalten */
  set?: number;
  appended?: number;
  kept?: number;
  /** Name des Formulars */
  form?: string;
  /** V251: Kanban-Board im Ziel neu angelegt; Spalten neu/angeglichen; einsortierte Karten */
  made?: boolean;
  matched?: number;
  cards?: number;
  /** V251: Layout oder Kalender */
  part?: SetupPart;
  /** V251: Einsatz – Rollen übernommen, Vorgänge ohne Gegenstück */
  roles?: number;
  missing?: number;
  /** V251: neues Projekt (Id, Name), Unterprojekte nicht mitgenommen */
  project?: string;
  name?: string;
  skipped?: number;
  /** V253: Dokument „Als Kopie“ – [Original, Kopie] für den Inhalt im Gerätespeicher */
  pairs?: [string, string][];
  copy?: boolean;
}

export interface CopyRun {
  ws: Workspace;
  /** alle vergebenen Ids in Reihenfolge – der Reducer vergibt dieselben */
  made: string[];
  info: CopyInfo;
}

/** Formular im Quellprojekt (die Vorlage der Quelle bestimmt die Zeilen). */
const formIn = (ws: Workspace, p: Project, id: string) => templateOf(ws, p).forms.find((f) => f.id === id);

/** Ist das Ziel gesperrt (abgeschlossen/abgebrochen)? */
export const copyLocked = (p: Pick<Project, 'state'>): boolean => p.state === 'done' || p.state === 'stopped';

/**
 * Übernimmt `p` in Projekt `target`. `null`, wenn nichts zu übernehmen ist (gleiche Seite, leer, gesperrt).
 */
export function runCopy(ws: Workspace, p: CopyPayload, target: string, opts: CopyRunOpts = {}): CopyRun | null {
  const made: string[] = [];
  const base = opts.makeId ?? newId;
  const make = () => {
    const id = base();
    made.push(id);
    return id;
  };
  const now = opts.now ?? Date.now();
  // „Neues Projekt aus „Quelle“ …“ braucht kein Ziel – es entsteht
  if (p.kind === 'project') {
    const r = projectFrom(ws, p.from, p.name, { now, by: opts.by, makeId: make });
    if (!r) return null;
    const out = p.start ? shiftProject(r.ws, r.id, p.start) : r.ws;
    return { ws: out, made, info: { kind: p.kind, count: 1, total: 1, dropped: r.dropped, skipped: r.skipped, project: r.id, name: p.name.trim() } };
  }
  const T = projectById(ws, target);
  const S = projectById(ws, p.from);
  if (!T || copyLocked(T)) return null;
  // Dokument: nur verknüpfen – kann von überall kommen (Kartenfenster, Pad), braucht nur einen Vorgang des Ziels
  if (p.kind === 'doc' && p.copy) {
    // V253: „Als Kopie“ – eigenes Dokument des Ziels; `pairs` für den Inhalt im Gerätespeicher
    const r = copyDocs(ws, p.ids, target, opts.after ?? opts.under, { now, by: opts.by, makeId: make });
    return r && { ws: r.ws, made, info: { kind: p.kind, count: r.pairs.length, total: r.pairs.length, dropped: 0, pairs: r.pairs, copy: true } };
  }
  if (p.kind === 'doc') {
    const r = linkDocs(ws, p.ids, target, opts.after ?? opts.under, now);
    return r && { ws: r.ws, made, info: { kind: p.kind, count: r.linked, total: r.linked, dropped: r.had } };
  }
  if (!S || p.from === target) return null;
  const hasForm = (w: Workspace, q: Project, id: string) => templateOf(w, q).forms.some((f) => f.id === id);
  switch (p.kind) {
    case 'tasks': {
      const r = copyTasks(ws, p.ids, target, { after: opts.after, under: opts.under, now, by: opts.by, makeId: make });
      return r && { ws: r.ws, made, info: { kind: p.kind, count: r.top.length, total: r.ids.length, dropped: r.dropped } };
    }
    case 'move': {
      const r = moveTasks(ws, p.ids, target, { after: opts.after, under: opts.under, now, by: opts.by });
      return r && { ws: r.ws, made, info: { kind: p.kind, count: p.ids.length, total: r.ids.length, dropped: r.dropped } };
    }
    case 'rows': {
      const f = formIn(ws, S, p.form);
      if (!f) return null;
      const r = copyRows(ws, p.from, f, p.ids, target, { after: opts.after, under: opts.under, now, by: opts.by, makeId: make, hasForm });
      return r && { ws: r.ws, made, info: { kind: p.kind, count: r.ids.length, total: r.ids.length, dropped: r.dropped, formAdded: r.formAdded, form: f.name } };
    }
    case 'form': {
      const f = formIn(ws, S, p.form);
      if (!f) return null;
      const rows = rowsOf(ws, p.from, f).map((r) => r.id);
      const r = copyForm(ws, p.from, f, rows, target, p.mode, { now, by: opts.by, makeId: make, hasForm });
      if (!r) return null;
      const b = r as typeof r & { set?: number; appended?: number; kept?: number };
      return { ws: r.ws, made, info: { kind: p.kind, count: r.ids.length, total: r.ids.length, dropped: r.dropped, formAdded: r.formAdded, form: f.name, set: b.set, appended: b.appended, kept: b.kept } };
    }
    case 'brief': {
      const r = appendBrief(ws, p.from, target, now);
      return r && { ws: r.ws, made, info: { kind: p.kind, count: r.set + r.appended, total: r.set + r.appended, dropped: 0, set: r.set, appended: r.appended, kept: r.kept } };
    }
    case 'decision': {
      let out = ws;
      let n = 0;
      for (const id of p.ids) {
        const d = decisionsOf(out).find((x) => x.id === id);
        if (!d || d.projectId !== p.from) continue;
        const r = copyDecision(out, id, target, { now: new Date(now), makeId: make });
        if (r) { out = r.ws; n++; }
      }
      return n ? { ws: out, made, info: { kind: p.kind, count: n, total: n, dropped: p.ids.length - n } } : null;
    }
    case 'board': {
      const r = copyBoard(ws, p.from, target, { makeId: make, by: opts.by, now });
      return r && { ws: r.ws, made, info: { kind: p.kind, count: r.added, total: r.added + r.matched, dropped: r.dropped, made: r.made, matched: r.matched, cards: r.cards } };
    }
    case 'setup': {
      const r = copySetup(ws, p.from, target, p.part, now);
      return r && { ws: r, made, info: { kind: p.kind, count: 1, total: 1, dropped: 0, part: p.part } };
    }
    case 'staff': {
      const r = copyStaff(ws, p.from, target, p.ids, now);
      return r && { ws: r.ws, made, info: { kind: p.kind, count: r.tasks, total: r.tasks, dropped: r.missing, roles: r.roles, missing: r.missing } };
    }
  }
}

// ---------------------------------------------------------------- Rückgängig (allgemein)

export interface CopyUndo {
  /** neu entstandene Notizen, Entscheidungen, Projekte */
  notes: string[];
  decisions: string[];
  projects: string[];
  /** Notizen vorher (geändert, z. B. verschoben) */
  noteBefore: Note[];
  /** Projektfelder vorher (nur die geänderten; `undefined` = Feld gab es nicht) */
  fields: { id: string; keys: Record<string, unknown> }[];
  /** V251: neue Sheets (Kanban-Board) und Sheets vorher (geändert) */
  views?: string[];
  viewBefore?: import('./types').NoteView[];
  /** V253: neue Dokumente (Kopien) – Rückgängig nimmt sie heraus, die Oberfläche löscht ihren Inhalt im Gerätespeicher */
  docs?: string[];
}

/** Unterschied zwischen vorher und nachher – genau das nimmt `revertCopy` zurück. */
export function copyUndoOf(before: Workspace, after: Workspace): CopyUndo {
  const bn = new Map(notesOf(before).map((n) => [n.id, n]));
  const notes: string[] = [];
  const noteBefore: Note[] = [];
  for (const n of notesOf(after)) {
    const o = bn.get(n.id);
    if (!o) notes.push(n.id);
    else if (o !== n) noteBefore.push(o);
  }
  const bd = new Set(decisionsOf(before).map((d) => d.id));
  const decisions = decisionsOf(after).filter((d) => !bd.has(d.id)).map((d) => d.id);
  const bp = new Map(projectsOf(before).map((p) => [p.id, p]));
  const projects: string[] = [];
  const fields: CopyUndo['fields'] = [];
  for (const p of projectsOf(after)) {
    const o = bp.get(p.id);
    if (!o) { projects.push(p.id); continue; }
    if (o === p) continue;
    const keys: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(o), ...Object.keys(p)])) {
      const a = (o as unknown as Record<string, unknown>)[k];
      if (a !== (p as unknown as Record<string, unknown>)[k]) keys[k] = a;
    }
    fields.push({ id: p.id, keys });
  }
  const bv = new Map(viewsOf(before).map((v) => [v.id, v]));
  const views: string[] = [];
  const viewBefore: import('./types').NoteView[] = [];
  for (const v of viewsOf(after)) {
    const o = bv.get(v.id);
    if (!o) views.push(v.id);
    else if (o !== v) viewBefore.push(o);
  }
  const bdoc = new Set(docsOf(before).map((d) => d.id));
  const docs = docsOf(after).filter((d) => !bdoc.has(d.id)).map((d) => d.id);
  return { notes, decisions, projects, noteBefore, fields, ...(views.length ? { views } : {}), ...(viewBefore.length ? { viewBefore } : {}), ...(docs.length ? { docs } : {}) };
}

/** Übernahme zurücknehmen: neue Einträge heraus, geänderte Notizen und Projektfelder wie vorher. */
export function revertCopy(ws: Workspace, u: CopyUndo): Workspace {
  const goneN = new Set(u.notes);
  const back = new Map(u.noteBefore.map((n) => [n.id, n]));
  const goneP = new Set(u.projects);
  const goneD = new Set(u.decisions);
  const notes = notesOf(ws).filter((n) => !goneN.has(n.id)).map((n) => back.get(n.id) ?? n);
  const fields = new Map(u.fields.map((f) => [f.id, f.keys]));
  const projects = projectsOf(ws)
    .filter((p) => !goneP.has(p.id))
    .map((p) => {
      const keys = fields.get(p.id);
      let next = p;
      if (keys) {
        const r = { ...p } as unknown as Record<string, unknown>;
        for (const [k, v] of Object.entries(keys)) {
          if (v === undefined) delete r[k];
          else r[k] = v;
        }
        next = r as unknown as Project;
      }
      // Reihenfolge: Ids neuer Notizen auch aus nicht gemerkten Ebenen nehmen
      if (next.order && goneN.size) {
        const o: Record<string, string[]> = {};
        let changed = false;
        for (const [k, v] of Object.entries(next.order)) {
          if (goneN.has(k)) { changed = true; continue; }
          const f = v.filter((x) => !goneN.has(x));
          if (f.length !== v.length) changed = true;
          o[k] = f;
        }
        if (changed) next = { ...next, order: o };
      }
      return next;
    });
  const out: Workspace = { ...ws, notes, projects };
  if (u.views?.length || u.viewBefore?.length) {
    const goneV = new Set(u.views ?? []);
    const backV = new Map((u.viewBefore ?? []).map((v) => [v.id, v]));
    out.noteViews = viewsOf(ws).filter((v) => !goneV.has(v.id)).map((v) => backV.get(v.id) ?? v);
  }
  if (ws.decisions) out.decisions = decisionsOf(ws).filter((d: Decision) => !goneD.has(d.id));
  if (u.docs?.length) {
    const goneDoc = new Set(u.docs);
    out.docs = docsOf(ws).filter((d) => !goneDoc.has(d.id));
  }
  return out;
}
