import { describe, expect, it } from 'vitest';
import * as A from './afterWork';
import * as Cs from './cases';
import { applyTemplate, parseCaseTemplates, templateFromCase } from './caseTemplates';
import { restSpace } from './caseSpaces';
import { parseWorkspace } from './storage';
import { PART_OF } from './transferParts';
import { AFTER_WORK_TEXT as DE } from './terms';
import type { Workspace } from './types';
import * as W from './workspace';

let n = 0;
const nid = () => `q${++n}`;
const at = (d: string, t = '12:00') => new Date(`${d}T${t}:00`).getTime();
/** Desks „b“ (Firma, Arbeit), „p“ (Privat, ruht bei der Arbeit) und „o“ (ohne Space) */
function setup(): Workspace {
  let ws: Workspace = { ...W.defaultWorkspace(), windows: [{ id: 'b', name: 'Büro' }, { id: 'p', name: 'Zuhause' }, { id: 'o', name: 'Offen' }] };
  ws = { ...ws, spheres: [{ id: 'f', name: 'Firma', work: true }, { id: 'v', name: 'Privat', priv: true }, { id: 'x', name: 'Verein' }] };
  return A.setDeskSpace(A.setDeskSpace(ws, 'b', 'f'), 'p', 'v');
}
const hidden = (ws: Workspace, now: number) => ['b', 'p', 'o', ''].filter((d) => A.offFilter(ws, now)?.desk(d));
const NOW = at('2026-12-28');

describe('A542 F-116 Private Spaces ruhen bei der Arbeit', () => {
  it('Arbeit blendet Privates aus, Feierabend die Arbeit, ohne Space ist immer da', () => {
    const ws = setup();
    expect(hidden(ws, NOW)).toEqual(['p']);
    expect(hidden(A.setOff(ws, true, NOW), NOW)).toEqual(['b']);
  });
  it('ohne den Haken bleibt alles wie bisher', () => {
    expect(A.offFilter(A.setSpacePriv(setup(), 'v', false), NOW)).toBeNull();
  });
  it('Arbeit und „bei der Arbeit ausblenden“ schließen sich aus', () => {
    const ws = A.setSpaceWork(setup(), 'v', true);
    expect(ws.spheres[1]).toEqual({ id: 'v', name: 'Privat', work: true });
    expect(A.setSpacePriv(ws, 'v', true)).toBe(ws);
  });
  it('das Rad gibt es auch, wenn nur ein privater Space da ist; ohne beides fällt die Stellung weg', () => {
    const only = A.setSpaceWork(setup(), 'f', false);
    expect(A.hasWork(only)).toBe(true);
    const off = A.setOff(only, true, NOW);
    expect(hidden(off, NOW)).toEqual([]);
    expect(A.setSpacePriv(off, 'v', false).afterWork).toBeUndefined();
  });
  it('Case in mehreren Spaces ruht nur, wenn alle ruhen', () => {
    const ws = setup();
    expect(restSpace(ws, { space: 'f', more: ['v'] })).toBe('');
    expect(restSpace(ws, { space: 'f', more: ['x'] })).toBe('x');
    expect(restSpace(ws, { space: 'v', more: ['x'] })).toBe('x');
    expect(restSpace(ws, { space: 'v' })).toBe('v');
    expect(restSpace(ws, { space: 'f' })).toBe('f');
  });
  it('Pad nennt den Space, wegen dem es gerade ruht', () => {
    const ws = setup();
    expect(A.offSpaceOfPad(ws, { id: 'd', desk: 'p', sheets: [] } as never, false)).toBe('Privat');
  });
  it('Vorlage nimmt den Haken mit', () => {
    let ws = setup();
    const c = Cs.addCase(ws, 'v', 'Reise', nid);
    ws = { ...c.ws, portalSets: [{ id: 's', name: 'Karten', sources: [], seen: ['https://a.example/'] }], scenarios: c.ws.scenarios.map((x) => (x.id === c.id ? { ...x, sets: ['s'] } : x)) } as Workspace;
    const t = templateFromCase(ws, c.id as string, 'Reise', nid)!;
    expect(t.priv).toBe(true);
    const back = parseCaseTemplates(JSON.parse(JSON.stringify([t])))![0];
    const fresh = applyTemplate({ ...W.defaultWorkspace(), spheres: [{ id: 'z', name: 'Andere' }] }, back, nid)!;
    expect(fresh.ws.spheres.find((s) => s.name === 'Privat')?.priv).toBe(true);
  });
});

describe('A542 F-116 Urlaub', () => {
  const V = [{ from: '2026-12-28', to: '2027-01-05' }];
  it('gilt vom ersten bis zum letzten Tag, auch ohne Zeitplan, danach wieder Arbeit', () => {
    const ws = A.setVacation(setup(), V, at('2026-12-26'));
    expect([at('2026-12-27', '23:59'), at('2026-12-28', '00:00'), at('2027-01-05', '23:59'), at('2027-01-06', '00:00')].map((t) => A.isOff(ws, t))).toEqual([false, true, true, false]);
  });
  it('geht dem Zeitplan vor, danach gilt er weiter', () => {
    const ws = A.setWorkPlan(A.setVacation(setup(), V, NOW), { off: '17:30', on: '08:00', free: [] }, NOW);
    expect(A.isOff(ws, at('2026-12-29', '10:00'))).toBe(true);
    expect(A.isOff(ws, at('2027-01-06', '10:00'))).toBe(false);
    expect(A.isOff(ws, at('2027-01-06', '18:00'))).toBe(true);
  });
  it('doch arbeiten: fragt nach und gilt bis Mitternacht', () => {
    const ws = A.setVacation(setup(), V, NOW);
    expect(A.asksBack(ws, NOW)).toBe(true);
    const w = A.setOff(ws, false, NOW);
    expect(w.afterWork).toEqual({ off: false, until: at('2026-12-29', '00:00') });
    expect(A.isOff(w, at('2026-12-28', '23:59'))).toBe(false);
    expect(A.isOff(w, at('2026-12-29', '00:00'))).toBe(true);
    expect(A.setOff(w, true, NOW).afterWork).toBeUndefined();
  });
  it('Eintragen gilt sofort, ein späterer Urlaub lässt die Stellung stehen', () => {
    const off = A.setOff(setup(), true, NOW);
    expect(A.setVacation(off, V, NOW).afterWork).toBeUndefined();
    expect(A.setVacation(off, [{ from: '2027-03-01', to: '2027-03-02' }], NOW).afterWork).toEqual({ off: true });
  });
  it('sortiert, verbindet, wirft Unsinn und Vergangenes weg', () => {
    expect(A.parseVacation([{ from: '2027-02-01', to: '2027-02-03' }, { from: '2026-12-30', to: '2027-01-02' }, { from: '2027-01-03', to: '2027-01-04' }, { from: '2027-02-30', to: '2027-03-01' }, { from: '2027-05-02', to: '2027-05-01' }, 7])).toEqual([{ from: '2026-12-30', to: '2027-01-04' }, { from: '2027-02-01', to: '2027-02-03' }]);
    expect(A.setVacation(setup(), [{ from: '2026-01-01', to: '2026-01-05' }], NOW).vacation).toBeUndefined();
  });
  it('wird gespeichert, reist mit den Einstellungen', () => {
    const ws = parseWorkspace(JSON.parse(JSON.stringify(A.setVacation(setup(), V, NOW))))!;
    expect(ws.vacation).toEqual(V);
    expect(ws.spheres.map((s) => [!!s.work, !!s.priv])).toEqual([[true, false], [false, true], [false, false]]);
    expect(PART_OF.vacation).toBe('settings');
  });
  it('Texte: ein Tag ohne „bis“', () => {
    expect(DE.vacRange('01.01.2027', '01.01.2027')).toBe('01.01.2027');
  });
});
