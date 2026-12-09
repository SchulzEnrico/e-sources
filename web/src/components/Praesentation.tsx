/**
 * V337 (F-280, Doc P-02 V336 Option D): Präsentationsfassung für den 17.12. – nur die CRM-Sicht über den ganzen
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
  return (
    <div className="praes">
      <DemoBar ws={ws} dispatch={dispatch} praes={{ full: false, onToggle: props.onFull }} />
      <main className="praes__main" aria-label={R.praesRegion}>
        <div className="praes__zoom">
          <h1 className="praes__h">{R.praesTitle}</h1>
          <CrmView ws={ws} dispatch={dispatch} say={say} onOpen={openCard} />
        </div>
      </main>
      {card && <FeedbackCard ws={ws} dispatch={dispatch} id={card} onOpen={setCard} onClose={closeCard} />}
      {/* V348: Erklär-Modus (Knopf „Erklären“ in der Demo-Leiste, Alt/⌥+?) – ohne Hilfe-Seite, die Karte erklärt alles */}
      <ExplainMode onHelp={() => undefined} say={say} />
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
