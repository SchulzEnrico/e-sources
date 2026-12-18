import { describe, expect, it } from 'vitest';
import * as A from './aims';
import * as D from './data';
import * as H from './habits';
import * as R from './soll';
import { outFile } from './folderData';
import { POOL } from './pool';

const T = '2026-12-18';
const start = () => { const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return { s, id: s.active! }; };
const ref = (name: string, cat: string) => POOL.find((x) => x.name === name && x.cat === cat)!.id;
const water = (day: string, gl: number, n = 0): D.Entry => ({ id: `w${day}${n}`, day, cat: 'trinken', name: 'Wasser', ref: ref('Wasser', 'trinken'), unit: 'gl', amount: gl, time: '10:00', created: 1 } as D.Entry);
const walk = (day: string, m: number): D.Entry => ({ id: `g${day}`, day, cat: 'bewegung', name: 'Spazieren', ref: ref('Spazieren', 'bewegung'), unit: 'min', amount: m, time: '17:00', created: 1 } as D.Entry);
const withEntries = (l: D.Entry[], o: Partial<D.Profile> = {}) => { const { s, id } = start(); const t = D.editProfile(s, id, (p) => ({ ...p, entries: l, ...o })); return { s: t, p: D.activeProfile(t)! }; };

describe('A373 Ringe zum Soll (Doc A372)', () => {
  it('F1: Standard aus offizieller Quelle, nur bei benutztem Bereich (F6)', () => {
    const { s, p } = withEntries([]);
    expect(R.ringsOf(s, p, ['trinken', 'bewegung', 'essen', 'ruhe', 'books', 'arbeit'], [T], T)).toEqual([]);
    const x = withEntries([water(T, 5)]); const r = R.ringsOf(x.s, x.p, ['trinken'], [T], T)[0]!;
    expect(r.soll).toMatchObject({ v: 1500, from: 'standard', max: false }); expect(r.soll.source!.url).toMatch(/^https:\/\/www\.dge\.de\//);
    expect(r.text).toBe('1.000 von 1.500 ml'); expect(r.look).toBe('unterwegs'); expect(r.from).toBe('Quelle: DGE, 10 Regeln'); expect(r.word).toBe('');
    expect(R.STANDARDS.essen).toBeUndefined(); expect(R.STANDARDS.ruhe).toBeUndefined(); expect(R.STANDARDS.books).toBeUndefined();
  });
  it('F4: geschafft mit Wort, darüber ein zweiter dünner Umlauf ohne Warnfarbe', () => {
    const x = withEntries([water(T, 8)]); const r = R.ringOf(x.s, x.p, 'trinken', [T])!;
    expect(r.look).toBe('darueber'); expect(r.word).toBe('erreicht'); expect(r.part).toBe(1); expect(r.more).toBeCloseTo(1600 / 1500 - 1);
    const y = withEntries([water(T, 7, 1), water(T, 1, 2)].map((e, i) => ({ ...e, amount: i ? 0.5 : 7 }))); expect(R.ringOf(y.s, y.p, 'trinken', [T])!.look).toBe('geschafft');
  });
  it('Bewegung: Standard je Woche (WHO), eigenes Tagesziel je Tag', () => {
    const x = withEntries([walk(T, 30), walk(D.addDays(T, -3), 40), walk(D.addDays(T, -8), 90)]);
    const r = R.ringOf(x.s, x.p, 'bewegung', [T])!; expect(r.text).toBe('70 von 150 Min. in 7 Tagen'); expect(r.soll.week).toBe(true);
    const y = withEntries(x.p.entries, { aims: { bewegung: 20 } }); const q = R.ringOf(y.s, y.p, 'bewegung', [T])!;
    expect(q.soll).toMatchObject({ v: 20, from: 'eigen', week: false }); expect(q.look).toBe('darueber'); expect(q.from).toBe('dein Ziel');
  });
  it('F10: ärztlich geht vor – auch als Höchstwert mit Warnfarbe und eigenem Wort, frei eingetippt', () => {
    const x = withEntries([water(T, 8)], { aims: { trinken: 2000 } });
    const p = R.setArzt(x.p, 'trinken', { v: 1250, max: true, day: T, note: 'Herz' }); const s = D.editProfile(x.s, p.id, () => p);
    const r = R.ringOf(s, p, 'trinken', [T])!;
    expect(r.soll.from).toBe('arzt'); expect(r.look).toBe('grenze'); expect(r.word).toBe('über deinem ärztlichen Wert'); expect(r.from).toBe('ärztlich festgelegt'); expect(r.more).toBe(0);
    // Ein ärztlicher Höchstwert ist kein Tagesziel (A358 nur „mindestens“): oben im Überblick fällt das Ziel weg
    expect(A.wantOf(s, p, 'trinken')).toBe(0);
    const m = R.setArzt(x.p, 'trinken', { v: 2300, day: T }); expect(A.wantOf(x.s, m, 'trinken')).toBe(2300);
    // Zurücksetzen auf den offiziellen Standard bzw. das eigene Ziel
    expect(R.sollOf(R.setArzt(m, 'trinken', undefined), 'trinken')).toMatchObject({ from: 'eigen', v: 2000 });
    expect(D.cleanProfile(JSON.parse(JSON.stringify(m)))!.soll).toEqual({ arzt: { trinken: { v: 2300, day: T } } });
  });
  it('Grenzen: kein „übrig“, Bernstein erst darüber, Arbeit über 10 Std. eigenes Wort', () => {
    const work = (to: string) => [{ id: 'a', day: T, from: '07:00', to, pause: 0, created: 1 }];
    const x = withEntries([], { work: work('14:00') } as Partial<D.Profile>); const r = R.ringsOf(x.s, x.p, ['arbeit'], [T], T)[0]!;
    expect(r).toMatchObject({ look: 'unterwegs', word: '', text: '7 Std. von 8 Std.' }); expect(r.from).toMatch(/Arbeitszeitgesetz/);
    expect(R.ringOf(x.s, { ...x.p, work: work('16:00') } as D.Profile, 'arbeit', [T])).toMatchObject({ look: 'grenze', word: 'über dem Richtwert' });
    expect(R.ringOf(x.s, { ...x.p, work: work('18:00') } as D.Profile, 'arbeit', [T])!.word).toBe('über der Höchstgrenze von 10 Stunden');
    expect(R.sollOf({ ...x.p, base: { ...x.p.base, birthYear: 2012 } }, 'arbeit')).toBeNull(); // nur für Erwachsene
  });
  it('Alkohol und Koffein nur mit Einwilligung; nie im Ordner; Zurücknehmen nimmt ärztliche Werte mit', () => {
    const { s, id } = start(); let p = D.activeProfile(s)!;
    const bier: H.Habit = { id: 'b', day: T, time: '20:00', group: 'alk', name: 'Bier', n: 1, ml: 500, vol: 5, created: 1 };
    expect(R.ringsOf(s, { ...p, habits: [bier] }, ['alk'], [T], T)).toEqual([]);
    p = { ...H.agree(p), habits: [bier] }; const t = D.editProfile(s, id, () => p);
    const r = R.ringsOf(t, p, ['alk', 'koff'], [T], T); expect(r.map((x) => x.id)).toEqual(['alk']); expect(r[0]!.text).toBe('20 von 27 g in 7 Tagen'); expect(r[0]!.look).toBe('unterwegs');
    const q = R.setArzt(p, 'alk', { v: 10, max: true, day: T }); expect(R.ringOf(t, q, 'alk', [T])!.word).toBe('über deinem ärztlichen Wert');
    const u = D.editProfile(t, id, () => q); expect(outFile(u, q, true).text).not.toMatch(/"alk"/);
    expect(H.wipe(q, true).soll).toBeUndefined();
    expect(D.cleanProfile({ ...JSON.parse(JSON.stringify(q)), habitSet: undefined })!.soll).toBeUndefined();
  });
  it('F5: Zeitraum = Schnitt je Tag mit Eintrag; leere Tage verfehlen nichts', () => {
    const x = withEntries([water(T, 5), water(D.addDays(T, -2), 10)]); const days = Array.from({ length: 7 }, (_, i) => D.addDays(T, i - 6));
    const r = R.ringOf(x.s, x.p, 'trinken', days)!; expect(r.text).toBe('1.500 von 1.500 ml im Schnitt'); expect(r.look).toBe('geschafft');
    expect(R.lineOf(x.p, 'trinken')).toEqual({ aim: 1500 }); expect(R.lineOf(x.p, 'bewegung')).toEqual({}); expect(R.lineOf(x.p, 'arbeit')).toEqual({ limit: 480 });
  });
  it('F6: abschaltbar; Warnfarbe einzeln aus', () => {
    const x = withEntries([water(T, 5)]); const off = R.setSwitch(x.p, 'off', true);
    expect(R.ringsOf(x.s, off, ['trinken'], [T], T)).toEqual([]); expect(R.lineOf(off, 'trinken')).toEqual({});
    expect(R.calmOf(R.setSwitch(x.p, 'calm', true))).toBe(true); expect(R.setSwitch(R.setSwitch(x.p, 'calm', true), 'calm', false).soll).toBeUndefined();
  });
  it('Säubern: Unsinn fliegt raus, Werte außerhalb der Rasten bleiben', () => {
    expect(D.cleanProfile({ ...JSON.parse(JSON.stringify(start().s.profiles[0])), soll: { arzt: { trinken: { v: 1234, day: T }, bewegung: { v: -3, day: T }, essen: { v: 2, day: 'gestern' } }, off: 'ja', calm: true } })!.soll).toEqual({ arzt: { trinken: { v: 1234, day: T } }, calm: true });
  });
});
