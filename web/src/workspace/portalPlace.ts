/**
 * A523 (F-290, Doc A521, M3–M8): Eine Collection in einem bestimmten Slot öffnen oder dorthin umziehen, und je Desk der Slot, in dem
 * sie zuletzt lag.
 *
 * Der gemerkte Slot gehört zum Desk und damit zum Gerät (F-278), nicht an `PortalSet`: Die Listen der Seiten sind allen gemeinsam.
 * `noteSlots` läuft nach jeder Bedienung im Reducer. Ist die Collection zu, bleibt der letzte Slot stehen.
 */
import { type DeskDropUndo, dockAt, dropOnDesk } from './deskDrag';
import { setupOfWindow } from './move';
import { fill, pagesOf, planOpen, setOf } from './portalSets';
import { type ScreenSetup, layoutKey } from './screen';
import * as T from './tree';
import type { PanelMeta, PortalSet, Workspace } from './types';
import { windowList } from './windows';
import { NEW_AREA, STACK_MAX, areaIn, areaLabel, canAddArea, newPanel, removePanel, setStackFront, tryPlace, viewOf } from './workspace';

type Slots = NonNullable<Workspace['setSlots']>;

export function noteSlots(prev: Workspace, next: Workspace): Workspace {
  if (prev.panels === next.panels && prev.layouts === next.layouts && prev.winSetup === next.winSetup && prev.windows === next.windows) return next;
  const old = next.setSlots ?? {}; const wins = new Set(['', ...next.windows.map((w) => w.id)]);
  const out: Slots = Object.fromEntries(Object.entries(old).filter(([w]) => wins.has(w)));
  for (const w of new Set(next.panels.flatMap((p) => (p.set ? [p.win ?? ''] : [])))) {
    const setup = setupOfWindow(next, w); if (!setup) continue;
    const arr = viewOf(next, setup).arrangement; const mine = { ...out[w] }; const done = new Set<string>();
    for (const p of next.panels) {
      if (!p.set || (p.win ?? '') !== w || done.has(p.set)) continue;
      const at = areaIn(arr, p.id); if (at) { done.add(p.set); mine[p.set] = at; }
    }
    if (done.size) out[w] = mine;
  }
  if (JSON.stringify(out) === JSON.stringify(old)) return next;
  const { setSlots: _s, ...rest } = next; // eslint-disable-line @typescript-eslint/no-unused-vars
  return Object.keys(out).length ? { ...rest, setSlots: out } : rest;
}

export function parseSetSlots(x: unknown, wins: ReadonlySet<string>, sets: readonly PortalSet[]): Slots | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const ids = new Set(sets.map((s) => s.id)); const out: Slots = {};
  for (const [w, m] of Object.entries(x)) {
    if ((w && !wins.has(w)) || !m || typeof m !== 'object') continue;
    const keep = Object.entries(m as Record<string, unknown>).filter((e): e is [string, string] => ids.has(e[0]) && typeof e[1] === 'string' && !!e[1]);
    if (keep.length) out[w] = Object.fromEntries(keep);
  }
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------- Ziele
export type SetWhere = 'closed' | 'here' | 'slot' | 'desk';
/** Wo liegt die Collection, gesehen von diesem Slot? `slot` = anderer Slot desselben Desks, `desk` = anderer Desk, dann laden die Seiten neu */
export function whereIs(ws: Workspace, id: string, setup: ScreenSetup, area: string): { at: SetWhere; win?: string; slot?: string } {
  const win = setup.win ?? ''; const { live } = planOpen(ws, id, win); if (!live.length) return { at: 'closed' };
  const w = live[0]!.win ?? ''; if (w !== win) return { at: 'desk', win: w };
  const v = viewOf(ws, setup); const slots = v.slots.filter((s) => s.panels.some((p) => p.set === id));
  if (slots.some((s) => s.id === area)) return { at: 'here' };
  return { at: 'slot', slot: slots[0] ? areaLabel(ws, slots[0]) || slots[0].front.name : '' };
}

export interface SetTarget { win: string; area: string; label: string; count: number; disabled: boolean }
/** Alle Slots aller Desks und je Desk ein neuer Slot, für „In Slot …“ im Cockpit */
export function setTargets(ws: Workspace, setup: ScreenSetup, id: string): SetTarget[] {
  const out: SetTarget[] = [];
  const add = (win: string, area: string, label: string, count: number) => out.push({ win, area, label, count, disabled: !placeSet(ws, setup, id, { win, area }) });
  for (const w of windowList(ws)) {
    const s = w.id === (setup.win ?? '') ? setup : setupOfWindow(ws, w.id);
    if (!s) { add(w.id, '', '', 0); continue; }
    for (const slot of viewOf(ws, s).slots) add(w.id, slot.id, areaLabel(ws, slot) || slot.front.name, slot.panels.length);
    add(w.id, NEW_AREA, '', 0);
  }
  return out;
}

// ---------------------------------------------------------------- Öffnen im gewählten Slot
export interface PlaceSpot { win: string; /** Id des Slots, `NEW_AREA` oder '' (Desk noch nie gesehen) */ area: string }
export interface Placed {
  ws: Workspace;
  /** neu geöffnete Seiten, Seiten, die nur außerhalb aufgehen, Seiten ohne Platz */
  pages: number; out: number; left: number;
  /** gesetzt, wenn die Collection schon offen war und umgezogen ist */
  undo?: DeskDropUndo;
}
const isBlank = (p: PanelMeta | undefined): boolean => !!p && !p.set && p.tabs.every((t) => Object.keys(t).every((k) => k === 'id'));

/**
 * Collection in genau diesem Slot öffnen (M3), offene ziehen um (M5, M6). null = kein Platz, dann bleibt alles, wie es ist.
 * `blank`: Kennung für das leere Portal, das einen sonst leeren Desk offen hält (Reducer und Oberfläche rechnen beide).
 * `drop`: leeres Portal eines gerade angelegten Slots, es macht der Collection Platz.
 */
export function placeSet(ws: Workspace, setup: ScreenSetup, id: string, spot: PlaceSpot, o: { blank?: string; drop?: string } = {}): Placed | null {
  const s = setOf(ws, id); if (!s) return null;
  const dest = spot.win === (setup.win ?? '') ? setup : setupOfWindow(ws, spot.win);
  if (!dest && spot.area) return null;
  const plan = planOpen(ws, id, spot.win); let next = ws; let undo: DeskDropUndo | undefined; const live = plan.live.map((p) => p.id);
  const slotOf = (w: Workspace, panel: string) => (dest ? areaIn(viewOf(w, dest).arrangement, panel) : null);

  // 1. Schon offen: umziehen. Teile, die schon hier liegen, bleiben
  const from = plan.live[0]?.win ?? ''; const move = live.filter((p) => from !== spot.win || spot.area === NEW_AREA || slotOf(ws, p) !== spot.area);
  if (move.length && from !== spot.win) {
    const src = from === (setup.win ?? '') ? setup : setupOfWindow(ws, from) ?? { ...setup, win: from };
    if (!dest) return null;
    const r = dropOnDesk(ws, { ids: move, whole: false }, src, dest, spot.area === NEW_AREA ? T.AREA : spot.area, spot.area === NEW_AREA ? 'right' : 'center', o.blank);
    if (!r) return null; next = r.ws; undo = r.undo;
  } else if (move.length && dest) {
    const r = tryPlace(ws, dest, move, spot.area); if (!r) return null;
    next = r; const key = layoutKey(dest); undo = { wins: Object.fromEntries(move.map((p) => [p, spot.win])), layouts: [{ key, arr: ws.layouts[key] ?? null }] };
  }

  // 2. Fehlende Seiten auffüllen, dann neue Portale im selben Slot
  let rest = plan.missing; let count = live.length; let first = live[0]; let area = first ? slotOf(next, first) : spot.area;
  for (const p of live) { if (!rest.length) break; const r = fill(next, p, rest); next = r.ws; rest = r.rest; }
  while (count === 0 || (rest.length && count < STACK_MAX)) {
    const p: PanelMeta = { ...newPanel(count ? `${s.name} ${count + 1}` : s.name), ...(spot.win ? { win: spot.win } : {}), set: s.id, ...(s.tint ? { tint: s.tint } : {}), ...(s.linkTo ? { linkTo: s.linkTo } : {}) };
    const empty = !!dest && !viewOf(next, dest).slots.length; let made: Workspace | null = { ...next, panels: [...next.panels, p] };
    if (dest && !empty) {
      if (area === NEW_AREA) made = canAddArea(next, dest) ? dockAt(made, dest, [p.id], T.AREA, 'right') : null;
      else made = area ? tryPlace(made, dest, [p.id], area, true) : null;
    }
    if (!made) { if (!count) return null; break; }
    const r = fill(made, p.id, rest); next = r.ws; rest = r.rest; count++; first ??= p.id; area = slotOf(next, p.id) ?? area;
  }

  // 3. Das leere Portal des neuen Slots weicht, die Collection kommt nach vorn
  if (o.drop && isBlank(next.panels.find((p) => p.id === o.drop)) && first && slotOf(next, first) === slotOf(next, o.drop)) next = removePanel(next, o.drop);
  if (dest && first) next = setStackFront(next, dest, first);
  return { ws: next, pages: plan.missing.length - rest.length, out: plan.out, left: rest.length, ...(undo ? { undo } : {}) };
}

/** „Neue Collection …“ am +: leeres Portal mit diesem Namen, gleich im gewählten Slot */
export function newSetAt(ws: Workspace, setup: ScreenSetup, id: string, name: string, spot: PlaceSpot, drop?: string): Workspace {
  const n = name.trim(); if (!n || setOf(ws, id) || (ws.portalSets ?? []).some((s) => s.name.trim().toLocaleLowerCase('de') === n.toLocaleLowerCase('de'))) return ws;
  return placeSet({ ...ws, portalSets: [...(ws.portalSets ?? []), { id, name: n, sources: [], tidy: true }] }, setup, id, spot, { drop })?.ws ?? ws;
}

/** Zahl der Seiten für die Auswahl */
export const pageCount = (ws: Workspace, s: PortalSet): number => pagesOf(ws, s).length;
