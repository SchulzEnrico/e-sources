/**
 * V153 (F-232 P13, Entscheidungs-Doc „F-232 V132“, P13 wie Vorschlag): Inhaltsverzeichnis des Projekts.
 *
 * Alle Dokumente in der Reihenfolge des Reports (Formulare der Vorlage mit Kapitel), danach die Blätter der
 * Anlagen (Problemstellungen, Entscheidungsvorlagen) und die Ansichten mit eigenen Dokumenten. Dieselbe Liste
 * zeigt die Ansicht „Inhalt“ ganz vorn im Rad „Ansicht“; der Bericht (Druck/PDF) hat sein Inhaltsverzeichnis vorn.
 */
import type { Project, Workspace } from './types';
import * as Fk from './formKit';
import { feedbackOf } from './feedback';
import { decisionsOf } from './decisions';
import { changesOf, risksOf } from './risks';
import { scrumOn, sprintsOf } from './sprints';

export type ContentsView = 'feedback' | 'decide' | 'risks' | 'changes' | 'psp' | 'gantt' | 'net' | 'backlog' | 'layout';

export interface ContentsEntry {
  /** Formular-Id (`form`) bzw. Ansicht (`view`) */
  id: string;
  kind: 'form' | 'view';
  chapter: string;
  name: string;
  /** Zeilen bzw. Blätter (Tabellen, Anlagen); fehlt bei Feldlisten und Grafiken */
  count?: number;
  /** leere Pflichtfelder nach GPM */
  missing: number;
  group: 'forms' | 'annex' | 'views';
  view?: ContentsView;
  icb?: string;
}

export function contentsOf(ws: Workspace, p: Project): ContentsEntry[] {
  const tpl = Fk.templateOf(ws, p);
  const out: ContentsEntry[] = tpl.forms.map((f) => {
    const rows = f.layout === 'table' || f.layout === 'record' ? Fk.rowsOf(ws, p.id, f).length : undefined;
    const missing = Fk.missingOf(ws, p.id, f).reduce((s, m) => s + m.keys.length, 0);
    return { id: f.id, kind: 'form', chapter: f.chapter, name: Fk.shownName(f.name), count: rows, missing, group: 'forms', icb: f.icb };
  });
  const fbs = feedbackOf(ws).filter((f) => f.project === p.id).length;
  const dcs = decisionsOf(ws).filter((d) => d.projectId === p.id).length;
  out.push({ id: 'an-fb', kind: 'view', view: 'feedback', chapter: 'A', name: 'Problemstellungen (Meldungen)', count: fbs, missing: 0, group: 'annex' });
  out.push({ id: 'an-dc', kind: 'view', view: 'decide', chapter: 'B', name: 'Entscheidungsvorlagen', count: dcs, missing: 0, group: 'annex' });
  const counts: Partial<Record<ContentsView, number>> = { risks: risksOf(ws, p.id).length, changes: changesOf(ws, p.id).length };
  counts.backlog = sprintsOf(p).length;
  for (const [v, name] of viewsFor(p)) out.push({ id: `v-${v}`, kind: 'view', view: v, chapter: '', name, count: counts[v], missing: 0, group: 'views' });
  return out;
}

/** Ansichten mit eigenem Dokument (Ende des Inhalts). */
export const CONTENTS_VIEWS: readonly (readonly [ContentsView, string])[] = [
  ['risks', 'Risikoliste'],
  ['changes', 'Änderungsanträge'],
  ['psp', 'Projektstrukturplan (PSP)'],
  ['gantt', 'Balkenplan (Gantt)'],
  ['net', 'Netzplan'],
  // V213 (F-104): Backlog mit Sprints – nur bei agilem/hybridem Vorgehen (viewsFor)
  ['backlog', 'Product Backlog und Sprints'],
  // V154 (F-236 B): Layout-Vorlage – Regeln für alle Dokumente
  ['layout', 'Layout-Vorlage'],
];

/** V213: Ansichten des Projekts im Inhalt – „Backlog“ nur, wenn das Projekt agil oder hybrid ist. */
export const viewsFor = (p: Project): readonly (readonly [ContentsView, string])[] => CONTENTS_VIEWS.filter(([v]) => v !== 'backlog' || scrumOn(p));

/** V181 (F-141, Doc „Projekte in der Suche“ S2): nur Namen und Kapitel – ohne Zeilen zu zählen (für die Suche bei jedem Tastendruck). */
export function contentsNames(ws: Workspace, p: Project): Pick<ContentsEntry, 'id' | 'kind' | 'chapter' | 'name' | 'view'>[] {
  return [
    ...Fk.templateOf(ws, p).forms.map((f) => ({ id: f.id, kind: 'form' as const, chapter: f.chapter, name: Fk.shownName(f.name) })),
    { id: 'an-fb', kind: 'view' as const, view: 'feedback' as const, chapter: 'A', name: 'Problemstellungen (Meldungen)' },
    { id: 'an-dc', kind: 'view' as const, view: 'decide' as const, chapter: 'B', name: 'Entscheidungsvorlagen' },
    ...viewsFor(p).map(([v, name]) => ({ id: `v-${v}`, kind: 'view' as const, view: v, chapter: '', name })),
  ];
}
