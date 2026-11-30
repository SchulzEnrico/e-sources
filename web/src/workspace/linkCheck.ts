/**
 * V206 (F-38 Rest): Erreichbarkeit der Sources prüfen.
 * Der Browser darf fremde Seiten nicht lesen (CORS) – er erfährt nur, ob eine Seite überhaupt antwortet.
 * Antwortet sie (auch mit 404 oder einer Weiterleitung), gilt sie als erreichbar; nicht erreichbar heißt:
 * Name unbekannt, Server antwortet nicht, Zertifikat ungültig oder Zeit abgelaufen.
 * Jede Adresse wird einmal aufgerufen, ohne Anmeldedaten und ohne Cache, höchstens `parallel` gleichzeitig.
 * Reine Logik mit austauschbarer Abfrage (`probe`) – siehe linkCheck.test.ts.
 */

export type LinkState = 'ok' | 'down' | 'skip';
/** Abfrage einer Adresse: `true` = antwortet, `false` = nicht erreichbar. */
export type Probe = (url: string, signal: AbortSignal) => Promise<boolean>;

/** Nur http(s) wird geprüft; alles andere (file:, about:, Notizen …) zählt als „nicht geprüft“. */
export const checkable = (url: string): boolean => /^https?:\/\/[^/\s]+/i.test(url.trim());

/** Adressen ohne Doppelte, in der Reihenfolge der Liste. */
export function linkTargets(urls: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const u of urls) {
    const k = u.trim();
    if (!checkable(k) || seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  return out;
}

/** Abfrage im Browser: `no-cors` liefert eine undurchsichtige Antwort, wenn der Server antwortet – sonst Fehler. */
export const browserProbe: Probe = async (url, signal) => {
  try {
    await fetch(url, { mode: 'no-cors', credentials: 'omit', cache: 'no-store', redirect: 'follow', referrerPolicy: 'no-referrer', signal });
    return true;
  } catch {
    return false;
  }
};

export interface CheckOptions {
  probe?: Probe;
  /** gleichzeitige Abfragen */
  parallel?: number;
  /** Zeitlimit je Adresse (ms) */
  timeout?: number;
  /** Fortschritt: geprüft, gesamt */
  onProgress?: (done: number, total: number) => void;
  /** Abbrechen (z. B. Library geschlossen) */
  signal?: AbortSignal;
}

/** Prüft alle Adressen; Ergebnis je Adresse. Abgebrochene bleiben „skip“. */
export async function checkLinks(urls: readonly string[], opts: CheckOptions = {}): Promise<Map<string, LinkState>> {
  const probe = opts.probe ?? browserProbe;
  const list = linkTargets(urls);
  const out = new Map<string, LinkState>();
  for (const u of urls) out.set(u.trim(), 'skip');
  let next = 0;
  let done = 0;
  opts.onProgress?.(0, list.length);
  const one = async (url: string) => {
    const ctl = new AbortController();
    const stop = () => ctl.abort();
    opts.signal?.addEventListener('abort', stop);
    const timer = setTimeout(stop, opts.timeout ?? 8000);
    let ok = false;
    try {
      ok = await probe(url, ctl.signal);
    } catch {
      ok = false;
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', stop);
    }
    if (opts.signal?.aborted) return;
    out.set(url, ok ? 'ok' : 'down');
    opts.onProgress?.(++done, list.length);
  };
  const worker = async () => {
    while (next < list.length && !opts.signal?.aborted) await one(list[next++]);
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(opts.parallel ?? 4, list.length)) }, worker));
  return out;
}

/** Zusammenfassung fürs Ergebnis: erreichbar, nicht erreichbar, nicht geprüft. */
export function linkSummary(states: ReadonlyMap<string, LinkState>): { ok: number; down: number; skip: number } {
  const s = { ok: 0, down: 0, skip: 0 };
  for (const v of states.values()) s[v]++;
  return s;
}

// ---------------------------------------------------------------- V207: regelmäßig von selbst prüfen

/** Wie oft die Library von selbst prüft – beim Öffnen der Library, wenn die letzte Prüfung so lange her ist. */
export type CheckEvery = 'off' | 'week' | 'month';
export const CHECK_DAYS: Record<Exclude<CheckEvery, 'off'>, number> = { week: 7, month: 30 };

/** Gemerkt für diesen Browser: Einstellung, letzte Prüfung (ISO) und die damals nicht erreichbaren Adressen. */
export interface CheckMemo {
  every: CheckEvery;
  at?: string;
  down: string[];
  /** Anzahl geprüfter Adressen der letzten Prüfung */
  total?: number;
}

export const EMPTY_MEMO: CheckMemo = { every: 'off', down: [] };

/** Fällig: Einstellung an und noch nie oder vor mindestens n Tagen geprüft. */
export function checkDue(memo: CheckMemo, now: Date = new Date()): boolean {
  if (memo.every === 'off') return false;
  if (!memo.at) return true;
  const last = Date.parse(memo.at);
  if (Number.isNaN(last)) return true;
  return now.getTime() - last >= CHECK_DAYS[memo.every] * 86_400_000;
}

/** Liest den Stand robust (kaputte oder fremde Werte → Ausgangsstand). */
export function parseMemo(raw: string | null): CheckMemo {
  if (!raw) return { ...EMPTY_MEMO };
  try {
    const v = JSON.parse(raw) as Partial<CheckMemo>;
    const every: CheckEvery = v.every === 'week' || v.every === 'month' ? v.every : 'off';
    const down = Array.isArray(v.down) ? v.down.filter((x): x is string => typeof x === 'string') : [];
    const out: CheckMemo = { every, down };
    if (typeof v.at === 'string') out.at = v.at;
    if (typeof v.total === 'number') out.total = v.total;
    return out;
  } catch {
    return { ...EMPTY_MEMO };
  }
}

/** Ergebnis einer Prüfung merken (nur geprüfte Adressen zählen). */
export function memoAfter(memo: CheckMemo, states: ReadonlyMap<string, LinkState>, now: Date = new Date()): CheckMemo {
  const down = [...states].filter(([, s]) => s === 'down').map(([u]) => u);
  const total = [...states.values()].filter((s) => s !== 'skip').length;
  return { ...memo, at: now.toISOString(), down, total };
}

/** Im Testmodus (?test=voll) eigener Schlüssel – Enricos Einstellung bleibt unberührt. */
export const memoKey = (probe: boolean) => (probe ? 'esource.linkCheck.test' : 'esource.linkCheck');

export function readMemo(key: string): CheckMemo {
  try {
    return parseMemo(localStorage.getItem(key));
  } catch {
    return { ...EMPTY_MEMO };
  }
}

export function writeMemo(key: string, memo: CheckMemo): void {
  try {
    localStorage.setItem(key, JSON.stringify(memo));
  } catch {
    /* Speicher voll oder gesperrt – dann eben ohne Merken */
  }
}
