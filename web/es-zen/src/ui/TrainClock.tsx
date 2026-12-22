/**
 * A449 (Enrico 21.12. 18:46 „dass der Timer für das Training offensichtlich mit läuft. Nimm dafür die Flip Uhr … dass sie nie aus dem Sichtfeld
 * verschwinden darf“): Trainingsuhr mit den Klapptafeln aus E-Sources. Steht im Fenster fest über der Liste (`Sheet`), in jedem anderen
 * Fenster ebenso, und auf den Seiten unten als Knopf zurück ins Training. Zählt mit der Uhr, nicht mit Takten – nach dem Sperren stimmt sie sofort.
 */
import { type ReactNode, useEffect, useState } from 'react';
import { Flap } from '../../../src/components/Flap';
import { type RunClock, runMs, runSay, runText, type TrainRun, useRun } from '../model/trainRun';

/** A451: Angehalten bleibt die gemessene Zeit stehen */
export function FlipTime({ run }: { run: RunClock }) {
  const { since } = run;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (since === null) return; const tick = () => setNow(Date.now()); tick(); const t = window.setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick); return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [since]);
  const got = runMs(run, now); const ms = got ?? 0; const l = [...runText(ms)];
  return <span className="tclock__time" role="timer" aria-label={since === null ? (got === null ? 'Trainingsuhr steht' : `Trainingsuhr angehalten, gelaufen ${runSay(ms).replace('seit ', '')}`) : `Training läuft ${runSay(ms)}`}><span aria-hidden="true">{l.map((c, i) => (c === ':' ? <b key={l.length - i} className="tclock__colon">:</b> : <Flap key={l.length - i} ch={c} />))}</span></span>;
}
/** Leiste zwischen Kopf und Inhalt eines Fensters – rollt nie mit */
export const ClockBar = (props: { run: RunClock; children?: ReactNode }) => <div className={props.run.since !== null ? 'tclock is-on' : runMs(props.run) !== null ? 'tclock is-held' : 'tclock'} data-fb="Trainingsuhr"><FlipTime run={props.run} /><div className="tclock__side">{props.children}</div></div>;
/** In allen anderen Fenstern, solange ein Training läuft */
export function RunBar() { const r = useRun(); return r && <ClockBar run={r}><span>Training läuft</span></ClockBar>; }
/** Auf den Seiten: unten in der Mitte, antippen führt zurück ins Training */
export function RunPill(props: { onOpen: (r: TrainRun) => void }) {
  const r = useRun(); if (!r) return null;
  return <button type="button" className="runpill" data-fb="Zurück zum laufenden Training" onClick={() => props.onOpen(r)}><FlipTime run={r} /><span>Zum Training</span></button>;
}
