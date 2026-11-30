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
