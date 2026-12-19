/**
 * A386 (F-282, Doc A361 Schritt 3, K8 „von Hand und per Bild“): Körperwerte aus einem Screenshot (Apple Health, Uhr, App)
 * oder einem Foto vom Messgerät – reine Logik auf dem Text der Texterkennung.
 * Regel wie beim Etikett: lieber nichts als ein falscher Wert. Gelesen wird nur, was eindeutig zu einem Wert gehört
 * (Wort oder Einheit), Spannen, Schnitte und Ziele nie. Gespeichert wird nichts von selbst: alles kommt als Vorschlag
 * mit „bitte prüfen“ ins Fenster „Werte aus Bild“.
 */
import { kindOf, type VitalId } from './vitals';

export type ReadKind = VitalId | 'gewicht';
export interface Found {
  kind: ReadKind; v: number; /** unterer Blutdruckwert */ v2?: number;
  /** nur, wenn es dasteht (Ruhe, nüchtern, nachts …) – sonst keine Einordnung, bis man es wählt */ when?: string;
  time?: string; day?: string; /** woraus gelesen (für „bitte prüfen“) */ line: string;
  /** A395: eine weitere Messung derselben Art in derselben Minute – nicht vorgewählt („gleiche Minute“) */ same?: true;
}
export const GEWICHT = { lo: 20, hi: 300 };
/** Blutzucker wird immer in mg/dl gespeichert (wie in vitals.ts) */
const MMOL = 18.02;

const WORDS: Record<ReadKind, RegExp> = {
  puls: /herzfrequenz|ruhepuls|herzschlag|\bpuls\b|\bpul\b|heart\s*rate/i,
  spo2: /blutsauerstoff|sauerstoffs[äa]ttigung|\bsp\s*o\s*[2z]\b|\bsp[o0]2\b|o2[- ]?s[äa]tt/i,
  rr: /blutdruck|systol|diastol|\bsys\b|\bdia\b|mm\s*hg/i,
  temp: /temperatur|fieber|k[öo]rpertemp/i,
  atem: /atemfrequenz|atemz[üu]ge|atmungsfrequenz|respirat/i,
  zucker: /blutzucker|glukose|glucose/i,
  gewicht: /gewicht|weight/i,
};
/** Zeilen mit diesen Wörtern zeigen keinen gemessenen Wert, sondern Spanne, Schnitt oder Ziel */
export const NOT_A_VALUE = /bereich|durchschnitt|schnitt|mittelwert|\bø|spanne|range|average|(?:^|\s)min\.?\s*\d|\bmax|ziel|grenze|trend|variabilit|hrv|cholesterin|hdl|ldl|triglycerid|kreatinin|hba1c|muskel|fett|knochen|wasser|\bbmi\b|masse/i;

/** A392: auch englisch (Mar, May, Oct, Dec), wenn das iPhone so eingestellt ist */
const MONTHS = ['jan', 'feb', 'm[äa]r', 'apr', 'ma[iy]', 'jun', 'jul', 'aug', 'sep', 'o[ck]t', 'nov', 'de[zc]'];
const pad = (n: number) => String(n).padStart(2, '0');
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
function shift(day: string, by: number): string { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + by); return isoOf(d.getFullYear(), d.getMonth() + 1, d.getDate()); }

/** Datum aus dem Text: „gestern“, „heute“, 18.12.2026, 18.12., 18. Dez. 2026. Liegt es in der Zukunft, ist das Vorjahr gemeint. */
export function dayIn(s: string, today: string): string | undefined {
  if (/\b(gestern|yesterday)\b/i.test(s)) return shift(today, -1);
  if (/\b(heute|today)\b/i.test(s)) return today;
  const y0 = Number(today.slice(0, 4));
  const fix = (y: number | undefined, m: number, d: number): string | undefined => {
    if (m < 1 || m > 12 || d < 1 || d > 31) return undefined;
    let x = isoOf(y ?? y0, m, d);
    if (y === undefined && x > today) x = isoOf(y0 - 1, m, d);
    return x <= today ? x : undefined;
  };
  const a = /\b(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?(?!\d)/.exec(s);
  if (a) return fix(a[3] ? (a[3].length === 2 ? 2000 + Number(a[3]) : Number(a[3])) : undefined, Number(a[2]), Number(a[1]));
  const b = new RegExp(`\\b(\\d{1,2})\\.?\\s*(${MONTHS.join('|')})[a-zä]*\\.?(?:\\s+(\\d{4}))?`, 'i').exec(s);
  if (b) return fix(b[3] ? Number(b[3]) : undefined, MONTHS.findIndex((m) => new RegExp(`^${m}`, 'i').test(b[2]!)) + 1, Number(b[1]));
  // A392: englische Reihenfolge „Dec 17, 2026“
  const c = new RegExp(`\\b(${MONTHS.join('|')})[a-z]*\\.?\\s+(\\d{1,2})(?!\\d)(?:,?\\s+(\\d{4}))?`, 'i').exec(s);
  if (c) return fix(c[3] ? Number(c[3]) : undefined, MONTHS.findIndex((m) => new RegExp(`^${m}`, 'i').test(c[1]!)) + 1, Number(c[2]));
  return undefined;
}
export const timeIn = (s: string): string | undefined => { const m = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*(?:uhr)?(?![.\d])/i.exec(s.replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}/g, ' ')); return m && /:|uhr/i.test(m[0]) ? `${pad(Number(m[1]))}:${m[2]}` : undefined; };

/** Datum, Uhrzeit und Spannen entfernen, damit keine Zahl daraus als Wert gelesen wird */
const bare = (s: string) => s
  .replace(/\b\d{1,2}\.\d{1,2}\.(\d{2,4})?/g, ' ')
  .replace(new RegExp(`\\b\\d{1,2}\\.?\\s*(${MONTHS.join('|')})[a-zä]*\\.?(\\s+\\d{4})?`, 'gi'), ' ')
  .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
  .replace(/\b\d{4}\b(?!\s*(?:kg|mg|mmol))/g, ' ')
  .replace(/\d+(?:[.,]\d+)?\s*(?:[–—-]|bis)\s*\d+(?:[.,]\d+)?/g, ' ');
const num = (t: string) => Number(t.replace(',', '.'));
const inKind = (k: VitalId, v: number) => { const x = kindOf(k); return v >= x.lo && v <= x.hi; };

/** Wann gemessen – nur, was ausdrücklich dasteht und für den Wert wählbar ist */
function whenIn(k: ReadKind, s: string): string | undefined {
  if (k === 'gewicht' || k === 'temp') return undefined;
  const opts = kindOf(k).when; const t = s.toLowerCase();
  const pick = (w: string) => (opts.includes(w) ? w : undefined);
  if (/n[üu]chtern/.test(t)) return pick('nüchtern');
  if (/nach dem essen|postprandial/.test(t)) return pick('nach dem Essen');
  if (/ruhe(puls|herz)|in ruhe|ruhewert/.test(t)) return pick('in Ruhe');
  if (/schlaf|nachts|nacht\b/.test(t)) return pick('nachts');
  if (/training|workout|beim gehen|bei bewegung/.test(t)) return pick('bei Bewegung');
  return undefined;
}

type Hit = Omit<Found, 'when' | 'time' | 'day' | 'line'>;
/** Werte mit eindeutiger Einheit – gelten auch ohne Wort davor */
function byUnit(s: string, word: (k: ReadKind) => boolean, lab: boolean): Hit[] {
  const out: Hit[] = []; let m: RegExpExecArray | null;
  const rr = /(\d{2,3})\s*[/|]\s*(\d{2,3})(?!\d)\s*(mm\s*hg)?/gi;
  while ((m = rr.exec(s))) { const a = Number(m[1]), b = Number(m[2]); if ((m[3] || word('rr')) && a > b && inKind('rr', a) && b >= 30 && b <= 160) out.push({ kind: 'rr', v: a, v2: b }); }
  const bpm = /(\d{2,3})\s*(?:spm|bpm|s\s*\/\s*min|schl[äa]ge?\s*(?:\/|pro)\s*min)/gi;
  while ((m = bpm.exec(s))) { const v = Number(m[1]); if (inKind('puls', v)) out.push({ kind: 'puls', v }); }
  const tmp = /(\d{2}[.,]\d{1,2})\s*[°º*]\s*c\b|(\d{2}[.,]\d{1,2})\s*grad\s*c/gi;
  while ((m = tmp.exec(s))) { const v = Math.round(num(m[1] ?? m[2]!) * 10) / 10; if (inKind('temp', v)) out.push({ kind: 'temp', v }); }
  const glu = /(\d{1,3}(?:[.,]\d)?)\s*(mg\s*\/\s*d[lI1]|mmol\s*\/\s*[lI1])\b/gi;
  while ((m = glu.exec(s))) { if (lab && !word('zucker')) continue; const mm = /mmol/i.test(m[2]!); const v = mm ? Math.round(num(m[1]!) * MMOL) : Math.round(num(m[1]!)); if (inKind('zucker', v)) out.push({ kind: 'zucker', v }); }
  const kg = /(\d{2,3}(?:[.,]\d{1,2})?)\s*kg\b/gi;
  while ((m = kg.exec(s))) { const v = Math.round(num(m[1]!) * 10) / 10; if (v >= GEWICHT.lo && v <= GEWICHT.hi) out.push({ kind: 'gewicht', v }); }
  return out;
}
/** Werte, die erst durch das Wort davor eindeutig werden (Prozent, Atemzüge, nackte Zahl) */
function byWord(k: ReadKind, s: string): Hit | undefined {
  let m: RegExpExecArray | null;
  switch (k) {
    case 'spo2': m = /(\d{2,3})\s*%/.exec(s); return m && inKind('spo2', Number(m[1])) ? { kind: k, v: Number(m[1]) } : undefined;
    case 'atem': m = /(?:^|\D)(\d{1,2})(?:\s*(?:atemz[üu]ge|\/\s*min|pro\s*min))?(?!\d|\s*%)/i.exec(s); return m && inKind('atem', Number(m[1])) ? { kind: k, v: Number(m[1]) } : undefined;
    case 'puls': m = /(?:^|\D)(\d{2,3})(?!\d|\s*[%/]|\s*mm|[.,]\d)/.exec(s); return m && inKind('puls', Number(m[1])) ? { kind: k, v: Number(m[1]) } : undefined;
    case 'temp': m = /(\d{2}[.,]\d)(?!\d)/.exec(s); return m && inKind('temp', num(m[1]!)) ? { kind: k, v: num(m[1]!) } : undefined;
    case 'rr': {
      const sys = /\bsys\D{0,14}?(\d{2,3})(?!\d)/i.exec(s), dia = /\bdia\D{0,14}?(\d{2,3})(?!\d)/i.exec(s);
      if (sys && dia) { const a = Number(sys[1]), b = Number(dia[1]); if (a > b && inKind('rr', a) && b >= 30 && b <= 160) return { kind: k, v: a, v2: b }; }
      return undefined;
    }
    default: return undefined;
  }
}

const KEY = (f: Hit) => `${f.kind}|${f.v}|${f.v2 ?? ''}`;
/**
 * Alle Werte aus den Texten (mehrere Durchgänge der Texterkennung). Ein Wort gilt für seine Zeile und die zwei folgenden,
 * bis ein anderes Wort kommt – so liest es Apple Health („Herzfrequenz“ · „72 SPM“ · „14:32“).
 */
export function readVitals(texts: string[], today: string): Found[] {
  const all = texts.join('\n');
  const lab = /cholesterin|hdl|ldl|triglycerid|kreatinin|hba1c|harns[äa]ure/i.test(all);
  const out = new Map<string, Found>();
  for (const text of texts) {
    const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    lines.forEach((line, i) => {
      const words = (Object.keys(WORDS) as ReadKind[]).filter((k) => WORDS[k].test(line));
      // das Fenster: diese Zeile und bis zu zwei folgende, solange dort kein anderes Wort steht
      const win = [line];
      for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) { if ((Object.keys(WORDS) as ReadKind[]).some((k) => !words.includes(k) && WORDS[k].test(lines[j]!))) break; win.push(lines[j]!); }
      const near = win.join(' ');
      if (NOT_A_VALUE.test(line)) return;
      const hits: Hit[] = [...byUnit(bare(line), (k) => words.includes(k) || WORDS[k].test(near), lab)];
      for (const k of words) {
        if (hits.some((h) => h.kind === k)) continue;
        for (const w of win) { if (w !== line && NOT_A_VALUE.test(w)) break; const h = byUnit(bare(w), (x) => x === k, lab).find((x) => x.kind === k) ?? byWord(k, bare(w)); if (h) { hits.push(h); break; } }
        if (k === 'rr' && !hits.some((h) => h.kind === 'rr')) { const h = byWord('rr', bare(near)); if (h) hits.push(h); }
      }
      // Blutdruckgerät: „PUL 67“ neben SYS/DIA
      if (/\bpul\b/i.test(near) && !hits.some((h) => h.kind === 'puls')) { const m = /\bpul\D{0,10}?(\d{2,3})(?!\d)/i.exec(bare(near)); if (m && inKind('puls', Number(m[1]))) hits.push({ kind: 'puls', v: Number(m[1]) }); }
      for (const h of hits) {
        const k = KEY(h); if (out.has(k)) continue;
        const day = dayIn(near, today), time = timeIn(near), when = whenIn(h.kind, near);
        out.set(k, { ...h, line: line.slice(0, 80), ...(when ? { when } : {}), ...(time ? { time } : {}), ...(day ? { day } : {}) });
      }
    });
  }
  // Ein Wert, der als Blutdruck gelesen wurde, ist nicht zugleich Puls (z. B. „128/82“ → nie Puls 128)
  const rr = [...out.values()].filter((f) => f.kind === 'rr');
  for (const [k, f] of out) if (f.kind === 'puls' && rr.some((r) => r.v === f.v || r.v2 === f.v) && !/pul|herz|puls|spm|bpm|min/i.test(f.line)) out.delete(k);
  return [...out.values()].slice(0, 12);
}
