import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as FT from './focusTimer';
import * as TM from './timers';
import { reducer } from './useWorkspace';
import { deleteRule, restoreRule, ruleList, ruleOn, setRuleOn } from './rules';
import { parseWorkspace } from './storage';
import type { Workspace } from './types';

/** V196 (F-90 Rest, F-91; Doc „V195 – Mehrere Timer, eigene Regeln und Team-Timer“, Option B, M1–M11). */
const NOW = Date.parse('2026-11-30T09:00:00');
const M = FT.MIN;
const withNote = (): Workspace => No.createNote(W.defaultWorkspace(), { title: 'Karte' }, { id: 'k', now: NOW }).ws;
const on = (ws: Workspace) => (id: string) => ruleOn(ws, id);

describe('V196: mehrere Timer', () => {
  it('M2: höchstens 5 Timer, davon 1 Fokus-Timer', () => {
    const more = [1, 2, 3].map((i) => TM.newCount(`c${i}`, 'X', 5, NOW));
    expect(TM.canAdd(undefined, more)).toBe(true);
    expect(TM.canAdd({}, more)).toBe(true);
    expect(TM.canAdd({}, [...more, TM.newCount('c4', 'Y', 5, NOW)])).toBe(false);
    expect(TM.countAll({}, more)).toBe(4);
  });

  it('M5/M6: Countdown meldet „Noch 5 min“ einmal und am Ende „Fertig“; Anhalten zählt nicht', () => {
    let c = TM.newCount('c', 'Termin', 15, NOW);
    expect(c.length).toBe(15 * M);
    expect(TM.countTick(c, NOW + 9 * M).event).toBeUndefined();
    const w = TM.countTick(c, NOW + 10 * M);
    expect(w.event).toBe('warn');
    c = w.c!;
    expect(TM.countTick(c, NOW + 11 * M).event).toBeUndefined();
    expect(TM.countTick(c, NOW + 15 * M).event).toBe('done');
    const held = FT.hold(c, NOW + 12 * M);
    expect(TM.countTick(held, NOW + 30 * M).event).toBeUndefined();
    const back = FT.resume(held, NOW + 20 * M);
    expect(FT.remaining(back, NOW + 20 * M)).toBe(3 * M);
    // kurze Countdowns (≤ 5 min) melden nur „Fertig“
    expect(TM.countTick(TM.newCount('e', 'Ei', 5, NOW), NOW + 1 * M).event).toBeUndefined();
    expect(TM.newCount('f', '  ', 7, NOW).name).toBe('7 min');
  });

  it('M11: Timer überstehen Neuladen; Unsinn fällt weg', () => {
    const c = TM.newCount('c', 'Mittag', 30, NOW);
    const t = TM.newTeam('t', 'Sprint', ['me', 'p1', 'p1'], NOW, FT.FOCUS_DEFAULT);
    expect(t.people).toEqual(['me', 'p1']);
    const back = TM.cleanMore(JSON.parse(JSON.stringify([c, t, { id: 'x', kind: 'count' }, { kind: 'team', id: 'y', people: [] }, c, 7])));
    expect(back).toEqual([c, t]);
    expect(TM.cleanMore(Array.from({ length: 9 }, (_, i) => TM.newCount(`c${i}`, 'X', 5, NOW)))).toHaveLength(4);
  });

  it('M9/M10: gemeinsamer Timer – Phasen wie Fokus, nach der Pause geht es gemeinsam weiter; bucht je Teilnehmer', () => {
    let ws = withNote();
    const me = 'me';
    let t = TM.newTeam('t', 'Sprint', [me, 'p1', 'p2'], NOW, FT.FOCUS_DEFAULT, 'k');
    expect(t.phase).toBe('focus');
    const s = TM.teamTick(t, NOW + 25 * M, FT.FOCUS_DEFAULT, []);
    expect(s.event).toBe('focusEnd');
    expect(s.t!.phase).toBe('pause');
    expect(s.t!.people).toEqual([me, 'p1', 'p2']);
    expect(s.book).toEqual({ note: 'k', min: 25 });
    t = s.t!;
    const n = TM.teamTick(t, NOW + 31 * M, FT.FOCUS_DEFAULT, []);
    expect(n.event).toBe('pauseEnd');
    expect(n.t!.phase).toBe('focus');
    expect(n.t!.id).toBe('t');
    ws = TM.bookTeam(ws, 'k', 25, [me, 'p1', 'p2'], NOW, me);
    const log = No.noteById(ws, 'k')!.timeLog!;
    expect(log.map((e) => e.person)).toEqual([undefined, 'p1', 'p2']);
    expect(No.noteById(ws, 'k')!.effort!.actual).toBe(1.25);
    ws = TM.unbookTeam(ws, 'k', 25, [me, 'p1', 'p2'], me);
    expect(No.noteById(ws, 'k')!.timeLog).toBeUndefined();
    // über den Reducer
    const r = reducer(withNote(), { type: 'teamBook', id: 'k', min: 10, people: ['p1'], now: NOW });
    expect(No.noteById(r, 'k')!.timeLog![0].person).toBe('p1');
    expect(TM.teamStop(TM.newTeam('t', 'S', [me], NOW, FT.FOCUS_DEFAULT, 'k'), NOW + 3 * M)).toEqual({ book: { note: 'k', min: 3 }, event: 'stopped', t: undefined });
  });
});

describe('V196: eigene Timer-Regeln (M7, M8)', () => {
  it('Hinweis nach X Minuten – je Schwelle einmal je Strecke, eingebaute 90 bleibt', () => {
    let ws = reducer(W.defaultWorkspace(), { type: 'timerRuleAdd', rule: { id: 'r1', kind: 'streak', n: 45 } });
    expect(TM.breakMarks(ws, 'focus', on(ws))).toEqual([45, 90]);
    const cfg = { ...FT.FOCUS_DEFAULT, focus: 120 };
    const t = FT.startFocus(undefined, NOW, cfg);
    const a = FT.tick(t, NOW + 46 * M, cfg, TM.breakMarks(ws, 'focus', on(ws)));
    expect(a).toMatchObject({ event: 'break', breakMin: 45 });
    expect(FT.tick(a.t!, NOW + 50 * M, cfg, [45, 90]).event).toBeUndefined();
    expect(FT.tick(a.t!, NOW + 91 * M, cfg, [45, 90])).toMatchObject({ event: 'break', breakMin: 90 });
    // alter Stand (V186, nur `told`) bleibt still
    expect(FT.tick({ ...t, told: true }, NOW + 95 * M, cfg, true).event).toBeUndefined();
    // ausgeschaltet: nur noch 90
    ws = setRuleOn(ws, TM.timerRuleId('r1'), false);
    expect(TM.breakMarks(ws, 'focus', on(ws))).toEqual([90]);
    ws = setRuleOn(ws, 'pause', false);
    expect(TM.breakMarks(ws, 'focus', on(ws))).toEqual([]);
  });

  it('Lange Pause nach jeder n-ten Phase; „Gilt für“ trennt Fokus und gemeinsam', () => {
    let ws = reducer(W.defaultWorkspace(), { type: 'timerRuleAdd', rule: { id: 'e', kind: 'every', n: 2, for: 'team' } });
    expect(TM.cfgFor(ws, 'focus', FT.FOCUS_DEFAULT, on(ws)).every).toBe(4);
    expect(TM.cfgFor(ws, 'team', FT.FOCUS_DEFAULT, on(ws)).every).toBe(2);
    ws = reducer(ws, { type: 'timerRuleChange', id: 'e', patch: { for: undefined, n: 99 } });
    expect(ws.timerRules).toEqual([{ id: 'e', kind: 'every', n: 10 }]);
    expect(TM.cfgFor(ws, 'focus', FT.FOCUS_DEFAULT, on(ws)).every).toBe(10);
  });

  it('Cockpit › Regeln: Zeile mit Klartext, löschen mit Rückgängig an derselben Stelle', () => {
    let ws = reducer(W.defaultWorkspace(), { type: 'timerRuleAdd', rule: { id: 'a', kind: 'streak', n: 60 } });
    ws = reducer(ws, { type: 'timerRuleAdd', rule: { id: 'b', kind: 'every', n: 3, for: 'focus' } });
    const rows = ruleList(ws).filter((r) => r.kind === 'timer');
    expect(rows.map((r) => r.name)).toEqual(['Pause nach 60 Minuten', 'Lange Pause nach 3 Phasen']);
    expect(rows[1].text).toMatch(/nur Fokus-Timer/);
    ws = setRuleOn(ws, 'timer:a', false);
    const d = deleteRule(ws, 'timer:a');
    expect(d.ws.timerRules).toEqual([{ id: 'b', kind: 'every', n: 3, for: 'focus' }]);
    expect(d.ws.rulesOff ?? []).not.toContain('timer:a');
    const back = restoreRule(d.ws, d.undo!);
    expect(back.timerRules!.map((r) => r.id)).toEqual(['a', 'b']);
    expect(ruleOn(back, 'timer:a')).toBe(false);
  });

  it('Speichern und Laden: Regeln und ausgeschaltete eingebaute Regeln bleiben (auch pause, arbzg, invite)', () => {
    let ws = reducer(W.defaultWorkspace(), { type: 'timerRuleAdd', rule: { id: 'a', kind: 'streak', n: 60 } });
    for (const id of ['pause', 'arbzg', 'invite', 'timer:a']) ws = setRuleOn(ws, id, false);
    const back = parseWorkspace(JSON.parse(JSON.stringify({ ...ws, timerRules: [...ws.timerRules!, { id: 'x', kind: 'nix', n: 1 }] })))!;
    expect(back.timerRules).toEqual([{ id: 'a', kind: 'streak', n: 60 }]);
    for (const id of ['pause', 'arbzg', 'invite', 'timer:a']) expect(ruleOn(back, id)).toBe(false);
    expect(TM.cleanTimerRules([{ id: 'a', kind: 'streak', n: 3 }])).toEqual([{ id: 'a', kind: 'streak', n: 10 }]);
  });
});
