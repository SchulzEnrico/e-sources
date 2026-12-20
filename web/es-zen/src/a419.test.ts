import { describe, expect, it } from 'vitest';
import * as D from './model/data';
import { nutriTable, shownValue, energyText, shownExtra } from './model/nutriTable';

const n = (o: Partial<Record<D.NutrientId, number>>): D.Nutrients => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v }])) as D.Nutrients;
const ui = import.meta.glob<string>(['./ui/NutriCalc.tsx', './ui/DishSheet.tsx', './ui/MedOnce.tsx', './ui/Habits.tsx', './ui/ProfileSheets.tsx'], { query: '?raw', import: 'default', eager: true });

describe('A419 ES-zen: Nährwerte berechnen (Doc A418)', () => {
  const mehl = { name: 'Mehl', grams: 250, per100: n({ kcal: 343, fett: 1, gesf: 0.15, kh: 70.9, zucker: 0.7, ballast: 4, eiweiss: 10, salz: 0.0025 }) };
  const ei = { name: 'Eigelb', grams: 18, per100: n({ kcal: 350, fett: 31.9, gesf: 9.1, kh: 0.3, zucker: 0.3, ballast: 0, eiweiss: 16.1, salz: 0.12 }), kj: 1450 };
  it('rechnet ungerundet, je 100 g vom Rohgewicht, je Portion und gesamt', () => {
    const t = nutriTable([mehl, ei], { portions: 4 });
    expect(t.raw).toBe(268); expect(t.done).toBe(false);
    expect(t.total.kcal).toBeCloseTo(857.5 + 63, 10);
    expect(t.per100.kcal).toBeCloseTo((920.5 * 100) / 268, 10);
    expect(t.portion.fett).toBeCloseTo((2.5 + 5.742) / 4, 10);
    expect(t.total.salz).toBeCloseTo(0.00625 + 0.0216, 12); // nicht vorher gerundet
    expect(t.total.kj).toBeCloseTo((343 * 4.184 * 250) / 100 + 261, 8); // kJ der Quelle geht vor
  });
  it('gewogenes Fertiggewicht bestimmt „je 100 g“ (N5)', () => {
    const t = nutriTable([mehl, ei], { portions: 1, done: 400 });
    expect(t.base).toBe(400); expect(t.per100.kcal).toBeCloseTo(920.5 / 4, 10); expect(t.total.kcal).toBeCloseTo(920.5, 10);
  });
  it('fehlende Werte werden genannt, nie geschätzt; ohne Gewicht keine Summe', () => {
    const t = nutriTable([mehl, { name: 'Gewürz', grams: 2, per100: n({ kcal: 300 }) }], { portions: 1 });
    expect(t.total.kcal).toBeDefined(); expect(t.total.zucker).toBeUndefined(); expect(t.gaps.zucker).toEqual(['Gewürz']);
    const u = nutriTable([mehl, { name: 'Prise', grams: null }], { portions: 1 });
    expect(u.raw).toBeNull(); expect(u.total).toEqual({}); expect(u.noWeight).toEqual(['Prise']);
  });
  it('rundet erst in der Anzeige nach EU-Leitlinie Tabelle 4', () => {
    expect(shownValue('kcal', 343.49)).toBe('343 kcal');
    expect(shownValue('fett', 12.6)).toBe('13 g'); expect(shownValue('fett', 9.96)).toBe('10 g'); expect(shownValue('fett', 3.24)).toBe('3,2 g'); expect(shownValue('fett', 0.4)).toBe('< 0,5 g'); expect(shownValue('fett', 0)).toBe('0 g');
    expect(shownValue('gesf', 0.15)).toBe('0,2 g'); expect(shownValue('gesf', 0.08)).toBe('< 0,1 g');
    expect(shownValue('salz', 1.234)).toBe('1,2 g'); expect(shownValue('salz', 0.034)).toBe('0,03 g'); expect(shownValue('salz', 0.01)).toBe('< 0,01 g');
    expect(energyText({ kcal: 250, kj: 1046.3 })).toBe('1.046 kJ / 250 kcal');
    expect(shownExtra('calcium', 123.456)).toBe(123); expect(shownExtra('eisen', 1.234)).toBe(1.2);
  });
  it('Fenster folgt showsNumbers, Tabelle auch beim Gericht, Satz gegen Verkaufsetiketten, Zubereitung gespeichert', () => {
    const calc = ui['./ui/NutriCalc.tsx']!;
    expect(calc).toContain('D.showsNumbers(profile)'); expect(calc).toContain('nicht für Verkaufsetiketten'); expect(calc).toContain('Max Rubner-Institut');
    expect(ui['./ui/DishSheet.tsx']).toContain('<NutriTableView'); expect(ui['./ui/ProfileSheets.tsx']).toContain("props.go('calc')");
    const f = D.cleanFoods([{ id: 'a', name: 'Suppe', cat: 'essen', base: 'g', dish: { parts: [{ name: 'Wasser', amount: 1, unit: 'g' }], makes: 1 }, steps: 'Kochen.', created: 1 }, { id: 'b', name: 'Brot', cat: 'essen', base: 'g', steps: 'x', created: 1 }]);
    expect(f[0]!.steps).toBe('Kochen.'); expect(f[1]!.steps).toBeUndefined();
  });
  it('Stärke bricht im Chip „Zuletzt genommen“ nicht zwischen Zahl und Einheit um', () => {
    expect(ui['./ui/MedOnce.tsx']).toContain('pick(r)}>{tileTitle(r)}'); expect(ui['./ui/Habits.tsx']).toContain("r.str.replace(/ /g, '\\u00a0')");
  });
});

import { BLS_PREFIX, blsById, loadBls, parseBls, setBls } from './model/bls';
import raw from './model/blsData.json?raw';

describe('A419 ES-zen: BLS 4.0 als Datenquelle (Doc A418 N2/N6)', () => {
  const data = JSON.parse(raw) as Parameters<typeof parseBls>[0] & { sha: string; source: string };
  it('ganze Datei: 7.140 Einträge, unveränderte Werte, Quelle und Lizenz dabei', () => {
    expect(data.items.length).toBe(7140); expect(data.sha).toBe('524bbefe25b691f5cb3de7a9f3e27fa2967aebfeabf217d99414ba7806e78c60');
    expect(data.source).toContain('Max Rubner-Institut'); expect(data.source).toContain('CC BY 4.0');
    const l = parseBls(data);
    const yolk = l.find((x) => x.name === 'Hühnerei Eigelb, roh')!;
    expect(yolk.id).toBe(`${BLS_PREFIX}E112100`); expect(yolk.kj).toBe(1427);
    expect(yolk.per100).toEqual({ kcal: { v: 345 }, fett: { v: 31.3 }, gesf: { v: 8.51 }, kh: { v: 0.21 }, zucker: { v: 0.21 }, ballast: { v: 0 }, eiweiss: { v: 15.6 }, salz: { v: 0.13 } });
    expect(l.every((x) => x.per100.kcal !== undefined)).toBe(true);
    expect(l.filter((x) => x.cat === 'trinken').every((x) => /^[NP]/.test(x.code) && x.base === 'ml')).toBe(true);
    expect(yolk.extra?.find((e) => e.name === 'Vitamin B6')?.unit).toBe('mg'); // µg → mg umgerechnet
    expect(l.every((x) => (x.extra ?? []).every((e) => e.id && Number.isFinite(e.val.v)))).toBe(true);
  });
  it('Zutat aus dem BLS rechnet in Gericht und Rechner mit; usesBlsIn erkennt Verweise', async () => {
    setBls(parseBls(data));
    expect(blsById(`${BLS_PREFIX}E112100`)?.name).toBe('Hühnerei Eigelb, roh');
    const s = { foods: [] as D.Food[] };
    const parts = D.calcParts(s, [{ name: 'Eigelb', ref: `${BLS_PREFIX}E112100`, amount: 18, unit: 'g' }]);
    expect(parts[0]).toMatchObject({ grams: 18, kj: 1427 });
    const t = nutriTable(parts, { portions: 1 });
    expect(t.total.kcal).toBeCloseTo(62.1, 10); expect(t.total.kj).toBeCloseTo(256.86, 10);
    expect(D.sourceOf(`${BLS_PREFIX}E112100`)).toBe('BLS 4.0: Hühnerei Eigelb, roh');
    expect(D.usesBlsIn({ foods: [], profiles: [{ tiles: [], entries: [{ ref: `${BLS_PREFIX}E112100` }] }] } as unknown as D.State)).toBe(true);
    expect(D.usesBlsIn({ foods: [], profiles: [] } as unknown as D.State)).toBe(false);
    await expect(loadBls()).resolves.toBeUndefined();
  });
});

import * as M from './model/meds';
import * as H from './model/habits';
describe('A419 ES-zen: Arten Magen und Darm, Herz und Kreislauf (Enrico 15:58)', () => {
  const lab = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); const [r, g, b] = c as [number, number, number]; const t = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); const X = t((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = t(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = t((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const dE = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));
  it('neue Arten überall bekannt, eigene Farbe, nicht rot, nicht dämpfend, mit Hinweis', () => {
    for (const g of ['magen', 'herz'] as const) {
      expect(M.MED_GROUPS.some((x) => x.id === g)).toBe(true); expect(M.MOVE_GROUPS).toContain(g);
      expect(H.GROUPS.find((x) => x.id === g)).toMatchObject({ med: true }); expect(H.GROUPS.find((x) => x.id === g)?.hint).toBeTruthy();
      expect(M.RED_GROUPS).not.toContain(g); expect(M.NOT_MIXED).not.toContain(g);
      for (const o of M.MED_GROUPS) if (o.id !== g) expect(dE(M.GROUP_COLORS[g], M.GROUP_COLORS[o.id])).toBeGreaterThan(28);
    }
    expect(H.GROUPS.find((x) => x.id === 'magen')?.hint).toContain('Pantoprazol');
  });
});
