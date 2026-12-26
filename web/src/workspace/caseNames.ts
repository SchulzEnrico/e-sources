/**
 * A543 (F-290): Sheets, die beim Anlegen nach dem Case benannt wurden („To-do Kunde XY“), heißen nach dem Umbenennen wieder wie er. Gemeint
 * sind nur Sheets aus seinem Plan oder von seinem Desk, deren Name noch genau so lautet. Selbst vergebene Namen bleiben.
 */
import { caseDesk } from './caseDeskId';
import { casesOf } from './cases';
import { viewsOf } from './notes';
import { padsOf } from './pads';
import { PLAN_EDIT_TEXT } from './terms';
import type { Workspace } from './types';

export function sheetsFollow(before: Workspace, after: Workspace, caseId: string): Workspace {
  const old = casesOf(before).find((c) => c.id === caseId); const now = casesOf(after).find((c) => c.id === caseId); if (!old || !now || old.name === now.name) return after;
  const mine = new Set([...(now.plan?.pads ?? []).flatMap((p) => p.sheets), ...padsOf(after).filter((p) => p.desk === caseDesk(caseId)).flatMap((p) => p.sheets)]);
  const names = Object.values(PLAN_EDIT_TEXT.newNames).map((f) => [f(old.name), f(now.name)] as const); const taken = new Set(viewsOf(after).map((v) => v.name)); let hit = false;
  const noteViews = viewsOf(after).map((v) => {
    const to = mine.has(v.id) ? names.find(([a]) => a === v.name)?.[1].slice(0, 80) : undefined; if (!to || taken.has(to)) return v;
    hit = true; taken.add(to); return { ...v, name: to };
  });
  return hit ? { ...after, noteViews } : after;
}
