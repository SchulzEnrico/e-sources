import { describe, expect, it } from 'vitest';
import * as T from './tree';
import * as NT from './noteTree';
import * as NL from './notesLayouts';
import * as NLo from './notes';
import * as NLp from './pads';
import * as W from './workspace';
import { parseWorkspace } from './storage';
import type { Workspace } from './types';

/**
 * V191 (F-250, Doc „V190 – Layouts für die Aufgaben-Pads im Task Desk“, L1–L6): Aufgaben-Layouts im Task Desk –
 * eigener Baum und eigene Layouts (`deskNotes[desk].tasks`), nur die Aufgaben-Pads (`Pad.tasks`) wandern mit.
 */
describe('V191 Aufgaben-Layouts (F-250)', () => {
  let n = 0;
  const make = () => `t${++n}`;
  const KEY = 'laptop:landscape';
  /** Ein Notizblock-Pad (Notes & Docs Desk) und zwei Aufgaben-Pads (Task Desk). */
  const base = (): Workspace => {
    let ws = W.defaultWorkspace();
    ws = NLo.createView(ws, 'block', 'Ideen', { id: 'vb', makeId: make }).ws;
    ws = NLo.createView(ws, 'kanban', 'Vertrieb', { id: 'vk', makeId: make }).ws;
    ws = NLo.createView(ws, 'todo', 'Heute', { id: 'vt', makeId: make }).ws;
    ws = NLp.createPad(ws, '', ['vb'], { id: 'pb' }).ws;
    ws = NLp.createPad(ws, '', ['vk'], { id: 'pk' }).ws;
    ws = NLp.createPad(ws, '', ['vt'], { id: 'pt' }).ws;
    ws = NLp.setTasksOnly(ws, ['pk', 'pt'], true);
    const tree: T.Node = { dir: 'row', children: [{ id: 'pk' }, { id: 'pt' }], sizes: [0.6, 0.4] };
    return NL.inRealm(ws, '', 'tasks', (w) => NT.setNoteTree(w, '', tree, KEY));
  };

  it('L1: eigener Baum im Task Desk, der Notes & Docs Desk bleibt unberührt', () => {
    const ws = base();
    expect(ws.deskNotes?.['']?.tasks?.kind).toBe('tasks');
    expect(NL.noteTreeFor(NL.realmWs(ws, '', 'tasks'), '', KEY)).toMatchObject({ sizes: [0.6, 0.4] });
    expect(NL.noteTreeFor(ws, '', KEY)).toBeUndefined();
    expect(NL.notesLayoutsOf(NL.realmWs(ws, '', 'tasks'), '').list.map((l) => l.name)).toEqual(['Aufgaben-Layout 1']);
    expect(NL.notesLayoutsOf(ws, '').list.map((l) => l.name)).toEqual(['Notizen-Layout 1']);
  });

  it('L4: „Wochenplanung“ legt To-do, Eisenhower und Kanban als Aufgaben-Pads an; die alten Aufgaben-Pads gehen in den Vorrat', () => {
    const ws = base();
    const w = NL.inRealm(ws, '', 'tasks', (x) => NL.addNotesLayout(x, '', 'week', { key: KEY, id: 'LW', makeId: make }));
    const pads = NLp.padsOn(w, '');
    // das Notizblock-Pad bleibt liegen, nur die Aufgaben-Pads wechseln
    expect(pads.find((p) => p.id === 'pb')?.tasks).toBeUndefined();
    const tasks = pads.filter((p) => p.tasks);
    expect(tasks.map((p) => NLo.viewById(w, p.active)!.kind)).toEqual(['todo', 'eisenhower', 'kanban']);
    expect(pads.some((p) => p.id === 'pk' || p.id === 'pt')).toBe(false);
    const tw = NL.realmWs(w, '', 'tasks');
    expect(NL.activeNotesLayout(tw, '').name).toBe('Wochenplanung');
    const r = T.rects(NL.noteTreeFor(tw, '', KEY)!);
    expect([...r.values()].map((x) => +x.w.toFixed(2))).toEqual([0.28, 0.32, 0.4]);
    // zurück: Vertrieb und Heute sind wieder da, im Baum wie vorher
    const back = NL.inRealm(w, '', 'tasks', (x) => NL.switchNotesLayout(x, '', 'first'));
    expect(NLp.padsOn(back, '').filter((p) => p.tasks).map((p) => p.id)).toEqual(['pk', 'pt']);
    expect(NL.noteTreeFor(NL.realmWs(back, '', 'tasks'), '', KEY)).toMatchObject({ sizes: [0.6, 0.4] });
    // die Notizen-Layouts haben nichts davon gesehen
    expect(back.deskNotes?.['']?.board).toBeUndefined();
  });

  it('Notizen-Layout wechseln lässt die Aufgaben-Pads liegen', () => {
    const ws = base();
    const e = NL.inRealm(ws, '', 'notes', (x) => NL.addNotesLayout(x, '', 'empty', { key: KEY, id: 'LE' }));
    expect(NLp.padsOn(e, '').map((p) => p.id)).toEqual(['pk', 'pt']);
    const back = NL.inRealm(e, '', 'notes', (x) => NL.switchNotesLayout(x, '', 'first'));
    expect(NLp.padsOn(back, '').map((p) => p.id).sort()).toEqual(['pb', 'pk', 'pt']);
    expect(back.deskNotes?.['']?.tasks?.list).toHaveLength(1);
  });

  it('Namen: „Aufgaben-Layout 2“, Kopie, Löschen mit Rückgängig', () => {
    const ws = base();
    const two = NL.inRealm(ws, '', 'tasks', (x) => NL.addNotesLayout(x, '', 'empty', { key: KEY, id: 'L2' }));
    const tw = NL.realmWs(two, '', 'tasks');
    expect(NL.notesLayoutsOf(tw, '').list.map((l) => l.name)).toEqual(['Aufgaben-Layout 1', 'Aufgaben-Layout 2']);
    const del = NL.deleteNotesLayout(tw, '', 'L2');
    expect(del.deleted?.layout.name).toBe('Aufgaben-Layout 2');
    const gone = NL.inRealm(two, '', 'tasks', (x) => NL.deleteNotesLayout(x, '', 'L2').ws);
    const again = NL.inRealm(gone, '', 'tasks', (x) => NL.restoreNotesLayout(x, del.deleted!));
    expect(NL.notesLayoutsOf(NL.realmWs(again, '', 'tasks'), '').list).toHaveLength(2);
  });

  it('Dateiformat 16: Aufgaben-Layouts kommen beim Laden zurück', () => {
    const ws = NL.inRealm(base(), '', 'tasks', (x) => NL.addNotesLayout(x, '', 'focus', { key: KEY, id: 'LF', makeId: make }));
    const back = parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
    const t = back.deskNotes?.['']?.tasks;
    expect(t?.kind).toBe('tasks');
    expect(t?.list.map((l) => l.name)).toEqual(['Aufgaben-Layout 1', 'Fokus']);
    expect(t?.list[0].saved?.pads.map((p) => p.id)).toEqual(['pk', 'pt']);
    expect(NLp.padsOn(back, '').filter((p) => p.tasks)).toHaveLength(2);
  });
});
