/**
 * Tagesziele (Feedback Enrico 17.12. 07:16: „kein, du musst noch bis“). Nur selbst gewählte Mindestziele, ab Werk keins:
 * kein Höchstwert, keine Kalorien, kein Gewicht. Wenig zu essen kann deshalb nie „geschafft“ sein. Vergangene Tage werden nicht
 * bemängelt. Ziele zu Energie und Gewicht kommen mit den Schutzregeln in Stufe 2; deren Ausnahmesituation muss auch diese ausblenden.
 */
import { pagesOn } from './books';
import * as D from './data';
import { isCalm, isDrink, mlOf } from './stats';
import { de, range } from './units';

export type AimId = 'essen' | 'trinken' | 'bewegung' | 'ruhe' | 'books';
export type Aims = Partial<Record<AimId, number>>;
export interface Aim { id: AimId; name: string; ask: string; hint: string; start: number; values: number[]; show: (n: number) => string; left: (n: number) => string }
const min = (n: number) => `${de(n)} Min.`;
export const AIMS: Aim[] = [
  { id: 'essen', name: 'Mahlzeiten', ask: 'Wie oft möchtest du essen?', hint: 'Was innerhalb einer Stunde steht, zählt als eine Mahlzeit. Auch eine kleine zählt.', start: 3, values: range(1, 8, 1), show: (n) => de(n), left: (n) => (n === 1 ? 'noch 1 Mahlzeit' : `noch ${de(n)} Mahlzeiten`) },
  { id: 'trinken', name: 'Trinken', ask: 'Wie viel möchtest du trinken?', hint: 'Rund 1,5 Liter am Tag empfiehlt die Deutsche Gesellschaft für Ernährung.', start: 1500, values: range(500, 3000, 100), show: (n) => `${de(n)} ml`, left: (n) => `noch ${de(n)} ml` },
  { id: 'bewegung', name: 'Bewegung', ask: 'Wie lange möchtest du dich bewegen?', hint: 'Zählt alles, was in Minuten eingetragen ist. Auch ein kurzer Weg zählt.', start: 20, values: range(5, 120, 5), show: min, left: (n) => `noch ${min(n)}` },
  { id: 'ruhe', name: 'Ruhe', ask: 'Wie lange möchtest du zur Ruhe kommen?', hint: 'Meditation, Atemübung und alles unter „Zur Ruhe kommen“.', start: 10, values: range(5, 60, 5), show: min, left: (n) => `noch ${min(n)}` },
  { id: 'books', name: 'Workbooks', ask: 'Wie viel möchtest du festhalten?', hint: 'Jeder Eintrag in einem Workbook zählt, auch ein kurzer.', start: 1, values: range(1, 5, 1), show: (n) => de(n), left: (n) => (n === 1 ? 'noch 1 Eintrag' : `noch ${de(n)} Einträge`) },
];
export const aimOf = (id: AimId): Aim => AIMS.find((a) => a.id === id)!;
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
export function have(s: Pick<D.State, 'foods'>, p: D.Profile, day: string, id: AimId): number {
  if (id === 'books') return pagesOn(p, day).length;
  const l = p.entries.filter((e) => e.day === day);
  if (id === 'essen') return meals(l.filter((e) => e.cat === 'essen'));
  if (id === 'trinken') return l.filter((e) => isDrink(s, e)).reduce((a, e) => a + (mlOf(s, e) ?? 0), 0);
  return l.filter((e) => e.cat === 'bewegung' && e.unit === 'min' && isCalm(e) === (id === 'ruhe')).reduce((a, e) => a + (e.amount ?? 0), 0);
}
export interface Step { aim: Aim; want: number; has: number; done: boolean; /** 0 bis 1 */ part: number; left: string }
export const steps = (s: Pick<D.State, 'foods'>, p: D.Profile, day: string): Step[] => AIMS.flatMap((aim) => {
  const want = p.aims?.[aim.id]; if (!want) return [];
  const has = have(s, p, day, aim.id); const done = has >= want;
  return [{ aim, want, has, done, part: Math.min(1, has / want), left: done ? 'geschafft' : aim.left(want - has) }];
});
/** Ein Satz, der zum Weitermachen einlädt – für heute mit dem, was am nächsten liegt; für früher ohne Vorwurf */
export function cheer(l: Step[], today: boolean): string {
  if (!l.length) return '';
  const done = l.filter((x) => x.done).length;
  if (done === l.length) return l.length === 1 ? 'Geschafft! Dein Tagesziel ist erreicht.' : `Geschafft! Alle ${l.length} Tagesziele sind erreicht.`;
  if (!today) return done ? `${done} von ${l.length} geschafft.` : 'Fehlt hier etwas? Nachtragen geht jederzeit.';
  const next = l.filter((x) => !x.done).sort((a, b) => b.part - a.part)[0]!;
  if (l.every((x) => !x.has)) return `Dein Tag kann losgehen. Jeder kleine Schritt zählt.`;
  return `${done ? `${done} von ${l.length} geschafft. ` : 'Du bist dran. '}Am nächsten: ${next.left}${next.aim.id === 'trinken' ? ' trinken' : next.aim.id === 'bewegung' ? ' bewegen' : next.aim.id === 'ruhe' ? ' Ruhe' : next.aim.id === 'books' ? ' im Workbook' : ''}.`;
}
/** An wie vielen Tagen erreicht, dazu derselbe Zeitraum davor – verglichen wird nur, wenn es mehr geworden ist */
export function reached(s: Pick<D.State, 'foods'>, p: D.Profile, days: string[], id: AimId): { parts: number[]; days: number; more: number } {
  const want = p.aims?.[id] ?? 0; if (!want) return { parts: [], days: 0, more: 0 };
  const part = (d: string) => Math.min(1, have(s, p, d, id) / want);
  const parts = days.map(part); const n = parts.filter((x) => x >= 1).length;
  const before = days.map((d) => part(D.addDays(d, -days.length))).filter((x) => x >= 1).length;
  return { parts, days: n, more: before ? Math.max(0, n - before) : 0 };
}
