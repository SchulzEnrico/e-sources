/**
 * A367 (F-282, Wunsch Enrico 17.12. 06:52): Überblick über alle Einträge eines Workbooks – reine Funktionen.
 * Gezeigt wird nur, was dasteht: kein Schnitt, kein „besser“ oder „schlechter“, keine Vermutung über Zusammenhänge
 * (Hinweise aus Workbooks erst nach Doc „Workbooks verbinden“, T1–T9). Skalen bekommen deshalb auch keine Ampelfarben.
 */
import { type Book, type Field, type Ink, type Page, filled, inOrder, isInk } from './books';
import * as D from './data';
import { type Bands, bandsFrom } from './bands';
import { type Chart, type Col, answerText } from './stats';

export interface Answer { page: Page; text: string; list?: string[]; ink?: Ink }
export interface Question { field: Field; part: string; /** in der Reihenfolge der Einträge */ answers: Answer[] }

export function answerOf(p: D.Profile, page: Page, f: Field): Answer | null {
  const v = page.values[f.id];
  if (v === undefined || !filled(v)) return null;
  return { page, text: isInk(v) ? '' : answerText(p, f, v), ...(Array.isArray(v) ? { list: v.filter((t) => t.trim()) } : {}), ...(isInk(v) ? { ink: v } : {}) };
}
const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);
/** Je Frage alle Antworten. Mit Suchwörtern nur die Antworten, in denen alle vorkommen; Fragen ohne Antwort fallen weg. */
export function byQuestion(p: D.Profile, b: Book, pages: Page[], query = ''): Question[] {
  const w = words(query);
  const hit = (a: Answer) => { const t = a.text.toLowerCase(); return w.every((x) => t.includes(x)); };
  return b.parts.flatMap((part) => part.fields.map((field) => ({ field, part: part.name, answers: pages.flatMap((x) => { const a = answerOf(p, x, field); return a && (!w.length || (!a.ink && hit(a))) ? [a] : []; }) }))).filter((q) => q.answers.length);
}
/** Ein Eintrag von oben bis unten, wie im Workbook */
export const readPage = (p: D.Profile, b: Book, page: Page): { field: Field; answer: Answer }[] => b.parts.flatMap((x) => x.fields).flatMap((field) => { const answer = answerOf(p, page, field); return answer ? [{ field, answer }] : []; });

/** „Heute“, „Mo, 14.12.“ – ein anderes Jahr steht dabei, sonst sähen zwei Dezember gleich aus */
export function dayText(x: Pick<Page, 'day' | 'undated'>, today: string): string {
  if (x.undated) return 'Ohne Datum';
  return x.day.slice(0, 4) === today.slice(0, 4) || x.day >= D.addDays(today, -1) ? D.dayName(x.day, today, false) : D.dayDate(x.day).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' });
}
export const whenText = (x: Page, today: string): string => [dayText(x, today), !x.undated && x.time].filter(Boolean).join(', ');
/** Erster und letzter Tag mit Eintrag; ohne Datum zählt nicht */
export function spanOf(pages: Page[]): [string, string] | null {
  const d = pages.filter((x) => !x.undated).map((x) => x.day).sort();
  return d.length ? [d[0]!, d.at(-1)!] : null;
}
/** Kurz für die Kopfzeile: „6.10. bis heute“ */
export function spanText(pages: Page[], today: string): string {
  const s = spanOf(pages); if (!s) return '';
  const year = s[0].slice(0, 4) !== today.slice(0, 4);
  const f = (d: string) => (d === today ? 'heute' : D.dayDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', ...(year ? { year: 'numeric' as const } : {}) }));
  return s[0] === s[1] ? f(s[0]) : `${f(s[0])} bis ${f(s[1])}`;
}

export const SCALE_MAX = 60;
/** Skala als Verlauf: je Eintrag eine Säule, ältester links. Ohne Datum fehlt der Platz auf der Zeitachse. */
export function scaleChart(q: Question, today: string): { chart: Chart; cols: Col[]; undated: number; older: number } | null {
  if (q.field.kind !== 'skala') return null;
  const all = inOrder(q.answers.map((a) => a.page)); const dated = all.filter((x) => !x.undated); const l = dated.slice(-SCALE_MAX);
  if (!l.length) return null;
  return {
    chart: { name: q.field.name, kind: 'bar', values: l.map((x) => x.values[q.field.id] as number), show: (n) => `${n} von 10`, axis: String },
    cols: l.map((x, i) => ({ key: x.id, long: whenText(x, today), tick: D.dayDate(x.day).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }), at: [i] })),
    undated: all.length - dated.length, older: dated.length - l.length,
  };
}
/** A446: mehr Einträge, als Säulen hinpassen – alle zusammen je Tag, Woche oder Monat, statt nur die letzten 60. Je größer der Punkt, desto öfter der Wert: ohne Schnitt, und anders als ein Balken von 1 bis 10 sagt es etwas */
export function scaleBands(q: Question): { bands: Bands; undated: number; n: number } | null {
  if (q.field.kind !== 'skala') return null;
  const l = q.answers.map((a) => a.page).filter((x) => !x.undated); if (l.length <= SCALE_MAX) return null;
  const first = l.reduce((a, x) => (x.day < a ? x.day : a), l[0]!.day);
  const bands = bandsFrom(l.map((x) => ({ day: x.day, row: 0, v: x.values[q.field.id] as number })), [{ name: '' }]);
  if (!bands) return null;
  const col = new Map<string, number>(); bands.cols.forEach((c, k) => c.at.forEach((i) => col.set(D.addDays(first, i), k)));
  bands.times = bands.cols.map(() => new Map()); for (const x of l) { const m = bands.times[col.get(x.day)!]!; const v = x.values[q.field.id] as number; m.set(v, (m.get(v) ?? 0) + 1); }
  return { bands, undated: q.answers.length - l.length, n: l.length };
}
/** Auswahl: wie oft was angetippt wurde. Reihenfolge wie im Workbook, nicht nach Häufigkeit – das wäre schon eine Rangliste. */
export function picks(q: Question): { name: string; n: number }[] {
  if (q.field.kind !== 'auswahl') return [];
  const names = [...new Set([...(q.field.options ?? []), ...q.answers.map((a) => a.text)])];
  return names.map((name) => ({ name, n: q.answers.filter((a) => a.text === name).length })).filter((x) => x.n);
}
