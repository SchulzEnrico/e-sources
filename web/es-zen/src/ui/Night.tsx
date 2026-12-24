/** A503 (F-282): „Zu Bett gegangen“ am Abend, erstes Benutzen am Morgen, Antworten zum Schlaf. Regeln: model/night.ts */
import { Fragment, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as N from '../model/night';
import { update } from '../model/store';
import { focusSoon } from './focusSoon';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const at = (t: number) => D.clock(new Date(t));

/** Uhr für die Leiste: Um 19 Uhr erscheint der Knopf auch ohne Neuladen */
function useNow(): number {
  const [now, set] = useState(Date.now);
  useEffect(() => { const f = () => set(Date.now()); const i = window.setInterval(f, 30_000); document.addEventListener('visibilitychange', f); return () => { window.clearInterval(i); document.removeEventListener('visibilitychange', f); }; }, []);
  return now;
}

/**
 * Hält das Aufstehen fest. Am Handy zählt das Öffnen, am Rechner erst eine Bewegung in ES-zen: Dort steht die App oft die ganze Nacht offen,
 * und der Mac weckt sie auch von selbst.
 */
export function useWake(p: D.Profile, onWake: () => void): void {
  const cb = useRef(onWake); cb.current = onWake; const n = p.night;
  useEffect(() => {
    if (!N.isOpen(n) || n.up) return;
    let hit = false;
    const f = () => { if (hit || document.visibilityState !== 'visible' || !N.wakes(n, Date.now())) return; hit = true; edit(p.id, (x) => N.getUp(x, Date.now())); cb.current(); };
    const use = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    for (const e of use) window.addEventListener(e, f, { passive: true, capture: true });
    const touch = matchMedia('(hover: none)').matches;
    if (touch) { f(); document.addEventListener('visibilitychange', f); window.addEventListener('pageshow', f); }
    return () => { for (const e of use) window.removeEventListener(e, f, { capture: true }); document.removeEventListener('visibilitychange', f); window.removeEventListener('pageshow', f); };
  }, [p.id, n]);
}

export const toBed = (p: D.Profile): void => { edit(p.id, (x) => N.goToBed(x, D.newId(), Date.now())); focusSoon('.night button'); };

/** Leiste oben auf „Eintragen“ */
export function NightBar(props: { profile: D.Profile; onAsk: () => void }) {
  const { profile: p } = props; const n = p.night; const now = useNow();
  if (N.isOpen(n) && !(n.up && N.offersBed(n, now))) {
    const woke = n.woke.length ? ` Wach um ${N.wokeText(n)}.` : '';
    return (
      <section className="night" aria-label="Nacht" data-fb="Nacht">
        <p className="night__say" role="status"><Icon name="moon" size={20} /><span>{n.up ? <><b>Wie war der Schlaf?</b> Zu Bett {at(n.to)}{n.up - n.to <= N.LONG ? `, auf ${at(n.up)}` : ''}.{woke}</> : <><b>Zu Bett seit {at(n.to)}.</b>{woke} Schlaf gut!</>}</span></p>
        <div className="night__go">
          {n.up ? <><button type="button" className="btn btn--go" onClick={props.onAsk}>Beantworten</button><button type="button" className="btn" onClick={() => edit(p.id, (x) => N.stillNight(x, Date.now()))}>Noch Nacht</button></>
            : <><button type="button" className="btn" onClick={() => { edit(p.id, (x) => N.getUp(x, Date.now())); props.onAsk(); }}>Aufgestanden</button><button type="button" className="btn" onClick={() => { edit(p.id, (x) => N.closeNight(x, n.id)); focusSoon('.night button, [role="slider"][aria-label="Was möchtest du eintragen?"]'); }}><Icon name="undo" size={16} /> Rückgängig</button></>}
        </div>
      </section>
    );
  }
  if (!N.offersBed(n, now)) return null;
  return <section className="night night--ask" aria-label="Nacht" data-fb="Nacht"><button type="button" className="btn btn--wide" onClick={() => toBed(p)}><Icon name="moon" size={18} /> <span>Zu Bett gegangen<small className="soft">Hält die Uhrzeit fest. Morgen fragt ES-zen, wie der Schlaf war.</small></span></button></section>;
}

/** Antworten zum Schlaf: mehrere zugleich, alles freiwillig */
export function SleepWords(props: { profile: D.Profile; was: string[]; wc: number; onChange: (was: string[], wc: number) => void }) {
  const { was, wc, onChange } = props; const [text, setText] = useState('');
  const [own, setOwn] = useState(() => [...new Set([...N.ownWords(props.profile), ...was.filter((w) => !N.SLEEP_WORDS.includes(w))])]);
  const flip = (w: string) => onChange(N.toggleWord(was, w), wc);
  const word = N.sameWord(text, [...N.SLEEP_WORDS, ...own]);
  const add = () => { if (!word) return; if (!N.SLEEP_WORDS.includes(word) && !own.includes(word)) setOwn([...own, word]); if (!was.includes(word)) onChange(N.toggleWord(was, word), wc); setText(''); };
  const groups = [...N.SLEEP_GROUPS, ...(own.length ? [{ name: 'Eigene', words: own }] : [])];
  return (
    <div className="slept" role="group" aria-labelledby="slept-h">
      <h3 id="slept-h">Wie war der Schlaf?</h3>
      <p className="hint hint--left">Tippe an, was passt, auch mehreres. Nichts davon ist nötig.</p>
      {groups.map((g) => (
        <fieldset key={g.name} className="chips chips--even"><legend>{g.name}</legend>
          {g.words.map((w) => (
            <Fragment key={w}>
              <button type="button" className="chip" aria-pressed={was.includes(w)} onClick={() => flip(w)}>{w}</button>
              {w === N.WC && was.includes(w) && (
                <div className="slept__at slept__wc" role="group" aria-label="Wie oft zur Toilette"><span>Wie oft?</span>
                  <button type="button" className="round" aria-label="Einmal weniger" aria-disabled={wc <= 1} onClick={() => wc > 1 && onChange(was, wc - 1)}>−</button>
                  <b role="status">{wc}×</b>
                  <button type="button" className="round" aria-label="Einmal mehr" aria-disabled={wc >= 20} onClick={() => wc < 20 && onChange(was, wc + 1)}>+</button>
                </div>
              )}
              {w === N.AIR && was.includes(w) && <p className="slept__at hint hint--left">Atemnot in der Nacht gehört ärztlich abgeklärt. Ist sie stark oder wird sie schlimmer, ruf <a href="tel:112">112</a>.</p>}
            </Fragment>
          ))}
        </fieldset>
      ))}
      <div className="slept__own"><label className="field">Etwas anderes<input value={text} maxLength={40} autoComplete="off" placeholder="z. B. Nachbarn laut" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /></label><button type="button" className="btn" aria-disabled={!word} onClick={add}>Dazu</button></div>
    </div>
  );
}
