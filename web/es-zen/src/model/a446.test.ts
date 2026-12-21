/** A446 (F-282): Anzeigen mit wenigen Tagen und mit einem Jahr Daten – Tagesziele, Gewohnheiten, Medikamente, Körperwerte, Skalen */
import { describe, expect, it } from 'vitest';
import * as A from './aims';
import { forgetProfile, sweepOld } from './forget';
import { keep, toMemory } from './keep';
import { markAsked, markSaved } from './safe';
import * as BA from './bands';
import * as L from './bookLook';
import type { Page } from './books';
import * as D from './data';
import * as R from './habitRate';
import * as ST from './stats';
import * as SP from './strip';
import type { Vital } from './vitals';
import { curvesOf, spanOf } from './vitalCurve';

const T = '2026-12-21'; const span = (n: number) => Array.from({ length: n }, (_, i) => D.addDays(T, i - n + 1));
const prof = (o: Partial<D.Profile>): D.Profile => ({ ...D.cleanProfile({ id: 'p', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {} })!, ...o });
const drink = (day: string, amount = 500): D.Entry => ({ id: `${day}-${amount}`, day, cat: 'trinken', name: 'Wasser', unit: 'ml', amount, time: '08:00', created: 1 });

describe('A446 Leiste „an welchen Tagen“', () => {
  it('vier Tage in 30: eine Woche breit, davor zählt nichts', () => {
    const d = span(30); const first = D.addDays(T, -3); const s = SP.stripOf(d, d.map((x) => (x === T ? 1 : 0)), first);
    expect(s.unit).toBe('Tag'); expect(s.cells).toHaveLength(7); expect(s.cells.map((c) => c.part)).toEqual([0, 0, 0, 0, 0, 0, 1]); expect(SP.countDays(d, first)).toHaveLength(4);
  });
  it('ein Jahr: Monate mit „n von m Tagen“, Pausen und Tage davor zählen nicht', () => {
    const d = span(365); const first = '2026-02-10'; const s = SP.stripOf(d, d.map(() => 1), first, (i) => d[i] === '2026-02-11');
    expect(s.unit).toBe('Monat'); expect(s.cells[0]).toMatchObject({ n: 18, of: 18, part: 1 }); expect(s.cells.at(-1)).toMatchObject({ n: 21, of: 21 });
    expect(SP.stripOf(d, [], '').cells.every((c) => c.of === 0)).toBe(true);
  });
  it('Zählung nennt nie mehr Tage, als ES-zen benutzt wird, und den langen Zeitraum dazu', () => {
    const has = new Set([T, D.addDays(T, -2), D.addDays(T, -20), D.addDays(T, -200)]);
    expect(SP.oftenText(has, T, D.addDays(T, -3), 365)).toBe('2 von 4 Tagen'); expect(SP.oftenText(has, T, D.addDays(T, -20), 30)).toBe('2 von 7 Tagen · 3 von 21');
    expect(SP.oftenText(has, T, '2025-01-01', 365)).toBe('2 von 7 Tagen · 3 von 30 · 4 von 365'); expect(SP.oftenText(has, T, T, 7)).toBe('1 von 1 Tag'); expect(SP.oftenText(has, T, '', 7)).toBe('');
  });
  it('erster Tag: auch ein Medikament zählt, Gelöschtes nicht', () => {
    const once = (id: string, day: string, gone?: true) => ({ id, day, time: '', group: 'benzo' as const, name: 'X', created: 1, ...(gone ? { gone } : {}) });
    expect(SP.firstDay(prof({ entries: [drink('2026-12-10')], meds: { once: [once('a', '2026-12-05'), once('b', '2026-12-01', true)] } as never }))).toBe('2026-12-05'); expect(SP.firstDay(prof({}))).toBe('');
  });
  it('im Jahr stehen auch Stoffe, die länger als 30 Tage her sind', () => {
    const l = [{ id: '1', day: D.addDays(T, -100), time: '', group: 'alk' as const, name: 'Bier' }]; expect(R.groupsIn(l, T, ['alk'])).toEqual([]); expect(R.groupsIn(l, T, ['alk'], 365)).toEqual(['alk']);
  });
});

describe('A446 Rechnung je Stand des Profils', () => {
  it('neuer Eintrag, neue Rechnung; „reached“ zählt wie bisher', () => {
    const s = { foods: [] }; const d = span(7); const p = prof({ aims: { trinken: 1000 }, entries: [drink(T, 600), drink(T, 400), drink(D.addDays(T, -1), 900)] });
    expect(A.reached(s, p, d, 'trinken').days).toBe(1); const q = { ...p, entries: [...p.entries, drink(D.addDays(T, -1), 100)] }; expect(A.reached(s, q, d, 'trinken').days).toBe(2);
    expect(D.entriesOf(p, T)).toHaveLength(2); expect(D.entriesOf(q, D.addDays(T, -1))).toHaveLength(2);
  });
  it('usesOf rechnet neu, sobald sich Gewohnheiten ändern', () => {
    const h = { id: 'h', day: T, time: '', group: 'nik' as const, name: 'Zigarette', n: 1, created: 5 }; const p = prof({ habitSet: { ok: { at: 1, v: 1 } }, habits: [h] });
    const s = { foods: [] }; expect(R.usesOf(s, p)).toBe(R.usesOf(s, p)); expect(R.usesOf(s, { ...p, habits: [h, { ...h, id: 'i' }] })).toHaveLength(2);
  });
});

describe('A446 viele Messungen als Balken', () => {
  const v = (n: number, o: (i: number) => Partial<Vital>): Vital[] => Array.from({ length: n }, (_, i) => ({ id: `v${i}`, day: D.addDays(T, i - n + 1), time: '08:00', kind: 'puls', v: 60, when: 'in Ruhe', created: i, ...o(i) }) as Vital);
  it('bis 45 Messungen bleibt jede ein Punkt', () => { expect(BA.bandsOf(curvesOf({ vitals: v(45, () => ({})) }, span(60))[0]!)).toBeNull(); });
  it('ein Jahr: je Monat vom niedrigsten bis zum höchsten Wert, in Ruhe und sonst getrennt', () => {
    const c = curvesOf({ vitals: v(365, (i) => (i % 2 ? { v: 90 + (i % 5), when: 'danach' } : { v: 60 + (i % 7) })) }, span(365))[0]!; const b = BA.bandsOf(c)!;
    expect(b.unit).toBe('Monat'); expect(b.rows.map((r) => r.name)).toEqual(['in Ruhe', 'sonst']); expect(b.count.reduce((a, x) => a + x, 0)).toBe(365); expect(BA.bandText(b, b.cols.length - 1, 'Schläge/min', 'Messung', 'Messungen')).toBe('Dezember 2026: in Ruhe 60 bis 66, sonst 90 bis 94 Schläge/min (21 Messungen)');
  });
  it('Blutdruck: oberer und unterer Wert, jede Messung zählt einmal', () => {
    const b = BA.bandsOf(curvesOf({ vitals: v(100, () => ({ kind: 'rr', v: 130, v2: 80 })) }, span(365))[0]!)!; expect(b.unit).toBe('Woche'); expect(b.rows.map((r) => r.name)).toEqual(['oben', 'unten']); expect(b.count.reduce((a, x) => a + x, 0)).toBe(100);
  });
  it('Skala im Workbook: ab 61 Einträgen alle statt der letzten 60, mit Häufigkeit je Wert', () => {
    const q = (n: number) => ({ field: { id: 's', kind: 'skala' as const, name: 'Wie laut' }, part: '', answers: Array.from({ length: n }, (_, i) => ({ text: '', page: { id: `s${i}`, book: 'b', day: D.addDays(T, -i), time: '', status: 'neu', values: { s: i % 2 ? 3 : 8 }, created: 1 } as Page })) });
    expect(L.scaleBands(q(60))).toBeNull(); const w = L.scaleBands(q(200))!; expect(w.n).toBe(200); const sum = new Map<number, number>(); for (const m of w.bands.times!) for (const [k, t] of m) sum.set(k, (sum.get(k) ?? 0) + t); expect([...sum].sort()).toEqual([[3, 100], [8, 100]]);
  });
  it('zweimal derselbe Monat am Rand: mit Jahr', () => { const d = span(365); const c = ST.viewCols(d, [d.map(() => 1)]); expect([c[0]!.tick, c.at(-1)!.tick]).toEqual(['Dez 25', 'Dez 26']); expect(c[1]!.tick).toBe('Jan'); });
});

describe('A446 Zeitraum über den Jahreswechsel nennt das Jahr', () => {
  it('Grafik und Körperwerte', () => {
    const d = span(365); const v = d.map((x) => (x >= '2025-12-26' && x <= '2026-12-19' ? 1 : null)); expect(ST.cutText(ST.viewCols(d, [v]), d)).toBe('26.12.2025 bis 19.12.2026, davor und danach nichts eingetragen');
    const m = (day: string, i: number): Vital => ({ id: `${i}`, day, time: '08:00', kind: 'puls', v: 60, when: 'in Ruhe', created: i }); const s = (l: string[]) => spanOf(curvesOf({ vitals: l.map(m) }, d)[0]!);
    expect(s(['2025-12-26', T])).toBe('26.12.2025 bis 21.12.2026'); expect(s(['2026-12-20', T])).toMatch(/^So\., 20\.12\. bis Mo\., 21\.12\.$/);
  });
});

describe('A446 Löschen nimmt auch die Merker „gesichert“ und „gefragt“ mit', () => {
  it('beim Löschen und beim Start, andere Profile bleiben', () => {
    toMemory(); for (const x of ['a', 'b', 'c']) { markSaved(x); markAsked(x); } forgetProfile('a'); expect(keep.keys().sort()).toEqual(['es-zen:gefragt:b', 'es-zen:gefragt:c', 'es-zen:gesichert:b', 'es-zen:gesichert:c']);
    sweepOld(['c']); expect(keep.keys().sort()).toEqual(['es-zen:gefragt:c', 'es-zen:gesichert:c']);
  });
});
