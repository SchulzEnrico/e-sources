/** A440 (F-282, Lehren 313–314): im Bericht je Mittel eine Zeile, Stärke ohne Einheit, fast gleiche Namen, Nachtrag ergänzt Stärke. */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import * as X from './medSame';
import { sections } from './stats';
import { medSplit } from './report';

const at = Date.parse('2026-12-01T10:00:00Z');
const base = (meds: Partial<M.MedArea>): D.Profile => D.cleanProfile({ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, meds: { ok: { at: 1, v: M.MED_CONSENT }, ...meds } })!;
const o = (day: string, name: string, x: Partial<M.Once> = {}): M.Once => ({ id: `o${day}${name}${x.str ?? ''}`, day: `2026-12-${day}`, time: '20:30', group: 'benzo', name, created: at, ...x });
const m = (id: string, name: string, x: Partial<M.Med> = {}): M.Med => ({ id, name, dose: '1', times: [], need: true, from: '2026-12-20', created: at, ...x });
const days = Array.from({ length: 30 }, (_, i) => M.plusDays('2026-12-21', i - 29));
const facts = (p: D.Profile, d = days) => sections({ foods: [] }, p, d, (c) => c === 'medikation')[0]?.facts ?? [];

describe('A440 je Mittel eine Zeile (Enrico 10:51 „Zink Zählt er ja auch nicht zusammen“)', () => {
  it('Enricos Bericht: Plan und Genommenes stehen zusammen, „7,5“ und „7,5 mg“ sind eine Stärke', () => {
    const p = base({
      list: [m('l', 'Lasea', { fuer: { text: 'Bei Unruhe', src: 'selbst' } } as never), m('z', 'Zinkorot'), m('g', 'Magnesium 400', { need: undefined, times: ['19:00'], from: '2026-12-18' })],
      takes: [{ id: 't1', med: 'g', day: '2026-12-19', time: '19:00', slot: '19:00', created: at }, { id: 't2', med: 'z', day: '2026-12-21', time: '08:00', created: at }],
      once: [o('19', 'Zinkorot 25mg', { group: 'erg', dose: '1' }), o('17', 'Lasea', { group: 'med', str: '80mg' }), o('18', 'Lasea', { group: 'med' }), o('19', 'Zopiclon', { str: '7,5', dose: '1' }), o('20', 'Zopiclon', { str: '7,5 mg', dose: '1' })],
    });
    const f = facts(p); expect(f).toHaveLength(4);
    expect(f.find((x) => x.startsWith('Zinkorot'))).toBe('Zinkorot, Menge 1, bei Bedarf, seit 20.12.2026. Genommen an 2 von 30 Tagen (25 mg an 1 Tag, ohne Angabe der Stärke an 1 Tag)');
    expect(f.find((x) => x.startsWith('Lasea'))).toContain('Genommen an 2 von 30 Tagen (80 mg an 1 Tag, ohne Angabe der Stärke an 1 Tag). Indikation (');
    expect(f.find((x) => x.startsWith('Magnesium'))).toBe('Magnesium 400, Menge 1, 19:00, seit 18.12.2026. An 1 von 4 Tagen abgehakt');
    expect(f.at(-1)).toBe('Zopiclon 7,5 mg (Schlaf- und Beruhigungsmittel), Menge 1: an 2 von 30 Tagen');
    expect(medSplit(f.at(-1)!)).toEqual(['Zopiclon 7,5 mg (Schlaf- und Beruhigungsmittel)', 'Menge 1. Genommen an 2 von 30 Tagen']); expect(medSplit(f.find((x) => x.startsWith('Zink'))!)[0]).toBe('Zinkorot');
  });
  it('vor dem Plan einzeln Eingetragenes zählt in derselben Zeile mit, „Magnesium 400“ ist Magnesium 400 mg', () => {
    const p = base({ list: [m('g', 'Magnesium 400', { need: undefined, times: ['19:00'], from: '2026-12-18' })], takes: [{ id: 't1', med: 'g', day: '2026-12-19', time: '19:00', slot: '19:00', created: at }], once: [o('10', 'Magnesium', { group: 'erg', str: '400 mg' })] });
    expect(facts(p)).toEqual(['Magnesium 400, Menge 1, 19:00, seit 18.12.2026. An 1 von 4 Tagen abgehakt. Genommen an 2 von 30 Tagen']);
  });
  it('Zahl am Ende: Stärke oder Teil des Namens', () => {
    expect(X.nameKey('Magnesium 400', 'med')).toBe('magnesium'); expect(X.nameKey('Zopiclon 7,5 mg', 'benzo', '7,5')).toBe('zopiclon'); expect(X.nameKey('Omega-3 1400', 'med')).toBe(X.nameKey('omega 3', 'med'));
    for (const n of ['Vitamin B 12', 'Coenzym Q 10', 'Omega 3']) expect(X.nameKey(n, 'med')).toBe(n.toLowerCase());
    expect(X.nameKey('Foster 200 µg + 6 µg', 'asthma')).toBe('foster'); expect(X.nameKey('Avena comp.', 'homoe')).toBe(X.nameKey('Avena Comp', 'homoe'));
  });
  it('„100“ bleibt für sich, wenn es 100 mg und 100 µg gibt; verschiedene Stärken stehen weiter einzeln', () => {
    const f = facts(base({ once: [o('17', 'Test', { str: '100' }), o('18', 'Test', { str: '100 mg' }), o('19', 'Test', { str: '100 µg' })] })); expect(f[0]).toContain('(100 an 1 Tag, 100 mg an 1 Tag, 100 µg an 1 Tag)');
    expect(facts(base({ once: [o('18', 'Zopiclon', { str: '3,75 mg' }), o('19', 'Zopiclon', { str: '7,5 mg' })] }))[0]).toContain('an 2 von 30 Tagen (3,75 mg an 1 Tag, 7,5 mg an 1 Tag)');
  });
  it('ein Tag: nur der Plan, keine Zählung', () => { expect(facts(base({ list: [m('z', 'Zinkorot')], once: [o('21', 'Zinkorot')] }), ['2026-12-21'])).toEqual(['Zinkorot, Menge 1, bei Bedarf, seit 20.12.2026']); });
  it('eine Antwort aus A439 gilt weiter, auch wenn die Kennung heute anders geschrieben wird', () => {
    const p = base({ once: [o('18', 'Schlaftablette'), o('19', 'Mittel 400')], same: [{ id: 's:schlaftablette', from: 'schlaftablette', was: 'Schlaftablette', to: 'mittel 400', name: 'Mittel 400', is: 'yes', created: 5 }] }); expect(facts(p)).toHaveLength(1);
  });
});
describe('A440 fast gleiche Namen', () => {
  const p = base({ list: [m('z', 'Zinkorot')], once: [o('17', 'Zink', { group: 'med' }), o('18', 'Zopiklon'), o('19', 'Zopiclon'), o('16', 'Vitamin D2', { group: 'med' }), o('15', 'Vitamin D3', { group: 'med' }), o('14', 'Arnika', { group: 'homoe' }), o('13', 'Arnika Salbe', { group: 'haut' })] });
  it('fragt nur, zählt erst nach dem Ja; Nein bleibt Nein – auch nach dem Speichern', () => {
    expect(X.nearsOf(p).map((x) => [x.from.name, x.to.name])).toEqual([['Zink', 'Zinkorot'], ['Zopiklon', 'Zopiclon']]); expect(facts(p).some((x) => x.startsWith('Zink ('))).toBe(true);
    const n = X.nearsOf(p)[0]!; const yes = X.joinSame(p, n.from, n.to); expect(facts(yes)[0]).toContain('Genommen an 1 von 30 Tagen. Auch eingetragen als „Zink“'); expect(X.nearsOf(yes)).toHaveLength(1);
    const no = D.cleanProfile(JSON.parse(JSON.stringify(X.notSame(p, n.from, n.to))))!; expect(X.nearsOf(no).map((x) => x.from.name)).toEqual(['Zopiklon']); expect(no.meds!.same![0]!.id).toBe('s:zink>zinkorot');
  });
});
describe('A440 Nachtrag', () => {
  it('dieselbe Datei mit Stärke ergänzt nur, was leer ist', () => {
    const l = [o('18', 'Zopiclon'), o('19', 'Zopiclon')]; const a = X.addOnces(base({}), l, M.putOnce); const b = X.addOnces(a.p, l.map((x) => ({ ...x, str: '7,5 mg', dose: '1' })), M.putOnce);
    expect(b.r).toEqual({ added: 0, filled: 2, there: [] }); expect(b.p.meds!.once!.map((x) => x.str)).toEqual(['7,5 mg', '7,5 mg']); expect(X.addOnces(b.p, l.map((x) => ({ ...x, str: '3,75 mg' })), M.putOnce).p).toBe(b.p);
    expect(X.addOnces(M.dropOnce(a.p, l[0]!.id), l.map((x) => ({ ...x, str: '7,5 mg' })), M.putOnce).r.filled).toBe(1);
  });
});
