/** A517 (F-51, F-210): „Aus Datei laden …“ im Zahnrad nimmt auch Layouts und Board-Vorlagen */
import { describe, expect, it } from 'vitest';
import * as BT from './boardTemplates';
import * as DF from './deskLayoutFile';
import * as DL from './deskLayouts';
import { type LayoutLoad, planLayoutLoad } from './loadLayoutFile';
import * as NF from './notesLayoutFile';
import * as NL from './notesLayouts';
import { BOARD_TPL_TEXT, DESK_LAYOUT_TEXT, NOTES_LAYOUT_TEXT, TASK_LAYOUT_TEXT } from './terms';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { portalStore } from './a503.help';

const KEY = 'laptop:landscape';
const ALL = { notes: true, tasks: true };
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const base = (): Workspace => ({ ...portalStore.base(), notes: [], noteViews: [], pads: [], deskNotes: {} });
const plan = (w: Workspace, file: unknown, can = ALL, win = '') => planLayoutLoad(w, win, JSON.stringify(file), can);
const good = (p: LayoutLoad | null) => {
  if (!p || 'error' in p) throw new Error(p ? p.error : 'kein Plan');
  return p;
};
const deskFile = (w: Workspace) => DF.deskLayoutToFile(w, '', DL.layoutsOf(w, '').active)!;
const notesFile = (realm: NL.LayoutRealm) => {
  const w = run(base(), { type: 'notesAdd', desk: '', from: 'focus', key: KEY, name: 'Mein Fokus', id: 'L', realm });
  return NF.layoutToFile(NL.realmWs(w, '', realm), '', 'L', realm)!;
};
const boards = (w: Workspace, realm: NL.LayoutRealm) => NL.notesLayoutsOf(NL.realmWs(w, '', realm), '');

describe('A517 „Aus Datei laden …“ mit Layouts', () => {
  it('Desk-Layout: kommt dazu, der Desk bleibt; Wechseln zeigt es, Rückgängig nimmt es weg', () => {
    const w = base(); const p = good(plan(w, deskFile(w))); const n = run(w, p.load);
    const d = DL.layoutsOf(n, '');
    expect(n.panels).toEqual(w.panels); expect(d.list).toHaveLength(2); expect(d.active).toBe(d.list[0].id);
    expect(p.text).toBe(DESK_LAYOUT_TEXT.loaded(d.list[1].name)); expect(p.apply!.mode).toBe('desk');
    const s = run(n, p.apply!.action);
    expect(DL.layoutsOf(s, '').active).toBe(d.list[1].id); expect(s.panels.map((x) => x.name)).toEqual(w.panels.map((x) => x.name)); expect(s.panels[0].id).not.toBe(w.panels[0].id);
    const back = run(n, p.undo);
    expect(DL.layoutsOf(back, '').list).toHaveLength(1); expect(back.panels).toEqual(w.panels); expect(p.undone).toBe(DESK_LAYOUT_TEXT.unloaded);
  });
  it('Desk-Layout auf einem weiteren Desk: nur dort kommt es dazu', () => {
    const b = base(); const w = { ...b, windows: [{ id: 'w2', name: 'Zwei' }], panels: [...b.panels, { id: 'z', name: 'Z', tabs: [{ id: 'z0' }], activeTab: 'z0', win: 'w2' }] } as Workspace; const n = run(w, good(plan(w, deskFile(w), ALL, 'w2')).load);
    expect(DL.layoutsOf(n, 'w2').list).toHaveLength(2); expect(DL.layoutsOf(n, '').list).toHaveLength(1);
  });
  it('voll: sagt es, statt zu laden', () => {
    let w = base(); const f = deskFile(w);
    for (let i = 1; i < DL.LAYOUT_MAX; i++) w = run(w, good(plan(w, f)).load);
    expect(plan(w, f)).toEqual({ error: DESK_LAYOUT_TEXT.full(DL.LAYOUT_MAX) });
    let v = base(); const nf = notesFile('notes');
    while (boards(v, 'notes').list.length < NL.NOTES_LAYOUT_MAX) v = run(v, good(plan(v, nf)).load);
    expect(plan(v, nf)).toEqual({ error: NOTES_LAYOUT_TEXT.full(NL.NOTES_LAYOUT_MAX) });
  });
  it.each(['notes', 'tasks'] as const)('%s: nur im eigenen Bereich, mit Wechseln und Rückgängig', (realm) => {
    const w = base(); const p = good(plan(w, notesFile(realm))); const n = run(w, p.load); const other = realm === 'tasks' ? 'notes' : 'tasks';
    const T = realm === 'tasks' ? TASK_LAYOUT_TEXT : NOTES_LAYOUT_TEXT;
    expect(boards(n, realm).list).toHaveLength(boards(w, realm).list.length + 1); expect(boards(n, other).list).toHaveLength(boards(w, other).list.length);
    expect(boards(n, realm).active).toBe(boards(w, realm).active); expect(p.text).toBe(T.loaded('Mein Fokus')); expect(p.apply!.mode).toBe(realm);
    expect(boards(run(n, p.apply!.action), realm).list.at(-1)!.id).toBe(boards(run(n, p.apply!.action), realm).active);
    const back = run(n, p.undo); expect(back.noteViews).toEqual(w.noteViews); expect(boards(back, realm).list).toHaveLength(boards(w, realm).list.length);
  });
  it('gleicher Name bekommt einen Zusatz, wie im Cockpit', () => {
    let w = base(); const f = notesFile('notes');
    w = run(w, good(plan(w, f)).load); expect(good(plan(w, f)).text).toBe(NOTES_LAYOUT_TEXT.loaded('Mein Fokus (Kopie)'));
  });
  it('Board-Vorlage: dazu und wieder weg, ohne „Wechseln“', () => {
    const w = base(); const p = good(plan(w, BT.templateToFile(BT.BUILTIN_TEMPLATES[0]))); const n = run(w, p.load);
    expect(BT.ownTemplates(n)).toHaveLength(1); expect(p.text).toBe(BOARD_TPL_TEXT.loaded(BT.ownTemplates(n)[0].name)); expect(p.apply).toBeUndefined();
    expect(BT.ownTemplates(run(n, p.undo))).toHaveLength(0);
  });
  it('fehlt der Bereich hier oder ist es etwas anderes: null, beschädigt: Erklärung', () => {
    const w = base();
    expect(plan(w, notesFile('tasks'), { notes: true, tasks: false })).toBeNull(); expect(plan(w, notesFile('notes'), { notes: false, tasks: true })).toBeNull();
    expect(plan(w, { format: 'e-sources-slot' })).toBeNull(); expect(planLayoutLoad(w, '', 'x', ALL)).toBeNull();
    expect(plan(w, { ...deskFile(w), version: 99 })).toEqual({ error: DESK_LAYOUT_TEXT.fileError.newer });
    expect(plan(w, { ...notesFile('notes'), layout: { name: 'x', pads: [] } })).toEqual({ error: NOTES_LAYOUT_TEXT.fileError.empty });
  });
});
