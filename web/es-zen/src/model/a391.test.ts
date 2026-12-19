/** A391 (Doc A390 P1–P11): Trainingspläne – Modell, Abgleich, „Plan übernehmen“ mit Enricos Blatt als erstem Prüffall */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import { fromCells, mergeSides, toCells } from './merge';
import { bandIn, csvRows, dayOf, planFile, readPlanAny, readPlanCsv, readPlanFile, readPlanText, takeDraft } from './planRead';
import * as T from './training';

const TODAY = '2026-12-19';
/** So liest die Texterkennung das Blatt vom 5./6.12. (Foto „2026-12-05_Trainingsplan_Foto.jpg“), mit typischem Rauschen */
const SHEET = `Nr Übung 5.12. 6.12. 7.12. 8.12. 9.12. 10.12. 11.1
1 Wadenheben 10 30
2 Squats Kniebeuge 10 . 25
3 Rumänische Squats 0 15
4 Sidekicks mit Band (grau) 5 15
5 Liegestütz | 5 10
6 Pull-ups (Bizeps) rotes Band 10 20
7 Seitenheben 10 20
8 Frontheben 10 20
9 Sit-Ups 10 25
10 Sit-Ups reverse 0 8
11 Good Mornings 0 15
12 Abduktoren 10 0
13 Spiderman Kickbacks 10 0
14 YWTI Rückenstrecker 1 0
15
16
17
18
Waden dehnen 0 x
Rücken dehnen 0 x
Schultern dehnen 0 x
76 75`;
const WANT: [string, number | null, number | null][] = [
  ['Wadenheben', 10, 30], ['Squats Kniebeuge', 10, 25], ['Rumänische Squats', null, 15], ['Sidekicks mit Band (grau)', 5, 15], ['Liegestütz', 5, 10],
  ['Pull-ups (Bizeps) rotes Band', 10, 20], ['Seitenheben', 10, 20], ['Frontheben', 10, 20], ['Sit-Ups', 10, 25], ['Sit-Ups reverse', null, 8],
  ['Good Mornings', null, 15], ['Abduktoren', 10, null], ['Spiderman Kickbacks', 10, null], ['YWTI Rückenstrecker', 1, null],
];
const profile = (): D.Profile => D.cleanProfile({ id: 'p', name: 'Enrico', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, books: [], pages: [], rules: { name: 'x', list: [] } })!;

describe('Plan übernehmen: Enricos Blatt', () => {
  const d = readPlanText(SHEET, TODAY);
  it('liest 14 Übungen und 3 Dehnungen mit beiden Tagen', () => {
    expect(d.days).toEqual(['2026-12-05', '2026-12-06']);
    expect(d.ex).toHaveLength(17);
    WANT.forEach(([name, a, b], i) => {
      const e = d.ex[i]!; expect(e.name).toBe(name); expect(e.count).toBe('wdh'); expect(e.unsure).toBeUndefined();
      expect(e.cells.map((c) => (c && c !== 'ok' ? c.v[0] : null))).toEqual([a, b]);
    });
    for (const e of d.ex.slice(14)) { expect(e.count).toBe('ok'); expect(e.group).toBe('Dehnen'); expect(e.cells).toEqual([null, 'ok']); }
    expect(d.ex.slice(14).map((e) => e.name)).toEqual(['Waden dehnen', 'Rücken dehnen', 'Schultern dehnen']);
  });
  it('übernimmt 76/75 nicht (P9 offen) und nennt es', () => { expect(d.left).toEqual(['76 75']); expect(d.ex.some((e) => /76|75/.test(e.name))).toBe(false); });
  it('erkennt Bänder als Vorschlag, der Name bleibt', () => {
    expect(d.ex[3]!.band).toBe('Band grau'); expect(d.ex[5]!.band).toBe('rotes Band'); expect(bandIn('Liegestütz')).toBeUndefined();
  });
  it('wird ein Plan mit zwei Trainings, Abschrift am Training', () => {
    const r = takeDraft(profile(), d, { name: 'Startplan', days: true });
    expect(r.added).toBe(2);
    const plan = T.planOf(r.profile, r.plan)!; expect(plan.ex).toHaveLength(17); expect(plan.name).toBe('Startplan');
    const [a, b] = T.sessionsOf(r.profile); expect(a!.day).toBe('2026-12-05'); expect(a!.done).toHaveLength(11); expect(b!.done).toHaveLength(14);
    expect(b!.done.find((x) => x.name === 'Rücken dehnen')).toMatchObject({ count: 'ok', v: [1], group: 'Dehnen' });
    // Noch einmal laden schadet nicht: schon eingetragen
    const again = takeDraft(r.profile, d, { name: 'x', into: r.plan, days: true });
    expect(again.added).toBe(0); expect(again.skipped).toEqual(['2026-12-05', '2026-12-06']); expect(T.planOf(again.profile, r.plan)!.ex).toHaveLength(17);
  });
  it('Tabelle wie das Blatt', () => {
    const r = takeDraft(profile(), d, { name: 'Startplan', days: true });
    const t = T.tableOf(r.profile, r.plan);
    expect(t.days).toEqual(['2026-12-05', '2026-12-06']);
    expect(t.rows[0]!.cells.map((c) => c && T.doneText(c))).toEqual(['10', '30']);
    expect(t.rows[2]!.cells[0]).toBeNull(); // 0 auf dem Blatt = leer, nie 0
    expect(t.rows.slice(-3).every((x) => x.group === 'Dehnen')).toBe(true);
  });
});

describe('Lesen: lieber leer als geraten', () => {
  it('Zeile mit fehlendem Wert bleibt leer und „bitte prüfen“', () => {
    const d = readPlanText('Übung 1.12. 2.12. 3.12.\nKniebeuge 10 12 14\nLiegestütz 8 9', TODAY);
    expect(d.ex[1]).toMatchObject({ unsure: true, cells: [null, null, null] });
  });
  it('Datum ohne Jahr: der letzte solche Tag bis heute', () => {
    expect(dayOf('5.12.', TODAY)).toBe('2026-12-05'); expect(dayOf('24.12.', TODAY)).toBe('2025-12-24'); expect(dayOf('05.12.2025', TODAY)).toBe('2025-12-05'); expect(dayOf('32.1.', TODAY)).toBeNull();
  });
  it('CSV aus Strong mit Sätzen und Gewicht', () => {
    const csv = 'Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps;Distance;Seconds;Notes\n2026-12-10 18:00:00;Ganzkörper;40m;Kniebeuge;1;20;12;0;0;\n2026-12-10 18:00:00;Ganzkörper;40m;Kniebeuge;2;20;10;0;0;\n2026-12-10 18:00:00;Ganzkörper;40m;Plank;1;0;0;0;45;\n2026-12-12 18:00:00;Ganzkörper;40m;Kniebeuge;1;22,5;12;0;0;';
    const d = readPlanCsv(csv, TODAY)!;
    expect(d.name).toBe('Ganzkörper'); expect(d.days).toEqual(['2026-12-10', '2026-12-12']);
    expect(d.ex[0]).toMatchObject({ name: 'Kniebeuge', count: 'wdh', sets: 2, kg: true, cells: [{ v: [12, 10], kg: 20 }, { v: [12], kg: 22.5 }] });
    expect(d.ex[1]).toMatchObject({ name: 'Plank', count: 'sek', cells: [{ v: [45] }, null] });
  });
  it('CSV aus Hevy, Aufwärmsätze nicht', () => {
    const csv = '"title","start_time","end_time","exercise_title","set_index","set_type","weight_kg","reps","duration_seconds"\n"Push","5 Dec 2026, 18:00","5 Dec 2026, 18:40","Push Up","0","warmup","","5",""\n"Push","5 Dec 2026, 18:00","5 Dec 2026, 18:40","Push Up","1","normal","","10",""';
    const d = readPlanAny(csv, TODAY);
    expect(d.from).toBe('csv'); expect(d.ex[0]!.cells).toEqual([{ v: [10] }]); expect(d.days).toEqual(['2026-12-05']);
    expect(csvRows('a,"b ""c""",d')[0]).toEqual(['a', 'b "c"', 'd']);
  });
  it('ES-zen-Datei: nur der Plan, ohne Ausgeblendetes', () => {
    const plan = { ...T.newPlan('Rücken'), ex: [{ ...T.newEx('Brücke', 'sek'), goal: '3 × 30', how: 'Becken heben' }, { ...T.newEx('Alt'), off: true as const }] };
    const d = readPlanFile(planFile(plan))!;
    expect(d.name).toBe('Rücken'); expect(d.ex).toEqual([{ name: 'Brücke', count: 'sek', goal: '3 × 30', how: 'Becken heben', cells: [] }]);
    expect(readPlanAny(planFile(plan), TODAY).from).toBe('file');
  });
});

describe('Plan ändern und Abgleich', () => {
  const base = () => { const r = takeDraft(profile(), readPlanText(SHEET, TODAY), { name: 'Startplan', days: true }); return { p: r.profile, plan: r.plan }; };
  it('alte Tage behalten die Abschrift, benutzte Übungen werden nur ausgeblendet', () => {
    const { p, plan } = base(); const pl = T.planOf(p, plan)!; const first = pl.ex[0]!;
    const renamed = T.putPlan(p, { ...pl, ex: pl.ex.map((e) => (e.id === first.id ? { ...e, name: 'Wadenheben einbeinig' } : e)) });
    expect(T.sessionsOf(renamed)[0]!.done[0]!.name).toBe('Wadenheben');
    const off = T.dropEx(renamed, plan, first.id); expect(T.planOf(off, plan)!.ex.find((e) => e.id === first.id)!.off).toBe(true);
    expect(T.shownEx(T.planOf(off, plan)!)).toHaveLength(16);
    expect(T.tableOf(off, plan).rows.find((r) => r.ex === first.id)).toMatchObject({ off: true });
    const fresh = T.putPlan(off, { ...T.planOf(off, plan)!, ex: [...T.planOf(off, plan)!.ex, T.newEx('Neu')] }); const neu = T.planOf(fresh, plan)!.ex.at(-1)!;
    expect(T.planOf(T.dropEx(fresh, plan, neu.id), plan)!.ex.some((e) => e.id === neu.id)).toBe(false); // ohne Einträge: wirklich weg
  });
  it('Sortieren per Tastatur, über die Gruppengrenze in die neue Gruppe', () => {
    const { p, plan } = base(); const pl = T.planOf(p, plan)!; const yw = pl.ex[13]!;
    const down = T.moveEx(pl, yw.id, 14); expect(T.shownEx(down)[14]!.id).toBe(yw.id); expect(T.shownEx(down)[14]!.group).toBe('Dehnen');
    const up = T.moveEx(pl, pl.ex[1]!.id, 0); expect(T.shownEx(up)[0]!.id).toBe(pl.ex[1]!.id);
  });
  it('„wie letztes Mal“ und leere Werte', () => {
    const { p, plan } = base(); const e = T.planOf(p, plan)!.ex[0]!;
    expect(T.lastDone(p, e.id, '2026-12-19')!.v).toEqual([30]); expect(T.lastDone(p, e.id, '2026-12-06')!.v).toEqual([10]); expect(T.lastDone(p, e.id, '2026-12-05')).toBeUndefined();
    expect(T.doneOf(e, [0])).toBeNull(); expect(T.doneOf({ ...e, count: 'ok' }, [7])!.v).toEqual([1]);
    expect(T.doneText({ count: 'wdh', v: [12, 10], kg: 2.5, side: true })).toBe('12 · 10 je Seite, 2,5 kg');
    expect(T.minutesBetween(0, 41 * 60_000 + 20_000)).toBe(41);
  });
  it('Abgleich: beide Geräte trainieren, Gelöschtes bleibt gelöscht', () => {
    const { p, plan } = base(); const s0 = T.sessionsOf(p)[0]!;
    const a = T.dropSession(p, s0.id);
    const e = T.planOf(p, plan)!.ex[0]!;
    const b = T.putSession(p, { id: 'neu', day: '2026-12-18', plan, planName: 'Startplan', done: [T.doneOf(e, [20])!], min: 30, created: Date.now() });
    const marks = Object.fromEntries([...toCells(p, [])].map(([k]) => [k, ''])); void marks;
    const m = mergeSides({ profile: a, foods: [], at: 2 }, { profile: b, foods: [], at: 3 }, {}).profile;
    expect(T.sessionsOf(m).map((s) => s.day)).toEqual(['2026-12-06', '2026-12-18']);
    expect(fromCells(m, toCells(m, [])).profile.train).toEqual(m.train);
    expect(D.usedDays(m)).toContain('2026-12-18');
  });
  it('cleanTrain wirft Unsinn weg', () => {
    expect(T.cleanTrain({ plans: [{ id: 'a', name: '', ex: [{ id: 'e', name: 'X', count: 'quatsch', sets: 99 }] }], sessions: [{ id: 's', day: 'gestern', plan: 'a' }, { id: 't', day: '2026-12-01', plan: 'a', done: [{ ex: 'e', name: 'X', count: 'wdh', v: [0, -3, 99999] }] }] }))
      .toEqual({ plans: [{ id: 'a', name: 'Trainingsplan', ex: [{ id: 'e', name: 'X', count: 'wdh' }], created: 0 }], sessions: [{ id: 't', day: '2026-12-01', plan: 'a', planName: 'Training', done: [], created: 0 }] });
  });
});
