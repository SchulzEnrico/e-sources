/**
 * V310 (Enrico 12:59): Namensvorschläge hinter „@“ folgen dem Projekt-Filter des Desks.
 * Zeigt der Desk nur ein Projekt („Nur E-Sources“), stehen in den Vorschlägen nur Personen dieses Projekts
 * (Einsätze, Zuständige, Rollen, Stakeholder – wie in den Projektformularen); „ich“ und Claude stehen immer drin.
 * Allgemeine Regel: Wo der Desk ein Projekt filtert, gelten die Personen dieses Projekts.
 */
import type { Person, Workspace } from './types';
import { CLAUDE_ID, claudeOf, meOf, personById, personsWithClaude } from './persons';
import { projectPersons } from './formKit';
import { scopeProject } from './deskProject';

/** Personen für „@“-Vorschläge; `project` = Projekt-Filter des Desks (ohne Filter: alle). */
export function mentionPersons(ws: Workspace, project: string | undefined = scopeProject()): Person[] {
  if (!project || !(ws.projects ?? []).some((p) => p.id === project)) return personsWithClaude(ws);
  const me = meOf(ws);
  const out: Person[] = [me];
  for (const id of projectPersons(ws, project)) {
    const p = personById(ws, id);
    if (p && p.id !== me.id && !p.me && p.id !== CLAUDE_ID && !out.some((x) => x.id === p.id)) out.push(p);
  }
  out.push(claudeOf(ws));
  return out;
}

/**
 * V311 (Vorschlag e aus V310): Die Auswahl „Zuständig“ folgt derselben Regel. Filtert der Desk ein Projekt, stehen dessen
 * Personen (samt mir und Claude) zuerst; alle übrigen folgen unter „Weitere Personen“ – so kann man auch jemand Neues ins
 * Projekt holen. Ohne Filter, oder wenn eine der beiden Gruppen leer wäre: eine Liste wie bisher.
 */
export function scopedPick(ws: Workspace, found: Person[], project: string | undefined = scopeProject()): { first: Person[]; rest: Person[] } {
  if (!project || !(ws.projects ?? []).some((p) => p.id === project)) return { first: found, rest: [] };
  const inProject = new Set(mentionPersons(ws, project).map((p) => p.id));
  const first = found.filter((p) => inProject.has(p.id));
  const rest = found.filter((p) => !inProject.has(p.id));
  return first.length && rest.length ? { first, rest } : { first: found, rest: [] };
}
