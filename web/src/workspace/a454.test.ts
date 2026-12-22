/** A454 (F-283): ES-zen aus der Kopfleiste in Tab, Slot und schwebendem Fenster öffnen */
import { describe, expect, it } from 'vitest';
import type { ScreenSetup } from './screen';
import { faviconUrls } from './display';
import { isClosed, parseLauncher, toggleClosed } from './launcher';
import { openInNewSlot } from './send';
import { activeTab, defaultWorkspace, tabLabel, viewOf } from './workspace';
import { ZEN_DEFAULT, ZEN_MIN, ZEN_URL, parseZen, zenRect, zenTabs } from './zenWindow';

const setup: ScreenSetup = { cls: 'monitor', orientation: 'landscape', lines: 2 };
const app = Object.values(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
const float = Object.values(import.meta.glob('../components/ZenFloat.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;

describe('A454 ES-zen in E-Sources', () => {
  it('öffnet immer die Adresse online, dort liegen die Einträge', () => {
    expect(ZEN_URL).toBe('https://schulzenrico.github.io/e-sources/es-zen/');
  });
  it('Vorgabe: rechts unter der Kopfleiste, ganz im Bild', () => {
    const r = zenRect(ZEN_DEFAULT, 1440, 900);
    expect(r).toEqual({ x: 1440 - 430 - 8, y: 56, w: 430, h: 760 });
    const low = zenRect(ZEN_DEFAULT, 1280, 640); expect(low.y + low.h).toBeLessThanOrEqual(632);
  });
  it('bleibt auf jedem Bildschirm im Bild, auch wenn die gemerkte Lage außerhalb liegt', () => {
    for (const [vw, vh] of [[320, 568], [390, 844], [768, 1024], [1440, 900], [2560, 1300]] as const)
      for (const s of [ZEN_DEFAULT, { ...ZEN_DEFAULT, x: 3000, y: 2000 }, { ...ZEN_DEFAULT, x: 0, y: 0, w: 4000, h: 4000 }]) {
        const r = zenRect(s, vw, vh);
        expect(r.x).toBeGreaterThanOrEqual(8); expect(r.y).toBeGreaterThanOrEqual(8);
        expect(r.x + r.w).toBeLessThanOrEqual(vw - 8); expect(r.y + r.h).toBeLessThanOrEqual(vh - 8);
      }
  });
  it('kaputter oder fehlender Speicher fällt auf die Vorgabe zurück, nie kleiner als die Mindestgröße', () => {
    expect(parseZen(null)).toEqual(ZEN_DEFAULT); expect(parseZen('x')).toEqual(ZEN_DEFAULT);
    expect(parseZen({ open: true, x: 40.4, y: 50, w: 10, h: 'a' })).toEqual({ open: true, min: false, x: 40, y: 50, w: ZEN_MIN.w, h: ZEN_DEFAULT.h });
  });
  it('löst nur leere Tabs und Webseiten ab – nie Notiz, Sheet, Projekt, Dokument oder Ordner', () => {
    const tabs = [{ id: 'a' }, { id: 'b', url: 'https://example.org' }, { id: 'c', note: 'n' }, { id: 'd', view: 'v' }, { id: 'e', project: 'p' }, { id: 'f', doc: 'd' }, { id: 'g', folder: '.' }];
    expect(zenTabs(tabs).map((t) => t.id)).toEqual(['a', 'b']);
  });
  it('neuer Slot: genau ein Portal mehr, darin ES-zen', () => {
    const ws = defaultWorkspace(); const old = new Set(ws.panels.map((p) => p.id));
    for (const side of ['left', 'right', 'top', 'bottom'] as const) {
      const next = openInNewSlot(ws, setup, ZEN_URL, side); const fresh = next.panels.filter((p) => !old.has(p.id));
      expect(fresh).toHaveLength(1); expect(activeTab(fresh[0]).url).toBe(ZEN_URL);
      expect(viewOf(next, setup).slots.length).toBe(viewOf(ws, setup).slots.length + 1);
    }
  });
  it('der Tab heißt „ES-zen“, andere Seiten der Domain behalten ihren Namen', () => {
    expect(tabLabel({ id: 'a', url: ZEN_URL })).toBe('ES-zen'); expect(tabLabel({ id: 'a', url: 'https://schulzenrico.github.io/' })).toBe('schulzenrico.github.io');
  });
  it('das Z steht rechts in der Kopfleiste, außerhalb der Mitte, die unter „»“ verschwinden kann', () => {
    expect(app.indexOf('{zenMenu(false)}')).toBeGreaterThan(app.indexOf('className="tb-end"'));
  });
  it('der Lageplan behält seinen Fokus, wenn seine Menüseite aufgeht (Enter übernimmt den Platz)', () => {
    const read = (g: Record<string, unknown>) => Object.values(g)[0] as string;
    expect(read(import.meta.glob('../components/SitePlan.tsx', { query: '?raw', import: 'default', eager: true }))).toContain('data-own-focus');
    expect(read(import.meta.glob('../components/PanelFrame.tsx', { query: '?raw', import: 'default', eager: true }))).toContain("closest('[data-own-focus]')");
  });
  it('im Fenster sitzt das X zuerst (oben links), und die Seite darf E-Sources nicht wegnavigieren', () => {
    const head = float.slice(float.indexOf('<header')); expect(head.indexOf('zenwin__x')).toBeLessThan(head.indexOf('zenwin__grip'));
    expect(float).not.toMatch(/sandbox="[^"]*allow-top-navigation/);
  });
});

describe('A454 Launcher', () => {
  const src = Object.values(import.meta.glob('../components/Launcher.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
  it('Kategorien klappen einzeln zu und wieder auf, auch „Ohne Kategorie“, und bleiben gemerkt', () => {
    const a = toggleClosed('', 'web'); const b = toggleClosed(a, '');
    expect(isClosed(b, 'web')).toBe(true); expect(isClosed(b, undefined)).toBe(true); expect(isClosed(b, 'we')).toBe(false);
    expect(parseLauncher({ closed: b }).closed).toBe(b); expect(toggleClosed(toggleClosed(b, 'web'), undefined)).toBe('');
  });
  it('„+ Source anlegen“ steht über Filter und Liste, die Zahl nicht mehr am Knopf der Kopfleiste', () => {
    expect(src.indexOf('className="launcher__add"')).toBeLessThan(src.indexOf('className="launcher__filter"'));
    expect(app).not.toContain('tb-launcher__n');
  });
  it('Symbole der Seiten sind immer an, ohne Schalter', () => {
    expect(src).toMatch(/<SiteIcon url=\{b\.url\} on eager \/>/);
  });  it('CodeSandbox und Postman nehmen ein Symbol, das sich laden lässt, andere Seiten bleiben bei den üblichen Adressen', () => {
    expect(faviconUrls('https://codesandbox.io/dashboard')[0]).toBe('https://sandpack.codesandbox.io/favicon.ico');
    expect(faviconUrls('https://web.postman.co/')[0]).toContain('www.postman.com/');
    expect(faviconUrls('https://notpostman.com/')[0]).toBe('https://notpostman.com/favicon.ico');
  });
});
