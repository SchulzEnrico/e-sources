/**
 * A355 (F-282, E3/W8): kleiner PDF-Schreiber ohne fremde Bibliothek – A4, Open Sans eingebettet, Linien und Flächen, Text
 * such- und kopierbar. Eine echte Datei statt Drucken, weil die App auf dem iPhone-Home-Bildschirm nur so zuverlässig teilen kann.
 * Zeichen, die Open Sans nicht hat (Emoji, kyrillisch …), zeichnet `draw` als kleines Bild – nichts Geschriebenes fällt still weg.
 */
export const W = 595.28;
export const H = 841.89;
type Bytes = Uint8Array<ArrayBuffer>;
export interface Font { file: Bytes; gid: Map<number, number>; adv: (g: number) => number; up: number; asc: number; desc: number; box: number[] }
export interface Glyph { w: number; h: number; px: number; py: number; rgb: Bytes; alpha: Bytes }
/** Zeichen als Bild; `w` und `h` in Schriftgrößen */
export type DrawGlyph = (ch: string, bold: boolean) => Glyph | null;

const pipe = async (b: Bytes, t: GenericTransformStream): Promise<Bytes> => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t as ReadableWritablePair<Bytes, Bytes>)).arrayBuffer());
/** WOFF → TrueType-Tabellen, die ein PDF braucht */
export async function readFont(woff: ArrayBuffer): Promise<Font> {
  const v = new DataView(woff);
  if (v.getUint32(0) !== 0x774f4646) throw new Error('keine WOFF-Schrift');
  const t = new Map<string, { data: Bytes; sum: number }>();
  for (let i = 0, o = 44; i < v.getUint16(12); i++, o += 20) {
    const tag = String.fromCharCode(...new Uint8Array(woff, o, 4));
    const off = v.getUint32(o + 4), comp = v.getUint32(o + 8), orig = v.getUint32(o + 12);
    const raw = new Uint8Array(woff.slice(off, off + comp));
    t.set(tag, { data: comp < orig ? await pipe(raw, new DecompressionStream('deflate')) : raw, sum: v.getUint32(o + 16) });
  }
  const dv = (n: string) => { const d = t.get(n)!.data; return new DataView(d.buffer, d.byteOffset, d.byteLength); };
  const head = dv('head'), hhea = dv('hhea'), hmtx = dv('hmtx'), cmap = dv('cmap');
  const nh = hhea.getUint16(34);
  const gid = new Map<number, number>();
  for (let i = 0; i < cmap.getUint16(2); i++) {
    const o = cmap.getUint32(8 + i * 8), fmt = cmap.getUint16(o);
    if (fmt === 12) for (let k = 0; k < cmap.getUint32(o + 12); k++) { const g = o + 16 + k * 12; for (let c = cmap.getUint32(g); c <= cmap.getUint32(g + 4); c++) gid.set(c, cmap.getUint32(g + 8) + c - cmap.getUint32(g)); }
    else if (fmt === 4) {
      const n = cmap.getUint16(o + 6) / 2;
      for (let k = 0; k < n; k++) {
        const end = cmap.getUint16(o + 14 + k * 2), start = cmap.getUint16(o + 16 + n * 2 + k * 2), delta = cmap.getUint16(o + 16 + n * 4 + k * 2), ro = o + 16 + n * 6 + k * 2, r = cmap.getUint16(ro);
        for (let c = start; c <= end && c < 0xffff; c++) { const g = r ? cmap.getUint16(ro + r + (c - start) * 2) : c; const x = r && !g ? 0 : (g + delta) & 0xffff; if (x) gid.set(c, x); }
      }
    }
  }
  const tags = ['cvt ', 'fpgm', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'prep'].filter((x) => t.has(x));
  let pos = 12 + tags.length * 16; const size = pos + tags.reduce((a, x) => a + ((t.get(x)!.data.length + 3) & ~3), 0);
  const file = new Uint8Array(size); const f = new DataView(file.buffer); const p2 = 2 ** Math.floor(Math.log2(tags.length));
  f.setUint32(0, 0x00010000); f.setUint16(4, tags.length); f.setUint16(6, p2 * 16); f.setUint16(8, Math.log2(p2)); f.setUint16(10, (tags.length - p2) * 16);
  tags.forEach((x, i) => { const d = t.get(x)!; const o = 12 + i * 16; for (let k = 0; k < 4; k++) file[o + k] = x.charCodeAt(k); f.setUint32(o + 4, d.sum); f.setUint32(o + 8, pos); f.setUint32(o + 12, d.data.length); file.set(d.data, pos); pos += (d.data.length + 3) & ~3; });
  return { file, gid, up: head.getUint16(18), asc: hhea.getInt16(4), desc: hhea.getInt16(6), box: [36, 38, 40, 42].map((o) => head.getInt16(o)), adv: (g) => hmtx.getUint16(Math.min(g, nh - 1) * 4) };
}

const n2 = (n: number) => String(+n.toFixed(2));
export type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const split = (s: string): string[] => (typeof Intl !== 'undefined' && 'Segmenter' in Intl ? [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : Array.from(s));
/** Zeichen ohne eigene Breite und andere Leerzeichen */
const tidy = (s: string) => s.normalize('NFC').replace(/[​-‍︎﻿](?![\p{Extended_Pictographic}])/gu, '').replace(/[\t -   ]/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '');

/** Felder zum Ausfüllen (A364). Maße von oben links wie bei `rect`. `value` ist schon eingetragen und bleibt änderbar. */
export type Field = { name: string; tip: string; page: number } & ({ kind: 'text'; x: number; y: number; w: number; h: number; value?: string; /** rechnet die Summe dieser Auswahlfelder, wo das Programm es kann */ sum?: string[] } | { kind: 'pick'; spots: { x: number; y: number; d: number; value: string }[]; value?: string });

export class Pdf {
  pages: string[] = [];
  fields: Field[] = [];
  private used: [Map<number, number>, Map<number, number>] = [new Map(), new Map()];
  private imgs = new Map<string, { id: number; g: Glyph } | null>();
  constructor(private fonts: [Font, Font], private draw: DrawGlyph = () => null) {}
  addPage() { this.pages.push(''); }
  private put(s: string, page = this.pages.length - 1) { this.pages[page] += `${s}\n`; }
  private runs(s: string, bold: boolean): ({ g: number[] } | { img: { id: number; g: Glyph } })[] {
    const f = this.fonts[bold ? 1 : 0]; const out: ({ g: number[] } | { img: { id: number; g: Glyph } })[] = [];
    for (const ch of split(tidy(s))) {
      const cps = Array.from(ch).map((c) => c.codePointAt(0)!);
      let g: number[] | null = cps.every((c) => f.gid.has(c)) ? cps.map((c) => f.gid.get(c)!) : null;
      if (!g) {
        const key = `${bold ? 'b' : 'r'}${ch}`;
        if (!this.imgs.has(key)) { const d = this.draw(ch, bold); this.imgs.set(key, d ? { id: [...this.imgs.values()].filter(Boolean).length, g: d } : null); }
        const img = this.imgs.get(key);
        if (img) { out.push({ img }); continue; }
        g = [f.gid.get(63)!]; // „?“ statt stillem Weglassen
      }
      if (g.length === cps.length) g.forEach((x, i) => this.used[bold ? 1 : 0].set(x, cps[i]!));
      const last = out.at(-1);
      if (last && 'g' in last) last.g.push(...g); else out.push({ g });
    }
    return out;
  }
  private runWidth(r: { g: number[] } | { img: { g: Glyph } }, size: number, bold: boolean): number { const f = this.fonts[bold ? 1 : 0]; return 'g' in r && Array.isArray(r.g) ? (r.g.reduce((a, x) => a + f.adv(x), 0) / f.up) * size : (r as { img: { g: Glyph } }).img.g.w * size; }
  width(s: string, size: number, bold = false): number { return this.runs(s, bold).reduce((a, r) => a + this.runWidth(r, size, bold), 0); }
  /** `y` ist die Grundlinie, von oben gemessen */
  text(x: number, y: number, s: string, size: number, o: { bold?: boolean; color?: Rgb; align?: 'left' | 'center' | 'right'; page?: number } = {}) {
    const bold = !!o.bold; const runs = this.runs(s, bold);
    if (o.align) { const w = runs.reduce((a, r) => a + this.runWidth(r, size, bold), 0); if (o.align === 'right') x -= w; if (o.align === 'center') x -= w / 2; }
    for (const r of runs) {
      if ('g' in r) this.put(`BT ${(o.color ?? [0.1, 0.1, 0.12]).map(n2).join(' ')} rg /F${bold ? 1 : 0} ${n2(size)} Tf ${n2(x)} ${n2(H - y)} Td <${r.g.map((g) => g.toString(16).padStart(4, '0')).join('')}> Tj ET`, o.page);
      else this.put(`q ${n2(r.img.g.w * size)} 0 0 ${n2(r.img.g.h * size)} ${n2(x)} ${n2(H - y - size * 0.28)} cm /I${r.img.id} Do Q`, o.page);
      x += this.runWidth(r, size, bold);
    }
  }
  rect(x: number, y: number, w: number, h: number, c: Rgb) { this.put(`${c.map(n2).join(' ')} rg ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re f`); }
  circle(x: number, y: number, r: number, c: Rgb) { const k = r * 0.5523, Y = H - y; this.put(`${c.map(n2).join(' ')} rg ${n2(x + r)} ${n2(Y)} m ${[[r, k, k, r, 0, r], [-k, r, -r, k, -r, 0], [-r, -k, -k, -r, 0, -r], [k, -r, r, -k, r, 0]].map((a) => `${a.map((v, i) => n2(i % 2 ? Y + v : x + v)).join(' ')} c`).join(' ')} f`); }
  /** Linienzug x, y, x, y … */
  path(p: number[], w: number, c: Rgb) { let d = `${n2(p[0]!)} ${n2(H - p[1]!)} m`; if (p.length < 4) d += ` ${n2(p[0]! + 0.05)} ${n2(H - p[1]!)} l`; for (let i = 2; i < p.length; i += 2) d += ` ${n2(p[i]!)} ${n2(H - p[i + 1]!)} l`; this.put(`q 1 J 1 j ${n2(w)} w ${c.map(n2).join(' ')} RG ${d} S Q`); }
  /** Text in Zeilen brechen; zu lange Wörter werden geteilt */
  wrap(s: string, size: number, max: number, bold = false): string[] {
    const out: string[] = [];
    for (const para of s.replace(/\r/g, '').split('\n')) {
      let line = '';
      for (const word of para.split(/ +/)) {
        const t = line ? `${line} ${word}` : word;
        if (this.width(t, size, bold) <= max) { line = t; continue; }
        if (line) out.push(line);
        line = word;
        while (this.width(line, size, bold) > max) { const c = split(line); let lo = 1, hi = c.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.width(c.slice(0, m).join(''), size, bold) <= max) lo = m; else hi = m - 1; } out.push(c.slice(0, lo).join('')); line = c.slice(lo).join(''); }
      }
      out.push(line);
    }
    return out;
  }
  async bytes(title: string): Promise<Bytes> {
    const enc = new TextEncoder(); const parts: Bytes[] = []; let len = 0; const at: number[] = [];
    const push = (x: string | Bytes) => { const b = typeof x === 'string' ? (enc.encode(x) as Bytes) : x; parts.push(b); len += b.length; };
    const obj = (id: number, body: string) => { at[id] = len; push(`${id} 0 obj\n${body}\nendobj\n`); };
    const zip = typeof CompressionStream === 'function';
    const stream = async (id: number, dict: string, data: Bytes) => { const d = zip ? await pipe(data, new CompressionStream('deflate')) : data; at[id] = len; push(`${id} 0 obj\n<< ${dict}${zip ? ' /Filter /FlateDecode' : ''} /Length ${d.length} >>\nstream\n`); push(d); push('\nendstream\nendobj\n'); };
    const hex = (s: string) => `<FEFF${Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;
    const imgs = [...this.imgs.values()].filter((x): x is { id: number; g: Glyph } => !!x);
    const F = 4, I = F + 10, P = I + imgs.length * 2; // 1 Katalog, 2 Seiten, 3 Info, je Schrift 5 Objekte, je Bild 2, je Seite 2
    push('%PDF-1.5\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10]));
    const A = P + this.pages.length * 2; const ids: number[] = []; let next = A + 2; // Formular: Schrift, Haken-Schrift, dann je Feld seine Objekte
    const kids = new Map<number, number[]>(); const onPage = (p: number, id: number) => kids.set(p, [...(kids.get(p) ?? []), id]);
    const form = this.fields.map((f) => { const id = next++; ids.push(id); if (f.kind === 'text') { onPage(f.page, id); const look = next++; return { f, id, look, spots: [] as { id: number; on: number; off: number }[] }; } return { f, id, look: 0, spots: f.spots.map(() => { const s = { id: next++, on: next++, off: next++ }; onPage(f.page, s.id); return s; }) }; });
    const sums = form.filter((x) => x.f.kind === 'text' && x.f.sum).map((x) => `${x.id} 0 R`);
    obj(1, `<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) /ViewerPreferences << /DisplayDocTitle true >>${form.length ? ` /AcroForm << /Fields [${ids.map((i) => `${i} 0 R`).join(' ')}] /DR << /Font << /Helv ${A} 0 R /ZaDb ${A + 1} 0 R >> >> /DA (/Helv 11 Tf 0.1 0.1 0.12 rg)${sums.length ? ` /CO [${sums.join(' ')}]` : ''} >>` : ''} >>`);
    obj(2, `<< /Type /Pages /Count ${this.pages.length} /Kids [${this.pages.map((_, i) => `${P + i * 2} 0 R`).join(' ')}] >>`);
    obj(3, `<< /Title ${hex(title)} /Creator (ES-zen) >>`);
    for (const k of [0, 1] as const) {
      const f = this.fonts[k], o = F + k * 5, s = (n: number) => Math.round((n / f.up) * 1000); const name = k ? 'OpenSans-Bold' : 'OpenSans-Regular'; const u = [...this.used[k]].sort((a, b) => a[0] - b[0]);
      obj(o, `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${o + 1} 0 R] /ToUnicode ${o + 4} 0 R >>`);
      obj(o + 1, `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /CIDToGIDMap /Identity /FontDescriptor ${o + 2} 0 R /DW 600 /W [${u.map(([g]) => `${g} [${s(f.adv(g))}]`).join(' ')}] >>`);
      obj(o + 2, `<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${f.box.map(s).join(' ')}] /ItalicAngle 0 /Ascent ${s(f.asc)} /Descent ${s(f.desc)} /CapHeight 714 /StemV ${k ? 140 : 80} /FontFile2 ${o + 3} 0 R >>`);
      await stream(o + 3, `/Length1 ${f.file.length}`, f.file);
      const uni = (c: number) => Array.from({ length: String.fromCodePoint(c).length }, (_, i) => String.fromCodePoint(c).charCodeAt(i).toString(16).padStart(4, '0')).join('');
      const chunks: string[] = []; for (let i = 0; i < u.length; i += 100) { const c = u.slice(i, i + 100); chunks.push(`${c.length} beginbfchar\n${c.map(([g, x]) => `<${g.toString(16).padStart(4, '0')}> <${uni(x)}>`).join('\n')}\nendbfchar`); }
      await stream(o + 4, '', enc.encode(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n${chunks.join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`) as Bytes);
    }
    for (const { id, g } of imgs) {
      const dict = `/Type /XObject /Subtype /Image /Width ${g.px} /Height ${g.py} /BitsPerComponent 8`;
      await stream(I + id * 2, `${dict} /ColorSpace /DeviceRGB /SMask ${I + id * 2 + 1} 0 R`, g.rgb);
      await stream(I + id * 2 + 1, `${dict} /ColorSpace /DeviceGray`, g.alpha);
    }
    for (const [i, c] of this.pages.entries()) {
      obj(P + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${P + i * 2 + 1} 0 R /Resources << /Font << /F0 ${F} 0 R /F1 ${F + 5} 0 R >>${imgs.length ? ` /XObject << ${imgs.map((x) => `/I${x.id} ${I + x.id * 2} 0 R`).join(' ')} >>` : ''} >>${kids.has(i) ? ` /Annots [${kids.get(i)!.map((k) => `${k} 0 R`).join(' ')}] /Tabs /S` : ''} >>`);
      await stream(P + i * 2 + 1, '', enc.encode(c) as Bytes);
    }
    if (form.length) {
      obj(A, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); obj(A + 1, '<< /Type /Font /Subtype /Type1 /BaseFont /ZapfDingbats >>');
      const ring = (r: number, dot: boolean) => { const c = (q: number) => { const k = q * 0.5523, m = r; return `${n2(m + q)} ${n2(m)} m ${[[q, k, k, q, 0, q], [-k, q, -q, k, -q, 0], [-q, -k, -k, -q, 0, -q], [k, -q, q, -k, q, 0]].map((a) => `${a.map((v) => n2(m + v)).join(' ')} c`).join(' ')}`; }; return `1 1 1 rg 0.25 0.26 0.3 RG 1 w ${c(r - 0.8)} b${dot ? ` 0.1 0.1 0.12 rg ${c(r * 0.52)} f` : ''}`; };
      const latin = (t: string) => Array.from(t).map((c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63).toString(16).padStart(2, '0')).join('');
      for (const { f, id, look, spots } of form) {
        const page = `${P + f.page * 2} 0 R`;
        if (f.kind === 'text') {
          const js = f.sum ? ` /AA << /C << /S /JavaScript /JS ${hex(`var l = ${JSON.stringify(f.sum)}, n = 0, ok = true; for (var i = 0; i < l.length; i++) { var v = this.getField(l[i]).value; if (v === "Off" || v === "") { if (this.getField(l[0]).value != "0" || i === 0 || i > 7) ok = false; } else if (this.getField(l[0]).value != "0" || i === 0 || i > 7) n += Number(v); } event.value = ok ? n : "";`)} >> >>` : '';
          obj(id, `<< /Type /Annot /Subtype /Widget /FT /Tx /T ${hex(f.name)} /TU ${hex(f.tip)} /F 4 /P ${page} /Rect [${[f.x, H - f.y - f.h, f.x + f.w, H - f.y].map(n2).join(' ')}] /DA (/Helv 11 Tf 0.1 0.1 0.12 rg) /MK << /BC [0.45 0.46 0.5] /BG [1 1 1] >> /BS << /W 0.8 /S /S >> /V ${hex(f.value ?? '')} /AP << /N ${look} 0 R >>${js} >>`);
          await stream(look, `/Type /XObject /Subtype /Form /BBox [0 0 ${n2(f.w)} ${n2(f.h)}] /Resources << /Font << /Helv ${A} 0 R >> >>`, enc.encode(`1 1 1 rg 0.45 0.46 0.5 RG 0.8 w 0.4 0.4 ${n2(f.w - 0.8)} ${n2(f.h - 0.8)} re B /Tx BMC q BT /Helv 11 Tf 0.1 0.1 0.12 rg 4 ${n2(f.h / 2 - 3.8)} Td <${latin(f.value ?? '')}> Tj ET Q EMC`) as Bytes);
          continue;
        }
        const v = f.spots.some((s) => s.value === f.value) ? f.value! : 'Off';
        obj(id, `<< /FT /Btn /Ff 32768 /T ${hex(f.name)} /TU ${hex(f.tip)} /V /${v} /DV /Off /Kids [${spots.map((s) => `${s.id} 0 R`).join(' ')}] >>`);
        for (const [i, s] of spots.entries()) {
          const p = f.spots[i]!; const r = p.d / 2; const box = `/Type /XObject /Subtype /Form /BBox [0 0 ${n2(p.d)} ${n2(p.d)}]`;
          obj(s.id, `<< /Type /Annot /Subtype /Widget /Parent ${id} 0 R /F 4 /P ${page} /Rect [${[p.x, H - p.y - p.d, p.x + p.d, H - p.y].map(n2).join(' ')}] /AS /${v === p.value ? v : 'Off'} /MK << /CA (l) >> /DA (/ZaDb 0 Tf 0.1 0.1 0.12 rg) /AP << /N << /${p.value} ${s.on} 0 R /Off ${s.off} 0 R >> >> >>`);
          await stream(s.on, box, enc.encode(ring(r, true)) as Bytes); await stream(s.off, box, enc.encode(ring(r, false)) as Bytes);
        }
      }
    }
    const count = form.length ? next : A; const start = len;
    push(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    const out = new Uint8Array(len); let o = 0; for (const x of parts) { out.set(x, o); o += x.length; }
    return out;
  }
}
