/** A355 (F-282, E3/E5/W8): Knopf, der eine Datei baut und weitergibt – Teilen-Menü auf Telefon und Tablet, sonst Download. Meldung steht im Knopf. */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { shareOrDownload } from './out';
import type { Page } from '../model/books';
import type { Profile, State } from '../model/data';
import type { Glyph } from '../model/pdf';
import type { PrintSpan } from '../model/planPdf';
import type { CatId } from '../model/stats';
import { zip } from '../model/table';

export interface FileOut { name: string; blob: Blob }
export interface Maker { pagesPdf: (p: Profile, pages: Page[], title: string) => Promise<FileOut>; rulesPdf: (p: Profile) => Promise<FileOut>; booksPdf: (p: Profile) => Promise<FileOut>; healthPdf: (s: State, p: Profile, days: string[], want: (c: CatId) => boolean, wem?: string) => Promise<FileOut>; planPdf: (p: Profile, plan: string, span: PrintSpan, days: string[]) => Promise<FileOut>; auditPdf: (o?: { name?: string; day?: string; answers?: (number | null)[] }) => Promise<FileOut> }

/** Zeichen, die Open Sans nicht hat, als Bild (Emoji, andere Schriften) */
function draw(ch: string, bold: boolean): Glyph | null {
  const S = 96; const c = document.createElement('canvas'); let x = c.getContext('2d')!; const font = `${bold ? 700 : 400} ${S}px system-ui, sans-serif`;
  x.font = font; const w = Math.ceil(x.measureText(ch).width); if (!w) return null;
  c.width = w; c.height = Math.round(S * 1.3); x = c.getContext('2d')!; x.font = font; x.fillStyle = '#1a1a1f'; x.textBaseline = 'alphabetic'; x.fillText(ch, 0, S * 1.02);
  const d = x.getImageData(0, 0, c.width, c.height).data; const n = c.width * c.height; const rgb = new Uint8Array(n * 3); const alpha = new Uint8Array(n);
  for (let i = 0; i < n; i++) { rgb[i * 3] = d[i * 4]!; rgb[i * 3 + 1] = d[i * 4 + 1]!; rgb[i * 3 + 2] = d[i * 4 + 2]!; alpha[i] = d[i * 4 + 3]!; }
  return { w: w / S, h: 1.3, px: c.width, py: c.height, rgb, alpha };
}
let ready: Promise<Maker> | null = null;
function maker(): Promise<Maker> {
  ready ??= (async () => {
    const [R, L, F, a, b] = await Promise.all([import('../model/report'), import('../model/planPrint'), import('../model/pdf'), import('../../../src/assets/fonts/OpenSans-Regular.woff?url'), import('../../../src/assets/fonts/OpenSans-Bold.woff?url')]);
    const load = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return F.readFont(await r.arrayBuffer()); };
    const kit = { fonts: [await load(a.default), await load(b.default)] as [Awaited<ReturnType<typeof F.readFont>>, Awaited<ReturnType<typeof F.readFont>>], draw };
    const wrap = async (x: Promise<{ name: string; bytes: Uint8Array<ArrayBuffer> }>) => { const o = await x; return { name: o.name, blob: new Blob([o.bytes], { type: 'application/pdf' }) }; };
    return { pagesPdf: (p, l, t) => wrap(R.pagesPdf(kit, p, l, t)), rulesPdf: (p) => wrap(R.rulesPdf(kit, p)), booksPdf: (p) => wrap(R.booksPdf(kit, p)), healthPdf: (s, p, d, w, wem) => wrap(R.healthPdf(kit, s, p, d, w, wem)), planPdf: (p, i, s, d) => wrap(L.planPdf(kit, p, i, s, d)), auditPdf: (o) => wrap(R.auditPdf(kit, o)) } satisfies Maker;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}

export function FileButton(props: { label: string; hint?: string; icon?: 'docPdf' | 'table' | 'export'; what: string; off?: boolean; make: () => Promise<FileOut> }) {
  const [say, setSay] = useState('');
  const busy = useRef(false);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const tell = (m: string) => { setSay(m); window.clearTimeout(t.current); t.current = window.setTimeout(() => setSay(''), 2000); };
  const go = async () => {
    if (busy.current || props.off) return;
    busy.current = true; setSay('Wird erstellt …');
    try { const f = await props.make(); const how = await shareOrDownload(f.blob, f.name); if (how === 'saved') tell(`${props.what} gesichert ✓`); else setSay(''); } catch { tell('Das hat nicht geklappt. Bitte noch einmal.'); }
    busy.current = false;
  };
  return (
    <div>
      <button type="button" className="btn btn--wide" aria-disabled={props.off || undefined} onClick={() => void go()}><Icon name={props.icon ?? 'docPdf'} size={18} /> <span>{say || props.label}{!say && props.hint && <small className="soft">{props.hint}</small>}</span></button>
      <p className="sr" role="status">{say}</p>
    </div>
  );
}
/** Eine Tabelle als CSV, mehrere zusammen als ZIP */
export const tableFile = (t: { name: string; text: string }[], name: string): FileOut => (t.length === 1 ? { name: `${name}_${t[0]!.name}`, blob: new Blob([t[0]!.text], { type: 'text/csv' }) } : { name: `${name}.zip`, blob: new Blob([zip(t)], { type: 'application/zip' }) });
export const PdfButton = (props: { label: string; hint?: string; off?: boolean; make: (m: Maker) => Promise<FileOut> }) => <FileButton {...props} what="PDF" make={async () => props.make(await maker())} />;
