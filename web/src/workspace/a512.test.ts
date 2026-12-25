/** A512 (F-210): Notizen- und Aufgaben-Layouts als Datei speichern und laden */
import { describe, expect, it } from 'vitest';
import * as NF from './notesLayoutFile';
import * as NL from './notesLayouts';
import { NOTES_LAYOUT_TEXT, TASK_LAYOUT_TEXT } from './terms';
import { leaves, rects } from './tree';
import type { NoteView, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { portalStore } from './a503.help';

const KEY = 'laptop:landscape';
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const empty = (): Workspace => ({ ...portalStore.base(), notes: [], noteViews: [], pads: [], deskNotes: {} });
/** Aktives Layout „Fokus“ mit einer Notiz, eigenen Spalten und Angaben, die nie in die Datei dürfen */
const mine = (realm: NL.LayoutRealm = 'notes'): Workspace => {
  const w = run(empty(), { type: 'notesAdd', desk: '', from: 'focus', key: KEY, name: 'Woche Müller', id: 'L', realm });
  return {
    ...w, notes: [{ id: 'n1', title: 'Geheime Notiz', text: 'x', state: 'open', trail: [] }] as unknown as Workspace['notes'],
    noteViews: w.noteViews!.map((v): NoteView => (v.kind === 'kanban' ? { ...v, name: 'Kunden', review: true, watch: ['Beobachter'], sources: [{ id: 'q' }] as unknown as NoteView['sources'], cols: [{ id: 'c1', name: 'Neu', ids: ['n1'], state: 'open', wip: 3 }, { id: 'c2', name: 'Fertig', ids: [], state: 'done' }] } : v)),
  };
};
const file = (w: Workspace, id = 'L', realm: NL.LayoutRealm = 'notes') => NF.layoutToFile(NL.realmWs(w, '', realm), '', id, realm, new Date(0))!;
const read = (f: unknown, realm: NL.LayoutRealm = 'notes') => NF.readLayoutFile(typeof f === 'string' ? f : JSON.stringify(f), realm);
const load = (w: Workspace, f: NF.NotesLayoutFile, realm: NL.LayoutRealm = 'notes') => {
  const r = read(f, realm);
  if (!r.ok) throw new Error(r.error);
  return run(w, { type: 'notesLoad', desk: '', id: 'neu', name: r.layout.name, layout: r.layout, realm });
};

describe('A512 Notizen-Layout als Datei', () => {
  it('hält Anordnung, Art, Name und Spalten, aber keine Notizen, Personen, Sources oder Ids', () => {
    const w = mine(); const f = file(w); const text = JSON.stringify(f);
    expect(f.layout.pads.map((p) => p.sheets.map((s) => s.kind))).toEqual([['kanban'], ['todo']]);
    expect(f.layout.pads[0].sheets[0]).toEqual({ kind: 'kanban', name: 'Kunden', review: true, cols: [{ name: 'Neu', state: 'open', wip: 3 }, { name: 'Fertig', state: 'done' }] });
    for (const no of ['Geheime', 'n1', 'Beobachter', '"q"', ...w.pads!.map((p) => p.id), ...w.noteViews!.map((v) => v.id)]) expect(text).not.toContain(no);
  });
  it('lädt mit neuen, leeren Sheets; das aktive Layout und seine Pads bleiben', () => {
    const w = mine(); const n = load(w, file(w)); const d = NL.notesLayoutsOf(n, '');
    expect(d.active).toBe('L'); expect(n.pads).toEqual(w.pads); expect(n.noteViews!.slice(0, 2)).toEqual(w.noteViews);
    const neu = n.noteViews!.slice(2);
    expect(neu.map((v) => v.name)).toEqual(['Kunden 2', `${w.noteViews![1].name} 2`]);
    expect(neu[0].cols!.map((c) => [c.name, c.state, c.wip, c.ids.length])).toEqual([['Neu', 'open', 3, 0], ['Fertig', 'done', undefined, 0]]);
    expect(neu[0].review).toBe(true);
    const all = [...n.noteViews!.flatMap((v) => [v.id, ...(v.cols ?? []).map((c) => c.id)])]; expect(new Set(all).size).toBe(all.length);
  });
  it('gleiche Aufteilung nach dem Wechsel', () => {
    const w = mine(); const n = run(load(w, file(w)), { type: 'notesSwitch', desk: '', id: 'neu' });
    const tree = NL.noteTreeFor(n, '', KEY)!;
    expect(leaves(tree)).toEqual(n.pads!.map((p) => p.id)); expect([...rects(tree).values()].map((r) => +r.w.toFixed(3))).toEqual([0.667, 0.333]);
  });
  it('nicht aktives und mitgeliefertes Layout lassen sich speichern, eins ohne Pads nicht', () => {
    const w = run(mine(), { type: 'notesAdd', desk: '', from: 'empty', key: KEY, name: 'Leer', id: 'E' });
    expect(file(w).layout.pads).toHaveLength(2); expect(NF.layoutToFile(w, '', 'E', 'notes')).toBeNull();
    const b = NF.builtinToFile(w, 'day', 'Tagesplanung', KEY, 'notes')!;
    expect(b.layout.pads.map((p) => p.sheets[0].name).join()).not.toMatch(/\d/); expect(load(w, b).noteViews).toHaveLength(w.noteViews!.length + 3);
  });
  it('Aufgaben-Layout: Main Stage bleibt draußen, die Pads füllen den Platz, der andere Bereich bleibt unberührt', () => {
    const w0 = mine('tasks'); const dn = w0.deskNotes![''];
    const l = dn.tasks!.list.find((x) => x.id === 'L')!;
    const w = { ...w0, deskNotes: { '': { ...dn, tasks: { ...dn.tasks!, list: dn.tasks!.list.map((x) => (x === l ? { ...l, stage: { kind: 'note' as const, id: 'n1' }, trees: { [KEY]: { dir: 'row' as const, sizes: [0.5, 0.5], children: [{ id: NL.STAGE_LEAF }, l.trees![KEY]] } } } : x)) } } } };
    const f = file(w, 'L', 'tasks'); expect(f.realm).toBe('tasks'); expect(leaves(f.layout.trees![KEY])).toEqual(['0', '1']);
    expect(JSON.stringify(f)).not.toContain('stage');
    const n = load(w, f, 'tasks'); expect(n.deskNotes!['']!.tasks!.list.at(-1)!.id).toBe('neu'); expect(n.deskNotes!['']!.board).toEqual(dn.board);
    expect(run(n, { type: 'notesSwitch', desk: '', id: 'neu', realm: 'tasks' }).pads!.every((p) => p.tasks)).toBe(true);
    expect(read(f)).toEqual({ ok: false, error: 'realm' });
  });
  it('fremde und kaputte Dateien', () => {
    const f = file(mine()); const mit = (x: object) => ({ ...f, layout: { ...f.layout, ...x } });
    expect(read('{')).toEqual({ ok: false, error: 'json' }); expect(read({ format: 'e-sources-slot' })).toEqual({ ok: false, error: 'format' });
    expect(read({ ...f, version: 2 })).toEqual({ ok: false, error: 'newer' }); expect(read(mit({ pads: [{ sheets: [{ kind: 'fremd' }] }] }))).toEqual({ ok: false, error: 'empty' });
    const r = read(mit({ name: 7, pads: [{ sheets: [] }, ...f.layout.pads], trees: { [KEY]: { dir: 'row', children: [{ id: '0' }, { id: '2' }], sizes: [1, 1] }, 'x y': { id: '1' }, 'tv:landscape': { dir: 'row' } } }));
    expect(r.ok && [r.layout.name, r.layout.pads.length, r.layout.trees]).toEqual(['', 2, { [KEY]: { id: '1' } }]);
  });
  it('voll: es ändert sich nichts', () => {
    let w = mine(); while (NL.notesLayoutsOf(w, '').list.length < NL.NOTES_LAYOUT_MAX) w = run(w, { type: 'notesAdd', desk: '', from: 'empty', key: KEY, id: `x${NL.notesLayoutsOf(w, '').list.length}` });
    expect(load(w, file(w)).noteViews).toHaveLength(w.noteViews!.length);
  });
  it('Dateiname und Texte je Bereich', () => {
    expect(NF.layoutFileName('Woche Müller & Söhne', 'notes')).toBe('e-sources-notizen-layout-woche-mueller-soehne.json'); expect(NF.layoutFileName('…', 'tasks')).toBe('e-sources-aufgaben-layout.json');
    expect(TASK_LAYOUT_TEXT.loadHint).toContain('Aufgaben-Layout'); expect(TASK_LAYOUT_TEXT.fileError.realm).toContain('Notes & Docs Desk'); expect(NOTES_LAYOUT_TEXT.fileError.realm).toContain('Task Desk');
  });
});
