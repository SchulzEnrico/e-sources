/** A460: beim Online-Prüfen von A459 gefunden – Pad versetzen aus der offenen Leiste, Tooltip über dem neuen Pad */
import { describe, expect, it } from 'vitest';
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { ovfMoved } from './escLayer';
const src = import.meta.glob(['../App.tsx', '../components/Overflow.tsx', '../components/Tooltip.tsx'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const app = src['../App.tsx'];
const ovf = src['../components/Overflow.tsx'];
const tip = src['../components/Tooltip.tsx'];

const at = { left: 190, top: 48, width: 252 };

describe('A460 Offene Leiste und versetztes Pad', () => {
  it('merkt, wenn das Pad gewandert oder anders breit ist', () => {
    expect(ovfMoved(at, { left: 366, top: 474, width: 350 })).toBe(true);
    expect(ovfMoved(at, { ...at, left: 366 })).toBe(true);
    expect(ovfMoved(at, { ...at, top: 474 })).toBe(true);
    expect(ovfMoved(at, { ...at, width: 700 })).toBe(true);
  });
  it('Stillstand und Rundungen lassen die Leiste offen', () => {
    expect(ovfMoved(at, at)).toBe(false);
    expect(ovfMoved(at, { left: 190.4, top: 47.6, width: 253 })).toBe(false);
  });
  it('die Leiste fragt danach, solange sie offen ist', () => {
    expect(ovf).toContain('ovfMoved(base, now)');
  });
  it('beim Zuklappen geht der Fokus sofort auf „»“ – sonst setzt ihn die Fokus-Wache auf „Pad schließen“', () => {
    const shut = ovf.indexOf('flushSync(() => setOpen(false))');
    expect(shut).toBeGreaterThan(0);
    expect(ovf.slice(shut, shut + 300)).toContain('focusQuiet(knobRef.current');
  });
  it('wird die Leiste knapp oder wieder breit, wandert der Fokus mit – ohne Umweg über die Seite', () => {
    expect(ovf).toMatch(/useLayoutEffect\(\(\) => \{\s*const a = document\.activeElement[^]*?backTo\.current = a;[^]*?\}, \[tight\]\);/);
  });
  it('nach dem Versetzen geht der Fokus auf den Reiter, nie auf den Kopf (er nimmt keinen an)', () => {
    const move = app.slice(app.indexOf('const movePadTo ='), app.indexOf('/** NewSlot (L3'));
    expect(move).toContain('focusPadHead(id)');
    expect(app).not.toMatch(/focusShown\([^\n]*\.pad__head`/);
  });
});

describe('A460 Aufgeklappte Portal-Leiste', () => {
  it('ist kein Container – sonst ist sie nur so breit wie ihr Innenabstand', () => {
    const css = readFileSync('src/App.css', 'utf8');
    const at = css.indexOf('\n.is-ovf-open {\n');
    expect(at).toBeGreaterThan(0);
    const rule = css.slice(at, css.indexOf('\n}', at));
    expect(rule).toContain('width: max-content !important;');
    expect(rule).toContain('container-type: normal !important;');
  });
});

describe('A460 Kein Tooltip über dem neuen Pad (Lehre 350)', () => {
  it('Meldungen am Pad setzen den Fokus ohne Tooltip', () => {
    const say = app.slice(app.indexOf('const notifyAtPad ='), app.indexOf('const notifyAtPad =') + 900);
    expect(say).toContain('focusQuiet(');
    expect(tip).toContain('if (quiet && e.target === quiet) return;');
  });
});
