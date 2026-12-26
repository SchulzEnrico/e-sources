import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Cs from './cases';
import * as G from './groups';
import * as CT from './caseTemplates';
import { setCaseSet, setsOfCase } from './caseSets';
import { PART_OF } from './transferParts';
import { parseWorkspace } from './storage';
import type { PanelMeta, Workspace } from './types';

let n = 0;
const nid = () => `c${++n}`;

/** Main Desk mit Case „Kunde“ (Geschäftlich, Arbeit) mit den benannten Portalen „Mail“ und „Shop“, Gruppe „Post“ mit „Mail“. */
function setup(): { ws: Workspace; kunde: string; biz: string } {
  let ws: Workspace = W.defaultWorkspace();
  const tabs = (id: string, urls: (string | undefined)[]) => urls.map((u, i) => ({ id: `${id}t${i}`, ...(u ? { url: u } : {}) }));
  const panels: PanelMeta[] = [
    { id: 'p1', name: 'Mail', tabs: [...tabs('p1', ['https://mail.example.com/']), { id: 'p1n', note: 'n1' }], activeTab: 'p1t0', set: 'm', sphere: 'x', scenario: 'y' },
    { id: 'p2', name: 'Shop', tabs: [{ id: 'p2t', url: 'https://shop.example.com/', history: ['https://a', 'https://b'], pos: 1 }], activeTab: 'p2t', set: 's', home: 'https://login.example.com/' },
    { id: 'p3', name: 'Leer', tabs: tabs('p3', [undefined]), activeTab: 'p3t0' },
  ];
  ws = { ...ws, panels, portalSets: [{ id: 'm', name: 'Mail', sources: [], seen: ['https://mail.example.com/'] }, { id: 's', name: 'Shop', sources: [], seen: ['https://shop.example.com/'] }] };
  const b = Cs.addSpace(ws, 'Geschäftlich', nid);
  const c = Cs.addCase(b.ws, b.id!, 'Kunde', nid, '#64a970');
  ws = setCaseSet(setCaseSet(c.ws, c.id!, 'm', true), c.id!, 's', true);
  const g = G.addGroup(ws, '', 'Post', nid, { panels: ['p1'] });
  ws = G.setCaseGroup(g.ws, c.id!, g.id);
  return { ws, kunde: c.id!, biz: b.id! };
}

describe('V265 F-116 Schritt 3 Case-Vorlagen', () => {
  it('V1 Vorlage aus einem Case: Space mit Arbeit, Farbe, benannte Portale mit Adressen, Gruppe – ohne Verlauf und Verweise', () => {
    const { ws, kunde } = setup();
    const t = CT.templateFromCase(ws, kunde, '  Kundenprojekt ', nid)!;
    expect(t).toMatchObject({ name: 'Kundenprojekt', space: 'Geschäftlich', work: true, color: '#64a970', layouts: [] });
    expect(t.sets).toEqual([{ name: 'Mail', urls: ['https://mail.example.com/'] }, { name: 'Shop', urls: ['https://shop.example.com/'] }]);
    expect(t.group).toMatchObject({ name: 'Post', panels: [] });
    expect(CT.templateFromCase(ws, 'gibts-nicht', 'x', nid)).toBeNull();
  });

  it('speichern (gleicher Name ersetzt), höchstens TEMPLATE_MAX, entfernen; Lesen prüft und säubert', () => {
    const { ws, kunde } = setup();
    const t = CT.templateFromCase(ws, kunde, 'K', nid)!;
    const a = CT.saveTemplate(ws, t)!;
    const b = CT.saveTemplate(a, { ...t, id: 'neu', color: '#d3514a' })!;
    expect(b.caseTemplates).toHaveLength(1);
    expect(b.caseTemplates![0]).toMatchObject({ id: t.id, color: '#d3514a' });
    const raw = JSON.parse(JSON.stringify(b.caseTemplates));
    raw[0].sets[0].urls.push('javascript:alert(1)');
    raw.push({ id: 'kaputt', name: 'X', layouts: [] });
    const back = CT.parseCaseTemplates(raw);
    expect(back).toHaveLength(1);
    expect(back[0].sets[0].urls).toEqual(['https://mail.example.com/']);
    expect(CT.removeTemplate(b, t.id).caseTemplates).toBeUndefined();
    let full = ws;
    for (let i = 0; i < CT.TEMPLATE_MAX; i++) full = CT.saveTemplate(full, { ...t, id: `t${i}`, name: `T${i}` })!;
    expect(CT.saveTemplate(full, { ...t, name: 'zu viel' })).toBeNull();
  });

  it('anlegen: Space gefunden, Case mit freiem Namen, vorhandene Portale zugeordnet, Desk unverändert', () => {
    const { ws, kunde, biz } = setup();
    const r = CT.applyTemplate(ws, CT.templateFromCase(ws, kunde, 'Kunde', nid)!, nid)!;
    expect(r).toMatchObject({ spaceId: biz, newSpace: false, sets: 2, newSets: 0 });
    const c = Cs.casesOf(r.ws).find((x) => x.id === r.caseId)!;
    expect(c).toMatchObject({ name: 'Kunde 2', sets: ['m', 's'] });
    // A540: Die vorhandene Gruppe gilt, der Desk bleibt, wie er ist
    expect(G.groupById(r.ws, '', c.group)?.name).toBe('Post'); expect(r.ws.deskGroups).toBe(ws.deskGroups);
    expect(r.ws.activeCase).toBe(ws.activeCase); expect(r.ws.panels).toBe(ws.panels);
    expect(r.ws.deskLayouts).toBe(ws.deskLayouts);
  });

  it('V2 mitgelieferte Vorlagen: drei, nur benannte Portale; Projektarbeit legt „Geschäftlich“ als Arbeit an', () => {
    expect(CT.BUILTIN_TEMPLATES.map((t) => t.id)).toEqual(['tpl-research', 'tpl-project', 'tpl-learn']);
    for (const t of CT.BUILTIN_TEMPLATES) { expect(t.layouts).toEqual([]); expect(t.sets.every((s) => s.urls.length === 1)).toBe(true); }
    const pv = CT.previewOf(CT.BUILTIN_TEMPLATES[1]);
    expect(pv).toMatchObject({ space: 'Geschäftlich', work: true });
    expect(pv.sets.map((s) => s.name)).toEqual(['Board', 'Kalender', 'Mail', 'Dokumente', 'Videocall']);
    // A534: ohne Spaces entsteht keiner, erst wer Bereiche trennt, bekommt ihn dazu
    const ohne = CT.applyTemplate(W.defaultWorkspace(), CT.BUILTIN_TEMPLATES[1], nid)!; expect(ohne.newSpace).toBe(false); expect(ohne.ws.spheres).toEqual([]); expect(ohne.ws.scenarios[0]).toMatchObject({ space: '' });
    const r = CT.applyTemplate({ ...W.defaultWorkspace(), spheres: [{ id: 'p', name: 'Privat' }] }, CT.BUILTIN_TEMPLATES[1], nid)!;
    expect(r.newSpace).toBe(true);
    expect(r.ws.spheres[1]).toMatchObject({ name: 'Geschäftlich', work: true });
    expect(setsOfCase(r.ws, r.ws.scenarios[0])).toHaveLength(5);
    expect(CT.templatesOf(r.ws)).toHaveLength(3);
  });

  it('reist im Bereich „Desks“ mit und wird beim Laden gelesen', () => {
    const { ws, kunde } = setup();
    const saved = CT.saveTemplate(ws, CT.templateFromCase(ws, kunde, 'K', nid)!)!;
    expect(PART_OF.caseTemplates).toBe('desks');
    const back = parseWorkspace(JSON.parse(JSON.stringify(saved)));
    expect(back?.caseTemplates?.[0].name).toBe('K');
  });
});
