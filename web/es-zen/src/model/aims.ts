/**
 * Tagesziele (Feedback Enrico 17.12. 07:16: „kein, du musst noch bis“). Nur selbst gewählte Mindestziele, ab Werk keins:
 * kein Höchstwert, keine Kalorien, kein Gewicht. Wenig zu essen kann deshalb nie „geschafft“ sein. Vergangene Tage werden nicht
 * bemängelt. Ziele zu Energie und Gewicht kommen mit den Schutzregeln in Stufe 2; deren Ausnahmesituation muss auch diese ausblenden.
 */
import { pagesOn } from './books';
import { arztOf } from './sollData';
import * as D from './data';
import { usesOf } from './habitRate';
import { agreed } from './habits';
import { freeGate } from './screen';
import { isCalm, isDrink, mlOf } from './stats';
import { de, range } from './units';
import { byEnergy, inHalt } from './energy';
import { pausedOn, trainMin } from './move';

export type AimId = 'essen' | 'trinken' | 'bewegung' | 'ruhe' | 'books' | 'frei';
export type Aims = Partial<Record<Exclude<AimId, 'frei'>, number>>;
export interface Aim { id: AimId; name: string; ask: string; hint: string; start: number; values: number[]; show: (n: number) => string; left: (n: number) => string }
const min = (n: number) => `${de(n)} Min.`;
export const AIMS: (Aim & { id: Exclude<AimId, 'frei'> })[] = [
  { id: 'essen', name: 'Mahlzeiten', ask: 'Wie oft möchtest du essen?', hint: 'Was innerhalb einer Stunde steht, zählt als eine Mahlzeit. Auch eine kleine zählt.', start: 3, values: range(1, 8, 1), show: (n) => de(n), left: (n) => (n === 1 ? 'noch 1 Mahlzeit' : `noch ${de(n)} Mahlzeiten`) },
  { id: 'trinken', name: 'Trinken', ask: 'Wie viel möchtest du trinken?', hint: 'Rund 1,5 Liter am Tag empfiehlt die Deutsche Gesellschaft für Ernährung.', start: 1500, values: range(500, 3000, 100), show: (n) => `${de(n)} ml`, left: (n) => `noch ${de(n)} ml` },
  { id: 'bewegung', name: 'Bewegung', ask: 'Wie lange möchtest du dich bewegen?', hint: 'Zählt alles, was in Minuten eingetragen ist, und Trainings mit Dauer. Auch ein kurzer Weg zählt.', start: 20, values: range(5, 120, 5), show: min, left: (n) => `noch ${min(n)}` },
  { id: 'ruhe', name: 'Ruhe', ask: 'Wie lange möchtest du zur Ruhe kommen?', hint: 'Meditation, Atemübung und alles unter „Zur Ruhe kommen“.', start: 10, values: range(5, 60, 5), show: min, left: (n) => `noch ${min(n)}` },
  { id: 'books', name: 'Workbooks', ask: 'Wie viel möchtest du festhalten?', hint: 'Jeder Eintrag in einem Workbook zählt, auch ein kurzer.', start: 1, values: range(1, 5, 1), show: (n) => de(n), left: (n) => (n === 1 ? 'noch 1 Eintrag' : `noch ${de(n)} Einträge`) },
];
/**
 * A364 (Doc A362): alkoholfreie Tage, ein Wochenziel. Steht in `habitSet.free`, nicht in `aims`: So verschwindet es mit der Einwilligung und kommt
 * nie in den verbundenen Ordner. Gezählt werden die letzten 7 abgeschlossenen Tage, an denen etwas eingetragen ist, aber kein Alkohol.
 */
export const FREE: Aim = { id: 'frei', name: 'Tage ohne Alkohol', ask: 'Wie viele Tage ohne Alkohol möchtest du?', hint: 'Zählt die letzten 7 Tage bis gestern. Jeder Tag ohne Alkohol zählt, auch ohne Eintrag – ab dem ersten Tag mit ES-zen. Alkoholfreies bis 0,5 % vol zählt nicht als Alkohol – wer ganz verzichten muss, achtet auf 0,0 %. Empfohlen sind mindestens zwei bis drei.', start: 2, values: range(1, 7, 1), show: (n) => de(n), left: (n) => (n === 1 ? 'noch 1 Tag' : `noch ${de(n)} Tage`) };
/** Das gewählte Ziel, solange es gilt: nur mit Einwilligung, nicht, wenn zuerst die Praxis gefragt ist */
/**
 * A373 (F10): Ärztlich Festgelegtes geht vor. Ein ärztlicher Mindestwert ersetzt das eigene Ziel; ein Höchstwert ist kein Tagesziel (A358: nur
 * „mindestens“) – dann zeigt nur der Ring auf der Karte ihn als Grenze.
 */
/** A393: In der Ausnahmesituation keine Tagesziele; beim Rad „Energie“ ersetzt das Energieziel die Anzahl der Mahlzeiten (E5) */
/**
 * A394 (Enrico 19.12. 12:26, Bildschirmfoto „Tage ohne Alkohol“: „warum der mir immer noch erzählt ich hätte gestern Alkohol getrunken? Ich hatte
 * vorgestern ein 0,33 Bier“): In der Leiste sahen ein Tag mit Alkohol, ein Tag ohne jeden Eintrag und heute (zählt erst ab morgen) gleich aus.
 * Jetzt hat jeder Tag seinen eigenen Zustand – sichtbar, ohne Farbe als Vorwurf.
 */
export type FreeDay = 'frei' | 'alk' | 'leer' | 'heute';
export function freeDayOf(s: Pick<D.State, 'foods'>, p: D.Profile, day: string, today: string): FreeDay {
  if (day >= today) return 'heute';
  if (usesOf(s, p).some((x) => x.group === 'alk' && x.day === day)) return 'alk';
  const first = D.usedDays(p).at(-1); return first && day >= first ? 'frei' : 'leer'; // Enrico 12:39: nichts eingetragen = kein Alkohol
}
export const FREE_WORD: Record<FreeDay, string> = { frei: 'ohne Alkohol', alk: 'Alkohol eingetragen', leer: 'vor dem ersten Tag mit ES-zen – zählt nicht', heute: 'heute – zählt erst ab morgen' };
export const wantOf = (s: Pick<D.State, 'foods'>, p: D.Profile, id: AimId, today = D.dayKey(new Date())): number => inHalt(p, today) || (id === 'essen' && byEnergy(p)) ? 0 : (id !== 'frei' ? ((a) => (a ? (a.max || !p.aims?.[id] ? 0 : a.v) : (p.aims?.[id] ?? 0)))(arztOf(p, id)) : p.habitSet?.free && agreed(p) && freeGate(p, usesOf(s, p), today) === 'ok' ? p.habitSet.free : 0);
/** Je Tag: 1 = etwas eingetragen und kein Alkohol */
/** A394 (Enrico 19.12. 12:39 „Nichts eingetragen heißt doch wohl auch, dass es keinen Alkohol gab“): jeder Tag ohne Alkohol zählt – ab dem ersten Tag, an dem ES-zen benutzt wurde */
const freeOn = (s: Pick<D.State, 'foods'>, p: D.Profile, days: string[]): number[] => { const wet = new Set(usesOf(s, p).filter((x) => x.group === 'alk').map((x) => x.day)); const first = D.usedDays(p).at(-1); return days.map((d) => (first && d >= first && !wet.has(d) ? 1 : 0)); };
export const aimOf = (id: AimId): Aim => (id === 'frei' ? FREE : AIMS.find((a) => a.id === id)!);
export const cleanAims = (x: unknown): Aims | undefined => {
  const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
  const l = AIMS.flatMap((a) => { const n = o[a.id]; return typeof n === 'number' && Number.isFinite(n) && n > 0 ? [[a.id, Math.min(a.values.at(-1)!, Math.max(a.values[0]!, n))] as const] : []; });
  return l.length ? Object.fromEntries(l) : undefined;
};

/** Einträge, die höchstens eine Stunde nach dem ersten kommen, sind eine Mahlzeit; ohne Uhrzeit zählt jede Tageszeit einmal */
function meals(l: D.Entry[]): number {
  const m = (t: string) => { const [h, x] = t.split(':').map(Number) as [number, number]; return h * 60 + x; };
  let n = 0, from = -1e9;
  for (const t of l.filter((e) => e.time).map((e) => m(e.time)).sort((a, b) => a - b)) if (t - from > 60) { n++; from = t; }
  return n + new Set(l.filter((e) => !e.time).map((e) => e.label ?? e.id)).size;
}
export function have(s: Pick<D.State, 'foods'>, p: D.Profile, day: string, id: AimId, today = D.dayKey(new Date())): number {
  if (id === 'frei') { const to = day < today ? day : D.addDays(today, -1); return freeOn(s, p, Array.from({ length: 7 }, (_, i) => D.addDays(to, -i))).reduce((a, b) => a + b, 0); }
  if (id === 'books') return pagesOn(p, day).length;
  const l = D.onDay(p, day);
  if (id === 'essen') return meals(l.filter((e) => e.cat === 'essen'));
  if (id === 'trinken') return l.filter((e) => isDrink(s, e)).reduce((a, e) => a + (mlOf(s, e) ?? 0), 0);
  // A396 (B3): Trainings mit Dauer zählen als Bewegung
  return l.filter((e) => e.cat === 'bewegung' && e.unit === 'min' && isCalm(e) === (id === 'ruhe')).reduce((a, e) => a + (e.amount ?? 0), 0) + (id === 'bewegung' ? trainMin(p, day) : 0);
}
export interface Step { aim: Aim; want: number; has: number; done: boolean; /** 0 bis 1 */ part: number; left: string }
/** A398: Tagesziel am Pausentag (wie der Ring: „Pause, zählt nicht“, kein Wort) */
export const PAUSE_LEFT = 'Pause, zählt nicht';
export const steps = (s: Pick<D.State, 'foods'>, p: D.Profile, day: string, today?: string): Step[] => [...AIMS, FREE].flatMap((aim) => {
  const want = wantOf(s, p, aim.id, today); if (!want) return [];
  const has = have(s, p, day, aim.id, today); const done = has >= want;
  // A398 (Selbstprüfung A397, B9): am Pausentag ohne „noch …“ – der Tag zählt nicht
  return [{ aim, want, has, done, part: Math.min(1, has / want), left: done ? 'geschafft' : aim.id !== 'frei' && pausedOn(p, day) ? PAUSE_LEFT : aim.left(want - has) }];
});
/** Ein Satz, der zum Weitermachen einlädt – für heute mit dem, was am nächsten liegt; für früher ohne Vorwurf */
export function cheer(l: Step[], today: boolean): string {
  if (!l.length) return '';
  const done = l.filter((x) => x.done).length;
  if (done === l.length) return l.length === 1 ? 'Geschafft! Dein Ziel ist erreicht.' : `Geschafft! Alle ${l.length} Ziele sind erreicht.`;
  if (!today) return done ? `${done} von ${l.length} geschafft.` : 'Fehlt hier etwas? Nachtragen geht jederzeit.';
  const next = l.filter((x) => !x.done).sort((a, b) => b.part - a.part)[0]!;
  if (l.every((x) => !x.has)) return `Dein Tag kann losgehen. Jeder kleine Schritt zählt.`;
  return `${done ? `${done} von ${l.length} geschafft. ` : 'Du bist dran. '}Am nächsten: ${next.left}${next.aim.id === 'trinken' ? ' trinken' : next.aim.id === 'bewegung' ? ' bewegen' : next.aim.id === 'ruhe' ? ' Ruhe' : next.aim.id === 'books' ? ' im Workbook' : next.aim.id === 'frei' ? ' ohne Alkohol' : ''}.`;
}
/** An wie vielen Tagen erreicht, dazu derselbe Zeitraum davor – verglichen wird nur, wenn es mehr geworden ist */
export function reached(s: Pick<D.State, 'foods'>, p: D.Profile, days: string[], id: AimId): { parts: number[]; days: number; more: number } {
  const want = wantOf(s, p, id); if (!want) return { parts: [], days: 0, more: 0 };
  const today = D.dayKey(new Date()); 
  const of = (l: string[]) => (id !== 'frei' ? l.map((d) => Math.min(1, have(s, p, d, id) / want)) : freeOn(s, p, l).map((x, i) => (l[i]! < today ? x : 0))); // A446: „frei“ in einem Zug, vorher je Tag alles neu
  const parts = of(days); const n = parts.filter((x) => x >= 1).length;
  const before = of(days.map((d) => D.addDays(d, -days.length))).filter((x) => x >= 1).length;
  return { parts, days: n, more: before ? Math.max(0, n - before) : 0 };
}
