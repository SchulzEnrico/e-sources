/** A459: Der Lageplan ging auf „rechts von …“ auf, auch wenn der Platz dort zu klein war – Enter tat dann nichts */
import { describe, expect, it } from 'vitest';
import { firstFree, type PlanPick, type PlanTile } from './sitePlan';
const plan = Object.values(import.meta.glob('../components/SitePlan.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;

const tiles: PlanTile[] = [
  { id: 'a', name: 'A', rect: { x: 0, y: 0, w: 0.25, h: 1 } },
  { id: 'b', name: 'B', rect: { x: 0.25, y: 0, w: 0.25, h: 1 } },
  { id: 'c', name: 'C', rect: { x: 0.5, y: 0, w: 0.5, h: 1 } },
];
const start: PlanPick = { tile: 'a', zone: 'right' };
const only = (...ok: PlanPick[]) => (p: PlanPick) => (ok.some((o) => o.tile === p.tile && o.zone === p.zone) ? null : 'zu klein');

describe('A459 Lageplan beginnt auf einem möglichen Platz', () => {
  it('die Wunschlage bleibt, wenn sie geht', () => {
    expect(firstFree(tiles, start, () => null)).toEqual(start);
    expect(firstFree(tiles, start)).toEqual(start);
  });
  it('zuerst eine andere Seite derselben Kachel', () => {
    expect(firstFree(tiles, start, only({ tile: 'a', zone: 'bottom' }, { tile: 'b', zone: 'right' }))).toEqual({ tile: 'a', zone: 'bottom' });
  });
  it('dann die nächste Kachel, nicht die erste in der Liste', () => {
    const from: PlanPick = { tile: 'c', zone: 'right' };
    expect(firstFree(tiles, from, only({ tile: 'a', zone: 'right' }, { tile: 'b', zone: 'left' }))).toEqual({ tile: 'b', zone: 'left' });
  });
  it('dann der Desk-Rand, Stapeln erst zuletzt', () => {
    expect(firstFree(tiles, start, only({ tile: 'a', zone: 'full' }, { tile: null, zone: 'top' }))).toEqual({ tile: null, zone: 'top' });
    expect(firstFree(tiles, start, only({ tile: 'b', zone: 'full' }))).toEqual({ tile: 'b', zone: 'full' });
  });
  it('geht nichts, bleibt die Wunschlage mit ihrem Grund', () => {
    expect(firstFree(tiles, start, () => 'voll')).toEqual(start);
  });
  it('ohne Kachel beginnt er am Desk-Rand', () => {
    expect(firstFree([], { tile: null, zone: 'right' }, only({ tile: null, zone: 'bottom' }))).toEqual({ tile: null, zone: 'bottom' });
  });
  it('gilt im Bauteil und damit überall', () => {
    expect(plan).toContain('P.firstFree(tiles, props.start, props.blocked)');
  });
});
