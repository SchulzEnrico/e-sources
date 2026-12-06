import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import { reducer } from './useWorkspace';
import { PRUEFLISTE, PRUEFLISTE_VIEW, PRUEF_REV, seedPruefliste } from './pruefliste';
import type { Workspace } from './types';

const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

const TODAY = '2026-12-05';

function sample(): Workspace {
  let ws = W.defaultWorkspace();
  for (const t of ['beide', 'nurListe', 'nurBoard']) {
    const r = No.createNote(ws, { title: t }, { id: t, now: 1 });
    ws = r.ws;
  }
  ws = No.createView(ws, 'todo', 'Prüfliste', { id: 'pl' }).ws;
  ws = No.createView(ws, 'kanban', 'Board', { id: 'kb' }).ws;
  ws = {
    ...ws,
    noteViews: (ws.noteViews ?? []).map((v) =>
      v.id === 'pl' ? { ...v, ids: ['beide', 'nurListe'] } : v.id === 'kb' ? { ...v, cols: (v.cols ?? []).map((c, i) => (i === 0 ? { ...c, ids: ['beide', 'nurBoard'] } : c)) } : v,
    ),
  };
  return ws;
}
const ids = (l: TD.DueTask[]) => l.map((t) => t.note.id).sort();

/** V286 (Regel „Sheets wählen, ob sie in „Alle Aufgaben“ stehen“) */
describe('V286 Sheet nicht in „Alle Aufgaben“', () => {
  it('ohne Schalter stehen alle offenen Karten da', () => {
    expect(ids(TD.taskList(sample(), 'open', TODAY))).toEqual(['beide', 'nurBoard', 'nurListe']);
  });
  it('Schalter aus: Karten nur aus diesem Sheet fehlen, eine Karte auch in einem anderen Sheet bleibt (mit dessen Namen)', () => {
    const ws = reducer(sample(), { type: 'sheetNotAll', view: 'pl', on: true });
    const l = TD.taskList(ws, 'open', TODAY);
    expect(ids(l)).toEqual(['beide', 'nurBoard']);
    expect(l.find((t) => t.note.id === 'beide')?.sheet.id).toBe('kb');
  });
  // V314 (Regel „Ein Termin zählt immer“): Karten mit „fällig am“ bleiben auch aus so einem Sheet sichtbar
  it('fällige Karten aus so einem Sheet bleiben unter „Fällig“ (V314)', () => {
    let ws = sample();
    ws = { ...ws, notes: (ws.notes ?? []).map((n) => (n.id === 'nurListe' ? { ...n, due: TODAY } : n)) };
    expect(TD.dueTasks(ws, TODAY).today.map((t) => t.note.id)).toEqual(['nurListe']);
    ws = reducer(ws, { type: 'sheetNotAll', view: 'pl', on: true });
    expect(TD.dueTasks(ws, TODAY).today.map((t) => t.note.id)).toEqual(['nurListe']);
  });
  it('wieder an: Feld verschwindet; die Aufgaben-Sheet-Kachel zählt immer', () => {
    let ws = reducer(sample(), { type: 'sheetNotAll', view: 'pl', on: true });
    expect(No.viewById(ws, 'pl')?.notAll).toBe(true);
    expect(TD.taskSheets(ws, TODAY).find((s) => s.view.id === 'pl')?.open).toBe(2);
    ws = reducer(ws, { type: 'sheetNotAll', view: 'pl', on: false });
    expect('notAll' in (No.viewById(ws, 'pl') ?? {})).toBe(false);
  });
  it('bleibt beim Laden erhalten (parseNoteViews)', () => {
    const v = No.parseNoteViews([{ id: 'x', kind: 'todo', name: 'X', ids: [], notAll: true }], new Set(), new Set());
    expect(v[0]?.notAll).toBe(true);
  });
  it('die Prüfliste steht von Anfang an nicht in „Alle Aufgaben“', () => {
    const r = seedPruefliste(W.defaultWorkspace(), { view: false, nrs: [] });
    expect(No.viewById(r.ws, PRUEFLISTE_VIEW)?.notAll).toBe(true);
    expect(r.seen.rev).toBe(PRUEF_REV);
    expect(TD.taskList(r.ws, 'open', TODAY).length).toBe(0);
  });
  it('eine schon angelegte Prüfliste (Stand 3) wird einmal herausgenommen, danach entscheidet der Schalter', () => {
    const first = seedPruefliste(W.defaultWorkspace(), { view: false, nrs: [] });
    const old = reducer(first.ws, { type: 'sheetNotAll', view: PRUEFLISTE_VIEW, on: false });
    const nrs = PRUEFLISTE.map((p) => p.nr);
    const r = seedPruefliste(old, { view: true, nrs, rev: 3 });
    expect(No.viewById(r.ws, PRUEFLISTE_VIEW)?.notAll).toBe(true);
    const back = reducer(r.ws, { type: 'sheetNotAll', view: PRUEFLISTE_VIEW, on: false });
    const again = seedPruefliste(back, r.seen);
    expect(No.viewById(again.ws, PRUEFLISTE_VIEW)?.notAll).toBeUndefined();
  });
  it('Schalter steht im ⋮ des Pads, nur bei Aufgaben-Sheets, mit Meldung am Ort', async () => {
    const s = await read('components/Pad.tsx');
    expect(s).toContain("type: 'sheetNotAll'");
    expect(s).toMatch(/isTaskSheet\(sheet\)[\s\S]{0,120}ALL_TASKS_TEXT\.menu|isTaskSheet\(sheet\) && \(/);
    expect(s).toMatch(/tellHere\(off \? ALL_TASKS_TEXT\.off/);
  });
});

/** V286 (allgemeine Regel „Ein Fenster öffnet immer oben“) */
describe('V286 Fenster öffnen oben', () => {
  it('Kartenfenster setzt den Fokus über openAtTop (X sichtbar, auch wenn eine leere Notiz darin zuerst fokussiert)', async () => {
    const k = await read('components/keepFocus.ts');
    expect(k).toContain('export function openAtTop(');
    expect(k).toMatch(/box\.scrollTop = 0/);
    expect(k).toContain('requestAnimationFrame');
    const s = await read('components/SheetViews.tsx');
    expect(s).toContain("openAtTop(box.current, '.cardwin__x')");
    expect(s).not.toContain("querySelector<HTMLElement>('.cardwin__x')?.focus({ preventScroll: true })");
  });
});

/** V286 (Regel „Lesbare Mindestgröße“ überall): Text mindestens 12 px – Ausnahmen nur Zählpunkte, Zeichen, Zierschrift, Papier. */
describe('V286 Lesbare Mindestgröße', () => {
  const EXC = /__n\b|__n[ ,{:.]|__count\b|tabcount|__dot\b|avatar|__num\b|tpic__num|letter|caret|win__close|__step|radar__front|radar__map|search-tab|__kw|__mono|notegrip|focus-meter|ovf__n|dcl__x|pjs__dot|lc__over|kcol__over|kcol__fold|paper|pjf|cover__|pjr|@page|kcal__num|kst__num/;
  it('keine festen Größen unter 12 px bei Text', async () => {
    const lines = (await read('App.css')).split('\n');
    let sel = '';
    let print = 0;
    const bad: string[] = [];
    for (const l of lines) {
      if (l.includes('@media print')) print = 1;
      if (print) {
        if (/^\s*}\s*$/.test(l) || /}\s*}\s*$/.test(l)) print = 0;
        continue;
      }
      if (l.includes('{')) sel = l.split('{')[0];
      const s = l.includes('{') ? l.split('{')[0] : sel;
      if (/font-size:\s*(?:10|10\.5|11|11\.5)px/.test(l) && !EXC.test(s)) bad.push(s.trim());
    }
    expect(bad).toEqual([]);
  });
  it('Beischriften im Task Desk, in den Notiz-Details und „mehr“ sind mindestens 12 px', async () => {
    const css = await read('App.css');
    expect(css).toMatch(/\.tdk__pill \{[^}]*font-size: var\(--fs-aside\)/);
    expect(css).toMatch(/\.note__detbtn \{[^}]*font-size: max\(var\(--fs-aside\), 0\.85em\)/);
    expect(css).toMatch(/\.moreline__btn \{[^}]*font-size: max\(var\(--fs-aside\), 0\.9em\)/);
  });
});
