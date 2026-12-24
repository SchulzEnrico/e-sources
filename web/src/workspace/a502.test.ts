/** A502 (F-288): Sicherungsdatei für Passwörter mit eigenem Kennwort. Alle Passwörter hier sind erfunden. */
// @ts-ignore – @types/node ist nicht installiert
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
// @ts-ignore
import { createRequire } from 'node:module';
// @ts-ignore
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { FILE_WORD_MIN } from './webPage';
import { pickGroup } from '../components/Bookmarks';
import { SOURCE_MAP_TEXT } from './terms';

// @ts-ignore
declare const Buffer: any;
// @ts-ignore
const hole = createRequire(import.meta.url);
const { verpacke, packeAus, taugt, MINDESTENS } = hole('../../../desktop/e-sources/passwortdatei.js');
const { speicher } = hole('../../../desktop/e-sources/passwoerter.js');
const { angaben } = hole('../../../desktop/e-sources/angaben.js');
const read = (f: string): string => readFileSync(f, 'utf8');
const WORT = 'lang genug für heute ä';
const O = 'https://auth.gmx.net';
const krypto = (n: number) => ({ zu: async (t: string) => Buffer.from([...Buffer.from(t, 'utf8')].map((b: number) => b ^ n)), auf: async (b: Uint8Array) => Buffer.from([...b].map((x) => x ^ n)).toString('utf8'), ordner: async (o: string) => void mkdirSync(o, { recursive: true }) });
const mac = (n: number) => { const o: string = mkdtempSync(`${tmpdir()}/es-pwd-`); return { pw: speicher(`${o}/P`, krypto(n)), an: angaben(`${o}/A`, krypto(n)) }; };

describe('A502 Sicherungsdatei', () => {
  it('auf und zu, ohne lesbaren Inhalt, jedes Mal anders', async () => {
    const d = { eintraege: [{ seite: O, name: 'es82', pw: 'Geheim-1' }], nie: [], saetze: [] };
    const a = await verpacke(d, WORT, 14); const b = await verpacke(d, WORT, 14);
    expect(a.toString('latin1')).not.toMatch(/Geheim|es82|gmx/);
    expect(a.equals(b)).toBe(false);
    expect(await packeAus(a, WORT)).toEqual(d);
    expect(await packeAus(a, WORT.normalize('NFD'))).toEqual(d);
  });
  it('falsches Kennwort, veränderte und fremde Datei öffnen nicht', async () => {
    const a = await verpacke({ eintraege: [] }, WORT, 14);
    await expect(packeAus(a, WORT + 'x')).rejects.toThrow('kennwort');
    for (const i of [10, 30, 40, a.length - 1]) { const k = Buffer.from(a); k[i] ^= 1; await expect(packeAus(k, WORT), String(i)).rejects.toThrow('kennwort'); }
    await expect(packeAus(Buffer.from('PK irgendwas, das viel länger ist als der Kopf einer Datei'), WORT)).rejects.toThrow('datei');
    const gross = Buffer.from(a); gross[6] = 30; await expect(packeAus(gross, WORT)).rejects.toThrow('datei');
  });
  it('kurze Kennwörter nimmt sie nicht, Oberfläche und Hülle verlangen dasselbe', async () => {
    expect(taugt('elf Zeichen')).toBe(false); expect(taugt('zwölfZeichen')).toBe(true); expect(MINDESTENS).toBe(FILE_WORD_MIN);
    await expect(verpacke({ eintraege: [] }, 'kurz')).rejects.toThrow('kurz');
  });
  it('neuer Mac mit anderem Schlüsselbund bekommt alles', async () => {
    const alt = mac(0x5a); await alt.pw.sichere(O, ['https://www.gmx.net'], 'es82', 'Geheim-1'); await alt.pw.nie('https://nie.example');
    await alt.an.sichere({ titel: 'Privat', vorname: 'Erika', ort: 'Hamburg' });
    const d = await packeAus(await verpacke({ ...(await alt.pw.alles()), saetze: (await alt.an.liste()).saetze }, WORT, 14), WORT);
    const neu = mac(0x33);
    expect(await neu.pw.uebernimm(d.eintraege, d.nie)).toEqual({ neu: 1, ersetzt: 0, gleich: 0 });
    expect(await neu.pw.geheim((await neu.pw.liste()).eintraege[0].id)).toMatchObject({ seite: O, auch: ['https://www.gmx.net'], name: 'es82', pw: 'Geheim-1' });
    expect((await neu.pw.liste()).nie).toEqual(['https://nie.example']);
    expect(await neu.an.uebernimm(d.saetze)).toBe(1); expect(await neu.an.uebernimm(d.saetze)).toBe(0);
    expect(await neu.pw.uebernimm(d.eintraege, d.nie)).toEqual({ neu: 0, ersetzt: 0, gleich: 1 });
  });
  it('das jüngere Passwort gilt, Unsinn und unsichere Seiten kommen nicht hinein', async () => {
    const { pw } = mac(1); await pw.sichere(O, [], 'es', 'jetzt'); const id = (await pw.liste()).eintraege[0].id;
    expect(await pw.uebernimm([{ seite: O, auch: [], name: 'ES', pw: 'früher', zeit: 5 }])).toMatchObject({ gleich: 1 });
    expect((await pw.geheim(id)).pw).toBe('jetzt');
    expect(await pw.uebernimm([null, {}, { seite: 'http://x.example', name: 'a', pw: 'b', zeit: 1 }, { seite: O + '/pfad', name: 'a', pw: 'b' }, { seite: O, name: 'a', pw: '' }])).toEqual({ neu: 0, ersetzt: 0, gleich: 0 });
    expect((await pw.liste()).eintraege).toHaveLength(1);
  });
  it('Abgleich, tägliche Sicherung und „Alles sichern“ kennen die Datei nicht', () => {
    for (const f of ['gist.ts', 'fullBackup.ts', 'dailyBackup.ts', 'transfer.ts', 'storage.ts']) expect(read(`src/workspace/${f}`), f).not.toMatch(/passwortDatei|PasswordFile/);
    expect(read('../desktop/e-sources/preload.js')).not.toMatch(/passwortAlles|tresor/);
  });
});

describe('A502 keine Frage nach der Kategorie', () => {
  const app = read('src/App.tsx');
  it('Frage, Knöpfe und Regel sind weg, Gemerktes gilt still', () => {
    for (const f of ['src/App.tsx', 'src/workspace/terms.ts', 'src/workspace/rules.ts']) expect(read(f), f).not.toMatch(/Welche Kategorie|askNone|keepNone|Nach der Kategorie fragen|ruleOn\(ws, 'ask'\)/);
    expect(app).toContain("if (sug?.from === 'site' && sug.id !== undefined) dispatch({ type: 'panelCategory', id: p.id, category: sug.id });");
  });
});

describe('A502 „Alle wählen“ je Kategorie', () => {
  it('wählt nur diese Kategorie, der Rest der Auswahl bleibt', () => {
    const a = pickGroup(new Set(['x', 'a1']), ['a1', 'a2'], true); expect([...a].sort()).toEqual(['a1', 'a2', 'x']);
    expect([...pickGroup(a, ['a1', 'a2'], false)]).toEqual(['x']);
  });
  it('steht in Cockpit und Library, „offen“ heißt jetzt „Zum Portal“', () => {
    for (const f of ['SourceCockpit', 'Bookmarks']) expect(read(`src/components/${f}.tsx`)).toContain('<CatPick name=');
    expect(SOURCE_MAP_TEXT.openChip(1)).toBe('Zum Portal'); expect(SOURCE_MAP_TEXT.openChip(2)).toBe('Zum Portal (2)');
  });
});
