/**
 * A439 (Enrico 21.12. 10:29 „weil wir die Namen geändert haben. Finde dafür eine Lösung“): gleiche Mittel zusammenzählen –
 * auf der Seite „Medikamente“ und im Fenster „Was soll in den Bericht?“, beide Male derselbe Baustein. Rechnung in model/medSame.ts.
 * Die Einträge bleiben, wie sie sind; jede Verbindung lässt sich wieder trennen. Meldungen am Ort, höchstens 2 s.
 */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as M from '../model/meds';
import * as S from '../model/medSame';
import { update } from '../model/store';
import { focusSoon } from './focusSoon';
import { useNote } from './Meds';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const short = (d: string) => `${d.slice(8)}.${d.slice(5, 7)}.`;
/** „5 Tage: 15.12., 16.12. …“ – die letzten zuerst sichtbar, damit man erkennt, welche Einträge gemeint sind */
export const daysText = (l: string[]): string => `${l.length} ${l.length === 1 ? 'Tag' : 'Tage'}: ${l.length > 6 ? '… ' : ''}${l.slice(-6).map(short).join(', ')}`;
const art = (g: string): string => M.MED_GROUPS.find((x) => x.id === g)?.name ?? '';

/** Nach dem Umbenennen: gehören die früheren Einträge dazu? */
export function SameAsk({ profile: p }: { profile: D.Profile }) {
  const l = S.asksOf(p); const near = S.nearsOf(p).filter((x) => !l.some((y) => y.from === x.from.key)).slice(0, 3); /* A440: höchstens drei Fragen auf einmal */ if (!l.length && !near.length) return null; const names = S.namesOf(p);
  const reply = (f: (y: D.Profile) => D.Profile) => { edit(p.id, f); focusSoon('.sameask button, .medsame > summary'); };
  const answer = (id: string, yes: boolean) => { edit(p.id, (y) => S.answerSame(y, id, yes)); focusSoon('.sameask button, .medsame > summary'); };
  return <>{l.map((x) => (
    <div key={x.id} className="ask sameask" role="group" aria-label={`Gehört „${x.was}“ zu „${x.name}“?`} data-fb="Gleiches Mittel?">
      <p><b>„{x.was}“</b> ({daysText(names.find((n) => n.key === x.from)?.days ?? [])}): Ist das dasselbe Mittel wie <b>„{x.name}“</b>? Dann zählt der Bericht beides zusammen.</p>
      <button type="button" className="btn" onClick={() => answer(x.id, true)}><Icon name="check" size={16} /> Ja, dasselbe Mittel</button>
      <button type="button" className="btn" onClick={() => answer(x.id, false)}>Nein, getrennt lassen</button>
    </div>
  ))}{near.map(({ from, to }) => (
    <div key={`${from.key}>${to.key}`} className="ask sameask" role="group" aria-label={`Gehört „${from.name}“ zu „${to.name}“?`} data-fb="Gleiches Mittel?">
      <p>Die Namen sind fast gleich: <b>„{from.name}“</b> ({daysText(from.days)}) und <b>„{to.name}“</b>{to.days.length ? ` (${daysText(to.days)})` : ' (im Plan)'}. Ist das dasselbe Mittel? Dann zählt der Bericht beides zusammen.</p>
      <button type="button" className="btn" onClick={() => reply((y) => S.joinSame(y, from, to))}><Icon name="check" size={16} /> Ja, dasselbe Mittel</button>
      <button type="button" className="btn" onClick={() => reply((y) => S.notSame(y, from, to))}>Nein, getrennt lassen</button>
    </div>
  ))}</>;
}

/** Alle eingetragenen Namen mit ihren Tagen: antippen, was dasselbe ist, Namen wählen, zusammenzählen */
export function SamePart({ profile: p }: { profile: D.Profile }) {
  const [on, setOn] = useState<string[]>([]); const [to, setTo] = useState(''); const [said, say] = useNote();
  const same = S.samesOf(p); const all = S.namesOf(p); const joined = all.flatMap((n) => { const s = same.find((x) => x.from === n.key && x.is === 'yes'); return s ? [{ n, s }] : []; });
  const free = all.filter((n) => !joined.some((j) => j.n.key === n.key)).sort((a, b) => art(a.group).localeCompare(art(b.group), 'de')); /* gleiche Art beieinander, darin die zuletzt genommenen zuerst */ const chosen = free.filter((n) => on.includes(n.key));
  const known = new Map<string, string>(); for (const x of [...chosen, ...free]) known.set(x.key, x.name);
  for (const x of [...M.tilesOfMeds(p), ...M.medsOf(p).map((m) => ({ name: m.name, str: m.strength, group: m.group ?? 'med' }))]) { const k = S.nameKey(x.name, x.group, x.str); if (!known.has(k) && !joined.some((j) => j.n.key === k)) known.set(k, x.name); }
  const goal = known.has(to) ? to : chosen.length > 1 ? (chosen.find((x) => !x.key.startsWith('~')) ?? chosen[0]!).key : ''; const ready = !!goal && chosen.some((x) => x.key !== goal);
  if (!all.length) return null;
  const join = () => { if (!ready) return; const name = known.get(goal)!; edit(p.id, (y) => chosen.reduce((q, x) => S.joinSame(q, x, { key: goal, name }), y)); say(`Zählt jetzt zusammen: ${name}`); setOn([]); setTo(''); focusSoon('.medsame > summary'); };
  return (
    <details className="more medsame" data-fb="Gleiche Mittel zusammenzählen">
      <summary>Gleiche Mittel zusammenzählen</summary>
      <p className="hint hint--left">Steht ein Mittel unter verschiedenen Namen da, zum Beispiel weil du es umbenannt hast? Tippe alle Namen an, die dasselbe Mittel sind. Der Bericht zählt sie dann zusammen. Deine Einträge bleiben, wie sie sind.</p>
      <fieldset className="chips medsame__pick"><legend>Was ist dasselbe Mittel?</legend>
        {free.map((n) => <button key={n.key} type="button" className="chip" aria-pressed={on.includes(n.key)} onClick={() => setOn(on.includes(n.key) ? on.filter((k) => k !== n.key) : [...on, n.key])}><span>{n.key.startsWith('~') ? `${n.name} (ohne Namen)` : n.name}<small className="soft">{n.key.startsWith('~') ? '' : `${art(n.group)} · `}{daysText(n.days)}</small></span></button>)}
      </fieldset>
      {chosen.length > 0 && <>
        <label className="field">Im Bericht heißt es<select value={goal} onChange={(e) => setTo(e.target.value)}>{!goal && <option value="">Bitte wählen</option>}{[...known].map(([k, name]) => <option key={k} value={k}>{k.startsWith('~') ? `${name} (ohne Namen)` : name}</option>)}</select></label>
        <button type="button" className="btn btn--go" aria-disabled={!ready || undefined} onClick={join}><Icon name="check" size={16} /> Zusammenzählen</button>
        {!ready && <p className="hint hint--left">Tippe noch einen zweiten Namen an oder wähle, wie das Mittel im Bericht heißen soll.</p>}
      </>}
      <p className="took" role="status">{said && <><Icon name="check" size={16} /> {said}</>}</p>
      {joined.length > 0 && <><h4>Zählt zusammen</h4><ul className="order">{joined.map(({ n, s }) => <li key={s.id}><span>„{n.name}“ zählt zu <b>{S.goalOf(same, n.key).name}</b><small className="tile__sub">{daysText(n.days)}</small></span><button type="button" className="btn" aria-label={`„${n.name}“ wieder getrennt zählen`} onClick={() => { edit(p.id, (y) => S.answerSame(y, s.id, false)); say(`Wieder getrennt: ${n.name}`); focusSoon('.medsame > summary'); }}>Trennen</button></li>)}</ul></>}
    </details>
  );
}
