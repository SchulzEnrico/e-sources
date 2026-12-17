import { describe, expect, it } from 'vitest';
import { parseLabel, rowsOf } from './label';
import { parseExtras } from './labelExtras';
import { evenLight } from './light';

const get = (...t: string[]) => { const r = parseExtras(t); return Object.fromEntries(r.extra.map((x) => [x.name, `${x.val.lt ? '<' : ''}${x.val.v} ${x.unit}${r.check.includes(x.id) ? ' ?' : ''}`])); };
describe('Vitamine und Spurenelemente aus dem Foto', () => {
  it('Haferdrink: „µ“ als p, u, H gelesen, „B12“ als „812“ – die Prozentangabe bestätigt', () => {
    expect(get('pro 100 ml\nVitamin D 1,1 pg(22%*) |\n| Riboflavin 0,21 mg(15%*) |\nVitamin 812 0,38 Hg (15 %*) |\nCalcium 120 mg (15 %*)\nJod 22,5 ug (15 %*)')).toEqual({ 'Vitamin D': '1.1 µg', 'Vitamin B2 (Riboflavin)': '0.21 mg', 'Vitamin B12': '0.38 µg', Calcium: '120 mg', Jod: '22.5 µg' });
  });
  it('Prozentangabe berichtigt verlorenes Komma und falsche Einheit; passt nichts, wird markiert', () => {
    expect(get('je 100 g\nVitamin B12 038 mg (15%)\nZink 22 mg (22 %)\nBiotin 33 8 (66%**)\nEisen 9,0 mg (15 %)')).toEqual({ 'Vitamin B12': '0.38 µg', Zink: '2.2 mg', Biotin: '33 µg', Eisen: '9 mg ?' });
  });
  it('mehrere Spalten: es gilt die erste (100 g), die Portion dient als Gegenprobe', () => {
    expect(get('je 100 g je Portion 30 g % NRV\nFolsäure 166 ug 50 pg 25%\nThiamin (B1) 0,91 mg 0,27 mg 25%\nVitamin B6 1,2 mg 0,35 mg 25%\nMagnesium 250 mg 99 mg 20%')).toEqual({ 'Vitamin B1 (Thiamin)': '0.91 mg', 'Vitamin B6': '1.2 mg', 'Folsäure': '166 µg', Magnesium: '250 mg ?' });
    expect(get('je 100 g\nCalcium (mg) 120 48\nVitamin B1 2,1 mg\nVitamin E 1,8 mg α-TE')).toEqual({ Calcium: '120 mg ?', 'Vitamin B1 (Thiamin)': '2.1 mg', 'Vitamin E': '1.8 mg' });
  });
  it('ohne lesbare Einheit, aus Zutatenliste, Salz-Zeile oder Werbung wird nichts erfunden', () => {
    expect(get('100 g\nVitamin C 12\nZutaten: Vitamine (Niacin, B6, Vitamin D3), Eisen, modifizierte Stärke\nSalz (Natrium x 2,5) 1,1 g\nKoffein 0,03 %\nmit 30 % Zink\nKoffein 80 mg/250 ml\nChromoxid 5 mg')).toEqual({});
  });
  it('Koffein, einzelne Fette, „<“', () => {
    expect(get('100 ml\nErhöhter Koffeingehalt. (32 mg/100 ml)\ndavon einfach ungesättigte Fettsäuren 1,9 g\ndavon mehrfach ungesättigte Fettsäuren <0,5 g\nOmega-3-Fettsäuren 2,1 g')).toEqual({ 'einfach ungesättigte Fettsäuren': '1.9 g', 'mehrfach ungesättigte Fettsäuren': '<0.5 g', 'Omega-3-Fettsäuren': '2.1 g', Koffein: '32 mg ?' });
  });
  it('Mineralwasser je Liter → 100 ml, auch neben einer Tabelle je 100 ml', () => {
    const r = parseExtras(['Analyse mg/l\nCalcium (Ca2+) 348\nNatrium (Na+) 118\nFluorid (F-) 0,2']); expect(r.litre).toBe(true); expect(r.extra.map((x) => x.val.v)).toEqual([34.8, 11.8, 0.02]);
    expect(get('Nährwerte pro 100 ml 0 kcal\nMagnesium 108 mg/l')).toEqual({ Magnesium: '10.8 mg ?' });
  });
  it('nur je Tagesdosis: nicht übernehmen, aber sagen', () => { expect(parseExtras(['pro Tagesdosis (1 Tablette) % NRV\nVitamin C 80 mg 100 %'])).toEqual({ extra: [], check: [], dose: true }); });
  it('zwei Durchgänge: gleich gelesen gilt als sicher, verschieden wird markiert', () => { expect(get('100 g\nMagnesium 56 mg', '100 g\nMagnesium 56 mg')).toEqual({ Magnesium: '56 mg' }); expect(get('100 g\nEisen 2,1 mg', '100 g\nEisen 2,7 mg').Eisen).toMatch(/\?$/); });
  it('ungesättigte Fette verfälschen die gesättigten nicht, auch umgebrochen', () => { const l = parseLabel(['Energie 246 kJ / 59 kcal\nFett 3,0 g\ndavon gesättigte Fettsäuren 0,3 g\ndavon einfach ungesättigte\nFettsäuren 1,9 g\nKohlenhydrate 6,6 g\nEiweiß 1,0 g']); expect(l.values.gesf).toEqual({ v: 0.3 }); expect(l.fits).toBe(true); });
  it('zwei Energiepaare: es gilt das passende; „g“ als „8“ gelesen', () => { const l = parseLabel(['Energie 756/182\n(kJ/kcal) 21657521\nFett (g) 37,5 13,1\nKohlenhydrate (g) 38,2\nEiweiß (g) 6,7\nSalz 1,138']); expect(l.values.kcal).toEqual({ v: 521 }); expect(l.values.salz).toEqual({ v: 1.13 }); expect(l.fits).toBe(true); });
});
describe('Foto vorbereiten', () => {
  const table = (k: number) => ['Vitamin C hochdosiert', 'Vitamin D aus Flechten', 'Magnesium als Citrat', 'Eisen als Gluconat', 'Zink', 'Jod'].flatMap((n, i) => { const y = 100 + i * 40; const at = (x: number) => y + k * x; const w = n.length * 12; return [{ text: n, x0: 20, x1: 20 + w, y0: at(20), y1: at(20 + w), h: 24 }, { text: `${i + 1},5 mg`, x0: 900, x1: 980, y0: at(900), y1: at(980), h: 24 }]; });
  it('verbindet Name und Wert nach der Lage – auch schief um mehr als eine Zeile', () => { for (const k of [0, 0.03, 0.06, -0.06]) { const r = rowsOf(table(k)).split('\n'); expect(r[0]).toBe('Vitamin C hochdosiert 1,5 mg'); expect(r[4]).toBe('Zink 5,5 mg'); expect(r).toHaveLength(6); } });
  it('ohne messbare Neigung lieber nichts als eine verrutschte Zeile', () => { expect(rowsOf(table(0.05).filter((p) => p.x1 - p.x0 < 90))).toBe(''); });
  it('gleicht Schatten aus: Papier überall hell, Schrift überall dunkel', () => {
    const w = 240, h = 96, d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; const l = 90 + (x / w) * 150; d[p] = d[p + 1] = d[p + 2] = y % 12 === 0 && x % 6 < 3 ? l * 0.3 : l; d[p + 3] = 255; }
    evenLight(d, w, h); const at = (x: number, y: number) => d[(y * w + x) * 4]!; for (const x of [5, 119, 233]) expect(at(x, 50)).toBeGreaterThan(170); for (const x of [6, 120, 234]) expect(at(x, 48)).toBeLessThan(110);
  });
});
