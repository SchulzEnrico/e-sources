/** A382 (Doc A381 „Kachel einfacher zu Freunden bringen“, KT1–KT6): B – QR-Code einer geteilten Kachel in ES-zen scannen */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as S from './share';
import { qrMatrix } from '../../../src/workspace/qr';
import jsQR from '../vendor/qr/jsqr.esm.min.js';
import { qrSize } from '../ui/scan';
import scanSrc from '../ui/scan.ts?raw';
import live from '../ui/LiveScan.tsx?raw';
import codeSheet from '../ui/CodeSheet.tsx?raw';
import shareUi from '../ui/Share.tsx?raw';
import privacy from '../ui/Privacy.tsx?raw';
import getShare from '../ui/GetShare.tsx?raw';
import app from '../App.tsx?raw';
import menu from '../ui/ProfileSheets.tsx?raw';
import meds from '../ui/Meds.tsx?raw';
import * as G from './guide';
import { GET_TITLE } from '../ui/GetShare';

const HERE = 'https://schulzenrico.github.io/e-sources/es-zen/';
const face = { kenn: { color: 2 }, accent: '#e4522c' };
function world() {
  let s = D.addProfile(D.EMPTY, 'Enrico', face);
  const pid = s.profiles[0]!.id;
  const bier: D.Food = { id: 'bier', name: 'Bier alkoholfrei', cat: 'trinken', base: 'ml', per100: { kcal: { v: 24 }, fett: { v: 0 }, kh: { v: 5.2 }, zucker: { v: 3.1 }, eiweiss: { v: 0.4 }, salz: { v: 0.01 } }, code: '4006381333931', vol: { v: 0.5, lt: true }, from: 'off', created: 1 };
  const hafer: D.Food = { id: 'hafer', name: 'Hafermilch', cat: 'trinken', base: 'ml', per100: { kcal: { v: 46 } }, created: 1 };
  const muesli: D.Food = { id: 'muesli', name: 'Mein Müsli mit Beeren', cat: 'essen', base: 'g', dish: { parts: [{ name: 'Hafermilch', ref: 'hafer', amount: 200, unit: 'ml' }, { name: 'Haferflocken', amount: 50, unit: 'g' }, { name: 'Heidelbeeren', amount: 80, unit: 'g' }], makes: 1 }, portion: { unit: 'portion', amount: 330 }, created: 1 };
  s = { ...s, foods: [bier, hafer, muesli] };
  for (const f of s.foods) s = D.addTile(s, pid, D.tileFromFood(f));
  const tile = (name: string) => s.profiles[0]!.tiles.find((t) => t.name === name)!;
  return { s, tile };
}
/** QR-Code als Bild wie auf dem Bildschirm: px Punkte je Modul, 4 Module Rand; `dark` = hell auf dunkel */
function raster(text: string, px = 4, dark = false): { data: Uint8ClampedArray; w: number } {
  const m = qrMatrix(text); const n = m.length; const w = (n + 8) * px;
  const data = new Uint8ClampedArray(w * w * 4);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const mx = Math.floor(x / px) - 4, my = Math.floor(y / px) - 4;
    const on = mx >= 0 && my >= 0 && mx < n && my < n && m[my]![mx]!;
    const v = on !== dark ? 0 : 255; const i = (y * w + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return { data, w };
}
async function linkOf(name: string): Promise<string> { const { s, tile } = world(); return S.shareUrl(await S.encodeShare(S.shareOf(s, [tile(name)])), HERE); }

describe('A382 B: QR-Code einer geteilten Kachel in ES-zen lesen (KT3)', () => {
  it('eigener QR-Code von ES-zen → jsQR liest den Link → Kachel-Code → dieselbe Kachel in der Vorschau', async () => {
    for (const name of ['Bier alkoholfrei', 'Mein Müsli mit Beeren']) {
      const url = await linkOf(name);
      expect(url.length).toBeLessThanOrEqual(S.LINK_MAX);
      const { data, w } = raster(url);
      const got = jsQR(data, w, w, { inversionAttempts: 'dontInvert' });
      expect(got?.data).toBe(url);
      const q = S.qrShare(got!.data);
      expect(q).not.toBe('fremd');
      const sh = await S.decodeShare(q);
      expect(sh?.tiles[0]?.name).toBe(name);
    }
  });
  it('auch hell auf dunkel (Screenshot im dunklen Modus) mit „attemptBoth“, wie beim Bild', async () => {
    const url = await linkOf('Bier alkoholfrei');
    const { data, w } = raster(url, 4, true);
    expect(jsQR(data, w, w, { inversionAttempts: 'attemptBoth' })?.data).toBe(url);
  });
  it('fremde QR-Codes sind „fremd“ – ES-zen öffnet sie nie', () => {
    for (const t of ['https://example.com/', 'WIFI:S:Haus;T:WPA;P:geheim;;', `${HERE}?gast`, `${HERE}#kachel=`, '']) expect(S.qrShare(t)).toBe('fremd');
    expect(S.qrShare(`Schau mal: ${HERE}#kachel=zAbc_-9`)).toBe('zAbc_-9');
    expect(S.QR_FOREIGN).toMatch(/keine fremden Adressen/);
  });
  it('Lesegröße: höchstens 900 Punkte, kleine Bilder bleiben', () => {
    expect(qrSize(1920, 1080)).toEqual({ w: 900, h: 506 });
    expect(qrSize(640, 480)).toEqual({ w: 640, h: 480 });
  });
});

describe('A382 B: Kamera, Fenster „Strichcode“, Teilen-Fenster, Datenschutz', () => {
  it('der QR-Leser lädt erst bei Bedarf (nicht im Start-Paket)', () => {
    expect(scanSrc).toContain("import('../vendor/qr/jsqr.esm.min.js')");
    expect(scanSrc).not.toMatch(/from '\.\.\/vendor\/qr/);
    expect(scanSrc).toContain("formats: ['qr_code']");
  });
  it('Live-Kamera: beim QR-Code der Kachel erst Kamera aus, dann Vorschau; fremde nur nennen', () => {
    const i = live.indexOf('if (q !== \'fremd\')');
    expect(i).toBeGreaterThan(0);
    const line = live.slice(i, live.indexOf('\n', i));
    expect(line.indexOf('end()')).toBeLessThan(line.indexOf('onShare'));
    expect(live).toContain('setMsg(QR_FOREIGN)');
    expect(live).not.toMatch(/location\.(href|assign)|window\.open/);
  });
  it('Fenster „Strichcode“: Vorschau nur über decodeShare und offerShare, nie eine Adresse öffnen; Medikamente lesen keine QR-Codes', () => {
    expect(codeSheet).toContain('<LiveScan onShare=');
    expect(codeSheet).toMatch(/const sh = await decodeShare\(c\);[\s\S]*offerShare\(sh\)/);
    expect(codeSheet).toContain('readQrFile');
    expect(codeSheet).not.toMatch(/location\.(href|assign)|window\.open/);
  });
  it('Teilen-Fenster: Anleitung unter dem QR-Code, Satz geht mit der Nachricht mit (KT5)', () => {
    expect(shareUi).toContain('S.QR_HOWTO');
    expect(shareUi).toContain('text: S.SHARE_HOWTO');
    expect(S.QR_HOWTO).toContain('„Strichcode“');
    expect(S.SHARE_HOWTO).toContain('Vorschau');
  });
  it('Datenschutz nennt den QR-Code', () => { expect(privacy).toMatch(/QR-Code einer geteilten Kachel/); });
});

describe('A382 A: Fenster „Geteilte Kachel“ – einfügen oder scannen (KT2, KT4)', () => {
  it('Knopf unter „Neue Kachel“ in Essen und Trinken und im Menü öffnen dasselbe Fenster', () => {
    expect(GET_TITLE).toBe('Geteilte Kachel einfügen oder scannen');
    expect(app).toMatch(/aria-label="Neue Kachel"[\s\S]*setOpen\(\{ kind: 'getshare' \}\)[\s\S]*\{GET_TITLE\}/);
    expect(app).toContain("open?.kind === 'getshare' && <GetShare");
    expect(menu).toContain("props.go('getshare')");
    expect(menu).not.toContain('navigator.clipboard.readText');
  });
  it('drei Wege an einer Stelle, immer erst die Vorschau, nichts ins Netz', () => {
    expect(getShare).toContain('Link einfügen'); expect(getShare).toContain('QR-Code scannen'); expect(getShare).toContain('Bild vom QR-Code wählen');
    expect(getShare).toMatch(/const sh = code \? await decodeShare\(code\) : null;[\s\S]*offerShare\(sh\)/);
    expect(getShare).toContain('<LiveScan qr onShare=');
    expect(getShare).not.toMatch(/fetch\(|location\.(href|assign)|window\.open/);
  });
  it('Safari ohne Profil: großer Knopf und zwei Schritte, Schritt 1 mit Haken (KT4)', () => {
    expect(S.TO_APP).toBe('In ES-zen öffnen – Link kopieren');
    expect(shareUi).toContain('className="steps"'); expect(shareUi).toContain("copied === 'ok'");
    expect(shareUi).toContain(GET_TITLE);
  });
  it('Medikamente lesen keine QR-Codes von Kacheln', () => { expect(meds).not.toContain('onShare'); });
});

describe('A382 Leitfaden: Hilfe und Rundgang', () => {
  it('neues Fenster hat einen Ort, jeder Weg ein Thema; Rundgang „Tag“ zeigt den Knopf', () => {
    expect(G.PLACES['Geteilte Kachel holen']).toBeTruthy();
    expect(G.topicsAt('Geteilte Kachel holen').map((t) => t.id)).toEqual(['gk-link', 'gk-scan', 'gk-pic', 'gk-friends', 'gk-short']); // A384: kurzer Code
    expect(G.TOURS['p:tag']).toContain('ein-get');
    expect(G.TOURS['p:tag'].indexOf('ein-get')).toBeLessThan(G.TOURS['p:tag'].indexOf('ein-code'));
    for (const id of ['rc-app', 'rc-steps', 'mn-paste', 'sh-qr', 'code-live']) expect(G.topicOf(id)?.what ?? '').not.toBe('');
    expect(G.topicOf('sh-qr')!.what).toContain('„Strichcode“');
    expect(G.topicOf('code-live')!.what).toContain('QR-Code');
  });
  it('die Suche findet es unter „QR“ und „geteilte Kachel“', () => {
    expect(G.findTopics('QR-Code scannen').map((t) => t.id)).toContain('gk-scan');
    expect(G.findTopics('geteilte Kachel einfügen').length).toBeGreaterThan(0);
  });
});
