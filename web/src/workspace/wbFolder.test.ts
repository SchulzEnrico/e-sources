import { describe, expect, it } from 'vitest';
import { buildTree, darkOf, dirOf, searchWb, dirsWithNew, fileKind, isHidden, lightOf, newSince, niceName, type WbEntry } from './wbFolder';

/**
 * V347 (F-281, Doc V346 W1–W12): Weiterbildungsordner nur lesend – reine Regeln des Baums.
 */
const E = (path: string, at = 1): WbEntry => ({ path, size: 10, at });
const LIST: WbEntry[] = [
  E('00_Steuerung/03_Austausch.md', 5),
  E('eigene Handouts/M01_CRM/2026-12-07_Tag-01_KPIs_Gruppe2_Handout.pdf', 2),
  E('eigene Handouts/M01_CRM/2026-12-08_Tag-02_Expeditives_Milieu_Handout.pdf', 3),
  E('eigene Handouts/M01_CRM/00_Begleitdokument_Pruefungsfragen.pdf', 9),
  E('eigene Handouts/M01_CRM/_alt/2026-12-08_Tag-02_Expeditives_Milieu_Handout_alt_2026-12-09.pdf', 4),
  E('eigene Handouts/M01_CRM/2026-12-07_Tag-01_KPIs_alt_2026-12-08.pdf', 4),
  E('Druckversionen hell/M01_CRM/2026-12-08_Tag-02_Expeditives_Milieu_Handout.pdf', 3),
  E('06_Pruefung/M01_CRM/Lernplan.pdf', 7),
  E('04_Lernmaterial/M01_CRM/T01-00_Tageskarte.pdf', 6),
  E('.DS_Store', 1),
  E('01_Eingang/.hidden/x.pdf', 1),
];

describe('wbFolder – Weiterbildungsordner (F-281)', () => {
  it('blendet _alt_-Dateien, Ordner _alt/ und Systemdateien immer aus', () => {
    expect(isHidden('a/_alt/x.pdf')).toBe(true);
    expect(isHidden('a/x_alt_2026-12-09.pdf')).toBe(true);
    expect(isHidden('.DS_Store')).toBe(true);
    expect(isHidden('a/.hidden/x.pdf')).toBe(true);
    expect(isHidden('eigene Handouts/M01_CRM/2026-12-07_Tag-01_KPIs_Gruppe2_Handout.pdf')).toBe(false);
    expect(isHidden('a/Altbau.pdf')).toBe(false);
  });

  it('baut den ganzen Ordner als Baum: Handouts, Lernmaterial, Prüfung oben, leere/ausgeblendete fallen weg', () => {
    const t = buildTree(LIST, 'WB');
    expect(t.dirs.map((d) => d.name)).toEqual(['eigene Handouts', '04_Lernmaterial', '06_Pruefung', '00_Steuerung', 'Druckversionen hell']);
    const m01 = t.dirs[0].dirs[0];
    expect(m01.dirs).toEqual([]);
    // Neuestes zuerst: datierte absteigend, undatierte danach
    expect(m01.files.map((f) => f.path.split('/').pop())).toEqual(['2026-12-08_Tag-02_Expeditives_Milieu_Handout.pdf', '2026-12-07_Tag-01_KPIs_Gruppe2_Handout.pdf', '00_Begleitdokument_Pruefungsfragen.pdf']);
    expect(t.count).toBe(7);
  });

  it('findet die helle Fassung über den gleichen Dateinamen in „Druckversionen hell/“ und zurück', () => {
    const dark = 'eigene Handouts/M01_CRM/2026-12-08_Tag-02_Expeditives_Milieu_Handout.pdf';
    const light = 'Druckversionen hell/M01_CRM/2026-12-08_Tag-02_Expeditives_Milieu_Handout.pdf';
    expect(lightOf(dark, LIST)).toBe(light);
    expect(darkOf(light, LIST)).toBe(dark);
    expect(lightOf('06_Pruefung/M01_CRM/Lernplan.pdf', LIST)).toBeNull();
  });

  it('„neu“ seit dem letzten Öffnen – beim ersten Mal ist nichts neu; Ordner mit Neuem werden markiert', () => {
    expect(newSince(LIST, null).size).toBe(0);
    const fresh = newSince(LIST, 6);
    expect([...fresh].sort()).toEqual(['06_Pruefung/M01_CRM/Lernplan.pdf', 'eigene Handouts/M01_CRM/00_Begleitdokument_Pruefungsfragen.pdf']);
    const dirs = dirsWithNew(fresh);
    expect(dirs.has('eigene Handouts')).toBe(true);
    expect(dirs.has('eigene Handouts/M01_CRM')).toBe(true);
    expect(dirs.has('04_Lernmaterial')).toBe(false);
  });

  it('erkennt die Art und schreibt den Namen lesbar', () => {
    expect(fileKind('a/b.PDF')).toBe('pdf');
    expect(fileKind('a/b.jpg')).toBe('image');
    expect(fileKind('a/b.md')).toBe('text');
    expect(fileKind('a/b.docx')).toBe('other');
    expect(niceName('x/2026-12-08_Tag-02_Milieu_Handout.pdf')).toBe('2026-12-08 Tag-02 Milieu Handout');
  });
});

// V347 (F-281 Schritt 2): Tab-Art „Ordner“ – nur Pfad im Tab, nie Dateien
import * as No2 from './notes';
import * as W2 from './workspace';
import { parsePanel as parsePanel2 } from './storage';
import type { Workspace as Ws2 } from './types';
describe('V347 Ordner im Tab (F-281)', () => {
  const ws0 = (): Ws2 => {
    const ws = W2.defaultWorkspace();
    const panel = ws.panels[0];
    return { ...ws, panels: [{ ...panel, tabs: [{ id: 't1' }, { id: 't2', url: 'https://example.org/' }], activeTab: 't1' }, ...ws.panels.slice(1)] };
  };
  const tab = (ws: Ws2, id: string) => ws.panels[0].tabs.find((t) => t.id === id)!;
  it('leerer Tab zeigt den Ordner, Wechsel auf eine Datei und zurück; Tab mit Seite bleibt; „..“ wird abgewiesen', () => {
    const ws = ws0();
    const pid = ws.panels[0].id;
    const a = No2.showInTab(ws, pid, 't1', { folder: '.' });
    expect(tab(a, 't1')).toEqual({ id: 't1', folder: '.' });
    expect(W2.tabLabel(tab(a, 't1'), a)).toBe('Weiterbildung KAM');
    const b = No2.showInTab(a, pid, 't1', { folder: 'eigene Handouts/M01_CRM/2026-12-08_Tag-02_Milieu_Handout.pdf' });
    expect(W2.tabLabel(tab(b, 't1'), b)).toBe('2026-12-08 Tag-02 Milieu Handout');
    expect(No2.showInTab(ws, pid, 't2', { folder: '.' })).toBe(ws);
    expect(No2.showInTab(ws, pid, 't1', { folder: '../x.pdf' })).toBe(ws);
    expect(tab(No2.leaveTab(b, pid, 't1'), 't1')).toEqual({ id: 't1' });
  });
  it('Speichern/Laden trägt nur den Pfad; „..“ fällt weg', () => {
    const p = parsePanel2({ id: 'p', name: 'P', tabs: [{ id: 'a', folder: '06_Pruefung/M01_CRM/Lernplan.pdf' }, { id: 'b', folder: '../geheim' }], activeTab: 'a' });
    expect(p?.tabs[0]).toEqual({ id: 'a', folder: '06_Pruefung/M01_CRM/Lernplan.pdf' });
    expect(p?.tabs[1]).toEqual({ id: 'b' });
  });
});

// V348 (F-281 Schritt 3): Library-Kategorie „Weiterbildung KAM“ – Suche
describe('V348 Suche im Weiterbildungsordner (F-281)', () => {
  it('findet über Umlaute und Unterstriche, ohne _alt_ und ohne doppelte helle Fassung', () => {
    const r = searchWb(LIST, 'prüfung').map((e) => e.path);
    expect(r).toContain('eigene Handouts/M01_CRM/00_Begleitdokument_Pruefungsfragen.pdf');
    expect(r).toContain('06_Pruefung/M01_CRM/Lernplan.pdf');
    const m = searchWb(LIST, 'expeditives milieu').map((e) => e.path);
    expect(m).toEqual(['eigene Handouts/M01_CRM/2026-12-08_Tag-02_Expeditives_Milieu_Handout.pdf']);
    expect(searchWb(LIST, 'kpis').map((e) => e.path)).toEqual(['eigene Handouts/M01_CRM/2026-12-07_Tag-01_KPIs_Gruppe2_Handout.pdf']);
  });
  it('leere Suche: neueste zuerst, höchstens max, nichts Ausgeblendetes', () => {
    const r = searchWb(LIST, '', 3).map((e) => e.path);
    expect(r).toEqual(['eigene Handouts/M01_CRM/00_Begleitdokument_Pruefungsfragen.pdf', '06_Pruefung/M01_CRM/Lernplan.pdf', '04_Lernmaterial/M01_CRM/T01-00_Tageskarte.pdf']);
    expect(searchWb(LIST, '').some((e) => e.path.includes('_alt') || e.path.endsWith('.DS_Store'))).toBe(false);
    expect(dirOf('06_Pruefung/M01_CRM/Lernplan.pdf')).toBe('06_Pruefung/M01_CRM');
  });
});
