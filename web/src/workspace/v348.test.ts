import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import { fromOldWriter, keepNewTabFields, onlyDeviceChanged, ownPruefDevice, stampWs } from './storage';
import { PRUEFLISTE_VIEW } from './pruefliste';
import type { Workspace } from './types';

/**
 * V348 – Regel „Ein älteres Fenster löscht nichts, was es nicht kennt“ (Befund Enrico 09.12. 08:32: Ordner-Tab sprang
 * sofort zurück, ein Fenster mit älterem Stand schrieb jede Änderung ohne das Feld `folder` zurück).
 */
const WS0 = W.defaultWorkspace();
const base = (tabs: Workspace['panels'][number]['tabs']): Workspace => {
  const ws = WS0;
  const p = ws.panels[0];
  return { ...ws, panels: [{ ...p, tabs, activeTab: tabs[0].id }, ...ws.panels.slice(1)] };
};

describe('V348 ältere Fassung schreibt mit', () => {
  it('Kennung: eigene Stände tragen _w, fremde ohne gelten als älter', () => {
    const ws = base([{ id: 't1' }]);
    expect(fromOldWriter(stampWs(ws))).toBe(false);
    expect(fromOldWriter(JSON.stringify(ws))).toBe(true);
    expect(fromOldWriter(null)).toBe(false);
    expect(fromOldWriter('kaputt')).toBe(false);
    // die Kennung zählt nicht als Änderung (Abgleich-Regel F-121)
    expect(onlyDeviceChanged(stampWs(ws), ws)).toBe(true);
  });
  it('leerer Tab der älteren Fassung behält hier Ordner, Seite und Löschen bleiben', () => {
    const mine = base([{ id: 't1', folder: '.' }, { id: 't2', folder: 'x.pdf' }, { id: 't3', doc: 'd' }]);
    const theirs = base([{ id: 't1' }, { id: 't2', url: 'https://example.org/' }, { id: 't4' }]);
    const out = keepNewTabFields(mine, theirs);
    expect(out.panels[0].tabs).toEqual([{ id: 't1', folder: '.' }, { id: 't2', url: 'https://example.org/' }, { id: 't4' }]);
    expect(out.panels.slice(1)).toEqual(theirs.panels.slice(1));
  });
  it('nichts zu behalten: derselbe Stand (kein Zurückschreiben nötig)', () => {
    const mine = base([{ id: 't1' }]);
    const theirs = base([{ id: 't1', url: 'https://example.org/' }]);
    expect(keepNewTabFields(mine, theirs)).toBe(theirs);
  });
});

// V348 (Befund Enrico 10:20): Prüfliste nur auf eigenen Geräten – nicht als erste Anzeige auf einem fremden Rechner
describe('V348 Prüfliste nur auf eigenen Geräten', () => {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  it('frischer fremder Browser: keine Prüfliste', () => {
    mem.clear();
    expect(ownPruefDevice(base([{ id: 't1' }]))).toBe(false);
  });
  it('eigenes Gerät: Prüfliste schon da, Merker da oder Abgleich verbunden', () => {
    mem.clear();
    const ws = base([{ id: 't1' }]);
    expect(ownPruefDevice({ ...ws, noteViews: [{ id: PRUEFLISTE_VIEW } as never] })).toBe(true);
    mem.set('esource.pruefliste.v2', '{}');
    expect(ownPruefDevice(ws)).toBe(true);
    mem.clear();
    mem.set('esource.gist.v1', JSON.stringify({ token: 'x' }));
    expect(ownPruefDevice(ws)).toBe(true);
    mem.set('esource.gist.v1', JSON.stringify({ token: '' }));
    expect(ownPruefDevice(ws)).toBe(false);
  });
});

// V348 (Enrico 16:39 „Hübsch ist das nicht“): Ordneransicht zeigt Namen statt Dateinamen
import { dirLabel, fileInfo, sizeText } from './wbFolder';
describe('V348 lesbare Namen im Ordner-Tab', () => {
  it('Ordner: Nummer und Unterstriche weg, Umlaute zurück', () => {
    expect(dirLabel('04_Lernmaterial')).toBe('Lernmaterial');
    expect(dirLabel('06_Pruefung')).toBe('Prüfung');
    expect(dirLabel('07_Praesentationen')).toBe('Präsentationen');
    expect(dirLabel('03_Keine_Quelle')).toBe('Keine Quelle');
    expect(dirLabel('M01_CRM')).toBe('M01 CRM');
    expect(dirLabel('eigene Handouts')).toBe('Eigene Handouts');
  });
  it('Handout: Titel, Art, Tag, Datum, Format', () => {
    expect(fileInfo('eigene Handouts/M01_CRM/2026-12-09_Tag-03_Datenschutz_DSGVO_Handout.pdf')).toEqual({ title: 'Datenschutz DSGVO', kind: 'Handout', day: 'Tag 3', date: '09.12.2026', ext: 'PDF' });
  });
  it('Tageszusammenfassung, Lerneinheit, Begleitdokument, Foto, schlichter Name', () => {
    expect(fileInfo('x/T03_Tageszusammenfassung_2026-12-09.pdf')).toMatchObject({ title: 'Tageszusammenfassung', day: 'Tag 3', date: '09.12.2026' });
    expect(fileInfo('x/T03-06_Datenschutz_DSGVO.md')).toMatchObject({ title: 'Datenschutz DSGVO', day: 'Tag 3', ext: 'MD' });
    expect(fileInfo('x/00_Begleitdokument_Pruefungsfragen.pdf').title).toBe('Begleitdokument Prüfungsfragen');
    expect(fileInfo('x/Bild-20261209-083523-02b0cb3d_5834.jpeg')).toMatchObject({ title: 'Foto 08:35', date: '09.12.2026', ext: 'JPEG' });
    expect(fileInfo('x/Lernplan.md').title).toBe('Lernplan');
    expect(fileInfo('x/Quelle_Quellen.txt').title).toBe('Quelle Quellen');
  });
  it('Größe lesbar', () => {
    expect(sizeText(0)).toBe('');
    expect(sizeText(240_000)).toBe('234 KB');
    expect(sizeText(1_933_378)).toBe('1,8 MB');
  });
});

// V348 (BESCHLUSS L06 10.12., R8): Tagesordner und „Ukrainisch/“ – helle Fassung über den gleichen relativen Pfad
import { darkOf as darkOf2, isLightPath, lightOf as lightOf2, searchWb as searchWb2, buildTree as buildTree2 } from './wbFolder';
describe('V348 Tagesordner und Ukrainisch', () => {
  const E = (path: string, at = 1) => ({ path, size: 10, at });
  const L = [
    E('eigene Handouts/M01_CRM/2026-12-10_Tag-04/2026-12-10_Tag-04_1_Kampagnenmanagement_Handout.pdf', 4),
    E('Druckversionen hell/M01_CRM/2026-12-10_Tag-04/2026-12-10_Tag-04_1_Kampagnenmanagement_Handout.pdf', 4),
    E('eigene Handouts/M01_CRM/2026-12-07_Tag-01/2026-12-07_Tag-01_1_Erfolgskette_Handout.pdf', 1),
    E('Ukrainisch/eigene Handouts/M01_CRM/2026-12-10_Tag-04/2026-12-10_Tag-04_1_Управління_кампаніями.pdf', 4),
    E('Ukrainisch/Druckversionen hell/M01_CRM/2026-12-10_Tag-04/2026-12-10_Tag-04_1_Управління_кампаніями.pdf', 4),
    E('Ukrainisch/06_Pruefung/M01_CRM/Каталог_питань_M01_CRM.pdf', 3),
    E('06_Pruefung/M01_CRM/Lernplan_M01_CRM.pdf', 2),
    E('Druckversionen hell/M01_CRM/Lernplan_M01_CRM.pdf', 2),
  ];
  it('hell/dunkel: gleicher relativer Pfad, auch unter Ukrainisch und mit kyrillischen Namen', () => {
    expect(lightOf2(L[0].path, L)).toBe(L[1].path);
    expect(darkOf2(L[1].path, L)).toBe(L[0].path);
    expect(lightOf2(L[3].path, L)).toBe(L[4].path);
    expect(darkOf2(L[4].path, L)).toBe(L[3].path);
    expect(lightOf2(L[2].path, L)).toBeNull();
    expect(lightOf2(L[5].path, L)).toBeNull();
    expect(isLightPath(L[4].path)).toBe(true);
    expect(isLightPath(L[3].path)).toBe(false);
  });
  it('ältere flache Ablage findet die helle Fassung weiter', () => {
    expect(lightOf2('06_Pruefung/M01_CRM/Lernplan_M01_CRM.pdf', L)).toBe('Druckversionen hell/M01_CRM/Lernplan_M01_CRM.pdf');
  });
  it('Suche: helle Fassungen nicht doppelt, kyrillisch findbar', () => {
    const r = searchWb2(L, 'кампаніями').map((e) => e.path);
    expect(r).toEqual([L[3].path]);
  });
  it('Tagesordner lesbar und neueste zuerst', () => {
    expect(dirLabel('2026-12-10_Tag-04')).toBe('Tag 4 · 10.12.2026');
    const t = buildTree2(L);
    const crm = t.dirs.find((d) => d.name === 'eigene Handouts')!.dirs[0];
    expect(crm.dirs.map((d) => d.name)).toEqual(['2026-12-10_Tag-04', '2026-12-07_Tag-01']);
  });
});
