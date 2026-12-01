// V249 (F-260 Schritt 3, ZP3/ZP10): Brücke zwischen den zwei Seiten im Project Desk.
// Jede Ansicht holt sich hier das Ziel (die andere Seite) und übernimmt Inhalte per Ziehen oder Alt/⌥+Umschalt+C.
// Die Seiten selbst (ProjectCockpit) stellen die Brücke bereit; ohne zweite Seite gibt es keine Brücke (null).
import { createContext, useContext, type DragEvent } from 'react';
import { isCopyPayload, type CopyPayload } from '../workspace/projectCopyRun';

export type { CopyPayload };

export const COPY_MIME = 'application/x-esources-copy';


export interface CopyAnchor {
  after?: string;
  under?: string;
}

export interface CopyBridge {
  /** Projekt dieser Seite */
  self: string;
  /** Projekt der anderen Seite */
  target: { id: string; name: string; locked: boolean };
  /** von dieser Seite auf die andere Seite übernehmen */
  send: (p: CopyPayload, anchor?: CopyAnchor) => void;
  /** auf diese Seite übernehmen (Ablegen) */
  receive: (p: CopyPayload, anchor?: CopyAnchor) => void;
}

export const CopyCtx = createContext<CopyBridge | null>(null);
export const useCopyBridge = () => useContext(CopyCtx);

/** Tastenkürzel „In anderes Projekt übernehmen …“: Alt/⌥+Umschalt+C (e.code, weil ⌥ auf dem Mac das Zeichen ändert). */
export const isCopyKey = (e: { altKey: boolean; shiftKey: boolean; code?: string; key: string }): boolean => e.altKey && e.shiftKey && (e.code === 'KeyC' || e.key.toLowerCase() === 'c');
/** V250: Verschieben (mit Nachfrage): Alt/⌥+Umschalt+V. */
export const isMoveKey = (e: { altKey: boolean; shiftKey: boolean; code?: string; key: string }): boolean => e.altKey && e.shiftKey && (e.code === 'KeyV' || e.key.toLowerCase() === 'v');

/** Ziehen beginnen: Inhalt für die andere Seite mitgeben. */
export function startCopyDrag(e: DragEvent, p: CopyPayload): void {
  e.dataTransfer.setData(COPY_MIME, JSON.stringify(p));
  e.dataTransfer.setData('text/plain', 'ids' in p ? p.ids.join(' ') : p.kind);
  e.dataTransfer.effectAllowed = 'copy';
}

/** Gezogener Inhalt aus dem Ereignis; null, wenn es kein E-Sources-Inhalt ist. */
export function readCopyDrag(e: DragEvent): CopyPayload | null {
  try {
    const raw = e.dataTransfer.getData(COPY_MIME);
    const p: unknown = raw ? JSON.parse(raw) : null;
    return isCopyPayload(p) ? p : null;
  } catch {
    return null;
  }
}

/** Während des Ziehens: ist es ein E-Sources-Inhalt? (getData ist beim Ziehen gesperrt, nur die Typen sind lesbar) */
export const isCopyDrag = (e: DragEvent): boolean => [...e.dataTransfer.types].includes(COPY_MIME);
