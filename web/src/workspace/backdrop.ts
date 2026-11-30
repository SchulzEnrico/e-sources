/**
 * V224 (Fehler nach cpo V223, Enrico: „Die Sortierhilfe schließt sich beim Sortieren von selbst“):
 * Klick auf den Hintergrund eines <dialog> sicher erkennen. Bisher schloss `e.target === dlg` bei jedem Klick auf
 * den Dialog selbst – auch auf seinen Innenrand (padding) und die Bildlaufleiste. Jetzt schließt nur ein Klick,
 * der außerhalb des Dialog-Rechtecks gedrückt UND losgelassen wurde, und nie ein Klick über die Tastatur.
 * Damit schließt auch ein Ziehen (Text markieren, Bildlaufleiste), das außerhalb endet, den Dialog nicht.
 */

/** Rechteck wie getBoundingClientRect(). */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Liegt der Punkt außerhalb des Rechtecks? Der Rand selbst zählt als innen. */
export const outsideBox = (b: Box, x: number, y: number) => x < b.left || x > b.right || y < b.top || y > b.bottom;

/** Was die Handler vom Ereignis brauchen (React-Ereignisse und DOM-Ereignisse passen beide). */
export interface BackdropEvent {
  target: unknown;
  currentTarget: { getBoundingClientRect(): Box };
  clientX: number;
  clientY: number;
  /** Anzahl Klicks; 0 = per Tastatur ausgelöst */
  detail?: number;
}

const outside = (e: BackdropEvent) => e.target === e.currentTarget && outsideBox(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY);

/** Dialoge, auf deren Hintergrund gerade gedrückt wurde – am Element, damit ein Neuzeichnen dazwischen nichts verliert. */
const pressed = new WeakSet<object>();

/**
 * Props für ein <dialog>: `{...backdropClose(onClose)}`. Merkt sich beim Drücken, ob es außerhalb war,
 * und schließt beim Klick nur, wenn Drücken und Loslassen außerhalb lagen.
 */
export function backdropClose(close: () => void) {
  return {
    onPointerDown: (e: BackdropEvent) => {
      if (outside(e)) pressed.add(e.currentTarget);
      else pressed.delete(e.currentTarget);
    },
    onClick: (e: BackdropEvent) => {
      const hit = pressed.has(e.currentTarget) && e.detail !== 0 && outside(e);
      pressed.delete(e.currentTarget);
      if (hit) close();
    },
  };
}
