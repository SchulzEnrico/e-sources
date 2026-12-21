/** A442 (F-282, Lehren 317–318): Glattziehen – schwarzer Kaffee bleibt eine Frage, „So lassen“ wird gemerkt. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as D from './data';
import * as M from './meds';
import { NOTHING, sections, tonesOf } from './stats';
import * as T from './tidy';
import { POOL } from './pool';
import { longest, wordsIn } from '../ui/wordFit';

const fsName = 'node:fs'; // dynamisch – sonst scheitert tsc beim Bauen (keine Node-Typen)
const { readFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL, e: string) => string };
const css = readFileSync(new URL('../zen.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const at = Date.parse('2026-12-01T10:00:00Z');
const item = POOL.find((x) => x.name === 'Kaffee, schwarz')!; const cup = item.units[0]!;
const e = (id: string, day: string, x: Partial<D.Entry> = {}): D.Entry => ({ id, day: `2026-12-${day}`, cat: 'trinken', name: item.name, ref: item.id, unit: cup, amount: 1, time: '08:00', created: at, ...x });
const oat: D.Food = { id: 'oat', name: 'Oatly', cat: 'trinken', base: 'ml', per100: { kcal: { v: 60 } }, created: at };
const tile: D.Tile = { id: 't', cat: 'trinken', name: 'Kaffee mit Oatly', ref: item.id, units: [cup, 'ml'], use: { unit: cup, amount: 1, adds: [{ name: 'Oatly', ref: 'oat', part: 10 }] } };
const state = (entries: D.Entry[], tiles: D.Tile[] = [tile], foods: D.Food[] = [oat]): D.State => D.cleanState({ v: 1, active: 'p1', look: 'dark', changed: 1, foods, profiles: [{ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles, entries, notes: {} }] });
const P = (s: D.State) => s.profiles[0]!; const rows = (s: D.State) => T.rowsOf(s, P(s));
const picks = (l: T.Row[]) => Object.fromEntries(l.filter((r) => r.to).map((r) => [r.key, r.to!.key]));

describe('A442 Kachel mit „Dazu“, Eintrag ohne', () => {
  const s = state([e('1', '15'), e('2', '16', { adds: [{ name: 'Oatly', ref: 'oat', part: 10 }] })]);
  it('schwarzer Kaffee ist nie „sicher“, derselbe Name mit Milch schon', () => {
    const r = rows(s); expect(r.map((x) => [x.sure, x.days])).toEqual([[undefined, ['2026-12-15']], [true, ['2026-12-16']]]); expect(r[0]!.note).toBe('An diesem Tag steht nichts unter „Dazu“. Ja heißt: Oatly war auch da dabei.');
  });
  it('ohne Ja bleibt er schwarz; mit Ja kommt die Milch dazu', () => {
    const no = P(T.tidy(s, 'p1', picks(rows(s).filter((r) => r.sure)))!.state).entries; expect(no.map((x) => [x.name, x.adds?.length ?? 0])).toEqual([['Kaffee, schwarz', 0], ['Kaffee mit Oatly', 1]]);
    const n = T.tidy(s, 'p1', picks(rows(s)))!.state; expect(P(n).entries.map((x) => [x.name, x.adds])).toEqual([['Kaffee mit Oatly', [{ name: 'Oatly', ref: 'oat', part: 10 }]], ['Kaffee mit Oatly', [{ name: 'Oatly', ref: 'oat', part: 10 }]]]); expect(rows(n)).toEqual([]);
  });
  it('Kachel ohne „Dazu“ nur umbenannt: weiter sicher', () => { expect(rows(state([e('1', '15')], [{ ...tile, name: 'Kaffee', use: undefined }]))[0]!.sure).toBe(true); });
});
it('A442 Kennt die Kachel die Größe nicht, bleibt die des Eintrags – sonst fehlten die ml', () => {
  const f: D.Food = { ...oat, id: 'neu', name: 'Saft' }; const s = state([e('1', '15', { name: 'Saft alt', ref: 'alt', unit: 'glas', per: 250 })], [{ id: 't', cat: 'trinken', name: 'Saft', ref: 'neu', was: ['alt'], units: ['glas', 'ml'] }], [f, { ...f, id: 'alt', name: 'Saft alt', next: 'neu' }]);
  const n = T.tidy(s, 'p1', picks(rows(s)))!.state; expect(D.gramsOf(n, P(n).entries[0]!)).toBe(250);
});
describe('A442 „So lassen“', () => {
  const box = new Map<string, string>();
  beforeEach(() => { box.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) }); });
  it('je Person, je Name und vorgeschlagener Kachel; geht beim Löschen und Zurücknehmen mit', () => {
    const r = rows(state([e('1', '15')]))[0]!; const k = T.leftKey(r); expect(T.leftKey({ ...r, to: { key: 't:anders', name: 'x' } })).not.toBe(k);
    T.keepLeft('p1', [k]); T.keepLeft('p2', ['x']); expect(T.readLeft('p1')).toEqual([k]); T.usedSnap('p1'); expect(T.readLeft('p1')).toEqual([k]);
    T.dropSnap('p1'); expect(T.readLeft('p1')).toEqual([]); expect(T.readLeft('p2')).toEqual(['x']); T.keepLeft('p2', []); expect(T.readLeft('p2')).toEqual([]);
  });
});
describe('A442 Balken und Legende im Bericht (Enrico 12:15)', () => {
  const o = (day: string, name: string, group: string): M.Once => ({ id: day + name, day: `2026-12-${day}`, time: '20:30', group, name, created: at }) as M.Once;
  const p = D.cleanProfile({ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, meds: { ok: { at: 1, v: M.MED_CONSENT }, list: [{ id: 'z', name: 'Zinkorot', dose: '1', times: [], need: true, from: '2026-12-18', group: 'erg', created: at }], takes: [{ id: 't', med: 'z', day: '2026-12-20', time: '08:00', created: at }], once: [o('20', 'Zopiclon', 'benzo'), o('19', 'Pantoprazol', 'magen')] } })!;
  const days = ['18', '19', '20', '21'].map((d) => `2026-12-${d}`);
  it('zu jeder Zeile gehört die Art ihres Mittels, auch nach dem Sortieren am Tag', () => {
    const x = sections({ foods: [] }, p, days, (c) => c === 'medikation')[0]!; expect(x.tones).toHaveLength(x.facts.length);
    const of = Object.fromEntries(x.facts.map((f, i) => [f.split(/[ ,(]/)[0], x.tones![i]])); expect(of).toEqual({ Zinkorot: 'erg', Zopiclon: 'benzo', Pantoprazol: 'magen' });
    const d = x.rows.find((r) => r.day === '2026-12-20')!; expect(d.lines.map((l, i) => [l.slice(0, 5), d.tones![i]])).toEqual([['08:00', 'erg'], ['20:30', 'benzo']]);
  });
  it('Legende nennt nur Arten, die vorkommen; ohne Eintrag keine Balken', () => {
    expect(tonesOf(sections({ foods: [] }, p, days, (c) => c === 'medikation')[0]!).map((g) => g.name)).toEqual(['Schlaf- und Beruhigungsmittel', 'Magen und Darm', 'Nahrungsergänzung']);
    const none = sections({ foods: [] }, { ...p, meds: { ok: p.meds!.ok } }, days, (c) => c === 'medikation', true)[0]!; expect(none.facts).toEqual([NOTHING(days)]); expect(none.tones).toBeUndefined(); expect(tonesOf(none)).toEqual([]);
  });
});
describe('A442 Keine Silbentrennung (Enrico 12:28)', () => {
  it('ES-zen trennt nirgends Silben', () => { expect(css).not.toMatch(/hyphens:\s*(auto|manual)/); expect(css).toContain('hyphens: none'); });
  it('Raster aus Kacheln und Knöpfen werden nie schmaler als das längste Wort', () => {
    const grids = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter((m) => /\.(tiles|chips|dial__all)\b/.test(m[1]!) && /auto-fi(ll|t)/.test(m[2]!)); expect(grids.length).toBeGreaterThan(8);
    expect(grids.filter((m) => !m[2]!.includes('var(--word, 0px)')).map((m) => m[1]!.trim())).toEqual([]);
  });
  it('umbrechen darf eine Zeile nur bei Leerzeichen, Bindestrich und Schrägstrich', () => {
    expect(wordsIn('Trigger-Workbook: Was meine Worte auslösen')).toEqual(['Trigger-', 'Workbook:', 'Was', 'meine', 'Worte', 'auslösen']); expect(longest('Schlaf- und Beruhigungsmittel', (w) => w.length)).toBe('Beruhigungsmittel'.length); expect(longest('', () => 9)).toBe(0);
  });
});
