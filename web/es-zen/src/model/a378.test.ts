import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as G from './guide';
import * as S from './share';
import { POOL } from './pool';
import app from '../App.tsx?raw';
import main from '../main.tsx?raw';
import menu from '../ui/ProfileSheets.tsx?raw';
import privacy from '../ui/Privacy.tsx?raw';
import shareUi from '../ui/Share.tsx?raw';
import shareSrc from './share.ts?raw';
import tileMenu from '../ui/TileMenu.tsx?raw';

const face = { kenn: { color: 2 }, accent: '#e4522c' };
const EAN = '4006381333931';
function world() {
  let s = D.addProfile(D.EMPTY, 'Enrico', face);
  const pid = s.profiles[0]!.id;
  const hafer: D.Food = { id: 'hafer', name: 'Hafermilch', cat: 'trinken', base: 'ml', per100: { kcal: { v: 46 } }, created: 1, changed: 2 };
  const bier: D.Food = { id: 'bier', name: 'Bier alkoholfrei', cat: 'trinken', base: 'ml', per100: { kcal: { v: 24 }, zucker: { v: 3.1 } }, code: EAN, vol: { v: 0.5, lt: true }, from: 'off', extra: [{ id: 'koffein', v: { v: 0 } }] as unknown as D.Food['extra'], created: 1 };
  const muesli: D.Food = { id: 'muesli', name: 'Mein Müsli', cat: 'essen', base: 'g', dish: { parts: [{ name: 'Hafermilch', ref: 'hafer', amount: 200, unit: 'ml' }, { name: 'Haferflocken', amount: 50, unit: 'g' }], makes: 1 }, portion: { unit: 'portion', amount: 250 }, created: 1 };
  s = { ...s, foods: [hafer, bier, muesli] };
  for (const f of s.foods) s = D.addTile(s, pid, D.tileFromFood(f));
  const item = POOL.find((x) => x.cat === 'trinken' && Object.keys(x.per).length)!;
  const unit = Object.keys(item.per)[0]!;
  s = D.addTile(s, pid, { id: 'pt', cat: 'trinken', name: item.name, units: item.units, ref: item.id, per: { [unit]: 400 } });
  s = D.addTile(s, pid, { id: 'pt2', cat: 'trinken', name: 'Kaffee ohne Größe', units: item.units, ref: item.id });
  s = D.addTile(s, pid, { id: 'mv', cat: 'bewegung', name: 'Joggen', units: ['min'] });
  s = D.editProfile(s, pid, (p) => ({ ...p, entries: [{ id: 'e1', day: '2026-12-18', cat: 'trinken', name: 'Bier alkoholfrei', unit: 'ml', amount: 500, time: '18:00', ref: 'bier', created: 5 }] }));
  return { s, pid, item, unit };
}
const tile = (s: D.State, pid: string, name: string) => s.profiles.find((p) => p.id === pid)!.tiles.find((t) => t.name === name)!;

describe('A378 Kacheln teilen – was teilbar ist und was mitgeht (TL3–TL5)', () => {
  it('eigene Produkte, Gerichte und Pool-Kacheln mit eigener Größe; nie Bewegung oder Pool ohne Größe', () => {
    const { s, pid, item } = world();
    expect(S.canShare(s, tile(s, pid, 'Bier alkoholfrei'))).toBe(true);
    expect(S.canShare(s, tile(s, pid, 'Mein Müsli'))).toBe(true);
    expect(S.canShare(s, tile(s, pid, item.name))).toBe(true);
    expect(S.canShare(s, tile(s, pid, 'Kaffee ohne Größe'))).toBe(false);
    expect(S.canShare(s, tile(s, pid, 'Joggen'))).toBe(false);
  });
  it('Produkt mit Strichcode, Alkohol, Quelle, weiteren Werten; Gericht mit eigener Zutat; nie Einträge, Name, Zeiten', () => {
    const { s, pid } = world();
    const sh = S.shareOf(s, [tile(s, pid, 'Bier alkoholfrei'), tile(s, pid, 'Mein Müsli')]);
    const bier = sh.foods.find((f) => f.name === 'Bier alkoholfrei')!;
    expect(bier.code).toBe(EAN); expect(bier.vol).toEqual({ v: 0.5, lt: true }); expect(bier.from).toBe('off'); expect(bier.extra).toHaveLength(1);
    expect(sh.foods.map((f) => f.name).sort()).toEqual(['Bier alkoholfrei', 'Hafermilch', 'Mein Müsli']);
    const text = JSON.stringify(sh);
    expect(text).not.toContain('Enrico'); expect(text).not.toContain('18:00'); expect(text).not.toContain('"changed"'); expect(text).not.toContain('entries');
    expect(sh.foods.every((f) => f.created === 0)).toBe(true);
  });
});

describe('A378 Link und Datei', () => {
  it('Link hin und zurück, hinter „#kachel=“, ohne alte Suche', async () => {
    const { s, pid } = world();
    const sh = S.shareOf(s, [tile(s, pid, 'Mein Müsli')]);
    const code = await S.encodeShare(sh);
    expect(code).toMatch(/^[zj][A-Za-z0-9_-]+$/);
    const url = S.shareUrl(code, 'https://schulzenrico.github.io/e-sources/es-zen/?gast#alt');
    expect(url.startsWith('https://schulzenrico.github.io/e-sources/es-zen/#kachel=')).toBe(true);
    expect(url.length).toBeLessThan(S.LINK_MAX);
    expect(await S.decodeShare(S.codeFromHash(new URL(url).hash)!)).toEqual(S.cleanShare(sh));
    expect(await S.decodeShare('zkaputt')).toBeNull();
    expect(S.codeFromHash('#etwas')).toBeNull();
  });
  it('ungepackt geht auch (Browser ohne CompressionStream)', async () => {
    const { s, pid } = world();
    const sh = S.shareOf(s, [tile(s, pid, 'Hafermilch')]);
    const j = 'j' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(sh)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect((await S.decodeShare(j))?.tiles[0]!.name).toBe('Hafermilch');
  });
  it('Datei: wird wie jede Datei geprüft – falsche Prüfziffer, Alkohol über 100, Bewegung fallen weg', () => {
    const bad = { app: S.SHARE_APP, v: 1, tiles: [{ name: 'X', cat: 'trinken', units: ['ml'], ref: 'x' }, { name: 'Lauf', cat: 'bewegung', units: ['min'] }], foods: [{ id: 'x', name: 'X', cat: 'trinken', base: 'ml', code: '4006381333932', vol: { v: 120 }, created: 9, wer: 'Fremd' }] };
    const sh = S.readShare(JSON.stringify(bad))!;
    expect(sh.tiles.map((t) => t.name)).toEqual(['X']);
    expect(sh.foods[0]!.code).toBeUndefined(); expect(sh.foods[0]!.vol).toBeUndefined(); expect(sh.foods[0]!.created).toBe(0);
    expect(S.readShare('{"app":"es-zen"}')).toBeNull();
    expect(S.shareFileName(sh, new Date(2026, 11, 18))).toBe('ES-zen_Kachel_X_2026-12-18.json');
  });
});

describe('A378 Übernehmen (TL6–TL8)', () => {
  const other = () => { const s = D.addProfile(D.EMPTY, 'Maike', face); return { s, pid: s.profiles[0]!.id }; };
  it('Kopie mit neuen Kennungen, Zutaten umgeschrieben, Vermerk des Tages', () => {
    const a = world();
    const sh = S.cleanShare(S.shareOf(a.s, [tile(a.s, a.pid, 'Mein Müsli')]))!;
    const b = other();
    const r = S.takeShare(b.s, b.pid, sh, {}, '2026-12-18');
    const m = r.state.foods.find((f) => f.name === 'Mein Müsli')!;
    const h = r.state.foods.find((f) => f.name === 'Hafermilch')!;
    expect(m.id).not.toBe('muesli'); expect(h.id).not.toBe('hafer');
    expect(m.dish!.parts[0]!.ref).toBe(h.id); expect(m.dish!.parts[1]!.ref).toBeUndefined();
    expect(m.shared).toBe('2026-12-18');
    expect(r.state.profiles[0]!.tiles.map((t) => t.name)).toEqual(['Mein Müsli']);
    expect(r.took).toEqual(['Mein Müsli']);
    expect(r.state.profiles[0]!.entries).toHaveLength(0);
  });
  it('gleicher Strichcode: „Meins behalten“ (Standard) oder „Geteiltes übernehmen“', () => {
    const a = world();
    const sh = S.cleanShare(S.shareOf(a.s, [tile(a.s, a.pid, 'Bier alkoholfrei')]))!;
    let b = other().s; const pid = b.profiles[0]!.id;
    b = D.putFood(b, { id: 'mein', name: 'Mein Bier', cat: 'trinken', base: 'ml', code: EAN, created: 3 });
    expect(S.clashesOf(b, pid, sh)).toEqual([{ i: 0, kind: 'code', with: 'Mein Bier' }]);
    const keep = S.takeShare(b, pid, sh);
    expect(keep.state.foods.filter((f) => f.code === EAN)).toHaveLength(1);
    expect(keep.state.foods.find((f) => f.code === EAN)!.per100).toBeUndefined();
    expect(keep.state.profiles[0]!.tiles[0]!.ref).toBe('mein');
    const take = S.takeShare(b, pid, sh, { 0: 'theirs' });
    const f = take.state.foods.find((x) => x.code === EAN)!;
    expect(f.id).toBe('mein'); expect(f.created).toBe(3); expect(f.per100?.kcal?.v).toBe(24);
  });
  it('gleicher Name: „Trotzdem anlegen“ mit „(geteilt)“ oder „Nicht anlegen“; Pool-Kachel mit Größe', () => {
    const a = world();
    const sh = S.cleanShare(S.shareOf(a.s, [tile(a.s, a.pid, 'Hafermilch'), tile(a.s, a.pid, a.item.name)]))!;
    let b = other().s; const pid = b.profiles[0]!.id;
    b = D.addTile(b, pid, { id: 't', cat: 'trinken', name: 'Hafermilch', units: ['ml'] });
    expect(S.clashesOf(b, pid, sh).map((c) => c.kind)).toEqual(['name']);
    const r = S.takeShare(b, pid, sh);
    expect(r.state.profiles[0]!.tiles.map((t) => t.name)).toEqual(['Hafermilch', 'Hafermilch (geteilt)', a.item.name]);
    expect(r.state.profiles[0]!.tiles[2]!.per).toEqual({ [a.unit]: 400 });
    const n = S.takeShare(b, pid, sh, { 0: 'skip' });
    expect(n.state.foods).toHaveLength(0);
  });
  it('An ein Profil auf diesem Gerät: nur die Kachel, das Produkt bleibt eines', () => {
    const a = world();
    const s = D.addProfile(a.s, 'Gast-Person', face);
    const to = s.profiles[1]!.id;
    const n = S.giveTo(s, to, [tile(s, a.pid, 'Bier alkoholfrei'), tile(s, a.pid, 'Joggen')]);
    expect(n.profiles[1]!.tiles.map((t) => t.ref)).toEqual(['bier']);
    expect(n.foods).toHaveLength(3);
  });
  it('„geteilt am“ übersteht Datei und Abgleich nur als Tag', () => {
    expect(D.cleanFoods([{ id: 'a', name: 'A', cat: 'essen', base: 'g', shared: '2026-12-18' }])[0]!.shared).toBe('2026-12-18');
    expect(D.cleanFoods([{ id: 'a', name: 'A', cat: 'essen', base: 'g', shared: 'irgendwas' }])[0]!.shared).toBeUndefined();
  });
});

describe('A378 Oberfläche, Hilfe, Datenschutz', () => {
  it('„Teilen …“ im Kachel-Menü nur, wo es geht; „Mehrere Kacheln teilen“ im Menü', () => {
    expect(tileMenu).toMatch(/canShare\(props\.state, tile\) && <button[^>]*onClick=\{props\.onShare\}/);
    expect(menu).toMatch(/go\('shares'\)}><Icon name="share" size=\{18\} \/> <span>Mehrere Kacheln teilen/);
    expect(app).toMatch(/<ReceiveSheet /); expect(app).toMatch(/useReceived\(\)/);
  });
  it('Dateien nur über out.ts (Gast: Rückfrage), Satz zum Datenschutz immer sichtbar, kein Speicher', () => {
    expect(shareUi).toMatch(/import \{ shareOrDownload \} from '\.\/out'/);
    expect(shareUi).not.toMatch(/workspace\/fileOut/);
    expect(shareUi).toMatch(/S\.SHARE_NOTE : S\.SHARE_NOTE_MANY/);
    expect(shareSrc).not.toMatch(/localStorage|indexedDB/);
    expect(main).toMatch(/!location\.hash\.startsWith\('#kachel='\)/);
    expect(privacy).toMatch(/<h3>Kacheln teilen \(freiwillig\)<\/h3>/);
  });
  it('Empfang: nie von selbst – Übernehmen nur auf Antippen, Gast-Weg vorhanden', () => {
    const r = shareUi.slice(shareUi.indexOf('export function ReceiveSheet'));
    expect(r.slice(0, r.indexOf('return ('))).not.toMatch(/useEffect/);
    expect(r).toMatch(/onClick=\{take\}/); expect(r).toMatch(/Als Gast übernehmen/); expect(r).toMatch(/Nicht übernehmen/);
  });
  it('Hilfe kennt die neuen Fenster und Knöpfe', () => {
    for (const p of ['Kachel teilen', 'Kacheln teilen', 'Geteilte Kachel']) expect(G.PLACES[p]).toBeDefined();
    for (const id of ['ka-share', 'sh-link', 'sh-qr', 'sh-file', 'sh-give', 'sh-pick', 'rc-take', 'rc-clash', 'rc-guest', 'rc-no', 'mn-shares']) expect(G.TOPICS.some((t) => t.id === id)).toBe(true);
  });
});

import { UNITS, canShare as partOk } from './units';
import { cropOf } from '../ui/scan';
import live from '../ui/LiveScan.tsx?raw';
import form from '../ui/FoodForm.tsx?raw';
describe('A378 Enrico 13:39: Packung und Live-Kamera', () => {
  it('„Packung“ für Getränke und Essen, mit Anteilen; große Packungen von Open Food Facts als Packung', () => {
    expect(UNITS.pk!.one).toBe('Packung'); expect(UNITS.pk!.many).toBe('Packungen'); expect(partOk('pk')).toBe(true);
    expect(form).toMatch(/trinken: \['gl', 'ta', 'be', 'fl', 'do', 'pk', 'dr', 'ml'\]/);
    expect(form).toMatch(/essen: \[[^\]]*'pk', 'g'\]/);
    expect(form).toMatch(/amount >= 750 \? 'pk'/);
  });
  it('Live: Ausschnitt um den Rahmen in voller Auflösung, Video mit autoPlay, Full-HD angefragt', () => {
    expect(cropOf(1920, 1080)).toEqual({ sx: 96, sy: 216, sw: 1728, sh: 648, w: 1600, h: 600 });
    expect(cropOf(720, 1280)).toEqual({ sx: 36, sy: 256, sw: 648, sh: 768, w: 648, h: 768 });
    expect(live).toMatch(/<video ref=\{video\} autoPlay playsInline muted/);
    expect(live).toMatch(/width: \{ ideal: 1920 \}/);
    expect(live).toMatch(/readFrame\(v, canvas, turn\+\+ % 2 === 0\)/);
  });
});
