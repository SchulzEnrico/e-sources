/**
 * A353 (F-282): Datenmodell von ES-zen – reine Funktionen, kein Browser. Alles ist unveränderlich (neuer Stand je Schritt).
 * Profile sind getrennt (P1); eigene Produkte (`foods`) gelten für alle Profile auf diesem Gerät (N8).
 */
import { cleanCode } from './barcode';
import { type Body, type Vital, cleanBody, cleanVitals, mergeVitals } from './vitals';
import { parseProfile } from '../../../src/workspace/profile';
import { type Book, NO_RULES, type Page, type Rule, type Rules, adopt, cleanBooks, cleanPages, cleanRules } from './books';
import { cleanAims } from './aims';
import { type SollSet, cleanSoll } from './sollData';
import { type PinSet, cleanPin } from './pin';
import { type MedArea, type Praxis, type Rat, cleanMeds, cleanPraxen, cleanRats, putOnce } from './meds';
import { addOnces } from './medSame';
import { type MindArea, cleanMind } from './mind';
import { type OftenSet, cleanOften } from './often';
import { type GoodArea, cleanGood } from './good';
import { type FriendArea, cleanFriends } from './friends';
import { CONSENT, type Habit, type HabitSet, cleanHabits, cleanSet, takeHabits } from './habits';
import { type Extra, cleanExtra, sumExtras } from './extras';
import { type Shift, cleanWork, mergeWork } from './work';
import { type Tips, cleanTips } from './tips';
import { type Night, cleanNight } from './night';
import { type TrainArea, cleanTrain, mergeTrain } from './training';
import { type EnergySet, cleanEnergy, inHalt } from './energy';
import { type MoveSet, cleanMove } from './move';
import { POOL, type PoolItem, poolById } from './pool';
import rawValues from './poolValues.json';
import type { Part as CalcPart } from './nutriTable';
import { BLS_SHORT, blsById, isBls } from './bls';
import { richtOf } from './richt';
import { type Cat, UNITS, type Val, de, qty } from './units';

export const NUTRIENTS = [
  ['kcal', 'Energie', 'kcal'], ['fett', 'Fett', 'g'], ['gesf', 'davon gesättigte Fettsäuren', 'g'], ['kh', 'Kohlenhydrate', 'g'],
  ['zucker', 'davon Zucker', 'g'], ['ballast', 'Ballaststoffe', 'g'], ['eiweiss', 'Eiweiß', 'g'], ['salz', 'Salz', 'g'],
] as const;
export type NutrientId = (typeof NUTRIENTS)[number][0];
export type Nutrients = Partial<Record<NutrientId, Val>>;

/** Eigenes Produkt (N1b/N3): Werte je 100 g bzw. 100 ml, jedes Feld darf fehlen */
export interface Food { id: string; name: string; cat: 'essen' | 'trinken'; base: 'g' | 'ml'; per100?: Nutrients; /** Vitamine, Spurenelemente, eigene Felder – je 100 g bzw. ml */ extra?: Extra[]; portion?: { unit: string; amount: number }; /** so stand es auf der Packung: Werte je Portion (gespeichert sind sie immer je 100) */ by?: 'portion'; /** Gewicht der Einheit unbekannt: gezählt wird nur in ihr, `amount` ist dann rechnerisch 100 */ noSize?: true; /** Gericht oder Mischung (N4): Werte kommen aus den Zutaten, `per100` ist nur der Stand beim Speichern für ältere Fassungen */ dish?: Dish; /** A371 (N2): Strichcode, 8 oder 13 Ziffern – zum Wiederfinden */ code?: string; /** Werte stammen aus Open Food Facts (vor dem Speichern geprüft) */ from?: 'off'; /** A377: Alkoholgehalt in % vol laut Packung, `lt` = „<“ (z. B. alkoholfrei < 0,5); geht vor der Schätzung aus dem Namen */ vol?: Val; /** A378: als geteilte Kachel empfangen am (Tag) – Kopie ohne Verbindung zum Absender */ shared?: string; /** A409 (Doc A409 K5): Hersteller oder Marke, freiwillig */ maker?: string; /** A409 (K3): durch eine neue Fassung ersetzt – bleibt nur für alte Einträge, steht in keiner Liste */ next?: string; /** A419 (Enrico 20.12. 15:44 „Rezepte sollen natürlich auch gespeichert werden können. Mit Zubereitung usw“): Zubereitung eines Gerichts, ohne Längengrenze */ steps?: string; created: number; changed?: number }
/** Kachel eines Profils; `ref` = Lebensmittel aus dem Pool oder eigenes Produkt */
export interface Tile { id: string; cat: Cat; name: string; units: string[]; ref?: string; /** angepasst: g bzw. ml je Einheit */ per?: Record<string, number>; /** A379: frühere Produkte dieser Kachel (Austauschen) – damit Menge und Einheit vom letzten Mal bleiben */ was?: string[]; /** A409 (Doc A409 K1/K2): Vorgabe der Kachel – geht vor „wie letztes Mal“ */ use?: TileUse }
/** A409 (K1/K2/K7): Einheit, Menge, „Dazu“ und Anstrengung, wie sie beim Antippen vorgeschlagen werden */
export interface TileUse { unit: string; amount: number; adds?: Add[]; effort?: number }
/** `part` = Anteil in Prozent am ganzen Getränk (Getränk in Getränk), sonst eigene Menge */
export interface Add { name: string; ref?: string; part?: number; amount?: number; unit?: string; /** A420: selbst gewogen – g für 1 Einheit; geht vor dem Richtgewicht */ per?: number }
/**
 * A369 (N4): Zutaten, jede mit eigener Menge, und wie viele Portionen (Teller, Gläser …) daraus werden. Steht am Gericht und als Abschrift an
 * jedem Eintrag: Ändert sich das Rezept, bleibt an alten Tagen stehen, was wirklich drin war. Zutaten sind nie selbst Gerichte.
 */
export interface Dish { parts: Add[]; makes: number }
/** Anteile fürs Rad (in Prozent) – in Worten, wie man es einschenkt */
export const PARTS: [number, string][] = [[5, 'ein kleiner Schuss'], [10, 'ein Schuss'], [25, 'ein Viertel'], [33, 'ein Drittel'], [40, 'knapp die Hälfte'], [50, 'die Hälfte'], [67, 'zwei Drittel'], [75, 'drei Viertel']];
export const partName = (part: number): string => PARTS.find(([p]) => p === part)?.[1] ?? `${part} %`;
const DATIVE: Record<string, string> = { 'ein kleiner Schuss': 'einem kleinen Schuss', 'die Hälfte': 'der Hälfte', 'knapp die Hälfte': 'knapp der Hälfte', 'zwei Drittel': 'zwei Dritteln', 'drei Viertel': 'drei Vierteln' };
/** Anteil in ml, auf 5 gerundet – nur mit bekannter Gesamtmenge */
export const partMl = (part: number, total: number | null | undefined): string => (total ? `etwa ${Math.max(5, Math.round((total * part) / 500) * 5)} ml` : '');
export const addText = (a: Add, total?: number | null): string => (a.part !== undefined ? `${DATIVE[partName(a.part)] ?? partName(a.part).replace(/^ein /, 'einem ')} ${a.name}${total ? ` (${partMl(a.part, total)})` : ''}` : `${a.name} (${qty(a.amount, a.unit ?? '')})`);
export const addsText = (l: Add[], total?: number | null): string => `mit ${l.map((a) => addText(a, total)).join(' und ')}`;
export interface Sleep { to: string; up: string; how?: string; /** A503: Antworten, mehrere zugleich – der Text steht zusätzlich in `Entry.how` */ was?: string[]; /** so oft zur Toilette */ wc?: number; /** nachts wach (Uhrzeiten aus „Noch Nacht“) */ woke?: string[] }
export interface Entry {
  id: string; day: string; cat: Cat; name: string; unit: string; amount: number | null; time: string;
  /** Tageszeit in Worten statt Uhrzeit (aus dem Prototyp) und ihre Sortierung */
  label?: string; sort?: string;
  /** „Dazu“: Chips mit Dip, Brot mit Butter, Kaffee mit Hafermilch */
  adds?: Add[];
  /** Gericht: was an diesem Tag drin war */
  dish?: Dish;
  /** g bzw. ml je Einheit, wenn die Kachel angepasst ist (z. B. große Tasse) */
  per?: number;
  how?: string; effort?: number; note?: string; ref?: string; sleep?: Sleep; created: number; changed?: number;
}
export interface Weight { day: string; kg: number }
export interface Base { birthYear?: number; height?: number; weights: Weight[]; sex?: 'w' | 'm'; activity?: ActivityId }
/**
 * Alltagsaktivität in fünf Stufen nach den PAL-Werten der DGE (Physical Activity Level). `pal` ist die untere Grenze der
 * Spanne und wird erst mit den Zielen (Stufe 2) benutzt. Ohne Sport – der zählt über die Einträge unter „Bewegung“.
 */
export const ACTIVITY = [
  { id: 'ruhend', name: 'Fast nur sitzen oder liegen', hint: 'z. B. krank, bettlägerig oder kaum unterwegs', pal: 1.2 },
  { id: 'sitzend', name: 'Überwiegend sitzen', hint: 'z. B. Büro oder Kurs am Schreibtisch, kurze Wege', pal: 1.4 },
  { id: 'gemischt', name: 'Sitzen, dazwischen gehen und stehen', hint: 'z. B. Schreibtisch und Termine, Labor, viel mit dem Auto unterwegs', pal: 1.6 },
  { id: 'stehend', name: 'Überwiegend gehen und stehen', hint: 'z. B. Verkauf, Pflege, Gastronomie, Handwerk, Haushalt mit Kindern', pal: 1.8 },
  { id: 'schwer', name: 'Körperlich schwere Arbeit', hint: 'z. B. Bau, Landwirtschaft, Umzüge', pal: 2.0 },
] as const;
export type ActivityId = (typeof ACTIVITY)[number]['id'];
/** Avatar wie in E-Sources: Kennfarbe (fest oder gemischt) oder Bild */
export interface Kenn { color?: number; hex?: string; photo?: string }
export interface Profile {
  id: string; name: string; kenn: Kenn; accent: string; /** angelegt, bevor es den Avatar gab */ plain?: true; created: number; base: Base; tiles: Tile[]; entries: Entry[];
  /** Kurznotiz je Tag (M3) */
  notes: Record<string, string>;
  /** Nährwerte zeigen – seit A357 ab Werk an (Enrico 17.12.: „immer … direkt mit angezeigt“), im Profil abschaltbar */
  numbers?: boolean;
  /** A355: Momente und Workbooks (W1–W8) */
  books: Book[]; pages: Page[]; rules: Rules;
  /** Kennungen der übernommenen Dateien – jede wird nur einmal übernommen */
  got?: string[];
  /** Weg der Meldungen in den verbundenen Ordner (post.ts) – wandert im Abgleich mit, nie in eine Datei */
  post?: Post;
  /** Körperwerte und ihre Einstellungen (vitals.ts) */
  vitals?: Vital[]; body?: Body;
  /** Arbeit und Erholung (work.ts); abgeschaltete und gelesene Hinweise (tips.ts) */
  work?: Shift[]; tips?: Tips;
  /** Gewohnheiten samt Einwilligung (habits.ts) */
  habits?: Habit[]; habitSet?: HabitSet;
  /** Tagesziele (aims.ts) – nur selbst gewählte Mindestziele */
  aims?: Partial<Record<'essen' | 'trinken' | 'bewegung' | 'ruhe' | 'books', number>>;
  /** A373: Ringe zum Soll – ärztlich Festgelegtes und die zwei Schalter (sollData.ts) */
  soll?: SollSet;
  /** A374 (W7): PIN nur für Workbooks – Prüfwert oder Vermerk „abgeschaltet“ (pin.ts) */
  pin?: PinSet;
  /** A375 (Doc A374, M1–M11): Medikamente mit eigener Einwilligung, „Meine Praxen“, Empfehlungen ohne Zahl (meds.ts) */
  meds?: MedArea; praxen?: Praxis[]; rats?: Rat[];
  /** A421 (Doc A420b): Fragebögen zur mentalen Gesundheit mit eigener Einwilligung (mind.ts) – nie in `outFile` oder `shareOf` */
  mind?: MindArea;
  /** A381 (Doc A380 GT1–GT9): „Was mir guttut“ ohne Mittel – Mittel stehen in `meds` (good.ts) */
  good?: GoodArea;
  /** A383 (Doc A382 D1): Freunde mit Briefkasten (friends.ts) – Schlüssel je Freundschaft; wandert im Abgleich mit, nie in eine Datei oder den Ordner */
  friends?: FriendArea;
  /** A391 (Doc A390 P1–P11): Trainingspläne und Trainings (training.ts) – eigenes Feld, nie unter `entries` */
  train?: TrainArea;
  /** A392 (Doc A390 E1–E12): Energieziel – Anzeige, eigenes Ziel, Schwangerschaft, Ausnahmesituation (energy.ts). Nie in Datei oder Ordner */
  energy?: EnergySet;
  /** A503: die laufende oder letzte Nacht (night.ts) – im Abgleich ja, nie in einer Datei */
  night?: Night;
  /** A396 (Stufe 4, Doc A396 B4–B9): Wochenziele, Kräftigen, Strecke, Schlafziel, Serien, Pause (move.ts). Nie in den Ordner */
  move?: MoveSet;
  /** A425 (Doc A424b O1–O12): „Oft genutzt“ – angeheftete und ausgeblendete Kacheln (often.ts). Abgleich und Datei ja, nie in den Ordner, geteilte Kacheln oder Berichte */
  often?: OftenSet;
  /** A441 (Enrico 21.12. 11:29 „mach, dass man sie nicht mehr anwählen kann“): aus der Auswahl genommene Kennungen (tidy.ts) – die Einträge selbst bleiben lesbar */
  off?: string[];
  /** A355: letzte Einstellung im Überblick – Zeitraum und abgewählte bzw. zusätzlich gewählte Kategorien */
  view?: { span?: string; from?: string; to?: string; on?: string[]; off?: string[] };
}
/** Steht im Profil: wohin Meldungen gehen. `on: false` = Ordner getrennt oder abgewählt, das Gist bleibt für später */
export interface Post { gist: string; on: boolean; /** Gerät mit dem Ordner */ by: string; changed: number }
export const cleanPost = (x: unknown): Post | undefined => { const p = x as Partial<Post> | null; return p && typeof p === 'object' && typeof p.gist === 'string' && /^[\w-]{1,80}$/.test(p.gist) ? { gist: p.gist, on: p.on === true, by: typeof p.by === 'string' ? p.by : '', changed: Number(p.changed) || 0 } : undefined; };
/** Zuletzt Gelöschtes aus den Workbooks: Eintrag, ganzes Workbook mit Einträgen oder Regel */
export interface Bin { profile: string; name: string; book?: Book; at?: number; pages?: Page[]; rule?: Rule; ruleAt?: number }
export type Look = 'auto' | 'light' | 'dark';
export interface State { v: 1; active: string | null; profiles: Profile[]; foods: Food[]; look: Look; changed: number; trash?: { profile: string; entry: Entry }; bin?: Bin }

export const EMPTY: State = { v: 1, active: null, profiles: [], foods: [], look: 'dark', changed: 0 };
export const ACCENT_DEFAULT = '#e4522c'; // Rot des Portfolios
export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------------------------------------------------------------- Tage und Uhrzeiten (Ortszeit)
const p2 = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date): string => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
/** 12 Uhr mittags – so verschiebt die Zeitumstellung keinen Tag */
export const dayDate = (k: string): Date => { const [a, b, c] = k.split('-').map(Number) as [number, number, number]; return new Date(a, b - 1, c, 12); };
export const addDays = (k: string, n: number): string => { const d = dayDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const clock = (d: Date): string => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export function dayName(k: string, today: string, long = true): string {
  if (k === today) return 'Heute';
  if (k === addDays(today, -1)) return 'Gestern';
  return dayDate(k).toLocaleDateString('de-DE', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'numeric' });
}
/** A401: mitten im Satz – „heute“/„gestern“ klein, sonst der Tag („Training gestern“, „zuletzt Do., 17.12.“) */
export const dayLower = (k: string, today: string, long = false): string => (k === today ? 'heute' : k === addDays(today, -1) ? 'gestern' : dayName(k, today, long));
/** A401: „heute“, „gestern“ oder „am Freitag, 18. Dezember“ – nie „am Gestern“ */
export const dayAt = (k: string, today: string, long = true): string => (k === today || k === addDays(today, -1) ? dayLower(k, today) : `am ${dayName(k, today, long)}`);
/** Schlafdauer in Minuten; über Mitternacht hinweg */
export function sleepMinutes(s: Sleep): number {
  const m = (t: string) => { const [h, n] = t.split(':').map(Number) as [number, number]; return h * 60 + n; };
  return (m(s.up) - m(s.to) + 1440) % 1440;
}
export const hours = (min: number): string => `${Math.floor(min / 60)} Std.${min % 60 ? ` ${min % 60} Min.` : ''}`;

// ---------------------------------------------------------------- Lesen
export const activeProfile = (s: State): Profile | null => s.profiles.find((p) => p.id === s.active) ?? null;
/** Nach Uhrzeit; ohne Uhrzeit ans Ende, bei Gleichstand wie angelegt */
const BY_DAY = new WeakMap<Entry[], { n: number; m: Map<string, Entry[]> }>();
/** A446: Einträge nach Tagen, einmal je Stand gerechnet – der Überblick fragt im Jahr Tausende Male danach. Die Listen nie verändern. */
export function onDay(p: Pick<Profile, 'entries'>, day: string): readonly Entry[] {
  let k = BY_DAY.get(p.entries);
  if (!k || k.n !== p.entries.length) { const m = new Map<string, Entry[]>(); for (const e of p.entries) { const l = m.get(e.day); if (l) l.push(e); else m.set(e.day, [e]); } k = { n: p.entries.length, m }; BY_DAY.set(p.entries, k); }
  return k.m.get(day) ?? [];
}
export const entriesOf = (p: Profile, day: string): Entry[] =>
  [...onDay(p, day)].sort((a, b) => (a.time || a.sort || '99').localeCompare(b.time || b.sort || '99') || a.created - b.created);
/** Letzter Eintrag derselben Kachel – seine Menge und Einheit werden vorgeschlagen (F1) */
/**
 * Letzter Eintrag zu einer Kachel – für Menge und Einheit beim nächsten Mal. A379 (Enrico 18.12. 13:59 „dass er sich das merkt und nicht
 * immer auf Tasse zurück springt … Das Ding soll meine Gewohnheiten unterstützen“): über die Kennung des Produkts (auch frühere, `was`),
 * nicht nur über den Namen – sonst geht die Gewohnheit beim Umbenennen oder Austauschen verloren. Einträge ohne Kennung zählen über den Namen.
 */
export function lastOf(p: Profile, tile: Pick<Tile, 'name' | 'cat' | 'ref' | 'was'>): Entry | null {
  const refs = new Set([...(tile.ref ? [tile.ref] : []), ...(tile.was ?? [])]);
  let last: Entry | null = null;
  for (const e of p.entries) if (e.cat === tile.cat && (e.ref ? refs.has(e.ref) || (!refs.size && e.name === tile.name) : e.name === tile.name) && e.amount != null && (!last || e.created > last.created)) last = e;
  return last;
}
/** Gleiche Kombination: dieselben Zutaten, egal in welcher Reihenfolge und Menge */
const mixKey = (l: Add[]): string => l.map((a) => (a.ref ?? a.name).toLocaleLowerCase('de')).sort().join('|');
/** Genau dieselbe Kombination, auch in der Menge – dann ist der Knopf gedrückt */
export const sameMix = (a: Add[], b: Add[]): boolean => { const k = (l: Add[]) => l.map((x) => [x.ref ?? x.name, x.part ?? '', x.amount ?? '', x.unit ?? ''].join('~')).sort().join('|'); return k(a) === k(b); };
/**
 * A503 (Enrico 24.12. 17:59 „die letzte Kombination soll immer angezeigt werden … dann wie gehabt eine Liste von Vorschlägen, wie es schonmal
 * gemischt wurde“): womit diese Kachel eingetragen wurde, das Neueste zuerst, jede Kombination einmal mit ihrer letzten Menge. Leere Liste = pur.
 * `but` = der Eintrag, der gerade geändert wird.
 */
export function mixesOf(p: Profile, tile: Pick<Tile, 'name' | 'cat' | 'ref' | 'was'>, but?: string, max = 6): Add[][] {
  const refs = new Set([...(tile.ref ? [tile.ref] : []), ...(tile.was ?? [])]); const seen = new Set<string>(); const out: Add[][] = [];
  const mine = p.entries.filter((e) => e.id !== but && e.cat === tile.cat && (e.ref ? refs.has(e.ref) || (!refs.size && e.name === tile.name) : e.name === tile.name)).sort((a, b) => b.created - a.created);
  for (const e of mine) { const l = e.adds ?? []; const k = mixKey(l); if (seen.has(k)) continue; seen.add(k); out.push(l); if (out.length >= max) break; }
  return out;
}
/** A379: Wie viel davon zuletzt unter „Dazu“ oder als Zutat eines Eintrags – Einheit und Menge bzw. Anteil fürs nächste Mal */
export function lastAdd(p: Profile, ref: string): Add | null {
  let best: Add | null = null; let at = -1;
  for (const e of p.entries) {
    if (e.created <= at) continue;
    const a = [...(e.adds ?? []), ...(e.dish?.parts ?? [])].find((x) => x.ref === ref);
    if (a) { best = a; at = e.created; }
  }
  return best;
}
/** Tage mit Einträgen oder Kurznotiz, neueste zuerst */
export const usedDays = (p: Profile): string[] => [...new Set([...p.entries.map((e) => e.day), ...p.pages.filter((x) => !x.undated).map((x) => x.day), ...(p.vitals ?? []).map((v) => v.day), ...(p.habits ?? []).map((v) => v.day), ...(p.work ?? []).filter((v) => !v.gone).map((v) => v.day), ...(p.train?.sessions ?? []).filter((v) => !v.gone).map((v) => v.day), ...Object.keys(p.notes).filter((d) => p.notes[d]?.trim())])].sort().reverse();

// ---------------------------------------------------------------- Ändern
const now = () => Date.now();
const touch = (s: State, part: Partial<State>): State => ({ ...s, ...part, changed: now() });
export const editProfile = (s: State, id: string, f: (p: Profile) => Profile): State => touch(s, { profiles: s.profiles.map((p) => (p.id === id ? f(p) : p)) });
/** A396 (Selbstprüfung): Frage vor dem Löschen zählt Tage mit irgendeinem Eintrag – auch Gewicht, Körperwerte, Training (vorher nur `entries`, „mit 0 Einträgen“ trotz Gewicht und Training) */
/** A403: auch der Bereich Medikamente (einmal genommen, Einnahmen nach Plan) zählt mit – sonst stünde „löschen?“ ohne Tage, obwohl dort etwas eingetragen ist */
export const dropDays = (p: Profile): number => new Set([...usedDays(p), ...p.base.weights.map((w) => w.day), ...[...(p.meds?.once ?? []), ...(p.meds?.takes ?? [])].filter((x) => !x.gone).map((x) => x.day)]).size;
export const dropText = (p: Profile): string => { const n = dropDays(p); return n ? `„${p.name}“ mit Einträgen an ${n} ${n === 1 ? 'Tag' : 'Tagen'} löschen?` : `„${p.name}“ löschen?`; };
export function addProfile(s: State, name: string, face: { kenn: Kenn; accent: string }, tiles: Tile[] = [], base: Base = { weights: [] }): State {
  const p: Profile = { id: newId(), name: name.trim(), ...face, created: now(), base, tiles, entries: [], notes: {}, books: [], pages: [], rules: NO_RULES };
  return touch(s, { profiles: [...s.profiles, p], active: p.id });
}
export function removeProfile(s: State, id: string): State {
  const profiles = s.profiles.filter((p) => p.id !== id);
  return touch(s, { profiles, active: s.active === id ? (profiles[0]?.id ?? null) : s.active, ...(s.trash?.profile === id ? { trash: undefined } : {}), ...(s.bin?.profile === id ? { bin: undefined } : {}) });
}
export const putEntry = (s: State, pid: string, e: Entry): State =>
  editProfile(s, pid, (p) => ({ ...p, entries: p.entries.some((x) => x.id === e.id) ? p.entries.map((x) => (x.id === e.id ? { ...e, changed: now() } : x)) : [...p.entries, e] }));
/** Löschen merkt sich den letzten Eintrag – „Rückgängig“ geht am Ort (2 s) und später über das Menü */
export function dropEntry(s: State, pid: string, id: string): State {
  const e = s.profiles.find((p) => p.id === pid)?.entries.find((x) => x.id === id);
  if (!e) return s;
  return { ...editProfile(s, pid, (p) => ({ ...p, entries: p.entries.filter((x) => x.id !== id) })), trash: { profile: pid, entry: e } };
}
export function undoDrop(s: State): State {
  const t = s.trash;
  if (!t || !s.profiles.some((p) => p.id === t.profile)) return s;
  return { ...putEntry(s, t.profile, t.entry), trash: undefined };
}
/** A355: aus den Workbooks löschen – alles liegt zusammen im Korb und kommt genau so zurück */
export function dropPage(s: State, pid: string, id: string): State {
  const p = s.profiles.find((x) => x.id === pid); const page = p?.pages.find((x) => x.id === id);
  if (!p || !page) return s;
  return { ...editProfile(s, pid, (x) => ({ ...x, pages: x.pages.filter((y) => y.id !== id) })), bin: { profile: pid, name: `Eintrag „${p.books.find((b) => b.id === page.book)?.name ?? ''}“`, pages: [page] } };
}
export function dropBook(s: State, pid: string, id: string): State {
  const p = s.profiles.find((x) => x.id === pid); const at = p?.books.findIndex((x) => x.id === id) ?? -1;
  if (!p || at < 0) return s;
  return { ...editProfile(s, pid, (x) => ({ ...x, books: x.books.filter((b) => b.id !== id), pages: x.pages.filter((y) => y.book !== id) })), bin: { profile: pid, name: `Workbook „${p.books[at]!.name}“`, book: p.books[at]!, at, pages: p.pages.filter((y) => y.book === id) } };
}
export function dropRule(s: State, pid: string, id: string): State {
  const list = s.profiles.find((x) => x.id === pid)?.rules.list ?? []; const ruleAt = list.findIndex((r) => r.id === id);
  if (ruleAt < 0) return s;
  return { ...editProfile(s, pid, (x) => ({ ...x, rules: { ...x.rules, list: x.rules.list.filter((r) => r.id !== id) } })), bin: { profile: pid, name: 'Regel', rule: list[ruleAt]!, ruleAt } };
}
export function undoBin(s: State): State {
  const b = s.bin;
  if (!b || !s.profiles.some((p) => p.id === b.profile)) return s;
  const put = <T extends { id: string }>(l: T[], x: T | undefined, at = l.length) => (!x || l.some((y) => y.id === x.id) ? l : [...l.slice(0, at), x, ...l.slice(at)]);
  return { ...editProfile(s, b.profile, (p) => ({ ...p, books: put(p.books, b.book, b.at), pages: (b.pages ?? []).reduce((l, x) => put(l, x), p.pages), rules: { ...p.rules, list: put(p.rules.list, b.rule, b.ruleAt) } })), bin: undefined };
}
export const tileFromPool = (i: PoolItem): Tile => ({ id: newId(), cat: i.cat, name: i.name, units: i.units, ref: i.id });
export const foodUnits = (f: Food): string[] => (f.dish && f.portion ? [f.portion.unit] : [...(f.portion ? [f.portion.unit] : []), ...(f.portion && f.noSize ? [] : [f.base])]);
export const tileFromFood = (f: Food): Tile => ({ id: newId(), cat: f.cat, name: f.name, units: foodUnits(f), ref: f.id });
export const sameTile = (a: Tile, b: { name: string; cat: Cat }): boolean => a.cat === b.cat && a.name === b.name;
export const addTile = (s: State, pid: string, t: Tile): State => editProfile(s, pid, (p) => (p.tiles.some((x) => sameTile(x, t)) ? p : { ...p, tiles: [...p.tiles, t] }));
export const removeTile = (s: State, pid: string, id: string): State => editProfile(s, pid, (p) => ({ ...p, tiles: p.tiles.filter((t) => t.id !== id) }));
/** Kachel innerhalb ihres Bereichs verschieben (F3) */
export function moveTile(s: State, pid: string, id: string, dir: -1 | 1): State {
  return editProfile(s, pid, (p) => {
    const t = p.tiles.find((x) => x.id === id);
    if (!t) return p;
    const mine = p.tiles.filter((x) => x.cat === t.cat);
    const other = mine[mine.indexOf(t) + dir];
    if (!other) return p;
    return { ...p, tiles: p.tiles.map((x) => (x === t ? other : x === other ? t : x)) };
  });
}
/** Eigenes Produkt anlegen oder ändern; Kacheln, die darauf zeigen, ziehen mit */
export function putFood(s: State, f: Food): State {
  const foods = s.foods.some((x) => x.id === f.id) ? s.foods.map((x) => (x.id === f.id ? { ...f, changed: now() } : x)) : [...s.foods, f];
  return touch(s, { foods, profiles: s.profiles.map((p) => ({ ...p, tiles: p.tiles.map((t) => (t.ref === f.id ? { ...t, name: f.name, cat: f.cat, units: foodUnits(f) } : t)) })) });
}
export function setWeight(b: Base, day: string, kg: number | null): Base {
  const rest = b.weights.filter((w) => w.day !== day);
  return { ...b, weights: kg == null ? rest : [...rest, { day, kg }].sort((x, y) => x.day.localeCompare(y.day)) };
}

// ---------------------------------------------------------------- Nährwerte
/** Werte je 100 g/ml und Gewicht je Einheit zu einer Kachel bzw. einem Eintrag */
/** A393: In der Ausnahmesituation (energy.ts `inHalt`) sind Nährwerte immer aus – keine Kalorien, keine Hinweise zu Zucker und Fett */
export const showsNumbers = (p: Pick<Profile, 'numbers'> & { base?: Profile['base']; energy?: EnergySet }): boolean => p.numbers !== false && !(p.base && inHalt({ base: p.base, energy: p.energy }));
/** poolValues.json: Name → [Eintrag in der Schweizer Nährwertdatenbank, Werte in der Reihenfolge von NUTRIENTS]; „<0.5“ = unter */
const poolValues = new Map(Object.entries(rawValues as Record<string, (string | number)[]>).map(([name, [src, ...v]]) => [name, {
  src: String(src),
  per100: Object.fromEntries(NUTRIENTS.map(([id], i) => [id, typeof v[i] === 'string' ? { v: Number(v[i].slice(1)), lt: true } : { v: v[i] }])) as Nutrients,
}]));
export const SOURCE = 'Schweizer Nährwertdatenbank, Version 7.1 (BLV)';
export const sourceOf = (ref: string | undefined): string => { const p = poolById(ref); if (!p) { const b = blsById(ref); return b ? `${BLS_SHORT}: ${b.name}` : ''; } return poolValues.get(MIXED[p.name]?.base ?? p.name)?.src ?? ''; };
/**
 * Fertige Mischungen aus der Liste: gerechnet wird mit dem, was drin ist. `base` ist das Getränk, `add` kommt als Anteil dazu und
 * ist beim ersten Eintragen vorgeschlagen. Ohne Anteil gibt es keine Nährwerte – die Milch macht hier fast alles aus.
 */
const MIXED: Record<string, { base: string; add: string; part: number }> = {
  'Kaffee mit Milch': { base: 'Kaffee, schwarz', add: 'Milch 3,5 %', part: 10 },
  'Kaffee mit Hafermilch': { base: 'Kaffee, schwarz', add: 'Hafermilch', part: 10 },
  Milchkaffee: { base: 'Kaffee, schwarz', add: 'Milch 3,5 %', part: 50 },
};
export const mixedOf = (ref: string | undefined): Add[] | null => { const m = MIXED[poolById(ref)?.name ?? '']; const add = m && POOL.find((p) => p.name === m.add); return m && add ? [{ name: add.name, ref: add.id, part: m.part }] : null; };
/** Mischung, bei der noch nicht steht, wie viel drin ist */
export const mixOpen = (e: { ref?: string; adds?: Add[] }): boolean => !!mixedOf(e.ref) && !e.adds?.some((a) => a.part !== undefined || a.unit === 'ml');
interface Info { per100?: Nutrients; extra?: Extra[]; /** kJ je 100, wenn die Quelle ihn nennt (BLS) */ kj?: number; gram: (unit: string) => number | null }
/** Eigenes Produkt oder Lebensmittel aus der Liste, ohne in Gerichte hineinzusehen */
function plainInfo(s: Pick<State, 'foods'>, ref: string | undefined): Info | null {
  const f = s.foods.find((x) => x.id === ref);
  if (f) return { per100: f.per100, extra: f.extra, gram: (u) => (u === f.base ? (f.noSize ? null : 1) : f.portion?.unit === u ? f.portion.amount : null) };
  const p = poolById(ref);
  if (!p?.base) { const b = blsById(ref); return b ? { per100: b.per100, ...(b.extra ? { extra: b.extra } : {}), ...(b.kj !== undefined ? { kj: b.kj } : {}), gram: (u) => (u === b.base ? 1 : (richtOf(ref, u)?.g ?? null)) } : null; }
  return { per100: poolValues.get(MIXED[p.name]?.base ?? p.name)?.per100, gram: (u) => (u === p.base ? 1 : (p.per[u] ?? null)) };
}
const catOf = (s: Pick<State, 'foods'>, ref: string | undefined): Cat | undefined => s.foods.find((f) => f.id === ref)?.cat ?? poolCat(ref);
/** Liste oder BLS (A419) */
export const poolCat = (ref: string | undefined): Cat | undefined => poolById(ref)?.cat ?? blsById(ref)?.cat;
const weighPart = (s: Pick<State, 'foods'>, a: Add): number | null => { const g = a.per && a.unit !== 'g' && a.unit !== 'ml' ? a.per : plainInfo(s, a.ref)?.gram(a.unit ?? ''); return g == null || a.amount === undefined ? null : g * a.amount; };
/** Eine Portion: beim Getränk die ml aller Getränke darin, beim Essen rechnerisch 100 – gekocht wiegt es anders als die Zutaten roh */
export function dishSize(s: Pick<State, 'foods'>, d: Dish, cat: Cat): number | null {
  if (cat !== 'trinken') return 100;
  const ml = d.parts.filter((a) => catOf(s, a.ref) === 'trinken').reduce((x, a) => x + (weighPart(s, a) ?? 0), 0);
  return ml > 0 ? ml / d.makes : null;
}
export interface Piece { /** nur bei Zutaten und „Dazu“ */ name?: string; ref?: string; /** Zutat, die selbst ein Getränk ist */ wet?: boolean; per100?: Nutrients; extra?: Extra[]; grams: number | null }
/** `times` = wie viele Portionen; null = Menge offen */
const dishPieces = (s: Pick<State, 'foods'>, d: Dish, times: number | null): Piece[] => d.parts.map((a) => { const i = plainInfo(s, a.ref); const g = weighPart(s, a); return { name: a.name, ref: a.ref, wet: catOf(s, a.ref) === 'trinken', per100: i?.per100, extra: i?.extra, grams: g === null || times === null ? null : (g * times) / d.makes }; });
export function foodInfo(s: Pick<State, 'foods'>, ref: string | undefined): Info | null {
  const f = s.foods.find((x) => x.id === ref);
  if (!f?.dish) return plainInfo(s, ref);
  const size = dishSize(s, f.dish, f.cat); const one = dishPieces(s, f.dish, 1); const k = 100 / (size ?? 100); const sum = sumNutrients(one);
  return { per100: Object.fromEntries(Object.entries(sum).map(([id, v]) => [id, { v: v * k }])) as Nutrients, extra: sumExtras(one).map((x) => ({ id: x.id, name: x.name, unit: x.unit, val: { v: x.v * k } })), gram: (u) => (u === 'g' || u === 'ml' ? null : size) };
}
/** Zutaten, deren Werte oder Gewicht fehlen – dann gibt es keine Summe, und das wird gesagt */
export const dishGaps = (s: Pick<State, 'foods'>, d: Dish): string[] => dishPieces(s, d, 1).filter((x) => x.grams === null || !x.per100?.kcal).map((x) => x.name!);
export const dishNutrients = (s: Pick<State, 'foods'>, d: Dish, times: number) => sumNutrients(dishPieces(s, d, times));
/** A419: Zeigt irgendetwas im Gerät auf den BLS? Dann lädt die App ihn gleich, damit Summen stimmen */
export const usesBlsIn = (s: Pick<State, 'foods' | 'profiles'>): boolean => {
  const adds = (l: Add[] | undefined) => !!l?.some((a) => isBls(a.ref));
  return s.foods.some((f) => adds(f.dish?.parts)) || s.profiles.some((p) => p.tiles.some((t) => isBls(t.ref) || adds(t.use?.adds)) || p.entries.some((e) => isBls(e.ref) || adds(e.adds) || adds(e.dish?.parts)));
};
/** A419 (Doc A418): Zutaten für „Nährwerte berechnen“ – Gewicht und Werte ungerundet, `kj` nur, wenn die Quelle ihn nennt */
export const calcParts = (s: Pick<State, 'foods'>, adds: Add[]): CalcPart[] => adds.map((a) => { const i = plainInfo(s, a.ref); const approx = !a.per && !!richtOf(a.ref, a.unit); return { name: a.name, grams: weighPart(s, a), ...(i?.per100 ? { per100: i.per100 } : {}), ...(i?.kj !== undefined ? { kj: i.kj } : {}), ...(approx ? { approx: `${a.name} (1 ${UNITS[a.unit!]?.one ?? ''} etwa ${de(richtOf(a.ref, a.unit)!.g)} g)` } : {}) }; });
/** A420: zuletzt selbst gewogenes Gewicht dieser Zutat in dieser Einheit – aus Einträgen (neueste zuerst), dann aus eigenen Gerichten */
export function lastPer(s: Pick<State, 'foods'>, p: Profile | null | undefined, ref: string | undefined, unit: string): number | undefined {
  if (!ref) return undefined;
  let best: number | undefined; let at = -1;
  for (const e of p?.entries ?? []) { if (e.created <= at) continue; const a = [...(e.adds ?? []), ...(e.dish?.parts ?? [])].find((x) => x.ref === ref && x.unit === unit && x.per) ?? (e.ref === ref && e.unit === unit && e.per ? { per: e.per } : undefined); /* A423: auch der Eintrag selbst */ if (a) { best = a.per; at = e.created; } }
  return best ?? s.foods.flatMap((f) => f.dish?.parts ?? []).find((x) => x.ref === ref && x.unit === unit && x.per)?.per;
}
/** „aus Kartoffeln, Steak und Bohnen“ – Namen ohne Mengen, die gelten fürs ganze Gericht */
export const dishText = (d: Dish): string => { const l = d.parts.map((a) => a.name); return `aus ${l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`}`; };
/** Gericht zum Speichern. Größe und Werte stehen dabei, damit auch eine ältere Fassung auf einem anderen Gerät damit rechnen kann. */
export function dishFood(s: Pick<State, 'foods'>, x: { id: string; name: string; cat: 'essen' | 'trinken'; unit: string; dish: Dish; created: number; shared?: string; steps?: string }): Food {
  const { unit, ...rest } = x; const eat = x.cat === 'essen';
  const f: Food = { ...rest, base: eat ? 'g' : 'ml', portion: { unit, amount: Math.round((dishSize(s, x.dish, x.cat) ?? 100) * 10) / 10 }, ...(eat ? { by: 'portion' as const, noSize: true as const } : {}) };
  const per100 = foodInfo({ foods: [...s.foods.filter((y) => y.id !== x.id), f] }, x.id)?.per100;
  return { ...f, ...(per100 && Object.keys(per100).length ? { per100 } : {}) };
}
/** Wert je Portion ↔ je 100 g bzw. ml. Zurück auf drei Stellen gerundet steht wieder da, was getippt wurde. */
export const toPer100 = (x: Val, grams: number): Val => ({ ...x, v: (x.v * 100) / grams });
export const fromPer100 = (x: Val, grams: number): Val => ({ ...x, v: +((x.v * grams) / 100).toFixed(3) });
/** Nährwerte einer Menge; „unter“-Werte zählen als 0, fehlende bleiben weg (nicht 0) */
export function nutrientsOf(per100: Nutrients | undefined, grams: number | null): Partial<Record<NutrientId, number>> {
  const out: Partial<Record<NutrientId, number>> = {};
  if (!per100 || grams == null) return out;
  for (const [id] of NUTRIENTS) { const x = per100[id]; if (x) out[id] = Math.round((x.lt ? 0 : x.v) * grams) / 100; }
  return out;
}

/** Summe mit allem „Dazu“. Fehlt ein Wert bei einem Teil, bleibt er weg – lieber keine Zahl als eine zu niedrige. */
export function sumNutrients(parts: { per100?: Nutrients; grams: number | null }[]): Partial<Record<NutrientId, number>> {
  const each = parts.map((p) => nutrientsOf(p.per100, p.grams));
  return Object.fromEntries(NUTRIENTS.flatMap(([id]) => (each.length && each.every((e) => e[id] !== undefined) ? [[id, Math.round(each.reduce((a, e) => a + e[id]!, 0) * 100) / 100]] : [])));
}
/** Hauptteil und „Dazu“ mit Gewicht: ein Anteil geht vom Getränk ab, eine eigene Menge kommt hinzu */
export function partsOf(s: Pick<State, 'foods'>, ref: string | undefined, grams: number | null, adds: Add[], own?: { dish?: Dish; cat?: Cat }): Piece[] {
  // Ein Gericht zerfällt in seine Zutaten – so stimmen auch freier Zucker, Alkohol und „unter“-Werte
  const open = (id: string | undefined, g: number | null, d?: Dish, cat?: Cat): Piece[] | null => { const f = s.foods.find((x) => x.id === id); const dish = d ?? f?.dish; if (!dish) return null; const size = dishSize(s, dish, f?.cat ?? cat ?? 'essen'); return dishPieces(s, dish, g === null || !size ? null : g / size); };
  const left = adds.reduce((a, x) => a - (x.part ?? 0), 100); const rest = grams == null ? null : (grams * Math.max(0, left)) / 100;
  return [
    ...(open(ref, rest, own?.dish, own?.cat) ?? [{ per100: mixOpen({ ref, adds }) ? undefined : foodInfo(s, ref)?.per100, extra: foodInfo(s, ref)?.extra, grams: rest }]),
    ...adds.flatMap((a): Piece[] => { const i = foodInfo(s, a.ref); const g = a.part !== undefined ? (grams == null ? null : (grams * a.part) / 100) : (i?.gram(a.unit ?? '') ?? null); const all = a.part !== undefined || g == null ? g : g * (a.amount ?? 0); return open(a.ref, all) ?? [{ name: a.name, ref: a.ref, per100: i?.per100, extra: i?.extra, grams: all }]; }),
  ];
}
/** g bzw. ml eines Eintrags; null, wenn die Größe der Einheit nicht bekannt ist */
export function gramsOf(s: Pick<State, 'foods'>, e: Pick<Entry, 'ref' | 'unit' | 'amount' | 'per'> & { dish?: Dish; cat?: Cat }): number | null {
  if (e.amount == null) return null;
  const f = s.foods.find((x) => x.id === e.ref); const dish = e.dish ?? f?.dish;
  if (dish) { const size = dishSize(s, dish, f?.cat ?? e.cat ?? 'essen'); return size === null ? null : size * e.amount; }
  const u = (e.unit === 'g' || e.unit === 'ml') && !f?.noSize ? 1 : (e.per ?? foodInfo(s, e.ref)?.gram(e.unit));
  return u == null ? null : u * e.amount;
}
export const entryExtras = (s: Pick<State, 'foods'>, e: Entry) => sumExtras(partsOf(s, e.ref, gramsOf(s, e), e.adds ?? [], e));
export const entryNutrients = (s: Pick<State, 'foods'>, e: Entry) => sumNutrients(partsOf(s, e.ref, gramsOf(s, e), e.adds ?? [], e));
/** Kurz für Listen: „105 kcal · Fett 2 g · Kohlenhydrate 8,5 g · Eiweiß 1 g“ */
export const shortNutrients = (n: Partial<Record<NutrientId, number>>): string =>
  ([['kcal', '', 'kcal'], ['fett', 'Fett ', 'g'], ['kh', 'Kohlenhydrate ', 'g'], ['eiweiss', 'Eiweiß ', 'g']] as const).flatMap(([id, w, u]) => { const v = n[id]; return v === undefined ? [] : [`${w}${de(u === 'kcal' || v >= 10 ? Math.round(v) : Math.round(v * 10) / 10)} ${u}`.replace(/ /g, '\u00a0')]; }).join(' · '); // Zahl und Einheit bleiben in einer Zeile
/** Zeile in der Auswahl; leer, wenn es keine Werte gibt */
export function per100Text(s: Pick<State, 'foods'>, ref: string): string {
  const own = s.foods.find((f) => f.id === ref);
  const base = own?.base ?? poolById(ref)?.base ?? blsById(ref)?.base;
  const t = base ? shortNutrients(sumNutrients(partsOf(s, ref, 100, mixedOf(ref) ?? []))) : '';
  return t ? `je ${own?.noSize && own.portion ? `1 ${UNITS[own.portion.unit]?.one ?? 'Portion'}` : `100 ${base}`}: ${t}` : '';
}
/**
 * A379 (Enrico 18.12. 13:55 „eine neue Hafermilch, die ich schon angelegt habe … wieder die alte Hafermilch drin“): Kachel gegen ein eigenes
 * Produkt austauschen – an derselben Stelle. Die alte Kennung wandert nach `was`, alte Einträge bleiben unverändert. Hat das Produkt schon
 * eine eigene Kachel, geht diese weg (sonst stünde es doppelt da).
 */
export const swapTile = (s: State, pid: string, id: string, f: Food): State => editProfile(s, pid, (p) => ({
  ...p,
  tiles: p.tiles.filter((t) => t.id === id || t.ref !== f.id).map((t) => {
    if (t.id !== id || t.ref === f.id) return t;
    const { per: _per, was: _was, ...rest } = t;
    const was = [...new Set([...(t.ref ? [t.ref] : []), ...(t.was ?? [])])].filter((r) => r !== f.id).slice(0, 8);
    return { ...rest, name: f.name, cat: f.cat, units: foodUnits(f), ref: f.id, ...(was.length ? { was } : {}) };
  }),
}));
export const editTile = (s: State, pid: string, t: Tile): State => editProfile(s, pid, (p) => ({ ...p, tiles: p.tiles.map((x) => (x.id === t.id ? t : x)) }));

// ---------------------------------------------------------------- A409 (Doc A409, Enrico 20.12. 07:46 „Bauen wir nach deinem Vorschlag. mach es intuitiv“)
/** Werte, mit denen Einträge gerechnet werden. Ändern sie sich bei einem Produkt mit Einträgen, entsteht eine neue Fassung (K3) */
const VALUE_KEYS = ['base', 'per100', 'extra', 'portion', 'by', 'noSize', 'vol'] as const; // Gerichte nicht: jeder Eintrag hat seine Abschrift der Zutaten
export const valuesOf = (f: Food): string => JSON.stringify(VALUE_KEYS.map((k) => f[k] ?? null));
/** Alles, was man an einem Produkt ändern kann – zum Vergleich für „Änderungen übernehmen“ */
export const sameFood = (a: Food, b: Food): boolean => valuesOf(a) === valuesOf(b) && a.name === b.name && (a.code ?? '') === (b.code ?? '') && (a.maker ?? '') === (b.maker ?? '') && (a.from ?? '') === (b.from ?? '');
/** Steht das Produkt in einem Eintrag – direkt, unter „Dazu“ oder als Zutat? */
export const foodUsed = (s: Pick<State, 'profiles'>, id: string): boolean => s.profiles.some((p) => p.entries.some((e) => e.ref === id || (e.adds ?? []).some((a) => a.ref === id) || (e.dish?.parts ?? []).some((a) => a.ref === id)));
/** Produkte für Listen und Suche – ersetzte Fassungen bleiben nur für alte Einträge */
/** A441: `p` mitgeben, wo jemand auswählt – dann fehlt, was beim Glattziehen aus der Auswahl ging */
export const shownFoods = (s: Pick<State, 'foods'>): Food[] => s.foods.filter((f) => !f.next);
/**
 * K3: Produkt ändern, ohne alte Tage umzuschreiben. Ändern sich Werte eines Produkts, das schon in Einträgen steht, entsteht eine neue
 * Fassung mit neuer Kennung: Kacheln zeigen auf sie (alte Kennung in `was`, „wie letztes Mal“ bleibt), Gerichte nehmen sie als Zutat,
 * der Strichcode wandert mit. Die alte Fassung bleibt mit `next` für alte Einträge stehen. Nur Name, Strichcode oder Hersteller: Korrektur.
 */
export function reviseFood(s: State, f: Food): { state: State; id: string; fresh: boolean } {
  const old = s.foods.find((x) => x.id === f.id);
  if (!old || valuesOf(old) === valuesOf(f) || !foodUsed(s, f.id)) return { state: putFood(s, f), id: f.id, fresh: false };
  const id = newId(); const at = now();
  const { changed: _c, next: _n, ...rest } = f;
  const fresh: Food = { ...rest, id, created: at };
  const { code: _code, ...kept } = old;
  const swap = (a: Add): Add => (a.ref === old.id ? { ...a, ref: id } : a);
  const foods = [...s.foods.map((x) => (x.id === old.id ? { ...kept, next: id, changed: at } : x.dish?.parts.some((a) => a.ref === old.id) ? { ...x, dish: { ...x.dish, parts: x.dish.parts.map(swap) }, changed: at } : x)), fresh];
  const profiles = s.profiles.map((p) => ({ ...p, tiles: p.tiles.map((t) => {
    if (t.ref !== old.id) return t;
    const was = [...new Set([old.id, ...(t.was ?? [])])].slice(0, 8);
    return { ...t, name: fresh.name, cat: fresh.cat, units: foodUnits(fresh), ref: id, was, ...(t.use?.adds ? { use: { ...t.use, adds: t.use.adds.map(swap) } } : {}) };
  }) }));
  return { state: touch(s, { foods, profiles }), id, fresh: true };
}
/** K1/K2: Vorgabe einer Kachel setzen (ohne Einträge zu berühren) */
export const setTileUse = (s: State, pid: string, id: string, use: TileUse): State => editProfile(s, pid, (p) => ({ ...p, tiles: p.tiles.map((t) => (t.id === id ? { ...t, use } : t)) }));
export const sameUse = (a: TileUse | undefined, b: TileUse | undefined): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/**
 * K4: Kachel aus der Liste als Vorlage für ein eigenes Produkt – Name, Werte je 100 und die Größe der Einheit aus der Liste.
 * Gespeichert wird erst mit „Änderungen übernehmen“; dann tauscht die Kachel an ihrer Stelle aus (`swapTile`).
 */
export function poolSeed(s: Pick<State, 'foods'>, t: Tile): Food | null {
  const item = poolById(t.ref); if (!item?.base || (item.cat !== 'essen' && item.cat !== 'trinken')) return null;
  const i = foodInfo(s, t.ref);
  const unit = t.units.find((u) => u !== item.base && (t.per?.[u] ?? item.per[u]));
  return { id: newId(), name: t.name, cat: item.cat, base: item.base, created: now(), ...(i?.per100 && Object.keys(i.per100).length ? { per100: i.per100 } : {}), ...(i?.extra?.length ? { extra: i.extra } : {}), ...(unit ? { portion: { unit, amount: t.per?.[unit] ?? item.per[unit]! } } : {}) };
}
/** Gelöschte Kachel an ihre alte Stelle zurück */
export const insertTile = (s: State, pid: string, t: Tile, at: number): State => editProfile(s, pid, (p) => (p.tiles.some((x) => sameTile(x, t)) ? p : { ...p, tiles: [...p.tiles.slice(0, at), t, ...p.tiles.slice(at)] }));

// ---------------------------------------------------------------- Datei (P2, N9)
export interface ZenFile { app: 'es-zen'; v: 1; saved: string; profile: Profile; foods: Food[]; /** nur Einträge für das offene Profil, z. B. aus „Mein Tag“ (Ü1) */ into?: true }
export const fileOf = (s: State, p: Profile, at = new Date()): ZenFile => {
  const refs = new Set([...p.tiles.map((t) => t.ref), ...p.entries.map((e) => e.ref), ...p.entries.flatMap((e) => [...(e.adds ?? []), ...(e.dish?.parts ?? [])].map((a) => a.ref))]);
  for (const f of s.foods) if (refs.has(f.id)) for (const a of f.dish?.parts ?? []) refs.add(a.ref); // Zutaten müssen mit, sonst fehlen drüben die Werte
  return { app: 'es-zen', v: 1, saved: at.toISOString(), profile: { ...p, post: undefined, friends: undefined, night: undefined }, foods: s.foods.filter((f) => refs.has(f.id)) };
};
export const fileName = (p: Profile, at = new Date()): string => `ES-zen_${p.name.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'Profil'}_${dayKey(at)}.json`;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown): string => (typeof x === 'string' ? x : '');
const CAT_IDS = ['essen', 'trinken', 'bewegung', 'befinden'];
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isTime = (x: unknown): x is string => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);

const cleanAdds = (x: unknown): Add[] | undefined => { const l = (Array.isArray(x) ? x : []).filter((a) => isObj(a) && str(a.name) && (a.part === undefined ? typeof a.amount === 'number' && str(a.unit) : Number(a.part) > 0 && Number(a.part) < 100)).map((a) => { const { per, ...rest } = a as Add & { per?: unknown }; return (typeof per === 'number' && per > 0 && per <= 10000 ? { ...rest, per } : rest) as Add; }); return l.length ? l : undefined; }; // A420: `per` nur als Zahl über 0
export const cleanDish = (x: unknown): Dish | undefined => { const parts = isObj(x) ? cleanAdds(x.parts)?.filter((a) => a.part === undefined && a.amount! > 0) : undefined; const n = isObj(x) ? Number(x.makes) : 0; return parts?.length ? { parts, makes: n > 0 && Number.isFinite(n) ? n : 1 } : undefined; };
/** A503: Antworten zum Schlaf nur als Text, Anzahl nur als Zahl */
const cleanSleep = (x: Record<string, unknown>): Sleep => { const { was, wc, woke, ...rest } = x; const w = Array.isArray(was) ? was.filter((t): t is string => typeof t === 'string' && !!t.trim()) : []; const k = Array.isArray(woke) ? woke.filter(isTime) : []; const n = Number(wc); return { ...(rest as unknown as Sleep), ...(w.length ? { was: w } : {}), ...(Number.isInteger(n) && n > 1 && n <= 20 ? { wc: n } : {}), ...(k.length ? { woke: k } : {}) }; };
const cleanKenn = (x: unknown): Kenn => { const k = parseProfile(x); return { color: k?.color ?? 5, ...(k?.hex ? { hex: k.hex } : {}), ...(k?.photo ? { photo: k.photo } : {}) }; };
/** Profil aus Datei oder Speicher prüfen: Unlesbares fällt weg, nichts stürzt ab */
export function cleanProfile(x: unknown): Profile | null {
  if (!isObj(x) || !str(x.id) || !str(x.name)) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : []);
  const base = isObj(x.base) ? x.base : {}; const habitSet = cleanSet(x.habitSet);
  return {
    ...(x as unknown as Profile),
    kenn: cleanKenn(x.kenn),
    accent: /^#[0-9a-f]{6}$/i.test(str(x.accent)) ? str(x.accent).toLowerCase() : ACCENT_DEFAULT,
    plain: isObj(x.kenn) ? undefined : true,
    created: Number(x.created) || now(),
    // „wenig/mittel/viel“ aus den ersten Stunden fällt weg: war uneindeutig, wird nicht geraten
    base: { ...(base as unknown as Base), activity: ACTIVITY.find((a) => a.id === base.activity)?.id, weights: list(base.weights).filter((w) => isDay(w.day) && Number.isFinite(w.kg)) as unknown as Weight[] },
    tiles: list(x.tiles).filter((t) => str(t.id) && str(t.name) && CAT_IDS.includes(str(t.cat)) && Array.isArray(t.units) && t.units.length > 0) as unknown as Tile[],
    entries: list(x.entries).filter((e) => str(e.id) && isDay(e.day) && CAT_IDS.includes(str(e.cat)) && str(e.name)
      && (e.sleep === undefined || (isObj(e.sleep) && isTime(e.sleep.to) && isTime(e.sleep.up))))
      .map((e) => ({ ...e, adds: cleanAdds(e.adds), ...(e.dish === undefined ? {} : { dish: cleanDish(e.dish) }), ...(isObj(e.sleep) ? { sleep: cleanSleep(e.sleep) } : {}), per: Number(e.per) > 0 ? Number(e.per) : undefined, unit: str(e.unit), amount: typeof e.amount === 'number' ? e.amount : null, time: isTime(e.time) ? e.time : '', created: Number(e.created) || 0 })) as unknown as Entry[],
    aims: cleanAims(x.aims), soll: cleanSoll(x.soll, habitSet?.ok?.v === CONSENT), vitals: cleanVitals(x.vitals), body: cleanBody(x.body), work: cleanWork(x.work), tips: cleanTips(x.tips), habitSet, habits: cleanHabits(x.habits, habitSet),
    post: cleanPost(x.post), pin: cleanPin(x.pin), meds: cleanMeds(x.meds), mind: cleanMind(x.mind), praxen: cleanPraxen(x.praxen), rats: cleanRats(x.rats), good: cleanGood(x.good), friends: cleanFriends(x.friends), train: cleanTrain(x.train), energy: cleanEnergy(x.energy), move: cleanMove(x.move), often: cleanOften(x.often), night: cleanNight(x.night),
    off: Array.isArray(x.off) && x.off.length ? [...new Set(x.off.filter((g): g is string => typeof g === 'string' && !!g))].slice(-500) : undefined,
    got: Array.isArray(x.got) ? x.got.filter((g): g is string => typeof g === 'string') : undefined,
    books: cleanBooks(x.books), pages: cleanPages(x.pages), rules: cleanRules(x.rules), view: isObj(x.view) ? (x.view as Profile['view']) : undefined,
    notes: isObj(x.notes) ? (Object.fromEntries(Object.entries(x.notes).filter(([k, v]) => isDay(k) && typeof v === 'string')) as Record<string, string>) : {},
  };
}
export const cleanFoods = (x: unknown): Food[] => (Array.isArray(x) ? (x.filter((f) => isObj(f) && str(f.id) && str(f.name) && (f.base === 'g' || f.base === 'ml')) as Food[]).map((f) => { const { code, from, vol: _vol, shared, maker, next, steps, ...g } = f; const c = typeof code === 'string' ? cleanCode(code) : null; return { ...g, ...(f.extra === undefined ? {} : { extra: cleanExtra(f.extra) }), ...(f.dish === undefined ? {} : { dish: cleanDish(f.dish) }), ...(c && !f.dish ? { code: c } : {}), ...(from === 'off' ? { from } : {}), ...(isDay(shared) ? { shared } : {}), ...(typeof maker === 'string' && maker.trim() ? { maker: maker.trim().slice(0, 120) } : {}), ...(typeof next === 'string' && next ? { next } : {}), ...(f.dish && typeof steps === 'string' && steps.trim() ? { steps } : {}), ...cleanVol(f.vol) }; }) : []);
/** A377: Alkohol in % vol – nur 0 bis 100, sonst weg */
const cleanVol = (x: unknown): { vol?: Val } => { if (!isObj(x) || typeof x.v !== 'number' || !Number.isFinite(x.v) || x.v < 0 || x.v > 100) return {}; return { vol: { v: x.v, ...(x.lt === true ? { lt: true as const } : {}) } }; };
/** A371: eigenes Produkt mit diesem Strichcode (Gerichte haben keinen) */
export const foodByCode = (s: Pick<State, 'foods'>, code: string, but?: string): Food | undefined => s.foods.find((f) => f.code === code && !f.dish && !f.next && f.id !== but);
export function readFile(text: string): ZenFile | null {
  try {
    const x: unknown = JSON.parse(text);
    if (!isObj(x) || x.app !== 'es-zen') return null;
    const profile = cleanProfile(x.profile);
    return profile ? { app: 'es-zen', v: 1, saved: str(x.saved), profile, foods: cleanFoods(x.foods), ...(x.into === true ? { into: true as const } : {}) } : null;
  } catch { return null; }
}
export function cleanState(x: unknown): State {
  if (!isObj(x)) return EMPTY;
  const profiles = (Array.isArray(x.profiles) ? x.profiles : []).map(cleanProfile).filter((p): p is Profile => !!p);
  const trash = isObj(x.trash) && isObj(x.trash.entry) ? (x.trash as unknown as State['trash']) : undefined;
  const bin = isObj(x.bin) && str(x.bin.profile) ? ({ ...x.bin, name: str(x.bin.name), book: cleanBooks([x.bin.book])[0], pages: cleanPages(x.bin.pages), rule: cleanRules({ list: [x.bin.rule] }).list[0] } as Bin) : undefined;
  return { v: 1, profiles, foods: cleanFoods(x.foods), active: profiles.some((p) => p.id === x.active) ? str(x.active) : (profiles[0]?.id ?? null), look: x.look === 'light' || x.look === 'auto' ? x.look : 'dark', changed: Number(x.changed) || 0, ...(trash ? { trash } : {}), ...(bin ? { bin } : {}) };
}

const age = (x: { created: number; changed?: number }) => x.changed ?? x.created;
/** Ergänzen: gleiche Id → der neuere Stand gilt, Fehlendes kommt dazu, nichts geht verloren */
function mergeBy<T extends { id: string }>(a: T[], b: T[], newer: (x: T, y: T) => boolean): T[] {
  const inA = new Map(a.map((x) => [x.id, x]));
  return [...a.map((x) => { const y = b.find((z) => z.id === x.id); return y && newer(y, x) ? y : x; }), ...b.filter((x) => !inA.has(x.id))];
}
/** Datei laden: neues Profil anlegen, vorhandenes ergänzen oder ersetzen (Frage stellt die Oberfläche) */
export function loadFile(s: State, f: ZenFile, how: 'add' | 'replace'): State {
  const old = s.profiles.find((p) => p.id === f.profile.id);
  const foods = mergeBy(s.foods, f.foods, (y, x) => age(y) > age(x));
  if (!old) return touch(s, { foods, profiles: [...s.profiles, f.profile], active: f.profile.id });
  if (how === 'replace') return touch(s, { foods, profiles: s.profiles.map((p) => (p.id === old.id ? { ...takeHabits(f.profile, old, f.profile), post: old.post, friends: old.friends, night: old.night } : p)), active: old.id });
  const notes = { ...old.notes };
  for (const [d, t] of Object.entries(f.profile.notes)) {
    const mine = notes[d];
    if (!mine?.trim() || t.includes(mine)) notes[d] = t;
    else if (!mine.includes(t)) notes[d] = `${mine}\n\n${t}`;
  }
  const days = new Set(old.base.weights.map((w) => w.day));
  // Übernahme (`into`): Workbooks einsortieren; Sätze, die schon dastehen, nicht noch einmal
  const own = f.into ? adopt(old.books, f.profile.books, f.profile.pages) : { books: mergeBy(old.books, f.profile.books, (y, x) => age(y) > age(x)), pages: f.profile.pages };
  const known = new Set(old.rules.list.map((r) => r.text.trim()));
  const rules = f.into ? f.profile.rules.list.filter((r) => !known.has(r.text.trim())) : f.profile.rules.list;
  const merged: Profile = {
    ...old,
    base: { ...f.profile.base, ...old.base, weights: [...old.base.weights, ...f.profile.base.weights.filter((w) => !days.has(w.day))].sort((x, y) => x.day.localeCompare(y.day)) },
    entries: mergeBy(old.entries, f.profile.entries, (y, x) => age(y) > age(x)),
    tiles: [...old.tiles, ...f.profile.tiles.filter((t) => !old.tiles.some((x) => x.id === t.id || sameTile(x, t)))],
    books: own.books,
    pages: mergeBy(old.pages, own.pages, (y, x) => age(y) > age(x)),
    rules: { name: old.rules.name === NO_RULES.name ? f.profile.rules.name : old.rules.name, list: mergeBy(old.rules.list, rules, (y, x) => age(y) > age(x)) },
    notes,
    ...(old.vitals || f.profile.vitals ? { vitals: mergeVitals(old.vitals ?? [], f.profile.vitals ?? []) } : {}),
    ...(old.work || f.profile.work ? { work: mergeWork(old.work, f.profile.work) } : {}),
    ...(old.train || f.profile.train ? { train: mergeTrain(old.train, f.profile.train) } : {}),
  };
  // A439: Einnahmen nachtragen – nur aus Übernahme-Dateien, nur mit eigener Einwilligung, nie doppelt (medSame.ts)
  const done = takeHabits(merged, old, f.profile); const withMeds = f.into && f.profile.meds?.once?.length ? addOnces(done, f.profile.meds.once, putOnce).p : done;
  return touch(s, { foods, profiles: s.profiles.map((p) => (p.id === old.id ? withMeds : p)), active: old.id });
}
export const knownUnit = (u: string): boolean => u in UNITS;
