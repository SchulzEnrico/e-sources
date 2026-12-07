/**
 * V193 (F-148 D3, Doc „V188 – Word und Excel im Portal“, W25): Excel-Formeln neu rechnen – ohne Bibliothek.
 * - Schreibweise: In der Datei stehen Formeln immer englisch (`SUM(A1:A3,2.5)`), angezeigt und getippt wird deutsch
 *   wie in Excel (`SUMME(A1:A3;2,5)`). `toFileFormula` / `toDeFormula` übersetzen (Texte in "…" und Blattnamen in '…'
 *   bleiben unberührt).
 * - Rechnen: Grundrechenarten, ^, %, Vergleiche, & sowie SUMME, MITTELWERT, MIN, MAX, ANZAHL, ANZAHL2, WENN, RUNDEN,
 *   AUFRUNDEN, ABRUNDEN, UND, ODER, NICHT, ABS, WENNFEHLER; seit V204 auch SVERWEIS, WVERWEIS, VERGLEICH, INDEX,
 *   SUMMEWENN(S), ZÄHLENWENN(S), MITTELWERTWENN(S), ANZAHLLEEREZELLEN, SUMMENPRODUKT, PRODUKT, MEDIAN, KGRÖSSTE,
 *   KKLEINSTE, GANZZAHL, REST, POTENZ, WURZEL, Text (VERKETTEN, LINKS, RECHTS, TEIL, LÄNGE, GROSS, KLEIN, GLÄTTEN,
 *   WECHSELN, TEXT), IST-Funktionen und Datum (HEUTE, JETZT, DATUM, JAHR, MONAT, TAG, WOCHENTAG, EDATUM, MONATSENDE,
 *   NETTOARBEITSTAGE, ARBEITSTAG); Bezüge auch auf andere Blätter (`Blatt2!A1`, `'Mein Blatt'!A1:B3`),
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
  // V204 (D3 erweitert): Nachschlagen, Bedingungen, Text, Datum, weitere Mathematik
  SVERWEIS: 'VLOOKUP', WVERWEIS: 'HLOOKUP', VERGLEICH: 'MATCH', INDEX: 'INDEX',
  SUMMEWENN: 'SUMIF', SUMMEWENNS: 'SUMIFS', ZÄHLENWENN: 'COUNTIF', ZÄHLENWENNS: 'COUNTIFS', MITTELWERTWENN: 'AVERAGEIF',
  MITTELWERTWENNS: 'AVERAGEIFS', ANZAHLLEEREZELLEN: 'COUNTBLANK', SUMMENPRODUKT: 'SUMPRODUCT', PRODUKT: 'PRODUCT',
  GANZZAHL: 'INT', REST: 'MOD', POTENZ: 'POWER', WURZEL: 'SQRT', MEDIAN: 'MEDIAN', KGRÖSSTE: 'LARGE', KKLEINSTE: 'SMALL',
  VERKETTEN: 'CONCATENATE', LINKS: 'LEFT', RECHTS: 'RIGHT', TEIL: 'MID', LÄNGE: 'LEN', GROSS: 'UPPER', KLEIN: 'LOWER',
  GLÄTTEN: 'TRIM', WECHSELN: 'SUBSTITUTE', TEXT: 'TEXT', ISTLEER: 'ISBLANK', ISTZAHL: 'ISNUMBER', ISTTEXT: 'ISTEXT',
  ISTFEHLER: 'ISERROR', HEUTE: 'TODAY', JETZT: 'NOW', DATUM: 'DATE', JAHR: 'YEAR', MONAT: 'MONTH', TAG: 'DAY',
  WOCHENTAG: 'WEEKDAY', EDATUM: 'EDATE', MONATSENDE: 'EOMONTH', NETTOARBEITSTAGE: 'NETWORKDAYS', ARBEITSTAG: 'WORKDAY',
  // V204: weitere deutsche Namen – gerechnet über die Funktions-Bibliothek (Formula.js, `excelExtra.ts`), sonst rechnet Excel
  STABW: 'STDEV', STABWN: 'STDEVP', VARIANZ: 'VAR', VARIANZEN: 'VARP', KORREL: 'CORREL', PROGNOSE: 'FORECAST', TREND: 'TREND',
  MITTELABW: 'AVEDEV', MODALWERT: 'MODE', RANG: 'RANK', QUANTIL: 'PERCENTILE', QUARTILE: 'QUARTILE', MAXA: 'MAXA', MINA: 'MINA',
  MITTELWERTA: 'AVERAGEA', GEOMITTEL: 'GEOMEAN', HARMITTEL: 'HARMEAN', STEIGUNG: 'SLOPE', ACHSENABSCHNITT: 'INTERCEPT',
  OBERGRENZE: 'CEILING', UNTERGRENZE: 'FLOOR', VORZEICHEN: 'SIGN', LN: 'LN', LOG: 'LOG', LOG10: 'LOG10', EXP: 'EXP', PI: 'PI',
  ZUFALLSZAHL: 'RAND', ZUFALLSBEREICH: 'RANDBETWEEN', KÜRZEN: 'TRUNC', GERADE: 'EVEN', UNGERADE: 'ODD', FAKULTÄT: 'FACT',
  KOMBINATIONEN: 'COMBIN', VARIATIONEN: 'PERMUT', GGT: 'GCD', KGV: 'LCM', SIN: 'SIN', COS: 'COS', TAN: 'TAN', ARCSIN: 'ASIN',
  ARCCOS: 'ACOS', ARCTAN: 'ATAN', BOGENMASS: 'RADIANS', GRAD: 'DEGREES', QUADRATESUMME: 'SUMSQ', RÖMISCH: 'ROMAN', VRUNDEN: 'MROUND',
  ZW: 'FV', BW: 'PV', RMZ: 'PMT', ZINS: 'RATE', ZZR: 'NPER', NBW: 'NPV', IKV: 'IRR', LIA: 'SLN', GDA: 'DDB', ZINSZ: 'IPMT', KAPZ: 'PPMT',
  EFFEKTIV: 'EFFECT', NOMINAL: 'NOMINAL', FINDEN: 'FIND', SUCHEN: 'SEARCH', ERSETZEN: 'REPLACE', WIEDERHOLEN: 'REPT', GROSS2: 'PROPER',
  SÄUBERN: 'CLEAN', CODE: 'CODE', ZEICHEN: 'CHAR', IDENTISCH: 'EXACT', WERT: 'VALUE', FEST: 'FIXED', T: 'T', N: 'N', ISTNV: 'ISNA',
  ISTLOG: 'ISLOGICAL', ISTGERADE: 'ISEVEN', ISTUNGERADE: 'ISODD', ISTFEHL: 'ISERR', ISTKTEXT: 'ISNONTEXT', NV: 'NA', WAHL: 'CHOOSE',
  ZEILEN: 'ROWS', SPALTEN: 'COLUMNS', STUNDE: 'HOUR', MINUTE: 'MINUTE', SEKUNDE: 'SECOND', ZEIT: 'TIME', KALENDERWOCHE: 'WEEKNUM',
  TAGE360: 'DAYS360', BRTEILJAHRE: 'YEARFRAC', SUMMEX2PY2: 'SUMX2PY2', SUMMEX2MY2: 'SUMX2MY2', SUMMEXMY2: 'SUMXMY2', HÄUFIGKEIT: 'FREQUENCY',
  SCHIEFE: 'SKEW', KURT: 'KURT', TEILERGEBNIS: 'SUBTOTAL', VERWEIS: 'LOOKUP', SUMQUADABW: 'DEVSQ', QUOTIENT: 'QUOTIENT', STANDARDISIERUNG: 'STANDARDIZE',
    BINOMVERT: 'BINOMDIST', NORMVERT: 'NORMDIST', STANDNORMVERT: 'NORMSDIST', NORMINV: 'NORMINV', KONFIDENZ: 'CONFIDENCE',
  // V206: neuere Funktionen – in der Datei mit Präfix `_xlfn.` (FILTER/SORTIEREN zusätzlich `_xlws.`), siehe XLFN
  WENNS: 'IFS', ERSTERWERT: 'SWITCH', XVERWEIS: 'XLOOKUP', XVERGLEICH: 'XMATCH', TEXTVERKETTEN: 'TEXTJOIN', TEXTKETTE: 'CONCAT',
  MAXWENNS: 'MAXIFS', MINWENNS: 'MINIFS', WENNNV: 'IFNA', XODER: 'XOR', TAGE: 'DAYS', ISOKALENDERWOCHE: 'ISOWEEKNUM',
  'STABW.S': 'STDEV.S', 'STABW.N': 'STDEV.P', 'VAR.S': 'VAR.S', 'VAR.P': 'VAR.P', 'RANG.GLEICH': 'RANK.EQ', 'RANG.MITTELW': 'RANK.AVG',
  'QUANTIL.INKL': 'PERCENTILE.INC', 'QUANTIL.EXKL': 'PERCENTILE.EXC', 'QUARTILE.INKL': 'QUARTILE.INC', 'QUARTILE.EXKL': 'QUARTILE.EXC',
  'MODUS.EINF': 'MODE.SNGL', 'NORM.VERT': 'NORM.DIST', 'NORM.INV': 'NORM.INV', 'NORM.S.VERT': 'NORM.S.DIST', 'KONFIDENZ.NORM': 'CONFIDENCE.NORM',
  'OBERGRENZE.MATHEMATIK': 'CEILING.MATH', 'UNTERGRENZE.MATHEMATIK': 'FLOOR.MATH',
  // V206: Matrix-Funktionen (Ergebnis über mehrere Zellen) – nur übersetzt, das Ergebnis aus der Datei bleibt (NO_CALC)
  FILTER: 'FILTER', SORTIEREN: 'SORT', SORTIERENNACH: 'SORTBY', EINDEUTIG: 'UNIQUE', SEQUENZ: 'SEQUENCE', ZUFALLSMATRIX: 'RANDARRAY',
  VSTAPELN: 'VSTACK', HSTAPELN: 'HSTACK', TEXTTEILEN: 'TEXTSPLIT', TEXTVOR: 'TEXTBEFORE', TEXTNACH: 'TEXTAFTER', LET: 'LET', LAMBDA: 'LAMBDA',
};
/**
 * V206: Funktionen, die Excel in der Datei mit `_xlfn.` schreibt (seit Excel 2010 neu) – ohne Präfix zeigt Excel #NAME?.
 * FILTER und SORT tragen zusätzlich `_xlws.`.
 */
const XLFN = new Set([
  'IFS', 'SWITCH', 'XLOOKUP', 'XMATCH', 'TEXTJOIN', 'CONCAT', 'MAXIFS', 'MINIFS', 'IFNA', 'XOR', 'DAYS', 'ISOWEEKNUM', 'STDEV.S',
  'STDEV.P', 'VAR.S', 'VAR.P', 'RANK.EQ', 'RANK.AVG', 'PERCENTILE.INC', 'PERCENTILE.EXC', 'QUARTILE.INC', 'QUARTILE.EXC', 'MODE.SNGL',
  'NORM.DIST', 'NORM.INV', 'NORM.S.DIST', 'CONFIDENCE.NORM', 'CEILING.MATH', 'FLOOR.MATH', 'FILTER', 'SORT', 'SORTBY', 'UNIQUE',
  'SEQUENCE', 'RANDARRAY', 'VSTACK', 'HSTACK', 'TEXTSPLIT', 'TEXTBEFORE', 'TEXTAFTER', 'LET', 'LAMBDA',
]);
const XLWS = new Set(['FILTER', 'SORT']);
/** V206: Präfix für die Datei (`XLOOKUP` → `_xlfn.XLOOKUP`, `FILTER` → `_xlfn._xlws.FILTER`). */
const filePrefix = (name: string): string => (XLFN.has(name) ? `_xlfn.${XLWS.has(name) ? '_xlws.' : ''}` : '');
/** V206: Ergebnis über mehrere Zellen – hier nie gerechnet, das gespeicherte Ergebnis bleibt (Excel rechnet beim Öffnen). */
const NO_CALC = new Set(['FILTER', 'SORT', 'SORTBY', 'UNIQUE', 'SEQUENCE', 'RANDARRAY', 'VSTACK', 'HSTACK', 'TEXTSPLIT', 'LET', 'LAMBDA']);
/** V204: Funktionen, deren Ergebnis ein Datum ist – eine Zelle im Format „Standard“ zeigt es als Datum. */
export const DATE_FUNCTIONS = ['TODAY', 'NOW', 'DATE', 'EDATE', 'EOMONTH', 'WORKDAY'];
const FN_DE: Record<string, string> = Object.fromEntries(Object.entries(FN).map(([de, en]) => [en, de]));
/** Funktionen, die hier selbst gerechnet werden (Dateinamen). */
const OWN = new Set([
  'SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'IF', 'ROUND', 'ROUNDUP', 'ROUNDDOWN', 'AND', 'OR', 'NOT', 'ABS', 'IFERROR',
  'VLOOKUP', 'HLOOKUP', 'MATCH', 'INDEX', 'SUMIF', 'SUMIFS', 'COUNTIF', 'COUNTIFS', 'AVERAGEIF', 'AVERAGEIFS', 'COUNTBLANK',
  'SUMPRODUCT', 'PRODUCT', 'INT', 'MOD', 'POWER', 'SQRT', 'MEDIAN', 'LARGE', 'SMALL', 'CONCATENATE', 'LEFT', 'RIGHT', 'MID', 'LEN',
  'UPPER', 'LOWER', 'TRIM', 'SUBSTITUTE', 'TEXT', 'ISBLANK', 'ISNUMBER', 'ISTEXT', 'ISERROR', 'TODAY', 'NOW', 'DATE', 'YEAR', 'MONTH',
  'DAY', 'WEEKDAY', 'EDATE', 'EOMONTH', 'NETWORKDAYS', 'WORKDAY', 'ROWS', 'COLUMNS', 'HOUR', 'MINUTE', 'SECOND', 'TIME', 'WEEKNUM', 'NA', 'ISNA', 'CHOOSE',
  // V206
  'IFS', 'SWITCH', 'XLOOKUP', 'XMATCH', 'TEXTJOIN', 'CONCAT', 'MAXIFS', 'MINIFS', 'IFNA', 'DAYS', 'ISOWEEKNUM',
]);
/** V204: weitere Funktionen aus einer Bibliothek (Dateiname → Funktion); Argumente: Zahl, Text, WAHR/FALSCH, null, Bereich als Zeilen. */
export type ExtraFn = (...args: unknown[]) => unknown;
let EXTRA: Record<string, ExtraFn> = {};
/** V204: Funktions-Bibliothek anmelden (`excelExtra.ts`). Eigene Funktionen gehen immer vor. */
export function registerFunctions(fns: Record<string, ExtraFn>): void {
  EXTRA = { ...fns };
}
/** Wird diese Funktion gerechnet (selbst oder über die Bibliothek)? */
export const knownFunction = (name: string): boolean => !NO_CALC.has(name) && (OWN.has(name) || typeof EXTRA[name] === 'function');
/** Funktionen, die selbst gerechnet werden (Dateinamen). */
export const KNOWN_FUNCTIONS = [...OWN];

// ---------- Zerlegen ----------

type Tok =
  | { t: 'num'; v: number; src: string }
  | { t: 'str'; v: string; src: string }
  | { t: 'bool'; v: boolean; src: string }
  | { t: 'err'; v: string; src: string }
  | { t: 'ref'; sheet?: string; a: string; b?: string; src: string }
  | { t: 'fn'; v: string; src: string; pre: string }
  | { t: 'name'; src: string }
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
      // V206: neuere Funktionen tragen in der Datei `_xlfn.` (und `_xlws.`)
      String.raw`(?<fn>(?:_xlfn\.)?(?:_xlws\.)?[A-Za-zÄÖÜäöü][A-Za-z0-9.ÄÖÜäöüß]*)(?=\s*\()`,
      de ? String.raw`(?<num>\d+(?:,\d+)?(?:[eE][-+]?\d+)?|,\d+)` : String.raw`(?<num>\d+(?:\.\d+)?(?:[eE][-+]?\d+)?|\.\d+)`,
      String.raw`(?<bool>(?:TRUE|FALSE|WAHR|FALSCH)\b)`,
      // V206: Name ohne Klammer (benannter Bereich, Parameter `_xlpm.x` in LET/LAMBDA) – bleibt, wie er ist
      String.raw`(?<name>[A-Za-z_\\ÄÖÜäöü][\w.ÄÖÜäöüß]*)`,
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
    } else if (g.fn) {
      const pre = /^(?:_xlfn\.)?(?:_xlws\.)?/i.exec(src)![0];
      out.push({ t: 'fn', v: src.slice(pre.length).toUpperCase(), src, pre });
    } else if (g.name) out.push({ t: 'name', src });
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
        if (k.t === 'fn') {
          const en = FN[k.v] ?? k.v;
          return (filePrefix(en) || k.pre) + en;
        }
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
        // V206: Präfix fällt bei bekannten Namen weg; unbekannte behalten es, damit es beim Speichern nicht verloren geht
        if (k.t === 'fn') return FN_DE[k.v] ?? (XLFN.has(k.v) ? k.v : k.pre + k.v);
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
  | { k: 'name'; v: string }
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
    if (t.t === 'name') return { k: 'name', v: t.src };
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
  /** V204: „jetzt“ für HEUTE/JETZT (Test setzt es fest) */
  now?: Date;
  /** V204: Zahl im Zahlenformat (für TEXT) – Excel-Schreibweise, Ausgabe deutsch */
  fmt?: (v: number, code: string) => string;
}

const RANGE_MAX = 200_000;

function cellRC(a: string): { r: number; c: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)?$/.exec(a);
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { r: m[2] ? +m[2] : 0, c };
}

/** Bereich: Werte zeilenweise, `w` = Breite (Spalten) */
type Cells = { range: FVal[]; w: number };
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
  return { range, w: cb - ca + 1 };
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
    case 'name':
      // V206: benannte Bereiche kennt der Rechner nicht – `canCalc` lässt solche Formeln aus
      return E(ERR.name);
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
      return moreFn(name, args, book, here);
  }
}

// ---------- V204: weitere Funktionen ----------

/** Bereich oder Einzelwert als Bereich (1 × 1). */
const asRange = (v: FVal | Cells): Cells => (isRange(v) ? v : { range: [v], w: 1 });

/** Text mit Platzhaltern * und ? (~ hebt auf) → Muster, ohne Groß/klein. */
function wildRe(t: string): RegExp {
  let out = '';
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '~' && i + 1 < t.length) out += t[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    else if (ch === '*') out += '[\\s\\S]*';
    else if (ch === '?') out += '[\\s\\S]';
    else out += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${out}$`, 'i');
}

/** Zahl aus Text ohne Fehler (deutsch oder Datei), sonst null. */
function numOf(t: string): number | null {
  const n = toNum(t.trim());
  return isErr(n) || t.trim() === '' ? null : n;
}

/** Kriterium wie in ZÄHLENWENN („>5“, „<>x“, „Ber*“, 5, WAHR, „“ = leer). */
export function critTest(crit: FVal): (v: FVal) => boolean {
  if (isErr(crit)) return () => false;
  if (crit === null) crit = '';
  if (typeof crit === 'number') return (v) => (typeof v === 'number' ? v === crit : typeof v === 'string' && numOf(v) === crit);
  if (typeof crit === 'boolean') return (v) => v === crit;
  const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(crit)!;
  const op = m[1] ?? '';
  const rest = m[2];
  const n = numOf(rest);
  const b = /^(wahr|true)$/i.test(rest) ? true : /^(falsch|false)$/i.test(rest) ? false : null;
  const empty = (v: FVal) => v === null || v === '';
  const eq = (v: FVal): boolean => {
    if (rest === '') return empty(v);
    if (n !== null) return typeof v === 'number' ? Math.abs(v - n) < 1e-12 : typeof v === 'string' && numOf(v) === n;
    if (b !== null) return v === b;
    return typeof v === 'string' && wildRe(rest).test(v);
  };
  if (op === '' || op === '=') return op === '=' && rest === '' ? (v) => v === null : eq;
  if (op === '<>') return rest === '' ? (v) => !empty(v) : (v) => !eq(v);
  return (v) => {
    let c: number;
    if (n !== null) {
      if (typeof v !== 'number') return false;
      c = v < n ? -1 : v > n ? 1 : 0;
    } else {
      if (typeof v !== 'string' || v === '') return false;
      c = v.localeCompare(rest, 'de', { sensitivity: 'base' });
    }
    return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
  };
}

/** Gleich beim Nachschlagen: Text ohne Groß/klein und mit Platzhaltern, Zahl zu Zahl. */
function lookEq(x: FVal, v: FVal): boolean {
  if (typeof x === 'string' && typeof v === 'string') return /[*?~]/.test(x) ? wildRe(x).test(v) : x.localeCompare(v, 'de', { sensitivity: 'base' }) === 0;
  if (typeof x === 'number' && typeof v === 'number') return Math.abs(x - v) < 1e-12;
  return x === v && x !== null;
}
const sameKind = (a: FVal, b: FVal) => typeof a === typeof b && a !== null && b !== null;

/** Stelle (0-basiert) in einer Liste: genau (0), größter Wert ≤ (1, aufsteigend), kleinster Wert ≥ (−1, absteigend). */
function findIn(list: FVal[], x: FVal, mode: 0 | 1 | -1): number {
  if (mode === 0) return list.findIndex((v) => lookEq(x, v));
  let best = -1;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (!sameKind(v, x)) continue;
    const c = compare(v, x);
    if (mode === 1 ? c <= 0 : c >= 0) best = i;
    else break;
  }
  return best;
}

// Datum: Excel-Seriennummer (1900-System, mit dem 29.02.1900 aus Lotus)
const DAY = 86_400_000;
const BASE = Date.UTC(1899, 11, 30);
function serialOf(y: number, m: number, d: number): number {
  const n = Math.round((Date.UTC(y, m - 1, d) - BASE) / DAY);
  return n < 61 ? n - 1 : n;
}
function ymdOf(serial: number): { y: number; m: number; d: number; wd: number } {
  const n = Math.floor(serial);
  const t = new Date(BASE + (n < 61 ? n + 1 : n) * DAY);
  if (n === 60) return { y: 1900, m: 2, d: 29, wd: 3 };
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() };
}
const isWorkday = (serial: number, free: Set<number>) => {
  const wd = ymdOf(serial).wd;
  return wd !== 0 && wd !== 6 && !free.has(Math.floor(serial));
};

/** Zahlenformat in TEXT(): deutsche Schreibweise (TT.MM.JJJJ, #.##0,00) → Excel-Schreibweise. */
export function textFormatCode(code: string): string {
  let out = '';
  let inQ = false;
  // Dezimalkomma deutsch: hinter dem letzten Komma nur Nullen (0,00 · #.##0,0 %)
  const parts = code.replace(/"[^"]*"/g, '').split(',');
  const date = /[TJ]/.test(code.replace(/"[^"]*"/g, ''));
  const german = !date && parts.length > 1 && /^0+(?![#0])/.test(parts[parts.length - 1]);
  for (const ch of code) {
    if (ch === '"') inQ = !inQ;
    if (inQ || ch === '"') out += ch;
    else if (date) out += ch === 'T' || ch === 't' ? 'd' : ch === 'J' || ch === 'j' ? 'y' : ch === 'M' ? 'm' : ch;
    else if (!german) out += ch;
    else if (ch === ',') out += '.';
    else if (ch === '.') out += ',';
    else out += ch;
  }
  return out;
}

/** V206: gleich ohne Platzhalter (XVERWEIS genau, ERSTERWERT) – Text ohne Groß/klein. */
function plainEq(x: FVal, v: FVal): boolean {
  if (typeof x === 'string' && typeof v === 'string') return x.localeCompare(v, 'de', { sensitivity: 'base' }) === 0;
  if (typeof x === 'number' && typeof v === 'number') return Math.abs(x - v) < 1e-12;
  if (x === null || x === '') return v === null || v === '';
  return x === v;
}

/**
 * V206: Suche wie XVERWEIS/XVERGLEICH. `mode` 0 genau, −1 genau oder nächstkleiner, 1 genau oder nächstgrößer,
 * 2 Platzhalter (* ? ~). Liste muss nicht sortiert sein; `back` sucht vom Ende. Binärsuche (±2) wie ±1.
 */
function xFind(list: FVal[], x: FVal, mode: 0 | -1 | 1 | 2, back: boolean): number {
  const order = back ? list.map((_, i) => list.length - 1 - i) : list.map((_, i) => i);
  if (mode === 2) {
    const re = typeof x === 'string' ? wildRe(x) : null;
    return order.find((i) => (re ? typeof list[i] === 'string' && re.test(list[i] as string) : plainEq(x, list[i]))) ?? -1;
  }
  const hit = order.find((i) => plainEq(x, list[i]));
  if (hit !== undefined || mode === 0) return hit ?? -1;
  let best = -1;
  for (const i of order) {
    const v = list[i];
    if (!sameKind(v, x)) continue;
    const c = compare(v, x);
    if (mode === -1 ? c >= 0 : c <= 0) continue;
    if (best < 0 || (mode === -1 ? compare(v, list[best]) > 0 : compare(v, list[best]) < 0)) best = i;
  }
  return best;
}

function moreFn(name: string, args: Node[], book: FBook, here: number): FVal {
  const raw = (i: number) => (i < args.length ? evalNode(args[i], book, here) : null);
  const arg = (i: number) => one(raw(i));
  const num = (i: number, dflt?: number): number | FErr => (i >= args.length && dflt !== undefined ? dflt : toNum(arg(i)));
  const txt = (i: number): string | FErr => toText(arg(i));
  const need = (lo: number, hi = lo) => args.length >= lo && args.length <= hi;
  const now = book.now ?? new Date();
  switch (name) {
    // ----- Nachschlagen
    case 'VLOOKUP':
    case 'HLOOKUP': {
      if (!need(3, 4)) return E(ERR.value);
      const x = arg(0);
      if (isErr(x)) return x;
      const t = asRange(raw(1));
      const k = num(2);
      if (isErr(k)) return k;
      const approx = args.length < 4 ? true : toBool(arg(3));
      if (isErr(approx)) return approx;
      const h = t.range.length / t.w;
      const lines = name === 'VLOOKUP' ? h : t.w;
      const span = name === 'VLOOKUP' ? t.w : h;
      const at = (line: number, pos: number) => (name === 'VLOOKUP' ? t.range[line * t.w + pos] : t.range[pos * t.w + line]);
      if (Math.trunc(k) < 1) return E(ERR.value);
      if (Math.trunc(k) > span) return E(ERR.ref);
      const keys = Array.from({ length: lines }, (_, i) => at(i, 0));
      const i = findIn(keys, x, approx ? 1 : 0);
      return i < 0 ? E(ERR.na) : at(i, Math.trunc(k) - 1);
    }
    case 'MATCH': {
      if (!need(2, 3)) return E(ERR.value);
      const x = arg(0);
      if (isErr(x)) return x;
      const t = asRange(raw(1));
      if (t.w !== 1 && t.range.length !== t.w) return E(ERR.na);
      const mode = num(2, 1);
      if (isErr(mode)) return mode;
      const i = findIn(t.range, x, mode > 0 ? 1 : mode < 0 ? -1 : 0);
      return i < 0 ? E(ERR.na) : i + 1;
    }
    case 'INDEX': {
      if (!need(2, 3)) return E(ERR.value);
      const t = asRange(raw(0));
      const h = t.range.length / t.w;
      let r = num(1);
      let c = num(2, 1);
      if (isErr(r)) return r;
      if (isErr(c)) return c;
      // eine Zeile, eine Zahl: Spalte
      if (args.length === 2 && h === 1 && t.w > 1) [r, c] = [1, r];
      [r, c] = [Math.trunc(r), Math.trunc(c)];
      if (r < 1 || c < 1 || r > h || c > t.w) return E(ERR.ref);
      return t.range[(r - 1) * t.w + (c - 1)];
    }
    // ----- Bedingungen
    case 'SUMIF':
    case 'COUNTIF':
    case 'AVERAGEIF': {
      if (!(name === 'COUNTIF' ? need(2) : need(2, 3))) return E(ERR.value);
      const t = asRange(raw(0));
      const ok = critTest(arg(1));
      const vals = args.length > 2 ? asRange(raw(2)).range : t.range;
      let sum = 0;
      let k = 0;
      for (let i = 0; i < t.range.length; i++) {
        if (!ok(t.range[i])) continue;
        if (name === 'COUNTIF') {
          k++;
          continue;
        }
        const v = vals[i];
        if (isErr(v)) return v;
        if (typeof v === 'number') (sum += v), k++;
      }
      return name === 'COUNTIF' ? k : name === 'SUMIF' ? sum : k ? sum / k : E(ERR.div0);
    }
    case 'SUMIFS':
    case 'COUNTIFS':
    case 'AVERAGEIFS': {
      const off = name === 'COUNTIFS' ? 0 : 1;
      if (args.length < off + 2 || (args.length - off) % 2) return E(ERR.value);
      const vals = off ? asRange(raw(0)).range : [];
      const pairs: { r: FVal[]; ok: (v: FVal) => boolean }[] = [];
      for (let i = off; i < args.length; i += 2) pairs.push({ r: asRange(raw(i)).range, ok: critTest(arg(i + 1)) });
      const len = off ? vals.length : pairs[0].r.length;
      if (pairs.some((p) => p.r.length !== len)) return E(ERR.value);
      let sum = 0;
      let k = 0;
      for (let i = 0; i < len; i++) {
        if (!pairs.every((p) => p.ok(p.r[i]))) continue;
        if (!off) {
          k++;
          continue;
        }
        const v = vals[i];
        if (isErr(v)) return v;
        if (typeof v === 'number') (sum += v), k++;
      }
      return name === 'COUNTIFS' ? k : name === 'SUMIFS' ? sum : k ? sum / k : E(ERR.div0);
    }
    case 'COUNTBLANK': {
      if (!need(1)) return E(ERR.value);
      return asRange(raw(0)).range.filter((v) => v === null || v === '').length;
    }
    // ----- Mathematik
    case 'SUMPRODUCT': {
      if (!args.length) return E(ERR.value);
      const rs = args.map((_, i) => asRange(raw(i)).range);
      if (rs.some((r) => r.length !== rs[0].length)) return E(ERR.value);
      let s = 0;
      for (let i = 0; i < rs[0].length; i++) {
        let p = 1;
        for (const r of rs) {
          const v = r[i];
          if (isErr(v)) return v;
          p *= typeof v === 'number' ? v : 0;
        }
        s += p;
      }
      return s;
    }
    case 'PRODUCT': {
      const xs = nums(args.map((_, i) => raw(i)));
      return isErr(xs) ? xs : xs.length ? xs.reduce((p, x) => p * x, 1) : 0;
    }
    case 'MEDIAN':
    case 'LARGE':
    case 'SMALL': {
      const one1 = name === 'MEDIAN';
      if (!one1 && !need(2)) return E(ERR.value);
      const xs = nums(one1 ? args.map((_, i) => raw(i)) : [raw(0)]);
      if (isErr(xs)) return xs;
      const s = [...xs].sort((a, b) => a - b);
      if (one1) return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : E(ERR.num);
      const k = num(1);
      if (isErr(k)) return k;
      const kk = Math.ceil(k);
      if (kk < 1 || kk > s.length) return E(ERR.num);
      return name === 'SMALL' ? s[kk - 1] : s[s.length - kk];
    }
    case 'INT':
    case 'SQRT': {
      if (!need(1)) return E(ERR.value);
      const x = num(0);
      if (isErr(x)) return x;
      if (name === 'INT') return Math.floor(x);
      return x < 0 ? E(ERR.num) : Math.sqrt(x);
    }
    case 'MOD':
    case 'POWER': {
      if (!need(2)) return E(ERR.value);
      const a = num(0);
      const b = num(1);
      if (isErr(a)) return a;
      if (isErr(b)) return b;
      if (name === 'MOD') return b === 0 ? E(ERR.div0) : a - b * Math.floor(a / b);
      const p = a ** b;
      return Number.isFinite(p) ? p : E(ERR.num);
    }
    // ----- Text
    case 'CONCATENATE': {
      let out = '';
      for (let i = 0; i < args.length; i++) {
        const t = txt(i);
        if (isErr(t)) return t;
        out += t;
      }
      return out;
    }
    case 'LEFT':
    case 'RIGHT': {
      if (!need(1, 2)) return E(ERR.value);
      const t = txt(0);
      const k = num(1, 1);
      if (isErr(t)) return t;
      if (isErr(k)) return k;
      if (k < 0) return E(ERR.value);
      const n = Math.trunc(k);
      return name === 'LEFT' ? t.slice(0, n) : n ? t.slice(-n) : '';
    }
    case 'MID': {
      if (!need(3)) return E(ERR.value);
      const t = txt(0);
      const a = num(1);
      const k = num(2);
      if (isErr(t)) return t;
      if (isErr(a)) return a;
      if (isErr(k)) return k;
      if (a < 1 || k < 0) return E(ERR.value);
      return t.substr(Math.trunc(a) - 1, Math.trunc(k));
    }
    case 'LEN':
    case 'UPPER':
    case 'LOWER':
    case 'TRIM': {
      if (!need(1)) return E(ERR.value);
      const t = txt(0);
      if (isErr(t)) return t;
      if (name === 'LEN') return t.length;
      if (name === 'UPPER') return t.toLocaleUpperCase('de');
      if (name === 'LOWER') return t.toLocaleLowerCase('de');
      return t.replace(/ +/g, ' ').trim();
    }
    case 'SUBSTITUTE': {
      if (!need(3, 4)) return E(ERR.value);
      const [t, a, b] = [txt(0), txt(1), txt(2)];
      if (isErr(t)) return t;
      if (isErr(a)) return a;
      if (isErr(b)) return b;
      if (!a) return t;
      if (args.length < 4) return t.split(a).join(b);
      const k = num(3);
      if (isErr(k)) return k;
      if (k < 1) return E(ERR.value);
      let at = -1;
      for (let i = 0; i < Math.trunc(k); i++) {
        at = t.indexOf(a, at + 1);
        if (at < 0) return t;
      }
      return t.slice(0, at) + b + t.slice(at + a.length);
    }
    case 'TEXT': {
      if (!need(2)) return E(ERR.value);
      const v = arg(0);
      const code = txt(1);
      if (isErr(v)) return v;
      if (isErr(code)) return code;
      const n = typeof v === 'string' ? numOf(v) : typeof v === 'boolean' ? null : (v ?? 0);
      if (n === null) return toText(v);
      return book.fmt ? book.fmt(n, textFormatCode(code)) : numText(n);
    }
    case 'ISBLANK':
    case 'ISNUMBER':
    case 'ISTEXT':
    case 'ISERROR': {
      if (!need(1)) return E(ERR.value);
      const v = arg(0);
      if (name === 'ISERROR') return isErr(v);
      if (name === 'ISBLANK') return v === null;
      return name === 'ISNUMBER' ? typeof v === 'number' : typeof v === 'string';
    }
    // ----- Datum
    case 'TODAY':
    case 'NOW': {
      if (!need(0)) return E(ERR.value);
      const d = serialOf(now.getFullYear(), now.getMonth() + 1, now.getDate());
      if (name === 'TODAY') return d;
      return d + (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
    }
    case 'DATE': {
      if (!need(3)) return E(ERR.value);
      const [y, m, d] = [num(0), num(1), num(2)];
      if (isErr(y)) return y;
      if (isErr(m)) return m;
      if (isErr(d)) return d;
      const yy = Math.trunc(y) < 1900 ? Math.trunc(y) + 1900 : Math.trunc(y);
      const s = serialOf(yy, Math.trunc(m), Math.trunc(d));
      return s < 0 ? E(ERR.num) : s;
    }
    case 'YEAR':
    case 'MONTH':
    case 'DAY':
    case 'WEEKDAY': {
      if (!(name === 'WEEKDAY' ? need(1, 2) : need(1))) return E(ERR.value);
      const s = num(0);
      if (isErr(s)) return s;
      if (s < 0) return E(ERR.num);
      const t = ymdOf(s);
      if (name === 'YEAR') return t.y;
      if (name === 'MONTH') return t.m;
      if (name === 'DAY') return t.d;
      const type = num(1, 1);
      if (isErr(type)) return type;
      // 1: So = 1 … Sa = 7 · 2: Mo = 1 … So = 7 · 3: Mo = 0 … So = 6
      if (type === 1) return t.wd + 1;
      if (type === 2) return ((t.wd + 6) % 7) + 1;
      if (type === 3) return (t.wd + 6) % 7;
      return E(ERR.num);
    }
    case 'EDATE':
    case 'EOMONTH': {
      if (!need(2)) return E(ERR.value);
      const s = num(0);
      const k = num(1);
      if (isErr(s)) return s;
      if (isErr(k)) return k;
      const t = ymdOf(s);
      const m = t.m + Math.trunc(k);
      if (name === 'EOMONTH') return serialOf(t.y, m + 1, 0);
      const last = new Date(Date.UTC(t.y, m, 0)).getUTCDate();
      return serialOf(t.y, m, Math.min(t.d, last));
    }
    case 'NETWORKDAYS':
    case 'WORKDAY': {
      if (!need(2, 3)) return E(ERR.value);
      const a = num(0);
      const b = num(1);
      if (isErr(a)) return a;
      if (isErr(b)) return b;
      const free = new Set<number>();
      if (args.length > 2)
        for (const v of asRange(raw(2)).range) {
          if (isErr(v)) return v;
          if (typeof v === 'number') free.add(Math.floor(v));
        }
      if (name === 'NETWORKDAYS') {
        const [lo, hi] = [Math.floor(Math.min(a, b)), Math.floor(Math.max(a, b))];
        if (hi - lo > 100_000) return E(ERR.num);
        let k = 0;
        for (let d = lo; d <= hi; d++) if (isWorkday(d, free)) k++;
        return a <= b ? k : -k;
      }
      let d = Math.floor(a);
      let left = Math.trunc(b);
      const step = left < 0 ? -1 : 1;
      if (Math.abs(left) > 100_000) return E(ERR.num);
      while (left) {
        d += step;
        if (isWorkday(d, free)) left -= step;
      }
      return d;
    }
    case 'ROWS':
    case 'COLUMNS': {
      if (!need(1)) return E(ERR.value);
      const t = asRange(raw(0));
      return name === 'ROWS' ? t.range.length / t.w : t.w;
    }
    case 'HOUR':
    case 'MINUTE':
    case 'SECOND': {
      if (!need(1)) return E(ERR.value);
      const s = num(0);
      if (isErr(s)) return s;
      if (s < 0) return E(ERR.num);
      const secs = Math.round((s - Math.floor(s)) * 86400) % 86400;
      return name === 'HOUR' ? Math.floor(secs / 3600) : name === 'MINUTE' ? Math.floor(secs / 60) % 60 : secs % 60;
    }
    case 'TIME': {
      if (!need(3)) return E(ERR.value);
      const [h, m, sec] = [num(0), num(1), num(2)];
      if (isErr(h)) return h;
      if (isErr(m)) return m;
      if (isErr(sec)) return sec;
      const t = (Math.trunc(h) * 3600 + Math.trunc(m) * 60 + Math.trunc(sec)) / 86400;
      return t < 0 ? E(ERR.num) : t - Math.floor(t);
    }
    case 'WEEKNUM': {
      if (!need(1, 2)) return E(ERR.value);
      const s = num(0);
      const type = num(1, 1);
      if (isErr(s)) return s;
      if (isErr(type)) return type;
      const t = ymdOf(s);
      if (type === 21) {
        // ISO 8601: Woche mit dem ersten Donnerstag
        const d = new Date(Date.UTC(t.y, t.m - 1, t.d));
        d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + 3);
        return 1 + Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY / 7);
      }
      const start = type === 2 ? 1 : 0; // 1: Woche ab Sonntag · 2: ab Montag
      const jan1 = new Date(Date.UTC(t.y, 0, 1)).getUTCDay();
      const doy = Math.round((Date.UTC(t.y, t.m - 1, t.d) - Date.UTC(t.y, 0, 1)) / DAY);
      return Math.floor((doy + ((jan1 - start + 7) % 7)) / 7) + 1;
    }
    // ----- V206: neuere Funktionen (`_xlfn.`)
    case 'IFS': {
      if (args.length < 2 || args.length % 2) return E(ERR.value);
      for (let i = 0; i < args.length; i += 2) {
        const c = toBool(arg(i));
        if (isErr(c)) return c;
        if (c) return arg(i + 1);
      }
      return E(ERR.na);
    }
    case 'SWITCH': {
      if (args.length < 3) return E(ERR.value);
      const x = arg(0);
      if (isErr(x)) return x;
      const pairs = args.length - 1 - ((args.length - 1) % 2);
      for (let i = 1; i < pairs; i += 2) {
        const v = arg(i);
        if (isErr(v)) return v;
        if (plainEq(x, v)) return arg(i + 1);
      }
      return (args.length - 1) % 2 ? arg(args.length - 1) : E(ERR.na);
    }
    case 'IFNA': {
      if (!need(2)) return E(ERR.value);
      const v = arg(0);
      return isErr(v) && v.err === ERR.na ? arg(1) : v;
    }
    case 'XLOOKUP':
    case 'XMATCH': {
      const look = name === 'XLOOKUP';
      if (!(look ? need(3, 6) : need(2, 4))) return E(ERR.value);
      const x = arg(0);
      if (isErr(x)) return x;
      const keys = asRange(raw(1));
      const h = keys.range.length / keys.w;
      if (keys.w !== 1 && h !== 1) return E(ERR.value);
      const mi = look ? 4 : 2;
      const mode = args.length > mi && arg(mi) !== null ? num(mi) : 0;
      const dir = args.length > mi + 1 && arg(mi + 1) !== null ? num(mi + 1) : 1;
      if (isErr(mode)) return mode;
      if (isErr(dir)) return dir;
      if (![0, -1, 1, 2].includes(mode) || ![1, -1, 2, -2].includes(dir)) return E(ERR.value);
      const i = xFind(keys.range, x, mode as 0 | -1 | 1 | 2, dir < 0);
      if (!look) return i < 0 ? E(ERR.na) : i + 1;
      const ret = asRange(raw(2));
      const vertical = keys.w === 1 && keys.range.length > 1;
      const rh = ret.range.length / ret.w;
      if ((vertical ? rh : ret.w) !== keys.range.length) return E(ERR.value);
      if (i < 0) return args.length > 3 && arg(3) !== null ? arg(3) : E(ERR.na);
      // mehrere Spalten/Zeilen als Ergebnis: Excel füllt Nachbarzellen – hier die erste (die Formelzelle)
      return vertical ? ret.range[i * ret.w] : ret.range[i];
    }
    case 'TEXTJOIN':
    case 'CONCAT': {
      const join = name === 'TEXTJOIN';
      if (join ? args.length < 3 : !args.length) return E(ERR.value);
      let skip = false;
      let seps: string[] = [''];
      if (join) {
        const d = asRange(raw(0)).range.map((v) => toText(v));
        const bad = d.find(isErr);
        if (bad) return bad;
        seps = d as string[];
        const b = toBool(arg(1));
        if (isErr(b)) return b;
        skip = b;
      }
      const parts: string[] = [];
      for (let i = join ? 2 : 0; i < args.length; i++)
        for (const v of asRange(raw(i)).range) {
          const t = toText(v);
          if (isErr(t)) return t;
          if (skip && t === '') continue;
          parts.push(t);
        }
      let out = parts[0] ?? '';
      for (let i = 1; i < parts.length; i++) out += (seps[(i - 1) % seps.length] ?? '') + parts[i];
      return out.length > 32_767 ? E(ERR.value) : out;
    }
    case 'MAXIFS':
    case 'MINIFS': {
      if (args.length < 3 || (args.length - 1) % 2) return E(ERR.value);
      const vals = asRange(raw(0)).range;
      const pairs: { r: FVal[]; ok: (v: FVal) => boolean }[] = [];
      for (let i = 1; i < args.length; i += 2) pairs.push({ r: asRange(raw(i)).range, ok: critTest(arg(i + 1)) });
      if (pairs.some((p) => p.r.length !== vals.length)) return E(ERR.value);
      let best: number | null = null;
      for (let i = 0; i < vals.length; i++) {
        if (!pairs.every((p) => p.ok(p.r[i]))) continue;
        const v = vals[i];
        if (isErr(v)) return v;
        if (typeof v !== 'number') continue;
        if (best === null || (name === 'MAXIFS' ? v > best : v < best)) best = v;
      }
      return best ?? 0;
    }
    case 'DAYS': {
      if (!need(2)) return E(ERR.value);
      const a = num(0);
      const b = num(1);
      if (isErr(a)) return a;
      if (isErr(b)) return b;
      return Math.floor(a) - Math.floor(b);
    }
    case 'ISOWEEKNUM': {
      if (!need(1)) return E(ERR.value);
      const x = num(0);
      if (isErr(x)) return x;
      if (x < 0) return E(ERR.num);
      // ISO: Woche mit dem Donnerstag dieser Woche
      const n = Math.floor(x);
      const wd = (ymdOf(n).wd + 6) % 7; // Mo = 0
      const thu = n - wd + 3;
      const y = ymdOf(thu).y;
      return Math.floor((thu - serialOf(y, 1, 1)) / 7) + 1;
    }
    case 'NA':
      return need(0) ? E(ERR.na) : E(ERR.value);
    case 'ISNA': {
      if (!need(1)) return E(ERR.value);
      const v = arg(0);
      return isErr(v) && v.err === ERR.na;
    }
    case 'CHOOSE': {
      if (args.length < 2) return E(ERR.value);
      const k = num(0);
      if (isErr(k)) return k;
      const i = Math.trunc(k);
      return i < 1 || i >= args.length ? E(ERR.value) : arg(i);
    }
    default:
      return extraFn(name, args.map((_, i) => raw(i)));
  }
}

/** V204: Funktion aus der Bibliothek – Bereiche als Zeilen (2-D), Fehler und Datumswerte zurück in Excel-Art. */
function extraFn(name: string, vals: (FVal | Cells)[]): FVal {
  const fn = EXTRA[name];
  if (typeof fn !== 'function') return E(ERR.name);
  const errOf = (e: FErr) => Object.assign(new Error(e.err), { name: e.err });
  const conv = (v: FVal): unknown => (isErr(v) ? errOf(v) : v === null ? undefined : v);
  const args = vals.map((v) => {
    if (!isRange(v)) return conv(v);
    const rows: unknown[][] = [];
    for (let i = 0; i < v.range.length; i += v.w) rows.push(v.range.slice(i, i + v.w).map(conv));
    return rows;
  });
  let out: unknown;
  try {
    out = fn(...args);
  } catch {
    return E(ERR.value);
  }
  const back = (r: unknown): FVal => {
    if (Array.isArray(r)) return r.length ? back(r[0]) : E(ERR.value);
    if (r instanceof Error) {
      const m = /#[A-Z0-9/!?]+/.exec(`${r.message} ${r.name}`)?.[0] ?? ERR.value;
      return E(m === '#N/A' || m === '#NUM!' || m === '#DIV/0!' || m === '#VALUE!' || m === '#REF!' || m === '#NAME?' || m === '#NULL!' ? m : ERR.value);
    }
    if (r instanceof Date) return Number.isNaN(r.getTime()) ? E(ERR.value) : serialOf(r.getFullYear(), r.getMonth() + 1, r.getDate()) + (r.getHours() * 3600 + r.getMinutes() * 60 + r.getSeconds()) / 86400;
    if (typeof r === 'number') return Number.isFinite(r) ? r : E(ERR.num);
    if (typeof r === 'string' || typeof r === 'boolean') return r;
    if (r === undefined || r === null) return 0;
    return E(ERR.value);
  };
  return back(out);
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

/**
 * V204: Ergibt die Formel ein Datum (wie Excel: HEUTE(), DATUM(…), auch HEUTE()+14)? Dann zeigt eine Zelle im Format
 * „Standard“ sie als Datum.
 */
export function isDateFormula(file: string): boolean {
  try {
    const d = (n: Node): boolean => (n.k === 'fn' ? DATE_FUNCTIONS.includes(n.name) : n.k === 'bin' && (n.op === '+' || n.op === '-') ? d(n.l) || (n.op === '+' && d(n.r)) : false);
    return d(parseFormula(file));
  } catch {
    return false;
  }
}

/** Kann die Formel gerechnet werden (alle Funktionen bekannt, Syntax in Ordnung)? */
export function canCalc(file: string): boolean {
  try {
    const walk = (n: Node): boolean =>
      n.k === 'fn' ? knownFunction(n.name) && n.args.every(walk) : n.k === 'bin' ? walk(n.l) && walk(n.r) : n.k === 'un' || n.k === 'pct' ? walk(n.x) : n.k !== 'name';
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
export function recalc(names: string[], cells: (si: number) => Record<string, FCell>, opts: { now?: Date; fmt?: (v: number, code: string) => string } = {}): Map<string, FVal> {
  const sheets = names.map((_, i) => cells(i));
  const rowsOf = sheets.map((s) => Object.keys(s).reduce((m, a) => Math.max(m, cellRC(a)?.r ?? 0), 0));
  const done = new Map<string, FVal>();
  const busy = new Set<string>();
  const lower = names.map((n) => n.toLowerCase());
  const book: FBook = {
    ...opts,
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
