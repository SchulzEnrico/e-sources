import { describe, expect, it } from 'vitest';
import * as D from './data';
import { mergeSides, marksOf, toCells } from './merge';
import * as V from './vitals';

const P = (x: Partial<D.Profile> = {}): D.Profile => D.cleanProfile({ id: 'p', name: 'Probe', created: 1, kenn: { color: 2 }, base: { weights: [] }, tiles: [], entries: [], books: [], pages: [], notes: {}, ...x })!;
const val = (id: string, x: Partial<V.Vital> = {}): V.Vital => ({ id, day: '2026-12-17', time: '08:00', kind: 'puls', v: 64, when: 'in Ruhe', created: Number(id.replace(/\D/g, '')) || 1, ...x });
const e = (id: string, cat: D.Entry['cat'], name: string, time: string, unit = 'st', amount = 1): D.Entry => ({ id, day: '2026-12-17', cat, name, time, unit, amount, created: 1 });

describe('Einordnung (K6)', () => {
  const r = (x: Partial<V.Vital>, p = P()) => V.rate(p, val('1', x), 2026)?.level ?? null;
  it('folgt den Grenzen der Quellen', () => {
    expect([59, 60, 80, 81, 100, 101, 39].map((v) => r({ v }))).toEqual(['off', 'ok', 'ok', 'off', 'off', 'far', 'far']);
    expect([95, 94, 90, 89].map((v) => r({ kind: 'spo2', v }))).toEqual(['ok', 'off', 'off', 'far']);
    expect([[139, 89], [140, 80], [120, 90], [180, 80], [130, 110]].map(([v, v2]) => r({ kind: 'rr', v, v2 }))).toEqual(['ok', 'off', 'off', 'far', 'far']);
    expect([37.4, 37.5, 38, 41, 34.9].map((v) => r({ kind: 'temp', v, when: undefined }))).toEqual(['ok', 'off', 'off', 'far', 'far']);
    expect([12, 20, 21, 25, 11].map((v) => r({ kind: 'atem', v }))).toEqual(['ok', 'ok', 'off', 'far', 'off']);
    expect([99, 100, 126, 69].map((v) => r({ kind: 'zucker', v, when: 'nüchtern' }))).toEqual(['ok', 'off', 'off', 'far']);
  });
  it('nur in Ruhe, nur Erwachsene, abschaltbar', () => {
    expect(r({ v: 160, when: 'bei Bewegung' })).toBeNull();
    expect(r({ v: 120 }, P({ base: { weights: [], birthYear: 2012 } }))).toBeNull();
    expect(r({ v: 120 }, P({ body: { plain: true } }))).toBeNull();
  });
  it('eigene Grenzen gehen vor, mit eigenem Satz (K7)', () => {
    const p = P({ body: { limits: { puls: { hi: 110, say: 'Praxis anrufen' } } } });
    expect(V.rate(p, val('1', { v: 105 }))!.level).toBe('ok');
    expect(V.rate(p, val('1', { v: 111 }))).toMatchObject({ level: 'off', own: true, text: 'Über deiner eigenen Grenze. Praxis anrufen' });
  });
});
describe('davor und danach (K1–K3)', () => {
  const p = P({ entries: [e('a', 'essen', 'Brot', '08:00'), e('b', 'essen', 'Obst', '05:00'), e('t', 'trinken', 'Wasser', '09:00', 'ml', 600), e('s', 'essen', 'Suppe', '11:45'), e('m', 'bewegung', 'Spazieren', '10:00', 'min', 45)] });
  const ml = (x: D.Entry) => (x.cat === 'trinken' ? x.amount : null);
  it('nennt Mahlzeiten im Zeitraum und die Trinkmenge', () => {
    expect(V.aroundText(V.around(p, p.entries[4]!, ml)!)).toEqual(['Davor gegessen: Brot (2 Std. vorher)', 'Bis dahin getrunken: 600 ml', 'Danach gegessen: Suppe (nach 1 Std.)']);
    expect(V.around({ ...p, body: { before: 60, after: 30 } }, p.entries[4]!, () => null)).toBeNull();
  });
  it('fragt nur, wenn keine Mahlzeit dasteht, und nur einmal am Tag', () => {
    const q = P({ entries: [e('m', 'bewegung', 'Spazieren', '10:00', 'min', 45)] });
    expect(V.unfed(q, '2026-12-17', () => false)).toBe(45);
    expect(V.unfed(p, '2026-12-17', () => false)).toBe(0);
    expect(V.unfed({ ...q, body: { asked: '2026-12-17' } }, '2026-12-17', () => false)).toBe(0);
    expect(V.unfed({ ...q, body: { quiet: true } }, '2026-12-17', () => false)).toBe(0);
  });
});
describe('Speichern und Abgleich', () => {
  it('Unmögliches fällt beim Laden weg', () => {
    expect(V.cleanVitals([val('1'), val('2', { v: 900 }), val('3', { kind: 'rr', v: 120 }), { id: 4 }])!.map((x) => x.id)).toEqual(['1']);
    expect(V.cleanBody({ kinds: ['puls', 'quatsch'], before: 99999, mmol: true })).toEqual({ kinds: ['puls'], mmol: true });
  });
  it('zwei Geräte tragen gleichzeitig ein: beide Werte bleiben', () => {
    const was = P({ vitals: [val('1')] }); const marks = marksOf(toCells(was, []));
    const m = mergeSides({ profile: P({ vitals: [val('1'), val('2')] }), foods: [], at: 5 }, { profile: P({ vitals: [val('1'), val('3')] }), foods: [], at: 9 }, marks);
    expect(m.profile.vitals!.map((x) => x.id)).toEqual(['1', '2', '3']);
  });
  it('eine ältere Fassung gibt die Werte unverändert weiter', () => {
    const c = toCells(P({ vitals: [val('1')] }), []);
    expect(c.get('s/vitals')).toHaveLength(1); // allgemeine Zelle, die auch A360 schon mitnimmt
  });
  it('Blutzucker in mmol/l', () => {
    expect(V.vitalText({ kind: 'zucker', v: 90 }, true)).toBe('5 mmol/l');
    expect(V.fromShown('zucker', 5, true)).toBe(90);
    expect(V.fit(V.kindOf('temp'), 37.46)).toBe(37.5);
  });
});
describe('Überblick', () => {
  it('Ruhe und Bewegung bleiben getrennt, einzeln abwählbar (K9)', async () => {
    const { sections, toggleVital } = await import('./stats'); const { tables } = await import('./table');
    const p = P({ vitals: [val('1'), val('2', { day: '2026-12-16', v: 70 }), val('3', { v: 130, when: 'bei Bewegung' }), val('4', { kind: 'spo2', v: 97 })] });
    const days = ['2026-12-16', '2026-12-17']; const all = () => true;
    const s = sections({ foods: [] }, p, days, all).find((x) => x.id === 'koerper')!;
    expect(s.charts.map((c) => [c.name, c.values])).toEqual([['Herzfrequenz in Ruhe', [70, 64]]]);
    expect(s.facts).toEqual(['Herzfrequenz in Ruhe: 64 bis 70 Schläge/min (2 Messungen, im Schnitt 67)', 'Herzfrequenz bei Bewegung: 130 Schläge/min (1 Messung)', 'Blutsauerstoff in Ruhe: 97 % (1 Messung)']);
    const q = toggleVital(p, 'puls');
    expect(sections({ foods: [] }, q, days, all).find((x) => x.id === 'koerper')!.facts).toHaveLength(1);
    expect(tables({ foods: [] }, q, days, (c) => c === 'koerper')[0]!.text).toContain('17.12.2026;08:00;Blutsauerstoff;97;;%;in Ruhe');
  });
});
