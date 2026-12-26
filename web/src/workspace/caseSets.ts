/**
 * A504 (F-290 S9, F-53, F-116): Ein Case bekommt eine Liste benannter Portale und ruft sie zusammen auf.
 *
 * `Case.sets` hält nur Ids aus `portalSets`: Seiten werden an einer Stelle gepflegt, auch wenn zwei Cases dasselbe Portal nutzen.
 * Ein in der Übersicht gelöschtes Portal bleibt als Id stehen und zählt nur nicht mit – „Rückgängig“ dort bringt es auch im Case zurück.
 * A507: Mit Layouts hat ein Case nichts zu tun. Die Portale kommen auf den Desk, wie er gerade ist.
 */
import { activeCaseOf, casesOf, pickCase } from './cases';
import { applyCaseGroup, groupById, setMember } from './groups';
import { openSet, panelsOfSet, planOpen, setOf } from './portalSets';
import type { ScreenSetup } from './screen';
import type { Case, PortalSet, Slot, Workspace } from './types';
import { areaOf, fromDock, setStackFront, viewOf } from './workspace';

/** Benannte Portale eines Cases, in der Reihenfolge der Zuordnung; gelöschte fehlen */
export const setsOfCase = (ws: Workspace, c: Case): PortalSet[] => (c.sets ?? []).flatMap((id) => setOf(ws, id) ?? []);
export const casesOfSet = (ws: Workspace, id: string): Case[] => casesOf(ws).filter((c) => c.sets?.includes(id));

/** Zuordnen oder wegnehmen */
export function setCaseSet(ws: Workspace, caseId: string, id: string, on: boolean): Workspace {
  const c = casesOf(ws).find((x) => x.id === caseId); if (!c || !setOf(ws, id) || !!c.sets?.includes(id) === on) return ws;
  const { sets, ...rest } = c; const next = on ? [...(sets ?? []), id] : (sets ?? []).filter((x) => x !== id);
  return { ...ws, scenarios: casesOf(ws).map((x) => (x.id === caseId ? { ...rest, ...(next.length ? { sets: next } : {}) } : x)) };
}

export interface CaseCall { setup: ScreenSetup; /** empfohlene Zahl Slots */ max: number; near?: string }
export interface Called {
  ws: Workspace;
  /** aufgerufene Portale (Ids), neu geöffnete Seiten, Seiten, die nur außerhalb aufgehen */
  sets: string[]; pages: number; out: number;
  /** Portale, die auf einem anderen Desk liegen und dort bleiben */
  away: number;
}

/** Case wählen und seine Portale aufrufen */
export function callCase(ws: Workspace, win: string, caseId: string | null, call: CaseCall): Called {
  let next = pickCase(ws, win, caseId); const c = activeCaseOf(next, win); const sets = c ? setsOfCase(next, c) : [];
  if (!c || !sets.length) return { ws: c ? applyCaseGroup(next, win, c.id) : next, sets: [], pages: 0, out: 0, away: 0 };
  let pages = 0, out = 0, away = 0;
  for (const s of sets) {
    const plan = planOpen(next, s.id, win); pages += plan.missing.length; out += plan.out;
    if (plan.live.length && (plan.live[0]!.win ?? '') !== win) away++;
    next = openSet(next, call.setup, s.id, call.max); // F-292: Was keinen Slot mehr bekommt, liegt im Dock
  }
  // Nach vorn: je Slot das erste Portal dieses Cases, so sind möglichst viele zu sehen. Was im Dock liegt, tauscht mit dem vorderen
  // Portal eines Slots, der noch keines dieses Cases zeigt, zuerst mit dem aktiven (F-292). Eine feste Main Stage bleibt.
  const done = new Set<string>(); const st = next.deskNotes?.[win]?.stage; if (st?.fixed) done.add(st.area);
  for (const s of sets) for (const p of panelsOfSet(next, s.id, win)) {
    const v = viewOf(next, call.setup); let slot = areaOf(v, p.id);
    if (!slot && v.dock.some((x) => x.id === p.id)) {
      const busy = (x: Slot) => done.has(x.id) || x.panels.some((q) => sets.some((k) => k.id === q.set));
      slot = (v.slots.find((x) => x.id === call.near && !busy(x)) ?? v.slots.find((x) => !busy(x)))?.id ?? null;
      if (slot) next = fromDock(next, call.setup, p.id, slot);
    }
    if (!slot || done.has(slot)) continue;
    done.add(slot); next = setStackFront(next, call.setup, p.id, false);
  }
  // Hebt der Case eine Gruppe hervor, gehören seine Portale dazu – sonst träten sie gleich wieder zurück
  if (c.group && groupById(next, win, c.group)) for (const s of sets) for (const p of panelsOfSet(next, s.id, win)) next = setMember(next, win, c.group, p.id, true);
  return { ws: applyCaseGroup(next, win, c.id), sets: sets.map((s) => s.id), pages, out, away };
}
