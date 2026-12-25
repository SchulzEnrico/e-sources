/**
 * A356 (F-282, G3/P3/P3b): Abgleich eines Profils über ein eigenes geheimes Gist „ES-zen Abgleich“ – verschlüsselt.
 * Jedes Profil hat seine eigene Verbindung; andere Profile auf dem Gerät bleiben hier.
 *
 * Ablauf: holen → zusammenführen (merge.ts) → senden. Jeder gesendete Stand nennt die Fassung, auf der er aufbaut (`from`).
 * Hat ein anderes Gerät genau dazwischen gesendet, fällt das im Verlauf des Gists auf, und seine Fassung kommt dazu.
 */
import { type Box, type Secret, makeSecret, readBox, seal, unseal } from './cipher';
import { type Food, type Profile, type State, cleanFoods, cleanProfile, editProfile, fileOf, loadFile } from './data';
import { retag } from './feedbackStore';
import { keepWiped, takeHabits, wipe } from './habits';
import { keepMedsBack, wipeMeds } from './meds';
import { wipeMind } from './mind';
import { type Marks, type Side, marksOf, mergeSides, sameMarks, toCells } from './merge';
import { current, onChange, update } from './store';
import { cleanToken, tokenName, tokenUrl } from '../../../src/workspace/gist';
import { deviceLabel } from '../../../src/workspace/transfer';
import { isGuest, keep } from './keep';
import { dropSnap } from './tidy';

export const DESC = 'ES-zen Abgleich';
export const FILE = 'es-zen.json';
/** A524: mit Gerät im Namen, GitHub lehnt einen schon vergebenen Namen ab */
export const tokenPage = (): string => tokenUrl(tokenName(navigator.userAgent, navigator.maxTouchPoints > 1).replace('E-Sources', 'ES-zen'));
const API = 'https://api.github.com';
const KEY = 'esource.zen.sync.v1';
const BACKUP = 'esource.zen.sync.backup';
/** Regel aus E-Sources (V329): der Entwicklungs-Server gleicht nie ab – dort stehen nur Testdaten */
export const SYNC_OFF = import.meta.env.DEV && import.meta.env.MODE !== 'test';

export interface Conn { token: string; login: string; gist: string; secret: Secret; /** Fassung des letzten Abgleichs und ihre Zeit */ seen: string; seenAt: string; marks: Marks; at: number; /** Gewohnheiten gelöscht: neues Gist anlegen, das alte samt Verlauf löschen */ renew?: true; /** noch zu löschende alte Gists */ old?: string[]; /** seit wann das Gist nicht zu finden ist (ms) */ lost?: number }
export class SyncError extends Error { constructor(text: string, readonly kind: 'text' | 'password' = 'text') { super(text); } }

// ---------------------------------------------------------------- Verbindungen (nur auf diesem Gerät, nie in der Sicherungsdatei)
type Conns = Record<string, Conn>;
const load = (): Conns => { try { return (JSON.parse(keep.get(KEY) ?? '{}') as Conns) ?? {}; } catch { return {}; } };
const store = (c: Conns) => { try { if (Object.keys(c).length) keep.set(KEY, JSON.stringify(c)); else keep.remove(KEY); } catch { throw new SyncError('Der Speicher dieses Browsers ist voll – der Abgleich lässt sich nicht merken.'); } };
export const connOf = (pid: string): Conn | null => load()[pid] ?? null;
const setConn = (pid: string, c: Conn | null) => { const l = load(); if (c) l[pid] = c; else delete l[pid]; store(l); };

// ---------------------------------------------------------------- GitHub
export async function gh(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  let r: Response;
  try { r = await fetch(API + path, { ...init, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers as Record<string, string> | undefined) } }); } catch { throw new SyncError('Keine Verbindung zu GitHub. Es wird später von selbst abgeglichen.'); }
  if (r.status === 401) throw new SyncError('GitHub kennt diesen Schlüssel nicht (falsch kopiert, abgelaufen oder gelöscht).');
  if (r.status === 403 || r.status === 429) throw new SyncError('GitHub lässt das gerade nicht zu (Recht „gist“ fehlt oder zu viele Anfragen). Später noch einmal versuchen.');
  if (!r.ok && r.status !== 404 && r.status !== 304) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
  return r;
}
export interface GistJson { id: string; updated_at?: string; files: Record<string, { content?: string; truncated?: boolean; raw_url?: string } | null>; history?: { version: string }[] }
/** Große Dateien kürzt GitHub; dann steht der ganze Inhalt unter `raw_url` */
export async function textOf(f: GistJson['files'][string] | undefined): Promise<string> {
  if (f?.truncated && f.raw_url) { try { return await (await fetch(f.raw_url, { cache: 'no-store' })).text(); } catch { throw new SyncError('Keine Verbindung zu GitHub. Es wird später von selbst abgeglichen.'); } }
  return f?.content ?? '';
}
async function boxOf(g: GistJson): Promise<Box> {
  const box = readBox(await textOf(g.files?.[FILE]));
  if (!box) throw new SyncError('Der Stand auf GitHub ist nicht lesbar. Hier ist nichts geändert.');
  if (box.v > 1) throw new SyncError('Ein anderes Gerät nutzt schon eine neuere Fassung von ES-zen. Bitte hier neu laden.');
  return box;
}
const getGist = async (token: string, id: string, version = ''): Promise<GistJson | null> => { const r = await gh(token, `/gists/${id}${version ? `/${version}` : ''}`); return r.status === 404 ? null : ((await r.json()) as GistJson); };

/** Das Gist des Abgleichs in diesem Konto; liegen kurz zwei nebeneinander (Umzug nach dem Löschen), gilt das neuere */
async function findGist(token: string, not: string[] = []): Promise<string> {
  const hits: GistJson[] = [];
  for (let page = 1; page <= 10; page++) {
    const list = (await (await gh(token, `/gists?per_page=100&page=${page}`)).json()) as (GistJson & { description: string | null })[];
    hits.push(...list.filter((g) => g.description === DESC && g.files && FILE in g.files && !not.includes(g.id)));
    if (list.length < 100) break;
  }
  return hits.sort((a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? ''))[0]?.id ?? '';
}

export interface Found { token: string; login: string; gist: string; box: Box | null }
/** Schlüssel prüfen und nachsehen, ob ein anderes Gerät schon etwas abgelegt hat */
export async function look(input: string): Promise<Found> {
  const token = cleanToken(input);
  if (!token) throw new SyncError('Bitte zuerst den Schlüssel einfügen.');
  const u = await gh(token, '/user');
  const scopes = u.headers.get('x-oauth-scopes');
  if (scopes !== null && !scopes.split(',').map((s) => s.trim()).includes('gist')) throw new SyncError('Dem Schlüssel fehlt das Recht „gist“. Leg über den Link einen neuen an – dort ist es schon angehakt.');
  const login = String(((await u.json()) as { login?: string }).login ?? '');
  const id = await findGist(token);
  if (id) { const g = await getGist(token, id); return { token, login, gist: id, box: g ? await boxOf(g) : null }; }
  return { token, login, gist: '', box: null };
}

// ---------------------------------------------------------------- Inhalt
interface Payload { device: string; profile: Profile; foods: Food[] }
const payload = (s: State, p: Profile): string => { const { view: _v, ...profile } = p; return JSON.stringify({ device: device(), profile, foods: fileOf(s, p).foods }); };
const device = () => deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1);
async function open(secret: Secret, box: Box): Promise<Side & { device: string }> {
  const text = secret.salt === box.salt ? await unseal(secret, box) : null;
  if (text === null) throw new SyncError(secret.salt === box.salt ? 'Das Kennwort passt nicht.' : 'Auf einem anderen Gerät wurde ein neues Kennwort festgelegt. Bitte hier eingeben.', 'password');
  const x = JSON.parse(text) as Partial<Payload>; const profile = cleanProfile(x.profile);
  if (!profile) throw new SyncError('Der Stand auf GitHub ist nicht lesbar. Hier ist nichts geändert.');
  return { profile, foods: cleanFoods(x.foods), at: Date.parse(box.saved) || 0, device: String(x.device ?? '') };
}
/** Neuester Stand im Gist – samt Fassungen, die ein gleichzeitiges Senden übersprungen hat */
async function fetchSide(c: Pick<Conn, 'token' | 'gist' | 'secret'>): Promise<(Side & { device: string; version: string; versions: string[]; saved: string; healed: boolean; from: string }) | null> {
  const g = c.gist ? await getGist(c.token, c.gist) : null;
  if (!g) return null;
  const box = await boxOf(g); const top = await open(c.secret, box);
  const versions = (g.history ?? []).map((h) => h.version); const version = versions[0] ?? '';
  const at = box.from ? versions.indexOf(box.from) : -1;
  let side: Side = top; let healed = false;
  if (at > 1) {
    const read = async (v: string) => { const old = await getGist(c.token, c.gist, v); return old ? open(c.secret, await boxOf(old)).catch(() => null) : null; };
    const base = await read(box.from);
    for (const v of versions.slice(1, at).reverse()) { const x = base && (await read(v)); if (x) { const m = mergeSides({ ...side, at: top.at }, x, marksOf(toCells(base!.profile, base!.foods))); side = { profile: m.profile, foods: m.foods, at: top.at }; healed = true; } }
  }
  return { ...side, at: top.at, device: top.device, version, versions, saved: box.saved, healed, from: box.from };
}

// ---------------------------------------------------------------- Zustand für die Anzeige
export interface SyncState { status: 'off' | 'idle' | 'busy' | 'error'; at?: number; error?: string; kind?: 'text' | 'password'; undo?: boolean; from?: string }
let shown: Record<string, SyncState> = {};
const subs = new Set<() => void>();
const OFF: SyncState = { status: 'off' };
export const syncState = (pid: string): SyncState => shown[pid] ?? OFF;
export const subSync = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
const show = (pid: string, s: SyncState) => { shown = { ...shown, [pid]: s }; subs.forEach((f) => f()); };

// ---------------------------------------------------------------- Abgleichen
const foodsIn = (s: State, foods: Food[]): Food[] => { const m = new Map(foods.map((f) => [f.id, f])); return [...s.foods.map((f) => m.get(f.id) ?? f), ...foods.filter((f) => !s.foods.some((x) => x.id === f.id))]; };
const sideOf = (s: State, p: Profile): Side => ({ profile: p, foods: fileOf(s, p).foods, at: s.changed });
const profileOf = (pid: string) => current().profiles.find((p) => p.id === pid);

/** `null` = das Gist gibt es nicht mehr; nur ohne `c.gist` entsteht ein neues */
async function push(c: Conn, text: string, from: string): Promise<{ gist: string; version: string; before: string; saved: string } | null> {
  const saved = new Date().toISOString();
  const body = { description: DESC, files: { [FILE]: { content: JSON.stringify(await seal(c.secret, text, { saved, from })) } } };
  const r = c.gist ? await gh(c.token, `/gists/${c.gist}`, { method: 'PATCH', body: JSON.stringify(body) }) : await gh(c.token, '/gists', { method: 'POST', body: JSON.stringify({ ...body, public: false }) });
  if (r.status === 404 && c.gist) return null;
  if (!r.ok) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
  const g = (await r.json()) as GistJson;
  return { gist: g.id, version: g.history?.[0]?.version ?? '', before: g.history?.[1]?.version ?? '', saved };
}

async function run(pid: string): Promise<void> {
  for (let turn = 0; turn < 4; turn++) {
    let c = connOf(pid);
    if (!c || !profileOf(pid)) return;
    let there = await fetchSide(c);
    if (!there && c.gist) {
      // Ein anderes Gerät hat die Gewohnheiten gelöscht und ist mit dem Abgleich in ein neues Gist umgezogen
      const moved = await findGist(c.token, [c.gist]);
      if (moved) {
        there = await fetchSide({ ...c, gist: moved }); if (!there) continue;
        // Baut der Umzug nicht auf unserer letzten Fassung auf, nur ergänzen – sonst gälte zuletzt Gesendetes von hier als gelöscht
        c = { ...c, gist: moved, lost: undefined, seen: '', seenAt: '', marks: there.from === c.seen ? c.marks : {} }; setConn(pid, c);
      }
      // Nirgends: erst nach zwei Minuten neu anlegen – die Liste bei GitHub hinkt manchmal nach, zwei Gists wären zwei getrennte Stände
      else if (!c.lost || Date.now() - c.lost < 120_000) { setConn(pid, { ...c, lost: c.lost ?? Date.now() }); throw new SyncError('Der Abgleich ist bei GitHub gerade nicht zu finden. Es wird in zwei Minuten noch einmal versucht.'); }
      else c = { ...c, gist: '', lost: undefined };
    }
    // GitHub liefert kurz nach dem Senden manchmal noch die alte Fassung: dann nichts daraus schließen
    if (there && c.seen && there.version !== c.seen && !there.versions.includes(c.seen) && there.saved < c.seenAt) return;
    const s = current(); const p = profileOf(pid);
    if (!p) return;
    let cells = toCells(p, sideOf(s, p).foods);
    if (there && (there.version !== c.seen || there.healed)) {
      const m = mergeSides(sideOf(s, p), there, c.marks);
      if (!sameMarks(marksOf(cells), marksOf(m.cells))) {
        try { keep.set(BACKUP, JSON.stringify({ pid, at: Date.now(), profile: keepMedsBack(keepWiped(p, m.profile.habitSet?.wiped), m.profile.meds?.wiped) })); } catch { /* kein Platz: kein Rückgängig */ }
        // synchron zwischen Lesen und Schreiben – was man gerade tippt, ist enthalten
        update((x) => ({ ...editProfile(x, pid, (y) => ({ ...m.profile, view: y.view })), foods: foodsIn(x, m.foods) }));
        show(pid, { ...syncState(pid), undo: true, from: there.device });
      }
      cells = m.cells;
    }
    const marks = marksOf(cells);
    if (there && !there.healed && sameMarks(marks, marksOf(toCells(there.profile, there.foods)))) { setConn(pid, { ...c, seen: there.version, seenAt: there.saved, marks, at: Date.now(), lost: undefined }); return; }
    const now = profileOf(pid);
    if (!now) return;
    const sent = marksOf(toCells(now, fileOf(current(), now).foods));
    const r = await push(c, payload(current(), now), there?.version ?? '');
    const still = connOf(pid);
    if (!still) return; // inzwischen getrennt
    if (!r) continue; // dazwischen umgezogen
    setConn(pid, { ...still, lost: undefined, gist: r.gist, seen: r.version, seenAt: r.saved, marks: sent, at: Date.now() });
    if (!there || r.before === there.version) return;
    // dazwischen hat ein anderes Gerät gesendet: gleich noch einmal, fetchSide nimmt dessen Fassung dazu
  }
}
/** Nach dem Löschen der Gewohnheiten: neues Gist mit dem bereinigten Stand, dann das alte weg – samt aller früheren Fassungen */
async function renew(pid: string): Promise<void> {
  const c = connOf(pid); const p = profileOf(pid);
  if (c?.renew && p) {
    const marks = marksOf(toCells(p, fileOf(current(), p).foods));
    const r = (await push({ ...c, gist: '' }, payload(current(), p), c.seen))!;
    setConn(pid, { ...c, gist: r.gist, seen: r.version, seenAt: r.saved, marks, at: Date.now(), renew: undefined, old: [...(c.old ?? []), ...(c.gist ? [c.gist] : [])] });
  }
  for (const id of connOf(pid)?.old ?? []) { await gh(c!.token, `/gists/${id}`, { method: 'DELETE' }); const now = connOf(pid); if (now) setConn(pid, { ...now, old: now.old!.length > 1 ? now.old!.filter((x) => x !== id) : undefined }); }
}
/** Einwilligung zurücknehmen und alles löschen: sofort hier, beim Abgleich überall. `later` = GitHub war gerade nicht erreichbar, es wird nachgeholt */
export async function wipeHabits(pid: string): Promise<'here' | 'all' | 'later'> {
  const c = connOf(pid);
  if (c) setConn(pid, { ...c, renew: true });
  dropSnap(pid); // A441
  update((s) => editProfile(s, pid, (p) => wipe(p, !!c)));
  try { const b = JSON.parse(keep.get(BACKUP) ?? 'null') as { pid?: string } | null; if (b?.pid === pid) keep.remove(BACKUP); } catch { /* nichts da */ }
  if (!c) return 'here';
  await syncNow(pid); await idle(pid);
  const now = connOf(pid); return now && !now.renew && !now.old ? 'all' : 'later';
}
/** A375 (M1): Medikamente zurücknehmen – wie bei den Gewohnheiten: neues Gist, das alte samt Verlauf weg */
export async function wipeMedsAll(pid: string): Promise<'here' | 'all' | 'later'> {
  const c = connOf(pid);
  if (c) setConn(pid, { ...c, renew: true });
  dropSnap(pid); // A441
  update((s) => editProfile(s, pid, (p) => wipeMeds(p, !!c)));
  try { const b = JSON.parse(keep.get(BACKUP) ?? 'null') as { pid?: string } | null; if (b?.pid === pid) keep.remove(BACKUP); } catch { /* nichts da */ }
  if (!c) return 'here';
  await syncNow(pid); await idle(pid);
  const now = connOf(pid); return now && !now.renew && !now.old ? 'all' : 'later';
}
/** A421 (Doc A420b F6): Fragebögen zurücknehmen – wie bei Medikamenten: neues Gist, das alte samt Verlauf weg */
export async function wipeMindAll(pid: string): Promise<'here' | 'all' | 'later'> {
  const c = connOf(pid);
  if (c) setConn(pid, { ...c, renew: true });
  update((s) => editProfile(s, pid, (p) => wipeMind(p)));
  try { const b = JSON.parse(keep.get(BACKUP) ?? 'null') as { pid?: string } | null; if (b?.pid === pid) keep.remove(BACKUP); } catch { /* nichts da */ }
  if (!c) return 'here';
  await syncNow(pid); await idle(pid);
  const now = connOf(pid); return now && !now.renew && !now.old ? 'all' : 'later';
}
export const idle = async (pid: string) => { while (busy.has(pid)) await new Promise((ok) => setTimeout(ok, 150)); };

const busy = new Set<string>(); const again = new Set<string>();
export async function syncNow(pid: string): Promise<void> {
  if (SYNC_OFF || !connOf(pid)) return;
  if (busy.has(pid)) { again.add(pid); return; }
  busy.add(pid); show(pid, { ...syncState(pid), status: 'busy', error: undefined, kind: undefined });
  try {
    const job = async () => { await run(pid); await renew(pid); };
    if (navigator.locks?.request) await navigator.locks.request('es-zen-gist', job); else await job();
    show(pid, connOf(pid) ? { ...syncState(pid), status: 'idle', at: connOf(pid)!.at } : OFF);
  } catch (e) {
    show(pid, { ...syncState(pid), status: 'error', error: e instanceof SyncError ? e.message : 'Der Abgleich hat nicht geklappt. Hier ist alles noch da.', kind: e instanceof SyncError ? e.kind : 'text' });
  } finally { busy.delete(pid); if (again.delete(pid)) void syncNow(pid); }
}

// ---------------------------------------------------------------- Einrichten
export interface Joined { secret: Secret; side: Side & { device: string } }
/** Kennwort prüfen, wenn im Gist schon etwas liegt */
export async function unlock(f: Found, password: string): Promise<Joined> { const secret = await makeSecret(password, f.box!.salt, f.box!.rounds); return { secret, side: await open(secret, f.box!) }; }
const fresh = (f: Found, secret: Secret): Conn => ({ token: f.token, login: f.login, gist: f.gist, secret, seen: '', seenAt: '', marks: {}, at: 0 });
/** Erstes Gerät: Kennwort festlegen und senden */
export async function begin(pid: string, f: Found, password: string): Promise<void> { setConn(pid, fresh(f, await makeSecret(password))); await syncNow(pid); }
/** Weiteres Gerät. Ohne `pid` kommt das Profil neu dazu; sonst werden beide zu einem zusammengelegt. */
export async function join(f: Found, j: Joined, pid?: string): Promise<string> {
  const id = j.side.profile.id;
  if (pid && pid !== id) {
    if (profileOf(id)) throw new SyncError('Dieses Profil gibt es auf diesem Gerät schon. Wechsle im Menü dorthin und verbinde es dort.');
    // Das Profil von hier in das gemeinsame legen: Workbooks, Kacheln und Sätze nicht doppelt
    update((s) => {
      const mine = s.profiles.find((p) => p.id === pid);
      if (!mine) return s;
      const rest = s.profiles.filter((p) => p.id !== pid && p.id !== id);
      const both = loadFile({ ...s, profiles: [...rest, { ...j.side.profile, view: mine.view }], foods: foodsIn(s, j.side.foods), active: id }, { app: 'es-zen', v: 1, saved: '', profile: { ...mine, id }, foods: [], into: true }, 'add');
      return { ...editProfile(both, id, (p) => takeHabits(p, j.side.profile, mine, true)), active: id };
    });
    retag(pid, id);
  } else if (!profileOf(id)) update((s) => ({ ...s, profiles: [...s.profiles, j.side.profile], foods: foodsIn(s, j.side.foods), active: id, changed: Date.now() }));
  setConn(id, fresh(f, j.secret));
  await syncNow(id);
  return id;
}
/** Anderswo geändertes Kennwort hier eingeben */
export async function relock(pid: string, password: string): Promise<void> {
  const c = connOf(pid); const g = c && (await getGist(c.token, c.gist));
  if (!c || !g) throw new SyncError('Das Gist gibt es nicht mehr.');
  const box = await boxOf(g); const secret = await makeSecret(password, box.salt, box.rounds);
  await open(secret, box);
  setConn(pid, { ...c, secret }); await syncNow(pid);
}
/** Neues Kennwort: erst abgleichen, dann alles neu verschlüsselt senden */
export async function newPassword(pid: string, password: string): Promise<void> {
  await syncNow(pid);
  const c = connOf(pid); const p = profileOf(pid);
  if (!c || !p || syncState(pid).status === 'error') throw new SyncError(syncState(pid).error ?? 'Das geht gerade nicht.');
  const next = { ...c, secret: await makeSecret(password) };
  const r = await push(next, payload(current(), p), c.seen);
  if (!r) throw new SyncError('Der Abgleich ist gerade umgezogen. Bitte noch einmal versuchen.');
  setConn(pid, { ...next, gist: r.gist, seen: r.version, seenAt: r.saved, marks: marksOf(toCells(p, fileOf(current(), p).foods)), at: Date.now() });
  show(pid, { ...syncState(pid), status: 'idle', at: Date.now() });
}
export function disconnect(pid: string): void { setConn(pid, null); show(pid, OFF); }
/** Stand von vor dem letzten Zusammenführen zurück; er wird danach als Änderung gesendet */
export function undoSync(pid: string): boolean {
  try {
    const b = JSON.parse(keep.get(BACKUP) ?? 'null') as { pid: string; profile: unknown } | null; const x = b?.pid === pid ? cleanProfile(b.profile) : null; const p = x && keepMedsBack(keepWiped(x, profileOf(pid)?.habitSet?.wiped), profileOf(pid)?.meds?.wiped);
    if (!p) return false;
    update((s) => editProfile(s, pid, (y) => ({ ...p, post: y.post }))); keep.remove(BACKUP); show(pid, { ...syncState(pid), undo: false }); return true;
  } catch { return false; }
}

// ---------------------------------------------------------------- Von selbst: beim Öffnen, Zurückkehren, jede Minute und 5 s nach einer Änderung
let timer = 0; let last = 0;
const all = () => { last = Date.now(); for (const pid of Object.keys(load())) void syncNow(pid); };
const dirty = (): string[] => { const s = current(); return Object.entries(load()).filter(([pid, c]) => { const p = s.profiles.find((x) => x.id === pid); return p && !sameMarks(marksOf(toCells(p, fileOf(s, p).foods)), c.marks); }).map(([pid]) => pid); };
/** A376: Gibt es hier Änderungen, die noch nicht im Gist sind? */
export const unsent = (pid: string): boolean => dirty().includes(pid);
export function startSync(): void {
  if (SYNC_OFF) return;
  for (const [pid, c] of Object.entries(load())) show(pid, { status: 'idle', at: c.at || undefined });
  const back = () => { if (document.visibilityState === 'visible' && Date.now() - last > 10_000) all(); else if (document.visibilityState === 'hidden') dirty().forEach((p) => void syncNow(p)); };
  window.setTimeout(all, 800);
  window.setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - last > 55_000) all(); }, 60_000);
  document.addEventListener('visibilitychange', back); window.addEventListener('focus', back); window.addEventListener('online', all);
  // Als Gast (A376, G3) schon nach 3 s: dort geht Ungesendetes mit dem Tab verloren
  onChange(() => { window.clearTimeout(timer); timer = window.setTimeout(() => dirty().forEach((p) => void syncNow(p)), isGuest() ? 3000 : 5000); });
}
