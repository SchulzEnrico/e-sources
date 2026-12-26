/**
 * A391 (F-282, Doc A390 P1–P11, Stufe 1): Trainingspläne – Pläne, „Training heute“ mit Timer, Tabelle wie das Blatt mit Kurve je
 * Übung und „Plan übernehmen“ (Foto, Text, Datei). Keine Bewertung, kein Rot, keine Serie; leer heißt nicht gemacht.
 */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { type Cell, type Draft, PLAN_FILE, planFile, readPlanAny, readPlanText, takeDraft } from '../model/planRead';
import { current, update } from '../model/store';
import * as T from '../model/training';
import { exCurve } from '../model/exCurve';
import { de, range } from '../model/units';
import { bell } from './CalmTimer';
import { PointChart } from './Charts';
import { shareOrDownload } from './out';
import { ApplyChanges, focusApply } from './Apply';
import { focusSoon } from './focusSoon';
import { Chips, Sheet } from './Sheet';
import { useAwake } from './useAwake';
import { isGuest } from '../model/keep';
import { ModeDial, Wheel } from './Wheel';
import { ClockBar } from './TrainClock';
import { begun, dropRun, goOn, holdRun, putRun, runAt, type RunClock, runMinutes, runsOf, type TrainRun, useRuns, type Vals } from '../model/trainRun';
import { PRINT_SPANS, type PrintSpan, printDays, printSay } from '../model/planPdf';
import { PdfButton } from './PdfButton';
import { Grip, useDragSort } from './DragSort';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));

/** A400 (Enrico 19.12. 18:32): öffnet die Seite „Training“ – kein Fenster mehr */
export function TrainAdd(props: { onOpen: () => void }) {
  return <button type="button" className="add" data-fb="Trainingspläne" onClick={props.onOpen}><Icon name="list" size={22} /><span><b>Trainingspläne</b><small>Seite „Training“: Training heute, Tabelle wie auf Papier, Pläne ändern</small></span></button>;
}
/** A395: Schnellzugriff oben unter „Bewegung“ – „Training heute“ mit dem aktuellen Plan, ohne Umweg über „Trainingspläne“ */
export function TrainNow(props: { profile: D.Profile; day: string; today: string; onOpen: (plan: string) => void }) {
  const runs = useRuns(props.profile); const plan = T.currentPlan(props.profile); if (!plan) return null;
  const on = runs.find((r) => r.plan === plan.id && r.day === props.day); const last = T.sessionsOf(props.profile, plan.id).at(-1);
  return (
    <button type="button" className="add add--now" data-fb="Training heute direkt" onClick={() => props.onOpen(plan.id)}>
      <Icon name="play" size={22} /><span><b>{on ? (on.since ? 'Training läuft – weiter' : 'Angefangenes Training – weiter') : `Training ${D.dayLower(props.day, props.today)}`}</b><small>{plan.name}{last ? ` · zuletzt ${D.dayLower(last.day, props.today)}` : ''}</small></span>
    </button>
  );
}
/** A450: angefangen, aber nicht „Fertig“ – an einem anderen Tag oder mit einem anderen Plan */
function RunLeft(props: { profile: D.Profile; run: TrainRun; today: string; onOpen: () => void }) {
  const { run: r } = props; const n = Object.keys(r.saved).length;
  return <button type="button" className="add add--left" data-fb="Angefangenes Training" onClick={props.onOpen}><Icon name="play" size={22} /><span><b>{r.since ? 'Training läuft – weiter' : 'Angefangenes Training – weiter'}</b><small>{T.planOf(props.profile, r.plan)?.name} · {D.dayLower(r.day, props.today)} · {n === 1 ? '1 Übung' : `${n} Übungen`} gespeichert</small></span></button>;
}
/** Zeile in der Tagesansicht */
export function TrainRow(props: { session: T.Session; fresh: boolean; onOpen: () => void }) {
  const { session: s } = props; const small = `Training · ${T.sessionText(s)}`;
  return <li className={props.fresh ? 'row is-fresh' : 'row'} id={`e-${s.id}`}><button type="button" data-fb="Training in der Tagesansicht" onClick={props.onOpen} aria-label={`${s.start ?? 'ohne Uhrzeit'}, ${s.planName}, ${small} – ändern`}><span className="row__time">{s.start ?? '–'}</span><span className="row__what"><b>{s.planName}</b><small>{small}</small>{s.note && <small className="row__note">{s.note}</small>}</span></button></li>;
}

/** A400: Unteransichten der Seite „Training“ – je als Fenster über der Seite */
export type TrainView = { k: 'edit'; plan: string } | { k: 'today'; plan: string; session?: T.Session; /** A450: angefangenes Training eines anderen Tages */ day?: string } | { k: 'take' } | { /** A449 */ k: 'print'; plan: string };

/**
 * A400 (Enrico 19.12. 18:32 „Das soll eine eigene Oberfläche wie auch Essen usw. sein“): Seite „Training“ im Seiten-Rad.
 * Gleicher Aufbau wie „Eintragen“: links die Pläne und was an diesem Tag schon trainiert wurde, rechts die Tabelle direkt auf der Seite.
 * „Training heute“, „Plan ändern“ und „Plan übernehmen“ liegen als Fenster darüber.
 */
export function TrainPage(props: { profile: D.Profile; day: string; today: string; /** Plan der Tabelle */ shown: string | null; onShow: (plan: string) => void; /** ein Fenster ist offen: leere Pläne erst danach wegräumen */ busy: boolean; fresh: string; onOpen: (v: TrainView) => void; onSession: (s: T.Session) => void }) {
  const p = props.profile; const plans = T.plansOf(p);
  // A395 (Enrico 16:22): leere, nie benutzte Pläne verschwinden, sobald die Seite ohne Fenster zu sehen ist (T.emptyPlans(p))
  useEffect(() => { if (!props.busy) for (const x of T.emptyPlans(p)) edit(p.id, (q) => T.dropPlan(q, x.id)); }, [props.busy]); // eslint-disable-line react-hooks/exhaustive-deps
  const make = () => { const plan = T.newPlan(plans.length ? 'Neuer Plan' : 'Startplan'); edit(p.id, (x) => T.putPlan(x, plan)); props.onOpen({ k: 'edit', plan: plan.id }); };
  const shown = plans.find((x) => x.id === props.shown) ?? T.currentPlan(p) ?? plans[0];
  const dayWord = D.dayLower(props.day, props.today);
  const done = T.sessionsOn(p, props.day); const now = T.currentPlan(p)?.id;
  // A450: was der Knopf darüber nicht schon zeigt – anderer Tag oder anderer Plan
  const left = useRuns(p).filter((r) => r.day !== props.day || r.plan !== now);
  const table = useRef<HTMLElement>(null);
  const show = (id: string) => { props.onShow(id); window.setTimeout(() => table.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 0); };
  return (
    <div className="cols">
      <section className="pad__body" aria-label="Trainingspläne">
        <h3>Trainingspläne</h3>
        <TrainNow profile={p} day={props.day} today={props.today} onOpen={(plan) => props.onOpen({ k: 'today', plan })} />
        {left.map((r) => <RunLeft key={`${r.plan} ${r.day}`} profile={p} run={r} today={props.today} onOpen={() => props.onOpen({ k: 'today', plan: r.plan, day: r.day })} />)}
        {!plans.length && <p className="hint hint--left">Ein Plan hat deine Übungen. An jedem Tag trägst du unter „Training {dayWord}“ ein, wie viele es waren – wie auf einem Blatt Papier. Leer heißt nicht gemacht.</p>}
        <ul className="rows trains">
          {plans.map((x) => {
            const n = T.shownEx(x).length; const last = T.sessionsOf(p, x.id).at(-1);
            return (
              <li key={x.id} className={x.id === shown?.id ? 'row train is-shown' : 'row train'} data-fb="Trainingsplan">
                <div className="row__what"><b>{x.name}</b><small>{n} {n === 1 ? 'Übung' : 'Übungen'}{last ? ` · zuletzt ${D.dayLower(last.day, props.today)}` : ''}</small></div>
                <div className="train__do">
                  <button type="button" className="btn" disabled={!n} onClick={() => props.onOpen({ k: 'today', plan: x.id })}><Icon name="play" size={18} /> Training {dayWord}</button>
                  <button type="button" className="btn" aria-pressed={x.id === shown?.id} onClick={() => show(x.id)}><Icon name="table" size={18} /> Tabelle</button>
                  <button type="button" className="btn" onClick={() => props.onOpen({ k: 'edit', plan: x.id })}><Icon name="rename" size={18} /> Plan ändern</button>
                  <button type="button" className="btn" disabled={!n} onClick={() => props.onOpen({ k: 'print', plan: x.id })}><Icon name="docPdf" size={18} /> Drucken</button>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="adds" role="group" aria-label="Neuer Plan">
          <button type="button" className="add" onClick={make}><Icon name="plus" size={22} /><span><b>{plans.length ? 'Neuen Plan anlegen' : 'Ersten Plan anlegen'}</b><small>Übungen von Hand eintragen</small></span></button>
          <button type="button" className="add" onClick={() => props.onOpen({ k: 'take' })}><Icon name="import" size={22} /><span><b>Plan übernehmen</b><small>Aus einem Foto deines Blatts, aus Text oder einer Datei (z. B. Strong, Hevy)</small></span></button>
        </div>
        <h3>Training {dayWord}</h3>
        {done.length ? <ul className="rows" data-fb="Training an diesem Tag">{done.map((s) => <TrainRow key={s.id} session={s} fresh={s.id === props.fresh} onOpen={() => props.onSession(s)} />)}</ul> : <p className="hint hint--left">Noch nichts eingetragen.</p>}
      </section>
      <section className="pad__body" aria-label="Trainingstabelle" ref={table} data-fb="Trainingstabelle auf der Seite">
        <h3>Tabelle{shown ? ` · ${shown.name}` : ''}</h3>
        {shown ? <PlanGrid profile={p} plan={shown.id} onSession={props.onSession} /> : <p className="hint hint--left">Hier steht die Tabelle wie auf dem Blatt, sobald es einen Plan gibt.</p>}
      </section>
    </div>
  );
}

/** Fenster über der Seite „Training“ (und von „Eintragen“ aus: „Training heute direkt“, Training in der Tagesansicht). „Zurück“ führt zur Seite. */
export function TrainSheet(props: { profile: D.Profile; day: string; today: string; session?: T.Session; view?: TrainView; onClose: () => void; /** zur Seite „Training“ */ onPage: (plan?: string) => void; onSaved: (id: string) => void }) {
  const p = props.profile;
  const view: TrainView = props.session ? { k: 'today', plan: props.session.plan, session: props.session } : props.view ?? (() => { const r = runsOf(p).find((x) => x.day === props.day); return r ? { k: 'today', plan: r.plan } : { k: 'take' }; })();
  const back = () => props.onPage();
  if (view.k === 'print') return <PlanPrint profile={p} plan={view.plan} day={props.day} today={props.today} onClose={props.onClose} onBack={back} />;
  if (view.k === 'edit') return <PlanEdit profile={p} plan={view.plan} onClose={props.onClose} onBack={back} />;
  // A398 (Selbstprüfung): Gibt es an dem Tag schon ein Training mit diesem Plan (etwa übernommen), öffnet es sich zum Ändern – vorher stand „Noch nichts eingetragen“ und Speichern legte ein zweites an
  const there = view.k === 'today' && !view.session && !runAt(p.id, view.plan, props.day) ? T.sessionsOn(p, props.day).find((x) => x.plan === view.plan) : undefined;
  if (view.k === 'today') return <TrainToday key={there?.id ?? 'neu'} profile={p} plan={view.plan} session={view.session ?? there} day={view.session?.day ?? props.day} today={props.today} onClose={props.onClose} onBack={props.session ? undefined : back} onSaved={props.onSaved} />;
  return <TakePlan profile={p} today={props.today} onClose={props.onClose} onBack={back} onDone={(plan) => props.onPage(plan)} />;
}

// ---------------------------------------------------------------- Plan ändern (P2, P3)
function PlanEdit(props: { profile: D.Profile; plan: string; onClose: () => void; onBack: () => void }) {
  const p = props.profile; const stored = T.planOf(p, props.plan);
  const [add, setAdd] = useState(''); const [info, setInfo] = useState(''); const [sure, setSure] = useState(false);
  // A413: Ziehen am Griff (Maus, Finger, Tastatur) – der Hook steht vor dem frühen Zurückgeben
  const moveRef = useRef<(id: string, to: number) => void>(() => undefined); const sort = useDragSort((id, to) => moveRef.current(id, to)); const [said, setSaid] = useState('');
  const sayT = useRef(0); useEffect(() => () => window.clearTimeout(sayT.current), []);
  // A409 (Doc A409 K8, Enrico 20.12. 07:46): Entwurf – gespeichert wird erst mit „Änderungen übernehmen“, wie in allen Kacheln
  const [draft, setDraft] = useState(stored); const [warn, setWarn] = useState(false); const [swapAt, setSwapAt] = useState(''); const [swapName, setSwapName] = useState('');
  const plan = stored && draft;
  if (!plan || !stored) return <Sheet place="Trainingsplan ändern" title="Plan ändern" onClose={props.onClose} onBack={props.onBack}><p className="hint">Diesen Plan gibt es nicht mehr.</p></Sheet>;
  const shown = T.shownEx(plan); const hidden = plan.ex.filter((e) => e.off);
  const put = (x: T.Plan) => setDraft(x);
  const bare = (x: T.Plan) => JSON.stringify({ ...x, changed: undefined });
  const differs = bare(plan) !== bare(stored) && !!plan.name.trim();
  const apply = (): string => { if (!T.planOf(current().profiles.find((y) => y.id === p.id) ?? p, plan.id)) return 'Nicht übernommen: Plan nicht gefunden. Bitte die Seite neu laden.'; const renamed = plan.name.trim() !== stored.name.trim(); const n = T.sessionsOf(p, plan.id).length; edit(p.id, (y) => T.putPlanNamed(y, plan)); setWarn(false);
    // A410: Entwurf = gespeicherter Stand – sonst blieb der Knopf nach „Plan geändert ✓“ rot und „Fertig“ meldete „Noch nicht übernommen“
    const saved = T.planOf(current().profiles.find((y) => y.id === p.id) ?? p, plan.id); if (saved) setDraft(saved); return renamed && n ? `Plan geändert ✓ – neuer Name auch in ${n === 1 ? '1 Training' : `${n} Trainings`}` : 'Plan geändert ✓'; };
  const done = () => { if (differs) { setWarn(true); focusApply(); return; } props.onBack(); };
  const replace = (e: T.Exercise) => { const n = swapName.trim(); if (!n || n === e.name) return; const next = T.replaceEx(p, plan, e.id, n, D.dayKey(new Date())); put(next); const nu = next.ex.find((x) => !plan.ex.some((y) => y.id === x.id)); if (nu) focusSoon(`[id="ex-${nu.id}"] summary`); /* A434: vorher auf body */ setSwapAt(''); setSwapName(''); say(`„${e.name}“ ersetzt durch „${n}“`); };
  const setEx = (id: string, f: (e: T.Exercise) => T.Exercise) => put({ ...plan, ex: plan.ex.map((e) => (e.id === id ? f(e) : e)) });
  const say = (t: string) => { setSaid(t); window.clearTimeout(sayT.current); sayT.current = window.setTimeout(() => setSaid(''), 2000); };
  const move = (id: string, to: number) => put(T.moveEx(plan, id, to, T.homeGroup(stored, id)));
  const moveBtn = (id: string, to: number) => { move(id, to); window.setTimeout(() => document.getElementById(`ex-${id}`)?.querySelector<HTMLButtonElement>('.ex__move')?.focus(), 0); };
  moveRef.current = move;
  const addEx = () => { const n = add.trim(); if (!n) return; put({ ...plan, ex: [...plan.ex, T.newEx(n)] }); setAdd(''); };
  // A399 (Regel A398): Übungen aus anderen Plänen, Gruppen und Bänder nie zweimal tippen
  const others = T.otherEx(p, plan.id); const groups = T.withOpen(plan.ex.flatMap((e) => T.groupsOf(e)), T.usedOf(p, plan.id, 'group', 12)); const bands = T.withOpen(plan.ex.map((e) => e.band), T.usedOf(p, plan.id, 'band', 12)); // A416: Entwurf zuerst – sofort bei allen Übungen
  const takeEx = (e: T.Exercise) => { put({ ...plan, ex: [...plan.ex, T.copyEx(e)] }); say(`„${e.name}“ hinzugefügt`); };
  const used = (label: string, list: string[], now: string | undefined, set: (v: string) => void) => list.length > 0 && <fieldset className="chips ex__used"><legend>{label}</legend>{list.map((v) => <button key={v} type="button" className="chip" aria-pressed={now?.trim() === v} onClick={() => set(v)}>{v}</button>)}</fieldset>;
  return (
    <Sheet place="Trainingsplan ändern" title="Plan ändern" sub={plan.name} onClose={props.onClose} onBack={props.onBack}
      foot={<><ApplyChanges label="Plan ändern" fb="Plan ändern" differs={differs} onApply={apply} warn={warn} onDiscard={props.onBack} /><button type="button" className="go" onClick={done}>Fertig</button></>}>
      <p className="hint hint--left">Änderst du etwas, ist „Änderungen übernehmen“ unten rot umrandet. Erst damit wird der Plan gespeichert. Alte Tage behalten, was damals galt. Die Räder sind gesperrt, damit sie sich beim Scrollen nicht verstellen: erst antippen, dann drehen.</p>
      <label className="field">Name des Plans (gilt auch für alle eingetragenen Trainings)<input value={plan.name} autoComplete="off" maxLength={80} onChange={(e) => put({ ...plan, name: e.target.value || ' ' })} /></label>
      <div className="wheels wheels--one"><Wheel guard label="Satzpause für den Timer" values={range(15, 300, 15)} value={plan.rest ?? T.REST_DEFAULT} format={(v) => `${de(v)} s`} onChange={(v) => put({ ...plan, rest: v })} type={{ max: 600, done: (v) => put({ ...plan, rest: Math.round(v) }) }} /></div>
      <h4>Übungen</h4>
      <p className="hint hint--left">Zum Sortieren am Griff <Icon name="dragMove" size={14} /> ziehen – mit Maus oder Finger – oder die Pfeile antippen. Per Tastatur: Griff wählen, dann Pfeil hoch oder runter. Das „i“ öffnet die Übungsbeschreibung. Was schon eingetragen ist, wird beim Entfernen nur ausgeblendet.</p>
      <ol className="exs" data-fb="Übungen im Plan" data-sortlist>
        {shown.map((e, i) => (
          <li key={e.id} id={`ex-${e.id}`} data-sort={e.id} className={`ex${sort.rowClass(e.id, i)}`}>
            {(i === 0 || shown[i - 1]!.group !== e.group) && e.group && <p className="ex__group">{e.group}</p>}
            <div className="ex__head">
              <Grip id={e.id} name={e.name} index={i} count={shown.length} begin={sort.begin} onMove={move} />
              <span className="ex__nr" aria-hidden="true">{i + 1}</span>
              <label className="field ex__name">Übung {i + 1}<input className="exn" value={e.name} autoComplete="off" maxLength={80} onChange={(ev) => setEx(e.id, (x) => ({ ...x, name: ev.target.value || ' ' }))} /></label>
              <InfoButton name={e.name} id={e.id} open={info === e.id} has={!!e.how} onClick={() => setInfo(info === e.id ? '' : e.id)} />
              <button type="button" className="round ex__move" aria-label={`${e.name} nach oben`} title="Nach oben" aria-disabled={i === 0} onClick={() => i > 0 && moveBtn(e.id, i - 1)}><Icon name="chevronUp" size={18} /></button>
              <button type="button" className="round" aria-label={`${e.name} nach unten`} title="Nach unten" aria-disabled={i === shown.length - 1} onClick={() => i < shown.length - 1 && moveBtn(e.id, i + 1)}><Icon name="chevronDown" size={18} /></button>
            </div>
            {info === e.id && <div className="exinfo" id={`info-${e.id}`} data-fb="Übungsbeschreibung im Plan">
              {e.how && <HowText text={e.how} />}
              <label className="field">Übungsbeschreibung<textarea rows={4} maxLength={T.HOW_MAX} value={e.how ?? ''} placeholder="z. B. Rücken gerade, langsam runter – oder ein Link zu einem Video" onChange={(ev) => setEx(e.id, ({ how: _, ...x }) => (ev.target.value.trim() ? { ...x, how: ev.target.value } : x))} /></label>
              <p className="hint hint--left">Gespeichert wird mit „Änderungen übernehmen“ unten.</p>
            </div>}
            <details className="more">
              <summary>Zählart und Felder: {T.COUNTS.find((c) => c.id === e.count)!.name}{e.also?.length ? `, auch ${e.also.join(', ')}` : ''}{e.sets ? `, ${e.sets} Sätze` : ''}{e.kgStd ? `, ${de(e.kgStd)} kg` : ''}{e.band ? `, ${e.band}` : ''}{e.side ? ', je Seite' : ''}</summary>
              <Chips label="Gezählt in" options={T.COUNTS.map((c) => c.name)} value={T.COUNTS.find((c) => c.id === e.count)!.name} onChange={(v) => { const c = T.COUNTS.find((x) => x.name === v); if (c) setEx(e.id, (x) => ({ ...x, count: c.id })); }} />
              {e.count !== 'ok' && <>
                <label className="check"><input type="checkbox" checked={!!e.sets} onChange={(ev) => setEx(e.id, ({ sets: _, ...x }) => (ev.target.checked ? { ...x, sets: 3 } : x))} /> In Sätzen</label>
                {e.sets && <div className="wheels wheels--one"><Wheel guard label="Wie viele Sätze" values={range(2, 10, 1)} value={e.sets} format={(v) => `${v} Sätze`} onChange={(v) => setEx(e.id, (x) => ({ ...x, sets: v }))} /></div>}
                {/* A416 (Enrico 14:30): Gewicht als Vorgabe für das Rad im Training, z. B. Hanteln oder Gewichtsweste */}
                <div className="wheels wheels--one"><Wheel guard label="Gewicht kg (Vorgabe im Training)" values={KGS} value={e.kgStd ?? 0} format={(v) => (v ? `${de(v)} kg` : 'ohne')} onChange={(v) => setEx(e.id, ({ kgStd: _, ...x }) => (v > 0 ? { ...x, kgStd: v } : x))} type={{ max: T.MAX.kg, done: (v) => setEx(e.id, ({ kgStd: _, ...x }) => (v > 0 ? { ...x, kgStd: v } : x)) }} /></div>
                <label className="check"><input type="checkbox" checked={!!e.side} onChange={(ev) => setEx(e.id, ({ side: _, ...x }) => (ev.target.checked ? { ...x, side: true } : x))} /> Je Seite (links und rechts gleich oft)</label>
              </>}
              {used('Schon benutzt: antippen übernimmt', bands, e.band, (v) => setEx(e.id, (x) => ({ ...x, band: v })))}
              <label className="field">Band oder Hilfsmittel (Vorgabe im Training)<input value={e.band ?? ''} autoComplete="off" maxLength={60} placeholder="z. B. rotes Band" onChange={(ev) => setEx(e.id, ({ band: _, ...x }) => (ev.target.value ? { ...x, band: ev.target.value } : x))} /></label>
              <label className="field">Zielwert (zur Erinnerung)<input value={e.goal ?? ''} autoComplete="off" maxLength={60} placeholder="z. B. 3 × 12" onChange={(ev) => setEx(e.id, ({ goal: _, ...x }) => (ev.target.value ? { ...x, goal: ev.target.value } : x))} /></label>
              {/* A416 (Enrico 14:32): mehrere Gruppen je Übung – antippen wählt oder entfernt, die erste bestimmt den Platz */}
              {groups.length > 0 && <fieldset className="chips ex__used"><legend>Gruppen: antippen wählt oder entfernt, mehrere möglich</legend>{groups.map((v) => <button key={v} type="button" className="chip" aria-pressed={T.groupsOf(e).some((g) => g.trim().toLowerCase() === v.toLowerCase())} onClick={() => setEx(e.id, (x) => T.toggleGroup(x, v))}>{v}</button>)}</fieldset>}
              <label className="field">Erste Gruppe (bestimmt den Platz im Plan)<input value={e.group ?? ''} autoComplete="off" maxLength={60} placeholder="z. B. Dehnen" onChange={(ev) => setEx(e.id, ({ group: _, also: a, ...x }) => (ev.target.value ? { ...x, group: ev.target.value, ...(a ? { also: a } : {}) } : (a?.length ? { ...x, group: a[0]!, ...(a.length > 1 ? { also: a.slice(1) } : {}) } : x)))} /></label>
              {e.group && <AddGroup name={e.name} onAdd={(v) => setEx(e.id, (x) => (T.groupsOf(x).some((g) => g.toLowerCase() === v.toLowerCase()) ? x : T.toggleGroup(x, v)))} />}
              {(e.also?.length ?? 0) > 0 && <p className="hint hint--left">Gruppen: {T.groupsOf(e).join(', ')}. Die erste bestimmt den Platz, in den weiteren ist die Übung auch zu finden.</p>}
              {swapAt === e.id ? <form className="ex__swap" onSubmit={(ev) => { ev.preventDefault(); replace(e); }}>
                <label className="field">Ersetzen durch<input autoFocus className="exn" value={swapName} autoComplete="off" maxLength={80} placeholder="z. B. Ausfallschritt" onChange={(ev) => setSwapName(ev.target.value)} /></label>
                <button type="submit" className="btn" aria-disabled={!swapName.trim() || swapName.trim() === e.name}><Icon name="sync" size={18} /> Ersetzen</button> <button type="button" className="link" onClick={() => { setSwapAt(''); setSwapName(''); }}>Abbrechen</button>
                <p className="hint hint--left">Die neue Übung steht an derselben Stelle, mit Zählart und Feldern. Die Werte der alten bleiben getrennt stehen, weil sie nicht vergleichbar sind.</p>
              </form> : <button type="button" className="link" onClick={() => { setSwapAt(e.id); setSwapName(''); }}>Übung ersetzen</button>}
              <button type="button" className="link" onClick={() => { const by = shown[i + 1] ?? shown[i - 1]; if (by) focusSoon(`[id="ex-${by.id}"] summary`); /* A434: weiter bei der Nachbarübung */ put(T.dropExIn(p, plan, e.id)); say(`„${e.name}“ ${T.tableOf(p, plan.id, 1e6).rows.some((r) => r.ex === e.id && r.cells.some(Boolean)) ? 'ausgeblendet' : 'entfernt'}`); }}>Übung entfernen</button>
            </details>
          </li>
        ))}
      </ol>
      {said && <p className="took" role="status"><Icon name="check" size={18} /> {said}</p>}
      {others.length > 0 && <fieldset className="chips ex__others" data-fb="Aus anderen Plänen"><legend>Aus anderen Plänen: antippen übernimmt die Übung mit Zählart und Feldern</legend>
        {others.map((e) => <button key={e.id} type="button" className="chip" onClick={() => takeEx(e)}><span className="exn">{e.name}</span>{e.group ? <small> · {e.group}</small> : null}</button>)}
      </fieldset>}
      <form className="ex__add" onSubmit={(ev) => { ev.preventDefault(); addEx(); }}>
        <label className="field">Neue Übung<input className="exn" value={add} autoComplete="off" maxLength={80} placeholder="z. B. Kniebeuge" onChange={(ev) => setAdd(ev.target.value)} /></label>
        <button type="submit" className="btn" aria-disabled={!add.trim()}><Icon name="plus" size={18} /> Hinzufügen</button>
      </form>
      {hidden.length > 0 && <details className="more" data-fb="Ausgeblendete Übungen"><summary>Ausgeblendet ({hidden.length})</summary><ul className="rows">{hidden.map((e) => <li key={e.id} className="row"><span className="row__what"><b className="exn">{e.name}</b>{e.swap?.by ? <small className="soft"> · am {T.dayLabel(e.swap.day)} ersetzt durch „{plan.ex.find((x) => x.id === e.swap!.by)?.name ?? 'eine andere Übung'}“</small> : null}</span><button type="button" className="btn" onClick={() => put(T.showExIn(plan, e.id))}>Wieder zeigen</button></li>)}</ul></details>}
      <button type="button" className="btn btn--wide" onClick={() => void shareOrDownload(new Blob([planFile(plan)], { type: 'application/json' }), `${PLAN_FILE}-${plan.name.replace(/[^\p{L}\d]+/gu, '-')}.json`)}><Icon name="export" size={18} /> Plan als Datei sichern</button>
      {!sure ? <button data-del="" type="button" className="link link--wide" onClick={() => setSure(true)}>Plan löschen</button>
        : <p className="hint hint--left" role="alert">Plan „{plan.name}“ löschen? Eingetragene Trainings bleiben mit ihren Werten stehen. <button data-del="" type="button" className="link" onClick={() => { edit(p.id, (y) => T.dropPlan(y, plan.id)); dropRun(p.id, plan.id); props.onBack(); }}>Ja, löschen</button> <button type="button" className="link" autoFocus onClick={() => setSure(false)}>Nein</button></p>}
    </Sheet>
  );
}

// ---------------------------------------------------------------- Training heute (P4, P6)
/** A416: weitere Gruppe für eine Übung eintippen (Enter oder Knopf) */
function AddGroup(props: { name: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState('');
  const box = useRef<HTMLInputElement>(null);
  // A417: Fokus zurück ins Feld – sonst bleibt er auf dem nun abgeschalteten „Hinzufügen“
  const go = () => { const t = v.trim(); if (!t) return; props.onAdd(t); setV(''); box.current?.focus(); };
  return (
    <form className="ex__swap" onSubmit={(ev) => { ev.preventDefault(); go(); }}>
      <label className="field">Weitere Gruppe für „{props.name}“<input ref={box} value={v} autoComplete="off" maxLength={60} placeholder="z. B. Oberkörper" onChange={(ev) => setV(ev.target.value)} /></label>
      <button type="submit" className="btn" aria-disabled={!v.trim()}><Icon name="plus" size={18} /> Hinzufügen</button>
    </form>
  );
}
const REPS = range(0, 100, 1); const SECS = [...range(0, 60, 5), ...range(75, 600, 15)]; const KGS = [...range(0, 20, 0.5), ...range(21, 200, 1)];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** A413: Wert, auf dem ein Rad steht, solange nichts gedreht wurde – der letzte Wert dieser Übung */
const shownV = (d: T.Done | undefined, k: number): number => (d && d.count !== 'ok' ? d.v[k] ?? d.v.at(-1) ?? 0 : 0);
/** A413: Knopf „i“ für die Übungsbeschreibung – gefüllt, wenn es eine gibt */
function InfoButton(props: { name: string; id: string; open: boolean; has: boolean; onClick: () => void }) {
  return <button type="button" className={`round ibtn${props.has ? ' has-info' : ''}`} aria-expanded={props.open} aria-controls={`info-${props.id}`} aria-label={`Übungsbeschreibung ${props.name}${props.has ? '' : ' (noch leer)'}`} title={props.has ? 'Übungsbeschreibung' : 'Übungsbeschreibung (noch leer)'} onClick={props.onClick}><span aria-hidden="true">i</span></button>;
}
/** Beschreibung mit anklickbaren Links (nur http/https), Zeilenumbrüche bleiben */
function HowText(props: { text: string }) {
  return <p className="exinfo__text">{T.howParts(props.text).map((x, i) => (x.url ? <a key={i} className="link" href={x.text} target="_blank" rel="noreferrer noopener">{x.text.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}</a> : <Fragment key={i}>{x.text}</Fragment>))}</p>;
}
/** A413: Beschreibung im Training – lesen und ändern, gespeichert über „Änderungen übernehmen“ direkt im Plan */
function ExInfo(props: { profile: D.Profile; plan?: string; ex: T.Exercise }) {
  const stored = props.plan ? T.planOf(props.profile, props.plan)?.ex.find((e) => e.id === props.ex.id) : undefined;
  const [text, setText] = useState(stored?.how ?? '');
  const differs = !!stored && text.trim() !== (stored.how ?? '');
  const apply = (): string => {
    const pl = props.plan ? T.planOf(current().profiles.find((y) => y.id === props.profile.id) ?? props.profile, props.plan) : undefined;
    if (!pl || !pl.ex.some((e) => e.id === props.ex.id)) return 'Nicht übernommen: Übung im Plan nicht gefunden.';
    const t = text.trim(); edit(props.profile.id, (y) => T.putPlan(y, { ...pl, ex: pl.ex.map((e) => (e.id !== props.ex.id ? e : t ? { ...e, how: t } : (({ how: _, ...r }) => r)(e))) }));
    return t ? 'Beschreibung gespeichert ✓' : 'Beschreibung entfernt ✓';
  };
  const how = stored?.how ?? props.ex.how;
  return (
    <div className="exinfo" id={`info-${props.ex.id}`} data-fb="Übungsbeschreibung im Training">
      {how ? <HowText text={how} /> : <p className="hint hint--left">Noch keine Beschreibung. Schreib hinein, worauf du achten willst – oder füge einen Link zu einem Video ein.</p>}
      {stored ? <ApplyChanges label={`Beschreibung ${props.ex.name}`} fb="Übungsbeschreibung" differs={differs} onApply={apply}
        lead={<label className="field">Übungsbeschreibung<textarea rows={3} maxLength={T.HOW_MAX} value={text} placeholder="z. B. Rücken gerade, langsam runter" onChange={(e) => setText(e.target.value)} /></label>} />
        : <p className="hint hint--left">Diese Übung steht nicht mehr im Plan – die Beschreibung lässt sich hier nicht ändern.</p>}
    </div>
  );
}
function TrainToday(props: { profile: D.Profile; plan: string; session?: T.Session; day: string; today: string; onClose: () => void; onBack?: () => void; onSaved: (id: string) => void }) {
  const p = props.profile; const s = props.session; const plan = T.planOf(p, props.plan);
  // A450: `mine` = angefangenes Training vom Gerät; `gone` = verworfen, nichts mehr zurückschreiben
  const [mine] = useState(() => (s ? undefined : runAt(p.id, props.plan, props.day))); const gone = useRef(false); const [sure, setSure] = useState(false);
  // A413 (Enrico 20.12. 12:11): Reihenfolge im Training – eigener Stand des Plans (nur Stelle und Gruppe); in den Plan nur über „Änderungen übernehmen“
  const [local, setLocal] = useState<T.Plan | undefined>(() => mine?.local ?? (s && plan ? T.sessionOrder(plan, s) : plan)); // A415 (R1): ein gespeichertes Training öffnet in seiner eigenen Reihenfolge
  const [moved, setMoved] = useState(() => !!mine?.local && !!plan && T.orderKey(mine.local) !== T.orderKey(plan));
  const ex = useMemo(() => {
    const byId = new Map((plan?.ex ?? []).map((e) => [e.id, e]));
    const first = local ? T.shownEx(local).flatMap((e): T.Exercise[] => { const x = byId.get(e.id); if (!x || x.off) return []; const y: T.Exercise = { ...x }; if (e.group) y.group = e.group; else delete y.group; return [y]; }) : [];
    const seen = new Set(first.map((e) => e.id));
    const l = [...first, ...(plan ? T.shownEx(plan).filter((e) => !seen.has(e.id)) : [])];
    return s ? [...l, ...s.done.filter((d) => !l.some((e) => e.id === d.ex)).map((d): T.Exercise => ({ id: d.ex, name: d.name, count: d.count, ...(d.group ? { group: d.group } : {}) }))] : l;
  }, [plan, s, local]);
  const sortN = local ? ex.filter((e) => local.ex.some((x) => x.id === e.id && !x.off)).length : 0;
  const moveIt = (id: string, to: number) => { setLocal((l) => (l ? T.moveEx(l, id, to, T.homeGroup(plan, id)) : l)); setMoved(true); };
  const sort = useDragSort(moveIt);
  const fromSession = (): Vals => Object.fromEntries((s?.done ?? []).map((d) => [d.ex, { v: d.v, ...(d.kg ? { kg: d.kg } : {}), ...(d.band ? { band: d.band } : {}) }]));
  // Räder = Entwurf (`vals`); A413 (Enrico 12:34 „Pull-ups habe ich heute gar nicht gemacht … er hat alle Werte aus den Scrollrädern übernommen“): es zählt nur, was mit „Wert speichern“ oder „Erledigt“ gespeichert ist (`saved`)
  const [vals, setVals] = useState<Vals>(() => mine?.vals ?? fromSession());
  const [saved, setSaved] = useState<Vals>(() => mine?.saved ?? fromSession());
  // A413: übernommene Übungen klappen zu; ein gespeichertes Training öffnet zugeklappt
  // A416 (Enrico 20.12. 14:27 „einfach einen simplen Button … dass es nicht gemacht wurde“): „Nicht gemacht“ speichert nichts (leer = nicht gemacht), klappt die Übung nur zu; ein gespeichertes Training zeigt Übungen ohne Wert so
  const [skip, setSkip] = useState<string[]>(() => mine?.skip ?? (s && plan ? T.shownEx(plan).map((e) => e.id).filter((id) => !s.done.some((d) => d.ex === id)) : []));
  const [shut, setShut] = useState<string[]>(() => mine?.shut ?? [...(s?.done ?? []).map((d) => d.ex), ...skip]);
  const [info, setInfo] = useState(''); const [said, setSaid] = useState<{ id: string; t: string } | null>(null); const sayT = useRef(0);
  useEffect(() => () => window.clearTimeout(sayT.current), []);
  const say = (id: string, t: string) => { setSaid({ id, t }); window.clearTimeout(sayT.current); sayT.current = window.setTimeout(() => setSaid(null), 2000); };
  const [clk, setClk] = useState<RunClock>(() => ({ since: mine?.since ?? null, ...(mine?.held ? { held: mine.held } : {}), ...(mine?.stop ? { stop: mine.stop } : {}), ...(mine?.off ? { off: mine.off } : {}) })); const { since, held } = clk; // A449: angehaltene Uhr; A451: sie behält ihre Zeit, „Weiter“ zählt ohne die Pause weiter
  const [min, setMin] = useState<number | null>(s?.min ?? mine?.min ?? null);
  const [timer, setTimer] = useState<{ name: string; sec: number } | null>(null);
  const [done, setDone] = useState(false); const [now, setNow] = useState(Date.now);
  useAwake(); // P4: Bildschirm bleibt beim Training an
  useEffect(() => { if (!since) return; const t = window.setInterval(() => setNow(Date.now()), 15_000); return () => window.clearInterval(t); }, [since]);
  const run: Omit<TrainRun, 'at'> = { plan: props.plan, day: props.day, ...clk, ...(mine?.from ? { from: mine.from } : {}), ...(min ? { min } : {}), vals, saved, ...(local && plan && T.orderKey(local) !== T.orderKey(plan) ? { local } : {}), shut, skip };
  useEffect(() => { if (!s && !done && !gone.current) putRun(p.id, run); }, [vals, saved, clk, min, done, local, shut, skip]); // eslint-disable-line react-hooks/exhaustive-deps -- A449/A450: jede Änderung gleich aufs Gerät
  const setV = (id: string, i: number, v: number) => setVals((o) => { const x = o[id] ?? { v: [] }; const l = [...x.v]; l[i] = v; return { ...o, [id]: { ...x, v: l } }; });
  const setX = (id: string, f: (x: Vals[string]) => Vals[string]) => setVals((o) => ({ ...o, [id]: f(o[id] ?? { v: [] }) }));
  const last = (e: T.Exercise) => T.lastDone(p, e.id, props.day);
  const asLast = (e: T.Exercise) => { const d = last(e); if (d) setVals((o) => ({ ...o, [e.id]: { v: [...d.v], ...(d.kg ? { kg: d.kg } : {}), ...(d.band ? { band: d.band } : {}) } })); };
  const items = ex.flatMap((e) => { const x = saved[e.id]; const d = x ? T.doneOf(e, x.v, x.kg, x.band) : null; return d ? [d] : []; });
  /** gedreht, aber nicht gespeichert – zählt nicht, wird vor „Fertig“ genannt */
  const unsaved = ex.filter((e) => e.count !== 'ok' && vals[e.id]?.v.some((v) => v > 0) && JSON.stringify(vals[e.id]) !== JSON.stringify(saved[e.id]));
  const drop = (id: string) => { setSaved((o) => { const { [id]: _, ...r } = o; return r; }); setVals((o) => { const { [id]: _, ...r } = o; return r; }); setShut((l) => l.filter((x) => x !== id)); say(id, 'Nicht gemacht – zählt nicht ✓'); };
  const skipIt = (id: string) => { setSaved((o) => { const { [id]: _, ...r } = o; return r; }); setVals((o) => { const { [id]: _, ...r } = o; return r; }); setSkip((l) => (l.includes(id) ? l : [...l, id])); close(id); };
  const runMin = runMinutes(clk, now) ?? null;
  /** Fokus auf die nächste offene Übung (Lehre 248), sonst auf „Fertig“ */
  const next = (id: string, shutNow: string[]) => window.setTimeout(() => {
    const i = ex.findIndex((e) => e.id === id); const n = ex.slice(i + 1).find((e) => !shutNow.includes(e.id));
    const li = n && document.getElementById(`tx-${n.id}`);
    const el = li ? li.querySelector<HTMLElement>('.today__body [tabindex="0"], .today__body button, .today__body input') : document.querySelector<HTMLElement>('[data-fb="Training fertig"]');
    li?.scrollIntoView({ block: 'start', behavior: 'smooth' }); /* A449: der Name der nächsten Übung steht oben – mit „nearest“ landete man mitten in ihrem Kasten */ el?.focus({ preventScroll: !!li });
  }, 0);
  const close = (id: string) => { const l = shut.includes(id) ? shut : [...shut, id]; setShut(l); setInfo((x) => (x === id ? '' : x)); next(id, l); };
  const reopen = (id: string) => { setShut(shut.filter((x) => x !== id)); window.setTimeout(() => document.getElementById(`tx-${id}`)?.querySelector<HTMLElement>('.today__body [tabindex="0"], .today__body button')?.focus(), 0); };
  /** A413 „Wert speichern“: nimmt, was die Räder zeigen (auch den voreingestellten letzten Wert), Gewicht und Hilfsmittel – und klappt die Übung zu */
  const take = (e: T.Exercise, n: number) => {
    const x = vals[e.id]; const d = last(e);
    const v = Array.from({ length: n }, (_, k) => x?.v[k] ?? shownV(d, k));
    if (!v.some((y) => y > 0)) { skipIt(e.id); return; } // A416: 0 heißt nicht gemacht – nie 0 speichern
    setSkip((l) => l.filter((x) => x !== e.id));
    const kg = x?.kg ?? d?.kg ?? e.kgStd; const band = x?.band ?? d?.band ?? e.band;
    const val = { v, ...(kg ? { kg } : {}), ...(band !== undefined ? { band } : {}) };
    setVals((o) => ({ ...o, [e.id]: val })); setSaved((o) => ({ ...o, [e.id]: val }));
    close(e.id);
  };
  const finish = () => {
    if (done || !items.length) return;
    const end = Date.now(); const m = min ?? runMinutes(clk, end);
    const from = since ?? held ?? mine?.from; const start = s?.start ?? (from ? D.clock(new Date(from)) : props.day === props.today ? D.clock(new Date()) : undefined);
    const out: T.Session = { id: s?.id ?? D.newId(), day: props.day, plan: props.plan, planName: s?.planName ?? plan?.name ?? 'Training', ...(start ? { start } : {}), ...(m ? { min: m } : {}), done: items, ...(s?.note ? { note: s.note } : {}), created: s?.created ?? Date.now() };
    edit(p.id, (y) => T.putSession(y, out)); dropRun(p.id, props.plan, props.day); setDone(true); window.setTimeout(() => props.onSaved(out.id), 450);
  };
  const orderDiffers = !!local && !!plan && T.orderKey(local) !== T.orderKey(plan);
  const applyOrder = (): string => {
    const pl = T.planOf(current().profiles.find((y) => y.id === p.id) ?? p, props.plan); if (!pl || !local) return 'Nicht übernommen: Plan nicht gefunden.';
    edit(p.id, (y) => T.putPlan(y, T.takeOrder(pl, local))); return 'Reihenfolge im Plan gespeichert ✓';
  };
  const title = plan?.name ?? s?.planName ?? 'Training';
  return (
    <Sheet place={s ? 'Training ändern' : 'Training heute'} title={title} sub={`${s ? 'Training ändern' : 'Training'} · ${D.dayName(props.day, props.today)}`} onClose={props.onClose} onBack={props.onBack}
      bar={s ? undefined : <ClockBar run={clk}>{since ? <><span>seit {D.clock(new Date(since))} Uhr</span><button type="button" className="link" onClick={() => { setClk((c) => holdRun(c)); focusSoon('.tclock .btn'); }}>Uhr anhalten</button></>
        : held ? <><button type="button" className="btn" onClick={() => { setClk((c) => goOn(c)); focusSoon('.tclock .link'); }}><Icon name="play" size={18} /> Weiter</button><button type="button" className="link" onClick={() => { setClk({ since: Date.now() }); focusSoon('.tclock .link'); }}>Uhr neu starten</button></>
          : <button type="button" className="btn" onClick={() => { setClk({ since: Date.now() }); focusSoon('.tclock .link'); }}><Icon name="play" size={18} /> Training starten</button>}</ClockBar>}
      foot={<button type="button" className="go" data-fb="Training fertig" aria-disabled={!items.length} onClick={finish}>{done ? 'Gespeichert ✓' : 'Fertig'}</button>}>
      {!s && <div className="train__top">
        <button type="button" className="btn" onClick={() => setTimer({ name: 'Satzpause', sec: plan?.rest ?? T.REST_DEFAULT })}><Icon name="pause" size={18} /> Satzpause {plan?.rest ?? T.REST_DEFAULT} s</button>
        {ex.some((e) => last(e)) && <button type="button" className="btn" onClick={() => ex.forEach(asLast)}><Icon name="restore" size={18} /> Alle wie letztes Mal</button>}
      </div>}
      {!since && !held && mine?.from && <p className="hint hint--left">Dieses Training begann {D.dayLower(D.dayKey(new Date(mine.from)), props.today)} um {D.clock(new Date(mine.from))} Uhr. Die Uhr ist nach 12 Stunden stehen geblieben, deine Werte sind noch da. Die Dauer kannst du unten angeben.</p>}
      {ex.length > 0 && <p className="hint hint--left">Es zählt nur, was du mit „Wert speichern“ (oder „Erledigt“) speicherst – Drehen allein zählt nicht. Die Übung klappt dann zu, „Ändern“ öffnet sie wieder, „Nicht gemacht“ nimmt sie heraus. Das Training ist gespeichert, sobald du „Fertig“ tippst. Bis dahin merkt sich dieses Gerät alles, auch wenn du ES-zen schließt. Zum Sortieren am Griff <Icon name="dragMove" size={14} /> ziehen (oder Griff wählen und Pfeil hoch/runter); „i“ zeigt die Übungsbeschreibung.</p>}
      {ex.some((e) => e.count !== 'ok') && <p className="hint hint--left">Die Räder sind gesperrt, damit sie sich beim Scrollen nicht verstellen: erst antippen, dann drehen.</p>}
      {!ex.length && <p className="hint">Der Plan hat noch keine Übungen.</p>}
      <ol className="today" data-sortlist>
        {ex.map((e, i) => {
          const x = vals[e.id]; const d = last(e); const n = e.count === 'ok' ? 1 : e.sets ?? Math.max(1, x?.v.length ?? 0);
          const head = (i === 0 || ex[i - 1]!.group !== e.group) && e.group;
          const sv = saved[e.id]; const item = sv ? T.doneOf(e, sv.v, sv.kg, sv.band) : null; const skipped = !item && skip.includes(e.id); const closed = shut.includes(e.id) && (!!item || skipped);
          const pending = !x?.v.length && !!d && e.count !== 'ok';
          const band = x?.band ?? d?.band ?? e.band ?? '';
          const bands = e.count === 'ok' ? [] : T.withOpen(Object.values(vals).map((y) => y.band), T.bandsOf(p, e.id, 12)); // A416: im Training Eingetipptes sofort bei allen Übungen
          const canSort = i < sortN;
          return (
            <li key={e.id} id={`tx-${e.id}`} {...(canSort ? { 'data-sort': e.id } : {})} className={`today__ex${closed ? ' is-shut' : ''}${canSort ? sort.rowClass(e.id, i) : ''}`} data-fb="Übung im Training">
              {head && <p className="ex__group">{e.group}</p>}
              <div className="today__box">
              <div className="today__head">
                {canSort && <Grip id={e.id} name={e.name} index={i} count={sortN} begin={sort.begin} onMove={moveIt} />}
                <div className="today__name"><b>{e.name}</b>{!closed && <small>{[e.also?.length && `auch ${e.also.join(', ')}`, e.goal && `Ziel ${e.goal}`, e.side && 'je Seite', d && `letztes Mal ${T.doneText(d)}${d.band ? `, ${d.band}` : ''}`].filter(Boolean).join(' · ')}</small>}</div>
                <InfoButton name={e.name} id={e.id} open={info === e.id} has={!!e.how} onClick={() => setInfo(info === e.id ? '' : e.id)} />
              </div>
              {info === e.id && <ExInfo key={e.id} profile={p} plan={plan?.id} ex={e} />}
              {closed ? <div className="today__shut">
                  {item ? <span className="today__val"><Icon name="check" size={16} /> {e.count === 'ok' ? 'erledigt' : T.doneText(item)}{item.band ? ` · ${item.band}` : ''}</span>
                    : <span className="today__val today__val--skip"><Icon name="close" size={16} /> Nicht gemacht</span>}
                  <button type="button" className="btn" aria-label={`${e.name} ändern`} onClick={() => reopen(e.id)}><Icon name="rename" size={18} /> Ändern</button>
                </div>
                : <div className="today__body">
                {e.count === 'ok'
                  ? <div className="today__acts">
                      <button type="button" className="go today__take" aria-pressed={!!sv} onClick={() => { if (sv) drop(e.id); else { setVals((o) => ({ ...o, [e.id]: { v: [1] } })); setSaved((o) => ({ ...o, [e.id]: { v: [1] } })); setSkip((l) => l.filter((x) => x !== e.id)); close(e.id); } }}><Icon name="check" size={18} /> Erledigt</button>
                      <button type="button" className="btn today__skip" aria-label={`${e.name}: nicht gemacht`} onClick={() => skipIt(e.id)}><Icon name="close" size={18} /> Nicht gemacht</button>
                    </div>
                  : <div className={`wheels today__wheels${n > 1 ? ' today__wheels--sets' : ''}${pending ? ' is-pending' : ''}`} role="group" aria-label={e.name} aria-describedby={pending ? `pend-${e.id}` : undefined}>
                      {/* A395: das Rad startet beim letzten Wert, zählt aber erst nach Drehen, „wie letztes Mal“ oder (A413) „Wert speichern“ – leer heißt weiter nicht gemacht */}
                      {Array.from({ length: n }, (_, k) => <Wheel guard key={k} label={n > 1 ? `Satz ${k + 1}` : e.count === 'sek' ? 'Sekunden' : 'Wiederholungen'} values={e.count === 'sek' ? SECS : REPS} value={x?.v[k] ?? shownV(d, k)} format={(v) => (v ? de(v) : '–')} onChange={(v) => setV(e.id, k, v)} type={{ max: e.count === 'sek' ? T.MAX.sek : T.MAX.wdh, done: (v) => setV(e.id, k, Math.round(v)) }} />)}
                      {/* A413 (Enrico 12:11 „ein Feld, bei dem man ein Gewicht angeben kann (Scrollrad)“): immer da, „–“ heißt ohne Gewicht */}
                      <Wheel guard label="Gewicht kg" values={KGS} value={x?.kg ?? d?.kg ?? e.kgStd ?? 0} format={(v) => (v ? `${de(v)} kg` : '–')} onChange={(v) => setX(e.id, (o) => ({ ...o, kg: v }))} type={{ max: T.MAX.kg, done: (v) => setX(e.id, (o) => ({ ...o, kg: v })) }} />
                      <div className="today__acts">
                        <button type="button" className="go today__take" onClick={() => take(e, n)}><Icon name="check" size={18} /> Wert speichern</button>
                        <button type="button" className="btn today__skip" aria-label={`${e.name}: nicht gemacht`} onClick={() => skipIt(e.id)}><Icon name="close" size={18} /> Nicht gemacht</button>
                      </div>
                    </div>}
                {said?.id === e.id && <p className="took" role="status"><Icon name="check" size={18} /> {said.t}</p>}
                {item && e.count !== 'ok' && <p className="today__saved">Gespeichert: <b>{T.doneText(item)}{item.band ? ` · ${item.band}` : ''}</b> <button type="button" className="link" onClick={() => skipIt(e.id)}>Nicht gemacht</button></p>}
                {pending && <p className="hint hint--left today__pending" id={`pend-${e.id}`}>Die Räder stehen auf deinem letzten Wert und sind noch nicht gezählt. „Wert speichern“ nimmt sie so, Drehen ändert sie.</p>}
                {e.count !== 'ok' && <div className="today__band">
                  {bands.length > 0 && <fieldset className="chips ex__used"><legend>Zuletzt benutzt: antippen übernimmt</legend>{bands.map((v) => <button key={v} type="button" className="chip" aria-pressed={band.trim() === v} onClick={() => setX(e.id, (o) => ({ ...o, band: band.trim() === v ? '' : v }))}>{v}</button>)}</fieldset>}
                  <label className="field">Band oder Hilfsmittel<input value={band} autoComplete="off" maxLength={60} placeholder="z. B. rotes Band, Matte" onChange={(ev) => setX(e.id, (o) => ({ ...o, band: ev.target.value }))} /></label>
                </div>}
                <div className="today__do">
                  {e.count === 'sek' && <button type="button" className="btn" onClick={() => setTimer({ name: e.name, sec: x?.v.find((v) => v > 0) ?? (Number(/\d+/.exec(e.goal ?? '')?.[0]) || 30) })}><Icon name="clock" size={18} /> Timer</button>}
                  {e.sets && e.count !== 'ok' && n > 1 && <button type="button" className="btn" onClick={() => setTimer({ name: 'Satzpause', sec: plan?.rest ?? T.REST_DEFAULT })}><Icon name="pause" size={18} /> Pause</button>}
                  {d && <button type="button" className="btn" onClick={() => asLast(e)}><Icon name="restore" size={18} /> Wie letztes Mal</button>}
                  {x && e.count !== 'ok' && <button type="button" className="link" onClick={() => setVals((o) => { const { [e.id]: _, ...r } = o; return r; })}>Leeren</button>}
                </div>
              </div>}
              </div>
            </li>
          );
        })}
      </ol>
      {(moved || orderDiffers) && plan && <ApplyChanges label="Reihenfolge der Übungen" fb="Reihenfolge im Training" differs={orderDiffers} onApply={applyOrder}
        hint={s && !moved ? 'Reihenfolge dieses Trainings. Die Tabelle zeigt die des Plans. Mit „Änderungen übernehmen“ gilt sie auch für den Plan.' : 'Die neue Reihenfolge gilt für dieses Training. Mit „Änderungen übernehmen“ gilt sie auch für den Plan.'} />}
      <div className="wheels wheels--one"><Wheel guard label={runMin && min === null ? `Dauer (${since ? 'läuft, bisher' : 'angehalten bei'} ${runMin} Min.)` : 'Dauer des Trainings'} values={range(0, 240, 5)} value={min ?? 0} format={(v) => (v ? `${de(v)} Min.` : since ? 'bis „Fertig“' : runMin ? 'wie gemessen' : 'keine Angabe')} onChange={(v) => setMin(v || null)} type={{ max: T.MAX.min, done: (v) => setMin(Math.round(v) || null) }} /></div>
      <p className="hint hint--left">{since ? 'Die Dauer misst ES-zen bis „Fertig“ – du kannst sie ändern.' : held && runMin ? 'Die Uhr ist angehalten. „Fertig“ speichert die gemessene Dauer – du kannst sie ändern.' : 'Mit „Training starten“ misst ES-zen die Dauer selbst.'} Leer heißt nicht gemacht.</p>
      {unsaved.length > 0 && <p className="hint hint--left today__unsaved" role="status">Gedreht, aber nicht gespeichert – zählt nicht: {unsaved.map((e) => `„${e.name}“`).join(', ')}.</p>}
      {!items.length && <p className="hint" role="status">Noch nichts gespeichert.</p>}
      {!s && begun(run) && (!sure ? <button type="button" className="link link--wide" data-fb="Angefangenes Training verwerfen" onClick={() => setSure(true)}>Angefangenes Training verwerfen</button>
        : <p className="hint hint--left" role="alert">Angefangenes Training verwerfen? {items.length ? `${items.length === 1 ? 'Eine gespeicherte Übung ist' : `${items.length} gespeicherte Übungen sind`} dann weg.` : 'Es ist noch keine Übung gespeichert.'} <button type="button" className="link" onClick={() => { gone.current = true; dropRun(p.id, props.plan, props.day); props.onClose(); }}>Ja, verwerfen</button> <button type="button" className="link" autoFocus onClick={() => { setSure(false); focusSoon('[data-fb="Angefangenes Training verwerfen"]'); }}>Nein</button></p>)}
      {s && <button data-del="" type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => T.dropSession(y, s.id)); props.onClose(); }}>Training löschen</button>}
      {timer && <TrainTimer name={timer.name} seconds={timer.sec} onClose={() => setTimer(null)} />}
    </Sheet>
  );
}

/** A392: Mitteilung nur, wenn der Browser sie kann und du sie erlaubt hast; bleibt auf dem Gerät. Als Gast nie fragen. */
const canNotify = (): boolean => typeof window !== 'undefined' && 'Notification' in window && !isGuest();
function notify(name: string) {
  if (!canNotify() || Notification.permission !== 'granted') return;
  const text = { body: `${name}: Zeit um`, tag: 'es-zen-timer', silent: false };
  void navigator.serviceWorker?.getRegistration().then((r) => { if (r) return r.showNotification('ES-zen', text); new Notification('ES-zen', text); }).catch(() => { try { new Notification('ES-zen', text); } catch { /* dann eben nur beim Zurückkommen */ } });
}
/** Timer für Übungen auf Zeit und Satzpausen (P4): rechnet mit der Uhr, Ton und sichtbares Zeichen, ohne Ton nur das Zeichen */
export function TrainTimer(props: { name: string; seconds: number; onClose: () => void }) {
  const [sec, setSec] = useState(props.seconds); const [since, setSince] = useState(() => Date.now()); const [now, setNow] = useState(Date.now);
  const [sound, setSound] = useState(true); const ctx = useRef<AudioContext | null>(null); const rang = useRef(false);
  const left = Math.max(0, Math.ceil((sec * 1000 - (now - since)) / 1000)); const over = left === 0;
  useEffect(() => {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    try { ctx.current = C ? new C() : null; } catch { ctx.current = null; }
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => { window.clearInterval(t); void ctx.current?.close().catch(() => undefined); };
  }, []);
  // A392: Im Hintergrund drosselt der Browser die Uhr – beim Zurückkommen sofort neu rechnen, damit das Zeichen gleich kommt
  useEffect(() => { const back = () => { if (!document.hidden) setNow(Date.now()); }; document.addEventListener('visibilitychange', back); return () => document.removeEventListener('visibilitychange', back); }, []);
  const [ask, setAsk] = useState(() => canNotify() && Notification.permission === 'default');
  useEffect(() => { if (over && !rang.current) { rang.current = true; if (sound) bell(ctx.current); navigator.vibrate?.([200, 100, 200]); if (document.hidden) notify(props.name); } }, [over, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  const again = () => { rang.current = false; setSince(Date.now()); setNow(Date.now()); void ctx.current?.resume().catch(() => undefined); };
  return (
    <div className={over ? 'ttimer is-over' : 'ttimer'} role="group" aria-label={`Timer ${props.name}`} data-fb="Timer im Training">
      <p className="ttimer__name exn">{props.name}</p>
      <p className="ttimer__time" aria-live={over ? 'assertive' : 'off'}>{over ? <><Icon name="bell" size={28} /> Zeit um</> : mmss(left)}</p>
      <div className="ttimer__do">
        {!over && <button type="button" className="btn" onClick={() => setSec((x) => x + 15)}>+15 s</button>}
        <button type="button" className="btn" onClick={again}><Icon name="reload" size={18} /> Neu starten</button>
        <button type="button" className="btn" aria-pressed={sound} onClick={() => setSound(!sound)}><Icon name="bell" size={18} /> Ton {sound ? 'an' : 'aus'}</button>
        <button type="button" className="go" onClick={props.onClose} autoFocus>{over ? 'OK' : 'Abbrechen'}</button>
      </div>
      {ask && !over && <button type="button" className="link" onClick={() => void Notification.requestPermission().then(() => setAsk(false), () => setAsk(false))}>Mitteilung, wenn ES-zen im Hintergrund ist</button>}
    </div>
  );
}

// ---------------------------------------------------------------- Drucken (A449)
/** A449 (Enrico 21.12. 18:47 „mach die Pläne ausdruckbar. Nach Tag, Woche Monat usw. Jeweils mit steigerungskurve“): Zeitraum wählen, dann als PDF */
function PlanPrint(props: { profile: D.Profile; plan: string; day: string; today: string; onClose: () => void; onBack: () => void }) {
  const p = props.profile; const plan = T.planOf(p, props.plan); const now = p.view?.span; const [span, setSpan] = useState<PrintSpan>(now === 't' || now === 'm' || now === 'j' ? now : 'w');
  const days = useMemo(() => printDays(p, props.plan, span, props.day), [p, props.plan, span, props.day]); const n = T.tableOf(p, props.plan, 1e6, days).sessions.length;
  if (!plan) return <Sheet place="Plan drucken" title="Plan drucken" onClose={props.onClose} onBack={props.onBack}><p className="hint">Diesen Plan gibt es nicht mehr.</p></Sheet>;
  return (
    <Sheet place="Plan drucken" title="Plan drucken" sub={plan.name} onClose={props.onClose} onBack={props.onBack} foot={<PdfButton key={span} label="PDF erstellen" hint="Zum Drucken oder Teilen, nicht verschlüsselt." make={(m) => m.planPdf(p, plan.id, span, days)} />}>
      <ModeDial label="Welcher Zeitraum?" options={PRINT_SPANS} value={span} onChange={setSpan} />
      <p className="fact"><b>{printSay(span, days)}</b><br />{n ? `${n} ${n === 1 ? 'Training' : 'Trainings'}` : 'Noch kein Training in dieser Zeit. Gedruckt wird der Plan mit deinen Vorgaben.'}</p>
      <p className="hint hint--left">Oben steht die Tabelle mit allen Übungen, darunter je Übung die Steigerungskurve. Die Kurve zeigt immer alle Trainings bis zum letzten Tag des Zeitraums, damit auch bei einem einzelnen Tag zu sehen ist, wie es bis dahin lief.</p>
      <p className="hint hint--left">Am iPhone und iPad tippst du im Teilen-Menü auf „Drucken“. Am Rechner öffnest du die gesicherte Datei und druckst sie dort.</p>
    </Sheet>
  );
}

// ---------------------------------------------------------------- Tabelle und Kurve (P5)
/** Tabelle wie das Blatt mit Kurve je Übung – im Fenster „Tabelle“ und (A392) auf der Karte „Training“ im Überblick, dort nur die Tage des Zeitraums */
export function PlanGrid(props: { profile: D.Profile; plan: string; days?: string[]; title?: string; /** A413 (Enrico 12:34 „Tagespläne auch ändern, falls mir mal ein Fehler unterlaufen ist“): Tag oben antippen öffnet das Training zum Ändern */ onSession?: (s: T.Session) => void }) {
  const p = props.profile; const t = T.tableOf(p, props.plan, 14, props.days); const [pick, setPick] = useState<string | null>(null);
  const row = t.rows.find((r) => r.ex === pick);
  // A445: Bei vielen Tagen steht gleich das neueste Training da, ältere liegen links davon
  const box = useRef<HTMLDivElement>(null); const until = t.days.at(-1); useLayoutEffect(() => { const e = box.current; if (e) e.scrollLeft = e.scrollWidth; }, [until, t.days.length]);
  if (!t.days.length) return <p className="hint">Noch kein Training eingetragen. Unter „Training heute“ geht es los.</p>;
  return <>
    {props.title && <p className="fact"><b>{props.title}</b></p>}
    <div ref={box} className="ttable__wrap ttable__wrap--tall" tabIndex={0} aria-label={`Tabelle${props.title ? ` ${props.title}` : ''}, scrollbar`}>
      <table className="ttable ttable--plan" data-fb="Trainingstabelle">
        <thead><tr><th scope="col">Übung</th>{t.sessions.map((s) => <th key={s.id} scope="col">{props.onSession ? <button type="button" className="ttable__day ttable__dayopen" aria-label={`Training am ${T.dayLabel(s.day)} ändern`} title="Dieses Training ändern" onClick={() => props.onSession!(s)}>{T.dayLabel(s.day)}</button> : T.dayLabel(s.day)}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => (
          <Fragment key={r.ex}><tr className={r.off ? 'is-off' : undefined}>
            <th scope="row">{(i === 0 || t.rows[i - 1]!.group !== r.group) && r.group && <span className="ex__group">{r.group}</span>}<button type="button" className="ttable__ex exn" aria-pressed={pick === r.ex} aria-expanded={pick === r.ex} onClick={() => setPick(pick === r.ex ? null : r.ex)}>{r.name}</button></th>
            {r.cells.map((c, k) => <td key={k}>{c ? (c.count === 'ok' ? '✓' : T.doneText(c)) : ''}</td>)}
          </tr>
          {/* A395 (Enrico 16:02 „Das sollte dann direkt unter Übung aufgehen“): Kurve klappt unter der angetippten Übung auf, nicht am Ende der Tabelle */}
          {row?.ex === r.ex && <tr className="ttable__curve"><td colSpan={t.sessions.length + 1}><div className="ttable__curvein"><ExCurve profile={p} ex={r.ex} name={r.name} all={!!props.days} /></div></td></tr>}
          </Fragment>
        ))}</tbody>
        <tfoot><tr><th scope="row">Dauer</th>{t.sessions.map((s) => <td key={s.id}>{s.min ? `${s.min} Min.` : ''}</td>)}</tr></tfoot>
      </table>
    </div>
    <p className="hint hint--left">{t.more ? `Die letzten 14 Trainings${props.days ? ' im Zeitraum' : ''}. ` : ''}Leer heißt nicht gemacht. Eine Übung antippen zeigt ihre Kurve direkt darunter{props.days ? ', über alle Trainings' : ''}.{props.onSession ? ' Einen Tag oben antippen öffnet dieses Training zum Ändern.' : ''}</p>
  </>;
}
/** Kurve je Übung (model/exCurve.ts): seit A447 dieselbe Grafik wie bei den Körperwerten – Achse, Tage, Antippen und Pfeiltasten. `all` = sagt dazu, dass es alle Trainings sind (A445) */
function ExCurve(props: { profile: D.Profile; ex: string; name: string; all?: boolean }) {
  const { profile: p, ex, name, all } = props; const { curve, none } = useMemo(() => exCurve(p, ex, name, all), [p, ex, name, all]);
  return curve ? <div className="excurve" data-fb="Kurve je Übung"><PointChart curve={curve} /></div> : <p className="hint">{none}</p>;
}

// ---------------------------------------------------------------- Plan übernehmen (P8, P11)
const cellText = (c: Cell): string => (c === 'ok' ? 'x' : c ? `${c.v.map((v) => de(v)).join(' · ')}${c.kg ? ` @${de(c.kg)}` : ''}` : '');
function readCell(t: string): Cell | false {
  const s = t.trim(); if (!s) return null; if (/^[xX×✓✔]$/.test(s)) return 'ok';
  const [a, kg] = s.split('@'); const v = (a ?? '').split(/[·;/ ]+/).filter(Boolean).map((x) => Number(x.replace(',', '.')));
  if (!v.length || v.some((x) => !Number.isFinite(x) || x < 0)) return false;
  const k = kg ? Number(kg.replace(',', '.')) : 0; const vv = v.filter((x) => x > 0); return vv.length ? { v: vv, ...(k > 0 ? { kg: k } : {}) } : null;
}
function TakePlan(props: { profile: D.Profile; today: string; onClose: () => void; onBack: () => void; onDone: (plan: string) => void }) {
  const p = props.profile; const plans = T.plansOf(p);
  const [draft, setDraft] = useState<Draft | null>(null); const [text, setText] = useState(''); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const [name, setName] = useState(''); const [into, setInto] = useState(''); const [days, setDays] = useState(true); const [cells, setCells] = useState<string[][]>([]); const [drop, setDrop] = useState<number[]>([]); const [headName, setHeadName] = useState(false);
  const fresh = () => (plans.length ? 'Neuer Plan' : 'Startplan');
  /** A415 (R2a): erste Zeile ist der Name des Plans – dann zählt sie nicht als Übung */
  const skip = (i: number) => drop.includes(i) || (headName && i === 0);
  const open = (d: Draft) => {
    if (!d.ex.length) { setErr('Darin habe ich keine Übungen gefunden. Versuch es mit einem geraderen Foto oder füge den Text ein.'); return; }
    setErr(''); setDraft(d); const hn = !!d.head && !!d.headName; setHeadName(hn); setName(hn ? d.ex[0]!.name : d.name ?? fresh()); setCells(d.ex.map((e) => e.cells.map(cellText))); setDrop([]); setDays(d.days.length > 0);
  };
  const photo = async (f: File) => {
    setBusy('Ich lese das Bild auf diesem Gerät … das dauert bis zu einer Minute.'); setErr('');
    try { const { readTexts } = await import('./ocr'); const texts = await readTexts(f); const ds = texts.map((t) => readPlanText(t, props.today)); open(ds.sort((a, b) => b.ex.length - a.ex.length)[0]!); }
    catch { setErr('Das Bild ließ sich nicht lesen. Du kannst den Text auch einfügen.'); } finally { setBusy(''); }
  };
  const file = async (f: File) => { try { open(readPlanAny(await f.text(), props.today)); } catch { setErr('Die Datei ließ sich nicht lesen.'); } };
  if (!draft) return (
    <Sheet place="Plan übernehmen" title="Plan übernehmen" sub="Foto, Text oder Datei" onClose={props.onClose} onBack={props.onBack}>
      <p className="hint hint--left">Du siehst vorher alles und kannst es ändern. Was nicht sicher lesbar ist, bleibt leer. Das Bild bleibt auf diesem Gerät und wird nicht gespeichert. Auch eine reine Liste geht: eine Übung je Zeile, eine Zeile wie „Kraft:“ wird zur Gruppe.</p>
      <div className="adds" role="group" aria-label="Woher">
        <label className="add"><Icon name="catPhoto" size={22} /><span><b>Foto oder Bild</b><small>Dein Trainingsblatt, ein Bildschirmfoto</small></span><input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void photo(f); }} /></label>
        <label className="add"><Icon name="import" size={22} /><span><b>Datei</b><small>CSV (z. B. aus Strong oder Hevy), ES-zen-Plan oder Text</small></span><input type="file" accept=".csv,.json,.txt,text/csv,application/json,text/plain" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void file(f); }} /></label>
      </div>
      <label className="field">Oder Text einfügen<textarea rows={6} value={text} placeholder={'Übung 5.12. 6.12.\nKniebeuge 10 25\nLiegestütz 5 10'} onChange={(e) => setText(e.target.value)} /></label>
      <button type="button" className="btn btn--wide" aria-disabled={!text.trim()} onClick={() => text.trim() && open(readPlanAny(text, props.today))}>Text lesen</button>
      {busy && <p className="took" role="status"><Icon name="clock" size={18} /> {busy}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
  const parsed = cells.map((r) => r.map(readCell)); const badDay = !!draft && draft.days.some((d, k) => !d || d > props.today || draft.days.indexOf(d) !== k); const bad = badDay || parsed.some((r, i) => !skip(i) && r.some((c) => c === false));
  const take = () => {
    if (bad) return;
    const d: Draft = { ...draft, ex: draft.ex.map((e, i) => ({ ...e, cells: parsed[i]!.map((c) => (c === false ? null : c)) })).filter((_, i) => !skip(i)) };
    let plan = '';
    edit(p.id, (y) => { const r = takeDraft<D.Profile>(y, d, { name, ...(into ? { into } : {}), days }); plan = r.plan; return r.profile; });
    if (plan) props.onDone(plan);
  };
  const setName_ = (i: number, v: string) => setDraft({ ...draft, ex: draft.ex.map((e, j) => (j === i ? { ...e, name: v } : e)) });
  const setCount = (i: number, v: T.Count) => {
    setDraft({ ...draft, ex: draft.ex.map((e, j) => (j === i ? { ...e, count: v } : e)) });
    // A395: Wird eine Zeile zu „erledigt“, gilt eine Zahl über 0 als gemacht, leer oder 0 als nicht gemacht – nichts Unlesbares bleibt stehen
    if (v === 'ok') setCells(cells.map((r, j) => (j === i ? r.map((c) => { const x = readCell(c); return x === 'ok' || (x && x.v.some((n) => n > 0)) ? 'x' : ''; }) : r)));
  };
  return (
    <Sheet place="Plan übernehmen" title="Bitte prüfen" sub={`${draft.ex.filter((_, i) => !skip(i)).length} Übungen${draft.days.length ? ` · ${draft.days.length} Tage mit Werten` : ''}`} onClose={props.onClose} onBack={() => setDraft(null)}
      foot={<button type="button" className="go" aria-disabled={bad} onClick={take}>Übernehmen</button>}>
      <p className="hint hint--left">Vergleiche mit deiner Vorlage und ändere, was nicht stimmt – auch die Tage oben in den Spalten. Werte: Zahl, mehrere Sätze mit „·“ oder Leerzeichen, „x“ für erledigt, leer für nicht gemacht.</p>
      {plans.length > 0 && <label className="field">Wohin<select value={into} onChange={(e) => setInto(e.target.value)}><option value="">Neuer Plan</option>{plans.map((x) => <option key={x.id} value={x.id}>In „{x.name}“ (gleiche Übungen werden zusammengelegt)</option>)}</select></label>}
      {draft.head && !into && <label className="check"><input type="checkbox" checked={headName} onChange={(e) => { setHeadName(e.target.checked); setName(e.target.checked ? draft.ex[0]!.name : fresh()); }} /> Erste Zeile ist der Name des Plans („{draft.ex[0]!.name}“)</label>}
      {!into && <label className="field">Name des Plans<input value={name} autoComplete="off" maxLength={80} onChange={(e) => setName(e.target.value)} /></label>}
      <div className="ttable__wrap" tabIndex={0} aria-label="Vorschau, waagerecht scrollbar">
        <table className="ttable ttable--take" data-fb="Vorschau Plan übernehmen">
          <thead><tr><th scope="col">Übung</th><th scope="col">Gezählt in</th>{draft.days.map((d, k) => <th key={k} scope="col"><input type="date" className="ttable__day" aria-label={`Tag der Spalte ${k + 1}`} max={props.today} value={d} aria-invalid={!d || d > props.today || draft.days.indexOf(d) !== k} onChange={(ev) => setDraft({ ...draft, days: draft.days.map((x, m) => (m === k ? ev.target.value : x)) })} /></th>)}<th scope="col"><span className="sr-only">Weglassen</span></th></tr></thead>
          <tbody>{draft.ex.map((e, i) => headName && i === 0 ? null : (
            <tr key={i} className={drop.includes(i) ? 'is-off' : e.unsure ? 'is-check' : undefined}>
              <th scope="row"><input className="exn" aria-label={`Übung ${i + 1}`} value={e.name} maxLength={80} onChange={(ev) => setName_(i, ev.target.value)} />{e.unsure && <small className="soft">bitte prüfen: Werte nicht eindeutig</small>}{e.band && <small className="soft">Hilfsmittel: {e.band}</small>}{e.group && <small className="soft">Gruppe: {e.group}</small>}</th>
              <td><select aria-label={`${e.name}: gezählt in`} value={e.count} onChange={(ev) => setCount(i, ev.target.value as T.Count)}>{T.COUNTS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></td>
              {draft.days.map((d, k) => { const put = (v: string) => setCells(cells.map((r, j) => (j === i ? r.map((c, m) => (m === k ? v : c)) : r))); const on = parsed[i]?.[k] === 'ok';
                // A395 (Enrico 15:30 „Das Waden dehnen usw braucht einen Button, ob ich das gemacht habe, oder nicht“): Zählart „erledigt“ als Knopf statt „x“ im Textfeld
                return <td key={k}>{e.count === 'ok'
                  ? <button type="button" className="chip take__ok" aria-pressed={on} aria-label={`${e.name}, ${T.dayLabel(d)}: ${on ? 'gemacht' : 'nicht gemacht'}`} onClick={() => put(on ? '' : 'x')}>{on ? '✓ Gemacht' : 'Nicht gemacht'}</button>
                  : <input aria-label={`${e.name}, ${T.dayLabel(d)}`} inputMode="text" value={cells[i]?.[k] ?? ''} aria-invalid={parsed[i]?.[k] === false} onChange={(ev) => put(ev.target.value)} />}</td>; })}
              <td><button type="button" className="round" aria-label={drop.includes(i) ? `${e.name} doch übernehmen` : `${e.name} weglassen`} title={drop.includes(i) ? 'Doch übernehmen' : 'Weglassen'} onClick={() => setDrop(drop.includes(i) ? drop.filter((x) => x !== i) : [...drop, i])}><Icon name={drop.includes(i) ? 'undo' : 'close'} size={16} /></button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {bad && <p className="err" role="alert">{badDay ? 'Ein Tag fehlt, liegt in der Zukunft oder steht doppelt. Bitte oben in der Spalte korrigieren.' : 'Ein Wert ist keine Zahl. Bitte korrigieren oder leeren.'}</p>}
      {draft.left.length > 0 && <p className="hint hint--left">Nicht übernommen, weil keine Übung dabei steht: {draft.left.map((x) => `„${x}“`).join(', ')}. Ist das etwa dein Gewicht? Das trägst du unter „Körper“ ein.</p>}
      {draft.days.length > 0 && <label className="check"><input type="checkbox" checked={days} onChange={(e) => setDays(e.target.checked)} /> Die {draft.days.length} Tage mit Werten als Training eintragen (schon eingetragene Tage bleiben, wie sie sind)</label>}
    </Sheet>
  );
}
