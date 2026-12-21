/**
 * A425 (F-282, Doc A424b O1–O12): Reiter „Oft genutzt“ am rechten Rand und das Fenster dazu.
 * Enrico 20.12. 18:12: „Mach das intuitiv, übersichtlich und leicht zu handhaben … wie ein Reiter irgendwo an der Seite, dass man das
 * schnell aufmachen kann und dann einen Schnelleintrag machen kann.“
 * Oben „Angeheftet“ (eigene Reihenfolge, ziehen oder Pfeiltasten am Griff), darunter „Oft genutzt“ (von selbst, höchstens 12).
 * Keine Zahlen (O11). Meldungen am Ort, höchstens 2 Sekunden. Fokus fällt nie auf `body` (Lehre 287).
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as M from '../model/meds';
import * as O from '../model/often';
import { update } from '../model/store';
import { Sheet } from './Sheet';

const SAID_MS = 2000;
export const OFTEN_KEY = 'KeyO';

/**
 * O2, A427 (Enrico 20.12. 19:26 „Der Reiter da an der Seite gefällt mir nicht. Er macht auch das Fenster kleiner. mach mal irgendwo auf den Startbildschirm einen neuen Button“):
 * Knopf oben auf der Seite „Eintragen“ statt Reiter am Rand; Alt/⌥+O öffnet weiter von überall. `id="often-tab"` bleibt Rückweg für den Fokus.
 * A434 (Enrico 21.12. 07:09 „viel zu groß und auch viel zu unauffällig … rechts neben das Scrollrad“): klein, gefüllt im Orange der Ringe, neben dem Bereichs-Rad.
 */
export function OftenButton(props: { open: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="often-open" id="often-tab" data-fb="Knopf Oft genutzt" aria-haspopup="dialog" aria-expanded={props.open} title="Oft genutzt: Angeheftetes, Häufiges und der Medikamenten-Plan (Alt/⌥+O)" onClick={props.onOpen}>
      <Icon name="pin" size={18} /><span>Oft genutzt</span>
    </button>
  );
}
/** O8: kleine Stecknadel auf einer Kachel; der Vorlesetext steht in der Kachel selbst („angeheftet“) */
export function PinMark(props: { on: boolean }) {
  return props.on ? <span className="pinmark" aria-hidden="true"><Icon name="pin" size={12} /></span> : null;
}
export const pinSay = (on: boolean): string => (on ? ', angeheftet' : '');

type Said = { key: string; text: string; undo?: () => void } | null;

export function OftenSheet(props: { profile: D.Profile; today: string; /** gerade eingetragen (Schnelleintrag, O9) */ said?: string; /** A426: ohne Eintrag geschlossen – Fokus zurück auf diese Kachel */ back?: string; /** A427: aus der Zeile „aus dem Plan“ geöffnet – Fokus auf dieses Mittel im Plan oben (Kennung, Uhrzeit) */ med?: { id: string; slot?: string }; /** A425 (Enrico 18:28): Medikamenten-Plan des Tages mit „Genommen“ – stand vorher in der Tagesansicht */ plan?: React.ReactNode; onOpen: (key: string) => void; onClose: () => void }) {
  const p = props.profile; const o = O.oftenOf(p, props.today);
  const [said, setSaid] = useState<Said>(props.said ? { key: props.said, text: 'Eingetragen' } : null);
  const t = useRef(0);
  /** A435 (Enrico 21.12. 07:49 „nur halb so breit … zweireihig nebeneinander“): Kacheln in zwei Spalten; Stecknadel und Auge erst nach „Anheften oder lösen“ */
  const [sort, setSort] = useState(false);
  const say = (x: Said) => { setSaid(x); window.clearTimeout(t.current); if (x) t.current = window.setTimeout(() => setSaid(null), SAID_MS); };
  useEffect(() => { if (props.said) { say({ key: props.said, text: 'Eingetragen' }); window.setTimeout(() => document.querySelector<HTMLElement>(`[data-often="${CSS.escape(props.said!)}"] .often__tile`)?.focus(), 30); } else if (props.med) window.setTimeout(() => { const rows = [...document.querySelectorAll<HTMLElement>(`[data-medrow="${CSS.escape(props.med!.id)}"]`)]; (rows.find((r) => r.dataset.slot === (props.med!.slot ?? '')) ?? rows[0])?.querySelector<HTMLElement>('.btn--take')?.focus(); }, 30); else if (props.back) window.setTimeout(() => document.querySelector<HTMLElement>(`[data-often="${CSS.escape(props.back!)}"] .often__tile`)?.focus(), 30); return () => window.clearTimeout(t.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const edit = (f: (x: D.Profile) => D.Profile) => update((s) => D.editProfile(s, p.id, f));
  const head = (id: string) => window.setTimeout(() => document.getElementById(id)?.focus(), 0);
  /** A438: nach Anheften, Lösen, Ausblenden und „Rückgängig“ auf die Kachel, um die es ging – steht sie nicht mehr oben, auf die Überschrift, die es sicher gibt */
  const toTile = (key: string) => window.setTimeout(() => (document.querySelector<HTMLElement>(`[data-often="${CSS.escape(key)}"] .often__tile`) ?? document.getElementById('often-auto-h'))?.focus(), 0);
  const pinIt = (x: O.Item) => { edit((y) => O.pin(y, x.key)); say({ key: x.key, text: `Angeheftet: ${x.name}`, undo: () => { edit((y) => O.unpin(y, x.key)); toTile(x.key); } }); toTile(x.key); };
  const unpinIt = (x: O.Item) => { edit((y) => O.unpin(y, x.key)); say({ key: 'pinned', text: `Gelöst: ${x.name}`, undo: () => { edit((y) => O.pin(y, x.key)); toTile(x.key); } }); toTile(x.key); };
  const hideIt = (x: O.Item) => { head('often-auto-h'); edit((y) => O.hideHere(y, x.key)); say({ key: 'auto', text: `Ausgeblendet: ${x.name}`, undo: () => { edit((y) => O.showHere(y, x.key)); toTile(x.key); } }); };
  /** A437: Meldung in der Zeile der Überschrift, fester Platz – vorher unter der Kachel: „Rückgängig“ brach mitten im Wort um, alles darunter rutschte weg (Lehre 304) */
  const inPinned = !!said && o.pinned.length > 0 && (said.key === 'pinned' || o.pinned.some((x) => x.key === said.key));
  const note = (here: boolean) => <p className="medday__said often__said" role="status">{said && here && (!said.undo && [...o.pinned, ...o.auto].some((x) => x.key === said.key) ? <span className="sr">{said.text}</span> : <><Icon name="check" size={16} /> <span>{said.text}</span>{said.undo && <button type="button" className="link" onClick={() => { said.undo!(); say(null); }}>Rückgängig</button>}</>)}</p>; // „Eingetragen“ steht in der Kachel, hier nur für den Bildschirmleser

  const row = (x: O.Item, pinned: boolean) => {
    const med = x.area === 'medikamente'; // A436 (Enrico 21.12. 08:23): Farbe nur noch bei Medikamenten, als Streifen links – alles andere neutral
    return (
      <li key={x.key} data-often={x.key} className={`often__row${sort ? '' : ' often__row--tile'}${pinned ? ' often__row--pin' : ''}`}>
        <button type="button" className={`tile often__tile${med ? ' often__tile--med' : ''}`} style={med ? ({ '--med': M.groupColor(x.group) } as React.CSSProperties) : undefined} data-fb="Kachel in Oft genutzt"
          aria-label={`${x.name}, ${O.AREA_NAME[x.area]}${pinned ? ', angeheftet' : ''} – eintragen`} onClick={() => props.onOpen(x.key)}>
          <span className="tile__name">{x.name}</span>{said?.key === x.key && !said.undo ? <small className="often__area is-said"><Icon name="check" size={12} />{said.text}</small> : <small className="often__area">{O.AREA_NAME[x.area]}</small>}
        </button>
        {!sort ? null : pinned
          ? <button type="button" className="round often__act is-on" aria-label={`„${x.name}“ lösen`} title="Lösen" onClick={() => unpinIt(x)}><Icon name="pin" size={18} /></button>
          : <>
            <button type="button" className="round often__act" aria-label={`„${x.name}“ anheften`} title="Anheften" onClick={() => pinIt(x)}><Icon name="pin" size={18} /></button>
            <button type="button" className="round often__act" aria-label={`„${x.name}“ hier nicht zeigen`} title="Hier nicht zeigen" onClick={() => hideIt(x)}><Icon name="hide" size={18} /></button>
          </>}
      </li>
    );
  };
  // „Weitere anheften“: alles, was weder angeheftet noch oben steht, nach Bereichen
  const areas = (Object.keys(O.AREA_NAME) as O.OftenArea[]).map((a) => ({ a, l: o.rest.filter((x) => x.area === a && !O.isHidden(p, x.key)) })).filter((x) => x.l.length);
  return (
    <Sheet side place="Oft genutzt" title="Oft genutzt" sub="Antippen und eintragen" onClose={props.onClose}>
      {props.plan}
      {o.pinned.length > 0 && <>
        <div className="often__head"><h3 id="often-pinned-h" tabIndex={-1}>Angeheftet</h3>{note(inPinned)}</div>
        <ul className={sort ? 'often__list' : 'often__list often__list--two'} aria-labelledby="often-pinned-h">{o.pinned.map((x) => row(x, true))}</ul>
      </>}
      <div className="often__head"><h3 id="often-auto-h" tabIndex={-1}>Oft genutzt</h3>{note(!inPinned)}</div>
      <p className="hint hint--left">Von selbst nach deinen Einträgen der letzten 30 Tage.</p>
      {o.auto.length > 0
        ? <ul className={sort ? 'often__list' : 'often__list often__list--two'} aria-labelledby="often-auto-h">{o.auto.map((x) => row(x, false))}</ul>
        : <p className="hint hint--left">Noch nichts. Was du öfter einträgst, steht danach hier. Anheften kannst du unten oder an jeder Kachel (lange drücken, Maus: Rechtsklick).</p>}
      {o.pinned.length + o.auto.length > 0 && <p className="often__sort"><button type="button" className="btn" aria-pressed={sort} onClick={() => setSort(!sort)}><Icon name={sort ? 'check' : 'pin'} size={16} /> {sort ? 'Fertig' : 'Anheften oder lösen'}</button></p>}
      {areas.length > 0 && (
        <details className="more often__more">
          <summary>Weitere Kacheln anheften</summary>
          {areas.map(({ a, l }) => (
            <fieldset key={a} className="chips chips--even often__pick"><legend>{O.AREA_NAME[a]}</legend>
              {l.map((x) => <button key={x.key} type="button" className="chip" aria-label={`„${x.name}“ anheften`} onClick={() => pinIt(x)}><Icon name="pin" size={14} />{x.name}</button>)}
            </fieldset>
          ))}
          <p className="hint hint--left">Schlaf- und Beruhigungsmittel, Opioide, Pregabalin oder Gabapentin, Stimulanzien, kombinierte Schmerzmittel und Drogen erscheinen hier nie von selbst – nur, wenn du sie anheftest.</p>
        </details>
      )}
      {o.hidden.length > 0 && (
        <details className="more often__more">
          <summary>Hier nicht gezeigt</summary>
          <ul className="order" aria-label="Hier nicht gezeigt">
            {o.hidden.map((x) => <li key={x.key}><span>{x.name}<small className="soft"> · {O.AREA_NAME[x.area]}</small></span><button type="button" className="btn" aria-label={`„${x.name}“ wieder zeigen`} onClick={() => { head('often-auto-h'); edit((y) => O.showHere(y, x.key)); say({ key: 'auto', text: `Wieder da: ${x.name}` }); }}><Icon name="show" size={16} /> Wieder zeigen</button></li>)}
          </ul>
        </details>
      )}
    </Sheet>
  );
}
