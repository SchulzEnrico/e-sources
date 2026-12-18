/**
 * A371 (F-282, N2): Produkt zu einem Strichcode bei Open Food Facts nachsehen – nur, wenn man es antippt, und jedes Mal neu
 * (deren Regel: eine Abfrage je echtem Scan). Geschickt wird nur die Nummer, nichts aus dem Profil.
 * Die Werte tragen Nutzerinnen und Nutzer dort selbst ein: Sie kommen zur Prüfung ins Formular, nie ungefragt in ein Produkt.
 * Daten: © Open Food Facts contributors, Open Database License (ODbL).
 */
import { type Val } from './units';

export const OFF_NAME = 'Open Food Facts';
export const OFF_CREDIT = '© Open Food Facts contributors, Lizenz ODbL';
export const OFF_PRIVACY = 'https://world.openfoodfacts.org/privacy';
const FIELDS = 'product_name,product_name_de,brands,nutriments,quantity,product_quantity,product_quantity_unit,serving_quantity,serving_quantity_unit,categories_tags';
export const offUrl = (code: string): string => `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`;
/** Produktseite zum Nachlesen (Link, öffnet nur auf Antippen) */
export const offPage = (code: string): string => `https://world.openfoodfacts.org/product/${code}`;

export interface OffFood {
  name: string;
  base: 'g' | 'ml';
  /** je 100 g bzw. ml, nur was dort steht */
  values: Record<string, Val>;
  /** Packungsgröße (Getränke) oder Portion laut Packung */
  portion?: { amount: number; drink: boolean };
  /** A377: Alkohol in % vol, wenn dort angegeben */
  vol?: number;
  /** A380 (SC1): Kategorien dort, z. B. „en:beverages“ – von Freiwilligen eingetragen, nur zum Vorschlagen der Art */
  cats?: string[];
}

const num = (x: unknown): number | null => {
  const n = typeof x === 'string' ? Number(x.replace(',', '.')) : x;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n < 100000 ? n : null;
};
const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
const ML = /\d\s*(ml|cl|dl|l)\b/i;

/** Antwort der Schnittstelle → Werte fürs Formular; null, wenn das Produkt dort fehlt */
export function parseOff(json: unknown): OffFood | null {
  if (!json || typeof json !== 'object') return null;
  const x = json as { status?: unknown; product?: Record<string, unknown> };
  const p = x.product;
  if (x.status !== 1 || !p || typeof p !== 'object') return null;
  const n = (p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {}) as Record<string, unknown>;
  const get = (k: string) => num(n[`${k}_100g`]);
  const values: Record<string, Val> = {};
  const put = (id: string, v: number | null, d: number) => { if (v !== null) values[id] = { v: round(v, d) }; };
  const kj = get('energy-kj') ?? (n['energy_unit'] === 'kcal' ? null : get('energy'));
  put('kcal', get('energy-kcal') ?? (kj !== null ? kj / 4.184 : null), 0);
  put('fett', get('fat'), 1);
  put('gesf', get('saturated-fat'), 1);
  put('kh', get('carbohydrates'), 1);
  put('zucker', get('sugars'), 1);
  put('ballast', get('fiber'), 1);
  put('eiweiss', get('proteins'), 1);
  const sodium = get('sodium');
  put('salz', get('salt') ?? (sodium !== null ? sodium * 2.5 : null), 2);
  const unit = String(p.product_quantity_unit ?? '').toLowerCase();
  const base: 'g' | 'ml' = unit === 'ml' || (!unit && ML.test(String(p.quantity ?? ''))) ? 'ml' : 'g';
  const brand = String(p.brands ?? '').split(',')[0]!.trim();
  const plain = String(p.product_name_de || p.product_name || '').trim();
  const name = plain && brand && !plain.toLowerCase().includes(brand.toLowerCase()) ? `${plain} (${brand})` : plain;
  const pack = num(p.product_quantity), serving = num(p.serving_quantity);
  const servingOk = serving && String(p.serving_quantity_unit ?? (base === 'ml' ? 'ml' : 'g')).toLowerCase() === base;
  const portion = base === 'ml' && pack && pack <= 2000 ? { amount: round(pack, 0), drink: true } : servingOk ? { amount: round(serving!, 1), drink: false } : undefined;
  if (!name && !Object.keys(values).length) return null;
  const vol = get('alcohol');
  const cats = (Array.isArray(p.categories_tags) ? p.categories_tags : []).filter((c): c is string => typeof c === 'string' && /^[a-z]{2}:[a-z0-9-]{1,80}$/.test(c)).slice(0, 60);
  return { name, base, values, ...(portion ? { portion } : {}), ...(vol !== null && vol <= 100 ? { vol: round(vol, 1) } : {}), ...(cats.length ? { cats } : {}) };
}

export type OffResult = { ok: true; food: OffFood } | { ok: false; why: 'missing' | 'offline' | 'error' };
/** Fragt Open Food Facts. Höchstens 12 Sekunden, dann lieber von Hand. */
export async function askOff(code: string, fetcher: typeof fetch = fetch): Promise<OffResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, why: 'offline' };
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), 12_000);
  try {
    const r = await fetcher(offUrl(code), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (r.status === 404) return { ok: false, why: 'missing' };
    if (!r.ok) return { ok: false, why: 'error' };
    const food = parseOff(await r.json());
    return food ? { ok: true, food } : { ok: false, why: 'missing' };
  } catch { return { ok: false, why: navigator?.onLine === false ? 'offline' : 'error' }; } finally { clearTimeout(t); }
}

export const offWhy: Record<'missing' | 'offline' | 'error', string> = {
  missing: `Bei ${OFF_NAME} steht dieses Produkt nicht. Du kannst es per Foto oder von Hand anlegen.`,
  offline: 'Gerade ist kein Internet da. Du kannst es per Foto oder von Hand anlegen.',
  error: `${OFF_NAME} hat gerade nicht geantwortet. Du kannst es später noch einmal versuchen oder es per Foto oder von Hand anlegen.`,
};
