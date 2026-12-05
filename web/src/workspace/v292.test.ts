import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as NT from './noteTasks';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import { refLook } from './noteRefs';
import { reducer } from './useWorkspace';
import { NOTE_TEXT, TASKS_TEXT } from './terms';
import { EN } from './terms.en';

const setup = (): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'kanban', 'Board', { id: 'kb' }).ws;
  const c = No.createNote(ws, { title: 'BAFA anrufen' }, { id: 't1' });
  const r = Sh.moveCard(c.ws, 'kb', 't1', No.viewById(c.ws, 'kb')!.cols![0].id);
  if (!r.ok) throw new Error('setup');
  ws = r.ws;
  ws = No.createNote(ws, { title: 'Recherche', text: '- [ ] [[BAFA anrufen|t1]]\n- [ ] Termin' }, { id: 'n1' }).ws;
  ws = No.createNote(ws, { title: 'Lose Notiz', text: 'Text' }, { id: 'n3' }).ws;
  return ws;
};

/** V292 (allgemeine Regel „Ein Verweis auf eine Aufgabe zeigt ihren Stand“) */
describe('V292 Verweis zeigt den Stand der Aufgabe', () => {
  it('offene Aufgabe: kein Zustand; in Arbeit, in Prüfung, erledigt: Zustand', () => {
    let ws = setup();
    expect(refLook(ws, 't1', '').state).toBeUndefined();
    for (const st of ['doing', 'review', 'done', 'waiting'] as const) {
      ws = reducer(ws, { type: 'noteState', id: 't1', state: st } as any);
      expect(refLook(ws, 't1', '').state).toBe(st);
    }
  });
  it('Verweis auf eine Notiz, die keine Aufgabe ist, zeigt keinen Zustand', () => {
    let ws = setup();
    ws = reducer(ws, { type: 'noteState', id: 'n3', state: 'doing' } as any);
    expect(refLook(ws, 'n3', '').state).toBeUndefined();
  });
  it('gelöschtes Ziel: kein Zustand, nur „gone“', () => {
    const l = refLook(setup(), 'weg', 'Alt');
    expect(l).toEqual({ kind: 'note', title: 'Alt', gone: true });
  });
  it('Texte für die Ansage (de/en) und die Zustandsnamen', () => {
    expect(NOTE_TEXT.refState('BAFA anrufen', NOTE_TEXT.states.doing)).toBe('BAFA anrufen – Aufgabe in Arbeit');
    expect((EN as any).NOTE_TEXT.refState('Call', 'in progress')).toBe('Call – task in progress');
  });
});

/** V292 (allgemeine Regel „Eine Aufgabe zeigt, woher sie kommt“) */
describe('V292 Herkunft einer Aufgabe', () => {
  it('pointOrigins findet die Notiz, deren Punkt auf die Aufgabe verweist', () => {
    const ws = setup();
    expect(NT.pointOrigins(ws, 't1').map((n) => n.id)).toEqual(['n1']);
    expect(NT.pointOrigins(ws, 'n3')).toEqual([]);
  });
  it('ein Verweis im Fließtext (kein Punkt) zählt nicht als Herkunft', () => {
    let ws = setup();
    ws = No.createNote(ws, { title: 'Erwähnung', text: 'Siehe [[BAFA anrufen|t1]]' }, { id: 'n4' }).ws;
    expect(NT.pointOrigins(ws, 't1').map((n) => n.id)).toEqual(['n1']);
  });
  it('abgehakter Punkt bleibt Herkunft; archivierte Notiz nicht', () => {
    let ws = reducer(setup(), { type: 'noteState', id: 't1', state: 'done' } as any);
    expect(NT.pointOrigins(ws, 't1').map((n) => n.id)).toEqual(['n1']);
    ws = reducer(ws, { type: 'noteState', id: 'n1', state: 'archived' } as any);
    expect(NT.pointOrigins(ws, 't1')).toEqual([]);
  });
  it('Zeile in „Alle Aufgaben“ sagt die Herkunft (de/en), ohne Herkunft wie bisher', () => {
    expect(TASKS_TEXT.taskLine('A', 'Board', 'heute', '', 'Recherche')).toBe('A – heute – in „Board“ – aus der Notiz „Recherche“');
    expect(TASKS_TEXT.taskLine('A', 'Board', 'heute')).toBe('A – heute – in „Board“');
    expect(TASKS_TEXT.fromNote('Recherche')).toBe('aus „Recherche“');
    expect((EN as any).TASKS_TEXT.fromNote('Research')).toBe('from “Research”');
  });
});
