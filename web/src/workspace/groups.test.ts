import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as G from './groups';
import * as T from './tree';
import { TOURS } from './tour';
import * as Cs from './cases';
import { DEVICE_FIELDS, parseWorkspace } from './storage';
import { shownTint } from './tint';

let n = 0;
const nid = () => `g${++n}`;
const base = () => W.defaultWorkspace();

describe('V209 F-64 Portal-Gruppen', () => {
  it('anlegen, Name frei, Farbe reihum, höchstens 9', () => {
    let ws = base();
    const [a, b] = ws.panels.map((p) => p.id);
    const r = G.addGroup(ws, '', 'Recherche', nid, { panels: [a, b, 'gibts-nicht'] });
    ws = r.ws;
    expect(G.groupsOf(ws, '')[0].panels).toEqual([a, b]);
    const r2 = G.addGroup(ws, '', 'recherche', nid);
    expect(G.groupsOf(r2.ws, '')[1].name).toBe('recherche 2');
    expect(G.groupsOf(r2.ws, '')[1].color).not.toBe(G.groupsOf(r2.ws, '')[0].color);
    let full = ws;
    for (let i = 0; i < 12; i++) full = G.addGroup(full, '', `X${i}`, nid).ws;
    expect(G.groupsOf(full, '').length).toBe(G.GROUP_MAX);
    expect(G.addGroup(full, '', 'zu viel', nid).id).toBeNull();
  });
  it('Portal in mehreren Gruppen, hervorheben, zurücktreten, reihum', () => {
    let ws = base();
    const [a, b, c] = ws.panels.map((p) => p.id);
    const g1 = G.addGroup(ws, '', 'Eins', nid, { panels: [a] });
    ws = g1.ws;
    const g2 = G.addGroup(ws, '', 'Zwei', nid, { panels: [a, b] });
    ws = g2.ws;
    expect(G.groupsOfPanel(ws, '', a).length).toBe(2);
    expect(G.recedes(ws, '', c)).toBe(false);
    ws = G.setGroupOn(ws, '', g1.id);
    expect(G.recedes(ws, '', a)).toBe(false);
    expect(G.recedes(ws, '', b)).toBe(true);
    expect(G.cycleGroup(ws, '', 1)).toBe(g2.id);
    expect(G.cycleGroup(G.setGroupOn(ws, '', g2.id), '', 1)).toBeNull();
    expect(G.cycleGroup(ws, '', -1)).toBeNull();
    ws = G.setMember(ws, '', g1.id!, a, false);
    expect(G.activeGroupOf(ws, '')).toBeUndefined();
    expect(G.recedes(ws, '', b)).toBe(false);
  });
  it('löschen mit Rückgängig, Case-Verweis geht mit', () => {
    let ws = base();
    const sp = Cs.addSpace(ws, 'Arbeit', nid);
    ws = sp.ws;
    const cs = Cs.addCase(ws, sp.id!, 'Recherche', nid);
    ws = cs.ws;
    const g = G.addGroup(ws, '', 'Quellen', nid, { panels: [ws.panels[0].id] });
    ws = G.setGroupOn(G.setCaseGroup(g.ws, cs.id!, g.id), '', g.id);
    const r = G.removeGroup(ws, '', g.id!);
    expect(G.groupsOf(r.ws, '').length).toBe(0);
    expect(r.ws.groupOn).toBeUndefined();
    expect(r.ws.scenarios[0].group).toBeUndefined();
    const back = G.restoreGroup(r.ws, r.removed!);
    expect(G.activeGroupOf(back, '')?.id).toBe(g.id);
    expect(back.scenarios[0].group).toBe(g.id);
  });
  it('Case hebt seine Gruppe hervor (G7)', () => {
    let ws = base();
    const sp = Cs.addSpace(ws, 'Arbeit', nid);
    const cs = Cs.addCase(sp.ws, sp.id!, 'Code', nid);
    const g = G.addGroup(cs.ws, '', 'Dev', nid, { panels: [cs.ws.panels[1].id] });
    ws = G.setCaseGroup(g.ws, cs.id!, g.id);
    expect(G.activeGroupOf(G.applyCaseGroup(ws, '', cs.id!), '')?.name).toBe('Dev');
    expect(G.applyCaseGroup(ws, '', null)).toBe(ws);
  });
  it('Art des Zurücktretens; Laden prüft Portale, Desks und Wahl; Wahl ist geräteeigen', () => {
    let ws = base();
    expect(G.groupModeOf(ws)).toBe('dim');
    ws = G.setGroupMode(ws, 'pause');
    expect(G.groupModeOf(ws)).toBe('pause');
    expect(G.setGroupMode(ws, 'dim').groupMode).toBeUndefined();
    const g = G.addGroup(ws, '', 'A', nid, { panels: [ws.panels[0].id] });
    ws = G.setGroupOn(g.ws, '', g.id);
    const raw = JSON.parse(JSON.stringify({ ...ws, deskGroups: { ...ws.deskGroups, fremd: [{ id: 'x', name: 'X', panels: [] }] } }));
    raw.deskGroups[''][0].panels.push('weg');
    const back = parseWorkspace(raw)!;
    expect(back.deskGroups?.['']?.[0].panels).toEqual([ws.panels[0].id]);
    expect(back.deskGroups?.fremd).toBeUndefined();
    expect(back.groupOn?.['']).toBe(g.id);
    expect(back.groupMode).toBe('pause');
    expect(DEVICE_FIELDS).toContain('groupOn');
  });
  it('V211 F-64 Rest: „Aus“ – die Gruppe füllt den Desk, der Baum bleibt sonst gleich', () => {
    const tree = { dir: 'row' as const, children: [{ id: 's1' }, { dir: 'col' as const, children: [{ id: 's2' }, { id: 's3' }], sizes: [0.5, 0.5] }], sizes: [0.4, 0.6] };
    const slots = [
      { id: 's1', panels: ['a'] },
      { id: 's2', panels: ['b', 'x'] },
      { id: 's3', panels: ['c'] },
    ];
    const r = G.fillTree(tree, slots, (p) => p === 'a' || p === 'x');
    expect(r && [...r.gone]).toEqual(['s3']);
    const rects = T.rects(r!.tree);
    expect(rects.get('s2')).toEqual({ x: 0.4, y: 0, w: 0.6, h: 1 });
    expect(rects.get('s1')!.w).toBeCloseTo(0.4);
    expect(G.fillTree(tree, slots, () => true)).toBeNull();
    expect(G.fillTree(tree, slots, () => false)).toBeNull();
    expect(G.fillTree(null, slots, () => true)).toBeNull();
    expect(tree.children.length).toBe(2);
  });
  it('V211 F-64 Rest: Tour-Schritt „Gruppen“ nach „View“, zeigt aufs Rad oder sonst aufs Portal', () => {
    // V271: Begriffe stehen jetzt in der Tour „Bedienung im Detail“ (basics)
    const ids = TOURS.basics.map((s) => s.id);
    expect(ids.indexOf('groups')).toBe(ids.indexOf('view') + 1);
    const g = TOURS.basics.find((s) => s.id === 'groups')!;
    expect(g.target?.split(',')[0].trim()).toBe('.toolbar .tb-groupbox');
    expect(g.text).toContain('füllt die Gruppe den Desk');
  });

  it('V217 F-63: Gruppenfarbe als voller Rahmen – Vorrang Portal → Gruppe → Slot → Kategorie, gespeichert und geladen', () => {
    let ws = base();
    const [a, b] = ws.panels.map((p) => p.id);
    const g1 = G.addGroup(ws, '', 'Eins', nid, { panels: [a], color: '#112233' });
    const g2 = G.addGroup(g1.ws, '', 'Zwei', nid, { panels: [a, b], color: '#445566' });
    ws = g2.ws;
    expect(G.groupFrameOf(ws, '', a)).toBeUndefined();
    ws = G.editGroup(ws, '', g2.id!, { frame: true });
    expect(G.groupFrameOf(ws, '', a)).toEqual({ color: '#445566', name: 'Zwei' });
    ws = G.editGroup(ws, '', g1.id!, { frame: true });
    expect(G.groupFrameOf(ws, '', a)?.name).toBe('Eins');
    expect(G.groupFrameOf(G.setGroupOn(ws, '', g2.id!), '', a)?.name).toBe('Zwei');
    expect(G.groupFrameOf(ws, '', b)?.name).toBe('Zwei');
    // Name ändern lässt „Rahmen“ stehen; ausschalten entfernt das Feld
    expect(G.groupById(G.editGroup(ws, '', g1.id!, { name: 'Neu' }), '', g1.id!)?.frame).toBe(true);
    expect('frame' in G.groupById(G.editGroup(ws, '', g1.id!, { frame: false }), '', g1.id!)!).toBe(false);
    const p = ws.panels[0];
    const t = shownTint(p, { frame: '#aaaaaa', accent: '#bbbbbb' }, { frame: '#cccccc' }, '#112233');
    expect([t.frame, t.frameFrom, t.accent, t.accentFrom]).toEqual(['#112233', 'group', '#bbbbbb', 'slot']);
    expect(shownTint({ ...p, tint: { frame: '#dddddd' } }, undefined, undefined, '#112233').frameFrom).toBe('portal');
    expect(shownTint(p, undefined, { frame: '#cccccc' }).frameFrom).toBe('category');
    const back = parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
    expect(back.deskGroups?.['']?.map((x) => !!x.frame)).toEqual([true, true]);
    const raw = JSON.parse(JSON.stringify(ws));
    raw.deskGroups[''][0].frame = 'ja';
    expect('frame' in parseWorkspace(raw)!.deskGroups![''][0]).toBe(false);
  });
});
