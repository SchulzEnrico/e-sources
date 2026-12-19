/** A392 (Doc A390 E1–E12, Stufe 2 Teil 1): Energieziel – Rechnung mit dem Beispiel aus dem Doc, Schutzregeln, Ausnahmesituation */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as E from './energy';
import { POOL } from './pool';

const DAY = '2026-12-19';
const entry = (name: string, amount: number, unit = 'min'): D.Entry => ({ id: D.newId(), day: DAY, cat: 'bewegung', name, ref: POOL.find((x) => x.name === name)?.id, amount, unit, created: 1 } as D.Entry);
const man = (more: Partial<D.Base> = {}, entries: D.Entry[] = []) => ({ base: { birthYear: 1981, height: 180, sex: 'm' as const, activity: 'sitzend' as const, weights: [{ day: '2026-12-01', kg: 80 }], ...more }, entries });

describe('Rechnung (Beispiel aus Doc A390)', () => {
  it('Mann, 45, 180 cm, 80 kg, überwiegend sitzen, 45 Min. Spazieren = 2.537 kcal', () => {
    const n = E.needOf(man({}, [entry('Spazieren', 45)]), DAY); if (!E.isNeed(n)) throw new Error('fehlt');
    expect([n.bmr, n.base, n.moves[0]!.kcal, n.total]).toEqual([1705, 2387, 150, 2537]);
    expect(E.moveLine(n.moves[0]!)).toBe('+150 kcal durch Spazieren');
  });
  it('Frauen: − 161 statt + 5', () => expect(E.bmrOf(60, 165, 30, 'w')).toBeCloseTo(10 * 60 + 6.25 * 165 - 150 - 161));
  it('Training aus dem Plan zählt mit Krafttraining (3,5 MET), ohne Dauer nicht', () => {
    const p = { ...man(), train: { sessions: [{ id: 'a', day: DAY, plan: 'x', planName: 'Startplan', min: 30, done: [], created: 1 }, { id: 'b', day: DAY, plan: 'x', planName: 'Abendplan', done: [], created: 1 }] } };
    const n = E.needOf(p, DAY); if (!E.isNeed(n)) throw new Error('fehlt');
    expect(n.moves).toEqual([expect.objectContaining({ name: 'Training Startplan', kcal: 100, code: '02054' })]);
    expect(n.skipped).toEqual(['Training Abendplan: ohne Dauer']);
  });
  it('Alltag zählt nicht doppelt, Ruhe nicht als Bewegung, ohne Wert und ohne Minuten wird genannt', () => {
    const n = E.needOf(man({}, [entry('Hausarbeit', 60), entry('Meditation', 20), entry('Gartenarbeit', 30), entry('Radfahren', 12, 'km'), entry('Schritte am Tag', 8000, 'steps')]), DAY); if (!E.isNeed(n)) throw new Error('fehlt');
    expect(n.moves).toEqual([]); expect(n.total).toBe(n.base);
    expect(n.skipped).toEqual(['Hausarbeit: steckt schon in deiner Alltagsaktivität', 'Gartenarbeit: kein Wert im Compendium', 'Radfahren: ohne Minuten', 'Schritte am Tag: steckt schon in deiner Alltagsaktivität']);
  });
  it('fehlende Grunddaten werden genannt, nie geraten', () => {
    expect(E.needOf({ base: { weights: [] }, entries: [] }, DAY)).toEqual({ lack: ['Geburtsjahr', 'Größe', 'Gewicht', 'Geschlecht', 'Alltagsaktivität'] });
  });
  it('jede MET-Zeile gehört zu einer Aktivität im Pool und hat einen Code', () => {
    const names = new Set(POOL.filter((x) => x.cat === 'bewegung').map((x) => x.name));
    for (const [k, [m, c]] of Object.entries(E.MET)) { expect(names.has(k), k).toBe(true); expect(m).toBeGreaterThan(1); expect(c).toMatch(/^\d{5}$/); }
  });
});

describe('Schutzregeln', () => {
  it('kein Standard unter 18, schwanger und bei BMI unter 18,5', () => {
    const jung = E.needOf(man({ birthYear: 2010 }), DAY); const schw = E.needOf({ ...man(), energy: { pregnant: true } }, DAY); const unter = E.needOf(man({ weights: [{ day: DAY, kg: 55 }] }), DAY);
    expect([jung, schw, unter].map((n) => (E.isNeed(n) ? n.praxis : 'fehlt'))).toEqual(['jung', 'schwanger', 'untergewicht']);
  });
  it('eigenes Ziel nie unter dem Grundumsatz, bei Untergewicht nie unter dem Bedarf, unter 18 gar nicht', () => {
    const n = E.needOf(man(), DAY) as E.Need; expect(E.ownGoal({ ...man(), energy: { own: 1200 } }, n)).toBe(1705);
    const u = E.needOf(man({ weights: [{ day: DAY, kg: 55 }] }), DAY) as E.Need; expect(E.ownGoal({ ...man(), energy: { own: 1200 } }, u)).toBe(u.base);
    const j = E.needOf(man({ birthYear: 2010 }), DAY) as E.Need; expect(E.ownGoal({ ...man(), energy: { own: 3000 } }, j)).toBeNull();
  });
  it('Ausnahmesituation: selbst gewählt oder mehr als 5 % Verlust in 6 Monaten; nach dem Gespräch zählt nur neuer Verlust', () => {
    const w = (l: [string, number][]) => ({ base: { weights: l.map(([day, kg]) => ({ day, kg })) } });
    expect(E.haltWhy({ ...w([]), energy: { halt: DAY } }, DAY)).toBe('selbst');
    expect(E.haltWhy(w([['2026-09-01', 80], [DAY, 75.5]]), DAY)).toBe('verlust'); // 5,6 %
    expect(E.haltWhy(w([['2026-09-01', 80], [DAY, 76.5]]), DAY)).toBeNull(); // 4,4 %
    expect(E.haltWhy(w([['2026-01-01', 90], [DAY, 80]]), DAY)).toBeNull(); // älter als 6 Monate
    expect(E.haltWhy({ ...w([['2026-09-01', 80], ['2026-12-10', 75], [DAY, 75]]), energy: { talked: '2026-12-10' } }, DAY)).toBeNull();
  });
  it('Texte ohne Lob, Freibrief oder „übrig“', () => {
    expect(JSON.stringify([E.HALT_TEXT, E.REFEED_TEXT, E.PRAXIS_TEXT])).not.toMatch(/verdient|super|toll|übrig|belohn|zu viel/i);
  });
  it('A393: an – das Fenster „Energieziel“ und die Ausnahmesituation stehen', () => expect(E.ENERGY_ON).toBe(true));
  it('cleanEnergy lässt nur Gültiges durch', () => {
    expect(E.cleanEnergy({ own: 200, halt: 'gestern', count: true, x: 1 })).toEqual({ count: true });
    expect(E.cleanEnergy({})).toBeUndefined();
  });
});

describe('Abgleich und Ordner', () => {
  it('wandert im Profil mit, aber nie in den verbundenen Ordner', async () => {
    const p = D.cleanProfile({ id: 'p', name: 'E', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, books: [], pages: [], rules: { name: 'x', list: [] }, energy: { halt: DAY } })!;
    expect(p.energy).toEqual({ halt: DAY });
    const { outFile } = await import('./folderData');
    expect(outFile({ profiles: [p], foods: [] } as unknown as D.State, p, true).text).not.toContain('halt');
  });
});
