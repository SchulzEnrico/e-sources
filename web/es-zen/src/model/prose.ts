/**
 * Nährwerte aus Fließtext (F-282, 17.12.): „530 kcal (2.219 kJ), Kohlenhydrate 39,4 g (davon Zucker 2,8 g), …“ – so stehen sie auf
 * Webseiten, in Nachrichten und klein gedruckt auf Flaschen. Anders als in der Tabelle stehen mehrere Werte in einer Zeile und eine
 * Angabe kann umbrechen. Es zählt nur eine Zahl direkt hinter (oder vor) dem Namen; „Fettangabe … 234,1 g“ ist kein Fettwert.
 */
import type { NutrientId, Nutrients } from './data';
import type { Val } from './units';

/** Wofür die Werte gelten – `undefined`, wenn es nicht dabeisteht */
export interface Prose { values: Nutrients; check: NutrientId[]; per?: '100' | 'portion'; base?: 'ml'; name?: string; /** Fett fehlt: so viel passt zur Energie */ fat?: number }
const NUM = '([<«‹]|unter)?\\s*(\\d{1,3}(?:\\s?[.,]\\s?\\d{1,2})?)\\s*(?:g|q)(?![\\p{L}\\d])';
const NAMES: [Exclude<NutrientId, 'kcal'>, string][] = [
  ['gesf', '(?:davon\\s+)?ges[äa]ttigte(?:n)?(?:\\s*fetts[äa]uren?)?'], ['zucker', '(?:davon\\s+)?zucker'], ['fett', 'fett'], ['kh', 'kohlenhydraten?'],
  ['ballast', 'ballaststoffen?'], ['eiweiss', '(?:eiwei(?:ß|ss|B|8)|proteine?)'], ['salz', 'salz'],
];
const RES = NAMES.map(([id, n]) => [id,
  new RegExp(`(?<![\\p{L}-])${n}(?![\\p{L}-])\\s*[:=–-]?\\s*(?:(?:ca\\.?|etwa|rund)\\s*)?${NUM}`, 'iu'),
  new RegExp(`${NUM}\\s+${n}(?![\\p{L}-])`, 'iu')] as const);
const num = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'));
/** „2.219“ und „2 219“ sind Tausender, keine Kommazahlen */
const whole = (s: string) => Number(s.replace(/[.\s](?=\d{3}(?!\d))/g, '').replace(',', '.'));

function one(text: string): { values: Map<NutrientId, Val>; inline: boolean; kj: boolean } {
  const flat = text.replace(/-\n\s*(?=\p{Ll})/gu, '').replace(/\s+/g, ' ');
  const values = new Map<NutrientId, Val>();
  for (const [id, after, before] of RES) {
    const m = after.exec(flat) ?? before.exec(flat);
    if (m && num(m[2]!) <= 400) values.set(id, m[1] ? { v: num(m[2]!), lt: true } : { v: num(m[2]!) });
  }
  const k = /(\d{1,3}(?:[.\s]\d{3})|\d{1,4})\s*k[ce]al/i.exec(flat); const j = /(\d{1,2}[.\s]\d{3}|\d{2,5})\s*k[jJ]/.exec(flat);
  if (k) values.set('kcal', { v: whole(k[1]!) });
  // Tabelle oder Text? Im Text stehen mehrere vollständige Angaben in einer Zeile
  const inline = text.split('\n').some((l) => RES.filter(([, a]) => a.test(l)).length >= 2);
  return { values, inline, kj: !!k && !!j && Math.abs(whole(j[1]!) / whole(k[1]!) / 4.184 - 1) < 0.04 };
}

export function parseProse(texts: string[]): Prose | null {
  const all = texts.map(one);
  const best = all.filter((x) => x.inline).sort((a, b) => b.values.size - a.values.size)[0];
  if (!best || best.values.size < 3) return null;
  const values: Nutrients = {}; const check: NutrientId[] = [];
  for (const id of ['kcal', ...NAMES.map(([n]) => n)] as NutrientId[]) {
    const x = best.values.get(id) ?? all.map((o) => o.values.get(id)).find(Boolean);
    if (!x) continue;
    values[id] = x;
    const same = all.filter((o) => o.values.get(id)?.v === x.v).length;
    if (same < 2 && !(id === 'kcal' && best.kj)) check.push(id);
  }
  const v = (id: NutrientId) => values[id]?.v ?? 0;
  if (values.fett && v('gesf') > v('fett')) check.push('gesf');
  if (values.kh && v('zucker') > v('kh')) check.push('zucker');
  const rest = v('kcal') - v('kh') * 4 - v('eiweiss') * 4 - v('ballast') * 2;
  const fat = values.kcal && values.kh && values.eiweiss && !values.fett && rest > 5 ? Math.round(rest / 9) : undefined;
  const flat = texts.join('\n');
  const hundred = /100\s?(g|m[l1I|])(?![\p{L}\d])/iu.exec(flat);
  const per = hundred ? '100' as const : /(?:pro|je|per)\s+(?:\d\s+)?(?:st[üu]ck|portion|riegel|scheibe|br[öo]tchen|becher|teller|packung)/i.test(flat) ? 'portion' as const : undefined;
  // „Laugencroissant mit Kürbis (Bäckerei): 530 kcal …“
  const head = /^[^\p{L}]*([\p{L}][^:(\n\d]{2,50}?)\s*(?:\([^)\n]*\))?\s*:/u.exec(texts[all.indexOf(best)]!)?.[1];
  const name = head && !/n[äa]hrwert|angaben|brennwert|energie|kcal|durchschnitt|fett|zucker/i.test(head) ? head.trim() : undefined;
  return { values, check: [...new Set(check)], ...(per ? { per } : {}), ...(hundred && /m/i.test(hundred[1]!) ? { base: 'ml' as const } : {}), ...(name ? { name } : {}), ...(fat ? { fat } : {}) };
}
