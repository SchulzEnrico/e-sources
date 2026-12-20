/**
 * A411 (F-282, Doc A409b W7, nach Vorschlag A): Globale Suche – Lupe im Kopf neben dem Fragezeichen.
 * Sucht in Kacheln, Mitteln (Indikation, Wirkung, „Hilft auch bei“, Erfahrung), Einträgen und Notizen, „Was mir guttut“ und Workbooks
 * (nur ohne PIN-Sperre). Ein Treffer öffnet die Stelle. Mittel, die abhängig machen können, stehen zuletzt und mit festem Satz.
 * ES-zen sagt nie, dass etwas hilft – hier steht nur, was du selbst eingetragen hast, nie Menge oder Uhrzeit eines Mittels.
 */
import { useId } from 'react';
import { Icon } from '../../../src/components/Icon';
import type { IconName } from '../../../src/workspace/icons';
import * as D from '../model/data';
import { RISKY_NOTE } from '../model/good';
import * as S from '../model/search';
import { useShut } from './Pin';
import { Sheet } from './Sheet';

const ICON: Record<S.FindGroup, IconName> = { kacheln: 'slot', gut: 'catHeart', eintraege: 'note', workbooks: 'doc', mittel: 'catHealth', risky: 'catHealth' };

export function SearchSheet(props: { profile: D.Profile; today: string; q: string; onQ: (q: string) => void; onPick: (t: S.Target) => void; onClose: () => void }) {
  const { profile: p } = props; const uid = useId(); const locked = useShut(p);
  const found = S.findAll(p, props.q, { today: props.today, locked });
  const groups = S.grouped(found); const short = props.q.trim() !== '' && props.q.replace(/\s/g, '').length < S.FIND_MIN;
  return (
    <Sheet title="Suchen" place="Suchen" sub="In allem, was du eingetragen hast" onClose={props.onClose}>
      <label className="field find__field" htmlFor={`${uid}-q`}>Wonach suchst du?
        <input id={`${uid}-q`} data-first="" type="search" value={props.q} autoComplete="off" enterKeyHint="search" placeholder="z. B. Unruhe, Kamillentee, Zopiclon" aria-describedby={`${uid}-n`} onChange={(e) => props.onQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); props.onClose(); } }} /* A413: preventDefault hält das Suchwort (Lehre 247), verhindert aber auch das Schließen des <dialog> – darum selbst schließen (Lehre 250) */ />
      </label>
      <p id={`${uid}-n`} className="hint hint--left" role="status">{props.q.trim() === '' ? S.FIND_HINT_EMPTY : short ? `Bitte mindestens ${S.FIND_MIN} Zeichen.` : found.length ? `${found.length} ${found.length === 1 ? 'Treffer' : 'Treffer'}` : 'Nichts gefunden.'}</p>
      {locked && <p className="hint hint--left">Workbooks sind gesperrt und werden nicht durchsucht – bis auf „Wenn es zu viel wird“.</p>}
      {groups.map((g) => (
        <section key={g.group} className={`find__group find__group--${g.group}`} aria-label={S.GROUP_NAME[g.group]} data-fb={`Suche: ${S.GROUP_NAME[g.group]}`}>
          <h3>{S.GROUP_NAME[g.group]}</h3>
          {g.group === 'risky' && <p className="good__risky" role="note">{RISKY_NOTE}</p>}
          <ul className="rows">{g.items.map((f) => (
            <li key={f.key} className="row"><button type="button" onClick={() => props.onPick(f.to)} aria-label={`${f.title}, ${f.sub} – öffnen`}>
              <span className="row__time"><Icon name={ICON[f.group]} size={16} /></span><span className="row__what"><b>{f.title}</b><small>{f.sub}</small></span>
            </button></li>
          ))}</ul>
          {g.more > 0 && <p className="hint hint--left">… und {g.more} weitere. Mit einem genaueren Wort findest du sie.</p>}
        </section>
      ))}
    </Sheet>
  );
}
