/**
 * V207 (F-38 Rest): Vorschläge beim Speichern einer Source – Titel, Symbol und Kategorie – und Hinweis auf
 * eine Source mit derselben Adresse. Reine Logik; die Oberfläche steht im Source-Editor (Bookmarks.tsx).
 * Siehe sourceSuggest.test.ts.
 */
import { NO_CATEGORY, sameUrl } from './bookmarks';
import { type CategorySuggestion, suggestCategory } from './category';
import { pageTitle } from './noteSources';
import type { Bookmark, Workspace } from './types';
import { hostOf, normalizeUrl } from './workspace';

/** Titel ohne eigene Aussage: leer, die Adresse selbst oder nur der Host. */
export function weakTitle(title: string, url: string): boolean {
  const t = title.trim().toLowerCase();
  if (!t) return true;
  const u = url.trim().toLowerCase();
  if (t === u || t === normalizeUrl(u).toLowerCase()) return true;
  const host = hostOf(normalizeUrl(url));
  if (host && (t === host || t === `www.${host}`)) return true;
  // A525: abgeschnittener Host wie „.com“ aus einem Import
  if (host && t.startsWith('.') && host.endsWith(t)) return true;
  return /^(https?:\/\/|www\.)\S+$/.test(t);
}

/** Titel aus der Adresse („Hamburg · de.wikipedia.org“), erster Buchstabe groß; leer bei ungültiger Adresse. */
export function titleFromUrl(url: string): string {
  if (!url.trim()) return '';
  if (!hostOf(normalizeUrl(url))) return '';
  const t = pageTitle(url);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Vorschlag für den Titel – nur, wenn der jetzige Titel nichts sagt und der Vorschlag anders lautet. */
export function suggestTitle(title: string, url: string): string | null {
  if (!weakTitle(title, url)) return null;
  const s = titleFromUrl(url);
  return s && s !== title.trim() ? s : null;
}

/** Andere Source mit derselben Adresse (doppelte Sources schon beim Speichern erkennen). */
export function sameAddress(ws: Workspace, url: string, selfId: string): Bookmark | undefined {
  if (!url.trim()) return undefined;
  return ws.bookmarks.find((b) => b.id !== selfId && sameUrl(b.url, url));
}

/** Vorschlag für die Kategorie – nur, solange „Ohne Kategorie“ gewählt ist (eine eigene Wahl bleibt). */
export function suggestSourceCategory(ws: Workspace, url: string, category: string): CategorySuggestion | null {
  if (category !== NO_CATEGORY || !url.trim()) return null;
  const s = suggestCategory(ws, normalizeUrl(url));
  return s && s.name ? s : null;
}

export interface SourceSuggestions {
  title: string | null;
  category: CategorySuggestion | null;
  /** Host, dessen Zeichen (Favicon bzw. Anfangsbuchstabe) die Source bekommt; leer ohne gültige Adresse. */
  symbol: string;
  same?: Bookmark;
}

export function sourceSuggestions(ws: Workspace, draft: { id: string; title: string; url: string; category: string }): SourceSuggestions {
  return {
    title: suggestTitle(draft.title, draft.url),
    category: suggestSourceCategory(ws, draft.url, draft.category),
    symbol: draft.url.trim() ? hostOf(normalizeUrl(draft.url)) : '',
    same: sameAddress(ws, draft.url, draft.id),
  };
}
