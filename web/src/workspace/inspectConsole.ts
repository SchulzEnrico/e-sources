/** A465: Konsole einer Seite mitschreiben – vom Slot direkt oder aus der Erweiterung (`web/src/erweiterung/konsole.ts`). */
import { type ConsoleLevel, fmtValue } from './inspect';

/** Schreibt mit, bis die zurückgegebene Funktion gerufen wird. Die Ausgabe geht weiter an die Konsole des Browsers. */
export function hookConsole(win: Window & { console: Console }, add: (level: ConsoleLevel, text: string) => void): () => void {
  let on = true;
  const put = (level: ConsoleLevel, args: unknown[]) => {
    if (!on) return;
    try {
      add(level, args.map((a) => fmtValue(a)).join(' '));
    } catch {
      /* Mitschreiben darf die Seite nie stören */
    }
  };
  const c = win.console;
  const undo = (['log', 'info', 'warn', 'error'] as const).map((level) => {
    const orig = c[level];
    const mine = function (this: unknown, ...args: unknown[]) {
      put(level, args);
      return orig.apply(this, args);
    };
    c[level] = mine;
    // Hat die Seite inzwischen selbst etwas darübergelegt, bleibt das stehen; `on` macht unsere Schicht still
    return () => void (c[level] === mine && (c[level] = orig));
  });
  const err = (e: ErrorEvent) => put('error', e.message ? [e.message, ...(e.filename ? [`(${e.filename}:${e.lineno})`] : [])] : ['Fehler']);
  const rej = (e: PromiseRejectionEvent) => put('error', ['Unbehandelte Ablehnung:', e.reason]);
  win.addEventListener('error', err);
  win.addEventListener('unhandledrejection', rej);
  return () => {
    on = false;
    undo.forEach((f) => f());
    win.removeEventListener('error', err);
    win.removeEventListener('unhandledrejection', rej);
  };
}
