import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { NoteView, NoteViewKind, Workspace } from '../workspace/types';
import { DUE_MAX_SHOW, TASK_SHOW, dueTasks, dueWhen, taskList, taskSheets, type DueTask, type TaskShow } from '../workspace/taskDesk';
import { ModeWheel } from './ModeWheel';
import { padWith, padTitle } from '../workspace/pads';
import { dayOf } from '../workspace/notes';
import { originTitle } from '../workspace/noteTasks';
import { DUE_TEXT, NOTE_TEXT, TASKS_TEXT as TX, TASK_STAGE_TEXT as ST } from '../workspace/terms';
import { fold } from '../workspace/searchRank';
import { Icon } from './Icon';
import { ProjectLogo } from './FieldMedia';
import { FreeMark } from './FreeMark';

/**
 * V189 (F-248, Doc „V188 – Word und Excel im Portal“, W15–W18): Task Desk – Bereich „Aufgaben“.
 * Oben die Leiste „Alle Aufgaben“ (überfällig, heute fällig) über alle Boards und Listen, darunter alle Aufgaben-Sheets
 * als Kacheln mit Zahlen und Projektlogo (W22). Öffnen legt das Sheet in ein Pad über dem Task Desk – liegt es schon in
 * einem Pad (auch im Notes & Docs Desk), wird dasselbe Sheet gezeigt, kein Duplikat (W18).
 * Dieselbe Ansicht steht im Cockpit „Aufgaben“ (NF-08 „weitestgehend gleicher Aufbau“).
 * Tastatur: Tab erreicht Neu-Knöpfe, Filter, Leiste und Kacheln; in den Kacheln wandern Pfeile, Pos1/Ende springen.
 */
export interface TaskDeskProps {
  ws: Workspace;
  /** Sheet zeigen (Pad) */
  onOpen: (view: NoteView) => void;
  /** Karte zeigen (im Pad ihres Sheets) */
  onOpenTask: (t: DueTask) => void;
  /** Neues Sheet; Kanban fragt nach Vorlage (wie im Menü „Aufgaben“) */
  onNew: (kind: NoteViewKind) => void;
  /** im Cockpit: ohne eigenen Kopf (der Cockpit-Kopf trägt Name und Filter) */
  inCockpit?: boolean;
  query?: string;
  /** V191 (F-250, L2): schmale Leiste „Alle Aufgaben“ über den Kacheln (Pads offen); die Übersicht der Sheets steht
   *  dann im Cockpit „Aufgaben“ (`onOverview`, Alt/⌥+B). */
  strip?: boolean;
  onOverview?: () => void;
  /** V192 (F-250 L6): Knopf „Main Stage …“ – `name` = was gerade darauf liegt */
  stage?: { name?: string; onOpen: (at: HTMLElement) => void };
}

const ICON: Record<string, 'todo' | 'kanban' | 'matrix'> = { todo: 'todo', kanban: 'kanban', eisenhower: 'matrix' };
const DUE_MAX = DUE_MAX_SHOW;

/** V282 (F-267): Stellung des Rads an „Alle Aufgaben“ – je Gerät gemerkt (wie andere Rad-Wahlen). */
const SHOW_KEY = 'esource.taskShow.v1';
const readShow = (): TaskShow => {
  try {
    const v = localStorage.getItem(SHOW_KEY) ?? '';
    return (TASK_SHOW as readonly string[]).includes(v) ? (v as TaskShow) : 'due';
  } catch {
    return 'due';
  }
};

/** V272: „wichtig“/„dringend“ auch in der Ansage der Zeile */
// V287 (F-271): „täglich“ usw. für wiederkehrende Aufgaben – auch vorgelesen
const flagsOf = (t: DueTask) => [t.note.important ? TX.imp : '', t.note.urgent ? TX.urg : '', t.note.repeat ? DUE_TEXT.repeats[t.note.repeat] : ''].filter(Boolean).join(', ');

export function TaskDesk(p: TaskDeskProps) {
  const { ws } = p;
  const today = dayOf();
  const [own, setOwn] = useState('');
  const q = fold(p.query ?? own);
  const projectOf = (id?: string) => (id ? (ws.projects ?? []).find((x) => x.id === id) : undefined);
  const all = useMemo(() => taskSheets(ws, today), [ws, today]);
  const due = useMemo(() => dueTasks(ws, today), [ws, today]);
  const shown = q ? all.filter((s) => fold([s.view.name, TX.kind[s.view.kind] ?? '', projectOf(s.project)?.name ?? ''].join(' ')).includes(q)) : all;
  // V282 (F-267, Regel „Der Name hält, was er verspricht“): Rad Fällig · Demnächst · Alle offen; das Filterfeld filtert auch die Aufgaben
  const [show, setShowRaw] = useState<TaskShow>(readShow);
  const [more, setMore] = useState(false);
  const setShow = (v: TaskShow) => {
    setShowRaw(v);
    setMore(false);
    try {
      localStorage.setItem(SHOW_KEY, v);
    } catch {
      /* privates Fenster – Wahl gilt nur jetzt */
    }
  };
  // V293: das Filterfeld findet eine Aufgabe auch über den Titel der Notiz, aus der sie kommt
  const dueList = useMemo(() => taskList(ws, show, today, p.query ?? own, (id) => originTitle(ws, id, NOTE_TEXT.untitled)), [ws, show, today, p.query, own]);
  const grid = useRef<HTMLUListElement>(null);
  // V284 (allgemeine Regel „Nach ‚mehr zeigen‘ geht es dort weiter, wo es Neues gibt“): der Knopf rutscht ans Ende der
  // langen Liste – der Fokus steht auf dem ersten neu gezeigten Eintrag; beim Kürzen bleibt er auf dem Knopf
  const toggleMore = (e: { currentTarget: HTMLElement }) => {
    const list = e.currentTarget.closest('ul');
    const opening = !more;
    setMore(opening);
    if (opening) window.setTimeout(() => list?.querySelectorAll<HTMLElement>('.tdk__duebtn')[DUE_MAX]?.focus(), 0);
    else window.setTimeout(() => list?.querySelector<HTMLElement>('.tdk__morebtn')?.focus(), 0);
  };
  const dueItems = (tip: boolean) => (
    <>
      {(more ? dueList : dueList.slice(0, DUE_MAX)).map((t) => dueRow(t, tip))}
      {/* V282: „+ n“ war eine Sackgasse – jetzt ein Knopf, der den Rest zeigt bzw. wieder kürzt */}
      {dueList.length > DUE_MAX && (
        <li className="tdk__more">
          <button type="button" className="tdk__morebtn" aria-expanded={more} onClick={toggleMore}>
            {more ? TX.lessShow : TX.moreShow(dueList.length - DUE_MAX)}
          </button>
        </li>
      )}
    </>
  );
  const showWheel = (
    <ModeWheel
      className="sheet__wheel tdk__show"
      label={TX.showLabel}
      value={show}
      onChange={(k) => setShow(k as TaskShow)}
      options={TASK_SHOW.map((k) => ({ id: k, name: TX.shows[k], hint: TX.showHints[k] }))}
    />
  );
  const noneText = q && dueList.length === 0 && taskList(ws, show, today).length > 0 ? TX.noneMatch : show === 'soon' ? TX.noneSoon : show === 'open' ? TX.noneOpen : TX.noneDue;
  const dueRow = (t: DueTask, tip: boolean) => {
    const w = dueWhen(t.due, today);
    const day = w.k === 'none' ? '' : TX.dayShort(w.day);
    // V292 (Regel „Eine Aufgabe zeigt, woher sie kommt“): kommt die Aufgabe aus einem Punkt einer Notiz, steht sie dabei
    const from = originTitle(ws, t.note.id, NOTE_TEXT.untitled);
    const line = TX.taskLine(t.title, t.sheet.name, TX.when(w.k, day), flagsOf(t), from);
    return (
      <li key={t.note.id}>
        <button type="button" className={`tdk__duebtn${t.late ? ' is-late' : ''}`} onClick={() => p.onOpenTask(t)} aria-label={line} title={tip ? line : undefined}>
          <span className="tdk__duetitle">
            {t.title}
            {t.note.important && <span className="sign sign--imp tdk__flag">{TX.imp}</span>}
            {t.note.urgent && <span className="sign sign--urg tdk__flag">{TX.urg}</span>}
            {t.note.repeat && <span className="sign tdk__flag" title={DUE_TEXT.repeatSignHint(DUE_TEXT.repeats[t.note.repeat])}><span aria-hidden="true">↻</span> {DUE_TEXT.repeats[t.note.repeat]}</span>}
          </span>
          <span className="tdk__duewhere">
            {show === 'due' ? t.sheet.name : `${TX.whenChip(w.k, day)} · ${t.sheet.name}`}
            {from && (
              <span className="tdk__from" title={tip ? undefined : TX.fromNoteHint(from)}>
                {' · '}
                <span aria-hidden="true">↗︎</span> {TX.fromNote(from)}
              </span>
            )}
          </span>
        </button>
      </li>
    );
  };

  const where = (v: NoteView) => {
    const pad = padWith(ws, v.id);
    return pad ? TX.inPad(padTitle(ws, pad)) : TX.toPad;
  };
  const move = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const btns = [...(grid.current?.querySelectorAll<HTMLButtonElement>('.tdk__card') ?? [])];
    if (!btns.length) return;
    const top = btns[i].offsetTop;
    const perRow = Math.max(1, btns.filter((b) => b.offsetTop === top).length);
    const to =
      e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowDown' ? i + perRow : e.key === 'ArrowUp' ? i - perRow : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    btns[Math.max(0, Math.min(btns.length - 1, to))].focus();
  };

  if (p.strip) {
    return (
      <section className="tdk tdk--strip" aria-label={TX.all}>
        <h2 className="tdk__striptitle" title={TX.headHint}>
          <Icon name="todo" size={14} /> {TX.all}
          {due.overdue.length > 0 && <span className="tdk__pill tdk__pill--late">{TX.overdue(due.overdue.length)}</span>}
          {due.today.length > 0 && <span className="tdk__pill">{TX.today(due.today.length)}</span>}
        </h2>
        {showWheel}
        {dueList.length === 0 ? (
          <p className="tdk__none tdk__stripnone">{noneText}</p>
        ) : (
          <ul className="tdk__duelist tdk__striplist" aria-label={`${TX.all} – ${TX.shows[show]}`}>
            {/* V284: auch die schmale Leiste zeigt erst DUE_MAX und „n weitere zeigen“ (gleicher Aufbau) */}
            {dueItems(true)}
          </ul>
        )}
        <div className="tdk__new tdk__stripnew" role="group" aria-label={TX.newGroup}>
          {(['todo', 'kanban', 'eisenhower'] as NoteViewKind[]).map((k) => (
            <button key={k} type="button" className="tdk__newbtn" onClick={() => p.onNew(k)} title={TX.newOne(TX.kind[k])} aria-label={TX.newOne(TX.kind[k])}>
              <Icon name={ICON[k]} size={14} />
              <span className="tdk__newlabel">{TX.kind[k]}</span>
            </button>
          ))}
          {p.stage && (
            <button
              type="button"
              className={`tdk__newbtn tdk__stagebtn${p.stage.name ? ' is-on' : ''}`}
              onClick={(e) => p.stage!.onOpen(e.currentTarget)}
              title={p.stage.name ? ST.btnOn(p.stage.name) : ST.btnHint}
              aria-label={p.stage.name ? ST.btnOn(p.stage.name) : `${ST.btn} ${ST.btnHint}`}
              aria-haspopup="dialog"
            >
              <Icon name="spotlight" size={14} />
              <span className="tdk__newlabel">{ST.btn}</span>
            </button>
          )}
          {p.onOverview && (
            <button type="button" className="tdk__newbtn" onClick={p.onOverview} title={TX.overviewHint}>
              <Icon name="dashboard" size={14} /> {TX.overview} ({all.length})
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={`tdk${p.inCockpit ? ' tdk--cockpit' : ''}${all.length === 0 ? ' is-empty' : ''}`} aria-label={TX.head}>
      {/* V190 (Enrico 11:37, global): ES-Zeichen, solange es kein Aufgaben-Sheet gibt */}
      {all.length === 0 && <FreeMark />}
      {!p.inCockpit && (
        <div className="tdk__head">
          <h2 className="tdk__title" title={TX.headHint}>
            <Icon name="todo" size={16} /> {TX.head}
          </h2>
          <div className="tdk__new" role="group" aria-label={TX.newGroup}>
            {(['todo', 'kanban', 'eisenhower'] as NoteViewKind[]).map((k) => (
              <button key={k} type="button" className="tdk__newbtn" onClick={() => p.onNew(k)}>
                <Icon name={ICON[k]} size={14} /> {TX.kind[k]}
                {k === 'kanban' ? ' …' : ''}
              </button>
            ))}
            {p.stage && (
              <button type="button" className="tdk__newbtn tdk__stagebtn" onClick={(e) => p.stage!.onOpen(e.currentTarget)} title={ST.btnHint} aria-haspopup="dialog">
                <Icon name="spotlight" size={14} /> {ST.btn}
              </button>
            )}
          </div>
          <input className="tdk__filter" type="search" value={own} onChange={(e) => setOwn(e.target.value)} placeholder={TX.filter} aria-label={TX.filterLabel} />
        </div>
      )}
      <section className="tdk__due" aria-label={TX.all}>
        <div className="tdk__duehead">
          <h3 className="tdk__subtitle">
            {TX.all}
            {due.overdue.length > 0 && <span className="tdk__pill tdk__pill--late">{TX.overdue(due.overdue.length)}</span>}
            {due.today.length > 0 && <span className="tdk__pill">{TX.today(due.today.length)}</span>}
          </h3>
          {showWheel}
        </div>
        {dueList.length === 0 ? (
          <p className="tdk__none">{noneText}</p>
        ) : (
          <ul className="tdk__duelist" aria-label={`${TX.all} – ${TX.shows[show]}`}>
            {dueItems(false)}
          </ul>
        )}
      </section>
      <h3 className="tdk__subtitle">{TX.sheets}</h3>
      {all.length === 0 ? (
        <p className="tdk__none">{TX.empty}</p>
      ) : shown.length === 0 ? (
        <p className="tdk__none">{TX.none}</p>
      ) : (
        <ul className="tdk__grid" ref={grid}>
          {shown.map((s, i) => {
            const pj = projectOf(s.project);
            const kind = TX.kind[s.view.kind] ?? '';
            return (
              <li key={s.view.id}>
                <button type="button" className="tdk__card" onClick={() => p.onOpen(s.view)} onKeyDown={(e) => move(e, i)} aria-label={TX.openSheet(s.view.name, kind, where(s.view))}>
                  <span className="tdk__cardhead">
                    <Icon name={ICON[s.view.kind] ?? 'todo'} size={15} />
                    <span className="tdk__name">{s.view.name}</span>
                    {s.view.star && <span className="tdk__star" title={TX.star}>★︎</span>}
                  </span>
                  <span className="tdk__kind">{kind}</span>
                  <span className="tdk__counts">
                    {TX.counts(s.open, s.done)}
                    {s.overdue > 0 && <span className="tdk__pill tdk__pill--late">{TX.late(s.overdue)}</span>}
                    {s.today > 0 && <span className="tdk__pill">{TX.dueToday(s.today)}</span>}
                  </span>
                  {pj && (
                    <span className="tdk__pj" title={TX.project(pj.name)}>
                      <ProjectLogo p={pj} size={16} />
                      <span className="tdk__pjname">{pj.name}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
