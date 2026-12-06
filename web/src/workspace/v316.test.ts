import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import { taskDiag } from './mailDiag';
import type { Project, Workspace } from './types';
import * as DB from './docBulk';
import * as Dc from './docs';
import { reducer } from './useWorkspace';
import { NOTE_DOCS_TEXT } from './terms';
import { EN } from './terms.en';

const NOW = Date.parse('2026-12-06T14:00:00');

/** Projekt „E-Sources“ mit einem Meilenstein für morgen – in keinem Sheet. */
function sample(state?: Project['state']): Workspace {
  let ws = W.defaultWorkspace();
  ws = No.createNote(ws, { title: 'Testphase beginnt', project: 'pj', milestone: true, due: '2026-12-07' }, { id: 'ms2', now: 1 }).ws;
  const p: Project = { id: 'pj', name: 'E-Sources', ...(state ? { state } : {}) } as Project;
  return { ...ws, projects: [p] };
}

// ---------------------------------------------------------------- V316: Grund in der Briefkasten-Lage stimmt

describe('V316 Briefkasten-Lage: Vorgänge eines laufenden Projekts nennen den wahren Grund', () => {
  it('Meilenstein für morgen in laufendem Projekt: „Termin liegt nach der Stellung des Rads“, nicht „Projekt ruht“', () => {
    const t = taskDiag(sample('running'), 'due', NOW).aufgaben[0]!;
    expect(t).toMatchObject({ id: 'ms2', sichtbar: false });
    expect(t.grund).toContain('Stellung des Rads');
    expect(t.grund).not.toContain('Projekt ruht');
  });
  it('ohne Zustand gilt das Projekt als laufend', () => {
    expect(taskDiag(sample(), 'due', NOW).aufgaben[0]?.grund).toContain('Stellung des Rads');
  });
  it('in „Demnächst“ ist er sichtbar', () => {
    expect(taskDiag(sample(), 'soon', NOW).aufgaben[0]).toMatchObject({ id: 'ms2', sichtbar: true });
  });
  it('ruht das Projekt, bleibt der Grund „Projekt ruht“', () => {
    for (const s of ['done', 'stopped', 'paused', 'idea'] as const) expect(taskDiag(sample(s), 'open', NOW).aufgaben[0]?.grund).toContain('Projekt ruht');
  });
  it('projectLive: geplant und laufend zählen, fehlendes Projekt nicht', () => {
    expect(TD.projectLive(sample('planned'), 'pj')).toBe(true);
    expect(TD.projectLive(sample('paused'), 'pj')).toBe(false);
    expect(TD.projectLive(sample(), 'fehlt')).toBe(false);
  });
});

// ---------------------------------------------------------------- V316: Kontrast-Messung und große Excel-Tabellen

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

describe('V316 Kontrast hell und dunkel (Messskript docs/uebergaben/kontrast.js)', () => {
  it('Platzhalter: dunkel mit eigener Regel, hell dunkler als vorher', async () => {
    const css = await src('App.css');
    expect(css).toMatch(/:root\[data-theme='dark'\] :is\(input, textarea\)::placeholder \{\s*color: var\(--muted\);/);
    expect(css).toMatch(/:root\[data-theme='light'\] :is\(input, textarea\)::placeholder \{[^}]*color: #585864;/);
    expect(css).not.toContain('color: #6a6a76;');
  });
  it('Zahl am Überlauf-Knopf nie unter 12 px und in der Schrift des Knopfs', async () => {
    expect(await src('App.css')).toContain('.ovf__n { font-size: 12px; font-weight: 600; color: inherit; }');
  });
  it('Kennfarben-Schrift auf hellen Flächen mit 40 % (weiß ergibt ≥ 4,5 : 1)', async () => {
    const css = await src('App.css');
    expect(css).toContain('.has-fx { color: color-mix(in srgb, var(--fx) 40%, #000); }');
    expect(css).not.toContain('var(--fx) 45%');
  });
  it('inaktive Pad-Reiter dunkel heller, Suchfeld und Logo-Werkzeug nie unter 12 px', async () => {
    const css = await src('App.css');
    expect(css).toContain(":root[data-theme='dark'] .pad__head .pad__tab:not(.is-on) { color: color-mix(in srgb, var(--text) 60%, var(--muted)); }");
    expect(css).toContain('font-size: max(12px, 0.92em);');
    expect(css).toContain('font-size: max(12px, 0.6em);');
    expect(css).toContain('.paper__logo:not(.has-logo) .paper__logoTools { opacity: 0.85; }');
  });
});

describe('V316 große Excel-Tabellen (Prüfpunkt 182 im Browser mit 2000 Zeilen)', () => {
  it('Zellen brechen nicht um (gleiche Zeilenhöhe in jedem Fenster), Zeilennummer nach Ziffern breit', async () => {
    const css = await src('App.css');
    expect(css).toMatch(/\.docx__grid th, \.docx__grid td \{[^}]*white-space: pre;[^}]*text-overflow: ellipsis;/);
    expect(css).toMatch(/\.docx__rowhead \{[^}]*calc\(var\(--rn, 3\) \* 1ch \+ 14px\)[^}]*white-space: nowrap;/);
    expect(await src('components/DocView.tsx')).toContain("style={{ '--rn': String(rows).length } as CSSProperties}");
  });
  it('Tab-Halt auch, wenn die gewählte Zelle aus dem Fenster gerollt ist; Fokus folgt nach dem Zeichnen', async () => {
    const dv = await src('components/DocView.tsx');
    expect(dv).toContain('tabIndex={on || (!selShown && r === win.r0 && c === win.c0) ? 0 : -1}');
    expect(dv).toContain('focusWant.current = addr(next.r, next.c);');
    expect(dv).not.toMatch(/requestAnimationFrame\(\(\) => grid\.current/);
  });
});

// ---------------------------------------------------------------- V316: „Mehrere …“ › „Von Notizen lösen“

describe('V316 Dokumente-Liste: „Von Notizen lösen“ (Vorschlag aus V302)', () => {
  const doc = (id: string): Dc.DocFile => ({ id, name: `${id}.docx`, kind: 'word', at: '2026-12-06T08:00:00.000Z' });
  const ws0 = () => {
    let ws = W.defaultWorkspace();
    for (const id of ['n1', 'n2', 'n3']) ws = No.createNote(ws, { title: id }, { id }).ws;
    for (const d of [doc('d1'), doc('d2'), doc('d3')]) ws = Dc.addDoc(ws, d);
    ws = DB.attachDocs(ws, ['d1', 'd2'], 'n1').ws;
    ws = DB.attachDocs(ws, ['d1'], 'n2').ws;
    return ws;
  };
  it('löst die Verweise aus allen Notizen, Dokumente bleiben', () => {
    const ws = ws0();
    expect(DB.docsOnNotes(ws, ['d1', 'd2', 'd3'])).toBe(2);
    const r = DB.detachDocs(ws, ['d1', 'd3']);
    expect(r.links).toBe(2);
    expect(r.before.map((n) => n.id).sort()).toEqual(['n1', 'n2']);
    expect(r.rest).toBe(1);
    expect(Dc.docsOfNote(r.ws, No.noteById(r.ws, 'n1')!).map((d) => d.id)).toEqual(['d2']);
    expect(Dc.docsOfNote(r.ws, No.noteById(r.ws, 'n2')!)).toEqual([]);
    expect(Dc.docsOf(r.ws).length).toBe(3);
  });
  it('nichts angehängt → keine Änderung', () => {
    const ws = ws0();
    const r = DB.detachDocs(ws, ['d3']);
    expect(r.ws).toBe(ws);
    expect(r.before).toEqual([]);
  });
  it('Reducer docDetachMany und Rückgängig über notesBack', () => {
    const ws = ws0();
    const r = DB.detachDocs(ws, ['d1']);
    const a = reducer(ws, { type: 'docDetachMany', ids: ['d1'] });
    expect(DB.docsOnNotes(a, ['d1'])).toBe(0);
    const b = reducer(a, { type: 'notesBack', before: r.before });
    expect(No.noteById(b, 'n1')?.attach).toEqual(No.noteById(ws, 'n1')?.attach);
    expect(No.noteById(b, 'n2')?.attach).toEqual(No.noteById(ws, 'n2')?.attach);
  });
  it('Texte de/en', () => {
    expect(NOTE_DOCS_TEXT.detachMany).toBe('Von Notizen lösen');
    expect(NOTE_DOCS_TEXT.detachedMany(2, 2, 1)).toBe('2 Verweise gelöst (2 Notizen) – die Dokumente bleiben erhalten · 1 hing an keiner Notiz.');
    expect((EN as any).NOTE_DOCS_TEXT.detachMany).toBe('Detach from notes');
  });
});

// ---------------------------------------------------------------- V316: Prüfliste und Version

import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

describe('V316 Prüfliste und Version', () => {
  it('neue Punkte 183–185 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(182, 185).map((p) => p.nr)).toEqual([183, 184, 185]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(185);
  });
  it('APP_VERSION ab V316', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(316));
});
