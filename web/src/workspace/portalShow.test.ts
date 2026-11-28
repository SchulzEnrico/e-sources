import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Pd from './pads';
import * as Sp from './sampleProject';
import { parsePanel } from './storage';
import { reducer } from './useWorkspace';
import type { Workspace } from './types';

/** V160 (Entscheidung V159 „Portale“, Option B, P1–P8): leerer Tab zeigt statt anzulegen. */
const setup = () => {
  let ws: Workspace = Sp.addSampleProject(W.defaultWorkspace(), 5);
  const made = No.createView(ws, 'kanban', 'Board A');
  ws = Pd.createPad(made.ws, '', [made.id], { id: 'pad1' }).ws;
  const p = ws.panels[0];
  return { ws, pid: p.id, tid: p.tabs[0].id, sheet: made.id };
};

describe('V160 Portale: zeigen statt anlegen', () => {
  it('Sheet aus einem Pad zeigen – nichts wird angelegt, Tab trägt den Namen', () => {
    const { ws: w0, pid, tid, sheet } = setup();
    const ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, view: sheet });
    expect(ws.panels[0].tabs[0]).toEqual({ id: tid, view: sheet });
    expect(ws.noteViews).toHaveLength(w0.noteViews!.length);
    expect(ws.notes).toHaveLength(w0.notes!.length);
    expect(W.tabLabel(ws.panels[0].tabs[0], ws)).toBe('Board A');
  });
  it('Leeren löscht ein leeres Sheet aus einem Pad nie (P8)', () => {
    const { ws: w0, pid, tid, sheet } = setup();
    let ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, view: sheet });
    ws = reducer(ws, { type: 'tabLeave', id: pid, tab: tid });
    expect(ws.panels[0].tabs[0]).toEqual({ id: tid });
    expect(No.viewById(ws, sheet)).toBeDefined();
  });
  it('Projekt mit Ansicht zeigen, Ansicht wechseln, leeren', () => {
    const { ws: w0, pid, tid } = setup();
    let ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, project: Sp.SAMPLE_PROJECT, projectView: 'gantt' });
    expect(ws.panels[0].tabs[0]).toEqual({ id: tid, project: Sp.SAMPLE_PROJECT, projectView: 'gantt' });
    expect(W.tabLabel(ws.panels[0].tabs[0], ws)).toBe(ws.projects!.find((x) => x.id === Sp.SAMPLE_PROJECT)!.name);
    ws = reducer(ws, { type: 'tabProjectView', id: pid, tab: tid, view: 'forms' });
    expect(ws.panels[0].tabs[0].projectView).toBe('forms');
    const same = reducer(ws, { type: 'tabProjectView', id: pid, tab: tid, view: 'forms' });
    expect(same).toBe(ws);
    ws = reducer(ws, { type: 'tabLeave', id: pid, tab: tid });
    expect(ws.panels[0].tabs[0]).toEqual({ id: tid });
    expect(ws.projects).toHaveLength(w0.projects!.length);
  });
  it('vom Sheet direkt zum Projekt wechseln ersetzt den Verweis', () => {
    const { ws: w0, pid, tid, sheet } = setup();
    let ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, view: sheet });
    ws = reducer(ws, { type: 'tabShow', id: pid, tab: tid, project: Sp.SAMPLE_PROJECT });
    expect(ws.panels[0].tabs[0]).toEqual({ id: tid, project: Sp.SAMPLE_PROJECT });
  });
  it('unbekanntes Ziel, Tab mit Seite oder ohne Angabe: unverändert', () => {
    const { ws: w0, pid, tid } = setup();
    expect(reducer(w0, { type: 'tabShow', id: pid, tab: tid, view: 'gibts-nicht' })).toBe(w0);
    expect(reducer(w0, { type: 'tabShow', id: pid, tab: tid, project: 'gibts-nicht' })).toBe(w0);
    expect(reducer(w0, { type: 'tabShow', id: pid, tab: tid })).toBe(w0);
    const page = { ...w0, panels: w0.panels.map((p, i) => (i ? p : { ...p, tabs: [{ id: tid, url: 'https://example.org' }] })) };
    expect(reducer(page, { type: 'tabShow', id: pid, tab: tid, project: Sp.SAMPLE_PROJECT })).toBe(page);
  });
  it('Projekt-Tab wird gespeichert und wieder gelesen; anlegen im belegten Tab geht nicht', () => {
    const { ws: w0, pid, tid } = setup();
    const ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, project: Sp.SAMPLE_PROJECT, projectView: 'psp' });
    const back = parsePanel(JSON.parse(JSON.stringify(ws.panels[0])))!;
    expect(back.tabs[0]).toEqual({ id: tid, project: Sp.SAMPLE_PROJECT, projectView: 'psp' });
    expect(reducer(ws, { type: 'tabNote', id: pid, tab: tid, kind: 'note' })).toBe(ws);
  });
});

describe('V161: Name im leeren Tab', () => {
  it('zeigt „Portal“ ohne laufende Zahl, eigene Namen bleiben', () => {
    expect(W.pickName('Portal 102')).toBe('Portal');
    expect(W.pickName('Portal 3')).toBe('Portal');
    expect(W.pickName('Portal Kunde 7')).toBe('Portal Kunde 7');
    expect(W.pickName('Recherche')).toBe('Recherche');
  });
});
