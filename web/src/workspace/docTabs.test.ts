import { describe, expect, it } from 'vitest';
import * as Dc from './docs';
import * as No from './notes';
import * as Pd from './pads';
import * as W from './workspace';
import { parsePanel, parseWorkspace } from './storage';
import type { Pad, Workspace } from './types';

/** V193 (F-148 D1, Doc V188 W8): Dokument als Tab im Portal und als Reiter im Pad. */
describe('V193 Dokument im Tab und im Pad (F-148 D1, W8)', () => {
  const base = (): Workspace => {
    const ws = W.defaultWorkspace();
    const panel = ws.panels[0];
    return {
      ...ws,
      panels: [{ ...panel, tabs: [{ id: 't1' }, { id: 't2', url: 'https://example.org/' }], activeTab: 't1' }, ...ws.panels.slice(1)],
      docs: [
        { id: 'd1', name: 'Angebot.docx', kind: 'word', at: '2026-11-28T10:00:00Z' },
        { id: 'd2', name: 'Kalkulation.xlsx', kind: 'excel', at: '2026-11-29T10:00:00Z' },
      ],
      noteViews: [{ id: 'v1', name: 'Notizblock', kind: 'block', ids: [] }],
      pads: [
        { id: 'p1', desk: '', sheets: ['v1'], active: 'v1' },
        { id: 'p2', desk: '', sheets: [Dc.docSheet('d2')], active: Dc.docSheet('d2') },
      ] as Pad[],
    };
  };
  const tab = (ws: Workspace, id: string) => ws.panels[0].tabs.find((t) => t.id === id)!;

  it('Reiter-Kennung doc:<Id> hin und zurück', () => {
    expect(Dc.docSheet('d1')).toBe('doc:d1');
    expect(Dc.sheetDoc('doc:d1')).toBe('d1');
    expect(Dc.sheetDoc('v1')).toBeUndefined();
    expect(Dc.sheetDoc('doc:')).toBeUndefined();
  });

  it('Leerer Tab zeigt ein Dokument, nur Verweis; Tab mit Seite und unbekanntes Dokument bleiben', () => {
    const ws = base();
    const pid = ws.panels[0].id;
    const a = No.showInTab(ws, pid, 't1', { doc: 'd1' });
    expect(tab(a, 't1')).toEqual({ id: 't1', doc: 'd1' });
    expect(W.tabLabel(tab(a, 't1'), a)).toBe('Angebot.docx');
    expect(No.showInTab(ws, pid, 't2', { doc: 'd1' })).toBe(ws);
    expect(No.showInTab(ws, pid, 't1', { doc: 'nix' })).toBe(ws);
    expect(No.tabWithDoc(a, 'd1')).toEqual({ panel: pid, tab: 't1' });
    expect(No.tabWithDoc(a, 'd2')).toBeNull();
  });

  it('„Andere Auswahl“ leert den Tab, das Dokument bleibt; Wechsel auf ein Sheet ersetzt den Verweis', () => {
    const ws = base();
    const pid = ws.panels[0].id;
    const a = No.showInTab(ws, pid, 't1', { doc: 'd1' });
    const b = No.leaveTab(a, pid, 't1');
    expect(tab(b, 't1')).toEqual({ id: 't1' });
    expect(b.docs?.length).toBe(2);
    const c = No.showInTab(a, pid, 't1', { view: 'v1' });
    expect(tab(c, 't1')).toEqual({ id: 't1', view: 'v1' });
  });

  it('Tab mit Dokument übersteht Speichern und Laden, mit Adresse nie', () => {
    const p = parsePanel({ id: 'x', name: 'X', activeTab: 'a', tabs: [{ id: 'a', doc: 'd1' }, { id: 'b', url: 'https://a.de/', doc: 'd1' }] })!;
    expect(p.tabs[0]).toEqual({ id: 'a', doc: 'd1' });
    expect(p.tabs[1].doc).toBeUndefined();
  });

  it('Dokument als Reiter: ins Pad holen, aus anderem Pad herüberholen, Name des Pads', () => {
    const ws = base();
    const r = Pd.addSheet(ws, 'p1', Dc.docSheet('d1'));
    expect(r.ok).toBe(true);
    const a = (r as { ws: Workspace }).ws;
    expect(Pd.padById(a, 'p1')).toMatchObject({ sheets: ['v1', 'doc:d1'], active: 'doc:d1' });
    expect(Pd.padTitle(a, Pd.padById(a, 'p1')!)).toBe('Angebot.docx');
    expect(Pd.sheetTitle(a, 'v1')).toBe('Notizblock');
    // aus p2 herüber: p2 hatte nur diesen Reiter und verschwindet
    const b = (Pd.addSheet(a, 'p1', Dc.docSheet('d2')) as { ws: Workspace }).ws;
    expect(Pd.padById(b, 'p1')!.sheets).toEqual(['v1', 'doc:d1', 'doc:d2']);
    expect(Pd.padWith(b, 'doc:d2')?.id).toBe('p1');
    expect(Pd.addSheet(ws, 'p1', 'doc:nix')).toEqual({ ok: false, reason: 'missing' });
  });

  it('Reiter schließen löscht das Dokument nie', () => {
    const ws = (Pd.addSheet(base(), 'p1', Dc.docSheet('d1')) as { ws: Workspace }).ws;
    const a = Pd.closeSheet(ws, 'p1', 'doc:d1');
    expect(Pd.padById(a, 'p1')!.sheets).toEqual(['v1']);
    expect(Dc.docById(a, 'd1')).toBeDefined();
  });

  it('Dokument entfernen: Tabs werden leer, Reiter fallen weg, leeres Pad entfällt', () => {
    let ws = (Pd.addSheet(base(), 'p1', Dc.docSheet('d1')) as { ws: Workspace }).ws;
    ws = No.showInTab(ws, ws.panels[0].id, 't1', { doc: 'd2' });
    const a = Dc.removeDoc(Dc.removeDoc(ws, 'd1'), 'd2');
    expect(tab(a, 't1')).toEqual({ id: 't1' });
    expect(Pd.padById(a, 'p1')).toMatchObject({ sheets: ['v1'], active: 'v1' });
    expect(Pd.padById(a, 'p2')).toBeUndefined();
    expect(Dc.dropPadDoc({ sheets: ['a', 'doc:x', 'b'], active: 'doc:x' }, 'x')).toEqual({ sheets: ['a', 'b'], active: 'b' });
    expect(Dc.dropPadDoc({ sheets: ['doc:x'], active: 'doc:x' }, 'x')).toBeNull();
  });

  it('Laden behält Dokument-Reiter im Pad, ohne Dokument fallen sie weg', () => {
    const raw = JSON.parse(JSON.stringify((Pd.addSheet(base(), 'p1', Dc.docSheet('d1')) as { ws: Workspace }).ws));
    const ws = parseWorkspace(raw)!;
    expect(Pd.padById(ws, 'p1')?.sheets).toEqual(['v1', 'doc:d1']);
    const ws2 = parseWorkspace({ ...raw, docs: raw.docs.filter((d: { id: string }) => d.id !== 'd1') })!;
    expect(Pd.padById(ws2, 'p1')?.sheets).toEqual(['v1']);
  });
});

describe('V193 Dokument über „Vorhandenes“ im leeren Sheet holen (Tastatur-Weg)', () => {
  it('leeres Sheet wird durch den Dokument-Reiter ersetzt, Rückgängig stellt es wieder her', async () => {
    const ES = await import('./emptySheet');
    const ws: Workspace = {
      ...W.defaultWorkspace(),
      docs: [{ id: 'd1', name: 'Angebot.docx', kind: 'word', at: '2026-11-28T10:00:00Z' }],
      noteViews: [{ id: 'e1', name: 'To-do-Liste', kind: 'todo', ids: [] }],
      pads: [{ id: 'p1', desk: '', sheets: ['e1'], active: 'e1' }] as Pad[],
    };
    expect(ES.takeDocChoices(ws)).toEqual([{ id: 'doc:d1', name: 'Angebot.docx', kind: 'word' }]);
    const r = ES.replaceEmpty(ws, 'p1', 'e1', { take: 'doc:d1' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Pd.padById(r.ws, 'p1')).toMatchObject({ sheets: ['doc:d1'], active: 'doc:d1' });
    expect(ES.takeDocChoices(r.ws)[0].pad).toBe('Angebot.docx');
    expect(Pd.padById(ES.undoEmpty(r.ws, r.undo)!, 'p1')?.sheets).toEqual(['e1']);
  });
});
