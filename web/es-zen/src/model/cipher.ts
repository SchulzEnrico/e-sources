/**
 * A356 (F-282, G3): Verschlüsselung für den Abgleich. Aus dem Kennwort entsteht mit PBKDF2 (SHA-256, 600.000 Runden) ein
 * Schlüssel für AES-GCM (256 Bit). Im Gist stehen nur Salz, Zufallswert und Zeichensalat. Das Kennwort selbst wird nirgends
 * gespeichert; auf dem eigenen Gerät bleibt der daraus berechnete Schlüssel.
 */
const ROUNDS = 600_000;
export interface Box { app: 'es-zen'; v: number; salt: string; iv: string; rounds: number; zip?: true; /** wann gesendet (ISO) */ saved: string; /** Fassung des Gists, auf der dieser Stand aufbaut */ from: string; data: string }
export interface Secret { key: string; salt: string; rounds: number }

export const b64 = (b: Uint8Array): string => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const unb64 = (t: string): Uint8Array<ArrayBuffer> => { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export async function makeSecret(password: string, salt = b64(random(16)), rounds = ROUNDS): Promise<Secret> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: rounds }, base, 256);
  return { key: b64(new Uint8Array(bits)), salt, rounds };
}
const aes = (s: Secret) => crypto.subtle.importKey('raw', unb64(s.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function pipe(b: Uint8Array<ArrayBuffer>, via: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(via as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>)).arrayBuffer()); }
const canZip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function seal(s: Secret, text: string, meta: { saved: string; from: string }): Promise<Box> {
  const iv = random(12); const zip = canZip();
  const plain = new TextEncoder().encode(text); const body = zip ? await pipe(plain, new CompressionStream('gzip')) : plain;
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(s), body));
  return { app: 'es-zen', v: 1, salt: s.salt, rounds: s.rounds, iv: b64(iv), ...(zip ? { zip: true as const } : {}), ...meta, data: b64(data) };
}
/** Falsches Kennwort oder beschädigter Inhalt → null */
export async function unseal(s: Secret, box: Box): Promise<string | null> {
  try {
    const body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await aes(s), unb64(box.data)));
    return new TextDecoder().decode(box.zip ? await pipe(body, new DecompressionStream('gzip')) : body);
  } catch { return null; }
}
export function readBox(text: string): Box | null {
  try { const x = JSON.parse(text) as Partial<Box>; return x?.app === 'es-zen' && typeof x.data === 'string' && typeof x.salt === 'string' && typeof x.iv === 'string' ? ({ ...x, rounds: Number(x.rounds) || ROUNDS, v: Number(x.v) || 1, saved: String(x.saved ?? ''), from: String(x.from ?? '') } as Box) : null; } catch { return null; }
}
