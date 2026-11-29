import { describe, expect, it } from 'vitest';
import * as Z from './zipRead';
import * as X from './officeXml';
import * as Wd from './docxRead';
import * as Xl from './xlsxRead';
import * as E from './docEdit';

/** V190 (F-148 Stufe D2, Doc „V188 – Word und Excel im Portal“, W23–W26): Text und Zellen ändern, nur Geändertes neu packen. */

const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
async function pack(files: Record<string, string>): Promise<Uint8Array> {
  const entries: Z.ZipEntry[] = [];
  for (const [name, text] of Object.entries(files)) entries.push(await Z.zipEntryOf(name, text));
  return Z.writeZip(entries);
}
const docx = () =>
  pack({
    '[Content_Types].xml': '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    'word/document.xml': `<w:document ${W_NS}><w:body><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>Angebot</w:t></w:r><w:r><w:t xml:space="preserve"> für &amp; Kunden</w:t></w:r></w:p><w:p/><w:tbl><w:tr><w:tc><w:p><w:r><w:t>40 €</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>`,
    'word/media/bild.png': 'BILDDATEN',
  });
const xlsx = () =>
  pack({
    '[Content_Types].xml': '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/calcChain.xml" ContentType="calc"/></Types>',
    'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="Kosten" sheetId="1" r:id="rId1"/><sheet name="Plan 2" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="x">Kosten!$A$1</definedName></definedNames><calcPr calcId="1"/></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/><Relationship Id="rId9" Target="calcChain.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" s="1"><v>5</v></c><c r="C1"><v>1</v></c></row><row r="3"><c r="A3"><f t="shared" ref="A3:A4" si="0">A1*2</f><v>10</v></c></row></sheetData></worksheet>',
    'xl/worksheets/sheet2.xml': "<worksheet><sheetData><row r=\"1\"><c r=\"A1\"><f>Kosten!A1+'Plan 2'!B1</f></c></row></sheetData></worksheet>",
    'xl/calcChain.xml': '<calcChain/>',
  });

describe('V190: Word ändern (D2)', () => {
  it('Absatz: nur die Mitte ist neu – Format davor und danach bleibt, leerer Absatz bekommt einen Lauf', () => {
    const src = '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Angebot</w:t></w:r><w:r><w:t xml:space="preserve"> für Kunden</w:t></w:r></w:p>';
    const out = E.editParagraph(src, 'Angebote für alle Kunden');
    expect(X.textOf(X.parseXml(out))).toBe('Angebote für alle Kunden');
    expect(out).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Angebote');
    expect(E.editParagraph(src, 'Angebot für alle Kunden')).toContain('<w:t xml:space="preserve"> für alle Kunden</w:t>');
    expect(E.editParagraph(src, 'Angebot für Kunden')).toBe(src);
    expect(E.editParagraph('<w:p/>', 'Neu & gut')).toBe('<w:p><w:r><w:t xml:space="preserve">Neu &amp; gut</w:t></w:r></w:p>');
    expect(E.editParagraph('<w:p><w:pPr/></w:p>', 'X')).toBe('<w:p><w:pPr/><w:r><w:t xml:space="preserve">X</w:t></w:r></w:p>');
    // über Läufe hinweg löschen
    expect(X.textOf(X.parseXml(E.editParagraph(src, 'Angkunden')))).toBe('Angkunden');
  });
  it('speichern: Text in Absatz und Tabellenzelle, alle anderen Teile roh, Schutz bei geänderter Datei', async () => {
    const bytes = await docx();
    const d = await Wd.readDocxBytes(bytes);
    const first = d.blocks[0] as Wd.WPara;
    expect(first.ed).toBe('Angebot für & Kunden');
    const cell = (d.blocks[2] as Wd.WTable).rows[0].cells[0][0] as Wd.WPara;
    const out = await E.saveDocx(bytes, [
      { s: first.src![0], e: first.src![1], old: first.ed!, text: 'Angebot für & Stammkunden' },
      { s: cell.src![0], e: cell.src![1], old: cell.ed!, text: '45 €' },
    ]);
    const d2 = await Wd.readDocxBytes(out);
    expect(d2.text).toContain('Angebot für & Stammkunden');
    expect(d2.text).toContain('45 €');
    expect((d2.blocks[0] as Wd.WPara).runs[0]).toMatchObject({ t: 'Angebot', b: true });
    const a = Z.readZip(bytes);
    const b = Z.readZip(out);
    expect([...b.keys()]).toEqual([...a.keys()]);
    expect(b.get('word/media/bild.png')!.raw).toEqual(a.get('word/media/bild.png')!.raw);
    expect(await E.saveDocx(bytes, [{ s: first.src![0], e: first.src![1], old: 'anders', text: 'x' }]).then(() => '', (e: Error) => e.message)).toContain('geändert');
  });
});

describe('V190: Excel ändern (D2)', () => {
  it('Eingabe wie in Excel (deutsch)', () => {
    expect(E.parseInput('1.234,5')).toEqual({ k: 'num', v: 1234.5 });
    expect(E.parseInput('12,5 %')).toEqual({ k: 'num', v: 0.125 });
    expect(E.parseInput('99,90 €')).toEqual({ k: 'num', v: 99.9 });
    expect(E.parseInput('=SUMME(A1:A3)')).toEqual({ k: 'formula', f: 'SUMME(A1:A3)' });
    expect(E.parseInput('WAHR')).toEqual({ k: 'bool', v: true });
    expect(E.parseInput('24.12.2026')).toEqual({ k: 'num', v: E.dateSerial(2026, 12, 24) });
    expect(E.parseInput("'0815")).toEqual({ k: 'text', t: '0815' });
    expect(E.parseInput('')).toEqual({ k: 'empty' });
    expect(E.parseInput('31.02.2026')).toEqual({ k: 'text', t: '31.02.2026' });
    expect(E.parseInput('Kisten')).toEqual({ k: 'text', t: 'Kisten' });
  });
  it('Zelle setzen: vorhandene (Stil bleibt), neue in der Zeile, neue Zeile, geteilte Formel geschützt', () => {
    const xml = '<worksheet><sheetData><row r="1"><c r="A1" s="1"><v>5</v></c><c r="C1"><v>1</v></c></row><row r="3"><c r="A3"><f t="shared" ref="A3:A4" si="0">A1*2</f></c></row></sheetData></worksheet>';
    expect(E.setCell(xml, 'A1', { k: 'num', v: 7 })).toContain('<c r="A1" s="1"><v>7</v></c><c r="C1">');
    expect(E.setCell(xml, 'B1', { k: 'text', t: 'a<b' })).toContain('<c r="A1" s="1"><v>5</v></c><c r="B1" t="inlineStr"><is><t xml:space="preserve">a&lt;b</t></is></c><c r="C1">');
    expect(E.setCell(xml, 'D1', { k: 'bool', v: false })).toContain('<v>1</v></c><c r="D1" t="b"><v>0</v></c></row>');
    expect(E.setCell(xml, 'B2', { k: 'num', v: 2 })).toContain('</row><row r="2"><c r="B2"><v>2</v></c></row><row r="3">');
    expect(E.setCell(xml, 'A9', { k: 'formula', f: 'A1&"x"' })).toContain('<row r="9"><c r="A9"><f>A1&amp;&quot;x&quot;</f></c></row></sheetData>');
    expect(E.setCell(xml, 'Z9', { k: 'empty' })).toBe(xml);
    expect(() => E.setCell(xml, 'A3', { k: 'num', v: 1 })).toThrow(E.EditError);
    expect(E.setCell('<worksheet><sheetData/></worksheet>', 'A1', { k: 'num', v: 1 })).toBe('<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>');
  });
  it('speichern: Werte und Formel lesbar, neu rechnen beim Öffnen, Rechenkette weg, Blattname mit Verweisen', async () => {
    const bytes = await xlsx();
    const out = await E.saveXlsx(bytes, [{ sheet: 0, a: 'B1', input: '1.250,00' }, { sheet: 0, a: 'B2', input: '=A1+B1' }, { sheet: 1, a: 'C5', input: 'Notiz' }], [{ sheet: 0, name: 'Kosten 2027' }]);
    const wb = await Xl.readXlsxBytes(out);
    expect(wb.sheets.map((s) => s.name)).toEqual(['Kosten 2027', 'Plan 2']);
    expect(wb.sheets[0].cells.B1.raw).toBe(1250);
    expect(wb.sheets[0].cells.B2.f).toBe('A1+B1');
    expect(wb.sheets[1].cells.C5.v).toBe('Notiz');
    expect(wb.sheets[1].cells.A1.f).toBe("'Kosten 2027'!A1+'Plan 2'!B1");
    const z = Z.readZip(out);
    const wbx = (await Z.zipText(z, 'xl/workbook.xml'))!;
    expect(wbx).toContain('<calcPr fullCalcOnLoad="1" calcId="1"/>');
    expect(wbx).toContain("<definedName name=\"x\">'Kosten 2027'!$A$1</definedName>");
    expect(z.has('xl/calcChain.xml')).toBe(false);
    expect(await Z.zipText(z, 'xl/_rels/workbook.xml.rels')).not.toContain('calcChain');
    expect(await Z.zipText(z, '[Content_Types].xml')).not.toContain('calcChain');
    expect(E.markRecalc('<workbook><sheets/></workbook>')).toBe('<workbook><sheets/><calcPr fullCalcOnLoad="1"/></workbook>');
    expect(await E.saveXlsx(bytes, [], [{ sheet: 1, name: 'Kosten' }]).then(() => '', (e: Error) => e.message)).toContain('anderes Blatt');
    expect(E.sheetNameProblem('a/b', [])).toContain('Nicht erlaubt');
  });
});

describe('V190: Volltext in der Suche (W7)', () => {
  it('Text aus Word und Excel, Ausschnitt um den Treffer, Suche über Name und Text', async () => {
    const T = await import('./docText');
    const Dc = await import('./docs');
    const W = await import('./workspace');
    const text = await T.textFrom('word', await docx());
    expect(text).toContain('Angebot für & Kunden');
    expect(await T.textFrom('excel', await xlsx())).toContain('5');
    expect(await T.textFrom('pdf', new Uint8Array(3))).toBe(undefined);
    expect(T.snippetOf('Erst kommt viel Text. Dann die Lackieranlage bis KW 12 und mehr.', 'lackieranlage', 30)).toBe('… Dann die Lackieranlage bis KW …');
    expect(T.snippetOf('abc', 'xyz')).toBe('');
    T.setDocText('d1', 'Lackieranlage Angebot');
    const ws = Dc.addDoc(W.defaultWorkspace(), { id: 'd1', name: 'Plan.docx', kind: 'word', at: '2026-11-29T10:00:00Z' });
    expect(Dc.searchDocs(ws, 'lackier').length).toBe(0);
    expect(Dc.searchDocs(ws, 'lackier', T.docText).map((d) => d.id)).toEqual(['d1']);
    // Fassungen: die letzten 10, ältere fallen weg
    let w2 = ws;
    let dropped = 0;
    for (let i = 0; i < 12; i++) {
      const r = Dc.savedDoc(w2, 'd1', { size: i, at: `2026-11-29T10:${String(i).padStart(2, '0')}:00Z`, by: 'Enrico', prev: { at: `v${String(i).padStart(2, '0')}` } });
      w2 = r.ws;
      dropped += r.dropped.length;
    }
    const d = Dc.docById(w2, 'd1')!;
    expect([d.ver!.length, d.ver![0].at, dropped, d.size, d.savedBy]).toEqual([10, 'v02', 2, 11, 'Enrico']);
    expect(Dc.parseDocs(JSON.parse(JSON.stringify(w2.docs)))[0].ver!.length).toBe(10);
  });
});
