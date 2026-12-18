import { describe, expect, it } from 'vitest';
import { checkOk, cleanCode, codeProblem, findCodes, showCode } from './barcode';

const A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const B = A.map((p) => [...p].map((b) => (b === '1' ? '0' : '1')).reverse().join(''));
const C = A.map((p) => [...p].map((b) => (b === '1' ? '0' : '1')).join(''));
const FIRST = ['AAAAAA', 'AABABB', 'AABBAB', 'AABBBA', 'ABAABB', 'ABBAAB', 'ABBBAA', 'ABABAB', 'ABABBA', 'ABBABA'];
/** EAN-13 als Bild zeichnen: Module mit `px` Breite, leicht unscharf, mit Rauschen */
function draw(code: string, px: number, opts: { noise?: number; tilt?: boolean } = {}) {
  const d = [...code].map(Number);
  let bits = '101';
  for (let i = 0; i < 6; i++) bits += (FIRST[d[0]!]![i] === 'A' ? A : B)[d[i + 1]!];
  bits += '01010';
  for (let i = 7; i < 13; i++) bits += C[d[i]!];
  bits += '101';
  const w = Math.round((bits.length + 30) * px), h = 120;
  const g = new Uint8Array(w * h);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xx = x + (opts.tilt ? (y - h / 2) * 0.05 : 0);
    const k = Math.floor(xx / px) - 15;
    const dark = k >= 0 && k < bits.length && bits[k] === '1';
    g[y * w + x] = Math.max(0, Math.min(255, (dark ? 40 : 215) + (rnd() - 0.5) * (opts.noise ?? 0)));
  }
  return { g, w, h };
}
/** Graustufen-Ausschnitt aus testdata (roh, gzip) – Node-Module wie in den anderen Tests ohne Typen geladen */
async function pgm(name: string, w: number): Promise<{ g: Uint8Array; w: number; h: number }> {
  const [fsName, zName] = ['node:fs', 'node:zlib'];
  const fs: any = await import(/* @vite-ignore */ fsName); // eslint-disable-line @typescript-eslint/no-explicit-any
  const z: any = await import(/* @vite-ignore */ zName); // eslint-disable-line @typescript-eslint/no-explicit-any
  const g = new Uint8Array(z.gunzipSync(fs.readFileSync(new URL(`./testdata/${name}`, import.meta.url))));
  return { g, w, h: g.length / w };
}

describe('A371 Strichcode', () => {
  it('Prüfziffer und Eintippen', () => {
    expect(checkOk('4337256949842')).toBe(true);
    expect(checkOk('4337256949843')).toBe(false);
    expect(checkOk('96385074')).toBe(true);
    expect(cleanCode('4 337256 949842')).toBe('4337256949842');
    expect(cleanCode('036000291452')).toBe('0036000291452'); // UPC-A
    expect(cleanCode('4337256949843')).toBeNull();
    expect(cleanCode('abc')).toBeNull();
    expect(showCode('4337256949842')).toBe('4 337256 949842');
    expect(codeProblem('4337256949843')).toMatch(/letzte Ziffer/);
    expect(codeProblem('12345')).toMatch(/5 Ziffern/);
    expect(codeProblem('4337256949842')).toBe('');
  });
  it('gezeichnet: scharf, unscharf, schief, längs', () => {
    for (const c of ['4337256949842', '4006381333931', '0036000291452']) {
      expect(findCodes(draw(c, 3).g, draw(c, 3).w, 120)[0]).toBe(c);
      const n = draw(c, 2, { noise: 90 }); expect(findCodes(n.g, n.w, n.h)[0]).toBe(c);
      const t = draw(c, 4, { tilt: true, noise: 40 }); expect(findCodes(t.g, t.w, t.h)[0]).toBe(c);
      // gedreht: Spalten statt Zeilen
      const r = draw(c, 3); const g = new Uint8Array(r.w * r.h);
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) g[x * r.h + y] = r.g[y * r.w + x]!;
      expect(findCodes(g, r.h, r.w)[0]).toBe(c);
    }
  });
  it('Rauschen und Text ergeben keinen Code', async () => {
    let seed = 3; const g = new Uint8Array(400 * 300).map(() => ((seed = (seed * 16807) % 2147483647) % 256));
    expect(findCodes(g, 400, 300)).toEqual([]);
    const t = await pgm('pils_tabelle.pgm.gz', 380); expect(findCodes(t.g, t.w, t.h)).toEqual([]);
  });
  it('echtes Foto der Dose (Spezifikation A352: 4337256949842), hochkant, mit Punkteraster', async () => {
    const p = await pgm('pils_strichcode.pgm.gz', 380);
    expect(findCodes(p.g, p.w, p.h)[0]).toBe('4337256949842');
    // weiter weg: ein Strich ist nur noch gut 3 Bildpunkte breit
    const k = await pgm('pils_strichcode_klein.pgm.gz', 166);
    expect(findCodes(k.g, k.w, k.h)[0]).toBe('4337256949842');
  });
});
