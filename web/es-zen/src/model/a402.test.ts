/** A402 (F-282, Enrico 19.12. 19:15/19:16): eigene Medikamenten-Kachel anlegen, „So oft genommen“ nur im Überblick und abschaltbar */
import { describe, expect, it } from 'vitest';
import page from '../ui/MedOnce.tsx?raw';
import report from '../ui/ReportSheet.tsx?raw';
import * as D from './data';
import * as M from './meds';
import * as H from './habits';
import * as T from './tips';
import * as G from './guide';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.activeProfile(s0)!; };
const once = (id: string, day: string, group: M.MedGroup, name: string, o: Partial<M.Once> = {}): M.Once => ({ id, day, time: '22:00', group, name, created: 1000, ...o });
const T0 = '2026-12-19';

describe('A402 Eigene Kachel im Bereich Medikamente', () => {
  it('anlegen nur mit Einwilligung, gleicher Name mit Stärke je Art nur einmal', () => {
    const p = base();
    expect(M.tilesOfMeds(M.addOnceTile(p, { id: 'k0', group: 'benzo', name: 'Zopiclon', created: 1 }))).toEqual([]);
    let q = M.agreeMeds(H.agree(p));
    q = M.addOnceTile(q, { id: 'k1', group: 'benzo', name: ' Zopiclon ', str: '7,5 mg', created: 1 });
    q = M.addOnceTile(q, { id: 'k2', group: 'benzo', name: 'zopiclon', str: '7,5 mg', created: 2 });
    q = M.addOnceTile(q, { id: 'k3', group: 'benzo', name: '', created: 3 });
    expect(M.tilesOfMeds(q).map((x) => [x.id, x.name, x.str])).toEqual([['k1', 'Zopiclon', '7,5 mg']]);
    q = M.dropOnceTile(q, 'k1'); expect(M.tilesOfMeds(q)).toEqual([]);
    q = M.addOnceTile(q, { id: 'k4', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', created: 4 }); expect(M.tilesOfMeds(q).map((x) => x.id)).toEqual(['k4']);
  });
  it('schon Eingetragenes ohne Kachel zum Antippen – nie zweimal tippen, auch wenn aus „Zuletzt genommen“ entfernt', () => {
    let q = M.agreeMeds(H.agree(base()));
    q = M.putOnce(q, once('o1', T0, 'benzo', 'Zopiclon', { str: '7,5 mg' })); q = M.putOnce(q, once('o2', '2026-12-18', 'benzo', 'Lorazepam', { str: '1 mg' }));
    q = M.putOnce(q, once('o3', T0, 'schmerz', 'Ibuprofen', { str: '400 mg' }));
    q = M.hideOnceRecent(q, 'benzo', 'Lorazepam 1 mg');
    expect(M.untiledOnce(q, 'benzo')).toEqual([{ name: 'Zopiclon', str: '7,5 mg' }, { name: 'Lorazepam', str: '1 mg' }]);
    q = M.addOnceTile(q, { id: 'k', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', created: 1 });
    expect(M.untiledOnce(q, 'benzo')).toEqual([{ name: 'Lorazepam', str: '1 mg' }]);
  });
  it('Seite: „Eigene Kachel anlegen“ da, „So oft genommen“ nicht mehr auf der Seite', () => {
    expect(page).toContain('<MedOwnTile profile={p} />');
    const tiles = page.slice(page.indexOf('export function MedTiles'), page.indexOf('function MedOwnTile'));
    expect(tiles).not.toContain('<MedRates');
  });
});

describe('A402 „So oft genommen“ abschaltbar', () => {
  it('eigener Schalter, bleibt beim Säubern, Karte fragt ihn ab und hat „Ausblenden“', () => {
    expect(T.SWITCHES.map((x) => x.id)).toContain('medrates');
    let p = base(); expect(T.tipOn(p, 'medrates')).toBe(true);
    p = T.switchTip(p, 'medrates', false); expect(T.tipOn(p, 'medrates')).toBe(false); expect(T.cleanTips(p.tips)?.off).toEqual(['medrates']);
    expect(page).toContain("!T.tipOn(p, 'medrates')"); expect(page).toContain("T.switchTip(y, 'medrates', false)");
  });
  it('Hilfe: Karte nur im Überblick; Bericht nennt Medikamente bei „ab Werk nicht dabei“', () => {
    expect(G.TOPICS.find((x) => x.id === 'me-rate')?.in).toEqual(['p:over']);
    expect(report).toContain('Medikamente, Notizen, Workbooks, Gewohnheiten, Fragebögen und „Was mir guttut“ sind ab Werk nicht dabei');
  });
});
