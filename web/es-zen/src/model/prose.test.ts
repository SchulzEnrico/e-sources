import { describe, expect, it } from 'vitest';
import { parseProse } from './prose';

const CROISSANT = '• Laugencroissant mit Kürbis (Schanzenbäckerei, Hamburg): 530 kcal (2.219 kJ),\nKohlenhydrate 39,4 g (davon Zucker 2,8 g), Ballaststoffe 2,7 g, Eiweiß 15,7 g, Salz 1,3 g\n(Fettangabe auf der Seite wirkt mit 234,1 g als Tippfehler; real liegen Laugencroissants eher\nbei ca. 20–25 g).';
describe('Nährwerte aus Fließtext', () => {
  it('liest den Screenshot von Enrico (17.12.)', () => {
    const p = parseProse([CROISSANT, CROISSANT])!;
    expect(p.values).toEqual({ kcal: { v: 530 }, kh: { v: 39.4 }, zucker: { v: 2.8 }, ballast: { v: 2.7 }, eiweiss: { v: 15.7 }, salz: { v: 1.3 } });
    expect(p).toMatchObject({ check: [], name: 'Laugencroissant mit Kürbis', fat: 34 });
    expect(p.per).toBeUndefined();
  });
  it('erkennt, wofür die Werte gelten', () => {
    const t = (x: string) => parseProse([`Nährwerte ${x}: 250 kcal, Fett 10 g, davon gesättigte Fettsäuren <0,5 g, Kohlenhydrate 30 g, Eiweiß 8 g`])!;
    expect(t('je 100 g').per).toBe('100');
    expect(t('je 100 ml')).toMatchObject({ per: '100', base: 'ml' });
    expect(t('pro Stück').per).toBe('portion');
    expect(t('je 100 g').values.gesf).toEqual({ v: 0.5, lt: true });
    expect(t('je 100 g').name).toBeUndefined();
  });
  it('Zahl vor dem Namen, umgebrochen zwischen Name und Zahl', () => {
    expect(parseProse(['Enthält 12 g Fett, 30,5 g Kohlenhydrate und 9 g\nEiweiß. Salz 1 g, Zucker 2 g.'])!.values).toMatchObject({ fett: { v: 12 }, kh: { v: 30.5 }, eiweiss: { v: 9 } });
  });
  it('eine gewöhnliche Tabelle ist kein Fließtext', () => {
    expect(parseProse(['Energie 2165 kJ / 521 kcal\nFett 30 g\ndavon gesättigte Fettsäuren 12 g\nKohlenhydrate 50 g\ndavon Zucker 20 g\nEiweiß 8 g\nSalz 0,5 g'])).toBeNull();
  });
});
