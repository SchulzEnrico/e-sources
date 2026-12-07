/**
 * V283 (F-268, Entscheidung Doc V282 „Notizen verknüpfen“, Option B mit V1–V7): Verweise zwischen Notizen
 * (und auf Dokumente) im Text als `[[Titel|Kennung]]`. Kennung einer Notiz = ihre Id, eines Dokuments `d:<Id>`.
 * Rückverweise („Erwähnt in“) werden aus allen Notiztexten berechnet – kein eigenes Feld, Dateiformat bleibt.
 */
import type { Note, NoteState, Workspace } from './types';
import { isTaskSheet } from './taskDesk';
import { notesOf, noteById, titleOf, viewsOf, idsIn, shownNote } from './notes';
import { docById, docsOf } from './docs';
import * as ND from './noteDoc';

export const DOC_REF = 'd:';
/** Öffnen einer Notiz aus einem Verweis (Ereignis am Fenster, detail = Notiz-Id) – App zeigt sie sichtbar als Kartenfenster. */
export const NOTE_OPEN_EVENT = 'es-note-open';
/** Höchstens so viele Treffer je Gruppe in der Auswahl. */
export const REF_PICK_MAX = 6;

export type RefKind = 'note' | 'doc';
export interface RefItem {
  kind: RefKind;
  /** Kennung im Text (Notiz-Id bzw. `d:<Dokument-Id>`) */
  id: string;
  title: string;
}
export interface RefLook {
  kind: RefKind;
  title: string;
  /** gelöscht bzw. hier (noch) nicht vorhanden (V7: Chip durchgestrichen, Text bleibt) */
  gone: boolean;
  /**
   * V292 (allgemeine Regel „Ein Verweis auf eine Aufgabe zeigt ihren Stand“): Zustand, wenn das Ziel eine Aufgabe
   * (Notiz in einem Aufgaben-Sheet) ist und nicht mehr „offen“ – z. B. „in Arbeit“, „in Prüfung“, „erledigt“.
   */
  state?: NoteState;
}

export const isDocRef = (id: string): boolean => id.startsWith(DOC_REF);
const plainTitle = (n: Note) => titleOf(n) || '';

/** Was ein Verweis gerade zeigt: aktueller Titel bzw. Dateiname; fehlt das Ziel, der gespeicherte Titel, „gone“. */
export function refLook(ws: Workspace, id: string, stored: string): RefLook {
  if (isDocRef(id)) {
    const d = docById(ws, id.slice(DOC_REF.length));
    return { kind: 'doc', title: d?.name ?? stored, gone: !d };
  }
  const n = noteById(ws, id);
  const st = n && n.state && n.state !== 'open' && viewsOf(ws).some((v) => isTaskSheet(v) && idsIn(v).includes(id)) ? n.state : undefined;
  return { kind: 'note', title: (n && plainTitle(n)) || stored, gone: !n, ...(st ? { state: st } : {}) };
}

/** V4 „Erwähnt in“: Notizen, deren gespeicherter Text auf `id` verweist – ohne die Notiz selbst, zuletzt geänderte zuerst. */
export function mentionsOf(ws: Workspace, id: string): Note[] {
  const tag = `|${id}]]`;
  return notesOf(ws)
    .filter((n) => n.id !== id && !n.unsaved && n.text.includes(tag) && ND.refIds(n.text).includes(id))
    .sort((a, b) => b.changed - a.changed);
}

export interface Mention {
  note: Note;
  /** Titel, wie die verweisende Notiz ihn gerade zeigt (mit Entwurf) */
  title: string;
  /** Verweis steht nur im Entwurf (noch nicht gespeichert) */
  draft: boolean;
}

/**
 * V284 (F-268 Feinschliff): „Erwähnt in“ zählt auch Verweise, die erst im Entwurf stehen – gespeicherte zuerst als solche,
 * sonst als „Entwurf“ gekennzeichnet. Ein leerer, nie gespeicherter Entwurf zählt nicht (er hätte keinen Text).
 */
export function mentionsLive(ws: Workspace, id: string): Mention[] {
  const tag = `|${id}]]`;
  const out: Mention[] = [];
  for (const n of notesOf(ws)) {
    if (n.id === id) continue;
    const shown = shownNote(n);
    const saved = !n.unsaved && n.text.includes(tag) && ND.refIds(n.text).includes(id);
    const live = !saved && shown.text.includes(tag) && ND.refIds(shown.text).includes(id);
    if (saved || live) out.push({ note: n, title: plainTitle(shown), draft: !saved });
  }
  return out.sort((a, b) => Number(a.draft) - Number(b.draft) || b.note.changed - a.note.changed);
}

const fits = (title: string, words: string[]) => {
  const t = title.toLowerCase();
  return words.every((w) => t.includes(w));
};

/**
 * V2/V6: Auswahl nach `[[` – Notizen und Dokumente getrennt; Titel, die mit der Eingabe beginnen, zuerst, sonst zuletzt
 * geändert. Ohne die eigene Notiz, ohne Entwürfe, die nie gespeichert wurden, ohne Archiviertes. `exact` = es gibt schon eine
 * Notiz mit genau diesem Titel (dann kein „Neue Notiz … anlegen“, V5).
 */
export function refChoices(ws: Workspace, query: string, self?: string, max = REF_PICK_MAX): { notes: RefItem[]; docs: RefItem[]; exact: boolean } {
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const rank = (title: string, at: number): [number, number] => [q && title.toLowerCase().startsWith(q) ? 0 : 1, -at];
  const cmp = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1];
  const notes = notesOf(ws)
    .filter((n) => n.id !== self && !n.unsaved && n.state !== 'archived')
    .map((n) => ({ n, title: plainTitle(n) }))
    .filter((x) => x.title && fits(x.title, words))
    .sort((a, b) => cmp(rank(a.title, a.n.changed), rank(b.title, b.n.changed)));
  const docs = docsOf(ws)
    .filter((d) => fits(d.name, words))
    .sort((a, b) => cmp(rank(a.name, Date.parse(a.at) || 0), rank(b.name, Date.parse(b.at) || 0)));
  return {
    notes: notes.slice(0, max).map((x) => ({ kind: 'note', id: x.n.id, title: x.title })),
    docs: docs.slice(0, max).map((d) => ({ kind: 'doc', id: DOC_REF + d.id, title: d.name })),
    exact: !!q && notes.some((x) => x.title.toLowerCase() === q),
  };
}

/** V5: Sheet für eine neue Notiz aus einem Verweis – das gezeigte bzw. das der schreibenden Notiz, sonst ein Notizblock. */
export function sheetForNew(ws: Workspace, from?: string, sheet?: string): string | undefined {
  const views = viewsOf(ws);
  if (sheet && views.some((v) => v.id === sheet)) return sheet;
  return (from ? views.find((v) => idsIn(v).includes(from)) : undefined)?.id ?? views.find((v) => v.kind === 'block')?.id ?? views[0]?.id;
}

/** Export (Markdown, Dokument, Bericht): Verweise als aktueller Titel. */
export const refsAsTitles = (ws: Workspace, md: string): string => ND.refsPlain(md, (id) => refLook(ws, id, '').title || undefined);

/** V2: „[[“ und Suchtext direkt vor der Schreibmarke – Ergebnis: Suchtext, sonst null. Verweis-Chips stehen als \u0001 (trennen). */
export const refQuery = (before: string): string | null => /\[\[([^[\]|\n\u0001]{0,60})$/.exec(before)?.[1] ?? null;
