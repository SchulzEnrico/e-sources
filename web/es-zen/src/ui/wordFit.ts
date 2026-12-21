/**
 * A442 (Enrico 21.12. 12:28 „Achte mal darauf, dass der Text auf allen Endgeräten immer gut dargestellt wird. Keine Silbentrennung“):
 * Wörter werden nie zerteilt. In Rastern aus Kacheln und Knöpfen richtet sich die kleinste Spaltenbreite nach dem längsten Wort darin
 * (`--word`, siehe zen.css) – alle Spalten bleiben gleich breit. Zuerst wird die Schrift im ganzen Raster gleichmäßig etwas kleiner (`--fit`), erst dann stehen weniger nebeneinander. Gilt auch für Namen, die jemand selbst tippt.
 */
const GRIDS = '.tiles, .chips, .dial__all';
/** Fenstertitel stehen allein: Passt ein Wort nicht, wird die Schrift dort etwas kleiner */
const TITLES = '.sheet .pad__title :is(h1, h2)';
/** Teile, zwischen denen eine Zeile umbrechen darf: Leerzeichen, geschriebener Bindestrich, Schrägstrich */
export const wordsIn = (t: string): string[] => t.match(/[^\s\-–—/]+[-–—/]?/g) ?? [];
/** Längstes Wort in Punkten, `width` misst ein Wort */
export const longest = (t: string, width: (w: string) => number): number => wordsIn(t).reduce((a, w) => Math.max(a, width(w)), 0);

let ctx: CanvasRenderingContext2D | null = null; const known = new Map<string, number>();
function measure(word: string, font: string): number {
  const k = `${font}|${word}`; const have = known.get(k); if (have !== undefined) return have;
  ctx ??= document.createElement('canvas').getContext('2d'); if (!ctx) return 0; ctx.font = font; const w = ctx.measureText(word).width; if (known.size > 4000) known.clear(); known.set(k, w); return w;
}
const px = (s: string): number => parseFloat(s) || 0;
const fontOf = (c: CSSStyleDeclaration, least = 0): string => `${c.fontStyle} ${Math.max(least, px(c.fontWeight))} ${c.fontSize} ${c.fontFamily}`;
/** Längstes Wort eines Knopfs (bei voller Schriftgröße) und was daneben noch Platz braucht: Innenabstand, Rand, Zeichen */
function needOf(e: HTMLElement): { text: number; rest: number } {
  const c = getComputedStyle(e); let text = 0; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const p = n.parentElement!; if (p.closest('.sr-only, select, svg')) continue; const f = fontOf(getComputedStyle(p), 700) /* gewählt steht manches fett da, der Text ändert sich dabei nicht */; text = Math.max(text, longest(n.textContent ?? '', (x) => measure(x, f))); }
  const row = c.display.includes('flex') && !c.flexDirection.startsWith('column'); let icons = 0;
  if (row) for (const s of e.querySelectorAll<SVGElement>(':scope > svg')) icons += px(getComputedStyle(s).width) + px(c.columnGap);
  return { text, rest: icons + px(c.paddingLeft) + px(c.paddingRight) + px(c.borderLeftWidth) + px(c.borderRightWidth) + 2 };
}
/** So klein darf die Schrift werden, bevor eine Spalte wegfällt – im ganzen Raster gleich, damit nichts gestaffelt aussieht */
export const LEAST = 0.82;
const put = (g: HTMLElement, k: string, v: string) => { if (g.style.getPropertyValue(k) === v) return; if (v) g.style.setProperty(k, v); else g.style.removeProperty(k); };
const last = new WeakMap<Element, string>();
export function fitWords(force = false): void {
  // A443: Raster gleicher Art direkt nebeneinander („Mittel aus deinem Plan“ und „Deine Kacheln“) rechnen gemeinsam – sonst stehen dieselben Kacheln in zwei Größen untereinander
  const sets = new Map<Element, Map<string, HTMLElement[]>>();
  for (const g of document.querySelectorAll<HTMLElement>(GRIDS)) { if (!g.clientWidth) continue; const at = g.classList.contains('tiles') ? g.parentElement! : g; const by = sets.get(at) ?? new Map<string, HTMLElement[]>(); by.set(g.className, [...(by.get(g.className) ?? []), g]); sets.set(at, by); }
  for (const by of sets.values()) for (const set of by.values()) {
    const sig = set.map((g) => `${g.clientWidth}|${g.className}|${g.textContent}`).join('¦'); if (!force && set.every((g) => last.get(g) === sig)) continue; for (const g of set) { last.set(g, sig); put(g, '--fit', ''); }
    const l = set.flatMap((g) => [...g.querySelectorAll<HTMLElement>('.tile, .chip, .dial__all button')]).map((e) => ({ e, ...needOf(e) })).filter((x) => x.text);
    const least = l.reduce((a, x) => Math.max(a, x.text * LEAST + x.rest), 0); for (const g of set) put(g, '--word', least ? `${Math.ceil(least)}px` : '');
    if (getComputedStyle(set[0]!).display !== 'grid') continue;
    const fit = l.reduce((a, x) => Math.min(a, (x.e.offsetWidth - x.rest) / x.text), 1); if (fit < 1) for (const g of set) put(g, '--fit', String(Math.max(LEAST, Math.floor(fit * 100) / 100)));
  }
  for (const h of document.querySelectorAll<HTMLElement>(TITLES)) {
    const sig = `${h.clientWidth}|${h.textContent}`; if (!h.clientWidth || (!force && last.get(h) === sig)) continue; h.style.fontSize = ''; const c = getComputedStyle(h); const need = longest(h.textContent ?? '', (x) => measure(x, fontOf(c)));
    if (need > h.clientWidth) h.style.fontSize = `${Math.max(12, Math.floor((px(c.fontSize) * h.clientWidth) / (need + 1)))}px`; last.set(h, sig);
  }
}
/** Läuft ab `main.tsx` für die ganze App; gerechnet wird höchstens einmal je Bild und nur, wo sich Text geändert hat */
export function watchWords(): void {
  let due = false, all = false; const run = () => { due = false; const f = all; all = false; fitWords(f); };
  const soon = (force = false) => { all ||= force; if (!due) { due = true; requestAnimationFrame(run); } };
  new MutationObserver(() => soon()).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['open'] });
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; soon(true); } }); // die Schriftgröße hängt an der Breite
  void document.fonts?.ready.then(() => { known.clear(); soon(true); }); soon(true);
}
