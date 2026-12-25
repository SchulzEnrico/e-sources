/** A510: Bild der Seite speichern (F-16), Hinweis auf eine neue Hülle unter Windows (F-80). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onWindows } from './desktop';
import { APP_TEXT, DETAILS_TEXT, WEB_PAGE_TEXT } from './terms';
import { hasApple, pictureName, takePicture } from './webPage';

describe('A510 Bild der Seite (F-16)', () => {
  const at = new Date(2026, 11, 25, 7, 5, 9);
  it('Name: Seite und Zeitpunkt, ohne Pfad und Parameter', () => {
    expect(pictureName('https://www.arbeitsagentur.de/jobsuche/?token=geheim', at)).toBe('arbeitsagentur.de 2026-12-25 07-05-09.png');
    expect(pictureName('http://127.0.0.1:2910/a', at)).toBe('127.0.0.1 2026-12-25 07-05-09.png');
  });
  it('Name ohne gültige Adresse', () => expect(pictureName('', at)).toBe('Portal 2026-12-25 07-05-09.png'));
  it('ohne geladene Seite gibt es kein Bild und keinen Fehler', async () => expect(await takePicture('gibt/es#nicht')).toBeNull());
  it('sagt vorher, was gespeichert wird', () => expect(WEB_PAGE_TEXT.pictureHint).toContain('sichtbaren Ausschnitt'));
});

afterEach(() => vi.unstubAllGlobals());

describe('A510 Neue Hülle unter Windows (F-80)', () => {
  it('erkennt Windows, nicht den Mac', () => {
    expect(onWindows('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe(true);
    expect(onWindows('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe(false);
  });
  it('nennt dort die Zip-Datei statt der Startdatei am Mac', () => {
    expect(APP_TEXT.shellOldWin).toContain('E-Sources.exe');
    expect(APP_TEXT.shellOldWin).not.toContain('bauen und öffnen');
  });
  it('Passwörter und Karten nur, wo es sie gibt', () => {
    const shell = { beiNeuemTab: () => undefined, einsetzen: async () => true };
    const page = (esApp: object) => { const w = { esApp }; vi.stubGlobal('window', Object.assign(w, { self: w, top: w })); };
    page(shell);
    expect(hasApple()).toBe(false);
    page({ ...shell, passwoerterOeffnen: async () => true });
    expect(hasApple()).toBe(true);
  });
  it('die Texte für Windows nennen weder Mac noch ⌘', () => {
    for (const s of [APP_TEXT.shellOldWin, DETAILS_TEXT.waitingWin, DETAILS_TEXT.lockedWin, WEB_PAGE_TEXT.contactTitleWin]) expect(s).not.toMatch(/Mac|⌘|Schlüsselbund/);
  });
});
