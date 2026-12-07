import { describe, expect, it } from 'vitest';
import { PRUEFLISTE } from './pruefliste';
import * as LS from './listSort';
import { LIB_TEXT } from './terms';
import { EN } from './terms.en';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

describe('V307 @-Vorschläge überall (Baustein MentionField)', () => {
  it('ein Baustein für Feld, Vorschläge und „@ Person …“', async () => {
    const m = await src('components/MentionField.tsx');
    expect(m).toContain('export function MentionField(');
    expect(m).toContain('Cm.mentionQuery(props.value, caret)');
    expect(m).toContain('Cm.applyMention(');
    expect(m).toContain('role="listbox"');
    expect(m).toContain('mentionPersons(props.ws)'); // V310: folgt dem Projekt-Filter, Claude bleibt drin
  });
  it('das Kartenfenster nutzt den Baustein, ohne eigene Kopie', async () => {
    const c = await src('components/CardComments.tsx');
    expect(c).toContain('<MentionField');
    expect(c.includes('Cm.mentionQuery')).toBe(false);
    expect(c.includes('role="listbox"')).toBe(false);
  });
  it('gleicher Aufbau: Kommentare auch im Pad und in der Aufgaben-Bühne', async () => {
    expect(await src('components/Pad.tsx')).toContain('<CardComments ws={ws} dispatch={dispatch} noteId={open} say={props.say} />');
    expect(await src('components/TaskStage.tsx')).toContain('<CardComments ws={ws} dispatch={p.dispatch} noteId={stage.id}');
  });
  it('Prüfpunkte 142–143', () => {
    const neu = PRUEFLISTE.slice(141, 143);
    expect(neu.map((p) => p.nr)).toEqual([142, 143]);
    for (const p of neu) expect(p.erwartet.length).toBeGreaterThan(40);
  });
});

describe('V307 „Alle Aufgaben“ sortieren', () => {
  const t = (id: string, title: string, sheet: string, due: string, important = false, urgent = false) =>
    ({ note: { id, important, urgent } as any, title, sheet: { name: sheet }, due });
  // so kommt die Liste aus taskList: nach Termin, ohne Termin zuletzt
  const L = [t('a', 'Zebra', 'Kanban', '2026-12-01'), t('b', 'apfel', 'Aufgaben', '2026-12-05', false, true), t('c', 'Mitte', 'Kanban', '2026-12-06', true), t('d', 'Beta', 'Aufgaben', '', true, true)];
  const ids = (x: { note: { id: string } }[]) => x.map((y) => y.note.id).join('');
  it('Termin lässt die Reihenfolge, wie sie ist', () => expect(ids(LS.sortTasks(L, 'due'))).toBe('abcd'));
  it('Wichtig zuerst wie die Matrix, darin nach Termin', () => expect(ids(LS.sortTasks(L, 'weight'))).toBe('dcba'));
  it('Titel A–Z ohne Groß/Klein', () => expect(ids(LS.sortTasks(L, 'title'))).toBe('bdca'));
  it('nach Sheet, darin nach Termin', () => expect(ids(LS.sortTasks(L, 'sheet'))).toBe('bdac'));
  it('verändert die Eingabe nicht', () => (LS.sortTasks(L, 'title'), expect(ids(L)).toBe('abcd')));
  it('Texte für jede Sortierung, auch englisch', () => {
    const en = (EN as any).LIB_TEXT;
    for (const k of LS.TASK_SORTS) {
      expect(LIB_TEXT.sortTasks[k]).toBeTruthy();
      expect(LIB_TEXT.sortTasksHint[k]).toBeTruthy();
      expect(en.sortTasks[k]).toBeTruthy();
      expect(en.sortTasksHint[k]).toBeTruthy();
    }
    expect(en.sortWheelTasks).toBeTruthy();
  });
  it('Task Desk zeigt das Rad (V330: der Streifen hat keine Liste mehr)', async () => {
    const d = await src('components/TaskDesk.tsx');
    expect(d.split('{sortWheel}').length - 1).toBe(1);
    expect(d).toContain('sortTasks(taskList(');
  });
});

describe('V307 Prüfpunkt 142 kommt einmal wieder', () => {
  it('fehlt die Aufgabe trotz Merker, wird sie einmal neu angelegt – danach bleibt Gelöschtes weg', async () => {
    const Pl = await import('./pruefliste');
    const { defaultWorkspace } = await import('./workspace');
    const No = await import('./notes');
    const all = PRUEFLISTE.map((p) => p.nr);
    const first = Pl.seedPruefliste(defaultWorkspace(), { view: false, nrs: [] });
    const lost = { ...first.ws, notes: (first.ws.notes ?? []).filter((n) => n.id !== Pl.pruefId(142)) };
    const again = Pl.seedPruefliste(lost, { view: true, nrs: all, rev: Pl.PRUEF_REV });
    expect(No.noteById(again.ws, Pl.pruefId(142))).toBeTruthy();
    expect(again.seen.again).toEqual([142]);
    // V329: „gelöscht“ heißt Lösch-Vermerk am Stand (markPruefGone), sonst kommt der Punkt wieder
    const gone = Pl.markPruefGone(again.ws, { ...again.ws, notes: (again.ws.notes ?? []).filter((n) => n.id !== Pl.pruefId(142)) });
    const later = Pl.seedPruefliste(gone, Pl.unionPruefSeen(again.seen, gone.pruef)!);
    expect(No.noteById(later.ws, Pl.pruefId(142))).toBeFalsy();
  });
  it('der zuletzt gesehene Stand überlebt das Neuladen des Moduls', async () => {
    const st = await src('workspace/storage.ts');
    expect(st).toContain('__esStoreHold ??= { known: null }');
    expect(/^let known\b/m.test(st)).toBe(false);
  });
});
