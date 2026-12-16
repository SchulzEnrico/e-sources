import { describe, expect, it } from 'vitest';
import * as B from './books';
import * as D from './data';

const T = '2026-12-16';
const start = () => D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' });
const prof = (s: D.State) => D.activeProfile(s)!;
const fid = (b: B.Book, name: string, k = 0) => B.fieldsOf(b).filter((x) => x.name === name)[k]!.id;
/** Datei, wie sie aus anderen Dokumenten übernommen wird: eigene Ids, eine zusätzliche Frage, eine Seite ohne Datum */
function file(s: D.State): D.ZenFile {
  const b: B.Book = { ...B.copyBook(B.TEMPLATES[0]!), id: 'imp' };
  b.parts[1]!.fields.push({ id: 'neu', kind: 'lang', name: 'Weiterverarbeitung' });
  const page = (id: string, o: Partial<B.Page>): B.Page => ({ ...B.newPage('imp', T, '10:00'), id, values: { [fid(b, 'Auslöser')]: `Anlass ${id}`, [fid(b, 'Raum zum Kritzeln', 1)]: { s: [{ c: 0, w: 6, p: [1, 1, 2, 2] }] }, neu: 'später' }, ...o });
  const eigen: B.Book = { ...B.emptyBook('Muster'), id: 'muster' };
  const raw = { app: 'es-zen', v: 1, saved: '', into: true, foods: [], profile: { ...prof(s), entries: [], books: [b, eigen], pages: [page('a', {}), page('b', { undated: true })], rules: { name: 'Spielregeln', list: [{ id: 'r1', text: 'Erst atmen', created: 1 }, { id: 'r2', text: 'Nachfragen', created: 1 }] } } };
  return D.readFile(JSON.stringify(raw))!;
}

describe('A356 Übernahme in die Workbooks', () => {
  it('sortiert in das vorhandene Workbook ein, Fragen finden sich über den Namen, fehlende kommen dazu', () => {
    let s = start(); const mine = B.copyBook(B.TEMPLATES[0]!);
    s = D.editProfile(s, s.active!, (p) => B.putRule(B.putBook(p, mine), B.newRule('Erst atmen')));
    const f = file(s); const p = prof(D.loadFile(s, f, 'add'));
    expect(p.books.map((b) => b.name)).toEqual(['Moment betrachten', 'Muster']);
    const a = p.pages.find((x) => x.id === 'a')!; const b = p.books[0]!;
    expect(a.book).toBe(mine.id); expect(a.values[fid(mine, 'Auslöser')]).toBe('Anlass a');
    expect(B.isInk(a.values[fid(mine, 'Raum zum Kritzeln', 1)])).toBe(true); expect(a.values[fid(mine, 'Raum zum Kritzeln', 0)]).toBeUndefined();
    expect(b.parts[1]!.fields.at(-1)!.name).toBe('Weiterverarbeitung'); expect(a.values.neu).toBe('später');
    expect(p.rules.name).toBe('Spielregeln'); expect(p.rules.list.map((r) => r.text)).toEqual(['Erst atmen', 'Nachfragen']);
  });
  it('zweimal laden verdoppelt nichts; ohne vorhandenes Workbook kommt es ganz dazu', () => {
    const s = start(); const f = file(s); const once = D.loadFile(s, f, 'add'); const p = prof(D.loadFile(once, f, 'add'));
    expect(p.books).toEqual(prof(once).books); expect(p.pages).toHaveLength(2); expect(p.rules.list).toHaveLength(2); expect(p.books).toHaveLength(2);
  });
  it('was man selbst schon geschrieben hat, bleibt', () => {
    const s = start(); const f = file(s); let t = D.loadFile(s, f, 'add');
    t = D.editProfile(t, t.active!, (p) => B.setValue(p, p.pages.find((x) => x.id === 'a')!, B.fieldsOf(p.books[0]!).find((x) => x.name === 'Auslöser')!, 'Mein Text'));
    const p = prof(D.loadFile(t, f, 'add')); expect(B.excerpt(p, p.pages.find((x) => x.id === 'a')!)).toBe('Mein Text');
  });
  it('ohne Datum: im Workbook ja, an keinem Tag; bleibt nach dem Speichern so', () => {
    const s = start(); const t = D.cleanState(JSON.parse(JSON.stringify(D.loadFile(s, file(s), 'add')))); const p = prof(t);
    expect(B.pagesOn(p, T).map((x) => x.id)).toEqual(['a']); expect(B.pagesOf(p, 'imp').map((x) => x.id)).toEqual(['a', 'b']); expect(p.pages.find((x) => x.id === 'b')!.undated).toBe(true);
    expect(D.usedDays(prof(D.editProfile(t, p.id, (x) => ({ ...x, pages: x.pages.filter((y) => y.undated) }))))).toEqual([]);
  });
});
