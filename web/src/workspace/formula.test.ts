import { describe, expect, it } from 'vitest';
import * as F from './formula';
import type { FCell } from './formula';

/** V193 (F-148 D3, W25): Formeln übersetzen und neu rechnen. */
describe('V193 Formeln deutsch ↔︎ Datei', () => {
  it('Funktionsnamen, Trenner, Dezimalkomma, WAHR/FALSCH', () => {
    expect(F.toFileFormula('SUMME(A1:A3;2,5)')).toBe('SUM(A1:A3,2.5)');
    expect(F.toFileFormula('wenn(B2>=1000;"groß; teuer";FALSCH)')).toBe('IF(B2>=1000,"groß; teuer",FALSE)');
    expect(F.toFileFormula("RUNDEN('Blatt 2'!C4*19%;2)")).toBe("ROUND('Blatt 2'!C4*19%,2)");
    expect(F.toDeFormula('AVERAGE(Tabelle1!$B$2:B9,0.5)')).toBe('MITTELWERT(Tabelle1!$B$2:B9;0,5)');
    expect(F.toDeFormula('IFERROR(A1/B1,TRUE)')).toBe('WENNFEHLER(A1/B1;WAHR)');
    // Unbekanntes bleibt stehen, Text in Anführungszeichen unverändert
    expect(F.toFileFormula('GIBTSNICHT(A1;B:B;C:C)')).toBe('GIBTSNICHT(A1,B:B,C:C)');
    expect(F.toDeFormula('"1.5"&A1')).toBe('"1.5"&A1');
  });
  it('hin und zurück ergibt dasselbe', () => {
    for (const de of ['SUMME(A1:B2)*2', 'WENN(UND(A1>0;B1<>"");A1/B1;0)', 'ANZAHL2(A:A)-1', "MAX('Q1 2026'!D2:D40)"]) expect(F.toDeFormula(F.toFileFormula(de))).toBe(de);
  });
});

describe('V193 Formeln rechnen', () => {
  const book = (sheets: Record<string, FCell>[], names = sheets.map((_, i) => `Tabelle${i + 1}`)) => F.recalc(names, (i) => sheets[i]);
  const v = (n: number | string | boolean | null) => ({ v: n });

  it('Grundrechenarten, Vorrang, Prozent, Potenz, Text verbinden', () => {
    const r = book([{ A1: v(10), A2: v(4), B1: { f: 'A1+A2*2' }, B2: { f: '(A1+A2)/2' }, B3: { f: '-2^2' }, B4: { f: 'A1*19%' }, B5: { f: '"Summe: "&A1/4' }, B6: { f: 'A1/0' } }]);
    expect(r.get('0!B1')).toBe(18);
    expect(r.get('0!B2')).toBe(7);
    expect(r.get('0!B3')).toBe(4);
    expect(Math.abs((r.get('0!B4') as number) - 1.9) < 1e-12).toBe(true);
    expect(r.get('0!B5')).toBe('Summe: 2,5');
    expect(r.get('0!B6')).toEqual({ err: '#DIV/0!' });
  });

  it('SUMME, MITTELWERT, MIN, MAX, ANZAHL, ANZAHL2 über Bereiche (Text zählt nicht mit)', () => {
    const s = { A1: v(1), A2: v(2), A3: v('x'), A4: v(3), A5: v(true) };
    const r = book([{ ...s, C1: { f: 'SUM(A1:A5)' }, C2: { f: 'AVERAGE(A1:A5)' }, C3: { f: 'MIN(A1:A5)' }, C4: { f: 'MAX(A:A)' }, C5: { f: 'COUNT(A1:A5)' }, C6: { f: 'COUNTA(A1:A6)' }, C7: { f: 'SUM(A1,TRUE,"2")' }, C8: { f: 'AVERAGE(D1:D3)' } }]);
    expect([r.get('0!C1'), r.get('0!C2'), r.get('0!C3'), r.get('0!C4'), r.get('0!C5'), r.get('0!C6'), r.get('0!C7')]).toEqual([6, 2, 1, 3, 3, 5, 4]);
    expect(r.get('0!C8')).toEqual({ err: '#DIV/0!' });
  });

  it('WENN, UND, ODER, NICHT, WENNFEHLER, Vergleich ohne Groß/klein', () => {
    const r = book([{ A1: v(1200), A2: v('ja'), B1: { f: 'IF(A1>=1000,"groß","klein")' }, B2: { f: 'IF(AND(A1>0,A2="JA"),1,0)' }, B3: { f: 'OR(A1<0,NOT(A2="nein"))' }, B4: { f: 'IFERROR(A1/0,"–")' }, B5: { f: 'IF(A1<0,1)' } }]);
    expect([r.get('0!B1'), r.get('0!B2'), r.get('0!B3'), r.get('0!B4'), r.get('0!B5')]).toEqual(['groß', 1, true, '–', false]);
  });

  it('RUNDEN wie Excel (halbe Stellen von null weg), AUFRUNDEN, ABRUNDEN', () => {
    const r = book([{ A1: v(2.675), A2: v(-2.5), B1: { f: 'ROUND(A1,2)' }, B2: { f: 'ROUND(A2,0)' }, B3: { f: 'ROUNDUP(1.21,1)' }, B4: { f: 'ROUNDDOWN(-1.29,1)' }, B5: { f: 'ROUND(1234.5,-2)' } }]);
    expect([r.get('0!B1'), r.get('0!B2'), r.get('0!B3'), r.get('0!B4'), r.get('0!B5')]).toEqual([2.68, -3, 1.3, -1.2, 1200]);
  });

  it('Ketten, andere Blätter, Zirkelbezug, unbekannte Funktion, falscher Blattname', () => {
    const r = book(
      [
        { A1: v(5), A2: { f: 'A1*2' }, A3: { f: 'A2+1' }, Z1: { f: 'Z2' }, Z2: { f: 'Z1' }, X1: { f: 'FORECAST(A1,B:B,C:C)' }, X2: { f: 'Nirgends!A1' } },
        { B1: { f: "'Mein Blatt'!A3*10" }, B2: { f: "SUM('mein blatt'!A1:A3)" } },
      ],
      ['Mein Blatt', 'Auswertung'],
    );
    expect(r.get('0!A3')).toBe(11);
    expect(r.get('1!B1')).toBe(110);
    expect(r.get('1!B2')).toBe(26);
    expect(r.get('0!Z1')).toEqual({ err: '#ZIRKEL!' });
    expect(r.get('0!X1')).toEqual({ err: '#NAME?' });
    expect(r.get('0!X2')).toEqual({ err: '#REF!' });
    expect(F.canCalc('SUM(A1:A3)*2')).toBe(true);
    expect(F.canCalc('FORECAST(A1,B:B,C:C)')).toBe(false);
    expect(F.canCalc('SUM(A1')).toBe(false);
  });

  it('Text-Zahlen und leere Zellen in Rechnungen', () => {
    const r = book([{ A1: v('12,5'), B1: { f: 'A1*2' }, B2: { f: 'C9+1' }, B3: { f: 'A9="")' }, B4: { f: '"a"+1' } }]);
    expect(r.get('0!B1')).toBe(25);
    expect(r.get('0!B2')).toBe(1);
    expect(r.get('0!B3')).toEqual({ err: '#NAME?' });
    expect(r.get('0!B4')).toEqual({ err: '#VALUE!' });
    expect(F.numText(0.1 + 0.2)).toBe('0,3');
    expect(F.errDe('#VALUE!')).toBe('#WERT!');
  });

  it('Gemeinsame Formeln: relative Bezüge verschieben, $ bleibt', () => {
    expect(F.shiftFormula('A1*$B$1+SUM(C1:C3)', 2, 1)).toBe('B3*$B$1+SUM(D3:D5)');
    expect(F.shiftFormula("'Blatt 2'!A$1+$A2", 1, 1)).toBe("'Blatt 2'!B$1+$A3");
    expect(F.shiftFormula('A1', -1, 0)).toBe('#REF!');
  });
});

/** V204 (F-148 D3 erweitert): Nachschlagen, Bedingungen, Text, Datum. */
describe('V204 weitere Funktionen', () => {
  const v = (n: number | string | boolean | null) => ({ v: n });
  const now = new Date(2026, 10, 30, 12, 0, 0); // Mo 30.11.2026, 12:00
  const fmt = (n: number, code: string) => `${n}|${code}`;
  const calc = (cells: Record<string, FCell>, f: string) => F.recalc(['Tabelle1'], () => ({ ...cells, Z99: { f } }), { now, fmt }).get('0!Z99');
  const table = {
    A1: v('Nr'), B1: v('Name'), C1: v('Preis'),
    A2: v(10), B2: v('Apfel'), C2: v(1.5),
    A3: v(20), B3: v('Birne'), C3: v(2),
    A4: v(30), B4: v('Banane'), C4: v(0.8),
  };

  it('deutsche Namen mit Umlauten werden übersetzt', () => {
    expect(F.toFileFormula('ZÄHLENWENN(B:B;"B*")+LÄNGE(A1)')).toBe('COUNTIF(B:B,"B*")+LEN(A1)');
    expect(F.toDeFormula('SUMIFS(C2:C4,A2:A4,">=20")')).toBe('SUMMEWENNS(C2:C4;A2:A4;">=20")');
    expect(F.toDeFormula('NETWORKDAYS(A1,A2)')).toBe('NETTOARBEITSTAGE(A1;A2)');
    expect(F.canCalc('VLOOKUP(A1,B:C,2,0)')).toBe(true);
  });

  it('SVERWEIS, WVERWEIS, VERGLEICH, INDEX', () => {
    expect(calc(table, 'VLOOKUP(20,A2:C4,2,FALSE)')).toBe('Birne');
    expect(calc(table, 'VLOOKUP(25,A2:C4,3)')).toBe(2); // ungefähr: größter Wert ≤ 25
    expect(calc(table, 'VLOOKUP(5,A2:C4,3)')).toEqual({ err: '#N/A' });
    expect(calc(table, 'VLOOKUP("birne",B2:C4,2,0)')).toBe(2);
    expect(calc(table, 'VLOOKUP("Ban*",B2:C4,2,0)')).toBe(0.8);
    expect(calc(table, 'VLOOKUP(10,A2:C4,4,0)')).toEqual({ err: '#REF!' });
    expect(calc(table, 'HLOOKUP("Preis",A1:C4,3,0)')).toBe(2);
    expect(calc(table, 'MATCH("Banane",B1:B4,0)')).toBe(4);
    expect(calc(table, 'MATCH(25,A2:A4)')).toBe(2);
    expect(calc(table, 'INDEX(A1:C4,3,2)')).toBe('Birne');
    expect(calc(table, 'INDEX(C2:C4,MATCH("Apfel",B2:B4,0))')).toBe(1.5);
    expect(calc(table, 'INDEX(A1:C1,2)')).toBe('Name');
    expect(calc(table, 'INDEX(A1:C4,9,1)')).toEqual({ err: '#REF!' });
  });

  it('SUMMEWENN, ZÄHLENWENN, MITTELWERTWENN und die S-Formen', () => {
    expect(calc(table, 'SUMIF(A2:A4,">=20",C2:C4)')).toBeCloseTo(2.8);
    expect(calc(table, 'COUNTIF(B2:B4,"B*")')).toBe(2);
    expect(calc(table, 'COUNTIF(B2:B4,"<>Apfel")')).toBe(2);
    expect(calc(table, 'COUNTIF(A1:A4,20)')).toBe(1);
    expect(calc(table, 'COUNTIF(A1:C5,"")')).toBe(3); // Zeile 5 leer
    expect(calc(table, 'AVERAGEIF(B2:B4,"B*",C2:C4)')).toBeCloseTo(1.4);
    expect(calc(table, 'SUMIFS(C2:C4,A2:A4,">10",B2:B4,"B*")')).toBeCloseTo(2.8);
    expect(calc(table, 'COUNTIFS(A2:A4,">10",C2:C4,"<1")')).toBe(1);
    expect(calc(table, 'AVERAGEIFS(C2:C4,A2:A4,">100")')).toEqual({ err: '#DIV/0!' });
    expect(calc(table, 'SUMIFS(C2:C4,A2:A3,">1")')).toEqual({ err: '#VALUE!' });
    expect(calc(table, 'COUNTBLANK(A1:C5)')).toBe(3);
    const t = F.critTest('>=1,5');
    expect([t(1.5), t(1), t('x')]).toEqual([true, false, false]);
  });

  it('Mathematik: SUMMENPRODUKT, PRODUKT, MEDIAN, KGRÖSSTE, KKLEINSTE, GANZZAHL, REST, POTENZ, WURZEL', () => {
    expect(calc(table, 'SUMPRODUCT(A2:A4,C2:C4)')).toBeCloseTo(79);
    expect(calc(table, 'PRODUCT(A2:A3,2)')).toBe(400);
    expect(calc(table, 'MEDIAN(C2:C4)')).toBe(1.5);
    expect(calc(table, 'MEDIAN(A2:A4,40)')).toBe(25);
    expect(calc(table, 'LARGE(A2:A4,1)')).toBe(30);
    expect(calc(table, 'SMALL(A2:A4,2)')).toBe(20);
    expect(calc(table, 'SMALL(A2:A4,4)')).toEqual({ err: '#NUM!' });
    expect([calc({}, 'INT(-2.5)'), calc({}, 'MOD(-7,3)'), calc({}, 'POWER(2,10)'), calc({}, 'SQRT(16)')]).toEqual([-3, 2, 1024, 4]);
    expect(calc({}, 'MOD(1,0)')).toEqual({ err: '#DIV/0!' });
    expect(calc({}, 'SQRT(-1)')).toEqual({ err: '#NUM!' });
  });

  it('Text: VERKETTEN, LINKS, RECHTS, TEIL, LÄNGE, GROSS, KLEIN, GLÄTTEN, WECHSELN, TEXT', () => {
    expect(calc(table, 'CONCATENATE(B2," kostet ",C2)')).toBe('Apfel kostet 1,5');
    expect([calc(table, 'LEFT(B3,2)'), calc(table, 'RIGHT(B3)'), calc(table, 'MID(B4,2,3)'), calc(table, 'LEN(B4)')]).toEqual(['Bi', 'e', 'ana', 6]);
    expect([calc({}, 'UPPER("straße")'), calc({}, 'LOWER("ÄRGER")'), calc({}, 'TRIM("  a   b ")')]).toEqual(['STRASSE', 'ärger', 'a b']);
    expect(calc({}, 'SUBSTITUTE("a-b-c","-","/")')).toBe('a/b/c');
    expect(calc({}, 'SUBSTITUTE("a-b-c","-","/",2)')).toBe('a-b/c');
    expect(calc(table, 'TEXT(C2,"0,00")')).toBe('1.5|0.00');
    expect(calc(table, 'TEXT(C2,"#,##0.00")')).toBe('1.5|#,##0.00');
    expect(F.textFormatCode('TT.MM.JJJJ')).toBe('dd.mm.yyyy');
    expect(F.textFormatCode('#.##0,00 "€"')).toBe('#,##0.00 "€"');
    expect([calc(table, 'ISBLANK(D1)'), calc(table, 'ISNUMBER(A2)'), calc(table, 'ISTEXT(A2)'), calc({}, 'ISERROR(1/0)')]).toEqual([true, true, false, true]);
  });

  it('Datum: HEUTE, JETZT, DATUM, JAHR, MONAT, TAG, WOCHENTAG, EDATUM, MONATSENDE', () => {
    const today = 46356; // 30.11.2026
    expect(calc({}, 'TODAY()')).toBe(today);
    expect(calc({}, 'NOW()')).toBe(today + 0.5);
    expect(calc({}, 'DATE(2026,11,30)')).toBe(today);
    expect(calc({}, 'DATE(2026,13,1)')).toBe(calc({}, 'DATE(2027,1,1)'));
    expect(calc({}, 'DATE(1900,3,1)')).toBe(61);
    expect([calc({}, 'YEAR(46356)'), calc({}, 'MONTH(46356)'), calc({}, 'DAY(46356)')]).toEqual([2026, 11, 30]);
    expect([calc({}, 'WEEKDAY(46356)'), calc({}, 'WEEKDAY(46356,2)'), calc({}, 'WEEKDAY(46356,3)')]).toEqual([2, 1, 0]);
    expect(calc({}, 'EDATE(DATE(2026,1,31),1)')).toBe(calc({}, 'DATE(2026,2,28)'));
    expect(calc({}, 'EOMONTH(DATE(2026,11,15),0)')).toBe(today);
    expect(calc({}, 'EOMONTH(DATE(2026,11,15),-1)')).toBe(calc({}, 'DATE(2026,10,31)'));
    expect(F.DATE_FUNCTIONS.includes('TODAY')).toBe(true);
  });

  it('NETTOARBEITSTAGE und ARBEITSTAG mit freien Tagen', () => {
    const free = { H1: { f: 'DATE(2026,12,25)' }, H2: { f: 'DATE(2026,12,24)' } };
    // Mo 30.11. – Fr 04.12.2026
    expect(calc({}, 'NETWORKDAYS(DATE(2026,11,30),DATE(2026,12,4))')).toBe(5);
    expect(calc({}, 'NETWORKDAYS(DATE(2026,12,4),DATE(2026,11,30))')).toBe(-5);
    expect(calc(free, 'NETWORKDAYS(DATE(2026,12,21),DATE(2026,12,27),H1:H2)')).toBe(3);
    expect(calc({}, 'WORKDAY(DATE(2026,12,4),1)')).toBe(calc({}, 'DATE(2026,12,7)'));
    expect(calc(free, 'WORKDAY(DATE(2026,12,23),2,H1:H2)')).toBe(calc({}, 'DATE(2026,12,29)'));
    expect(calc({}, 'WORKDAY(DATE(2026,12,7),-1)')).toBe(calc({}, 'DATE(2026,12,4)'));
  });
});

describe('V204 Zeit, Kalenderwoche, WAHL und Funktions-Bibliothek', () => {
  const v = (n: number | string | boolean | null) => ({ v: n });
  const calc = (cells: Record<string, FCell>, f: string) => F.recalc(['T'], () => ({ ...cells, Z99: { f } })).get('0!Z99');
  it('STUNDE, MINUTE, SEKUNDE, ZEIT, KALENDERWOCHE, ZEILEN, SPALTEN, WAHL, NV', () => {
    expect([calc({}, 'HOUR(0.75)'), calc({}, 'MINUTE(TIME(13,45,10))'), calc({}, 'SECOND(TIME(13,45,10))')]).toEqual([18, 45, 10]);
    expect(calc({}, 'WEEKNUM(DATE(2026,11,30),21)')).toBe(49);
    expect(calc({}, 'WEEKNUM(DATE(2027,1,1),21)')).toBe(53);
    expect(calc({}, 'WEEKNUM(DATE(2026,1,4))')).toBe(2); // So 04.01. beginnt Woche 2 (Typ 1)
    expect([calc({}, 'ROWS(A1:C4)'), calc({}, 'COLUMNS(A1:C4)')]).toEqual([4, 3]);
    expect(calc({}, 'CHOOSE(2,"a","b","c")')).toBe('b');
    expect(calc({}, 'ISNA(NA())')).toBe(true);
    expect(F.toFileFormula('KALENDERWOCHE(A1;21)+STABW(B:B)')).toBe('WEEKNUM(A1,21)+STDEV(B:B)');
  });
  it('Bibliothek: Bereiche als Zeilen, Fehler und Datum kommen zurück, eigene Funktionen gehen vor', () => {
    expect(F.canCalc('STDEV(A1:A3)')).toBe(false);
    const seen: unknown[] = [];
    F.registerFunctions({
      STDEV: (...a: unknown[]) => (seen.push(a), 2),
      LN: () => new Error('#NUM!'),
      DATEVALUE: () => new Date(2026, 10, 30),
      SUM: () => 999,
    });
    try {
      expect(F.canCalc('STDEV(A1:A3)')).toBe(true);
      expect(calc({ A1: v(1), A2: v(2), B1: v('x') }, 'STDEV(A1:B2,5)')).toBe(2);
      expect(seen[0]).toEqual([[[1, 'x'], [2, undefined]], 5]);
      expect(calc({}, 'LN(-1)')).toEqual({ err: '#NUM!' });
      expect(calc({}, 'DATEVALUE("30.11.2026")')).toBe(46356);
      expect(calc({ A1: v(1) }, 'SUM(A1)')).toBe(1);
    } finally {
      F.registerFunctions({});
    }
  });
});

/** V206 (F-148): Funktionen mit `_xlfn.` lesen, deutsch zeigen, mit Präfix zurückschreiben und rechnen. */
describe('V206 neuere Excel-Funktionen (_xlfn.)', () => {
  const v = (n: number | string | boolean | null) => ({ v: n });
  const calc = (cells: Record<string, FCell>, f: string) => F.recalc(['T'], () => ({ ...cells, Z99: { f } })).get('0!Z99');
  const t = {
    A1: v('Nr'), B1: v('Name'), C1: v('Preis'), D1: v('Gruppe'),
    A2: v(10), B2: v('Apfel'), C2: v(1.5), D2: v('Obst'),
    A3: v(20), B3: v('Birne'), C3: v(2), D3: v('Obst'),
    A4: v(30), B4: v('Möhre'), C4: v(0.8), D4: v('Gemüse'),
  };

  it('Präfix fällt in der Anzeige weg und kommt beim Speichern zurück', () => {
    expect(F.toDeFormula('_xlfn.IFS(A1>10,"groß",TRUE,"klein")')).toBe('WENNS(A1>10;"groß";WAHR;"klein")');
    expect(F.toDeFormula('_xlfn.XLOOKUP(B1,A:A,C:C,"–")')).toBe('XVERWEIS(B1;A:A;C:C;"–")');
    expect(F.toDeFormula('_xlfn._xlws.FILTER(A2:C9,C2:C9>1)')).toBe('FILTER(A2:C9;C2:C9>1)');
    expect(F.toDeFormula('_xlfn.TEXTJOIN(", ",TRUE,B2:B4)&_xlfn.STDEV.S(C2:C4)')).toBe('TEXTVERKETTEN(", ";WAHR;B2:B4)&STABW.S(C2:C4)');
    expect(F.toFileFormula('XVERWEIS(B1;A:A;C:C)')).toBe('_xlfn.XLOOKUP(B1,A:A,C:C)');
    expect(F.toFileFormula('maxwenns(C2:C4;D2:D4;"Obst")+WENNNV(A1;0)')).toBe('_xlfn.MAXIFS(C2:C4,D2:D4,"Obst")+_xlfn.IFNA(A1,0)');
    expect(F.toFileFormula('SORTIEREN(EINDEUTIG(A2:A9))')).toBe('_xlfn._xlws.SORT(_xlfn.UNIQUE(A2:A9))');
    for (const de of ['WENNS(A1>1;1;WAHR;2)', 'ERSTERWERT(A1;1;"eins";"anders")', 'FILTER(A2:C9;C2:C9>1;"keine")', 'STABW.N(A:A)+TAGE(B1;A1)'])
      expect(F.toDeFormula(F.toFileFormula(de))).toBe(de);
  });
  it('unbekanntes Präfix und Namen ohne Klammer bleiben erhalten', () => {
    expect(F.toDeFormula('_xlfn.GIBTSNEU(A1)')).toBe('_xlfn.GIBTSNEU(A1)');
    expect(F.toFileFormula('_xlfn.GIBTSNEU(A1)')).toBe('_xlfn.GIBTSNEU(A1)');
    expect(F.toDeFormula('SUM(Umsatz)*0.19')).toBe('SUMME(Umsatz)*0,19');
    expect(F.toDeFormula('_xlfn.LET(_xlpm.x,A1*2,_xlpm.x+1)')).toBe('LET(_xlpm.x;A1*2;_xlpm.x+1)');
    expect(F.canCalc('SUM(Umsatz)')).toBe(false);
    expect(F.shiftFormula('_xlfn.XLOOKUP(B2,A:A,C:C)', 1, 0)).toBe('_xlfn.XLOOKUP(B3,A:A,C:C)');
  });
  it('FILTER, SORTIEREN, EINDEUTIG, LET werden nicht gerechnet (Ergebnis aus der Datei bleibt)', () => {
    for (const f of ['_xlfn._xlws.FILTER(A2:A4,C2:C4>1)', '_xlfn._xlws.SORT(A2:A4)', '_xlfn.UNIQUE(D2:D4)', '_xlfn.SEQUENCE(3)', '_xlfn.LET(_xlpm.x,1,_xlpm.x)'])
      expect(F.canCalc(f)).toBe(false);
    expect(F.canCalc('_xlfn.IFS(A1>1,1,TRUE,2)')).toBe(true);
    expect(F.canCalc('_xlfn.XLOOKUP(1,A:A,B:B)')).toBe(true);
  });
  it('WENNS, ERSTERWERT, WENNNV', () => {
    expect(calc(t, '_xlfn.IFS(A3>25,"groß",A3>15,"mittel",TRUE,"klein")')).toBe('mittel');
    expect(calc(t, '_xlfn.IFS(A2>99,"x")')).toEqual({ err: '#N/A' });
    expect(calc(t, '_xlfn.IFS(A2>1)')).toEqual({ err: '#VALUE!' });
    expect(calc(t, '_xlfn.SWITCH(B3,"apfel",1,"birne",2,0)')).toBe(2);
    expect(calc(t, '_xlfn.SWITCH(A4,10,"a",20,"b")')).toEqual({ err: '#N/A' });
    expect(calc(t, '_xlfn.SWITCH(A4,10,"a","sonst")')).toBe('sonst');
    expect(calc(t, '_xlfn.IFNA(VLOOKUP(99,A2:C4,2,0),"fehlt")')).toBe('fehlt');
    expect(calc(t, '_xlfn.IFNA(1/0,"fehlt")')).toEqual({ err: '#DIV/0!' });
  });
  it('XVERWEIS und XVERGLEICH', () => {
    expect(calc(t, '_xlfn.XLOOKUP("birne",B2:B4,C2:C4)')).toBe(2);
    expect(calc(t, '_xlfn.XLOOKUP("Kiwi",B2:B4,C2:C4)')).toEqual({ err: '#N/A' });
    expect(calc(t, '_xlfn.XLOOKUP("Kiwi",B2:B4,C2:C4,"–")')).toBe('–');
    expect(calc(t, '_xlfn.XLOOKUP("B*",B2:B4,A2:A4)')).toEqual({ err: '#N/A' }); // genau: * ist ein Zeichen
    expect(calc(t, '_xlfn.XLOOKUP("B*",B2:B4,A2:A4,,2)')).toBe(20);
    expect(calc(t, '_xlfn.XLOOKUP(25,A2:A4,B2:B4,,-1)')).toBe('Birne'); // nächstkleiner
    expect(calc(t, '_xlfn.XLOOKUP(25,A2:A4,B2:B4,,1)')).toBe('Möhre'); // nächstgrößer
    expect(calc(t, '_xlfn.XLOOKUP("Obst",D2:D4,B2:B4,,0,-1)')).toBe('Birne'); // vom Ende
    expect(calc(t, '_xlfn.XLOOKUP("Preis",A1:D1,A3:D3)')).toBe(2); // waagerecht
    expect(calc(t, '_xlfn.XLOOKUP(20,A2:A4,B2:C4)')).toBe('Birne'); // erste Spalte des Ergebnisses
    expect(calc(t, '_xlfn.XLOOKUP(20,A2:A4,B2:B3)')).toEqual({ err: '#VALUE!' });
    expect(calc(t, '_xlfn.XMATCH("Möhre",B1:B4)')).toBe(4);
    expect(calc(t, '_xlfn.XMATCH(15,A2:A4,1)')).toBe(2);
    expect(calc(t, '_xlfn.XMATCH(5,A2:A4,-1)')).toEqual({ err: '#N/A' });
  });
  it('TEXTVERKETTEN, TEXTKETTE, MAXWENNS, MINWENNS, TAGE, ISOKALENDERWOCHE', () => {
    expect(calc(t, '_xlfn.TEXTJOIN(", ",TRUE,B2:B4,"",E1)')).toBe('Apfel, Birne, Möhre');
    expect(calc(t, '_xlfn.TEXTJOIN("-",FALSE,A2:A3,"")')).toBe('10-20-');
    expect(calc(t, '_xlfn.CONCAT(B2:B3,"!",C2)')).toBe('ApfelBirne!1,5');
    expect(calc(t, '_xlfn.MAXIFS(C2:C4,D2:D4,"Obst")')).toBe(2);
    expect(calc(t, '_xlfn.MINIFS(C2:C4,D2:D4,"Obst",A2:A4,">10")')).toBe(2);
    expect(calc(t, '_xlfn.MAXIFS(C2:C4,D2:D4,"Fleisch")')).toBe(0);
    expect(calc(t, '_xlfn.MINIFS(C2:C4,D2:D3,"Obst")')).toEqual({ err: '#VALUE!' });
    expect(calc({}, '_xlfn.DAYS(DATE(2026,12,4),DATE(2026,11,30))')).toBe(4);
    expect(calc({}, '_xlfn.ISOWEEKNUM(DATE(2026,11,30))')).toBe(49);
    expect(calc({}, '_xlfn.ISOWEEKNUM(DATE(2027,1,1))')).toBe(53);
    expect(calc({}, '_xlfn.ISOWEEKNUM(DATE(2026,1,1))')).toBe(1);
  });
});
