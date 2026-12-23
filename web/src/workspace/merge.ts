/**
 * F-278 (V333, Option B, Z1–Z10 wie vorgeschlagen – Enrico 07.12.2026: „Mach das es funktioniert. Wir bauen nach
 * deinen Vorschlägen.“): Abgleich auf mehreren Geräten – Zusammenführen statt Ersetzen.
 *
 * Nach vier Datenverlusten durch „der neuere Stand gewinnt“ führt der Abgleich bei Änderungen auf beiden Seiten
 * zusammen. Allgemeine Regel: **Was es nur auf einem Gerät gibt, geht nie still verloren** (Lehre 73).
 *
 * - Bauplan 1: Der Reducer setzt je Eintrag und je Feld die Zeit der Änderung (`stampChanges`) und beim Löschen
 *   einen Löschvermerk – in `Workspace.sync`, damit beides mit dem Stand durch Datei und Gist wandert.
 * - Bauplan 2: `mergeWorkspaces` führt zwei Stände zusammen – je Liste und je Feld gewinnt die neuere Änderung (Z4);
 *   hat bei einer Notiz auch die andere Seite den Text geändert, bleibt deren Text als „andere Fassung“ an der
 *   Notiz (Z3); Ändern schlägt Löschen, Löschvermerke gelten 30 Tage (Z5); Reihenfolge der neueren Seite, Fehlendes
 *   ans Ende (Z6). Kommentare (Spur) werden immer vereinigt.
 * - A481: Auch Sources und Kategorien der Library laufen je Eintrag; die Merkliste gesperrter Seiten (`embed`) wird vereinigt.
 * - Alles andere (Desks, Layouts, Pläne) kommt von der neueren Seite; Geräte-Einstellungen bleiben je Gerät
 *   (keepDeviceFields beim Aufrufer).
 */
import { unionTrail } from './staleMerge';
import type { NoteEvent, SyncStamps, Workspace } from './types';

/** Listen, deren Einträge einzeln zusammengeführt werden (Notizen, Sheets, Dokumente, Projekte mit Vorgängen, Personen, Meldungen, Entscheidungen; ab A481 Sources und Kategorien der Library). */
export const SYNC_LISTS = ['notes', 'noteViews', 'docs', 'projects', 'persons', 'feedback', 'decisions', 'topics', 'bookmarks', 'categories'] as const;
export type SyncList = (typeof SYNC_LISTS)[number];
/** Diese Listen gibt es immer, auch leer. */
const ALWAYS: readonly string[] = ['bookmarks', 'categories'];

/** Z5: Löschvermerke und Zeitstempel gelten 30 Tage. */
export const KEEP_MS = 30 * 864e5;

type Rec = Record<string, unknown>;
type Item = Rec & { id: string };
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const hasIds = (v: unknown): v is Item[] => Array.isArray(v) && v.length > 0 && v.every((x) => !!x && typeof x === 'object' && typeof (x as Rec).id === 'string');
const listOf = (ws: Workspace, l: SyncList): Item[] => (Array.isArray((ws as unknown as Rec)[l]) ? ((ws as unknown as Rec)[l] as Item[]) : []);

/** Eigene Änderungszeit eines Eintrags aus der Zeit vor F-278 (Notizen und Projekte: ms, Meldungen und Entscheidungen: ISO). */
export function ownTime(x: Rec | undefined): number {
  const c = x?.changed;
  if (typeof c === 'number') return c;
  if (typeof c === 'string') return Date.parse(c) || 0;
  return 0;
}

/** Bauplan 1: Felder, die sich zwischen zwei Fassungen eines Eintrags geändert haben (flach, nach Verweis). */
function changedKeys(a: Rec, b: Rec): string[] {
  const out: string[] = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) out.push(k);
  return out;
}

/**
 * Bauplan 1: Nach jeder Bedienung (nicht beim Abgleich, Laden oder Ersetzen) Zeit je geändertem Feld und je Eintrag
 * (`_`) setzen; gelöschte Einträge bekommen einen Löschvermerk. Neue Einträge tragen nur `_` und `c` (angelegt; spart
 * Platz – fehlt ein Feld, gilt `c`).
 */
export function stampChanges(prev: Workspace, next: Workspace, now: number): Workspace {
  if (prev === next) return next;
  let t: NonNullable<SyncStamps['t']> | undefined = next.sync?.t;
  let gone: NonNullable<SyncStamps['gone']> | undefined = next.sync?.gone;
  let touched = false;
  for (const l of SYNC_LISTS) {
    const a = (prev as unknown as Rec)[l];
    const b = (next as unknown as Rec)[l];
    if (a === b) continue;
    const pm = new Map(listOf(prev, l).map((x) => [x.id, x]));
    const seen = new Set<string>();
    let lt = t?.[l];
    let lg = gone?.[l];
    for (const x of listOf(next, l)) {
      seen.add(x.id);
      const old = pm.get(x.id);
      if (old === x) continue;
      const keys = old ? changedKeys(old, x) : [];
      if (old && !keys.length) continue;
      const s: Record<string, number> = { ...(lt?.[x.id] ?? {}), _: now, ...(old ? {} : { c: now }) };
      for (const k of keys) s[k] = now;
      lt = { ...lt, [x.id]: s };
      if (lg?.[x.id]) {
        lg = { ...lg };
        delete lg[x.id];
      }
      touched = true;
    }
    for (const id of pm.keys()) {
      if (seen.has(id)) continue;
      lg = { ...lg, [id]: now };
      if (lt?.[id]) {
        lt = { ...lt };
        delete lt[id];
      }
      touched = true;
    }
    if (lt) t = { ...t, [l]: lt };
    if (lg) gone = { ...gone, [l]: lg };
  }
  return touched ? { ...next, sync: { ...(t ? { t } : {}), ...(gone ? { gone } : {}) } } : next;
}

/** Z3: Text der anderen Seite, wenn beide eine Notiz seit dem letzten Abgleich geändert haben. */
export interface AltVersion {
  text: string;
  title?: string;
  /** Zeit der Änderung dieser Fassung (ms) */
  at: number;
  /** Woher sie kommt: „hier“ oder „dort“ (Gerät des anderen Stands) */
  from: string;
}

export interface MergeResult {
  ws: Workspace;
  /** Einträge oder Felder, die von der anderen Seite übernommen wurden (für „n Änderungen übernommen“, Z8) */
  fromThere: number;
  /** Notizen, an denen jetzt eine „andere Fassung“ hängt */
  alts: number;
  /** Einträge, die wegen eines Löschvermerks wegfielen */
  removed: number;
}

interface Side {
  item: Item;
  stamps?: Record<string, number>;
}

/** Zeit eines Felds: eigener Stempel, sonst der des Eintrags, sonst die eigene Änderungszeit. */
// Ohne eigenen Stempel wurde das Feld seit Beginn der Stempel nicht geändert: Zeit des Anlegens (`c`) oder 0;
// ohne jeden Stempel (Stand von vor F-278) gilt die eigene Änderungszeit des Eintrags.
const fieldTime = (s: Side, k: string) => (s.stamps ? (s.stamps[k] ?? s.stamps.c ?? 0) : ownTime(s.item));
const entryTime = (s: Side) => Math.max(s.stamps?._ ?? 0, ownTime(s.item));

/**
 * Liste mit Ids in einem Feld (z. B. Vorgänge eines Projekts): Einträge beider Seiten nach Id; gemeinsame von der
 * Gewinner-Seite. Einen Eintrag, den nur die unterlegene Seite hat, behält sie, wenn sie das Feld seit dem letzten
 * Abgleich geändert hat (dann ist er dort neu) – sonst hat die Gewinner-Seite ihn gelöscht.
 */
function mergeIdArray(win: Item[], lose: Item[], loseChanged: boolean): Item[] {
  const w = new Map(win.map((x) => [x.id, x]));
  const out = [...win];
  for (const x of lose) if (!w.has(x.id) && loseChanged) out.push(x);
  return out;
}

function mergeEntry(
  l: SyncList,
  h: Side,
  t: Side,
  hereNewer: boolean,
  syncedAt: number,
  device: string,
): { v: Item; took: number; alt: boolean } {
  if (same(h.item, t.item)) return { v: hereNewer ? h.item : t.item, took: 0, alt: false };
  const v: Rec = {};
  let took = 0;
  let alt = false;
  const keys = new Set([...Object.keys(h.item), ...Object.keys(t.item)]);
  keys.delete('alt');
  for (const k of keys) {
    const hv = h.item[k];
    const tv = t.item[k];
    if (same(hv, tv)) {
      if (hv !== undefined) v[k] = hv;
      continue;
    }
    if (k === 'trail' && (Array.isArray(hv) || Array.isArray(tv))) {
      v[k] = unionTrail(hv as NoteEvent[], tv as NoteEvent[]);
      if (!same(v[k], hv)) took++;
      continue;
    }
    const ht = fieldTime(h, k);
    const tt = fieldTime(t, k);
    const useThere = tt > ht || (tt === ht && !hereNewer);
    const win = useThere ? tv : hv;
    const lose = useThere ? hv : tv;
    const loseT = useThere ? ht : tt;
    if (hasIds(win) && hasIds(lose)) v[k] = mergeIdArray(win, lose, loseT > syncedAt);
    else if (win !== undefined) v[k] = win;
    if (useThere) took++;
    // Z3: beide haben den Text seit dem letzten Abgleich geändert – die andere Fassung bleibt an der Notiz
    if (l === 'notes' && k === 'text' && typeof lose === 'string' && lose.trim() && ht > syncedAt && tt > syncedAt) {
      const a: AltVersion = { text: lose, at: loseT, from: useThere ? 'hier' : device || 'dort' };
      const lt = (useThere ? h.item : t.item).title;
      if (typeof lt === 'string' && lt) a.title = lt;
      v.alt = a;
      alt = true;
    }
  }
  // eine früher schon hängende andere Fassung bleibt, bis sie übernommen oder verworfen wird
  if (!alt) {
    const old = (h.item.alt ?? t.item.alt) as AltVersion | undefined;
    if (old) v.alt = old;
  }
  return { v: v as Item, took, alt };
}

/**
 * Bauplan 2: zwei Stände zusammenführen. `hereNewer` = dieser Stand ist insgesamt der neuere (er liefert alles
 * außerhalb der Listen und die Reihenfolge); `syncedAt` = Zeit des letzten Abgleichs auf diesem Gerät;
 * `device` = Name des anderen Geräts (für „andere Fassung“).
 */
export function mergeWorkspaces(here: Workspace, there: Workspace, opts: { hereNewer: boolean; syncedAt: number; device?: string; now?: number }): MergeResult {
  const { hereNewer, syncedAt } = opts;
  const now = opts.now ?? Date.now();
  const device = opts.device ?? '';
  const out: Rec = { ...((hereNewer ? here : there) as unknown as Rec) };
  let fromThere = 0;
  let alts = 0;
  let removed = 0;
  const t: NonNullable<SyncStamps['t']> = {};
  const gone: NonNullable<SyncStamps['gone']> = {};
  for (const l of SYNC_LISTS) {
    const sh = here.sync?.t?.[l] ?? {};
    const st = there.sync?.t?.[l] ?? {};
    const gh = here.sync?.gone?.[l] ?? {};
    const gt = there.sync?.gone?.[l] ?? {};
    const H = listOf(here, l);
    const T = listOf(there, l);
    const hm = new Map(H.map((x) => [x.id, x]));
    const tm = new Map(T.map((x) => [x.id, x]));
    const merged = new Map<string, Item>();
    // Z6: Reihenfolge der neueren Seite, Fehlendes in seiner Reihenfolge ans Ende
    for (const x of [...(hereNewer ? H : T), ...(hereNewer ? T : H)]) {
      if (merged.has(x.id)) continue;
      const h = hm.get(x.id);
      const th = tm.get(x.id);
      if (h && th) {
        const r = mergeEntry(l, { item: h, stamps: sh[x.id] }, { item: th, stamps: st[x.id] }, hereNewer, syncedAt, device);
        merged.set(x.id, r.v);
        fromThere += r.took;
        if (r.alt) alts++;
      } else if (h) {
        // Z5: dort gelöscht – fällt nur weg, wenn hier seitdem nicht geändert wurde (Ändern schlägt Löschen)
        if (gt[x.id] && gt[x.id] >= entryTime({ item: h, stamps: sh[x.id] })) {
          removed++;
          continue;
        }
        merged.set(x.id, h);
      } else if (th) {
        if (gh[x.id] && gh[x.id] >= entryTime({ item: th, stamps: st[x.id] })) continue;
        merged.set(x.id, th);
        fromThere++;
      }
    }
    if (merged.size || (here as unknown as Rec)[l] !== undefined || (there as unknown as Rec)[l] !== undefined) {
      if (merged.size || ALWAYS.includes(l)) out[l] = [...merged.values()];
      else delete out[l];
    }
    // Stempel: je Feld die neuere Zeit; Vermerke vereinigt; beides nach 30 Tagen weg (Z5)
    const lt: Record<string, Record<string, number>> = {};
    for (const id of merged.keys()) {
      const a = sh[id] ?? {};
      const b = st[id] ?? {};
      const s: Record<string, number> = {};
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) s[k] = Math.max(a[k] ?? 0, b[k] ?? 0);
      if ((s._ ?? 0) > now - KEEP_MS) lt[id] = s;
    }
    const lg: Record<string, number> = {};
    for (const [id, at] of [...Object.entries(gh), ...Object.entries(gt)]) {
      if (merged.has(id) || at <= now - KEEP_MS) continue;
      lg[id] = Math.max(lg[id] ?? 0, at);
    }
    if (Object.keys(lt).length) t[l] = lt;
    if (Object.keys(lg).length) gone[l] = lg;
  }
  // A481 (F-43): Was ein Gerät über gesperrte Seiten weiß, wissen danach beide; bei Widerspruch gilt die neuere Seite.
  out.embed = hereNewer ? { ...there.embed, ...here.embed } : { ...here.embed, ...there.embed };
  const sync: SyncStamps = { ...(Object.keys(t).length ? { t } : {}), ...(Object.keys(gone).length ? { gone } : {}) };
  if (Object.keys(sync).length) out.sync = sync;
  else delete out.sync;
  return { ws: out as unknown as Workspace, fromThere, alts, removed };
}

/** Bauplan 1: Zeitstempel aus einer Datei lesen (Unbrauchbares fällt weg). */
export function parseSyncStamps(v: unknown): SyncStamps | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const r = v as Rec;
  const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const out: SyncStamps = {};
  if (r.t && typeof r.t === 'object') {
    const t: NonNullable<SyncStamps['t']> = {};
    for (const [l, m] of Object.entries(r.t as Rec)) {
      if (!(SYNC_LISTS as readonly string[]).includes(l) || !m || typeof m !== 'object') continue;
      const lm: Record<string, Record<string, number>> = {};
      for (const [id, s] of Object.entries(m as Rec)) {
        if (!s || typeof s !== 'object') continue;
        const f: Record<string, number> = {};
        for (const [k, n] of Object.entries(s as Rec)) if (num(n)) f[k] = n;
        if (Object.keys(f).length) lm[id] = f;
      }
      if (Object.keys(lm).length) t[l] = lm;
    }
    if (Object.keys(t).length) out.t = t;
  }
  if (r.gone && typeof r.gone === 'object') {
    const g: NonNullable<SyncStamps['gone']> = {};
    for (const [l, m] of Object.entries(r.gone as Rec)) {
      if (!(SYNC_LISTS as readonly string[]).includes(l) || !m || typeof m !== 'object') continue;
      const lm: Record<string, number> = {};
      for (const [id, n] of Object.entries(m as Rec)) if (num(n)) lm[id] = n;
      if (Object.keys(lm).length) g[l] = lm;
    }
    if (Object.keys(g).length) out.gone = g;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Z3: „andere Fassung“ übernehmen (tauscht mit dem jetzigen Text) oder verwerfen. */
export function resolveAlt(ws: Workspace, id: string, take: boolean): Workspace {
  const notes = ws.notes ?? [];
  const n = notes.find((x) => x.id === id);
  if (!n?.alt) return ws;
  const { alt, ...rest } = n;
  const next = take ? { ...rest, text: alt.text, ...(alt.title ? { title: alt.title } : {}), changed: Date.now() } : rest;
  return { ...ws, notes: notes.map((x) => (x.id === id ? next : x)) };
}
