/**
 * V193 (F-148 D3, Doc „V188 – Word und Excel im Portal“, W25): Excel-Formeln neu rechnen – ohne Bibliothek.
 * - Schreibweise: In der Datei stehen Formeln immer englisch (`SUM(A1:A3,2.5)`), angezeigt und getippt wird deutsch
 *   wie in Excel (`SUMME(A1:A3;2,5)`). `toFileFormula` / `toDeFormula` übersetzen (Texte in "…" und Blattnamen in '…'
 *   bleiben unberührt).
 * - Rechnen: Grundrechenarten, ^, %, Vergleiche, & sowie SUMME, MITTELWERT, MIN, MAX, ANZAHL, ANZAHL2, WENN, RUNDEN,
 *   AUFRUNDEN, ABRUNDEN, UND, ODER, NICHT, ABS, WENNFEHLER; Bezüge auch auf andere Blätter (`Blatt2!A1`, `'Mein Blatt'!A1:B3`),
 *   ganze Spalten (`A:A`). Unbekannte Funktionen ergeben #NAME?, Zirkelbezüge #ZIRKEL! – nichts wird geraten.
 * - `recalc`: rechnet alle Formelzellen einer Mappe mit den noch nicht gespeicherten Eingaben nach.
 * Reine Funktionen (mit Test).
 */

export interface FErr {
  err: string;
}
export type FVal = number | string | boolean | null | FErr;

export const isErr = (v: unknown): v is FErr => !!v && typeof v === 'object' && 'err' in (v as object);
const E = (err: string): FErr => ({ err });
export const ERR = { div0: '#DIV/0!', value: '#VALUE!', name: '#NAME?', ref: '#REF!', num: '#NUM!', na: '#N/A', cycle: '#ZIRKEL!' } as const;

/** Fehlerwerte wie im deutschen Excel. */
const ERR_DE: Record<string, string> = { '#DIV/0!': '#DIV/0!', '#VALUE!': '#WERT!', '#NAME?': '#NAME?', '#REF!': '#BEZUG!', '#NUM!': '#ZAHL!', '#N/A': '#NV', '#NULL!': '#NULL!', '#ZIRKEL!': '#ZIRKEL!' };
export const errDe = (e: string): string => ERR_DE[e] ?? e;
const ERR_FILE: Record<string, string> = Object.fromEntries(Object.entries(ERR_DE).map(([k, v]) => [v, k]));

// ---------- Funktionsnamen ----------

/** deutsch → Datei */
const FN: Record<string, string> = {
  SUMME: 'SUM', MITTELWERT: 'AVERAGE', MIN: 'MIN', MAX: 'MAX', ANZAHL: 'COUNT', ANZAHL2: 'COUNTA', WENN: 'IF',
  RUNDEN: 'ROUND', AUFRUNDEN: 'ROUNDUP', ABRUNDEN: 'ROUNDDOWN', UND: 'AND', ODER: 'OR', NICHT: 'NOT', ABS: 'ABS',
  WENNFEHLER: 'IFERROR',
};
const FN_DE: Record<string, string> = Object.fromEntries(Object.entries(FN).map(([de, en]) => [en, de]));
/** Funktionen, die gerechnet werden (Dateinamen). */
export const KNOWN_FUNCTIONS = Object.values(FN);

// ---------- Zerlegen ----------

type Tok =
  | { t: 'num'; v: number; src: string }
  | { t: 'str'; v: string; src: string }
  | { t: 'bool'; v: boolean; src: string }
  | { t: 'err'; v: string; src: string }
  | { t: 'ref'; sheet?: string; a: string; b?: string; src: string }
  | { t: 'fn'; v: string; src: string }
  | { t: 'op'; v: string; src: string }
  | { t: '('; src: string }
  | { t: ')'; src: string }
  | { t: 'sep'; src: string }
  | { t: 'sp'; src: string };

const CELL = String.raw`\$?[A-Za-z]{1,3}\$?\d+`;
const COL = String.raw`\$?[A-Za-z]{1,3}`;
const SHEET = String.raw`(?:'(?:[^']|'')+'|[A-Za-z_À-ɏ][\w.À-ɏ]*)!`;

/**
 * Zerlegt eine Formel (ohne „=“). `de`: deutsche Schreibweise (Trenner „;“, Dezimalkomma); sonst Datei (Trenner „,“).
 */
function tokens(f: string, de: boolean): Tok[] {
  const out: Tok[] = [];
  const re = new RegExp(
    [
      String.raw`(?<sp>\s+)`,
      String.raw`(?<str>"(?:[^"]|"")*")`,
      String.raw`(?<err>#(?:DIV\/0!|VALUE!|WERT!|NAME\?|REF!|BEZUG!|NUM!|ZAHL!|N\/A|NV|NULL!|ZIRKEL!))`,
      String.raw`(?<ref>(?:${SHEET})?(?:${CELL}(?::${CELL})?|${COL}:${COL}))(?![\w(])`,
      String.raw`(?<fn>[A-Za-z][A-Za-z0-9.]*)(?=\s*\()`,
      de ? String.raw`(?<num>\d+(?:,\d+)?(?:[eE][-+]?\d+)?|,\d+)` : String.raw`(?<num>\d+(?:\.\d+)?(?:[eE][-+]?\d+)?|\.\d+)`,
      String.raw`(?<bool>(?:TRUE|FALSE|WAHR|FALSCH)\b)`,
      String.raw`(?<op><>|<=|>=|[-+*/^&=<>%])`,
      String.raw`(?<open>\()`,
      String.raw`(?<close>\))`,
      de ? String.raw`(?<sep>;)` : String.raw`(?<sep>,)`,
    ].join('|'),
    'iy',
  );
  let i = 0;
  while (i < f.length) {
    re.lastIndex = i;
    const m = re.exec(f);
    if (!m || !m.groups) throw new SyntaxError(`Unerwartetes Zeichen „${f[i]}“`);
    const g = m.groups;
    const src = m[0];
    if (g.sp) out.push({ t: 'sp', src });
    else if (g.str) out.push({ t: 'str', v: src.slice(1, -1).replace(/""/g, '"'), src });
    else if (g.err) out.push({ t: 'err', v: ERR_FILE[src.toUpperCase()] ?? src.toUpperCase(), src });
    else if (g.ref) {
      const bang = src.lastIndexOf('!');
      const sheet = bang >= 0 ? src.slice(0, bang) : undefined;
      const [a, b] = src.slice(bang + 1).split(':');
      out.push({ t: 'ref', ...(sheet ? { sheet: sheet.startsWith("'") ? sheet.slice(1, -1).replace(/''/g, "'") : sheet } : {}), a, ...(b ? { b } : {}), src });
    } else if (g.fn) out.push({ t: 'fn', v: src.toUpperCase(), src });
    else if (g.num) out.push({ t: 'num', v: Number(de ? src.replace(',', '.') : src), src });
    else if (g.bool) out.push({ t: 'bool', v: /^(true|wahr)$/i.test(src), src });
    else if (g.op) out.push({ t: 'op', v: src, src });
    else if (g.open) out.push({ t: '(', src });
    else if (g.close) out.push({ t: ')', src });
    else out.push({ t: 'sep', src });
    i += src.length;
  }
  return out;
}

const numDe = (src: string) => src.replace('.', ',');
const numFile = (src: string) => src.replace(',', '.');

/** Deutsche Eingabe → Formel für die Datei (`SUMME(A1;2,5)` → `SUM(A1,2.5)`). Unbekanntes bleibt wie getippt. */
export function toFileFormula(de: string): string {
  try {
    return tokens(de, true)
      .map((k) => {
        if (k.t === 'fn') return FN[k.v] ?? k.v;
        if (k.t === 'num') return numFile(k.src);
        if (k.t === 'bool') return k.v ? 'TRUE' : 'FALSE';
        if (k.t === 'err') return k.v;
        if (k.t === 'sep') return ',';
        return k.src;
      })
      .join('');
  } catch {
    return de;
  }
}

/** Formel aus der Datei → deutsche Anzeige (`SUM(A1,2.5)` → `SUMME(A1;2,5)`). */
export function toDeFormula(file: string): string {
  try {
    return tokens(file, false)
      .map((k) => {
        if (k.t === 'fn') return FN_DE[k.v] ?? k.v;
        if (k.t === 'num') return numDe(k.src);
        if (k.t === 'bool') return k.v ? 'WAHR' : 'FALSCH';
        if (k.t === 'err') return errDe(k.v);
        if (k.t === 'sep') return ';';
        return k.src;
      })
      .join('');
  } catch {
    return file;
  }
}

// ---------- Baum ----------

type Node =
  | { k: 'lit'; v: FVal }
  | { k: 'ref'; sheet?: string; a: string; b?: string }
  | { k: 'fn'; name: string; args: Node[] }
  | { k: 'un'; op: string; x: Node }
  | { k: 'pct'; x: Node }
  | { k: 'bin'; op: string; l: Node; r: Node };

const PREC: Record<string, number> = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };

/** Formel in Datei-Schreibweise → Baum. */
export function parseFormula(file: string): Node {
  const ts = tokens(file, false).filter((t) => t.t !== 'sp');
  let i = 0;
  const peek = () => ts[i];
  const take = () => ts[i++];
  const primary = (): Node => {
    const t = take();
    if (!t) throw new SyntaxError('Formel endet zu früh');
    if (t.t === 'num' || t.t === 'str' || t.t === 'bool') return { k: 'lit', v: t.v };
    if (t.t === 'err') return { k: 'lit', v: E(t.v) };
    if (t.t === 'ref') return { k: 'ref', ...(t.sheet ? { sheet: t.sheet } : {}), a: t.a, ...(t.b ? { b: t.b } : {}) };
    if (t.t === 'op' && (t.v === '-' || t.v === '+')) return { k: 'un', op: t.v, x: unary() };
    if (t.t === '(') {
      const x = expr(0);
      if (take()?.t !== ')') throw new SyntaxError('„)“ fehlt');
      return x;
    }
    if (t.t === 'fn') {
      if (take()?.t !== '(') throw new SyntaxError('„(“ fehlt');
      const args: Node[] = [];
      if (peek()?.t === ')') take();
      else {
        for (;;) {
          // leeres Argument („WENN(A1;;2)“) zählt als leer
          if (peek()?.t === 'sep' || peek()?.t === ')') args.push({ k: 'lit', v: null });
          else args.push(expr(0));
          const n = take();
          if (n?.t === ')') break;
          if (n?.t !== 'sep') throw new SyntaxError('„;“ oder „)“ fehlt');
        }
      }
      return { k: 'fn', name: t.v, args };
    }
    throw new SyntaxError(`Unerwartet: „${t.src}“`);
  };
  const unary = (): Node => {
    let x = primary();
    while (peek()?.t === 'op' && (peek() as { v: string }).v === '%') (take(), (x = { k: 'pct', x }));
    return x;
  };
  const expr = (min: number): Node => {
    let l = unary();
    for (;;) {
      const t = peek();
      if (!t || t.t !== 'op' || !(t.v in PREC) || PREC[t.v] < min) break;
      take();
      // ^ bindet rechts (Excel rechnet links – 2^3^2 = 64), daher wie die anderen links
      const r = expr(PREC[t.v] + 1);
      l = { k: 'bin', op: t.v, l, r };
    }
    return l;
  };
  const x = expr(0);
  if (i < ts.length) throw new SyntaxError(`Unerwartet: „${ts[i].src}“`);
  return x;
}

// ---------- Rechnen ----------

/** Zugriff auf die Mappe beim Rechnen. */
export interface FBook {
  /** Blatt-Index zu einem Namen (Groß/klein egal), sonst -1 */
  sheetOf(name: string): number;
  /** Wert einer Zelle (rechnet Formeln bei Bedarf) */
  value(sheet: number, r: number, c: number): FVal;
  /** letzte belegte Zeile eines Blatts (für ganze Spalten) */
  rows(sheet: number): number;
}

const RANGE_MAX = 200_000;

function cellRC(a: string): { r: number; c: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)?$/.exec(a);
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { r: m[2] ? +m[2] : 0, c };
}

type Cells = { range: FVal[] };
const isRange = (v: unknown): v is Cells => !!v && typeof v === 'object' && 'range' in (v as object);

function refValues(n: Extract<Node, { k: 'ref' }>, book: FBook, here: number): FVal | Cells {
  const si = n.sheet === undefined ? here : book.sheetOf(n.sheet);
  if (si < 0) return E(ERR.ref);
  const a = cellRC(n.a);
  if (!a) return E(ERR.ref);
  if (!n.b) return a.r ? book.value(si, a.r, a.c) : E(ERR.ref);
  const b = cellRC(n.b);
  if (!b) return E(ERR.ref);
  // ganze Spalte „A:A“
  const r0 = a.r || 1;
  const r1 = a.r && b.r ? b.r : book.rows(si);
  const [ra, rb] = [Math.min(r0, r1), Math.max(r0, r1)];
  const [ca, cb] = [Math.min(a.c, b.c), Math.max(a.c, b.c)];
  if ((rb - ra + 1) * (cb - ca + 1) > RANGE_MAX) return E(ERR.ref);
  const range: FVal[] = [];
  for (let r = ra; r <= rb; r++) for (let c = ca; c <= cb; c++) range.push(book.value(si, r, c));
  return { range };
}

/** Zahl aus einem Wert (leer = 0, WAHR = 1, Text nur wenn er eine Zahl ist). */
function toNum(v: FVal): number | FErr {
  if (isErr(v)) return v;
  if (v === null || v === '') return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const s = v.trim().replace(/\s/g, '');
  if (/^[-+]?(\d+([.,]\d+)?|[.,]\d+)([eE][-+]?\d+)?%?$/.test(s)) {
    const n = Number(s.replace(',', '.').replace('%', ''));
    return s.endsWith('%') ? n / 100 : n;
  }
  return E(ERR.value);
}
function toBool(v: FVal): boolean | FErr {
  if (isErr(v)) return v;
  if (typeof v === 'boolean') return v;
  if (v === null) return false;
  if (typeof v === 'number') return v !== 0;
  if (/^(wahr|true)$/i.test(v)) return true;
  if (/^(falsch|false)$/i.test(v)) return false;
  return E(ERR.value);
}
/** Zahl als Text wie im deutschen Excel (Allgemein). */
export function numText(n: number): string {
  if (!Number.isFinite(n)) return '#ZAHL!';
  const r = Number(n.toPrecision(15));
  return String(r).replace('.', ',');
}
function toText(v: FVal): string | FErr {
  if (isErr(v)) return v;
  if (v === null) return '';
  if (typeof v === 'boolean') return v ? 'WAHR' : 'FALSCH';
  if (typeof v === 'number') return numText(v);
  return v;
}
/** Excel-Reihenfolge beim Vergleich: Zahlen < Text < Wahrheitswerte; Text ohne Groß/klein. */
function compare(a: FVal, b: FVal): number {
  const rank = (v: FVal) => (typeof v === 'boolean' ? 2 : typeof v === 'string' ? 1 : 0);
  const x = a === null ? (typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0) : a;
  const y = b === null ? (typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0) : b;
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  if (typeof x === 'string' && typeof y === 'string') return x.localeCompare(y, 'de', { sensitivity: 'base' });
  const [p, q] = [Number(x), Number(y)];
  return p < q ? -1 : p > q ? 1 : 0;
}
/** Runden wie Excel: halbe Stellen von null weg. */
function roundX(x: number, d: number, mode: 'near' | 'up' | 'down'): number {
  const f = 10 ** Math.trunc(d);
  const a = Math.abs(x) * f;
  const fixed = Number(a.toPrecision(15));
  const r = mode === 'near' ? Math.round(fixed) : mode === 'up' ? Math.ceil(fixed) : Math.floor(fixed);
  return (Math.sign(x) * r) / f;
}

/** Werte für Statistik: aus Bereichen nur Zahlen, direkte Argumente auch WAHR/Text-Zahl. */
function nums(args: (FVal | Cells)[]): number[] | FErr {
  const out: number[] = [];
  for (const a of args) {
    if (isRange(a)) {
      for (const v of a.range) {
        if (isErr(v)) return v;
        if (typeof v === 'number') out.push(v);
      }
    } else {
      if (a === null) continue;
      const n = toNum(a);
      if (isErr(n)) return n;
      out.push(n);
    }
  }
  return out;
}

function evalNode(n: Node, book: FBook, here: number): FVal | Cells {
  switch (n.k) {
    case 'lit':
      return n.v;
    case 'ref':
      return refValues(n, book, here);
    case 'un': {
      const x = toNum(one(evalNode(n.x, book, here)));
      return isErr(x) ? x : n.op === '-' ? -x : x;
    }
    case 'pct': {
      const x = toNum(one(evalNode(n.x, book, here)));
      return isErr(x) ? x : x / 100;
    }
    case 'bin': {
      const l = one(evalNode(n.l, book, here));
      const r = one(evalNode(n.r, book, here));
      if (isErr(l)) return l;
      if (isErr(r)) return r;
      if (n.op === '&') {
        const [a, b] = [toText(l), toText(r)];
        return isErr(a) ? a : isErr(b) ? b : a + b;
      }
      if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) {
        const c = compare(l, r);
        return n.op === '=' ? c === 0 : n.op === '<>' ? c !== 0 : n.op === '<' ? c < 0 : n.op === '>' ? c > 0 : n.op === '<=' ? c <= 0 : c >= 0;
      }
      const a = toNum(l);
      const b = toNum(r);
      if (isErr(a)) return a;
      if (isErr(b)) return b;
      if (n.op === '+') return a + b;
      if (n.op === '-') return a - b;
      if (n.op === '*') return a * b;
      if (n.op === '/') return b === 0 ? E(ERR.div0) : a / b;
      const p = a ** b;
      return Number.isFinite(p) ? p : E(ERR.num);
    }
    case 'fn':
      return callFn(n.name, n.args, book, here);
  }
}

/** Einzelwert: ein Bereich mit genau einer Zelle wird zu ihrem Wert, sonst #WERT!. */
function one(v: FVal | Cells): FVal {
  if (!isRange(v)) return v;
  return v.range.length === 1 ? v.range[0] : E(ERR.value);
}

function callFn(name: string, args: Node[], book: FBook, here: number): FVal {
  const all = () => args.map((a) => evalNode(a, book, here));
  const arg = (i: number) => (i < args.length ? one(evalNode(args[i], book, here)) : null);
  switch (name) {
    case 'SUM':
    case 'AVERAGE':
    case 'MIN':
    case 'MAX': {
      const xs = nums(all());
      if (isErr(xs)) return xs;
      if (name === 'SUM') return xs.reduce((s, x) => s + x, 0);
      if (name === 'AVERAGE') return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : E(ERR.div0);
      if (!xs.length) return 0;
      return name === 'MIN' ? Math.min(...xs) : Math.max(...xs);
    }
    case 'COUNT':
    case 'COUNTA': {
      let k = 0;
      for (const a of all()) {
        const vs = isRange(a) ? a.range : [a];
        for (const v of vs) {
          if (name === 'COUNTA') k += v === null ? 0 : 1;
          else if (isRange(a) ? typeof v === 'number' : !isErr(toNum(v)) && v !== null) k++;
        }
      }
      return k;
    }
    case 'IF': {
      if (args.length < 2 || args.length > 3) return E(ERR.value);
      const c = toBool(arg(0));
      if (isErr(c)) return c;
      return c ? arg(1) : args.length > 2 ? arg(2) : false;
    }
    case 'IFERROR': {
      if (args.length !== 2) return E(ERR.value);
      const v = arg(0);
      return isErr(v) ? arg(1) : v;
    }
    case 'ROUND':
    case 'ROUNDUP':
    case 'ROUNDDOWN': {
      if (args.length !== 2) return E(ERR.value);
      const x = toNum(arg(0));
      const d = toNum(arg(1));
      if (isErr(x)) return x;
      if (isErr(d)) return d;
      return roundX(x, d, name === 'ROUND' ? 'near' : name === 'ROUNDUP' ? 'up' : 'down');
    }
    case 'AND':
    case 'OR': {
      const bs: boolean[] = [];
      for (const a of all()) {
        for (const v of isRange(a) ? a.range : [a]) {
          if (isErr(v)) return v;
          if (isRange(a) && typeof v !== 'boolean' && typeof v !== 'number') continue;
          const b = toBool(v);
          if (isErr(b)) return b;
          bs.push(b);
        }
      }
      if (!bs.length) return E(ERR.value);
      return name === 'AND' ? bs.every(Boolean) : bs.some(Boolean);
    }
    case 'NOT': {
      if (args.length !== 1) return E(ERR.value);
      const b = toBool(arg(0));
      return isErr(b) ? b : !b;
    }
    case 'ABS': {
      if (args.length !== 1) return E(ERR.value);
      const x = toNum(arg(0));
      return isErr(x) ? x : Math.abs(x);
    }
    default:
      return E(ERR.name);
  }
}

/** Eine Formel (Datei-Schreibweise) in einem Blatt rechnen. Syntaxfehler: #NAME?. */
export function evaluate(file: string, book: FBook, sheet = 0): FVal {
  let tree: Node;
  try {
    tree = parseFormula(file);
  } catch {
    return E(ERR.name);
  }
  const v = one(evalNode(tree, book, sheet));
  return typeof v === 'number' && !Number.isFinite(v) ? E(ERR.num) : v;
}

/** Kann die Formel gerechnet werden (alle Funktionen bekannt, Syntax in Ordnung)? */
export function canCalc(file: string): boolean {
  try {
    const walk = (n: Node): boolean =>
      n.k === 'fn' ? KNOWN_FUNCTIONS.includes(n.name) && n.args.every(walk) : n.k === 'bin' ? walk(n.l) && walk(n.r) : n.k === 'un' || n.k === 'pct' ? walk(n.x) : true;
    return walk(parseFormula(file));
  } catch {
    return false;
  }
}

// ---------- Mappe ----------

/** Eine Zelle fürs Rechnen: Formel (Datei-Schreibweise) oder fester Wert. */
export type FCell = { f: string } | { v: FVal };

/**
 * Rechnet alle Formelzellen. `cells(si)` liefert die Zellen eines Blatts („B4“ → Zelle) mit den Eingaben schon
 * eingesetzt. Ergebnis: Schlüssel „si!B4“ → Wert, nur für Formelzellen.
 */
export function recalc(names: string[], cells: (si: number) => Record<string, FCell>): Map<string, FVal> {
  const sheets = names.map((_, i) => cells(i));
  const rowsOf = sheets.map((s) => Object.keys(s).reduce((m, a) => Math.max(m, cellRC(a)?.r ?? 0), 0));
  const done = new Map<string, FVal>();
  const busy = new Set<string>();
  const lower = names.map((n) => n.toLowerCase());
  const book: FBook = {
    sheetOf: (n) => lower.indexOf(n.toLowerCase()),
    rows: (si) => rowsOf[si] ?? 0,
    value: (si, r, c) => {
      let col = '';
      for (let n = c; n > 0; n = Math.floor((n - 1) / 26)) col = String.fromCharCode(65 + ((n - 1) % 26)) + col;
      const a = `${col}${r}`;
      const cell = sheets[si]?.[a];
      if (!cell) return null;
      if (!('f' in cell)) return cell.v;
      const key = `${si}!${a}`;
      if (done.has(key)) return done.get(key)!;
      if (busy.has(key)) return E(ERR.cycle);
      busy.add(key);
      const v = evaluate(cell.f, book, si);
      busy.delete(key);
      // ein Zirkel färbt alle Zellen im Kreis
      done.set(key, v);
      return v;
    },
  };
  for (let si = 0; si < sheets.length; si++)
    for (const [a, cell] of Object.entries(sheets[si])) {
      if (!('f' in cell)) continue;
      const rc = cellRC(a);
      if (rc) book.value(si, rc.r, rc.c);
    }
  return done;
}

/**
 * Formel einer Tochterzelle einer gemeinsamen Formel (`<f t="shared" si="0"/>`): relative Bezüge der Ausgangsformel
 * um den Abstand verschieben (`$` bleibt fest). Ganze Spalten/Bereiche werden mit verschoben.
 */
export function shiftFormula(file: string, dr: number, dc: number): string {
  const colOf = (s: string) => {
    let c = 0;
    for (const ch of s.toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
    return c;
  };
  const name = (c: number) => {
    let s = '';
    for (let n = c; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
  };
  const one1 = (a: string) =>
    a.replace(/^(\$?)([A-Za-z]{1,3})(\$?)(\d+)?$/, (_m, ca: string, col: string, ra: string, row?: string) => {
      const c = ca ? colOf(col) : colOf(col) + dc;
      const r = row === undefined ? undefined : ra ? +row : +row + dr;
      if (c < 1 || (r !== undefined && r < 1)) return '#REF!';
      return `${ca}${name(c)}${row === undefined ? '' : `${ra}${r}`}`;
    });
  try {
    return tokens(file, false)
      .map((k) => {
        if (k.t !== 'ref') return k.src;
        const bang = k.src.lastIndexOf('!');
        const pre = bang >= 0 ? k.src.slice(0, bang + 1) : '';
        const parts = [k.a, ...(k.b ? [k.b] : [])].map(one1);
        return parts.includes('#REF!') ? '#REF!' : pre + parts.join(':');
      })
      .join('');
  } catch {
    return file;
  }
}

/**
 * V194 (F-148 D3, W25): Zeilen bzw. Spalten einfügen (`n` > 0) oder löschen (`n` < 0) ab `at` (1-basiert) in Blatt
 * `target` – Bezüge auf dieses Blatt in einer Formel (Datei-Schreibweise) wie in Excel nachziehen. `own` = Blatt, in dem
 * die Formel steht (Bezüge ohne Blattnamen). Einfügen verschiebt auch feste Bezüge (`$`); ein Bereich, der die Stelle
 * überspannt, wächst mit. Löschen: Bezug ganz im gelöschten Teil → `#REF!`, Bereiche schrumpfen. Ganze Spalten (`A:C`)
 * ändern sich nur beim Spalten-Umbau.
 */
export function moveRefs(file: string, own: string, target: string, axis: 'row' | 'col', at: number, n: number): string {
  if (!n) return file;
  const same = (s: string | undefined) => (s ?? own).toLocaleLowerCase('de') === target.toLocaleLowerCase('de');
  const colOf = (s: string) => {
    let c = 0;
    for (const ch of s.toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
    return c;
  };
  const name = (c: number) => {
    let s = '';
    for (let k = c; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + ((k - 1) % 26)) + s;
    return s;
  };
  const end = at - n - 1; // letzte gelöschte Stelle (bei n < 0)
  /** neue Lage einer Stelle; `side` bei Bereichen: 0 Anfang, 1 Ende; null = gelöscht */
  const move = (x: number, side: 0 | 1 | -1): number | null => {
    if (n > 0) return x >= at ? x + n : x;
    if (x < at) return x;
    if (x > end) return x + n;
    return side === 0 ? at : side === 1 ? at - 1 : null;
  };
  type P = { ca: string; col: string; ra: string; row?: string };
  const parse = (a: string): P | null => {
    const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)?$/.exec(a);
    return m ? { ca: m[1], col: m[2], ra: m[3], ...(m[4] !== undefined ? { row: m[4] } : {}) } : null;
  };
  const coord = (p: P) => (axis === 'row' ? (p.row === undefined ? null : +p.row) : colOf(p.col));
  const put = (p: P, v: number) => (axis === 'row' ? `${p.ca}${p.col}${p.ra}${v}` : `${p.ca}${name(v)}${p.row === undefined ? '' : `${p.ra}${p.row}`}`);
  try {
    return tokens(file, false)
      .map((k) => {
        if (k.t !== 'ref' || !same(k.sheet)) return k.src;
        const bang = k.src.lastIndexOf('!');
        const pre = bang >= 0 ? k.src.slice(0, bang + 1) : '';
        const a = parse(k.a);
        const b = k.b ? parse(k.b) : null;
        if (!a || (k.b && !b)) return k.src;
        const ca = coord(a);
        if (!b) {
          if (ca === null) return k.src;
          const v = move(ca, -1);
          return v === null ? '#REF!' : pre + put(a, v);
        }
        const cb = coord(b);
        if (ca === null || cb === null) return k.src;
        const lo = Math.min(ca, cb);
        const hi = Math.max(ca, cb);
        const nlo = move(lo, 0)!;
        const nhi = move(hi, 1)!;
        if (nhi < nlo) return '#REF!';
        const [pa, pb] = ca <= cb ? [a, b] : [b, a];
        return `${pre}${put(pa, nlo)}:${put(pb, nhi)}`;
      })
      .join('');
  } catch {
    return file;
  }
}
