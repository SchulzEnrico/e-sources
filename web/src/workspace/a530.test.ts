import { describe, expect, it } from 'vitest';
import { calcOf } from './calc';
import { datesOf } from './dates';
import { percentOf } from './percent';
import { titleSays } from './searchRank';
import { timesOf } from './times';
import { unitsOf } from './units';

const de = (q: string) => percentOf(q, 'de');
const en = (q: string) => percentOf(q, 'en');

describe('A530 F-111: Prozentfragen im Suchfeld', () => {
  it('Anteil', () => {
    expect(de('19 % von 240')).toMatchObject({ sum: '19 % von 240', shown: '45,6', copy: '45,6' });
    expect(de('19% von 1.240,50 €')).toMatchObject({ sum: '19 % von 1.240,5 €', shown: '235,70 €', copy: '235,70' });
    expect(de('7,5 Prozent von 12000')).toMatchObject({ shown: '900', copy: '900' });
    expect(de('was sind 10 % von 50?')).toMatchObject({ shown: '5' });
    expect(en('19% of 1,240.50')).toMatchObject({ shown: '235.695' });
  });

  it('umgekehrt: wie viel Prozent', () => {
    expect(de('45 von 180 in %')).toMatchObject({ sum: '45 von 180', shown: '25 %', copy: '25' });
    expect(de('45/180 in Prozent')).toMatchObject({ shown: '25 %' });
    expect(de('wie viel Prozent sind 1 von 3?')).toMatchObject({ shown: '33,33 %', copy: '33,33' });
    expect(en('45 of 180 as a percentage')).toMatchObject({ shown: '25 %' });
    expect(de('45 von 0 in %')).toBeNull();
  });

  it('Veränderung', () => {
    expect(de('von 200 auf 250')).toMatchObject({ sum: 'von 200 auf 250', shown: '+25 %, Unterschied +50', copy: '25' });
    expect(de('250 € auf 200 € in %')).toMatchObject({ shown: '−20 %, Unterschied −50,00 €', copy: '-20' });
    expect(de('von 5 auf 5')).toMatchObject({ shown: '0 %, Unterschied 0' });
    expect(de('von 0 auf 5')).toBeNull();
    expect(en('from 200 to 250 in %')).toMatchObject({ shown: '+25 %, difference +50' });
  });

  it('Steuer: heraus und dazu', () => {
    expect(de('238 inkl. 19 %')).toMatchObject({ sum: '238 inkl. 19 %', shown: '200 ohne die 19 % (38)', copy: '200' });
    expect(de('100 € brutto 19 %')).toMatchObject({ shown: '84,03 € ohne die 19 % (15,97 €)', copy: '84,03' });
    expect(de('200 zzgl. 19 % MwSt.')).toMatchObject({ sum: '200 zzgl. 19 %', shown: '238 mit den 19 % (38)', copy: '238' });
    expect(de('49,99 € netto 7 %')).toMatchObject({ shown: '53,49 € mit den 7 % (3,50 €)' });
    expect(en('238 incl. 19%')).toMatchObject({ shown: '200 without the 19 % (38)' });
  });

  it('„=“ davor stellt das Ergebnis nach oben', () => {
    expect(de('=19 % von 240')?.forced).toBe(true);
    expect(de('19 % von 240')?.forced).toBe(false);
  });

  it('gewöhnliche Suchen bleiben Suchen', () => {
    for (const q of ['', '%', '19 %', '3 von 5', '45 von 180', '10 Jobs in Berlin', 'Rabatt von 10 %', '100 % Hamburg', 'von Hamburg auf Sylt', '238 inkl. MwSt.', '1.2.3 von 5 in %', '19 % von', 'von 8 bis 9']) expect(de(q), q).toBeNull();
    for (const q of ['3 of 5', 'from 8 to 9', '200 to 250']) expect(en(q), q).toBeNull();
  });

  it('nimmt den anderen Bausteinen nichts weg und umgekehrt', () => {
    for (const q of ['200+19%', '200 * 19 %', '12,5*4', '180 lb in kg', '8:15 bis 16:40 - 30 min', 'KW 3', 'heute + 14 Tage', 'bis 29.01.']) expect(de(q), q).toBeNull();
    for (const q of ['19 % von 240', '45 von 180 in %', '45/180 in %', 'von 200 auf 250', '20 auf 25 in %', '238 inkl. 19 %', '200 zzgl. 19 %'])
      expect([datesOf(q, 'de', '2026-12-26'), timesOf(q, 'de', 480), calcOf(q, 'de'), unitsOf(q, 'de')], q).toEqual([null, null, null, null]);
    expect(timesOf('200 to 250 in %', 'en', 480)).toBeNull();
  });
});

describe('A530 F-111: Was einem Rechenergebnis vorgeht', () => {
  it('nur ein Titel, in dem die Eingabe genau so steht', () => {
    for (const [q, t] of [['1/2', '1/2'], ['KW 3', 'Planung kw 3'], ['KW 3', 'KW 3: Termine'], ['20+5', 'Regel (20+5)']]) expect(titleSays(q, t), `${q} in ${t}`).toBe(true);
    for (const [q, t] of [['KW 3', 'KW 31'], ['KW 3', 'Rückwärts denken in 3 Schritten'], ['1/2', '11/2026'], ['', 'KW 3'], ['KW 3', '']]) expect(titleSays(q, t), `${q} in ${t}`).toBe(false);
  });
});
