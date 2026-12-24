/**
 * F-228 (V111, Enrico: „Es sollte einfach immer wie die gewohnte Kopfleiste aussehen, kein anderer Aufbau. Und die
 * echte Kopfleiste muss dann natürlich optisch clean sein, Schließen vielleicht noch sichtbar“ · „Verschieben des
 * Elements sollte auch immer sichtbar bleiben, wie das X“ · „auch für Tabs und Stacks“ · „auf kleinen Geräten …
 * wandern die Elemente in eine vertikale Position: links oben, rechts unten, in gleicher Reihenfolge“).
 *
 * Ein Bauteil für alle Leisten (NF-08): `useOverflow(ref)` hängt sich an eine vorhandene Leiste. Passt sie nicht mehr
 * in ihre Breite, wird sie „knapp“: sichtbar bleiben nur Kinder mit `data-ovf-keep` (Verschieben, Schließen, aktiver
 * Reiter) und der Knopf „»“. Hover auf „»“ (250 ms), Klick, Enter, Pfeil runter oder Antippen öffnen die Leiste
 * **schwebend in voller Breite** – dieselben Elemente (kein Nachbau, kein Neu-Anlegen, offene Menüs und Räder bleiben),
 * gleiche Reihenfolge, gleiches Aussehen. Reicht der Bildschirm nicht, steht sie senkrecht. Esc schließt, Fokus zurück
 * auf „»“; Wegfahren schließt nach 400 ms, außer Fokus oder ein offenes Menü liegt darin.
 *
 * Messen: Die Leiste wird kurz mit allen Kindern in voller Breite gemessen (Klasse `ovf-measure`, vor dem Zeichnen).
 * Kinder mit `data-ovf-min` zählen dabei nur mit ihrer Mindestbreite (z. B. die Reiter, die selbst überlaufen).
 */
import { ESC_FIELD, OVF_HOLD, escForLoose, ovfFirst, ovfMayClose, ovfMoved } from '../workspace/escLayer';
import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { OVERFLOW_TEXT as T } from '../workspace/terms';
import { Icon } from './Icon';
import { shortLabel } from '../workspace/ovfLabel';
import { focusQuiet } from './Tooltip';

const OPEN_MS = 250;
const CLOSE_MS = 400;
const EDGE = 8;

/** A462: Knöpfe, die Pad bzw. Portal schließen – nie das erste Ziel beim Öffnen mit der Tastatur */
const CLOSES = '.pad__close[data-ovf-keep], .win__close';
const shown = (x: HTMLElement) => x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
/** A462: Wer Enter gedrückt hält, öffnet die Leiste nur – die Wiederholungen lösen nicht noch den Knopf aus, auf dem der Fokus landet. */
function holdOff(): void {
  const again = (e: KeyboardEvent) => {
    if (e.repeat) (e.preventDefault(), e.stopPropagation());
    else end();
  };
  const end = () => {
    window.removeEventListener('keydown', again, true);
    window.removeEventListener('keyup', end, true);
  };
  window.addEventListener('keydown', again, true);
  window.addEventListener('keyup', end, true);
}

export interface OverflowState {
  /** Klassen für die Leiste */
  cls: string;
  /** Knopf „»“ – an die Stelle setzen, ab der Elemente verschwinden (meist vor Schließen) */
  knob: ReactNode;
  tight: boolean;
  open: boolean;
}

/** Deckende Farbe dessen, was sonst hinter der Leiste liegt: eigene Hintergrundfarbe über die der Vorfahren gemischt. */
function underOf(el: HTMLElement): string {
  const parse = (c: string): [number, number, number, number] | null => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
  };
  const layers: [number, number, number, number][] = [];
  for (let a: HTMLElement | null = el; a; a = a.parentElement) {
    const c = parse(getComputedStyle(a).backgroundColor);
    if (c && c[3] > 0) layers.push(c);
    if (c && c[3] >= 0.99) break;
  }
  let out: [number, number, number] = [19, 19, 23];
  for (const [r, g, b, al] of layers.reverse()) out = [r * al + out[0] * (1 - al), g * al + out[1] * (1 - al), b * al + out[2] * (1 - al)];
  return `rgb(${out.map((x) => Math.round(x)).join(', ')})`;
}

/** V112 F-228 Stufe 2: Touren – Leisten im Überlauf, die `el` verdecken (innen nach außen). */
export function ovfBarsOf(el: Element | null): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let a = el?.parentElement ?? null; a; a = a.parentElement) if (a.classList.contains('is-ovf-tight')) out.push(a);
  return out;
}
/** Klappt die Leisten auf, in denen `el` gerade im Überlauf steckt (äußere zuerst); gibt zurück, ob etwas aufging. */
export function ovfReveal(el: Element | null): boolean {
  // auch schon offene Leisten: der vorige Tour-Schritt schließt sie gleich davor wieder (beides landet im selben Zug)
  const bars = ovfBarsOf(el);
  for (const b of bars.reverse()) b.dispatchEvent(new CustomEvent('ovf:reveal'));
  return bars.length > 0;
}
/**
 * V278 (F-267, allgemeine Regel „Was eine Aktion öffnet, ist sichtbar“): Fokus auf `el` – steckt es in einer
 * zugeklappten Leiste (z. B. das Namensfeld eines Reiters im schmalen Pad nach ⋮ › „Sheet umbenennen …“), klappt
 * die Leiste zuerst auf. Vorher entstand das Feld unsichtbar, nahm keinen Fokus, und die Fokus-Wache setzte ihn auf ⋮.
 */
export function revealFocus(el: HTMLElement | null, opts?: FocusOptions, onlyHidden = false): void {
  if (!el) return;
  const seen = () => el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  if (seen() && (onlyHidden || !ovfBarsOf(el).length)) return el.focus(opts);
  ovfReveal(el);
  let n = 0;
  const go = () => {
    if (!el.isConnected) return;
    if (seen() || ++n > 20) return el.focus(opts);
    requestAnimationFrame(go);
  };
  queueMicrotask(go);
}
/**
 * V279 (F-267, Regel „Was eine Aktion öffnet, ist sichtbar“ – jetzt für jeden Fokus in Leisten): Fokus auf `el`;
 * nur wenn es gerade im Überlauf einer knappen Leiste verborgen ist (Reiter, Kopf- oder Werkzeugleiste), klappt die
 * Leiste dafür auf. Sichtbare Ziele (z. B. der aktive Reiter, der in der knappen Leiste stehen bleibt) bekommen den
 * Fokus wie bisher, ohne dass etwas aufklappt. Für alle Stellen, die nach einer Aktion Fokus in eine Leiste setzen.
 */
export function focusShown(el: HTMLElement | null | undefined, opts?: FocusOptions): void {
  revealFocus(el ?? null, opts, true);
}
/** Schließt die Leisten wieder, die für `el` aufgeklappt wurden. */
export function ovfConceal(el: Element | null): void {
  for (const b of ovfBarsOf(el)) b.dispatchEvent(new CustomEvent('ovf:conceal'));
}

/** V172: das Element, das im senkrecht offenen Überlauf sein Wort bekommt – der Knopf selbst oder der erste Knopf darin. */
export function labelTarget(k: HTMLElement): HTMLElement | null {
  if (k.matches('button, [role="button"], [role="radiogroup"], [aria-label]')) return k;
  return k.querySelector<HTMLElement>('button[aria-label], button[title], [role="button"][aria-label], [aria-label]');
}

function labelText(t: HTMLElement, k: HTMLElement): string {
  return shortLabel(t.getAttribute('aria-label') || t.getAttribute('title') || k.getAttribute('aria-label') || k.getAttribute('title'));
}

export function useOverflow(ref: RefObject<HTMLElement | null>, opts: { label: string; keepActive?: boolean; keep?: string; off?: boolean; /** Reiter: offen als Liste nach unten (Enrico: „Am besten nach unten“) */ drop?: boolean; /** knapp erzwingen (z. B. Reiter in einer schwebenden Kopfleiste) */ forceTight?: boolean; /** V158: knapp heißt nicht „alles weg“ – vorn bleibt, was passt (Kopfleiste) */ fill?: boolean; /** A489: mit `fill` – was zuerst stehen bleibt, unabhängig von der Reihenfolge (Portal-Kopf) */ first?: readonly string[] }): OverflowState {
  const [tight, setTight] = useState(false);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(0);
  const [vertical, setVertical] = useState(false);
  const knobRef = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  /** nach Esc bzw. Klick-Schließen: Hover öffnet erst wieder, wenn der Zeiger „»“ einmal verlassen hat */
  const noHover = useRef(false);
  const ph = useRef<HTMLDivElement | null>(null);
  /** A476: Klassen, die die offene Leiste an ihre Vorfahren hängt */
  const marked = useRef<[HTMLElement, string[]][]>([]);
  const need = useRef(0);
  /** A460: Knopf, der den Fokus hatte, als die Leiste zuklappte – bekommt ihn zurück, sobald wieder alles hineinpasst */
  const backTo = useRef<HTMLElement | null>(null);
  /** V112: tatsächlich gebrauchte Breite, wenn der Inhalt schon einmal übergelaufen ist (gilt bis zur nächsten Inhaltsänderung) */
  const spillNeed = useRef(0);
  /** Lage und Maße in der Leiste, bevor sie schwebt */
  const before = useRef<{ r: DOMRect; flex: string; margin: string; knob?: number; under?: string } | null>(null);

  // aktive Reiter (Tabs) bleiben sichtbar
  const markActive = (el: HTMLElement) => {
    // V253 (allgemeine Regel): Übernehmen in die andere Seite (`data-xfer`, F-260) bleibt in jeder knappen Leiste sichtbar
    const keep = opts.keep ? `${opts.keep}, [data-xfer]` : '[data-xfer]';
    for (const c of Array.from(el.children) as HTMLElement[]) if (c.matches(keep)) c.setAttribute('data-ovf-keep', '');
    if (!opts.keepActive) return;
    for (const c of Array.from(el.children) as HTMLElement[]) {
      // nur Reiter umschalten – feste Elemente (z. B. „+ Tab“) behalten ihr data-ovf-keep
      if (c.classList.contains('ovf__knob') || !(c.matches('[role="tab"]') || c.querySelector('[role="tab"]'))) continue;
      const on = c.matches('.is-on, [aria-selected="true"]') || !!c.querySelector('.is-on, [aria-selected="true"]');
      if (on) c.setAttribute('data-ovf-keep', '');
      else c.removeAttribute('data-ovf-keep');
    }
  };

  const measure = () => {
    const el = ref.current;
    if (!el || opts.off) return;
    markActive(el);
    const had = el.className;
    // V112 (Enrico: „Es läuft immer noch etwas übereinander“ – angeschnittener Reiter im Pad-Kopf): ragt der Inhalt
    // im jetzigen Zustand tatsächlich über den Rand, ist die Leiste knapp – egal, was die Messung unten sagt
    const spill = !el.classList.contains('is-ovf-tight') && el.scrollWidth > el.clientWidth + 1;
    if (spill) spillNeed.current = Math.max(spillNeed.current, el.scrollWidth + (el.getBoundingClientRect().width - el.clientWidth));
    el.classList.remove('is-ovf-tight', 'is-ovf-open', 'is-ovf-vertical');
    el.classList.add('ovf-measure');
    need.current = Math.ceil(el.getBoundingClientRect().width);
    // V158 (Enrico: „Bedienelemente in der Kopfleiste dauerhaft eingeklappt“): Breiten der Kinder für „fill“
    const isKid = (c: HTMLElement) => !c.classList.contains('ovf__knob') && !c.classList.contains('sr-only') && !c.classList.contains('ovf-ph') && !c.hidden && c.getAttribute('aria-hidden') !== 'true';
    const all = (Array.from(el.children) as HTMLElement[]).filter(isKid);
    for (const c of all) c.removeAttribute('data-ovf-out');
    // A492 (Enrico 24.12. 10:36 „dass der + Button umbricht“): der Außenabstand zählt mit, sonst fehlten beim „+“ 14 px
    const outer = (c: HTMLElement) => { const m = getComputedStyle(c); return c.getBoundingClientRect().width + (parseFloat(m.marginLeft) || 0) + (parseFloat(m.marginRight) || 0); };
    const widths = opts.fill ? all.map(outer) : [];
    const gap = opts.fill ? parseFloat(getComputedStyle(el).columnGap) || 0 : 0;
    el.className = had;
    const box = ph.current ?? el;
    const avail = Math.floor(box.getBoundingClientRect().width);
    const t = !!opts.forceTight || spill || need.current > avail + 1 || spillNeed.current > avail + 1;
    setTight(t);
    if (!t) setOpen(false);
    const kids = (Array.from(el.children) as HTMLElement[]).filter((c) => !c.hasAttribute('data-ovf-keep') && !c.classList.contains('ovf__knob') && !c.classList.contains('sr-only') && !c.classList.contains('ovf-ph') && !c.hidden && c.getAttribute('aria-hidden') !== 'true' && c.tagName !== 'INPUT');
    if (opts.fill && opts.first && t) {
      // A489 (Enrico 24.12. 08:42 „erst das Menü öffnen … Das sind zu viele Klicks“): Es verschwindet nur, was wirklich nicht
      // passt; in dieser Rangfolge bleibt es stehen. Feste Teile mit `data-ovf-base` zählen mit ihrer kleinsten Breite.
      const first = opts.first;
      const rank = (c: HTMLElement) => { const i = first.findIndex((q) => c.matches(q)); return i < 0 ? first.length : i; };
      const fix = (c: HTMLElement) => c.hasAttribute('data-ovf-keep');
      // feste Teile, die sich schmal machen können: Leiste ohne ihre beweglichen Knöpfe, Knopf ohne sein Wort
      const slim = (c: HTMLElement) => fix(c) && (c.classList.contains('kbar') || !!c.dataset.ovfSlimw);
      const small = (c: HTMLElement) => Number(c.dataset.ovfSlimw) || 30;
      let used = 56 + parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(getComputedStyle(el).paddingRight);
      all.forEach((c, i) => {
        if (fix(c)) used += (slim(c) ? small(c) : Math.min(widths[i], Number(c.dataset.ovfBase) || widths[i])) + gap;
        c.removeAttribute('data-ovf-slim');
      });
      let out = 0;
      all.map((c, i) => ({ c, w: widths[i], i })).filter((x) => !fix(x.c) || slim(x.c)).sort((a, b) => rank(a.c) - rank(b.c) || a.i - b.i).forEach(({ c, w }) => {
        const add = slim(c) ? w - small(c) : w + gap;
        if (used + add <= avail) return void (used += add);
        c.setAttribute(slim(c) ? 'data-ovf-slim' : 'data-ovf-out', '');
        if (c.dataset.ovfSlimw) return;
        out += c.classList.contains('kbar') ? Array.from(c.children).filter((x) => !x.hasAttribute('data-ovf-keep')).length : 1;
      });
      setHidden(out);
      return;
    }
    if (opts.fill && t) {
      // vorn bleibt, was passt – Reihenfolge bleibt; „»“ (≈ 56 px) und die festen Elemente haben Vorrang
      const room = avail - 56;
      let used = all.reduce((a, c, i) => a + (c.hasAttribute('data-ovf-keep') ? widths[i] + gap : 0), 0);
      let full = false;
      let out = 0;
      all.forEach((c, i) => {
        if (c.hasAttribute('data-ovf-keep') || c.tagName === 'INPUT') return;
        if (!full && used + widths[i] + gap <= room) used += widths[i] + gap;
        else {
          full = true;
          c.setAttribute('data-ovf-out', '');
          out++;
        }
      });
      setHidden(out);
      return;
    }
    // A476: Eine Knopfleiste (`kbar`) zählt mit jedem Knopf, der gerade verborgen ist – auch wenn sie selbst stehen bleibt
    const barBtns = (c: Element) => Array.from(c.children).filter((x) => !x.hasAttribute('data-ovf-keep')).length;
    const inBars = Array.from(el.children).reduce((n, c) => n + (c.classList.contains('kbar') ? barBtns(c) : 0), 0);
    setHidden(t ? kids.filter((c) => !c.classList.contains('kbar')).length + inBars : 0);
  };

  // Messen bei Größe und Inhalt; vor dem Zeichnen, damit nichts springt
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || opts.off) return;
    let raf = 0;
    const later = () => (cancelAnimationFrame(raf), (raf = requestAnimationFrame(measure)));
    measure();
    const ro = new ResizeObserver(later);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);
    // V131 (Enrico: „flackert wie verrückt“): Änderungen am Knopf „»“ selbst (Zähler) zählen nicht als neuer Inhalt –
    // sonst löst der Zähler eine Messung aus, die vergessene Überlauf-Breite kippt die Leiste zurück, der Zähler
    // ändert sich wieder … (Endlosschleife an der Kante zwischen „passt“ und „passt nicht“)
    const mine = (n: Node) => !!(n instanceof Element ? n : n.parentElement)?.closest('.ovf__knob, .ovf-ph');
    const mo = new MutationObserver((list) => {
      if (list.every((m) => mine(m.target))) return;
      spillNeed.current = 0;
      later();
    });
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', later);
    return () => (ro.disconnect(), mo.disconnect(), window.removeEventListener('resize', later), cancelAnimationFrame(raf));
  }, [opts.off, opts.forceTight]); // eslint-disable-line react-hooks/exhaustive-deps

  // Schwebend: Platzhalter hält die Lücke, die Leiste liegt fest über allem
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!open || !tight) {
      if (vertical) setVertical(false);
      el.style.removeProperty('--ovf-x');
      el.style.removeProperty('--ovf-y');
      el.style.removeProperty('--ovf-under');
      ph.current?.remove();
      ph.current = null;
      return;
    }
    const b = before.current;
    if (!b) return;
    const r = b.r;
    const p = document.createElement('div');
    p.className = 'ovf-ph';
    p.setAttribute('aria-hidden', 'true');
    p.style.cssText = `width:${r.width}px;height:${r.height}px;flex:${b.flex};margin:${b.margin};`;
    el.before(p);
    ph.current = p;
    // Vorfahren mit container-type/contain werden sonst zum Bezugsrahmen und schneiden die schwebende Leiste ab –
    // solange sie schwebt, heben wir das auf (Container-Abfragen gelten dann kurz nicht; die Leiste zeigt ohnehin alles)
    const lifted: HTMLElement[] = [];
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a);
      // V131 (Enrico, Bildschirmaufnahme: Leiste des rechten Pads rutschte teils hinter das mittlere Pad): jeder
      // positionierte Vorfahr wird angehoben – nicht nur die, die schon eine Ebene (z-index) haben; so liegt die ganze
      // Kette bis zur Seite über den Nachbarn, egal welche Ebene sie sonst haben
      const ctx = c.position !== 'static';
      if (c.containerType !== 'normal' || (c.contain && c.contain !== 'none') || ctx) (a.classList.add('ovf-lift'), ctx && a.classList.add('ovf-top'), lifted.push(a));
    }
    // V111 (Enrico: „Es läuft auch aus dem Bildschirmrand“): die echte Breite der offenen Leiste zählt (Reiter zeigen
    // dort ihre volle Breite); zu breit für den Bildschirm → senkrecht, sonst so weit nach links, dass sie ganz passt
    if (b.under) el.style.setProperty('--ovf-under', b.under);
    // V131 (Enrico: schwebende Kopfleiste eines Pads rechts erschien ganz links): Lage in zwei Schritten – erst an die
    // alte Stelle legen und messen, wo sie wirklich liegt (ein Vorfahr mit transform/filter verschiebt den Bezugsrahmen
    // von position: fixed), dann mit der echten Breite und dem Versatz einpassen; einmal sofort, einmal im nächsten
    // Bild (Breite steht erst nach dem Umbruch der Reiter und Räder fest)
    const place = () => {
      el.style.setProperty('--ovf-x', `${r.left}px`);
      el.style.setProperty('--ovf-y', `${opts.drop ? r.bottom + 2 : r.top}px`);
      const box = el.getBoundingClientRect();
      const ox = box.left - r.left;
      const oy = box.top - (opts.drop ? r.bottom + 2 : r.top);
      const w = box.width;
      let x: number;
      if (opts.drop) {
        // Reiter klappen senkrecht unter sich auf – nichts in der Leiste verschiebt sich
        x = Math.max(EDGE, Math.min(r.left, window.innerWidth - w - EDGE));
      } else {
        if (!vertical && Math.max(el.scrollWidth, need.current) > window.innerWidth - 2 * EDGE) setVertical(true);
        // V111 (Enrico: „Die neue Leiste verspringt so immer, wenn die Tabs von links kommen“): „»“ bleibt unter dem
        // Zeiger – was vorher versteckt war, baut sich nach links auf; nur der Bildschirmrand schiebt sie zurück
        const kNow = knobRef.current?.getBoundingClientRect().left;
        const shift = !vertical && b.knob !== undefined && kNow !== undefined ? b.knob - kNow : 0;
        // gemessen an der Stelle mit Versatz – Ziel in Bildschirmpunkten ist r.left + shift + ox
        x = Math.max(EDGE, Math.min(r.left + shift + ox, window.innerWidth - w - EDGE));
      }
      el.style.setProperty('--ovf-x', `${x - ox}px`);
      el.style.setProperty('--ovf-y', `${(opts.drop ? r.bottom + 2 : r.top) - oy}px`);
    };
    place();
    const again = requestAnimationFrame(place);
    // V111 (Enrico: „ein Hovereffekt, der Menü und Pad umkreist … alle nichtaktiven Pads abgedunkelt“): Pad bzw.
    // Portal der Leiste leuchtet mit, alle anderen treten zurück – nur solange der Zeiger auf der Leiste liegt (CSS :hover)
    const owner = el.closest<HTMLElement>('.pad, .win');
    owner?.classList.add('ovf-owner');
    marked.current = [...lifted.map((a) => [a, a.classList.contains('ovf-top') ? ['ovf-lift', 'ovf-top'] : ['ovf-lift']] as [HTMLElement, string[]]), ...(owner ? [[owner, ['ovf-owner']] as [HTMLElement, string[]]] : [])];
    return () => {
      cancelAnimationFrame(again);
      p.remove();
      if (ph.current === p) ph.current = null;
      for (const a of lifted) a.classList.remove('ovf-lift', 'ovf-top');
      owner?.classList.remove('ovf-owner');
      marked.current = [];
    };
  }, [open, tight, vertical]); // eslint-disable-line react-hooks/exhaustive-deps

  // A476: Zeichnet React das Fenster neu (z. B. Entwickler-Modus an), überschreibt es dessen Klassen. Ohne `ovf-owner` dunkelte
  // sich das eigene Fenster ab (filter), die Leiste verrutschte, verlor den Hover und zitterte so in jedem Bild.
  useLayoutEffect(() => {
    for (const [el, cls] of marked.current) el.classList.add(...cls);
  });

  // Schließen: Wegfahren, Klick daneben, Esc
  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    // V131: ein Menü aus der Leiste (z. B. „+ Sheet“, ⋮) hält sie offen – sonst verschwindet sein Knopf und das Menü verliert seinen Platz
    // V277: der eigene Knopf „»“ zählt nicht (OVF_HOLD)
    const busy = () => el.matches(':focus-within') || !!el.querySelector(OVF_HOLD);
    const leave = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => !busy() && setOpen(false), CLOSE_MS);
    };
    const enter = () => window.clearTimeout(timer.current);
    const away = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (t && (el.contains(t) || knobRef.current?.contains(t) || t.closest('.menu__list'))) return;
      if (el.querySelector('.is-tour-target') && t?.closest('.tour')) return;
      setOpen(false);
    };
    // Esc schließt – auch wenn der Fokus gerade nicht in der Leiste liegt (nur Hover); offene Menüs und Felder zuerst.
    // V274 (escLayer.ts escForLoose): Fokus in der Leiste → sie zuerst; Fokus woanders (Notiz, Fenster, Auswahl) → die
    // Leiste zuletzt, nur bei einem Esc, das niemand genommen hat.
    const key = (capture: boolean) => (e: KeyboardEvent) => {
      const t = e.target as Element | null;
      if (t?.closest('.menu__list') || (t && el.contains(t) && t.closest(ESC_FIELD))) return;
      const focusInside = el.matches(':focus-within');
      if (!escForLoose({ key: e.key, phase: capture ? 'capture' : 'bubble', focusInside, defaultPrevented: e.defaultPrevented })) return;
      e.preventDefault();
      e.stopPropagation();
      noHover.current = true;
      setOpen(false);
      // A467 (Lehre 359): ohne Tooltip – er läge sonst gleich über der Leiste darunter
      if (focusInside) focusQuiet(knobRef.current);
    };
    const keyFirst = key(true);
    const keyLast = key(false);
    const blur = () => window.setTimeout(() => ovfMayClose({ focusInside: el.matches(':focus-within'), held: busy(), hover: el.matches(':hover') }) && setOpen(false), 0);
    // V277: Fokus springt woandershin (z. B. aus einer Liste der Leiste in eine neue Notiz) – auch wenn die Leiste selbst
    // kein focusout mehr bekommt, prüft sie neu; so liegt nie ein Fenster mit offener Leiste über der Ebene mit dem Fokus
    const elsewhere = (e: FocusEvent) => {
      const t = e.target as Node | null;
      if (t && !el.contains(t) && !(t instanceof Element && t.closest('.menu__list'))) blur();
    };
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerenter', enter);
    window.addEventListener('keydown', keyFirst, true);
    window.addEventListener('keydown', keyLast);
    el.addEventListener('focusout', blur);
    document.addEventListener('focusin', elsewhere);
    document.addEventListener('pointerdown', away, true);
    return () => {
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerenter', enter);
      window.removeEventListener('keydown', keyFirst, true);
      window.removeEventListener('keydown', keyLast);
      el.removeEventListener('focusout', blur);
      document.removeEventListener('focusin', elsewhere);
      document.removeEventListener('pointerdown', away, true);
      window.clearTimeout(timer.current);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // A460 (beim Online-Prüfen gefunden): „Platz wählen …“ aus der offenen Leiste versetzte das Pad, die Leiste blieb am alten
  // Platz stehen – der Fokus lag noch darin. Wandert das Pad oder Portal, klappt sie zu; der Fokus bleibt, wo er war, oder
  // geht auf „»“, wenn sein Knopf jetzt verborgen ist.
  useEffect(() => {
    const owner = ref.current?.closest<HTMLElement>('.pad, .win');
    if (!open || !owner) return;
    let raf = 0;
    let n = 0;
    let base = owner.getBoundingClientRect();
    const look = () => {
      const now = owner.getBoundingClientRect();
      // die ersten Bilder gehören noch zum Aufklappen
      if (++n < 3) base = now;
      else if (ovfMoved(base, now)) {
        const el = ref.current;
        const had = el?.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
        // Der Fokus darf keinen Moment verloren gehen: Sonst nimmt ihn die Fokus-Wache, und das erste Ziel im Pad ist
        // „Pad schließen“. Deshalb sofort auf „»“ – und zurück auf den eigenen Knopf, falls am neuen Platz (Vollbild)
        // alles in die Leiste passt (Layout-Effekt unten).
        flushSync(() => setOpen(false));
        if (had && had.getClientRects().length === 0) {
          backTo.current = had;
          focusQuiet(knobRef.current, { preventScroll: true });
        }
        return;
      }
      raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => cancelAnimationFrame(raf);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dasselbe, wenn sich nur die Breite ändert (Vollbild an und aus): Verschwindet der Knopf mit dem Fokus in der knappen
  // Leiste, steht der Fokus auf „»“; passt wieder alles, bekommt der Knopf ihn zurück.
  useLayoutEffect(() => {
    const a = document.activeElement as HTMLElement | null;
    if (tight) {
      if (open || !a || a === knobRef.current || !ref.current?.contains(a) || a.getClientRects().length > 0) return;
      backTo.current = a;
      focusQuiet(knobRef.current, { preventScroll: true });
      return;
    }
    const el = backTo.current;
    if (!el) return;
    backTo.current = null;
    if (!a || a === document.body || a === knobRef.current) focusQuiet(el, { preventScroll: true });
  }, [tight]); // eslint-disable-line react-hooks/exhaustive-deps

  // V172 (Enrico 20:05, iPhone: „In der Mobilansicht müssen da unbedingt die Bedeutungen der Icons hinter. Das versteht so
  // keiner“): Klappt eine Leiste senkrecht auf (Kopfleiste, Portal-Kopf, Ansichts-Köpfe), steht neben jedem Symbol in
  // Worten, was es tut – genommen aus der Beschriftung für Bildschirmleser (aria-label, sonst Tooltip), gekürzt auf den
  // Namen. Der Pad-Kopf hat seit V171 eigene Worte im CSS. Das Wort liegt im Knopf selbst – Tippen aufs Wort wirkt wie
  // Tippen aufs Symbol. Knöpfe, die schon lesbaren Text zeigen, bleiben, wie sie sind.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const clear = () => el.querySelectorAll('[data-ovf-label]').forEach((x) => x.removeAttribute('data-ovf-label'));
    if (!(open && tight && vertical) || opts.drop || el.matches('.pad__head')) return clear();
    for (const k of Array.from(el.children) as HTMLElement[]) {
      if (k.classList.contains('ovf__knob') || k.classList.contains('ovf-ph') || k.classList.contains('sr-only') || k.hidden || k.querySelector('input, textarea')) continue;
      const t = labelTarget(k);
      if (!t) continue;
      const text = labelText(t, k);
      if (!text || /[A-Za-zÄÖÜäöüß]{2,}/.test(t.innerText ?? '')) continue;
      t.setAttribute('data-ovf-label', text);
    }
    return clear;
  }, [open, tight, vertical]); // eslint-disable-line react-hooks/exhaustive-deps

  // V112 F-228 Stufe 2: Touren klappen die Leiste auf, wenn ihr Ziel im Überlauf steckt (ovfReveal/ovfConceal)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reveal = () => openNow(false);
    const conceal = () => setOpen(false);
    el.addEventListener('ovf:reveal', reveal);
    el.addEventListener('ovf:conceal', conceal);
    return () => (el.removeEventListener('ovf:reveal', reveal), el.removeEventListener('ovf:conceal', conceal));
  });

  const openNow = (focus: boolean) => {
    window.clearTimeout(timer.current);
    backTo.current = null;
    const el = ref.current;
    if (el && !open) {
      const cs = getComputedStyle(el);
      before.current = { r: el.getBoundingClientRect(), flex: cs.flex, margin: cs.margin, knob: knobRef.current?.getBoundingClientRect().left, under: underOf(el) };
    }
    const targets = () => (ref.current ? Array.from(ref.current.querySelectorAll<HTMLElement>('button, [tabindex="0"], input, [role="tab"]')) : []).filter((x) => !x.closest('.ovf__knob') && !x.hasAttribute('disabled') && shown(x));
    const was = new Set(open ? [] : targets());
    if (!focus) return setOpen(true);
    holdOff();
    // A463: im selben Schritt aufklappen und den Fokus setzen. Vorher kam er 30 ms später – ein schnelles zweites Enter
    // traf noch „»“, klappte die Leiste wieder zu, und der Fokus sprang auf das Adressfeld bzw. den Reiter.
    flushSync(() => setOpen(true));
    focusQuiet(ovfFirst(targets(), was, (x) => x.matches(CLOSES), opts.drop) ?? null);
  };

  const knob = (
    <button
      ref={knobRef}
      type="button"
      className="ovf__knob"
      aria-haspopup="true"
      aria-expanded={open}
      aria-label={T.label(opts.label, hidden)}
      title={T.title(opts.label, hidden)}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse' || noHover.current) return;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => openNow(false), OPEN_MS);
      }}
      onPointerLeave={() => {
        noHover.current = false;
        if (!open) window.clearTimeout(timer.current);
      }}
      onClick={(e) => (e.stopPropagation(), window.clearTimeout(timer.current), open ? ((noHover.current = true), setOpen(false)) : openNow(e.detail === 0))}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') (e.preventDefault(), openNow(true));
      }}
    >
      {/* V111 (Enrico: „Hier müssen aussagekräftige Icons hin“): Reiter = Tab-Symbol + ▾, Leiste = Ausklappen */}
      {/* V171 (Enrico 19:51): Leiste = Menü-Symbol ☰ statt „Ausklappen“ – überall gleich mit ▾, damit klar ist: hier klappt ein Menü auf */}
      <Icon name={opts.drop ? 'tab' : 'menu'} size={13} />
      {hidden > 0 && <span className="ovf__n">{hidden}</span>}
      <Icon name="chevronDown" size={10} />
    </button>
  );
  return { cls: `${opts.fill ? ' ovf-fill' : ''}${tight ? ' is-ovf-tight' : ''}${tight && open ? ' is-ovf-open' : ''}${tight && open && (vertical || opts.drop) ? ' is-ovf-vertical' : ''}${opts.drop ? ' is-ovf-drop' : ''}`, knob, tight, open: tight && open };
}
