import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import * as R from './soll';
import { mixOf, mixUses } from './habitRate';
import { fromCells, mergeCells, toCells } from './merge';
import { outFile } from './folderData';
import * as H from './habits';

const T = '2026-12-18';
const make = (o: Partial<D.Profile> = {}) => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); const s = D.editProfile(s0, s0.active!, (p) => ({ ...p, ...o })); return { s, p: D.activeProfile(s)! }; };
const med = (o: Partial<M.Med> = {}): M.Med => ({ id: 'm1', name: 'Ramipril', strength: '5 mg', dose: '1 Tablette', times: ['08:00', '20:00'], from: '2026-12-01', created: 10, ...o });

describe('A375 Medikamente (Doc A374, M1–M11)', () => {
  it('M1: ohne eigene Einwilligung wird nichts gespeichert, Zurücknehmen löscht nur diesen Bereich', () => {
    const { p } = make({ aims: { trinken: 1500 } });
    expect(M.putMed(p, med()).meds).toBeUndefined();
    const a = M.putMed(M.agreeMeds(p), med()); expect(M.medsOf(a)).toHaveLength(1);
    const w = M.wipeMeds(a, true); expect(w.meds).toEqual({ wiped: expect.any(Number) }); expect(w.aims).toEqual({ trinken: 1500 });
    expect(D.cleanProfile({ ...a, meds: { ...a.meds, ok: undefined } })!.meds).toBeUndefined();
  });
  it('M3/M5: fällige Einnahmen je Uhrzeit, Wochentage, bei Bedarf darunter; Abhaken und zurücknehmen', () => {
    let { p } = make(); p = M.agreeMeds(p);
    p = M.putMed(p, med()); p = M.putMed(p, med({ id: 'm2', name: 'Vitamin D', times: ['09:00'], days: [1, 3, 5] })); p = M.putMed(p, med({ id: 'm3', name: 'Ibuprofen', need: true, times: [] }));
    expect(M.weekday(T)).toBe(5); // Freitag
    expect(M.dueOf(p, T).map((r) => `${r.med.name} ${r.slot ?? 'Bedarf'}`)).toEqual(['Ramipril 08:00', 'Vitamin D 09:00', 'Ramipril 20:00', 'Ibuprofen Bedarf']);
    expect(M.dueOf(p, '2026-12-19').some((r) => r.med.name === 'Vitamin D')).toBe(false);
    p = M.takeMed(p, { id: 't1', med: 'm1', day: T, time: '08:05', slot: '08:00', created: 20 });
    expect(M.dueOf(p, T)[0]!.take?.time).toBe('08:05');
    p = M.untake(p, 't1'); expect(M.dueOf(p, T)[0]!.take).toBeUndefined();
    expect(M.NOT_TICKED).not.toMatch(/verpasst|nachholen|nimm/i);
  });
  it('M7: an x von y Tagen abgehakt, nur Tage mit Plan', () => {
    let { p } = make(); p = M.agreeMeds(p); p = M.putMed(p, med({ times: ['08:00'], from: '2026-12-16' }));
    p = M.takeMed(p, { id: 't1', med: 'm1', day: '2026-12-16', time: '08:00', slot: '08:00', created: 20 });
    p = M.takeMed(p, { id: 't2', med: 'm1', day: '2026-12-18', time: '08:00', slot: '08:00', created: 21 });
    expect(M.ticked(p, M.medOf(p, 'm1')!, ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'])).toEqual({ x: 2, y: 3 });
  });
  it('M11: neue Verordnung einer anderen Praxis – alter Stand im Verlauf, Widerspruch bis „Geklärt“', () => {
    let { p } = make(); p = M.agreeMeds(p); p = M.putPraxis(M.putPraxis(p, { id: 'a', name: 'Dr. A', fach: 'Hausarzt', created: 1 }), { id: 'b', name: 'Dr. B', created: 2 });
    p = M.putMed(p, med({ praxis: 'a' }));
    p = M.putMed(p, med({ praxis: 'a', note: 'mit Essen' })); expect(M.medOf(p, 'm1')!.was).toBeUndefined(); // Korrektur
    p = M.putMed(p, med({ praxis: 'b', strength: '10 mg', from: '2026-12-15' }));
    const m = M.medOf(p, 'm1')!; expect(m.was).toEqual([expect.objectContaining({ strength: '5 mg', praxis: 'a', until: '2026-12-14' })]);
    expect(M.medClash(m)).toMatchObject({ old: { praxis: 'a' }, now: { praxis: 'b' } });
    expect(M.praxisName(p, 'a')).toBe('Dr. A (Hausarzt)');
    expect(M.medClash(M.medOf(M.clearMed(p, 'm1'), 'm1')!)).toBeNull();
  });
  it('M11 auch für „Ärztlich festgelegt“ bei den Ringen', () => {
    let { p } = make(); p = R.setArzt(p, 'trinken', { v: 2000, day: '2026-12-01', praxis: 'a' });
    p = R.renewArzt(p, 'trinken', { v: 1500, max: true, day: T, praxis: 'b' });
    const a = p.soll!.arzt!.trinken!; expect(a.v).toBe(1500); expect(a.was).toEqual([expect.objectContaining({ v: 2000, praxis: 'a', until: '2026-12-17' })]);
    expect(R.arztClash(a)).not.toBeNull(); expect(R.sollOf(p, 'trinken')).toMatchObject({ v: 1500, from: 'arzt' });
    expect(D.cleanProfile(p)!.soll!.arzt!.trinken!.was).toHaveLength(1);
  });
  it('M10: Empfehlung ohne Zahl gilt nur von seit bis bis', () => {
    let { p } = make(); p = M.putRat(p, { id: 'r', text: '2 Wochen kein Sport', from: '2026-12-10', to: '2026-12-23', created: 1 });
    expect(M.ratsOn(p, T)).toHaveLength(1); expect(M.ratsOn(p, '2026-12-24')).toHaveLength(0);
    expect(D.cleanProfile(p)!.rats).toHaveLength(1);
  });
  it('M6: Warnung beim Mischen liest abgehakte Schlafmittel', () => {
    let { s, p } = make(); p = M.agreeMeds(p); p = M.putMed(p, med({ group: 'benzo', name: 'Zopiclon', times: ['22:00'] })); p = M.putMed(p, med({ id: 'm2', group: 'opi', name: 'Tilidin', need: true, times: [] }));
    p = M.takeMed(p, { id: 't1', med: 'm1', day: T, time: '22:00', slot: '22:00', created: 30 }); p = M.takeMed(p, { id: 't2', med: 'm2', day: T, time: '12:00', created: 31 });
    expect(mixOf(mixUses(s, p), T)).toMatchObject({ rx: true });
  });
  it('M4: Kalender-Datei mit Wiederholung und Erinnerung', () => {
    const t = M.icsOf([med({ days: [1, 3] })], T, new Date(Date.UTC(2026, 11, 18, 8)));
    expect(t).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE'); expect(t).toContain('DTSTART:20261218T080000'); expect(t.match(/BEGIN:VEVENT/g)).toHaveLength(2); expect(t).toContain('TRIGGER:PT0M');
  });
  it('Abgleich: Stück für Stück zusammengeführt, nie in den Ordner', () => {
    let { s, p } = make(); p = M.agreeMeds(p); p = M.putMed(p, med()); p = M.putPraxis(p, { id: 'a', name: 'Dr. A', created: 1 });
    const a = M.takeMed(p, { id: 't1', med: 'm1', day: T, time: '08:00', slot: '08:00', created: 40 });
    const b = M.takeMed(p, { id: 't2', med: 'm1', day: T, time: '20:00', slot: '20:00', created: 41 });
    const marks = Object.fromEntries([...toCells(p, [])].map(([k]) => [k, 'x']));
    const c = fromCells(p, mergeCells(toCells(a, []), toCells(b, []), marks, 1, 2)).profile;
    expect(M.takesOn(c, T).map((x) => x.id).sort()).toEqual(['t1', 't2']);
    expect(outFile({ ...s, profiles: [a] }, a, true).text).not.toMatch(/Ramipril/);
  });
  it('Kleine Tagesringe (Enrico 09:04): Essen, Trinken, Schlaf, Bewegung; Alkohol erst ab 80 % der Grenze', () => {
    const bier = (id: string, ml: number, vol: number): H.Habit => ({ id, day: T, time: '20:00', group: 'alk', name: 'Bier', n: 1, ml, vol, created: 50 });
    let { s, p } = make(); p = H.agree(p);
    const at = (q: D.Profile) => R.dayRingsOf(s, q, T, T);
    expect(at(p).free).toEqual(['kcal']); // A393 (E5): Rad ab Werk „Energie“ – ohne Grunddaten der Platzhalter „Energieziel einrichten“
    expect(at({ ...p, energy: { count: true } }).free).toEqual([]); // A403: kein Platzhalter Mahlzeiten mehr
    const a = H.putHabit(p, bier('b1', 500, 5)); expect(at(a).rings.some((r) => r.id === 'alk')).toBe(false); // 20 g von 27 g = 74 %
    const b = H.putHabit(p, bier('b1', 500, 5.5)); expect(at(b).rings.find((r) => r.id === 'alk')?.look).toBe('unterwegs'); // 22 g = 81 %
    expect(R.dayRingsOf(s, { ...b, soll: { off: true } }, T, T)).toEqual({ rings: [], free: [] });
  });
});
