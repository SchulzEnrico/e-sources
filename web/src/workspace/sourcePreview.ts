/** A531 (F-291): Vorschau in der Library – was sich zeigen lässt und für welche Zeile sie aufgeht. */
import { autoOutside } from './sourceOpen';
import type { Workspace } from './types';
import { isSelfUrl } from './workspace';

/** `page` = echte Seite, `blocked` = lässt sich im Browser nicht einbetten, `self` = E-Sources selbst, `odd` = keine Webseite */
export type PreviewKind = 'page' | 'blocked' | 'self' | 'odd';

/** Führt die Adresse zu E-Sources selbst? ES-zen liegt darunter und zählt nicht dazu. */
export function ownPage(url: string, base = document.baseURI): boolean {
  return isSelfUrl(url, base) && !/\/es-zen(\/|$)/.test(new URL(url).pathname);
}

/** Die Wahl „Außerhalb öffnen“ an der Source hindert die Vorschau nicht, nur eine Seite, die sich nicht einbetten lässt */
export function previewKind(ws: Workspace, url: string, self: boolean): PreviewKind {
  if (!/^https?:\/\//i.test(url)) return 'odd';
  if (self) return 'self';
  return autoOutside(ws, url) ? 'blocked' : 'page';
}

/** Genau eine Zeile dazugekommen: ihre Id. null = Vorschau weg. undefined = nichts geändert. */
export function rowPicked(before: ReadonlySet<string>, now: ReadonlySet<string>): string | null | undefined {
  const added = [...now].filter((x) => !before.has(x));
  if (!added.length && before.size === now.size) return undefined;
  return added.length === 1 ? added[0] : null;
}
