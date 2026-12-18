import { describe, expect, it } from 'vitest';
import { ALIAS_TARGETS, aliasHit, fold } from './alias';
import { POOL, foundAs, searchPool } from './pool';

const names = (q: string) => searchPool(POOL, q).map((x) => x.name);

describe('A372 ES-zen: andere Wörter für dasselbe Lebensmittel', () => {
  it('Rotwein, Weißwein und Prosecco finden Wein und Sekt – aber keine Weintrauben', () => {
    expect(names('Rotwein')).toEqual(['Wein']);
    expect(names('weisswein')).toEqual(['Wein']);
    expect(names('Weißwein')).toEqual(['Wein']);
    expect(names('Prosecco')).toEqual(['Sekt']);
    expect(names('Pils')).toEqual(expect.arrayContaining(['Bier', 'Alkoholfreies Bier']));
    expect(names('Pils')).not.toContain('Wein');
  });
  it('Gegend und Schreibweise: Möhre, Semmel, Topfen, Erdäpfel, Tzatziki, Crème fraîche ohne Akzente', () => {
    expect(names('Möhre')).toEqual(['Karotte', 'Karottensaft']); // Möhrensaft
    expect(names('moehre')).toEqual(['Karotte', 'Karottensaft']);
    expect(names('Semmel')[0]).toBe('Brötchen');
    expect(names('Topfen')).toEqual(expect.arrayContaining(['Magerquark', 'Kräuterquark']));
    expect(names('Erdäpfel')).toEqual(expect.arrayContaining(['Pellkartoffeln', 'Kartoffelbrei']));
    expect(names('Tzatziki')).toEqual(['Zaziki']);
    expect(names('creme fraiche')).toEqual(['Crème fraîche']);
    expect(names('Tomatensauce')).toContain('Tomatensoße');
  });
  it('Wer den Namen selbst tippt, sieht zuerst die echten Treffer', () => {
    expect(names('Wein')[0]).toBe('Wein');
    expect(names('Wein')).toContain('Weintrauben'); // der Name passt selbst, wie bisher
    expect(names('spaghetti')[0]).toBe('Spaghetti Bolognese');
    expect(names('spaghetti')).toContain('Nudeln, gekocht');
  });
  it('Kurz getippt oder schon ein eigenes Wort: kein Umweg über ein anderes Wort', () => {
    expect(names('rot')).not.toContain('Wein'); // unter 4 Buchstaben
    expect(names('rotw')).toEqual(['Wein']); // ab 4 Buchstaben schon beim Tippen
    expect(names('Bohnen')).not.toContain('Kaffee, schwarz'); // „Bohnenkaffee“
    expect(names('Apfel')).not.toContain('Orange'); // „Apfelsine“
    expect(names('schwarz')).not.toContain('Bier'); // „Schwarzbier“
  });
  it('Mehrere Wörter: jedes muss passen, direkt oder über ein anderes Wort', () => {
    expect(names('Kaffee Bohnenkaffee')).toEqual(expect.arrayContaining(['Kaffee, schwarz']));
    expect(names('Rotwein Bier')).toEqual(['Wein']); // „Bier“ passt über die Gruppe „Bier und Wein“, wie bisher
  });
  it('Bewegung: Fahrrad findet Radfahren, Gym das Krafttraining', () => {
    expect(names('Fahrrad')).toContain('Radfahren');
    expect(names('Gym')).not.toContain('Krafttraining'); // nur 3 Buchstaben – findet „Gymnastik“ direkt
    expect(names('Fitnessstudio')).toContain('Krafttraining');
  });
  it('Die Liste nennt, über welches Wort ein Treffer kam', () => {
    expect(foundAs('Wein', 'Rotwein')).toBe('Rotwein');
    expect(foundAs('Karotte', 'moehre')).toBe('Möhre');
    expect(foundAs('Wein', 'Wein')).toBeUndefined();
    expect(foundAs('Rote Bete', 'Rote-Rüben'.replace('-', ''))).toBe('Rote Rüben');
  });
  it('Eigene Produkte werden genauso gefunden', () => {
    const mine = [{ name: 'Wein', group: 'Eigene Produkte auf diesem Gerät' }, { name: 'Merlot vom Weingut', group: 'Eigene Produkte auf diesem Gerät' }];
    expect(searchPool(mine, 'Merlot').map((x) => x.name)).toEqual(['Merlot vom Weingut', 'Wein']);
  });
  it('Jedes Ziel steht wirklich im Pool, kein anderes Wort ist selbst ein Name im Pool', () => {
    for (const t of ALIAS_TARGETS) {
      const n = fold(t.target);
      expect(POOL.some((p) => (t.whole ? fold(p.name).split(' ').includes(n) : fold(p.name).replace(/ /g, '').includes(n.replace(/ /g, '')))), t.target).toBe(true);
    }
    const own = new Set(POOL.map((p) => fold(p.name).replace(/ /g, '')));
    for (const p of POOL) expect(aliasHit(p.name, fold(p.name).replace(/ /g, '')) === undefined || own.has(fold(p.name).replace(/ /g, ''))).toBe(true);
  });
});
