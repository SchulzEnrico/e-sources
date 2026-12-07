/**
 * V189 (F-148 Stufe D1, Doc „V188 – Word und Excel im Portal“, Option D/B): eigener ZIP-Leser und -Schreiber ohne
 * Bibliothek. DOCX und XLSX sind ZIP-Pakete; Auspacken mit `DecompressionStream('deflate-raw')` (alle aktuellen
 * Browser, auch iPhone/iPad, und Node 22 für die Tests). Nichts verlässt das Gerät.
 * Der Schreiber (`writeZip`) dient den Tests und später D2 („nur Geändertes wird ins Original-Paket geschrieben“):
 * unveränderte Einträge werden roh (schon gepackt) übernommen.
 */

export interface ZipEntry {
  name: string;
  /** 0 = gespeichert, 8 = deflate */
  method: number;
  /** gepackte Bytes, so wie sie im Paket stehen */
  raw: Uint8Array;
  size: number;
  crc: number;
}

export class ZipError extends Error {}

const u16 = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u32 = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

/** Liest das Inhaltsverzeichnis eines ZIP-Pakets (ohne auszupacken). */
export function readZip(buf: ArrayBuffer | Uint8Array): Map<string, ZipEntry> {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (u32(b, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ZipError('kein ZIP-Paket');
  const count = u16(b, eocd + 10);
  let p = u32(b, eocd + 16);
  const out = new Map<string, ZipEntry>();
  const dec = new TextDecoder();
  for (let k = 0; k < count; k++) {
    if (u32(b, p) !== 0x02014b50) throw new ZipError('Inhaltsverzeichnis beschädigt');
    const method = u16(b, p + 10);
    const crc = u32(b, p + 16);
    const csize = u32(b, p + 20);
    const size = u32(b, p + 24);
    const nlen = u16(b, p + 28);
    const elen = u16(b, p + 30);
    const clen = u16(b, p + 32);
    const local = u32(b, p + 42);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + elen + clen;
    if (u32(b, local) !== 0x04034b50) throw new ZipError(`Eintrag „${name}“ beschädigt`);
    const start = local + 30 + u16(b, local + 26) + u16(b, local + 28);
    if (start + csize > b.length) throw new ZipError(`Eintrag „${name}“ abgeschnitten`);
    if (!name.endsWith('/')) out.set(name, { name, method, raw: b.subarray(start, start + csize), size, crc });
  }
  return out;
}

async function pipe(data: Uint8Array, t: { readable: ReadableStream; writable: WritableStream }): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Packt einen Eintrag aus. */
export async function unzipEntry(e: ZipEntry): Promise<Uint8Array> {
  if (e.method === 0) return e.raw;
  if (e.method === 8) return pipe(e.raw, new DecompressionStream('deflate-raw'));
  throw new ZipError(`Packart ${e.method} wird nicht unterstützt`);
}

/** Eintrag als Text (UTF-8); fehlt er, `undefined`. */
export async function zipText(z: Map<string, ZipEntry>, name: string): Promise<string | undefined> {
  const e = z.get(name) ?? [...z.values()].find((x) => x.name.toLowerCase() === name.toLowerCase());
  return e ? new TextDecoder().decode(await unzipEntry(e)) : undefined;
}

// ---------- Schreiben ----------

let CRC: Uint32Array | null = null;
export function crc32(d: Uint8Array): number {
  if (!CRC) {
    CRC = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Neuer Eintrag aus Inhalt; `deflate` packt mit `CompressionStream`. */
export async function zipEntryOf(name: string, data: Uint8Array | string, deflate = true): Promise<ZipEntry> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const raw = deflate ? await pipe(bytes, new CompressionStream('deflate-raw')) : bytes;
  return { name, method: deflate ? 8 : 0, raw, size: bytes.length, crc: crc32(bytes) };
}

/** Schreibt ein ZIP-Paket aus Einträgen (Reihenfolge bleibt). */
export function writeZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.name);
    const h = new Uint8Array(30 + name.length);
    const v = new DataView(h.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x0800, true); // Namen in UTF-8
    v.setUint16(8, e.method, true);
    v.setUint32(14, e.crc, true);
    v.setUint32(18, e.raw.length, true);
    v.setUint32(22, e.size, true);
    v.setUint16(26, name.length, true);
    h.set(name, 30);
    const c = new Uint8Array(46 + name.length);
    const w = new DataView(c.buffer);
    w.setUint32(0, 0x02014b50, true);
    w.setUint16(4, 20, true);
    w.setUint16(6, 20, true);
    w.setUint16(8, 0x0800, true);
    w.setUint16(10, e.method, true);
    w.setUint32(16, e.crc, true);
    w.setUint32(20, e.raw.length, true);
    w.setUint32(24, e.size, true);
    w.setUint16(28, name.length, true);
    w.setUint32(42, offset, true);
    c.set(name, 46);
    parts.push(h, e.raw);
    central.push(c);
    offset += h.length + e.raw.length;
  }
  const cdSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const x = new DataView(end.buffer);
  x.setUint32(0, 0x06054b50, true);
  x.setUint16(8, entries.length, true);
  x.setUint16(10, entries.length, true);
  x.setUint32(12, cdSize, true);
  x.setUint32(16, offset, true);
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
  let o = 0;
  for (const a of all) (out.set(a, o), (o += a.length));
  return out;
}
