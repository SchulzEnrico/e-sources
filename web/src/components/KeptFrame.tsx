/**
 * F-207 Stufe 2 (V202, Doc V202 M1 Option C): Seite der Main Stage „auf allen Desks“ lädt beim Desk-Wechsel nicht neu.
 *
 * Ein Desk-Wechsel baut den Desk frisch auf (DeskApp mit key = Desk) – jedes iframe darin würde neu laden, und ein
 * iframe, das im DOM umgehängt wird, lädt ebenfalls neu. Darum liegen die iframes der Stage in einer festen Ablage am
 * Ende von <body>, die nie umgehängt wird. Im Portal steht nur ein Platzhalter; die Ablage legt das iframe genau darüber
 * (fixed, je Bild nachgeführt). Verschwindet der Platzhalter (Desk-Wechsel), wird das iframe nur versteckt und vom
 * nächsten Platzhalter mit demselben Schlüssel übernommen – Anmeldung, Scrollstand und laufende Videos bleiben.
 * Holt sich niemand das iframe binnen KEEP_MS zurück (Stage nicht mehr auf allen Desks), wird es entfernt.
 */
import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { clearPaper, keepPaper, readPaper } from '../workspace/framePaper';
import { type Page, closePage, openPage } from '../workspace/webPage';

const KEEP_MS = 60_000;

interface Kept {
  box: HTMLDivElement;
  /** eigene Seite im iframe – oder in der Desktop-App eine fremde als eigener kleiner Browser (A479) */
  frame: HTMLIFrameElement | null;
  page: Page | null;
  /** Schlüssel der fremden Seite */
  web: string;
  url: string;
  gen: number;
  owner: HTMLElement | null;
  drop: number;
  onLoad?: () => void;
}

const kept = new Map<string, Kept>();
let holder: HTMLDivElement | null = null;
let raf = 0;

function holderEl(): HTMLDivElement {
  if (holder && holder.isConnected) return holder;
  holder = document.createElement('div');
  holder.className = 'keptframes';
  holder.setAttribute('data-kept', '');
  document.body.appendChild(holder);
  return holder;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, webview, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/**
 * V203 (Tab-Brücke, Offen V202): Die Seite liegt in der Ablage am Ende von <body> – in der Tab-Reihenfolge stünde sie
 * sonst zuletzt. Der Platzhalter ist fokussierbar und reicht den Fokus an die Seite weiter; Wächter vor und hinter der
 * Seite geben Tab bzw. Umschalt+Tab an das nächste bzw. vorige Element neben dem Platzhalter im Desk weiter.
 */
function focusBeside(owner: HTMLElement | null, dir: 1 | -1) {
  if (!owner) return;
  const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (e) => !e.closest('.keptframes') && (e === owner || (visible(e) && !e.closest('[inert]'))),
  );
  const i = all.indexOf(owner);
  const next = dir === 1 ? all.slice(i + 1).find((e) => !owner.contains(e)) : all.slice(0, Math.max(0, i)).reverse()[0];
  next?.focus({ preventScroll: false });
}

const visible = (el: HTMLElement): boolean => {
  if (!el.isConnected) return false;
  const f = (el as HTMLElement & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
  if (f && !f.call(el, { visibilityProperty: true, opacityProperty: true })) return false;
  // nur die Vorfahren des Platzhalters zählen
  if (el.hidden || el.parentElement?.closest('[hidden], [aria-hidden="true"], .is-back')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
};

/** Ein `<webview>` verträgt kein `display: none` (Lehre 400), es wird nur unsichtbar. */
function hide(k: Kept) {
  if (k.page) k.box.style.visibility = 'hidden';
  else k.box.style.display = 'none';
}
function drop(id: string, k: Kept) {
  if (k.page) closePage(k.web, k.page);
  k.box.remove();
  if (kept.get(id) === k) kept.delete(id);
}

/** Je Bild: Lage der Platzhalter übernehmen; beim Ziehen (`.gesture`) schluckt die Seite keine Maus. */
function follow() {
  raf = 0;
  const gesture = !!document.querySelector('.gesture');
  let any = false;
  for (const k of kept.values()) {
    const o = k.owner;
    if (!o) {
      hide(k);
      continue;
    }
    any = true;
    if (!visible(o)) {
      hide(k);
      continue;
    }
    const r = o.getBoundingClientRect();
    const s = k.box.style;
    s.display = 'block';
    s.visibility = '';
    s.left = `${r.left}px`;
    s.top = `${r.top}px`;
    s.width = `${r.width}px`;
    s.height = `${r.height}px`;
    s.pointerEvents = gesture ? 'none' : 'auto';
  }
  if (any) raf = requestAnimationFrame(follow);
}
const kick = () => {
  if (!raf) raf = requestAnimationFrame(follow);
};

export interface KeptFrameProps {
  /** Schlüssel über alle Desks gleich (Portal-Id + Tab-Id). */
  id: string;
  src: string;
  /** Zählt bei „Neu laden“ hoch – dann wird das iframe neu angelegt. */
  gen: number;
  title: string;
  hidden?: boolean;
  style?: CSSProperties;
  onLoad?: () => void;
  referrerPolicy?: string;
  allow?: string;
  sandbox?: string;
  /** A479: Schlüssel, wenn die Seite in der Desktop-App ein eigener kleiner Browser ist */
  web?: string;
  onTab?: (url: string) => void;
}

/** Nur für Tests und Aufräumen: Ablage leeren. */
export function dropKeptFrames() {
  for (const [id, k] of [...kept]) drop(id, k);
}

/** Anzahl der gehaltenen Seiten (für Tests/Prüfung im Browser). */
export const keptCount = () => kept.size;

/** V210 (F-200 Untersuchen): das iframe einer festen Seite (Schlüssel wie `id` des Platzhalters). */
export const keptFrameOf = (id: string): HTMLIFrameElement | null => kept.get(id)?.box.querySelector('iframe') ?? null;

export function KeptFrame(p: KeptFrameProps) {
  const slot = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = slot.current;
    if (!el) return;
    let k = kept.get(p.id);
    if (k && (k.gen !== p.gen || k.web !== (p.web ?? ''))) {
      drop(p.id, k);
      k = undefined;
    }
    if (!k) {
      const box = document.createElement('div');
      box.className = 'keptframe';
      const page = p.web ? openPage(p.web, p.src) : null;
      const frame = page ? null : document.createElement('iframe');
      if (frame) {
        frame.className = 'win__frame';
        if (p.referrerPolicy) frame.referrerPolicy = p.referrerPolicy as ReferrerPolicy;
        if (p.allow) frame.allow = p.allow;
        frame.allowFullscreen = true;
        if (p.sandbox) frame.setAttribute('sandbox', p.sandbox);
        frame.src = p.src;
      }
      const edge = (dir: 1 | -1) => {
        const e = document.createElement('span');
        e.className = 'keptframe__edge';
        e.tabIndex = 0;
        e.addEventListener('focus', () => focusBeside(kept.get(p.id)?.owner ?? null, dir));
        return e;
      };
      box.append(edge(-1), page?.box ?? frame!, edge(1));
      holderEl().appendChild(box);
      k = { box, frame, page, web: p.web ?? '', url: p.src, gen: p.gen, owner: null, drop: 0 };
      frame?.addEventListener('load', () => {
        readPaper(frame);
        kept.get(p.id)?.onLoad?.();
      });
      kept.set(p.id, k);
    }
    window.clearTimeout(k.drop);
    k.owner = el;
    kick();
    const mine = k;
    return () => {
      if (mine.owner !== el) return;
      mine.owner = null;
      hide(mine);
      mine.drop = window.setTimeout(() => {
        if (mine.owner) return;
        drop(p.id, mine);
      }, KEEP_MS);
    };
  }, [p.id, p.gen, p.web]); // eslint-disable-line react-hooks/exhaustive-deps

  // Adresse, Titel, Zoom und Sichtbarkeit nachziehen, ohne neu anzulegen
  useLayoutEffect(() => {
    const k = kept.get(p.id);
    if (!k) return;
    k.onLoad = p.onLoad;
    if (k.page) k.page.onTab = p.onTab;
    if (k.frame && k.url !== p.src) {
      k.url = p.src;
      clearPaper(k.frame);
      k.frame.src = p.src;
    }
    // A473: nicht `title` – der Tooltip bliebe über Reitern und Leiste stehen, solange die Maus in der Seite ist
    (k.page?.view ?? k.frame!).setAttribute('aria-label', p.title);
    const face = k.page?.box ?? k.frame!;
    face.hidden = !!p.hidden;
    const st = face.style;
    st.cssText = '';
    for (const [key, v] of Object.entries(p.style ?? {})) {
      if (v === undefined || v === null) continue;
      const prop = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      st.setProperty(prop, typeof v === 'number' && !/^(opacity|z-index|flex|scale)/.test(prop) ? `${v}px` : String(v));
    }
    if (k.frame) keepPaper(k.frame); // A474: Farbe der Seite hinter dem Rollbalken
    kick();
  });

  // Tab-Brücke: Fokus auf dem Platzhalter geht in die Seite (sie liegt in der Ablage genau darüber)
  return (
    <div
      ref={slot}
      className="keptslot"
      hidden={p.hidden}
      tabIndex={p.hidden ? -1 : 0}
      role="group"
      aria-label={p.title}
      onFocus={(e) => {
        if (e.target !== e.currentTarget) return;
        const k = kept.get(p.id);
        (k?.page?.view ?? k?.frame)?.focus();
      }}
    />
  );
}
