/**
 * V348 (BESCHLUSS + BESTELLUNG P02 12.12., Doc E-P01, Variante B): Scoring-Modell der Dozentin (Tag 2, F. 24–25)
 * für die Feedback-Themen der CRM-Sicht, dazu Eisenhower aus den Teil-Scores (Muster Lead-Matrix Tag 4, F. 38).
 *
 * Kriterien (Gewicht, Punkte 1–5):
 * - Anzahl Rückmeldungen (0,3): Punkte = Zahl der Rückmeldungen zum Thema (mindestens 1, höchstens 5)
 * - Kundenwert der Geber (0,3): Durchschnitt der Geber, A = 5 · B = 3 · C = 1, kaufmännisch gerundet
 * - Wirkung auf den NPS (0,2): 1 + Zahl der Kritiker (0–6) zum Thema, höchstens 5 – jeder Kritiker zieht den NPS herunter
 * - Aufwand (0,2): fest je Thema, 5 = wenig Aufwand (neue Themen: 3)
 * Score = Σ Punkte × Gewicht (exakt in Zehnteln gerechnet). Rang nach Score, bei Gleichstand nach dem Paarvergleich.
 * Eisenhower: dringend = Ø(Anzahl, NPS-Wirkung), wichtig = Ø(Kundenwert, Aufwand), „hoch“ ab 3,0.
 * Allgemeine Regeln (Regel V248): gelten für jedes Thema und jede neue Rückmeldung ohne Nacharbeit.
 */
import type { Workspace } from './types';
import { customerOf, lastScores, topicRank, topicsOf } from './crm';
import { feedbackOf } from './feedback';
import { DEMO_ABC, DEMO_EFFORT } from './crmDemo';

export const WEIGHTS = { count: 0.3, value: 0.3, nps: 0.2, effort: 0.2 } as const;
const W10 = { count: 3, value: 3, nps: 2, effort: 2 };
export const ABC_POINTS = { A: 5, B: 3, C: 1 } as const;
export const DEFAULT_EFFORT = 3;
export type Quad = 'do' | 'plan' | 'delegate' | 'drop';

export interface ScoreRow {
  id: string;
  name: string;
  count: number;
  critics: number;
  /** Punkte je Kriterium */
  pCount: number;
  pValue: number;
  pNps: number;
  pEffort: number;
  /** Score in Zehnteln (37 = 3,7) – exakt, ohne Rundungsfehler */
  score10: number;
  rank: number;
  /** Teil-Scores in Zehnteln (Mittelwert zweier Kriterien) */
  urgent10: number;
  important10: number;
  quad: Quad;
  /** V349: Thema umgesetzt – steht unter der Tabelle (grau), zählt nicht im Rang und nicht in der Matrix */
  done: boolean;
}

const clamp = (n: number) => Math.max(1, Math.min(5, n));

export function scoreRows(ws: Workspace): ScoreRow[] {
  const all = feedbackOf(ws);
  const pairRank = new Map(topicRank(ws).map((r) => [r.topic.id, r.rank]));
  const rows = topicsOf(ws).map((t) => {
    const allItems = all.filter((f) => f.topic === t.id);
    // V350: Anzahl und Kundenwert zählen Fälle (je Person einer), nicht jede Bewertung – eine Nachbefragung ist kein neues Feedback
    const seen = new Set<string>();
    const items = allItems.filter((f) => (f.from ? (seen.has(f.from) ? false : (seen.add(f.from), true)) : true));
    // V349: Kritiker nach der letzten Bewertung je Person (wie der NPS) – wer zum Förderer wurde, zählt nicht mehr
    const critics = lastScores(allItems).filter((x) => x <= 6).length;
    const vals = items.map((f) => ABC_POINTS[DEMO_ABC[customerOf(ws, f) ?? ''] ?? 'C']);
    // Durchschnitt kaufmännisch gerundet: (Summe·2 + n) div (2n)
    const pValue = vals.length ? clamp(Math.floor((2 * vals.reduce((a, b) => a + b, 0) + vals.length) / (2 * vals.length))) : 1;
    const pCount = clamp(items.length);
    const pNps = clamp(1 + critics);
    const pEffort = clamp(DEMO_EFFORT[t.id] ?? DEFAULT_EFFORT);
    const score10 = W10.count * pCount + W10.value * pValue + W10.nps * pNps + W10.effort * pEffort;
    const urgent10 = 5 * (pCount + pNps);
    const important10 = 5 * (pValue + pEffort);
    const u = urgent10 >= 30;
    const i = important10 >= 30;
    const quad: Quad = u && i ? 'do' : i ? 'plan' : u ? 'delegate' : 'drop';
    return { id: t.id, name: t.name, count: items.length, critics, pCount, pValue, pNps, pEffort, score10, rank: 0, urgent10, important10, quad, done: !!t.done };
  });
  // V349: umgesetzte Themen stehen hinter den offenen und bekommen keinen Rang (0)
  rows.sort((a, b) => Number(a.done) - Number(b.done) || b.score10 - a.score10 || (pairRank.get(a.id) ?? 99) - (pairRank.get(b.id) ?? 99));
  let n = 0;
  rows.forEach((r) => (r.rank = r.done ? 0 : ++n));
  return rows;
}

/** Zehntel als Text: 37 → „3,7“, 30 → „3,0“. */
export const tenths = (n: number): string => `${Math.floor(n / 10)},${n % 10}`;

/** Rechenweg: „0,3 × 3 + 0,3 × 4 + 0,2 × 4 + 0,2 × 3 = 3,5“. */
export const calcText = (r: ScoreRow): string =>
  `0,3 × ${r.pCount} + 0,3 × ${r.pValue} + 0,2 × ${r.pNps} + 0,2 × ${r.pEffort} = ${tenths(r.score10)}`;

export function scoreMatrix(rows: ScoreRow[]): Record<Quad, ScoreRow[]> {
  const out: Record<Quad, ScoreRow[]> = { do: [], plan: [], delegate: [], drop: [] };
  for (const r of rows) if (!r.done) out[r.quad].push(r);
  return out;
}
