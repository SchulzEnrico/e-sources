/** A496 (F-80): Direkt nach dem Start stand bei „Tägliche Sicherung“ 15 Sekunden lang „Noch keine“, obwohl es welche gab. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Workspace } from './types';

const datei = { name: 'E-Sources 2026-12-24 02-26.zip', groesse: 1_500_000, zeit: new Date(2026, 11, 24, 2, 26).getTime() };
async function starte(sicherungen: () => Promise<unknown>) {
  vi.resetModules();
  const beginnen = vi.fn(async () => 1);
  const w: Record<string, unknown> = { esApp: { sicherungen, sicherungBeginnen: beginnen }, setTimeout, clearTimeout, setInterval, clearInterval, location: { search: '' } };
  w.self = w.top = w;
  vi.stubGlobal('window', w);
  const m = await import('./dailyBackup');
  expect(m.dailyNow().known).toBe(false); // vor dem Nachsehen
  const stop = m.watchDaily(() => ({ ws: { notes: [] } as unknown as Workspace, device: 'Mac', changedAt: 0 }));
  return { m, stop, beginnen };
}

describe('A496 „Tägliche Sicherung“ nennt die letzte sofort', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 24, 13, 0) }));
  afterEach(() => (vi.useRealTimers(), vi.unstubAllGlobals()));

  it('sofort nachsehen, gesichert wird dabei noch nicht', async () => {
    const lesen = vi.fn(async () => [datei]);
    const { m, stop, beginnen } = await starte(lesen);
    await vi.advanceTimersByTimeAsync(0);
    expect(m.dailyNow()).toMatchObject({ last: datei, known: true, error: null });
    expect(lesen).toHaveBeenCalledTimes(1);
    expect(beginnen).not.toHaveBeenCalled();
    stop();
  });
  it('geht das Lesen nicht, steht nie „Noch keine“ da; der Grund kommt nach 15 s', async () => {
    const { m, stop } = await starte(async () => { throw new Error('kein Zugriff'); });
    await vi.advanceTimersByTimeAsync(0);
    expect(m.dailyNow()).toMatchObject({ known: false, error: null });
    await vi.advanceTimersByTimeAsync(15_000);
    expect(m.dailyNow()).toMatchObject({ known: false, error: 'kein Zugriff' });
    stop();
  });
  it('das Menü sagt „Noch keine“ erst, wenn nachgesehen wurde', () => {
    expect(readFileSync('src/App.tsx', 'utf8')).toContain('daily.known ? FULL_BACKUP_TEXT.dailyNone : FULL_BACKUP_TEXT.dailyLooking');
  });
});
