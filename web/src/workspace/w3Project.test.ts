import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Sp from './sampleProject';
import * as No from './notes';
import * as RS from './ruleSet';
import * as RR from './ruleRun';
import * as Ps from './psp';
import * as Ri from './risks';
import * as Fk from './formKit';
import { notesOfPhase } from './gpm';
import { progressOf, projectStatus } from './gpmCalc';
import type { Workspace } from './types';

/** V185 (Doc „V185 – W3 und laufende Projekte“, Option C nach ICB4): Projektvorgänge bleiben Dokumentation. */
const pid = Sp.SAMPLE_PROJECT;
const NOW = Date.parse('2021-03-15T10:00:00Z');
const running = (): Workspace => Sp.addSampleProject(W.defaultWorkspace(), NOW, { open: true });
const tasks = (ws: Workspace) => No.notesOf(ws).filter((n) => n.project === pid && !n.type);
const leaf = (ws: Workspace) => tasks(ws).find((n) => !n.milestone && !tasks(ws).some((x) => x.parent === n.id) && n.phase)!;
const flat = (ws: Workspace) => Ps.pspRows(Ps.pspTree(ws, pid));

describe('V185: W3 lässt Projektvorgänge aus', () => {
  it('Regel-Baukasten (wie in der App): erledigter Projektvorgang bleibt erledigt, freie Notiz wird archiviert', () => {
    let ws = RS.setWhen(running(), 'archiveOld', true);
    const t = leaf(ws);
    ws = No.setState(ws, t.id, 'done', { now: NOW - 40 * 864e5 });
    ws = No.createNote(ws, { title: 'Frei' }, { id: 'frei', now: NOW - 50 * 864e5 }).ws;
    ws = No.setState(ws, 'frei', 'done', { now: NOW - 40 * 864e5 });
    const r = RR.runCheck(ws, NOW);
    expect(No.noteById(r.ws, t.id)!.state).toBe('done');
    expect(No.noteById(r.ws, 'frei')!.state).toBe('archived');
  });
  it('sweep verhält sich gleich', () => {
    let ws = RS.setWhen(running(), 'archiveOld', true);
    const t = leaf(ws);
    ws = No.setState(ws, t.id, 'done', { now: NOW - 40 * 864e5 });
    const s = RS.sweep(ws, NOW);
    expect(No.noteById(s.ws, t.id)!.state).toBe('done');
  });
});

describe('V185: von Hand Archiviertes zählt im Projekt weiter', () => {
  const base = running();
  const t = leaf(base);
  const ws = No.setState(base, t.id, 'archived', { now: NOW });
  it('bleibt im PSP, beschriftet als archiviert und erledigt', () => {
    const row = flat(ws).find((r) => r.id === t.id)!;
    expect(row).toBeDefined();
    expect(row.archived).toBe(true);
    expect(row.done).toBe(true);
    expect(flat(ws).length).toBe(flat(base).length);
  });
  it('bleibt in seiner Phase und zählt als fertig im Fortschritt', () => {
    expect(notesOfPhase(ws, pid, t.phase!).some((n) => n.id === t.id)).toBe(true);
    expect(progressOf(ws, No.noteById(ws, t.id)!)).toBe(100);
    const day = '2021-03-15';
    expect(projectStatus(ws, pid, day).done).toBe(projectStatus(No.setState(base, t.id, 'done', { now: NOW }), pid, day).done);
  });
  it('Risiken, Änderungen und Beschaffungen bleiben in Register und Formular', () => {
    const risk = No.notesOf(base).find((n) => n.project === pid && n.type === 'risk')!;
    const proc = No.notesOf(base).find((n) => n.project === pid && n.type === 'procurement');
    let w = No.setState(base, risk.id, 'archived', { now: NOW });
    expect(Ri.risksOf(w, pid).some((n) => n.id === risk.id)).toBe(true);
    if (proc) {
      w = No.setState(w, proc.id, 'archived', { now: NOW });
      expect(No.notesOf(w).filter((n) => n.project === pid && n.type === 'procurement').length).toBe(No.notesOf(base).filter((n) => n.project === pid && n.type === 'procurement').length);
    }
    expect(Fk.projectPersons(w, pid)).toEqual(Fk.projectPersons(base, pid));
  });
  it('freie Notizen fallen beim Archivieren weiter aus dem Fortschritt', () => {
    let w = W.defaultWorkspace();
    w = No.createNote(w, { title: 'Eltern' }, { id: 'e', now: NOW }).ws;
    w = No.createNote(w, { title: 'Kind', parent: 'e' }, { id: 'k', now: NOW }).ws;
    w = No.setState(w, 'k', 'archived', { now: NOW });
    expect(No.progress(w, 'e').total).toBe(0);
  });
});
