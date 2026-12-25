/**
 * F-169 Stufe 2: Abgleich zwischen Geräten über ein geheimes GitHub Gist (bis der eigene Server F-81 kommt).
 *
 * Der Schlüssel (persönliches Zugangs-Token mit nur dem Recht „gist“) liegt nur auf diesem Gerät –
 * nie in der Export-Datei, nie im Testmodus. Das Gist enthält dieselbe Datei wie „Als Datei
 * speichern“ (inklusive Profil und Begrüßung; Entscheidung Enrico V58). Geheim heißt nicht verschlüsselt.
 *
 * Regel: Hat nur eine Seite seit dem letzten Abgleich geändert, gewinnt sie. Haben beide geändert,
 * gewinnt ohne Rückfrage der neuere Stand (Entscheidung Enrico V58: „Das soll einfach passieren“);
 * der ersetzte Stand dieses Geräts bleibt für „Rückgängig“ erhalten, auf GitHub hat das Gist ohnehin
 * einen Verlauf aller Fassungen.
 */
import { FILE_NAME, deviceLabel, readTransferFile, toTransferFile, type TransferFile } from './transfer';
import { PROBE } from './probe';
import { DEMO } from './demoMode';
import type { Workspace } from './types';
import { loadFailed } from './loadGuard';

export const GIST_DESC = 'E-Sources Abgleich';
/** A521: Name des Schlüssels mit Gerät, z. B. „E-Sources Abgleich Windows“. GitHub lehnt einen schon vergebenen Namen ab („Note has already been taken“). */
export function tokenName(ua: string, touch: boolean): string {
  const d = deviceLabel(ua, touch);
  return `E-Sources Abgleich ${d.replace(/-PC$/, '').replace(/[()]/g, '')}`;
}
/** Vorausgefüllte GitHub-Seite für einen neuen Schlüssel mit nur dem Recht „gist“. */
export const tokenUrl = (name: string): string => `https://github.com/settings/tokens/new?scopes=gist&description=${encodeURIComponent(name)}`;
/** A524: Schlüssel für einen Gast mit Datum und Uhrzeit, z. B. „E-Sources Gast 2026-12-25 17.05“. Jeder Gast-Schlüssel braucht einen eigenen Namen. */
export function guestTokenUrl(app: 'E-Sources' | 'ES-zen', now: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return tokenUrl(`${app} Gast ${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}.${two(now.getMinutes())}`);
}
/** V65: Text, wenn im Gist ein Stand einer neueren App-Version liegt. */
export const GIST_NEWER =
  'Ein anderes Gerät nutzt schon eine neuere E-Sources-Version. Bitte diese Seite neu laden – bis dahin sendet dieses Gerät nichts, damit dort nichts verloren geht.';
export const SIGNUP_URL = 'https://github.com/signup';
const API = 'https://api.github.com';
const KEY = 'esource.gist.v1';
/** A521: letzter Abgleich nach „Trennen“, ohne Schlüssel – neu verbunden mit demselben Gist ist das Gerät nicht „neu“ */
const LAST = 'esource.gist.last';

export interface GistConfig {
  token: string;
  /** GitHub-Name des Kontos (nur zur Anzeige). */
  login: string;
  /** Id des Gists; leer, solange noch nichts gesendet wurde. */
  gistId: string;
  /** Speicherzeitpunkt (savedAt) des Stands, der zuletzt geholt oder gesendet wurde. */
  seen: string;
  /** Lokaler Zeitpunkt (ms) des letzten Abgleichs – Änderungen danach gelten als neu. */
  syncedAt: number;
}

/**
 * V329 (Enrico 07.12.2026 „localhost nur mit Dummydaten, die Onlineversion mit dem Gist“ – nach dem dritten
 * Datenverlust durch den Abgleich zweier Browser): Der lokale Dev-Server gleicht nie ab. Echte Daten liegen nur in
 * der Online-Fassung; localhost ist Testumgebung. In den Tests (MODE „test“) bleibt der Abgleich prüfbar.
 */
export const LOCAL_DEV = import.meta.env?.DEV === true && import.meta.env?.MODE !== 'test';
// V334: der Demo-Bereich „Beispiel-CRM“ gleicht nie ab
const OFF = (typeof window !== 'undefined' && window.self !== window.top) || PROBE || DEMO || LOCAL_DEV;

export function loadGist(): GistConfig | null {
  if (OFF) return null;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<GistConfig> | null;
    if (!c || typeof c.token !== 'string' || !c.token) return null;
    return { token: c.token, login: String(c.login ?? ''), gistId: String(c.gistId ?? ''), seen: String(c.seen ?? ''), syncedAt: Number(c.syncedAt) || 0 };
  } catch {
    return null;
  }
}

export function saveGist(c: GistConfig): void {
  if (OFF) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    // ohne Speicher kein Abgleich
  }
}

export function clearGist(): void {
  try {
    const c = loadGist();
    if (c?.gistId && c.seen) localStorage.setItem(LAST, JSON.stringify({ gistId: c.gistId, seen: c.seen, syncedAt: c.syncedAt }));
    localStorage.removeItem(KEY);
  } catch {
    // nichts zu tun
  }
}

/** Letzter Abgleich mit genau diesem Gist, sonst leer. */
function lastSync(gistId: string): Pick<GistConfig, 'seen' | 'syncedAt'> {
  try {
    const l = JSON.parse(localStorage.getItem(LAST) ?? 'null') as Partial<GistConfig> | null;
    if (gistId && l?.gistId === gistId && typeof l.seen === 'string') return { seen: l.seen, syncedAt: Number(l.syncedAt) || 0 };
  } catch {
    // dann wie ein neues Gerät
  }
  return { seen: '', syncedAt: 0 };
}

/** A521: Dieses Gerät hat mit diesem Gist noch nie abgeglichen. `syncedAt` 0 allein genügt nicht, das setzt auch „Rückgängig“. */
export const firstSync = (c: Pick<GistConfig, 'seen' | 'syncedAt'>): boolean => !c.syncedAt && !c.seen;

export const gistAvailable = !OFF;

export type SyncPlan = 'none' | 'push' | 'pull' | 'conflict';

/** Was ist zu tun? `remoteSavedAt` = null: im Gist liegt noch kein Stand. */
export function planSync(localChangedAt: number, c: Pick<GistConfig, 'seen' | 'syncedAt'>, remoteSavedAt: string | null): SyncPlan {
  if (remoteSavedAt === null) return 'push';
  const local = localChangedAt > c.syncedAt;
  const remote = remoteSavedAt !== c.seen;
  if (local && remote) return 'conflict';
  if (remote) return 'pull';
  if (local) return 'push';
  return 'none';
}

/**
 * V329 (Datenverlust 07.12., 3. Mal): Haben beide Seiten geändert und der Stand dieses Geräts hat weniger Notizen als
 * der im Abgleich, wird er nie still hochgeladen – auch wenn er neuer ist (Browser mit altem Stand, 403 Notizen, morgens
 * nur von E-Sources selbst geändert, überschrieb den echten Stand mit 566). Rückfrage statt Gewinner (useGistSync).
 */
export const conflictShrinks = (here: Workspace, there: Workspace): boolean => (here.notes ?? []).length < (there.notes ?? []).length;

/**
 * V332 (Datenverlust 07.12., 4. Mal – Notizblock „Key Account Management“ mit zwei Notizen; Enrico: „Das muss nachhaltig
 * verbessert werden“). Allgemeine Regel „Was es nur auf diesem Gerät gibt, geht nie still verloren“: Notizen und Sheets,
 * die hier stehen, im Abgleich aber nicht. Haben beide Seiten geändert und würde geholt, fragt der Abgleich nach, statt
 * sie zu ersetzen – egal wie klein der Unterschied ist (die Schwelle „weniger als die Hälfte“ ließ zwei Notizen durch).
 */
export function onlyHere(here: Workspace, there: Workspace): { notes: number; sheets: number; names: string[] } {
  const tn = new Set((there.notes ?? []).map((n) => n.id));
  const tv = new Set((there.noteViews ?? []).map((v) => v.id));
  const notes = (here.notes ?? []).filter((n) => !tn.has(n.id));
  const sheets = (here.noteViews ?? []).filter((v) => !tv.has(v.id));
  const nameOf = (n: { title?: string; text?: string }) => (n.title || (n.text ?? '').split('\n')[0].replace(/^[#\s*-]+/, '')).trim().slice(0, 40) || '…';
  const names = [...sheets.map((v) => v.name || '…'), ...notes.map(nameOf)];
  return { notes: notes.length, sheets: sheets.length, names: [...new Set(names)].slice(0, 5) };
}

/** Beide Seiten haben geändert: der neuere Stand gewinnt (bei Gleichstand dieses Gerät). */
export function newerWins(localChangedAt: number, remoteSavedAt: string): 'push' | 'pull' {
  return Date.parse(remoteSavedAt) > localChangedAt ? 'pull' : 'push';
}

/** Fehler mit verständlichem Text für Anwender. */
export class GistError extends Error {}

/** Bereinigt einen eingefügten Schlüssel (Leerzeichen, Zeilenumbrüche, „token “ davor). */
export const cleanToken = (s: string): string => s.replace(/^\s*(token|bearer)\s+/i, '').replace(/\s+/g, '');

async function gh(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      ...init,
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    });
  } catch {
    throw new GistError('Keine Verbindung zu GitHub. Bist du online?');
  }
  if (res.status === 401) throw new GistError('GitHub kennt diesen Schlüssel nicht (falsch kopiert, abgelaufen oder gelöscht).');
  if (res.status === 403 || res.status === 429) throw new GistError('GitHub lässt das gerade nicht zu (Recht „gist“ fehlt oder zu viele Anfragen). Später noch einmal versuchen.');
  return res;
}

/** Prüft den Schlüssel und sucht ein schon vorhandenes Abgleich-Gist (z. B. vom anderen Gerät). */
export async function connectGist(token: string): Promise<GistConfig> {
  const user = await gh(token, '/user');
  if (!user.ok) throw new GistError(`GitHub antwortet mit Fehler ${user.status}.`);
  const scopes = user.headers.get('x-oauth-scopes');
  if (scopes !== null && !scopes.split(',').map((s) => s.trim()).includes('gist'))
    throw new GistError('Dem Schlüssel fehlt das Recht „gist“. Bitte einen neuen Schlüssel über den Link anlegen – dort ist „gist“ schon angehakt.');
  const login = String(((await user.json()) as { login?: string }).login ?? '');
  const list = await gh(token, '/gists?per_page=100');
  if (!list.ok) throw new GistError(`GitHub antwortet mit Fehler ${list.status}.`);
  const gists = (await list.json()) as { id: string; description: string | null; files: Record<string, unknown> }[];
  const found = gists.find((g) => g.description === GIST_DESC && g.files && FILE_NAME in g.files);
  return { token, login, gistId: found?.id ?? '', ...lastSync(found?.id ?? '') };
}

/** Holt den Stand aus dem Gist; null, wenn es (noch) keinen gibt. */
export async function fetchRemote(c: GistConfig): Promise<TransferFile | null> {
  if (!c.gistId) return null;
  const res = await gh(c.token, `/gists/${c.gistId}`);
  if (res.status === 404) return null; // Gist gelöscht: beim nächsten Senden neu anlegen
  if (!res.ok) throw new GistError(`GitHub antwortet mit Fehler ${res.status}.`);
  const g = (await res.json()) as { files: Record<string, { content?: string; truncated?: boolean; raw_url?: string } | null> };
  const f = g.files?.[FILE_NAME];
  if (!f) return null;
  let text = f.content ?? '';
  if (f.truncated && f.raw_url) {
    try {
      text = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
    } catch {
      throw new GistError('Keine Verbindung zu GitHub. Bist du online?');
    }
  }
  const r = readTransferFile(text);
  if (r.ok) return r.file;
  // V65: Ein anderes Gerät hat schon eine neuere App – dieses sendet nichts, sonst gingen dort neue Daten verloren
  if (r.newer) throw new GistError(GIST_NEWER);
  throw new GistError(`Der Stand auf GitHub ist nicht lesbar: ${r.error}`);
}

/** Sendet den Stand; legt das geheime Gist beim ersten Mal an. Liefert Gist-Id und savedAt. */
export async function pushRemote(c: GistConfig, ws: Workspace, device: string): Promise<{ gistId: string; savedAt: string }> {
  // V304 (loadGuard.ts): nach einem Ladefehler nie hochladen – der Ersatzstand würde die anderen Geräte überschreiben
  if (loadFailed()) throw new GistError('Nicht hochgeladen: Der gespeicherte Stand ließ sich nicht laden. Bitte Seite neu laden.');
  const file = toTransferFile(ws, device);
  const body = JSON.stringify({ description: GIST_DESC, files: { [FILE_NAME]: { content: JSON.stringify(file) } } });
  let res = c.gistId ? await gh(c.token, `/gists/${c.gistId}`, { method: 'PATCH', body }) : null;
  if (!res || res.status === 404) {
    res = await gh(c.token, '/gists', { method: 'POST', body: JSON.stringify({ ...JSON.parse(body), public: false }) });
  }
  if (!res.ok) throw new GistError(`GitHub antwortet mit Fehler ${res.status}.`);
  const id = String(((await res.json()) as { id?: string }).id ?? c.gistId);
  return { gistId: id, savedAt: file.savedAt };
}

// ---------------------------------------------------------------- V304: frühere Fassungen (Rettung nach Datenverlust)

export interface GistVersion {
  version: string;
  at: string;
}

/** Fassungen des Gists, neueste zuerst (GitHub behält jede). */
export async function listVersions(c: GistConfig, max = 100): Promise<GistVersion[]> {
  if (!c.gistId) return [];
  const res = await gh(c.token, `/gists/${c.gistId}/commits?per_page=${Math.min(100, max)}`);
  if (!res.ok) throw new GistError(`GitHub antwortet mit Fehler ${res.status}.`);
  const list = (await res.json()) as { version?: string; committed_at?: string }[];
  return list.filter((x) => x.version && x.committed_at).map((x) => ({ version: x.version!, at: x.committed_at! }));
}

/** Eine bestimmte Fassung holen. */
export async function fetchVersion(c: GistConfig, version: string): Promise<TransferFile> {
  const res = await gh(c.token, `/gists/${c.gistId}/${version}`);
  if (!res.ok) throw new GistError(`GitHub antwortet mit Fehler ${res.status}.`);
  const g = (await res.json()) as { files: Record<string, { content?: string; truncated?: boolean; raw_url?: string } | null> };
  const f = g.files?.[FILE_NAME];
  if (!f) throw new GistError('In dieser Fassung fehlt der Stand.');
  let text = f.content ?? '';
  if (f.truncated && f.raw_url) {
    try {
      text = await (await fetch(f.raw_url, { cache: 'no-store' })).text();
    } catch {
      throw new GistError('Keine Verbindung zu GitHub. Bist du online?');
    }
  }
  const r = readTransferFile(text);
  if (r.ok) return r.file;
  throw new GistError(`Diese Fassung ist nicht lesbar: ${r.error}`);
}
