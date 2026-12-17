import { describe, expect, it } from 'vitest';
import * as B from './books';
import * as D from './data';
import { mark, outFile, outMark, takeFile, takenText } from './folderData';
import { fromCells, toCells } from './merge';

const T = '2026-12-17';
const start = () => { const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2, photo: 'data:image/png;base64,AAAA' }, accent: '#e4522c' }); return { s, pid: s.active! }; };
const me = (s: D.State) => D.activeProfile(s)!;
const book: B.Book = { id: 'b1', name: 'Meine Muster', about: '', created: 1, parts: [{ id: 'p1', name: 'Muster', fields: [{ id: 'f1', kind: 'lang', name: 'Woran' }] }] };
const page = (id: string, text: string, o: Partial<B.Page> = {}): B.Page => ({ id, book: 'b1', day: T, time: '', status: 'neu', values: { f1: text }, created: 1, ...o });
const file = (pages: B.Page[], into = true) => JSON.stringify({ app: 'es-zen', v: 1, into, saved: '', foods: [], profile: { id: 'x', name: 'x', books: [book], pages, rules: { name: 'Meine Spielregeln', list: [{ id: 'r1', text: 'Erst atmen', created: 1 }] } } });
describe('Verbundener Ordner', () => {
  it('übernimmt eine Datei genau einmal – Gelöschtes kommt nicht zurück, auch nicht auf dem zweiten Gerät', () => {
    const { s, pid } = start(); const t = takeFile(s, pid, file([page('a', 'eins'), page('b', 'zwei')]))!;
    expect(takenText(t)).toBe('Übernommen: 2 Einträge in Workbooks, 1 Satz zum Merken');
    const gone = D.editProfile(t.state, pid, (p) => ({ ...p, pages: p.pages.filter((x) => x.id !== 'a') })); expect(takeFile(gone, pid, file([page('a', 'eins'), page('b', 'zwei')]))).toBeNull();
    const other = fromCells(me(s), toCells(me(gone), [])).profile; expect(other.got).toEqual(me(gone).got); expect(D.cleanProfile(JSON.parse(JSON.stringify(me(gone))))!.got).toHaveLength(1);
  });
  it('neuere Fassung eines Eintrags gilt, ältere nicht; nichts Neues bleibt still', () => {
    const { s, pid } = start(); let x = takeFile(s, pid, file([page('a', 'eins', { changed: 50 })]))!.state;
    const old = takeFile(x, pid, file([page('a', 'alt', { changed: 20 })]))!; expect(old.pages).toBe(0); expect(takenText(old)).toBe(''); x = old.state;
    x = takeFile(x, pid, file([page('a', 'neu', { changed: 90 })]))!.state; expect(me(x).pages[0]!.values.f1).toBe('neu'); expect(me(x).rules.list).toHaveLength(1);
  });
  it('Sicherungen, Fremdes und andere Profile bleiben außen vor', () => {
    const { s, pid } = start(); expect(takeFile(s, pid, file([page('a', 'x')], false))).toBeNull(); expect(takeFile(s, pid, '{"a":1}')).toBeNull(); expect(takeFile(s, pid, 'Bild')).toBeNull(); expect(takeFile(s, 'weg', file([]))).toBeNull();
    const two = D.addProfile(s, 'Zwei', { kenn: { color: 3 }, accent: '#e4522c' }); expect(takeFile(two, pid, file([page('a', 'x')]))!.state.active).toBe(two.active);
  });
  it('Sicherung: ab Werk nur Workbooks, kann beim Laden nichts ersetzen; auf Wunsch alles', () => {
    const { s, pid } = start(); let x = takeFile(s, pid, file([page('a', 'eins')]))!.state; x = D.editProfile(x, pid, (p) => ({ ...p, notes: { [T]: 'geheim' }, base: { weights: [{ day: T, kg: 80 }] } }));
    const at = new Date(2026, 11, 17, 7); const few = outFile(x, me(x), false, at); const all = outFile(x, me(x), true, at);
    expect(few.name).toBe('ES-zen_Workbooks_Probe_2026-12-17.json'); expect(few.text).not.toMatch(/geheim|"kg"|base64/); expect(few.text).toContain('eins'); expect(D.readFile(few.text)!.into).toBe(true);
    expect(all.name).toBe('ES-zen_Probe_2026-12-17.json'); expect(all.text).toContain('geheim'); expect(D.readFile(all.text)!.into).toBeUndefined();
    const y = D.editProfile(x, pid, (p) => ({ ...p, notes: {} })); expect(outMark(y, me(y), false)).toBe(outMark(x, me(x), false)); expect(outMark(y, me(y), true)).not.toBe(outMark(x, me(x), true)); expect(mark('a')).not.toBe(mark('b'));
  });
});
