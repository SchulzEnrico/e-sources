/**
 * A445 (F-282): „Endgültig löschen“ heißt endgültig. Neben dem Profil selbst liegen auf dem Gerät noch Dinge, die dazugehören:
 * angefangene Notizen, Nährwert-Berechnungen und Trainings, der „Stand davor“, die Antworten „So lassen“ und die Rückgängig-Sicherung des
 * Abgleichs (ein ganzes Profil samt Medikamenten). Wer einen weiteren Speicherort je Profil baut, trägt ihn hier ein.
 */
import { keep } from './keep';

const DRAFTS = 'esource.zen.draft.v1';
const LEFT = 'esource.zen.tidyleft.v1';
/** A450: angefangene Trainings (trainRun.ts) */
const TRAIN = 'esource.zen.training.v1';
/** Speicherorte, die genau ein Profil nennen (`pid`) */
const ONE = ['esource.zen.tidy.v1', 'esource.zen.sync.backup'];

/** A446: Merker „schon gesichert“ und „schon gefragt“ (safe.ts), je Profil ein eigener Schlüssel */
const SAFE = /^es-zen:(?:gesichert|gefragt):(.+)$/;

const read = (k: string): Record<string, unknown> | null => { try { const x = JSON.parse(keep.get(k) ?? 'null') as unknown; return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null; } catch { return null; } };
const only = (k: string, ok: (key: string) => boolean): void => {
  const x = read(k); if (!x) return; const l = Object.entries(x); const rest = l.filter(([key]) => ok(key)); if (rest.length === l.length) return;
  try { if (rest.length) keep.set(k, JSON.stringify(Object.fromEntries(rest))); else keep.remove(k); } catch { /* beim nächsten Start noch einmal */ }
};
const clear = (gone: (pid: string) => boolean): void => {
  only(DRAFTS, (k) => { const m = /^(?:n|calc):([^:]+)/.exec(k); return !m || !gone(m[1]!); });
  only(LEFT, (pid) => !gone(pid)); only(TRAIN, (pid) => !gone(pid));
  for (const k of ONE) { const pid = read(k)?.pid; if (typeof pid === 'string' && gone(pid)) keep.remove(k); }
  try { for (const k of keep.keys()) { const m = SAFE.exec(k); if (m && gone(m[1]!)) keep.remove(k); } } catch { /* beim nächsten Start noch einmal */ }
};
/** Beim Löschen eines Profils */
export const forgetProfile = (pid: string): void => clear((x) => x === pid);
/** Beim Start: Reste von Profilen, die es nicht mehr gibt. Ohne Profile geschieht nichts – dann war der Stand vielleicht nur nicht lesbar. */
export const sweepOld = (pids: readonly string[]): void => { if (pids.length) clear((x) => !pids.includes(x)); };
