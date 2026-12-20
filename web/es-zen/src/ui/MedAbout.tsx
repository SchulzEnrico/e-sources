/**
 * A410 (F-282, Doc A409b W1–W6, Enrico 20.12. 07:58 und 08:25): „Über dieses Mittel“ im Fenster „Etwas genommen“ – nicht auf der Kachel.
 * Indikation (mit Quelle), Wirkung und „Hilft auch bei“: mehrere mit Komma, jede Angabe mit „seit“, Entferntes bleibt im Verlauf.
 * Dazu „Meine Erfahrung“ und „Frühere Notizen“ zu diesem Mittel (die Notiz einer Einnahme bleibt bei der Einnahme). Gespeichert wird
 * nur mit „Änderungen übernehmen“ (Baustein A409). Schutzregel A362/A380: ES-zen trägt nie selbst etwas ein und sagt nie, dass etwas hilft.
 */
import { useId, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as I from '../model/medInfo';
import * as M from '../model/meds';
import * as G from '../model/good';
import { ASK_THERE, FUER_SRC } from '../model/medLabel';
import { current, update } from '../model/store';
import { ApplyChanges } from './Apply';
import { ExpPart } from './Good';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const short = (d: string) => { if (!d) return ''; const [y, m, t] = d.split('-'); return `${t}.${m}.${y}`; };
const srcName = (s?: I.InfoSrc) => FUER_SRC.find((x) => x.id === s)?.name;

function InfoField(props: { k: I.InfoKey; items: I.InfoItem[]; today: string; onChange: (l: I.InfoItem[]) => void }) {
  const { k, items, today } = props; const uid = useId();
  const [text, setText] = useState(''); const [src, setSrc] = useState<I.InfoSrc>('packung');
  const now = I.nowOf(items); const past = items.filter((i) => i.to);
  const add = () => { const t = I.splitList(text); if (!t.length) return; props.onChange(I.setList(items, [...now.map((i) => i.text), ...t], today, k === 'ind' ? src : undefined)); setText(''); };
  const drop = (x: I.InfoItem) => props.onChange(I.setList(items, now.filter((i) => i !== x).map((i) => i.text), today));
  return (
    <fieldset className="about__field" data-fb={`Über dieses Mittel: ${I.INFO_LABEL[k]}`}>
      <legend>{I.INFO_LABEL[k]}</legend>
      <p className="hint hint--left">{I.INFO_HINT[k]}</p>
      {now.length > 0
        ? <ul className="chips about__now">{now.map((i) => <li key={i.text} className="chip about__item"><span>{i.text}{k === 'ind' && srcName(i.src) ? <small> · {srcName(i.src)}</small> : null}{i.from ? <small> · seit {short(i.from)}</small> : null}</span>
            <button type="button" className="about__x" aria-label={`„${i.text}“ entfernen – bleibt im Verlauf`} onClick={() => drop(i)}><Icon name="close" size={14} /></button></li>)}</ul>
        : <p className="soft">Noch nichts eingetragen.</p>}
      <div className="about__add">
        <label className="field" htmlFor={`${uid}-t`}>Neu (mehrere mit Komma)<input id={`${uid}-t`} value={text} autoComplete="off" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /></label>
        <button type="button" className="btn" disabled={!I.splitList(text).length} onClick={add}><Icon name="plus" size={16} /> Hinzufügen</button>
      </div>
      {k === 'ind' && <fieldset className="chips chips--even about__src"><legend>Woher steht das?</legend>{FUER_SRC.map((s) => <button key={s.id} type="button" className="chip" aria-pressed={src === s.id} onClick={() => setSrc(s.id)}>{s.name}</button>)}</fieldset>}
      {k === 'ind' && <p className="hint hint--left">{ASK_THERE}</p>}
      {past.length > 0 && <details className="more about__past"><summary>Verlauf ({past.length})</summary>
        <ul className="rows">{past.map((i, n) => <li key={n} className="row"><span>{i.text}{i.from ? ` · seit ${short(i.from)}` : ''} · bis {short(i.to!)}</span></li>)}</ul></details>}
    </fieldset>
  );
}

export function MedAbout(props: { profile: D.Profile; id: string; today: string }) {
  const { profile: p, id, today } = props;
  const holder = M.infoHolder(p, id);
  const [draft, setDraft] = useState(() => I.listsOf(holder ?? {}));
  const [open, setOpen] = useState(false);
  if (!holder || !M.medsOk(p)) return null;
  const saved = I.listsOf(holder);
  const differs = !I.sameLists(draft, saved);
  const apply = (): string => {
    let hit = false; edit(p.id, (y) => { const r = M.setInfoLists(y, id, draft); hit = r !== y; return r; });
    if (!hit) return 'Nicht übernommen: Mittel nicht gefunden. Bitte die Seite neu laden.';
    const now = M.infoHolder(current().profiles.find((y) => y.id === p.id) ?? p, id); if (now) setDraft(I.listsOf(now));
    return 'Für dieses Mittel gespeichert ✓';
  };
  // W5/W6: Notizen früherer Einnahmen desselben Mittels (gleicher Name) – nur zum Lesen und zum Übernehmen auf Antippen
  const name = holder.name.trim().toLocaleLowerCase('de');
  const notes = (p.meds?.once ?? []).filter((o) => !o.gone && o.note?.trim() && o.name.trim().toLocaleLowerCase('de') === name).sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time)).slice(0, 10);
  const ind = I.nowText(saved.ind);
  return (
    <details className="more about" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)} data-fb="Über dieses Mittel">
      <summary>Über dieses Mittel{ind ? <span className="about__sum"> · Indikation: {ind}</span> : null}</summary>
      {G.RISKY.includes(holder.group ?? '') && <p className="good__risky" role="note">{G.RISKY_NOTE}</p>}
      {I.INFO_KEYS.map((k) => <InfoField key={k} k={k} items={draft[k]} today={today} onChange={(l) => setDraft({ ...draft, [k]: l })} />)}
      <ApplyChanges label="Über dieses Mittel ändern" fb="Über dieses Mittel" differs={differs} onApply={apply}
        hint="Änderst du oben etwas, ist der Knopf rot umrandet. Erst damit wird es gespeichert. Entferntes bleibt im Verlauf." />
      <ExpPart profile={p} of={id} today={today} />
      {notes.length > 0 && <section className="about__notes" aria-label="Frühere Notizen">
        <h4>Frühere Notizen</h4>
        <p className="hint hint--left">Notizen deiner Einnahmen dieses Mittels. Steht darin, wofür es ist, kannst du es als Indikation übernehmen.</p>
        <ul className="rows">{notes.map((o) => <li key={o.id} className="row about__note"><span><b>{short(o.day)}{o.time ? `, ${o.time}` : ''}</b> {o.note}</span>
          <button type="button" className="btn" onClick={() => { setDraft({ ...draft, ind: I.setList(draft.ind, [...I.nowOf(draft.ind).map((i) => i.text), ...I.splitList(o.note!)], today, 'selbst') }); setOpen(true); }}>Als Indikation übernehmen</button></li>)}</ul>
      </section>}
    </details>
  );
}
