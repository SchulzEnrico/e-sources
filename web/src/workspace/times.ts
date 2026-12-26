/**
 * F-111, vierter Baustein (A529): Mit Uhrzeiten und Dauern rechnen im Suchfeld.
 * - Uhrzeit plus oder minus: „8:30 + 45 min“, „17 Uhr - 1,5 h“, „jetzt + 90 min“, „in 45 Minuten“, „vor 2 Stunden“.
 * - Spanne: „8:15 bis 16:40“, auch mit Pause „8:15 bis 16:40 - 30 min“, „bis 17:00“, „seit 8:15“. Endet sie vor dem Anfang,
 *   geht sie über Mitternacht.
 * - Dauern zusammenzählen: „7:45 + 8:10“, „1 h 30 min + 45 min“. Ohne „Uhr“ und nur mit Zeiten sind das Dauern.
 * - Eine Uhrzeit oder Dauer allein bleibt eine Suche, ebenso „10-12“ (keine Seite ist klar eine Uhrzeit).
 * - Gerechnet wird nach der Uhr: Die Umstellung auf Sommer- oder Winterzeit zählt nicht mit.
 * Reine Funktionen (mit Test); „jetzt“ kommt als Minuten seit Mitternacht herein.
 */
import { type Calc } from './calc';
import { type UiLang } from './lang';

const FULL = 1440;
/** höchstens so viele Minuten je Dauer (rund ein Jahr), sonst ist es wohl keine Frage nach einer Zeit */
const MAX = 525_600;

/** Uhrzeit; `clear` = eindeutig eine („8:30“, „17 Uhr“, „5 pm“, „jetzt“), sonst nur eine Zahl; `said` = mit „Uhr“ o. Ä. */
function readClock(s: string, now: number): { min: number; clear: boolean; said: boolean } | null {
  if (/^(jetzt|now)$/i.test(s)) return { min: now, clear: true, said: true };
  let m = /^(\d{1,2})(?::(\d{2}))? ?(am|pm)$/i.exec(s);
  if (m) {
    const h = +m[1];
    if (h < 1 || h > 12 || +(m[2] ?? 0) > 59) return null;
    return { min: ((h % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60 + +(m[2] ?? 0), clear: true, said: true };
  }
  m = /^(\d{1,2})(?:[:.](\d{2}))? ?uhr$/i.exec(s) ?? /^(\d{1,2}):(\d{2})$/.exec(s) ?? /^(\d{1,2})$/.exec(s);
  if (!m) return null;
  const min = +m[1] * 60 + +(m[2] ?? 0);
  if (min > FULL || +(m[2] ?? 0) > 59) return null;
  const said = /uhr$/i.test(s);
  return { min, clear: said || s.includes(':'), said };
}

const H = '(?:h|std\\.?|stunden?|hours?|hrs?)';
const M = '(?:min\\.?|minuten?|minutes?|mins?)';
const LONG = new RegExp(`^(\\d{1,4}(?:[.,]\\d{1,2})?) ?${H}(?: ?(?:und |and )?(\\d{1,2})(?: ?${M})?)?$`, 'i');
const SHORT = new RegExp(`^(\\d{1,6}) ?${M}$`, 'i');

/** Dauer in Minuten; `unit` = mit Einheit geschrieben, sonst „1:30“. */
function readSpan(s: string): { min: number; unit: boolean } | null {
  let m = LONG.exec(s);
  if (m) {
    // „1,5 h 30 min“ meint niemand
    if (m[2] !== undefined && (/[.,]/.test(m[1]) || +m[2] > 59)) return null;
    return { min: Math.round(Number(m[1].replace(',', '.')) * 60) + +(m[2] ?? 0), unit: true };
  }
  m = SHORT.exec(s);
  if (m) return { min: +m[1], unit: true };
  m = /^(\d{1,3}):([0-5]\d)$/.exec(s);
  return m ? { min: +m[1] * 60 + +m[2], unit: false } : null;
}

const two = (n: number) => String(n).padStart(2, '0');
const hm = (min: number) => `${Math.floor(min / 60)}:${two(min % 60)}`;

const WORDS = {
  de: { to: 'bis', clock: ' Uhr', hours: 'Stunden', next: 'am nächsten Tag', prev: 'am Tag davor', days: (n: number) => (n > 0 ? `${n} Tage später` : `${-n} Tage davor`) },
  en: { to: 'to', clock: '', hours: 'hours', next: 'the next day', prev: 'the day before', days: (n: number) => (n > 0 ? `${n} days later` : `${-n} days earlier`) },
} as const;

/** „8:30 + 45 min“ oder „8:15 bis 16:40“ als Treffer der Suche; null = keine Frage nach einer Zeit. */
export function timesOf(query: string, lang: UiLang, now: number): Calc | null {
  if (query.length > 80) return null;
  const forced = query.trim().startsWith('=');
  const s = query.trim().replace(/^=/, '').replace(/=\s*$/, '').replace(/[−–]/g, '-').replace(/[\u00a0\u202f\s]+/g, ' ').trim();
  const T = WORDS[lang];
  const loc = lang === 'de' ? 'de-DE' : 'en-GB';
  const clock = (min: number) => `${hm(min)}${T.clock}`;
  const long = (min: number) => [min >= 60 && `${Math.floor(min / 60).toLocaleString(loc)} h`, (min % 60 || min < 60) && `${min % 60} min`].filter(Boolean).join(' ');

  const asClock = (from: number, delta: number, sum: string): Calc => {
    const t = from + delta;
    const day = Math.floor(t / FULL);
    const at = t - day * FULL;
    const when = day === 0 ? '' : `, ${day === 1 ? T.next : day === -1 ? T.prev : T.days(day)}`;
    return { sum, shown: `${clock(at)}${when}`, copy: hm(at), forced };
  };
  const asSpan = (min: number, sum: string): Calc | null => {
    if (min < 0) return null;
    const dec = (min / 60).toLocaleString(loc, { maximumFractionDigits: 2 });
    return { sum, shown: min % 60 && min > 60 ? `${long(min)}, ${dec} ${T.hours}` : long(min), copy: hm(min), forced };
  };

  const ahead = /^(in|vor) (.+)$/i.exec(s);
  const ago = /^(.+) ago$/i.exec(s);
  if (ahead || ago) {
    const d = readSpan((ahead?.[2] ?? ago![1]).replace(/^einer? /i, '1 '));
    if (!d?.unit || d.min > MAX) return null;
    const neg = !ahead || ahead[1].toLowerCase() === 'vor';
    return asClock(now, neg ? -d.min : d.min, `${clock(now)} ${neg ? '−' : '+'} ${long(d.min)}`);
  }

  const parts = s.split(/ ?([+-]) ?/);
  let head = parts[0];
  let rest = parts.slice(1);

  // Spanne: „8:15 bis 16:40“, „8:15-16:40“, „bis 17:00“, „seit 8:15“
  let a: ReturnType<typeof readClock> = null;
  let b: ReturnType<typeof readClock> = null;
  const one = /^(?:(bis|until|till)|(?:seit|since)) (.+)$/i.exec(head);
  const range = /^(?:von |from )?(.+?) (?:bis|to|until) (.+)$/i.exec(head);
  if (one) {
    const other = readClock(one[2], now);
    if (!other?.clear) return null;
    const me = { min: now, clear: true, said: true };
    [a, b] = one[1] ? [me, other] : [other, me];
  } else if (range) {
    [a, b] = [readClock(range[1], now), readClock(range[2], now)];
    if (!a || !b) return null;
  } else if (rest[0] === '-') {
    [a, b] = [readClock(head.replace(/^(von|from) /i, ''), now), readClock(rest[1], now)];
    if (a && b && (a.clear || b.clear)) rest = rest.slice(2);
    else a = b = null;
  }
  if (a && b && !a.clear && !b.clear) return null;

  // alles danach sind Dauern
  const spans: { min: number; unit: boolean; neg: boolean }[] = [];
  for (let i = 0; i < rest.length; i += 2) {
    const d = readSpan(rest[i + 1]);
    if (!d || d.min > MAX) return null;
    spans.push({ ...d, neg: rest[i] === '-' });
  }
  const delta = spans.reduce((n, d) => n + (d.neg ? -d.min : d.min), 0);
  const tail = spans.map((d) => ` ${d.neg ? '−' : '+'} ${d.unit ? long(d.min) : hm(d.min)}`).join('');

  if (a && b) {
    const len = b.min >= a.min ? b.min - a.min : b.min - a.min + FULL;
    return asSpan(len + delta, `${clock(a.min)} ${T.to} ${clock(b.min)}${tail}`);
  }
  if (!spans.length) return null;
  head = head.trim();
  const start = readClock(head, now);
  if (start?.clear && (start.said || spans.every((d) => d.unit))) return asClock(start.min, delta, `${clock(start.min)}${tail}`);
  const first = readSpan(head);
  if (!first || first.min > MAX) return null;
  return asSpan(first.min + delta, `${first.unit ? long(first.min) : hm(first.min)}${tail}`);
}
