import { describe, expect, it } from 'vitest';
import { ACCENTS, INK_GROUND, contrast, mix } from './look';

// V261 (Gantt dunkel nachgemessen): Das rote Kürzel kritischer Vorgänge stand fest in Hellrosa (#ff8589, auch auf hellem
// Retro-Grau) und in einer ausgewählten Zeile auf der Auswahlfläche (Akzent 14 % über der Fläche) mit 4,47 : 1; hell
// mit roter Akzentfarbe 4,1 : 1. Allgemeine Regel: Signalschrift (kritisch, überfällig) nimmt in jedem Design
// --danger-text (auch Fehler, „über Kapazität“, „Pflichtfelder leer“ usw. – rund 25 feste Rottöne umgestellt), und
// --danger-text ist hell und dunkel auch auf der Auswahlfläche jeder Akzentfarbe ≥ 4,5 : 1.

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

/** Wert einer Variablen im ersten Block, der genau mit `kopf {` beginnt. */
function wert(text: string, kopf: string, name: string): string {
  const i = text.indexOf(kopf + ' {');
  const block = text.slice(i, text.indexOf('}', i));
  return (new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block) ?? [])[1] ?? '';
}

/** Rot als Schriftfarbe (Signal) – fest im Stylesheet, statt --danger-text. */
const rot = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return r >= 0xa0 && r - g >= 0x50 && r - b >= 0x50 && Math.abs(g - b) < 0x40;
};

/** Begründete Ausnahmen: Blätter (.paper, immer weiß wie Papier), die rote 7 der Slotmaschine (Bild, kein Lesetext),
 *  der Ring der Fokus-Last (färbt nur seine Linie über currentColor, die Zahl darin nimmt --danger-text). */
export const ERLAUBT = [/\.paper/, /\.slot__seven/, /^\.fc__ring\.is-over$/];

/** Regeln, die Signalrot fest als Schrift setzen statt --danger-text. */
export function festeSignalfarben(text: string): string[] {
  const ohne = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    if (ERLAUBT.some((e) => e.test(sel))) continue;
    for (const c of m[2].matchAll(/(?<![-\w])color:\s*(#[0-9a-fA-F]{6})/g)) if (rot(c[1])) out.push(sel);
  }
  return out;
}

describe('V261: Signalschrift', () => {
  it('erkennt feste Signalfarben', () => {
    expect(festeSignalfarben('.pj__late { color: #e5484d; }')).toEqual(['.pj__late']);
    expect(festeSignalfarben('.pj__late { color: var(--danger-text); }')).toEqual([]);
    expect(festeSignalfarben('.pj__late { background: #fff; }')).toEqual([]);
  });

  it('Signalschrift (kritisch, überfällig, Fehler, über Kapazität …) nimmt --danger-text', async () => {
    expect(festeSignalfarben(await css())).toEqual([]);
  });

  it('--danger-text ≥ 4,5 : 1 auf der Auswahlfläche jeder Akzentfarbe, hell und dunkel', async () => {
    const text = await css();
    for (const [kopf, grounds] of [[":root[data-theme='light']", INK_GROUND.light!], [':root', INK_GROUND.dark!]] as const) {
      const farbe = wert(text, kopf, '--danger-text');
      expect(farbe).toMatch(/^#/);
      for (const a of ACCENTS.filter((x) => !x.theme)) {
        for (const g of grounds) {
          const r = contrast(farbe, mix(g, a.hex, 0.14));
          if (r < 4.5) throw new Error(`${kopf}: ${farbe} auf Auswahl ${a.hex} über ${g}: ${r.toFixed(2)}`);
        }
      }
    }
  });

  it('--danger-text ≥ 4,5 : 1 auf --panel in jedem Design; Signalfläche „über Kapazität“ umgekehrt', async () => {
    const text = await css();
    const koepfe = [':root', ...['light', 'win2000', 'winxp', 'macos9', 'aqua', 'beos', 'next', 'amiga', 'aero', 'ubuntu', 'snowleopard', 'system7', 'atari', 'terminal'].map((t) => `:root[data-theme='${t}']`)];
    for (const k of koepfe) {
      const d = wert(text, k, '--danger-text');
      const p = wert(text, k, '--panel');
      expect(d).toMatch(/^#/);
      expect(p).toMatch(/^#/);
      if (contrast(d, p) < 4.5) throw new Error(`${k}: ${d} auf ${p}: ${contrast(d, p).toFixed(2)}`);
    }
    expect(text).toContain('.rs__num.is-over { color: var(--panel); background: var(--danger-text);');
  });
});
