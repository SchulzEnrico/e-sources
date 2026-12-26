/**
 * A503 (F-290, Doc A503 S0–S9, Enrico 24.12. 17:00, 17:03 und 17:42 „Dann meine ich Portale und nicht Slots“):
 * benannte Portale mit ihren Seiten – Vorstufe von Cases.
 *
 * `Workspace.portalSets` ist eine eigene Liste, das Portal auf dem Desk verweist mit `set` darauf. So bleibt es erhalten, wenn es
 * geschlossen ist, gilt auf jedem Desk, und ein Case braucht später nur die Ids. `trackPortals` läuft nach jeder Bedienung im Reducer:
 * Portale mit eigenem Namen kommen in die Liste, Name und Farbe bleiben gleich, geöffnete Seiten werden gemerkt.
 * Die Id entsteht aus dem Portal: Zwei Geräte, die dasselbe Portal übernehmen, legen es nicht doppelt an.
 */
import { sameUrlKey } from './bookmarks';
import { deskOver } from './deskScroll';
import { addAtHome, parseHome } from './homePlace';
import { isSetLink, unnameLinks } from './linkTo';
import type { ScreenSetup } from './screen';
import { opensOutside } from './sourceOpen';
import { parseTint } from './tint';
import type { PanelMeta, PortalSet, SetHome, Tint, Workspace } from './types';
import { STACK_MAX, TAB_MAX, addArea, addPanel, addTab, areaOf, canAddArea, fromDock, hostOf, navigatePanel, newPanel, selectTab, setArrangement, viewOf } from './workspace';

/** „Portal 3“ vergibt E-Sources selbst, ein Untersuchen-Reiter ist kein Thema: beides steht nicht in der Übersicht (S6) */
export const isOwnName = (name: string): boolean => !!name.trim() && !/^Portal \d+$/.test(name.trim());
const isOwn = (p: PanelMeta): boolean => isOwnName(p.name) && !p.tabs?.some((t) => t.inspect);
/** So viele Seiten merkt sich ein Portal von selbst; danach fällt die älteste weg */
export const SEEN_MAX = 40;

const setsOf = (ws: Workspace): PortalSet[] => ws.portalSets ?? [];
export const setOf = (ws: Workspace, id: string): PortalSet | undefined => setsOf(ws).find((s) => s.id === id);
const low = (t: string) => t.trim().toLocaleLowerCase('de');
const sameTint = (a?: Tint, b?: Tint) => a?.frame === b?.frame && a?.accent === b?.accent;
const isPage = (u: string | undefined): u is string => !!u && /^https?:/i.test(u);

export interface SetPage { url: string; title: string; /** zugeordnetes Lesezeichen; fehlt = von selbst gemerkt */ source?: string }
/** Seiten eines Portals: zuerst die zugeordneten, dann die gemerkten, jede Adresse einmal */
export function pagesOf(ws: Workspace, s: PortalSet): SetPage[] {
  const out: SetPage[] = []; const have = new Set<string>();
  const put = (p: SetPage) => { const k = sameUrlKey(p.url); if (!have.has(k)) { have.add(k); out.push(p); } };
  const by = new Map(ws.bookmarks.map((b) => [b.id, b]));
  for (const id of s.sources) { const b = by.get(id); if (b) put({ url: b.url, title: b.title, source: b.id }); }
  const names = new Map(ws.bookmarks.map((b) => [sameUrlKey(b.url), b.title]));
  for (const url of s.seen ?? []) put({ url, title: names.get(sameUrlKey(url)) ?? hostOf(url) });
  return out;
}
/** Portale auf den Desks, die dazugehören; `win` = nur dieser Desk */
export const panelsOfSet = (ws: Workspace, id: string, win?: string): PanelMeta[] => ws.panels.filter((p) => p.set === id && (win === undefined || (p.win ?? '') === win));
export const desksOfSet = (ws: Workspace, id: string): string[] => [...new Set(panelsOfSet(ws, id).map((p) => p.win ?? ''))];

// ---------------------------------------------------------------- Mitführen
export function trackPortals(prev: Workspace, next: Workspace): Workspace {
  if (prev.panels === next.panels && prev.portalSets === next.portalSets) return next;
  const was = new Map(prev.panels.map((p) => [p.id, p])); let sets = setsOf(next);
  const find = (id?: string) => (id ? sets.find((s) => s.id === id) : undefined);
  const put = (s: PortalSet) => { sets = sets.map((x) => (x.id === s.id ? s : x)); };
  // 1. Portale mit eigenem Namen übernehmen. Gelöscht (`set: ''`) bleibt gelöscht, bis das Portal einen neuen Namen bekommt
  let panels = next.panels.map((p) => {
    if (p.set && find(p.set)) return p;
    const old = was.get(p.id); const again = p.set === '' && !!old && old.name !== p.name;
    if (p.set !== undefined && !again) return p.set === '' ? p : { ...p, set: '' };
    if (!isOwn(p)) return p;
    const hit = find(`p-${p.id}`) ?? sets.find((s) => low(s.name) === low(p.name)); const id = hit?.id ?? `p-${p.id}`;
    if (!hit) sets = [...sets, { id, name: p.name.trim(), ...(p.tint ? { tint: p.tint } : {}), sources: [], tidy: true }];
    return { ...p, set: id };
  });
  // 2. Name und Farbe: Was am Portal geändert wurde, gilt für die Liste, danach die Liste für alle ihre Portale
  for (const p of panels) {
    const old = was.get(p.id); const s = find(p.set); if (!s || !old || old.set !== p.set) continue;
    if (old.name !== p.name && old.name === s.name && isOwnName(p.name)) put({ ...s, name: p.name });
    const t = find(p.set)!;
    if (!sameTint(old.tint, p.tint) && !sameTint(p.tint, t.tint)) { const { tint: _t, ...rest } = t; put(p.tint ? { ...rest, tint: p.tint } : rest); }
  }
  panels = panels.map((p) => {
    const s = find(p.set); const old = s && prev.portalSets?.find((x) => x.id === s.id); if (!s || !old) return p;
    let q = p; if (old.name !== s.name && p.name === old.name) q = { ...q, name: s.name };
    if (!sameTint(old.tint, s.tint) && !sameTint(q.tint, s.tint)) { const { tint: _t, ...rest } = q; q = s.tint ? { ...rest, tint: s.tint } : rest; }
    return q;
  });
  // 3. Geöffnete Seiten merken (S4): Geht man im selben Tab weiter, ersetzt die neue Seite die vorige gemerkte
  const wasUrl = new Map(prev.panels.flatMap((p) => (p.tabs ?? []).map((t) => [t.id, t.url] as const)));
  for (const s0 of sets) {
    const tabs = panels.filter((p) => p.set === s0.id).flatMap((p) => p.tabs ?? []).filter((t) => isPage(t.url) && !t.note && !t.doc);
    if (!tabs.length) continue;
    const src = new Set(next.bookmarks.filter((b) => s0.sources.includes(b.id)).map((b) => sameUrlKey(b.url)));
    const off = new Set((s0.off ?? []).map(sameUrlKey)); const open = new Set(tabs.map((t) => sameUrlKey(t.url!)));
    const seen0 = s0.seen ?? []; let seen = seen0;
    for (const t of tabs) {
      const key = sameUrlKey(t.url!); const old = wasUrl.get(t.id); const oldKey = isPage(old) ? sameUrlKey(old) : '';
      const at = oldKey && oldKey !== key && !open.has(oldKey) ? seen.findIndex((u) => sameUrlKey(u) === oldKey) : -1;
      const known = src.has(key) || off.has(key) || seen.some((u) => sameUrlKey(u) === key);
      if (known) { if (at >= 0) seen = seen.filter((_, i) => i !== at); }
      else seen = at >= 0 ? seen.map((u, i) => (i === at ? t.url! : u)) : [...seen, t.url!].slice(-SEEN_MAX);
    }
    if (seen !== seen0) { const { seen: _s, ...rest } = s0; put(seen.length ? { ...rest, seen } : rest); }
  }
  const same = <T,>(x: T[], y: T[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  if (same(panels, next.panels)) panels = next.panels;
  if (same(sets, setsOf(next)) && panels === next.panels) return next;
  return { ...next, panels, ...(sets.length ? { portalSets: sets } : {}) };
}

/**
 * A522 (Enrico 25.12. 13:58 „extrem alte und nie als Lesezeichen angelegte Karriereportale … die ich beim letzten Mal nicht mehr offen
 * hatte“): Wer einen Tab schließt, will die Seite beim nächsten Aufruf nicht wieder. Zugeordnete Lesezeichen bleiben, ebenso alles, was
 * beim Schließen des ganzen Portals noch offen war. Nur für das Schließen eines Tabs, nicht für Layouts oder Verschieben.
 */
export function forgetClosed(prev: Workspace, next: Workspace, panel: string, tab: string): Workspace {
  const p = prev.panels.find((x) => x.id === panel); const url = p?.tabs.find((t) => t.id === tab)?.url; const s = p?.set ? setOf(next, p.set) : undefined;
  if (!s?.seen || !isPage(url) || next.panels.some((x) => x.tabs.some((t) => t.id === tab))) return next;
  const key = sameUrlKey(url); if (panelsOfSet(next, s.id).some((x) => x.tabs.some((t) => t.url && sameUrlKey(t.url) === key))) return next;
  const left = s.seen.filter((u) => sameUrlKey(u) !== key); if (left.length === s.seen.length) return next;
  const { seen: _s, ...rest } = s; const put: PortalSet = left.length ? { ...rest, seen: left } : rest;
  return { ...next, portalSets: setsOf(next).map((x) => (x.id === s.id ? put : x)) };
}
/**
 * A522: Listen aus A503–A521 enthalten auch längst geschlossene Seiten. Einmal beim Lesen: Liegt das Portal auf einem Desk, bleibt nur, was
 * dort offen ist, und was sich ohnehin nur außerhalb öffnet. Geschlossene Portale bleiben, wie sie sind.
 */
export function tidySeen(ws: Workspace): Workspace {
  if (!ws.portalSets?.some((s) => !s.tidy)) return ws;
  return { ...ws, portalSets: ws.portalSets.map((s): PortalSet => {
    if (s.tidy) return s;
    const open = new Set(panelsOfSet(ws, s.id).flatMap((p) => p.tabs.flatMap((t) => (t.url ? [sameUrlKey(t.url)] : []))));
    if (!open.size || !s.seen) return { ...s, tidy: true };
    const { seen, ...rest } = s; const left = seen.filter((u) => open.has(sameUrlKey(u)) || opensOutside(ws, u));
    return { ...rest, ...(left.length ? { seen: left } : {}), tidy: true };
  }) };
}

// ---------------------------------------------------------------- Aufrufen
/** Was ein Aufruf tut. Liegt das Portal schon auf einem Desk (dieser zuerst), fehlt nur der Rest */
export function planOpen(ws: Workspace, id: string, win: string): { live: PanelMeta[]; missing: string[]; out: number } {
  const s = setOf(ws, id); if (!s) return { live: [], missing: [], out: 0 };
  const all = pagesOf(ws, s).map((p) => p.url); const want = all.filter((u) => !opensOutside(ws, u));
  const here = panelsOfSet(ws, id, win); const any = here.length ? here : panelsOfSet(ws, id);
  const live = any.filter((p) => (p.win ?? '') === (any[0]!.win ?? ''));
  const open = new Set(live.flatMap((p) => p.tabs.map((t) => (t.url ? sameUrlKey(t.url) : ''))));
  return { live, missing: want.filter((u) => !open.has(sameUrlKey(u))), out: all.length - want.length };
}
/** Seiten als Tabs in ein Portal, soweit Platz ist; der gezeigte Tab bleibt vorn. Zurück kommt der Rest */
export function fill(ws: Workspace, id: string, urls: string[]): { ws: Workspace; rest: string[] } {
  let next = ws; const rest = [...urls]; const start = ws.panels.find((p) => p.id === id)!.activeTab;
  while (rest.length) {
    const p = next.panels.find((x) => x.id === id)!; const t = p.tabs[0]!; const lone = p.tabs.length === 1 && !t.url && !t.note && !t.view && !t.project && !t.doc && !t.folder && !t.inspect;
    if (!lone && p.tabs.length >= TAB_MAX) break;
    const url = rest.shift()!; next = lone ? navigatePanel(next, id, url) : addTab(next, id, url);
  }
  return { ws: selectTab(next, id, start), rest };
}
/** A523 (M7): Slot, in dem die Collection auf diesem Desk zuletzt lag; undefined = weg oder voll, dann wählt E-Sources den Platz */
export function lastSlot(ws: Workspace, setup: ScreenSetup, id: string): string | undefined {
  const at = ws.setSlots?.[setup.win ?? '']?.[id]; if (!at) return undefined;
  const slot = viewOf(ws, setup).slots.find((s) => s.id === at);
  return slot && slot.panels.length < STACK_MAX ? at : undefined;
}
/** F-292: neues Portal auf den Slot `own`, solange dort Platz ist, sonst ins Dock. `near` holt es von dort gleich nach vorn */
function openDocked(ws: Workspace, setup: ScreenSetup, own?: string, near?: string): Workspace {
  if (own) { const w = addPanel(ws, setup, own); if (w !== ws) return w; }
  const p = { ...newPanel(`Portal ${ws.nextNumber}`), ...(setup.win ? { win: setup.win } : {}) }; const v = viewOf(ws, setup); const next = { ...ws, panels: [...ws.panels, p], nextNumber: ws.nextNumber + 1 };
  if (!v.arrangement) return next;
  const docked = setArrangement(next, setup, { ...v.arrangement, dock: [...(v.arrangement.dock ?? []), p.id] });
  return near && deskOver(ws, setup.win) === 'dock' ? fromDock(docked, setup, p.id, near) : docked;
}
/**
 * Portal mit allen Seiten öffnen (S3). A537: zuerst am Stammplatz (P4). A523: ohne ihn dort, wo es auf diesem Desk zuletzt lag (M7, gilt auch für Cases, M8). `max` = empfohlene Zahl Slots; ist sie erreicht, liegt es im
 * Dock (F-292), mit `near` tauscht es den Platz mit dem vorderen Portal dieses Slots.
 * Mehr als sieben Seiten: Der Rest kommt in ein zweites Portal im selben Stapel.
 */
export function openSet(ws: Workspace, setup: ScreenSetup, id: string, max: number, near?: string): Workspace {
  const s = setOf(ws, id); if (!s) return ws;
  const plan = planOpen(ws, id, setup.win ?? ''); let rest = plan.missing; let next = ws;
  const at: ScreenSetup = plan.live.length ? { ...setup, win: plan.live[0]!.win ?? '' } : setup;
  let count = plan.live.length; let last = plan.live.at(-1)?.id;
  for (const p of plan.live) { if (!rest.length) break; const r = fill(next, p.id, rest); next = r.ws; rest = r.rest; }
  while (count === 0 || (rest.length && count < STACK_MAX)) {
    const had = new Set(next.panels.map((p) => p.id)); const v = viewOf(next, at); const own = last ? areaOf(v, last) ?? undefined : undefined;
    const home = last ? null : addAtHome(next, at, id, max); const mem = last || home ? undefined : lastSlot(next, at, id);
    const made = home ?? (mem ? addPanel(next, at, mem) : !last && canAddArea(next, at) && v.slots.length < max ? addArea(next, at, 'right') : openDocked(next, at, own, last ? undefined : near));
    const fresh = made.panels.find((p) => !had.has(p.id)); if (!fresh) break;
    count++; last = fresh.id; const name = count > 1 ? `${s.name} ${count}` : s.name;
    const r = fill({ ...made, panels: made.panels.map((p) => (p.id === fresh.id ? { ...p, name, set: s.id, ...(s.tint ? { tint: s.tint } : {}), ...(s.linkTo ? { linkTo: s.linkTo } : {}) } : p)) }, fresh.id, rest); next = r.ws; rest = r.rest;
  }
  return next;
}

// ---------------------------------------------------------------- Bearbeiten in der Übersicht
export type SetEdit =
  | { k: 'new'; id: string; name: string }
  | { k: 'name'; id: string; name: string }
  | { k: 'color'; id: string; color: string | null }
  | { k: 'sources'; id: string; ids: string[] }
  | { k: 'home'; id: string; home?: SetHome }
  | { k: 'drop'; id: string; url: string }
  | { k: 'delete'; id: string }
  | { k: 'back'; set: PortalSet; at: number };

export function editSet(ws: Workspace, e: SetEdit): Workspace {
  const sets = setsOf(ws);
  if (e.k === 'back') {
    if (sets.some((s) => s.id === e.set.id)) return ws;
    // Offene Portale tragen den Namen noch: wieder verbinden
    return { ...ws, panels: ws.panels.map((p) => (p.set === '' && low(p.name) === low(e.set.name) ? { ...p, set: e.set.id } : p)), portalSets: [...sets.slice(0, e.at), e.set, ...sets.slice(e.at)] };
  }
  if (e.k === 'new') { const name = e.name.trim(); return !name || sets.some((s) => s.id === e.id || low(s.name) === low(name)) ? ws : { ...ws, portalSets: [...sets, { id: e.id, name, sources: [], tidy: true }] }; }
  const s = sets.find((x) => x.id === e.id); if (!s) return ws;
  const put = (n: PortalSet) => ({ ...ws, portalSets: sets.map((x) => (x.id === s.id ? n : x)) });
  switch (e.k) {
    case 'name': { const name = e.name.trim(); return !name || name === s.name || sets.some((x) => x.id !== s.id && low(x.name) === low(name)) ? ws : put({ ...s, name }); }
    case 'color': { const { tint: _t, ...rest } = s; return put(e.color ? { ...rest, tint: { frame: e.color, accent: e.color } } : rest); }
    case 'home': { const { home: _h, ...rest } = s; const home = parseHome(e.home); return !home && !s.home ? ws : put(home ? { ...rest, home } : rest); }
    case 'sources': {
      const ids = [...new Set(e.ids)].filter((i) => ws.bookmarks.some((b) => b.id === i));
      const keys = new Set(ws.bookmarks.filter((b) => ids.includes(b.id)).map((b) => sameUrlKey(b.url)));
      const { seen, off, ...rest } = s; const left = (l?: string[]) => (l ?? []).filter((u) => !keys.has(sameUrlKey(u)));
      const n = left(seen), o = left(off); return put({ ...rest, sources: ids, ...(n.length ? { seen: n } : {}), ...(o.length ? { off: o } : {}) });
    }
    case 'drop': {
      const k = sameUrlKey(e.url); const gone = new Set(ws.bookmarks.filter((b) => sameUrlKey(b.url) === k).map((b) => b.id));
      const { seen, off, ...rest } = s; const n = (seen ?? []).filter((u) => sameUrlKey(u) !== k);
      return put({ ...rest, sources: s.sources.filter((i) => !gone.has(i)), ...(n.length ? { seen: n } : {}), off: [...(off ?? []).filter((u) => sameUrlKey(u) !== k), e.url].slice(-SEEN_MAX) });
    }
    case 'delete': { const list = sets.filter((x) => x.id !== s.id); const { portalSets: _s, ...rest } = ws; return { ...rest, panels: unnameLinks(ws.panels, s.id).map((p) => (p.set === s.id ? { ...p, set: '' } : p)), ...(list.length ? { portalSets: list } : {}) }; }
  }
}

// ---------------------------------------------------------------- Lesen
const strs = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((t): t is string => typeof t === 'string' && !!t))] : []);
export function parsePortalSets(x: unknown): PortalSet[] {
  const seen = new Set<string>();
  return (Array.isArray(x) ? x : []).flatMap((v): PortalSet[] => {
    const s = v as Record<string, unknown> | null;
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || !s.id || typeof s.name !== 'string' || !s.name.trim() || seen.has(s.id)) return [];
    seen.add(s.id); const tint = parseTint(s.tint); const home = parseHome(s.home); const n = strs(s.seen).filter(isPage).slice(-SEEN_MAX), o = strs(s.off).filter(isPage).slice(-SEEN_MAX);
    return [{ id: s.id, name: s.name, ...(tint ? { tint } : {}), sources: strs(s.sources), ...(n.length ? { seen: n } : {}), ...(o.length ? { off: o } : {}), ...(s.tidy === true ? { tidy: true as const } : {}), ...(isSetLink(s.linkTo) ? { linkTo: s.linkTo } : {}), ...(home ? { home } : {}) }];
  });
}
