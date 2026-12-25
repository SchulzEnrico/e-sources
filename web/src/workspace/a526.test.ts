import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Rp from './repeat';
import { calendarItems } from './deskCalendar';
import { unitsOf } from './units';
import { calcOf } from './calc';
import type { Note } from './types';

const de = (q: string) => unitsOf(q, 'de')?.shown ?? null;
const en = (q: string) => unitsOf(q, 'en')?.shown ?? null;

describe('A526 (F-111): Einheiten umrechnen im Suchfeld', () => {
  it('Länge, Gewicht, Menge, Zeit, Energie', () => {
    expect(de('5 km in m')).toBe('5.000 m');
    expect(de('180 lb in kg')).toBe('81,6466 kg');
    expect(de('2 EL in ml')).toBe('30 ml');
    expect(de('90 min in h')).toBe('1,5 h');
    expect(de('500 kcal in kJ')).toBe('2.092 kJ');
    expect(de('1 Pfund in g')).toBe('500 g');
    expect(de('100 km/h in m/s')).toBe('27,7778 m/s');
    expect(de('10 zoll nach cm')).toBe('25,4 cm');
    expect(en('10 in in cm')).toBe('25.4 cm');
    expect(en('3 days in h')).toBe('72 h');
  });
  it('Temperatur mit Minus, nichts unter 0 K', () => {
    expect(de('72 °F in °C')).toBe('22,2222 °C');
    expect(de('-40 C in F')).toBe('−40 °F');
    expect(de('0 °C in K')).toBe('273,15 K');
    expect(de('-300 °C in K')).toBeNull();
    expect(de('-5 km in m')).toBeNull();
  });
  it('Schreibweise je Sprache, kopiert nur die Zahl', () => {
    expect(unitsOf('1.234,5 m in km', 'de')).toMatchObject({ sum: '1.234,5 m', shown: '1,2345 km', copy: '1,2345' });
    expect(unitsOf('2 km in m', 'de')?.copy).toBe('2000');
    expect(unitsOf('1,500 m to km', 'en')?.shown).toBe('1.5 km');
    expect(unitsOf('= 2 km in m', 'de')?.forced).toBe(true);
  });
  it('gewöhnliche Suchen bleiben Suchen', () => {
    for (const q of ['5 km', 'km in m', '5 km in kg', '5 km in km', '3 Zimmer in Hamburg', '10 Jobs in Berlin', '5 km in ', '']) expect(de(q), q).toBeNull();
    expect(calcOf('5 km in m', 'de')).toBeNull();
  });
});

const NOW = Date.UTC(2026, 11, 25, 12);
const ws = (init: Partial<Note>) => No.createNote(W.defaultWorkspace(), { title: 'Bericht', due: '2026-12-25', repeat: 'week', ...init }, { id: 'r', now: 1 }).ws;
const get = (w: ReturnType<typeof ws>) => No.noteById(w, 'r')!;

describe('A526 (F-271): Ende einer Serie', () => {
  it('der letzte Tag zählt noch mit, danach ist die Aufgabe fertig', () => {
    let w = No.setState(ws({ repeatEnd: '2027-01-01' }), 'r', 'done', { now: NOW });
    expect(get(w)).toMatchObject({ state: 'open', due: '2027-01-01' });
    w = No.setState(w, 'r', 'done', { now: Date.UTC(2027, 0, 1, 12) });
    expect(get(w)).toMatchObject({ state: 'done', due: '2027-01-01', repeatEnd: '2027-01-01' });
  });
  it('ohne Ende geht es weiter wie bisher', () => {
    expect(Rp.goesOn({ repeat: 'week', due: '2026-12-25' }, '2026-12-25')).toBe(true);
    expect(Rp.goesOn({ repeat: 'week', due: '2026-12-25', repeatEnd: '2026-12-31' }, '2026-12-25')).toBe(false);
    expect(Rp.goesOn({ due: '2026-12-25' }, '2026-12-25')).toBe(false);
  });
  it('der Kalender zeigt keine Termine nach dem Ende', () => {
    const again = (init: Partial<Note>) => [...calendarItems(ws(init), '2026-12-26', '2027-01-31').entries()].filter(([, l]) => l.some((x) => x.again)).map(([d]) => d).sort();
    expect(again({ repeatEnd: '2027-01-08' })).toEqual(['2027-01-01', '2027-01-08']);
    expect(again({}).length).toBe(5);
  });
  it('Entwurf: das Ende wird mit gespeichert', () => {
    const w = No.saveDraft(No.setDraft(ws({}), 'r', { repeatEnd: '2027-02-01' }), 'r');
    expect(get(w).repeatEnd).toBe('2027-02-01');
  });
  it('Datei: gültiges Ende bleibt, ungültiges und eines ohne Wiederholung fallen weg', () => {
    const load = (x: Partial<Note>) => No.parseNotes([{ ...get(ws({})), ...x }], new Set())[0];
    expect(load({ repeatEnd: '2027-01-01' }).repeatEnd).toBe('2027-01-01');
    expect(load({ repeatEnd: 'morgen' }).repeatEnd).toBeUndefined();
    expect(load({ repeat: undefined, repeatEnd: '2027-01-01' }).repeatEnd).toBeUndefined();
  });
});
