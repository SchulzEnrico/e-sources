/**
 * A517 (F-51, F-210, NF-08): „Aus Datei laden …“ im Zahnrad nimmt auch Desk-Layouts, Notizen- und Aufgaben-Layouts und
 * Board-Vorlagen – so, wie es Slot und Pad schon tun. Geladen wird genau wie im Cockpit „Layouts“: Es kommt etwas dazu, der
 * Desk bleibt, wie er ist. „Wechseln“ und „Rückgängig“ stehen in der Meldung.
 */
import * as BT from './boardTemplates';
import * as DF from './deskLayoutFile';
import * as DL from './deskLayouts';
import { fileKind } from './fileKind';
import * as NF from './notesLayoutFile';
import * as NL from './notesLayouts';
import { BOARD_TPL_TEXT, DESK_LAYOUT_TEXT, NOTES_LAYOUT_TEXT, TASK_LAYOUT_TEXT } from './terms';
import type { Workspace } from './types';
import type { Action } from './useWorkspace';
import { newId } from './workspace';

export type LayoutLoad =
  | { error: string }
  | {
      /** Meldung nach dem Laden. */
      text: string;
      load: Action;
      undo: Action;
      /** Meldung nach „Rückgängig“. */
      undone: string;
      /** Wechseln zum geladenen Layout; fehlt bei Board-Vorlagen. */
      apply?: { action: Action; mode: 'desk' | 'notes' | 'tasks'; text: string };
    };

/** Was mit der Datei zu tun ist; null = keine Layout-Datei oder ihr Bereich fehlt hier. */
export function planLayoutLoad(ws: Workspace, win: string, text: string, can: { notes: boolean; tasks: boolean }, missing = 0, makeId: () => string = newId): LayoutLoad | null {
  const kind = fileKind(text);
  if (kind === 'deskLayout') {
    const T = DESK_LAYOUT_TEXT;
    const read = DF.readDeskLayoutFile(text);
    if (!read.ok) return { error: T.fileError[read.error] };
    const r = DF.loadDeskLayout(ws, win, read.file, makeId);
    if (!r) return { error: T.full(DL.LAYOUT_MAX) };
    return {
      text: T.loaded(r.name, missing),
      load: { type: 'replace', ws: r.ws },
      undo: { type: 'layoutUnload', undo: r.undo },
      undone: T.unloaded,
      apply: { action: { type: 'layoutSwitch', win, id: r.undo.id }, mode: 'desk', text: T.switched(r.name) },
    };
  }
  if ((kind === 'noteLayout' && can.notes) || (kind === 'taskLayout' && can.tasks)) {
    const realm: NL.LayoutRealm = kind === 'taskLayout' ? 'tasks' : 'notes';
    const T = realm === 'tasks' ? TASK_LAYOUT_TEXT : NOTES_LAYOUT_TEXT;
    const read = NF.readLayoutFile(text, realm);
    if (!read.ok) return { error: T.fileError[read.error] };
    const d = NL.notesLayoutsOf(NL.realmWs(ws, win, realm), win);
    if (d.list.length >= NL.NOTES_LAYOUT_MAX) return { error: T.full(NL.NOTES_LAYOUT_MAX) };
    const id = makeId();
    const name = NL.freeNotesName(d, read.layout.name || undefined);
    return {
      text: T.loaded(name),
      load: { type: 'notesLoad', desk: win, id, name, layout: read.layout, realm },
      undo: { type: 'notesUnload', desk: win, id, realm },
      undone: T.unloaded,
      apply: { action: { type: 'notesSwitch', desk: win, id, realm }, mode: realm, text: T.switched(name) },
    };
  }
  if (kind === 'board' && can.notes) {
    const T = BOARD_TPL_TEXT;
    const read = BT.readTemplateFile(text);
    if (!read.ok) return { error: T.fileError[read.error] };
    if (BT.ownTemplates(ws).length >= BT.TEMPLATE_MAX) return { error: T.full(BT.TEMPLATE_MAX) };
    const id = makeId();
    const name = BT.freeTemplateName(ws, read.template.name);
    return { text: T.loaded(name), load: { type: 'tplAdd', tpl: { ...read.template, name }, id }, undo: { type: 'tplDelete', id }, undone: T.unloaded };
  }
  return null;
}
