/**
 * NF-04 (Doc V231 „Englisch als zweite Sprache“, Option B): Sprache der Oberfläche.
 * - Gilt je Gerät wie Darstellung und Akzentfarbe (EN3); erste Wahl nach der Sprache des Geräts, sonst Deutsch.
 * - Eigene Inhalte (Notizen, Projekte, Namen) werden nie übersetzt (EN4).
 * - Englisch liegt als zweite Wortliste (terms.en.ts) über der deutschen (terms.ts); fehlt dort ein Text,
 *   erscheint der deutsche (EN8) – missingTexts() findet solche Lücken für den Test.
 * - Prüfen ohne Speichern: ?lang=en bzw. ?lang=de in der Adresse. Im Testmodus (?test=voll) gilt die Wahl
 *   nur für diese Sitzung (sessionStorage) – Enricos eigene Einstellung bleibt unberührt.
 * - Ein Wechsel lädt die Seite neu, damit alle Texte (auch die beim Start gerechneten) die neue Sprache haben.
 */
import { asGuest } from './guestMode';

export type UiLang = 'de' | 'en';
export const UI_LANGS: readonly UiLang[] = ['de', 'en'];
export const LANG_KEY = 'esource.lang';

const params = (): URLSearchParams | null => {
  try {
    return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  } catch {
    return null;
  }
};
const isProbe = (): boolean => {
  const t = params()?.get('test');
  return t === 'voll' || t === 'slot';
};
const store = (): Storage | null => {
  try {
    if (typeof window === 'undefined') return null;
    return isProbe() ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
};
const valid = (v: unknown): v is UiLang => v === 'de' || v === 'en';

/** Sprache des Geräts: Englisch, wenn der Browser Englisch an erster Stelle meldet, sonst Deutsch. */
export function deviceLang(langs: readonly string[] | undefined): UiLang {
  const first = (langs ?? []).find((l) => typeof l === 'string' && l.length > 0);
  return first && first.toLowerCase().startsWith('en') ? 'en' : 'de';
}

let cached: UiLang | null = null;
/** Sprache dieser Seite – fest ab dem Start, ein Wechsel lädt neu. */
export function uiLang(): UiLang {
  if (cached) return cached;
  const p = params()?.get('lang');
  let v: UiLang;
  if (valid(p)) v = p;
  else {
    let saved: string | null = null;
    try {
      saved = store()?.getItem(LANG_KEY) ?? null;
    } catch {
      saved = null;
    }
    // V232: ohne Browserfenster (Tests unter Node – Node meldet seit v21 navigator.language „en-US“) immer Deutsch
    const browser = typeof window !== 'undefined' && typeof navigator !== 'undefined';
    v = valid(saved) ? saved : deviceLang(browser ? navigator.languages ?? [navigator.language] : undefined);
  }
  cached = v;
  return v;
}
export const isEnglish = (): boolean => uiLang() === 'en';

/** Sprache merken und neu laden; ?lang in der Adresse fällt dabei weg, damit die Wahl gilt. */
export function setUiLang(l: UiLang): void {
  try {
    store()?.setItem(LANG_KEY, l);
  } catch {
    // ohne Speicher: gilt nur für diese Seite
  }
  try {
    const url = new URL(window.location.href);
    // A482 (F-285): Als Gast merkt sich der Browser nichts, darum steht die Wahl in der Adresse
    if (asGuest()) url.searchParams.set('lang', l);
    else url.searchParams.delete('lang');
    window.location.replace(url.toString());
  } catch {
    // ohne Fenster (Test): nichts
  }
}

/** Für BCP-47-Angaben (Intl, toLocale…, lang-Attribut): Deutsch = de-DE, Englisch = en-GB (EN6). */
export const LOCALE: Record<UiLang, string> = { de: 'de-DE', en: 'en-GB' };
export const uiLocale = (): string => LOCALE[uiLang()];

const plain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/**
 * Legt die englische Wortliste über die deutsche: Gruppen und Untergruppen werden Feld für Feld ersetzt,
 * Felder ohne Übersetzung bleiben deutsch. Listen (Arrays) und Funktionen werden als Ganzes ersetzt.
 * Gibt die Zahl der ersetzten Felder zurück.
 */
export function overlay(base: Record<string, unknown>, over: Record<string, unknown>): number {
  let n = 0;
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined || !(k in base)) continue;
    const cur = base[k];
    if (plain(cur) && plain(v)) n += overlay(cur, v);
    else {
      base[k] = v;
      n += 1;
    }
  }
  return n;
}

/** Felder der deutschen Liste ohne englische Übersetzung, als Pfade („WIDTH_TEXT.names.auto“). */
export function missingTexts(base: Record<string, unknown>, over: Record<string, unknown> | undefined, path = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(base)) {
    const p = path ? `${path}.${k}` : k;
    const o = over?.[k];
    if (plain(v)) out.push(...missingTexts(v, plain(o) ? o : undefined, p));
    else if (o === undefined && (typeof v === 'string' || typeof v === 'function' || Array.isArray(v))) out.push(p);
  }
  return out;
}

/** Felder der englischen Liste, die es deutsch nicht (mehr) gibt – Tippfehler oder Altlasten. */
export function strayTexts(base: Record<string, unknown>, over: Record<string, unknown>, path = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(over)) {
    const p = path ? `${path}.${k}` : k;
    if (!(k in base)) out.push(p);
    else if (plain(v) && plain(base[k])) out.push(...strayTexts(base[k] as Record<string, unknown>, v, p));
  }
  return out;
}
