/** A425 (F-282, Doc A424b O1–O12): „Oft genutzt“ – Reiter, Anheften, gemeinsame Zählung, Schutz der roten Arten */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import oftenUi from '../ui/Often.tsx?raw';
import * as D from './data';
import * as M from './meds';
import * as H from './habits';
import * as O from './often';
import { fromCells, toCells } from './merge';

const T0 = '2026-12-20';
const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return M.agreeMeds(H.agree(D.activeProfile(s0)!)); };
const tile = (id: string, cat: D.Tile['cat'], name: string): D.Tile => ({ id, cat, name, units: ['st'] });
const entry = (id: string, day: string, cat: D.Tile['cat'], name: string): D.Entry => ({ id, day, time: '08:00', cat, name, amount: 1, unit: 'st', created: 1 } as D.Entry);
const once = (id: string, day: string, group: M.MedGroup, name: string): M.Once => ({ id, day, time: '08:00', group, name, created: 1000 });
const withTiles = (p: D.Profile, t: D.Tile[], e: D.Entry[]): D.Profile => ({ ...p, tiles: [...p.tiles, ...t], entries: [...p.entries, ...e] });

describe('A425 Oft genutzt', () => {
  it('O1/O5: Angeheftete zuerst, am meisten benutzt oben (A435), darunter nach Einträgen der letzten 30 Tage', () => {
    let p = withTiles(base(), [tile('k', 'trinken', 'Kaffee'), tile('b', 'essen', 'Brot'), tile('a', 'essen', 'Apfel')], [entry('1', T0, 'trinken', 'Kaffee'), entry('2', '2026-12-19', 'trinken', 'Kaffee'), entry('3', T0, 'essen', 'Brot'), entry('4', '2026-10-01', 'essen', 'Apfel')]);
    let o = O.oftenOf(p, T0);
    expect(o.auto.map((x) => x.key)).toEqual(['t:k', 't:b']); // Apfel nur vor 30 Tagen → nicht von selbst
    p = O.pin(p, 't:a'); p = O.pin(p, 't:b');
    o = O.oftenOf(p, T0);
    expect(o.pinned.map((x) => x.key)).toEqual(['t:b', 't:a']); // Brot diesen Monat, Apfel nur vor 30 Tagen – obwohl Apfel zuerst angeheftet wurde
    expect(o.auto.map((x) => x.key)).toEqual(['t:k']);
    p = { ...p, entries: [...p.entries, ...['5', '6'].map((id) => entry(id, T0, 'essen', 'Apfel'))] };
    expect(O.oftenOf(p, T0).pinned.map((x) => x.key)).toEqual(['t:a', 't:b']);
  });
  it('O7: höchstens 12 von selbst, Angeheftete zusätzlich', () => {
    const t = Array.from({ length: 15 }, (_, i) => tile(`x${i}`, 'essen', `Ding ${i}`));
    let p = withTiles(base(), t, t.map((x, i) => entry(`e${i}`, T0, 'essen', x.name)));
    p = O.pin(p, 't:x14');
    const o = O.oftenOf(p, T0);
    expect(o.auto).toHaveLength(O.AUTO_MAX); expect(o.pinned).toHaveLength(1);
  });
  it('O4: rote Medikamenten-Arten und Drogen nie von selbst, angeheftet schon', () => {
    let p = base();
    p = M.addOnceTile(p, { id: 'z', group: 'benzo', name: 'Zopiclon', created: 1 }); p = M.addOnceTile(p, { id: 'm', group: 'erg', name: 'Magnesium', created: 1 });
    p = M.putOnce(p, once('1', T0, 'benzo', 'Zopiclon')); p = M.putOnce(p, once('2', T0, 'erg', 'Magnesium'));
    expect(O.oftenOf(p, T0).auto.map((x) => x.key)).toEqual(['m:m']);
    expect(O.oftenOf(O.pin(p, 'm:z'), T0).pinned.map((x) => x.key)).toEqual(['m:z']);
    expect(O.NEVER_AUTO_HABITS).toEqual(['ghb', 'droge']);
    for (const g of M.RED_GROUPS) expect(O.itemsOf(M.addOnceTile(base(), { id: 'r', group: g, name: 'Rot', created: 1 }), T0).find((x) => x.key === 'm:r')?.never).toBe(true);
  });
  it('O3/O12: ohne Einwilligung keine Medikamente, auch nicht angeheftet', () => {
    let p = M.addOnceTile(base(), { id: 'm', group: 'erg', name: 'Magnesium', created: 1 }); p = O.pin(p, 'm:m');
    expect(O.oftenOf(p, T0).pinned).toHaveLength(1);
    const off = { ...p, meds: { ...p.meds, ok: undefined } } as D.Profile;
    expect(O.oftenOf(off, T0).pinned).toHaveLength(0);
  });
  it('O10: „Hier nicht zeigen“ und wieder zeigen; Anheften zeigt wieder', () => {
    let p = withTiles(base(), [tile('k', 'trinken', 'Kaffee')], [entry('1', T0, 'trinken', 'Kaffee')]);
    p = O.hideHere(p, 't:k'); expect(O.oftenOf(p, T0).auto).toHaveLength(0); expect(O.oftenOf(p, T0).hidden.map((x) => x.key)).toEqual(['t:k']);
    expect(O.oftenOf(O.showHere(p, 't:k'), T0).auto).toHaveLength(1);
    expect(O.isHidden(O.pin(p, 't:k'), 't:k')).toBe(false);
  });
  it('Medikamente zählen wie A423 (eine gemeinsame Rechnung)', () => {
    expect(O.useCompare).toBe(M.useCompare); expect(O.counter).toBe(M.useCounter);
  });
  it('Prüfung beim Laden, Abgleich und Datei', () => {
    expect(O.cleanOften({ pins: ['t:a', 't:a', 'x:böse', 5, 'h:b'], hide: ['t:a', 'v:puls'], changed: 3 })).toEqual({ pins: ['t:a', 'h:b'], hide: ['v:puls'], changed: 3 });
    expect(O.cleanOften('nein')).toBeUndefined();
    const p = O.pin(withTiles(base(), [tile('k', 'trinken', 'Kaffee')], []), 't:k');
    const back = fromCells(p, toCells(p, [])).profile;
    expect(back.often?.pins).toEqual(['t:k']);
    expect(D.cleanProfile(JSON.parse(JSON.stringify(p)))?.often?.pins).toEqual(['t:k']);
  });
  it('O11: keine Zahlen im Fenster; Reiter mit Alt/⌥+O; Schnelleintrag führt zurück', () => {
    expect(oftenUi).not.toMatch(/use\.(n|all)\b/);
    expect(oftenUi).toContain('Alt/⌥+O');
    expect(app).toContain('OFTEN_KEY'); expect(app).toContain("setOpen({ kind: 'often', said: oftenRet })");
  });
  it('Enrico 18:28: Medikamenten-Plan steht in „Oft genutzt“, nicht mehr in der Tagesansicht; Genommenes bleibt als Zeile', () => {
    expect(app).toContain('plan={<MedDay'); expect(app).not.toMatch(/\n\s*<MedDay profile/);
    expect(app).toContain("'k' in r ? <li key={r.k.id}");
    let p = base(); p = M.putMed(p, { id: 'pm', name: 'Magnesium', dose: '1', times: ['19:00'], from: '2026-12-01', created: 1 } as M.Med);
    p = M.takeMed(p, { id: 't1', med: 'pm', day: T0, time: '17:27', slot: '19:00', created: 1 });
    expect(O.oftenOf(p, T0).auto.map((x) => x.key)).not.toContain('p:pm');
    expect(O.oftenOf(O.pin(p, 'p:pm'), T0).pinned.map((x) => x.key)).toEqual(['p:pm']);
  });
});

import { POOL, searchPool } from './pool';
describe('A425 Suche: kurze Wörter nie mittendrin', () => {
  it('„Ei“ findet weder Feige noch Grießbrei; „Gin“ nicht Aubergine; Wachteleier bleiben', () => {
    const n = searchPool(POOL, 'Ei').map((x) => x.name);
    expect(n[0]).toBe('Ei'); expect(n).not.toContain('Feige'); expect(n).not.toContain('Grießbrei');
    expect(searchPool(POOL, 'Gin').map((x) => x.name)).not.toContain('Aubergine');
    expect(searchPool([{ name: 'Wachteleier', group: '' }, { name: 'Feige', group: '' }], 'Ei').map((x) => x.name)).toEqual(['Wachteleier']);
  });
});
