/** A521 (F-278): erstes Verbinden eines Geräts, bewusst zurückgeholte Stände, Name des Schlüssels. Vorfall 25.12.2026, 13:10. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { layoutsOf } from './deskLayouts';
import { clearGist, connectGist, firstSync, planSync, saveGist, tokenName, tokenUrl } from './gist';
import { claimState, mergeWorkspaces, stampChanges } from './merge';
import { parseWorkspace } from './storage';
import type { PanelMeta, Workspace } from './types';
import { defaultWorkspace } from './workspace';

const NOW = 1e6;
const P = (id: string, win = '', url = `https://${id}.de/`): PanelMeta => ({ id, name: id, tabs: [{ id: 't' + id, ...(url ? { url } : {}) }], activeTab: 't' + id, ...(win ? { win } : {}) });
const tut = (ws: Workspace, next: Partial<Workspace>, at: number): Workspace => stampChanges(ws, { ...ws, ...next }, at);
const laden = (ws: Workspace): Workspace => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
const auf = (ws: Workspace, win = '') => ws.panels.filter((p) => (p.win ?? '') === win).map((p) => p.id).sort();
const alle = (ws: Workspace) => [...ws.panels, ...Object.values(ws.deskLayouts ?? {}).flatMap((d) => d.list.flatMap((l) => l.saved?.panels ?? []))].map((p) => p.id);
const leer = defaultWorkspace();
const mac = tut(tut(leer, { panels: [P('a'), P('b'), P('c', 'd2')], windows: [{ id: 'd2', name: 'Desk 2' }] }, 100), { pause: 7, tagColors: { x: 'rot' } as never, rulesOff: ['r1'], profile: { ...leer.profile, name: 'Enrico' } as never }, 110);
const verbinde = (neu: Workspace, dort: Workspace, first = true) => mergeWorkspaces(neu, dort, { hereNewer: true, syncedAt: 0, now: NOW, device: 'Mac', own: 'Windows-PC', first });

describe('A521: erstes Verbinden', () => {
  it('der Fehler: ohne `first` verdrängt der fast leere Desk den eingerichteten', () => {
    expect(auf(verbinde(tut(leer, { panels: [P('w')] }, 900), mac, false).ws)).toEqual(['w']);
  });
  it('Desk, Einstellungen und Profil kommen aus dem Abgleich, obwohl hier später geändert wurde', () => {
    const win = tut(leer, { panels: [P('leer', '', '')], pause: 30, focus: { x: 1 } as never, rulesOn: ['r9'], profile: { ...leer.profile, name: 'Gast' } as never }, 900);
    const r = verbinde(win, mac); const ws = laden(r.ws);
    expect([auf(ws), auf(ws, 'd2')]).toEqual([['a', 'b'], ['c']]);
    expect(r.ws.pause).toBe(7); expect(r.ws.focus).toBeUndefined(); expect(r.ws.rulesOn).toBeUndefined(); expect(r.ws.rulesOff).toEqual(['r1']);
    expect(r.ws.profile?.name).toBe('Enrico');
    expect(r.desks).toEqual([]); expect(ws.deskLayouts).toBeUndefined(); // ein leerer Desk wird kein Layout
  });
  it('was es nur auf dem neuen Gerät gibt, bleibt: Portale als Layout, eigener Desk, Notizen, Tag-Farben', () => {
    const win = tut(leer, { panels: [P('w'), P('z', 'd9')], windows: [{ id: 'd9', name: 'Büro' }], tagColors: { y: 'blau' } as never, notes: [{ id: 'n', title: 'x', text: '', state: 'done', created: 1, changed: 900 } as never] }, 900);
    const r = verbinde(win, mac); const ws = laden(r.ws);
    expect(auf(ws)).toEqual(['a', 'b']); expect(auf(ws, 'd9')).toEqual(['z']); expect(r.desks).toEqual(['Main Desk']);
    const l = layoutsOf(ws).list.find((x) => x.saved)!;
    expect(l.name).toMatch(/^Main Desk vom Windows-PC/); expect(l.saved!.panels.map((p) => p.id)).toEqual(['w']);
    expect(new Set(alle(ws)).size).toBe(alle(ws).length);
    expect(r.ws.notes).toHaveLength(1); expect(Object.keys(r.ws.tagColors ?? {}).sort()).toEqual(['x', 'y']);
  });
  it('was hier vor dem Verbinden geschlossen wurde, löscht im Abgleich nichts', () => {
    const win = tut(mac, { panels: [P('a')], windows: [], tagColors: {} as never }, 900);
    const ws = laden(verbinde(win, mac).ws);
    expect([auf(ws), auf(ws, 'd2')]).toEqual([['a', 'b'], ['c']]); expect(verbinde(win, mac).ws.tagColors).toEqual({ x: 'rot' });
  });
  it('der Desk behält seine Zeit: eine noch nicht gesendete Änderung am Mac gewinnt danach', () => {
    const danach = verbinde(tut(leer, { panels: [P('w')] }, 900), mac).ws;
    const spaeter = tut(mac, { panels: [...mac.panels, P('neu')] }, 500); // vor 900, am Mac ohne Internet
    expect(auf(mergeWorkspaces(spaeter, danach, { hereNewer: false, syncedAt: 200, now: NOW }).ws)).toEqual(['a', 'b', 'neu']);
  });
  it('noch einmal verbinden ändert nichts mehr', () => {
    const eins = laden(verbinde(tut(leer, { panels: [P('w')] }, 900), mac).ws);
    const zwei = laden(verbinde(eins, mac).ws);
    expect(auf(zwei)).toEqual(['a', 'b']); expect(alle(zwei).sort()).toEqual(alle(eins).sort());
  });
});

describe('A521: nur der bearbeitete Desk zählt', () => {
  it('die Verknüpfung zum benannten Portal macht die anderen Desks nicht zu geänderten', () => {
    const verknuepft = { ...mac, panels: mac.panels.map((p) => ({ ...p, set: 'p-' + p.id, ...(p.id === 'c' ? { name: 'C neu' } : {}) })) };
    const t = stampChanges(mac, verknuepft, 500).sync?.t?.desks;
    expect([t?.['']?._, t?.d2?._]).toEqual([100, 500]);
  });
});

describe('A521: bewusst zurückgeholter Stand', () => {
  it('gewinnt gegen den Rechner, der ihn verdrängt hat, auch wenn der dort noch etwas ändert', () => {
    const falsch = verbinde(tut(leer, { panels: [P('w')], pause: 30 }, 900), mac, false).ws;
    const geholt = claimState(falsch, mac, 1000);
    const windows = tut(falsch, { ruler: { ...falsch.ruler, on: true } }, 950); // beim Start selbst geändert
    for (const hereNewer of [true, false]) {
      const ws = mergeWorkspaces(windows, geholt, { hereNewer, syncedAt: 900, now: NOW, device: 'Mac', own: 'Windows-PC' }).ws;
      expect(auf(ws)).toEqual(['a', 'b']); expect(ws.pause).toBe(7);
    }
    // ohne neue Zeiten verlöre er wieder
    expect(auf(mergeWorkspaces(windows, mac, { hereNewer: false, syncedAt: 900, now: NOW }).ws)).toEqual(['w']);
  });
  it('derselbe Stand noch einmal bekommt ebenfalls neue Zeiten', () => {
    expect(claimState(mac, mac, 1000).sync?.t?.desks?.['']).toEqual({ _: 1000 });
  });
});

describe('A521: Verbinden und Schlüssel', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('„erstes Verbinden“ ist nur ein Gerät ohne jeden Abgleich, nicht „Rückgängig“', () => {
    expect(firstSync({ seen: '', syncedAt: 0 })).toBe(true); expect(firstSync({ seen: '2026-12-25', syncedAt: 0 })).toBe(false); expect(firstSync({ seen: '', syncedAt: 5 })).toBe(false);
    expect(planSync(5, { seen: '', syncedAt: 0 }, 'x')).toBe('conflict');
  });
  it('getrennt und mit neuem Schlüssel verbunden ist kein neues Gerät, ein anderes Gist schon', async () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) });
    let id = 'g1';
    vi.stubGlobal('fetch', async (u: string) => new Response(JSON.stringify(u.endsWith('/user') ? { login: 'x' } : [{ id, description: 'E-Sources Abgleich', files: { 'e-sources-arbeitsflaeche.json': {} } }]), { headers: { 'x-oauth-scopes': 'gist' } }));
    saveGist({ token: 'geheim', login: 'x', gistId: 'g1', seen: 's', syncedAt: 7 }); clearGist();
    expect([...m.values()].join()).not.toContain('geheim');
    expect(await connectGist('neu')).toMatchObject({ gistId: 'g1', seen: 's', syncedAt: 7 });
    id = 'g2'; expect(firstSync(await connectGist('neu'))).toBe(true);
  });
  it('der Name des Schlüssels nennt das Gerät', () => {
    expect(tokenName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', false)).toBe('E-Sources Abgleich Windows');
    expect(tokenName('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Electron/40', false)).toBe('E-Sources Abgleich Windows Desktop-App');
    expect(tokenName('Mozilla/5.0 (Macintosh; Intel Mac OS X) Electron/40', false)).toBe('E-Sources Abgleich Mac Desktop-App');
    expect(tokenUrl('E-Sources Abgleich Windows')).toContain('scopes=gist&description=E-Sources%20Abgleich%20Windows');
  });
});
