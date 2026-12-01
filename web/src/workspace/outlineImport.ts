/**
 * F-253 Schritt 4 A (V229, Doc V225 R6 A): Gliederung aus einem Dokument einlesen – PDF, Word (DOCX) oder Markdown/Text.
 * Kapitel werden an Nummern („4.3.1 Strategie“) und Überschriften erkannt; daraus entsteht ein Vorschlag, den Enrico
 * im Fenster „Gliederung“ prüft (übernehmen, Ebene, Blatt zuordnen), bevor er als neue eigene Vorlage angelegt wird.
 * Reine Funktionen; gelesen wird nur die Datei selbst (nichts von außen).
 *
 * PDF: zuerst die Lesezeichen (Outline) des Dokuments, sonst nummerierte Zeilen aus dem Text der Seiten
 * (Flate-Ströme, Objekt-Ströme, ToUnicode-Tabellen). Verschlüsselte PDFs werden nicht gelesen.
 */
import type { FormDef, FormTemplate, Workspace } from './types';
import { GPM_D, TEMPLATES_MAX, templatesOf } from './formKit';
import type { WordDoc, WBlock, WRun } from './docxRead';

/** Eine erkannte Überschrift: Ebene (1 = oberste) und Text, ggf. mit Nummer davor */
export interface Heading {
  level: number;
  text: string;
}
/** Ein Kapitel im Vorschlag */
export interface OutlineItem {
  /** Nummer aus dem Dokument („4.3.1“) oder leer */
  chapter: string;
  title: string;
  /** Einrückung in der Gliederung (0–2) */
  depth: 0 | 1 | 2;
  /** übernehmen? (Vorschlag: ja, außer Verzeichnisse wie „Inhaltsverzeichnis“) */
  take: boolean;
  /** zugeordnetes Blatt (Kennung aus GPM_D) – leer = Textkapitel */
  sheet?: string;
}
export type ImportSource = 'pdf-bookmarks' | 'pdf-text' | 'word-styles' | 'word-text' | 'markdown' | 'text';
export interface OutlineProposal {
  name: string;
  source: ImportSource;
  items: OutlineItem[];
  /** im Dokument stehen Nummern – dann bleiben sie als eigene Nummern stehen */
  numbered: boolean;
}
export type ImportError = 'empty' | 'encrypted' | 'kind' | 'broken' | 'full';

/** höchstens so viele Kapitel nimmt ein Vorschlag auf */
export const IMPORT_MAX = 150;

// ---------------------------------------------------------------- Nummern und Überschriften

/** „4.3.1 Strategie“, „1. Einleitung“, „2.10) Ziele“, „A.1 Anhang“ → Nummer und Titel */
const NUM_RE = /^((?:\d{1,3}|[A-Z])(?:\.\d{1,3}){0,4})(?:\.|\))?\s+(\S.*)$/;
/** Einträge in Verzeichnissen: „… Titel ....... 12“ oder „Titel 12“ am Zeilenende */
const LEADER_RE = /(?:\s*[.·…_]{2,}\s*|\s{2,}|\t+)\d{1,4}\s*$/;
/** Verzeichnisse und Formales – im Vorschlag zunächst nicht übernommen */
const SKIP_RE = /^(inhalt|inhaltsverzeichnis|inhaltsübersicht|gliederung|table of contents|contents|abbildungsverzeichnis|tabellenverzeichnis|abkürzungsverzeichnis|literaturverzeichnis|quellenverzeichnis|stichwortverzeichnis|index|impressum|vorwort)$/i;

const tidy = (s: string): string => s.replace(/[\u0000-\u001f­]/g, ' ').replace(/\s+/g, ' ').trim();

/** Nummer und Titel trennen; Seitenzahl am Ende (Verzeichnis) fällt weg */
export function splitNumber(raw: string): { chapter: string; title: string } {
  const s = tidy(raw).replace(LEADER_RE, '').trim();
  const m = NUM_RE.exec(s);
  if (m && !/^\d+$/.test(m[2]) && m[2].length >= 2) return { chapter: m[1], title: m[2].trim() };
  return { chapter: '', title: s };
}

/** Überschriften → Vorschlag: Ebene aus der Nummer (Teile zählen), sonst aus der Überschriftsebene */
export function proposeOutline(heads: Heading[], name: string, source: ImportSource): OutlineProposal {
  const parts = heads.map((h) => ({ ...splitNumber(h.text), level: h.level })).filter((h) => h.title.length >= 2 && h.title.length <= 160);
  const numbered = parts.filter((h) => h.chapter).length >= Math.max(2, Math.ceil(parts.length * 0.6));
  const seen = new Set<string>();
  const out: OutlineItem[] = [];
  const segs = (c: string) => c.split('.').length;
  const minSeg = numbered ? Math.min(...parts.filter((h) => h.chapter).map((h) => segs(h.chapter))) : 1;
  // Dokumenttitel: ohne Nummer und höher als alle nummerierten Kapitel → Name der Vorlage statt Kapitel
  let docTitle = '';
  if (numbered) {
    const top = Math.min(...parts.filter((h) => h.chapter).map((h) => h.level));
    for (let k = parts.length - 1; k >= 0; k--) {
      if (!parts[k].chapter && parts[k].level < top) {
        if (!docTitle && !SKIP_RE.test(parts[k].title)) docTitle = parts[k].title;
        parts.splice(k, 1);
      }
    }
  }
  const minLevel = parts.length ? Math.min(...parts.map((h) => h.level)) : 1;
  for (const h of parts) {
    // Verzeichnis und Text nennen dieselbe Nummer – der erste Eintrag zählt
    const key = h.chapter ? `#${h.chapter}` : `${h.level}:${h.title.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const d = numbered && h.chapter ? segs(h.chapter) - minSeg : h.level - minLevel;
    out.push({ chapter: h.chapter, title: h.title.slice(0, 80), depth: Math.max(0, Math.min(2, d)) as 0 | 1 | 2, take: !SKIP_RE.test(h.title) });
    if (out.length >= IMPORT_MAX) break;
  }
  // Ebenen ohne Sprung: höchstens eine Ebene tiefer als das Kapitel davor
  let prev = -1;
  for (const it of out) {
    if (it.depth > prev + 1) it.depth = Math.max(0, prev + 1) as 0 | 1 | 2;
    prev = it.depth;
  }
  return { name: tidy(docTitle || name).slice(0, 54) || 'Eingelesene Gliederung', source, items: suggestSheets(out), numbered };
}

const norm = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
/**
 * Blatt vorschlagen, wenn der Titel eindeutig passt: gleich lautend („Projektziele“) oder ganz im Blattnamen enthalten
 * („Risiken“ → „Chancen und Risiken“). Jedes Blatt höchstens einmal; im Zweifel bleibt es ein Textkapitel.
 */
export function suggestSheets(items: OutlineItem[]): OutlineItem[] {
  const sheets = assignableSheets();
  const used = new Set(items.map((x) => x.sheet).filter(Boolean));
  return items.map((it) => {
    if (it.sheet || !it.take) return it;
    const t = norm(it.title);
    if (t.length < 4) return it;
    const same = sheets.filter((f) => norm(f.name) === t);
    const inName = sheets.filter((f) => new RegExp(`(^| )${t}($| )`).test(norm(f.name)));
    const hit = (same.length === 1 ? same : inName.length === 1 ? inName : [])[0];
    if (!hit || used.has(hit.id)) return it;
    used.add(hit.id);
    return { ...it, sheet: hit.id };
  });
}

/** Nummerierte Zeilen eines Textes (Fallback für PDF-Text, Word ohne Formatvorlagen und Text ohne #) */
export function headingsFromLines(lines: string[]): Heading[] {
  const out: Heading[] = [];
  for (const l of lines) {
    const s = tidy(l);
    if (s.length < 3 || s.length > 140) continue;
    const m = NUM_RE.exec(s.replace(LEADER_RE, ''));
    if (!m || /^[A-Z]$/.test(m[1]) || /^\d+$/.test(m[2])) continue;
    // Sätze sind keine Überschriften: kein Satzende, Titel beginnt mit Buchstaben
    const title = m[2].trim();
    if (!/^[\p{L}„"'(]/u.test(title) || /[.;:,]$/.test(title) || title.split(' ').length > 14) continue;
    if (+m[1].split('.')[0] > 60) continue;
    out.push({ level: m[1].split('.').length, text: s });
  }
  return out;
}

/** Markdown: # bis ###### (auch „Titel“ mit === / --- darunter); ohne Überschriften die nummerierten Zeilen */
export function headingsFromMarkdown(text: string): Heading[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const out: Heading[] = [];
  let fence = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*(```|~~~)/.test(l)) {
      fence = !fence;
      continue;
    }
    if (fence) continue;
    const m = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(l);
    if (m) {
      out.push({ level: m[1].length, text: m[2].replace(/[*_`]/g, '') });
      continue;
    }
    const nx = lines[i + 1] ?? '';
    if (l.trim() && /^\s{0,3}(=+|-+)\s*$/.test(nx) && !/^\s*[-*+]\s/.test(l)) {
      out.push({ level: nx.trim()[0] === '=' ? 1 : 2, text: l.replace(/[*_`]/g, '') });
      i++;
    }
  }
  return out.length >= 2 ? out : headingsFromLines(lines);
}

const runText = (runs: WRun[]): string => runs.map((r) => ('t' in r ? r.t : 'br' in r ? ' ' : '')).join('');

/** Word: Absätze mit Überschrift-Formatvorlage; ohne solche die nummerierten Absätze */
export function headingsFromWord(doc: WordDoc): { heads: Heading[]; styles: boolean } {
  const paras = doc.blocks.filter((b: WBlock): b is Extract<WBlock, { k: 'p' }> => b.k === 'p');
  const heads = paras.filter((p) => p.level).map((p) => ({ level: p.level!, text: runText(p.runs) })).filter((h) => tidy(h.text));
  if (heads.length >= 2) return { heads, styles: true };
  return { heads: headingsFromLines(paras.map((p) => runText(p.runs))), styles: false };
}

// ---------------------------------------------------------------- PDF

type PVal = number | boolean | null | PName | PStr | PRef | PVal[] | PDict;
interface PName { n: string }
interface PStr { s: string }
interface PRef { r: number }
interface PDict { d: Record<string, PVal>; stream?: [number, number] }

const isDict = (v: PVal | undefined): v is PDict => !!v && typeof v === 'object' && 'd' in v;
const isName = (v: PVal | undefined): v is PName => !!v && typeof v === 'object' && 'n' in v;
const isStr = (v: PVal | undefined): v is PStr => !!v && typeof v === 'object' && 's' in v;
const isRef = (v: PVal | undefined): v is PRef => !!v && typeof v === 'object' && 'r' in v;

const WS = /[\0\t\n\f\r ]/;
const DELIM = /[()<>[\]{}/%]/;

/** Bytes → Zeichenkette mit einem Zeichen je Byte (ohne Umdeutung von 0x80–0x9F) */
export function bytesToBin(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return s;
}

/** Kleiner Leser für PDF-Objekte (Wörterbücher, Felder, Namen, Zahlen, Zeichenketten, Verweise) */
class Lexer {
  constructor(public s: string, public i = 0) {}
  skip(): void {
    for (;;) {
      while (this.i < this.s.length && WS.test(this.s[this.i])) this.i++;
      if (this.s[this.i] !== '%') return;
      while (this.i < this.s.length && this.s[this.i] !== '\n' && this.s[this.i] !== '\r') this.i++;
    }
  }
  word(): string {
    const a = this.i;
    while (this.i < this.s.length && !WS.test(this.s[this.i]) && !DELIM.test(this.s[this.i])) this.i++;
    return this.s.slice(a, this.i);
  }
  value(depth = 0): PVal | undefined {
    this.skip();
    const c = this.s[this.i];
    if (c === undefined || depth > 60) return undefined;
    if (c === '<' && this.s[this.i + 1] === '<') {
      this.i += 2;
      const d: Record<string, PVal> = {};
      for (;;) {
        this.skip();
        if (this.s.startsWith('>>', this.i)) {
          this.i += 2;
          return { d };
        }
        if (this.s[this.i] !== '/') {
          if (this.i >= this.s.length) return { d };
          this.i++;
          continue;
        }
        this.i++;
        const k = this.word();
        const v = this.value(depth + 1);
        if (v !== undefined) d[k] = v;
      }
    }
    if (c === '[') {
      this.i++;
      const a: PVal[] = [];
      for (;;) {
        this.skip();
        if (this.s[this.i] === ']' || this.i >= this.s.length) {
          this.i++;
          return a;
        }
        const v = this.value(depth + 1);
        if (v === undefined) {
          this.i++;
          continue;
        }
        a.push(v);
      }
    }
    if (c === '/') {
      this.i++;
      return { n: this.word().replace(/#([0-9a-fA-F]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))) };
    }
    if (c === '(') return { s: this.literal() };
    if (c === '<') {
      const e = this.s.indexOf('>', this.i);
      const hex = this.s.slice(this.i + 1, e < 0 ? this.s.length : e).replace(/[^0-9a-fA-F]/g, '');
      this.i = e < 0 ? this.s.length : e + 1;
      let out = '';
      for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt((hex.slice(k, k + 2) + '0').slice(0, 2), 16));
      return { s: out };
    }
    const w = this.word();
    if (!w) {
      this.i++;
      return undefined;
    }
    if (w === 'true' || w === 'false') return w === 'true';
    if (w === 'null') return null;
    const n = Number(w);
    if (Number.isNaN(n)) return { n: `@${w}` }; // Operator (im Inhaltsstrom)
    // Verweis „12 0 R“
    const save = this.i;
    this.skip();
    const g = this.word();
    if (/^\d+$/.test(w) && /^\d+$/.test(g)) {
      this.skip();
      if (this.s[this.i] === 'R' && (this.i + 1 >= this.s.length || WS.test(this.s[this.i + 1]) || DELIM.test(this.s[this.i + 1]))) {
        this.i++;
        return { r: n };
      }
    }
    this.i = save;
    return n;
  }
  literal(): string {
    this.i++;
    let out = '';
    let depth = 1;
    while (this.i < this.s.length) {
      const c = this.s[this.i++];
      if (c === '\\') {
        const e = this.s[this.i++];
        const map: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
        if (e in map) out += map[e];
        else if (/[0-7]/.test(e)) {
          let o = e;
          while (o.length < 3 && /[0-7]/.test(this.s[this.i])) o += this.s[this.i++];
          out += String.fromCharCode(parseInt(o, 8) & 255);
        } else if (e === '\r') {
          if (this.s[this.i] === '\n') this.i++;
        } else if (e !== '\n') out += e;
        continue;
      }
      if (c === '(') depth++;
      if (c === ')' && --depth === 0) break;
      out += c;
    }
    return out;
  }
}

async function inflate(b: Uint8Array): Promise<Uint8Array | null> {
  for (const fmt of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(fmt);
      const w = ds.writable.getWriter();
      void w.write(b as unknown as BufferSource).catch(() => undefined);
      void w.close().catch(() => undefined);
      const out = new Uint8Array(await new Response(ds.readable).arrayBuffer());
      if (out.length) return out;
    } catch {
      /* nächstes Format */
    }
  }
  return null;
}

/** Text in PDF-Zeichenketten (Lesezeichen, Info): UTF-16BE mit BOM oder PDFDocEncoding (≈ Latin-1) */
export function pdfText(s: string): string {
  if (s.charCodeAt(0) === 0xfe && s.charCodeAt(1) === 0xff) {
    let o = '';
    for (let i = 2; i + 1 < s.length; i += 2) o += String.fromCharCode((s.charCodeAt(i) << 8) | s.charCodeAt(i + 1));
    return o;
  }
  if (s.startsWith('ï»¿')) return new TextDecoder().decode(Uint8Array.from(s.slice(3), (c) => c.charCodeAt(0)));
  return s;
}

class PdfFile {
  objs = new Map<number, PDict | PVal>();
  constructor(public bin: string, public bytes: Uint8Array) {}
  get(v: PVal | undefined, hops = 0): PVal | undefined {
    return isRef(v) && hops < 20 ? this.get(this.objs.get(v.r), hops + 1) : v;
  }
  dict(v: PVal | undefined): PDict | undefined {
    const x = this.get(v);
    return isDict(x) ? x : undefined;
  }
  async streamOf(d: PDict): Promise<Uint8Array | null> {
    if (!d.stream) return null;
    const raw = this.bytes.subarray(d.stream[0], d.stream[1]);
    const f = this.get(d.d.Filter);
    const filters = Array.isArray(f) ? f.map((x) => this.get(x)) : f ? [f] : [];
    let data: Uint8Array | null = raw;
    for (const x of filters) {
      if (!isName(x) || !data) return null;
      if (x.n === 'FlateDecode' || x.n === 'Fl') data = await inflate(data);
      else return null; // andere Filter (Bilder, LZW …) brauchen wir für Text nicht
    }
    return data;
  }
}

/** Alle Objekte „n g obj … endobj“ samt Strömen; dazu Objekte aus Objekt-Strömen (PDF 1.5) */
async function parsePdf(bytes: Uint8Array): Promise<PdfFile | 'encrypted' | null> {
  const bin = bytesToBin(bytes);
  const head = bin.indexOf('%PDF');
  if (head < 0 || head > 1024) return null;
  const pdf = new PdfFile(bin, bytes);
  const re = /(\d+)\s+\d+\s+obj\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(bin))) {
    const lx = new Lexer(bin, m.index + m[0].length);
    const v = lx.value();
    if (v === undefined) continue;
    lx.skip();
    if (isDict(v) && bin.startsWith('stream', lx.i)) {
      let a = lx.i + 6;
      if (bin[a] === '\r') a++;
      if (bin[a] === '\n') a++;
      const len = typeof v.d.Length === 'number' ? v.d.Length : -1;
      // /Length direkt angegeben und passend → genau so viele Bytes; sonst bis „endstream“ (ohne Zeilenende davor)
      const exact = len >= 0 && /^\s*endstream/.test(bin.slice(a + len, a + len + 24));
      let e = exact ? a + len : bin.indexOf('endstream', a);
      if (e < 0) e = bin.length;
      let end = e;
      if (!exact) while (end > a && (bin[end - 1] === '\n' || bin[end - 1] === '\r')) end--;
      v.stream = [a, end];
      re.lastIndex = e;
    }
    pdf.objs.set(+m[1], v);
  }
  // Verschlüsselt? (Trailer oder Querverweis-Strom mit /Encrypt)
  if (/\/Encrypt\s*\d+\s+\d+\s+R/.test(bin) || /\/Encrypt\s*<</.test(bin)) return 'encrypted';
  // Objekt-Ströme auspacken
  for (const v of [...pdf.objs.values()]) {
    if (!isDict(v) || !isName(v.d.Type) || v.d.Type.n !== 'ObjStm') continue;
    const data = await pdf.streamOf(v);
    const n = typeof v.d.N === 'number' ? v.d.N : 0;
    const first = typeof v.d.First === 'number' ? v.d.First : 0;
    if (!data || !n) continue;
    const s = bytesToBin(data);
    const nums = s.slice(0, first).trim().split(/\s+/).map(Number);
    for (let k = 0; k + 1 < nums.length && k / 2 < n; k += 2) {
      if (pdf.objs.has(nums[k])) continue;
      const val = new Lexer(s, first + nums[k + 1]).value();
      if (val !== undefined) pdf.objs.set(nums[k], val);
    }
  }
  return pdf;
}

function catalogOf(pdf: PdfFile): PDict | undefined {
  const rootRef = /\/Root\s+(\d+)\s+\d+\s+R/.exec(pdf.bin);
  const byRef = rootRef ? pdf.dict({ r: +rootRef[1] }) : undefined;
  if (byRef) return byRef;
  for (const v of pdf.objs.values()) if (isDict(v) && isName(v.d.Type) && v.d.Type.n === 'Catalog') return v;
  return undefined;
}

/** Lesezeichen (Outline) des PDFs als Überschriften – Ebene = Tiefe im Lesezeichen-Baum */
function bookmarks(pdf: PdfFile): Heading[] {
  const out: Heading[] = [];
  const root = pdf.dict(catalogOf(pdf)?.d.Outlines);
  const seen = new Set<PDict>();
  const walk = (first: PVal | undefined, level: number) => {
    let node = pdf.dict(first);
    while (node && !seen.has(node) && out.length < IMPORT_MAX * 2) {
      seen.add(node);
      const t = pdf.get(node.d.Title);
      if (isStr(t)) out.push({ level, text: pdfText(t.s) });
      if (level < 6) walk(node.d.First, level + 1);
      node = pdf.dict(node.d.Next);
    }
  };
  if (root) walk(root.d.First, 1);
  return out;
}

/** ToUnicode-Tabelle (bfchar/bfrange) → Code → Text; `bytes` = Länge eines Codes */
export function parseToUnicode(s: string): { map: Map<number, string>; bytes: number } {
  const map = new Map<number, string>();
  const hex = (h: string) => parseInt(h, 16);
  const utf16 = (h: string) => {
    let o = '';
    for (let i = 0; i + 3 < h.length + 0; i += 4) o += String.fromCharCode(hex(h.slice(i, i + 4)));
    return o || String.fromCharCode(hex(h));
  };
  const cs = /begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(s);
  const bytes = cs ? Math.max(1, Math.ceil(cs[1].length / 2)) : 2;
  for (const blk of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) map.set(hex(m[1]), utf16(m[2]));
  }
  for (const blk of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<([0-9a-fA-F]+)>|\[([^\]]*)\])/g)) {
      const a = hex(m[1]);
      const b = Math.min(hex(m[2]), a + 0xffff);
      if (m[4] !== undefined) {
        const base = utf16(m[4]);
        const last = base.charCodeAt(base.length - 1);
        for (let c = a; c <= b; c++) map.set(c, base.slice(0, -1) + String.fromCharCode(last + (c - a)));
      } else {
        const arr = [...(m[5] ?? '').matchAll(/<([0-9a-fA-F]+)>/g)].map((x) => utf16(x[1]));
        arr.forEach((t, k) => map.set(a + k, t));
      }
    }
  }
  return { map, bytes };
}

type Font = { map: Map<number, string>; bytes: number } | null;

/** Text einer Seite als Zeilen (Zeilenwechsel nach senkrechter Lage) */
async function pageLines(pdf: PdfFile, page: PDict, fontCache: Map<PDict, Font>): Promise<string[]> {
  // Ressourcen erben sich über den Seitenbaum
  let res: PDict | undefined;
  for (let n: PDict | undefined = page, k = 0; n && !res && k < 30; n = pdf.dict(n.d.Parent), k++) res = pdf.dict(n.d.Resources);
  const fonts = pdf.dict(res?.d.Font);
  const fontOf = async (name: string): Promise<Font> => {
    const fd = pdf.dict(fonts?.d[name]);
    if (!fd) return null;
    if (fontCache.has(fd)) return fontCache.get(fd)!;
    let f: Font = null;
    const tu = pdf.dict(fd.d.ToUnicode);
    const data = tu ? await pdf.streamOf(tu) : null;
    if (data) f = parseToUnicode(bytesToBin(data));
    fontCache.set(fd, f);
    return f;
  };
  const c = pdf.get(page.d.Contents);
  const parts = Array.isArray(c) ? c.map((x) => pdf.dict(x)) : [pdf.dict(c)];
  let src = '';
  for (const p of parts) {
    const d = p ? await pdf.streamOf(p) : null;
    if (d) src += `${bytesToBin(d)}\n`;
  }
  const lines: string[] = [];
  let cur = '';
  let y: number | null = null;
  let lineY: number | null = null;
  let font: Font = null;
  const stack: PVal[] = [];
  const decode = (s: string): string => {
    if (!font) return s;
    let o = '';
    for (let i = 0; i < s.length; i += font.bytes) {
      let code = 0;
      for (let k = 0; k < font.bytes; k++) code = (code << 8) | (s.charCodeAt(i + k) || 0);
      o += font.map.get(code) ?? (font.bytes === 1 ? String.fromCharCode(code) : '');
    }
    return o;
  };
  const flush = () => {
    if (cur.trim()) lines.push(cur);
    cur = '';
  };
  const moveTo = (ny: number) => {
    if (lineY !== null && Math.abs(ny - lineY) > 1.5) flush();
    lineY = ny;
  };
  const lx = new Lexer(src);
  for (let guard = 0; lx.i < src.length && guard < 2_000_000; guard++) {
    const v = lx.value();
    if (v === undefined) continue;
    if (!isName(v) || !v.n.startsWith('@')) {
      stack.push(v);
      if (stack.length > 64) stack.shift();
      continue;
    }
    const op = v.n.slice(1);
    const num = (k: number) => (typeof stack[stack.length - k] === 'number' ? (stack[stack.length - k] as number) : 0);
    if (op === 'BI') {
      // eingebettetes Bild überspringen
      const e = src.indexOf('EI', lx.i);
      lx.i = e < 0 ? src.length : e + 2;
    } else if (op === 'BT') {
      y = 0;
    } else if (op === 'Tf') {
      const n = stack[stack.length - 2];
      if (isName(n)) font = await fontOf(n.n);
    } else if (op === 'Tm') {
      y = num(1);
      moveTo(y);
    } else if (op === 'Td' || op === 'TD') {
      const ty = num(1);
      y = (y ?? 0) + ty;
      if (ty) moveTo(y);
      else if (num(2) > 0 && cur && !cur.endsWith(' ')) cur += ' ';
    } else if (op === 'T*') {
      flush();
    } else if (op === 'Tj' || op === "'" || op === '"') {
      if (op !== 'Tj') flush();
      const s = stack[stack.length - 1];
      if (isStr(s)) cur += decode(s.s);
    } else if (op === 'TJ') {
      const a = stack[stack.length - 1];
      if (Array.isArray(a)) for (const x of a) {
        if (isStr(x)) cur += decode(x.s);
        else if (typeof x === 'number' && x < -180 && !cur.endsWith(' ')) cur += ' ';
      }
    }
    stack.length = 0;
  }
  flush();
  return lines;
}

/** Seiten in Lesereihenfolge (Seitenbaum) */
function pagesOf(pdf: PdfFile): PDict[] {
  const out: PDict[] = [];
  const seen = new Set<PDict>();
  const walk = (v: PVal | undefined, depth: number) => {
    const n = pdf.dict(v);
    if (!n || seen.has(n) || depth > 40 || out.length > 2000) return;
    seen.add(n);
    const kidsV = pdf.get(n.d.Kids);
    if (Array.isArray(kidsV)) for (const k of kidsV) walk(k, depth + 1);
    else out.push(n);
  };
  walk(catalogOf(pdf)?.d.Pages, 0);
  return out;
}

/** Titel aus den Dokument-Infos (/Title), wenn vorhanden */
function pdfTitle(pdf: PdfFile): string {
  const ref = /\/Info\s+(\d+)\s+\d+\s+R/.exec(pdf.bin);
  const info = ref ? pdf.dict({ r: +ref[1] }) : undefined;
  const t = pdf.get(info?.d.Title);
  return isStr(t) ? tidy(pdfText(t.s)) : '';
}

/** Überschriften eines PDFs: Lesezeichen, sonst nummerierte Zeilen der ersten Seiten */
export async function headingsFromPdf(bytes: Uint8Array, maxPages = 80): Promise<{ heads: Heading[]; source: ImportSource; title: string } | ImportError> {
  const pdf = await parsePdf(bytes);
  if (pdf === 'encrypted') return 'encrypted';
  if (!pdf) return 'broken';
  const title = pdfTitle(pdf);
  const bm = bookmarks(pdf);
  if (bm.length >= 2) return { heads: bm, source: 'pdf-bookmarks', title };
  const lines: string[] = [];
  const cache = new Map<PDict, Font>();
  for (const p of pagesOf(pdf).slice(0, maxPages)) lines.push(...(await pageLines(pdf, p, cache)));
  return { heads: headingsFromLines(lines), source: 'pdf-text', title };
}

// ---------------------------------------------------------------- Vorschlag → Vorlage

/** Blätter, die man einem Kapitel zuordnen kann (alle Blätter der Standardvorlage außer Deckblatt und Anlagen) */
export const assignableSheets = (): FormDef[] => GPM_D.forms.filter((f) => f.id !== 'cover');

/** Kennung eines Textkapitels: aus der Vorlagen-Kennung, eindeutig je Vorlage (Texte hängen an ihr) */
const textId = (tid: string, n: number) => `imp-${tid.replace(/[^\w]/g, '').slice(-10)}-${n}`;

/**
 * Vorlage aus dem geprüften Vorschlag: Deckblatt vorn, jedes übernommene Kapitel als zugeordnetes Blatt (Titel und
 * Nummer aus dem Dokument, das Blatt behält Inhalt und Spalten) oder als Textkapitel. Nummern aus dem Dokument
 * bleiben stehen (eigene Nummern); ohne Nummern zählt E-Sources automatisch.
 */
export function templateFromProposal(ws: Workspace, pr: OutlineProposal, id: string): FormTemplate | ImportError {
  if ((ws.formTemplates?.length ?? 0) >= TEMPLATES_MAX) return 'full';
  const items = pr.items.filter((x) => x.take && x.title.trim());
  if (!items.length) return 'empty';
  const cover = GPM_D.forms.find((f) => f.id === 'cover')!;
  const used = new Set<string>();
  const forms: FormDef[] = [JSON.parse(JSON.stringify(cover)) as FormDef];
  let prev = -1;
  items.forEach((it, k) => {
    const depth = Math.max(0, Math.min(2, it.depth, prev + 1)) as 0 | 1 | 2;
    prev = depth;
    const base = it.sheet && !used.has(it.sheet) ? GPM_D.forms.find((f) => f.id === it.sheet && f.id !== 'cover') : undefined;
    const chapter = pr.numbered ? it.chapter : '';
    const f: FormDef = base
      ? { ...(JSON.parse(JSON.stringify(base)) as FormDef), chapter, name: it.title.trim().slice(0, 80), sub: base.name }
      : { id: textId(id, k + 1), chapter, name: it.title.trim().slice(0, 80), source: 'texts', layout: 'fields', columns: [{ key: 'text' }], stage: 2 };
    if (base) used.add(base.id);
    if (!f.sub) delete f.sub;
    if (depth) f.depth = depth as 1 | 2;
    else delete f.depth;
    delete f.off;
    forms.push(f);
  });
  const taken = new Set(templatesOf(ws).map((t) => t.name.toLowerCase()));
  let name = pr.name.trim().slice(0, 54) || 'Eingelesene Gliederung';
  if (taken.has(name.toLowerCase())) for (let i = 2; i < 100 && taken.has(name.toLowerCase()); i++) name = `${pr.name.trim().slice(0, 50)} (${i})`;
  return { id, name, forms, ...(pr.numbered ? {} : { auto: true as const }) };
}

/** Art der Datei an Endung und Typ */
export function importKind(name: string, type = ''): 'pdf' | 'word' | 'markdown' | null {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  if (ext === 'pdf' || type === 'application/pdf') return 'pdf';
  if (ext === 'docx' || ext === 'docm') return 'word';
  if (['md', 'markdown', 'txt', 'text'].includes(ext) || type.startsWith('text/')) return 'markdown';
  return null;
}

/** Dateiname ohne Endung als Vorschlag für den Namen der Vorlage */
export const baseName = (name: string): string => name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
