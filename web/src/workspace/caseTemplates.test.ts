import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Cs from './cases';
import * as Dl from './deskLayouts';
import * as G from './groups';
import * as CT from './caseTemplates';
import { PART_OF } from './transferParts';
import { parseWorkspace } from './storage';
import type { PanelMeta, Workspace } from './types';

let n = 0;
const nid = () => `c${++n}`;

/** Main Desk mit Case „Kunde“ (Geschäftlich, Arbeit), dem aktiven Layout zugeordnet, Gruppe „Mail“ mit Portal 1. */
function setup(): { ws: Workspace; kunde: string; biz: string } {
  let ws: Workspace = W.defaultWorkspace();
  const tabs = (id: string, urls: (string | undefined)[]) => urls.map((u, i) => ({ id: `${id}t${i}`, ...(u ? { url: u } : {}) }));
  const panels: PanelMeta[] = [
    { id: 'p1', name: 'Mail', tabs: [...tabs('p1', ['https://mail.example.com/']), { id: 'p1n', note: 'n1' }], activeTab: 'p1t0', sphere: 'x', scenario: 'y' },
    { id: 'p2', name: 'Shop', tabs: [{ id: 'p2t', url: 'https://shop.example.com/', history: ['https://a', 'https://b'], pos: 1 }], activeTab: 'p2t', home: 'https://login.example.com/' },
    { id: 'p3', name: 'Leer', tabs: tabs('p3', [undefined]), activeTab: 'p3t0' },
  ];
  ws = { ...ws, panels };
  const b = Cs.addSpace(ws, 'Geschäftlich', nid);
  const c = Cs.addCase(b.ws, b.id!, 'Kunde', nid, '#64a970');
  ws = Cs.setLayoutCase(c.ws, '', Dl.layoutsOf(c.ws, '').active, c.id!, true);
  const g = G.addGroup(ws, '', 'Mail', nid, { panels: ['p1'] });
  ws = G.setCaseGroup(g.ws, c.id!, g.id);
  return { ws, kunde: c.id!, biz: b.id! };
}

describe('V265 F-116 Schritt 3 Case-Vorlagen', () => {
  it('V1 Vorlage aus einem Case: Space mit Arbeit, Farbe, Layout mit Adressen, Gruppe – ohne Verlauf, Verweise, Space am Portal', () => {
    const { ws, kunde } = setup();
    const t = CT.templateFromCase(ws, kunde, '  Kundenprojekt ', nid)!;
    expect(t).toMatchObject({ name: 'Kundenprojekt', space: 'Geschäftlich', work: true, color: '#64a970' });
    expect(t.layouts).toHaveLength(1);
    const [p1, p2, p3] = t.layouts[0].content.panels;
    expect(p1.tabs).toEqual([{ id: 'p1t0', url: 'https://mail.example.com/' }]);
    expect(p1.sphere).toBeUndefined();
    expect(p1.scenario).toBeUndefined();
    expect(p2.tabs[0].history).toBeUndefined();
    expect(p2.home).toBeUndefined();
    expect(p3.tabs).toHaveLength(1);
    expect(t.group).toMatchObject({ name: 'Mail', panels: ['p1'] });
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
    raw[0].layouts[0].content.panels[0].tabs.push({ id: 'evil', url: 'javascript:alert(1)' });
    raw.push({ id: 'kaputt', name: 'X', layouts: [] });
    const back = CT.parseCaseTemplates(raw);
    expect(back).toHaveLength(1);
    expect(back[0].layouts[0].content.panels[0].tabs.map((x) => x.url)).toEqual(['https://mail.example.com/']);
    expect(CT.removeTemplate(b, t.id).caseTemplates).toBeUndefined();
    let full = ws;
    for (let i = 0; i < CT.TEMPLATE_MAX; i++) full = CT.saveTemplate(full, { ...t, id: `t${i}`, name: `T${i}` })!;
    expect(CT.saveTemplate(full, { ...t, name: 'zu viel' })).toBeNull();
  });

  it('anlegen: Space gefunden, Case mit freiem Namen, Layout angelegt und gewählt, Gruppe mit neuen Portalen, Case aktiv', () => {
    const { ws, kunde, biz } = setup();
    const t = CT.templateFromCase(ws, kunde, 'Kunde', nid)!;
    const r = CT.applyTemplate(ws, t, '', nid)!;
    expect(r.spaceId).toBe(biz);
    expect(r.newSpace).toBe(false);
    const c = Cs.casesOf(r.ws).find((x) => x.id === r.caseId)!;
    expect(c.name).toBe('Kunde 2');
    const d = Dl.layoutsOf(r.ws, '');
    expect(d.list).toHaveLength(2);
    expect(Cs.layoutsForCase(r.ws, '', r.caseId).map((l) => l.id)).toEqual([d.active]);
    const shown = r.ws.panels.filter((p) => !p.win);
    expect(shown.map((p) => p.name)).toEqual(['Mail', 'Shop', 'Leer']);
    expect(shown.some((p) => p.id === 'p1')).toBe(false);
    const g = G.groupById(r.ws, '', c.group)!;
    expect(g.panels).toEqual([shown[0].id]);
    expect(r.ws.activeCase?.['']).toBe(r.caseId);
    expect(r.ws.groupOn?.['']).toBe(g.id);
    expect(r.skipped).toEqual([]);
  });

  it('V2 mitgelieferte Vorlagen: drei, Vorschau zeigt Inhalte; Projektarbeit legt „Geschäftlich“ als Arbeit an, zwei Layouts', () => {
    expect(CT.BUILTIN_TEMPLATES.map((t) => t.id)).toEqual(['tpl-research', 'tpl-project', 'tpl-learn']);
    const pv = CT.previewOf(CT.BUILTIN_TEMPLATES[1]);
    expect(pv).toMatchObject({ space: 'Geschäftlich', work: true, group: 'Tagesgeschäft' });
    expect(pv.layouts.map((l) => l.portals.length)).toEqual([4, 2]);
    expect(pv.layouts[0].portals.filter((p) => p.inGroup).map((p) => p.name)).toEqual(['Board', 'Kalender']);
    const ws = W.defaultWorkspace();
    const r = CT.applyTemplate(ws, CT.BUILTIN_TEMPLATES[1], '', nid)!;
    expect(r.newSpace).toBe(true);
    expect(r.ws.spheres[0]).toMatchObject({ name: 'Geschäftlich', work: true });
    expect(Cs.layoutsForCase(r.ws, '', r.caseId)).toHaveLength(2);
    expect(r.ws.panels.map((p) => p.name)).toEqual(['Board', 'Kalender', 'Mail', 'Dokumente']);
    expect(CT.templatesOf(ws)).toHaveLength(3);
  });

  it('volle Layout-Liste: übrige Layouts werden übersprungen und gemeldet', () => {
    let ws = W.defaultWorkspace();
    const setupS = { cls: 'desktop', orientation: 'landscape', lines: 1 } as unknown as Parameters<typeof Dl.addLayout>[2];
    for (let i = 0; i < Dl.LAYOUT_MAX - 2; i++) ws = Dl.addLayout(ws, '', setupS, 'current');
    expect(CT.layoutRoom(ws, '')).toBe(1);
    const r = CT.applyTemplate(ws, CT.BUILTIN_TEMPLATES[1], '', nid)!;
    expect(r.skipped).toEqual(['Besprechung']);
  });

  it('reist im Bereich „Desks“ mit und wird beim Laden gelesen', () => {
    const { ws, kunde } = setup();
    const saved = CT.saveTemplate(ws, CT.templateFromCase(ws, kunde, 'K', nid)!)!;
    expect(PART_OF.caseTemplates).toBe('desks');
    const back = parseWorkspace(JSON.parse(JSON.stringify(saved)));
    expect(back?.caseTemplates?.[0].name).toBe('K');
  });
});
