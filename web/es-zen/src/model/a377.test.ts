import { describe, expect, it } from 'vitest';
import * as G from './guide';
import * as D from './data';
import * as M from './meds';
import * as S from './stats';
import { tables } from './table';
import { fromEntry, volFor } from './habitRate';
import { parseOff } from './openFood';
import { steady } from './barcode';
import code from '../ui/CodeSheet.tsx?raw';
import live from '../ui/LiveScan.tsx?raw';
import menu from '../ui/ProfileSheets.tsx?raw';
import sheet from '../ui/Sheet.tsx?raw';

interface N { c: string[]; l: string; up: N | null }
const node = (c: string, l = ''): N => ({ c: c.split(' '), l, up: null });
const fits = (e: N, css: string) => css.split(',').some((s) => e.c.includes(s.trim()));
const spot: G.Spot<N> = { closest: (e, css) => { for (let x: N | null = e; x; x = x.up) if (fits(x, css)) return x; return null; }, label: (e) => e.l, inside: () => false };
const at = (e: N, place: string) => G.explain(e, place, spot, (x) => x.up)?.topic.id;

describe('A377 ES-zen: „Als Gast“ oben im Kopf des Menüs', () => {
  it('Kopf des Menüs: „Als Gast“ bzw. „Abmelden“, vor Fragezeichen und Feedback', () => {
    const m = menu.slice(menu.indexOf('export function MenuSheet'));
    const head = m.slice(m.indexOf('<Sheet title="Menü"'), m.indexOf('<h3>Profil</h3>'));
    expect(head).toMatch(/head=\{isGuest\(\)/);
    expect(head).toMatch(/> Abmelden<\/button>/); expect(head).toMatch(/leaveGuest\(\)/);
    expect(head).toMatch(/> Als Gast<\/button>/); expect(head).toMatch(/go\('guest'\)/);
    expect(sheet.indexOf('{props.head}')).toBeLessThan(sheet.indexOf('<GuideButton />'));
  });
  it('der Knopf unter „Abgleich“ ist weg', () => {
    const m = menu.slice(menu.indexOf('export function MenuSheet'), menu.indexOf('export function', menu.indexOf('export function MenuSheet') + 10));
    expect(m).not.toMatch(/Am fremden Gerät: als Gast öffnen|Als Gast abmelden/);
  });
  it('Hilfe kennt beide Beschriftungen', () => {
    expect(at(node('.btn .gs-head', 'Als Gast'), 'Menü')).toBe('gs-open');
    expect(at(node('.btn .gs-head', 'Abmelden'), 'Menü')).toBe('gs-off');
    expect(at(node('.btn', 'Am fremden Gerät: als Gast öffnen'), 'p:start')).toBe('gs-open');
  });
});

const T = '2026-12-18';
const make = (o: Partial<D.Profile> = {}) => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); const s = D.editProfile(s0, s0.active!, (p) => ({ ...p, ...o })); return { s, p: D.activeProfile(s)! }; };
const med = (o: Partial<M.Med> = {}): M.Med => ({ id: 'm1', name: 'Ramipril', strength: '5 mg', dose: '1 Tablette', times: ['08:00', '20:00'], from: '2026-12-01', created: 10, ...o });

describe('A377 ES-zen: Medikamente als Tabelle (CSV)', () => {
  const days = ['2026-12-16', '2026-12-17', T];
  const setUp = () => {
    let { p } = make(); p = M.agreeMeds(p);
    p = M.putPraxis(p, { id: 'px', name: 'Dr. Muster', fach: 'Hausarzt', created: 1 });
    p = M.putMed(p, med({ praxis: 'px', note: 'nach dem Essen' })); p = M.putMed(p, med({ id: 'm3', name: 'Ibuprofen', need: true, times: [], group: 'schmerz' }));
    p = M.takeMed(p, { id: 't1', med: 'm1', day: T, time: '08:05', slot: '08:00', created: 20 });
    p = M.takeMed(p, { id: 't2', med: 'm3', day: '2026-12-17', time: '14:00', dose: '1 Tablette', created: 21 });
    p = M.takeMed(p, { id: 't3', med: 'm1', day: '2026-12-10', time: '08:00', slot: '08:00', created: 22 });
    return p;
  };
  const csv = (p: D.Profile, want: (c: S.CatId) => boolean) => tables({ foods: [] }, p, days, want);
  it('nur angetippt und nur mit Einwilligung', () => {
    const p = setUp();
    expect(csv(p, (c) => S.isOn(p, c)).some((t) => t.name.startsWith('Medikamente'))).toBe(false); // ab Werk aus
    const on = S.toggleCat(p, 'medikation'); expect(csv(on, (c) => S.isOn(on, c)).map((t) => t.name)).toEqual(expect.arrayContaining(['Medikamente.csv', 'Medikamente_Einnahmen.csv']));
    const off = M.wipeMeds(p, false); expect(csv(off, () => true).some((t) => t.name.startsWith('Medikamente'))).toBe(false);
  });
  it('Plan mit Praxis und „abgehakt“, Einnahmen nur im Zeitraum, nie bewertet', () => {
    const t = csv(setUp(), (c) => c === 'medikation');
    const plan = t.find((x) => x.name === 'Medikamente.csv')!.text; const take = t.find((x) => x.name === 'Medikamente_Einnahmen.csv')!.text;
    expect(plan).toContain('Ibuprofen;5 mg;1 Tablette;bei Bedarf;;Schmerzmittel;01.12.2026;;;;aktuell;');
    expect(plan).toContain('Ramipril;5 mg;1 Tablette;08:00, 20:00;täglich;;01.12.2026;;Dr. Muster (Hausarzt);nach dem Essen;aktuell;an 0 von 3 Tagen');
    expect(take).toContain('17.12.2026;14:00;Ibuprofen;5 mg;1 Tablette;bei Bedarf'); expect(take).toContain('18.12.2026;08:05;Ramipril;5 mg;1 Tablette;geplant 08:00');
    expect(take).not.toContain('10.12.2026');
    expect(`${plan}${take}`).not.toMatch(/verpasst|vergessen|nicht genommen|zu wenig/i);
  });
  it('früherer Stand (M11) steht mit „bis“ darunter', () => {
    let p = setUp(); p = M.putMed(p, { ...M.medOf(p, 'm1')!, dose: '2 Tabletten', from: '2026-12-17' });
    const plan = csv(p, (c) => c === 'medikation').find((x) => x.name === 'Medikamente.csv')!.text;
    expect(plan).toMatch(/Ramipril;5 mg;2 Tabletten;.*;17\.12\.2026;;.*;aktuell;/); expect(plan).toMatch(/Ramipril;5 mg;1 Tablette;.*;01\.12\.2026;16\.12\.2026;.*;früherer Stand;/);
  });
});

describe('A377 ES-zen: Strichcode live mit der Kamera', () => {
  it('eine Nummer gilt erst nach zwei gleichen Bildern; ein anderer Code fängt neu an', () => {
    const ok = steady(2);
    expect(ok([])).toBeNull(); expect(ok(['4337256949842'])).toBeNull(); expect(ok([])).toBeNull(); expect(ok(['4337256949842'])).toBe('4337256949842');
    const b = steady(2); expect(b(['40084107'])).toBeNull(); expect(b(['4337256949842'])).toBeNull(); expect(b(['40084107'])).toBeNull(); expect(b(['40084107'])).toBe('40084107');
  });
  it('Kamera geht aus: nach dem Lesen, beim Beenden, beim Schließen und im Hintergrund; nichts wird gespeichert', () => {
    expect(live).toMatch(/getTracks\(\)\.forEach\(\(t\) => t\.stop\(\)\)/); expect(live).toMatch(/visibilitychange/); expect(live).toMatch(/return \(\) => \{ end\(\)/);
    expect(live).not.toMatch(/localStorage|indexedDB|keep\(|fetch\(|toBlob|toDataURL/);
    expect(code).toMatch(/canLive\(\)/); expect(code).toMatch(/Nur dieses Mal/);
  });
  it('Hilfe kennt die Live-Kamera', () => {
    expect(at(node('.shoot', 'Strichcode mit der Kamera lesen Live, ohne Foto'), 'Strichcode')).toBe('code-live');
    expect(at(node('.btn', 'Kamera beenden'), 'Strichcode')).toBe('code-live');
    expect(at(node('.btn', 'Strichcode fotografieren Nah heran'), 'Strichcode')).toBe('code-photo');
  });
});

describe('A377 ES-zen: Alkohol (% vol) am eigenen Produkt (Enrico 18.12. 13:18)', () => {
  const beer: D.Food = { id: 'f1', name: 'Bier alkoholfrei', cat: 'trinken', base: 'ml', portion: { unit: 'flasche', amount: 500 }, vol: { v: 0.5, lt: true }, created: 1 };
  const bonbon: D.Food = { id: 'f2', name: 'Weinbrandbohnen', cat: 'essen', base: 'g', vol: { v: 5 }, created: 1 };
  const plain: D.Food = { id: 'f3', name: 'Bier alkoholfrei', cat: 'trinken', base: 'ml', created: 1 };
  const s = { foods: [beer, bonbon, plain] };
  const entry = (o: Partial<D.Entry>): D.Entry => ({ id: 'e', day: T, time: '18:00', cat: 'trinken', name: 'Bier alkoholfrei', amount: 500, unit: 'ml', created: 1, ...o } as D.Entry);
  it('Angabe geht vor dem Namen; „< 0,5“ zählt mit 0,5', () => {
    expect(volFor(s, 'Bier alkoholfrei', 'f1')).toBe(0.5); expect(volFor(s, 'Bier alkoholfrei', 'f3')).toBe(0); expect(volFor(s, 'Pils')).toBe(5);
    const u = fromEntry(s, entry({ ref: 'f1' })).find((x) => x.group === 'alk')!; expect(u.g).toBeCloseTo(2, 5);
    expect(fromEntry(s, entry({ ref: 'f3' })).some((x) => x.group === 'alk')).toBe(false);
  });
  it('Essen mit Alkohol laut Packung zählt, Essen ohne Angabe nicht', () => {
    const u = fromEntry(s, entry({ ref: 'f2', cat: 'essen', name: 'Weinbrandbohnen', amount: 20, unit: 'g' })).find((x) => x.group === 'alk')!; expect(u.g).toBeCloseTo(0.8, 5);
    expect(fromEntry(s, entry({ ref: undefined, cat: 'essen', name: 'Weincreme', amount: 100, unit: 'g' })).some((x) => x.group === 'alk')).toBe(false);
  });
  it('Datei und Abgleich: nur 0 bis 100, „<“ bleibt', () => {
    const c = D.cleanFoods([beer, { ...bonbon, vol: { v: 140 } }, { ...plain, vol: 'viel' }]);
    expect(c[0]!.vol).toEqual({ v: 0.5, lt: true }); expect(c[1]!.vol).toBeUndefined(); expect(c[2]!.vol).toBeUndefined();
  });
  it('Open Food Facts: alcohol_100g wird übernommen', () => {
    expect(parseOff({ status: 1, product: { product_name: 'Radler', nutriments: { alcohol_100g: 2.5, 'energy-kcal_100g': 40 }, quantity: '500 ml' } })!.vol).toBe(2.5);
    expect(parseOff({ status: 1, product: { product_name: 'Wasser', nutriments: {} } })!.vol).toBeUndefined();
  });
  it('Hilfe kennt das Feld', () => { expect(at(node('label', 'Alkohol (% vol)'), 'Eigenes Getränk')).toBe('ka-vol'); });
});
