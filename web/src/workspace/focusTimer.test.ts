import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as FT from './focusTimer';
import * as Sp from './sampleProject';
import { reducer } from './useWorkspace';
import { BUILTIN_RULES, ruleList, ruleOn } from './rules';
import { parseNoteExtras } from './noteObjects';
import type { Workspace } from './types';

/** V186 (F-90/F-107, Doc „V186 – Fokus-Timer und Zeit auf Vorgängen“, Option B, T1–T10). */
const NOW = Date.parse('2026-11-29T09:00:00');
const M = FT.MIN;
const withNote = (): Workspace => No.createNote(W.defaultWorkspace(), { title: 'Karte' }, { id: 'k', now: NOW }).ws;

describe('V186: Fokus-Timer', () => {
  it('T3: 25 min Fokus, danach 5 min Pause, nach der 4. Phase 15 min', () => {
    let t = FT.startFocus(undefined, NOW);
    expect(t.length).toBe(25 * M);
    expect(FT.clock(FT.remaining(t, NOW + 60_000))).toBe('24:00');
    for (let i = 1; i <= 4; i++) {
      const s = FT.tick(t, t.start + 25 * M);
      expect(s.event).toBe('focusEnd');
      expect(s.t!.phase).toBe('pause');
      expect(s.t!.length).toBe((i === 4 ? 15 : 5) * M);
      expect(FT.isLongPause(s.t!)).toBe(i === 4);
      expect(FT.tick(s.t!, s.t!.start + s.t!.length).event).toBe('pauseEnd');
      t = FT.startFocus(s.t, s.t!.start + s.t!.length);
    }
  });
  it('Anhalten zählt nicht mit (T6)', () => {
    let t = FT.startFocus(undefined, NOW, FT.FOCUS_DEFAULT, 'k');
    t = FT.hold(t, NOW + 10 * M);
    t = FT.resume(t, NOW + 30 * M);
    expect(FT.bookable(t, NOW + 32 * M)).toBe(12);
    expect(FT.stop(t, NOW + 32 * M).book).toEqual({ note: 'k', min: 12 });
  });
  it('T6: unter 1 Minute und frei ohne Karte wird nichts gebucht', () => {
    expect(FT.stop(FT.startFocus(undefined, NOW, FT.FOCUS_DEFAULT, 'k'), NOW + 20_000).book).toBeUndefined();
    expect(FT.stop(FT.startFocus(undefined, NOW), NOW + 20 * M).book).toBeUndefined();
  });
  it('T7: Buchung legt einen Eintrag an, Ist = Summe in Stunden; Rückgängig nimmt ihn zurück', () => {
    let ws = withNote();
    ws = reducer(ws, { type: 'focusBook', id: 'k', min: 25, now: NOW });
    ws = reducer(ws, { type: 'focusBook', id: 'k', min: 20, now: NOW });
    const n = No.noteById(ws, 'k')!;
    expect(n.timeLog).toEqual([{ day: '2026-11-29', min: 25, src: 'timer' }, { day: '2026-11-29', min: 20, src: 'timer' }]);
    expect(n.effort?.actual).toBe(0.75);
    ws = reducer(ws, { type: 'focusUnbook', id: 'k', min: 20 });
    expect(No.noteById(ws, 'k')!.effort?.actual).toBe(0.42);
    ws = reducer(ws, { type: 'focusUnbook', id: 'k', min: 25 });
    expect(No.noteById(ws, 'k')!.effort).toBeUndefined();
    expect(No.noteById(ws, 'k')!.timeLog).toBeUndefined();
  });
  it('T8: alter Ist-Wert bleibt als Eintrag „von Hand“; Ist von Hand ändern legt die Differenz an', () => {
    let ws = No.updateNote(withNote(), 'k', { effort: { plan: 4, actual: 1.5 } });
    expect(No.noteById(ws, 'k')!.timeLog).toBeUndefined();
    ws = FT.book(ws, 'k', 30, NOW);
    let n = No.noteById(ws, 'k')!;
    expect(n.timeLog![0]).toEqual({ day: '', min: 90, src: 'hand' });
    expect(n.effort).toEqual({ plan: 4, actual: 2 });
    ws = No.updateNote(ws, 'k', { effort: { plan: 4, actual: 1.75 } });
    n = No.noteById(ws, 'k')!;
    expect(n.timeLog!.at(-1)).toMatchObject({ min: -15, src: 'hand' });
    expect(FT.sumHours(n.timeLog!)).toBe(1.75);
  });
  it('Projektvorgang: gebuchte Zeit zählt als Ist-Aufwand im Projekt (ICB4)', () => {
    let ws = Sp.addSampleProject(W.defaultWorkspace(), NOW, { open: true });
    const t = No.notesOf(ws).find((n) => n.project === Sp.SAMPLE_PROJECT && !n.type && n.phase && !n.milestone)!;
    const before = t.effort?.actual ?? 0;
    ws = FT.book(ws, t.id, 60, NOW);
    expect(No.noteById(ws, t.id)!.effort?.actual).toBe(Math.round((before + 1) * 100) / 100);
  });
  it('Einträge überstehen Speichern und Laden; Unsinn fällt weg', () => {
    const out = parseNoteExtras({ timeLog: [{ day: '2026-11-29', min: 25, src: 'timer' }, { day: 'x', min: 5, src: 'timer' }, { day: '', min: 0, src: 'hand' }] });
    expect((out as { timeLog?: unknown }).timeLog).toEqual([{ day: '2026-11-29', min: 25, src: 'timer' }]);
    expect(FT.cleanTimer({ phase: 'focus', start: NOW, length: 25 * M, day: '2026-11-29', note: 'k' })).toMatchObject({ phase: 'focus', note: 'k', held: 0 });
    expect(FT.cleanTimer({ phase: 'x' })).toBeUndefined();
    expect(FT.cleanCfg({ focus: 500, pause: 0 })).toEqual({ focus: 180, pause: 1, long: 15, every: 4 });
  });
  it('T9: Regel „Pause nach 90 Minuten“ – einmal je Strecke, abschaltbar', () => {
    expect(BUILTIN_RULES).toContain('pause');
    expect(BUILTIN_RULES).toContain('arbzg');
    const ws = W.defaultWorkspace();
    expect(ruleOn(ws, 'pause')).toBe(true);
    expect(ruleList(ws).find((r) => r.id === 'pause')!.text).toMatch(/90 Minuten/);
    let t = FT.startFocus(undefined, NOW, { ...FT.FOCUS_DEFAULT, focus: 60 });
    t = FT.startFocus(t, NOW + 50 * M, { ...FT.FOCUS_DEFAULT, focus: 60 }); // Pause übersprungen
    expect(t.streak).toBe(50);
    expect(FT.tick(t, NOW + 85 * M).event).toBeUndefined();
    const s = FT.tick(t, NOW + 91 * M);
    expect(s.event).toBe('break');
    expect(FT.tick(s.t!, NOW + 92 * M).event).toBeUndefined();
    expect(FT.tick(t, NOW + 91 * M, FT.FOCUS_DEFAULT, false).event).toBeUndefined();
  });
});
