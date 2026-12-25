/**
 * F-111, zweiter Baustein (A526): Einheiten umrechnen im Suchfeld. Wer „180 lb in kg“ tippt, sieht das Ergebnis als Treffer.
 * - Immer mit Ziel: „5 km in m“, „72 °F in °C“, „90 min in h“. Ohne Ziel bleibt es eine Suche.
 * - Nur feste Umrechnungen. Währungen bräuchten einen Kurs aus dem Netz und fehlen deshalb.
 * - Kopiert wird nur die Zahl, damit sie sich in eine Tabelle einsetzen lässt.
 * Reine Funktionen (mit Test).
 */
import { type Calc, readNumber } from './calc';
import { type UiLang } from './lang';

type Kind = 'length' | 'mass' | 'volume' | 'area' | 'speed' | 'time' | 'energy' | 'power' | 'pressure' | 'data' | 'temp';
interface Unit {
  kind: Kind;
  /** Vielfaches der Grundeinheit (Temperatur: Steigung zu Kelvin) */
  f: number;
  /** nur Temperatur: Kelvin bei 0 */
  zero?: number;
  de: string;
  en: string;
}

const UNITS = new Map<string, Unit>();
const add = (kind: Kind, f: number, names: string, de: string, en = de, zero?: number) => {
  for (const n of [...names.split('|'), de, en]) UNITS.set(n.toLowerCase(), { kind, f, de, en, ...(zero === undefined ? {} : { zero }) });
};

add('length', 0.001, 'millimeter|millimetre', 'mm');
add('length', 0.01, 'zentimeter|centimeter|centimetre', 'cm');
add('length', 0.1, 'dezimeter|decimetre', 'dm');
add('length', 1, 'meter|metre|metres|meters', 'm');
add('length', 1000, 'kilometer|kilometre|kilometres|kilometers', 'km');
add('length', 0.0254, 'inch|inches|"|″', 'Zoll', 'in');
add('length', 0.3048, 'foot|feet|fuss|′', 'Fuß', 'ft');
add('length', 0.9144, 'yard|yards', 'yd');
add('length', 1609.344, 'meile|meilen|mile|miles', 'mi');
add('length', 1852, 'seemeile|seemeilen|nautical miles|nmi', 'sm', 'nmi');

add('mass', 1e-6, 'mikrogramm|microgram|mcg|ug|μg', 'µg');
add('mass', 0.001, 'milligramm|milligram', 'mg');
add('mass', 1, 'gramm|gram|grams', 'g');
add('mass', 1000, 'kilo|kilogramm|kilogram|kilograms', 'kg');
add('mass', 1e6, 'tonne|tonnen|tonnes', 't');
add('mass', 500, '', 'Pfund', 'Pfund');
add('mass', 453.59237, 'lbs|pound|pounds', 'lb');
add('mass', 28.349523125, 'unze|unzen|ounce|ounces', 'oz');

add('volume', 0.001, 'milliliter|millilitre', 'ml');
add('volume', 0.01, 'zentiliter|centilitre', 'cl');
add('volume', 0.1, 'deziliter|decilitre', 'dl');
add('volume', 1, 'liter|litre|litres|liters', 'l');
add('volume', 1000, 'm3|kubikmeter|cubic metres', 'm³');
add('volume', 0.005, 'teelöffel|teaspoon|teaspoons', 'TL', 'tsp');
add('volume', 0.015, 'esslöffel|tablespoon|tablespoons', 'EL', 'tbsp');
add('volume', 3.785411784, 'gallone|gallonen|gallon|gallons', 'gal');

add('area', 0.0001, 'cm2|qcm', 'cm²');
add('area', 1, 'm2|qm|quadratmeter|square metres', 'm²');
add('area', 10000, 'hektar|hectare|hectares', 'ha');
add('area', 1e6, 'km2|qkm|quadratkilometer', 'km²');
add('area', 0.09290304, 'ft2|sqft|sq ft', 'ft²');

add('speed', 1 / 3.6, 'kmh|kph|km/std', 'km/h');
add('speed', 1, '', 'm/s');
add('speed', 0.44704, '', 'mph');
add('speed', 1852 / 3600, 'kn|knots|knot', 'Knoten', 'kn');

add('time', 1, 'sek|sekunde|sekunden|sec|second|seconds', 's');
add('time', 60, 'minute|minuten|minutes', 'min');
add('time', 3600, 'std|stunde|stunden|hour|hours', 'h');
add('time', 86400, 'tag|day', 'Tage', 'days');
add('time', 604800, 'woche|week', 'Wochen', 'weeks');

add('energy', 1, 'joule', 'J');
add('energy', 1000, 'kilojoule', 'kJ');
add('energy', 4184, 'kalorien|kilokalorien|calories', 'kcal');
add('energy', 3600, 'wattstunden', 'Wh');
add('energy', 3.6e6, 'kilowattstunden', 'kWh');

add('power', 1, 'watt', 'W');
add('power', 1000, 'kilowatt', 'kW');
add('power', 735.49875, '', 'PS', 'PS');
add('power', 745.6998715822702, 'horsepower', 'hp');

add('pressure', 100, 'mbar', 'hPa');
add('pressure', 1e5, '', 'bar');
add('pressure', 6894.757293168, '', 'psi');

add('data', 1, 'byte|bytes', 'B');
for (const [i, p] of ['K', 'M', 'G', 'T'].entries()) {
  add('data', 1000 ** (i + 1), '', `${p}B`);
  add('data', 1024 ** (i + 1), '', `${p}iB`);
}

add('temp', 1, 'c|celsius|grad|grad celsius', '°C', '°C', 273.15);
add('temp', 5 / 9, 'f|fahrenheit|grad fahrenheit', '°F', '°F', 459.67 * (5 / 9));
add('temp', 1, 'kelvin', 'K', 'K', 0);

const unitOf = (s: string) => UNITS.get(s.trim().toLowerCase().replace(/^° /, '°'));

/** „5 km in m“ als Treffer der Suche; null = keine Umrechnung. */
export function unitsOf(query: string, lang: UiLang): Calc | null {
  if (query.length > 80) return null;
  const forced = query.trim().startsWith('=');
  const s = query.trim().replace(/^=/, '').replace(/=\s*$/, '').replace(/[\u00a0\u202f\s]+/g, ' ').trim();
  const m = /^([-−–]?) ?([\d.,]+) ?(\D.*?) (?:in|to|nach|zu|als|→) (.+)$/i.exec(s);
  if (!m) return null;
  const n = readNumber(m[2], lang);
  const from = unitOf(m[3]);
  const to = unitOf(m[4]);
  if (n === null || !from || !to || from.kind !== to.kind || from === to) return null;
  // Minus gibt es nur bei Temperaturen, und nichts ist kälter als 0 K
  if (m[1] && from.kind !== 'temp') return null;
  const value = m[1] ? -n : n;
  const base = value * from.f + (from.zero ?? 0);
  if (from.kind === 'temp' && base < -1e-9) return null;
  const raw = (base - (to.zero ?? 0)) / to.f;
  if (!Number.isFinite(raw) || Math.abs(raw) >= 1e15 || (raw !== 0 && Math.abs(raw) < 1e-9)) return null;
  // sechs gültige Stellen, bei großen Zahlen mindestens zwei nach dem Komma
  const whole = Math.trunc(Math.abs(raw)).toString().length;
  const v = Number(raw.toPrecision(Math.max(6, whole + 2))) || 0;
  const loc = lang === 'de' ? 'de-DE' : 'en-GB';
  const out = (x: number, useGrouping: boolean) => x.toLocaleString(loc, { maximumFractionDigits: 15, useGrouping });
  const minus = (t: string) => t.replace(/^-/, '−');
  return { sum: `${minus(out(value, true))} ${from[lang]}`, shown: `${minus(out(v, true))} ${to[lang]}`, copy: out(v, false), forced };
}
