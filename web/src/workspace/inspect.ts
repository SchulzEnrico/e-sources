/**
 * F-200 Stufe 2 – Untersuchen (V210, Doc V210 Option B): Logik für den Untersuchen-Slot neben der Seite im Portal.
 * Baum, Stile, Box-Modell, Kontrast (U8), Quelltext, Konsole, seit A465 auch Ändern in der Ansicht. Eigene lokale Seiten
 * kommen über die Umleitung `/vorschau/<Port>/` dazu (U5), fremde über die Chrome-Erweiterung (A465).
 * Rein und ohne Browser-Objekte, damit alles testbar bleibt; das Lesen der Seite steht in `inspectAgent.ts`.
 */

/** Ansichten im Rad „Ansicht“ (U3). */
export const INSPECT_VIEWS = ['elements', 'styles', 'edit', 'source', 'console'] as const;
export type InspectView = (typeof INSPECT_VIEWS)[number];
export const isInspectView = (v: unknown): v is InspectView => typeof v === 'string' && (INSPECT_VIEWS as readonly string[]).includes(v);

/** Wo das Schild der Markierung steht (A466): über dem Element, sonst darunter, sonst darin – immer im Portal. */
export function markLabelAt(above: number, below: number): 'above' | 'below' | 'in' {
  return above >= 22 ? 'above' : below >= 22 ? 'below' : 'in';
}

/** Breite des Slots als Anteil am Portal (Kante ziehbar, U2). */
export const INSPECT_W = { min: 0.25, max: 0.7, start: 0.4, step: 0.05 } as const;
export function clampInspectW(w: unknown): number {
  const n = typeof w === 'number' && Number.isFinite(w) ? w : INSPECT_W.start;
  return Math.round(Math.min(INSPECT_W.max, Math.max(INSPECT_W.min, n)) * 100) / 100;
}

// ---------------------------------------------------------------- Ursprung und Umleitung

/** Ursprung einer Adresse (`https://a.b:8080`), sonst leer. */
export function originOf(url: string | undefined): string {
  if (!url) return '';
  try {
    const u = new URL(url, 'http://x.invalid');
    return u.origin === 'http://x.invalid' ? '' : u.origin;
  } catch {
    return '';
  }
}

/** Darf E-Sources in die Seite hineinsehen? Relative Adressen (z. B. `/vorschau/…`) zählen als eigener Ursprung. */
export function sameOrigin(url: string | undefined, origin: string): boolean {
  if (!url) return false;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  return !!origin && originOf(url) === origin;
}

/** Eigene lokale Seite auf einem anderen Port? Dann `/vorschau/<Port>/<Pfad>` (U5); sonst undefined. */
export function previewUrl(url: string | undefined, ownPort = 2910): string | undefined {
  if (!url) return undefined;
  const m = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):(\d{2,5})(\/[^#]*)?(#.*)?$/i.exec(url.trim());
  if (!m) return undefined;
  const port = Number(m[1]);
  if (port === ownPort || port < 1 || port > 65535) return undefined;
  return `/vorschau/${port}${m[2] || '/'}${m[3] || ''}`;
}

/** Für den Dev-Server: Ziel einer Umleitung `/vorschau/<Port>/…` (nur localhost). */
export function previewTarget(path: string): { port: number; rest: string } | undefined {
  const m = /^\/vorschau\/(\d{2,5})(\/.*)?$/.exec(path);
  if (!m) return undefined;
  const port = Number(m[1]);
  if (port < 1 || port > 65535) return undefined;
  return { port, rest: m[2] || '/' };
}

// ---------------------------------------------------------------- Elementbaum

/** Name eines Elements wie in den Entwicklerwerkzeugen: `div#kopf.a.b` (höchstens 3 Klassen). */
export function nodeLabel(tag: string, id?: string, classes?: readonly string[]): string {
  const cls = (classes ?? []).filter(Boolean);
  const more = cls.length > 3 ? '…' : '';
  return `${tag.toLowerCase()}${id ? `#${id}` : ''}${cls.slice(0, 3).map((c) => `.${c}`).join('')}${more}`;
}

/** `more` (A466): woran man das Element erkennt – sein Text oder die wichtigste Angabe */
export type InspectNode = { key: string; label: string; more?: string; kids: InspectNode[] };
export type InspectRow = { key: string; label: string; more?: string; depth: number; hasKids: boolean; parent?: string };

const oneLine = (s: string | null | undefined, max = 60) => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};
const fileOf = (u: string) => (u.startsWith('data:') ? '' : u.split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop() || u);

/**
 * A466 (Enrico 22.12. 13:04): „meta“ und „script“ standen zwanzigmal gleich untereinander. Woran man ein Element erkennt:
 * sein Text, sonst seine wichtigste Angabe. Eingaben (Werte von Feldern) stehen nie dabei.
 */
export function nodeMore(tag: string, attr: (name: string) => string | null, text: string): string {
  const a = (...names: string[]) => names.map(attr).find((x) => !!x?.trim()) ?? '';
  switch (tag.toLowerCase()) {
    case 'meta': {
      const name = a('name', 'property', 'http-equiv', 'itemprop');
      return oneLine(name ? `${name}: ${a('content')}` : a('charset', 'content'));
    }
    case 'link':
      return oneLine([a('rel'), fileOf(a('href'))].filter(Boolean).join(': '));
    case 'script':
      return oneLine(fileOf(a('src')) || a('type') || text);
    case 'style':
      return oneLine(text);
    case 'img':
    case 'source':
    case 'video':
    case 'audio':
      return oneLine(a('alt', 'aria-label') || fileOf(a('src', 'srcset')));
    case 'iframe':
      return oneLine(a('title', 'name', 'src'));
    case 'input':
    case 'textarea':
    case 'select':
      return oneLine([attr('type'), a('aria-label', 'placeholder', 'name')].filter(Boolean).join(': '));
    default:
      return oneLine(text) || oneLine(a('aria-label', 'title', 'alt', 'role'));
  }
}

/** Sichtbare Zeilen des Baums (aufgeklappte Knoten zeigen ihre Kinder). */
export function treeRows(nodes: readonly InspectNode[], open: ReadonlySet<string>, depth = 1, parent?: string, out: InspectRow[] = []): InspectRow[] {
  for (const n of nodes) {
    out.push({ key: n.key, label: n.label, depth, hasKids: n.kids.length > 0, ...(n.more ? { more: n.more } : {}), ...(parent ? { parent } : {}) });
    if (n.kids.length && open.has(n.key)) treeRows(n.kids, open, depth + 1, n.key, out);
  }
  return out;
}

/**
 * Tastatur im Baum (WAI-ARIA Tree): ↑/↓ Zeile, → auf bzw. erstes Kind, ← zu bzw. Eltern, Pos1/Ende.
 * Liefert die neue Zeile und ggf. einen Knoten zum Auf- oder Zuklappen.
 */
export function treeKey(rows: readonly InspectRow[], current: string, key: string, open: ReadonlySet<string>): { focus: string; toggle?: string } | undefined {
  const i = rows.findIndex((r) => r.key === current);
  if (i < 0) return rows.length ? { focus: rows[0].key } : undefined;
  const r = rows[i];
  switch (key) {
    case 'ArrowDown':
      return { focus: rows[Math.min(rows.length - 1, i + 1)].key };
    case 'ArrowUp':
      return { focus: rows[Math.max(0, i - 1)].key };
    case 'Home':
      return { focus: rows[0].key };
    case 'End':
      return { focus: rows[rows.length - 1].key };
    case 'ArrowRight':
      if (!r.hasKids) return { focus: r.key };
      if (!open.has(r.key)) return { focus: r.key, toggle: r.key };
      return { focus: rows[i + 1]?.parent === r.key ? rows[i + 1].key : r.key };
    case 'ArrowLeft':
      if (r.hasKids && open.has(r.key)) return { focus: r.key, toggle: r.key };
      return { focus: r.parent ?? r.key };
    default:
      return undefined;
  }
}

// ---------------------------------------------------------------- Farben und Kontrast (U8)

export type Rgba = { r: number; g: number; b: number; a: number };

/** `rgb(…)`, `rgba(…)` (Kommas oder Leerzeichen, `/ a`), `#rgb`, `#rrggbb`, `#rrggbbaa`, `transparent`. */
export function parseColor(s: string | undefined): Rgba | null {
  if (!s) return null;
  const t = s.trim().toLowerCase();
  if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const hex = /^#([0-9a-f]{3,8})$/.exec(t);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (k: number) => parseInt(h.slice(k, k + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? Math.round((n(6) / 255) * 1000) / 1000 : 1 };
  }
  const fn = /^rgba?\(([^)]*)\)$/.exec(t);
  if (!fn) return null;
  const parts = fn[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const ch = (p: string) => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p));
  const r = ch(parts[0]);
  const g = ch(parts[1]);
  const b = ch(parts[2]);
  const a = parts[3] === undefined ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
  if ([r, g, b, a].some((x) => !Number.isFinite(x))) return null;
  return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a };
}

/** Farbe über einen Hintergrund legen (Alpha mischen). */
export function over(top: Rgba, under: Rgba): Rgba {
  const a = top.a + under.a * (1 - top.a);
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (x: number, y: number) => Math.round((x * top.a + y * under.a * (1 - top.a)) / a);
  return { r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a: Math.round(a * 1000) / 1000 };
}

/** Relative Leuchtdichte nach WCAG 2.x. */
export function luminance(c: Rgba): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

/** Kontrastverhältnis (1 … 21), auf zwei Stellen gerundet. */
export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const solidBg = bg.a < 1 ? over(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const solidFg = fg.a < 1 ? over(fg, solidBg) : fg;
  const [hi, lo] = [luminance(solidFg), luminance(solidBg)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** Große Schrift nach WCAG: ab 24 px, fett ab 18,66 px (14 pt). */
export const isLargeText = (sizePx: number, weight: number) => sizePx >= 24 || (sizePx >= 18.66 && weight >= 700);

export type ContrastGrade = 'AAA' | 'AA' | 'zu gering';
/** WCAG 1.4.3/1.4.6: normal AA 4,5 · AAA 7; große Schrift AA 3 · AAA 4,5. */
export function contrastGrade(ratio: number, large: boolean): ContrastGrade {
  const [aa, aaa] = large ? [3, 4.5] : [4.5, 7];
  return ratio >= aaa ? 'AAA' : ratio >= aa ? 'AA' : 'zu gering';
}

/** Erster deckende Hintergrund von innen nach außen (Liste der Hintergrundfarben vom Element bis zur Wurzel); ohne = Weiß. */
export function effectiveBackground(chain: readonly (string | undefined)[]): Rgba {
  let acc: Rgba = { r: 0, g: 0, b: 0, a: 0 };
  for (const s of chain) {
    const c = parseColor(s);
    if (!c || c.a === 0) continue;
    acc = acc.a === 0 ? c : over(acc, c);
    if (acc.a >= 1) return acc;
  }
  return over(acc, { r: 255, g: 255, b: 255, a: 1 });
}

export const rgbText = (c: Rgba) => (c.a < 1 ? `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})` : `#${[c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`);

// ---------------------------------------------------------------- Box-Modell und Stile

export type Box = { margin: number[]; border: number[]; padding: number[]; w: number; h: number };
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const px = (v: string | undefined) => {
  const n = parseFloat(v ?? '');
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

/** Box-Modell aus berechneten Stilen (`margin-top` … ) und der gezeichneten Größe des Elements. */
export function boxModel(cs: Record<string, string | undefined>, rect: { w: number; h: number }): Box {
  const four = (pre: string, post = '') => SIDES.map((s) => px(cs[`${pre}-${s}${post}`]));
  const border = four('border', '-width');
  const padding = four('padding');
  return {
    margin: four('margin'),
    border,
    padding,
    w: Math.max(0, Math.round((rect.w - border[1] - border[3] - padding[1] - padding[3]) * 100) / 100),
    h: Math.max(0, Math.round((rect.h - border[0] - border[2] - padding[0] - padding[2]) * 100) / 100),
  };
}

/** Diese berechneten Stile zeigt der Bereich „Stile“ (in dieser Reihenfolge). */
export const STYLE_KEYS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'flex-direction', 'grid-template-columns', 'gap',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align',
  'color', 'background-color', 'opacity', 'border-radius', 'z-index', 'overflow',
] as const;

/** Leere oder nichtssagende Werte weglassen, damit die Liste kurz bleibt. */
export function styleRows(cs: Record<string, string | undefined>): { key: string; value: string }[] {
  const skip = new Set(['', 'none', 'normal', 'auto', '0px', 'static', 'visible']);
  const keep = new Set(['display', 'position', 'width', 'height', 'font-family', 'font-size', 'font-weight', 'line-height', 'color', 'background-color']);
  return STYLE_KEYS.flatMap((k) => {
    const v = (cs[k] ?? '').trim();
    if (!keep.has(k) && skip.has(v)) return [];
    return v ? [{ key: k, value: v }] : [];
  });
}

// ---------------------------------------------------------------- Quelltext und Konsole

/** Zeilen des Quelltexts mit Nummer; mit Suchwort nur die Treffer (Groß/klein egal). Höchstens `max` Zeilen. */
export function sourceLines(text: string, query = '', max = 3000): { n: number; text: string }[] {
  const q = query.trim().toLowerCase();
  const out: { n: number; text: string }[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length && out.length < max; i++) {
    if (!q || lines[i].toLowerCase().includes(q)) out.push({ n: i + 1, text: lines[i] });
  }
  return out;
}

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error';
export type ConsoleEntry = { level: ConsoleLevel; text: string; at: number };
export const CONSOLE_MAX = 300;

/** Ein Wert aus `console.log(…)` als lesbarer Text (gekürzt). */
export function fmtValue(v: unknown, cut = 500): string {
  let s: string;
  if (typeof v === 'string') s = v;
  else if (v instanceof Error) s = `${v.name}: ${v.message}`;
  else if (v && typeof v === 'object' && typeof (v as { name?: unknown }).name === 'string' && typeof (v as { message?: unknown }).message === 'string') s = `${(v as { name: string }).name}: ${(v as { message: string }).message}`;
  else if (typeof v === 'function') s = `ƒ ${v.name || 'anonym'}()`;
  else if (v === undefined) s = 'undefined';
  else {
    try {
      s = JSON.stringify(v) ?? String(v);
    } catch {
      s = String(v);
    }
  }
  return s.length > cut ? `${s.slice(0, cut)} …` : s;
}

/** Zähler für die Kopfzeile: Fehler und Warnungen. */
export function consoleCounts(list: readonly ConsoleEntry[]): { errors: number; warnings: number } {
  let errors = 0;
  let warnings = 0;
  for (const e of list) {
    if (e.level === 'error') errors++;
    else if (e.level === 'warn') warnings++;
  }
  return { errors, warnings };
}
