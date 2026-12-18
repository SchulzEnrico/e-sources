/**
 * A371 (F-282, N2): Strichcode aus einem Foto lesen – auf dem Gerät, das Bild wird weder gespeichert noch verschickt.
 * Kann der Browser es selbst (BarcodeDetector, z. B. Chrome am Mac und auf Android), geht das zuerst; sonst – etwa in Safari
 * auf dem iPhone – liest `findCodes` aus model/barcode.ts. Beide Wege enden bei der Prüfziffer.
 */
import { cleanCode, findCodes, grayOf } from '../model/barcode';

type Detector = { detect: (src: ImageBitmapSource) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (o: { formats: string[] }) => Detector;

async function native(bmp: ImageBitmapSource): Promise<string[]> {
  const D = (globalThis as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (!D) return [];
  try {
    const hits = await new D({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(bmp);
    return [...new Set(hits.map((h) => cleanCode(h.rawValue)).filter((c): c is string => !!c))];
  } catch { return []; }
}

/** Alle Codes im Bild, der deutlichste zuerst. Leere Liste: keiner lesbar. */
export async function readCodes(file: Blob): Promise<string[]> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const fast = await native(bmp);
    if (fast.length) return fast;
    // 1600 Bildpunkte reichen: ein Strich ist dann auch auf einem Foto aus 30 cm noch gut 3 Punkte breit
    for (const edge of [1600, 900]) {
      const k = Math.min(1, edge / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const x = c.getContext('2d', { willReadFrequently: true })!;
      x.drawImage(bmp, 0, 0, c.width, c.height);
      const found = findCodes(grayOf(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), c.width, c.height, 80);
      if (found.length) return found;
      if (k === 1) break;
    }
    return [];
  } finally { bmp.close(); }
}

/** A377: Kann dieser Browser die Kamera live zeigen? (nur über https bzw. localhost) */
export const canLive = (): boolean => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && globalThis.isSecureContext !== false;

/** A377: ein Bild aus der laufenden Kamera lesen – verkleinert auf höchstens 1000 Punkte, nichts wird gespeichert */
export async function readFrame(v: HTMLVideoElement, c: HTMLCanvasElement): Promise<string[]> {
  const k = Math.min(1, 1000 / Math.max(v.videoWidth, v.videoHeight));
  c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
  if (!c.width || !c.height) return [];
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(v, 0, 0, c.width, c.height);
  const fast = await native(c);
  if (fast.length) return fast;
  return findCodes(grayOf(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), c.width, c.height, 48);
}
