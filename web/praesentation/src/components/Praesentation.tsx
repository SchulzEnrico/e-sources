/**
 * V337 (F-280, Doc P-02 V336 Option D): Präsentationsfassung für den 18.12. – nur die CRM-Sicht über den ganzen
 * Bildschirm, ohne Desks, Leisten und Tour. Oben die gelbe Demo-Leiste („Demo zurücksetzen“, „Ganze Anwendung zeigen“),
 * in der Sicht „Kundenansicht“ und „Meldung öffnen“ als Karte (Kunde an der Meldung). Schrift ca. 120 % (Q6), damit
 * die letzte Reihe NPS und Ränge lesen kann. Derselbe Code wie E-Sources – kein Nachbau.
 */
import { type Dispatch, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import { CRM_TEXT as R } from '../workspace/terms';
import { CrmView, DemoBar } from './CrmView';
import { FeedbackCard } from './FeedbackCard';
import { ExplainMode } from './ExplainMode';
import { DECK, FolienView, PraesDock, ReserveView, isFullscreen, keyBusy, setFullscreen, useTimer } from './Folien';
import * as Fo from '../workspace/folien';
import { crmDemoWorkspace } from '../workspace/crmDemo';

/** Platz, den die CRM-Sicht mindestens braucht (CSS-Pixel vor der Vergrößerung) */
export const PRAES_LAYOUT = 1000;
/** Vergrößerung der CRM-Sicht aus der Fensterbreite: 1 … 1,5, auf zwei Stellen gerundet */
export const praesZoom = (width: number) => Math.round(Math.min(1.5, Math.max(1, (width - 48) / PRAES_LAYOUT)) * 100) / 100;

export function Praesentation(props: { ws: Workspace; dispatch: Dispatch<Action>; onFull: () => void }) {
  const { ws, dispatch } = props;
  const [card, setCard] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const say = (t: string) => setSaid((o) => (o === t ? `${t} ` : t));
  useEffect(() => {
    // Statuszeile für Bildschirmleser: sagt, was hier zu sehen ist (nicht „Cockpit: Feedback …“)
    say(R.praesSay);
  }, []);
  // V348 (Enrico 17:40): große Schrift für Erklär-Karten am Beamer – nur solange die Präsentationsansicht offen ist
  useEffect(() => {
    document.documentElement.classList.add('praes-big');
    return () => document.documentElement.classList.remove('praes-big');
  }, []);
  // V351 (Enrico 21:27, Windows-Laptop mit 150 % Skalierung): feste Vergrößerung 1,5 ließ der CRM-Sicht nur ~840 px –
  // Tabellenköpfe stießen aneinander, „Hier klicken“ lag über „Planen“. Jetzt passt sie sich der Fensterbreite an:
  // die Sicht hat immer mindestens PRAES_LAYOUT px Platz, vergrößert wird bis höchstens 1,5 (ab 1500 px Breite).
  useEffect(() => {
    const fit = () => {
      const w = document.documentElement.clientWidth || window.innerWidth; // ohne Scrollleiste (Windows 17 px)
      document.documentElement.style.setProperty('--praes-zoom', String(praesZoom(w)));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      document.documentElement.style.removeProperty('--praes-zoom');
    };
  }, []);
  // Nach dem Schließen der Karte geht die Tastatur zurück auf den Knopf, der sie geöffnet hat (nie in die Leiste)
  const opener = useRef<HTMLElement | null>(null);
  const openCard = (id: string) => {
    if (!card) opener.current = document.activeElement as HTMLElement | null;
    setCard(id);
  };
  const closeCard = () => {
    setCard(null);
    window.setTimeout(() => opener.current?.isConnected && opener.current.focus(), 0);
  };
  // V351 (Bestellung P03 14:35 / Freigabe P04 16:45): Folien und Live-Anwendung auf einem Bildschirm, ein Timer.
  // Stand der Folien bleibt beim Wechsel und beim Neuladen erhalten (eigener Speicher, „Demo zurücksetzen“ berührt ihn nicht).
  const hasDeck = DECK.slides.length > 0;
  const [fol, setFolRaw] = useState<Fo.FolienState>(() => (hasDeck ? Fo.loadFolien(DECK) : { ...Fo.FOLIEN_START, live: true }));
  const setFol = (f: Fo.FolienState) => {
    Fo.saveFolien(f);
    setFolRaw(f);
  };
  const timer = useTimer();
  const [reserve, setReserve] = useState<{ open: boolean; shown: number | null }>({ open: false, shown: null });
  const reserveOpener = useRef<HTMLElement | null>(null);
  const openReserve = () => {
    reserveOpener.current = document.activeElement as HTMLElement | null;
    setReserve({ open: true, shown: null });
  };
  const closeReserve = () => {
    setReserve({ open: false, shown: null });
    window.setTimeout(() => reserveOpener.current?.isConnected && reserveOpener.current.focus(), 0);
  };
  const toLive = () => {
    setFol({ pos: fol.pos, live: true, from: fol.pos });
    say('Live-Anwendung. Zurück zu den Folien mit F.');
  };
  // Enrico 12.12. 17:31: „Neu starten“ – Folie 1, Timer 30:00 (angehalten), Beispieldaten im Ausgangsstand; 2 s Rückgängig
  const [flash, setFlash] = useState<{ text: string; undo?: () => void } | null>(null);
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 2000);
    return () => window.clearTimeout(id);
  }, [flash]);
  const restart = () => {
    const before = { ws, fol, t: timer.t };
    setFullscreen(true); // Enrico 17:50: Neu starten = Knopf vor dem Vortrag → gleich ins Vollbild
    timer.set(Fo.TIMER_IDLE);
    setFol(Fo.FOLIEN_START);
    dispatch({ type: 'replace', ws: crmDemoWorkspace() });
    say('Präsentation neu gestartet: Folie 1, Timer 30:00.');
    setFlash({
      text: 'Neu gestartet',
      undo: () => {
        timer.set(before.t);
        setFol(before.fol);
        dispatch({ type: 'replace', ws: before.ws });
        setFlash(null);
      },
    });
  };
  // Zurück aus der Live-Anwendung: auf die Folie, von der man kam (fertig aufgebaut)
  const backToFrom = () => {
    const pos = fol.from ?? fol.pos;
    setFol({ pos, live: false, from: null });
    say(`Folie ${DECK.slides[pos.i]?.no ?? ''}`);
  };
  const goNext = () => {
    const n = Fo.next(DECK, fol.pos);
    if (n.live) toLive();
    else setFol({ pos: n.pos, live: false, from: null });
  };
  const goPrev = () => setFol({ pos: Fo.prev(DECK, fol.pos), live: false, from: null });
  const toSlides = () => {
    const pos = fol.from ? Fo.backFromLive(DECK, fol.from) : fol.pos;
    setFol({ pos, live: false, from: null });
    say(`Folie ${DECK.slides[pos.i]?.no ?? ''}`);
  };
  // Live: F zurück zu den Folien, T Timer, R Reserve – nur wenn niemand tippt und kein Fenster offen ist
  useEffect(() => {
    if (!fol.live || !hasDeck) return;
    const onKey = (e: KeyboardEvent) => {
      if (keyBusy(e) || card || reserve.open || document.querySelector('dialog[open], [role="dialog"], .explain__strip')) return;
      const k = e.key.toLowerCase();
      if (k === 'f') toSlides();
      else if (k === 't') timer.toggle();
      else if (k === 'n') restart();
      else if (k === 'v') setFullscreen(!isFullscreen());
      else if (k === 'r') openReserve();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  // Beim Wechsel in die Live-Anwendung oben beginnen und die Tastatur auf die Überschrift setzen
  const liveHead = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (fol.live && hasDeck) {
      window.scrollTo({ top: 0 });
      liveHead.current?.focus({ preventScroll: true });
    }
  }, [fol.live]);
  const soll = fol.live ? (fol.from ? DECK.slides[fol.from.i]?.no ?? null : null) : DECK.slides[fol.pos.i]?.no ?? null;
  const dock = hasDeck && (
    <PraesDock
      timer={timer}
      live={fol.live}
      soll={soll}
      hintLive={!fol.live && Fo.isLive(DECK, fol.pos.i)}
      onSwitch={fol.live ? toSlides : toLive}
      onReserve={openReserve}
      onPrev={fol.live ? backToFrom : goPrev}
      onNext={fol.live ? toSlides : goNext}
      onRestart={restart}
      canPrev={fol.live || fol.pos.i > 0 || fol.pos.step > 0}
      canNext={fol.live || !Fo.atEnd(DECK, fol.pos)}
      flash={flash}
    />
  );
  const reserveView = reserve.open && <ReserveView shown={reserve.shown} onShow={(n) => setReserve({ open: true, shown: n })} onClose={closeReserve} />;
  if (!fol.live)
    return (
      <div className="praes praes--folien">
        <FolienView
          pos={fol.pos}
          active={!reserve.open}
          onNext={goNext}
          onPrev={goPrev}
          onRestart={restart}
          onGo={(p) => setFol({ pos: p, live: false, from: null })}
          onLive={toLive}
          onReserve={openReserve}
          onTimer={timer.toggle}
        />
        {dock}
        {reserveView}
        <span className="sr-only" role="status" aria-live="polite">
          {said}
        </span>
      </div>
    );
  return (
    <div className={`praes${hasDeck ? ' praes--live' : ''}`}>
      <DemoBar ws={ws} dispatch={dispatch} praes={{ full: false, onToggle: props.onFull }} />
      <main className="praes__main" aria-label={R.praesRegion}>
        <div className="praes__zoom">
          <h1 className="praes__h" ref={liveHead} tabIndex={-1}>
            {R.praesTitle}
          </h1>
          <CrmView ws={ws} dispatch={dispatch} say={say} onOpen={openCard} />
        </div>
      </main>
      {card && <FeedbackCard ws={ws} dispatch={dispatch} id={card} onOpen={setCard} onClose={closeCard} />}
      {/* V348: Erklär-Modus (Knopf „Erklären“ in der Demo-Leiste, Alt/⌥+?) – ohne Hilfe-Seite, die Karte erklärt alles */}
      <ExplainMode onHelp={() => undefined} say={say} />
      {dock}
      {reserveView}
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
