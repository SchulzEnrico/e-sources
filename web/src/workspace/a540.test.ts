/** A540 (F-290, Doc A531): Case-Vorlagen nehmen Plan, Pads, Stammplatz, alle Spaces und das Projekt mit */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import * as Co from './caseOpen';
import { setsOfCase } from './caseSets';
import * as CT from './caseTemplates';
import { homeOf } from './homePlace';
import { idsIn, viewById } from './notes';
import { padsOn } from './pads';
import { CASE_TPL_TEXT as TT } from './terms';
import { EN } from './terms.en';
import * as T from './tree';
import type { CasePlan, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
let n = 0; const nid = () => `x${++n}`;
const TREE: T.Node = { dir: 'row', sizes: [0.6, 0.4], children: [{ id: 's1' }, { dir: 'col', sizes: [0.5, 0.5], children: [{ id: 's2' }, { id: 's3' }] }] };
const PLAN: CasePlan = { tree: TREE, slots: { s1: ['a'], s2: ['b'] }, stage: 's1', fixed: true, pads: [
  { sheets: ['todo', 'doc:d1', 'brett'], active: 'brett', slot: 's3' }, { sheets: ['app:zen'], place: { x: 0.1, y: 0.1, w: 0.3, h: 0.3 } }, { sheets: ['doc:d1'], docked: true },
] };
const HOME = homeOf(TREE, 's2')!;
/** Case „Kunde“ in „Firma“ und „Privat“, Projekt „Webseite“, zwei Collections, Pads mit To-do-Liste, Doc, Board und ES-zen */
const mit = (): Workspace => {
  const w = run(bm(base(), 3), { type: 'spaceAdd', id: 'f', name: 'Firma' }, { type: 'spaceAdd', id: 'v', name: 'Privat' }, { type: 'caseAdd', id: 'c', space: 'f', name: 'Kunde' },
    { type: 'portalSet', edit: { k: 'new', id: 'a', name: 'Mail' } }, { type: 'portalSet', edit: { k: 'sources', id: 'a', ids: ['b0'] } }, { type: 'portalSet', edit: { k: 'new', id: 'b', name: 'Shop' } }, { type: 'portalSet', edit: { k: 'sources', id: 'b', ids: ['b1'] } });
  const now = 1; const note = { id: 'n1', text: 'geheim', created: now, changed: now };
  return { ...w, spheres: w.spheres.map((s) => (s.id === 'f' ? { ...s, work: true as const } : s)), portalSets: w.portalSets!.map((s) => (s.id === 'b' ? { ...s, home: HOME } : s)), projects: [{ id: 'p', name: 'Webseite' } as never], notes: [note as never], docs: [{ id: 'd1', name: 'Vertrag' } as never],
    noteViews: [{ id: 'todo', kind: 'todo', name: 'To-do Kunde', ids: ['n1'] }, { id: 'brett', kind: 'kanban', name: 'Board Kundenliste', ids: [], cols: [{ id: 'k1', name: 'Neu', ids: ['n1'], state: 'open', color: 'green' }, { id: 'k2', name: 'Fertig', ids: [], state: 'done', wip: 3 }] }],
    scenarios: w.scenarios.map((c) => ({ ...c, more: ['v'], project: 'p', sets: ['a', 'b'], plan: PLAN })) };
};
const vorlage = (w = mit()) => CT.templateFromCase(w, 'c', '', nid)!;
const neu = (w: Workspace, t = vorlage()) => { const r = CT.applyTemplate(w, t, nid)!; const x = run(w, { type: 'caseTpl', ws: r.ws }); return { r, w: x, c: x.scenarios.find((s) => s.id === r.caseId)! }; };

describe('A540 speichern', () => {
  it('Plan mit Namen statt Kennungen, Main Stage, Stammplatz, Spaces und Projekt', () => {
    const t = vorlage(); expect(t).toMatchObject({ name: 'Kunde', space: 'Firma', work: true, more: [{ name: 'Privat' }], project: 'Webseite' });
    expect(t.plan).toMatchObject({ slots: { s1: ['Mail'], s2: ['Shop'] }, stage: 's1', fixed: true }); expect(t.sets.map((s) => !!s.home)).toEqual([false, true]);
  });
  it('Pads kommen als leere Sheets, nie mit Inhalt oder Verweis; Dokumente bleiben draußen', () => {
    const w = mit(); const t = vorlage(w); expect(t.sheets).toEqual([{ id: 'b1', kind: 'todo', name: 'To-do {case}' }, { id: 'b2', kind: 'kanban', name: 'Board Kundenliste', cols: [{ name: 'Neu', state: 'open', color: 'green' }, { name: 'Fertig', state: 'done', wip: 3 }] }]);
    expect(t.plan!.pads!.map((p) => p.sheets)).toEqual([['b1', 'b2'], ['app:zen']]); expect(t.plan!.pads![0]).toMatchObject({ active: 'b2', slot: 's3' });
    expect(JSON.stringify(t)).not.toMatch(/geheim|Vertrag|doc:|n1/); expect(CT.leftOut(w, w.scenarios[0]!)).toBe(2);
  });
  it('nur Doc im Pad: der Platz geht an die Nachbarn', () => {
    const w = mit(); w.scenarios = [{ ...w.scenarios[0]!, plan: { ...PLAN, pads: [{ sheets: ['doc:d1'], slot: 's3' }] } }]; const t = vorlage(w);
    expect(T.leaves(t.plan!.tree!)).toEqual(['s1', 's2']); expect(t.plan!.pads).toBeUndefined(); expect(t.sheets).toBeUndefined();
  });
  it('übersteht Laden, Fremdes fällt heraus, ältere Vorlagen bleiben gleich', () => {
    const w = CT.saveTemplate(mit(), vorlage())!; expect(reread(w).caseTemplates).toEqual(w.caseTemplates);
    const raw = JSON.parse(JSON.stringify(w.caseTemplates)); raw[0].plan.slots.s1.push('Fremd'); raw[0].plan.pads[0].sheets.push('todo'); raw[0].sheets.push({ id: 'q', kind: 'x', name: 'Q' }, null, { id: 'z', kind: 'todo', name: 'ungenutzt' }); raw[0].more.push(7);
    expect(CT.parseCaseTemplates(raw)).toEqual(w.caseTemplates);
    const alt = { id: 'o', name: 'Alt', space: 'Firma', layouts: [], sets: [{ name: 'Mail', urls: ['https://m.example/'] }] }; expect(CT.parseCaseTemplates([alt])).toEqual([alt]); expect(CT.parseCaseTemplates([{ ...alt, plan: 5, sheets: 'x' }])).toEqual([alt]);
  });
  it('ein Case nur mit Pads lohnt sich auch', () => {
    const w = mit(); w.scenarios = [{ id: 'c', name: 'Kunde', space: 'f', plan: { slots: {}, pads: [{ sheets: ['todo'] }] } }]; const t = vorlage(w); expect(CT.hasContent(t)).toBe(true); expect(CT.parseCaseTemplates([t])).toEqual([t]);
    const { w: x, r } = neu(w, t); expect(Co.openCase(x, r.caseId, setup, 6)).toBeTruthy();
  });
});

describe('A540 anlegen', () => {
  it('kein Desk ändert sich, der Case hat Plan, Spaces und Projekt', () => {
    const w0 = mit(); const { r, w, c } = neu(w0); expect(w.panels).toBe(w0.panels); expect(w.windows).toBe(w0.windows); expect(w.activeCase).toBe(w0.activeCase); expect(w.pads).toBe(w0.pads);
    expect(c).toMatchObject({ name: 'Kunde 2', space: 'f', more: ['v'], project: 'p', sets: ['a', 'b'] }); expect(r).toMatchObject({ sets: 2, newSets: 0, pads: 2, project: 'Webseite', newSpace: false });
    expect(c.plan).toMatchObject({ tree: TREE, slots: { s1: ['a'], s2: ['b'] }, stage: 's1', fixed: true });
  });
  it('Sheets sind neu, leer und heißen nach dem neuen Case; das Board hat seine Spalten', () => {
    const w0 = mit(); const { w, c } = neu(w0); const [todo, brett] = c.plan!.pads![0]!.sheets.map((s) => viewById(w, s)!);
    expect(todo).toMatchObject({ kind: 'todo', name: 'To-do Kunde 2' }); expect(brett!.name).toBe('Board Kundenliste 2'); expect(c.plan!.pads![0]!.active).toBe(brett!.id); for (const v of [todo!, brett!]) expect(idsIn(v)).toEqual([]);
    expect(brett!.cols!.map((x) => [x.name, x.state, x.color, x.wip, x.ids])).toEqual([['Neu', 'open', 'green', undefined, []], ['Fertig', 'done', undefined, 3, []]]); expect(new Set([...brett!.cols!.map((x) => x.id), 'k1', 'k2']).size).toBe(4);
    expect(viewById(w, 'todo')).toEqual(viewById(w0, 'todo'));
  });
  it('auf einem leeren Gerät: neue Collections mit Stammplatz, ohne Spaces und Projekt', () => {
    const { r, w, c } = neu(base()); expect(r).toMatchObject({ newSets: 2, newSpace: false }); expect(r.project).toBeUndefined(); expect(c).toMatchObject({ name: 'Kunde', space: '' }); expect(c).not.toHaveProperty('more'); expect(c).not.toHaveProperty('project'); expect(w.spheres).toEqual([]);
    const [mail, shop] = setsOfCase(w, c); expect(mail).not.toHaveProperty('home'); expect(shop!.home).toEqual(HOME); expect(c.plan!.slots).toEqual({ s1: [mail!.id], s2: [shop!.id] });
  });
  it('vorhandene Collection behält ihren eigenen Stammplatz, fehlende Spaces kommen dazu', () => {
    const w0 = run(base(), { type: 'spaceAdd', id: 'v', name: 'privat' }, { type: 'portalSet', edit: { k: 'new', id: 'z', name: 'shop' } }); const { w, c, r } = neu(w0);
    expect(w.portalSets!.find((s) => s.id === 'z')).not.toHaveProperty('home'); expect(r.newSpace).toBe(true); expect(w.spheres.map((s) => [s.name, !!s.work])).toEqual([['privat', false], ['Firma', true]]); expect(c.space).toBe(w.spheres[1]!.id); expect(c.more).toEqual(['v']);
  });
  it('Aufrufen zeigt die ganze Aufteilung als eigenen Desk', () => {
    const { w, r } = neu(mit()); const o = Co.openCase(w, r.caseId, setup, 6)!; expect(o.already).toBe(false); const pads = padsOn(o.ws, o.win); expect(pads).toHaveLength(2);
    const arr = Object.entries(o.ws.layouts).find(([k]) => k.startsWith(`${o.win}/`))![1]; expect(Object.keys(arr.areas)).toHaveLength(2); expect(Object.values(arr.pads ?? {})).toHaveLength(1); expect(o.ws.panels.filter((p) => !p.win)).toEqual(w.panels.filter((p) => !p.win));
  });
  it('zu viele Cases: nichts entsteht, auch kein Space', () => {
    const w0 = mit(); const voll = { ...w0, scenarios: Array.from({ length: 60 }, (_, i) => ({ ...w0.scenarios[0]!, id: `c${i}`, name: `C${i}` })) }; expect(CT.applyTemplate(voll, vorlage(), nid)).toBeNull();
  });
});

describe('A540 Abgleich und Texte', () => {
  it('eine gelöschte Vorlage kommt vom anderen Gerät nicht zurück', () => {
    const a0 = run(mit(), { type: 'caseTpl', ws: CT.saveTemplate(mit(), vorlage())! }); const id = a0.caseTemplates![0]!.id; const a = run(a0, { type: 'caseTpl', ws: CT.removeTemplate(a0, id) });
    expect(merge(a0, a, a0).caseTemplates ?? []).toEqual([]); expect(merge(a0, a0, a).caseTemplates ?? []).toEqual([]);
  });
  it('Vorschau und Meldungen nennen Pads und Projekt, deutsch und englisch', () => {
    const t = vorlage(); expect(CT.previewOf(t)).toMatchObject({ more: ['Privat'], project: 'Webseite', pads: [{ names: ['To-do Kunde', 'Board Kundenliste'], fixed: true }, { names: ['ES-zen'], fixed: false }] });
    expect(TT.saved('X', 2, 1)).toBe('Vorlage „X“ gespeichert – 2 Collections, 1 Pad.'); expect(TT.saved('X', 0, 1)).toBe('Vorlage „X“ gespeichert – 1 Pad.');
    expect(TT.applied('X', { sets: 2, newSets: 1, pads: 1, project: 'P' })).toBe('Case „X“ angelegt. 2 Collections, davon 1 neu. 1 Pad mit leeren Sheets. Er gehört zum Projekt „P“. Dein Desk bleibt, wie er ist.');
    const en = (EN as unknown as { CASE_TPL_TEXT: typeof TT }).CASE_TPL_TEXT; expect(Object.keys(en).sort()).toEqual(Object.keys(TT).sort());
  });
  it('Name des Case nur als ganzes Wort', () => {
    const w = mit(); w.scenarios = [{ ...w.scenarios[0]!, name: 'KI', plan: { slots: {}, pads: [{ sheets: ['todo', 'brett'] }] } }]; w.noteViews = w.noteViews!.map((v) => ({ ...v, name: v.id === 'todo' ? 'KI, Kiosk' : 'Kiosk' }));
    expect(vorlage(w).sheets!.map((s) => s.name)).toEqual(['{case}, Kiosk', 'Kiosk']);
  });
});
