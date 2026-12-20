/** A388 (Doc A361 Schritt 4 am iPhone eingerichtet): Werte aus Health – Knopf ganz vorn, Kurzbefehl aus ES-zen starten, Doppelte erkennen */
import { describe, expect, it } from 'vitest';
// A392: Zeiten mit Zeitzone rechnet ES-zen in Ortszeit um – die Erwartungen hier sind Berliner Zeit (auch im Lauf bei GitHub in UTC)
(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Europe/Berlin';
import { PENDING_KEY, PENDING_MS, ROWS_MAX, SHORTCUT_NAME, knownIn, markPending, readShortcut, shortcutUrl, takePending } from './vitalLink';
import sheet from '../ui/VitalScan.tsx?raw';
import app from '../App.tsx?raw';
import body from '../ui/Body.tsx?raw';
import * as G from './guide';

const T = '2026-12-19';
const mem = () => { const m = new Map<string, string>(); return { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => void m.set(k, v), remove: (k: string) => void m.delete(k), m }; };

describe('A388 Werte aus Health', () => {
  it('liest genau das, was der Kurzbefehl „ES-zen Werte“ am 19.12. geliefert hat (ISO, Ruhe, Blutsauerstoff 0,97)', () => {
    const t = 'Herzfrequenz; 106; 2026-12-19T08:15:26+01:00\nRuheherzfrequenz; 61; 2026-12-18T07:00:00+01:00\nBlutsauerstoff; 0.97; 2026-12-19T09:40:00+01:00';
    expect(readShortcut(t, T).map(({ line: _l, ...f }) => f)).toEqual([
      { kind: 'puls', v: 61, day: '2026-12-18', time: '07:00', when: 'in Ruhe' },
      { kind: 'puls', v: 106, day: T, time: '08:15' },
      { kind: 'spo2', v: 97, day: T, time: '09:40' },
    ]);
  });
  it('bei mehr als ROWS_MAX Messungen bleiben die neuesten', () => {
    const many = Array.from({ length: 70 }, (_, i) => `Herzfrequenz; 70; 2026-12-${String(10 + Math.floor(i / 10)).padStart(2, '0')}T${String(i % 10).padStart(2, '0')}:00:00+01:00`).join('\n');
    const r = readShortcut(many, T);
    expect(r.length).toBe(ROWS_MAX);
    expect(r.at(-1)).toMatchObject({ day: '2026-12-16', time: '09:00' });
    expect(r[0]).toMatchObject({ day: '2026-12-12', time: '00:00' });
  });
  it('erkennt schon Eingetragenes (Art, Tag, Uhrzeit, Wert) – anderes bleibt neu', () => {
    const vit = [{ kind: 'puls', day: T, time: '08:15', v: 106 }, { kind: 'rr', day: T, time: '07:00', v: 128, v2: 82 }];
    const w = [{ day: T, kg: 81.4 }];
    expect(knownIn(vit, w, { kind: 'puls', v: 106, day: T, time: '08:15', line: '' })).toBe(true);
    expect(knownIn(vit, w, { kind: 'puls', v: 106, day: T, time: '08:16', line: '' })).toBe(false);
    expect(knownIn(vit, w, { kind: 'puls', v: 105, day: T, time: '08:15', line: '' })).toBe(false);
    expect(knownIn(vit, w, { kind: 'spo2', v: 106, day: T, time: '08:15', line: '' })).toBe(false);
    expect(knownIn(vit, w, { kind: 'rr', v: 128, v2: 82, day: T, time: '07:00', line: '' })).toBe(true);
    expect(knownIn(vit, w, { kind: 'rr', v: 128, v2: 85, day: T, time: '07:00', line: '' })).toBe(false);
    expect(knownIn(vit, w, { kind: 'gewicht', v: 81.4, day: T, line: '' })).toBe(true);
  });
  it('startet den Kurzbefehl über seinen Namen und merkt sich das höchstens 10 Minuten', () => {
    expect(SHORTCUT_NAME).toBe('ES-zen-Werte'); // A413: wie die Datei ES-zen-Werte.shortcut
    expect(shortcutUrl()).toBe('shortcuts://run-shortcut?name=ES-zen-Werte');
    const st = mem(); markPending(1000, st);
    expect(st.m.get(PENDING_KEY)).toBe('1000');
    expect(takePending(1000 + 60_000, st)).toBe(true);
    expect(takePending(1000 + 60_000, st)).toBe(false); // nur einmal
    markPending(1000, st); expect(takePending(1000 + PENDING_MS + 1, st)).toBe(false);
    expect(st.m.has(PENDING_KEY)).toBe(false);
    expect(takePending(5, null)).toBe(false);
  });
  it('Oberfläche: Knopf ganz vorn, gleiche Ebene wie „Werte aus Bild“, nicht mehr darin; schon Eingetragenes nicht vorgewählt', () => {
    // A395 (Enrico 16:39): „Werte aus Health“ ganz oben im Menü am Avatar
    expect(app).toContain("kind === 'health' ? { kind: 'vitscan', health: true }");
    expect(app).toMatch(/takePending\(Date\.now\(\)\)\) setOpen\(\{ kind: 'vitscan', health: true, back: true \}\)/);
    expect(body).toMatch(/onHealth && <button[^]*Werte aus Health[^]*onScan && <button/);
    expect(sheet).toMatch(/on: !known, known/);
    expect(sheet).toMatch(/schon eingetragen/);
    expect(sheet).toMatch(/props\.health \? \(/); // Einfügen nur im Fenster „Werte aus Health“
    for (const id of ['ko-health', 'top-health', 'ko-health-get', 'ko-scan-short', 'ko-scan-list']) expect(G.topicOf(id)).toBeTruthy();
    expect(G.PLACES['Werte aus Health']).toBeTruthy();
  });
});
