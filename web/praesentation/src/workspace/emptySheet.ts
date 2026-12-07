/**
 * F-241 (V171, Entscheidungs-Doc „V171 – Leere Pads: Auswahl wie im leeren Tab?“, Option B, L1–L9):
 * Ein leeres Sheet im Pad bietet unter dem ES-Zeichen dieselbe Leiste wie der leere Tab – Art wechseln (mit Vorlage bei
 * Kanban) oder ein vorhandenes Sheet hierher holen. Das leere Sheet fällt dabei weg (nur wenn es wirklich leer ist, L5),
 * ein geholtes Sheet wandert aus seinem Pad her (L4). „Rückgängig“ stellt Sheets und Pads wie vorher.
 */
import { createBoard } from './boardTemplates';
import { createView, defaultViewName, deleteView, idsIn, VIEW_BASE, VIEW_BASE_DE, viewById } from './notes';
import { addSheet, padById, padWith, sheetsByPad, sheetTitle, showSheet } from './pads';
import { docById, docsList, docSheet, sheetDoc } from './docs';
import type { NoteView, NoteViewKind, Workspace } from './types';

/** L2: leer = keine Einträge (auch keine erledigten oder archivierten); Notizblock: keine Notizen. */
export function isEmptyView(v: NoteView | undefined): boolean {
  return !!v && idsIn(v).length === 0;
}

/** Trägt das Sheet noch seinen Standardnamen („To-do-Liste“, „Kanban-Board 2“ …)? Dann passt sich der Name an (L3). */
export function hasDefaultName(v: NoteView): boolean {
  // V240 (NF-04 4b): auch der deutsche Standardname zählt, wenn E-Sources auf Englisch läuft
  return [VIEW_BASE[v.kind], VIEW_BASE_DE[v.kind]].some((base) => v.name === base || new RegExp(`^${base.replace(/[-]/g, '\\-')} \\d+$`).test(v.name));
}

/** L3: Sheets für das Rad „Vorhandenes“ – alle außer dem leeren selbst, nach Pad gruppiert, ohne Pad zuletzt. */
export function takeChoices(ws: Workspace, emptyId: string): { view: NoteView; pad?: string }[] {
  return sheetsByPad(ws).filter((x) => x.view.id !== emptyId);
}

/** V193 (W8): Dokumente für das Rad „Vorhandenes“ – neueste zuerst, mit Pad, in dem der Reiter schon liegt. */
export function takeDocChoices(ws: Workspace): { id: string; name: string; kind: string; pad?: string }[] {
  return docsList(ws).map((d) => {
    const pad = padWith(ws, docSheet(d.id));
    return { id: docSheet(d.id), name: d.name, kind: d.kind, ...(pad ? { pad: sheetTitle(ws, pad.active) ?? '' } : {}) };
  });
}

export type EmptyChoice = { kind: NoteViewKind; tpl?: string; id: string } | { take: string };

/** Was „Übernehmen“ täte – `null`, wenn sich nichts ändern würde (gleiche Art, keine Vorlage, nichts gewählt). */
export function choiceChanges(v: NoteView, c: EmptyChoice): boolean {
  if ('take' in c) return c.take !== v.id;
  return c.kind !== v.kind || (c.kind === 'kanban' && !!c.tpl);
}

/** Stand vor dem Tausch – „Rückgängig“ setzt Sheets, Pads und ihre Plätze zurück. */
export type EmptyUndo = { noteViews?: NoteView[]; pads?: Workspace['pads']; padDesks?: Workspace['padDesks']; made: string };

export type EmptyResult = { ok: true; ws: Workspace; id: string; undo: EmptyUndo } | { ok: false; reason: 'missing' | 'notEmpty' | 'same' };

/** „Übernehmen“: leeres Sheet `emptyId` im Pad `padId` durch eine andere Art bzw. ein vorhandenes Sheet ersetzen. */
export function replaceEmpty(ws: Workspace, padId: string, emptyId: string, c: EmptyChoice): EmptyResult {
  const p = padById(ws, padId);
  const v = viewById(ws, emptyId);
  if (!p || !v || !p.sheets.includes(emptyId)) return { ok: false, reason: 'missing' };
  if (!isEmptyView(v)) return { ok: false, reason: 'notEmpty' };
  if (!choiceChanges(v, c)) return { ok: false, reason: 'same' };
  const undo: EmptyUndo = { noteViews: ws.noteViews, pads: ws.pads, padDesks: ws.padDesks, made: '' };
  const index = p.sheets.indexOf(emptyId);
  // erst das leere Sheet entfernen (damit der Standardname frei wird), dann das neue an seinen Platz
  const out: Workspace = { ...ws, pads: ws.pads?.map((x) => (x.id === padId ? { ...x, sheets: x.sheets.filter((s) => s !== emptyId) } : x)) };
  // der Eingang ist nicht löschbar (K14 I2) – er bleibt dann nur aus dem Pad genommen in der Library
  let next = deleteView(out, emptyId)?.ws ?? out;
  let id: string;
  if ('take' in c) {
    // V193 (W8): auch ein Dokument (`doc:<Id>`) lässt sich als Reiter holen
    const d = sheetDoc(c.take);
    if (!(d ? docById(next, d) : viewById(next, c.take))) return { ok: false, reason: 'missing' };
    id = c.take;
  } else {
    const name = hasDefaultName(v) ? undefined : v.name;
    const made = c.kind === 'kanban' ? createBoard(next, c.tpl, { id: c.id, ...(name ? { name } : {}) }) : createView(next, c.kind, name ?? defaultViewName(next, c.kind), { id: c.id });
    next = made.ws;
    id = made.id;
    undo.made = id;
  }
  // das Pad bleibt stehen (auch wenn das leere Sheet sein einziges war) – addSheet legt das neue an dieselbe Stelle
  const r = addSheet(next, padId, id, index);
  if (!r.ok) return { ok: false, reason: 'missing' };
  return { ok: true, ws: showSheet(r.ws, padId, id), id, undo };
}

/** „Rückgängig“: nur solange das Ergebnis selbst noch leer ist (sonst ginge Neues verloren). */
export function undoEmpty(ws: Workspace, u: EmptyUndo): Workspace | null {
  if (u.made && !isEmptyView(viewById(ws, u.made))) return null;
  const out: Workspace = { ...ws, noteViews: u.noteViews, pads: u.pads, padDesks: u.padDesks };
  if (!u.noteViews) delete out.noteViews;
  if (!u.pads) delete out.pads;
  if (!u.padDesks) delete out.padDesks;
  return out;
}

/** Liegt ein geholtes Sheet gerade in einem anderen Pad? (für den Hinweis „wandert aus …“) */
export const fromPad = (ws: Workspace, sheetId: string, padId: string) => {
  const o = padWith(ws, sheetId);
  return o && o.id !== padId ? o : undefined;
};
