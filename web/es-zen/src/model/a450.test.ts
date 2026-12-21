/** A450 (F-282): angefangenes Training übersteht Neuladen, Räder unter „Plan ändern“ gesperrt */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetProfile, sweepOld } from './forget';
import * as K from './keep';
import * as D from './data';
import { update } from './store';
import { begun, dropRun, putRun, readRuns, RUN_KEY, runAt, runNow, runsOf, STALE_MS, type TrainRun } from './trainRun';
import type { Plan } from './training';

const train = Object.values(import.meta.glob('../ui/Train.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
const plan = (id: string): Plan => ({ id, name: id, created: 1, ex: [{ id: 'a', name: 'Sit-Ups', count: 'wdh' }] });
const P = (id: string, plans = ['kraft', 'dehnen']) => ({ id, train: { plans: plans.map(plan), sessions: [] } });
const run = (x: Partial<TrainRun> = {}) => ({ plan: 'kraft', day: '2026-12-21', since: null, vals: {}, saved: {}, shut: [], skip: [], ...x });
const val = { a: { v: [12, 10] } };
beforeEach(() => { K.toMemory(); });

describe('A450 angefangenes Training', () => {
  it('nur geöffnet zählt nicht, gespeicherte Werte überstehen das Neuladen', () => {
    putRun('p', run()); expect(K.keep.get(RUN_KEY)).toBeNull(); expect(begun(run())).toBe(false);
    const since = Date.now() - 60_000; putRun('p', run({ since, vals: val, saved: val, shut: ['a'] }));
    const again = readRuns(K.keep.get(RUN_KEY)).p![0]!; expect(again).toMatchObject({ since, vals: val, saved: val, shut: ['a'], skip: [] });
  });
  it('Lücken zwischen den Sätzen bleiben Lücken, Unsinn fällt weg', () => {
    const v: number[] = []; v[1] = 8; putRun('p', run({ vals: { a: { v } } }));
    const got = readRuns(K.keep.get(RUN_KEY)).p![0]!.vals.a!.v; expect(got[0]).toBeUndefined(); expect(got[1]).toBe(8);
    for (const t of ['kaputt', '[]', '{"p":5}', '{"p":[null,{"plan":1},{"plan":"x","day":"heute"}]}']) expect(Object.values(readRuns(t)).flat()).toEqual([]);
    expect(readRuns('{"p":[{"plan":"x","day":"2026-12-21","vals":{"a":{"v":"12"},"b":7},"shut":"a","local":{"ex":[3]}}]}').p).toMatchObject([{ vals: {}, shut: [], since: null }]);
  });
  it('vergessene Uhr bleibt nach 12 Stunden stehen, Werte und Beginn bleiben', () => {
    const now = 1e12; const t = (x: object) => readRuns(JSON.stringify({ p: [run({ saved: val, ...x })] }), now).p![0]!;
    expect(t({ since: now - STALE_MS - 1 })).toMatchObject({ since: null, from: now - STALE_MS - 1, saved: val }); expect(t({ since: now - STALE_MS + 1 }).since).toBe(now - STALE_MS + 1);
    expect(t({ held: now - STALE_MS - 1 })).not.toHaveProperty('held'); expect(t({ held: now - 5 }).held).toBe(now - 5);
  });
  it('je Person, Plan und Tag eines – ein zweites überschreibt das erste nicht', () => {
    putRun('p', run({ saved: val }), 1); putRun('p', run({ day: '2026-12-20', saved: val }), 2); putRun('p', run({ plan: 'dehnen', skip: ['a'] }), 3); putRun('q', run({ saved: val }), 4);
    expect(runsOf(P('p')).map((r) => `${r.plan} ${r.day}`)).toEqual(['dehnen 2026-12-21', 'kraft 2026-12-20', 'kraft 2026-12-21']); expect(runsOf(P('p', ['dehnen']))).toHaveLength(1);
    dropRun('p', 'kraft', '2026-12-20'); expect(runAt('p', 'kraft', '2026-12-20')).toBeUndefined(); expect(runAt('p', 'kraft', '2026-12-21')).toBeDefined();
    dropRun('p', 'kraft'); expect(runsOf(P('p')).map((r) => r.plan)).toEqual(['dehnen']); expect(runsOf(P('q'))).toHaveLength(1);
  });
  it('die Uhr zeigt nur das Training der Person, deren Profil offen ist', () => {
    const st = D.cleanState({ v: 1, active: 'p', look: 'dark', changed: 1, foods: [], profiles: ['p', 'q'].map((id) => ({ name: id, created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, ...P(id) })) });
    update(() => st); const since = Date.now(); putRun('p', run({ since })); expect(runNow()).toMatchObject({ since, plan: 'kraft' }); expect(runNow()).toBe(runNow());
    update((s) => ({ ...s, active: 'q' })); expect(runNow()).toBeNull();
  });
  it('mit dem Profil verschwindet auch das angefangene Training', () => {
    putRun('p', run({ saved: val })); putRun('q', run({ saved: val })); forgetProfile('p'); expect(Object.keys(JSON.parse(K.keep.get(RUN_KEY)!))).toEqual(['q']); sweepOld(['x']); expect(K.keep.get(RUN_KEY)).toBeNull();
  });
  it('kein Platz: das Training läuft im Arbeitsspeicher weiter', () => {
    const f = vi.spyOn(K.keep, 'set').mockImplementation(() => { throw new Error('voll'); }); putRun('p', run({ saved: val })); f.mockRestore(); expect(runAt('p', 'kraft', '2026-12-21')?.saved).toEqual(val);
  });
});
describe('A450 Räder im Training und unter „Plan ändern“', () => { it('sind alle gesperrt', () => { expect(train.match(/<Wheel /g)!.length).toBe(6); expect(train.match(/<Wheel guard /g)!.length).toBe(6); }); });
