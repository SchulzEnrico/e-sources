import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as H from './habits';
import * as S from './stats';

const T = '2026-12-18';
const base = () => { const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.activeProfile(s)!; };
const med = (id: string, day: string, o: Partial<H.Habit> = {}): H.Habit => ({ id, day, time: '08:00', group: 'med', name: 'Ramipril', dose: '5 mg', rx: true, created: 1, ...o } as H.Habit);

describe('A373 ES-zen: Bericht zum Mitnehmen in die Praxis', () => {
  const days = S.daysOf({ span: 'w' }, T);
  const gewohn = (habits: H.Habit[]) => { const p = { ...S.toggleCat(H.agree(base()), 'gewohn'), habits }; return S.sections({ foods: [] }, p, days, (c) => S.inReport(p, c), true).find((x) => x.id === 'gewohn')!; };
  it('Medikamente stehen mit Namen und Menge in der Zusammenfassung', () => {
    const g = gewohn([med('a', T), med('b', D.addDays(T, -1)), med('c', T, { name: 'Ibuprofen', group: 'schmerz', dose: '400 mg', rx: undefined })]);
    expect(g.facts).toContain('Ramipril (Anderes Medikament), 5 mg, ärztlich verordnet: an 2 von 7 Tagen');
    expect(g.facts).toContain('Ibuprofen (Schmerzmittel), 400 mg: an 1 von 7 Tagen');
    expect(g.facts.some((f) => f.startsWith('Anderes Medikament:'))).toBe(false);
  });
  it('Verschiedene Mengen: keine Menge in der Zusammenfassung, Tag für Tag nennt sie', () => {
    const g = gewohn([med('a', T), med('b', D.addDays(T, -1), { dose: '10 mg' })]);
    expect(g.facts).toContain('Ramipril (Anderes Medikament), ärztlich verordnet: an 2 von 7 Tagen');
    expect(g.rows.flatMap((r) => r.lines).join()).toMatch(/10 mg/);
  });
  it('Körperwerte mit Schnitt, Energie in ganzen kcal', () => {
    const p = { ...base(), vitals: [{ id: 'v1', day: T, time: '08:00', kind: 'rr', when: 'in Ruhe', v: 130, v2: 80, created: 1 }, { id: 'v2', day: D.addDays(T, -1), time: '08:00', kind: 'rr', when: 'in Ruhe', v: 133, v2: 85, created: 2 }] } as D.Profile;
    const k = S.sections({ foods: [] }, p, days).find((x) => x.id === 'koerper')!;
    expect(k.facts[0]).toBe('Blutdruck in Ruhe: 130 bis 133 zu 80 bis 85 mmHg (2 Messungen, im Schnitt 131,5 zu 82,5)'.replace('131,5', '132').replace('82,5', '83'));
    expect(S.nutText({ sum: { kcal: 243.6, fett: 4.14 }, missing: 0, total: 1, extra: [] })).toBe('Energie 244 kcal · Fett 4,1 g');
  });
});
