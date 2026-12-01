/** F-253 Schritt 4 A (V229, Doc V225 R6 A): Gliederung aus PDF, Word und Markdown einlesen. */
import { describe, expect, it } from 'vitest';
import * as Oi from './outlineImport';
import * as Fk from './formKit';
import type { Workspace } from './types';
import type { WordDoc } from './docxRead';

const ws = (): Workspace => ({ panels: [], projects: [{ id: 'p1', name: 'Test' }] } as unknown as Workspace);
const enc = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);

/** Kleines PDF zusammensetzen: Objekte als Text, Ströme roh (ohne Filter) oder als Bytes mit Filter */
function pdf(objs: (string | { dict: string; data: Uint8Array })[]): Uint8Array {
  const parts: Uint8Array[] = [enc('%PDF-1.7\n')];
  objs.forEach((o, i) => {
    if (typeof o === 'string') parts.push(enc(`${i + 1} 0 obj\n${o}\nendobj\n`));
    else parts.push(enc(`${i + 1} 0 obj\n${o.dict.replace('>>', ` /Length ${o.data.length} >>`)}\nstream\n`), o.data, enc('\nendstream\nendobj\n'));
  });
  parts.push(enc('trailer\n<< /Root 1 0 R >>\n%%EOF\n'));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let k = 0;
  for (const p of parts) (out.set(p, k), (k += p.length));
  return out;
}
async function deflate(s: string): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate');
  const w = cs.writable.getWriter();
  void w.write(enc(s));
  void w.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}

describe('Gliederung einlesen (V229)', () => {
  it('trennt Nummer und Titel, auch mit Seitenzahl aus dem Inhaltsverzeichnis', () => {
    expect(Oi.splitNumber('4.3.1 Strategie')).toEqual({ chapter: '4.3.1', title: 'Strategie' });
    expect(Oi.splitNumber('2. Ziele ........ 12')).toEqual({ chapter: '2', title: 'Ziele' });
    expect(Oi.splitNumber('Einleitung')).toEqual({ chapter: '', title: 'Einleitung' });
  });
  it('Markdown: # -Überschriften werden Kapitel, Ebenen ohne Sprung, Codeblöcke zählen nicht', () => {
    const h = Oi.headingsFromMarkdown('# Leitfaden\n\n## 1 Ziele\n```\n# kein Kapitel\n```\n#### 1.1 Messbar\n## 2 Risiken\nRisiken\n-------\n');
    expect(h.map((x) => x.text)).toEqual(['Leitfaden', '1 Ziele', '1.1 Messbar', '2 Risiken', 'Risiken']);
    const p = Oi.proposeOutline(h.slice(1, 4), 'Leitfaden.md', 'markdown');
    expect(p.numbered).toBe(true);
    expect(p.items.map((x) => [x.chapter, x.title, x.depth])).toEqual([['1', 'Ziele', 0], ['1.1', 'Messbar', 1], ['2', 'Risiken', 0]]);
  });
  it('Text ohne #: nummerierte Zeilen, Sätze und Verzeichnis-Doppel fallen weg, „Inhaltsverzeichnis“ nicht vorgewählt', () => {
    const h = Oi.headingsFromMarkdown('Inhaltsverzeichnis\n1 Einleitung ..... 3\n2 Planung ..... 5\n1 Einleitung\nDas Projekt startet am 1. März.\n2 Planung\n2.1 Termine\n3 Diese Zeile ist ein ganzer Satz mit Punkt.\n');
    const p = Oi.proposeOutline([{ level: 1, text: 'Inhaltsverzeichnis' }, ...h], 'x', 'text');
    expect(p.items.map((x) => `${x.chapter} ${x.title}`.trim())).toEqual(['Inhaltsverzeichnis', '1 Einleitung', '2 Planung', '2.1 Termine']);
    expect(p.items[0].take).toBe(false);
    expect(p.items[3].depth).toBe(1);
  });
  it('Word: Absätze mit Überschrift-Formatvorlage, sonst nummerierte Absätze', () => {
    const doc = (paras: { level?: number; t: string }[]): WordDoc => ({ blocks: paras.map((p) => ({ k: 'p' as const, ...(p.level ? { level: p.level } : {}), runs: [{ t: p.t }] })), images: [], text: '', macros: false });
    const a = Oi.headingsFromWord(doc([{ level: 1, t: 'Scrum' }, { t: 'Text' }, { level: 2, t: 'Rollen' }, { level: 2, t: 'Events' }]));
    expect(a.styles).toBe(true);
    expect(Oi.proposeOutline(a.heads, 'Scrum', 'word-styles').items.map((x) => [x.title, x.depth])).toEqual([['Scrum', 0], ['Rollen', 1], ['Events', 1]]);
    const b = Oi.headingsFromWord(doc([{ t: '1 Auftrag' }, { t: 'Fließtext hier.' }, { t: '1.1 Umfang' }]));
    expect(b.styles).toBe(false);
    expect(b.heads.map((x) => x.text)).toEqual(['1 Auftrag', '1.1 Umfang']);
  });
  it('PDF: Lesezeichen (auch UTF-16) mit Tiefe; verschlüsselte PDFs werden nicht gelesen', async () => {
    const u16 = (s: string) => `<FEFF${[...s].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}>`;
    const file = pdf([
      '<< /Type /Catalog /Outlines 2 0 R /Pages 6 0 R >>',
      '<< /Type /Outlines /First 3 0 R >>',
      '<< /Title (1 Kontext) /Next 4 0 R /First 5 0 R >>',
      `<< /Title ${u16('2 Persönlich')} >>`,
      '<< /Title (1.1 Strategie) >>',
      '<< /Type /Pages /Kids [] /Count 0 >>',
    ]);
    const r = await Oi.headingsFromPdf(file);
    if (typeof r === 'string') throw new Error(r);
    expect(r.source).toBe('pdf-bookmarks');
    expect(r.heads).toEqual([{ level: 1, text: '1 Kontext' }, { level: 2, text: '1.1 Strategie' }, { level: 1, text: '2 Persönlich' }]);
    const enc2 = pdf(['<< /Type /Catalog >>', '<< /Filter /Standard >>']);
    const bin = new TextDecoder('latin1').decode(enc2).replace('trailer\n<< /Root 1 0 R >>', 'trailer\n<< /Root 1 0 R /Encrypt 2 0 R >>');
    expect(await Oi.headingsFromPdf(enc(bin))).toBe('encrypted');
    expect(await Oi.headingsFromPdf(enc('kein pdf'))).toBe('broken');
  });
  it('PDF ohne Lesezeichen: nummerierte Zeilen aus dem Seitentext (Flate, ToUnicode mit 2-Byte-Codes)', async () => {
    const cmap = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange 2 beginbfchar <0001> <0032> <0002> <00FC> endbfchar 1 beginbfrange <0010> <0012> <0041> endbfrange endcmap end end';
    const content = 'BT /F1 12 Tf 1 0 0 1 72 700 Tm (1 Einleitung) Tj 0 -20 Td (Das ist Flie\\337text.) Tj 0 -20 Td [(1.1 Zie) -20 (le)] TJ ET BT /F2 12 Tf 1 0 0 1 72 600 Tm <00010010> Tj 0 -14 Td <0002> Tj ET';
    const file = pdf([
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
      '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>',
      { dict: '<< /Filter /FlateDecode >>', data: await deflate(content) },
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      '<< /Type /Font /Subtype /Type0 /ToUnicode 7 0 R >>',
      { dict: '<< >>', data: enc(cmap) },
    ]);
    const r = await Oi.headingsFromPdf(file);
    if (typeof r === 'string') throw new Error(r);
    expect(r.source).toBe('pdf-text');
    expect(r.heads.map((h) => h.text)).toEqual(['1 Einleitung', '1.1 Ziele']);
    expect(Oi.parseToUnicode(cmap).map.get(0x11)).toBe('B');
  });
  it('Vorschlag → Vorlage: Deckblatt vorn, Blatt-Zuordnung behält das Blatt, sonst Textkapitel; Nummern bleiben', () => {
    const p = Oi.proposeOutline([{ level: 1, text: '1 Auftrag' }, { level: 2, text: '1.1 Ziele' }, { level: 1, text: '2 Umsetzung' }, { level: 1, text: 'Inhaltsverzeichnis' }], 'Firmen-Leitfaden', 'word-styles');
    p.items[1].sheet = 'goals';
    const t = Oi.templateFromProposal(ws(), p, 'tpl9');
    if (typeof t === 'string') throw new Error(t);
    expect(t.name).toBe('Firmen-Leitfaden');
    expect(t.auto).toBeUndefined();
    expect(t.forms.map((f) => f.id)).toEqual(['cover', 'imp-tpl9-1', 'goals', 'imp-tpl9-3']);
    const g = t.forms[2];
    expect([g.chapter, g.name, g.depth, g.source]).toEqual(['1.1', 'Ziele', 1, Fk.GPM_D.forms.find((f) => f.id === 'goals')!.source]);
    expect(t.forms[1]).toMatchObject({ chapter: '1', name: 'Auftrag', source: 'texts', layout: 'fields' });
    // geht durch die Prüfung beim Laden (Datei, Abgleich)
    expect(Fk.parseFormTemplates([t])[0].forms.length).toBe(4);
    // ohne Nummern zählt E-Sources selbst; nichts übernommen → Meldung
    const q = Oi.proposeOutline([{ level: 1, text: 'A' + 'uftrag' }, { level: 1, text: 'Abschluss' }], 'x', 'markdown');
    expect((Oi.templateFromProposal(ws(), q, 'z') as { auto?: true }).auto).toBe(true);
    expect(Oi.templateFromProposal(ws(), { ...q, items: q.items.map((x) => ({ ...x, take: false })) }, 'z')).toBe('empty');
  });
  it('Kopie der ICB 4.0 behält beim Laden die Gedankenstützen der Textkapitel', () => {
    const [t] = Fk.parseFormTemplates([{ ...Fk.ICB4, id: 'kopie' }]);
    const g = t.forms.find((f) => f.id === 'icb-4-3-1');
    expect(g?.guide?.length).toBe(3);
  });
  it('Dokumenttitel wird Name der Vorlage; passende Blätter werden vorgeschlagen (eindeutig, jedes nur einmal)', () => {
    const h = Oi.headingsFromMarkdown('# Firmen-Leitfaden PM\n## 1 Projektziele\n## 2 Risiken\n## 3 Planung\n## 4 Projektziele\n');
    const p = Oi.proposeOutline(h, 'datei', 'markdown');
    expect(p.name).toBe('Firmen-Leitfaden PM');
    expect(p.items.map((x) => [x.title, x.sheet])).toEqual([['Projektziele', 'goals'], ['Risiken', 'risks'], ['Planung', undefined], ['Projektziele', undefined]]);
  });
  it('erkennt die Dateiart', () => {
    expect([Oi.importKind('a.PDF'), Oi.importKind('b.docx'), Oi.importKind('c.md'), Oi.importKind('d.txt'), Oi.importKind('e.xlsx')]).toEqual(['pdf', 'word', 'markdown', 'markdown', null]);
    expect(Oi.baseName('ICB4_Baseline.pdf')).toBe('ICB4 Baseline');
  });
});
