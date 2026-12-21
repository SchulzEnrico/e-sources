/** A355 (F-282, E1/E2/E4/E5, M9): Überblick – Zeitraum und Kategorien gelten für Ansicht, Bericht und Tabellen gleich. */
import { Icon } from '../../../src/components/Icon';
import { AimBoard, AimDays } from './Aims';
import { HabitCard } from './Habits';
import { MedRates } from './MedOnce';
import { MEDS_PAGE } from '../model/meds';
import { TipCard, TipSheet } from './Tips';
import { CardHead, DayChart, DotChart, TimeChart } from './Charts';
import { SollRow, SollSheet } from './Soll';
import * as R from '../model/soll';
import type { SollId } from '../model/sollData';
import { Show } from './Show';
import { ReportSheet } from './ReportSheet';
import { type ReactNode, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { shut } from '../model/pin';
import { askPin } from './Pin';
import * as D from '../model/data';
import * as S from '../model/stats';
import { tables } from '../model/table';
import { update } from '../model/store';
import { KINDS } from '../model/vitals';
import { FileButton, tableFile } from './PdfButton';
import { PlanGrid } from './Train';
import { planOf, sessionsOf } from '../model/training';
import { energyCurveOf } from '../model/energyCurve';
import * as E from '../model/energy';
import { de } from '../model/units';

/** A373: welcher Ring zu welcher Karte gehört und an welcher Grafik seine Linie steht (Arbeitszeit in Stunden) */
/** A374: Ringe auf jeder Karte, für die es ein Soll gibt oder geben kann (Enrico 18.12. 08:29) */
const RING_OF: Partial<Record<S.CatId, SollId[]>> = { essen: ['essen'], trinken: ['trinken'], naehr: ['kcal', 'eiweiss', 'kh', 'fett', 'ballast', 'salz'], gewicht: ['gewicht'], aktiv: ['bewegung', 'kraft', 'strecke'], medi: ['ruhe'], schlaf: ['schlaf'], arbeit: ['arbeit'], momente: ['books'] };
/** A393 (E5): Beim Rad „Energie“ trägt die Karte „Essen“ den Energie-Ring statt der Mahlzeiten; bei den Nährwerten fällt er dann weg */
const ringIds = (p: D.Profile, id: S.CatId): SollId[] | undefined => (id === 'essen' ? R.eatIds(p) : id === 'naehr' && R.eatIds(p)[0] === 'kcal' ? RING_OF.naehr!.filter((x) => x !== 'kcal') : RING_OF[id]);
/** A395 (G9): eigenes Zielgewicht als neutrale Linie – nie in der Ausnahmesituation, nie ohne Ausrichtung, kein Haken, kein „noch … kg“ */
const zielOf = (p: D.Profile): { v: number; say: string } | undefined => (p.energy?.kg && p.energy.aim && !p.soll?.off && !E.inHalt(p) ? { v: p.energy.kg, say: `dein Zielgewicht ${de(p.energy.kg)} kg` } : undefined);
const LINE_AT: Record<string, number> = { 'Getrunken am Tag': 1, 'Minuten am Tag': 1, 'Arbeitszeit am Tag': 1 / 60 };

const STEP: Record<string, string> = { t: 'Einen Tag', w: 'Eine Woche', m: 'Einen Monat', j: 'Ein Jahr' };
const LAST: Record<string, string> = { w: 'Letzte 7 Tage', m: 'Letzte 30 Tage', j: 'Letzte 12 Monate' };
const wd = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });

/**
 * A401 (Enrico 19.12. 19:03 „Beim Überblick sollen dort keine Lücken zwischen den Containern sein“): Mauerwerk – Zeilen von 2 px, jede Karte
 * spannt so viele, wie sie hoch ist. Reihenfolge im Quelltext (und damit Tab-Folge und Vorlesen) bleibt links → rechts. Eine Spalte: normal.
 */
export function useMason(): (el: HTMLDivElement | null) => void {
  const obs = useRef<ResizeObserver | null>(null); const mo = useRef<MutationObserver | null>(null);
  return useCallback((el: HTMLDivElement | null) => {
    obs.current?.disconnect(); mo.current?.disconnect(); if (!el || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      const cols = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
      for (const c of Array.from(el.children) as HTMLElement[]) c.style.gridRowEnd = cols > 1 ? `span ${Math.ceil((c.getBoundingClientRect().height + 18) / 2)}` : '';
      el.classList.toggle('is-mason', cols > 1);
    };
    const ro = new ResizeObserver(() => requestAnimationFrame(fit)); obs.current = ro; ro.observe(el);
    const watch = () => { for (const c of Array.from(el.children)) ro.observe(c); };
    const m = new MutationObserver(() => { watch(); requestAnimationFrame(fit); }); mo.current = m; m.observe(el, { childList: true }); watch(); fit();
  }, []);
}
export function Overview(props: { state: D.State; profile: D.Profile; today: string; onDay: (d: string) => void; onHelp: () => void; onTests: () => void; /** A423: „Nährwerte berechnen“ in der Karte Nährwerte */ onCalc?: () => void }) {
  const [arzt, setArzt] = useState(false); // A374
  const { state, profile: p, today } = props;
  const view = p.view;
  const span = S.SPANS.find((s) => s.id === view?.span)?.id ?? 'w';
  const [pick, setPick] = useState(''); // letzter Tag des Zeitraums; leer = heute
  useEffect(() => setPick(''), [span]);
  const days = useMemo(() => S.daysOf(view, today, pick), [view, today, pick]);
  const one = span === 't' ? days[0]! : '';
  const all = useMemo(() => S.sections(state, p, days), [state, p, days]); const list = all.filter((x) => x.id !== 'gewohn'); // die Gewohnheiten haben oben immer ihre eigene Karte
  const cols = useMemo(() => S.colsOf(days), [days]);
  const energy = useMemo(() => energyCurveOf(state, p, days, today), [state, p, days, today]); // A394 (E11): gegessen und Bedarf, nie in der Ausnahmesituation
  const curvesFor = (x: S.Section) => (x.id === 'essen' && energy ? [energy] : x.curves);
  const want = (c: S.CatId) => S.isOn(p, c);
  const set = (v: Partial<NonNullable<D.Profile['view']>>) => update((s) => D.editProfile(s, p.id, (x) => ({ ...x, view: { ...x.view, ...v } })));
  const [setup, setSetup] = useState(false); const [show, setShow] = useState<{ p: D.Profile; days: string[]; wem?: string } | null>(null); const [ask, setAsk] = useState<'pdf' | 'show' | ''>('');
  const empty = !all.length; const habits = want('gewohn'); const parts = habits ? S.habitParts(state, p) : []; const kinds = KINDS.filter((k) => p.vitals?.some((v) => v.kind === k.id));
  const csv = async () => {
    const t = tables(state, p, days, want);
    return tableFile(t, `ES-zen_Tabellen_${days[0]}${days.length > 1 ? `_bis_${days.at(-1)}` : ''}`);
  };
  const mason = useMason();
  return (
    <div className="pad__body over">
      <nav className="days" aria-label="Zeitraum verschieben">
        {span !== 'frei' && <button type="button" className="round" aria-label={`${STEP[span]} zurück`} title={`${STEP[span]} zurück`} onClick={() => setPick(D.addDays(days.at(-1)!, -days.length))}><Icon name="arrowLeft" size={18} /></button>}
        <div className="days__now">
          <h2 aria-live="polite">{one ? D.dayName(one, today) : span === 'frei' ? 'Eigener Zeitraum' : days.at(-1) === today ? LAST[span] : S.SPANS.find((x) => x.id === span)!.name}</h2>
          {!one && <p className="days__from">{S.spanText(days)}</p>}
          {one && <span className="days__pick"><input type="date" aria-label="Tag aus dem Kalender wählen" max={today} value={one} onChange={(e) => e.target.value && setPick(e.target.value)} /></span>}
          {span !== 'frei' && days.at(-1) !== today && <button type="button" className="link" onClick={() => setPick('')}>Zurück zu heute</button>}
        </div>
        {span !== 'frei' && <button type="button" className="round" aria-label={`${STEP[span]} vor`} title={`${STEP[span]} vor`} aria-disabled={days.at(-1)! >= today} onClick={() => days.at(-1)! < today && setPick(D.addDays(days.at(-1)!, days.length))}><Icon name="arrowRight" size={18} /></button>}
      </nav>
      {span === 'frei'
        ? <div className="nutri over__free"><label className="field">Von<input type="date" max={today} value={days[0]} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label><label className="field">Bis<input type="date" max={today} value={days.at(-1)} onChange={(e) => e.target.value && set({ to: e.target.value })} /></label></div>
        : <button type="button" className="link link--tiles" onClick={() => set({ span: 'frei', from: days[0], to: days.at(-1) })}>Eigenen Zeitraum wählen</button>}
      <AimBoard state={state} profile={p} day={one || today} today={today} label={one ? undefined : 'Heute'} />
      {!one && <AimDays state={state} profile={p} days={days} show={wd} />}
      <TipCard state={state} profile={p} day={days.at(-1)!} today={today} onSetup={() => setSetup(true)} />
      <button type="button" className="btn btn--wide" data-fb="Ärztliche Empfehlungen" onClick={() => setArzt(true)}><Icon name="catHeart" size={18} /> <span>Ärztliche Empfehlungen<small className="soft">{Object.keys(p.soll?.arzt ?? {}).length ? `${Object.keys(p.soll!.arzt!).length} eingetragen – ändern oder ergänzen` : 'Alle Werte deiner Praxis auf einmal eintragen'}</small></span></button>
      {arzt && <SollSheet arzt state={state} profile={p} today={today} onClose={() => setArzt(false)} />}
      <div className="cards cards--mason" ref={mason}>
        {list.map((x) => (
          <section key={x.id} className={`card c-${x.id}`} aria-label={x.name}>
            <CardHead x={x} ring={((ids) => ids && (R.ringsOf(state, p, ids, days, today).length || R.openOf(p, ids).length) ? <SollRow state={state} profile={p} ids={ids} days={days} today={today} more={x.id === 'naehr' && props.onCalc ? <CalcButton onClick={props.onCalc} /> : undefined} /> : undefined)(ringIds(p, x.id))} />
            {days.length === 1 ? <OneDay x={x} onDay={props.onDay} curves={curvesFor(x)?.map((c) => <TimeChart key={c.kind} curve={c} />)} /> : <>
            {!x.recent && <p className="hint hint--left">Eingetragen an {x.used} von {days.length} {days.length === 1 ? 'Tag' : 'Tagen'}</p>}
            {x.id === 'essen' && energy && <TimeChart curve={energy} />}
            {x.curves?.length ? x.curves.map((c) => <TimeChart key={c.kind} curve={c} />) : x.charts.map((c) => { const id = LINE_AT[c.name] ? RING_OF[x.id]?.[0] : undefined; const l = id ? R.lineOf(p, id) : {}; const k = LINE_AT[c.name] ?? 1; const so = id ? R.sollOf(p, id) : null; const tk = x.id === 'gewicht' && !R.sollOf(p, 'gewicht') ? zielOf(p) : undefined; return <DayChart key={c.name} chart={c} cols={cols} mark={tk} aim={l.aim && l.aim * k} limit={l.limit && l.limit * k} pale={so?.from !== 'standard'} calm={R.calmOf(p)} say={so ? (so.from === 'arzt' ? 'ärztlich festgelegt' : so.from === 'eigen' ? 'dein Ziel' : `Soll (${so.source!.name})`) : undefined} />; })}
            {x.dots && <DotChart rows={x.dots} cols={cols} />}
            {x.plans?.map((id) => <PlanGrid key={id} profile={p} plan={id} days={x.recent ? undefined : days} title={x.plans!.length > 1 ? planOf(p, id)?.name ?? sessionsOf(p, id).at(-1)?.planName : undefined} />)}
            {x.facts.map((f) => <p key={f} className="fact">{f}</p>)}
            <details className="more"><summary>Tag für Tag</summary><ul className="rows" data-fb="Überblick: Tag">{[...x.rows].reverse().map((r) => <li key={r.day} className="row"><button type="button" aria-label={`${wd(r.day)} öffnen: ${r.lines.join(', ')}`} onClick={() => props.onDay(r.day)}><span className="row__time row__time--day">{wd(r.day)}</span><span className="row__what">{r.lines.map((l, i) => <small key={i}>{l}</small>)}</span></button></li>)}</ul></details>
            </>}
          </section>
        ))}
        {MEDS_PAGE && <MedRates state={state} profile={p} day={days.at(-1)!} today={today} onHelp={props.onHelp} onTests={props.onTests} />}
        <HabitCard state={state} profile={p} day={days.at(-1)!} today={today} onHelp={props.onHelp} onTests={props.onTests} none={!list.length && <p className="over__none">{one ? 'An diesem Tag ist hier nichts eingetragen.' : 'In diesem Zeitraum ist hier nichts eingetragen.'}</p>} />
      </div>
      <h3 className="over__more">Auswahl und Mitnehmen</h3>
        <fieldset className="chips"><legend>Was soll dabei sein?</legend>
          {S.catsFor(p).map((c) => <button key={c.id} type="button" className="chip" aria-pressed={want(c.id)} onClick={() => { const go = () => update((s) => D.editProfile(s, p.id, (x) => S.toggleCat(x, c.id))); if (c.id === 'momente' && shut(p)) askPin(() => { if (!p.view?.on?.includes('momente')) go(); }); else go(); }}>{c.name}</button>)}
        </fieldset>
        {want('koerper') && kinds.length > 1 && <fieldset className="chips"><legend>Welche Körperwerte?</legend>{kinds.map((k) => <button key={k.id} type="button" className="chip" aria-pressed={S.vitalOn(p, k.id)} onClick={() => update((s) => D.editProfile(s, p.id, (x) => S.toggleVital(x, k.id)))}>{k.name}</button>)}</fieldset>}
        {parts.length > 1 && <fieldset className="chips"><legend>Welche Gewohnheiten?</legend>{parts.map((k) => <button key={k.id} type="button" className="chip" aria-pressed={S.habitOn(p, k.id)} onClick={() => update((s) => D.editProfile(s, p.id, (x) => S.toggleHabit(x, k.id)))}>{k.name}</button>)}</fieldset>}
      <button type="button" className="btn btn--wide" onClick={() => setSetup(true)}><Icon name="sliders" size={18} /> <span>Hinweise einstellen<small className="soft">Zucker, Fette, Arbeitszeit, Schlaf und Ringe zum Soll einzeln abschalten</small></span></button>
      {setup && <TipSheet state={state} profile={p} onClose={() => setSetup(false)} />}
      {ask && <ReportSheet state={state} profile={p} today={today} days={days} go={ask} onShow={(q, d, wem) => { setAsk(''); setShow({ p: q, days: d, wem }); }} onClose={() => setAsk('')} />}
      {show && <Show state={state} profile={show.p} days={show.days} wem={show.wem} want={(c) => S.inReport(show.p, c)} onClose={() => setShow(null)} />}
      <button type="button" className="btn btn--wide show-open" aria-haspopup="dialog" onClick={() => setAsk('show')}><Icon name="maximize" size={18} /> <span>Beim Arzttermin zeigen<small className="soft">Arzt oder Praxis antippen, dann groß, hell und ohne Knöpfe, zum Vorlegen auf diesem Gerät</small></span></button>
      <div className="files" role="group" aria-label="Mitnehmen">
        <button type="button" className="btn btn--wide" aria-haspopup="dialog" onClick={() => setAsk('pdf')}><Icon name="docPdf" size={18} /> <span>{one ? 'Tagesbericht als PDF' : 'Bericht als PDF'}<small className="soft">Arzt oder Praxis antippen oder selbst wählen, was hinein soll</small></span></button>
        <FileButton label="Tabellen für Excel" hint={habits ? 'Mit Gewohnheiten. Nicht verschlüsselt.' : 'Je Bereich eine CSV-Datei. Nicht verschlüsselt.'} icon="table" what="Datei" off={empty} make={csv} />
      </div>
      <p className="hint hint--left">Ansicht und Tabellen enthalten genau das, was hier gewählt ist. Bericht und Arzttermin fragen vorher noch einmal; gewählte Bereiche stehen dort auch ohne Eintrag. Notizen, Workbooks und Gewohnheiten sind nur dabei, wenn du sie antippst. Verschickt wird nichts von selbst.</p>
    </div>
  );
}

/** Zeitraum „Tag“: Summen und alle Zeilen, ohne Grafik */
function OneDay({ x, onDay, curves }: { x: S.Section; onDay: (d: string) => void; /** A389: Kurve je Körperwert auch am einzelnen Tag */ curves?: ReactNode }) {
  const r = x.rows[0];
  return <>{curves}{S.dayFacts(x).map((f) => <p key={f} className="fact">{f}</p>)}{r && <ul className="oneday__list">{r.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}{r && <button type="button" className="link" onClick={() => onDay(r.day)}>Diesen Tag öffnen</button>}</>;
}

/**
 * A423 (Enrico 20.12. 17:34, Bildschirmfoto Nährwerte mit fünf Ringen: „Können wir das Nährwerte berechnen an die Stelle machen, wo hier noch
 * ein Element fehlt? Der Button sollte dann aber eine andere Farbe haben. Damit man ihn auch als Button erkennt.“): letztes Feld im Raster der
 * Ringe, gleich groß wie ein Ring („in einer Flucht“), aber in Akzentfarbe gefüllt wie die Hauptknöpfe (`.btn--go`).
 */
/** A423; A425 (Enrico 20.12. 18:23 „nur im Überblick verfügbar, aber nicht unter Eintragen beim Essen“): auch an den Ringen unter Eintragen › Essen */
export function CalcButton(props: { onClick: () => void; fb?: string }) {
  return <button type="button" className="soll soll--go" data-fb={props.fb ?? 'Nährwerte berechnen (Karte)'} onClick={props.onClick}><span className="soll__pic" aria-hidden="true"><Icon name="catFood" size={22} /></span><span className="soll__text"><b>Nährwerte berechnen</b><small>Zutaten in Gramm</small></span></button>;
}
