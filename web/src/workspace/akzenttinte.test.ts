import { describe, expect, it } from 'vitest';
import { ACCENTS, CONTRAST_MIN, INK_GROUND, LOOK_DEFAULT, accentInk, contrast, mix } from './look';

// V258 (Lesbarkeitsprüfung): Silber (ab Werk) als Schrift auf hellem Grund nur 1,5 : 1 – etwa „Hebel ziehen“ und „Später“
// in der Einladung zur Slotmaschine. Allgemeine Regel: Schrift in Akzentfarbe nimmt die Akzent-Tinte (--accent-ink).

/** Regeln mit Schriftfarbe = Akzentfarbe statt Tinte; ausgenommen Knöpfe auf eigener dunkler Glasfläche (Kopfleiste,
 *  Erledigt-Kreis). V259: Task Desk und Dock-Kürzel nicht mehr ausgenommen – sie stehen auf heller Fläche (Stern 1,6 : 1). */
export function akzentSchrift(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const frei = /^(\.tb-|\.kcard\.is-done \.kcard__done)/;
  const out: string[] = [];
  for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    if (frei.test(sel)) continue;
    if (/(?<![-\w])color:\s*(var\(--accent\)|rgb\(var\(--accent-rgb\)\))/.test(m[2])) out.push(sel);
  }
  return out;
}

describe('V258: Akzent-Tinte – Schrift in Akzentfarbe immer ≥ 4,5 : 1', () => {
  it('mischt richtig', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#e4522c', '#e4522c', 0.3)).toBe('#e4522c');
  });

  it('jede Akzentfarbe ist hell und dunkel auf jeder Fläche lesbar', () => {
    for (const a of ACCENTS) {
      for (const shown of ['light', 'dark'] as const) {
        const ink = accentInk(a.hex, shown);
        for (const g of INK_GROUND[shown]!) expect(contrast(ink, g)).toBeGreaterThanOrEqual(CONTRAST_MIN);
      }
    }
  });

  it('Silber ab Werk wird auf Hell abgedunkelt, eine kräftige Farbe bleibt, wo sie schon reicht', () => {
    expect(contrast(LOOK_DEFAULT.accent, '#d9dce3')).toBeLessThan(2);
    expect(accentInk(LOOK_DEFAULT.accent, 'light')).not.toBe(LOOK_DEFAULT.accent);
    expect(accentInk(LOOK_DEFAULT.accent, 'dark')).toBe(LOOK_DEFAULT.accent);
    expect(accentInk('#0a246a', 'win2000')).toBe('#0a246a');
  });

  it('erkennt Akzentfarbe als Schrift und lässt Tinte, Rahmen und Glasknöpfe durch', () => {
    expect(akzentSchrift('.a { color: var(--accent); }')).toEqual(['.a']);
    expect(akzentSchrift('.a { color: rgb(var(--accent-rgb)); }')).toEqual(['.a']);
    expect(akzentSchrift('.a { color: var(--accent-ink); border-color: var(--accent); }')).toEqual([]);
    expect(akzentSchrift('.tb-clock .x { color: var(--accent); }')).toEqual([]);
    expect(akzentSchrift('.tdk__star { color: rgb(var(--accent-rgb)); }')).toEqual(['.tdk__star']);
  });

  it('App.css: keine Schrift in reiner Akzentfarbe', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
    expect(akzentSchrift(String(fs.readFileSync(root + '/App.css', 'utf8')))).toEqual([]);
  });
});
