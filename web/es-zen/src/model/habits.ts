/**
 * A363 (F-282, Doc „Alkohol, Zigaretten, Medikamente … einschätzen“, S1–S10): Bereich „Gewohnheiten“ – reine Logik.
 * Wie die Körperwerte eigene Felder am Profil (`habits`, `habitSet`), nie unter `entries`. Ohne Einwilligung (`ok`) wird nichts
 * gespeichert und nichts gerechnet. Zurücknehmen löscht alles; `wiped` sagt den anderen Geräten, was bei ihnen wegmuss – auch
 * einem, das lange offline war (sonst schlüge „Ändern schlägt Löschen“ das Löschen).
 * Feste Schutzregeln: nie zum plötzlichen Aufhören raten · Verordnetes ist Sache der Praxis · keine Menge bei illegalen Drogen ·
 * unter der Grenze kein Lob und kein „noch … übrig“ · die Warnung beim Mischen ist nicht abschaltbar.
 */
import type { Profile } from './data';

export type GroupId = 'alk' | 'nik' | 'vape' | 'koff' | 'can' | 'schmerz' | 'kombi' | 'opi' | 'benzo' | 'nase' | 'med' | 'ghb' | 'droge' | 'eigen';
export interface Group { id: GroupId; name: string; hint: string; /** gezählt wird in … ; ohne = keine Menge */ unit?: [string, string]; max?: number; step?: number; /** Medikament: nur die Gruppe ist Pflicht (S6) */ med?: true }
export const GROUPS: Group[] = [
  { id: 'alk', name: 'Alkohol', hint: 'Bier, Wein, Sekt, Schnaps', unit: ['Getränk', 'Getränke'], max: 20, step: 0.5 },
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
  { id: 'ghb', name: 'GHB oder GBL', hint: 'auch „Liquid Ecstasy“ genannt' },
  { id: 'droge', name: 'Andere Droge', hint: 'ohne Menge, denn eine sichere gibt es nicht' },
  { id: 'eigen', name: 'Etwas anderes', hint: 'eine Gewohnheit, die du mitzählen möchtest', unit: ['Mal', 'Mal'], max: 80 },
];
export const groupOf = (id: string): Group => GROUPS.find((g) => g.id === id)!;

/** `ml`/`vol` je Getränk bei Alkohol, `mg` je Portion bei Koffein */
export interface HabitTile { id: string; group: GroupId; name: string; ml?: number; vol?: number; mg?: number }
export interface Habit { id: string; day: string; time: string; group: GroupId; name: string; /** Anzahl; fehlt bei Medikamenten und Drogen */ n?: number; ml?: number; vol?: number; mg?: number; /** Menge in eigenen Worten (nur Medikamente) */ dose?: string; /** ärztlich verordnet */ rx?: true; note?: string; created: number; changed?: number }
export interface HabitSet { /** Einwilligung: wann und zu welchem Text */ ok?: { at: number; v: number }; /** alles bis hierhin ist gelöscht (ms) */ wiped?: number; tiles?: HabitTile[]; /** Einordnung und Hinweise aus – die Warnung beim Mischen bleibt */ plain?: true; /** gelesene Hinweise: Schlüssel → Tag */ seen?: Record<string, string>; changed?: number }
/** Ändert sich der Text der Einwilligung inhaltlich, steigt die Zahl – dann wird neu gefragt */
export const CONSENT = 1;

const t = (id: string, group: GroupId, name: string, o: Partial<HabitTile> = {}): HabitTile => ({ id, group, name, ...o });
export const PRESETS: HabitTile[] = [
  t('bier', 'alk', 'Bier 0,33 l', { ml: 330, vol: 5 }), t('wein', 'alk', 'Wein 0,15 l', { ml: 150, vol: 12 }), t('zig', 'nik', 'Zigarette'), t('vape', 'vape', 'Vape'), t('koff', 'koff', 'Koffein 100 mg', { mg: 100 }),
  t('can', 'can', 'Cannabis'), t('schmerz', 'schmerz', 'Schmerzmittel'), t('benzo', 'benzo', 'Schlaf- und Beruhigungsmittel'), t('nase', 'nase', 'Nasenspray'),
  t('bier5', 'alk', 'Bier 0,5 l', { ml: 500, vol: 5 }), t('sekt', 'alk', 'Sekt 0,1 l', { ml: 100, vol: 11 }), t('schnaps', 'alk', 'Schnaps 2 cl', { ml: 20, vol: 38 }),
  t('kombi', 'kombi', 'Kombinierte Schmerzmittel'), t('opi', 'opi', 'Opioide'), t('med', 'med', 'Anderes Medikament'), t('ghb', 'ghb', 'GHB oder GBL'), t('droge', 'droge', 'Andere Droge'),
];
/** S3: das steht ab Werk bereit */
export const START = PRESETS.slice(0, 9);
export const tilesOf = (p: Pick<Profile, 'habitSet'>): HabitTile[] => p.habitSet?.tiles ?? START;
export const agreed = (p: Pick<Profile, 'habitSet'>): boolean => p.habitSet?.ok?.v === CONSENT;

const setOf = (x: HabitSet): HabitSet | undefined => { const y = Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined)) as HabitSet; return Object.keys(y).length ? y : undefined; };
export const editSet = (p: Profile, part: Partial<HabitSet>): Profile => ({ ...p, habitSet: setOf({ ...p.habitSet, ...part, changed: Date.now() }) });
export const agree = (p: Profile): Profile => editSet(p, { ok: { at: Math.max(Date.now(), (p.habitSet?.wiped ?? 0) + 1), v: CONSENT } });
/** Einwilligung zurücknehmen: alles weg. `everywhere` hinterlässt die Löschmarke für die anderen Geräte. */
export function wipe(p: Profile, everywhere: boolean): Profile {
  const { habits, habitSet, ...rest } = p;
  const at = Math.max(Date.now(), habitSet?.wiped ?? 0, ...(habits ?? []).map((x) => x.created));
  return { ...rest, ...(everywhere || habitSet?.wiped ? { habitSet: { wiped: everywhere ? at : habitSet!.wiped! } } : {}) };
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
export function cleanSet(x: unknown): HabitSet | undefined {
  if (!isObj(x)) return undefined;
  const wiped = num(x.wiped, 1, 1e14); const ok = isObj(x.ok) && num(x.ok.at, 1, 1e14) && num(x.ok.v, 1, 99) ? { at: Number(x.ok.at), v: Number(x.ok.v) } : undefined;
  const valid = ok && ok.at > (wiped ?? 0) ? ok : undefined;
  if (!valid) return setOf({ wiped }); // ohne Einwilligung bleibt nur die Löschmarke
  const tiles = Array.isArray(x.tiles) ? x.tiles.filter((y) => isObj(y) && typeof y.id === 'string' && typeof y.name === 'string' && known(y.group)).map((y) => ({ id: y.id, group: y.group, name: y.name, ...amounts(y) }) as HabitTile) : undefined;
  const seen = isObj(x.seen) ? (Object.fromEntries(Object.entries(x.seen).filter(([, v]) => typeof v === 'string')) as Record<string, string>) : undefined;
  return setOf({ ok: valid, wiped, tiles, plain: x.plain === true ? true : undefined, seen: seen && Object.keys(seen).length ? seen : undefined, changed: num(x.changed, 1, 1e14) });
}
/** Braucht die geprüften Einstellungen: ohne Einwilligung und vor der Löschmarke bleibt nichts */
export function cleanHabits(x: unknown, set: HabitSet | undefined): Habit[] | undefined {
  if (!set?.ok || !Array.isArray(x)) return undefined;
  const l = x.filter((h) => isObj(h) && typeof h.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(String(h.day)) && known(h.group) && typeof h.name === 'string' && (Number(h.created) || 0) > (set.wiped ?? 0)) as Record<string, unknown>[];
  return l.length ? l.map(({ ml: _a, vol: _b, mg: _c, n, rx, ...h }) => ({ ...h, ...amounts({ ml: _a, vol: _b, mg: _c }), ...(num(n, 0.01, 1000) ? { n } : {}), ...(rx === true ? { rx } : {}), time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h.time)) ? h.time : '', created: Number(h.created) || 0 }) as Habit) : undefined;
}
/** Beide Geräte haben die Einstellungen geändert: die spätere Löschung gilt immer, sonst der neuere Stand */
export function mergeSet(a: HabitSet, b: HabitSet): HabitSet {
  const wiped = Math.max(a.wiped ?? 0, b.wiped ?? 0) || undefined;
  const [x, y] = (b.changed ?? 0) > (a.changed ?? 0) ? [b, a] : [a, b];
  const ok = [x.ok, y.ok].filter((o) => o && o.at > (wiped ?? 0)).sort((m, n) => n!.at - m!.at)[0];
  return cleanSet({ ...y, ...x, ok, wiped, seen: { ...y.seen, ...x.seen } }) ?? {};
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
  const tiles = [...tilesOf(p), ...(file.habitSet?.tiles ?? []).filter((x) => !tilesOf(p).some((y) => y.id === x.id))];
  return { ...p, ...(m.size ? { habits: [...m.values()] } : {}), habitSet: { ...p.habitSet, ...(p.habitSet!.tiles || file.habitSet?.tiles ? { tiles } : {}) } };
}
/** Alter Stand kommt zurück (Rückgängig beim Abgleich): Gelöschtes bleibt trotzdem gelöscht */
export function keepWiped(old: Profile, wiped: number | undefined): Profile {
  if (!wiped) return old;
  const set = cleanSet({ ...old.habitSet, wiped: Math.max(wiped, old.habitSet?.wiped ?? 0) });
  return { ...old, habitSet: set, habits: cleanHabits(old.habits, set) };
}
