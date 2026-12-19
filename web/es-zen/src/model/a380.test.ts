/** A380 Teil A (Doc A379 SC1–SC6): Art am Strichcode, Strichcode übergeordnet, Bereich immer von Hand wählbar */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as H from './habits';
import { parseOff } from './openFood';
import { artOf, artOfFood, moveFood } from './scanArt';
import app from '../App.tsx?raw';
import scanAll from '../ui/ScanAll.tsx?raw';

const off = (product: Record<string, unknown>) => parseOff({ status: 1, product: { product_name: 'X', ...product } })!;

describe('A380 Art aus Open Food Facts (SC1, SC3)', () => {
  it('Kategorien kommen mit, nur gültige Kennungen', () => {
    expect(off({ categories_tags: ['en:beverages', 'en:beers', 'kaputt', 5] }).cats).toEqual(['en:beverages', 'en:beers']);
    expect(off({}).cats).toBeUndefined();
  });
  it('über 0,5 % vol → Genussmittel, bis 0,5 % → Trinken (Enrico 14:18)', () => {
    expect(artOf({ cats: ['en:beverages', 'en:beers'], vol: 5, base: 'ml' }).art).toBe('genuss');
    expect(artOf({ cats: ['en:beverages', 'en:beers', 'en:alcohol-free-beers'], vol: 0.4, base: 'ml' }).art).toBe('trinken');
    expect(artOf({ cats: ['en:beverages'], vol: 0.5, base: 'ml' }).art).toBe('trinken');
    expect(artOf({ cats: ['en:alcoholic-beverages', 'en:wines'], base: 'ml' }).art).toBe('genuss');
  });
  it('Getränk, Kaffee, Energy-Drink → Trinken; sonstige Kategorie → Essen', () => {
    expect(artOf({ cats: ['en:beverages', 'en:energy-drinks'], base: 'ml' }).art).toBe('trinken');
    expect(artOf({ cats: ['en:coffees'], base: 'g' }).art).toBe('trinken');
    expect(artOf({ cats: ['en:snacks', 'en:chocolates'], base: 'g' }).art).toBe('essen');
  });
  it('A2: ohne Kategorie aus Alkohol und ml, sonst nichts vorgewählt', () => {
    expect(artOf({ vol: 12, base: 'ml' }).art).toBe('genuss');
    expect(artOf({ base: 'ml' }).art).toBe('trinken');
    expect(artOf({ base: 'g' })).toEqual({ art: null, why: '' });
  });
  it('Nahrungsergänzung wird erkannt, aber kein Bereich vorgewählt', () => {
    const g = artOf({ cats: ['en:dietary-supplements'], base: 'g' });
    expect(g.art).toBeNull(); expect(g.supp).toBe(true);
  });
});

describe('A380 Bereich von Hand (SC4, SC6)', () => {
  const setup = () => {
    let s = D.addProfile(D.EMPTY, 'Test', { kenn: { color: 2 }, accent: '#64a970' }); const pid = s.active!;
    s = D.putFood(s, { id: 'f1', name: 'Kakao', cat: 'essen', base: 'g', created: 1, code: '4337256949842' });
    s = D.addTile(s, pid, D.tileFromFood(s.foods[0]!));
    return { s, pid };
  };
  it('Art eines eigenen Produkts: Trinken über 0,5 % vol ist Genussmittel, „< 0,5“ nicht', () => {
    expect(artOfFood({ cat: 'trinken', vol: { v: 5 } })).toBe('genuss');
    expect(artOfFood({ cat: 'trinken', vol: { v: 0.5, lt: true } })).toBe('trinken');
    expect(artOfFood({ cat: 'essen', vol: { v: 15 } })).toBe('essen');
  });
  it('verschieben: Produkt und Kachel wandern, Einträge bleiben', () => {
    const { s, pid } = setup();
    const t = moveFood(s, 'f1', 'trinken');
    expect(t.foods[0]!.cat).toBe('trinken');
    expect(t.profiles.find((p) => p.id === pid)!.tiles[0]!.cat).toBe('trinken');
    expect(moveFood(t, 'f1', 'trinken')).toBe(t);
  });
});

describe('A380 Gewohnheits-Kachel mit Strichcode (SC5)', () => {
  const withConsent = () => { const s = D.addProfile(D.EMPTY, 'Test', { kenn: { color: 2 }, accent: '#64a970' }); return H.agree(D.activeProfile(s)!); };
  it('nur mit Einwilligung, Code bleibt beim Prüfen erhalten', () => {
    const p0 = D.activeProfile(D.addProfile(D.EMPTY, 'T', { kenn: { color: 2 }, accent: '#64a970' }))!;
    const tile: H.HabitTile = { id: 'z', group: 'nik', name: 'Zigaretten X', code: '4006381333931' };
    expect(H.addHabitTile(p0, tile)).toBe(p0);
    const p = H.addHabitTile(withConsent(), tile);
    expect(H.habitByCode(p, '4006381333931')?.name).toBe('Zigaretten X');
    expect(H.cleanSet(JSON.parse(JSON.stringify(p.habitSet)))!.tiles!.find((t) => t.id === 'z')!.code).toBe('4006381333931');
    expect(H.cleanSet({ ...p.habitSet, tiles: [{ ...tile, code: '1234' }] })!.tiles![0]!.code).toBeUndefined();
  });
  it('Code wandert zu einem Produkt: Kachel bleibt ohne Code', () => {
    const p = H.dropHabitCode(H.addHabitTile(withConsent(), { id: 'z', group: 'vape', name: 'Vape Y', code: '4006381333931' }), '4006381333931');
    expect(H.habitByCode(p, '4006381333931')).toBeUndefined();
    expect(H.tilesOf(p).some((t) => t.id === 'z')).toBe(true);
  });
});

describe('A380 Oberfläche', () => {
  it('Knopf „Strichcode“ bei den Kacheln (A395, Enrico 16:39; vorher SC2 oben), auch als Gast', () => {
    expect(app).toMatch(/\(cat === 'essen' \|\| cat === 'trinken'\) && <button type="button" className="tile tile--code"[^>]*onClick=\{\(\) => setOpen\(\{ kind: 'code' \}\)\}/);
    expect(app).not.toContain('<ScanBar');
    expect(app).not.toContain("kind: 'tiles', scan: true");
  });
  it('drei Knöpfe, nicht erkannt → nichts vorgewählt (SC6)', () => {
    expect(scanAll).toContain('useState<Art | null>(guess.art)');
    expect(scanAll).toMatch(/off \? artOf\(off\) : \{ art: null/);
  });
});

// ---------------------------------------------------------------- Teil B (MD1–MD7)
import * as L from './medLabel';
import * as M from './meds';
import { mixUses } from './habitRate';
import meds from '../ui/Meds.tsx?raw';

describe('A380 PZN (B2)', () => {
  it('Prüfziffer, alte PZN-7, mit „PZN“ davor', () => {
    expect(L.cleanPzn('03752864')).toBe('03752864');
    expect(L.cleanPzn('PZN-03752864')).toBe('03752864');
    expect(L.cleanPzn('3752864')).toBe('03752864');
    expect(L.cleanPzn('03752865')).toBeNull();
    expect(L.cleanPzn('123')).toBeNull();
  });
  it('aus DataMatrix (PPN), Code 39 und NTIN', () => {
    expect(L.pznFromCode('[)>\u001e06\u001d9N110375286441\u001d1T12345')).toBe('03752864');
    expect(L.pznFromCode('-03752864')).toBe('03752864');
    expect(L.pznOfEan('4150037528643')).toBe('03752864');
    expect(L.pznOfEan('4006381333931')).toBeNull();
  });
});

describe('A380 Packung und Beipackzettel lesen (B1)', () => {
  const leaflet = ['Gebrauchsinformation: Information für Anwender', 'Ibuflam 400 mg Filmtabletten', 'Wirkstoff: Ibuprofen', 'Was in dieser Packungsbeilage steht',
    '1. Was ist Ibuflam und wofür wird es angewendet?', 'Ibuflam ist ein entzündungshemmendes und schmerzstillendes Arzneimittel.', 'Es wird angewendet bei leichten bis mäßig starken Schmerzen.',
    '2. Was sollten Sie vor der Einnahme beachten?', 'Pharmazeutischer Unternehmer', 'Muster Pharma GmbH', 'PZN 03752864'].join('\n');
  it('nimmt Name, Stärke, Form, Wirkstoff, Hersteller, PZN und Abschnitt 1 wörtlich', () => {
    const r = L.readMedLabel(leaflet);
    expect(r).toMatchObject({ name: 'Ibuflam', strength: '400 mg', form: 'Filmtabletten', wirk: 'Ibuprofen', herst: 'Muster Pharma GmbH', pzn: '03752864' });
    expect(r.fuer).toEqual({ src: 'beipack', text: 'Ibuflam ist ein entzündungshemmendes und schmerzstillendes Arzneimittel. Es wird angewendet bei leichten bis mäßig starken Schmerzen.' });
  });
  it('Homöopathie ohne Indikation: genau dieser Satz, Art „Homöopathisch“', () => {
    const r = L.readMedLabel('Arnica D12 Globuli\nRegistriertes homöopathisches Arzneimittel, daher ohne Angabe einer therapeutischen Indikation.');
    expect(r.kind).toBe('homoe'); expect(r.fuer?.text).toMatch(/^Registriertes homöopathisches Arzneimittel, daher ohne Angabe/);
  });
  it('lieber leer als falsch: Unlesbares bleibt leer', () => {
    expect(L.readMedLabel('xx 12 ab\n§§ !!')).toEqual({});
  });
});

describe('A380 Medikamente: neue Arten und Felder (MD2–MD6)', () => {
  const base = (): D.Profile => M.agreeMeds(D.activeProfile(D.addProfile(D.EMPTY, 'T', { kenn: { color: 2 }, accent: '#64a970' }))!);
  const med = (x: Partial<M.Med> = {}): M.Med => ({ id: 'm1', name: 'Vitamin D', dose: '1 Kapsel', times: ['08:00'], from: '2026-12-01', created: 5, group: 'erg', ...x });
  it('Nahrungsergänzung und Homöopathisch sind Arten, zählen nicht für die Warnung beim Mischen', () => {
    expect(M.MED_GROUPS.map((g) => g.id)).toEqual(expect.arrayContaining(['erg', 'homoe']));
    let p = M.putMed(base(), med());
    p = M.takeMed(p, { id: 't1', med: 'm1', day: '2026-12-18', time: '08:00', slot: '08:00', created: 6 });
    expect(mixUses({ foods: [] } as unknown as D.State, p)).toEqual([]);
  });
  it('Wofür mit Quelle, PZN und Code bleiben beim Prüfen; Unsinn fällt weg', () => {
    const p = M.putMed(base(), med({ fuer: { text: 'laut Packung: zur Nahrungsergänzung', src: 'packung' }, pzn: '03752864', wirk: 'Colecalciferol', code: '4006381333931' }));
    const c = M.cleanMeds(JSON.parse(JSON.stringify(p.meds)))!;
    expect(c.list![0]).toMatchObject({ fuer: { src: 'packung' }, pzn: '03752864', wirk: 'Colecalciferol', code: '4006381333931' });
    const bad = M.cleanMeds({ ...p.meds, list: [{ ...p.meds!.list![0], fuer: { text: 'x', src: 'erfunden' }, pzn: 'abc' }] })!;
    expect(bad.list![0]!.fuer).toBeUndefined(); expect(bad.list![0]!.pzn).toBeUndefined();
  });
  it('neue Einwilligung (Wofür ist neu), Einträge bleiben erhalten', () => {
    expect(M.MED_CONSENT).toBeGreaterThanOrEqual(2); // A381: 3 („Meine Erfahrung“)
    const old = { ok: { at: 1, v: 1 }, list: [med()] };
    expect(M.medsOk({ meds: old })).toBe(false);
    expect(M.cleanMeds(old)!.list).toHaveLength(1);
  });
  it('Schutzregel: ES-zen erklärt nichts, Satz „Praxis oder Apotheke“ steht am Feld', () => {
    expect(L.ASK_THERE).toMatch(/Praxis oder Apotheke/);
    expect(meds).toContain('{ASK_THERE}');
  });
});
