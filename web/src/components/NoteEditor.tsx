/**
 * F-206 Eingabe (Entscheidung Enrico, V62): „Das Intuitivste – es soll Arbeit abnehmen, keine machen.“
 * Direkt in der formatierten Notiz schreiben (contenteditable), ohne Bearbeiten/Lesen und ohne
 * sichtbare Markdown-Zeichen. Gespeichert wird Markdown (noteDoc.ts).
 *
 * Aufbau im DOM: je Block ein Element mit `data-b` (p, h3–h5, blockquote, pre, li in ul/ol mit
 * `data-g`). Enter, Rückschritt/Entfernen an Blockgrenzen, Einfügen und Rückgängig macht der Editor
 * selbst; Zeichen tippt der Browser. Nach jeder Eingabe wird das DOM gelesen – fremde Strukturen
 * (vom Browser eingefügte div/span) werden dabei bereinigt. Nie innerHTML, nur eigene Elemente.
 */
import { FIXED_TEXT } from '../workspace/terms';
import { Fragment, type FormEvent, type KeyboardEvent as RKeyboardEvent, type MouseEvent as RMouseEvent, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import * as ND from '../workspace/noteDoc';
import { getPic, putPic, shrinkImage } from '../workspace/imageStore';
import { isImageFile } from '../workspace/heic';
import { newId } from '../workspace/workspace';
import { PicView } from './PicView';
import { NOTE_TEXT } from '../workspace/terms';
import { Icon } from './Icon';
import { Wheel } from './RemindPicker';
import type { IconName } from '../workspace/icons';
import { joinSpeech } from '../workspace/voice';
import { DOC_DRAG } from '../workspace/docs';
import { type RefItem, type RefLook, refQuery } from '../workspace/noteRefs';
import type { Person } from '../workspace/types';
import * as Cm from '../workspace/comments';
import { COMMENT_TEXT } from '../workspace/terms';
import { PersonBadge } from './PersonChips';
import { useNoticeTimer } from './useNoticeTimer';

/**
 * V283 (F-268, Doc V282 Option B): Verweise `[[Titel|Kennung]]` auf Notizen und Dokumente. Der Editor kennt die Welt
 * nicht – die Notiz reicht ihm, was ein Verweis zeigt, welche Ziele es gibt, wie man öffnet und neu anlegt.
 */
export interface RefHost {
  look: (id: string, stored: string) => RefLook;
  choices: (query: string) => { notes: RefItem[]; docs: RefItem[]; exact: boolean };
  open: (id: string) => void;
  /** V5: neue Notiz mit diesem Titel anlegen – Kennung oder `undefined`, wenn es hier kein Sheet dafür gibt */
  create?: (title: string) => string | undefined;
  /** V309 (Enrico 12:48 „da funktioniert schonmal nicht die Vorauswahl des Namens“): Personen für „@“ im Notiztext. */
  persons?: () => Person[];
}
/** Während des Zeichnens: wie ein Verweis aussieht (gesetzt nur um render() herum). */
let LOOK: RefHost['look'] | undefined;
/** Gerade angelegte Notizen (V5) – bis der Zustand nachzieht, gelten sie nicht als gelöscht. */
const born = new Set<string>();

/** V283: Verweis-Chip – nicht bearbeitbar, per Tab erreichbar, Enter/Klick öffnet; gelöscht: durchgestrichen mit „gelöscht“. */
function refEl(id: string, stored: string): HTMLElement {
  const l0 = LOOK?.(id, stored);
  const l = l0?.gone && born.has(id) ? { ...l0, gone: false, title: stored } : l0;
  const a = document.createElement('span');
  a.className = `nref${l?.kind === 'doc' ? ' nref--doc' : ''}${l?.gone ? ' is-gone' : ''}`;
  a.contentEditable = 'false';
  a.dataset.ref = id;
  a.tabIndex = 0;
  a.setAttribute('role', 'link');
  a.textContent = l?.title || stored;
  if (l?.gone) a.dataset.gone = NOTE_TEXT.refGone;
  a.title = l?.gone ? NOTE_TEXT.refGoneHint : l?.kind === 'doc' ? NOTE_TEXT.refOpenDoc : NOTE_TEXT.refOpenNote;
  stateOn(a, l?.gone ? undefined : l?.state);
  return a;
}

/**
 * V292 (allgemeine Regel „Ein Verweis auf eine Aufgabe zeigt ihren Stand“): Zustand als kleines Schild hinter dem Titel
 * (CSS `::after` aus `data-state`, gehört nicht zum Text) und vorgelesen über das Label – „offen“ zeigt nichts.
 */
function stateOn(a: HTMLElement, st: RefLook['state']) {
  const label = st ? NOTE_TEXT.states[st] : '';
  if (label) {
    a.dataset.state = label;
    a.setAttribute('aria-label', NOTE_TEXT.refState(a.textContent ?? '', label));
  } else {
    delete a.dataset.state;
    a.removeAttribute('aria-label');
  }
  a.classList.toggle('is-done', st === 'done');
}

type Block = ND.Block;
interface Caret {
  i: number;
  off: number;
}
interface Snap {
  md: string;
  caret: Caret | null;
}

// ---------- DOM bauen ----------

function spanNodes(spans: ND.Span[]): Node[] {
  return spans.map((s) => {
    switch (s.t) {
      case 'text':
        return document.createTextNode(s.text);
      case 'code': {
        const c = document.createElement('code');
        c.textContent = s.text;
        return c;
      }
      case 'ref':
        return refEl(s.id, s.text);
      case 'link': {
        const a = document.createElement('a');
        a.href = s.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = s.text;
        return a;
      }
      default: {
        const el = document.createElement(s.t === 'b' ? 'strong' : 'em');
        el.append(...spanNodes(s.kids));
        return el;
      }
    }
  });
}

const TAG: Record<ND.BlockKind, string> = { p: 'p', h: 'h3', li: 'li', ol: 'li', task: 'li', quote: 'blockquote', code: 'pre', img: 'figure' };

/** V79 (F-215 B1): Bilder im Text – Adressen der Bilder aus dem Gerätespeicher, je Schlüssel einmal erzeugt */
const picUrls = new Map<string, Promise<string | null>>();
const picUrl = (ref: string) => {
  let p = picUrls.get(ref);
  if (!p) {
    p = getPic(ref).then((x) => (x ? URL.createObjectURL(x.blob) : null));
    picUrls.set(ref, p);
    void p.then((u) => !u && picUrls.delete(ref)); // A518: kommt es später mit einer Datei, zeigt es sich ohne Neuladen
  }
  return p;
};

/** Bild-Block: nicht bearbeitbar, Schreibmarke davor und danach (Absätze); fehlt das Bild hier, ein Hinweis */
function imgEl(b: Block): HTMLElement {
  const el = document.createElement('figure');
  el.setAttribute('data-b', '');
  el.dataset.k = 'img';
  el.dataset.ref = b.ref ?? '';
  el.dataset.alt = b.text;
  el.contentEditable = 'false';
  el.className = 'nedit__img';
  el.title = NOTE_TEXT.imgOpenHint;
  const img = document.createElement('img');
  img.alt = b.text || NOTE_TEXT.imgAlt;
  img.draggable = false;
  el.append(img);
  if (b.ref)
    void picUrl(b.ref).then((u) => {
      if (u) img.src = u;
      else {
        el.classList.add('is-away');
        const cap = document.createElement('figcaption');
        cap.textContent = NOTE_TEXT.imgAway;
        el.append(cap);
      }
    });
  return el;
}

function blockEl(b: Block): HTMLElement {
  if (b.k === 'img') return imgEl(b);
  // V74: H1–H6 – Tags h3–h6 (h6 auch für Stufe 5 und 6), Größe und Stufe hängen an data-level
  const el = document.createElement(b.k === 'h' ? `h${Math.min(6, 2 + (b.level ?? 1))}` : TAG[b.k]);
  el.setAttribute('data-b', '');
  el.dataset.k = b.k;
  if (b.level) el.dataset.level = String(b.level);
  // V332 (Unterlisten): Ebene des Listenpunkts
  if (ND.isListy(b.k) && b.ind) el.dataset.ind = String(b.ind);
  if (b.k === 'task') {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = !!b.done;
    box.tabIndex = -1;
    box.contentEditable = 'false';
    box.setAttribute('aria-label', NOTE_TEXT.taskDone);
    el.append(box);
    el.classList.toggle('is-done', !!b.done);
  }
  if (b.k === 'code') {
    el.append(document.createTextNode(b.text));
    // ohne <br> zeigt der Browser eine letzte leere Zeile nicht an
    if (!b.text || b.text.endsWith('\n')) el.append(document.createElement('br'));
    return el;
  }
  const spans = ND.parseInline(b.text);
  el.append(...spanNodes(spans));
  if (!ND.plainOf(spans)) el.append(document.createElement('br'));
  return el;
}

const GROUP: Partial<Record<ND.BlockKind, string>> = { li: 'ul', task: 'ul', ol: 'ol' };

function render(root: HTMLElement, blocks: Block[]) {
  const out: Node[] = [];
  let group: HTMLElement | null = null;
  // V332 (Wunsch Enrico „Unterlisten 1.1 usw.“): Nummern als Gliederung – „1.“, darunter „1.1“, „1.1.1“ …
  const nums = ND.listNums(blocks);
  for (const [i, b] of blocks.entries()) {
    const g = GROUP[b.k];
    if (!g) {
      group = null;
      out.push(blockEl(b));
      continue;
    }
    if (!group || group.dataset.g !== b.k) {
      group = document.createElement(g);
      group.dataset.g = b.k;
      if (b.k === 'task') group.className = 'nedit__tasks';
      out.push(group);
    }
    const li = blockEl(b);
    const nm = nums[i];
    if (nm) li.dataset.num = nm.label.includes('.') ? nm.label : `${nm.label}.`;
    group.append(li);
  }
  root.replaceChildren(...out);
}

// ---------- DOM lesen ----------

const clean = (t: string) => t.replace(/ /g, ' ').replace(/​/g, '');

function readSpans(n: Node): ND.Span[] {
  const out: ND.Span[] = [];
  n.childNodes.forEach((c) => {
    if (c.nodeType === Node.TEXT_NODE) return void out.push({ t: 'text', text: clean(c.textContent ?? '') });
    if (!(c instanceof HTMLElement)) return;
    const tag = c.tagName;
    if (tag === 'INPUT' || tag === 'BR') return;
    if (tag === 'STRONG' || tag === 'B') return void out.push({ t: 'b', kids: readSpans(c) });
    if (tag === 'EM' || tag === 'I') return void out.push({ t: 'i', kids: readSpans(c) });
    if (tag === 'CODE') return void out.push({ t: 'code', text: clean(c.textContent ?? '') });
    // V283 (F-268): Verweis-Chip – Kennung bleibt, Titel wie gezeigt (zieht Umbenennungen beim nächsten Speichern nach)
    if (c.dataset.ref) return void out.push({ t: 'ref', id: c.dataset.ref, text: clean(c.textContent ?? '').trim() || '…' });
    if (tag === 'A') {
      const h = ND.safeHref(c.getAttribute('href') ?? '');
      const text = clean(c.textContent ?? '');
      return void out.push(h && text ? { t: 'link', text, href: h } : { t: 'text', text });
    }
    // Safari/Chrome legen fett manchmal als <span style="font-weight"> an
    const w = c.style?.fontWeight;
    if (w === 'bold' || Number(w) >= 600) return void out.push({ t: 'b', kids: readSpans(c) });
    out.push(...readSpans(c));
  });
  return out;
}

const inlineOf = (n: Node) => ND.inlineMd(ND.mergeSpans(readSpans(n)));

/** Text eines Codeblocks (<br> = Zeilenumbruch, das letzte <br> nur für die Anzeige). */
function codeText(el: HTMLElement): string {
  let t = '';
  el.childNodes.forEach((c, i) => {
    if (c.nodeName === 'BR') t += i === el.childNodes.length - 1 ? '' : '\n';
    else t += c.textContent ?? '';
  });
  return clean(t);
}

function readBlock(el: HTMLElement): Block {
  const k = (el.dataset.k as ND.BlockKind) || 'p';
  if (k === 'code') return { k, text: codeText(el) };
  if (k === 'img') return { k, text: el.dataset.alt ?? '', ref: el.dataset.ref || undefined };
  const b: Block = { k, text: inlineOf(el) };
  if (k === 'h') b.level = (Number(el.dataset.level) || 1) as ND.HLevel;
  if (k === 'task') b.done = !!el.querySelector<HTMLInputElement>('input[type=checkbox]')?.checked;
  const ind = Number(el.dataset.ind) || 0;
  if (ND.isListy(k) && ind > 0) b.ind = Math.min(ND.IND_MAX, ind);
  return b;
}

const isBlock = (n: Node): n is HTMLElement => n instanceof HTMLElement && n.hasAttribute('data-b');
const BLOCKISH = /^(DIV|P|H[1-6]|LI|BLOCKQUOTE|PRE|UL|OL)$/;

/** DOM → Blöcke; `dirty`, wenn der Browser fremde Strukturen angelegt hat. */
function read(root: HTMLElement): { blocks: Block[]; dirty: boolean } {
  const blocks: Block[] = [];
  let dirty = false;
  let stray: Node[] = [];
  const flush = () => {
    if (!stray.length) return;
    const frag = document.createDocumentFragment();
    stray.forEach((n) => frag.append(n.cloneNode(true)));
    blocks.push({ k: 'p', text: inlineOf(frag) });
    stray = [];
  };
  const walk = (n: Node) => {
    n.childNodes.forEach((c) => {
      if (isBlock(c)) {
        flush();
        return void blocks.push(readBlock(c));
      }
      if (c instanceof HTMLElement && c.dataset.g && (c.tagName === 'UL' || c.tagName === 'OL')) {
        flush();
        return walk(c);
      }
      dirty = true;
      if (c.nodeName === 'BR') return flush();
      if (c instanceof HTMLElement && BLOCKISH.test(c.tagName)) {
        flush();
        if (c.querySelector('[data-b]')) return walk(c);
        return void blocks.push({ k: 'p', text: inlineOf(c) });
      }
      stray.push(c);
    });
  };
  walk(root);
  flush();
  if (!blocks.length) {
    dirty = true;
    blocks.push({ k: 'p', text: '' });
  }
  return { blocks, dirty };
}

const blockEls = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('[data-b]'));

// ---------- Schreibmarke ----------

function caretOf(root: HTMLElement): Caret | null {
  const sel = document.getSelection();
  if (!sel?.rangeCount) return null;
  const r = sel.getRangeAt(0);
  if (!root.contains(r.startContainer)) return null;
  const start = r.startContainer instanceof Element ? r.startContainer : r.startContainer.parentElement;
  const el = start?.closest<HTMLElement>('[data-b]');
  const els = blockEls(root);
  if (!el || !root.contains(el)) return { i: Math.max(0, els.length - 1), off: 0 };
  const pre = document.createRange();
  pre.selectNodeContents(el);
  pre.setEnd(r.startContainer, r.startOffset);
  return { i: els.indexOf(el), off: clean(pre.toString()).length };
}

function place(root: HTMLElement, c: Caret) {
  const els = blockEls(root);
  const el = els[Math.min(Math.max(c.i, 0), els.length - 1)];
  if (!el) return;
  const r = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let left = c.off;
  let t: Node | null;
  let done = false;
  while ((t = walker.nextNode())) {
    const len = t.textContent?.length ?? 0;
    if (left <= len) {
      r.setStart(t, left);
      done = true;
      break;
    }
    left -= len;
  }
  if (!done) {
    const last = el.lastChild;
    r.setStart(el, el.childNodes.length - (last?.nodeName === 'BR' ? 1 : 0));
  }
  r.collapse(true);
  const sel = document.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}

/** V80: Schreibmarke an einer Bildschirmstelle (Ziehen und Loslassen) – auf einem Bild: dieses Bild */
function caretAtPoint(root: HTMLElement, x: number, y: number): Caret | null {
  const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-b]');
  if (hit && hit.dataset.k === 'img' && root.contains(hit)) return { i: blockEls(root).indexOf(hit), off: 0 };
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const r = document.createRange();
  const pos = d.caretPositionFromPoint?.(x, y);
  if (pos) r.setStart(pos.offsetNode, pos.offset);
  else {
    const cr = document.caretRangeFromPoint?.(x, y);
    if (!cr) return null;
    r.setStart(cr.startContainer, cr.startOffset);
  }
  if (!root.contains(r.startContainer)) return null;
  const sel = document.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
  return caretOf(root);
}

const plainLen = (b: Block) => (b.k === 'img' ? 0 : b.k === 'code' ? b.text.length : ND.plainOf(ND.parseInline(b.text)).length);
const asPara = (b: Block): Block[] => (b.k === 'img' ? [b] : b.k === 'code' ? b.text.split('\n').map((l) => ({ k: 'p', text: ND.escInline(l) })) : [{ k: 'p', text: b.text }]);

// ---------- Leiste ----------

type Tool = 'task' | 'li' | 'in' | 'out' | 'h' | 'bold' | 'ref';
/** V71 (F-215): Formatieren von außen, z. B. per Wischen am Knopf der Fußleiste – Ereignis am Editor-Element */
export const FMT_EVENT = 'esource:fmt';
/** V77 (F-215 Schritt 3): Sprachnotiz – Text an der Schreibmarke einfügen (detail.after = Stand danach) bzw. das
 *  Einfügen zurücknehmen, solange seither nichts geändert wurde (detail.ok = geklappt) */
export const INSERT_EVENT = 'esource:insert';
export const UNINSERT_EVENT = 'esource:uninsert';
export interface InsertDetail { text: string; after?: string }
export interface UninsertDetail { after: string; ok?: boolean }
/** V80 (F-215 B1/B2): Bilder einfügen – an der Schreibmarke (sonst am Ende); detail.done = Zahl der eingefügten Bilder */
export const IMG_EVENT = 'esource:img';
export interface ImgDetail { files: Blob[]; done?: Promise<number> }
const isPic = (f: Blob) => isImageFile(f as File); // V331: auch HEIC mit leerem Typ
export type FmtTool = 'task' | 'li' | 'bold' | 'h1' | 'h2' | 'h3' | 'task-new' | NoteTpl;
/** V71 (Wunsch Enrico): Vorlagen beim Anlegen per Wischen – alle beginnen mit einem Titel als H1 */
export type NoteTpl = 'tpl-note' | 'tpl-todo' | 'tpl-list' | 'tpl-remind';
// V75 (Wunsch Enrico): das Rad trägt die Beschriftung – „Überschrift H1“ … „Überschrift H6“
const H_LABELS = [1, 2, 3, 4, 5, 6].map((n) => `${NOTE_TEXT.toolHeading} H${n}`);
const TOOLS: { id: Tool; icon: IconName; label: string; keys?: string }[] = [
  { id: 'task', icon: 'task', label: NOTE_TEXT.toolTask, keys: FIXED_TEXT.keyTask },
  { id: 'li', icon: 'list', label: NOTE_TEXT.toolList },
  // V332 (Wunsch Enrico „Unterlisten 1.1 usw.“): Ebene eines Listenpunkts – auch ohne Tastatur (iPhone/iPad)
  { id: 'in', icon: 'indent', label: NOTE_TEXT.toolIndent, keys: FIXED_TEXT.keyTab },
  { id: 'out', icon: 'outdent', label: NOTE_TEXT.toolOutdent, keys: FIXED_TEXT.keyShiftTab },
  { id: 'h', icon: 'heading', label: NOTE_TEXT.toolHeading },
  { id: 'bold', icon: 'bold', label: NOTE_TEXT.toolBold, keys: FIXED_TEXT.keyBold },
  // V283 (F-268, V2): Knopf „Verweis“ – setzt „[[“ an die Schreibmarke, die Auswahl geht auf
  { id: 'ref', icon: 'noteLink', label: NOTE_TEXT.toolRef, keys: '[[' },
];

interface Props {
  text: string;
  onChange: (md: string) => void;
  label: string;
  autoFocus?: boolean;
  /** V283 (F-268): Verweise auf Notizen/Dokumente – ohne diese Angabe gibt es keinen Knopf „Verweis“ und keine Auswahl */
  refs?: RefHost;
  /** V312 (F-274 C): eingefügter Text vorab – liefert Ersatztext (z. B. „Link zu Markierung“ → Zitat) oder null. */
  onPasteText?: (t: string) => string | null;
}

/** V283: Text der Zeile von ihrem Anfang bis zur Schreibmarke (wie caretOf gezählt). */
function textBefore(el: HTMLElement): string {
  const sel = document.getSelection();
  if (!sel?.rangeCount || !sel.isCollapsed) return '';
  const r = sel.getRangeAt(0);
  if (!el.contains(r.startContainer)) return '';
  const pre = document.createRange();
  pre.selectNodeContents(el);
  pre.setEnd(r.startContainer, r.startOffset);
  // ein Verweis-Chip trennt: „[[“ vor einem fertigen Verweis gehört nicht mehr zur Suche
  const frag = pre.cloneContents();
  frag.querySelectorAll('[data-ref]').forEach((x) => x.replaceWith('\u0001'.repeat(x.textContent?.length ?? 0)));
  return clean(frag.textContent ?? '');
}

/** V283: Bereich zwischen zwei Zeichen-Stellen einer Zeile (gezählt wie caretOf). */
function rangeIn(el: HTMLElement, from: number, to: number): Range {
  const r = document.createRange();
  r.selectNodeContents(el);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let pos = 0;
  let t: Node | null;
  let started = false;
  while ((t = walker.nextNode())) {
    const len = t.textContent?.length ?? 0;
    if (!started && from <= pos + len) {
      r.setStart(t, from - pos);
      started = true;
    }
    if (started && to <= pos + len) {
      r.setEnd(t, to - pos);
      break;
    }
    pos += len;
  }
  return r;
}


export function NoteEditor({ text, onChange, label, autoFocus, refs, onPasteText }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const pasteHook = useRef(onPasteText);
  pasteHook.current = onPasteText;
  const refsNow = useRef(refs);
  refsNow.current = refs;
  // V283 (F-268): offene Auswahl nach „[[“ – Zeile, Stelle von „[[“, Suchtext, Lage, gewählter Eintrag
  const [refPick, setRefPick] = useState<{ i: number; start: number; q: string; top: number; left: number; up: number; sel: number } | null>(null);
  const refBox = useRef<HTMLDivElement>(null);
  // V309: offene Namensauswahl nach „@“ – wie im Kommentarfeld (MentionField), Esc schließt sie für diese Stelle
  const [atPick, setAtPick] = useState<{ i: number; start: number; q: string; top: number; left: number; sel: number } | null>(null);
  const atShut = useRef<string | null>(null);
  const last = useRef<string | null>(null);
  const lastCaret = useRef<Caret | null>(null);
  const saved = useRef<Range | null>(null);
  const hist = useRef<{ past: Snap[]; future: Snap[]; at: number }>({ past: [], future: [], at: 0 });
  const change = useRef(onChange);
  change.current = onChange;
  // lv = Stufe der Überschrift an der Schreibmarke (0 = keine)
  const [cur, setCur] = useState<{ k: ND.BlockKind | null; bold: boolean; lv: number }>({ k: null, bold: false, lv: 0 });
  const [say, setSay] = useState('');
  const [empty, setEmpty] = useState(!text);
  const [tool, setTool] = useState(0);
  // V74 (Wunsch Enrico): Stufe der Überschrift per Drehrad im Knopf (H1–H6), Aussehen wie die Uhrzeit-Räder
  const [hLevel, setHLevel] = useState<ND.HLevel>(1);
  const uid = useId();
  // V80 (F-215 B1–B4): ausgewähltes Bild (Rahmen), Meldung am Ort, Bild groß
  const pickRef = useRef<HTMLElement | null>(null);
  const [notice, setNotice] = useState<{ text: string; top: number; after?: string } | null>(null);
  const noticeT = useNoticeTimer();
  const [view, setView] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const picFns = useRef<{ pick: (f: HTMLElement | null) => void; drop: (f: HTMLElement) => void; add: (files: Blob[], at: Caret | null) => Promise<number> }>({ pick: () => {}, drop: () => {}, add: async () => 0 });

  /** Stand merken, bevor sich etwas ändert (Tippen: nur nach einer Pause). */
  const remember = useCallback((typing = false) => {
    const h = hist.current;
    const now = Date.now();
    if (typing && now - h.at < 900) {
      h.at = now;
      return;
    }
    h.at = typing ? now : 0;
    h.past.push({ md: last.current ?? '', caret: lastCaret.current });
    if (h.past.length > 100) h.past.shift();
    h.future = [];
  }, []);

  const emit = useCallback((blocks: Block[]) => {
    const md = ND.serializeDoc(blocks);
    setEmpty(md === '');
    if (md === last.current) return;
    last.current = md;
    change.current(md);
  }, []);

  /** Blöcke neu zeichnen, Schreibmarke setzen, speichern. */
  const apply = useCallback(
    (blocks: Block[], c: Caret | null) => {
      const el = root.current!;
      LOOK = refsNow.current?.look;
      render(el, blocks);
      LOOK = undefined;
      if (c) place(el, c);
      lastCaret.current = c;
      emit(blocks);
    },
    [emit],
  );

  // Von außen (Abgleich, Rückgängig der App, anderer Tab) geänderter Text → neu zeichnen
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || text === last.current) return;
    const focused = document.activeElement === el;
    const c = focused ? caretOf(el) : null;
    LOOK = refsNow.current?.look;
    render(el, ND.parseDoc(text));
    LOOK = undefined;
    last.current = text;
    setEmpty(text === '');
    if (c) place(el, c);
  }, [text]);

  useEffect(() => {
    if (autoFocus && root.current) {
      root.current.focus();
      place(root.current, { i: 0, off: 0 });
    }
  }, [autoFocus]);

  // Zustand der Leiste und gemerkte Auswahl (für Knöpfe per Tastatur/Touch)
  useEffect(() => {
    const onSel = () => {
      const el = root.current;
      const sel = document.getSelection();
      if (!el || !sel?.rangeCount || !el.contains(sel.anchorNode)) return;
      saved.current = sel.getRangeAt(0).cloneRange();
      const c = caretOf(el);
      lastCaret.current = c;
      const b = c ? blockEls(el)[c.i] : undefined;
      // V80: Schreibmarke landet am Bild (Pfeil hoch/runter) – Bild auswählen
      const n = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
      const fig = n?.closest<HTMLElement>('figure[data-k="img"]');
      if (fig && el.contains(fig)) picFns.current.pick(fig);
      setCur({ k: (b?.dataset.k as ND.BlockKind) ?? null, bold: document.queryCommandState?.('bold') ?? false, lv: b?.dataset.k === 'h' ? Number(b.dataset.level) || 1 : 0 });
      checkRefNow.current();
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  const undo = useCallback(
    (back: boolean) => {
      const h = hist.current;
      const from = back ? h.past : h.future;
      const to = back ? h.future : h.past;
      const s = from.pop();
      if (!s) return;
      to.push({ md: last.current ?? '', caret: caretOf(root.current!) });
      h.at = 0;
      apply(ND.parseDoc(s.md), s.caret);
    },
    [apply],
  );

  // ----- V283 (F-268): Verweise -----
  /** Auswahl nach „[[“ öffnen, nachführen oder schließen – je nach Text vor der Schreibmarke. */
  const checkRef = () => {
    checkAt();
    const el = root.current;
    const host = refsNow.current;
    if (!el || !host) return;
    const c = caretOf(el);
    const bel = c ? blockEls(el)[c.i] : undefined;
    const q = bel && bel.dataset.k !== 'code' && document.activeElement === el ? refQuery(textBefore(bel)) : null;
    if (q === null || !c) return setRefPick((p) => (p ? null : p));
    const sel = document.getSelection();
    const rect = sel?.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
    const box = wrap.current?.getBoundingClientRect();
    const top = rect && box && rect.height ? rect.bottom - box.top + (wrap.current?.scrollTop ?? 0) + 4 : (bel?.offsetTop ?? 0) + (bel?.offsetHeight ?? 0);
    const left = rect && box && rect.height ? Math.max(0, rect.left - box.left) : 0;
    // Oberkante der Zeile – passt die Auswahl unten nicht mehr in den sichtbaren Bereich, steht sie darüber
    const up = rect && box && rect.height ? rect.top - box.top + (wrap.current?.scrollTop ?? 0) - 4 : (bel?.offsetTop ?? 0);
    setRefPick((p) => ({ i: c.i, start: c.off - q.length - 2, q, top, left, up, sel: p && p.q === q ? p.sel : 0 }));
  };
  /** V309: Namensauswahl nach „@“ öffnen, nachführen oder schließen. */
  function checkAt() {
    const el = root.current;
    const persons = refsNow.current?.persons?.() ?? [];
    const c = el && persons.length ? caretOf(el) : null;
    const bel = c && el ? blockEls(el)[c.i] : undefined;
    const before = bel && bel.dataset.k !== 'code' && document.activeElement === el ? textBefore(bel) : null;
    const mq = before !== null ? Cm.mentionQuery(before, before.length) : null;
    const key = mq && c ? `${c.i}:${mq.start}` : null;
    // fertig ausgeschrieben („@Claude “ mit Leerzeichen dahinter) – keine Auswahl mehr
    const done = !!mq && /\s$/.test(mq.q) && persons.some((p) => p.name.trim().toLocaleLowerCase('de') === mq.q.trim().toLocaleLowerCase('de'));
    if (!mq || !c || done || key === atShut.current || !Cm.mentionMatches(persons, mq.q).length) return setAtPick((p) => (p ? null : p));
    const sel = document.getSelection();
    const rect = sel?.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
    const box = wrap.current?.getBoundingClientRect();
    const top = rect && box && rect.height ? rect.bottom - box.top + (wrap.current?.scrollTop ?? 0) + 4 : (bel?.offsetTop ?? 0) + (bel?.offsetHeight ?? 0);
    const left = rect && box && rect.height ? Math.max(0, rect.left - box.left) : 0;
    setAtPick((p) => ({ i: c.i, start: mq.start, q: mq.q, top, left, sel: p && p.q === mq.q ? p.sel : 0 }));
  }
  const atHits = (): Person[] => (atPick ? Cm.mentionMatches(refsNow.current?.persons?.() ?? [], atPick.q) : []);
  /** V309: Namen übernehmen – „@Suchtext“ wird „@Name “, Schreibmarke danach. */
  const chooseAt = (p: Person) => {
    const el = root.current;
    const pk = atPick;
    if (!el || !pk) return;
    const bel = blockEls(el)[pk.i];
    if (!bel) return setAtPick(null);
    remember();
    const r = rangeIn(bel, pk.start, pk.start + 1 + pk.q.length);
    const after = clean(bel.textContent ?? '').charAt(pk.start + 1 + pk.q.length);
    r.deleteContents();
    r.insertNode(document.createTextNode(`@${p.name}${after && /\s/.test(after) ? '' : '\u00a0'}`));
    setAtPick(null);
    setSay(COMMENT_TEXT.atTaken(p.name));
    const { blocks } = read(el);
    apply(blocks, { i: pk.i, off: pk.start + p.name.length + 2 });
  };
  const checkRefNow = useRef(checkRef);
  checkRefNow.current = checkRef;

  /** Einträge der Auswahl in Reihenfolge (Notizen, Dokumente, „Neue Notiz … anlegen“). */
  const refList = (): (RefItem | { kind: 'new'; id: ''; title: string })[] => {
    const host = refsNow.current;
    if (!host || !refPick) return [];
    const ch = host.choices(refPick.q);
    const t = ND.refTitle(refPick.q);
    return [...ch.notes, ...ch.docs, ...(host.create && refPick.q.trim() && !ch.exact ? [{ kind: 'new' as const, id: '' as const, title: t }] : [])];
  };

  /** Eintrag übernehmen: „[[Suchtext“ wird zum Chip, dahinter ein Leerzeichen; Schreibmarke danach. */
  const chooseRef = (it: RefItem | { kind: 'new'; id: ''; title: string }) => {
    const el = root.current;
    const host = refsNow.current;
    const pk = refPick;
    if (!el || !host || !pk) return;
    let id: string = it.id;
    if (it.kind === 'new') {
      const made = host.create?.(it.title);
      if (!made) return;
      born.add(made);
      id = made;
      setSay(NOTE_TEXT.refMade(it.title));
    } else setSay(NOTE_TEXT.refSet(it.title));
    const bel = blockEls(el)[pk.i];
    if (!bel) return setRefPick(null);
    remember();
    const r = rangeIn(bel, pk.start, pk.start + 2 + pk.q.length);
    const after = clean(bel.textContent ?? '').charAt(pk.start + 2 + pk.q.length);
    r.deleteContents();
    LOOK = host.look;
    const chip = refEl(id, it.title);
    LOOK = undefined;
    const tail = after && /\s/.test(after) ? null : document.createTextNode('\u00a0');
    if (tail) r.insertNode(tail);
    r.insertNode(chip);
    setRefPick(null);
    const { blocks } = read(el);
    apply(blocks, { i: pk.i, off: pk.start + (chip.textContent?.length ?? 0) + 1 });
  };

  /** Verweis öffnen (Chip angeklickt bzw. Enter auf dem Chip). */
  const openRef = (chip: HTMLElement) => {
    const id = chip.dataset.ref;
    if (!id) return;
    if (chip.classList.contains('is-gone')) return setSay(NOTE_TEXT.refGoneHint);
    refsNow.current?.open(id);
  };

  // Titel der Chips nachziehen, wenn sich ein Ziel ändert (umbenannt, gelöscht, wieder da) – ohne den Text neu zu zeichnen
  useEffect(() => {
    const el = root.current;
    if (!el || !refs) return;
    el.querySelectorAll<HTMLElement>('[data-ref]').forEach((a) => {
      const id = a.dataset.ref!;
      const l0 = refs.look(id, a.textContent ?? '');
      const gone = l0.gone && !born.has(id);
      if (!l0.gone) born.delete(id);
      if (a.textContent !== l0.title && !gone) a.textContent = l0.title;
      a.classList.toggle('is-gone', gone);
      if (gone) a.dataset.gone = NOTE_TEXT.refGone;
      else delete a.dataset.gone;
      stateOn(a, gone ? undefined : l0.state);
    });
  });

  // Auswahl im Feld halten (nie über den Rand)
  useLayoutEffect(() => {
    const b = refBox.current;
    const w = wrap.current;
    if (!b || !w || !refPick) return;
    b.style.left = `${Math.max(0, Math.min(refPick.left, w.clientWidth - b.offsetWidth))}px`;
    // V283: nie unter den sichtbaren Rand des rollenden Behälters (Notiz, Kartenfenster) – dann über der Zeile
    let sc: HTMLElement | null = w.parentElement;
    while (sc && !/(auto|scroll|hidden)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const lim = (sc ?? document.documentElement).getBoundingClientRect();
    const bottom = Math.min(lim.bottom, window.innerHeight);
    const top = Math.max(lim.top, 0);
    b.style.top = `${refPick.top}px`;
    const r = b.getBoundingClientRect();
    if (r.bottom > bottom && r.top - top > bottom - r.top) b.style.top = `${refPick.up - b.offsetHeight}px`;
  }, [refPick]);

  // ----- Enter -----
  const enter = useCallback(() => {
    const el = root.current!;
    const c = caretOf(el);
    if (!c) return;
    const sel = document.getSelection()!;
    remember();
    if (!sel.isCollapsed) {
      sel.getRangeAt(0).deleteContents();
      return enter();
    }
    const { blocks } = read(el);
    const b = blocks[c.i];
    const bel = blockEls(el)[c.i];
    if (!b || !bel) return;
    if (b.k === 'img') {
      // V80: Enter am Bild – neuer Absatz darunter
      blocks.splice(c.i + 1, 0, { k: 'p', text: '' });
      return apply(blocks, { i: c.i + 1, off: 0 });
    }
    const listy = b.k === 'li' || b.k === 'ol' || b.k === 'task' || b.k === 'quote';
    if (b.k === 'code') {
      // Enter am Ende nach leerer Zeile verlässt den Codeblock
      if (c.off === b.text.length && b.text.endsWith('\n')) {
        blocks.splice(c.i, 1, { k: 'code', text: b.text.slice(0, -1) }, { k: 'p', text: '' });
        return apply(blocks, { i: c.i + 1, off: 0 });
      }
      blocks[c.i] = { k: 'code', text: `${b.text.slice(0, c.off)}\n${b.text.slice(c.off)}` };
      return apply(blocks, { i: c.i, off: c.off + 1 });
    }
    // V71 (Wunsch Enrico): Enter am Ende einer Überschrift, unter der eine noch leere Aufgabe bzw. ein leerer
    // Listenpunkt steht (Vorlage To-do-Liste/Liste), springt dorthin statt einen Absatz dazwischenzuschieben
    const below = blocks[c.i + 1];
    if (b.k === 'h' && c.off === plainLen(b) && below && (below.k === 'li' || below.k === 'task' || below.k === 'ol') && plainLen(below) === 0) {
      return apply(blocks, { i: c.i + 1, off: 0 });
    }
    if (listy && plainLen(b) === 0 && (b.ind ?? 0) > 0) {
      // V332: Enter in leerem eingerücktem Punkt – eine Ebene höher (wie in Word/Docs), erst ganz oben endet die Liste
      const up = ND.shiftList(blocks, c.i, c.i, -1);
      if (up) {
        setSay(NOTE_TEXT.indLevel((up[c.i].ind ?? 0) + 1));
        return apply(up, { i: c.i, off: 0 });
      }
    }
    if (listy && plainLen(b) === 0) {
      // Enter in leerer Aufgabe/Liste beendet sie
      blocks[c.i] = { k: 'p', text: '' };
      setSay(NOTE_TEXT.listEnd);
      return apply(blocks, { i: c.i, off: 0 });
    }
    const next: Block = listy ? { k: b.k, text: '', ...(b.ind ? { ind: b.ind } : {}) } : { k: 'p', text: '' };
    if (b.k === 'task') next.done = false;
    if (c.off === 0 && plainLen(b) > 0) {
      blocks.splice(c.i, 0, { ...next });
      return apply(blocks, { i: c.i + 1, off: 0 });
    }
    // rechts von der Schreibmarke abschneiden (Formatierung bleibt erhalten)
    const r = document.createRange();
    r.setStart(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
    r.setEnd(bel, bel.childNodes.length);
    const right = r.extractContents();
    right.querySelectorAll('input').forEach((x) => x.remove());
    blocks[c.i] = { ...b, text: inlineOf(bel) };
    next.text = inlineOf(right);
    blocks.splice(c.i + 1, 0, next);
    apply(blocks, { i: c.i + 1, off: 0 });
  }, [apply, remember]);

  // ----- Rückschritt am Zeilenanfang / Entfernen am Zeilenende -----
  const joinBack = useCallback((): boolean => {
    const el = root.current!;
    // V80: ausgewähltes Bild – Rücktaste löscht es
    if (pickRef.current) {
      picFns.current.drop(pickRef.current);
      return true;
    }
    const sel = document.getSelection();
    const c = caretOf(el);
    if (!c || !sel?.isCollapsed || c.off !== 0) return false;
    const { blocks } = read(el);
    const b = blocks[c.i];
    if (!b) return false;
    // V80: Rücktaste am Anfang eines Absatzes nach einem Bild – erst das Bild auswählen
    if (b.k === 'p' && blocks[c.i - 1]?.k === 'img') {
      picFns.current.pick(blockEls(el)[c.i - 1]);
      return true;
    }
    if (b.k === 'img') return true;
    remember();
    if (ND.isListy(b.k) && (b.ind ?? 0) > 0) {
      // V332: Rückschritt am Anfang eines eingerückten Punkts – erst eine Ebene höher, ganz oben wird er Text
      const up = ND.shiftList(blocks, c.i, c.i, -1);
      if (up) {
        setSay(NOTE_TEXT.indLevel((up[c.i].ind ?? 0) + 1));
        apply(up, { i: c.i, off: 0 });
        return true;
      }
    }
    if (b.k !== 'p') {
      // aus Aufgabe, Liste, Überschrift … wird wieder Text
      blocks.splice(c.i, 1, ...asPara(b));
      setSay(NOTE_TEXT.toText);
      apply(blocks, { i: c.i, off: 0 });
      return true;
    }
    if (c.i === 0) return true;
    const prev = blocks[c.i - 1];
    const off = plainLen(prev);
    blocks.splice(c.i - 1, 2, prev.k === 'code' ? { k: 'code', text: prev.text + ND.plainOf(ND.parseInline(b.text)) } : { ...prev, text: prev.text + b.text });
    apply(blocks, { i: c.i - 1, off });
    return true;
  }, [apply, remember]);

  const joinForward = useCallback((): boolean => {
    const el = root.current!;
    if (pickRef.current) {
      picFns.current.drop(pickRef.current);
      return true;
    }
    const sel = document.getSelection();
    const c = caretOf(el);
    if (!c || !sel?.isCollapsed) return false;
    const { blocks } = read(el);
    const b = blocks[c.i];
    const nx = blocks[c.i + 1];
    if (!b || c.off !== plainLen(b)) return false;
    if (!nx) return true;
    // V80: Entf am Ende vor einem Bild – erst das Bild auswählen
    if (nx.k === 'img' || b.k === 'img') {
      if (nx.k === 'img') picFns.current.pick(blockEls(el)[c.i + 1]);
      return true;
    }
    remember();
    const tail = nx.k === 'code' ? ND.escInline(nx.text.replace(/\n/g, ' ')) : nx.text;
    blocks.splice(c.i, 2, b.k === 'code' ? { k: 'code', text: b.text + ND.plainOf(ND.parseInline(tail)) } : { ...b, text: b.text + tail });
    apply(blocks, c);
    return true;
  }, [apply, remember]);

  // ----- Einfügen: nur reiner Text -----
  const paste = useCallback(
    (txt: string) => {
      const el = root.current!;
      const sel = document.getSelection();
      if (!sel?.rangeCount) return;
      remember();
      sel.getRangeAt(0).deleteContents();
      const lines = txt.replace(/\r\n?/g, '\n').split('\n');
      if (lines.length === 1) {
        document.execCommand('insertText', false, lines[0]);
        return;
      }
      const c = caretOf(el)!;
      const { blocks } = read(el);
      const b = blocks[c.i];
      const bel = blockEls(el)[c.i];
      const r = document.createRange();
      r.setStart(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
      r.setEnd(bel, bel.childNodes.length);
      const right = inlineOf(r.extractContents());
      const add: Block[] = lines.map((l, i) => (i === 0 ? { ...b, text: inlineOf(bel) + ND.escInline(l) } : { k: 'p', text: ND.escInline(l) }));
      const end = add[add.length - 1];
      const off = plainLen(end);
      end.text += right;
      blocks.splice(c.i, 1, ...add);
      apply(blocks, { i: c.i + add.length - 1, off });
    },
    [apply, remember],
  );

  // Native beforeinput (React kennt es nur als Ersatz): Enter, Löschen an Grenzen, Rückgängig – auch auf Handy-Tastaturen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const before = (e: InputEvent) => {
      if (e.isComposing) return;
      switch (e.inputType) {
        case 'insertParagraph':
        case 'insertLineBreak':
          e.preventDefault();
          return enter();
        case 'deleteContentBackward':
          if (joinBack()) e.preventDefault();
          return;
        case 'deleteContentForward':
          if (joinForward()) e.preventDefault();
          return;
        case 'historyUndo':
          e.preventDefault();
          return undo(true);
        case 'historyRedo':
          e.preventDefault();
          return undo(false);
        case 'insertFromDrop':
        case 'formatUnderline':
        case 'formatStrikeThrough':
        case 'formatFontColor':
        case 'formatBackColor':
          return e.preventDefault();
        case 'insertText':
        case 'insertReplacementText':
        case 'deleteWordBackward':
        case 'deleteByCut':
          return remember(true);
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      // V80 (B2): Bild aus der Zwischenablage (Strg/⌘+V) – Bildschirmfoto, kopiertes Bild
      const files = Array.from(e.clipboardData?.files ?? []).filter(isPic);
      if (files.length) return void picFns.current.add(files, caretOf(el));
      const t = e.clipboardData?.getData('text/plain') ?? '';
      paste(pasteHook.current?.(t) ?? t);
    };
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = 'copy';
      el.classList.add('is-drop');
    };
    const onLeave = () => el.classList.remove('is-drop');
    const onDrop = (e: DragEvent) => {
      // V278: ein gezogenes Dokument gehört der Notiz (hängt an) – nicht als Text in die Schreibfläche schlucken
      if (e.dataTransfer && Array.from(e.dataTransfer.types).includes(DOC_DRAG)) return el.classList.remove('is-drop');
      el.classList.remove('is-drop');
      // A517: eine andere Datei als ein Bild lädt oder erklärt E-Sources selbst (`dropFiles` in App.tsx), hier verschwand sie still
      if (e.dataTransfer?.files.length && !Array.from(e.dataTransfer.files).some(isPic)) return;
      e.preventDefault();
      // V80 (B2): Bild ins Pad ziehen – eingefügt dort, wo es losgelassen wurde
      const files = Array.from(e.dataTransfer?.files ?? []).filter(isPic);
      if (!files.length) return;
      void picFns.current.add(files, caretAtPoint(el, e.clientX, e.clientY));
    };
    el.addEventListener('beforeinput', before);
    el.addEventListener('paste', onPaste);
    el.addEventListener('dragover', onOver);
    el.addEventListener('dragleave', onLeave);
    el.addEventListener('drop', onDrop);
    return () => {
      el.removeEventListener('beforeinput', before);
      el.removeEventListener('paste', onPaste);
      el.removeEventListener('dragover', onOver);
      el.removeEventListener('dragleave', onLeave);
      el.removeEventListener('drop', onDrop);
    };
  }, [enter, joinBack, joinForward, undo, paste, remember]);

  /** Nach jeder Eingabe: Tipp-Kürzel, Bereinigen, Speichern. */
  const onInput = (e: FormEvent<HTMLDivElement>) => {
    const ne = e.nativeEvent as InputEvent;
    if (ne.isComposing) return;
    const el = root.current!;
    const c = caretOf(el);
    const { blocks, dirty } = read(el);
    if (c && ne.data === ' ' && blocks[c.i]?.k === 'p') {
      const bel = blockEls(el)[c.i];
      const plain = clean(bel.textContent ?? '');
      const sc = ND.shortcut(plain);
      const cut = sc ? plain.length - sc.text.length : 0;
      if (sc && c.off === cut) {
        const r = document.createRange();
        r.selectNodeContents(bel);
        const walker = document.createTreeWalker(bel, NodeFilter.SHOW_TEXT);
        let left = cut;
        let t: Node | null;
        while ((t = walker.nextNode()) && left > (t.textContent?.length ?? 0)) left -= t.textContent!.length;
        if (t) r.setEnd(t, left);
        r.deleteContents();
        blocks[c.i] = { ...sc, text: inlineOf(bel) };
        setSay(NOTE_TEXT.became(NOTE_TEXT.kinds[sc.k]));
        return apply(blocks, { i: c.i, off: 0 });
      }
    }
    if (dirty) {
      apply(blocks, c);
      return checkRef();
    }
    lastCaret.current = c;
    emit(blocks);
    checkRef();
  };

  /** Block(e) der Auswahl umstellen; sind alle schon so, werden sie wieder Text. */
  const setKind = (k: 'task' | 'li' | 'h', level: ND.HLevel = 1) => {
    const el = root.current!;
    restore();
    const sel = document.getSelection();
    const c = caretOf(el) ?? { i: 0, off: 0 };
    let to = c.i;
    if (sel?.rangeCount && !sel.isCollapsed) {
      const r = sel.getRangeAt(0);
      const endEl = (r.endContainer instanceof Element ? r.endContainer : r.endContainer.parentElement)?.closest<HTMLElement>('[data-b]');
      const j = endEl ? blockEls(el).indexOf(endEl) : -1;
      if (j >= c.i) to = j;
    }
    remember();
    const { blocks } = read(el);
    // V71: leere Note (z. B. gerade per Wischen angelegt) – erste Zeile anlegen, damit das Format greift
    if (!blocks.length) blocks.push({ k: 'p', text: '' });
    const pick = blocks.slice(c.i, to + 1);
    // V71: Überschrift zählt nur als „schon so“, wenn auch die Stufe stimmt (sonst Stufe wechseln)
    // V80: Bilder bleiben Bilder (zählen weder für „schon so“ noch werden sie umgestellt)
    const txt = pick.filter((b) => b.k !== 'img');
    if (!txt.length) return;
    const all = txt.every((b) => b.k === k && (k !== 'h' || (b.level ?? 1) === level));
    const out = pick.flatMap((b): Block[] => {
      if (b.k === 'img') return [b];
      if (all) return [{ k: 'p', text: b.text }];
      const base = b.k === 'code' ? asPara(b) : [b];
      return base.map((x) => ({ k, text: x.text, ...(k === 'task' ? { done: x.k === 'task' ? x.done : false } : {}), ...(k === 'h' ? { level } : {}), ...(k !== 'h' && x.ind ? { ind: x.ind } : {}) }));
    });
    blocks.splice(c.i, pick.length, ...out);
    setSay(all ? NOTE_TEXT.toText : NOTE_TEXT.became(NOTE_TEXT.kinds[k]));
    apply(blocks, c);
  };

  /**
   * V332 (Wunsch Enrico „Unterlisten 1.1 usw.“): Listenpunkt(e) an der Schreibmarke bzw. in der Markierung eine Ebene
   * tiefer (1) oder höher (-1), Unterpunkte wandern mit. Gibt zurück, ob sich etwas geändert hat.
   */
  const shift = (dir: 1 | -1): boolean => {
    const el = root.current!;
    const sel = document.getSelection();
    const c = caretOf(el);
    if (!c) return false;
    let to = c.i;
    if (sel?.rangeCount && !sel.isCollapsed) {
      const r = sel.getRangeAt(0);
      const endEl = (r.endContainer instanceof Element ? r.endContainer : r.endContainer.parentElement)?.closest<HTMLElement>('[data-b]');
      const j = endEl ? blockEls(el).indexOf(endEl) : -1;
      if (j >= c.i) to = j;
    }
    const { blocks } = read(el);
    const out = ND.shiftList(blocks, c.i, to, dir);
    if (!out) return false;
    remember();
    const at = out.slice(c.i, to + 1).find((b) => ND.isListy(b.k));
    setSay(NOTE_TEXT.indLevel((at?.ind ?? 0) + 1));
    apply(out, c);
    return true;
  };
  /** V332: Knopf „Einrücken“/„Ausrücken“ – geht es nicht, sagt die Meldung warum */
  const runShift = (dir: 1 | -1) => {
    restore();
    const el = root.current!;
    const b = blockEls(el)[caretOf(el)?.i ?? -1];
    if (!b || !ND.isListy((b.dataset.k as ND.BlockKind) ?? 'p')) return setSay(NOTE_TEXT.indNoList);
    if (!shift(dir)) setSay(dir === 1 ? NOTE_TEXT.indNoDeeper : NOTE_TEXT.indTop);
  };

  /** V78 (F-215 Schritt 4, „Neue Aufgabe“ im Halbkreis): legt immer eine neue, leere Aufgabe an – nie zurück zu Text.
   *  Leere Zeile an der Schreibmarke wird zur Aufgabe, sonst kommt eine leere Aufgabe direkt darunter. */
  const newTask = () => {
    const el = root.current!;
    restore();
    const c = caretOf(el) ?? { i: Math.max(0, blockEls(el).length - 1), off: 0 };
    remember();
    const { blocks } = read(el);
    if (!blocks.length) blocks.push({ k: 'p', text: '' });
    const b = blocks[c.i];
    if (b && plainLen(b) === 0 && b.k !== 'h' && b.k !== 'img') {
      blocks[c.i] = { k: 'task', done: false, text: '' };
      setSay(NOTE_TEXT.became(NOTE_TEXT.kinds.task));
      return apply(blocks, { i: c.i, off: 0 });
    }
    blocks.splice(c.i + 1, 0, { k: 'task', done: false, text: '' });
    setSay(NOTE_TEXT.became(NOTE_TEXT.kinds.task));
    apply(blocks, { i: c.i + 1, off: 0 });
  };

  /** Aufgabe an der Schreibmarke ab-/anhaken. */
  const toggleTask = (i: number) => {
    const el = root.current!;
    const box = blockEls(el)[i]?.querySelector<HTMLInputElement>('input[type=checkbox]');
    if (!box) return;
    remember();
    box.checked = !box.checked;
    box.parentElement!.classList.toggle('is-done', box.checked);
    setSay(box.checked ? NOTE_TEXT.taskChecked : NOTE_TEXT.taskUnchecked);
    emit(read(el).blocks);
  };

  const restore = () => {
    const el = root.current!;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    const sel = document.getSelection();
    if (saved.current && el.contains(saved.current.startContainer)) {
      sel?.removeAllRanges();
      sel?.addRange(saved.current);
    }
  };

  /** Stufe der Zeile an der Schreibmarke: 0 = keine Überschrift, sonst 1–3 */
  const levelHere = () => {
    const el = root.current;
    if (!el) return 0;
    // Schreibmarke im Text oder – wenn der Fokus am Rad liegt – die zuletzt gemerkte Stelle
    const r = saved.current && el.contains(saved.current.startContainer) ? saved.current : null;
    const n = r ? r.startContainer : document.getSelection()?.anchorNode;
    const b = n && el.contains(n) ? (n instanceof Element ? n : n.parentElement)?.closest<HTMLElement>('[data-b]') : null;
    return b && /^H[3-6]$/.test(b.tagName) ? Number(b.dataset.level) || 1 : 0;
  };
  /** V75 (Wunsch Enrico): Das Rad ist die Einstellung – gewählte Stufe bleibt, Tippen auf den Knopf schaltet die
   *  Überschrift an bzw. aus. Steht die Schreibmarke schon in einer Überschrift, stellt Drehen sie gleich mit um. */
  const turnLevel = (v: number) => {
    const lv = (v + 1) as ND.HLevel;
    setHLevel(lv);
    const now = levelHere();
    if (now && now !== lv) {
      setKind('h', lv);
      remember(); // neue Stelle merken – die Zeile wurde neu aufgebaut, das nächste Drehen braucht sie
    }
  };
  /** Rad zeigt die Stufe der Überschrift an der Schreibmarke, sonst die eingestellte. */
  const shownLevel = (cur.lv || hLevel) as ND.HLevel;

  const run = (t: Tool) => {
    if (t === 'ref') {
      // V283 (V2): „[[“ an der Schreibmarke – wie getippt; die Auswahl geht über onInput auf
      restore();
      document.execCommand('insertText', false, '[[');
      return;
    }
    // V75: an/aus – in einer Überschrift wird die Zeile wieder Text, sonst Überschrift in der eingestellten Stufe
    if (t === 'h') return setKind('h', (levelHere() || hLevel) as ND.HLevel);
    if (t === 'in' || t === 'out') return runShift(t === 'in' ? 1 : -1);
    if (t === 'bold') {
      restore();
      remember();
      document.execCommand('bold');
      return;
    }
    setKind(t);
  };

  // V71: Formatieren von außen (Wischen am Knopf); gleiche Geste noch einmal = wieder Text (wie die Leiste)
  const fmtRef = useRef<(t: FmtTool) => void>(() => {});
  fmtRef.current = (t) => {
    if (t.startsWith('tpl-')) {
      // nur in einer noch leeren Note: Titel H1, darunter je nach Vorlage eine Aufgabe bzw. ein Listenpunkt
      const el = root.current!;
      if (read(el).blocks.some((x) => x.text.trim() || x.k === 'img')) return;
      remember();
      const blocks: Block[] = [{ k: 'h', level: 1, text: '' }];
      if (t === 'tpl-todo') blocks.push({ k: 'task', done: false, text: '' });
      if (t === 'tpl-list') blocks.push({ k: 'li', text: '' });
      // V72: Erinnerung – Titel, darunter Text; Zeit und Ort über die Chips „Wann?“/„Wo?“ über der Note
      if (t === 'tpl-remind') blocks.push({ k: 'p', text: '' });
      el.focus({ preventScroll: true });
      apply(blocks, { i: 0, off: 0 });
      return;
    }
    if (t === 'bold') {
      // ohne Markierung die ganze Zeile fett (bzw. wieder normal) – sonst wirkte es nur auf künftiges Tippen
      const el = root.current!;
      restore();
      const sel = document.getSelection();
      if (sel && (!sel.rangeCount || sel.isCollapsed)) {
        const b = blockEls(el)[caretOf(el)?.i ?? 0];
        if (b?.textContent && b.dataset.k !== 'img') {
          const r = document.createRange();
          r.selectNodeContents(b);
          sel.removeAllRanges();
          sel.addRange(r);
        }
      }
      remember();
      document.execCommand('bold');
      document.getSelection()?.collapseToEnd();
      return;
    }
    if (t === 'task' || t === 'li') return run(t);
    if (t === 'task-new') return newTask();
    setKind('h', Number(t.slice(1)) as ND.HLevel);
  };
  // V79 (Fehler V78 „Kästchen/Aufzählungspunkt fehlen beim Anlegen per Wischen“): Anmeldung im Layout-Effekt –
  // ein normaler useEffect lief je nach Browser erst nach dem requestAnimationFrame, mit dem das Pad die Vorlage
  // schickt; die Vorlage ging dann verloren
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = (e: Event) => fmtRef.current((e as CustomEvent<FmtTool>).detail);
    el.addEventListener(FMT_EVENT, on);
    return () => el.removeEventListener(FMT_EVENT, on);
  }, []);

  // V77: Sprachnotiz übernehmen – an der Schreibmarke (sonst am Ende), Leerzeichen und Satzanfang wie beim Sprechen
  const insRef = useRef<(d: InsertDetail) => void>(() => {});
  insRef.current = (d) => {
    const el = root.current!;
    const had = saved.current && el.contains(saved.current.startContainer);
    restore();
    const sel = document.getSelection();
    if (!sel) return;
    if (!had || !sel.rangeCount || !el.contains(sel.anchorNode)) {
      const bs = blockEls(el);
      const b = bs[bs.length - 1];
      const r = document.createRange();
      if (b) {
        r.selectNodeContents(b);
        r.collapse(false);
      } else r.setStart(el, el.childNodes.length);
      sel.removeAllRanges();
      sel.addRange(r);
    }
    const c = caretOf(el);
    const bel = c ? blockEls(el)[c.i] : null;
    let prev = '';
    if (bel && sel.rangeCount) {
      const r = document.createRange();
      r.selectNodeContents(bel);
      r.setEnd(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
      prev = clean(r.toString());
    }
    const joined = joinSpeech(prev, d.text);
    let piece = joined.slice(prev.replace(/\s+$/, '').length);
    if (/\s$/.test(prev)) piece = piece.replace(/^\s+/, '');
    if (!piece) return;
    remember();
    document.execCommand('insertText', false, piece);
    d.after = last.current ?? '';
  };
  // V77: „Als neue Notiz lösen“ – nur, wenn seither nichts geändert wurde
  const unRef = useRef<(d: UninsertDetail) => void>(() => {});
  unRef.current = (d) => {
    if ((last.current ?? '') !== d.after) return;
    undo(true);
    d.ok = true;
  };
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ins = (e: Event) => insRef.current((e as CustomEvent<InsertDetail>).detail);
    const un = (e: Event) => unRef.current((e as CustomEvent<UninsertDetail>).detail);
    el.addEventListener(INSERT_EVENT, ins);
    el.addEventListener(UNINSERT_EVENT, un);
    return () => {
      el.removeEventListener(INSERT_EVENT, ins);
      el.removeEventListener(UNINSERT_EVENT, un);
    };
  }, []);

  // ---------- V80 (F-215 B1–B4): Bilder im Text ----------

  /** Meldung am Ort (2 s, F-214/V79) – oben an der Stelle `top` im Textfeld */
  const tell = (text: string, top: number, after?: string) => {
    noticeT.stop();
    setNotice({ text, top, after });
    noticeT.arm(() => setNotice(null));
  };
  const topOf = (n: Element | null | undefined) => {
    const w = wrap.current;
    if (!w || !n) return 0;
    return Math.max(0, n.getBoundingClientRect().top - w.getBoundingClientRect().top);
  };

  /** Bild auswählen (Rahmen) bzw. Auswahl aufheben; die Schreibmarke bleibt im Textfeld (Tastatur geht weiter) */
  const pickPic = (f: HTMLElement | null) => {
    if (pickRef.current === f) return;
    pickRef.current?.classList.remove('is-picked');
    pickRef.current = f;
    if (!f) return;
    f.classList.add('is-picked');
    f.scrollIntoView({ block: 'nearest' });
    setSay(`${f.dataset.alt || NOTE_TEXT.imgAlt}: ${NOTE_TEXT.imgPicked}`);
  };

  /** Bild löschen – „Bild gelöscht · Rückgängig“ am Ort. Das Bild selbst bleibt im Speicher (Rückgängig, Abgleich),
   *  ohne Verweis räumt `sweepPics` es später weg. */
  const dropPic = (f: HTMLElement) => {
    const el = root.current!;
    const i = blockEls(el).indexOf(f);
    if (i < 0) return;
    const top = topOf(f);
    pickRef.current = null;
    remember();
    const { blocks } = read(el);
    blocks.splice(i, 1);
    if (!blocks.length) blocks.push({ k: 'p', text: '' });
    const j = Math.min(i, blocks.length - 1);
    // Schreibmarke an den Anfang des Blocks danach bzw. ans Ende des letzten
    el.focus({ preventScroll: true });
    apply(blocks, i < blocks.length ? { i: j, off: 0 } : { i: j, off: plainLen(blocks[j]) });
    setSay(NOTE_TEXT.imgRemoved);
    tell(NOTE_TEXT.imgRemoved, top, last.current ?? '');
  };

  /** Bilder einfügen: Bild-Block nach dem Block der Schreibmarke (leerer Absatz wird ersetzt, am Zeilenanfang davor),
   *  danach immer ein Absatz mit der Schreibmarke – Rückgängig wie jede Änderung */
  const insertPics = (refs: string[], at: Caret | null) => {
    const el = root.current!;
    remember();
    const { blocks } = read(el);
    if (!blocks.length) blocks.push({ k: 'p', text: '' });
    const end = { i: blocks.length - 1, off: plainLen(blocks[blocks.length - 1]) };
    const c = at && at.i >= 0 && at.i < blocks.length ? at : end;
    const b = blocks[c.i];
    const imgs: Block[] = refs.map((ref) => ({ k: 'img', text: '', ref }));
    let caret: Caret;
    if (b.k === 'p' && plainLen(b) === 0) {
      blocks.splice(c.i, 1, ...imgs);
      caret = { i: c.i + imgs.length, off: 0 };
    } else if (b.k !== 'img' && c.off === 0 && plainLen(b) > 0) {
      blocks.splice(c.i, 0, ...imgs);
      return finishInsert(blocks, { i: c.i + imgs.length, off: 0 }, refs.length);
    } else {
      blocks.splice(c.i + 1, 0, ...imgs);
      caret = { i: c.i + 1 + imgs.length, off: 0 };
    }
    const nx = blocks[caret.i];
    if (!nx || nx.k !== 'p' || plainLen(nx) > 0) blocks.splice(caret.i, 0, { k: 'p', text: '' });
    finishInsert(blocks, caret, refs.length);
  };
  const finishInsert = (blocks: Block[], caret: Caret, n: number) => {
    const el = root.current!;
    el.focus({ preventScroll: true });
    apply(blocks, caret);
    setSay(NOTE_TEXT.imgAdded(n));
    blockEls(el)[caret.i]?.scrollIntoView({ block: 'nearest' });
  };

  /** Dateien (Kamera, Auswahl, Zwischenablage, Ziehen) verkleinern (B3), speichern und einfügen */
  const addFiles = async (files: Blob[], at: Caret | null): Promise<number> => {
    const refs: string[] = [];
    for (const f of files.filter(isPic)) {
      const sm = await shrinkImage(f);
      if (!sm) continue;
      const id = newId();
      if (await putPic({ id, blob: sm.blob, mime: sm.mime, w: sm.w, h: sm.h, at: Date.now() })) refs.push(id);
    }
    const el = root.current;
    if (!el) return refs.length;
    if (!refs.length) {
      if (files.length) {
        setSay(NOTE_TEXT.imgFailed);
        tell(NOTE_TEXT.imgFailed, at ? topOf(blockEls(el)[at.i]) : 0);
      }
      return 0;
    }
    insertPics(refs, at);
    return refs.length;
  };
  picFns.current = { pick: pickPic, drop: dropPic, add: addFiles };

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = (e: Event) => {
      const d = (e as CustomEvent<ImgDetail>).detail;
      const had = document.activeElement === el || (saved.current && el.contains(saved.current.startContainer));
      d.done = picFns.current.add(d.files, had ? lastCaret.current : null);
    };
    el.addEventListener(IMG_EVENT, on);
    return () => el.removeEventListener(IMG_EVENT, on);
  }, []);

  /** Beschreibung (alt) eines Bildes ändern – aus der großen Ansicht */
  const setAlt = (ref: string, alt: string) => {
    const el = root.current;
    const f = el?.querySelector<HTMLElement>(`figure[data-ref="${CSS.escape(ref)}"]`);
    if (!el || !f) return;
    remember(true);
    f.dataset.alt = alt;
    const img = f.querySelector('img');
    if (img) img.alt = alt || NOTE_TEXT.imgAlt;
    emit(read(el).blocks);
  };
  const figOf = (ref: string | null) => (ref ? root.current?.querySelector<HTMLElement>(`figure[data-ref="${CSS.escape(ref)}"]`) ?? null : null);
  const openView = (f: HTMLElement) => {
    if (f.classList.contains('is-away') || !f.dataset.ref) return;
    pickPic(f);
    setView(f.dataset.ref);
  };
  const closeView = () => {
    const f = figOf(view);
    setView(null);
    // Fokus zurück: ins Textfeld, das Bild bleibt ausgewählt
    root.current?.focus({ preventScroll: true });
    if (f) {
      pickRef.current = null;
      pickPic(f);
    }
  };

  /** Pfeiltasten über ein ausgewähltes Bild hinweg: davor ans Ende, danach an den Anfang */
  const leavePic = (f: HTMLElement, back: boolean) => {
    const el = root.current!;
    const els = blockEls(el);
    const i = els.indexOf(f);
    const j = back ? i - 1 : i + 1;
    const t = els[j];
    if (!t) return false;
    pickPic(null);
    if (t.dataset.k === 'img') {
      pickPic(t);
      return true;
    }
    const b = readBlock(t);
    place(el, { i: j, off: back ? plainLen(b) : 0 });
    return true;
  };

  const onKeyDown = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;
    // V283 (F-268, V3): Enter oder Leertaste auf einem Verweis-Chip öffnet ihn
    const chip = (e.target as HTMLElement).closest?.<HTMLElement>('[data-ref]');
    if (chip && chip !== root.current && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      return openRef(chip);
    }
    // V309: offene Namensauswahl nach „@“ – Pfeile wählen, Enter/Tab übernimmt, Esc schließt (nur die Auswahl)
    if (atPick && !refPick) {
      const list = atHits();
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) {
        e.preventDefault();
        const n = list.length;
        return setAtPick({ ...atPick, sel: (atPick.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n });
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && !e.ctrlKey && !e.metaKey && list.length) {
        e.preventDefault();
        return chooseAt(list[Math.min(atPick.sel, list.length - 1)]);
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        atShut.current = `${atPick.i}:${atPick.start}`;
        return setAtPick(null);
      }
    }
    // V283 (V2): offene Auswahl nach „[[“ – Pfeile wählen, Enter/Tab übernimmt, Esc schließt (nur die Auswahl)
    if (refPick) {
      const list = refList();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!list.length) return;
        const n = list.length;
        return setRefPick({ ...refPick, sel: (refPick.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n });
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && list.length) {
        e.preventDefault();
        return chooseRef(list[Math.min(refPick.sel, list.length - 1)]);
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setSay(NOTE_TEXT.refPickClosed);
        return setRefPick(null);
      }
    }
    // V332 (Unterlisten): Tab/Umschalt+Tab in einer Liste rückt ein bzw. aus. Geht es nicht (erster Punkt, schon oben,
    // kein Listenpunkt), bleibt Tab beim Wechsel zum nächsten Bedienelement – die Tastatur kommt immer aus dem Feld heraus.
    if (e.key === 'Tab' && !pickRef.current && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const el = root.current!;
      const b = blockEls(el)[caretOf(el)?.i ?? -1];
      if (b && ND.isListy((b.dataset.k as ND.BlockKind) ?? 'p') && shift(e.shiftKey ? -1 : 1)) {
        e.preventDefault();
        return;
      }
    }
    const pk = pickRef.current;
    if (pk) {
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        return dropPic(pk);
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        return openView(pk);
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        pickPic(null);
        return setSay('');
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!leavePic(pk, e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
          // kein Text dahinter: Absatz anlegen (vor dem ersten bzw. nach dem letzten Bild)
          const el = root.current!;
          const i = blockEls(el).indexOf(pk);
          const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
          pickPic(null);
          remember();
          const { blocks } = read(el);
          blocks.splice(back ? i : i + 1, 0, { k: 'p', text: '' });
          apply(blocks, { i: back ? i : i + 1, off: 0 });
        }
        return;
      }
      if (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') return;
      pickPic(null);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      // V80: Pfeil links am Zeilenanfang nach einem Bild bzw. rechts am Zeilenende davor – Bild auswählen
      const el = root.current!;
      const sel = document.getSelection();
      const c = caretOf(el);
      if (c && sel?.isCollapsed) {
        const els = blockEls(el);
        const b = els[c.i];
        const left = e.key === 'ArrowLeft';
        const nb = els[left ? c.i - 1 : c.i + 1];
        if (b && nb?.dataset.k === 'img' && (left ? c.off === 0 : c.off === plainLen(readBlock(b)))) {
          e.preventDefault();
          return pickPic(nb);
        }
      }
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === 'Enter') {
      e.preventDefault();
      const c = caretOf(root.current!);
      if (!c) return;
      if (blockEls(root.current!)[c.i]?.dataset.k === 'task') toggleTask(c.i);
      else setKind('task');
      return;
    }
    if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) {
      e.preventDefault();
      return undo(e.key === 'z' && !e.shiftKey);
    }
    if (mod && (e.key === 'u' || e.key === 'U')) e.preventDefault();
  };

  const onClick = (e: RMouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    // V80 (B4): Bild antippen = groß
    const fig = t.closest<HTMLElement>('figure[data-k="img"]');
    if (fig && root.current?.contains(fig)) {
      e.preventDefault();
      return openView(fig);
    }
    pickPic(null);
    // V283 (F-268, V3): Klick auf einen Verweis öffnet ihn
    const chipHit = t.closest<HTMLElement>('[data-ref]');
    if (chipHit && root.current?.contains(chipHit)) {
      e.preventDefault();
      return openRef(chipHit);
    }
    if (t instanceof HTMLInputElement && t.type === 'checkbox') {
      // der Browser hat schon umgeschaltet – nur übernehmen
      remember();
      t.parentElement!.classList.toggle('is-done', t.checked);
      setSay(t.checked ? NOTE_TEXT.taskChecked : NOTE_TEXT.taskUnchecked);
      return emit(read(root.current!).blocks);
    }
    const a = t.closest('a');
    if (a && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      const h = ND.safeHref(a.getAttribute('href') ?? '');
      if (h) window.open(h, '_blank', 'noopener,noreferrer');
    }
  };

  // Leiste: Pfeiltasten wandern (ein Tab-Stopp), Knöpfe nehmen dem Text den Fokus nicht
  const tools = refs ? TOOLS : TOOLS.filter((t) => t.id !== 'ref');
  const onToolKey = (e: RKeyboardEvent<HTMLDivElement>) => {
    const n = tools.length;
    const go = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!go && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (tool + go + n) % n;
    setTool(i);
    (e.currentTarget.querySelectorAll('button')[i] as HTMLButtonElement | undefined)?.focus();
  };

  const pressed = (t: Tool) => (t === 'in' || t === 'out' ? undefined : t === 'bold' ? cur.bold : cur.k === t || (t === 'li' && cur.k === 'ol'));

  return (
    <div className="nedit-wrap" ref={wrap}>
      <div className="nedit__tools" role="toolbar" aria-label={NOTE_TEXT.toolbar} onKeyDown={onToolKey}>
        {tools.map((t, i) => (
          <button
            key={t.id}
            type="button"
            tabIndex={i === tool ? 0 : -1}
            aria-pressed={pressed(t.id)}
            title={t.keys ? `${t.label} (${t.keys})` : t.label}
            aria-keyshortcuts={t.id === 'bold' ? 'Control+B Meta+B' : t.id === 'task' ? 'Control+Enter Meta+Enter' : t.id === 'in' ? 'Tab' : t.id === 'out' ? 'Shift+Tab' : undefined}
            aria-disabled={(t.id === 'in' || t.id === 'out') && !(cur.k && ND.isListy(cur.k)) ? true : undefined}
            aria-haspopup={t.id === 'ref' ? 'listbox' : undefined}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => run(t.id)}
            onKeyDown={
              t.id === 'h'
                ? (e) => {
                    // V74: Pfeil hoch/runter am Knopf dreht das Rad (links/rechts wandern weiter durch die Leiste)
                    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                    e.preventDefault();
                    // Stufe direkt aus der Zeile lesen (der Zustand der Leiste hinkt nach dem Umbau der Zeile kurz hinterher)
                    turnLevel(Math.max(0, Math.min(5, (levelHere() || hLevel) - 1 + (e.key === 'ArrowDown' ? 1 : -1))));
                    e.currentTarget.focus();
                  }
                : undefined
            }
            aria-label={t.id === 'h' ? `${H_LABELS[shownLevel - 1]} – ${NOTE_TEXT.hHint}` : undefined}
            className={t.id === 'h' ? 'nedit__hbtn' : undefined}
          >
            {/* V75 (Wunsch Enrico): der Knopf „Überschrift“ IST das Rad – ohne Symbol, „Überschrift H1–H6“ auf dem Rad;
                wischen/scrollen stellt die Stufe ein, Tippen schaltet an/aus */}
            {t.id === 'h' ? (
              <span className="nedit__hwheel" onPointerDown={(e) => e.preventDefault()}>
                <Wheel label={NOTE_TEXT.hLevel} value={shownLevel - 1} count={6} big={1} wrap={false} labels={H_LABELS} row={20} height={28} passive noPick onChange={turnLevel} onEnter={() => run('h')} />
              </span>
            ) : (
              <>
                <Icon name={t.icon} size={15} /> <span>{t.label}</span>
              </>
            )}
          </button>
        ))}
      </div>
      <div
        ref={root}
        className={`nedit${empty ? ' is-empty' : ''}`}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        aria-describedby={`${uid}-hint`}
        aria-controls={refPick ? `${uid}-refs` : atPick ? `${uid}-at` : undefined}
        aria-activedescendant={refPick ? `${uid}-ref-${refPick.sel}` : atPick ? `${uid}-at-${atPick.sel}` : undefined}
        data-ph={NOTE_TEXT.placeholder}
        spellCheck
        onInput={onInput}
        onKeyDown={onKeyDown}
        onClick={onClick}
      />
      {atPick && !refPick && atHits().length > 0 && (
        <div className="kcm__suggest nedit__at" style={{ top: atPick.top, left: atPick.left }} onPointerDown={(e) => e.preventDefault()}>
          <ul id={`${uid}-at`} role="listbox" aria-label={COMMENT_TEXT.suggest}>
            {atHits().map((p, i) => (
              <li key={p.id} id={`${uid}-at-${i}`} role="option" aria-selected={i === atPick.sel} className={i === atPick.sel ? 'is-sel' : undefined} onMouseDown={(e) => (e.preventDefault(), chooseAt(p))} onMouseEnter={() => setAtPick({ ...atPick, sel: i })}>
                <PersonBadge person={p} size={18} /> <span>{p.name}</span>
              </li>
            ))}
          </ul>
          <p className="kcm__suggest-keys" aria-hidden="true">{COMMENT_TEXT.suggestKeys}</p>
          <span className="sr-only" role="status" aria-live="polite">{COMMENT_TEXT.suggestCount(atHits().length)}</span>
        </div>
      )}
      {refPick && <RefPickList id={`${uid}-refs`} boxRef={refBox} top={refPick.top} left={refPick.left} sel={refPick.sel} q={refPick.q} host={refs} list={refList()} onPick={chooseRef} onHover={(i) => setRefPick({ ...refPick, sel: i })} />}
      {notice && (
        <div className="nedit__notice" role="status" style={{ top: notice.top }}>
          {notice.text}
          {notice.after !== undefined && (
            <button
              type="button"
              className="audio__undo"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                noticeT.stop();
                setNotice(null);
                if ((last.current ?? '') === notice.after) {
                  undo(true);
                  setSay(NOTE_TEXT.imgBack);
                }
              }}
            >
              {NOTE_TEXT.imgUndo}
            </button>
          )}
        </div>
      )}
      {view && root.current && (
        <PicView
          picRef={view}
          alt={figOf(view)?.dataset.alt ?? ''}
          host={root.current.closest<HTMLElement>('.pad')}
          onAlt={(a) => setAlt(view, a)}
          onClose={closeView}
          onDelete={() => {
            const f = figOf(view);
            setView(null);
            root.current?.focus({ preventScroll: true });
            if (f) dropPic(f);
          }}
        />
      )}
      {/* V74 (Wunsch Enrico): Hinweis nicht mehr sichtbar unter dem Textfeld – bleibt für Bildschirmleser */}
      <p className="sr-only" id={`${uid}-hint`}>
        {NOTE_TEXT.editHint}
      </p>
      <span className="sr-only" role="status" aria-live="polite">
        {say}
      </span>
    </div>
  );
}

/** V283 (F-268, V2/V5/V6): Auswahl am Ort nach „[[“ – Notizen und Dokumente getrennt, „Neue Notiz … anlegen“ zuletzt. */
function RefPickList(p: {
  id: string;
  boxRef: RefObject<HTMLDivElement>;
  top: number;
  left: number;
  sel: number;
  q: string;
  host?: RefHost;
  list: (RefItem | { kind: 'new'; id: ''; title: string })[];
  onPick: (it: RefItem | { kind: 'new'; id: ''; title: string }) => void;
  onHover: (i: number) => void;
}) {
  const head = (kind: string) => (kind === 'note' ? NOTE_TEXT.refNotes : kind === 'doc' ? NOTE_TEXT.refDocs : '');
  useEffect(() => {
    p.boxRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [p.sel, p.boxRef]);
  return (
    <div ref={p.boxRef} className="nref-pick" id={p.id} role="listbox" aria-label={NOTE_TEXT.refPick} style={{ top: p.top, left: p.left }} onPointerDown={(e) => e.preventDefault()}>
      <div className="nref-pick__hint" aria-hidden="true">{NOTE_TEXT.refPickHint}</div>
      {!p.list.length && <div className="nref-pick__none" role="option" aria-disabled="true" aria-selected="false" id={`${p.id.replace(/-refs$/, '')}-ref-0`}>{p.host?.create ? NOTE_TEXT.refNoneType : NOTE_TEXT.refNone}</div>}
      {p.list.map((it, i) => (
        <Fragment key={`${it.kind}:${it.id}:${i}`}>
          {(i === 0 || p.list[i - 1].kind !== it.kind) && it.kind !== 'new' && (
            <div className="nref-pick__head" role="presentation">
              {head(it.kind)}
            </div>
          )}
          <div
            id={`${p.id.replace(/-refs$/, '')}-ref-${i}`}
            role="option"
            aria-selected={i === p.sel}
            className={`nref-pick__item${it.kind === 'new' ? ' is-new' : ''}${i === p.sel ? ' is-sel' : ''}`}
            onPointerEnter={() => p.onHover(i)}
            onClick={() => p.onPick(it)}
          >
            <Icon name={it.kind === 'doc' ? 'doc' : it.kind === 'new' ? 'plus' : 'note'} size={12} className="icon icon--inline" />
            <span>{it.kind === 'new' ? NOTE_TEXT.refNew(it.title) : it.title}</span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
