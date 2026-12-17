/**
 * A353 (F-282, N1): Nährwerttabelle fotografieren – Texterkennung nur auf diesem Gerät, das Foto wird weder gespeichert
 * noch verschickt. Zwei Durchgänge: Zeilen (PSM 6) und verstreuter Text (PSM 11), das Auswerten macht model/label.ts.
 * Seit 17.12.: vorher Licht ausgleichen (Schatten über der Packung), danach Name und Wert nach ihrer Lage verbinden.
 */
import coreUrl from '../vendor/ocr/tesseract-core-simd-lstm.wasm.js?url';
import langUrl from '../vendor/ocr/deu.traineddata.gz?url';
import workerUrl from '../vendor/ocr/worker.min.js?url';
import { type Label, parseLabel, type Piece, rowsOf } from '../model/label';
import { darkToLight, evenLight } from '../model/light';

const EDGE = 2000;
async function canvasOf(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1.5, EDGE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = 0.3 * d.data[i]! + 0.59 * d.data[i + 1]! + 0.11 * d.data[i + 2]!;
  darkToLight(d.data);
  evenLight(d.data, c.width, c.height);
  x.putImageData(d, 0, 0);
  return c;
}
/** Höchstens eine Minute – danach lieber von Hand als endlos warten */
export const readLabel = (file: Blob): Promise<Label> => Promise.race([readTexts(file).then(parseLabel), new Promise<never>((_, no) => { window.setTimeout(() => no(new Error('Zeit abgelaufen')), 60_000); })]);
export async function readTexts(file: Blob): Promise<string[]> {
  const canvas = await canvasOf(file);
  const { default: T } = await import('../vendor/ocr/tesseract.esm.min.js');
  const abs = (u: string) => new URL(u, location.href).href;
  // Das Paket hängt „/deu.traineddata.gz“ an den Pfad an – hinter „?“ stört das die echte Adresse der Datei nicht.
  // (Daten direkt mitgeben geht in 7.0.0 nicht: es nimmt dann den Inhalt als Namen der Sprache.)
  const w = await T.createWorker('deu', 1, { langPath: `${abs(langUrl)}?f=`, workerPath: abs(workerUrl), corePath: abs(coreUrl), workerBlobURL: false, cacheMethod: 'none' });
  try {
    const texts: string[] = [];
    for (const psm of ['6', '11']) {
      await w.setParameters({ tessedit_pageseg_mode: psm });
      const { data } = await w.recognize(canvas, {}, { text: true, blocks: psm === '11' });
      const pieces: Piece[] = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l) => ({ text: l.text, x0: l.baseline.x0, x1: l.baseline.x1, y0: l.baseline.y0, y1: l.baseline.y1, h: l.bbox.y1 - l.bbox.y0 }))));
      // Verstreuter Text allein nennt Name und Wert nicht immer in der richtigen Reihenfolge – nach der Lage geordnet ist er verlässlich
      texts.push((pieces.length && rowsOf(pieces)) || data.text);
    }
    return texts;
  } finally { void w.terminate(); }
}
