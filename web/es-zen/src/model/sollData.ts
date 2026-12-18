/**
 * A373 (Doc A372, F6 und F10): was zum Soll im Profil steht. Eigenes Modul ohne Abhängigkeiten, damit `data.ts`, `aims.ts` und `soll.ts`
 * es gleichermaßen nutzen können. Ärztlich Festgelegtes geht immer vor – auch außerhalb der Rasten und auch als Höchstwert.
 */
export const SOLL_IDS = ['trinken', 'bewegung', 'essen', 'ruhe', 'books', 'koff', 'alk', 'arbeit', 'ballast', 'salz', 'eiweiss', 'schlaf', 'kcal', 'gewicht'] as const;
export type SollId = (typeof SOLL_IDS)[number];
/** Ärztlich festgelegt: Wert in der Einheit des Bereichs (ml, Min., mg, g, Min. Arbeit), Mindest- oder Höchstwert, seit wann, freiwilliger Vermerk */
export interface Arzt { v: number; max?: true; day: string; note?: string }
export interface SollSet {
  arzt?: Partial<Record<SollId, Arzt>>;
  /** Ringe zum Soll aus (F6) */
  off?: true;
  /** Warnfarbe über Grenzen aus – das Wort bleibt (Farbe nie allein) */
  calm?: true;
}
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
/** Alkohol und Koffein sind Gewohnheiten: ohne Einwilligung nicht gespeichert, nie im verbundenen Ordner (`habits = false`) */
export const HABIT_SOLL: SollId[] = ['koff', 'alk'];
export function cleanSoll(x: unknown, habits = true): SollSet | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>; const a = (o.arzt && typeof o.arzt === 'object' ? o.arzt : {}) as Record<string, unknown>;
  const arzt = Object.fromEntries(SOLL_IDS.filter((id) => habits || !HABIT_SOLL.includes(id)).flatMap((id) => {
    const y = a[id] as Partial<Arzt> | undefined;
    if (!y || typeof y.v !== 'number' || !Number.isFinite(y.v) || y.v <= 0 || y.v > 1e6 || !isDay(y.day)) return [];
    return [[id, { v: y.v, ...(y.max === true ? { max: true as const } : {}), day: y.day, ...(typeof y.note === 'string' && y.note.trim() ? { note: y.note.slice(0, 300) } : {}) }]];
  }));
  const out: SollSet = { ...(Object.keys(arzt).length ? { arzt } : {}), ...(o.off === true ? { off: true as const } : {}), ...(o.calm === true ? { calm: true as const } : {}) };
  return Object.keys(out).length ? out : undefined;
}
export const arztOf = (p: { soll?: SollSet }, id: SollId): Arzt | undefined => p.soll?.arzt?.[id];
