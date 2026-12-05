import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import { PERSON_TEXT, TASKS_TEXT } from './terms';
import { baseFrom, freeName } from './blankDoc';
import type { Workspace } from './types';

/** V282 (F-267, allgemeine Regel „Der Name hält, was er verspricht“): „Alle Aufgaben“ mit Rad Fällig · Demnächst · Alle offen. */
const TODAY = '2026-12-05';

function sample(): Workspace {
  let ws = W.defaultWorkspace();
  const mk = (title: string, due?: string, extra: Record<string, unknown> = {}) => {
    const r = No.createNote(ws, { title }, { id: title, now: 1 });
    ws = { ...r.ws, notes: (r.ws.notes ?? []).map((n) => (n.id === title ? { ...n, ...(due ? { due } : {}), ...extra } : n)) };
  };
  mk('alt', '2026-12-01');
  mk('heute', TODAY);
  mk('morgen', '2026-12-06', { important: true });
  mk('woche', '2026-12-12');
  mk('spaeter', '2026-12-20');
  mk('ohne');
  mk('fertig', undefined, { state: 'done' });
  mk('idee'); // nur im Notizblock, ohne Termin – keine Aufgabe
  mk('blockfaellig', '2026-12-08'); // im Notizblock, mit Termin – eine Aufgabe
  ws = No.createView(ws, 'todo', 'Einkauf', { id: 'td' }).ws;
  ws = No.createView(ws, 'kanban', 'Vertrieb', { id: 'kb' }).ws;
  ws = No.createView(ws, 'block', 'Ideen', { id: 'bl' }).ws;
  ws = {
    ...ws,
    noteViews: (ws.noteViews ?? []).map((v) =>
      v.id === 'td'
        ? { ...v, ids: ['alt', 'ohne', 'fertig', 'woche'] }
        : v.id === 'kb'
          ? { ...v, cols: (v.cols ?? []).map((c, i) => (i === 0 ? { ...c, ids: ['heute', 'morgen', 'spaeter', 'alt'] } : c)) }
          : { ...v, ids: ['idee', 'blockfaellig'] },
    ),
  };
  return ws;
}

const ids = (l: TD.DueTask[]) => l.map((t) => t.note.id);

describe('V282: „Alle Aufgaben“ – Fällig · Demnächst · Alle offen', () => {
  it('Fällig = überfällig und heute (wie bisher dueTasks)', () => {
    const ws = sample();
    expect(ids(TD.taskList(ws, 'due', TODAY))).toEqual(['alt', 'heute']);
    const d = TD.dueTasks(ws, TODAY);
    expect(ids([...d.overdue, ...d.today])).toEqual(['alt', 'heute']);
  });
  it('Demnächst = dazu die nächsten 7 Tage, nach Termin; Notizblock mit Termin zählt', () => {
    expect(ids(TD.taskList(sample(), 'soon', TODAY))).toEqual(['alt', 'heute', 'morgen', 'blockfaellig', 'woche']);
  });
  it('Alle offen = jede offene Karte der Aufgaben-Sheets, ohne Termin zuletzt; Erledigtes und Notizblock ohne Termin nicht', () => {
    const l = TD.taskList(sample(), 'open', TODAY);
    expect(ids(l)).toEqual(['alt', 'heute', 'morgen', 'blockfaellig', 'woche', 'spaeter', 'ohne']);
    expect(l.find((t) => t.note.id === 'alt')!.sheet.id).toBe('td'); // jede Aufgabe einmal, Heimat = erstes Aufgaben-Sheet
    expect(l[l.length - 1].due).toBe('');
  });
  it('Filter wirkt auf Titel und Sheet', () => {
    const ws = sample();
    expect(ids(TD.taskList(ws, 'open', TODAY, 'MORG'))).toEqual(['morgen']);
    expect(ids(TD.taskList(ws, 'open', TODAY, 'einkauf'))).toEqual(['alt', 'woche', 'ohne']);
  });
  it('Wann: überfällig, heute, morgen, Tag, ohne Termin – Texte lesbar', () => {
    expect(TD.dueWhen('', TODAY)).toEqual({ k: 'none' });
    expect(TD.dueWhen('2026-12-01', TODAY).k).toBe('late');
    expect(TD.dueWhen(TODAY, TODAY).k).toBe('today');
    expect(TD.dueWhen('2026-12-06', TODAY).k).toBe('tomorrow');
    expect(TD.dueWhen('2026-12-09', TODAY).k).toBe('day');
    expect(TASKS_TEXT.dayShort('2026-12-09')).toBe('Mi 09.12.');
    expect(TASKS_TEXT.when('late', TASKS_TEXT.dayShort('2026-12-01'))).toBe('überfällig seit Di 01.12.');
    expect(TASKS_TEXT.taskLine('A', 'B', 'morgen fällig', 'wichtig')).toBe('A (wichtig) – morgen fällig – in „B“');
    expect(TD.TASK_SHOW.map((k) => TASKS_TEXT.shows[k])).toEqual(['Fällig', 'Demnächst', 'Alle offen']);
  });
});

describe('V282: Nichts doppelt sagen – „Ich (ich)“', () => {
  it('Profil ohne Namen heißt „Ich“ – ohne Zusatz; mit Namen mit Zusatz', () => {
    expect(PERSON_TEXT.me('Ich')).toBe('Ich');
    expect(PERSON_TEXT.me('Enrico')).toBe('Enrico (ich)');
  });
});

describe('V282: Was aus einer Sache entsteht, trägt ihren Namen', () => {
  it('Dokument an einer Notiz heißt wie die Notiz – ohne verbotene Zeichen, frei', () => {
    expect(baseFrom('Recherche Wärmepumpen', 'Neues Dokument')).toBe('Recherche Wärmepumpen');
    expect(baseFrom('Plan: A/B?  „gut“', 'Neues Dokument')).toBe('Plan A B „gut“');
    expect(baseFrom('   ', 'Neues Dokument')).toBe('Neues Dokument');
    expect(baseFrom(undefined, 'Neue Tabelle')).toBe('Neue Tabelle');
    expect(baseFrom('x'.repeat(80), 'N').length).toBe(60);
    expect(freeName(baseFrom('Recherche', 'N'), 'docx', ['Recherche.docx'])).toBe('Recherche 2.docx');
  });
});

describe('V282: Fokus-Ersatz nur, wenn das Ziel fehlt', () => {
  it('kein `a?.focus() ?? b?.focus()` (focus() gibt nichts zurück – b liefe immer)', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const src = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
    const files = [
      'App.tsx',
      ...fs.readdirSync(`${src}/components`).filter((f: string) => /\.tsx?$/.test(f)).map((f: string) => `components/${f}`),
      ...fs.readdirSync(`${src}/workspace`).filter((f: string) => f.endsWith('.ts') && !f.includes('.test.')).map((f: string) => `workspace/${f}`),
    ];
    const bad: string[] = [];
    for (const f of files) {
      String(fs.readFileSync(`${src}/${f}`, 'utf8'))
        .split('\n')
        .forEach((l, i) => {
          if (/\.focus\([^)]*\)\s*(\?\?|\|\|)/.test(l)) bad.push(`${f}:${i + 1}`);
        });
    }
    expect(bad).toEqual([]);
  });
});

describe('V282: Was man gerade ansieht, steht oben; eine Auswahl passt in ihren Behälter', () => {
  it('aktive Seite zuerst, sonst Reihenfolge unverändert', async () => {
    const NS = await import('./noteSources');
    const l = [{ url: 'https://a.de/x' }, { url: 'https://b.de/y#t=3' }, { url: 'https://c.de' }];
    expect(NS.activeFirst(l, 'https://b.de/y').map((x) => x.url)).toEqual(['https://b.de/y#t=3', 'https://a.de/x', 'https://c.de']);
    expect(NS.activeFirst(l, null)).toEqual(l);
    expect(NS.activeFirst(l, 'https://z.de')).toEqual(l);
  });
  it('popPlan: passt → nichts; schmaler → Breite; zu wenig Platz rechts → nach links rücken', async () => {
    const { popPlan } = await import('./popPlan');
    expect(popPlan({ left: 0, right: 800 }, { left: 100, width: 420 })).toBeNull();
    expect(popPlan({ left: 206, right: 570 }, { left: 210, width: 420 })).toEqual({ shift: 0, max: 354 });
    expect(popPlan({ left: 0, right: 400 }, { left: 300, width: 420 }, 240)).toEqual({ shift: 146, max: 240 });
  });
});
