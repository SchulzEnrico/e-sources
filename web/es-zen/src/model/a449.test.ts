/** A449 (F-282): Kachel umbenannt – frühere Einträge auf Wunsch mit umbenennen (Enrico 21.12. „Ja, gleich anbieten“) */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as H from './habits';
import * as M from './meds';
import * as S from './medSame';
import { ONLY } from './mind';
import { POOL } from './pool';
import * as R from './rename';
import { printDays, printSay } from './planPdf';
import { goalText, perRow, printCols } from './planPrint';
import { untidy } from './tidy';
import { runSay, runText } from './trainRun';
import * as T from './training';

const at = Date.parse('2026-12-01T10:00:00Z'); const kaffee = POOL.find((x) => x.name === 'Kaffee, schwarz')!; const brot = POOL.find((x) => x.name === 'Brot')!;
const e = (id: string, day: string, x: Partial<D.Entry>): D.Entry => ({ id, day: `2026-12-${day}`, cat: 'essen', name: 'Brot', unit: 'sch', amount: 2, time: '08:00', created: at, ...x });
const st = (p: Partial<D.Profile>, foods: D.Food[] = []): D.State => D.cleanState({ v: 1, active: 'p1', look: 'dark', changed: 1, foods, profiles: [{ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, ...p }] });
const P = (s: D.State) => s.profiles[0]!; const names = (s: D.State) => P(s).entries.map((x) => x.name);
const tile = (x: Partial<D.Tile>): D.Tile => ({ id: 't', cat: 'essen', name: 'Mein Brot', ref: brot.id, units: ['sch', 'g'], ...x });
const go = (s: D.State, a: R.RenAt) => R.rename(s, 'p1', a, at + 5);

describe('A449 Essen und Trinken', () => {
  const a: R.RenAt = { kind: 'tile', id: 't', olds: [{ name: 'Brot' }] };
  it('nur der Name ändert sich, und alles kommt zurück', () => {
    const s = st({ tiles: [tile({ per: { sch: 99 } })], entries: [e('1', '18', { ref: brot.id, note: 'x' }), e('2', '19', { ref: brot.id }), e('3', '19', { name: 'Käse' })] });
    expect(R.renamesOf(s, 'p1', a)).toMatchObject({ n: 2, skip: 0, name: 'Mein Brot', days: ['2026-12-18', '2026-12-19'] });
    const r = go(s, a)!; expect(names(r.state)).toEqual(['Mein Brot', 'Mein Brot', 'Käse']); const { changed: _, name: _n, ...now } = P(r.state).entries[0]!; const { changed: _2, name: _n2, ...old } = P(s).entries[0]!; expect(now).toEqual(old);
    expect(names(untidy(r.state, r.snap))).toEqual(names(s)); expect(R.renamesOf(r.state, 'p1', a).n).toBe(0);
  });
  it('gleicher Name, anderes Produkt oder andere Kachel: bleibt', () => {
    expect(go(st({ tiles: [tile({})], entries: [e('1', '18', { ref: 'eigenes' })] }), a)).toBeNull();
    expect(go(st({ tiles: [tile({}), tile({ id: 'u', name: 'Brot', ref: 'neu' })], entries: [e('1', '18', { ref: brot.id })] }), a)).toBeNull();
    expect(go(st({ tiles: [tile({ ref: 'eigen', was: [brot.id] })], entries: [e('1', '18', { ref: brot.id })] }), a)!.snap.n).toBe(1); // aus der Liste wurde ein eigenes Produkt
  });
  it('schwarzer Kaffee wird nie nur dem Namen nach „Kaffee mit Oatly“', () => {
    const s = st({ tiles: [tile({ cat: 'trinken', name: 'Kaffee mit Oatly', ref: kaffee.id, units: ['ta'], use: { unit: 'ta', amount: 1, adds: [{ name: 'Oatly', part: 10 }] } })], entries: [e('1', '18', { cat: 'trinken', name: kaffee.name, ref: kaffee.id, unit: 'ta' })] });
    expect(R.renamesOf(s, 'p1', { ...a, olds: [{ name: kaffee.name }] })).toMatchObject({ n: 0, skip: 1 });
  });
  it('würde Alkohol mit dem neuen Namen nicht mehr erkannt, bleibt der Eintrag stehen', () => {
    const f: D.Food = { id: 'b', name: 'Feierabend', cat: 'trinken', base: 'ml', portion: { unit: 'fl', amount: 500 }, created: at }; const t = tile({ cat: 'trinken', name: 'Feierabend', ref: 'b', units: ['fl'] }); const x = [e('1', '18', { cat: 'trinken', name: 'Bier', ref: 'b', unit: 'fl', amount: 1 })]; const b = { ...a, olds: [{ name: 'Bier' }] };
    expect(R.renamesOf(st({ tiles: [t], entries: x }, [f]), 'p1', b)).toMatchObject({ n: 0, skip: 1 }); expect(R.renamesOf(st({ tiles: [t], entries: x }, [{ ...f, vol: { v: 5 } }]), 'p1', b)).toMatchObject({ n: 1, skip: 0 });
  });
  it('zweimal umbenannt, ohne zu antworten: beide früheren Namen kommen mit', () => {
    expect(go(st({ tiles: [tile({})], entries: [e('1', '18', {}), e('2', '19', { name: 'Toast' })] }), { ...a, olds: [{ name: 'Brot' }, { name: 'Toast' }] })!.snap.n).toBe(2);
  });
});

describe('A449 Gewohnheiten und Medikamente', () => {
  const ok = { at, v: 4 };
  const med = (tiles: Partial<M.OnceTile>[], once: Partial<M.Once>[], more: Partial<M.MedArea> = {}): D.State => st({ meds: { ok, tiles: tiles.map((x, i) => ({ id: `k${i}`, group: 'benzo', name: '', created: at, ...x }) as M.OnceTile), once: once.map((x, i) => ({ id: `o${i}`, day: '2026-12-18', time: '22:00', group: 'benzo', name: '', created: at, ...x }) as M.Once), ...more } });
  const once = (s: D.State) => P(s).meds!.once!.map((x) => [x.name, x.str, x.dose]); const a = (old: string, str?: string): R.RenAt => ({ kind: 'med', id: 'k0', olds: [{ name: old, group: 'benzo', ...(str ? { str } : {}) }] });
  it('Gewohnheit: auch wenn die vorgegebene Kachel dabei eine neue Kennung bekommt', () => {
    const p0 = P(st({ habitSet: { ok: { at, v: 1 } } as D.Profile['habitSet'], habits: [{ id: 'h', day: '2026-12-18', group: 'alk', name: 'Bier', n: 1, ml: 500, vol: 5, time: '', created: at }] as D.Profile['habits'] })); const i = H.tilesOf(p0).findIndex((t) => t.id === 'bier'); expect(i).toBeGreaterThanOrEqual(0);
    const p = H.editHabitTile(p0, 'bier', { name: 'Pils' }); const id = H.tilesOf(p)[i]!.id; expect(id).not.toBe('bier'); const s = { ...st({}), profiles: [p] };
    const r = go(s, { kind: 'habit', id, olds: [{ name: 'Bier' }] })!; expect(P(r.state).habits![0]).toMatchObject({ name: 'Pils', ml: 500, vol: 5 }); expect(P(untidy(r.state, r.snap)).habits![0]!.name).toBe('Bier');
  });
  it('Mittel: Stärke und Menge bleiben, auch wenn die Stärke im Namen stand', () => {
    const s = med([{ name: 'Zopiclon AL', str: '7,5 mg' }], [{ name: 'Zopiclon', str: '7,5 mg', dose: '1' }, { name: 'Zopiclon 3,75 mg' }, { name: 'zopiclon 7.5 mg', dose: '2' }, { name: 'Lorazepam' }]);
    const r = go(s, a('Zopiclon', '7,5 mg'))!; expect(once(r.state)).toEqual([['Zopiclon AL', '7,5 mg', '1'], ['Zopiclon 3,75 mg', undefined, undefined], ['Zopiclon AL', '7.5 mg', '2'], ['Lorazepam', undefined, undefined]]); expect(once(untidy(r.state, r.snap))).toEqual(once(s));
  });
  it('gibt es den früheren Namen noch als andere Kachel, zählt nur die eindeutige Stärke', () => {
    const s = med([{ name: 'Ibu akut', str: '400 mg' }, { name: 'Ibuprofen', str: '600 mg' }], [{ name: 'Ibuprofen', str: '400 mg' }, { name: 'Ibuprofen', str: '600 mg' }, { name: 'Ibuprofen' }]);
    expect(once(go(s, a('Ibuprofen', '400 mg'))!.state).map((x) => x[0])).toEqual(['Ibu akut', 'Ibuprofen', 'Ibuprofen']);
  });
  it('was zum früheren Namen zählte, zählt danach zum neuen; die offene Frage erledigt sich', () => {
    let s = med([{ name: 'Zink Plus' }], [{ name: 'Zink' }, { name: 'Zinkorot' }]); const key = (n: string) => S.nameKey(n, 'benzo');
    s = D.editProfile(s, 'p1', (p) => S.askSame(S.joinSame(p, { key: key('Zinkorot'), name: 'Zinkorot', group: 'benzo', days: [] }, { key: key('Zink'), name: 'Zink' }), { name: 'Zink', group: 'benzo' }, { name: 'Zink Plus', group: 'benzo' })); expect(S.asksOf(P(s))).toHaveLength(1);
    const r = go(s, a('Zink'))!; expect(S.asksOf(P(r.state))).toHaveLength(0); expect(S.goalOf(S.samesOf(P(r.state)), key('Zinkorot'))).toMatchObject({ key: key('Zink Plus'), name: 'Zink Plus' });
    const b = untidy(r.state, r.snap); expect(S.goalOf(S.samesOf(P(b)), key('Zinkorot')).key).toBe(key('Zink')); expect(S.asksOf(P(b))).toHaveLength(1);
  });
  it('Mittel aus dem Plan; ohne Einwilligung nichts', () => {
    const s = med([], [{ name: 'Panto' }], { list: [{ id: 'm', name: 'Pantoprazol', dose: '1', from: '2026-12-01', group: 'magen', created: at }] as unknown as M.Med[] }); const b: R.RenAt = { kind: 'plan', id: 'm', olds: [{ name: 'Panto', group: 'benzo' }] };
    expect(go(s, b)?.snap.n).toBe(1); expect(go(D.editProfile(s, 'p1', (p) => ({ ...p, meds: { ...p.meds, ok: undefined } })), b)).toBeNull();
  });
});

describe('A449 Wort „Suchtest“', () => { it('liest sich nicht mehr wie „Sucht-Test“', () => { expect(ONLY).toMatch(/^Ein Fragebogen gibt nur einen ersten Hinweis, keine Diagnose\. Ob/); }); });

describe('A449 Trainingsuhr', () => {
  it('Anzeige und Vorlesen', () => {
    expect([0, 65_000, 3_599_999, 3_600_000, 4_025_000].map(runText)).toEqual(['00:00', '01:05', '59:59', '1:00:00', '1:07:05']);
    expect([10_000, 60_000, 3_600_000, 7_320_000].map(runSay)).toEqual(['seit weniger als einer Minute', 'seit 1 Minute', 'seit 1 Stunde', 'seit 2 Stunden und 2 Minuten']);
  });
});
describe('A449 Plan drucken', () => {
  const plan: T.Plan = { id: 'pl', name: 'Kraft', created: 1, ex: [{ id: 'a', name: 'Sit-Ups', count: 'wdh', sets: 2, goal: '2 × 15' }, { id: 'b', name: 'Dehnen', count: 'ok' }] };
  const mk = (n: number, gap = 1) => ({ train: { plans: [plan], sessions: Array.from({ length: n }, (_, i): T.Session => ({ id: `${i}`, day: D.addDays('2026-12-21', -i * gap), plan: 'pl', planName: 'Kraft', created: 1, min: 30, done: [{ ex: 'a', name: 'Sit-Ups', count: 'wdh', v: [20 - (i % 10), 10] }, { ex: 'b', name: 'Dehnen', count: 'ok', v: [1] }] })) } });
  it('Zeiträume enden am gewählten Tag, „Alles“ beginnt beim ersten Training', () => {
    const p = mk(3, 10); expect(printDays(p, 'pl', 't', '2026-12-21')).toEqual(['2026-12-21']); expect(printDays(p, 'pl', 'w', '2026-12-21')).toHaveLength(7); expect(printDays(p, 'pl', 'm', '2026-12-21')[0]).toBe('2026-11-22'); expect(printDays(p, 'pl', 'j', '2026-12-21')).toHaveLength(365); expect(printDays(p, 'pl', 'a', '2026-12-21')[0]).toBe('2026-12-01'); expect(printDays({}, 'pl', 'a', '2026-12-21')).toEqual(['2026-12-21']);
    expect(printSay('t', ['2026-12-21'])).toBe('Montag, 21. Dezember 2026'); expect(printSay('a', printDays(p, 'pl', 'a', '2026-12-21'))).toBe('Alle Trainings, 1. Dezember 2026 bis 21. Dezember 2026');
  });
  it('wenige Trainings einzeln, viele je Monat; Vorgaben in einer Zeile', () => {
    const one = printCols(T.tableOf(mk(3), 'pl', 1e6)); expect(one.monthly).toBe(false); expect(one.cols.at(-1)).toEqual({ head: '21.12.', sub: 'Mo', cells: ['20 · 10', '✓'], dur: '30 Min.' });
    const many = printCols(T.tableOf(mk(40), 'pl', 1e6)); expect(many.monthly).toBe(true); expect(many.cols.map((c) => c.head)).toEqual(['Nov', 'Dez']); expect(many.cols[1]!.cells).toEqual(['21×\n20 · 10', '21×']); expect(goalText(plan.ex[0])).toBe('Ziel 2 × 15 · 2 Sätze'); expect([3, 6, 7, 13, 14, 19].map(perRow)).toEqual([6, 6, 7, 7, 6, 7]);
  });
});
