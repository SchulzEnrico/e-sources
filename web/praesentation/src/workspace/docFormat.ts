/**
 * V194 (F-148 Stufe D3, Doc „V188 – Word und Excel im Portal“, W1/W26): Word formatieren und umbauen – ohne Bibliothek.
 * - fett, kursiv, unterstrichen für einen Textbereich eines Absatzes (Läufe werden an den Grenzen geteilt, alle
 *   anderen Angaben des Laufs – Schrift, Größe, Farbe – bleiben);
 * - neuer Absatz nach einem Absatz (übernimmt dessen Absatz- und Zeichenformat, nie einen Abschnittswechsel);
 * - Bild einfügen (eigener Absatz) bzw. ein Bild ersetzen (Breite bleibt, Höhe nach dem neuen Seitenverhältnis).
 * Gearbeitet wird am Quelltext genau eines Absatzes (`<w:p>…</w:p>`); das Packen macht `docEdit.ts` (`saveDocx`).
 * Reine Funktionen (mit Test).
 */
import { elems, escapeXml, find, findAll, kid, kids, parseXml, textOf, type XNode } from './officeXml';

export type RunProp = 'b' | 'i' | 'u';
/** Reihenfolge der Kinder von `w:pPr` laut Schema. */
const PPR_ORDER = ['w:pStyle', 'w:keepNext', 'w:keepLines', 'w:pageBreakBefore', 'w:framePr', 'w:widowControl', 'w:numPr', 'w:suppressLineNumbers', 'w:pBdr', 'w:shd', 'w:tabs', 'w:suppressAutoHyphens', 'w:kinsoku', 'w:wordWrap', 'w:overflowPunct', 'w:topLinePunct', 'w:autoSpaceDE', 'w:autoSpaceDN', 'w:bidi', 'w:adjustRightInd', 'w:snapToGrid', 'w:spacing', 'w:ind', 'w:contextualSpacing', 'w:mirrorIndents', 'w:suppressOverlap', 'w:jc', 'w:textDirection', 'w:textAlignment', 'w:textboxTightWrap', 'w:outlineLvl', 'w:divId', 'w:cnfStyle', 'w:rPr', 'w:sectPr', 'w:pPrChange'];

/**
 * V204: Absatzformat setzen. `styleId` = Formatvorlage (`null` = keine, also „Standard“; `undefined` = bleibt),
 * `align` = Ausrichtung (`left` nimmt `w:jc` weg). Alles andere in `w:pPr` bleibt, die Schema-Reihenfolge wird gehalten.
 */
export function paraFormat(src: string, f: { styleId?: string | null; align?: ParaAlign }): string {
  const p = elems(parseXml(src))[0];
  if (!p || p.n !== 'w:p') return src;
  if (/^<w:p\b[^>]*\/>$/.test(src)) src = `${src.replace(/\s*\/>$/, '>')}</w:p>`;
  const old = kid(elems(parseXml(src))[0], 'w:pPr');
  let pPr = old && old.s !== undefined ? src.slice(old.s, old.e) : '<w:pPr></w:pPr>';
  if (pPr.endsWith('/>')) pPr = pPr.replace(/\s*\/>$/, '></w:pPr>');
  const put = (name: string, xml: string | null) => {
    const node = elems(parseXml(pPr))[0];
    const hit = kid(node, name);
    if (hit && hit.s !== undefined) pPr = pPr.slice(0, hit.s) + pPr.slice(hit.e);
    if (xml === null) return;
    const after = PPR_ORDER.slice(PPR_ORDER.indexOf(name) + 1);
    const next = elems(elems(parseXml(pPr))[0]).find((k) => after.includes(k.n));
    const at = next && next.s !== undefined ? next.s : pPr.lastIndexOf('</w:pPr>');
    pPr = pPr.slice(0, at) + xml + pPr.slice(at);
  };
  if (f.styleId !== undefined) put('w:pStyle', f.styleId === null ? null : `<w:pStyle w:val="${escapeXml(f.styleId)}"/>`);
  if (f.align !== undefined) put('w:jc', f.align === 'left' ? null : `<w:jc w:val="${f.align === 'justify' ? 'both' : f.align}"/>`);
  const empty = /^<w:pPr\b[^>]*>\s*<\/w:pPr>$/.test(pPr);
  if (old && old.s !== undefined) return src.slice(0, old.s) + (empty ? '' : pPr) + src.slice(old.e);
  if (empty) return src;
  const o = /^<w:p\b[^>]*>/.exec(src)![0];
  return o + pPr + src.slice(o.length);
}

/** Format für den Bereich `[from, to)` des Absatztexts (nur `w:t`, wie `WPara.ed`) an- bzw. ausschalten. */
export interface FmtOp {
  from: number;
  to: number;
  prop: RunProp;
  on: boolean;
}
/** V204: Absatzformat – Überschrift (0 = Standard, 1–3) und waagerechte Ausrichtung. */
export interface ParaFmt {
  level?: number;
  align?: ParaAlign;
}
export type ParaAlign = 'left' | 'center' | 'right' | 'justify';
export const PARA_ALIGNS: ParaAlign[] = ['left', 'center', 'right', 'justify'];
/** Schritt am Absatz: neuer Text, Format oder (V204) Absatzformat – in der Reihenfolge, in der sie entstanden sind. */
export type ParaStep = { text: string } | FmtOp | { para: ParaFmt };

const EL: Record<RunProp, string> = { b: 'w:b', i: 'w:i', u: 'w:u' };
/** Reihenfolge der Kinder von `w:rPr` laut Schema (Word ist streng). */
const RPR_ORDER = ['w:rStyle', 'w:rFonts', 'w:b', 'w:bCs', 'w:i', 'w:iCs', 'w:caps', 'w:smallCaps', 'w:strike', 'w:dstrike', 'w:outline', 'w:shadow', 'w:emboss', 'w:imprint', 'w:noProof', 'w:snapToGrid', 'w:vanish', 'w:webHidden', 'w:color', 'w:spacing', 'w:w', 'w:kern', 'w:position', 'w:sz', 'w:szCs', 'w:highlight', 'w:u', 'w:effect', 'w:bdr', 'w:shd', 'w:fitText', 'w:vertAlign', 'w:rtl', 'w:cs', 'w:em', 'w:lang', 'w:eastAsianLayout', 'w:specVanish', 'w:oMath', 'w:rPrChange'];

const isOn = (x: XNode | undefined) => !!x && !['0', 'false', 'none'].includes(x.a['w:val'] ?? '');
const piece = (src: string, n: XNode) => src.slice(n.s!, n.e!);
const wt = (s: string) => `<w:t xml:space="preserve">${escapeXml(s)}</w:t>`;

/** Zeichenformat (`<w:rPr>…</w:rPr>` oder leer) mit `prop` an bzw. aus – an der richtigen Stelle im Schema. */
export function withProp(rpr: string, prop: RunProp, on: boolean): string {
  const el = prop === 'u' ? `<w:u w:val="${on ? 'single' : 'none'}"/>` : on ? `<${EL[prop]}/>` : `<${EL[prop]} w:val="0"/>`;
  if (!rpr.trim() || /^<w:rPr\s*\/>$/.test(rpr.trim())) return `<w:rPr>${el}</w:rPr>`;
  const root = elems(parseXml(rpr))[0];
  if (!root) return `<w:rPr>${el}</w:rPr>`;
  const ks = elems(root);
  const old = ks.find((k) => k.n === EL[prop]);
  let src = rpr;
  if (old) src = src.slice(0, old.s!) + src.slice(old.e!);
  const rank = RPR_ORDER.indexOf(EL[prop]);
  const next = elems(elems(parseXml(src))[0]).find((k) => RPR_ORDER.indexOf(k.n) > rank);
  if (next) return src.slice(0, next.s!) + el + src.slice(next.s!);
  return src.replace(/<\/w:rPr>\s*$/, `${el}</w:rPr>`);
}

interface RunInfo {
  node: XNode;
  start: number;
  len: number;
}
function runsIn(p: XNode): RunInfo[] {
  let pos = 0;
  return findAll(p, 'w:r').map((node) => {
    const len = kids(node, 'w:t').reduce((n, t) => n + textOf(t).length, 0);
    const r = { node, start: pos, len };
    pos += len;
    return r;
  });
}

/** Text eines Absatzes mit Format (nur `w:t`) – Vorschau im Bearbeiten und Grundlage fürs Umschalten. */
export function previewRuns(src: string): { t: string; b?: true; i?: true; u?: true }[] {
  const p = elems(parseXml(src))[0];
  if (!p) return [];
  const out: { t: string; b?: true; i?: true; u?: true }[] = [];
  for (const r of runsIn(p)) {
    if (!r.len) continue;
    const pr = kid(r.node, 'w:rPr');
    const f = { ...(isOn(kid(pr, 'w:b')) ? { b: true as const } : {}), ...(isOn(kid(pr, 'w:i')) ? { i: true as const } : {}), ...(isOn(kid(pr, 'w:u')) ? { u: true as const } : {}) };
    const t = kids(r.node, 'w:t').map(textOf).join('');
    const last = out[out.length - 1];
    if (last && last.b === f.b && last.i === f.i && last.u === f.u) last.t += t;
    else out.push({ t, ...f });
  }
  return out;
}

/** Hat der ganze Bereich `[from, to)` (leer = ganzer Absatz) das Format `prop`? */
export function rangeHas(src: string, from: number, to: number, prop: RunProp): boolean {
  const runs = previewRuns(src);
  const total = runs.reduce((n, r) => n + r.t.length, 0);
  const [a, b] = from === to ? [0, total] : [from, to];
  if (a >= b) return false;
  let pos = 0;
  for (const r of runs) {
    const s = pos;
    pos += r.t.length;
    if (pos <= a || s >= b) continue;
    if (!r[prop]) return false;
  }
  return true;
}

/** Format für einen Textbereich setzen; ein leerer Bereich (`from === to`) meint den ganzen Absatz. */
export function formatRange(src: string, op: FmtOp): string {
  const p = elems(parseXml(src))[0];
  if (!p || p.n !== 'w:p') return src;
  const runs = runsIn(p);
  const total = runs.reduce((n, r) => n + r.len, 0);
  const [from, to] = op.from === op.to ? [0, total] : [Math.max(0, Math.min(op.from, op.to)), Math.min(total, Math.max(op.from, op.to))];
  const parts: { s: number; e: number; text: string }[] = [];
  for (const r of runs) {
    if (!r.len) continue;
    const a = Math.max(from, r.start);
    const b = Math.min(to, r.start + r.len);
    if (a >= b) continue;
    const runSrc = piece(src, r.node);
    const open = /^<w:r\b[^>]*?\/?>/.exec(runSrc)?.[0];
    if (!open || open.endsWith('/>')) continue;
    const pr = kid(r.node, 'w:rPr');
    const rpr = pr ? piece(src, pr) : '';
    const npr = withProp(rpr, op.prop, op.on);
    const rest = elems(r.node).filter((k) => k.n !== 'w:rPr');
    if (a === r.start && b === r.start + r.len) {
      parts.push({ s: r.node.s!, e: r.node.e!, text: `${open}${npr}${rest.map((k) => piece(src, k)).join('')}</w:r>` });
      continue;
    }
    // teilen: jedes Kind ein eigener Lauf, Texte an den Grenzen geschnitten
    const out: string[] = [];
    let at = r.start;
    const emit = (inside: boolean, body: string) => out.push(`${open}${inside ? npr : rpr}${body}</w:r>`);
    for (const k of rest) {
      if (k.n !== 'w:t') {
        emit(at >= a && at < b, piece(src, k));
        continue;
      }
      const t = textOf(k);
      const cuts = [0, Math.max(0, Math.min(t.length, a - at)), Math.max(0, Math.min(t.length, b - at)), t.length];
      for (let i = 0; i < 3; i++) if (cuts[i + 1] > cuts[i]) emit(i === 1, wt(t.slice(cuts[i], cuts[i + 1])));
      at += t.length;
    }
    parts.push({ s: r.node.s!, e: r.node.e!, text: out.join('') });
  }
  let res = src;
  for (const x of parts.sort((m, n) => n.s - m.s)) res = res.slice(0, x.s) + x.text + res.slice(x.e);
  return res;
}

/** Neuer Absatz nach `anchor` (Quelltext eines `w:p`): Absatzformat und Zeichenformat des letzten Texts, ohne Abschnittswechsel. */
export function newParagraph(anchor: string, text: string): string {
  const p = elems(parseXml(anchor))[0];
  const pr = p ? kid(p, 'w:pPr') : undefined;
  const ppr = pr ? piece(anchor, pr).replace(/<w:sectPr\b[\s\S]*?<\/w:sectPr>|<w:sectPr\b[^>]*\/>/g, '').replace(/<w:pPrChange\b[\s\S]*?<\/w:pPrChange>/g, '') : '';
  const last = p ? runsIn(p).filter((r) => r.len).at(-1) : undefined;
  const rp = last ? kid(last.node, 'w:rPr') : undefined;
  const rpr = rp ? piece(anchor, rp).replace(/<w:rPrChange\b[\s\S]*?<\/w:rPrChange>/g, '') : '';
  return `<w:p>${ppr}${text ? `<w:r>${rpr}${wt(text)}</w:r>` : ''}</w:p>`;
}

/** EMU je Bildpunkt (96 dpi) und größte Breite eines neuen Bilds (16 cm). */
export const EMU_PX = 9525;
export const MAX_CX = 5760000;

/** Absatz mit einem Bild (inline); Namensräume am Element selbst – unabhängig vom Kopf der Datei. */
export function imageParagraph(rid: string, w: number, h: number, id: number, name: string): string {
  const cx = Math.min(Math.round(w * EMU_PX), MAX_CX);
  const cy = Math.round((cx * h) / Math.max(1, w));
  const n = escapeXml(name);
  return (
    `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Bild ${id}" descr="${n}"/>` +
    `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="${n}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>` +
    `</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
  );
}

/** Bilder eines Absatzes in der Reihenfolge der Anzeige (Zeichnungen mit eingebettetem Bild). */
function drawingsIn(p: XNode): { node: XNode; blip: XNode }[] {
  const out: { node: XNode; blip: XNode }[] = [];
  for (const r of findAll(p, 'w:r'))
    for (const k of elems(r)) {
      if (k.n !== 'w:drawing' && k.n !== 'w:pict') continue;
      const blip = find(k, 'a:blip') ?? find(k, 'v:imagedata');
      if (blip && (blip.a['r:embed'] ?? blip.a['r:id'])) out.push({ node: k, blip });
    }
  return out;
}

/**
 * Das `nth` Bild eines Absatzes zeigt auf `rid` (neues Bild im Paket). Die Breite bleibt, die Höhe folgt dem
 * Seitenverhältnis des neuen Bilds (`w` × `h` Bildpunkte). Kein solches Bild: unverändert.
 */
export function replaceImage(src: string, nth: number, rid: string, w: number, h: number): string {
  const p = elems(parseXml(src))[0];
  const d = p ? drawingsIn(p)[nth] : undefined;
  if (!d) return src;
  let dr = piece(src, d.node);
  const attr = d.blip.a['r:embed'] !== undefined ? 'r:embed' : 'r:id';
  const blipSrc = piece(src, d.blip);
  const blipNew = blipSrc.replace(new RegExp(`\\b${attr}="[^"]*"`), `${attr}="${rid}"`);
  dr = dr.replace(blipSrc, blipNew);
  const cx = +(/<wp:extent\b[^>]*\bcx="(\d+)"/.exec(dr)?.[1] ?? 0);
  if (cx && w > 0 && h > 0) {
    const cy = Math.round((cx * h) / w);
    dr = dr.replace(/(<wp:extent\b[^>]*\bcy=")\d+(")/, `$1${cy}$2`).replace(/(<a:ext\b[^>]*\bcy=")\d+(")/, `$1${cy}$2`);
  }
  return src.slice(0, d.node.s!) + dr + src.slice(d.node.e!);
}

/** Nächste freie Nummer für `wp:docPr id` in document.xml. */
export const nextDocPrId = (xml: string): number => Math.max(0, ...[...xml.matchAll(/<wp:docPr\b[^>]*\bid="(\d+)"/g)].map((m) => +m[1])) + 1;

export const IMAGE_MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' };
