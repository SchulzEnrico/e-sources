import { useEffect, useMemo, useRef, useState, type Dispatch, type KeyboardEvent } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, NoteView, NoteViewKind, Workspace } from '../workspace/types';
import { DUE_MAX_SHOW, TASK_SHOW, checkTasks, dueTasks, dueWhen, laterDue, patchTasks, postponeTasks, taskList, taskLock, taskSheets, type DueTask, type TaskShow, type TasksPatch } from '../workspace/taskDesk';
import { ModeWheel } from './ModeWheel';
import { SortWheel, useTaskSort } from './SortWheel';
import { type TaskSort, sortTasks } from '../workspace/listSort';
import { padWith, padTitle } from '../workspace/pads';
import { dayOf, shiftDay } from '../workspace/notes';
import { originTitle } from '../workspace/noteTasks';
import { DUE_TEXT, NOTE_TEXT, TASKS_TEXT as TX, TASK_STAGE_TEXT as ST } from '../workspace/terms';
import { fold } from '../workspace/searchRank';
import { Icon } from './Icon';
import { ProjectLogo } from './FieldMedia';
import { FreeMark } from './FreeMark';
import { TaskPickBar, personName } from './TaskPickBar';
import { CommentSigns } from './SheetViews';
import { repeatWord } from './repeatDone';
import { goesOn } from '../workspace/repeat';
import { SpreadDialog } from './PlanBar';
import { useNoticeTimer } from './useNoticeTimer';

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
  /** V295 (Regel „Abhaken, wo die Aufgabe steht“): Haken an jeder Zeile – `here` = Sheet der Zeile */
  onCheck?: (t: DueTask) => void;
  /** „Rückgängig“: die Notiz wie vor dem Haken */
  onUncheck?: (before: Note) => void;
  /** V295: überfällig/heute fällig → auf morgen */
  onPostpone?: (t: DueTask) => void;
  /** V296 (Mehrfachauswahl wie Sources F-204): mehrere in einem Schritt, ein gemeinsames Rückgängig */
  onCheckMany?: (ts: DueTask[]) => void;
  onPostponeMany?: (ts: DueTask[]) => void;
  onUncheckMany?: (before: Note[]) => void;
  /** V297: gewählten Aufgaben „Fällig am …“ bzw. „Zuständig“ geben (gleiches Rückgängig wie oben) */
  onPatchMany?: (ts: DueTask[], patch: TasksPatch) => void;
  /** V322 (F-276, Doc V320 F1): mit `dispatch` steht „Auswahl verteilen …“ in der Leiste – die gewählten Karten aller
   *  Sheets einmal verteilen (ohne gespeicherten Plan), Meldung am Ort mit Rückgängig */
  dispatch?: Dispatch<Action>;
}

/** V295: Meldung am Ort nach dem Haken – steht dort, wo die Zeile stand */
type CheckMsg = { id: string; at: number; text: string; before?: Note; open?: DueTask; many?: Note[]; undo?: () => void } | null;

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
const flagsOf = (t: DueTask) => [t.note.important ? TX.imp : '', t.note.urgent ? TX.urg : '', repeatWord(t.note)].filter(Boolean).join(', ');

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
  // V307 (Vorschlag V302/V303, gleicher Aufbau wie Bibliothek und Dokumente): Rad „Sortieren“, je Gerät gemerkt
  const [sortBy, setSortBy] = useTaskSort();
  const dueList = useMemo(() => sortTasks(taskList(ws, show, today, p.query ?? own, (id) => originTitle(ws, id, NOTE_TEXT.untitled)), sortBy), [ws, show, today, p.query, own, sortBy]);
  const grid = useRef<HTMLUListElement>(null);
  // V295 (Regel „Abhaken, wo die Aufgabe steht“, Meldung am Ort mit Rückgängig wie V281/V285): Haken in der Zeile
  const [msg, setMsg] = useState<CheckMsg>(null);
  const msgTimer = useNoticeTimer();
  const msgRef = useRef<HTMLLIElement>(null);
  const focusAfter = useRef<null | (() => void)>(null);
  useEffect(() => {
    const f = focusAfter.current;
    focusAfter.current = null;
    if (f) window.setTimeout(f, 0);
  });
  // V296: Mehrfachauswahl – null = aus; sonst die gewählten Aufgaben (Ids)
  const [pick, setPick] = useState<Set<string> | null>(null);
  // V322 (F-276): „Auswahl verteilen …“ – Ids der gewählten Aufgaben, solange der Dialog offen ist
  const [spreadIds, setSpreadIds] = useState<string[] | null>(null);
  const canPick = !!p.onCheckMany;
  const picked = pick ? dueList.filter((t) => pick.has(t.note.id)) : [];
  const togglePick = (id: string) => setPick((old) => {
    const next = new Set(old ?? []);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const startPick = () => {
    setPick(new Set());
    setMore(true); // alle Zeilen zeigen – gewählt wird, was man sieht
    focusAfter.current = () => (grid.current?.ownerDocument ?? document).querySelector<HTMLElement>('.tdk__pick')?.focus();
  };
  const endPick = () => {
    setPick(null);
    focusAfter.current = () => (grid.current?.ownerDocument ?? document).querySelector<HTMLElement>('.tdk__pickbtn')?.focus();
  };
  const tell = (m: CheckMsg) => {
    msgTimer.stop();
    setMsg(m);
    if (m) msgTimer.arm(() => setMsg(null), m.before || m.open ? 3 : 2);
  };
  const check = (t: DueTask, at: number) => {
    const lock = taskLock(ws, t.note.id, t.sheet.id);
    if (lock.length) {
      tell({ id: t.note.id, at, text: TX.checkLocked(t.title, lock[0].name), open: t });
      focusAfter.current = () => msgRef.current?.querySelector<HTMLElement>('button')?.focus();
      return;
    }
    const again = t.note.repeat && goesOn(t.note, dayOf()) ? DUE_TEXT.repeats[t.note.repeat] : '';
    p.onCheck?.(t);
    tell({ id: t.note.id, at, text: again ? TX.checkedAgain(t.title, again) : TX.checked(t.title), before: t.note });
    // Fokus auf „Rückgängig“ – die Zeile ist fort (V281: Fokus auf Rückgängig nach dem Verwerfen)
    focusAfter.current = () => msgRef.current?.querySelector<HTMLElement>('button')?.focus();
  };
  const postpone = (t: DueTask, at: number) => {
    p.onPostpone?.(t);
    tell({ id: t.note.id, at, text: TX.laterDone(t.title, TX.dayShort(shiftDay(today, 1))), before: t.note });
    focusAfter.current = () => msgRef.current?.querySelector<HTMLElement>('button')?.focus();
  };
  const focusMsg = () => (focusAfter.current = () => msgRef.current?.querySelector<HTMLElement>('button')?.focus());
  // V296: gemeinsam abhaken bzw. verschieben – Meldung oben in der Liste (dort, wo gewählt wurde), Fokus auf „Rückgängig“
  const checkMany = () => {
    if (!picked.length) return;
    const r = checkTasks(ws, picked.map((t) => ({ note: t.note.id, here: t.sheet.id })));
    if (!r.before.length) return (tell({ id: 'many', at: 0, text: TX.manyNone }), focusMsg());
    p.onCheckMany?.(picked.filter((t) => r.before.some((b) => b.id === t.note.id)));
    setPick(new Set());
    tell({ id: 'many', at: 0, text: TX.checkedMany(r.before.length, r.locked.length), many: r.before });
    focusMsg();
  };
  const laterMany = () => {
    if (!picked.length) return;
    const r = postponeTasks(ws, picked.map((t) => t.note.id), today);
    if (!r.before.length) return (tell({ id: 'many', at: 0, text: TX.manyNone }), focusMsg());
    p.onPostponeMany?.(picked.filter((t) => r.before.some((b) => b.id === t.note.id)));
    setPick(new Set());
    tell({ id: 'many', at: 0, text: TX.laterManyDone(r.before.length, TX.dayShort(shiftDay(today, 1)), picked.length - r.before.length), many: r.before });
    focusMsg();
  };
  // V297: „Fällig am …“ und „Zuständig“ für alle gewählten – Auswahl bleibt, damit beides nacheinander geht
  const patchMany = (patch: TasksPatch, done: (n: number, rest: number) => string) => {
    if (!picked.length) return;
    const r = patchTasks(ws, picked.map((t) => t.note.id), patch);
    if (!r.before.length) return (tell({ id: 'many', at: 0, text: TX.patchNone }), focusMsg());
    p.onPatchMany?.(picked.filter((t) => r.before.some((b) => b.id === t.note.id)), patch);
    tell({ id: 'many', at: 0, text: done(r.before.length, picked.length - r.before.length), many: r.before });
    focusMsg();
  };
  const uncheck = () => {
    if (msg?.undo) {
      const ids = spreadDone.current;
      msg.undo();
      tell(null);
      focusAfter.current = () => {
        const doc = grid.current?.ownerDocument ?? document;
        (doc.querySelector<HTMLElement>(`[data-task="${CSS.escape(ids[0] ?? '')}"]`) ?? doc.querySelector<HTMLElement>('.tdk__pickbtn'))?.focus();
      };
      return;
    }
    if (msg?.many) {
      const ids = msg.many.map((n) => n.id);
      p.onUncheckMany?.(msg.many);
      tell(null);
      // die Aufgaben sind wieder da – in der Auswahl wieder gewählt, Fokus auf die erste
      if (pick) setPick(new Set(ids));
      focusAfter.current = () => (grid.current?.ownerDocument ?? document).querySelector<HTMLElement>(`[data-task="${CSS.escape(ids[0])}"]`)?.focus();
      return;
    }
    if (!msg?.before) return;
    const id = msg.before.id;
    p.onUncheck?.(msg.before);
    tell(null);
    focusAfter.current = () => (grid.current?.ownerDocument ?? document).querySelector<HTMLElement>(`.tdk__check[data-task="${CSS.escape(id)}"]`)?.focus();
  };
  const msgItem = () =>
    msg && (
      <li key={`msg-${msg.id}`} ref={msgRef} className="tdk__msg dpj__msg" role="status">
        {msg.text}
        {(msg.before || msg.many || msg.undo) && (
          <button type="button" className="help__run" onClick={uncheck}>
            {TX.undo}
          </button>
        )}
        {msg.open && (
          <button type="button" className="help__run" onClick={() => (tell(null), p.onOpenTask(msg.open!))}>
            {TX.checkOpen}
          </button>
        )}
      </li>
    );
  // V284 (allgemeine Regel „Nach ‚mehr zeigen‘ geht es dort weiter, wo es Neues gibt“): der Knopf rutscht ans Ende der
  // langen Liste – der Fokus steht auf dem ersten neu gezeigten Eintrag; beim Kürzen bleibt er auf dem Knopf
  const toggleMore = (e: { currentTarget: HTMLElement }) => {
    const list = e.currentTarget.closest('ul');
    const opening = !more;
    setMore(opening);
    if (opening) window.setTimeout(() => list?.querySelectorAll<HTMLElement>('.tdk__duebtn')[DUE_MAX]?.focus(), 0);
    else window.setTimeout(() => list?.querySelector<HTMLElement>('.tdk__morebtn')?.focus(), 0);
  };
  const dueItems = (tip: boolean) => {
    const rows = (more ? dueList : dueList.slice(0, DUE_MAX)).map((t, i) => dueRow(t, tip, i));
    // V295: die Meldung steht dort, wo die abgehakte Zeile stand
    const m = msgItem();
    if (m) rows.splice(Math.min(msg!.at, rows.length), 0, m);
    return (
    <>
      {rows}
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
  };
  const showWheel = (
    <ModeWheel
      className="sheet__wheel tdk__show"
      label={TX.showLabel}
      value={show}
      onChange={(k) => setShow(k as TaskShow)}
      options={TASK_SHOW.map((k) => ({ id: k, name: TX.shows[k], hint: TX.showHints[k] }))}
    />
  );
  const sortWheel = dueList.length > 1 ? <SortWheel kind="tasks" value={sortBy} onChange={(v) => setSortBy(v as TaskSort)} /> : null;
  // V296: „Mehrere …“ neben dem Rad; in der Auswahl eine Leiste mit Zahl, „Erledigt“, „Auf morgen“, „Alle“ und „Fertig“
  const pickTools = canPick && (dueList.length > 0 || pick) ? (
    pick ? (
      <TaskPickBar
        ws={ws}
        today={today}
        count={picked.length}
        total={dueList.length}
        canLater={picked.some((t) => laterDue(t.note, today))}
        onCheck={checkMany}
        onLater={p.onPostponeMany ? laterMany : undefined}
        onDue={p.onPatchMany ? (day) => patchMany({ due: day }, (n, rest) => TX.dueManyDone(n, TX.dayShort(day), rest)) : undefined}
        onWho={p.onPatchMany ? (who) => patchMany({ assignee: who }, (n, rest) => TX.whoManyDone(n, personName(ws, who), rest)) : undefined}
        onSpread={p.dispatch ? () => setSpreadIds(picked.map((t) => t.note.id)) : undefined}
        onAll={() => setPick(new Set(dueList.map((t) => t.note.id)))}
        onNone={() => setPick(new Set())}
        onEnd={endPick}
      />
    ) : (
      <button type="button" className="tdk__pickbtn help__run" onClick={startPick} title={TX.pickModeHint} aria-label={TX.pickModeHint}>
        {TX.pickMode}
      </button>
    )
  ) : null;
  // V322 (F-276): Dialog „Verteilen …“ ohne Sheet – verteilt nur die Auswahl, speichert keinen Plan
  const spreadDone = useRef<string[]>([]);
  const spreadDlg =
    spreadIds && p.dispatch ? (
      <SpreadDialog
        ws={ws}
        dispatch={p.dispatch}
        ids={spreadIds}
        pick={spreadIds}
        name={TX.all}
        onClose={() => setSpreadIds(null)}
        onDone={(text, undo) => {
          spreadDone.current = spreadIds;
          tell({ id: 'many', at: 0, text, undo });
          focusMsg();
        }}
      />
    ) : null;
  const noneText = q && dueList.length === 0 && taskList(ws, show, today).length > 0 ? TX.noneMatch : show === 'soon' ? TX.noneSoon : show === 'open' ? TX.noneOpen : TX.noneDue;
  const dueRow = (t: DueTask, tip: boolean, at: number) => {
    const w = dueWhen(t.due, today);
    const day = w.k === 'none' ? '' : TX.dayShort(w.day);
    // V292 (Regel „Eine Aufgabe zeigt, woher sie kommt“): kommt die Aufgabe aus einem Punkt einer Notiz, steht sie dabei
    const from = originTitle(ws, t.note.id, NOTE_TEXT.untitled);
    const line = TX.taskLine(t.title, t.sheet.name, TX.when(w.k, day), flagsOf(t), from);
    // V295: nur Überfälliges und heute Fälliges lässt sich auf morgen schieben
    const canLater = !pick && !!p.onPostpone && (w.k === 'late' || w.k === 'today');
    const on = !!pick?.has(t.note.id);
    return (
      <li key={t.note.id} className={p.onCheck || canLater ? `tdk__row${canLater ? ' tdk__row--later' : ''}${on ? ' is-picked' : ''}` : undefined}>
        {/* V296: in der Mehrfachauswahl wird das Kästchen zur Wahl (☑︎ gewählt) – abgehakt wird erst mit „Erledigt“ */}
        {pick && (
          <button type="button" role="checkbox" aria-checked={on} className="tdk__check tdk__pick" data-task={t.note.id} onClick={() => togglePick(t.note.id)} title={TX.pickRow(t.title)} aria-label={TX.pickRow(t.title)}>
            <span aria-hidden="true">{on ? '☑︎' : '☐︎'}</span>
          </button>
        )}
        {!pick && p.onCheck && (
          <button type="button" className="tdk__check" data-task={t.note.id} onClick={() => check(t, at)} title={TX.check(t.title)} aria-label={TX.check(t.title)}>
            <span aria-hidden="true">☐︎</span>
          </button>
        )}
        <button type="button" className={`tdk__duebtn${t.late ? ' is-late' : ''}`} onClick={() => p.onOpenTask(t)} onKeyDown={(e) => p.onCheck && !pick && e.key === 'Enter' && (e.ctrlKey || e.metaKey) && (e.preventDefault(), check(t, at))} aria-label={p.onCheck ? `${line}. ${TX.checkKey}` : line} title={tip ? line : undefined}>
          <span className="tdk__duetitle">
            {t.title}
            {t.note.important && <span className="sign sign--imp tdk__flag">{TX.imp}</span>}
            {t.note.urgent && <span className="sign sign--urg tdk__flag">{TX.urg}</span>}
            {t.note.repeat && <span className="sign tdk__flag" title={DUE_TEXT.repeatSignHint(repeatWord(t.note))}><span aria-hidden="true">↻</span> {repeatWord(t.note)}</span>}
            {/* V304 (Doc V303 C8): Kommentare, Erwähnungen, Laufband wie in den Listen */}
            <CommentSigns ws={ws} n={t.note} ticker={false} />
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
        {canLater && (
          <button type="button" className="tdk__later" onClick={() => postpone(t, at)} title={TX.laterHint(t.title)} aria-label={TX.laterHint(t.title)}>
            <span aria-hidden="true">→</span> {TX.later}
          </button>
        )}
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
          {/* V330: ohne Liste führen die Zahlen per Klick/Enter direkt ins Cockpit „Aufgaben“ */}
          {(due.overdue.length > 0 || due.today.length > 0) &&
            (p.onOverview ? (
              <button type="button" className="tdk__pillbtn" onClick={p.onOverview} title={TX.overviewHint}>
                {due.overdue.length > 0 && <span className="tdk__pill tdk__pill--late">{TX.overdue(due.overdue.length)}</span>}
                {due.today.length > 0 && <span className="tdk__pill">{TX.today(due.today.length)}</span>}
              </button>
            ) : (
              <>
                {due.overdue.length > 0 && <span className="tdk__pill tdk__pill--late">{TX.overdue(due.overdue.length)}</span>}
                {due.today.length > 0 && <span className="tdk__pill">{TX.today(due.today.length)}</span>}
              </>
            ))}
        </h2>
        {/* V329 (Enrico 07.12. „Diese Auflistung brauchen wir da eigentlich nicht. Gleiches gibt es doch auch im Cockpit.
            Hier nimmt sie nur Platz weg“): im Streifen nur noch Titel und Zahlen – die Liste steht im Cockpit „Aufgaben“
            (Knopf „Übersicht“, Alt/⌥+B). Die Pads darunter bekommen die Höhe. */}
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
          {sortWheel}
          {pickTools}
          {spreadDlg}
        </div>
        {dueList.length === 0 && !msg ? (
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
