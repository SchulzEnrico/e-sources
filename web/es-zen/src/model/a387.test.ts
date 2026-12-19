/** A387 (Doc A361 Schritt 4 vorbereitet): Körperwerte als Text vom Kurzbefehl – lieber nichts als ein falscher Wert */
import { describe, expect, it } from 'vitest';
// A392: Zeiten mit Zeitzone rechnet ES-zen in Ortszeit um – die Erwartungen hier sind Berliner Zeit (auch im Lauf bei GitHub in UTC)
(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Europe/Berlin';
import { ROWS_MAX, VITALS_HASH, readPasted, readShortcut, textOfLink } from './vitalLink';
import sheet from '../ui/VitalScan.tsx?raw';
import app from '../App.tsx?raw';
import privacy from '../ui/Privacy.tsx?raw';
import * as G from './guide';

const T = '2026-12-18';
const rows = (text: string) => readShortcut(text, T).map(({ line: _l, ...f }) => f);

describe('A387 Werte vom Kurzbefehl', () => {
  it('liest das feste Format: Bezeichnung; Wert; Zeit – deutsch und ISO', () => {
    expect(rows('ES-zen Werte\nHerzfrequenz; 72; 18.12.2026 20:15')).toEqual([{ kind: 'puls', v: 72, day: T, time: '20:15' }]);
    expect(rows('Herzfrequenz;72 count/min;2026-12-18T07:05:00+01:00')).toEqual([{ kind: 'puls', v: 72, day: T, time: '07:05' }]);
    expect(rows('Gewicht\t81,4 kg\t18. Dezember 2026 um 07:00')).toEqual([{ kind: 'gewicht', v: 81.4, day: T, time: '07:00' }]);
    expect(rows('Atemfrequenz | 14 | gestern 03:10')).toEqual([{ kind: 'atem', v: 14, day: '2026-12-17', time: '03:10' }]);
  });
  it('rechnet Apple-Health-Einheiten um: 0,97 → 97 %, mmol/l → mg/dl, °F → °C, lb → kg', () => {
    expect(rows('Blutsauerstoff; 0,97; 18.12.2026 20:10')).toEqual([{ kind: 'spo2', v: 97, day: T, time: '20:10' }]);
    expect(rows('Blutsauerstoff; 96 %; 18.12.2026 20:10')).toEqual([{ kind: 'spo2', v: 96, day: T, time: '20:10' }]);
    expect(rows('Blutzucker; 5,4 mmol/L; 18.12.2026 07:00')).toEqual([{ kind: 'zucker', v: 97, day: T, time: '07:00' }]);
    expect(rows('Körpertemperatur; 98,6 °F; 18.12.2026 09:00')).toEqual([{ kind: 'temp', v: 37, day: T, time: '09:00' }]);
    expect(rows('Gewicht; 180 lb; 18.12.2026')).toEqual([{ kind: 'gewicht', v: 81.6, day: T }]);
  });
  it('setzt Blutdruck aus systolisch und diastolisch zur selben Zeit zusammen, einzelne Hälften nie', () => {
    expect(rows('Blutdruck systolisch; 128; 18.12.2026 08:00\nBlutdruck diastolisch; 82; 18.12.2026 08:00')).toEqual([{ kind: 'rr', v: 128, v2: 82, day: T, time: '08:00' }]);
    expect(rows('Blutdruck systolisch; 128; 18.12.2026 08:00\nBlutdruck diastolisch; 82; 18.12.2026 09:00')).toEqual([]);
    expect(rows('Blutdruck systolisch; 128; 18.12.2026 08:00')).toEqual([]);
    expect(rows('Blutdruck; 128/82 mmHg; 18.12.2026 08:00')).toEqual([{ kind: 'rr', v: 128, v2: 82, day: T, time: '08:00' }]);
  });
  it('mehrere Messungen desselben Werts bleiben getrennt, gleiche Zeilen nur einmal, nach Zeit sortiert', () => {
    const r = rows('Herzfrequenz; 80; 18.12.2026 12:00\nHerzfrequenz; 72; 18.12.2026 08:00\nHerzfrequenz; 72; 18.12.2026 08:00');
    expect(r).toEqual([{ kind: 'puls', v: 72, day: T, time: '08:00' }, { kind: 'puls', v: 80, day: T, time: '12:00' }]);
    const many = Array.from({ length: 80 }, (_, i) => `Herzfrequenz; ${60 + (i % 40)}; 18.12.2026 ${String(i % 24).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`).join('\n');
    expect(readShortcut(many, T).length).toBe(ROWS_MAX);
  });
  it('„Wann gemessen?“ nur, wenn es in der Bezeichnung steht (Ruheherzfrequenz), sonst leer', () => {
    expect(rows('Ruheherzfrequenz; 58; 18.12.2026')).toEqual([{ kind: 'puls', v: 58, day: T, when: 'in Ruhe' }]);
    expect(rows('Herzfrequenz; 58; 18.12.2026')[0]!.when).toBeUndefined();
  });
  it('liest nie Schnitte, Spannen, HRV, Zukunft, fremde Einheiten oder unmögliche Werte', () => {
    expect(rows('Herzfrequenz Durchschnitt; 64; 18.12.2026')).toEqual([]);
    expect(rows('Herzfrequenzvariabilität; 42 ms; 18.12.2026')).toEqual([]);
    expect(rows('Herzfrequenz; 58–112; 18.12.2026')).toEqual([]);
    expect(rows('Herzfrequenz; 72; 19.12.2026 08:00')).toEqual([]);
    expect(rows('Herzfrequenz; 72; 2027-01-02T08:00')).toEqual([]);
    expect(rows('Blutsauerstoff; 97 ms; 18.12.2026')).toEqual([]);
    expect(rows('Herzfrequenz; 400; 18.12.2026')).toEqual([]);
    expect(rows('Gewicht; 81 st; 18.12.2026')).toEqual([]);
    expect(rows('Schritte; 8000; 18.12.2026')).toEqual([]);
  });
  it('Link #werte=…: Text aus der Adresse, kaputte oder fremde Links nicht', () => {
    const text = 'Herzfrequenz; 72; 18.12.2026 20:15';
    expect(textOfLink(`https://schulzenrico.github.io/e-sources/es-zen/#${VITALS_HASH}=${encodeURIComponent(text)}`)).toBe(text);
    expect(textOfLink('#werte=Herzfrequenz%3B+72')).toBe('Herzfrequenz; 72');
    expect(textOfLink('#werte=%E0%A4%A')).toBeNull();
    expect(textOfLink('#kachel=abc')).toBeNull();
  });
  it('eingefügter Text: erst das feste Format, sonst wie ein Bild gelesen (aus Apple Health kopiert)', () => {
    expect(readPasted('#werte=Herzfrequenz%3B%2072%3B%2018.12.2026%2020%3A15', T)).toMatchObject({ strict: true, found: [{ kind: 'puls', v: 72, time: '20:15' }] });
    expect(readPasted('Herzfrequenz\n72 SPM\n14:32', T)).toMatchObject({ strict: false, found: [{ kind: 'puls', v: 72, time: '14:32' }] });
    expect(readPasted('Einkaufsliste; Milch; Brot', T).found).toEqual([]);
  });
  it('Oberfläche: nichts von selbst eintragen, Adresse sofort leeren, Hilfe und Datenschutz', () => {
    expect(sheet).toMatch(/history\.replaceState/);
    expect(sheet).toMatch(/navigator\.clipboard\.readText/);
    expect(sheet).not.toMatch(/putVital[^]*useEffect\(\(\) => \{ if \(props\.seed\)/); // der Link füllt nur die Zeilen
    expect(app).toMatch(/kind: 'vitscan', seed: vitLink/);
    expect(app).toMatch(/vitLink && !profile && <VitalLinkSheet/);
    expect(privacy).toMatch(/Kurzbefehl/);
    for (const id of ['ko-scan-short', 'ko-link-app']) expect(G.topicOf(id)).toBeTruthy();
    expect(G.PLACES['Werte vom Kurzbefehl']).toBeTruthy();
  });
});
