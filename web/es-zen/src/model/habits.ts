/**
 * A363 (F-282, Doc „Alkohol, Zigaretten, Medikamente … einschätzen“, S1–S10): Bereich „Gewohnheiten“ – reine Logik.
 * Wie die Körperwerte eigene Felder am Profil (`habits`, `habitSet`), nie unter `entries`. Ohne Einwilligung (`ok`) wird nichts
 * gespeichert und nichts gerechnet. Zurücknehmen löscht alles; `wiped` sagt den anderen Geräten, was bei ihnen wegmuss – auch
 * einem, das lange offline war (sonst schlüge „Ändern schlägt Löschen“ das Löschen).
 * Feste Schutzregeln: nie zum plötzlichen Aufhören raten · Verordnetes ist Sache der Praxis · keine Menge bei illegalen Drogen ·
 * unter der Grenze kein Lob und kein „noch … übrig“ · die Warnung beim Mischen ist nicht abschaltbar.
 */
import type { Profile } from './data';
import { cleanSoll } from './sollData';
import { cleanCode } from './barcode';

export type GroupId = 'alk' | 'nik' | 'vape' | 'koff' | 'can' | 'schmerz' | 'kombi' | 'opi' | 'benzo' | 'nase' | 'med' | 'gaba' | 'stim' | 'antih' | 'psych' | 'husten' | 'asthma' | 'auge' | 'haut' | 'abf' | 'hormon' | 'magen' | 'herz' | 'ghb' | 'droge' | 'eigen';
export interface Group { id: GroupId; name: string; hint: string; /** gezählt wird in … ; ohne = keine Menge */ unit?: [string, string]; max?: number; step?: number; /** Medikament: nur die Gruppe ist Pflicht (S6) */ med?: true }
export const GROUPS: Group[] = [
  { id: 'alk', name: 'Alkohol', hint: 'Bier, Wein, Sekt, Schnaps und andere Spirituosen', unit: ['Getränk', 'Getränke'], max: 20, step: 0.5 },
  { id: 'nik', name: 'Zigaretten', hint: 'auch selbst gedreht', unit: ['Stück', 'Stück'], max: 80 },
  { id: 'vape', name: 'Vape', hint: 'E-Zigarette, Nikotinbeutel', unit: ['Mal', 'Mal'], max: 80 },
  { id: 'koff', name: 'Koffein', hint: 'zum Beispiel Tabletten oder Pulver', unit: ['Portion', 'Portionen'], max: 20, step: 0.5 },
  { id: 'can', name: 'Cannabis', hint: 'egal in welcher Form', unit: ['Mal', 'Mal'], max: 20 },
  { id: 'schmerz', name: 'Schmerzmittel', hint: 'mit einem Wirkstoff, zum Beispiel Ibuprofen oder Paracetamol', med: true },
  { id: 'kombi', name: 'Kombinierte Schmerzmittel', hint: 'mehrere Wirkstoffe in einer Tablette, auch Triptane gegen Migräne', med: true },
  { id: 'opi', name: 'Opioide', hint: 'starke Schmerzmittel, zum Beispiel Tramadol, Tilidin oder Oxycodon', med: true },
  { id: 'benzo', name: 'Schlaf- und Beruhigungsmittel', hint: 'zum Beispiel Diazepam, Lorazepam oder Zopiclon', med: true },
  { id: 'nase', name: 'Nasenspray', hint: 'abschwellend, zum Beispiel mit Xylometazolin', med: true },
  { id: 'med', name: 'Anderes Medikament', hint: 'alles, was oben nicht passt', med: true },
  // A410 (Enrico 20.12. 08:18 „fehlt da sonst noch was?“, 08:21 „mach sie mit rein. Was ist mit Asthma und Flüssigen Sachen wie Hustensaft“): nur im Bereich Medikamente
  { id: 'gaba', name: 'Pregabalin oder Gabapentin', hint: 'können abhängig machen und dämpfen', med: true },
  { id: 'stim', name: 'Stimulanzien', hint: 'zum Beispiel Methylphenidat oder Amphetamin auf Rezept', med: true },
  { id: 'antih', name: 'Antihistaminika', hint: 'gegen Allergie, auch rezeptfreie Schlafhilfen wie Diphenhydramin oder Doxylamin', med: true },
  { id: 'psych', name: 'Antidepressiva oder Neuroleptika', hint: 'Psychopharmaka, manche dämpfen', med: true },
  { id: 'husten', name: 'Husten und Erkältung', hint: 'auch Säfte und Tropfen; mit Codein oder Dihydrocodein bitte unter „Opioide“', med: true },
  { id: 'asthma', name: 'Asthma und Inhalation', hint: 'Sprays, Pulver oder Lösung zum Inhalieren', med: true },
  { id: 'auge', name: 'Augen- oder Ohrentropfen', hint: 'auch Salben für Auge oder Ohr', med: true },
  { id: 'haut', name: 'Salbe oder Creme', hint: 'zum Auftragen auf die Haut, auch Gel und Pflaster', med: true },
  { id: 'abf', name: 'Abführmittel', hint: 'Tabletten, Pulver, Saft oder Zäpfchen', med: true },
  { id: 'hormon', name: 'Hormone', hint: 'zum Beispiel Pille, Schilddrüse oder Insulin', med: true },
  // A419 (Enrico 20.12. 15:58): nur im Bereich Medikamente
  { id: 'magen', name: 'Magen und Darm', hint: 'zum Beispiel Magenschutz wie Pantoprazol oder Omeprazol, auch gegen Übelkeit oder Durchfall; Abführmittel haben eine eigene Art', med: true },
  { id: 'herz', name: 'Herz und Kreislauf', hint: 'zum Beispiel gegen Bluthochdruck, für den Herzrhythmus, zur Blutverdünnung oder gegen Cholesterin', med: true },
  { id: 'ghb', name: 'GHB oder GBL', hint: 'auch „Liquid Ecstasy“ genannt' },
  { id: 'droge', name: 'Andere Droge', hint: 'ohne Menge, denn eine sichere gibt es nicht' },
  { id: 'eigen', name: 'Etwas anderes', hint: 'eine Gewohnheit, die du mitzählen möchtest', unit: ['Mal', 'Mal'], max: 80 },
];
export const groupOf = (id: string): Group => GROUPS.find((g) => g.id === id)!;

/** Übliche Werte bei Cannabis, beim Eintragen schon ausgefüllt */
export type Weed = Pick<Habit, 'gr' | 'thc' | 'cbd'>;
export const cleanWeed = (x: unknown): Weed | undefined => { if (!isObj(x)) return undefined; const gr = num(x.gr, 0.01, 50), thc = num(x.thc, 0, 100), cbd = num(x.cbd, 0, 100); const o = { ...(gr !== undefined ? { gr } : {}), ...(thc !== undefined ? { thc } : {}), ...(cbd !== undefined ? { cbd } : {}) }; return Object.keys(o).length ? o : undefined; };
export const WAYS = ['geraucht', 'vaporisiert', 'gegessen'] as const;
export type Way = (typeof WAYS)[number];
/** Ergebnis eines Fragebogens: nur Tag und Punkte, nie die Antworten. `gone` = gelöscht, nur die Kennung bleibt */
export type TestId = 'audit' | 'fager' | 'assist';
export interface Test { id: string; kind: TestId; day: string; points: number; /** Stoff beim ASSIST */ sub?: string; created: number; changed?: number; gone?: true }

/** `ml`/`vol` je Getränk bei Alkohol, `mg` je Portion bei Koffein */
export interface HabitTile { id: string; group: GroupId; name: string; ml?: number; vol?: number; mg?: number; /** A409 (Doc A409 K6): Vorgabe selbst festgelegt – geht vor „wie letztes Mal“; `from` = vorgegebene Kachel, aus der sie entstand (Größen-Knöpfe) */ set?: true; from?: string; /** A380 (SC5): Strichcode, wenn die Kachel darüber angelegt wurde – ein Code gehört zu genau einer Kachel oder einem Produkt */ code?: string }
export interface Habit { id: string; day: string; time: string; group: GroupId; name: string; /** Anzahl; fehlt bei Medikamenten und Drogen */ n?: number; ml?: number; vol?: number; mg?: number; /** Menge in eigenen Worten (nur Medikamente) */ dose?: string; /** A398 (Enrico 19.12. 18:09): Stärke, eigenes Feld statt im Namen, z. B. „7,5 mg“ (nur Medikamente) */ str?: string; /** Cannabis: wie genommen (Enrico 17.12. 16:53) */ way?: Way; /** Cannabis: Gramm je Mal, THC und CBD in % (Enrico 17.12. 16:56) */ gr?: number; thc?: number; cbd?: number; /** ärztlich verordnet */ rx?: true; note?: string; created: number; changed?: number }
export interface HabitSet { /** Einwilligung: wann und zu welchem Text */ ok?: { at: number; v: number }; /** alles bis hierhin ist gelöscht (ms) */ wiped?: number; tiles?: HabitTile[]; /** Einordnung und Hinweise aus – die Warnung beim Mischen bleibt */ plain?: true; /** gelesene Hinweise und angebotene Fragebögen: Schlüssel → Tag */ seen?: Record<string, string>; /** Ergebnisse der Fragebögen (screen.ts) */ tests?: Test[]; /** Ziel: so viele Tage ohne Alkohol in 7 Tagen */ free?: number; /** übliche Werte bei Cannabis */ weed?: Weed; /** A399 (Enrico 19.12. 18:30): aus „Zuletzt genommen“ entfernt – Schlüssel `recentKey` → wann (ms); die Einträge selbst bleiben */ hidden?: Record<string, number>; changed?: number }
/** Ändert sich der Text der Einwilligung inhaltlich, steigt die Zahl – dann wird neu gefragt */
export const CONSENT = 1;

const t = (id: string, group: GroupId, name: string, o: Partial<HabitTile> = {}): HabitTile => ({ id, group, name, ...o });
export const PRESETS: HabitTile[] = [
  t('bier', 'alk', 'Bier', { ml: 330, vol: 5 }), t('wein', 'alk', 'Wein', { ml: 150, vol: 12 }), t('schnaps', 'alk', 'Schnaps', { ml: 20, vol: 38 }), t('zig', 'nik', 'Zigarette'), t('vape', 'vape', 'Vape'), t('koff', 'koff', 'Koffein', { mg: 100 }),
  t('can', 'can', 'Cannabis'), t('schmerz', 'schmerz', 'Schmerzmittel'), t('benzo', 'benzo', 'Schlaf- und Beruhigungsmittel'), t('nase', 'nase', 'Nasenspray'),
  t('sekt', 'alk', 'Sekt', { ml: 100, vol: 11 }),
  t('kombi', 'kombi', 'Kombinierte Schmerzmittel'), t('opi', 'opi', 'Opioide'), t('med', 'med', 'Anderes Medikament'), t('ghb', 'ghb', 'GHB oder GBL'), t('droge', 'droge', 'Andere Droge'),
];
/** S3: das steht ab Werk bereit; Schnaps seit A364 (Enrico 17.12. 16:52) */
export const START = PRESETS.slice(0, 10);
/**
 * A364 (Enrico 17.12. 16:50): Auf der Kachel steht nur der Name, Größe und Stärke wählt man erst im Fenster. Gespeicherte Kacheln aus A363 („Bier
 * 0,33 l“) bekommen hier den neuen Namen; „Bier 0,5 l“ ist jetzt eine Größe von „Bier“.
 */
export function tilesOf(p: Pick<Profile, 'habitSet'>): HabitTile[] {
  const l = (p.habitSet?.tiles ?? START).map((x) => PRESETS.find((y) => y.id === (x.id === 'bier5' ? 'bier' : x.id)) ?? x);
  return l.filter((x, i) => l.findIndex((y) => y.id === x.id) === i);
}
/** Übliche Größen (ml, beim Koffein mg) zum Antippen */
const SIZES: Record<string, number[]> = { bier: [200, 330, 500, 1000], wein: [100, 150, 200, 250], sekt: [100, 200], schnaps: [20, 40], koff: [50, 80, 100, 200] };
/** Fertige Kachel zu einer Kachel oder einem Eintrag, auch zu alten Namen mit Größe; eigene Kacheln haben ihre feste Größe */
export const presetOf = (x: Pick<HabitTile, 'id' | 'group' | 'name'> & { from?: string }): HabitTile | undefined => PRESETS.find((y) => y.id === x.id || (!!x.from && y.id === x.from)) ?? (x.id ? undefined : PRESETS.find((y) => SIZES[y.id] && y.group === x.group && (x.name === y.name || x.name.startsWith(`${y.name} `))));
export const sizesOf = (x: Pick<HabitTile, 'id' | 'group' | 'name'> & { from?: string }): number[] => SIZES[presetOf(x)?.id ?? ''] ?? [];
/** Zuletzt gewählte Größe und Stärke – beim nächsten Mal schon eingestellt */
export function lastSize(p: Pick<Profile, 'habits'>, x: HabitTile): Pick<HabitTile, 'ml' | 'vol' | 'mg'> {
  const h = (p.habits ?? []).filter((y) => presetOf({ id: '', group: y.group, name: y.name })?.id === x.id && (y.ml || y.mg)).sort((a, b) => b.created - a.created)[0];
  return h ? { ml: h.ml, vol: h.vol, mg: h.mg } : { ml: x.ml, vol: x.vol, mg: x.mg };
}
export const agreed = (p: Pick<Profile, 'habitSet'>): boolean => p.habitSet?.ok?.v === CONSENT;

const setOf = (x: HabitSet): HabitSet | undefined => { const y = Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined)) as HabitSet; return Object.keys(y).length ? y : undefined; };
export const editSet = (p: Profile, part: Partial<HabitSet>): Profile => ({ ...p, habitSet: setOf({ ...p.habitSet, ...part, changed: Date.now() }) });
export const agree = (p: Profile): Profile => editSet(p, { ok: { at: Math.max(Date.now(), (p.habitSet?.wiped ?? 0) + 1), v: CONSENT } });
/** Einwilligung zurücknehmen: alles weg. `everywhere` hinterlässt die Löschmarke für die anderen Geräte. */
export function wipe(p: Profile, everywhere: boolean): Profile {
  const { habits, habitSet, ...rest } = p;
  const at = Math.max(Date.now(), habitSet?.wiped ?? 0, ...(habits ?? []).map((x) => x.created));
  // A373: ärztliche Werte zu Alkohol und Koffein gehen mit
  return { ...rest, soll: cleanSoll(p.soll, false), ...(everywhere || habitSet?.wiped ? { habitSet: { wiped: everywhere ? at : habitSet!.wiped! } } : {}) };
}
export const habitsOf = (p: Profile, day: string): Habit[] => (p.habits ?? []).filter((x) => x.day === day).sort((a, b) => (a.time || '99').localeCompare(b.time || '99') || a.created - b.created);
/** Ohne Einwilligung wird nichts gespeichert */
export const putHabit = (p: Profile, x: Habit): Profile => { if (!agreed(p)) return p; const l = p.habits ?? []; return { ...p, habits: l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...x, changed: Date.now() } : y)) : [...l, { ...x, created: Math.max(x.created, (p.habitSet?.wiped ?? 0) + 1) }] }; };
export const dropHabit = (p: Profile, id: string): Profile => { const l = (p.habits ?? []).filter((x) => x.id !== id); return { ...p, habits: l.length ? l : undefined }; };

// ---------------------------------------------------------------- Prüfen, Zusammenführen, Laden
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? x : undefined);
const known = (x: unknown): boolean => GROUPS.some((g) => g.id === x);
const amounts = (x: Record<string, unknown>) => { const ml = num(x.ml, 1, 5000), vol = num(x.vol, 0.1, 96), mg = num(x.mg, 1, 2000); return { ...(ml && vol ? { ml, vol } : {}), ...(mg ? { mg } : {}) }; };
const cleanTests = (x: unknown, wiped = 0): Test[] | undefined => {
  const l = (Array.isArray(x) ? x : []).filter((t) => isObj(t) && typeof t.id === 'string' && ['audit', 'fager', 'assist'].includes(String(t.kind)) && num(t.points, 0, 40) !== undefined && (Number(t.created) || 0) > wiped && (t.gone === true || /^\d{4}-\d{2}-\d{2}$/.test(String(t.day))) && (t.gone === true || t.kind !== 'assist' || typeof t.sub === 'string')) as unknown as Test[];
  return l.length ? l : undefined;
};
export function cleanSet(x: unknown): HabitSet | undefined {
  if (!isObj(x)) return undefined;
  const wiped = num(x.wiped, 1, 1e14); const ok = isObj(x.ok) && num(x.ok.at, 1, 1e14) && num(x.ok.v, 1, 99) ? { at: Number(x.ok.at), v: Number(x.ok.v) } : undefined;
  const valid = ok && ok.at > (wiped ?? 0) ? ok : undefined;
  if (!valid) return setOf({ wiped }); // ohne Einwilligung bleibt nur die Löschmarke
  const tiles = Array.isArray(x.tiles) ? x.tiles.filter((y) => isObj(y) && typeof y.id === 'string' && typeof y.name === 'string' && known(y.group)).map((y) => { const code = typeof y.code === 'string' ? cleanCode(y.code) : null; return { id: y.id, group: y.group, name: y.name, ...amounts(y), ...(code ? { code } : {}), ...(y.set === true ? { set: true } : {}), ...(typeof y.from === 'string' && y.from ? { from: y.from } : {}) } as HabitTile; }) : undefined;
  const seen = isObj(x.seen) ? (Object.fromEntries(Object.entries(x.seen).filter(([, v]) => typeof v === 'string')) as Record<string, string>) : undefined;
  return setOf({ ok: valid, wiped, tiles, plain: x.plain === true ? true : undefined, seen: seen && Object.keys(seen).length ? seen : undefined, tests: cleanTests(x.tests, wiped), hidden: cleanHidden(x.hidden), free: num(x.free, 1, 7), weed: cleanWeed(x.weed), changed: num(x.changed, 1, 1e14) });
}
/**
 * A398 (Enrico 19.12. 18:09 „Mir fehlt eine Historie bei den Gewohnheiten … immer wieder den Namen eingeben … die Stärke gesondert“):
 * Stärke am Ende eines Namens erkennen – so trennen sich auch alte Einträge wie „Zopiclon 7,5 mg“ in Name und Stärke.
 */
const STR_AT_END = /^(.*\S)\s+(\d+(?:[.,]\d+)?\s?(?:mg|µg|mcg|g|ml|%|i\.\s?e\.|ie))$/i;
export function splitStr(text: string): { name: string; str?: string } {
  const t = text.trim().replace(/\s+/g, ' '); const m = STR_AT_END.exec(t);
  return m ? { name: m[1]!, str: m[2]! } : { name: t };
}
/** Name und Stärke zusammen, wie sie in Liste, Bericht und Historie stehen */
export const habitTitle = (h: Pick<Habit, 'name' | 'str'>): string => [h.name, h.str].filter(Boolean).join(' ');
export interface Recent { name: string; str?: string; dose?: string; rx?: true }
/** Historie je Gruppe: zuletzt genutzte Namen mit Stärke, neueste zuerst, jeder einmal; der Gruppenname allein zählt nicht */
export function recentOf(p: { habits?: Habit[]; habitSet?: HabitSet }, group: GroupId, max = 6): Recent[] {
  const g = groupOf(group); const seen = new Set<string>(); const out: Recent[] = []; const hid = p.habitSet?.hidden ?? {};
  for (const h of [...(p.habits ?? [])].filter((y) => y.group === group).sort((a, b) => (b.day + (b.time || '')).localeCompare(a.day + (a.time || '')) || b.created - a.created)) {
    if (!h.name.trim() || h.name === g.name) continue;
    const sp = h.str ? { name: h.name.trim(), str: h.str } : splitStr(h.name);
    const key = habitTitle(sp).toLocaleLowerCase('de'); if (seen.has(key)) continue; seen.add(key);
    if ((hid[recentKey(group, habitTitle(sp))] ?? 0) >= (h.changed ?? h.created)) continue; // A399: entfernt – kommt erst mit einem neueren Eintrag wieder
    out.push({ ...sp, ...(h.dose?.trim() ? { dose: h.dose.trim() } : {}), ...(h.rx ? { rx: true as const } : {}) });
    if (out.length >= max) break;
  }
  return out;
}
/** Braucht die geprüften Einstellungen: ohne Einwilligung und vor der Löschmarke bleibt nichts */
export function cleanHabits(x: unknown, set: HabitSet | undefined): Habit[] | undefined {
  if (!set?.ok || !Array.isArray(x)) return undefined;
  const l = x.filter((h) => isObj(h) && typeof h.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(String(h.day)) && known(h.group) && typeof h.name === 'string' && (Number(h.created) || 0) > (set.wiped ?? 0)) as Record<string, unknown>[];
  return l.length ? l.map(({ ml: _a, vol: _b, mg: _c, n, rx, way, gr, thc, cbd, str, ...h }) => ({ ...h, ...(typeof str === 'string' && str.trim() ? { str: str.trim().slice(0, 40) } : {}), ...amounts({ ml: _a, vol: _b, mg: _c }), ...(num(n, 0.01, 1000) ? { n } : {}), ...(rx === true ? { rx } : {}), ...(h.group === 'can' && WAYS.includes(way as Way) ? { way } : {}), ...(h.group === 'can' ? cleanWeed({ gr, thc, cbd }) : {}), time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h.time)) ? h.time : '', created: Number(h.created) || 0 }) as Habit) : undefined;
}
/** Je Ergebnis gilt der neuere Stand; ein gelöschtes kommt nicht zurück */
export function mergeTests(a: Test[] = [], b: Test[] = []): Test[] { const m = new Map(a.map((t) => [t.id, t])); for (const t of b) { const o = m.get(t.id); if (!o || (!o.gone && (t.changed ?? t.created) > (o.changed ?? o.created))) m.set(t.id, t); } return [...m.values()].sort((x, y) => x.created - y.created || (x.id < y.id ? -1 : 1)); }
/** Beide Geräte haben die Einstellungen geändert: die spätere Löschung gilt immer, sonst der neuere Stand */
export function mergeSet(a: HabitSet, b: HabitSet): HabitSet {
  const wiped = Math.max(a.wiped ?? 0, b.wiped ?? 0) || undefined;
  const [x, y] = (b.changed ?? 0) > (a.changed ?? 0) ? [b, a] : [a, b];
  const ok = [x.ok, y.ok].filter((o) => o && o.at > (wiped ?? 0)).sort((m, n) => n!.at - m!.at)[0];
  return cleanSet({ ...y, ...x, plain: x.plain, free: x.free, weed: x.weed, ok, wiped, seen: { ...y.seen, ...x.seen }, hidden: mergeHidden(x.hidden, y.hidden), tests: mergeTests(x.tests, y.tests) }) ?? {};
}
/**
 * Datei laden oder Profile zusammenlegen: Gewohnheiten kommen nur mit, wenn hier eine Einwilligung gilt (`trust`: beide Seiten
 * gehören sicher derselben Person und dort gilt eine). Fehlt der Bereich in der Datei, bleibt hier alles, wie es ist.
 */
export function takeHabits(into: Profile, here: Profile, file: Pick<Profile, 'habits' | 'habitSet'>, trust = false): Profile {
  const { habits: _h, habitSet: _s, ...rest } = into;
  const keep = { ...rest, ...(here.habits ? { habits: here.habits } : {}), ...(here.habitSet ? { habitSet: here.habitSet } : {}) } as Profile;
  if (!file.habits?.length && !file.habitSet?.ok) return keep;
  if (!agreed(here) && !(trust && agreed(file))) return keep;
  const p = agreed(here) ? keep : agree(keep);
  // Wer Gelöschtes bewusst wieder lädt, bekommt es zurück: neu datiert, damit die Löschmarke es nicht gleich wieder nimmt
  const after = p.habitSet!.wiped ?? 0; const m = new Map((p.habits ?? []).map((x) => [x.id, x])); const at = (x: Habit) => x.changed ?? x.created;
  for (const x of file.habits ?? []) { const y = m.get(x.id); if (!y || at(x) > at(y)) m.set(x.id, x.created > after ? x : { ...x, created: after + 1 }); }
  const tests = mergeTests(p.habitSet!.tests, (file.habitSet?.tests ?? []).filter((t) => !t.gone).map((t) => (t.created > after ? t : { ...t, created: after + 1 })));
  const tiles = [...tilesOf(p), ...(file.habitSet?.tiles ? tilesOf(file) : []).filter((x) => !tilesOf(p).some((y) => y.id === x.id))];
  return { ...p, ...(m.size ? { habits: [...m.values()] } : {}), habitSet: { ...p.habitSet, ...(tests.length ? { tests } : {}), ...(p.habitSet!.tiles || file.habitSet?.tiles ? { tiles } : {}) } };
}
/** Alter Stand kommt zurück (Rückgängig beim Abgleich): Gelöschtes bleibt trotzdem gelöscht */
export function keepWiped(old: Profile, wiped: number | undefined): Profile {
  if (!wiped) return old;
  const set = cleanSet({ ...old.habitSet, wiped: Math.max(wiped, old.habitSet?.wiped ?? 0) });
  return { ...old, habitSet: set, habits: cleanHabits(old.habits, set), soll: cleanSoll(old.soll, set?.ok?.v === CONSENT) };
}

/** A380 (SC4/SC5): eigene Gewohnheits-Kachel zu einem Strichcode */
export const habitByCode = (p: Pick<Profile, 'habitSet'>, code: string): HabitTile | undefined => (p.habitSet?.tiles ?? []).find((t) => t.code === code);
/** A380: neue Kachel mit Strichcode anlegen (nur mit Einwilligung) – steht danach unter „Gewohnheiten“ */
export const addHabitTile = (p: Profile, t: HabitTile): Profile => (agreed(p) ? editSet(p, { tiles: [...tilesOf(p), t] }) : p);
/** A380: Strichcode von der Kachel nehmen (er wandert zu einem Produkt unter Essen oder Trinken) */
export const dropHabitCode = (p: Profile, code: string): Profile => (p.habitSet?.tiles?.some((t) => t.code === code) ? editSet(p, { tiles: tilesOf(p).map(({ code: c, ...t }) => (c === code ? t : { ...t, ...(c ? { code: c } : {}) })) }) : p);
/** A399: Für „Eigene Kachel anlegen“ – zuletzt Eingetragenes der Gruppe, das noch keine eigene Kachel ist (Name mit Stärke) */
export function untiledOf(p: Pick<Profile, 'habitSet' | 'habits'>, group: GroupId, max = 6): string[] {
  const have = new Set(tilesOf(p).filter((t) => t.group === group).map((t) => t.name.trim().toLocaleLowerCase('de')));
  return recentOf(p, group, max + have.size).map(habitTitle).filter((t) => !have.has(t.toLocaleLowerCase('de'))).slice(0, max);
}
/** A399: Eigene Kachel mit Name und Stärke („Zopiclon 7,5 mg“) – beim Eintragen stehen beide schon da; fertige Kacheln und der Gruppenname allein nicht */
/** A401 (MB9): vorgegebene Kachel (zieht beim Umzug nicht mit) */
export const isPresetTile = (t: { id: string }): boolean => PRESETS.some((y) => y.id === t.id);
export const fromOwnTile = (t: HabitTile): { name: string; str?: string } => (PRESETS.some((y) => y.id === t.id) || t.name.trim() === groupOf(t.group).name ? { name: '' } : splitStr(t.name));
// ---------------------------------------------------------------- A399 (Enrico 19.12. 18:30): Einzelne aus „Zuletzt genommen“ entfernen
/** Schlüssel je Gruppe und Name mit Stärke, unabhängig von Groß- und Kleinschreibung */
export const recentKey = (group: GroupId, title: string): string => `${group}|${title.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de')}`;
const HIDDEN_MAX = 200;
function cleanHidden(x: unknown): Record<string, number> | undefined {
  if (!isObj(x)) return undefined;
  const l = Object.entries(x).filter(([k, v]) => k.length <= 200 && k.includes('|') && typeof v === 'number' && v > 0 && v < 1e14).sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, HIDDEN_MAX);
  return l.length ? (Object.fromEntries(l) as Record<string, number>) : undefined;
}
function mergeHidden(a?: Record<string, number>, b?: Record<string, number>): Record<string, number> | undefined {
  const m: Record<string, number> = { ...a }; for (const [k, v] of Object.entries(b ?? {})) m[k] = Math.max(m[k] ?? 0, v); return cleanHidden(m);
}
/** Nimmt einen Knopf aus „Zuletzt genommen“ – die Einträge bleiben, wie sie sind. Ein späterer Eintrag mit demselben Namen bringt ihn zurück. */
export const hideRecent = (p: Profile, group: GroupId, title: string): Profile => (agreed(p) ? editSet(p, { hidden: { ...p.habitSet?.hidden, [recentKey(group, title)]: Date.now() } }) : p);
/** Rückgängig: Knopf wieder zeigen */
export const showRecent = (p: Profile, group: GroupId, title: string): Profile => { const { [recentKey(group, title)]: _, ...rest } = p.habitSet?.hidden ?? {}; return agreed(p) ? editSet(p, { hidden: Object.keys(rest).length ? rest : undefined }) : p; };

/**
 * A409 (Doc A409 K6, Enrico 20.12. 07:46): Kachel ändern – Name, Größe, % vol, Koffein. Eine vorgegebene Kachel wird dabei zu einer eigenen
 * an derselben Stelle (`from` behält die Größen-Knöpfe). `set` macht die Werte zur Vorgabe (vor „wie letztes Mal“). Einträge bleiben, wie sie sind.
 */
export function editHabitTile(p: Profile, id: string, next: Pick<HabitTile, 'name' | 'ml' | 'vol' | 'mg'>): Profile {
  if (!agreed(p) || !next.name.trim()) return p;
  const list = tilesOf(p); const i = list.findIndex((x) => x.id === id); if (i < 0) return p;
  const old = list[i]!; const preset = PRESETS.some((y) => y.id === old.id);
  const { ml: _m, vol: _v, mg: _g, ...keep } = old;
  const nu: HabitTile = { ...(preset ? { id: newHabitId(), group: old.group, from: old.id } : keep), name: next.name.trim(), ...(next.ml ? { ml: next.ml } : {}), ...(next.vol ? { vol: next.vol } : {}), ...(next.mg ? { mg: next.mg } : {}), set: true };
  if (old.code) nu.code = old.code;
  return editSet(p, { tiles: list.map((x, j) => (j === i ? nu : x)) });
}
const newHabitId = (): string => `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
