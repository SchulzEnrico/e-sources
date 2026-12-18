/**
 * A373 (Doc A372 „Farben zeigen, ob ich im Soll liege“, F1–F10): Ringe zum Soll. Reine Rechnung, kein Browser.
 * - Standard nur aus offizieller Quelle (F1): Trinken (DGE), Bewegung (WHO), Koffein (EFSA), Alkohol (DGE 2024), Arbeitszeit (ArbZG).
 *   Mahlzeiten, Ruhe und Workbooks haben keinen Standard, nur ein eigenes Tagesziel (`aims`).
 * - Reihenfolge: ärztlich festgelegt › eigenes Tagesziel › offizieller Standard (F10). Ärztlich geht immer vor, auch als Höchstwert.
 * - Kein Soll für Kalorien, Gewicht oder Essensmenge (Stufe 2). Kein Rot, kein Lob, kein „noch … übrig“ bei Grenzen; vergangene Tage nie als verfehlt.
 * - Warnfarbe (Bernstein) nur über einer Grenze mit Quelle oder einer ärztlichen Grenze, immer mit Wort.
 * - Bericht und Arzttermin zeigen keine Ringe (F8). Die Ausnahmesituation in Stufe 2 muss `ringsOf` leer lassen.
 */
import { have } from './aims';
import * as D from './data';
import { type Source, SOURCES, alkWeek, koffDay, usesOf, young } from './habitRate';
import { agreed } from './habits';
import { type Arzt, type SollId, arztOf } from './sollData';
import { isCalm } from './stats';
import { WORK_SOURCES, workDay } from './work';
import { de } from './units';

export type { SollId } from './sollData';
export const SOLL_SOURCES = {
  trinken: { name: 'DGE, 10 Regeln', url: 'https://www.dge.de/gesunde-ernaehrung/gut-essen-und-trinken/dge-ernaehrungskreis/getraenke/' },
  bewegung: { name: 'WHO 2020', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity' },
} satisfies Record<string, Source>;

export interface Std { v: number; week?: true; max?: true; source: Source; say: string }
/** Geprüft am 18.12.2026 (A373). Ändert sich eine Quelle, hier und in den Hilfetexten nachziehen. */
export const STANDARDS: Partial<Record<SollId, Std>> = {
  trinken: { v: 1500, source: SOLL_SOURCES.trinken, say: 'Rund 1,5 Liter am Tag empfiehlt die DGE gesunden Erwachsenen.' },
  bewegung: { v: 150, week: true, source: SOLL_SOURCES.bewegung, say: 'Mindestens 150 Minuten mäßige Bewegung in der Woche empfiehlt die WHO Erwachsenen.' },
  koff: { v: 400, max: true, source: SOURCES.koff, say: 'Bis 400 mg über den Tag verteilt gelten für gesunde Erwachsene als unbedenklich (EFSA).' },
  alk: { v: 27, week: true, max: true, source: SOURCES.alk, say: 'Unter 27 g reinem Alkohol in der Woche gilt das Risiko nach der DGE als gering, aber nicht als null.' },
  arbeit: { v: 480, max: true, source: WORK_SOURCES.law, say: 'Das Arbeitszeitgesetz erlaubt 8 Stunden am Werktag, mit Ausgleich bis 10.' },
};
export interface Kind { id: SollId; name: string; unit: string; show: (n: number) => string; /** Rasten fürs Eintippen beim ärztlichen Wert (nur Vorschlag) */ step: number }
const min = (n: number) => `${de(Math.round(n))} Min.`;
export const KINDS: Kind[] = [
  { id: 'trinken', name: 'Trinken', unit: 'ml', show: (n) => `${de(Math.round(n))} ml`, step: 100 },
  { id: 'bewegung', name: 'Bewegung', unit: 'Min.', show: min, step: 5 },
  { id: 'essen', name: 'Mahlzeiten', unit: 'Mahlzeiten', show: (n) => de(Math.round(n * 10) / 10), step: 1 },
  { id: 'ruhe', name: 'Ruhe', unit: 'Min.', show: min, step: 5 },
  { id: 'books', name: 'Workbooks', unit: 'Einträge', show: (n) => de(Math.round(n * 10) / 10), step: 1 },
  { id: 'koff', name: 'Koffein', unit: 'mg', show: (n) => `${de(Math.round(n))} mg`, step: 10 },
  { id: 'alk', name: 'Alkohol', unit: 'g', show: (n) => `${de(Math.round(n))} g`, step: 1 },
  { id: 'arbeit', name: 'Arbeitszeit', unit: 'Min.', show: (n) => D.hours(Math.round(n)), step: 15 },
];
export const kindOf = (id: SollId): Kind => KINDS.find((k) => k.id === id)!;
const HABIT: SollId[] = ['koff', 'alk'];
const AIM: SollId[] = ['trinken', 'bewegung', 'essen', 'ruhe', 'books'];

export interface Soll { id: SollId; v: number; week: boolean; max: boolean; from: 'arzt' | 'eigen' | 'standard'; source?: Source; arzt?: Arzt }
/** Das gültige Soll, ohne zu fragen, ob es gezeigt wird */
export function sollOf(p: D.Profile, id: SollId): Soll | null {
  const a = arztOf(p, id); const std = STANDARDS[id];
  // Ärztlich gilt je Tag, außer der Standard zählt die Woche (Alkohol, Bewegung ohne eigenes Ziel): dann ebenso je Woche
  if (a) return { id, v: a.v, week: !!std?.week && !(id === 'bewegung' && p.aims?.bewegung), max: !!a.max, from: 'arzt', arzt: a };
  const own = AIM.includes(id) ? p.aims?.[id as 'trinken'] : undefined;
  if (own) return { id, v: own, week: false, max: false, from: 'eigen' };
  if (!std) return null;
  if ((HABIT.includes(id) || id === 'arbeit') && young(p)) return null; // Grenzen gelten nur für Erwachsene
  return { id, v: std.v, week: !!std.week, max: !!std.max, from: 'standard', source: std.source };
}
/** Ab Werk an, sobald ein Ziel gesetzt ist oder der Bereich in den letzten 30 Tagen benutzt wurde (F6) */
export function inUse(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, today: string): boolean {
  const from = D.addDays(today, -29); const recent = (d: string) => d >= from && d <= today;
  if (HABIT.includes(id)) return agreed(p) && usesOf(s, p).some((x) => x.group === id && recent(x.day));
  if (id === 'arbeit') return (p.work ?? []).some((x) => !x.gone && recent(x.day));
  if (id === 'trinken') return p.entries.some((e) => e.cat === 'trinken' && recent(e.day));
  if (id === 'bewegung') return p.entries.some((e) => e.cat === 'bewegung' && !isCalm(e) && recent(e.day));
  return false;
}

/** Stand an einem Tag; bei `week` die 7 Tage bis einschließlich `day` */
export function amount(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, day: string, week: boolean): number {
  const back = week ? Array.from({ length: 7 }, (_, i) => D.addDays(day, -i)) : [day];
  if (id === 'koff') { const l = usesOf(s, p); return back.reduce((a, d) => a + koffDay(l, d).day, 0); }
  if (id === 'alk') { const l = usesOf(s, p); return week ? alkWeek(l, day).g : l.filter((x) => x.group === 'alk' && x.day === day).reduce((a, x) => a + (x.g ?? 0), 0); }
  if (id === 'arbeit') return back.reduce((a, d) => a + (workDay(p, d)?.worked ?? 0), 0);
  return back.reduce((a, d) => a + have(s, p, d, id as 'trinken'), 0);
}

export type Look = 'unterwegs' | 'geschafft' | 'darueber' | 'grenze';
export interface Ring {
  id: SollId; name: string; soll: Soll; has: number; /** 0 bis 1 für den ersten Umlauf */ part: number; /** 0 bis 1 für den zweiten, dünnen Umlauf (nur Mindestziele) */ more: number;
  look: Look; /** Text im Ring, z. B. „1.100 von 1.500 ml“ */ text: string; /** Wort dazu – nie Farbe allein */ word: string; /** Woher das Soll kommt */ from: string;
}
const fromText = (x: Soll): string => (x.from === 'arzt' ? 'ärztlich festgelegt' : x.from === 'eigen' ? 'dein Ziel' : `Quelle: ${x.source!.name}`);
/**
 * Ein Ring. `days` = ein Tag oder ein Zeitraum (F5): Im Zeitraum zählt der Schnitt je Tag mit Eintrag (bzw. je 7 Tage bei einem Wochenwert),
 * damit leere Tage nichts „verfehlen“.
 */
export function ringOf(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, days: string[]): Ring | null {
  const x = sollOf(p, id); if (!x) return null;
  const k = kindOf(id); const one = days.length === 1;
  let has: number;
  if (one) has = amount(s, p, id, days[0]!, x.week);
  else if (x.week) has = (days.reduce((a, d) => a + amount(s, p, id, d, false), 0) / days.length) * 7;
  else { const l = days.map((d) => amount(s, p, id, d, false)).filter((n) => n > 0); has = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; }
  const ratio = has / x.v; const over = ratio > 1 + 1e-9;
  const per = x.week ? (one ? ' in 7 Tagen' : ' je 7 Tage im Schnitt') : one ? '' : ' im Schnitt';
  // F7: „1.100 von 1.500 ml“ – die Einheit nur einmal; Stunden und Minuten bleiben ausgeschrieben
  const a = k.show(has); const unit = ` ${k.unit}`; const text = `${id !== 'arbeit' && a.endsWith(unit) ? a.slice(0, -unit.length) : a} von ${k.show(x.v)}${per}`;
  let look: Look; let word: string;
  if (x.max) {
    look = over ? 'grenze' : 'unterwegs';
    word = !over ? '' : x.from === 'arzt' ? 'über deinem ärztlichen Wert' : id === 'arbeit' && has > 600 ? 'über der Höchstgrenze von 10 Stunden' : 'über dem Richtwert';
  } else { look = ratio >= 1 - 1e-9 ? (over ? 'darueber' : 'geschafft') : 'unterwegs'; word = ratio >= 1 - 1e-9 ? 'erreicht' : ''; }
  return { id, name: k.name, soll: x, has, part: Math.min(1, Math.max(0, ratio)), more: !x.max && over ? Math.min(1, ratio - 1) : 0, look, text, word, from: fromText(x) };
}
/** Die Ringe, die gezeigt werden: abschaltbar (F6), Standard nur bei benutztem Bereich, Mindestziele nur mit Wert */
export function ringsOf(s: Pick<D.State, 'foods'>, p: D.Profile, ids: SollId[], days: string[], today: string): Ring[] {
  if (p.soll?.off) return [];
  return ids.flatMap((id) => {
    const x = sollOf(p, id); if (!x) return [];
    if (x.from === 'standard' && !inUse(s, p, id, today)) return [];
    if (HABIT.includes(id) && !agreed(p)) return [];
    const r = ringOf(s, p, id, days); return r ? [r] : [];
  });
}
/** Für die Balken im Verlauf (F5): Mindestwert je Tag bzw. Grenze je Tag; Wochenwerte haben keine Tageslinie */
export function lineOf(p: D.Profile, id: SollId): { aim?: number; limit?: number } {
  if (p.soll?.off) return {};
  const x = sollOf(p, id); if (!x || x.week) return {};
  return x.max ? { limit: x.v } : { aim: x.v };
}
/** Warnfarbe abgeschaltet? Das Wort bleibt trotzdem (F6) */
export const calmOf = (p: D.Profile): boolean => !!p.soll?.calm;

/** Ärztlich festlegen, ändern oder zurücknehmen (F10) */
export function setArzt(p: D.Profile, id: SollId, a: Arzt | undefined): D.Profile {
  const arzt = { ...p.soll?.arzt }; if (a) arzt[id] = a; else delete arzt[id];
  const { arzt: _old, ...keep } = p.soll ?? {}; const soll = { ...keep, ...(Object.keys(arzt).length ? { arzt } : {}) };
  return { ...p, soll: Object.keys(soll).length ? soll : undefined };
}
export function setSwitch(p: D.Profile, key: 'off' | 'calm', on: boolean): D.Profile {
  const soll = { ...p.soll }; if (on) soll[key] = true; else delete soll[key];
  return { ...p, soll: Object.keys(soll).length ? soll : undefined };
}
