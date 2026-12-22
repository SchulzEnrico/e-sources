import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';
import * as No from './notes';
import * as Pl from './pruefliste';
import { reducer } from './useWorkspace';
import { nrRanges, taskDiag } from './mailDiag';
import { APP_VERSION } from './feedback';

const fsMod = async (): Promise<any> => {
  const name = 'node:fs';
  return import(/* @vite-ignore */ name);
};
const root = (): string => String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';

// V328: Enricos Stand (07.12. 05:47) hatte nur 200 Prüfpunkte – ein Gist-Abgleich hatte einen älteren Stand übernommen,
// der vereinigte Merker hielt 203–208 für „angelegt“ und damit für gelöscht. Allgemeine Regel: Ein Merker sagt nie
// allein, dass etwas gelöscht ist – Löschen wird am Stand vermerkt (`pruef.weg`), und nach jedem Abgleich wird nachgelegt.

const fresh = () => Pl.seedPruefliste(defaultWorkspace(), { view: false, nrs: [] });
const without = (ws: Workspace, nrs: number[]): Workspace => {
  const ids = new Set(nrs.map(Pl.pruefId));
  return {
    ...ws,
    notes: (ws.notes ?? []).filter((n) => !ids.has(n.id)),
    noteViews: (ws.noteViews ?? []).map((v) => (v.id === Pl.PRUEFLISTE_VIEW ? { ...v, ids: v.ids.filter((id) => !ids.has(id)) } : v)),
  };
};

describe('V328 Prüfliste: fehlend ist nicht gelöscht', () => {
  it('übernommener Stand ohne 203–209, Merker kennt sie: sie kommen wieder', () => {
    const a = fresh();
    const n = Pl.PRUEFLISTE.length;
    const old = without(a.ws, [3, 7, ...Array.from({ length: n - 202 }, (_, i) => 203 + i)]);
    const seen = { ...a.seen, again: [142, 201, 202, 203, 204, 205, 206, 207] };
    const b = Pl.seedPruefliste(old, seen);
    for (let nr = 203; nr <= n; nr++) expect(No.noteById(b.ws, Pl.pruefId(nr))).toBeTruthy();
    // V329: die Regel gilt für alle Punkte – auch 3 und 7 kommen wieder (ohne Vermerk nicht gelöscht)
    expect(No.noteById(b.ws, Pl.pruefId(3))).toBeTruthy();
    expect(b.added).toBe(n - 202 + 2);
    // ans Ende der Liste
    const ids = No.viewById(b.ws, Pl.PRUEFLISTE_VIEW)!.ids;
    expect(ids).toContain(Pl.pruefId(n));
  });
  it('mit Vermerk gelöscht: bleibt weg, auch über den Gerätemerker', () => {
    const a = fresh();
    const gone = Pl.markPruefGone(a.ws, without(a.ws, [205]));
    expect(gone.pruef?.weg).toEqual([205]);
    const b = Pl.seedPruefliste(gone, Pl.unionPruefSeen(a.seen, gone.pruef)!);
    expect(No.noteById(b.ws, Pl.pruefId(205))).toBeFalsy();
    expect(b.seen.weg).toEqual([205]);
  });
  it('Merker: weg wird gelesen und vereinigt', () => {
    expect(Pl.parsePruefSeen({ view: true, nrs: [1], weg: [204, 204, 'x'] })?.weg).toEqual([204]);
    expect(Pl.unionPruefSeen({ view: true, nrs: [], weg: [201] }, { view: true, nrs: [], weg: [209] })?.weg).toEqual([201, 209]);
  });
  it('Bedienung vermerkt, Abgleich nicht', () => {
    const a = fresh();
    const ws = { ...a.ws, pruef: a.seen };
    const del = reducer(ws, { type: 'replace', ws: without(ws, [206]) });
    expect(del.pruef?.weg).toBeUndefined();
    const rem = reducer(ws, { type: 'remote', ws: without(ws, [206]) });
    expect(rem.pruef?.weg).toBeUndefined();
    expect(Pl.markPruefGone(ws, ws)).toBe(ws);
  });
  it('Gist-Abgleich prüft die Prüfliste nach', async () => {
    const src = String((await fsMod()).readFileSync(root() + 'workspace/useGistSync.ts', 'utf8'));
    expect(src).toMatch(/reseedPruefliste\(keepDeviceFields\(/);
  });
});

describe('V328 Lage: Prüfliste im Stand', () => {
  it('nennt fehlende und gelöschte Punkte als Bereiche', () => {
    const a = fresh();
    const n = Pl.PRUEFLISTE.length;
    const ws = { ...without(a.ws, [4, 5, 6, 9, 203]), pruef: { ...a.seen, weg: [203] } };
    const p = taskDiag(ws, 'open').pruef!;
    expect(p.punkte).toBe(n);
    expect(p.imStand).toBe(n - 5);
    expect(p.fehlen).toBe('4–6, 9, 203');
    expect(p.weg).toBe('203');
  });
  it('Bereiche', () => {
    expect(nrRanges([1, 2, 3, 7, 9, 10])).toBe('1–3, 7, 9–10');
    expect(nrRanges([])).toBe('');
  });
});

describe('V328 Prüfliste und Version', () => {
  it('neuer Punkt 209 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(208, 209).map((p) => p.nr)).toEqual([209]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(209);
  });
  it('APP_VERSION ab V328', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(328));
});
