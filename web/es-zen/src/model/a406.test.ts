/** A406 (F-282, Enrico 20.12. 06:13): Art einer Kachel ändern und übernehmen; verschiedene Arten haben nie dieselbe Farbe */
import { describe, expect, it } from 'vitest';
import ui from '../ui/MedOnce.tsx?raw';
import * as D from './data';
import * as M from './meds';
import * as H from './habits';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return M.agreeMeds(H.agree(D.activeProfile(s0)!)); };
const col = (p: D.Profile, id: string) => M.tileColors(p).get(id);

describe('A406 Farben', () => {
  it('jede Art hat eine andere Farbe – „Anderes Medikament“ und „Schlaf- und Beruhigungsmittel“ nie gleich', () => {
    const v = Object.values(M.GROUP_COLORS); expect(new Set(v.map((c) => c.toLowerCase())).size).toBe(v.length);
    expect(M.groupColor('med')).not.toBe(M.groupColor('benzo')); expect(M.groupColor('med')).not.toBe(M.groupColor('schmerz'));
  });
});

describe('A406 Kachel ändern', () => {
  it('Art, Name und Stärke übernehmen ändert die Kachel und ihre Farbe, nichts wird eingetragen', () => {
    let q = M.addOnceTile(base(), { id: 'z', group: 'schmerz', name: 'Zopiclon', str: '7.5', created: 1 });
    q = M.addOnceTile(q, { id: 'o', group: 'schmerz', name: 'Omega-3', str: '1400', created: 2 });
    expect(col(q, 'z')).toBe(col(q, 'o'));
    const r1 = M.editOnceTile(q, 'z', { group: 'benzo', name: ' Zopiclon ', str: '7,5 mg' }); expect(r1).not.toBe('twin'); q = r1 as D.Profile;
    q = M.editOnceTile(q, 'o', { group: 'med', name: 'Omega-3', str: '1400' }) as D.Profile;
    const z = M.tilesOfMeds(q).find((x) => x.id === 'z')!; expect([z.group, z.name, z.str]).toEqual(['benzo', 'Zopiclon', '7,5 mg']);
    expect(col(q, 'z')).toBe(M.GROUP_COLORS.benzo); expect(col(q, 'o')).toBe(M.GROUP_COLORS.med); expect(col(q, 'z')).not.toBe(col(q, 'o'));
    expect(M.onceOf(q)).toEqual([]);
  });
  it('gleiche Art mit Name und Stärke wie eine andere Kachel: bleibt, wie es ist („twin“); leerer Name ändert nichts', () => {
    let q = M.addOnceTile(base(), { id: 'a', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', created: 1 });
    q = M.addOnceTile(q, { id: 'b', group: 'schmerz', name: 'Zopiclon', str: '7,5 mg', created: 2 });
    expect(M.editOnceTile(q, 'b', { group: 'benzo', name: 'zopiclon', str: '7,5 mg' })).toBe('twin');
    expect(M.editOnceTile(q, 'b', { group: 'benzo', name: '  ' })).toBe(q);
  });
  it('noch nicht umgezogene Kachel aus „Gewohnheiten“ zieht beim Ändern um – nur diese', () => {
    const q0 = { ...base(), habitSet: { tiles: [{ id: 'h1', group: 'schmerz', name: 'Omega-3 1400' }, { id: 'h2', group: 'schmerz', name: 'Ibuprofen 400 mg' }] } } as unknown as D.Profile;
    const q = M.editOnceTile(q0, 'h1', { group: 'med', name: 'Omega-3', str: '1400' }) as D.Profile;
    expect(M.tilesOfMeds(q).map((x) => [x.id, x.group, x.name, x.str])).toEqual([['h1', 'med', 'Omega-3', '1400']]);
    expect((q as unknown as { habitSet: { tiles: { id: string }[] } }).habitSet.tiles.map((x) => x.id)).toEqual(['h2']);
  });
  it('Mittel aus dem Plan: Art ändern ist eine Korrektur ohne neuen Stand', () => {
    let q = M.putMed(base(), { id: 'm', name: 'Omega-3', dose: '1', times: ['08:00'], from: '2026-12-01', group: 'schmerz', created: 1 });
    q = M.setMedGroup(q, 'm', 'erg'); const m = M.medOf(q, 'm')!; expect(m.group).toBe('erg'); expect(m.was).toBeUndefined();
    expect(col(q, 'm')).toBe(M.GROUP_COLORS.erg);
  });
  it('Oberfläche: Knopf zum Übernehmen im Dialog und im Stift', () => {
    expect(ui).toContain("'Für die Kachel übernehmen'"); expect(ui).toContain("'Art im Plan übernehmen'"); expect(ui).toContain('kachel: x.id'); expect(ui).toContain('plan: m.id');
    expect(ui).toContain('> Übernehmen</button>'); expect(ui).toContain("'Kachel geändert ✓'");
  });
});
