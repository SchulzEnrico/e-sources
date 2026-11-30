import { describe, expect, it } from 'vitest';
import type { Note, Workspace } from './types';
import * as No from './notes';
import * as W from './workspace';
import * as DC from './deskCalendar';

const make = (patches: Partial<Note>[], extra: Partial<Workspace> = {}): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  for (const p of patches) {
    const c = No.createNote(ws, { title: p.title ?? 'x' });
    ws = { ...c.ws, notes: (c.ws.notes ?? []).map((n) => (n.id === c.id ? { ...n, ...p } : n)) };
  }
  return { ...ws, ...extra };
};

describe('deskCalendar', () => {
  it('Aufgaben mit „fällig“ und Vorgänge aus Projekten', () => {
    const ws = make([
      { title: 'Steuer', due: '2026-12-03' },
      { title: 'Abnahme', due: '2026-12-04', dueTime: '10:00', project: 'p1', duration: 0 },
      { title: 'Alt', due: '2026-12-04', state: 'archived' },
      { title: 'Fertig', due: '2026-12-05', state: 'done' },
    ]);
    const m = DC.calendarItems(ws, '2026-12-01', '2026-12-31');
    expect(m.get('2026-12-03')?.map((x) => [x.kind, x.title])).toEqual([['task', 'Steuer']]);
    const d4 = m.get('2026-12-04')!;
    expect(d4).toHaveLength(1);
    expect(d4[0]).toMatchObject({ kind: 'project', time: '10:00', milestone: true, project: 'p1' });
    expect(m.get('2026-12-05')?.[0].done).toBe(true);
  });

  it('Filter nach Art', () => {
    const ws = make([{ title: 'A', due: '2026-12-03' }, { title: 'B', due: '2026-12-03', project: 'p' }]);
    const m = DC.calendarItems(ws, '2026-12-01', '2026-12-31', { kinds: new Set(['project']) });
    expect(m.get('2026-12-03')?.map((x) => x.title)).toEqual(['B']);
  });

  it('Erinnerungen mit Wiederholung im Zeitraum', () => {
    expect(DC.remindDays('2026-12-02T08:30:00', undefined, '2026-12-01', '2026-12-31')).toEqual([{ day: '2026-12-02', time: '08:30' }]);
    expect(DC.remindDays('2026-11-02T08:30:00', 'week', '2026-12-01', '2026-12-20').map((x) => x.day)).toEqual(['2026-12-07', '2026-12-14']);
    expect(DC.remindDays('2020-01-01T07:00:00', 'day', '2026-12-01', '2026-12-03').map((x) => x.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(DC.remindDays('2026-01-15T07:00:00', 'month', '2026-12-01', '2026-12-31').map((x) => x.day)).toEqual(['2026-12-15']);
    expect(DC.remindDays('kaputt', undefined, '2026-12-01', '2026-12-31')).toEqual([]);
  });

  it('Feiertage, freie Tage, Projektgrenzen und Sortierung', () => {
    const ws = make([{ title: 'Früh', due: '2026-12-25', dueTime: '09:00' }, { title: 'Ganztags', due: '2026-12-25' }], {
      calendar: { region: 'HH', free: [{ day: '2026-12-24', name: 'Heiligabend' }] },
      projects: [{ id: 'p1', name: 'Umzug', start: '2026-12-01', end: '2026-12-25', created: 0, changed: 0 } as never],
    });
    const m = DC.calendarItems(ws, '2026-12-01', '2026-12-31');
    expect(m.get('2026-12-24')?.[0]).toMatchObject({ kind: 'holiday', free: true });
    const d25 = m.get('2026-12-25')!.map((x) => x.title);
    expect(d25[0]).toMatch(/Weihnacht/);
    expect(d25.slice(1)).toEqual(['Früh', 'Ganztags', 'Umzug']);
    expect(m.get('2026-12-01')?.[0]).toMatchObject({ kind: 'project', edge: 'start' });
    expect(DC.kindsOfDay(m.get('2026-12-25'))).toEqual(['task', 'project', 'holiday']);
  });

  it('Stechuhr-Tage von „ich“', () => {
    const ws = make([], { clock: [{ person: 'me', day: '2026-12-02', stamps: [{ k: 'out', t: '16:00' }, { k: 'in', t: '08:00' }] }] as never });
    const m = DC.calendarItems(ws, '2026-12-01', '2026-12-31');
    expect(m.get('2026-12-02')?.[0]).toMatchObject({ kind: 'clock', time: '08:00', work: 480 });
  });

  it('Raster, Ansicht und Filter aus gespeichertem Wert', () => {
    expect(DC.gridDays('week', '2026-12-02')).toHaveLength(7);
    expect(DC.gridDays('month', '2026-12-02')[0]).toBe('2026-11-30');
    expect(DC.parseCalView('week')).toBe('week');
    expect(DC.parseCalView(1)).toBe('month');
    expect([...DC.parseKinds(['task', 'nix'])]).toEqual(['task']);
    expect(DC.parseKinds(null).size).toBe(5);
  });
});
