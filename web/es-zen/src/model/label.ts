/**
 * A353 (F-282, N1 „Was die Fotos lehren“): Text einer Nährwerttabelle → Werte je 100 g/ml. Reine Logik, ohne Browser.
 * Die Erkennung liest „g“ oft als „9“ oder „8“ und verliert Kommas („469“ = 4,6 g). Deshalb sammelt jede Zeile mehrere Lesarten;
 * es gilt die Kombination, die zur Energie passt (Fett × 9 + Kohlenhydrate × 4 + Eiweiß × 4 + Ballaststoffe × 2).
 */
import type { NutrientId, Nutrients } from './data';
import { type LabelExtras, parseExtras } from './labelExtras';
import { parseProse, type Prose } from './prose';
import type { Val } from './units';

export interface Label { base: 'g' | 'ml'; values: Nutrients; /** unsicher gelesen – bitte besonders prüfen */ check: NutrientId[]; portion?: number; /** passt die Energie zu den Werten? */ fits: boolean; /** Vitamine und Co. */ more: LabelExtras; /** aus einem Satz gelesen, nicht aus einer Tabelle */ prose?: Prose }
interface Cand { v: number; lt: boolean; cost: number }

const ROWS: [Exclude<NutrientId, 'kcal'>, RegExp][] = [
  ['gesf', /ges[äa]tt|fetts[äa]ur/i], ['zucker', /davon\s+zucker|^\W*zucker\s*(\(|[<\d]|$)/i], ['fett', /(^|\W)fett\b|^\W*f[e&]\w?\s*\(/i], ['kh', /kohlenhyd|ohlenhydrat/i],
  ['ballast', /ballast/i], ['eiweiss', /eiwei|protein/i], ['salz', /(^|\W)salz\b|^\W*sa\s+[<\d]/i],
];

/** Alle sinnvollen Lesarten einer Zahl, die wahrscheinlichste mit den geringsten Kosten */
export function readings(raw: string, unitKnown = false): Cand[] {
  const m = /([<«‹]|unter)?\s*(\d{1,4}(?:\s?[.,]\s?\d{1,3})?)\s*(g\b|q\b)?/i.exec(raw);
  if (!m) return [];
  const lt = !!m[1];
  const unit = unitKnown || !!m[3];
  const t = m[2]!.replace(/\s/g, '').replace('.', ',');
  const out = new Map<number, number>();
  const put = (v: number, cost: number) => { if (v <= 100 && (!out.has(v) || out.get(v)! > cost)) out.set(v, cost); };
  if (t.includes(',')) {
    const n = Number(t.replace(',', '.'));
    const nine = !unit && /[89]$/.test(t) && t.split(',')[1]!.length > 1; // „14,99“ ist „14,9 g“
    put(n, nine ? 0.5 : 0);
    if (nine) put(Number(t.slice(0, -1).replace(',', '.')), 0);
  } else {
    const forms: [string, number][] = [[t, !unit && /[89]$/.test(t) ? 0.5 : 0]];
    if (t.length > 1 && /[89]$/.test(t) && !unitKnown) forms.push([t.slice(0, -1), unit && Number(t) <= 100 ? 0.4 : 0]);
    if (t.length > 3) forms.push([t.slice(0, 2), 0.6]);
    for (const [s, c] of forms) {
      if (/^0\d/.test(s)) { put(Number(`0.${s.slice(1)}`), c); continue; } // „059“ → 0,5
      put(Number(s), c);
      if (s.length > 1) put(Number(`${s.slice(0, -1)}.${s.slice(-1)}`), c + 0.15);
    }
  }
  return [...out].map(([v, cost]) => ({ v, lt, cost })).sort((a, b) => a.cost - b.cost).slice(0, 5);
}

/** kJ und kcal stehen nebeneinander: Paare mit dem richtigen Verhältnis. Mehrere sind möglich (je 100 g, je Portion) – welches gilt, zeigen Fett und Co. */
function energies(lines: string[]): { v: number; cost: number }[] {
  const out = new Map<number, number>();
  const put = (v: number, cost: number) => { if (v <= 950 && (out.get(v) ?? 9) > cost) out.set(v, cost); };
  const pair = (a: number, k: number) => Math.abs(a / k / 4.184 - 1) < 0.04;
  for (const line of lines) {
    // „2165/521“ ohne Schrägstrich gelesen: „21657521“
    for (const [t] of line.matchAll(/\d{6,8}/g)) for (const k of [2, 3]) { const x = Number(t.slice(-k)); if (/[17]/.test(t[t.length - k - 1]!) && pair(Number(t.slice(0, -k - 1)), x)) put(x, 0.3); }
    if (!/energ|brennw|k\W?j|kcal|kal\b/i.test(line)) continue;
    const n = [...line.matchAll(/\d{2,5}/g)].map((x) => x[0]);
    let found = 0;
    for (let i = 0; i < n.length; i++) pairs: for (const b of n.slice(i + 1, i + 3)) for (const a of new Set([n[i]!, n[i]!.slice(0, -1)])) for (const k of new Set([b, b.slice(0, -1)])) {
      if (k.length > 1 && a.length > 1 && pair(Number(a), Number(k))) { put(Number(k), found++ ? 0.6 : 0); break pairs; }
    }
  }
  if (!out.size) for (const line of lines) { const m = /(\d{1,3})\s*k(?:c|k)?al/i.exec(line); if (m) { put(Number(m[1]), 0); break; } }
  return [...out].map(([v, cost]) => ({ v, cost })).sort((x, y) => x.cost - y.cost).slice(0, 4);
}

/** Einzelne Fette stehen in eigenen Feldern und dürfen nicht als „gesättigte Fettsäuren“ zählen – auch nicht umgebrochen */
const onlyMain = (t: string) => t.replace(/(unges[äa]tt\S*)\s*\n+(\s*fetts)/gi, '$1 $2').replace(/\W*(?:davon\s+)?(?:(?:einfach|mehrfach)\W+unges[äa]tt|unges[äa]tt|omega\W*\d|trans\W*fetts).*/gi, '');
export function parseLabel(texts: string[]): Label {
  const prose = parseProse(texts);
  if (prose) return { base: prose.base ?? 'g', values: prose.values, check: prose.check, fits: !prose.check.length, more: parseExtras(texts), prose };
  const found = new Map<string, { cands: Cand[]; /** Werte mit Komma und Einheit gelesen */ sure: Set<number> }>();
  const all: string[] = [];
  for (const text of texts) {
    const lines = onlyMain(text).split('\n').map((l) => l.trim()).filter(Boolean);
    all.push(...lines);
    lines.forEach((line, i) => {
      const row = ROWS.find(([, re]) => re.test(line));
      if (!row) return;
      const [id, re] = row;
      const rest = line.slice(line.search(re)).replace(/^[^\d<«‹]*/, '');
      const gap = line.slice(line.search(re), line.length - rest.length);
      // Zwischen Name und Zahl nur Wortfetzen: Die Zahl gehört vermutlich nicht dazu
      let raw = /\d/.test(rest) && (gap.match(/(?:^|\s)[A-ZÄÖÜ]{2,}(?=\s|$)/g) ?? []).length < 2 ? rest : '';
      const inG = /\(\s*[g9q]?@?\s*\)/.test(gap); // „Fett (g) 37,5“: Die Einheit steht vorn
      // Wert steht in der nächsten Zeile – aber nur, wenn dort kein anderes Feld beginnt
      for (let k = 1; !raw && k <= 2; k++) { const next = lines[i + k]; if (!next || ROWS.some(([o, r]) => o !== id && r.test(next))) break; if (/^\W*(?:fetts\S*\s*)?[<«‹]?\s*\d/i.test(next)) raw = next.replace(/^[^\d<«‹]*/, ''); }
      const cands = readings(raw, inG).map((c) => (raw === rest ? c : { ...c, cost: c.cost + 0.4 })); // aus der nächsten Zeile: weniger sicher
      if (!cands.length) return;
      const sure = new Set(/^[<«‹]?\s*\d+,\d+\s*g/i.test(raw) ? [cands[0]!.v] : []);
      const old = found.get(id);
      if (!old) found.set(id, { cands, sure });
      else {
        const merged = new Map(old.cands.map((c) => [c.v, c]));
        for (const c of cands) { const o = merged.get(c.v); merged.set(c.v, o ? { ...c, lt: c.lt || o.lt, cost: Math.min(c.cost, o.cost) - 0.3 } : { ...c, cost: c.cost + 0.1 }); }
        found.set(id, { cands: [...merged.values()].sort((a, b) => a.cost - b.cost).slice(0, 6), sure: new Set([...old.sure, ...sure]) });
      }
    });
  }
  const kcals = energies(all);
  const get = (id: string): (Cand | null)[] => found.get(id)?.cands ?? [null];
  const val = (c: Cand | null) => (c ? (c.lt ? 0 : c.v) : 0);
  let best: { pick: Record<string, Cand | null>; score: number; err: number; kcal: number | undefined } | null = null;
  for (const e of kcals.length ? kcals : [null]) for (const fett of get('fett')) for (const kh of get('kh')) for (const eiweiss of get('eiweiss')) for (const ballast of get('ballast')) {
    const sum = val(fett) + val(kh) + val(eiweiss) + val(ballast);
    if (sum > 102) continue;
    const kcal = e?.v;
    const err = kcal ? Math.abs(val(fett) * 9 + val(kh) * 4 + val(eiweiss) * 4 + val(ballast) * 2 - kcal) / Math.max(kcal, 20) : 0;
    const score = (e?.cost ?? 0) + (fett?.cost ?? 0) + (kh?.cost ?? 0) + (eiweiss?.cost ?? 0) + (ballast?.cost ?? 0) + err * 8;
    if (!best || score < best.score) best = { pick: { fett, kh, eiweiss, ballast }, score, err, kcal };
  }
  const pick = best?.pick ?? {};
  const kcal = best?.kcal;
  // „davon“ ist nie größer als die Zeile darüber
  const under = (id: string, top: Cand | null | undefined) => get(id).find((c) => !c || !top || c.v <= top.v) ?? null;
  pick.gesf = under('gesf', pick.fett);
  pick.zucker = under('zucker', pick.kh);
  pick.salz = get('salz').find((c) => !c || c.v <= 30) ?? null;
  const fits = !!kcal && !!best && (best.err < 0.12 || best.err * Math.max(kcal, 20) < 5);
  const values: Nutrients = {};
  const check: NutrientId[] = [];
  if (kcal) { values.kcal = { v: kcal }; if (!fits) check.push('kcal'); }
  for (const [id] of ROWS) {
    const c = pick[id];
    if (!c) { check.push(id); continue; }
    values[id] = (c.lt ? { v: c.v, lt: true } : { v: c.v }) as Val;
    const sure = found.get(id)!.sure;
    if (sure.size !== 1 || !sure.has(c.v)) check.push(id);
  }
  const joined = all.join('\n');
  const pack = /\d\s*[x×]\s*(\d{2,3})\s*g/i.exec(joined) ?? /(?:st[üu]ck|portion|riegel|scheibe)\D{0,6}(\d{2,3})\s*g\b/i.exec(joined);
  const litre = /(?:^|\s)(0[.,](?:2|25|33|5|75)|1[.,]0)\s*l\b/im.exec(joined);
  const portion = pack ? Number(pack[1]) : litre ? Math.round(Number(litre[1]!.replace(',', '.')) * 1000) : undefined;
  return { base: /100\s*m[l1I|]/i.test(joined) && !/100\s*g\b/i.test(joined) ? 'ml' : 'g', values, check, fits, more: parseExtras(texts), ...(portion ? { portion } : {}) };
}

/** Ein Stück Text mit seiner Grundlinie, wie es die Erkennung liefert */
export interface Piece { text: string; x0: number; x1: number; /** Höhe der Grundlinie links und rechts */ y0: number; y1: number; h: number }
/**
 * Stücke nach ihrer Lage zu Zeilen verbinden: „Vitamin C“ links und „12 mg“ weit rechts gehören zusammen. Die Neigung wird aus den
 * Grundlinien gemessen (sie darf sich von oben nach unten ändern: schräg fotografiert). Ist sie nicht sicher genug, kommt nichts
 * zurück – eine um eine Zeile verrutschte Tabelle wäre schlimmer als eine lückenhafte.
 */
export function rowsOf(pieces: Piece[]): string {
  const all = pieces.filter((p) => /[\p{L}\d%]/u.test(p.text) && p.x1 > p.x0 && p.h > 0);
  if (all.length < 4) return '';
  const mid = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!;
  const h = mid(all.map((p) => p.h));
  const list = all.filter((p) => p.h < h * 2 && p.h > h * 0.4);
  const slope = (p: Piece) => (p.y1 - p.y0) / (p.x1 - p.x0);
  let long = list.filter((p) => p.x1 - p.x0 > h * 4 && Math.abs(slope(p)) < 0.15);
  if (long.length < 3) return '';
  const fit = () => { // Neigung = a + b · y, gewichtet nach Länge
    let w = 0, y = 0, k = 0, yy = 0, yk = 0;
    for (const p of long) { const g = p.x1 - p.x0; w += g; y += g * p.y0; k += g * slope(p); }
    y /= w; k /= w;
    for (const p of long) { const g = p.x1 - p.x0; yy += g * (p.y0 - y) ** 2; yk += g * (p.y0 - y) * (slope(p) - k); }
    const b = long.length > 5 && yy ? yk / yy : 0;
    return (at: number) => k + b * (at - y);
  };
  let k = fit();
  const off = mid(long.map((p) => Math.abs(slope(p) - k(p.y0))));
  long = long.filter((p) => Math.abs(slope(p) - k(p.y0)) <= Math.max(off * 2.5, 0.004));
  k = fit();
  const left = mid(list.map((p) => p.x0));
  const flat = list.map((p) => { const x = (p.x0 + p.x1) / 2; const y = (p.y0 + p.y1) / 2; return { p, y: y - k(y) * (x - left) }; }).sort((a, b) => a.y - b.y);
  const rows: (typeof flat)[] = [];
  for (const o of flat) { const r = rows[rows.length - 1]; if (r && o.y - r[0]!.y < h * 0.6) r.push(o); else rows.push([o]); }
  const wide = rows.filter((r) => r.length > 1).map((r) => r[r.length - 1]!.y - r[0]!.y);
  if (!wide.length || mid(wide) > h * 0.35) return '';
  return rows.map((r) => r.map((o) => o.p).sort((a, b) => a.x0 - b.x0).map((p) => p.text.trim()).join(' ')).join('\n');
}
