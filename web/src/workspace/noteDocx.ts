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
  /** `indent`: true bzw. 0 = erste Listenebene, Zahl = tiefere Ebene (V332, Unterlisten) */
  para(rs: Run[], p: { style?: string; prefix?: string; indent?: boolean | number } = {}) {
    const lv = p.indent === true ? 0 : typeof p.indent === 'number' ? p.indent : -1;
    const ppr = `${p.style ? `<w:pStyle w:val="${p.style}"/>` : ''}${lv >= 0 ? `<w:ind w:left="${360 * (lv + 1)}" w:hanging="360"/>` : ''}`;
    const all = p.prefix ? [{ text: p.prefix }, ...rs] : rs;
    this.xml.push(`<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${all.map((r) => this.runXml(r)).join('')}</w:p>`);
  }
}

type Src = NonNullable<Note['sources']>[number];
type NoteLike = Pick<Note, 'title' | 'text' | 'sources'>;

/**
 * Eine Notiz in den Körper schreiben. `top` ist die Ebene ihres Titels (1 = eigenes Dokument, 2 = Kapitel, 3 = Unterkapitel);
 * Überschriften im Text rücken um dieselbe Stufe tiefer (höchstens Überschrift 4). Gibt zurück, ob etwas geschrieben wurde.
 */
function addNote(b: Body, n: NoteLike, tx: NoteDocxText, title: (id: string) => string | undefined, top: number, untitled?: string, mark?: string): boolean {
  const blocks = ND.parseDoc(n.text ?? '');
  const head = (n.title ?? '').trim();
  // Regel: Der Titel steht genau einmal oben als Überschrift. Ohne eigenen Titel ist die erste Zeile der Titel
  // (wie in der Liste) – sie wird zur Überschrift; steht der Titel schon als erste Zeile im Text, nicht doppelt.
  const first = blocks.find((x) => x.text.trim() !== '' || (x.k !== 'p' && x.k !== 'img'));
  if (!head && !first) return false;
  const firstPlain = first && (first.k === 'p' || first.k === 'h') ? ND.plainOf(ND.parseInline(first.text)).trim() : undefined;
  const titleBlock = first && firstPlain !== undefined && (!head || firstPlain === head) ? first : undefined;
  const hTop = `Heading${Math.min(4, top)}`;
  // V289 (F-272): Aufgaben tragen ihren Haken ☐/☑︎ vor dem Titel – wie in der To-do-Liste
  const pre = mark ? `${mark} ` : undefined;
  if (head && !titleBlock) b.para([{ text: head }], { style: hTop, prefix: pre });
  else if (!head && !titleBlock && untitled) b.para([{ text: untitled }], { style: hTop, prefix: pre });
  // V332 (Unterlisten): Ebenen eingerückt, Nummern als Gliederung wie im Editor (1. / 1.1 / 1.1.1)
  const nums = ND.listNums(blocks);
  for (const [i, x] of blocks.entries()) {
    const lv = x.ind ?? 0;
    const lab = nums[i]?.label ?? '1';
    const rs = x.k === 'code' ? [{ text: x.text, code: true }] : runs(ND.parseInline(x.text), title);
    if (x === titleBlock) b.para(rs.map((r) => ({ ...r, b: false })), { style: hTop, prefix: pre });
    else if (x.k === 'h') b.para(rs, { style: `Heading${Math.min(4, (x.level ?? 1) + top - 1)}` });
    else if (x.k === 'li') b.para(rs, { prefix: `${['•', '◦', '▪\uFE0E'][lv % 3]}\t`, indent: lv });
    else if (x.k === 'ol') b.para(rs, { prefix: `${lab.includes('.') ? lab : `${lab}.`}\t`, indent: lv });
    else if (x.k === 'task') b.para(rs, { prefix: `${x.done ? '☑︎' : '☐'}\t`, indent: lv });
    else if (x.k === 'quote') b.para(rs, { style: 'Quote' });
    else if (x.k === 'img') b.para([{ text: tx.image(x.text), i: true }]);
    else b.para(rs);
  }
  return true;
}

function addSources(b: Body, src: Src[], tx: NoteDocxText) {
  if (!src.length) return;
  b.para([{ text: tx.sources }], { style: 'Heading2' });
  for (const s of src) b.para([{ text: s.title || s.url }, ...(s.title && s.url ? [{ text: ' – ' }, { text: s.url, href: ND.safeHref(s.url) }] : [])], { prefix: '•\t', indent: true });
}

/** Absätze und Links des Dokuments (ohne Paket) – für Tests lesbar. */
export function noteBody(n: NoteLike, tx: NoteDocxText, title: (id: string) => string | undefined = () => undefined): Body {
  const b = new Body();
  addNote(b, n, tx, title, 1);
  addSources(b, n.sources ?? [], tx);
  if (!b.xml.length) b.para([]);
  return b;
}

/**
 * V288 (F-272): eine Notiz eines Sheets mit ihrer Tiefe (0 = oben, 1 = Unter-Notiz …) – oder ein Abschnitt ohne Notiz
 * (`section`, z. B. eine Kanban-Spalte), der als Überschrift auf Ebene `depth` steht.
 */
export type NoteChapter = { note: NoteLike; depth: number; done?: boolean } | { section: string; depth: number };

/** V289 (F-272): Haken einer Aufgabe im Dokument – ☑︎ erledigt, ☐ offen (U+FE0E: Text-, nicht Emoji-Darstellung). */
export const CHECK_DONE = '☑\uFE0E';
export const CHECK_OPEN = '☐';

/**
 * V288 (F-272, Vorschlag Claude): Ein ganzes Sheet (z. B. Notizblock einer Recherche) als ein Dokument – oben der Name
 * des Sheets als Überschrift 1, je Notiz ein Kapitel (Überschrift 2, Unter-Notizen Überschrift 3), leere Notizen
 * fallen weg. Die Quellen aller Notizen stehen einmal gesammelt am Ende (gleiche Adresse nur einmal).
 */
export function notesBody(name: string, chapters: NoteChapter[], tx: NoteDocxText & { untitled: string }, title: (id: string) => string | undefined = () => undefined): Body {
  const b = new Body();
  b.para([{ text: name }], { style: 'Heading1' });
  const src: Src[] = [];
  const seen = new Set<string>();
  for (const c of chapters) {
    if ('section' in c) {
      b.para([{ text: c.section }], { style: `Heading${2 + Math.min(2, c.depth)}` });
      continue;
    }
    const mark = c.done === undefined ? undefined : c.done ? CHECK_DONE : CHECK_OPEN;
    if (!addNote(b, c.note, tx, title, 2 + Math.min(2, c.depth), tx.untitled, mark)) continue;
    for (const s of c.note.sources ?? []) {
      const key = (s.url || s.title || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      src.push(s);
    }
  }
  addSources(b, src, tx);
  return b;
}

/**
 * V288 (F-272): Kapitel eines Kanban-Boards – je aktive Spalte ein Abschnitt (Überschrift 2), ihre Karten eine Stufe
 * tiefer; archivierte Spalten fehlen, leere Spalten auch.
 */
export function boardChapters<T extends NoteLike & { id: string; parent?: string }>(cols: { name: string; ids: string[] }[], byId: (id: string) => T | undefined): NoteChapter[] {
  const out: NoteChapter[] = [];
  for (const c of cols) {
    const notes = c.ids.map(byId).filter((n): n is T => !!n);
    if (!notes.length) continue;
    out.push({ section: c.name, depth: 0 });
    for (const k of chaptersOf(notes)) out.push({ note: k.note, depth: k.depth + 1 });
  }
  return out;
}

/**
 * V288 (F-272): Reihenfolge der Kapitel eines Sheets – wie in der Liste, Unter-Notizen direkt hinter ihrer Eltern-Notiz
 * (auch wenn sie in der Liste woanders stehen). Notizen ohne Eltern im Sheet gelten als oben.
 */
export function chaptersOf<T extends NoteLike & { id: string; parent?: string }>(notes: T[]): { note: T; depth: number }[] {
  const ids = new Set(notes.map((n) => n.id));
  const kids = new Map<string, T[]>();
  for (const n of notes) if (n.parent && ids.has(n.parent) && n.parent !== n.id) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n]);
  const out: { note: T; depth: number }[] = [];
  const done = new Set<string>();
  const walk = (n: T, depth: number) => {
    if (done.has(n.id)) return;
    done.add(n.id);
    out.push({ note: n, depth });
    for (const k of kids.get(n.id) ?? []) walk(k, depth + 1);
  };
  for (const n of notes) if (!n.parent || !ids.has(n.parent)) walk(n, 0);
  for (const n of notes) walk(n, 0);
  return out;
}

/**
 * V289 (F-272, Vorschlag Claude): Kapitel eines Aufgaben-Sheets mit Haken. `isDone` sagt, ob eine Aufgabe erledigt ist;
 * mit `openOnly` fallen erledigte Aufgaben weg – samt ihren Unter-Aufgaben (sie gehören zur erledigten Sache). Kanban-
 * Spalten, die dadurch leer werden, fehlen ebenfalls.
 */
export function taskChapters<T extends NoteLike & { id: string; parent?: string }>(
  chapters: NoteChapter[],
  isDone: (n: T) => boolean,
  openOnly = false,
): NoteChapter[] {
  const out: NoteChapter[] = [];
  let skipBelow = -1;
  let section: NoteChapter | undefined;
  for (const c of chapters) {
    if ('section' in c) {
      skipBelow = -1;
      section = c;
      continue;
    }
    if (skipBelow >= 0 && c.depth > skipBelow) continue;
    skipBelow = -1;
    const done = isDone(c.note as T);
    if (openOnly && done) {
      skipBelow = c.depth;
      continue;
    }
    if (section) out.push(section), (section = undefined);
    out.push({ ...c, done });
  }
  return out;
}

const heading = (n: number, sz: number) =>
  `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${n === 1 ? 240 : 160}" w:after="80"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style>`;

/** Word-Dokument aus einer Notiz. */
export function noteDocx(n: NoteLike, tx: NoteDocxText, title?: (id: string) => string | undefined): Promise<Uint8Array> {
  return pack(noteBody(n, tx, title));
}

/** V288 (F-272): Word-Dokument aus mehreren Notizen (Kapitel). */
export function notesDocx(name: string, chapters: NoteChapter[], tx: NoteDocxText & { untitled: string }, title?: (id: string) => string | undefined): Promise<Uint8Array> {
  return pack(notesBody(name, chapters, tx, title));
}

async function pack(b: Body): Promise<Uint8Array> {
  const rels = b.links.map((h, i) => `<Relationship Id="rIdL${i + 1}" Type="${REL}/hyperlink" Target="${esc(h)}" TargetMode="External"/>`).join('');
  const files: Record<string, string> = {
    '[Content_Types].xml':
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
    '_rels/.rels': `<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/>${rels}</Relationships>`,
    'word/document.xml': `<w:document xmlns:w="${W}" xmlns:r="${REL}"><w:body>${b.xml.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1134" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    'word/styles.xml': `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${heading(1, 32)}${heading(2, 26)}${heading(3, 24)}${heading(4, 22)}<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="720"/></w:pPr><w:rPr><w:i/></w:rPr></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`,
  };
  const entries: ZipEntry[] = [];
  for (const [name, text] of Object.entries(files)) entries.push(await zipEntryOf(name, HEAD + text));
  return writeZip(entries);
}
