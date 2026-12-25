import { describe, expect, it } from 'vitest';
import { datesOf } from './dates';
import { withCalendar } from './calendar';
import * as Wo from './wheelOrder';
import { notchOf } from './modeWheel';

const T = '2026-12-25'; // ein Freitag
const de = (q: string) => datesOf(q, 'de', T)?.shown ?? null;
const en = (q: string) => datesOf(q, 'en', T)?.shown ?? null;

describe('A528 (F-111): mit Datum rechnen im Suchfeld', () => {
  it('Tag plus oder minus', () => {
    expect(de('heute + 14 Tage')).toBe('Freitag, 08.01.2027');
    expect(de('25.12.2026 - 3 Wochen')).toBe('Freitag, 04.12.2026');
    expect(de('morgen+1 Woche')).toBe('Samstag, 02.01.2027');
    expect(de('in 10 Tagen')).toBe('Montag, 04.01.2027');
    expect(de('vor 2 Monaten')).toBe('Sonntag, 25.10.2026');
    expect(de('2026-12-25 + 1 Jahr')).toBe('Samstag, 25.12.2027');
    expect(en('today + 2 weeks')).toBe('Friday, 08/01/2027');
    expect(en('3 days ago')).toBe('Tuesday, 22/12/2026');
  });
  it('Monatsende und Schaltjahr', () => {
    expect(de('31.01.2027 + 1 Monat')).toBe('Sonntag, 28.02.2027');
    expect(de('29.02.2028 + 1 Jahr')).toBe('Mittwoch, 28.02.2029');
    expect(de('31.03.2027 - 1 Monat')).toBe('Sonntag, 28.02.2027');
  });
  it('Arbeitstage nach dem Arbeitskalender', () => {
    expect(de('heute + 1 Arbeitstag')).toBe('Montag, 28.12.2026');
    expect(de('in 5 Arbeitstagen')).toBe('Freitag, 01.01.2027');
    withCalendar({ region: 'HH' } as never, () => expect(de('in 5 Arbeitstagen')).toBe('Montag, 04.01.2027'));
    expect(de('28.12.2026 - 1 AT')).toBe('Freitag, 25.12.2026');
    // plus und Abstand zählen gleich
    expect(de('heute + 10 Arbeitstage')).toBe('Freitag, 08.01.2027');
    expect(de('heute bis 08.01.2027')).toBe('14 Tage, 10 Arbeitstage');
  });
  it('Abstand', () => {
    expect(de('07.12.2026 bis 29.01.2027')).toBe('53 Tage, 39 Arbeitstage');
    expect(de('vom 07.12.2026 bis zum 29.01.2027')).toBe('53 Tage, 39 Arbeitstage');
    for (const q of ['29.01.2027 - 07.12.2026', '07.12.2026-29.01.2027', '2026-12-07 - 2027-01-29', '2026-12-07-2027-01-29', '7.12.26 – 29.1.27']) expect(de(q), q).toBe('53 Tage, 39 Arbeitstage');
    expect(de('heute bis morgen')).toBe('1 Tag, 0 Arbeitstage');
    expect(de('seit 07.12.2026')).toBe('18 Tage, 14 Arbeitstage');
    expect(en('07/12/2026 to 29/01/2027')).toBe('53 days, 39 working days');
  });
  it('ohne Jahr: das nächstliegende, das Ende nach dem Anfang', () => {
    expect(datesOf('bis 29.01.', 'de', T)?.sum).toBe('25.12.2026 bis 29.01.2027');
    expect(datesOf('seit 27.12.', 'de', T)?.sum).toBe('27.12.2025 bis 25.12.2026');
    expect(datesOf('24.12. bis 06.01.', 'de', T)?.sum).toBe('24.12.2026 bis 06.01.2027');
    expect(datesOf('29.01. + 1 Tag', 'de', T)?.copy).toBe('30.01.2027');
  });
  it('kopiert nur Datum bzw. Zahl', () => {
    expect(datesOf('heute + 14 Tage', 'de', T)).toMatchObject({ sum: '25.12.2026 + 14 Tage', copy: '08.01.2027', forced: false });
    expect(datesOf('= bis 29.01.', 'de', T)).toMatchObject({ copy: '35', forced: true });
  });
  it('gewöhnliche Suchen bleiben Suchen', () => {
    for (const q of ['25.12.2026', '2026-12-25', 'heute', '31.02.2027 + 1 Tag', '32.01.2027 bis 01.02.2027', 'in 5 Minuten', 'in 3 Schritten', '10-12', '5 - 3', '040-1234567', 'Angebot - 3 Tage', 'bis morgen früh', 'E-Sources', '1.5 - 2.5', 'heute + 99999 Jahre', '']) expect(de(q), q).toBeNull();
  });
});

describe('A528 (F-220): Library im Cockpit-Rad direkt nach „Portale“', () => {
  const ids = ['portals', 'sources', 'notes', 'tasks', 'layouts'];
  const f = { id: 'sources', after: 'portals' };
  const uses: Record<string, number> = { notes: 9, tasks: 7, portals: 5, layouts: 3 };
  const show = (p?: Parameters<typeof Wo.arrange>[1]) => Wo.arrange(ids, p, (x) => uses[x] ?? 0, 'portals', f);
  it('gleich wie oft sie gewählt wird, auch mit angehefteten', () => {
    expect(show()).toEqual(['notes', 'tasks', 'portals', 'sources', 'layouts']);
    expect(show({ pinned: ['portals', 'notes'] })).toEqual(['portals', 'sources', 'notes', 'tasks', 'layouts']);
    expect(show({ hidden: ['sources'] })).toEqual(['notes', 'tasks', 'portals', 'layouts']);
  });
  it('selbst umgeordnet geht vor', () => {
    expect(show({ pinned: ['sources'] })[0]).toBe('sources');
    // „Notizen“ zwischen die beiden schieben: bleibt dort
    const start = { pinned: ['portals'], auto: false as const };
    const a = Wo.move(start, show(start), 'notes', -1, f)!;
    expect(show(a).slice(0, 3)).toEqual(['portals', 'notes', 'sources']);
    const b = Wo.move(start, show(start), 'sources', 1, f)!;
    expect(show(b).slice(0, 3)).toEqual(['portals', 'notes', 'sources']);
  });
});

describe('A528 (F-216): Mausrad, ein Ruck = eine Raste', () => {
  it('erkennt Rasten, lässt Trackpad und Mac-Maus in Ruhe', () => {
    expect(notchOf({ deltaY: 100, deltaMode: 0, wheelDeltaY: -120 })).toBe(1);
    expect(notchOf({ deltaY: -80, deltaMode: 0, wheelDeltaY: 120 })).toBe(-1); // Windows mit 125 %
    expect(notchOf({ deltaY: 200, deltaMode: 0, wheelDeltaY: -240 })).toBe(1);
    expect(notchOf({ deltaY: 3, deltaMode: 1 })).toBe(1); // Firefox zählt Zeilen
    expect(notchOf({ deltaY: 40, deltaMode: 0, wheelDeltaY: -120 })).toBe(0); // Mac: das Dreifache
    expect(notchOf({ deltaY: 4, deltaMode: 0, wheelDeltaY: -12 })).toBe(0);
    expect(notchOf({ deltaY: 0, deltaMode: 0, wheelDeltaY: 0 })).toBe(0);
  });
});
