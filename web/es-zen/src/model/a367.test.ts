import { describe, expect, it } from 'vitest';
import * as L from './bookLook';
import * as B from './books';
import * as D from './data';
import { SHARES, canShare, qty, shareName } from './units';

const T = '2026-12-17';
const f = (b: B.Book, n: string) => B.fieldsOf(b).find((x) => x.name === n)!;
const make = () => {
  const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' }); const b = B.copyBook(B.TEMPLATES[0]!);
  let p = B.putBook(D.activeProfile(s)!, b);
  const put = (day: string, text: string, loud?: number, undated?: true) => { const x = { ...B.newPage(b.id, day, '10:00'), ...(undated ? { undated } : {}) }; p = B.setValue(p, x, f(b, 'Auslöser'), text); if (loud) p = B.setValue(p, x, f(b, 'Wie laut'), loud); return x.id; };
  return { b, put, p: () => p };
};
describe('A367 Überblick je Workbook', () => {
  it('nach Fragen: alle Antworten, leere Fragen fehlen, Suche je Antwort', () => {
    const m = make(); m.put('2026-12-14', 'Ein Anruf', 7); m.put('2026-12-16', 'Eine Nachricht');
    const pages = B.pagesOf(m.p(), m.b.id); const q = L.byQuestion(m.p(), m.b, pages);
    expect(q.map((x) => [x.field.name, x.answers.length])).toEqual([['Auslöser', 2], ['Wie laut', 1]]); expect(q[0]!.answers[0]!.text).toBe('Eine Nachricht');
    expect(L.byQuestion(m.p(), m.b, pages, 'ANRUF ein').map((x) => x.answers.map((a) => a.text))).toEqual([['Ein Anruf']]); expect(L.byQuestion(m.p(), m.b, pages, 'xyz')).toEqual([]);
    expect(L.readPage(m.p(), m.b, pages[1]!).map((x) => x.answer.text)).toEqual(['Ein Anruf', '7 von 10']);
  });
  it('entfernte Fragen mit Antworten bleiben lesbar', () => {
    const m = make(); m.put(T, 'A'); const p = B.dropField(m.p(), m.b.id, f(m.b, 'Auslöser').id); const b = B.bookOf(p, m.b.id)!;
    expect(L.byQuestion(p, b, B.pagesOf(p, b.id)).map((x) => [x.field.name, x.field.off])).toEqual([['Auslöser', true]]);
  });
  it('Skala: ältester links, ohne Datum nicht in der Grafik, höchstens 60', () => {
    const m = make(); m.put('2026-12-16', 'b', 4); m.put('2026-12-14', 'a', 9); m.put('2026-12-15', 'c', 2, true);
    const q = () => L.byQuestion(m.p(), m.b, B.pagesOf(m.p(), m.b.id)).find((x) => x.field.kind === 'skala')!;
    const c = L.scaleChart(q(), T)!; expect(c.chart.values).toEqual([9, 4]); expect(c.undated).toBe(1); expect(c.cols[1]!.long).toBe('Gestern, 10:00');
    for (let i = 0; i < 70; i++) m.put(D.addDays('2026-09-01', i), 'x', 5);
    expect(L.scaleChart(q(), T)).toMatchObject({ older: 12, undated: 1 }); expect(L.scaleChart(q(), T)!.cols).toHaveLength(L.SCALE_MAX);
  });
  it('Auswahl: Reihenfolge des Workbooks, auch frühere Möglichkeiten; Tage mit Jahr', () => {
    const b = B.copyBook(B.TEMPLATES.find((t) => t.id === 'gruebeln')!); const s = D.addProfile(D.EMPTY, 'P', { kenn: { color: 2 }, accent: '#e4522c' }); let p = B.putBook(D.activeProfile(s)!, b); const k = B.fieldsOf(b).find((x) => x.kind === 'auswahl')!;
    for (const v of ['Es liegt nicht bei mir', 'Es liegt nicht bei mir', 'Ja, etwas Kleines', 'Früher']) p = B.setValue(p, B.newPage(b.id, T, '22:00'), k, v);
    expect(L.picks(L.byQuestion(p, b, p.pages)[0]!)).toEqual([{ name: 'Ja, etwas Kleines', n: 1 }, { name: 'Es liegt nicht bei mir', n: 2 }, { name: 'Früher', n: 1 }]);
    expect(L.dayText({ day: '2025-12-17' }, T)).toContain('2025'); expect(L.dayText({ day: '2026-12-14' }, T)).not.toContain('2026'); expect(L.dayText({ day: '2026-12-31' }, '2027-01-01')).toBe('Gestern'); expect(L.spanOf([])).toBeNull(); expect(L.spanText(p.pages, T)).toBe('heute'); expect(L.spanText([{ ...p.pages[0]!, day: '2026-10-06' }, p.pages[0]!], T)).toBe('6.10. bis heute');
  });
});
describe('A367 Teil eines Stücks', () => {
  it('Drittel lesbar, übrige Zahlen unverändert', () => {
    expect([0.333, 0.67, 1.333, 0.5, 1, 2].map((n) => qty(n, 'st'))).toEqual(['1/3 Stück', '2/3 Stück', '1 1/3 Stück', '0,5 Stück', '1 Stück', '2 Stück']);
    expect(qty(0.333, 'km')).toBe('0,333 km'); expect(SHARES.map(([n]) => shareName(n))).toEqual(SHARES.map(([, n]) => n)); expect(shareName(0.6)).toBe(''); expect(canShare('g')).toBe(false);
  });
  it('eigenes Produkt ohne Gewicht: zwei Drittel Croque rechnen richtig', () => {
    const food: D.Food = { id: 'c', name: 'Croque', cat: 'essen', base: 'g', created: 1, per100: { kcal: { v: 950 } }, portion: { unit: 'st', amount: 100 }, by: 'portion', noSize: true };
    const s = D.putFood(D.addProfile(D.EMPTY, 'P', { kenn: { color: 2 }, accent: '#e4522c' }), food);
    const e: D.Entry = { id: 'e', day: T, cat: 'essen', name: 'Croque', unit: 'st', amount: 0.667, time: '18:00', ref: 'c', created: 1 };
    expect(Math.round(D.entryNutrients(s, e).kcal!)).toBe(634);
  });
});
