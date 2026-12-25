/**
 * A508 (F-108): verknüpfte Portale – Links aus Portal A öffnen sich in Portal B, z. B. Liste links, Inhalt rechts.
 *
 * Das Portal merkt sich mit `linkTo` die Kennung des anderen. Es gilt nur, solange beide auf demselben Desk liegen: Ist das Ziel zu
 * oder auf einem anderen Desk, öffnen sich Links wieder im eigenen Portal, und mit dem Ziel kommt auch die Verknüpfung zurück.
 * Benannte Portale (F-290) bekommen bei jedem Aufruf eine neue Kennung. Ist das Ziel eins, steht deshalb `set:<Id>` da, und das benannte
 * Portal merkt sich seine eigene Verknüpfung (`PortalSet.linkTo`). Beides hält `keepLinks` nach jeder Bedienung nach.
 * Gemeint sind Links in dem, was das Portal zeigt (Notiz, Dokument, Quelle, in der Desktop-App auch Webseiten mit neuem Fenster).
 * Was man im Portal selbst wählt (Library, Adresszeile, „+“, Ziehen auf die Tab-Leiste), bleibt im Portal.
 */
import type { PanelMeta, PortalSet, Workspace } from './types';

const winOf = (p: PanelMeta) => p.win ?? '';
const SET = 'set:';
export const isSetLink = (v: unknown): v is string => typeof v === 'string' && v.startsWith(SET) && v.length > SET.length;

/** Portal, in dem sich Links aus `id` gerade öffnen; undefined = im eigenen */
export function linkTarget(ws: Workspace, id: string): PanelMeta | undefined {
  const from = ws.panels.find((p) => p.id === id);
  const to = from?.linkTo;
  if (!from || !to) return undefined;
  return ws.panels.find((p) => p.id !== id && winOf(p) === winOf(from) && (isSetLink(to) ? p.set === to.slice(SET.length) : p.id === to));
}

/** Auswahl im Menü: alle anderen Portale desselben Desks. Ein Untersuchen-Reiter zeigt keine Seiten. */
export function linkChoices(ws: Workspace, id: string): { id: string; name: string; checked: boolean }[] {
  const from = ws.panels.find((p) => p.id === id);
  if (!from) return [];
  const now = linkTarget(ws, id)?.id;
  return ws.panels
    .filter((p) => p.id !== id && winOf(p) === winOf(from) && !p.tabs.every((t) => t.inspect))
    .map((p) => ({ id: p.id, name: p.name, checked: p.id === now }));
}

/** Verknüpfung setzen; ohne `to` öffnen sich Links wieder im eigenen Portal */
export function setLinkTo(ws: Workspace, id: string, to?: string): Workspace {
  const from = ws.panels.find((p) => p.id === id);
  if (!from || (to ? linkTarget(ws, id)?.id === to : !from.linkTo) || (to && !linkChoices(ws, id).some((c) => c.id === to))) return ws;
  const { linkTo: _l, ...rest } = from;
  return { ...ws, panels: ws.panels.map((p) => (p.id === id ? (to ? { ...rest, linkTo: to } : rest) : p)) };
}

/** Nach jeder Bedienung: Ziele mit eigenem Namen als `set:` führen, geänderte Verknüpfungen am benannten Portal merken */
export function keepLinks(prev: Workspace, next: Workspace): Workspace {
  if (prev.panels === next.panels || !(next.panels.some((p) => p.linkTo) || prev.panels.some((p) => p.linkTo))) return next;
  const by = new Map(next.panels.map((p) => [p.id, p]));
  const known = new Set((next.portalSets ?? []).map((s) => s.id));
  let moved = false;
  const panels = next.panels.map((p) => {
    const set = p.linkTo && !isSetLink(p.linkTo) ? by.get(p.linkTo)?.set : undefined;
    // Zwei Portale desselben Namens sind so nicht zu unterscheiden, dort bleibt es bei der Kennung
    if (!set || !known.has(set) || set === p.set) return p;
    moved = true;
    return { ...p, linkTo: SET + set };
  });
  const was = new Map(prev.panels.map((p) => [p.id, p]));
  let sets = next.portalSets;
  for (const p of panels) {
    const old = was.get(p.id);
    // Bekommt ein schon verknüpftes Portal erst jetzt seinen Namen, zählt das wie eine Änderung
    if (!p.set || !old || (old.linkTo === p.linkTo && (old.set === p.set || !p.linkTo))) continue;
    const link = isSetLink(p.linkTo) ? p.linkTo : undefined;
    if (sets?.some((s) => s.id === p.set && s.linkTo !== link)) sets = sets.map((s) => (s.id === p.set ? withLink(s, link) : s));
  }
  if (!moved && sets === next.portalSets) return next;
  return { ...next, ...(moved ? { panels } : {}), ...(sets ? { portalSets: sets } : {}) };
}
function withLink(s: PortalSet, linkTo?: string): PortalSet {
  const { linkTo: _l, ...rest } = s;
  return linkTo ? { ...rest, linkTo } : rest;
}

/** Ein benanntes Portal wird aus der Übersicht gelöscht: Verknüpfungen zeigen wieder auf das offene Portal selbst. */
export function unnameLinks(panels: PanelMeta[], set: string): PanelMeta[] {
  return panels.map((p) => {
    if (p.linkTo !== SET + set) return p;
    const to = panels.find((x) => x.set === set && x.id !== p.id && winOf(x) === winOf(p));
    const { linkTo: _l, ...rest } = p;
    return to ? { ...rest, linkTo: to.id } : rest;
  });
}

/** Portale bekommen neue Kennungen (Kopie eines Layouts): Die Verknüpfung zieht mit. */
export const moveLinkTo = (p: PanelMeta, to: (id: string) => string): PanelMeta => (p.linkTo ? { ...p, linkTo: to(p.linkTo) } : p);

/**
 * Adresse eines angeklickten Links, die sich umleiten lässt: nur Webseiten, die sonst ein neues Fenster öffnen. Im Notiztext setzt ein
 * einfacher Klick die Schreibmarke, dort öffnet wie bisher Strg/⌘ mit Klick. Sonst gilt mit Strg/⌘, Umschalt oder Alt, was der
 * Browser daraus macht.
 */
export function plainLink(e: { button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; target: EventTarget | null }, here: string): string | null {
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null | undefined;
  if (e.button !== 0 || e.shiftKey || e.altKey || !a || (e.ctrlKey || e.metaKey) !== !!a.isContentEditable || a.target !== '_blank' || !/^https?:/i.test(a.href)) return null;
  try {
    return new URL(a.href).origin === here ? null : a.href;
  } catch {
    return null;
  }
}
