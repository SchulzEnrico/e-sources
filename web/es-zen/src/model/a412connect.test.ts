/** A412 (Doc A412 V1–V8): QR-Code zum Verbinden */
import { describe, expect, it } from 'vitest';
import * as C from './connect';
import { makeSecret } from './cipher';

describe('A412 Code zum Verbinden', () => {
  it('Schlüssel nur verschlüsselt, mit Kennwort wieder lesbar', async () => {
    const s = await makeSecret('drei vier Wörter', undefined, 1000);
    const pay = await C.sealToken(s, 'ghp_geheim123');
    expect(pay).not.toMatch(/ghp_/);
    const link = C.linkOf(pay, 'https://schulzenrico.github.io/e-sources/es-zen/?gast');
    expect(link).toMatch(/#verbinden=/);
    expect(link).not.toMatch(/\?gast/);
    const r = C.readConnect(link);
    expect(r.kind).toBe('connect');
    expect(await C.openToken((r as { payload: string }).payload, 'drei vier Wörter')).toBe('ghp_geheim123');
    expect(await C.openToken((r as { payload: string }).payload, 'falsch')).toBeNull();
  });
  it('Gast-QR-Code wird nie als Code zum Verbinden genommen (V8)', () => {
    expect(C.readConnect('https://schulzenrico.github.io/e-sources/es-zen/?gast').kind).toBe('guest');
    expect(C.readConnect('Hallo').kind).toBe('other');
    expect(C.GUEST_NOT_CONNECT).toMatch(/Gäste/);
  });
});

import sync from '../ui/SyncSheet.tsx?raw';
import scan from '../ui/LiveScan.tsx?raw';
import * as GD from './guide';
describe('A412 Oberfläche Verbinden', () => {
  it('Gast-Code ist zu, solange der Code zum Verbinden offen ist', () => {
    expect(sync).toMatch(/\{!qrOpen && <GuestQr \/>\}/);
    expect(sync).toMatch(/Code zum Verbinden – nur für deine eigenen Geräte/);
  });
  it('am neuen Gerät: Scannen zuerst, ohne Kamera Link einfügen', () => {
    const st = sync.indexOf('<ConnectStart onPay={setPay} />'); const one = sync.indexOf('Schritt 1 von 2: Verbinden');
    expect(st).toBeGreaterThan(0); expect(one).toBeGreaterThan(st);
    expect(sync).toMatch(/Verbindungs-Link einfügen/);
  });
  it('Scanner lehnt den Gast-Code ab', () => { expect(scan).toMatch(/r\.kind === 'guest' \? GUEST_NOT_CONNECT/); });
  it('Hilfe kennt beide Wege', () => { expect(GD.topicOf('sy-qr')?.how).toMatch(/Verbindungs-Link/); expect(GD.topicOf('sy-scan')?.what).toMatch(/Gäste/); });
});

import * as SF from './safe';
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage ??= { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), clear: () => mem.clear() };
describe('A412 V6 einmal fragen', () => {
  const p = { id: 'x1', created: Date.parse('2026-12-01'), entries: [1] };
  it('erst nach 7 Tagen, nie mit Abgleich, nie nach Sichern oder Antwort', () => {
    localStorage.clear();
    expect(SF.askSafe(p, false, Date.parse('2026-12-05'))).toBe(false);
    expect(SF.askSafe(p, true, Date.parse('2026-12-20'))).toBe(false);
    expect(SF.askSafe(p, false, Date.parse('2026-12-20'))).toBe(true);
    SF.markSaved('x1'); expect(SF.askSafe(p, false, Date.parse('2026-12-20'))).toBe(false);
    localStorage.clear(); SF.markAsked('x1'); expect(SF.askSafe(p, false, Date.parse('2026-12-20'))).toBe(false);
  });
});

import * as GU from './guest';
describe('A412 Gast länger (Enrico 11:32)', () => {
  it('bis zu einem Arbeitstag ohne Eingabe', () => {
    expect(GU.MINUTES).toContain(60); expect(Math.max(...GU.MINUTES)).toBe(600);
    expect(GU.minutesName(60)).toBe('1 Stunde'); expect(GU.minutesName(240)).toBe('4 Stunden'); expect(GU.minutesName(600)).toMatch(/Arbeitstag/); expect(GU.minutesName(15)).toBe('15 Minuten');
  });
});
