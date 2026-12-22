/** A455: beim Online-Prüfen von A454 gefunden – Name des Portals, Kategorie-Frage, Meldung mit mehreren Antworten, Fokus, Live-Projekt */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { liveStale, refreshLiveProject } from './liveProject';
import { LIVE_STAND } from './liveProjectData';
import type { ScreenSetup } from './screen';
import { openInNewSlot } from './send';
import { LAUNCHER_TEXT } from './terms';
import { defaultWorkspace } from './workspace';
import { ZEN_URL, isZen } from './zenWindow';

const setup: ScreenSetup = { cls: 'monitor', orientation: 'landscape', lines: 2 };
const app = Object.values(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
const withLive = (live?: string) => {
  const ws = refreshLiveProject(defaultWorkspace(), 1);
  return { ...ws, projects: ws.projects!.map((p) => (p.id === 'pj-es' ? { ...p, live } : p)) };
};

describe('A455 ES-zen im Slot', () => {
  it('ein neuer Slot mit ES-zen heißt „ES-zen“, mit einer anderen Seite wie bisher', () => {
    const ws = defaultWorkspace(); const old = new Set(ws.panels.map((p) => p.id));
    const name = (url: string) => openInNewSlot(ws, setup, url).panels.find((p) => !old.has(p.id))!.name;
    expect(name(ZEN_URL)).toBe('ES-zen'); expect(name('https://example.org/')).toMatch(/^Portal \d+$/);
  });
  it('erkennt nur ES-zen, nicht E-Sources oder das Portfolio auf derselben Domain', () => {
    expect(isZen(ZEN_URL)).toBe(true); expect(isZen(`${ZEN_URL}#x`)).toBe(true);
    for (const u of [undefined, '', 'https://schulzenrico.github.io/', 'https://schulzenrico.github.io/e-sources/']) expect(isZen(u)).toBe(false);
  });
  it('fragt für ES-zen nicht nach der Kategorie, auch das neue Portal im Stack heißt „ES-zen“', () => {
    const ask = app.slice(app.indexOf('const askedCat'), app.indexOf('const sug = suggestCategory'));
    expect(ask).toContain('if (isZen(url)) continue;');
    expect(app).toContain("dispatch({ type: 'rename', id, name: 'ES-zen' });");
  });
});

describe('A455 Live-Projekt geht nur nach vorn', () => {
  const no = Number(LIVE_STAND.chat.slice(1));
  it('älterer, fehlender oder unlesbarer Stand wird aufgefrischt', () => {
    for (const s of [`A${no - 1}`, 'V348', undefined, 'x']) expect(liveStale(withLive(s))).toBe(true);
  });
  it('gleicher oder neuerer Stand bleibt – ein Fenster mit älterer Fassung setzt ihn nicht zurück', () => {
    for (const s of [LIVE_STAND.chat, `A${no + 1}`, `A${no + 60}`]) expect(liveStale(withLive(s))).toBe(false);
  });
});

describe('A455 Meldungen und Texte', () => {
  it('Symbole der Webseiten haben eine helle Unterlage (schwarzes GitHub-Zeichen auf dunklem Grund)', () => {
    expect(readFileSync('src/App.css', 'utf8')).toMatch(/img\.site-icon \{ background: #eef0f3/);
  });
  it('der leere Launcher verweist nach oben, dort steht der Knopf', () => {
    expect(LAUNCHER_TEXT.empty).toContain('oben'); expect(LAUNCHER_TEXT.empty).not.toContain('unten');
  });
  it('die Rückfrage merkt sich den Fokus beim Zeichnen, nicht erst im Effekt', () => {
    expect(app).toContain('if (askSeen.current !== ask)');
  });
});
