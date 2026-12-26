/** A505 (F-290, F-116): Case-Vorlagen nehmen benannte Portale mit */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import * as CT from './caseTemplates';
import { setsOfCase } from './caseSets';
import { groupById } from './groups';
import { pagesOf, panelsOfSet } from './portalSets';
import { CASE_TPL_TEXT as TT } from './terms';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';

const { setup, base, bm, reread } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
let n = 0; const nid = () => `t${++n}`; const call = { setup, max: 9 };
const FARBE = '#64a970';
/** Case „Bewerbung“ mit „Jobsuche“ (2 Lesezeichen, grün) und „Unterlagen“ (1 Lesezeichen) */
const mit = (): Workspace => run(bm(base(), 3), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Bewerbung' },
  { type: 'portalSet', edit: { k: 'new', id: 'a', name: 'Jobsuche' } }, { type: 'portalSet', edit: { k: 'sources', id: 'a', ids: ['b0', 'b1'] } }, { type: 'portalSet', edit: { k: 'color', id: 'a', color: FARBE } },
  { type: 'portalSet', edit: { k: 'new', id: 'b', name: 'Unterlagen' } }, { type: 'portalSet', edit: { k: 'sources', id: 'b', ids: ['b2'] } },
  { type: 'caseSet', caseId: 'c', set: 'a', on: true }, { type: 'caseSet', caseId: 'c', set: 'b', on: true });
const vorlage = (w: Workspace) => CT.templateFromCase(w, 'c', 'Bewerbung', nid)!;
/** Seit A540 legt die Vorlage nur an, aufgerufen wird danach (`c`) */
const anlegen = (w: Workspace, t: CT.CaseTemplate, c: typeof call | null = call) => { const r = CT.applyTemplate(w, t, nid)!; const made = run(w, { type: 'caseTpl', ws: r.ws }); return { r, w: c ? run(made, { type: 'casePick', win: '', caseId: r.caseId, call: c }) : made }; };
const caseOf = (w: Workspace, id: string) => w.scenarios.find((x) => x.id === id)!;
const urls = (w: Workspace, id: string) => pagesOf(w, w.portalSets!.find((s) => s.id === id)!).map((p) => p.url);

describe('A505 speichern', () => {
  it('nur benannte Portale, kein Layout: Name, Farbe und Adressen, keine Verweise auf eigene Lesezeichen (FS9)', () => {
    const t = vorlage(mit()); expect(CT.hasContent(t)).toBe(true); expect(t.layouts).toEqual([]);
    expect(t.sets).toEqual([{ name: 'Jobsuche', urls: ['https://seite0.example/', 'https://seite1.example/'], tint: { frame: FARBE, accent: FARBE } }, { name: 'Unterlagen', urls: ['https://seite2.example/'] }]);
    expect(CT.previewOf(t)).toMatchObject({ sets: [{ name: 'Jobsuche' }, { name: 'Unterlagen' }] }); expect(TT.saved('X', 2)).toBe('Vorlage „X“ gespeichert – 2 Collections.'); expect(TT.saved('X', 1)).toContain('1 Collection.');
  });
  it('Case ohne alles bleibt leer', () => { const w = run(base(), { type: 'spaceAdd', id: 'sp', name: 'P' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Leer' }); expect(CT.hasContent(vorlage(w))).toBe(false); });
  it('übersteht Speichern und Laden, Fremdes fällt heraus', () => {
    const w = CT.saveTemplate(mit(), vorlage(mit()))!; expect(reread(w).caseTemplates).toEqual(w.caseTemplates);
    const raw = JSON.parse(JSON.stringify(w.caseTemplates)); raw[0].sets[0].urls.push('javascript:alert(1)', 7); raw[0].sets[0].panels = ['fremd']; raw[0].sets.push({ name: ' jobsuche ' }, { urls: [] }, null);
    expect(CT.parseCaseTemplates(raw)).toEqual(w.caseTemplates);
  });
});
describe('A505 anlegen', () => {
  it('auf einem leeren Gerät: Portale entstehen neu und gehen mit ihren Seiten auf', () => {
    const { r, w } = anlegen(base(), vorlage(mit())); expect(r).toMatchObject({ sets: 2, newSets: 2 }); const sets = setsOfCase(w, caseOf(w, r.caseId));
    expect(sets.map((s) => s.name)).toEqual(['Jobsuche', 'Unterlagen']); expect(sets[0]).toMatchObject({ sources: [], seen: ['https://seite0.example/', 'https://seite1.example/'], tint: { accent: FARBE } });
    expect(w.portalSets).toHaveLength(2); for (const s of sets) expect(panelsOfSet(w, s.id, '')).toHaveLength(1); expect(panelsOfSet(w, sets[0]!.id)[0]!.tabs.map((t) => t.url)).toEqual(['https://seite0.example/', 'https://seite1.example/']); expect(w.activeCase).toEqual({ '': r.caseId });
  });
  it('gleichnamiges Portal gilt unverändert, nur das fehlende kommt dazu', () => {
    const t = vorlage(mit()); let w0 = run(mit(), { type: 'portalSet', edit: { k: 'delete', id: 'b' } }, { type: 'portalSet', edit: { k: 'name', id: 'a', name: 'jobsuche' } }, { type: 'portalSet', edit: { k: 'drop', id: 'a', url: 'https://seite1.example/' } }); w0 = run(w0, { type: 'portalSet', edit: { k: 'color', id: 'a', color: null } });
    const vorher = w0.portalSets![0]; const { r, w } = anlegen(w0, t); expect(r).toMatchObject({ sets: 2, newSets: 1 }); expect(caseOf(w, r.caseId).name).toBe('Bewerbung 2'); expect(w.portalSets![0]).toEqual(vorher); expect(urls(w, 'a')).toEqual(['https://seite0.example/']);
    expect(w.portalSets).toHaveLength(2); expect(w.portalSets![1]).toMatchObject({ name: 'Unterlagen', sources: ['b2'] }); // eigenes Lesezeichen mit derselben Adresse
  });
  it('mehr als neun Seiten: zwei Portale im Stapel, die Vorlage hält sie als eins', () => {
    let w0 = bm(mit(), 12); w0 = run(w0, { type: 'portalSet', edit: { k: 'sources', id: 'a', ids: Array.from({ length: 11 }, (_, i) => `b${i}`) } }, { type: 'casePick', win: '', caseId: 'c', call }); expect(panelsOfSet(w0, 'a')).toHaveLength(2);
    const { r, w } = anlegen(base(), vorlage(w0)); const [a, b] = setsOfCase(w, caseOf(w, r.caseId));
    expect(w.portalSets!.map((s) => s.name)).toEqual(['Jobsuche', 'Unterlagen']); expect(panelsOfSet(w, a!.id, '')).toHaveLength(2); expect(panelsOfSet(w, b!.id, '')).toHaveLength(1); expect(urls(w, a!.id)).toHaveLength(11);
  });
  it('Farbe des vorhandenen Portals geht vor', () => {
    const { w } = anlegen(run(base(), { type: 'portalSet', edit: { k: 'new', id: 'z', name: 'Jobsuche' } }), vorlage(mit())); expect(w.portalSets![0]).not.toHaveProperty('tint'); expect(panelsOfSet(w, 'z', '')[0]).not.toHaveProperty('tint');
  });
  it('Gruppe: gilt, wenn es sie mit diesem Namen gibt, sonst entsteht keine leere (A540)', () => {
    let w0 = run(mit(), { type: 'casePick', win: '', caseId: 'c', call }); w0 = run(w0, { type: 'groupAdd', desk: '', id: 'g', name: 'Fokus', panels: [panelsOfSet(w0, 'a')[0]!.id] }, { type: 'caseGroup', caseId: 'c', group: 'g' });
    const t = vorlage(w0); expect(t.group).toMatchObject({ name: 'Fokus', panels: [] }); const back = CT.parseCaseTemplates([t])[0]!; expect(back.group).toBeTruthy();
    const fremd = anlegen(base(), back, null); expect(caseOf(fremd.w, fremd.r.caseId)).not.toHaveProperty('group'); expect(fremd.w.deskGroups).toBeUndefined();
    const { r, w } = anlegen(w0, back); expect(caseOf(w, r.caseId).group).toBe('g'); expect(groupById(w, '', 'g')!.panels).toHaveLength(2);
  });
  it('Anlegen allein öffnet nichts; „Rückgängig“ stellt den alten Stand her', () => {
    const w0 = base(); const { r, w } = anlegen(w0, vorlage(mit()), null); expect(setsOfCase(w, caseOf(w, r.caseId))).toHaveLength(2); expect(w.panels).toHaveLength(w0.panels.length);
    const x = run(anlegen(w0, vorlage(mit())).w, { type: 'replace', ws: w0 }); expect(x.panels).toEqual(w0.panels); expect(x.portalSets ?? []).toEqual([]); expect(x.scenarios).toEqual([]);
  });
});
