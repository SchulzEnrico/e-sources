import { describe, expect, it } from 'vitest';
import * as T from './tree';
import * as NT from './noteTree';
import * as NL from './notesLayouts';
import * as NLo from './notes';
import * as NLp from './pads';
import * as TS from './taskStage';
import * as W from './workspace';
import { parseWorkspace } from './storage';
import type { Workspace } from './types';

/**
 * V192 (F-250, Doc „V190 – Layouts für die Aufgaben-Pads im Task Desk“, L6): Main Stage im Task Desk – Blatt
 * `@stage` im Aufgaben-Baum, Inhalt (Dokument, Notiz, Portal) im aktiven Aufgaben-Layout.
 */
describe('V192 Main Stage im Task Desk (F-250 L6)', () => {
  let n = 0;
  const make = () => `s${++n}`;
  const KEY = 'laptop:landscape';
  const base = (): Workspace => {
    let ws = W.defaultWorkspace();
    ws = NLo.createView(ws, 'kanban', 'Vertrieb', { id: 'vk', makeId: make }).ws;
    ws = NLo.createView(ws, 'todo', 'Heute', { id: 'vt', makeId: make }).ws;
    ws = NLp.createPad(ws, '', ['vk'], { id: 'pk' }).ws;
    ws = NLp.createPad(ws, '', ['vt'], { id: 'pt' }).ws;
    ws = NLp.setTasksOnly(ws, ['pk', 'pt'], true);
    ws = { ...ws, docs: [{ id: 'd1', name: 'Angebot.docx', kind: 'word', at: '2026-11-29T10:00:00Z' }] };
    const tree: T.Node = { dir: 'row', children: [{ id: 'pk' }, { id: 'pt' }], sizes: [0.5, 0.5] };
    return NL.inRealm(ws, '', 'tasks', (w) => NT.setNoteTree(w, '', tree, KEY));
  };
  const treeOf = (ws: Workspace) => NL.noteTreeFor(NL.realmWs(ws, '', 'tasks'), '', KEY) ?? null;

  it('Stage setzen: Inhalt im aktiven Aufgaben-Layout, Notizen-Layouts unberührt', () => {
    const r = TS.setTaskStage(base(), '', { kind: 'doc', id: 'd1' });
    expect(r.undo).toBeNull();
    expect(TS.taskStageOf(r.ws, '')).toEqual({ kind: 'doc', id: 'd1' });
    expect(NL.activeNotesLayout(r.ws, '').stage).toBeUndefined();
    expect(TS.stageAlive(r.ws, '', TS.taskStageOf(r.ws, ''))).toBe(true);
    expect(TS.stageName(r.ws, { kind: 'doc', id: 'd1' })).toBe('Angebot.docx');
    // Pads bleiben im Task Desk
    expect(NLp.padsOn(r.ws, '').filter((p) => p.tasks).map((p) => p.id).sort()).toEqual(['pk', 'pt']);
  });

  it('Blatt @stage links mit 60 %, die Kacheln ordnen sich daneben; Lösen nimmt es heraus', () => {
    const t = TS.withStageLeaf(treeOf(base()), true)!;
    const r = T.rects(t);
    expect(r.get(TS.STAGE_LEAF)).toMatchObject({ x: 0, w: 0.6 });
    expect(Math.abs(r.get('pk')!.x - 0.6) < 1e-9).toBe(true);
    expect(TS.withStageLeaf(t, true)).toBe(t);
    expect(T.leaves(TS.withStageLeaf(t, false))).toEqual(['pk', 'pt']);
    expect(TS.withStageLeaf(null, true)).toEqual({ id: TS.STAGE_LEAF });
    // Abgleich behält die Stage, solange sie in den Ids steht
    const sync = NT.syncNoteTree(t, [TS.STAGE_LEAF, 'pk', 'pt'], { min: { w: 0.1, h: 0.1 }, aspect: 1.6 });
    expect(sync.added).toBe(false);
    expect(T.hasLeaf(sync.tree, TS.STAGE_LEAF)).toBe(true);
    // neue Kachel teilt nie die Stage: allein → 60/40, sonst die größte andere Kachel
    const one = NT.syncNoteTree({ id: TS.STAGE_LEAF }, [TS.STAGE_LEAF, 'pn'], { min: { w: 0.1, h: 0.1 }, aspect: 1.6, keep: TS.STAGE_LEAF }).tree!;
    expect(T.rects(one).get(TS.STAGE_LEAF)!.w).toBe(0.6);
    const two = NT.syncNoteTree(t, [TS.STAGE_LEAF, 'pk', 'pt', 'pn'], { near: TS.STAGE_LEAF, min: { w: 0.01, h: 0.01 }, aspect: 1.6, keep: TS.STAGE_LEAF }).tree!;
    expect(T.rects(two).get(TS.STAGE_LEAF)!.w).toBe(0.6);
  });

  it('Das Layout merkt sich die Stage: anderes Layout ohne Stage, zurück wieder mit', () => {
    let ws = TS.setTaskStage(base(), '', { kind: 'doc', id: 'd1' }).ws;
    ws = NL.inRealm(ws, '', 'tasks', (x) => NL.addNotesLayout(x, '', 'empty', { key: KEY, id: 'L2', makeId: make }));
    expect(TS.taskStageOf(ws, '')).toBeUndefined();
    ws = NL.inRealm(ws, '', 'tasks', (x) => NL.switchNotesLayout(x, '', NL.notesLayoutsOf(NL.realmWs(x, '', 'tasks'), '').list[0].id));
    expect(TS.taskStageOf(ws, '')).toEqual({ kind: 'doc', id: 'd1' });
  });

  it('Kopie eines Layouts behält Stage und Blatt; Vorschau zeigt die Kachel „Main Stage“', () => {
    let ws = base();
    const t = TS.withStageLeaf(treeOf(ws), true);
    ws = TS.setTaskStage(ws, '', { kind: 'doc', id: 'd1' }).ws;
    ws = NL.inRealm(ws, '', 'tasks', (x) => NT.setNoteTree(x, '', t, KEY));
    const act = NL.notesLayoutsOf(NL.realmWs(ws, '', 'tasks'), '').active;
    ws = NL.inRealm(ws, '', 'tasks', (x) => NL.copyNotesLayout(x, '', act, { makeId: make }));
    const list = NL.notesLayoutsOf(NL.realmWs(ws, '', 'tasks'), '').list;
    expect(list).toHaveLength(2);
    expect(list[1].stage).toEqual({ kind: 'doc', id: 'd1' });
    expect(T.hasLeaf(Object.values(list[1].trees ?? {})[0] ?? null, TS.STAGE_LEAF)).toBe(true);
    const tiles = NL.notesLayoutView(NL.realmWs(ws, '', 'tasks'), '', act, KEY);
    expect(tiles.find((x) => x.stage)?.name).toBe('Main Stage');
  });

  it('Rückgängig, Ersetzen und entfernter Inhalt', () => {
    const a = TS.setTaskStage(base(), '', { kind: 'doc', id: 'd1' });
    const b = TS.setTaskStage(a.ws, '', { kind: 'portal', id: a.ws.panels[0].id });
    expect(b.undo).toEqual({ kind: 'doc', id: 'd1' });
    expect(TS.stageAlive(b.ws, '', TS.taskStageOf(b.ws, ''))).toBe(true);
    expect(TS.taskStageOf(TS.setTaskStage(b.ws, '', b.undo).ws, '')).toEqual({ kind: 'doc', id: 'd1' });
    expect(TS.taskStageOf(TS.setTaskStage(b.ws, '', null).ws, '')).toBeUndefined();
    const noDoc = { ...a.ws, docs: [] };
    expect(TS.stageAlive(noDoc, '', TS.taskStageOf(noDoc, ''))).toBe(false);
    expect(TS.stageAlive(a.ws, '', { kind: 'note', id: 'fehlt' })).toBe(false);
  });

  it('Auswahl: Dokumente, Notizen, Portale dieses Desks; Suche filtert', () => {
    const ws = base();
    const all = TS.stageChoices(ws, '');
    expect(all.filter((c) => c.kind === 'doc').map((c) => c.name)).toEqual(['Angebot.docx']);
    expect(all.some((c) => c.kind === 'portal')).toBe(true);
    expect(TS.stageChoices(ws, '', 'angeb').map((c) => c.id)).toEqual(['d1']);
  });

  it('Speichern und Laden behalten die Stage', () => {
    const ws = TS.setTaskStage(base(), '', { kind: 'doc', id: 'd1' }).ws;
    const back = parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
    expect(TS.taskStageOf(back, '')).toEqual({ kind: 'doc', id: 'd1' });
  });
});
