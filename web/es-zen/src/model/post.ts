/**
 * A368 (F-282, Enrico 17.12.: „Feedback vom iPhone kommt von selbst an“): Meldungen reisen verschlüsselt über ein eigenes geheimes
 * Gist „ES-zen Feedback“ an den Rechner mit dem verbundenen Ordner. Dort entsteht je Meldung eine Textdatei samt Bildern.
 *
 * Der Rechner legt das Gist an und nennt es im Profil (`post`), das der Abgleich verteilt. Erst dann schicken andere Geräte etwas los –
 * ohne verbundenen Ordner verlässt keine Meldung das Gerät.
 * Je Meldung eine Datei im Gist, so kommen sich zwei Geräte nie in die Quere:
 *   Meldung (`f`) → der Rechner schreibt sie in den Ordner und ersetzt sie durch die Quittung (`got`) → das Gerät räumt die Quittung weg.
 * Ist die Quittung älter als die Meldung (inzwischen geändert), geht sie noch einmal los. Schlägt etwas fehl, wiederholt es sich gefahrlos.
 */
import { type Secret, readBox, seal, unseal } from './cipher';
import { type Post, type Profile, editProfile } from './data';
import { type Feedback, KINDS, cleanList, oneText, stampOf } from './feedback';
import { type Withdrawn, dropWithdrawn, feedbackNow, setFeedback, subFeedback, withdrawnNow } from './feedbackStore';
import { current, onChange, update } from './store';
import { type GistJson, SYNC_OFF, SyncError, connOf, gh, textOf } from './sync';
import { deviceLabel } from '../../../src/workspace/transfer';

export const POST_DESC = 'ES-zen Feedback';
export const INFO = 'liesmich.txt';
const INFO_TEXT = 'Hier liegen Meldungen zu ES-zen auf dem Weg zu deinem Rechner, verschlüsselt. Was angekommen ist, räumt ES-zen weg.';
const LEFT_MS = 30 * 86_400_000;

// ---------------------------------------------------------------- Reine Logik
type Item = { f: Feedback } | { got: string; at: number } | { gone: true; at: number };
/** Zu welchem Profil gehört die Meldung? Ohne Angabe nur dann eindeutig, wenn es ein einziges gibt. Nie in das Konto einer anderen Person, auch nicht nach dem Löschen ihres Profils. */
export const ownerOf = (pid: string | undefined, profiles: { id: string }[]): string | null => (pid ? (profiles.some((p) => p.id === pid) ? pid : null) : profiles.length === 1 ? profiles[0]!.id : null);
/** Noch nicht im Ordner? Von Hand Gesendetes aus der Zeit vor A368 (ohne Profil) kommt nicht noch einmal. */
export const waits = (f: Feedback): boolean => f.arrived !== stampOf(f) && !(f.sent && !f.pid);

const slug = (t: string): string => t.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');
const p2 = (n: number) => String(n).padStart(2, '0');
export function baseName(f: Feedback): string {
  const d = new Date(f.at);
  return [`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, `${p2(d.getHours())}-${p2(d.getMinutes())}`, KINDS.find((k) => k.id === f.kind)!.name, slug(f.title), f.id].filter(Boolean).join('_');
}
/** Der Unterordner „Feedback“ – gelöscht wird darin nie */
export interface Shelf { names(): Promise<string[]>; read(name: string): Promise<string>; write(name: string, data: string | Blob): Promise<void> }
const fileOfId = async (s: Shelf, id: string) => (await s.names()).find((n) => n.endsWith(`_${id}.md`));
const picture = (url: string): { ext: string; blob: Blob } => { const b = atob(url.split(',')[1]!); const type = /^data:(image\/\w+)/.exec(url)![1]!; return { ext: type === 'image/jpeg' ? 'jpg' : type.slice(6), blob: new Blob([Uint8Array.from(b, (c) => c.charCodeAt(0))], { type }) }; };
/** Geändertes landet in derselben Datei, auch wenn der Titel jetzt anders heißt */
export async function putAway(s: Shelf, f: Feedback): Promise<void> {
  const name = (await fileOfId(s, f.id)) ?? `${baseName(f)}.md`; const base = name.slice(0, -3);
  const pics = f.pics.map((p, i) => { const x = picture(p); return { name: `${base}_Bild-${i + 1}.${x.ext}`, blob: x.blob }; });
  for (const p of pics) await s.write(p.name, p.blob);
  await s.write(name, oneText(f, pics.map((p) => p.name))); // zuletzt: steht der Text da, sind die Bilder schon da
}
const BACK = '> **Zurückgezogen:** Diese Meldung wurde in ES-zen gelöscht.\n\n';
export async function takeBack(s: Shelf, id: string): Promise<void> { const n = await fileOfId(s, id); if (!n) return; const t = await s.read(n); if (!t.startsWith(BACK)) await s.write(n, BACK + t); }

// ---------------------------------------------------------------- Gist
const safeId = (id: string) => /^[\w-]{4,60}$/.test(id);
const nameIn = (id: string) => `${id}.json`;
const device = () => deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1);
async function pack(s: Secret, x: Item): Promise<{ content: string }> { return { content: JSON.stringify(await seal(s, JSON.stringify(x), { saved: new Date().toISOString(), from: '' })) }; }
/** `null` = mit diesem Kennwort nicht lesbar */
async function unpack(s: Secret, file: NonNullable<GistJson['files'][string]>): Promise<Item | null> {
  const box = readBox(await textOf(file)); const text = box && box.salt === s.salt ? await unseal(s, box) : null;
  if (text === null) return null;
  try {
    const x = JSON.parse(text) as Record<string, unknown>;
    if (x.f) { const f = cleanList([x.f])[0]; return f ? { f } : null; }
    return typeof x.got === 'string' ? { got: x.got, at: Number(x.at) || 0 } : x.gone === true ? { gone: true, at: Number(x.at) || 0 } : null;
  } catch { return null; }
}
/** Unverändertes überträgt GitHub nicht noch einmal – sonst kämen Bilder jede Minute neu */
const seen = new Map<string, { tag: string; g: GistJson }>();
async function getPost(token: string, id: string): Promise<GistJson | null> {
  const old = seen.get(id);
  const r = await gh(token, `/gists/${id}`, old ? { headers: { 'If-None-Match': old.tag } } : {});
  if (r.status === 304 && old) return old.g;
  if (r.status === 404) return null;
  const g = (await r.json()) as GistJson; const tag = r.headers.get('etag');
  if (tag) seen.set(id, { tag, g }); else seen.delete(id);
  return g;
}
async function patch(token: string, id: string, files: Record<string, { content: string } | null>): Promise<void> {
  if (!Object.keys(files).length) return;
  const r = await gh(token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) });
  seen.delete(id);
  if (!r.ok) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
}
const lock = async <T>(f: () => Promise<T>): Promise<T> => (navigator.locks?.request ? ((await navigator.locks.request('es-zen-post', f)) as T) : f());

const profileOf = (pid: string): Profile | undefined => current().profiles.find((p) => p.id === pid);
const mine = (pid: string): Feedback[] => feedbackNow().filter((f) => safeId(f.id) && ownerOf(f.pid, current().profiles) === pid);
const back = (pid: string): Withdrawn[] => withdrawnNow().filter((w) => ownerOf(w.pid, current().profiles) === pid);
/** Nur wenn die Meldung inzwischen nicht wieder geändert wurde */
const arrived = (id: string, stamp: string) => setFeedback((l) => l.map((x) => (x.id === id && stampOf(x) === stamp ? { ...x, arrived: stamp } : x)));

// ---------------------------------------------------------------- Losschicken (iPhone, iPad, jeder Browser ohne Ordner)
/** Der Ordner ist in diesem Browser verbunden: Meldungen gehen ohne Umweg hinein */
let here: string | null = null;
export const postHere = (pid: string | null) => { here = pid; };

export async function sendPost(pid: string): Promise<void> {
  const c = connOf(pid); const post = profileOf(pid)?.post;
  if (SYNC_OFF || here === pid || !c || !post?.on) return;
  if (!mine(pid).some(waits) && !back(pid).length) return;
  await lock(async () => {
    const g = await getPost(c.token, post.gist);
    if (!g) return; // der Rechner legt beim nächsten Mal ein neues an
    const at = async (id: string) => { const f = g.files[nameIn(id)]; return f ? unpack(c.secret, f) : undefined; };
    for (const f of mine(pid).filter(waits)) {
      const there = await at(f.id); const stamp = stampOf(f);
      if (there && 'got' in there && there.got === stamp) { arrived(f.id, stamp); await patch(c.token, post.gist, { [nameIn(f.id)]: null }); }
      else if (!there || !('f' in there) || stampOf(there.f) !== stamp) { const { pid: _p, arrived: _a, sent: _s, ...rest } = f; await patch(c.token, post.gist, { [nameIn(f.id)]: await pack(c.secret, { f: rest }) }); }
    }
    for (const w of back(pid)) {
      const there = await at(w.id);
      // Schon im Ordner: dort als zurückgezogen kennzeichnen. Noch unterwegs: einfach wegnehmen.
      if (w.arrived || (there && 'got' in there)) await patch(c.token, post.gist, { [nameIn(w.id)]: await pack(c.secret, { gone: true, at: Date.now() }) });
      else if (there !== undefined) await patch(c.token, post.gist, { [nameIn(w.id)]: null });
      dropWithdrawn(w.id);
    }
  });
}

// ---------------------------------------------------------------- Annehmen (Rechner mit dem Ordner)
const setPost = (pid: string, p: Post) => update((s) => editProfile(s, pid, (x) => ({ ...x, post: p })));
async function newPost(token: string): Promise<string> {
  const r = await gh(token, '/gists', { method: 'POST', body: JSON.stringify({ description: POST_DESC, public: false, files: { [INFO]: { content: INFO_TEXT } } }) });
  if (!r.ok) throw new SyncError(`GitHub antwortet mit Fehler ${r.status}.`);
  return ((await r.json()) as GistJson).id;
}
/** Meldungen von hier und von den anderen Geräten in den Ordner legen. Rückgabe: wie viele neu oder geändert sind */
export async function takePost(pid: string, shelf: Shelf): Promise<number> {
  let n = 0;
  if (SYNC_OFF) return n;
  for (const f of mine(pid).filter(waits)) { await putAway(shelf, f); arrived(f.id, stampOf(f)); n++; }
  for (const w of back(pid)) { await takeBack(shelf, w.id); dropWithdrawn(w.id); }
  const c = connOf(pid);
  if (!c) return n;
  return lock(async () => {
    let post = profileOf(pid)?.post; let g = post ? await getPost(c.token, post.gist) : null;
    if (!profileOf(pid) || here !== pid) return n; // inzwischen getrennt
    if (!g) { post = { gist: await newPost(c.token), on: true, by: device(), changed: Date.now() }; setPost(pid, post); return n; }
    if (!post!.on) { post = { ...post!, on: true, by: device(), changed: Date.now() }; setPost(pid, post); }
    const out: Record<string, { content: string } | null> = {};
    for (const [name, file] of Object.entries(g.files)) {
      const id = name.replace(/\.json$/, '');
      if (!file || name === id || !safeId(id)) continue;
      const x = await unpack(c.secret, file);
      if (!x) continue; // anderes Kennwort: das Gerät schickt es nach der Eingabe neu
      if ('f' in x) { if (x.f.id !== id) continue; await putAway(shelf, x.f); out[name] = await pack(c.secret, { got: stampOf(x.f), at: Date.now() }); n++; }
      else if ('gone' in x) { await takeBack(shelf, id); out[name] = null; }
      else if (Date.now() - x.at > LEFT_MS) out[name] = null; // nicht abgeholte Quittung
    }
    await patch(c.token, post!.gist, out);
    return n;
  });
}
/** Ordner getrennt oder abgewählt: andere Geräte schicken nichts mehr los */
export function stopPost(pid: string): void { const p = profileOf(pid)?.post; if (p?.on) setPost(pid, { ...p, on: false, changed: Date.now() }); }

// ---------------------------------------------------------------- Von selbst
let problem = ''; const subs = new Set<() => void>();
export const postProblem = (): string => problem;
export const subPost = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
const say = (t: string) => { if (t !== problem) { problem = t; subs.forEach((f) => f()); } };
let running = false;
export async function sendAll(): Promise<void> {
  if (running) return;
  running = true;
  try { for (const p of current().profiles) await sendPost(p.id); say(''); } catch (e) { say(e instanceof SyncError ? e.message : 'Das Senden hat gerade nicht geklappt. Es wird wiederholt.'); } finally { running = false; }
}
let timer = 0;
export function startPost(): void {
  if (SYNC_OFF) return;
  const soon = (ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(() => void sendAll(), ms); };
  soon(2500);
  subFeedback(() => soon(3000)); // länger als „Rückgängig“ zu sehen ist
  onChange(() => soon(3000)); // der Ordner wurde gerade verbunden
  document.addEventListener('visibilitychange', () => void sendAll()); // auch beim Weglegen des iPhones
  window.addEventListener('online', () => soon(500));
  window.setInterval(() => { if (!document.hidden) void sendAll(); }, 60_000);
}
