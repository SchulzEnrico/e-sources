import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TS from './timeSheet';
import * as Sp from './sampleProject';
import { addProject } from './projects';
import { parseLesson } from './gpm';
import { DEVICE_FIELDS, parseWorkspace } from './storage';
import { PART_OF } from './transferParts';
import type { Workspace } from './types';

/** V187 (Doc „V187 – Zeiteinträge, Stundenzettel und Aktuelle Arbeit“, Option B mit S und L, Z1–Z23). */
const NOW = Date.parse('2026-11-29T09:00:00');
const withNote = (): Workspace => No.createNote(W.defaultWorkspace(), { title: 'Karte' }, { id: 'k', now: NOW }).ws;
const note = (ws: Workspace, id = 'k') => ws.notes!.find((n) => n.id === id)!;

describe('V187: Einträge einer Karte (Z2, Z3, Z9)', () => {
  it('hinzufügen, ändern, löschen, zurückholen – Ist bleibt die Summe', () => {
    let ws = TS.applyLog(withNote(), 'k', { k: 'add', e: { day: '2026-11-27', min: 90, src: 'hand' } }, NOW);
    ws = TS.applyLog(ws, 'k', { k: 'add', e: { day: '2026-11-28', min: 30, src: 'timer', person: 'p2' } }, NOW);
    expect(note(ws).effort?.actual).toBe(2);
    ws = TS.applyLog(ws, 'k', { k: 'edit', i: 0, e: { day: '2026-11-27', min: 60, src: 'hand' } }, NOW);
    expect(note(ws).effort?.actual).toBe(1.5);
    const gone = note(ws).timeLog![1];
    ws = TS.applyLog(ws, 'k', { k: 'remove', i: 1 }, NOW);
    expect(note(ws).timeLog).toHaveLength(1);
    ws = TS.applyLog(ws, 'k', { k: 'restore', i: 1, e: gone }, NOW);
    expect(note(ws).timeLog![1]).toEqual(gone);
    ws = TS.applyLog(TS.applyLog(ws, 'k', { k: 'remove', i: 0 }, NOW), 'k', { k: 'remove', i: 0 }, NOW);
    expect(note(ws).timeLog).toBeUndefined();
    expect(note(ws).effort).toBeUndefined();
  });
  it('Z9: alter Ist-Wert ohne Tag bleibt ein Eintrag „früher erfasst“', () => {
    const ws = No.updateNote(withNote(), 'k', { effort: { actual: 3 } });
    const out = TS.applyLog(ws, 'k', { k: 'add', e: { day: '2026-11-29', min: 30, src: 'timer' } }, NOW);
    expect(note(out).timeLog!.map((e) => e.day)).toEqual(['', '2026-11-29']);
    expect(note(out).effort?.actual).toBe(3.5);
  });
});

describe('V187: Stundenzettel (Z5, Z6, Z7, Z12)', () => {
  it('Woche Mo–So, KW nach ISO', () => {
    expect(TS.mondayOf('2026-11-29')).toBe('2026-11-23');
    expect(TS.isoWeek('2026-11-29')).toBe(48);
    expect(TS.isoWeek('2027-01-01')).toBe(53);
  });
  it('Zeilen je Karte und Person; Tippen legt die Differenz an; ohne Tag zählt nicht', () => {
    let ws = No.updateNote(withNote(), 'k', { effort: { actual: 1 } });
    ws = TS.applyLog(ws, 'k', { k: 'add', e: { day: '2026-11-24', min: 45, src: 'timer' } }, NOW);
    ws = TS.applyLog(ws, 'k', { k: 'add', e: { day: '2026-11-24', min: 20, src: 'hand', person: 'p2' } }, NOW);
    const me = TS.entryPerson(ws, { day: '', min: 1, src: 'hand' });
    let s = TS.sheetOf(ws, me, '2026-11-23');
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0].min[1]).toBe(45);
    expect(s.total).toBe(45);
    expect(TS.sheetOf(ws, 'p2', '2026-11-23').total).toBe(20);
    ws = TS.applyLog(ws, 'k', { k: 'cell', person: me, day: '2026-11-24', min: 60 }, NOW);
    expect(note(ws).timeLog!.at(-1)).toEqual({ day: '2026-11-24', min: 15, src: 'hand' });
    s = TS.sheetOf(ws, me, '2026-11-23');
    expect(s.rows[0].min[1]).toBe(60);
    expect(TS.sheetCsv(ws, s)).toContain('Karte;;0,00;1,00;');
  });
  it('V195 (Z5): nur dieses Projekt – Personen mit Buchungen, eigenes Profil zuerst', () => {
    let ws = withNote();
    ws = { ...ws, notes: ws.notes!.map((n) => (n.id === 'k' ? { ...n, project: 'pr1' } : n)) };
    ws = TS.applyLog(ws, 'k', { k: 'add', e: { day: '2026-11-24', min: 20, src: 'hand', person: 'p2' } }, NOW);
    const me = TS.entryPerson(ws, { day: '', min: 1, src: 'hand' });
    expect(TS.sheetPersons(ws, 'pr1')).toEqual([me, 'p2']);
    expect(TS.sheetPersons(ws, 'anderes')).toEqual([me]);
    expect(TS.sheetOf(ws, 'p2', '2026-11-23', { project: 'pr1' }).total).toBe(20);
    expect(TS.sheetOf(ws, 'p2', '2026-11-23', { project: 'anderes' }).rows).toHaveLength(0);
  });
  it('Z12: anwesend, gebucht, noch keiner Karte zugeordnet', () => {
    let ws = TS.applyLog(withNote(), 'k', { k: 'add', e: { day: '2026-11-24', min: 300, src: 'hand' } }, NOW);
    const me = TS.entryPerson(ws, { day: '', min: 1, src: 'hand' });
    ws = TS.applyClock(ws, { k: 'stamp', person: me, kind: 'in', at: '08:00', day: '2026-11-24' }, NOW);
    ws = TS.applyClock(ws, { k: 'stamp', person: me, kind: 'out', at: '16:30', day: '2026-11-24' }, NOW);
    const s = TS.sheetOf(ws, me, '2026-11-23');
    expect(s.present[1]).toBe(510);
    expect(s.open[1]).toBe(210);
    expect(s.present[0]).toBeNull();
  });
});

describe('V187: Stechuhr (Z10, Z11, Z20, Z21, Z22)', () => {
  const T = (hm: string) => Date.parse(`2026-11-29T${hm}:00`);
  it('Kommen · Pause · Weiter · Gehen in dieser Reihenfolge; Anwesenheit und Pause', () => {
    let ws = W.defaultWorkspace();
    ws = TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'in' }, T('08:00'));
    expect(TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'in' }, T('08:05'))).toBe(ws);
    ws = TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'pause' }, T('12:00'));
    expect(TS.clockState(TS.clockDay(ws, 'me', '2026-11-29'))).toBe('pause');
    ws = TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'back' }, T('12:30'));
    const c = TS.clockDay(ws, 'me', '2026-11-29')!;
    expect(TS.presence(c, T('14:00'))).toEqual({ work: 330, pause: 30 });
    expect(c.edits).toBeUndefined();
    ws = TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'out' }, T('17:00'));
    expect(TS.presence(TS.clockDay(ws, 'me', '2026-11-29')!)).toEqual({ work: 510, pause: 30 });
  });
  it('Z21: Hinweis nach ArbZG § 4 ab 6 h ohne 30 min Pause, ab 9 h ohne 45 min', () => {
    let ws = TS.applyClock(W.defaultWorkspace(), { k: 'stamp', person: 'me', kind: 'in' }, T('07:00'));
    const c = () => TS.clockDay(ws, 'me', '2026-11-29');
    expect(TS.arbzgHint(c(), T('12:59'))).toBeNull();
    expect(TS.arbzgHint(c(), T('13:01'))).toBe('6h');
    ws = TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'pause' }, T('13:10'));
    ws = TS.applyClock(ws, { k: 'stamp', person: 'me', kind: 'back' }, T('13:40'));
    expect(TS.arbzgHint(c(), T('16:00'))).toBeNull();
    expect(TS.arbzgHint(c(), T('16:45'))).toBe('9h');
  });
  it('Z20: nachträglich gestempelt oder geändert steht im Verlauf', () => {
    let ws = TS.applyClock(W.defaultWorkspace(), { k: 'stamp', person: 'me', kind: 'in', at: '08:15' }, T('09:00'));
    let c = TS.clockDay(ws, 'me', '2026-11-29')!;
    expect(c.stamps[0]).toEqual({ k: 'in', t: '08:15', edited: true });
    ws = TS.applyClock(ws, { k: 'edit', person: 'me', day: '2026-11-29', i: 0, t: '08:00' }, T('09:01'));
    ws = TS.applyClock(ws, { k: 'remove', person: 'me', day: '2026-11-29', i: 0 }, T('09:02'));
    c = TS.clockDay(ws, 'me', '2026-11-29')!;
    expect(c.edits!.map((e) => [e.from, e.to])).toEqual([[undefined, '08:15'], ['08:15', '08:00'], ['08:00', undefined]]);
    expect(TS.parseClock(JSON.parse(JSON.stringify(ws.clock)))).toEqual(ws.clock);
  });
  it('Z22: die Stechuhr gehört zum Gerät (kein Abgleich, geht nicht mit)', () => {
    expect(DEVICE_FIELDS).toContain('clock');
    expect(PART_OF.clock).toBe('device');
    const ws = TS.applyClock(W.defaultWorkspace(), { k: 'stamp', person: 'me', kind: 'in' }, T('08:00'));
    expect(parseWorkspace(JSON.parse(JSON.stringify(ws)))?.clock).toEqual(ws.clock);
  });
});

describe('V187: Lessons Learned und Erfahrungswert (Z15–Z19, Z23)', () => {
  const sample = () => Sp.addSampleProject(W.defaultWorkspace(), NOW);
  it('Z15/Z16: Auswertung Plan gegen Ist am abgeschlossenen ColorGentlemen', () => {
    const ws = sample();
    const pid = ws.projects![0].id;
    const d = TS.deviations(ws, pid);
    expect(d.rows.length).toBeGreaterThan(3);
    expect(d.total.plan).toBeGreaterThan(0);
    expect(d.phases.length).toBeGreaterThan(1);
    for (const r of d.rows) expect(r.big).toBe(Math.abs(r.dev) >= 2 && (r.pct === null || Math.abs(r.pct) >= 20));
  });
  it('Z17: übernommene Lesson mit Zahlen, die beim Laden bleiben', () => {
    const ws = sample();
    const r = TS.deviations(ws, ws.projects![0].id).rows[0];
    const l = TS.lessonOf(ws, r, 'l1');
    expect(l.kind).toBe('improve');
    expect(l.what).toContain('Plan');
    expect(parseLesson(JSON.parse(JSON.stringify(l)))?.actualH).toBe(r.actual);
  });
  it('Z18/Z19/Z23: ähnlicher Vorgang aus dem abgeschlossenen Projekt, übernehmen mit Faktor', () => {
    let ws = sample();
    const old = ws.notes!.find((n) => n.project === ws.projects![0].id && (n.effort?.actual ?? 0) > 0 && !n.milestone && !n.type && /[A-Za-zÄÖÜäöüß]{4,}/.test(TS.titleOf(n)))!;
    const word = TS.titleOf(old).split(/[^A-Za-zÄÖÜäöüß0-9]+/).find((w) => w.length >= 4)!;
    const p = addProject(ws, 'Neues Projekt', {}, NOW)!;
    ws = No.createNote(p.ws, { title: `${word} neu`, project: p.id }, { id: 'neu', now: NOW }).ws;
    const est = TS.estimatesFor(ws, 'neu');
    expect(est.length).toBeGreaterThan(0);
    expect(est[0].projectName).toBe(ws.projects![0].name);
    ws = TS.adoptEstimate(ws, 'neu', est[0], 1.5, NOW);
    expect(note(ws, 'neu').effort?.plan).toBe(Math.round(est[0].actual * 1.5 * 100) / 100);
    expect(note(ws, 'neu').text).toContain('Faktor 1,5');
    expect(TS.estimatesFor(ws, old.id)).toEqual([]);
  });
});

describe('V187: MS Project – Aktuelle Arbeit je Zuordnung und Tageswerte (Z8)', () => {
  it('Export schreibt ActualWork, ActualStart und TimephasedData Typ 2; der Import macht daraus Einträge', async () => {
    const M = await import('./mspdi');
    let ws = Sp.addSampleProject(W.defaultWorkspace(), 5, { open: true });
    const pid = Sp.SAMPLE_PROJECT;
    const n = ws.notes!.find((x) => x.project === pid && x.assignee && !x.milestone && !ws.notes!.some((c) => c.parent === x.id))!;
    ws = TS.applyLog(ws, n.id, { k: 'add', e: { day: '2021-01-12', min: 90, src: 'timer', person: n.assignee } }, NOW);
    ws = TS.applyLog(ws, n.id, { k: 'add', e: { day: '2021-01-13', min: 30, src: 'hand', person: n.assignee } }, NOW);
    const xml = M.exportMspdi(ws, pid, { today: '2021-01-15' });
    expect(xml).toContain('<TimephasedData><Type>2</Type>');
    expect(xml).toContain('<Start>2021-01-12T08:00:00</Start><Finish>2021-01-12T17:00:00</Finish><Unit>2</Unit><Value>PT1H30M0S</Value>');
    expect(xml).toContain('<ActualStart>2021-01-12T08:00:00</ActualStart>');
    const r = M.importMspdi(W.defaultWorkspace(), xml, { name: 'Rund.xml', now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const back = r.ws.notes!.find((x) => x.project === r.project && TS.titleOf(x) === TS.titleOf(n))!;
    const dated = back.timeLog!.filter((e) => e.day);
    expect(dated.map((e) => [e.day, e.min])).toEqual([['2021-01-12', 90], ['2021-01-13', 30]]);
    expect(dated.every((e) => e.person === back.assignee)).toBe(true);
    expect(back.effort?.actual).toBe(TS.titleOf(n) ? Math.round(back.timeLog!.reduce((s, e) => s + e.min, 0) / 60 * 100) / 100 : 0);
    const again = M.exportMspdi(r.ws, r.project, { today: '2021-01-15' });
    expect(tags(again, 'TimephasedData').length).toBe(tags(xml, 'TimephasedData').length);
  });
});
const tags = (xml: string, name: string) => [...xml.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'g'))].map((m) => m[1]);
