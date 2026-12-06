/**
 * V303 (Regel Enrico 06.12.): Ungespeicherte Eingaben gehen beim Neuladen nie verloren.
 * Jedes freie Textfeld ohne eigenen Entwurf (Kommentare, Feedback, Notiz-Felder im Kartenfenster …) hält seinen
 * Inhalt je Feld im Gerätespeicher (`esource.drafts.v1`), stellt ihn nach dem Neuladen wieder her und kennzeichnet
 * ihn sichtbar als „Entwurf“. Speichern oder Verwerfen löscht den Entwurf.
 *
 * Schlüssel: `<art>:<id>` – z. B. `comment:<noteId>`, `commentEdit:<noteId>:<cid>`, `feedback:quick`.
 * Alte Entwürfe (älter als DRAFT_DAYS) fallen beim Lesen weg; höchstens DRAFT_MAX Einträge.
 */
export const DRAFT_KEY = 'esource.drafts.v1';
export const DRAFT_DAYS = 30;
export const DRAFT_MAX = 200;

export interface Draft {
  /** Text des Felds. */
  v: string;
  /** zuletzt geändert (ms). */
  at: number;
}
export type Drafts = Record<string, Draft>;

/** Kleiner Speicher (Schnittstelle von localStorage), damit Tests ohne Browser laufen. */
export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

const memory = (): Store => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};
let fallback: Store | null = null;
/** Gerätespeicher; ohne Browser (Tests, gesperrter Speicher) ein Speicher im Arbeitsspeicher. */
export function deviceStore(): Store {
  try {
    const ls = (globalThis as { localStorage?: Store }).localStorage;
    if (ls) return ls;
  } catch {
    /* gesperrt */
  }
  return (fallback ??= memory());
}

/** Alle gültigen Entwürfe; kaputte oder alte Einträge fallen weg. */
export function readDrafts(store: Store = deviceStore(), now = Date.now()): Drafts {
  let raw: unknown;
  try {
    raw = JSON.parse(store.getItem(DRAFT_KEY) || '{}');
  } catch {
    return {};
  }
  const out: Drafts = {};
  if (!raw || typeof raw !== 'object') return out;
  const limit = now - DRAFT_DAYS * 864e5;
  for (const [k, d] of Object.entries(raw as Record<string, unknown>)) {
    const x = d as Partial<Draft> | null;
    if (x && typeof x.v === 'string' && x.v.trim() && typeof x.at === 'number' && x.at >= limit) out[k] = { v: x.v, at: x.at };
  }
  return out;
}

function writeDrafts(all: Drafts, store: Store): void {
  const keys = Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(0, DRAFT_MAX);
  const keep: Drafts = {};
  for (const k of keys) keep[k] = all[k];
  try {
    if (keys.length) store.setItem(DRAFT_KEY, JSON.stringify(keep));
    else store.removeItem(DRAFT_KEY);
  } catch {
    /* Speicher voll oder gesperrt – Eingabe bleibt trotzdem im Feld */
  }
}

/** Entwurf merken; leerer Text löscht ihn. */
export function keepDraft(key: string, v: string, store: Store = deviceStore(), now = Date.now()): void {
  if (!key) return;
  const all = readDrafts(store, now);
  if (v.trim()) all[key] = { v, at: now };
  else delete all[key];
  writeDrafts(all, store);
}

/** Entwurf lesen (oder undefined). */
export function draftOf(key: string, store: Store = deviceStore(), now = Date.now()): Draft | undefined {
  return key ? readDrafts(store, now)[key] : undefined;
}

/** Entwurf löschen – beim Speichern oder Verwerfen. */
export function dropDraft(key: string, store: Store = deviceStore(), now = Date.now()): void {
  const all = readDrafts(store, now);
  if (key in all) (delete all[key], writeDrafts(all, store));
}

/** Gibt es einen Entwurf mit diesem Anfang (z. B. `comment:<noteId>`)? Für den Hinweis in Listenzeilen. */
export function hasDraftFor(prefix: string, all: Drafts = readDrafts()): boolean {
  return Object.keys(all).some((k) => k === prefix || k.startsWith(prefix + ':'));
}

/** Schlüssel für ein Kommentarfeld einer Notiz (neu bzw. Bearbeiten eines Kommentars). */
export const commentDraftKey = (noteId: string, cid?: string) => (cid ? `comment:${noteId}:${cid}` : `comment:${noteId}`);
