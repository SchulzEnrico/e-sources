/**
 * V190 (F-148 Stufe D2, Doc „V188 – Word und Excel im Portal“, W23–W26): Word und Excel ändern und speichern – ohne
 * Bibliothek. Grundsatz W26: **nur Geändertes wird ins Original-Paket geschrieben** – geänderte Teile (document.xml,
 * ein Tabellenblatt, workbook.xml) werden an genau den geänderten Stellen im Quelltext ersetzt, alle anderen Einträge
 * des ZIP-Pakets bleiben Byte für Byte (roh, schon gepackt) erhalten. Formatierung, Bilder, Makros, Kommentare usw.
 * bleiben so unberührt.
 *
 * Word: Text eines Absatzes (auch in Tabellenzellen, Überschriften, Listenpunkten). Der neue Text wird über den
 * gleichen Anfang und das gleiche Ende mit dem alten verglichen; nur der geänderte Teil landet im Lauf, in dem die
 * Änderung beginnt – so behalten fette oder kursive Wörter davor und danach ihr Format.
 * Excel: Werte, Text, WAHR/FALSCH, Datum (TT.MM.JJJJ), Formeln („=…“) und Blattnamen. Formeln rechnet Excel beim
 * nächsten Öffnen neu (W25: Kennzeichen `fullCalcOnLoad`, die Rechenkette `calcChain.xml` fällt weg – Excel baut sie neu).
 * Reine Funktionen (mit Test).
 */
import { readZip, unzipEntry, zipEntryOf, writeZip, type ZipEntry } from './zipRead';
import { elems, escapeXml, find, findAll, kid, kids, parseXml, textOf, unescapeXml, type XNode } from './officeXml';
import { docxMain, headingLevels } from './docxRead';
import { parseAddr, xlsxMain } from './xlsxRead';
import { type FVal, isErr, toFileFormula } from './formula';
import { parseRels, resolvePath } from './docxRead';
import * as F from './docFormat';
import * as XE from './xlsxEdit';

export class EditError extends Error {}

// ---------------------------------------------------------------- Paket

/** Neues Paket: Einträge in der alten Reihenfolge, geänderte Teile neu gepackt, `drop` entfällt, alles andere roh. */
export async function repack(z: Map<string, ZipEntry>, changed: Map<string, string | Uint8Array>, drop: Set<string> = new Set()): Promise<Uint8Array> {
  const out: ZipEntry[] = [];
  // V194 (D3): Bilder sind schon gepackt – sie gehen ungepackt (gespeichert) ins Paket
  const entry = (name: string, data: string | Uint8Array) => zipEntryOf(name, data, typeof data === 'string');
  for (const e of z.values()) {
    if (drop.has(e.name)) continue;
    const next = changed.get(e.name);
    out.push(next === undefined ? e : await entry(e.name, next));
  }
  for (const [name, data] of changed) if (!z.has(name)) out.push(await entry(name, data));
  return writeZip(out);
}

const textOfEntry = async (z: Map<string, ZipEntry>, name: string): Promise<string | undefined> => {
  const e = z.get(name);
  return e ? new TextDecoder().decode(await unzipEntry(e)) : undefined;
};

/** Ersetzt Stücke `[s, e)` eines Texts (beliebige Reihenfolge, ohne Überlappung). */
export function splice(src: string, parts: { s: number; e: number; text: string }[]): string {
  let out = src;
  for (const p of [...parts].sort((a, b) => b.s - a.s || b.e - a.e)) out = out.slice(0, p.s) + p.text + out.slice(p.e);
  return out;
}

// ---------------------------------------------------------------- Word

export interface WordEdit {
  /** Lage des Absatzes in document.xml (aus `WPara.src`) */
  s: number;
  e: number;
  /** Text beim Lesen (`WPara.ed`) – Schutz, falls sich die Datei inzwischen geändert hat */
  old: string;
  text: string;
  /** V194 (D3): Text und Format in der Reihenfolge der Eingabe (ersetzt dann `text`) */
  steps?: F.ParaStep[];
}

/** Ändert den Text eines Absatzes (Quelltext von `<w:p …>` bis `</w:p>`); nur die `w:t` werden angefasst. */
export function editParagraph(src: string, text: string): string {
  const p = elems(parseXml(src))[0];
  if (!p || p.n !== 'w:p') throw new EditError('kein Absatz');
  const clean = text.replace(/[\r\n]+/g, ' ');
  const ts = findAll(p, 'w:t');
  const olds = ts.map(textOf);
  const old = olds.join('');
  if (old === clean) return src;
  const t = (s: string) => `<w:t xml:space="preserve">${escapeXml(s)}</w:t>`;
  if (!ts.length) {
    if (!clean) return src;
    const run = `<w:r>${t(clean)}</w:r>`;
    const close = src.lastIndexOf('</w:p>');
    if (close >= 0) return src.slice(0, close) + run + src.slice(close);
    return src.replace(/\s*\/>\s*$/, `>${run}</w:p>`);
  }
  // gleicher Anfang, gleiches Ende – nur die Mitte ist neu
  let pre = 0;
  while (pre < old.length && pre < clean.length && old[pre] === clean[pre]) pre++;
  let suf = 0;
  while (suf < old.length - pre && suf < clean.length - pre && old[old.length - 1 - suf] === clean[clean.length - 1 - suf]) suf++;
  const mid = clean.slice(pre, clean.length - suf);
  const cut = old.length - suf;
  const starts: number[] = [];
  let pos = 0;
  for (const o of olds) (starts.push(pos), (pos += o.length));
  // Lauf, in dem die Änderung beginnt: der mit dem Zeichen vor der Stelle (Weitertippen behält dessen Format)
  let target = 0;
  if (pre > 0) target = olds.findIndex((o, i) => starts[i] < pre && pre <= starts[i] + o.length);
  if (target < 0) target = 0;
  const clamp = (x: number, len: number) => Math.max(0, Math.min(len, x));
  const parts = ts.map((node, i) => {
    const o = olds[i];
    const next = o.slice(0, clamp(pre - starts[i], o.length)) + (i === target ? mid : '') + o.slice(clamp(cut - starts[i], o.length));
    return next === o ? null : { s: node.s!, e: node.e!, text: t(next) };
  });
  return splice(src, parts.filter((x): x is { s: number; e: number; text: string } => !!x));
}

/** V194 (D3): neues Bild (Bytes, Endung, Größe in Bildpunkten, Dateiname als Alternativtext). */
export interface NewPic {
  bytes: Uint8Array;
  ext: string;
  w: number;
  h: number;
  name: string;
}
/** V194 (D3): neuer Absatz – Text oder Bild. */
export type NewPara = { k: 'p'; text: string } | { k: 'img'; pic: NewPic };
/** V194 (D3): Umbau – neue Absätze nach einem Absatz, gelöschte Absätze, ersetzte Bilder (`nth` im Absatz). */
export interface WordExtra {
  ins?: { s: number; e: number; paras: NewPara[] }[];
  del?: { s: number; e: number; old: string }[];
  pics?: { s: number; e: number; nth: number; pic: NewPic }[];
}

/**
 * Word speichern: Absätze ändern (Text, ab V194 auch Format in Schritten), neue Absätze und Bilder, Absätze löschen,
 * Bilder ersetzen. Neu gepackt werden nur document.xml und – bei Bildern – deren Verweise, [Content_Types].xml und die
 * neuen Bilddateien. Die letzte Zeile einer Tabellenzelle, der letzte Absatz und ein Absatz mit Abschnittswechsel
 * werden beim Löschen nur geleert (sonst wäre die Datei kaputt).
 */
export async function saveDocx(bytes: ArrayBuffer | Uint8Array, edits: WordEdit[], extra: WordExtra = {}): Promise<Uint8Array> {
  const z = readZip(bytes);
  const ct = (await textOfEntry(z, '[Content_Types].xml')) ?? '';
  const path = docxMain(ct);
  const xml = await textOfEntry(z, path);
  if (xml === undefined) throw new EditError('Kein Word-Dokument im Paket');
  const base = path.slice(0, path.lastIndexOf('/') + 1);
  const relsPath = `${base}_rels/${path.slice(base.length)}.rels`;
  let relsXml = (await textOfEntry(z, relsPath)) ?? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
  let types = ct;
  const changed = new Map<string, string | Uint8Array>();
  let docPr = F.nextDocPrId(xml);
  let picNo = 0;
  /** Bild ins Paket: Datei, Verweis, Inhaltstyp – gibt die Verweis-Id. */
  const addPic = (pic: NewPic): string => {
    const ext = pic.ext.toLowerCase() === 'jpg' ? 'jpeg' : pic.ext.toLowerCase();
    const mime = F.IMAGE_MIME[ext];
    if (!mime) throw new EditError(`Bildformat „${pic.ext}“ geht nicht – PNG, JPG oder GIF nehmen.`);
    let name = '';
    do name = `media/es-bild-${++picNo}.${ext}`;
    while (z.has(base + name) || changed.has(base + name));
    changed.set(base + name, pic.bytes);
    let rid = '';
    let k = picNo;
    do rid = `rIdES${k++}`;
    while (relsXml.includes(`Id="${rid}"`));
    relsXml = relsXml.replace(/<\/Relationships>\s*$/, `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${name}"/></Relationships>`);
    if (!new RegExp(`<Default\\b[^>]*Extension="${ext}"`, 'i').test(types)) types = types.replace(/<Types\b[^>]*>/, (m) => `${m}<Default Extension="${ext}" ContentType="${mime}"/>`);
    return rid;
  };
  // V204: Formatvorlage „Überschrift n“ der Datei – fehlt sie, wird sie in styles.xml angelegt (Word übersetzt den Namen)
  let stylesPath: string | null | undefined;
  let relsChanged = false;
  let stylesXml = '';
  const headingStyle = async (level: number): Promise<string | null> => {
    if (!level) return null;
    if (stylesPath === undefined) {
      const rel = findAll(parseXml(relsXml), 'Relationship').find((r) => (r.a.Type ?? '').endsWith('/styles'));
      stylesPath = rel ? resolvePath(base, rel.a.Target ?? '') : null;
      stylesXml = stylesPath ? ((await textOfEntry(z, stylesPath)) ?? '') : '';
      if (!stylesPath || !stylesXml) {
        // keine Formatvorlagen im Paket: styles.xml mit Verweis und Inhaltstyp anlegen
        stylesPath = `${base}styles.xml`;
        stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>';
        if (!rel) {
          relsXml = relsXml.replace(/<\/Relationships>\s*$/, '<Relationship Id="rIdESstyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
          relsChanged = true;
        }
        if (!types.includes(`PartName="/${stylesPath}"`)) types = types.replace(/<\/Types>\s*$/, `<Override PartName="/${stylesPath}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
        changed.set(stylesPath, stylesXml);
      }
    }
    for (const [id, l] of headingLevels(stylesXml)) if (l === level && !/^(title|titel)$/i.test(id)) return id;
    const id = `Heading${level}`;
    if (stylesXml.includes('</w:styles>')) {
      const sz = [32, 26, 24][level - 1] ?? 24;
      stylesXml = stylesXml.replace(/<\/w:styles>\s*$/, `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="heading ${level}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="60"/><w:outlineLvl w:val="${level - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style></w:styles>`);
      changed.set(stylesPath!, stylesXml);
    }
    return id;
  };
  const same = (piece: string, old: string) => {
    const p = elems(parseXml(piece))[0];
    return !!p && p.n === 'w:p' && findAll(p, 'w:t').map(textOf).join('') === old;
  };
  const stale = () => new EditError('Die Datei hat sich inzwischen geändert – bitte neu öffnen.');
  // Absätze, die beim Löschen nur geleert werden dürfen
  const keep = new Set<number>();
  const root = parseXml(xml);
  for (const tc of findAll(root, 'w:tc')) {
    const ps = kids(tc, 'w:p');
    if (ps.length && ps.every((p) => (extra.del ?? []).some((d) => d.s === p.s))) keep.add(ps[ps.length - 1].s!);
  }
  const body = find(root, 'w:body');
  const bodyPs = kids(body, 'w:p');
  if (bodyPs.length) keep.add(bodyPs[bodyPs.length - 1].s!);
  for (const p of findAll(root, 'w:p')) if (find(kid(p, 'w:pPr'), 'w:sectPr')) keep.add(p.s!);
  const del = new Map((extra.del ?? []).map((d) => [d.s, d]));
  const byStart = new Map<number, { s: number; e: number; edit?: WordEdit; pics: NonNullable<WordExtra['pics']> }>();
  const slot = (s: number, e: number) => byStart.get(s) ?? (byStart.set(s, { s, e, pics: [] }), byStart.get(s)!);
  for (const ed of edits) slot(ed.s, ed.e).edit = ed;
  for (const pc of extra.pics ?? []) slot(pc.s, pc.e).pics.push(pc);
  for (const d of del.values()) slot(d.s, d.e);
  const parts: { s: number; e: number; text: string }[] = [];
  for (const it of byStart.values()) {
    let piece = xml.slice(it.s, it.e);
    const d = del.get(it.s);
    if (it.edit && !same(piece, it.edit.old)) throw stale();
    if (d && !same(piece, d.old)) throw stale();
    if (d && !keep.has(it.s)) {
      parts.push({ s: it.s, e: it.e, text: '' });
      continue;
    }
    if (d) piece = editParagraph(piece, '');
    else if (it.edit?.steps?.length)
      for (const st of it.edit.steps)
        piece = 'text' in st ? editParagraph(piece, st.text) : 'para' in st ? F.paraFormat(piece, { ...(st.para.level !== undefined ? { styleId: await headingStyle(st.para.level) } : {}), ...(st.para.align ? { align: st.para.align } : {}) }) : F.formatRange(piece, st);
    else if (it.edit) piece = editParagraph(piece, it.edit.text);
    for (const pc of it.pics) piece = F.replaceImage(piece, pc.nth, addPic(pc.pic), pc.pic.w, pc.pic.h);
    parts.push({ s: it.s, e: it.e, text: piece });
  }
  for (const ins of extra.ins ?? []) {
    const anchor = xml.slice(ins.s, ins.e);
    if (!/^<w:p\b/.test(anchor)) throw stale();
    const text = ins.paras.map((np) => (np.k === 'p' ? F.newParagraph(anchor, np.text) : F.imageParagraph(addPic(np.pic), np.pic.w, np.pic.h, docPr++, np.pic.name))).join('');
    parts.push({ s: ins.e, e: ins.e, text });
  }
  changed.set(path, splice(xml, parts));
  if (picNo || relsChanged) changed.set(relsPath, relsXml);
  if (types !== ct) changed.set('[Content_Types].xml', types);
  return repack(z, changed);
}

// ---------------------------------------------------------------- Excel

export type CellValue = { k: 'empty' } | { k: 'num'; v: number } | { k: 'bool'; v: boolean } | { k: 'formula'; f: string; cached?: FVal } | { k: 'text'; t: string };

/** Excel-Seriennummer eines Datums (1900-System). */
export function dateSerial(y: number, m: number, d: number): number {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000);
}

/**
 * Eingabe wie in Excel (deutsch): „=SUMME(A1:A3)“ Formel, „1.234,5“ bzw. „12,5 %“ bzw. „99,90 €“ Zahl, „WAHR“/„FALSCH“,
 * „24.12.2026“ Datum (als Zahl, Format der Zelle bleibt), „'0815“ erzwingt Text, leer löscht den Inhalt.
 */
export function parseInput(input: string): CellValue {
  const s = input.trim();
  if (!s) return { k: 'empty' };
  if (input.startsWith("'")) return { k: 'text', t: input.slice(1) };
  if (s.startsWith('=') && s.length > 1) return { k: 'formula', f: s.slice(1) };
  if (/^(wahr|true)$/i.test(s)) return { k: 'bool', v: true };
  if (/^(falsch|false)$/i.test(s)) return { k: 'bool', v: false };
  const d = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  if (d) {
    const [dd, mm, yy] = [+d[1], +d[2], +d[3]];
    const dt = new Date(Date.UTC(yy, mm - 1, dd));
    if (dt.getUTCDate() === dd && dt.getUTCMonth() === mm - 1) return { k: 'num', v: dateSerial(yy, mm, dd) };
  }
  let n = s.replace(/\s*(€|EUR)$/i, '').replace(/^(€|EUR)\s*/i, '');
  const pct = /\s*%$/.test(n);
  n = n.replace(/\s*%$/, '').replace(/\s/g, '');
  let num: number | null = null;
  if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(n) || /^[-+]?\d+(,\d+)?$/.test(n)) num = Number(n.replace(/\./g, '').replace(',', '.'));
  else if (/^[-+]?\d*\.\d+$/.test(n) || /^[-+]?\d+(\.\d+)?[eE][-+]?\d+$/.test(n)) num = Number(n);
  if (num !== null && Number.isFinite(num)) return { k: 'num', v: pct ? num / 100 : num };
  return { k: 'text', t: input };
}

/** Quelltext einer Zelle; Stil `s` bleibt. Text als „inlineStr“ – die Liste gemeinsamer Texte bleibt unberührt. */
export function cellXml(a: string, style: string | undefined, v: CellValue): string {
  const st = style !== undefined ? ` s="${escapeXml(style)}"` : '';
  switch (v.k) {
    case 'empty':
      return `<c r="${a}"${st}/>`;
    case 'num':
      return `<c r="${a}"${st}><v>${v.v}</v></c>`;
    case 'bool':
      return `<c r="${a}"${st} t="b"><v>${v.v ? 1 : 0}</v></c>`;
    case 'formula': {
      // V193 (D3): mit dem selbst gerechneten Ergebnis – Vorschauen (Quick Look, Mail) zeigen sonst nichts
      const [t, val] = cachedXml(v.cached);
      return `<c r="${a}"${st}${t}><f>${escapeXml(v.f)}</f>${val}</c>`;
    }
    case 'text':
      return `<c r="${a}"${st} t="inlineStr"><is><t xml:space="preserve">${escapeXml(v.t)}</t></is></c>`;
  }
}

/** V193 (D3): Ergebnis einer Formel als `t`-Angabe und `<v>` (leer: ohne Wert, Excel rechnet beim Öffnen). */
function cachedXml(v: FVal | undefined): [string, string] {
  if (v === undefined || v === null) return ['', ''];
  if (isErr(v)) return [' t="e"', `<v>${escapeXml(v.err === '#ZIRKEL!' ? '#REF!' : v.err)}</v>`];
  if (typeof v === 'number') return ['', `<v>${v}</v>`];
  if (typeof v === 'boolean') return [' t="b"', `<v>${v ? 1 : 0}</v>`];
  return [' t="str"', `<v>${escapeXml(v)}</v>`];
}

/**
 * V193 (D3): Nur das gespeicherte Ergebnis einer Formelzelle ersetzen – Formel (auch gemeinsame), Stil und weitere
 * Angaben bleiben. Zelle ohne Formel: unverändert.
 */
export function setCached(xml: string, a: string, v: FVal): string {
  const at = parseAddr(a);
  const sd = at ? find(parseXml(xml), 'sheetData') : undefined;
  if (!at || !sd) return xml;
  const row = rowsOf(sd).find((x) => x.r === at.r);
  const cell = row ? cellsOf(row.node).find((x) => x.c === at.c) : undefined;
  const f = cell ? kid(cell.node, 'f') : undefined;
  if (!cell || !f || f.s === undefined || f.e === undefined || cell.node.s === undefined || cell.node.e === undefined) return xml;
  const [t, val] = cachedXml(v);
  const attrs = Object.entries(cell.node.a)
    .filter(([k]) => k !== 't')
    .map(([k, x]) => ` ${k}="${escapeXml(x)}"`)
    .join('');
  return xml.slice(0, cell.node.s) + `<c${attrs}${t}>${xml.slice(f.s, f.e)}${val}</c>` + xml.slice(cell.node.e);
}

/** Zeilen eines Blatts mit Nummer (auch ohne `r`). */
function rowsOf(sheetData: XNode): { node: XNode; r: number }[] {
  let n = 0;
  return kids(sheetData, 'row').map((node) => ((n = node.a.r ? +node.a.r : n + 1), { node, r: n }));
}
function cellsOf(row: XNode): { node: XNode; c: number }[] {
  let n = 0;
  return kids(row, 'c').map((node) => {
    const at = node.a.r ? parseAddr(node.a.r) : null;
    n = at ? at.c : n + 1;
    return { node, c: n };
  });
}

/** Setzt eine Zelle im Quelltext eines Tabellenblatts. Ausgangspunkt einer geteilten oder Matrix-Formel: Fehler. */
export function setCell(xml: string, a: string, v: CellValue): string {
  const at = parseAddr(a);
  if (!at) throw new EditError(`Adresse „${a}“ ungültig`);
  const A = a.toUpperCase().replace(/\$/g, '');
  const sd = find(parseXml(xml), 'sheetData');
  if (!sd || sd.s === undefined || sd.e === undefined) throw new EditError('Blatt ohne Daten');
  const rows = rowsOf(sd);
  const row = rows.find((x) => x.r === at.r);
  if (row) {
    const cells = cellsOf(row.node);
    const cell = cells.find((x) => x.c === at.c);
    if (cell) {
      const f = kid(cell.node, 'f');
      if (f && (f.a.t === 'array' || (f.a.t === 'shared' && f.a.ref))) throw new EditError(`${A} ist Ausgangspunkt einer gemeinsamen Formel – bitte in Excel ändern.`);
      return xml.slice(0, cell.node.s!) + cellXml(A, cell.node.a.s, v) + xml.slice(cell.node.e!);
    }
    if (v.k === 'empty') return xml;
    const after = cells.find((x) => x.c > at.c);
    if (after) return xml.slice(0, after.node.s!) + cellXml(A, undefined, v) + xml.slice(after.node.s!);
    const src = xml.slice(row.node.s!, row.node.e!);
    const close = src.lastIndexOf('</row>');
    const next = close >= 0 ? src.slice(0, close) + cellXml(A, undefined, v) + src.slice(close) : src.replace(/\s*\/>\s*$/, `>${cellXml(A, undefined, v)}</row>`);
    return xml.slice(0, row.node.s!) + next + xml.slice(row.node.e!);
  }
  if (v.k === 'empty') return xml;
  const fresh = `<row r="${at.r}">${cellXml(A, undefined, v)}</row>`;
  const later = rows.find((x) => x.r > at.r);
  if (later) return xml.slice(0, later.node.s!) + fresh + xml.slice(later.node.s!);
  const src = xml.slice(sd.s, sd.e);
  const close = src.lastIndexOf('</sheetData>');
  const next = close >= 0 ? src.slice(0, close) + fresh + src.slice(close) : `<sheetData>${fresh}</sheetData>`;
  return xml.slice(0, sd.s) + next + xml.slice(sd.e);
}

/** W25: Excel soll beim Öffnen neu rechnen. */
export function markRecalc(wbXml: string): string {
  const root = parseXml(wbXml);
  const calc = find(root, 'calcPr');
  if (calc && calc.s !== undefined && calc.e !== undefined) {
    const tag = wbXml.slice(calc.s, calc.e);
    const next = /fullCalcOnLoad="[^"]*"/.test(tag) ? tag.replace(/fullCalcOnLoad="[^"]*"/, 'fullCalcOnLoad="1"') : tag.replace(/^<calcPr/, '<calcPr fullCalcOnLoad="1"');
    return wbXml.slice(0, calc.s) + next + wbXml.slice(calc.e);
  }
  // Reihenfolge im Schema: … sheets, functionGroups, externalReferences, definedNames, calcPr …
  for (const name of ['definedNames', 'externalReferences', 'functionGroups', 'sheets']) {
    const n = find(root, name);
    if (n?.e !== undefined) return wbXml.slice(0, n.e) + '<calcPr fullCalcOnLoad="1"/>' + wbXml.slice(n.e);
  }
  return wbXml;
}

/** Erlaubter Blattname (Excel: 1–31 Zeichen, nicht : \ / ? * [ ], nicht mit ' am Rand). */
export function sheetNameProblem(name: string, others: string[]): string | null {
  const n = name.trim();
  if (!n) return 'Der Name darf nicht leer sein.';
  if (n.length > 31) return 'Höchstens 31 Zeichen.';
  if (/[:\\/?*[\]]/.test(n)) return 'Nicht erlaubt sind : \\ / ? * [ ].';
  if (/^'|'$/.test(n)) return 'Kein Apostroph am Anfang oder Ende.';
  if (others.some((o) => o.toLocaleLowerCase('de') === n.toLocaleLowerCase('de'))) return 'Diesen Namen hat schon ein anderes Blatt.';
  return null;
}

const quoteSheet = (n: string) => (/^[A-Za-z_][A-Za-z0-9_.]*$/.test(n) ? n : `'${n.replace(/'/g, "''")}'`);

/** Verweise „Alt!A1“ bzw. „'Alter Name'!A1“ in einer Formel (wie im XML, maskiert) auf den neuen Namen. */
export function renameInFormula(f: string, from: string, to: string): string {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const quoted = escapeXml(`'${from.replace(/'/g, "''")}'!`);
  const bare = escapeXml(`${from}!`);
  const repl = escapeXml(`${quoteSheet(to)}!`);
  let out = f.split(quoted).join(repl);
  if (/^[A-Za-z_][A-Za-z0-9_.]*$/.test(from)) out = out.replace(new RegExp(`(^|[^A-Za-z0-9_.'])${esc(bare)}`, 'g'), `$1${repl}`);
  return out;
}

export interface CellEdit {
  /** Index des Blatts in der Mappe */
  sheet: number;
  a: string;
  input: string;
}
export interface SheetRename {
  sheet: number;
  name: string;
}
/** V194 (D3): Format einer Zelle (fett, Zahlenformat). */
export interface FmtEdit extends XE.CellFmt {
  sheet: number;
  a: string;
}

/** V194 (D3): Teil „styles.xml“ der Mappe – fehlt er, wird er mit Verweis und Inhaltstyp angelegt. */
function stylesPart(relsXml: string | undefined, base: string): string | undefined {
  for (const r of findAll(parseXml(relsXml ?? ''), 'Relationship')) if ((r.a.Type ?? '').endsWith('/styles')) return resolvePath(base, r.a.Target ?? '');
  return undefined;
}

/** W25: Rechenkette weg (Excel baut sie beim Öffnen neu – sonst meldet es „Reparatur“, wenn Formeln wegfallen). */
function dropCalcChain(rels: Map<string, { target: string }>, relsXml: string | undefined, relsPath: string, ct: string, changed: Map<string, string | Uint8Array>, drop: Set<string>) {
  const chain = [...rels.entries()].find(([, r]) => r.target.endsWith('calcChain.xml'));
  if (!chain) return;
  drop.add(chain[1].target);
  const rx = (changed.get(relsPath) as string | undefined) ?? relsXml;
  if (rx) changed.set(relsPath, rx.replace(new RegExp(`<Relationship\\b[^>]*Id="${chain[0]}"[^>]*/>`), ''));
  const t = (changed.get('[Content_Types].xml') as string | undefined) ?? ct;
  changed.set('[Content_Types].xml', t.replace(/<Override\b[^>]*PartName="\/[^"]*calcChain\.xml"[^>]*\/>/, ''));
}

/** Excel speichern: Zellen und Blattnamen ändern; nur die betroffenen Blätter und workbook.xml werden neu gepackt. */
export async function saveXlsx(bytes: ArrayBuffer | Uint8Array, cells: CellEdit[], renames: SheetRename[] = [], values: Map<string, FVal> = new Map(), fmts: FmtEdit[] = []): Promise<Uint8Array> {
  const z = readZip(bytes);
  const ct = (await textOfEntry(z, '[Content_Types].xml')) ?? '';
  const wbPath = xlsxMain(ct);
  const base = wbPath.slice(0, wbPath.lastIndexOf('/') + 1);
  const relsPath = `${base}_rels/${wbPath.slice(base.length)}.rels`;
  let wb = await textOfEntry(z, wbPath);
  if (wb === undefined) throw new EditError('Keine Excel-Mappe im Paket');
  const relsXml = await textOfEntry(z, relsPath);
  const rels = parseRels(relsXml, base);
  const sheetNodes = findAll(find(parseXml(wb), 'sheets'), 'sheet');
  const partOf = (i: number) => {
    const n = sheetNodes[i];
    const rel = n ? rels.get(n.a['r:id']) : undefined;
    if (!rel) throw new EditError(`Blatt ${i + 1} fehlt`);
    return rel.target;
  };
  const changed = new Map<string, string | Uint8Array>();
  const read = async (part: string) => (changed.get(part) as string | undefined) ?? (await textOfEntry(z, part)) ?? '';
  const edited = new Set<string>();
  for (const c of cells) {
    const part = partOf(c.sheet);
    const key = `${c.sheet}!${c.a.toUpperCase()}`;
    edited.add(key);
    let v = parseInput(c.input);
    // V193 (D3): deutsche Eingabe („=SUMME(A1;A2)“) in die Schreibweise der Datei, mit gerechnetem Ergebnis
    if (v.k === 'formula') v = { k: 'formula', f: toFileFormula(v.f), cached: values.get(key) };
    changed.set(part, setCell(await read(part), c.a, v));
  }
  // V193 (D3): neu gerechnete Ergebnisse der übrigen Formelzellen
  for (const [key, v] of values) {
    if (edited.has(key)) continue;
    const [si, a] = key.split('!');
    const part = partOf(+si);
    const xml = await read(part);
    const next = setCached(xml, a, v);
    if (next !== xml) changed.set(part, next);
  }
  // Blattnamen (zuletzt, damit Formeln aus den Zellen mit umbenannt werden)
  const names = sheetNodes.map((n) => unescapeXml(n.a.name ?? ''));
  for (const r of renames) {
    const from = names[r.sheet];
    const to = r.name.trim();
    if (from === undefined || from === to) continue;
    const bad = sheetNameProblem(to, names.filter((_, i) => i !== r.sheet));
    if (bad) throw new EditError(bad);
    names[r.sheet] = to;
    const node = findAll(find(parseXml(wb), 'sheets'), 'sheet')[r.sheet];
    const tag = wb.slice(node.s!, node.e!).replace(/\bname="[^"]*"/, `name="${escapeXml(to)}"`);
    wb = wb.slice(0, node.s!) + tag + wb.slice(node.e!);
    const fix = (xml: string) => xml.replace(/(<(f|definedName)\b[^>]*>)([^<]*)(<\/\2>)/g, (_m, open: string, _n: string, body: string, close: string) => open + renameInFormula(body, from, to) + close);
    wb = fix(wb);
    for (let i = 0; i < sheetNodes.length; i++) {
      const part = partOf(i);
      const xml = await read(part);
      const next = fix(xml);
      if (next !== xml) changed.set(part, next);
    }
    const app = await read('docProps/app.xml');
    if (app.includes(`<vt:lpstr>${escapeXml(from)}</vt:lpstr>`)) changed.set('docProps/app.xml', app.split(`<vt:lpstr>${escapeXml(from)}</vt:lpstr>`).join(`<vt:lpstr>${escapeXml(to)}</vt:lpstr>`));
  }
  // V194 (D3): Format (fett, Zahlenformat) – neuer Zellstil als Kopie des bisherigen
  if (fmts.length) {
    let stPath = stylesPart(relsXml, base);
    let styles = stPath ? await read(stPath) : '';
    if (!stPath || !styles) {
      stPath = `${base}styles.xml`;
      styles = XE.EMPTY_STYLES;
      const rx = (changed.get(relsPath) as string | undefined) ?? relsXml ?? '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
      changed.set(relsPath, rx.replace(/<\/Relationships>\s*$/, '<Relationship Id="rIdESstyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'));
      const t = (changed.get('[Content_Types].xml') as string | undefined) ?? ct;
      changed.set('[Content_Types].xml', t.replace(/<\/Types>\s*$/, `<Override PartName="/${stPath}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`));
    }
    const memo = new Map<string, number>();
    for (const f of fmts) {
      if (f.b === undefined && f.i === undefined && f.u === undefined && f.nf === undefined && f.al === undefined && f.fill === undefined) continue;
      const part = partOf(f.sheet);
      const xml = await read(part);
      const r = XE.styleWith(styles, XE.cellStyleOf(xml, f.a), f, memo);
      styles = r.xml;
      changed.set(part, XE.setStyle(xml, f.a, r.xf));
    }
    changed.set(stPath, styles);
  }
  const drop = new Set<string>();
  if (cells.length) {
    wb = markRecalc(wb);
    dropCalcChain(rels, relsXml, relsPath, ct, changed, drop);
  }
  if (cells.length || renames.length) changed.set(wbPath, wb);
  return repack(z, changed, drop);
}

/**
 * V194 (D3): Zeilen bzw. Spalten einfügen (`n` > 0, vor `at`) oder löschen (`n` < 0, ab `at`) in Blatt `sheet` – wie in
 * Excel. Zieht Formeln auf allen Blättern und Namen mit; Excel rechnet beim Öffnen neu. Blätter mit Tabellen,
 * Diagrammen, Bildern, Notizen oder Pivot-Tabellen: Fehler mit Hinweis (in Excel umbauen).
 */
export async function shiftXlsx(bytes: ArrayBuffer | Uint8Array, sheet: number, axis: XE.Axis, at: number, n: number): Promise<Uint8Array> {
  if (!n || at < 1) return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const z = readZip(bytes);
  const ct = (await textOfEntry(z, '[Content_Types].xml')) ?? '';
  const wbPath = xlsxMain(ct);
  const base = wbPath.slice(0, wbPath.lastIndexOf('/') + 1);
  const relsPath = `${base}_rels/${wbPath.slice(base.length)}.rels`;
  let wb = await textOfEntry(z, wbPath);
  if (wb === undefined) throw new EditError('Keine Excel-Mappe im Paket');
  const relsXml = await textOfEntry(z, relsPath);
  const rels = parseRels(relsXml, base);
  const sheetNodes = findAll(find(parseXml(wb), 'sheets'), 'sheet');
  const parts = sheetNodes.map((s) => rels.get(s.a['r:id'])?.target);
  const names = sheetNodes.map((s) => unescapeXml(s.a.name ?? ''));
  const part = parts[sheet];
  if (!part) throw new EditError(`Blatt ${sheet + 1} fehlt`);
  const xml = (await textOfEntry(z, part)) ?? '';
  const dir = part.slice(0, part.lastIndexOf('/') + 1);
  const bad = XE.shiftBlocker(xml, (await textOfEntry(z, `${dir}_rels/${part.slice(dir.length)}.rels`)) ?? '');
  if (bad) throw new EditError(bad);
  const changed = new Map<string, string | Uint8Array>();
  changed.set(part, XE.shiftSheetXml(xml, names[sheet], axis, at, n));
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (i === sheet || !p) continue;
    const other = (await textOfEntry(z, p)) ?? '';
    const next = XE.shiftOtherXml(other, names[i], names[sheet], axis, at, n);
    if (next !== other) changed.set(p, next);
  }
  wb = markRecalc(XE.shiftOtherXml(wb, '', names[sheet], axis, at, n));
  changed.set(wbPath, wb);
  const drop = new Set<string>();
  dropCalcChain(rels, relsXml, relsPath, ct, changed, drop);
  return repack(z, changed, drop);
}
