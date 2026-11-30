import { describe, expect, it } from 'vitest';
import * as Z from './zipRead';
import * as Xl from './xlsxRead';
import * as E from './docEdit';
import * as XE from './xlsxEdit';
import * as Fm from './formula';

/** V194 (F-148 Stufe D3, Doc „V188 – Word und Excel im Portal“): Excel formatieren, Zeilen und Spalten einfügen/löschen. */

async function pack(files: Record<string, string>): Promise<Uint8Array> {
  const entries: Z.ZipEntry[] = [];
  for (const [name, text] of Object.entries(files)) entries.push(await Z.zipEntryOf(name, text));
  return Z.writeZip(entries);
}
const fails = async (p: Promise<unknown>, m: string) => {
  try {
    await p;
  } catch (e) {
    expect((e as Error).message).toContain(m);
    return;
  }
  throw new Error('kein Fehler');
};
const STYLES =
  '<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="1"><fill/></fills><borders count="1"><border/></borders><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment horizontal="center"/></xf></cellXfs></styleSheet>';
const xlsx = (sheet1?: string, extra: Record<string, string> = {}) =>
  pack({
    '[Content_Types].xml': '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/calcChain.xml" ContentType="calc"/></Types>',
    'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="Kosten" sheetId="1" r:id="rId1"/><sheet name="Plan" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="Summe">Kosten!$A$1:$A$4</definedName></definedNames><calcPr calcId="1"/></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId9" Target="calcChain.xml"/></Relationships>',
    'xl/styles.xml': STYLES,
    'xl/worksheets/sheet1.xml':
      sheet1 ??
      '<worksheet><dimension ref="A1:C5"/><sheetViews><sheetView><selection activeCell="A3" sqref="A3"/></sheetView></sheetViews><cols><col min="2" max="3" width="20" customWidth="1"/></cols><sheetData><row r="1" spans="1:3"><c r="A1" s="1"><v>5</v></c><c r="B1"><v>1</v></c></row><row r="2"><c r="A2"><v>7</v></c></row><row r="3"><c r="A3"><f t="shared" ref="A3:A4" si="0">A1*2</f><v>10</v></c></row><row r="4"><c r="A4"><f t="shared" si="0"/><v>14</v></c></row><row r="5"><c r="A5"><f>SUM(A1:A4)&amp;"x"</f><v>36</v></c><c r="C5"><v>3</v></c></row></sheetData><mergeCells count="2"><mergeCell ref="B2:C3"/><mergeCell ref="B4:B5"/></mergeCells><conditionalFormatting sqref="A1:A4"><cfRule type="expression"><formula>A1&gt;4</formula></cfRule></conditionalFormatting><hyperlinks><hyperlink ref="C5" r:id="rId1"/></hyperlinks></worksheet>',
    'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="1"><c r="A1"><f>Kosten!A4+A4</f></c><c r="B1"><f>SUM(Kosten!A2:A3)</f></c></row></sheetData></worksheet>',
    'xl/calcChain.xml': '<calcChain/>',
    ...extra,
  });
const text = async (b: Uint8Array, name: string) => (await Z.zipText(Z.readZip(b), name))!;

describe('V194: Bezüge beim Einfügen und Löschen (moveRefs)', () => {
  const mv = (f: string, axis: 'row' | 'col', at: number, n: number, own = 'Kosten') => Fm.moveRefs(f, own, 'Kosten', axis, at, n);
  it('einfügen: ab der Stelle verschoben (auch $), Bereich über die Stelle wächst, andere Blätter bleiben', () => {
    expect(mv('A1+A3+$B$5', 'row', 3, 2)).toBe('A1+A5+$B$7');
    expect(mv('SUM(A1:A4)', 'row', 3, 1)).toBe('SUM(A1:A5)');
    expect(mv('Plan!A5+A5', 'row', 1, 1)).toBe('Plan!A5+A6');
    expect(mv('Kosten!A5', 'row', 1, 1, 'Plan')).toBe('Kosten!A6');
    expect(mv("'Kosten'!B2", 'col', 2, 1, 'Plan')).toBe("'Kosten'!C2");
    expect(mv('SUM(B:D)', 'col', 3, 2)).toBe('SUM(B:F)');
    expect(mv('SUM(B:D)', 'row', 1, 2)).toBe('SUM(B:D)');
    expect(mv('Z1', 'col', 26, 1)).toBe('AA1');
  });
  it('löschen: Bezug im gelöschten Teil wird #REF!, Bereiche schrumpfen', () => {
    expect(mv('A3+A5', 'row', 3, -1)).toBe('#REF!+A4');
    expect(mv('SUM(A1:A5)', 'row', 2, -2)).toBe('SUM(A1:A3)');
    expect(mv('SUM(A2:A3)', 'row', 2, -2)).toBe('SUM(#REF!)');
    expect(mv('SUM(A3:A6)', 'row', 2, -2)).toBe('SUM(A2:A4)');
    expect(mv('C1', 'col', 1, -1)).toBe('B1');
  });
});

describe('V194: Excel formatieren (D3)', () => {
  it('fett: neue Schrift und neuer Stil als Kopie (Rahmen, Ausrichtung bleiben); gleiche Kombination einmal', () => {
    const memo = new Map<string, number>();
    const a = XE.styleWith(STYLES, 1, { b: true }, memo);
    expect(a.xf).toBe(2);
    expect(a.xml).toContain('<fonts count="2">');
    expect(a.xml).toContain('<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>');
    expect(a.xml).toContain('<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyBorder="1" applyFont="1"><alignment horizontal="center"/></xf></cellXfs>');
    expect(a.xml).toContain('<cellXfs count="3">');
    expect(XE.styleWith(a.xml, 1, { b: true }, memo)).toEqual({ xml: a.xml, xf: 2 });
    expect(XE.styleBold(a.xml, 2)).toBe(true);
    // wieder aus
    const off = XE.styleWith(a.xml, 2, { b: false });
    expect(XE.styleBold(off.xml, off.xf)).toBe(false);
  });
  it('Zahlenformat: eingebaut per Nummer, Euro als eigenes Format (einmal angelegt)', () => {
    const p = XE.styleWith(STYLES, 0, { nf: 'pct' });
    expect(p.xml).toContain('<xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>');
    const e1 = XE.styleWith(STYLES, 0, { nf: 'eur' });
    expect(e1.xml).toContain('<numFmts count="2"><numFmt numFmtId="164" formatCode="0.0"/><numFmt numFmtId="165" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts>');
    const e2 = XE.styleWith(e1.xml, 1, { nf: 'eur' });
    expect(e2.xml.match(/numFmtId="165" formatCode/g)?.length).toBe(1);
    expect(XE.numFormatOf('#,##0.00\\ "€"')?.id).toBe('eur');
    expect(XE.numFormatOf('0.0')).toBeNull();
    expect(XE.numFormatOf(undefined)?.id).toBe('general');
  });
  it('speichern: fett und Euro an A1, leere Zelle D9 bekommt Stil; Anzeige liest fett und Format', async () => {
    const bytes = await xlsx();
    const out = await E.saveXlsx(bytes, [{ sheet: 0, a: 'B1', input: '1234,5' }], [], new Map(), [
      { sheet: 0, a: 'B1', b: true, nf: 'eur' },
      { sheet: 0, a: 'A1', b: true },
      { sheet: 0, a: 'D9', nf: 'pct' },
    ]);
    const wb = await Xl.readXlsxBytes(out);
    const c = wb.sheets[0].cells;
    expect(c.B1).toMatchObject({ v: '1.234,50 €', b: true });
    expect(c.A1).toMatchObject({ v: '5,0', b: true });
    expect(await text(out, 'xl/worksheets/sheet1.xml')).toContain('<c r="D9" s="');
    expect(Z.readZip(out).has('xl/calcChain.xml')).toBe(false);
  });
  it('Mappe ohne styles.xml: wird mit Verweis und Inhaltstyp angelegt', async () => {
    const bytes = await pack({
      '[Content_Types].xml': '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>',
      'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="A" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>',
    });
    const out = await E.saveXlsx(bytes, [], [], new Map(), [{ sheet: 0, a: 'A1', b: true }]);
    expect(await text(out, '[Content_Types].xml')).toContain('PartName="/xl/styles.xml"');
    expect(await text(out, 'xl/_rels/workbook.xml.rels')).toContain('Target="styles.xml"');
    expect((await Xl.readXlsxBytes(out)).sheets[0].cells.A1.b).toBe(true);
  });
});

describe('V194: Excel Zeilen und Spalten (D3)', () => {
  it('Zeile einfügen vor 3: Zellen, gemeinsame Formeln aufgelöst, Verbund, Abmessung, bedingtes Format, Auswahl, anderes Blatt, Namen', async () => {
    const bytes = await xlsx();
    const out = await E.shiftXlsx(bytes, 0, 'row', 3, 1);
    const wb = await Xl.readXlsxBytes(out);
    const c = wb.sheets[0].cells;
    expect(c.A3).toBeUndefined();
    expect(c.A4.f).toBe('A1*2');
    expect(c.A5.f).toBe('A2*2');
    expect(c.A6.f).toBe('SUM(A1:A5)&"x"');
    const s1 = await text(out, 'xl/worksheets/sheet1.xml');
    expect(s1).not.toContain('t="shared"');
    expect(s1).toContain('<dimension ref="A1:C6"/>');
    expect(s1).toContain('<mergeCell ref="B2:C4"/><mergeCell ref="B5:B6"/>');
    expect(s1).toContain('<conditionalFormatting sqref="A1:A5">');
    expect(s1).toContain('<selection activeCell="A4" sqref="A4"/>');
    expect(s1).toContain('<hyperlink ref="C6"');
    expect(await text(out, 'xl/worksheets/sheet2.xml')).toContain('<f>Kosten!A5+A4</f><');
    expect(await text(out, 'xl/worksheets/sheet2.xml')).toContain('<f>SUM(Kosten!A2:A4)</f>');
    const w = await text(out, 'xl/workbook.xml');
    expect(w).toContain('Kosten!$A$1:$A$5');
    expect(w).toContain('fullCalcOnLoad="1"');
    expect(Z.readZip(out).has('xl/calcChain.xml')).toBe(false);
  });
  it('Zeilen 2–3 löschen: Bezüge #REF!, Verbund kleiner bzw. weg, Bereiche schrumpfen', async () => {
    const out = await E.shiftXlsx(await xlsx(), 0, 'row', 2, -2);
    const c = (await Xl.readXlsxBytes(out)).sheets[0].cells;
    expect(Object.keys(c).sort()).toEqual(['A1', 'A2', 'A3', 'B1', 'C3']);
    expect(c.A2.f).toBe('#REF!*2');
    expect(c.A3.f).toBe('SUM(A1:A2)&"x"');
    const s1 = await text(out, 'xl/worksheets/sheet1.xml');
    expect(s1).toContain('<mergeCells count="1"><mergeCell ref="B2:B3"/></mergeCells>');
    expect(s1).toContain('<selection activeCell="A1" sqref="A1"/>');
    expect(await text(out, 'xl/worksheets/sheet2.xml')).toContain('<f>Kosten!A2+A4</f>');
    expect(await text(out, 'xl/worksheets/sheet2.xml')).toContain('<f>SUM(#REF!)</f>');
  });
  it('Spalte einfügen vor B: Zellen, Spaltenbreiten, spans weg; Spalte A löschen', async () => {
    const out = await E.shiftXlsx(await xlsx(), 0, 'col', 2, 1);
    const c = (await Xl.readXlsxBytes(out)).sheets[0].cells;
    expect(c.C1.v).toBe('1');
    expect(c.D5.v).toBe('3');
    const s1 = await text(out, 'xl/worksheets/sheet1.xml');
    expect(s1).toContain('<col min="3" max="4" width="20" customWidth="1"/>');
    expect(s1).not.toContain('spans=');
    expect(s1).toContain('<mergeCell ref="C2:D3"/>');
    const del = await E.shiftXlsx(await xlsx(), 0, 'col', 1, -1);
    const d = (await Xl.readXlsxBytes(del)).sheets[0].cells;
    expect(d.A1.v).toBe('1');
    expect(d.B5.v).toBe('3');
    expect(await text(del, 'xl/worksheets/sheet2.xml')).toContain('<f>#REF!+A4</f>');
  });
  it('Blätter mit Tabelle, Diagramm oder Notizen werden nicht umgebaut', async () => {
    const withTable = await xlsx('<worksheet><sheetData/><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>');
    await fails(E.shiftXlsx(withTable, 0, 'row', 1, 1), 'Excel-Tabelle');
    const withChart = await xlsx('<worksheet><sheetData/><drawing r:id="rId1"/></worksheet>');
    await fails(E.shiftXlsx(withChart, 0, 'col', 1, 1), 'Diagramme oder Bilder');
    expect(XE.shiftBlocker('<worksheet/>', '<Relationship Type="http://x/relationships/comments"/>')).toContain('Notizen');
    expect(XE.shiftBlocker('<worksheet><sheetData/></worksheet>')).toBeNull();
  });
});

/** V204 (F-148 D3 erweitert): kursiv, unterstrichen, Ausrichtung, Füllfarbe. */
describe('V204: Excel Zellformat', () => {
  it('kursiv und unterstrichen in Schema-Reihenfolge, zusammen eine neue Schrift', () => {
    const r = XE.styleWith(STYLES, 0, { b: true, i: true, u: true });
    const fonts = r.xml.slice(r.xml.indexOf('<fonts'), r.xml.indexOf('</fonts>'));
    expect(fonts).toContain('<font><b/><i/><u/><sz val="11"/><name val="Calibri"/></font>');
    expect(fonts).toContain('count="2"');
    // ausschalten nimmt nur das eine weg
    const s2 = XE.styleWith(r.xml, r.xf, { i: false });
    expect(s2.xml).toContain('<font><b/><u/><sz val="11"/><name val="Calibri"/></font>');
  });

  it('Ausrichtung: neu, ändern, zurück auf Standard; andere Angaben in <alignment> bleiben', () => {
    const a = XE.styleWith(STYLES, 0, { al: 'right' });
    expect(a.xml).toContain('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right"/></xf>');
    const b = XE.styleWith(STYLES, 1, { al: 'left' });
    expect(b.xml).toContain('<alignment horizontal="left"/>');
    const c = XE.styleWith(STYLES, 1, { al: 'general' });
    const last = c.xml.slice(c.xml.lastIndexOf('<xf '), c.xml.indexOf('</cellXfs>'));
    expect(last).not.toContain('alignment horizontal');
    const withWrap = STYLES.replace('<alignment horizontal="center"/>', '<alignment horizontal="center" wrapText="1"/>');
    const d = XE.styleWith(withWrap, 1, { al: 'general' });
    expect(d.xml).toContain('<alignment wrapText="1"/>');
    expect(() => XE.styleWith(STYLES, 0, { al: 'oben' as XE.CellAlign })).toThrow();
  });

  it('Füllfarbe: neue einfarbige Füllung einmal, „keine“ setzt fillId 0', () => {
    const a = XE.styleWith(STYLES, 0, { fill: 'FFF2CC' });
    expect(a.xml).toContain('<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill>');
    expect(a.xml).toMatch(/<xf [^>]*fillId="1"[^>]*applyFill="1"/);
    const b = XE.styleWith(a.xml, 0, { fill: 'FFF2CC', b: true });
    expect(b.xml.split('FFFFF2CC').length - 1).toBe(1);
    const c = XE.styleWith(b.xml, b.xf, { fill: 'none' });
    expect(c.xml.slice(c.xml.lastIndexOf('<xf '))).toContain('fillId="0"');
    expect(() => XE.styleWith(STYLES, 0, { fill: 'gelb' })).toThrow();
  });

  it('speichern und neu lesen: kursiv, unterstrichen, zentriert, gelb – auch an leerer Zelle', async () => {
    const out = await E.saveXlsx(await xlsx(), [], [], new Map(), [
      { sheet: 0, a: 'B1', i: true, u: true, al: 'center', fill: 'FFF2CC' },
      { sheet: 0, a: 'E7', fill: 'DDEBF7' },
    ]);
    const c = (await Xl.readXlsxBytes(out)).sheets[0].cells;
    expect(c.B1).toMatchObject({ v: '1', i: true, u: true, al: 'center', fill: 'FFF2CC' });
    expect(c.E7).toMatchObject({ v: '', fill: 'DDEBF7' });
    expect(c.A1.al).toBe('center'); // Stil 1 der Datei
    expect(XE.FILL_COLORS[0].id).toBe('none');
  });
});
