/**
 * F-179: Persönlicher Empfang mit lokalem Profil – ohne Login und ohne Server (Vorstufe zu Konten,
 * Ausbaustufe 4). Das Profil liegt in der Arbeitsfläche (kommt mit in „Desks exportieren“); welches
 * Portal zuletzt offen war, merkt sich jeder Desk nur im Browser. Im Testmodus wird nichts gespeichert.
 */
import { COLOR_NAME_TEXT } from './terms';
import type { Workspace } from './types';
import { type Welcome, isDefaultWelcome, parseWelcome, standardGreeting } from './welcome';

export interface Profile {
  /** frei, auch leer */
  name: string;
  /** Kennfarbe: Index in PROFILE_COLORS */
  color: number;
  /** V305 (Enrico 11:08 „mehr Farben … mit Farbmischer“): frei gemischte Kennfarbe (#rrggbb) – geht vor `color` */
  hex?: string;
  /** V305 (Enrico 11:08 „richtige Profilbilder“): Bild als data-URL, verkleinert auf PHOTO_PX (siehe photo.ts) */
  photo?: string;
  /** Begrüßung beim Start zeigen */
  greet: boolean;
  /** F-205: Wahl der Begrüßung (fehlt = Standard nach Tageszeit) */
  welcome?: Welcome;
}

/** Kennfarben – kräftig genug für weiße Initialen (Kontrast ≥ 4,5:1). */
export const PROFILE_COLORS: { name: string; hex: string }[] = [
  { name: COLOR_NAME_TEXT.profile[0], hex: '#1d5fd1' },
  { name: COLOR_NAME_TEXT.profile[1], hex: '#0b6e75' },
  { name: COLOR_NAME_TEXT.profile[2], hex: '#237a3b' },
  { name: COLOR_NAME_TEXT.profile[3], hex: '#5d6b12' },
  { name: COLOR_NAME_TEXT.profile[4], hex: '#b34a00' },
  { name: COLOR_NAME_TEXT.profile[5], hex: '#c22a2a' },
  { name: COLOR_NAME_TEXT.profile[6], hex: '#a3245f' },
  { name: COLOR_NAME_TEXT.profile[7], hex: '#6b3fc4' },
];

export const PROFILE_DEFAULT: Profile = { name: '', color: 0, greet: true };
export const NAME_MAX = 40;

export const profileOf = (ws: Workspace): Profile => ws.profile ?? PROFILE_DEFAULT;

/** Aus gespeicherten oder importierten Daten; Unbrauchbares fällt auf die Voreinstellung. */
export function parseProfile(data: unknown): Profile | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const d = data as Record<string, unknown>;
  const name = typeof d.name === 'string' ? cleanName(d.name) : '';
  const c = typeof d.color === 'number' && Number.isInteger(d.color) && d.color >= 0 && d.color < PROFILE_COLORS.length ? d.color : 0;
  const welcome = parseWelcome(d.welcome);
  const hex = cleanHex(d.hex);
  const photo = cleanPhoto(d.photo);
  return { name, color: c, greet: d.greet !== false, ...(hex ? { hex } : {}), ...(photo ? { photo } : {}), ...(welcome && !isDefaultWelcome(welcome) ? { welcome } : {}) };
}

// ---------------------------------------------------------------- V305: freie Kennfarbe und Profilbild

/** Gültige freie Farbe (#rrggbb, klein geschrieben) oder undefined. */
export const cleanHex = (v: unknown): string | undefined => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : undefined);
/** Höchstens so lang darf ein Profilbild sein (96 × 96 JPEG liegt bei 3–8 KB). */
export const PHOTO_MAX = 60_000;
/** Gültiges Profilbild (data-URL JPEG/PNG/WebP, nicht zu groß) oder undefined. */
export const cleanPhoto = (v: unknown): string | undefined =>
  typeof v === 'string' && v.length <= PHOTO_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : undefined;
/** Kennfarbe als #rrggbb: freie Farbe vor Index; ohne beides der Ersatz-Index. */
export const kennHex = (o: { color?: number; hex?: string } | undefined, fallback = 0): string =>
  cleanHex(o?.hex) ?? PROFILE_COLORS[o?.color ?? fallback]?.hex ?? PROFILE_COLORS[fallback % PROFILE_COLORS.length].hex;
const lum = (hex: string): number => {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
/** Schrift auf der Kennfarbe: Weiß, außer Schwarz liest sich besser (helle frei gemischte Farben) – NF Kontrast. */
export const inkOn = (hex: string): '#ffffff' | '#000000' => {
  const l = lum(hex);
  // reines Schwarz: so erreicht jede Farbe mindestens 4,58 : 1 (mit Fast-Schwarz lag Mittelgrau knapp darunter)
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? '#ffffff' : '#000000';
};
/** Kontrastverhältnis Schrift : Kennfarbe (für Tests und den Hinweis im Farbmischer). */
export const inkContrast = (hex: string): number => {
  const l = lum(hex);
  const k = lum(inkOn(hex));
  return (Math.max(l, k) + 0.05) / (Math.min(l, k) + 0.05);
};

/** Leerzeichen zusammenziehen, Länge begrenzen. */
export const cleanName = (s: string): string => s.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

/** Profil ändern; ein Profil ganz ohne Abweichung von der Voreinstellung fällt weg. */
export function setProfile(ws: Workspace, change: Partial<Profile>): Workspace {
  const next: Profile = { ...profileOf(ws), ...change };
  next.name = cleanName(next.name);
  if (next.welcome && isDefaultWelcome(next.welcome)) delete next.welcome;
  if (!cleanHex(next.hex)) delete next.hex;
  if (!cleanPhoto(next.photo)) delete next.photo;
  const plain = !next.name && next.color === 0 && next.greet && !next.welcome && !next.hex && !next.photo;
  if (plain) {
    if (!ws.profile) return ws;
    const { profile: _drop, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
    return rest;
  }
  return { ...ws, profile: next };
}

/** Initialen: „Enrico Schulz“ → „ES“, „Enrico“ → „E“, leer → „“. */
export function initialsOf(name: string): string {
  // V117: Rolle nach „ – “, Klammern und Anreden (Fr., Hr., Dr., Frau, Herr) zählen nicht – „Fr. Stanczak – Leitung (CG)“ → „S“.
  const core = cleanName(name).split(/\s[–—-]\s/)[0].replace(/\([^)]*\)?/g, ' ');
  const parts = core.split(' ').filter((w) => /^\p{L}/u.test(w) && !/^(fr|hr|dr|prof|frau|herr)\.?$/i.test(w) && !/\.$/.test(w));
  if (!parts.length) return '';
  const first = [...parts[0]][0] ?? '';
  const last = parts.length > 1 ? ([...parts[parts.length - 1]][0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** Gruß je Tageszeit (Stunde 0–23): Morgen 5–9, Tag 9–17, Abend 17–23 Uhr, nachts „Hallo“ (Wunsch Enrico V43); mit Namen „Guten Abend, Enrico“. */
export function greetingFor(hour: number, name = ''): string {
  return standardGreeting(hour, cleanName(name));
}

// ---------------------------------------------------------------- Zuletzt offen (je Desk, nur Browser)

const LAST_KEY = 'esource.last.';

/** Zuletzt aktives Portal dieses Desks ('' = Haupt-Desk). */
export function loadLast(win: string): string | null {
  try {
    return localStorage.getItem(LAST_KEY + (win || 'main'));
  } catch {
    return null;
  }
}

export function saveLast(win: string, panelId: string): void {
  try {
    localStorage.setItem(LAST_KEY + (win || 'main'), panelId);
  } catch {
    // ohne Speicher: nichts zu merken
  }
}
