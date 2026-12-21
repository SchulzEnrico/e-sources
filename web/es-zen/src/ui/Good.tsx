/**
 * A381 (F-282, Doc A380 „ES-zen: Was mir guttut“, GT1–GT9): Sammlung „Was mir guttut“, „Meine Erfahrung“ am Mittel und die Suche
 * im Fenster „Wenn es zu viel wird“. Nur deine Worte mit Datum – ES-zen sagt nie, dass etwas hilft, nennt nie eine Menge (GT3),
 * Mittel, die abhängig machen können, stehen nie oben und immer mit festem Satz (GT4). Meldungen am Ort, höchstens 2 Sekunden.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as G from '../model/good';
import * as M from '../model/meds';
import { ASK_THERE, FUER_SRC } from '../model/medLabel';
import { update } from '../model/store';
import { focusSoon } from './focusSoon';
import { Sheet } from './Sheet';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
const short = (d: string) => { const [y, m, t] = d.split('-'); return `${t}.${m}.${y}`; };
function useNote(): [string, (t: string) => void] {
  const [t, setT] = useState(''); const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [t, (x) => { setT(x); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setT(''), 2000); }];
}
const groupName = (g?: string) => M.MED_GROUPS.find((x) => x.id === (g ?? 'med'))?.name ?? 'Medikament';
const helpName = (h?: string) => G.HELP.find((x) => x.id === h)?.name;

// ---------------------------------------------------------------- Ein Treffer (GT3)
function ExpLines({ exps, max = 3 }: { exps: M.Exp[]; max?: number }) {
  const line = (e: M.Exp) => <li key={e.id}><span className="good__day">{short(e.day)}</span> {e.text}{helpName(e.help) && <em> – {helpName(e.help)}</em>}</li>;
  if (!exps.length) return null;
  return <>
    <ul className="plain good__exps" aria-label="Deine Erfahrungen">{exps.slice(0, max).map(line)}</ul>
    {exps.length > max && <details className="medset__old"><summary>Alle {exps.length} Erfahrungen</summary><ul className="plain good__exps">{exps.slice(max).map(line)}</ul></details>}
  </>;
}
export function GoodHit({ hit }: { hit: G.Hit }) {
  const tags = (hit.kind === 'good' ? hit.item.tags : hit.med.tags) ?? [];
  if (hit.kind === 'good') return (
    <li className="good__hit" data-fb="Treffer Was mir guttut">
      <p><b>{hit.item.name}</b> <small className="soft">{G.kindName(hit.item.kind)}</small></p>
      {tags.length > 0 && <p className="good__tags">Hilft mir bei: {tags.join(', ')}</p>}
      <ExpLines exps={hit.exps} />
    </li>
  );
  const m = hit.med; const src = m.fuer && FUER_SRC.find((x) => x.id === m.fuer!.src)?.long;
  return (
    <li className={hit.risky ? 'good__hit good__hit--risky' : 'good__hit'} data-fb="Treffer Mittel">
      <p><b>{[m.name, m.strength].filter(Boolean).join(' ')}</b> <small className="soft">{groupName(m.group)}</small></p>
      {m.fuer && <p className="good__fuer">Indikation ({src}): {m.fuer.text}</p>}
      {tags.length > 0 && <p className="good__tags">Hilft mir bei: {tags.join(', ')}</p>}
      <ExpLines exps={hit.exps} />
      {hit.risky && <p className="good__risky" role="note">{G.RISKY_NOTE}</p>}
    </li>
  );
}

// ---------------------------------------------------------------- Suche im Fenster „Wenn es zu viel wird“ (GT2, GT8)
export function GoodFind(props: { profile: D.Profile; /** fehlt, wenn darunter noch ein Fenster offen ist */ onOpen?: () => void }) {
  const { profile: p } = props; const uid = useId();
  const [q, setQ] = useState(''); const [tag, setTag] = useState('');
  const all = G.allHits(p); const tags = G.tagsInUse(p); const hits = G.findGood(p, q, tag || undefined);
  return (
    <section className="good" aria-label="Was mir guttut" data-fb="Was mir guttut">
      <h3>Was mir guttut</h3>
      {!all.length ? <p className="hint hint--left">In ruhigen Zeiten eintragen, was dir guttut: ein Tee, ein Essen, ein Spaziergang, Schlaf, ein Mensch, ein Satz, ein Mittel. Mit Stichworten wie „Unruhe“ findest du es hier wieder.</p> : <>
        <p className="hint hint--left">{G.ONLY_YOURS}</p>
        <label className="field" htmlFor={`${uid}-q`}>Suchen<input id={`${uid}-q`} type="search" value={q} placeholder="z. B. Schlaf, Tee, Kopfschmerz" onChange={(e) => setQ(e.target.value)} /></label>
        {tags.length > 0 && <fieldset className="chips"><legend>Stichworte</legend>{tags.map((t) => <button key={t} type="button" className="chip" data-fb="Stichwort" aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>)}</fieldset>}
        <p className="sr-only" role="status">{hits.length} {hits.length === 1 ? 'Treffer' : 'Treffer'}</p>
        {hits.length ? <ul className="good__hits">{hits.map((h) => <GoodHit key={h.kind === 'good' ? h.item.id : h.med.id} hit={h} />)}</ul>
          : <p className="hint hint--left">Dazu steht noch nichts in deiner Sammlung.{q || tag ? ' Versuch ein anderes Wort oder tippe das Stichwort noch einmal an.' : ''}</p>}
      </>}
      {props.onOpen ? <button type="button" className="btn btn--wide" onClick={props.onOpen}><Icon name="rename" size={18} /> {all.length ? 'Sammlung öffnen' : 'Etwas eintragen'}</button>
        : <p className="hint hint--left">Eintragen kannst du im Menü unter „Was mir guttut“.</p>}
    </section>
  );
}

// ---------------------------------------------------------------- Stichworte wählen
export function TagPick(props: { value: string[]; choices: string[]; onChange: (t: string[]) => void }) {
  const uid = useId(); const [own, setOwn] = useState('');
  const have = new Set(props.value.map((t) => t.toLowerCase()));
  const list = [...props.value, ...props.choices.filter((t) => !have.has(t.toLowerCase()))];
  const toggle = (t: string) => props.onChange(have.has(t.toLowerCase()) ? props.value.filter((x) => x.toLowerCase() !== t.toLowerCase()) : [...props.value, t]);
  const add = () => { const t = own.trim().slice(0, 30); if (t && !have.has(t.toLowerCase())) props.onChange([...props.value, t]); setOwn(''); };
  return (
    <fieldset className="chips good__tagpick"><legend>Hilft mir bei (Stichworte zum Wiederfinden)</legend>
      {list.map((t) => <button key={t} type="button" className="chip" data-fb="Stichwort" aria-pressed={have.has(t.toLowerCase())} onClick={() => toggle(t)}>{t}</button>)}
      <span className="good__own">
        <label className="sr-only" htmlFor={`${uid}-t`}>Eigenes Stichwort</label>
        <input id={`${uid}-t`} value={own} maxLength={30} placeholder="Eigenes Stichwort" onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" className="btn" onClick={add} disabled={!own.trim()}><Icon name="plus" size={16} /> Dazu</button>
      </span>
    </fieldset>
  );
}

// ---------------------------------------------------------------- Erfahrungen mit Datum (GT1/E2, GT6)
export function ExpPart(props: { profile: D.Profile; of: string; today: string; label?: string }) {
  const { profile: p, of, today } = props; const uid = useId();
  const [day, setDay] = useState(today); const [text, setText] = useState(''); const [help, setHelp] = useState<'ja' | 'nein' | ''>('');
  const [editing, setEditing] = useState<M.Exp | null>(null); const [note, say] = useNote(); const [lost, setLost] = useState<M.Exp | null>(null);
  const l = G.expsOf(p, of);
  const reset = () => { setEditing(null); setDay(today); setText(''); setHelp(''); };
  // A434: Ändern springt ins Textfeld (vorher füllte sich das Formular darunter still), danach zurück auf die Zeile
  const leave = () => { if (editing) focusSoon(`[data-exp="${editing.id}"]`); reset(); };
  const save = () => {
    if (!text.trim()) return;
    edit(p.id, (y) => G.putExp(y, { ...(editing ?? { id: D.newId(), created: Date.now() }), of, day: day || today, text, help: help || undefined }));
    say(editing ? 'Geändert' : 'Gespeichert'); leave();
  };
  const drop = (e: M.Exp) => { edit(p.id, (y) => G.dropExp(y, of, e.id)); setLost(e); window.setTimeout(() => setLost(null), 2000); if (editing?.id === e.id) reset(); };
  return (
    <section className="good__exp" aria-label={props.label ?? 'Meine Erfahrung'}>
      <h4>{props.label ?? 'Meine Erfahrung'}</h4>
      {l.length > 0 && <ul className="rows" data-fb="Erfahrungen">{l.map((e) => (
        <li key={e.id} className="row good__row">
          <button type="button" data-fb="Erfahrung ändern" data-exp={e.id} onClick={() => { setEditing(e); setDay(e.day); setText(e.text); setHelp(e.help ?? ''); focusSoon(`textarea[id="${uid}-x"]`); }} aria-label={`Erfahrung vom ${short(e.day)} ändern`}>
            <span className="row__what"><b>{short(e.day)}</b><small>{e.text}{helpName(e.help) ? ` – ${helpName(e.help)}` : ''}</small></span>
          </button>
          <button type="button" className="btn" aria-label={`Erfahrung vom ${short(e.day)} löschen`} onClick={() => drop(e)}><Icon name="trash" size={16} /></button>
        </li>))}</ul>}
      {lost && <p className="row row--gone" role="status"><span>Erfahrung vom {short(lost.day)} gelöscht</span><button type="button" className="btn" onClick={() => { edit(p.id, (y) => G.putExp(y, { ...lost, gone: undefined })); setLost(null); }}><Icon name="undo" size={16} /> Rückgängig</button></p>}
      <div className="good__new" role="group" aria-label={editing ? 'Erfahrung ändern' : 'Neue Erfahrung'}>
        <label className="field" htmlFor={`${uid}-d`}>Wann<input id={`${uid}-d`} type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <label className="field" htmlFor={`${uid}-x`}>Was war, und was hat es mit dir gemacht?<textarea id={`${uid}-x`} rows={3} value={text} placeholder="in deinen Worten, z. B. „Abends Kamillentee, danach ruhiger eingeschlafen“" onChange={(e) => setText(e.target.value)} /></label>
        <fieldset className="chips"><legend>Wie war es? (freiwillig)</legend>{G.HELP.map((h) => <button key={h.id} type="button" className="chip" aria-pressed={help === h.id} onClick={() => setHelp(help === h.id ? '' : h.id)}>{h.name}</button>)}</fieldset>
        <div className="consent__more">
          {editing && <button type="button" className="btn" onClick={leave}>Abbrechen</button>}
          <button type="button" className="btn" disabled={!text.trim()} onClick={save}><Icon name="check" size={16} /> {editing ? 'Änderung speichern' : 'Erfahrung speichern'}</button>
        </div>
        {note && <p className="took" role="status"><Icon name="check" size={18} /> {note}</p>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Am Mittel (GT1: „Meine Erfahrung“, GT7 nur mit Einwilligung)
export function MedGood(props: { profile: D.Profile; med: M.Med; today: string }) {
  const { profile: p, med } = props; const [note, say] = useNote();
  if (!M.medsOk(p)) return null;
  const tags = med.tags ?? [];
  return (
    <details className="more good__med" open={!!tags.length || G.expsOf(p, med.id).length > 0}>
      <summary>Meine Erfahrung (freiwillig): wobei es dir hilft</summary>
      <p className="hint hint--left">Deine eigene Erfahrung, getrennt von dem, was auf der Packung steht. Du findest sie unter „Wenn es zu viel wird“ wieder. {ASK_THERE}</p>
      {G.RISKY.includes(med.group ?? '') && <p className="good__risky" role="note">{G.RISKY_NOTE}</p>}
      <TagPick value={tags} choices={G.tagChoices(p)} onChange={(t) => { edit(p.id, (y) => G.setMedTags(y, med.id, t)); say('Stichworte gespeichert'); }} />
      {note && <p className="took" role="status"><Icon name="check" size={18} /> {note}</p>}
      <ExpPart profile={p} of={med.id} today={props.today} />
    </details>
  );
}

// ---------------------------------------------------------------- Sammlung „Was mir guttut“
export type GoodOpen = { k: 'good'; id?: string } | { k: 'med'; id: string };
type Open = GoodOpen | null;
export function GoodSheet(props: { profile: D.Profile; today: string; /** A411 (W7): von einem Treffer der Suche direkt geöffnet */ start?: GoodOpen; onClose: () => void; onBack?: () => void; onMeds?: () => void }) {
  const { profile: p, today } = props; const [open, setOpen] = useState<Open>(null);
  // A413 (beim Prüfen gefunden): den Eintrag aus der Suche erst nach dem eigenen Fenster öffnen – sonst öffnet sich das innere <dialog> zuerst und liegt unter der Liste (Lehre 251)
  useEffect(() => { if (props.start) setOpen(props.start); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [lost, setLost] = useState<G.Good | null>(null);
  const hits = G.allHits(p);
  const inList = new Set(G.medsWithGood(p).map((m) => m.id));
  const more = M.medsOk(p) ? M.medsOf(p).filter((m) => !inList.has(m.id)) : [];
  const med = open?.k === 'med' ? M.medOf(p, open.id) : undefined;
  return (
    <Sheet title="Was mir guttut" place="Was mir guttut" onClose={props.onClose} onBack={props.onBack}>
      <p>Hier sammelst du, was dir selbst guttut – mit Stichworten und deinen Erfahrungen. In schweren Momenten findest du es unter „Wenn es zu viel wird“.</p>
      <p className="hint hint--left">{G.ONLY_YOURS}</p>
      {hits.length > 0 && <ul className="rows" data-fb="Sammlung Was mir guttut">{hits.map((h) => {
        const id = h.kind === 'good' ? h.item.id : h.med.id; const name = h.kind === 'good' ? h.item.name : [h.med.name, h.med.strength].filter(Boolean).join(' ');
        const sub = [h.kind === 'good' ? G.kindName(h.item.kind) : groupName(h.med.group), ((h.kind === 'good' ? h.item.tags : h.med.tags) ?? []).join(', '), h.exps.length ? `${h.exps.length} ${h.exps.length === 1 ? 'Erfahrung' : 'Erfahrungen'}, zuletzt ${short(h.exps[0]!.day)}` : ''].filter(Boolean).join(' · ');
        return <li key={id} className="row"><button type="button" data-fb="Eintrag Was mir guttut" onClick={() => setOpen(h.kind === 'good' ? { k: 'good', id } : { k: 'med', id })} aria-label={`${name}, ${sub} – öffnen`}>
          <span className="row__time"><Icon name={h.kind === 'good' ? 'catHeart' : 'catHealth'} size={16} /></span><span className="row__what"><b>{name}</b><small>{sub}</small></span>
        </button></li>;
      })}</ul>}
      {lost && <p className="row row--gone" role="status"><span>„{lost.name}“ entfernt</span><button type="button" className="btn" onClick={() => { edit(p.id, (y) => G.putGood(y, lost)); setLost(null); }}><Icon name="undo" size={16} /> Rückgängig</button></p>}
      {!hits.length && <p className="hint hint--left">Noch leer. Fang mit einer Sache an, die dir schon einmal gutgetan hat.</p>}
      <div className="adds" role="group" aria-label="Eintragen">
        <button type="button" className="add" onClick={() => setOpen({ k: 'good' })}><Icon name="plus" size={20} /><span><b>Etwas, das mir guttut</b><small>Essen, Getränk, Bewegung, Schlaf, Menschen, ein Satz …</small></span></button>
      </div>
      <section className="good__meds" aria-label="Mittel aus dem Medikamenten-Plan">
        <h3>Mittel</h3>
        {M.medsOk(p) ? (more.length ? <fieldset className="chips"><legend>Erfahrung zu einem Mittel aus deinem Plan eintragen</legend>{more.map((m) => <button key={m.id} type="button" className="chip" data-fb="Mittel aus dem Plan" onClick={() => setOpen({ k: 'med', id: m.id })}>{m.name}</button>)}</fieldset>
          : <p className="hint hint--left">{M.medsOf(p).length ? 'Alle Mittel aus deinem Plan stehen schon in der Sammlung.' : 'Mittel kommen aus deinem Medikamenten-Plan (Ärztliche Empfehlungen › Medikamente).'}</p>)
          : <p className="hint hint--left">Mittel (Medikamente, Nahrungsergänzung, Homöopathisches, Pflanzliches) kommen aus deinem Medikamenten-Plan und brauchen dort dein Ja.{props.onMeds && <> <button type="button" className="link" onClick={props.onMeds}>Medikamente einrichten</button></>}</p>}
      </section>
      {open?.k === 'good' && <GoodForm profile={p} today={today} id={open.id} onClose={() => setOpen(null)} onDropped={(g) => { setOpen(null); setLost(g); window.setTimeout(() => setLost(null), 2000); }} />}
      {med && <Sheet title={med.name} place="Meine Erfahrung mit einem Mittel" sub="Meine Erfahrung" onClose={() => setOpen(null)}>
        {med.fuer && <p className="good__fuer">Indikation ({FUER_SRC.find((x) => x.id === med.fuer!.src)?.long}): {med.fuer.text}</p>}
        <MedGood profile={p} med={med} today={today} />
      </Sheet>}
    </Sheet>
  );
}

function GoodForm(props: { profile: D.Profile; today: string; id?: string; onClose: () => void; onDropped: (g: G.Good) => void }) {
  const { profile: p, today } = props; const uid = useId();
  const [id, setId] = useState(props.id); const x = id ? G.goodOf(p, id) : undefined;
  const [kind, setKind] = useState<G.GoodKind>(x?.kind ?? 'trinken'); const [name, setName] = useState(x?.name ?? ''); const [tags, setTags] = useState<string[]>(x?.tags ?? []);
  const [tried, setTried] = useState(false); const [note, say] = useNote();
  // Bei Essen, Getränk und Bewegung lassen sich die eigenen Kacheln antippen (Enrico 14:58)
  const cat = kind === 'essen' || kind === 'trinken' || kind === 'bewegung' ? kind : null;
  const tiles = cat ? [...new Set(p.tiles.filter((t) => t.cat === cat).map((t) => t.name))].slice(0, 16) : [];
  const save = () => {
    if (!name.trim()) { setTried(true); return; }
    const g: G.Good = { id: x?.id ?? D.newId(), name, kind, tags, created: x?.created ?? Date.now() };
    edit(p.id, (y) => G.putGood(y, g)); setId(g.id); say(x ? 'Gespeichert' : 'Angelegt – jetzt kannst du eine Erfahrung dazuschreiben');
  };
  return (
    <Sheet title={x ? x.name : 'Was mir guttut'} place="Etwas, das mir guttut" sub={x ? 'Ändern' : 'Neu'} onClose={props.onClose} foot={<button type="button" className="go" onClick={save}>Speichern</button>}>
      <fieldset className="chips"><legend>Was ist es?</legend>{G.GOOD_KINDS.map((k) => <button key={k.id} type="button" className="chip" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.name}</button>)}</fieldset>
      <label className="field" htmlFor={`${uid}-n`}>Name<input id={`${uid}-n`} data-first="" value={name} maxLength={80} aria-invalid={tried && !name.trim()} placeholder={kind === 'mensch' ? 'z. B. Anruf bei …' : kind === 'regel' ? 'z. B. ein Satz, der mich auffängt' : kind === 'schlaf' ? 'z. B. Mittagsschlaf, früh ins Bett' : 'z. B. Kamillentee, Spaziergang'} onChange={(e) => setName(e.target.value)} /></label>
      {tried && !name.trim() && <p className="hint hint--left" role="alert">Bitte einen Namen eintragen.</p>}
      {tiles.length > 0 && <fieldset className="chips"><legend>Aus deinen Kacheln</legend>{tiles.map((t) => <button key={t} type="button" className="chip" data-fb="Name aus Kacheln" aria-pressed={name === t} onClick={() => setName(t)}>{t}</button>)}</fieldset>}
      <TagPick value={tags} choices={G.tagChoices(p)} onChange={setTags} />
      {note && <p className="took" role="status"><Icon name="check" size={18} /> {note}</p>}
      {x ? <ExpPart profile={p} of={x.id} today={today} /> : <p className="hint hint--left">Nach dem Speichern kannst du Erfahrungen mit Datum dazuschreiben.</p>}
      {x && <button type="button" className="btn" onClick={() => { edit(p.id, (y) => G.dropGood(y, x.id)); props.onDropped(x); }}><Icon name="trash" size={16} /> Aus der Sammlung entfernen</button>}
    </Sheet>
  );
}

// ---------------------------------------------------------------- A411 (Doc A409b W8, Vorschlag B): ruhiger Kasten nach einem Befinden
/**
 * Nach einem Eintrag wie „angespannt“: was du dir selbst dazu notiert hast – ohne Mittel zuerst, Mittel mit Name und Indikation,
 * nie Menge oder Uhrzeit, nie „nimm“. Mittel, die abhängig machen können, erscheinen hier nie (nur in der Suche).
 * Abschaltbar unter „Hinweise einstellen“ (`guttut`).
 */
export function MoodBox(props: { profile: D.Profile; mood: string; onOpen: (h: G.Hit) => void; onHalt?: () => void; onHide: () => void; onOff: () => void }) {
  const { profile: p } = props; const hits = G.moodHits(p, props.mood); const key = G.moodKey(props.mood);
  if (!key || !hits.length) return null;
  return (
    <section className="moodbox" aria-label={`Bei „${key}“ notiert`} data-fb="Vorschlag beim Befinden">
      <p className="moodbox__head"><b>Bei „{key}“ hast du dir notiert:</b></p>
      <ul className="plain moodbox__list">{hits.map((h) => {
        const name = h.kind === 'good' ? h.item.name : [h.med.name, h.med.strength].filter(Boolean).join(' ');
        const sub = h.kind === 'good' ? [G.kindName(h.item.kind), (h.item.tags ?? []).join(', ')].filter(Boolean).join(' · ') : [groupName(h.med.group), h.med.fuer ? `Indikation: ${h.med.fuer.text}` : ''].filter(Boolean).join(' · ');
        return <li key={h.kind === 'good' ? h.item.id : h.med.id}><button type="button" className="moodbox__item" onClick={() => props.onOpen(h)}><b>{name}</b><small>{sub}</small>{h.exps[0] && <small className="soft">„{h.exps[0].text.length > 80 ? `${h.exps[0].text.slice(0, 80)} …` : h.exps[0].text}“</small>}</button></li>;
      })}</ul>
      <p className="hint hint--left">{G.ONLY_YOURS}</p>
      <div className="moodbox__foot">
        {props.onHalt && G.MOOD_HALT.includes(key) && <button type="button" className="btn" onClick={props.onHalt}><Icon name="help" size={16} /> Wenn es zu viel wird</button>}
        <button type="button" className="btn" onClick={props.onHide}><Icon name="close" size={16} /> Ausblenden</button>
        <button type="button" className="link" onClick={props.onOff}>Nicht mehr zeigen</button>
      </div>
    </section>
  );
}
