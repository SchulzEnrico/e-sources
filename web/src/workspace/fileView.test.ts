import { describe, expect, it } from 'vitest';
import * as Z from './zipRead';
import * as X from './officeXml';
import * as Wd from './docxRead';
import * as Xl from './xlsxRead';

/** V189 (F-148 Stufe D1, Doc „V188 – Word und Excel im Portal“, W4–W12): eigener ZIP-, XML-, Word- und Excel-Leser. */

const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

async function pack(files: Record<string, string>, deflate = true): Promise<Uint8Array> {
  const entries: Z.ZipEntry[] = [];
  for (const [name, text] of Object.entries(files)) entries.push(await Z.zipEntryOf(name, text, deflate));
  return Z.writeZip(entries);
}

function sampleDocx(): Record<string, string> {
  return {
    '[Content_Types].xml': '<?xml version="1.0"?><Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    'word/_rels/document.xml.rels':
      '<Relationships><Relationship Id="rId1" Type="image" Target="media/bild.png"/><Relationship Id="rId2" Type="hyperlink" Target="https://example.org/" TargetMode="External"/><Relationship Id="rId3" Type="header" Target="header1.xml"/><Relationship Id="rId4" Type="image" Target="https://fremd.example/x.png" TargetMode="External"/></Relationships>',
    'word/styles.xml': `<w:styles ${W_NS}><w:style w:styleId="berschrift1"><w:name w:val="heading 1"/></w:style><w:style w:styleId="U2"><w:name w:val="Überschrift 2"/></w:style></w:styles>`,
    'word/numbering.xml': `<w:numbering ${W_NS}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`,
    'word/header1.xml': `<w:hdr ${W_NS}><w:p><w:r><w:t>Projekt Umzug</w:t></w:r></w:p></w:hdr>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document ${W_NS}><w:body>
      <w:p><w:pPr><w:pStyle w:val="berschrift1"/></w:pPr><w:r><w:t>Angebot &amp; Plan</w:t></w:r></w:p>
      <w:p><w:pPr><w:pStyle w:val="U2"/></w:pPr><w:r><w:t>Teil 2</w:t></w:r></w:p>
      <w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Fett </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>weiter</w:t></w:r><w:r><w:rPr><w:i/><w:b w:val="0"/></w:rPr><w:t xml:space="preserve"> kursiv</w:t></w:r><w:r><w:br/><w:t>neue Zeile</w:t></w:r></w:p>
      <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>Punkt</w:t></w:r></w:p>
      <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr></w:pPr><w:r><w:t>Erstens</w:t></w:r></w:p>
      <w:p><w:hyperlink r:id="rId2"><w:r><w:t>Link</w:t></w:r></w:hyperlink></w:p>
      <w:p><w:r><w:drawing><wp:docPr id="1" name="Bild 1" descr="Lageplan"/><a:blip r:embed="rId1"/></w:drawing></w:r><w:r><w:drawing><a:blip r:embed="rId4"/></w:drawing></w:r></w:p>
      <w:tbl><w:tr><w:trPr><w:tblHeader/></w:trPr><w:tc><w:p><w:r><w:t>Posten</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Preis</w:t></w:r></w:p></w:tc></w:tr><w:tr><w:tc><w:p><w:r><w:t>Kisten</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>40 €</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
      <w:sectPr><w:headerReference w:type="default" r:id="rId3"/></w:sectPr>
    </w:body></w:document>`,
  };
}

const sharedStrings = '<sst><si><t>Posten</t></si><si><t>Betrag</t></si><si><r><t>Kis</t></r><r><t>ten</t></r></si></sst>';
function sampleXlsx(): Record<string, string> {
  return {
    '[Content_Types].xml': '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>',
    'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="Kosten" sheetId="1" r:id="rId1"/><sheet name="Geheim" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
    'xl/sharedStrings.xml': sharedStrings,
    'xl/styles.xml': '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="14"/><xf numFmtId="10"/></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml':
      '<worksheet><cols><col min="1" max="1" width="20"/></cols><sheetData>' +
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" s="1"><v>1250</v></c></row>' +
      '<row r="3"><c r="A3" t="inlineStr"><is><t>Summe</t></is></c><c r="B3" s="1"><f>SUM(B2:B2)</f><v>1250</v></c><c r="C3" s="2"><v>46355</v></c><c r="D3" s="3"><v>0.256</v></c></row>' +
      '<row r="5"><c r="A5" t="b"><v>1</v></c><c r="B5" t="e"><v>#DIV/0!</v></c></row>' +
      '</sheetData><mergeCells count="1"><mergeCell ref="A5:A6"/></mergeCells></worksheet>',
    'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="1"><c r="A1"><v>7</v></c></row></sheetData></worksheet>',
  };
}

describe('V189: ZIP und XML (D1)', () => {
  it('gepackt und gespeichert: schreiben, lesen, auspacken, Prüfsumme', async () => {
    for (const deflate of [true, false]) {
      const z = Z.readZip(await pack({ 'a.txt': 'Hallo Welt – äöü', 'ordner/b.xml': '<x/>' }, deflate));
      expect([...z.keys()]).toEqual(['a.txt', 'ordner/b.xml']);
      expect(await Z.zipText(z, 'a.txt')).toBe('Hallo Welt – äöü');
      expect(z.get('a.txt')!.method).toBe(deflate ? 8 : 0);
    }
    expect(Z.crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(() => Z.readZip(new Uint8Array(30))).toThrow(Z.ZipError);
  });
  it('XML: Präfixe, Attribute, Entitäten, CDATA, Kommentare, Leerraum nur mit preserve', () => {
    const x = X.parseXml('<?xml version="1.0"?><!-- k --><w:a x="1" y=\'&lt;2&gt;\'><w:t xml:space="preserve"> a &amp; b </w:t>\n  <w:t>c&#228;&#x1F600;</w:t><w:e/><![CDATA[<roh>]]></w:a>');
    const a = X.kid(x, 'w:a')!;
    expect(a.a).toEqual({ x: '1', y: '<2>' });
    expect(X.kids(a, 'w:t').map(X.textOf)).toEqual([' a & b ', 'cä😀']);
    expect(X.textOf(a)).toBe(' a & b cä😀<roh>');
    expect(X.local('w:t')).toBe('t');
    expect(X.escapeXml('a<b & "c"')).toBe('a&lt;b &amp; &quot;c&quot;');
  });
});

describe('V189: Word lesen (W5, W9, W11)', () => {
  it('Überschriften über Formatvorlagen, Formate, Listen, Link, Bild nur aus dem Paket, Tabelle, Kopfzeile', async () => {
    const d = await Wd.readDocxBytes(await pack(sampleDocx()));
    const [h1, h2, p, li, ol, link, pic, tbl] = d.blocks as Wd.WBlock[];
    expect(h1).toMatchObject({ k: 'p', level: 1, runs: [{ t: 'Angebot & Plan' }] });
    expect((h2 as Wd.WPara).level).toBe(2);
    expect(p).toMatchObject({ k: 'p', align: 'center', runs: [{ t: 'Fett weiter', b: true }, { t: ' kursiv', i: true }, { br: true }, { t: 'neue Zeile' }] });
    expect((li as Wd.WPara).list).toEqual({ ordered: false, depth: 0 });
    expect((ol as Wd.WPara).list).toEqual({ ordered: true, depth: 0 });
    expect((link as Wd.WPara).runs).toEqual([{ t: 'Link', href: 'https://example.org/' }]);
    expect((pic as Wd.WPara).runs).toEqual([{ img: 'word/media/bild.png', alt: 'Lageplan' }]);
    expect(d.images).toEqual(['word/media/bild.png']);
    expect(tbl.k).toBe('table');
    const t = tbl as Wd.WTable;
    expect(t.rows[0].head).toBe(true);
    expect(Wd.plainText(t.rows[1].cells[1])).toBe('40 €');
    expect(d.header).toBe('Projekt Umzug');
    expect(d.text).toContain('Kisten\t40 €');
    expect(d.macros).toBe(false);
  });
  it('Pfade auflösen; DOCM erkennt Makros, ohne sie anzufassen', async () => {
    expect(Wd.resolvePath('word/', '../media/a.png')).toBe('media/a.png');
    expect(Wd.resolvePath('xl/', '/xl/worksheets/s.xml')).toBe('xl/worksheets/s.xml');
    const f = sampleDocx();
    f['word/vbaProject.bin'] = 'binär';
    expect((await Wd.readDocxBytes(await pack(f))).macros).toBe(true);
    let failed = false;
    try {
      await Wd.readDocxBytes(await pack({ 'x.txt': 'nix' }));
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
  });
});

describe('V189: Excel lesen (W6, W11)', () => {
  it('Blätter, gemeinsame Texte, Formate (€, Datum, %), Formel mit gespeichertem Ergebnis, verbunden, ausgeblendet', async () => {
    const wb = await Xl.readXlsxBytes(await pack(sampleXlsx()));
    expect(wb.sheets.map((s) => [s.name, !!s.hidden])).toEqual([
      ['Kosten', false],
      ['Geheim', true],
    ]);
    const s = wb.sheets[0];
    expect(s.cells.A2.v).toBe('Kisten');
    expect(s.cells.B2).toMatchObject({ v: '1.250,00 €', raw: 1250, num: true });
    expect(s.cells.B2.fmt).toBeTruthy(); // V193 (D3): Format bleibt fürs Neu-Rechnen
    expect(s.cells.B3.f).toBe('SUM(B2:B2)');
    expect(s.cells.B3.v).toBe('1.250,00 €');
    expect(s.cells.A3.v).toBe('Summe');
    expect(s.cells.C3.v).toBe('29.11.2026');
    expect(s.cells.D3.v).toBe('25,60 %');
    expect(s.cells.A5.v).toBe('WAHR');
    expect(s.cells.B5).toEqual({ v: '#DIV/0!', err: true });
    expect([s.rows, s.cols]).toEqual([6, 4]);
    expect(s.colW[1]).toBe(20);
    expect(Xl.mergeAt(s, 5, 1)).toEqual({ hidden: false, rowSpan: 2, colSpan: 1 });
    expect(Xl.mergeAt(s, 6, 1).hidden).toBe(true);
    expect(wb.sheets[1].cells.A1.v).toBe('7');
    expect(wb.text).toContain('Kisten');
  });
  it('Adressen und Zahlenformate in deutscher Schreibweise', () => {
    expect([Xl.colName(1), Xl.colName(26), Xl.colName(27), Xl.colName(703)]).toEqual(['A', 'Z', 'AA', 'AAA']);
    expect(Xl.parseAddr('$AB$12')).toEqual({ r: 12, c: 28 });
    expect(Xl.parseAddr('12')).toBeNull();
    expect(Xl.formatNumber(1234567.891, '#,##0.00')).toBe('1.234.567,89');
    expect(Xl.formatNumber(0.5, '0%')).toBe('50 %');
    expect(Xl.formatNumber(-3, '#,##0;(#,##0)')).toBe('(3)');
    expect(Xl.formatNumber(2.5, 'General')).toBe('2,5');
    expect(Xl.formatNumber(46355.75, 'dd.mm.yyyy hh:mm')).toBe('29.11.2026 18:00');
    expect(Xl.formatNumber(0.5, 'hh:mm')).toBe('12:00');
    expect(Xl.formatNumber(12, '[$$-409]#,##0.00')).toBe('$12,00');
    expect(Xl.isDateFormat('#,##0.00 "€"')).toBe(false);
    expect(Xl.isDateFormat('[Red]dd.mm.yy')).toBe(true);
  });
});
