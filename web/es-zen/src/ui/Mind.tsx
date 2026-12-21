/**
 * A421 – Fenster „Fragebögen“ unter Workbooks (Doc A420b F1–F8, Enrico 20.12. 16:25 „Mach es so, dass es Sinn ergibt und den Anwendern eine
 * Hilfe ist“). Wortlaut, Stufen und Auswertung nur aus `model/mind.ts`. Ruhig: kein Rot, kein Lob, keine Wertung; Quelle immer verlinkt.
 * Frage 9 des PHQ-9 zeigt bei jeder Antwort außer „Überhaupt nicht“ sofort die Hilfe-Nummern und den Halteplan (F7).
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as Mi from '../model/mind';
import type * as B from '../model/books';
import { update } from '../model/store';
import { isGuest } from '../model/keep';
import { connOf, wipeMindAll } from '../model/sync';
import { Sheet } from './Sheet';
import { HoldPlan } from './Books';
import { PHONES } from './ProfileSheets';
import { TimeChart } from './Charts';
import { focusSoon } from './focusSoon';

const edit = (pid: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, pid, f));
const short = (day: string) => `${Number(day.slice(8))}.${Number(day.slice(5, 7))}.${day.slice(0, 4)}`;
const SrcLine = ({ s }: { s: Mi.Src }) => <li><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>{s.note ? ` – ${s.note}` : ''}</li>;

/** F7: sofort da, nicht wegzuschalten */
function Help(props: { profile: D.Profile; onPlan: (p: B.Page) => void }) {
  return (
    <section className="mind__help" role="alert" aria-label="Hilfe" data-fb="Hilfe bei Frage 9">
      <p><b>Bitte sprich bald mit deiner Praxis oder Psychotherapie.</b> Du musst das nicht allein tragen. Hier erreichst du sofort einen Menschen:</p>
      <ul className="phones">{PHONES.map(([n, who, what]) => <li key={n}><a href={`tel:${n!.replace(/ /g, '')}`}><b>{n}</b><span>{who}</span><small>{what}</small></a></li>)}</ul>
      <HoldPlan profile={props.profile} onOpen={props.onPlan} />
    </section>
  );
}

function Ask(props: { profile: D.Profile; form: Mi.Form; today: string; onDone: (t: Mi.MindTest) => void; onBack: () => void; onPlan: (p: B.Page) => void }) {
  const { form: f } = props; const [a, setA] = useState<(number | null)[]>(() => f.items.map(() => null)); const [extra, setExtra] = useState<number | null>(null); const [day, setDay] = useState(props.today);
  const all = a.every((x) => x !== null); const alarm = Mi.q9Alarm(f.id, a);
  const set = (i: number, v: number) => { setA((l) => l.map((x, k) => (k === i ? v : x))); window.setTimeout(() => document.querySelector<HTMLElement>(`[data-q="${i + 1}"] button`)?.focus(), 0); };
  const save = () => { if (!all) return; const t: Mi.MindTest = { id: D.newId(), kind: f.id, day, a: a as number[], ...(extra !== null ? { extra } : {}), created: Date.now() }; edit(props.profile.id, (p) => Mi.putMindTest(p, t)); props.onDone(t); };
  return (
    <>
      <h3 className="first">{f.name} – {f.long}</h3>
      <p>{f.intro}</p>
      {f.stem && <p><b>{f.stem}</b></p>}
      <ol className="mind__qs">
        {f.items.map((it, i) => (
          <li key={i}>
            <fieldset className="chips mind__q" data-q={i} data-fb="Frage im Fragebogen"><legend>{it.q}</legend>
              {it.scale.a.map(([text, v]) => <button key={text} type="button" className="chip" aria-pressed={a[i] === v} onClick={() => set(i, v)}>{text}</button>)}
            </fieldset>
            {i === Mi.Q9 && alarm && <Help profile={props.profile} onPlan={props.onPlan} />}
          </li>
        ))}
      </ol>
      {f.extra && <fieldset className="chips mind__q" data-fb="Zusatzfrage"><legend>{f.extra.q}</legend>{f.extra.a.map((t, k) => <button key={t} type="button" className="chip" aria-pressed={extra === k} onClick={() => setExtra(extra === k ? null : k)}>{t}</button>)}</fieldset>}
      <label className="field">Ausgefüllt am<input type="date" value={day} max={props.today} onChange={(e) => e.target.value && setDay(e.target.value)} /></label>
      <p className="hint hint--left">{all ? 'Alle Fragen beantwortet.' : `Noch ${a.filter((x) => x === null).length} von ${f.items.length} offen.`} Gespeichert wird erst mit „Auswerten“.</p>
      <div className="mind__do"><button type="button" className="btn" onClick={props.onBack}>Zurück</button><button type="button" className="btn btn--go" aria-disabled={!all} onClick={save}>Auswerten</button></div>
      <p className="hint hint--left soft">{f.credit}</p>
    </>
  );
}

function Result(props: { profile: D.Profile; t: Mi.MindTest; onNext: (id: Mi.MindId) => void; onPlan: (p: B.Page) => void }) {
  const f = Mi.formOf(props.t.kind); const r = Mi.resultOf(f.id, props.t.a); const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), [props.t.id]);
  if (!r) return null;
  return (
    <section className="mind__result" aria-label={`Auswertung ${f.name}`} data-fb="Auswertung Fragebogen">
      <h3 ref={head} tabIndex={-1}>{f.name} vom {short(props.t.day)}: {r.sum} von {r.max} Punkten{r.percent !== undefined ? ` (${r.percent} %)` : ''}</h3>
      {Mi.q9Alarm(f.id, props.t.a) && <Help profile={props.profile} onPlan={props.onPlan} />}
      {r.parts && <ul className="mind__parts">{r.parts.map((x) => <li key={x.name}>{x.name}: {x.sum} von {x.max}</li>)}</ul>}
      {r.band && <p>Deine Summe liegt im Bereich {r.band}.</p>}
      <blockquote className="mind__quote" lang={r.src === Mi.SRC.instr ? 'en' : undefined}>„{r.quote}“<footer>— <a href={r.src.url} target="_blank" rel="noopener noreferrer">{r.src.name}</a></footer></blockquote>
      {f.id === 'who5' && <blockquote className="mind__quote" lang="en">„{Mi.WHO5_QUOTE.cut}“<footer>— <a href={Mi.SRC.who2024.url} target="_blank" rel="noopener noreferrer">{Mi.SRC.who2024.name}</a></footer></blockquote>}
      <p>{Mi.ONLY}</p>
      {r.next?.map((id) => <button key={id} type="button" className="add" onClick={() => props.onNext(id)}><Icon name="rename" size={20} /><span><b>{Mi.formOf(id).name} ausfüllen</b><small>{Mi.formOf(id).about} – wie es die Quelle als nächsten Schritt nennt</small></span></button>)}
    </section>
  );
}

export function MindSheet(props: { profile: D.Profile; today: string; start?: Mi.MindId; onClose: () => void; onPlan: (p: B.Page) => void }) {
  const p = props.profile; const ok = Mi.mindOk(p);
  const [ask, setAsk] = useState<Mi.MindId | null>(ok ? props.start ?? null : null); const [done, setDone] = useState<Mi.MindTest | null>(null);
  const [wiping, setWiping] = useState(false); const [sure, setSure] = useState(false); const sync = !!connOf(p.id); const [said, setSaid] = useState('');
  const tests = Mi.testsOfMind(p); const [gone, setGone] = useState<Mi.MindTest | null>(null);
  const [curve, setCurve] = useState<Mi.MindId | null>(null);
  const curves = Mi.FORMS.flatMap((f) => (Mi.testsOfMind(p, f.id).length >= 2 ? [f] : []));
  const shown = curve ? Mi.mindCurve(p, curve) : null;
  if (!ok) return (
    <Sheet place="Fragebögen Befinden" title="Fragebögen" sub="Wohlbefinden, Niedergeschlagenheit und Angst" onClose={props.onClose}>
      <p>Anerkannte Fragebögen mit ihrer offiziellen Auswertung: der <b>WHO-5</b> zum Wohlbefinden, ein <b>Kurztest</b> mit je zwei Fragen zu Niedergeschlagenheit und Angst, dazu <b>PHQ-9</b> und <b>GAD-7</b> zum Vertiefen. Jeder dauert ein bis drei Minuten.</p>
      <p className="hint hint--left">{Mi.ONLY}</p>
      <h3>Einwilligung</h3><p>{Mi.MIND_CONSENT_TEXT}</p>
      <button type="button" className="btn btn--go btn--wide" onClick={() => { setSaid(''); edit(p.id, Mi.agreeMind); focusSoon('dialog[open] h3[data-mind-start]'); }}>Ja, einverstanden</button>
      {said && <p className="took" role="status">{said}</p>}{/* A422: nach „Zurücknehmen“ steht hier die Bestätigung */}
    </Sheet>
  );
  if (ask) { const f = Mi.formOf(ask); return (
    <Sheet place="Fragebogen ausfüllen" view={ask} title={f.name} sub={`${f.long} · etwa ${f.minutes} ${f.minutes === 1 ? 'Minute' : 'Minuten'}`} onClose={props.onClose} onBack={() => setAsk(null)}>
      <Ask key={ask} profile={p} form={f} today={props.today} onBack={() => setAsk(null)} onPlan={props.onPlan} onDone={(t) => { setDone(t); setAsk(null); edit(p.id, (x) => Mi.markAsked(x, props.today)); }} />
    </Sheet>); }
  const nudge = p.mind?.nudge?.on ?? false;
  return (
    <Sheet place="Fragebögen Befinden" title="Fragebögen" sub="Wohlbefinden, Niedergeschlagenheit und Angst" view="liste" onClose={props.onClose}>
      {done && <Result profile={p} t={done} onNext={(id) => { setDone(null); setAsk(id); }} onPlan={props.onPlan} />}
      <h3 className={done ? undefined : 'first'} data-mind-start>Zum Einstieg</h3>
      <div className="adds" role="group" aria-label="Zum Einstieg">{(['who5', 'kurz'] as const).map((id) => { const f = Mi.formOf(id); return <button key={id} type="button" className="add" onClick={() => { setDone(null); setAsk(id); }}><Icon name="rename" size={20} /><span><b>{f.name}</b><small>{f.long}, etwa {f.minutes} Minute</small></span></button>; })}</div>
      <h3>Zum Vertiefen</h3>
      <div className="adds" role="group" aria-label="Zum Vertiefen">{(['phq9', 'gad7'] as const).map((id) => { const f = Mi.formOf(id); return <button key={id} type="button" className="add" onClick={() => { setDone(null); setAsk(id); }}><Icon name="rename" size={20} /><span><b>{f.name}</b><small>{f.long}, etwa {f.minutes} Minuten</small></span></button>; })}</div>
      <p className="hint hint--left">{Mi.ONLY}</p>
      <h3 tabIndex={-1} data-list-head>Bisher ausgefüllt</h3>
      {tests.length ? <ul className="rows" data-fb="Verlauf Fragebögen">{tests.map((t) => { const r = Mi.resultOf(t.kind, t.a); return <li key={t.id} className="row mind__row"><button type="button" className="row__go" onClick={() => setDone(t)}><span className="row__what"><b>{Mi.formOf(t.kind).name}</b><small>{short(t.day)} · {r ? `${r.sum} von ${r.max}` : ''}</small></span></button><button type="button" className="round" aria-label={`${Mi.formOf(t.kind).name} vom ${short(t.day)} löschen`} onClick={(e) => { const h = e.currentTarget.closest('dialog, main')?.querySelector<HTMLElement>('[data-list-head]'); edit(p.id, (x) => Mi.dropMindTest(x, t.id)); setGone(t); h?.focus({ preventScroll: true }); /* A423: Fokus nie auf body */ window.setTimeout(() => setGone(null), 2000); }}><Icon name="trash" size={18} /></button></li>; })}</ul> : <p className="hint hint--left">Noch keiner.</p>}
      {curves.length > 0 && <div className="mind__curves" role="group" aria-label="Verlauf als Kurve">{curves.map((f) => <button key={f.id} type="button" className="btn" aria-pressed={curve === f.id} aria-expanded={curve === f.id} onClick={() => setCurve(curve === f.id ? null : f.id)}><Icon name="stats" size={18} /> <span>{f.name} als Kurve</span></button>)}</div>}
      {shown && <div className="mind__curve" data-fb="Kurve Fragebogen"><TimeChart curve={shown} /></div>}
      {gone && <p className="took" role="status">Gelöscht <button type="button" className="link" onClick={(e) => { const h = e.currentTarget.closest('dialog, main')?.querySelector<HTMLElement>('[data-list-head]'); edit(p.id, (x) => Mi.putMindTest(x, { ...gone, id: D.newId() })); setGone(null); h?.focus({ preventScroll: true }); }}>Rückgängig</button></p>}
      <h3>Anstoß aus deinem Befinden</h3>
      <label className="check"><input type="checkbox" checked={nudge} onChange={(e) => edit(p.id, (x) => Mi.setNudge(x, e.target.checked))} /> Fragebogen anbieten, wenn ich an {Mi.NUDGE_MIN} der letzten {Mi.NUDGE_DAYS} Tage eines dieser Wörter eingetragen habe: {Mi.NUDGE_WORDS.join(', ')}</label>
      <p className="hint hint--left">Höchstens alle {Mi.NUDGE_DAYS} Tage, „Nicht jetzt“ ohne Nachfrage. {Mi.NUDGE_NOTE}</p>
      <details className="more"><summary>Quellen (aufgerufen am {Mi.CHECKED})</summary><ul>{Object.values(Mi.SRC).map((s) => <SrcLine key={s.url + s.name} s={s} />)}</ul><p className="hint hint--left">Wortlaut, Antwortstufen und Auswertung stehen hier unverändert so wie in den Quellen. Der Kurztest besteht aus den ersten beiden Fragen von PHQ-9 und GAD-7 (PHQ-2 und GAD-2), je mit ihren eigenen Antwortstufen.</p></details>
      <details className="more"><summary>Einwilligung zurücknehmen</summary>
        <p>Löscht alle ausgefüllten Fragebögen auf allen Geräten. Mit Abgleich legt ES-zen dafür einen neuen Abgleich an und löscht den alten samt Verlauf.</p>
        {!sure ? <button type="button" className="btn" onClick={() => setSure(true)}><Icon name="trash" size={18} /> Zurücknehmen und alles löschen …</button> : (
          /* A435: Nachfrage wie bei Gewohnheiten und Medikamenten – vorher löschte der erste Tipp sofort */
          <div className="ask" role="group" aria-label="Fragebögen wirklich löschen?">
            <p><b>{tests.length ? `${tests.length} ${tests.length === 1 ? 'ausgefüllten Fragebogen' : 'ausgefüllte Fragebögen'} löschen und die Einwilligung zurücknehmen?` : 'Einwilligung zurücknehmen?'}</b>{tests.length ? ' Das lässt sich nicht zurückholen.' : ''}</p>
            <p>{sync ? 'Gelöscht wird auch auf deinen anderen Geräten, sobald sie das nächste Mal abgleichen.' : 'Auf diesem Gerät gibt es keinen Abgleich, also wird nur hier gelöscht.'} Dateien, die du selbst gesichert hast, kann ES-zen nicht löschen.</p>
            <button type="button" className="btn" autoFocus aria-disabled={wiping} onClick={() => !wiping && setSure(false)}>Behalten</button>
            {isGuest() ? <p className="hint hint--left">Das geht nur am eigenen Gerät: Als Gast würde dabei der Abgleich neu angelegt.</p> : <button type="button" className="btn" aria-disabled={wiping} aria-busy={wiping} onClick={async () => { if (wiping) return; setWiping(true); const r = await wipeMindAll(p.id); setWiping(false); setSure(false); setSaid(r === 'later' ? 'Hier gelöscht – auf den anderen Geräten beim nächsten Abgleich.' : 'Gelöscht.'); window.setTimeout(() => setSaid(''), 2000); /* Meldungen höchstens 2 s */ }}>{wiping ? 'Wird gelöscht …' : sync ? 'Überall löschen' : 'Endgültig löschen'}</button>}
          </div>)}
        {said && <p className="took" role="status">{said}</p>}
      </details>
    </Sheet>
  );
}

/** F5: Anstoß aus dem Befinden – nur eigene Worte und die Zahl der Tage */
export function MindNudge(props: { profile: D.Profile; today: string; onOpen: () => void }) {
  const c = Mi.nudgeOf(props.profile, props.today); if (!c) return null;
  return (
    <section className="moodbox" aria-label="Fragebogen anbieten" data-fb="Anstoß Fragebogen">
      <p className="moodbox__head">{Mi.nudgeText(c)}</p>
      <div className="moodbox__foot">
        <button type="button" className="btn" onClick={() => { edit(props.profile.id, (x) => Mi.markAsked(x, props.today)); props.onOpen(); }}>WHO-5 ausfüllen</button>
        <button type="button" className="btn" onClick={(e) => { const h = e.currentTarget.closest('section[aria-label="Fragebogen anbieten"]')?.parentElement?.querySelector<HTMLElement>('h3'); edit(props.profile.id, (x) => Mi.markAsked(x, props.today)); if (h) { h.tabIndex = -1; window.setTimeout(() => h.focus(), 0); } }}>Nicht jetzt</button>{/* A422: Fokus bleibt in der Tagesansicht, nicht auf body */}
      </div>
    </section>
  );
}
