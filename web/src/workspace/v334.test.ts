import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';
import * as Crm from './crm';
import { DEMO_GUEST, DEMO_GUEST_CARD, crmDemoWorkspace } from './crmDemo';
import { DEMO } from './demoMode';
import { reducer } from './useWorkspace';
import { parseWorkspace } from './storage';
import { mergeWorkspaces } from './merge';
import { APP_VERSION, FEEDBACK_STATES, addFeedback, parseFeedback } from './feedback';

// V334 (Doc P-01 V333): Präsentation „Kundenfeedback im CRM“ – B1 Absender, B2 NPS, B3 Zurückgemeldet, B4 Themen,
// Demo-Bereich „Beispiel-CRM“ mit den Beispieldaten aus Abschnitt D.

const NOW = new Date('2026-12-08T18:00:00Z');
const demo = () => crmDemoWorkspace(NOW);
const ranks = (w: Workspace) => Crm.topicRank(w).map((r) => r.topic.name.slice(0, 2));

describe('B2 NPS', () => {
  it('Anteil 9–10 minus Anteil 0–6', () => {
    expect(Crm.npsOf([6, 9, 7, 8, 10, 5, 9, 9, 4])).toEqual({ nps: 11, n: 9, promoters: 4, passives: 2, detractors: 3 });
    expect(Crm.npsOf([6, 9, 7, 8, 10, 5, 9, 9, 4, 3]).nps).toBe(0);
    expect(Crm.npsOf([]).nps).toBeNull();
    expect(Crm.npsOf([10, 10]).nps).toBe(100);
    expect(Crm.npsOf([0, 11, 2.5]).n).toBe(1);
  });
  it('Text mit Vorzeichen', () => {
    expect([Crm.npsText(11), Crm.npsText(0), Crm.npsText(-20), Crm.npsText(null)]).toEqual(['+11', '0', '−20', '–']);
  });
});

describe('Demo-Bereich: Ausgangslage aus Abschnitt D', () => {
  it('9 Rückmeldungen, 6 Kunden mit Rückmeldung, NPS +11', () => {
    const w = demo();
    const b = Crm.npsBoard(w);
    expect(w.feedback?.length).toBe(9);
    expect(b.total.nps).toBe(11);
    expect(b.customers.length).toBe(6);
    expect(b.customers.find((c) => c.customer === 'Musterlogistik Nord GmbH')?.items.length).toBe(2);
    expect(b.customers.find((c) => c.customer === 'Testwerk Elbe AG')?.nps.nps).toBe(-50);
  });
  it('Rangfolge T2 · T4 · T3 · T6 · T1 · T5, alle Paare verglichen, keine Pfeile', () => {
    const w = demo();
    expect(ranks(w)).toEqual(['T2', 'T4', 'T3', 'T6', 'T1', 'T5']);
    expect(Crm.topicRank(w).every((r) => r.missing === 0 && r.move === 0)).toBe(true);
  });
  it('offene Schleifen: erledigt/verworfen ohne Rückmeldung', () => {
    expect(Crm.openLoops(demo()).map((f) => f.id)).toEqual(['df-2', 'df-6', 'df-8']);
  });
  it('Live-Teil: Dozentin gibt Feedback, NPS fällt auf 0, T1 springt nach Runde auf Rang 1', () => {
    let w = demo();
    w = addFeedback(w, { kind: 'wish', title: DEMO_GUEST_CARD.text, what: DEMO_GUEST_CARD.text }, { id: 'live', now: NOW })!.ws;
    for (const o of [{ op: 'from', id: 'live', person: DEMO_GUEST }, { op: 'nps', id: 'live', value: DEMO_GUEST_CARD.nps }, { op: 'topic', id: 'live', topic: DEMO_GUEST_CARD.topic }] as Crm.CrmOp[]) w = Crm.crmEdit(w, o, NOW);
    expect(Crm.npsBoard(w).total.nps).toBe(0);
    w = Crm.crmEdit(w, { op: 'round', topic: 'dt-1' }, NOW);
    for (const b of ['dt-2', 'dt-3', 'dt-4', 'dt-5', 'dt-6']) w = Crm.crmEdit(w, { op: 'pair', a: 'dt-1', b, score: 2 }, NOW);
    expect(ranks(w)).toEqual(['T1', 'T2', 'T4', 'T3', 'T6', 'T5']);
    const r = Crm.topicRank(w);
    expect(r.map((x) => x.move)).toEqual([4, -1, -1, -1, -1, 0]);
    // Kreislauf schließen
    const loops = Crm.openLoops(w).length;
    w = Crm.crmEdit(w, { op: 'reply', id: 'df-6', text: 'Danke – wir vereinfachen die Einstellungen.' }, NOW);
    expect(Crm.openLoops(w).length).toBe(loops - 1);
    expect(w.feedback?.find((f) => f.id === 'df-6')).toMatchObject({ state: 'replied', reply: { text: 'Danke – wir vereinfachen die Einstellungen.', at: NOW.toISOString() } });
  });
  it('„Ihre Rückmeldungen“ an der Person', () => {
    expect(Crm.feedbackFrom(demo(), 'dp-a').map((f) => f.id)).toEqual(['df-1']);
  });
  it('im Test kein Demo-Modus (Adresse ohne ?demo=crm)', () => expect(DEMO).toBe(false));
});

describe('B4 Paarvergleich', () => {
  const base = (): Workspace => {
    let w: Workspace = defaultWorkspace();
    w = Crm.crmEdit(w, { op: 'topicAdd', topic: 'a', name: 'A' }, new Date('2026-12-01T10:00:00Z'));
    w = Crm.crmEdit(w, { op: 'topicAdd', topic: 'b', name: 'B' }, new Date('2026-12-02T10:00:00Z'));
    return w;
  };
  it('Paar steht am jüngeren Thema, Sicht von beiden Seiten', () => {
    let w = Crm.crmEdit(base(), { op: 'pair', a: 'a', b: 'b', score: 2 }, NOW);
    expect(w.topics?.find((t) => t.id === 'b')?.vs).toEqual({ a: 0 });
    expect(w.topics?.find((t) => t.id === 'a')?.vs).toBeUndefined();
    expect([Crm.pairOf(w, 'a', 'b'), Crm.pairOf(w, 'b', 'a')]).toEqual([2, 0]);
    w = Crm.crmEdit(w, { op: 'pair', a: 'b', b: 'a', score: 1 }, NOW);
    expect(Crm.pairOf(w, 'a', 'b')).toBe(1);
  });
  it('neues Thema braucht n−1 Vergleiche, fehlende zählen als gleich', () => {
    let w = Crm.crmEdit(base(), { op: 'pair', a: 'a', b: 'b', score: 0 }, NOW);
    w = Crm.crmEdit(w, { op: 'topicAdd', topic: 'c', name: 'C' }, NOW);
    expect(Crm.missingPairs(w, 'c')).toEqual(['a', 'b']);
    expect(ranks(w)).toEqual(['B', 'C', 'A']);
    expect(Crm.topicRank(w).find((r) => r.topic.id === 'c')?.was).toBeUndefined();
    expect(Crm.topicRank(w).find((r) => r.topic.id === 'b')?.was).toBe(1);
  });
  it('Thema löschen nimmt Paare und Zuordnung mit; Rückgängig stellt die Zuordnung wieder her', () => {
    let w = Crm.crmEdit(base(), { op: 'pair', a: 'a', b: 'b', score: 2 }, NOW);
    w = addFeedback(w, { kind: 'wish', title: 'x' }, { id: 'f1', now: NOW })!.ws;
    w = Crm.crmEdit(w, { op: 'topic', id: 'f1', topic: 'a' }, NOW);
    const item = w.topics![0];
    const gone = Crm.crmEdit(w, { op: 'topicRemove', topic: 'a' }, NOW);
    expect(gone.topics?.map((t) => t.id)).toEqual(['b']);
    expect(gone.topics?.[0].vs).toBeUndefined();
    expect(gone.feedback?.[0].topic).toBeUndefined();
    const back = Crm.crmEdit(gone, { op: 'topicRestore', item, index: 0, feedback: ['f1'] }, NOW);
    expect(back.feedback?.[0].topic).toBe('a');
    expect(back.topics?.map((t) => t.id)).toEqual(['a', 'b']);
  });
  it('Eisenhower nach dringend/wichtig', () => {
    let w = Crm.crmEdit(base(), { op: 'flags', topic: 'a', urgent: true, important: true }, NOW);
    w = Crm.crmEdit(w, { op: 'flags', topic: 'b', important: true }, NOW);
    const e = Crm.eisenhower(w);
    expect([e.do.length, e.plan.length, e.delegate.length, e.drop.length]).toEqual([1, 1, 0, 0]);
    w = Crm.crmEdit(w, { op: 'flags', topic: 'a', urgent: false, important: false }, NOW);
    expect(w.topics?.[0].urgent).toBeUndefined();
  });
  it('ungültige Ziele ändern nichts', () => {
    const w = base();
    expect(Crm.crmEdit(w, { op: 'pair', a: 'a', b: 'a', score: 2 }, NOW)).toBe(w);
    expect(Crm.crmEdit(w, { op: 'topicAdd', topic: 'a', name: 'doppelt' }, NOW)).toBe(w);
    expect(Crm.crmEdit(w, { op: 'nps', id: 'gibtsnicht', value: 3 }, NOW)).toBe(w);
  });
});

describe('Speichern, Laden, Abgleich', () => {
  it('Felder überleben Speichern und Laden', () => {
    const w = parseWorkspace(JSON.parse(JSON.stringify(demo())))!;
    expect(w.topics?.length).toBe(6);
    expect(ranks(w)).toEqual(['T2', 'T4', 'T3', 'T6', 'T1', 'T5']);
    expect(w.feedback?.find((f) => f.id === 'df-5')).toMatchObject({ from: 'dp-e', nps: 10, topic: 'dt-3', state: 'replied' });
    expect(w.persons?.find((p) => p.id === 'dp-a')?.customer).toBe('Musterlogistik Nord GmbH');
  });
  it('ungültige Werte fallen weg', () => {
    const f = parseFeedback([{ id: 'x', kind: 'wish', title: 't', at: NOW.toISOString(), state: 'replied', nps: 11, from: 5, reply: { text: '', at: 'x' } }])[0];
    expect(f.state).toBe('replied');
    expect(f.nps).toBeUndefined();
    expect(f.from).toBeUndefined();
    expect(f.reply).toBeUndefined();
    expect(Crm.parseTopics([{ id: 't', name: 'T', at: NOW.toISOString(), vs: { weg: 2 } }])[0].vs).toBeUndefined();
  });
  it('Zustand „Zurückgemeldet“ ist die letzte Spalte', () => expect(FEEDBACK_STATES.at(-1)).toBe('replied'));
  it('Reducer-Aktion crm', () => {
    const w = reducer(demo(), { type: 'crm', o: { op: 'nps', id: 'df-1', value: 2 }, at: NOW.toISOString() });
    expect(w.feedback?.[0].nps).toBe(2);
  });
  it('Themen werden je Thema zusammengeführt (F-278)', () => {
    const a = demo();
    const here = Crm.crmEdit(a, { op: 'topicName', topic: 'dt-1', name: 'T1 Einfacher bedienen' }, NOW);
    const there = Crm.crmEdit(a, { op: 'topicAdd', topic: 'dt-7', name: 'T7 Neu' }, NOW);
    const r = mergeWorkspaces({ ...here, sync: { t: { topics: { 'dt-1': { _: 2, name: 2 } } } } }, { ...there, sync: { t: { topics: { 'dt-7': { _: 3, c: 3 } } } } }, { hereNewer: false, syncedAt: 1 });
    expect(r.ws.topics?.map((t) => t.name)).toContain('T1 Einfacher bedienen');
    expect(r.ws.topics?.map((t) => t.id)).toContain('dt-7');
  });
});

describe('V334 Fassung', () => {
  it('APP_VERSION ≥ V334', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(334));
});

describe('V334 Prüfliste', () => {
  it('Punkte 218–220', async () => {
    const Pl = await import('./pruefliste');
    expect(Pl.PRUEFLISTE.slice(217, 220).map((p) => p.nr)).toEqual([218, 219, 220]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(220);
  });
});
