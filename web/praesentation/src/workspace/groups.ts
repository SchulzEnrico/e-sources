/**
 * V209 (F-64, Claude Doc „E-Sources – Portal-Gruppen (F-64), V209“, Option B, G1–G9 nach Vorschlag):
 * Portale eines Desks lassen sich zu benannten Gruppen bündeln (ein Portal darf in mehreren sein, bis 9 je Desk).
 * Eine Gruppe wird hervorgehoben (Rad „Gruppe“, Suche, Alt/⌥+Umschalt+G); die übrigen Portale treten zurück –
 * je nach `groupMode` blasser, blasser und pausiert oder ausgeblendet. Die Wahl gilt je Gerät (`groupOn` in
 * DEVICE_FIELDS), die Gruppen selbst werden abgeglichen. Ein Case kann eine Gruppe beim Wählen hervorheben (G7).
 */
import { REST_TEXT as R } from './terms';
import type { GroupMode, PortalGroup, Workspace } from './types';
import { CASE_COLORS, casesOf } from './cases';
import { panelsIn } from './workspace';
import * as T from './tree';

export type { PortalGroup, GroupMode } from './types';

export const GROUP_MAX = 9;
export const GROUP_MODES: readonly GroupMode[] = ['dim', 'pause', 'hide'];
const HEX = /^#[0-9a-f]{6}$/i;
const clean = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, 40);
const fold = (s: string) => s.toLocaleLowerCase('de');

/** Gruppen eines Desks, nur mit Portalen, die es dort noch gibt. */
export function groupsOf(ws: Workspace, desk: string): PortalGroup[] {
  const list = ws.deskGroups?.[desk] ?? [];
  if (!list.length) return list;
  const here = new Set(panelsIn(ws.panels, desk).map((p) => p.id));
  return list.map((g) => (g.panels.every((id) => here.has(id)) ? g : { ...g, panels: g.panels.filter((id) => here.has(id)) }));
}

export const groupById = (ws: Workspace, desk: string, id: string | undefined) => (id ? groupsOf(ws, desk).find((g) => g.id === id) : undefined);
export const groupsOfPanel = (ws: Workspace, desk: string, panel: string): PortalGroup[] => groupsOf(ws, desk).filter((g) => g.panels.includes(panel));
export const groupModeOf = (ws: Workspace): GroupMode => ws.groupMode ?? 'dim';

function put(ws: Workspace, desk: string, list: PortalGroup[]): Workspace {
  const all = { ...ws.deskGroups };
  if (list.length) all[desk] = list;
  else delete all[desk];
  const { deskGroups: _d, ...base } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  let next: Workspace = Object.keys(all).length ? { ...base, deskGroups: all } : base;
  // hervorgehobene Gruppe, die es nicht mehr gibt, fällt weg
  const on = next.groupOn?.[desk];
  if (on && !list.some((g) => g.id === on)) next = setGroupOn(next, desk, null);
  return next;
}

function freeName(taken: string[], want: string): string {
  const t = new Set(taken.map(fold));
  if (!t.has(fold(want))) return want;
  let k = 2;
  while (t.has(fold(`${want} ${k}`))) k++;
  return `${want} ${k}`;
}

/** Neue Gruppe (Name frei, Farbe reihum); `panels` gleich hinein. Null, wenn schon 9 Gruppen da sind. */
export function addGroup(ws: Workspace, desk: string, name: string, newId: () => string, o: { color?: string; panels?: string[] } = {}): { ws: Workspace; id: string | null } {
  const list = groupsOf(ws, desk);
  if (list.length >= GROUP_MAX) return { ws, id: null };
  const id = newId();
  const used = list.map((g) => g.color);
  const color = o.color && HEX.test(o.color) ? o.color : (CASE_COLORS.find((c) => !used.includes(c)) ?? CASE_COLORS[list.length % CASE_COLORS.length]);
  const here = new Set(panelsIn(ws.panels, desk).map((p) => p.id));
  const g: PortalGroup = { id, name: freeName(list.map((x) => x.name), clean(name) || R.group), color, panels: [...new Set((o.panels ?? []).filter((p) => here.has(p)))] };
  return { ws: put(ws, desk, [...list, g]), id };
}

export function editGroup(ws: Workspace, desk: string, id: string, change: { name?: string; color?: string; frame?: boolean }): Workspace {
  const list = groupsOf(ws, desk);
  const g = list.find((x) => x.id === id);
  if (!g) return ws;
  const name = change.name !== undefined && clean(change.name) ? freeName(list.filter((x) => x.id !== id).map((x) => x.name), clean(change.name)) : g.name;
  const color = change.color && HEX.test(change.color) ? change.color : g.color;
  const frame = change.frame ?? !!g.frame;
  return put(
    ws,
    desk,
    list.map((x) => {
      if (x.id !== id) return x;
      const { frame: _f, ...rest } = x; // eslint-disable-line @typescript-eslint/no-unused-vars
      return { ...rest, name, ...(color ? { color } : {}), ...(frame ? { frame: true } : {}) };
    }),
  );
}

/**
 * V217 (F-63): Rahmenfarbe aus einer Gruppe. Gruppen mit „Rahmen“ färben ihre Portale; ist ein Portal in mehreren,
 * gilt die hervorgehobene Gruppe, sonst die erste der Liste. Undefined = keine Gruppe färbt den Rahmen.
 */
export function groupFrameOf(ws: Workspace, desk: string, panel: string): { color: string; name: string } | undefined {
  const mine = groupsOf(ws, desk).filter((g) => g.frame && g.color && g.panels.includes(panel));
  if (!mine.length) return undefined;
  const on = ws.groupOn?.[desk];
  const g = mine.find((x) => x.id === on) ?? mine[0];
  return { color: g.color as string, name: g.name };
}

export type RemovedGroup = { desk: string; group: PortalGroup; index: number; wasOn: boolean; cases: string[] };

/** Gruppe löschen; Cases, die auf sie zeigten, verlieren den Verweis. Rückgabe für „Rückgängig“. */
export function removeGroup(ws: Workspace, desk: string, id: string): { ws: Workspace; removed?: RemovedGroup } {
  const list = groupsOf(ws, desk);
  const index = list.findIndex((g) => g.id === id);
  if (index < 0) return { ws };
  const cases = casesOf(ws).filter((c) => c.group === id).map((c) => c.id);
  let next = put(ws, desk, list.filter((g) => g.id !== id));
  if (cases.length) next = { ...next, scenarios: next.scenarios.map((c) => (c.group === id ? dropGroup(c) : c)) };
  return { ws: next, removed: { desk, group: list[index], index, wasOn: ws.groupOn?.[desk] === id, cases } };
}

const dropGroup = <T extends { group?: string }>(c: T): T => {
  const { group: _g, ...rest } = c; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest as T;
};

export function restoreGroup(ws: Workspace, r: RemovedGroup): Workspace {
  const list = groupsOf(ws, r.desk).filter((g) => g.id !== r.group.id);
  list.splice(Math.min(r.index, list.length), 0, r.group);
  let next = put(ws, r.desk, list.slice(0, GROUP_MAX));
  if (r.cases.length) next = { ...next, scenarios: next.scenarios.map((c) => (r.cases.includes(c.id) ? { ...c, group: r.group.id } : c)) };
  return r.wasOn ? setGroupOn(next, r.desk, r.group.id) : next;
}

/** Portal in eine Gruppe aufnehmen bzw. herausnehmen (`on` fehlt = umschalten). */
export function setMember(ws: Workspace, desk: string, id: string, panel: string, on?: boolean): Workspace {
  const list = groupsOf(ws, desk);
  const g = list.find((x) => x.id === id);
  if (!g || !panelsIn(ws.panels, desk).some((p) => p.id === panel)) return ws;
  const has = g.panels.includes(panel);
  const want = on ?? !has;
  if (want === has) return ws;
  return put(ws, desk, list.map((x) => (x.id === id ? { ...x, panels: want ? [...x.panels, panel] : x.panels.filter((p) => p !== panel) } : x)));
}

/** Gruppe hervorheben (null = alle zeigen). Nur Gruppen dieses Desks. */
export function setGroupOn(ws: Workspace, desk: string, id: string | null): Workspace {
  const on = { ...ws.groupOn };
  if (id && (ws.deskGroups?.[desk] ?? []).some((g) => g.id === id)) on[desk] = id;
  else delete on[desk];
  const { groupOn: _o, ...base } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return Object.keys(on).length ? { ...base, groupOn: on } : base;
}

/** Hervorgehobene Gruppe – nur, wenn sie noch mindestens ein Portal hat (sonst wäre der Desk leer). */
export function activeGroupOf(ws: Workspace, desk: string): PortalGroup | undefined {
  const g = groupById(ws, desk, ws.groupOn?.[desk]);
  return g && g.panels.length ? g : undefined;
}

/** Tritt dieses Portal gerade zurück? */
export function recedes(ws: Workspace, desk: string, panel: string): boolean {
  const g = activeGroupOf(ws, desk);
  return !!g && !g.panels.includes(panel);
}

/** Reihum: alle → Gruppe 1 → Gruppe 2 … → alle (nur Gruppen mit Portalen). `dir` -1 rückwärts. */
export function cycleGroup(ws: Workspace, desk: string, dir: 1 | -1 = 1): string | null {
  const ids: (string | null)[] = [null, ...groupsOf(ws, desk).filter((g) => g.panels.length).map((g) => g.id)];
  const at = Math.max(0, ids.indexOf(activeGroupOf(ws, desk)?.id ?? null));
  return ids[(at + dir + ids.length) % ids.length];
}

export function setGroupMode(ws: Workspace, mode: GroupMode): Workspace {
  if (mode === 'dim') {
    const { groupMode: _m, ...base } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
    return base;
  }
  return GROUP_MODES.includes(mode) ? { ...ws, groupMode: mode } : ws;
}

/** G7: Gruppe, die ein Case hervorhebt (null = keine). */
export function setCaseGroup(ws: Workspace, caseId: string, group: string | null): Workspace {
  return { ...ws, scenarios: ws.scenarios.map((c) => (c.id !== caseId ? c : group ? { ...c, group } : dropGroup(c))) };
}

/**
 * V211 (F-64 Rest): Bei „Aus“ füllt die hervorgehobene Gruppe den Desk. Slots, in denen kein Portal sichtbar bleibt,
 * fallen aus dem Baum; ihr Platz geht an die Nachbarn (wie beim Schließen). Nur fürs Zeigen – der gespeicherte
 * Baum bleibt unverändert. Null, wenn nichts wegfällt oder alles wegfiele.
 */
export function fillTree(tree: T.Node | null, slots: readonly { id: string; panels: readonly string[] }[], shows: (panel: string) => boolean): { tree: T.Node; gone: Set<string> } | null {
  if (!tree) return null;
  const gone = new Set(slots.filter((s) => s.panels.length && !s.panels.some(shows)).map((s) => s.id));
  if (!gone.size) return null;
  let next: T.Node | null = tree;
  for (const id of gone) next = next && T.removeLeaf(next, id);
  return next ? { tree: next, gone } : null;
}

/** Beim Wählen eines Cases: hat er eine Gruppe dieses Desks, wird sie hervorgehoben; sonst bleibt alles, wie es ist. */
export function applyCaseGroup(ws: Workspace, desk: string, caseId: string | null): Workspace {
  const c = caseId ? casesOf(ws).find((x) => x.id === caseId) : undefined;
  return c?.group && groupById(ws, desk, c.group) ? setGroupOn(ws, desk, c.group) : ws;
}

// ---------------------------------------------------------------- Laden

export function parseDeskGroups(v: unknown, panelIds: ReadonlySet<string>, winIds: ReadonlySet<string>): Record<string, PortalGroup[]> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out: Record<string, PortalGroup[]> = {};
  const seen = new Set<string>();
  for (const [desk, list] of Object.entries(v as Record<string, unknown>)) {
    if (desk !== '' && !winIds.has(desk)) continue;
    if (!Array.isArray(list)) continue;
    const gs: PortalGroup[] = [];
    for (const x of list) {
      if (!x || typeof x !== 'object') continue;
      const o = x as Record<string, unknown>;
      if (typeof o.id !== 'string' || seen.has(o.id) || typeof o.name !== 'string' || !clean(o.name)) continue;
      seen.add(o.id);
      const panels = Array.isArray(o.panels) ? [...new Set(o.panels.filter((p): p is string => typeof p === 'string' && panelIds.has(p)))] : [];
      gs.push({ id: o.id, name: clean(o.name), ...(typeof o.color === 'string' && HEX.test(o.color) ? { color: o.color } : {}), ...(o.frame === true ? { frame: true } : {}), panels });
      if (gs.length >= GROUP_MAX) break;
    }
    if (gs.length) out[desk] = gs;
  }
  return Object.keys(out).length ? out : undefined;
}

export function parseGroupOn(v: unknown, groups: Record<string, PortalGroup[]> | undefined): Record<string, string> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v) || !groups) return undefined;
  const out: Record<string, string> = {};
  for (const [desk, id] of Object.entries(v as Record<string, unknown>)) if (typeof id === 'string' && groups[desk]?.some((g) => g.id === id)) out[desk] = id;
  return Object.keys(out).length ? out : undefined;
}

export const parseGroupMode = (v: unknown): GroupMode | undefined => (v === 'pause' || v === 'hide' ? v : undefined);
