/** A398 (F-282, Selbstprüfung der Nachbesserung A397 im eingebauten Browser): Pause im Zeitraum und am Tagesziel */
import { describe, expect, it } from 'vitest';
import * as A from './aims';
import * as D from './data';
import * as R from './soll';

const T = D.dayKey(new Date());
let n = 0;
const move = (day: string, name: string, amount: number): D.Entry => ({ id: `e${n++}`, day, cat: 'bewegung', name, unit: 'min', amount, time: '10:00', created: 1 } as D.Entry);
const prof = (o: Partial<D.Profile> = {}): D.Profile => {
  const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []);
  return D.editProfile(s0, s0.active!, (p) => ({ ...p, base: { birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [] }, ...o } as D.Profile)).profiles[0]!;
};
const S = { foods: [] } as unknown as D.State;
const d = (k: number) => D.addDays(T, -k);
const week = Array.from({ length: 7 }, (_, i) => d(6 - i));

describe('A398: Pausentage im Zeitraum (Überblick Woche, Monat)', () => {
  it('Wochenziel im Schnitt ohne Pausentag, mit Hinweis', () => {
    // 30 Min. an einem der 6 Tage ohne Pause → 30 / 6 × 7 = 35
    const p = prof({ entries: [move(d(1), 'Radfahren', 30)], move: { week: { bewegung: 150 }, pause: [{ from: T, to: D.addDays(T, 1), why: 'krank' }] } });
    const r = R.ringOf(S, p, 'bewegung', week, T)!;
    expect(Math.round(r.has)).toBe(35); expect(r.note).toContain('1 Pausentag zählt nicht mit');
  });
  it('alles Pause: „Pause, zählt nicht“, kein Wort', () => {
    const p = prof({ move: { week: { bewegung: 150 }, pause: [{ from: d(10) }] } });
    const r = R.ringOf(S, p, 'bewegung', week, T)!;
    expect(r.has).toBe(0); expect(r.note).toContain('Pause, zählt nicht'); expect(r.word).toBe('');
  });
  it('ohne Pause wie bisher', () => {
    const p = prof({ entries: [move(d(1), 'Radfahren', 30)], move: { week: { bewegung: 150 } } });
    const r = R.ringOf(S, p, 'bewegung', week, T)!;
    expect(Math.round(r.has)).toBe(30); expect(r.note ?? '').not.toContain('Pause');
  });
});

describe('A398: Tagesziel am Pausentag im Kasten oben', () => {
  it('sagt „Pause, zählt nicht“ statt „noch …“', () => {
    const p = prof({ aims: { trinken: 1500 }, move: { pause: [{ from: T, why: 'krank' }] } } as Partial<D.Profile>);
    const l = A.steps(S, p, T, T).find((x) => x.aim.id === 'trinken')!;
    expect(l.left).toBe(A.PAUSE_LEFT);
  });
  it('ohne Pause „noch 1.500 ml“', () => {
    const p = prof({ aims: { trinken: 1500 } } as Partial<D.Profile>);
    expect(A.steps(S, p, T, T).find((x) => x.aim.id === 'trinken')!.left).toContain('noch');
  });
});

import * as H from './habits';
import habitsUi from '../ui/Habits.tsx?raw';
const hab = (o: Partial<H.Habit>): H.Habit => ({ id: `h${n++}`, day: T, time: '22:00', group: 'benzo', name: 'Zopiclon', created: n, ...o } as H.Habit);

describe('A398 (Enrico 19.12. 18:09): Historie und Stärke bei Gewohnheiten', () => {
  it('trennt Stärke am Ende des Namens', () => {
    expect(H.splitStr('Zopiclon 7,5 mg')).toEqual({ name: 'Zopiclon', str: '7,5 mg' });
    expect(H.splitStr('Ibuprofen 400mg')).toEqual({ name: 'Ibuprofen', str: '400mg' });
    expect(H.splitStr('Baldrian')).toEqual({ name: 'Baldrian' });
  });
  it('Historie: neueste zuerst, jedes einmal, alte Namen mit Stärke getrennt, Gruppenname zählt nicht', () => {
    const p = { habits: [hab({ day: d(3), name: 'Zopiclon 7,5 mg', dose: '1 Tablette' }), hab({ day: d(1), name: 'Zopiclon', str: '7,5 mg' }), hab({ day: d(2), name: 'Lorazepam', str: '1 mg', rx: true }), hab({ day: d(0), name: 'Schlaf- und Beruhigungsmittel' }), hab({ group: 'schmerz', name: 'Ibuprofen' })] };
    const l = H.recentOf(p, 'benzo');
    expect(l.map(H.habitTitle)).toEqual(['Zopiclon 7,5 mg', 'Lorazepam 1 mg']);
    expect(l[1]!.rx).toBe(true);
  });
  it('Stärke bleibt beim Bereinigen und im Fenster als eigenes Feld', () => {
    const l = H.cleanHabits([hab({ str: ' 7,5 mg ' })], { ok: { at: 1, v: 1 } })!;
    expect(l[0]!.str).toBe('7,5 mg');
    expect(habitsUi).toContain('Stärke (wenn du magst)');
    expect(habitsUi).toContain('Zuletzt genommen');
  });
});

import { readPlanText } from './planRead';
import trainUi from '../ui/Train.tsx?raw';
describe('A398: Plan übernehmen und Training eines Tages', () => {
  it('Kopfzeile mit nur einem Tag legt die Werte auf diesen Tag', () => {
    const r = readPlanText('Übung 5.12.\nKniebeuge 10\nLiegestütz 5', '2026-12-19');
    expect(r.days).toEqual(['2026-12-05']); expect(r.ex.map((e) => e.name)).toEqual(['Kniebeuge', 'Liegestütz']);
  });
  it('„Training gestern“ öffnet ein vorhandenes Training desselben Plans', () => {
    expect(trainUi).toContain('T.sessionsOn(p, props.day).find((x) => x.plan === view.plan)');
  });
});
