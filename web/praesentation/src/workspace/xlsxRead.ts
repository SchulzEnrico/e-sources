/**
 * V189 (F-148 Stufe D1, W6/W9/W11): Excel (XLSX/XLSM) lesen – Blätter (Reihenfolge, ausgeblendete markiert), Werte und
 * die von Excel gespeicherten Ergebnisse der Formeln (neu gerechnet wird erst in D3), Formeln zum Anzeigen, Zahlen-,
 * Prozent-, Währungs- und Datumsformate (deutsche Schreibweise), verbundene Zellen, Spaltenbreiten.
 * Reine Funktionen; die Anzeige steht in `components/DocView.tsx`.
 */
import { readZip, zipText, type ZipEntry } from './zipRead';
import { find, findAll, kid, kids, parseXml, textOf, type XNode } from './officeXml';
import { parseRels } from './docxRead';
import { shiftFormula } from './formula';

export interface XCell {
  /** angezeigter Text */
  v: string;
  /** Rohwert (Zahl bzw. Text) */
  raw?: number | string | boolean;
  /** Formel ohne „=“ */
  f?: string;
  /** rechtsbündig (Zahl, Datum) */
  num?: true;
  err?: true;
  /** V193 (D3): Zahlenformat der Zelle (fehlt = Allgemein) – fürs Anzeigen neu gerechneter Werte */
  fmt?: string;
  /** V193 (D3): Tochter einer gemeinsamen Formel – Formel aus der Ausgangszelle verschoben */
  shared?: true;
  /** V194 (D3): fett (Schrift des Zellstils) */
  b?: true;
  /** V204: kursiv, unterstrichen, waagerechte Ausrichtung, Füllfarbe `RRGGBB` */
  i?: true;
  u?: true;
  al?: 'left' | 'center' | 'right';
  fill?: string;
}
export interface XMerge {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}
export interface XSheet {
  name: string;
  /** V190 (D2): Teil im Paket, z. B. „xl/worksheets/sheet1.xml“ */
  part?: string;
  hidden?: true;
  /** Schlüssel „B4“ */
  cells: Record<string, XCell>;
  rows: number;
  cols: number;
  merges: XMerge[];
  /** Spaltenbreite in Zeichen (1-basiert) */
  colW: Record<number, number>;
}
export interface Workbook {
  sheets: XSheet[];
  /** V190 (D2): Pfad von workbook.xml */
  wbPart?: string;
  text: string;
  macros: boolean;
  /** V193 (D3): Datumssystem 1904 (Mac-Excel alt) */
  d1904?: true;
}

// ---------- Adressen ----------

export function colName(c: number): string {
  let s = '';
  for (let n = c; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
export function parseAddr(a: string): { r: number; c: number } | null {
  const m = /^\$?([A-Z]{1,3})\$?(\d+)$/i.exec(a.trim());
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { r: +m[2], c };
}
export const addr = (r: number, c: number) => `${colName(c)}${r}`;

// ---------- Zahlenformate ----------

const BUILTIN: Record<number, string> = {
  0: 'General', 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00', 12: '# ?/?', 13: '# ??/??',
  14: 'dd.mm.yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'hh:mm', 21: 'hh:mm:ss', 22: 'dd.mm.yyyy hh:mm',
  37: '#,##0 ;(#,##0)', 38: '#,##0 ;[Red](#,##0)', 39: '#,##0.00;(#,##0.00)', 40: '#,##0.00;[Red](#,##0.00)', 44: '_-* #,##0.00 €_-', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss.0', 49: '@',
};

/** Format ohne Text in Anführungszeichen, Escapes und [Farben]. */
const bare = (code: string) => code.replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[(?!h\]|m\]|s\])[^\]]*\]/gi, '');

export function isDateFormat(code: string): boolean {
  const b = bare(code.split(';')[0]);
  return /[dyhs]/i.test(b) || (/m/i.test(b) && !/[0#?]/.test(b));
}

/** 1234.5 → „1.234,50“ */
export function deNumber(v: number, decimals: number, thousands: boolean): string {
  const neg = v < 0;
  const fixed = Math.abs(v).toFixed(decimals);
  const [i, d] = fixed.split('.');
  const int = thousands ? i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : i;
  return `${neg ? '-' : ''}${int}${d ? `,${d}` : ''}`;
}

/** Excel-Seriennummer → Datum (UTC), 1900- bzw. 1904-System. */
export function serialToDate(n: number, date1904 = false): Date {
  const base = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  return new Date(base + Math.round(n * 86400000));
}

const two = (n: number) => String(n).padStart(2, '0');

function formatDate(n: number, code: string, d1904: boolean): string {
  const d = serialToDate(n, d1904);
  const b = bare(code).toLowerCase();
  const hasDate = /[dy]/.test(b) || (/m/.test(b) && !/[hs]/.test(b));
  const hasTime = /[hs]/.test(b);
  const date = `${two(d.getUTCDate())}.${two(d.getUTCMonth() + 1)}.${/yyyy/.test(b) || !/y/.test(b) ? d.getUTCFullYear() : two(d.getUTCFullYear() % 100)}`;
  const time = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}${/s/.test(b) ? `:${two(d.getUTCSeconds())}` : ''}`;
  if (/\[h\]/.test(b)) return `${Math.floor(n * 24)}:${two(d.getUTCMinutes())}${/s/.test(b) ? `:${two(d.getUTCSeconds())}` : ''}`;
  return hasDate && hasTime ? `${date} ${time}` : hasTime ? time : date;
}

/** Zahl nach Excel-Format in deutscher Schreibweise. */
export function formatNumber(v: number, code: string, d1904 = false): string {
  const sections = code.split(';');
  const sec = (v < 0 && sections[1] ? sections[1] : v === 0 && sections[2] ? sections[2] : sections[0]) ?? 'General';
  const abs = v < 0 && sections[1] ? Math.abs(v) : v;
  if (/^general$/i.test(sec.trim()) || sec.trim() === '@') {
    // Allgemein: bis 10 Nachkommastellen, ohne Nullen am Ende
    const r = Math.round(abs * 1e10) / 1e10;
    const s = String(r);
    if (/e/i.test(s)) return s.replace('.', ',');
    return s.replace('.', ',');
  }
  if (isDateFormat(sec)) return formatDate(abs, sec, d1904);
  const b = bare(sec);
  const pct = b.includes('%');
  const dec = /\.([0#?]+)/.exec(b)?.[1].length ?? 0;
  const thou = /[#0],[#0]/.test(b);
  const lit = /"([^"]*)"/.exec(sec)?.[1] ?? '';
  const cur = /\[\$([^\]-]+)/.exec(sec)?.[1] ?? (sec.includes('€') ? '€' : '');
  let out = deNumber(pct ? abs * 100 : abs, dec, thou);
  if (pct) out += ' %';
  if (cur) out = sec.trimStart().startsWith('[$') && cur === '$' ? `$${out}` : `${out} ${cur}`;
  else if (lit) out = /^\s*"/.test(sec) ? `${lit}${out}` : `${out}${lit}`;
  if (v < 0 && sections[1] && /\(/.test(sections[1])) out = `(${out})`;
  else if (v < 0 && sections[1] && !sections[1].includes('-')) out = `-${out}`;
  return out;
}

export /** V204: Füllfarbe einer `<fill>` als `RRGGBB` (nur einfarbige Füllung mit RGB), sonst undefined. */
function fillColorOf(fill: XNode | undefined): string | undefined {
  const pf = kid(fill, 'patternFill');
  if (!pf || pf.a.patternType !== 'solid') return undefined;
  const rgb = kid(pf, 'fgColor')?.a.rgb;
  return rgb && /^[0-9A-Fa-f]{6,8}$/.test(rgb) ? rgb.slice(-6).toUpperCase() : undefined;
}

// ---------- Lesen ----------

/** Pfad von workbook.xml laut [Content_Types].xml. */
export function xlsxMain(ct: string): string {
  const main = /PartName="\/([^"]+)"[^>]*ContentType="application\/vnd\.(?:openxmlformats-officedocument\.spreadsheetml\.sheet\.main|ms-excel\.sheet\.macroEnabled\.main)/.exec(ct);
  return main?.[1] ?? 'xl/workbook.xml';
}

export async function readXlsx(z: Map<string, ZipEntry>): Promise<Workbook> {
  const ct = (await zipText(z, '[Content_Types].xml')) ?? '';
  const path = xlsxMain(ct);
  const base = path.slice(0, path.lastIndexOf('/') + 1);
  const wbXml = await zipText(z, path);
  if (!wbXml) throw new Error('Keine Excel-Mappe im Paket');
  const wb = parseXml(wbXml);
  const d1904 = ['1', 'true'].includes(find(wb, 'workbookPr')?.a.date1904 ?? '');
  const rels = parseRels(await zipText(z, `${base}_rels/${path.slice(base.length)}.rels`), base);
  // gemeinsame Texte
  const ssXml = await zipText(z, `${base}sharedStrings.xml`);
  const shared = ssXml ? findAll(parseXml(ssXml), 'si').map((si) => findAll(si, 't').filter((t) => !isPhonetic(si, t)).map(textOf).join('')) : [];
  // Formate je Zellstil
  const stXml = await zipText(z, `${base}styles.xml`);
  const fmtOfStyle: string[] = [];
  const boldOfStyle: boolean[] = [];
  /** V204: weitere Darstellung je Zellstil */
  const lookOfStyle: Pick<XCell, 'i' | 'u' | 'al' | 'fill'>[] = [];
  if (stXml) {
    const st = parseXml(stXml);
    // V194 (D3): fett aus der Schrift des Zellstils
    const bold = kids(find(st, 'fonts'), 'font').map((f) => {
      const b = kid(f, 'b');
      return !!b && !['0', 'false'].includes(b.a.val ?? '');
    });
    const fontLook = kids(find(st, 'fonts'), 'font').map((f) => {
      const i = kid(f, 'i');
      const u = kid(f, 'u');
      return { ...(i && !['0', 'false'].includes(i.a.val ?? '') ? { i: true as const } : {}), ...(u && u.a.val !== 'none' ? { u: true as const } : {}) };
    });
    const fills = kids(find(st, 'fills'), 'fill').map(fillColorOf);
    const custom = new Map(findAll(st, 'numFmt').map((f) => [+f.a.numFmtId, f.a.formatCode ?? 'General']));
    for (const xf of kids(find(st, 'cellXfs'), 'xf')) {
      const id = +(xf.a.numFmtId ?? 0);
      fmtOfStyle.push(custom.get(id) ?? BUILTIN[id] ?? 'General');
      boldOfStyle.push(!!bold[+(xf.a.fontId ?? 0)]);
      const h = kid(xf, 'alignment')?.a.horizontal;
      const fill = fills[+(xf.a.fillId ?? 0)];
      lookOfStyle.push({ ...fontLook[+(xf.a.fontId ?? 0)], ...(h === 'left' || h === 'center' || h === 'right' ? { al: h } : {}), ...(fill ? { fill } : {}) });
    }
  }
  const sheets: XSheet[] = [];
  const words: string[] = [];
  for (const s of findAll(find(wb, 'sheets'), 'sheet')) {
    const rel = rels.get(s.a['r:id']);
    const xml = rel ? await zipText(z, rel.target) : undefined;
    const sheet: XSheet = { name: s.a.name ?? `Blatt ${sheets.length + 1}`, ...(rel ? { part: rel.target } : {}), ...(s.a.state && s.a.state !== 'visible' ? { hidden: true as const } : {}), cells: {}, rows: 0, cols: 0, merges: [], colW: {} };
    if (xml) {
      const x = parseXml(xml);
      for (const col of findAll(find(x, 'cols'), 'col')) for (let c = +col.a.min; c <= +col.a.max && c <= 500; c++) if (col.a.width) sheet.colW[c] = +col.a.width;
      let rowNo = 0;
      // V193 (D3): gemeinsame Formeln – Ausgangszelle je Gruppe `si`
      const sharedF = new Map<string, { f: string; r: number; c: number }>();
      for (const row of findAll(find(x, 'sheetData'), 'row')) {
        rowNo = row.a.r ? +row.a.r : rowNo + 1;
        let colNo = 0;
        for (const c of kids(row, 'c')) {
          const at = c.a.r ? parseAddr(c.a.r) : null;
          colNo = at ? at.c : colNo + 1;
          const t = c.a.t ?? 'n';
          const vNode = kid(c, 'v');
          const f = kid(c, 'f');
          const v = vNode ? textOf(vNode) : undefined;
          const fmt = fmtOfStyle[+(c.a.s ?? 0)] ?? 'General';
          let cell: XCell | undefined;
          if (t === 's' && v !== undefined) cell = { v: shared[+v] ?? '', raw: shared[+v] ?? '' };
          else if (t === 'inlineStr') {
            const text = findAll(kid(c, 'is'), 't').map(textOf).join('');
            cell = { v: text, raw: text };
          } else if (t === 'str') cell = { v: v ?? '', raw: v ?? '' };
          else if (t === 'b') cell = { v: v === '1' ? 'WAHR' : 'FALSCH', raw: v === '1' };
          else if (t === 'e') cell = { v: v ?? '#FEHLER', err: true };
          else if (v !== undefined && v !== '') {
            const n = Number(v);
            cell = Number.isFinite(n) ? { v: formatNumber(n, fmt, d1904), raw: n, num: true } : { v, raw: v };
          }
          let formula = f ? textOf(f) : '';
          let isChild = false;
          if (f && f.a.t === 'shared' && f.a.si !== undefined) {
            const m = sharedF.get(f.a.si);
            if (formula) sharedF.set(f.a.si, { f: formula, r: rowNo, c: colNo });
            else if (m) (formula = shiftFormula(m.f, rowNo - m.r, colNo - m.c)), (isChild = true);
          }
          if (formula) cell = { ...(cell ?? { v: '' }), f: formula, ...(isChild ? { shared: true as const } : {}) };
          if (cell && (cell.num || cell.f) && fmt !== 'General') cell.fmt = fmt;
          if (cell && boldOfStyle[+(c.a.s ?? 0)]) cell.b = true;
          const look = lookOfStyle[+(c.a.s ?? 0)];
          // V204: leere Zelle mit Füllfarbe bleibt sichtbar
          if (!cell && look?.fill) cell = { v: '' };
          if (cell && look) Object.assign(cell, look);
          if (!cell) continue;
          sheet.cells[addr(rowNo, colNo)] = cell;
          sheet.rows = Math.max(sheet.rows, rowNo);
          sheet.cols = Math.max(sheet.cols, colNo);
          if (cell.v) words.push(cell.v);
        }
      }
      for (const m of findAll(find(x, 'mergeCells'), 'mergeCell')) {
        const [a, b] = (m.a.ref ?? '').split(':').map(parseAddr);
        if (a && b) {
          sheet.merges.push({ r0: Math.min(a.r, b.r), c0: Math.min(a.c, b.c), r1: Math.max(a.r, b.r), c1: Math.max(a.c, b.c) });
          sheet.rows = Math.max(sheet.rows, a.r, b.r);
          sheet.cols = Math.max(sheet.cols, a.c, b.c);
        }
      }
    }
    sheets.push(sheet);
  }
  return { sheets, wbPart: path, ...(d1904 ? { d1904: true as const } : {}), text: words.join('\n'), macros: [...z.keys()].some((k) => k.endsWith('vbaProject.bin')) || /macroEnabled/.test(ct) };
}

/** Lautschrift (rPh) gehört nicht zum Text. */
function isPhonetic(si: ReturnType<typeof parseXml>, t: ReturnType<typeof parseXml>): boolean {
  return findAll(si, 'rPh').some((p) => findAll(p, 't').includes(t));
}

export const readXlsxBytes = async (b: ArrayBuffer | Uint8Array) => readXlsx(readZip(b));

/** Zelle, die eine verbundene Zelle verdeckt (nicht oben links), bzw. die Spannweite oben links. */
export function mergeAt(s: XSheet, r: number, c: number): { hidden: boolean; rowSpan?: number; colSpan?: number } {
  for (const m of s.merges) {
    if (r < m.r0 || r > m.r1 || c < m.c0 || c > m.c1) continue;
    if (r === m.r0 && c === m.c0) return { hidden: false, rowSpan: m.r1 - m.r0 + 1, colSpan: m.c1 - m.c0 + 1 };
    return { hidden: true };
  }
  return { hidden: false };
}
