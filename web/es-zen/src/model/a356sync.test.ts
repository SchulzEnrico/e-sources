import { describe, expect, it } from 'vitest';
import * as B from './books';
import { makeSecret, readBox, seal, unseal } from './cipher';
import * as D from './data';
import { type Marks, fromCells, marksOf, mergeSides, toCells } from './merge';

const T = '2026-12-16';
const e = (id: string, o: Partial<D.Entry> = {}): D.Entry => ({ id, day: T, cat: 'essen', name: 'Brot', unit: 'sch', amount: 1, time: '08:00', created: 1, ...o });
const make = (): D.Profile => {
  const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' }, [{ id: 'k1', cat: 'essen', name: 'Brot', units: ['sch'] }, { id: 'k2', cat: 'trinken', name: 'Wasser', units: ['gl'] }], { weights: [{ day: T, kg: 70 }], height: 180 });
  const b = B.copyBook(B.TEMPLATES[0]!); let p = B.putBook(D.activeProfile(s)!, b);
  p = B.setValue(p, { ...B.newPage(b.id, T, '10:00'), id: 'p1' }, B.fieldsOf(b)[0]!, 'Anlass');
  return D.cleanProfile(JSON.parse(JSON.stringify({ ...p, entries: [e('a'), e('b')], notes: { [T]: 'Notiz' } })))!;
};
const side = (profile: D.Profile, at = 1, foods: D.Food[] = []) => ({ profile, foods, at });
const marks = (p: D.Profile): Marks => marksOf(toCells(p, []));
const ids = (l: { id: string }[]) => l.map((x) => x.id);

describe('A356 Zusammenführen', () => {
  it('zerlegen und zusammensetzen ergibt dasselbe Profil', () => { const p = make(); expect(marks(fromCells(p, toCells(p, [])).profile)).toEqual(marks(p)); expect(fromCells(p, toCells(p, [])).profile.pages).toEqual(p.pages); });
  it('beide Seiten ergänzen: alles bleibt, egal von welcher Seite man schaut', () => {
    const p = make(); const a = { ...p, entries: [...p.entries, e('hier', { created: 5 })] }; const b = { ...p, entries: [...p.entries, e('dort', { created: 4 })], tiles: [...p.tiles, { id: 'k3', cat: 'essen' as const, name: 'Suppe', units: ['te'] }] };
    const x = mergeSides(side(a), side(b), marks(p)); const y = mergeSides(side(b), side(a), marks(p));
    expect(ids(x.profile.entries)).toEqual(['a', 'b', 'dort', 'hier']); expect(ids(x.profile.tiles)).toEqual(['k1', 'k2', 'k3']); expect(marksOf(x.cells)).toEqual(marksOf(y.cells));
  });
  it('Löschen kommt an, Ändern schlägt Löschen', () => {
    const p = make(); const a = { ...p, entries: p.entries.filter((x) => x.id !== 'a') };
    expect(ids(mergeSides(side(p), side(a), marks(p)).profile.entries)).toEqual(['b']); expect(ids(mergeSides(side(a), side(p), marks(p)).profile.entries)).toEqual(['b']);
    const b = { ...p, entries: p.entries.map((x) => (x.id === 'a' ? { ...x, amount: 3, changed: 9 } : x)) };
    expect(mergeSides(side(a), side(b), marks(p)).profile.entries.find((x) => x.id === 'a')!.amount).toBe(3);
  });
  it('zwei Texte zur selben Frage bleiben beide stehen; verschiedene Fragen stören sich nicht', () => {
    const p = make(); const [f1, f2] = B.fieldsOf(p.books[0]!) as [B.Field, B.Field]; const pg = p.pages[0]!;
    const a = B.setValue(p, pg, f1, 'Von hier'); const b = B.setValue(B.setValue(p, pg, f1, 'Von dort'), pg, f2, 'Gefühl');
    const v = mergeSides(side(a), side(b, 2), marks(p)).profile.pages[0]!.values; expect(v[f1.id]).toContain('Von hier'); expect(v[f1.id]).toContain('Von dort'); expect(v[f2.id]).toBe('Gefühl');
    const n = mergeSides(side({ ...p, notes: { [T]: 'Notiz und mehr' } }), side({ ...p, notes: { [T]: 'Notiz' } }), {}).profile.notes[T]; expect(n).toBe('Notiz und mehr');
  });
  it('Eintrag hier gelöscht, dort weitergeschrieben: er bleibt mit allen Antworten', () => {
    const p = make(); const [f1, f2] = B.fieldsOf(p.books[0]!) as [B.Field, B.Field]; const a = { ...p, pages: [] }; const b = B.setValue(p, p.pages[0]!, f2, 'Nachtrag');
    for (const m of [mergeSides(side(a), side(b), marks(p)), mergeSides(side(b), side(a), marks(p))]) expect(m.profile.pages[0]!.values).toEqual({ [f1.id]: 'Anlass', [f2.id]: 'Nachtrag' });
    expect(mergeSides(side(a), side(p), marks(p)).profile.pages).toEqual([]);
  });
  it('ohne gemerkten Stand wird nur ergänzt; ein fast leerer Stand leert nichts', () => {
    const p = make(); const a = { ...p, entries: [e('x')] }; expect(ids(mergeSides(side(a), side(p), {}).profile.entries).sort()).toEqual(['a', 'b', 'x']);
    const viel = { ...p, entries: Array.from({ length: 30 }, (_, i) => e(`e${i}`)) }; const leer = { ...viel, entries: [], pages: [], notes: {} };
    expect(mergeSides(side(viel), side(leer), marks(viel)).profile.entries).toHaveLength(30);
  });
  it('gelöschte Frage, zu der anderswo geantwortet wurde, kommt ausgeblendet zurück', () => {
    const p = make(); const f2 = B.fieldsOf(p.books[0]!)[1]!; const b = B.setValue(p, p.pages[0]!, f2, 'Antwort'); const a = B.dropField(p, p.books[0]!.id, f2.id);
    const m = mergeSides(side(b), side(a), marks(p)).profile; expect(B.fieldsOf(m.books[0]!).find((x) => x.id === f2.id)?.off).toBe(true); expect(B.excerpt(m, m.pages[0]!)).toBe('Anlass');
  });
  it('Unbekanntes aus einer neueren Fassung bleibt erhalten; Ansicht und Id bleiben je Gerät', () => {
    const p = make(); const b = { ...p, id: 'andere', neu: { x: 1 } } as D.Profile; const a = { ...p, view: { span: 'm' } };
    const m = mergeSides(side(a), side(b), marks(p)).profile as D.Profile & { neu?: unknown }; expect(m.neu).toEqual({ x: 1 }); expect(m.id).toBe(p.id); expect(m.view).toEqual({ span: 'm' });
  });
});
describe('A356 Verschlüsselung', () => {
  it('nur mit dem richtigen Kennwort lesbar; im Gist steht kein Klartext', async () => {
    const s = await makeSecret('vier kurze Wörter hier', undefined, 1000); const box = await seal(s, 'Geheimer Text ä😀', { saved: 'x', from: '' }); const text = JSON.stringify(box);
    expect(text).not.toContain('Geheimer'); expect(text).not.toContain('kurze'); expect(text).not.toContain(s.key);
    const back = readBox(text)!; expect(await unseal(await makeSecret('vier kurze Wörter hier', back.salt, back.rounds), back)).toBe('Geheimer Text ä😀');
    expect(await unseal(await makeSecret('falsch', back.salt, back.rounds), back)).toBeNull();
    expect((await seal(s, 'gleich', { saved: '', from: '' })).data).not.toBe((await seal(s, 'gleich', { saved: '', from: '' })).data); expect(readBox('{"app":"anders"}')).toBeNull();
  });
});
