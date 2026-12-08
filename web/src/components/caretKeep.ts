/**
 * V344 (Enrico 08.12.2026, allgemeine Regel „Was ich schreibe, sehe ich“): Bei jeder Eingabe – Notiz, Kommentar,
 * Textfeld, Formular – rollt jeder Scrollbereich um die Schreibfläche so weit mit, dass die Schreibmarke mit etwas
 * Abstand sichtbar bleibt, auch hinter klebenden Leisten (`sticky`/`fixed`). Gilt für alle Stellen, auch neue: ein
 * Hörer am Dokument, keine Einstellung je Feld. Rechnung in `workspace/caretPlan.ts`.
 */
import { caretScroll, visibleBand, type Band } from '../workspace/caretPlan';

const TEXT_TYPES = new Set(['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number']);
/** Reine Umschalttasten bewegen nichts. */
const MODS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape']);
const MIRROR = ['boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth',
  'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle', 'fontFamily', 'fontSize', 'fontWeight',
  'fontStyle', 'fontVariant', 'letterSpacing', 'lineHeight', 'textTransform', 'wordSpacing', 'textIndent', 'tabSize'] as const;

export function editableOf(el: EventTarget | null): HTMLElement | null {
  if (!(el instanceof HTMLElement)) return null;
  if (el instanceof HTMLTextAreaElement) return el;
  if (el instanceof HTMLInputElement) return TEXT_TYPES.has(el.type) ? el : null;
  return el.isContentEditable ? el : null;
}

const band = (r: { top: number; bottom: number }): Band => ({ top: r.top, bottom: r.bottom });

/** Zeile der Schreibmarke in einem Textfeld: Spiegel mit gleicher Schrift und Breite, Text bis zur Marke. */
function textareaCaret(ta: HTMLTextAreaElement): Band {
  const cs = getComputedStyle(ta);
  const m = document.createElement('div');
  for (const k of MIRROR) m.style[k] = cs[k];
  Object.assign(m.style, { position: 'absolute', visibility: 'hidden', top: '0', left: '-9999px', height: 'auto',
    overflow: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' });
  m.textContent = ta.value.slice(0, ta.selectionEnd ?? ta.value.length);
  const sp = document.createElement('span');
  sp.textContent = '​';
  m.appendChild(sp);
  document.body.appendChild(m);
  const y = sp.offsetTop;
  const h = sp.offsetHeight || parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3 || 16;
  m.remove();
  const r = ta.getBoundingClientRect();
  const top = Math.min(Math.max(r.top + ta.clientTop + y - ta.scrollTop, r.top), Math.max(r.top, r.bottom - h));
  return { top, bottom: top + h };
}

/** Lage der Schreibmarke auf dem Bildschirm. */
export function caretBand(el: HTMLElement): Band | null {
  if (el instanceof HTMLInputElement) return band(el.getBoundingClientRect());
  if (el instanceof HTMLTextAreaElement) return textareaCaret(el);
  const s = getSelection();
  const n = s?.focusNode;
  if (!s || !n || !el.contains(n)) return null;
  const r = document.createRange();
  r.setStart(n, s.focusOffset);
  r.collapse(true);
  const rc = r.getClientRects()[0];
  if (rc && (rc.height || rc.top)) return band(rc);
  // leere Zeile (nur <br>): die Zeile selbst messen, höchstens eine Zeilenhöhe
  const host = n.nodeType === 1 ? ((n as Element).childNodes[s.focusOffset] ?? n) : n.parentElement;
  const he = host instanceof Element ? host : host?.parentElement;
  if (!he) return null;
  const hr = he.getBoundingClientRect();
  const lh = parseFloat(getComputedStyle(he instanceof HTMLBRElement ? he.parentElement ?? he : he).lineHeight) || 20;
  return { top: hr.top, bottom: hr.top + Math.max(Math.min(hr.height, lh), 1) };
}

const isDoc = (b: Element) => b === document.scrollingElement;

/** Scrollbereiche um die Schreibfläche, innen zuerst. */
function scrollers(el: HTMLElement): Element[] {
  const out: Element[] = [];
  for (let b = el.parentElement; b; b = b.parentElement) {
    if (b.scrollHeight <= b.clientHeight + 1) continue;
    const oy = getComputedStyle(b).overflowY;
    if (oy === 'auto' || oy === 'scroll' || isDoc(b)) out.push(b);
  }
  return out;
}

/** Klebende Leisten im Scrollbereich neben dem Weg zur Schreibfläche (Geschwister der Vorfahren). */
function overlays(el: HTMLElement, box: Element): Band[] {
  const out: Band[] = [];
  for (let a: Element = el; a !== box && a.parentElement; a = a.parentElement) {
    for (const s of a.parentElement.children) {
      if (s === a) continue;
      const p = getComputedStyle(s).position;
      if (p !== 'sticky' && p !== 'fixed') continue;
      const r = s.getBoundingClientRect();
      if (r.height && r.width) out.push(band(r));
    }
    if (a.parentElement === box) break;
  }
  return out;
}

function boxBand(b: Element): Band {
  if (isDoc(b)) return { top: 0, bottom: window.innerHeight };
  const r = b.getBoundingClientRect();
  const top = r.top + b.clientTop;
  return { top, bottom: top + b.clientHeight };
}

/** Schreibmarke in allen Scrollbereichen sichtbar halten (innen zuerst, danach jeweils neu messen). */
export function keepCaret(el: HTMLElement): void {
  for (const b of scrollers(el)) {
    const c = caretBand(el);
    if (!c) return;
    const d = caretScroll(c, visibleBand(boxBand(b), overlays(el, b)));
    if (d) b.scrollTop += d;
  }
}

export function installCaretKeep(doc: Document = document): void {
  let raf = 0;
  let late = 0;
  const later = (el: HTMLElement | null) => {
    if (!el) return;
    cancelAnimationFrame(raf);
    clearTimeout(late);
    const run = () => el.isConnected && keepCaret(el);
    raf = requestAnimationFrame(run);
    // V344 (Nachtrag nach dem Online-Test): ein Editor, der etwas später umbaut, wird noch einmal nachgemessen
    late = window.setTimeout(run, 80);
  };
  doc.addEventListener('input', (e) => later(editableOf(e.target)), true);
  // V344 (Nachtrag): Enter, Tab, Einfügen … legt der Notiz-Editor selbst an – dabei kommt kein `input`.
  // Deshalb jede Taste (außer reinen Umschalttasten) sowie Einfügen, Ausschneiden und Ablegen.
  doc.addEventListener('keydown', (e) => !MODS.has(e.key) && later(editableOf(doc.activeElement)), true);
  for (const t of ['paste', 'cut', 'drop']) doc.addEventListener(t, () => later(editableOf(doc.activeElement)), true);
}
