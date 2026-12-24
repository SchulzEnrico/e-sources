/** A487 (F-278, Lehre 437): Spaces, Cases, Vorlagen, Regeln, Farben, Einstellungen und benannte Layouts beim Abgleich. */
import { describe, expect, it } from 'vitest';
import { addCase, addSpace, deleteSpace, editCase, editSpace } from './cases';
import { addLayout, deleteLayout, layoutsOf, switchLayout } from './deskLayouts';
import { mergeWorkspaces, parseSyncStamps, stampChanges } from './merge';
import { PARTS } from './mergeParts';
import { deleteNotesLayout, notesLayoutsOf } from './notesLayouts';
import { kitOf, withKit, nextNo, type KitRule } from './ruleKit';
import { setSwitch } from './ruleSet';
import { parseWorkspace } from './storage';
import { dropTab, undoTabDrop } from './tabDrag';
import type { Workspace } from './types';
import { LATE_MS, fresh } from './useDeskDrag';
import { defaultWorkspace, setupFor, viewOf } from './workspace';

let nr = 0;
const id = () => `id${++nr}`;
const NOW = 1e6;
/** Bedienung auf einem Gerät: ändern und stempeln wie der Reducer */
const tut = (ws: Workspace, next: Workspace | Partial<Workspace>, at: number): Workspace => stampChanges(ws, { ...ws, ...next }, at);
/** Bedienung, die auch Felder entfernt */
const ganz = (ws: Workspace, next: Workspace, at: number): Workspace => stampChanges(ws, next, at);
/** Speichern und Laden, wie es nach dem Abgleich geschieht */
const laden = (ws: Workspace): Workspace => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
const beide = (a: Workspace, b: Workspace): Workspace[] => [
  mergeWorkspaces(a, b, { hereNewer: false, syncedAt: 0, now: NOW }).ws,
  mergeWorkspaces(b, a, { hereNewer: true, syncedAt: 0, now: NOW }).ws,
].map(laden);
const setup = { cls: 'laptop', orientation: 'landscape', lines: 1 } as const;

describe('A487: eigene Inhalte der älteren Seite bleiben', () => {
  const start = defaultWorkspace();
  const neuer = tut(start, { engine: 'ddg' as never }, 900);

  it('Space und Case', () => {
    const s = addSpace(start, 'Firma', id);
    const c = addCase(s.ws, s.id!, 'Messe', id);
    for (const ws of beide(tut(start, c.ws, 100), neuer)) {
      expect(ws.spheres.map((x) => x.name)).toEqual(['Firma']);
      expect(ws.scenarios.map((x) => x.name)).toEqual(['Messe']);
    }
  });
  it('Vorlagen, Timer-Regel, Tag-Farbe, Regel aus, freier Tag, Schalter und Zeitplan zugleich', () => {
    const alt = tut(
      setSwitch(start, 'wip', 'block'),
      {
        boardTemplates: [{ id: 'b', name: 'Mein Brett', cols: [{ name: 'Neu', state: 'open' }] }],
        layoutTemplates: [{ id: 'l', name: 'Bericht', rules: {} }],
        timerRules: [{ id: 't', kind: 'every', n: 3 }],
        tagColors: { Idee: 'green' },
        rulesOff: ['pause', 'timer:t'],
        calendar: { free: [{ day: '2026-12-24', name: 'Heiligabend' }] },
        workPlan: { off: '18:00', on: '08:00', free: [0, 6] },
        wheels: { modus: { pinned: ['a'] } },
      },
      100,
    );
    // der Schalter wurde vor dem Stempeln gesetzt und bleibt trotzdem (ohne Zeiten: es gibt ihn nur hier)
    for (const ws of beide(alt, neuer)) {
      expect(ws.boardTemplates?.[0].name).toBe('Mein Brett');
      expect(ws.layoutTemplates?.[0].name).toBe('Bericht');
      expect(ws.timerRules?.[0].n).toBe(3);
      expect(ws.tagColors).toEqual({ Idee: 'green' });
      expect(ws.rulesOff).toEqual(['pause', 'timer:t']);
      expect(ws.calendar?.free?.[0].name).toBe('Heiligabend');
      expect(ws.workPlan?.off).toBe('18:00');
      expect(ws.wheels?.modus.pinned).toEqual(['a']);
      expect(ws.ruleSet?.sw?.wip).toBe('block');
    }
  });
  it('je Schlüssel gilt die spätere Änderung, nicht der spätere Stand', () => {
    const a0 = tut(start, { tagColors: { A: 'green', B: 'green' } }, 50);
    const a = tut(a0, { tagColors: { A: 'red', B: 'green' } }, 300);
    const b = tut(tut(a0, { tagColors: { A: 'blue', B: 'blue' } }, 200), { pause: 5 }, 900);
    for (const ws of beide(a, b)) expect(ws.tagColors).toEqual({ A: 'red', B: 'blue' });
  });
  it('Gelöschtes bleibt gelöscht, eine spätere Änderung holt es zurück', () => {
    const a0 = tut(start, { tagColors: { A: 'green', B: 'green' }, timerRules: [{ id: 't', kind: 'every', n: 3 }], workPlan: { off: '18:00', on: '08:00', free: [] } }, 50);
    const { tagColors: _t, timerRules: _r, workPlan: _w, ...weg } = a0;
    const a = ganz(a0, { ...weg, tagColors: { B: 'green' } } as Workspace, 100);
    for (const ws of beide(a, tut(a0, { pause: 5 }, 900))) {
      expect(ws.tagColors).toEqual({ B: 'green' });
      expect(ws.timerRules).toBeUndefined();
      expect(ws.workPlan).toBeUndefined();
    }
    for (const ws of beide(a, tut(a0, { tagColors: { A: 'red', B: 'green' } }, 200))) expect(ws.tagColors).toEqual({ A: 'red', B: 'green' });
  });
  it('Space dort gelöscht, Case hier geändert: beide bleiben', () => {
    const s = addSpace(start, 'Firma', id);
    const c = addCase(s.ws, s.id!, 'Messe', id);
    const a0 = tut(start, c.ws, 50);
    const weg = ganz(a0, deleteSpace(a0, s.id!), 100);
    for (const ws of beide(weg, tut(a0, editCase(a0, c.id!, { name: 'Messe Nord' }), 200))) {
      expect(ws.scenarios.map((x) => x.name)).toEqual(['Messe Nord']);
      expect(ws.spheres.map((x) => x.id)).toEqual([s.id]);
      expect(ws.sync?.gone?.spheres).toBeUndefined();
    }
    for (const ws of beide(weg, tut(a0, { pause: 5 }, 900))) expect(ws.spheres).toEqual([]);
  });
  it('Name hier, Farbe dort: beides bleibt', () => {
    const s = addSpace(start, 'Firma', id);
    const a0 = tut(start, s.ws, 50);
    for (const ws of beide(tut(a0, editSpace(a0, s.id!, { name: 'Büro' }), 100), tut(a0, editSpace(a0, s.id!, { color: '#112233' }), 200)))
      expect(ws.spheres[0]).toMatchObject({ name: 'Büro', color: '#112233' });
  });
  it('gleiche Namen von zwei Geräten bekommen eine Nummer und überstehen das Laden', () => {
    const v = (i: string): Partial<Workspace> => ({ boardTemplates: [{ id: i, name: 'Mein Brett', cols: [{ name: 'Neu', state: 'open' }] }], layoutTemplates: [{ id: i, name: 'Bericht', rules: {} }] });
    for (const ws of beide(tut(start, v('x'), 100), tut(start, v('y'), 200))) {
      expect(ws.boardTemplates?.map((t) => t.name)).toEqual(['Mein Brett', 'Mein Brett 2']);
      expect(ws.layoutTemplates?.map((t) => t.name)).toEqual(['Bericht', 'Bericht 2']);
    }
  });
  it('mehr Spaces als von Hand möglich gehen beim Laden nicht verloren', () => {
    const viele = (p: string): Partial<Workspace> => ({ spheres: Array.from({ length: 12 }, (_, i) => ({ id: p + i, name: p + i })) });
    for (const ws of beide(tut(start, viele('a'), 100), tut(start, viele('b'), 200))) expect(ws.spheres).toHaveLength(24);
  });
});

describe('A487: Regeln und Schalter', () => {
  const start = defaultWorkspace();
  const regel = (ws: Workspace, i: string, name: string): KitRule => ({ id: i, no: nextNo(kitOf(ws)), name, on: true, when: { k: 'done' }, ifs: [], then: [{ k: 'archive' }] });
  const mit = (ws: Workspace, i: string, name: string) => withKit(ws, [...kitOf(ws), regel(ws, i, name)]);

  it('eigene Regeln beider Geräte bleiben und haben verschiedene Nummern', () => {
    for (const ws of beide(tut(start, mit(start, 'x', 'Eins'), 100), tut(start, mit(start, 'y', 'Zwei'), 200))) {
      const eigene = kitOf(ws).filter((r) => !r.w);
      expect(eigene.map((r) => r.name).sort()).toEqual(['Eins', 'Zwei']);
      expect(new Set(eigene.map((r) => r.no)).size).toBe(2);
      expect(kitOf(ws).filter((r) => r.w)).toHaveLength(4);
    }
  });
  it('ohne eigene Regeln bleibt es bei den mitgelieferten, ein eingeschaltetes bleibt an', () => {
    const an = tut(start, { ruleSet: { when: ['archiveOld'] } }, 100);
    for (const ws of beide(an, tut(start, { pause: 5 }, 900))) expect(ws.ruleSet).toEqual({ when: ['archiveOld'] });
    for (const ws of beide(start, start)) expect(ws.ruleSet).toBeUndefined();
  });
  it('ein Zeitplan läuft nicht zweimal: der spätere Lauf gilt', () => {
    const a = { ...start, ruleSet: { ran: { r: '2026-12-23T09:00', 'r|k': '2026-12-30' } } } as Workspace;
    const b = { ...start, ruleSet: { ran: { r: '2026-12-22T09:00', 'r|k': '2026-12-25' } } } as Workspace;
    for (const ws of beide(a, b)) expect(ws.ruleSet?.ran).toEqual({ r: '2026-12-23T09:00', 'r|k': '2026-12-25' });
  });
});

describe('A487: benannte Layouts', () => {
  const start = defaultWorkspace();
  const zwei = (at: number, name: string) => tut(start, addLayout(start, '', setup as never, 'even', name), at);
  const namen = (ws: Workspace) => layoutsOf(ws).list.map((l) => l.name).sort();
  const portale = (ws: Workspace) => [...ws.panels, ...layoutsOf(ws).list.flatMap((l) => l.saved?.panels ?? [])].map((p) => p.id);

  it('ein Layout, das nur die ältere Seite hat, bleibt mit seinen Portalen; gezeigt wird der zuletzt geänderte Desk (A488)', () => {
    const alt = zwei(100, 'Messe');
    const neu = tut(start, { pause: 5 }, 900);
    for (const ws of beide(alt, neu)) {
      expect(namen(ws)).toEqual(['Layout 1', 'Messe']);
      expect(ws.panels.map((p) => p.id)).toEqual(alt.panels.map((p) => p.id));
      expect(portale(ws).sort()).toEqual(portale(alt).sort());
      expect(new Set(portale(ws)).size).toBe(portale(ws).length);
      const da = switchLayout(ws, '', layoutsOf(ws).list.find((l) => l.name === 'Messe')!.id);
      expect(da.panels.map((p) => p.id)).toEqual(alt.panels.map((p) => p.id));
    }
  });
  it('beide legen „Messe“ an: beide bleiben', () => {
    for (const ws of beide(zwei(100, 'Messe'), zwei(200, 'Messe'))) {
      expect(namen(ws)).toEqual(['Layout 1', 'Messe', 'Messe 2']);
      expect(new Set(portale(ws)).size).toBe(portale(ws).length);
    }
  });
  it('gelöscht bleibt gelöscht, egal welche Seite neuer ist', () => {
    const a0 = zwei(50, 'Messe');
    const first = a0.deskLayouts![''].list.find((l) => l.saved)!.id;
    const weg = ganz(a0, deleteLayout(a0, '', first).ws, 100);
    for (const ws of beide(weg, tut(a0, { pause: 5 }, 900))) expect(namen(ws)).toHaveLength(1);
    for (const ws of beide(tut(a0, { pause: 5 }, 60), weg)) {
      expect(ws.panels.map((p) => p.id)).toEqual(a0.panels.map((p) => p.id));
      expect(new Set(portale(ws)).size).toBe(portale(ws).length);
      expect(layoutsOf(ws).list).toHaveLength(1);
    }
  });
  it('zweimal zusammenführen ändert nichts mehr', () => {
    const [ws] = beide(zwei(100, 'Messe'), zwei(200, 'Kunde'));
    const nochmal = laden(mergeWorkspaces(ws, ws, { hereNewer: true, syncedAt: 0, now: NOW }).ws);
    expect(nochmal).toEqual(ws);
  });
  it('Notizen-Layouts ebenso', () => {
    const blatt = (i: string) => ({ id: i, name: i, kind: 'block' as const, items: [] });
    const p0 = laden({ ...start, noteViews: [blatt('s1'), blatt('s2')], pads: [{ id: 'p', desk: '', sheets: ['s1'], active: 's1' }] } as unknown as Workspace);
    const alt = tut(p0, { deskNotes: { '': { board: { active: 'first', list: [{ id: 'first', name: 'Notizen-Layout 1' }, { id: 'w', name: 'Woche', saved: { pads: [{ id: 'q', sheets: ['s2'], active: 's2' }] } }] } } } }, 100);
    for (const ws of beide(alt, tut(p0, { pause: 5 }, 900))) expect(notesLayoutsOf(ws).list.map((l) => l.name)).toEqual(['Notizen-Layout 1', 'Woche']);
    const weg = ganz(alt, deleteNotesLayout(alt, '', 'w').ws, 200);
    for (const ws of beide(weg, tut(alt, { pause: 5 }, 900))) expect(notesLayoutsOf(ws).list.map((l) => l.name)).toEqual(['Notizen-Layout 1']);
  });
});

describe('A487: Zeiten', () => {
  const start = defaultWorkspace();
  it('überstehen Speichern und Laden, Unbekanntes fällt weg', () => {
    const a = tut(start, { tagColors: { A: 'green' } }, 100);
    expect(a.sync?.t?.tagColors).toEqual({ A: { _: 100 } });
    expect(parseSyncStamps(JSON.parse(JSON.stringify(a.sync)))).toEqual(a.sync);
    expect(parseSyncStamps({ t: { quatsch: { A: { _: 1 } } } })).toBeUndefined();
  });
  it('was sich nicht ändert, bekommt keine Zeit; gleiche Teile lesen und schreiben ohne Verlust', () => {
    expect(stampChanges(start, { ...start, look: { ...start.look } }, 5).sync).toBeUndefined();
    const voll = tut(start, { tagColors: { A: 'green' }, wheels: { 'a|b': { pinned: ['x'], auto: false } }, rulesOff: ['ask'], calendar: { region: 'HH' as never, free: [{ day: '2026-01-02' }] } }, 5);
    for (const p of PARTS) {
      if (!p.put) continue;
      const out = {} as Record<string, unknown>;
      p.put(out, p.get(voll), voll, voll, true);
      for (const k of p.src) expect(out[k], `${p.id}.${k}`).toEqual(voll[k]);
    }
  });
});

describe('A487 (F-286): Tabs und Gast-Portal', () => {
  const w0 = defaultWorkspace();
  const t = (i: string) => ({ id: i, url: `https://${i}.de/` });
  /** Main Desk mit „hier“, „gast“ gehört zu Desk 3 und steht als Main Stage auf allen Desks auch hier */
  const ws: Workspace = {
    ...w0,
    windows: [{ id: 'drei', name: 'Desk 3' }],
    panels: [
      { ...w0.panels[0], id: 'hier', tabs: [t('h0'), t('h1')], activeTab: 'h0' },
      { ...w0.panels[1], id: 'gast', tabs: [t('g0'), t('g1')], activeTab: 'g0', win: 'drei' },
      { ...w0.panels[2], id: 'einer', tabs: [t('e0')], activeTab: 'e0', win: 'drei' },
    ],
  };
  const M = setupFor(ws, 'laptop' as never, 'landscape');
  const tabs = (w: Workspace, p: string) => w.panels.find((x) => x.id === p)?.tabs.map((x) => x.id).join();
  const rand = { kind: 'edge' as const, target: viewOf(ws, M).slots[0].id, zone: 'right' as const };

  it('nimmt einen Tab auf und gibt einen ab, das Portal bleibt in seinem Desk', () => {
    const rein = dropTab(ws, { panel: 'hier', id: 'h1' }, M, M, { kind: 'bar', panel: 'gast', index: 9 }, 'n')!;
    expect([tabs(rein.ws, 'hier'), tabs(rein.ws, 'gast')]).toEqual(['h0', 'g0,g1,h1']);
    expect(rein.ws.panels.find((p) => p.id === 'gast')?.win).toBe('drei');
    expect(undoTabDrop(rein.ws, rein.undo).panels).toEqual(ws.panels);
    const raus = dropTab(ws, { panel: 'gast', id: 'g1' }, M, M, { kind: 'bar', panel: 'hier', index: 0 }, 'n')!;
    expect([tabs(raus.ws, 'hier'), tabs(raus.ws, 'gast')]).toEqual(['g1,h0,h1', 'g0']);
  });
  it('ein Tab am Rand bekommt hier ein eigenes Portal, der einzige Tab des Gasts bleibt', () => {
    const r = dropTab(ws, { panel: 'gast', id: 'g1' }, M, M, rand, 'neu')!;
    expect(r.ws.panels.find((p) => p.id === 'neu')).toMatchObject({ activeTab: 'g1' });
    expect(r.ws.panels.find((p) => p.id === 'neu')?.win).toBeUndefined();
    expect(undoTabDrop(r.ws, r.undo).panels).toEqual(ws.panels);
    expect(dropTab(ws, { panel: 'einer', id: 'e0' }, M, M, rand, 'neu')).toBeNull();
  });
  it('eine Antwort zählt nur für die letzte Stelle; ältere Fenster ohne Nummer gelten', () => {
    expect([fresh({ n: 3 }, 3), fresh({ n: 2 }, 3), fresh({}, 3)]).toEqual([true, false, true]);
    expect(LATE_MS).toBeGreaterThanOrEqual(800);
  });
});
