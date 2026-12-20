/**
 * A373 (Doc A372 „Farben zeigen, ob ich im Soll liege“, F1–F10): Ringe zum Soll. Reine Rechnung, kein Browser.
 * - Standard nur aus offizieller Quelle (F1): Trinken (DGE), Bewegung (WHO), Koffein (EFSA), Alkohol (DGE 2024), Arbeitszeit (ArbZG).
 *   Mahlzeiten, Ruhe und Workbooks haben keinen Standard, nur ein eigenes Tagesziel (`aims`).
 * - Reihenfolge: ärztlich festgelegt › eigenes Tagesziel › offizieller Standard (F10). Ärztlich geht immer vor, auch als Höchstwert.
 * - A374 (Enrico 18.12. 08:29 „die sollen aber überall zu sehen sein. Ich brauche das“): dazu Ballaststoffe, Salz, Eiweiß (DGE) und Schlaf (AASM/SRS).
 *   Kalorien und Gewicht nur ärztlich festgelegt (`ARZT_ONLY`), nie mit Standard oder eigenem Ziel – das bleibt bei Stufe 2 mit den Schutzregeln.
 * - Kein eigenes Soll für Kalorien, Gewicht oder Essensmenge (Stufe 2). Kein Rot, kein Lob, kein „noch … übrig“ bei Grenzen; vergangene Tage nie als verfehlt.
 * - Warnfarbe (Bernstein) nur über einer Grenze mit Quelle oder einer ärztlichen Grenze, immer mit Wort.
 * - Bericht und Arzttermin zeigen keine Ringe (F8). Die Ausnahmesituation in Stufe 2 muss `ringsOf` leer lassen.
 */
import { have } from './aims';
import * as D from './data';
import { type Source, SOURCES, alkWeek, koffDay, usesOf, young } from './habitRate';
import { agreed } from './habits';
import { type Arzt, type SollId, arztOf } from './sollData';
import { type Clash, clashOf, plusDays, praxisName, CLARIFY } from './meds';
import { isCalm } from './stats';
import { WORK_SOURCES, workDay } from './work';
import { de } from './units';
import * as MV from './move';
import { ALIGN_SOURCES, ENERGY_ON, ENERGY_SOURCE, type EnergySet, PROTEIN, aimOf, byEnergy, goalOf, inHalt } from './energy';

export type { SollId } from './sollData';
export const SOLL_SOURCES = {
  trinken: { name: 'DGE, 10 Regeln', url: 'https://www.dge.de/gesunde-ernaehrung/gut-essen-und-trinken/dge-ernaehrungskreis/getraenke/' },
  bewegung: { name: 'WHO 2020', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity' },
  ballast: { name: 'DGE, Referenzwert Ballaststoffe', url: 'https://www.dge.de/fileadmin/dok/gesunde-ernaehrung/faq/DGE-FAQ-Ballaststoffe-2021.pdf' },
  salz: { name: 'DGE, Orientierungswert Speisesalz', url: 'https://www.dge.de/fileadmin/dok/presse/meldungen/2011-2018/Speisesalz_FAQs.pdf' },
  eiweiss: { name: 'DGE, Referenzwerte Protein', url: 'https://www.dge.de/fileadmin/dok/presse/meldungen/2011-2018/DGE-Pressemeldung-aktuell-08-2017-Referenzwert-Protein.pdf' },
  kh: { name: 'DGE, Richtwerte Kohlenhydrate und Fett', url: 'https://www.dge.de/fileadmin/dok/wissenschaft/positionen/DGE-Positionspapier-Richtwerte-Energiezufuhr-KH-und-Fett.pdf' },
  schlaf: { name: 'AASM und SRS 2015', url: 'https://aasm.org/resources/pdf/adultsleepdurationconsensus.pdf' },
} satisfies Record<string, Source>;

export interface Std { v: number; week?: true; max?: true; source: Source; say: string }
/** Geprüft am 18.12.2026 (A373). Ändert sich eine Quelle, hier und in den Hilfetexten nachziehen. */
export const STANDARDS: Partial<Record<SollId, Std>> = {
  trinken: { v: 1500, source: SOLL_SOURCES.trinken, say: 'Rund 1,5 Liter am Tag empfiehlt die DGE gesunden Erwachsenen.' },
  bewegung: { v: 150, week: true, source: SOLL_SOURCES.bewegung, say: 'Mindestens 150 Minuten mäßige Bewegung in der Woche empfiehlt die WHO Erwachsenen.' },
  koff: { v: 400, max: true, source: SOURCES.koff, say: 'Bis 400 mg über den Tag verteilt gelten für gesunde Erwachsene als unbedenklich (EFSA).' },
  alk: { v: 27, week: true, max: true, source: SOURCES.alk, say: 'Unter 27 g reinem Alkohol in der Woche gilt das Risiko nach der DGE als gering, aber nicht als null.' },
  arbeit: { v: 480, max: true, source: WORK_SOURCES.law, say: 'Das Arbeitszeitgesetz erlaubt 8 Stunden am Werktag, mit Ausgleich bis 10.' },
  // A374, geprüft am 18.12.2026
  ballast: { v: 30, source: SOLL_SOURCES.ballast, say: 'Mindestens 30 g Ballaststoffe am Tag empfiehlt die DGE Erwachsenen.' },
  salz: { v: 6, max: true, source: SOLL_SOURCES.salz, say: 'Bis 6 g Speisesalz am Tag ist der Orientierungswert der DGE für Erwachsene.' },
  // A396 (Stufe 4, Doc A396 B4), geprüft am 19.12.2026
  kraft: { v: 2, week: true, source: MV.WHO_SOURCE, say: 'An mindestens 2 Tagen in der Woche Muskeln kräftigen empfiehlt die WHO Erwachsenen. Ab 65 Jahren dazu Übungen für Gleichgewicht und Kraft an 3 Tagen.' },
  schlaf: { v: 420, source: SOLL_SOURCES.schlaf, say: 'Erwachsene sollten regelmäßig 7 Stunden oder mehr schlafen (AASM und SRS, für 18 bis 60 Jahre).' },
};
/**
 * Eiweiß hängt vom Gewicht ab: 0,8 g je kg (19 bis unter 65), ab 65 Jahren 1,0 g je kg (DGE). Ohne Gewicht kein Standard.
 * A395 (Doc A395 G5/G6): beim Abnehmen 1,0 g je kg (ernaehrung.de), bei „Muskeln aufbauen“ 1,4 g je kg (ISSN) – jeweils mit eigener Quelle.
 */
export function eiweissStd(p: Pick<D.Profile, 'base'> & { energy?: EnergySet; soll?: D.Profile['soll'] }, year = new Date().getFullYear()): Std | null {
  const kg = p.base.weights.at(-1)?.kg; if (!kg) return null;
  const old = !!p.base.birthYear && year - p.base.birthYear >= 65; const per = old ? 1 : 0.8;
  const aim = ENERGY_ON && p.energy?.aim ? aimOf(p, D.dayKey(new Date())) : 'halten';
  const g = (x: number) => de(Math.round(kg * x));
  if (aim === 'muskel') return { v: Math.round(kg * PROTEIN.muskel), source: ALIGN_SOURCES.muskel, say: `Zum Muskelaufbau ${de(PROTEIN.muskel)} g Eiweiß je kg am Tag (ISSN: 1,4 bis 2,0 g für Trainierende, unterer Rand) – bei deinem letzten Gewicht (${de(kg)} kg) rund ${g(PROTEIN.muskel)} g.` };
  if (aim === 'ab' && PROTEIN.ab > per) return { v: Math.round(kg * PROTEIN.ab), source: ALIGN_SOURCES.ab, say: `Beim Abnehmen ${de(PROTEIN.ab)} g Eiweiß je kg am Tag, damit Muskeln bleiben (0,8 bis 1,0 g) – bei deinem letzten Gewicht (${de(kg)} kg) rund ${g(PROTEIN.ab)} g.` };
  return { v: Math.round(kg * per), source: SOLL_SOURCES.eiweiss, say: `${de(per)} g Eiweiß je kg Körpergewicht am Tag empfiehlt die DGE ${old ? 'ab 65 Jahren' : 'Erwachsenen bis 64'} – bei deinem letzten Gewicht (${de(kg)} kg) rund ${g(per)} g.` };
}
/**
 * A403 (Enrico 19.12. 19:50 „Wichtiger ist aber, dass dort auch Kohlenhydrate mit aufgeführt werden“): mehr als 50 % der Energie aus
 * Kohlenhydraten (D-A-CH-Richtwert, DGE; BfR ebenso, geprüft 19.12.2026), 4 kcal je g. Gerechnet aus dem Energieziel des Tages
 * (ärztlich › eigenes Ziel › Bedarf). Ohne Energieziel kein Standard – nie geraten. Die Ausnahmesituation leert die Ringe wie bei allen.
 */
export const KH_SHARE = 0.5;
export function khStd(p: D.Profile, day = D.dayKey(new Date())): Std | null {
  const e = sollOf(p, 'kcal', day); if (!e || e.max) return null;
  const v = Math.round((e.v * KH_SHARE) / 4);
  return { v, source: SOLL_SOURCES.kh, say: `Mehr als die Hälfte der Energie aus Kohlenhydraten empfehlen DGE und BfR Erwachsenen (4 kcal je g) – bei deinem Energieziel an diesem Tag (${de(Math.round(e.v))} kcal) mindestens rund ${de(v)} g.` };
}
/**
 * A407 (Enrico 20.12. „Ja, wie vorgeschlagen“): Fett als Grenze – etwa 30 % der Energie (D-A-CH-Richtwert, DGE-Positionspapier
 * Kohlenhydrate und Fett, geprüft 20.12.2026; bei hoher Aktivität bis 35 %), 9 kcal je g. „bis … g“ wie beim Salz, nie „noch … übrig“.
 * Ohne Energieziel kein Standard – nie geraten. Zucker bekommt keinen Ring.
 */
export const FETT_SHARE = 0.3;
export function fettStd(p: D.Profile, day = D.dayKey(new Date())): Std | null {
  const e = sollOf(p, 'kcal', day); if (!e || e.max) return null;
  const v = Math.round((e.v * FETT_SHARE) / 9);
  return { v, max: true, source: SOLL_SOURCES.kh, say: `Etwa 30 % der Energie aus Fett ist der Richtwert der DGE für Erwachsene (9 kcal je g, bei viel körperlicher Aktivität bis 35 %) – bei deinem Energieziel an diesem Tag (${de(Math.round(e.v))} kcal) bis rund ${de(v)} g.` };
}
/** Der Standard für ein Profil (beim Eiweiß abhängig vom Gewicht, bei Kohlenhydraten und Fett vom Energieziel des Tages) */
export const stdOf = (p: Pick<D.Profile, 'base'> & { energy?: EnergySet; soll?: D.Profile['soll'] }, id: SollId, day?: string): Std | null => (id === 'eiweiss' ? eiweissStd(p) : id === 'kh' ? khStd(p as D.Profile, day) : id === 'fett' ? fettStd(p as D.Profile, day) : STANDARDS[id] ?? null);
/** Nur ärztlich festlegbar: kein Standard, kein eigenes Ziel (Stufe 2) */
export const ARZT_ONLY: SollId[] = ENERGY_ON ? ['gewicht'] : ['kcal', 'gewicht']; // A393: Energie mit Stufe 2 (energy.ts)
const NUT: SollId[] = ['ballast', 'salz', 'eiweiss', 'kcal', 'kh', 'fett'];
export interface Kind { id: SollId; name: string; unit: string; show: (n: number) => string; /** Rasten fürs Eintippen beim ärztlichen Wert (nur Vorschlag) */ step: number; /** in Stunden gezeigt, gespeichert in Minuten */ clock?: true }
const min = (n: number) => `${de(Math.round(n))} Min.`;
export const KINDS: Kind[] = [
  { id: 'trinken', name: 'Trinken', unit: 'ml', show: (n) => `${de(Math.round(n))} ml`, step: 100 },
  { id: 'bewegung', name: 'Bewegung', unit: 'Min.', show: min, step: 5 },
  { id: 'essen', name: 'Mahlzeiten', unit: 'Mahlzeiten', show: (n) => de(Math.round(n * 10) / 10), step: 1 },
  { id: 'ruhe', name: 'Ruhe', unit: 'Min.', show: min, step: 5 },
  { id: 'books', name: 'Workbooks', unit: 'Einträge', show: (n) => de(Math.round(n * 10) / 10), step: 1 },
  { id: 'koff', name: 'Koffein', unit: 'mg', show: (n) => `${de(Math.round(n))} mg`, step: 10 },
  { id: 'alk', name: 'Alkohol', unit: 'g', show: (n) => `${de(Math.round(n))} g`, step: 1 },
  { id: 'arbeit', name: 'Arbeitszeit', unit: 'Min.', show: (n) => D.hours(Math.round(n)), step: 15, clock: true },
  { id: 'ballast', name: 'Ballaststoffe', unit: 'g', show: (n) => `${de(Math.round(n))} g`, step: 1 },
  { id: 'salz', name: 'Salz', unit: 'g', show: (n) => `${de(Math.round(n * 10) / 10)} g`, step: 0.5 },
  { id: 'eiweiss', name: 'Eiweiß', unit: 'g', show: (n) => `${de(Math.round(n))} g`, step: 5 },
  { id: 'kh', name: 'Kohlenhydrate', unit: 'g', show: (n) => `${de(Math.round(n))} g`, step: 10 },
  { id: 'fett', name: 'Fett', unit: 'g', show: (n) => `${de(Math.round(n))} g`, step: 5 },
  { id: 'schlaf', name: 'Schlaf', unit: 'Min.', show: (n) => D.hours(Math.round(n)), step: 15, clock: true },
  { id: 'kraft', name: 'Kräftigen', unit: 'Tage', show: (n) => (Math.round(n) === 1 ? '1 Tag' : `${de(Math.round(n))} Tage`), step: 1 },
  { id: 'strecke', name: 'Strecke', unit: 'km', show: (n) => `${de(Math.round(n * 10) / 10)} km`, step: 1 },
  { id: 'kcal', name: 'Energie', unit: 'kcal', show: (n) => `${de(Math.round(n))} kcal`, step: 50 },
  { id: 'gewicht', name: 'Gewicht', unit: 'kg', show: (n) => `${de(Math.round(n * 10) / 10)} kg`, step: 0.5 },
];
export const kindOf = (id: SollId): Kind => KINDS.find((k) => k.id === id)!;
const HABIT: SollId[] = ['koff', 'alk'];
const AIM: SollId[] = ['trinken', 'bewegung', 'essen', 'ruhe', 'books'];

export interface Soll { id: SollId; v: number; week: boolean; max: boolean; from: 'arzt' | 'eigen' | 'standard'; source?: Source; arzt?: Arzt }
/** Das gültige Soll, ohne zu fragen, ob es gezeigt wird */
export function sollOf(p: D.Profile, id: SollId, day = D.dayKey(new Date())): Soll | null {
  const a = arztOf(p, id); const std = ARZT_ONLY.includes(id) ? null : stdOf(p, id, day);
  // A393 (Doc A390 E5–E7): Energie je Tag aus Bedarf und Bewegung oder eigenem Ziel; ärztlich geht vor
  if (id === 'kcal' && !a) { const g = goalOf(p, day); return g ? { id, v: g.v, week: false, max: false, from: g.from, ...(g.from === 'standard' ? { source: ENERGY_SOURCE } : {}) } : null; }
  // Ärztlich gilt je Tag, außer der Standard zählt die Woche (Alkohol, Bewegung ohne eigenes Ziel): dann ebenso je Woche
  if (a) return { id, v: a.v, week: !!std?.week && !(id === 'bewegung' && p.aims?.bewegung), max: !!a.max, from: 'arzt', arzt: a };
  // A396 (Stufe 4, B5–B7): eigene Wochenziele, Kräftigen, Strecke, Schlafziel – nach ärztlich, vor dem Standard
  const mv = p.move;
  const wk = id === 'bewegung' || id === 'ruhe' ? mv?.week?.[id] : id === 'kraft' ? mv?.kraft : id === 'strecke' ? mv?.km : undefined;
  if (wk) return { id, v: wk, week: true, max: false, from: 'eigen' };
  if (id === 'schlaf' && mv?.schlaf) return { id, v: mv.schlaf, week: false, max: false, from: 'eigen' };
  const own = AIM.includes(id) ? p.aims?.[id as 'trinken'] : undefined;
  if (own) return { id, v: own, week: false, max: false, from: 'eigen' };
  if (!std) return null;
  if ((HABIT.includes(id) || id === 'arbeit' || NUT.includes(id) || id === 'schlaf' || id === 'kraft') && young(p)) return null; // gelten nur für Erwachsene
  if (id === 'schlaf' && p.base.birthYear && new Date().getFullYear() - p.base.birthYear > 60) return null; // AASM/SRS: 18 bis 60 Jahre
  return { id, v: std.v, week: !!std.week, max: !!std.max, from: 'standard', source: std.source };
}
/** Ab Werk an, sobald ein Ziel gesetzt ist oder der Bereich in den letzten 30 Tagen benutzt wurde (F6) */
export function inUse(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, today: string): boolean {
  const from = D.addDays(today, -29); const recent = (d: string) => d >= from && d <= today;
  if (HABIT.includes(id)) return agreed(p) && usesOf(s, p).some((x) => x.group === id && recent(x.day));
  if (id === 'arbeit') return (p.work ?? []).some((x) => !x.gone && recent(x.day));
  if (id === 'trinken') return p.entries.some((e) => e.cat === 'trinken' && recent(e.day));
  if (id === 'bewegung') return p.entries.some((e) => e.cat === 'bewegung' && !isCalm(e) && recent(e.day));
  if (NUT.includes(id)) return D.showsNumbers(p) && p.entries.some((e) => (e.cat === 'essen' || e.cat === 'trinken') && recent(e.day));
  if (id === 'schlaf') return p.entries.some((e) => !!e.sleep && recent(e.day));
  if (id === 'kraft') return MV.kraftUsed(p, from, today);
  return false;
}

/** Stand an einem Tag; bei `week` die 7 Tage bis einschließlich `day`. `who` (A396 B2): kräftige Minuten zählen doppelt (nur beim WHO-Standard) */
export function amount(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, day: string, week: boolean, who = false): number {
  const back = week ? Array.from({ length: 7 }, (_, i) => D.addDays(day, -i)) : [day];
  if (id === 'kraft') return back.filter((d) => MV.kraftOn(p, d)).length;
  if (id === 'strecke') return back.reduce((a, d) => a + MV.kmOn(p, d), 0);
  if (id === 'bewegung' && who) return back.reduce((a, d) => a + have(s, p, d, 'bewegung') + MV.vigMin(p, d), 0);
  if (id === 'koff') { const l = usesOf(s, p); return back.reduce((a, d) => a + koffDay(l, d).day, 0); }
  if (id === 'alk') { const l = usesOf(s, p); return week ? alkWeek(l, day).g : l.filter((x) => x.group === 'alk' && x.day === day).reduce((a, x) => a + (x.g ?? 0), 0); }
  if (id === 'arbeit') return back.reduce((a, d) => a + (workDay(p, d)?.worked ?? 0), 0);
  if (NUT.includes(id)) return back.reduce((a, d) => a + D.entriesOf(p, d).filter((e) => e.cat === 'essen' || e.cat === 'trinken').reduce((b, e) => b + (D.entryNutrients(s, e)[id as 'salz'] ?? 0), 0), 0);
  if (id === 'schlaf') return back.reduce((a, d) => a + D.entriesOf(p, d).filter((e) => e.sleep).reduce((b, e) => b + D.sleepMinutes(e.sleep!), 0), 0);
  if (id === 'gewicht') return weightUpTo(p, day) ?? 0;
  return back.reduce((a, d) => a + have(s, p, d, id as 'trinken'), 0);
}

/** Letztes Gewicht bis einschließlich `day` */
export const weightUpTo = (p: Pick<D.Profile, 'base'>, day: string): number | null => p.base.weights.filter((w) => w.day <= day).at(-1)?.kg ?? null;
export type Look = 'unterwegs' | 'geschafft' | 'darueber' | 'grenze';
export interface Ring {
  id: SollId; name: string; soll: Soll; has: number; /** 0 bis 1 für den ersten Umlauf */ part: number; /** 0 bis 1 für den zweiten, dünnen Umlauf (nur Mindestziele) */ more: number;
  look: Look; /** Text im Ring, z. B. „1.100 von 1.500 ml“ */ text: string; /** Wort dazu – nie Farbe allein */ word: string; /** Woher das Soll kommt */ from: string;
  /** A393 (E9): „soweit angegeben, 2 Einträge ohne Werte“ */ note?: string;
}
/** A393 (E9): Einträge unter Essen und Trinken ohne Energie – zählen nicht mit und werden genannt */
export function noValues(s: Pick<D.State, 'foods'>, p: D.Profile, days: string[]): number {
  return days.reduce((a, d) => a + D.entriesOf(p, d).filter((e) => (e.cat === 'essen' || e.cat === 'trinken') && D.entryNutrients(s, e).kcal == null).length, 0);
}
export const noValuesText = (n: number): string => (n ? `soweit angegeben, ${n === 1 ? '1 Eintrag' : `${de(n)} Einträge`} ohne Werte` : '');
const fromText = (x: Soll): string => (x.from === 'arzt' ? 'ärztlich festgelegt' : x.from === 'eigen' ? 'dein Ziel' : `Quelle: ${x.source!.name}`);
/**
 * Ein Ring. `days` = ein Tag oder ein Zeitraum (F5): Im Zeitraum zählt der Schnitt je Tag mit Eintrag (bzw. je 7 Tage bei einem Wochenwert),
 * damit leere Tage nichts „verfehlen“.
 */
export function ringOf(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, days: string[], today = D.dayKey(new Date())): Ring | null {
  let x = sollOf(p, id, days.at(-1)); if (!x) return null;
  const k = kindOf(id); const one = days.length === 1; const who = id === 'bewegung' && x.from === 'standard';
  // A397 (B9): Pausentage zählen nicht – ein eigenes oder Standard-Wochenziel wird für die übrigen Tage anteilig kleiner (ärztliche Werte bleiben)
  const canPause = x.from !== 'arzt' && !x.max && (MV.SERIES_IDS as readonly string[]).includes(id);
  const paused = one && x.week && canPause ? MV.pausedIn(p, days[0]!, D.addDays) : 0;
  // A398 (Selbstprüfung A397): im Zeitraum (Woche, Monat …) fallen Pausentage aus dem Schnitt – vorher zeigte der Überblick „30 von 150“ trotz Pause
  const offDays = !one && canPause ? days.filter((d) => MV.pausedOn(p, d)) : [];
  const useDays = offDays.length ? days.filter((d) => !offDays.includes(d)) : days;
  if (paused > 0 && paused < 7) { const v = (x.v * (7 - paused)) / 7; x = { ...x, v: id === 'kraft' ? Math.ceil(v - 1e-9) : id === 'strecke' ? Math.round(v * 10) / 10 : Math.round(v) }; }
  const pauseCount = paused || offDays.length;
  const pauseNote = pauseCount ? (paused >= 7 || (offDays.length && !useDays.length) ? 'Pause, zählt nicht' : `${pauseCount === 1 ? '1 Pausentag zählt' : `${pauseCount} Pausentage zählen`} nicht mit`) : one && !x.week && MV.pausedOn(p, days[0]!) ? 'Pause, zählt nicht' : '';
  let has: number;
  if (id === 'gewicht') { const w = weightUpTo(p, days.at(-1)!); if (w == null) return null; has = w; }
  else if (one) has = amount(s, p, id, days[0]!, x.week, who);
  else if (x.week) has = useDays.length ? (useDays.reduce((a, d) => a + amount(s, p, id, d, false, who), 0) / useDays.length) * 7 : 0;
  else { const l = useDays.map((d) => amount(s, p, id, d, false, who)).filter((n) => n > 0); has = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; }
  const kcal = id === 'kcal' && !x.max; // A393 (E8): Energie über dem Ziel voll und ruhig, ohne Wort; kein „übrig“
  if (kcal && !one && x.from !== 'arzt') { const l = days.filter((d) => amount(s, p, id, d, false) > 0).map((d) => sollOf(p, id, d)?.v ?? 0).filter((v) => v > 0); if (l.length) x = { ...x, v: l.reduce((a, b) => a + b, 0) / l.length }; }
  const ratio = has / x.v; const over = ratio > 1 + 1e-9;
  const per = id === 'gewicht' ? '' : x.week ? (one ? ' in 7 Tagen' : ' je 7 Tage im Schnitt') : one ? '' : ' im Schnitt';
  // F7: „1.100 von 1.500 ml“ – die Einheit nur einmal; Stunden und Minuten bleiben ausgeschrieben
  const a = k.show(has); const unit = ` ${k.unit}`; const text = id === 'kraft' ? `${de(Math.round(has * 10) / 10)} von ${de(x.v)} Tagen${per}` : id === 'gewicht' ? `${a}, ${x.max ? 'höchstens' : 'mindestens'} ${k.show(x.v)}` : `${!k.clock && a.endsWith(unit) ? a.slice(0, -unit.length) : a} von ${k.show(x.v)}${per}`;
  let look: Look; let word: string;
  if (x.max) {
    look = over ? 'grenze' : 'unterwegs';
    word = !over ? '' : x.from === 'arzt' ? 'über deinem ärztlichen Wert' : id === 'arbeit' && has > 600 ? 'über der Höchstgrenze von 10 Stunden' : 'über dem Richtwert';
  } else if (kcal) { look = 'unterwegs'; word = ''; }
  else { look = ratio >= 1 - 1e-9 ? (over ? 'darueber' : 'geschafft') : 'unterwegs'; word = ratio >= 1 - 1e-9 ? 'erreicht' : ''; }
  if (pauseNote && look === 'unterwegs') word = '';
  const note = [id === 'kcal' ? noValuesText(noValues(s, p, days)) : '', id === 'bewegung' ? moveNote(p, x, days) : '', pauseNote, seriesNote(s, p, id, today)].filter(Boolean).join(' · ');
  return { id, name: k.name, soll: x, has, part: Math.min(1, Math.max(0, ratio)), more: !x.max && over && id !== 'gewicht' && !kcal ? Math.min(1, ratio - 1) : 0, look, text: kcal && one && days[0] === today ? `bisher ${text}` : text, word, ...(note ? { note } : {}), from: x.from === 'arzt' ? [fromText(x), praxisName(p, x.arzt?.praxis)].filter(Boolean).join(', ') + (arztClash(x.arzt) ? `. ${CLARIFY}` : '') : fromText(x) };
}
/** A396 (B2, B3): kräftige Minuten beim WHO-Standard, Training ohne Dauer */
function moveNote(p: D.Profile, x: Soll, days: string[]): string {
  const back = x.week && days.length === 1 ? Array.from({ length: 7 }, (_, i) => D.addDays(days[0]!, -i)) : days;
  const vig = x.from === 'standard' ? back.reduce((a, d) => a + MV.vigMin(p, d), 0) : 0;
  const no = [...new Set(back.flatMap((d) => MV.trainNoMin(p, d)))];
  return [vig ? `davon ${de(vig)} Min. kräftig, zählen doppelt` : '', no.length ? `Training ohne Dauer zählt nicht mit` : ''].filter(Boolean).join(' · ');
}
/** A396 (B8, B9): Serie – Tage bzw. Wochen (Mo–So) in Folge erreicht. Heute und die laufende Woche brechen nie etwas, Pausen zählen nicht und brechen nichts. */
export function seriesOf(s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, today: string): { n: number; week: boolean } {
  const x = sollOf(p, id, today); if (!x || x.max || inHalt(p, today)) return { n: 0, week: false };
  const first = D.usedDays(p).at(-1); if (!first) return { n: 0, week: x.week };
  const who = id === 'bewegung' && x.from === 'standard';
  const ok = (d: string) => { const y = sollOf(p, id, d); return !!y && amount(s, p, id, d, x.week, who) >= y.v - 1e-9; };
  let n = 0;
  if (!x.week) {
    if (ok(today)) n++;
    for (let d = D.addDays(today, -1), i = 0; d >= first && i < 800; d = D.addDays(d, -1), i++) { if (ok(d)) n++; else if (!MV.pausedOn(p, d)) break; }
    return { n, week: false };
  }
  const sun = D.addDays(today, (7 - D.dayDate(today).getDay()) % 7); // Sonntag der laufenden Woche
  const mon = D.addDays(sun, -6); let now = 0; for (let d = mon; d <= today; d = D.addDays(d, 1)) now += amount(s, p, id, d, false, who);
  if (now >= x.v - 1e-9) n++; // die laufende Woche (Mo bis heute) zählt erst, wenn sie erreicht ist
  for (let e = D.addDays(sun, -7), i = 0; D.addDays(e, -6) >= D.addDays(first, -6) && i < 200; e = D.addDays(e, -7), i++) {
    if (ok(e)) n++; else if (!Array.from({ length: 7 }, (_, k) => D.addDays(e, -k)).some((d) => MV.pausedOn(p, d))) break;
  }
  return { n, week: true };
}
const seriesNote = (s: Pick<D.State, 'foods'>, p: D.Profile, id: SollId, today: string): string => ((MV.SERIES_IDS as readonly string[]).includes(id) && MV.seriesOn(p, id as MV.SeriesId) ? ((r) => MV.seriesText(r.n, r.week))(seriesOf(s, p, id, today)) : '');
/** Die Ringe, die gezeigt werden: abschaltbar (F6), Standard nur bei benutztem Bereich, Mindestziele nur mit Wert */
export function ringsOf(s: Pick<D.State, 'foods'>, p: D.Profile, ids: SollId[], days: string[], today: string): Ring[] {
  if (p.soll?.off || inHalt(p, today)) return []; // A393: Ausnahmesituation – keine Ringe
  return ids.flatMap((id) => {
    const x = sollOf(p, id, days.at(-1)); if (!x) return [];
    if (x.from === 'standard' && !inUse(s, p, id, today)) return [];
    if (HABIT.includes(id) && !agreed(p)) return [];
    const r = ringOf(s, p, id, days, today); return r ? [r] : [];
  });
}
/**
 * A374: Bereiche ohne Soll, für die man eines festlegen kann – der Ring erscheint dann als leerer Platzhalter
 * „Ziel festlegen“ (eigenes Tagesziel) bzw. „ärztlich festlegen“ (Gewicht). Kalorien bekommen keinen Platzhalter (Stufe 2).
 */
export const OPEN_IDS: SollId[] = ['ruhe', 'books', 'gewicht']; // A403: kein Platzhalter mehr für Mahlzeiten (Enrico 19.12. 19:50 „sagt gar nichts aus“), ein eigenes Ziel bleibt als Ring
export function openOf(p: D.Profile, ids: SollId[]): SollId[] {
  if (p.soll?.off || inHalt(p)) return [];
  // A393: Energie bekommt den Platzhalter nur als Tagesziel (Rad „Energie“) – er führt ins Fenster „Energieziel“
  return ids.filter((id) => (OPEN_IDS.includes(id) || (id === 'kcal' && byEnergy(p))) && !sollOf(p, id));
}
/** A393 (E5): Beim Rad „Energie“ steht die Energie anstelle der Mahlzeiten (Karte „Essen“, kleine Ringe oben) */
export const eatIds = (p: D.Profile): SollId[] => (byEnergy(p) ? ['kcal'] : ['essen']);
/** Für die Balken im Verlauf (F5): Mindestwert je Tag bzw. Grenze je Tag; Wochenwerte haben keine Tageslinie */
export function lineOf(p: D.Profile, id: SollId): { aim?: number; limit?: number } {
  if (p.soll?.off || inHalt(p)) return {};
  const x = sollOf(p, id); if (!x || x.week || (id === 'kcal' && x.from !== 'arzt')) return {}; // Energie ändert sich je Tag – Linie erst mit E11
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
/**
 * A375 (M11): Neue Angabe – etwa von einer anderen Praxis. Der bisherige Wert bleibt mit Datum und Praxis im Verlauf (bis zum Vortag),
 * der neue gilt ab `day`. Am selben Tag wird nur ersetzt (Korrektur).
 */
export function renewArzt(p: D.Profile, id: SollId, a: Arzt): D.Profile {
  const old = arztOf(p, id); if (!old || old.day >= a.day) return setArzt(p, id, { ...a, ...(old?.was ? { was: old.was } : {}) });
  const { was, clear: _c, ...prev } = old;
  return setArzt(p, id, { ...a, was: [...(was ?? []), { ...prev, until: plusDays(a.day, -1) }] });
}
/** Hat eine andere Praxis den Wert anders festgelegt? Dann stehen beide da, bis „Geklärt“ */
export const arztClash = (a: Arzt | undefined): Clash | null => (a ? clashOf(a, (x, y) => x.v !== y.v || !!x.max !== !!y.max) : null);
export function setSwitch(p: D.Profile, key: 'off' | 'calm', on: boolean): D.Profile {
  const soll = { ...p.soll }; if (on) soll[key] = true; else delete soll[key];
  return { ...p, soll: Object.keys(soll).length ? soll : undefined };
}

/**
 * A375 (Enrico 18.12. 09:04 „oben unter dem Header die Ringe für den Tag auch klein … Essen, trinken, Schlaf, Bewegung. Sollten Gewohnheiten zu
 * viel werden, werden diese auch mit angezeigt … ab 80%“): kleine Ringe für den Tag. Alkohol und Koffein nur ab 80 % ihrer Grenze.
 */
export const DAY_IDS: SollId[] = ['essen', 'trinken', 'schlaf', 'bewegung'];
export const HABIT_AT = 0.8;
export function dayRingsOf(s: Pick<D.State, 'foods'>, p: D.Profile, day: string, today: string): { rings: Ring[]; free: SollId[] } {
  const ids = DAY_IDS.flatMap((id) => (id === 'essen' ? eatIds(p) : [id]));
  const rings = ringsOf(s, p, [...ids, ...HABIT], [day], today).filter((r) => !HABIT.includes(r.id) || r.has / r.soll.v >= HABIT_AT - 1e-9);
  return { rings, free: openOf(p, ids) };
}
