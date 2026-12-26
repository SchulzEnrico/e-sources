import { describe, expect, it } from 'vitest';
import { datesOf } from './dates';
import { timesOf } from './times';
import * as Lv from './liveProject';
import * as Psp from './psp';
import { defaultWorkspace } from './workspace';

const T = '2026-12-26'; // ein Samstag
const NOW = 14 * 60 + 20; // 14:20
const kw = (q: string) => datesOf(q, 'de', T)?.shown ?? null;
const de = (q: string) => timesOf(q, 'de', NOW)?.shown ?? null;
const en = (q: string) => timesOf(q, 'en', NOW)?.shown ?? null;

describe('A529 (F-111): Kalenderwochen im Suchfeld', () => {
  it('Woche zeigt Montag bis Sonntag', () => {
    expect(kw('KW 3 2027')).toBe('18.01.2027 bis 24.01.2027');
    expect(kw('kw 3/2027')).toBe('18.01.2027 bis 24.01.2027');
    expect(kw('Kalenderwoche 53 2026')).toBe('28.12.2026 bis 03.01.2027');
    expect(datesOf('week 3 2027', 'en', T)?.shown).toBe('18/01/2027 to 24/01/2027');
  });
  it('ohne Jahr die nächstliegende', () => {
    expect(datesOf('KW 3', 'de', T)).toMatchObject({ sum: 'KW 3 2027', copy: '18.01.2027 bis 24.01.2027' });
    expect(datesOf('KW50', 'de', T)?.sum).toBe('KW 50 2026');
    expect(datesOf('KW 53', 'de', T)?.sum).toBe('KW 53 2026');
  });
  it('Tag zeigt seine Woche, auch über den Jahreswechsel', () => {
    for (const q of ['KW 29.01.', 'KW am 29.01.2027', '29.01.2027 KW', 'welche KW ist der 29.01.2027?', 'Welche Kalenderwoche ist am 29.01.']) expect(kw(q), q).toBe('KW 4');
    for (const q of ['KW', 'KW heute', 'welche KW ist heute']) expect(datesOf(q, 'de', T), q).toMatchObject({ sum: 'Samstag, 26.12.2026', shown: 'KW 52', copy: 'KW 52' });
    expect(kw('KW 01.01.2027')).toBe('KW 53 von 2026');
    expect(kw('KW 31.12.2029')).toBe('KW 1 von 2030');
  });
  it('gegen eine zweite Rechnung: jeder Tag liegt in der Woche, die er nennt', () => {
    for (let i = 0; i < 4000; i++) {
      const d = new Date(Date.UTC(2020, 0, 1 + i, 12)).toISOString().slice(0, 10);
      const [, w, y] = /^KW (\d+)(?: von (\d+))?$/.exec(kw(`KW ${d}`)!)!;
      const [a, b] = kw(`KW ${w} ${y ?? d.slice(0, 4)}`)!.split(' bis ').map((x) => x.split('.').reverse().join('-'));
      expect(a <= d && d <= b, d).toBe(true);
    }
  });
  it('gibt es nicht oder ist eine Suche', () => {
    for (const q of ['KW 53 2027', 'KW 0', 'KW 60', 'Woche', 'Kalenderwoche', 'KW Bericht', 'Bericht KW', 'BKW 3', 'KW 3 Plan']) expect(kw(q), q).toBeNull();
    expect(datesOf('week', 'en', T)).toBeNull();
  });
});

describe('A529 (F-111): Uhrzeiten und Dauern im Suchfeld', () => {
  it('Uhrzeit plus oder minus', () => {
    expect(de('8:30 + 45 min')).toBe('9:15 Uhr');
    expect(de('17 Uhr - 1,5 h')).toBe('15:30 Uhr');
    expect(de('8:30 Uhr + 1:30')).toBe('10:00 Uhr');
    expect(de('8:30 + 1 h 30 min - 5 min')).toBe('9:55 Uhr');
    expect(de('23:30 + 45 Minuten')).toBe('0:15 Uhr, am nächsten Tag');
    expect(de('0:15 - 30 min')).toBe('23:45 Uhr, am Tag davor');
    expect(de('8:00 + 48 h')).toBe('8:00 Uhr, 2 Tage später');
    expect(en('5:30 pm + 45 min')).toBe('18:15');
    expect(en('12 am + 10 min')).toBe('0:10');
  });
  it('ab jetzt', () => {
    expect(de('jetzt + 90 min')).toBe('15:50 Uhr');
    expect(de('in 45 Minuten')).toBe('15:05 Uhr');
    expect(de('vor 2 Stunden')).toBe('12:20 Uhr');
    expect(de('in einer Stunde')).toBe('15:20 Uhr');
    expect(de('bis 17:00')).toBe('2 h 40 min, 2,67 Stunden');
    expect(de('seit 8:15')).toBe('6 h 5 min, 6,08 Stunden');
    expect(en('20 minutes ago')).toBe('14:00');
  });
  it('Spanne, auch mit Pause und über Mitternacht', () => {
    for (const q of ['8:15 bis 16:40', 'von 8:15 bis 16:40 Uhr', '8:15-16:40', '8:15 – 16:40']) expect(de(q), q).toBe('8 h 25 min, 8,42 Stunden');
    expect(timesOf('8:15 bis 16:40 - 30 min', 'de', NOW)).toMatchObject({ sum: '8:15 Uhr bis 16:40 Uhr − 30 min', shown: '7 h 55 min, 7,92 Stunden', copy: '7:55' });
    expect(de('8:15-16:40-0:30')).toBe('7 h 55 min, 7,92 Stunden');
    expect(de('9 bis 17 Uhr')).toBe('8 h');
    expect(de('22:00 bis 6:00')).toBe('8 h');
    expect(de('8:00 bis 8:40')).toBe('40 min');
    expect(de('8:00 bis 9:00 - 2 h')).toBeNull();
  });
  it('Dauern zusammenzählen', () => {
    expect(timesOf('7:45 + 8:10 + 7:30', 'de', NOW)).toMatchObject({ sum: '7:45 + 8:10 + 7:30', shown: '23 h 25 min, 23,42 Stunden', copy: '23:25' });
    expect(de('1 h 30 min + 45 min')).toBe('2 h 15 min, 2,25 Stunden');
    expect(de('38:30 - 7:45')).toBe('30 h 45 min, 30,75 Stunden');
  });
  it('gewöhnliche Suchen bleiben Suchen', () => {
    for (const q of ['17:30', '17 Uhr', '45 min', '90 min in h', '10-12', '5 - 3', '5+3', '24/7', '040-1234567', '1:30', 'jetzt', 'in 3 Schritten', 'in 14 Tagen', 'bis morgen', 'seit 2020', '25:30 bis 26:00', '8:75 + 5 min', 'Meeting 8:30 + 5 min', 'E-Sources', 'von 1 bis 10', '']) expect(de(q), q).toBeNull();
  });
  it('kommt dem Rechnen mit Datum nicht in die Quere', () => {
    for (const q of ['8:30 + 45 min', 'in 45 Minuten', 'bis 17:00', '8:15 bis 16:40', '8:15-16:40', 'vor 2 Stunden']) expect(datesOf(q, 'de', T), q).toBeNull();
    for (const q of ['heute + 14 Tage', 'bis 29.01.', '07.12.2026 bis 29.01.2027', '25.12.2026 - 3 Wochen', 'KW 3']) expect(de(q), q).toBeNull();
  });
});

describe('A529 (F-235): Schreibschutz im Live-Projekt', () => {
  it('erkennt abgewiesenes Stufen, eigene Vorgänge und Umordnen sind frei', () => {
    const ws = Lv.refreshLiveProject(defaultWorkspace(), 5);
    const kids = Psp.pspTree(ws, Lv.LIVE_PROJECT).filter((n) => n.id.startsWith('es-n-'));
    const id = kids[1].id;
    const r = Psp.indentPsp(ws, Lv.LIVE_PROJECT, id);
    if (!r.ok) throw new Error(r.reason);
    expect(Lv.liveRefuses(ws, r.ws, id)).toBe(false); // beim Entwickeln ohne Schutz
    Lv.setLiveLock(true);
    try {
      expect(Lv.liveRefuses(ws, r.ws, id)).toBe(true);
      expect(Lv.liveRefuses(ws, Psp.movePsp(ws, Lv.LIVE_PROJECT, id, 1), id)).toBe(false);
      const own = Psp.addPspTask(ws, Lv.LIVE_PROJECT, 'Meins', { id: 'x-1', after: id })!;
      const o = Psp.indentPsp(own.ws, Lv.LIVE_PROJECT, 'x-1');
      if (!o.ok) throw new Error(o.reason);
      expect(Lv.liveRefuses(own.ws, o.ws, 'x-1')).toBe(false);
    } finally {
      Lv.setLiveLock(false);
    }
  });
});
