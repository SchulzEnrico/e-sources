/**
 * A355 (F-282, E1/E2, M9): Auswertung für Überblick, Bericht und Tabellen – eine Rechnung für alle drei, damit überall
 * dieselben Zahlen stehen. Nur was eingetragen ist: keine Ziele, keine Bewertung; leere Tage sind „nichts eingetragen“, nie 0.
 */
import { bookOf, type Field, fieldsOf, filled, isInk, pagesOn, type Page, type Value } from './books';
import * as D from './data';
import { type ExtraSum, addExtras, extraAmount } from './extras';
import { type Use, gramsIn, habitAmount, sizeText, usesOf, weedText } from './habitRate';
import { GROUPS, agreed, groupOf, habitsOf } from './habits';
import { poolById } from './pool';
import { BLS_SHORT, BLS_SOURCE, isBls } from './bls';
import { maxOf, testName, testsOf } from './screen';
import { workDay, workLine, workOf } from './work';
import { EFFORT, LEVELS, de, qty } from './units';
import { shut } from './pin';
import { wordsOf } from './night';
import { countsTo, doseShow, medFacts, strShow } from './medSame';
import { MED_GROUPS, inMedsPart, medLineText, medLinesOf, medsOf, medsOk, planText, praxisName, ticked } from './meds';
import { fuerLong } from './medLabel';
import { HELP, type Hit, RISKY_NOTE, allHits, kindName } from './good';
import { KINDS, type Kind, type Vital, toShown, unitOf, vitalLine, vitalsOf } from './vitals';
import { type Curve, curvesOf } from './vitalCurve';
import { dayLabel, sessionsOf, trainLine } from './training';
import { MIND_REPORT_NOTE, mindAnswersOn, mindOk, mindRows } from './mind';

export const CATEGORIES = [
  { id: 'medikation', name: 'Medikamente' }, { id: 'essen', name: 'Essen' }, { id: 'trinken', name: 'Trinken' }, { id: 'naehr', name: 'Nährwerte' }, { id: 'gewicht', name: 'Gewicht' }, { id: 'koerper', name: 'Körperwerte' }, { id: 'aktiv', name: 'Aktivitäten' }, { id: 'training', name: 'Training' },
  { id: 'medi', name: 'Meditation und Ruhe' }, { id: 'befinden', name: 'Befinden' }, { id: 'schlaf', name: 'Schlaf' }, { id: 'arbeit', name: 'Arbeit und Erholung' }, { id: 'notizen', name: 'Notizen' }, { id: 'momente', name: 'Workbooks' }, { id: 'gewohn', name: 'Gewohnheiten' },
  { id: 'guttut', name: 'Was mir guttut' }, { id: 'mind', name: 'Fragebögen zum Befinden' },
] as const;
export type CatId = (typeof CATEGORIES)[number]['id'];
/** A374 (W7): gesperrte Workbooks erscheinen nirgends */
/** Persönliche Texte nur, wenn man sie ausdrücklich dazunimmt (W7) */
const PRIVATE: CatId[] = ['notizen', 'momente', 'gewohn', 'medikation', 'guttut', 'mind'];
/** A385 (Doc A380 GT7: „Bericht nur angetippt“): nur in Bericht und Ansicht beim Arzttermin wählbar, nicht im Überblick und nicht in den Tabellen */
export const REPORT_ONLY: CatId[] = ['guttut', 'mind'];
/** A422 (Doc A420b F8): Fragebögen zum Befinden nur mit ihrer Einwilligung wählbar, gesperrt wie die Workbooks (PIN) */
const LOCKED: CatId[] = ['momente', 'mind'];
export const isPrivate = (c: CatId): boolean => PRIVATE.includes(c);
export const isLocked = (c: CatId): boolean => LOCKED.includes(c);
export const SPANS = [{ id: 't', name: 'Tag', days: 1 }, { id: 'w', name: 'Woche', days: 7 }, { id: 'm', name: 'Monat', days: 30 }, { id: 'j', name: 'Jahr', days: 365 }, { id: 'frei', name: 'Eigener Zeitraum', days: 0 }] as const;
export type SpanId = (typeof SPANS)[number]['id'];
export const MAX_DAYS = 731;

export const catsFor = (p: D.Profile) => CATEGORIES.filter((c) => !REPORT_ONLY.includes(c.id) && (c.id !== 'naehr' || D.showsNumbers(p)) && (c.id !== 'gewohn' || agreed(p)) && (c.id !== 'medikation' || medsOk(p)));
export const isOn = (p: D.Profile, c: CatId): boolean => catsFor(p).some((x) => x.id === c) && !(c === 'momente' && shut(p)) && (PRIVATE.includes(c) ? !!p.view?.on?.includes(c) : !p.view?.off?.includes(c));
/** K9: jeder Körperwert ist einzeln abwählbar */
export const vitalOn = (p: D.Profile, k: string): boolean => !p.view?.off?.includes(`k:${k}`);
export const toggleVital = (p: D.Profile, k: string): D.Profile => { const l = p.view?.off ?? []; const id = `k:${k}`; return { ...p, view: { ...p.view, off: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] } }; };
/** Gewohnheiten im Bericht: jeder Stoff einzeln abwählbar, dazu die Fragebögen (`tests`) */
export const habitOn = (p: D.Profile, g: string): boolean => !p.view?.off?.includes(`g:${g}`);
export const toggleHabit = (p: D.Profile, g: string): D.Profile => { const l = p.view?.off ?? []; const id = `g:${g}`; return { ...p, view: { ...p.view, off: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] } }; };
/** Was es zum Abwählen gibt */
export const habitParts = (s: Pick<D.State, 'foods'>, p: D.Profile): { id: string; name: string }[] => { const has = new Set<string>(usesOf(s, p).map((x) => x.group)); return [...GROUPS.filter((g) => has.has(g.id)).map((g) => ({ id: g.id as string, name: g.name })), ...(testsOf(p).length ? [{ id: 'tests', name: 'Fragebögen' }] : [])]; };
/**
 * A372 (Enrico 18.12. 07:54 „Bereiche dennoch mit aufgeführt … bis jetzt keine Angaben“): Was im Bericht wählbar ist. Gewohnheiten auch ohne
 * Einwilligung – dann steht dort nur „nicht eingerichtet“, gespeichert wird nichts. Ab Werk bleiben sie aus (Doc A362), wie Notizen und Workbooks.
 */
export const reportCats = (p: D.Profile) => CATEGORIES.filter((c) => (c.id !== 'naehr' || D.showsNumbers(p)) && (c.id !== 'mind' || mindOk(p)));
export const inReport = (p: D.Profile, c: CatId): boolean => reportCats(p).some((x) => x.id === c) && !(isLocked(c) && shut(p)) && (PRIVATE.includes(c) ? !!p.view?.on?.includes(c) : !p.view?.off?.includes(c));
/** Alle Stoffe zum Wählen, auch ohne Eintrag: Medikamente getrennt vom Rest, die Fragebögen dazu */
export const habitChoices = (): { meds: { id: string; name: string }[]; rest: { id: string; name: string }[] } => ({
  meds: GROUPS.filter((g) => g.med).map((g) => ({ id: g.id as string, name: g.name })),
  rest: [...GROUPS.filter((g) => !g.med).map((g) => ({ id: g.id as string, name: g.name })), { id: 'tests', name: 'Fragebögen' }],
});
/** Gewählte Stoffe ohne Eintrag im Zeitraum – damit im Bericht steht, dass dazu nichts eingetragen ist */
function habitGaps(p: D.Profile, has: Set<string>): string[] {
  const { meds, rest } = habitChoices(); const gap = (l: { id: string; name: string }[]) => l.filter((x) => habitOn(p, x.id) && !has.has(x.id)).map((x) => x.name).join(', ');
  const m = gap(meds); const r = gap(rest);
  return [...(m ? [`Medikamente ohne Eintrag: ${m}`] : []), ...(r ? [`Ohne Eintrag: ${r}`] : [])];
}
const ORDER: CatId[] = ['medikation', 'essen', 'trinken', 'naehr', 'gewicht', 'koerper', 'aktiv', 'training', 'medi', 'befinden', 'mind', 'schlaf', 'arbeit', 'notizen', 'gewohn', 'guttut', 'momente'];
/** Schnitt auf die Stufe der Messung gerundet (A373) */
const mean = (v: number[], step: number): string => { const m = v.reduce((a, b) => a + b, 0) / v.length; const d = step < 1 ? Math.min(2, Math.max(0, -Math.floor(Math.log10(step)))) : 0; return de(+m.toFixed(d)); };
/** A385: Kopfsatz und Leerfall für „Was mir guttut“ im Bericht – die Sammlung hat kein Datum, nur die Erfahrungen */
export const GOOD_NOTE = 'Selbst gesammelt, in eigenen Worten. ES-zen sagt nie, dass etwas hilft.';
export const GOOD_EMPTY = 'Noch nichts gesammelt.';
/** Zeile unter der Überschrift: bei „Was mir guttut“ zählen nur die Erfahrungen, die Sammlung selbst hat kein Datum */
export const usedText = (x: Pick<Section, 'id' | 'used'>, n: number): string => `${x.id === 'guttut' ? 'Erfahrungen eingetragen' : 'Eingetragen'} an ${x.used} von ${n} ${n === 1 ? 'Tag' : 'Tagen'}`;
/** A437 (Enrico 21.12. 09:25 „Die Berichte müssen auch immer sehr übersichtlich sein, so dass der Arzt darin gut fokussiert ist“): die lange Liste „Tag für Tag“ ist abwählbar */
export const DAY_LIST = 'b:tage';
export const dayListOn = (p: Pick<D.Profile, 'view'>): boolean => !p.view?.off?.includes(DAY_LIST);
export const toggleDayList = (p: D.Profile): D.Profile => { const l = p.view?.off ?? []; return { ...p, view: { ...p.view, off: l.includes(DAY_LIST) ? l.filter((x) => x !== DAY_LIST) : [...l, DAY_LIST] } }; };
export const NOTHING = (days: string[]) => (days.length === 1 ? 'An diesem Tag nichts eingetragen.' : 'In diesem Zeitraum nichts eingetragen.');
export function toggleCat(p: D.Profile, c: CatId): D.Profile {
  const key = PRIVATE.includes(c) ? 'on' : 'off';
  const l = p.view?.[key] ?? [];
  return { ...p, view: { ...p.view, [key]: l.includes(c) ? l.filter((x) => x !== c) : [...l, c] } };
}
/** Alle Tage des Zeitraums, älteste zuerst; „Woche“ sind die letzten 7 Tage mit heute */
/** `day` = gewählter Tag beim Zeitraum „Tag“; leer = heute */
/** `day` = letzter Tag des Zeitraums (leer = heute) – so lassen sich alle Zeiträume zurückblättern */
export function daysOf(view: D.Profile['view'], today: string, day = ''): string[] {
  const span = SPANS.find((s) => s.id === view?.span) ?? SPANS[1];
  let to = day && day < today ? day : today; let from = D.addDays(to, 1 - span.days);
  if (span.id === 'frei') { from = view?.from ?? D.addDays(today, -6); to = view?.to ?? today; if (from > to) [from, to] = [to, from]; }
  const out: string[] = [];
  for (let d = from; d <= to && out.length < MAX_DAYS; d = D.addDays(d, 1)) out.push(d);
  return out;
}
const short = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const spanText = (days: string[]): string => (days.length === 1 ? short(days[0]!) : `${short(days[0]!)} bis ${short(days.at(-1)!)}`);

/** `values` je Tag des Zeitraums; null = nichts eingetragen */
export interface Chart { name: string; kind: 'bar' | 'line'; values: (number | null)[]; show: (n: number) => string; /** Achse ohne Einheit, wenn sie zu lang ist */ axis?: (n: number) => string }
export interface DotRow { name: string; values: (number | null)[] }
export interface Section { /** A395: Training ohne Eintrag im Zeitraum – Tabelle der letzten Trainings */ recent?: true; id: CatId; name: string; /** Tage mit Eintrag */ used: number; charts: Chart[]; dots?: DotRow[]; facts: string[]; rows: { day: string; lines: string[]; /** A442: Art je Zeile */ tones?: string[] }[]; /** A442 (Enrico 21.12. 12:15): Art je Zeile in `facts` (nur Medikamente) – Farbe des Balkens davor */ tones?: string[]; /** A372: gewählt, aber nichts eingetragen – steht nur im Bericht */ empty?: true; /** A389: Körperwerte als Kurve je Messung (nur Überblick) */ curves?: Curve[]; /** A392: Pläne mit Training im Zeitraum – Tabelle wie das Blatt im Überblick */ plans?: string[] }

const CALM = new Set(['Meditation', 'Atemübung']);
/** Ruhe-Aktivitäten: die Gruppe „Zur Ruhe kommen“ im Pool, ohne „Schritte am Tag“ */
export const isCalm = (e: Pick<D.Entry, 'cat' | 'unit' | 'name' | 'ref'>): boolean => e.cat === 'bewegung' && e.unit !== 'steps' && (CALM.has(e.name) || poolById(e.ref)?.group === 'Zur Ruhe kommen');
/** Flüssigkeiten unter „Dazu“ mit eigener Menge, z. B. 300 ml Hafermilch zum Pulver (Enrico 17.12. 05:47) */
export function liquids(s: Pick<D.State, 'foods'>, e: Pick<D.Entry, 'adds'>): { name: string; ml: number }[] {
  return (e.adds ?? []).flatMap((a) => {
    if (a.amount === undefined || (s.foods.find((f) => f.id === a.ref)?.cat ?? poolById(a.ref)?.cat) !== 'trinken') return [];
    const g = a.unit === 'ml' ? 1 : (D.foodInfo(s, a.ref)?.gram(a.unit ?? '') ?? null);
    return g == null ? [] : [{ name: a.name, ml: Math.round(g * a.amount) }];
  });
}
/** ml eines Getränks samt dem, was in eigener Menge dazukommt */
export function mlOf(s: Pick<D.State, 'foods'>, e: D.Entry): number | null {
  if (e.cat !== 'trinken') { const l = liquids(s, e); return l.length ? l.reduce((a, x) => a + x.ml, 0) : null; }
  if (e.amount == null) return null;
  const ml = D.gramsOf(s, e);
  return ml == null ? null : Math.round(ml) + liquids(s, e).reduce((a, x) => a + x.ml, 0);
}
/** Zählt zum Trinken: Getränke und Essen, das mit einer Flüssigkeit angerührt ist */
export const isDrink = (s: Pick<D.State, 'foods'>, e: D.Entry): boolean => e.cat === 'trinken' || (e.cat === 'essen' && liquids(s, e).length > 0);
export const drinkName = (s: Pick<D.State, 'foods'>, e: D.Entry): string => (e.cat === 'trinken' ? e.name : liquids(s, e).map((x) => x.name).join(' und '));
const most = (names: string[], max = 6): string => { const m = new Map<string, number>(); for (const n of names) m.set(n, (m.get(n) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de')).slice(0, max).map(([n, c]) => `${n} ${c}×`).join(' · '); };
/** A503: jede Antwort einzeln gezählt, in wie vielen Nächten – für die Praxis zählt jede, auch die seltene */
const sleepWords = (l: D.Entry[]): string => most(l.flatMap((e) => wordsOf(e)), 99);
const sum = (l: number[]): number | null => (l.length ? +l.reduce((a, b) => a + b, 0).toFixed(2) : null);

export const amountText = (e: D.Entry): string => (e.sleep ? D.hours(D.sleepMinutes(e.sleep)) : qty(e.amount, e.unit));
export function entryText(e: D.Entry, notes: boolean): string {
  return [e.time || e.label, `${e.name}${e.sleep ? `: ${e.sleep.to} bis ${e.sleep.up},` : ','} ${amountText(e)}${e.dish ? ` ${D.dishText(e.dish)}` : ''}${e.adds ? ` ${D.addsText(e.adds)}` : ''}`].filter(Boolean).join('  ')
    + [e.how, e.effort && `Anstrengung ${EFFORT[e.effort - 1]}`, notes && e.note?.trim()].filter(Boolean).map((x) => ` – ${x}`).join('');
}
/** Nährwerte eines Tages: Summe der bekannten Werte und wie viele Einträge ohne Werte sind */
export function dayNutrients(s: Pick<D.State, 'foods'>, list: D.Entry[]): { sum: Partial<Record<D.NutrientId, number>>; missing: number; total: number; extra: ExtraSum[] } {
  const eat = list.filter((e) => e.cat === 'essen' || e.cat === 'trinken');
  let missing = 0; const out: Partial<Record<D.NutrientId, number>> = {};
  for (const e of eat) {
    const n = D.entryNutrients(s, e);
    if (n.kcal === undefined) { missing++; continue; }
    for (const [id] of D.NUTRIENTS) if (n[id] !== undefined) out[id] = +((out[id] ?? 0) + n[id]!).toFixed(2);
  }
  return { sum: out, missing, total: eat.length, extra: addExtras(eat.map((e) => D.entryExtras(s, e))) };
}
/** A424: Woher die Werte stammen – Liste (BLV) und/oder BLS. Die Lizenz CC BY 4.0 verlangt die Quelle überall, wo BLS-Werte stehen */
export function nutriSourceText(s: Pick<D.State, 'foods'>, list: D.Entry[]): string {
  const deep = (r: string | undefined): (string | undefined)[] => [r, ...(s.foods.find((f) => f.id === r)?.dish?.parts.map((a) => a.ref) ?? [])];
  const refs = list.flatMap((e) => [e.ref, ...(e.adds ?? []).map((a) => a.ref), ...(e.dish?.parts ?? []).map((a) => a.ref)].flatMap(deep));
  const bls = refs.some((r) => isBls(r)); const pool = refs.some((r) => !!poolById(r));
  const l = [...(pool || !bls ? [`aus der Liste: ${D.SOURCE}`] : []), ...(bls ? [`aus dem ${BLS_SHORT}: ${BLS_SOURCE.name}, Lizenz ${BLS_SOURCE.license}`] : [])];
  return `Quelle der Werte ${l.join('; ')}.`;
}
export const nutText = (n: ReturnType<typeof dayNutrients>): string => {
  const t = D.NUTRIENTS.filter(([id]) => n.sum[id] !== undefined).map(([id, name, u]) => `${name} ${de(id === 'kcal' ? Math.round(n.sum[id]!) : Math.round(n.sum[id]! * 10) / 10)} ${u}`).join(' · ');
  return `${t || 'keine Werte'}${n.missing ? ` (${n.missing} von ${n.total} Einträgen ohne Nährwerte, nicht mitgerechnet)` : ''}`;
};
/** Vitamine & Co. eines Tages – nur, was auf Packungen angegeben war */
export const extraText = (n: { extra: ExtraSum[] }): string => (n.extra.length ? `Soweit angegeben: ${n.extra.map((x) => `${x.name} ${extraAmount(x)}`).join(' · ')}` : '');
/** Antworten eines Workbook-Eintrags als Zeilen „Frage: Antwort“ */
export function answers(p: D.Profile, x: Page): { q: string; a: string }[] {
  const b = bookOf(p, x.book);
  return (b ? fieldsOf(b) : []).flatMap((f) => {
    const v = x.values[f.id];
    return v === undefined || !filled(v) ? [] : [{ q: f.name, a: answerText(p, f, v) }];
  });
}
/** Eine Antwort als Text – auch für den Überblick je Workbook */
export function answerText(p: D.Profile, f: Field, v: Value): string {
  let a = Array.isArray(v) ? v.filter((t) => t.trim()).join('\n') : isInk(v) ? '(Gekritzeltes)' : f.kind === 'skala' ? `${v} von 10` : String(v).trim();
  if (f.kind === 'zeit') a = `${short(a.slice(0, 10))}, ${a.slice(11, 16)}`;
  if (f.kind === 'link') { const [k, id] = a.split(':'); const e = k === 'e' ? p.entries.find((y) => y.id === id) : undefined; const g = k === 'p' ? p.pages.find((y) => y.id === id) : undefined; a = e ? `${short(e.day)} ${entryText(e, false)}` : g ? `${short(g.day)} ${g.time} ${bookOf(p, g.book)?.name ?? ''}` : 'Der verbundene Eintrag ist gelöscht.'; }
  return a;
}

/** `full` (Bericht und Ansicht beim Arzttermin): Gewähltes ohne Eintrag steht trotzdem da, mit „nichts eingetragen“ */
/**
 * A373: Je Stoff „an … von … Tagen“. Medikamente einzeln mit Namen und Menge (Enrico 18.12.: Bericht als Beispiel zum Arzt) – „Anderes Medikament“
 * allein sagt in der Praxis nichts. Verordnetes wird nur so benannt, nie eingeordnet.
 */
export function habitCount(p: D.Profile, g: (typeof GROUPS)[number], l: Use[], n: number): string[] {
  const on = (x: Use[]) => `an ${new Set(x.map((y) => y.day)).size} von ${n} Tagen`;
  if (!g.med) return [`${g.name}: ${on(l)}`];
  return [...new Set(l.map((x) => x.name))].map((name) => {
    const ids = new Set(l.filter((x) => x.name === name).map((x) => x.id)); const hs = (p.habits ?? []).filter((h) => ids.has(h.id));
    const doses = [...new Set(hs.map(habitAmount).filter(Boolean))];
    return `${name === g.name ? name : `${name} (${g.name})`}${doses.length === 1 ? `, ${doses[0]}` : ''}${hs.length && hs.every((h) => h.rx) ? ', ärztlich verordnet' : ''}: ${on(l.filter((x) => x.name === name))}`;
  });
}
export function sections(s: Pick<D.State, 'foods'>, p: D.Profile, days: string[], want: (c: CatId) => boolean = (c) => isOn(p, c), full = false): Section[] {
  const per = new Map(days.map((d) => [d, [] as D.Entry[]]));
  for (const e of p.entries) per.get(e.day)?.push(e);
  const all = days.map((d) => [d, [...per.get(d)!].sort((a, b) => (a.time || a.sort || '99').localeCompare(b.time || b.sort || '99') || a.created - b.created)] as const);
  const notes = want('notizen');
  const out: Section[] = [];
  // A375 (Doc A374, M7): „Aktuelle Medikation“ ganz oben – Plan mit Praxis, dazu „an x von y Tagen abgehakt“; nie eingeordnet
  if (want('medikation') && medsOk(p)) {
    const first = days[0]!, last = days.at(-1)!; const l = medsOf(p).filter((m) => m.from <= last && (!m.to || m.to >= first));
    const row = (m: (typeof l)[number]) => { const t = ticked(p, m, days); return { title: [m.name, strShow(m.strength)].filter(Boolean).join(' '), text: `${planText({ ...m, name: undefined, strength: undefined, dose: doseShow(m.dose) })}${m.praxis ? `, verordnet von ${praxisName(p, m.praxis)}` : ''}, seit ${short(m.from)}${m.to ? ` bis ${short(m.to)}` : ''}${t ? `. An ${t.x} von ${t.y} ${t.y === 1 ? 'Tag' : 'Tagen'} abgehakt` : ''}`, end: m.fuer ? `. Indikation (${fuerLong(m.fuer.src)}): ${m.fuer.text}` : '' }; }; // A380 (MD5): nur wie dort eingetragen, nie erklärt
    const takes = (p.meds?.takes ?? []).filter((x) => !x.gone && days.includes(x.day));
    const rows = days.map((day) => ({ day, l: takes.filter((x) => x.day === day).sort((a, b) => (a.time || a.slot || '').localeCompare(b.time || b.slot || '')).map((x) => { const m = medsOf(p).find((y) => y.id === x.med) ?? p.meds?.list?.find((y) => y.id === x.med); return { g: m?.group ?? 'med', t: `${x.time ? `${x.time}  ` : ''}${[m?.name, m?.strength].filter(Boolean).join(' ')}${x.dose ? `, ${x.dose}` : ''}${x.slot ? ` (geplant ${x.slot})` : ' (bei Bedarf)'}` }; }) })).filter((r) => r.l.length);
    // A401 (Doc A399 MB8): einmal Genommenes (und noch nicht umgezogene Medikamente aus den Gewohnheiten) im selben Abschnitt – einzeln, nie eingeordnet
    const once = medLinesOf(p, days, (g) => habitOn(p, g));
    for (const x of once) { const r = rows.find((y) => y.day === x.day); const line = { g: x.group as string, t: medLineText(x) + countsTo(p, x) }; if (r) r.l.push(line as never); else rows.push({ day: x.day, l: [line as never] }); }
    rows.sort((a, b) => a.day.localeCompare(b.day)); for (const r of rows) r.l.sort(({ t: a }, { t: b }) => (/^\d\d:\d\d/.test(a) ? a : '99').localeCompare(/^\d\d:\d\d/.test(b) ? b : '99'));
    const facts = medFacts(p, days, l, row, (g) => habitOn(p, g)); // A439/A440: je Mittel eine Zeile, Plan und Genommenes zusammen
    if (l.length || rows.length) out.push({ id: 'medikation', name: 'Aktuelle Medikation', used: rows.length, charts: [], facts: facts.map((x) => x.text), tones: facts.map((x) => x.group), rows: rows.map((r) => ({ day: r.day, lines: r.l.map((x) => x.t), tones: r.l.map((x) => x.g) })) });
  }
  const entries = (id: CatId, test: (e: D.Entry) => boolean, rest: (day: (readonly [string, D.Entry[]])[], flat: D.Entry[]) => Partial<Section>) => {
    if (!want(id)) return;
    const l = all.map(([d, x]) => [d, x.filter(test)] as const);
    const flat = l.flatMap(([, x]) => x);
    if (!flat.length) return;
    const how = id === 'schlaf' ? sleepWords(flat) : most(flat.flatMap((e) => (e.how ? [e.how] : [])));
    const more = rest(l, flat);
    out.push({ id, name: CATEGORIES.find((c) => c.id === id)!.name, used: l.filter(([, x]) => x.length).length, charts: [], rows: l.filter(([, x]) => x.length).map(([day, x]) => ({ day, lines: x.map((e) => entryText(e, notes)) })), ...more, facts: [...(more.facts ?? []), ...(how ? [`Wie es ging: ${how}`] : [])] });
  };
  entries('essen', (e) => e.cat === 'essen', (l, flat) => ({ charts: [{ name: 'Einträge zum Essen am Tag', kind: 'bar', values: l.map(([, x]) => x.length || null), show: (n) => `${de(n)} ${n === 1 ? 'Eintrag' : 'Einträge'}` }], facts: [`Am häufigsten: ${most(flat.map((e) => e.name))}`] }));
  entries('trinken', (e) => isDrink(s, e), (l, flat) => {
    const open = flat.filter((e) => mlOf(s, e) === null).length;
    const values = l.map(([, x]) => sum(x.flatMap((e) => mlOf(s, e) ?? [])));
    return { rows: l.filter(([, x]) => x.length).map(([day, x]) => ({ day, lines: x.map((e) => (e.cat === 'trinken' ? entryText(e, notes) : `${[e.time || e.label, drinkName(s, e)].filter(Boolean).join('  ')}, ${de(mlOf(s, e)!)} ml (mit ${e.name})`)) })), charts: values.some((v) => v !== null) ? [{ name: 'Getrunken am Tag', kind: 'bar', values, show: (n) => `${de(n)} ml` }] : [], facts: [`Am häufigsten: ${most(flat.map((e) => drinkName(s, e)))}`, ...(open ? [`${open === 1 ? '1 Eintrag' : `${open} Einträge`} ohne bekannte Größe ${open === 1 ? 'ist' : 'sind'} in den ml nicht enthalten.`] : [])] };
  });
  if (want('naehr')) {
    const l = all.map(([d, x]) => [d, dayNutrients(s, x)] as const).filter(([, n]) => n.total);
    if (l.some(([, n]) => n.sum.kcal !== undefined || n.extra.length)) out.push({ id: 'naehr', name: 'Nährwerte', used: l.length, charts: [], facts: [`Summen aus den Einträgen mit hinterlegten Nährwerten, gerundet. ${nutriSourceText(s, all.flatMap(([, x]) => x))}`], rows: l.map(([day, n]) => ({ day, lines: [nutText(n), extraText(n)].filter(Boolean) })) });
  }
  if (want('gewicht')) {
    const w = p.base.weights.filter((x) => per.has(x.day));
    if (w.length) out.push({ id: 'gewicht', name: 'Gewicht', used: w.length, facts: w.length === 1 ? [`${de(w[0]!.kg)} kg am ${short(w[0]!.day)}`] : [], charts: w.length > 1 ? [{ name: 'Verlauf', kind: 'line', values: days.map((d) => w.find((x) => x.day === d)?.kg ?? null), show: (n) => `${de(n)} kg` }] : [], rows: w.map((x) => ({ day: x.day, lines: [`${de(x.kg)} kg`] })) });
  }
  if (want('koerper')) {
    const l = days.map((d) => [d, vitalsOf(p, d).filter((x) => vitalOn(p, x.kind))] as const); const flat = l.flatMap(([, x]) => x); const mmol = p.body?.mmol;
    if (flat.length) {
      // Ruhepuls und Puls beim Laufen gehören nicht in einen Schnitt: Der Verlauf zeigt nur Werte in Ruhe bzw. nüchtern
      const calmly = (k: Kind, y: Vital) => !k.rest.length || k.rest.includes(y.when ?? '');
      const line = (k: Kind, name: string, get: (x: Vital) => number): Chart => ({ name, kind: 'line', values: l.map(([, x]) => { const v = x.filter((y) => y.kind === k.id && calmly(k, y)).map(get); return v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null; }), show: (n) => `${de(n)} ${unitOf(k, mmol)}`, axis: de });
      const has = KINDS.filter((k) => flat.some((x) => x.kind === k.id));
      const span = (v: number[]) => (Math.min(...v) === Math.max(...v) ? de(v[0]!) : `${de(Math.min(...v))} bis ${de(Math.max(...v))}`);
      out.push({ id: 'koerper', name: 'Körperwerte', used: l.filter(([, x]) => x.length).length, curves: curvesOf(p, days, (k) => vitalOn(p, k)),
        charts: has.flatMap((k) => { const c = k.id === 'rr' ? [line(k, 'Blutdruck in Ruhe, oberer Wert', (x) => x.v), line(k, 'Blutdruck in Ruhe, unterer Wert', (x) => x.v2!)] : [line(k, [k.name, ...k.rest].join(' '), (x) => toShown(k.id, x.v, mmol))]; return c.filter((y) => y.values.filter((v) => v !== null).length > 1); }),
        facts: has.flatMap((k) => [...k.when, ''].map((w) => [k, w, flat.filter((y) => y.kind === k.id && (y.when ?? '') === w)] as const)).filter(([, , x]) => x.length).map(([k, w, x]) => { return `${[k.name, w].filter(Boolean).join(' ')}: ${span(x.map((y) => toShown(k.id, y.v, mmol)))}${k.id === 'rr' ? ` zu ${span(x.map((y) => y.v2!))}` : ''} ${unitOf(k, mmol)} (${x.length} ${x.length === 1 ? 'Messung' : 'Messungen'}${x.length > 1 ? `, im Schnitt ${mean(x.map((y) => toShown(k.id, y.v, mmol)), k.step)}${k.id === 'rr' ? ` zu ${mean(x.map((y) => y.v2!), 1)}` : ''}` : ''})`; }),
        rows: l.filter(([, x]) => x.length).map(([day, x]) => ({ day, lines: x.map((y) => vitalLine(y, mmol, notes)) })) });
    }
  }
  const moves = (l: (readonly [string, D.Entry[]])[]): Chart[] => ([['min', 'Minuten am Tag', 'Min.'], ['km', 'Kilometer am Tag', 'km'], ['steps', 'Schritte am Tag', 'Schritte']] as const).flatMap(([u, name, word]): Chart[] => {
    const values = l.map(([, x]) => sum(x.filter((e) => e.unit === u && e.amount != null).map((e) => e.amount!)));
    return values.some((v) => v !== null) ? [{ name, kind: 'bar', values, show: (n) => `${de(n)} ${word}` }] : [];
  });
  // A397: Trainings mit Dauer zählen im Ring Bewegung mit (Doc A396 B3), ihre Minuten stehen auf der Karte „Training“ – hier ein Satz dazu, damit Ring und Säulen nicht widersprüchlich wirken
  const trainSpan = ((set) => sessionsOf(p).filter((x) => set.has(x.day) && x.min).reduce((a, x) => a + x.min!, 0))(new Set(days));
  entries('aktiv', (e) => e.cat === 'bewegung' && !isCalm(e), (l, flat) => ({ charts: moves(l), facts: [`Am häufigsten: ${most(flat.map((e) => e.name))}`, ...(trainSpan ? [`Dazu ${de(trainSpan)} Min. Training, siehe „Training“.`] : [])] }));
  // A392 (Doc A390 P5, Stufe 1): Training wie Bewegung – Dauer, jede Übung mit ihren Werten, nie bewertet, keine Serie
  if (want('training')) {
    const inSpan = new Set(days); const l = sessionsOf(p).filter((x) => inSpan.has(x.day));
    if (l.length) {
      const values = days.map((d) => sum(l.filter((x) => x.day === d && x.min).map((x) => x.min!))); const open = l.filter((x) => !x.min).length;
      const plans = [...new Set(l.map((x) => x.plan))];
      out.push({ id: 'training', name: 'Training', used: new Set(l.map((x) => x.day)).size, plans,
        charts: values.some((v) => v !== null) ? [{ name: 'Trainingsdauer am Tag', kind: 'bar', values, show: (n) => `${de(n)} Min.` }] : [],
        facts: [...(days.length > 1 ? plans.map((id) => { const x = l.filter((y) => y.plan === id); return `${x.at(-1)!.planName}: ${x.length} ${x.length === 1 ? 'Training' : 'Trainings'}`; }) : []), ...(open ? [`${open === 1 ? '1 Training' : `${open} Trainings`} ohne Dauer ${open === 1 ? 'ist' : 'sind'} in den Minuten nicht enthalten.`] : [])],
        rows: days.map((day) => ({ day, lines: l.filter((x) => x.day === day).map((x) => trainLine(x, notes)) })).filter((r) => r.lines.length) });
    } else if (!full) {
      // A395 (Enrico 16:52 „Im Überblick sollte man auch etwas zum Training sehen können“): ohne Training im Zeitraum das letzte – nur im Überblick, nie im Bericht
      const last = sessionsOf(p).at(-1);
      if (last) out.push({ id: 'training', name: 'Training', used: 0, recent: true, plans: [last.plan], charts: [], facts: [`Kein Training in diesem Zeitraum. Zuletzt am ${dayLabel(last.day)} (${last.planName}).`], rows: [] });
    }
  }
  entries('medi', isCalm, (l) => ({ charts: moves(l) }));
  entries('befinden', (e) => e.cat === 'befinden' && !e.sleep, (l, flat) => {
    const names = [...new Set(flat.map((e) => e.name))].sort((a, b) => flat.filter((e) => e.name === b).length - flat.filter((e) => e.name === a).length || a.localeCompare(b, 'de'));
    return { dots: names.map((name) => ({ name, values: l.map(([, x]) => { const v = x.filter((e) => e.name === name).map((e) => e.amount ?? 1); return v.length ? Math.max(...v) : null; }) })) };
  });
  entries('schlaf', (e) => !!e.sleep, (l) => ({ charts: [{ name: 'Schlaf in der Nacht zu diesem Tag', kind: 'bar', values: l.map(([, x]) => { const m = sum(x.map((e) => D.sleepMinutes(e.sleep!))); return m === null ? null : +(m / 60).toFixed(2); }), show: (n) => D.hours(Math.round(n * 60)) }] }));
  if (want('arbeit')) {
    const l = days.map((d) => [d, workDay(p, d)] as const); const on = l.flatMap(([, x]) => x ?? []);
    if (on.length) {
      const all = on.reduce((a, x) => a + x.worked, 0); const rest = on.flatMap((x) => x.rest ?? []);
      out.push({ id: 'arbeit', name: 'Arbeit und Erholung', used: on.length,
        charts: [{ name: 'Arbeitszeit am Tag', kind: 'bar', values: l.map(([, x]) => (x ? +(x.worked / 60).toFixed(2) : null)), show: (n) => D.hours(Math.round(n * 60)), axis: (n) => `${de(n)} Std.` }],
        facts: [...(days.length > 1 ? [`Zusammen ${D.hours(all)}, im Schnitt ${D.hours(Math.round(all / on.length))} je Arbeitstag`] : []), `Pausen: ${days.length > 1 ? 'im Schnitt ' : ''}${de(Math.round(on.reduce((a, x) => a + x.pause, 0) / on.length))} Min.${days.length > 1 ? ' je Arbeitstag' : ''}`, ...(rest.length ? [`${days.length > 1 ? 'Kürzeste Zeit' : 'Zeit'} zwischen Feierabend und Arbeitsbeginn: ${D.hours(Math.min(...rest))}`] : [])],
        rows: l.filter(([, x]) => x).map(([day]) => ({ day, lines: workOf(p, day).map((x) => workLine(x, notes)) })) });
    }
  }
  if (notes) {
    const rows = days.filter((d) => p.notes[d]?.trim()).map((day) => ({ day, lines: p.notes[day]!.trim().split('\n') }));
    if (rows.length) out.push({ id: 'notizen', name: 'Kurznotizen zum Tag', used: rows.length, charts: [], facts: [], rows });
  }
  if (want('gewohn') && agreed(p)) {
    const inSpan = new Set(days); const uses = usesOf(s, p).filter((x) => inSpan.has(x.day) && habitOn(p, x.group) && !inMedsPart(p, x.group)); /* A401 (MB8): Medikamente stehen unter „Medikamente“ */ const tests = habitOn(p, 'tests') ? testsOf(p).filter((t) => inSpan.has(t.day)) : [];
    if (uses.length || tests.length) {
      const bar = (g: string, name: string, show: (n: number) => string, get: (x: Use) => number | null): Chart[] => { const on = new Map<string, number[]>(); for (const x of uses) if (x.group === g) { const v = get(x); if (v !== null) { const l = on.get(x.day); if (l) l.push(v); else on.set(x.day, [v]); } } const values = days.map((d) => sum(on.get(d) ?? [])); return values.some((v) => v) ? [{ name, kind: 'bar', values: values.map((v) => (v === null ? null : Math.round(v))), show }] : []; };
      const groups = GROUPS.filter((g) => uses.some((x) => x.group === g.id)); const open = uses.filter((x) => x.group === 'alk' && x.g === null).length;
      const line = (d: string): string[] => [
        ...habitsOf(p, d).filter((h) => habitOn(p, h.group) && !inMedsPart(p, h.group)).map((h) => { const g = gramsIn(h); return [h.time, [h.name !== groupOf(h.group).name && groupOf(h.group).med ? `${h.name} (${groupOf(h.group).name})` : h.name, habitAmount(h), h.way ?? '', weedText(h), h.ml ? `je ${sizeText(h.ml)}` : '', h.mg ? `je ${de(h.mg)} mg Koffein` : '', g ? `rund ${de(Math.round(g))} g Alkohol` : '', h.rx ? 'ärztlich verordnet' : ''].filter(Boolean).join(', ')].filter(Boolean).join('  ') + (notes && h.note?.trim() ? ` – ${h.note.trim()}` : ''); }),
        ...uses.filter((x) => x.drink && x.day === d).map((x) => `${x.time ? `${x.time}  ` : ''}${x.name}, ${x.group === 'alk' ? (x.g === null ? 'Alkohol, Größe unbekannt' : `rund ${de(Math.round(x.g!))} g Alkohol`) : `rund ${de(Math.round(x.mg!))} mg Koffein`} (steht unter Trinken)`),
        ...tests.filter((t) => t.day === d).map((t) => `Fragebogen ${testName(t)}: ${t.points} von ${maxOf(t.kind, t.sub)} Punkten`),
      ];
      const rows = days.map((day) => ({ day, lines: line(day) })).filter((r) => r.lines.length);
      out.push({ id: 'gewohn', name: 'Gewohnheiten', used: rows.length, rows,
        charts: [...bar('alk', 'Reiner Alkohol am Tag, geschätzt', (n) => `${de(n)} g`, (x) => x.g ?? null), ...bar('nik', 'Zigaretten am Tag', (n) => `${de(n)} Stück`, (x) => x.n ?? 1), ...bar('koff', 'Koffein am Tag, geschätzt', (n) => `${de(n)} mg`, (x) => x.mg ?? null)],
        facts: [...(days.length > 1 ? groups.flatMap((g) => habitCount(p, g, uses.filter((x) => x.group === g.id), days.length)) : []), ...(open ? [`${open === 1 ? '1 Getränk' : `${open} Getränke`} mit Alkohol ohne bekannte Größe ${open === 1 ? 'ist' : 'sind'} in den Gramm nicht enthalten.`] : []), ...(days.length > 1 ? tests.map((t) => `Fragebogen ${testName(t)} am ${short(t.day)}: ${t.points} von ${maxOf(t.kind, t.sub)} Punkten`) : []), ...(full ? habitGaps(p, new Set([...uses.map((x) => x.group), ...(tests.length ? ['tests'] : [])])) : [])] });
    }
  }
  // A385 (Doc A380, GT3/GT7: „Bericht nur angetippt“): nur deine Worte mit Datum, bei Mitteln Name, Stärke und „Wofür“ mit Quelle – nie eine Menge.
  // Reihenfolge wie in der Suche (`allHits`, GT5); Mittel nur mit Medikamenten-Einwilligung; abhängig machende immer mit `RISKY_NOTE`
  if (want('guttut')) {
    const hits = allHits(p);
    const label = (h: Hit) => (h.kind === 'good' ? `${h.item.name} (${kindName(h.item.kind)})` : [h.med.name, h.med.strength].filter(Boolean).join(' '));
    const facts = hits.map((h) => {
      const tags = (h.kind === 'good' ? h.item.tags : h.med.tags) ?? [];
      return `${label(h)}${h.kind === 'med' && h.med.fuer ? `. Indikation (${fuerLong(h.med.fuer.src)}): ${h.med.fuer.text}` : ''}${tags.length ? `. Hilft mir bei: ${tags.join(', ')}` : ''}${h.kind === 'med' && h.risky ? `. ${RISKY_NOTE}` : ''}`;
    });
    const rows = days.map((day) => ({ day, lines: hits.flatMap((h) => h.exps.filter((e) => e.day === day).map((e) => `${label(h)}: ${e.text.replace(/\s*\n\s*/g, ' ')}${e.help ? ` (${HELP.find((x) => x.id === e.help)!.name})` : ''}`)) })).filter((r) => r.lines.length);
    if (hits.length) out.push({ id: 'guttut', name: 'Was mir guttut', used: rows.length, charts: [], facts: [GOOD_NOTE, ...facts], rows });
  }
  // A422 (Doc A420b F8): Fragebögen nur auf Auswahl – je Bogen Tag, Summe und Satz aus der Quelle; einzelne Antworten nur mit eigenem Haken
  if (want('mind') && mindOk(p)) {
    const rows = mindRows(p, days, mindAnswersOn(p));
    if (rows.length) out.push({ id: 'mind', name: 'Fragebögen zum Befinden', used: rows.length, charts: [], facts: [MIND_REPORT_NOTE], rows });
  }
  if (want('momente')) {
    const rows = days.map((day) => ({ day, lines: pagesOn(p, day).flatMap((x) => [`${x.time ? `${x.time}  ` : ''}${bookOf(p, x.book)?.name ?? 'Workbook'}`, ...answers(p, x).map((a) => `${a.q}: ${a.a.replace(/\n/g, ', ')}`)]) })).filter((r) => r.lines.length);
    if (rows.length) out.push({ id: 'momente', name: 'Workbooks', used: rows.length, charts: [], facts: [], rows });
  }
  if (full) {
    for (const c of reportCats(p)) {
      if (!want(c.id) || out.some((x) => x.id === c.id)) continue;
      const facts = c.id === 'guttut' ? [GOOD_EMPTY] : c.id === 'medikation' ? (medsOk(p) ? [NOTHING(days)] : ['In ES-zen nicht eingerichtet, deshalb gibt es dazu keine Angaben.']) : c.id !== 'gewohn' ? [NOTHING(days)] : agreed(p) ? [NOTHING(days), ...habitGaps(p, new Set())] : ['In ES-zen nicht eingerichtet, deshalb gibt es dazu keine Angaben.'];
      out.push({ id: c.id, name: c.id === 'notizen' ? 'Kurznotizen zum Tag' : c.id === 'medikation' ? 'Aktuelle Medikation' : c.name, used: 0, charts: [], facts, rows: [], empty: true });
    }
    out.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  }
  return out;
}
/** Ein einzelner Tag braucht keine Grafik und kein „am häufigsten“ – nur seine Summen */
export const dayFacts = (x: Section): string[] => (x.id === 'gewicht' || x.id === 'koerper' ? [] : [...x.charts.flatMap((c) => (c.values[0] == null || x.id === 'essen' ? [] : [`${c.name}: ${c.show(c.values[0])}`])), ...x.facts.filter((f) => !/^(Am häufigsten|Wie es ging)/.test(f))]);
/** A442: Arten eines Abschnitts für die Legende „Farbe = Art“, in der Reihenfolge wie bei den Kacheln */
export const tonesOf = (x: Section): { id: string; name: string }[] => { const have = new Set([...(x.tones ?? []), ...x.rows.flatMap((r) => r.tones ?? [])]); return MED_GROUPS.filter((g) => have.has(g.id)).map((g) => ({ id: g.id, name: g.name })); };
export const levelText = (n: number): string => LEVELS[n - 1] ?? '';

/** Eine Spalte der Grafiken: ein Tag, bei langen Zeiträumen ein Monat */
export interface Col { key: string; long: string; tick: string; at: number[]; /** A445: fehlt = Tag */ unit?: 'week' | 'month' }
export const BY_MONTH = 100;
/** A447: feste Formatierer – `toLocaleDateString` je Tag war mit einem Jahr Daten der größte Posten im Überblick */
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', o);
const DM = fmt({ day: 'numeric', month: 'numeric' }), WDM = fmt({ weekday: 'short', day: 'numeric', month: 'numeric' }), MY = fmt({ month: 'long', year: 'numeric' }), MS = fmt({ month: 'short' });
export function colsOf(days: string[]): Col[] {
  if (days.length <= BY_MONTH) return days.map((d, i) => ({ key: d, long: WDM.format(D.dayDate(d)), tick: DM.format(D.dayDate(d)), at: [i] }));
  const out: Col[] = [];
  days.forEach((d, i) => { const key = d.slice(0, 7); const l = out.at(-1); if (l?.key === key) l.at.push(i); else out.push({ key, long: MY.format(D.dayDate(d)), tick: MS.format(D.dayDate(d)), at: [i], unit: 'month' }); });
  return out;
}
/** So viele Tage bzw. Wochen stehen höchstens nebeneinander, danach wird zusammengefasst – sonst sind die Säulen am iPhone nicht mehr zu sehen */
export const COL_DAYS = 45, COL_WEEKS = 27;
/**
 * A445 (Enrico 21.12. 14:59 „Die Anzeige ist nicht gut, wenn man einen Monat ansieht … Erst recht wenn man ein Jahr wählt“): Spalten für
 * eine Grafik. Leere Zeit davor und danach fällt weg (mindestens eine Woche bleibt), dann je nach Länge Tage, Wochen oder Monate.
 * `at` zeigt weiter auf die Tage des ganzen Zeitraums – Werte deshalb immer über `perCol` holen.
 */
export function viewCols(days: string[], values: readonly (readonly (number | null)[])[]): Col[] {
  const has = (i: number) => values.some((v) => v[i] != null); let a = days.findIndex((_, i) => has(i)); if (a < 0) return colsOf(days);
  let b = days.length - 1; while (!has(b)) b--;
  const least = Math.min(7, days.length); b = Math.min(days.length - 1, Math.max(b, a + least - 1)); a = Math.max(0, Math.min(a, b - least + 1));
  const cut = days.slice(a, b + 1); const move = (l: Col[]) => l.map((c) => ({ ...c, at: c.at.map((i) => i + a) }));
  if (cut.length <= COL_DAYS) return move(cut.map((d) => colsOf([d])[0]!).map((c, i) => ({ ...c, at: [i] })));
  const f = (d: string) => DM.format(D.dayDate(d));
  if (cut.length <= COL_WEEKS * 7) {
    const out: (Col & { to: string })[] = [];
    cut.forEach((d, i) => { if (!out.length || D.dayDate(d).getDay() === 1) out.push({ key: `w${d}`, long: '', tick: f(d), at: [], unit: 'week', to: d }); const c = out.at(-1)!; c.at.push(i); c.to = d; });
    return move(out.map(({ to, ...c }) => ({ ...c, long: c.at.length > 1 ? `Woche ${f(cut[c.at[0]!]!)}–${f(to)}` : f(to) })));
  }
  const by: Col[] = [];
  cut.forEach((d, i) => { const key = d.slice(0, 7); const l = by.at(-1); if (l?.key === key) l.at.push(i); else by.push({ key, long: MY.format(D.dayDate(d)), tick: MS.format(D.dayDate(d)), at: [i], unit: 'month' }); });
  const a0 = by[0], z = by.at(-1)!; if (a0 && a0 !== z && a0.tick === z.tick) for (const c of [a0, z]) c.tick += ` ${c.key.slice(2, 4)}`; // A446: „Dez 25 … Dez 26“ statt zweimal „Dez“
  return move(by);
}
/** Wort zur Spalte: „Tag“, „Woche“, „Monat“ */
export const unitOfCols = (cols: readonly Col[]): 'Tag' | 'Woche' | 'Monat' => (cols.some((c) => c.unit === 'month') ? 'Monat' : cols.some((c) => c.unit === 'week') ? 'Woche' : 'Tag');
/** A445: Befinden je Woche oder Monat – an wie vielen Tagen, und wie stark höchstens. Der stärkste Tag allein machte im Jahr alles gleich. */
export interface DotSum { name: string; days: number[]; top: number[] }
export const dotSums = (cols: readonly Col[], rows: readonly DotRow[]): DotSum[] => rows.map((r) => { const at = cols.map((c) => c.at.map((i) => r.values[i]).filter((v): v is number => !!v)); return { name: r.name, days: at.map((l) => l.length), top: at.map((l) => (l.length ? Math.max(...l) : 0)) }; });
/** Satz, wenn die Grafik nicht den ganzen Zeitraum zeigt */
export const cutText = (cols: readonly Col[], days: string[]): string => { const a = cols[0]?.at[0] ?? 0, b = cols.at(-1)?.at.at(-1) ?? days.length - 1; if (!days.length || (a === 0 && b === days.length - 1)) return ''; const year = days[a]!.slice(0, 4) !== days[b]!.slice(0, 4); const f = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', ...(year ? { year: 'numeric' as const } : {}) }); return `${f(days[a]!)} bis ${f(days[b]!)}, ${a && b < days.length - 1 ? 'davor und danach' : a ? 'davor' : 'danach'} nichts eingetragen`; };
/** Beschriftung der Achse: höchstens `most` Stellen, immer mit der ersten und letzten */
export const tickAt = (n: number, most = 4): number[] => { const m = Math.min(n, most); return m < 2 ? (n ? [0] : []) : [...new Set(Array.from({ length: m }, (_, k) => Math.round((k * (n - 1)) / (m - 1))))]; };
/** Werte je Spalte: Schnitt der Tage mit Eintrag (beim Befinden der stärkste Tag); ohne Eintrag null, nie 0 */
export const perCol = (cols: Col[], values: (number | null)[], top = false): (number | null)[] => cols.map((c) => {
  const v = c.at.map((i) => values[i]).filter((x): x is number => x != null);
  if (!v.length) return null;
  if (v.length === 1 || top) return Math.max(...v);
  const n = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.abs(n) >= 100 ? Math.round(n) : +n.toFixed(1);
});
