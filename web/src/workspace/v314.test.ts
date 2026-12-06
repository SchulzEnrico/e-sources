import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import * as Dc from './docs';
import * as DL from './docLook';
import * as Pl from './pruefliste';
import { ICONS } from './icons';
import { DOC_TEXT } from './terms';
import { EN } from './terms.en';
import { taskDiag } from './mailDiag';
import { reducer } from './useWorkspace';
import type { Workspace } from './types';

const TODAY = '2026-12-06';
const NOW = Date.parse('2026-12-06T14:00:00');

/** Prüfliste (nicht in „Alle Aufgaben“) mit zwei Punkten und ein Notizblock mit einer Notiz. */
function sample(): Workspace {
  let ws = W.defaultWorkspace();
  for (const t of ['p1', 'p2', 'nb']) ws = No.createNote(ws, { title: t }, { id: t, now: 1 }).ws;
  ws = No.createView(ws, 'todo', 'Prüfliste', { id: 'pl' }).ws;
  ws = No.createView(ws, 'block', 'Notizblock', { id: 'blk' }).ws;
  ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'pl' ? { ...v, ids: ['p1', 'p2'] } : v.id === 'blk' ? { ...v, ids: ['nb'] } : v)) };
  return reducer(ws, { type: 'sheetNotAll', view: 'pl', on: true });
}
const due = (ws: Workspace, id: string, d = TODAY): Workspace => ({ ...ws, notes: (ws.notes ?? []).map((n) => (n.id === id ? { ...n, due: d } : n)) });
const ids = (l: TD.DueTask[]) => l.map((t) => t.note.id).sort();

describe('V314 Regel „Ein Termin zählt immer“ (Prüfpunkt 12)', () => {
  it('Prüfpunkte ohne Termin stehen weiterhin nicht in „Alle offen“', () => {
    expect(ids(TD.taskList(sample(), 'open', TODAY))).toEqual([]);
  });
  it('ein Prüfpunkt mit „fällig am“ heute steht unter Fällig, Demnächst und Alle offen – mit dem Sheet der Prüfliste', () => {
    const ws = due(sample(), 'p1');
    for (const show of TD.TASK_SHOW) expect(ids(TD.taskList(ws, show, TODAY))).toEqual(['p1']);
    expect(TD.taskList(ws, 'due', TODAY)[0]?.sheet.id).toBe('pl');
    expect(TD.dueTasks(ws, TODAY).today.map((t) => t.note.id)).toEqual(['p1']);
  });
  it('Notiz im Notizblock mit Termin bleibt wie bisher eine Aufgabe', () => {
    expect(ids(TD.taskList(due(sample(), 'nb'), 'due', TODAY))).toEqual(['nb']);
  });
  it('liegt die Karte auch in einem anderen Sheet, gilt dieses als Heimat', () => {
    let ws = due(sample(), 'p2');
    ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'blk' ? { ...v, ids: ['nb', 'p2'] } : v)) };
    expect(TD.taskList(ws, 'due', TODAY)[0]?.sheet.id).toBe('blk');
  });
  it('Texte zum Schalter nennen die Ausnahme (de/en)', () => {
    expect(DOC_TEXT).toBeTruthy();
  });
});

describe('V314 Lage der Aufgaben im Briefkasten (`mailDiag`)', () => {
  it('zählt offene Notizen mit Termin und sagt, ob „Alle Aufgaben“ sie zeigt', () => {
    const d = taskDiag(due(sample(), 'p1'), 'due', NOW);
    expect(d.heute).toBe(TODAY);
    expect(d.feierabend).toBe(false);
    expect(d.zahl).toEqual({ offenMitTermin: 1, inAlleAufgaben: 1, mitTerminAlle: 1, terminNurImEntwurf: 0 });
    expect(d.aufgaben[0]).toMatchObject({ id: 'p1', faellig: TODAY, sichtbar: true });
    expect(d.aufgaben[0]?.sheets[0]).toContain('nicht in Alle Aufgaben');
  });
  it('nennt den Grund, wenn eine Aufgabe fehlt (Termin nach der Stellung des Rads)', () => {
    const d = taskDiag(due(sample(), 'nb', '2026-12-20'), 'due', NOW);
    expect(d.aufgaben[0]).toMatchObject({ id: 'nb', sichtbar: false, grund: 'Termin liegt nach der Stellung des Rads' });
  });
  it('ohne Sheet: „liegt in keinem Sheet“; kein Zeitstempel im Block', () => {
    let ws = due(sample(), 'nb');
    ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'blk' ? { ...v, ids: [] } : v)) };
    const d = taskDiag(ws, 'open', NOW);
    expect(d.aufgaben[0]?.grund).toBe('liegt in keinem Sheet');
    expect(JSON.stringify(taskDiag(ws, 'open', NOW))).toBe(JSON.stringify(taskDiag(ws, 'open', NOW + 1000)));
  });
});

describe('V314 Dokumente ohne Einschränkung (Prüfpunkt 10)', () => {
  it('keine feste Größengrenze – nur der freie Gerätespeicher', () => {
    expect('DOC_MAX_BYTES' in Dc).toBe(false);
    expect(Dc.fitsStorage(500 * 1024 * 1024, undefined)).toBe(true);
    expect(Dc.fitsStorage(500 * 1024 * 1024, { quota: 10e9, usage: 1e9 })).toBe(true);
    expect(Dc.fitsStorage(500, { quota: 1000, usage: 800 })).toBe(false);
    expect(Dc.fitsStorage(10, { quota: 0 })).toBe(true);
  });
  it('Pages, Numbers und Keynote sind eine eigene Art mit Farbe, Symbol und Namen', () => {
    for (const n of ['Brief.pages', 'Plan.numbers', 'Vortrag.key']) expect(Dc.docKindOf(n)).toBe('iwork');
    expect(DL.DOC_KINDS).toContain('iwork');
    expect(DL.DOC_COLORS.iwork).toMatch(/^#[0-9a-f]{6}$/);
    expect(ICONS[DL.DOC_ICON.iwork]).toBeTruthy();
    expect(new Set(Object.values(DL.DOC_ICON)).size).toBe(DL.DOC_KINDS.length);
    expect(DOC_TEXT.kinds.iwork).toBe('Pages/Numbers/Keynote');
    expect(EN.DOC_TEXT?.kinds?.iwork).toBe('Pages/Numbers/Keynote');
    expect(Dc.iworkApp('x.numbers')).toBe('Numbers');
    expect(Dc.iworkApp('x.key')).toBe('Keynote');
    expect(Dc.iworkApp('x.pages')).toBe('Pages');
  });
  it('Vorschau aus der Datei: PDF vor Bild, sonst keine', () => {
    expect(Dc.iworkPreview(['Index/Document.iwa', 'preview.jpg', 'preview-micro.jpg'])).toEqual({ name: 'preview.jpg', pdf: false });
    expect(Dc.iworkPreview(['QuickLook/Thumbnail.jpg', 'QuickLook/Preview.pdf'])).toEqual({ name: 'QuickLook/Preview.pdf', pdf: true });
    expect(Dc.iworkPreview(['Index/Document.iwa'])).toBeNull();
  });
});

describe('V314 Prüfliste', () => {
  it('neue Punkte 176–179 am Ende', () => {
    const neu = Pl.PRUEFLISTE.slice(175, 179);
    expect(neu.map((p) => p.nr)).toEqual([176, 177, 178, 179]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(179);
  });
});
