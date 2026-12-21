/**
 * A375 (F-282, Doc A374 „Ärztliche Empfehlungen und Medikamente“, M1–M11) – reine Logik, kein Browser.
 * - M1: eigener Bereich „Medikamente“ mit eigener Einwilligung (Gesundheitsdaten, Art. 9 DSGVO). Zurücknehmen löscht nur diesen Bereich;
 *   `wiped` sagt den anderen Geräten, was bei ihnen wegmuss (wie bei den Gewohnheiten).
 * - M2: Plan je Medikament: Name, Stärke, Menge je Einnahme, Uhrzeiten und Wochentage oder „bei Bedarf“, seit/bis, Praxis, Vermerk.
 * - M3/M5: Einnahmen werden abgehakt. Nie bewerten: kein Rot, kein „verpasst“, nur „nicht abgehakt“, kein Rat zum Nachholen.
 * - M11 (Enrico 18.12. 08:59 „passen an, wenn ein Arzt was anders sagt (mehrere Ärzte)“): Liste „Meine Praxen“; Medikamente, ärztliche Werte
 *   und Empfehlungen nennen die Praxis. Neues gilt, das Alte bleibt mit Datum und Praxis im Verlauf (`was`). Ersetzt eine andere Praxis etwas
 *   anders, stehen beide da mit „Bitte mit beiden Praxen klären“, bis man „Geklärt“ antippt (`clear`). Es gilt der zuletzt eingetragene.
 * Praxen und Empfehlungen ohne Zahl (M10) gehören wie die ärztlichen Werte zum Fenster „Ärztliche Empfehlungen“ und brauchen keine Einwilligung.
 * Keine Laufzeit-Abhängigkeit zu `data.ts` (das prüft hiermit die Profile).
 */
/**
 * A380: 2 – neu dabei „Wofür“ (freiwillig, von Packung, Beipackzettel oder Praxis), Wirkstoff, PZN, Hersteller: deshalb neu fragen. Die Einträge bleiben.
 * A381: 3 – neu dabei „Meine Erfahrung“ (eigene Worte mit Datum, Stichworte, Doc A380 GT1–GT9): deshalb noch einmal neu fragen.
 * A401: 4 – Doc A399 MB5: eine Einwilligung für alles zu Medikamenten, auch einmal Genommenes ohne Plan (bisher unter „Gewohnheiten“).
 */
import { recentKey, splitStr } from './habits';
import { type InfoLists, cleanLists, listsOf, splitList, setList, syncInfo, todayKey, withLists } from './medInfo';
export const MED_CONSENT = 4;
/** Art des Medikaments – dieselben Gruppen wie bei den Gewohnheiten, damit die Warnung beim Mischen sie kennt (M6) */
export const MED_GROUPS = [
  { id: 'med', name: 'Anderes Medikament' }, { id: 'schmerz', name: 'Schmerzmittel' }, { id: 'kombi', name: 'Kombinierte Schmerzmittel' },
  { id: 'opi', name: 'Opioide' }, { id: 'benzo', name: 'Schlaf- und Beruhigungsmittel' },
  // A410 (Enrico 20.12. 08:21 „mach sie mit rein … Asthma und Flüssigen Sachen wie Hustensaft“)
  { id: 'gaba', name: 'Pregabalin oder Gabapentin' }, { id: 'stim', name: 'Stimulanzien' }, { id: 'antih', name: 'Antihistaminika' },
  { id: 'psych', name: 'Antidepressiva oder Neuroleptika' }, { id: 'husten', name: 'Husten und Erkältung' }, { id: 'asthma', name: 'Asthma und Inhalation' },
  { id: 'nase', name: 'Nasenspray' }, { id: 'auge', name: 'Augen- oder Ohrentropfen' }, { id: 'haut', name: 'Salbe oder Creme' },
  { id: 'abf', name: 'Abführmittel' }, { id: 'hormon', name: 'Hormone' },
  // A419 (Enrico 20.12. 15:58 „Bei den Medikamenten fehlt noch eine Kategorie für z.B. Pantoprazol. Und was ist mit HErzmedikamenten?“)
  { id: 'magen', name: 'Magen und Darm' }, { id: 'herz', name: 'Herz und Kreislauf' },
  // A380 (MD2): keine Gruppe der Gewohnheiten – zählen nicht für die Warnung beim Mischen
  { id: 'erg', name: 'Nahrungsergänzung' }, { id: 'homoe', name: 'Homöopathisch' },
  // A410 (Enrico 20.12. 08:17 „Es fehlt auch noch die Kategorie pflanzliches Arzneimittel“): wie Nahrungsergänzung ohne Gruppe bei den Gewohnheiten
  { id: 'pflanz', name: 'Pflanzliches Arzneimittel' },
] as const;
/** A380: Arten ohne Gruppe bei den Gewohnheiten */
export const NOT_MIXED: readonly string[] = ['erg', 'homoe', 'pflanz'];
export type MedGroup = (typeof MED_GROUPS)[number]['id'];
export const WEEK = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

/** A437: gespeicherte Auswahl für den Bericht dieser Praxis (praxisReport.ts); `days` = eigener Zeitraum bis heute */
export interface PraxisReport { cats: string[]; on?: string[]; off?: string[]; days?: number }
export interface Praxis { id: string; name: string; fach?: string; tel?: string; report?: PraxisReport; created: number; changed?: number; gone?: true }
export interface Plan {
  strength?: string; /** Menge je Einnahme in eigenen Worten, z. B. „1 Tablette“ */ dose: string; times: string[]; /** 1 = Montag … 7 = Sonntag; fehlt = jeden Tag */ days?: number[];
  need?: true; from: string; to?: string; praxis?: string; note?: string; group?: MedGroup;
}
/** Ein früherer Stand des Plans, gültig bis `until` */
export type OldPlan = Plan & { until: string };
/** A380 (MD3/MD4): Angaben zum Mittel selbst – nur was auf Packung oder Beipackzettel steht oder man selbst einträgt; ES-zen erklärt nichts */
/**
 * A381 (Doc A380 „Was mir guttut“, GT1–GT9): eigene Erfahrung mit Datum, nur in deinen Worten. `of` = Mittel oder Eintrag in „Was mir guttut“.
 * `help` ist freiwillig und nur Text (GT6: keine Sterne, keine Punkte).
 */
export interface Exp { id: string; of: string; day: string; text: string; help?: 'ja' | 'nein'; created: number; changed?: number; gone?: true }
/** A420 (Enrico 20.12. 16:08 „welcher, oder welche Wirkstoffe da drin sind … mehrere Felder für Wirkstoffe“): Wirkstoff mit Menge, z. B. „Paracetamol“ „500 mg“ */
export interface Wirk { name: string; /** Stärke als Zahl wie auf der Packung, z. B. „500“ oder „0,5“ */ menge?: string; /** Einheit aus `WIRK_UNITS` (Enrico 16:17 „Auswahlfeld für mg … Auch % für z. B. Alkohol“) */ unit?: string }
export const WIRK_MAX = 10;
export const WIRK_UNITS = ['mg', 'µg', 'g', 'ml', '%', 'I.E.', 'mg/ml', 'mg/g', 'µg/Hub', 'mmol', 'D', 'C', 'LM', 'Q', 'Ø'] as const;
/**
 * A421 (Enrico 20.12. 16:32 „Bei den Globulis steht immer D12 und sowas drauf … schau mal, was die da noch verwenden“): homöopathische
 * Potenzen nach dem Homöopathischen Arzneibuch (HAB) – D (Dezimal, 1:10), C (Centesimal, 1:100), LM bzw. Q (Fünfzigtausender) – stehen
 * vor der Zahl („D12“, „C30“, „LM6“); Ø = Urtinktur, ohne Zahl. Nur zum Aufschreiben wie auf der Packung, nie bewertet oder umgerechnet.
 */
export const POT_UNITS: readonly string[] = ['D', 'C', 'LM', 'Q'];
export const WIRK_UNIT_NAME: Record<string, string> = { D: 'D-Potenz', C: 'C-Potenz', LM: 'LM-Potenz', Q: 'Q-Potenz', 'Ø': 'Ø Urtinktur' };
export interface MedInfo { /** A420: Wirkstoffe einzeln; `wirk` bleibt als Text für ältere Fassungen und Tabellen */ wirks?: Wirk[]; /** A410 (Doc A409b W1–W4): Indikation, Wirkung, „Hilft auch bei“ mit Verlauf (`medInfo.ts`) */ lists?: InfoLists; /** A381: Stichworte „hilft mir bei …“ (eigene Erfahrung) */ tags?: string[]; /** wofür, wörtlich, mit Quelle */ fuer?: { text: string; src: 'packung' | 'beipack' | 'praxis' | 'selbst' }; wirk?: string; form?: string; pzn?: string; herst?: string; /** Strichcode (Nahrungsergänzung über Open Food Facts) */ code?: string }
export interface Med extends Plan, MedInfo { id: string; name: string; created: number; changed?: number; gone?: true; was?: OldPlan[]; clear?: true }
export interface Take { id: string; med: string; day: string; time: string; /** geplante Uhrzeit, fehlt bei „bei Bedarf“ */ slot?: string; dose?: string; created: number; changed?: number; gone?: true }
export interface Rat { id: string; text: string; from: string; to?: string; praxis?: string; created: number; changed?: number; gone?: true }
/** A400 (Doc A399 MB3): einmal genommen, ohne Plan – Art, Name, Stärke, Menge, Uhrzeit, ärztlich verordnet */
/** A439: „Zählt zu …“ – Einträge unter `from` (Kennung aus medSame.ts, `was` = Name wie eingetragen) gehören zum Mittel `to` (`name`). `ask` = offene Frage nach dem Umbenennen, `no` = verneint oder getrennt */
export interface Same { id: string; from: string; was: string; to: string; name: string; is: 'ask' | 'yes' | 'no'; created: number; changed?: number }
export interface Once { id: string; day: string; time: string; /** A439: Ende einer ungefähren Zeit („zwischen 20:00 und 21:00 Uhr“) */ till?: string; group: MedGroup; name: string; str?: string; dose?: string; rx?: true; note?: string; /** A420: Wirkstoffe, wenn ohne Kachel oder Plan eingetragen */ wirks?: Wirk[]; created: number; changed?: number; gone?: true }
export interface MedArea { ok?: { at: number; v: number }; wiped?: number; list?: Med[]; takes?: Take[]; /** A381: eigene Erfahrungen mit Mitteln */ exps?: Exp[]; /** A400: einmal Genommenes */ once?: Once[]; /** A400: aus „Zuletzt genommen“ entfernt (Schlüssel `recentKey` → ms), Einträge bleiben */ hidden?: Record<string, number>; /** A401 (MB9): eigene Kacheln */ tiles?: OnceTile[]; /** A439: gleiche Mittel unter anderem Namen (medSame.ts) */ same?: Same[]; /** A401 (MB6): Umzug aus den Gewohnheiten angeboten (ms) – übernommen oder „Nicht jetzt“ */ asked?: number; changed?: number }
/** A401 (MB9): eigene Kachel mit Medikament, z. B. „Zopiclon 7,5 mg“ */
export interface OnceTile { id: string; group: MedGroup; name: string; str?: string; /** A404 (Enrico 19.12. 20:04 „es fehlt die Angabe, wogegen das hilft“): wofür, wörtlich mit Quelle – nie von ES-zen */ fuer?: MedInfo['fuer']; /** A408 (Enrico 20.12. 07:15 „Zählt für alle Angaben innerhalb der Kacheln“): Menge und „ärztlich verordnet“ der Kachel */ dose?: string; rx?: true; /** A409 (Doc A409 K5): Hersteller, freiwillig – nie geteilt */ herst?: string; /** A420: Wirkstoffe */ wirks?: Wirk[]; /** A410 (Doc A409b W4): Listen mit Verlauf und „Hilft auch bei“ auch an eigenen Kacheln */ lists?: InfoLists; tags?: string[]; created: number; changed?: number; gone?: true }
interface P { meds?: MedArea; praxen?: Praxis[]; rats?: Rat[] }

// ---------------------------------------------------------------- Tage
const p2 = (n: number) => String(n).padStart(2, '0');
const at = (d: string) => { const [y, m, t] = d.split('-').map(Number); return new Date(y!, m! - 1, t!, 12); };
const fmt = (x: Date) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`;
export const plusDays = (d: string, n: number): string => { const x = at(d); x.setDate(x.getDate() + n); return fmt(x); };
/** 1 = Montag … 7 = Sonntag */
export const weekday = (d: string): number => ((at(d).getDay() + 6) % 7) + 1;
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isTime = (x: unknown): x is string => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const str = (x: unknown, n: number): string | undefined => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined);
const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
/** A420: Wirkstoffe prüfen – Name bis 120, Menge bis 40 Zeichen, leere weg, höchstens `WIRK_MAX` */
export function cleanWirks(x: unknown): Wirk[] | undefined {
  const l = (Array.isArray(x) ? x : []).flatMap((w): Wirk[] => { if (typeof w !== 'object' || !w) return []; const o = w as Record<string, unknown>; const name = typeof o.name === 'string' ? o.name.trim().slice(0, 120) : ''; const menge = typeof o.menge === 'string' ? o.menge.trim().slice(0, 40) : ''; const unit = typeof o.unit === 'string' && (WIRK_UNITS as readonly string[]).includes(o.unit) ? o.unit : ''; const ur = unit === 'Ø'; return name || menge || ur ? [{ name, ...(menge && !ur ? { menge } : {}), ...((menge || ur) && unit ? { unit } : {}) }] : []; /* A421: Stärke ohne Wirkstoffnamen bleibt (die obere „Stärke“ gibt es nicht mehr) */ }).slice(0, WIRK_MAX);
  return l.length ? l : undefined;
}
/** Wirkstoffe eines Mittels; ältere Fassungen hatten nur den Text `wirk` */
export const wirksOf = (x: { wirks?: Wirk[]; wirk?: string }): Wirk[] => (x.wirks?.length ? x.wirks : x.wirk?.trim() ? [{ name: x.wirk.trim() }] : []);
/** „Paracetamol 500 mg, Coffein 50 mg“ */
const wirkStr = (w: Wirk): string => (w.unit === 'Ø' ? 'Urtinktur' : w.menge ? (w.unit && POT_UNITS.includes(w.unit) ? `${w.unit}${w.menge}` : `${w.menge}${w.unit ? (w.unit === '%' ? ' %' : ` ${w.unit}`) : ''}`) : '');
export const wirkText = (l: Wirk[]): string => l.map((w) => [w.name, wirkStr(w)].filter(Boolean).join(' ')).filter(Boolean).join(', ');
/**
 * A421 (Enrico 20.12. 16:30 „Jetzt gibt es bei den Medikamenten 2 mal die Angabe der Stärke. Mach mal das … oben weg“): Die Stärke steht nur noch
 * bei den Wirkstoffen. `str`/`strength` bleiben gespeichert (Kachelname, „Zuletzt genommen“, Verlauf im Plan) und werden daraus abgeleitet:
 * „500 mg“, bei mehreren „500 mg + 50 mg“. Ohne Stärke bei den Wirkstoffen leer.
 */
export const strOfWirks = (l: Wirk[] | undefined): string => (l ?? []).map(wirkStr).filter(Boolean).join(' + ');
const UNIT_READ: [RegExp, string][] = [[/^mg\/ml$/i, 'mg/ml'], [/^mg\/g$/i, 'mg/g'], [/^(µg|ug|mcg)\/hub$/i, 'µg/Hub'], [/^mg$/i, 'mg'], [/^(µg|ug|mcg)$/i, 'µg'], [/^g$/i, 'g'], [/^ml$/i, 'ml'], [/^%$/, '%'], [/^i\.?\s?e\.?$/i, 'I.E.'], [/^mmol$/i, 'mmol']];
/** A421: alte Stärke („7,5 mg“, „500 mg + 50 mg“) in Zahl und Einheit – nur, wenn jeder Teil eindeutig ist, sonst [] (nichts raten) */
export function wirksFromStr(s: string | undefined): Wirk[] {
  const parts = (s ?? '').trim().split(/\s*\+\s*/).filter(Boolean); if (!parts.length) return [];
  const l = parts.map((x) => { const pot = /^(D|C|LM|Q)\s?0*(\d+)$/i.exec(x.trim()); if (pot) return { name: '', menge: pot[2]!, unit: pot[1]!.toUpperCase() }; if (/^(ø|urtinktur)$/i.test(x.trim())) return { name: '', unit: 'Ø' }; const m = /^(\d+(?:[.,]\d+)?)\s*(\S+(?:\s?\S\.?)?)$/.exec(x.trim()); const u = m && UNIT_READ.find(([r]) => r.test(m[2]!.trim()))?.[1]; return m && u ? { name: '', menge: m[1]!, unit: u } : null; });
  return l.every(Boolean) ? (l as Wirk[]) : [];
}
/** A421: alte Stärke in die Wirkstoffe legen – in Zeilen ohne Stärke der Reihe nach, sonst als neue Zeile ohne Namen. Nicht lesbar: unverändert */
export function mergeStr(l: Wirk[], s: string | undefined): Wirk[] {
  const add = wirksFromStr(s); if (!add.length || strOfWirks(l)) return l;
  const out = l.map((w) => ({ ...w })); let i = 0;
  for (const w of out) if (!w.menge && i < add.length) { w.menge = add[i]!.menge; w.unit = add[i]!.unit; i++; }
  return [...out, ...add.slice(i)].slice(0, WIRK_MAX);
}
export const sameWirks = (a: Wirk[], b: Wirk[]): boolean => wirkText(a) === wirkText(b);
/** Liste setzen und `wirk` (Text) mitführen – nie getrennt ändern */
export const withWirks = <T extends { wirks?: Wirk[]; wirk?: string }>(x: T, l: Wirk[] | undefined): T => { const { wirks: _, wirk: __, ...rest } = x; return (l?.length ? { ...rest, wirks: l, wirk: wirkText(l).slice(0, 120) } : rest) as T; };
const pick = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

// ---------------------------------------------------------------- Einwilligung (M1)
export const medsOk = (p: P): boolean => p.meds?.ok?.v === MED_CONSENT;
export const agreeMeds = <T extends P>(p: T): T => ({ ...p, meds: pick({ ...p.meds, ok: { at: Math.max(Date.now(), (p.meds?.wiped ?? 0) + 1), v: MED_CONSENT }, changed: Date.now() }) });
/** Zurücknehmen: nur dieser Bereich. `everywhere` hinterlässt die Löschmarke für die anderen Geräte */
export function wipeMeds<T extends P>(p: T, everywhere: boolean): T {
  const { meds, ...rest } = p; const when = Math.max(Date.now(), meds?.wiped ?? 0, ...(meds?.list ?? []).map((x) => x.created), ...(meds?.takes ?? []).map((x) => x.created), ...(meds?.exps ?? []).map((x) => x.created), ...(meds?.once ?? []).map((x) => x.created), ...(meds?.tiles ?? []).map((x) => x.created));
  return { ...rest, ...(everywhere || meds?.wiped ? { meds: { wiped: everywhere ? when : meds!.wiped! } } : {}) } as T;
}
const area = <T extends P>(p: T, part: Partial<MedArea>): T => (medsOk(p) ? { ...p, meds: pick({ ...p.meds, ...part, changed: Date.now() }) } : p);

// ---------------------------------------------------------------- Einmal genommen (A400, Doc A399 MB3)
/**
 * Schalter für die Seite „Medikamente“ (Doc A399 MB1–MB10). Aus, bis Einordnung, Umzug, Bericht, Hilfe und Handbuch stehen (MB10) –
 * sonst stünde ein Mittel zwischendurch an drei Stellen. Die Warnung beim Mischen liest `once` schon jetzt (MB7).
 */
export const MEDS_PAGE = true; // A401: MB10 Schritte 1–5 stehen (Enrico 19.12. 18:32 „nach deinem Vorschlag“)
const byTime = (a: { day: string; time: string; created: number }, b: { day: string; time: string; created: number }) => (a.day + (a.time || '99')).localeCompare(b.day + (b.time || '99')) || a.created - b.created;
export const onceOf = (p: P): Once[] => (medsOk(p) ? (p.meds?.once ?? []).filter((x) => !x.gone).sort(byTime) : []);
export const onceOn = (p: P, day: string): Once[] => onceOf(p).filter((x) => x.day === day);
export function putOnce<T extends P>(p: T, x: Once): T {
  if (!medsOk(p)) return p;
  const l = p.meds?.once ?? [];
  return area(p, { once: l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...x, changed: Date.now() } : y)) : [...l, { ...x, created: Math.max(x.created, (p.meds?.wiped ?? 0) + 1) }] });
}
export const dropOnce = <T extends P>(p: T, id: string): T => area(p, { once: (p.meds?.once ?? []).map((x) => (x.id === id ? { ...x, gone: true as const, changed: Date.now() } : x)) });
export const onceTitle = (x: { name: string; str?: string }): string => [x.name, x.str].filter(Boolean).join(' ');
export interface OnceRecent { name: string; str?: string; dose?: string; rx?: true }
type Old = { day: string; time: string; group: string; name: string; str?: string; dose?: string; rx?: true; created: number; changed?: number };
/**
 * „Zuletzt genommen“ (Regel A398 „nie zweimal tippen“) je Art: aus dem Medikamenten-Bereich und – bis zum Umzug (MB6) – aus den
 * Gewohnheiten derselben Gruppe, neueste zuerst, jeder Name mit Stärke einmal. Der Gruppenname allein zählt nicht.
 */
export function onceRecentOf(p: P & { habits?: Old[] }, group: MedGroup, max = 6): OnceRecent[] {
  const gname = MED_GROUPS.find((g) => g.id === group)?.name ?? ''; const hid = p.meds?.hidden ?? {}; const seen = new Set<string>(); const out: OnceRecent[] = [];
  const l: Old[] = [...onceOf(p).filter((x) => x.group === group), ...(p.habits ?? []).filter((x) => x.group === group)].sort((a, b) => -byTime(a, b));
  for (const h of l) {
    if (!h.name.trim() || h.name === gname) continue;
    const sp = h.str ? { name: h.name.trim(), str: h.str } : splitStr(h.name); const t = onceTitle(sp);
    if (seen.has(t.toLocaleLowerCase('de'))) continue; seen.add(t.toLocaleLowerCase('de'));
    if ((hid[recentKey(group as never, t)] ?? 0) >= (h.changed ?? h.created)) continue;
    out.push({ ...sp, ...(h.dose?.trim() ? { dose: h.dose.trim() } : {}), ...(h.rx ? { rx: true as const } : {}) });
    if (out.length >= max) break;
  }
  return out;
}
// ---------------------------------------------------------------- Umzug aus den Gewohnheiten (A401, Doc A399 MB6/MB9)
/** Die sechs Gruppen, die aus den Gewohnheiten umziehen (MB2) – GHB und „Andere Droge“ bleiben dort */
export const MOVE_GROUPS: readonly string[] = ['schmerz', 'kombi', 'opi', 'benzo', 'nase', 'med', 'gaba', 'stim', 'antih', 'psych', 'husten', 'asthma', 'auge', 'haut', 'abf', 'hormon', 'magen', 'herz'];
type OldHabit = Old & { id: string; note?: string };
type OldTile = { id: string; group: string; name: string };
type WithHabits = P & { habits?: OldHabit[]; habitSet?: { tiles?: OldTile[] } };
/** Was umziehen würde – Einträge und eigene Kacheln (vorgegebene Kacheln wie „Schlaf- und Beruhigungsmittel“ ziehen nicht mit, MB9) */
export function movableOf(p: WithHabits, preset: (t: OldTile) => boolean): { habits: OldHabit[]; tiles: OldTile[] } {
  return { habits: (p.habits ?? []).filter((h) => MOVE_GROUPS.includes(h.group)).sort((a, b) => -byTime(a, b)), tiles: (p.habitSet?.tiles ?? []).filter((x) => MOVE_GROUPS.includes(x.group) && !preset(x)) };
}
const groupName = (g: string): string => MED_GROUPS.find((x) => x.id === g)?.name ?? '';
/** Aus einer Gewohnheit wird „einmal genommen“: gleiche Kennung, Tag, Uhrzeit, Name, Stärke, Menge, „ärztlich verordnet“ und Notiz */
export function onceFromHabit(h: OldHabit): Once {
  const sp = h.str ? { name: h.name.trim(), str: h.str } : splitStr(h.name); const name = sp.name === groupName(h.group) ? '' : sp.name;
  return pick({ id: h.id, day: h.day, time: h.time, group: h.group as MedGroup, name, str: sp.str || undefined, dose: h.dose?.trim() || undefined, rx: h.rx, note: (h as { note?: string }).note?.trim() || undefined, created: h.created }) as Once;
}
/**
 * MB6: erst nach Antippen und nur mit der Medikamenten-Einwilligung. Die Einträge stehen danach nur noch im Bereich „Medikamente“ –
 * im selben Schritt, damit die Warnung beim Mischen keinen Augenblick lang einen Eintrag verliert oder doppelt liest (MB7).
 * Eigene Kacheln ziehen mit (MB9). Ohne Antippen bleibt alles, wo es ist.
 */
export function moveFromHabits<T extends WithHabits>(p: T, preset: (t: OldTile) => boolean): T {
  if (!medsOk(p)) return p;
  const { habits, tiles } = movableOf(p, preset); const now = Date.now(); const ids = new Set(habits.map((h) => h.id)); const tids = new Set(tiles.map((x) => x.id));
  const had = new Set((p.meds?.once ?? []).map((x) => x.id));
  const once = [...(p.meds?.once ?? []), ...habits.filter((h) => !had.has(h.id)).map((h) => ({ ...onceFromHabit(h), created: Math.max(h.created, (p.meds?.wiped ?? 0) + 1), changed: now }))];
  const own = [...(p.meds?.tiles ?? []), ...tiles.map((x): OnceTile => { const sp = splitStr(x.name); return pick({ id: x.id, group: x.group as MedGroup, name: sp.name === groupName(x.group) ? x.name : sp.name, str: sp.str || undefined, created: now }) as OnceTile; })];
  const rest = (p.habits ?? []).filter((h) => !ids.has(h.id)); const restTiles = (p.habitSet?.tiles ?? []).filter((x) => !tids.has(x.id));
  const q = { ...p, habits: rest.length ? rest : undefined, ...(tids.size ? { habitSet: { ...p.habitSet, tiles: restTiles, changed: now } } : {}) } as T;
  return area(q, { once, tiles: own.length ? own : undefined, asked: now });
}
/** „Nicht jetzt“: die Frage kommt nicht wieder von selbst; auf der Seite bleibt ein leiser Knopf, solange etwas umziehen könnte */
export const askedMove = <T extends P>(p: T): T => area(p, { asked: Date.now() });
export const tilesOfMeds = (p: P): OnceTile[] => (medsOk(p) ? (p.meds?.tiles ?? []).filter((x) => !x.gone) : []);
/**
 * A402 (Enrico 19.12. 19:16 „ich kann da gar keine Medikamente anlegen“): eigene Kachel direkt im Bereich „Medikamente“ anlegen –
 * unter Gewohnheiten ging das, beim Umzug fehlte der Weg. Ein Name mit Stärke gibt es je Art nur einmal.
 */
export function addOnceTile<T extends P>(p: T, t: OnceTile): T {
  const name = t.name.trim(); if (!name) return p; const key = onceTitle({ name, str: t.str?.trim() }).toLocaleLowerCase('de');
  if (tilesOfMeds(p).some((x) => x.group === t.group && onceTitle(x).toLocaleLowerCase('de') === key)) return p;
  const fuer = t.fuer?.text.trim() ? { text: t.fuer.text.trim().slice(0, 600), src: t.fuer.src } : undefined;
  return area(p, { tiles: [...(p.meds?.tiles ?? []), pick({ id: t.id, group: t.group, name, str: t.str?.trim() || undefined, fuer, wirks: cleanWirks(t.wirks), herst: t.herst?.trim() || undefined, created: t.created }) as OnceTile] }); // A421: Wirkstoffe gleich beim Anlegen
}
/** A404: „Wofür“ an einer eigenen Kachel nachtragen, ändern oder leeren (leer = weg) */
export function setTileFuer<T extends P>(p: T, id: string, fuer: MedInfo['fuer'] | undefined): T {
  const f = fuer?.text.trim() ? { text: fuer.text.trim().slice(0, 600), src: fuer.src } : undefined;
  // A410: „Wofür“ ist die aktuelle Indikation – mit Komma mehrere, Weggelassenes bleibt im Verlauf
  return area(p, { tiles: (p.meds?.tiles ?? []).map((x) => { if (x.id !== id) return x; const l = listsOf(x); return { ...withLists(x, { ...l, ind: setList(l.ind, splitList(f?.text ?? ''), todayKey(), f?.src) }), changed: Date.now() }; }) });
}
/**
 * A406 (Enrico 20.12. 06:13 „Das Ändern der Medikamentklasse in den Einstellungen der Kachel ist auch nicht möglich. Es fehlt ein Button,
 * für Einstellungen übernehmen“): Art, Name und Stärke einer eigenen Kachel ändern, ohne etwas einzutragen. Steht die Kachel noch unter
 * „Gewohnheiten“ (nicht umgezogen, MB9), zieht genau diese Kachel dabei in den Bereich „Medikamente“ um. Gibt es Art mit Name und Stärke
 * schon als andere Kachel, bleibt alles, wie es ist (`'twin'`). Die Einträge bleiben immer, wie sie sind.
 */
export function editOnceTile<T extends WithHabits>(p: T, id: string, v: { group: MedGroup; name: string; str?: string; dose?: string; rx?: boolean; herst?: string; wirks?: Wirk[] }): T | 'twin' {
  const name = v.name.trim(); if (!name || !medsOk(p)) return p; const str = v.str?.trim() || undefined; const key = onceTitle({ name, str }).toLocaleLowerCase('de');
  const more = { dose: v.dose?.trim() || undefined, rx: v.rx ? (true as const) : undefined, ...(v.herst !== undefined ? { herst: v.herst.trim() || undefined } : {}), ...(v.wirks !== undefined ? { wirks: cleanWirks(v.wirks) } : {}) }; // A408: Menge und „ärztlich verordnet“ gehören mit zur Kachel
  if (tilesOfMeds(p).some((x) => x.id !== id && x.group === v.group && onceTitle(x).toLocaleLowerCase('de') === key)) return 'twin';
  const mine = (p.meds?.tiles ?? []).find((x) => x.id === id && !x.gone);
  if (mine) return area(p, { tiles: (p.meds?.tiles ?? []).map((x) => (x.id === id ? pick({ ...x, group: v.group, name, str, ...more, changed: Date.now() }) as OnceTile : x)) });
  const old = (p.habitSet?.tiles ?? []).find((x) => x.id === id); if (!old) return p; const now = Date.now();
  const q = { ...p, habitSet: { ...p.habitSet, tiles: (p.habitSet?.tiles ?? []).filter((x) => x.id !== id), changed: now } } as T;
  return area(q, { tiles: [...(p.meds?.tiles ?? []), pick({ id, group: v.group, name, str, ...more, created: now }) as OnceTile] });
}
/** A406: Art eines Mittels aus dem Plan ändern – eine Korrektur, kein neuer Stand im Verlauf (gleiches „Seit“) */
export function setMedGroup<T extends P>(p: T, id: string, group: MedGroup): T {
  const m = medOf(p, id); return m && !m.gone && m.group !== group ? putMed(p, { ...m, group }) : p;
}
/**
 * A408 (Enrico 20.12. 07:15 „Der Button … muss die Funktion haben ‚Änderungen übernehmen‘“): Art, Name, Stärke und Menge eines Mittels aus dem
 * Plan direkt aus dem Fenster „Etwas genommen“. Art und Name sind eine Korrektur; eine andere Stärke oder Menge ist ein neuer Stand ab heute,
 * der alte bleibt im Verlauf (M11, über `putMed`). Liegt „Seit“ schon heute, ist auch das eine Korrektur. Ohne Änderung dasselbe Objekt.
 */
export function editPlanMed<T extends P>(p: T, id: string, v: { group: MedGroup; name: string; str?: string; dose?: string; herst?: string; wirks?: Wirk[] }, today: string): T {
  const m = medOf(p, id); const name = v.name.trim(); if (!m || m.gone || !name) return p;
  const strength = v.str?.trim() || undefined; const dose = v.dose?.trim() ?? m.dose;
  const doseNew = (m.strength ?? '') !== (strength ?? '') || (m.dose ?? '') !== dose;
  // A415 (Enrico 20.12. 13:07 „bei manchen Medikamenten keinen Hersteller angeben“): Hersteller ist Korrektur wie Art und Name – kein neuer Stand
  const herst = v.herst !== undefined ? v.herst.trim().slice(0, 80) || undefined : m.herst;
  const wirks = v.wirks !== undefined ? cleanWirks(v.wirks) : wirksOf(m).length ? wirksOf(m) : undefined; // A420: Wirkstoffe sind eine Korrektur wie der Hersteller
  if (!doseNew && (m.group ?? 'med') === v.group && m.name === name && (m.herst ?? '') === (herst ?? '') && sameWirks(wirksOf(m), wirks ?? [])) return p;
  const next = { ...m, group: v.group, name, strength, dose, from: doseNew && today > m.from ? today : m.from };
  if (herst) next.herst = herst; else delete next.herst;
  Object.assign(next, withWirks(next, wirks));
  return putMed(p, next);
}
/** A404: „Wofür“ zu einem Mittel – von der Kachel, sonst vom gleichnamigen Mittel im Plan (gleiche Stärke zuerst). Nie geraten. */
export function fuerOf(p: P, x: { name: string; str?: string; fuer?: MedInfo['fuer'] }): MedInfo['fuer'] | undefined {
  if (x.fuer?.text) return x.fuer;
  const k = x.name.trim().toLocaleLowerCase('de'); const l = (p.meds?.list ?? []).filter((m) => !m.gone && m.fuer?.text && m.name.trim().toLocaleLowerCase('de') === k);
  return (l.find((m) => (m.strength ?? '') === (x.str ?? '')) ?? l[0])?.fuer;
}
/**
 * A404 (Enrico 19.12. 20:04): Kacheln bekommen eine Akzentfarbe (ohne Rot – Rot heißt nie etwas bei Medikamenten).
 * A405 (Enrico 19.12. 20:28 „Bei den Medikamenten sollen es eine Farbe je Art sein“): fest je Art statt je Mittel – gleiche Art,
 * gleiche Farbe, überall gleich (Kachel, Punkt in „Deine Kacheln“).
 * A407 (Enrico 20.12. 06:57 „Schlafmittel und Opiate usw sollten alle eine rote Akzentfarbe haben. nicht alle gleich rot, aber rot“):
 * die Arten, die abhängig machen können (`RED_GROUPS`, dieselben wie `RISKY` in good.ts), je ein eigener Rotton – als Erkennungszeichen
 * auf Kachel, Punkt und „Farbe = Art:“. Seit A442 (Enrico 21.12. 12:15) auch als Balken vor dem Mittel in Bericht, Arzttermin und Überblick, immer mit Legende. Nie auf Ringen oder Einordnung (Schutzregel Doc A362 „kein Rot“ bleibt dort),
 * nie die Akzentfarbe Portfolio-Rot. Alle übrigen Arten ohne Rot.
 */
export const RED_GROUPS: readonly MedGroup[] = ['benzo', 'opi', 'kombi', 'gaba', 'stim']; // A410: Pregabalin/Gabapentin und Stimulanzien können ebenfalls abhängig machen
export const GROUP_COLORS: Record<MedGroup, string> = {
  med: '#66afe1', schmerz: '#ecb85c', kombi: '#c84f3e', opi: '#b0123a', benzo: '#ff2b2b', nase: '#4fb8b0', erg: '#64a970', homoe: '#c8ccd6', pflanz: '#a5c23c',
  // A410 (Enrico 20.12. 08:25 „die Töne dürfen sich nicht zu sehr gleichen“): neue Farben je mindestens ΔE 29 (CIELAB) von jeder anderen
  gaba: '#64180c', stim: '#a04e60', antih: '#3030f2', psych: '#e530f2', husten: '#307ef2', asthma: '#30f230', auge: '#df91f2', haut: '#30f298', abf: '#f230a5', hormon: '#5f1c8c',
  // A419: je mindestens ΔE 35 von allen anderen, kein Rot
  magen: '#f2e20c' /* A421 (Enrico 16:48 „Magen Darm und Schmerzmittel sind sich sehr ähnlich“): vorher #856b2c, gleicher Farbton wie Gold */, herz: '#2c5085',
};
export const TILE_COLORS = Object.values(GROUP_COLORS);
export const groupColor = (g: string | undefined): string => GROUP_COLORS[(g ?? 'med') as MedGroup] ?? GROUP_COLORS.med;
/** Farbe je Kachel-Kennung (Plan-Mittel und eigene Kacheln), nach ihrer Art */
export function tileColors(p: P): Map<string, string> {
  return new Map([...(p.meds?.list ?? []).map((m) => [m.id, groupColor(m.group)] as const), ...(p.meds?.tiles ?? []).map((x) => [x.id, groupColor(x.group)] as const)]);
}
/** A402: Schon Eingetragenes dieser Art ohne eigene Kachel (Name mit Stärke, neueste zuerst) – „nie zweimal tippen“ */
export function untiledOnce(p: P & { habits?: Old[] }, group: MedGroup): { name: string; str?: string }[] {
  const have = new Set(tilesOfMeds(p).filter((x) => x.group === group).map((x) => onceTitle(x).toLocaleLowerCase('de')));
  return onceRecentOf({ ...p, meds: p.meds ? { ...p.meds, hidden: undefined } : p.meds }, group, 12).filter((x) => !have.has(onceTitle(x).toLocaleLowerCase('de'))).map((x) => pick({ name: x.name, str: x.str }) as { name: string; str?: string });
}
export const dropOnceTile = <T extends P>(p: T, id: string): T => area(p, { tiles: (p.meds?.tiles ?? []).map((x) => (x.id === id ? { ...x, gone: true as const, changed: Date.now() } : x)) });
/** A401 (MB8): Steht diese Gruppe in Bericht und Tabellen unter „Medikamente“ statt unter „Gewohnheiten“? Ohne Medikamenten-Einwilligung bleibt alles dort */
export const inMedsPart = (p: P, group: string): boolean => MEDS_PAGE && medsOk(p) && MOVE_GROUPS.includes(group);
export interface MedLine { id: string; day: string; time: string; till?: string; /** A439: Name und Stärke einzeln, zum Zusammenzählen */ name?: string; str?: string; group: string; title: string; dose?: string; rx?: true }
/** MB8: einmal Genommenes und – bis zum Umzug – Medikamente aus den Gewohnheiten, je Tag nach Uhrzeit; nie eingeordnet */
export function medLinesOf(p: WithHabits, days: string[], on: (group: string) => boolean = () => true): MedLine[] {
  if (!MEDS_PAGE || !medsOk(p)) return [];
  const span = new Set(days);
  const l: MedLine[] = [...onceOf(p), ...(p.habits ?? []).filter((h) => MOVE_GROUPS.includes(h.group)).map(onceFromHabit)].filter((x) => span.has(x.day) && on(x.group))
    .map((x) => pick({ id: x.id, day: x.day, time: x.time, till: x.till, name: x.name, str: x.str, group: x.group, title: onceTitle(x) || groupName(x.group), dose: x.dose, rx: x.rx }) as MedLine);
  return l.sort((a, b) => (a.day + (a.time || '99')).localeCompare(b.day + (b.time || '99')));
}
/** „20:15“ oder „20:00–21:00“ */
export const timeText = (x: { time: string; till?: string }): string => (x.time && x.till ? `${x.time}–${x.till}` : x.time);
export const medLineText = (x: MedLine): string => `${x.time ? `${timeText(x)}  ` : ''}${x.title}${x.title !== groupName(x.group) ? ` (${groupName(x.group)})` : ''}${x.dose ? `, ${x.dose}` : ''}${x.rx ? ', ärztlich verordnet' : ''}`;
export const hideOnceRecent = <T extends P>(p: T, group: MedGroup, title: string): T => area(p, { hidden: { ...p.meds?.hidden, [recentKey(group as never, title)]: Date.now() } });
export const showOnceRecent = <T extends P>(p: T, group: MedGroup, title: string): T => { const { [recentKey(group as never, title)]: _, ...rest } = p.meds?.hidden ?? {}; return area(p, { hidden: Object.keys(rest).length ? rest : undefined }); };
const cleanHidden = (x: unknown): Record<string, number> | undefined => {
  const l = isObj(x) ? Object.entries(x).filter(([k, v]) => k.length <= 200 && num(v) > 0).sort((a, b) => num(b[1]) - num(a[1])).slice(0, 200) : [];
  return l.length ? (Object.fromEntries(l) as Record<string, number>) : undefined;
};

// ---------------------------------------------------------------- Plan (M2, M11)
export const medsOf = (p: P): Med[] => (p.meds?.list ?? []).filter((x) => !x.gone).sort((a, b) => a.name.localeCompare(b.name, 'de'));
// ---------------------------------------------------------------- Reihenfolge nach Häufigkeit (A423)
/**
 * A423 (Enrico 20.12. 17:27 „Die Medikamente sollen sich nach Häufigkeit der Anwendung sortieren“): Kacheln auf der Seite Medikamente
 * ordnen sich nach den Einnahmen der letzten `USE_DAYS` Tage; bei Gleichstand alle Einnahmen, dann die jüngste, dann der Name.
 * Gezählt werden abgehakte Einnahmen (`takes`, nur Plan-Mittel), einmal Genommenes (`once`) und – bis zum Umzug – Einträge unter
 * „Gewohnheiten“ derselben Art mit gleichem Namen. Gleicher Name zweimal (Ibuprofen 400/600) zählt nach Name mit Stärke.
 * Nur Reihenfolge: nie angezeigt, nie bewertet, keine Zahl auf der Kachel.
 */
export const USE_DAYS = 30;
export interface UseOf { n: number; all: number; last: string }
const low = (s: string | undefined): string => (s ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
/** A425 (Doc A424b O5): eine Zählung für alle Bereiche – „Oft genutzt“ (often.ts) nimmt dieselbe */
export function useCounter(today: string): { use: UseOf; add: (day: string, time?: string) => void } {
  const from = plusDays(today, -(USE_DAYS - 1)); const use: UseOf = { n: 0, all: 0, last: '' };
  return { use, add: (day, time) => { if (day > today) return; use.all++; if (day >= from) use.n++; const t = `${day} ${time || '99'}`; if (t > use.last) use.last = t; } };
}
/** Reihenfolge: letzte 30 Tage, dann alle, dann die jüngste, dann der Name */
export const useCompare = (x: UseOf, y: UseOf, a: string, b: string): number => y.n - x.n || y.all - x.all || y.last.localeCompare(x.last) || a.localeCompare(b, 'de');
export function useOf(p: P & { habits?: Old[] }, x: { id: string; group: string; name: string; str?: string }, today: string, twin = false): UseOf {
  const name = low(x.name); const str = low(x.str); const c = useCounter(today); const out = c.use;
  const count = (day: string, time: string) => c.add(day, time);
  for (const t of p.meds?.takes ?? []) if (!t.gone && t.med === x.id) count(t.day, t.time);
  const same = (g: string, n: string, s: string | undefined) => { if (g !== x.group) return false; const sp = s ? { name: n, str: s } : splitStr(n); return low(sp.name) === name && (!twin || low(sp.str) === str); };
  for (const o of onceOf(p)) if (same(o.group, o.name, o.str)) count(o.day, o.time);
  if (MEDS_PAGE && medsOk(p)) for (const h of p.habits ?? []) if (MOVE_GROUPS.includes(h.group) && same(h.group, h.name, h.str)) count(h.day, h.time);
  return out;
}
/** Sortiert Kacheln nach `useOf`; `twins` = Schlüssel (Art|Name klein), die mehrfach vorkommen */
export function byUse<X extends { id: string; group: string; name: string; str?: string }>(p: P & { habits?: Old[] }, l: X[], today: string, twins: Set<string> = new Set()): X[] {
  const u = new Map(l.map((x) => [x.id, useOf(p, x, today, twins.has(low(x.name)))]));
  return [...l].sort((a, b) => useCompare(u.get(a.id)!, u.get(b.id)!, a.name, b.name));
}
export const medOf = (p: P, id: string): Med | undefined => p.meds?.list?.find((x) => x.id === id);
/** Gilt der Plan an diesem Tag? */
export const activeOn = (m: { from: string; to?: string }, day: string): boolean => m.from <= day && (!m.to || m.to >= day);
export const PLAN_KEYS = ['strength', 'dose', 'times', 'days', 'need', 'from', 'to', 'praxis', 'note', 'group'] as const;
const planOf = (m: Plan): Plan => pick(Object.fromEntries(PLAN_KEYS.map((k) => [k, m[k]])) as unknown as Plan);
const sameDose = (a: Plan, b: Plan) => (a.strength ?? '') === (b.strength ?? '') && a.dose === b.dose && !!a.need === !!b.need && a.times.join() === b.times.join() && (a.days ?? []).join() === (b.days ?? []).join();
/**
 * Speichern. Steht bei „Seit“ ein anderes Datum als bisher und hat sich der Plan geändert, ist es eine neue Verordnung:
 * Der alte Stand bleibt bis zum Vortag im Verlauf (M11). Sonst ist es eine Korrektur.
 */
export function putMed<T extends P>(p: T, m: Med): T {
  if (!medsOk(p)) return p;
  const l = p.meds?.list ?? []; const old = l.find((x) => x.id === m.id);
  if (!old) return area(p, { list: [...l, { ...m, created: Math.max(m.created, (p.meds?.wiped ?? 0) + 1) }] });
  let next: Med = { ...syncInfo({ ...m, lists: m.lists ?? old.lists }), changed: Date.now() }; // A410: Listen bleiben und folgen „Wofür“
  if (m.from !== old.from && m.from > old.from && !sameDose(old, m)) {
    const was = [...(old.was ?? []), { ...planOf(old), until: plusDays(m.from, -1) }];
    next = pick({ ...next, was, clear: undefined });
  } else next = pick({ ...next, was: old.was, clear: old.clear });
  return area(p, { list: l.map((x) => (x.id === m.id ? next : x)) });
}
/** Gelöscht bleibt als Vermerk stehen, damit es im Abgleich auf den anderen Geräten ankommt; die Einnahmen bleiben (sie sind geschehen) */
export const dropMed = <T extends P>(p: T, id: string): T => area(p, { list: (p.meds?.list ?? []).map((x) => (x.id === id ? { id: x.id, name: x.name, dose: '', times: [], from: x.from, created: x.created, changed: Date.now(), gone: true as const } : x)) });
export const clearMed = <T extends P>(p: T, id: string): T => area(p, { list: (p.meds?.list ?? []).map((x) => (x.id === id ? { ...x, clear: true as const, changed: Date.now() } : x)) });

// ---------------------------------------------------------------- Widerspruch zweier Praxen (M11)
export interface Clash { old: { praxis: string; day: string; until: string }; now: { praxis: string; day: string } }
/** Hat eine andere Praxis den Stand ersetzt, und zwar anders? Dann bitte klären – bis „Geklärt“ */
type Stamp = { praxis?: string; day?: string; from?: string };
export function clashOf<X extends Stamp & { clear?: true; was?: (Stamp & { until: string })[] }>(x: X, differs: (a: NonNullable<X['was']>[number], b: X) => boolean): Clash | null {
  const last = x.was?.at(-1) as (Stamp & { until: string }) | undefined;
  if (x.clear || !last || !last.praxis || !x.praxis || last.praxis === x.praxis || !differs(last as NonNullable<X['was']>[number], x)) return null;
  return { old: { praxis: last.praxis, day: (last.day ?? last.from)!, until: last.until }, now: { praxis: x.praxis, day: (x.day ?? x.from)! } };
}
export const medClash = (m: Med): Clash | null => clashOf(m, (a, b) => !sameDose(a, b));
export const CLARIFY = 'Bitte mit beiden Praxen klären.';

// ---------------------------------------------------------------- Einnahmen (M3, M5)
export const takesOn = (p: P, day: string): Take[] => (p.meds?.takes ?? []).filter((x) => !x.gone && x.day === day);
export interface DueRow { med: Med; slot?: string; take?: Take; /** bei Bedarf: alle Einnahmen des Tages */ takes?: Take[] }
/** Was an einem Tag auf der Seite „Tag“ steht: geplante Einnahmen je Uhrzeit, darunter „bei Bedarf“ */
export function dueOf(p: P, day: string): DueRow[] {
  if (!medsOk(p)) return [];
  const t = takesOn(p, day); const out: DueRow[] = []; const need: DueRow[] = [];
  for (const m of medsOf(p)) {
    if (!activeOn(m, day)) continue;
    if (m.need) { need.push({ med: m, takes: t.filter((x) => x.med === m.id) }); continue; }
    if (m.days?.length && !m.days.includes(weekday(day))) continue;
    for (const slot of m.times) out.push({ med: m, slot, take: t.find((x) => x.med === m.id && x.slot === slot) });
  }
  out.sort((a, b) => a.slot!.localeCompare(b.slot!) || a.med.name.localeCompare(b.med.name, 'de'));
  return [...out, ...need];
}
export function takeMed<T extends P>(p: T, x: Take): T {
  if (!medsOk(p)) return p;
  const l = p.meds?.takes ?? [];
  return area(p, { takes: l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...x, changed: Date.now() } : y)) : [...l, { ...x, created: Math.max(x.created, (p.meds?.wiped ?? 0) + 1) }] });
}
/** Abhaken zurücknehmen – als Vermerk, damit es im Abgleich ankommt */
export const untake = <T extends P>(p: T, id: string): T => area(p, { takes: (p.meds?.takes ?? []).map((x) => (x.id === id ? { ...x, gone: true as const, changed: Date.now() } : x)) });
/** M5: Satz unter nicht abgehakten Einnahmen – kein Rat zum Nachholen */
export const NOT_TICKED = 'Was zu tun ist, wenn eine Einnahme vergessen wurde, steht im Beipackzettel. Sonst frag deine Praxis oder Apotheke.';

/** M7: an wie vielen Tagen mit geplanter Einnahme alles abgehakt ist (nur Tage, an denen der Plan galt) */
export function ticked(p: P, m: Med, days: string[]): { x: number; y: number } | null {
  if (m.need) return null;
  let x = 0, y = 0; const t = (p.meds?.takes ?? []).filter((z) => !z.gone && z.med === m.id);
  for (const d of days) {
    const plan = [m, ...(m.was ?? [])].find((q) => activeOn({ ...q, to: 'until' in q ? (q as OldPlan).until : q.to }, d)); if (!plan || plan.need || !plan.times.length) continue;
    if (plan.days?.length && !plan.days.includes(weekday(d))) continue;
    y++; if (plan.times.every((s) => t.some((z) => z.day === d && z.slot === s))) x++;
  }
  return y ? { x, y } : null;
}

// ---------------------------------------------------------------- Praxen und Empfehlungen ohne Zahl (M10, M11)
export const praxenOf = (p: P): Praxis[] => (p.praxen ?? []).filter((x) => !x.gone);
export const praxisName = (p: P, id: string | undefined): string => { const x = id ? p.praxen?.find((y) => y.id === id) : undefined; return x ? (x.fach ? `${x.name} (${x.fach})` : x.name) : ''; };
const putIn = <X extends { id: string; created: number; changed?: number }>(l: X[] = [], x: X): X[] => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...x, changed: Date.now() } : y)) : [...l, x]);
export const putPraxis = <T extends P>(p: T, x: Praxis): T => ({ ...p, praxen: putIn(p.praxen, x) });
export const dropPraxis = <T extends P>(p: T, id: string): T => ({ ...p, praxen: (p.praxen ?? []).map((x) => (x.id === id ? { ...x, gone: true as const, changed: Date.now() } : x)) });
export const ratsOf = (p: P): Rat[] => (p.rats ?? []).filter((x) => !x.gone).sort((a, b) => b.from.localeCompare(a.from));
/** M10: gilt an diesem Tag – steht dann oben auf der Seite „Tag“ */
export const ratsOn = (p: P, day: string): Rat[] => ratsOf(p).filter((x) => activeOn(x, day));
export const putRat = <T extends P>(p: T, x: Rat): T => ({ ...p, rats: putIn(p.rats, x) });
export const dropRat = <T extends P>(p: T, id: string): T => ({ ...p, rats: (p.rats ?? []).map((x) => (x.id === id ? { ...x, gone: true as const, changed: Date.now() } : x)) });

/** M9: Namen aus den Gewohnheiten (Medikamente und Verordnetes) zum Übernehmen – nichts zieht um */
export function fromHabits(p: P & { habits?: { group: string; name: string; str?: string; rx?: true }[] }, med: (g: string) => boolean): string[] {
  const have = new Set(medsOf(p).flatMap((m) => [m.name.toLowerCase(), [m.name, m.strength].filter(Boolean).join(' ').toLowerCase()]));
  // A398: mit Stärke, wenn sie bei der Gewohnheit eigens steht – die Oberfläche trennt beim Übernehmen wieder in Name und Stärke
  return [...new Set((p.habits ?? []).filter((h) => med(h.group) || h.rx).map((h) => [h.name.trim(), h.str?.trim()].filter(Boolean).join(' ')))].filter((n) => n && !have.has(n.toLowerCase())).sort((a, b) => a.localeCompare(b, 'de'));
}

/** Kurz für Zeilen und Bericht: „Ramipril 5 mg, 1 Tablette, 08:00 und 20:00, Mo, Mi, Fr“ */
export function planText(m: Plan & { name?: string }): string {
  const when = m.need ? 'bei Bedarf' : [m.times.join(' und '), m.days?.length && m.days.length < 7 ? m.days.map((d) => WEEK[d - 1]).join(', ') : ''].filter(Boolean).join(', ');
  return [m.name && [m.name, m.strength].filter(Boolean).join(' '), !m.name && m.strength, m.dose, when].filter(Boolean).join(', ');
}

// ---------------------------------------------------------------- Kalender (M4)
const ics = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
const fold = (l: string) => { const out: string[] = []; let x = l; while (x.length > 74) { out.push(x.slice(0, 74)); x = ` ${x.slice(74)}`; } return [...out, x].join('\r\n'); };
/** Datei für den Kalender (iPhone, Mac): je Medikament und Uhrzeit ein Termin mit Wiederholung und Erinnerung. Ortszeit ohne Zeitzone. */
export function icsOf(l: Med[], today: string, stamp = new Date()): string {
  const dt = (d: string, t = '000000') => `${d.replace(/-/g, '')}T${t}`;
  const now = `${stamp.getUTCFullYear()}${p2(stamp.getUTCMonth() + 1)}${p2(stamp.getUTCDate())}T${p2(stamp.getUTCHours())}${p2(stamp.getUTCMinutes())}00Z`;
  const ev = l.filter((m) => !m.gone && !m.need && m.times.length && (!m.to || m.to >= today)).flatMap((m) => m.times.map((s) => {
    const start = m.from > today ? m.from : today;
    const rule = ['RRULE:FREQ=' + (m.days?.length && m.days.length < 7 ? `WEEKLY;BYDAY=${m.days.map((d) => ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'][d - 1]).join(',')}` : 'DAILY'), m.to ? `;UNTIL=${dt(m.to, '235959')}` : ''].join('');
    return ['BEGIN:VEVENT', `UID:${m.id}-${s.replace(':', '')}@es-zen`, `DTSTAMP:${now}`, `DTSTART:${dt(start, `${s.replace(':', '')}00`)}`, 'DURATION:PT5M', rule, `SUMMARY:${ics(`${[m.name, m.strength].filter(Boolean).join(' ')}: ${m.dose}`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics(m.name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  })).flat();
  return [...['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ES-zen//Medikamente//DE', 'CALSCALE:GREGORIAN'], ...ev, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------- Prüfen und Zusammenführen
const cleanPlan = (o: Record<string, unknown>): Plan | null => {
  if (!isDay(o.from)) return null;
  const times = Array.isArray(o.times) ? [...new Set(o.times.filter(isTime))].sort() : [];
  const days = Array.isArray(o.days) ? [...new Set(o.days.filter((d) => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 7) as number[])].sort() : [];
  return pick({ strength: str(o.strength, 60), dose: str(o.dose, 80) ?? '', times, days: days.length && days.length < 7 ? days : undefined, need: o.need === true ? (true as const) : undefined, from: o.from, to: isDay(o.to) && o.to >= o.from ? o.to : undefined, praxis: str(o.praxis, 40), note: str(o.note, 300), group: MED_GROUPS.some((g) => g.id === o.group) ? (o.group as MedGroup) : undefined });
};
const SRC = ['packung', 'beipack', 'praxis', 'selbst'];
/** A381: Stichworte – höchstens 12, je 30 Zeichen, ohne doppelte */
export function cleanTags(x: unknown): string[] | undefined {
  const seen = new Set<string>(); const out: string[] = [];
  for (const t of Array.isArray(x) ? x : []) { const v = str(t, 30); if (!v) continue; const k = v.toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push(v); if (out.length >= 12) break; }
  return out.length ? out : undefined;
}
/** A381: eigene Erfahrungen prüfen; `after` = Löschmarke des Bereichs */
export function cleanExps(x: unknown, after = 0): Exp[] | undefined {
  const l = (Array.isArray(x) ? x : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && typeof o.of === 'string' && isDay(o.day) && !!str(o.text, 2000) && num(o.created) > after)
    .map((o) => pick({ id: o.id as string, of: o.of as string, day: o.day as string, text: str(o.text, 2000)!, help: o.help === 'ja' || o.help === 'nein' ? (o.help as 'ja' | 'nein') : undefined, created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as Exp);
  return l.length ? l : undefined;
}
const cleanInfo = (o: Record<string, unknown>): MedInfo => {
  const f = isObj(o.fuer) && str(o.fuer.text, 600) && SRC.includes(String(o.fuer.src)) ? { text: str(o.fuer.text, 600)!, src: o.fuer.src as NonNullable<MedInfo['fuer']>['src'] } : undefined;
  const pzn = typeof o.pzn === 'string' && /^\d{8}$/.test(o.pzn) ? o.pzn : undefined;
  const code = typeof o.code === 'string' && /^\d{8}$|^\d{13}$/.test(o.code) ? o.code : undefined;
  return pick({ lists: cleanLists(o.lists), tags: cleanTags(o.tags), fuer: f, wirks: cleanWirks(o.wirks), wirk: str(o.wirk, 120), form: str(o.form, 60), pzn, herst: str(o.herst, 80), code });
};
function cleanSame(x: unknown, after: number): Same[] | undefined {
  const l = (Array.isArray(x) ? x : []).filter((o): o is Record<string, unknown> => isObj(o) && !!str(o.from, 100) && !!str(o.to, 100) && !!str(o.name, 80) && o.from !== o.to && num(o.created) > after)
    .map((o) => pick({ id: o.is === 'no' && o.id === `s:${str(o.from, 100)!}>${str(o.to, 100)!}` ? `${o.id}` : /* A440: Nein gilt je Paar */ `s:${str(o.from, 100)!}`, from: str(o.from, 100)!, was: str(o.was, 80) ?? '', to: str(o.to, 100)!, name: str(o.name, 80)!, is: o.is === 'yes' || o.is === 'ask' ? o.is : 'no', created: num(o.created), changed: num(o.changed) || undefined }) as Same);
  return l.length ? l : undefined;
}
export function cleanMeds(x: unknown): MedArea | undefined {
  if (!isObj(x)) return undefined;
  const wiped = num(x.wiped) > 0 ? num(x.wiped) : undefined;
  const ok = isObj(x.ok) && num(x.ok.at) > (wiped ?? 0) && num(x.ok.v) > 0 ? { at: num(x.ok.at), v: num(x.ok.v) } : undefined;
  if (!ok) return wiped ? { wiped } : undefined; // ohne Einwilligung bleibt nur die Löschmarke
  const after = (o: Record<string, unknown>) => num(o.created) > (wiped ?? 0);
  const list = (Array.isArray(x.list) ? x.list : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && after(o) && !!str(o.name, 80)).flatMap((o) => {
    const plan = cleanPlan(o); if (!plan) return [];
    const was = (Array.isArray(o.was) ? o.was : []).filter(isObj).flatMap((w) => { const q = cleanPlan(w); return q && isDay(w.until) ? [{ ...q, until: w.until }] : []; });
    return [pick({ ...plan, ...cleanInfo(o), id: o.id as string, name: str(o.name, 80)!, created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined, was: was.length ? was : undefined, clear: o.clear === true ? (true as const) : undefined }) as Med];
  });
  const takes = (Array.isArray(x.takes) ? x.takes : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && typeof o.med === 'string' && isDay(o.day) && after(o))
    .map((o) => pick({ id: o.id as string, med: o.med as string, day: o.day as string, time: isTime(o.time) ? (o.time as string) : '', slot: isTime(o.slot) ? (o.slot as string) : undefined, dose: str(o.dose, 80), created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as Take);
  const groups: string[] = MED_GROUPS.map((g) => g.id);
  const once = (Array.isArray(x.once) ? x.once : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && isDay(o.day) && groups.includes(String(o.group)) && after(o))
    .map((o) => pick({ id: o.id as string, day: o.day as string, time: isTime(o.time) ? (o.time as string) : '', till: isTime(o.time) && isTime(o.till) && (o.till as string) > (o.time as string) ? (o.till as string) : undefined, group: o.group as MedGroup, name: str(o.name, 80) ?? '', str: str(o.str, 40), dose: str(o.dose, 80), rx: o.rx === true ? (true as const) : undefined, note: str(o.note, 2000), wirks: cleanWirks(o.wirks), created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as Once);
  const tiles = (Array.isArray(x.tiles) ? x.tiles : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && groups.includes(String(o.group)) && !!str(o.name, 80) && after(o))
    .map((o) => pick({ id: o.id as string, group: o.group as MedGroup, name: str(o.name, 80)!, str: str(o.str, 40), fuer: cleanInfo(o).fuer, lists: cleanInfo(o).lists, tags: cleanInfo(o).tags, dose: str(o.dose, 40), rx: o.rx === true ? (true as const) : undefined, herst: str(o.herst, 80), wirks: cleanWirks(o.wirks), created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as OnceTile);
  return pick({ ok, wiped, list: list.length ? list : undefined, takes: takes.length ? takes : undefined, exps: cleanExps(x.exps, wiped ?? 0), once: once.length ? once : undefined, hidden: cleanHidden(x.hidden), same: cleanSame(x.same, wiped ?? 0), tiles: tiles.length ? tiles : undefined, asked: num(x.asked) > (wiped ?? 0) ? num(x.asked) : undefined, changed: num(x.changed) || undefined });
}
const ids = (x: unknown): string[] => [...new Set((Array.isArray(x) ? x : []).filter((y): y is string => typeof y === 'string' && /^[\w:-]{1,40}$/.test(y)))].slice(0, 80);
function cleanReport(x: unknown): PraxisReport | undefined {
  if (!isObj(x)) return undefined; const cats = ids(x.cats); if (!cats.length) return undefined; const on = ids(x.on); const off = ids(x.off);
  return pick({ cats, on: on.length ? on : undefined, off: off.length ? off : undefined, days: [7, 30, 90, 365].includes(num(x.days)) ? num(x.days) : undefined });
}
export function cleanPraxen(x: unknown): Praxis[] | undefined {
  const l = (Array.isArray(x) ? x : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && !!str(o.name, 80))
    .map((o) => pick({ id: o.id as string, name: str(o.name, 80)!, fach: str(o.fach, 60), tel: str(o.tel, 40), report: cleanReport(o.report), created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as Praxis);
  return l.length ? l : undefined;
}
export function cleanRats(x: unknown): Rat[] | undefined {
  const l = (Array.isArray(x) ? x : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && !!str(o.text, 500) && isDay(o.from))
    .map((o) => pick({ id: o.id as string, text: str(o.text, 500)!, from: o.from as string, to: isDay(o.to) && (o.to as string) >= (o.from as string) ? (o.to as string) : undefined, praxis: str(o.praxis, 40), created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as Rat);
  return l.length ? l : undefined;
}
const time = (x: { created: number; changed?: number }) => x.changed ?? x.created;
/** Je Kennung gilt der neuere Stand; Gelöschtes bleibt gelöscht */
export function mergeById<X extends { id: string; created: number; changed?: number; gone?: true }>(a: X[] = [], b: X[] = []): X[] {
  const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b) { const o = m.get(x.id); if (!o || (!o.gone && (x.gone || time(x) > time(o)))) m.set(x.id, x); }
  return [...m.values()].sort((x, y) => x.created - y.created || (x.id < y.id ? -1 : 1));
}
/** Beide Geräte haben den Bereich geändert: die spätere Löschung gilt immer, sonst Stück für Stück der neuere Stand */
export function mergeMeds(a: MedArea, b: MedArea): MedArea {
  const wiped = Math.max(a.wiped ?? 0, b.wiped ?? 0) || undefined;
  const ok = [a.ok, b.ok].filter((o) => o && o.at > (wiped ?? 0)).sort((m, n) => n!.at - m!.at)[0];
  const hidden: Record<string, number> = { ...a.hidden }; for (const [k, v] of Object.entries(b.hidden ?? {})) hidden[k] = Math.max(hidden[k] ?? 0, v);
  return cleanMeds({ ok, wiped, list: mergeById(a.list, b.list), takes: mergeById(a.takes, b.takes), exps: mergeById(a.exps, b.exps), once: mergeById(a.once, b.once), hidden, same: mergeById<Same & { gone?: true }>(a.same, b.same), tiles: mergeById(a.tiles, b.tiles), asked: Math.max(a.asked ?? 0, b.asked ?? 0) || undefined, changed: Math.max(a.changed ?? 0, b.changed ?? 0) || undefined }) ?? {};
}
/** Alter Stand kommt zurück (Rückgängig beim Abgleich): Gelöschtes bleibt gelöscht */
export const keepMedsWiped = (old: MedArea | undefined, wiped: number | undefined): MedArea | undefined => (wiped ? cleanMeds({ ...old, wiped: Math.max(wiped, old?.wiped ?? 0) }) : old);
export const keepMedsBack = <T extends P>(old: T, wiped: number | undefined): T => (wiped ? { ...old, meds: keepMedsWiped(old.meds, wiped) } : old);

/** A410 (Doc A409b W1–W4): Indikation, Wirkung, „Hilft auch bei“ eines Plan-Mittels oder einer eigenen Kachel speichern */
export function setInfoLists<T extends P>(p: T, id: string, l: Required<InfoLists>): T {
  const at = Date.now();
  if ((p.meds?.tiles ?? []).some((x) => x.id === id)) return area(p, { tiles: p.meds!.tiles!.map((x) => (x.id === id ? { ...withLists(x, l), changed: at } : x)) });
  if ((p.meds?.list ?? []).some((x) => x.id === id)) return area(p, { list: p.meds!.list!.map((x) => (x.id === id ? { ...withLists(x, l), changed: at } : x)) });
  return p;
}
/** Plan-Mittel oder eigene Kachel – für Listen, Erfahrungen und „Was mir guttut“ */
export const infoHolder = (p: P, id: string): Med | OnceTile | undefined => (p.meds?.list ?? []).find((x) => x.id === id && !x.gone) ?? (p.meds?.tiles ?? []).find((x) => x.id === id && !x.gone);
