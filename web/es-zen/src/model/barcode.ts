/**
 * A371 (F-282, N2): Strichcode lesen – EAN-13, EAN-8 und UPC-A (wird als EAN-13 mit führender 0 gespeichert).
 * Ohne Netz und ohne fremde Bibliothek: Das Bild wird entlang vieler Linien in Striche und Lücken zerlegt, jede Ziffer mit
 * den Mustern verglichen. Ein Code gilt erst, wenn die Prüfziffer stimmt und ihn mindestens zwei Linien gleich lesen:
 * lieber nichts als eine falsche Nummer.
 */

/** Breiten von Lücke, Strich, Lücke, Strich je Ziffer (linke Hälfte, Satz A). Rechts dieselben Breiten, beginnend mit einem Strich. */
const A = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((s) => [...s].map(Number));
/** Satz B: dieselben Breiten rückwärts */
const B = A.map((p) => [...p].reverse());
/** Welche Sätze links vorkommen, verrät die erste Ziffer */
const FIRST = ['AAAAAA', 'AABABB', 'AABBAB', 'AABBBA', 'ABAABB', 'ABBAAB', 'ABBBAA', 'ABABAB', 'ABABBA', 'ABBABA'];

/** Prüfziffer nach GS1: von rechts abwechselnd ×3 und ×1 */
export function checkOk(d: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(d)) return false;
  let s = 0;
  for (let i = 0; i < d.length - 1; i++) s += Number(d[d.length - 2 - i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (s % 10)) % 10 === Number(d[d.length - 1]);
}

/** Getippt oder gelesen → 8 oder 13 Ziffern, sonst null. Leerzeichen und Striche stören nicht; 12 Ziffern (UPC-A) bekommen eine 0 davor. */
export function cleanCode(text: string): string | null {
  let d = text.replace(/[\s\-–.]/g, '');
  if (!/^\d+$/.test(d)) return null;
  if (d.length === 12) d = `0${d}`;
  if (d.length === 14 && d.startsWith('0')) d = d.slice(1);
  return (d.length === 8 || d.length === 13) && checkOk(d) ? d : null;
}

/** Zum Lesen in Gruppen, wie unter dem Strichcode: 4 337256 949842 */
export const showCode = (c: string): string => (c.length === 13 ? `${c[0]} ${c.slice(1, 7)} ${c.slice(7)}` : `${c.slice(0, 4)} ${c.slice(4)}`);

/** Was beim Eintippen noch fehlt – für die Meldung am Feld */
export function codeProblem(text: string): string {
  const d = text.replace(/[\s\-–.]/g, '');
  if (!d) return '';
  if (!/^\d+$/.test(d)) return 'Bitte nur die Ziffern unter dem Strichcode eingeben.';
  if (![8, 12, 13].includes(d.length)) return `Das sind ${d.length} Ziffern. Ein Strichcode hat 8 oder 13, in Amerika 12.`;
  return cleanCode(d) ? '' : 'Die letzte Ziffer passt nicht zu den anderen. Bitte noch einmal vergleichen.';
}

function digit(w: number[], sets: number[][][]): { set: number; d: number } | null {
  const s = w[0]! + w[1]! + w[2]! + w[3]!;
  let best = { set: -1, d: -1, err: Infinity }, second = Infinity;
  for (let k = 0; k < sets.length; k++) {
    for (let d = 0; d < 10; d++) {
      const p = sets[k]![d]!;
      let err = 0;
      for (let j = 0; j < 4; j++) err += Math.abs((w[j]! * 7) / s - p[j]!);
      if (err < best.err) { second = best.err; best = { set: k, d, err }; } else if (err < second) second = err;
    }
  }
  // zu ungenau oder zwei Muster fast gleich gut: nicht raten
  return best.err < 1.5 && second - best.err > 0.2 ? best : null;
}
const near = (x: number, m: number) => x > 0.45 * m && x < 1.8 * m;

/** Ab Strich `i` in den Breiten `r` ein EAN-13 (59 Breiten) oder EAN-8 (43 Breiten) lesen */
function readAt(r: number[], i: number, long: boolean): string | null {
  const n = long ? 59 : 43, modules = long ? 95 : 67, half = long ? 6 : 4;
  if (i + n > r.length) return null;
  let total = 0;
  for (let k = i; k < i + n; k++) total += r[k]!;
  const m = total / modules;
  if (!near(r[i]!, m) || !near(r[i + 1]!, m) || !near(r[i + 2]!, m)) return null;
  const mid = i + 3 + 4 * half;
  for (let k = mid; k < mid + 5; k++) if (!near(r[k]!, m)) return null;
  const end = mid + 5 + 4 * half;
  if (!near(r[end]!, m) || !near(r[end + 1]!, m) || !near(r[end + 2]!, m)) return null;
  let sets = '', digits = '';
  for (let k = 0; k < 2 * half; k++) {
    const at = k < half ? i + 3 + 4 * k : mid + 5 + 4 * (k - half);
    const w = r.slice(at, at + 4);
    const s = w.reduce((a, b) => a + b, 0);
    if (s < 5 * m || s > 9 * m) return null;
    const hit = digit(w, k < half && long ? [A, B] : [A]);
    if (!hit) return null;
    if (k < half) sets += hit.set ? 'B' : 'A';
    digits += hit.d;
  }
  if (long) {
    const f = FIRST.indexOf(sets);
    if (f < 0) return null;
    digits = `${f}${digits}`;
  }
  return checkOk(digits) ? digits : null;
}

/** Breiten der Striche und Lücken einer Linie; `dark` sagt, ob die erste Breite ein Strich ist */
export function runsOf(line: ArrayLike<number>, local: boolean): { r: number[]; dark: boolean } {
  const n = line.length;
  const v = new Float32Array(n);
  for (let x = 0; x < n; x++) v[x] = ((line[Math.max(0, x - 1)] ?? 0) + 2 * (line[x] ?? 0) + (line[Math.min(n - 1, x + 1)] ?? 0)) / 4;
  let lo = 255, hi = 0;
  for (let x = 0; x < n; x++) { lo = Math.min(lo, v[x]!); hi = Math.max(hi, v[x]!); }
  const all = (lo + hi) / 2;
  const isDark = new Uint8Array(n);
  if (!local) for (let x = 0; x < n; x++) isDark[x] = v[x]! < all ? 1 : 0;
  else {
    // Schwelle aus der Umgebung: gegen Schatten und Spiegelung auf gewölbten Dosen
    const W = Math.max(12, Math.round(n / 14));
    for (let x = 0; x < n; x++) {
      let a = 255, b = 0;
      for (let k = Math.max(0, x - W); k <= Math.min(n - 1, x + W); k += 2) { a = Math.min(a, v[k]!); b = Math.max(b, v[k]!); }
      isDark[x] = b - a < 0.25 * (hi - lo) ? (v[x]! < all ? 1 : 0) : v[x]! < (a + b) / 2 ? 1 : 0;
    }
  }
  const r: number[] = [];
  let run = 1;
  for (let x = 1; x < n; x++) { if (isDark[x] === isDark[x - 1]) run++; else { r.push(run); run = 1; } }
  r.push(run);
  return { r, dark: isDark[0] === 1 };
}

/** Alle Codes einer Linie, in beiden Richtungen */
export function codesOfLine(raw: ArrayLike<number>): string[] {
  const out = new Set<string>();
  // doppelt so fein: dünne Striche (weit weg fotografiert) zerfallen sonst beim Glätten
  const line = new Uint8Array(raw.length * 2);
  for (let x = 0; x < raw.length; x++) { line[2 * x] = raw[x]!; line[2 * x + 1] = (raw[x]! + (raw[Math.min(raw.length - 1, x + 1)] ?? 0)) / 2; }
  for (const local of [false, true]) {
    for (const back of [false, true]) {
      const src = back ? Array.from(line).reverse() : line;
      const { r, dark } = runsOf(src, local);
      for (let i = dark ? 0 : 1; i < r.length; i += 2) {
        for (const long of [true, false]) { const c = readAt(r, i, long); if (c) out.add(c); }
      }
    }
  }
  return [...out];
}

/**
 * Graustufenbild (ein Wert je Bildpunkt) → gefundene Codes, der häufigste zuerst.
 * Gelesen wird quer und längs, damit es egal ist, wie herum die Packung im Bild liegt.
 */
export function findCodes(gray: ArrayLike<number>, w: number, h: number, lines = 64): string[] {
  const votes = new Map<string, number>();
  const count = (l: ArrayLike<number>) => { for (const c of codesOfLine(l)) votes.set(c, (votes.get(c) ?? 0) + 1); };
  const row = new Uint8Array(w), col = new Uint8Array(h);
  for (let k = 1; k <= lines; k++) {
    const y = Math.floor((k * h) / (lines + 1));
    for (let x = 0; x < w; x++) row[x] = gray[y * w + x]!;
    count(row);
    const x = Math.floor((k * w) / (lines + 1));
    for (let yy = 0; yy < h; yy++) col[yy] = gray[yy * w + x]!;
    count(col);
  }
  return [...votes].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([c]) => (c.length === 13 || c.length === 8 ? c : c));
}

/** Bildpunkte RGBA → Graustufen */
export function grayOf(rgba: ArrayLike<number>, w: number, h: number): Uint8Array {
  const g = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = Math.round(0.3 * rgba[4 * i]! + 0.59 * rgba[4 * i + 1]! + 0.11 * rgba[4 * i + 2]!);
  return g;
}

/**
 * A377 (F-282, N2): Live-Kamera – eine Nummer gilt erst, wenn `need` Bilder hintereinander denselben Code zeigen
 * (lieber nichts als eine falsche Nummer). Bilder ohne Code dazwischen stören nicht, ein anderer Code fängt neu an.
 */
export function steady(need = 2): (codes: readonly string[]) => string | null {
  let last = '', n = 0;
  return (codes) => {
    const c = codes[0];
    if (!c) return null;
    n = c === last ? n + 1 : 1; last = c;
    return n >= need ? c : null;
  };
}
