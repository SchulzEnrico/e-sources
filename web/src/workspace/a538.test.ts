/** A538 (F-290, P12): Case direkt im Projekt anlegen */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk } from './caseDeskId';
import { planSize } from './casePlan';
import { projectsOfCase } from './caseTime';
import { viewById, viewsOf } from './notes';
import { type CaseWish, casesOfProject, freeCases, projectOfCase, projectSheets } from './projectCase';
import { projectById } from './projects';
import { researchView } from './research';
import type { Note, NoteView, Project, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { padsOf } from './pads';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const note = (id: string, project?: string): Note => ({ id, text: id, created: 1, changed: 1, ...(project ? { project } : {}) }) as unknown as Note;
const view = (id: string, kind: NoteView['kind'], ids: string[]): NoteView => ({ id, kind, name: `Sheet ${id}`, ids }) as NoteView;
const mit = (): Workspace => {
  let w: Workspace = { ...bm(base(), 4), projects: [{ id: 'p', name: 'Webseite' }, { id: 'q', name: 'Umzug' }] as Project[], notes: [note('n1', 'p'), note('n2', 'p'), note('n3', 'q')], noteViews: [view('v1', 'block', ['n1']), view('v2', 'todo', ['n1', 'n2', 'n3']), view('v3', 'todo', ['n3'])] };
  for (const [i, id] of ['a', 'b'].entries()) w = run(w, { type: 'portalSet', edit: { k: 'new', id, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id, ids: [`b${i}`] } } as Action);
  return w;
};
const wish = (x: Partial<CaseWish> = {}): Action => ({ type: 'projectCase', wish: { id: 'c', project: 'p', name: 'Recherche', sets: ['a'], sheets: ['v1', 'v2'], ...x } });
const c = (w: Workspace, id = 'c') => w.scenarios.find((x) => x.id === id)!;

describe('A538 Was zum Projekt gehört', () => {
  it('nur Sheets mit Notizen aus dem Projekt, nach Art', () => expect(projectSheets(mit(), 'p').map((s) => [s.id, s.group, s.n])).toEqual([['v2', 'tasks', 2], ['v1', 'notes', 1]]));
  it('der Recherche-Notizblock steht vorn, auch wenn er leer ist', () => { const w = mit(); w.noteViews = [...w.noteViews!, { ...view('r', 'block', []), research: { project: 'p' } }]; expect(projectSheets(w, 'p')[0]!.id).toBe('r'); expect(projectSheets(w, 'q').some((s) => s.id === 'r')).toBe(false); });
  it('Tagesboards nicht', () => { const w = mit(); w.noteViews = w.noteViews!.map((v) => (v.id === 'v2' ? { ...v, dayOf: { sheet: 'x', date: '2026-12-26' } } : v)); expect(projectSheets(w, 'p').map((s) => s.id)).toEqual(['v1']); });
});
describe('A538 Anlegen', () => {
  const w = run(mit(), wish());
  it('Case nennt sein Projekt, Collection als Slot, Notizen und Tasks je ein Pad mit eigenem Platz', () => {
    expect(c(w)).toMatchObject({ project: 'p', sets: ['a'], name: 'Recherche' }); expect(planSize(c(w).plan)).toEqual({ slots: 1, pads: 2 });
    expect(c(w).plan!.pads!.map((x) => x.sheets)).toEqual([['v1'], ['v2']]); expect(c(w).plan!.pads!.every((x) => x.slot)).toBe(true);
  });
  it('mehrere derselben Art sind Reiter eines Pads', () => { const x = run(mit(), wish({ sheets: ['v2', 'v3'] })); expect(c(x).plan!.pads).toHaveLength(1); expect(c(x).plan!.pads![0]).toMatchObject({ sheets: ['v2', 'v3'], active: 'v2' }); });
  it('nur Collections: ohne Plan, wie im Cockpit angelegt', () => { const x = run(mit(), wish({ sheets: [], sets: ['a', 'b'] })); expect(c(x).plan).toBeUndefined(); expect(c(x).sets).toEqual(['a', 'b']); });
  it('nur Pads, nichts angehakt, unbekanntes Projekt', () => {
    expect(planSize(c(run(mit(), wish({ sets: [] }))).plan)).toEqual({ slots: 0, pads: 2 }); expect(c(run(mit(), wish({ sets: [], sheets: [] }))).project).toBe('p');
    const m = mit(); expect(run(m, wish({ project: 'weg' }))).toBe(m);
  });
  it('gelöschte Collections und Sheets kommen nicht hinein', () => { const x = run(mit(), wish({ sets: ['a', 'weg'], sheets: ['v1', 'weg'] })); expect(c(x).sets).toEqual(['a']); expect(c(x).plan!.pads).toHaveLength(1); });
  it('neue Sheets: Recherche-Notizblock des Projekts und To-do', () => {
    const x = run(mit(), wish({ sheets: [], make: [{ id: 'm1', kind: 'block', name: 'Recherche · Webseite', research: true }, { id: 'm2', kind: 'todo', name: 'To-do' }] }));
    expect(researchView(x, 'p')!.id).toBe('m1'); expect(viewById(x, 'm2')!.kind).toBe('todo'); expect(c(x).plan!.pads).toHaveLength(2);
    const back = run(x, { type: 'projectCaseUndo', id: 'c', made: ['m1', 'm2'] }); expect(back.scenarios).toHaveLength(0); expect(viewsOf(back)).toHaveLength(3);
  });
  it('Rückgängig lässt ein neues Sheet stehen, sobald etwas darin steht', () => {
    let x = run(mit(), wish({ sheets: [], make: [{ id: 'm1', kind: 'todo', name: 'To-do' }] })); x = { ...x, noteViews: x.noteViews!.map((v) => (v.id === 'm1' ? { ...v, ids: ['n3'] } : v)) };
    expect(viewById(run(x, { type: 'projectCaseUndo', id: 'c', made: ['m1'] }), 'm1')).toBeTruthy();
  });
  it('nimmt den Space des Projekts', () => { const m = mit(); const x = run({ ...m, spheres: [{ id: 's', name: 'Firma' }], projects: m.projects!.map((p) => ({ ...p, space: 's' })) }, wish()); expect(c(x).space).toBe('s'); });
  it('Aufrufen öffnet Portal und Pads auf einem eigenen Desk', () => { const x = run(w, { type: 'caseOpen', caseId: 'c', setup, max: 4 }); expect(x.panels.filter((p) => p.win === caseDesk('c')).map((p) => p.set)).toEqual(['a']); expect(padsOf(x).filter((p) => p.desk === caseDesk('c'))).toHaveLength(2); });
});
describe('A538 Zuordnung', () => {
  const w = run(mit(), wish(), { type: 'caseAdd', id: 'd', space: '', name: 'Alltag' }); const p = () => projectById(w, 'p')!;
  it('mehrere Cases je Projekt, freie bleiben frei', () => { const x = run(w, wish({ id: 'e', name: 'Bericht' })); expect(casesOfProject(x, p()).map((y) => y.id)).toEqual(['c', 'e']); expect(freeCases(x).map((y) => y.id)).toEqual(['d']); });
  it('zuordnen und herausnehmen, sonst bleibt alles', () => { const x = run(w, { type: 'caseProject', id: 'd', project: 'p' }); expect(projectOfCase(x, c(x, 'd'))!.id).toBe('p'); expect(c(run(w, { type: 'caseProject', id: 'c', project: null }))).toEqual((({ project: _p, ...r }) => r)(c(w))); }); // eslint-disable-line @typescript-eslint/no-unused-vars
  it('der ältere Verweis am Projekt zählt mit und geht beim Herausnehmen', () => { const x = run(w, { type: 'projectEdit', id: 'q', patch: { scope: 'd' } }); expect(casesOfProject(x, projectById(x, 'q')!).map((y) => y.id)).toEqual(['d']); expect(projectById(run(x, { type: 'caseProject', id: 'd', project: null }), 'q')!.scope).toBeUndefined(); });
  it('umbenennen, färben und Plan ändern lassen das Projekt stehen', () => expect(c(run(w, { type: 'caseEdit', id: 'c', name: 'Neu', color: '#d3514a' }, { type: 'casePlanSet', caseId: 'c', sets: ['b'] })).project).toBe('p'));
  it('gelöschtes Projekt: der Case bleibt und ist frei', () => { const x = { ...w, projects: w.projects!.filter((y) => y.id !== 'p') }; expect(projectOfCase(x, c(x))).toBeUndefined(); expect(freeCases(x).map((y) => y.id)).toEqual(['c', 'd']); });
  it('Speichern, Laden und Abgleich behalten das Projekt', () => { expect(c(reread(w)).project).toBe('p'); expect(c(merge(w, w, mit())).project).toBe('p'); });
  it('Termine kommen auch aus dem Projekt des Case', () => expect(projectsOfCase(w, 'c').map((x) => x.id)).toEqual(['p']));
});
