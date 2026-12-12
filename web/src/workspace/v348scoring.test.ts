// V348 (BESCHLUSS + BESTELLUNG P02 12.12., Doc E-P01): Scoring-Modell und Eisenhower aus den Teil-Scores in der
// Präsentationsfassung – Ausgangsstand und Stand nach dem Feedback der Dozentin (Karte: T6, NPS 3).
import { describe, expect, it } from 'vitest';
import { DEMO_GUEST, DEMO_GUEST_CARD, crmDemoWorkspace } from '../../praesentation/src/workspace/crmDemo';
import { calcText, scoreMatrix, scoreRows, tenths } from '../../praesentation/src/workspace/scoring';

const WS = crmDemoWorkspace(new Date('2026-12-18T09:00:00Z'));
const AFTER = {
  ...WS,
  feedback: [
    ...(WS.feedback ?? []),
    { id: 'dz', kind: 'wish' as const, title: DEMO_GUEST_CARD.text, state: 'new' as const, at: '2026-12-18T09:00:00Z', from: DEMO_GUEST, nps: DEMO_GUEST_CARD.nps, topic: DEMO_GUEST_CARD.topic },
  ],
};
const brief = (rows: ReturnType<typeof scoreRows>) => rows.map((r) => `${r.name.slice(0, 2)} ${tenths(r.score10)}`).join(' · ');

describe('V348 Scoring der Präsentation', () => {
  it('Ausgangsstand: Reihenfolge wie im Paarvergleich, T6 Rang 5 mit 2,7', () => {
    expect(brief(scoreRows(WS))).toBe('T2 3,3 · T4 3,1 · T3 3,0 · T1 2,8 · T6 2,7 · T5 1,8');
  });
  it('nach dem Feedback der Dozentin: T6 3,5 auf Rang 1, Rechenweg stimmt', () => {
    const rows = scoreRows(AFTER);
    expect(brief(rows)).toBe('T6 3,5 · T2 3,3 · T4 3,1 · T3 3,0 · T1 2,8 · T5 1,8');
    expect(calcText(rows[0])).toBe('0,3 × 3 + 0,3 × 4 + 0,2 × 4 + 0,2 × 3 = 3,5');
  });
  it('Eisenhower aus den Teil-Scores: T6 vorher planen, nachher sofort', () => {
    const q = (ws: typeof WS) => Object.fromEntries(Object.entries(scoreMatrix(scoreRows(ws))).map(([k, v]) => [k, v.map((r) => r.name.slice(0, 2)).join(',')]));
    expect(q(WS)).toEqual({ do: '', plan: 'T2,T4,T3,T1,T6', delegate: '', drop: 'T5' });
    expect(q(AFTER)).toEqual({ do: 'T6', plan: 'T2,T4,T3,T1', delegate: '', drop: 'T5' });
    const t1 = scoreRows(WS).find((r) => r.id === 'dt-1')!;
    expect([tenths(t1.urgent10), tenths(t1.important10)]).toEqual(['2,5', '3,0']);
  });
  it('neues Thema ohne Rückmeldungen bekommt Mindestpunkte und Aufwand 3', () => {
    const ws = { ...WS, topics: [...(WS.topics ?? []), { id: 'neu', name: 'T7 Neu', at: '2026-12-18T09:00:00Z' }] };
    const r = scoreRows(ws).find((x) => x.id === 'neu')!;
    expect([r.pCount, r.pValue, r.pNps, r.pEffort, tenths(r.score10)]).toEqual([1, 1, 1, 3, '1,4']);
  });
});

// V348 (Enrico 08:49): gespeicherter alter Demo-Stand bekommt beim Laden die neuen Namen – nirgends „Dozentin“
import { refreshDemoPersons } from '../../praesentation/src/workspace/crmDemo';
describe('V348 Beispielpersonen auffrischen', () => {
  it('alter Stand „Dozentin · Bildungswerk“ wird zu „Frau K. Beispiel · Hanse College Hamburg“', () => {
    const old = { ...WS, persons: (WS.persons ?? []).map((p) => (p.id === DEMO_GUEST ? { ...p, name: 'Dozentin (Rolle im Live-Teil)', customer: 'Bildungswerk Beispiel e. V.' } : p)) };
    const ws = refreshDemoPersons(old);
    const k = (ws.persons ?? []).find((p) => p.id === DEMO_GUEST)!;
    expect([k.name, k.customer]).toEqual(['Frau K. Beispiel', 'Hanse College Hamburg']);
    expect(JSON.stringify(ws.persons)).not.toContain('Dozentin');
    expect(refreshDemoPersons(ws)).toBe(ws);
  });
});
