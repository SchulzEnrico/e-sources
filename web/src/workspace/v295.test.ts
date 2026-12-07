import { describe, expect, it } from 'vitest';
import * as S from './noteSources';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { originOf } from './bookmarks';
import { EXPLAIN, explainFor } from './explain';
import { EXPLAIN_TEXT, SOURCE_FORM_TEXT } from './terms';
import { EN } from './terms.en';
import * as TD from './taskDesk';
import * as Sh from './sheets';
import * as No from './notes';
import { TASKS_TEXT } from './terms';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V295 (Regel „Eine Source zeigt, aus welcher Notiz sie kommt“ – wie Aufgaben V292/V293) */
describe('V295 Herkunft einer Source aus einer Notiz', () => {
  const mk = (() => {
    let i = 0;
    return () => `s${++i}`;
  })();
  it('Verknüpfen in einer Notiz merkt sich die Notiz in der Herkunft', () => {
    let ws = defaultWorkspace();
    ws = createNote(ws, { title: 'Recherche Förderung' }, { id: 'n1' }).ws;
    const r = S.linkSource(ws, 'n1', { url: 'https://www.bafa.de/foerderung', title: 'BAFA' }, mk, { now: 1 });
    expect(r.created).toBe(true);
    const b = r.ws.bookmarks.find((x) => x.id === r.link!.id)!;
    expect(b.origin?.via).toBe('note');
    expect(b.origin?.note).toBe('n1');
    expect(S.originNotesOf(r.ws, b).map((n) => n.id)).toEqual(['n1']);
  });
  it('eine schon vorhandene Source behält ihre Herkunft', () => {
    let ws = defaultWorkspace();
    ws = createNote(ws, { title: 'A' }, { id: 'a' }).ws;
    ws = createNote(ws, { title: 'B' }, { id: 'b' }).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://x.de/seite', title: 'X' }, mk).ws;
    const r = S.linkSource(ws, 'b', { url: 'https://x.de/seite', title: 'X' }, mk);
    expect(r.created).toBe(false);
    const b = r.ws.bookmarks.find((x) => x.url === 'https://x.de/seite')!;
    expect(b.origin?.note).toBe('a');
    expect(S.originNotesOf(r.ws, b).map((n) => n.id)).toEqual(['a']);
  });
  it('ältere Source ohne Id: die verknüpfenden Notizen (höchstens drei); ohne Notiz-Herkunft leer', () => {
    let ws = defaultWorkspace();
    for (const id of ['a', 'b', 'c', 'd']) ws = createNote(ws, { title: id }, { id }).ws;
    for (const id of ['a', 'b', 'c', 'd']) ws = S.linkSource(ws, id, { url: 'https://y.de/', title: 'Y' }, mk).ws;
    const b0 = ws.bookmarks.find((x) => x.url.startsWith('https://y.de'))!;
    const old = { ...b0, origin: { via: 'note' as const, at: b0.origin!.at } };
    expect(S.originNotesOf(ws, old).length).toBe(3);
    expect(S.originNotesOf(ws, { ...b0, origin: originOf(ws, 'hand') })).toEqual([]);
    expect(S.originNotesOf(ws, { ...b0, origin: undefined })).toEqual([]);
  });
  it('gelöschte Herkunfts-Notiz: zurück auf die verknüpfenden Notizen', () => {
    let ws = defaultWorkspace();
    ws = createNote(ws, { title: 'A' }, { id: 'a' }).ws;
    ws = createNote(ws, { title: 'B' }, { id: 'b' }).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://z.de/', title: 'Z' }, mk).ws;
    ws = S.linkSource(ws, 'b', { url: 'https://z.de/', title: 'Z' }, mk).ws;
    const b = ws.bookmarks.find((x) => x.url.startsWith('https://z.de'))!;
    const gone = { ...ws, notes: (ws.notes ?? []).filter((n) => n.id !== 'a') };
    expect(S.originNotesOf(gone, b).map((n) => n.id)).toEqual(['b']);
  });
  it('Texte de/en', () => {
    expect(SOURCE_FORM_TEXT.fromNote('X')).toBe('Aus der Notiz „X“');
    expect(SOURCE_FORM_TEXT.fromNoteHint('X')).toContain('Öffnet die Notiz „X“');
    const en: any = (EN as any).SOURCE_FORM_TEXT;
    expect(en.fromNote('X')).toBe('From the note “X”');
    expect(typeof en.fromNoteHint).toBe('function');
    expect(typeof en.fromNotes).toBe('string');
    expect(EXPLAIN_TEXT.items.sourceFrom.name).toContain('Aus der Notiz');
    expect((EN as any).EXPLAIN_TEXT.items.sourceFrom.name).toContain('From the note');
  });
  it('Erklär-Katalog: sourceFrom steht vor cardFrom (Gleichstand gewinnt der erste)', () => {
    const i = EXPLAIN.findIndex((e) => e.id === 'sourceFrom');
    const j = EXPLAIN.findIndex((e) => e.id === 'cardFrom');
    expect(i).toBeGreaterThan(-1);
    expect(i).toBeLessThan(j);
    expect(typeof explainFor).toBe('function');
  });
  it('Dialog: gleicher Knopf wie im Kartenfenster, öffnet die Notiz und schließt den Dialog', async () => {
    const s = await src('components/Bookmarks.tsx');
    expect(s).toContain('originNotesOf(ws, b)');
    expect(s).toContain('className="cardwin__from bm-from"');
    expect(s).toContain('className="cardwin__frombtn"');
    expect(s).toContain('props.onDone(), openNote(n.id)');
    const css = await src('App.css');
    expect(css).toContain('.cardwin__from.bm-from');
  });
});

/** V295 (Regel „Abhaken, wo die Aufgabe steht“): Haken direkt in „Alle Aufgaben“ */
describe('V295 Abhaken in „Alle Aufgaben“', () => {
  const base = () => {
    let ws = defaultWorkspace();
    ws = No.createView(ws, 'todo', 'Liste', { id: 'v1' }).ws;
    ws = Sh.addTask(ws, 'v1', 'Angebot holen', { id: 't1' })!.ws;
    return ws;
  };
  it('checkTask hakt ab, uncheckTask stellt die Notiz genau wieder her', () => {
    const ws = base();
    const r = TD.checkTask(ws, 't1', 'v1')!;
    expect(r).not.toBeNull();
    expect(No.noteById(r.ws, 't1')!.state).toBe('done');
    expect(r.before.state).not.toBe('done');
    const back = TD.uncheckTask(r.ws, r.before);
    expect(No.noteById(back, 't1')).toEqual(r.before);
  });
  it('schon erledigt oder fehlend: nichts geschieht (kein Wieder-Öffnen über den Haken)', () => {
    const ws = base();
    const done = TD.checkTask(ws, 't1', 'v1')!.ws;
    expect(TD.checkTask(done, 't1', 'v1')).toBeNull();
    expect(TD.checkTask(ws, 'gibtsnicht', 'v1')).toBeNull();
  });
  it('wiederkehrende Aufgabe: bleibt offen mit neuem Termin, Rückgängig holt den alten zurück', () => {
    let ws = base();
    ws = No.updateNote(ws, 't1', { due: '2026-12-06', repeat: 'week' } as any);
    const r = TD.checkTask(ws, 't1', 'v1', { now: Date.parse('2026-12-06T10:00:00Z') })!;
    const n = No.noteById(r.ws, 't1')!;
    expect(n.due).not.toBe('2026-12-06');
    expect(No.noteById(TD.uncheckTask(r.ws, r.before), 't1')!.due).toBe('2026-12-06');
  });
  it('postponeTask: überfällig/heute → morgen, später fällig oder ohne Termin → nichts; Rückgängig holt den Termin', async () => {
    let ws = base();
    expect(TD.postponeTask(ws, 't1', '2026-12-06')).toBeNull();
    ws = No.updateNote(ws, 't1', { due: '2026-12-04' } as any);
    const r = TD.postponeTask(ws, 't1', '2026-12-06')!;
    expect(No.noteById(r.ws, 't1')!.due).toBe('2026-12-07');
    expect(No.noteById(TD.uncheckTask(r.ws, r.before), 't1')!.due).toBe('2026-12-04');
    const later = No.updateNote(ws, 't1', { due: '2026-12-09' } as any);
    expect(TD.postponeTask(later, 't1', '2026-12-06')).toBeNull();
    const { reducer } = await import('./useWorkspace');
    expect(No.noteById(reducer(ws, { type: 'taskPostpone', note: 't1', today: '2026-12-06' }), 't1')!.due).toBe('2026-12-07');
    expect(EXPLAIN.some((e) => e.id === 'taskLater' && e.sel === '.tdk__later')).toBe(true);
    expect(TASKS_TEXT.laterDone('A', 'Mo 07.12.')).toBe('„A“ ist jetzt Mo 07.12. fällig.');
    expect(typeof (EN as any).TASKS_TEXT.laterDone).toBe('function');
    const s = await src('components/TaskDesk.tsx');
    expect(s).toContain("const canLater = !pick && !!p.onPostpone && (w.k === 'late' || w.k === 'today');"); // V296: in der Mehrfachauswahl ohne „Morgen“ je Zeile
  });
  it('Reducer: taskCheck und taskUncheck', async () => {
    const { reducer } = await import('./useWorkspace');
    const ws = base();
    const a = reducer(ws, { type: 'taskCheck', note: 't1', here: 'v1' });
    expect(No.noteById(a, 't1')!.state).toBe('done');
    const b = reducer(a, { type: 'taskUncheck', before: No.noteById(ws, 't1')! });
    expect(No.noteById(b, 't1')!.state).toBe(No.noteById(ws, 't1')!.state);
  });
  it('Texte de/en und Erklär-Katalog', () => {
    expect(TASKS_TEXT.check('A')).toBe('„A“ als erledigt abhaken');
    expect(TASKS_TEXT.checked('A')).toBe('„A“ erledigt.');
    const en: any = (EN as any).TASKS_TEXT;
    for (const k of ['checkKey', 'check', 'checked', 'checkedAgain', 'checkLocked', 'checkOpen', 'undo', 'unchecked']) expect(en[k], k).toBeDefined();
    expect(EXPLAIN.some((e) => e.id === 'taskCheck' && e.sel === '.tdk__check')).toBe(true);
    expect(EXPLAIN_TEXT.items.taskCheck).toBeDefined();
    expect((EN as any).EXPLAIN_TEXT.items.taskCheck).toBeDefined();
  });
  it('Oberfläche: Meldung am Ort mit Rückgängig, Fokus darauf, leere Liste behält die Meldung', async () => {
    const s = await src('components/TaskDesk.tsx');
    expect(s).toContain('className="tdk__check"');
    expect(s).toContain('taskLock(ws, t.note.id, t.sheet.id)');
    expect(s).toContain("e.key === 'Enter' && (e.ctrlKey || e.metaKey) && (e.preventDefault(), check(t, at))");
    expect(s).toContain('role="status"');
    expect(s).toContain('rows.splice(Math.min(msg!.at, rows.length), 0, m)');
    expect(s.match(/dueList\.length === 0 && !msg/g)?.length).toBe(1); // V330: Streifen ohne Liste
    const app = await src('App.tsx');
    expect(app.match(/onCheck=\{checkDueTask\} onUncheck=\{uncheckDueTask\}/g)?.length).toBe(2);
    const ov = await src('components/Overview.tsx');
    expect(ov).toContain("type: 'taskCheck'");
  });
});
