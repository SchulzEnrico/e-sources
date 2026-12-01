/**
 * V187 (Doc „V187 – Zeiteinträge, Stundenzettel und Aktuelle Arbeit“, Option B mit S und L):
 * - `TimeLogBox`: Zeiteinträge einer Karte unter „Aufwand – Ist“ (Z2, Z3, Z9) – eingeklappt mit Anzahl.
 * - `EstimateBox`: Erfahrungswert aus abgeschlossenen Projekten mit Faktor (Z18, Z19, Z23).
 * - `Timesheet`: Stundenzettel je Person und Woche (Z5–Z7, Z12), Zellen tippbar.
 * - `ClockButton`: Stechuhr in der Kopfleiste (Z10, Z11, Z20–Z22), auf Touch-Geräten mit großen Knöpfen.
 * - `DevTable`: Auswertung Plan gegen Ist oben in Formular 14 „Lessons Learned“ (Z15–Z17).
 * Meldungen stehen immer am Ort des Geschehens.
 */
import { uiLocale } from '../workspace/lang';
import { type CSSProperties, type Dispatch, type KeyboardEvent, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Action } from '../workspace/useWorkspace';
import type { Note, StampKind, TimeEntry, Workspace } from '../workspace/types';
import * as TS from '../workspace/timeSheet';
import { logOf } from '../workspace/focusTimer';
import * as Ps from '../workspace/persons';
import { newId } from '../workspace/workspace';
import { noticeLater } from '../workspace/flash';
import { FOCUS_TIMER_TEXT, TIME_TEXT as T } from '../workspace/terms';
import { shareOrDownload } from '../workspace/fileOut';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { ruleOn } from '../workspace/rules';

type Say = { text: string; undo?: () => void; act?: { label: string; run: () => void } } | null;

function useSay() {
  const [msg, setMsg] = useState<Say>(null);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const say = (m: Say) => {
    window.clearTimeout(t.current);
    setMsg(m);
    if (m) t.current = noticeLater(() => setMsg(null), m.undo || m.act ? 4 : 2);
  };
  return [msg, say] as const;
}
function SayLine({ msg, onDone }: { msg: Say; onDone: () => void }) {
  if (!msg) return null;
  return (
    <p className="tsh__msg" role="status">
      {msg.text}
      {msg.undo && (
        <button type="button" onClick={() => (msg.undo!(), onDone())}>
          {T.undo}
        </button>
      )}
      {msg.act && (
        <button type="button" onClick={() => (msg.act!.run(), onDone())}>
          {msg.act.label}
        </button>
      )}
    </p>
  );
}

const fmtDay = (d: string) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.` : '');
const people = (ws: Workspace) => Ps.personList(ws).filter((p) => p.kind === 'person');
const nameOf = (ws: Workspace, id: string) => (id === Ps.meId(ws) ? Ps.meOf(ws).name : Ps.personsOf(ws).find((p) => p.id === id)?.name ?? '?');

// ------------------------------------------------------------------ Einträge einer Karte

export function TimeLogBox({ ws, note, dispatch }: { ws: Workspace; note: Note; dispatch: Dispatch<Action> }) {
  const log = logOf(note);
  const [msg, say] = useSay();
  const [open, setOpen] = useState(false);
  if (!log.length && !open) {
    return (
      <p className="tsh__log tsh__log--empty">
        <button type="button" className="help__run" title={T.addTip} onClick={() => (setOpen(true), add())}>
          <Icon name="plus" size={12} /> {T.add}
        </button>
      </p>
    );
  }
  function add() {
    dispatch({ type: 'timeLog', id: note.id, op: { k: 'add', e: { day: TS.dayOf(Date.now()), min: 15, src: 'hand' } }, now: Date.now() });
  }
  const me = Ps.meId(ws);
  const edit = (i: number, e: TimeEntry) => dispatch({ type: 'timeLog', id: note.id, op: { k: 'edit', i, e }, now: Date.now() });
  return (
    <details className="tsh__log" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary title={T.entriesTip}>
        {T.entries(log.length)} · {T.sum(TS.hm(log.reduce((s, e) => s + e.min, 0)))}
      </summary>
      <table className="tsh__tbl">
        <thead>
          <tr>
            <th scope="col">{T.day}</th>
            <th scope="col">{T.minutes}</th>
            <th scope="col">{T.person}</th>
            <th scope="col">{T.source}</th>
            <th scope="col"><span className="sr-only">{T.remove('')}</span></th>
          </tr>
        </thead>
        <tbody>
          {log.map((e, i) => (
            <tr key={`${i}-${e.day}-${e.min}`}>
              <td>
                {e.day ? (
                  <input type="date" aria-label={T.day} value={e.day} onChange={(ev) => ev.target.value && edit(i, { ...e, day: ev.target.value })} />
                ) : (
                  <span title={T.earlierTip}>{T.earlier}</span>
                )}
              </td>
              <td>
                <input
                  type="number"
                  aria-label={T.minutes}
                  defaultValue={e.min}
                  step={5}
                  onBlur={(ev) => Number(ev.target.value) !== e.min && edit(i, { ...e, min: Number(ev.target.value) })}
                  onKeyDown={(ev) => ev.key === 'Enter' && (ev.currentTarget as HTMLInputElement).blur()}
                />
              </td>
              <td>
                <select aria-label={T.person} value={TS.entryPerson(ws, e)} onChange={(ev) => edit(i, { ...e, person: ev.target.value === me ? undefined : ev.target.value })}>
                  {people(ws).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </td>
              <td>{e.src === 'timer' ? T.srcTimer : T.srcHand}</td>
              <td>
                <button
                  type="button"
                  className="tsh__x"
                  aria-label={T.remove(fmtDay(e.day) || T.earlier)}
                  title={T.remove(fmtDay(e.day) || T.earlier)}
                  onClick={() => {
                    dispatch({ type: 'timeLog', id: note.id, op: { k: 'remove', i }, now: Date.now() });
                    say({ text: T.removed(TS.hm(e.min)), undo: () => (dispatch({ type: 'timeLog', id: note.id, op: { k: 'restore', i, e }, now: Date.now() }), say({ text: T.restored })) });
                  }}
                >
                  <Icon name="trash" size={12} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tsh__row">
        <button type="button" className="help__run" title={T.addTip} onClick={add}>
          <Icon name="plus" size={12} /> {T.add}
        </button>
      </p>
      <SayLine msg={msg} onDone={() => say(null)} />
    </details>
  );
}

// ------------------------------------------------------------------ Erfahrungswert

export function EstimateBox({ ws, note, dispatch }: { ws: Workspace; note: Note; dispatch: Dispatch<Action> }) {
  const list = TS.estimatesFor(ws, note.id);
  const [k, setK] = useState(0);
  const [factor, setFactor] = useState('1');
  const [msg, say] = useSay();
  if (!list.length) return msg ? <SayLine msg={msg} onDone={() => say(null)} /> : null;
  const e = list[Math.min(k, list.length - 1)];
  const dev = e.plan ? Math.round(((e.actual - e.plan) / e.plan) * 100) : null;
  const f = Number(factor.replace(',', '.'));
  return (
    <div className="tsh__est" role="group" aria-label={T.est}>
      <p>
        <strong title={T.estTip}>{T.est}:</strong> {T.estLine(TS.fmtH(e.plan), TS.fmtH(e.actual), dev !== null ? ` (${dev > 0 ? '+' : ''}${dev} %)` : '')}{' '}
        <span className="lc__muted">{T.estFrom(e.title, e.projectName, e.why)}</span>
        {list.length > 1 && (
          <select aria-label={T.est} value={k} onChange={(ev) => setK(Number(ev.target.value))}>
            {list.map((x, i) => (
              <option key={x.note} value={i}>
                {x.title} ({x.projectName})
              </option>
            ))}
          </select>
        )}
      </p>
      <p className="tsh__row">
        <label title={T.factorTip}>
          {T.factor} <input type="text" inputMode="decimal" size={4} value={factor} onChange={(ev) => setFactor(ev.target.value)} />
        </label>
        <button
          type="button"
          className="help__run"
          onClick={() => {
            dispatch({ type: 'adoptEstimate', id: note.id, est: e, factor: f > 0 ? f : 1, now: Date.now() });
            say({ text: T.estAdopted(TS.fmtH(Math.round(e.actual * (f > 0 ? f : 1) * 100) / 100)) });
          }}
        >
          {T.estAdopt}
        </button>
      </p>
      <SayLine msg={msg} onDone={() => say(null)} />
    </div>
  );
}

// ------------------------------------------------------------------ Stundenzettel

export function Timesheet({ ws, person, dispatch, project, who }: { ws: Workspace; person: string; dispatch: Dispatch<Action>; project?: string; who?: ReactNode }) {
  const [monday, setMonday] = useState(() => TS.mondayOf(TS.dayOf(Date.now())));
  const s0 = TS.sheetOf(ws, person, monday, { project, now: Date.now() });
  // V195 (Z5): im Projekt nur Karten dieses Projekts – Anwesenheit (Stechuhr) gehört zu keinem Projekt, darum ohne
  const s = project ? { ...s0, present: s0.present.map(() => null), open: s0.open.map(() => null) } : s0;
  const projName = project ? ((ws.projects ?? []).find((x) => x.id === project)?.name ?? '') : '';
  const head = useId();
  const title = (id: string) => (ws.notes ?? []).find((n) => n.id === id);
  const fileName = `Stundenzettel_${nameOf(ws, person).replace(/\W+/g, '_')}${project ? `_${projName.replace(/\W+/g, '_')}` : ''}_KW${TS.isoWeek(monday)}`;
  const toHtml = () => {
    const q = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const h = (m: number) => (m ? TS.hm(m) : '');
    const rows = s.rows.map((r) => `<tr><th>${q(r.title)}</th>${r.min.map((m) => `<td>${h(m)}</td>`).join('')}<td><b>${h(r.total)}</b></td></tr>`).join('');
    return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${q(fileName)}</title><style>body{font:11pt system-ui,sans-serif;margin:16mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px;text-align:right}th:first-child{text-align:left}thead th{background:#eee}</style></head><body><h1>${q(project ? T.projSheet(projName) : T.sheet)} · ${q(nameOf(ws, person))}</h1><p>${q(T.week(TS.isoWeek(monday), fmtDay(s.days[0]), fmtDay(s.days[6])))}</p><table><thead><tr><th>${T.card}</th>${s.days.map((d) => `<th>${fmtDay(d)}</th>`).join('')}<th>${T.total}</th></tr></thead><tbody>${rows}<tr><th>${T.booked}</th>${s.dayTotals.map((m) => `<td><b>${h(m)}</b></td>`).join('')}<td><b>${h(s.total)}</b></td></tr></tbody></table></body></html>`;
  };
  return (
    <section className="tsh" aria-labelledby={head}>
      <h4 id={head} className="tsh__head" title={project ? T.projSheetTip : T.sheetTip}>
        <Icon name="clock" size={14} /> {project ? T.projSheet(projName) : T.sheet}
      </h4>
      {who}
      <p className="tsh__row">
        <button type="button" className="help__run" aria-label={T.prev} title={T.prev} onClick={() => setMonday(TS.addDays(monday, -7))}>
          ‹
        </button>
        <span className="tsh__week">{T.week(TS.isoWeek(monday), fmtDay(s.days[0]), fmtDay(s.days[6]))}</span>
        <button type="button" className="help__run" aria-label={T.next} title={T.next} onClick={() => setMonday(TS.addDays(monday, 7))}>
          ›
        </button>
        <button type="button" className="help__run" onClick={() => setMonday(TS.mondayOf(TS.dayOf(Date.now())))}>
          {T.thisWeek}
        </button>
      </p>
      {s.rows.length || s.present.some((p) => p !== null) ? (
        <div className="tsh__scroll">
          <table className="tsh__tbl tsh__grid">
            <thead>
              <tr>
                <th scope="col">{T.card}</th>
                {s.days.map((d) => (
                  <th scope="col" key={d}>
                    {new Date(`${d}T12:00:00`).toLocaleDateString(uiLocale(), { weekday: 'short' })} {fmtDay(d)}
                  </th>
                ))}
                <th scope="col">{T.total}</th>
              </tr>
            </thead>
            <tbody>
              {s.rows.map((r) => (
                <tr key={r.note}>
                  <th scope="row" title={r.title}>
                    {r.title}
                  </th>
                  {r.min.map((m, k) => (
                    <td key={k}>
                      <input
                        key={`${r.note}-${s.days[k]}-${m}`}
                        type="number"
                        min={0}
                        step={15}
                        aria-label={T.cellSay(r.title, fmtDay(s.days[k]))}
                        defaultValue={m || ''}
                        placeholder="0"
                        onBlur={(ev) => {
                          const v = Math.max(0, Math.round(Number(ev.target.value) || 0));
                          if (v !== m && title(r.note)) dispatch({ type: 'timeLog', id: r.note, op: { k: 'cell', person, day: s.days[k], min: v }, now: Date.now() });
                        }}
                        onKeyDown={(ev) => ev.key === 'Enter' && (ev.currentTarget as HTMLInputElement).blur()}
                      />
                    </td>
                  ))}
                  <td className="tsh__sum">{TS.hm(r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{T.booked}</th>
                {s.dayTotals.map((m, k) => (
                  <td key={k} className="tsh__sum">
                    {m ? TS.hm(m) : ''}
                  </td>
                ))}
                <td className="tsh__sum">{TS.hm(s.total)}</td>
              </tr>
              {s.present.some((p) => p !== null) && (
                <>
                  <tr>
                    <th scope="row">{T.present}</th>
                    {s.present.map((p, k) => (
                      <td key={k}>{p === null ? '' : TS.hm(p)}</td>
                    ))}
                    <td />
                  </tr>
                  <tr>
                    <th scope="row" title={T.openTip}>
                      {T.open}
                    </th>
                    {s.open.map((p, k) => (
                      <td key={k} className={p !== null && p < 0 ? 'is-over' : undefined}>
                        {p === null ? '' : TS.hm(p)}
                      </td>
                    ))}
                    <td />
                  </tr>
                </>
              )}
            </tfoot>
          </table>
        </div>
      ) : (
        <p className="lc__muted">{project ? T.projEmpty(nameOf(ws, person)) : T.empty}</p>
      )}
      <p className="tsh__row">
        <button type="button" className="help__run" onClick={() => void shareOrDownload(new Blob(['﻿' + TS.sheetCsv(ws, s)], { type: 'text/csv' }), `${fileName}.csv`)}>
          {T.csv}
        </button>
        <button
          type="button"
          className="help__run"
          onClick={() => {
            const w = window.open(URL.createObjectURL(new Blob([toHtml()], { type: 'text/html' })), '_blank');
            w?.addEventListener('load', () => w.print());
          }}
        >
          {T.print}
        </button>
      </p>
    </section>
  );
}

/** V195 (Z5): Stundenzettel im Projekt-Cockpit (Ansicht „Ressourcen“) – Rad „Person“, nur Karten dieses Projekts. */
export function ProjectTimesheet({ ws, project, dispatch }: { ws: Workspace; project: string; dispatch: Dispatch<Action> }) {
  const persons = TS.sheetPersons(ws, project);
  const [person, setPerson] = useState(persons[0]);
  const shown = persons.includes(person) ? person : persons[0];
  const who =
    persons.length > 1 ? (
      <p className="tsh__row">
        <ModeWheel label={T.whoLabel} value={shown} options={persons.map((id) => ({ id, name: nameOf(ws, id) }))} onChange={setPerson} />
      </p>
    ) : null;
  return <Timesheet key={`pts-${shown}`} ws={ws} person={shown} dispatch={dispatch} project={project} who={who} />;
}

// ------------------------------------------------------------------ Stechuhr

let openClock: (() => void) | null = null;
/** Alt/⌥+U (App.tsx). */
export const toggleClock = () => openClock?.();

export function ClockButton({ ws, dispatch }: { ws: Workspace; dispatch: Dispatch<Action> }) {
  const me = Ps.meId(ws);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [later, setLater] = useState('');
  const [msg, say] = useSay();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const popId = useId();
  openClock = () => setOpen((o) => !o);
  useEffect(() => () => void (openClock = null), []);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!open) return;
    pop.current?.querySelector<HTMLButtonElement>('button.tsh__big')?.focus();
    // Esc oder ein Klick daneben schließt auch, wenn der Fokus nicht im Fenster steht
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && (setOpen(false), btn.current?.focus());
    const down = (e: PointerEvent) => !pop.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', down);
    return () => (document.removeEventListener('keydown', key), document.removeEventListener('pointerdown', down));
  }, [open]);
  const today = TS.dayOf(now);
  const c = TS.clockDay(ws, me, today);
  const st = TS.clockState(c);
  const pr = c ? TS.presence(c, now) : { work: 0, pause: 0 };
  // V195 (Z21): Hinweis nach ArbZG § 4 als eingebaute Regel – im Cockpit › Regeln abschaltbar
  const hint = ruleOn(ws, 'arbzg') ? TS.arbzgHint(c, now) : null;
  const [at, setAt] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open && !msg) return;
    const place = () => {
      const b = btn.current?.getBoundingClientRect();
      const r = b && b.width > 0 ? b : ((document.querySelector('.toolbar button.tb-clock') ?? document.querySelector('.toolbar .ovf__knob, .toolbar'))?.getBoundingClientRect() ?? null);
      if (!r) return;
      const w = Math.min(340, window.innerWidth - 16);
      setAt({ top: r.bottom + 6, left: Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)), width: w });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, msg]);
  const stamp = (kind: StampKind) => {
    const t = Date.now();
    const time = later || TS.timeOf(t);
    dispatch({ type: 'clock', op: { k: 'stamp', person: me, kind, ...(later ? { at: later } : {}) }, now: t });
    setLater('');
    setNow(t);
    say({ text: T.stamped(T.stamp[kind], time) });
  };
  const close = () => (setOpen(false), btn.current?.focus());
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), close());
  const label = T.clockSay(T.clockState[st], TS.hm(pr.work));
  return (
    <span className="tb-ft tb-clock tb-ft--inclock">
      <button
        ref={btn}
        type="button"
        className={`tb-ft__btn${st !== 'out' ? ` is-${st}` : ''}${hint ? ' is-warn' : ''}`}
        onClick={() => (open ? close() : setOpen(true))}
        title={T.clockTip}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-keyshortcuts="Alt+U"
      >
        <Icon name="clock" size={15} />
        <span className="tb-ft__name">{st === 'out' ? T.clock : TS.hm(pr.work)}</span>
      </button>
      {msg && !open &&
        createPortal(
          <span className="tb-ft__msg" role="status" style={at}>
            <SayLine msg={msg} onDone={() => say(null)} />
          </span>,
          document.body,
        )}
      {open &&
        createPortal(
          <div ref={pop} id={popId} className="tb-ft__pop tsh__pop" role="dialog" aria-label={T.clock} onKeyDown={onKey} style={at}>
            <p className="tb-ft__head">
              <strong>
                {T.clock} · {T.clockState[st]}
              </strong>
              <button type="button" className="tb-ft__x" aria-label={FOCUS_TIMER_TEXT.close} onClick={close}>
                <Icon name="close" size={12} />
              </button>
            </p>
            <p className="tb-ft__state">{T.today(TS.hm(pr.work), TS.hm(pr.pause))}</p>
            {hint && (
              <p className="tsh__warn" role="alert">
                {TS.ARBZG_TEXT[hint]}
              </p>
            )}
            <p className="tsh__row">
              {TS.nextStamps(st).map((k) => (
                <button key={k} type="button" className="tsh__big" onClick={() => stamp(k)}>
                  {T.stamp[k]}
                </button>
              ))}
            </p>
            <p className="tsh__row">
              <label title={T.laterTip}>
                {T.later} {T.at} <input type="time" value={later} onChange={(e) => setLater(e.target.value)} />
              </label>
            </p>
            <SayLine msg={msg} onDone={() => say(null)} />
            {!!c?.stamps.length && (
              <>
                <p className="tb-ft__hint">{T.stamps}</p>
                <ul className="tsh__stamps">
                  {c.stamps.map((x, i) => (
                    <li key={`${i}-${x.k}-${x.t}`}>
                      <span className="tsh__k">{T.stamp[x.k]}</span>
                      <input
                        type="time"
                        aria-label={T.stampTime(T.stamp[x.k])}
                        defaultValue={x.t}
                        onBlur={(e) => e.target.value && e.target.value !== x.t && dispatch({ type: 'clock', op: { k: 'edit', person: me, day: today, i, t: e.target.value }, now: Date.now() })}
                      />
                      {x.edited && <span className="tsh__ed" title={T.editedTip}>{T.edited}</span>}
                      <button type="button" className="tsh__x" aria-label={T.removeStamp(T.stamp[x.k], x.t)} title={T.removeStamp(T.stamp[x.k], x.t)} onClick={() => dispatch({ type: 'clock', op: { k: 'remove', person: me, day: today, i }, now: Date.now() })}>
                        <Icon name="trash" size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!!c?.edits?.length && (
              <details className="tsh__hist">
                <summary>{T.history}</summary>
                <ul>
                  {c.edits.map((e, i) => (
                    <li key={i}>
                      {new Date(e.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · {T.histLine(T.stamp[e.k], e.from, e.to)}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <p className="tb-ft__hint">
              {T.device} {T.noLaw}
            </p>
          </div>,
          document.body,
        )}
    </span>
  );
}

/** Z11: Fragt der Fokus-Timer beim Start, ob „Kommen“ gestempelt werden soll? */
export function askStampIn(ws: Workspace, now: number): boolean {
  const c = TS.clockDay(ws, Ps.meId(ws), TS.dayOf(now));
  return !c || !c.stamps.length;
}

// ------------------------------------------------------------------ Auswertung Plan gegen Ist (Formular 14)

export function DevTable({ ws, pid, dispatch }: { ws: Workspace; pid: string; dispatch: Dispatch<Action> }) {
  const d = TS.deviations(ws, pid);
  const lim = TS.devLimitOf(ws);
  const lessons = (ws.projects ?? []).find((p) => p.id === pid)?.lessons ?? [];
  const [msg, say] = useSay();
  const head = useId();
  const pct = (v: number | null) => (v === null ? '' : `${v > 0 ? '+' : ''}${v} %`);
  const sumRows = (title: string, list: TS.DevSum[]) => (
    <>
      <tr className="tsh__sub">
        <th scope="rowgroup" colSpan={6}>
          {title}
        </th>
      </tr>
      {list.map((g) => (
        <tr key={title + g.name}>
          <th scope="row" colSpan={2}>
            {g.name}
          </th>
          <td>{TS.fmtH(g.plan)}</td>
          <td>{TS.fmtH(g.actual)}</td>
          <td>
            {TS.fmtH(g.dev)} {pct(g.pct)}
          </td>
          <td />
        </tr>
      ))}
    </>
  );
  return (
    <section className="tsh tsh--dev" aria-labelledby={head}>
      <h4 id={head} className="tsh__head" title={T.devTip}>
        {T.devHead}
      </h4>
      <p className="tsh__row">
        <span>{T.devLimit(lim.pct, lim.h)}:</span>
        <label>
          {T.devPct} <input type="number" min={1} max={500} size={3} value={lim.pct} onChange={(e) => Number(e.target.value) > 0 && dispatch({ type: 'devLimit', v: { ...lim, pct: Number(e.target.value) } })} />
        </label>
        <label>
          {T.devH} <input type="number" min={0} max={1000} step={0.5} size={3} value={lim.h} onChange={(e) => Number(e.target.value) >= 0 && dispatch({ type: 'devLimit', v: { ...lim, h: Number(e.target.value) } })} />
        </label>
      </p>
      {d.rows.length ? (
        <div className="tsh__scroll">
          <table className="tsh__tbl tsh__dev">
            <thead>
              <tr>
                <th scope="col">Vorgang</th>
                <th scope="col">{T.devPhase}</th>
                <th scope="col">{T.devPlan}</th>
                <th scope="col">{T.devActual}</th>
                <th scope="col">{T.devDev}</th>
                <th scope="col">
                  <span className="sr-only">{T.devAdopt}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r) => {
                const have = lessons.some((l) => l.note === r.note);
                return (
                  <tr key={r.note} className={r.big ? 'is-big' : undefined}>
                    <th scope="row" title={`${r.title} · ${r.kind}`}>
                      {r.title}
                    </th>
                    <td>{r.phase ?? ''}</td>
                    <td>{TS.fmtH(r.plan)}</td>
                    <td>{TS.fmtH(r.actual)}</td>
                    <td>
                      {TS.fmtH(r.dev)} {pct(r.pct)} {r.big && <strong className="tsh__big-tag">{T.devBig}</strong>}
                    </td>
                    <td>
                      {have ? (
                        <span className="lc__muted">{T.devHave}</span>
                      ) : (
                        r.big && (
                          <button
                            type="button"
                            className="help__run"
                            onClick={() => {
                              dispatch({ type: 'lessonFromDev', pid, row: r, id: newId(), now: Date.now() });
                              say({ text: T.devAdopted(r.title) });
                            }}
                          >
                            {T.devAdopt}
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              {sumRows(T.devByPhase, d.phases)}
              {sumRows(T.devByKind, d.kinds)}
              <tr className="tsh__sub">
                <th scope="row" colSpan={2}>
                  {d.total.name}
                </th>
                <td>{TS.fmtH(d.total.plan)}</td>
                <td>{TS.fmtH(d.total.actual)}</td>
                <td>
                  {TS.fmtH(d.total.dev)} {pct(d.total.pct)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <p className="lc__muted">{T.devNone}</p>
      )}
      <SayLine msg={msg} onDone={() => say(null)} />
    </section>
  );
}
