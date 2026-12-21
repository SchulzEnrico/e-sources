/** A444 (F-282): Bleibt beim Anpassen eine Stärke stehen, die die Kachel nicht hat, sagt die Zeile das auch. */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as T from './tidy';

const at = Date.parse('2026-12-01T10:00:00Z');
const once = (id: string, name: string, str?: string) => ({ id, day: '2026-12-17', time: '20:30', group: 'med', name, ...(str ? { str } : {}), created: at });
const state = (l: object[], strength?: string): D.State => D.cleanState({ v: 1, active: 'p1', look: 'dark', changed: 1, foods: [], profiles: [{ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, meds: { ok: { at, v: 4 }, list: [{ id: 'l', name: 'Lasea', dose: '1', times: [], need: true, from: '2026-12-20', created: at, group: 'med', ...(strength ? { strength } : {}) }], once: l } }] } as never);

describe('A444 Stärke bleibt sichtbar', () => {
  it('Kachel ohne Stärke: Die Zeile nennt den Namen mit der alten Stärke, und so steht es danach auch da', () => {
    const s = state([once('1', 'Lasea', '80mg')]); const r = T.rowsOf(s, s.profiles[0]!)[0]!;
    expect(r).toMatchObject({ sure: true, name: 'Lasea 80mg', keeps: 'Lasea 80mg' });
    expect(T.tidy(s, 'p1', { [r.key]: r.to!.key })!.state.profiles[0]!.meds!.once![0]).toMatchObject({ name: 'Lasea', str: '80mg' });
  });
  it('Kachel mit Stärke: ihr Name gilt, `keeps` fehlt', () => { const s = state([once('1', 'Lasea')], '80 mg'); expect(T.rowsOf(s, s.profiles[0]!)[0]!.keeps).toBeUndefined(); });
});
