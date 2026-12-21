/**
 * A383 (Enrico 18.12. 18:10): Strichcode mit der Kamera fotografieren und live lesen ging schlecht, ein Foto aus der Mediathek gut.
 * Kamerafotos sind groß; auf 1600 Punkte verkleinert verschwimmt ein kleiner Strichcode. Neu: die Mitte in voller Auflösung
 * (`photoPasses`) und Zoom/Dauer-Fokus live (`liveTune`). Geprüft mit Enricos Dosenfoto auf einem großen Bild.
 */
import { describe, expect, it } from 'vitest';
import { findCodes } from './barcode';
import { liveTune, photoPasses, type Pass } from '../ui/scan';
import * as G from './guide';
import live from '../ui/LiveScan.tsx?raw';
import codeSheet from '../ui/CodeSheet.tsx?raw';

async function pgm(name: string, w: number): Promise<{ g: Uint8Array; w: number; h: number }> {
  const [fsName, zName] = ['node:fs', 'node:zlib'];
  const fs: any = await import(/* @vite-ignore */ fsName); // eslint-disable-line @typescript-eslint/no-explicit-any
  const z: any = await import(/* @vite-ignore */ zName); // eslint-disable-line @typescript-eslint/no-explicit-any
  const g = new Uint8Array(z.gunzipSync(fs.readFileSync(new URL(`./testdata/${name}`, import.meta.url))));
  return { g, w, h: g.length / w };
}
/** großes „Kamerafoto“: grauer Grund, der Strichcode mittig auf `bw` Punkte Breite vergrößert */
function scene(src: { g: Uint8Array; w: number; h: number }, W: number, H: number, bw: number): Uint8Array {
  const img = new Uint8Array(W * H).fill(175);
  const k = bw / src.w, bh = Math.round(src.h * k), ox = Math.round((W - bw) / 2), oy = Math.round((H - bh) / 2);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const sx = Math.min(src.w - 1.001, x / k), sy = Math.min(src.h - 1.001, y / k), x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
    const g = (a: number, b: number) => src.g[b * src.w + a]!;
    img[(oy + y) * W + ox + x] = Math.round((g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy);
  }
  return img;
}
/** wie drawImage: Ausschnitt auf w × h, beim Verkleinern gemittelt */
function draw(img: Uint8Array, W: number, p: Pass): Uint8Array {
  const out = new Uint8Array(p.w * p.h), kx = p.sw / p.w, ky = p.sh / p.h;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    let a = 0, n = 0;
    for (let yy = Math.floor(p.sy + y * ky); yy < Math.max(Math.floor(p.sy + y * ky) + 1, Math.floor(p.sy + (y + 1) * ky)); yy++)
      for (let xx = Math.floor(p.sx + x * kx); xx < Math.max(Math.floor(p.sx + x * kx) + 1, Math.floor(p.sx + (x + 1) * kx)); xx++) { a += img[yy * W + xx]!; n++; }
    out[y * p.w + x] = Math.round(a / n);
  }
  return out;
}
const read = (img: Uint8Array, W: number, passes: Pass[]) => { for (const p of passes) { const f = findCodes(draw(img, W, p), p.w, p.h, 80); if (f.length) return f[0]; } return undefined; };

describe('A383 Strichcode aus großen Kamerafotos', () => {
  it('Durchgänge: erst das ganze Bild (1600, 900), dann die Mitte in voller Auflösung', () => {
    const p = photoPasses(4032, 3024);
    expect(p.map((x) => [x.w, x.h])).toEqual([[1600, 1200], [900, 675], [1600, 1200], [1344, 1008]]);
    expect(p[2]).toMatchObject({ sx: 1008, sy: 756, sw: 2016, sh: 1512 });
    expect(p[3]).toMatchObject({ sw: 1344, sh: 1008, sx: 1344, sy: 1008 }); // ein Drittel: 1:1
    // kleine Bilder: nur einmal, ohne Mitte
    expect(photoPasses(800, 600)).toEqual([{ sx: 0, sy: 0, sw: 800, sh: 600, w: 800, h: 600 }]);
    expect(photoPasses(1200, 900).length).toBe(2);
  });
  it('kleiner Strichcode auf einem großen Foto: früher nichts, jetzt gelesen', async () => {
    const src = await pgm('pils_strichcode.pgm.gz', 380);
    const W = 2400, H = 1800, img = scene(src, W, H, 240); // 10 % der Bildbreite
    const old = photoPasses(W, H).filter((p) => p.sw === W); // nur das ganze Bild, wie bis A382
    expect(read(img, W, old)).toBeUndefined();
    expect(read(img, W, photoPasses(W, H))).toBe('4337256949842');
  }, 30000);
  it('großer Strichcode wird weiter gleich im ersten Durchgang gelesen', async () => {
    const src = await pgm('pils_strichcode.pgm.gz', 380);
    const W = 2400, H = 1800, img = scene(src, W, H, 900);
    expect(read(img, W, photoPasses(W, H).slice(0, 1))).toBe('4337256949842');
  }, 30000);
});

describe('A383 Live-Kamera: Zoom und Fokus', () => {
  it('bis 2-fach zoomen, wo es geht; Dauer-Fokus; sonst nichts ändern', () => {
    expect(liveTune({ zoom: { min: 1, max: 10 }, focusMode: ['manual', 'continuous'] })).toEqual({ zoom: 2, focusMode: 'continuous' });
    expect(liveTune({ zoom: { min: 1, max: 1.7 } })).toEqual({ zoom: 1.7 });
    expect(liveTune({ zoom: { min: 1, max: 1.2 } })).toBeNull();
    expect(liveTune({ focusMode: ['continuous'] })).toEqual({ focusMode: 'continuous' });
    expect(liveTune(undefined)).toBeNull();
    expect(live).toMatch(/applyConstraints\(\{ advanced: \[tune/);
    expect(live).toMatch(/\.catch\(\(\) => undefined\)/);
  });
  it('QR-Code live nur in jedem dritten Bild ohne Strichcode – Strichcodes bleiben schnell', () => {
    expect(live).toMatch(/!codes\.length && qturn\+\+ % \(cb\.current\.qr \? 1 : 3\) === 0/); // A435: wo nur ein QR-Code erwartet wird, jedes Bild
  });
  it('kein „nah heran“ mehr beim Strichcode, sondern Abstand', () => {
    expect(codeSheet).not.toMatch(/nah heran/);
    expect(live).toMatch(/25 cm/);
    expect(G.TOPICS.find((t) => t.id === 'code-photo')!.how).toMatch(/25 cm/);
    expect(G.TOPICS.find((t) => t.id === 'code-live')!.how).toMatch(/25 cm/);
  });
});
