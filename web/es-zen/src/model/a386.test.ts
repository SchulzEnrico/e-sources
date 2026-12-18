/** A386 (Doc A361 Schritt 3, K8): Körperwerte aus Screenshot oder Foto – lieber nichts als ein falscher Wert */
import { describe, expect, it } from 'vitest';
import { dayIn, readVitals, timeIn } from './vitalRead';
import sheet from '../ui/VitalScan.tsx?raw';
import body from '../ui/Body.tsx?raw';
import privacy from '../ui/Privacy.tsx?raw';
import * as G from './guide';

const T = '2026-12-18';
const one = (text: string) => readVitals([text], T).map(({ line: _l, ...f }) => f);

describe('A386 Werte aus Bild', () => {
  it('liest Apple Health: Wort, Wert und Uhrzeit auf mehreren Zeilen', () => {
    expect(one('Herzfrequenz\n72 SPM\n14:32')).toEqual([{ kind: 'puls', v: 72, time: '14:32' }]);
    expect(one('Blutsauerstoff\n97 %\nGestern, 23:10')).toEqual([{ kind: 'spo2', v: 97, time: '23:10', day: '2026-12-17' }]);
    expect(one('Atemfrequenz\n15 Atemzüge/Min.\nim Schlaf')).toEqual([{ kind: 'atem', v: 15, when: 'nachts' }]);
    expect(one('Ruhepuls\n58 S/min')).toEqual([{ kind: 'puls', v: 58, when: 'in Ruhe' }]);
  });
  it('liest Messgeräte: Blutdruck mit SYS/DIA/PUL oder 128/82 mmHg, Temperatur, Blutzucker, Waage', () => {
    expect(one('SYS mmHg 128\nDIA mmHg 82\nPUL /min 67')).toEqual([{ kind: 'rr', v: 128, v2: 82 }, { kind: 'puls', v: 67 }]);
    expect(one('Blutdruck\n128/82 mmHg\n18.12.2026 07:45')).toEqual([{ kind: 'rr', v: 128, v2: 82, day: T, time: '07:45' }]);
    expect(one('36,8 °C')).toEqual([{ kind: 'temp', v: 36.8 }]);
    expect(one('Blutzucker nüchtern\n5,4 mmol/L')).toEqual([{ kind: 'zucker', v: 97, when: 'nüchtern' }]);
    expect(one('98 mg/dL')).toEqual([{ kind: 'zucker', v: 98 }]);
    expect(one('Gewicht\n72,4 kg')).toEqual([{ kind: 'gewicht', v: 72.4 }]);
  });
  it('liest nie Spannen, Schnitte, Ziele, Akku oder Laborwerte als Messwert', () => {
    expect(one('Herzfrequenz\nBEREICH\n58–112 SPM')).toEqual([]);
    expect(one('Durchschnitt 64 SPM')).toEqual([]);
    expect(one('Herzfrequenz\nMin. 58 SPM\nMax 112 SPM')).toEqual([]);
    expect(one('Akku 85 %\n14:32')).toEqual([]);
    expect(one('Cholesterin 190 mg/dl\nGlukose 92 mg/dl')).toEqual([{ kind: 'zucker', v: 92 }]);
    expect(one('Cholesterin 190 mg/dl')).toEqual([]);
    expect(one('Muskelmasse 33,1 kg')).toEqual([]);
    expect(one('Herzfrequenz\n500 SPM')).toEqual([]); // unmöglich
    expect(one('Herzfrequenz\n18. Dez. 2026')).toEqual([]); // Datum ist kein Puls
  });
  it('liest Blutdruck nicht doppelt als Puls und zwei Durchgänge nicht doppelt', () => {
    expect(readVitals(['Blutdruck 128/82 mmHg', 'Blutdruck\n128/82 mmHg'], T).map((f) => f.kind)).toEqual(['rr']);
  });
  it('Datum und Uhrzeit nur, wenn sie dastehen; nie in der Zukunft', () => {
    expect(dayIn('18. Dez. 2026', T)).toBe(T);
    expect(dayIn('24.12.', T)).toBe('2025-12-24');
    expect(dayIn('heute', T)).toBe(T);
    expect(dayIn('72 SPM', T)).toBeUndefined();
    expect(timeIn('14:32')).toBe('14:32');
    expect(timeIn('36.8')).toBeUndefined();
  });
  it('Fenster: Vorschlag zum Prüfen, Foto bleibt auf dem Gerät, Gewicht und Werte über die vorhandenen Wege', () => {
    expect(sheet).toMatch(/bitte prüfen/);
    expect(sheet).toMatch(/readTexts/);
    expect(sheet).not.toMatch(/localStorage|keep\(|fetch\(/);
    expect(sheet).toMatch(/V\.putVital/);
    expect(sheet).toMatch(/D\.setWeight/);
    expect(body).toMatch(/Werte aus Bild/);
    expect(privacy).toMatch(/Messgerät/);
    expect(G.PLACES['Werte aus Bild']).toBeTruthy();
    expect(G.TOURS['p:tag']).toContain('ko-scan');
  });
});
