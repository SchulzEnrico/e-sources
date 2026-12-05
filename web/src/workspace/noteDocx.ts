/**
 * V287 (F-272, Vorschlag Claude – Notizen → Dokumente): Aus einer Notiz ein Word-Dokument (.docx) machen – für die
 * Ausarbeitung einer Recherche. Überschriften werden „Überschrift 1–3“ (Word-Formatvorlagen „heading n“), Listen und
 * Aufgaben behalten ihr Zeichen (•, 1., ☐/☑︎), fett/kursiv/Code bleiben, Links sind in Word anklickbar, Verweise
 * `[[…]]` stehen als aktueller Titel da. Am Ende steht „Quellen“ mit Titel und Adresse jeder Quelle der Notiz.
 * Bilder bleiben im Gerätespeicher der Notiz (Hinweis „[Bild: …]“). Rein (ohne Browser), für Tests.
 */
import * as ND from './noteDoc';
import type { Note } from './types';
import { type ZipEntry, writeZip, zipEntryOf } from './zipRead';

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface NoteDocxText {
  /** Überschrift des Quellen-Abschnitts. */
  sources: string;
  /** Platzhalter für ein Bild im Text. */
  image: (alt: string) => string;
}

type Run = { text: string; b?: boolean; i?: boolean; code?: boolean; href?: string };

function runs(spans: ND.Span[], title: (id: string) => string | undefined, f: { b?: boolean; i?: boolean } = {}): Run[] {
  const out: Run[] = [];
  for (const s of spans) {
    if ('kids' in s) out.push(...runs(s.kids, title, { ...f, [s.t]: true }));
    else if (s.t === 'text') out.push({ text: s.text, ...f });
    else if (s.t === 'code') out.push({ text: s.text, ...f, code: true });
    else if (s.t === 'link') out.push({ text: s.text, href: s.href, ...f });
    else out.push({ text: title(s.id) ?? s.text, ...f });
  }
  return out;
}

class Body {
  xml: string[] = [];
  links: string[] = [];
  private runXml(r: Run): string {
    const pr = `${r.b ? '<w:b/>' : ''}${r.i ? '<w:i/>' : ''}${r.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>' : ''}${r.href ? '<w:rStyle w:val="Hyperlink"/>' : ''}`;
    const t = `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(r.text)}</w:t></w:r>`;
    if (!r.href) return t;
    this.links.push(r.href);
    return `<w:hyperlink r:id="rIdL${this.links.length}">${t}</w:hyperlink>`;
  }
  para(rs: Run[], p: { style?: string; prefix?: string; indent?: boolean } = {}) {
    const ppr = `${p.style ? `<w:pStyle w:val="${p.style}"/>` : ''}${p.indent ? '<w:ind w:left="360" w:hanging="360"/>' : ''}`;
    const all = p.prefix ? [{ text: p.prefix }, ...rs] : rs;
    this.xml.push(`<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${all.map((r) => this.runXml(r)).join('')}</w:p>`);
  }
}

/** Absätze und Links des Dokuments (ohne Paket) – für Tests lesbar. */
export function noteBody(n: Pick<Note, 'title' | 'text' | 'sources'>, tx: NoteDocxText, title: (id: string) => string | undefined = () => undefined): Body {
  const b = new Body();
  const blocks = ND.parseDoc(n.text ?? '');
  const head = (n.title ?? '').trim();
  // Regel: Der Titel steht genau einmal oben als Überschrift 1. Ohne eigenen Titel ist die erste Zeile der Titel
  // (wie in der Liste) – sie wird zur Überschrift; steht der Titel schon als erste Zeile im Text, nicht doppelt.
  const first = blocks.find((x) => x.text.trim() !== '' || (x.k !== 'p' && x.k !== 'img'));
  const firstPlain = first && (first.k === 'p' || first.k === 'h') ? ND.plainOf(ND.parseInline(first.text)).trim() : undefined;
  const titleBlock = first && firstPlain !== undefined && (!head || firstPlain === head) ? first : undefined;
  if (head && !titleBlock) b.para([{ text: head }], { style: 'Heading1' });
  let num = 0;
  for (const x of blocks) {
    if (x.k !== 'ol') num = 0;
    const rs = x.k === 'code' ? [{ text: x.text, code: true }] : runs(ND.parseInline(x.text), title);
    if (x === titleBlock) b.para(rs.map((r) => ({ ...r, b: false })), { style: 'Heading1' });
    else if (x.k === 'h') b.para(rs, { style: `Heading${Math.min(3, x.level ?? 1)}` });
    else if (x.k === 'li') b.para(rs, { prefix: '•\t', indent: true });
    else if (x.k === 'ol') b.para(rs, { prefix: `${++num}.\t`, indent: true });
    else if (x.k === 'task') b.para(rs, { prefix: `${x.done ? '☑︎' : '☐'}\t`, indent: true });
    else if (x.k === 'quote') b.para(rs, { style: 'Quote' });
    else if (x.k === 'img') b.para([{ text: tx.image(x.text), i: true }]);
    else b.para(rs);
  }
  const src = n.sources ?? [];
  if (src.length) {
    b.para([{ text: tx.sources }], { style: 'Heading2' });
    for (const s of src) b.para([{ text: s.title || s.url }, ...(s.title && s.url ? [{ text: ' – ' }, { text: s.url, href: ND.safeHref(s.url) }] : [])], { prefix: '•\t', indent: true });
  }
  if (!b.xml.length) b.para([]);
  return b;
}

const heading = (n: number, sz: number) =>
  `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${n === 1 ? 240 : 160}" w:after="80"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style>`;

/** Word-Dokument aus einer Notiz. */
export async function noteDocx(n: Pick<Note, 'title' | 'text' | 'sources'>, tx: NoteDocxText, title?: (id: string) => string | undefined): Promise<Uint8Array> {
  const b = noteBody(n, tx, title);
  const rels = b.links.map((h, i) => `<Relationship Id="rIdL${i + 1}" Type="${REL}/hyperlink" Target="${esc(h)}" TargetMode="External"/>`).join('');
  const files: Record<string, string> = {
    '[Content_Types].xml':
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
    '_rels/.rels': `<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/>${rels}</Relationships>`,
    'word/document.xml': `<w:document xmlns:w="${W}" xmlns:r="${REL}"><w:body>${b.xml.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1134" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    'word/styles.xml': `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${heading(1, 32)}${heading(2, 26)}${heading(3, 24)}<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="720"/></w:pPr><w:rPr><w:i/></w:rPr></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`,
  };
  const entries: ZipEntry[] = [];
  for (const [name, text] of Object.entries(files)) entries.push(await zipEntryOf(name, HEAD + text));
  return writeZip(entries);
}
