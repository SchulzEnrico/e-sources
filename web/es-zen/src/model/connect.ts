/**
 * A412 (Doc A412 V1–V8, Enrico 20.12. 11:25 „wir bauen das nach deinen Vorschlägen“): Neues Gerät per QR-Code oder Link verbinden.
 * Der Code trägt den Schlüssel von GitHub – verschlüsselt mit demselben aus dem Kennwort berechneten Schlüssel wie der Abgleich
 * (PBKDF2 + AES-GCM, cipher.ts) – und steht nur hinter „#verbinden=“: dieser Teil einer Adresse geht nie an einen Server.
 * Am neuen Gerät fehlt danach nur das Kennwort. Der Gast-QR-Code (`?gast`) wird nie als Code zum Verbinden genommen (V8).
 */
import { type Box, type Secret, makeSecret, seal, unseal } from './cipher';
import { GUEST_PARAM } from './guest';

export const CONNECT_KEY = 'verbinden';
/** V3: so lange bleibt der QR-Code sichtbar */
export const CONNECT_MS = 60_000;
export const GUEST_NOT_CONNECT = 'Das ist der QR-Code für Gäste. Zeig am anderen Gerät „Auf allen meinen Geräten“ › „QR-Code zum Verbinden zeigen“.';
export const NOT_CONNECT = 'Das ist kein Code zum Verbinden von ES-zen.';
export const WRONG_PASS = 'Das Kennwort passt nicht zu diesem Code. Es ist dasselbe wie auf dem anderen Gerät.';

const url64 = (t: string) => t.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const std64 = (t: string) => { const s = t.replace(/-/g, '+').replace(/_/g, '/'); return s + '='.repeat((4 - (s.length % 4)) % 4); };

/** Inhalt des Codes: Salz, Runden, Zufallswert und Zeichensalat – nie der Schlüssel im Klartext */
export async function sealToken(s: Secret, token: string): Promise<string> {
  const b = await seal(s, token, { saved: new Date().toISOString(), from: '' });
  return url64(btoa(JSON.stringify({ s: b.salt, r: b.rounds, i: b.iv, d: b.data, ...(b.zip ? { z: 1 } : {}) })));
}
export const linkOf = (payload: string, here = typeof location !== 'undefined' ? location.href : 'https://schulzenrico.github.io/e-sources/es-zen/'): string => {
  const u = new URL(here); u.search = ''; u.hash = `${CONNECT_KEY}=${payload}`; return u.toString();
};

export type Read = { kind: 'connect'; payload: string } | { kind: 'guest' } | { kind: 'other' };
/** Erkennt einen gescannten oder eingefügten Text. Gast-Adressen sind nie ein Code zum Verbinden. */
export function readConnect(text: string): Read {
  const t = text.trim();
  const m = /#verbinden=([A-Za-z0-9_-]{20,})/.exec(t) ?? (/^[A-Za-z0-9_-]{40,}$/.test(t) ? [t, t] : null);
  if (m) return { kind: 'connect', payload: m[1]! };
  try { const u = new URL(t); if (u.searchParams.has(GUEST_PARAM)) return { kind: 'guest' }; } catch { /* kein Link */ }
  return { kind: 'other' };
}
/** Schlüssel mit dem Kennwort wieder lesbar machen; falsches Kennwort oder kaputter Code → null */
export async function openToken(payload: string, password: string): Promise<string | null> {
  try {
    const x = JSON.parse(atob(std64(payload))) as { s?: string; r?: number; i?: string; d?: string; z?: number };
    if (!x.s || !x.i || !x.d) return null;
    const s = await makeSecret(password, x.s, Number(x.r) || undefined);
    const box: Box = { app: 'es-zen', v: 1, salt: x.s, rounds: s.rounds, iv: x.i, data: x.d, saved: '', from: '', ...(x.z ? { zip: true as const } : {}) };
    return await unseal(s, box);
  } catch { return null; }
}
/** Beim Öffnen einer Adresse mit „#verbinden=“: Code nehmen und aus der Adresszeile entfernen */
export function takeHash(): string | null {
  if (typeof location === 'undefined') return null;
  const r = readConnect(location.hash);
  if (r.kind !== 'connect') return null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* egal */ }
  return r.payload;
}
