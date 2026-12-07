import { describe, expect, it } from 'vitest';
import * as S from './noteSources';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { originOf } from './bookmarks';
import { EXPLAIN } from './explain';
import { EXPLAIN_TEXT, SOURCE_LINK_TEXT, TASKS_TEXT } from './terms';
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

/** V296 (Regel „Verschieben, wo der Termin steht“): „→ Morgen“ auch am Feld „fällig am“ jeder Notiz */
describe('V296 „→ Morgen“ am Feld „fällig am“', () => {
  it('laterDue: überfällig/heute → morgen; später, ohne Termin, erledigt → null', () => {
    expect(TD.laterDue({ state: 'open', due: '2026-12-04' } as any, '2026-12-06')).toBe('2026-12-07');
    expect(TD.laterDue({ state: 'open', due: '2026-12-06' } as any, '2026-12-06')).toBe('2026-12-07');
    expect(TD.laterDue({ state: 'open', due: '2026-12-07' } as any, '2026-12-06')).toBeNull();
    expect(TD.laterDue({ state: 'open' } as any, '2026-12-06')).toBeNull();
    expect(TD.laterDue({ state: 'done', due: '2026-12-04' } as any, '2026-12-06')).toBeNull();
    expect(TD.laterDue({ state: 'archived', due: '2026-12-04' } as any, '2026-12-06')).toBeNull();
  });
  it('postponeTask nutzt dieselbe Regel', () => {
    const ws = No.updateNote(base(), 't1', { due: '2026-12-01' } as any);
    expect(No.noteById(TD.postponeTask(ws, 't1', '2026-12-06')!.ws, 't1')!.due).toBe('2026-12-07');
  });
  it('NoteTab: Knopf am Feld, Rückgängig, Fokus aufs Datumsfeld', async () => {
    const s = await src('components/NoteTab.tsx');
    expect(s).toContain('const laterTo = laterDue(n);');
    expect(s).toContain('className="note__undo note__later"');
    expect(s).toContain("() => edit({ due: old })");
    expect(s).toContain("keepFocus(rootEl.current, '.note__opt--due input', '.note__status .note__undo')");
    const kf = await src('components/keepFocus.ts');
    expect(kf).toContain('x.getClientRects().length > 0');
    expect(s.indexOf('note__opt--due')).toBeLessThan(s.indexOf('className="note__undo note__later"'));
    const css = await src('App.css');
    expect(css).toContain('.note__later {');
  });
});

/** V296: Herkunft einer Source auch in der Library-Zeile (Zähler „Notizen“) */
describe('V296 Herkunft am Notiz-Zähler einer Source', () => {
  const mk = (() => {
    let i = 0;
    return () => `s${++i}`;
  })();
  it('sourceNotesList: Herkunfts-Notiz zuerst, keine Doppelten', () => {
    let ws = defaultWorkspace();
    for (const id of ['a', 'b']) ws = createNote(ws, { title: id.toUpperCase() }, { id }).ws;
    ws = S.linkSource(ws, 'b', { url: 'https://q.de/', title: 'Q' }, mk).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://q.de/', title: 'Q' }, mk).ws;
    const b = ws.bookmarks.find((x) => x.url.startsWith('https://q.de'))!;
    expect(b.origin?.note).toBe('b');
    const r = S.sourceNotesList(ws, b);
    expect(r.notes.map((n) => n.id)).toEqual(['b', 'a']);
    expect([...r.from]).toEqual(['b']);
  });
  it('Source ohne Notiz-Herkunft: nur die verknüpfenden Notizen, keine Marke', () => {
    let ws = defaultWorkspace();
    ws = createNote(ws, { title: 'A' }, { id: 'a' }).ws;
    ws = S.linkSource(ws, 'a', { url: 'https://r.de/', title: 'R' }, mk).ws;
    const b = { ...ws.bookmarks.find((x) => x.url.startsWith('https://r.de'))!, origin: originOf(ws, 'hand') };
    const r = S.sourceNotesList(ws, b);
    expect(r.notes.map((n) => n.id)).toEqual(['a']);
    expect(r.from.size).toBe(0);
  });
  it('Texte de/en und Oberfläche', async () => {
    expect(SOURCE_LINK_TEXT.notesFrom(2, 'X')).toBe('2 Notizen zu dieser Seite, stammt aus „X“ – Klick zeigt die Liste');
    expect(SOURCE_LINK_TEXT.fromMark).toBe('Herkunft');
    const en: any = (EN as any).SOURCE_LINK_TEXT;
    expect(typeof en.notesFrom).toBe('function');
    expect(typeof en.fromMark).toBe('string');
    const s = await src('components/SourceChips.tsx');
    expect(s).toContain('NS.sourceNotesList(ws, { id, url, origin })');
    expect(s).toContain('className="srcnotes__from"');
    for (const f of ['components/Bookmarks.tsx', 'components/SourceCockpit.tsx']) expect(await src(f), f).toContain('origin={b.origin} onFrom={from.filter}'); // V297: mit Filter „aus Notiz“
  });
});

/** V296 (wie Sources F-204): Mehrfachauswahl in „Alle Aufgaben“ */
describe('V296 Mehrfachauswahl in „Alle Aufgaben“', () => {
  it('checkTasks hakt alle ab, uncheckTasks stellt alle genau wieder her', () => {
    const ws = base();
    const r = TD.checkTasks(ws, [{ note: 't1', here: 'v1' }, { note: 't2', here: 'v1' }]);
    expect(r.before.map((n) => n.id)).toEqual(['t1', 't2']);
    expect(No.noteById(r.ws, 't1')!.state).toBe('done');
    expect(No.noteById(r.ws, 't2')!.state).toBe('done');
    expect(No.noteById(r.ws, 't3')!.state).not.toBe('done');
    const back = TD.uncheckTasks(r.ws, r.before);
    expect(No.noteById(back, 't1')).toEqual(No.noteById(ws, 't1'));
    expect(No.noteById(back, 't2')).toEqual(No.noteById(ws, 't2'));
  });
  it('schon erledigte oder fehlende werden übersprungen', () => {
    const ws = TD.checkTask(base(), 't1', 'v1')!.ws;
    const r = TD.checkTasks(ws, [{ note: 't1', here: 'v1' }, { note: 'gibtsnicht' }, { note: 't3', here: 'v1' }]);
    expect(r.before.map((n) => n.id)).toEqual(['t3']);
    expect(r.locked).toEqual([]);
  });
  it('postponeTasks: nur überfällige/heute fällige; Rückgängig holt alle Termine', () => {
    let ws = base();
    ws = No.updateNote(ws, 't1', { due: '2026-12-04' } as any);
    ws = No.updateNote(ws, 't2', { due: '2026-12-06' } as any);
    ws = No.updateNote(ws, 't3', { due: '2026-12-10' } as any);
    const r = TD.postponeTasks(ws, ['t1', 't2', 't3'], '2026-12-06');
    expect(r.before.map((n) => n.id)).toEqual(['t1', 't2']);
    expect(No.noteById(r.ws, 't1')!.due).toBe('2026-12-07');
    expect(No.noteById(r.ws, 't2')!.due).toBe('2026-12-07');
    expect(No.noteById(r.ws, 't3')!.due).toBe('2026-12-10');
    const back = TD.uncheckTasks(r.ws, r.before);
    expect(No.noteById(back, 't1')!.due).toBe('2026-12-04');
    expect(No.noteById(back, 't2')!.due).toBe('2026-12-06');
  });
  it('Reducer: taskCheckMany, taskPostponeMany, taskUncheckMany', async () => {
    const { reducer } = await import('./useWorkspace');
    let ws = No.updateNote(base(), 't3', { due: '2026-12-01' } as any);
    const a = reducer(ws, { type: 'taskCheckMany', items: [{ note: 't1', here: 'v1' }, { note: 't2', here: 'v1' }] });
    expect(['t1', 't2'].map((id) => No.noteById(a, id)!.state)).toEqual(['done', 'done']);
    const b = reducer(a, { type: 'taskUncheckMany', before: ['t1', 't2'].map((id) => No.noteById(ws, id)!) });
    expect(No.noteById(b, 't1')!.state).toBe(No.noteById(ws, 't1')!.state);
    const c = reducer(ws, { type: 'taskPostponeMany', notes: ['t3'], today: '2026-12-06' });
    expect(No.noteById(c, 't3')!.due).toBe('2026-12-07');
  });
  it('Texte de/en (Einzahl und Mehrzahl)', () => {
    expect(TASKS_TEXT.checkedMany(1, 0)).toBe('1 Aufgabe erledigt.');
    expect(TASKS_TEXT.checkedMany(3, 1)).toBe('3 Aufgaben erledigt. 1 setzt du im Board auf erledigt (dort steht der Ablauf).');
    expect(TASKS_TEXT.laterManyDone(2, 'Mo 07.12.', 0)).toBe('2 Aufgaben sind jetzt Mo 07.12. fällig.');
    expect(TASKS_TEXT.laterManyDone(1, 'Mo 07.12.', 1)).toBe('1 Aufgabe ist jetzt Mo 07.12. fällig. 1 war schon später fällig.');
    expect(TASKS_TEXT.picked(1)).toBe('1 gewählt');
    const en: any = (EN as any).TASKS_TEXT;
    for (const k of ['pickMode', 'pickModeHint', 'pickBar', 'pickRow', 'picked', 'pickAll', 'pickNone', 'pickDone', 'pickDoneHint', 'checkMany', 'checkManyHint', 'laterMany', 'laterManyHint', 'checkedMany', 'laterManyDone', 'manyNone']) {
      expect(en[k], k).toBeDefined();
      expect((TASKS_TEXT as any)[k], k).toBeDefined();
    }
  });
  it('Erklär-Katalog: Wahl-Kästchen vor dem Haken, Einträge de/en', () => {
    const i = EXPLAIN.findIndex((e) => e.id === 'taskPickRow');
    const j = EXPLAIN.findIndex((e) => e.id === 'taskCheck');
    expect(i).toBeGreaterThan(-1);
    expect(i).toBeLessThan(j);
    for (const id of ['taskPickRow', 'taskPick', 'taskPickBar', 'srcNotes', 'ntLater']) {
      expect(EXPLAIN.some((e) => e.id === id), id).toBe(true);
      expect((EXPLAIN_TEXT.items as any)[id], id).toBeDefined();
      expect((EN as any).EXPLAIN_TEXT.items[id], id).toBeDefined();
    }
  });
  it('Oberfläche: Auswahl als Checkbox, Leiste mit Rückgängig am Ort, Esc beendet, überall verdrahtet', async () => {
    const s = await src('components/TaskDesk.tsx');
    expect(s).toContain('role="checkbox" aria-checked={on} className="tdk__check tdk__pick"');
    // V297: die Leiste steht seit V297 als gemeinsame Komponente in TaskPickBar.tsx (auch für To-do-Listen)
    const bar = await src('components/TaskPickBar.tsx');
    expect(bar).toContain('className="tdk__pickbar" role="group"');
    expect(bar).toContain("e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), p.onEnd())");
    expect(s).toContain('onEnd={endPick}');
    expect(s).toContain("tell({ id: 'many', at: 0, text: TX.checkedMany(r.before.length, r.locked.length), many: r.before })");
    expect(s).toContain('p.onUncheckMany?.(msg.many)');
    expect(s).toContain("p.onCheck && !pick && e.key === 'Enter'");
    expect(s.match(/\{pickTools\}/g)?.length).toBe(1); // V330: Streifen ohne „Mehrere …“
    const app = await src('App.tsx');
    expect(app.match(/onCheckMany=\{checkDueTasks\} onPostponeMany=\{postponeDueTasks\} onUncheckMany=\{uncheckDueTasks\}/g)?.length).toBe(2);
    const ov = await src('components/Overview.tsx');
    expect(ov).toContain("type: 'taskCheckMany'");
    expect(ov).toContain("type: 'taskUncheckMany'");
    const css = await src('App.css');
    expect(css).toContain('.tdk__pickbar {');
    expect(css).toContain('.tdk__row.is-picked');
  });
});
