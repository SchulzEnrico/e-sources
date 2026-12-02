import { describe, expect, it } from 'vitest';
import { ACCENTS, CHIP_TONE_ALPHAS, cardGrounds, chipToneInk, contrast as kontrastLook, mix, shownAccent } from './look';

// V260 (Lesbarkeitsprüfung To-do-Liste): Die Anzahl im Pad-Reiter stand weiß auf Silber (dunkel 1,9 : 1, hell 1,6 : 1),
// der Stern im Reiter gold auf hellgrauem Grund (1,2 : 1). Allgemeine Regeln:
// 1. Schrift auf einer Akzentfläche (Deckkraft ≥ 50 %) nimmt --on-accent – nie fest Weiß. Die App rechnet --on-accent aus
//    der gezeigten Akzentfarbe (dunkel auf hellen Akzenten wie Silber, sonst weiß). Ausnahme: Designs mit eigener,
//    fester Akzentfarbe (Selektor mit [data-theme='…'] außer dark/light).
// 2. Kennzeichen-Symbole (Stern) nehmen ihre Farbe aus --star, die je Darstellung ≥ 3 : 1 hat.

/** Selektoren, deren Regel eine kräftige Akzentfläche mit fest weißer Schrift hat. */
export function weissAufAkzent(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    const body = m[2];
    const bg = /background(?:-color)?\s*:\s*(?:rgba\(var\(--accent-rgb\),\s*([\d.]+)\)|rgb\(var\(--accent-rgb\)\)|var\(--accent\))/.exec(body);
    if (!bg) continue;
    if (bg[1] && Number(bg[1]) < 0.5) continue;
    const col = /(?:^|[;\s])color\s*:\s*([^;]+)/.exec(body);
    if (!col) continue;
    if (!/^(#fff|#ffffff|white)$/i.test(col[1].trim())) continue;
    if (/\[data-theme='(?!dark'|light')[\w-]+'\]/.test(sel)) continue;
    if (/@media\s*\(forced-colors/.test(sel)) continue;
    out.push(sel);
  }
  return out;
}

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const kontrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q);
  return (y + 0.05) / (x + 0.05);
};

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

describe('V260: Schrift auf Akzentfläche und Kennzeichen-Symbole', () => {
  it('erkennt fest weiße Schrift auf kräftiger Akzentfläche', () => {
    expect(weissAufAkzent('.a { background: rgba(var(--accent-rgb), 0.85); color: #fff; }')).toEqual(['.a']);
    expect(weissAufAkzent('.a { background: rgba(var(--accent-rgb), 0.85); color: var(--on-accent, #fff); }')).toEqual([]);
    expect(weissAufAkzent('.a { background: rgba(var(--accent-rgb), 0.2); color: #fff; }')).toEqual([]);
    expect(weissAufAkzent(":root[data-theme='win2000'] .a { background: var(--accent); color: #ffffff; }")).toEqual([]);
  });

  it('App.css: keine fest weiße Schrift auf Akzentfläche', async () => {
    expect(weissAufAkzent(await css())).toEqual([]);
  });

  it('--star ist hell und dunkel ≥ 3 : 1 auf Hintergrund und Reiterfläche', async () => {
    const s = await css();
    const wert = (kopf: string, name: string) => {
      const i = s.indexOf(kopf + ' {');
      const block = s.slice(i, s.indexOf('}', i));
      return (new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block) ?? [])[1] ?? '';
    };
    const dunkel = wert(':root', '--star');
    const hell = wert(":root[data-theme='light']", '--star');
    expect(dunkel).toMatch(/^#/);
    expect(hell).toMatch(/^#/);
    expect(kontrast(dunkel, '#1b1c20')).toBeGreaterThanOrEqual(3);
    expect(kontrast(hell, '#cacdd3')).toBeGreaterThanOrEqual(3);
    expect(kontrast(hell, '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(s).toMatch(/\.pad__tabstar, \.starmark \{[^}]*color: var\(--star\)/);
  });

  it('chipToneInk: Nebenschrift auf dem Chip-Ton ist für jede Akzentfarbe hell und dunkel ≥ 4,5 : 1', () => {
    const neuDunkel = ['#17171c', '#0d0d10'];
    const neuHell = ['#f8f9fb', '#e6e8ec'];
    for (const a of ACCENTS) {
      for (const [shown, neu, farben] of [
        ['dark', neuDunkel, [['#b4b4bc', '#e6e6ea'], ['#9a9aa4', '#e6e6ea']]],
        ['light', neuHell, [['#3e3e48', '#1d1d22'], ['#4f4f58', '#1d1d22']]],
      ] as const) {
        const acc = shownAccent(a.hex, shown);
        for (const [c, t] of farben) {
          const ink = chipToneInk(c, t, acc, [...neu]);
          for (const n of neu) for (const al of CHIP_TONE_ALPHAS) expect(kontrastLook(ink, mix(n, acc, al))).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
    // reicht die Farbe schon, bleibt sie
    expect(chipToneInk('#b4b4bc', '#e6e6ea', '#0a246a', neuDunkel)).toBe('#b4b4bc');
    // Silber dunkel: wird heller
    const silber = ACCENTS.find((x) => /silber|silver/i.test(x.name))!.hex;
    expect(chipToneInk('#b4b4bc', '#e6e6ea', shownAccent(silber, 'dark'), neuDunkel)).not.toBe('#b4b4bc');
  });

  it('cardGrounds: zurückgenommene Schrift auf der Kartenfläche ist für jede Akzentfarbe dunkel und hell ≥ 4,5 : 1', () => {
    for (const a of ACCENTS) {
      for (const [shown, neu, hi, lo, faded, text] of [
        ['dark', ['#17171c', '#0d0d10'], '#ffffff', '#000000', '#9a9aa4', '#e6e6ea'],
        ['light', ['#f8f9fb', '#e6e8ec'], '#ffffff', '#6e7387', '#4f4f58', '#1d1d22'],
      ] as const) {
        const acc = shownAccent(a.hex, shown);
        const cards = cardGrounds(acc, hi, lo, [...neu]);
        expect(cards.length).toBe(4);
        const ink = chipToneInk(faded, text, acc, [...neu], cards);
        for (const g of cards) expect(kontrastLook(ink, g)).toBeGreaterThanOrEqual(4.5);
      }
    }
    // Silber dunkel: Kartenfläche heller als der Pad-Grund
    const silber = ACCENTS.find((x) => /silber|silver/i.test(x.name))!.hex;
    const [g] = cardGrounds(shownAccent(silber, 'dark'), '#ffffff', '#000000', ['#17171c']);
    expect(kontrastLook('#9a9aa4', g)).toBeLessThan(4.5);
  });
});
