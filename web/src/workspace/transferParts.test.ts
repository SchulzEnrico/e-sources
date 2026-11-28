import { describe, expect, it } from 'vitest';
import * as P from './transferParts';
import * as X from './transfer';
import { defaultWorkspace } from './workspace';
import type { Workspace } from './types';

/** Stand mit zwei Projekten (eins mit Teilprojekt), Vorgängen, freier Notiz, Personen, Team und einer Source. */
function sample(): Workspace {
  const ws = defaultWorkspace();
  return {
    ...ws,
    projects: [{ id: 'pA', name: 'ColorGentlemen' }, { id: 'pA2', name: 'Teil', parent: 'pA' }, { id: 'pB', name: 'Anderes' }] as Workspace['projects'],
    notes: [
      { id: 'n1', title: 'Vorgang A', project: 'pA', assignee: 'u1' },
      { id: 'n2', title: 'Vorgang Teil', project: 'pA2' },
      { id: 'n3', title: 'Vorgang B', project: 'pB', assignee: 'u2' },
      { id: 'n4', title: 'frei' },
    ] as unknown as Workspace['notes'],
    persons: [
      { id: 'u1', name: 'Anna', kind: 'person' },
      { id: 'u2', name: 'Ben', kind: 'person' },
      { id: 't1', name: 'Team', kind: 'team', members: ['u3'] },
      { id: 'u3', name: 'Cem', kind: 'person' },
    ] as Workspace['persons'],
    decisions: [{ id: 'd1', projectId: 'pA' }, { id: 'd2', projectId: 'pB' }] as unknown as Workspace['decisions'],
    bookmarks: [{ id: 'b1', title: 'Doku', url: 'https://example.com' }] as Workspace['bookmarks'],
  };
}

describe('F-240 Auswahl, was mitgeht', () => {
  it('jedes Feld gehört zu einem Teil oder ist geräteeigen', () => {
    for (const k of Object.keys(defaultWorkspace())) expect(P.PART_OF[k as keyof Workspace]).toBeTruthy();
    expect(P.PART_OF.winSetup).toBe('device');
    expect(P.PART_OF.padDesks).toBe('device');
  });

  it('Varianten setzen Teile, abweichende Häkchen = Eigene Auswahl', () => {
    expect(P.variantOf([...P.PARTS])).toBe('all');
    expect(P.variantOf(['notes', 'desks', 'library'])).toBe('workspace');
    expect(P.variantOf(['projects'])).toBe('projects');
    expect(P.variantOf(['library'])).toBe('library');
    expect(P.variantOf(['library', 'settings'])).toBe('custom');
    expect(P.variantOf([])).toBe('custom');
  });

  it('„Alles“ schreibt die Datei wie bisher (ohne parts)', () => {
    const ws = sample();
    const f = X.toTransferFile(ws, 'Mac', new Date(), { parts: [...P.PARTS] });
    expect(f.parts).toBeUndefined();
    expect(f.workspace).toBe(ws);
    expect(X.transferFileName(f.parts)).toBe(X.FILE_NAME);
  });

  it('ein Projekt nimmt Teilprojekte, Vorgänge, Entscheidungen und genannte Personen mit', () => {
    const part = P.pickParts(sample(), { parts: ['projects'], projectIds: ['pA'] });
    expect(part.projects?.map((p) => p.id)).toEqual(['pA', 'pA2']);
    expect(part.notes?.map((n) => n.id)).toEqual(['n1', 'n2']);
    expect(part.decisions?.map((d) => d.id)).toEqual(['d1']);
    expect(part.persons?.map((p) => p.id)).toEqual(['u1']);
    expect(part.bookmarks).toBeUndefined();
    expect(part.winSetup).toBeUndefined();
  });

  it('Team nimmt seine Mitglieder mit', () => {
    const ws = sample();
    ws.notes = [...(ws.notes ?? []), { id: 'n5', title: 'Team-Vorgang', project: 'pA', assignee: 't1' }] as unknown as Workspace['notes'];
    const part = P.pickParts(ws, { parts: ['projects'], projectIds: ['pA'] });
    expect(part.persons?.map((p) => p.id).sort()).toEqual(['t1', 'u1', 'u3']);
  });

  it('Teil „Notizen“ ohne Projekte nimmt nur freie Notizen', () => {
    expect(P.pickParts(sample(), { parts: ['notes'] }).notes?.map((n) => n.id)).toEqual(['n4']);
  });

  it('Teil-Datei: Kennzeichen, Name und Lesen', () => {
    const f = X.toTransferFile(sample(), 'Mac', new Date('2026-11-28T18:30:00Z'), { parts: ['projects', 'library'] });
    expect(f.parts).toEqual(['library', 'projects']);
    expect(X.transferFileName(f.parts)).toBe('e-sources-library-projekte.json');
    const back = X.readTransferFile(JSON.stringify(f));
    expect(back.ok).toBe(true);
    if (back.ok) expect(back.file.parts).toEqual(['library', 'projects']);
    expect(X.readTransferFile(JSON.stringify({ ...f, parts: ['quatsch'] })).ok).toBe(false);
  });

  it('Laden ergänzt: Eigenes bleibt, gleiche Id gewinnt die Datei, Geräteeigenes bleibt', () => {
    const home = sample();
    home.projects = [{ id: 'pA', name: 'alt' }, { id: 'pZ', name: 'nur hier' }] as Workspace['projects'];
    home.winSetup = { '': 'hier' };
    const file = X.toTransferFile(sample(), 'Mac', new Date(), { parts: ['projects'], projectIds: ['pA'] });
    const r = P.mergeParts(home, file.workspace, file.parts!);
    expect(r.ws.projects?.map((p) => [p.id, p.name])).toEqual([['pA', 'ColorGentlemen'], ['pZ', 'nur hier'], ['pA2', 'Teil']]);
    expect(r.ws.notes?.map((n) => n.id).sort()).toEqual(['n1', 'n2', 'n3', 'n4']);
    expect(r.ws.bookmarks).toEqual(home.bookmarks);
    expect(r.ws.panels).toBe(home.panels);
    expect(r.ws.winSetup).toEqual({ '': 'hier' });
    expect(r.replaced).toBeGreaterThan(0);
    expect(r.added).toBeGreaterThan(0);
  });

  it('Zählung für den grauen Hinweis', () => {
    const c = P.selectionCounts(sample(), { parts: ['projects'], projectIds: ['pB'] });
    expect(c).toMatchObject({ projects: 1, notes: 1, persons: 1, bookmarks: 0, desks: 0 });
  });
});
