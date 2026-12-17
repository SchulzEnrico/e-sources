/**
 * Licht ausgleichen (F-282, 17.12.): Liegt ein Schatten über der Packung, hält die Texterkennung die dunkle Hälfte für Schrift
 * und verliert dort die Namen. Jeder Punkt wird deshalb an der Helligkeit des Papiers in seiner Umgebung gemessen.
 * `d` = Graubild als RGBA, wird direkt geändert. Reine Logik, ohne Browser.
 */
const B = 24; // Kästchen in Punkten, etwa eine Textzeile
export function evenLight(d: Uint8ClampedArray, w: number, h: number): void {
  const gw = Math.ceil(w / B); const gh = Math.ceil(h / B);
  // Papier = hellstes Fünftel je Kästchen, danach über die Nachbarn gemittelt
  const paper = new Float32Array(gw * gh);
  const hist = new Uint32Array(256);
  for (let by = 0; by < gh; by++) for (let bx = 0; bx < gw; bx++) {
    hist.fill(0);
    let n = 0;
    for (let y = by * B; y < Math.min(h, by * B + B); y += 2) for (let x = bx * B; x < Math.min(w, bx * B + B); x += 2) { hist[d[(y * w + x) * 4]!]!++; n++; }
    let k = 0; let v = 255;
    for (; v > 0; v--) { k += hist[v]!; if (k >= n * 0.2) break; }
    paper[by * gw + bx] = v;
  }
  const soft = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    let sum = 0; let n = 0;
    for (let j = Math.max(0, y - 2); j <= Math.min(gh - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(gw - 1, x + 2); i++) { sum += paper[j * gw + i]!; n++; }
    soft[y * gw + x] = Math.max(40, sum / n); // sehr Dunkles nicht zu Rauschen aufhellen
  }
  const at = (p: number, max: number) => { const f = Math.min(max, Math.max(0, (p + 0.5) / B - 0.5)); const a = Math.floor(f); return [a, Math.min(max, a + 1), f - a] as const; };
  const cols = Array.from({ length: w }, (_, x) => at(x, gw - 1));
  for (let y = 0; y < h; y++) {
    const [y0, y1, ty] = at(y, gh - 1);
    for (let x = 0; x < w; x++) {
      const [x0, x1, tx] = cols[x]!;
      const light = (soft[y0 * gw + x0]! * (1 - tx) + soft[y0 * gw + x1]! * tx) * (1 - ty) + (soft[y1 * gw + x0]! * (1 - tx) + soft[y1 * gw + x1]! * tx) * ty;
      const p = (y * w + x) * 4;
      d[p] = d[p + 1] = d[p + 2] = (d[p]! * 230) / light;
    }
  }
}
/** Helle Schrift auf dunklem Grund (Screenshot im Dunkelmodus, schwarze Packung) umkehren – sonst gilt die Schrift als Papier */
export function darkToLight(d: Uint8ClampedArray): boolean {
  const hist = new Uint32Array(256); let n = 0;
  for (let p = 0; p < d.length; p += 16) { hist[d[p]!]!++; n++; }
  const at = (part: number) => { let k = 0; for (let v = 0; v < 256; v++) { k += hist[v]!; if (k >= n * part) return v; } return 255; };
  // dunkel im Ganzen und nur wenig Helles: Schrift füllt selten mehr als ein Viertel der Fläche
  if (at(0.5) > 90 || at(0.75) > 140) return false;
  for (let p = 0; p < d.length; p += 4) d[p] = d[p + 1] = d[p + 2] = 255 - d[p]!;
  return true;
}
