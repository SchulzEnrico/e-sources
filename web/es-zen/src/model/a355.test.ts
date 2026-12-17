import { describe, expect, it } from 'vitest';
import * as B from './books';
import * as D from './data';
import { readFont } from './pdf';
import { POOL } from './pool';
import { booksPdf, healthPdf, pagesPdf, scale } from './report';
import * as S from './stats';
import { bookTables, tables, zip } from './table';

const T = '2026-12-16';
const make = () => { const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' }); const b = B.copyBook(B.TEMPLATES[0]!); return { s: D.editProfile(s, s.active!, (p) => B.putBook(p, b)), pid: s.active!, b }; };
const prof = (s: D.State) => D.activeProfile(s)!;
const f = (b: B.Book, name: string) => B.fieldsOf(b).find((x) => x.name === name)!;
const entry = (o: Partial<D.Entry>): D.Entry => ({ id: Math.random().toString(36), day: T, cat: 'essen', name: 'Brot', unit: 'sch', amount: 1, time: '08:00', created: 1, ref: POOL.find((p) => p.name === (o.name ?? 'Brot'))?.id, ...o });
const add = (s: D.State, pid: string, l: Partial<D.Entry>[]) => l.reduce((a, e) => D.putEntry(a, pid, entry(e)), s);

describe('A355 Workbooks', () => {
  it('10 Vorlagen, eindeutige Felder; eine Kopie hat eigene Ids', () => {
    expect(B.TEMPLATES).toHaveLength(10);
    for (const t of B.TEMPLATES) { const ids = B.fieldsOf(t).map((x) => x.id); expect(new Set(ids).size).toBe(ids.length); const c = B.copyBook(t); expect(c.from).toBe(t.id); expect(new Set([...ids, ...B.fieldsOf(c).map((x) => x.id)]).size).toBe(ids.length * 2); }
  });
  it('leerer Eintrag bleibt nicht liegen; „Mit Abstand“ setzt den Stand weiter; Antwort leeren geht', () => {
    const { s, b } = make(); let p = prof(s); const x = B.newPage(b.id, T, '10:00');
    expect(B.setValue(p, x, f(b, 'Auslöser'), '').pages).toHaveLength(0);
    p = B.setValue(p, x, f(b, 'Auslöser'), 'Ein Anruf'); expect(p.pages[0]!.status).toBe('neu'); expect(B.excerpt(p, p.pages[0]!)).toBe('Ein Anruf');
    p = B.setValue(p, x, f(b, 'Hintergrund'), 'kenne ich'); expect(p.pages[0]!.status).toBe('abstand');
    p = B.setValue(p, x, f(b, 'Wie laut'), 7); p = B.setValue(p, x, f(b, 'Wie laut'), undefined); expect(p.pages[0]!.values[f(b, 'Wie laut').id]).toBeUndefined();
  });
  it('Erkenntnis übernehmen: einmal in den Regeln, Eintrag „Übernommen“', () => {
    const { s, b } = make(); let p = B.setValue(prof(s), B.newPage(b.id, T, '10:00'), f(b, 'Erkenntnis'), 'Erst atmen');
    p = B.takeRule(p, p.pages[0]!, 'Erst atmen '); p = B.takeRule(p, p.pages[0]!, 'Erst atmen');
    expect(p.rules.list.map((r) => r.text)).toEqual(['Erst atmen']); expect(p.pages[0]!.status).toBe('fertig');
  });
  it('Baukasten: Feld mit Antwort wird nur ausgeblendet, Teil entfernen verliert nichts', () => {
    const { s, b } = make(); const a = f(b, 'Auslöser'); const h = f(b, 'Hintergrund'); const x = B.newPage(b.id, T, '10:00');
    let p = B.setValue(B.setValue(prof(s), x, a, 'A'), x, h, 'H');
    p = B.dropField(p, b.id, a.id); p = B.dropField(p, b.id, f(b, 'Mein Drang').id);
    expect(f(p.books[0]!, 'Auslöser').off).toBe(true); expect(f(p.books[0]!, 'Mein Drang')).toBeUndefined(); expect(S.answers(p, p.pages[0]!).map((y) => y.a)).toEqual(['A', 'H']);
    p = B.dropPart(p, b.id, p.books[0]!.parts[1]!.id); expect(p.books[0]!.parts).toHaveLength(1); expect(S.answers(p, p.pages[0]!).map((y) => y.a)).toEqual(['A', 'H']);
  });
  it('Reihenfolge: hoch und runter, auch über Teile hinweg, und ziehen', () => {
    const { b } = make(); const names = (x: B.Book, i: number) => x.parts[i]!.fields.map((y) => y.name);
    expect(names(B.moveField(b, f(b, 'Auslöser').id, 1), 0).slice(0, 2)).toEqual(['Was in mir los ist', 'Auslöser']);
    const last = b.parts[0]!.fields.at(-1)!; const m = B.moveField(b, last.id, 1); expect(m.parts[1]!.fields[0]!.id).toBe(last.id); expect(B.moveField(m, last.id, -1).parts[0]!.fields.at(-1)!.id).toBe(last.id);
    expect(B.placeField(b, f(b, 'Ziel').id, b.parts[0]!.id, f(b, 'Auslöser').id).parts[0]!.fields[0]!.name).toBe('Ziel');
    expect(B.moveField(b, f(b, 'Auslöser').id, -1)).toEqual(b);
  });
  it('Löschen und zurückholen: Eintrag, Workbook mit Einträgen, Regel', () => {
    const { s, pid, b } = make(); const x = B.newPage(b.id, T, '10:00');
    const t = D.editProfile(s, pid, (p) => B.putRule(B.setValue(p, x, f(b, 'Auslöser'), 'A'), B.newRule('R')));
    const strip = (y: D.State) => { const p = prof(y); return [p.books.length, p.pages.length, p.rules.list.length]; };
    for (const [gone, want] of [[D.dropPage(t, pid, x.id), [1, 0, 1]], [D.dropBook(t, pid, b.id), [0, 0, 1]], [D.dropRule(t, pid, prof(t).rules.list[0]!.id), [1, 1, 0]]] as const) { expect(strip(gone)).toEqual(want); expect(strip(D.undoBin(D.cleanState(JSON.parse(JSON.stringify(gone)))))).toEqual([1, 1, 1]); }
  });
  it('Datei: alles kommt auf einem leeren Gerät an; Profile von vor A355 bekommen leere Listen', () => {
    const { s, pid, b } = make(); const ink = b.parts[0]!.fields.find((y) => y.kind === 'kritzeln')!; const x = B.newPage(b.id, T, '10:00');
    const t = D.editProfile(s, pid, (p) => B.putRule(B.setValue(B.setValue(p, x, f(b, 'Auslöser'), 'Ä „x“\n2'), x, ink, { s: [{ c: 1, w: 8, p: [1, 2, 30, 40] }] }), B.newRule('R')));
    const file = D.readFile(JSON.stringify(D.fileOf(t, prof(t))))!;
    expect(prof(D.loadFile(D.EMPTY, file, 'add'))).toEqual(prof(t));
    expect(prof(D.loadFile(t, file, 'add')).pages).toHaveLength(1);
    const { books: _b, pages: _p, rules: _r, ...old } = prof(s); expect(D.cleanProfile(old)).toMatchObject({ books: [], pages: [], rules: B.NO_RULES });
  });
});

describe('A355 Einträge aus „Mein Tag“', () => {
  it('kommen in das offene Profil, auch zweimal geladen nur einmal', () => {
    const { s, pid } = make(); const f2 = D.readFile(JSON.stringify({ app: 'es-zen', v: 1, into: true, profile: { id: 'x', name: 'Mein Tag', entries: [entry({ id: 'p1', amount: null, time: '', label: 'früh', sort: '07:00' })] } }))!;
    expect(f2.into).toBe(true); const g = { ...f2, profile: { ...f2.profile, id: pid, name: 'Probe' } };
    const t = D.loadFile(D.loadFile(s, g, 'add'), g, 'add'); expect(t.profiles).toHaveLength(1); expect(prof(t).entries).toHaveLength(1); expect(prof(t).accent).toBe('#e4522c'); expect(prof(t).books).toHaveLength(1);
  });
});

describe('A355 Überblick und Export', () => {
  const data = () => { const { s, pid, b } = make(); const t = add(s, pid, [{}, { time: '12:00', how: 'Ging schwer', note: 'geheim' }, { cat: 'trinken', name: 'Wasser', unit: 'gl', amount: 2 }, { cat: 'trinken', name: 'Fremd', unit: 'gl', amount: 1, ref: undefined }, { cat: 'bewegung', name: 'Spazieren', unit: 'min', amount: 20 }, { cat: 'bewegung', name: 'Meditation', unit: 'min', amount: 10 }, { cat: 'befinden', name: 'müde', unit: 'stufe', amount: 3 }, { cat: 'befinden', name: 'Schlaf', unit: 'schlaf', amount: 450, sleep: { to: '23:00', up: '06:30' } }, { day: '2026-12-01' }]); return { pid, s: D.editProfile(t, pid, (p) => ({ ...B.setValue(p, B.newPage(b.id, T, '10:00'), f(b, 'Auslöser'), 'privat'), base: { weights: [{ day: T, kg: 80 }] } })) }; };
  it('Zeitraum: 7, 30, 365 Tage mit heute; frei auch verkehrt herum', () => {
    expect(S.daysOf(undefined, T)).toEqual(Array.from({ length: 7 }, (_, i) => D.addDays(T, i - 6))); expect(S.daysOf({ span: 'm' }, T)).toHaveLength(30); expect(S.daysOf({ span: 'j' }, T)).toHaveLength(365);
    expect(S.daysOf({ span: 'w' }, T, D.addDays(T, -7)).at(-1)).toBe(D.addDays(T, -7)); expect(S.daysOf({ span: 'w' }, T, D.addDays(T, 5)).at(-1)).toBe(T);
    expect(S.daysOf({ span: 'frei', from: T, to: '2026-12-14' }, T)).toEqual(['2026-12-14', '2026-12-15', T]);
  });
  it('Jahr: je Monat eine Spalte mit dem Schnitt der Tage mit Eintrag; leere Monate bleiben leer', () => {
    const days = S.daysOf({ span: 'j' }, T); const cols = S.colsOf(days); expect(cols).toHaveLength(13); expect(cols.flatMap((c) => c.at)).toHaveLength(365); expect(S.colsOf(days.slice(0, 30))).toHaveLength(30);
    const v: (number | null)[] = days.map(() => null); v[364] = 900; v[363] = 1800; const m = S.perCol(cols, v); expect(m.at(-1)).toBe(1350); expect(m.slice(0, -1).every((x) => x === null)).toBe(true); expect(S.perCol(cols, v, true).at(-1)).toBe(1800);
  });
  it('zählt nur Eingetragenes; leere Tage sind null; Unbekanntes wird genannt statt geschätzt', () => {
    const { s } = data(); const l = S.sections(s, prof(s), S.daysOf(undefined, T)); const by = (id: string) => l.find((x) => x.id === id)!;
    expect(l.map((x) => x.id)).toEqual(['essen', 'trinken', 'naehr', 'gewicht', 'aktiv', 'medi', 'befinden', 'schlaf']);
    expect(by('essen').charts[0]!.values).toEqual([null, null, null, null, null, null, 2]); expect(by('trinken').charts[0]!.values.at(-1)).toBe(400); expect(by('trinken').facts.join()).toContain('1 Eintrag ohne bekannte Größe');
    expect(by('schlaf').charts[0]!.values.at(-1)).toBe(7.5); expect(by('befinden').dots![0]).toEqual({ name: 'müde', values: [null, null, null, null, null, null, 3] });
  });
  it('Notizen und Workbooks nur ausdrücklich; Nährwerte nur, wenn Zahlen an sind', () => {
    const { s } = data(); const p = prof(s); const days = S.daysOf(undefined, T);
    expect(JSON.stringify(S.sections(s, p, days))).not.toMatch(/geheim|privat/); expect(JSON.stringify(tables(s, p, days, (c) => S.isOn(p, c)))).not.toMatch(/geheim|privat/);
    const q = S.toggleCat(S.toggleCat(p, 'notizen'), 'momente'); expect(JSON.stringify(S.sections(s, q, days))).toMatch(/geheim.*privat/); expect(S.isOn({ ...p, numbers: false }, 'naehr')).toBe(false);
    expect(S.isOn(S.toggleCat(p, 'essen'), 'essen')).toBe(false);
  });
  it('CSV: Kennung, Strichpunkt, Komma, Anführungszeichen, keine Formeln', () => {
    const { s, pid } = make(); const t = add(s, pid, [{ amount: 1.5, name: '=1+1', note: 'a;"b"\nc' }]); const c = tables(t, prof(t), [T], () => true).find((x) => x.name === 'Essen.csv')!.text;
    expect(c.startsWith('﻿Datum;')).toBe(true); expect(c).toContain(`16.12.2026;08:00;'=1+1;1,5;Scheiben;;;"a;""b""\nc"`);
  });
  it('ZIP beginnt und endet richtig', () => { const z = zip([{ name: 'ä.csv', text: 'x' }]); expect([...z.slice(0, 4)]).toEqual([80, 75, 3, 4]); expect(new DataView(z.buffer).getUint32(z.length - 22, true)).toBe(0x06054b50); });
  it('Achsen: runde Marken, Balken ab 0, ein einzelnes Gewicht stürzt nicht ab', () => {
    expect(scale({ kind: 'bar', values: [null, 1] })).toEqual({ lo: 0, hi: 1, marks: [0, 1] }); expect(scale({ kind: 'bar', values: [1850] }).marks[0]).toBe(0); expect(scale({ kind: 'line', values: [80, 80] }).marks.length).toBeGreaterThan(1);
  });
  it('PDF entsteht mit Umlauten, Emoji-Ersatz und vielen Seiten', async () => {
    const fsName = 'node:fs'; // dynamisch – sonst scheitert tsc beim Bauen (keine Node-Typen)
    const { readFileSync } = (await import(/* @vite-ignore */ fsName)) as { readFileSync: (u: URL) => Uint8Array };
    const font = (n: string) => readFont(Uint8Array.from(readFileSync(new URL(`../../../src/assets/fonts/OpenSans-${n}.woff`, import.meta.url))).buffer);
    const kit = { fonts: [await font('Regular'), await font('Bold')] as [Awaited<ReturnType<typeof readFont>>, Awaited<ReturnType<typeof readFont>>], now: new Date(2026, 11, 16, 18) };
    const { s } = data(); const p = prof(s); const a = await healthPdf(kit, s, p, S.daysOf({ span: 'm' }, T), () => true);
    expect(a.name).toBe('ES-zen_Bericht_Probe_2026-11-17_bis_2026-12-16.pdf'); expect(new TextDecoder('latin1').decode(a.bytes.slice(0, 8))).toBe('%PDF-1.5');
    const b = p.books[0]!; const q = B.setValue(p, p.pages[0]!, f(b, 'Auslöser'), 'Sehr lang. 🙂 '.repeat(3000)); const l = await pagesPdf(kit, q, q.pages, 'Moment');
    expect(Number(/\/Count (\d+)/.exec(new TextDecoder('latin1').decode(l.bytes))![1])).toBeGreaterThan(5);
    const w = await booksPdf(kit, { ...q, rules: { name: 'Meine Spielregeln', list: [B.newRule('Erst atmen')] } }); expect(w.name).toBe('ES-zen_Workbooks_Probe_2026-12-16.pdf'); expect(Number(/\/Count (\d+)/.exec(new TextDecoder('latin1').decode(w.bytes))![1])).toBeGreaterThan(7);
  });
  it('Workbooks als Tabellen: je Workbook eine Datei, auch ohne Datum, Skala als Zahl, gleiche Namen überschreiben sich nicht', () => {
    const { s, b } = make(); const c = { ...B.copyBook(B.TEMPLATES[0]!), name: 'Moment: betrachten' }; let p = B.putBook(prof(s), c);
    p = B.setValue(p, B.newPage(b.id, T, '10:00'), f(b, 'Wie laut'), 7); p = B.putPage(p, { ...B.newPage(b.id, T, ''), undated: true, values: { [f(b, 'Auslöser').id]: '=Anruf' } }); p = B.setValue(p, B.newPage(c.id, T, '11:00'), f(c, 'Auslöser'), 'zwei');
    p = { ...p, rules: { name: 'Meine Spielregeln', list: [{ ...B.newRule('Erst atmen'), page: p.pages[0]!.id }] } };
    const l = bookTables(p); expect(l.map((x) => x.name)).toEqual(['Moment_betrachten.csv', 'Moment_betrachten_2.csv', 'Meine_Spielregeln.csv']);
    expect(l[0]!.text).toContain('Raum zum Kritzeln (Mit etwas Abstand)'); expect(l[0]!.text).toContain("ohne Datum;;Neu;'=Anruf;"); expect(l[0]!.text).toContain('16.12.2026;10:00;Neu;;;7;'); expect(l[2]!.text).toContain('Erst atmen;Moment betrachten, 16.12.2026');
    const pg = (id: string, o: Partial<B.Page>): B.Page => ({ ...B.newPage(b.id, T, ''), id, ...o }); expect(B.inOrder([pg('u2', { undated: true, created: 2 }), pg('u1', { undated: true, created: 1 }), pg('spät', {}), pg('früh', { day: '2026-12-01' })]).map((x) => x.id)).toEqual(['früh', 'spät', 'u1', 'u2']);
    expect(bookTables(p, c)).toHaveLength(1); expect(bookTables(prof(s))).toEqual([]);
  });
});
