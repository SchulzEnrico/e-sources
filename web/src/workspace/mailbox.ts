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
import { noteById, viewById, viewsOf, idsIn } from './notes';
import * as Db from './dayBoards';
import * as Pn from './plan';
import { meId, personsWithClaude, CLAUDE_ID, CLAUDE_NAME } from './persons';
import { PRUEFLISTE_VIEW } from './pruefliste';
import * as Sh from './sheets';
import { setState } from './notes';
import { taskDiag, type Diag } from './mailDiag';
import { TASK_SHOW, type TaskShow } from './taskDesk';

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
  /** V308: warum der Eintrag im Briefkasten steht – „Erwähnung“ (@Person) oder „Prüfliste“ (Kommentar an einem Prüfpunkt). */
  art: 'Erwähnung' | 'Prüfliste' | 'Notiztext';
  aufgabe: string;
  titel: string;
  kommentar: string;
  von: string;
  zeit: string;
  text: string;
  /** V323 (Prüfauftrag V322 „@enrico“ landete bei Hr. Meier): wem dieser Stand die Erwähnungen im Text zuordnet */
  erkannt?: string[];
  /** V323: Eintrag stammt aus einem anderen Stand (Kommentar ist hier unbekannt, z. B. gelöscht) – bleibt nach V308 stehen */
  fremd?: true;
}
export interface OutFile {
  an: string;
  stand: string;
  app: string;
  hinweis: string;
  offen: OutItem[];
  /** V314: nur für Claude – Lage der Aufgaben (siehe `mailDiag.ts`) */
  lage?: Diag;
}

/**
 * V308 (Enrico 12:16 „Prüfe auch, ob du den neuen Kommentar findest, den ich dir in einem der Prüfpunkte hinterlassen
 * habe. Ich möchte, dass wir zukünftig auf diese Weise arbeiten“): **Kommentare an Prüfpunkten gehen immer an Claude** –
 * auch ohne „@Claude“. Gilt für jede Aufgabe im Sheet „Prüfliste Testphase“ (auch selbst angelegte Zeilen) und jeden
 * Prüfpunkt `pruef-<Nr>`, wo immer er gerade liegt. Nicht dabei: Claudes eigene Kommentare und Antworten aus dem
 * Briefkasten. Offen, bis Claude sie erledigt (Antwort mit `erledigt: true`).
 */
export function pruefNoteIds(ws: Workspace): Set<string> {
  const v = viewById(ws, PRUEFLISTE_VIEW);
  const ids = new Set(v ? idsIn(v) : []);
  for (const n of ws.notes ?? []) if (n.id.startsWith('pruef-')) ids.add(n.id);
  return ids;
}

/** Offene Kommentare an Prüfpunkten für Claude (neueste zuerst, wie `mentionsFor`). */
export function pruefCommentsForClaude(ws: Workspace): Cm.Mention[] {
  const ids = pruefNoteIds(ws);
  const claude = CLAUDE_NAME.toLocaleLowerCase('de');
  const out: Cm.Mention[] = [];
  for (const n of ws.notes ?? []) {
    if (!ids.has(n.id)) continue;
    for (const c of Cm.commentsOf(n)) {
      if (!c.id || (c.by ?? '').trim().toLocaleLowerCase('de') === claude || c.id.startsWith(`${REPLY_PREFIX}${CLAUDE_ID}-`)) continue;
      if (Cm.isDoneBy(c, CLAUDE_ID)) continue;
      out.push({ note: n.id, title: (n.title || n.text.split('\n')[0] || '').replace(/^#+\s*/, '').trim(), cid: c.id, by: c.by ?? '', at: c.at, text: (c.text ?? '').replace(/\s+/g, ' ').trim(), seen: Cm.isSeenBy(c, CLAUDE_ID), done: false });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

/** Alles, was im Briefkasten einer Person offen ist: Erwähnungen, bei Claude zusätzlich die Kommentare an Prüfpunkten. */
/**
 * V309 (Enrico 12:48 „jetzt schreibe ich es dir direkt oben in den Bereich der Notiz“): **„@Name“ im Notiztext**
 * erreicht die Person wie ein Kommentar. Je Absatz mit der Erwähnung ein Eintrag; Schlüssel `text-<Prüfsumme>` aus dem
 * Absatz – ändert Enrico den Absatz, ist es ein neuer Eintrag. Erledigt, sobald eine Antwort mit diesem Schlüssel
 * übernommen ist (Antwort-Kommentar trägt ihn unsichtbar in `detail`). Nur gespeicherte Notizen (kein Entwurf).
 */
export const TEXT_KEY = 'text-';
const hashOf = (s: string): string => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
/** Absätze des Notiztexts (Leerzeile trennt); Bilder werden zu „[Bild]“, Leerraum zusammengezogen. */
export function textParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/!\[[^\]]*\]\([^)]*\)/g, '[Bild]').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}
export function textMentionsFor(ws: Workspace, p: Person): Cm.Mention[] {
  const out: Cm.Mention[] = [];
  for (const n of ws.notes ?? []) {
    if (!n.text || !n.text.includes('@')) continue;
    const done = new Set(n.trail.filter((e) => e.what === 'comment' && e.detail?.startsWith(TEXT_KEY)).map((e) => e.detail));
    for (const para of textParagraphs(n.text)) {
      if (!para.includes('@') || !Cm.mentionsIn(ws, para).some((x) => x.id === p.id)) continue;
      const key = `${TEXT_KEY}${p.id}-${hashOf(para)}`;
      if (done.has(key)) continue;
      out.push({ note: n.id, title: (n.title || n.text.split('\n')[0] || '').replace(/^#+\s*/, '').trim(), cid: key, by: ws.profile?.name ?? '', at: n.changed ?? n.created ?? 0, text: para.slice(0, 2000), seen: false, done: false });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

export function openFor(ws: Workspace, p: Person): { m: Cm.Mention; art: OutItem['art'] }[] {
  const out: { m: Cm.Mention; art: OutItem['art'] }[] = Cm.mentionsFor(ws, p.id, { open: true }).map((m) => ({ m, art: 'Erwähnung' }));
  if (p.id !== CLAUDE_ID) return [...out, ...textMentionsFor(ws, p).map((m) => ({ m, art: 'Notiztext' as const }))].sort((a, b) => b.m.at - a.m.at);
  const have = new Set(out.map((x) => x.m.cid));
  for (const m of pruefCommentsForClaude(ws)) if (!have.has(m.cid)) out.push({ m, art: 'Prüfliste' });
  for (const m of textMentionsFor(ws, p)) out.push({ m, art: 'Notiztext' });
  return out.sort((a, b) => b.m.at - a.m.at);
}

/** Inhalt von `an-<Name>.json`: offene (nicht erledigte) Erwähnungen dieser Person, älteste zuerst. */
export function outboxFor(ws: Workspace, p: Person, app: string, now = Date.now()): OutFile {
  const offen = openFor(ws, p)
    .reverse()
    .map(({ m, art }): OutItem => {
      const who = art === 'Erwähnung' ? Cm.mentionsIn(ws, m.text).map((x) => x.name) : [];
      return { art, aufgabe: m.note, titel: m.title, kommentar: m.cid, von: m.by || 'Ich', zeit: new Date(m.at).toISOString(), text: m.text, ...(who.length ? { erkannt: who } : {}) };
    });
  return {
    an: p.name,
    stand: new Date(now).toISOString(),
    app,
    hinweis: `Antworten nach ${inName(p)}: { "von": "${p.name}", "antworten": [{ "id": "eindeutig", "aufgabe": "<Aufgabe>", "kommentar": "<Kommentar>", "text": "…", "erledigt": true, "abhaken": false }] }`,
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
  /** V309 (Enrico 12:35 „kannst du das nicht auch abhaken?“): `abhaken: true` hakt die Aufgabe ab – einmalig beim Übernehmen. */
  check?: boolean;
  /** V320: `termine: { von, bis, tagesboard }` – offene Aufgaben des Sheets dieser Aufgabe gleichmäßig auf die Tage
   *  verteilen und (wahlweise) jeden Morgen ein Tagesboard anlegen. Läuft wie alles hier nur einmal. */
  plan?: { from: string; to: string; boards: boolean; /** V322 (F12): vorhandene Termine als Plan übernehmen */ adopt?: boolean };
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
    const check = x.abhaken === true;
    // V322 (F12): `plan: { von, bis }` übernimmt die vorhandenen Termine als Plan (eigenes Feld – ältere Fassungen
    // überspringen es, statt neu zu verteilen); `termine` verteilt wie in V320
    const pl = x.plan && typeof x.plan === 'object' ? (x.plan as Record<string, unknown>) : null;
    const tm = pl ?? (x.termine && typeof x.termine === 'object' ? (x.termine as Record<string, unknown>) : null);
    const plan = tm && typeof tm.von === 'string' && typeof tm.bis === 'string' && Db.daysBetween(tm.von, tm.bis).length ? { from: tm.von, to: tm.bis, boards: pl ? true : tm.tagesboard === true, ...(pl ? { adopt: true } : {}) } : undefined;
    if (!id || !note || !noteById(ws, note) || (!text && !done && !check && !plan)) continue;
    const cid = str(x.kommentar, 80) || undefined;
    const t = typeof x.zeit === 'string' ? Date.parse(x.zeit) : typeof x.zeit === 'number' ? x.zeit : NaN;
    out.push({ id, person: from.id, name: from.name, note, ...(cid ? { cid } : {}), text, done, ...(check ? { check: true } : {}), ...(plan ? { plan } : {}), ...(Number.isFinite(t) ? { at: t } : {}) });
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
      // nur „erledigt“ (bzw. V320 nur „termine“): als stiller Vermerk, damit es nicht zweimal läuft
      const mark = r.plan?.adopt && !r.done && !r.check ? `📅 Als Plan übernommen: ${r.plan.from.split('-').reverse().join('.')} bis ${r.plan.to.split('-').reverse().join('.')}` : r.plan && !r.done && !r.check ? `📅 Termine verteilt: ${r.plan.from.split('-').reverse().join('.')} bis ${r.plan.to.split('-').reverse().join('.')}` : `✓ erledigt`;
      const res = Cm.addComment(out, r.note, mark, { by: r.name, as: r.person, cid, now });
      if (!res) continue;
      out = res.ws;
    }
    // V309: Antwort auf eine Erwähnung im Notiztext – Schlüssel am Antwort-Kommentar vermerken (dann erledigt)
    if (r.cid?.startsWith(TEXT_KEY)) out = { ...out, notes: (out.notes ?? []).map((x) => (x.id === r.note ? { ...x, trail: x.trail.map((e) => (e.what === 'comment' && e.id === cid ? { ...e, detail: r.cid } : e)) } : x)) };
    else if (r.done && r.cid) out = Cm.setCommentDone(out, r.note, r.cid, r.person, true, now);
    if (r.check) out = checkTask(out, r.note, r.name, now);
    if (r.plan) out = applyPlan(out, r.note, r.plan, r.name, now);
    added++;
  }
  return { ws: out, added };
}

/** V320: Termine im Sheet der Aufgabe verteilen, Tagesboard einschalten und – ist heute schon fällig – gleich anlegen. */
export function applyPlan(ws: Workspace, noteId: string, plan: NonNullable<Reply['plan']>, by: string, now = Date.now()): Workspace {
  const sheet = viewsOf(ws).find((v) => v.kind !== 'kanban' && idsIn(v).includes(noteId));
  if (!sheet) return ws;
  // V322 (F12): „plan: true“ – Termine bleiben, sie werden zum Plan (Planzeile, Nachführen)
  let out = plan.adopt ? Pn.adoptPlan(ws, sheet.id, plan.from, plan.to, { now, today: Db.localDay(now) }) : Db.spreadDue(ws, sheet.id, plan.from, plan.to, { by, now }).ws;
  if (plan.boards) out = Db.ensureDayBoards(Db.setDayBoards(out, sheet.id, true), now, { by, now });
  return out;
}

/**
 * V309: Aufgabe aus dem Briefkasten abhaken. Nur einmal (die Antwort wird nur einmal übernommen) – hakt Enrico danach
 * wieder auf, bleibt es dabei. Liegt die Aufgabe auf einem Ablauf-Sheet (Kanban, Abnahme), wird dort abgehakt, wo der
 * Haken hingehört (die Heimat); mit Abnahme landet sie wie sonst in „Abnahme“.
 */
export function checkTask(ws: Workspace, noteId: string, by: string, now = Date.now()): Workspace {
  const n = noteById(ws, noteId);
  if (!n || n.state === 'done' || n.state === 'review') return ws;
  const home = Sh.flowsOf(ws, noteId)[0]?.id;
  const next = Sh.toggleDone(ws, noteId, home, { by, now });
  return next === ws ? setState(ws, noteId, 'done', { by, now }) : next;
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
// V307-Regel „Ein Neuladen von Modulen vergisst nichts“: am globalThis
const lastOut: Map<string, string> = ((globalThis as { __esMailOut?: Map<string, string> }).__esMailOut ??= new Map());

/**
 * V308 allgemeine Regel **„Kein Fenster löscht, was es nicht kennt“** (wie V303 „Kein Fenster überschreibt ein anderes“):
 * Mehrere Fenster, Browser oder Geräte schreiben denselben Briefkasten. Ein Eintrag aus der alten Datei, dessen
 * Kommentar dieser Stand gar nicht kennt, stammt aus einem anderen Stand – er bleibt stehen. Was dieser Stand kennt,
 * entscheidet er selbst (erledigt → fällt weg). Reine Funktion.
 */
/** V323: so lange bleibt ein fremder Eintrag stehen (Tage ab seiner Zeit). */
export const FOREIGN_KEEP_DAYS = 7;

export function keepForeign(ws: Workspace, out: OutFile, prev: unknown): OutFile {
  const old = prev && typeof prev === 'object' && Array.isArray((prev as { offen?: unknown }).offen) ? ((prev as { offen: unknown[] }).offen as Partial<OutItem>[]) : [];
  if (!old.length) return out;
  const known = new Set<string>();
  for (const n of ws.notes ?? []) for (const c of Cm.commentsOf(n)) if (c.id) known.add(c.id);
  const have = new Set(out.offen.map((x) => x.kommentar));
  // V310 (Prüfpunkt 3 blieb nach Claudes Antwort offen): Einträge „@Name“ im Notiztext haben keine Kommentar-Id, sondern
  // den Schlüssel `text-<Person>-<Absatz>`. Diesen Stand kennt ihn, wenn die Notiz bei ihm den Absatz noch hat oder die
  // Antwort darauf schon vermerkt ist – dann entscheidet er selbst (erledigt → fällt weg), sonst bleibt er fremd stehen.
  const knowsText = (x: { kommentar: string; aufgabe: string }) => {
    if (!x.kommentar.startsWith(TEXT_KEY)) return false;
    const n = noteById(ws, x.aufgabe);
    if (!n) return false;
    if (n.trail.some((e) => e.what === 'comment' && e.detail === x.kommentar)) return true;
    const h = x.kommentar.slice(x.kommentar.lastIndexOf('-') + 1);
    return !!n.text && textParagraphs(n.text).some((para) => hashOf(para) === h);
  };
  // V323: Fremdes bleibt nicht ewig – ein anderer Stand schreibt seine offenen Einträge bei jedem Abgleich neu; was
  // länger als FOREIGN_KEEP_DAYS niemand bestätigt hat (z. B. Kommentar gelöscht), fällt weg
  const stand = Date.parse(out.stand);
  const fresh = (x: Partial<OutItem>) => !Number.isFinite(stand) || typeof x.zeit !== 'string' || !(stand - Date.parse(x.zeit) > FOREIGN_KEEP_DAYS * 86_400_000);
  const foreign = old.filter((x): x is OutItem => !!x && typeof x.kommentar === 'string' && typeof x.aufgabe === 'string' && !known.has(x.kommentar) && !have.has(x.kommentar) && !knowsText(x as OutItem) && fresh(x));
  if (!foreign.length) return out;
  const offen = [...out.offen, ...foreign.map((x): OutItem => ({ ...x, fremd: true }))].sort((a, b) => (a.zeit < b.zeit ? -1 : a.zeit > b.zeit ? 1 : 0));
  return { ...out, offen };
}

/** Stellung des Rads an „Alle Aufgaben“ dieses Geräts (wie `TaskDesk.tsx`). */
function deviceShow(): TaskShow {
  try {
    const v = localStorage.getItem('esource.taskShow.v1') ?? '';
    return (TASK_SHOW as readonly string[]).includes(v) ? (v as TaskShow) : 'due';
  } catch {
    return 'due';
  }
}
function safeDiag(ws: Workspace, now: number, seen: string[]): Diag | undefined {
  try {
    return taskDiag(ws, deviceShow(), now, seen);
  } catch {
    return undefined;
  }
}

export async function syncMailbox(ws: Workspace, app: string, now = Date.now()): Promise<Reply[]> {
  if ((!handle && !server) || state.kind !== 'ok') return [];
  const where = server ? SERVER_BOX_NAME : handle!.name;
  const replies: Reply[] = [];
  try {
    for (const p of mailPersons(ws)) {
      const name = outName(p);
      let prev: unknown = null;
      try {
        const t = await readBox(name);
        prev = t ? JSON.parse(t) : null;
      } catch {
        /* keine oder unlesbare Datei */
      }
      const base = keepForeign(ws, outboxFor(ws, p, app, now), prev);
      // V314 (Regel „Claude sieht, was die App sieht“): Lage der Aufgaben nur in Claudes Datei
      const out = isClaude(p) ? { ...base, lage: safeDiag(ws, now, base.offen.map((x) => x.aufgabe)) } : base;
      const sig = JSON.stringify([out.offen, out.lage ?? null]);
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
