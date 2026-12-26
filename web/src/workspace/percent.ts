/**
 * F-111, fünfter Baustein (A530): Prozentfragen im Suchfeld, so wie man sie ausspricht.
 * - Anteil: „19 % von 240“ → 45,6.
 * - Umgekehrt: „45 von 180 in %“ → 25 %.
 * - Veränderung: „von 200 auf 250“ → +25 %.
 * - Steuer und Aufschlag: „238 inkl. 19 %“ → 200 ohne die 19 %, „200 zzgl. 19 %“ → 238.
 * - „€“ darf dabeistehen, dann steht das Ergebnis auf Cent gerundet da. Einen Steuersatz nimmt die Suche nie von selbst an.
 * - „3 von 5“ ohne % bleibt eine Suche.
 * Reine Funktionen (mit Test).
 */
import { type Calc, readNumber } from './calc';
import { type UiLang } from './lang';

const N = '([\\d.,]+)(?: ?(€|eur|euro))?';
const P = '([\\d.,]+) ?(?:%|prozent|percent)';
const IN = ' (?:in|als|as) ?(?:a )?(?:%|prozent|percent(?:age)?)';
const re = (s: string) => new RegExp(`^${s}$`, 'i');

const SHARE = re(`${P} (?:von|of) ${N}`);
const RATIO = re(`${N} ?(?:von|of|\\/) ?${N}${IN}`);
const RATIO_ASK = re(`(?:wie ?viel|what) (?:%|prozent|percent) (?:sind|ist|is) ${N} (?:von|of) ${N}`);
const CHANGE_DE = re(`von ${N} auf ${N}(?:${IN})?`);
const CHANGE = re(`(?:from )?${N} (?:auf|to) ${N}${IN}`);
const NET = re(`${N} (?:inkl\\.?|inklusive|incl\\.?|including|brutto(?: mit| bei)?|gross at) ${P}(?: (?:mwst\\.?|ust\\.?|vat))?`);
const GROSS = re(`${N} (?:zzgl\\.?|zuzüglich|plus|netto(?: mit| bei)?|net at|excl\\.?|excluding) ${P}(?: (?:mwst\\.?|ust\\.?|vat))?`);

const WORDS = {
  de: { of: 'von', from: 'von', to: 'auf', incl: 'inkl.', plus: 'zzgl.', net: 'ohne die', gross: 'mit den', diff: 'Unterschied' },
  en: { of: 'of', from: 'from', to: 'to', incl: 'incl.', plus: 'plus', net: 'without the', gross: 'with the', diff: 'difference' },
} as const;

/** „19 % von 240“ als Treffer der Suche; null = keine Prozentfrage. */
export function percentOf(query: string, lang: UiLang): Calc | null {
  if (query.length > 80) return null;
  const forced = query.trim().startsWith('=');
  const s = query.trim().replace(/^=/, '').replace(/[=?]\s*$/, '').replace(/[\u00a0\u202f\s]+/g, ' ').trim().replace(/^(?:was sind|was ist|what is) /i, '');
  const T = WORDS[lang];
  const loc = lang === 'de' ? 'de-DE' : 'en-GB';
  const num = (v: number, digits: number, group = true) => (Number(v.toPrecision(12)) || 0).toLocaleString(loc, { maximumFractionDigits: digits, useGrouping: group });
  /** Betrag: mit „€“ immer zwei Stellen, sonst so genau wie gerechnet */
  const amount = (v: number, cur: boolean, group = true) =>
    cur ? v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: group }) : num(v, 12, group);
  const money = (v: number, cur: boolean) => `${amount(v, cur)}${cur ? ' €' : ''}`;
  /** so gelesen, wie es eingegeben wurde */
  const said = (v: number, cur: boolean) => `${num(v, 12)}${cur ? ' €' : ''}`;
  const pct = (v: number) => `${num(v, 2)} %`;

  let m = SHARE.exec(s);
  if (m) {
    const [p, base] = [readNumber(m[1], lang), readNumber(m[2], lang)];
    if (p === null || base === null) return null;
    const v = (base * p) / 100;
    return { sum: `${num(p, 12)} % ${T.of} ${said(base, !!m[3])}`, shown: money(v, !!m[3]), copy: amount(v, !!m[3], false), forced };
  }

  m = CHANGE_DE.exec(s) ?? CHANGE.exec(s);
  if (m) {
    const [a, b] = [readNumber(m[1], lang), readNumber(m[3], lang)];
    // von 0 aus gibt es keine Veränderung in Prozent
    if (a === null || b === null || !a) return null;
    const cur = !!(m[2] || m[4]);
    const v = ((b - a) / a) * 100;
    const sign = (x: number, text: string) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${text}`;
    return {
      sum: `${T.from} ${said(a, cur)} ${T.to} ${said(b, cur)}`,
      shown: `${sign(v, pct(Math.abs(v)))}, ${T.diff} ${sign(b - a, money(Math.abs(b - a), cur))}`,
      copy: num(v, 2, false),
      forced,
    };
  }

  m = RATIO.exec(s) ?? RATIO_ASK.exec(s);
  if (m) {
    const [a, b] = [readNumber(m[1], lang), readNumber(m[3], lang)];
    if (a === null || b === null || !b) return null;
    const cur = !!(m[2] || m[4]);
    const v = (a / b) * 100;
    return { sum: `${said(a, cur)} ${T.of} ${said(b, cur)}`, shown: pct(v), copy: num(v, 2, false), forced };
  }

  const net = NET.exec(s);
  m = net ?? GROSS.exec(s);
  if (!m) return null;
  const [base, p] = [readNumber(m[1], lang), readNumber(m[3], lang)];
  if (base === null || p === null) return null;
  const cur = !!m[2];
  // beim Zurückrechnen geht es selten auf, zwei Stellen reichen dort
  const round = (v: number) => (cur || net ? Math.round((v + Number.EPSILON) * 100) / 100 : v);
  const v = round(net ? base / (1 + p / 100) : base * (1 + p / 100));
  return {
    sum: `${said(base, cur)} ${net ? T.incl : T.plus} ${num(p, 12)} %`,
    shown: `${money(v, cur)} ${net ? T.net : T.gross} ${num(p, 12)} % (${money(round(Math.abs(base - v)), cur)})`,
    copy: amount(v, cur, false),
    forced,
  };
}
