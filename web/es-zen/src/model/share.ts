/**
 * A378 (Doc A378 TL1–TL10): Kacheln teilen. Eine Kachel samt Produkt (Nährwerte, Strichcode, Alkohol, Quelle, Zutaten)
 * geht als Link hinter „#“ oder als Datei weiter – nie Einträge, Namen oder Zeiten. Beim Empfänger zuerst eine Vorschau,
 * übernommen wird nur auf Antippen und immer als Kopie mit neuen Kennungen.
 */
import * as D from './data';
import { poolById } from './pool';
import type { Cat } from './units';

export const SHARE_APP = 'es-zen-kachel';
/** `…/es-zen/#kachel=…` – der Teil hinter „#“ geht nie an den Server (GitHub Pages) */
export const SHARE_HASH = 'kachel';
/** Länger wird der Link zur Datei: So bleibt der QR-Code gut scanbar (Byte-Modus, Stufe M) */
export const LINK_MAX = 2000;
export const SHARE_NOTE = 'Wer den Link hat, sieht Name und Werte dieser Kachel.';
export const SHARE_NOTE_MANY = 'Wer die Datei hat, sieht Namen und Werte dieser Kacheln.';
export const CHECK = 'von jemand anderem – bitte prüfen';

export interface ShareTile { name: string; cat: 'essen' | 'trinken'; units: string[]; ref?: string; per?: Record<string, number> }
export interface Share { app: typeof SHARE_APP; v: 1; tiles: ShareTile[]; foods: D.Food[]; /** A383 (CD6): von einem Freund – nur im Arbeitsspeicher, nie im Link, nie gespeichert */ from?: { name: string; pid: string; friend: string; mid: string } }

const SHAREABLE = ['essen', 'trinken'];
/** TL3: eigene Produkte, Gerichte, Mischungen; Pool-Kacheln nur mit angepasster Größe. Nie Bewegung, Befinden, Gewohnheiten, Medikamente */
export function canShare(s: Pick<D.State, 'foods'>, t: D.Tile): boolean {
  if (!SHAREABLE.includes(t.cat)) return false;
  if (s.foods.some((f) => f.id === t.ref)) return true;
  return !!poolById(t.ref) && !!t.per && Object.keys(t.per).length > 0;
}
export const shareableTiles = (s: D.State, p: D.Profile): D.Tile[] => p.tiles.filter((t) => canShare(s, t));

/** Was vom Produkt mitgeht: alles, was es beschreibt – ohne Zeiten und ohne den Vermerk des Empfangs (TL4, TL5) */
/** A409: Hersteller geht mit (K5), die Kette der Fassungen (`next`) nie */
const bare = (f: D.Food): D.Food => { const { created: _c, changed: _ch, shared: _s, next: _n, ...rest } = f; return { ...rest, created: 0 }; };
export function shareOf(s: D.State, tiles: D.Tile[]): Share {
  const list = tiles.filter((t) => canShare(s, t));
  const refs = new Set<string>();
  for (const t of list) { const f = s.foods.find((x) => x.id === t.ref); if (!f) continue; refs.add(f.id); for (const a of f.dish?.parts ?? []) if (a.ref && s.foods.some((x) => x.id === a.ref)) refs.add(a.ref); }
  return {
    app: SHARE_APP, v: 1,
    tiles: list.map((t) => ({ name: t.name, cat: t.cat as ShareTile['cat'], units: t.units, ...(t.ref ? { ref: t.ref } : {}), ...(t.per && Object.keys(t.per).length ? { per: t.per } : {}) })),
    foods: s.foods.filter((f) => refs.has(f.id)).map(bare),
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Prüft eine geteilte Kachel wie jede Datei (`cleanFoods`: Strichcode mit Prüfziffer, Alkohol 0–100); Unbekanntes fällt weg */
export function cleanShare(x: unknown): Share | null {
  if (!isObj(x) || x.app !== SHARE_APP || !Array.isArray(x.tiles)) return null;
  const foods = D.cleanFoods(x.foods).map((f) => ({ ...bare(f) }));
  const ids = new Set(foods.map((f) => f.id));
  const tiles = x.tiles.flatMap((t): ShareTile[] => {
    if (!isObj(t) || typeof t.name !== 'string' || !t.name.trim() || !SHAREABLE.includes(String(t.cat)) || !Array.isArray(t.units)) return [];
    const units = t.units.filter((u): u is string => typeof u === 'string' && !!u);
    const ref = typeof t.ref === 'string' ? t.ref : undefined;
    const per = isObj(t.per) ? Object.fromEntries(Object.entries(t.per).filter(([, v]) => typeof v === 'number' && v > 0 && v < 100000)) as Record<string, number> : undefined;
    const own = !!ref && ids.has(ref);
    if (!units.length || !(own || (poolById(ref) && per && Object.keys(per).length))) return [];
    return [{ name: t.name.trim().slice(0, 200), cat: t.cat as ShareTile['cat'], units, ...(ref ? { ref } : {}), ...(per && Object.keys(per).length ? { per } : {}) }];
  });
  return tiles.length ? { app: SHARE_APP, v: 1, tiles, foods } : null;
}
export function readShare(text: string): Share | null { try { return cleanShare(JSON.parse(text)); } catch { return null; } }

// ---------------------------------------------------------------- Link: gepackt (deflate) und base64url
const b64 = (b: Uint8Array): string => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (s: string): Uint8Array => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(t, (c) => c.charCodeAt(0)); };
type Stream = { new (f: 'deflate-raw'): TransformStream<Uint8Array, Uint8Array> };
const pipe = async (b: Uint8Array, S: Stream): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
const CS = (): Stream | undefined => (globalThis as { CompressionStream?: Stream }).CompressionStream;
const DS = (): Stream | undefined => (globalThis as { DecompressionStream?: Stream }).DecompressionStream;
/** „z…“ = gepackt, „j…“ = ungepackt (Browser ohne CompressionStream) */
export async function encodeShare(sh: Share): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(sh));
  const C = CS();
  if (C) { try { return 'z' + b64(await pipe(raw, C)); } catch { /* weiter ungepackt */ } }
  return 'j' + b64(raw);
}
export async function decodeShare(code: string): Promise<Share | null> {
  try {
    const bytes = unb64(code.slice(1));
    if (code[0] === 'j') return readShare(new TextDecoder().decode(bytes));
    const Dz = DS();
    if (code[0] === 'z' && Dz) return readShare(new TextDecoder().decode(await pipe(bytes, Dz)));
  } catch { /* kaputter Link */ }
  return null;
}
/** Adresse ohne Suche und alten Anker, dazu `#kachel=…` */
export const shareUrl = (code: string, here = typeof location !== 'undefined' ? location.href : ''): string => `${here.split(/[?#]/)[0]}#${SHARE_HASH}=${code}`;
/** A381 (Enrico 15:09): ein kopierter Link (oder nur der Teil ab „#“) aus der Zwischenablage oder einem Feld */
export const codeFromText = (text: string): string | null => { const m = new RegExp(`#${SHARE_HASH}=([A-Za-z0-9_-]+)`).exec(text.trim()); return m ? m[1]! : null; };
export const codeFromHash = (hash: string): string | null => { const m = new RegExp(`^#${SHARE_HASH}=([A-Za-z0-9_-]+)$`).exec(hash); return m ? m[1]! : null; };
export const shareFileName = (sh: Share, at = new Date()): string => `ES-zen_Kachel${sh.tiles.length > 1 ? 'n' : ''}_${sh.tiles.length === 1 ? sh.tiles[0]!.name.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'Kachel' : sh.tiles.length}_${D.dayKey(at)}.json`;

// ---------------------------------------------------------------- Übernehmen (TL6–TL8)
export type Choice = 'mine' | 'theirs' | 'new' | 'skip';
export interface Clash { i: number; kind: 'code' | 'name'; with: string }
const foodOf = (sh: Share, t: ShareTile) => sh.foods.find((f) => f.id === t.ref);
/** TL7: gleicher Strichcode (ein Code gehört zu genau einem Produkt) oder gleicher Name einer Kachel im Profil */
export function clashesOf(s: D.State, pid: string, sh: Share): Clash[] {
  const p = s.profiles.find((x) => x.id === pid);
  if (!p) return [];
  return sh.tiles.flatMap((t, i): Clash[] => {
    const f = foodOf(sh, t);
    const had = f?.code ? D.foodByCode(s, f.code) : undefined;
    if (had) return [{ i, kind: 'code', with: had.name }];
    const twin = p.tiles.find((x) => D.sameTile(x, t));
    return twin ? [{ i, kind: 'name', with: twin.name }] : [];
  });
}
const freeName = (p: D.Profile, t: { name: string; cat: Cat }): string => { let n = `${t.name} (geteilt)`; for (let k = 2; p.tiles.some((x) => D.sameTile(x, { name: n, cat: t.cat })); k++) n = `${t.name} (geteilt ${k})`; return n; };
/**
 * Legt alles mit neuen Kennungen an (TL8: Kopie ohne Verbindung). `pick` je Kachel bei einem Konflikt: gleicher Strichcode
 * 'mine' (Standard) oder 'theirs'; gleicher Name 'new' (Standard, „… (geteilt)“) oder 'skip'. `day` = Tag des Empfangs.
 */
export function takeShare(s0: D.State, pid: string, sh: Share, pick: Record<number, Choice> = {}, day = D.dayKey(new Date())): { state: D.State; took: string[] } {
  let s = s0;
  const p0 = s.profiles.find((x) => x.id === pid);
  if (!p0) return { state: s0, took: [] };
  const clash = new Map(clashesOf(s, pid, sh).map((c) => [c.i, c]));
  const ids = new Map<string, string>();
  const at = Date.now();
  const make = (f: D.Food, keep?: D.Food): D.Food => ({ ...f, id: keep?.id ?? D.newId(), created: keep?.created ?? at, ...(keep ? { changed: at } : {}), shared: day, ...(f.dish ? { dish: { ...f.dish, parts: f.dish.parts.map((a) => (a.ref && ids.has(a.ref) ? { ...a, ref: ids.get(a.ref)! } : a)) } } : {}) });
  // Zutaten zuerst: gleicher Strichcode → das vorhandene Produkt, sonst neu
  const tileRefs = new Set(sh.tiles.map((t) => t.ref));
  for (const f of sh.foods.filter((x) => !tileRefs.has(x.id))) {
    const had = f.code ? D.foodByCode(s, f.code) : undefined;
    if (had) { ids.set(f.id, had.id); continue; }
    const n = make(f); ids.set(f.id, n.id); s = D.putFood(s, n);
  }
  const took: string[] = [];
  sh.tiles.forEach((t, i) => {
    const c = clash.get(i);
    const choice = pick[i] ?? (c?.kind === 'code' ? 'mine' : 'new');
    if (choice === 'skip') return;
    const p = s.profiles.find((x) => x.id === pid)!;
    const f = foodOf(sh, t);
    if (f) {
      const had = c?.kind === 'code' && f.code ? D.foodByCode(s, f.code) : undefined;
      let food: D.Food;
      if (had && choice === 'theirs') { food = make(f, had); s = D.putFood(s, food); }
      else if (had) food = had;
      else { food = make(c?.kind === 'name' ? { ...f, name: freeName(p, t) } : f); s = D.putFood(s, food); }
      ids.set(f.id, food.id);
      const q = s.profiles.find((x) => x.id === pid)!;
      if (!q.tiles.some((x) => x.ref === food.id)) s = D.addTile(s, pid, D.tileFromFood(food));
      took.push(food.name);
      return;
    }
    // Kachel aus dem Pool mit eigener Größe
    const twin = p.tiles.find((x) => D.sameTile(x, t));
    if (twin && choice === 'theirs') { s = D.editTile(s, pid, { ...twin, per: t.per }); took.push(twin.name); return; }
    if (twin && choice === 'mine') return;
    const name = twin ? freeName(p, t) : t.name;
    s = D.addTile(s, pid, { id: D.newId(), cat: t.cat, name, units: t.units, ...(t.ref ? { ref: t.ref } : {}), ...(t.per ? { per: t.per } : {}) });
    took.push(name);
  });
  return { state: s, took };
}
/** C1: an ein anderes Profil auf diesem Gerät – das Produkt liegt schon hier, nur die Kachel kommt dazu */
export function giveTo(s: D.State, to: string, tiles: D.Tile[]): D.State {
  let n = s;
  for (const t of tiles.filter((x) => canShare(s, x))) { const { id: _id, ...rest } = t; n = D.addTile(n, to, { ...rest, id: D.newId() }); }
  return n;
}

// ---------------------------------------------------------------- Angebot an die Oberfläche (Link oder Datei)
let offered: Share | null = null;
const subs = new Set<() => void>();
export const offerShare = (sh: Share | null) => { offered = sh; subs.forEach((f) => f()); };
export const offeredShare = (): Share | null => offered;
export const subOffered = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/**
 * A382 (Doc A381 KT3, KT6): Text aus einem QR-Code, gescannt in ES-zen. Nur ein Kachel-Link (`#kachel=…`) zählt – alles andere
 * ist „fremd“, ES-zen öffnet nie eine fremde Adresse und geht nicht ins Netz. Übernommen wird weiter nur in der Vorschau.
 */
export const qrShare = (text: string): string | 'fremd' => codeFromText(text) ?? 'fremd';
/** A382 (KT5): Satz für die Person, die die Kachel bekommt – geht mit der Nachricht mit */
export const SHARE_HOWTO = 'Eine Kachel für ES-zen. Tippe auf den Link. Hast du ES-zen auf dem Home-Bildschirm: Link kopieren, ES-zen öffnen › „Geteilte Kachel einfügen oder scannen“. Du siehst erst eine Vorschau.';
/** A382 (KT3): unter dem QR-Code im Teilen-Fenster */
export const QR_HOWTO = 'Am schnellsten, wenn ihr zusammen seid: Die andere Person öffnet ES-zen › „Strichcode“ (oben neben „Synchronisieren“) und hält die Kamera auf diesen QR-Code. Sie sieht erst eine Vorschau. Ohne ES-zen geht auch die normale Kamera.';
/** A382 (KT4): großer Knopf in der Vorschau ohne Profil (Safari) */
export const TO_APP = 'In ES-zen öffnen – Link kopieren';
export const QR_FOREIGN = 'Das ist ein QR-Code, aber keiner einer geteilten Kachel aus ES-zen. ES-zen öffnet keine fremden Adressen.';
export const QR_BROKEN = 'Der QR-Code ist von ES-zen, ließ sich aber nicht ganz lesen. Halte die Kamera ruhig und etwas näher – oder lass dir den Link schicken.';
