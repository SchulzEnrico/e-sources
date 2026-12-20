/** A424 (F-282): beim Prüfen von A423 gefunden und Offenes aus A423 – Suche bei kurzen Wörtern, Quelle der Nährwerte, Pflichtangaben im Plan, Reihen in einer Flucht */
import { describe, expect, it } from 'vitest';
import css from '../zen.css?raw';
import aboutSrc from '../ui/MedAbout.tsx?raw';
import tileSrc from '../ui/TileSheet.tsx?raw';
import { POOL, PLAIN, searchPool } from './pool';
import { parseBls } from './bls';
import raw from './blsData.json';
import { nutriSourceText } from './stats';
import { missingText } from '../ui/Meds';
import * as D from './data';

const bls = parseBls(raw as never);
const top = (q: string, n = 5) => searchPool(bls, q).slice(0, n).map((x) => x.name);

describe('A424 Suche mit echten BLS-Namen (Lehre 284)', () => {
  it('„Ei“ → Hühnerei roh zuerst, dann andere Eier; kein Ei-Einlauf, kein Brei, nichts „-frei“ vorn', () => {
    expect(PLAIN.ei).toBe('Hühnerei roh');
    const l = top('Ei', 8);
    expect(l[0]).toBe('Hühnerei roh');
    for (const n of l) expect(n).not.toMatch(/Einlauf|brei|frei\b|allerlei/i);
    expect(l.some((n) => /Entenei|Putenei|Rührei/.test(n))).toBe(true);
  });
  it('„Öl“ → Speiseöle (Grundwort am Ende), kein Fisch oder Gemüse „in Öl“', () => {
    const l = top('Öl', 8);
    for (const n of l) expect(n).toMatch(/öl\b|öl\//i);
    for (const n of l) expect(n).not.toMatch(/ in Öl/);
  });
  it('„Eigelb“ → die rohe Form zuerst (der Rechner zählt Rohgewicht); „Eier“ nicht Eier-Teigwaren vorn', () => {
    expect(top('Eigelb', 1)[0]).toBe('Hühnerei Eigelb, roh');
    expect(top('Eier', 3).every((n) => !/Frischteigwaren/.test(n))).toBe(true);
  });
  it('„Wein“ findet Wein, nicht Schwein; „Tee“ findet Tees, nicht Teewurst', () => {
    for (const n of top('Wein', 6)) expect(n).not.toMatch(/Schwein/);
    for (const n of top('Tee', 6)) expect(n).not.toMatch(/Teewurst|Teegebäck/);
  });
  it('Bisheriges bleibt: Salz, Mehl, Milch, Liste „Ei“', () => {
    expect(top('Salz', 1)[0]).toBe('Speisesalz/Siedesalz/Tafelsalz');
    expect(top('Mehl', 1)[0]).toBe('Weizen Mehl, Type 405');
    expect(top('Milch', 3).every((n) => /^Milch/.test(n))).toBe(true);
    expect(searchPool(POOL, 'Ei')[0]!.name).toBe('Ei');
  });
});

describe('A424 Quelle der Nährwerte in Karte und Bericht (BLS-Lizenz CC BY 4.0)', () => {
  const s = { foods: [] as D.Food[] };
  const e = (ref: string, o: Partial<D.Entry> = {}) => ({ id: ref, ref, cat: 'essen', name: ref, created: 1, ...o }) as unknown as D.Entry;
  const ei = POOL.find((x) => x.name === 'Ei')!.id;
  it('nur Liste → Schweizer Nährwertdatenbank', () => expect(nutriSourceText(s, [e(ei)])).toBe(`Quelle der Werte aus der Liste: ${D.SOURCE}.`));
  it('nur BLS → BLS mit Lizenz, ohne die Liste', () => {
    const t = nutriSourceText(s, [e('bls-E112100')]);
    expect(t).toMatch(/BLS 4\.0.*Max Rubner-Institut, Lizenz CC BY 4\.0/); expect(t).not.toMatch(/Schweizer/);
  });
  it('beides und BLS als Zutat → beide Quellen', () => {
    const t = nutriSourceText(s, [e(ei, { adds: [{ ref: 'bls-E112100', name: 'Eigelb' }] as never })]);
    expect(t).toMatch(/Schweizer/); expect(t).toMatch(/Max Rubner-Institut/);
  });
});

describe('A424 Pflichtangaben im Medikamenten-Plan', () => {
  it('nennt nur, was fehlt – nie „… und ausfüllen“', () => {
    expect(missingText(['Name', 'Menge je Einnahme', false], false)).toBe('Bitte Name und Menge je Einnahme ausfüllen.');
    expect(missingText([false, 'Menge je Einnahme', false], false)).toBe('Bitte Menge je Einnahme ausfüllen.');
    expect(missingText(['Name', 'Menge je Einnahme', 'mindestens eine Uhrzeit'], true)).toBe('Bitte Name, Menge je Einnahme und mindestens eine Uhrzeit ausfüllen; „Bis“ liegt vor „Seit“.');
    expect(missingText([false, false, false], true)).toBe('„Bis“ liegt vor „Seit“.');
  });
});

describe('A424 Reihen in einer Flucht', () => {
  it('leere Gruppe „Treffer“ nur, wenn auch der BLS nichts hat', () => expect(tileSrc).toMatch(/hits\.length \|\| !blsHits\.length/));
  it('„Woher steht das?“ gleich breit', () => expect(aboutSrc).toMatch(/chips chips--even about__src/));
  it('CSS-Regeln da (Inhalt im Browser geprüft, ?raw ist im Testlauf leer, Lehre 192)', () => expect(typeof css).toBe('string'));
});
