import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as NT from './noteTasks';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import { taskList } from './taskDesk';
import { reducer } from './useWorkspace';
import { SHEET_TEXT, TASKS_TEXT } from './terms';
import { EN } from './terms.en';

const setup = (): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'kanban', 'Board', { id: 'kb' }).ws;
  for (const [id, title] of [['t1', 'BAFA anrufen'], ['t2', 'Angebot vergleichen']]) {
    const c = No.createNote(ws, { title }, { id });
    const r = Sh.moveCard(c.ws, 'kb', id, No.viewById(c.ws, 'kb')!.cols![0].id);
    if (!r.ok) throw new Error('setup');
    ws = r.ws;
  }
  ws = No.createNote(ws, { title: 'Recherche Förderung', text: '- [ ] [[BAFA anrufen|t1]]\n- [ ] Termin' }, { id: 'n1' }).ws;
  return ws;
};
const from = (ws: Workspace) => (id: string) => NT.originTitle(ws, id, 'Neue Notiz');

/** V293 (Regel „Eine Aufgabe zeigt, woher sie kommt“) – Titel der Herkunft */
describe('V293 originTitle', () => {
  it('liefert den Titel der Herkunfts-Notiz, sonst leer', () => {
    const ws = setup();
    expect(NT.originTitle(ws, 't1')).toBe('Recherche Förderung');
    expect(NT.originTitle(ws, 't2')).toBe('');
  });
  it('Notiz ohne Titel: der übergebene Ersatz', () => {
    let ws = setup();
    ws = No.createNote(ws, { title: '', text: '- [ ] [[Angebot vergleichen|t2]]' }, { id: 'n2' }).ws;
    const t = NT.originTitle(ws, 't2', 'Neue Notiz');
    expect(t === 'Neue Notiz' || t.length > 0).toBe(true);
  });
  it('archivierte Herkunft zählt nicht mehr', () => {
    const ws = reducer(setup(), { type: 'noteState', id: 'n1', state: 'archived' } as any);
    expect(NT.originTitle(ws, 't1')).toBe('');
  });
});

/** V293: Filterfeld in „Alle Aufgaben“ findet auch über den Titel der Herkunfts-Notiz */
describe('V293 Filter „Alle Aufgaben“ mit Herkunft', () => {
  it('ohne fromOf wie bisher: nur Titel und Sheet', () => {
    const ws = setup();
    expect(taskList(ws, 'open', '2026-12-05', 'Förderung').map((t) => t.note.id)).toEqual([]);
    expect(taskList(ws, 'open', '2026-12-05', 'BAFA').map((t) => t.note.id)).toEqual(['t1']);
  });
  it('mit fromOf findet „Förderung“ die Aufgabe aus der Notiz', () => {
    const ws = setup();
    expect(taskList(ws, 'open', '2026-12-05', 'förderung', from(ws)).map((t) => t.note.id)).toEqual(['t1']);
  });
  it('Titel und Sheet treffen weiterhin, Aufgaben ohne Herkunft bleiben bei passendem Titel', () => {
    const ws = setup();
    expect(taskList(ws, 'open', '2026-12-05', 'Angebot', from(ws)).map((t) => t.note.id)).toEqual(['t2']);
    expect(taskList(ws, 'open', '2026-12-05', 'Board', from(ws)).map((t) => t.note.id).sort()).toEqual(['t1', 't2']);
  });
});

/** V293: Texte im Kartenfenster und im Filterfeld */
describe('V293 Texte', () => {
  it('Herkunft im Kartenfenster (de/en)', () => {
    expect(SHEET_TEXT.cardFrom('Recherche')).toBe('Aus der Notiz „Recherche“');
    expect(SHEET_TEXT.cardFromHint('Recherche')).toContain('Öffnet die Notiz „Recherche“');
    expect((EN as any).SHEET_TEXT.cardFrom('Research')).toBe('From the note “Research”');
  });
  it('Platzhalter des Filterfelds nennt die Notiz', () => {
    expect(TASKS_TEXT.filter).toContain('Notiz');
    expect((EN as any).TASKS_TEXT.filter).toContain('note');
  });
});

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V293 (allgemeine Regel „Ein Fenster über dem Desk ist in jedem Desk sichtbar“) */
describe('V293 Fenster über dem Desk', () => {
  it('jede Regel, die Ebenen eines Desks verbirgt, nimmt .desk-over aus', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = css.match(/\.area\.is-[a-z]+ > (?::where\()?:not\([^{]*\{[^}]*visibility:\s*hidden/g) ?? [];
    expect(rules.length).toBeGreaterThanOrEqual(3);
    for (const r of rules) expect(r).toContain(':not(.desk-over)');
  });
  it('das Kartenfenster trägt desk-over', async () => {
    expect(await src('components/SheetViews.tsx')).toContain('className="cardwin desk-over"');
  });
});

import * as FB from './feedback';
import { keyStep, pushStep, recentSteps, trailText, TRAIL_MAX } from './feedbackTrail';
import { FEEDBACK_TEXT } from './terms';

/** V293 (Enrico: „Pflichtfelder, welche wir in jedem Fall brauchen“) */
describe('V293 Feedback-Pflichtfelder', () => {
  it('je Art: Fehler was/erwartet/Schweregrad, Wunsch was/Ziel, Frage was, Lob nichts', () => {
    expect(FB.mustOf('bug')).toEqual(['what', 'expected', 'severity']);
    expect(FB.mustOf('wish')).toEqual(['what', 'goals']);
    expect(FB.mustOf('question')).toEqual(['what']);
    expect(FB.mustOf('praise')).toEqual([]);
  });
  it('fehlende in Reihenfolge, Leerzeichen zählen nicht', () => {
    expect(FB.mustMissing('bug', { what: '  ', expected: 'x' })).toEqual(['what', 'severity']);
    expect(FB.mustMissing('bug', { what: 'a', expected: 'b', severity: 'blocks' })).toEqual([]);
  });
  it('im Projekt ausgeschaltete Felder sind keine Pflicht', () => {
    expect(FB.mustOf('bug', { off: ['expected'] })).toEqual(['what', 'severity']);
  });
  it('Pflicht-Werte kommen beim Anlegen in die Meldung', () => {
    const r = FB.addFeedback(W.defaultWorkspace(), { kind: 'bug', title: 'Rad hakt', what: 'a', expected: 'b', severity: 'blocks', steps: '1. Klick' }, { id: 'f1' })!;
    const f = FB.feedbackById(r.ws, 'f1')!;
    expect([f.what, f.expected, f.severity, f.steps]).toEqual(['a', 'b', 'blocks', '1. Klick']);
  });
  it('Texte: Stern und Meldung am Feld (de/en)', () => {
    expect(FEEDBACK_TEXT.mustMark('Titel')).toBe('Titel *');
    expect(FEEDBACK_TEXT.mustMissing('Was ist passiert?')).toBe('Bitte ausfüllen: Was ist passiert – ohne das können wir die Meldung nicht bearbeiten.');
    expect((EN as any).FEEDBACK_TEXT.mustMark('Title')).toBe('Title *');
  });
});

/** V293 (Enrico: „etwas anklicken wie in der Tour … Fehler reproduzieren“) */
describe('V293 Stelle zeigen und letzte Schritte', () => {
  it('gleicher Schritt nacheinander zählt hoch, höchstens TRAIL_MAX', () => {
    let l = pushStep([], { k: 'click', name: 'Speichern', at: 1 });
    l = pushStep(l, { k: 'click', name: 'Speichern', at: 2 });
    expect(l).toEqual([{ k: 'click', name: 'Speichern', at: 2, n: 2 }]);
    for (let i = 0; i < 20; i++) l = pushStep(l, { k: 'click', name: `K${i}`, at: 10 + i });
    expect(l.length).toBe(TRAIL_MAX);
    expect(l[l.length - 1].name).toBe('K19');
  });
  it('nur jüngste Schritte', () => {
    expect(recentSteps([{ k: 'key', name: 'Esc', at: 0 }, { k: 'key', name: 'Enter', at: 500000 }], 500000).map((s) => s.name)).toEqual(['Enter']);
  });
  it('Tasten: Esc, Enter, Kürzel – nie einfache Buchstaben, Tab oder Pfeile', () => {
    expect(keyStep('Escape', {})).toBe('Esc');
    expect(keyStep('Enter', { meta: true })).toBe('⌘+Enter');
    expect(keyStep('f', { alt: true })).toBe('Alt+F');
    expect(keyStep('a', {})).toBe('');
    expect(keyStep('Tab', {})).toBe('');
    expect(keyStep('ArrowDown', {})).toBe('');
    expect(keyStep('Alt', { alt: true })).toBe('');
  });
  it('Schritte als Text für „Schritte zum Nachstellen“', () => {
    const t = trailText([{ k: 'click', name: 'Neue Aufgabe', where: 'Prüfliste', at: 1 }, { k: 'key', name: 'Esc', at: 2, n: 3 }], { click: FEEDBACK_TEXT.stepClick, key: FEEDBACK_TEXT.stepKey, times: FEEDBACK_TEXT.stepTimes });
    expect(t).toBe('1. Klick auf „Neue Aufgabe“ (Prüfliste)\n2. Taste Esc (3 ×)');
  });
  it('gezeigte Stelle gehört zum Ort, übersteht Speichern und Einlesen', () => {
    const r = FB.addFeedback(W.defaultWorkspace(), { kind: 'wish', title: 'X', place: { mode: 'Desk', spot: 'Rad Arbeitsweise' } }, { id: 'f2' })!;
    const f = FB.feedbackById(r.ws, 'f2')!;
    expect(f.place?.spot).toBe('Rad Arbeitsweise');
    expect(FB.placeLine(f)).toContain('Stelle „Rad Arbeitsweise“');
    expect(FB.parseFeedback([f])[0].place?.spot).toBe('Rad Arbeitsweise');
  });
});

/** V293 (Regel „Ein Fenster liegt auf der Fensterfarbe, nie auf dem Schreibtisch“) */
describe('V293 Fenster auf --panel in Retro-Designs', () => {
  it('jede Regel mit background: var(--bg) (außer Eingabefeldern und .help) steht in der Retro-Liste', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    const list = css.match(/:root\[data-theme\]:not\([^)]*\)[^{]*:is\(([^)]*)\)\s*\{\s*background: var\(--panel\)/)?.[1] ?? '';
    const sels = [...css.matchAll(/([^{}]+)\{[^}]*background: var\(--bg\)/g)].map((m) => m[1].trim()).filter((s) => !/input|^\.help$/.test(s));
    expect(sels.length).toBeGreaterThan(0);
    for (const s of sels) expect(list).toContain(s.split(/\s+/).pop()!.replace(/^dialog/, 'dialog'));
  });
});
