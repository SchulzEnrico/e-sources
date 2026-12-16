/**
 * A353 (F-282, N1 „Was die Fotos lehren“): Text einer Nährwerttabelle → Werte je 100 g/ml. Reine Logik, ohne Browser.
 * Die Erkennung liest „g“ oft als „9“ und verliert Kommas („469“ = 4,6 g). Deshalb sammelt jede Zeile mehrere Lesarten;
 * es gilt die Kombination, die zur Energie passt (Fett × 9 + Kohlenhydrate × 4 + Eiweiß × 4 + Ballaststoffe × 2).
 */
import type { NutrientId, Nutrients } from './data';
import type { Val } from './units';

export interface Label { base: 'g' | 'ml'; values: Nutrients; /** unsicher gelesen – bitte besonders prüfen */ check: NutrientId[]; portion?: number; /** passt die Energie zu den Werten? */ fits: boolean }
interface Cand { v: number; lt: boolean; cost: number }

const ROWS: [Exclude<NutrientId, 'kcal'>, RegExp][] = [
  ['gesf', /ges[äa]tt|fetts[äa]ur/i], ['zucker', /davon\s+zucker|^\W*zucker\s*(\(|[<\d]|$)/i], ['fett', /(^|\W)fett\b|^\W*f[e&]\w?\s*\(/i], ['kh', /kohlenhyd|ohlenhydrat/i],
  ['ballast', /ballast/i], ['eiweiss', /eiwei|protein/i], ['salz', /(^|\W)salz\b|^\W*sa\s+[<\d]/i],
];

/** Alle sinnvollen Lesarten einer Zahl, die wahrscheinlichste mit den geringsten Kosten */
export function readings(raw: string): Cand[] {
  const m = /([<«‹]|unter)?\s*(\d{1,4}(?:\s?[.,]\s?\d{1,3})?)\s*(g\b|q\b)?/i.exec(raw);
  if (!m) return [];
  const lt = !!m[1];
  const unit = !!m[3];
  const t = m[2]!.replace(/\s/g, '').replace('.', ',');
  const out = new Map<number, number>();
  const put = (v: number, cost: number) => { if (v <= 100 && (!out.has(v) || out.get(v)! > cost)) out.set(v, cost); };
  if (t.includes(',')) {
    const n = Number(t.replace(',', '.'));
    const nine = !unit && t.endsWith('9') && t.split(',')[1]!.length > 1; // „14,99“ ist „14,9 g“
    put(n, nine ? 0.5 : 0);
    if (nine) put(Number(t.slice(0, -1).replace(',', '.')), 0);
  } else {
    const forms: [string, number][] = [[t, !unit && t.endsWith('9') ? 0.5 : 0]];
    if (t.length > 1 && t.endsWith('9')) forms.push([t.slice(0, -1), unit && Number(t) <= 100 ? 0.4 : 0]);
    if (t.length > 3) forms.push([t.slice(0, 2), 0.6]);
    for (const [s, c] of forms) {
      if (/^0\d/.test(s)) { put(Number(`0.${s.slice(1)}`), c); continue; } // „059“ → 0,5
      put(Number(s), c);
      if (s.length > 1) put(Number(`${s.slice(0, -1)}.${s.slice(-1)}`), c + 0.15);
    }
  }
  return [...out].map(([v, cost]) => ({ v, lt, cost })).sort((a, b) => a.cost - b.cost).slice(0, 5);
}

/** kJ und kcal stehen nebeneinander: das Paar mit dem richtigen Verhältnis gilt */
function energy(lines: string[]): number | null {
  for (const line of lines) {
    if (!/energ|brennw|k\W?j|kcal|kal\b/i.test(line)) continue;
    const n = [...line.matchAll(/\d{2,5}/g)].map((x) => x[0]);
    for (let i = 0; i < n.length; i++) for (const b of n.slice(i + 1, i + 3)) for (const a of new Set([n[i]!, n[i]!.slice(0, -1)])) for (const k of new Set([b, b.slice(0, -1)])) {
      if (k.length > 1 && a.length > 1 && Math.abs(Number(a) / Number(k) / 4.184 - 1) < 0.04) return Number(k);
    }
  }
  for (const line of lines) { const m = /(\d{1,3})\s*k(?:c|k)?al/i.exec(line); if (m) return Number(m[1]); }
  return null;
}

export function parseLabel(texts: string[]): Label {
  const found = new Map<string, { cands: Cand[]; sure: boolean }>();
  const all: string[] = [];
  for (const text of texts) {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    all.push(...lines);
    lines.forEach((line, i) => {
      const row = ROWS.find(([, re]) => re.test(line));
      if (!row) return;
      const [id, re] = row;
      const rest = line.slice(line.search(re)).replace(/^[^\d<«‹]*/, '');
      let raw = /\d/.test(rest) ? rest : '';
      // Wert steht in der nächsten Zeile – aber nur, wenn dort kein anderes Feld beginnt
      for (let k = 1; !raw && k <= 2; k++) { const next = lines[i + k]; if (!next || ROWS.some(([o, r]) => o !== id && r.test(next))) break; if (/^\W*(?:fetts\S*\s*)?[<«‹]?\s*\d/i.test(next)) raw = next.replace(/^[^\d<«‹]*/, ''); }
      const cands = readings(raw);
      if (!cands.length) return;
      const sure = /^[<«‹]?\s*\d+,\d+\s*g/i.test(raw);
      const old = found.get(id);
      if (!old) found.set(id, { cands, sure });
      else {
        const merged = new Map(old.cands.map((c) => [c.v, c]));
        for (const c of cands) { const o = merged.get(c.v); merged.set(c.v, o ? { ...c, lt: c.lt || o.lt, cost: Math.min(c.cost, o.cost) - 0.3 } : { ...c, cost: c.cost + 0.1 }); }
        found.set(id, { cands: [...merged.values()].sort((a, b) => a.cost - b.cost).slice(0, 6), sure: old.sure || sure });
      }
    });
  }
  const kcal = energy(all);
  const get = (id: string): (Cand | null)[] => found.get(id)?.cands ?? [null];
  const val = (c: Cand | null) => (c ? (c.lt ? 0 : c.v) : 0);
  let best: { pick: Record<string, Cand | null>; score: number; err: number } | null = null;
  for (const fett of get('fett')) for (const kh of get('kh')) for (const eiweiss of get('eiweiss')) for (const ballast of get('ballast')) {
    const sum = val(fett) + val(kh) + val(eiweiss) + val(ballast);
    if (sum > 102) continue;
    const err = kcal ? Math.abs(val(fett) * 9 + val(kh) * 4 + val(eiweiss) * 4 + val(ballast) * 2 - kcal) / Math.max(kcal, 20) : 0;
    const score = (fett?.cost ?? 0) + (kh?.cost ?? 0) + (eiweiss?.cost ?? 0) + (ballast?.cost ?? 0) + err * 8;
    if (!best || score < best.score) best = { pick: { fett, kh, eiweiss, ballast }, score, err };
  }
  const pick = best?.pick ?? {};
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
    if (!found.get(id)!.sure) check.push(id);
  }
  const joined = all.join('\n');
  const pack = /\d\s*[x×]\s*(\d{2,3})\s*g/i.exec(joined) ?? /(?:st[üu]ck|portion|riegel|scheibe)\D{0,6}(\d{2,3})\s*g\b/i.exec(joined);
  const litre = /(?:^|\s)(0[.,](?:2|25|33|5|75)|1[.,]0)\s*l\b/im.exec(joined);
  const portion = pack ? Number(pack[1]) : litre ? Math.round(Number(litre[1]!.replace(',', '.')) * 1000) : undefined;
  return { base: /100\s*m[l1I|]/i.test(joined) && !/100\s*g\b/i.test(joined) ? 'ml' : 'g', values, check, fits, ...(portion ? { portion } : {}) };
}
