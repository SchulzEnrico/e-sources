/**
 * A383 (Doc A382 D1, CD2–CD8): Briefkasten im Netz. Die Logik dazu ist rein in friends.ts (`planOf`).
 * - Eigener Briefkasten: geheimes Gist „ES-zen Briefkasten“ im Konto dieses Profils (Abgleich-Schlüssel, wie post.ts) – nie das Abgleich-Gist.
 * - Senden braucht den Abgleich (CD4). Empfangen braucht nur ES-zen und Internet: Das Gist des Freundes wird ohne Anmeldung gelesen.
 * - Nachsehen beim Öffnen und bei „Synchronisieren“, sonst höchstens alle 15 Minuten (CD5); als Gast und am Entwicklungs-Server nie.
 * - Angekommenes wird nie von selbst übernommen: Es steht in `waiting()` und öffnet erst auf Antippen die Vorschau (CD6).
 */
import * as D from './data';
import { BOX_DESC, BOX_INFO, BOX_INFO_TEXT, type Friend, type FriendArea, LOOK_MS, type Letter, markEnded, markGot, msgName, newMid, openLetter, planOf, sealLetter } from './friends';
import { isGuest } from './keep';
import type { Share } from './share';
import { current, update } from './store';
import { type GistJson, SYNC_OFF, SyncError, connOf, gh, textOf } from './sync';

const API = 'https://api.github.com';
const area = (pid: string): FriendArea | undefined => current().profiles.find((p) => p.id === pid)?.friends;
const setArea = (pid: string, f: (a: FriendArea | undefined) => FriendArea | undefined) => update((s) => D.editProfile(s, pid, (p) => ({ ...p, friends: f(p.friends) })));
export const offline = (): boolean => SYNC_OFF || isGuest();
/** Senden geht nur mit eingerichtetem Abgleich */
export const canSend = (pid: string): boolean => !offline() && !!connOf(pid);

// ---------------------------------------------------------------- Lesen ohne Anmeldung (fremde Briefkästen)
const etags = new Map<string, { tag: string; g: GistJson }>();
/** `null` = Briefkasten gibt es nicht (mehr) */
export async function readOpen(id: string): Promise<GistJson | null> {
  const old = etags.get(id); let r: Response;
  try { r = await fetch(`${API}/gists/${id}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', ...(old ? { 'If-None-Match': old.tag } : {}) } }); } catch { throw new SyncError('Keine Verbindung zu GitHub. ES-zen sieht später noch einmal nach.'); }
  if (r.status === 304 && old) return old.g;
  if (r.status === 404) return null;
  if (r.status === 403 || r.status === 429) throw new SyncError('GitHub lässt gerade keine weiteren Abfragen zu. ES-zen sieht später noch einmal nach.');
  if (!r.ok) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
  const g = (await r.json()) as GistJson; const tag = r.headers.get('etag');
  if (tag) etags.set(id, { tag, g }); else etags.delete(id);
  return g;
}

// ---------------------------------------------------------------- Eigener Briefkasten
async function mineOf(token: string, id: string): Promise<GistJson | null> { const r = await gh(token, `/gists/${id}`); return r.status === 404 ? null : ((await r.json()) as GistJson); }
async function patch(token: string, id: string, files: Record<string, { content: string } | null>): Promise<void> {
  if (!Object.keys(files).length) return;
  const r = await gh(token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) });
  if (!r.ok) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
}
const lock = async <T>(pid: string, f: () => Promise<T>): Promise<T> => (navigator.locks?.request ? ((await navigator.locks.request(`es-zen-box-${pid}`, f)) as T) : f());
/** Den eigenen Briefkasten finden oder anlegen. Ohne Abgleich: undefined */
export async function ensureBox(pid: string): Promise<string | undefined> {
  const c = connOf(pid);
  if (offline() || !c) return undefined;
  const have = area(pid)?.box;
  if (have && (await mineOf(c.token, have))) return have;
  const r = await gh(c.token, '/gists', { method: 'POST', body: JSON.stringify({ description: BOX_DESC, public: false, files: { [BOX_INFO]: { content: BOX_INFO_TEXT } } }) });
  if (!r.ok) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
  const id = ((await r.json()) as GistJson).id;
  setArea(pid, (a) => ({ ...(a ?? { list: [] }), box: id, boxAt: Date.now() }));
  return id;
}
/** Abgleich zurückgenommen (CD: „löscht auch den Briefkasten“) */
export async function dropBox(pid: string, token: string): Promise<void> {
  const id = area(pid)?.box; if (!id) return;
  try { await gh(token, `/gists/${id}`, { method: 'DELETE' }); } catch { /* später nicht mehr erreichbar – bleibt leer liegen */ }
  setArea(pid, (a) => (a ? { ...a, box: undefined, boxAt: Date.now() } : a));
}

// ---------------------------------------------------------------- Senden
export async function sendTo(pid: string, friendId: string, share: Share): Promise<void> {
  const c = connOf(pid); const f = area(pid)?.list.find((x) => x.id === friendId && !x.gone && !x.ended && !x.wait);
  if (!c || offline()) throw new SyncError('Senden geht erst mit eingerichtetem Abgleich.');
  if (!f) throw new SyncError('Mit dieser Person bist du nicht (mehr) verbunden.');
  await lock(pid, async () => {
    const box = await ensureBox(pid);
    const at = Date.now();
    await patch(c.token, box!, { [msgName(f.tag, newMid(at))]: { content: await sealLetter(f.key, { share, at }) } });
  });
}

// ---------------------------------------------------------------- Nachsehen
export interface Waiting { pid: string; friend: string; name: string; mid: string; letter: Letter }
let wait: Waiting[] = []; let problem = ''; const subs = new Set<() => void>();
const ping = () => subs.forEach((f) => f());
export const waiting = (pid: string): Waiting[] => wait.filter((w) => w.pid === pid);
export const boxProblem = (): string => problem;
export const subBox = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
const lastLook = new Map<string, number>();

export async function lookNow(pid: string, force = false): Promise<void> {
  if (offline()) return;
  const a = area(pid); const friends = a?.list ?? [];
  if (!a?.list.length) return;
  const at = Date.now();
  if (!force && at - (lastLook.get(pid) ?? 0) < LOOK_MS) return;
  lastLook.set(pid, at);
  await lock(pid, async () => {
    const c = connOf(pid);
    const mineG = c && a.box ? await mineOf(c.token, a.box) : null;
    const theirs: Record<string, string[]> = {}; const gists: Record<string, GistJson> = {};
    for (const f of friends) {
      if (f.gone || !f.gist) continue;
      const g = await readOpen(f.gist);
      if (g) { gists[f.id] = g; theirs[f.id] = Object.keys(g.files); } else theirs[f.id] = [];
    }
    const plan = planOf(area(pid), mineG ? Object.keys(mineG.files) : null, theirs, at);
    const found: Waiting[] = [];
    for (const r of plan.read) {
      const f = area(pid)?.list.find((x) => x.id === r.friend) as Friend;
      const letter = await openLetter(f.key, await textOf(gists[r.friend]!.files[r.name] ?? undefined));
      if (letter) found.push({ pid, friend: f.id, name: f.name, mid: r.mid, letter });
    }
    if (plan.ended.length) setArea(pid, (x) => plan.ended.reduce((y, id) => markEnded(y, id, at), x));
    if (c && a.box && mineG) {
      const files: Record<string, { content: string } | null> = {};
      for (const n of plan.drop) files[n] = null;
      for (const w of plan.write) files[w.name] = { content: JSON.stringify({ app: 'es-zen', at }) };
      await patch(c.token, a.box, files);
    }
    wait = [...wait.filter((w) => w.pid !== pid), ...found];
  });
  ping();
}
/** Angesehen (übernommen oder nicht): nicht noch einmal anbieten; die Quittung geht beim nächsten Nachsehen los */
export function seen(w: { pid: string; friend: string; mid: string }): void {
  setArea(w.pid, (a) => markGot(a, w.friend, w.mid));
  wait = wait.filter((x) => !(x.pid === w.pid && x.mid === w.mid)); ping();
  lastLook.delete(w.pid);
}
export async function lookAll(force = false): Promise<void> {
  try { for (const p of current().profiles) await lookNow(p.id, force); if (problem) { problem = ''; ping(); } }
  catch (e) { problem = e instanceof SyncError ? e.message : 'Das Nachsehen im Briefkasten hat gerade nicht geklappt.'; ping(); }
}
let started = false;
export function startBox(): void {
  if (started || offline()) return;
  started = true;
  window.setTimeout(() => void lookAll(true), 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void lookAll(); });
  window.setInterval(() => { if (!document.hidden) void lookAll(); }, LOOK_MS);
}
