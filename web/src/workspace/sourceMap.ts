import { sameUrlKey } from './bookmarks';
import { windowName } from './windows';
import type { Workspace } from './types';

/**
 * F-35 (V199): Gesamtübersicht der Sources (Nachfolger der Sitemap) – wo ist welche Source gerade offen?
 * Eine Source gilt als offen, wenn ein Tab eines Portals ihre Adresse zeigt (gleiche Seite, Schreibweise egal).
 */
export interface OpenAt {
  panel: string;
  name: string;
  desk: string;
  deskName: string;
  /** Liegt die Seite im sichtbaren Tab des Portals? */
  front: boolean;
}

/** Alle Fundstellen je Adress-Schlüssel – einmal für die ganze Liste berechnet. */
export function openMap(ws: Workspace): Map<string, OpenAt[]> {
  const out = new Map<string, OpenAt[]>();
  for (const p of ws.panels) {
    const seen = new Set<string>();
    for (const t of p.tabs) {
      if (!t.url) continue;
      const k = sameUrlKey(t.url);
      if (seen.has(k)) continue;
      seen.add(k);
      const desk = p.win ?? '';
      const at: OpenAt = { panel: p.id, name: p.name, desk, deskName: windowName(ws, desk), front: t.id === p.activeTab };
      const list = out.get(k);
      if (list) list.push(at);
      else out.set(k, [at]);
    }
  }
  return out;
}

/** Wo ist diese Adresse offen? Sichtbare Tabs zuerst. */
export function whereOpen(map: Map<string, OpenAt[]>, url: string): OpenAt[] {
  const list = map.get(sameUrlKey(url)) ?? [];
  return [...list].sort((a, b) => Number(b.front) - Number(a.front));
}

/** Kopfzeile der Übersicht: Kategorien (mit Sources), Sources gesamt, davon offen. */
export function sourcesSummary(ws: Workspace, map = openMap(ws)): { cats: number; total: number; open: number } {
  const used = new Set(ws.bookmarks.map((b) => b.category ?? ''));
  return { cats: used.size, total: ws.bookmarks.length, open: ws.bookmarks.filter((b) => map.has(sameUrlKey(b.url))).length };
}
