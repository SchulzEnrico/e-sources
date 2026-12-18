/**
 * A374 (F-282, W7): eigene PIN nur für Workbooks und Momente (Doc A352: „auf Wunsch eigene PIN nur für Workbooks“).
 * Die PIN schützt vor Blicken, nicht vor Technik: Gespeichert ist nur ein Prüfwert (PBKDF2 wie beim Abgleich), die Workbooks
 * selbst bleiben unverändert im Browser. Die PIN gilt im Profil und wandert im Abgleich mit (eine PIN für alle eigenen Geräte).
 * Entsperrt ist je Gerät nur im Arbeitsspeicher: Neu laden, Profil wechseln, „Sperren“ oder eine Minute im Hintergrund sperrt wieder.
 */
import { makeSecret } from './cipher';
import { keep } from './keep';

export interface Pin { salt: string; hash: string; rounds: number; changed: number }
/** Abgeschaltet bleibt als Vermerk stehen, damit das Abschalten im Abgleich auf die anderen Geräte kommt */
export interface PinOff { off: true; changed: number; /** „PIN vergessen“ ohne Abgleich: ohne Prüfung entfernt – bleibt sichtbar, bis eine neue PIN gesetzt ist */ reset?: true }
export type PinSet = Pin | PinOff;
export const PIN_MIN = 4;
export const PIN_MAX = 8;
const ROUNDS = 100_000;
/** Nach so langer Zeit im Hintergrund sind die Workbooks wieder gesperrt */
export const AWAY_MS = 60_000;

export const pinOk = (t: string): boolean => t.length >= PIN_MIN && t.length <= PIN_MAX && /^\d+$/.test(t);
export const hasPin = (p: { pin?: PinSet }): p is { pin: Pin } => !!p.pin && !('off' in p.pin);
export async function makePin(code: string, at = Date.now()): Promise<Pin> { const s = await makeSecret(code, undefined, ROUNDS); return { salt: s.salt, hash: s.key, rounds: s.rounds, changed: at }; }
export const offPin = (at = Date.now(), reset = false): PinOff => ({ off: true, changed: at, ...(reset ? { reset: true as const } : {}) });
export async function checkPin(pin: Pin, code: string): Promise<boolean> {
  if (!pinOk(code)) return false;
  const k = (await makeSecret(code, pin.salt, pin.rounds)).key;
  let d = k.length ^ pin.hash.length; for (let i = 0; i < Math.min(k.length, pin.hash.length); i++) d |= k.charCodeAt(i) ^ pin.hash.charCodeAt(i);
  return d === 0;
}
export function cleanPin(x: unknown): PinSet | undefined {
  const p = x as Partial<Pin & PinOff> | null;
  if (!p || typeof p !== 'object') return undefined;
  const changed = Number(p.changed) || 0;
  if (p.off === true) return { off: true, changed, ...(p.reset === true ? { reset: true as const } : {}) };
  return typeof p.salt === 'string' && typeof p.hash === 'string' && p.hash.length > 20 ? { salt: p.salt, hash: p.hash, rounds: Number(p.rounds) || ROUNDS, changed } : undefined;
}
/** Abgleich: die zuletzt geänderte Einstellung gilt (auch Abschalten) */
export const mergePin = (a: PinSet, b: PinSet): PinSet => (b.changed > a.changed ? b : a);

// ---------------------------------------------------------------- entsperrt (je Gerät, nur im Arbeitsspeicher)
const open = new Set<string>();
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
export const subPin = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
export const isOpen = (pid: string): boolean => open.has(pid);
export const openUp = (pid: string) => { open.add(pid); tell(); };
export const shutAll = () => { if (!open.size) return; open.clear(); tell(); };
/** Gesperrt: PIN gesetzt und auf diesem Gerät nicht entsperrt */
export const shut = (p: { id: string; pin?: PinSet }): boolean => hasPin(p) && !open.has(p.id);

// ---------------------------------------------------------------- falsche Versuche (je Gerät, nie im Abgleich oder in einer Datei)
const TRIES = 'esource.zen.pin.v1';
type Tries = Record<string, { fails: number; until: number }>;
const readTries = (): Tries => { try { return JSON.parse(keep.get(TRIES) ?? '{}') as Tries; } catch { return {}; } };
const writeTries = (t: Tries) => { try { keep.set(TRIES, JSON.stringify(t)); } catch { /* ohne Speicher zählt nur diese Sitzung */ } };
/** Nach 5 falschen Versuchen 30 Sekunden warten, danach jeweils doppelt so lange, höchstens 15 Minuten */
export const waitAfter = (fails: number): number => (fails < 5 ? 0 : Math.min(30_000 * 2 ** (fails - 5), 900_000));
export const waitLeft = (pid: string, at = Date.now()): number => Math.max(0, (readTries()[pid]?.until ?? 0) - at);
export function failed(pid: string, at = Date.now()): number { const t = readTries(); const fails = (t[pid]?.fails ?? 0) + 1; t[pid] = { fails, until: at + waitAfter(fails) }; writeTries(t); return waitAfter(fails); }
export function passed(pid: string) { const t = readTries(); if (!t[pid]) return; delete t[pid]; writeTries(t); }
