/**
 * A353 (F-282, Enrico 16:48): Gibt es in E-Sources schon ein Profil, übernimmt ES-zen Name, Avatar (Kennfarbe oder Bild),
 * Akzentfarbe und Hell/Dunkel daraus. Nur lesen, nur dieses – E-Sources liegt unter derselben Adresse im selben Browser.
 */
import { LOOK_DEFAULT, parseLook } from '../../../src/workspace/look';
import { parseProfile } from '../../../src/workspace/profile';
import type { Kenn, Look } from './data';
import { isGuest } from './keep';

export const ES_KEY = 'esource.workspace.v8';
export interface FromES { name: string; kenn: Kenn; accent: string; look: Look }
export function readES(raw: string | null): FromES | null {
  try {
    const ws = JSON.parse(raw ?? 'null') as { profile?: unknown; look?: unknown } | null;
    const p = parseProfile(ws?.profile);
    if (!p || (!p.name && !p.photo)) return null;
    const l = ws?.look ? parseLook(ws.look) : LOOK_DEFAULT;
    return { name: p.name, kenn: { color: p.color, ...(p.hex ? { hex: p.hex } : {}), ...(p.photo ? { photo: p.photo } : {}) }, accent: l.accent, look: l.theme === 'light' || l.theme === 'dark' ? l.theme : l.theme === 'system' ? 'auto' : 'dark' };
  } catch { return null; }
}
export const fromES = (): FromES | null => { if (isGuest()) return null; /* A376: am fremden Gerät nie das E-Sources-Profil des Besitzers */ try { return readES(localStorage.getItem(ES_KEY)); } catch { return null; } };
/** Dieselbe Person? „Enrico“ und „Enrico Schulz“ ja – für Profile, die vor dem Avatar angelegt wurden */
export const sameName = (a: string, b: string): boolean => { const f = (s: string) => s.trim().toLocaleLowerCase('de').split(/\s+/)[0] ?? ''; return !!f(a) && f(a) === f(b); };
