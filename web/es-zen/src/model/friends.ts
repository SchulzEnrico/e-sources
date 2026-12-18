/**
 * A383 (Doc A382 „Kachel-Code und Freunde“, D1, CD1–CD10, Enrico 18.12. 18:03 „Server haben wir nicht“): Freunde mit Briefkasten.
 * Reine Logik, ohne Netz – das Netz steht in mailbox.ts.
 *
 * Freund werden (CD3): A zeigt eine Einladung (`#freund=`, Art `i`) mit einem Schlüssel nur für diese Freundschaft und der Nummer
 * seines Briefkastens. B scannt sie, gibt A einen Namen und zeigt eine Antwort (Art `a`, ohne Schlüssel) mit seinem Briefkasten.
 * A scannt die Antwort und gibt B einen Namen. Beides geht auch über ein Bildschirmfoto.
 * Briefkasten (CD2): ein eigenes geheimes Gist „ES-zen Briefkasten“ im Konto des Absenders – nie das Abgleich-Gist. Darin je Kachel
 * eine Datei `<Marke>_m_<Nummer>.json`, verschlüsselt mit dem Schlüssel der Freundschaft (AES-GCM). Die Marke ist eine Prüfsumme des
 * Schlüssels: Wer den Briefkasten sieht, sieht keine Namen. Quittung (CD7) legt der Empfänger in seinen eigenen Briefkasten
 * (`<Marke>_r_<Nummer>.json`); ohne Quittung läuft eine Kachel nach 14 Tagen ab. „Freund entfernen“ (CD8) legt `<Marke>_bye.json`.
 * Was mitgeht, entscheidet allein `shareOf` (share.ts) – nie Einträge, Profil, Gewohnheiten, Medikamente.
 * Die Freundesliste ist ein eigenes Feld im Profil (`friends`), wandert verschlüsselt im Abgleich mit, nie in Datei oder Ordner.
 */
import { type Box, b64, makeSecret, readBox, seal, unb64, unseal } from './cipher';
import { type Share, cleanShare } from './share';

export const FRIEND_HASH = 'freund';
export const BOX_DESC = 'ES-zen Briefkasten';
export const BOX_INFO = 'liesmich.txt';
export const BOX_INFO_TEXT = 'Briefkasten von ES-zen: Kacheln auf dem Weg zu Freunden, verschlüsselt. Was abgeholt ist oder älter als 14 Tage, räumt ES-zen weg.';
export const KEEP_MS = 14 * 86_400_000;
/** CD5: höchstens alle 15 Minuten nachsehen */
export const LOOK_MS = 15 * 60_000;
const GOT_MAX = 100;

export interface Friend {
  id: string; name: string; /** Schlüssel der Freundschaft (base64, 32 Byte); leer nach dem Entfernen */ key: string;
  /** Marke der Dateien im Briefkasten */ tag: string;
  /** Briefkasten der anderen Seite – fehlt, solange sie keinen hat (kann dann noch nicht senden) */ gist?: string;
  /** Einladung gezeigt, Antwort fehlt noch */ wait?: true;
  made: number; changed: number;
  /** entfernt (bleibt stehen, damit es im Abgleich auf allen Geräten ankommt) */ gone?: number;
  /** die andere Seite hat die Freundschaft beendet */ ended?: number;
  /** angesehene Kacheln (Nummern) – daraus entstehen die Quittungen */ got?: string[];
}
export interface FriendArea { list: Friend[]; /** eigener Briefkasten */ box?: string; boxAt?: number; /** A384: Briefkasten neu angelegt, obwohl es schon Freunde gab – bis „Verstanden“ */ boxNew?: number; /** CD9: Hinweis „Verstanden“ */ told?: number }

// ---------------------------------------------------------------- Schlüssel und Marke
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));
export const newKey = (): string => b64(rnd(32));
export async function tagOf(key: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`es-zen-freund:${key}`)));
  return [...h.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/** Nummer einer Kachel im Briefkasten: Zeit in Basis 36 vorn – so läuft sie ab, ohne dass man sie entschlüsseln muss */
export const newMid = (at = Date.now()): string => at.toString(36) + b64url(rnd(6));
export const timeOfMid = (mid: string): number => parseInt(mid.slice(0, 8), 36) || 0;

// ---------------------------------------------------------------- QR-Text „Freund werden“
export type Invite = { t: 'i'; i: string; k: string; g?: string } | { t: 'a'; i: string; g?: string };
const b64url = (b: Uint8Array): string => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (t: string): Uint8Array => unb64(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4));
const GIST = /^[0-9a-f]{20,40}$/;
const ID = /^[\w-]{6,40}$/;
export function cleanInvite(x: unknown): Invite | null {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== 'object' || typeof o.i !== 'string' || !ID.test(o.i)) return null;
  const g = typeof o.g === 'string' && GIST.test(o.g) ? { g: o.g } : {};
  if (o.t === 'i' && typeof o.k === 'string') { try { if (unb64(o.k).length === 32) return { t: 'i', i: o.i, k: o.k, ...g }; } catch { /* kaputt */ } return null; }
  return o.t === 'a' ? { t: 'a', i: o.i, ...g } : null;
}
export const inviteCode = (v: Invite): string => b64url(new TextEncoder().encode(JSON.stringify(v)));
export const inviteUrl = (v: Invite, here = typeof location !== 'undefined' ? location.href : ''): string => `${here.split(/[?#]/)[0]}#${FRIEND_HASH}=${inviteCode(v)}`;
/** Aus einem gescannten oder eingefügten Text; alles andere → null (dann prüft `qrShare`, ob es eine Kachel ist) */
export function inviteOf(text: string): Invite | null {
  const m = new RegExp(`#${FRIEND_HASH}=([A-Za-z0-9_-]+)`).exec(text.trim());
  if (!m) return null;
  try { return cleanInvite(JSON.parse(new TextDecoder().decode(unb64url(m[1]!)))); } catch { return null; }
}

// ---------------------------------------------------------------- Freundesliste (rein)
export const alive = (a: FriendArea | undefined): Friend[] => (a?.list ?? []).filter((f) => !f.gone);
/** verbunden = beide Seiten haben gescannt */
export const linked = (a: FriendArea | undefined): Friend[] => alive(a).filter((f) => !f.wait && !f.ended);
export type FriendState = 'wait' | 'ok' | 'nobox' | 'ended';
export const stateOf = (f: Friend): FriendState => (f.ended ? 'ended' : f.wait ? 'wait' : f.gist ? 'ok' : 'nobox');
export const STATE_TEXT: Record<FriendState, string> = {
  wait: 'wartet: Scanne die Antwort der anderen Person',
  ok: 'verbunden',
  nobox: 'verbunden – kann dir noch nichts schicken (bei ihr fehlt der Abgleich)',
  ended: 'nicht mehr verbunden',
};
const edit = (a: FriendArea | undefined, id: string, f: (x: Friend) => Friend, at = Date.now()): FriendArea => ({ ...(a ?? { list: [] }), list: (a?.list ?? []).map((x) => (x.id === id ? { ...f(x), changed: at } : x)) });

/** A zeigt eine Einladung: neue Freundschaft „wartet“ */
export async function startInvite(a: FriendArea | undefined, box: string | undefined, at = Date.now()): Promise<{ area: FriendArea; invite: Invite }> {
  const id = newMid(at); const key = newKey();
  const f: Friend = { id, name: '', key, tag: await tagOf(key), wait: true, made: at, changed: at };
  return { area: { ...(a ?? { list: [] }), list: [...(a?.list ?? []), f] }, invite: { t: 'i', i: id, k: key, ...(box ? { g: box } : {}) } };
}
/** Offene Einladungen, die nie beantwortet wurden, fallen nach einem Tag weg */
export const dropStale = (a: FriendArea | undefined, at = Date.now()): FriendArea | undefined => (a ? { ...a, list: a.list.filter((f) => !(f.wait && !f.gone && at - f.made > 86_400_000)) } : a);

export type Took = { area: FriendArea; friend: Friend; answer?: Invite } | { error: string };
export const TOOK_ERR = {
  known: 'Mit dieser Person bist du schon verbunden.',
  unknown: 'Diese Antwort gehört zu keiner offenen Einladung. Zeig deinen Code noch einmal und lass ihn neu scannen.',
  self: 'Das ist deine eigene Einladung. Die andere Person muss sie scannen.',
  name: 'Bitte gib der Person einen Namen.',
};
/** Gescannte Einladung (B) oder Antwort (A) übernehmen; `name` gibt die Person hier ein */
export async function takeInvite(a: FriendArea | undefined, v: Invite, name: string, box: string | undefined, at = Date.now()): Promise<Took> {
  const n = name.trim().slice(0, 40);
  if (!n) return { error: TOOK_ERR.name };
  const list = a?.list ?? [];
  if (v.t === 'i') {
    const mine = list.find((f) => f.id === v.i);
    if (mine) return { error: mine.wait && mine.key === v.k ? TOOK_ERR.self : TOOK_ERR.known };
    const f: Friend = { id: v.i, name: n, key: v.k, tag: await tagOf(v.k), ...(v.g ? { gist: v.g } : {}), made: at, changed: at };
    return { area: { ...(a ?? { list: [] }), list: [...list, f] }, friend: f, answer: { t: 'a', i: v.i, ...(box ? { g: box } : {}) } };
  }
  const f = list.find((x) => x.id === v.i && !x.gone);
  if (!f) return { error: TOOK_ERR.unknown };
  const area = edit(a, f.id, (x) => { const { wait: _w, ...y } = x; return { ...y, name: n, ...(v.g ? { gist: v.g } : {}) }; }, at);
  return { area, friend: area.list.find((x) => x.id === f.id)! };
}
/** Antwort noch einmal zeigen, z. B. wenn der Briefkasten erst jetzt da ist */
export const answerOf = (f: Friend, box: string | undefined): Invite => ({ t: 'a', i: f.id, ...(box ? { g: box } : {}) });
export const renameFriend = (a: FriendArea | undefined, id: string, name: string, at = Date.now()): FriendArea => edit(a, id, (x) => ({ ...x, name: name.trim().slice(0, 40) || x.name }), at);
/** CD8: Schlüssel weg, die Marke bleibt, damit der Briefkasten aufgeräumt und „bye“ gelegt werden kann */
export const removeFriend = (a: FriendArea | undefined, id: string, at = Date.now()): FriendArea => edit(a, id, (x) => ({ id: x.id, name: '', key: '', tag: x.tag, made: x.made, changed: at, gone: at }), at);
export const markGot = (a: FriendArea | undefined, id: string, mid: string, at = Date.now()): FriendArea => edit(a, id, (x) => ({ ...x, got: [...(x.got ?? []).filter((m) => m !== mid), mid].slice(-GOT_MAX) }), at);
export const markEnded = (a: FriendArea | undefined, id: string, at = Date.now()): FriendArea => edit(a, id, (x) => ({ ...x, ended: at }), at);
/**
 * A384 (D1): Der Briefkasten der anderen Seite ist weg (sie hat ihn beim Beenden des Abgleichs gelöscht). Die Freundschaft bleibt,
 * nur die Nummer fällt weg – Stand „kann dir noch nichts schicken“, bis sie ihren neuen Antwort-Code zeigt.
 */
export const loseBox = (a: FriendArea | undefined, ids: string[], at = Date.now()): FriendArea | undefined => (ids.length ? ids.reduce<FriendArea>((y, id) => edit(y, id, ({ gist: _g, ...x }) => x, at), a ?? { list: [] }) : a);
/** A384: Mein Briefkasten ist neu – verbundene Freunde kennen nur den alten und brauchen meinen Antwort-Code noch einmal */
export const needsAnswer = (a: FriendArea | undefined): boolean => !!a?.box && !!a.boxNew && linked(a).length > 0;

/** Abgleich: je Freund die neuere Änderung; entfernt bleibt entfernt; angesehene Kacheln von beiden Seiten */
export function mergeFriends(a: FriendArea | undefined, b: FriendArea | undefined): FriendArea | undefined {
  if (!a || !b) return a ?? b;
  const by = new Map<string, Friend>();
  for (const f of [...a.list, ...b.list]) {
    const o = by.get(f.id);
    if (!o) { by.set(f.id, f); continue; }
    const [n, old] = f.changed >= o.changed ? [f, o] : [o, f];
    const gone = n.gone ?? old.gone;
    by.set(f.id, gone ? { ...(n.gone ? n : old), gone } : { ...n, got: [...new Set([...(old.got ?? []), ...(n.got ?? [])])].slice(-GOT_MAX), ...(n.ended ?? old.ended ? { ended: n.ended ?? old.ended } : {}) });
  }
  const [nb, ob] = (b.boxAt ?? 0) > (a.boxAt ?? 0) ? [b, a] : [a, b];
  const bn = nb.box ? nb.boxNew : nb.boxAt ? undefined : ob.boxNew;
  return { list: [...by.values()], ...(nb.box ?? ob.box ? { box: nb.box ?? ob.box, boxAt: nb.box ? nb.boxAt : ob.boxAt } : {}), ...(bn ? { boxNew: bn } : {}), ...(Math.max(a.told ?? 0, b.told ?? 0) ? { told: Math.max(a.told ?? 0, b.told ?? 0) } : {}) };
}
export function cleanFriends(x: unknown): FriendArea | undefined {
  const o = x as Partial<FriendArea> | null;
  if (!o || typeof o !== 'object' || !Array.isArray(o.list)) return undefined;
  const list = o.list.filter((f): f is Friend => !!f && typeof f === 'object' && typeof f.id === 'string' && ID.test(f.id) && typeof f.tag === 'string' && /^[0-9a-f]{16}$/.test(f.tag) && typeof f.key === 'string')
    .map((f) => ({ ...f, name: String(f.name ?? '').slice(0, 40), made: Number(f.made) || 0, changed: Number(f.changed) || 0, ...(f.gist && GIST.test(f.gist) ? { gist: f.gist } : { gist: undefined }), got: Array.isArray(f.got) ? f.got.filter((m): m is string => typeof m === 'string').slice(-GOT_MAX) : undefined }));
  return { list, ...(typeof o.box === 'string' && GIST.test(o.box) ? { box: o.box, boxAt: Number(o.boxAt) || 0, ...(Number(o.boxNew) ? { boxNew: Number(o.boxNew) } : {}) } : {}), ...(Number(o.told) ? { told: Number(o.told) } : {}) };
}

// ---------------------------------------------------------------- Dateien im Briefkasten
export type BoxFile = { kind: 'm' | 'r'; tag: string; mid: string } | { kind: 'bye'; tag: string } | { kind: 'c'; hash: string; mid: string };
export const msgName = (tag: string, mid: string): string => `${tag}_m_${mid}.json`;
export const gotName = (tag: string, mid: string): string => `${tag}_r_${mid}.json`;
export const byeName = (tag: string): string => `${tag}_bye.json`;
export function nameOf(n: string): BoxFile | null {
  const m = /^([0-9a-f]{16})_(m|r)_([0-9a-z][\w-]{5,40})\.json$/.exec(n);
  if (m) return { kind: m[2] as 'm' | 'r', tag: m[1]!, mid: m[3]! };
  const b = /^([0-9a-f]{16})_bye\.json$/.exec(n);
  if (b) return { kind: 'bye', tag: b[1]! };
  const c = /^c_([0-9a-f]{16})_([0-9a-z][\w-]{5,40})\.json$/.exec(n);
  return c ? { kind: 'c', hash: c[1]!, mid: c[2]! } : null;
}
const secretOf = (key: string) => ({ key, salt: 'freund', rounds: 1 });
export interface Letter { share: Share; at: number }
export async function sealLetter(key: string, l: Letter): Promise<string> { return JSON.stringify(await seal(secretOf(key), JSON.stringify(l), { saved: new Date(l.at).toISOString(), from: '' })); }
export async function openLetter(key: string, text: string): Promise<Letter | null> {
  const box: Box | null = readBox(text); if (!box || !key) return null;
  const t = await unseal(secretOf(key), box); if (t === null) return null;
  try { const x = JSON.parse(t) as { share?: unknown; at?: unknown }; const share = cleanShare(x.share); return share ? { share, at: Number(x.at) || 0 } : null; } catch { return null; }
}

/**
 * Was beim Nachsehen zu tun ist – rein, aus den Dateinamen beider Briefkästen.
 * `mine` = Namen in meinem Briefkasten, `theirs` je Freund die Namen in seinem (fehlt: nicht gelesen).
 */
export interface Plan { drop: string[]; write: { name: string; friend: string }[]; read: { friend: string; mid: string; name: string }[]; ended: string[] }
export function planOf(a: FriendArea | undefined, mine: string[] | null, theirs: Record<string, string[]>, at = Date.now()): Plan {
  const plan: Plan = { drop: [], write: [], read: [], ended: [] };
  const list = a?.list ?? [];
  const byTag = new Map(list.map((f) => [f.tag, f]));
  const mineSet = new Set(mine ?? []);
  for (const f of list) {
    const there = theirs[f.id];
    if (!there || f.gone) continue;
    const files = there.map(nameOf).filter((x): x is Exclude<BoxFile, { kind: 'c' }> => !!x && x.kind !== 'c' && x.tag === f.tag);
    if (files.some((x) => x.kind === 'bye') && !f.ended) plan.ended.push(f.id);
    const theyGot = new Set(files.filter((x) => x.kind === 'r').map((x) => (x as { mid: string }).mid));
    // meine Kacheln an f, die f quittiert hat: wegräumen
    for (const n of mineSet) { const x = nameOf(n); if (x?.kind === 'm' && x.tag === f.tag && theyGot.has(x.mid)) plan.drop.push(n); }
    for (const x of files) {
      if (x.kind !== 'm' || at - timeOfMid(x.mid) > KEEP_MS) continue;
      if (f.got?.includes(x.mid)) { if (mine !== null && !mineSet.has(gotName(f.tag, x.mid))) plan.write.push({ name: gotName(f.tag, x.mid), friend: f.id }); }
      else plan.read.push({ friend: f.id, mid: x.mid, name: msgName(f.tag, x.mid) });
    }
  }
  // in meinem Briefkasten: Abgelaufenes, Entferntes und Fremdes ohne Freund wegräumen; „bye“ für Entfernte legen
  for (const n of mineSet) {
    const x = nameOf(n);
    if (!x) continue;
    if (x.kind === 'c') { if (at - timeOfMid(x.mid) > CODE_MS) plan.drop.push(n); continue; } // A384: kurzer Code nach einem Tag weg
    const f = byTag.get(x.tag);
    if (x.kind === 'bye') { if (f && !f.gone) plan.drop.push(n); else if (f?.gone && at - f.gone > KEEP_MS) plan.drop.push(n); continue; }
    if (!f || f.gone || at - timeOfMid(x.mid) > KEEP_MS) { if (!plan.drop.includes(n)) plan.drop.push(n); }
  }
  if (mine !== null) for (const f of list) if (f.gone && at - f.gone <= KEEP_MS && !mineSet.has(byeName(f.tag))) plan.write.push({ name: byeName(f.tag), friend: f.id });
  return plan;
}

// ---------------------------------------------------------------- A384 (Doc A382 C1): kurzer Code zwischen Freunden
/**
 * „K7P-4QX“ zum Diktieren, z. B. am Telefon. Ohne Server gibt es kein Verzeichnis: Der Code sagt nicht, wo die Kachel liegt.
 * Deshalb sucht die andere Seite nur in den Briefkästen der Menschen, mit denen sie verbunden ist (die Nummern kennt nur sie).
 * Datei `c_<Prüfsumme des Codes>_<Nummer>.json`, verschlüsselt mit einem Schlüssel aus dem Code (PBKDF2, eigenes Salz) – GitHub
 * und alle ohne Code sehen nur Zeichen. Gilt einen Tag, mehrere Freunde können ihn einlösen; danach räumt `planOf` ihn weg.
 */
export const CODE_MS = 86_400_000;
/** ohne 0/O, 1/I/L, damit man sich nicht verhört oder verliest */
export const CODE_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_ROUNDS = 150_000;
export function newShort(): string {
  const r = rnd(6); const t = [...r].map((x) => CODE_ABC[x % CODE_ABC.length]).join('');
  return `${t.slice(0, 3)}-${t.slice(3)}`;
}
/** Getipptes oder Diktiertes → „K7P-4QX“: Groß- und Kleinschreibung, Leerzeichen und Striche egal; sonst null */
export function shortOf(text: string): string | null {
  const t = text.toUpperCase().replace(/[\s\-–—_.]/g, '');
  if (t.length !== 6 || [...t].some((c) => !CODE_ABC.includes(c))) return null;
  return `${t.slice(0, 3)}-${t.slice(3)}`;
}
export async function shortHash(code: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`es-zen-code:${code}`)));
  return [...h.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export const shortName = (hash: string, mid: string): string => `c_${hash}_${mid}.json`;
export async function sealShort(code: string, l: Letter): Promise<string> {
  const s = await makeSecret(code, undefined, CODE_ROUNDS);
  return JSON.stringify(await seal(s, JSON.stringify(l), { saved: new Date(l.at).toISOString(), from: '' }));
}
export async function openShort(code: string, text: string): Promise<Letter | null> {
  const box = readBox(text); if (!box) return null;
  const t = await unseal(await makeSecret(code, box.salt, box.rounds), box); if (t === null) return null;
  try { const x = JSON.parse(t) as { share?: unknown; at?: unknown }; const share = cleanShare(x.share); return share ? { share, at: Number(x.at) || 0 } : null; } catch { return null; }
}
/** Wo liegt die Kachel zu diesem Code? Nur in Briefkästen verbundener Freunde, nur nicht abgelaufen; die neueste zuerst */
export function shortFind(names: Record<string, string[]>, hash: string, at = Date.now()): { friend: string; name: string; mid: string }[] {
  const out: { friend: string; name: string; mid: string }[] = [];
  for (const [friend, list] of Object.entries(names)) for (const n of list) { const x = nameOf(n); if (x?.kind === 'c' && x.hash === hash && at - timeOfMid(x.mid) <= CODE_MS) out.push({ friend, name: n, mid: x.mid }); }
  return out.sort((a, b) => timeOfMid(b.mid) - timeOfMid(a.mid));
}
