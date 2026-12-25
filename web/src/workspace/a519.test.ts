/** A519 (F-158, F-206, F-51): fehlende Bilder auch beim Laden nennen; (F-153) Slots im Radar tauschen */
import { describe, expect, it } from 'vitest';
import src from '../components/Overview.tsx?raw';
import { readPart } from './filePics';
import type { Pic } from './imageStore';
import { planLayoutLoad } from './loadLayoutFile';
import * as DF from './deskLayoutFile';
import * as DL from './deskLayouts';
import { portalStore } from './a503.help';
import { DESK_LAYOUT_TEXT, PAD_FILE_TEXT, RADAR_TEXT, SLOT_FILE_TEXT } from './terms';
import * as T from './tree';

const JPG = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xe0, 1));
const file = (pics: unknown[], format = 'e-sources-pad') =>
  new Blob([JSON.stringify({ format, notes: [{ text: '![a](es-img:a)\n![b](es-img:b)' }, { cover: { img: 'c', size: 'full' } }, null], pics })]);
const shelf = (full = false) => {
  const m = new Map<string, Pic>();
  return { m, get: async (id: string) => m.get(id), put: async (p: Pic) => !full && (m.set(p.id, p), true) };
};

describe('A519 fehlende Bilder beim Laden', () => {
  it('zählt, was nach dem Laden nicht auf dem Gerät liegt', async () => {
    expect((await readPart(file([{ id: 'a', data: JPG }]), shelf())).missing).toBe(2);
    expect((await readPart(file(['a', 'b', 'c'].map((id) => ({ id, data: JPG }))), shelf())).missing).toBe(0);
  });
  it('Speicher voll oder nicht lesbar: alle fehlen, geladen wird trotzdem', async () => {
    const pics = ['a', 'b', 'c'].map((id) => ({ id, data: JPG }));
    expect((await readPart(file(pics), shelf(true))).missing).toBe(3);
  });
  it('liegt das Bild schon hier, fehlt es nicht – auch bei Dateien von vor A518', async () => {
    const s = shelf();
    s.m.set('a', { id: 'a' } as Pic);
    expect((await readPart(new Blob([JSON.stringify({ format: 'e-sources-slot', notes: [{ text: '![a](es-img:a)' }] })]), s)).missing).toBe(0);
  });
  it('andere Dateien bleiben unberührt', async () => {
    const r = await readPart(file([], 'e-sources-arbeitsflaeche'), shelf());
    expect(r.missing).toBe(0);
    expect(await readPart(new Blob(['kein JSON es-img:a']), shelf())).toEqual({ text: 'kein JSON es-img:a', missing: 0 });
  });
  it('die Meldung nennt sie, ohne fehlende bleibt sie wie bisher', () => {
    expect(PAD_FILE_TEXT.loaded('A', 1)).toBe('Pad „A“ geladen. 1 Bild fehlt hier.');
    expect(SLOT_FILE_TEXT.loaded('A', 2)).toBe('Slot „A“ geladen. 2 Bilder fehlen hier.');
    expect(DESK_LAYOUT_TEXT.loaded('A')).toBe('Layout „A“ geladen.');
    const w = portalStore.base();
    const f = JSON.stringify(DF.deskLayoutToFile(w, '', DL.layoutsOf(w, '').active));
    const plan = planLayoutLoad(w, '', f, { notes: true, tasks: true }, 2);
    expect(plan && 'text' in plan && plan.text).toContain('2 Bilder fehlen hier.');
  });
});

describe('A519 Slots im Radar tauschen (F-153)', () => {
  it('Tauschen lässt die Flächen, wie sie sind, und zweimal ist wie vorher', () => {
    const tree = T.drop(T.drop({ id: 'x' } as T.Node, 'x', T.AREA, 'left'), 'x', T.AREA, 'left');
    const two = T.insertAt(tree, 'x', 'y', 'right');
    const three = T.insertAt(two, 'y', 'z', 'bottom');
    const s = T.drop(three, 'x', 'z', 'center');
    expect(T.rects(s).get('x')).toEqual(T.rects(three).get('z'));
    expect(T.rects(s).get('z')).toEqual(T.rects(three).get('x'));
    expect(T.rects(s).get('y')).toEqual(T.rects(three).get('y'));
    expect(T.drop(s, 'x', 'z', 'center')).toEqual(three);
  });
  it('die feste Main Stage tauscht nicht, abgelehnte Anordnung meldet keinen Tausch', () => {
    const f = src.slice(src.indexOf('const swapTiles'), src.indexOf('const close = (id: string'));
    expect(f).toContain('St.stageLocks(p.ws, win, a) || St.stageLocks(p.ws, win, b)');
    expect(f.indexOf('if (!p.onLayout(')).toBeLessThan(f.indexOf('RADAR_TEXT.swapped('));
    expect(RADAR_TEXT.swapWith('B')).toBe('Mit „B“ tauschen');
  });
});
