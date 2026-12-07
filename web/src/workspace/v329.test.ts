import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';
import * as No from './notes';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

const fsMod = async (): Promise<any> => {
  const name = 'node:fs';
  return import(/* @vite-ignore */ name);
};
const root = (): string => String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';

// V329 (07.12. 06:14, dritter Datenverlust durch den Abgleich zweier Browser): Die Online-Fassung hatte einen alten
// Stand (403 Notizen) und lud ihn als „neuer“ hoch; localhost übernahm ihn. Entscheidung Enrico: localhost nur noch
// Testdaten, echte Daten nur online. Nach dem Zurückholen der Fassung 05:58 fehlten 121–127 ohne Lösch-Vermerk.

const fresh = () => Pl.seedPruefliste(defaultWorkspace(), { view: false, nrs: [] });
const without = (ws: Workspace, nrs: number[]): Workspace => {
  const ids = new Set(nrs.map(Pl.pruefId));
  return {
    ...ws,
    notes: (ws.notes ?? []).filter((n) => !ids.has(n.id)),
    noteViews: (ws.noteViews ?? []).map((v) => (v.id === Pl.PRUEFLISTE_VIEW ? { ...v, ids: v.ids.filter((id) => !ids.has(id)) } : v)),
  };
};

describe('V329 Prüfliste: auch 1–200 ohne Vermerk nicht gelöscht', () => {
  it('121–127 fehlen, Merker kennt sie: sie kommen an ihre Stelle zwischen 120 und 128', () => {
    const a = fresh();
    const b = Pl.seedPruefliste(without(a.ws, [121, 122, 123, 124, 125, 126, 127]), a.seen);
    expect(b.added).toBe(7);
    const ids = No.viewById(b.ws, Pl.PRUEFLISTE_VIEW)!.ids;
    const at = (nr: number) => ids.indexOf(Pl.pruefId(nr));
    for (let nr = 121; nr <= 128; nr++) expect(at(nr)).toBe(at(nr - 1) + 1);
  });
  it('mit Vermerk gelöscht bleibt weg, auch unter 201', () => {
    const a = fresh();
    const gone = Pl.markPruefGone(a.ws, without(a.ws, [5]));
    expect(gone.pruef?.weg).toEqual([5]);
    const b = Pl.seedPruefliste(gone, Pl.unionPruefSeen(a.seen, gone.pruef)!);
    expect(No.noteById(b.ws, Pl.pruefId(5))).toBeFalsy();
  });
  it('Regel gilt ab Punkt 1', () => expect(Pl.PRUEF_WEG_AB).toBe(1));
});

describe('V329 Abgleich: kleinerer Stand gewinnt nie still', () => {
  it('weniger Notizen hier als dort = Rückfrage', async () => {
    const fs = await fsMod();
    const src = fs.readFileSync(root() + 'workspace/gist.ts', 'utf8');
    expect(src).toMatch(/conflictShrinks = \(here: Workspace, there: Workspace\): boolean => \(here\.notes \?\? \[\]\)\.length < \(there\.notes \?\? \[\]\)\.length/);
  });
  it('Lauf prüft das bei Konflikt vor dem Hochladen', async () => {
    const fs = await fsMod();
    const src = fs.readFileSync(root() + 'workspace/useGistSync.ts', 'utf8');
    expect(src).toMatch(/both && plan === 'push' && force !== 'local' && conflictShrinks\(/);
    const ui = fs.readFileSync(root() + 'components/Sync.tsx', 'utf8');
    expect(ui).toMatch(/startsWith\('Nicht abgeglichen'\)/);
  });
  it('localhost (Dev-Server) gleicht nie ab, in Tests schon', async () => {
    const fs = await fsMod();
    const src = fs.readFileSync(root() + 'workspace/gist.ts', 'utf8');
    expect(src).toMatch(/LOCAL_DEV = import\.meta\.env\?\.DEV === true && import\.meta\.env\?\.MODE !== 'test'/);
    expect(src).toMatch(/\|\| LOCAL_DEV;/);
  });
});

describe('V329 Prüfliste und Version', () => {
  it('neuer Punkt 210 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(209, 210).map((p) => p.nr)).toEqual([210]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(210);
  });
  it('APP_VERSION ab V329', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(329));
});
