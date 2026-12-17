/**
 * A365 (F-282, Doc A362, Schritt 6): „Arbeit und Erholung“ – reine Logik. Eigenes Feld `work` am Profil, nie unter `entries` (wie die Körperwerte).
 * Arbeitszeitgesetz §§ 3 bis 5 am 17.12.2026 geprüft (gesetze-im-internet.de, zuletzt geändert 23.10.2024). Die Reform (Woche statt Tag) war da weder im
 * Kabinett noch im Bundestag beschlossen: Tritt sie in Kraft, `LAW` und die Sätze in `workNotes` anpassen. Nur Orientierung, keine Rechtsauskunft.
 */
import * as D from './data';
import { type Source, young } from './habitRate';
import { de } from './units';

/** `to` vor `from` heißt: nach Mitternacht. Gelöschtes bleibt als `gone` stehen, damit es beim Abgleich nicht zurückkommt. */
export interface Shift { id: string; /** Tag des Beginns */ day: string; from: string; to: string; /** Minuten Pause */ pause: number; note?: string; created: number; changed?: number; gone?: true }
export const LAW = { day: 600, usual: 480, rest: 660, /** ab mehr als … Minuten Arbeit: so viel Pause */ breaks: [[540, 45], [360, 30]] as const };
/** WHO und ILO 2021: ab 55 Stunden in der Woche */
export const WEEK = 55 * 60;
export const WORK_SOURCES = {
  law: { name: 'Arbeitszeitgesetz, Stand 17.12.2026', url: 'https://www.gesetze-im-internet.de/arbzg/BJNR117100994.html' },
  who: { name: 'WHO und ILO, 2021', url: 'https://www.ilo.org/berlin/presseinformationen/WCMS_792098/lang--de/index.htm' },
  sleep: { name: 'gesund.bund.de', url: 'https://gesund.bund.de/schlafstoerungen' },
} satisfies Record<string, Source>;

const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
/** Minuten vom Beginn bis zum Ende, auch über Mitternacht */
export const spanOf = (x: Pick<Shift, 'from' | 'to'>): number => (min(x.to) - min(x.from) + 1440) % 1440;
export const workedOf = (x: Pick<Shift, 'from' | 'to' | 'pause'>): number => Math.max(0, spanOf(x) - x.pause);
const startOf = (x: Shift): number => D.dayDate(x.day).getTime() / 6e4 - 720 + min(x.from);
/** Nach der Uhr gerechnet: Bei einer Schicht über die Zeitumstellung fehlt oder kommt eine Stunde dazu */
const endOf = (x: Shift): number => startOf(x) + spanOf(x);

/** Einträge eines Tages nach Beginn; derselbe Eintrag von zwei Geräten zählt einmal */
export function workOf(p: Pick<D.Profile, 'work'>, day: string): Shift[] {
  const l = (p.work ?? []).filter((x) => !x.gone && x.day === day).sort((a, b) => a.from.localeCompare(b.from) || a.created - b.created);
  return l.filter((x, i) => l.findIndex((y) => y.from === x.from && y.to === x.to) === i);
}
export const lastShift = (p: Pick<D.Profile, 'work'>): Shift | undefined => (p.work ?? []).filter((x) => !x.gone).sort((a, b) => a.created - b.created).at(-1);
export const putShift = (p: D.Profile, x: Shift): D.Profile => { const l = p.work ?? []; return { ...p, work: l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...x, changed: Date.now() } : y)) : [...l, x] }; };
export const dropShift = (p: D.Profile, id: string): D.Profile => ({ ...p, work: (p.work ?? []).map((x) => (x.id === id ? { id, day: x.day, from: x.from, to: x.to, pause: 0, created: x.created, changed: Date.now(), gone: true as const } : x)) });
/** Überschneidet sich mit einem anderen Eintrag (auch aus der Nacht davor) */
export function clash(p: Pick<D.Profile, 'work'>, x: Shift): Shift | undefined {
  const a = startOf(x), b = endOf(x);
  return [-1, 0, 1].flatMap((n) => workOf(p, D.addDays(x.day, n))).find((y) => y.id !== x.id && startOf(y) < b && endOf(y) > a);
}

export interface WorkDay { worked: number; /** Pausen und Lücken ab 15 Minuten zwischen zwei Einträgen */ pause: number; /** Minuten seit dem Feierabend davor; null = nicht bekannt */ rest: number | null }
export function workDay(p: Pick<D.Profile, 'work'>, day: string): WorkDay | null {
  const l = workOf(p, day); if (!l.length) return null;
  const gaps = l.slice(1).reduce((a, x, i) => { const g = startOf(x) - endOf(l[i]!); return a + (g >= 15 ? g : 0); }, 0);
  // Zwei Tage zurück reichen: Danach ist die Ruhezeit ohnehin eingehalten
  const before = [-1, -2].flatMap((n) => workOf(p, D.addDays(day, n))).map(endOf); const gap = before.length ? startOf(l[0]!) - Math.max(...before) : null;
  return { worked: l.reduce((a, x) => a + workedOf(x), 0), pause: l.reduce((a, x) => a + x.pause, 0) + gaps, rest: gap !== null && gap >= 0 ? gap : null };
}
export const needPause = (worked: number): number => LAW.breaks.find(([m]) => worked > m)?.[1] ?? 0;
export const workWeek = (p: Pick<D.Profile, 'work'>, day: string): { worked: number; days: number } => { const l = Array.from({ length: 7 }, (_, i) => workDay(p, D.addDays(day, -i))).filter((x) => x !== null); return { worked: l.reduce((a, x) => a + x.worked, 0), days: l.length }; };

export type WorkTip = 'tag' | 'pause' | 'ruhezeit' | 'woche' | 'schlaf';
export interface WorkNote { id: WorkTip; title: string; text: string; source: Source }
/** Was an diesem Tag auffällt; nur für Erwachsene (unter 18 gilt das strengere Jugendarbeitsschutzgesetz) */
export function workNotes(p: D.Profile, day: string): WorkNote[] {
  const x = workDay(p, day); if (!x || young(p)) return [];
  const need = needPause(x.worked); const week = weekNote(p, day); const law = WORK_SOURCES.law;
  return [
    ...(x.worked > LAW.day ? [{ id: 'tag' as const, title: 'Arbeitstag: über 10 Stunden', text: `${D.hours(x.worked)} gearbeitet. Das Arbeitszeitgesetz sieht am Tag 8 Stunden vor, höchstens 10. Gönn dir danach genug Zeit zum Erholen.`, source: law }] : []),
    ...(x.pause < need ? [{ id: 'pause' as const, title: 'Pause: kürzer als vorgesehen', text: `${x.pause ? `${de(x.pause)} Minuten Pause` : 'Keine Pause'} bei ${D.hours(x.worked)} Arbeit. Vorgesehen sind mindestens ${need} Minuten bei mehr als ${need === 45 ? 9 : 6} Stunden, auch aufgeteilt in Abschnitte ab 15 Minuten.`, source: law }] : []),
    ...(x.rest !== null && x.rest < LAW.rest ? [{ id: 'ruhezeit' as const, title: 'Zeit zum Erholen: unter 11 Stunden', text: `Zwischen Feierabend und Arbeitsbeginn lagen ${D.hours(x.rest)} Vorgesehen sind mindestens 11 Stunden am Stück, in einigen Berufen wie Pflege, Gastronomie und Verkehr mindestens 10.`, source: law }] : []),
    ...(week ? [week] : []),
  ];
}
export function weekNote(p: D.Profile, day: string): WorkNote | null {
  const w = workWeek(p, day); if (w.worked < WEEK || young(p)) return null;
  return { id: 'woche', title: 'Arbeitswoche: 55 Stunden oder mehr', text: `${D.hours(w.worked)} Arbeit in 7 Tagen. Wer auf Dauer 55 Stunden oder mehr arbeitet, hat ein höheres Risiko für Schlaganfall und Herzkrankheiten. Zeit zum Erholen hilft.`, source: WORK_SOURCES.who };
}
/** Für den Überblick: was in den 7 Tagen bis `day` auffiel, je Art einmal, mit dem letzten Tag als Beispiel */
export function weekNotes(p: D.Profile, day: string): WorkNote[] {
  const found = new Map<WorkTip, { note: WorkNote; day: string; n: number }>();
  for (let i = 0; i < 7; i++) { const d = D.addDays(day, -i); for (const note of workNotes(p, d)) if (note.id !== 'woche') { const o = found.get(note.id); if (o) o.n++; else found.set(note.id, { note, day: d, n: 1 }); } }
  const week = weekNote(p, day); const when = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' });
  return [...[...found.values()].map(({ note, day: d, n }) => ({ ...note, text: `${n > 1 ? `An ${n} Tagen in den letzten 7, zuletzt am ` : 'Am '}${when(d)}: ${note.text}` })), ...(week ? [week] : [])];
}
/** Schlaf im Schnitt: 7 Nächte (mindestens 5 eingetragen) gegen die vier Wochen davor (mindestens 10). Keine feste Grenze, nur der Vergleich mit sich selbst. */
export function sleepNote(p: D.Profile, day: string): WorkNote | null {
  if (young(p)) return null;
  const m = new Map<string, number>(); for (const e of p.entries) if (e.sleep) m.set(e.day, (m.get(e.day) ?? 0) + D.sleepMinutes(e.sleep));
  const avg = (from: number, n: number, least: number) => { const l = Array.from({ length: n }, (_, i) => m.get(D.addDays(day, -from - i))).filter((x) => x !== undefined); return l.length >= least ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null; };
  const now = avg(0, 7, 5), before = avg(7, 28, 10);
  if (now === null || before === null || before - now < 60) return null;
  return { id: 'schlaf', title: 'Schlaf: weniger als sonst', text: `Im Schnitt ${D.hours(now)} in den letzten 7 Nächten, in den vier Wochen davor ${D.hours(before)} Wie viel man braucht, ist verschieden, Erwachsene schlafen meist etwa 7 Stunden. Bist du tagsüber oft müde oder hält es an, sprich mit deiner Praxis.`, source: WORK_SOURCES.sleep };
}

export const pauseText = (n: number): string => (n ? `${de(n)} Min. Pause` : 'keine Pause');
export const workLine = (x: Shift, notes = true): string => `${x.from} bis ${x.to}, ${D.hours(workedOf(x))} Arbeit, ${pauseText(x.pause)}${notes && x.note?.trim() ? ` – ${x.note.trim()}` : ''}`;

// ---------------------------------------------------------------- Prüfen und Zusammenführen
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isTime = (x: unknown): x is string => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
export function cleanWork(x: unknown): Shift[] | undefined {
  const l = (Array.isArray(x) ? x : []).filter((v) => isObj(v) && typeof v.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(String(v.day)) && isTime(v.from) && isTime(v.to) && (v.gone === true || v.from !== v.to)) as unknown as Shift[];
  return l.length ? l.map((v) => ({ ...v, pause: Number.isFinite(v.pause) ? Math.min(1439, Math.max(0, Math.round(v.pause))) : 0, created: Number(v.created) || 0 })) : undefined;
}
/** Beide Geräte haben eingetragen: alles bleibt, bei demselben Eintrag gilt der neuere, Gelöschtes bleibt gelöscht */
export function mergeWork(a: Shift[] = [], b: Shift[] = []): Shift[] {
  const at = (x: Shift) => x.changed ?? x.created; const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b) { const y = m.get(x.id); if (!y || (!y.gone && (x.gone || at(x) > at(y)))) m.set(x.id, x); }
  return [...m.values()].sort((x, y) => x.created - y.created || (x.id < y.id ? -1 : 1));
}
