/**
 * A409 (F-282, Enrico 20.12. 07:15 „Das soll auch eine Grundfunktion in allen Kacheln sein“, 07:21 „Jede Angabe und Einstellung in einer Kachel muss
 * anpassbar und dann die Änderungen speicherbar sein“): ein Baustein „Änderungen übernehmen“ für alle Kacheln.
 * Aktiv und rot umrandet nur, wenn etwas vom gespeicherten Stand abweicht (`differs`). Die Meldung steht am Knopf, höchstens 2 s, der Fokus bleibt.
 * Nie still ignorieren: `onApply` gibt immer einen Text zurück – auch „Nicht übernommen: …“, nie „geändert ✓“ ohne Änderung.
 * Wer das Fenster mit offenen Änderungen verlassen will, bekommt `warn`: „Noch nicht übernommen“ mit „Verwerfen“.
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';

export const APPLY = 'Änderungen übernehmen';
export const NOT_YET = 'Noch nicht übernommen.';
export const SAID_MS = 2000;

export function ApplyChanges(props: { label: string; differs: boolean; onApply: () => string; hint?: ReactNode; children?: ReactNode; /** A410: Felder, die der Knopf übernimmt, stehen über ihm (vorher stand „Name der Kachel“ darunter) */ lead?: ReactNode; fb?: string; /** Fenster sollte zu, obwohl noch etwas offen ist */ warn?: boolean; onDiscard?: () => void }) {
  const [said, setSaid] = useState(''); const t = useRef(0); useEffect(() => () => window.clearTimeout(t.current), []);
  const go = () => { if (!props.differs) return; const m = props.onApply(); setSaid(m); window.clearTimeout(t.current); t.current = window.setTimeout(() => setSaid(''), SAID_MS); };
  return (
    <div className="tileapply" role="group" aria-label={props.label} data-fb={props.fb ?? 'Kachel ändern'}>
      {props.lead}
      <button type="button" className={`btn tileapply__go${props.differs ? ' is-changed' : ''}`} aria-disabled={!props.differs} onClick={go}><Icon name="check" size={16} /> {APPLY}</button> <span role="status" className="order__said">{said}</span>
      {props.warn && props.differs && <p className="err" role="alert">{NOT_YET} {props.onDiscard && <button type="button" className="link" onClick={props.onDiscard}>Verwerfen</button>}</p>}
      {props.hint && <p className="hint hint--left">{props.hint}</p>}
      {props.children}
    </div>
  );
}
/** Fenster mit Knopf „Fertig“: offene Änderungen nicht still verwerfen – erst hinweisen und den Knopf zeigen */
export const focusApply = (): void => { window.setTimeout(() => document.querySelector<HTMLElement>('dialog.sheet .tileapply__go')?.focus(), 0); };
