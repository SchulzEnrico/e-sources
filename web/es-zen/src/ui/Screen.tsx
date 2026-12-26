/** A364 (F-282, Doc A362 Stufe 2, S8): Fragebögen AUDIT (hier ausfüllen), Fagerström und ASSIST (verlinkt, nur Punkte). Rechte und Wortlaut: `model/screen.ts`. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { young } from '../model/habitRate';
import type { Test, TestId } from '../model/habits';
import * as T from '../model/screen';
import { update } from '../model/store';
import { typedNumber } from '../model/units';
import { PdfButton } from './PdfButton';
import { Sheet } from './Sheet';

export type Ask = { id: TestId; sub?: string };
const Ext = (p: { s: { name: string; url: string }; children?: string }) => <a href={p.s.url} target="_blank" rel="noopener noreferrer">{p.children ?? p.s.name}</a>;
const points = (n: number) => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`;

/** Einordnung eines Ergebnisses. Der Warnsatz steht immer mit da, auch bei abgeschalteter Einordnung. */
function Verdict({ t }: { t: Pick<Test, 'kind' | 'sub' | 'points'> }) {
  const r = T.resultOf(t);
  return (
    <div className="verdict">
      <p className="verdict__big"><b>{points(t.points)}</b><span>von {T.maxOf(t.kind, t.sub)}</span></p>
      <p>{r.word && <><b>{r.word[0]!.toUpperCase() + r.word.slice(1)}.</b> </>}{r.text}</p>
      {r.safe && <div className="mix" role="note"><p>{r.safe}</p></div>}
      {r.free && <p><a href="tel:08008313131">Rauchfrei-Telefon 0800 8313131</a>, kostenlos, montags bis donnerstags 10 bis 22 Uhr, freitags bis sonntags 10 bis 18 Uhr.</p>}
      <p className="hint hint--left">{T.ONLY} Einteilung: <Ext s={r.source} />.</p>
    </div>
  );
}

export function ScreenSheet(props: { profile: D.Profile; today: string; start?: Ask; onHelp: () => void; onClose: () => void }) {
  const { profile: p, today } = props;
  const [at, setAt] = useState<Ask | null>(props.start ?? null);
  const [res, setRes] = useState<{ t: Omit<Test, 'created'>; answers?: (number | null)[]; old?: boolean } | null>(null);
  const [saved, setSaved] = useState(false); const [sure, setSure] = useState(false); const t = useRef(0); useEffect(() => () => window.clearTimeout(t.current), []);
  const edit = (f: (x: D.Profile) => D.Profile) => update((s) => D.editProfile(s, p.id, f));
  const list = T.testsOf(p); const title = at ? T.bogenOf(at.id).name : 'Fragebögen';
  const show = (x: Omit<Test, 'created'>, answers?: (number | null)[], old = false) => { setSaved(old); setSure(false); setRes({ t: x, answers, old }); };
  const back = res ? () => { setRes(null); if (res.old) setAt(null); } : at ? () => setAt(null) : undefined;
  if (young(p)) return (
    <Sheet title="Fragebögen" onClose={props.onClose}>
      <p>Die Fragebögen sind nur für Erwachsene geprüft, ihre Punkte sagen bei Jüngeren nichts Sicheres aus.</p>
      <p>Machst du dir Gedanken, sprich mit jemandem, dem du vertraust, oder mit deiner Praxis.</p>
      <button type="button" className="btn btn--wide" onClick={props.onHelp}><Icon name="help" size={18} /> Hilfe und Beratung</button>
    </Sheet>
  );
  return (
    <Sheet title={title} place="Fragebögen" view={res ? (res.old ? 'alt' : 'ergebnis') : at ? 'bogen' : 'liste'} sub={at ? T.bogenOf(at.id).about : 'Selbst einschätzen, so oft du magst'} onClose={props.onClose} onBack={back}
      foot={res && !res.old ? <button type="button" className="go" aria-disabled={saved} onClick={() => { if (saved) return; edit((x) => T.putTest(x, res.t)); setSaved(true); }}>{saved ? 'Gemerkt ✓' : 'Ergebnis merken'}</button> : undefined}>
      {res ? (
        <>
          <h3 tabIndex={-1} data-view-start>{T.testName(res.t)}{res.old ? `, ${D.dayName(res.t.day, today)}` : ': dein Ergebnis'}</h3>
          <Verdict t={res.t} />
          {!res.old && <p className="hint hint--left">Gemerkt werden nur der Tag und die Punkte, nie deine Antworten. Schließt du das Fenster ohne „Merken“, ist alles weg.</p>}
          {res.answers && <PdfButton label="Ausgefüllt als PDF" hint="Mit deinen Antworten, zum Mitnehmen. Nicht verschlüsselt." make={(m) => m.auditPdf({ name: p.name, day: res.t.day, answers: res.answers })} />}
          <button type="button" className="btn btn--wide" onClick={props.onHelp}><Icon name="help" size={18} /> Hilfe und Beratung</button>
          {res.old && (sure
            ? <div className="ask" role="group" aria-label="Ergebnis wirklich löschen?"><p>Dieses Ergebnis löschen? Das lässt sich nicht zurückholen.</p><button type="button" className="btn" autoFocus onClick={() => setSure(false)}>Behalten</button><button data-del="" type="button" className="btn" onClick={() => { edit((x) => T.dropTest(x, res.t.id)); setRes(null); setAt(null); }}>Löschen</button></div>
            : <button data-del="" type="button" className="link link--wide" onClick={() => setSure(true)}>Ergebnis löschen …</button>)}
        </>
      ) : at?.id === 'audit' ? <Audit onDone={(a) => show({ id: D.newId(), kind: 'audit', day: today, points: T.sumOf(a)! }, a)} />
        : at ? <Enter ask={at} onDone={(n, sub) => show({ id: D.newId(), kind: at.id, day: today, points: n, ...(sub ? { sub } : {}) })} />
        : (
          <>
            <p>Die Menge allein sagt nicht, ob etwas zur Abhängigkeit geworden ist. Dafür gibt es kurze Fragebögen, die auch Praxen nutzen.</p>
            <div className="choices">{T.BOGEN.map((b) => <button key={b.id} type="button" className="pick" onClick={() => setAt({ id: b.id })}><span>{b.name}: {b.about}<small>{b.hint}</small></span><Icon name="arrowRight" size={18} /></button>)}</div>
            <p className="hint hint--left">Für Vapes und Nikotinbeutel fehlt noch eine anerkannte Skala.</p>
            {list.length > 0 && <><h3>Deine Ergebnisse</h3><ul className="rows">{list.map((x) => <li key={x.id} className="row"><button type="button" onClick={() => show(x, undefined, true)}><span className="row__time row__time--day">{D.dayName(x.day, today, false)}</span><span className="row__what"><b>{T.testName(x)}</b>{!p.habitSet?.plain && <small>{T.resultOf(x).word}</small>}</span><span className="row__qty">{points(x.points)}</span></button></li>)}</ul></>}
            <h3>Mitnehmen</h3>
            <PdfButton label="AUDIT als ausfüllbares PDF" hint="Leer, zum Ausfüllen am Bildschirm oder auf Papier" make={(m) => m.auditPdf()} />
          </>
        )}
    </Sheet>
  );
}

/** Eine Frage nach der anderen. Antippen geht gleich weiter, zurück geht immer. */
function Audit(props: { onDone: (a: (number | null)[]) => void }) {
  const [a, setA] = useState<(number | null)[]>(() => T.AUDIT.map(() => null)); const [i, setI] = useState(-1);
  const head = useRef<HTMLHeadingElement>(null); const wait = useRef(0);
  useEffect(() => { head.current?.focus({ preventScroll: true }); head.current?.closest('.sheet__body')?.scrollTo({ top: 0 }); }, [i]);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const ids = T.askedIn(a[0]); const pos = ids.indexOf(i);
  const go = (l: (number | null)[]) => { const n = T.askedIn(l[0]); const to = n[n.indexOf(i) + 1]; if (to !== undefined) setI(to); else props.onDone(l); };
  if (i < 0) return (
    <>
      <p>Zehn Fragen der Weltgesundheitsorganisation zu deinem Umgang mit Alkohol, die meisten zum letzten Jahr. Antworte, wie es wirklich war. Niemand sieht es außer dir.</p>
      <p>Unter 8 Punkten gilt das Risiko als gering, ab 8 besteht der Verdacht auf ein Problem. {T.ONLY}</p>
      <button type="button" className="go" data-first="" onClick={() => setI(0)}>Fragebogen beginnen</button>
      <PdfButton label="Lieber als ausfüllbares PDF" hint="Am Bildschirm oder auf Papier" make={(m) => m.auditPdf()} />
      <p className="hint hint--left">Der AUDIT ist ein gemeinfreies Instrument der WHO. Die Fragen stehen hier wörtlich in der <Ext s={T.LINKS.audit}>deutschen Fassung Lübeck</Ext>, deshalb mit „Sie“.</p>
    </>
  );
  const f = T.AUDIT[i]!;
  const pick = (n: number) => { const l = a.map((x, k) => (k === i ? n : x)); setA(l); window.clearTimeout(wait.current); wait.current = window.setTimeout(() => go(l), 250); };
  return (
    <fieldset className="choices audit">
      <p className="audit__at">Frage {i + 1} von {T.AUDIT.length}</p>
      <div className="audit__bar" aria-hidden="true"><i style={{ width: `${((i + 1) / T.AUDIT.length) * 100}%` }} /></div>
      <h3 ref={head} tabIndex={-1} id="audit-q" lang="de">{f.q}</h3>{f.sub && <p className="hint hint--left">{f.sub}</p>}
      <div role="group" aria-labelledby="audit-q">{f.a.map(([t, n]) => <button key={t} type="button" className="pick" aria-pressed={a[i] === n} onClick={() => pick(n)}><span>{t}</span>{a[i] === n && <Icon name="check" size={18} />}</button>)}</div>
      <div className="audit__nav">
        <button type="button" className="btn" onClick={() => { window.clearTimeout(wait.current); setI(pos > 0 ? ids[pos - 1]! : -1); }}><Icon name="arrowLeft" size={16} /> Zurück</button>
        {a[i] !== null && <button type="button" className="btn" onClick={() => { window.clearTimeout(wait.current); go(a); }}>Weiter <Icon name="arrowRight" size={16} /></button>}
      </div>
    </fieldset>
  );
}

/** Fagerström und ASSIST: Test steht anderswo, hier nur die Punkte */
function Enter(props: { ask: Ask; onDone: (n: number, sub?: string) => void }) {
  const { id } = props.ask; const [sub, setSub] = useState(props.ask.sub ?? (id === 'assist' ? 'cannabis' : undefined)); const [text, setText] = useState(''); const [tried, setTried] = useState(false); const box = useRef<HTMLInputElement>(null);
  const max = T.maxOf(id, sub); const n = useMemo(() => typedNumber(text, 0, max), [text, max]); const ok = n !== null && Number.isInteger(n);
  return (
    <>
      <h3>1. Fragebogen ausfüllen</h3>
      {id === 'fager' ? (
        <>
          <p>Sechs kurze Fragen, nur für Zigaretten, nicht für Vapes.</p>
          <ul className="plain"><li><Ext s={T.LINKS.fager}>Fagerström-Test als PDF</Ext> vom Bundesinstitut für Öffentliche Gesundheit</li><li>Geht das gerade nicht: <Ext s={T.LINKS.fager2}>derselbe Test bei der Universität Würzburg</Ext></li></ul>
        </>
      ) : (
        <>
          <p>Acht Fragen der WHO zu den letzten drei Monaten, mit eigenen Punkten für jeden Stoff. <b>Was du genau so nimmst, wie es dir verordnet ist, zählt nicht mit.</b></p>
          <ul className="plain">
            <li><Ext s={T.LINKS.assistForms}>Deutsche Fassung als PDF</Ext>: dort unter „Other languages“ auf „German“. Sie ist für ein Gespräch gedacht, du kannst sie auch mit deiner Praxis ausfüllen.</li>
            <li><Ext s={T.LINKS.assistWeb}>eASSIST</Ext>: auf Englisch, zählt die Punkte selbst zusammen. Auf der Seite oben gibt es auch ausfüllbare englische PDFs.</li>
          </ul>
        </>
      )}
      <p className="hint hint--left">Die Links öffnen eine andere Webseite. Was du dort eingibst, liegt bei deren Betreiber, nicht bei ES-zen. Wörtlich darf ES-zen diese Fragen nicht zeigen.</p>
      <h3>2. Punkte eintragen</h3>
      {id === 'assist' && <label className="field">Für welchen Stoff?<select value={sub} onChange={(e) => setSub(e.target.value)}>{T.SUBS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
      <form noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (ok) props.onDone(n, sub); else box.current?.focus(); }}>
        <label className="field">Punkte zusammen (0 bis {max})<input ref={box} inputMode="numeric" autoComplete="off" value={text} aria-invalid={tried && !ok} onChange={(e) => setText(e.target.value)} /></label>
        {tried && !ok && <p className="err" role="alert">Bitte eine ganze Zahl von 0 bis {max}.</p>}
        <button className="go">Einordnen</button>
      </form>
    </>
  );
}
