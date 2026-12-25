/**
 * F-111, erster Baustein (A525): Rechnen im Suchfeld. Wer „12,5*4“ tippt, sieht das Ergebnis als Treffer.
 * - Zahlen in der Schreibweise der Oberfläche: deutsch 1.234,5 · englisch 1,234.5. Das jeweils andere Zeichen gilt
 *   als Komma, wenn es keine Tausender trennt („2.5“ ist auch deutsch zweieinhalb).
 * - + − * / ^ und Klammern, auch ×, ÷, · und „3 x 4“; „10 : 2“ nur mit Leerzeichen, sonst wäre es eine Uhrzeit.
 * - Prozent wie auf dem Taschenrechner: 200 + 19 % = 238, 200 * 19 % = 38.
 * - Datum, Uhrzeit und Rufnummer sind keine Rechnung. Ein „=“ davor erzwingt das Rechnen.
 * Reine Funktionen (mit Test).
 */
import { type UiLang } from './lang';

export interface Calc {
  /** die Rechnung, lesbar gesetzt */
  sum: string;
  /** Ergebnis zum Lesen, mit Tausendertrennung */
  shown: string;
  /** Ergebnis zum Einsetzen, ohne Tausendertrennung */
  copy: string;
  /** mit „=“ eingegeben */
  forced: boolean;
}

type Tok = { n: number } | { op: string };

/** Zahl in der Schreibweise der Sprache; null = keine. */
export function readNumber(s: string, lang: UiLang): number | null {
  const [group, dec] = lang === 'de' ? ['.', ','] : [',', '.'];
  const esc = (c: string) => (c === '.' ? '\\.' : c);
  let t = s;
  if (new RegExp(`^[1-9]\\d{0,2}(${esc(group)}\\d{3})+(${esc(dec)}\\d*)?$`).test(t)) t = t.split(group).join('');
  t = t.replace(/,/g, '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

function tokens(s: string, lang: UiLang): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') i++;
    else if (/[\d.,]/.test(c)) {
      const m = /^[\d.,]+/.exec(s.slice(i))![0];
      const n = readNumber(m, lang);
      if (n === null) return null;
      // zwei Zahlen nebeneinander („0176 4117“) sind keine Rechnung
      const last = out[out.length - 1];
      if (last && 'n' in last) return null;
      out.push({ n });
      i += m.length;
    } else if ('+-*/^()%'.includes(c)) {
      out.push({ op: c });
      i++;
    } else return null;
  }
  return out;
}

/** Wert mit Merker, ob er ein reiner Prozentwert ist (für „200 + 19 %“). */
type Val = { v: number; pct: boolean };

function compute(ts: Tok[]): number | null {
  let i = 0;
  const op = () => (i < ts.length && 'op' in ts[i] ? (ts[i] as { op: string }).op : '');
  const fail = (): never => {
    throw new Error('calc');
  };
  const atom = (): Val => {
    const t = ts[i];
    let r: Val;
    if (!t) return fail();
    if ('n' in t) {
      i++;
      r = { v: t.n, pct: false };
    } else if (t.op === '(') {
      i++;
      r = { v: sum().v, pct: false };
      if (op() !== ')') fail();
      i++;
    } else return fail();
    while (op() === '%') {
      i++;
      r = { v: r.v / 100, pct: true };
    }
    return r;
  };
  const power = (): Val => {
    const a = atom();
    if (op() !== '^') return a;
    i++;
    return { v: a.v ** sign().v, pct: false };
  };
  const sign = (): Val => {
    if (op() === '-' || op() === '+') {
      const neg = op() === '-';
      i++;
      const a = sign();
      return neg ? { v: -a.v, pct: a.pct } : a;
    }
    return power();
  };
  const product = (): Val => {
    let a = sign();
    while (op() === '*' || op() === '/') {
      const o = op();
      i++;
      const b = sign();
      a = { v: o === '*' ? a.v * b.v : a.v / b.v, pct: false };
    }
    return a;
  };
  const sum = (): Val => {
    let a = product();
    while (op() === '+' || op() === '-') {
      const o = op();
      i++;
      const b = product();
      const add = b.pct && !a.pct ? a.v * b.v : b.v;
      a = { v: o === '+' ? a.v + add : a.v - add, pct: a.pct && b.pct };
    }
    return a;
  };
  try {
    const r = sum();
    return i === ts.length && Number.isFinite(r.v) ? r.v : null;
  } catch {
    return null;
  }
}

/** Datum, Uhrzeit, Rufnummer, Spanne „24/7“ oder Seitenzahl „10-12“: sieht aus wie eine Rechnung, ist aber keine. */
function noSum(s: string): boolean {
  return (
    /^\d{4}\s*[-/]\s*\d{1,2}\s*[-/]\s*\d{1,2}$/.test(s) ||
    /^\d{1,2}\s*[-/]\s*\d{1,2}\s*[-/]\s*(\d{2}|\d{4})$/.test(s) ||
    /^\d{1,2}\/\d{4}$/.test(s) ||
    s === '24/7' ||
    /^\d+-\d+$/.test(s) ||
    // Rufnummer: beginnt mit 0 bzw. +49 und hat sonst nur Ziffern, Leerzeichen, /, - und Klammern
    /^\(?0\d[\d\s/()-]*$/.test(s) ||
    /^\+\d[\d\s/()-]*$/.test(s)
  );
}

/** Eingabe der Suche als Rechnung; null = keine. */
export function calcOf(query: string, lang: UiLang): Calc | null {
  let s = query.trim();
  if (!s || s.length > 200) return null;
  const forced = s.startsWith('=');
  s = s.replace(/^=/, '').replace(/=\s*$/, '').trim();
  if (!forced && noSum(s)) return null;
  s = s
    .replace(/[\u00a0\u202f\s]+/g, ' ')
    .replace(/[−–]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/(?<=[\d)%]) ?x ?(?=[\d(.,-])/gi, '*')
    .replace(/ : /g, '/');
  const ts = tokens(s, lang);
  // ohne Rechenzeichen zwischen zwei Werten ist es nur eine Zahl
  if (!ts || ts.filter((t) => 'n' in t).length < 2) return null;
  const raw = compute(ts);
  if (raw === null) return null;
  // Rundungsreste (0,1 + 0,2) weg
  const v = Number(raw.toPrecision(12)) || 0;
  const loc = lang === 'de' ? 'de-DE' : 'en-GB';
  const big = Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-9);
  const out = (grouping: boolean) => (big ? String(v).replace('.', lang === 'de' ? ',' : '.') : v.toLocaleString(loc, { maximumFractionDigits: 12, useGrouping: grouping }));
  const sum = s
    .replace(/ ?([*/+^]) ?/g, ' $1 ')
    .replace(/([\d)%]) ?- ?/g, '$1 - ')
    .replace(/ ?%/g, ' %')
    .replace(/ \^ /g, '^')
    .replace(/\*/g, '×')
    .replace(/-/g, '−')
    .replace(/\//g, '÷')
    .replace(/ {2,}/g, ' ')
    .trim();
  return { sum, shown: out(true).replace(/^-/, '−'), copy: out(false), forced };
}
