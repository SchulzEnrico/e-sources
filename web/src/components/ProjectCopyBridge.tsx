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

// ---------------------------------------------------------------- V251 (F-260 Schritt 4, ZP7): Vergleichen

/** Was eine Seite über den Vergleich mit der anderen weiß (null = Vergleich aus oder nur eine Seite). */
export interface CompareView {
  mode: 'same' | 'diff';
  /** Name und Id des anderen Projekts */
  other: string;
  otherId: string;
  /** Vorgänge dieser Seite mit Gegenstück */
  tasks: Map<string, { mark: 'same' | 'diff'; diff: Record<string, string> }>;
  /** Vorgänge nur auf dieser Seite */
  onlyHere: Set<string>;
  /** Anzahl Vorgänge nur auf der anderen Seite */
  onlyThere: string[];
}

export const CompareCtx = createContext<CompareView | null>(null);
export const useCompare = () => useContext(CompareCtx);

/**
 * Merkmale einer Zeile für den Vergleich – eine Regel für PSP, Gantt und Formulare: `data-cmp` (CSS zeigt „=“, „≠“ bzw.
 * blass), Tooltip und Beschreibung für Bildschirmleser mit den Werten der anderen Seite.
 */
export function cmpAttrs(
  mode: 'same' | 'diff' | undefined,
  e: { mark: 'same' | 'diff'; diff: Record<string, string> } | undefined,
  onlyHere: boolean,
  text: { same: string; diff: (list: string) => string; only: string },
  label: (field: string) => string,
): Record<string, string> {
  if (!mode) return {};
  if (e && e.mark === mode) {
    const d = mode === 'diff' ? text.diff(Object.entries(e.diff).map(([f, v]) => `${label(f)}: ${v || '–'}`).join(' · ')) : text.same;
    return { 'data-cmp': mode, title: d, 'aria-description': d };
  }
  if (mode === 'diff' && onlyHere) return { 'data-cmp': 'only', title: text.only, 'aria-description': text.only };
  return {};
}
