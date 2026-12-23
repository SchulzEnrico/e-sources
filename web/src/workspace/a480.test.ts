/** A480: „Alles sichern“, tägliche Sicherung der Desktop-App (F-80, Schritt 4), Glasknöpfe im Portal (F-219), Übungsnamen (ES-zen). */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { backUpNow, canDaily, dailyDue, worthSaving } from './dailyBackup';
import { STORES, backupName, looksLikeBackup, mayBackUp, openFullBackup, pathOf, writeFullBackup, zipIndex, zipWriter } from './fullBackup';
import { WORKSPACE_KEY } from './storage';
import { deviceLabel, readTransferFile } from './transfer';
import { defaultWorkspace } from './workspace';
import { readZip, zipText } from './zipRead';

const read = (f: string): string => readFileSync(f, 'utf8');

/** kleine IndexedDB nur mit dem, was die Sicherung benutzt */
const dbs = new Map<string, Map<string, unknown>>();
const later = <T,>(result: T) => {
  const q: { result: T; onsuccess?: () => void } = { result };
  queueMicrotask(() => q.onsuccess?.());
  return q;
};
const fakeDb = {
  open: (name: string) => {
    if (!dbs.has(name)) dbs.set(name, new Map());
    const m = dbs.get(name)!;
    return later({
      objectStoreNames: { contains: () => true },
      close: () => undefined,
      transaction: () => {
        const tx: { oncomplete?: () => void; objectStore: () => unknown } = {
          objectStore: () => ({ getAllKeys: () => later([...m.keys()]), get: (k: string) => later(m.get(k)), put: (r: { id: string }) => (m.set(r.id, r), later(r.id)) }),
        };
        queueMicrotask(() => tx.oncomplete?.());
        return tx;
      },
    });
  },
};
const mem = new Map<string, string>();
beforeEach(() => {
  dbs.clear();
  mem.clear();
  vi.stubGlobal('indexedDB', fakeDb);
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } });
});
afterEach(() => vi.unstubAllGlobals());

const ws = () => ({ ...defaultWorkspace(), notes: [{ id: 'n1', text: 'Größe ![Bild](es-img:p1)' }] }) as unknown as ReturnType<typeof defaultWorkspace>;
const seed = () => {
  dbs.set('esource.images', new Map([['p1', { id: 'p1', blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), mime: 'image/png', w: 1, h: 1, at: 5 }]]));
  dbs.set('esource.docs', new Map([['d1', { id: 'd1', blob: new Blob(['Text']), name: 'Bericht: Q1/2.pdf', mime: 'application/pdf', at: 6, handle: { fremd: true } }]]));
  dbs.set('esource.ink', new Map([['i1', { id: 'i1', strokes: [{ c: '#000', p: [1, 2] }], w: 9, h: 9, at: 7 }]]));
  mem.set('esource.theme', 'dark');
  mem.set('esource.gist.v1', '{"token":"geheim"}');
  mem.set('esource.zen.v1', '{"profil":1}');
  mem.set('es-focus-timer-v1', '{}');
  mem.set('fremd', 'x');
};
const make = async (): Promise<Blob> => {
  const parts: BlobPart[] = [];
  await writeFullBackup(ws(), 'Mac', async (p) => void parts.push(p.slice() as BlobPart));
  return new Blob(parts);
};

describe('A480 Alles sichern', () => {
  it('ist ein gewöhnliches ZIP; die Arbeitsfläche darin lädt auch über „Aus Datei laden …“', async () => {
    seed();
    const file = await make();
    expect(await looksLikeBackup(file)).toBe(true);
    const z = readZip(await file.arrayBuffer());
    expect([...z.keys()]).toEqual(['arbeitsflaeche.json', 'Bilder/0001.png', 'Dokumente/0001 Bericht- Q1-2.pdf', 'Handschrift/0001.json', 'sicherung.json']);
    expect(readTransferFile((await zipText(z, 'arbeitsflaeche.json'))!).ok).toBe(true);
  });

  it('Schlüssel und ES-zen sind nie dabei, auch nicht versteckt', async () => {
    seed();
    const text = await (await make()).text();
    for (const no of ['geheim', 'esource.zen', 'esource.gist', '"fremd"']) expect(text, no).not.toContain(no);
    expect(mayBackUp('esource.neu.v1', `{"t":"ghp_${'a'.repeat(36)}"}`)).toBe(false);
    expect(mayBackUp('esource.neu.v1', `{"t":"github_pat_${'a'.repeat(40)}"}`)).toBe(false);
    expect(mayBackUp(WORKSPACE_KEY, '{}')).toBe(false);
  });

  it('kommt auf einem leeren Gerät vollständig an und fasst fremde Einträge nicht an', async () => {
    seed();
    const b = await openFullBackup(await make());
    expect(b.counts).toMatchObject({ notes: 1, files: { Bilder: 1, Dokumente: 1, Ton: 0, Handschrift: 1 } });
    dbs.clear();
    mem.clear();
    mem.set('esource.gist.v1', 'bleibt');
    mem.set('esource.zen.v1', 'bleibt');
    await b.restore();
    const pic = dbs.get('esource.images')!.get('p1') as { blob: Blob; w: number };
    expect([...new Uint8Array(await pic.blob.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(pic.blob.type).toBe('image/png');
    expect((dbs.get('esource.docs')!.get('d1') as { name: string }).name).toBe('Bericht: Q1/2.pdf');
    expect(dbs.get('esource.ink')!.get('i1')).toMatchObject({ strokes: [{ c: '#000', p: [1, 2] }], w: 9 });
    expect(mem.get(WORKSPACE_KEY)).toContain('Größe');
    expect([mem.get('esource.theme'), mem.get('esource.gist.v1'), mem.get('esource.zen.v1')]).toEqual(['dark', 'bleibt', 'bleibt']);
  });

  it('eine beschädigte, abgeschnittene oder fremde Datei ändert nichts', async () => {
    seed();
    const file = await make();
    const raw = new Uint8Array(await file.arrayBuffer());
    const at = (await zipIndex(file)).get('Bilder/0001.png')!.at;
    raw[at + 30 + 'Bilder/0001.png'.length] ^= 1;
    mem.clear();
    await expect(openFullBackup(new Blob([raw]))).rejects.toThrow('beschädigt');
    await expect(openFullBackup(file.slice(0, file.size - 40))).rejects.toThrow('beschädigt');
    const parts: BlobPart[] = [];
    const z = zipWriter(async (p) => void parts.push(p.slice() as BlobPart));
    await z.add('a.txt', new Uint8Array(1));
    await z.end();
    await expect(openFullBackup(new Blob(parts))).rejects.toThrow('keine Sicherung');
    expect(mem.size).toBe(0);
  });

  it('voller Speicher wird gemeldet, nicht verschwiegen', async () => {
    seed();
    const b = await openFullBackup(await make());
    mem.clear();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('Quota'); }, removeItem: () => undefined, key: () => null, length: 0 });
    await expect(b.restore()).rejects.toThrow('Speicher');
  });

  it('Datenbanken und Fächer heißen wie in ihren eigenen Dateien', () => {
    for (const [f, i] of [['imageStore', 0], ['docStore', 1], ['audioStore', 2], ['inkStore', 3]] as const) {
      expect(read(`src/workspace/${f}.ts`)).toContain(`const DB = '${STORES[i].db}';\nconst STORE = '${STORES[i].store}';`);
    }
  });

  it('Namen in der Datei verlassen ihren Ordner nie', () => {
    expect(pathOf('Dokumente', 3, { id: 'x', name: '../../etc/passwd' })).toBe('Dokumente/0003 -..-etc-passwd');
  });
});

describe('A480 Tägliche Sicherung', () => {
  const now = new Date(2026, 11, 23, 9, 5);
  const main = read('../desktop/e-sources/main.js');

  it('einmal je Kalendertag, eine leere Arbeitsfläche verdrängt nichts', () => {
    expect(dailyDue(null, now)).toBe(true);
    expect(dailyDue({ name: 'x', groesse: 1, zeit: new Date(2026, 11, 23, 0, 1).getTime() }, now)).toBe(false);
    expect(dailyDue({ name: 'x', groesse: 1, zeit: new Date(2026, 11, 22, 23, 59).getTime() }, now)).toBe(true);
    expect(worthSaving(defaultWorkspace(), 0)).toBe(false);
    expect(worthSaving(defaultWorkspace(), 5)).toBe(true);
  });

  it('im Browser und in einer älteren App aus; Fehler brechen sauber ab', async () => {
    expect(canDaily()).toBe(false);
    const calls: string[] = [];
    const w: Record<string, unknown> = { esApp: { fassung: '1.1.0', beiNeuemTab: () => undefined } };
    w.self = w.top = w;
    vi.stubGlobal('window', w);
    expect(canDaily()).toBe(false);
    w.esApp = { sicherungBeginnen: async () => 7, sicherungTeil: async () => { throw new Error('Platte voll'); }, sicherungFertig: async () => void calls.push('fertig'), sicherungAbbrechen: async (id: number) => void calls.push(`ab ${id}`) };
    expect(await backUpNow(defaultWorkspace(), 'Mac')).toBe(false);
    expect(calls).toEqual(['ab 7']);
  });

  it('die Hülle bestimmt Ordner und Namen, behält 14 und löscht nur eigene Dateien', () => {
    expect(main).toContain("app.getPath('documents'), 'E-Sources Sicherungen')");
    expect(main).toContain('const BEHALTEN = 14;');
    const own = new RegExp(/const EIGENE = \/(.*)\/;/.exec(main)![1]);
    expect(own.test(backupName(now))).toBe(true);
    expect(backupName(now)).toBe('E-Sources 2026-12-23 09-05.zip');
    for (const no of ['Urlaub.zip', 'E-Sources 2026-12-23 09-05 Kopie.zip', '.wird-geschrieben']) expect(own.test(no)).toBe(false);
    const handles = [...main.matchAll(/ipcMain\.handle\('(sicherung[\w-]*)', (\w+)/g)];
    expect(handles).toHaveLength(6);
    for (const h of handles) expect(h[2], h[1]).toBe('nurWir');
  });

  it('App und Browser auf demselben Mac heißen im Abgleich verschieden', () => {
    expect(deviceLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/142 Electron/45.8.2', false)).toBe('Mac (Desktop-App)');
  });
});

describe('A480 Glasknöpfe im Portal, Übungsnamen orange', () => {
  it('Portal-Leiste und Knöpfe im Portal tragen das Glas der Kopfleiste, Stage und Entwickler-Modus nicht', () => {
    const css = read('src/App.css');
    const block = css.slice(css.indexOf('A480 (Enrico 23.12. 08:20'));
    expect(block).toMatch(/> \.kbar, [^{]*\.win__close, \.win__coll, \.win__newnote[^{]*\{[^}]*background: var\(--glass-face\)/);
    expect(block).toContain('.win__body.win__body :is(.newin__btn');
    expect(block).not.toContain('win__stagebtn');
    for (const l of block.split('\n').filter((x) => x.startsWith(':root'))) expect(l).toContain(':not(.win--dev)');
  });
  it('ES-zen: jede Stelle mit Übungsnamen trägt `exn`', () => {
    const train = read('es-zen/src/ui/Train.tsx');
    expect(train.match(/className="(?:[^"]* )?exn"/g)!.length).toBeGreaterThanOrEqual(8);
    expect(read('es-zen/src/zen.css')).toContain('.exn.exn.exn { color: var(--train); }');
  });
});
