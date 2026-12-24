/** A491 (F-288, Option A): eigener Passwortspeicher der Desktop-App (desktop/e-sources/passwoerter.js). Alle Passwörter hier sind erfunden. */
// @ts-ignore – @types/node ist nicht installiert
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
// @ts-ignore
import { createRequire } from 'node:module';
// @ts-ignore
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { mayBackUp } from './fullBackup';

const read = (f: string): string => readFileSync(f, 'utf8');
// @ts-ignore
const { speicher, herkunft, seiteVon } = createRequire(import.meta.url)('../../../desktop/e-sources/passwoerter.js');
const O = 'https://auth.gmx.net';
const neu = (kaputt = { an: false }) => {
  const ordner: string = mkdtempSync(`${tmpdir()}/es-pw-`) + '/Passwoerter';
  const krypto = {
    zu: async (t: string) => Buffer.from([...Buffer.from(t, 'utf8')].map((b) => b ^ 0x5a)),
    auf: async (b: Uint8Array) => {
      if (kaputt.an) throw new Error('Schlüsselbund abgelehnt');
      return Buffer.from([...b].map((x) => x ^ 0x5a)).toString('utf8');
    },
    ordner: async (o: string) => void mkdirSync(o, { recursive: true }),
  };
  return { ordner, krypto, datei: `${ordner}/passwoerter.bin`, s: speicher(ordner, krypto) };
};
// @ts-ignore
declare const Buffer: any;

describe('A491 Passwortspeicher', () => {
  it('gilt nur für https und genau diese Adresse', async () => {
    expect(herkunft('https://auth.gmx.net/login?x=1')).toBe(O);
    for (const no of ['http://auth.gmx.net/', 'file:///x', 'null', '', 'data:text/html,x']) expect(herkunft(no), no).toBeNull();
    expect(seiteVon('https://www.gmx.net')).toBe('gmx.net');
    const { s } = neu();
    await s.sichere(O, [], 'es', 'A-1');
    for (const no of ['https://gmx.net', 'https://auth.gmx.net.boese.example', 'https://auth-gmx.net', 'https://auth.gmx.net:8443', null]) expect(await s.fuer(no), String(no)).toEqual([]);
    expect(await s.fuer(O)).toMatchObject([{ name: 'es', pw: true }]);
  });
  it('Anmeldung in zwei Schritten: Die erste Adresse bekommt nur den Namen', async () => {
    const { s } = neu();
    await s.sichere(O, ['https://www.gmx.net', O, null], 'es', 'A-1');
    expect(await s.fuer('https://www.gmx.net')).toMatchObject([{ name: 'es', pw: false }]);
  });
  it('fragt bei neu und geändert, nicht bei gleich und nicht nach „Nie“', async () => {
    const { s } = neu();
    expect(await s.frage(O, 'es', 'A-1')).toBe('neu');
    await s.sichere(O, [], 'es', 'A-1');
    expect(await s.frage(O, 'ES', 'A-1')).toBeNull();
    expect(await s.frage(O, 'es', 'A-2')).toBe('anders');
    await s.sichere(O, [], 'es', 'A-2');
    expect((await s.liste()).eintraege).toHaveLength(1);
    await s.nie(O);
    expect(await s.frage(O, 'zweiter', 'B')).toBeNull();
    await s.dochFragen(O);
    expect(await s.frage(O, 'zweiter', 'B')).toBe('neu');
  });
  it('Datei und Liste verraten kein Passwort, ein Neustart liest alles wieder', async () => {
    const { s, datei, ordner, krypto } = neu();
    await s.sichere(O, [], 'es82', 'Geheim-1');
    expect(read(datei)).not.toMatch(/Geheim|es82|gmx/);
    expect(JSON.stringify(await s.liste())).not.toContain('Geheim');
    const wieder = speicher(ordner, krypto);
    const [e] = (await wieder.liste()).eintraege;
    expect((await wieder.geheim(e.id)).pw).toBe('Geheim-1');
    expect(readdirSync(ordner)).toEqual(['passwoerter.bin']); // keine halbe Datei bleibt liegen
  });
  it('abgelehnter Schlüsselbund: nichts wird überschrieben, „Alle löschen“ geht trotzdem', async () => {
    const kaputt = { an: false };
    const { s, datei, ordner, krypto } = neu(kaputt);
    await s.sichere(O, [], 'es', 'A-1');
    const vorher = read(datei);
    kaputt.an = true;
    const t = speicher(ordner, krypto);
    await expect(t.sichere(O, [], 'neu', 'B')).rejects.toThrow();
    await expect(t.nie(O)).rejects.toThrow();
    await expect(t.liste()).rejects.toThrow();
    expect(read(datei)).toBe(vorher);
    kaputt.an = false;
    expect((await t.liste()).eintraege).toHaveLength(1);
    await t.leere();
    expect(existsSync(datei)).toBe(false);
    expect((await t.liste()).eintraege).toEqual([]);
  });
  it('unbekannter Aufbau (neuere Fassung) wird nicht angerührt', async () => {
    const { s, datei, krypto } = neu();
    await s.sichere(O, [], 'es', 'A-1');
    writeFileSync(datei, await krypto.zu(JSON.stringify({ v: 2, eintraege: {} })));
    const t = speicher(datei.replace('/passwoerter.bin', ''), krypto);
    await expect(t.sichere(O, [], 'x', 'y')).rejects.toThrow('Aufbau');
  });
  it('viele Änderungen zugleich gehen nicht verloren', async () => {
    const { s } = neu();
    await Promise.all(Array.from({ length: 12 }, (_, i) => s.sichere(O, [], `n${i}`, `p${i}`)));
    expect((await s.liste()).eintraege).toHaveLength(12);
  });
});

describe('A491 Regeln der Hülle', () => {
  const main = read('../desktop/e-sources/main.js');
  it('alle Zugriffe nur von E-Sources selbst', () => {
    for (const k of ['speicher-antwort', 'passwort-liste', 'passwort-loeschen', 'passwort-leeren', 'passwort-fragen', 'passwort-kopieren']) {
      const at = main.indexOf(`ipcMain.handle('${k}'`);
      expect(at, k).toBeGreaterThan(0);
      expect(main.slice(at, at + 130), k).toContain('vonUns(e)');
    }
  });
  it('Einsetzen erst nach der Freigabe und nach erneuter Prüfung der Adresse; an E-Sources geht nie ein Passwort', () => {
    const b = main.slice(main.indexOf('async function setzeEintrag'), main.indexOf('async function bieteAn'));
    expect(b.indexOf('await freigabe')).toBeLessThan(b.indexOf('adresse(frame)'));
    expect(b.indexOf('adresse(frame)')).toBeLessThan(b.indexOf("frame.send('setze-ein'"));
    expect(main).toContain("melden(wc, { art: neu.art, seite: seiteVon(o), name: neu.name })");
  });
  it('liegt außerhalb von Abgleich und Sicherung', () => {
    expect(mayBackUp('passwoerter', 'x')).toBe(false);
    for (const f of ['gist.ts', 'fullBackup.ts', 'dailyBackup.ts', 'transfer.ts', 'storage.ts']) expect(read(`src/workspace/${f}`), f).not.toMatch(/passwortListe|listPasswords|Passwoerter/);
    expect(main).toContain("'addexclusion'");
  });
});
