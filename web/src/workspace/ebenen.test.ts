import { describe, expect, it } from 'vitest';

// V181 (Browser-Prüfung Tour mit Bild): Beim Tour-Schritt „Adresse“ klappte die Portal-Kopfleiste schwebend auf und hob
// Desk und Portal auf Ebene 1190 (.ovf-top) – die Tour (Ebene 90) lag unsichtbar darunter, „Weiter“ war nicht erreichbar.
// Wächter: Die Tour liegt über allen schwebenden Leisten und ihren Menüs.

/** z-index einer einfachen Regel `<sel> { … z-index: N … }` (erste Fundstelle), sonst NaN. */
export function zIndexOf(css: string, sel: string): number {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`(^|\\n)${esc}\\s*\\{[^}]*?z-index:\\s*(\\d+)`));
  return m ? Number(m[2]) : NaN;
}

describe('V181: Ebenen – Tour über schwebenden Leisten', () => {
  it('liest z-index aus einer Regel', () => {
    expect(zIndexOf('.a { color: red; z-index: 7; }', '.a')).toBe(7);
    expect(zIndexOf('.ab { z-index: 3 }\n.a { z-index: 5 }', '.a')).toBe(5);
    expect(Number.isNaN(zIndexOf('.b { z-index: 1 }', '.a'))).toBe(true);
  });

  it('.tour liegt über .ovf-top, der schwebenden Leiste und ihren Menüs', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
    const css: string = fs.readFileSync(`${root}/App.css`, 'utf8');
    const tour = zIndexOf(css, '.tour');
    expect(tour).toBeGreaterThan(zIndexOf(css, '.ovf-top'));
    expect(tour).toBeGreaterThan(1250); // Menüs aus schwebenden Leisten (.menu__list--float …)
  });
});
