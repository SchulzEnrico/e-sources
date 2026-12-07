import { describe, expect, it } from 'vitest';
import * as Pl from './pruefliste';
import * as No from './notes';
import { APP_VERSION } from './feedback';
import { defaultWorkspace } from './workspace';

// V326: Prüfpunkte hinter dem höchsten vorhandenen, die als „angelegt“ gemerkt sind, aber fehlen (älterer Stand hat
// den Arbeitsstand überschrieben), kommen einmal wieder; danach gelöscht bleiben sie weg.

const fresh = () => Pl.seedPruefliste(defaultWorkspace(), { view: false, nrs: [] });

describe('V326 Grenze je Sheet', () => {
  it('ein frischer Stand hat alle Prüfpunkte in der Liste', () => {
    const a = fresh();
    expect(No.VIEW_MAX).toBe(1000);
    for (const p of Pl.PRUEFLISTE) expect(No.noteById(a.ws, Pl.pruefId(p.nr))).toBeTruthy();
    expect(a.seen.nrs.length).toBe(Pl.PRUEFLISTE.length);
  });
  it('was nicht in die Liste passt, gilt nicht als angelegt (merken erst nach dem Anlegen)', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const root = String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';
    const t = String(fs.readFileSync(root + 'workspace/pruefliste.ts', 'utf8'));
    expect(t).toMatch(/if \(!r\) continue;\n\s*s\.nrs\.push\(p\.nr\);/);
  });
});

describe('V326 verlorene Prüfpunkte am Ende', () => {
  it('201–208 fehlen, gemerkt sind alle: kommen wieder, einmal', () => {
    const a = fresh();
    const n = Pl.PRUEFLISTE.length;
    const cut = (id: string) => /^pruef-(20[1-9]|2[1-9]\d)$/.test(id);
    const lost = { ...a.ws, notes: (a.ws.notes ?? []).filter((x) => !cut(x.id)), noteViews: (a.ws.noteViews ?? []).map((v) => (v.id === Pl.PRUEFLISTE_VIEW ? { ...v, ids: v.ids.filter((id) => !cut(id)) } : v)) };
    expect(No.countIn(lost, No.viewById(lost, Pl.PRUEFLISTE_VIEW)!)).toBe(200);
    const b = Pl.seedPruefliste(lost, a.seen);
    for (let nr = 201; nr <= n; nr++) expect(No.noteById(b.ws, Pl.pruefId(nr))).toBeTruthy();
    expect(b.added).toBe(n - 200);
    // V328: ab 201 entscheidet der Lösch-Vermerk `weg`, nicht mehr `again`
    // V328: Löschen ab 201 zählt nur mit Vermerk am Stand (`weg`)
    const gone = Pl.markPruefGone(b.ws, { ...b.ws, notes: (b.ws.notes ?? []).filter((x) => x.id !== Pl.pruefId(n)) });
    const c = Pl.seedPruefliste(gone, { ...b.seen, weg: gone.pruef!.weg });
    expect(No.noteById(c.ws, Pl.pruefId(n))).toBeFalsy();
    expect(c.added).toBe(0);
  });
  it('ein selbst gelöschter letzter Punkt bleibt weg (Liste nicht auf 200)', () => {
    const a = fresh();
    const n = Pl.PRUEFLISTE.length;
    const gone = Pl.markPruefGone(a.ws, { ...a.ws, notes: (a.ws.notes ?? []).filter((x) => x.id !== Pl.pruefId(n)) });
    const b = Pl.seedPruefliste(gone, { ...a.seen, weg: gone.pruef!.weg });
    expect(No.noteById(b.ws, Pl.pruefId(n))).toBeFalsy();
    expect(b.added).toBe(0);
  });
  it('ein gelöschter Punkt mitten in der Liste bleibt weg (V329: mit Lösch-Vermerk)', () => {
    const a = fresh();
    const gone = Pl.markPruefGone(a.ws, { ...a.ws, notes: (a.ws.notes ?? []).filter((x) => x.id !== Pl.pruefId(50)) });
    const b = Pl.seedPruefliste(gone, Pl.unionPruefSeen(a.seen, gone.pruef)!);
    expect(No.noteById(b.ws, Pl.pruefId(50))).toBeFalsy();
    expect(b.added).toBe(0);
  });
});

describe('V326 Prüfliste und Version', () => {
  it('neuer Punkt 208 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(207, 208).map((p) => p.nr)).toEqual([208]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(208);
  });
  it('APP_VERSION ab V326', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(326));
});
