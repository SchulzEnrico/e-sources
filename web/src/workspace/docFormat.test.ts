import { describe, expect, it } from 'vitest';
import * as Z from './zipRead';
import * as X from './officeXml';
import * as Wd from './docxRead';
import * as E from './docEdit';
import * as F from './docFormat';

/** V194 (F-148 Stufe D3, Doc „V188 – Word und Excel im Portal“): Word formatieren, Absätze einfügen/löschen, Bilder. */

const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
async function pack(files: Record<string, string>): Promise<Uint8Array> {
  const entries: Z.ZipEntry[] = [];
  for (const [name, text] of Object.entries(files)) entries.push(await Z.zipEntryOf(name, text));
  return Z.writeZip(entries);
}
const BLIP = '<w:r><w:drawing><wp:inline><wp:extent cx="1000" cy="500"/><wp:docPr id="7" name="Bild"/><a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rId5"/></pic:blipFill><pic:spPr><a:xfrm><a:ext cx="1000" cy="500"/></a:xfrm></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
const docx = () =>
  pack({
    '[Content_Types].xml': '<Types><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    'word/document.xml': `<w:document ${W_NS}><w:body><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="28"/></w:rPr><w:t>Angebot für Kunden</w:t></w:r></w:p><w:p>${BLIP}</w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>40 €</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:p><w:r><w:t>Ende</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`,
    'word/_rels/document.xml.rels': '<Relationships><Relationship Id="rId5" Type="image" Target="media/bild.png"/></Relationships>',
    'word/media/bild.png': 'BILDDATEN',
  });
const fails = async (p: Promise<unknown>, m: string) => {
  try {
    await p;
  } catch (e) {
    expect((e as Error).message).toContain(m);
    return;
  }
  throw new Error('kein Fehler');
};
const blocks = async (b: Uint8Array) => (await Wd.readDocxBytes(b)).blocks;

describe('V194: Word formatieren (D3)', () => {
  it('Bereich fett: Lauf wird geteilt, Schriftgröße bleibt, Schema-Reihenfolge (b vor sz)', () => {
    const src = '<w:p><w:r w:rsidR="1"><w:rPr><w:sz w:val="28"/></w:rPr><w:t>Angebot für Kunden</w:t></w:r></w:p>';
    const out = F.formatRange(src, { from: 8, to: 11, prop: 'b', on: true });
    expect(X.textOf(X.parseXml(out))).toBe('Angebot für Kunden');
    expect(F.previewRuns(out)).toEqual([{ t: 'Angebot ' }, { t: 'für', b: true }, { t: ' Kunden' }]);
    expect(out).toContain('<w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t xml:space="preserve">für</w:t>');
    expect((out.match(/w:rsidR="1"/g) ?? []).length).toBe(3);
    expect(F.rangeHas(out, 8, 11, 'b')).toBe(true);
    expect(F.rangeHas(out, 7, 11, 'b')).toBe(false);
    // wieder aus: w:val="0" überstimmt eine fette Formatvorlage
    const off = F.formatRange(out, { from: 8, to: 11, prop: 'b', on: false });
    expect(F.previewRuns(off)).toEqual([{ t: 'Angebot für Kunden' }]);
    expect(off).toContain('<w:b w:val="0"/>');
  });
  it('leerer Bereich = ganzer Absatz; kursiv und unterstrichen über mehrere Läufe', () => {
    const src = '<w:p><w:r><w:t>Ein </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>fettes</w:t></w:r><w:r><w:t> Wort</w:t></w:r></w:p>';
    const all = F.formatRange(src, { from: 3, to: 3, prop: 'i', on: true });
    expect(F.previewRuns(all).every((r) => r.i)).toBe(true);
    const u = F.formatRange(src, { from: 2, to: 6, prop: 'u', on: true });
    expect(F.previewRuns(u)).toEqual([{ t: 'Ei' }, { t: 'n ', u: true }, { t: 'fe', b: true, u: true }, { t: 'ttes', b: true }, { t: ' Wort' }]);
    expect(u).toContain('<w:u w:val="single"/>');
    expect(F.withProp('<w:rPr><w:rFonts w:ascii="Arial"/><w:color w:val="FF0000"/></w:rPr>', 'i', true)).toBe('<w:rPr><w:rFonts w:ascii="Arial"/><w:i/><w:color w:val="FF0000"/></w:rPr>');
    expect(F.withProp('', 'b', true)).toBe('<w:rPr><w:b/></w:rPr>');
  });
  it('speichern mit Schritten: erst Text, dann Format – in dieser Reihenfolge', async () => {
    const bytes = await docx();
    const p = (await blocks(bytes))[0] as Wd.WPara;
    const out = await E.saveDocx(bytes, [{ s: p.src![0], e: p.src![1], old: p.ed!, text: 'Angebot für Stammkunden', steps: [{ text: 'Angebot für Stammkunden' }, { from: 12, to: 23, prop: 'b', on: true }] }]);
    const q = (await blocks(out))[0] as Wd.WPara;
    expect(q.runs).toEqual([{ t: 'Angebot für ' }, { t: 'Stammkunden', b: true }]);
    expect(q.align).toBe('center');
  });
});

describe('V194: Word Absätze einfügen und löschen (D3)', () => {
  it('neuer Absatz übernimmt Absatz- und Zeichenformat, nie den Abschnittswechsel', () => {
    const a = '<w:p><w:pPr><w:pStyle w:val="Liste"/><w:sectPr><w:pgSz/></w:sectPr></w:pPr><w:r><w:rPr><w:i/></w:rPr><w:t>x</w:t></w:r></w:p>';
    expect(F.newParagraph(a, 'Neu & mehr')).toBe('<w:p><w:pPr><w:pStyle w:val="Liste"/></w:pPr><w:r><w:rPr><w:i/></w:rPr><w:t xml:space="preserve">Neu &amp; mehr</w:t></w:r></w:p>');
    expect(F.newParagraph('<w:p/>', '')).toBe('<w:p></w:p>');
  });
  it('einfügen nach dem ersten Absatz, löschen; letzte Zeile einer Zelle und letzter Absatz werden nur geleert', async () => {
    const bytes = await docx();
    const bs = await blocks(bytes);
    const first = bs[0] as Wd.WPara;
    const cell = (bs[2] as Wd.WTable).rows[0].cells[0][0] as Wd.WPara;
    const last = bs[3] as Wd.WPara;
    const out = await E.saveDocx(bytes, [], {
      ins: [{ s: first.src![0], e: first.src![1], paras: [{ k: 'p', text: 'Zweiter' }, { k: 'p', text: 'Dritter' }] }],
      del: [
        { s: cell.src![0], e: cell.src![1], old: cell.ed! },
        { s: last.src![0], e: last.src![1], old: last.ed! },
      ],
    });
    const d = await Wd.readDocxBytes(out);
    expect(d.blocks.map((b) => (b.k === 'p' ? b.ed : 'T'))).toEqual(['Angebot für Kunden', 'Zweiter', 'Dritter', '', 'T', '']);
    expect((d.blocks[1] as Wd.WPara).align).toBe('center');
    expect(((d.blocks[4] as Wd.WTable).rows[0].cells[0][0] as Wd.WPara).ed).toBe('');
  });
  it('löschen eines normalen Absatzes nimmt ihn heraus; geänderte Datei wird erkannt', async () => {
    const bytes = await docx();
    const first = (await blocks(bytes))[0] as Wd.WPara;
    const out = await E.saveDocx(bytes, [], { del: [{ s: first.src![0], e: first.src![1], old: first.ed! }] });
    expect((await blocks(out))[0]).toMatchObject({ k: 'p', fixed: true });
    await fails(E.saveDocx(bytes, [], { del: [{ s: first.src![0], e: first.src![1], old: 'anders' }] }), 'inzwischen geändert');
  });
});

describe('V194: Word Bilder (D3)', () => {
  const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
  it('Bild ersetzen: neue Datei, neuer Verweis, Breite bleibt, Höhe nach Seitenverhältnis; altes Bild bleibt im Paket', async () => {
    const bytes = await docx();
    const pic = (await blocks(bytes))[1] as Wd.WPara;
    const out = await E.saveDocx(bytes, [], { pics: [{ s: pic.src![0], e: pic.src![1], nth: 0, pic: { bytes: png, ext: 'png', w: 200, h: 200, name: 'logo.png' } }] });
    const z = Z.readZip(out);
    expect(z.has('word/media/es-bild-1.png')).toBe(true);
    expect(z.has('word/media/bild.png')).toBe(true);
    expect([...(await Z.unzipEntry(z.get('word/media/es-bild-1.png')!))]).toEqual([...png]);
    const xml = (await Z.zipText(z, 'word/document.xml'))!;
    expect(xml).toContain('r:embed="rIdES1"');
    expect(xml).toContain('<wp:extent cx="1000" cy="1000"/>');
    expect((await Z.zipText(z, 'word/_rels/document.xml.rels'))!).toContain('Id="rIdES1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/es-bild-1.png"');
    expect((await Wd.readDocxBytes(out)).images).toEqual(['word/media/es-bild-1.png']);
  });
  it('Bild einfügen: eigener Absatz, Inhaltstyp ergänzt (jpg), höchstens 16 cm breit, eindeutige docPr-Id', async () => {
    const bytes = await docx();
    const first = (await blocks(bytes))[0] as Wd.WPara;
    const out = await E.saveDocx(bytes, [], { ins: [{ s: first.src![0], e: first.src![1], paras: [{ k: 'img', pic: { bytes: png, ext: 'jpg', w: 2000, h: 1000, name: 'Foto <1>.jpg' } }] }] });
    const z = Z.readZip(out);
    const ct = (await Z.zipText(z, '[Content_Types].xml'))!;
    expect(ct).toContain('<Default Extension="jpeg" ContentType="image/jpeg"/>');
    const d = await Wd.readDocxBytes(out);
    expect(d.blocks[1]).toMatchObject({ k: 'p', fixed: true, runs: [{ img: 'word/media/es-bild-1.jpeg', alt: 'Foto <1>.jpg' }] });
    const xml = (await Z.zipText(z, 'word/document.xml'))!;
    expect(xml).toContain(`<wp:extent cx="${F.MAX_CX}" cy="${F.MAX_CX / 2}"/>`);
    expect(xml).toContain('<wp:docPr id="8"');
    // ungültiges Bildformat
    await fails(E.saveDocx(bytes, [], { ins: [{ s: first.src![0], e: first.src![1], paras: [{ k: 'img', pic: { bytes: png, ext: 'webp', w: 1, h: 1, name: 'x' } }] }] }), 'PNG, JPG oder GIF');
  });
});

/** V204 (F-148 D3 erweitert): Absatzformat – Überschrift und Ausrichtung. */
describe('V204: Word Absatzformat', () => {
  it('paraFormat: pStyle zuerst, jc vor rPr, links nimmt jc weg, leeres pPr fällt weg', () => {
    const src = '<w:p><w:pPr><w:spacing w:after="0"/><w:rPr><w:b/></w:rPr></w:pPr><w:r><w:t>X</w:t></w:r></w:p>';
    const a = F.paraFormat(src, { styleId: 'berschrift1', align: 'justify' });
    expect(a).toBe('<w:p><w:pPr><w:pStyle w:val="berschrift1"/><w:spacing w:after="0"/><w:jc w:val="both"/><w:rPr><w:b/></w:rPr></w:pPr><w:r><w:t>X</w:t></w:r></w:p>');
    const b = F.paraFormat(a, { styleId: null, align: 'left' });
    expect(b).toBe(src);
    const c = F.paraFormat('<w:p><w:r><w:t>Y</w:t></w:r></w:p>', { align: 'right' });
    expect(c).toBe('<w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:t>Y</w:t></w:r></w:p>');
    expect(F.paraFormat('<w:p><w:pPr><w:jc w:val="right"/></w:pPr></w:p>', { align: 'left' })).toBe('<w:p></w:p>');
    expect(F.paraFormat('<w:p/>', { styleId: 'Heading2' })).toBe('<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr></w:p>');
  });

  it('speichern: Überschrift aus der Vorlage der Datei; fehlt sie, wird „heading n“ angelegt; Ausrichtung', async () => {
    const files = (styles?: string) =>
      pack({
        '[Content_Types].xml': '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        'word/document.xml': `<w:document ${W_NS}><w:body><w:p><w:r><w:t>Titel</w:t></w:r></w:p><w:p><w:r><w:t>Text</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`,
        'word/_rels/document.xml.rels': '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
        ...(styles ? { 'word/styles.xml': styles } : {}),
      });
    const de = `<w:styles ${W_NS}><w:style w:type="paragraph" w:styleId="Standard"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="berschrift1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>`;
    const run = async (bytes: Uint8Array, level: number) => {
      const [p, q] = (await blocks(bytes)) as Wd.WPara[];
      return E.saveDocx(bytes, [
        { s: p.src![0], e: p.src![1], old: p.ed!, text: p.ed!, steps: [{ para: { level } }] },
        { s: q.src![0], e: q.src![1], old: q.ed!, text: q.ed!, steps: [{ para: { align: 'center' } }] },
      ]);
    };
    const out = await run(await files(de), 1);
    expect(await Z.zipText(Z.readZip(out), 'word/document.xml')).toContain('<w:pStyle w:val="berschrift1"/>');
    const [h, t] = (await blocks(out)) as Wd.WPara[];
    expect([h.level, t.align]).toEqual([1, 'center']);
    // Stufe 2 fehlt in der Datei → wird angelegt und gelesen
    const out2 = await run(await files(de), 2);
    const st = (await Z.zipText(Z.readZip(out2), 'word/styles.xml'))!;
    expect(st).toContain('w:styleId="Heading2"><w:name w:val="heading 2"/>');
    expect(((await blocks(out2))[0] as Wd.WPara).level).toBe(2);
    // zurück auf Standard
    const out3 = await run(out, 0);
    expect(((await blocks(out3))[0] as Wd.WPara).level).toBeUndefined();
  });
});

describe('V204: Word ohne styles.xml', () => {
  it('Überschrift legt styles.xml mit Verweis und Inhaltstyp an', async () => {
    const bytes = await pack({
      '[Content_Types].xml': '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      'word/document.xml': `<w:document ${W_NS}><w:body><w:p><w:r><w:t>Titel</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`,
    });
    const p = (await blocks(bytes))[0] as Wd.WPara;
    const out = await E.saveDocx(bytes, [{ s: p.src![0], e: p.src![1], old: p.ed!, text: p.ed!, steps: [{ para: { level: 1 } }] }]);
    const z = Z.readZip(out);
    expect(await Z.zipText(z, 'word/_rels/document.xml.rels')).toContain('Target="styles.xml"');
    expect(await Z.zipText(z, '[Content_Types].xml')).toContain('PartName="/word/styles.xml"');
    expect(((await blocks(out))[0] as Wd.WPara).level).toBe(1);
  });
});
