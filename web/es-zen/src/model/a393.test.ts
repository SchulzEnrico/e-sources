/** A393 (F-282, Doc A390 E5–E10, Stufe 2): Energieziel in der Oberfläche, Ring „bisher … von … kcal“, Rad Energie · Anzahl, Ausnahmesituation überall */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as A from './aims';
import * as D from './data';
import * as E from './energy';
import { foodNotes } from './foodHints';
import * as G from './guide';
import { POOL } from './pool';
import * as R from './soll';

const T = '2026-12-19';
const food = POOL.find((x) => x.cat === 'essen' && x.name === 'Banane') ?? POOL.find((x) => x.cat === 'essen')!;
const eat = (id: string, amount = 1, o: Partial<D.Entry> = {}): D.Entry => ({ id, day: T, cat: 'essen', name: food.name, ref: food.id, unit: food.units?.[0] ?? 'g', amount, time: '12:00', created: 1, ...o } as D.Entry);
const walk = (min: number): D.Entry => ({ id: `w${min}`, day: T, cat: 'bewegung', name: 'Spazieren', ref: POOL.find((x) => x.name === 'Spazieren')!.id, unit: 'min', amount: min, time: '09:00', created: 1 } as D.Entry);
const base = (kg = 80, more: Partial<D.Base> = {}): D.Base => ({ birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [{ day: '2026-12-01', kg }], ...more } as D.Base);
const make = (entries: D.Entry[], o: Partial<D.Profile> = {}) => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); const s = D.editProfile(s0, s0.active!, (p) => ({ ...p, base: base(), entries, ...o })); return { s, p: D.activeProfile(s)! }; };

describe('A393 Energieziel in der Oberfläche', () => {
  it('an: Energie verlässt ARZT_ONLY, Gewicht bleibt ärztlich', () => {
    expect(E.ENERGY_ON).toBe(true); expect(R.ARZT_ONLY).toEqual(['gewicht']);
  });
  it('Soll je Tag aus Bedarf und Bewegung (E6), Quelle dabei', () => {
    const { p } = make([walk(45)]);
    expect(R.sollOf(p, 'kcal', T)).toMatchObject({ v: 2537, from: 'standard', max: false });
    expect(R.sollOf(p, 'kcal', T)!.source!.url).toMatch(/dge\.de/);
    expect(R.sollOf(p, 'kcal', '2026-12-18')!.v).toBe(2387); // ohne Bewegung an dem Tag
  });
  it('Ring: „bisher … von … kcal“ nur heute, über dem Ziel voll, ruhig, ohne Wort (E8)', () => {
    const { s, p } = make([walk(45), eat('e1')]);
    const r = R.ringOf(s, p, 'kcal', [T], T)!;
    expect(r.text).toMatch(/^bisher [\d.]+ von 2\.537 kcal$/); expect(r.look).toBe('unterwegs'); expect(r.word).toBe('');
    expect(R.ringOf(s, p, 'kcal', [T], '2026-12-20')!.text).toMatch(/^[\d.]+ von 2\.537 kcal$/);
    const big = make([eat('e1', 500)]); const o = R.ringOf(big.s, big.p, 'kcal', [T], T)!;
    expect(o.part).toBe(1); expect(o.more).toBe(0); expect(o.look).toBe('unterwegs'); expect(o.word).toBe('');
    expect(`${o.text} ${o.word} ${o.from}`).not.toMatch(/übrig|zu viel|überschritten|verdient/);
  });
  it('Einträge ohne Werte zählen nicht und werden genannt (E9)', () => {
    const { s, p } = make([eat('e1'), eat('x1', 1, { name: 'Omas Eintopf', ref: undefined, unit: 'Portion' }), eat('x2', 1, { name: 'Etwas vom Buffet', ref: undefined, unit: 'Portion' })]);
    expect(R.noValues(s, p, [T])).toBe(2);
    expect(R.ringOf(s, p, 'kcal', [T], T)!.note).toBe('soweit angegeben, 2 Einträge ohne Werte');
    expect(R.noValuesText(1)).toBe('soweit angegeben, 1 Eintrag ohne Werte'); expect(R.noValuesText(0)).toBe('');
  });
  it('eigenes Ziel nie unter der Untergrenze; ärztlich geht vor', () => {
    const { p } = make([], { energy: { own: 1200 } });
    expect(R.sollOf(p, 'kcal', T)).toMatchObject({ v: 1705, from: 'eigen' }); // Grundumsatz
    const q = R.setArzt(p, 'kcal', { v: 1500, day: T });
    expect(R.sollOf(q, 'kcal', T)).toMatchObject({ v: 1500, from: 'arzt' });
    expect(E.setEnergy(p, { own: undefined }).energy).toBeUndefined();
  });
  it('kein Standard unter 18, schwanger, BMI unter 18,5 – dann auch kein Ring', () => {
    const { s, p } = make([eat('e1')], { energy: { pregnant: true } });
    expect(R.sollOf(p, 'kcal', T)).toBeNull(); expect(R.ringsOf(s, p, ['kcal'], [T], T)).toEqual([]);
    const thin = make([], { base: base(55) }); expect(R.sollOf(thin.p, 'kcal', T)).toBeNull();
  });
  it('Rad Energie · Anzahl (E5): Energie ersetzt die Mahlzeiten auf der Karte und bei den kleinen Ringen', () => {
    const { s, p } = make([eat('e1')], { aims: { essen: 3 } });
    expect(R.eatIds(p)).toEqual(['kcal']); expect(A.wantOf(s, p, 'essen', T)).toBe(0);
    expect(R.dayRingsOf(s, p, T, T).rings.map((r) => r.id)).toContain('kcal');
    const n = { ...p, energy: { count: true as const } };
    expect(R.eatIds(n)).toEqual(['essen']); expect(A.wantOf(s, n, 'essen', T)).toBe(3);
    const hidden = { ...p, numbers: false }; expect(R.eatIds(hidden)).toEqual(['essen']); // ohne Nährwerte nur die Anzahl
    expect(R.lineOf(p, 'kcal')).toEqual({}); // Energie ändert sich je Tag: keine feste Linie
  });
  it('Ausnahmesituation selbst gewählt: keine Ringe, Platzhalter, Linien, Tagesziele, Nährwerte, Hinweise', () => {
    const { s, p } = make([eat('e1'), walk(45)], { aims: { trinken: 1500 }, energy: { halt: T } });
    expect(E.inHalt(p, T)).toBe(true);
    expect(R.ringsOf(s, p, ['kcal', 'trinken', 'bewegung'], [T], T)).toEqual([]);
    expect(R.openOf(p, ['essen', 'kcal', 'gewicht'])).toEqual([]);
    expect(R.lineOf(p, 'trinken')).toEqual({});
    expect(R.dayRingsOf(s, p, T, T)).toEqual({ rings: [], free: [] });
    expect(A.steps(s, p, T, T)).toEqual([]); expect(A.wantOf(s, p, 'trinken', T)).toBe(0);
    expect(D.showsNumbers(p)).toBe(false); expect(foodNotes(s, p, T, T)).toEqual([]);
    const back = E.setEnergy(p, { halt: undefined }); expect(E.inHalt(back, T)).toBe(false); expect(D.showsNumbers(back)).toBe(true);
  });
  it('Ausnahmesituation bei starkem Gewichtsverlust (GLIM), „Mit meiner Praxis besprochen“ setzt neu an', () => {
    const p = make([]).p; const lost = { ...p, base: { ...p.base, weights: [{ day: '2026-10-01', kg: 80 }, { day: T, kg: 75 }] } };
    expect(E.haltWhy(lost, T)).toBe('verlust'); expect(E.inHalt(lost, T)).toBe(true);
    const talked = E.setEnergy(lost, { talked: T }); expect(E.inHalt(talked, T)).toBe(false);
  });
  it('Oberfläche: nie „verdient“, kein „noch … übrig“, Hilfe kennt das Fenster', () => {
    const ui = readFileSync(new URL('../ui/Energy.tsx', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); // Kommentare nennen die Regel selbst
    expect(ui).not.toMatch(/verdient|noch [^"\n]*übrig/); expect(ui).toContain('E.REFEED_TEXT'); expect(ui).toContain('place="Energieziel"');
    expect(G.PLACES.Energieziel).toBeTruthy(); expect(G.TOPICS.filter((t) => t.id.startsWith('en-')).length).toBeGreaterThanOrEqual(6);
    const ov = readFileSync(new URL('../ui/Overview.tsx', import.meta.url), 'utf8'); expect(ov).toContain('R.eatIds(p)');
  });
});
