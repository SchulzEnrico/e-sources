/**
 * V313 (F-275, Doc V312 „Dokumente an Notizen sichtbar machen“, entschieden Enrico 06.12. 14:17 „nach deinen
 * Vorschlägen … allgemein bekannte Farb- und Icon-Schemen als Standard, der User kann es ändern“):
 * Jede Dokumentart (Klasse = Dateiart, `DocKind`) hat eine Farbe und ein eigenes Symbol – Word blau, Excel grün,
 * PDF rot, Bild violett, Text grau, altes Office orange, sonstige Datei schiefer. Eigene Farben liegen am Arbeitsstand
 * (`Workspace.docColors`, gilt auf allen Geräten). Farbe steht nie allein: Symbol und Wort der Art bleiben.
 *
 * Lesbarkeit (D2 „in allen 15 Darstellungen messen“): `docTone` hellt eine Farbe auf dunklem Grund auf bzw. dunkelt
 * sie auf hellem Grund ab, bis Rand und Symbol mindestens 3 : 1 gegen jeden Grund der Darstellung haben – die Farbe
 * wird angepasst, nicht ersetzt.
 */
import type { DocKind } from './docs';
import { docsOfNote } from './docs';
import type { IconName } from './icons';
import type { Note, Workspace } from './types';

/** Reihenfolge in Einstellung und Legende. */
export const DOC_KINDS: DocKind[] = ['word', 'excel', 'pdf', 'image', 'text', 'iwork', 'old', 'other'];

/** Standardfarben – angelehnt an die bekannten Programme (Word, Excel, Acrobat …). */
export const DOC_COLORS: Record<DocKind, string> = {
  word: '#2b579a',
  excel: '#217346',
  pdf: '#d93025',
  image: '#8e44ad',
  text: '#6b7280',
  iwork: '#0e7490',
  old: '#d9822b',
  other: '#475569',
};

/** Eigenes Symbol je Art. */
export const DOC_ICON: Record<DocKind, IconName> = {
  word: 'docWord',
  excel: 'docExcel',
  pdf: 'docPdf',
  image: 'image',
  text: 'doc',
  iwork: 'docApple',
  old: 'docOld',
  other: 'clip',
};

/** Mindestkontrast für Rand und Symbol (WCAG 1.4.11, Nicht-Text). */
export const DOC_TONE_MIN = 3;

const HEX = /^#[0-9a-f]{6}$/;
export const isDocHex = (h: unknown): h is string => typeof h === 'string' && HEX.test(h.toLowerCase());

/** Farbe einer Art: eigene, sonst Standard. */
export function docColorOf(ws: Pick<Workspace, 'docColors'>, kind: DocKind): string {
  const own = ws.docColors?.[kind];
  return isDocHex(own) ? own.toLowerCase() : (DOC_COLORS[kind] ?? DOC_COLORS.other);
}

/** Eigene Farbe setzen; `undefined` oder die Standardfarbe = zurück auf Standard. */
export function setDocColor(ws: Workspace, kind: DocKind, hex?: string): Workspace {
  const map: Partial<Record<DocKind, string>> = { ...(ws.docColors ?? {}) };
  if (!hex || !isDocHex(hex) || hex.toLowerCase() === DOC_COLORS[kind]) delete map[kind];
  else map[kind] = hex.toLowerCase();
  if (Object.keys(map).length) return { ...ws, docColors: map };
  const { docColors: _d, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest as Workspace;
}

/** Alle Arten auf Standard. */
export function resetDocColors(ws: Workspace): Workspace {
  if (!ws.docColors) return ws;
  const { docColors: _d, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest as Workspace;
}

/** Laden: nur bekannte Arten mit gültiger Farbe. */
export function parseDocColors(v: unknown): Partial<Record<DocKind, string>> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Partial<Record<DocKind, string>> = {};
  for (const k of DOC_KINDS) {
    const h = (v as Record<string, unknown>)[k];
    if (isDocHex(h) && h.toLowerCase() !== DOC_COLORS[k]) out[k] = h.toLowerCase();
  }
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------- Farben rechnen

const rgbOf = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hexOf = (c: number[]): string => `#${c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')}`;

export function lum(h: string): number {
  const [r, g, b] = rgbOf(h).map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** heller (f > 0) bzw. dunkler (f < 0) */
export function shadeHex(h: string, f: number): string {
  return hexOf(rgbOf(h).map((x) => (f >= 0 ? x + (255 - x) * f : x * (1 + f))));
}
/** `a` zu `p` (0–1) über `b` gemischt */
export function mixHex(a: string, b: string, p: number): string {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return hexOf(x.map((v, i) => v * p + y[i] * (1 - p)));
}

/** CSS-Farbe (#rgb, #rrggbb, rgb()/rgba()) als #rrggbb; sonst undefined. */
export function cssHex(v: string | undefined | null): string | undefined {
  const s = (v ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join('')}`;
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(s);
  return m ? hexOf([+m[1], +m[2], +m[3]]) : undefined;
}

/**
 * Farbe so nah am Wunsch wie möglich, die gegen jeden Grund mindestens `min` : 1 hat – auf dunklem Grund heller,
 * auf hellem dunkler. Ohne Grund bleibt sie, wie sie ist.
 */
export function docTone(hex: string, grounds: string[], min = DOC_TONE_MIN): string {
  const gs = grounds.filter(Boolean);
  if (!gs.length) return hex;
  const ok = (c: string) => gs.every((g) => ratio(c, g) >= min);
  if (ok(hex)) return hex;
  const dark = gs.reduce((s, g) => s + lum(g), 0) / gs.length < 0.18;
  for (let i = 1; i <= 24; i++) {
    const c = shadeHex(hex, (dark ? 1 : -1) * i * 0.04);
    if (ok(c)) return c;
  }
  return dark ? '#ffffff' : '#000000';
}

/** Fläche des Chips: die (angepasste) Farbe leicht über dem Grund. */
export const docFill = (tone: string, ground: string | undefined): string => (ground ? mixHex(tone, ground, 0.16) : tone);

/** Dokumente einer Notiz für das Zeichen in Zeile und Karte: Anzahl und Art des ersten. */
export function docSignOf(ws: Workspace, n: Pick<Note, 'id' | 'attach'>): { count: number; kind: DocKind; kinds: DocKind[] } | null {
  const docs = docsOfNote(ws, n);
  if (!docs.length) return null;
  const kinds = [...new Set(docs.map((d) => d.kind))];
  return { count: docs.length, kind: docs[0].kind, kinds };
}
