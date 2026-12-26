/**
 * F-111, dritter Baustein (A528): Mit Datum rechnen im Suchfeld. Wer „heute + 14 Tage“ tippt, sieht den Tag als Treffer.
 * - Tag plus oder minus: „heute + 14 Tage“, „25.12.2026 - 3 Wochen“, „in 10 Arbeitstagen“, „vor 2 Monaten“.
 * - Abstand: „07.12.2026 bis 29.01.2027“, „bis 29.01.“, „seit 07.12.2026“ zeigt Tage und Arbeitstage.
 * - Arbeitstage zählen nach dem Arbeitskalender (Mo–Fr, ohne die eingestellten Feiertage). Der erste Tag zählt nicht mit,
 *   der letzte schon, damit „+ 10 Arbeitstage“ und der Abstand dieselbe Zahl ergeben.
 * - Kalenderwoche (A529): „KW 3“ oder „KW 3 2027“ zeigt Montag bis Sonntag, „KW 29.01.“ oder „welche KW ist heute“ die Woche
 *   zu einem Tag, „KW“ allein die laufende. Gezählt nach ISO 8601: Woche 1 ist die mit dem ersten Donnerstag im Jahr.
 * - Ein Datum allein bleibt eine Suche. Ohne Jahr gilt das nächstliegende, beim Ende das erste nach dem Anfang.
 * Reine Funktionen (mit Test); „heute“ kommt als Tag herein.
 */
import { type Calc } from './calc';
import { type UiLang } from './lang';
import { isWorkday } from './schedule';

type Unit = 'day' | 'week' | 'month' | 'year' | 'work';
const DAY = 86_400_000;
/** höchstens so viele Einheiten bzw. Tage Abstand, sonst ist es wohl keine Frage nach einem Datum */
const MAX = 40_000;

const at = (d: string) => Date.parse(`${d}T12:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const plusDays = (d: string, n: number) => iso(at(d) + n * DAY);
const make = (y: number, m: number, d: number): string | null => {
  const t = new Date(Date.UTC(y, m - 1, d, 12));
  return y >= 1900 && y <= 2199 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? iso(t.getTime()) : null;
};

/** 31.01. + 1 Monat = 28.02.: gibt es den Tag nicht, gilt der letzte des Monats. */
function plusMonths(d: string, n: number): string {
  const [y, m, day] = d.split('-').map(Number);
  const k = y * 12 + m - 1 + n;
  const yy = Math.floor(k / 12);
  const mm = k - yy * 12;
  const last = new Date(Date.UTC(yy, mm + 1, 0, 12)).getUTCDate();
  return iso(Date.UTC(yy, mm, Math.min(day, last), 12));
}

function plusWork(d: string, n: number): string {
  let t = d;
  for (let left = Math.abs(n); left > 0; ) {
    t = plusDays(t, Math.sign(n));
    if (isWorkday(t)) left--;
  }
  return t;
}

const shift = (d: string, n: number, u: Unit): string =>
  u === 'work' ? plusWork(d, n) : u === 'day' ? plusDays(d, n) : u === 'week' ? plusDays(d, n * 7) : plusMonths(d, u === 'year' ? n * 12 : n);

const UNIT_WORDS: Record<Unit, RegExp> = {
  day: /^(tag|tage|tagen|days?)$/i,
  week: /^(woche|wochen|weeks?)$/i,
  month: /^(monat|monate|monaten|months?)$/i,
  year: /^(jahr|jahre|jahren|years?)$/i,
  // „Werktag“ fehlt mit Absicht: Dazu zählt je nach Gesetz auch der Samstag
  work: /^(arbeitstag|arbeitstage|arbeitstagen|at|working days?|workdays?|business days?)$/i,
};
const unitOf = (s: string): Unit | undefined => (Object.keys(UNIT_WORDS) as Unit[]).find((u) => UNIT_WORDS[u].test(s));

const NAMES: Record<string, number> = { vorgestern: -2, gestern: -1, heute: 0, morgen: 1, übermorgen: 2, yesterday: -1, today: 0, tomorrow: 1 };

/** Tag und Monat ohne Jahr: der nächstliegende, ab einem Tag oder bis zu einem Tag. */
type Near = { near: string } | { from: string } | { to: string };
function readDay(s: string, today: string, how: Near): string | null {
  const w = NAMES[s.toLowerCase()];
  if (w !== undefined) return plusDays(today, w);
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) return make(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[./] ?(\d{1,2})[./] ?(\d{4}|\d{2})$/.exec(s);
  if (m) return make(+m[3] + (m[3].length === 2 ? 2000 : 0), +m[2], +m[1]);
  m = /^(\d{1,2})\. ?(\d{1,2})\.$/.exec(s);
  if (!m) return null;
  const ref = 'near' in how ? how.near : 'from' in how ? how.from : how.to;
  const y = Number(ref.slice(0, 4));
  // ±8 Jahre, damit auch der 29.02. einen Treffer hat
  const all = Array.from({ length: 17 }, (_, i) => make(y - 8 + i, +m![2], +m![1])).filter((d): d is string => !!d);
  if ('from' in how) return all.find((d) => d >= ref) ?? null;
  if ('to' in how) return all.filter((d) => d <= ref).pop() ?? null;
  return all.sort((a, b) => Math.abs(at(a) - at(ref)) - Math.abs(at(b) - at(ref)))[0] ?? null;
}

/** Montag der Woche `w` im ISO-Jahr `y`; null = die Woche gibt es in dem Jahr nicht. */
function mondayOf(y: number, w: number): string | null {
  const jan4 = `${y}-01-04`; // liegt immer in Woche 1
  const first = plusDays(jan4, -((new Date(at(jan4)).getUTCDay() + 6) % 7));
  const d = plusDays(first, (w - 1) * 7);
  return w >= 1 && weekOf(d).y === y ? d : null;
}
/** ISO-Woche und das Jahr, zu dem sie zählt (01.01.2027 gehört zu Woche 53 von 2026). */
function weekOf(d: string): { w: number; y: number } {
  const thu = plusDays(d, 3 - ((new Date(at(d)).getUTCDay() + 6) % 7));
  const y = Number(thu.slice(0, 4));
  return { w: Math.floor((at(thu) - at(`${y}-01-01`)) / DAY / 7) + 1, y };
}
const KW = '(?:kw|kalenderwoche|cw|calendar week|week)';

const WORDS = {
  de: { to: 'bis', week1: 'KW', day: ['Tag', 'Tage'], week: ['Woche', 'Wochen'], month: ['Monat', 'Monate'], year: ['Jahr', 'Jahre'], work: ['Arbeitstag', 'Arbeitstage'] },
  en: { to: 'to', week1: 'week', day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'], year: ['year', 'years'], work: ['working day', 'working days'] },
} as const;

/** „heute + 14 Tage“ oder „bis 29.01.“ als Treffer der Suche; null = keine Frage nach einem Datum. */
export function datesOf(query: string, lang: UiLang, today: string): Calc | null {
  if (query.length > 80) return null;
  const forced = query.trim().startsWith('=');
  const s = query.trim().replace(/^=/, '').replace(/=\s*$/, '').replace(/[−–]/g, '-').replace(/[\u00a0\u202f\s]+/g, ' ').trim();
  const loc = lang === 'de' ? 'de-DE' : 'en-GB';
  const show = (d: string, weekday?: 'long') => new Date(at(d)).toLocaleDateString(loc, { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric', ...(weekday ? { weekday } : {}) });
  const count = (n: number, u: Unit) => `${n.toLocaleString(loc)} ${WORDS[lang][u][n === 1 ? 0 : 1]}`;

  // Kalenderwoche
  const byNo = new RegExp(`^${KW} ?(\\d{1,2})(?:(?: ?/ ?| )(\\d{4}))?$`, 'i').exec(s);
  if (byNo) {
    const w = +byNo[1];
    const y = Number(today.slice(0, 4));
    const mon = byNo[2]
      ? mondayOf(+byNo[2], w)
      : ([y - 1, y, y + 1].map((x) => mondayOf(x, w)).filter((d): d is string => !!d).sort((p, q) => Math.abs(at(p) - at(today)) - Math.abs(at(q) - at(today)))[0] ?? null);
    if (!mon || mon < '1900-01-01' || mon > '2199-12-31') return null;
    const span = `${show(mon)} ${WORDS[lang].to} ${show(plusDays(mon, 6))}`;
    return { sum: `${WORDS[lang].week1} ${w} ${weekOf(mon).y}`, shown: span, copy: span, forced };
  }
  const byDay = new RegExp(`^(?:(?:welche |which |what )?${KW}(?: (?:ist|is|hat|am|vom|on|of))*(?: (?:der|dem|the))?(?: (\\S+(?: \\S+)*?))?|(\\S+(?: \\S+)*?) ${KW})$`, 'i').exec(s.replace(/ ?\?$/, ''));
  // „week“ oder „Woche“ allein ist ein gewöhnliches Suchwort, „KW“ nicht
  const bare = !!byDay && !byDay[1] && !byDay[2];
  if (byDay && (!bare || /^(kw|cw)$/i.test(s))) {
    const d = bare ? today : readDay(byDay[1] ?? byDay[2], today, { near: today });
    if (d) {
      const { w, y } = weekOf(d);
      const no = `${WORDS[lang].week1} ${w}`;
      return { sum: show(d, 'long'), shown: `${no}${String(y) === d.slice(0, 4) ? '' : ` ${lang === 'de' ? 'von' : 'of'} ${y}`}`, copy: no, forced };
    }
  }

  // Tag plus oder minus
  const plus = /^(.+?) ?([+-]) ?(\d{1,5}) ?([a-z][a-z ]*)$/i.exec(s);
  const ahead = /^(in|vor) (\d{1,5}) ([a-z][a-z ]*)$/i.exec(s);
  const ago = /^(\d{1,5}) ([a-z][a-z ]*?) ago$/i.exec(s);
  const step = plus
    ? { d: readDay(plus[1], today, { near: today }), neg: plus[2] === '-', n: +plus[3], u: unitOf(plus[4]) }
    : ahead
      ? { d: today, neg: ahead[1].toLowerCase() === 'vor', n: +ahead[2], u: unitOf(ahead[3]) }
      : ago
        ? { d: today, neg: true, n: +ago[1], u: unitOf(ago[2]) }
        : null;
  if (step) {
    const { d, neg, n, u } = step;
    if (!d || !u || n > MAX) return null;
    const r = shift(d, neg ? -n : n, u);
    if (!(r >= '1900-01-01' && r <= '2199-12-31')) return null;
    return { sum: `${show(d)} ${neg ? '−' : '+'} ${count(n, u)}`, shown: show(r, 'long'), copy: show(r), forced };
  }

  // Abstand zweier Tage
  let a: string | null = null;
  let b: string | null = null;
  const one = /^(?:(?:tage |days )?(bis|until|till)|(seit|since)) (?:zum |dem )?(.+)$/i.exec(s);
  const two = /^(?:vom |von |from )?(.+?)(?: (?:bis|to|until) (?:zum )?| ?- ?)(\S+(?: ?\d{1,2}[./] ?(?:\d{4}|\d{2})?)?)$/i.exec(s);
  if (one) {
    const d = readDay(one[3], today, one[1] ? { from: today } : { to: today });
    [a, b] = [today, d];
  } else {
    // „2026-12-25-2027-01-29“ hat den Strich auch im Datum: jede Trennstelle probieren
    const cuts = two ? [[two[1], two[2]]] : [];
    for (const m of s.matchAll(/ ?- ?/g)) cuts.push([s.slice(0, m.index), s.slice(m.index + m[0].length)]);
    for (const [x, y] of cuts) {
      a = readDay(x, today, { near: today });
      b = a && readDay(y, today, { from: a });
      if (a && b) break;
    }
  }
  if (!a || !b) return null;
  if (a > b) [a, b] = [b, a];
  const days = Math.round((at(b) - at(a)) / DAY);
  if (days > MAX) return null;
  let work = 0;
  for (let i = 1; i <= days; i++) if (isWorkday(plusDays(a, i))) work++;
  return { sum: `${show(a)} ${WORDS[lang].to} ${show(b)}`, shown: `${count(days, 'day')}, ${count(work, 'work')}`, copy: String(days), forced };
}
