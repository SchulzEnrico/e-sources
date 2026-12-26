/** A541 (F-290, Doc A531, P17): Portale ohne Slot ins Dock oder rechts neben den Desk, einmal für alles und je Case */
import { describe, expect, it } from 'vitest';
import * as Cs from './cases';
import { applyTemplate, parseCaseTemplates, templateFromCase } from './caseTemplates';
import { caseDesk } from './caseDeskId';
import { clampX, clipAt, deskOver, roomFor, scrolled, seenAt, stepX } from './deskScroll';
import { openCase } from './caseOpen';
import { parseRuleSet, setSwitch } from './ruleSet';
import type { ScreenSetup } from './screen';
import type { Case, Workspace } from './types';
import { reducer } from './useWorkspace';
import { defaultWorkspace, newPanel, viewOf } from './workspace';

const setup = { cls: 'laptopL', orientation: 'landscape', lines: 2 } as unknown as ScreenSetup;
const base = (): Workspace => { const w = defaultWorkspace(); return { ...w, layouts: {}, scenarios: [{ id: 'c', name: 'Kunde', space: '', sets: ['a', 'b'] }], portalSets: ['a', 'b'].map((id) => ({ id, name: id, sources: [], seen: [`https://${id}.example/`] })), panels: Array.from({ length: 7 }, (_, i) => ({ ...newPanel(`P${i}`), id: `p${i}` })) } as Workspace; };
const run = (w: Workspace, ...a: Parameters<typeof reducer>[1][]) => a.reduce((x, y) => reducer(x, y), w);
const R = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
const slot = (id: string, rect: ReturnType<typeof R>) => ({ id, rect, panels: [], front: null }) as never;
const view = (...s: [string, ReturnType<typeof R>][]) => ({ slots: s.map(([i, r]) => slot(i, r)), pads: [] });

describe('Was gilt', () => {
  it('ohne Wahl gilt das Dock, der Schalter gilt für alles', () => {
    const w = base(); expect(deskOver(w)).toBe('dock'); expect(deskOver(w, caseDesk('c'))).toBe('dock');
    const s = setSwitch(w, 'overflow', 'scroll'); expect(deskOver(s)).toBe('scroll'); expect(deskOver(s, caseDesk('c'))).toBe('scroll'); expect(parseRuleSet(s.ruleSet)).toEqual(s.ruleSet);
  });
  it('ein Case weicht ab, null nimmt es zurück, Umbenennen lässt es stehen', () => {
    const w = run(base(), { type: 'caseEdit', id: 'c', over: 'scroll' }); expect(deskOver(w, caseDesk('c'))).toBe('scroll'); expect(deskOver(w)).toBe('dock');
    const n = run(w, { type: 'caseEdit', id: 'c', name: 'Neu', color: '#d3514a' }); expect(n.scenarios[0]).toMatchObject({ name: 'Neu', over: 'scroll' });
    expect(run(n, { type: 'caseEdit', id: 'c', over: null }).scenarios[0]).not.toHaveProperty('over');
    expect(deskOver(setSwitch(run(w, { type: 'caseEdit', id: 'c', over: 'dock' }), 'overflow', 'scroll'), caseDesk('c'))).toBe('dock');
  });
  it('wird gelesen, Unsinn fällt weg, eine Vorlage nimmt es mit', () => {
    expect(Cs.parseCases([{ id: 'c', name: 'K', space: '', over: 'scroll' }, { id: 'd', name: 'D', space: '', over: 'links' }], []).map((c) => (c as Case).over)).toEqual(['scroll', undefined]);
    let n = 0; const id = () => `n${n++}`; const w = run(base(), { type: 'caseEdit', id: 'c', over: 'scroll' }); const t = templateFromCase(w, 'c', 'V', id)!;
    expect(t.over).toBe('scroll'); expect(parseCaseTemplates(JSON.parse(JSON.stringify([t])))[0]!.over).toBe('scroll'); const a = applyTemplate(w, t, id)!; expect(a.ws.scenarios.find((c) => c.id === a.caseId)!.over).toBe('scroll');
  });
});

describe('Plätze rechts vom Desk', () => {
  const halves = view(['l', R(0, 0, 0.5, 1)], ['r', R(0.5, 0, 0.5, 1)]);
  it('ohne Main Stage schließen sie rechts an, je Portal ein Haltepunkt', () => {
    const r = roomFor(halves, 3, undefined, 2); expect(r.rects.map((x) => x.x)).toEqual([1, 1.5, 2]); expect(r.stops).toEqual([0, 0.5, 1, 1.5]); expect(r.max).toBe(1.5); expect(r.still).toBeUndefined();
  });
  it('Main Stage links: sie steht, der letzte Halt zeigt das letzte Portal ganz daneben', () => {
    const r = roomFor(halves, 2, 'l', 2); expect(r).toMatchObject({ still: 'l', max: 1 }); const last = { ...r.rects[1]!, x: r.rects[1]!.x - r.max };
    expect(last).toEqual(R(0.5, 0, 0.5, 1)); expect(seenAt(last, R(0, 0, 0.5, 1))).toBe('all');
    const v = scrolled(halves as never, r.max, r.still); expect(v.slots.map((s) => [s.id, s.rect.x])).toEqual([['l', 0], ['r', -0.5]]); expect(seenAt(v.slots[1]!.rect, v.slots[0]!.rect)).toBe('out');
  });
  it('Main Stage rechts: die Portale kommen gleich hinter ihr hervor, ohne Lücke', () => {
    const r = roomFor(halves, 1, 'r', 2); expect(r.rects[0]!.x).toBe(0.5); expect(r.max).toBe(0.5); expect(seenAt(r.rects[0]!, R(0.5, 0, 0.5, 1))).toBe('out'); expect(seenAt({ ...r.rects[0]!, x: 0 }, R(0.5, 0, 0.5, 1))).toBe('all');
  });
  it('Main Stage oben über die ganze Breite: die Portale laufen darunter', () => {
    const r = roomFor(view(['o', R(0, 0, 1, 0.5)], ['u', R(0, 0.5, 1, 0.5)]), 2, 'o', 2); expect(r.rects[0]).toEqual(R(1, 0.5, 0.5, 0.5)); expect(r.max).toBe(1);
  });
  it('füllt die Main Stage alles, läuft sie mit, sonst wäre nichts zu sehen', () => expect(roomFor(view(['l', R(0, 0, 1, 1)]), 1, 'l', 2).still).toBeUndefined());
  it('Schritte halten an jedem Portal und an beiden Enden', () => {
    const r = roomFor(halves, 2, undefined, 2); expect([stepX(0, 1, r), stepX(0.2, 1, r), stepX(1, 1, r), stepX(0.7, -1, r), stepX(0, -1, r)]).toEqual([0.5, 0.5, 1, 0.5, 0]); expect([clampX(9, r), clampX(-1, r), clampX(3, null)]).toEqual([1, 0, 0]);
  });
  it('neben der Main Stage wird beschnitten, was dahinter liegt', () => {
    expect(clipAt(R(0.25, 0, 0.5, 1), R(0, 0, 0.5, 1), 1000)).toBe('inset(-9999px -9999px -9999px 250px)'); expect(clipAt(R(0.25, 0, 0.5, 1), R(0.5, 0, 0.5, 1), 1000)).toBe('inset(-9999px 250px -9999px -9999px)');
    expect(clipAt(R(0.5, 0, 0.5, 1), R(0, 0, 0.5, 1), 1000)).toBeUndefined(); expect(clipAt(R(0, 0.5, 1, 0.5), R(0, 0, 1, 0.5), 1000)).toBeUndefined(); expect(clipAt(R(0, 0, 1, 1), undefined, 1000)).toBeUndefined();
  });
});

describe('Portale rechts', () => {
  it('Aufrufen tauscht nicht mehr, der Stand bleibt derselbe wie im Dock', () => {
    const w = base(); const v = viewOf(w, setup); const id = v.dock[0]!.id; expect(v.dock.length).toBeGreaterThan(0);
    expect(viewOf(run(w, { type: 'stackFront', setup, id }), setup).dock.map((p) => p.id)).not.toContain(id);
    const s = setSwitch(w, 'overflow', 'scroll'); expect(viewOf(run(s, { type: 'stackFront', setup, id }), setup).dock.map((p) => p.id)).toEqual(v.dock.map((p) => p.id));
    expect(viewOf(run(s, { type: 'portalUndock', setup, id }), setup).dock.map((p) => p.id)).not.toContain(id);
  });
  it('eine Collection ohne Platz legt sich nach rechts, ein Case am kleinen Bildschirm ebenso', () => {
    const s = setSwitch(base(), 'overflow', 'scroll'); const near = viewOf(s, setup).slots[0]!; const o = run(s, { type: 'portalSetOpen', setup, id: 'a', max: 1, near: near.id }); const p = o.panels.find((x) => x.set === 'a')!;
    expect(viewOf(o, setup).dock.map((x) => x.id)).toContain(p.id); expect(viewOf(o, setup).slots.map((x) => x.front.id)).toContain(near.front.id);
    const c = openCase(s, 'c', setup, 1)!; expect(viewOf(c.ws, { ...setup, win: c.win }).dock).toHaveLength(1);
  });
});
