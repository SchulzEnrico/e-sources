/**
 * V190 (F-148 D1-Rest, Doc „V188 – Word und Excel im Portal“, W7): Volltext der Dokumente für die Suche. Der Text
 * entsteht auf diesem Gerät aus dem Inhalt im Gerätespeicher (Word, Excel, Text; seit V315 Pages/Numbers/Keynote) und liegt nur hier im Speicher –
 * abgeglichen wird er nicht (der Inhalt ist ja auch nur hier). Rein bis auf den Zwischenspeicher (mit Test).
 */
import { readZip } from './zipRead';
import { readDocx } from './docxRead';
import { readXlsx } from './xlsxRead';
import type { DocKind } from './docs';
import { iworkText } from './iwaRead';

/** Höchstens so viel Text je Dokument (Zeichen). */
export const DOC_TEXT_MAX = 200_000;

const cache = new Map<string, string>();
let rev = 0;
const subs = new Set<() => void>();

export const docText = (id: string): string | undefined => cache.get(id);
export const docTextRev = (): number => rev;
export function setDocText(id: string, text: string | undefined): void {
  if (text === undefined) cache.delete(id);
  else cache.set(id, text.slice(0, DOC_TEXT_MAX));
  rev++;
  subs.forEach((f) => f());
}
export function onDocText(f: () => void): () => void {
  subs.add(f);
  return () => void subs.delete(f);
}

/** Text eines Dokuments aus seinem Inhalt; andere Arten (PDF, Bild) haben keinen. */
export async function textFrom(kind: DocKind, bytes: ArrayBuffer | Uint8Array): Promise<string | undefined> {
  try {
    if (kind === 'word') return (await readDocx(readZip(bytes))).text;
    if (kind === 'excel') return (await readXlsx(readZip(bytes))).text;
    // V315: Pages, Numbers, Keynote (Texte aus `Index/*.iwa`); V318 auch iWork ’09 (`index.xml(.gz)`, `index.apxl(.gz)`)
    if (kind === 'iwork') return await iworkText(readZip(bytes), DOC_TEXT_MAX);
    if (kind === 'text') return new TextDecoder().decode(bytes instanceof Uint8Array ? bytes.subarray(0, DOC_TEXT_MAX * 2) : new Uint8Array(bytes, 0, Math.min(bytes.byteLength, DOC_TEXT_MAX * 2)));
  } catch {
    /* unlesbar – dann ohne Volltext */
  }
  return undefined;
}

const fold = (x: string) => x.toLocaleLowerCase('de').normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Ausschnitt um den ersten Treffer („… Lackieranlage bis KW 12 …“), höchstens `len` Zeichen. */
export function snippetOf(text: string, query: string, len = 90): string {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length || !text) return '';
  const flat = text.replace(/\s+/g, ' ');
  const hay = fold(flat);
  let at = -1;
  for (const w of words) {
    const i = hay.indexOf(w);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return '';
  const start = Math.max(0, at - Math.floor(len / 3));
  const end = Math.min(flat.length, start + len);
  return `${start > 0 ? '… ' : ''}${flat.slice(start, end).trim()}${end < flat.length ? ' …' : ''}`;
}
