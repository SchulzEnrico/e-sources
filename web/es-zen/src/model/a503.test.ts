/** A503 (F-282): Schlaf mit „Zu Bett gegangen“, Frage beim ersten Öffnen, mehrere Antworten, Abgleich */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import { marksOf, mergeSides, toCells } from './merge';
import * as N from './night';
import { sections } from './stats';

const t = (s: string) => new Date(`${s}:00`).getTime();
const MIN = 60_000;
const base = (over: Partial<D.Profile> = {}): D.Profile => ({ ...D.addProfile(D.EMPTY, 'P', { kenn: { color: 1 }, accent: '#e4522c' }).profiles[0]!, ...over });
const bed = t('2026-12-24T23:10');

describe('A503 Ablauf einer Nacht', () => {
  const p = N.goToBed(base(), 'n1', bed);
  it('erst nach drei Stunden zählt Öffnen als Aufstehen', () => {
    expect(N.wakes(p.night, bed + 10 * MIN)).toBe(false); expect(N.wakes(p.night, bed + 180 * MIN)).toBe(true);
    expect(N.wakes({ ...p.night!, done: true }, bed + 500 * MIN)).toBe(false); expect(N.wakes(undefined, bed)).toBe(false);
  });
  it('nur das erste Öffnen hält die Zeit fest', () => {
    const q = N.getUp(p, t('2026-12-25T07:05')); expect(N.getUp(q, t('2026-12-25T09:00')).night!.up).toBe(t('2026-12-25T07:05')); expect(N.wakes(q.night, t('2026-12-25T09:00'))).toBe(false);
  });
  it('„Noch Nacht“ zählt als wach, danach fragt es frühestens nach einer halben Stunde', () => {
    const at = t('2026-12-25T03:12'); const q = N.stillNight(N.getUp(p, at), at + MIN);
    expect(q.night).toEqual({ id: 'n1', to: bed, woke: [at] }); expect(N.wakes(q.night, at + 10 * MIN)).toBe(false); expect(N.wakes(q.night, at + 40 * MIN)).toBe(true);
  });
  it('„Noch Nacht“ erst am Morgen getippt: aufgestanden ist man jetzt', () => {
    const at = t('2026-12-25T03:12'), now = t('2026-12-25T07:00'); expect(N.stillNight(N.getUp(p, at), now).night).toMatchObject({ woke: [at], up: now });
  });
  it('der Eintrag steht am Tag des Aufwachens, auch nach Mitternacht zu Bett', () => {
    expect(N.dayOfNight(bed, '07:05')).toBe('2026-12-25'); expect(N.dayOfNight(t('2026-12-25T00:40'), '07:05')).toBe('2026-12-25'); expect(N.dayOfNight(bed, '23:50')).toBe('2026-12-24');
  });
  it('spät geöffnet: Aufstehzeit wird nicht geraten', () => {
    expect(N.upOf({ id: 'a', to: bed, woke: [], up: t('2026-12-25T17:20') }, '06:30')).toEqual({ up: '06:30', guess: true });
    expect(N.upOf({ id: 'a', to: bed, woke: [], up: t('2026-12-25T07:05') }, '06:30')).toEqual({ up: '07:05', guess: false });
  });
  it('nie beantwortet: Beim nächsten Zubettgehen bleiben die Zeiten erhalten, einmal', () => {
    const q = N.goToBed(N.getUp(p, t('2026-12-25T07:05')), 'n2', t('2026-12-25T23:00'));
    expect(q.entries).toHaveLength(1); expect(q.entries[0]).toMatchObject({ id: 'n-n1', day: '2026-12-25', amount: 475, sleep: { to: '23:10', up: '07:05' } }); expect(q.night).toEqual({ id: 'n2', to: t('2026-12-25T23:00'), woke: [] });
  });
  it('Knopf am Abend, nicht gleich nach dem Aufstehen in der Nacht', () => {
    expect(N.offersBed(undefined, t('2026-12-24T18:59'))).toBe(false); expect(N.offersBed(undefined, t('2026-12-24T19:00'))).toBe(true); expect(N.offersBed(p.night, bed + MIN)).toBe(false);
    expect(N.offersBed({ ...p.night!, up: t('2026-12-25T04:30'), done: true }, t('2026-12-25T04:31'))).toBe(false);
    expect(N.offersBed({ ...p.night!, up: t('2026-12-25T07:00') }, t('2026-12-25T22:00'))).toBe(true);
  });
});
describe('A503 Antworten', () => {
  it('mehrere zugleich, Gegensätze lösen sich ab, noch einmal tippen nimmt zurück', () => {
    expect(['Nachtschweiß', 'Gefroren', 'Durchgeschlafen', 'Oft wach', 'Nachtschweiß'].reduce(N.toggleWord, [] as string[])).toEqual(['Gefroren', 'Oft wach']);
  });
  it('was Enrico genannt hat, ist dabei', () => { for (const w of ['Nachtschweiß', 'Zur Toilette aufgestanden', 'Gefroren', 'Schlecht eingeschlafen']) expect(N.SLEEP_WORDS).toContain(w); expect(new Set(N.SLEEP_WORDS).size).toBe(N.SLEEP_WORDS.length); });
  it('alte Einträge mit einer der drei Antworten bleiben lesbar', () => { for (const how of ['Durchgeschlafen', 'Oft wach', 'Kaum geschlafen']) { expect(N.wordsOf({ how, sleep: { to: '23:00', up: '07:00' } })).toEqual([how]); expect(N.SLEEP_WORDS).toContain(how); } });
  it('Text mit Anzahl, eigene Antworten ohne Komma', () => { expect(N.wordsText([N.WC, 'Gefroren'], 3)).toBe('Zur Toilette aufgestanden (3×), Gefroren'); expect(N.cleanWord('  Nachbarn,  laut ')).toBe('Nachbarn laut'); expect(N.sameWord('nachtschweiß', N.SLEEP_WORDS)).toBe('Nachtschweiß'); });
  it('Überblick zählt jede Antwort einzeln, eigene stehen wieder zur Wahl', () => {
    const e = (id: string, day: string, was: string[]): D.Entry => ({ id, day, cat: 'befinden', name: 'Schlaf', unit: 'schlaf', amount: 480, time: '07:00', how: was.join(', '), sleep: { to: '23:00', up: '07:00', was }, created: 1 });
    const p = base({ entries: [e('a', '2026-12-24', ['Nachtschweiß', 'Gefroren']), e('b', '2026-12-25', ['Nachtschweiß', 'Nachbarn laut'])] });
    const s = sections({ foods: [] }, p, ['2026-12-24', '2026-12-25'], (c) => c === 'schlaf')[0]!;
    expect(s.facts).toContain('Wie es ging: Nachtschweiß 2× · Gefroren 1× · Nachbarn laut 1×'); expect(N.ownWords(p)).toEqual(['Nachbarn laut']);
  });
  it('Unlesbares aus dem Speicher fällt weg, der Eintrag bleibt', () => {
    const p = D.cleanProfile({ ...base(), night: { id: 'x', to: 'nie' }, entries: [{ id: 's', day: '2026-12-25', cat: 'befinden', name: 'Schlaf', unit: 'schlaf', amount: 1, time: '07:00', created: 1, sleep: { to: '23:00', up: '07:00', was: ['Gefroren', 3], wc: 'x', woke: ['03:12', 'y'] } }] })!;
    expect(p.night).toBeUndefined(); expect(p.entries[0]!.sleep).toEqual({ to: '23:00', up: '07:00', was: ['Gefroren'], woke: ['03:12'] });
  });
  it('die laufende Nacht steht nie in einer Datei', () => { const p = N.goToBed(base(), 'n1', bed); expect(D.fileOf({ ...D.EMPTY, profiles: [p] }, p).profile.night).toBeUndefined(); });
});
describe('A503 Abgleich zweier Geräte', () => {
  const start = N.goToBed(base(), 'n1', bed); const marks = marksOf(toCells(start, []));
  const both = (a: D.Profile, b: D.Profile) => mergeSides({ profile: a, foods: [], at: 5 }, { profile: b, foods: [], at: 9 }, marks).profile;
  const a = N.getUp(start, t('2026-12-25T07:05')), b = N.getUp(start, t('2026-12-25T08:00'));
  it('beide geöffnet: die frühere Aufstehzeit gilt, egal in welcher Richtung', () => { expect(both(a, b).night!.up).toBe(t('2026-12-25T07:05')); expect(both(b, a).night!.up).toBe(t('2026-12-25T07:05')); });
  it('auf einem beantwortet: Das andere fragt nicht mehr, und es ist ein einziger Eintrag', () => {
    const say = (p: D.Profile): D.Profile => N.closeNight({ ...p, entries: [N.nightEntry(p.night!, { to: '23:10', up: '07:05', was: ['Gefroren'] }, 7)] }, 'n1');
    const r = both(say(a), b); expect(r.night!.done).toBe(true); expect(r.entries).toHaveLength(1); expect(both(say(a), say(b)).entries).toHaveLength(1);
  });
  it('„Noch Nacht“ am einen Gerät hebt die Zeit am anderen auf', () => { const at = t('2026-12-25T03:12'); const w = N.stillNight(N.getUp(start, at), at); expect(both(w, N.getUp(start, at)).night).toEqual({ id: 'n1', to: bed, woke: [at] }); });
  it('neue Nacht schlägt alte', () => { const n = N.goToBed(start, 'n2', t('2026-12-25T22:00')); expect(both(n, a).night!.id).toBe('n2'); });
});
describe('A503 letzte Kombination (Enrico 24.12. 17:59)', () => {
  const kaffee = { id: 'k', name: 'Kaffee', cat: 'trinken' as const, units: ['ml'], ref: 'kaffee' };
  const e = (id: string, created: number, adds?: D.Add[]): D.Entry => ({ id, day: '2026-12-24', cat: 'trinken', name: 'Kaffee', ref: 'kaffee', unit: 'ml', amount: 200, time: '08:00', created, ...(adds ? { adds } : {}) });
  const oat = (n: number): D.Add => ({ name: 'Oatly', ref: 'o', unit: 'ml', amount: n }); const milk: D.Add = { name: 'Milch', ref: 'm', unit: 'ml', amount: 30 };
  it('das Neueste zuerst, jede Kombination einmal mit ihrer letzten Menge', () => { const p = base({ entries: [e('a', 1, [oat(100)]), e('b', 2, [milk]), e('c', 3), e('d', 4, [oat(300)])] }); expect(D.mixesOf(p, kaffee)).toEqual([[oat(300)], [], [milk]]); });
  it('zuletzt pur steht als pur vorn', () => { const p = base({ entries: [e('a', 1, [oat(100)]), e('c', 3)] }); expect(D.mixesOf(p, kaffee)[0]).toEqual([]); });
  it('beim Ändern zählt der Eintrag selbst nicht mit', () => { const p = base({ entries: [e('a', 1, [milk]), e('b', 2, [oat(100)])] }); expect(D.mixesOf(p, kaffee, 'b')).toEqual([[milk]]); });
  it('gedrückt nur bei gleicher Menge, Reihenfolge egal', () => { expect(D.sameMix([oat(1), milk], [milk, oat(1)])).toBe(true); expect(D.sameMix([oat(1)], [oat(2)])).toBe(false); expect(D.sameMix([], [])).toBe(true); });
});
