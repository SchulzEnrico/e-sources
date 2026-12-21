/**
 * Verbundener Ordner am Rechner: einmal wählen, danach holt ES-zen neue Dateien aus „1 Für ES-zen“ und legt die Sicherung in
 * „2 Aus ES-zen“ ab – beim Öffnen, beim Zurückkehren, jede Minute und nach Änderungen. Technik wie der Briefkasten in E-Sources
 * (Zugriff in IndexedDB). Safari, iPhone und iPad kennen keinen Ordnerzugriff; dort kommt alles über den Abgleich.
 * Gelöscht wird im Ordner nie etwas.
 */
import { BEFORE, FEEDBACK, IN, OUT, outFile, outMark, takeFile, takenText } from './folderData';
import { subFeedback } from './feedbackStore';
import { SyncError } from './sync';
import { type Shelf, postHere, stopPost, takePost } from './post';
import { current, onChange, update } from './store';
import { isGuest } from './keep';

interface FileH { kind: 'file'; name: string; getFile(): Promise<File>; createWritable(): Promise<{ write(t: string | Blob): Promise<void>; close(): Promise<void> }> }
type Ask = { mode: 'readwrite' };
export interface DirH { kind: 'directory'; name: string; values(): AsyncIterable<FileH | DirH>; getDirectoryHandle(n: string, o?: { create?: boolean }): Promise<DirH>; getFileHandle(n: string, o?: { create?: boolean }): Promise<FileH>; queryPermission?(o: Ask): Promise<PermissionState>; requestPermission?(o: Ask): Promise<PermissionState> }
type PickWin = { showDirectoryPicker?: (o: { id?: string; mode?: 'readwrite'; startIn?: string }) => Promise<DirH> };
export const canFolder = (): boolean => typeof window !== 'undefined' && typeof (window as unknown as PickWin).showDirectoryPicker === 'function';

export interface FolderState { status: 'off' | 'ask' | 'on' | 'error'; name?: string; /** auch Essen, Trinken, Gewicht und Befinden sichern */ all: boolean; /** Feedback ablegen */ fb: boolean; say?: string; error?: string; out?: number }
interface Saved { pid: string; dir: DirH; all: boolean; /** fehlt = an */ fb?: false }
let link: Saved | null = null;
let st: FolderState = { status: 'off', all: false, fb: true };
const subs = new Set<() => void>();
const set = (x: Partial<FolderState>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
export const subFolder = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
const NONE: FolderState = { status: 'off', all: false, fb: true };
/** Der Ordner gehört zu einem Profil – in einem anderen Profil ist er nicht verbunden */
export const folderState = (pid: string): FolderState => (link?.pid === pid ? st : NONE);

const db = (): Promise<IDBDatabase> => new Promise((ok, no) => { const r = indexedDB.open('esource-zen-ordner', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function idb<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> { const d = await db(); try { return await new Promise<T>((ok, no) => { const r = f(d.transaction('h', mode).objectStore('h')); r.onsuccess = () => ok(r.result as T); r.onerror = () => no(r.error); }); } finally { d.close(); } }
const keep = () => idb('readwrite', (s) => (link ? s.put(link, 'ordner') : s.delete('ordner')));

/** Unterordner finden – der Mac schreibt „ü“ manchmal aus zwei Zeichen */
async function sub(dir: DirH, name: string): Promise<DirH> {
  for await (const x of dir.values()) if (x.kind === 'directory' && x.name.normalize('NFC') === name.normalize('NFC')) return x;
  return dir.getDirectoryHandle(name, { create: true });
}
async function put(dir: DirH, name: string, text: string | Blob) { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(text); await w.close(); }

const shelf = async (out: DirH): Promise<Shelf> => {
  const dir = await sub(out, FEEDBACK);
  return {
    names: async () => { const l: string[] = []; for await (const x of dir.values()) if (x.kind === 'file') l.push(x.name.normalize('NFC')); return l; },
    read: async (n) => { for await (const x of dir.values()) if (x.kind === 'file' && x.name.normalize('NFC') === n) return (await x.getFile()).text(); return ''; },
    write: (n, d) => put(dir, n, d),
  };
};

let busy: Promise<void> | null = null;
let again = false;
let wrote = '';
let sayT = 0;
const tell = (say: string) => { set({ say }); window.clearTimeout(sayT); sayT = window.setTimeout(() => set({ say: undefined }), 2000); };
/** Alles Neue holen, danach die Sicherung schreiben. Läuft nie doppelt. */
export function runFolder(): Promise<void> {
  if (isGuest()) return Promise.resolve(); // A376: als Gast nie in einen Ordner des Geräts
  if (busy) { again = true; return busy; }
  busy = (async () => {
    do { again = false; await once(); } while (again);
  })().finally(() => { busy = null; });
  return busy;
}
async function once() {
  if (!link || (st.status !== 'on' && st.status !== 'error')) return;
  const { pid, dir, all, fb } = link;
  try {
    const ok = (await dir.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
    if (ok !== 'granted') { set({ status: 'ask' }); return; }
    const files: FileH[] = [];
    for await (const x of (await sub(dir, IN)).values()) if (x.kind === 'file' && /\.json$/i.test(x.name) && !x.name.startsWith('.')) files.push(x);
    const out = await sub(dir, OUT);
    const sum = { pages: 0, entries: 0, books: 0, rules: 0, meds: 0 };
    for (const f of files.sort((a, b) => a.name.localeCompare(b.name))) {
      const text = await (await f.getFile()).text();
      const t = takeFile(current(), pid, text);
      if (!t) continue;
      if (t.pages + t.entries + t.books + t.rules + t.meds > 0) { // erst sichern, dann übernehmen
        const me = current().profiles.find((p) => p.id === pid)!;
        const o = outFile(current(), me, true);
        await put(await sub(out, BEFORE), o.name.replace(/\.json$/, `_${new Date().toTimeString().slice(0, 8).replace(/:/g, '-')}.json`), o.text);
      }
      update((s) => takeFile(s, pid, text)?.state ?? s);
      sum.pages += t.pages; sum.entries += t.entries; sum.books += t.books; sum.rules += t.rules; sum.meds += t.meds;
    }
    const me = current().profiles.find((p) => p.id === pid);
    if (!me) return;
    const m = outMark(current(), me, all);
    if (m !== wrote) { const o = outFile(current(), me, all); await put(out, o.name, o.text); wrote = m; set({ out: Date.now() }); }
    set({ status: 'on', error: undefined });
    // Ohne Netz kommt Feedback später; der Ordner selbst ist in Ordnung
    const n = fb === false ? 0 : await takePost(pid, await shelf(out)).catch((e: unknown) => { if (e instanceof SyncError) return 0; throw e; });
    const t = [takenText(sum), n ? `Feedback abgelegt: ${n} ${n === 1 ? 'Meldung' : 'Meldungen'}` : ''].filter(Boolean).join(' · ');
    if (t) tell(t);
  } catch (e) {
    const n = (e as { name?: string }).name;
    if (n === 'NotAllowedError') set({ status: 'ask' });
    else set({ status: 'error', error: n === 'NotFoundError' ? 'Der Ordner ist nicht mehr da. Wähle ihn neu.' : 'Der Ordner ließ sich gerade nicht lesen. Ich versuche es wieder.' });
  }
}

/** Ordner wählen – nur nach einem Klick möglich. `false` = abgebrochen */
export async function pickFolder(pid: string): Promise<boolean> {
  let dir: DirH;
  try { dir = await (window as unknown as PickWin).showDirectoryPicker!({ id: 'es-zen', mode: 'readwrite', startIn: 'desktop' }); } catch (e) { if ((e as { name?: string }).name === 'AbortError') return false; throw e; }
  if (link && link.pid !== pid) stopPost(link.pid);
  link = { pid, dir, all: link?.all ?? false, ...(link?.fb === false ? { fb: false as const } : {}) }; wrote = '';
  postHere(link.fb === false ? null : pid);
  st = { status: 'on', name: dir.name, all: link.all, fb: link.fb !== false };
  await keep().catch(() => undefined);
  await runFolder();
  return true;
}
export async function allowFolder(): Promise<void> {
  if (!link) return;
  if (((await link.dir.requestPermission?.({ mode: 'readwrite' })) ?? 'granted') === 'granted') { set({ status: 'on', error: undefined }); await runFolder(); }
}
export async function folderAll(all: boolean): Promise<void> { if (!link) return; link = { ...link, all }; set({ all }); await keep().catch(() => undefined); await runFolder(); }
export async function folderPost(fb: boolean): Promise<void> {
  if (!link) return;
  const { fb: _f, ...rest } = link; link = fb ? rest : { ...rest, fb: false }; set({ fb }); postHere(fb ? link.pid : null); if (!fb) stopPost(link.pid);
  await keep().catch(() => undefined); await runFolder();
}
export async function dropFolder(): Promise<void> { if (link) stopPost(link.pid); postHere(null); link = null; wrote = ''; st = NONE; subs.forEach((f) => f()); await keep().catch(() => undefined); }

let timer = 0;
export function startFolder(): void {
  if (!canFolder() || isGuest()) return;
  const soon = (ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(() => void runFolder(), ms); };
  // A376 (G7): Speicher nur öffnen, wenn es ihn schon gibt – bloßes Öffnen legt ihn an, das wäre am fremden Gerät eine Spur
  const there = async () => { try { const l = await indexedDB.databases?.(); return !l || l.some((d) => d.name === 'esource-zen-ordner'); } catch { return true; } };
  void there().then((yes) => (yes ? idb<Saved | undefined>('readonly', (s) => s.get('ordner')) : undefined)).then(async (x) => {
    if (!x || link || isGuest()) return;
    link = x; postHere(x.fb === false ? null : x.pid);
    const ok = (await x.dir.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
    set({ status: ok === 'granted' ? 'on' : 'ask', name: x.dir.name, all: x.all, fb: x.fb !== false });
    await runFolder();
  }).catch(() => undefined);
  onChange(() => soon(4000)); subFeedback(() => soon(3000));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void runFolder(); });
  window.addEventListener('focus', () => soon(300));
  window.setInterval(() => { if (!document.hidden) void runFolder(); }, 60_000);
}
