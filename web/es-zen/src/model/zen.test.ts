import { describe, expect, it } from 'vitest';
import * as D from './data';
import { parseLabel } from './label';
import { POOL, STARTERS, searchPool, suggestAdds } from './pool';
import { readES, sameName } from './esources';
import values from './poolValues.json';
import { UNITS, nearest, parseVal, qty, showVal } from './units';

const item = (name: string) => POOL.find((p) => p.name === name)!;
const entry = (over: Partial<D.Entry> = {}): D.Entry => ({ id: 'e1', day: '2026-12-16', cat: 'essen', name: 'Brot', unit: 'sch', amount: 1, time: '08:00', created: 1, ...over });
const setup = () => { const s = D.addProfile(D.EMPTY, 'Probe Person', { kenn: { color: 2 }, accent: '#64a970' }, [D.tileFromPool(item('Brot')), D.tileFromPool(item('Müsli')), D.tileFromPool(item('Wasser'))]); return { s, pid: s.active! }; };
const prof = (s: D.State) => D.activeProfile(s)!;

describe('A353 ES-zen: Pool', () => {
  it('rund 300 Lebensmittel, eindeutige Kennungen, bekannte Einheiten', () => {
    expect(POOL.filter((p) => p.base).length).toBeGreaterThanOrEqual(300);
    expect(new Set(POOL.map((p) => p.id)).size).toBe(POOL.length);
    for (const p of POOL) for (const u of p.units) { expect(UNITS[u], `${p.name}: ${u}`).toBeTruthy(); if (p.per[u] !== undefined) expect(p.per[u]).toBeGreaterThan(0); }
    for (const n of Object.keys(values)) expect(POOL.some((p) => p.name === n), n).toBe(true);
  });
  it('Auswahl fürs erste Öffnen ohne Banane, Kartoffeln, Reis, Nudeln – im Pool stehen sie', () => {
    expect(STARTERS.every(Boolean)).toBe(true);
    for (const n of ['Banane', 'Kartoffeln, gekocht', 'Reis, gekocht', 'Nudeln, gekocht']) { expect(item(n)).toBeTruthy(); expect(STARTERS.some((x) => x.name === n)).toBe(false); }
  });
  it('Suche: Umlaute egal, mehrere Wörter, Wortanfang zuerst', () => {
    expect(searchPool(POOL, 'mues')[0]!.name).toMatch(/^Müsli/);
    expect(searchPool(POOL, 'kaffee hafer').map((x) => x.name)).toEqual(['Kaffee mit Hafermilch']);
    expect(searchPool(POOL, 'xyz')).toEqual([]);
  });
});

describe('A353 ES-zen: Mengen', () => {
  it('Einzahl, Mehrzahl, Komma, Stärke, offen', () => {
    expect(qty(1, 'sch')).toBe('1 Scheibe'); expect(qty(1.5, 'sch')).toBe('1,5 Scheiben'); expect(qty(2, 'stufe')).toBe('deutlich'); expect(qty(null, 'hv')).toBe('Menge offen');
    expect(qty(2000, 'steps')).toBe('2.000 Schritte');
  });
  it('Werte wie auf der Packung: „<0,5“, drei Nachkommastellen, ganze Zahlen', () => {
    expect(parseVal('<0,5 g')).toEqual({ v: 0.5, lt: true }); expect(parseVal('0,191')).toEqual({ v: 0.191 }); expect(parseVal('40 g')).toEqual({ v: 40 });
    expect(parseVal('')).toBeNull(); expect(parseVal('viel')).toBeNull(); expect(showVal({ v: 0.5, lt: true })).toBe('<0,5');
  });
  it('nächste Raste', () => { expect(UNITS.ml!.values[nearest(UNITS.ml!.values, 331)]).toBe(330); });
});

describe('A353 ES-zen: Tage und Einträge', () => {
  it('Tage über Monat und Zeitumstellung', () => {
    expect(D.addDays('2026-12-31', 1)).toBe('2027-01-01'); expect(D.addDays('2027-03-28', 1)).toBe('2027-03-29'); expect(D.addDays('2026-10-25', -1)).toBe('2026-10-24');
    expect(D.dayName('2026-12-15', '2026-12-16')).toBe('Gestern');
  });
  it('Schlaf über Mitternacht', () => { expect(D.sleepMinutes({ to: '23:30', up: '07:15' })).toBe(465); expect(D.hours(465)).toBe('7 Std. 45 Min.'); expect(D.sleepMinutes({ to: '01:00', up: '08:00' })).toBe(420); });
  it('nach Uhrzeit sortiert, ohne Uhrzeit zuletzt; letzte Menge wird vorgeschlagen', () => {
    const { s, pid } = setup();
    let t = D.putEntry(s, pid, entry({ id: 'a', time: '' })); t = D.putEntry(t, pid, entry({ id: 'b', time: '12:00', amount: 2, created: 5 })); t = D.putEntry(t, pid, entry({ id: 'c', time: '07:00', created: 3 }));
    expect(D.entriesOf(prof(t), '2026-12-16').map((e) => e.id)).toEqual(['c', 'b', 'a']);
    expect(D.lastOf(prof(t), { name: 'Brot', cat: 'essen' })!.amount).toBe(2);
  });
  it('Löschen und Rückgängig', () => {
    const { s, pid } = setup();
    const gone = D.dropEntry(D.putEntry(s, pid, entry()), pid, 'e1');
    expect(prof(gone).entries).toEqual([]); expect(prof(D.undoDrop(gone)).entries).toHaveLength(1); expect(D.undoDrop(gone).trash).toBeUndefined();
  });
  it('Kacheln: nicht doppelt, Reihenfolge je Bereich', () => {
    const { s, pid } = setup();
    expect(prof(D.addTile(s, pid, D.tileFromPool(item('Brot')))).tiles).toHaveLength(3);
    const moved = D.moveTile(s, pid, prof(s).tiles[0]!.id, 1);
    expect(prof(moved).tiles.map((t) => t.name)).toEqual(['Müsli', 'Brot', 'Wasser']);
    expect(prof(D.moveTile(moved, pid, prof(moved).tiles[1]!.id, 1)).tiles.map((t) => t.name)).toEqual(['Müsli', 'Brot', 'Wasser']);
  });
  it('Gewicht: ein Wert je Tag, Verlauf bleibt', () => {
    let b = D.setWeight({ weights: [] }, '2026-12-16', 80); b = D.setWeight(b, '2026-12-10', 81); b = D.setWeight(b, '2026-12-16', 80.5);
    expect(b.weights).toEqual([{ day: '2026-12-10', kg: 81 }, { day: '2026-12-16', kg: 80.5 }]); expect(D.setWeight(b, '2026-12-10', null).weights).toHaveLength(1);
  });
});

describe('A353 ES-zen: eigene Produkte', () => {
  const food: D.Food = { id: 'f1', name: 'Pils alkoholfrei', cat: 'trinken', base: 'ml', per100: { kcal: { v: 21 }, kh: { v: 4.6 }, fett: { v: 0.5, lt: true } }, portion: { unit: 'do', amount: 500 }, created: 1 };
  it('rechnet mit der Portion; „unter“ zählt als 0, Fehlendes bleibt leer', () => {
    const i = D.foodInfo({ foods: [food] }, 'f1')!;
    expect(D.nutrientsOf(i.per100, i.gram('do')! * 1)).toEqual({ kcal: 105, kh: 23, fett: 0 }); expect(i.gram('st')).toBeNull(); expect(D.nutrientsOf(i.per100, null)).toEqual({});
  });
  it('„Dazu“: Text, Anteil und eigene Menge, Rechnung; fehlende Werte bleiben weg', () => {
    const milk: D.Food = { id: 'm', name: 'Hafermilch', cat: 'trinken', base: 'ml', per100: { kcal: { v: 44 } }, created: 1 }; const dip: D.Food = { id: 'd', name: 'Dip', cat: 'essen', base: 'g', per100: { kcal: { v: 100 } }, portion: { unit: 'lo', amount: 25 }, created: 1 };
    const cof: D.Food = { ...milk, id: 'c', name: 'Kaffee', per100: { kcal: { v: 2 }, fett: { v: 0 } } }; const st = { foods: [milk, dip, cof] };
    expect(D.addsText([{ name: 'Hafermilch', part: 33 }])).toBe('mit einem Drittel Hafermilch'); expect(D.addsText([{ name: 'Dip', amount: 2, unit: 'lo' }, { name: 'Wasser', part: 50 }])).toBe('mit Dip (2 Löffel) und der Hälfte Wasser');
    expect(D.sumNutrients(D.partsOf(st, 'c', 200, [{ name: 'Hafermilch', ref: 'm', part: 25 }]))).toEqual({ kcal: 25 });
    expect(D.sumNutrients(D.partsOf(st, 'd', 100, [{ name: 'Dip', ref: 'd', amount: 2, unit: 'lo' }]))).toEqual({ kcal: 150 });
    expect(D.sumNutrients(D.partsOf(st, 'c', 200, [{ name: 'fremd', part: 25 }]))).toEqual({});
  });
  it('Vorschläge für „Dazu“ gibt es alle im Pool', () => {
    for (const p of POOL.filter((x) => x.base)) { const s = suggestAdds(p.id, p.cat); expect(s.length, p.name).toBeGreaterThan(1); expect(s.every(Boolean)).toBe(true); }
    expect(suggestAdds(item('Kartoffelchips').id, 'essen').map((x) => x.name)).toContain('Guacamole');
  });
  it('Umbenennen zieht die Kacheln aller Profile mit', () => {
    const { s, pid } = setup();
    const t = D.putFood(D.addTile(D.putFood(s, food), pid, D.tileFromFood(food)), { ...food, name: 'Pils 0,0' });
    expect(prof(t).tiles.at(-1)).toMatchObject({ name: 'Pils 0,0', units: ['do', 'ml'] });
  });
});

describe('A353 ES-zen: Profil aus E-Sources', () => {
  it('übernimmt Name, Avatar, Akzentfarbe und Hell/Dunkel; ohne Profil nichts', () => {
    expect(readES(JSON.stringify({ profile: { name: 'Enrico Schulz', color: 3, hex: '#123456' }, look: { theme: 'light', accent: '#64A970' }, notes: ['privat'] }))).toEqual({ name: 'Enrico Schulz', kenn: { color: 3, hex: '#123456' }, accent: '#64a970', look: 'light' });
    expect(readES(JSON.stringify({ profile: { name: 'A' }, look: { theme: 'win2000', accent: '#0a246a' } }))!.look).toBe('dark');
    expect(readES(null)).toBeNull(); expect(readES('{}')).toBeNull(); expect(readES('kaputt')).toBeNull();
    expect(sameName('Enrico', 'enrico Schulz')).toBe(true); expect(sameName('', '')).toBe(false); expect(sameName('Anna', 'Enrico')).toBe(false);
  });
});

describe('A353 ES-zen: Datei', () => {
  it('speichern und auf einem leeren Gerät laden', () => {
    const { s, pid } = setup();
    const t = D.putEntry(s, pid, entry({ note: 'x'.repeat(200_000) }));
    const f = D.readFile(JSON.stringify(D.fileOf(t, prof(t))))!;
    const other = D.loadFile(D.EMPTY, f, 'add');
    expect(prof(other)).toEqual(prof(t)); // auch sehr lange Texte ungekürzt
    expect(D.fileName(prof(t), new Date(2026, 11, 16))).toBe('ES-zen_Probe-Person_2026-12-16.json');
  });
  it('ergänzen: neuerer Stand gilt, nichts geht verloren; ersetzen: Stand der Datei', () => {
    const { s, pid } = setup();
    const a = D.editProfile(D.putEntry(s, pid, entry({ amount: 1 })), pid, (p) => ({ ...p, notes: { '2026-12-16': 'Vormittag' } }));
    const pb = { ...prof(s), entries: [entry({ amount: 3, changed: Date.now() + 1000 }), entry({ id: 'e2' })], notes: { '2026-12-16': 'Abend' } };
    const f: D.ZenFile = { app: 'es-zen', v: 1, saved: '', profile: pb, foods: [] };
    const added = prof(D.loadFile(a, f, 'add'));
    expect(added.entries.map((e) => [e.id, e.amount])).toEqual([['e1', 3], ['e2', 1]]); expect(added.notes['2026-12-16']).toBe('Vormittag\n\nAbend');
    expect(prof(D.loadFile(a, f, 'replace')).notes['2026-12-16']).toBe('Abend');
  });
  it('Alltagsaktivität: fünf eindeutige Stufen mit Beispiel; alte Angaben „wenig/mittel/viel“ werden nicht geraten', () => {
    expect(D.ACTIVITY.map((a) => a.pal)).toEqual([1.2, 1.4, 1.6, 1.8, 2]); expect(D.ACTIVITY.every((a) => a.hint.startsWith('z. B. '))).toBe(true);
    const p = (activity: string) => D.cleanProfile({ id: 'p', name: 'P', base: { activity } })!.base.activity;
    expect(p('wenig')).toBeUndefined(); expect(p('sitzend')).toBe('sitzend');
  });
  it('fremde oder kaputte Dateien werden abgelehnt, kaputte Einträge fallen weg', () => {
    expect(D.readFile('{"app":"anderes"}')).toBeNull(); expect(D.readFile('kaputt')).toBeNull();
    const p = D.cleanProfile({ id: 'p', name: 'P', color: 'nein', entries: [entry(), { id: 'x' }, entry({ id: 's', sleep: { to: 'spät', up: '07:00' } })], notes: { heute: 'x' } })!;
    expect(p.entries.map((e) => e.id)).toEqual(['e1']); expect(p.accent).toBe('#e4522c'); expect(p.plain).toBe(true); expect(p.notes).toEqual({});
    expect(D.cleanState(null)).toEqual(D.EMPTY);
  });
});

describe('A353 ES-zen: Foto der Nährwerttabelle (Texte der vier Testfotos)', () => {
  const v = (l: ReturnType<typeof parseLabel>) => Object.fromEntries(Object.entries(l.values).map(([k, x]) => [k, x.lt ? `<${x.v}` : x.v]));
  it('Knuspermüsli: „g“ als „9“ gelesen', () => {
    const l = parseLabel(['Je 100g PAS s\n; Brennwert 1799 k)/ 429 kcal «7 DS\nFett 14,99 AN =\n- davon gesättigte Fettsäuren 5,4 ic >\nKohlenhydrate 54,89 Se /\nWi - davon Zucker 10,7g |\n% Ballaststoffe 14,29\n/ LAS Eiweiß 11,9g\nÖ © Salz 0,439']);
    expect(v(l)).toEqual({ kcal: 429, fett: 14.9, gesf: 5.4, kh: 54.8, zucker: 10.7, ballast: 14.2, eiweiss: 11.9, salz: 0.43 }); expect(l.fits).toBe(true); expect(l.base).toBe('g');
  });
  it('Nussbeisser: ganze Zahlen ohne Komma', () => {
    const l = parseLabel(['Je 100g 100 «KS\n= CE % Brennwert 2457 k/590 kcal |\n\\ Fett „4001\n* ME? -davon gesättigte Fettsäuren 169 |\nMEZ 459 |\n5.2 Kohlenhydrate\nA -davon Zucker 409\nX Ballaststoffe 4,09 8', 'Kohlenhydrate\n459\n- davon Zucker\n409\nEiweiß\n109g\nSalz\n0,159']);
    expect(v(l)).toEqual({ kcal: 590, fett: 40, gesf: 16, kh: 45, zucker: 40, ballast: 4, eiweiss: 10, salz: 0.15 });
  });
  it('Pils: je 100 ml, „<“, fehlende Kommas, Packung 0,5 l', () => {
    const l = parseLabel(['Nährwerte pro 100 ml |\n| Energie 88/21 kal\n» Fett <0,59 | v\n= davon gesättigte Ä\nv Fettsäuren <019 \\\nKohlenhydrate 469\n| Ballaststoffe <059 \\\nEiweiß <0,59\nSa <0,019 t\n0,5 l', 'davon Zucker\n179']);
    expect(v(l)).toEqual({ kcal: 21, fett: '<0.5', gesf: '<0.1', kh: 4.6, zucker: 1.7, ballast: '<0.5', eiweiss: '<0.5', salz: '<0.01' }); expect(l.base).toBe('ml'); expect(l.portion).toBe(500);
  });
  it('Maxi King: nur die 100-g-Spalte; Fehlendes bleibt leer und wird zum Prüfen markiert', () => {
    const l = parseLabel(['\\ Fett 3x35G €\nNährwerte (KJ/kca) 2165/521 756/182 8\nFe (g) 37,5 13,1 }\ndavon gesättigte Fettsäuren (g) 19,0 6,7 40\nKohlenhydrate () 382 )3,4 00']);
    expect(v(l)).toEqual({ kcal: 521, fett: 37.5, gesf: 19, kh: 38.2 }); expect(l.portion).toBe(35); expect(l.check).toContain('eiweiss');
  });
  it('kein Text: nichts erfunden', () => { const l = parseLabel(['', 'Hallo Welt']); expect(l.values).toEqual({}); expect(l.fits).toBe(false); });
});
