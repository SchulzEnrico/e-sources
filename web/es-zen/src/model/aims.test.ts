import { describe, expect, it } from 'vitest';
import * as A from './aims';
import * as B from './books';
import * as D from './data';
import * as F from './feedback';

const T = '2026-12-17';
const e = (o: Partial<D.Entry>): D.Entry => ({ id: Math.random().toString(36), day: T, cat: 'essen', name: 'Brot', unit: 'sch', amount: 1, time: '08:00', created: 1, ...o });
const base = () => D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#e4522c' }))!;
const s = { foods: [] as D.Food[] };
describe('Tagesziele', () => {
  it('ab Werk keins; Unsinn aus Dateien fällt weg, Grenzen gelten', () => { expect(A.steps(s, base(), T)).toEqual([]); expect(A.cleanAims({ trinken: 99999, essen: 'x', kcal: 1200 })).toEqual({ trinken: 3000 }); expect(A.cleanAims({})).toBeUndefined(); });
  it('Mahlzeiten: innerhalb einer Stunde eine, ohne Uhrzeit je Tageszeit eine', () => {
    const p = { ...base(), entries: [e({}), e({ time: '08:40' }), e({ time: '12:30' }), e({ time: '', label: 'abends' }), e({ time: '', label: 'abends' }), e({ day: '2026-12-16' })] }; expect(A.have(s, p, T, 'essen')).toBe(3);
  });
  it('„noch bis“, geschafft, Bewegung und Ruhe getrennt', () => {
    const p = { ...base(), aims: { trinken: 1500, bewegung: 20, ruhe: 10 }, entries: [e({ cat: 'trinken', name: 'Wasser', unit: 'ml', amount: 900 }), e({ cat: 'bewegung', name: 'Spazieren', unit: 'min', amount: 25 }), e({ cat: 'bewegung', name: 'Meditation', unit: 'min', amount: 4 })] };
    expect(A.steps(s, p, T).map((x) => [x.aim.id, x.done, x.left])).toEqual([['trinken', false, 'noch 600 ml'], ['bewegung', true, 'geschafft'], ['ruhe', false, 'noch 6 Min.']]);
    expect(A.cheer(A.steps(s, p, T), true)).toBe('1 von 3 geschafft. Am nächsten: noch 600 ml trinken.'); expect(A.cheer(A.steps(s, p, T), false)).toBe('1 von 3 geschafft.');
  });
  it('kein Vorwurf an leeren Tagen, Lob nur fürs Erreichen', () => {
    const p = { ...base(), aims: { essen: 3 }, energy: { count: true as const } }; expect(A.cheer(A.steps(s, p, T), true)).toContain('kann losgehen'); expect(A.cheer(A.steps(s, p, T), false)).toContain('Nachtragen');
    const q = { ...p, pages: [] as B.Page[], entries: ['08:00', '12:00', '18:00'].map((time) => e({ time })) }; expect(A.cheer(A.steps(s, q, T), true)).toContain('Geschafft!'); expect(A.reached(s, q, ['2026-12-16', T], 'essen')).toEqual({ parts: [0, 1], days: 1, more: 0 });
  });
});
describe('Produkt mit Werten je Portion', () => {
  it('35 g Portion mit 182 kcal: zwei Portionen sind 364 kcal, beim Öffnen steht wieder 182', () => {
    const per100 = D.toPer100({ v: 182 }, 35); const f: D.Food = { id: 'x', name: 'Riegel', cat: 'essen', base: 'g', by: 'portion', created: 1, per100: { kcal: per100 }, portion: { unit: 'por', amount: 35 } };
    expect(D.entryNutrients({ foods: [f] }, e({ ref: 'x', unit: 'por', amount: 2 })).kcal).toBe(364); expect(D.fromPer100(per100, 35)).toEqual({ v: 182 }); expect(D.fromPer100(D.toPer100({ v: 0.5, lt: true }, 30), 30)).toEqual({ v: 0.5, lt: true });
    for (const v of [0.191, 13.3, 6.7, 1]) for (const g of [7, 33, 35, 250]) expect(D.fromPer100(D.toPer100({ v }, g), g).v).toBe(v);
  });
});
it('Feedback: Erwartung ist freiwillig und geht trotzdem mit', () => { const f = { ...F.EMPTY_FORM, kind: 'bug' as const, title: 't', what: 'w', severity: 'behindert' }; expect(F.missing(f)).toEqual([]); expect(F.makeFeedback({ ...f, expected: 'ruhig' }, { id: '1', at: '', place: '', env: '', steps: '' }).expected).toBe('ruhig'); });
