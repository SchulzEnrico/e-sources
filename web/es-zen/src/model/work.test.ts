import { describe, expect, it } from 'vitest';
import * as D from './data';
import { outFile } from './folderData';
import { marksOf, mergeSides, toCells } from './merge';
import * as St from './stats';
import { tables } from './table';
import { switchTip, tipsOf, workTips } from './tips';
import * as W from './work';

const T = '2026-12-17'; let k = 0; const S = { foods: [] as D.Food[] };
const w = (from: string, to: string, pause = 0, ago = 0, o: Partial<W.Shift> = {}): W.Shift => ({ id: `w${k++}`, day: D.addDays(T, -ago), from, to, pause, created: k, ...o });
const base = (): D.Profile => D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#e4522c' }))!;
const p = (...work: W.Shift[]): D.Profile => ({ ...base(), work }); const again = (x: D.Profile) => D.cleanProfile(JSON.parse(JSON.stringify(x)))!;
const ids = (...work: W.Shift[]) => W.workNotes(p(...work), T).map((x) => x.id);

describe('Arbeit und Erholung', () => {
  it('rechnet über Mitternacht und ohne Pause', () => { expect(W.workedOf(w('22:00', '06:00', 30))).toBe(450); expect(W.workDay(p(w('08:00', '16:30', 30)), T)).toEqual({ worked: 480, pause: 30, rest: null }); });
  it('§ 3: erst über 10 Stunden', () => { expect(ids(w('08:00', '18:45', 45))).toEqual([]); expect(ids(w('08:00', '18:46', 45))).toEqual(['tag']); });
  it('§ 4: 30 Minuten über 6 Stunden, 45 über 9; genau an der Grenze nicht', () => {
    expect(ids(w('08:00', '14:00'))).toEqual([]); expect(ids(w('08:00', '14:01'))).toEqual(['pause']); expect(ids(w('08:00', '17:30', 30))).toEqual([]); expect(ids(w('08:00', '17:31', 30))).toEqual(['pause']); expect(ids(w('08:00', '17:46', 45))).toEqual([]);
    expect(ids(w('08:00', '12:00'), w('12:30', '16:30'))).toEqual([]); expect(ids(w('08:00', '12:00'), w('12:10', '16:10'))).toEqual(['pause']);
  });
  it('§ 5: 11 Stunden bis zum nächsten Beginn, auch nach einer Nachtschicht', () => {
    expect(ids(w('12:00', '21:00', 30, 1), w('08:00', '12:00'))).toEqual([]); expect(ids(w('12:00', '21:01', 30, 1), w('08:00', '12:00'))).toEqual(['ruhezeit']);
    expect(ids(w('22:00', '06:00', 30, 1), w('14:00', '18:00'))).toEqual(['ruhezeit']); expect(ids(w('08:00', '12:00'), w('18:00', '20:00'))).toEqual([]);
  });
  it('ab 55 Stunden in 7 Tagen; unter 19 keine Einordnung', () => {
    const l = [0, 1, 2, 3, 4].map((i) => w('07:00', '18:45', 45, i)); expect(W.workNotes(p(...l), T).map((x) => x.id)).toEqual(['tag', 'woche']); expect(W.weekNote(p(...l.slice(1)), T)).toBeNull();
    expect(W.weekNotes(p(...l), T).find((x) => x.id === 'tag')!.text).toContain('An 5 Tagen'); const q = p(...l); expect(W.workNotes({ ...q, base: { ...q.base, birthYear: new Date().getFullYear() - 17 } }, T)).toEqual([]);
  });
  it('erkennt Überschneidungen und zählt denselben Eintrag nur einmal', () => {
    const a = w('22:00', '06:00', 0, 1); expect(W.clash(p(a), w('05:00', '09:00'))).toBe(a); expect(W.clash(p(a), w('06:00', '09:00'))).toBeUndefined(); expect(W.clash(p(a), a)).toBeUndefined(); expect(W.workDay(p(w('08:00', '12:00'), w('08:00', '12:00')), T)!.worked).toBe(240);
  });
  it('Schlaf: nur im Vergleich mit sich selbst und nur mit genug Nächten', () => {
    const n = (ago: number, up: string): D.Entry => ({ id: `s${k++}`, day: D.addDays(T, -ago), cat: 'befinden', name: 'Schlaf', unit: 'schlaf', amount: 1, time: up, sleep: { to: '23:00', up }, created: k }); const days = (a: number, b: number, up: string) => Array.from({ length: b - a }, (_, i) => n(a + i, up));
    const q = (...l: D.Entry[][]) => W.sleepNote({ ...base(), entries: l.flat() }, T)?.id; expect(q(days(0, 7, '05:00'), days(7, 20, '06:30'))).toBe('schlaf'); expect(q(days(0, 7, '06:00'), days(7, 20, '06:30'))).toBeUndefined(); expect(q(days(0, 4, '04:00'), days(7, 20, '06:30'))).toBeUndefined(); expect(q(days(0, 7, '04:00'))).toBeUndefined();
  });
  it('abschaltbar, am Eintrag und im Überblick', () => { const q = p(w('08:00', '20:00')); expect(workTips(q, T, T)).toHaveLength(2); expect(tipsOf(S, q, [], T, T).map((x) => x.area)).toEqual(['Arbeit und Erholung', 'Arbeit und Erholung']); const off = switchTip(q, 'arbeit', false); expect(workTips(off, T, T)).toEqual([]); expect(tipsOf(S, off, [], T, T)).toEqual([]); });
});
describe('Arbeit: Speichern und Mitnehmen', () => {
  it('Unsinn fällt weg, Gelöschtes bleibt gelöscht', () => {
    expect(again({ ...base(), work: [w('08:00', '08:00'), w('8', '9'), w('08:00', '12:00', -5)] as W.Shift[] }).work).toHaveLength(1);
    const a = w('08:00', '12:00'); const q = again(p(a)); const d = again(W.dropShift(q, a.id)); expect(W.workOf(d, T)).toEqual([]); expect(D.usedDays(d)).toEqual([]);
    const side = (profile: D.Profile, at = 1) => ({ profile, foods: [], at }); const marks = marksOf(toCells(q, [])); const other = again(W.putShift(q, w('13:00', '15:00')));
    for (const m of [mergeSides(side(d), side(other), marks), mergeSides(side(other), side(d), marks)]) expect(W.workOf(m.profile, T).map((x) => x.from)).toEqual(['13:00']);
  });
  it('steht in Überblick und Tabelle, ohne Einordnung; in der Workbook-Sicherung nicht', () => {
    const q = p(w('12:00', '21:30', 30, 1), w('08:00', '20:00', 0, 0, { note: 'Messe' })); const days = [D.addDays(T, -1), T]; const x = St.sections(S, q, days).find((y) => y.id === 'arbeit')!;
    expect(x.used).toBe(2); expect(x.facts).toContain('Kürzeste Zeit zwischen Feierabend und Arbeitsbeginn: 10 Std. 30 Min.'); expect(JSON.stringify(x)).not.toMatch(/Arbeitszeitgesetz|Messe/);
    const t = tables(S, q, days, (c) => c === 'arbeit')[0]!; expect(t.name).toBe('Arbeit_und_Erholung.csv'); expect(t.text).toContain('17.12.2026;08:00;20:00;0;12;10,5'); expect(St.sections(S, St.toggleCat(q, 'arbeit'), days).some((y) => y.id === 'arbeit')).toBe(false);
    const s = { ...D.EMPTY, profiles: [q], active: q.id }; expect(outFile(s, q, false).text).not.toContain('"work"'); expect(W.workOf(D.loadFile({ ...D.EMPTY, profiles: [{ ...q, work: undefined }], active: q.id }, D.fileOf(s, q), 'add').profiles[0]!, T)).toHaveLength(1);
  });
});
