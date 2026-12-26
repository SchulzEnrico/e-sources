/** A543 (F-290): „Case schließen“ zurücknehmen; neue Karten im Case eines Projekts gehören zum Projekt */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk } from './caseDeskId';
import { caseIsOpen, closeCase } from './caseOpen';
import { canReopen, caseGone, lastCaseGone, noteCaseGone } from './caseReopen';
import { newNoteProject, scopeProject, setDeskScope } from './deskProject';
import * as LU from './layoutUndo';
import { createView, noteById, viewById } from './notes';
import { padsOf, padsOn } from './pads';
import { makeProjectCase } from './projectCase';
import { addTask } from './sheets';
import { sheetProject } from './taskDesk';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { viewOf } from './workspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const D = caseDesk('c'); const am = { ...setup, win: D };
const mit = (): Workspace => {
  let w = run(bm(base(), 8), { type: 'caseAdd', id: 'c', space: '', name: 'Bewerbung' });
  ['a', 'b', 'd'].forEach((id, i) => { w = run(w, { type: 'portalSet', edit: { k: 'new', id, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id, ids: [`b${i * 2}`, `b${i * 2 + 1}`] } }, { type: 'caseSet', caseId: 'c', set: id, on: true }); });
  w = createView(w, 'todo', 'Liste', { id: 'v' }).ws;
  w = run(w, { type: 'caseOpen', caseId: 'c', setup, max: 4 });
  return { ...w, pads: [...padsOf(w), { id: 'pad', desk: D, sheets: ['v'], active: 'v' }] };
};
const zu = (w: Workspace) => run(w, { type: 'returnAll', win: D });
const lage = (w: Workspace) => ({ p: w.panels.filter((p) => p.win === D), v: viewOf(w, am).slots.map((s) => [s.panels.map((p) => p.id), s.rect]), dock: viewOf(w, am).dock.map((p) => p.id), pads: padsOn(w, D) });

describe('A543 Case schließen zurücknehmen', () => {
  it('liegt wieder genau so da, auch nach Verschieben und ins Dock Legen', () => {
    let w = mit(); const id = w.panels.find((p) => p.win === D && p.set === 'b')!.id; w = run(w, { type: 'portalDock', setup: am, id }); const vor = lage(w); expect(vor.dock).toEqual([id]); expect(vor.pads).toHaveLength(1);
    const g = caseGone(w, D)!; const x = zu(w); expect(caseIsOpen(x, 'c')).toBe(false); const y = run(x, { type: 'caseReopen', gone: g }); expect(lage(y)).toEqual(vor); expect(y.activeCase?.[D]).toBe('c'); expect(lage(reread(y)).v).toEqual(vor.v);
  });
  it('was seitdem geändert wurde, bleibt', () => {
    const w = mit(); const g = caseGone(w, D)!; let x = zu(w); x = run(x, { type: 'renameWindow', win: '', name: 'x' }, { type: 'caseEdit', id: 'c', name: 'Stelle' }); x = createView(x, 'todo', 'Neu', { id: 'n' }).ws; const y = run(x, { type: 'caseReopen', gone: g });
    expect(viewById(y, 'n')).toBeDefined(); expect(y.windows.find((v) => v.id === D)!.name).toBe('Stelle'); expect(y.panels.filter((p) => !p.win)).toEqual(x.panels.filter((p) => !p.win));
  });
  it('gelöschte Collection: das Portal kommt ohne ihren Verweis', () => { const w = mit(); const g = caseGone(w, D)!; const x = zu(w); const y = run({ ...x, portalSets: x.portalSets!.filter((s) => s.id !== 'a') }, { type: 'caseReopen', gone: g }); expect(y.panels.filter((p) => p.win === D && p.set === 'a')).toHaveLength(0); expect(y.panels.filter((p) => p.win === D)).toHaveLength(3); });
  it('gelöschter oder schon wieder offener Case: nichts passiert', () => {
    const w = mit(); const g = caseGone(w, D)!; const x = zu(w); const ohne = { ...x, scenarios: [] }; expect(canReopen(ohne, g)).toBe(false); expect(run(ohne, { type: 'caseReopen', gone: g })).toBe(ohne);
    const auf = run(x, { type: 'caseOpen', caseId: 'c', setup, max: 4 }); expect(canReopen(auf, g)).toBe(false); expect(run(auf, { type: 'caseReopen', gone: g })).toBe(auf);
  });
  it('freie Desks sind nicht gemeint', () => { const w = run(mit(), { type: 'addDesk', win: 'd2' } as Action); expect(caseGone(w, 'd2')).toBeUndefined(); expect(caseGone(w, '')).toBeUndefined(); expect(closeCase(w, 'd2')).toBe(w); });
  it('⌘Z: der jüngste Schritt zuerst, ein schon zurückgeholter zählt nicht', () => {
    const w = mit(); const gone = caseGone(w, D)!; const x = zu(w); const list = LU.pushSnap([LU.layoutSnap(w)], { ...LU.layoutSnap(w), gone }); expect(list).toHaveLength(2); expect(LU.popSnap(x, list)!.snap.gone).toBe(gone);
    const y = run(x, { type: 'caseReopen', gone }); expect(LU.popSnap(y, list)?.snap.gone).toBeUndefined();
  });
  it('Alt+Z: nur, wenn danach nichts anderes geschlossen wurde', () => { const w = mit(); const g = caseGone(w, D, 100)!; const x = zu(w); noteCaseGone(g); expect(lastCaseGone(x, 50)).toBe(g); expect(lastCaseGone(x, 200)).toBeUndefined(); expect(lastCaseGone(w, 50)).toBeUndefined(); noteCaseGone(undefined); expect(lastCaseGone(x)).toBeUndefined(); });
  it('Abgleich: der zurückgeholte Desk gewinnt gegen das Schließen', () => {
    vi.useFakeTimers(); try { vi.setSystemTime(1e12); const w = mit(); const g = caseGone(w, D)!; vi.setSystemTime(1e12 + 5000); const x = zu(w); vi.setSystemTime(1e12 + 9000); const y = run(x, { type: 'caseReopen', gone: g });
      for (const m of [merge(w, x, y), merge(w, y, x)]) { expect(m.panels.filter((p) => p.win === D)).toHaveLength(3); expect(m.windows.some((v) => v.id === D)).toBe(true); expect(padsOn(m, D)).toHaveLength(1); } } finally { vi.useRealTimers(); }
  });
});

describe('A543 Neue Karten gehören zum Projekt', () => {
  afterEach(() => setDeskScope({}));
  const pj = (): Workspace => ({ ...base(), projects: [{ id: 'p', name: 'Webseite' }] as unknown as Workspace['projects'] });
  it('am Desk des Case das Projekt des Case, die Suche bleibt unbegrenzt', () => { setDeskScope({ win: D, caseProject: 'p' }); expect(newNoteProject()).toBe('p'); expect(scopeProject()).toBeUndefined(); });
  it('eine eigene Bindung geht vor, auch wenn sie neue Notizen nicht zuordnet', () => { setDeskScope({ win: D, project: 'q', caseProject: 'p' }); expect(newNoteProject()).toBe('q'); setDeskScope({ win: D, project: 'q', assign: false, caseProject: 'p' }); expect(newNoteProject()).toBeUndefined(); });
  it('die im Projekt angelegte To-do-Liste gibt ihr Projekt weiter, auch auf dem freien Desk', () => {
    let w = makeProjectCase(pj(), { id: 'c', project: 'p', name: 'Los', sets: [], sheets: [], make: [{ id: 't', kind: 'todo', name: 'Aufgaben' }] }); expect(sheetProject(viewById(w, 't')!)).toBe('p');
    const r = addTask(w, 't', 'Karte')!; expect(noteById(r.ws, r.id)!.project).toBe('p'); w = reread(r.ws); expect(viewById(w, 't')!.owner).toEqual({ kind: 'project', id: 'p' });
    const ohne = { ...r.ws, projects: [] }; const z = addTask(ohne, 't', 'Später')!; expect(noteById(z.ws, z.id)!.project).toBeUndefined();
  });
  it('„Rückgängig“ nimmt die leere Liste weiter mit', () => { const w = run(pj(), { type: 'projectCase', wish: { id: 'c', project: 'p', name: 'Los', sets: [], sheets: [], make: [{ id: 't', kind: 'todo', name: 'Aufgaben' }] } }); expect(viewById(run(w, { type: 'projectCaseUndo', id: 'c', made: ['t'] }), 't')).toBeUndefined(); });
});

describe('A543 Case umbenennen', () => {
  const w0 = (): Workspace => { let w = run(base(), { type: 'caseAdd', id: 'c', space: '', name: 'Kunde' }); for (const [id, name] of [['t', 'To-do Kunde'], ['e', 'Eigene Liste'], ['f', 'Notizen Kunde']] as const) w = createView(w, id === 'f' ? 'block' : 'todo', name, { id }).ws; return { ...w, scenarios: w.scenarios.map((c) => ({ ...c, plan: { slots: {}, pads: [{ sheets: ['t', 'e'] }] } as unknown as typeof c.plan })) }; };
  const name = (w: Workspace, id: string) => viewById(w, id)!.name;
  it('seine Liste heißt mit, eigene Namen und fremde Sheets bleiben', () => { const w = run(w0(), { type: 'caseEdit', id: 'c', name: 'Meier' }); expect([name(w, 't'), name(w, 'e'), name(w, 'f')]).toEqual(['To-do Meier', 'Eigene Liste', 'Notizen Kunde']); expect(name(run(w, { type: 'caseEdit', id: 'c', name: 'Kunde' }), 't')).toBe('To-do Kunde'); });
  it('gibt es den Namen schon oder ändert sich nur die Farbe, bleibt alles', () => { const w = createView(w0(), 'todo', 'To-do Meier', { id: 'x' }).ws; expect(name(run(w, { type: 'caseEdit', id: 'c', name: 'Meier' }), 't')).toBe('To-do Kunde'); expect(run(w0(), { type: 'caseEdit', id: 'c', color: '#ff0000' }).noteViews!.map((v) => v.name)).toEqual(['To-do Kunde', 'Eigene Liste', 'Notizen Kunde']); });
});
