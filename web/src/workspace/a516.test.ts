/** A516 (F-210, F-206, F-51): „Rückgängig“ nach dem Laden von Layouts und Board-Vorlagen, Desk-Layout als Datei */
import { describe, expect, it } from 'vitest';
import * as BT from './boardTemplates';
import * as DF from './deskLayoutFile';
import * as DL from './deskLayouts';
import { fileKind, wrongFile } from './fileKind';
import * as NF from './notesLayoutFile';
import * as NL from './notesLayouts';
import { BOARD_TPL_TEXT, NOTES_LAYOUT_TEXT, TASK_LAYOUT_TEXT } from './terms';
import type { ScreenSetup } from './screen';
import { leaves } from './tree';
import type { Note, NoteView, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { portalStore } from './a503.help';
import { addArea, defaultWorkspace, viewOf } from './workspace';

const KEY = 'laptop:landscape';
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const base = (realm: NL.LayoutRealm = 'notes') => run({ ...portalStore.base(), notes: [], noteViews: [], pads: [], deskNotes: {} }, { type: 'notesAdd', desk: '', from: 'focus', key: KEY, name: 'Mein Fokus', id: 'L', realm });
const load = (w: Workspace, realm: NL.LayoutRealm = 'notes') => run(w, { type: 'notesLoad', desk: '', id: 'neu', name: 'Aus Datei', layout: NF.layoutToFile(NL.realmWs(w, '', realm), '', 'L', realm)!.layout, realm });
const names = (w: Workspace, realm: NL.LayoutRealm = 'notes') => NL.notesLayoutsOf(NL.realmWs(w, '', realm), '').list.map((l) => l.id);
const fresh = (w: Workspace, n: Workspace) => n.noteViews!.filter((v) => !w.noteViews!.some((x) => x.id === v.id)).map((v) => v.id);
const off = (realm: NL.LayoutRealm = 'notes'): Action => ({ type: 'notesUnload', desk: '', id: 'neu', realm });

describe('A516 „Rückgängig“ nach dem Laden', () => {
  it.each(['notes', 'tasks'] as const)('Layout (%s): Layout und leere Sheets sind weg, alles andere bleibt', (realm) => {
    const w = base(realm); const n = load(w, realm); expect(fresh(w, n)).toHaveLength(2);
    const back = run(n, off(realm));
    expect(names(back, realm)).toEqual(names(w, realm)); expect(back.noteViews).toEqual(w.noteViews); expect(back.pads).toEqual(w.pads);
  });
  it('Späteres bleibt: neue Notiz, neues Sheet, neuer Name eines anderen Layouts', () => {
    const w = base(); const n = run(load(w), { type: 'notesRename', desk: '', id: 'L', name: 'Neu benannt' });
    const later = { ...n, notes: [{ id: 'x', title: 'Danach', text: '', state: 'open', trail: [], created: 1, changed: 1 } as Note], noteViews: [...n.noteViews!, { id: 'S', kind: 'todo', name: 'Danach', ids: [] } as NoteView] };
    const back = run(later, off());
    expect(back.notes!.map((x) => x.id)).toEqual(['x']); expect(back.noteViews!.map((v) => v.id)).toEqual([...w.noteViews!.map((v) => v.id), 'S']);
    expect(NL.notesLayoutsOf(back, '').list.at(-1)!.name).toBe('Neu benannt');
  });
  it('ein Sheet mit Inhalt oder an anderer Stelle bleibt in der Library', () => {
    const w = base(); const n = load(w); const [kanban, todo] = fresh(w, n);
    const full = { ...n, notes: [{ id: 'x', title: 'x', text: '', state: 'open', trail: [], created: 1, changed: 1 } as Note], noteViews: n.noteViews!.map((v) => (v.id === kanban ? { ...v, cols: v.cols!.map((c, i) => (i ? c : { ...c, ids: ['x'] })) } : v)) };
    expect(fresh(w, run(full, off()))).toEqual([kanban]);
    const tab = { ...n, panels: n.panels.map((p, i) => (i ? p : { ...p, tabs: [{ id: 'tt', view: todo }], activeTab: 'tt' })) };
    expect(fresh(w, run(tab, off()))).toEqual([todo]);
  });
  it('schon gewechselt: der Desk geht zum Layout daneben zurück', () => {
    const w = base(); const back = run(load(w), { type: 'notesSwitch', desk: '', id: 'neu' }, off());
    expect(NL.notesLayoutsOf(back, '').active).toBe('L'); expect(back.pads!.map((p) => p.sheets)).toEqual(w.pads!.map((p) => p.sheets)); expect(fresh(w, back)).toEqual([]);
  });
  it('unbekanntes Layout: es ändert sich nichts', () => {
    const w = base(); expect(run(w, off()).noteViews).toEqual(w.noteViews); expect(names(run(w, off()))).toEqual(names(w));
  });
  it('Board-Vorlage: laden und zurücknehmen lässt die eigenen Vorlagen, wie sie waren', () => {
    const tpl = { name: 'Eigene', cols: [{ name: 'Neu', state: 'open' as const }] };
    const w = run(base(), { type: 'tplAdd', tpl, id: 'E' }); const n = run(w, { type: 'tplAdd', tpl: { ...tpl, name: 'Aus Datei' }, id: 'D' });
    expect(BT.ownTemplates(n).map((t) => t.id)).toEqual(['E', 'D']); expect(BT.ownTemplates(run(n, { type: 'tplDelete', id: 'D' }))).toEqual(BT.ownTemplates(w));
  });
  it('Texte je Bereich', () => {
    expect([NOTES_LAYOUT_TEXT.unloaded, TASK_LAYOUT_TEXT.unloaded, BOARD_TPL_TEXT.unloaded]).toEqual(['Das geladene Notizen-Layout ist wieder weg.', 'Das geladene Aufgaben-Layout ist wieder weg.', 'Die geladene Vorlage ist wieder weg.']);
  });
});

const SET: ScreenSetup = { cls: 'superwide', orientation: 'landscape', lines: 2 };
/** Desk mit zwei Slots, Slot-Name, Verknüpfung, Notiz im Tab und allem, was nie in die Datei darf */
function desk(): Workspace {
  let w = defaultWorkspace(); w = addArea(w, SET, 'right');
  const [a, b, ...rest] = w.panels;
  return {
    ...w, categories: [{ id: 'kat', name: 'Kunden' }], areaNames: [{ id: 'SLOTNAME', name: 'Links', tint: { frame: '#112233' } }],
    panels: [
      { ...a, name: 'Liste', category: 'kat', areaName: 'SLOTNAME', set: 'BENANNT', sphere: 'SPACE', linkTo: b.id, tabs: [{ id: 't1', url: 'https://eins.example/' }, { id: 't2', note: 'notiz' }], activeTab: 't2' },
      { ...b, name: 'Inhalt', linkTo: 'FREMD', tabs: [{ id: 't3', view: 'blatt' }], activeTab: 't3' }, ...rest,
    ],
    notes: [{ id: 'notiz', title: 'Angebot', text: '', state: 'open', assignee: 'PERSON', watch: ['BEOBACHTER'], trail: [{ at: 1, what: 'comment', id: 'k', text: 'KOMMENTAR' }], created: 1, changed: 1 } as unknown as Note],
    noteViews: [{ id: 'blatt', kind: 'todo', name: 'Einkauf', ids: ['notiz'] } as NoteView],
  };
}
const toFile = (w: Workspace, id = DL.layoutsOf(w, '').active) => DF.deskLayoutToFile(w, '', id, new Date(0))!;
const read = (f: unknown) => DF.readDeskLayoutFile(typeof f === 'string' ? f : JSON.stringify(f));
const take = (w: Workspace, f: unknown, win = '') => {
  const r = read(f);
  if (!r.ok) throw new Error(r.error);
  return DF.loadDeskLayout(w, win, r.file)!;
};

describe('A516 Desk-Layout als Datei', () => {
  it('hält Portale, Tabs, Slot-Namen und Anordnung, aber keine Personen, Kommentare und Kennungen von hier', () => {
    const w = desk(); const f = toFile(w); const text = JSON.stringify(f);
    expect(f.content.panels.slice(0, 2).map((p) => [p.id, p.name, p.linkTo, p.areaName])).toEqual([['p1', 'Liste', 'p2', 'n1'], ['p2', 'Inhalt', undefined, undefined]]);
    expect([f.content.panels[0].tabs[1].note, f.content.panels[1].tabs[0].view, f.categories[0].name, f.content.areaNames[0].name]).toEqual(['n1', 's1', 'Kunden', 'Links']);
    for (const no of ['SLOTNAME', 'BENANNT', 'SPACE', 'FREMD', 'PERSON', 'BEOBACHTER', 'KOMMENTAR', ...w.panels.map((p) => `"${p.id}"`)]) expect(text, no).not.toContain(no);
  });
  it('lädt als weiteres Layout, der Desk bleibt; nach dem Wechsel liegt alles wie gespeichert', () => {
    const w = desk(); const r = take(w, toFile(w)); expect(r.ws.panels).toEqual(w.panels); expect(DL.layoutsOf(r.ws, '').active).toBe(DL.layoutsOf(w, '').active);
    const n = reducer(r.ws, { type: 'layoutSwitch', win: '', id: r.undo.id }); const was = viewOf(w, SET); const now = viewOf(n, SET);
    expect(now.slots.map((s) => [s.panels.map((p) => p.name), s.rect])).toEqual(was.slots.map((s) => [s.panels.map((p) => p.name), s.rect]));
    const [a, b] = n.panels; expect(a.id).not.toBe(w.panels[0].id); expect(a.activeTab).toBe(a.tabs[1].id);
    expect(n.notes!.find((x) => x.id === a.tabs[1].note)!.title).toBe('Angebot'); expect(n.noteViews!.find((v) => v.id === b.tabs[0].view)!.ids).toEqual([a.tabs[1].note]);
    expect(n.areaNames.find((x) => x.id === a.areaName)).toMatchObject({ name: 'Links', tint: { frame: '#112233' } });
    for (const arr of Object.values(n.layouts)) expect(leaves(arr.tree).flatMap((k) => arr.areas[k].panels).every((id) => n.panels.some((p) => p.id === id))).toBe(true);
  });
  it('Name: frei bleibt er, sonst mit Zusatz; auf einen anderen Desk geht es auch', () => {
    const w = desk(); const f = toFile(w); expect(take(w, f).name).toBe('Layout 1 (Kopie)'); expect(take(w, { ...f, name: 'Woche' }).name).toBe('Woche'); expect(take(w, { ...f, name: '' }).name).toBe('Layout 2');
    const two = { ...w, windows: [{ id: 'W', name: 'Zwei' }], panels: [...w.panels, { ...w.panels[0], id: 'x', win: 'W', areaName: undefined, linkTo: undefined }] } as Workspace;
    const r = take(two, f, 'W'); expect(DL.layoutsOf(r.ws, 'W').list).toHaveLength(2); expect(reducer(r.ws, { type: 'layoutSwitch', win: 'W', id: r.undo.id }).panels.filter((p) => p.win === 'W')).toHaveLength(w.panels.length);
  });
  it('„Rückgängig“ nimmt Layout, Notizen und Sheets weg, auch nach dem Wechsel; Späteres bleibt', () => {
    const w = desk(); const r = take(w, toFile(w)); expect(r.ws.notes).toHaveLength(2);
    const later = { ...r.ws, notes: [...r.ws.notes!, { ...w.notes![0], id: 'danach' }] }; const back = reducer(later, { type: 'layoutUnload', undo: r.undo });
    expect(DL.layoutsOf(back, '').list).toHaveLength(1); expect(back.notes!.map((x) => x.id)).toEqual(['notiz', 'danach']); expect(back.noteViews!.map((v) => v.id)).toContain('blatt'); expect(back.noteViews!.filter((v) => v.name.startsWith('Einkauf'))).toHaveLength(1);
    const on = reducer(reducer(r.ws, { type: 'layoutSwitch', win: '', id: r.undo.id }), { type: 'layoutUnload', undo: r.undo }); expect(on.panels.map((p) => p.name)).toEqual(w.panels.map((p) => p.name));
  });
  it('fremde, kaputte und zu volle Fälle', () => {
    const w = desk(); const f = toFile(w);
    expect([read('{'), read('null'), read({ format: 'e-sources-slot' }), read({ ...f, version: 2 }), read({ ...f, content: { panels: [] } }), read({ ...f, content: 7 })].map((r) => !r.ok && r.error)).toEqual(['json', 'format', 'format', 'newer', 'empty', 'empty']);
    const r = read({ ...f, content: { ...f.content, layouts: { 'W/x': Object.values(f.content.layouts)[0], quatsch: 3 }, panels: [f.content.panels[0], f.content.panels[0]] } });
    expect(r.ok && [r.file.content.panels.length, Object.keys(DF.loadDeskLayout(w, '', r.file)!.ws.deskLayouts![''].list[1].saved!.layouts)]).toEqual([1, []]);
    let full = w; for (let i = 0; i < DL.LAYOUT_MAX; i++) full = reducer(full, { type: 'layoutCopy', win: '', id: DL.layoutsOf(full, '').active });
    expect(DF.loadDeskLayout(full, '', f)).toBeNull();
    expect(fileKind(JSON.stringify(f))).toBe('deskLayout'); expect(wrongFile(JSON.stringify(f), 'slot')).toContain('Desk-Layouts'); expect(DF.deskLayoutFileName('Woche Müller')).toBe('e-sources-desk-layout-woche-mueller.json');
  });
});
