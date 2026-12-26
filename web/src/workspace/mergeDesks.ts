/**
 * A488 (F-278, Doc „A488 – Desks beim Abgleich einzeln zusammenführen“, Option B, D1–D7): Desks beim Abgleich.
 * Vorher kamen alle Desks von der neueren Seite (Z2): Legte ein Gerät einen Desk oder ein Portal an und änderte das
 * andere danach irgendetwas, war beides weg.
 *
 * - Je Desk gilt die spätere Änderung (`desks`). Es zählen Portale, Tabs, Pads, Slot-Namen, Gruppen, Main Stage,
 *   gebundenes Projekt und Name; nur ansehen (anderer Tab, andere Ansicht, Pad nach vorn) zählt nicht (D3).
 * - Die Anordnung hat je Bildschirm-Einstellung eine eigene Zeit (`deskArr`, D5).
 * - Jedes Portal und jedes Pad gibt es danach genau einmal, und zwar am später gewählten Platz (`deskOf`).
 * - Ein geschlossener Desk bleibt, wenn das andere Gerät ihn danach geändert hat (D4).
 * - Fehlen in der geltenden Fassung Portale der anderen, kommt diese als Layout in den Desk (D2, `keepLoser`).
 * - A521: Verbindet sich ein Gerät zum ersten Mal (`first`), gilt für jeden gemeinsamen Desk der Stand aus dem Abgleich, egal wie
 *   spät hier etwas geändert wurde. Sonst verdrängt der fast leere Desk eines neuen Rechners den eingerichteten (Vorfall 25.12.2026).
 */
import { sheetRealm } from './caseDeskId';
import { moveLinkTo } from './linkTo';
import { freeName as numberName } from './names';
import { layoutsOf, takeOut, type DeskLayout, type LayoutContent } from './deskLayouts';
import { DESK_LAYOUT_TEXT } from './terms';
import type { Arrangement, Closed, DeskNotes, Pad, PanelMeta, SyncStamps, Workspace } from './types';
import { nextWindowName, windowName } from './windows';
import { newId, newPanel } from './workspace';

type Vals = Map<string, unknown>;
type Side = { ws: Workspace; other: Workspace; newer: boolean };
const PAD = 'pad|';
export const DESK_PART_IDS = ['desks', 'deskArr', 'deskOf'] as const;
type PartId = (typeof DESK_PART_IDS)[number];

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const byId = <T extends { id: string }>(l: readonly T[]): T[] => [...l].sort((a, b) => (a.id < b.id ? -1 : 1));
const timeOf = (ws: Workspace, part: PartId, k: string): number => ws.sync?.t?.[part]?.[k]?._ ?? 0;
const goneAt = (ws: Workspace, part: PartId, k: string): number => ws.sync?.gone?.[part]?.[k] ?? 0;
const ownerOf = (key: string): string => (key.includes('/') ? key.slice(0, key.indexOf('/')) : '');
const winOf = (p: PanelMeta): string => p.win ?? '';
/** Trägt das Portal etwas, das fehlen würde? Leere Portale zählen nicht. */
export const filled = (p: PanelMeta): boolean => p.tabs.some((t) => !!(t.url || t.note || t.view || t.project || t.doc || t.folder || t.inspect));

// ---------------------------------------------------------------- Zeiten

const deskIds = (ws: Workspace): string[] => ['', ...ws.windows.map((w) => w.id)];

/**
 * Was an einem Desk als Änderung zählt (D3). Was E-Sources beim Anzeigen selbst anlegt, zählt nicht, sonst gälte das zuletzt
 * gestartete Gerät: Standardnamen von Slots („Slot 1“), leerer Notizblock, Bäume der Pads (eigene Zeit in `noteLayouts`), die Verknüpfung
 * zum benannten Portal (`set`, A521: Sie entstand bei der ersten Bedienung an allen Desks zugleich und machte alle „geändert“).
 */
function deskValue(ws: Workspace, win: string): unknown {
  const panels = ws.panels.filter((p) => winOf(p) === win);
  const own = new Map(ws.areaNames.filter((a) => a.tint || !/^Slot \d+$/.test(a.name)).map((a) => [a.id, a]));
  const names = new Set(panels.map((p) => p.areaName));
  const dn = ws.deskNotes?.[win];
  const shown = (b: DeskNotes['board']) => b?.active ?? 'first';
  return {
    name: ws.windows.find((w) => w.id === win)?.name,
    panels: byId(panels).map(({ activeTab: _a, win: _w, set: _s, areaName, ...p }) => ({ ...p, slot: own.has(areaName ?? '') ? areaName : undefined })),
    names: byId([...own.values()].filter((a) => names.has(a.id))),
    groups: ws.deskGroups?.[win],
    project: ws.deskProjects?.[win],
    pads: byId((ws.pads ?? []).filter((p) => p.desk === win && !p.filler)).map(({ active: _a, recent: _r, ...p }) => p),
    stage: dn?.stage,
    board: shown(dn?.board),
    tasks: shown(dn?.tasks),
  };
}
const bare = (a: Arrangement): unknown => ({ ...a, tree: a.tree, areas: Object.fromEntries(Object.entries(a.areas).map(([k, { front: _f, ...x }]) => [k, x])) });

const VALUES: Record<PartId, (ws: Workspace) => Vals> = {
  desks: (ws) => new Map(deskIds(ws).map((w) => [w, deskValue(ws, w)])),
  deskArr: (ws) => new Map([...Object.entries(ws.layouts).map(([k, a]) => ['l|' + k, bare(a)] as [string, unknown]), ...Object.entries(ws.preferred).map(([k, a]) => ['p|' + k, bare(a)] as [string, unknown])]),
  // Platz je Portal (auch in gespeicherten Layouts) und Pad; fehlt der Eintrag, ist es geschlossen
  deskOf: (ws) =>
    new Map<string, unknown>([
      ...Object.entries(ws.deskLayouts ?? {}).flatMap(([w, d]) => d.list.flatMap((l) => l.saved?.panels.map((p) => [p.id, w] as [string, unknown]) ?? [])),
      ...ws.panels.map((p) => [p.id, winOf(p)] as [string, unknown]),
      ...(ws.pads ?? []).filter((p) => !p.filler).map((p) => [PAD + p.id, p.desk] as [string, unknown]),
    ]),
};
const SOURCES: Record<PartId, readonly (keyof Workspace)[]> = {
  desks: ['panels', 'windows', 'areaNames', 'deskGroups', 'deskProjects', 'pads', 'deskNotes'],
  deskArr: ['layouts', 'preferred'],
  deskOf: ['panels', 'pads', 'deskLayouts'],
};

/** Nach jeder Bedienung: Zeit je geändertem Desk, je Anordnung und je Platz, Löschvermerke. */
export function stampDesks(prev: Workspace, next: Workspace, now: number): Workspace {
  let sync: SyncStamps | undefined;
  for (const id of DESK_PART_IDS) {
    if (SOURCES[id].every((k) => prev[k] === next[k])) continue;
    const a = VALUES[id](prev);
    const b = VALUES[id](next);
    const set = [...b].filter(([k, v]) => !a.has(k) || !same(a.get(k), v)).map(([k]) => k);
    const off = [...a.keys()].filter((k) => !b.has(k));
    if (!set.length && !off.length) continue;
    const t = { ...next.sync?.t?.[id] };
    const g = { ...next.sync?.gone?.[id] };
    for (const k of set) {
      t[k] = { _: now };
      delete g[k];
    }
    for (const k of off) {
      g[k] = now;
      delete t[k];
    }
    sync ??= { ...next.sync };
    sync.t = { ...sync.t, [id]: t };
    sync.gone = { ...sync.gone, [id]: g };
    if (!Object.keys(t).length) delete sync.t[id];
    if (!Object.keys(g).length) delete sync.gone[id];
    if (!Object.keys(sync.t).length) delete sync.t;
    if (!Object.keys(sync.gone).length) delete sync.gone;
  }
  return sync ? { ...next, sync } : next;
}

/** A521: alle Desks, Anordnungen und Plätze gelten als gerade entschieden (`claimState`). */
export const deskKeys = (ws: Workspace): [string, string[]][] => DESK_PART_IDS.map((id) => [id, [...VALUES[id](ws).keys()]]);

// ---------------------------------------------------------------- Zusammenführen

export interface DeskMerge {
  /** Fassung, die je Desk gilt; `other` nur, wenn beide Seiten den Desk haben */
  sides: Map<string, { win: Workspace; lose: Workspace | null }>;
  took: number;
}

const put = (ws: Workspace, k: keyof Workspace, v: Record<string, unknown> | unknown[] | undefined) => {
  const out = ws as unknown as Record<string, unknown>;
  if (v && (Array.isArray(v) ? v.length : Object.keys(v).length)) out[k] = v;
  else delete out[k];
};

/** Führt die Desks zusammen und schreibt in `ws` (Stand der neueren Seite, schon eine Kopie) und in die Zeiten. */
export function mergeDesks(ws: Workspace, here: Workspace, there: Workspace, hereNewer: boolean, since: number, t: NonNullable<SyncStamps['t']>, gone: NonNullable<SyncStamps['gone']>, first = false): DeskMerge {
  const N: Side = { ws: hereNewer ? here : there, other: hereNewer ? there : here, newer: true };
  const newer = N.ws;
  const older = N.other;
  const later = (part: PartId, k: string): Workspace => (!first && timeOf(older, part, k) > timeOf(newer, part, k) ? older : newer);

  // 1. Welche Desks gibt es, und wessen Fassung gilt?
  const sides: DeskMerge['sides'] = new Map();
  const nIds = new Set(deskIds(newer));
  const oIds = new Set(deskIds(older));
  for (const w of [...nIds, ...[...oIds].filter((x) => !nIds.has(x))]) {
    if (nIds.has(w) && oIds.has(w)) {
      const win = later('desks', w);
      sides.set(w, { win, lose: win === newer ? older : newer });
      continue;
    }
    const has = nIds.has(w) ? newer : older;
    const not = has === newer ? older : newer;
    const closed = goneAt(not, 'desks', w);
    if (!(first && not === here) && closed && closed >= timeOf(has, 'desks', w)) continue; // dort geschlossen, hier seitdem nicht geändert
    sides.set(w, { win: has, lose: null });
  }

  // 2. Platz je Portal und Pad: kennen es beide, gilt der später gewählte
  const settle = <T extends { id: string }>(listOf: (x: Workspace) => readonly T[], deskOf: (x: T) => string, key: (id: string) => string, move: (x: T, w: string) => T): T[] => {
    const nm = new Map(listOf(newer).map((x) => [x.id, x]));
    const om = new Map(listOf(older).map((x) => [x.id, x]));
    const out = new Map<string, T>();
    const target = (id: string): string | null => {
      const a = nm.get(id);
      const b = om.get(id);
      if (!a || !b) return null;
      const w = deskOf(later('deskOf', key(id)) === newer ? a : b);
      return sides.has(w) ? w : null;
    };
    const version = (id: string, w: string): T => {
      const from = sides.get(w)!.win === newer ? nm.get(id) : om.get(id);
      return move(from ?? nm.get(id) ?? om.get(id)!, w);
    };
    for (const [w, s] of sides)
      for (const x of listOf(s.win)) {
        if (deskOf(x) !== w || out.has(x.id)) continue;
        const to = target(x.id) ?? w;
        out.set(x.id, version(x.id, to));
      }
    // beide kennen es, aber keine geltende Fassung zeigt es: es wurde zwischen zwei Desks verschoben
    for (const id of nm.keys()) {
      if (out.has(id) || !om.has(id)) continue;
      const to = target(id);
      if (to !== null && deskOf(nm.get(id)!) !== deskOf(om.get(id)!)) out.set(id, version(id, to));
    }
    return [...out.values()];
  };
  ws.panels = settle<PanelMeta>((x) => x.panels, winOf, (id) => id, ({ win: _w, ...p }, w) => (w ? { ...p, win: w } : p));
  let pads = settle<Pad>((x) => x.pads ?? [], (p) => p.desk, (id) => PAD + id, (p, w) => (p.desk === w ? p : { ...p, desk: w }));
  // Ein Sheet liegt höchstens in einem Pad: Es bleibt im Pad des später geänderten Desks
  const when = (w: string) => (first && sides.get(w)!.win === here ? -1 : timeOf(sides.get(w)!.win, 'desks', w));
  const owner = new Map<string, string>(); const own = (p: Pad, s: string) => `${sheetRealm(p.desk)}\n${s}`; // A533: jeder Case zählt für sich
  for (const p of [...pads].sort((a, b) => when(b.desk) - when(a.desk))) for (const s of p.sheets) if (!owner.has(own(p, s))) owner.set(own(p, s), p.id);
  pads = pads.flatMap((p) => {
    const sheets = p.sheets.filter((s) => owner.get(own(p, s)) === p.id);
    if (sheets.length === p.sheets.length) return [p];
    return sheets.length ? [{ ...p, sheets, active: sheets.includes(p.active) ? p.active : sheets[0] }] : [];
  });
  put(ws, 'pads', pads);

  // 3. Fensterliste; gleiche Namen von zwei Geräten bleiben unterscheidbar
  ws.windows = [];
  for (const [w, s] of sides) {
    const x = s.win.windows.find((d) => d.id === w);
    if (!x) continue;
    const twice = ws.windows.some((d) => d.name === x.name);
    ws.windows = [...ws.windows, twice ? { ...x, name: /^Desk \d+$/.test(x.name) ? nextWindowName([...newer.windows, ...older.windows]) : numberName(x.name, ws.windows) } : x];
  }

  // 4. Was je Desk gespeichert ist, kommt mit seiner Fassung
  for (const k of ['deskGroups', 'deskProjects', 'deskNotes', 'deskLayouts', 'activeCase'] as const) {
    put(ws, k, Object.fromEntries([...sides].map(([w, s]) => [w, s.win[k]?.[w]] as const).filter(([, v]) => v !== undefined)));
  }
  // höchstens eine Main Stage auf allen Desks
  const all = [...sides.keys()].filter((w) => ws.deskNotes?.[w]?.stage?.allDesks).sort((a, b) => when(b) - when(a));
  for (const w of all.slice(1)) {
    const { allDesks: _a, ...stage } = ws.deskNotes![w].stage!;
    ws.deskNotes = { ...ws.deskNotes, [w]: { ...ws.deskNotes![w], stage } };
  }
  // Blieb ein Desk, den die andere Seite geschlossen hat, behält er auch Farben und Space
  for (const [w, s] of sides) {
    if (!w || s.lose || !goneAt(s.win === newer ? older : newer, 'desks', w)) continue;
    for (const k of ['deskLooks', 'deskSpaces'] as const) {
      const v = s.win[k]?.[w];
      if (v === undefined || ws[k]?.[w] !== undefined) continue;
      put(ws, k, { ...ws[k], [w]: v });
      if (gone[k]) delete gone[k][w];
      if (gone[k] && !Object.keys(gone[k]).length) delete gone[k];
    }
  }

  // 5. Anordnung je Bildschirm-Einstellung mit eigener Zeit
  for (const [field, pre] of [['layouts', 'l|'], ['preferred', 'p|']] as const) {
    const out: Record<string, Arrangement> = {};
    for (const k of new Set([...Object.keys(newer[field]), ...Object.keys(older[field])])) {
      const s = sides.get(ownerOf(k));
      if (!s) continue;
      const a = timeOf(newer, 'deskArr', pre + k);
      const b = timeOf(older, 'deskArr', pre + k);
      const from = first || a === b ? s.win : a > b ? newer : older;
      const v = from[field][k] ?? (first ? undefined : (from === newer ? older : newer)[field][k]);
      if (v) out[k] = v;
    }
    ws[field] = out;
  }

  // 6. Slot-Namen: aus der Fassung des Desks, in dem sie gebraucht werden
  const names = new Map(newer.areaNames.map((a) => [a.id, a]));
  for (const p of ws.panels) {
    if (!p.areaName) continue;
    const s = sides.get(winOf(p))!;
    const x = s.win.areaNames.find((a) => a.id === p.areaName) ?? names.get(p.areaName) ?? older.areaNames.find((a) => a.id === p.areaName);
    if (x) names.set(x.id, x);
  }
  ws.areaNames = [...names.values()];
  ws.nextNumber = Math.max(newer.nextNumber, older.nextNumber);
  ws.nextArea = Math.max(newer.nextArea, older.nextArea);

  // 7. Ein Desk ohne Portal bekommt ein leeres (wie beim Ziehen, F-286 Z3), sonst fiele er weg
  for (const w of sides.keys()) if (!ws.panels.some((p) => winOf(p) === w)) ws.panels = [...ws.panels, { ...newPanel(`Portal ${ws.nextNumber++}`), ...(w ? { win: w } : {}) }];

  let took = 0;
  for (const w of new Set([...deskIds(here), ...sides.keys()])) if (!same(deskIds(here).includes(w) ? deskValue(here, w) : null, sides.has(w) ? deskValue(ws, w) : null)) took++;

  // 8. Zeiten: je Schlüssel die spätere, Löschvermerke 30 Tage
  for (const id of DESK_PART_IDS) {
    const lt: Record<string, Record<string, number>> = {};
    const lg: Record<string, number> = {};
    const now = VALUES[id](ws);
    // Erstes Verbinden: Was aus dem Abgleich kommt, behält seine Zeit, sonst verlöre dort eine noch nicht gesendete Änderung
    const known = first ? VALUES[id](there) : null;
    for (const x of [here, there]) {
      for (const [k, v] of Object.entries(x.sync?.t?.[id] ?? {})) if (now.has(k) && !(x === here && known?.has(k)) && v._ > since) lt[k] = { _: Math.max(lt[k]?._ ?? 0, v._) };
      for (const [k, at] of Object.entries(x.sync?.gone?.[id] ?? {})) if (!(first && x === here) && !now.has(k) && at > since) lg[k] = Math.max(lg[k] ?? 0, at);
    }
    if (Object.keys(lt).length) t[id] = lt;
    if (Object.keys(lg).length) gone[id] = lg;
  }
  return { sides, took };
}

/** Portale, die gerade gezeigt werden, liegen nicht noch einmal in einem gespeicherten Layout. */
function tidySaved(ws: Workspace): void {
  if (!ws.deskLayouts) return;
  const known = new Set(ws.panels.map((p) => p.id));
  const out: NonNullable<Workspace['deskLayouts']> = {};
  for (const [w, d] of Object.entries(ws.deskLayouts)) {
    const list: DeskLayout[] = [];
    for (const l of d.list) {
      if (!l.saved) {
        list.push(l);
        continue;
      }
      const panels = l.saved.panels.filter((p) => !known.has(p.id) && !!known.add(p.id));
      if (panels.length) list.push(panels.length === l.saved.panels.length ? l : { ...l, saved: { panels, layouts: {}, preferred: {}, areaNames: l.saved.areaNames } });
    }
    out[w] = { ...d, list };
  }
  ws.deskLayouts = out;
}

/** Belegung als Layout: Portale, die es schon gibt, bekommen neue Kennungen, die fehlenden behalten ihre. */
function copyContent(c: LayoutContent, known: ReadonlySet<string>): LayoutContent {
  const ids = new Map(c.panels.filter((p) => known.has(p.id)).map((p) => [p.id, newId()]));
  const to = (id: string) => ids.get(id) ?? id;
  const rec = (r: Record<string, Arrangement>) =>
    Object.fromEntries(Object.entries(r).map(([k, a]) => [k, { tree: a.tree, areas: Object.fromEntries(Object.entries(a.areas).map(([i, x]) => [i, { ...x, panels: x.panels.map(to), front: to(x.front) }])), ...(a.dock ? { dock: a.dock.map(to) } : {}) }]));
  return { panels: c.panels.map((p) => ({ ...moveLinkTo(p, to), id: to(p.id) })), layouts: rec(c.layouts), preferred: rec(c.preferred), areaNames: c.areaNames };
}

/**
 * D2: Fehlen Portale der unterlegenen Fassung überall, kommt sie als Layout in ihren Desk. Nicht bei Portalen, die die
 * geltende Seite selbst geschlossen hat, und nicht, wenn der Desk dort gar nicht geändert wurde. Läuft nach
 * `rescueLayouts`. Rückgabe: Namen der Desks für die Meldung (D7).
 */
export function keepLosers(ws: Workspace, m: DeskMerge, nameOf: (side: Workspace) => string): string[] {
  tidySaved(ws);
  const told: string[] = [];
  for (const [w, s] of m.sides) {
    if (!s.lose) continue;
    const at = timeOf(s.lose, 'desks', w);
    if (!at) continue;
    const known = new Set([...ws.panels.map((p) => p.id), ...Object.values(ws.deskLayouts ?? {}).flatMap((d) => d.list.flatMap((l) => l.saved?.panels.map((p) => p.id) ?? []))]);
    const { content } = takeOut(s.lose, w);
    if (!content.panels.some((p) => !known.has(p.id) && filled(p) && !goneAt(s.win, 'deskOf', p.id))) continue;
    const d = layoutsOf(ws, w);
    const desk = windowName(ws, w);
    const name = numberName(DESK_LAYOUT_TEXT.fromDevice(desk, nameOf(s.lose), new Date(at)), d.list);
    ws.deskLayouts = { ...ws.deskLayouts, [w]: { active: d.active, list: [...d.list, { id: newId(), name, saved: copyContent(content, known) }] } };
    told.push(desk);
  }
  // „Zuletzt geschlossen“ zeigt nichts, was wieder offen ist
  const open = new Set(ws.panels.map((p) => p.id));
  if (ws.closed) put(ws, 'closed', ws.closed.filter((c: Closed) => c.kind !== 'portal' || !open.has(c.panel.id)));
  return told;
}
