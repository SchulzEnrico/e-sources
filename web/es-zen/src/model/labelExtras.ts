/**
 * Vitamine, Mineralstoffe, Spurenelemente, einzelne Fette und Koffein aus dem Text einer Nährwerttabelle (F-282, 17.12.).
 * Gefahr ist hier die Einheit: „µg“ kommt als „ug“, „pg“, „yg“, „Hg“ oder „p8“ an, und µg statt mg ist Faktor 1000. Gegenprobe ist die
 * Prozentangabe auf der Packung (Anteil am Nährstoffbezugswert, VO (EU) 1169/2011 Anhang XIII). Ohne lesbare Einheit und ohne
 * Gegenprobe wird nichts übernommen; was nicht doppelt belegt ist, wird zum Prüfen markiert.
 */
import { EXTRA_GROUPS, type Extra } from './extras';

/** Bezugswert je Tag in der Einheit des Felds */
const NRV: Record<string, number> = {
  'vitamin-a': 800, 'vitamin-d': 5, 'vitamin-e': 12, 'vitamin-k': 75, 'vitamin-c': 80, 'vitamin-b1-thiamin-': 1.1, 'vitamin-b2-riboflavin-': 1.4, niacin: 16, 'vitamin-b6': 1.4, 'folsäure': 200, 'vitamin-b12': 2.5, biotin: 50, 'pantothensäure': 6,
  kalium: 2000, chlorid: 800, calcium: 800, phosphor: 700, magnesium: 375, eisen: 14, zink: 10, kupfer: 1, mangan: 2, fluorid: 3.5, selen: 55, chrom: 40, 'molybdän': 50, jod: 150,
};
export const ITEMS = new Map(EXTRA_GROUPS.flatMap((g) => g.items).map((x) => [x.id, x]));
// „B“ wird gern als „8“ gelesen („Vitamin 812“), „E“ als „€“
const V = 'vit(?:amin|\\.)\\s*';
const NAMES: [string, string][] = [
  ['vitamin-b12', `${V}[b8ß]\\s?1[2z]|(?:cyano)?cobalamin`], ['vitamin-b1-thiamin-', `${V}[b8ß]\\s?[1li](?!\\d)|thiamin`], ['vitamin-b2-riboflavin-', `${V}[b8ß]\\s?2(?!\\d)|riboflavin`],
  ['niacin', `${V}[b8ß]\\s?3(?!\\d)|niacin`], ['pantothensäure', `${V}[b8ß]\\s?5(?!\\d)|pantothens[äa]ure`], ['vitamin-b6', `${V}[b8ß]\\s?6(?!\\d)`], ['biotin', `${V}(?:[b8ß]\\s?7(?!\\d)|h(?!\\p{L}))|biotin`], ['folsäure', `${V}[b8ß]\\s?9(?!\\d)|fols[äa]ure|folat`],
  ['vitamin-a', `${V}a`], ['vitamin-c', `${V}c`], ['vitamin-d', `${V}d\\s?[23]?(?![\\d.,])`], ['vitamin-e', `${V}[e€]`], ['vitamin-k', `${V}k\\s?[12]?(?![\\d.,])`],
  ['kalium', 'kalium'], ['calcium', '[ck]al[cz]ium'], ['magnesium', 'magnesium'], ['phosphor', 'phosphor'], ['natrium', 'natrium'], ['chlorid', 'chlorid'],
  ['eisen', 'eisen'], ['zink', 'zink'], ['jod', 'jod(?:id)?'], ['selen', 'selen'], ['kupfer', 'kupfer'], ['mangan', 'mangan'], ['chrom', 'chrom'], ['molybdän', 'molybd[äa]n'], ['fluorid', 'fluorid'],
  ['einfach-ungesättigte-fettsäuren', 'einfach\\W+unges\\p{L}*(?:\\s+fetts\\p{L}*)?'], ['mehrfach-ungesättigte-fettsäuren', 'mehrfach\\W+unges\\p{L}*(?:\\s+fetts\\p{L}*)?'], ['omega-3-fettsäuren', 'omega\\W*3(?:\\W*fetts\\p{L}*)?'],
  ['mehrwertige-alkohole', 'mehrwertige\\s+alkohole?|polyole'], ['stärke', 'st[äa]rke'], ['koffein', 'koffein(?:gehalt)?'],
];
const RES = NAMES.map(([id, re]) => [id, new RegExp(`(^|[^\\p{L}])(${re})(?!\\p{L})`, 'giu')] as const);
const MICRO = /^(?:[µμuüvyhpj|{(]{1,2}[1la]?\s?[g98q]|mcg)(?![\p{L}\d])/iu;
const MILLI = /^(?:m|rn|ın)\s?[g98q](?![\p{L}\d])/iu;
const GRAM = /^[gq](?![\p{L}\d])/iu;
const IN: Record<string, number> = { g: 1e6, mg: 1e3, 'µg': 1 };

interface Num { v: number; lt: boolean; unit: string | null; pct: number | null; raw: string; litre?: boolean }
/** Zahlen hinter einem Namen; `pre` = Einheit, die vor den Zahlen steht: „Calcium (mg) 120 48“ */
function numbers(seg: string): Num[] {
  let s = seg.replace(/^[\s.:*]*\([^)]*\)/, (x) => (/\d\s*\p{L}?g|^\W*[mµu]?g\W*$/iu.test(x) ? x : ' '));
  const pre = /^[\s(|]*(m|µ|u|p)?g[\s)|]+(?=[<\d])/i.exec(s);
  if (pre) s = s.slice(pre[0].length);
  const unitBefore = pre ? (pre[1] ? (pre[1].toLowerCase() === 'm' ? 'mg' : 'µg') : 'g') : null;
  const out: Num[] = [];
  let rest = s;
  while (out.length < 3) {
    const m = /^([^\d<«‹\p{L}]*)([<«‹]|unter\s)?\s*(\d{1,4}(?:[.,]\d{1,4})?)\s*/iu.exec(rest);
    if (!m) break;
    rest = rest.slice(m[0].length);
    if (rest.startsWith('%')) { const last = out[out.length - 1]; if (last && last.pct == null) last.pct = Number(m[3]!.replace(',', '.')); else if (!last) break; rest = rest.replace(/^%[*)\s]*(?:NRV\S*)?/i, ''); continue; }
    const u = MICRO.exec(rest) ?? MILLI.exec(rest) ?? GRAM.exec(rest) ?? /^[89](?=\s*\(|\s*$)/.exec(rest);
    const unit = !u ? unitBefore : MICRO.test(rest) ? 'µg' : MILLI.test(rest) ? 'mg' : GRAM.test(rest) ? 'g' : unitBefore;
    if (u) rest = rest.slice(u[0].length);
    rest = rest.replace(/^\s*(?:α|a)?-?(?:TE|NE|RE)\b/, '');
    const litre = /^\s*\/\s*[l1|](?![\p{L}\d])/iu.test(rest); // „348 mg/l“
    const per = /^\s*\/\s*(\d+)\s*(?:g|ml|mi)/i.exec(rest);
    if (per && per[1] !== '100') break; // „80 mg/250 ml“ gilt nicht je 100
    out.push({ v: Number(m[3]!.replace(',', '.')), lt: !!m[2], unit, pct: null, raw: m[3]!, litre });
  }
  return out;
}

interface Read { v: number; cost: number }
/** Lesarten mit verlorenem Komma („038“, „22“ statt „2,2“) oder angeklebter Einheit („338“ = 33 µg) */
function forms(n: Num): Read[] {
  const out: Read[] = [{ v: n.v, cost: 0 }];
  if (/^0\d/.test(n.raw)) out.push({ v: Number(`0.${n.raw.slice(1)}`), cost: 0.5 });
  else if (/^\d{2,}$/.test(n.raw)) { out.push({ v: n.v / 10, cost: 1 }); if (n.raw.length > 2) out.push({ v: n.v / 100, cost: 1.5 }); }
  if (!n.unit && n.raw.length > 1 && /[89]$/.test(n.raw)) out.push({ v: Number(n.raw.slice(0, -1).replace(',', '.')), cost: 0.5 });
  return out;
}
const near = (a: number, pct: number) => Math.abs(a - pct) <= Math.max(1.5, pct * 0.08);
/** Wert in der Einheit des Felds, der zur Prozentangabe passt */
function proven(n: Num, id: string, pct: number): number | null {
  const nrv = NRV[id]; const field = ITEMS.get(id)!.unit;
  if (!nrv || pct < 2) return null;
  let best: Read | null = null;
  for (const f of forms(n)) for (const u of ['mg', 'µg']) {
    const v = (f.v * IN[u]!) / IN[field]!;
    const cost = f.cost + (n.unit && n.unit !== u ? 1 : 0);
    if (near((v / nrv) * 100, pct) && (!best || cost < best.cost)) best = { v, cost };
  }
  return best && +best.v.toPrecision(6);
}

export interface LabelExtras { extra: Extra[]; check: string[]; /** Angaben je Liter, auf 100 ml umgerechnet */ litre?: true; /** nur je Tagesdosis oder Portion angegeben – nicht übernommen */ dose?: true }
export function parseExtras(texts: string[]): LabelExtras {
  const joined = texts.join('\n');
  const per100 = /100\s?(?:g|9|8|m[l1i|])(?!\d)/i.test(joined);
  const litre = !per100 && (/m[g98q]\s*\/\s*[l1|](?![\p{L}\d])/iu.test(joined) || /(?:pro|je|in|1)\s+liter\b|mineralwasser|heilwasser/i.test(joined)); // Analyse von Mineralwasser: immer mg je Liter
  const por = /(?:portion|glas|st[üu]ck|riegel|scheibe|becher|flasche|dose)\D{0,8}(\d{2,3})\s*(?:g|m[l1i|])/i.exec(joined);
  const share = por ? Number(por[1]) / 100 : null;
  let perLitre = false;
  const hits = new Map<string, { v: number; lt: boolean; sure: number; text: number }[]>();
  texts.forEach((text, t) => {
    for (const line of text.split('\n')) {
      const at: { id: string; from: number; to: number }[] = [];
      for (const [id, re] of RES) { re.lastIndex = 0; for (let m = re.exec(line); m; m = re.exec(line)) at.push({ id, from: m.index, to: m.index + m[0].length }); }
      at.sort((a, b) => a.from - b.from);
      at.forEach(({ id, to }, i) => {
        if (id === 'natrium' && /salz/i.test(line)) return; // „Salz (Natrium × 2,5)“
        const l = numbers(line.slice(to, at[i + 1]?.from));
        const n = l[0];
        if (!n) return;
        const field = ITEMS.get(id)!.unit;
        const put = (v: number, sure: number) => hits.set(id, [...(hits.get(id) ?? []), { v: +v.toPrecision(6), lt: n.lt, sure, text: t }]);
        if (litre || n.litre) { if (n.unit !== 'g') { perLitre = true; put((n.v * IN[n.unit ?? 'mg']!) / IN[field]! / 10, 1); } return; }
        if (n.pct != null && NRV[id]) { const v = proven(n, id, n.pct); if (v != null) { put(v, 3); return; } }
        const unit = n.unit ?? (field === 'g' && /[.,]\d/.test(n.raw) ? 'g' : null);
        if (field === 'g' && !n.unit && /[.,]\d+[89]$/.test(n.raw)) n.v = Number(n.raw.slice(0, -1).replace(',', '.')); // „1,98“ ist „1,9 g“
        if (!unit || n.pct != null && !NRV[id]) return;
        const v = (n.v * IN[unit]!) / IN[field]!;
        if (field === 'g' && v > 100) return;
        // Zweite Spalte „je Portion“: stimmt das Verhältnis, sind Komma und Einheit richtig gelesen
        const two = l[1]?.unit && share ? (l[1].v * IN[l[1].unit]!) / (n.v * IN[unit]!) : null;
        const fits = two != null && Math.abs(two / share! - 1) < 0.15;
        put(v, n.pct != null ? 0 : fits ? 2.5 : unit === field && /[.,]\d/.test(n.raw) && n.unit ? 2 : 1);
      });
    }
  });
  if (!per100 && !litre && /tages(?:dosis|portion|ration|verzehr)|(?:pro|je)\s+(?:\d\s+)?(?:portion|tablette|kapsel)/i.test(joined)) return { extra: [], check: [], ...(hits.size ? { dose: true } : {}) };
  const extra: Extra[] = []; const check: string[] = [];
  for (const [id, item] of ITEMS) {
    const l = hits.get(id);
    if (!l) continue;
    // Zwei Durchgänge lesen dasselbe: zählt als Beleg
    const votes = (v: number) => new Set(l.filter((x) => x.v === v).map((x) => x.text)).size;
    const best = [...l].sort((a, b) => b.sure - a.sure || votes(b.v) - votes(a.v))[0]!;
    const same = l.filter((x) => x.v === best.v);
    extra.push({ ...item, val: same.some((x) => x.lt) ? { v: best.v, lt: true } : { v: best.v } });
    const other = l.some((x) => x.v !== best.v && x.sure >= 1);
    if (!(best.sure >= 3 || (best.sure >= 1 && votes(best.v) > 1) || (best.sure >= 2 && !other))) check.push(id);
  }
  return { extra, check, ...(perLitre && extra.length ? { litre: true } : {}) };
}
