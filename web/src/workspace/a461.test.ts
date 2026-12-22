/** A461: beim Online-Prüfen von A460 gefunden – blasses Rad „New“, Tooltip über dem versetzten Pad */
import { describe, expect, it } from 'vitest';
import { cameToView } from './modeWheel';
const src = import.meta.glob(['../App.tsx', '../components/Overflow.tsx', '../components/ModeWheel.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const app = src['../App.tsx'];
const ovf = src['../components/Overflow.tsx'];
const wheel = src['../components/ModeWheel.tsx'];

describe('A461 Rad, das verborgen entstanden ist', () => {
  it('stellt sich nur neu, wenn es gerade sichtbar wird', () => {
    expect(cameToView(false, true)).toBe(true);
    expect(cameToView(true, true)).toBe(false);
    expect(cameToView(true, false)).toBe(false);
    expect(cameToView(false, false)).toBe(false);
  });
  it('setzt Band, Raste und Wölbung auf den geltenden Wert, aber nie mitten im Drehen', () => {
    const at = wheel.indexOf('cameToView(seen, now)');
    expect(at).toBeGreaterThan(0);
    const rule = wheel.slice(at, at + 260);
    expect(rule).toContain('if (!came || busy()) return;');
    expect(rule).toContain('b.scrollTop = targetNow.current * ROW;');
    expect(rule).toContain('setAt(targetNow.current);');
    expect(rule).toContain('curve();');
  });
});

describe('A461 Kein Tooltip über dem versetzten Pad (Lehre 350)', () => {
  it('der Fokus auf dem Reiter kommt ohne Tooltip', () => {
    const at = app.indexOf('const focusPadHead =');
    expect(app.slice(at, at + 330)).toContain('focusQuiet(tab)');
  });
  it('ebenso, wenn die Leiste den Fokus von selbst weitergibt (Vollbild, Versetzen)', () => {
    expect(ovf.match(/focusQuiet\(knobRef\.current, \{ preventScroll: true \}\)/g)).toHaveLength(2);
    expect(ovf).toContain('focusQuiet(el, { preventScroll: true })');
  });
});
