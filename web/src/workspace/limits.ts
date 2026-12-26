/**
 * A532 (F-292, Enrico 26.12.2026: „Tabs sollen nie mehr als 7 möglich sein“, „Schließen natürlich“): Was aus älteren Fassungen über den
 * Grenzen liegt, wird beim Lesen geschlossen. „Zuletzt geschlossen“ hält es fest, Lesezeichen und Collections bleiben.
 *
 * - Tabs über sieben schließen, auf dem Desk und in ruhenden Layouts. Der gezeigte und die Untersuchen-Tabs bleiben.
 * - Portale über fünf im Stapel schließen nur in der Anordnung, die der Desk zuletzt zeigte. In den anderen (z. B. am kleineren Bildschirm)
 *   hat E-Sources sie früher selbst gestapelt, dort liegen sie im Dock (`normalize`).
 */
import type { Closed, PanelMeta, Tab, Workspace } from './types';
import { CLOSED_MAX } from './closed';
import type { LayoutContent } from './deskLayouts';
import { parseLayoutKey } from './screen';
import { TAB_MAX, removePanel, stackKeeps } from './workspace';

export interface Trimmed { ws: Workspace; tabs: number; portals: number }

function keepTabs(p: PanelMeta): { keep: Tab[]; gone: Tab[] } {
  if (p.tabs.length <= TAB_MAX) return { keep: p.tabs, gone: [] };
  const must = new Set(p.tabs.filter((t) => t.id === p.activeTab || t.inspect).map((t) => t.id));
  let room = Math.max(0, TAB_MAX - must.size);
  const keep = p.tabs.filter((t) => must.has(t.id) || room-- > 0).slice(0, TAB_MAX);
  return { keep, gone: p.tabs.filter((t) => !keep.includes(t)) };
}

const saved = (c: LayoutContent): LayoutContent => {
  if (!c.panels.some((p) => p.tabs.length > TAB_MAX)) return c;
  return { ...c, panels: c.panels.map((p) => (p.tabs.length > TAB_MAX ? { ...p, tabs: keepTabs(p).keep } : p)) };
};

/** Grenzen durchsetzen. Ohne Überzähliges kommt derselbe Stand zurück. */
export function trimLimits(ws: Workspace, now = Date.now()): Trimmed {
  let next = ws; let tabs = 0; const entries: Closed[] = [];
  const add = (e: Closed) => { if (!(ws.closed ?? []).some((c) => c.id === e.id)) entries.push(e); };

  // 1. Tabs über der Grenze: je Portal ein Eintrag, der sie zusammen zurückholt
  if (ws.panels.some((p) => p.tabs.length > TAB_MAX)) {
    next = { ...next, panels: ws.panels.map((p) => {
      const { keep, gone } = keepTabs(p); if (!gone.length) return p;
      const pages = gone.filter((t) => t.url); tabs += gone.length;
      // Höchstens neun Tabs gab es je Portal, der Rest passt also immer in eines
      if (pages.length) add({ id: `trim-${p.id}-${pages[0]!.id}`, kind: 'portal', win: p.win ?? '', at: now, panel: { ...p, id: `${p.id}-trim`, tabs: pages.slice(0, TAB_MAX), activeTab: pages[0]!.id } });
      return { ...p, tabs: keep };
    }) };
  }
  if (Object.values(ws.deskLayouts ?? {}).some((d) => d.list.some((l) => l.saved && saved(l.saved) !== l.saved)))
    next = { ...next, deskLayouts: Object.fromEntries(Object.entries(ws.deskLayouts!).map(([w, d]) => [w, { ...d, list: d.list.map((l) => (l.saved ? { ...l, saved: saved(l.saved) } : l)) }])) };

  // 2. Portale über der Grenze in der zuletzt gezeigten Anordnung
  const drop: string[] = [];
  for (const [win, key] of Object.entries(ws.winSetup ?? {})) {
    const s = parseLayoutKey(key); if (!s || (s.win ?? '') !== win || s.cls === 'phone') continue; // am Telefon stapelte E-Sources immer selbst
    for (const a of Object.values(ws.layouts[key]?.areas ?? {})) {
      const live = a.panels.filter((id) => next.panels.some((p) => p.id === id)); const keep = stackKeeps(live, a.front);
      drop.push(...live.filter((id) => !keep.includes(id)));
    }
  }
  for (const id of drop) {
    const p = next.panels.find((x) => x.id === id); if (!p) continue;
    next = removePanel(next, id);
    if (p.tabs.some((t) => t.url)) add({ id: `trim-${id}`, kind: 'portal', win: p.win ?? '', at: now, panel: p });
  }
  if (next === ws) return { ws, tabs: 0, portals: 0 };
  if (entries.length) {
    const n = new Map<string, number>();
    next = { ...next, closed: [...entries, ...(ws.closed ?? [])].filter((c) => { const k = (n.get(c.win) ?? 0) + 1; n.set(c.win, k); return k <= Math.max(CLOSED_MAX, entries.length); }) };
  }
  return { ws: next, tabs, portals: drop.length };
}

/** Was beim Start auf diesem Gerät geschlossen wurde; die Oberfläche meldet es einmal. */
let told: { tabs: number; portals: number } | null = null;
export const noteTrim = (t: Trimmed): void => { if (t.tabs || t.portals) told = { tabs: t.tabs, portals: t.portals }; };
export const takeTrim = (): { tabs: number; portals: number } | null => { const t = told; told = null; return t; };
