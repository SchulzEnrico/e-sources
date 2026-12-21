/** A416 (F-282, Enrico 20.12. 14:27): „Nicht gemacht“ als eigener Knopf im Training und beim Ändern; 0 gilt als nicht gemacht; Anzeigen in einer Flucht */
import { describe, expect, it } from 'vitest';
import train from './ui/Train.tsx?raw';
import * as G from './model/guide';
import * as T from './model/training';

describe('A416 Nicht gemacht', () => {
  it('Knopf neben „Wert speichern“ und neben „Erledigt“', () => {
    expect((train.match(/today__skip/g) ?? []).length).toBe(2);
    expect(train).toMatch(/today__acts[^]*Wert speichern[^]*today__skip[^]*Nicht gemacht/);
  });
  it('keine Fehlermeldung mehr bei 0 – 0 heißt nicht gemacht, gespeichert wird nichts', () => {
    expect(train).not.toContain('Erst einen Wert einstellen');
    expect(train).toContain('if (!v.some((y) => y > 0)) { skipIt(e.id); return; }');
    const fn = train.slice(train.indexOf('const skipIt'), train.indexOf('const runMin'));
    expect(fn).toContain('setSaved'); expect(fn).not.toMatch(/v: \[0\]/);
  });
  it('beim Ändern eines Trainings stehen Übungen ohne Wert als „Nicht gemacht“ da und bleiben beim angefangenen Training gemerkt', () => {
    expect(train).toContain('!s.done.some((d) => d.ex === id)');
    expect(train).toMatch(/shut, skip \};\s+useEffect\(\(\) => \{ if \(!s && !done && !gone\.current\) putRun\(p\.id, run\); \}, \[[^\]]*skip\]/);
    expect(train).toContain('Nicht gemacht</span>');
  });
  it('Hilfe kennt den Knopf, ohne Gedankenstrich', () => {
    const t = G.TOPICS.find((x) => x.id === 'td-skip');
    expect(t?.at).toBe('.today__skip'); expect(`${t?.what} ${t?.how}`).not.toMatch(/[–—]/);
  });
});

describe('A416 Gewicht als Vorgabe (Enrico 14:30)', () => {
  const ex = (kgStd: unknown) => T.cleanTrain({ plans: [{ id: 'p', name: 'P', created: 1, ex: [{ id: 'a', name: 'Rudern', count: 'wdh', kgStd }] }] })!.plans![0]!.ex[0]!;
  it('bleibt beim Abgleich erhalten, Unsinn fällt weg', () => {
    expect(ex(12.5).kgStd).toBe(12.5); expect(ex(0).kgStd).toBeUndefined(); expect(ex(-3).kgStd).toBeUndefined(); expect(ex(5000).kgStd).toBeUndefined(); expect(ex('10').kgStd).toBeUndefined();
  });
  it('Rad in „Plan ändern“, Training startet darauf und „Wert speichern“ nimmt es mit', () => {
    expect(train).toContain('Gewicht kg (Vorgabe im Training)');
    expect(train).toContain('value={x?.kg ?? d?.kg ?? e.kgStd ?? 0}');
    expect(train).toContain('const kg = x?.kg ?? d?.kg ?? e.kgStd;');
  });
});

describe('A416 Historie überall (Enrico 14:34)', () => {
  it('withOpen: Offenes zuerst, jedes einmal, ohne Leeres', () => {
    expect(T.withOpen(['Kraft', undefined, ' kraft ', 'Rumpf'], ['Dehnen', 'rumpf', 'Beine'])).toEqual(['Kraft', 'Rumpf', 'Dehnen', 'Beine']);
    expect(T.withOpen([], ['a', 'b', 'c'], 2)).toEqual(['a', 'b']);
  });
  it('Plan ändern und Training nehmen den offenen Entwurf mit', () => {
    expect(train).toContain("T.withOpen(plan.ex.flatMap((e) => T.groupsOf(e))");
    expect(train).toContain("T.withOpen(plan.ex.map((e) => e.band)");
    expect(train).toContain("T.withOpen(Object.values(vals).map((y) => y.band)");
  });
});

describe('A416 mehrere Gruppen je Übung (Enrico 14:32)', () => {
  const e = (x: Partial<T.Exercise> = {}): T.Exercise => ({ id: 'a', name: 'Liegestütz', count: 'wdh', ...x });
  it('antippen: ohne Gruppe wird sie die erste, weitere kommen dazu, Abwählen der ersten lässt die nächste nachrücken', () => {
    const a = T.toggleGroup(e(), 'Kraft'); expect(a.group).toBe('Kraft'); expect(a.also).toBeUndefined();
    const b = T.toggleGroup(a, 'Oberkörper'); expect(T.groupsOf(b)).toEqual(['Kraft', 'Oberkörper']);
    const c = T.toggleGroup(b, 'kraft'); expect(c.group).toBe('Oberkörper'); expect(c.also).toBeUndefined();
    expect(T.groupsOf(T.toggleGroup(c, 'Oberkörper'))).toEqual([]);
  });
  it('bleibt beim Abgleich erhalten, ohne Doppelte und ohne erste Gruppe nichts', () => {
    const ex = (x: unknown) => T.cleanTrain({ plans: [{ id: 'p', name: 'P', created: 1, ex: [x] }] })!.plans![0]!.ex[0]!;
    expect(ex({ id: 'a', name: 'L', count: 'wdh', group: 'Kraft', also: ['Oberkörper', 'kraft', 'oberkörper', '', 3] }).also).toEqual(['Oberkörper']);
    expect(ex({ id: 'a', name: 'L', count: 'wdh', also: ['Oberkörper'] }).also).toBeUndefined();
  });
  it('Gruppen-Liste in „Plan ändern“ kennt auch die weiteren Gruppen', () => {
    const p = { id: 'x', train: { plans: [{ id: 'p', name: 'P', created: 1, ex: [e({ group: 'Kraft', also: ['Oberkörper'] })] }] } } as unknown as Parameters<typeof T.usedOf>[0];
    expect(T.usedOf(p, 'p', 'group')).toEqual(['Kraft', 'Oberkörper']);
    expect(train).toContain('T.toggleGroup(x, v)'); expect(train).toContain('Gruppen: antippen wählt oder entfernt, mehrere möglich');
  });
});
