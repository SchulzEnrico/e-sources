/** A439 (F-282, Lehren 311–312): gleiche Mittel zusammenzählen, Nachtragen per Datei, Einnahmen bei Bedarf in einer Zeile. */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import * as X from './medSame';
import { takeFile } from './folderData';
import { sections } from './stats';
import medsUi from '../ui/Meds.tsx?raw';

const at = Date.parse('2026-12-01T10:00:00Z');
const base = (meds: Partial<M.MedArea>, more: object = {}): D.Profile => D.cleanProfile({ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, meds: { ok: { at: 1, v: M.MED_CONSENT }, ...meds }, ...more })!;
const o = (day: string, name: string, x: Partial<M.Once> = {}): M.Once => ({ id: `o${day}${name}${x.str ?? ''}`, day, time: '20:30', group: 'benzo', name, created: at, ...x });
const days = Array.from({ length: 30 }, (_, i) => M.plusDays('2026-12-21', i - 29));
const facts = (p: D.Profile) => sections({ foods: [] }, { ...p, view: { ...(p.view ?? {}), on: ['medikation'] } as never }, days, (c) => c === 'medikation')[0]?.facts ?? [];
const FIVE = ['2026-12-15', '2026-12-16', '2026-12-18', '2026-12-19', '2026-12-20'];

describe('A439 gleiche Mittel zusammen (Enrico 10:29 „Ich habe zopiclon viel öfter genommen“)', () => {
  it('verschieden geschrieben, mit und ohne Stärke, andere Art, aus Gewohnheiten und aus dem Plan bei Bedarf: ein Mittel, jeder Tag einmal', () => {
    const p = base({
      once: [o(FIVE[0]!, 'Zopiclon 7,5 mg'), o(FIVE[1]!, 'zopiclon', { str: '7.5 mg' }), o(FIVE[1]!, 'Zopiclon', { str: '7,5mg', id: 'doppelt' }), o(FIVE[2]!, 'Zopiclon', { group: 'med' })],
      list: [{ id: 'm1', name: 'Zopiclon', strength: '7,5 mg', dose: '1 Tablette', times: [], need: true, from: '2026-12-01', group: 'benzo', created: at }], takes: [{ id: 't1', med: 'm1', day: FIVE[4]!, time: '20:10', created: at }],
    }, { habitSet: { ok: { at: 1, v: 99 } }, habits: [] });
    const l = X.sameFacts(p, days); expect(l).toHaveLength(1);
    expect(l[0]).toBe('Zopiclon (Schlaf- und Beruhigungsmittel): an 4 von 30 Tagen (7,5 mg an 3 Tagen, ohne Angabe der Stärke an 1 Tag)');
    expect(facts(p).join('\n')).toContain('an 4 von 30 Tagen');
  });
  it('anderer Name zählt nur nach einem Ja, Trennen geht zurück, die Einträge bleiben', () => {
    let p = base({ once: [...FIVE.slice(0, 4).map((d) => o(d, 'Schlaftablette')), o(FIVE[4]!, 'Zopiclon', { str: '7.5 mg' })] });
    expect(X.sameFacts(p, days)).toHaveLength(2);
    const [neu, alt] = X.namesOf(p); expect(alt!.days).toEqual(FIVE.slice(0, 4)); const before = JSON.stringify(p.meds!.once);
    p = X.joinSame(p, alt!, neu!);
    expect(X.sameFacts(p, days)).toEqual(['Zopiclon (Schlaf- und Beruhigungsmittel): an 5 von 30 Tagen (ohne Angabe der Stärke an 4 Tagen, 7,5 mg an 1 Tag). Auch eingetragen als „Schlaftablette“']);
    expect(JSON.stringify(p.meds!.once)).toBe(before); expect(D.cleanProfile(JSON.parse(JSON.stringify(p)))!.meds!.same).toEqual(p.meds!.same);
    expect(sections({ foods: [] }, p, days, (c) => c === 'medikation')[0]!.rows[0]!.lines[0]).toContain('zählt zu Zopiclon');
    expect(X.sameFacts(X.answerSame(p, p.meds!.same![0]!.id, false), days)).toHaveLength(2);
  });
  it('ohne Namen eingetragen („Schlaf- und Beruhigungsmittel“) lässt sich zuordnen; Kreise enden', () => {
    let p = base({ once: [o(FIVE[0]!, ''), o(FIVE[1]!, 'Zopiclon')] }); const n = X.namesOf(p); const no = n.find((x) => x.key === '~benzo')!; const zo = n.find((x) => x.key === 'zopiclon')!;
    p = X.joinSame(p, no, zo); expect(X.sameFacts(p, days)[0]).toContain('an 2 von 30 Tagen');
    p = X.joinSame(p, zo, no); expect(X.sameFacts(p, days)).toHaveLength(1);
  });
  it('umbenannt: fragt nur, legt nie von selbst zusammen; Arnika als Globuli und Salbe bleibt getrennt', () => {
    let p = base({ once: [o(FIVE[0]!, 'Altname'), o(FIVE[1]!, 'Arnika', { group: 'homoe' }), o(FIVE[2]!, 'Arnika', { group: 'haut' })] });
    p = X.askSame(p, { name: 'Altname', group: 'benzo' }, { name: 'Zopiclon', group: 'benzo', str: '7,5 mg' });
    expect(X.asksOf(p).map((x) => [x.was, x.name])).toEqual([['Altname', 'Zopiclon']]); expect(X.sameFacts(p, days)).toHaveLength(3);
    expect(X.askSame(p, { name: 'Zopiclon', group: 'benzo' }, { name: 'zopiclon 7.5 mg', group: 'benzo' })).toBe(p);
    expect(X.sameFacts(X.answerSame(p, X.asksOf(p)[0]!.id, true), days)[0]).toContain('Zopiclon');
  });
  it('Stärke: Komma, Punkt und Leerzeichen gleich, Tausenderpunkt bleibt; nur eine Zahl als Menge ist lesbar', () => {
    expect(X.strKey('7,5 mg')).toBe(X.strKey('7.50mg')); expect(X.strKey('1.000 I.E.')).not.toBe(X.strKey('1 I.E.')); expect(X.strShow('7.5 mg')).toBe('7,5 mg');
    expect(X.sameFacts(base({ once: [o(FIVE[0]!, 'Spiriva', { group: 'asthma', dose: '2' })] }), days)[0]).toBe('Spiriva (Asthma und Inhalation), Menge 2: an 1 von 30 Tagen');
  });
  it('Abgleich: der neuere Stand der Antwort gilt', () => {
    const s = (is: M.Same['is'], changed: number): M.MedArea => ({ ok: { at: 1, v: M.MED_CONSENT }, same: [{ id: 's:a', from: 'a', was: 'A', to: 'b', name: 'B', is, created: 5, changed }] });
    expect(M.mergeMeds(s('yes', 9), s('ask', 6)).same![0]!.is).toBe('yes'); expect(M.mergeMeds(s('yes', 6), s('no', 9)).same![0]!.is).toBe('no');
  });
});
describe('A439 Nachtragen per Datei', () => {
  const file = JSON.stringify({ app: 'es-zen', v: 1, into: true, saved: '', foods: [], profile: { id: 'import', name: 'Nachtrag', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, meds: { ok: { at: 1, v: M.MED_CONSENT }, once: FIVE.map((day) => ({ id: `n-${day}`, day, time: '20:00', till: '21:00', group: 'benzo', name: 'Zopiclon', created: at })) } } });
  const st = (p: D.Profile): D.State => ({ v: 1, active: p.id, profiles: [p], foods: [], look: 'dark', changed: 0 });
  it('trägt nur fehlende Tage nach, fragt bei anderem Namen, zweimal laden ändert nichts', () => {
    const p = base({ once: [o(FIVE[4]!, 'Zopiclon', { str: '7.5 mg' }), o(FIVE[0]!, 'Schlaftablette')] }); const t = takeFile(st(p), 'p1', file)!; expect(t.meds).toBe(3);
    const q = t.state.profiles[0]!; expect(q.meds!.once).toHaveLength(5); expect(X.asksOf(q)).toHaveLength(1);
    expect(X.sameFacts(X.answerSame(q, X.asksOf(q)[0]!.id, true), days)[0]).toContain('an 5 von 30 Tagen');
    expect(M.medLineText(M.medLinesOf(q as never, [FIVE[1]!])[0]!)).toContain('20:00–21:00  Zopiclon');
    const again = D.loadFile(t.state, { ...D.readFile(file)!, profile: { ...D.readFile(file)!.profile, id: 'p1' } }, 'add'); expect(again.profiles[0]!.meds!.once).toHaveLength(5);
  });
  it('ohne eigene Einwilligung kommt nichts dazu – auch nicht die Einwilligung', () => {
    const p = { ...base({}), meds: undefined }; const r = takeFile(st(p), 'p1', file)!; expect(r.state.profiles[0]!.meds?.once ?? []).toHaveLength(0); expect(M.medsOk(r.state.profiles[0]!)).toBe(false);
  });
});
describe('A439 Plan in „Oft genutzt“', () => {
  it('ab der dritten Einnahme „+2“ und die letzte in einer Zeile; nach dem Entfernen bleibt der Fokus in der Kachel', () => {
    expect(medsUi).toContain('TAKES_SHOWN = 2'); expect(medsUi).toContain('many && !all ? list.slice(-1) : list'); expect(medsUi).toContain('M.untake(y, t.id)); toRow(r.med.id)');
  });
});
