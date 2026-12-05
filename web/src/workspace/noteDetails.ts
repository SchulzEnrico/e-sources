/**
 * V272 (F-267 Schritt 3): Notiz im schmalen Pad – die Angaben (Zustand, Termine, Erinnerung, Dokumente, Zuständig,
 * Projekt, Quellen) stehen zugeklappt in einer Zeile „Details“, damit die Schreibfläche oben steht. Diese Datei
 * liefert die kurze Zusammenfassung dieser Zeile (reine Funktion mit Test); die Oberfläche steht in `NoteTab.tsx`.
 */
import type { Note, Workspace } from './types';
import { docsOfNote } from './docs';
import { assigneeOf, ME_ID, personById } from './persons';
import { projectById } from './projects';
import { NOTE_DETAILS_TEXT as T, NOTE_TEXT } from './terms';

/** Unter dieser Breite (CSS-Pixel der Notiz) klappen die Angaben in die Zeile „Details“. */
export const NOTE_DETAILS_NARROW = 560;

const day = (iso: string) => {
  const [, m, d] = iso.split('-');
  return d && m ? `${d}.${m}.` : iso;
};

/** Teile der Zusammenfassung in fester Reihenfolge – nur was gesetzt ist („offen“ und „ich“ gelten als nicht gesetzt). */
export function detailBits(ws: Workspace, n: Note): string[] {
  const out: string[] = [];
  if (n.state && n.state !== 'open') out.push(NOTE_TEXT.states[n.state] ?? n.state);
  if (n.due) out.push(T.due(day(n.due)));
  if (n.important) out.push(NOTE_TEXT.important);
  if (n.urgent) out.push(NOTE_TEXT.urgent);
  if (n.remind || n.place) out.push(T.remind);
  const docs = docsOfNote(ws, n).length;
  if (docs) out.push(T.docs(docs));
  const who = assigneeOf(n);
  if (who && who !== ME_ID) {
    const p = personById(ws, who);
    if (p && !p.me) out.push(p.name);
  }
  const pj = projectById(ws, n.project);
  if (pj) out.push(pj.name);
  const src = n.sources?.length ?? 0;
  if (src) out.push(T.sources(src));
  return out;
}

export const detailLine = (ws: Workspace, n: Note): string => detailBits(ws, n).join(' · ') || T.none;
