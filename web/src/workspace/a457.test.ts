/** A457: beim Online-Prüfen von A456 gefunden – Leertaste am Desk-Rand führte auf „Ganze Fläche – hier nicht möglich“, zweimal hintereinander */
import { describe, expect, it } from 'vitest';
import { keyPick, type PlanPick, type PlanTile } from './sitePlan';
const plan = Object.values(import.meta.glob('../components/SitePlan.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;

const tiles: PlanTile[] = [
  { id: 'a', name: 'A', rect: { x: 0, y: 0, w: 0.5, h: 1 } },
  { id: 'b', name: 'B', rect: { x: 0.5, y: 0, w: 0.5, h: 1 } },
];
const edge: PlanPick = { tile: null, zone: 'left' };

describe('A457 Lageplan: Leertaste am Desk-Rand', () => {
  it('ohne ganzen Desk (Slot, Notes & Docs Desk) bleibt die Wahl am Rand stehen', () => {
    expect(keyPick(tiles, edge, ' ', false, false)).toEqual(edge);
  });
  it('schwebende Pads dürfen weiter über den ganzen Desk', () => {
    expect(keyPick(tiles, edge, ' ', false, true)).toEqual({ tile: null, zone: 'full' });
    expect(plan).toContain("e.shiftKey, kind === 'pad')");
  });
  it('auf einer Kachel heißt die Leertaste überall „ganz“', () => {
    expect(keyPick(tiles, { tile: 'a', zone: 'left' }, ' ', false, false)).toEqual({ tile: 'a', zone: 'full' });
  });
  it('ein Grund, der schon in der Lage steht, wird nicht wiederholt', () => {
    expect(plan).toContain('why && why !== label &&');
  });
});
