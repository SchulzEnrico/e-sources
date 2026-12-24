/** A489 (F-288, Doc „A489 – Passwörter speichern“, Option D): „Passwörter“ von Apple am Anmeldefeld einer fremden Seite. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WEB_PAGE_TEXT } from './terms';
import { fillField, fillsFields, openPasswords } from './webPage';

const read = (f: string): string => readFileSync(f, 'utf8');
const seite = read('../desktop/e-sources/anmeldung.js');
const main = read('../desktop/e-sources/main.js');
const inApp = (more: Record<string, unknown> = {}) => {
  const w: Record<string, unknown> = { esApp: { fassung: '1.4.0', beiNeuemTab: () => {}, ...more } };
  w.self = w.top = w;
  vi.stubGlobal('window', w);
};
afterEach(() => vi.unstubAllGlobals());

describe('A489 Passwörter von Apple', () => {
  it('gibt es nur in der App ab Fassung 1.4.0', () => {
    expect(fillsFields()).toBe(false);
    inApp();
    expect(fillsFields()).toBe(false);
    inApp({ einsetzen: async () => true });
    expect(fillsFields()).toBe(true);
  });
  it('ohne Seite, ohne App oder bei einem Fehler: kein Absturz', async () => {
    expect(await fillField('gibt-es-nicht', 'passwort')).toBe(false);
    expect(await openPasswords()).toBe(false);
    inApp({ passwoerterOeffnen: async () => { throw new Error('x'); } });
    expect(await openPasswords()).toBe(false);
  });
  it('der Baustein in fremden Seiten schickt nur Meldungen zur Art des Feldes; Name und Passwort allein beim Absenden und nur an die Hülle (A491)', () => {
    const code = seite.replace(/\/\*[\s\S]*?\*\//g, '');
    expect([...code.matchAll(/ipcRenderer\.send\(([^;]*)\);/g)].map((m) => m[1])).toEqual(["'anmeldung-da', (gemeldet = da)", "'anmeldefeld', 'passwort'", "'anmeldefeld', art", "'anmeldefeld-bereit', !!el), 120", "'anmeldung-gesendet', { name: name.slice(0, 200), pw: pw.slice(0, 1000) }", "'noch-anmeldung', pwFelder().length > 0)", "'kontakt-gesetzt', n)"]);
    expect(code).not.toMatch(/exposeInMainWorld|location|cookie|localStorage/);
  });
  it('Aufrufe nur von E-Sources und nur für die eigene Seite', () => {
    const block = main.slice(main.indexOf("ipcMain.handle('einsetzen'"), main.indexOf("ipcMain.handle('passwoerter-oeffnen'"));
    expect(block).toContain('vonUns(e)');
    expect(block).toContain('wc.hostWebContents === e.sender');
    expect(main).toMatch(/ipcMain\.handle\('passwoerter-oeffnen', async \(e\) => vonUns\(e\)/);
  });
  it('der Hinweis nennt den Kurzbefehl, den das Menü hat', () => {
    expect(main).toContain("accelerator: 'CmdOrCtrl+Shift+L'");
    expect(WEB_PAGE_TEXT.passwordTitle).toContain('⌘⇧L');
    expect(main).toContain("accelerator: 'CmdOrCtrl+Shift+E'");
    expect(WEB_PAGE_TEXT.contactTitle).toContain('⌘⇧E');
    expect(main).toContain("accelerator: 'CmdOrCtrl+Shift+B'");
    expect(WEB_PAGE_TEXT.cardTitle).toContain('⌘⇧B');
  });
});

/** A490 (Enrico 24.12. 09:16): fremde Seiten waren nach einer Web-Suche oder einem abgebrochenen Ziehen für die Maus gesperrt. */
describe('A490 Seiten bleiben anklickbar', () => {
  const app = read('src/App.tsx');
  it('Fokus in einer fremden Seite heißt nicht „E-Sources ist im Hintergrund“', () => {
    expect(app).toContain('searched.current && !document.hasFocus() && !isSeat(document.activeElement)');
  });
  it('eine Mausbewegung ohne Taste beendet jedes hängende Ziehen', () => {
    const at = app.indexOf('const idle = (e: PointerEvent)');
    const block = app.slice(at, app.indexOf('let stuck = 0', at));
    for (const must of ['e.buttons', 'setLinkDrag(false)', 'setAway(false)', "classList.remove('gesture')"]) expect(block).toContain(must);
  });
});
