import { afterEach, describe, expect, it } from 'vitest';
import * as H from './heic';
import * as Fm from './fieldMedia';
import { PHOTO_ACCEPT } from './photo';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

const fsMod = async (): Promise<any> => {
  const name = 'node:fs';
  return import(/* @vite-ignore */ name);
};
const root = (): string => String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';
const src = async (p: string): Promise<string> => (await fsMod()).readFileSync(root() + p, 'utf8');

// V331 (Enrico 08:30 „irgendwie nimmt er keine HEIC Bilder an“): Allgemeine Regel – jedes HEIC wird beim Hereinkommen JPEG.

const heic = (name = 'IMG_0001.HEIC', type = '') => new File([new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112])], name, { type });

afterEach(() => H.setHeicDecoders({ lib: null, native: null }));

describe('V331 HEIC erkennen', () => {
  it('nach Typ und nach Endung (Chrome lässt den Typ oft leer)', () => {
    expect(H.isHeicFile({ type: 'image/heic' })).toBe(true);
    expect(H.isHeicFile({ type: 'image/heif' })).toBe(true);
    expect(H.isHeicFile({ type: '', name: 'Foto.HEIC' })).toBe(true);
    expect(H.isHeicFile({ type: '', name: 'Foto.heif' })).toBe(true);
    expect(H.isHeicFile({ type: 'image/jpeg', name: 'Foto.jpg' })).toBe(false);
    expect(H.isImageFile({ type: '', name: 'x.heic' })).toBe(true);
    expect(H.isImageFile({ type: 'image/png' })).toBe(true);
    expect(H.isImageFile({ type: 'application/pdf', name: 'a.pdf' })).toBe(false);
  });
  it('Name wird .jpg', () => {
    expect(H.jpgName('IMG_0001.HEIC')).toBe('IMG_0001.jpg');
    expect(H.jpgName('a.heif')).toBe('a.jpg');
    expect(H.jpgName('')).toBe('Bild.jpg');
  });
  it('alle Dateiauswahlen bieten HEIC an', () => {
    expect(H.withHeic('image/*')).toBe(`image/*,${H.HEIC_ACCEPT}`);
    expect(H.withHeic(PHOTO_ACCEPT)).toBe(PHOTO_ACCEPT);
    for (const a of [PHOTO_ACCEPT, Fm.MEDIA_ACCEPT, Fm.LOGO_ACCEPT]) expect(a).toContain('.heic');
    expect(Fm.mediaKindOf('', 'IMG_1.HEIC')).toBe('img');
  });
  it('Wandler fest auf eine Fassung', () => expect(H.HEIC_LIB).toMatch(/heic-to@\d+\.\d+\.\d+\//));
});

describe('V331 readableImage', () => {
  it('kein HEIC → dieselbe Datei', async () => {
    const f = new File(['x'], 'a.png', { type: 'image/png' });
    expect(await H.readableImage(f)).toBe(f);
  });
  it('Browser kann HEIC (Safari) → JPEG ohne Wandler', async () => {
    let libUsed = false;
    H.setHeicDecoders({ native: async () => new Blob(['jpg'], { type: 'image/jpeg' }), lib: async () => ((libUsed = true), new Blob(['x'])) });
    const out = (await H.readableImage(heic())) as File;
    expect(out.type).toBe('image/jpeg');
    expect(out.name).toBe('IMG_0001.jpg');
    expect(libUsed).toBe(false);
  });
  it('Browser kann es nicht (Chrome) → Wandler', async () => {
    H.setHeicDecoders({ native: async () => null, lib: async () => new Blob(['jpeg!'], { type: 'image/jpeg' }) });
    const out = (await H.readableImage(heic('b.heic', 'image/heic'))) as File;
    expect(out.type).toBe('image/jpeg');
    expect(out.name).toBe('b.jpg');
    expect(out.size).toBe(5);
  });
  it('nichts klappt → Original zurück (die Stelle meldet wie bisher)', async () => {
    H.setHeicDecoders({ native: async () => null, lib: async () => Promise.reject(new Error('offline')) });
    const f = heic();
    expect(await H.readableImage(f)).toBe(f);
  });
});

describe('V331 alle Eingänge laufen durch die Regel', () => {
  it('Verkleinern, Kennzeichen-Foto, Word-Bild und Dokument-Vorschau wandeln zuerst', async () => {
    expect(await src('workspace/imageStore.ts')).toContain('const file = await readableImage(input);');
    expect(await src('workspace/photo.ts')).toContain('const file = await readableImage(input);');
    const dv = await src('components/DocView.tsx');
    expect(dv).toContain('const file = await readableImage(input);');
    expect(dv).toContain("doc.kind === 'image' && isHeicFile(");
  });
  it('Filter nehmen HEIC mit leerem Typ an', async () => {
    expect(await src('components/NoteEditor.tsx')).toContain('const isPic = (f: Blob) => isImageFile(f as File);');
    const fb = await src('components/FeedbackCard.tsx');
    expect(fb).not.toContain("type.startsWith('image/')");
    expect(fb).toContain('.filter(isImageFile)');
  });
  it('keine Bildauswahl mehr ohne HEIC', async () => {
    for (const p of ['components/Pad.tsx', 'components/CardCover.tsx', 'components/PaperDocs.tsx', 'components/FeedbackCard.tsx']) {
      expect(await src(p)).not.toContain('accept="image/*"');
    }
    expect(await src('components/DocView.tsx')).not.toContain('accept="image/png,image/jpeg,image/gif"');
  });
});

describe('V331 Details in jedem Pad', () => {
  it('Zeile „Details“ ohne Bedingung „schmal“, breit eigener Merker (anfangs offen)', async () => {
    const t = await src('components/NoteTab.tsx');
    expect(t).not.toContain('{narrow && (\n        <button ref={detBtn}');
    expect(t).toContain("const DET_WIDE_KEY = 'esource.noteDetailsWide.v1';");
    expect(t).toContain("localStorage.getItem(DET_WIDE_KEY) !== '0'");
    expect(t).toContain('const folded = !detOpen;');
    expect(t).toContain('saveDetOpen(open, !narrow);');
  });
});

describe('V331 Prüfliste und Version', () => {
  it('Punkte 213–214 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(212, 214).map((p) => p.nr)).toEqual([213, 214]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(214);
  });
  it('APP_VERSION ab V331', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(331));
});
