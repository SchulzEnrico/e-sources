/**
 * V208 (F-37 Rest): Wo eine Source aufgeht – je Source gemerkt.
 * Bisher galt nur die Wahl je Domain (F-43, `ws.embed`) bzw. die Liste bekannter Sperr-Seiten. Jetzt kann jede
 * Source eine eigene Wahl tragen: „Automatisch“ (wie die Domain), „Im Portal“ oder „Außerhalb“ (neuer Tab bzw.
 * neues Fenster wie im Launcher). Die eigene Wahl geht vor der Domain.
 */
import { REST_TEXT as R } from './terms';
import { sameUrlKey } from './bookmarks';
import type { Bookmark, Workspace } from './types';
import { showsPages } from './webPage';
import { hostOf, isBlocked } from './workspace';

export type SourceOpen = 'auto' | 'portal' | 'out';
export const SOURCE_OPENS: readonly SourceOpen[] = ['auto', 'portal', 'out'];

/** Wahl der Source; fehlt = automatisch. */
export const openOf = (b: Pick<Bookmark, 'open'>): SourceOpen => b.open ?? 'auto';

/** Source mit derselben Adresse (ohne Unterschied bei „/“ am Ende und Groß-/Kleinschreibung des Hosts). */
export function sourceAt(ws: Workspace, url: string): Bookmark | undefined {
  if (!url) return undefined;
  const key = sameUrlKey(url);
  return ws.bookmarks.find((b) => b.open && sameUrlKey(b.url) === key);
}

/** Wahl „Automatisch“ allein nach der Domain: geht die Seite außerhalb auf? */
/** A479 (F-80): In der Desktop-App ist keine Seite gesperrt, dort hat jede ihren eigenen kleinen Browser. */
export const autoOutside = (ws: Workspace, url: string): boolean => !showsPages() && isBlocked(ws, url);

/**
 * Geht die Adresse außerhalb auf (bzw. zeigt das Portal die Ersatzanzeige)? Zuerst die Wahl einer Source mit
 * dieser Adresse, sonst die Domain (F-43).
 */
export function opensOutside(ws: Workspace, url: string): boolean {
  const o = sourceAt(ws, url)?.open;
  if (o === 'out') return true;
  if (o === 'portal') return false;
  return autoOutside(ws, url);
}

/** Source mit neuer Wahl; „Automatisch“ entfernt das Feld. */
export function withOpen(b: Bookmark, o: SourceOpen): Bookmark {
  const { open: _old, ...rest } = b;
  return o === 'auto' ? rest : { ...rest, open: o };
}

/** Text unter dem Rad: was „Automatisch“ heute bedeutet bzw. was die eigene Wahl bewirkt. */
export function openHint(ws: Workspace, url: string, o: SourceOpen, T: {
  autoIn: (host: string) => string;
  autoOut: (host: string) => string;
  portal: (host: string, blocked: boolean) => string;
  out: string;
}): string {
  const host = hostOf(url) || R.thisPage;
  const blocked = autoOutside(ws, url);
  if (o === 'portal') return T.portal(host, blocked);
  if (o === 'out') return T.out;
  return blocked ? T.autoOut(host) : T.autoIn(host);
}
