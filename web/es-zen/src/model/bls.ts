/**
 * A419 (Doc A418 N2/N6, F-282): Bundeslebensmittelschlüssel 4.0 als weitere Datenquelle – 7.140 Lebensmittel, Werte je 100 g essbarem Anteil,
 * auch gegarte Formen. Die Daten liegen in ES-zen selbst (`blsData.json`, erzeugt mit `bls/convert.py` aus der Originaldatei), kein Netzzugriff.
 * Geladen wird erst bei Bedarf (`loadBls`) – der Start bleibt schnell. Kennung `bls-<BLS-Code>`; Einträge und Gerichte zeigen nur darauf,
 * die Werte selbst werden nie in Profile kopiert (beim Teilen geht der Verweis mit, Doc A418 „Was später davon abhängt“).
 * Lizenz CC BY 4.0: Quelle steht am Treffer, in der Datenschutzerklärung, im Handbuch und auf geteilten Tabellen (`BLS_SOURCE`).
 * Getränke (Gruppen N, P): der BLS nennt Werte je 100 g; ES-zen setzt sie wie bei allen Getränken 100 ml gleich (Hinweis `BLS_ML`).
 */
import type { Nutrients, NutrientId } from './data';
import { EXTRA_GROUPS, type Extra } from './extras';

export const BLS_PREFIX = 'bls-';
export const BLS_SHORT = 'BLS 4.0';
export const BLS_SOURCE = {
  name: 'Bundeslebensmittelschlüssel (BLS) 4.0, Max Rubner-Institut',
  cite: 'Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 – Deutsche Nährstoffdatenbank. Karlsruhe. DOI 10.25826/Data20251217-134202-0',
  license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/deed.de', url: 'https://blsdb.de',
  changes: 'Auswahl von Nährstoffen, einige in andere Einheiten umgerechnet, Werte unter der Nachweisgrenze als 0',
};
export const BLS_ML = 'Der BLS nennt Werte je 100 g; bei Getränken rechnet ES-zen sie wie 100 ml.';
const DRINK = new Set(['N', 'P']);
const CORE_IDS: NutrientId[] = ['kcal', 'fett', 'gesf', 'kh', 'zucker', 'ballast', 'eiweiss', 'salz'];

export interface BlsItem { id: string; code: string; name: string; group: string; cat: 'essen' | 'trinken'; base: 'g' | 'ml'; per100: Nutrients; kj?: number; extra?: Extra[] }
interface Raw { v: string; groups: Record<string, string>; extra: [string, string][]; items: (string | number | null)[][] }

let items: BlsItem[] | null = null;
let byId = new Map<string, BlsItem>();
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const ALL_EXTRA = EXTRA_GROUPS.flatMap((g) => g.items);

export function parseBls(raw: Raw): BlsItem[] {
  const ex = raw.extra.map(([n, u]) => ALL_EXTRA.find((x) => x.name === n && x.unit === u));
  return raw.items.map((r) => {
    const code = String(r[0]); const k = code[0]!; const drink = DRINK.has(k);
    const [kj, ...core] = r.slice(2, 11) as (number | null)[];
    const per100 = Object.fromEntries(CORE_IDS.flatMap((id, i) => (core[i] == null ? [] : [[id, { v: core[i]! }]]))) as Nutrients;
    const extra = r.slice(11).flatMap((v, i): Extra[] => (v == null || !ex[i] ? [] : [{ ...ex[i]!, val: { v: Number(v) } }]));
    return { id: BLS_PREFIX + code, code, name: String(r[1]), group: raw.groups[k] ?? '', cat: drink ? 'trinken' : 'essen', base: drink ? 'ml' : 'g', per100, ...(kj == null ? {} : { kj }), ...(extra.length ? { extra } : {}) };
  });
}
/** Für Tests und für den Fall, dass die Daten schon da sind */
export function setBls(list: BlsItem[]): void { items = list; byId = new Map(list.map((x) => [x.id, x])); subs.forEach((f) => f()); }
export const isBls = (ref: string | undefined): boolean => !!ref?.startsWith(BLS_PREFIX);
export const blsReady = (): boolean => items !== null;
export const blsAll = (): BlsItem[] => items ?? [];
export const blsById = (ref: string | undefined): BlsItem | undefined => (ref ? byId.get(ref) : undefined);
/** Lädt die Daten einmal; danach melden sich alle, die zuhören (`onBls`) */
export function loadBls(): Promise<void> {
  return (loading ??= import('./blsData.json?raw').then((m) => setBls(parseBls(JSON.parse(m.default) as Raw))).catch((e: unknown) => { loading = null; throw e; }));
}
export function onBls(f: () => void): () => void { subs.add(f); return () => { subs.delete(f); }; }
/** Kommt in den Daten irgendwo ein Verweis auf den BLS vor? Dann gleich beim Start laden, damit Summen stimmen */
export const usesBls = (text: string): boolean => text.includes(`"${BLS_PREFIX}`);
