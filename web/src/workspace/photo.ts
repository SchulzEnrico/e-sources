/**
 * V305 (Enrico 11:08 „die Möglichkeit anbieten, dort richtige Profilbilder einzusetzen“): Bild für ein Kennzeichen.
 * Das gewählte Bild wird mittig quadratisch zugeschnitten und auf PHOTO_PX verkleinert (JPEG), damit es klein in der
 * Arbeitsfläche liegt und mit dem Abgleich mitreisen kann (3–8 KB statt Megabytes). Nur im Browser.
 */
import { cleanPhoto } from './profile';
import { HEIC_ACCEPT, readableImage } from './heic';

export const PHOTO_PX = 96;
export const PHOTO_ACCEPT = `image/jpeg,image/png,image/webp,image/gif,${HEIC_ACCEPT}`;

/** Zuschnitt: mittiges Quadrat der kürzeren Seite. */
export function squareCrop(w: number, h: number): { sx: number; sy: number; s: number } {
  const s = Math.min(w, h);
  return { sx: Math.round((w - s) / 2), sy: Math.round((h - s) / 2), s };
}

/** Datei → verkleinerte data-URL; null, wenn der Browser das Bild nicht lesen kann. */
export async function photoFromFile(input: File): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  const file = await readableImage(input); // V331: HEIC (iPhone) wird zuerst JPEG
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const { sx, sy, s } = squareCrop(img.naturalWidth, img.naturalHeight);
    if (!s) return null;
    const c = document.createElement('canvas');
    c.width = PHOTO_PX;
    c.height = PHOTO_PX;
    const g = c.getContext('2d');
    if (!g) return null;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, s, s, 0, 0, PHOTO_PX, PHOTO_PX);
    for (const q of [0.85, 0.7, 0.55]) {
      const out = cleanPhoto(c.toDataURL('image/jpeg', q));
      if (out) return out;
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
