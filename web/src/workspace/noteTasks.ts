/**
 * V289 (F-273, Vorschlag Claude – Recherche/Notizen → Tasks): Die offenen Punkte ☐ einer Notiz als Aufgaben in ein
 * Aufgaben-Sheet (To-do, Kanban, Matrix) übernehmen. Jede Aufgabe trägt den Punkt als Titel und im Text einen Verweis
 * `[[…]]` zurück auf die Notiz – so steht die Notiz bei der Aufgabe, und die Notiz zeigt die Aufgaben unter
 * „Erwähnt in“ (F-268). Punkte, die im Ziel-Sheet schon als Aufgabe stehen (gleicher Titel), werden übersprungen, damit
 * zweimaliges Übernehmen nichts doppelt anlegt. Rein (ohne Browser), für Tests.
 */
import * as ND from './noteDoc';
import { idsIn, noteById, titleOf, viewsOf } from './notes';
import { isTaskSheet } from './taskDesk';
import type { NoteView, Workspace } from './types';

/** Offene Punkte ☐ des Textes als schlichte Titel (Formatierung weg, Verweise als Titel), ohne leere und doppelte. */
export function openPoints(md: string, title?: (id: string) => string | undefined): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const b of ND.parseDoc(md)) {
    if (b.k !== 'task' || b.done) continue;
    const t = ND.plainOf(ND.parseInline(ND.refsPlain(b.text, title))).replace(/\s+/g, ' ').trim();
    const key = t.toLowerCase();
    if (!t || seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/** Ziele: alle Aufgaben-Sheets; Sheets, in denen die Notiz selbst steht, zuerst, sonst nach Name. */
export function taskTargets(ws: Workspace, noteId: string, q = ''): NoteView[] {
  const s = q.trim().toLowerCase();
  const all = viewsOf(ws).filter((v) => isTaskSheet(v) && (!s || v.name.toLowerCase().includes(s)));
  const home = (v: NoteView) => (idsIn(v).includes(noteId) ? 0 : 1);
  return all.sort((a, b) => home(a) - home(b) || a.name.localeCompare(b.name));
}

/** Welche Punkte neu sind und welche im Sheet schon als Aufgabe (gleicher Titel, Groß/klein egal) stehen. */
export function splitPoints(ws: Workspace, v: NoteView, points: string[]): { add: string[]; skip: string[] } {
  const have = new Set(
    idsIn(v)
      .map((id) => noteById(ws, id))
      .filter((n) => !!n)
      .map((n) => titleOf(n!).trim().toLowerCase()),
  );
  const add: string[] = [];
  const skip: string[] = [];
  for (const p of points) (have.has(p.toLowerCase()) ? skip : add).push(p);
  return { add, skip };
}

/** Text der neuen Aufgabe: Herkunft als Verweis auf die Notiz. */
export const pointBody = (label: string, noteTitle: string, noteId: string): string => `${label} ${ND.refMd(noteTitle, noteId)}`;
