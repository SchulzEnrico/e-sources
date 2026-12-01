/**
 * F-95/F-172: Tour – ein Hinweisfenster neben dem jeweiligen Bedienelement, das mit einem Rahmen markiert
 * wird. Barrierefreiheit (NF-03): Fokus liegt auf „Weiter“, jeder Schritt ist ein eigener Dialog
 * (Titel und Text werden angesagt), → / ← blättern, Esc beendet; danach geht der Fokus zurück.
 * Bei „Bewegung reduzieren“ ohne Übergänge (CSS).
 */
import { type CSSProperties, type MouseEvent as ReactMouseEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TOURS, type TourId, type TourStep, insideRing, pickTopLeft, setTourSeen, setToursAuto, tourSteps } from '../workspace/tour';

/** V202: Ziel oben links unter mehreren Treffern (z. B. Adresszeile des Portals oben links, breite zuerst). */
function topLeftOf(sel: string): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(sel)];
  const i = pickTopLeft(all.map((e) => e.getBoundingClientRect()));
  return i >= 0 ? all[i] : (all[0] ?? null);
}
import { ovfBarsOf, ovfConceal, ovfReveal } from './Overflow';
import { picFor } from '../workspace/termPics';
import { TermPic } from './TermPic';
import { TOUR_TEXT } from '../workspace/terms';

const visible = (sel: string) => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return false;
  // V112 F-228 Stufe 2: im Überlauf versteckt zählt als sichtbar – die Tour klappt die Leiste für den Schritt auf.
  // V181: aber nur, wenn die äußerste Leiste selbst zu sehen ist – im Projekt- oder Notes & Docs Desk liegen die Portale
  // unsichtbar (visibility: hidden) im Desk; sonst klappte „Adresse“ eine versteckte Kopfleiste auf und rahmte nichts ein
  const bars = ovfBarsOf(el);
  return shown(bars.length ? bars[bars.length - 1] : el);
};
/** Hat Fläche und ist nicht per visibility/display versteckt (ältere Browser ohne checkVisibility: nur die Fläche). */
export function shown(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return false;
  return el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true;
}

interface Props {
  tour?: TourId;
  /** von selbst gestartet → Kästchen „Nicht mehr automatisch anzeigen“ (F-173) */
  auto?: boolean;
  onClose: () => void;
  onAutoOff?: () => void;
  /**
   * F-181: Knopf eines Schritts mit `action` – beendet die Tour und führt den Schritt aus (z. B. Datei wählen).
   * F-197: mit `keep` bleibt die Tour offen (z. B. „Datei laden“); `id` sagt, welcher Schritt.
   */
  onAction?: (id: string) => void;
  /** F-181: Schritte, die schon gezeigt wurden (Teil 1 der Import-Tour vor dem Dialog). */
  skip?: string[];
  /** Beim Beenden als gesehen merken (Grundeinstellung); nein für einen Vorlauf, auf den noch ein Teil folgt. */
  markSeen?: boolean;
  /** V234 (F-256): eigene Schritte statt `TOURS[tour]` – die Mini-Tour des Erklär-Modus (nie als gesehen gemerkt). */
  steps?: TourStep[];
}

export function Tour({ tour = 'start', auto = false, onClose, onAutoOff, onAction, skip, markSeen: markSeenProp = true, steps: own }: Props) {
  const markSeen = own ? false : markSeenProp;
  // Ziele einmal beim Start prüfen, damit die Zählung „3 von 9“ stabil bleibt.
  const steps = useMemo<TourStep[]>(() => {
    const src = own ?? TOURS[tour];
    const all = tourSteps(visible, src).filter((s) => !skip?.includes(s.id));
    return all.length ? all : src.slice(0, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, own]);
  const [i, setI] = useState(0);
  const step = steps[Math.min(i, steps.length - 1)];
  const [rect, setRect] = useState<DOMRect | null>(null);
  /** Abstand des Rahmens zum Ziel (px) */
  const pad = 4;
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<CSSProperties>({});

  const [noMore, setNoMore] = useState(false);
  const action = useRef<HTMLButtonElement>(null);
  const end = () => {
    if (markSeen) setTourSeen(true, tour);
    if (noMore) {
      setToursAuto(false);
      onAutoOff?.();
    }
    onClose();
  };

  // Fokus beim Beenden zurück dorthin, wo er vorher war.
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    return () => back?.focus?.();
  }, []);

  // Ziel ausmessen (auch bei Größenänderung)
  useLayoutEffect(() => {
    // V201 (F-217): zugeklappten Bereich für diesen Schritt öffnen (danach wieder zu, wenn er zu war)
    const fold = step.open ? document.querySelector<HTMLDetailsElement>(step.open) : null;
    const folded = !!fold && !fold.open;
    if (fold && folded) fold.open = true;
    const el = step.target ? (step.topLeft ? topLeftOf(step.target) : document.querySelector<HTMLElement>(step.target)) : null;
    // z. B. Stack: für diesen Schritt aufklappen, damit die Namen zu sehen sind
    if (el && step.expand) el.classList.add('is-open');
    // F-217 (V98): Ziel sichtbar halten, auch wenn es sonst nur bei Hover erscheint (z. B. Scheinwerfer der Main Stage)
    el?.classList.add('is-tour-target');
    // V201 (F-217): erst ins Bild holen, dann aufklappen – eine aufgeklappte Überlauf-Leiste liegt fest (fixed) an ihrer
    // Stelle und scrollt nicht mehr mit; lag sie außerhalb (z. B. „+ Zeile“ der Formulare weit oben), blieb die Karte unsichtbar
    // (steckt das Ziel im Überlauf, hat es selbst keine Fläche – dann die äußerste Leiste ins Bild holen)
    const outer = el ? ovfBarsOf(el) : [];
    (!el || shown(el) || !outer.length ? el : outer[outer.length - 1])?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // V112 F-228 Stufe 2: Ziel steckt im Überlauf → Leiste(n) für diesen Schritt aufklappen, danach wieder zu
    const opened = ovfReveal(el);
    // F-172: Ziel in einem scrollbaren Bereich (z. B. Cockpit auf schmalem Bildschirm) ins Bild holen
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    const measure = () => {
      const ring = el && step.ring ? (el.querySelector<HTMLElement>(step.ring) ?? el) : el;
      setRect(ring ? ring.getBoundingClientRect() : null);
    };
    measure();
    // Aufklappen läuft mit Übergang: nach dessen Ende noch einmal messen
    const again = step.expand || opened ? window.setTimeout(measure, opened ? 120 : 320) : 0;
    window.addEventListener('resize', measure);
    // V59: auch beim Scrollen nachmessen – in inneren Bereichen (Dialog mit Laufleiste) kommt scrollIntoView
    // bei sanftem Scrollen erst nach dem Messen an, und der Nutzer kann selbst scrollen (capture fängt jedes Element)
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.clearTimeout(again);
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll, true);
      if (el && step.expand) el.classList.remove('is-open');
      el?.classList.remove('is-tour-target');
      if (opened) ovfConceal(el);
      if (fold && folded) fold.open = false;
    };
  }, [step]);

  // Hinweisfenster unter (oder über) dem Ziel, seitlich im Bild; ohne Ziel mittig
  useLayoutEffect(() => {
    const c = card.current;
    if (!c) return;
    const w = c.offsetWidth;
    const h = c.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!rect) return setPos({ left: Math.max(8, (vw - w) / 2), top: Math.max(8, (vh - h) / 2) });
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - w / 2), vw - w - 8);
    const below = rect.bottom + 12;
    if (below + h <= vh - 8) return setPos({ left, top: below });
    if (rect.top - h - 12 >= 8) return setPos({ left, top: rect.top - h - 12 });
    // hohes Ziel (z. B. Stack): seitlich daneben, senkrecht mittig
    const midTop = Math.min(Math.max(8, rect.top + rect.height / 2 - h / 2), vh - h - 8);
    if (rect.left - w - 12 >= 8) return setPos({ left: rect.left - w - 12, top: midTop });
    if (rect.right + w + 12 <= vw - 8) return setPos({ left: rect.right + 12, top: midTop });
    setPos({ left, top: Math.max(8, vh - h - 8) });
  }, [rect, step]);

  // Fokus auf den Aktionsknopf, sonst auf „Weiter“
  // V230: Link-Knöpfe öffnen nur auf Wunsch einen neuen Tab – darum bleibt der Fokus dort auf „Weiter“
  useEffect(() => (step.link ? next.current : (action.current ?? next.current))?.focus(), [step]);
  const act = () => {
    // V230 (Offen V224): Link im Ziel öffnen (neuer Tab, im selben Klick – sonst blockt der Browser); Tour bleibt offen
    if (step.link) {
      document.querySelector<HTMLAnchorElement>(step.link)?.click();
      return;
    }
    if (!step.keep) end();
    onAction?.(step.id);
  };
  // V230 (Offen V224, Enrico: Link „Schlüssel-Seite“ öffnete nicht): Der Schatten lag über dem hervorgehobenen Link und
  // beendete nur die Tour. Jetzt reicht er einen Klick im Rahmen an einen Link darunter durch; sonst beendet er die Tour.
  const shadeClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (insideRing(rect, e.clientX, e.clientY, pad)) {
      const shade = e.currentTarget;
      shade.style.pointerEvents = 'none';
      const under = document.elementFromPoint(e.clientX, e.clientY);
      shade.style.pointerEvents = '';
      const a = under?.closest<HTMLAnchorElement>('a[href]');
      if (a) {
        a.click();
        return;
      }
    }
    end();
  };

  // → / ← blättern, Esc beendet (Erfassungsphase, damit andere Kürzel nicht mitlaufen)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        end();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (i < steps.length - 1) setI(i + 1);
        else end();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setI(Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, steps.length, noMore]);

  const last = i >= steps.length - 1;
  return (
    <div className="tour">
      <div className="tour__shade" aria-hidden="true" onClick={shadeClick} />
      {rect && (
        <div
          className="tour__ring"
          aria-hidden="true"
          style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + 2 * pad, height: rect.height + 2 * pad }}
        />
      )}
      <div
        key={step.id}
        ref={card}
        className="tour__card"
        style={pos}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
      >
        <p className="tour__count">
          {TOUR_TEXT.step(i + 1, steps.length)}
        </p>
        <h2 id="tour-title" className="tour__title">
          {step.title}
        </h2>
        <div id="tour-text">
          <p className="tour__text">{step.text}</p>
          {step.list && (
            <ul className="tour__list">
              {step.list.map((x) => (
                // „Chrome: …“ → Name fett, damit man seinen Browser schnell findet
                <li key={x}>{x.includes(': ') ? <><strong>{x.slice(0, x.indexOf(': '))}</strong>{x.slice(x.indexOf(': '))}</> : x}</li>
              ))}
            </ul>
          )}
        </div>
        {step.pic && picFor(step.pic) && (
          <div className="tour__pic">
            <TermPic pic={picFor(step.pic)!} term={step.pic} />
          </div>
        )}
        {auto && (
          <label className="tour__nomore">
            <input type="checkbox" checked={noMore} onChange={(e) => setNoMore(e.target.checked)} />
            {TOUR_TEXT.noAuto}
          </label>
        )}
        <div className="tour__nav">
          <button type="button" onClick={end} className="tour__skip">
            {last ? TOUR_TEXT.close : TOUR_TEXT.end}
          </button>
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} aria-label={TOUR_TEXT.backLabel}>
              {TOUR_TEXT.back}
            </button>
          )}
          {step.action && (onAction || step.link) && (
            <button ref={action} type="button" className="tour__action" onClick={act}>
              {step.action}
            </button>
          )}
          <button ref={next} type="button" className="tour__next" onClick={() => (last ? end() : setI(i + 1))} aria-label={last ? TOUR_TEXT.done : TOUR_TEXT.nextLabel}>
            {last ? TOUR_TEXT.done : TOUR_TEXT.next}
          </button>
        </div>
      </div>
    </div>
  );
}
