import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as Pj from './projects';
import * as W from './workspace';
import * as Sp from './sprints';
import * as Se from './scrumEvents';
import { exportIcs, importIcs } from './tableFiles';
import { parseWorkspace } from './storage';

const NOON = Date.UTC(2026, 10, 30, 12); // Mo 30.11.2026

const setup = (model: 'agile' | 'classic' = 'agile') => {
  const made = Pj.addProject(W.defaultWorkspace(), 'Alpha', {}, NOON)!;
  let ws: Workspace = Pj.editProject(made.ws, made.id, { charter: { model } }, NOON);
  ws = Sp.addSprint(ws, made.id, { makeId: () => 'sp1', now: NOON, today: '2026-11-30', goal: 'Login' })!.ws; // 30.11.–11.12.
  return { ws, pid: made.id };
};

describe('F-104 Scrum (V214) – S10 Scrum-Termine', () => {
  it('Timeboxen anteilig zur Sprint-Länge (Scrum Guide), Daily immer 15 min', () => {
    expect(Se.boxOf('planning', 4)).toBe(480);
    expect(Se.boxOf('planning', 2)).toBe(240);
    expect(Se.boxOf('review', 1)).toBe(60);
    expect(Se.boxOf('retro', 2)).toBe(90);
    expect(Se.boxOf('retro', 1)).toBe(45);
    expect(Se.boxOf('daily', 4)).toBe(15);
    expect(Se.sprintWeeksOf({ start: '2026-11-30', end: '2026-12-11' })).toBe(2);
    expect(Se.sprintWeeksOf({})).toBe(2);
  });

  it('Planning am ersten, Daily an jedem weiteren, Review und Retrospektive am letzten Arbeitstag', () => {
    const { ws, pid } = setup();
    const ev = Se.scrumEvents(ws, pid);
    expect(ev[0]).toMatchObject({ kind: 'planning', day: '2026-11-30', start: '09:00', min: 240, sprintName: 'Sprint 1' });
    const daily = ev.filter((e) => e.kind === 'daily');
    expect(daily.length).toBe(9); // 10 Arbeitstage ohne den ersten
    expect(daily.some((e) => e.day === '2026-12-05')).toBe(false); // Samstag
    expect(daily.every((e) => e.min === 15 && e.start === '09:30')).toBe(true);
    const last = ev.slice(-2);
    expect(last).toEqual([
      { id: 'sp1:review:2026-12-11', key: 'review:2026-12-11', sprint: 'sp1', sprintName: 'Sprint 1', kind: 'review', day: '2026-12-11', start: '13:00', min: 120 },
      { id: 'sp1:retro:2026-12-11', key: 'retro:2026-12-11', sprint: 'sp1', sprintName: 'Sprint 1', kind: 'retro', day: '2026-12-11', start: '15:00', min: 90 },
    ]);
    // nächster Termin je Art
    const nx = Se.nextOfSprint(ws, pid, Sp.sprintById(Pj.projectById(ws, pid), 'sp1')!, '2026-12-03');
    expect(nx.planning).toBeUndefined();
    expect(nx.daily?.day).toBe('2026-12-03');
    expect(nx.review?.day).toBe('2026-12-11');
  });

  it('eigene Uhrzeiten: setzen, Vorgabe entfernt, ungültige bleiben weg, geprüft laden', () => {
    const { ws, pid } = setup();
    let w = Se.setScrumTime(ws, pid, 'daily', '10:15', NOON);
    w = Se.setScrumTime(w, pid, 'review', '14:00', NOON);
    expect(Se.setScrumTime(w, pid, 'daily', '25:00', NOON)).toBe(w);
    expect(Pj.projectById(w, pid)!.scrumAt).toEqual({ daily: '10:15', review: '14:00' });
    const ev = Se.scrumEvents(w, pid);
    expect(ev.find((e) => e.kind === 'daily')!.start).toBe('10:15');
    expect(ev.find((e) => e.kind === 'retro')!.start).toBe('16:00');
    const back = Se.setScrumTime(w, pid, 'daily', '09:30', NOON);
    expect(Pj.projectById(back, pid)!.scrumAt).toEqual({ review: '14:00' });
    expect(Se.parseScrumAt({ daily: '7:00', review: '14:00', x: '10:00' })).toEqual({ review: '14:00' });
    const ld = parseWorkspace(JSON.parse(JSON.stringify(w)))!;
    expect(Pj.projectById(ld, pid)!.scrumAt).toEqual({ daily: '10:15', review: '14:00' });
  });

  it('abgeschlossene Sprints ohne Termine; klassisch und ohne Daten keine', () => {
    const { ws, pid } = setup();
    let w = (Sp.startSprint(ws, pid, 'sp1', { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    w = Sp.closeSprint(w, pid, 'sp1', 'backlog', { now: NOON, today: '2026-12-11' })!.ws;
    expect(Se.scrumEvents(w, pid)).toEqual([]);
    expect(Se.scrumEvents(w, pid, { withClosed: true }).length).toBeGreaterThan(0);
  });

  it('iCal: Termine mit Uhrzeit und Kennung, Import nimmt sie nicht als Vorgänge', () => {
    const { ws, pid } = setup();
    const ics = exportIcs(ws, pid, { now: NOON, today: '2026-11-30' });
    expect(ics).toContain('DTSTART:20261130T090000');
    expect(ics).toContain('DTEND:20261130T130000');
    expect(ics).toContain('SUMMARY:Sprint Planning – Sprint 1');
    expect(ics).toContain('X-E-SOURCES-SCRUM:1');
    expect((ics.match(/SUMMARY:Daily Scrum/g) ?? []).length).toBe(9);
    // klassisch: keine
    const k = setup('classic');
    expect(exportIcs(k.ws, k.pid, { now: NOON })).not.toContain('Sprint Planning');
    // Import: nur Scrum-Termine → keine Vorgänge
    const r = importIcs(W.defaultWorkspace(), ics, { now: NOON });
    expect(r.ok).toBe(false);
  });

  it('V218: einzelne Termine verschieben, entfallen lassen, zurücksetzen – Retrospektive folgt dem Review, iCal mit gleicher UID', () => {
    const { ws, pid } = setup();
    // Daily am 03.12. auf 11:00
    let w = Se.moveScrumEvent(ws, pid, 'sp1', 'daily:2026-12-03', { start: '11:00' }, NOON);
    let d = Se.scrumEvents(w, pid).find((e) => e.key === 'daily:2026-12-03')!;
    expect(d).toMatchObject({ day: '2026-12-03', start: '11:00', plan: { day: '2026-12-03', start: '09:30' }, id: 'sp1:daily:2026-12-03' });
    // anderer Tag im Sprint; außerhalb oder ungültig bleibt alles
    w = Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-03', { day: '2026-12-05' }, NOON);
    expect(Se.scrumEvents(w, pid).find((e) => e.key === 'daily:2026-12-03')!.day).toBe('2026-12-05');
    expect(Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-03', { day: '2026-12-20' }, NOON)).toBe(w);
    expect(Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-03', { start: '9:5' }, NOON)).toBe(w);
    expect(Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-06', { start: '10:00' }, NOON)).toBe(w); // Sonntag – kein Termin
    // Daily am 04.12. entfällt: fehlt, mit withOff dabei, im iCal als abgesagt mit gleicher UID
    w = Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-04', { off: true }, NOON);
    expect(Se.scrumEvents(w, pid).some((e) => e.key === 'daily:2026-12-04')).toBe(false);
    expect(Se.scrumEvents(w, pid, { withOff: true }).find((e) => e.key === 'daily:2026-12-04')!.off).toBe(true);
    const ics = exportIcs(w, pid, { now: NOON, today: '2026-11-30' });
    expect(ics).toContain('UID:sp1-daily-2026-12-04@e-sources');
    expect((ics.match(/STATUS:CANCELLED/g) ?? []).length).toBe(1);
    expect(ics).toContain('DTSTART:20261205T110000');
    // Review verschoben → Retrospektive direkt danach
    w = Se.moveScrumEvent(w, pid, 'sp1', 'review:2026-12-11', { day: '2026-12-10', start: '10:00' }, NOON);
    const ev = Se.scrumEvents(w, pid);
    expect(ev.find((e) => e.kind === 'review')).toMatchObject({ day: '2026-12-10', start: '10:00' });
    expect(ev.find((e) => e.kind === 'retro')).toMatchObject({ day: '2026-12-10', start: '12:00', plan: { day: '2026-12-11', start: '15:00' } });
    // geprüft laden
    const ld = parseWorkspace(JSON.parse(JSON.stringify(w)))!;
    expect(Sp.sprintById(Pj.projectById(ld, pid), 'sp1')!.meets).toEqual({
      'daily:2026-12-03': { day: '2026-12-05', start: '11:00' },
      'daily:2026-12-04': { off: true },
      'review:2026-12-11': { day: '2026-12-10', start: '10:00' },
    });
    expect(Sp.parseSprintMeets({ 'x:2026-12-01': { off: true }, 'daily:2026-12-02': { start: '25:00' }, 'retro:2026-12-11': { off: true, day: 'morgen' } })).toEqual({ 'retro:2026-12-11': { off: true } });
    // zurück auf den Plan: Ausnahme verschwindet; null setzt zurück
    w = Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-04', { off: false }, NOON);
    w = Se.moveScrumEvent(w, pid, 'sp1', 'daily:2026-12-03', { day: '2026-12-03', start: '09:30' }, NOON);
    w = Se.moveScrumEvent(w, pid, 'sp1', 'review:2026-12-11', null, NOON);
    expect('meets' in Sp.sprintById(Pj.projectById(w, pid), 'sp1')!).toBe(false);
    // abgeschlossener Sprint: nichts mehr ändern
    let c = (Sp.startSprint(ws, pid, 'sp1', { now: NOON, today: '2026-11-30' }) as { ws: Workspace }).ws;
    c = Sp.closeSprint(c, pid, 'sp1', 'backlog', { now: NOON, today: '2026-12-11' })!.ws;
    expect(Se.moveScrumEvent(c, pid, 'sp1', 'daily:2026-12-03', { off: true }, NOON)).toBe(c);
  });
});
