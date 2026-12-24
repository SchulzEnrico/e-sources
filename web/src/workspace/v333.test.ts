import { describe, expect, it } from 'vitest';
import type { Note, Workspace } from './types';
import { defaultWorkspace } from './workspace';
import { mergeWorkspaces, parseSyncStamps, resolveAlt, stampChanges, KEEP_MS } from './merge';
import { reducer } from './useWorkspace';
import { parseWorkspace } from './storage';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

// F-278 (V333, Option B, Z1–Z10): Abgleich auf mehreren Geräten – Zusammenführen statt Ersetzen.
// Jeder der vier Datenverluste (06.12. zweimal, 07.12. 06:14 und 12:52) ist hier ein Fall.

const T0 = Date.parse('2026-12-07T08:00:00Z');
const note = (id: string, text: string, changed = T0, extra: Partial<Note> = {}): Note => ({ id, title: '', text, state: 'open', created: T0 - 1000, changed, ...extra }) as Note;
const ws = (notes: Note[], extra: Partial<Workspace> = {}): Workspace => ({ ...defaultWorkspace(), notes, ...extra });
const ids = (w: Workspace) => (w.notes ?? []).map((n) => n.id);

describe('F-278 Bauplan 1: Zeitstempel und Löschvermerke', () => {
  it('neue Notiz bekommt _; geänderte Notiz je Feld; gelöschte einen Vermerk', () => {
    const a = ws([note('n1', 'eins'), note('n2', 'zwei')]);
    const b = { ...a, notes: [{ ...a.notes![0], text: 'eins neu' }, note('n3', 'drei')] };
    const s = stampChanges(a, b, T0 + 5);
    expect(s.sync?.t?.notes?.n1).toEqual({ _: T0 + 5, text: T0 + 5 });
    expect(s.sync?.t?.notes?.n3).toEqual({ _: T0 + 5, c: T0 + 5 });
    expect(s.sync?.gone?.notes).toEqual({ n2: T0 + 5 });
  });
  it('unveränderte Listen bleiben ohne Stempel (gleicher Verweis)', () => {
    const a = ws([note('n1', 'eins')]);
    expect(stampChanges(a, { ...a, look: { ...a.look } }, T0).sync).toBeUndefined();
  });
  it('wieder angelegte Id hebt den Löschvermerk auf', () => {
    const a = ws([note('n1', 'eins')]);
    const gone = stampChanges(a, { ...a, notes: [] }, T0 + 1);
    const back = stampChanges(gone, { ...gone, notes: [note('n1', 'eins')] }, T0 + 2);
    expect(back.sync?.gone?.notes?.n1).toBeUndefined();
    expect(back.sync?.t?.notes?.n1?._).toBe(T0 + 2);
  });
  it('der Reducer stempelt bei Bedienung, nie beim Ersetzen (Abgleich, Laden)', () => {
    const a = ws([note('n1', 'eins')]);
    const r = reducer(a, { type: 'replace', ws: ws([note('n1', 'anders')]) });
    expect(r.sync).toBeUndefined();
  });
  it('Stempel überleben Speichern und Laden; Unbrauchbares fällt weg', () => {
    const p = parseSyncStamps({ t: { notes: { n1: { _: 5, text: 'x' } }, fremd: { a: { _: 1 } } }, gone: { notes: { n2: 7, n3: 'x' } } });
    expect(p).toEqual({ t: { notes: { n1: { _: 5 } } }, gone: { notes: { n2: 7 } } });
    const w = parseWorkspace(JSON.parse(JSON.stringify(ws([note('n1', 'eins')], { sync: { gone: { notes: { n9: T0 } } } }))));
    expect(w?.sync?.gone?.notes?.n9).toBe(T0);
  });
});

describe('F-278 Bauplan 2: die vier Datenverluste', () => {
  it('Nr. 1 (06.12.): ein Stand mit viel weniger Notizen nimmt keine weg', () => {
    const here = ws(Array.from({ length: 30 }, (_, i) => note(`n${i}`, `Notiz ${i}`)));
    const there = ws(here.notes!.slice(0, 5));
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 - 10 });
    expect(r.ws.notes).toHaveLength(30);
    expect(r.removed).toBe(0);
  });
  it('Nr. 2 (06.12.): ein Kommentar geht nie verloren – Spur beider Seiten vereinigt', () => {
    const c = (id: string, at: number) => ({ at, what: 'comment', id, text: id }) as never;
    const here = ws([note('n1', 'x', T0 + 5, { trail: [c('k1', T0 + 1)] } as Partial<Note>)]);
    const there = ws([note('n1', 'x', T0 + 9, { trail: [c('k2', T0 + 2)] } as Partial<Note>)]);
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 });
    expect((r.ws.notes![0].trail ?? []).map((e) => (e as { id?: string }).id)).toEqual(['k1', 'k2']);
  });
  it('Nr. 3 (07.12. 06:14): alter Browser (403) gegen echten Stand (566) – nichts fehlt, alter Stand neuer', () => {
    const real = Array.from({ length: 566 }, (_, i) => note(`n${i}`, `Notiz ${i}`));
    const here = ws(real);
    const there = ws(real.slice(0, 403).map((n) => ({ ...n, changed: T0 + 60_000 })));
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 });
    expect(r.ws.notes).toHaveLength(566);
  });
  it('Nr. 4 (07.12. 12:52): Notizblock mit zwei Notizen nur hier, dort neuer – alles bleibt', () => {
    const here = ws([note('n1', 'alt'), note('kam1', 'Key Account Management'), note('kam2', 'Kundenwert')], { noteViews: [{ id: 'v-kam', name: 'Key Account Management' } as never] });
    const there = ws([note('n1', 'alt', T0 + 99_000)]);
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 - 1 });
    expect(ids(r.ws)).toEqual(['n1', 'kam1', 'kam2']);
    expect((r.ws.noteViews ?? []).map((v) => v.id)).toEqual(['v-kam']);
  });
});

describe('F-278 Bauplan 2: Regeln Z3–Z6', () => {
  it('Z4: je Feld gewinnt die neuere Änderung', () => {
    const here = ws([note('n1', 'Text hier', T0, { title: 'Titel' })], { sync: { t: { notes: { n1: { _: T0 + 10, text: T0 + 10 } } } } });
    const there = ws([note('n1', 'Text alt', T0, { title: 'Titel neu' })], { sync: { t: { notes: { n1: { _: T0 + 20, title: T0 + 20 } } } } });
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 + 30 });
    expect(r.ws.notes![0].text).toBe('Text hier');
    expect(r.ws.notes![0].title).toBe('Titel neu');
    expect(r.ws.notes![0].alt).toBeUndefined();
  });
  it('Z3: beide haben den Text geändert – die andere Fassung hängt an der Notiz und lässt sich übernehmen', () => {
    const here = ws([note('n1', 'Fassung Mac')], { sync: { t: { notes: { n1: { _: T0 + 10, text: T0 + 10 } } } } });
    const there = ws([note('n1', 'Fassung iPad')], { sync: { t: { notes: { n1: { _: T0 + 20, text: T0 + 20 } } } } });
    const r = mergeWorkspaces(here, there, { hereNewer: true, syncedAt: T0, device: 'iPad' });
    const n = r.ws.notes![0];
    expect(n.text).toBe('Fassung iPad');
    expect(n.alt).toMatchObject({ text: 'Fassung Mac', from: 'hier' });
    expect(r.alts).toBe(1);
    expect(resolveAlt(r.ws, 'n1', true).notes![0]).toMatchObject({ text: 'Fassung Mac' });
    expect(resolveAlt(r.ws, 'n1', true).notes![0].alt).toBeUndefined();
    expect(resolveAlt(r.ws, 'n1', false).notes![0]).toMatchObject({ text: 'Fassung iPad' });
  });
  it('Z5: dort gelöscht und hier seitdem nicht geändert – fällt weg; Ändern schlägt Löschen', () => {
    const here = ws([note('n1', 'eins'), note('n2', 'zwei', T0, { text: 'zwei geändert' })], { sync: { t: { notes: { n2: { _: T0 + 50, text: T0 + 50 } } } } });
    const there = ws([], { sync: { gone: { notes: { n1: T0 + 20, n2: T0 + 20 } } } });
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0, now: T0 + 60 });
    expect(ids(r.ws)).toEqual(['n2']);
    expect(r.removed).toBe(1);
    expect(r.ws.sync?.gone?.notes).toEqual({ n1: T0 + 20 });
  });
  it('Z5: Löschvermerke und Stempel verfallen nach 30 Tagen', () => {
    const there = ws([], { sync: { gone: { notes: { alt: T0 - KEEP_MS - 1, neu: T0 - 5 } } } });
    const r = mergeWorkspaces(ws([]), there, { hereNewer: true, syncedAt: T0, now: T0 });
    expect(r.ws.sync?.gone?.notes).toEqual({ neu: T0 - 5 });
  });
  it('Z6: Reihenfolge der neueren Seite, Fehlendes in seiner Reihenfolge ans Ende', () => {
    const here = ws([note('a', 'a'), note('x', 'x'), note('b', 'b')]);
    const there = ws([note('b', 'b'), note('a', 'a'), note('y', 'y')]);
    expect(ids(mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 }).ws)).toEqual(['b', 'a', 'y', 'x']);
    expect(ids(mergeWorkspaces(here, there, { hereNewer: true, syncedAt: T0 }).ws)).toEqual(['a', 'x', 'b', 'y']);
  });
  it('Vorgänge im Projekt: neu auf einer Seite bleibt, auf der neueren gelöscht fällt weg', () => {
    const p = (tasks: { id: string }[], changed: number) => ({ id: 'p1', name: 'P', created: T0, changed, tasks }) as never;
    const here = ws([], { projects: [p([{ id: 't1' }, { id: 't2' }, { id: 'neuHier' }], T0 + 10)], sync: { t: { projects: { p1: { _: T0 + 10, tasks: T0 + 10 } } } } });
    const there = ws([], { projects: [p([{ id: 't1' }], T0 + 20)], sync: { t: { projects: { p1: { _: T0 + 20, tasks: T0 + 20 } } } } });
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 + 5 });
    expect(((r.ws.projects![0] as unknown as { tasks: { id: string }[] }).tasks).map((t) => t.id)).toEqual(['t1', 't2', 'neuHier']);
    const r2 = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 + 15 });
    expect(((r2.ws.projects![0] as unknown as { tasks: { id: string }[] }).tasks).map((t) => t.id)).toEqual(['t1']);
  });
  it('alles außerhalb der Listen kommt von der neueren Seite; übernommene Änderungen werden gezählt', () => {
    const here = ws([note('n1', 'x')], { nextNumber: 5 });
    const there = ws([note('n1', 'x'), note('n2', 'neu dort')], { panels: here.panels, nextNumber: 9 });
    const r = mergeWorkspaces(here, there, { hereNewer: false, syncedAt: T0 });
    expect(r.ws.nextNumber).toBe(9);
    expect(r.fromThere).toBe(1);
    expect(mergeWorkspaces(here, there, { hereNewer: true, syncedAt: T0 }).ws.nextNumber).toBe(9); // A488: die höhere, sonst hießen zwei Portale gleich
  });
});

describe('F-278 Bauplan 3: Abgleich', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fsMod = async (): Promise<any> => {
    const name = 'node:fs';
    return import(/* @vite-ignore */ name);
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const root = (): string => String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';
  const src = async (): Promise<string> => (await fsMod()).readFileSync(root() + 'workspace/useGistSync.ts', 'utf8');
  it('bei Änderungen auf beiden Seiten wird zusammengeführt und gesendet; Takt 5 s / 60 s', async () => {
    const s = await src();
    expect(s).toMatch(/if \(both && !force\)/);
    expect(s).toMatch(/mergeWorkspaces\(wsRef\.current, remote!\.workspace/);
    expect(s).toMatch(/const QUIET = 5_000/);
    expect(s).toMatch(/const POLL = 60_000/);
  });
});

describe('V333 Prüfliste und Fassung', () => {
  it('Punkt 217 Zusammenführen', () => {
    expect(Pl.PRUEFLISTE.slice(216, 217).map((p) => p.nr)).toEqual([217]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(217);
  });
  it('APP_VERSION ab V333', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(333));
});
