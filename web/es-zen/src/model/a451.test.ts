/** A451 (F-282): Die angehaltene Trainingsuhr behält ihre Zeit, „Fertig“ speichert sie als Dauer */
import { beforeEach, describe, expect, it } from 'vitest';
import * as K from './keep';
import { goOn, holdRun, putRun, readRuns, RUN_KEY, runMinutes, runMs, STALE_MS } from './trainRun';

const MIN = 60_000; const t0 = 1e12;
const run = (x: object = {}) => ({ plan: 'kraft', day: '2026-12-22', since: null, vals: {}, saved: {}, shut: [], skip: [], ...x });
const read = (x: object, now: number) => readRuns(JSON.stringify({ p: [run(x)] }), now).p![0]!;
beforeEach(() => { K.toMemory(); });

describe('A451 Trainingsuhr anhalten', () => {
  it('angehalten bleibt die Zeit stehen und zählt als Dauer', () => {
    const c = holdRun({ since: t0 }, t0 + 40 * MIN); expect(c).toEqual({ since: null, held: t0, stop: t0 + 40 * MIN });
    expect(runMs(c, t0 + 90 * MIN)).toBe(40 * MIN); expect(runMinutes(c, t0 + 90 * MIN)).toBe(40); expect(holdRun(c, t0 + 95 * MIN)).toBe(c);
  });
  it('„Weiter“ zählt ohne die Pausen, der Beginn bleibt', () => {
    let c = goOn(holdRun({ since: t0 }, t0 + 20 * MIN), t0 + 30 * MIN); expect(c).toEqual({ since: t0, off: 10 * MIN }); expect(runMs(c, t0 + 30 * MIN)).toBe(20 * MIN);
    c = goOn(holdRun(c, t0 + 45 * MIN), t0 + 50 * MIN); expect(c.since).toBe(t0); expect(runMinutes(c, t0 + 60 * MIN)).toBe(45); expect(goOn(c)).toBe(c);
  });
  it('gleich wieder angehalten war ein Versehen: keine Dauer. Laufend zählt mindestens eine Minute', () => {
    expect(runMinutes(holdRun({ since: t0 }, t0 + 5_000))).toBeUndefined(); expect(runMinutes({ since: t0 }, t0 + 5_000)).toBe(1); expect(runMinutes({ since: null })).toBeUndefined();
  });
  it('übersteht das Neuladen, auch nach Tagen: eine stehende Uhr veraltet nicht', () => {
    const c = holdRun({ since: t0, off: 5 * MIN }, t0 + 40 * MIN); putRun('p', run(c)); const got = readRuns(K.keep.get(RUN_KEY), t0 + 3 * STALE_MS).p![0]!;
    expect(got).toMatchObject({ held: t0, stop: t0 + 40 * MIN, off: 5 * MIN }); expect(got).not.toHaveProperty('from'); expect(runMinutes(got)).toBe(35);
  });
  it('vergessene Uhr: nur gelaufene Zeit zählt bis 12 Stunden', () => {
    expect(read({ since: t0, off: STALE_MS }, t0 + STALE_MS + MIN).since).toBe(t0);
    const old = read({ since: t0, off: MIN }, t0 + STALE_MS + 2 * MIN); expect(old).toMatchObject({ since: null, from: t0 }); expect(old).not.toHaveProperty('off');
  });
  it('Stand von vor A451 (ohne „stop“) und Unsinn', () => {
    const old = read({ held: t0 }, t0 + MIN); expect(runMs(old)).toBeNull(); expect(runMinutes(old)).toBeUndefined(); expect(goOn(old)).toEqual({ since: t0 });
    expect(read({ held: t0, stop: t0 - 1 }, t0 + MIN)).not.toHaveProperty('stop'); expect(read({ stop: t0 }, t0 + MIN)).not.toHaveProperty('stop');
  });
});
