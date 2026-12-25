/** A494 (F-289, Doc „A494 – Kontaktdaten mit einem Klick“): „Meine Angaben“ (desktop/e-sources/angaben.js). Alle Angaben erfunden. Ablauf: desktop/pruefen/angaben.mjs */
// @ts-ignore – @types/node ist nicht installiert
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
// @ts-ignore
import { createRequire } from 'node:module';
// @ts-ignore
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mayBackUp } from './fullBackup';
import { DETAILS_TEXT } from './terms';
import { EMPTY_DETAILS, keepsDetails, listDetails, saveDetails } from './webPage';

// @ts-ignore
declare const Buffer: any;
const read = (f: string): string => readFileSync(f, 'utf8');
// @ts-ignore
const { angaben, heisst, sauber, FELDER } = createRequire(import.meta.url)('../../../desktop/e-sources/angaben.js');
const main = read('../desktop/e-sources/main.js');
const seite = read('../desktop/e-sources/anmeldung.js');
const neu = (kaputt = { an: false }) => {
  const ordner: string = mkdtempSync(`${tmpdir()}/es-an-`) + '/Angaben';
  const krypto = {
    zu: async (t: string) => Buffer.from([...Buffer.from(t, 'utf8')].map((b: number) => b ^ 0x5a)),
    auf: async (b: Uint8Array) => {
      if (kaputt.an) throw new Error('Schlüsselbund abgelehnt');
      return Buffer.from([...b].map((x) => x ^ 0x5a)).toString('utf8');
    },
    ordner: async (o: string) => void mkdirSync(o, { recursive: true }),
  };
  return { ordner, krypto, datei: `${ordner}/angaben.bin`, a: angaben(ordner, krypto) };
};
const ERIKA = { titel: 'Privat', vorname: 'Erika', nachname: 'Muster', ort: 'Hamburg' };

describe('A494 Speicher', () => {
  it('kennt dieselben Felder wie das Fenster in E-Sources', () => {
    const { id: _i, titel: _t, ...rest } = EMPTY_DETAILS;
    expect(Object.keys(rest)).toEqual(FELDER);
    expect(Object.keys(DETAILS_TEXT.fields)).toEqual(FELDER);
  });
  it('nimmt nur bekannte Angaben als Text an und nichts Leeres', () => {
    expect(sauber({ vorname: ' Erika\n ', iban: 'DE00', ort: 7 })).toMatchObject({ vorname: 'Erika', ort: '' });
    expect(sauber({ vorname: 'x', iban: 'DE00' })).not.toHaveProperty('iban');
    for (const no of [null, 'x', {}, { titel: 'Privat' }, { anrede: 'Herr' }]) expect(sauber(no)).toBeNull();
    expect(sauber({ vorname: 'x'.repeat(999) }).vorname).toHaveLength(200);
  });
  it('anlegen, ändern, löschen, Neustart; die Datei verrät nichts', async () => {
    const { a, ordner, krypto, datei } = neu();
    expect(await a.sichere(ERIKA)).toBe(true);
    const [e] = (await a.liste()).saetze;
    expect(await a.sichere({ ...e, ort: 'Bremen' })).toBe(true);
    await a.sichere({ titel: 'Bewerbung', email: 'job@example.org' });
    expect(read(datei)).not.toMatch(/Erika|Bremen|example/);
    const wieder = await angaben(ordner, krypto).liste();
    expect(wieder.saetze.map((x: { ort: string }) => x.ort)).toEqual(['Bremen', '']);
    expect(readdirSync(ordner)).toEqual(['angaben.bin']);
    await a.loesche(e.id);
    expect((await a.liste()).saetze).toHaveLength(1);
    expect(await a.sichere({})).toBe(false);
  });
  it('höchstens 20 Sätze, gleichzeitige Änderungen gehen nicht verloren', async () => {
    const { a } = neu();
    const ok = await Promise.all(Array.from({ length: 22 }, (_, i) => a.sichere({ vorname: `n${i}` })));
    expect(ok.filter(Boolean)).toHaveLength(20);
    expect((await a.liste()).saetze).toHaveLength(20);
  });
  it('Seiten abschalten und wieder anbieten', async () => {
    const { a } = neu();
    await a.nicht('https://example.org');
    await a.nicht('https://example.org');
    expect((await a.liste()).nicht).toEqual(['https://example.org']);
    await a.doch('https://example.org');
    expect((await a.liste()).nicht).toEqual([]);
  });
  it('abgelehnter Schlüsselbund: nichts wird überschrieben, „Alle löschen“ geht trotzdem', async () => {
    const kaputt = { an: false };
    const { a, ordner, krypto, datei } = neu(kaputt);
    await a.sichere(ERIKA);
    const vorher = read(datei);
    kaputt.an = true;
    const t = angaben(ordner, krypto);
    await expect(t.sichere(ERIKA)).rejects.toThrow();
    await expect(t.liste()).rejects.toThrow();
    expect(read(datei)).toBe(vorher);
    await t.leere();
    expect(existsSync(datei)).toBe(false);
  });
  it('heißt im Menü nach der Person, bei mehreren mit Bezeichnung davor', () => {
    expect(heisst(sauber(ERIKA), false)).toBe('Erika Muster');
    expect(heisst(sauber(ERIKA), true)).toBe('Privat: Erika Muster');
    expect(heisst(sauber({ email: 'a@example.org' }), true)).toBe('a@example.org');
  });
});

describe('A494 Regeln der Hülle', () => {
  it('Zugriffe nur von E-Sources selbst', () => {
    for (const k of ['liste', 'sichern', 'loeschen', 'anbieten', 'leeren']) {
      const at = main.indexOf(`ipcMain.handle('angaben-${k}'`);
      expect(at, k).toBeGreaterThan(0);
      expect(main.slice(at, at + 90), k).toContain('vonUns(e) ?');
    }
  });
  it('eingesetzt wird nur, wenn im Fenster noch dieselbe Seite steht, und nur nach einem Klick', () => {
    const b = main.slice(main.indexOf('function setzeAngaben'), main.indexOf('async function bieteKontakt'));
    expect(b.indexOf('adresse(frame) !== o')).toBeLessThan(b.indexOf("frame.send('setze-kontakt'"));
    expect(b.indexOf('adresse(frame) !== o')).toBeGreaterThan(0);
    expect(main.match(/setze-kontakt/g)).toHaveLength(1);
  });
  it('unsichtbare Felder, IBAN, Ausweis und Steuer bekommen nichts, der Geburtstag seit A509 schon', () => {
    expect(seite).toContain('&& wirklichZuSehen(x)');
    const b = seite.slice(seite.indexOf('function kontaktArt'), seite.indexOf('function wirklichZuSehen'));
    expect(b).toContain('NIE.test(w)');
    const nie = /const NIE = (\/.*\/i);/.exec(seite)![1];
    for (const wort of ['iban', 'ausweis', 'steuer', 'geburt', 'karten']) expect(nie).toContain(wort);
  });
  it('liegt außerhalb von Abgleich und Sicherung', () => {
    expect(mayBackUp('angaben', 'x')).toBe(false);
    for (const f of ['gist.ts', 'fullBackup.ts', 'dailyBackup.ts', 'transfer.ts', 'storage.ts']) expect(read(`src/workspace/${f}`), f).not.toMatch(/angabenListe|listDetails/);
    expect(main).toContain("angaben(path.join(app.getPath('userData'), 'Angaben'), krypto)");
  });
});

describe('A494 Oberfläche', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('gibt es nur in der App ab Fassung 1.6.0, ein Fehler stürzt nichts ab', async () => {
    expect(keepsDetails()).toBe(false);
    expect(await listDetails()).toBeNull();
    const w: Record<string, unknown> = { esApp: { beiNeuemTab: () => {}, angabenListe: async () => { throw new Error('x'); }, angabenSichern: async () => { throw new Error('x'); } } };
    w.self = w.top = w;
    vi.stubGlobal('window', w);
    expect(keepsDetails()).toBe(true);
    expect(await listDetails()).toBeNull();
    expect(await saveDetails(EMPTY_DETAILS)).toBe(false);
  });
});
