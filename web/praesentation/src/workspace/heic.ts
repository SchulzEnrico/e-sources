/**
 * V331 (Enrico 08:30 „irgendwie nimmt er keine HEIC Bilder an“): Allgemeine Regel „Jedes Bild ist lesbar, egal aus
 * welchem Gerät“. iPhone-Fotos kommen als HEIC/HEIF; Chrome und Edge können sie nicht selbst lesen (Safari schon).
 * Darum läuft jedes Bild vor dem Verkleinern, Zuschneiden oder Einfügen durch `readableImage`:
 *  1. kein HEIC → bleibt, wie es ist;
 *  2. HEIC, das der Browser selbst lesen kann (Safari) → im Browser zu JPEG;
 *  3. sonst → Wandler heic-to (libheif) einmalig nachladen und zu JPEG wandeln.
 * Das Foto selbst verlässt das Gerät dabei nie – geladen wird nur der Wandler (rund 3 MB, erst beim ersten HEIC).
 * Klappt nichts davon, kommt die Datei unverändert zurück und die Stelle meldet wie bisher, dass sie das Bild nicht lesen kann.
 */

/** Fest eingestellte Fassung, damit sich der Wandler nie unbemerkt ändert */
export const HEIC_LIB = 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.min.js';
export const HEIC_EXT = ['heic', 'heif'] as const;
/** Für Dateiauswahlen: HEIC ausdrücklich anbieten (Endung und Mime-Typ, weil Chrome den Typ oft leer lässt) */
export const HEIC_ACCEPT = '.heic,.heif,image/heic,image/heif';
/** JPEG-Güte der Umwandlung; danach verkleinert jede Stelle ohnehin selbst */
export const HEIC_QUALITY = 0.92;

type Named = { type?: string; name?: string };

export function isHeicFile(f: Named): boolean {
  const t = (f.type ?? '').toLowerCase();
  if (t === 'image/heic' || t === 'image/heif' || t === 'image/heic-sequence' || t === 'image/heif-sequence') return true;
  const ext = (f.name ?? '').toLowerCase().split('.').pop() ?? '';
  return (HEIC_EXT as readonly string[]).includes(ext);
}

/** Ist das eine Bilddatei? Auch HEIC mit leerem Typ zählt. */
export function isImageFile(f: Named): boolean {
  return (f.type ?? '').toLowerCase().startsWith('image/') || isHeicFile(f);
}

/** Dateiname mit .jpg statt .heic/.heif */
export function jpgName(name: string): string {
  if (!name) return 'Bild.jpg';
  return /\.(heic|heif)$/i.test(name) ? name.replace(/\.(heic|heif)$/i, '.jpg') : `${name}.jpg`;
}

/** Hängt an eine Dateiauswahl HEIC an, falls sie es noch nicht anbietet */
export function withHeic(accept: string): string {
  return /heic/i.test(accept) ? accept : `${accept},${HEIC_ACCEPT}`;
}

type Convert = (blob: Blob) => Promise<Blob>;
let lib: Promise<Convert> | null = null;
let native: ((blob: Blob) => Promise<Blob | null>) | null = null;

/** Nur für Tests: Wandler und Browser-Lesen ersetzen (null = wieder wie im Browser) */
export function setHeicDecoders(d: { lib?: Convert | null; native?: ((blob: Blob) => Promise<Blob | null>) | null }): void {
  if ('lib' in d) lib = d.lib ? Promise.resolve(d.lib) : null;
  if ('native' in d) native = d.native ?? null;
}

function loadLib(): Promise<Convert> {
  if (!lib) {
    lib = import(/* @vite-ignore */ HEIC_LIB).then(
      (m: { heicTo: (o: { blob: Blob; type: string; quality: number }) => Promise<Blob> }) => (blob: Blob) =>
        m.heicTo({ blob, type: 'image/jpeg', quality: HEIC_QUALITY }),
    );
    lib.catch(() => (lib = null)); // beim nächsten HEIC neu versuchen (z. B. nach einem Netzaussetzer)
  }
  return lib;
}

/** Safari: kann HEIC selbst lesen – dann ohne Nachladen im Browser zu JPEG */
async function nativeJpeg(blob: Blob): Promise<Blob | null> {
  if (native) return native(blob);
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return null;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } catch {
    return null;
  }
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  const g = c.getContext('2d');
  if (!g || !c.width) return (bmp.close(), null);
  g.drawImage(bmp, 0, 0);
  bmp.close();
  return new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', HEIC_QUALITY));
}

/** Die allgemeine Regel: macht aus jedem HEIC ein JPEG; alles andere bleibt unverändert */
export async function readableImage<T extends Blob>(file: T): Promise<T | File> {
  if (!isHeicFile(file as Named)) return file;
  const name = jpgName((file as Named).name ?? '');
  let out: Blob | null = await nativeJpeg(file).catch(() => null);
  if (!out) {
    try {
      out = await (await loadLib())(file);
    } catch {
      out = null;
    }
  }
  if (!out || !out.size) return file;
  return new File([out], name, { type: 'image/jpeg', lastModified: Date.now() });
}
