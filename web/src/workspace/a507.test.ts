/** A507 (Enrico 24.12.2026: „Cases und Layouts sollen keinen Zusammenhang haben“): F-53, F-116, F-290 */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import * as CT from './caseTemplates';
import { callCase, setsOfCase } from './caseSets';
import { layoutsOf } from './deskLayouts';
import { panelsOfSet } from './portalSets';
import { CASE_SET_TEXT as ST, CASE_TEXT } from './terms';
import { EN } from './terms.en';
import { TOURS } from './tour';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';

const { setup, base, reread } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
let n = 0; const nid = () => `n${++n}`; const call = { setup, max: 9 };
const one = (g: Record<string, unknown>) => Object.values(g)[0] as string;
const desk = one(import.meta.glob('../components/DeskLayouts.tsx', { query: '?raw', import: 'default', eager: true }));
const named = one(import.meta.glob('../components/NamedPortals.tsx', { query: '?raw', import: 'default', eager: true }));
const over = one(import.meta.glob('../components/Overview.tsx', { query: '?raw', import: 'default', eager: true }));
const app = one(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }));

/** Vorlage, wie A504 bis A506 sie gespeichert haben */
const tab = (id: string, url?: string) => ({ id, ...(url ? { url } : {}) });
const alt = (more: object = {}) => ({
  id: 'v', name: 'Kunde', space: 'Firma', work: true, color: '#64a970',
  layouts: [
    { name: 'Büro', content: { panels: [
      { id: 'p1', name: 'Mail', tabs: [tab('t1', 'https://mail.example/'), tab('t2', 'https://mail.example/kalender')], activeTab: 't1', tint: { frame: '#d3514a', accent: '#d3514a' } },
      { id: 'p2', name: 'Portal 2', tabs: [tab('t3', 'https://shop.example/')], activeTab: 't3' },
      { id: 'p3', name: 'Portal 3', tabs: [tab('t4')], activeTab: 't4' },
      { id: 'p4', name: 'Jobsuche 2', tabs: [tab('t5', 'https://zehn.example/')], activeTab: 't5' },
    ], layouts: {}, preferred: {}, areaNames: [] } },
    { name: 'Termin', content: { panels: [{ id: 'q1', name: ' mail', tabs: [tab('u1', 'https://mail.example/'), tab('u2', 'https://post.example/')], activeTab: 'u1' }], layouts: {}, preferred: {}, areaNames: [] } },
  ],
  sets: [{ name: 'Jobsuche', urls: ['https://eins.example/', 'https://zehn.example/'], panels: ['p4'] }],
  group: { name: 'Fokus', panels: ['p1'] }, ...more,
});

describe('A507: Vorlagen aus alten Layouts', () => {
  it('Portale werden benannte Portale, gleiche Namen eins, „Portal 2“ heißt nach seiner Seite, Leeres und schon Erfasstes fehlt', () => {
    const t = CT.parseCaseTemplates([alt()])[0]!;
    expect(t.sets).toEqual([
      { name: 'Jobsuche', urls: ['https://eins.example/', 'https://zehn.example/'] },
      { name: 'Mail', urls: ['https://mail.example/', 'https://mail.example/kalender', 'https://post.example/'], tint: { frame: '#d3514a', accent: '#d3514a' } },
      { name: 'shop.example', urls: ['https://shop.example/'] },
    ]);
    expect(t).toMatchObject({ name: 'Kunde', space: 'Firma', work: true, color: '#64a970', group: { name: 'Fokus', panels: [] } });
  });
  it('gespeichert mit leerem `layouts` und Liste `panels` in der Gruppe, sonst fällt sie auf A505 und A506 weg; zweimal laden ändert nichts', () => {
    const w = { ...base(), caseTemplates: CT.parseCaseTemplates([alt()]) }; const raw = JSON.parse(JSON.stringify(w.caseTemplates))[0];
    expect(raw.layouts).toEqual([]); expect(raw.group.panels).toEqual([]); expect(raw.sets.length).toBeGreaterThan(0); expect(reread(w).caseTemplates).toEqual(w.caseTemplates);
  });
  it('nur Layouts, noch ohne `sets` (vor A505): bleibt erhalten; kaputte Einträge stören nicht', () => {
    expect(CT.parseCaseTemplates([alt({ sets: undefined })])[0]!.sets.map((s) => s.name)).toEqual(['Mail', 'shop.example', 'Jobsuche 2']);
    expect(CT.parseCaseTemplates([alt({ layouts: [null, { content: { panels: [null, { name: 'X' }] } }], sets: 7 }), alt({ id: 'z', layouts: [], sets: [] })]).map((t) => t.sets)).toEqual([[{ name: 'X', urls: [] }]]);
  });
});

describe('A507: ein Case fasst kein Layout an', () => {
  it('Vorlage anlegen: Portale kommen auf den Desk, wie er ist, kein neues Layout', () => {
    for (const t of [...CT.BUILTIN_TEMPLATES, CT.parseCaseTemplates([alt()])[0]!]) {
      const w0 = base(); const r = CT.applyTemplate(w0, t, '', nid, undefined, call)!; const w = run(w0, { type: 'replace', ws: r.ws });
      expect(layoutsOf(w, '').list.map((l) => l.id)).toEqual(layoutsOf(w0, '').list.map((l) => l.id)); for (const p of w0.panels) expect(w.panels.some((x) => x.id === p.id)).toBe(true);
      const sets = setsOfCase(w, w.scenarios.find((c) => c.id === r.caseId)!); expect(sets).toHaveLength(t.sets.length); for (const s of sets) expect(panelsOfSet(w, s.id, '').length).toBeGreaterThan(0); expect(CT.landsHere(r)).toBe(true);
    }
  });
  it('Case ohne Portale: gewählt, sonst passiert nichts; die Meldung sagt es', () => {
    const w = run(base(), { type: 'spaceAdd', id: 'sp', name: 'P' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Leer' }); const r = callCase(w, '', 'c', call);
    expect(r).toMatchObject({ sets: [], pages: 0 }); expect(r.ws.panels).toBe(w.panels); expect(r.ws.activeCase).toEqual({ '': 'c' }); expect(ST.empty('Leer')).toBe('Case „Leer“ hat noch kein benanntes Portal');
  });
  it('Cockpit „Layouts“ kennt keine Cases, der Tour-Schritt steht bei „Benannte Portale“', () => {
    expect(desk).not.toMatch(/CasePicker|LayoutCases|CasesDialog|casesOfLayout|from '..\/workspace\/cases'/);
    expect(TOURS.cockpit.find((s) => s.id === 'cases')?.target).toContain('.is-named'); expect(TOURS.cockpit.find((s) => s.id === 'layoutActions')?.text).not.toContain('Case');
    const en = (EN as unknown as { CASE_TEXT: typeof CASE_TEXT }).CASE_TEXT;
    for (const t of [CASE_TEXT.caseTerm, en.caseTerm]) expect(t).not.toMatch(/layout/i);
  });
  it('der Dialog im Cockpit „Benannte Portale“ wechselt zum Source Desk (Fehler aus A506)', () => {
    expect(named).toContain('call={p.call} showSources={p.showSources}'); expect(over).toContain('call={p.caseCall} showSources={p.showSources}'); expect(app).toMatch(/caseCall=\{caseCall\}\s+showSources=\{showSources\}/);
  });
});

describe('A507: Tooltip reißt die Oberfläche nicht mehr mit (React-Fehler 185)', () => {
  it('die Randkorrektur hängt an Werten, nie am Objekt', () => {
    const tip = one(import.meta.glob('../components/Tooltip.tsx', { query: '?raw', import: 'default', eager: true }));
    expect(tip).toContain('}, [tip?.text, tip?.x, tip?.y, tip?.below, tip?.top, tip?.bottom, tip?.host]);'); expect(tip).not.toContain('}, [tip]);');
  });
});
