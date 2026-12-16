/**
 * V334 (Doc P-01 V333): Kundenfeedback im CRM – Sicht „Kunden (CRM)“ im Cockpit „Feedback“.
 * B1 Kunden mit Ansprechpartnern, B2 NPS je Kunde und gesamt, B3 offene Schleifen mit „Zurückmelden“ am Ort,
 * B4 Themen nach Rang (Paarvergleich 2 · 1 · 0, Pfeile ↑↓) und Eisenhower als zweite Sicht.
 * Dazu die Felder in der Karte (`CrmFields`), die Kundenansicht „Feedback geben“ (`GuestView`) und die Leiste des
 * Demo-Bereichs (`DemoBar`). Alles mit Tastatur bedienbar (native Knöpfe, Auswahlen, Optionsfelder);
 * Meldungen stehen am Ort und verschwinden nach 2 Sekunden.
 */
import { toggleExplain } from './ExplainMode';
import { type Dispatch, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Feedback, FeedbackTopic, Workspace } from '../workspace/types';
import * as Crm from '../workspace/crm';
import * as Fb from '../workspace/feedback';
import { DEMO, FICTIVE, PRAES_FROZEN, demoUrl, realUrl } from '../workspace/demoMode';
import { DEMO_GUEST, DEMO_GUEST_CARD, DEMO_GUEST_CARD2, DEMO_GUEST_REPLY, DEMO_REAL, DEMO_REPLIES, DEMO_RESURVEY_END, crmDemoWorkspace } from '../workspace/crmDemo';
import { newId } from '../workspace/workspace';
import { CRM_TEXT as R } from '../workspace/terms';
import * as Sc from '../workspace/scoring';

const MSG_MS = 2000;
const at = () => new Date().toISOString();
const dmy = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Meldung am Ort, nach 2 s weg (mit optionalem Rückgängig). */
function useFlash() {
  const [m, setM] = useState<{ key: string; text: string; undo?: () => void } | null>(null);
  useEffect(() => {
    if (!m) return;
    const t = window.setTimeout(() => setM(null), MSG_MS);
    return () => window.clearTimeout(t);
  }, [m]);
  return [m, setM] as const;
}

function Flash(props: { m: { text: string; undo?: () => void } | null; focus?: boolean }) {
  if (!props.m) return null;
  return (
    <span className="crm__flash" role="status">
      {props.m.text}
      {props.m.undo && (
        // V336: focus – wenn die bediente Zeile gerade verschwunden ist, landet die Tastatur hier statt im Leeren
        <button type="button" autoFocus={props.focus} onClick={props.m.undo}>
          {R.undo}
        </button>
      )}
    </span>
  );
}

/** V350 (Enrico 11:12): Ampel-Skala unter einer Kachel – Punkt in der Ampelfarbe, Wert in heller Schrift. */
function Scale(props: { items: readonly (readonly [Crm.NpsTone, string])[]; label: string }) {
  return (
    <ul className="crm__scale" aria-label={props.label}>
      {props.items.map(([tone, text]) => (
        <li key={tone}>
          <span className={`crm__dot is-tone-${tone}`} aria-hidden="true" />
          {text}
        </li>
      ))}
    </ul>
  );
}

function NpsBadge(props: { v: Crm.NpsValue; big?: boolean }) {
  const n = props.v.nps;
  // V350 (Enrico 10:36): jede NPS-Zahl in der Ampel der Akzente – rot bis 0, gelb +1 bis +29, grün ab +30
  const tone = n === null ? '' : ` is-tone-${Crm.npsTone(n)}`;
  return <span className={`crm__nps${props.big ? ' crm__nps--big' : ''}${tone}`}>{Crm.npsText(n)}</span>;
}

/**
 * A355 (Befund Enrico 16.12. 18:28): Die Live-Ansicht wird beim Wechsel zu den Folien abgebaut – damit war die Markierung der
 * neuen Rückmeldung („neu“, farbige Zeile, „vorher“) weg. Sie bleibt jetzt hier gemerkt, bis die Seite neu geladen wird (dann
 * beginnt ohnehin alles im Ausgangsstand, V350). Sie zählt nur, solange es die Rückmeldung gibt (`freshOn`): „Neu starten“
 * und „Demo zurücksetzen“ nehmen sie mit weg.
 */
let keptMark: { fresh: { id: string; person: string; topic: string }; before: Map<string, Sc.ScoreRow>; npsBefore: { total: number | null; customers: Map<string, number | null> } } | null = null;

export function CrmView(props: { ws: Workspace; dispatch: Dispatch<Action>; say: (t: string) => void; onOpen: (id: string) => void }) {
  const { ws, dispatch, say } = props;
  const board = Crm.npsBoard(ws);
  const loops = Crm.openLoops(ws);
  const guestOwn = DEMO ? Fb.feedbackOf(ws).filter((f) => f.from === DEMO_GUEST) : [];
  const guestHint = DEMO && (ws.persons ?? []).some((p) => p.id === DEMO_GUEST) && (guestOwn.length === 0 || guestOwn.some((f) => Crm.checkOf(ws, f) === 'open'));
  const waiting = Crm.waitingLoops(ws);
  // V350: alle Fälle mit Wirkungsprüfung (offen und entschieden), neueste zuerst
  const checkedAll = Fb.feedbackOf(ws).filter((f) => !f.project && Crm.checkOf(ws, f)).sort((a, b) => (b.reply?.at ?? '').localeCompare(a.reply?.at ?? ''));
  // V350 (Enrico 11:18): im Demo unten nur die Fälle der Kundin – die übrigen zählen oben mit, verwirren hier aber
  const checked = DEMO ? checkedAll.filter((f) => f.from === DEMO_GUEST) : checkedAll;
  const rows = Crm.topicRank(ws);
  const [cmp, setCmp] = useState<string | null>(null);
  // V338 (Präsentation, Lehre 77): Während einer Vergleichsrunde bleibt die Reihenfolge der Themen stehen – sonst
  // wandert das offene Feld nach jedem Klick nach oben und die Maus steht über der falschen Zeile. Rang und Pfeile
  // zählen sofort mit; neu sortiert wird erst bei „Fertig“.
  const [roundOrder, setRoundOrder] = useState<string[] | null>(null);
  const pos = (id: string) => {
    const i = roundOrder ? roundOrder.indexOf(id) : -1;
    return i < 0 ? 999 : i;
  };
  const shown = cmp && roundOrder ? [...rows].sort((a, b) => pos(a.topic.id) - pos(b.topic.id)) : rows;
  // Lehre 85: nach „Fertig“ (oder Esc) steht die Tastatur wieder auf „Vergleichen“ dieses Themas
  const closeCompare = (id: string) => {
    setCmp(null);
    setRoundOrder(null);
    window.setTimeout(() => document.querySelector<HTMLButtonElement>(`[data-cmp-open="${id}"]`)?.focus(), 0);
  };
  // V348 (BESTELLUNG P02 12.12., Doc E-P01): Rang, Scoring und Eisenhower stehen immer gleichzeitig da – kein Rad.
  const scores = Sc.scoreRows(ws);
  const [newName, setNewName] = useState('');
  const [topicMsg, setTopicMsg] = useFlash();
  // V336: Die Bestätigung „Zurückgemeldet“ steht an der Überschrift – die Zeile der Schleife verschwindet ja gerade
  const [loopMsg, setLoopMsg] = useFlash();
  const loopsHead = useRef<HTMLHeadingElement>(null);
  // Läuft die Meldung ab, während die Tastatur auf „Rückgängig“ stand, geht der Fokus zur Überschrift (nie ins Leere)
  const hadLoopMsg = useRef(false);
  useEffect(() => {
    if (loopMsg) hadLoopMsg.current = true;
    else if (hadLoopMsg.current && (hadLoopMsg.current = false, document.activeElement === document.body)) loopsHead.current?.focus();
  }, [loopMsg]);
  const [guest, setGuest] = useState(false);
  // V348 (Enrico 17:58): die neue Rückmeldung aus der Kundenansicht farbig hervorheben – Kunde, Thema, NPS –,
  // damit die Teilnehmer am Beamer sehen, wo sie gelandet ist. Bleibt bis zur nächsten Rückmeldung oder „Demo zurücksetzen“.
  const [kept] = useState(keptMark);
  const [fresh, setFresh] = useState<{ id: string; person: string; topic: string } | null>(kept?.fresh ?? null);
  // Stand vor der neuen Rückmeldung – Scoring und Eisenhower zeigen am Thema „vorher“, damit die Änderung sichtbar ist
  const [before, setBefore] = useState<Map<string, Sc.ScoreRow> | null>(kept?.before ?? null);
  // V349: NPS vor der neuen Rückmeldung (gesamt und je Kunde) – der alte Wert steht durchgestrichen daneben
  const [npsBefore, setNpsBefore] = useState<{ total: number | null; customers: Map<string, number | null> } | null>(kept?.npsBefore ?? null);
  const onSent = (f: { id: string; person: string; topic: string }) => {
    const mark = { fresh: f, before: new Map(scores.map((r) => [r.id, r])), npsBefore: { total: board.total.nps, customers: new Map(board.customers.map((c) => [c.customer, c.nps.nps])) } };
    setBefore(mark.before);
    setNpsBefore(mark.npsBefore);
    setFresh(f);
    keptMark = mark;
  };
  const freshOn = !!fresh && Fb.feedbackOf(ws).some((f) => f.id === fresh.id);
  // V349 (Bestellung P02 09:10): „Vom Opponenten zum Promotor“ – die letzte Bewertung der Person springt von 0–6 auf 9–10
  const oldNps = (now: number | null, was: number | null | undefined) =>
    // V350: ohne alten Wert (Kunde war neu) kein durchgestrichener Strich
    freshOn && npsBefore && was !== undefined && was !== null && was !== now ? <span className="crm__was">{Crm.npsText(was)}</span> : null;
  // V349: „Umsetzen“ steht am obersten noch nicht umgesetzten Thema der Rangfolge; im Demo markiert, wenn die Kundin dort Feedback gab
  // V350 (Enrico 10:13): „Umsetzen“ steht an jedem Thema im Feld „Sofort“ – dringend und wichtig heißt jetzt umsetzen,
  // nicht erst, wenn alle Themen davor erledigt sind. Im Demo markiert, wenn die Kundin zu dem Thema Feedback gab.
  const doHintId = DEMO && !cmp ? scores.find((r) => r.quad === 'do' && !r.done && Fb.feedbackOf(ws).some((f) => f.topic === r.id && f.from === DEMO_GUEST && !f.reply))?.id ?? '' : '';
  const doTopic = (t: FeedbackTopic) => {
    const prev = ws;
    crm({ op: 'topicDone', topic: t.id });
    const text = R.topicDoneMsg(t.name);
    setTopicMsg({ key: 'done', text, undo: () => (dispatch({ type: 'replace', ws: prev }), setTopicMsg(null)) });
    say(text);
  };
  // V350 (Enrico 11:02/11:05): im Demo stehen unten nur die Schleifen der Kundin (Hanse College) – die übrigen zählen oben
  // mit, werden hier aber nicht gezeigt; „Zurückmelden“ bei der Kundin schickt die vorbereiteten Antworten an alle mit
  const shownLoops = DEMO ? loops.filter((f) => f.from === DEMO_GUEST) : loops;
  const hiddenLoops = loops.length - shownLoops.length;
  const replied = (f: Feedback, state: Feedback['state']) => {
    if (DEMO && f.from === DEMO_GUEST) {
      const prev = ws;
      const others = loops.filter((g) => g.id !== f.id && !g.reply);
      for (const g of others) crm({ op: 'reply', id: g.id, text: DEMO_REPLIES[`${g.from}:${g.topic}`] ?? R.replyGeneric });
      return setLoopMsg({ key: 'reply', text: R.repliedAllDemo(others.length), undo: () => (dispatch({ type: 'replace', ws: prev }), setLoopMsg(null)) });
    }
    setLoopMsg({ key: 'reply', text: loops.length <= 1 ? R.repliedAll : R.replied, undo: () => (crm({ op: 'unreply', id: f.id, state }), setLoopMsg(null)) });
  };
  // V337: Nach der Kundenansicht steht die Tastatur wieder auf ihrem Knopf (nicht in der Demo-Leiste)
  const guestBtn = useRef<HTMLButtonElement>(null);
  const closeGuest = () => {
    setGuest(false);
    window.setTimeout(() => guestBtn.current?.focus(), 0);
  };
  const crm = (o: Crm.CrmOp) => dispatch({ type: 'crm', o, at: at() });

  const addTopic = () => {
    const name = newName.trim();
    if (!name) return;
    const id = newId();
    crm({ op: 'topicAdd', topic: id, name });
    setNewName('');
    setRoundOrder(rows.map((r) => r.topic.id)); // das neue Thema steht während seiner Runde unten
    setCmp(id); // ein neues Thema braucht seine n−1 Vergleiche
  };
  const removeTopic = (t: FeedbackTopic) => {
    const index = Crm.topicsOf(ws).findIndex((x) => x.id === t.id);
    const fb = Fb.feedbackOf(ws).filter((f) => f.topic === t.id).map((f) => f.id);
    crm({ op: 'topicRemove', topic: t.id });
    if (cmp === t.id) setCmp(null);
    const text = R.topicRemoved(t.name);
    setTopicMsg({ key: 'rm', text, undo: () => (crm({ op: 'topicRestore', item: t, index, feedback: fb }), setTopicMsg(null)) });
    say(text);
  };
  const openCompare = (id: string) => {
    if (cmp === id) return closeCompare(id);
    crm({ op: 'round', topic: id });
    setRoundOrder(rows.map((r) => r.topic.id));
    setCmp(id);
  };

  return (
    <section className={`crm is-nps-${Crm.npsTone(board.total.nps)}`} aria-label={R.region}>
      <div className="crm__kpis">
        <div className="crm__kpiwrap">
        <div className={`crm__kpi is-nps-${Crm.npsTone(board.total.nps)}${freshOn ? ' is-fresh' : ''}`}>
          <span className="fbq__label" title={R.npsTerm}>
            {R.npsTotal}
            {freshOn && <span className="crm__freshtag">{R.freshTag}</span>}
          </span>
          <span className="crm__npsrow">
            <NpsBadge v={board.total} big />
            {/* durchgestrichen sieht eine große 0 aus wie θ – an der Kachel deshalb „vorher …“ */}
            {freshOn && npsBefore && npsBefore.total !== board.total.nps && <span className="crm__wasplain">{R.npsBefore(Crm.npsText(npsBefore.total))}</span>}
          </span>
          {/* V350 (Enrico 10:55): „Vom Opponenten zum Promotor“ nur noch in der Kundenliste, nicht an der NPS-Kachel */}
          <span className="crm__sub">{board.total.n ? R.npsParts(board.total.promoters, board.total.passives, board.total.detractors, board.total.n) : R.npsNone}</span>
          {/* V348 (Enrico 10.12. 07:53): Rechnung zum Mitrechnen – Anteil Förderer minus Anteil Kritiker */}
          {board.total.n > 0 && <span className="crm__sub crm__npscalc">{R.npsCalc(board.total.promoters, board.total.detractors, board.total.n)}</span>}
        </div>
        {/* V350 (Enrico 11:12): Skala unter der Kachel – Punkt in der Farbe, Werte in heller Schrift */}
        <Scale items={R.scaleNps} label={R.scaleNpsLabel} />
        </div>
        <div className="crm__kpiwrap">
        <div className={`crm__kpi is-nps-${Crm.loopTone(loops.length)}${freshOn && loops.some((f) => f.id === fresh!.id) ? ' is-fresh' : ''}`}>
          <span className="fbq__label" title={R.loopsTerm}>
            {R.loops}
            {freshOn && loops.some((f) => f.id === fresh!.id) && <span className="crm__freshtag">{R.freshTag}</span>}
          </span>
          {/* V350 (Enrico 11:08): Ampel der offenen Schleifen – bis 3 grün, 4–8 gelb, ab 9 rot (Crm.loopTone) */}
          <span className={`crm__count is-tone-${Crm.loopTone(loops.length)}`}>{loops.length}</span>
          <span className="crm__sub">{R.loopsTerm}</span>
          {/* V350: Wirkungsprüfung – Fälle, die nach dem Zurückmelden auf die neue Bewertung warten */}
          {/* V350 (Enrico 11:43): beantwortet, aber Nachbefragung offen – zählt noch als offene Schleife */}
          {waiting.length > 0 && (
            <span className="crm__sub crm__checkline" title={R.checksTerm}>
              <strong>{R.loopsWaiting(waiting.length)}</strong>
            </span>
          )}
        </div>
        <Scale items={R.scaleLoops} label={R.scaleLoopsLabel} />
        </div>
        <div className="crm__kpi crm__kpi--act">
          {/* V350 (Enrico 10:08): Klickweg vorgegeben – „Kundenansicht“ ist markiert, wenn die Kundin als Nächstes bewertet:
              am Anfang (erste Bewertung) und nach dem Zurückmelden (Nachbefragung der Wirkungsprüfung) */}
          <span className="crm__hintwrap">
            {guestHint && <em className="crm__hint" aria-hidden="true">{guestOwn.length ? R.guestHintAgain : R.guestHintFirst}</em>}
            <button type="button" className={`crm__guestbtn${guestHint ? ' is-hint' : ''}`} ref={guestBtn} title={R.guestOpenTip} onClick={() => setGuest(true)}>
              {R.guestOpen}
            </button>
          </span>
          {!DEMO && (
            <a className="crm__demolink" href={demoUrl(window.location.href)} target="_blank" rel="noopener" title={R.demoOpenTip}>
              {R.demoOpen}
            </a>
          )}
        </div>
        {/* V348 (Enrico 18:04/18:22): statt des roten Balkens ein großer roter Kreis „Erklär-Modus“ neben der Kachel
            „Kundenansicht“ – sichtbar nur, solange der Modus an ist; Klick (oder Esc) beendet ihn */}
        {DEMO && (
          <button type="button" className="crm__explaindot" title={R.explainDotTip} onClick={() => toggleExplain(false)}>
            {R.explainDot}
          </button>
        )}
      </div>

      <h3 className="crm__h">{R.customers}</h3>
      {board.customers.length ? (
        <table className="crm__table">
          <thead>
            <tr>
              <th scope="col">{R.colCustomer}</th>
              <th scope="col">{R.colPersons}</th>
              <th scope="col" className="crm__num">{R.colCount}</th>
              <th scope="col" className="crm__num" title={R.npsTerm}>{R.colNps}</th>
            </tr>
          </thead>
          <tbody>
            {board.customers.map((c) => (
              <tr key={c.customer} className={freshOn && c.persons.some((p) => p.id === fresh!.person) ? 'is-fresh' : undefined}>
                <th scope="row">
                  {c.customer}
                  {freshOn && c.persons.some((p) => p.id === fresh!.person) && <span className="crm__freshtag">{R.freshTag}</span>}
                  {DEMO && !DEMO_REAL.has(c.customer) && <span className="crm__fictive">{FICTIVE}</span>}
                  {/* V350 (Enrico 11:00): jeder Gruppenwechsel einer Person nach der Nachbefragung – auch im Ausgangsstand */}
                  {c.persons.map((p) => {
                    const t = Crm.groupTurn(Fb.feedbackOf(ws), p.id);
                    return t ? (
                      <span key={p.id} className="crm__promoterline">
                        <span className={`crm__promoter is-to-${t.g1}`}>{R.turnLabel[t.g0 + t.g1]}</span> {R.turnLine(p.name, t.from, t.to, t.g0, t.g1)}
                      </span>
                    ) : null;
                  })}
                </th>
                {/* V350 (Enrico 10:30): ohne „(1)“ – die Zahl der Rückmeldungen steht schon in der eigenen Spalte */}
                <td>{c.persons.map((p) => p.name).join(', ')}</td>
                <td className="crm__num">{c.items.length}</td>
                <td className="crm__num">
                  <NpsBadge v={c.nps} />
                  {freshOn && c.persons.some((p) => p.id === fresh!.person) && oldNps(c.nps.nps, npsBefore?.customers.get(c.customer) ?? null)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="fbq__hint">{R.noCustomers}</p>
      )}

      <div className="crm__topichead">
        <h3 className="crm__h" title={R.topicsTerm}>{R.topics}</h3>
        <Flash m={topicMsg?.key === 'done' ? null : topicMsg} />
      </div>
      <p className="fbq__hint crm__term">{R.topicsTerm}</p>
      {!rows.length && <p className="fbq__hint">{R.topicNone}</p>}
      {rows.length > 0 && (
        <div className="crm__eval">
        <section className="crm__evalbox crm__evalbox--rank" aria-label={R.evalRank}>
        <StepHead n={1} name={R.evalRank} to={R.evalRankTo} />
        <ol className="crm__ranks">
          {shown.map((r) => (
            <li key={r.topic.id} className={`crm__rank${cmp === r.topic.id ? ' is-open' : ''}${freshOn && fresh!.topic === r.topic.id ? ' is-fresh' : ''}${r.topic.done ? ' is-done' : ''}`}>
              <div className="crm__rankrow">
                <span className="crm__pos" aria-hidden="true">{r.rank}.</span>
                <span className="crm__move" aria-label={r.move > 0 ? R.moveUpSr(r.move) : r.move < 0 ? R.moveDownSr(-r.move) : undefined}>
                  {r.move > 0 ? <span className="is-up">{R.moveUp(r.move)}</span> : r.move < 0 ? <span className="is-down">{R.moveDown(-r.move)}</span> : r.was === undefined && rows.some((x) => x.was) ? <span>{R.moveNew}</span> : null}
                </span>
                <span className="crm__tname">
                  {r.topic.name}
                  {freshOn && fresh!.topic === r.topic.id && <span className="crm__freshtag">{R.freshTag}</span>}
                  {r.topic.done && <span className="crm__donetag">{R.topicDoneTag}</span>}
                </span>
                {/* V348 (Enrico 08:50): klein und grau, wer zu diesem Thema Feedback gegeben hat (Kunden, ohne Doppelte) */}
                {r.items.length > 0 && (
                  <span className="crm__givers">
                    {[...new Set(r.items.map((f) => Crm.customerOf(ws, f)).filter((c): c is string => !!c))].join(' · ')}
                  </span>
                )}
                <span className="crm__meta">
                  {/* V348: Anzahl steht im Scoring – hier nur Punkte und NPS, damit die Zeile bei 150 % einzeilig bleibt */}
                  {R.colPoints} {r.points} · NPS <NpsBadge v={r.nps} />
                  {r.missing ? <span className="crm__missing"> · {R.missing(r.missing)}</span> : null}
                </span>
                <button type="button" data-cmp-open={r.topic.id} aria-expanded={cmp === r.topic.id} title={R.compareTip} onClick={() => openCompare(r.topic.id)}>
                  {R.compare}
                </button>
                <button type="button" className="crm__x" title={R.topicRemove} aria-label={`${R.topicRemove}: ${r.topic.name}`} onClick={() => removeTopic(r.topic)}>
                  ×
                </button>
              </div>
              {cmp === r.topic.id && <Compare ws={ws} id={r.topic.id} crm={crm} onClose={() => closeCompare(r.topic.id)} />}
            </li>
          ))}
        </ol>
        </section>
        <ScoreTable rows={scores} fresh={freshOn ? fresh!.topic : ''} before={freshOn ? before : null} />
        <Matrix rows={scores} fresh={freshOn ? fresh!.topic : ''} before={freshOn ? before : null} hintId={doHintId} onDo={(id) => { const t = Crm.topicById(ws, id); if (t) doTopic(t); }} msg={topicMsg?.key === 'done' ? topicMsg : null} />
        </div>
      )}
      <form
        className="crm__add"
        onSubmit={(e) => {
          e.preventDefault();
          addTopic();
        }}
      >
        <label>
          <span className="fbq__label">{R.topicAdd}</span>
          <input type="text" value={newName} maxLength={Crm.TOPIC_NAME_MAX} placeholder={R.topicAddPh} onChange={(e) => setNewName(e.target.value)} />
        </label>
        <button type="submit" disabled={!newName.trim()}>
          {R.topicAddBtn}
        </button>
      </form>

      <h3 className="crm__h" title={R.loopsTerm} ref={loopsHead} tabIndex={-1}>
        {R.loops}
      </h3>
      <Flash m={loopMsg} focus />
      {shownLoops.length ? (
        <ul className="crm__loops">
          {shownLoops.map((f) => f.reply ? (
            <li key={f.id} className="crm__loop is-waiting">
              <div className="crm__loophead">
                {(() => { const lab = Crm.caseLabel(ws, f); return lab ? <span className="crm__case">{R.caseCode(lab.code, lab.round)}</span> : null; })()}
                <span className="crm__tname">{f.title}</span>
                <span className="crm__sub">{R.loopWaitingState}</span>
              </div>
            </li>
          ) : (
            <LoopItem
              key={f.id}
              ws={ws}
              f={f}
              fresh={freshOn && fresh!.id === f.id}
              crm={crm}
              say={say}
              onOpen={props.onOpen}
              onReplied={(state) => replied(f, state)}
            />
          ))}
        </ul>
      ) : (
        <p className="fbq__hint">{loops.length ? R.loopsHidden(loops.length) : R.loopsNone}</p>
      )}
      {shownLoops.length > 0 && hiddenLoops > 0 && <p className="crm__sub">{R.loopsMore(hiddenLoops)}</p>}
      {checked.length > 0 && (
        <>
          <h4 className="crm__h4" title={R.checksTerm}>
            {R.checks}
          </h4>
          <ul className="crm__checks">
            {checked.map((f) => {
              const c = Crm.checkOf(ws, f)!;
              const lab = Crm.caseLabel(ws, f);
              const who = Crm.personOf(ws, f.from);
              const cust = Crm.customerOf(ws, f);
              return (
                <li key={f.id} className={`crm__check is-${c}${freshOn && Crm.caseChain(ws, f).some((g) => g.id === fresh!.id) ? ' is-fresh' : ''}`}>
                  {freshOn && Crm.caseChain(ws, f).some((g) => g.id === fresh!.id) && <span className="crm__freshtag">{R.freshTag}</span>}
                  {lab && <span className="crm__case">{R.caseCode(lab.code, lab.round)}</span>}
                  {who && <span className="crm__sub">{cust && cust !== who.name ? `${who.name} · ${cust}` : who.name}</span>}
                  <span className="crm__checkstate">{R.checkState[c]}</span>
                </li>
              );
            })}
          </ul>
          {checkedAll.length > checked.length && <p className="crm__sub">{R.checksMore(checkedAll.length - checked.length)}</p>}
          <p className="crm__sub">{R.checksTerm}</p>
        </>
      )}
      {guest && <GuestView ws={ws} dispatch={dispatch} onClose={closeGuest} onSent={onSent} />}
    </section>
  );
}

function Compare(props: { ws: Workspace; id: string; crm: (o: Crm.CrmOp) => void; onClose: () => void }) {
  const { ws, id } = props;
  const me = Crm.topicById(ws, id)!;
  // Reihenfolge bleibt während der Runde stehen (Rang vom Rundenbeginn) – sonst springen die Zeilen beim Entscheiden weg
  const list = Crm.topicsOf(ws);
  const others = list.filter((t) => t.id !== id).sort((a, b) => (a.was ?? 999) - (b.was ?? 999) || list.indexOf(a) - list.indexOf(b));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, []);
  return (
    <div className="crm__cmp" ref={box} role="group" aria-label={R.compareHead(me.name)} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), props.onClose())}>
      <p className="fbq__label">{R.compareHead(me.name)}</p>
      {others.map((o) => {
        const v = Crm.pairOf(ws, id, o.id);
        const name = `crm-${id}-${o.id}`;
        const opt = (score: 0 | 1 | 2, text: string) => (
          <label className={`crm__opt${v === score ? ' is-on' : ''}`}>
            <input type="radio" name={name} checked={v === score} onChange={() => props.crm({ op: 'pair', a: id, b: o.id, score })} /> {text}
          </label>
        );
        return (
          <fieldset key={o.id} className="crm__pair">
            <legend className="sr-only">{R.compareRow(me.name, o.name)}</legend>
            {opt(2, R.more(me.name))}
            {opt(1, R.same)}
            {opt(0, R.more(o.name))}
          </fieldset>
        );
      })}
      <button type="button" onClick={props.onClose}>
        {R.compareClose}
      </button>
    </div>
  );
}

/** V348 (Enrico 07:40, Folie 7): Schritt-Kopf wie im Schema „Paarvergleich → Scoring → Eisenhower“ – rote Ziffer, Name, Ergebnis. */
function StepHead(props: { n: number; name: string; to: string }) {
  return (
    <h4 className="crm__evalh crm__stephead">
      <span className="crm__stepnum" aria-hidden="true">{props.n}</span>
      <span className="crm__stepname">{props.name}</span>
      <span className="crm__stepto">{props.to}</span>
    </h4>
  );
}

/** V348: Scoring-Tabelle – Punkte je Kriterium, Score, Rang nach Score; das Thema der neuen Rückmeldung zeigt „vorher“. */
function ScoreTable(props: { rows: Sc.ScoreRow[]; fresh: string; before: Map<string, Sc.ScoreRow> | null }) {
  const { rows } = props;
  const top = rows.find((r) => !r.done);
  return (
    <section className="crm__evalbox crm__evalbox--score" aria-label={R.evalScore}>
      <StepHead n={2} name={R.evalScore} to={R.evalScoreTo} />
      <table className="crm__score">
        <thead>
          <tr>
            <th scope="col" className="crm__num">#</th>
            <th scope="col">{R.colTopic}</th>
            <th scope="col" className="crm__num" title={R.scCountTip}>{R.colScCount}<span className="crm__w">{R.wCount}</span></th>
            <th scope="col" className="crm__num" title={R.scValueTip}>{R.colScValue}<span className="crm__w">{R.wValue}</span></th>
            <th scope="col" className="crm__num" title={R.scNpsTip}>{R.colScNps}<span className="crm__w">{R.wNps}</span></th>
            <th scope="col" className="crm__num" title={R.scEffortTip}>{R.colScEffort}<span className="crm__w">{R.wEffort}</span></th>
            <th scope="col" className="crm__num">{R.colScore}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const isNew = props.fresh === r.id;
            const b = isNew ? props.before?.get(r.id) : undefined;
            const cell = (v: number, old?: number) => (
              <td className={`crm__num${b && old !== undefined && old !== v ? ' is-changed' : ''}`}>
                {/* V350 (Enrico 10:09): alter Wert als „2 → 3“ statt klein durchgestrichen (sah aus wie ein Sonderzeichen) */}
                {b && old !== undefined && old !== v && <span className="crm__from">{old} →</span>}
                {v}
              </td>
            );
            return (
              <tr key={r.id} className={`${isNew ? 'is-fresh' : ''}${r.done ? ' is-done' : ''}` || undefined}>
                <td className="crm__num">{r.done ? '–' : `${r.rank}.`}</td>
                <th scope="row">
                  {r.name}
                  {isNew && <span className="crm__freshtag">{R.freshTag}</span>}
                  {r.done && <span className="crm__donetag">{R.topicDoneTag}</span>}
                </th>
                {cell(r.pCount, b?.pCount)}
                {cell(r.pValue, b?.pValue)}
                {cell(r.pNps, b?.pNps)}
                {cell(r.pEffort, b?.pEffort)}
                <td className={`crm__num crm__scoreval${b && b.score10 !== r.score10 ? ' is-changed' : ''}`}>
                  {b && b.score10 !== r.score10 && <span className="crm__from">{Sc.tenths(b.score10)} →</span>}
                  {Sc.tenths(r.score10)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {top && <p className="crm__sub crm__calc">{R.scoreCalc(top.name, Sc.calcText(top))}</p>}
    </section>
  );
}

/** V348: Eisenhower aus den Teil-Scores (dringend = Ø Anzahl + NPS-Wirkung, wichtig = Ø Kundenwert + Aufwand, hoch ab 3,0). */
function Matrix(props: { rows: Sc.ScoreRow[]; fresh: string; before: Map<string, Sc.ScoreRow> | null; hintId: string; onDo: (id: string) => void; msg: { text: string; undo?: () => void } | null }) {
  const e = Sc.scoreMatrix(props.rows);
  return (
    <section className="crm__evalbox crm__evalbox--matrix" aria-label={R.evalMatrix}>
      <StepHead n={3} name={R.evalMatrix} to={R.evalMatrixTo} />
      {/* V348 (Bestellung P02 07:40/07:46): beide Achsen beschriftet – waagerecht dringend | nicht dringend,
          senkrecht wichtig | nicht wichtig; Themen untereinander mit Aufzählungspunkt, nach Score sortiert */}
      <div className="crm__mx">
        <span className="crm__ax crm__ax--corner" aria-hidden="true" />
        <span className="crm__ax crm__ax--top">{R.axUrgent}</span>
        <span className="crm__ax crm__ax--top">{R.axNotUrgent}</span>
        <span className="crm__ax crm__ax--side crm__ax--r1">{R.axImportant}</span>
        <span className="crm__ax crm__ax--side crm__ax--r2">{R.axNotImportant}</span>
      <div className="crm__matrix">
        {(['do', 'plan', 'delegate', 'drop'] as const).map((q) => (
          <section key={q} className={`crm__quad is-${q}`} aria-label={R.quad[q]}>
            {/* Achsen sind beschriftet – im Feld reicht der Name (Sofort, Planen …), die Klammer steht im aria-label */}
            <h4>{R.quad[q].split(' (')[0]}</h4>
            {e[q].length ? (
              <ol>
                {e[q].map((r) => {
                  const isNew = props.fresh === r.id;
                  const b = isNew ? props.before?.get(r.id) : undefined;
                  return (
                    <li key={r.id} className={isNew ? 'is-fresh' : undefined} title={R.quadParts(Sc.tenths(r.urgent10), Sc.tenths(r.important10))}>
                      {r.name}
                      {isNew && <span className="crm__freshtag">{R.freshTag}</span>}
                      {b && b.quad !== r.quad && <span className="crm__wasq">{R.quadBefore(R.quad[b.quad].split(' ')[0])}</span>}
                      {/* V350 (Enrico 10:15): sichtbar machen, warum das Thema in diesem Feld steht */}
                      {isNew && (
                        <span className="crm__why">
                          <span>{R.whyUrgent(Sc.tenths(r.urgent10), r.pCount, r.pNps)}</span>
                          <span>{R.whyImportant(Sc.tenths(r.important10), r.pValue, r.pEffort)}</span>
                        </span>
                      )}
                      {/* V350 (Enrico 10:49): „Umsetzen“ an jedem Thema der Matrix – „Sofort“ zuerst, die anderen bei Bedarf */}
                      {!r.done && (
                        <span className="crm__hintwrap crm__dowrap">
                          {props.hintId === r.id && <em className="crm__hint" aria-hidden="true">{R.hintClick}</em>}
                          <button type="button" className={`crm__dobtn${props.hintId === r.id ? ' is-hint' : ''}`} title={R.topicDoTip} onClick={() => props.onDo(r.id)}>
                            {R.topicDo}
                          </button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="fbq__hint">{R.quadEmpty}</p>
            )}
          </section>
        ))}
      </div>
      </div>
      <Flash m={props.msg} />
      {props.rows.some((r) => r.done) && (
        <p className="crm__mxdone">
          <span className="crm__donetag">{R.doneHead}</span>{' '}
          {props.rows
            .filter((r) => r.done)
            .map((r) => r.name)
            .join(' · ')}
          <span className="crm__sub"> – {R.doneHint}</span>
        </p>
      )}
      <p className="crm__sub crm__calc">{R.matrixRule}</p>
    </section>
  );
}

function LoopItem(props: { ws: Workspace; f: Feedback; fresh?: boolean; crm: (o: Crm.CrmOp) => void; say: (t: string) => void; onOpen: (id: string) => void; onReplied: (state: Feedback['state']) => void }) {
  const { f } = props;
  // V349 (Bestellung P02 09:10): im Demo ist die Antwort an die Kundin vorbereitet – nur noch „Zurückmelden“ klicken
  // V350: erst nach „Umsetzen“ – die Antwort sagt, was umgesetzt wurde
  const prepared = DEMO && f.from === DEMO_GUEST && !!Crm.topicById(props.ws, f.topic)?.done;
  const [text, setText] = useState(prepared ? DEMO_GUEST_REPLY : '');
  useEffect(() => {
    if (prepared) setText((t) => t || DEMO_GUEST_REPLY);
  }, [prepared]);
  const lab = Crm.caseLabel(props.ws, f);
  const [miss, setMiss] = useState(false);
  const who = Crm.personOf(props.ws, f.from);
  const cust = Crm.customerOf(props.ws, f);
  const send = () => {
    if (!text.trim()) return (setMiss(true), props.say(R.replyMiss));
    const state = f.state;
    props.crm({ op: 'reply', id: f.id, text });
    props.onReplied(state);
    props.say(R.replied);
  };
  return (
    <li className={`crm__loop${props.fresh ? ' is-fresh' : ''}`}>
      <div className="crm__loophead">
        {/* V350 (Enrico 10:05): die neue Schleife trägt „neu“ wie alle Stellen, die die neue Rückmeldung verändert */}
        {props.fresh && <span className="crm__freshtag">{R.freshTag}</span>}
        <span className="crm__state">{Fb.FILE_LABELS.state[f.state]}</span>
        {lab && <span className="crm__case">{R.caseCode(lab.code, lab.round)}</span>}
        <span className="crm__tname">{f.title}</span>
        {who && <span className="crm__sub">{cust && cust !== who.name ? `${who.name} · ${cust}` : who.name}</span>}
        <button type="button" onClick={() => props.onOpen(f.id)}>
          {R.open}
        </button>
      </div>
      <label className="crm__reply">
        <span className="sr-only">{R.replyLabel(f.title)}</span>
        <textarea rows={2} value={text} placeholder={R.replyPh} aria-invalid={miss || undefined} onChange={(e) => (setText(e.target.value), setMiss(false))} onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && (e.preventDefault(), send())} />
      </label>
      <span className="crm__hintwrap">
        {prepared && <em className="crm__hint" aria-hidden="true">{R.hintClick}</em>}
        <button type="button" className={`crm__replybtn${prepared ? ' is-hint' : ''}`} onClick={send}>
          {R.reply}
        </button>
      </span>
      {miss && <span className="crm__flash" role="alert">{R.replyMiss}</span>}
    </li>
  );
}

/** Felder „Kunde“ in der Karte einer Meldung: Von, Empfehlung 0–10, Thema, Rückmeldung an den Geber. */
export function CrmFields(props: { ws: Workspace; dispatch: Dispatch<Action>; f: Feedback; say?: (t: string) => void }) {
  const { ws, f } = props;
  const crm = (o: Crm.CrmOp) => props.dispatch({ type: 'crm', o, at: at() });
  const persons = (ws.persons ?? []).filter((p) => p.kind === 'person' || p.kind === 'role');
  const [text, setText] = useState('');
  const [msg, setMsg] = useFlash();
  // V336: dieselbe Regel wie in der CRM-Sicht – nicht mehr an „Bearbeitung“ gebunden
  const canReply = Crm.canReply(f);
  const send = () => {
    if (!text.trim()) return setMsg({ key: 'miss', text: R.replyMiss });
    const before = { state: f.state, reply: f.reply };
    crm({ op: 'reply', id: f.id, text });
    setText('');
    setMsg({ key: 'ok', text: R.replied, undo: () => (crm({ op: 'unreply', id: f.id, state: before.state, ...(before.reply ? { reply: before.reply } : {}) }), setMsg(null)) });
    props.say?.(R.replied);
  };
  return (
    <fieldset className="fbc__crm">
      <legend className="fbq__label">{R.cardGroup}</legend>
      <label title={R.fromHint}>
        <span className="fbq__label">{R.from}</span>
        <select value={f.from ?? ''} onChange={(e) => crm({ op: 'from', id: f.id, person: e.target.value || null })}>
          <option value="">{R.fromNone}</option>
          {persons.map((p) => (
            <option key={p.id} value={p.id}>
              {p.customer ? `${p.name} · ${p.customer}` : p.name}
            </option>
          ))}
        </select>
      </label>
      <label title={R.npsHint}>
        <span className="fbq__label">{R.nps}</span>
        <select value={f.nps ?? ''} onChange={(e) => crm({ op: 'nps', id: f.id, value: e.target.value === '' ? null : Number(e.target.value) })}>
          <option value="">{R.npsNoneOpt}</option>
          {Array.from({ length: 11 }, (_, i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="fbq__label">{R.topic}</span>
        <select value={f.topic ?? ''} onChange={(e) => crm({ op: 'topic', id: f.id, topic: e.target.value || null })}>
          <option value="">{R.topicNoneOpt}</option>
          {Crm.topicsOf(ws).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      {f.reply && (
        <p className="crm__replied">
          <span className="fbq__label">{R.replyShown(dmy(f.reply.at))}</span> {f.reply.text}
        </p>
      )}
      {canReply && (
        <div className="crm__replyrow">
          <label className="crm__reply">
            <span className="fbq__label">{R.replyLabel(f.title)}</span>
            <textarea rows={2} value={text} placeholder={R.replyPh} onChange={(e) => setText(e.target.value)} />
          </label>
          <button type="button" onClick={send}>
            {R.reply}
          </button>
          <Flash m={msg} />
        </div>
      )}
    </fieldset>
  );
}

/** Kundenansicht „Feedback geben“: große Schrift, nur Thema, 0–10, Text, Senden – sonst nichts von E-Sources. */
export function GuestView(props: { ws: Workspace; dispatch: Dispatch<Action>; onClose: () => void; onSent?: (f: { id: string; person: string; topic: string }) => void }) {
  const { ws } = props;
  const persons = (ws.persons ?? []).filter((p) => !p.me && (p.kind === 'person' || p.kind === 'role'));
  const [as, setAs] = useState(() => (persons.some((p) => p.id === DEMO_GUEST) ? DEMO_GUEST : persons[0]?.id ?? ''));
  // V348 (Enrico 08:09): im Demo-Bereich ist die Karte der Dozentin schon ausgefüllt (Thema + Text) – im Live-Teil
  // wird nur noch der NPS gewählt; die 3 ist markiert („Hier klicken“), danach zeigt ein Pfeil auf „Senden“.
  const card = DEMO && as === DEMO_GUEST;
  // V349 (Bestellung P02 09:10): Hat die Kundin auf ihre letzte Rückmeldung eine Antwort bekommen, steht sie oben
  // („Antwort von ESources“) und darunter ist ihr zweites Feedback vorbereitet (markiert: die 9)
  const guestLast = Fb.feedbackOf(ws)
    .filter((f) => f.from === as)
    .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
    .pop();
  const answer = guestLast?.reply ?? null;
  const [second] = useState(() => DEMO && persons.some((p) => p.id === DEMO_GUEST) && Fb.feedbackOf(ws).filter((f) => f.from === DEMO_GUEST).sort((a, b) => a.at.localeCompare(b.at)).pop()?.reply !== undefined);
  const cardNow = second ? DEMO_GUEST_CARD2 : DEMO_GUEST_CARD;
  const [topic, setTopic] = useState(() => (DEMO && persons.some((p) => p.id === DEMO_GUEST) && Crm.topicById(ws, cardNow.topic) ? cardNow.topic : ''));
  const [nps, setNps] = useState<number | null>(null);
  // V350 (Enrico 10:21): Der vorbereitete Text erscheint, als würde Frau K. ihn gerade eintippen; erst danach steht die
  // Bewertung darunter mit „Hier klicken“. Mit reduzierter Bewegung (Systemeinstellung) steht der Text sofort da.
  const [typing, setTyping] = useState(() => DEMO && persons.some((p) => p.id === DEMO_GUEST) && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [text, setText] = useState(() => (DEMO && persons.some((p) => p.id === DEMO_GUEST) && !typing ? cardNow.text : ''));
  useEffect(() => {
    if (!typing) return;
    // Enrico 10:23 „zu schnell“: wie echtes Tippen – etwa 70 ms je Zeichen, kurze Pause nach Satzzeichen
    let i = 0;
    let t = 0;
    const step = () => {
      i += 1;
      setText(cardNow.text.slice(0, i));
      if (i >= cardNow.text.length) return setTyping(false);
      t = window.setTimeout(step, /[.,!?–]/.test(cardNow.text[i - 1]) ? 320 : 70);
    };
    t = window.setTimeout(step, 400);
    return () => window.clearTimeout(t);
  }, [typing, cardNow.text]);
  const skipTyping = () => typing && (setText(cardNow.text), setTyping(false));
  const [miss, setMiss] = useState(false);
  const [thanks, setThanks] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const who = persons.find((p) => p.id === as);
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    // V350 (Enrico 10:32): in der Präsentation bleibt der Dank stehen, bis man ihn schließt – Zeit zum Erzählen
    if (!thanks || DEMO) return;
    const t = window.setTimeout(props.onClose, MSG_MS);
    return () => window.clearTimeout(t);
  }, [thanks, props.onClose]);
  const send = () => {
    if (nps === null || !text.trim()) return setMiss(true);
    const id = newId();
    const now = at();
    const title = text.trim().replace(/\s+/g, ' ').slice(0, Fb.TITLE_MAX);
    props.dispatch({ type: 'fbAdd', id, at: now, v: { kind: 'wish', title, what: text.trim() } });
    if (as) props.dispatch({ type: 'crm', o: { op: 'from', id, person: as }, at: now });
    props.dispatch({ type: 'crm', o: { op: 'nps', id, value: nps }, at: now });
    if (topic) props.dispatch({ type: 'crm', o: { op: 'topic', id, topic }, at: now });
    // V350 (Enrico 11:05): mit dem zweiten Feedback der Kundin kommen die Nachbefragungen der anderen Geber zum Thema an
    if (DEMO && second && as === DEMO_GUEST)
      for (const r of DEMO_RESURVEY_END) {
        const rid = newId();
        props.dispatch({ type: 'fbAdd', id: rid, at: now, v: { kind: 'wish', title: r.text, what: r.text } });
        props.dispatch({ type: 'crm', o: { op: 'from', id: rid, person: r.from }, at: now });
        props.dispatch({ type: 'crm', o: { op: 'nps', id: rid, value: r.nps }, at: now });
        props.dispatch({ type: 'crm', o: { op: 'topic', id: rid, topic: r.topic }, at: now });
      }
    props.onSent?.({ id, person: as, topic });
    setThanks(true);
  };
  return (
    // V350 (Enrico 10:39): die Kundenansicht bleibt neutral – die Ampel ist intern
    <dialog ref={dlg} className="guest" aria-labelledby="guest-title" onCancel={(e) => (e.preventDefault(), props.onClose())} onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), props.onClose())}>
      <button type="button" className="guest__x" aria-label={R.guestClose} title={R.guestClose} onClick={props.onClose}>
        ×
      </button>
      {thanks ? (
        <div className="guest__thanksbox">
          <p className="guest__thanks" role="status">
            {R.guestThanks}
          </p>
          {DEMO && (
            <span className="crm__hintwrap guest__back">
              <em className="crm__hint" aria-hidden="true">{R.hintClick}</em>
              <button type="button" className="crm__dobtn is-hint" autoFocus onClick={props.onClose}>
                {R.guestBack}
              </button>
            </span>
          )}
        </div>
      ) : (
        <form
          className="guest__form"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          {/* V350 (Enrico 10:26): klar machen, dass die Kundin nur dieses Formular sieht – nicht das CRM dahinter */}
          {DEMO && (
            <p className="guest__view">
              <strong>{R.guestViewHead(who?.name ?? '')}</strong> {R.guestViewNote}
            </p>
          )}
          <h2 id="guest-title">{R.guestTitle}</h2>
          {answer && (
            <div className="guest__answer" role="note">
              <span className="guest__answerhead">
                {/* V349 (P03 09:25 Frage 4): Briefsymbol + Datum – Frau K. hat die Antwort empfangen */}
                <span className="guest__mail" aria-hidden="true">✉</span> {R.guestAnswerHead} · {R.guestAnswerAt(dmy(answer.at))}
              </span>
              <p>{answer.text}</p>
            </div>
          )}
          <label className="guest__as">
            <span>{R.guestAs}</span>
            <select value={as} onChange={(e) => setAs(e.target.value)}>
              {persons.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.customer ? `${p.name} · ${p.customer}` : p.name}
                </option>
              ))}
            </select>
          </label>
          {who?.customer && <p className="guest__for">{R.guestFor(who.customer)}{DEMO && !DEMO_REAL.has(who.customer) ? ` · ${FICTIVE}` : ''}</p>}
          <label className="guest__field">
            <span>{R.guestTopic}</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">{R.guestTopicNone}</option>
              {Crm.topicsOf(ws).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="guest__field">
            <span>{R.guestText}</span>
            {typing && (
              <span className="guest__typing" role="status">
                {R.guestTyping(who?.name ?? '')}
              </span>
            )}
            <textarea rows={4} value={text} readOnly={typing} onPointerDown={skipTyping} onKeyDown={skipTyping} onChange={(e) => (setText(e.target.value), setMiss(false))} />
          </label>
          {!typing && (
            <fieldset className="guest__nps">
              <legend>{R.guestNps}</legend>
              <div className="guest__scale">
                {Array.from({ length: 11 }, (_, i) => (
                  <label key={i} className={`${nps === i ? 'is-on' : ''}${card && nps === null && i === cardNow.nps ? ' is-hint' : ''}`}>
                    <input type="radio" name="guest-nps" checked={nps === i} onChange={() => (setNps(i), setMiss(false))} />
                    <span>{i}</span>
                    {card && nps === null && i === cardNow.nps && (
                      <em className="guest__hint" aria-hidden="true">
                        {R.guestHintClick}
                      </em>
                    )}
                  </label>
                ))}
              </div>
              <div className="guest__ends">
                <span>{R.guestNpsLow}</span>
                <span>{R.guestNpsHigh}</span>
              </div>
            </fieldset>
          )}
          {/* V350 (Enrico 09:49): Hinweis rechts vom Knopf – „Senden“ springt nicht mehr */}
          <div className="guest__sendrow">
            <button type="submit" className={`guest__send${card && nps !== null ? ' is-hint' : ''}`}>
              {R.guestSend}
            </button>
            {/* V350 (Enrico 10:28): Hinweis „bitte Zahl wählen …“ steht neben dem Knopf – der Knopf rutscht nicht weg */}
            {miss && (
              <span className="guest__miss" role="alert">
                {R.guestMiss}
              </span>
            )}
            {card && nps !== null && !miss && (
              <span className="guest__arrow" aria-hidden="true">
                {R.guestHintSend}
              </span>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}

/** Leiste des Demo-Bereichs: Kennzeichnung, „Demo zurücksetzen“ (mit Rückgängig am Ort), zurück zu den echten Daten. */
export function DemoBar(props: {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  /** V337 (Doc P-02 Q3): Wechsel zwischen Präsentation (nur CRM-Sicht) und ganzer Anwendung */
  praes?: { full: boolean; onToggle: () => void };
}) {
  const [msg, setMsg] = useFlash();
  if (!DEMO) return null;
  const reset = () => {
    const before = props.ws;
    props.dispatch({ type: 'replace', ws: crmDemoWorkspace() });
    setMsg({ key: 'reset', text: R.demoResetDone, undo: () => (props.dispatch({ type: 'replace', ws: before }), setMsg(null)) });
  };
  return (
    <div className="demobar" role="region" aria-label={R.demoBar}>
      <strong>{R.demoBar}</strong>
      {/* V339 (Präsentation): kürzt sich, wenn eine Meldung Platz braucht – die Leiste bricht nicht um */}
      <span className="demobar__note" title={R.demoNote}>{R.demoNote}</span>
      <button type="button" title={R.demoResetTip} onClick={reset}>
        {R.demoReset}
      </button>
      {/* V348 (Enrico 17:40): Erklär-Modus wie in der Tour – Bereich anklicken, er wird erklärt */}
      <button type="button" className="demobar__explain" title={R.demoExplainTip} onClick={() => window.setTimeout(() => toggleExplain(true), 0)}>
        {R.demoExplain}
      </button>
      <Flash m={msg} />
      {props.praes && (
        <button type="button" className="demobar__link" data-praes-toggle title={props.praes.full ? R.praesBackTip : R.praesFullTip} onClick={props.praes.onToggle}>
          {props.praes.full ? R.praesBack : R.praesFull}
        </button>
      )}
      {/* V348 (Enrico 18:09): „Zu meinen Daten“ entfällt in der Präsentationsfassung – am fremden Rechner und für
          Teilnehmende, die den Link bekommen, gibt es hier nur das Beispiel-CRM. Außerhalb der Präsentation bleibt der Link. */}
      {!PRAES_FROZEN && <a href={realUrl(window.location.href)}>{R.demoLeave}</a>}
    </div>
  );
}
