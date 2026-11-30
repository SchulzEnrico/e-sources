import { describe, expect, it } from 'vitest';
import { FIT_FALLBACK, FIT_MAX, FIT_MIN, fitDayWidth, fitLook } from './ganttFit';

describe('Gantt „Ganzes Projekt“ (V220)', () => {
  it('passt die Zeitachse in die freie Breite', () => {
    // Beispielprojekt: rund 233 Kalendertage, auf 5120 px etwa 2280 px frei
    const w = fitDayWidth(2280, 233);
    expect(w).toBeGreaterThan(9.7);
    expect(w * 233).toBeLessThanOrEqual(2280);
  });
  it('bleibt in vernünftigen Grenzen', () => {
    expect(fitDayWidth(100, 5000)).toBe(FIT_MIN);
    expect(fitDayWidth(4000, 10)).toBe(FIT_MAX);
  });
  it('ohne Messung wie „Wochen“', () => {
    expect(fitDayWidth(0, 200)).toBe(FIT_FALLBACK);
    expect(fitDayWidth(800, 0)).toBe(FIT_FALLBACK);
  });
  it('wählt die Beschriftung nach der Tagesbreite', () => {
    expect(fitLook(30)).toBe('day');
    expect(fitLook(9)).toBe('week');
    expect(fitLook(2.6)).toBe('month');
  });
});
