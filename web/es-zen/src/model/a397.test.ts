/** A397 (F-282, Selbstprüfung Stufe 4): Pause zählt nicht, Wochenziele im Kasten „Tagesziele“ */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as MV from './move';
import * as R from './soll';
import aimsUi from '../ui/Aims.tsx?raw';
import moveUi from '../ui/Move.tsx?raw';

const T = D.dayKey(new Date());
let n = 0;
const move = (day: string, name: string, amount: number, o: Partial<D.Entry> = {}): D.Entry => ({ id: `e${n++}`, day, cat: 'bewegung', name, unit: 'min', amount, time: '10:00', created: 1, ...o } as D.Entry);
const prof = (o: Partial<D.Profile> = {}): D.Profile => {
  const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []);
  return D.editProfile(s0, s0.active!, (p) => ({ ...p, base: { birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [] }, ...o } as D.Profile)).profiles[0]!;
};
const S = { foods: [] } as unknown as D.State;
const d = (k: number) => D.addDays(T, -k);

describe('A397 B9: Pausentage zählen nicht', () => {
  it('Wochenziel wird für die übrigen Tage anteilig kleiner und nennt die Pause', () => {
    const p = prof({ entries: [move(T, 'Spazieren', 60)], move: { week: { bewegung: 140 }, pause: [{ from: d(2), to: d(1) }] } });
    const r = R.ringOf(S, p, 'bewegung', [T], T)!;
    expect(r.soll.v).toBe(100); expect(r.note).toContain('2 Pausentage zählen nicht mit');
  });
  it('Kräftigen rundet auf ganze Tage, ärztliche Werte bleiben', () => {
    const p = prof({ move: { kraft: 2, pause: [{ from: d(1), to: d(1) }] }, entries: [move(T, 'Krafttraining', 30)] });
    expect(R.ringOf(S, p, 'kraft', [T], T)!.soll.v).toBe(2);
    const a = prof({ entries: [move(T, 'Spazieren', 60)], move: { pause: [{ from: d(1), to: d(1) }] }, soll: { arzt: { bewegung: { v: 150 } } } } as Partial<D.Profile>);
    expect(R.ringOf(S, a, 'bewegung', [T], T)!.soll.v).toBe(150);
  });
  it('Tagesziel am Pausentag: ruhiger Hinweis, kein Wort', () => {
    const p = prof({ move: { schlaf: 420, pause: [{ from: T, why: 'krank' }] } });
    const r = R.ringOf(S, p, 'schlaf', [T], T);
    if (r) { expect(r.note).toContain('Pause, zählt nicht'); expect(r.word).toBe(''); }
  });
  it('ohne Pause unverändert', () => {
    const p = prof({ entries: [move(T, 'Spazieren', 60)], move: { week: { bewegung: 140 } } });
    const r = R.ringOf(S, p, 'bewegung', [T], T)!;
    expect(r.soll.v).toBe(140); expect(r.note ?? '').not.toContain('Pause');
  });
  it('pauseText ist ruhig und überall gleich', () => {
    expect(MV.pauseText({ from: '2026-12-19', why: 'krank' })).toBe('Pause seit 19.12. (krank). Diese Tage zählen nicht und brechen keine Serie.');
    expect(moveUi).toContain('MV.pauseText(now)');
  });
});

describe('A397: Kasten „Tagesziele“ kennt Wochenziele und Pause', () => {
  it('fragt nicht „Was möchtest du heute schaffen?“, wenn Ziele je Woche oder eine Pause da sind', () => {
    expect(aimsUi).toContain('pause || balance ?');
    expect(aimsUi).toContain('Deine Ziele gelten je Woche.');
    expect(aimsUi).toContain('pause ? pauseText : A.cheer(l, now)');
  });
});

describe('A397: Training und Pause im Überblick', () => {
  it('„So oft geschafft“ nennt Pausentage, Aktivitäten nennen die Trainingsminuten', async () => {
    expect(aimsUi).toContain("word: 'Pause', say: 'Pause'"); // A446: Leiste in ui/Strip.tsx
    expect(aimsUi).toContain('Tage`} Pause');
    const stats = (await import('./stats.ts?raw')).default as string;
    expect(stats).toContain('Min. Training, siehe „Training“.');
  });
});
