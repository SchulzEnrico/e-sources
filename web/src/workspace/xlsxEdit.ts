/**
 * V194 (F-148 Stufe D3, Doc „V188 – Word und Excel im Portal“, W1/W26): Excel formatieren und umbauen – ohne Bibliothek.
 * - Format: fett und Zahlenformat einer Zelle. Neuer Zellstil in styles.xml (Kopie des bisherigen Stils der Zelle, nur
 *   Schrift bzw. Zahlenformat anders) – Rahmen, Füllung, Ausrichtung bleiben.
 * - Zeilen bzw. Spalten einfügen und löschen wie in Excel: Zellen, Formeln (auf allen Blättern), Namen, verbundene
 *   Zellen, Spaltenbreiten, bedingte Formate, Gültigkeiten, Links und Filter ziehen mit. Blätter mit Tabellen,
 *   Diagrammen, Bildern, Notizen oder Pivot-Tabellen bleiben unberührt (Hinweis: in Excel umbauen) – deren Lage steckt
 *   in eigenen Teilen, die E-Sources nicht sicher nachziehen kann.
 * Grundsatz W26 gilt weiter: nur geänderte Teile werden neu gepackt.
 * Reine Funktionen (mit Test).
 */
import { escapeXml, find, findAll, kid, kids, parseXml, textOf, unescapeXml, type XNode } from './officeXml';
import { moveRefs, shiftFormula } from './formula';
import { addr, fillColorOf, parseAddr } from './xlsxRead';

export class SheetEditError extends Error {}

// ---------------------------------------------------------------- Zahlenformate

export interface NumFormat {
  id: string;
  /** Code wie in Excel (Datei-Schreibweise) */
  code: string;
  /** eingebaute Nummer in Excel; fehlt = eigenes Format */
  builtin?: number;
  name: string;
  hint: string;
}

/** Die üblichen Zahlenformate (deutsche Anzeige). */
export const NUM_FORMATS: NumFormat[] = [
  { id: 'general', code: 'General', builtin: 0, name: 'Standard', hint: 'Wie eingegeben (Excel: Standard)' },
  { id: 'int', code: '0', builtin: 1, name: 'Zahl 1234', hint: 'Ganze Zahl ohne Tausenderpunkt' },
  { id: 'num2', code: '#,##0.00', builtin: 4, name: 'Zahl 1.234,50', hint: 'Zwei Nachkommastellen, Tausenderpunkt' },
  { id: 'eur', code: '#,##0.00\\ "€"', name: 'Euro 1.234,50 €', hint: 'Währung Euro, zwei Nachkommastellen' },
  { id: 'pct', code: '0%', builtin: 9, name: 'Prozent 12 %', hint: 'Prozent ohne Nachkommastellen (0,12 → 12 %)' },
  { id: 'pct2', code: '0.00%', builtin: 10, name: 'Prozent 12,50 %', hint: 'Prozent mit zwei Nachkommastellen' },
  { id: 'date', code: 'dd.mm.yyyy', builtin: 14, name: 'Datum 24.12.2026', hint: 'Datum (Excel: kurzes Datum)' },
  { id: 'time', code: 'hh:mm', builtin: 20, name: 'Uhrzeit 13:45', hint: 'Stunden und Minuten' },
  { id: 'text', code: '@', builtin: 49, name: 'Text', hint: 'Inhalt bleibt Text (auch Ziffern)' },
];

/** Welches der üblichen Formate ist das? (`null` = eigenes Format aus der Datei) */
export function numFormatOf(code: string | undefined): NumFormat | null {
  const c = code ?? 'General';
  return NUM_FORMATS.find((f) => f.code === c || (f.id === 'eur' && /^#,##0\.00\\?\s*"?€"?$/.test(c)) || (f.id === 'general' && /^general$/i.test(c))) ?? null;
}

// ---------------------------------------------------------------- Zellstile

export interface CellFmt {
  /** fett an/aus; fehlt = bleibt */
  b?: boolean;
  /** V204: kursiv an/aus */
  i?: boolean;
  /** V204: unterstrichen an/aus */
  u?: boolean;
  /** Zahlenformat (`NUM_FORMATS[].id`); fehlt = bleibt */
  nf?: string;
  /** V204: waagerechte Ausrichtung (`general` = wie Excel: Zahlen rechts, Text links) */
  al?: CellAlign;
  /** V204: Füllfarbe `RRGGBB` (Großbuchstaben) oder `none` */
  fill?: string;
}
export type CellAlign = 'general' | 'left' | 'center' | 'right';
export const CELL_ALIGNS: CellAlign[] = ['general', 'left', 'center', 'right'];
/** V204: Füllfarben zur Auswahl – hell genug, dass schwarze Schrift lesbar bleibt (Kontrast ≥ 7 : 1). */
export const FILL_COLORS: { id: string; name: string }[] = [
  { id: 'none', name: 'Keine Füllung' },
  { id: 'FFF2CC', name: 'Gelb' },
  { id: 'E2EFDA', name: 'Grün' },
  { id: 'DDEBF7', name: 'Blau' },
  { id: 'FCE4D6', name: 'Orange' },
  { id: 'F8CBAD', name: 'Rot' },
  { id: 'EDEDED', name: 'Grau' },
];

/** Leere Stil-Datei, falls eine Mappe keine hat. */
export const EMPTY_STYLES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

const on = (x: XNode | undefined) => !!x && !['0', 'false'].includes(x.a.val ?? '');

/** Ist der Zellstil `xf` fett? */
export function styleBold(styles: string, xf: number): boolean {
  const st = parseXml(styles);
  const x = kids(find(st, 'cellXfs'), 'xf')[xf];
  const font = kids(find(st, 'fonts'), 'font')[+(x?.a.fontId ?? 0)];
  return on(kid(font, 'b'));
}

/** Hängt ein Element ans Ende eines Containers (`<fonts count="n">…</fonts>`) und zählt `count` hoch; gibt den Index. */
function append(xml: string, container: string, child: string, piece: string): { xml: string; index: number } {
  const root = parseXml(xml);
  const box = find(root, container);
  if (!box || box.s === undefined || box.e === undefined) throw new SheetEditError(`styles.xml ohne ${container}`);
  const index = kids(box, child).length;
  let src = xml.slice(box.s, box.e);
  src = src.endsWith('/>') ? src.replace(/\s*\/>$/, `>${piece}</${container}>`) : src.replace(new RegExp(`</${container}>$`), `${piece}</${container}>`);
  src = /\bcount="\d*"/.test(src.slice(0, src.indexOf('>'))) ? src.replace(/\bcount="\d*"/, `count="${index + 1}"`) : src.replace(`<${container}`, `<${container} count="${index + 1}"`);
  return { xml: xml.slice(0, box.s) + src + xml.slice(box.e), index };
}

/** Setzt bzw. ersetzt ein Attribut im Start-Tag eines Elements. */
const withAttr = (tag: string, name: string, value: string) => {
  const open = /^<[^>]*?(?=\/?>)/.exec(tag)?.[0] ?? '';
  const re = new RegExp(`(\\s)${name}="[^"]*"`);
  const next = re.test(open) ? open.replace(re, `$1${name}="${value}"`) : `${open} ${name}="${value}"`;
  return next + tag.slice(open.length);
};

/**
 * Neuer Zellstil aus `base` mit anderem Format. `memo` merkt sich innerhalb eines Speicherns schon angelegte Stile
 * (gleiche Kombination = gleicher Stil). Gibt die neue styles.xml und die Nummer des Stils.
 */
export function styleWith(styles: string, base: number, f: CellFmt, memo: Map<string, number> = new Map()): { xml: string; xf: number } {
  const key = `${base}|${f.b ?? ''}|${f.i ?? ''}|${f.u ?? ''}|${f.nf ?? ''}|${f.al ?? ''}|${f.fill ?? ''}`;
  const hit = memo.get(key);
  if (hit !== undefined) return { xml: styles, xf: hit };
  let xml = styles;
  const st = parseXml(xml);
  const xfs = kids(find(st, 'cellXfs'), 'xf');
  const x = xfs[base] ?? xfs[0];
  let tag = x && x.s !== undefined && x.e !== undefined ? xml.slice(x.s, x.e) : '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>';
  {
    // V194 fett, V204 auch kursiv und unterstrichen – eine neue Schrift für alle Änderungen zusammen
    const fonts = kids(find(st, 'fonts'), 'font');
    const font = fonts[+(x?.a.fontId ?? 0)] ?? fonts[0];
    const want = { b: f.b, i: f.i, u: f.u };
    const has = { b: on(kid(font, 'b')), i: on(kid(font, 'i')), u: !!kid(font, 'u') && kid(font, 'u')!.a.val !== 'none' };
    const change = (['b', 'i', 'u'] as const).filter((p) => want[p] !== undefined && want[p] !== has[p]);
    if (change.length) {
      let src = font && font.s !== undefined && font.e !== undefined ? xml.slice(font.s, font.e) : '<font/>';
      if (src.endsWith('/>')) src = src.replace(/\s*\/>$/, '></font>');
      for (const p of change) {
        src = src.replace(new RegExp(`<${p}\\b[^>]*\\/>|<${p}\\b[^>]*>\\s*<\\/${p}>`, 'g'), '');
        if (!want[p]) continue;
        // Reihenfolge laut Schema: b, i, strike …, u, vertAlign, sz, color, name …
        if (p === 'b') src = src.replace(/^<font\b[^>]*>/, (m) => `${m}<b/>`);
        else if (p === 'i') src = /<b\b[^>]*\/>/.test(src) ? src.replace(/<b\b[^>]*\/>/, (m) => `${m}<i/>`) : src.replace(/^<font\b[^>]*>/, (m) => `${m}<i/>`);
        else {
          const at = src.search(/<(vertAlign|sz|color|name|family|charset|scheme)\b/);
          src = at >= 0 ? `${src.slice(0, at)}<u/>${src.slice(at)}` : src.replace(/<\/font>$/, '<u/></font>');
        }
      }
      const r = append(xml, 'fonts', 'font', src);
      xml = r.xml;
      tag = withAttr(withAttr(tag, 'fontId', String(r.index)), 'applyFont', '1');
    }
  }
  if (f.fill !== undefined) {
    if (f.fill === 'none') tag = withAttr(tag, 'fillId', '0');
    else {
      if (!/^[0-9A-F]{6}$/.test(f.fill)) throw new SheetEditError(`Füllfarbe „${f.fill}“ ungültig`);
      const fills = kids(find(parseXml(xml), 'fills'), 'fill');
      let id = fills.findIndex((fl) => fillColorOf(fl) === f.fill && !kid(kid(fl, 'patternFill'), 'bgColor')?.a.rgb);
      if (id < 0) {
        if (!find(parseXml(xml), 'fills')) xml = xml.replace(/(<\/fonts>|<fonts\b[^>]*\/>)/, `$1<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>`);
        const r = append(xml, 'fills', 'fill', `<fill><patternFill patternType="solid"><fgColor rgb="FF${f.fill}"/><bgColor indexed="64"/></patternFill></fill>`);
        (xml = r.xml), (id = r.index);
      }
      tag = withAttr(withAttr(tag, 'fillId', String(id)), 'applyFill', '1');
    }
  }
  if (f.al !== undefined) {
    if (!CELL_ALIGNS.includes(f.al)) throw new SheetEditError(`Ausrichtung „${f.al}“ unbekannt`);
    if (tag.endsWith('/>')) tag = tag.replace(/\s*\/>$/, '></xf>');
    const al = /<alignment\b[^>]*?\/?>(?:\s*<\/alignment>)?/.exec(tag);
    if (al) {
      let a2 = al[0].replace(/\shorizontal="[^"]*"/, '');
      if (f.al !== 'general') a2 = a2.replace(/^<alignment\b/, `<alignment horizontal="${f.al}"`);
      tag = tag.replace(al[0], /^<alignment\s*\/?>(\s*<\/alignment>)?$/.test(a2) ? '' : a2);
    } else if (f.al !== 'general') tag = tag.replace(/^<xf\b[^>]*>/, (m) => `${m}<alignment horizontal="${f.al}"/>`);
    tag = withAttr(tag.replace(/<xf\b([^>]*)><\/xf>$/, '<xf$1/>'), 'applyAlignment', '1');
  }
  if (f.nf !== undefined) {
    const nf = NUM_FORMATS.find((n) => n.id === f.nf);
    if (!nf) throw new SheetEditError(`Zahlenformat „${f.nf}“ unbekannt`);
    let id = nf.builtin;
    if (id === undefined) {
      const fmts = findAll(parseXml(xml), 'numFmt');
      const same = fmts.find((n) => unescapeXml(n.a.formatCode ?? '') === nf.code || n.a.formatCode === escapeXml(nf.code));
      if (same) id = +same.a.numFmtId;
      else {
        id = Math.max(163, ...fmts.map((n) => +n.a.numFmtId || 0)) + 1;
        const piece = `<numFmt numFmtId="${id}" formatCode="${escapeXml(nf.code)}"/>`;
        if (find(parseXml(xml), 'numFmts')) xml = append(xml, 'numFmts', 'numFmt', piece).xml;
        else xml = xml.replace(/<styleSheet\b[^>]*>/, (m) => `${m}<numFmts count="1">${piece}</numFmts>`);
      }
    }
    tag = withAttr(withAttr(tag, 'numFmtId', String(id)), 'applyNumberFormat', '1');
  }
  const r = append(xml, 'cellXfs', 'xf', tag);
  memo.set(key, r.index);
  return { xml: r.xml, xf: r.index };
}

/** Stil (`s`) einer Zelle im Quelltext eines Blatts (0 = Standard, auch für fehlende Zellen). */
export function cellStyleOf(xml: string, a: string): number {
  const at = parseAddr(a);
  if (!at) return 0;
  for (const row of rowsOf(find(parseXml(xml), 'sheetData'))) {
    if (row.r !== at.r) continue;
    const cell = cellsOf(row.node).find((x) => x.c === at.c);
    return cell ? +(cell.node.a.s ?? 0) : +(row.node.a.s ?? 0);
  }
  return 0;
}

/** Setzt den Stil einer Zelle; fehlt die Zelle, entsteht eine leere mit diesem Stil. */
export function setStyle(xml: string, a: string, xf: number): string {
  const at = parseAddr(a);
  if (!at) throw new SheetEditError(`Adresse „${a}“ ungültig`);
  const A = addr(at.r, at.c);
  const sd = find(parseXml(xml), 'sheetData');
  if (!sd || sd.s === undefined || sd.e === undefined) throw new SheetEditError('Blatt ohne Daten');
  const empty = `<c r="${A}" s="${xf}"/>`;
  const rows = rowsOf(sd);
  const row = rows.find((x) => x.r === at.r);
  if (row) {
    const cells = cellsOf(row.node);
    const cell = cells.find((x) => x.c === at.c);
    if (cell) {
      const src = xml.slice(cell.node.s!, cell.node.e!);
      const open = /^<c\b[^>]*?(\/?)>/.exec(src)![0];
      const next = /\bs="[^"]*"/.test(open) ? open.replace(/\bs="[^"]*"/, `s="${xf}"`) : open.replace(/^<c\b/, `<c s="${xf}"`);
      return xml.slice(0, cell.node.s!) + next + src.slice(open.length) + xml.slice(cell.node.e!);
    }
    const after = cells.find((x) => x.c > at.c);
    if (after) return xml.slice(0, after.node.s!) + empty + xml.slice(after.node.s!);
    const src = xml.slice(row.node.s!, row.node.e!);
    const close = src.lastIndexOf('</row>');
    const next = close >= 0 ? src.slice(0, close) + empty + src.slice(close) : src.replace(/\s*\/>\s*$/, `>${empty}</row>`);
    return xml.slice(0, row.node.s!) + next + xml.slice(row.node.e!);
  }
  const fresh = `<row r="${at.r}">${empty}</row>`;
  const later = rows.find((x) => x.r > at.r);
  if (later) return xml.slice(0, later.node.s!) + fresh + xml.slice(later.node.s!);
  const src = xml.slice(sd.s, sd.e);
  const close = src.lastIndexOf('</sheetData>');
  const next = close >= 0 ? src.slice(0, close) + fresh + src.slice(close) : `<sheetData>${fresh}</sheetData>`;
  return xml.slice(0, sd.s) + next + xml.slice(sd.e);
}

function rowsOf(sheetData: XNode | undefined): { node: XNode; r: number }[] {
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

// ---------------------------------------------------------------- Zeilen und Spalten

export type Axis = 'row' | 'col';

/** Formeltext im XML (maskiert) durch `fn` schicken. */
const mapFormulas = (xml: string, fn: (f: string) => string, tags = 'f|formula|formula1|formula2') =>
  xml.replace(new RegExp(`(<(${tags})\\b[^>]*>)([^<]*)(</\\2>)`, 'g'), (_m, open: string, _n: string, body: string, close: string) => open + escapeXml(fn(unescapeXml(body))) + close);

/** Bereich bzw. Liste von Bereichen („A1:B3 D4“) verschieben; `null` = ganz gelöscht. */
export function moveRange(ref: string, axis: Axis, at: number, n: number): string | null {
  const parts = ref
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => moveRefs(p, '§', '§', axis, at, n))
    .filter((p) => p !== '#REF!');
  return parts.length ? parts.join(' ') : null;
}

/**
 * Gemeinsame Formeln (`t="shared"`) in einzelne Formeln auflösen – vor dem Umbau, weil sich die Töchter sonst aus der
 * verschobenen Ausgangsformel falsch ableiten würden.
 */
export function expandShared(xml: string): string {
  const sd = find(parseXml(xml), 'sheetData');
  if (!sd) return xml;
  const masters = new Map<string, { f: string; r: number; c: number }>();
  const parts: { s: number; e: number; text: string }[] = [];
  for (const row of rowsOf(sd))
    for (const cell of cellsOf(row.node)) {
      const f = kid(cell.node, 'f');
      if (!f || f.a.t !== 'shared' || f.a.si === undefined || f.s === undefined || f.e === undefined) continue;
      const own = textOf(f);
      let formula = own;
      if (own) masters.set(f.a.si, { f: own, r: row.r, c: cell.c });
      else {
        const m = masters.get(f.a.si);
        if (!m) continue;
        formula = shiftFormula(m.f, row.r - m.r, cell.c - m.c);
      }
      parts.push({ s: f.s, e: f.e, text: `<f>${escapeXml(formula)}</f>` });
    }
  let out = xml;
  for (const p of parts.sort((a, b) => b.s - a.s)) out = out.slice(0, p.s) + p.text + out.slice(p.e);
  return out;
}

/** Warum ein Blatt nicht umgebaut wird (Tabellen, Diagramme/Bilder, Notizen, Pivot) – sonst `null`. */
export function shiftBlocker(sheetXml: string, sheetRels = ''): string | null {
  const x = parseXml(sheetXml);
  if (kids(find(x, 'tableParts'), 'tablePart').length) return 'Das Blatt enthält eine Excel-Tabelle (Strg+T) – Zeilen und Spalten bitte in Excel einfügen bzw. löschen.';
  if (find(x, 'drawing')) return 'Das Blatt enthält Diagramme oder Bilder – Zeilen und Spalten bitte in Excel einfügen bzw. löschen, damit sie mitwandern.';
  if (find(x, 'legacyDrawing') || /relationships\/comments"/.test(sheetRels)) return 'Das Blatt enthält Notizen bzw. Kommentare – Zeilen und Spalten bitte in Excel einfügen bzw. löschen.';
  if (/relationships\/pivotTable"/.test(sheetRels)) return 'Das Blatt enthält eine Pivot-Tabelle – Zeilen und Spalten bitte in Excel einfügen bzw. löschen.';
  return null;
}

/**
 * Baut das Blatt selbst um: Zeilen/Zellen verschieben bzw. löschen, Formeln im Blatt, verbundene Zellen, Abmessung,
 * Spaltenbreiten, bedingte Formate, Gültigkeiten, Links, Filter, Auswahl. `name` = Name des Blatts (für Formeln).
 */
export function shiftSheetXml(xml0: string, name: string, axis: Axis, at: number, n: number): string {
  const xml = expandShared(xml0);
  const sd = find(parseXml(xml), 'sheetData');
  if (!sd || sd.s === undefined || sd.e === undefined) return xml;
  const end = at - n - 1;
  const gone = (x: number) => n < 0 && x >= at && x <= end;
  const moved = (x: number) => (x >= at ? x + n : x);
  const fx = (f: string) => moveRefs(f, name, name, axis, at, n);
  const rows: string[] = [];
  for (const row of rowsOf(sd)) {
    if (axis === 'row' && gone(row.r)) continue;
    const src = xml.slice(row.node.s!, row.node.e!);
    const open = /^<row\b[^>]*?(\/?)>/.exec(src)![0];
    const r = axis === 'row' ? moved(row.r) : row.r;
    let head = withAttr(open, 'r', String(r));
    if (axis === 'col') head = head.replace(/\s+spans="[^"]*"/, '');
    if (open.endsWith('/>')) {
      rows.push(head);
      continue;
    }
    const cells: string[] = [];
    for (const cell of cellsOf(row.node)) {
      if (axis === 'col' && gone(cell.c)) continue;
      const c = axis === 'col' ? moved(cell.c) : cell.c;
      let cs = xml.slice(cell.node.s!, cell.node.e!);
      cs = cs.replace(/^<c\b[^>]*?\/?>/, (t) => withAttr(t, 'r', addr(r, c)));
      cs = cs.replace(/(<f\b[^>]*\bref=")([^"]*)(")/, (_m, a: string, ref: string, b: string) => a + (moveRange(ref, axis, at, n) ?? addr(r, c)) + b);
      cells.push(mapFormulas(cs, fx, 'f'));
    }
    rows.push(`${head}${cells.join('')}</row>`);
  }
  let out = `${xml.slice(0, sd.s)}<sheetData>${rows.join('')}</sheetData>${xml.slice(sd.e)}`;
  // verbundene Zellen
  out = out.replace(/<mergeCell\b[^>]*\bref="([^"]*)"[^>]*\/>/g, (m, ref: string) => {
    const next = moveRange(ref, axis, at, n);
    if (!next || !next.includes(':')) return '';
    const [a, b] = next.split(':');
    return a === b ? '' : m.replace(ref, next);
  });
  out = out.replace(/<mergeCells\b([^>]*)>([\s\S]*?)<\/mergeCells>/, (_m, attrs: string, body: string) => {
    const k = (body.match(/<mergeCell\b/g) ?? []).length;
    return k ? `<mergeCells${attrs.replace(/\bcount="\d*"/, `count="${k}"`)}>${body}</mergeCells>` : '';
  });
  // Abmessung, Filter, Links
  out = out.replace(/(<(?:dimension|autoFilter)\b[^>]*\bref=")([^"]*)(")/g, (_m, a: string, ref: string, b: string) => a + (moveRange(ref, axis, at, n) ?? 'A1') + b);
  out = out.replace(/<hyperlink\b[^>]*\bref="([^"]*)"[^>]*\/>/g, (m, ref: string) => {
    const next = moveRange(ref, axis, at, n);
    return next ? m.replace(`ref="${ref}"`, `ref="${next}"`) : '';
  });
  out = out.replace(/<hyperlinks\b[^>]*>\s*<\/hyperlinks>/, '');
  // bedingte Formate und Gültigkeiten (Bereich und Formeln)
  const block = (tag: string) =>
    new RegExp(`<${tag}\\b[^>]*?\\bsqref="([^"]*)"[^>]*?(?:/>|>[\\s\\S]*?</${tag}>)`, 'g');
  for (const tag of ['conditionalFormatting', 'dataValidation'])
    out = out.replace(block(tag), (m, ref: string) => {
      const next = moveRange(ref, axis, at, n);
      return next ? mapFormulas(m.replace(`sqref="${ref}"`, `sqref="${next}"`), fx) : '';
    });
  out = out.replace(/<dataValidations\b([^>]*)>([\s\S]*?)<\/dataValidations>/, (_m, attrs: string, body: string) => {
    const k = (body.match(/<dataValidation\b/g) ?? []).length;
    return k ? `<dataValidations${attrs.replace(/\bcount="\d*"/, `count="${k}"`)}>${body}</dataValidations>` : '';
  });
  // Auswahl und fixierter Bereich
  out = out.replace(/<(?:selection|pane)\b[^>]*>/g, (tag) => tag.replace(/\b(activeCell|sqref|topLeftCell)="([^"]*)"/g, (_m, k: string, ref: string) => `${k}="${moveRange(ref, axis, at, n) ?? 'A1'}"`));
  // Spaltenbreiten
  if (axis === 'col')
    out = out.replace(/<col\b[^>]*\/>/g, (m) => {
      const min = +(/\bmin="(\d+)"/.exec(m)?.[1] ?? 0);
      const max = +(/\bmax="(\d+)"/.exec(m)?.[1] ?? 0);
      let lo = min;
      let hi = max;
      if (n > 0) {
        if (min >= at) (lo = min + n), (hi = max + n);
        else if (max >= at) hi = max + n;
      } else {
        lo = min < at ? min : min > end ? min + n : at;
        hi = max < at ? max : max > end ? max + n : at - 1;
        if (hi < lo) return '';
      }
      return m.replace(/\bmin="\d+"/, `min="${lo}"`).replace(/\bmax="\d+"/, `max="${hi}"`);
    });
  out = out.replace(/<cols\b[^>]*>\s*<\/cols>/, '');
  return out;
}

/** Formeln eines anderen Blatts (bzw. von workbook.xml) auf das umgebaute Blatt nachziehen. */
export function shiftOtherXml(xml: string, own: string, target: string, axis: Axis, at: number, n: number): string {
  const pre = /<f\b[^>]*\bt="shared"/.test(xml) ? expandShared(xml) : xml;
  return mapFormulas(pre, (f) => moveRefs(f, own, target, axis, at, n), 'f|definedName|formula|formula1|formula2');
}
