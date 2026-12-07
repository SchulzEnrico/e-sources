import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as R from './noteRefs';
import type { Workspace } from './types';

const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

/** V284 (F-268 Feinschliff): „Erwähnt in“ zählt Verweise schon im Entwurf mit – als „Entwurf“ gekennzeichnet. */
function sample(): Workspace {
  let ws = W.defaultWorkspace();
  const mk = (id: string, title: string, text = '', changed = 1) => {
    const r = No.createNote(ws, { title }, { id, now: changed });
    ws = { ...r.ws, notes: (r.ws.notes ?? []).map((n) => (n.id === id ? { ...n, text, changed } : n)) };
  };
  mk('a', 'Marktanalyse', 'Siehe [[Wettbewerb|b]].', 5);
  mk('b', 'Wettbewerb', '', 3);
  mk('c', 'Zusammenfassung', 'noch nichts', 9);
  return ws;
}

describe('V284 Erwähnt in mit Entwürfen', () => {
  it('gespeicherte Verweise zählen wie bisher, nicht als Entwurf', () => {
    const m = R.mentionsLive(sample(), 'b');
    expect(m.map((x) => [x.note.id, x.draft])).toEqual([['a', false]]);
  });
  it('ein Verweis nur im Entwurf zählt sofort mit und ist gekennzeichnet – gespeicherte stehen vorn', () => {
    const ws = No.setDraft(sample(), 'c', { text: 'Grundlage: [[Wettbewerb|b]]' });
    const m = R.mentionsLive(ws, 'b');
    expect(m.map((x) => [x.note.id, x.draft])).toEqual([['a', false], ['c', true]]);
    expect(R.mentionsOf(ws, 'b').map((n) => n.id)).toEqual(['a']);
  });
  it('Titel kommt aus dem Entwurf, die Notiz selbst zählt nie', () => {
    let ws = No.setDraft(sample(), 'c', { title: 'Neuer Name', text: '[[Wettbewerb|b]]' });
    ws = No.setDraft(ws, 'b', { text: 'Selbst [[Wettbewerb|b]]' });
    const m = R.mentionsLive(ws, 'b');
    expect(m.find((x) => x.note.id === 'c')?.title).toBe('Neuer Name');
    expect(m.some((x) => x.note.id === 'b')).toBe(false);
  });
  it('entfernt der Entwurf einen gespeicherten Verweis, zählt der gespeicherte Stand bis zum Speichern', () => {
    const ws = No.setDraft(sample(), 'a', { text: 'Siehe niemanden.' });
    expect(R.mentionsLive(ws, 'b').map((x) => [x.note.id, x.draft])).toEqual([['a', false]]);
  });
});

describe('V284 Rückgängig nach dem Verschieben setzt an die alte Stelle', () => {
  const S = () => import('./sheets');
  const withViews = (): Workspace => {
    const ws0 = sample();
    const views = [
      { id: 'quelle', kind: 'block', name: 'Quelle', ids: ['a', 'b', 'x'] },
      { id: 'ziel', kind: 'todo', name: 'Ziel', ids: [] },
      { id: 'brett', kind: 'kanban', name: 'Brett', ids: [], cols: [{ id: 'k1', name: 'Offen', ids: ['d0', 'c'] }, { id: 'k2', name: 'Läuft', ids: [] }] },
    ];
    return { ...ws0, noteViews: views as never };
  };
  it('Liste: Eintrag kommt an seinen alten Platz zurück, nicht ans Ende', async () => {
    const Sh = await S();
    const ws = withViews();
    const at = Sh.spotOf(ws, 'quelle', 'b')!;
    expect(at).toEqual({ index: 1 });
    const r = Sh.moveToSheet(ws, 'b', 'quelle', 'ziel');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(No.viewById(r.ws, 'quelle')!.ids).toEqual(['a', 'x']);
    const back = Sh.moveToSheet(r.ws, 'b', 'ziel', 'quelle', {}, at);
    expect(back.ok && No.viewById(back.ws, 'quelle')!.ids).toEqual(['a', 'b', 'x']);
  });
  it('Kanban: zurück in die alte Spalte an den alten Platz', async () => {
    const Sh = await S();
    const ws = withViews();
    const at = Sh.spotOf(ws, 'brett', 'c')!;
    expect(at).toEqual({ col: 'k1', index: 1 });
    const r = Sh.moveToSheet(ws, 'c', 'brett', 'ziel');
    if (!r.ok) throw new Error('nicht verschoben');
    const back = Sh.moveToSheet(r.ws, 'c', 'ziel', 'brett', {}, at);
    expect(back.ok && No.viewById(back.ws, 'brett')!.cols![0].ids).toEqual(['d0', 'c']);
    expect(Sh.spotOf(ws, 'quelle', 'fehlt')).toBeUndefined();
  });
  it('MoveToBar merkt sich die Stelle und setzt den Fokus auf „Rückgängig“', async () => {
    const src = await read('components/SheetViews.tsx');
    const body = src.slice(src.indexOf('export function MoveToBar'), src.indexOf('const key = (e: KeyboardEvent<HTMLDivElement>)'));
    expect(body.includes('Sh.spotOf(ws, sheetId, noteId)')).toBe(true);
    expect(body.includes('...(at ? { at } : {})')).toBe(true);
    expect((body.match(/focusUndo\(box\.current\)/g) ?? []).length).toBe(2);
  });
  it('Notizblock: Taste V auf einem Eintrag öffnet „Verschieben nach …“ (gleicher Aufbau wie To-do)', async () => {
    const src = await read('components/Pad.tsx');
    expect(src.includes('<MoveToBar')).toBe(true);
    expect(src.includes('aria-keyshortcuts="V"')).toBe(true);
  });
});

describe('V284 Nach „mehr zeigen“ geht es beim ersten neuen Eintrag weiter', () => {
  it('Task Desk: beide Ansichten begrenzen gleich, Fokus auf den ersten neuen Eintrag', async () => {
    const src = await read('components/TaskDesk.tsx');
    // V330: der Streifen „Alle Aufgaben“ hat keine Liste mehr – nur der Task Desk
    expect((src.match(/\{dueItems\((true|false)\)\}/g) ?? []).length).toBe(1);
    expect(src.includes("querySelectorAll<HTMLElement>('.tdk__duebtn')[DUE_MAX]?.focus()")).toBe(true);
    expect(src.includes('dueList.map((t) => dueRow(t, true))')).toBe(false);
  });
  it('Kalender im Board: „+ n weitere“ führt den Fokus zum ersten neuen Termin', async () => {
    const src = await read('components/KanbanViews.tsx');
    expect(src.includes("querySelectorAll<HTMLElement>('.kcal__list > li > button')[MAX]?.focus()")).toBe(true);
  });
});
