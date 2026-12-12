// V349 (BESTELLUNG P02 12.12. 09:10 „Vom Opponenten zum Promotor“) und Fehler P03 09:30 in der Präsentationsfassung:
// letzte Bewertung je Person, „Umsetzen“ (Thema umgesetzt, Schleifen offen), Rückmeldung, zweites Feedback (9).
import { describe, expect, it } from 'vitest';
import { DEMO_GUEST, DEMO_GUEST_CARD, DEMO_GUEST_CARD2, DEMO_GUEST_REPLY, crmDemoWorkspace } from '../../praesentation/src/workspace/crmDemo';
import { caseLabel, checkOf, waitingLoops, crmEdit, lastScores, npsBoard, openChecks, openLoops, parseTopics, promoterTurn, topicsOf } from '../../praesentation/src/workspace/crm';
import { scoreMatrix, scoreRows, tenths } from '../../praesentation/src/workspace/scoring';
import type { Feedback, Workspace } from '../../praesentation/src/workspace/types';

const WS = crmDemoWorkspace(new Date('2026-12-17T09:00:00Z'));
const add = (ws: Workspace, id: string, at: string, nps: number, text: string): Workspace => ({
  ...ws,
  feedback: [...(ws.feedback ?? []), { id, kind: 'wish', title: text, state: 'new', at, from: DEMO_GUEST, nps, topic: 'dt-1' } as Feedback],
});
const S1 = add(WS, 'dz1', '2026-12-17T09:05:00Z', DEMO_GUEST_CARD.nps, DEMO_GUEST_CARD.text);
const S2 = crmEdit(S1, { op: 'topicDone', topic: 'dt-1' }, new Date('2026-12-17T09:08:00Z'));
const S3 = crmEdit(S2, { op: 'reply', id: 'dz1', text: DEMO_GUEST_REPLY }, new Date('2026-12-17T09:09:00Z'));
const S4 = add(S3, 'dz2', '2026-12-17T09:10:00Z', DEMO_GUEST_CARD2.nps, DEMO_GUEST_CARD2.text);
const hanse = (ws: Workspace) => npsBoard(ws).customers.find((c) => c.customer === 'Hanse College Hamburg')?.nps.nps;

describe('V349 Vom Opponenten zum Promotor', () => {
  it('es zählt die letzte Bewertung je Person', () => {
    expect(lastScores([
      { id: 'a', at: '2026-01-01', from: 'p', nps: 3 } as Feedback,
      { id: 'b', at: '2026-01-02', from: 'p', nps: 9 } as Feedback,
      { id: 'c', at: '2026-01-01', nps: 5 } as Feedback,
    ])).toEqual([9, 5]);
  });
  it('NPS: +11 → 0 (3) → +20 (9); Hanse College −100 → +100', () => {
    expect(npsBoard(WS).total.nps).toBe(11);
    expect(npsBoard(S1).total.nps).toBe(0);
    expect(hanse(S1)).toBe(-100);
    const t = npsBoard(S4).total;
    expect([t.nps, t.promoters, t.passives, t.detractors, t.n]).toEqual([20, 5, 2, 3, 10]);
    expect(hanse(S4)).toBe(100);
    expect(promoterTurn(S4.feedback ?? [], DEMO_GUEST)).toEqual({ from: 3, to: 9 });
    expect(promoterTurn(S1.feedback ?? [], DEMO_GUEST)).toBeNull();
  });
  // V350 (Enrico 11:02–11:08): Ausgangsstand 8 offene Schleifen (ältere Fälle, Antworten vorbereitet), die Kundin kommt dazu
  // V350 (Enrico 11:43): die Schleife schließt erst die Nachbefragung – nach „Zurückmelden“ wartet sie noch
  it('Schleifen: Start 8, mit der Kundin 9; ihre Schleife bleibt offen bis zur Nachbefragung', () => {
    expect(openLoops(WS).length).toBe(8);
    expect(openLoops(S1).length).toBe(9);
    expect(openLoops(S2).some((f) => f.id === 'dz1')).toBe(true);
    expect(waitingLoops(S3).some((f) => f.id === 'dz1')).toBe(true);
    expect(openLoops(S4).some((f) => f.id === 'dz1')).toBe(false);
    expect(openLoops(S4).some((f) => f.id === 'dz2')).toBe(false);
    expect(topicsOf(S2).find((t) => t.id === 'dt-1')?.done).toBe(true);
    expect(parseTopics(JSON.parse(JSON.stringify(topicsOf(S2)))).find((t) => t.id === 'dt-1')?.done).toBe(true);
  });
  it('Scoring/Eisenhower: T6 raus aus Rang und Matrix, grau mit 3,5 bzw. 3,3 (V350: Anzahl zählt Fälle, die Nachbefragung ist keiner)', () => {
    const r2 = scoreRows(S2);
    expect(r2.map((r) => `${r.rank}:${r.name.slice(0, 2)} ${tenths(r.score10)}`).join(' · ')).toBe('1:T2 3,3 · 2:T4 3,1 · 3:T3 3,0 · 4:T1 2,8 · 5:T5 1,8 · 0:T6 3,5');
    expect(scoreMatrix(r2).do).toEqual([]);
    const t1 = scoreRows(S4).find((r) => r.id === 'dt-1')!;
    expect([t1.pCount, t1.pValue, t1.pNps, t1.pEffort, tenths(t1.score10), t1.done]).toEqual([3, 4, 3, 3, '3,3', true]);
  });
  it('Texte heißen „ESources“, nicht „E-Sources“', () => {
    expect(`${DEMO_GUEST_CARD.text} ${DEMO_GUEST_CARD2.text} ${DEMO_GUEST_REPLY}`).not.toMatch(/E-Sources/);
  });
  // V350 (Enrico 09:57–10:00): Wirkungsprüfung (Erfolgskontrolle durch Nachbefragung)
  it('Wirkungsprüfung: nach Zurückmelden offen, die 9 bestätigt, Fall T6.3 Runde 1/2', () => {
    const fk = (ws: Workspace, id: string) => (ws.feedback ?? []).find((f) => f.id === id)!;
    expect(openChecks(S2).some((f) => f.id === 'dz1')).toBe(false);
    expect(checkOf(S3, fk(S3, 'dz1'))).toBe('open');
    expect(openChecks(S3).some((f) => f.id === 'dz1')).toBe(true);
    expect(checkOf(S4, fk(S4, 'dz1'))).toBe('ok');
    expect(openChecks(S4).some((f) => f.id === 'dz1')).toBe(false);
    expect(caseLabel(S4, fk(S4, 'dz1'))).toEqual({ code: 'T6.3', round: 1 });
    expect(caseLabel(S4, fk(S4, 'dz2'))).toEqual({ code: 'T6.3', round: 2 });
    const S4b = add(S3, 'dz2', '2026-12-17T09:10:00Z', 7, 'besser');
    expect(checkOf(S4b, fk(S4b, 'dz1'))).toBe('better');
    expect(openLoops(S4b).some((f) => f.id === 'dz2')).toBe(false);
    const S4c = add(S3, 'dz2', '2026-12-17T09:10:00Z', 4, 'immer noch zu viel');
    expect(checkOf(S4c, fk(S4c, 'dz1'))).toBe('again');
    expect(openLoops(S4c).some((f) => f.id === 'dz2')).toBe(true);
  });
});
