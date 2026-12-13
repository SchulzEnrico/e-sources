/**
 * V351 (Bestellung P03 14:35, Freigabe P04 16:45): Vortragsfolien + Countdown in der Präsentationsfassung.
 * Ein Bildschirm, ein Timer – Folien und Live-Anwendung wechseln sich ab, der Timer schwebt über beiden an derselben Stelle.
 *
 * Bedienung (Folien):   → ↓ Bild↓ Leertaste Enter Klick = weiter · ← ↑ Bild↑ = zurück · Pos1/Ende = erste/letzte Folie
 *                       L = Live-Anwendung · R = Reserve · T = Timer Start/Pause
 * Bedienung (Live):     F = zurück zu den Folien (Folie nach der, von der man kam) · T = Timer · R = Reserve
 * Reserve:              1–6 wählen · ← → blättern · Esc oder R = zurück
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as F from '../workspace/folien';

const FILES = import.meta.glob('../assets/folien/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const DECK: F.Deck = F.buildDeck(FILES);
const ALL_URLS = [...DECK.slides.flatMap((s) => s.steps), ...DECK.reserves.map((r) => r.url)];

/** Tippt der Nutzer gerade irgendwo oder ist ein Dialog offen? Dann gehören die Tasten nicht den Folien. */
export function keyBusy(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return true;
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return true;
  return false;
}
const onControl = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && /^(BUTTON|A)$/.test(t.tagName);
};

/** Vollbild (Enrico 12.12. 17:50): Browserfenster unsichtbar – nur auf Klick/Taste erlaubt; Safari mit webkit-Vorsatz */
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
export const isFullscreen = () => !!(document.fullscreenElement ?? (document as FsDoc).webkitFullscreenElement);
export function setFullscreen(on: boolean) {
  try {
    const d = document as FsDoc;
    const el = document.documentElement as FsEl;
    if (on && !isFullscreen()) void (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.())?.catch?.(() => undefined);
    if (!on && isFullscreen()) void (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.())?.catch?.(() => undefined);
  } catch {
    /* Browser lässt kein Vollbild zu (z. B. im eingebetteten Fenster) – die Präsentation läuft normal weiter */
  }
}
export function useFullscreen() {
  const [on, setOn] = useState(isFullscreen);
  useEffect(() => {
    const f = () => setOn(isFullscreen());
    document.addEventListener('fullscreenchange', f);
    document.addEventListener('webkitfullscreenchange', f);
    return () => {
      document.removeEventListener('fullscreenchange', f);
      document.removeEventListener('webkitfullscreenchange', f);
    };
  }, []);
  return on;
}
export const canFullscreen = () => !!(document.fullscreenEnabled ?? (document.documentElement as FsEl).webkitRequestFullscreen);

/** Alle Bilder vorab laden – der Wechsel soll am Beamer nie auf das Netz warten */
function usePreload(urls: string[]) {
  useEffect(() => {
    const imgs = urls.map((u) => {
      const i = new Image();
      i.decoding = 'async';
      i.src = u;
      return i;
    });
    return () => void imgs.splice(0);
  }, [urls]);
}

/** Bild mit Verblassen: das neue Bild blendet über dem alten ein (Schrittbilder bauen aufeinander auf) */
function FadeImage(props: { url: string; alt: string }) {
  const [layers, setLayers] = useState<{ under: string | null; top: string; n: number }>({ under: null, top: props.url, n: 0 });
  useEffect(() => {
    setLayers((l) => (l.top === props.url ? l : { under: l.top, top: props.url, n: l.n + 1 }));
  }, [props.url]);
  return (
    <div className="folien__frame">
      {layers.under && <img className="folien__img" src={layers.under} alt="" aria-hidden="true" draggable={false} />}
      <img key={layers.n} className={`folien__img${layers.n ? ' is-fade' : ''}`} src={layers.top} alt={props.alt} draggable={false} />
    </div>
  );
}

export function FolienView(props: {
  pos: F.Pos;
  onNext: () => void;
  onPrev: () => void;
  onGo: (p: F.Pos) => void;
  onLive: () => void;
  onReserve: () => void;
  onTimer: () => void;
  onRestart: () => void;
  active: boolean;
}) {
  usePreload(ALL_URLS);
  const s = DECK.slides[props.pos.i];
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stage.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!props.active) return;
    const onKey = (e: KeyboardEvent) => {
      if (keyBusy(e)) return;
      const k = e.key;
      if ((k === ' ' || k === 'Enter') && onControl(e)) return; // Knopf bedienen, nicht weiterblättern
      if (F.KEYS.next.includes(k)) props.onNext();
      else if (F.KEYS.prev.includes(k)) props.onPrev();
      else if (k === 'Home') props.onGo(F.gotoSlide(DECK, DECK.slides[0]?.no ?? 1));
      else if (k === 'End') props.onGo(F.gotoSlide(DECK, DECK.slides[DECK.slides.length - 1]?.no ?? 1, true));
      else if (k === 'l' || k === 'L') props.onLive();
      else if (k === 'r' || k === 'R') props.onReserve();
      else if (k === 't' || k === 'T') props.onTimer();
      else if (k === 'n' || k === 'N') props.onRestart();
      else if (k === 'v' || k === 'V') setFullscreen(!isFullscreen());
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [props]);
  if (!s) return <div className="folien__empty">Keine Folienbilder gefunden.</div>;
  const alt = `Folie ${s.no} von ${DECK.slides.length}${s.steps.length > 1 ? `, Schritt ${props.pos.step + 1} von ${s.steps.length}` : ''}`;
  return (
    <div
      ref={stage}
      className="folien"
      tabIndex={0}
      role="region"
      aria-roledescription="Folien"
      aria-label={`Vortragsfolien – ${alt}. Weiter mit Pfeil rechts oder Leertaste, zurück mit Pfeil links.`}
      onClick={(e) => {
        if (e.button === 0 && !(e.target as HTMLElement).closest('button')) props.onNext();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        props.onPrev();
      }}
    >
      <FadeImage url={s.steps[props.pos.step]} alt={alt} />
    </div>
  );
}

/** Reservefolien (nur über das Menü): Menü mit R1–R6, danach Vollbild mit Blättern */
export function ReserveView(props: { shown: number | null; onShow: (n: number | null) => void; onClose: () => void }) {
  const list = DECK.reserves;
  const idx = props.shown === null ? -1 : list.findIndex((r) => r.no === props.shown);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (props.shown === null) first.current?.focus();
  }, [props.shown]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      if (k === 'Escape' || k === 'r' || k === 'R') {
        if (props.shown !== null) props.onShow(null);
        else props.onClose();
      } else if (/^[1-9]$/.test(k) && list.some((r) => r.no === Number(k))) props.onShow(Number(k));
      else if (idx >= 0 && ['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(k) && !onControl(e)) props.onShow(list[Math.min(idx + 1, list.length - 1)].no);
      else if (idx >= 0 && ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) props.onShow(list[Math.max(idx - 1, 0)].no);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [props, idx, list]);
  if (idx >= 0)
    return (
      <div className="folien folien--reserve" role="dialog" aria-modal="true" aria-label={`Reservefolie R${list[idx].no} – Esc schließt`}>
        <button type="button" className="folien__x" onClick={() => props.onShow(null)} aria-label="Reservefolie schließen (Esc)" title="Schließen (Esc)">
          ×
        </button>
        <FadeImage url={list[idx].url} alt={`Reservefolie R${list[idx].no}`} />
      </div>
    );
  return (
    <div className="folien__menu" role="dialog" aria-modal="true" aria-label="Reservefolien">
      <button type="button" className="folien__x" onClick={props.onClose} aria-label="Reserve schließen (Esc)" title="Schließen (Esc)">
        ×
      </button>
      <h2>Reservefolien</h2>
      <p className="folien__menuhint">Nur für den Notfall: Bildschirmfotos der Live-Anwendung. Taste 1–6 oder anklicken.</p>
      {F.RESERVE_GROUPS.map((g, gi) => (
        <div key={g.label} className="folien__group">
          <h3>{g.label}</h3>
          {list
            .filter((r) => r.no >= g.from && r.no <= g.to)
            .map((r, ri) => (
              <button key={r.no} ref={gi === 0 && ri === 0 ? first : undefined} type="button" onClick={() => props.onShow(r.no)}>
                <img src={r.url} alt="" aria-hidden="true" />
                <span>R{r.no}</span>
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}

/** Timer-Stand mit Speicher (übersteht Neuladen und „Demo zurücksetzen“) und Takt je Sekunde, solange er läuft */
export function useTimer() {
  const [t, setT] = useState<F.Timer>(() => F.loadTimer());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!F.running(t)) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [t]);
  const set = useCallback((n: F.Timer) => {
    F.saveTimer(n);
    setT(n);
    setNow(Date.now());
  }, []);
  const toggle = useCallback(() => set(F.toggle(F.loadTimer(), Date.now())), [set]);
  return { t, now, set, toggle };
}

/** Leiste ganz unten – gleiches Element in Folien und Live-Anwendung */
export function PraesDock(props: {
  timer: ReturnType<typeof useTimer>;
  live: boolean;
  soll: number | null;
  hintLive: boolean;
  onSwitch: () => void;
  onReserve: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
  canPrev: boolean;
  canNext: boolean;
  flash: { text: string; undo?: () => void } | null;
}) {
  const { t, now, toggle } = props.timer;
  // A352: vorwärts wie der Spickzettel (vergangene Zeit statt Restzeit)
  const spent = F.used(t, now);
  const tone = F.elapsedTone(spent);
  const on = F.running(t);
  const begun = F.started(t);
  const soll = props.soll !== null ? F.SOLL[props.soll] : undefined;
  const minute = F.minuteOf(t, now);
  const p = soll && begun ? F.pace(soll, minute) : null;
  const label = on ? 'Pause' : begun ? 'Weiter' : 'Start';
  const fs = useFullscreen();
  return (
    <div className={`praesdock${props.live ? ' is-live' : ''}`} role="region" aria-label="Vortrag: Timer und Wechsel">
      <button type="button" className="praesdock__restart" onClick={props.onRestart} title="Präsentation neu starten: Folie 1, Timer 0:00, Beispieldaten im Ausgangsstand, Vollbild (Taste N)">
        ↺ Neu starten <kbd>N</kbd>
      </button>
      {props.flash && (
        <span className="praesdock__flash" role="status">
          {props.flash.text}
          {props.flash.undo && (
            <button type="button" autoFocus onClick={props.flash.undo}>
              Rückgängig
            </button>
          )}
        </span>
      )}
      <span className="praesdock__gap" />
      {soll && (
        <span className="praesdock__soll" aria-label={`Folie ${props.soll}, Soll Minute ${soll}${begun ? `, jetzt Minute ${minute}` : ''}${p ? `, ${F.PACE_TEXT[p].sag}` : ''}`}>
          {/* A352 (P05 18:25): bei schmaler Leiste Kurzform statt ausblenden – Enrico steuert seine Zeit über diese Anzeige */}
          <span className="praesdock__soll-lang" aria-hidden="true">
            Folie {props.soll} · Soll Min. {soll}
            {begun && <> · jetzt Min. {minute}</>}
            {p && <b className={`praesdock__pace is-${p}`}>{F.PACE_TEXT[p].lang}</b>}
          </span>
          <span className="praesdock__soll-kurz" aria-hidden="true">
            Soll {soll}
            {begun && <> · jetzt {minute}</>}
            {p && <b className={`praesdock__pace is-${p}`}>{F.PACE_TEXT[p].kurz}</b>}
          </span>
        </span>
      )}
      <span
        className={`praesdock__clock is-tone-${begun ? tone : 'idle'}${on ? '' : ' is-paused'}`}
        role="timer"
        aria-label={`Vergangene Zeit ${F.clockUp(spent)} von 30 Minuten${on ? '' : begun ? ', angehalten' : ', noch nicht gestartet'}`}
        title="Vergangene Zeit seit dem Start – wie das Soll auf dem Spickzettel"
      >
        {F.clockUp(spent)}
      </span>
      <button type="button" className={begun ? undefined : 'is-hint'} onClick={toggle} title={`Timer ${label} (Taste T)`}>
        {on ? '⏸' : '▶'} {label} <kbd>T</kbd>
      </button>
      <span className="praesdock__nav" role="group" aria-label="Folien blättern">
        <button type="button" onClick={props.onPrev} disabled={!props.canPrev} aria-label={props.live ? 'Zurück zur Folie, von der du kamst' : 'Einen Schritt zurück (Pfeil links)'} title={props.live ? 'Zurück zur Folie, von der du kamst' : 'Zurück (Pfeil links)'}>
          ‹
        </button>
        <button type="button" onClick={props.onNext} disabled={!props.canNext} aria-label={props.live ? 'Weiter zur nächsten Folie' : 'Weiter (Pfeil rechts)'} title={props.live ? 'Weiter zur nächsten Folie (F)' : 'Weiter (Pfeil rechts)'}>
          ›
        </button>
      </span>
      <button type="button" className={`praesdock__switch${props.hintLive ? ' is-hint' : ''}`} onClick={props.onSwitch} data-praes-switch title={props.live ? 'Weiter zu den Folien (Taste F)' : 'Live-Anwendung öffnen (Taste L)'}>
        {props.live ? (
          <>
            Folien → <kbd>F</kbd>
          </>
        ) : (
          <>
            Live-Anwendung → <kbd>L</kbd>
          </>
        )}
      </button>
      <button type="button" onClick={props.onReserve} title="Reservefolien (Taste R)">
        Reserve <kbd>R</kbd>
      </button>
      {canFullscreen() && (
        <button type="button" className="praesdock__fs" onClick={() => setFullscreen(!fs)} aria-pressed={fs} title={fs ? 'Vollbild beenden (Taste V oder Esc)' : 'Vollbild – Browserfenster ausblenden (Taste V)'}>
          {fs ? '⤡ Fenster' : '⤢ Vollbild'} <kbd>V</kbd>
        </button>
      )}
    </div>
  );
}
