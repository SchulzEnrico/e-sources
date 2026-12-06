import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as TD from './taskDesk';
import { taskDiag } from './mailDiag';
import type { Project, Workspace } from './types';

const TODAY = '2026-12-06';
const NOW = Date.parse('2026-12-06T14:00:00');

/** Projekt „E-Sources“ mit einem überfälligen Meilenstein und einem Vorgang ohne Termin – beide in keinem Sheet. */
function sample(state?: Project['state']): Workspace {
  let ws = W.defaultWorkspace();
  ws = No.createNote(ws, { title: 'Termin: Stand vorgestellt', project: 'pj', milestone: true, due: '2026-12-04' }, { id: 'ms1', now: 1 }).ws;
  ws = No.createNote(ws, { title: 'Vorgang ohne Termin', project: 'pj' }, { id: 'v1', now: 1 }).ws;
  const p: Project = { id: 'pj', name: 'E-Sources', ...(state ? { state } : {}) } as Project;
  return { ...ws, projects: [p] };
}
const ids = (l: TD.DueTask[]) => l.map((t) => t.note.id).sort();

describe('V315 Regel „Ein Termin zählt immer“ – auch für Projekt-Vorgänge ohne Sheet (Übergabe V314 f)', () => {
  it('überfälliger Meilenstein ohne Sheet steht unter Fällig, Demnächst und Alle offen', () => {
    for (const show of TD.TASK_SHOW) expect(ids(TD.taskList(sample('running'), show, TODAY))).toEqual(['ms1']);
    expect(TD.dueTasks(sample(), TODAY).overdue.map((t) => t.note.id)).toEqual(['ms1']);
  });
  it('Heimat ist das Projekt: Zeile zeigt „Projekt: Name“, Kennung als Schein-Sheet', () => {
    const t = TD.taskList(sample(), 'due', TODAY)[0]!;
    expect(t.sheet.name).toBe('Projekt: E-Sources');
    expect(TD.isProjectHome(t.sheet)).toBe(true);
    expect(TD.isTaskSheet(t.sheet)).toBe(false);
  });
  it('Vorgänge ohne Termin bleiben draußen (sie sind keine Karte eines Aufgaben-Sheets)', () => {
    expect(ids(TD.taskList(sample(), 'open', TODAY))).not.toContain('v1');
  });
  it('ruhende Projekte (fertig, abgebrochen, pausiert, Idee) zählen nicht', () => {
    for (const s of ['done', 'stopped', 'paused', 'idea'] as const) expect(ids(TD.taskList(sample(s), 'open', TODAY))).toEqual([]);
  });
  it('liegt der Vorgang in einem Sheet, bleibt das Sheet die Heimat', () => {
    let ws = No.createView(sample(), 'todo', 'Liste', { id: 'l' }).ws;
    ws = { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id === 'l' ? { ...v, ids: ['ms1'] } : v)) };
    expect(TD.taskList(ws, 'due', TODAY)[0]?.sheet.id).toBe('l');
  });
  it('abhaken aus „Alle Aufgaben“ geht auch ohne Sheet', () => {
    const ws = sample();
    const t = TD.taskList(ws, 'due', TODAY)[0]!;
    const r = TD.checkTask(ws, t.note.id, t.sheet.id);
    expect(r).not.toBeNull();
    expect(TD.taskList(r!.ws, 'due', TODAY)).toEqual([]);
  });
  it('Briefkasten-Lage: sichtbar; ruht das Projekt, nennt sie den Grund', () => {
    expect(taskDiag(sample(), 'due', NOW).aufgaben[0]).toMatchObject({ id: 'ms1', sichtbar: true });
    expect(taskDiag(sample('done'), 'due', NOW).aufgaben[0]?.grund).toContain('Projekt ruht');
  });
});

// ---------------------------------------------------------------- V315: Volltext aus Pages, Numbers, Keynote

import * as IW from './iwaRead';
import { textFrom } from './docText';
import { writeZip, zipEntryOf } from './zipRead';

const enc = new TextEncoder();
const vint = (n: number): number[] => {
  const o: number[] = [];
  while (n >= 0x80) (o.push((n & 0x7f) | 0x80), (n = Math.floor(n / 128)));
  o.push(n);
  return o;
};
const cat = (...xs: (number[] | Uint8Array)[]) => Uint8Array.from(xs.flatMap((x) => [...x]));
const fv = (f: number, v: number) => cat(vint(f * 8), vint(v));
const fb = (f: number, b: Uint8Array | string) => {
  const u = typeof b === 'string' ? enc.encode(b) : b;
  return cat(vint(f * 8 + 2), vint(u.length), u);
};
/** Nachrichten zu einem Archiv, dann als `.iwa` (Snappy nur mit Literalen, Stücke ≤ 60 Byte). */
function iwa(msgs: { type: number; body: Uint8Array }[]): Uint8Array {
  const info = cat(fv(1, 1), ...msgs.map((m) => fb(2, cat(fv(1, m.type), fv(3, m.body.length)))));
  const raw = cat(vint(info.length), info, ...msgs.map((m) => m.body));
  const lits: number[] = [];
  for (let i = 0; i < raw.length; i += 60) {
    const part = raw.subarray(i, i + 60);
    lits.push((part.length - 1) << 2, ...part);
  }
  const sn = cat(vint(raw.length), lits);
  return cat([0, sn.length & 0xff, (sn.length >> 8) & 0xff, sn.length >> 16], sn);
}
const storage = (...texts: string[]) => ({ type: 2001, body: cat(fv(1, 1), ...texts.map((t) => fb(3, t))) });
const strings = (...texts: string[]) => ({ type: 6005, body: cat(fv(1, 1), fv(2, texts.length), ...texts.map((t, i) => fb(3, cat(fv(1, i + 1), fv(2, 1), fb(3, t))))) });

describe('V315 Volltext aus Pages, Numbers, Keynote (`iwaRead`)', () => {
  it('Snappy: Literale und Kopien (auch überlappend)', () => {
    // „abcabcabcX“: Literal „abc“, Kopie Länge 6 Abstand 3 (Art 1), Literal „X“
    const b = Uint8Array.from([10, (3 - 1) << 2, 97, 98, 99, ((6 - 4) << 2) | 1, 3, 0, 88]);
    expect(new TextDecoder().decode(IW.unsnappy(b))).toBe('abcabcabcX');
  });
  it('Fließtext (StorageArchive) und Tabellen-Texte (Text-Liste) kommen heraus, Platzhalter fallen weg', () => {
    const d = IW.unIwa(iwa([storage('Anmerkung zur Nutzwertanalyse:\n\nGewichtung frei', '￼'), strings('Kriterium', 'Lösung 1'), { type: 6005, body: cat(fv(1, 4), fb(3, cat(fv(1, 1), fb(3, 'keinText')))) }]));
    expect(IW.iwaTexts(d)).toEqual(['Anmerkung zur Nutzwertanalyse:\n\nGewichtung frei', 'Kriterium', 'Lösung 1']);
  });
  it('kein Text aus Binärfeldern; eine kaputte Nachricht bricht nichts ab', () => {
    const d = IW.unIwa(iwa([{ type: 2001, body: fb(3, Uint8Array.from([0xff, 0x00, 0x01])) }, { type: 2001, body: Uint8Array.from([0x1a, 0x7f]) }, storage('Folie 2')]));
    expect(IW.iwaTexts(d)).toEqual(['Folie 2']);
  });
  it('ganze Datei: Hauptdokument zuerst, Wiederholungen nur einmal; Suche bekommt den Text (`textFrom`)', async () => {
    const zip = writeZip([
      await zipEntryOf('Index/Tables/DataList-1.iwa', iwa([strings('Summe', 'Kriterium')]), false),
      await zipEntryOf('Index/Document.iwa', iwa([storage('Nutzwertanalyse'), strings('Kriterium')]), false),
      await zipEntryOf('preview.jpg', 'x', false),
    ]);
    expect(await textFrom('iwork', zip)).toBe('Nutzwertanalyse\nKriterium\nSumme');
  });
  it('ohne `.iwa` (Paket-Ordner, iWork ’09) kein Volltext', async () => {
    const zip = writeZip([await zipEntryOf('index.xml', '<x/>', false)]);
    expect(await IW.iworkText((await import('./zipRead')).readZip(zip))).toBeUndefined();
  });
});

// ---------------------------------------------------------------- V315: Excel ohne Grenze (virtuelles Rollen)

import * as SW from './sheetWindow';

describe('V315 Excel-Tabellen jeder Größe (`sheetWindow`)', () => {
  it('Grenzen wie Excel, gezeichnet wird nur ein Fenster', () => {
    expect([SW.SHEET_MAX_ROWS, SW.SHEET_MAX_COLS]).toEqual([1048576, 16384]);
    expect(SW.winOf(1, 1, 50_000, 300)).toEqual({ r0: 1, r1: SW.WIN_ROWS, c0: 1, c1: SW.WIN_COLS });
    expect(SW.winOf(1, 1, 10, 4)).toEqual({ r0: 1, r1: 10, c0: 1, c1: 4 });
  });
  it('Rollstelle → erste Zeile mit Vorlauf; am Ende bleibt das Fenster voll', () => {
    expect(SW.windowStart(0, 22, 50_000, 120)).toBe(1);
    expect(SW.windowStart(22 * 1000, 22, 50_000, 120)).toBe(1001 - SW.WIN_EDGE);
    expect(SW.windowStart(22 * 60_000, 22, 50_000, 120)).toBe(50_000 - 120 + 1);
    expect(SW.windowStart(5000, 22, 80, 120)).toBe(1);
  });
  it('Tastatur: Ziel außerhalb → Fenster rückt mit, innerhalb bleibt es', () => {
    expect(SW.windowFollow(1, 50, 5000, 120)).toBe(1);
    expect(SW.windowFollow(1, 4000, 5000, 120)).toBe(4000 - 60);
    expect(SW.windowFollow(1, 5000, 5000, 120)).toBe(5000 - 120 + 1);
  });
  it('verbundene Zellen über den Rand: erste Zelle im Fenster trägt den Verbund, Spannweite endet am Rand', () => {
    const s = { merges: [{ r0: 90, r1: 130, c0: 2, c1: 3 }] };
    const w = SW.winOf(100, 1, 1000, 10);
    expect(SW.mergeIn(s, 100, 2, w)).toEqual({ hidden: false, rowSpan: 31, colSpan: 2 });
    expect(SW.mergeIn(s, 101, 2, w).hidden).toBe(true);
    const w2 = SW.winOf(1, 1, 1000, 10);
    expect(SW.mergeIn(s, 90, 2, w2)).toEqual({ hidden: false, rowSpan: 31, colSpan: 2 });
    expect(SW.mergeIn(s, 5, 5, w2)).toEqual({ hidden: false });
  });
  it('Dokument-Fenster nutzt das Fenster (keine feste 1000/100 mehr, Zeilen/Spalten angesagt)', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName); // eslint-disable-line @typescript-eslint/no-explicit-any
    const proc = (globalThis as any).process; // eslint-disable-line @typescript-eslint/no-explicit-any
    const src = String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/components/DocView.tsx', 'utf8'));
    expect(src).toContain('const MAX_ROWS = SW.SHEET_MAX_ROWS;');
    expect(src).not.toContain('MAX_ROWS = 1000');
    expect(src).toContain('aria-rowcount={rows + 1}');
    expect(src).toContain('SW.mergeIn(s, r, c, win)');
  });
});

import * as Pl from './pruefliste';
describe('V315 Prüfliste', () => {
  it('neue Punkte 180–182 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(179, 182).map((p) => p.nr)).toEqual([180, 181, 182]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(182);
  });
});
