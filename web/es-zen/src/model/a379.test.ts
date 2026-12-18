/** A379: Kachel austauschen, Einheit und Menge vom letzten Mal (Enrico 18.12. 13:55 und 13:59) */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import app from '../App.tsx?raw';
import adds from '../ui/AddsEdit.tsx?raw';
import entrySheet from '../ui/EntrySheet.tsx?raw';
import menu from '../ui/TileMenu.tsx?raw';

const food = (id: string, name: string, x: Partial<D.Food> = {}): D.Food => ({ id, name, cat: 'trinken', base: 'ml', created: 1, ...x });
const entry = (x: Partial<D.Entry>): D.Entry => ({ id: D.newId(), day: '2026-12-18', cat: 'trinken', name: 'Hafermilch', unit: 'ta', amount: 1, time: '', created: 1, ...x });
function setup() {
  let s = D.addProfile(D.EMPTY, 'Test', { kenn: { color: 2 }, accent: '#64a970' }); const pid = s.active!;
  s = D.putFood(s, food('alt', 'Hafermilch Alt', { portion: { unit: 'pk', amount: 1000 } }));
  s = D.putFood(s, food('neu', 'Hafermilch Neu', { portion: { unit: 'pk', amount: 1000 } }));
  s = D.addTile(s, pid, { id: 't1', cat: 'trinken', name: 'Kaffee', units: ['ta', 'ml'], ref: 'kaffee' });
  s = D.addTile(s, pid, { id: 't2', cat: 'trinken', name: 'Hafermilch', units: ['gl', 'ta', 'ml'], ref: 'hafermilch', per: { ta: 180 } });
  s = D.addTile(s, pid, { id: 't3', cat: 'trinken', name: 'Hafermilch Neu', units: ['pk', 'ml'], ref: 'neu' });
  return { s, pid };
}
const prof = (s: D.State) => D.activeProfile(s)!;

describe('A379 Kachel austauschen', () => {
  it('Kachel aus der Liste bekommt das eigene Produkt – an derselben Stelle, die doppelte Kachel geht weg', () => {
    const { s, pid } = setup();
    const t = D.swapTile(s, pid, 't2', s.foods.find((f) => f.id === 'neu')!);
    const tiles = prof(t).tiles;
    expect(tiles.map((x) => x.id)).toEqual(['t1', 't2']);
    expect(tiles[1]).toMatchObject({ name: 'Hafermilch Neu', ref: 'neu', units: ['pk', 'ml'], was: ['hafermilch'] });
    expect(tiles[1]!.per).toBeUndefined(); // die Tassengröße der Liste gilt nicht für die neue Sorte
  });
  it('mehrfach austauschen merkt die früheren Sorten, ohne die aktuelle', () => {
    const { s, pid } = setup();
    let t = D.swapTile(s, pid, 't2', s.foods.find((f) => f.id === 'alt')!);
    t = D.swapTile(t, pid, 't2', t.foods.find((f) => f.id === 'neu')!);
    expect(prof(t).tiles.find((x) => x.id === 't2')!.was).toEqual(['alt', 'hafermilch']);
    t = D.swapTile(t, pid, 't2', t.foods.find((f) => f.id === 'alt')!);
    expect(prof(t).tiles.find((x) => x.id === 't2')!.was).toEqual(['neu', 'hafermilch']);
  });
  it('alte Einträge bleiben unverändert', () => {
    const { s, pid } = setup();
    let t = D.putEntry(s, pid, entry({ id: 'e1', ref: 'hafermilch', unit: 'ml', amount: 200 }));
    t = D.swapTile(t, pid, 't2', t.foods.find((f) => f.id === 'neu')!);
    expect(prof(t).entries[0]).toMatchObject({ name: 'Hafermilch', ref: 'hafermilch', unit: 'ml', amount: 200 });
  });
});

describe('A379 Einheit und Menge vom letzten Mal', () => {
  it('über die Kennung, auch nach dem Umbenennen', () => {
    const { s, pid } = setup();
    const t = D.putEntry(s, pid, entry({ name: 'Hafermilch Neu', ref: 'neu', unit: 'ml', amount: 250, created: 5 }));
    expect(D.lastOf(prof(t), { name: 'Haferdrink Bio', cat: 'trinken', ref: 'neu' })).toMatchObject({ unit: 'ml', amount: 250 });
  });
  it('nach dem Austauschen über die frühere Sorte (`was`)', () => {
    const { s, pid } = setup();
    let t = D.putEntry(s, pid, entry({ ref: 'hafermilch', unit: 'ml', amount: 300, created: 5 }));
    t = D.swapTile(t, pid, 't2', t.foods.find((f) => f.id === 'neu')!);
    expect(D.lastOf(prof(t), prof(t).tiles.find((x) => x.id === 't2')!)).toMatchObject({ unit: 'ml', amount: 300 });
  });
  it('neuere Einträge gehen vor, fremde Kennungen mit gleichem Namen zählen nicht', () => {
    const { s, pid } = setup();
    let t = D.putEntry(s, pid, entry({ ref: 'neu', unit: 'ml', amount: 200, created: 5 }));
    t = D.putEntry(t, pid, entry({ ref: 'neu', unit: 'pk', amount: 1, created: 9 }));
    t = D.putEntry(t, pid, entry({ name: 'Hafermilch Neu', ref: 'anderes', unit: 'gl', amount: 3, created: 12 }));
    expect(D.lastOf(prof(t), { name: 'Hafermilch Neu', cat: 'trinken', ref: 'neu' })).toMatchObject({ unit: 'pk', amount: 1 });
  });
  it('alte Einträge ohne Kennung zählen weiter über den Namen', () => {
    const { s, pid } = setup();
    const t = D.putEntry(s, pid, entry({ name: 'Brot', cat: 'essen', unit: 'sc', amount: 2 }));
    expect(D.lastOf(prof(t), { name: 'Brot', cat: 'essen', ref: 'brot' })!.amount).toBe(2);
  });
  it('„Dazu“ und Zutaten: letzte Menge mit Einheit bzw. Anteil', () => {
    const { s, pid } = setup();
    let t = D.putEntry(s, pid, entry({ name: 'Kaffee', ref: 'kaffee', adds: [{ name: 'Hafermilch Neu', ref: 'neu', unit: 'ml', amount: 40 }], created: 3 }));
    expect(D.lastAdd(prof(t), 'neu')).toMatchObject({ unit: 'ml', amount: 40 });
    t = D.putEntry(t, pid, entry({ name: 'Müsli', cat: 'essen', ref: 'm', dish: { parts: [{ name: 'Hafermilch Neu', ref: 'neu', unit: 'ml', amount: 150 }], makes: 1 }, created: 8 }));
    expect(D.lastAdd(prof(t), 'neu')).toMatchObject({ amount: 150 });
    expect(D.lastAdd(prof(t), 'gibtsnicht')).toBeNull();
  });
  it('Oberfläche nutzt beides, das Kachel-Menü bietet Austauschen', () => {
    expect(entrySheet).toMatch(/D\.lastOf\(profile, tile\)/);
    expect(adds).toMatch(/D\.lastAdd\(me, o\.ref\)/);
    expect(menu).toMatch(/Austauschen – andere Sorte/);
    expect(app).toMatch(/kind === 'swap' && <SwapSheet/);
  });
});
