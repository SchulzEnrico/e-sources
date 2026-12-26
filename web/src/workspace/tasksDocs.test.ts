import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import * as Dc from './docs';
import * as SR from './searchRank';
import { DESK_MODE_ORDER, isDeskMode, modeOf, parseModes } from './deskMode';
import { parseWorkspace } from './storage';
import { PART_OF } from './transferParts';
import type { Workspace } from './types';

/** V189 (F-248, Doc „V188 – Word und Excel im Portal“, W13–W20): Task Desk, Klasse Dokument, neue Such-Chips. */
const TODAY = '2026-11-29';

function sample(): Workspace {
  let ws = W.defaultWorkspace();
  const mk = (title: string, due?: string, state?: 'done') => {
    const r = No.createNote(ws, { title }, { id: title, now: 1 });
    ws = { ...r.ws, notes: (r.ws.notes ?? []).map((n) => (n.id === title ? { ...n, ...(due ? { due } : {}), ...(state ? { state } : {}) } : n)) };
  };
  mk('alt', '2026-11-20');
  mk('heute', TODAY);
  mk('morgen', '2026-11-30');
  mk('fertig', '2026-11-01', 'done');
  mk('frei');
  ws = No.createView(ws, 'todo', 'Einkauf', { id: 'td' }).ws;
  ws = No.createView(ws, 'kanban', 'Vertrieb', { id: 'kb' }).ws;
  ws = No.createView(ws, 'block', 'Ideen', { id: 'bl' }).ws;
  ws = {
    ...ws,
    noteViews: (ws.noteViews ?? []).map((v) =>
      v.id === 'td' ? { ...v, ids: ['alt', 'fertig'] } : v.id === 'kb' ? { ...v, star: true as const, owner: { kind: 'project' as const, id: 'p1' }, cols: (v.cols ?? []).map((c, i) => (i === 0 ? { ...c, ids: ['heute', 'morgen', 'alt'] } : c)) } : { ...v, ids: ['frei'] },
    ),
  };
  return ws;
}

describe('V189: Task Desk (W15–W18)', () => {
  it('Rad „Arbeitsweise dieses Desks“: Sources · Notes & Docs · Tasks · Projects, gemerkte Wahl „tasks“ bleibt', () => {
    expect(DESK_MODE_ORDER).toEqual(['desk', 'notes', 'tasks', 'projects']);
    expect(isDeskMode('tasks')).toBe(true);
    expect(isDeskMode('board')).toBe(false);
    const m = parseModes(JSON.stringify({ '': 'tasks', w2: 'quatsch', w3: 'projects' }));
    expect(m).toEqual({ '': 'tasks', w3: 'projects' });
    expect(modeOf(m, '')).toBe('tasks');
    expect(modeOf(m, 'neu')).toBe('notes');
  });
  it('nur Aufgaben-Sheets, Stern zuerst, Zahlen je Sheet, Projekt aus dem Besitzer', () => {
    const list = TD.taskSheets(sample(), TODAY);
    expect(list.map((s) => s.view.id)).toEqual(['kb', 'td']);
    const kb = list[0];
    expect([kb.open, kb.done, kb.today, kb.overdue, kb.project]).toEqual([3, 0, 1, 1, 'p1']);
    const td = list[1];
    expect([td.open, td.done, td.today, td.overdue]).toEqual([1, 1, 0, 1]);
  });
  it('Alle Aufgaben: überfällig und heute, jede Karte einmal, Notizblock ohne Datum zählt nicht', () => {
    const d = TD.dueTasks(sample(), TODAY);
    expect(d.overdue.map((t) => t.note.id)).toEqual(['alt']);
    expect(d.today.map((t) => t.note.id)).toEqual(['heute']);
    expect(d.overdue[0].late).toBe(true);
    // „frei“ liegt nur im Notizblock, „fertig“ ist erledigt, „morgen“ ist noch nicht fällig
  });
  it('archivierte Kanban-Spalten zählen nicht', () => {
    const ws = sample();
    const kb = ws.noteViews!.find((v) => v.id === 'kb')!;
    const moved = { ...ws, noteViews: ws.noteViews!.map((v) => (v.id === 'kb' ? { ...kb, cols: kb.cols!.map((c, i) => (i === 0 ? { ...c, ids: [] } : c)), archivedCols: [{ ...kb.cols![0] }] } : v)) };
    expect(TD.taskSheets(moved, TODAY).find((s) => s.view.id === 'kb')!.open).toBe(0);
  });
});

describe('V189: Klasse Dokument (W2–W4, W8, W13)', () => {
  const doc = (id: string, name: string): Dc.DocFile => ({ id, name, kind: Dc.docKindOf(name), at: '2026-11-29T10:00:00Z', size: 2048 });
  it('Art aus Endung bzw. MIME, Makros erkannt, alte Formate eigens', () => {
    expect(Dc.docKindOf('Bericht.DOCX')).toBe('word');
    expect(Dc.docKindOf('Kosten.xlsm')).toBe('excel');
    expect(Dc.docKindOf('scan', 'application/pdf')).toBe('pdf');
    expect(Dc.docKindOf('foto', 'image/heic')).toBe('image');
    expect(Dc.docKindOf('alt.xls')).toBe('old');
    expect(Dc.docKindOf('x.zip')).toBe('other');
    expect(Dc.hasMacros('a.docm')).toBe(true);
    expect(Dc.sizeText(2048)).toBe('2 KB');
    expect(Dc.sizeText(3.4 * 1024 * 1024)).toBe('3,4 MB');
  });
  it('anlegen mit Verweis an der Notiz, umbenennen, entfernen nimmt den Verweis mit', () => {
    let ws = sample();
    ws = Dc.addDoc(ws, doc('d1', 'Plan.docx'), 'heute');
    expect(Dc.docsOf(ws)).toHaveLength(1);
    const n = No.noteById(ws, 'heute')!;
    expect(n.attach).toEqual([{ kind: 'doc', ref: 'd1', name: 'Plan.docx' }]);
    expect(Dc.docsOfNote(ws, n).map((d) => d.id)).toEqual(['d1']);
    expect(Dc.addDoc(ws, doc('d1', 'x.docx'))).toBe(ws);
    ws = Dc.renameDoc(ws, 'd1', '  Plan v2.docx ');
    expect(Dc.docById(ws, 'd1')!.name).toBe('Plan v2.docx');
    ws = Dc.placeDoc(ws, 'd1', { project: 'p1' });
    expect(Dc.docsOfProject(ws, 'p1')).toHaveLength(1);
    ws = Dc.removeDoc(ws, 'd1');
    expect(ws.docs).toBeUndefined();
    expect(No.noteById(ws, 'heute')!.attach).toBeUndefined();
  });
  it('Umstieg beim Laden: alter Anhang „file“ wird Dokument mit Verweis „doc“, Dokumente gehören zum Teil „Notizen“', () => {
    const ws = sample();
    const raw = JSON.parse(JSON.stringify({ ...ws, notes: ws.notes!.map((n) => (n.id === 'heute' ? { ...n, attach: [{ kind: 'file', ref: 'f9', name: 'Angebot.xlsx' }] } : n)) }));
    const back = parseWorkspace(raw)!;
    expect(back.docs).toEqual([{ id: 'f9', name: 'Angebot.xlsx', kind: 'excel', at: new Date(0).toISOString() }]);
    expect(No.noteById(back, 'heute')!.attach).toEqual([{ kind: 'doc', ref: 'f9', name: 'Angebot.xlsx' }]);
    // zweimal laden ändert nichts mehr
    expect(parseWorkspace(JSON.parse(JSON.stringify(back)))!.docs).toEqual(back.docs);
    expect(PART_OF.docs).toBe('notes');
  });
  it('Lesen: Unsinn fällt weg, Doppelte einmal, unbekanntes Projekt fällt weg', () => {
    const list = Dc.parseDocs([{ id: 'a', name: 'A.pdf', size: -3 }, { id: 'a', name: 'B.pdf' }, { name: 'ohne Id' }, 7, { id: 'b', name: 'M.xlsm', project: 'weg', tags: ['x', 'x', ' '] }]);
    expect(list.map((d) => [d.id, d.kind, d.size, d.macro, d.tags])).toEqual([
      ['a', 'pdf', undefined, undefined, undefined],
      ['b', 'excel', undefined, true, ['x']],
    ]);
    const clean = Dc.adoptFiles([], list, new Set(['p1']));
    expect(clean.docs[1].project).toBeUndefined();
  });
});

describe('V189: Such-Chips „Dokumente“ und „Aufgaben“ (W13)', () => {
  it('Reihenfolge, Zuordnung und Zählung', () => {
    expect(SR.SEARCH_CHIPS).toEqual(['all', 'portals', 'projects', 'library', 'notes', 'docs', 'tasks', 'functions']);
    expect(SR.chipOf('doc')).toBe('docs');
    expect(SR.chipOf('board')).toBe('tasks');
    expect(SR.chipOf('view')).toBe('notes');
    const n = SR.chipCounts([{ kind: 'doc' }, { kind: 'board' }, { kind: 'board' }, { kind: 'note' }]);
    expect([n.docs, n.tasks, n.notes, n.all]).toEqual([1, 2, 1, 4]);
    expect(SR.chipStep('notes', 1, n)).toBe('docs');
  });
});

describe('V190 (Enrico 11:52): Pads des Task Desks liegen in den anderen Bereichen im Dock', () => {
  it('Markierung, Anzeige je Bereich, „heraus“ aus dem Dock', async () => {
    const Pd = await import('./pads');
    const pad = (id: string, extra = {}) => ({ id, desk: '', sheets: [`s-${id}`], active: `s-${id}`, ...extra });
    let ws: Workspace = { ...W.defaultWorkspace(), pads: [pad('a'), pad('b'), pad('n', { notes: true }), pad('d', { docked: true })] };
    ws = Pd.setTasksOnly(ws, ['b', 'n', 'd'], true);
    expect(Pd.padsOf(ws).filter((p) => p.tasks).map((p) => p.id)).toEqual(['b']);
    expect(Pd.deskPadsOn(ws, '').map((p) => p.id)).toEqual(['a', 'd']);
    expect(Pd.deskPadsOn(ws, '', true).map((p) => p.id)).toEqual(['b']);
    expect(Pd.dockedOn(ws, '', false).map((p) => p.id)).toEqual(['b', 'd']);
    expect(Pd.dockedOn(ws, '', true).map((p) => p.id)).toEqual(['a', 'd']);
    expect(Pd.dockedOn(ws, '').map((p) => p.id)).toEqual(['d']);
    // „heraus“ im Source Desk: das Pad gehört danach dorthin
    ws = Pd.dockPad(ws, 'b', false);
    expect(Pd.padById(ws, 'b')!.tasks).toBe(undefined);
    expect(Pd.padsOf(ws).at(-1)!.id).toBe('b');
    ws = Pd.setTasksOnly(ws, ['a'], true);
    expect(Pd.padById(ws, 'a')!.tasks).toBe(true);
  });
});
