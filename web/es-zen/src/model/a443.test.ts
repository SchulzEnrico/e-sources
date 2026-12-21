/** A443 (F-282): Eintrag heißt wie die Kachel, bringt aber nichts mit – Rest aus A441; Abschluss im Fenster; gemeinsame Schriftgröße. */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as T from './tidy';
import { POOL } from './pool';

const at = Date.parse('2026-12-01T10:00:00Z'); const item = POOL.find((x) => x.name === 'Kaffee, schwarz')!; const cup = item.units[0]!;
const milk = [{ name: 'Oatly', ref: 'oat', part: 10 }];
const e = (id: string, day: string, x: Partial<D.Entry> = {}): D.Entry => ({ id, day: `2026-12-${day}`, cat: 'trinken', name: 'Kaffee mit Oatly', ref: item.id, unit: cup, amount: 2, time: '08:00', created: at, ...x });
const tile: D.Tile = { id: 't', cat: 'trinken', name: 'Kaffee mit Oatly', ref: item.id, units: [cup, 'ml'], use: { unit: cup, amount: 1, adds: milk } };
const oat: D.Food = { id: 'oat', name: 'Oatly', cat: 'trinken', base: 'ml', per100: { kcal: { v: 60 } }, created: at };
const state = (entries: D.Entry[], t: D.Tile = tile): D.State => D.cleanState({ v: 1, active: 'p1', look: 'dark', changed: 1, foods: [oat], profiles: [{ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [t], entries, notes: {} }] });
const P = (s: D.State) => s.profiles[0]!; const rows = (s: D.State) => T.rowsOf(s, P(s)).filter((r) => !r.key.startsWith('f|')); // „Oatly“ als Produkt ohne Eintrag ist hier egal

describe('A443 „Kaffee mit Oatly“ ohne „Dazu“', () => {
  const s = state([e('1', '15'), e('2', '16', { adds: milk })]);
  it('fragt nur nach dem Tag, an dem nichts dabei steht; Vorschlag ist der schwarze', () => {
    const r = rows(s); expect(r).toHaveLength(1); expect(r[0]).toMatchObject({ days: ['2026-12-15'], to: { name: 'Kaffee, schwarz' } }); expect(r[0]!.sure).toBeUndefined(); expect(r[0]!.goals.map((g) => g.name)).toEqual(['Kaffee, schwarz', 'Kaffee mit Oatly']); expect(r[0]!.note).toContain('steht nichts');
  });
  it('schwarz: Name zurück, Tag und Menge bleiben, und die Gegenfrage bleibt aus', () => {
    const r = rows(s)[0]!; const n = T.tidy(s, 'p1', { [r.key]: r.to!.key })!; expect(P(n.state).entries.map((x) => [x.name, x.amount, x.adds?.length ?? 0])).toEqual([['Kaffee, schwarz', 2, 0], ['Kaffee mit Oatly', 2, 1]]); expect(n.snap.n).toBe(1);
    const next = rows(n.state); expect(next).toHaveLength(1); expect(T.leftKey(next[0]!)).toBe(T.leftAfter(r, r.to!.key)); expect(P(T.untidy(n.state, n.snap)).entries[0]!.name).toBe('Kaffee mit Oatly');
  });
  it('mit Oatly: „Dazu“ kommt dazu, danach ist Ruhe', () => {
    const r = rows(s)[0]!; const n = T.tidy(s, 'p1', { [r.key]: 't:t' })!.state; expect(P(n).entries[0]!.adds).toEqual(milk); expect(rows(n)).toEqual([]); expect(T.leftAfter(r, 't:t')).toBeNull();
  });
  it('ohne Antwort bleibt alles; eine Kachel ohne „Dazu“ oder mit dem Namen aus der Liste fragt nicht', () => {
    expect(T.tidy(s, 'p1', {})).toBeNull(); expect(rows(state([e('1', '15')], { ...tile, use: undefined }))).toEqual([]);
    expect(rows(state([e('1', '15', { name: item.name })], { ...tile, name: item.name }))).toEqual([]);
  });
});
