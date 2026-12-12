/**
 * V347 (F-281, Doc „V346 – Weiterbildungs-Dokumente in E-Sources“, W1–W12, Enrico 09.12. 05:34–05:49):
 * Weiterbildungsordner **nur lesend** in den Sources.
 *
 * Der Ordner `~/Desktop/WB Key Account Manager` wird einmal per „Ordner wählen …“ verbunden (`showDirectoryPicker`
 * mit `mode: 'read'`, eigene `id`) – Technik wie der Briefkasten (`mailbox.ts`): Zugriff in IndexedDB, nach einem
 * Neustart des Browsers ein Klick zum Bestätigen. **Nichts wird in den Ordner geschrieben.** Der Gist trägt nur Tab und
 * Pfad, nie Dateien. Safari/iPad kennen keinen Ordnerzugriff – dort „Datei wählen …“ (Schritt 6).
 *
 * Reine Funktionen (testbar): `isHidden`, `buildTree`, `lightOf`, `newSince`, `fileKind`.
 * Regeln (W-Antworten):
 * - `_alt_`-Dateien und Ordner `_alt/` sind **immer** ausgeblendet (kein Schalter), dazu Systemdateien (`.DS_Store`, `.*`).
 * - Oben stehen Handouts, Lernmaterial, Prüfung; dann die übrigen Ordner in Namensfolge; Dateien darunter.
 * - Dateien **Neuestes zuerst**: Namen beginnen mit Datum/Tag (`JJJJ-MM-TT_…`) – absteigend nach Name; ohne Datum
 *   nach Änderungszeit, neueste zuerst.
 * - Rad „Fassung“ Dunkel · Hell: die helle Fassung ist die gleichnamige Datei in `Druckversionen hell/`.
 */

/** Eine Datei im Ordner – `path` relativ zum Ordner, mit `/` getrennt. */
export interface WbEntry {
  path: string;
  size: number;
  /** Änderungszeit (ms) */
  at: number;
}
export interface WbDir {
  name: string;
  path: string;
  dirs: WbDir[];
  files: WbEntry[];
  /** Dateien darin (alle Ebenen) */
  count: number;
}

export const WB_LIGHT_DIR = 'Druckversionen hell';
/** Ordner, die oben stehen (in dieser Folge). */
export const WB_TOP = ['eigene Handouts', '04_Lernmaterial', '06_Pruefung'];
export const WB_NAME = 'Weiterbildung KAM';
/** Notizblock, in den Notizen aus Weiterbildungs-Dateien gehen (Schritt 4). */
export const WB_NOTEBOOK = 'Key Account Manager';

const base = (p: string) => p.slice(p.lastIndexOf('/') + 1);

/** Ausgeblendet: `_alt_` im Dateinamen, Ordner `_alt`, versteckte und Systemdateien. */
export function isHidden(path: string): boolean {
  const parts = path.split('/');
  if (parts.some((x) => x === '_alt' || x.startsWith('.') || x === '__MACOSX')) return true;
  const b = parts[parts.length - 1] ?? '';
  return /_alt_/i.test(b) || b === 'Thumbs.db' || b === 'desktop.ini';
}

/** Name beginnt mit einem Datum `JJJJ-MM-TT`. */
const dated = (name: string) => /^\d{4}-\d{2}-\d{2}/.test(name);

/** Reihenfolge der Dateien: datierte zuerst, absteigend nach Name; sonst neueste Änderung zuerst, dann Name. */
export function fileOrder(a: WbEntry, b: WbEntry): number {
  const na = base(a.path);
  const nb = base(b.path);
  const da = dated(na);
  const db = dated(nb);
  if (da !== db) return da ? -1 : 1;
  if (da) return nb.localeCompare(na, 'de', { numeric: true });
  return b.at - a.at || na.localeCompare(nb, 'de', { numeric: true });
}

const dirRank = (name: string) => {
  const i = WB_TOP.indexOf(name);
  return i < 0 ? WB_TOP.length : i;
};

/** Baum aus den Einträgen (ausgeblendete fallen weg). Leere Ordner erscheinen nicht. */
export function buildTree(entries: WbEntry[], rootName = ''): WbDir {
  const root: WbDir = { name: rootName, path: '', dirs: [], files: [], count: 0 };
  for (const e of entries) {
    if (!e.path || isHidden(e.path)) continue;
    const parts = e.path.split('/');
    let d = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const name = parts[i];
      let next = d.dirs.find((x) => x.name === name);
      if (!next) {
        next = { name, path: parts.slice(0, i + 1).join('/'), dirs: [], files: [], count: 0 };
        d.dirs.push(next);
      }
      d = next;
    }
    d.files.push(e);
  }
  const fin = (d: WbDir, top: boolean): number => {
    d.files.sort(fileOrder);
    // V348 (R8): datierte Ordner (Tagesordner) neueste zuerst, sonst alphabetisch
    d.dirs.sort((a, b) => (top ? dirRank(a.name) - dirRank(b.name) : 0) || (dated(a.name) && dated(b.name) ? b.name.localeCompare(a.name, 'de', { numeric: true }) : a.name.localeCompare(b.name, 'de', { numeric: true })));
    d.count = d.files.length + d.dirs.reduce((s, x) => s + fin(x, false), 0);
    return d.count;
  };
  fin(root, true);
  return root;
}

/**
 * V348 (BESCHLUSS L06 10.12., Regelwerk R8): Die helle Fassung liegt unter dem **gleichen relativen Pfad** in
 * `Druckversionen hell/` – auch innerhalb von Unterordnern wie `Ukrainisch/` (gleicher Aufbau wie die deutschen Ordner):
 * `eigene Handouts/M01_CRM/2026-12-10_Tag-04/x.pdf` zu `Druckversionen hell/M01_CRM/2026-12-10_Tag-04/x.pdf`,
 * `Ukrainisch/eigene Handouts/M01_CRM/…/y.pdf` zu `Ukrainisch/Druckversionen hell/M01_CRM/…/y.pdf`.
 * Ältere flache Ablage: gleicher Dateiname unter demselben `Druckversionen hell/` (Rückfall). Kyrillische Namen sind normale Pfade.
 */
const LIGHT_SEG = `/${WB_LIGHT_DIR}/`;
/** Liegt die Datei in einem `Druckversionen hell/` (auf irgendeiner Ebene)? */
export const isLightPath = (path: string) => path.startsWith(`${WB_LIGHT_DIR}/`) || path.includes(LIGHT_SEG);
/** Zerlegt einen hellen Pfad in Vorspann (z. B. `Ukrainisch/`) und Rest nach `Druckversionen hell/`. */
function splitLight(path: string): { pre: string; rest: string } {
  const at = path.startsWith(`${WB_LIGHT_DIR}/`) ? -1 : path.indexOf(LIGHT_SEG);
  const pre = at < 0 ? '' : path.slice(0, at + 1);
  return { pre, rest: path.slice(pre.length + WB_LIGHT_DIR.length + 1) };
}
/** Helle Fassung zu einer Datei (sonst `null`); eine helle Datei ist ihre eigene helle Fassung. */
export function lightOf(path: string, entries: WbEntry[]): string | null {
  if (isLightPath(path)) return path;
  const all = new Set(entries.filter((e) => !isHidden(e.path)).map((e) => e.path));
  const parts = path.split('/');
  // Jede Ebene als möglichen Vorspann prüfen: '' (Wurzel), 'Ukrainisch/', … – der längste Treffer gewinnt
  for (let k = parts.length - 2; k >= 0; k--) {
    const pre = parts.slice(0, k).join('/');
    const p = pre ? `${pre}/` : '';
    const rest = parts.slice(k + 1).join('/');
    const exact = `${p}${WB_LIGHT_DIR}/${rest}`;
    if (all.has(exact)) return exact;
  }
  // Rückfall (ältere flache Ablage): gleicher Dateiname im nächstgelegenen `Druckversionen hell/`
  const b = base(path);
  for (let k = parts.length - 2; k >= 0; k--) {
    const pre = parts.slice(0, k).join('/');
    const p = `${pre ? `${pre}/` : ''}${WB_LIGHT_DIR}/`;
    const hit = entries.find((e) => e.path.startsWith(p) && base(e.path) === b && !isHidden(e.path));
    if (hit) return hit.path;
  }
  return null;
}

/** Dunkle Fassung zu einer hellen (umgekehrt): gleicher relativer Pfad außerhalb von `Druckversionen hell/`. */
export function darkOf(path: string, entries: WbEntry[]): string | null {
  if (!isLightPath(path)) return path;
  const { pre, rest } = splitLight(path);
  const own = entries.filter((e) => !isHidden(e.path) && !isLightPath(e.path) && e.path.startsWith(pre));
  const hit = own.find((e) => e.path.slice(pre.length).split('/').slice(1).join('/') === rest);
  if (hit) return hit.path;
  const b = base(path);
  const flat = own.find((e) => base(e.path) === b);
  return flat ? flat.path : null;
}

/** Pfade, die seit dem letzten Öffnen neu oder geändert sind (ohne letztes Öffnen: keine – beim ersten Mal ist nichts „neu“). */
export function newSince(entries: WbEntry[], last: number | null | undefined): Set<string> {
  if (!last) return new Set();
  return new Set(entries.filter((e) => !isHidden(e.path) && e.at > last).map((e) => e.path));
}

/** Ordner, in denen etwas Neues liegt (für den Punkt am zugeklappten Ordner). */
export function dirsWithNew(fresh: Set<string>): Set<string> {
  const out = new Set<string>();
  for (const p of fresh) {
    const parts = p.split('/');
    for (let i = 1; i < parts.length; i++) out.add(parts.slice(0, i).join('/'));
  }
  return out;
}

export type WbKind = 'pdf' | 'image' | 'text' | 'other';
export function fileKind(path: string): WbKind {
  const x = base(path).toLowerCase().split('.').pop() ?? '';
  if (x === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(x)) return 'image';
  if (['md', 'txt', 'csv', 'json'].includes(x)) return 'text';
  return 'other';
}
export const MIME: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', md: 'text/plain;charset=utf-8', txt: 'text/plain;charset=utf-8', csv: 'text/plain;charset=utf-8', json: 'text/plain;charset=utf-8' };
export const mimeOf = (path: string) => MIME[base(path).toLowerCase().split('.').pop() ?? ''] ?? 'application/octet-stream';

/** Anzeigename ohne Endung, Unterstriche als Leerzeichen. */
export const niceName = (path: string) => base(path).replace(/\.[^.]+$/, '').replace(/_/g, ' ');

// ---------------------------------------------------------------- Zugriff (nur lesen)

type FileH = { kind: 'file'; name: string; getFile(): Promise<File> };
type DirH = {
  kind: 'directory';
  name: string;
  values(): AsyncIterable<FileH | DirH>;
  getDirectoryHandle(name: string): Promise<DirH>;
  getFileHandle(name: string): Promise<FileH>;
  queryPermission?(o: { mode: 'read' }): Promise<PermissionState>;
  requestPermission?(o: { mode: 'read' }): Promise<PermissionState>;
};
type PickWin = { showDirectoryPicker?: (o: { id?: string; mode?: 'read'; startIn?: string }) => Promise<DirH> };

export const canWbFolder = (): boolean => typeof window !== 'undefined' && typeof (window as unknown as PickWin).showDirectoryPicker === 'function';

const DB = 'esource-weiterbildung';
const ST = 'h';
function idb(): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.objectStoreNames.contains(ST) || r.result.createObjectStore(ST);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error ?? new Error('IndexedDB'));
  });
}
async function idbDo<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await idb();
  return new Promise((ok, fail) => {
    const q = fn(d.transaction(ST, mode).objectStore(ST));
    q.onsuccess = () => ok(q.result);
    q.onerror = () => fail(q.error);
  });
}

export const WB_EVENT = 'esource:wbfolder';
export type WbState = { kind: 'none' } | { kind: 'unsupported' } | { kind: 'ask'; name: string } | { kind: 'ok'; name: string; entries: WbEntry[]; at: number; error?: string };

// Regel „Ein Neuladen von Modulen vergisst nichts“ (V307): am globalThis
const G = globalThis as { __esWb?: { state: WbState; handle: DirH | null; restored: boolean } };
const S = (G.__esWb ??= { state: { kind: canWbFolder() ? 'none' : 'unsupported' }, handle: null, restored: false });

const tell = (s: WbState) => {
  S.state = s;
  try {
    window.dispatchEvent(new CustomEvent(WB_EVENT));
  } catch {
    /* ohne Fenster */
  }
};
export const wbState = (): WbState => S.state;

/** Alle Dateien einlesen (nur Namen, Größe, Zeit – kein Inhalt). Ausgeblendete Ordner werden gar nicht betreten. */
async function walk(d: DirH, prefix: string, out: WbEntry[], depth = 0): Promise<void> {
  if (depth > 12 || out.length > 20000) return;
  for await (const h of d.values()) {
    const p = prefix ? `${prefix}/${h.name}` : h.name;
    if (isHidden(p)) continue;
    if (h.kind === 'directory') await walk(h, p, out, depth + 1);
    else {
      try {
        const f = await h.getFile();
        out.push({ path: p, size: f.size, at: f.lastModified });
      } catch {
        /* nicht lesbar (z. B. nur in iCloud) – trotzdem zeigen */
        out.push({ path: p, size: 0, at: 0 });
      }
    }
  }
}

/** Ordner neu einlesen (bei verbundenem Ordner). */
export async function rescanWb(): Promise<WbState> {
  const h = S.handle;
  if (!h) return S.state;
  try {
    const out: WbEntry[] = [];
    await walk(h, '', out);
    tell({ kind: 'ok', name: h.name, entries: out, at: Date.now() });
  } catch (e) {
    tell({ kind: 'ok', name: h.name, entries: S.state.kind === 'ok' ? S.state.entries : [], at: Date.now(), error: e instanceof Error ? e.message : String(e) });
  }
  return S.state;
}

/** Beim Start: gespeicherten Ordner holen; nach einem Neustart des Browsers ist meist ein Klick nötig. */
export async function restoreWb(): Promise<WbState> {
  if (S.restored || !canWbFolder()) return S.state;
  S.restored = true;
  try {
    const h = (await idbDo<DirH | undefined>('readonly', (s) => s.get('dir') as IDBRequest<DirH | undefined>)) ?? null;
    if (!h) return S.state;
    S.handle = h;
    const p = (await h.queryPermission?.({ mode: 'read' })) ?? 'prompt';
    if (p === 'granted') return rescanWb();
    tell({ kind: 'ask', name: h.name });
  } catch {
    /* kein gespeicherter Ordner */
  }
  return S.state;
}

/** Ordner wählen (Klick) bzw. Freigabe bestätigen – immer nur lesen. */
export async function connectWb(pickNew = false): Promise<WbState> {
  if (!canWbFolder()) return S.state;
  if (S.handle && !pickNew) {
    const p = (await S.handle.requestPermission?.({ mode: 'read' })) ?? 'granted';
    if (p === 'granted') return rescanWb();
    tell({ kind: 'ask', name: S.handle.name });
    return S.state;
  }
  const h = await (window as unknown as PickWin).showDirectoryPicker!({ id: 'esource-weiterbildung', mode: 'read', startIn: 'desktop' });
  S.handle = h;
  await idbDo('readwrite', (s) => s.put(h, 'dir')).catch(() => undefined);
  return rescanWb();
}

/** Verbindung vergessen (der Ordner selbst bleibt unberührt). */
export async function forgetWb(): Promise<void> {
  S.handle = null;
  await idbDo('readwrite', (s) => s.delete('dir')).catch(() => undefined);
  tell({ kind: canWbFolder() ? 'none' : 'unsupported' });
}

/** Eine Datei lesen (Pfad relativ zum Ordner). */
export async function readWbFile(path: string): Promise<File> {
  let d = S.handle;
  if (!d) throw new Error('Ordner nicht verbunden');
  if (isHidden(path)) throw new Error('ausgeblendet');
  const parts = path.split('/');
  for (const name of parts.slice(0, -1)) d = await d.getDirectoryHandle(name);
  return (await d.getFileHandle(parts[parts.length - 1])).getFile();
}

/** Zuletzt geöffnet (je Gerät) – für den Punkt „neu“. */
const SEEN = 'esource.wbSeen.v1';
export function wbLastSeen(): number | null {
  try {
    const v = Number(localStorage.getItem(SEEN));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}
export function wbMarkSeen(at = Date.now()): void {
  try {
    localStorage.setItem(SEEN, String(at));
  } catch {
    /* nur bis zum Neuladen */
  }
}

/** Wurzel-Pfad im Tab: der ganze Ordner als Baum. */
export const WB_ROOT = '.';

/** Groß/klein, Umlaute und Unterstriche egal – „pruefung“ findet „Prüfung“. */
const foldWb = (t: string) =>
  t
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\-./]+/g, ' ');

/**
 * V348 (F-281 Schritt 3): Suche im Weiterbildungsordner für die Library-Kategorie „Weiterbildung KAM“.
 * Jedes Wort muss im Pfad vorkommen; helle Druckfassungen nur, wenn es keine dunkle gibt (sie hängen am Rad „Fassung“).
 * Leere Suche: die neuesten Dateien. Sortierung wie im Baum (datiert absteigend, sonst neueste Änderung).
 */
export function searchWb(entries: WbEntry[], query: string, max = 30): WbEntry[] {
  const words = foldWb(query).split(/\s+/).filter(Boolean);
  const own = entries.filter((e) => !isHidden(e.path) && !(isLightPath(e.path) && darkOf(e.path, entries)));
  const hit = words.length ? own.filter((e) => { const f = foldWb(e.path); return words.every((w) => f.includes(w)); }) : own;
  return [...hit].sort(words.length ? fileOrder : (a, b) => b.at - a.at).slice(0, max);
}

/** Ordner, in dem die Datei liegt (für die Zeile in der Library). */
export const dirOf = (path: string) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');

/* ---------------------------------------------------------------------------------------------------------------
 * V348 (Enrico 09.12. 16:39 „Hübsch ist das nicht“): lesbare Anzeige im Baum – Namen statt Dateinamen.
 * Allgemeine Regeln (gelten für jeden Ordner, nicht nur für die Weiterbildung): Nummern vorn und Unterstriche fallen weg,
 * Datum und Unterrichtstag wandern in eine kleine Zeile darunter, häufige Wörter bekommen ihre Umlaute zurück.
 * ------------------------------------------------------------------------------------------------------------- */
const UMLAUT: Record<string, string> = {
  Pruefung: 'Prüfung', Pruefungen: 'Prüfungen', Pruefungsfragen: 'Prüfungsfragen', Praesentation: 'Präsentation',
  Praesentationen: 'Präsentationen', Uebergabe: 'Übergabe', Uebergaben: 'Übergaben', Uebung: 'Übung', Uebungen: 'Übungen',
  Erklaerung: 'Erklärung', Loesung: 'Lösung', Loesungen: 'Lösungen', fuer: 'für', Fuer: 'Für', ueber: 'über',
  Ueberblick: 'Überblick', Schueler: 'Schüler', Mitschueler: 'Mitschüler', Kundenbeziehungsmanagement: 'Kundenbeziehungsmanagement',
};
const umlauts = (t: string) => t.replace(/[A-Za-zÄÖÜäöüß]+/g, (w) => UMLAUT[w] ?? w);
const tidy = (t: string) => umlauts(t.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim());

/** Ordnername lesbar: „04_Lernmaterial“ → „Lernmaterial“, „06_Pruefung“ → „Prüfung“. */
export function dirLabel(name: string): string {
  // V348 (R8): Tagesordner „2026-12-10_Tag-04“ → „Tag 4 · 10.12.2026“
  const day = /^(\d{4})-(\d{2})-(\d{2})[_ -]+Tag[-_ ]?0*(\d{1,2})$/i.exec(name);
  if (day) return `Tag ${Number(day[4])} · ${day[3]}.${day[2]}.${day[1]}`;
  const t = tidy(name.replace(/^\d{1,3}[_\s-]+/, ''));
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : name;
}

export interface WbInfo {
  /** Titel ohne Datum, Tag, Nummern und Endung */
  title: string;
  /** „Handout“ usw., wenn der Name damit endet */
  kind?: string;
  /** „Tag 3“ */
  day?: string;
  /** „09.12.2026“ */
  date?: string;
  /** „PDF“ */
  ext?: string;
}
const KIND_WORDS = ['Handout', 'Lernplan', 'Uebergabe', 'Vorlage', 'Notizen', 'Inhaltsnotizen', 'Foto', 'Druckversion'];

/** Dateiname lesbar zerlegen, z. B. „2026-12-09_Tag-03_Datenschutz_DSGVO_Handout.pdf“ → Datenschutz DSGVO · Handout · Tag 3 · 09.12.2026 · PDF. */
export function fileInfo(path: string): WbInfo {
  const file = base(path);
  const dot = file.lastIndexOf('.');
  const ext = dot > 0 ? file.slice(dot + 1).toUpperCase() : undefined;
  let t = dot > 0 ? file.slice(0, dot) : file;
  const info: WbInfo = { title: '', ext };
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) {
    info.date = `${m[3]}.${m[2]}.${m[1]}`;
    t = t.replace(m[0], ' ');
  }
  // Foto aus Teams/Kamera: „Bild-20261209-083523-…“ → Foto 08:35
  m = /^(?:Bild|IMG|Foto)[-_](\d{4})(\d{2})(\d{2})[-_](\d{2})(\d{2})\d{2}/i.exec(t);
  if (m) {
    info.date = `${m[3]}.${m[2]}.${m[1]}`;
    return { ...info, title: `Foto ${m[4]}:${m[5]}` };
  }
  m = /(?:^|[_\s-])Tag[-_ ]?0*(\d{1,2})(?=$|[_\s-])/i.exec(t);
  if (m) {
    info.day = `Tag ${Number(m[1])}`;
    t = t.replace(m[0], ' ');
  } else if ((m = /^T0*(\d{1,2})(?:-\d+)?(?=[_\s-])/.exec(t))) {
    info.day = `Tag ${Number(m[1])}`;
    t = t.slice(m[0].length);
  }
  t = t.replace(/^[\s_-]*\d{1,3}(?=[_\s])/, '');
  const words = t.split(/[_\s]+/).filter(Boolean);
  const last = words[words.length - 1];
  if (words.length > 1 && last && KIND_WORDS.includes(last)) {
    info.kind = umlauts(last);
    words.pop();
  }
  info.title = tidy(words.join(' ')) || niceName(path);
  return info;
}

/** Größe lesbar: 241 KB, 1,9 MB. */
export function sizeText(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

