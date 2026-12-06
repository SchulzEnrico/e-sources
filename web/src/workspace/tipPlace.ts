/**
 * V310: Wo steht der Tooltip? Über dem Element, wenn er dort ganz hineinpasst, sonst darunter; passt er unten auch
 * nicht, auf der Seite mit mehr Platz und so weit nach innen gerückt, dass die Oberkante im Fenster bleibt. Rein, für Tests.
 */
export function tipPlace(top: number, bottom: number, h: number, vh: number, wasBelow = false): { below: boolean; y: number } {
  const gap = 6;
  const edge = 4;
  const fitsAbove = top - gap - h >= edge;
  const fitsBelow = bottom + gap + h <= vh - edge;
  if (!wasBelow && fitsAbove) return { below: false, y: top - gap };
  if (fitsBelow || !fitsAbove) {
    if (fitsBelow || vh - bottom >= top) return { below: true, y: Math.max(edge, Math.min(bottom + gap, vh - edge - h)) };
    return { below: false, y: Math.max(top - gap, h + edge) };
  }
  return { below: false, y: top - gap };
}
