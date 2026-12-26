/**
 * A543 (F-290, zu P16): „Case schließen“ zurücknehmen. Erneutes Aufrufen baut den Desk aus dem Plan neu auf, „Rückgängig“ bringt ihn dagegen
 * genau so zurück, wie er beim Schließen lag: Portale mit ihren Tabs, Größen, Dock, Pads.
 *
 * Gemerkt wird nur der Stand von vorher (unveränderlich, kostet nichts), im Fenster und nicht im Arbeitsstand. Zurück kommt allein, was zu
 * diesem Desk gehört. Alles andere, was seitdem geändert wurde, bleibt.
 */
import { setDeskSpace } from './afterWork';
import { caseIdOf } from './caseDeskId';
import { caseIsOpen, closeCase } from './caseOpen';
import { restSpace } from './caseSpaces';
import { casesOf, pickCase } from './cases';
import { cleanBindings } from './deskProject';
import { padsOf, tabAlive } from './pads';
import * as T from './tree';
import type { Arrangement, Workspace } from './types';

export interface CaseGone { win: string; at: number; before: Workspace }

export const caseGone = (ws: Workspace, win: string, at = Date.now()): CaseGone | undefined => (closeCase(ws, win) === ws || !ws.windows.some((w) => w.id === win) ? undefined : { win, at, before: ws });
/** Geht das noch? Nicht, wenn der Case inzwischen gelöscht oder wieder aufgerufen ist */
export const canReopen = (ws: Workspace, g: CaseGone): boolean => casesOf(ws).some((c) => c.id === caseIdOf(g.win)) && !caseIsOpen(ws, caseIdOf(g.win));

export function reopenCase(ws: Workspace, g: CaseGone): Workspace {
  if (!canReopen(ws, g)) return ws;
  const { win, before } = g; const c = casesOf(ws).find((x) => x.id === caseIdOf(win))!; const mine = (k: string) => k.startsWith(`${win}/`);
  const sets = new Set((ws.portalSets ?? []).map((s) => s.id)); const have = new Set(ws.panels.map((p) => p.id));
  const panels = before.panels.filter((p) => p.win === win && !have.has(p.id)).map((p) => { if (!p.set || sets.has(p.set)) return p; const { set: _s, ...rest } = p; return rest; }); // eslint-disable-line @typescript-eslint/no-unused-vars
  // Pads, deren Sheets es nicht mehr gibt, bleiben weg, auch ihr Platz in der Anordnung
  const was = padsOf(before).filter((p) => p.desk === win); const havePads = new Set(padsOf(ws).map((p) => p.id));
  const pads = was.filter((p) => !havePads.has(p.id)).flatMap((p) => { const sheets = p.sheets.filter((s) => tabAlive(ws, s)); return sheets.length ? [{ ...p, sheets, active: sheets.includes(p.active) ? p.active : sheets[0]! }] : []; });
  const lost = new Set(was.filter((p) => !pads.some((q) => q.id === p.id)).map((p) => p.id));
  const tidy = (a: Arrangement): Arrangement => {
    const out = Object.entries(a.pads ?? {}).filter(([, id]) => lost.has(id)).map(([leaf]) => leaf); if (!out.length || !a.pads) return a;
    const tree = out.reduce<T.Node | null>((t, leaf) => t && T.removeLeaf(t, leaf), a.tree); const { pads: all, ...rest } = a; const left = Object.fromEntries(Object.entries(all).filter(([leaf]) => !out.includes(leaf)));
    return { ...rest, tree: tree ?? a.tree, ...(Object.keys(left).length ? { pads: left } : {}) };
  };
  const at = before.windows.findIndex((w) => w.id === win); const windows = [...ws.windows]; windows.splice(Math.min(at, windows.length), 0, { ...before.windows[at]!, name: c.name });
  const back: Workspace = {
    ...ws, panels: [...ws.panels, ...panels], windows,
    layouts: { ...ws.layouts, ...Object.fromEntries(Object.entries(before.layouts).filter(([k]) => mine(k)).map(([k, a]) => [k, tidy(a)])) },
    preferred: { ...ws.preferred, ...Object.fromEntries(Object.entries(before.preferred).filter(([k]) => mine(k))) },
    winSetup: { ...ws.winSetup, ...(before.winSetup?.[win] ? { [win]: before.winSetup[win] } : {}) },
  };
  if (pads.length) back.pads = [...padsOf(ws), ...pads];
  for (const k of ['padDesks', 'deskNotes', 'deskLayouts', 'deskGroups', 'groupOn', 'deskProjects', 'deskLooks', 'setSlots'] as const) {
    const r = before[k] as Record<string, unknown> | undefined; if (r && win in r) (back as unknown as Record<string, unknown>)[k] = { ...(ws[k] as Record<string, unknown> | undefined), [win]: r[win] };
  }
  const ids = new Set(panels.map((p) => p.id)); const linked = new Map(before.bookmarks.map((b) => [b.id, b.panels.filter((p) => ids.has(p))]));
  if ([...linked.values()].some((l) => l.length)) back.bookmarks = ws.bookmarks.map((b) => { const add = (linked.get(b.id) ?? []).filter((p) => !b.panels.includes(p)); return add.length ? { ...b, panels: [...b.panels, ...add] } : b; });
  return cleanBindings(pickCase(setDeskSpace(back, win, restSpace(ws, c)), win, c.id));
}

/** Zuletzt geschlossener Case dieses Fensters, für Alt/⌥+Z („was man schließt, kommt damit zurück“) */
let last: CaseGone | undefined;
export const noteCaseGone = (g: CaseGone | undefined): void => { last = g; };
/** nur, wenn seitdem kein Portal oder Tab geschlossen wurde (`closedAt` = jüngster Eintrag in „Zuletzt geschlossen“) */
export const lastCaseGone = (ws: Workspace, closedAt = 0): CaseGone | undefined => (last && last.at >= closedAt && canReopen(ws, last) ? last : undefined);
