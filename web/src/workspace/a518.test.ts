/** A518 (F-158, F-206, F-51): Bilder im Text und Titelbilder reisen in Slot-, Pad- und Desk-Layout-Datei mit */
import { describe, expect, it } from 'vitest';
import * as DF from './deskLayoutFile';
import * as DL from './deskLayouts';
import { picIds, readPart, readPics, withPics } from './filePics';
import type { Pic } from './imageStore';
import { padToFile, readPadFile } from './padFile';
import { readSlotFile, slotToFile } from './slotFile';
import { DESK_LAYOUT_TEXT, PAD_FILE_TEXT, SLOT_FILE_TEXT } from './terms';
import type { Note, Workspace } from './types';
import { portalStore } from './a503.help';

const N = (id: string, o: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...o }) as Note;
const JPG = [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 250];
const PNG = [0x89, 0x50, 0x4e, 0x47, 9, 9];
const pic = (id: string, bytes: number[]): Pic => ({ id, blob: new Blob([new Uint8Array(bytes)]), mime: 'image/jpeg', w: 4, h: 3, at: 1 });
const shelf = (...list: Pic[]) => {
  const m = new Map(list.map((p) => [p.id, p]));
  return { m, get: async (id: string) => m.get(id), put: async (p: Pic) => (m.set(p.id, p), true) };
};
const base = (): Workspace => {
  const w = portalStore.base();
  return {
    ...w,
    notes: [N('eins', { text: 'Text\n![Foto](es-img:bild-1)\nEnde' }), N('zwei', { cover: { img: 'bild_2', size: 'full' } }), N('fremd', { text: '![x](es-img:geheim)' })],
    noteViews: [{ id: 'v', name: 'Liste', kind: 'todo', ids: ['eins', 'zwei'] }],
    pads: [{ id: 'p', desk: '', sheets: ['v'], active: 'v' }],
    panels: w.panels.map((p, i) => (i ? p : { ...p, tabs: [{ id: 't', view: 'v' }], activeTab: 't' })),
    deskNotes: {},
  } as Workspace;
};
const files = (w: Workspace) => [
  ['Pad', padToFile(w, 'p')!],
  ['Slot', slotToFile(w, [w.panels[0].id], w.panels[0].id, 'Test')!],
  ['Desk-Layout', DF.deskLayoutToFile(w, '', DL.layoutsOf(w, '').active)!],
] as const;

describe('A518 Bilder in Dateien', () => {
  it.each([0, 1, 2])('Datei %i: Bilder der eigenen Notizen kommen mit und auf dem anderen Gerät an, fremde nie', async (i) => {
    const [, f] = files(base())[i];
    const here = shelf(pic('bild-1', JPG), pic('bild_2', PNG), pic('geheim', JPG));
    const { file, missing } = await withPics(f, here.get);
    expect(missing).toBe(0);
    expect(file.pics!.map((p) => [p.id, p.mime, p.w])).toEqual([['bild-1', 'image/jpeg', 4], ['bild_2', 'image/png', 4]]);
    const there = shelf();
    const { text, missing: gone } = await readPart(new Blob([JSON.stringify(file, null, 2)]), there);
    expect(gone).toBe(0);
    expect(JSON.parse(text)).toEqual(JSON.parse(JSON.stringify(file)));
    expect([...there.m.keys()]).toEqual(['bild-1', 'bild_2']);
    expect([...new Uint8Array(await there.m.get('bild-1')!.blob.arrayBuffer())]).toEqual(JPG);
    expect(there.m.get('bild-1')!.at).toBeGreaterThan(1);
  });
  it('Text und Titelbild zeigen nach dem Lesen weiter auf dieselben Bilder', () => {
    const [[, pad], [, slot], [, desk]] = files(base());
    const reads = [readPadFile(JSON.stringify(pad)), readSlotFile(JSON.stringify(slot)), DF.readDeskLayoutFile(JSON.stringify(desk))];
    for (const r of reads) expect(r.ok && picIds(r.file.notes)).toEqual(['bild-1', 'bild_2']);
  });
  it('fehlt ein Bild oder ist die Datei voll, wird es gezählt; ohne Bilder bleibt die Datei, wie sie war', async () => {
    const [, f] = files(base())[0];
    expect((await withPics(f, shelf(pic('bild-1', JPG)).get)).missing).toBe(1);
    const small = await withPics(f, shelf(pic('bild-1', JPG), pic('bild_2', PNG)).get, JPG.length);
    expect([small.missing, small.file.pics!.length]).toEqual([1, 1]);
    const none = await withPics(f, async () => Promise.reject(new Error('Gast')));
    expect(none.missing).toBe(2);
    expect(none.file).toBe(f);
  });
  it('ein vorhandenes Bild wird nie überschrieben', async () => {
    const { file } = await withPics(files(base())[0][1], shelf(pic('bild-1', JPG), pic('bild_2', PNG)).get);
    const own = shelf(pic('bild-1', PNG));
    await readPart(new Blob([JSON.stringify(file)]), own);
    expect(own.m.get('bild-1')!.at).toBe(1);
    expect(own.m.size).toBe(2);
  });
  it('fremde Dateien: nur echte Bilder, nur solche aus den Notizen, nur in den drei Dateiarten', () => {
    const ok = btoa(String.fromCharCode(...JPG));
    const f = (o: object) => JSON.stringify({ format: 'e-sources-pad', notes: [{ text: '![a](es-img:a)\n![b](es-img:b)\n![c](es-img:c)' }, null, { text: 5, cover: 7 }], pics: [{ id: 'a', data: ok, w: -1, h: 'x' }, { id: 'a', data: ok }, { id: 'b', data: btoa('<svg onload=1>') }, { id: 'c', data: '%%%' }, { id: 'd', data: ok }, null, 3], ...o });
    expect(readPics(f({})).map((p) => [p.id, p.w, p.h])).toEqual([['a', 0, 0]]);
    expect(readPics(f({ format: 'e-sources-arbeitsflaeche' }))).toEqual([]);
    expect(readPics(f({ notes: {} }))).toEqual([]);
    expect(readPics('{"pics"')).toEqual([]);
  });
  it('großes Bild: Base64 geht in Stücken', async () => {
    const big = [...JPG, ...Array.from({ length: 100_000 }, (_, i) => i % 256)];
    const { file } = await withPics({ format: 'e-sources-pad', notes: [N('n', { text: '![](es-img:gross)' })] }, shelf(pic('gross', big)).get);
    expect([...readPics(JSON.stringify(file))[0].bytes]).toEqual(big);
  });
  it('Meldung nennt fehlende Bilder', () => {
    expect(PAD_FILE_TEXT.saved('A', 'a.json', 1, 2)).toBe('Pad „A“ als a.json gespeichert, ohne Dokumente. 2 Bilder fehlen darin.');
    expect(SLOT_FILE_TEXT.saved('A', 'a.json', 1)).toContain('1 Bild fehlt darin.');
    expect(DESK_LAYOUT_TEXT.fileSaved('A', 'a.json')).toBe('Layout „A“ als a.json gespeichert.');
  });
});
