/** A481: Desks auf ihrem Bildschirm (F-07), gesperrte Seiten von selbst im Launcher (F-43), Anfasser im Kreuz. */
// @ts-ignore – @types/node ist nicht installiert
import { createRequire } from 'node:module';
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { launcherGroups } from './launcher';
import { mergeWorkspaces, stampChanges } from './merge';
import * as T from './tree';
import type { Bookmark, Workspace } from './types';
import { openAppWindow } from './useWindows';
import { defaultWorkspace, isBlocked, learnBarred, setEmbed } from './workspace';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lade = (f: string): any => createRequire(import.meta.url)(`../../../desktop/e-sources/${f}`);
const L = lade('lagen.js');
const { verbietetEinbetten } = lade('sperre.js');
afterEach(() => vi.unstubAllGlobals());

const schirm = (id: number, label: string, x: number, y: number, width: number, height: number) => ({ id, label, bounds: { x, y, width, height }, workArea: { x, y: y + 30, width, height: height - 30 } });
const mac = schirm(1, 'Retina', 0, 0, 1728, 1117);
const breit = schirm(2, 'C49', -5120, 0, 5120, 1440);
const hp = schirm(3, 'HP', 1728, 0, 1920, 1080);
const ipad = schirm(4, 'iPad', 0, 1117, 1180, 820);
const leer = { anordnungen: {}, offen: [] };
const auf = (d: typeof mac, dx = 100, dy = 50, width = 800, height = 600) => ({ x: d.workArea.x + dx, y: d.workArea.y + dy, width, height });

describe('A481 F-07: Jeder Desk kommt auf seinen Bildschirm zurück', () => {
  const amTisch = [mac, breit, hp];
  it('dieselbe Anordnung: genau dieselbe Lage, auch über zwei Bildschirme', () => {
    let s = L.merke(leer, 'a', amTisch, auf(breit), { voll: true }, 1);
    expect(L.suche(s, 'a', amTisch)).toEqual({ ...auf(breit), voll: true, vollbild: false });
    const quer = { x: 1000, y: 100, width: 1500, height: 700 };
    s = L.merke(s, 'b', amTisch, quer, {}, 2);
    expect(L.suche(s, 'b', amTisch)).toMatchObject(quer);
    expect(L.suche(s, 'c', amTisch)).toBeNull();
  });
  it('unterwegs gilt eine eigene Lage, am Schreibtisch ist die alte noch da', () => {
    let s = L.merke(leer, 'a', amTisch, auf(hp), {}, 1);
    expect(L.suche(s, 'a', [mac])).toBeNull(); // Monitor fehlt
    s = L.merke(s, 'a', [mac], auf(mac), {}, 2);
    expect(L.suche(s, 'a', amTisch)).toMatchObject(auf(hp));
    expect(L.suche(s, 'a', [mac])).toMatchObject(auf(mac));
  });
  it('kommt ein iPad dazu, zählt die ähnlichste Anordnung, nicht die neueste', () => {
    let s = L.merke(leer, 'a', amTisch, auf(hp), {}, 1);
    s = L.merke(s, 'a', [mac], auf(mac), {}, 2);
    expect(L.suche(s, 'a', [...amTisch, ipad])).toMatchObject(auf(hp));
  });
  it('steht der Monitor jetzt woanders, wandert das Fenster mit; zu groß wird es eingepasst', () => {
    const s = L.merke(leer, 'a', amTisch, auf(breit, 4000, 100, 1000, 900), {}, 1);
    const links = { ...breit, bounds: { ...breit.bounds, x: 5000 }, workArea: { ...breit.workArea, x: 5000 } };
    expect(L.suche(s, 'a', [mac, links])).toMatchObject({ x: 9000, width: 1000 });
    const klein = schirm(2, 'C49', 0, 0, 900, 600);
    const r = L.suche(s, 'a', [klein]);
    expect([r.x, r.width, r.height]).toEqual([0, 900, 570]);
  });
  it('zwei gleiche Monitore werden nicht verwechselt', () => {
    const l = schirm(7, 'Dell', 0, 0, 1000, 800);
    const r = schirm(8, 'Dell', 1000, 0, 1000, 800);
    const s = L.merke(leer, 'a', [l, r], auf(r), {}, 1);
    const neu = [{ ...r, id: 21 }, { ...l, id: 22 }]; // andere Nummern nach dem Neustart
    expect(L.suche(s, 'a', neu)).toMatchObject(auf(r));
  });
  it('neuer Desk: größter freier Bildschirm, sonst kleiner auf demselben', () => {
    expect(L.platz(amTisch, [auf(mac)], auf(mac))).toMatchObject({ voll: true });
    expect(L.platz(amTisch, [auf(mac)], auf(mac)).x).toBeLessThan(0);
    const p = L.platz([mac], [auf(mac)], auf(mac));
    expect(p.voll).toBe(false);
    expect(p.width).toBeLessThan(mac.workArea.width);
  });
  it('liest die Lage aus Fassung 1.2.0 und wirft Unbrauchbares weg', () => {
    const s = L.lies({ ...auf(hp), voll: false }, amTisch);
    expect(L.suche(s, '', amTisch)).toMatchObject(auf(hp));
    for (const roh of [null, 'x', {}, { anordnungen: { k: { a: { dx: 'x' } } }, offen: ['gut', '../böse', 3, 'gut'] }]) expect(L.lies(roh, amTisch).anordnungen).toEqual({});
    expect(L.lies({ offen: ['gut', '../böse', 3, 'gut'] }, amTisch).offen).toEqual(['gut']);
  });
  it('hebt höchstens zwölf Anordnungen auf, die jetzige immer', () => {
    let s = leer;
    for (let i = 0; i < 20; i++) s = L.merke(s, 'a', [schirm(i, `M${i}`, 0, 0, 1000, 800)], auf(mac), {}, i === 19 ? 0 : i + 1);
    expect(Object.keys(s.anordnungen)).toHaveLength(12);
    expect(Object.keys(s.anordnungen)).toContain('M19 #1');
  });
  it('die Oberfläche fragt in der App die Hülle, im Browser bleibt es bei window.open', () => {
    const deskZeigen = vi.fn(() => Promise.resolve(true));
    const open = vi.fn(() => null);
    vi.stubGlobal('window', { esApp: { deskZeigen }, open, screen: { availWidth: 100, availHeight: 100 } });
    expect(openAppWindow('abc')).toBe(true);
    expect(deskZeigen).toHaveBeenCalledWith('abc');
    expect(open).not.toHaveBeenCalled();
    vi.stubGlobal('window', { open, screen: { availWidth: 100, availHeight: 100 } });
    expect(openAppWindow('abc')).toBe(false);
  });
});

describe('A481 F-43: gesperrte Seiten stehen online von selbst im Launcher', () => {
  const start = 'https://schulzenrico.github.io/e-sources/';
  const nein = (k: Record<string, string[]>) => verbietetEinbetten(k, start);
  it('liest die Antwort des Servers wie der Browser', () => {
    expect(nein({ 'X-Frame-Options': ['SAMEORIGIN'] })).toBe(true);
    expect(nein({ 'x-frame-options': ['deny'] })).toBe(true);
    expect(nein({ 'x-frame-options': ['ALLOWALL'] })).toBe(false);
    expect(nein({})).toBe(false);
    expect(nein({ 'content-security-policy': ["default-src 'self'; frame-ancestors 'none'"] })).toBe(true);
    expect(nein({ 'content-security-policy': ["frame-ancestors 'self' https://andere.de"] })).toBe(true);
    for (const w of ['*', 'https:', 'https://schulzenrico.github.io', '*.github.io', 'schulzenrico.github.io:443']) expect(nein({ 'content-security-policy': [`frame-ancestors ${w}`] }), w).toBe(false);
    // frame-ancestors geht vor X-Frame-Options; mehrere Regeln müssen alle zustimmen
    expect(nein({ 'content-security-policy': ['frame-ancestors *'], 'x-frame-options': ['DENY'] })).toBe(false);
    expect(nein({ 'content-security-policy': ['frame-ancestors *', "frame-ancestors 'self'"] })).toBe(true);
    expect(nein({ 'content-security-policy': ["script-src 'self'"] })).toBe(false);
  });
  const src = (id: string, url: string) => ({ id, title: id, url, category: '', tags: [], panels: [] }) as unknown as Bookmark;
  it('die gemerkte Domain bringt die Source in den Launcher, die eigene Wahl bleibt', () => {
    const ws: Workspace = { ...defaultWorkspace(), bookmarks: [src('s', 'https://www.stepstone.de/jobs')] };
    expect(launcherGroups(ws)).toHaveLength(0);
    const neu = learnBarred(ws, 'https://www.stepstone.de/jobs');
    expect(launcherGroups(neu)[0].items.map((b) => b.id)).toEqual(['s']);
    expect(learnBarred(neu, 'https://www.stepstone.de/x')).toBe(neu);
    const eigen = setEmbed(ws, 'https://stepstone.de', true);
    expect(learnBarred(eigen, 'https://www.stepstone.de/jobs')).toBe(eigen);
    expect(learnBarred(ws, 'https://github.com/')).toBe(ws); // steht schon in der festen Liste
    expect(learnBarred(ws, 'https://www.youtube.com/embed/a')).toBe(ws);
    expect(learnBarred(ws, 'kein link')).toBe(ws);
  });
  it('Abgleich: Sources und Merkliste beider Geräte bleiben, Gelöschtes bleibt gelöscht', () => {
    const base: Workspace = { ...defaultWorkspace(), bookmarks: [src('alt', 'https://a.de'), src('weg', 'https://w.de')], categories: [] };
    const app = stampChanges(base, learnBarred({ ...base, bookmarks: [...base.bookmarks, src('app', 'https://b.de')] }, 'https://b.de'), 1000);
    const web = stampChanges(base, { ...base, bookmarks: [src('alt', 'https://a.de'), src('web', 'https://c.de')] }, 2000);
    for (const hereNewer of [true, false]) {
      const m = mergeWorkspaces(app, web, { hereNewer, syncedAt: 500, now: 3000 }).ws;
      expect(m.bookmarks.map((b) => b.id).sort()).toEqual(['alt', 'app', 'web']);
      expect(isBlocked(m, 'https://b.de')).toBe(true);
    }
    const ohne = mergeWorkspaces({ ...base, bookmarks: [] }, { ...base, bookmarks: [] }, { hereNewer: true, syncedAt: 0, now: 1 }).ws;
    expect(ohne.bookmarks).toEqual([]);
    expect(ohne.categories).toEqual([]);
  });
});

describe('A481 Anfasser im Kreuz ändert alle vier Portale', () => {
  const min = { w: 0.05, h: 0.05 } as T.Min;
  const reihen = (oben = 0.5, unten = 0.5): T.Node => ({ dir: 'col', sizes: [0.5, 0.5], children: [{ dir: 'row', sizes: [oben, 1 - oben], children: [{ id: 'a' }, { id: 'b' }] }, { dir: 'row', sizes: [unten, 1 - unten], children: [{ id: 'c' }, { id: 'd' }] }] });
  const zieh = (n: T.Node, id = 'a') => T.resizeCross(n, id, { x: 'right', dx: 0.1, y: 'bottom', dy: -0.2 }, min);
  const w = (n: T.Node) => { const r = T.rects(n); return ['a', 'b', 'c', 'd'].map((k) => [Math.round(r.get(k)!.w * 100), Math.round(r.get(k)!.h * 100)]); };
  it('zwei Reihen und zwei Spalten', () => {
    expect(w(zieh(reihen()))).toEqual([[60, 30], [40, 30], [60, 70], [40, 70]]);
    const spalten: T.Node = { dir: 'row', sizes: [0.5, 0.5], children: [{ dir: 'col', sizes: [0.5, 0.5], children: [{ id: 'a' }, { id: 'c' }] }, { dir: 'col', sizes: [0.5, 0.5], children: [{ id: 'b' }, { id: 'd' }] }] };
    expect(w(zieh(spalten))).toEqual([[60, 30], [40, 30], [60, 70], [40, 70]]);
  });
  it('versetzte Reihen (Enricos Bild): beide wandern um dasselbe Stück', () => {
    expect(w(zieh(reihen(0.75, 0.5)))).toEqual([[85, 30], [15, 30], [60, 70], [40, 70]]);
    // Anschlag oben: unten geht nur so weit mit wie oben
    expect(w(T.resizeCross(reihen(0.75, 0.5), 'a', { x: 'right', dx: 0.4, y: 'bottom', dy: 0 }, min))[2][0]).toBe(70);
  });
  it('drei Portale gegenüber: dort bleiben die Breiten', () => {
    const n: T.Node = { dir: 'col', sizes: [0.5, 0.5], children: [{ dir: 'row', sizes: [0.5, 0.5], children: [{ id: 'a' }, { id: 'b' }] }, { dir: 'row', sizes: [0.3, 0.4, 0.3], children: [{ id: 'c' }, { id: 'd' }, { id: 'e' }] }] };
    const r = T.rects(zieh(n));
    expect([r.get('c')!.w, r.get('d')!.w].map((v) => Math.round(v * 100))).toEqual([30, 40]);
  });
  it('Source Desk und Notes benutzen ihn für die Ecke', () => {
    expect((readFileSync('src/App.tsx', 'utf8').match(/x && y \? T\.resizeCross\(/g) ?? []).length).toBe(2);
  });
});
