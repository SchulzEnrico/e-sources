import { describe, expect, it } from 'vitest';
import * as S from './noteSources';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { originOf } from './bookmarks';
import { LIB_TEXT, SOURCE_LINK_TEXT, TASKS_TEXT } from './terms';
import { EN } from './terms.en';
import * as TD from './taskDesk';
import * as Sh from './sheets';
import * as No from './notes';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const base = () => {
  let ws = defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'v1' }).ws;
  ws = Sh.addTask(ws, 'v1', 'Angebot holen', { id: 't1' })!.ws;
  ws = Sh.addTask(ws, 'v1', 'BAFA anrufen', { id: 't2' })!.ws;
  ws = Sh.addTask(ws, 'v1', 'Unterlagen sortieren', { id: 't3' })!.ws;
  return ws;
};

/** V297: „Fällig am …“ und „Zuständig“ für mehrere gewählte Aufgaben */
describe('V297 patchTasks', () => {
  it('setzt den Termin für alle gewählten; Rückgängig stellt genau wieder her', () => {
    const ws = base();
    const r = TD.patchTasks(ws, ['t1', 't2'], { due: '2026-12-10' });
    expect(r.before.map((n) => n.id)).toEqual(['t1', 't2']);
    expect(No.noteById(r.ws, 't1')!.due).toBe('2026-12-10');
    expect(No.noteById(r.ws, 't2')!.due).toBe('2026-12-10');
    expect(No.noteById(r.ws, 't3')!.due).toBeUndefined();
    const back = TD.uncheckTasks(r.ws, r.before);
    expect(No.noteById(back, 't1')).toEqual(No.noteById(ws, 't1'));
    expect(No.noteById(back, 't2')).toEqual(No.noteById(ws, 't2'));
  });
  it('Zuständig setzen und mit „niemand“ (leer) wieder wegnehmen', () => {
    const ws = base();
    const a = TD.patchTasks(ws, ['t1', 't3'], { assignee: 'p1' });
    expect(No.noteById(a.ws, 't1')!.assignee).toBe('p1');
    expect(No.noteById(a.ws, 't3')!.assignee).toBe('p1');
    const b = TD.patchTasks(a.ws, ['t1', 't2', 't3'], { assignee: '' });
    expect(b.before.map((n) => n.id)).toEqual(['t1', 't3']); // t2 hatte niemanden – unverändert
    expect(No.noteById(b.ws, 't1')!.assignee).toBeUndefined();
  });
  it('überspringt erledigte, fehlende und schon passende', () => {
    let ws = base();
    ws = TD.checkTasks(ws, [{ note: 't2', here: 'v1' }]).ws;
    ws = No.updateNote(ws, 't3', { due: '2026-12-10' } as any);
    const r = TD.patchTasks(ws, ['t1', 't2', 't3', 'gibtsnicht'], { due: '2026-12-10' });
    expect(r.before.map((n) => n.id)).toEqual(['t1']);
    expect(TD.patchTasks(ws, ['t1'], {}).ws).toBe(ws);
  });
  it('Reducer, App und Cockpit verdrahtet', async () => {
    const u = await src('workspace/useWorkspace.ts');
    expect(u).toContain("case 'taskPatchMany':");
    expect(u).toContain('TD.patchTasks(ws, a.notes, a.patch, { by: a.by }).ws');
    const app = await src('App.tsx');
    expect(app.match(/onPatchMany=\{patchDueTasks\}/g)?.length).toBe(2);
    expect(await src('components/Overview.tsx')).toContain("type: 'taskPatchMany'");
  });
});

/** V297 (Leitsatz „weitestgehend gleicher Aufbau“): eine Auswahl-Leiste für „Alle Aufgaben“ und jede To-do-Liste */
describe('V297 TaskPickBar – gleicher Aufbau', () => {
  it('beide Orte nutzen dieselbe Leiste, keine eigene Kopie mehr', async () => {
    const td = await src('components/TaskDesk.tsx');
    const sv = await src('components/SheetViews.tsx');
    for (const s of [td, sv]) {
      expect(s).toContain('<TaskPickBar');
      expect(s).toContain('onDue={');
      expect(s).toContain('onWho={');
      expect(s).not.toContain('className="tdk__pickbar"');
    }
    const bar = await src('components/TaskPickBar.tsx');
    expect(bar).toContain('className="tdk__pickbar"');
    expect(bar).toContain("e.key === 'Escape'");
    expect(bar).toContain('<input type="date"');
    expect(bar).toContain('Ps.personList(p.ws)');
  });
  it('To-do-Liste: „Mehrere …“ im Kopf, Leertaste wählt, Meldung direkt unter der Leiste', async () => {
    const sv = await src('components/SheetViews.tsx');
    expect(sv).toContain('className="tdk__pickbtn todo__pickbtn help__run"');
    expect(sv).toContain('togglePick(n.id) : toggle(n)');
    expect(sv).toContain('className="todo__pickmsg"');
    expect(sv).toContain("type: 'taskUncheckMany', before: r.before");
    expect(sv.indexOf('<TaskPickBar')).toBeLessThan(sv.indexOf('className="todo__pickmsg"'));
    const css = await src('App.css');
    expect(css).toContain('.todo__row.is-picked .todo__title');
    expect(css).toContain('.tdk__picklbl input');
  });
  it('Texte de/en', () => {
    expect(TASKS_TEXT.dueManyDone(2, 'Do 10.12.', 1)).toBe('2 Aufgaben sind jetzt Do 10.12. fällig. 1 stand schon so.');
    expect(TASKS_TEXT.whoManyDone(1, '', 0)).toBe('1 Aufgabe jetzt ohne Zuständigkeit.');
    expect(TASKS_TEXT.whoManyDone(3, 'Maik', 0)).toBe('3 Aufgaben jetzt bei Maik.');
    expect(TASKS_TEXT.pickState('A', true)).toBe('A – gewählt (Leertaste wählt)');
    const en: any = (EN as any).TASKS_TEXT;
    for (const k of ['dueMany', 'dueManySet', 'dueManyHint', 'whoMany', 'whoNobody', 'whoManySet', 'whoManyHint', 'patchNone']) expect(typeof en[k], k).toBe('string');
    for (const k of ['dueManyDone', 'whoManyDone', 'pickState']) expect(typeof en[k], k).toBe('function');
  });
});

/** V297 (Recherche): Library nach Herkunfts-Notiz filtern */
describe('V297 Library nach Herkunfts-Notiz', () => {
  const mk = (() => {
    let i = 0;
    return () => `s${++i}`;
  })();
  it('sourcesFromNote: genau die Sources mit dieser Herkunft (gleiche Regel wie die Marke)', () => {
    let ws = defaultWorkspace();
    for (const id of ['a', 'b']) ws = createNote(ws, { title: id.toUpperCase() }, { id }).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://q.de/', title: 'Q' }, mk).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://r.de/', title: 'R' }, mk).ws;
    ws = S.linkSource(ws, 'b', { url: 'https://q.de/', title: 'Q' }, mk).ws; // Q stammt weiter aus A
    ws = S.linkSource(ws, 'b', { url: 'https://t.de/', title: 'T' }, mk).ws;
    const hosts = (id: string) => S.sourcesFromNote(ws, id).map((b) => new URL(b.url).host).sort();
    expect(hosts('a')).toEqual(['q.de', 'r.de']);
    expect(hosts('b')).toEqual(['t.de']);
    for (const b of S.sourcesFromNote(ws, 'a')) expect(S.originNotesOf(ws, b).map((n) => n.id)).toContain('a');
  });
  it('von Hand gespeicherte Source zählt nicht', () => {
    let ws = defaultWorkspace();
    ws = createNote(ws, { title: 'A' }, { id: 'a' }).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://h.de/', title: 'H' }, mk).ws;
    ws = { ...ws, bookmarks: ws.bookmarks.map((b) => ({ ...b, origin: originOf(ws, 'hand') })) };
    expect(S.sourcesFromNote(ws, 'a')).toEqual([]);
  });
  it('Portal-Library und Cockpit „Library“: gleicher Filter, Chip neben der Suche', async () => {
    const bm = await src('components/Bookmarks.tsx');
    expect(bm).toContain('export function useFromNote(');
    expect(bm).toContain("useFromNote(ws, () => setScope('all'))");
    expect(bm).toContain('className="bm-fromchip"');
    const sc = await src('components/SourceCockpit.tsx');
    expect(sc).toContain('useFromNote(p.ws)');
    expect(sc).toContain('{from.chip}');
    for (const s of [bm, sc]) expect(s).toContain('onFrom={from.filter}');
    const chips = await src('components/SourceChips.tsx');
    expect(chips).toContain('onFrom && from.has(n.id)');
    expect(chips).toContain('className="srcnotes__filter"');
    expect(SOURCE_LINK_TEXT.fromFilter('X')).toBe('↳ Alle Sources aus „X“ zeigen');
    expect(LIB_TEXT.fromChip('X', 2)).toBe('Aus „X“: 2 Sources');
    const en: any = EN as any;
    expect(typeof en.SOURCE_LINK_TEXT.fromFilter).toBe('function');
    expect(typeof en.LIB_TEXT.fromChip).toBe('function');
  });
});

/** V297 (F-269): neue Prüfpunkte hinten angehängt, Nummern lückenlos */
describe('V297 Prüfliste', () => {
  it('Punkte 101–103 am Ende, keine Nummer doppelt', async () => {
    const P = await import('./pruefliste');
    const nrs = P.PRUEFLISTE.map((p) => p.nr);
    const at = nrs.indexOf(101);
    expect(nrs.slice(at, at + 3)).toEqual([101, 102, 103]); // V298: dahinter folgen neuere Punkte
    expect(new Set(nrs).size).toBe(nrs.length);
    for (const p of P.PRUEFLISTE.slice(at, at + 3)) expect(p.schritte.length).toBeGreaterThanOrEqual(3);
  });
});
