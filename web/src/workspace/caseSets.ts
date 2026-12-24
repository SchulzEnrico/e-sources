/**
 * A504 (F-290 S9, F-53, F-116): Ein Case bekommt eine Liste benannter Portale und ruft sie zusammen auf.
 *
 * `Case.sets` hält nur Ids aus `portalSets`: Seiten werden an einer Stelle gepflegt, auch wenn zwei Cases dasselbe Portal nutzen.
 * Ein in der Übersicht gelöschtes Portal bleibt als Id stehen und zählt nur nicht mit – „Rückgängig“ dort bringt es auch im Case zurück.
 * Reihenfolge beim Aufrufen: zuerst das Layout (es baut den Desk um), dann kommen die Portale dazu.
 */
import { type CasePick, activeCaseOf, casesOf, layoutsForCase, pickCase } from './cases';
import { layoutsOf, switchLayout } from './deskLayouts';
import { applyCaseGroup, groupById, setMember } from './groups';
import { openSet, panelsOfSet, planOpen, setOf } from './portalSets';
import type { ScreenSetup } from './screen';
import type { Case, PortalSet, Workspace } from './types';
import { STACK_MAX, areaOf, setStackFront, viewOf } from './workspace';

/** Benannte Portale eines Cases, in der Reihenfolge der Zuordnung; gelöschte fehlen */
export const setsOfCase = (ws: Workspace, c: Case): PortalSet[] => (c.sets ?? []).flatMap((id) => setOf(ws, id) ?? []);
export const casesOfSet = (ws: Workspace, id: string): Case[] => casesOf(ws).filter((c) => c.sets?.includes(id));

/** Zuordnen oder wegnehmen */
export function setCaseSet(ws: Workspace, caseId: string, id: string, on: boolean): Workspace {
  const c = casesOf(ws).find((x) => x.id === caseId); if (!c || !setOf(ws, id) || !!c.sets?.includes(id) === on) return ws;
  const { sets, ...rest } = c; const next = on ? [...(sets ?? []), id] : (sets ?? []).filter((x) => x !== id);
  return { ...ws, scenarios: casesOf(ws).map((x) => (x.id === caseId ? { ...rest, ...(next.length ? { sets: next } : {}) } : x)) };
}

export interface CaseCall { setup: ScreenSetup; /** empfohlene Zahl Slots */ max: number; near?: string; /** gewähltes Layout, wenn mehrere dazugehören */ layout?: string }
export interface Called extends CasePick {
  /** aufgerufene Portale (Ids), neu geöffnete Seiten, Seiten, die nur außerhalb aufgehen */
  sets: string[]; pages: number; out: number;
  /** Portale, die auf einem anderen Desk liegen und dort bleiben */
  away: number;
  /** mehrere Layouts, keins davon aktiv: Die Portale kommen, sobald eins gewählt ist */
  waits: boolean;
}

/** Slot für das nächste Portal, wenn kein neuer mehr passt: der mit den wenigsten Portalen dieses Cases, zuerst der aktive */
function slotFor(ws: Workspace, setup: ScreenSetup, mine: ReadonlySet<string>, near?: string): string | undefined {
  const slots = viewOf(ws, setup).slots; const from = Math.max(0, slots.findIndex((s) => s.id === near));
  const count = (s: (typeof slots)[number]) => s.panels.filter((p) => mine.has(p.set ?? '')).length;
  return [...slots.slice(from), ...slots.slice(0, from)].filter((s) => s.panels.length < STACK_MAX).sort((a, b) => count(a) - count(b))[0]?.id;
}

/** Case wählen und seine Portale aufrufen */
export function callCase(ws: Workspace, win: string, caseId: string | null, call: CaseCall): Called {
  let pick = pickCase(ws, win, caseId); const c = activeCaseOf(pick.ws, win); const none = { sets: [], pages: 0, out: 0, away: 0, waits: false };
  const to = call.layout && layoutsForCase(pick.ws, win, c?.id ?? '').find((l) => l.id === call.layout);
  if (to) pick = { ws: switchLayout(pick.ws, win, to.id), offer: [], switched: to };
  if (!c) return { ...pick, ...none };
  const sets = setsOfCase(pick.ws, c); const waits = !to && pick.offer.length > 1 && !pick.offer.some((l) => l.id === layoutsOf(pick.ws, win).active);
  if (waits || !sets.length) return { ...pick, ws: applyCaseGroup(pick.ws, win, c.id), ...none, waits: waits && !!sets.length };
  let next = pick.ws; let pages = 0, out = 0, away = 0; const mine = new Set(sets.map((s) => s.id));
  for (const s of sets) {
    const plan = planOpen(next, s.id, win); pages += plan.missing.length; out += plan.out;
    if (plan.live.length && (plan.live[0]!.win ?? '') !== win) away++;
    next = openSet(next, call.setup, s.id, call.max, slotFor(next, call.setup, mine, call.near));
  }
  // Im Stapel nach vorn: je Slot das erste Portal dieses Cases, so sind möglichst viele zu sehen
  const done = new Set<string>();
  for (const s of sets) for (const p of panelsOfSet(next, s.id, win)) {
    const slot = areaOf(viewOf(next, call.setup), p.id); if (!slot || done.has(slot)) continue;
    done.add(slot); next = setStackFront(next, call.setup, p.id);
  }
  // Hebt der Case eine Gruppe hervor, gehören seine Portale dazu – sonst träten sie gleich wieder zurück
  if (c.group && groupById(next, win, c.group)) for (const s of sets) for (const p of panelsOfSet(next, s.id, win)) next = setMember(next, win, c.group, p.id, true);
  return { ...pick, ws: applyCaseGroup(next, win, c.id), sets: sets.map((s) => s.id), pages, out, away, waits: false };
}
