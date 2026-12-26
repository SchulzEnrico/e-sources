/**
 * A538 (F-290, Doc A531, P12): Einen Case direkt im Projekt anlegen. Der Case nennt sein Projekt in `Case.project`, ein Projekt kann mehrere
 * Cases haben. Beim Anlegen steht gleich fest, was er öffnet: Collections als Slots, Notizen, Tasks und Docs je in einem eigenen Pad.
 * Bearbeitet wird er danach im Cockpit „Collections“. Der ältere Verweis `Project.scope` (ein Case je Projekt) gilt hier genauso.
 */
import { spaceOfProject } from './afterWork';
import { setPlan } from './caseOpen';
import { addCase, casesOf, deleteCase, editCase } from './cases';
import { docSheet, docsOfProject } from './docs';
import { PAD_SHEETS_MAX } from './noteObjects';
import { createView, deleteView, idsIn, notesOf, viewById, viewsOf } from './notes';
import { isEmptySheet, padWith, sheetTitle } from './pads';
import * as E from './planEdit';
import { projectById } from './projects';
import { researchView } from './research';
import type { Case, Project, Workspace } from './types';

export const SHEET_GROUPS = ['notes', 'tasks', 'docs'] as const;
export type SheetGroup = (typeof SHEET_GROUPS)[number];
/** `n` = Notizen bzw. Karten aus dem Projekt darin */
export interface ProjectSheetRef { id: string; name: string; group: SheetGroup; n: number }

export const projectOfCase = (ws: Workspace, c: Case): Project | undefined => (c.project ? projectById(ws, c.project) : undefined) ?? (ws.projects ?? []).find((p) => p.scope === c.id);
export const casesOfProject = (ws: Workspace, p: Project): Case[] => casesOf(ws).filter((c) => c.project === p.id || p.scope === c.id);
/** Cases, die noch zu keinem Projekt gehören */
export const freeCases = (ws: Workspace): Case[] => casesOf(ws).filter((c) => !projectOfCase(ws, c));

/** Sheets mit Notizen oder Karten aus dem Projekt, sein Recherche-Notizblock und seine Docs. Tagesboards gehören dem Tag, nicht dem Projekt */
export function projectSheets(ws: Workspace, project: string): ProjectSheetRef[] {
  const mine = new Set(notesOf(ws).filter((n) => n.project === project).map((n) => n.id)); const research = researchView(ws, project)?.id;
  const views = viewsOf(ws).filter((v) => !v.dayOf).map((v): ProjectSheetRef => ({ id: v.id, name: v.name, group: v.kind === 'block' ? 'notes' : 'tasks', n: idsIn(v).filter((id) => mine.has(id)).length }))
    .filter((x) => x.n > 0 || x.id === research).sort((a, b) => Number(b.id === research) - Number(a.id === research) || b.n - a.n);
  const docs = docsOfProject(ws, project).map((d): ProjectSheetRef => ({ id: docSheet(d.id), name: sheetTitle(ws, docSheet(d.id)) ?? d.name, group: 'docs', n: 1 }));
  return [...views, ...docs];
}

export interface NewSheet { id: string; kind: 'block' | 'todo'; name: string; /** wird der Recherche-Notizblock des Projekts */ research?: true }
export interface CaseWish { id: string; project: string; name: string; color?: string; sets: string[]; sheets: string[]; make?: NewSheet[] }

/** Sheets nach Art in Pads: Notizen, Tasks und Docs liegen nebeneinander, mehrere derselben Art sind Reiter eines Pads */
function padGroups(ws: Workspace, sheets: readonly string[]): string[][] {
  const groupOf = (s: string): SheetGroup => { const v = viewById(ws, s); return !v ? 'docs' : v.kind === 'block' ? 'notes' : 'tasks'; };
  return SHEET_GROUPS.flatMap((g) => { const l = sheets.filter((s) => sheetTitle(ws, s) !== undefined && groupOf(s) === g); const out: string[][] = []; for (let i = 0; i < l.length; i += PAD_SHEETS_MAX) out.push(l.slice(i, i + PAD_SHEETS_MAX)); return out; });
}

export function makeProjectCase(ws: Workspace, w: CaseWish): Workspace {
  const p = projectById(ws, w.project); if (!p) return ws;
  const r = addCase(ws, spaceOfProject(ws, p), w.name, () => w.id, w.color); if (!r.id) return ws;
  let next: Workspace = { ...r.ws, scenarios: casesOf(r.ws).map((c) => (c.id === w.id ? { ...c, project: p.id } : c)) };
  for (const m of w.make ?? []) {
    next = createView(next, m.kind, m.name, { id: m.id }).ws;
    // A543: Die Liste gehört dem Projekt, neue Karten darin auch, gleich auf welchem Desk
    if (m.kind === 'todo') next = { ...next, noteViews: viewsOf(next).map((v) => (v.id === m.id ? { ...v, owner: { kind: 'project', id: p.id } } : v)) };
    if (m.research && !researchView(next, p.id)) next = { ...next, noteViews: viewsOf(next).map((v) => (v.id === m.id ? { ...v, research: { project: p.id } } : v)) };
  }
  const sets = w.sets.filter((id) => (next.portalSets ?? []).some((s) => s.id === id));
  const groups = padGroups(next, [...new Set([...(w.make ?? []).map((m) => m.id), ...w.sheets])]);
  // Ohne Pads bleibt der Case ohne Plan, wie im Cockpit angelegt: gleich große Slots, Stammplätze gelten
  if (!groups.length) return setPlan(next, w.id, undefined, sets);
  let d = E.draftOf(undefined, sets, next.portalSets);
  for (const [first, ...more] of groups) {
    const a = E.addPad(d, first!); if (!a) break; d = a.draft;
    const key = E.padsIn(d).find(([, x]) => x.sheets.includes(first!))![0];
    for (const s of more) d = E.addPadSheet(d, key, s);
    d = E.frontSheet(d, key, first!);
  }
  // Gleichmäßig wie die Aufteilungen im Editor, das Erste liegt groß links. Ein Stammplatz geht vor
  const tpl = ({ 3: 'left1', 4: 'grid4', 5: 'grid6', 6: 'grid6' } as Record<number, E.TemplateId>)[E.slotIds(d).length];
  if (tpl && !(next.portalSets ?? []).some((s) => s.home && sets.includes(s.id))) d = E.applyTemplate(d, tpl, sets);
  return setPlan(next, w.id, E.planOf(d), sets);
}

/** „Rückgängig“ nach dem Anlegen: der Case geht, dazu die dabei neu angelegten Sheets, solange nichts darin steht */
export function undoProjectCase(ws: Workspace, id: string, made: readonly string[]): Workspace {
  let next = deleteCase(ws, id);
  for (const s of made) if (isEmptySheet(viewById(next, s)) && !padWith(next, s)) next = deleteView(next, s)?.ws ?? next;
  return next;
}

/** Case einem Projekt zuordnen oder herausnehmen, der Case selbst bleibt */
export function linkCase(ws: Workspace, id: string, project: string | null): Workspace {
  const next = editCase(ws, id, { project });
  return project || !(next.projects ?? []).some((p) => p.scope === id) ? next : { ...next, projects: next.projects!.map((p) => { if (p.scope !== id) return p; const { scope: _s, ...rest } = p; return rest; }) }; // eslint-disable-line @typescript-eslint/no-unused-vars
}
