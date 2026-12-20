/** A385 (Doc A380 GT3/GT5/GT7: „Bericht nur angetippt“): „Was mir guttut“ im Bericht und in der Ansicht beim Arzttermin */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as G from './good';
import * as M from './meds';
import * as S from './stats';
import { tables } from './table';
import { fuerLong } from './medLabel';
import charts from '../ui/Charts.tsx?raw';
import sheet from '../ui/ReportSheet.tsx?raw';
import show from '../ui/Show.tsx?raw';
import report from './report.ts?raw';

const T = '2026-12-18';
const days = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', T];
const base = (): D.Profile => D.cleanProfile({ id: 'p1', name: 'Enrico', tiles: [], entries: [], books: [], pages: [], rules: { name: 'Meine Spielregeln', list: [] }, notes: {}, base: { weights: [] } })!;
const exp = (of: string, text: string, day = T, help?: 'ja' | 'nein'): M.Exp => ({ id: `${of}-${day}-${text.length}`, of, day, text, created: Date.now(), ...(help ? { help } : {}) });
const full = () => {
  let p = M.agreeMeds(base());
  p = M.putMed(p, { id: 'm1', name: 'Zopiclon', strength: '7,5 mg', dose: '1 Tablette', times: ['22:00'], from: T, created: 1, group: 'benzo' });
  p = M.putMed(p, { id: 'm2', name: 'Baldrian', dose: '2 Dragees', times: ['21:00'], from: T, created: 1, group: 'homoe', fuer: { text: 'Zur Beruhigung', src: 'packung' } });
  p = G.setMedTags(p, 'm1', ['Schlaf']); p = G.setMedTags(p, 'm2', ['Unruhe']);
  p = G.putGood(p, { id: 'g1', name: 'Spaziergang', kind: 'bewegung', tags: ['Grübeln'], created: 1 });
  p = G.putExp(p, exp('g1', 'Eine Runde um\nden Block', '2026-12-14', 'ja'));
  p = G.putExp(p, exp('g1', 'Vor dem Zeitraum', '2026-11-01'));
  p = G.putExp(p, exp('m2', 'Abends ruhiger', T));
  return p;
};
const on = (p: D.Profile): D.Profile => S.toggleCat(p, 'guttut');

describe('A385 nur angetippt (GT7)', () => {
  it('ab Werk nicht im Bericht, nach Antippen schon', () => {
    const p = full();
    expect(S.inReport(p, 'guttut')).toBe(false);
    expect(S.sections({ foods: [] }, p, days, (c) => S.inReport(p, c), true).some((x) => x.id === 'guttut')).toBe(false);
    expect(S.inReport(on(p), 'guttut')).toBe(true);
  });
  it('nur im Bericht wählbar: nicht im Überblick, nicht in den Tabellen', () => {
    const p = on(full());
    expect(S.reportCats(p).some((c) => c.id === 'guttut')).toBe(true);
    expect(S.catsFor(p).some((c) => c.id === 'guttut')).toBe(false);
    expect(S.isOn(p, 'guttut')).toBe(false);
    expect(tables({ foods: [] }, p, days, () => true).map((t) => t.name).join()).not.toMatch(/guttut/i);
  });
});

describe('A385 Inhalt (GT3, GT5)', () => {
  const p = on(full()); const x = S.sections({ foods: [] }, p, days, (c) => S.inReport(p, c), true).find((y) => y.id === 'guttut')!;
  it('Sammlung mit Stichworten, feste Reihenfolge, abhängig machende zuletzt mit festem Satz', () => {
    expect(x.facts[0]).toBe(S.GOOD_NOTE);
    expect(x.facts.slice(1)).toEqual([
      'Spaziergang (Bewegung und Aktivität). Hilft mir bei: Grübeln',
      `Baldrian. Indikation (${fuerLong('packung')}): Zur Beruhigung. Hilft mir bei: Unruhe`,
      `Zopiclon 7,5 mg. Hilft mir bei: Schlaf. ${G.RISKY_NOTE}`,
    ]);
  });
  it('nur Erfahrungen aus dem Zeitraum, mit Datum und Wort, nie eine Menge', () => {
    expect(x.rows).toEqual([
      { day: '2026-12-14', lines: ['Spaziergang (Bewegung und Aktivität): Eine Runde um den Block (hat geholfen)'] },
      { day: T, lines: ['Baldrian: Abends ruhiger'] },
    ]);
    expect(x.used).toBe(2);
    expect([...x.facts, ...x.rows.flatMap((r) => r.lines)].join(' ')).not.toMatch(/Tablette|Dragee|22:00|21:00|nimm/i);
    expect(S.usedText(x, 7)).toBe('Erfahrungen eingetragen an 2 von 7 Tagen');
  });
  it('ohne Medikamenten-Einwilligung keine Mittel', () => {
    const q = on(G.putGood(base(), { id: 'g1', name: 'Tee', kind: 'trinken', created: 1 }));
    const y = S.sections({ foods: [] }, q, days, (c) => S.inReport(q, c), true).find((z) => z.id === 'guttut')!;
    expect(y.facts).toEqual([S.GOOD_NOTE, 'Tee (Getränk)']);
    expect(y.rows).toEqual([]);
  });
  it('leere Sammlung: „Noch nichts gesammelt.“ statt „nichts eingetragen“', () => {
    const q = on(base()); const y = S.sections({ foods: [] }, q, days, (c) => S.inReport(q, c), true).find((z) => z.id === 'guttut')!;
    expect(y.empty).toBe(true); expect(y.facts).toEqual([S.GOOD_EMPTY]);
  });
});

describe('A385 Oberfläche', () => {
  it('Symbol ohne Sterne, Hinweis im Fenster, gleiche Zeile in PDF und Arzttermin', () => {
    expect(charts).toMatch(/guttut: 'catGift'/);
    expect(sheet).toMatch(/„Was mir guttut“ sind ab Werk nicht dabei/);
    expect(show).toMatch(/S\.usedText\(x, days\.length\)/);
    expect(report).toMatch(/usedText\(x, days\.length\)/);
  });
});
