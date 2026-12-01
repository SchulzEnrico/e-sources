import { describe, expect, it } from 'vitest';
import * as B from './blankDoc';
import * as Z from './zipRead';
import * as Wd from './docxRead';
import * as Xl from './xlsxRead';
import * as E from './docEdit';

/** F-258 (V235): leeres Text-Dokument und leere Tabelle – lesbar, bearbeitbar, speicherbar. */
describe('F-258 leere Dokumente', () => {
  it('Text-Dokument: ein leerer Absatz, Text schreiben und wieder lesen', async () => {
    const bytes = await B.blankDocx();
    const z = Z.readZip(bytes);
    expect([...z.keys()].sort()).toEqual(['[Content_Types].xml', '_rels/.rels', 'word/_rels/document.xml.rels', 'word/document.xml', 'word/styles.xml']);
    const d = await Wd.readDocxBytes(bytes);
    expect(d.text.trim()).toBe('');
    const p = d.blocks[0] as Wd.WPara;
    expect(p.src).toBeTruthy();
    const out = await E.saveDocx(bytes, [{ s: p.src![0], e: p.src![1], old: p.ed ?? '', text: 'Erster Satz' }]);
    expect((await Wd.readDocxBytes(out)).text).toContain('Erster Satz');
  });
  it('Tabelle: ein Blatt mit Namen, Zellen schreiben und wieder lesen', async () => {
    const bytes = await B.blankXlsx('Tabelle1');
    const wb = await Xl.readXlsxBytes(bytes);
    expect(wb.sheets.map((s) => s.name)).toEqual(['Tabelle1']);
    expect(wb.sheets[0].rows).toBe(0);
    const out = await E.saveXlsx(bytes, [{ sheet: 0, a: 'A1', input: 'Kosten' }, { sheet: 0, a: 'B2', input: '42' }]);
    const wb2 = await Xl.readXlsxBytes(out);
    expect(wb2.sheets[0].cells.A1.v).toBe('Kosten');
    expect(wb2.sheets[0].cells.B2.v).toBe('42');
    expect((await B.blankXlsx('A&B <x>')).length).toBeGreaterThan(0);
  });
  it('freier Name: zählt hoch, ohne Groß/klein zu unterscheiden', () => {
    expect(B.freeName('Neues Dokument', 'docx', [])).toBe('Neues Dokument.docx');
    expect(B.freeName('Neues Dokument', 'docx', ['neues dokument.docx', 'Neues Dokument 2.docx'])).toBe('Neues Dokument 3.docx');
    expect(B.freeName('Neue Tabelle', 'xlsx', ['Neues Dokument.docx'])).toBe('Neue Tabelle.xlsx');
  });
});
