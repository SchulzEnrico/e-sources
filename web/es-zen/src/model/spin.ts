/**
 * A436 (Enrico 21.12. 08:18 „Wenn ich das schneller machen will, soll das durchlaufen bis ich wieder antippe … wie bei Apple“,
 * 08:19 „wenn ich nur einen oder zwei weiter will … nimmt er es nicht richtig an … etwas döller … läuft er zu weit“):
 * die Rechnung hinter den Rädern, ohne Browser und damit testbar.
 */

/** Stunden (0–23) und Minuten (0–59, auch in Fünfern) laufen rund, wie die Uhr bei Apple; Mengen haben Anfang und Ende. */
export const roundTrip = (v: number[]): boolean => {
  if (v.length < 6 || v[0] !== 0) return false;
  const step = v[1]!; const end = v.at(-1)! + step;
  return (end === 24 || end === 60) && v.every((x, i) => Math.abs(x - i * step) < 1e-9);
};

/** Schwung: so lange (ms) trägt eine Geschwindigkeit (px je ms) – je schneller, desto länger: sachte 3–6 Rasten, kräftig mehrere Sekunden, bis man antippt */
export const carry = (v: number): number => Math.min(2400, 320 + 480 * Math.abs(v));
/** Wo ein Schwung ausläuft: immer genau auf einer Raste; `end` = letzte Stelle bei Rädern mit Anfang und Ende */
export const restAt = (pos: number, v: number, row: number, end?: number): number => {
  const t = pos + v * carry(v);
  return Math.round((end === undefined ? t : Math.max(0, Math.min(end, t))) / row) * row;
};
/** Rest des Wegs nach `dt` ms: weit weg gleichmäßig ausrollend, auf den letzten Rasten zügig einrastend */
export const slowDown = (rem: number, dt: number, long: number, row: number): number => {
  const tau = 140 + (long - 140) * Math.min(1, Math.abs(rem) / (6 * row));
  return rem * Math.exp(-dt / tau);
};

/** Ein einzelner Dreh am Mausrad (nicht das Wischen auf dem Trackpad): Pause davor und mehr als ein Hauch. Am Mac meldet ein langsamer Dreh nur 4 px. */
export const isNotch = (d: number, gap: number): boolean => gap >= 60 && Math.abs(d) >= 3.5;

/**
 * Umschalt-Rad: ein Dreh = eine Stellung. Der erste Hauch einer Bewegung schaltet sofort eins weiter, danach erst wieder nach
 * deutlich mehr Weg und einer kurzen Pause; der auslaufende Schwung zählt nicht mit.
 */
export function stepper(): (d: number, t: number) => -1 | 0 | 1 {
  let last = -1e9; let acc = 0; let peak = 0; let at = -1e9; let first = true; let dir = 0;
  return (d, t) => {
    if (!d) return 0;
    const gap = t - last; const s = Math.sign(d) as -1 | 1; last = t;
    if (gap > 200 || s !== dir) { peak = 0; first = true; if (gap > 700 || s !== dir) acc = 0; }
    dir = s; peak = Math.max(peak, Math.abs(d));
    const step = (): -1 | 1 => { acc = 0; at = t; first = false; return s; };
    if (isNotch(d, gap)) return step();
    if (!first && Math.abs(d) < peak / 2) { acc = 0; return 0; }
    acc += d;
    if (first) return Math.abs(acc) >= 4 ? step() : 0;
    return Math.abs(acc) >= 110 && t - at >= 220 ? step() : 0;
  };
}
