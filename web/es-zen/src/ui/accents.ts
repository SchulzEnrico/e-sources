import { ACCENTS as ALL } from '../../../src/workspace/look';
/** Akzentfarben aus E-Sources – ohne die, die zu einem der alten Systemdesigns gehören */
export const ACCENTS = ALL.filter((a) => !a.theme);
export const colorNameOf = (hex: string): string => ACCENTS.find((a) => a.hex === hex)?.name ?? `Eigene Farbe ${hex}`;

/**
 * A435 (Enrico 21.12. 07:31 „nicht hochwertig genug … zu hell … immer schön im Neumorph Stil“): gefüllte Knöpfe sind nie flach, sondern ein
 * Verlauf von oben links nach unten rechts. `--fill-a` ist die Akzentfarbe, bei weißer Schrift so weit abgedunkelt, bis sie ≥ 4,5 : 1 hat
 * (vorher z. B. „Anahata“ 2,8 : 1); `--fill-b` ist der dunklere Ton unten rechts.
 */
const lum = (c: number[]) => { const f = (x: number) => { const y = x / 255; return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!); };
export const ratio = (a: number[], b: number[]): number => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const darker = (c: number[], k: number) => c.map((x) => Math.round(x * k));
export function fillVars(accent: number[], on: number[]): { a: number[]; b: number[] } {
  if (lum(on) < 0.5) return { a: accent, b: [0.84, 0.88, 0.92, 0.96].map((k) => darker(accent, k)).find((c) => ratio(c, on) >= 4.5) ?? accent };
  let k = 0.94; while (k > 0.3 && ratio(darker(accent, k), on) < 4.6) k -= 0.02;
  return { a: darker(accent, k), b: darker(accent, k * 0.74) };
}
const rgb = (s: string): number[] => (s.startsWith('#') ? [1, 3, 5].map((i) => parseInt((s.length === 4 ? `#${[...s.slice(1)].map((x) => x + x).join('')}` : s).slice(i, i + 2), 16)) : s.split(',').map(Number));
/** aus den Akzent-Variablen von E-Sources (`accentVars`) */
export const fillStyle = (v: Record<string, string>): Record<string, string> => { const f = fillVars(rgb(v['--accent-rgb']!), rgb(v['--on-accent']!)); return { '--fill-a': `rgb(${f.a.join(', ')})`, '--fill-b': `rgb(${f.b.join(', ')})` }; };
