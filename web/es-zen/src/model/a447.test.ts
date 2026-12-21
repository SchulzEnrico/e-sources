/** A447 (F-282): Übungskurve im Aufbau der übrigen Kurven, Rechnung bei einem Jahr Daten */
import { describe, expect, it } from 'vitest';
import * as B from './books';
import * as D from './data';
import { exCurve } from './exCurve';
import * as MV from './move';
import * as ST from './stats';
import * as T from './training';

const T0 = '2026-12-21'; const span = (n: number) => Array.from({ length: n }, (_, i) => D.addDays(T0, i - n + 1));
const ses = (id: string, day: string, v: number[], o: Partial<T.Done> = {}, s: Partial<T.Session> = {}): T.Session => ({ id, day, plan: 'a', planName: 'A', done: [{ ex: 'x', name: 'Sit-Ups', count: 'wdh', v, ...o }], created: 1, ...s });
const prof = (sessions: T.Session[]) => ({ train: { sessions } });

describe('A447 Kurve je Übung', () => {
  it('jedes Training ein Punkt mit Tag und Werten, Zeitachse maßstäblich', () => {
    const { curve: c } = exCurve(prof([ses('1', '2026-12-05', [12, 10, 10]), ses('2', '2026-12-07', [15]), ses('3', '2026-12-15', [20])]), 'x', 'Sit-Ups', true);
    expect(c!.points.map((q) => q.text)).toEqual(['5.12.: 12 · 10 · 10, zusammen 32', '7.12.: 15', '15.12.: 20']); expect(c!.points[1]!.at).toBeCloseTo(0.04 + 0.2 * 0.92, 3);
    expect(c!.sub).toBe('3 Trainings, 5.12. bis 15.12. (alle, nicht nur der Zeitraum)'); expect(c!.hint).toBe('Wiederholungen, alle Sätze zusammen. Höchster Wert 32, niedrigster 15.'); expect(c!.unit).toBe('Wiederholungen');
  });
  it('Sekunden, je Seite und Gewicht; über den Jahreswechsel mit Jahr', () => {
    const { curve: c } = exCurve(prof([ses('1', '2025-12-30', [40, 30], { count: 'sek', side: true }), ses('2', '2026-01-02', [45], { count: 'sek', side: true, kg: 5 })]), 'x', 'Stütz');
    expect(c!.unit).toBe('Sekunden'); expect(c!.sub).toBe('2 Trainings, 30.12.2025 bis 2.1.2026'); expect(c!.points[0]!.text).toBe('30.12.2025: 40 · 30 s je Seite, zusammen 70 s'); expect(c!.points[1]!.text).toBe('2.1.2026: 45 s je Seite, 5 kg');
  });
  it('zwei Trainings am selben Tag, eins, keins, nur abgehakt', () => {
    const two = exCurve(prof([ses('1', T0, [10], {}, { start: '08:00' }), ses('2', T0, [12], {}, { start: '18:00' })]), 'x', 'Sit-Ups').curve!; expect(two.sub).toBe('2 Trainings, 21.12.'); expect(two.points.every((q) => q.at >= 0 && q.at <= 1)).toBe(true);
    expect(exCurve(prof([ses('1', T0, [10])]), 'x', 'Sit-Ups').none).toBe('Bisher ein Training mit „Sit-Ups“ (21.12.). Ab zwei Trainings steht hier die Kurve.'); expect(exCurve(prof([]), 'x', 'Sit-Ups').none).toContain('Noch kein Training');
    const ok = exCurve(prof([ses('1', '2026-12-20', [1], { count: 'ok' }), ses('2', T0, [1], { count: 'ok' })]), 'x', 'Dehnen'); expect(ok.curve).toBeUndefined(); expect(ok.none).toContain('„Dehnen“ wird nur abgehakt: 2 Trainings (20.12. bis 21.12.). Eine Kurve');
  });
  it('der Tag steht genau unter seinem Punkt', () => { const c = exCurve(prof(span(4).map((d, i) => ses(`${i}`, d, [i + 1]))), 'x', 'Sit-Ups').curve!; expect(c.ticks.map((t) => t.label)).toEqual(['18.12.', '19.12.', '20.12.', '21.12.']); c.ticks.forEach((t, i) => expect(t.at).toBeCloseTo(c.points[i]!.at, 4)); });
  it('auch bei vielen Trainings jedes ein Punkt', () => { expect(exCurve(prof(span(120).map((d, i) => ses(`${i}`, d, [i + 1]))), 'x', 'Sit-Ups').curve!.points).toHaveLength(120); });
});

describe('A447 Trainings je Stand einmal gerechnet', () => {
  it('neuer Stand, neue Rechnung; Gelöschtes fehlt, Reihenfolge nach Uhrzeit, Listen dürfen verändert werden', () => {
    const l = [ses('2', T0, [1], {}, { start: '18:00' }), ses('1', T0, [1], {}, { start: '08:00' }), ses('3', T0, [1], {}, { gone: true }), ses('4', '2026-12-01', [1], {}, { plan: 'b' })]; const p = prof(l);
    expect(T.sessionsOf(p).map((s) => s.id)).toEqual(['4', '1', '2']); T.sessionsOf(p).reverse(); T.sessionsOn(p, T0).pop(); expect(T.sessionsOf(p).map((s) => s.id)).toEqual(['4', '1', '2']); expect(T.sessionsOn(p, T0).map((s) => s.id)).toEqual(['1', '2']);
    expect(T.sessionsOf(p, 'b')).toHaveLength(1); expect(T.sessionsOn(prof(l.map((s) => (s.id === '1' ? { ...s, gone: true as const } : s))), T0).map((s) => s.id)).toEqual(['2']); expect(T.sessionsOf({})).toEqual([]);
  });
  it('Bewegung je Tag zählt wie bisher', () => {
    const e = (day: string, unit: string, amount: number, name = 'Laufen'): D.Entry => ({ id: day + unit + name, day, cat: 'bewegung', name, unit, amount, time: '', created: 1 }); const p = { entries: [e(T0, 'km', 3), e(T0, 'km', 2, 'Gehen'), e('2026-12-20', 'km', 9)], train: { sessions: [ses('1', '2026-12-19', [5])] } };
    expect(MV.kmOn(p, T0)).toBe(5); expect(MV.kraftOn(p, '2026-12-19')).toBe(true); expect(MV.kraftOn(p, T0)).toBe(false);
  });
});

describe('A447 Spalten mit festen Formatierern', () => {
  it('Texte wie vorher: Tag, Woche, Monat', () => {
    const one = (n: number) => { const d = span(n); return ST.viewCols(d, [d.map(() => 1)]); };
    expect(one(7).at(-1)).toMatchObject({ long: 'Mo., 21.12.', tick: '21.12.' }); expect(one(60).at(-1)).toMatchObject({ long: '21.12.', unit: 'week' }); expect(one(60).at(-2)).toMatchObject({ long: 'Woche 14.12.–20.12.', tick: '14.12.' });
    const y = one(365); expect(y[0]).toMatchObject({ long: 'Dezember 2025', tick: 'Dez 25' }); expect(y.at(-1)!.at.at(-1)).toBe(364); expect(ST.colsOf(span(120)).at(-1)).toMatchObject({ long: 'Dezember 2026', tick: 'Dez', unit: 'month' });
  });
});

describe('A447 Vorschau eines Eintrags ohne Text', () => {
  const book: B.Book = { id: 'b', name: 'B', about: '', created: 1, parts: [{ id: 't', name: 'T', fields: [{ id: 's', kind: 'skala', name: 'Wie ruhig war der Tag?' }, { id: 'a', kind: 'auswahl', name: 'Ort', options: ['zu Hause', 'unterwegs'] }, { id: 'l', kind: 'lang', name: 'Was war?' }] }] };
  const p = D.cleanProfile({ id: 'p', name: 'T', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, books: [book] })!; const page = (values: B.Page['values']): B.Page => ({ id: 'x', book: 'b', day: T0, time: '', status: 'neu', values, created: 1 });
  it('Skala und Auswahl stehen da, Text geht vor, leer bleibt leer', () => {
    expect(B.excerpt(p, page({ s: 7 }))).toBe('Wie ruhig war der Tag: 7 von 10'); expect(B.excerpt(p, page({ s: 7, a: ['zu Hause'] }))).toBe('Wie ruhig war der Tag: 7 von 10 · Ort: zu Hause'); expect(B.excerpt(p, page({ s: 7, l: 'Ein Satz' }))).toBe('Ein Satz'); expect(B.excerpt(p, page({}))).toBe('');
  });
});
