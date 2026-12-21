/** A444 („Keine Silbentrennung“): Spalten auf den Blättern richten sich nach dem längsten Wort. */
import { describe, expect, it } from 'vitest';
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { CAP, colMin, LEAST, piecesOf, planCols, type Col } from './sheetFit';

const col = (text: number, pref = 0, rest = 10): Col => ({ needs: [{ text, rest }], pref });
const sum = (l: number[]) => l.reduce((a, x) => a + x, 0);
describe('Spalten nach dem längsten Wort (A444)', () => {
  it('Umbruch nur an Leerzeichen und geschriebenem Bindestrich', () => {
    expect(piecesOf('ERP-System der FIT, Lackiermeister/in')).toEqual(['ERP-', 'System', 'der', 'FIT,', 'Lackiermeister/in']); expect(piecesOf('(1–3) −2')).toEqual(['(1–3)', '−2']);
  });
  it('passt alles: volle Schrift, genau so breit wie das Blatt, keine Spalte unter ihrem Wort, Platz für lange Texte', () => {
    const c = [col(50), col(120, 300), col(40)]; const p = planCols(c, 600); expect(p.fit).toBe(1); expect(sum(p.widths)).toBe(600); p.widths.forEach((w, i) => expect(w).toBeGreaterThanOrEqual(colMin(c[i]!, 1))); expect(p.widths[1]).toBeGreaterThan(250);
  });
  it('zu eng: erst kleinere Schrift, dann breiteres Blatt, dann rollen', () => {
    const c = Array.from({ length: 7 }, () => col(90)); // 700 bei voller Schrift
    const a = planCols(c, 650); expect(a.fit).toBeLessThan(1); expect(a.fit).toBeGreaterThanOrEqual(LEAST); expect(sum(a.widths)).toBe(650);
    const b = planCols(c, 560, 660); expect(b.wide).toBe(false); expect(sum(b.widths)).toBeGreaterThan(560); expect(sum(b.widths)).toBeLessThanOrEqual(660);
    const w = planCols([...c, ...c], 700); expect(w.wide).toBe(true); expect(w.fit).toBe(LEAST); expect(sum(w.widths)).toBeGreaterThan(700);
    expect(planCols(c, 330).fit).toBe(1); // iPhone: rollt, bleibt lesbar
  });
  it('eine lange Adresse macht keine Spalte breiter als CAP', () => { expect(colMin(col(2000), 1)).toBe(CAP + 10); });
  it('auf den Blättern gibt es keine Silbentrennung mehr', () => { expect(readFileSync('src/App.css', 'utf8')).not.toMatch(/hyphens:\s*auto/); });
});
