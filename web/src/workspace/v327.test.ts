import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import * as Pl from './plan';
import { taskDiag } from './mailDiag';
import { APP_VERSION } from './feedback';

// V327: Die Lage im Briefkasten nennt je Sheet mit Plan die Zahl der Einträge und die offenen ohne Termin –
// so zeigt Enricos Stand, ob nachgelegte Prüfpunkte (201–208) angekommen sind und ob sie aus dem Plan fallen.

const at = (day: string) => new Date(`${day}T08:00:00`).getTime();
const setup = (n: number): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
  for (let i = 1; i <= n; i++) ws = Sh.addTask(ws, 'td', `Punkt ${i}`, { id: `p${i}` })!.ws;
  return ws;
};

describe('V327 Lage: Einträge und offene ohne Termin', () => {
  it('zählt alle Einträge und nennt die offenen ohne Termin', () => {
    let ws = setup(5);
    for (const id of ['p1', 'p2', 'p3']) ws = No.updateNote(ws, id, { due: '2026-12-07' });
    ws = Pl.adoptPlan(ws, 'td', '2026-12-07', '2026-12-13', { now: 1, today: '2026-12-06' });
    const p = taskDiag(ws, 'open', at('2026-12-07')).plaene![0]!;
    expect(p.eintraege).toBe(5);
    expect(p.offenOhneTermin).toBe(2);
    expect(p.ohneTerminTitel).toEqual(['Punkt 4', 'Punkt 5']);
  });
  it('alles mit Termin: keine Titelliste', () => {
    let ws = setup(2);
    for (const id of ['p1', 'p2']) ws = No.updateNote(ws, id, { due: '2026-12-08' });
    ws = Pl.adoptPlan(ws, 'td', '2026-12-07', '2026-12-13', { now: 1, today: '2026-12-06' });
    const p = taskDiag(ws, 'open', at('2026-12-07')).plaene![0]!;
    expect(p.eintraege).toBe(2);
    expect(p.offenOhneTermin).toBe(0);
    expect(p.ohneTerminTitel).toBeUndefined();
  });
  it('APP_VERSION ≥ V327', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(327));
});
