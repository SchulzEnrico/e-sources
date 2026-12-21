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

/**
 * A383 (Enrico 18.12. 18:10 „Scannen und Fotografieren geht nicht mehr gut, ein Foto aus der Mediathek schon“): Ein Kamerafoto
 * vom iPhone hat 12 bis 24 Megapixel. Nur auf 1600 Punkte verkleinert verschwimmen die Striche, wenn der Strichcode klein im
 * Bild ist (unter etwa 15 % der Breite). Deshalb danach die Mitte in voller Auflösung: erst die halbe, dann ein Drittel der Kante.
 * Rein rechnerisch, testbar. Jeder Durchgang: Ausschnitt `sx, sy, sw, sh` des Bildes auf `w × h` gezeichnet.
 */
export type Pass = { sx: number; sy: number; sw: number; sh: number; w: number; h: number };
export function photoPasses(W: number, H: number): Pass[] {
  const out: Pass[] = [];
  const add = (part: number, edge: number) => {
    const sw = Math.round(W * part), sh = Math.round(H * part), k = Math.min(1, edge / Math.max(sw, sh));
    const p = { sx: Math.round((W - sw) / 2), sy: Math.round((H - sh) / 2), sw, sh, w: Math.round(sw * k), h: Math.round(sh * k) };
    if (!out.some((o) => o.sw === p.sw && o.w === p.w)) out.push(p);
  };
  add(1, 1600); add(1, 900);
  // die Mitte nur, wenn das ganze Bild dafür verkleinert werden musste – sonst bringt sie nichts Neues
  if (Math.max(W, H) > 1600) { add(0.5, 1600); add(1 / 3, 1600); }
  return out;
}

/** Alle Codes im Bild, der deutlichste zuerst. Leere Liste: keiner lesbar. */
export async function readCodes(file: Blob): Promise<string[]> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const fast = await native(bmp);
    if (fast.length) return fast;
    for (const p of photoPasses(bmp.width, bmp.height)) {
      const c = document.createElement('canvas');
      c.width = p.w; c.height = p.h;
      const x = c.getContext('2d', { willReadFrequently: true })!;
      x.imageSmoothingQuality = 'high';
      x.drawImage(bmp, p.sx, p.sy, p.sw, p.sh, 0, 0, p.w, p.h);
      const found = findCodes(grayOf(x.getImageData(0, 0, p.w, p.h).data, p.w, p.h), p.w, p.h, 80);
      if (found.length) return found;
    }
    return [];
  } finally { bmp.close(); }
}

/** A377: Kann dieser Browser die Kamera live zeigen? (nur über https bzw. localhost) */
export const canLive = (): boolean => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && globalThis.isSecureContext !== false;

/**
 * A378 (Enrico 18.12. 13:39 „live abscannen geht nicht“): Ausschnitt um den Rahmen – mittig 90 % der Breite und 60 % der Höhe –
 * in voller Auflösung (höchstens 1600 Punkte breit) statt des ganzen, auf 1000 Punkte verkleinerten Bildes. So hat ein Strich
 * auch aus 20 cm noch mehrere Punkte. Rein rechnerisch, testbar.
 */
export function cropOf(vw: number, vh: number, max = 1600): { sx: number; sy: number; sw: number; sh: number; w: number; h: number } {
  const sw = Math.round(vw * 0.9), sh = Math.round(vh * 0.6);
  const k = Math.min(1, max / Math.max(sw, sh));
  return { sx: Math.round((vw - sw) / 2), sy: Math.round((vh - sh) / 2), sw, sh, w: Math.round(sw * k), h: Math.round(sh * k) };
}
/**
 * A383: Die Kamera im Browser schaltet bei kurzem Abstand nicht wie die Kamera-App auf Makro um – ganz nah wird das Bild unscharf.
 * Kann das Gerät zoomen, nimmt ES-zen bis zu 2-fach: Der Strichcode füllt den Rahmen dann schon aus etwa 25 cm, wo die Kamera
 * scharf stellt. Dazu der Dauer-Fokus, wo es ihn gibt. Aus den Fähigkeiten der Kamera, rein rechnerisch, testbar.
 */
export type CamCaps = { zoom?: { min: number; max: number }; focusMode?: string[] };
export function liveTune(cap: CamCaps | undefined): Record<string, unknown> | null {
  const c: Record<string, unknown> = {};
  if (cap?.zoom && cap.zoom.max >= 1.5) c.zoom = Math.max(cap.zoom.min, Math.min(2, cap.zoom.max));
  if (cap?.focusMode?.includes('continuous')) c.focusMode = 'continuous';
  return Object.keys(c).length ? c : null;
}

/** A377: ein Bild aus der laufenden Kamera lesen, nichts wird gespeichert. Abwechselnd der Ausschnitt um den Rahmen (`near`) und das ganze Bild */
export async function readFrame(v: HTMLVideoElement, c: HTMLCanvasElement, near = true): Promise<string[]> {
  const vw = v.videoWidth, vh = v.videoHeight;
  if (!vw || !vh) return [];
  const r = near ? cropOf(vw, vh) : { sx: 0, sy: 0, sw: vw, sh: vh, w: Math.round(vw * Math.min(1, 1200 / Math.max(vw, vh))), h: Math.round(vh * Math.min(1, 1200 / Math.max(vw, vh))) };
  c.width = r.w; c.height = r.h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(v, r.sx, r.sy, r.sw, r.sh, 0, 0, r.w, r.h);
  const fast = await native(c);
  if (fast.length) return fast;
  return findCodes(grayOf(x.getImageData(0, 0, r.w, r.h).data, r.w, r.h), r.w, r.h, 64);
}

/**
 * A382 (Doc A381 KT3, Enrico 18.12. 15:27 „QR-Code in der App zuerst“): QR-Code einer geteilten Kachel lesen – ohne Safari,
 * ohne Kopieren, ohne Netz. Erst der Leser des Browsers (`qr_code`), sonst jsQR aus `vendor/qr` (lädt erst beim ersten Mal).
 * Gibt nur den Text zurück; was damit geschieht, entscheidet `qrShare` in model/share.ts – eine fremde Adresse wird nie geöffnet.
 */
async function nativeQr(src: ImageBitmapSource): Promise<string | null> {
  const D = (globalThis as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (!D) return null;
  try { const hits = await new D({ formats: ['qr_code'] }).detect(src); return hits.find((h) => h.rawValue)?.rawValue ?? null; } catch { return null; }
}
type JsQr = (d: Uint8ClampedArray, w: number, h: number, o?: { inversionAttempts?: 'dontInvert' | 'attemptBoth' }) => { data: string } | null;
let jsqr: Promise<JsQr> | null = null;
const loadQr = (): Promise<JsQr> => (jsqr ??= import('../vendor/qr/jsqr.esm.min.js').then((m) => m.default as JsQr));

/** Größe zum Lesen: ein QR-Code mit rund 1.000 Zeichen hat 77 Module, bei 900 Punkten sind das noch gut 4 Punkte je Modul im Rahmen */
export const qrSize = (w: number, h: number, max = 900): { w: number; h: number } => { const k = Math.min(1, max / Math.max(w, h)); return { w: Math.round(w * k), h: Math.round(h * k) }; };

async function qrOn(src: CanvasImageSource & ImageBitmapSource, r: Pass, c: HTMLCanvasElement, both: boolean): Promise<string | null> {
  c.width = r.w; c.height = r.h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(src, r.sx, r.sy, r.sw, r.sh, 0, 0, r.w, r.h);
  const fast = await nativeQr(c);
  if (fast) return fast;
  const read = await loadQr();
  return read(x.getImageData(0, 0, r.w, r.h).data, r.w, r.h, { inversionAttempts: both ? 'attemptBoth' : 'dontInvert' })?.data ?? null;
}
const whole = (w: number, h: number, max: number): Pass => ({ sx: 0, sy: 0, sw: w, sh: h, ...qrSize(w, h, max) });
/**
 * A435 (Enrico 21.12. 07:40 „Ausschnitt … Quadratisch … es dauert so ewig“): das Quadrat in der Mitte in voller Auflösung statt des ganzen,
 * auf 900 Punkte verkleinerten Bildes – bei 1920 × 1080 hat jedes Kästchen des Codes gut doppelt so viele Bildpunkte. Rein rechnerisch, testbar.
 */
export function squareOf(vw: number, vh: number, max = 1000): Pass {
  const side = Math.round(Math.min(vw, vh) * 0.94); const e = Math.min(max, side);
  return { sx: Math.round((vw - side) / 2), sy: Math.round((vh - side) / 2), sw: side, sh: side, w: e, h: e };
}
/** A382: QR-Code aus der laufenden Kamera, nichts wird gespeichert. A435: `near` = nur das Quadrat */
export async function readQrFrame(v: HTMLVideoElement, c: HTMLCanvasElement, near = false): Promise<string | null> {
  const vw = v.videoWidth, vh = v.videoHeight;
  if (!vw || !vh) return null;
  return qrOn(v, near ? squareOf(vw, vh) : whole(vw, vh, 900), c, false);
}
/** A382: QR-Code aus einem Foto oder Screenshot (z. B. per Nachricht bekommen), auch hell auf dunkel */
export async function readQrFile(file: Blob): Promise<string | null> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    for (const edge of [1200, 700]) { const t = await qrOn(bmp, whole(bmp.width, bmp.height, edge), document.createElement('canvas'), true); if (t) return t; }
    return null;
  } finally { bmp.close(); }
}
