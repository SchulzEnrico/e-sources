/**
 * F-168: Hinweis „Neue Version verfügbar“. Eine Startbildschirm-App auf iPhone/iPad lädt im
 * Hintergrund nicht neu. Darum fragt E-Sources beim Zurückkehren (visibilitychange, pageshow) und
 * in Abständen die kleine Datei version.json ab, die Vite beim Bauen schreibt. Steht dort eine
 * andere Build-Kennung als im laufenden Code, erscheint ein ruhiger Hinweis mit „Neu laden“.
 * Hier nur die reinen Regeln; Abfrage und Hinweis in useUpdate.ts bzw. components/UpdateNotice.tsx.
 */

/** Regelmäßig prüfen, solange die Seite sichtbar ist. */
export const CHECK_EVERY_MS = 30 * 60 * 1000;
/** Beim Zurückkehren höchstens einmal je Minute prüfen (schnelles Hin und Her). */
export const MIN_GAP_MS = 60 * 1000;

export type CheckReason = 'return' | 'timer';

/** Build-Kennung aus version.json lesen; alles Unbrauchbare → null. */
export function parseBuild(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = (raw as { build?: unknown }).build;
  return typeof b === 'string' && /^[\w.-]{1,64}$/.test(b) ? b : null;
}

/** Ist die gefundene Kennung eine andere als die laufende? Leere/unbekannte Werte zählen nie. */
export function isNewBuild(current: string, found: string | null): boolean {
  return !!current && !!found && found !== current;
}

/**
 * A488 (Enrico 24.12. 06:55 „Ich muss immer jedes Desk einzeln neu Laden“): Ein anderer Desk ist mit einer neueren Fassung
 * gestartet, also lädt dieser hier auch neu. Kennungen sind Bauzeiten, die spätere ist die neuere. `tried` = Fassung, für
 * die dieses Fenster schon einmal neu geladen hat: Kommt danach noch die alte aus einem Zwischenspeicher, bleibt es dabei.
 */
export function followBuild(current: string, found: unknown, tried: string | null): boolean {
  return typeof found === 'string' && !!buildTime(current) && !!buildTime(found) && found > current && found !== tried;
}

/** Ist eine Prüfung fällig? Beim Zurückkehren nach 1 Minute, sonst nach 30 Minuten. */
export function dueCheck(last: number, now: number, reason: CheckReason): boolean {
  return now - last >= (reason === 'return' ? MIN_GAP_MS : CHECK_EVERY_MS);
}

/** Adresse der Versionsdatei; der Zeitstempel umgeht Zwischenspeicher (auch auf iOS). */
export function versionUrl(base: string, now: number): string {
  return `${base.endsWith('/') ? base : `${base}/`}version.json?t=${now}`;
}

/** A471 (F-284): Build-Kennung (UTC, „20261222T151955“) als Ortszeit für den Tooltip an der Versionsnummer; Unlesbares → ''. */
export function buildTime(id: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?$/.exec(id);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
  const z = (n: number) => String(n).padStart(2, '0');
  return `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}, ${z(d.getHours())}:${z(d.getMinutes())}`;
}
