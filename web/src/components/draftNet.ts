/**
 * V303 (Regel Enrico 06.12.): Netz gegen verlorene Eingaben beim Neuladen.
 * Viele Felder speichern beim Verlassen (onBlur) – beim Neuladen (⌘R, Neubau auf localhost) kommt aber kein Verlassen.
 * Darum: beim Verlassen der Seite (pagehide) das Feld mit der Schreibmarke verlassen und die Darstellung sofort
 * abschließen, damit sein onBlur speichert und der Arbeitsstand noch geschrieben wird.
 * Felder mit Speichern-Knopf (Kommentar, Feedback, Parkplatz) sichern sich selbst als Entwurf (useKeptDraft).
 */
import { flushSync } from 'react-dom';

export const EDITABLE = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="url"], input[type="email"], input[type="number"], input[type="date"], [contenteditable="true"], [contenteditable=""]';

export function leaveField(doc: Document = document): boolean {
  const el = doc.activeElement;
  if (!(el instanceof HTMLElement) || !el.matches(EDITABLE)) return false;
  try {
    flushSync(() => el.blur());
  } catch {
    el.blur();
  }
  return true;
}

export function installDraftNet(): void {
  window.addEventListener('pagehide', () => leaveField());
}
