/**
 * A376 (F-282 Stufe 5, Doc A376 G1–G13): Gast-Modus am fremden Gerät ohne Spuren.
 * Anmelden mit Schlüssel und Kennwort → alles nur im Arbeitsspeicher (keep.ts) → jede Änderung nach 3 s ins Gist →
 * Abmelden (von Hand oder nach Minuten ohne Eingabe): senden, Zwischenablage leeren, Service Worker entfernen, wenn er
 * erst durch diese Sitzung kam, neu laden. Profile und Speicher des Geräte-Besitzers werden weder gezeigt noch angefasst.
 */
import { forgetMemory, isGuest, toMemory } from './keep';
import { shutAll } from './pin';
import { restart } from './store';
import { type Found, SyncError, idle, join, look, syncNow, unlock, unsent } from './sync';

/** `…/es-zen/?gast` führt direkt zur Anmeldung, ohne vorher etwas vom Gerät zu zeigen (G1) */
export const GUEST_PARAM = 'gast';
export const LEFT_PARAM = 'abgemeldet';
const param = (k: string) => typeof location !== 'undefined' && new URLSearchParams(location.search).has(k);
export const askedGuest = (): boolean => param(GUEST_PARAM);
export const justLeft = (): boolean => param(LEFT_PARAM);
/** Adresse für den QR-Code am eigenen Gerät – ohne Schlüssel und Kennwort */
export const guestUrl = (here = typeof location !== 'undefined' ? location.href : ''): string => { const u = new URL(here); u.search = `?${GUEST_PARAM}`; u.hash = ''; return u.toString(); };
/** G4: eigener Gast-Schlüssel, nur „gist“; Ablauf wählt man auf der Seite (7 Tage) */
export const GUEST_TOKEN_PAGE = 'https://github.com/settings/tokens/new?scopes=gist&description=ES-zen%20Gast';
export const TOKENS_PAGE = 'https://github.com/settings/tokens';
/** G5: Minuten ohne Eingabe bis zum Abmelden; 60 s vorher ein Hinweis */
/** A412 (Enrico 20.12. 11:32 „länger als 30 min … eine Stunde und mehr … einen ganzen Arbeitstag“): bis zu 10 Stunden ohne Eingabe */
export const MINUTES = [5, 15, 30, 60, 240, 600] as const;
export const minutesName = (m: number): string => (m === 600 ? 'Arbeitstag (10 Stunden)' : m >= 60 ? `${m / 60} ${m === 60 ? 'Stunde' : 'Stunden'}` : `${m} Minuten`);
export type Minutes = (typeof MINUTES)[number];
export const WARN_MS = 60_000;

export interface GuestState { pid: string; name: string; minutes: Minutes; last: number }
let st: GuestState | null = null;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
export const guestState = (): GuestState | null => st;
export const subGuest = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };

// ---------------------------------------------------------------- Service Worker (G7)
/** Gab es ES-zen schon vor dieser Sitzung auf dem Gerät? `null` = unbekannt (dann nichts entfernen) */
let swBefore: boolean | null = null;
export async function noteServiceWorker(): Promise<void> {
  try { swBefore = !!(await navigator.serviceWorker?.getRegistration?.()); } catch { swBefore = null; }
}
export const hadServiceWorker = () => swBefore;
async function dropServiceWorker(): Promise<void> {
  if (swBefore !== false || typeof navigator === 'undefined' || !navigator.serviceWorker) return;
  try {
    const r = await navigator.serviceWorker.getRegistration();
    if (r && r.scope.includes('/es-zen/')) await r.unregister();
    if (typeof caches !== 'undefined') for (const k of await caches.keys()) if (k.startsWith('es-zen-')) await caches.delete(k);
  } catch { /* der Browser lässt es nicht zu – die App enthält keine Einträge */ }
}

// ---------------------------------------------------------------- Anmelden
/** Schlüssel prüfen und nachsehen, ob es einen Abgleich gibt. Ohne Abgleich kein Gast (G12). */
export async function guestLook(token: string): Promise<Found> {
  const f = await look(token);
  if (!f.gist || !f.box) throw new SyncError('Zu diesem Schlüssel gibt es noch keinen Abgleich. Richte ihn zuerst an deinem eigenen Gerät ein (Menü › Auf allen meinen Geräten).');
  return f;
}
/** Kennwort prüfen, dann erst umschalten: Ein falsches Kennwort lässt alles, wie es war. */
export async function enterGuest(f: Found, password: string, minutes: Minutes = 15): Promise<string> {
  const j = await unlock(f, password);
  toMemory(); restart(); shutAll(); // G10: Workbooks zuerst gesperrt
  const pid = await join(f, j);
  st = { pid, name: j.side.profile.name, minutes, last: Date.now() };
  tell();
  return pid;
}
export function setMinutes(minutes: Minutes): void { if (st) { st = { ...st, minutes, last: Date.now() }; tell(); } }
/** Jede Eingabe zählt als „noch da“ */
export function touch(now = Date.now()): void { if (st && now - st.last > 1000) { st = { ...st, last: now }; tell(); } }
/** Millisekunden bis zum Abmelden */
export const leftMs = (now = Date.now()): number => (st ? st.last + st.minutes * 60_000 - now : Infinity);

// ---------------------------------------------------------------- Abmelden
export type Leave = 'left' | 'unsent';
let leaving = false;
/**
 * Erst senden, dann alles weg. Ohne Netz meldet es `unsent`, außer mit `force` (G5: automatisches Abmelden geht immer).
 * `reload: false` nur für Tests.
 */
export async function leaveGuest(o: { force?: boolean; reload?: boolean } = {}): Promise<Leave> {
  if (!isGuest() || leaving) return 'left';
  // G8: Zwischenablage zuerst – der Browser erlaubt es nur direkt nach dem Antippen
  try { void navigator.clipboard?.writeText('').catch(() => undefined); } catch { /* nicht erlaubt */ }
  const pid = st?.pid;
  if (pid) { await syncNow(pid); await idle(pid); }
  if (pid && !o.force && unsent(pid)) return 'unsent';
  leaving = true;
  await dropServiceWorker();
  forgetMemory(); st = null; tell();
  if (o.reload !== false) location.replace(`${location.pathname}?${LEFT_PARAM}`);
  else leaving = false;
  return 'left';
}
export const guestUnsent = (): boolean => !!st && unsent(st.pid);

// ---------------------------------------------------------------- Von selbst
let started = false;
/** Eingaben beobachten, Hinweis 60 s vorher, dann abmelden; Schließen mit Ungesendetem warnt der Browser */
export function startGuest(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const) window.addEventListener(ev, () => touch(), { passive: true, capture: true });
  const check = () => { if (st && leftMs() <= 0) void leaveGuest({ force: true }); else if (st) tell(); };
  window.setInterval(check, 5000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('beforeunload', (e) => { if (!leaving && guestUnsent()) { e.preventDefault(); e.returnValue = ''; } });
}
