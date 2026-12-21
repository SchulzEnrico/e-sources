/**
 * A449 (Enrico 21.12. 18:46 „dass der Timer für das Training offensichtlich mit läuft. Nimm dafür die Flip Uhr … dass sie nie aus dem Sichtfeld
 * verschwinden darf“): Trainingsuhr mit den Klapptafeln aus E-Sources. Steht im Fenster fest über der Liste (`Sheet`), in jedem anderen
 * Fenster ebenso, und auf den Seiten unten als Knopf zurück ins Training. Zählt mit der Uhr, nicht mit Takten – nach dem Sperren stimmt sie sofort.
 */
import { type ReactNode, useEffect, useState } from 'react';
import { Flap } from '../../../src/components/Flap';
import { runSay, runText, type TrainRun, useRun } from '../model/trainRun';

export function FlipTime({ since }: { since: number | null }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (since === null) return; const tick = () => setNow(Date.now()); tick(); const t = window.setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick); return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [since]);
  const ms = since === null ? 0 : Math.max(0, now - since); const l = [...runText(ms)];
  return <span className="tclock__time" role="timer" aria-label={since === null ? 'Trainingsuhr steht' : `Training läuft ${runSay(ms)}`}><span aria-hidden="true">{l.map((c, i) => (c === ':' ? <b key={l.length - i} className="tclock__colon">:</b> : <Flap key={l.length - i} ch={c} />))}</span></span>;
}
/** Leiste zwischen Kopf und Inhalt eines Fensters – rollt nie mit */
export const ClockBar = (props: { since: number | null; children?: ReactNode }) => <div className={props.since === null ? 'tclock' : 'tclock is-on'} data-fb="Trainingsuhr"><FlipTime since={props.since} /><div className="tclock__side">{props.children}</div></div>;
/** In allen anderen Fenstern, solange ein Training läuft */
export function RunBar() { const r = useRun(); return r && <ClockBar since={r.since}><span>Training läuft</span></ClockBar>; }
/** Auf den Seiten: unten in der Mitte, antippen führt zurück ins Training */
export function RunPill(props: { onOpen: (r: TrainRun) => void }) {
  const r = useRun(); if (!r) return null;
  return <button type="button" className="runpill" data-fb="Zurück zum laufenden Training" onClick={() => props.onOpen(r)}><FlipTime since={r.since} /><span>Zum Training</span></button>;
}
