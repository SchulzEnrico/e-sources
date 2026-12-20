/**
 * A391 (F-282, Doc A390 P1–P11, Stufe 1): Trainingspläne – Pläne, „Training heute“ mit Timer, Tabelle wie das Blatt mit Kurve je
 * Übung und „Plan übernehmen“ (Foto, Text, Datei). Keine Bewertung, kein Rot, keine Serie; leer heißt nicht gemacht.
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { type Cell, type Draft, PLAN_FILE, planFile, readPlanAny, readPlanText, takeDraft } from '../model/planRead';
import { current, update } from '../model/store';
import * as T from '../model/training';
import { de, range } from '../model/units';
import { bell } from './CalmTimer';
import { shareOrDownload } from './out';
import { ApplyChanges, focusApply } from './Apply';
import { Chips, Sheet } from './Sheet';
import { useAwake } from './useAwake';
import { isGuest } from '../model/keep';
import { Wheel } from './Wheel';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
/** Ein angefangenes Training bleibt beim Schließen des Fensters im Arbeitsspeicher (nie gespeichert, bis „Fertig“) */
let running: { plan: string; day: string; since: number | null; vals: Vals } | null = null;
type Vals = Record<string, { v: number[]; kg?: number }>;

/** A400 (Enrico 19.12. 18:32): öffnet die Seite „Training“ – kein Fenster mehr */
export function TrainAdd(props: { onOpen: () => void }) {
  return <button type="button" className="add" data-fb="Trainingspläne" onClick={props.onOpen}><Icon name="list" size={22} /><span><b>Trainingspläne</b><small>Seite „Training“: Training heute, Tabelle wie auf Papier, Pläne ändern</small></span></button>;
}
/** A395: Schnellzugriff oben unter „Bewegung“ – „Training heute“ mit dem aktuellen Plan, ohne Umweg über „Trainingspläne“ */
export function TrainNow(props: { profile: D.Profile; day: string; today: string; onOpen: (plan: string) => void }) {
  const plan = T.currentPlan(props.profile); if (!plan) return null;
  const on = !!running && running.plan === plan.id; const last = T.sessionsOf(props.profile, plan.id).at(-1);
  return (
    <button type="button" className="add add--now" data-fb="Training heute direkt" onClick={() => props.onOpen(plan.id)}>
      <Icon name="play" size={22} /><span><b>{on ? 'Training läuft – weiter' : `Training ${D.dayLower(props.day, props.today)}`}</b><small>{plan.name}{last ? ` · zuletzt ${D.dayLower(last.day, props.today)}` : ''}</small></span>
    </button>
  );
}
/** Zeile in der Tagesansicht */
export function TrainRow(props: { session: T.Session; fresh: boolean; onOpen: () => void }) {
  const { session: s } = props; const small = `Training · ${T.sessionText(s)}`;
  return <li className={props.fresh ? 'row is-fresh' : 'row'} id={`e-${s.id}`}><button type="button" data-fb="Training in der Tagesansicht" onClick={props.onOpen} aria-label={`${s.start ?? 'ohne Uhrzeit'}, ${s.planName}, ${small} – ändern`}><span className="row__time">{s.start ?? '–'}</span><span className="row__what"><b>{s.planName}</b><small>{small}</small>{s.note && <small className="row__note">{s.note}</small>}</span></button></li>;
}

/** A400: Unteransichten der Seite „Training“ – je als Fenster über der Seite */
export type TrainView = { k: 'edit'; plan: string } | { k: 'today'; plan: string; session?: T.Session } | { k: 'take' };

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
  const done = T.sessionsOn(p, props.day);
  const table = useRef<HTMLElement>(null);
  const show = (id: string) => { props.onShow(id); window.setTimeout(() => table.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 0); };
  return (
    <div className="cols">
      <section className="pad__body" aria-label="Trainingspläne">
        <h3>Trainingspläne</h3>
        <TrainNow profile={p} day={props.day} today={props.today} onOpen={(plan) => props.onOpen({ k: 'today', plan })} />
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
        {shown ? <PlanGrid profile={p} plan={shown.id} /> : <p className="hint hint--left">Hier steht die Tabelle wie auf dem Blatt, sobald es einen Plan gibt.</p>}
      </section>
    </div>
  );
}

/** Fenster über der Seite „Training“ (und von „Eintragen“ aus: „Training heute direkt“, Training in der Tagesansicht). „Zurück“ führt zur Seite. */
export function TrainSheet(props: { profile: D.Profile; day: string; today: string; session?: T.Session; view?: TrainView; onClose: () => void; /** zur Seite „Training“ */ onPage: (plan?: string) => void; onSaved: (id: string) => void }) {
  const p = props.profile;
  const view: TrainView = props.session ? { k: 'today', plan: props.session.plan, session: props.session } : props.view ?? (running ? { k: 'today', plan: running.plan } : { k: 'take' });
  const back = () => props.onPage();
  if (view.k === 'edit') return <PlanEdit profile={p} plan={view.plan} onClose={props.onClose} onBack={back} />;
  // A398 (Selbstprüfung): Gibt es an dem Tag schon ein Training mit diesem Plan (etwa übernommen), öffnet es sich zum Ändern – vorher stand „Noch nichts eingetragen“ und Speichern legte ein zweites an
  const there = view.k === 'today' && !view.session && !(running && running.plan === view.plan && running.day === props.day) ? T.sessionsOn(p, props.day).find((x) => x.plan === view.plan) : undefined;
  if (view.k === 'today') return <TrainToday key={there?.id ?? 'neu'} profile={p} plan={view.plan} session={view.session ?? there} day={view.session?.day ?? props.day} today={props.today} onClose={props.onClose} onBack={props.session ? undefined : back} onSaved={props.onSaved} />;
  return <TakePlan profile={p} today={props.today} onClose={props.onClose} onBack={back} onDone={(plan) => props.onPage(plan)} />;
}

// ---------------------------------------------------------------- Plan ändern (P2, P3)
function PlanEdit(props: { profile: D.Profile; plan: string; onClose: () => void; onBack: () => void }) {
  const p = props.profile; const stored = T.planOf(p, props.plan);
  const [add, setAdd] = useState(''); const [drag, setDrag] = useState<string | null>(null); const [sure, setSure] = useState(false); const [said, setSaid] = useState('');
  const sayT = useRef(0); useEffect(() => () => window.clearTimeout(sayT.current), []);
  // A409 (Doc A409 K8, Enrico 20.12. 07:46): Entwurf – gespeichert wird erst mit „Änderungen übernehmen“, wie in allen Kacheln
  const [draft, setDraft] = useState(stored); const [warn, setWarn] = useState(false); const [swapAt, setSwapAt] = useState(''); const [swapName, setSwapName] = useState('');
  const plan = stored && draft;
  if (!plan || !stored) return <Sheet place="Trainingsplan ändern" title="Plan ändern" onClose={props.onClose} onBack={props.onBack}><p className="hint">Diesen Plan gibt es nicht mehr.</p></Sheet>;
  const shown = T.shownEx(plan); const hidden = plan.ex.filter((e) => e.off);
  const put = (x: T.Plan) => setDraft(x);
  const bare = (x: T.Plan) => JSON.stringify({ ...x, changed: undefined });
  const differs = bare(plan) !== bare(stored) && !!plan.name.trim();
  const apply = (): string => { if (!T.planOf(current().profiles.find((y) => y.id === p.id) ?? p, plan.id)) return 'Nicht übernommen: Plan nicht gefunden. Bitte die Seite neu laden.'; edit(p.id, (y) => T.putPlan(y, plan)); setWarn(false);
    // A410: Entwurf = gespeicherter Stand – sonst blieb der Knopf nach „Plan geändert ✓“ rot und „Fertig“ meldete „Noch nicht übernommen“
    const saved = T.planOf(current().profiles.find((y) => y.id === p.id) ?? p, plan.id); if (saved) setDraft(saved); return 'Plan geändert ✓'; };
  const done = () => { if (differs) { setWarn(true); focusApply(); return; } props.onBack(); };
  const replace = (e: T.Exercise) => { const n = swapName.trim(); if (!n || n === e.name) return; put(T.replaceEx(p, plan, e.id, n, D.dayKey(new Date()))); setSwapAt(''); setSwapName(''); say(`„${e.name}“ ersetzt durch „${n}“`); };
  const setEx = (id: string, f: (e: T.Exercise) => T.Exercise) => put({ ...plan, ex: plan.ex.map((e) => (e.id === id ? f(e) : e)) });
  const say = (t: string) => { setSaid(t); window.clearTimeout(sayT.current); sayT.current = window.setTimeout(() => setSaid(''), 2000); };
  const move = (id: string, to: number) => { put(T.moveEx(plan, id, to)); window.setTimeout(() => document.getElementById(`ex-${id}`)?.querySelector<HTMLButtonElement>('.ex__move')?.focus(), 0); };
  const addEx = () => { const n = add.trim(); if (!n) return; put({ ...plan, ex: [...plan.ex, T.newEx(n)] }); setAdd(''); };
  // A399 (Regel A398): Übungen aus anderen Plänen, Gruppen und Bänder nie zweimal tippen
  const others = T.otherEx(p, plan.id); const groups = T.usedOf(p, plan.id, 'group'); const bands = T.usedOf(p, plan.id, 'band');
  const takeEx = (e: T.Exercise) => { put({ ...plan, ex: [...plan.ex, T.copyEx(e)] }); say(`„${e.name}“ hinzugefügt`); };
  const used = (label: string, list: string[], now: string | undefined, set: (v: string) => void) => list.length > 0 && <fieldset className="chips ex__used"><legend>{label}</legend>{list.map((v) => <button key={v} type="button" className="chip" aria-pressed={now?.trim() === v} onClick={() => set(v)}>{v}</button>)}</fieldset>;
  return (
    <Sheet place="Trainingsplan ändern" title="Plan ändern" sub={plan.name} onClose={props.onClose} onBack={props.onBack}
      foot={<><ApplyChanges label="Plan ändern" fb="Plan ändern" differs={differs} onApply={apply} warn={warn} onDiscard={props.onBack} /><button type="button" className="go" onClick={done}>Fertig</button></>}>
      <p className="hint hint--left">Änderst du etwas, ist „Änderungen übernehmen“ unten rot umrandet. Erst damit wird der Plan gespeichert. Alte Tage behalten, was damals galt.</p>
      <label className="field">Name des Plans<input value={plan.name} autoComplete="off" maxLength={80} onChange={(e) => put({ ...plan, name: e.target.value || ' ' })} /></label>
      <div className="wheels wheels--one"><Wheel label="Satzpause für den Timer" values={range(15, 300, 15)} value={plan.rest ?? T.REST_DEFAULT} format={(v) => `${de(v)} s`} onChange={(v) => put({ ...plan, rest: v })} type={{ max: 600, done: (v) => put({ ...plan, rest: Math.round(v) }) }} /></div>
      <h4>Übungen</h4>
      <p className="hint hint--left">Ziehen oder mit den Pfeilen sortieren (auch per Tastatur: Pfeil antippen, dann Enter). Was schon eingetragen ist, wird beim Entfernen nur ausgeblendet. Alte Tage behalten, was damals galt.</p>
      <ol className="exs" data-fb="Übungen im Plan">
        {shown.map((e, i) => (
          <li key={e.id} id={`ex-${e.id}`} className={drag === e.id ? 'ex is-drag' : 'ex'} draggable onDragStart={(ev) => { setDrag(e.id); ev.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDrag(null)}
            onDragOver={(ev) => { if (drag) ev.preventDefault(); }} onDrop={(ev) => { ev.preventDefault(); if (drag && drag !== e.id) move(drag, i); setDrag(null); }}>
            {(i === 0 || shown[i - 1]!.group !== e.group) && e.group && <p className="ex__group">{e.group}</p>}
            <div className="ex__head">
              <span className="ex__nr" aria-hidden="true">{i + 1}</span>
              <label className="field ex__name">Übung {i + 1}<input value={e.name} autoComplete="off" maxLength={80} onChange={(ev) => setEx(e.id, (x) => ({ ...x, name: ev.target.value || ' ' }))} /></label>
              <button type="button" className="round ex__move" aria-label={`${e.name} nach oben`} title="Nach oben" aria-disabled={i === 0} onClick={() => i > 0 && move(e.id, i - 1)}><Icon name="chevronUp" size={18} /></button>
              <button type="button" className="round" aria-label={`${e.name} nach unten`} title="Nach unten" aria-disabled={i === shown.length - 1} onClick={() => i < shown.length - 1 && move(e.id, i + 1)}><Icon name="chevronDown" size={18} /></button>
            </div>
            <details className="more">
              <summary>Zählart und Felder: {T.COUNTS.find((c) => c.id === e.count)!.name}{e.sets ? `, ${e.sets} Sätze` : ''}{e.kg ? ', Gewicht' : ''}{e.band ? `, ${e.band}` : ''}{e.side ? ', je Seite' : ''}</summary>
              <Chips label="Gezählt in" options={T.COUNTS.map((c) => c.name)} value={T.COUNTS.find((c) => c.id === e.count)!.name} onChange={(v) => { const c = T.COUNTS.find((x) => x.name === v); if (c) setEx(e.id, (x) => ({ ...x, count: c.id })); }} />
              {e.count !== 'ok' && <>
                <label className="check"><input type="checkbox" checked={!!e.sets} onChange={(ev) => setEx(e.id, ({ sets: _, ...x }) => (ev.target.checked ? { ...x, sets: 3 } : x))} /> In Sätzen</label>
                {e.sets && <div className="wheels wheels--one"><Wheel label="Wie viele Sätze" values={range(2, 10, 1)} value={e.sets} format={(v) => `${v} Sätze`} onChange={(v) => setEx(e.id, (x) => ({ ...x, sets: v }))} /></div>}
                <label className="check"><input type="checkbox" checked={!!e.kg} onChange={(ev) => setEx(e.id, ({ kg: _, ...x }) => (ev.target.checked ? { ...x, kg: true } : x))} /> Mit Gewicht (kg)</label>
                <label className="check"><input type="checkbox" checked={!!e.side} onChange={(ev) => setEx(e.id, ({ side: _, ...x }) => (ev.target.checked ? { ...x, side: true } : x))} /> Je Seite (links und rechts gleich oft)</label>
              </>}
              {used('Schon benutzt: antippen übernimmt', bands, e.band, (v) => setEx(e.id, (x) => ({ ...x, band: v })))}
              <label className="field">Band oder Hilfsmittel<input value={e.band ?? ''} autoComplete="off" maxLength={60} placeholder="z. B. rotes Band" onChange={(ev) => setEx(e.id, ({ band: _, ...x }) => (ev.target.value ? { ...x, band: ev.target.value } : x))} /></label>
              <label className="field">Zielwert (zur Erinnerung)<input value={e.goal ?? ''} autoComplete="off" maxLength={60} placeholder="z. B. 3 × 12" onChange={(ev) => setEx(e.id, ({ goal: _, ...x }) => (ev.target.value ? { ...x, goal: ev.target.value } : x))} /></label>
              <label className="field">Kurze Anleitung oder Link<input value={e.how ?? ''} autoComplete="off" maxLength={600} placeholder="z. B. Rücken gerade, langsam runter" onChange={(ev) => setEx(e.id, ({ how: _, ...x }) => (ev.target.value ? { ...x, how: ev.target.value } : x))} /></label>
              {used('Vorhandene Gruppen: antippen übernimmt', groups, e.group, (v) => setEx(e.id, (x) => ({ ...x, group: v })))}
              <label className="field">Gruppe<input value={e.group ?? ''} autoComplete="off" maxLength={60} placeholder="z. B. Dehnen" onChange={(ev) => setEx(e.id, ({ group: _, ...x }) => (ev.target.value ? { ...x, group: ev.target.value } : x))} /></label>
              {swapAt === e.id ? <form className="ex__swap" onSubmit={(ev) => { ev.preventDefault(); replace(e); }}>
                <label className="field">Ersetzen durch<input autoFocus value={swapName} autoComplete="off" maxLength={80} placeholder="z. B. Ausfallschritt" onChange={(ev) => setSwapName(ev.target.value)} /></label>
                <button type="submit" className="btn" aria-disabled={!swapName.trim() || swapName.trim() === e.name}><Icon name="sync" size={18} /> Ersetzen</button> <button type="button" className="link" onClick={() => { setSwapAt(''); setSwapName(''); }}>Abbrechen</button>
                <p className="hint hint--left">Die neue Übung steht an derselben Stelle, mit Zählart und Feldern. Die Werte der alten bleiben getrennt stehen, weil sie nicht vergleichbar sind.</p>
              </form> : <button type="button" className="link" onClick={() => { setSwapAt(e.id); setSwapName(''); }}>Übung ersetzen</button>}
              <button type="button" className="link" onClick={() => { put(T.dropExIn(p, plan, e.id)); say(`„${e.name}“ ${T.tableOf(p, plan.id, 1e6).rows.some((r) => r.ex === e.id && r.cells.some(Boolean)) ? 'ausgeblendet' : 'entfernt'}`); }}>Übung entfernen</button>
            </details>
          </li>
        ))}
      </ol>
      {said && <p className="took" role="status"><Icon name="check" size={18} /> {said}</p>}
      {others.length > 0 && <fieldset className="chips ex__others" data-fb="Aus anderen Plänen"><legend>Aus anderen Plänen: antippen übernimmt die Übung mit Zählart und Feldern</legend>
        {others.map((e) => <button key={e.id} type="button" className="chip" onClick={() => takeEx(e)}>{e.name}{e.group ? <small> · {e.group}</small> : null}</button>)}
      </fieldset>}
      <form className="ex__add" onSubmit={(ev) => { ev.preventDefault(); addEx(); }}>
        <label className="field">Neue Übung<input value={add} autoComplete="off" maxLength={80} placeholder="z. B. Kniebeuge" onChange={(ev) => setAdd(ev.target.value)} /></label>
        <button type="submit" className="btn" aria-disabled={!add.trim()}><Icon name="plus" size={18} /> Hinzufügen</button>
      </form>
      {hidden.length > 0 && <details className="more" data-fb="Ausgeblendete Übungen"><summary>Ausgeblendet ({hidden.length})</summary><ul className="rows">{hidden.map((e) => <li key={e.id} className="row"><span className="row__what">{e.name}{e.swap?.by ? <small className="soft"> · am {T.dayLabel(e.swap.day)} ersetzt durch „{plan.ex.find((x) => x.id === e.swap!.by)?.name ?? 'eine andere Übung'}“</small> : null}</span><button type="button" className="btn" onClick={() => put(T.showExIn(plan, e.id))}>Wieder zeigen</button></li>)}</ul></details>}
      <button type="button" className="btn btn--wide" onClick={() => void shareOrDownload(new Blob([planFile(plan)], { type: 'application/json' }), `${PLAN_FILE}-${plan.name.replace(/[^\p{L}\d]+/gu, '-')}.json`)}><Icon name="export" size={18} /> Plan als Datei sichern</button>
      {!sure ? <button type="button" className="link link--wide" onClick={() => setSure(true)}>Plan löschen</button>
        : <p className="hint hint--left" role="alert">Plan „{plan.name}“ löschen? Eingetragene Trainings bleiben mit ihren Werten stehen. <button type="button" className="link" onClick={() => { edit(p.id, (y) => T.dropPlan(y, plan.id)); props.onBack(); }}>Ja, löschen</button> <button type="button" className="link" onClick={() => setSure(false)}>Nein</button></p>}
    </Sheet>
  );
}

// ---------------------------------------------------------------- Training heute (P4, P6)
const REPS = range(0, 100, 1); const SECS = [...range(0, 60, 5), ...range(75, 600, 15)]; const KGS = [...range(0, 20, 0.5), ...range(21, 200, 1)];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function TrainToday(props: { profile: D.Profile; plan: string; session?: T.Session; day: string; today: string; onClose: () => void; onBack?: () => void; onSaved: (id: string) => void }) {
  const p = props.profile; const s = props.session; const plan = T.planOf(p, props.plan);
  const ex = useMemo(() => { const l = plan ? T.shownEx(plan) : []; return s ? [...l, ...s.done.filter((d) => !l.some((e) => e.id === d.ex)).map((d): T.Exercise => ({ id: d.ex, name: d.name, count: d.count, ...(d.group ? { group: d.group } : {}) }))] : l; }, [plan, s]);
  const mine = running && !s && running.plan === props.plan && running.day === props.day ? running : null;
  const [vals, setVals] = useState<Vals>(() => mine?.vals ?? Object.fromEntries((s?.done ?? []).map((d) => [d.ex, { v: d.v, ...(d.kg ? { kg: d.kg } : {}) }])));
  const [since, setSince] = useState<number | null>(mine?.since ?? null);
  const [min, setMin] = useState<number | null>(s?.min ?? null);
  const [timer, setTimer] = useState<{ name: string; sec: number } | null>(null);
  const [done, setDone] = useState(false); const [now, setNow] = useState(Date.now);
  useAwake(); // P4: Bildschirm bleibt beim Training an
  useEffect(() => { if (!since) return; const t = window.setInterval(() => setNow(Date.now()), 15_000); return () => window.clearInterval(t); }, [since]);
  useEffect(() => { if (!s && !done) running = { plan: props.plan, day: props.day, since, vals }; }, [vals, since, done]); // eslint-disable-line react-hooks/exhaustive-deps
  const setV = (id: string, i: number, v: number) => setVals((o) => { const x = o[id] ?? { v: [] }; const l = [...x.v]; l[i] = v; return { ...o, [id]: { ...x, v: l } }; });
  const last = (e: T.Exercise) => T.lastDone(p, e.id, props.day);
  const asLast = (e: T.Exercise) => { const d = last(e); if (d) setVals((o) => ({ ...o, [e.id]: { v: [...d.v], ...(d.kg ? { kg: d.kg } : {}) } })); };
  const items = ex.flatMap((e) => { const x = vals[e.id]; const d = x ? T.doneOf(e, x.v, x.kg) : null; return d ? [d] : []; });
  const runMin = since ? T.minutesBetween(since, now) : null;
  const finish = () => {
    if (done || !items.length) return;
    const end = Date.now(); const m = min ?? (since ? T.minutesBetween(since, end) : undefined);
    const start = s?.start ?? (since ? D.clock(new Date(since)) : props.day === props.today ? D.clock(new Date()) : undefined);
    const out: T.Session = { id: s?.id ?? D.newId(), day: props.day, plan: props.plan, planName: s?.planName ?? plan?.name ?? 'Training', ...(start ? { start } : {}), ...(m ? { min: m } : {}), done: items, ...(s?.note ? { note: s.note } : {}), created: s?.created ?? Date.now() };
    edit(p.id, (y) => T.putSession(y, out)); running = null; setDone(true); window.setTimeout(() => props.onSaved(out.id), 450);
  };
  const title = plan?.name ?? s?.planName ?? 'Training';
  return (
    <Sheet place={s ? 'Training ändern' : 'Training heute'} title={title} sub={`${s ? 'Training ändern' : 'Training'} · ${D.dayName(props.day, props.today)}`} onClose={props.onClose} onBack={props.onBack}
      foot={<button type="button" className="go" aria-disabled={!items.length} onClick={finish}>{done ? 'Gespeichert ✓' : 'Fertig'}</button>}>
      {!s && <div className="train__top">
        {since ? <p className="took" role="status"><Icon name="clock" size={18} /> Läuft seit {D.clock(new Date(since))} · {runMin} Min.</p> : <button type="button" className="btn btn--wide" onClick={() => setSince(Date.now())}><Icon name="play" size={18} /> Training starten</button>}
        <button type="button" className="btn" onClick={() => setTimer({ name: 'Satzpause', sec: plan?.rest ?? T.REST_DEFAULT })}><Icon name="pause" size={18} /> Satzpause {plan?.rest ?? T.REST_DEFAULT} s</button>
        {ex.some((e) => last(e)) && <button type="button" className="btn" onClick={() => ex.forEach(asLast)}><Icon name="restore" size={18} /> Alle wie letztes Mal</button>}
      </div>}
      {!ex.length && <p className="hint">Der Plan hat noch keine Übungen.</p>}
      <ol className="today">
        {ex.map((e, i) => {
          const x = vals[e.id]; const d = last(e); const n = e.count === 'ok' ? 1 : e.sets ?? Math.max(1, x?.v.length ?? 0);
          const head = (i === 0 || ex[i - 1]!.group !== e.group) && e.group;
          return (
            <li key={e.id} className="today__ex" data-fb="Übung im Training">
              {head && <p className="ex__group">{e.group}</p>}
              <div className="today__name"><b>{e.name}</b><small>{[e.goal && `Ziel ${e.goal}`, e.band, e.side && 'je Seite', d && `letztes Mal ${T.doneText(d)}`].filter(Boolean).join(' · ')}</small>{e.how && (/^https?:\/\//.test(e.how) ? <a className="link" href={e.how} target="_blank" rel="noreferrer noopener">Anleitung öffnen</a> : <small className="row__note">{e.how}</small>)}</div>
              {e.count === 'ok'
                ? <button type="button" className="chip" aria-pressed={!!x?.v[0]} onClick={() => setVals((o) => { const { [e.id]: _, ...r } = o; return x?.v[0] ? r : { ...o, [e.id]: { v: [1] } }; })}>Erledigt</button>
                : <div className={`wheels today__wheels${n > 1 ? ' today__wheels--sets' : ''}${!x && d ? ' is-pending' : ''}`} role="group" aria-label={e.name} aria-describedby={!x && d ? `pend-${e.id}` : undefined}>
                    {/* A395 (Enrico 16:06 „Beim Scrollrad sollte immer der Wert schon voreingestellt sein, der beim letzten Training erreicht wurde“): das Rad startet beim letzten Wert, zählt aber erst nach Drehen oder „wie letztes Mal“ – leer heißt weiter nicht gemacht */}
                    {Array.from({ length: n }, (_, k) => <Wheel key={k} label={n > 1 ? `Satz ${k + 1}` : e.count === 'sek' ? 'Sekunden' : 'Wiederholungen'} values={e.count === 'sek' ? SECS : REPS} value={x?.v[k] ?? (d && d.count !== 'ok' ? d.v[k] ?? d.v.at(-1) ?? 0 : 0)} format={(v) => (v ? de(v) : '–')} onChange={(v) => setV(e.id, k, v)} type={{ max: e.count === 'sek' ? T.MAX.sek : T.MAX.wdh, done: (v) => setV(e.id, k, Math.round(v)) }} />)}
                    {e.kg && <Wheel label="kg" values={KGS} value={x?.kg ?? 0} format={(v) => (v ? de(v) : '–')} onChange={(v) => setVals((o) => ({ ...o, [e.id]: { v: o[e.id]?.v ?? [], kg: v } }))} type={{ max: T.MAX.kg, done: (v) => setVals((o) => ({ ...o, [e.id]: { v: o[e.id]?.v ?? [], kg: v } })) }} />}
                  </div>}
              {!x && d && e.count !== 'ok' && <p className="hint hint--left today__pending" id={`pend-${e.id}`}>Das Rad steht auf deinem letzten Wert und ist noch nicht gezählt. Es zählt, sobald du drehst oder „Wie letztes Mal“ tippst.</p>}
              <div className="today__do">
                {e.count === 'sek' && <button type="button" className="btn" onClick={() => setTimer({ name: e.name, sec: x?.v.find((v) => v > 0) ?? (Number(/\d+/.exec(e.goal ?? '')?.[0]) || 30) })}><Icon name="clock" size={18} /> Timer</button>}
                {e.sets && e.count !== 'ok' && n > 1 && <button type="button" className="btn" onClick={() => setTimer({ name: 'Satzpause', sec: plan?.rest ?? T.REST_DEFAULT })}><Icon name="pause" size={18} /> Pause</button>}
                {d && <button type="button" className="btn" onClick={() => asLast(e)}><Icon name="restore" size={18} /> Wie letztes Mal</button>}
                {x && e.count !== 'ok' && <button type="button" className="link" onClick={() => setVals((o) => { const { [e.id]: _, ...r } = o; return r; })}>Leeren</button>}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="wheels wheels--one"><Wheel label={since && min === null ? `Dauer (läuft, bisher ${runMin} Min.)` : 'Dauer des Trainings'} values={range(0, 240, 5)} value={min ?? 0} format={(v) => (v ? `${de(v)} Min.` : since ? 'bis „Fertig“' : 'keine Angabe')} onChange={(v) => setMin(v || null)} type={{ max: T.MAX.min, done: (v) => setMin(Math.round(v) || null) }} /></div>
      <p className="hint hint--left">{since ? 'Die Dauer misst ES-zen bis „Fertig“ – du kannst sie ändern.' : 'Mit „Training starten“ misst ES-zen die Dauer selbst.'} Leer heißt nicht gemacht.</p>
      {!items.length && <p className="hint" role="status">Noch nichts eingetragen.</p>}
      {s && <button type="button" className="link link--wide" onClick={() => { edit(p.id, (y) => T.dropSession(y, s.id)); props.onClose(); }}>Training löschen</button>}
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
      <p className="ttimer__name">{props.name}</p>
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

// ---------------------------------------------------------------- Tabelle und Kurve (P5)
/** Tabelle wie das Blatt mit Kurve je Übung – im Fenster „Tabelle“ und (A392) auf der Karte „Training“ im Überblick, dort nur die Tage des Zeitraums */
export function PlanGrid(props: { profile: D.Profile; plan: string; days?: string[]; title?: string }) {
  const p = props.profile; const t = T.tableOf(p, props.plan, 14, props.days); const [pick, setPick] = useState<string | null>(null);
  const row = t.rows.find((r) => r.ex === pick);
  if (!t.days.length) return <p className="hint">Noch kein Training eingetragen. Unter „Training heute“ geht es los.</p>;
  return <>
    {props.title && <p className="fact"><b>{props.title}</b></p>}
    <div className="ttable__wrap ttable__wrap--tall" tabIndex={0} aria-label={`Tabelle${props.title ? ` ${props.title}` : ''}, scrollbar`}>
      <table className="ttable ttable--plan" data-fb="Trainingstabelle">
        <thead><tr><th scope="col">Übung</th>{t.sessions.map((s) => <th key={s.id} scope="col">{T.dayLabel(s.day)}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => (
          <Fragment key={r.ex}><tr className={r.off ? 'is-off' : undefined}>
            <th scope="row">{(i === 0 || t.rows[i - 1]!.group !== r.group) && r.group && <span className="ex__group">{r.group}</span>}<button type="button" className="ttable__ex" aria-pressed={pick === r.ex} aria-expanded={pick === r.ex} onClick={() => setPick(pick === r.ex ? null : r.ex)}>{r.name}</button></th>
            {r.cells.map((c, k) => <td key={k}>{c ? (c.count === 'ok' ? '✓' : T.doneText(c)) : ''}</td>)}
          </tr>
          {/* A395 (Enrico 16:02 „Das sollte dann direkt unter Übung aufgehen“): Kurve klappt unter der angetippten Übung auf, nicht am Ende der Tabelle */}
          {row?.ex === r.ex && <tr className="ttable__curve"><td colSpan={t.sessions.length + 1}><div className="ttable__curvein"><ExCurve profile={p} ex={r.ex} name={r.name} days={props.days} /></div></td></tr>}
          </Fragment>
        ))}</tbody>
        <tfoot><tr><th scope="row">Dauer</th>{t.sessions.map((s) => <td key={s.id}>{s.min ? `${s.min} Min.` : ''}</td>)}</tr></tfoot>
      </table>
    </div>
    <p className="hint hint--left">{t.more ? `Die letzten 14 Trainings${props.days ? ' im Zeitraum' : ''}. ` : ''}Leer heißt nicht gemacht. Eine Übung antippen zeigt ihre Kurve direkt darunter.</p>
  </>;
}
/** Kurve je Übung: Summe je Training über die Tage, nur Punkte mit Wert, ohne Farbe für mehr oder weniger */
function ExCurve(props: { profile: D.Profile; ex: string; name: string; days?: string[] }) {
  const pts = T.pointsOf(props.profile, props.ex, props.days).slice(-30);
  if (pts.length < 2) return <p className="hint">Für eine Kurve braucht es mindestens zwei Trainings mit „{props.name}“{props.days ? ' in diesem Zeitraum' : ''}.</p>;
  const lo = Math.min(...pts.map((x) => x.v)), hi = Math.max(...pts.map((x) => x.v)); const a = D.dayDate(pts[0]!.day).getTime(), b = D.dayDate(pts.at(-1)!.day).getTime();
  const X = (d: string) => 6 + ((D.dayDate(d).getTime() - a) / Math.max(1, b - a)) * 288; const Y = (v: number) => 90 - ((v - lo) / Math.max(1, hi - lo)) * 76;
  return (
    <figure className="excurve" data-fb="Kurve je Übung">
      <figcaption><b>{props.name}</b> · {pts.length} Trainings, {T.dayLabel(pts[0]!.day)} bis {T.dayLabel(pts.at(-1)!.day)}</figcaption>
      <svg viewBox="0 0 300 104" role="img" aria-label={`Kurve ${props.name}: ${pts.map((x) => `${T.dayLabel(x.day)} ${x.text}`).join(', ')}`}>
        <line x1="6" x2="294" y1="96" y2="96" className="excurve__axis" />
        <polyline points={pts.map((x) => `${X(x.day)},${Y(x.v)}`).join(' ')} className="excurve__line" />
        {pts.map((x) => <circle key={x.day} cx={X(x.day)} cy={Y(x.v)} r="3.5" className="excurve__dot"><title>{`${T.dayLabel(x.day)}: ${x.text}`}</title></circle>)}
      </svg>
      <p className="hint hint--left">Höchster Wert {de(hi)}, niedrigster {de(lo)} – je Training zusammengezählt über alle Sätze.</p>
    </figure>
  );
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
  const [name, setName] = useState(''); const [into, setInto] = useState(''); const [days, setDays] = useState(true); const [cells, setCells] = useState<string[][]>([]); const [drop, setDrop] = useState<number[]>([]);
  const open = (d: Draft) => {
    if (!d.ex.length) { setErr('Darin habe ich keine Übungen gefunden. Versuch es mit einem geraderen Foto oder füge den Text ein.'); return; }
    setErr(''); setDraft(d); setName(d.name ?? (plans.length ? 'Neuer Plan' : 'Startplan')); setCells(d.ex.map((e) => e.cells.map(cellText))); setDrop([]); setDays(d.days.length > 0);
  };
  const photo = async (f: File) => {
    setBusy('Ich lese das Bild auf diesem Gerät … das dauert bis zu einer Minute.'); setErr('');
    try { const { readTexts } = await import('./ocr'); const texts = await readTexts(f); const ds = texts.map((t) => readPlanText(t, props.today)); open(ds.sort((a, b) => b.ex.length - a.ex.length)[0]!); }
    catch { setErr('Das Bild ließ sich nicht lesen. Du kannst den Text auch einfügen.'); } finally { setBusy(''); }
  };
  const file = async (f: File) => { try { open(readPlanAny(await f.text(), props.today)); } catch { setErr('Die Datei ließ sich nicht lesen.'); } };
  if (!draft) return (
    <Sheet place="Plan übernehmen" title="Plan übernehmen" sub="Foto, Text oder Datei" onClose={props.onClose} onBack={props.onBack}>
      <p className="hint hint--left">Du siehst vorher alles und kannst es ändern. Was nicht sicher lesbar ist, bleibt leer. Das Bild bleibt auf diesem Gerät und wird nicht gespeichert.</p>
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
  const parsed = cells.map((r) => r.map(readCell)); const badDay = !!draft && draft.days.some((d, k) => !d || d > props.today || draft.days.indexOf(d) !== k); const bad = badDay || parsed.some((r, i) => !drop.includes(i) && r.some((c) => c === false));
  const take = () => {
    if (bad) return;
    const d: Draft = { ...draft, ex: draft.ex.map((e, i) => ({ ...e, cells: parsed[i]!.map((c) => (c === false ? null : c)) })).filter((_, i) => !drop.includes(i)) };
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
    <Sheet place="Plan übernehmen" title="Bitte prüfen" sub={`${draft.ex.length - drop.length} Übungen${draft.days.length ? ` · ${draft.days.length} Tage mit Werten` : ''}`} onClose={props.onClose} onBack={() => setDraft(null)}
      foot={<button type="button" className="go" aria-disabled={bad} onClick={take}>Übernehmen</button>}>
      <p className="hint hint--left">Vergleiche mit deiner Vorlage und ändere, was nicht stimmt – auch die Tage oben in den Spalten. Werte: Zahl, mehrere Sätze mit „·“ oder Leerzeichen, „x“ für erledigt, leer für nicht gemacht.</p>
      {plans.length > 0 && <label className="field">Wohin<select value={into} onChange={(e) => setInto(e.target.value)}><option value="">Neuer Plan</option>{plans.map((x) => <option key={x.id} value={x.id}>In „{x.name}“ (gleiche Übungen werden zusammengelegt)</option>)}</select></label>}
      {!into && <label className="field">Name des Plans<input value={name} autoComplete="off" maxLength={80} onChange={(e) => setName(e.target.value)} /></label>}
      <div className="ttable__wrap" tabIndex={0} aria-label="Vorschau, waagerecht scrollbar">
        <table className="ttable ttable--take" data-fb="Vorschau Plan übernehmen">
          <thead><tr><th scope="col">Übung</th><th scope="col">Gezählt in</th>{draft.days.map((d, k) => <th key={k} scope="col"><input type="date" className="ttable__day" aria-label={`Tag der Spalte ${k + 1}`} max={props.today} value={d} aria-invalid={!d || d > props.today || draft.days.indexOf(d) !== k} onChange={(ev) => setDraft({ ...draft, days: draft.days.map((x, m) => (m === k ? ev.target.value : x)) })} /></th>)}<th scope="col"><span className="sr-only">Weglassen</span></th></tr></thead>
          <tbody>{draft.ex.map((e, i) => (
            <tr key={i} className={drop.includes(i) ? 'is-off' : e.unsure ? 'is-check' : undefined}>
              <th scope="row"><input aria-label={`Übung ${i + 1}`} value={e.name} maxLength={80} onChange={(ev) => setName_(i, ev.target.value)} />{e.unsure && <small className="soft">bitte prüfen: Werte nicht eindeutig</small>}{e.band && <small className="soft">Hilfsmittel: {e.band}</small>}</th>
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
