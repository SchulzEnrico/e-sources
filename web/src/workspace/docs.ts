/**
 * V189 (F-248/F-148, Doc „V188 – Word und Excel im Portal“, W2–W4, W8, W13): Klasse **Dokument**.
 * Eigene Liste `Workspace.docs` neben den Notizen: Name, Art, Größe, Datum, Gerät, Projekt bzw. Vorgang, Schlagworte.
 * Der Inhalt liegt nur im Gerätespeicher (IndexedDB `esource.docs`, Schlüssel = Id, `docStore.ts`); abgeglichen wird
 * nur dieser Verweis (DSGVO Art. 5/25, F-81) – wie bei Ton und Handschrift. Notizen und Vorgänge verweisen darauf
 * (Anhang `kind: 'doc'`, ersetzt das frühere `file`; alte `file`-Anhänge werden beim Laden zu Dokumenten).
 * Reine Funktionen (mit Test).
 */
import type { Note, NoteAttachment, Workspace } from './types';

/** Art eines Dokuments – bestimmt Symbol, Anzeige und Filter (W4, W13). */
// V314 (Prüfpunkt 10, Enrico 14:50 „Pages, Numbers … muss ohne Einschränkung funktionieren“): `iwork` = Pages, Numbers, Keynote
export type DocKind = 'word' | 'excel' | 'pdf' | 'image' | 'text' | 'iwork' | 'old' | 'other';

export interface DocFile {
  id: string;
  /** Dateiname mit Endung */
  name: string;
  kind: DocKind;
  mime?: string;
  /** Bytes */
  size?: number;
  /** abgelegt am (ISO 8601) */
  at: string;
  /** Gerät, auf dem der Inhalt liegt (z. B. „Mac · Chrome“) */
  dev?: string;
  /** Projekt bzw. Vorgang (Note-Id), an dem das Dokument hängt */
  project?: string;
  /** V264 (F-116): eigener Space ('' = bewusst ohne); fehlt = erbt vom Projekt bzw. Vorgang. */
  space?: string;
  task?: string;
  tags?: string[];
  /** abgelegt von (Profilname) */
  by?: string;
  /** enthält Makros (DOCM/XLSM) – laufen nie (W9, W27) */
  macro?: true;
  /** V190 (D2, W24): zuletzt gespeichert (ISO 8601) und von wem */
  saved?: string;
  savedBy?: string;
  /** V190 (D2, W24): frühere Fassungen, älteste zuerst, höchstens `DOC_VERSIONS`; Inhalt im Gerätespeicher unter `versionKey` */
  ver?: DocVer[];
  /** V253 (F-260 ZP3): eigene Kopie eines anderen Dokuments – Herkunft (Dokument, Name, Projekt, Zeitpunkt ISO 8601) */
  copiedFrom?: DocCopiedFrom;
}

export interface DocCopiedFrom {
  doc: string;
  name: string;
  project?: string;
  at: string;
}

/** V190 (W24): eine frühere Fassung – Stand vor einer Speicherung. */
export interface DocVer {
  /** Zeitpunkt der Fassung (ISO 8601) = Schlüssel im Gerätespeicher */
  at: string;
  by?: string;
  size?: number;
}

/** W24: die letzten 10 Fassungen bleiben. */
export const DOC_VERSIONS = 10;
/** Schlüssel einer Fassung im Gerätespeicher. */
export const versionKey = (docId: string, at: string) => `${docId}~${at}`;
/**
 * V263 (Fehler beim Messen gefunden): Alle Schlüssel, unter denen ein Dokument im Gerätespeicher liegt – Inhalt und jede
 * Fassung. Wer ein Dokument endgültig löscht, löscht diese Liste; vorher blieben die Fassungen nach „Dokument entfernen“
 * für immer im Gerätespeicher liegen.
 */
export const storedKeys = (doc: Pick<DocFile, 'id' | 'ver'>): string[] => [doc.id, ...(doc.ver ?? []).map((v) => versionKey(doc.id, v.at))];

/**
 * V190 (D2, W24): Nach dem Speichern – der vorige Stand wird Fassung `prev`, neue Größe und Zeit; zu alte Fassungen
 * fallen weg (`dropped`, ihr Inhalt wird im Gerätespeicher gelöscht).
 */
export function savedDoc(ws: Workspace, id: string, s: { size: number; at: string; by?: string; prev: DocVer }): { ws: Workspace; dropped: DocVer[] } {
  const d = docById(ws, id);
  if (!d) return { ws, dropped: [] };
  const all = [...(d.ver ?? []).filter((v) => v.at !== s.prev.at), s.prev];
  const dropped = all.slice(0, Math.max(0, all.length - DOC_VERSIONS));
  const ver = all.slice(-DOC_VERSIONS);
  const { savedBy: _b, ...rest } = d;
  const next: DocFile = { ...rest, size: s.size, saved: s.at, ...(s.by ? { savedBy: s.by } : {}), ver };
  return { ws: { ...ws, docs: docsOf(ws).map((x) => (x.id === id ? next : x)) }, dropped };
}

/**
 * V314 (Prüfpunkt 10, Enrico 14:50 „es gibt offensichtlich auch Dokumente, die dafür zu groß sind … das muss ohne
 * Einschränkung funktionieren“): **keine feste Grenze je Datei mehr** (vorher 25 MB). Grenze ist allein der freie
 * Gerätespeicher des Browsers – passt die Datei nicht hinein, sagt die App das (`fitsStorage`).
 */
export function fitsStorage(size: number, est?: { quota?: number; usage?: number } | null): boolean {
  if (!est || typeof est.quota !== 'number' || !Number.isFinite(est.quota) || est.quota <= 0) return true;
  return size <= est.quota - (est.usage ?? 0);
}

/** V314: Programm einer iWork-Datei aus der Endung. */
export function iworkApp(name: string): 'Pages' | 'Numbers' | 'Keynote' {
  const e = extOf(name);
  return e === 'numbers' ? 'Numbers' : e === 'key' ? 'Keynote' : 'Pages';
}

/**
 * V314: Vorschau in einer iWork-Datei (ZIP). Pages, Numbers und Keynote legen beim Sichern eine Vorschau hinein –
 * ältere Fassungen alle Seiten als PDF (`QuickLook/Preview.pdf`), neuere die erste Seite als Bild (`preview.jpg`).
 * Das beste Vorhandene zuerst; `null`, wenn keine Vorschau drin ist.
 */
export function iworkPreview(names: Iterable<string>): { name: string; pdf: boolean } | null {
  const have = new Set(names);
  for (const name of ['QuickLook/Preview.pdf', 'preview.jpg', 'QuickLook/Thumbnail.jpg', 'preview-web.jpg', 'QuickLook/Thumbnail.png', 'preview-micro.jpg']) {
    if (have.has(name)) return { name, pdf: name.endsWith('.pdf') };
  }
  return null;
}
/** Höchstens so viele Dokumente. */
export const DOCS_MAX = 2000;

const EXT: Record<string, DocKind> = {
  docx: 'word', docm: 'word', dotx: 'word', xlsx: 'excel', xlsm: 'excel', xltx: 'excel',
  pdf: 'pdf', png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', heic: 'image',
  txt: 'text', csv: 'text', md: 'text', json: 'text', doc: 'old', xls: 'old', ppt: 'old',
  pages: 'iwork', numbers: 'iwork', key: 'iwork',
};

export const extOf = (name: string): string => (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? '').toLowerCase();

/** Art aus Endung, sonst aus dem MIME-Typ. */
export function docKindOf(name: string, mime = ''): DocKind {
  const e = EXT[extOf(name)];
  if (e) return e;
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('text/')) return 'text';
  return 'other';
}

/** DOCM/XLSM tragen Makros (W27). */
export const hasMacros = (name: string): boolean => ['docm', 'xlsm'].includes(extOf(name));

export const docsOf = (ws: Workspace): DocFile[] => ws.docs ?? [];
export const docById = (ws: Workspace, id: string): DocFile | undefined => docsOf(ws).find((d) => d.id === id);

/** Dokumente an einer Notiz (Anhang `doc`) bzw. an einem Vorgang oder Projekt. */
export function docsOfNote(ws: Workspace, n: Pick<Note, 'id' | 'attach'>): DocFile[] {
  const refs = new Set((n.attach ?? []).filter((a) => a.kind === 'doc').map((a) => a.ref));
  return docsOf(ws).filter((d) => refs.has(d.id) || d.task === n.id);
}
export const docsOfProject = (ws: Workspace, project: string): DocFile[] => docsOf(ws).filter((d) => d.project === project);

/** Suche (W13): Name und Schlagworte; V190 (W7) auch der Volltext (`text` liefert ihn je Dokument, nur auf diesem Gerät). Wörter müssen alle vorkommen. */
export function searchDocs(ws: Workspace, query: string, text?: (id: string) => string | undefined): DocFile[] {
  const fold = (x: string) => x.toLocaleLowerCase('de').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return docsOf(ws).filter((d) => {
    const hay = fold([d.name, ...(d.tags ?? []), text?.(d.id) ?? ''].join(' '));
    return words.every((w) => hay.includes(w));
  });
}

/** Größe lesbar („12 KB“, „3,4 MB“). */
export function sizeText(bytes?: number): string {
  if (bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

// ---------- Ändern ----------

export function addDoc(ws: Workspace, d0: DocFile, attachTo?: string): Workspace {
  if (docById(ws, d0.id)) return ws;
  // V302 (allgemeine Regel): ein neues Dokument an einer Notiz mit Projekt gehört zum selben Projekt – so steht es in
  // der Dokumente-Liste und im Projekt dort, wo die Notiz steht (ein eigenes Projekt des Dokuments bleibt)
  const home = attachTo && !d0.project ? (ws.notes ?? []).find((n) => n.id === attachTo)?.project : undefined;
  const d: DocFile = home && (ws.projects ?? []).some((p) => p.id === home) ? { ...d0, project: home } : d0;
  const docs = [...docsOf(ws), d].slice(-DOCS_MAX);
  const notes = attachTo
    ? (ws.notes ?? []).map((n) => (n.id === attachTo && !(n.attach ?? []).some((a) => a.kind === 'doc' && a.ref === d.id) ? { ...n, attach: [...(n.attach ?? []), { kind: 'doc' as const, ref: d.id, name: d.name }] } : n))
    : ws.notes;
  return { ...ws, docs, ...(notes ? { notes } : {}) };
}

/** V272 (F-267): neuer Dateiname aus der Eingabe – die Endung bleibt (fehlt sie, kommt sie dazu; eine andere Endung
 *  ändert nichts an der Art). Verboten sind Zeichen, die Datei-Systeme ablehnen. Liefert den Namen oder einen Grund. */
export const DOC_BAD_CHARS = /[\\/:*?"<>|]/;
export function docNewName(old: string, input: string, taken: string[] = []): { name: string } | { err: 'empty' | 'chars' | 'taken' } {
  const dot = old.lastIndexOf('.');
  const ext = dot > 0 ? old.slice(dot) : '';
  let stem = input.trim();
  if (ext && stem.toLowerCase().endsWith(ext.toLowerCase())) stem = stem.slice(0, -ext.length).trim();
  if (!stem || stem === '.') return { err: 'empty' };
  if (DOC_BAD_CHARS.test(stem)) return { err: 'chars' };
  const name = stem + ext;
  if (name !== old && taken.some((t) => t.toLowerCase() === name.toLowerCase())) return { err: 'taken' };
  return { name };
}

/** V272 (F-267): Fenster-Ereignis „neues leeres Dokument“ (z. B. aus „+ Dokument …“ an einer Notiz) – die App legt es an,
 *  hängt es an die Notiz `attachTo` und öffnet es zum Bearbeiten; `file` = Datei vom Gerät wählen. */
export const DOC_NEW_EVENT = 'es-doc-new';
/** V288 (F-272): `sheet` – alle Notizen des Sheets `sheet` als ein Text-Dokument (Kapitel je Notiz). */
export type DocNewRequest = { kind: 'word' | 'note' | 'excel' | 'file' | 'sheet'; attachTo?: string; sheet?: string; /** V289: nur offene Aufgaben */ openOnly?: boolean };

export function renameDoc(ws: Workspace, id: string, name: string): Workspace {
  const nm = name.trim();
  if (!nm || !docById(ws, id)) return ws;
  return { ...ws, docs: docsOf(ws).map((d) => (d.id === id ? { ...d, name: nm } : d)) };
}

/** Entfernt das Dokument und alle Verweise darauf (der Inhalt im Gerätespeicher wird gesondert gelöscht). */
export function removeDoc(ws: Workspace, id: string): Workspace {
  if (!docById(ws, id)) return ws;
  const docs = docsOf(ws).filter((d) => d.id !== id);
  const notes = (ws.notes ?? []).map((n) => {
    if (!(n.attach ?? []).some((a) => a.kind === 'doc' && a.ref === id)) return n;
    const attach = (n.attach ?? []).filter((a) => !(a.kind === 'doc' && a.ref === id));
    const { attach: _a, ...rest } = n;
    return attach.length ? { ...n, attach } : (rest as Note);
  });
  // V193 (W8): Tabs und Pad-Reiter mit diesem Dokument werden wieder leer bzw. fallen weg
  const panels = ws.panels.map((p) => (p.tabs.some((t) => t.doc === id) ? { ...p, tabs: p.tabs.map((t) => (t.doc === id ? { id: t.id } : t)) } : p));
  const pads = ws.pads?.map((p) => dropPadDoc(p, id)).filter((p): p is NonNullable<typeof p> => !!p);
  const { docs: _d, ...without } = ws;
  return { ...(docs.length ? { ...ws, docs } : (without as Workspace)), notes, panels, ...(pads ? { pads } : {}) };
}

/**
 * V193 (F-148 D1, Doc V188 W8): Dokument als Reiter im Pad. Der Reiter steht als `doc:<Id>` in `Pad.sheets` – so gelten
 * Reihenfolge, „aktiv“, Schließen, Verschieben und Rückgängig wie bei Sheets (Leitsatz „gleicher Aufbau“). Wie ein Sheet
 * liegt ein Dokument höchstens in einem Pad; Schließen des Reiters löscht das Dokument nie.
 */
export const DOC_TAB = 'doc:';
export const docSheet = (id: string): string => `${DOC_TAB}${id}`;
export const sheetDoc = (s: string): string | undefined => (s.startsWith(DOC_TAB) && s.length > DOC_TAB.length ? s.slice(DOC_TAB.length) : undefined);

/**
 * A463 (F-283, Enrico 22.12.2026 11:17 „vom schwebenden Fenster umschalten … in einem Slot, oder Pad“): ES-zen als Reiter im
 * Pad. Steht wie ein Dokument als eigener Schlüssel in `Pad.sheets`, nie als Notizblatt – Notizen, Suche und Export bleiben
 * unberührt. Es gibt ihn einmal: Wer ES-zen in einem anderen Pad öffnet, holt den Reiter dorthin.
 */
export const ZEN_SHEET = 'app:zen';
export const isZenSheet = (s: string): boolean => s === ZEN_SHEET;

/** Pad ohne den Reiter dieses Dokuments (aktiv springt auf den Nachbarn); `null`, wenn das Pad dann leer ist. */
export function dropPadDoc<P extends { sheets: string[]; active: string }>(p: P, id: string): P | null {
  const key = docSheet(id);
  const i = p.sheets.indexOf(key);
  if (i < 0) return p;
  const sheets = p.sheets.filter((x) => x !== key);
  if (!sheets.length) return null;
  return { ...p, sheets, active: p.active === key ? sheets[Math.min(i, sheets.length - 1)] : p.active };
}

/** Bindet ein Dokument an ein Projekt bzw. einen Vorgang (`''` löst). */
export function placeDoc(ws: Workspace, id: string, at: { project?: string; task?: string }): Workspace {
  return {
    ...ws,
    docs: docsOf(ws).map((d) => {
      if (d.id !== id) return d;
      const { project: _p, task: _t, ...rest } = d;
      return { ...rest, ...(at.project ? { project: at.project } : {}), ...(at.task ? { task: at.task } : {}) };
    }),
  };
}

// ---------- Lesen (Dateiformat 14, optional) ----------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const KINDS = new Set<DocKind>(['word', 'excel', 'pdf', 'image', 'text', 'old', 'other']);

export function parseDocs(raw: unknown): DocFile[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: DocFile[] = [];
  for (const v of raw) {
    if (!isObj(v) || typeof v.id !== 'string' || !v.id || seen.has(v.id) || typeof v.name !== 'string' || !v.name.trim()) continue;
    seen.add(v.id);
    const kind = KINDS.has(v.kind as DocKind) ? (v.kind as DocKind) : docKindOf(v.name, typeof v.mime === 'string' ? v.mime : '');
    const tags = Array.isArray(v.tags) ? [...new Set(v.tags.filter((t): t is string => typeof t === 'string' && !!t.trim()).map((t) => t.trim()))] : [];
    out.push({
      id: v.id,
      name: v.name.trim(),
      kind,
      at: typeof v.at === 'string' ? v.at : new Date(0).toISOString(),
      ...(typeof v.mime === 'string' && v.mime ? { mime: v.mime } : {}),
      ...(typeof v.size === 'number' && Number.isFinite(v.size) && v.size >= 0 ? { size: Math.round(v.size) } : {}),
      ...(typeof v.dev === 'string' && v.dev ? { dev: v.dev } : {}),
      ...(typeof v.project === 'string' && v.project ? { project: v.project } : {}),
      ...(typeof v.task === 'string' && v.task ? { task: v.task } : {}),
      ...(tags.length ? { tags } : {}),
      ...(typeof v.by === 'string' && v.by ? { by: v.by } : {}),
      ...(v.macro === true || hasMacros(v.name) ? { macro: true as const } : {}),
      ...(typeof v.saved === 'string' && v.saved ? { saved: v.saved } : {}),
      ...(typeof v.savedBy === 'string' && v.savedBy ? { savedBy: v.savedBy } : {}),
      ...parseVer(v.ver),
      ...parseDocFrom(v.copiedFrom),
    });
  }
  return out.slice(-DOCS_MAX);
}

function parseDocFrom(raw: unknown): { copiedFrom?: DocCopiedFrom } {
  if (!isObj(raw) || typeof raw.doc !== 'string' || !raw.doc || typeof raw.name !== 'string' || typeof raw.at !== 'string') return {};
  return { copiedFrom: { doc: raw.doc, name: raw.name, at: raw.at, ...(typeof raw.project === 'string' && raw.project ? { project: raw.project } : {}) } };
}

function parseVer(raw: unknown): { ver?: DocVer[] } {
  if (!Array.isArray(raw)) return {};
  const seen = new Set<string>();
  const ver: DocVer[] = [];
  for (const v of raw) {
    if (!isObj(v) || typeof v.at !== 'string' || !v.at || seen.has(v.at)) continue;
    seen.add(v.at);
    ver.push({ at: v.at, ...(typeof v.by === 'string' && v.by ? { by: v.by } : {}), ...(typeof v.size === 'number' && Number.isFinite(v.size) && v.size >= 0 ? { size: Math.round(v.size) } : {}) });
  }
  return ver.length ? { ver: ver.slice(-DOC_VERSIONS) } : {};
}

/**
 * Umstieg `file` → `doc` (Doc V188, „Was global umgestellt werden muss“): Jeder alte Datei-Anhang wird ein Dokument
 * (Id = alter Schlüssel im Gerätespeicher, Name = Anhang-Name) und der Anhang ein Verweis `doc`. Unbekannte Projekte
 * bzw. Vorgänge an Dokumenten fallen weg.
 */
export function adoptFiles(notes: Note[], docs: DocFile[], projectIds: Set<string>): { notes: Note[]; docs: DocFile[] } {
  const have = new Set(docs.map((d) => d.id));
  const noteIds = new Set(notes.map((n) => n.id));
  const added: DocFile[] = [];
  const out = notes.map((n) => {
    if (!(n.attach ?? []).some((a) => a.kind === 'file')) return n;
    const attach: NoteAttachment[] = (n.attach ?? []).map((a) => {
      if (a.kind !== 'file') return a;
      const name = a.name?.trim() || 'Datei';
      if (!have.has(a.ref)) {
        have.add(a.ref);
        added.push({ id: a.ref, name, kind: docKindOf(name), at: a.at ?? new Date(0).toISOString(), ...(a.dev ? { dev: a.dev } : {}), ...(n.project ? { project: n.project } : {}), ...(hasMacros(name) ? { macro: true as const } : {}) });
      }
      return { kind: 'doc' as const, ref: a.ref, name };
    });
    return { ...n, attach };
  });
  const clean = [...docs, ...added].map((d) => {
    const bad = (d.project && !projectIds.has(d.project)) || (d.task && !noteIds.has(d.task));
    if (!bad) return d;
    const { project, task, ...rest } = d;
    return { ...rest, ...(project && projectIds.has(project) ? { project } : {}), ...(task && noteIds.has(task) ? { task } : {}) };
  });
  return { notes: out, docs: clean };
}

// ---------------------------------------------------------------- V192 (F-148 D1-Reste, Doc V188 W2/W8/W13)

/** Ziehen eines Dokuments (Cockpit „Notizen“ › Dokumente, Chips in der Notiz) – Wert = Dokument-Id. */
export const DOC_DRAG = 'application/x-es-doc';
/** Fenster-Ereignis „Dokument öffnen“ (Detail = Id) – App zeigt das Dokument-Fenster. */
export const DOC_OPEN_EVENT = 'es-doc-open';

/** Verweis an eine Notiz hängen (einmal je Dokument). */
export function attachDocRef(n: Pick<Note, 'attach'>, d: Pick<DocFile, 'id' | 'name'>): NoteAttachment[] {
  const list = n.attach ?? [];
  return list.some((a) => a.kind === 'doc' && a.ref === d.id) ? list : [...list, { kind: 'doc', ref: d.id, name: d.name }];
}

/** Verweis lösen – das Dokument selbst bleibt. */
export const detachDocRef = (n: Pick<Note, 'attach'>, id: string): NoteAttachment[] => (n.attach ?? []).filter((a) => !(a.kind === 'doc' && a.ref === id));

/** Ist das Dokument fest am Vorgang (`task`) – dann löst nur „Ablegen bei …“, nicht der Verweis. */
export const docBound = (d: DocFile, noteId: string): boolean => d.task === noteId;

/** Dokumente, die noch nicht an der Notiz hängen (für „+ Dokument …“), neueste zuerst. */
export function docsToAttach(ws: Workspace, n: Pick<Note, 'id' | 'attach'>, q = '', limit = 8): DocFile[] {
  const have = new Set(docsOfNote(ws, n).map((d) => d.id));
  const f = q.trim().toLowerCase();
  return [...docsOf(ws)]
    .filter((d) => !have.has(d.id) && (!f || d.name.toLowerCase().includes(f) || (d.tags ?? []).some((t) => t.toLowerCase().includes(f))))
    .sort((a, b) => (b.saved ?? b.at).localeCompare(a.saved ?? a.at))
    .slice(0, limit);
}

/** Notizen, an denen ein Dokument hängt (Verweis oder Vorgang). */
export const notesWithDoc = (ws: Workspace, id: string): Note[] => (ws.notes ?? []).filter((n) => n.id === docById(ws, id)?.task || (n.attach ?? []).some((a) => a.kind === 'doc' && a.ref === id));

/** Liste für das Cockpit „Notizen“ › Dokumente: Filter auf Name, Schlagworte, Art; neueste zuerst. */
export function docsList(ws: Workspace, q = '', kindName: (k: DocKind) => string = (k) => k): DocFile[] {
  const f = q.trim().toLowerCase();
  return [...docsOf(ws)]
    .filter((d) => !f || [d.name, ...(d.tags ?? []), kindName(d.kind)].some((x) => x.toLowerCase().includes(f)))
    .sort((a, b) => (b.saved ?? b.at).localeCompare(a.saved ?? a.at));
}
