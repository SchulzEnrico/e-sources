import { describe, expect, it } from 'vitest';

// V261 (Projektliste nachgemessen in allen 13 Retro-Designs): Retro-Designs zeichnen jeden Knopf mit eigener Fläche
// und eigener Schrift – der Amiga-Knopf weiß mit schwarzer Schrift, der Terminal-Knopf bei Maus/Fokus umgekehrt.
// Der Name eines abgeschlossenen, gewählten Projekts ist ein Knopf und nahm die zurückgenommene Seitenschrift:
// Amiga-Blassblau auf Weiß 1,3 : 1, Terminal-Grau auf Phosphor 1,4 : 1. Allgemeine Regel: In einem Knopf nimmt
// Neben- und zurückgenommene Schrift die Knopfschrift des Designs (--btn-ink). Jede Retro-Knopfregel, die eine
// eigene Schriftfarbe setzt, setzt --btn-ink auf denselben Wert; eine gemeinsame Regel lenkt --text, --strong, --muted
// und --faded darauf (Amiga: Name der Task-Karte vorher weiß auf weißem Knopf, 1,0 : 1).

export const RETRO = ['win2000', 'winxp', 'macos9', 'aqua', 'beos', 'next', 'amiga', 'aero', 'ubuntu', 'snowleopard', 'system7', 'atari', 'terminal'];

/** Retro-Knopfregeln (ohne :disabled), die eine Schriftfarbe setzen, aber --btn-ink nicht oder anders. */
export function ohneKnopfschrift(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = new RegExp(`(:root\\[data-theme='(?:${RETRO.join('|')})'\\] button[^{}]*)\\{([^{}]*)\\}`, 'g');
  const out: string[] = [];
  for (const m of ohne.matchAll(re)) {
    const sel = m[1].trim();
    if (/button:disabled/.test(sel)) continue;
    const farben = [...m[2].matchAll(/(?<![-\w])color:\s*([^;]+);/g)].map((x) => x[1].trim());
    if (!farben.length) continue;
    const ink = /--btn-ink:\s*([^;]+);/.exec(m[2]);
    if (!ink || ink[1].trim() !== farben[farben.length - 1]) out.push(sel);
  }
  return out;
}

/** Retro-Designs, für die die gemeinsame Regel (--muted/--faded = --btn-ink in Knöpfen) fehlt. */
export function ohneGemeinsameRegel(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const m = /:root:is\(([^)]*)\) button:not\(:disabled\)\s*\{([^}]*)\}/.exec(ohne);
  if (!m || !/--muted:\s*var\(--btn-ink\)/.test(m[2]) || !/--faded:\s*var\(--btn-ink\)/.test(m[2]) || !/--danger-text:\s*var\(--btn-danger\)/.test(m[2]) || !/--text:\s*var\(--btn-ink\)/.test(m[2]) || !/--strong:\s*var\(--btn-ink\)/.test(m[2])) return [...RETRO];
  return RETRO.filter((t) => !m[1].includes(`[data-theme='${t}']`));
}

/** Signalschrift im Knopf: Grundregel jedes Retro-Designs setzt --btn-danger; Zustände mit anderer Knopfschrift
 *  (umgekehrte Knöpfe) setzen --btn-danger: var(--btn-ink). Liefert die Regeln, bei denen das fehlt. */
export function ohneKnopfsignal(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  const basis: Record<string, string> = {};
  const re = new RegExp(`(:root\\[data-theme='(${RETRO.join('|')})'\\] button[^{}]*)\\{([^{}]*)\\}`, 'g');
  for (const m of ohne.matchAll(re)) {
    const sel = m[1].trim();
    const ink = /--btn-ink:\s*([^;]+);/.exec(m[3])?.[1].trim();
    if (!ink) continue;
    if (sel === `:root[data-theme='${m[2]}'] button`) {
      basis[m[2]] = ink;
      if (!/--btn-danger:\s*#[0-9a-fA-F]{6}/.test(m[3])) out.push(sel);
    } else if (ink !== basis[m[2]] && !/--btn-danger:\s*var\(--btn-ink\)/.test(m[3])) out.push(sel);
  }
  return out.concat(RETRO.filter((t) => !(t in basis)));
}

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

describe('V261: Knopfschrift in Retro-Designs', () => {
  it('erkennt Knopfregeln ohne passende Knopfschrift', () => {
    expect(ohneKnopfschrift(":root[data-theme='amiga'] button { color: #000; background: #fff; }")).toEqual([":root[data-theme='amiga'] button"]);
    expect(ohneKnopfschrift(":root[data-theme='amiga'] button { color: #000; --btn-ink: #fff; }")).toHaveLength(1);
    expect(ohneKnopfschrift(":root[data-theme='amiga'] button { color: #000; --btn-ink: #000; }")).toEqual([]);
    expect(ohneKnopfschrift(":root[data-theme='amiga'] button:disabled { color: #888; }")).toEqual([]);
    expect(ohneKnopfschrift(":root[data-theme='amiga'] button.on { background: #fc0; }")).toEqual([]);
  });

  it('jede Retro-Knopfregel mit eigener Schriftfarbe setzt --btn-ink gleich', async () => {
    expect(ohneKnopfschrift(await css())).toEqual([]);
  });

  it('in Knöpfen aller 13 Retro-Designs gilt --muted/--faded = --btn-ink', async () => {
    expect(ohneGemeinsameRegel(await css())).toEqual([]);
  });

  it('Signalschrift im Knopf: --btn-danger in jeder Grundregel, Knopfschrift auf umgekehrten Knöpfen', async () => {
    expect(ohneKnopfsignal(await css())).toEqual([]);
  });
});
