/**
 * F-180: Sortierhilfe. Sources ohne Kategorie werden nach Domain gebündelt; jede Gruppe bekommt
 * einen Vorschlag, damit eine Entscheidung viele Sources auf einmal einsortiert:
 * 1. Stehen andere Sources derselben Domain schon in einer Kategorie, gilt diese (lernt aus der Library).
 * 2. Sonst ein Vorschlag für bekannte Seiten (youtube.com → Video …).
 * V224 (Doc V224, Option B): Vor allem anderen gilt deine Zuordnung „Seite → Kategorie“ (dieselbe wie in den Regeln,
 * F-163/F-164); jedes Einsortieren merkt sie sich. Die eingebauten Namen lassen sich umbenennen oder abschalten.
 */
import { addCategory, categoryByName, NO_CATEGORY } from './bookmarks';
import type { Bookmark, Workspace } from './types';
import { hostOf } from './workspace';
import { SORT_KNOWN_TEXT } from './terms';

/** Bekannte Domains → Kategorie. Schlüssel ohne „www.“; Subdomains zählen mit (de.wikipedia.org). */
const KNOWN: Record<string, string[]> = {
  Video: ['youtube.com', 'youtu.be', 'vimeo.com', 'twitch.tv', 'netflix.com', 'disneyplus.com', 'primevideo.com', 'ardmediathek.de', 'zdf.de', 'dailymotion.com'],
  Musik: ['spotify.com', 'soundcloud.com', 'deezer.com', 'bandcamp.com', 'music.apple.com'],
  Entwicklung: ['github.com', 'gitlab.com', 'bitbucket.org', 'stackoverflow.com', 'developer.mozilla.org', 'npmjs.com', 'react.dev', 'vitejs.dev', 'typescriptlang.org', 'docs.python.org', 'w3schools.com', 'codepen.io', 'dev.to', 'vercel.com', 'netlify.com'],
  Jobs: ['stepstone.de', 'indeed.com', 'de.indeed.com', 'arbeitsagentur.de', 'monster.de', 'stellenanzeigen.de', 'kununu.com', 'glassdoor.de'],
  Netzwerk: ['linkedin.com', 'xing.com', 'facebook.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'threads.net', 'bsky.app', 'mastodon.social', 'tiktok.com', 'pinterest.com'],
  Nachrichten: ['spiegel.de', 'zeit.de', 'tagesschau.de', 'faz.net', 'sueddeutsche.de', 'welt.de', 'ndr.de', 'abendblatt.de', 'heise.de', 'golem.de', 't3n.de', 'bbc.com', 'nytimes.com', 'theguardian.com'],
  Einkaufen: ['amazon.de', 'amazon.com', 'ebay.de', 'otto.de', 'zalando.de', 'idealo.de', 'kleinanzeigen.de', 'etsy.com', 'mediamarkt.de'],
  Wissen: ['wikipedia.org', 'wikimedia.org', 'duden.de', 'dict.cc', 'leo.org', 'deepl.com', 'britannica.com'],
  Reisen: ['booking.com', 'airbnb.de', 'airbnb.com', 'bahn.de', 'check24.de', 'tripadvisor.de', 'maps.google.com'],
  'Mail & Kalender': ['mail.google.com', 'gmail.com', 'calendar.google.com', 'outlook.live.com', 'outlook.office.com', 'web.de', 'gmx.net', 'proton.me'],
  'KI-Werkzeuge': ['claude.ai', 'chatgpt.com', 'chat.openai.com', 'gemini.google.com', 'perplexity.ai'],
};

/** V224: die eingebauten Vorschlags-Kategorien in fester Reihenfolge. */
export const KNOWN_NAMES: readonly string[] = Object.keys(KNOWN);
/** V224: Seiten einer eingebauten Kategorie (für die Liste „Eingebaute Vorschläge“). */
export const knownSites = (name: string): readonly string[] => KNOWN[name] ?? [];

/** V242 (NF-04): angezeigter Name einer eingebauten Kategorie in der Sprache der Oberfläche (Schlüssel bleibt deutsch). */
export const knownLabel = (builtin: string): string => SORT_KNOWN_TEXT[builtin] ?? builtin;

/** V224: Name, unter dem eine eingebaute Kategorie vorgeschlagen wird; null = nie vorschlagen. */
export function knownName(ws: Workspace, builtin: string): string | null {
  const own = ws.sortRename?.[builtin];
  if (own === undefined) return knownLabel(builtin);
  return own.trim() || null;
}

/** V224: eigener Name für eine eingebaute Kategorie setzen; undefined = wieder der eingebaute, '' = nie vorschlagen. */
export function setSortRename(ws: Workspace, builtin: string, name: string | undefined): Workspace {
  if (!(builtin in KNOWN)) return ws;
  const v = name === undefined ? undefined : name.trim();
  const cur = ws.sortRename?.[builtin];
  const same = (x: string | undefined) => x === builtin || x === knownLabel(builtin);
  if (cur === v || (v !== undefined && same(v) && cur === undefined)) return ws;
  const { [builtin]: _old, ...others } = ws.sortRename ?? {};
  const next = v === undefined || same(v) ? others : { ...others, [builtin]: v };
  const { sortRename: _s, ...rest } = ws;
  return Object.keys(next).length ? { ...rest, sortRename: next } : rest;
}

/** V224: gespeicherte Umbenennungen prüfen (nur bekannte Schlüssel, nur Texte, höchstens 60 Zeichen). */
export function cleanSortRename(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (k in KNOWN && typeof v === 'string') out[k] = v.trim().slice(0, 60);
  return Object.keys(out).length ? out : undefined;
}

/** V224: Vorschlag aus der eingebauten Liste unter deinem Namen; null = keiner oder abgeschaltet. */
export const knownSuggestion = (ws: Workspace, domain: string): string | null => {
  const k = knownCategory(domain);
  return k ? knownName(ws, k) : null;
};

/**
 * V224 (SN5): deine Zuordnung „Seite → Kategorie“ für eine Domain – auch für Unterseiten (github.com gilt für
 * gist.github.com), die genauere geht vor; ausgeschaltete Regeln zählen nicht. Gibt den Kategorie-Namen,
 * '' = „ohne Kategorie“ gewählt, undefined = keine Zuordnung.
 */
export function siteRuleName(ws: Workspace, domain: string): string | undefined {
  const map = ws.siteCategory;
  if (!map) return undefined;
  const keys = Object.keys(map)
    .filter((k) => (domain === k || domain.endsWith(`.${k}`)) && !ws.rulesOff?.includes(`site:${k}`))
    .sort((a, b) => b.length - a.length);
  for (const k of keys) {
    const id = map[k];
    if (id === NO_CATEGORY) return '';
    const c = ws.categories.find((x) => x.id === id);
    if (c) return c.name;
  }
  return undefined;
}

/** Domain ohne „www.“, klein. */
export const domainOf = (url: string) => (hostOf(url) || url).toLowerCase().replace(/^www\./, '');

/** Vorschlag aus der eingebauten Liste (auch für Subdomains). */
export function knownCategory(domain: string): string | null {
  for (const [cat, list] of Object.entries(KNOWN)) if (list.some((d) => domain === d || domain.endsWith(`.${d}`))) return cat;
  return null;
}

export interface SortGroup {
  domain: string;
  items: Bookmark[];
  /** Vorgeschlagener Kategorie-Name, null = kein Vorschlag. */
  suggestion: string | null;
  /** true = Vorschlag stammt aus der eigenen Library (andere Sources dieser Domain). */
  learned: boolean;
  /** V224: Herkunft – deine Zuordnung, deine Library oder die eingebaute Liste (unter deinem Namen). */
  from: 'site' | 'library' | 'known' | null;
}

const isLoose = (ws: Workspace, b: Bookmark) => !ws.categories.some((c) => c.id === b.category);

/** Wie viele Sources ohne Kategorie es gibt. */
export const looseCount = (ws: Workspace) => ws.bookmarks.reduce((n, b) => n + (isLoose(ws, b) ? 1 : 0), 0);

/** Gruppen der Sources ohne Kategorie: mit Vorschlag zuerst, dann nach Größe, dann A–Z. */
export function sortGroups(ws: Workspace): SortGroup[] {
  const by = new Map<string, Bookmark[]>();
  for (const b of ws.bookmarks) {
    if (!isLoose(ws, b)) continue;
    const d = domainOf(b.url);
    by.set(d, [...(by.get(d) ?? []), b]);
  }
  const out: SortGroup[] = [];
  for (const [domain, items] of by) {
    // 1. aus der Library lernen: häufigste Kategorie anderer Sources dieser Domain
    const count = new Map<string, number>();
    for (const b of ws.bookmarks) if (!isLoose(ws, b) && domainOf(b.url) === domain) count.set(b.category, (count.get(b.category) ?? 0) + 1);
    const best = [...count].sort((a, b) => b[1] - a[1])[0];
    const learned = best ? ws.categories.find((c) => c.id === best[0])?.name ?? null : null;
    // V224: deine Zuordnung zuerst ('' = bewusst „ohne Kategorie“ → kein Vorschlag), dann Library, dann eingebaut
    const site = siteRuleName(ws, domain);
    if (site !== undefined) {
      out.push({ domain, items, suggestion: site || null, learned: false, from: site ? 'site' : null });
      continue;
    }
    const known = learned ? null : knownSuggestion(ws, domain);
    out.push({ domain, items, suggestion: learned ?? known, learned: !!learned, from: learned ? 'library' : known ? 'known' : null });
  }
  return out.sort((a, b) => Number(!a.suggestion) - Number(!b.suggestion) || b.items.length - a.items.length || a.domain.localeCompare(b.domain));
}

/**
 * Sources in eine Kategorie (per Name) einsortieren; gibt es sie noch nicht, wird sie angelegt.
 * Sie kommen ans Ende der Kategorie, in ihrer bisherigen Reihenfolge.
 */
export function sortInto(ws: Workspace, ids: string[], name: string, makeId: () => string): Workspace {
  const n = name.trim();
  if (!n || !ids.length) return ws;
  let next = categoryByName(ws, n) ? ws : addCategory(ws, makeId(), n);
  const cat = categoryByName(next, n)!.id;
  const set = new Set(ids);
  const moved = next.bookmarks.filter((b) => set.has(b.id)).map((b) => ({ ...b, category: cat }));
  next = { ...next, bookmarks: [...next.bookmarks.filter((b) => !set.has(b.id)), ...moved] };
  // V224 (SN2): merken – Seite → Kategorie; beim nächsten Import schlägt die Sortierhilfe das vor
  const domains = new Set(moved.map((b) => domainOf(b.url)).filter((d) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) || d === 'localhost'));
  if (domains.size) {
    const siteCategory = { ...next.siteCategory };
    for (const d of domains) siteCategory[d] = cat;
    next = { ...next, siteCategory };
  }
  return next;
}

/** Alle Vorschläge auf einmal übernehmen; Gruppen ohne Vorschlag bleiben, wie sie sind. */
export function sortAll(ws: Workspace, makeId: () => string): Workspace {
  let next = ws;
  for (const g of sortGroups(ws)) if (g.suggestion) next = sortInto(next, g.items.map((b) => b.id), g.suggestion, makeId);
  return next;
}

/** V223 (Enrico 23:11: „Es wäre schöner, wenn er beim Tippen Vorschläge der Kategorien macht“): Vorschläge fürs Feld. */
export interface CategoryHint {
  name: string;
  /** steht schon in der Library (sonst bekannte Kategorie oder in einer anderen Gruppe eingetippt) */
  mine: boolean;
}
export const HINTS_MAX = 8;
/**
 * Kategorien, die zum Getippten passen: eigene der Library zuerst, dann die bekannten (Video, Entwicklung …), dann in
 * anderen Gruppen eingetippte. Wortanfang vor Treffer mitten im Wort; Groß-/Kleinschreibung egal; ohne Eingabe alle.
 */
export function categoryHints(ws: Workspace, typed: string, extra: readonly string[] = []): CategoryHint[] {
  const seen = new Set<string>();
  const pool: CategoryHint[] = [];
  const add = (name: string, mine: boolean) => {
    const n = name.trim();
    const k = n.toLowerCase();
    if (!n || seen.has(k)) return;
    seen.add(k);
    pool.push({ name: n, mine });
  };
  for (const c of ws.categories) add(c.name, true);
  for (const k of KNOWN_NAMES) {
    const n = knownName(ws, k);
    if (n) add(n, false);
  }
  for (const e of extra) add(e, false);
  const q = typed.trim().toLowerCase();
  if (!q) return pool.slice(0, HINTS_MAX);
  const words = (n: string) => n.toLowerCase().split(/[\s&/-]+/);
  const start = pool.filter((h) => h.name.toLowerCase().startsWith(q) || words(h.name).some((w) => w.startsWith(q)));
  const inner = pool.filter((h) => !start.includes(h) && h.name.toLowerCase().includes(q));
  return [...start, ...inner].slice(0, HINTS_MAX);
}
