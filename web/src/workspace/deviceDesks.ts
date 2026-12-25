/**
 * A522 (F-278, Doc „A522 Eigener Desk je Gerät“, Weg B, G1–G10; Enrico 25.12.2026, 14:23: „Das soll wie ein eigenes Desk behandelt
 * werden“, „außer ich klicke es irgendwo an“, 14:24 „Und andersrum natürlich“): Jedes Gerät hat eigene Desks.
 *
 * Aufbau: Die Desk-Felder oben im Arbeitsstand (`panels`, `layouts`, `pads` …) gehören immer genau einem Gerät, `deskOwner`. Die Desks
 * aller anderen liegen verpackt in `deskSets`, samt ihren Änderungszeiten. `face` tauscht sie aus. So arbeitet die ganze Oberfläche
 * weiter mit denselben Feldern, egal wessen Desk gerade gezeigt wird, und Änderungen landen beim richtigen Gerät.
 *
 * Kommt ein Feld dazu, das zu einem Desk gehört: in `DESK_FIELDS` eintragen (Test a522.geraete.test.ts prüft die Vollständigkeit).
 */
import { asGuest } from './guestMode';
import { addLayoutCopy } from './deviceCopy';
import { PART_OF } from './transferParts';
import type { DeskSet, DeviceInfo, SyncStamps, Workspace } from './types';
import { defaultWorkspace } from './workspace';

type Rec = Record<string, unknown>;
export const DESK_FIELDS = ['panels', 'layouts', 'preferred', 'lines', 'windows', 'areaNames', 'nextNumber', 'nextArea', 'deskGroups', 'groupOn', 'deskProjects', 'pads', 'padDesks', 'deskNotes', 'deskLayouts', 'deskLooks', 'deskSpaces', 'layoutCases', 'activeCase', 'winSetup', 'closed', 'setSlots'] as const satisfies readonly (keyof Workspace)[];
/** Zeiten und Löschvermerke, die mit den Desks wandern */
export const DESK_TIMES = ['desks', 'deskArr', 'deskOf', 'deskLayouts', 'noteLayouts', 'taskLayouts', 'deskLooks', 'deskSpaces', 'layoutCases'] as const;
/** Desk-Teile, die trotzdem allen Geräten gemeinsam gehören */
export const SHARED_DESK_PARTS: readonly (keyof Workspace)[] = (Object.keys(PART_OF) as (keyof Workspace)[]).filter((k) => PART_OF[k] === 'desks' && !(DESK_FIELDS as readonly string[]).includes(k));

// ---------------------------------------------------------------- Dieses Gerät
const ID_KEY = 'esource.device.id';
/** Als Gast hat jeder fremde Rechner denselben Platz, sonst bliebe nach jeder Sitzung ein Gerät mehr übrig */
export const GUEST_ID = 'gast';
/** Kennung dieses Geräts (Browser oder Desktop-App); '' = ohne Speicher */
export function ownDevice(): string {
  if (asGuest()) return GUEST_ID;
  try {
    const old = localStorage.getItem(ID_KEY);
    if (old && /^[\w-]{4,64}$/.test(old)) return old;
    const id = `g-${crypto.randomUUID()}`;
    localStorage.setItem(ID_KEY, id);
    return localStorage.getItem(ID_KEY) === id ? id : '';
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------- Auspacken und einpacken
const pickRec = (r: Rec | undefined, keys: readonly string[], has: boolean): Rec => Object.fromEntries(Object.entries(r ?? {}).filter(([k]) => keys.includes(k) === has));
const syncOf = (t: Rec, gone: Rec): SyncStamps | undefined => {
  const s = { ...(Object.keys(t).length ? { t } : {}), ...(Object.keys(gone).length ? { gone } : {}) } as SyncStamps;
  return Object.keys(s).length ? s : undefined;
};
/** Die gezeigten Desks als Paket */
export function takeSet(ws: Workspace): DeskSet {
  const f = Object.fromEntries(DESK_FIELDS.filter((k) => ws[k] !== undefined).map((k) => [k, ws[k]])) as unknown as DeskSet['f'];
  const sync = syncOf(pickRec(ws.sync?.t, DESK_TIMES, true), pickRec(ws.sync?.gone, DESK_TIMES, true));
  return { f, ...(sync ? { sync } : {}) };
}
export function emptySet(): DeskSet {
  return takeSet({ ...defaultWorkspace() });
}
/** Paket nach oben legen; was vorher dort lag, ist weg (vorher `takeSet`) */
export function putSet(ws: Workspace, s: DeskSet): Workspace {
  const base = emptySet().f as Rec;
  const out: Rec = { ...ws };
  for (const k of DESK_FIELDS) {
    const v = (s.f as Rec)[k] ?? base[k];
    if (v === undefined) delete out[k];
    else out[k] = v;
  }
  const sync = syncOf({ ...pickRec(ws.sync?.t, DESK_TIMES, false), ...s.sync?.t }, { ...pickRec(ws.sync?.gone, DESK_TIMES, false), ...s.sync?.gone });
  if (sync) out.sync = sync;
  else delete out.sync;
  return out as unknown as Workspace;
}
export const setFor = (ws: Workspace, id: string): DeskSet | undefined => (ws.deskOwner === id ? takeSet(ws) : ws.deskSets?.[id]);
const withSets = (ws: Workspace, sets: Record<string, DeskSet>): Workspace => {
  const { deskSets: _s, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return Object.keys(sets).length ? { ...rest, deskSets: sets } : rest;
};
/** Die Desks von `id` zeigen. Ohne Paket beginnt das Gerät leer. Aufrufer lassen das Ergebnis neu lesen (`readFaced` in deviceMerge.ts). */
export function face(ws: Workspace, id: string): Workspace {
  if (!id || ws.deskOwner === id) return ws;
  if (!ws.deskOwner) return { ...ws, deskOwner: id };
  const { [id]: mine, ...others } = { ...ws.deskSets, [ws.deskOwner]: takeSet(ws) };
  return { ...withSets(putSet(ws, mine ?? emptySet()), others), deskOwner: id };
}
/** Späteste Änderung in einem Paket */
export function setTime(s: DeskSet | undefined): number {
  let at = 0;
  for (const m of Object.values(s?.sync?.t ?? {})) for (const f of Object.values(m)) for (const n of Object.values(f)) at = Math.max(at, n);
  for (const m of Object.values(s?.sync?.gone ?? {})) for (const n of Object.values(m)) at = Math.max(at, n);
  return at;
}
export const replaceSets = withSets;
/** Zeigt das Paket irgendetwas? */
export const isBlank = (s: DeskSet | undefined): boolean => !(s?.f.panels ?? []).some((p) => p.tabs.some((t) => t.url || t.note || t.view || t.project || t.doc || t.folder)) && !(s?.f.pads ?? []).some((p) => !p.filler && p.sheets.length > 0);

// ---------------------------------------------------------------- Namen (G10)
export const cleanName = (s: string): string => s.replace(/\s+/g, ' ').trim().slice(0, 40);
/** Geräte, die noch da sind, in der Reihenfolge, in der sie dazukamen; gleiche Namen bekommen eine Nummer */
export function deviceList(ws: Workspace): { id: string; name: string; plain: string }[] {
  const ids = new Set([ws.deskOwner, ...Object.keys(ws.deskSets ?? {}), ...Object.keys(ws.devices ?? {})].filter((x): x is string => !!x));
  const all = [...ids].filter((id) => !ws.devices?.[id]?.gone).sort((a, b) => (ws.devices?.[a]?.c ?? 0) - (ws.devices?.[b]?.c ?? 0) || (a < b ? -1 : 1));
  const used = new Map<string, number>();
  return all.map((id) => {
    const plain = ws.devices?.[id]?.name || 'Gerät';
    const n = (used.get(plain.toLocaleLowerCase('de')) ?? 0) + 1;
    used.set(plain.toLocaleLowerCase('de'), n);
    return { id, plain, name: n > 1 ? `${plain} ${n}` : plain };
  });
}
export const deviceName = (ws: Workspace, id: string | undefined): string => deviceList(ws).find((d) => d.id === id)?.name ?? '';
export function nameDevice(ws: Workspace, id: string, name: string, now: number, auto = false): Workspace {
  const n = cleanName(name);
  const old = ws.devices?.[id];
  if (!id || !n || (old && !old.gone && old.name === n && !!old.auto === auto)) return ws;
  const { gone: _g, auto: _a, ...rest } = old ?? { c: now }; // eslint-disable-line @typescript-eslint/no-unused-vars
  return { ...ws, devices: { ...ws.devices, [id]: { ...rest, name: n, at: now, ...(auto ? { auto: true } : {}) } } };
}
/** Altes Gerät samt seinen Desks aus dem Abgleich nehmen; nie das eigene oder das gerade gezeigte */
export function dropDevice(ws: Workspace, id: string, own: string, now: number): Workspace {
  if (id === own || id === ws.deskOwner) return ws;
  const { [id]: _s, ...sets } = ws.deskSets ?? {}; // eslint-disable-line @typescript-eslint/no-unused-vars
  const old = ws.devices?.[id];
  return { ...withSets(ws, sets), devices: { ...ws.devices, [id]: { name: old?.name ?? '', c: old?.c ?? now, at: now, gone: true } } };
}
/** Beim Start: Dieses Gerät ist angemeldet, hat einen Namen, und der Main Desk zeigt den eigenen Desk (G5, G7). */
export function startHere(ws: Workspace, own: string, name: string, now: number, main: boolean): Workspace {
  if (!own) return ws;
  const shown = main || !ws.deskOwner ? face(ws, own) : ws;
  const d = shown.devices?.[own];
  return !d || d.gone || (d.auto && d.name !== cleanName(name)) ? nameDevice(shown, own, name, now, true) : shown;
}

// ---------------------------------------------------------------- Als Kopie hierher (G4, G6)
/** Main Desk von `from` als Layout in den eigenen Main Desk; ist der leer, liegt die Kopie gleich darauf. Danach zeigt dieses Gerät wieder seinen Desk. */
export function copyHere(ws: Workspace, from: string, own: string, name: string): { ws: Workspace; before: Workspace } | null {
  const src = setFor(ws, from);
  if (!src || from === own) return null;
  const before = face(ws, own);
  return { before, ws: addLayoutCopy(before, putSet(ws, src), name, isBlank({ f: { panels: before.panels.filter((p) => !p.win) } as DeskSet['f'] })) };
}

// ---------------------------------------------------------------- Lesen
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
export function parseDevices(data: Rec): Pick<Workspace, 'deskOwner' | 'deskSets' | 'devices'> {
  const out: Pick<Workspace, 'deskOwner' | 'deskSets' | 'devices'> = {};
  if (typeof data.deskOwner === 'string' && data.deskOwner) out.deskOwner = data.deskOwner;
  if (isObj(data.deskSets)) {
    const sets: Record<string, DeskSet> = {};
    // Der Inhalt wird erst beim Zeigen gelesen (`readFaced`), dann gelten dieselben Prüfungen wie für jeden Desk
    for (const [id, s] of Object.entries(data.deskSets)) if (id !== out.deskOwner && isObj(s) && isObj(s.f) && Array.isArray(s.f.panels)) sets[id] = { f: s.f as unknown as DeskSet['f'], ...(isObj(s.sync) ? { sync: s.sync as SyncStamps } : {}) };
    if (Object.keys(sets).length) out.deskSets = sets;
  }
  if (isObj(data.devices)) {
    const list: Record<string, DeviceInfo> = {};
    for (const [id, d] of Object.entries(data.devices)) if (isObj(d) && typeof d.name === 'string') list[id] = { name: cleanName(d.name), c: Number(d.c) || 0, at: Number(d.at) || 0, ...(d.auto === true ? { auto: true as const } : {}), ...(d.gone === true ? { gone: true as const } : {}) };
    if (Object.keys(list).length) out.devices = list;
  }
  return out;
}
/** Portale der verpackten Desks, damit Zuordnungen der Lesezeichen erhalten bleiben */
export const packedPanelIds = (sets: Record<string, DeskSet> | undefined): string[] =>
  Object.values(sets ?? {}).flatMap((s) => [...s.f.panels, ...Object.values(s.f.deskLayouts ?? {}).flatMap((d) => d.list?.flatMap((l) => l.saved?.panels ?? []) ?? [])].map((p) => p?.id));
