/** A404 (F-282, Enrico 19.12. 20:04): Medikamenten-Kacheln ohne Art, mit eigener Akzentfarbe und „Wofür“ nur aus eigenen Angaben */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import ui from '../ui/MedOnce.tsx?raw';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.activeProfile(s0)!; };
const withOk = (): D.Profile => ({ ...base(), meds: { ok: { at: 1, v: M.MED_CONSENT } } } as D.Profile);
const tile = (id: string, created: number, o: Partial<M.OnceTile> = {}): M.OnceTile => ({ id, group: 'homoe', name: `Mittel ${id}`, created, ...o });

describe('A404 Wofür an der eigenen Kachel', () => {
  it('Anlegen nimmt „Wofür“ mit Quelle mit, leer bleibt leer', () => {
    let p = M.addOnceTile(withOk(), { id: 'a', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', fuer: { text: '  Schlafstörungen ', src: 'packung' }, created: 10 });
    p = M.addOnceTile(p, { id: 'b', group: 'homoe', name: 'Avena Comp', fuer: { text: '  ', src: 'selbst' }, created: 11 });
    const [a, b] = M.tilesOfMeds(p); expect(a!.fuer).toEqual({ text: 'Schlafstörungen', src: 'packung' }); expect(b!.fuer).toBeUndefined();
  });
  it('nachtragen, ändern und leeren; Abgleich und Prüfung behalten es', () => {
    let p = M.addOnceTile(withOk(), tile('a', 10));
    p = M.setTileFuer(p, 'a', { text: 'Unruhe', src: 'beipack' }); expect(M.tilesOfMeds(p)[0]!.fuer).toEqual({ text: 'Unruhe', src: 'beipack' });
    const back = M.cleanMeds(JSON.parse(JSON.stringify(p.meds)))!; expect(back.tiles![0]!.fuer).toEqual({ text: 'Unruhe', src: 'beipack' });
    expect(M.cleanMeds({ ...p.meds, tiles: [{ ...p.meds!.tiles![0], fuer: { text: 'x', src: 'internet' } }] })!.tiles![0]!.fuer).toBeUndefined();
    p = M.setTileFuer(p, 'a', undefined); expect(M.tilesOfMeds(p)[0]!.fuer).toBeUndefined();
  });
  it('ohne Angabe an der Kachel nur vom gleichnamigen Mittel im Plan – nie geraten', () => {
    const p = { ...withOk(), meds: { ok: { at: 1, v: M.MED_CONSENT }, list: [{ id: 'm', name: 'Zopiclon', strength: '7,5 mg', dose: '1', times: [], from: '2026-12-01', created: 5, fuer: { text: 'Schlafstörungen', src: 'praxis' } }] } } as unknown as D.Profile;
    expect(M.fuerOf(p, { name: 'zopiclon', str: '7,5 mg' })).toEqual({ text: 'Schlafstörungen', src: 'praxis' });
    expect(M.fuerOf(p, { name: 'Avena Comp' })).toBeUndefined();
  });
});

describe('A404 Eigene Akzentfarbe je Mittel', () => {
  it('nebeneinander verschiedene Farben, nie Rot', () => {
    const p = { ...withOk(), meds: { ok: { at: 1, v: M.MED_CONSENT }, tiles: [tile('a', 1), tile('b', 2), tile('c', 3)] } } as D.Profile;
    const c = M.tileColors(p); expect(new Set([c.get('a'), c.get('b'), c.get('c')]).size).toBe(3);
    expect(M.TILE_COLORS).not.toContain('#e4522c'); expect(M.TILE_COLORS).not.toContain('#d3514a');
  });
  it('eine entfernte Kachel verschiebt die Farben der anderen nicht', () => {
    const p = { ...withOk(), meds: { ok: { at: 1, v: M.MED_CONSENT }, tiles: [tile('a', 1), tile('b', 2), tile('c', 3)] } } as D.Profile;
    const before = M.tileColors(p).get('c'); const q = M.dropOnceTile(p, 'b'); expect(M.tileColors(q).get('c')).toBe(before);
  });
});

describe('A404 Kachel in der Oberfläche', () => {
  it('die Art steht nicht mehr sichtbar auf der Kachel, nur im Vorlesetext', () => {
    expect(ui).not.toContain('{tileTitle(x)}{\' \'}<small className="tile__sub">');
    expect(ui).toContain('const label = `${M.onceTitle(x)}, ${groupName(x.group)}');
  });
  it('„Wofür“ nur mit Quelle und mit dem Satz, dass ES-zen nichts erklärt', () => {
    expect(ui).toContain('M.fuerOf(props.profile, x)'); expect(ui).toContain('{ASK_THERE}'); expect(ui).toContain('Woher steht das?');
  });
});
