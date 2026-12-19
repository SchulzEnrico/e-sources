/** A392 (Doc A390, Rest von Stufe 1): Training im Überblick, im Bericht und in den Tabellen – wie Bewegung, nie bewertet */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as S from './stats';
import { tables } from './table';
import * as T from './training';
import { readShortcut } from './vitalLink';
import { dayIn } from './vitalRead';

const profile = (): D.Profile => D.cleanProfile({ id: 'p', name: 'Enrico', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, books: [], pages: [], rules: { name: 'x', list: [] } })!;
function withTraining(): { p: D.Profile; plan: T.Plan } {
  const a = T.newEx('Wadenheben'); const b = T.newEx('Waden dehnen', 'ok'); b.group = 'Dehnen'; const c = { ...T.newEx('Plank', 'sek'), sets: 2 };
  const plan = { ...T.newPlan(), ex: [a, b, c] };
  let p = T.putPlan(profile(), plan);
  const s = (day: string, done: (T.Done | null)[], min?: number, start?: string): T.Session => ({ id: D.newId(), day, plan: plan.id, planName: plan.name, ...(start ? { start } : {}), ...(min ? { min } : {}), done: done.filter((d): d is T.Done => !!d), created: 1 });
  p = T.putSession(p, s('2026-12-05', [T.doneOf(a, [10]), T.doneOf(b, [1])], 25, '10:00'));
  p = T.putSession(p, s('2026-12-06', [T.doneOf(a, [30]), T.doneOf(c, [30, 45])], undefined, '11:00'));
  return { p, plan };
}
const WEEK = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'];

describe('Karte „Training“', () => {
  it('steht im Überblick mit Dauer, Plänen und jeder Übung', () => {
    const { p, plan } = withTraining();
    const x = S.sections({ foods: [] }, p, WEEK).find((y) => y.id === 'training')!;
    expect(x.used).toBe(2);
    expect(x.plans).toEqual([plan.id]);
    expect(x.charts[0]!.name).toBe('Trainingsdauer am Tag');
    expect(x.charts[0]!.values).toEqual([null, null, null, null, 25, null, null]); // ohne Dauer: Lücke, nie 0
    expect(x.facts).toEqual(['Startplan: 2 Trainings', '1 Training ohne Dauer ist in den Minuten nicht enthalten.']);
    expect(x.rows.map((r) => r.lines[0])).toEqual(['10:00  Startplan, 25 Min.: Wadenheben 10 · Waden dehnen erledigt', '11:00  Startplan: Wadenheben 30 · Plank 30 · 45 s']);
  });
  it('steht nach „Aktivitäten“, ist abwählbar und bewertet nichts', () => {
    const { p } = withTraining();
    expect(S.CATEGORIES.map((c) => c.id).indexOf('training')).toBe(S.CATEGORIES.map((c) => c.id).indexOf('aktiv') + 1);
    expect(S.isOn(p, 'training')).toBe(true);
    expect(S.sections({ foods: [] }, S.toggleCat(p, 'training'), WEEK).some((y) => y.id === 'training')).toBe(false);
    const all = JSON.stringify(S.sections({ foods: [] }, p, WEEK));
    expect(all).not.toMatch(/Serie|super|toll|geschafft|übrig|zu wenig|verpasst/i);
  });
  it('steht im Bericht auch ohne Training als „nichts eingetragen“', () => {
    const x = S.sections({ foods: [] }, profile(), WEEK, (c) => c === 'training', true);
    expect(x).toEqual([expect.objectContaining({ id: 'training', empty: true, facts: ['In diesem Zeitraum nichts eingetragen.'] })]);
  });
  it('ein einzelner Tag nennt nur die Dauer', () => {
    const { p } = withTraining();
    const x = S.sections({ foods: [] }, p, ['2026-12-05']).find((y) => y.id === 'training')!;
    expect(S.dayFacts(x)).toEqual(['Trainingsdauer am Tag: 25 Min.']);
  });
  it('Notiz zum Training nur mit „Notizen“', () => {
    const { p } = withTraining(); const s = T.sessionsOf(p)[0]!;
    expect(T.trainLine({ ...s, note: 'Knie gut' }, false)).not.toContain('Knie');
    expect(T.trainLine({ ...s, note: 'Knie gut' }, true)).toContain('– Knie gut');
  });
});

describe('Tabelle und Kurve je Zeitraum', () => {
  it('zeigt nur die Tage des Zeitraums und sagt, wenn es mehr gibt', () => {
    const { p, plan } = withTraining();
    expect(T.tableOf(p, plan.id, 14, ['2026-12-06']).days).toEqual(['2026-12-06']);
    expect(T.tableOf(p, plan.id, 1).more).toBe(1);
    expect(T.pointsOf(p, T.planOf(p, plan.id)!.ex[0]!.id, ['2026-12-05']).map((x) => x.v)).toEqual([10]);
  });
});

describe('Training.csv', () => {
  it('je Übung eine Zeile mit Werten je Satz und Summe', () => {
    const { p } = withTraining();
    const t = tables({ foods: [] }, p, WEEK, (c) => S.isOn(p, c)).find((x) => x.name === 'Training.csv')!;
    const rows = t.text.replace('\ufeff', '').trim().split('\r\n');
    expect(rows[0]).toBe('Datum;Uhrzeit;Plan;Dauer (Min.);Übung;Gruppe;Zählart;Werte je Satz;Summe;kg;Band oder Hilfsmittel;Je Seite');
    expect(rows).toContain('05.12.2026;10:00;Startplan;25;Waden dehnen;Dehnen;Erledigt;erledigt;;;;');
    expect(rows).toContain('06.12.2026;11:00;Startplan;;Plank;;Sekunden;30 | 45;75;;;');
    expect(tables({ foods: [] }, p, WEEK, (c) => c !== 'training').some((x) => x.name === 'Training.csv')).toBe(false);
  });
});

describe('Werte aus Health: Tag nie raten (Enrico 19.12. 11:33)', () => {
  const T0 = '2026-12-19';
  const local = (iso: string) => { const t = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return [`${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`, `${p(t.getHours())}:${p(t.getMinutes())}`]; };
  it('Zeit mit Zeitzone wird in Ortszeit umgerechnet', () => {
    for (const z of ['2026-12-17T07:33:00Z', '2026-12-17T07:33:00+01:00', '2026-12-17 07:33:00 +0100', '2026-12-17T23:50:00-05:00'])
      expect(readShortcut(`Herzfrequenz; 101; ${z}`, T0).map((f) => [f.day, f.time])).toEqual([local(z.replace(' ', 'T').replace(' +0100', '+01:00'))]);
  });
  it('Werte mehrerer Tage behalten ihren Tag', () => {
    const l = readShortcut(['Herzfrequenz; 101; 2026-12-17T07:33:00+01:00', 'Herzfrequenz; 99; 2026-12-18T08:05:00+01:00', 'Herzfrequenz; 106; 2026-12-19T08:15:00+01:00'].join('\n'), T0);
    expect(new Set(l.map((f) => f.day)).size).toBe(3);
  });
  it('englische Datumsangaben', () => {
    expect(dayIn('Dec 17, 2026 at 07:33', T0)).toBe('2026-12-17');
    expect(dayIn('17 Dec 2026', T0)).toBe('2026-12-17');
    expect(dayIn('Oct 3', T0)).toBe('2026-10-03');
    expect(dayIn('Yesterday, 07:33', T0)).toBe('2026-12-18');
    expect(dayIn('3. Mai 2026', T0)).toBe('2026-05-03'); // deutsch weiter
    expect(dayIn('3. März', T0)).toBe('2026-03-03');
  });
  it('ohne Tag bleibt der Tag leer – das Fenster setzt nie still den geöffneten Tag ein', async () => {
    expect(readShortcut('Herzfrequenz; 101; 07:33', T0)[0]!.day).toBeUndefined();
    const ui = (await import('../ui/VitalScan.tsx?raw')).default;
    expect(ui).not.toMatch(/f\.day \?\? props\.day/);
    expect(ui).toContain('ES-zen rät ihn nicht');
  });
});
