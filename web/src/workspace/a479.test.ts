/** A479 (F-80, Schritt 3): fremde Seiten in der Desktop-App als eigener kleiner Browser im Portal. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inLauncher } from './launcher';
import { opensOutside } from './sourceOpen';
import type { Bookmark } from './types';
import { PAGES_STORE, isPage, isSeat, showsPages } from './webPage';
import { defaultWorkspace } from './workspace';

const read = (f: string): string => readFileSync(f, 'utf8');
const inApp = (esApp: unknown = { fassung: '1.1.0', beiNeuemTab: () => {} }) => {
  const w: Record<string, unknown> = { esApp, location: { origin: 'https://schulzenrico.github.io' } };
  w.self = w.top = w;
  vi.stubGlobal('window', w);
};
afterEach(() => vi.unstubAllGlobals());
const gh = { id: 'x', title: 'GitHub', url: 'https://github.com/x', category: '', tags: [], panels: [] } as unknown as Bookmark;

describe('A479 Wo eine fremde Seite aufgeht', () => {
  it('im Browser und in einer älteren App bleibt alles beim iframe', () => {
    expect(showsPages()).toBe(false);
    inApp({ fassung: '1.0.0' });
    expect(showsPages()).toBe(false);
    expect(isPage('https://github.com/')).toBe(false);
    expect(opensOutside(defaultWorkspace(), gh.url)).toBe(true);
  });
  it('in der App ist keine Seite gesperrt, nur die eigene Wahl „Außerhalb“ zählt; der Launcher bleibt sonst leer', () => {
    inApp();
    const ws = defaultWorkspace();
    expect(opensOutside(ws, gh.url)).toBe(false);
    expect(opensOutside({ ...ws, embed: { 'github.com': false } }, gh.url)).toBe(false);
    expect(inLauncher(ws, gh)).toBe(false);
    expect(inLauncher(ws, { ...gh, open: 'out' })).toBe(true);
    expect(opensOutside({ ...ws, bookmarks: [{ ...gh, open: 'out' }] }, gh.url)).toBe(true);
  });
  it('eigene Seiten und Player bleiben im iframe, Dateien und Skripte kommen nie hinein', () => {
    inApp();
    expect(isPage('https://github.com/')).toBe(true);
    for (const no of ['https://schulzenrico.github.io/', 'https://www.youtube.com/embed/abc', 'file:///etc/passwd', 'javascript:1', '', undefined]) expect(isPage(no), String(no)).toBe(false);
  });
  it('Fokus in einer Seite wird bei beiden Bausteinen erkannt', () => {
    expect(isSeat({ tagName: 'IFRAME' } as Element)).toBe(true);
    expect(isSeat({ tagName: 'WEBVIEW' } as Element)).toBe(true);
    expect(isSeat({ tagName: 'DIV' } as Element)).toBe(false);
    expect(isSeat(null)).toBe(false);
  });
});

describe('A479 Der Baustein steht nur an einer Stelle', () => {
  const src = import.meta.glob(['../**/*.ts', '../**/*.tsx', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  it('nur webPage.ts legt ein webview an, niemand prüft den Fokus nur auf iframe', () => {
    expect(Object.keys(src).filter((f) => /createElement\('webview'\)|<webview[\s>]/.test(src[f].replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')))).toEqual(['./webPage.ts']);
    for (const [f, s] of Object.entries(src)) expect(s, f).not.toMatch(/activeElement\?\.tagName === 'IFRAME'/);
  });
  it('webview wird nie mit display: none versteckt', () => {
    const css = read('src/App.css');
    expect(css).toMatch(/\.win__web webview \{ display: flex;/);
    expect(css).toMatch(/\.win__webslot\[hidden\], \.win__web\[hidden\] \{ display: block; visibility: hidden;/);
  });
});

describe('A479 Regeln der App für fremde Seiten', () => {
  const main = read('../desktop/e-sources/main.js');
  it('derselbe getrennte Speicher auf beiden Seiten', () => expect(main).toContain(`const SEITEN = '${PAGES_STORE}'`));
  it('nur der eigene Baustein anmeldung.js (A489), kein Node, nur Webseiten, nur aus E-Sources heraus', () => {
    const block = main.slice(main.indexOf("'will-attach-webview'"), main.indexOf("'will-navigate'"));
    for (const must of ['delete prefs.preload', 'preload: ANMELDUNG', 'nodeIntegration: false', 'sandbox: true', 'contextIsolation: true', 'webSecurity: true', '!eigen(wc.getURL())', 'p.partition !== SEITEN', '!webseite(p.src)']) expect(block).toContain(must);
  });
  it('„Überall abmelden“ nur von E-Sources selbst und nur im Speicher der fremden Seiten', () => {
    const block = main.slice(main.indexOf("ipcMain.handle('abmelden'"));
    expect(block).toMatch(/if \(!vonUns\(e\)\) return false;\s*const g = session\.fromPartition\(SEITEN\);/);
    expect(main).not.toMatch(/defaultSession\.clear/);
  });
});
