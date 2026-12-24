/**
 * A356 (F-282, G3/P3): ein Profil auf mehreren Geräten zusammenführen – reine Funktionen.
 *
 * Das Profil wird in einzelne Zellen zerlegt (ein Eintrag, eine Antwort im Workbook, eine Tagesnotiz …). Jedes Gerät merkt
 * sich die Prüfsummen vom letzten Abgleich (`Marks`). Damit ist für jede Zelle klar, welche Seite geändert hat:
 * nur eine Seite → deren Stand gilt (auch Löschen) · beide → nichts geht verloren: Ändern schlägt Löschen, zwei Texte
 * bleiben beide stehen, sonst gilt der neuere. Ohne gemerkten Stand (erstes Verbinden) wird nur ergänzt.
 * Lehre aus E-Sources (F-278): nie einen ganzen Stand durch einen anderen ersetzen.
 */
import { type Ink, type Page, isInk } from './books';
import { type Food, type Profile, cleanFoods, cleanProfile } from './data';
import { type Habit, type HabitSet, mergeSet } from './habits';
import { type Vital, mergeVitals } from './vitals';
import type { Tips } from './tips';
import { type Shift, mergeWork } from './work';
import { type PinSet, mergePin } from './pin';
import { type MedArea, type Praxis, type Rat, mergeById, mergeMeds } from './meds';
import { type GoodArea, mergeGood } from './good';
import { type MindArea, mergeMind } from './mind';
import { type FriendArea, mergeFriends } from './friends';
import { type TrainArea, mergeTrain } from './training';
import { type Night, mergeNight } from './night';

export type Cells = Map<string, unknown>;
export type Marks = Record<string, string>;
export interface Side { profile: Profile; foods: Food[]; /** wann zuletzt geändert (ms) */ at: number }

/** Bleibt auf jedem Gerät für sich */
const LOCAL = new Set(['id', 'view', 'plain', 'created']);
const LISTS = ['tiles', 'entries', 'books', 'pages'] as const;
const ORDERED = ['tiles', 'books', 'rules'] as const;

/** Gleicher Inhalt → gleicher Text, egal in welcher Reihenfolge die Felder stehen */
export function stable(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map((y) => stable(y ?? null)).join(',')}]`;
  if (x && typeof x === 'object') return `{${Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`;
  return JSON.stringify(x) ?? 'null';
}
/** cyrb53 – reicht zum Erkennen von Änderungen, kein Schutz */
function sum(t: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export function toCells(p: Profile, foods: Food[]): Cells {
  const c: Cells = new Map();
  const put = (k: string, v: unknown) => { if (v !== undefined) c.set(k, v); };
  for (const l of LISTS) for (const x of p[l]) {
    if (l !== 'pages') { put(`l/${l}/${x.id}`, x); continue; }
    const { values, ...rest } = x as Page;
    put(`l/pages/${x.id}`, rest);
    for (const [f, v] of Object.entries(values)) put(`v/${x.id}/${f}`, v);
  }
  for (const r of p.rules.list) put(`l/rules/${r.id}`, r);
  put('r/name', p.rules.name);
  for (const l of ORDERED) { const ids = (l === 'rules' ? p.rules.list : p[l]).map((x) => x.id); if (ids.length) put(`o/${l}`, ids); }
  for (const [d, t] of Object.entries(p.notes)) if (t) put(`n/${d}`, t);
  for (const [k, v] of Object.entries(p.base)) if (k !== 'weights') put(`b/${k}`, v);
  for (const w of p.base.weights) put(`w/${w.day}`, w.kg);
  for (const [k, v] of Object.entries(p)) if (!LOCAL.has(k) && !['tiles', 'entries', 'books', 'pages', 'rules', 'notes', 'base', 'habits'].includes(k)) put(`s/${k}`, v);
  for (const h of p.habits ?? []) put(`h/${h.id}`, h);
  for (const f of foods) put(`f/${f.id}`, f);
  return c;
}
export const marksOf = (c: Cells): Marks => Object.fromEntries([...c].map(([k, v]) => [k, sum(stable(v))]));
export const sameMarks = (a: Marks, b: Marks): boolean => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]); };

const timeOf = (v: unknown, side: number): number => { const x = v as { changed?: number; created?: number }; return x && typeof x === 'object' && !Array.isArray(x) ? (x.changed ?? x.created ?? side) : side; };
/** Beide Seiten haben dieselbe Zelle geändert */
function both(key: string, a: unknown, b: unknown, bNewer: boolean): unknown {
  if ((key[0] === 'n' || key[0] === 'v') && typeof a === 'string' && typeof b === 'string') {
    if (a.includes(b.trim())) return a;
    if (b.includes(a.trim())) return b;
    return bNewer ? `${b}\n\n${a}` : `${a}\n\n${b}`;
  }
  if (key[0] === 'v' && Array.isArray(a) && Array.isArray(b)) { const [x, y] = (bNewer ? [b, a] : [a, b]) as [string[], string[]]; return [...x, ...y.filter((t) => !x.includes(t))]; }
  if (key[0] === 'v' && isInk(a) && isInk(b)) { const [x, y] = (bNewer ? [b, a] : [a, b]) as [Ink, Ink]; const known = new Set(x.s.map(stable)); return { s: [...x.s, ...y.s.filter((s) => !known.has(stable(s)))] }; }
  if (key === 's/vitals' && Array.isArray(a) && Array.isArray(b)) return mergeVitals(a as Vital[], b as Vital[]);
  if (key === 's/work' && Array.isArray(a) && Array.isArray(b)) return mergeWork(a as Shift[], b as Shift[]);
  if (key === 's/tips') { const [x, y] = (bNewer ? [b, a] : [a, b]) as [Tips, Tips]; return { ...x, seen: { ...y.seen, ...x.seen } }; }
  if (key === 's/habitSet') return mergeSet(a as HabitSet, b as HabitSet);
  if (key === 's/pin') return mergePin(a as PinSet, b as PinSet);
  if (key === 's/meds') return mergeMeds(a as MedArea, b as MedArea);
  if (key === 's/good') return mergeGood(a as GoodArea, b as GoodArea);
  if (key === 's/mind') return mergeMind(a as MindArea, b as MindArea);
  if (key === 's/train') return mergeTrain(a as TrainArea, b as TrainArea);
  if (key === 's/night') return mergeNight(a as Night, b as Night);
  if (key === 's/friends') return mergeFriends(a as FriendArea, b as FriendArea);
  if ((key === 's/praxen' || key === 's/rats') && Array.isArray(a) && Array.isArray(b)) return mergeById(a as (Praxis | Rat)[], b as (Praxis | Rat)[]);
  if (key[0] === 'o') { const [x, y] = (bNewer ? [b, a] : [a, b]) as [string[], string[]]; return [...x, ...y.filter((t) => !x.includes(t))]; }
  return bNewer ? b : a;
}

/** `marks` = Prüfsummen vom letzten gemeinsamen Stand; leer = nur ergänzen */
export function mergeCells(here: Cells, there: Cells, marks: Marks, hereAt: number, thereAt: number): Cells {
  const out: Cells = new Map();
  const h = marksOf(here), t = marksOf(there);
  for (const k of new Set([...here.keys(), ...there.keys()])) {
    const a = h[k], b = t[k], old = marks[k];
    let side: 'a' | 'b' | 'both';
    if (a === b) side = 'a';
    else if (old !== undefined && a === old) side = 'b';
    else if (old !== undefined && b === old) side = 'a';
    else side = a === undefined ? 'b' : b === undefined ? 'a' : 'both';
    // Antworten gehören zu ihrem Eintrag: hat ihn nur noch eine Seite, kommen alle Antworten von dort
    if (k[0] === 'v') { const page = `l/pages/${k.split('/')[1]}`; if (!here.has(page)) side = 'b'; else if (!there.has(page)) side = 'a'; }
    const v = side === 'a' ? here.get(k) : side === 'b' ? there.get(k) : both(k, here.get(k), there.get(k), timeOf(there.get(k), thereAt) > timeOf(here.get(k), hereAt));
    if (v !== undefined) out.set(k, v);
  }
  return out;
}

export function fromCells(like: Profile, c: Cells): { profile: Profile; foods: Food[] } {
  const raw: Record<string, unknown> = { id: like.id, created: like.created, view: like.view, notes: {}, base: {} };
  const lists: Record<string, { id: string }[]> = { tiles: [], entries: [], books: [], pages: [], rules: [] };
  const weights: { day: string; kg: unknown }[] = []; const foods: unknown[] = []; const habits: Habit[] = [];
  for (const [k, v] of c) {
    const at = k.indexOf('/', 2); const a = k.slice(2);
    if (k[0] === 'l') lists[k.slice(2, at)]?.push((k.startsWith('l/pages/') ? { ...(v as Page), values: {} } : v) as { id: string });
    else if (k[0] === 'n') (raw.notes as Record<string, unknown>)[a] = v;
    else if (k[0] === 'b') (raw.base as Record<string, unknown>)[a] = v;
    else if (k[0] === 'w') weights.push({ day: a, kg: v });
    else if (k[0] === 's') raw[a] = v;
    else if (k[0] === 'f') foods.push(v);
    else if (k[0] === 'h') habits.push(v as Habit);
  }
  const pages = new Map((lists.pages as Page[]).map((x) => [x.id, x]));
  for (const [k, v] of c) if (k[0] === 'v') { const at = k.indexOf('/', 2); const page = pages.get(k.slice(2, at)); if (page) page.values[k.slice(at + 1)] = v as Page['values'][string]; }
  for (const l of ORDERED) { const ids = (c.get(`o/${l}`) as string[] | undefined) ?? []; const pos = new Map(ids.map((id, i) => [id, i])); lists[l]!.sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9)); }
  // Einträge in der Reihenfolge, in der sie entstanden sind – auf jedem Gerät gleich
  for (const l of ['entries', 'pages']) lists[l]!.sort((a, b) => ((a as Page).created ?? 0) - ((b as Page).created ?? 0) || (a.id < b.id ? -1 : 1));
  (raw.base as Record<string, unknown>).weights = weights.sort((a, b) => a.day.localeCompare(b.day));
  if (habits.length) raw.habits = habits.sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : 1));
  const profile = cleanProfile({ ...raw, name: raw.name ?? like.name, tiles: lists.tiles, entries: lists.entries, books: lists.books, pages: lists.pages, rules: { name: c.get('r/name'), list: lists.rules } })!;
  return { profile: keepAsked(profile, like), foods: cleanFoods(foods) };
}
/** Steht eine Antwort zu einer Frage da, die im Workbook fehlt, kommt die Frage ausgeblendet zurück – die Antwort bleibt sichtbar */
function keepAsked(p: Profile, like: Profile): Profile {
  return { ...p, books: p.books.map((b) => {
    const have = new Set(b.parts.flatMap((x) => x.fields.map((f) => f.id)));
    const need = new Set(p.pages.filter((x) => x.book === b.id).flatMap((x) => Object.keys(x.values)).filter((f) => !have.has(f)));
    if (!need.size || !b.parts.length) return b;
    const back = (like.books.find((x) => x.id === b.id)?.parts ?? []).flatMap((x) => x.fields).filter((f) => need.has(f.id)).map((f) => ({ ...f, off: true as const }));
    return back.length ? { ...b, parts: b.parts.map((x, i) => (i === b.parts.length - 1 ? { ...x, fields: [...x.fields, ...back] } : x)) } : b;
  }) };
}

const weight = (c: Cells): number => [...c.keys()].filter((k) => k[0] === 'l' || k[0] === 'n' || k[0] === 'v').length;
/** Hier und dort zu einem Stand. Würde dabei hier mehr als die Hälfte verschwinden, wird stattdessen nur ergänzt. */
export function mergeSides(here: Side, there: Side, marks: Marks): { profile: Profile; foods: Food[]; cells: Cells } {
  const a = toCells(here.profile, here.foods), b = toCells(there.profile, there.foods);
  let c = mergeCells(a, b, marks, here.at, there.at);
  if (weight(a) >= 10 && weight(c) < weight(a) / 2) c = mergeCells(a, b, {}, here.at, there.at);
  const r = fromCells(here.profile, c);
  return { ...r, cells: toCells(r.profile, r.foods) };
}
