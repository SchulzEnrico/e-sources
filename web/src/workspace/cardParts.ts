/**
 * V273 (F-267, allgemeine Regel „Kartenfenster zeigt, was zur Art passt“): Ein Kartenfenster zeigt die Teile einer
 * Board-Karte (Tags, Titelbild, Checklisten-Übersicht) nur bei Karten aus einem Kanban-Board. Eine Notiz aus einem
 * Notizblock, einer To-do-Liste oder einer Eisenhower-Matrix ist dort zuerst Text: Tags und Titelbild erscheinen nur,
 * wenn sie schon welche hat (nichts Vorhandenes verschwindet); die Checklisten stehen ohnehin im Text darunter.
 * Eigene Felder und Abstimmen regelt das Sheet selbst (CardFields zeigt nur, was das Sheet festlegt).
 *
 * Außerdem steht die Notiz im Kartenfenster immer wie im schmalen Pad (V272): Zeile „Details …“ oben, die
 * Schreibfläche direkt darunter – sonst stünden alle Angaben ausgeklappt über dem Text (`foldInCard`).
 */
import type { Note, NoteViewKind } from './types';

export interface CardParts {
  tags: boolean;
  cover: boolean;
  checklists: boolean;
}

export function cardParts(kind: NoteViewKind | undefined, n: Pick<Note, 'tags' | 'cover'> | undefined): CardParts {
  const board = kind === 'kanban';
  return {
    tags: board || !!n?.tags?.length,
    cover: board || !!n?.cover,
    checklists: board,
  };
}

/** Notiz im Kartenfenster: Angaben in der Zeile „Details“, Schreibfläche oben (gilt für jede Art). */
export const foldInCard = true;
