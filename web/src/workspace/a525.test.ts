import { describe, expect, it } from 'vitest';
import { sameUrlKey } from './bookmarks';
import { calcOf, readNumber } from './calc';
import { memoText } from './memo';

const de = (q: string) => calcOf(q, 'de')?.copy ?? null;
const en = (q: string) => calcOf(q, 'en')?.copy ?? null;

describe('A525 (F-111): Rechnen im Suchfeld', () => {
  it('Grundrechenarten, Klammern, Punkt vor Strich', () => {
    expect(de('12,5*4')).toBe('50');
    expect(de('2+3*4')).toBe('14');
    expect(de('(2+3)*4')).toBe('20');
    expect(de('10 - 4 - 3')).toBe('3');
    expect(de('2^3^2')).toBe('512');
    expect(de('-2^2+0')).toBe('-4');
    expect(de('3*-2')).toBe('-6');
  });
  it('Zeichen aus Texten: ×, ÷, x, Gedankenstrich, Doppelpunkt mit Abstand', () => {
    expect(de('3 × 4')).toBe('12');
    expect(de('3x4')).toBe('12');
    expect(de('9 ÷ 2')).toBe('4,5');
    expect(de('10 : 4')).toBe('2,5');
    expect(de('10 – 4')).toBe('6');
  });
  it('Schreibweise je Sprache', () => {
    expect(readNumber('1.234,5', 'de')).toBe(1234.5);
    expect(readNumber('1,234.5', 'en')).toBe(1234.5);
    expect(readNumber('2.5', 'de')).toBe(2.5);
    expect(readNumber('1.2.3', 'de')).toBeNull();
    expect(de('1.500*2')).toBe('3000');
    expect(en('1.5*2')).toBe('3');
    expect(calcOf('1000*1234,5', 'de')?.shown).toBe('1.234.500');
    expect(calcOf('1000*1234.5', 'en')?.shown).toBe('1,234,500');
  });
  it('Prozent wie auf dem Taschenrechner', () => {
    expect(de('200 + 19 %')).toBe('238');
    expect(de('200-10%')).toBe('180');
    expect(de('200*19%')).toBe('38');
    expect(de('10% + 5%')).toBe('0,15');
  });
  it('keine Rundungsreste, kein Ergebnis bei Unsinn', () => {
    expect(de('0,1+0,2')).toBe('0,3');
    expect(de('1-1,0')).toBe('0');
    expect(de('5/0')).toBeNull();
    expect(de('5+')).toBeNull();
    expect(de('(5+3')).toBeNull();
    expect(de('5 3')).toBeNull();
    expect(de('42')).toBeNull();
    expect(de('')).toBeNull();
    expect(de('abc+1')).toBeNull();
    expect(de('C++')).toBeNull();
  });
  it('Datum, Uhrzeit, Rufnummer und Spannen bleiben Suche, mit = wird gerechnet', () => {
    for (const q of ['25.12.2026', '2026-12-25', '25/12/2026', '12/2026', '17:30', '24/7', '10-12', '040/1234567', '0176 4117-8225', '+49 40-1234']) expect(de(q), q).toBeNull();
    expect(de('=10-12')).toBe('-2');
    expect(de('=24/7')).toBe('3,42857142857');
    expect(calcOf('=2+2', 'de')?.forced).toBe(true);
    expect(de('2+2=')).toBe('4');
  });
  it('zeigt die Rechnung lesbar', () => {
    expect(calcOf('200+19%', 'de')?.sum).toBe('200 + 19 %');
    expect(calcOf('12,5*4-3', 'de')?.sum).toBe('12,5 × 4 − 3');
  });
});

describe('A525 (NF-04): Fehler des Abgleichs in beiden Sprachen', () => {
  it('Rückfragen hängen nicht mehr am deutschen Wortlaut', async () => {
    const name = 'node:fs';
    const fs = (await import(/* @vite-ignore */ name)) as { readFileSync(p: string, e: string): string };
    const url = (f: string) => decodeURIComponent(new URL(f, import.meta.url).pathname);
    expect(fs.readFileSync(url('../components/Sync.tsx'), 'utf8')).not.toMatch(/startsWith\('Nicht/);
    expect(fs.readFileSync(url('./gist.ts'), 'utf8')).not.toMatch(/GistError\(['`]/);
    expect(fs.readFileSync(url('./useGistSync.ts'), 'utf8')).not.toMatch(/(GistError\(|error: )['`]/);
  });
});

describe('A525 (NF-05): Adressen nur einmal zerlegen', () => {
  it('rechnet je Text einmal, vergisst den ältesten, merkt sich nichts Langes', () => {
    let n = 0;
    const f = memoText((s) => (n++, s.toUpperCase()), 2, 5);
    expect([f('a'), f('a'), f('b'), f('a')]).toEqual(['A', 'A', 'B', 'A']);
    expect(n).toBe(2);
    f('c'); // „a“ fällt weg
    f('a');
    expect(n).toBe(4);
    f('zu lang');
    f('zu lang');
    expect(n).toBe(6);
  });
  it('gleiche Seite wie bisher', () => {
    expect(sameUrlKey('https://Example.org/a/')).toBe(sameUrlKey('example.org/a'));
    expect(sameUrlKey('https://example.org/a?x=1')).not.toBe(sameUrlKey('https://example.org/a'));
  });
});
