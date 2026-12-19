import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as S from './stats';
import * as H from './habits';

const T = '2026-12-18';
const base = () => { const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.activeProfile(s)!; };

describe('A372 ES-zen: Bericht – Gewähltes steht immer da', () => {
  it('Ohne Einträge: gewählte Bereiche mit „nichts eingetragen“, nur im Bericht', () => {
    const p = base(); const days = S.daysOf({ span: 'w' }, T);
    expect(S.sections({ foods: [] }, p, days)).toEqual([]); // der Überblick bleibt, wie er war
    const l = S.sections({ foods: [] }, p, days, (c) => S.inReport(p, c), true);
    expect(l.map((x) => x.id)).toEqual(['essen', 'trinken', 'naehr', 'gewicht', 'koerper', 'aktiv', 'training', 'medi', 'befinden', 'schlaf', 'arbeit']);
    expect(l.every((x) => x.empty && x.facts[0] === 'In diesem Zeitraum nichts eingetragen.')).toBe(true);
    expect(S.sections({ foods: [] }, p, [T], (c) => S.inReport(p, c), true)[0]!.facts).toEqual(['An diesem Tag nichts eingetragen.']);
  });
  it('Gewohnheiten ab Werk aus; gewählt ohne Einwilligung: „nicht eingerichtet“', () => {
    const p = base(); expect(S.inReport(p, 'gewohn')).toBe(false); expect(S.isOn(p, 'gewohn')).toBe(false);
    const q = S.toggleCat(p, 'gewohn'); expect(S.inReport(q, 'gewohn')).toBe(true);
    const g = S.sections({ foods: [] }, q, [T], (c) => S.inReport(q, c), true).find((x) => x.id === 'gewohn')!;
    expect(g.facts).toEqual(['In ES-zen nicht eingerichtet, deshalb gibt es dazu keine Angaben.']);
  });
  it('Medikamente und Gewohnheiten einzeln, auch ohne Eintrag', () => {
    const c = S.habitChoices();
    expect(c.meds.map((x) => x.name)).toContain('Schmerzmittel'); expect(c.meds.map((x) => x.name)).toContain('Nasenspray');
    expect(c.rest.map((x) => x.id)).toEqual(expect.arrayContaining(['alk', 'nik', 'tests']));
    expect(c.rest.some((x) => x.id === 'schmerz')).toBe(false);
  });
  it('Ein Bereich mit Einträgen bleibt, wie er war; abgewählt fehlt er', () => {
    let s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); const id = s.active!;
    s = D.editProfile(s, id, (x) => ({ ...x, entries: [{ id: 'e1', day: T, cat: 'essen', name: 'Brot', unit: 'sch', amount: 1, time: '08:00', created: 1 }] }));
    const p = D.activeProfile(s)!; const l = S.sections(s, p, [T], (c) => S.inReport(p, c), true);
    expect(l[0]!.id).toBe('essen'); expect(l[0]!.empty).toBeUndefined();
    const q = S.toggleCat(p, 'trinken'); expect(S.sections(s, q, [T], (c) => S.inReport(q, c), true).some((x) => x.id === 'trinken')).toBe(false);
  });
  it('Mit Einwilligung: Bier steht da, Medikamente ohne Eintrag werden genannt', () => {
    const p0 = S.toggleCat(H.agree(base()), 'gewohn');
    const bier: H.Habit = { id: 'b1', day: T, time: '20:00', group: 'alk', name: 'Bier', n: 1, ml: 330, vol: 5, created: 1 };
    const p = { ...p0, habits: [bier] };
    const g = S.sections({ foods: [] }, p, [T], (c) => S.inReport(p, c), true).find((x) => x.id === 'gewohn')!;
    expect(g.empty).toBeUndefined(); expect(g.rows[0]!.lines.join()).toMatch(/Bier/);
    expect(g.facts.find((f) => f.startsWith('Medikamente ohne Eintrag:'))).toMatch(/Schmerzmittel.*Nasenspray/);
    expect(g.facts.find((f) => f.startsWith('Ohne Eintrag:'))).not.toMatch(/Alkohol/);
    const leer = S.sections({ foods: [] }, p0, [T], (c) => S.inReport(p0, c), true).find((x) => x.id === 'gewohn')!;
    expect(leer.empty).toBe(true); expect(leer.facts[0]).toBe('An diesem Tag nichts eingetragen.'); expect(leer.facts[1]).toMatch(/^Medikamente ohne Eintrag/);
    // ohne die Ansicht für den Bericht bleibt der Überblick ohne diese Zeilen
    expect(S.sections({ foods: [] }, p, [T], (c) => S.inReport(p, c)).find((x) => x.id === 'gewohn')!.facts.some((f) => f.includes('ohne Eintrag'))).toBe(false);
  });
});
