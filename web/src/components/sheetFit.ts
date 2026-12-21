/**
 * A444 (Enrico 21.12. „Keine Silbentrennung“ – gilt für alle Oberflächen): Auf den Blättern wird kein Wort geteilt.
 * Jede Spalte ist mindestens so breit wie ihr längstes Wort (gemessen, nicht geschätzt), der Rest geht an die Spalten
 * mit viel Text. Reicht das Blatt nicht, wird zuerst die Schrift der ganzen Tabelle etwas kleiner (bis `LEAST`), dann das
 * Blatt breiter, soweit daneben Platz ist, und erst danach rollt die Tabelle seitlich wie bisher (V159). `overflow-wrap` bleibt nur für Wörter über `CAP` (z. B. Adressen).
 */
import { useLayoutEffect, type RefObject } from 'react';

/** So klein darf die Schrift einer Tabelle werden, bevor sie seitlich rollt */
export const LEAST = 0.82;
/** Breiter wird eine Spalte wegen eines einzelnen Wortes nie (Punkte bei voller Schrift) */
export const CAP = 260;
/** Was in einer Zelle nebeneinander stehen muss: Text (wächst mit der Schrift) und feste Punkte daneben (Ränder, Zeichen) */
export interface Need { text: number; rest: number }
export interface Col { needs: Need[]; /** Wunschbreite bei voller Schrift (Punkte), damit lange Texte nicht als schmale Säule stehen */ pref: number }

/** Teile, zwischen denen eine Zeile umbrechen darf: Leerzeichen, geschriebener Bindestrich, weiche Stelle (`\u200b`) */
export const piecesOf = (t: string): string[] => t.split(/[\s\u200b]+|(?<=[A-Za-zÄÖÜäöüß)][-–—])(?=[A-Za-zÄÖÜäöüß(])/).filter(Boolean);

export const colMin = (c: Col, f: number): number => c.needs.reduce((a, n) => Math.max(a, Math.min(n.text, CAP) * f + n.rest), 0);
/** Wächst das Blatt, muss die Schrift nicht ganz so klein werden */
const GROWN = 0.92;
/**
 * Schriftstufe und Spaltenbreiten. `most` = so breit darf die Tabelle werden, wenn das Blatt wächst; `wide` = passt auch
 * dann nicht, die Tabelle rollt.
 */
export function planCols(cols: readonly Col[], room: number, most = room): { fit: number; widths: number[]; wide: boolean } {
  const sum = (f: number) => cols.reduce((a, c) => a + Math.ceil(colMin(c, f)), 0);
  const down = (from: number, to: number) => { let f = from; while (f > LEAST && sum(f) > to) f = Math.max(LEAST, Math.round((f - 0.02) * 100) / 100); return f; };
  let fit = down(1, room); if (sum(fit) > room && most > room) { fit = down(GROWN, most); room = Math.min(most, sum(fit)); }
  const wide = sum(fit) > room;
  if (wide && room < 600) fit = 1; // am Handy rollt sie ohnehin – dann lieber lesbar
  const min = cols.map((c) => Math.ceil(colMin(c, fit)));
  const left = room - min.reduce((a, x) => a + x, 0);
  const wish = cols.map((c, i) => Math.max(0, c.pref * fit - min[i]!)); const all = wish.reduce((a, x) => a + x, 0);
  if (wide) return { fit, widths: min, wide };
  // erst Richtung Wunschbreite, was dann noch übrig ist, im Verhältnis der Breiten
  const give = Math.min(left, all); const mid = min.map((m, i) => m + (all ? (give * wish[i]!) / all : 0)); const more = left - give; const tot = mid.reduce((a, x) => a + x, 0) || 1;
  const w = mid.map((x) => Math.floor(x + (more * x) / tot)); if (w.length) w[w.length - 1]! += room - w.reduce((a, x) => a + x, 0);
  return { fit, widths: w, wide };
}

let ctx: CanvasRenderingContext2D | null = null;
const known = new Map<string, number>();
const px = (s: string): number => parseFloat(s) || 0;
function measure(t: string, c: CSSStyleDeclaration): number {
  const s = c.textTransform === 'uppercase' ? t.toLocaleUpperCase('de') : t; const font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const k = `${font}|${s}`;
  let w = known.get(k);
  if (w === undefined) { ctx ??= document.createElement('canvas').getContext('2d'); if (!ctx) return 0; ctx.font = font; w = ctx.measureText(s).width; if (known.size > 8000) known.clear(); known.set(k, w); }
  return w + px(c.letterSpacing) * s.length;
}
const sides = (c: CSSStyleDeclaration): number => px(c.paddingLeft) + px(c.paddingRight) + px(c.borderLeftWidth) + px(c.borderRightWidth);
/** Kennungen wie „CG-R-3“ oder „SH-IN 01“ bleiben in einer Zeile */
const CODE = /^[A-ZÄÖÜ]{1,4}[A-Z\d.-]*[ -]?\d[\d.]*$/;
const SKIP = '.sr-only, svg, script, style';
/** Ränder aller Kästen zwischen Text und Zelle, dazu das Kästchen vor einem Wort („☐ ja“) */
function around(e: Element, cell: Element): number {
  let r = 0; for (let x: Element | null = e; x; x = x === cell ? null : x.parentElement) { r += sides(getComputedStyle(x)); if (x.classList.contains('pjf__word')) r += 23; }
  return r;
}
/** Alle Wörter einer Zelle mit dem Platz daneben, dazu die Länge ihres Texts */
function cellNeeds(cell: HTMLElement): { needs: Need[]; chars: number } {
  const needs: Need[] = []; let chars = 0; const best = new Map<Element, number>();
  const w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const e = n.parentElement!; const t = n.textContent ?? ''; if (!t.trim() || e.closest(SKIP) || e.closest('select, textarea, option')) continue;
    const c = getComputedStyle(e); if (c.display === 'none' || c.position === 'absolute') continue;
    const l = c.whiteSpace === 'nowrap' || CODE.test(t.trim()) ? [t.trim()] : piecesOf(t); best.set(e, l.reduce((a, x) => Math.max(a, measure(x, c)), best.get(e) ?? 0)); if (!e.closest('button')) chars += t.length;
  }
  const star = cell.querySelector<HTMLElement>('.pjf__req'); const extra = star ? measure('*', getComputedStyle(star)) + px(getComputedStyle(star).marginLeft) : 0;
  for (const [e, text] of best) { const b = e.closest('button'); needs.push(b ? { text: 0, rest: b.scrollWidth + sides(getComputedStyle(cell)) + 2 } : { text, rest: around(e, cell) + extra + 1 }); }
  for (const f of cell.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="hidden"])')) {
    if (f.closest('.sr-only')) continue; const c = getComputedStyle(f); const area = f.tagName === 'TEXTAREA'; const v = f.value; const rest = around(f, cell) + 4; /* A445: 2 + Rundung der Spalten – „25.500“ war 1 Punkt zu breit */
    if (f.type === 'date') { needs.push({ text: measure('00.00.0000', c), rest: rest + 34 }); continue; }
    const l = area && !CODE.test(v.trim()) ? piecesOf(v) : [v]; needs.push({ text: Math.max(measure('nnnnn', c), l.reduce((a, x) => Math.max(a, measure(x, c)), 0)), rest }); chars += v.length;
  }
  // Auswahlfeld ohne eigenes Textfeld darüber: der gewählte Text steht in einer Zeile
  for (const s of cell.querySelectorAll('select')) if (!s.closest('.pjf__sel')?.querySelector('.pjf__selText')) { const c = getComputedStyle(s); needs.push({ text: measure(s.selectedOptions[0]?.text ?? '', c), rest: around(s, cell) + 2 }); }
  return { needs, chars };
}

const last = new WeakMap<Element, string>();
const setW = (e: HTMLElement, v: string) => { if (e.style.width !== v) e.style.width = v; };
/** Eine Tabelle mit fester Aufteilung einpassen. Mit `<col>` stehen die Breiten dort, sonst an den Zellen der ersten Zeile */
export function fitTable(t: HTMLTableElement, force = false): void {
  const box = t.parentElement; if (!box || !t.offsetWidth) return;
  const paper = t.closest<HTMLElement>('.paper'); const wrap = paper?.parentElement; const has = paper ? ['--paper-zoom', '--paper-tscale', '--paper-font'].map((k) => paper.style.getPropertyValue(k)).join() + paper.className : '';
  const vals = [...t.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('textarea, input:not([type="checkbox"]), select')].map((x) => x.value).join('¦');
  const cl = [...t.querySelectorAll<HTMLElement>(':scope > colgroup > col')]; const sig = `${(wrap ?? box).clientWidth}|${has}|${t.rows.length}|${t.textContent}|${vals}`;
  if (!force && last.get(t) === sig && (cl[0] ?? t.rows[0]?.cells[0])?.style.width.endsWith('px')) return;
  t.style.fontSize = ''; t.style.removeProperty('--sheetfit'); t.style.minWidth = ''; if (paper) paper.style.minWidth = '';
  const bc = getComputedStyle(box); const room = Math.floor(box.clientWidth - px(bc.paddingLeft) - px(bc.paddingRight)) - 2; if (room <= 0) return; // 2 = Außenrand der Tabelle
  const most = paper && wrap && box.classList.contains('pjs__left') /* Tabelle in einer Zelle: das Blatt wächst nicht mit */ ? room + Math.max(0, wrap.clientWidth - paper.offsetWidth) : room;
  const n = cl.length || Math.max(0, ...[...t.rows].map((r) => [...r.cells].reduce((a, c) => a + c.colSpan, 0))); if (!n) return;
  const act = cl[n - 1]?.classList.contains('pjf__actcol') ? 1 : 0; const cols: (Col & { chars: number; rows: number })[] = Array.from({ length: n - act }, () => ({ needs: [], pref: 0, chars: 0, rows: 0 }));
  const span: number[] = []; // Zellen über mehrere Zeilen verschieben die Spalten der folgenden
  for (const r of t.rows) {
    let i = 0;
    for (const c of r.cells) {
      while (span[i]) { span[i]!--; i++; }
      if (c.colSpan === 1 && cols[i]) { const x = cellNeeds(c); const k = cols[i]!; k.needs.push(...x.needs); if (!c.closest('thead')) { k.chars += Math.min(x.chars, 200); k.rows++; } }
      for (let j = 0; j < c.colSpan; j++) if (c.rowSpan > 1) span[i + j] = c.rowSpan - 1;
      i += c.colSpan;
    }
    while (i < span.length) { if (span[i]) span[i]!--; i++; }
  }
  const em = px(getComputedStyle(t).fontSize);
  for (const c of cols) { if (!c.needs.length) c.needs.push({ text: 0, rest: 24 }); const avg = c.rows ? c.chars / c.rows : 0; c.pref = Math.min(46, Math.sqrt(avg) * 4.2) * em * 0.54 + 14; }
  const side = act ? 26 : 0; const p = planCols(cols, room - side, most - side); const total = p.widths.reduce((a, x) => a + x, 0) + side;
  if (p.fit < 1) { t.style.fontSize = `${Math.floor(em * p.fit * 100) / 100}px`; t.style.setProperty('--sheetfit', String(p.fit)); }
  t.style.minWidth = `${total}px`; if (paper && total > room && most > room) paper.style.minWidth = `${paper.offsetWidth + Math.min(total, most) - room}px`;
  if (cl.length) p.widths.forEach((w, i) => setW(cl[i]!, `${w}px`)); else { const r = [...t.rows].find((x) => x.cells.length === n); r && p.widths.forEach((w, i) => setW(r.cells[i]!, `${w}px`)); }
  if (act) setW(cl[n - 1]!, `${side}px`);
  last.set(t, sig);
}
const TABLES = '.pjf__table.is-fixed, .paper__grid:not(.paper__grid--rows)';
export const fitSheets = (root: ParentNode, force = false): void => root.querySelectorAll<HTMLTableElement>(TABLES).forEach((t) => fitTable(t, force));

/** Nach jeder Änderung und bei neuer Breite; gerechnet wird nur, wenn sich Text oder Platz geändert hat */
export function useSheetFit(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => { if (ref.current) fitSheets(ref.current); });
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return; let w = el.clientWidth, due = 0;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (el.clientWidth === w) return; w = el.clientWidth; cancelAnimationFrame(due); due = requestAnimationFrame(() => fitSheets(el)); });
    ro?.observe(el); let on = true; void document.fonts?.ready.then(() => { if (on && el.isConnected) { known.clear(); fitSheets(el, true); } });
    return () => { on = false; cancelAnimationFrame(due); ro?.disconnect(); };
  }, [ref]);
}
