/** A505 (Enrico 24.12. 19:01): „Letztes Mal“ gilt je Mittel, nicht über alle Mittel */
import { describe, expect, it } from 'vitest';
import * as M from './meds';
import { joinSame, lastsOf } from './medSame';

const at = 1000; let n = 0;
const once = (day: string, name: string, str?: string, dose?: string, more: Partial<M.Once> = {}): M.Once => ({ id: `o${++n}`, day, time: '08:00', group: 'erg' as M.MedGroup, name, created: at + n, ...(str ? { str } : {}), ...(dose ? { dose } : {}), ...more });
const mit = (...l: M.Once[]) => ({ meds: { ok: { at: 1, v: M.MED_CONSENT }, once: l } as M.MedArea });
const mag = { name: 'Magnesium', group: 'erg' };

describe('A505: letztes Mal desselben Mittels', () => {
  it('nur dieses Mittel, das letzte Mal zuerst, jede Verbindung aus Stärke und Menge einmal', () => {
    const p = mit(once('2026-12-20', 'Magnesium', '400 mg', '2'), once('2026-12-21', 'magnesium', '400mg', '1'), once('2026-12-22', 'Magnesium', '300 mg', '1'), once('2026-12-23', 'Magnesium 400 mg', undefined, '1'), once('2026-12-24', 'Omega-3', '1400', '1'));
    expect(lastsOf(p, mag)).toEqual([{ str: '400 mg', dose: '1', day: '2026-12-23' }, { str: '300 mg', dose: '1', day: '2026-12-22' }, { str: '400 mg', dose: '2', day: '2026-12-20' }]);
    expect(lastsOf(p, { name: 'Omega-3', group: 'erg' })).toEqual([{ str: '1400', dose: '1', day: '2026-12-24' }]);
  });
  it('„400“ und „400 mg“ stehen nicht doppelt da', () => { expect(lastsOf(mit(once('2026-12-20', 'Magnesium', '400 mg', '1'), once('2026-12-21', 'Magnesium', '400', '1')), mag)).toEqual([{ str: '400 mg', dose: '1', day: '2026-12-21' }]); });
  it('ohne Namen, ohne Angaben und ohne Einwilligung nichts', () => {
    const p = mit(once('2026-12-20', 'Magnesium')); expect(lastsOf(p, mag)).toEqual([]); expect(lastsOf(mit(once('2026-12-20', '', undefined, '1')), { name: '', group: 'erg' })).toEqual([]);
    expect(lastsOf({ meds: { once: [once('2026-12-20', 'Magnesium', '400', '1')] } }, mag)).toEqual([]);
  });
  it('beim Ändern zählt nur, was vor dem Eintrag war', () => {
    const p = mit(once('2026-12-20', 'Magnesium', '300 mg'), once('2026-12-21', 'Magnesium', '400 mg'), once('2026-12-22', 'Magnesium', '500 mg'));
    expect(lastsOf(p, mag, { day: '2026-12-21', time: '08:00' }).map((x) => x.str)).toEqual(['300 mg']);
  });
  it('Einnahmen aus dem Plan zählen mit der Stärke, die an dem Tag galt; ein zugeordneter anderer Name auch', () => {
    const p = mit(once('2026-12-20', 'Magnesium Verla', '40 mg', '3')); const list = [{ id: 'm', name: 'Magnesium', group: 'erg', strength: '400 mg', created: at }] as unknown as M.Med[];
    const q = { meds: { ...p.meds, list, takes: [{ id: 't', med: 'm', day: '2026-12-22', time: '08:00', dose: '1 Kapsel', created: at }] } };
    expect(lastsOf(q, mag)).toEqual([{ str: '400 mg', dose: '1 Kapsel', day: '2026-12-22' }]);
    const v = joinSame(q, { key: 'magnesium verla', name: 'Magnesium Verla', group: 'erg', days: [] }, { key: 'magnesium', name: 'Magnesium' }); expect(lastsOf(v, mag)).toHaveLength(2);
  });
});
