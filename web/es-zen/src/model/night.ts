/**
 * A503 (F-282, Enrico 24.12. 17:10 „Abends durch Klick. (zu Bett gegangen) Und morgens sollte beim ersten Aufrufen der App festgehalten
 * werden wann das war und dann direkt abgefragt werden, wie der Schlaf war. Da fehlen aber noch Angaben, die drei reichen nicht.“)
 *
 * Eine Nacht je Profil (`Profile.night`): abends angelegt, morgens beim ersten Benutzen mit der Aufstehzeit versehen, mit der Antwort
 * abgeschlossen (`done`). Sie wird nie gelöscht, nur abgeschlossen: So gewinnt im Abgleich immer „erledigt“, und kein Gerät fragt noch einmal.
 * Der Eintrag bekommt die Kennung der Nacht. Antworten zwei Geräte, ist es derselbe Eintrag. Reine Funktionen, kein Browser.
 */
import { type Entry, type Profile, type Sleep, addDays, clock, dayKey, sleepMinutes } from './data';

export interface Night { id: string; /** zu Bett (ms) */ to: number; /** nachts wach (ms), aufsteigend */ woke: number[]; /** aufgestanden (ms) */ up?: number; /** beantwortet, verworfen oder abgelöst */ done?: true }

const MIN = 60_000; const H = 60 * MIN;
/** So lange nach dem Tipp gilt Öffnen noch nicht als Aufstehen: Wer im Bett noch etwas einträgt, wird nicht gefragt */
export const REST = 3 * H;
/** Nach „Noch Nacht“ fragt ES-zen frühestens so viel später wieder */
export const AGAIN = 30 * MIN;
/** Länger als das ist kein Aufstehen, sondern spätes Öffnen: Die Zeit wird dann nicht geraten */
export const LONG = 14 * H;

export const SLEEP_GROUPS: { name: string; words: string[] }[] = [
  { name: 'Gut', words: ['Durchgeschlafen', 'Schnell eingeschlafen', 'Erholt aufgewacht'] },
  { name: 'Einschlafen und Aufwachen', words: ['Schlecht eingeschlafen', 'Oft wach', 'Lange wach gelegen', 'Zu früh aufgewacht', 'Kaum geschlafen', 'Müde aufgewacht'] },
  { name: 'Was gestört hat', words: ['Zur Toilette aufgestanden', 'Nachtschweiß', 'Gefroren', 'Zu warm', 'Schlecht geträumt', 'Gegrübelt', 'Unruhig', 'Unruhige Beine', 'Herzklopfen', 'Schmerzen', 'Husten', 'Verstopfte Nase', 'Atemnot', 'Hunger oder Durst', 'Geräusche', 'Zu hell'] },
];
export const SLEEP_WORDS = SLEEP_GROUPS.flatMap((g) => g.words);
export const WC = 'Zur Toilette aufgestanden';
export const AIR = 'Atemnot';
/** Was sich ausschließt: Das zuletzt Angetippte gilt */
const NOT: [string, string[]][] = [['Durchgeschlafen', ['Oft wach', 'Lange wach gelegen', 'Kaum geschlafen']], ['Schnell eingeschlafen', ['Schlecht eingeschlafen']], ['Erholt aufgewacht', ['Müde aufgewacht']], ['Gefroren', ['Zu warm']]];

export function toggleWord(list: string[], w: string): string[] {
  if (list.includes(w)) return list.filter((x) => x !== w);
  const off = new Set(NOT.flatMap(([a, b]) => (a === w ? b : b.includes(w) ? [a] : [])));
  return [...list.filter((x) => !off.has(x)), w];
}
/** Eigene Antwort: Leerzeichen glätten, kein Komma (trennt die Antworten im Text), höchstens 40 Zeichen */
export const cleanWord = (t: string): string => t.replace(/[,\s]+/g, ' ').trim().slice(0, 40);
/** Schreibweise einer vorhandenen Antwort übernehmen, sonst die eigene */
export const sameWord = (t: string, known: string[]): string => { const c = cleanWord(t); return known.find((k) => k.toLocaleLowerCase('de') === c.toLocaleLowerCase('de')) ?? c; };
/** Antworten eines Eintrags; Einträge von vor A503 haben genau eine in `how` */
export const wordsOf = (e: Pick<Entry, 'how' | 'sleep'>): string[] => e.sleep?.was ?? (e.how ? [e.how] : []);
/** Text für Tagesansicht, Bericht, Tabelle und Suche */
export const wordsText = (was: string[], wc = 1): string => was.map((w) => (w === WC && wc > 1 ? `${w} (${wc}×)` : w)).join(', ');
/** Eigene Antworten, die schon einmal vorkamen: neueste zuerst */
export function ownWords(p: Pick<Profile, 'entries'>, most = 12): string[] {
  const std = new Set(SLEEP_WORDS); const out = new Set<string>();
  for (let i = p.entries.length - 1; i >= 0 && out.size < most; i--) for (const w of p.entries[i]!.sleep?.was ?? []) if (!std.has(w)) out.add(w);
  return [...out].slice(0, most);
}

export const isOpen = (n: Night | undefined): n is Night & { done?: undefined } => !!n && !n.done;
/** Abends und nachts steht der Knopf „Zu Bett gegangen“ oben auf der Seite */
export const bedtime = (now: number): boolean => { const h = new Date(now).getHours(); return h >= 19 || h < 5; };
/** Wer gerade erst aufgestanden ist, bekommt nachts nicht gleich wieder „Zu Bett gegangen“ angeboten */
export const offersBed = (n: Night | undefined, now: number): boolean => bedtime(now) && (isOpen(n) ? !!n.up && now - n.up > 8 * H : !n?.up || now - n.up > 8 * H);

/** Der Tag, an dem man aufgewacht ist: der erste Zeitpunkt `up` nach dem Zubettgehen */
export function dayOfNight(to: number, up: string): string { const d = new Date(to); return up > clock(d) ? dayKey(d) : addDays(dayKey(d), 1); }
/** Aufstehzeit für das Rad. `guess` = nicht geraten, sondern wie zuletzt, weil ES-zen erst viel später geöffnet wurde */
export function upOf(n: Night, last?: string): { up: string; guess: boolean } {
  const guess = !n.up || n.up - n.to > LONG;
  return { up: guess ? (last ?? '07:00') : clock(new Date(n.up!)), guess };
}
export const wokeText = (n: Pick<Night, 'woke'>): string => n.woke.map((t) => clock(new Date(t))).join(', ');

/** Der Eintrag zur Nacht */
export function nightEntry(n: Night, s: Sleep, at: number, more: Partial<Entry> = {}): Entry {
  return { id: `n-${n.id}`, day: dayOfNight(n.to, s.up), cat: 'befinden', name: 'Schlaf', unit: 'schlaf', amount: sleepMinutes(s), time: s.up, sleep: { ...s, ...(n.woke.length ? { woke: n.woke.map((t) => clock(new Date(t))) } : {}) }, created: at, ...more };
}
const withNight = (p: Profile, n: Night): Profile => ({ ...p, night: n });
/** Zu Bett. Steht die letzte Nacht noch unbeantwortet da, bleiben ihre Zeiten als Eintrag erhalten */
export function goToBed(p: Profile, id: string, now: number): Profile {
  const old = p.night; let q = p;
  if (isOpen(old) && old.up && old.up - old.to <= LONG && !p.entries.some((e) => e.id === `n-${old.id}`)) q = { ...p, entries: [...p.entries, nightEntry(old, { to: clock(new Date(old.to)), up: clock(new Date(old.up)) }, now)] };
  return withNight(q, { id, to: now, woke: [] });
}
export const closeNight = (p: Profile, id: string): Profile => (p.night?.id === id && !p.night.done ? withNight(p, { ...p.night, done: true }) : p);
/** Erstes Benutzen nach der Nacht? */
export const wakes = (n: Night | undefined, now: number): boolean => isOpen(n) && !n.up && now - n.to >= REST && now - (n.woke.at(-1) ?? 0) >= AGAIN;
export const getUp = (p: Profile, now: number): Profile => (isOpen(p.night) && !p.night.up ? withNight(p, { ...p.night, up: now }) : p);
/** „Noch Nacht“: Das Öffnen zählt als aufgewacht. Liegt es schon länger zurück, war das Aufstehen jetzt */
export function stillNight(p: Profile, now: number): Profile {
  const n = p.night; if (!isOpen(n) || !n.up) return p;
  const { up, ...rest } = n;
  return withNight(p, { ...rest, woke: [...n.woke, up], ...(now - up >= AGAIN ? { up: now } : {}) });
}

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;
export function cleanNight(x: unknown): Night | undefined {
  const n = x as Partial<Night> | null;
  if (!n || typeof n !== 'object' || typeof n.id !== 'string' || !n.id || !num(n.to)) return undefined;
  return { id: n.id, to: n.to, woke: Array.isArray(n.woke) ? [...new Set(n.woke.filter(num))].sort((a, b) => a - b) : [], ...(num(n.up) ? { up: n.up } : {}), ...(n.done === true ? { done: true as const } : {}) };
}
/** Abgleich: Die spätere Nacht gilt. Bei derselben zählt die früheste Aufstehzeit nach dem letzten Aufwachen, „erledigt“ gewinnt immer */
export function mergeNight(a: Night, b: Night): Night {
  if (a.id !== b.id) return a.to === b.to ? (a.id > b.id ? a : b) : a.to > b.to ? a : b;
  const woke = [...new Set([...a.woke, ...b.woke])].sort((x, y) => x - y);
  const ups = [a.up, b.up].filter((u): u is number => !!u && u > (woke.at(-1) ?? 0));
  return { id: a.id, to: a.to, woke, ...(ups.length ? { up: Math.min(...ups) } : {}), ...(a.done || b.done ? { done: true as const } : {}) };
}
