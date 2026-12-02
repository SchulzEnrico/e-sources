import { describe, expect, it } from 'vitest';

// V261 (Netzplan dunkel nachgemessen, verbesserter Messer erkennt color-mix): Netzplan-Kästen tragen seit V133 die
// Kartenfläche der Kanban-Karte, nahmen aber das allgemeine --faded – erledigte Kästen 3,04 : 1. Die App rechnet für
// Karten- und Chip-Ton eigene Neben- und zurückgenommene Schrift (--muted-chip, --faded-chip; look.ts cardGrounds,
// chipToneInk). Allgemeine Regel: Jeder Block, der die Kartenfläche oder den Chip-Ton als Hintergrund malt, setzt
// --muted: var(--muted-chip) und --faded: var(--faded-chip) – auch To-do-Zeile, gewählter Notiz-Chip, Vorgangskarte.

export const KARTE = 'color-mix(in srgb, rgb(var(--accent-rgb)) 14%, rgba(var(--hi), 0.14))';
export const CHIP = 'rgba(var(--accent-rgb), 0.22), rgba(var(--accent-rgb), 0.36)';

/** Selektoren mit Karten- oder Chip-Fläche ohne die gerechnete Schrift. */
export function ohneChipSchrift(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!m[2].includes(KARTE) && !m[2].includes(CHIP)) continue;
    if (!/--muted:\s*var\(--muted-chip\)/.test(m[2]) || !/--faded:\s*var\(--faded-chip\)/.test(m[2])) out.push(m[1].trim());
  }
  return out;
}

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

describe('V261: Schrift auf Karten- und Chip-Flächen', () => {
  it('erkennt Flächen ohne gerechnete Schrift', () => {
    expect(ohneChipSchrift(`.a { background: linear-gradient(145deg, ${KARTE}, red); }`)).toEqual(['.a']);
    expect(ohneChipSchrift(`.a { --muted: var(--muted-chip); --faded: var(--faded-chip); background: linear-gradient(145deg, ${CHIP}); }`)).toEqual([]);
    expect(ohneChipSchrift('.a { background: red; }')).toEqual([]);
  });

  it('jede Karten- und Chip-Fläche im Stylesheet setzt --muted-chip/--faded-chip', async () => {
    expect(ohneChipSchrift(await css())).toEqual([]);
  });
});
