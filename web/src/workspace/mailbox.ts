/**
 * V304 (Doc V303 C1/C2/C5, Enrico 09:55 „alles nach Vorschlag“): Briefkasten-Ordner zwischen Personen.
 *
 * Ein Ordner (Vorschlag `~/Projects/e-sources/docs/Briefkasten/`, nicht im Repo) wird in Chrome/Edge einmal freigegeben
 * (`showDirectoryPicker`); der Zugriff liegt in IndexedDB und wird nach einem Neustart des Browsers mit einem Klick
 * bestätigt. Die App schreibt je Person `an-<Name>.json` mit ihren offenen Erwähnungen und liest `von-<Name>.json` mit
 * Antworten. Eine Antwort wird zum Kommentar „von <Name>“ an der Aufgabe; „erledigt“ setzt die Erwähnung auf erledigt.
 * Gilt für alle Personen – Claude ist der erste. Rechte: nur Personen aus der Personenliste (samt Claude); fremde
 * Namen, unbekannte Aufgaben und doppelte Antworten werden nicht übernommen. Safari und iPad können nicht in Ordner
 * schreiben – dort steht nur ein Hinweis.
 *
 * V305 (Enrico 11:02 „ich will da nie etwas auswählen müssen – das soll immer automatisch gehen“): Beim Entwickeln
 * (localhost, `npm run dev`) liest und schreibt der Dev-Server den Ordner `docs/Briefkasten/` selbst (`/__briefkasten/`,
 * vite.config.ts). Dann verbindet sich die App ohne Klick, in jedem Browser (auch Safari, iPad im WLAN und der
 * eingebaute Browser). Den Ordner wählen braucht es nur noch online, wo es keinen Dev-Server gibt.
 *
 * Dateiformat `an-<Name>.json`: { an, stand (ISO), app, offen: [{ aufgabe, titel, kommentar, von, zeit (ISO), text }] }
 * Dateiformat `von-<Name>.json`: { von, antworten: [{ id, aufgabe, kommentar?, text, erledigt?, zeit? }] }
 */
import type { Person, Workspace } from './types';
import * as Cm from './comments';
import { noteById } from './notes';
import { meId, personsWithClaude, CLAUDE_ID } from './persons';

export const MAILBOX_DIR = 'Briefkasten';
export const MAILBOX_HINT_PATH = '~/Projects/e-sources/docs/Briefkasten/';
export const REPLY_PREFIX = 'mb-';
export const REPLIES_MAX = 200;

/** Dateiname einer Person (Buchstaben, Ziffern, Bindestrich – Umlaute bleiben). */
export const fileSlug = (name: string): string =>
  name
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'Person';
export const outName = (p: Pick<Person, 'name'>) => `an-${fileSlug(p.name)}.json`;
export const inName = (p: Pick<Person, 'name'>) => `von-${fileSlug(p.name)}.json`;

/** Wer bekommt einen Briefkasten: Personen und Claude, nicht ich, keine Teams und Rollen. */
export function mailPersons(ws: Workspace): Person[] {
  const me = meId(ws);
  return personsWithClaude(ws).filter((p) => !p.me && p.id !== me && (p.kind === 'person' || p.kind === 'assistant'));
}

export interface OutItem {
  aufgabe: string;
  titel: string;
  kommentar: string;
  von: string;
  zeit: string;
  text: string;
}
export interface OutFile {
  an: string;
  stand: string;
  app: string;
  hinweis: string;
  offen: OutItem[];
}

/** Inhalt von `an-<Name>.json`: offene (nicht erledigte) Erwähnungen dieser Person, älteste zuerst. */
export function outboxFor(ws: Workspace, p: Person, app: string, now = Date.now()): OutFile {
  const offen = Cm.mentionsFor(ws, p.id, { open: true })
    .reverse()
    .map((m) => ({ aufgabe: m.note, titel: m.title, kommentar: m.cid, von: m.by || 'Ich', zeit: new Date(m.at).toISOString(), text: m.text }));
  return {
    an: p.name,
    stand: new Date(now).toISOString(),
    app,
    hinweis: `Antworten nach ${inName(p)}: { "von": "${p.name}", "antworten": [{ "id": "eindeutig", "aufgabe": "<Aufgabe>", "kommentar": "<Kommentar>", "text": "…", "erledigt": true }] }`,
    offen,
  };
}

export interface Reply {
  /** Eindeutig je Absender – doppelte werden nicht übernommen. */
  id: string;
  person: string;
  name: string;
  note: string;
  /** Kommentar, auf den geantwortet wird (dessen Erwähnung wird erledigt). */
  cid?: string;
  text: string;
  done: boolean;
  at?: number;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** `von-<Name>.json` lesen. Nur bekannte Personen (Name in der Datei = Person des Dateinamens) und bekannte Aufgaben. */
export function parseReplies(ws: Workspace, raw: unknown, from: Person): Reply[] {
  if (!raw || typeof raw !== 'object') return [];
  const r = raw as { von?: unknown; antworten?: unknown };
  const who = str(r.von, 60);
  // Rechte: die Datei muss von der Person sein, deren Briefkasten es ist, und die Person muss in der Liste stehen
  if (who && fileSlug(who).toLocaleLowerCase('de') !== fileSlug(from.name).toLocaleLowerCase('de')) return [];
  if (!personsWithClaude(ws).some((p) => p.id === from.id)) return [];
  if (!Array.isArray(r.antworten)) return [];
  const out: Reply[] = [];
  for (const a of r.antworten.slice(0, REPLIES_MAX)) {
    if (!a || typeof a !== 'object') continue;
    const x = a as Record<string, unknown>;
    const id = str(x.id, 60);
    const note = str(x.aufgabe, 80);
    const text = str(x.text, Cm.COMMENT_MAX);
    const done = x.erledigt === true;
    if (!id || !note || !noteById(ws, note) || (!text && !done)) continue;
    const cid = str(x.kommentar, 80) || undefined;
    const t = typeof x.zeit === 'string' ? Date.parse(x.zeit) : typeof x.zeit === 'number' ? x.zeit : NaN;
    out.push({ id, person: from.id, name: from.name, note, ...(cid ? { cid } : {}), text, done, ...(Number.isFinite(t) ? { at: t } : {}) });
  }
  return out;
}

const replyCid = (r: Pick<Reply, 'person' | 'id'>) => `${REPLY_PREFIX}${r.person}-${r.id}`.slice(0, 120);

/** Antworten übernehmen: Kommentar „von <Name>“ (gelesen von der Person, für mich neu) und ggf. Erwähnung erledigt. */
export function applyReplies(ws: Workspace, replies: readonly Reply[], now = Date.now()): { ws: Workspace; added: number } {
  let out = ws;
  let added = 0;
  for (const r of replies) {
    const n = noteById(out, r.note);
    if (!n) continue;
    const cid = replyCid(r);
    if (n.trail.some((e) => e.what === 'comment' && e.id === cid)) continue; // schon übernommen
    if (r.text) {
      const res = Cm.addComment(out, r.note, r.text, { by: r.name, as: r.person, cid, now: Math.min(r.at ?? now, now) });
      if (!res) continue;
      out = res.ws;
    } else {
      // nur „erledigt“: als stiller Vermerk, damit es nicht zweimal läuft
      const res = Cm.addComment(out, r.note, `✓ erledigt`, { by: r.name, as: r.person, cid, now });
      if (!res) continue;
      out = res.ws;
    }
    if (r.done && r.cid) out = Cm.setCommentDone(out, r.note, r.cid, r.person, true, now);
    added++;
  }
  return { ws: out, added };
}

export const isClaude = (p: Pick<Person, 'id'>) => p.id === CLAUDE_ID;

// ---------------------------------------------------------------- Ordner im Browser (Chrome/Edge)

type Perm = 'granted' | 'denied' | 'prompt';
interface FileH {
  getFile(): Promise<File>;
  createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }>;
}
export interface DirH {
  name: string;
  queryPermission?(o: { mode: 'readwrite' }): Promise<Perm>;
  requestPermission?(o: { mode: 'readwrite' }): Promise<Perm>;
  getFileHandle(name: string, o?: { create?: boolean }): Promise<FileH>;
}
type PickWin = { showDirectoryPicker?: (o?: { id?: string; mode?: 'readwrite'; startIn?: string }) => Promise<DirH> };

/** Kann dieser Browser in einen Ordner schreiben? (Safari, iPad: nein) */
export const canMailbox = (): boolean => typeof window !== 'undefined' && typeof (window as unknown as PickWin).showDirectoryPicker === 'function';

const IDB = 'esource.mailbox';
const ST = 'dir';
function idb(): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    if (typeof indexedDB === 'undefined') return fail(new Error('IndexedDB fehlt'));
    const r = indexedDB.open(IDB, 1);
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

export const MAILBOX_EVENT = 'esource:mailbox';
export type MailState = { kind: 'none' } | { kind: 'unsupported' } | { kind: 'ask'; name: string } | { kind: 'ok'; name: string; at?: number; error?: string; auto?: boolean };
let state: MailState = { kind: canMailbox() ? 'none' : 'unsupported' };
let handle: DirH | null = null;

// ---------------------------------------------------------------- V305: automatisch über den Dev-Server

export const SERVER_BOX = '/__briefkasten/';
export const SERVER_BOX_NAME = 'docs/Briefkasten';
/** Erlaubte Dateinamen – dieselbe Regel prüft der Dev-Server. */
export const boxFileOk = (name: string): boolean => /^(an|von)-[\p{L}\p{N}-]{1,40}\.json$/u.test(name);
let server = false;
/** Antwortet der Dev-Server mit dem Briefkasten? (online, ohne Dev-Server: nein) */
async function probeServer(): Promise<boolean> {
  try {
    if (typeof fetch !== 'function') return false;
    const r = await fetch(SERVER_BOX, { cache: 'no-store' });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return false;
    const j = (await r.json()) as { briefkasten?: unknown };
    return j?.briefkasten === true;
  } catch {
    return false;
  }
}
async function writeBox(name: string, text: string): Promise<void> {
  if (server) {
    const r = await fetch(SERVER_BOX + encodeURIComponent(name), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: text });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return;
  }
  const f = await handle!.getFileHandle(name, { create: true });
  const w = await f.createWritable();
  await w.write(text);
  await w.close();
}
/** Datei lesen; fehlt sie, `null`. */
async function readBox(name: string): Promise<string | null> {
  if (server) {
    const r = await fetch(SERVER_BOX + encodeURIComponent(name), { cache: 'no-store' });
    return r.ok ? r.text() : null;
  }
  try {
    const f = await handle!.getFileHandle(name);
    return await (await f.getFile()).text();
  } catch {
    return null;
  }
}
const tell = (s: MailState) => {
  state = s;
  try {
    window.dispatchEvent(new CustomEvent(MAILBOX_EVENT));
  } catch {
    /* ohne Fenster */
  }
};
export const mailState = (): MailState => state;

/** Beim Start: gespeicherten Ordner holen; ohne Klick ist nach einem Neustart meist eine Bestätigung nötig. */
export async function restoreMailbox(): Promise<MailState> {
  // V305: zuerst der Dev-Server – dann ohne Klick und in jedem Browser
  if (await probeServer()) {
    server = true;
    handle = null;
    tell({ kind: 'ok', name: SERVER_BOX_NAME, auto: true });
    return state;
  }
  if (!canMailbox()) return state;
  try {
    const h = (await idbDo<DirH | undefined>('readonly', (s) => s.get('dir') as IDBRequest<DirH | undefined>)) ?? null;
    if (!h) return state;
    handle = h;
    const p = (await h.queryPermission?.({ mode: 'readwrite' })) ?? 'prompt';
    tell(p === 'granted' ? { kind: 'ok', name: h.name } : { kind: 'ask', name: h.name });
  } catch {
    /* kein gespeicherter Ordner */
  }
  return state;
}

/** Ordner wählen (Klick) bzw. Freigabe bestätigen. */
export async function connectMailbox(pickNew = false): Promise<MailState> {
  if (!canMailbox()) return state;
  if (handle && !pickNew) {
    const p = (await handle.requestPermission?.({ mode: 'readwrite' })) ?? 'granted';
    tell(p === 'granted' ? { kind: 'ok', name: handle.name } : { kind: 'ask', name: handle.name });
    return state;
  }
  const h = await (window as unknown as PickWin).showDirectoryPicker!({ id: 'esource-briefkasten', mode: 'readwrite', startIn: 'documents' });
  handle = h;
  await idbDo('readwrite', (s) => s.put(h, 'dir')).catch(() => undefined);
  tell({ kind: 'ok', name: h.name });
  return state;
}

/** Ordner vergessen (Dateien bleiben). */
export async function forgetMailbox(): Promise<void> {
  handle = null;
  await idbDo('readwrite', (s) => s.delete('dir')).catch(() => undefined);
  tell({ kind: canMailbox() ? 'none' : 'unsupported' });
}

/**
 * Einmal abgleichen: `an-*.json` schreiben (nur wenn sich die offenen Erwähnungen geändert haben) und alle
 * `von-*.json` lesen. Gibt die neuen Antworten zurück (übernehmen per Aktion `mailIn`).
 */
const lastOut = new Map<string, string>();
export async function syncMailbox(ws: Workspace, app: string, now = Date.now()): Promise<Reply[]> {
  if ((!handle && !server) || state.kind !== 'ok') return [];
  const where = server ? SERVER_BOX_NAME : handle!.name;
  const replies: Reply[] = [];
  try {
    for (const p of mailPersons(ws)) {
      const out = outboxFor(ws, p, app, now);
      const sig = JSON.stringify(out.offen);
      const name = outName(p);
      if (lastOut.get(name) !== sig && (out.offen.length || isClaude(p) || lastOut.has(name))) {
        await writeBox(name, JSON.stringify(out, null, 2));
        lastOut.set(name, sig);
      }
      try {
        const text = await readBox(inName(p));
        if (text) replies.push(...parseReplies(ws, JSON.parse(text), p));
      } catch {
        /* keine oder unlesbare Antworten dieser Person */
      }
    }
    tell({ kind: 'ok', name: where, at: now, ...(server ? { auto: true } : {}) });
  } catch (e) {
    tell({ kind: 'ok', name: where, error: e instanceof Error ? e.message : String(e), ...(server ? { auto: true } : {}) });
  }
  return replies;
}
