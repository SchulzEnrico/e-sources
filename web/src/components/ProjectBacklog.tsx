/**
 * F-104 Scrum (V212) – Ansicht „Backlog“ im Project Desk nach Entscheidungs-Doc V211 (Option B, S1–S12 „io“).
 * Aufbau wie Jira Scrum: oben die Sprints (laufend, geplant – aufklappbar, mit Summe der Story Points), unten das
 * Product Backlog; Stories ziehen oder per Auswahl „Sprint“ zuordnen, Reihenfolge im Backlog mit Alt+Pfeil hoch/runter.
 * Sprint starten und abschließen (S6: offene Stories in den nächsten Sprint oder zurück ins Backlog) mit Meldung am
 * Ort und Rückgängig. Begriffe (Sprint, Product Backlog, Story Points) stehen sichtbar erklärt dabei.
 * V218: Scrum-Termine einzeln verschieben oder entfallen lassen („Alle Termine …“, Klick auf einen Termin).
 */
import { FIXED_TEXT } from '../workspace/terms';
import { type DragEvent, type KeyboardEvent, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, Project, Sprint, Workspace } from '../workspace/types';
import * as Sp from '../workspace/sprints';
import { dayOf, titleOf } from '../workspace/notes';
import { newId } from '../workspace/workspace';
import { NOTE_TEXT, PSP_TEXT, SCRUM_TEXT as T, TERMS } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { MoreLine } from './MoreLine';
import { Icon } from './Icon';
import { CardWindow, NoticeLine, useNotice } from './SheetViews';
import { fmtDay } from './ProjectPsp';
import { SprintStats } from './SprintCharts';
import * as Se from '../workspace/scrumEvents';
import { TIMER_COUNT_EVENT } from '../workspace/timers';

const DRAG = 'application/x-esource-story';
const BACKLOG = '';

export function ProjectBacklog({ ws, p, dispatch, say, onForm }: { ws: Workspace; p: Project; dispatch: (a: Action) => void; say: (t: string) => void; onForm?: (form: 'sprintReport' | 'retro', row: string) => void }) {
  const on = Sp.scrumOn(p);
  const today = dayOf();
  const sprints = Sp.sprintsOf(p);
  const open = [...sprints.filter((s) => s.state === 'active'), ...sprints.filter((s) => s.state === 'planned')];
  const done = sprints.filter((s) => s.state === 'closed');
  const backlog = Sp.backlogTasks(ws, p.id);
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string>();
  const [closing, setClosing] = useState<{ id: string; to: 'next' | 'backlog' }>();
  const [card, setCard] = useState<string>();
  const [dropAt, setDropAt] = useState<string>();
  const [at, setAt] = useState('');
  const [timesOpen, setTimesOpen] = useState(false);
  /** V218: Termin, der gerade geändert wird, und Sprint mit aufgeklappter Terminliste */
  const [meetEdit, setMeetEdit] = useState<{ sid: string; key: string }>();
  const [meetAll, setMeetAll] = useState<string>();
  const meetRefs = useRef(new Map<string, HTMLButtonElement>());
  const { notice, shown } = useNotice();
  const base = `sb-${p.id}`;
  const fib = `${base}-fib`;
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const scrum = (op: Sp.ScrumOp) => dispatch({ type: 'scrum', op });
  const tell = (where: string, text: string, undo?: () => void) => {
    setAt(where);
    notice({ text, ...(undo ? { undo: () => (undo(), say(T.undone)) } : {}) });
    say(text);
  };
  const msgAt = (where: string) => (at === where ? <NoticeLine shown={shown} /> : null);
  const sprintName = (sid: string | undefined) => (sid ? Sp.sprintById(p, sid)?.name ?? T.inBacklog : T.inBacklog);
  const focusStory = (id: string) => window.setTimeout(() => refs.current.get(id)?.focus(), 0);

  const assign = (n: Note, sid: string, where: string) => {
    if ((n.sprint ?? BACKLOG) === sid) return;
    scrum({ op: 'assign', note: n.id, sid: sid || undefined });
    tell(where, T.moved(titleOf(n), sprintName(sid || undefined)), () => scrum({ op: 'assign', note: n.id, sid: n.sprint }));
  };

  const onRankKey = (e: KeyboardEvent<HTMLButtonElement>, n: Note, i: number) => {
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const to = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= backlog.length) return;
    scrum({ op: 'rank', pid: p.id, note: n.id, to });
    say(T.ranked(titleOf(n), to + 1));
    focusStory(n.id);
  };

  const dropZone = (sid: string, where: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!e.dataTransfer.types.includes(DRAG)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dropAt !== sid) setDropAt(sid);
    },
    onDragLeave: (e: DragEvent) => {
      if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDropAt(undefined);
    },
    onDrop: (e: DragEvent) => {
      const id = e.dataTransfer.getData(DRAG);
      setDropAt(undefined);
      const n = (ws.notes ?? []).find((x) => x.id === id);
      if (!n) return;
      e.preventDefault();
      assign(n, sid, where);
    },
  });

  /** S9 (V214): Sprung zu Sprint-Bericht bzw. Retrospektive (Formulare 12.2/12.3) */
  const reportBtns = (s: Sprint) =>
    onForm ? (
      <>
        <button type="button" className="help__run" title={T.reportHint} onClick={() => onForm('sprintReport', s.id)}>{T.report}</button>
        <button type="button" className="help__run" title={T.retroHint} onClick={() => onForm('retro', s.id)}>{T.retro}</button>
      </>
    ) : null;
  /** S10 (V214): nächste Scrum-Termine des Sprints (ab heute); V218: jeder Termin lässt sich einzeln ändern */
  const meetWhen = (e: Se.ScrumEvent, short = false) => T.at(short && e.kind === 'daily' && e.day === today ? '' : fmtDay(e.day), e.start, T.dur(e.min)).trim();
  const meetBtn = (s: Sprint, e: Se.ScrumEvent, short: boolean) => {
    const state = e.off ? T.meetCancelled : e.plan ? T.meetMoved : '';
    const id = `${s.id}:${e.key}`;
    return (
      <button
        type="button"
        className={`sb__meetbtn${e.off ? ' is-off' : ''}${e.plan ? ' is-moved' : ''}`}
        ref={(el) => (el ? meetRefs.current.set(id, el) : meetRefs.current.delete(id))}
        aria-expanded={meetEdit?.sid === s.id && meetEdit.key === e.key}
        aria-controls={`${base}-${s.id}-meetedit`}
        aria-label={T.meetEditAria(T.meetingLong[e.kind].split(' – ')[0], meetWhen(e), state)}
        title={T.meetEditHint(T.meetingLong[e.kind])}
        onClick={() => setMeetEdit(meetEdit?.sid === s.id && meetEdit.key === e.key ? undefined : { sid: s.id, key: e.key })}
      >
        <strong>{T.meetingName[e.kind]}</strong> {meetWhen(e, short)}
        {state && (
          <>
            {' '}
            <span className="sb__meetmark">· {state}</span>
          </>
        )}
      </button>
    );
  };
  const meetLine = (s: Sprint) => {
    if (s.state === 'closed') return null;
    const nx = Se.nextOfSprint(ws, p.id, s, today);
    const kinds = (['planning', 'daily', 'review', 'retro'] as const).filter((k) => nx[k]);
    const all = Se.sprintEvents(ws, p.id, s, { withOff: true });
    if (!all.length) return null;
    return (
      <p className="sb__meet">
        <span className="lc__muted" title={T.meetingsHint}>{T.meetings}: </span>
        {kinds.map((k, i) => (
          <span key={k}>
            {i > 0 && <span aria-hidden="true"> · </span>}
            {meetBtn(s, nx[k]!, true)}
          </span>
        ))}
        {kinds.length > 0 && <span aria-hidden="true"> · </span>}
        <button type="button" className="sb__meetbtn sb__meetall" aria-expanded={meetAll === s.id} aria-controls={`${base}-${s.id}-meets`} title={T.meetAllHint} onClick={() => setMeetAll(meetAll === s.id ? undefined : s.id)}>
          {T.meetAll(all.length)}
        </button>
      </p>
    );
  };
  /** V218: alle Termine des Sprints, auch verschobene und entfallene */
  const meetList = (s: Sprint) =>
    s.state !== 'closed' && meetAll === s.id ? (
      <ul className="sb__meetlist" id={`${base}-${s.id}-meets`} aria-label={T.meetAllAria(s.name)}>
        {Se.sprintEvents(ws, p.id, s, { withOff: true }).map((e) => (
          <li key={e.key} className={e.day < today ? 'is-past' : ''}>{meetBtn(s, e, false)}</li>
        ))}
      </ul>
    ) : null;
  /** V218: Termin einzeln ändern – Tag (im Sprint), Uhrzeit, entfällt, wie geplant; Meldung am Ort mit Rückgängig */
  const meetEditor = (s: Sprint) => {
    if (s.state === 'closed' || meetEdit?.sid !== s.id) return null;
    const e = Se.sprintEvents(ws, p.id, s, { withOff: true }).find((x) => x.key === meetEdit.key);
    if (!e) return null;
    const plan = e.plan ?? { day: e.day, start: e.start };
    const prev = s.meets?.[e.key];
    const back = { day: prev?.day ?? plan.day, start: prev?.start ?? plan.start, off: !!prev?.off };
    const name = T.meetingLong[e.kind].split(' – ')[0];
    const where = `meet:${s.id}`;
    const put = (patch: { day?: string; start?: string; off?: boolean } | null, text: string) => {
      dispatch({ type: 'scrumMeet', pid: p.id, sid: s.id, key: e.key, patch });
      tell(where, text, () => dispatch({ type: 'scrumMeet', pid: p.id, sid: s.id, key: e.key, patch: prev || e.plan ? back : null }));
    };
    const close = () => {
      const id = `${s.id}:${e.key}`;
      setMeetEdit(undefined);
      window.setTimeout(() => meetRefs.current.get(id)?.focus(), 0);
    };
    return (
      <div
        className="sb__meetedit"
        id={`${base}-${s.id}-meetedit`}
        role="group"
        aria-label={T.meetEditHead(name, fmtDay(plan.day))}
        onKeyDown={(ev) => ev.key === 'Escape' && (ev.preventDefault(), ev.stopPropagation(), close())}
      >
        <p className="sb__meethead">{T.meetEditHead(name, `${fmtDay(plan.day)} ${plan.start}`)}</p>
        <label>
          <span className="fbq__label">{T.meetDay}</span>
          <input
            type="date"
            min={s.start}
            max={s.end}
            value={e.day}
            disabled={!!e.off}
            onChange={(ev) => {
              const v = ev.target.value;
              if (!v || v === e.day) return;
              if ((s.start && v < s.start) || (s.end && v > s.end)) return tell(where, T.meetOutside(fmtDay(s.start ?? v), fmtDay(s.end ?? v)));
              put({ day: v, start: e.start }, T.meetSet(name, `${fmtDay(v)} ${e.start}`) + (Se.isSprintWorkday(ws, p.id, v) ? '' : ` ${T.meetNoWorkday}`));
            }}
          />
        </label>
        <label>
          <span className="fbq__label">{T.meetTime}</span>
          <input
            key={`${e.key}:${e.start}`}
            type="time"
            step={300}
            defaultValue={e.start}
            disabled={!!e.off}
            onBlur={(ev) => {
              const v = ev.currentTarget.value;
              if (!v || v === e.start) return;
              put({ day: e.day, start: v }, T.meetSet(name, `${fmtDay(e.day)} ${v}`));
            }}
            onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
          />
        </label>
        <label className="sb__meetoff" title={T.meetOffHint}>
          <input type="checkbox" checked={!!e.off} onChange={(ev) => put({ off: ev.target.checked }, ev.target.checked ? T.meetOffSet(name, fmtDay(e.day)) : T.meetOnSet(name, fmtDay(e.day)))} />
          <span>{T.meetOff}</span>
        </label>
        {(prev || e.plan) && (
          <button type="button" className="help__run" title={T.meetResetHint} onClick={() => put(null, T.meetBack(name))}>
            {T.meetReset(`${fmtDay(plan.day)} ${plan.start}`)}
          </button>
        )}
        <button type="button" className="fbq__save" onClick={close}>
          {T.meetDone}
        </button>
        {msgAt(where)}
      </div>
    );
  };

  const table = (list: Note[], where: string, ranked: boolean) => (
    <table className="pc__table sb__table" aria-label={where === BACKLOG_AT ? T.backlog : sprintName(where)}>
      <thead>
        <tr>
          <th scope="col">{T.colStory}</th>
          <th scope="col">{T.colState}</th>
          <th scope="col" className="pjs__num">{T.colPoints}</th>
          <th scope="col">{T.colSprint}</th>
        </tr>
      </thead>
      <tbody>
        {list.map((n, i) => {
          const h = Sp.pointsToHours(p, n.storyPoints);
          return (
            <tr key={n.id} draggable onDragStart={(e) => (e.dataTransfer.setData(DRAG, n.id), (e.dataTransfer.effectAllowed = 'move'))} className={n.state === 'done' || n.state === 'archived' ? 'is-closed' : ''}>
              <th scope="row">
                <button
                  type="button"
                  className="sb__open"
                  ref={(el) => (el ? refs.current.set(n.id, el) : refs.current.delete(n.id))}
                  title={ranked ? `${T.open}${FIXED_TEXT.backlogRank}` : T.open}
                  onClick={() => setCard(n.id)}
                  onKeyDown={ranked ? (e) => onRankKey(e, n, i) : undefined}
                >
                  {ranked && <span className="sb__rank" aria-hidden="true">{i + 1}</span>}
                  {titleOf(n) || NOTE_TEXT.untitled}
                </button>
              </th>
              <td>{NOTE_TEXT.states[n.state] ?? n.state}</td>
              <td className="pjs__num">
                <input
                  key={`${n.id}:${n.storyPoints ?? ''}`}
                  className="sb__pts"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={Sp.POINTS_MAX}
                  step="any"
                  list={fib}
                  defaultValue={n.storyPoints ?? ''}
                  aria-label={T.pointsLabel(titleOf(n))}
                  title={T.pointsHint}
                  onBlur={(e) => {
                    const raw = e.currentTarget.value.trim();
                    const v = raw === '' ? undefined : Sp.cleanPoints(Number(raw.replace(',', '.')));
                    if (v !== n.storyPoints) scrum({ op: 'points', note: n.id, pts: v });
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
                {h !== undefined && <span className="lc__muted sb__hours">{T.hours(h)}</span>}
              </td>
              <td>
                <select className="sb__pick" value={n.sprint && Sp.sprintById(p, n.sprint)?.state !== 'closed' ? n.sprint : BACKLOG} aria-label={T.sprintLabel(titleOf(n))} onChange={(e) => assign(n, e.target.value, where)} disabled={Sp.sprintById(p, n.sprint)?.state === 'closed'}>
                  <option value={BACKLOG}>{T.inBacklog}</option>
                  {open.map((s) => (
                    <option key={s.id} value={s.id}>{`${s.name} (${T.states[s.state]})`}</option>
                  ))}
                </select>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const sprintBox = (s: Sprint) => {
    const list = Sp.sprintTasks(ws, p.id, s.id);
    const sum = Sp.sumOf(list);
    const isFolded = folded.has(s.id);
    const run = Sp.activeSprint(p);
    const openCount = list.filter((n) => n.state !== 'done' && n.state !== 'archived').length;
    const toggle = () => setFolded((f) => {
      const x = new Set(f);
      if (x.has(s.id)) x.delete(s.id);
      else x.add(s.id);
      return x;
    });
    return (
      <section key={s.id} className={`sb__sprint is-${s.state}${dropAt === s.id ? ' is-drop' : ''}`} aria-labelledby={`${base}-${s.id}`} {...dropZone(s.id, s.id)}>
        <div className="sb__shead">
          <h5 className="sb__name" id={`${base}-${s.id}`}>
            <button type="button" className="sb__fold" aria-expanded={!isFolded} aria-controls={`${base}-${s.id}-body`} title={isFolded ? T.expand(s.name) : T.collapse(s.name)} onClick={toggle}>
              <Icon name="chevronDown" size={13} className={`icon icon--inline sb__chev${isFolded ? ' is-folded' : ''}`} />
              {s.name}
            </button>
          </h5>
          <span className={`sb__state is-${s.state}`}>{T.states[s.state]}</span>
          <span className="lc__muted">{T.dates(s.start && fmtDay(s.start), s.end && fmtDay(s.end))}</span>
          <span className="sb__sum">
            {T.sum(sum.count, sum.points, sum.done)}
            {sum.unestimated > 0 && <span className="lc__muted"> · {T.unestimated(sum.unestimated)}</span>}
          </span>
          <span className="sb__acts">
            {s.state === 'planned' && (
              <button
                type="button"
                className="help__run sb__go"
                title={run ? T.startBlocked(run.name) : T.startHint}
                onClick={() => {
                  if (run) return tell(s.id, T.startBlocked(run.name));
                  const r = Sp.startSprint(ws, p.id, s.id, { today });
                  if (!('ws' in r)) return;
                  scrum({ op: 'start', pid: p.id, sid: s.id, today });
                  tell(s.id, T.started(s.name, sum.points));
                }}
              >
                {T.begin}
              </button>
            )}
            {s.state === 'active' && (
              <button type="button" className="help__run sb__go" aria-expanded={closing?.id === s.id} onClick={() => setClosing(closing?.id === s.id ? undefined : { id: s.id, to: 'next' })}>
                {T.close}
              </button>
            )}
            {s.state === 'active' && (
              <button
                type="button"
                className="help__run"
                title={T.dailyHint}
                onClick={() => {
                  window.dispatchEvent(new CustomEvent(TIMER_COUNT_EVENT, { detail: { name: T.dailyName(s.name), min: 15 } }));
                  tell(s.id, T.dailyStarted);
                }}
              >
                <Icon name="clock" size={13} className="icon icon--inline" /> {T.daily}
              </button>
            )}
            {s.state === 'active' && reportBtns(s)}
            <button type="button" className="help__run" aria-expanded={editing === s.id} onClick={() => setEditing(editing === s.id ? undefined : s.id)}>
              {editing === s.id ? T.editDone : T.edit}
            </button>
            <button data-del=""
              type="button"
              className="help__run"
              onClick={() => {
                const r = Sp.removeSprint(ws, p.id, s.id);
                if (!r) return;
                scrum({ op: 'remove', pid: p.id, sid: s.id });
                tell('top', T.removed(s.name, r.undo.notes.length), () => scrum({ op: 'restore', undo: r.undo }));
              }}
            >
              {T.remove}
            </button>
          </span>
        </div>
        {s.goal && editing !== s.id && (
          <p className="sb__goal">
            <span className="lc__muted">{T.goal}: </span>
            {s.goal}
          </p>
        )}
        {meetLine(s)}
        {meetList(s)}
        {meetEditor(s)}
        {editing === s.id && (
          <form className="sb__edit" aria-label={`${T.edit}: ${s.name}`} onSubmit={(e) => (e.preventDefault(), setEditing(undefined))} onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), setEditing(undefined))}>
            <label>
              <span className="fbq__label">{T.name}</span>
              <input type="text" defaultValue={s.name} maxLength={60} onBlur={(e) => e.currentTarget.value.trim() && e.currentTarget.value.trim() !== s.name && scrum({ op: 'edit', pid: p.id, sid: s.id, patch: { name: e.currentTarget.value } })} />
            </label>
            <label className="sb__goalin">
              <span className="fbq__label">{T.goal}</span>
              <input type="text" defaultValue={s.goal ?? ''} maxLength={500} placeholder={T.goalPh} onBlur={(e) => e.currentTarget.value.trim() !== (s.goal ?? '') && scrum({ op: 'edit', pid: p.id, sid: s.id, patch: { goal: e.currentTarget.value } })} />
            </label>
            {(['start', 'end'] as const).map((k) => (
              <label key={k}>
                <span className="fbq__label">{T[k]}</span>
                <input
                  type="date"
                  value={s[k] ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    const other = k === 'start' ? s.end : s.start;
                    if (v && other && (k === 'start' ? v > other : v < other)) return tell(s.id, T.endBeforeStart);
                    scrum({ op: 'edit', pid: p.id, sid: s.id, patch: { [k]: v } });
                  }}
                />
              </label>
            ))}
            <button type="submit" className="fbq__save">{T.editDone}</button>
          </form>
        )}
        {closing?.id === s.id && (
          <div className="sb__close" role="group" aria-label={T.close}>
            <p className="sb__ask">{openCount ? T.closeAsk(openCount) : T.closeAllDone}</p>
            {openCount > 0 && (
              <div className="sb__choice">
                {(['next', 'backlog'] as const).map((to) => (
                  <label key={to}>
                    <input type="radio" name={`${base}-close`} checked={closing.to === to} onChange={() => setClosing({ id: s.id, to })} />
                    {to === 'next' ? T.closeNext : T.closeBacklog}
                  </label>
                ))}
              </div>
            )}
            <button
              type="button"
              className="fbq__save"
              onClick={() => {
                const nextId = newId();
                const r = Sp.closeSprint(ws, p.id, s.id, closing.to, { today, makeId: () => nextId });
                if (!r) return;
                scrum({ op: 'close', pid: p.id, sid: s.id, to: closing.to, today, nextId });
                setClosing(undefined);
                tell('top', T.closed(s.name, sum.done, r.carried), () => scrum({ op: 'reopen', undo: r.undo }));
              }}
            >
              {T.closeGo}
            </button>
            <button type="button" className="help__run" onClick={() => setClosing(undefined)}>{T.cancel}</button>
          </div>
        )}
        {msgAt(s.id)}
        <div id={`${base}-${s.id}-body`} hidden={isFolded}>
          {list.length ? table(list, s.id, false) : <p className="lc__muted sb__empty">{dropAt === s.id ? T.dropHere(s.name) : T.empty}</p>}
        </div>
      </section>
    );
  };

  return (
    <section className="dc sb" aria-labelledby={`${base}-head`}>
      <header className="dc__top">
        <h4 id={`${base}-head`} className="dc__head">{T.head(p.name)}</h4>
        {on && (
          <>
            <button
              type="button"
              className="help__run"
              onClick={() => {
                const id = newId();
                const name = Sp.addSprint(ws, p.id, { makeId: () => id, today })?.ws;
                scrum({ op: 'add', pid: p.id, id, today });
                tell('top', T.added(Sp.sprintById(name && name.projects?.find((x) => x.id === p.id), id)?.name ?? ''));
              }}
            >
              <Icon name="plus" size={13} className="icon icon--inline" /> {T.addSprint}
            </button>
            <span className="layouts__label pj__wheel">
              <span aria-hidden="true">{T.weeks}</span>
              <ModeWheel label={T.weeks} value={String(Sp.weeksOf(p))} onChange={(v) => (scrum({ op: 'weeks', pid: p.id, weeks: Number(v) }), say(`${T.weeks}: ${T.weeksName(Number(v))}`))} options={[1, 2, 3, 4].map((n) => ({ id: String(n), name: T.weeksName(n), hint: T.weeksHint }))} />
            </span>
            {Sp.missingScrumRoles(p).length > 0 && (
              <button
                type="button"
                className="help__run"
                title={T.rolesHint(Sp.missingScrumRoles(p).map((r) => r.name).join(', '))}
                onClick={() => {
                  const n = Sp.missingScrumRoles(p).length;
                  scrum({ op: 'roles', pid: p.id });
                  tell('top', T.rolesAdded(n));
                }}
              >
                <Icon name="groups" size={13} className="icon icon--inline" /> {T.roles}
              </button>
            )}
            <button type="button" className="help__run" aria-expanded={timesOpen} aria-controls={`${base}-times`} title={T.timesHint} onClick={() => setTimesOpen(!timesOpen)}>
              <Icon name="clock" size={13} className="icon icon--inline" /> {T.times}
            </button>
          </>
        )}
      </header>
      {on && timesOpen && (
        <div id={`${base}-times`} className="sb__times" role="group" aria-label={T.timesHint}>
          {Se.SCRUM_TIME_KEYS.map((k) => (
            <label key={`${k}:${Se.timeOf(p, k)}`}>
              <span className="fbq__label">{T.timeLabel[k]}</span>
              <input
                type="time"
                step={300}
                defaultValue={Se.timeOf(p, k)}
                onBlur={(e) => {
                  const v = e.currentTarget.value;
                  if (!v || v === Se.timeOf(p, k)) return;
                  dispatch({ type: 'scrumTime', pid: p.id, key: k, value: v });
                  tell('times', T.timeSet(T.timeLabel[k], v));
                }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </label>
          ))}
          {msgAt('times')}
        </div>
      )}
      <MoreLine store="scrum-backlog" className="help__text dc__why">{PSP_TEXT.viewHint.backlog}</MoreLine>
      {!on ? (
        <div className="sb__off">
          <p>{T.off}</p>
          <p className="sb__offacts">
            {(['agile', 'hybrid'] as const).map((m) => (
              <button key={m} type="button" className="fbq__save" title={m === 'agile' ? T.toAgileHint : T.toHybridHint} onClick={() => (scrum({ op: 'model', pid: p.id, model: m }), tell('top', T.modelSet(T.models[m])))}>
                {m === 'agile' ? T.toAgile : T.toHybrid}
              </button>
            ))}
          </p>
          {msgAt('top')}
        </div>
      ) : (
        <>
          <dl className="sb__terms">
            {(['sprint', 'productBacklog', 'storyPoints'] as const).map((k) => {
              const [term, ...rest] = TERMS[k].split(' = ');
              return (
                <div key={k}>
                  <dt>{term}</dt>
                  <dd>{rest.join(' = ')}</dd>
                </div>
              );
            })}
          </dl>
          {msgAt('top')}
          <datalist id={fib}>
            {Sp.FIB.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          {open.map(sprintBox)}
          <section className={`sb__sprint sb__backlog${dropAt === BACKLOG_AT ? ' is-drop' : ''}`} aria-labelledby={`${base}-bl`} {...dropZone(BACKLOG, BACKLOG_AT)}>
            <div className="sb__shead">
              <h5 className="sb__name" id={`${base}-bl`}>{T.backlog}</h5>
              <span className="sb__sum">
                {T.sum(backlog.length, Sp.sumOf(backlog).points, 0)}
                {Sp.sumOf(backlog).unestimated > 0 && <span className="lc__muted"> · {T.unestimated(Sp.sumOf(backlog).unestimated)}</span>}
              </span>
            </div>
            {msgAt(BACKLOG_AT)}
            {backlog.length ? table(backlog, BACKLOG_AT, true) : <p className="lc__muted sb__empty">{T.backlogEmpty}</p>}
          </section>
          <SprintStats ws={ws} p={p} />
          {done.length > 0 && (
            <details className="sb__closed">
              <summary>{T.closedHead(done.length)}</summary>
              <ul>
                {[...done].reverse().map((s) => (
                  <li key={s.id}>
                    <strong>{s.name}</strong> <span className="lc__muted">{T.dates(s.start && fmtDay(s.start), s.end && fmtDay(s.end))}</span> · {T.closedLine(s.committed ?? 0, s.closed?.done ?? 0)}
                    {s.goal && <span className="lc__muted"> · {s.goal}</span>}
                    {onForm && <span className="sb__rep"> {reportBtns(s)}</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="lc__keys">{T.keys}</p>
        </>
      )}
      {card && (
        <CardWindow
          ws={ws}
          dispatch={dispatch}
          noteId={card}
          where={T.head(p.name)}
          sheetId=""
          say={say}
          onClose={() => {
            const id = card;
            setCard(undefined);
            focusStory(id);
          }}
        />
      )}
    </section>
  );
}

const BACKLOG_AT = '__backlog';
