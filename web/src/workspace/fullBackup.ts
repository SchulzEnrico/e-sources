/**
 * A480 (F-80, Schritt 4; Entscheidungen 3 bis 5): „Alles sichern“ – eine Datei mit Arbeitsfläche, Bildern, Dokumenten, Ton,
 * Handschrift und den Einstellungen dieses Geräts. Sie dient dem Umzug vom Browser in die Desktop-App und als tägliche
 * Sicherung dort. Die Datei ist ein gewöhnliches ZIP: Bilder und Dokumente lassen sich auch ohne E-Sources öffnen, und
 * `arbeitsflaeche.json` darin ist dieselbe Datei wie „Als Datei speichern …“.
 *
 * Nie enthalten: Schlüssel für den Abgleich (Gist) und alles aus ES-zen. Die Datei ist unverschlüsselt; ES-zen zieht mit
 * „Neues Gerät verbinden“ oder seiner eigenen Sicherung um (Schutzregeln aus Doc A362).
 *
 * Geschrieben und gelesen wird Stück für Stück, damit große Bestände den Arbeitsspeicher nicht füllen.
 */
import { crc32 } from './zipRead';
import { readTransferFile, toTransferFile, type TransferFile } from './transfer';
import { fromFile } from './deviceMerge';
import { stampWs, storeImported, WORKSPACE_KEY } from './storage';
import { FULL_BACKUP_TEXT as T } from './terms';
import type { Workspace } from './types';

export const BACKUP_FORMAT = 'e-sources-sicherung';
export const BACKUP_VERSION = 1;
const WS_FILE = 'arbeitsflaeche.json';
const INFO_FILE = 'sicherung.json';

/** Gerätespeicher mit Dateien; Name der Datenbank und des Fachs wie in imageStore, docStore, audioStore und inkStore. */
export const STORES = [
  { db: 'esource.images', store: 'pics', dir: 'Bilder' },
  { db: 'esource.docs', store: 'files', dir: 'Dokumente' },
  { db: 'esource.audio', store: 'clips', dir: 'Ton' },
  { db: 'esource.ink', store: 'ink', dir: 'Handschrift' },
] as const;
type Dir = (typeof STORES)[number]['dir'];
type Rec = Record<string, unknown> & { id: string };

// ---------------------------------------------------------------- Einstellungen
/** Darf dieser Eintrag des Gerätespeichers in die Datei? Schlüssel, ES-zen, Arbeitsfläche und Zeitmarken nie. */
export function mayBackUp(key: string, value: string): boolean {
  if (!/^(esource\.|es-|es\.)/.test(key)) return false;
  if (/^esource\.(zen\.|gist\.|sync\.|workspace|device\.id)/.test(key)) return false;
  return !/gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}/.test(value);
}
function settingsHere(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const v = k === null ? null : localStorage.getItem(k);
    if (k !== null && v !== null && mayBackUp(k, v)) out[k] = v;
  }
  return out;
}

// ---------------------------------------------------------------- Datenbanken
function openDb(name: string, store: string): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(store)) r.result.createObjectStore(store, { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error ?? new Error(name));
  });
}
function ask<T>(d: IDBDatabase, store: string, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, fail) => {
    const tx = d.transaction(store, mode);
    const q = work(tx.objectStore(store));
    tx.oncomplete = () => ok(q.result);
    tx.onerror = tx.onabort = () => fail(tx.error ?? new Error(store));
  });
}

// ---------------------------------------------------------------- Schreiben
const enc = new TextEncoder();
type Sink = (part: Uint8Array) => Promise<void>;
/** Größer kann ein einfaches ZIP nicht werden */
const LIMIT = 0xffffffff;

/** ZIP Stück für Stück: Inhalte bleiben ungepackt (Bilder, PDF und Ton sind es schon). */
export function zipWriter(sink: Sink) {
  const central: Uint8Array[] = [];
  let offset = 0;
  const put = async (b: Uint8Array) => {
    offset += b.length;
    await sink(b);
  };
  const head = (sig: number, name: Uint8Array, size: number, crc: number, at?: number): Uint8Array => {
    const c = at !== undefined;
    const h = new Uint8Array((c ? 46 : 30) + name.length);
    const v = new DataView(h.buffer);
    const o = c ? 2 : 0;
    v.setUint32(0, sig, true);
    v.setUint16(4, 20, true);
    if (c) v.setUint16(6, 20, true);
    v.setUint16(6 + o, 0x0800, true); // Namen in UTF-8
    v.setUint16(12 + o, 0x0021, true); // 1.1.1980: ein gültiges Datum, der echte Zeitpunkt steht in sicherung.json
    v.setUint32(14 + o, crc, true);
    v.setUint32(18 + o, size, true);
    v.setUint32(22 + o, size, true);
    v.setUint16(26 + o, name.length, true);
    if (c) v.setUint32(42, at, true);
    h.set(name, c ? 46 : 30);
    return h;
  };
  return {
    async add(path: string, data: Uint8Array) {
      const name = enc.encode(path);
      if (offset + data.length + 1e6 > LIMIT || central.length >= 65000) throw new Error(T.tooBig);
      const crc = crc32(data);
      central.push(head(0x02014b50, name, data.length, crc, offset));
      await put(head(0x04034b50, name, data.length, crc));
      if (data.length) await put(data);
    },
    async end() {
      const start = offset;
      for (const c of central) await put(c);
      const e = new Uint8Array(22);
      const v = new DataView(e.buffer);
      v.setUint32(0, 0x06054b50, true);
      v.setUint16(8, central.length, true);
      v.setUint16(10, central.length, true);
      v.setUint32(12, offset - start, true);
      v.setUint32(16, start, true);
      await put(e);
    },
  };
}

interface FileNote {
  dir: Dir;
  path: string;
  /** Datensatz ohne Inhalt */
  rec: Rec;
}
export interface BackupInfo {
  format: typeof BACKUP_FORMAT;
  version: number;
  savedAt: string;
  device: string;
  settings: Record<string, string>;
  files: FileNote[];
}
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'video/mp4': 'mp4' };
/** Lesbarer, eindeutiger Name in der Datei: laufende Nummer, dazu der eigene Name eines Dokuments */
export function pathOf(dir: Dir, n: number, rec: Rec): string {
  const nr = String(n).padStart(4, '0');
  if (dir === 'Handschrift') return `${dir}/${nr}.json`;
  const own = typeof rec.name === 'string' ? rec.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/^\.+/, '').slice(-80) : '';
  if (own) return `${dir}/${nr} ${own}`;
  return `${dir}/${nr}.${EXT[String(rec.mime ?? '').split(';')[0]] ?? 'bin'}`;
}

/** Alles sichern. `sink` bekommt die Datei der Reihe nach. Gibt Zahlen zurück, damit die Oberfläche sie nennen kann. */
export async function writeFullBackup(ws: Workspace, device: string, sink: Sink, now = new Date()): Promise<Counts> {
  const zip = zipWriter(sink);
  await zip.add(WS_FILE, enc.encode(JSON.stringify(toTransferFile(ws, device, now))));
  const files: FileNote[] = [];
  for (const { db, store, dir } of STORES) {
    const d = await openDb(db, store);
    try {
      const keys = await ask(d, store, 'readonly', (s) => s.getAllKeys());
      let n = 0;
      for (const key of keys) {
        const rec = await ask<Rec | undefined>(d, store, 'readonly', (s) => s.get(key));
        if (!rec) continue; // inzwischen gelöscht
        const { blob, handle: _handle, strokes, ...meta } = rec as Rec & { blob?: Blob; handle?: unknown; strokes?: unknown };
        const path = pathOf(dir, ++n, rec);
        await zip.add(path, blob instanceof Blob ? new Uint8Array(await blob.arrayBuffer()) : enc.encode(JSON.stringify(strokes ?? null)));
        files.push({ dir, path, rec: meta as Rec });
      }
    } finally {
      d.close();
    }
  }
  const info: BackupInfo = { format: BACKUP_FORMAT, version: BACKUP_VERSION, savedAt: now.toISOString(), device, settings: settingsHere(), files };
  await zip.add(INFO_FILE, enc.encode(JSON.stringify(info)));
  await zip.end();
  return countsOf(ws, files);
}

export interface Counts {
  notes: number;
  sources: number;
  files: Record<Dir, number>;
}
export function countsOf(ws: Workspace, files: { dir: Dir }[]): Counts {
  const n = (dir: Dir) => files.filter((f) => f.dir === dir).length;
  return { notes: (ws.notes ?? []).length, sources: ws.bookmarks.length, files: { Bilder: n('Bilder'), Dokumente: n('Dokumente'), Ton: n('Ton'), Handschrift: n('Handschrift') } };
}

const two = (n: number) => String(n).padStart(2, '0');
export const localDay = (d: Date): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** Dateiname wie in desktop/e-sources/main.js, dort bestimmt ihn die App selbst */
export const backupName = (d = new Date()): string => `E-Sources ${localDay(d)} ${two(d.getHours())}-${two(d.getMinutes())}.zip`;

// ---------------------------------------------------------------- Lesen
interface Entry {
  at: number;
  size: number;
  crc: number;
}
const bytes = async (b: Blob, from: number, to: number) => new Uint8Array(await b.slice(from, to).arrayBuffer());

/** Inhaltsverzeichnis lesen, ohne die Datei ganz zu laden */
export async function zipIndex(file: Blob): Promise<Map<string, Entry>> {
  const tailAt = Math.max(0, file.size - 65557);
  const tail = await bytes(file, tailAt, file.size);
  const tv = new DataView(tail.buffer);
  let e = tail.length - 22;
  while (e >= 0 && tv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error(T.broken);
  const size = tv.getUint32(e + 12, true);
  const start = tv.getUint32(e + 16, true);
  const dir = await bytes(file, start, start + size);
  const v = new DataView(dir.buffer);
  const out = new Map<string, Entry>();
  let p = 0;
  for (let k = tv.getUint16(e + 10, true); k > 0; k--) {
    if (p + 46 > dir.length || v.getUint32(p, true) !== 0x02014b50 || v.getUint16(p + 10, true) !== 0) throw new Error(T.broken);
    const n = v.getUint16(p + 28, true);
    out.set(new TextDecoder().decode(dir.subarray(p + 46, p + 46 + n)), { crc: v.getUint32(p + 16, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
async function entry(file: Blob, index: Map<string, Entry>, path: string): Promise<Uint8Array> {
  const x = index.get(path);
  if (!x) throw new Error(T.broken);
  const h = new DataView((await bytes(file, x.at, x.at + 30)).buffer);
  if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Error(T.broken);
  const from = x.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
  const data = await bytes(file, from, from + x.size);
  if (data.length !== x.size || crc32(data) !== x.crc) throw new Error(T.broken);
  return data;
}

export const looksLikeBackup = async (file: Blob): Promise<boolean> => {
  const b = await bytes(file, 0, 4);
  return b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
};

export interface OpenBackup {
  info: BackupInfo;
  workspace: TransferFile;
  counts: Counts;
  restore: () => Promise<void>;
}
/** Datei öffnen und ganz prüfen. Erst `restore` ändert etwas; vorher steht fest, dass jeder Inhalt lesbar ist. */
export async function openFullBackup(file: Blob): Promise<OpenBackup> {
  const index = await zipIndex(file);
  if (!index.has(INFO_FILE) || !index.has(WS_FILE)) throw new Error(T.notOurs);
  const text = async (p: string) => new TextDecoder().decode(await entry(file, index, p));
  const info = JSON.parse(await text(INFO_FILE)) as BackupInfo;
  if (info.format !== BACKUP_FORMAT) throw new Error(T.notOurs);
  if (!(info.version <= BACKUP_VERSION)) throw new Error(T.newer);
  const read = readTransferFile(await text(WS_FILE));
  if (!read.ok) throw new Error(read.error);
  const files = (Array.isArray(info.files) ? info.files : []).filter((f) => STORES.some((s) => s.dir === f?.dir) && typeof f?.rec?.id === 'string');
  for (const f of files) await entry(file, index, f.path);
  return {
    info,
    workspace: read.file,
    counts: countsOf(read.file.workspace, files),
    restore: async () => {
      // Zuerst die Dateien: Bricht es hier ab (Speicher voll), ist an der Arbeitsfläche noch nichts geändert.
      for (const { db, store, dir } of STORES) {
        const mine = files.filter((f) => f.dir === dir);
        if (!mine.length) continue;
        const d = await openDb(db, store);
        try {
          for (const f of mine) {
            const data = await entry(file, index, f.path);
            const rec = dir === 'Handschrift' ? { ...f.rec, strokes: JSON.parse(new TextDecoder().decode(data)) } : { ...f.rec, blob: new Blob([data as BlobPart], { type: String(f.rec.mime ?? '') }) };
            await ask(d, store, 'readwrite', (s) => s.put(rec));
          }
        } finally {
          d.close();
        }
      }
      // A522: Desks dieses Geräts aus der Datei; ist es die Datei eines anderen, kommt dessen Desk als Kopie hierher
      const ws = fromFile(read.file.workspace);
      storeImported(ws);
      // storeImported schweigt, wenn der Speicher voll ist
      if (localStorage.getItem(WORKSPACE_KEY) !== stampWs(ws)) throw new Error(T.full);
      for (const [k, v] of Object.entries(info.settings ?? {})) {
        if (typeof v !== 'string' || !mayBackUp(k, v)) continue;
        try {
          localStorage.setItem(k, v);
        } catch {
          break; // Einstellungen sind Komfort, die Daten stehen schon
        }
      }
    },
  };
}

/** Im Browser: die ganze Datei als Blob, die Stücke darf der Browser auf die Platte auslagern */
export async function fullBackupFile(ws: Workspace, device: string): Promise<{ file: File; counts: Counts }> {
  const parts: Blob[] = [];
  const now = new Date();
  const counts = await writeFullBackup(ws, device, async (p) => void parts.push(new Blob([p as BlobPart])), now);
  return { file: new File(parts, backupName(now), { type: 'application/zip' }), counts };
}
