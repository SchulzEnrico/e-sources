/** A396 (F-282, Doc A396 B1–B12): Stufe 4 – Ziele für Bewegung und Balance */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as MV from './move';
import * as R from './soll';
import { have } from './aims';
import { outFile } from './folderData';
import aimsUi from '../ui/Aims.tsx?raw';
import moveUi from '../ui/Move.tsx?raw';
import trainUi from '../ui/Train.tsx?raw';

const T = D.dayKey(new Date());
const y = Number(T.slice(0, 4));
let n = 0;
const move = (day: string, name: string, amount: number, o: Partial<D.Entry> = {}): D.Entry => ({ id: `e${n++}`, day, cat: 'bewegung', name, unit: 'min', amount, time: '10:00', created: 1, ...o } as D.Entry);
const sess = (day: string, min?: number) => ({ id: `s${n++}`, plan: 'a', planName: 'Startplan', day, done: [{ ex: 'x', name: 'Liegestütz', count: 'wdh' as const, v: [10] }], created: 1, ...(min ? { min } : {}) });
const prof = (o: Partial<D.Profile> = {}): D.Profile => {
  const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []);
  return D.editProfile(s0, s0.active!, (p) => ({ ...p, base: { birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [] }, ...o } as D.Profile)).profiles[0]!;
};
const S = { foods: [] } as unknown as D.State;

describe('A396 B2: kräftige Minuten zählen beim WHO-Standard doppelt', () => {
  it('Laufen (8 MET) doppelt, Gehen einfach; eigenes Ziel zählt echte Minuten', () => {
    const p = prof({ entries: [move(T, 'Laufen', 30), move(T, 'Spazieren', 20)] });
    expect(MV.vigMin(p, T)).toBe(30);
    const r = R.ringOf(S, p, 'bewegung', [T], T)!;
    expect(r.soll.from).toBe('standard'); expect(r.has).toBe(80); expect(r.note).toContain('davon 30 Min. kräftig, zählen doppelt');
    const own = prof({ entries: p.entries, aims: { bewegung: 30 } });
    expect(R.ringOf(S, own, 'bewegung', [T], T)!.has).toBe(50);
  });
  it('eigene Angabe geht vor: „stark“ zählt doppelt, „leicht“ nie', () => {
    expect(MV.vigorous({ name: 'Spazieren', effort: 3 })).toBe(true);
    expect(MV.vigorous({ name: 'Laufen', effort: 1 })).toBe(false);
    expect(MV.vigorous({ name: 'Unbekannt' })).toBe(false);
  });
});

describe('A396 B3: Training zählt als Bewegung', () => {
  it('mit Dauer zählen die Minuten, ohne Dauer wird es genannt', () => {
    const p = prof({ train: { plans: [], sessions: [sess(T, 40), sess(D.addDays(T, -1))] } } as Partial<D.Profile>);
    expect(have(S, p, T, 'bewegung')).toBe(40);
    expect(MV.trainNoMin(p, D.addDays(T, -1))).toEqual(['Startplan']);
    const p2 = prof({ train: p.train, entries: [move(T, 'Gehen', 10)] });
    expect(R.ringOf(S, p2, 'bewegung', [T], T)!.note).toContain('Training ohne Dauer zählt nicht mit');
  });
});

describe('A396 B4: Kräftigen', () => {
  it('Standard 2 Tage in 7 Tagen (WHO), erscheint erst nach einem Training', () => {
    expect(R.STANDARDS.kraft).toMatchObject({ v: 2, week: true });
    expect(R.ringsOf(S, prof(), ['kraft'], [T], T)).toEqual([]);
    const p = prof({ train: { sessions: [sess(D.addDays(T, -2))] }, entries: [move(T, 'Hanteltraining', 20)] } as Partial<D.Profile>);
    const r = R.ringsOf(S, p, ['kraft'], [T], T)[0]!;
    expect(r.has).toBe(2); expect(r.word).toBe('erreicht'); expect(r.text).toBe('2 von 2 Tagen in 7 Tagen');
  });
  it('unter 18 kein Standard, eigenes Ziel ja', () => {
    const young = prof({ base: { birthYear: y - 15, weights: [] } });
    expect(R.sollOf(young, 'kraft')).toBeNull();
    expect(R.sollOf({ ...young, move: { kraft: 3 } }, 'kraft')).toMatchObject({ v: 3, from: 'eigen', week: true });
  });
  it('Ausdauergeräte zählen nicht als Kräftigen', () => {
    expect(MV.kraftOn(prof({ entries: [move(T, 'Laufband', 30)] }), T)).toBe(false);
  });
});

describe('A396 B5–B7: eigene Ziele', () => {
  it('Bewegung je Woche, ärztlich geht vor', () => {
    const p = prof({ move: { week: { bewegung: 200 } } });
    expect(R.sollOf(p, 'bewegung')).toMatchObject({ v: 200, week: true, from: 'eigen' });
    expect(R.sollOf(R.setArzt(p, 'bewegung', { v: 100, day: T }), 'bewegung')).toMatchObject({ from: 'arzt' });
  });
  it('Schlafziel vor dem Standard, Strecke nur mit eigenem Ziel', () => {
    expect(R.sollOf(prof({ move: { schlaf: 480 } }), 'schlaf')).toMatchObject({ v: 480, from: 'eigen' });
    expect(R.sollOf(prof(), 'strecke')).toBeNull();
    const p = prof({ move: { km: 10 }, entries: [move(T, 'Gehen', 4, { unit: 'km' }), move(D.addDays(T, -3), 'Radfahren', 8, { unit: 'km' })] });
    expect(R.ringOf(S, p, 'strecke', [T], T)!.has).toBe(12);
  });
  it('cleanMove hält Werte in den Rasten und wirft Unsinn weg', () => {
    expect(MV.cleanMove({ week: { bewegung: 5000, ruhe: -1 }, kraft: 9, km: 'x', series: ['bewegung', 'nix'], pause: [{ from: '2026-12-01', to: '2026-11-01' }] })).toEqual({ week: { bewegung: 600 }, kraft: 7, series: ['bewegung'] });
  });
});

describe('A396 B8/B9: Serien und Pause', () => {
  it('Tage in Folge; heute bricht nichts, Pause bricht nichts', () => {
    const d = (k: number) => D.addDays(T, -k);
    const entries = [1, 2, 4].map((k) => move(d(k), 'Gehen', 30));
    const p = prof({ aims: { bewegung: 30 }, entries, move: { series: ['bewegung'], pause: [{ from: d(3), to: d(3) }] } });
    expect(R.seriesOf(S, p, 'bewegung', T)).toEqual({ n: 3, week: false });
    expect(R.ringOf(S, p, 'bewegung', [T], T)!.note).toContain('3 Tage in Folge');
    const off = prof({ aims: { bewegung: 30 }, entries });
    expect(R.ringOf(S, off, 'bewegung', [T], T)!.note ?? '').not.toContain('in Folge');
  });
  it('nie „gerissen“, keine Bestmarke, keine Serie unter 2', () => {
    expect(MV.seriesText(1, true)).toBe(''); expect(MV.seriesText(0, false)).toBe('');
    for (const src of [moveUi, aimsUi]) { expect(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")).not.toMatch(/gerissen|verloren|Bestmarke|Rekord/); }
  });
  it('Pause ab heute und Weiter', () => {
    const p = MV.startPause(prof(), T, 'krank');
    expect(MV.pauseNow(p, T)).toMatchObject({ from: T, why: 'krank' });
    expect(MV.endPause(p, T, D.addDays(T, -1)).move?.pause).toBeUndefined();
    const q = prof({ move: { pause: [{ from: D.addDays(T, -5) }] } });
    expect(MV.endPause(q, T, D.addDays(T, -1)).move?.pause).toEqual([{ from: D.addDays(T, -5), to: D.addDays(T, -1) }]);
  });
});

describe('A396 B12 und Schutzregeln', () => {
  it('nie im verbundenen Ordner', () => {
    const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []);
    const s = D.editProfile(s0, s0.active!, (p) => ({ ...p, move: { kraft: 2, pause: [{ from: T }] } }));
    expect(outFile(s, s.profiles[0]!, true).text).not.toContain('"move"');
  });
  it('Ausnahmesituation: keine Ringe, keine Serie', () => {
    const p = prof({ energy: { halt: T }, aims: { bewegung: 10 }, entries: [move(T, 'Gehen', 30)], move: { series: ['bewegung'], kraft: 2 } } as Partial<D.Profile>);
    expect(R.ringsOf(S, p, ['bewegung', 'kraft'], [T], T)).toEqual([]);
    expect(R.seriesOf(S, p, 'bewegung', T).n).toBe(0);
  });
  it('Profil bleibt erhalten (cleanProfile kennt move)', () => {
    const p = prof({ move: { kraft: 2 } });
    expect(D.cleanProfile(JSON.parse(JSON.stringify(p)))!.move).toMatchObject({ kraft: 2 });
  });
  it('Training: blasses Rad sagt dem Bildschirmleser „noch nicht gezählt“', () => {
    expect(trainUi).toContain('aria-describedby={pending ? `pend-${e.id}` : undefined}'); expect(trainUi).toContain("const pending = !x?.v.length && !!d && e.count !== 'ok';"); expect(trainUi).toContain('noch nicht gezählt');
  });
  it('Profil löschen zählt alle Tage mit Einträgen', () => {
    const p = prof({ base: { weights: [{ day: T, kg: 80 }] }, train: { sessions: [sess(D.addDays(T, -1))] } } as Partial<D.Profile>);
    expect(D.dropText(p)).toBe('„Probe“ mit Einträgen an 2 Tagen löschen?');
    expect(D.dropText(prof())).toBe('„Probe“ löschen?');
  });
});
