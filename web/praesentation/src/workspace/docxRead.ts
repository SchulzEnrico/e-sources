/**
 * V189 (F-148 Stufe D1, W5/W9/W11): Word (DOCX/DOCM) lesen – Absätze, Überschriften (über die Formatvorlagen, auch
 * deutsche Namen wie „Überschrift 1“), fett/kursiv/unterstrichen, Listen (Aufzählung bzw. nummeriert aus
 * numbering.xml), Tabellen, Bilder (aus dem Paket, nie von außen), Links (Adresse sichtbar), Kopf- und Fußzeile als
 * einfache Zeile. Reine Funktionen; die Anzeige steht in `components/DocView.tsx`.
 */
import { readZip, zipText, type ZipEntry } from './zipRead';
import { find, findAll, kid, kids, parseXml, textOf, type XNode } from './officeXml';

export type WRun =
  | { t: string; b?: true; i?: true; u?: true; href?: string }
  | { br: true }
  | { img: string; alt?: string };
export interface WPara {
  k: 'p';
  /** Überschrift 1–6 */
  level?: number;
  list?: { ordered: boolean; depth: number };
  align?: 'center' | 'right' | 'justify';
  runs: WRun[];
  /** V190 (D2): Lage des Absatzes in document.xml und sein Text (nur `w:t`) zum Ändern; `fixed` = nicht änderbar (Bild, Textfeld, Objekt) */
  src?: [number, number];
  ed?: string;
  fixed?: true;
}
export interface WTable {
  k: 'table';
  rows: { head?: true; cells: WBlock[][] }[];
}
export type WBlock = WPara | WTable;

export interface WordDoc {
  blocks: WBlock[];
  header?: string;
  footer?: string;
  /** Pfade der Bilder im Paket (für die Anzeige) */
  images: string[];
  /** reiner Text für die Suche (W7) */
  text: string;
  macros: boolean;
}

const on = (x: XNode | undefined) => !!x && !['0', 'false', 'none'].includes(x.a['w:val'] ?? '');

/** Verweise eines Teils (Id → Ziel), Ziele relativ zu `base` aufgelöst. */
export function parseRels(xml: string | undefined, base: string): Map<string, { target: string; external: boolean }> {
  const out = new Map<string, { target: string; external: boolean }>();
  if (!xml) return out;
  for (const r of findAll(parseXml(xml), 'Relationship')) {
    const ext = r.a.TargetMode === 'External';
    const t = r.a.Target ?? '';
    out.set(r.a.Id, { target: ext ? t : resolvePath(base, t), external: ext });
  }
  return out;
}

/** „word/“ + „media/a.png“ → „word/media/a.png“; „../x“ und „/x“ berücksichtigt. */
export function resolvePath(base: string, t: string): string {
  if (t.startsWith('/')) return t.slice(1);
  const parts = base.split('/').filter(Boolean);
  for (const seg of t.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg && seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

/** Formatvorlage → Überschriftsebene (über Name „heading n“/„Überschrift n“/„Title“ oder Gliederungsebene). */
export function headingLevels(stylesXml: string | undefined): Map<string, number> {
  const out = new Map<string, number>();
  if (!stylesXml) return out;
  for (const s of findAll(parseXml(stylesXml), 'w:style')) {
    const id = s.a['w:styleId'];
    const name = (kid(s, 'w:name')?.a['w:val'] ?? '').toLowerCase();
    const m = /^(heading|überschrift|titre|kop)\s*(\d)$/.exec(name);
    const lvl = kid(kid(s, 'w:pPr'), 'w:outlineLvl')?.a['w:val'];
    if (m) out.set(id, Math.min(6, +m[2]));
    else if (name === 'title' || name === 'titel') out.set(id, 1);
    else if (lvl !== undefined && +lvl < 6) out.set(id, +lvl + 1);
  }
  return out;
}

/** numId → Ebene → nummeriert? */
function listKinds(numXml: string | undefined): (numId: string, ilvl: number) => boolean {
  if (!numXml) return () => false;
  const x = parseXml(numXml);
  const abs = new Map<string, Map<number, string>>();
  for (const a of findAll(x, 'w:abstractNum')) {
    const m = new Map<number, string>();
    for (const l of kids(a, 'w:lvl')) m.set(+(l.a['w:ilvl'] ?? 0), kid(l, 'w:numFmt')?.a['w:val'] ?? 'bullet');
    abs.set(a.a['w:abstractNumId'], m);
  }
  const num = new Map<string, string>();
  for (const n of findAll(x, 'w:num')) num.set(n.a['w:numId'], kid(n, 'w:abstractNumId')?.a['w:val'] ?? '');
  return (numId, ilvl) => {
    const f = abs.get(num.get(numId) ?? '')?.get(ilvl) ?? 'bullet';
    return f !== 'bullet' && f !== 'none';
  };
}

interface Ctx {
  rels: Map<string, { target: string; external: boolean }>;
  levels: Map<string, number>;
  ordered: (numId: string, ilvl: number) => boolean;
  images: Set<string>;
}

function runsOf(x: XNode, ctx: Ctx, href?: string): WRun[] {
  const out: WRun[] = [];
  for (const k of x.c) {
    if (typeof k === 'string') continue;
    if (k.n === 'w:r') {
      const pr = kid(k, 'w:rPr');
      const fmt = { ...(on(kid(pr, 'w:b')) ? { b: true as const } : {}), ...(on(kid(pr, 'w:i')) ? { i: true as const } : {}), ...(on(kid(pr, 'w:u')) ? { u: true as const } : {}), ...(href ? { href } : {}) };
      for (const r of k.c) {
        if (typeof r === 'string') continue;
        if (r.n === 'w:t') out.push({ t: textOf(r), ...fmt });
        else if (r.n === 'w:tab') out.push({ t: '\t', ...fmt });
        else if (r.n === 'w:br' || r.n === 'w:cr') out.push({ br: true });
        else if (r.n === 'w:drawing' || r.n === 'w:pict') {
          const blip = find(r, 'a:blip') ?? find(r, 'v:imagedata');
          const id = blip?.a['r:embed'] ?? blip?.a['r:id'];
          const rel = id ? ctx.rels.get(id) : undefined;
          // nur Bilder aus dem Paket – verlinkte (externe) Bilder werden nie geladen (W9)
          if (rel && !rel.external) {
            ctx.images.add(rel.target);
            out.push({ img: rel.target, alt: find(r, 'wp:docPr')?.a.descr || find(r, 'wp:docPr')?.a.name });
          }
        }
      }
    } else if (k.n === 'w:hyperlink') {
      const rel = k.a['r:id'] ? ctx.rels.get(k.a['r:id']) : undefined;
      out.push(...runsOf(k, ctx, rel?.external ? rel.target : href));
    } else if (k.n === 'w:ins' || k.n === 'w:smartTag' || k.n === 'w:sdt' || k.n === 'w:sdtContent' || k.n === 'w:fldSimple') out.push(...runsOf(k, ctx, href));
  }
  // benachbarte Läufe mit gleichem Format zusammenfassen
  const merged: WRun[] = [];
  for (const r of out) {
    const last = merged[merged.length - 1];
    if (last && 't' in last && 't' in r && last.b === r.b && last.i === r.i && last.u === r.u && last.href === r.href) merged[merged.length - 1] = { ...last, t: last.t + r.t };
    else merged.push(r);
  }
  return merged;
}

function blocksOf(body: XNode | undefined, ctx: Ctx): WBlock[] {
  const out: WBlock[] = [];
  for (const k of body ? body.c : []) {
    if (typeof k === 'string') continue;
    if (k.n === 'w:p') {
      const pr = kid(k, 'w:pPr');
      const style = kid(pr, 'w:pStyle')?.a['w:val'];
      const lvl = kid(pr, 'w:outlineLvl')?.a['w:val'];
      const level = (style && ctx.levels.get(style)) || (lvl !== undefined && +lvl < 6 ? +lvl + 1 : undefined);
      const np = kid(pr, 'w:numPr');
      const numId = kid(np, 'w:numId')?.a['w:val'];
      const depth = +(kid(np, 'w:ilvl')?.a['w:val'] ?? 0);
      const jc = kid(pr, 'w:jc')?.a['w:val'];
      const align = jc === 'center' ? 'center' : jc === 'right' || jc === 'end' ? 'right' : jc === 'both' ? 'justify' : undefined;
      const fixed = ['w:drawing', 'w:pict', 'w:txbxContent', 'w:object'].some((n) => !!find(k, n));
      out.push({
        k: 'p',
        runs: runsOf(k, ctx),
        ...(k.s !== undefined && k.e !== undefined ? { src: [k.s, k.e] as [number, number], ed: findAll(k, 'w:t').map(textOf).join('') } : {}),
        ...(fixed ? { fixed: true as const } : {}),
        ...(level ? { level } : {}),
        ...(numId && numId !== '0' ? { list: { ordered: ctx.ordered(numId, depth), depth } } : {}),
        ...(align ? { align } : {}),
      });
    } else if (k.n === 'w:tbl') {
      out.push({
        k: 'table',
        rows: kids(k, 'w:tr').map((tr) => ({
          ...(kid(kid(tr, 'w:trPr'), 'w:tblHeader') ? { head: true as const } : {}),
          cells: kids(tr, 'w:tc').map((tc) => blocksOf(tc, ctx)),
        })),
      });
    } else if (k.n === 'w:sdt') out.push(...blocksOf(kid(k, 'w:sdtContent'), ctx));
  }
  return out;
}

export function plainText(blocks: WBlock[]): string {
  return blocks
    .map((b) => (b.k === 'p' ? b.runs.map((r) => ('t' in r ? r.t : 'br' in r ? '\n' : '')).join('') : b.rows.map((r) => r.cells.map((c) => plainText(c)).join('\t')).join('\n')))
    .join('\n');
}

/** Liest ein DOCX aus seinem Paket. */
/** Pfad des Hauptteils (document.xml) laut [Content_Types].xml. */
export function docxMain(ct: string): string {
  const main = /PartName="\/([^"]+)"[^>]*ContentType="application\/vnd\.ms-word\.document\.macroEnabled|PartName="\/([^"]+)"[^>]*ContentType="application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document\.main/.exec(ct);
  return main?.[1] ?? main?.[2] ?? 'word/document.xml';
}

export async function readDocx(z: Map<string, ZipEntry>): Promise<WordDoc> {
  const ct = (await zipText(z, '[Content_Types].xml')) ?? '';
  const path = docxMain(ct);
  const base = path.slice(0, path.lastIndexOf('/') + 1);
  const xml = await zipText(z, path);
  if (!xml) throw new Error('Kein Word-Dokument im Paket');
  const relsPath = `${base}_rels/${path.slice(base.length)}.rels`;
  const ctx: Ctx = {
    rels: parseRels(await zipText(z, relsPath), base),
    levels: headingLevels(await zipText(z, `${base}styles.xml`)),
    ordered: listKinds(await zipText(z, `${base}numbering.xml`)),
    images: new Set(),
  };
  const doc = parseXml(xml);
  const body = find(doc, 'w:body');
  const blocks = blocksOf(body, ctx);
  // Kopf- und Fußzeile (Standard) als einfache Zeile (W5)
  const sect = findAll(body, 'w:sectPr').at(-1);
  const partText = async (ref: string) => {
    const r = [...kids(sect, `w:${ref}Reference`)].sort((a, b) => Number(b.a['w:type'] === 'default') - Number(a.a['w:type'] === 'default'))[0];
    const rel = r ? ctx.rels.get(r.a['r:id']) : undefined;
    const t = rel ? await zipText(z, rel.target) : undefined;
    return t ? textOf(parseXml(t)).replace(/\s+/g, ' ').trim() || undefined : undefined;
  };
  const header = await partText('header');
  const footer = await partText('footer');
  return {
    blocks,
    ...(header ? { header } : {}),
    ...(footer ? { footer } : {}),
    images: [...ctx.images],
    text: plainText(blocks),
    macros: z.has(`${base}vbaProject.bin`) || /macroEnabled/.test(ct),
  };
}

export const readDocxBytes = async (b: ArrayBuffer | Uint8Array) => readDocx(readZip(b));

