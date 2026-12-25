/** A522 (F-278): Stände aus dem Abgleich, wenn jedes Gerät eigene Desks hat. Baut auf `deviceDesks.ts` (Aufbau) und `merge.ts` auf. */
import { emptySet, face, ownDevice, putSet, replaceSets, setFor, setTime, takeSet } from './deviceDesks';
import { type MergeResult, mergeWorkspaces } from './merge';
import { carrySets } from './setNames';
import { parseWorkspace } from './storage';
import type { DeskSet, DeviceInfo, Workspace } from './types';

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Desks eines Geräts zeigen und lesen wie frisch geladen: Verweise auf inzwischen gelöschte Notizen und Sheets fallen dabei weg */
export function readFaced(ws: Workspace, id: string): Workspace {
  const f = face(ws, id);
  return f === ws ? ws : (parseWorkspace(JSON.parse(JSON.stringify(f))) ?? ws);
}

/**
 * Stand von dort so drehen, dass oben dieselben Desks liegen wie hier. `known` = dort liegen schon Desks dieses Geräts; fehlen sie,
 * gelten die von hier, und der Aufrufer sendet danach. Ein Stand ohne `deskOwner` ist von vor A522: Er gilt für dieses Gerät (G7).
 */
export function receive(there: Workspace, here: Workspace, own = ownDevice()): { ws: Workspace; known: boolean } {
  const id = here.deskOwner;
  if (!id) return { ws: there, known: true };
  if (!there.deskOwner) return { ws: { ...there, deskOwner: id }, known: false };
  if (setFor(there, id)) return { ws: readFaced(there, id), known: !own || !!setFor(there, own) };
  return { ws: { ...putSet(face(there, id), takeSet(here)), deskOwner: id }, known: false };
}

function mergeDevices(a: Workspace['devices'], b: Workspace['devices']): Workspace['devices'] {
  const out: Record<string, DeviceInfo> = { ...a };
  for (const [id, y] of Object.entries(b ?? {})) {
    const x = out[id];
    const w = !x || y.at > x.at ? y : x;
    out[id] = { ...w, c: Math.min(x?.c || y.c, y.c || x?.c || 0) };
  }
  return Object.keys(out).length ? out : undefined;
}

type Opts = Parameters<typeof mergeWorkspaces>[2];
/** Pakete der übrigen Geräte: je Gerät das später geänderte; haben beide Seiten seit dem letzten Abgleich geändert, wird zusammengeführt */
export function mergeSets(here: Workspace, there: Workspace, o: Opts, gone: Workspace['devices']): Record<string, DeskSet> {
  const out: Record<string, DeskSet> = {};
  for (const id of new Set([...Object.keys(here.deskSets ?? {}), ...Object.keys(there.deskSets ?? {})])) {
    if (id === here.deskOwner) continue;
    const h = here.deskSets?.[id];
    const t = there.deskSets?.[id];
    let s = (h ?? t)!;
    if (h && t && !same(h, t)) {
      const ht = setTime(h);
      const tt = setTime(t);
      s = ht > o.syncedAt && tt > o.syncedAt ? takeSet(mergeWorkspaces(face(here, id), face(there, id), { ...o, first: false }).ws) : ht > tt ? h : t;
    }
    const d = gone?.[id];
    if (d?.gone && setTime(s) <= d.at) continue;
    out[id] = s;
  }
  return out;
}

/** Wie `mergeWorkspaces`, dazu die Desks aller Geräte. `there` kommt aus `receive`. */
export function mergeSynced(here: Workspace, there: Workspace, o: Opts): MergeResult {
  const r = mergeWorkspaces(here, there, o);
  // A524: `carrySets` zieht die eigenen Portale nach, wenn dort eine Collection umbenannt oder zusammengelegt wurde
  if (!here.deskOwner) return { ...r, ws: carrySets(here, r.ws) };
  const devices = mergeDevices(here.devices, there.devices);
  return { ...r, ws: carrySets(here, { ...replaceSets(r.ws, mergeSets(here, there, o, devices)), deskOwner: here.deskOwner, ...(devices ? { devices } : {}) }) };
}

/** Beim Zurückholen und bewussten Senden: Die Desks der anderen Geräte bleiben, wie sie zuletzt waren */
export function keepOthers(next: Workspace, now: Workspace): Workspace {
  if (!now.deskOwner) return next;
  const devices = mergeDevices(next.devices, now.devices);
  return { ...replaceSets(next, now.deskSets ?? {}), deskOwner: now.deskOwner, ...(devices ? { devices } : {}) };
}
/** Frühere Fassung für dieses Gerät: seine Desks von damals; ein Stand von vor A522 kennt nur gemeinsame Desks, die gelten dann hier */
export function fromVersion(old: Workspace, now: Workspace): Workspace {
  return keepOthers(receive(old, now).ws, now);
}
/** Ganze Datei laden: eigene Desks daraus; ist es die Datei eines anderen Geräts, kommt sein Desk als Kopie auf dieses */
export function fromFile(file: Workspace, own = ownDevice()): Workspace {
  if (!own) return file;
  if (!file.deskOwner) return { ...file, deskOwner: own };
  if (setFor(file, own)) return readFaced(file, own);
  return { ...file, deskSets: { ...file.deskSets, [file.deskOwner]: takeSet(file) }, deskOwner: own };
}
/** G6: Ein neues Gerät beginnt mit leerem Desk */
export const blankHere = (ws: Workspace): Workspace => putSet(ws, emptySet());
