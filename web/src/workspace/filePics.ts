/**
 * A518 (F-158, F-206, F-51): Bilder in Dateien zum Weitergeben. Slot-, Pad- und Desk-Layout-Datei nehmen die Bilder im Text ihrer
 * Notizen und die Titelbilder mit (`pics`). Auf dem Gerät liegen sie in `imageStore.ts`, der Abgleich fasst sie nicht an (F-215 B1).
 *
 * Ein Bild behält seinen Schlüssel, der Text bleibt dadurch gleich. Beim Laden kommt nur dazu, was es hier noch nicht gibt, ein
 * vorhandenes wird nie überschrieben. Ältere Fassungen übersehen `pics`, darum bleibt die Fassung der Dateien. Nach „Rückgängig“
 * räumt `sweepPics` sie nach einem Tag weg.
 */
import { type Pic, PIC_EVENT, getPic, putPic } from './imageStore';
import { imgRefs } from './noteDoc';
import { samplePic } from './samplePics';
import type { Note } from './types';

export interface FilePic {
  id: string;
  mime: string;
  w: number;
  h: number;
  /** Bild als Base64 */
  data: string;
}
type WithNotes = { notes?: Note[] };

/** So viel nehmen die Bilder einer Datei zusammen höchstens ein (in Byte). Was darüber liegt, fehlt und wird gemeldet. */
export const FILE_PICS_MAX = 60_000_000;
const KEY = /^[A-Za-z0-9_-]{1,80}$/;
const FORMATS = ['e-sources-slot', 'e-sources-pad', 'e-sources-desk-layout'];

/** Schlüssel aller Bilder, die in diesen Notizen zu sehen sind; mitgebrachte (Beispielprojekt) hat jedes Gerät. */
export function picIds(notes: readonly Note[] | undefined): string[] {
  const ids = (notes ?? []).flatMap((n) => [...imgRefs(n.text), ...(n.cover?.img ? [n.cover.img] : [])]);
  return [...new Set(ids)].filter((id) => KEY.test(id) && !samplePic(id));
}

function toBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
/** Art des Bildes an seinen ersten Bytes; null = keins, das E-Sources selbst anlegt. */
function mimeOf(b: Uint8Array): string | null {
  const at = (i: number, ...x: number[]) => x.every((v, k) => b[i + k] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  return at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50) ? 'image/webp' : null;
}

/** Datei samt ihren Bildern; `missing` = so viele liegen nicht auf diesem Gerät oder passen nicht mehr hinein. */
export async function withPics<T extends WithNotes>(file: T, get: (id: string) => Promise<Pic | undefined> = getPic, max = FILE_PICS_MAX): Promise<{ file: T & { pics?: FilePic[] }; missing: number }> {
  const ids = picIds(file.notes);
  const pics: FilePic[] = [];
  let size = 0;
  for (const id of ids) {
    const p = await get(id).catch(() => undefined);
    if (!p || size + p.blob.size > max) continue;
    const bytes = new Uint8Array(await p.blob.arrayBuffer());
    const mime = mimeOf(bytes);
    if (!mime) continue;
    size += bytes.length;
    pics.push({ id, mime, w: p.w, h: p.h, data: toBase64(bytes) });
  }
  return { file: pics.length ? { ...file, pics } : file, missing: ids.length - pics.length };
}

/** Datei mit Notizen und Bildern; null = keine der drei Arten. */
function parsePart(text: string): { notes: Note[]; pics: unknown } | null {
  let d: { format?: unknown; notes?: unknown; pics?: unknown } | null;
  try {
    d = JSON.parse(text) as typeof d;
  } catch {
    return null;
  }
  if (!d || !FORMATS.includes(d.format as string) || !Array.isArray(d.notes)) return null;
  const notes = d.notes.flatMap((n: Partial<Note> | null) => (n && typeof n === 'object' ? [{ text: typeof n.text === 'string' ? n.text : '', cover: typeof n.cover?.img === 'string' ? n.cover : undefined } as Note] : []));
  return { notes, pics: d.pics };
}
const shownIds = (text: string): string[] => (/es-img:|"img"/.test(text) ? picIds(parsePart(text)?.notes) : []);

/** Bilder einer Datei prüfen: nur solche, die ihre Notizen zeigen. */
export function readPics(text: string): { id: string; mime: string; w: number; h: number; bytes: Uint8Array<ArrayBuffer> }[] {
  if (!text.includes('"pics"')) return [];
  const d = parsePart(text);
  if (!d || !Array.isArray(d.pics)) return [];
  const shown = new Set(picIds(d.notes));
  const num = (v: unknown) => (typeof v === 'number' && v > 0 && v < 100_000 ? Math.round(v) : 0);
  return d.pics.flatMap((p: Partial<FilePic> | null) => {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || typeof p.data !== 'string' || !shown.delete(p.id)) return [];
    try {
      const bytes = Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0));
      const mime = mimeOf(bytes);
      return mime ? [{ id: p.id, mime, w: num(p.w), h: num(p.h), bytes }] : [];
    } catch {
      return [];
    }
  });
}

/**
 * Text einer gewählten Datei; ihre Bilder liegen danach schon auf dem Gerät, bevor die Notizen erscheinen. A519: `missing` = so
 * viele Bilder ihrer Notizen gibt es hier trotzdem nicht (waren nicht in der Datei oder der Speicher des Geräts nimmt sie nicht).
 */
export async function readPart(f: Blob, store: { get: (id: string) => Promise<Pic | undefined>; put: (p: Pic) => Promise<boolean> } = { get: getPic, put: putPic }): Promise<{ text: string; missing: number }> {
  const text = await f.text();
  let added = 0;
  for (const p of readPics(text)) {
    if (await store.get(p.id)) continue;
    if (await store.put({ id: p.id, mime: p.mime, w: p.w, h: p.h, at: Date.now(), blob: new Blob([p.bytes], { type: p.mime }) })) added++;
  }
  if (added && typeof window !== 'undefined') window.dispatchEvent(new Event(PIC_EVENT));
  let missing = 0;
  for (const id of shownIds(text)) if (!(await store.get(id).catch(() => undefined))) missing++;
  return { text, missing };
}
