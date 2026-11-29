/**
 * V181 (F-141 / F-118, Entscheidungs-Doc „V181 – Projekte in der Suche“, Option B, S1–S10 wie Vorschlag):
 * Die zentrale Suche findet Projekte und ihre Teile – Projekt, Vorgang (mit PSP-Code), Register-Eintrag (Risiko,
 * Änderung, Anforderung, Stakeholder, Beschaffung, Protokoll), Formular bzw. Dokument aus dem Inhalt und eigene
 * Abkürzungen aus 17.1 – und sagt, wohin ein Treffer führt. Vorbild Trello (Boards und Karten in einer Suche, jede
 * Karte nennt ihr Board); Projektlisten aus MS Project/iTaskX. Reine Funktionen, Test `projectSearch.test.ts`.
 */
import type { Note, NoteType, Project, Workspace } from './types';
import { isTask, projectsOf } from './projects';
import { isEmptyNote, notesOf, plainText, titleOf } from './notes';
import { pspTree, type PspNode } from './psp';
import { contentsNames, type ContentsView } from './contents';
import { ABBREV_BASE, ownAbbrevs } from './abbrevs';
import * as Fk from './formKit';
import { fold } from './searchRank';

export type ProjectHit =
  | { kind: 'project'; project: Project }
  | { kind: 'task'; project: Project; note: Note; code: string }
  | { kind: 'entry'; project: Project; note: Note }
  | { kind: 'form'; project: Project; id: string; name: string; chapter: string; view?: ContentsView }
  | { kind: 'abbrev'; project: Project; code: string; meaning: string; row?: string };

export const PROJECT_SEARCH_MAX = 40;
/** Formular „17.1 Abkürzungsverzeichnis/Glossar“ (F-243). */
export const ABBREV_FORM = 'abbrevs';

/** S8: abgeschlossene und abgebrochene Projekte zählen als „spät“ – ihre Treffer stehen unten. */
export const endedProject = (p: Project): boolean => p.state === 'done' || p.state === 'stopped';

/** Projekt und alle Unterprojekte (S6: Begrenzung auf das gezeigte Projekt eines Projekt-Desks). */
export function projectFamily(ws: Workspace, id: string): Project[] {
  const all = projectsOf(ws);
  const out: Project[] = [];
  const add = (pid: string) => {
    const p = all.find((x) => x.id === pid);
    if (!p || out.includes(p)) return;
    out.push(p);
    for (const c of all) if (c.parent === pid) add(c.id);
  };
  add(id);
  return out;
}

/** PSP-Codes der eigenen Vorgänge eines Projekts (Id → Code wie im PSP, mit Präfix). */
export function pspCodes(ws: Workspace, p: Project): Map<string, string> {
  const m = new Map<string, string>();
  const walk = (ns: readonly PspNode[]) => {
    for (const n of ns) {
      if (n.kind === 'task' && n.owner === p.id) m.set(n.id, n.code);
      walk(n.children);
    }
  };
  walk(pspTree(ws, p.id));
  return m;
}

/**
 * Treffer in Projekten. `scope` (S6) = nur dieses Projekt mit Unterprojekten. Alle Wörter müssen vorkommen
 * (Groß/klein und Akzente egal). Reihenfolge je Projekt: Projekt, Vorgänge, Einträge, Formulare, Abkürzungen;
 * Projekte mit Zustand „abgeschlossen“/„abgebrochen“ nach den anderen (S8). Sortiert nach Passung wird in der Suche.
 */
export function searchProjects(ws: Workspace, query: string, opts: { scope?: string; max?: number } = {}): ProjectHit[] {
  const q = fold(query);
  const words = q.split(' ').filter(Boolean);
  if (!words.length) return [];
  const has = (...parts: (string | undefined)[]) => {
    const hay = fold(parts.filter(Boolean).join(' '));
    return words.every((w) => hay.includes(w));
  };
  const list = opts.scope ? projectFamily(ws, opts.scope) : projectsOf(ws);
  const ordered = [...list.filter((p) => !endedProject(p)), ...list.filter(endedProject)];
  const notes = notesOf(ws);
  const out: ProjectHit[] = [];
  for (const p of ordered) {
    if (has(p.name, p.psp?.prefix, p.brief?.goal)) out.push({ kind: 'project', project: p });
    const own = notes.filter((n) => n.project === p.id && !isEmptyNote(ws, n));
    if (own.length) {
      const codes = pspCodes(ws, p);
      // S4: Vorgänge nur einmal – als Vorgang (nicht zusätzlich als Notiz); archivierte nach den offenen
      const live = [...own.filter((n) => n.state !== 'archived'), ...own.filter((n) => n.state === 'archived')];
      for (const n of live) {
        const code = codes.get(n.id) ?? '';
        if (!has(titleOf(n), plainText(n.text), code, ...(n.tags ?? []))) continue;
        out.push(isTask(n) ? { kind: 'task', project: p, note: n, code } : { kind: 'entry', project: p, note: n });
      }
    }
    for (const c of contentsNames(ws, p)) if (has(c.chapter, c.name)) out.push({ kind: 'form', project: p, id: c.id, name: c.name, chapter: c.chapter, ...(c.view ? { view: c.view } : {}) });
    // S9: Kürzel nur bei genauer Eingabe (ein Wort) – eigene Einträge je Projekt, die Grundliste nur einmal
    if (words.length === 1) {
      // A9: ein Kürzel kann mehrere Zeilen (Bedeutungen) haben – jede ist ein Treffer
      for (const a of ownAbbrevs(p)) if (fold(a.code) === q) out.push({ kind: 'abbrev', project: p, code: a.code, meaning: a.meaning ?? '', row: a.id });
    }
  }
  if (words.length === 1 && !out.some((h) => h.kind === 'abbrev')) {
    const base = Object.entries(ABBREV_BASE).find(([k]) => fold(k) === q);
    const p = ordered[0];
    if (base && p && (opts.scope || ordered.length === 1)) out.push({ kind: 'abbrev', project: p, code: base[0], meaning: base[1] });
  }
  return out.slice(0, opts.max ?? PROJECT_SEARCH_MAX);
}

/** Treffer steht unten (S8): Projekt abgeschlossen/abgebrochen oder Eintrag archiviert. */
export function lateHit(h: ProjectHit): boolean {
  return endedProject(h.project) || ((h.kind === 'task' || h.kind === 'entry') && h.note.state === 'archived');
}

/** Wohin ein Treffer im Projekt führt (S5): Ansicht, Formular und Zeile bzw. Notiz zum Hervorheben. */
export type ProjectTarget = { project: string; view?: string; form?: string; row?: string; note?: string; code?: string };

export function targetOf(ws: Workspace, h: ProjectHit): ProjectTarget {
  const project = h.project.id;
  switch (h.kind) {
    case 'project':
      return { project };
    case 'task':
      return { project, view: 'psp', note: h.note.id };
    case 'entry': {
      if (h.note.type === 'risk') return { project, view: 'risks', note: h.note.id };
      if (h.note.type === 'change') return { project, view: 'changes', note: h.note.id };
      const f = formOfNote(ws, h.project, h.note.id);
      return f ? { project, form: f.form, row: f.row } : { project, note: h.note.id };
    }
    case 'form':
      return h.view ? { project, view: h.view } : { project, form: h.id };
    case 'abbrev':
      return h.row ? { project, form: ABBREV_FORM, row: h.row } : { project, form: ABBREV_FORM, code: h.code };
  }
}

/** Erstes Formular der Vorlage, das die Notiz als Zeile führt (z. B. Beschaffung, Stakeholder). */
export function formOfNote(ws: Workspace, p: Project, noteId: string): { form: string; row: string } | null {
  for (const f of Fk.templateOf(ws, p).forms) {
    if (f.layout !== 'table' && f.layout !== 'record') continue;
    const r = Fk.rowsOf(ws, p.id, f).find((x) => x.note === noteId);
    if (r) return { form: f.id, row: r.id };
  }
  return null;
}

/** Art-Wort eines Register-Eintrags (S2). */
export const ENTRY_KIND: Record<NoteType, string> = {
  requirement: 'Anforderung',
  risk: 'Risiko',
  stakeholder: 'Stakeholder',
  procurement: 'Beschaffung',
  change: 'Änderung',
  minutes: 'Protokoll',
};
export const entryKindOf = (n: Pick<Note, 'type' | 'risk'>): string => (n.type === 'risk' && n.risk?.chance ? 'Chance' : n.type ? ENTRY_KIND[n.type] : 'Vorgang');
