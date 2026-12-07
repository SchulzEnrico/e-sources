/**
 * V190 (F-148 Stufe D2, Doc „V188 – Word und Excel im Portal“, W23/W24): Speichern eines geänderten Dokuments.
 * 1. Immer in E-Sources (Gerätespeicher): der vorige Stand wird eine Fassung mit Datum und Person (letzte 10).
 * 2. „Ins Original speichern“ (Chrome/Edge, File System Access): einmal erlauben, danach schreibt E-Sources direkt in
 *    die Datei auf dem Rechner. Wurde die Datei ohne Zugang geöffnet, fragt der Browser einmal, wohin.
 * 3. Sonst (Safari, iPhone, iPad, Firefox): „Als Datei sichern …“ lädt die geänderte Datei herunter.
 */
import type { Dispatch } from 'react';
import type { Action } from '../workspace/useWorkspace';
import * as Dc from '../workspace/docs';
import { delDoc, getDoc, putDoc, type StoredDoc } from '../workspace/docStore';

interface Writable {
  write(data: Blob): Promise<void>;
  close(): Promise<void>;
}
interface FileHandle {
  kind?: string;
  name?: string;
  createWritable(): Promise<Writable>;
  queryPermission?(o: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission?(o: { mode: 'readwrite' }): Promise<PermissionState>;
}
type PickerWin = Window & {
  showSaveFilePicker?: (o: { suggestedName?: string }) => Promise<FileHandle>;
  showOpenFilePicker?: (o: { multiple?: boolean; types?: { description: string; accept: Record<string, string[]> }[] }) => Promise<(FileHandle & { getFile(): Promise<File> })[]>;
};

/** Kann dieser Browser direkt in eine Datei schreiben (Chrome/Edge am Rechner)? */
export const canWriteOriginal = (): boolean => typeof window !== 'undefined' && typeof (window as PickerWin).showSaveFilePicker === 'function';

/** Dateien mit Zugang öffnen (Chrome/Edge); sonst `null` – dann nimmt die App das versteckte Datei-Feld. */
export async function openWithHandles(accept: string[]): Promise<{ file: File; handle: unknown }[] | null> {
  const w = window as PickerWin;
  if (typeof w.showOpenFilePicker !== 'function') return null;
  try {
    const hs = await w.showOpenFilePicker({ multiple: true, types: [{ description: 'Dokumente', accept: { 'application/octet-stream': accept } }] });
    return Promise.all(hs.map(async (h) => ({ file: await h.getFile(), handle: h as unknown })));
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return [];
    return null;
  }
}

/** `at` = Zeitpunkt der neuen Fassung des vorigen Stands (V194: für „Rückgängig“). */
export type SaveResult = { ok: true; size: number; at: string } | { ok: false; why: string };

/** Neuer Inhalt in E-Sources; der vorige Stand wird Fassung (W24). */
export async function saveInApp(doc: Dc.DocFile, bytes: Uint8Array | Blob, by: string | undefined, dispatch: Dispatch<Action>): Promise<SaveResult> {
  const stored = await getDoc(doc.id);
  if (!stored) return { ok: false, why: 'Der Inhalt liegt nicht auf diesem Gerät.' };
  const at = new Date().toISOString();
  const prev: Dc.DocVer = { at, ...(stored.blob.size !== undefined ? { size: stored.blob.size } : {}), ...(doc.savedBy || doc.by ? { by: doc.savedBy ?? doc.by } : {}) };
  if (!(await putDoc({ ...stored, id: Dc.versionKey(doc.id, at), handle: undefined }))) return { ok: false, why: 'Der Gerätespeicher ist nicht verfügbar.' };
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart], { type: stored.mime || doc.mime || 'application/octet-stream' });
  const next: StoredDoc = { ...stored, blob, at: Date.now() };
  if (!(await putDoc(next))) return { ok: false, why: 'Der Gerätespeicher ist nicht verfügbar.' };
  const all = [...(doc.ver ?? []), prev];
  for (const old of all.slice(0, Math.max(0, all.length - Dc.DOC_VERSIONS))) void delDoc(Dc.versionKey(doc.id, old.at));
  dispatch({ type: 'docSaved', id: doc.id, size: blob.size, at, ...(by ? { by } : {}), prev });
  return { ok: true, size: blob.size, at };
}

/** Inhalt einer Fassung (W24). */
export async function versionBlob(doc: Dc.DocFile, at: string): Promise<Blob | undefined> {
  return (await getDoc(Dc.versionKey(doc.id, at)))?.blob;
}

/** W23: in die Originaldatei schreiben (Chrome/Edge) bzw. als Datei sichern (alle anderen). */
export async function saveOriginal(doc: Dc.DocFile): Promise<{ how: 'original' | 'download' | 'cancel'; why?: string }> {
  const stored = await getDoc(doc.id);
  if (!stored) return { how: 'cancel', why: 'Der Inhalt liegt nicht auf diesem Gerät.' };
  const w = window as PickerWin;
  let h = stored.handle as FileHandle | undefined;
  try {
    if (h && typeof h.createWritable === 'function') {
      const perm = (await h.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
      if (perm !== 'granted' && (await h.requestPermission?.({ mode: 'readwrite' })) !== 'granted') return { how: 'cancel', why: 'Schreiben in die Originaldatei wurde nicht erlaubt.' };
    } else if (typeof w.showSaveFilePicker === 'function') {
      h = await w.showSaveFilePicker({ suggestedName: doc.name });
      await putDoc({ ...stored, handle: h });
    } else {
      download(stored.blob, doc.name);
      return { how: 'download' };
    }
    const out = await h.createWritable();
    await out.write(stored.blob);
    await out.close();
    return { how: 'original' };
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return { how: 'cancel' };
    return { how: 'cancel', why: e instanceof Error ? e.message : String(e) };
  }
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
