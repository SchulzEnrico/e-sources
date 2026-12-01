/**
 * V186 (F-90/F-107, Option B, T1–T10): Fokus-Timer in der Kopfleiste. Läuft frei oder auf einer Karte; beim Stopp,
 * bei „Pause jetzt“ und am Ende der Fokus-Phase bucht er die gelaufenen Minuten in „Aufwand – Ist“ der Karte –
 * Meldung am Ort (unter dem Knopf) mit „Rückgängig“. Stand und Dauer liegen auf diesem Gerät (localStorage),
 * im Testmodus nirgends. Während der Fokus-Phase dunkelt er auf Wunsch den Rest ab (T4, Klasse `es-focusing`).
 * V196 (F-90 Rest, F-91; Doc V195 M1–M11): bis zu 5 Timer – neben dem Fokus-Timer Countdowns und ein gemeinsamer Timer
 * (`more`, ebenfalls auf dem Gerät). Die Uhr zeigt den vordersten Timer, „+n“ (Alt/⌥+R) öffnet die Liste aller Timer
 * am Ort. Eigene Timer-Regeln (Cockpit › Regeln › Zeit) gelten für Fokus und gemeinsam (`TM.breakMarks`, `TM.cfgFor`).
 */
import { type CSSProperties, type Dispatch, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import * as FT from '../workspace/focusTimer';
import * as No from '../workspace/notes';
import { ruleOn } from '../workspace/rules';
import * as TM from '../workspace/timers';
import { newId } from '../workspace/workspace';
import { FOCUS_TIMER_TEXT as T, NOTE_TEXT, TIME_TEXT as TT, TIMERS_TEXT as TX } from '../workspace/terms';
import * as Ps from '../workspace/persons';
import * as TSh from '../workspace/timeSheet';
import { askStampIn } from './TimeSheet';
import { PROBE } from '../workspace/probe';
import { noticeLater } from '../workspace/flash';
import { Icon } from './Icon';

const KEY = 'es-focus-timer-v1';

interface Store {
  t?: FT.FocusTimer;
  cfg: FT.FocusCfg;
  dim: boolean;
  /** V196: weitere Timer (Countdowns, gemeinsamer Timer) und Ton am Ende eines Countdowns (ab Werk aus). */
  more: TM.ExtraTimer[];
  sound: boolean;
}

function load(): Store {
  const base: Store = { cfg: FT.FOCUS_DEFAULT, dim: true, more: [], sound: false };
  if (PROBE) return base;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw) return base;
    const t = FT.cleanTimer(raw.t);
    return { ...(t ? { t } : {}), cfg: FT.cleanCfg(raw.cfg), dim: raw.dim !== false, more: TM.cleanMore(raw.more).slice(0, TM.MAX_TIMERS - (t ? 1 : 0)), sound: raw.sound === true };
  } catch {
    return base;
  }
}

let state: Store = load();
const subs = new Set<() => void>();
function setStore(next: Store) {
  state = next;
  if (!PROBE) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* Speicher voll oder gesperrt – Timer läuft trotzdem */
    }
  }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const snap = () => state;
/** Für Karten: Stand des Timers lesen (läuft er auf mir?). */
export const useFocusTimer = () => useSyncExternalStore(subscribe, snap);

/** Vom Bauteil in der Kopfleiste gesetzt: Start auf einer Karte (NoteTab, Alt/⌥+O) und Öffnen. */
let startHandler: ((note?: string) => void) | null = null;
let openHandler: (() => void) | null = null;
let listHandler: (() => void) | null = null;
export const startFocusOn = (note?: string) => startHandler?.(note);
export const openFocusTimer = () => openHandler?.();
/** V196 (M4): Alt/⌥+R – Liste aller Timer öffnen. */
export const openTimerList = () => listHandler?.();

/** M6: kurzer Ton am Ende eines Countdowns (nur, wenn eingeschaltet). */
function beep() {
  try {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const ctx = new C();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
    window.setTimeout(() => void ctx.close(), 900);
  } catch {
    /* kein Ton möglich */
  }
}

/** Satz zum Pausenhinweis: eingebaute 90 wie bisher, eigene Schwelle mit ihrer Zahl. */
const breakText = (min?: number) => (!min || min === FT.BREAK_AFTER ? T.breakHint : TX.breakAt(min));

interface Msg {
  text: string;
  undo?: () => void;
  /** V187 (Z11): zweiter Knopf, z. B. „Kommen“ stempeln */
  act?: { label: string; run: () => void };
}

export function FocusTimer({ ws, dispatch }: { ws: Workspace; dispatch: Dispatch<Action> }) {
  const s = useFocusTimer();
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const msgT = useRef(0);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const popId = useId();
  // V196: Liste aller Timer
  const [list, setList] = useState(false);
  const listBtn = useRef<HTMLButtonElement>(null);
  // V197: wer vor dem Öffnen der Liste den Fokus hatte (z. B. Alt/⌥+R im Cockpit) – bekommt ihn beim Schließen zurück
  const listFrom = useRef<HTMLElement | null>(null);
  const listPop = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [free, setFree] = useState({ name: '', min: '10' });
  const [team, setTeam] = useState<{ name: string; people: string[]; note: string } | null>(null);
  const wsRef = useRef(ws);
  wsRef.current = ws;

  const titleOf = (id?: string) => {
    const n = id ? No.noteById(wsRef.current, id) : undefined;
    return n ? No.titleOf(n) || NOTE_TEXT.untitled : '';
  };
  const say = (m: Msg | null) => {
    window.clearTimeout(msgT.current);
    setMsg(m);
    if (m) msgT.current = noticeLater(() => setMsg(null), m.undo || m.act ? 4 : 2);
  };
  useEffect(() => () => window.clearTimeout(msgT.current), []);

  /** Buchung ausführen und am Ort melden; `extra` = Satz davor (Phasenende, Stopp). */
  const apply = (step: FT.Step, extra?: string) => {
    const at = Date.now();
    if (step.book && No.noteById(wsRef.current, step.book.note)) {
      const { note, min } = step.book;
      dispatch({ type: 'focusBook', id: note, min, now: at });
      const text = `${extra ? `${extra} ` : ''}${T.booked(min, titleOf(note))}`;
      say({ text, undo: () => (dispatch({ type: 'focusUnbook', id: note, min }), say({ text: T.unbooked })) });
    } else if (extra) say({ text: extra });
    setStore({ ...state, ...(step.t ? { t: step.t } : { t: undefined }) });
  };

  const start = (note?: string) => {
    const at = Date.now();
    const prev = state.t;
    let step: FT.Step = {};
    if (prev && prev.phase === 'focus') step = FT.stop(prev, at);
    const t = FT.startFocus(prev, at, cfgOf('focus'), note);
    if (step.book && No.noteById(wsRef.current, step.book.note)) {
      const { note: b, min } = step.book;
      dispatch({ type: 'focusBook', id: b, min, now: at });
      say({ text: `${T.booked(min, titleOf(b))} ${note ? T.replaced(titleOf(note)) : ''}`.trim(), undo: () => dispatch({ type: 'focusUnbook', id: b, min }) });
    } else if (note && prev) say({ text: T.replaced(titleOf(note)) });
    // V187 (Z11): erster Fokus am Tag ohne Stempel → „Kommen“ am Ort anbieten
    else if (askStampIn(wsRef.current, at)) {
      const me = Ps.meId(wsRef.current);
      say({ text: TT.askIn(TSh.timeOf(at)), act: { label: TT.stamp.in, run: () => (dispatch({ type: 'clock', op: { k: 'stamp', person: me, kind: 'in', at: TSh.timeOf(at) }, now: Date.now() }), say({ text: TT.stamped(TT.stamp.in, TSh.timeOf(at)) })) } });
    }
    setStore({ ...state, t });
    setNow(at);
  };
  startHandler = start;
  openHandler = () => (setList(false), setOpen(true));
  listHandler = () => (setOpen(false), setList(true));
  useEffect(
    () => () => {
      startHandler = null;
      openHandler = null;
      listHandler = null;
    },
    [],
  );

  /** Dauer und Pausenschwellen je Art – mit den eigenen Timer-Regeln (Cockpit › Regeln › Zeit). */
  const isOn = (id: string) => ruleOn(wsRef.current, id);
  function cfgOf(kind: 'focus' | 'team') {
    return TM.cfgFor(wsRef.current, kind, state.cfg, isOn);
  }
  const marksOf = (kind: 'focus' | 'team') => TM.breakMarks(wsRef.current, kind, isOn);

  /** M10: gemeinsamer Timer bucht je Teilnehmer; Meldung am Ort mit „Rückgängig“. */
  const applyTeam = (tm: TM.TeamTimer, book: FT.Step['book'], extra?: string) => {
    if (book && No.noteById(wsRef.current, book.note)) {
      const { note, min } = book;
      dispatch({ type: 'teamBook', id: note, min, people: tm.people, now: Date.now() });
      const text = `${extra ? `${extra} ` : ''}${TX.teamBooked(min, tm.people.length, titleOf(note))}`;
      say({ text, undo: () => (dispatch({ type: 'teamUnbook', id: note, min, people: tm.people }), say({ text: T.unbooked })) });
    } else if (extra) say({ text: extra });
  };
  const setMore = (more: TM.ExtraTimer[]) => setStore({ ...state, more });
  const swap = (id: string, next?: TM.ExtraTimer) => setMore(next ? state.more.map((m) => (m.id === id ? next : m)) : state.more.filter((m) => m.id !== id));
  const nameOf = (m: TM.ExtraTimer) => m.name || TX.kinds[m.kind];

  /** Schritt der weiteren Timer (jede Sekunde). */
  const tickMore = (at: number) => {
    if (!state.more.length) return;
    let changed = false;
    const next: TM.ExtraTimer[] = [];
    for (const m of state.more) {
      if (m.kind === 'count') {
        const r = TM.countTick(m, at);
        if (r.event === 'warn') say({ text: TX.warn(nameOf(m)) });
        if (r.event === 'done') {
          say({ text: TX.done(nameOf(m)) });
          if (state.sound) beep();
        }
        if (r.c) next.push(r.c);
        if (r.c !== m) changed = true;
      } else {
        const r = TM.teamTick(m, at, cfgOf('team'), marksOf('team'));
        if (r.event === 'focusEnd' && r.t) applyTeam(m, r.book, T.pauseStart(Math.round(r.t.length / FT.MIN), FT.isLongPause(r.t, cfgOf('team'))));
        else if (r.event === 'pauseEnd') say({ text: TX.teamNext });
        else if (r.event === 'break') say({ text: `${nameOf(m)}: ${breakText(r.breakMin)}` });
        if (r.t) next.push(r.t);
        if (r.t !== m) changed = true;
      }
    }
    if (changed) setMore(next);
  };

  const addCount = (name: string, min: number) => {
    if (!TM.canAdd(state.t, state.more)) return say({ text: TX.full });
    const c = TM.newCount(newId(), name, min, Date.now());
    setMore([...state.more, c]);
    say({ text: TX.started(c.name, Math.round(c.length / FT.MIN)) });
    setNow(Date.now());
  };
  // S10 (V214): „Daily starten (15 min)“ aus der Ansicht „Backlog“ – Countdown mit Namen
  const addCountRef = useRef(addCount);
  addCountRef.current = addCount;
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ name?: string; min?: number }>).detail;
      if (d && typeof d.min === 'number') addCountRef.current(String(d.name ?? ''), d.min);
    };
    window.addEventListener(TM.TIMER_COUNT_EVENT, on);
    return () => window.removeEventListener(TM.TIMER_COUNT_EVENT, on);
  }, []);
  // V197: freier Countdown – nach dem Start ist das Namensfeld wieder leer
  const addFree = () => {
    if (!TM.canAdd(state.t, state.more)) return say({ text: TX.full });
    addCount(free.name.trim() || TX.free, Number(free.min) || 10);
    setFree({ ...free, name: '' });
  };
  const startTeam = () => {
    if (!team) return;
    if (!TM.canAdd(state.t, state.more)) return say({ text: TX.full });
    if (state.more.some((m) => m.kind === 'team')) return say({ text: TX.teamOne });
    const me = Ps.meId(wsRef.current);
    const people = [me, ...team.people.filter((x) => x !== me)];
    const tm = TM.newTeam(newId(), team.name || TX.kinds.team, people, Date.now(), cfgOf('team'), team.note || undefined);
    setMore([...state.more, tm]);
    setTeam(null);
    say({ text: TX.teamStarted(tm.name, people.length) });
    setNow(Date.now());
  };

  // Uhr: jede Sekunde ein Schritt (Phasenende, Pausenregel)
  const running = (!!s.t && s.t.heldAt === undefined) || s.more.some((m) => m.heldAt === undefined);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      tickMore(at);
      const t = state.t;
      if (!t) return;
      const step = FT.tick(t, at, cfgOf('focus'), marksOf('focus'));
      if (step.event === 'focusEnd' && step.t) {
        apply(step, T.pauseStart(Math.round(step.t.length / FT.MIN), FT.isLongPause(step.t, cfgOf('focus'))));
      } else if (step.event === 'pauseEnd') {
        apply({}, T.pauseEnd);
      } else if (step.event === 'break') {
        setStore({ ...state, t: step.t });
        say({ text: breakText(step.breakMin) });
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // T4: Rest abdunkeln, solange eine Fokus-Phase läuft
  const dimOn = !!s.t && s.t.phase === 'focus' && s.t.heldAt === undefined && s.dim;
  useEffect(() => {
    document.documentElement.classList.toggle('es-focusing', dimOn);
    return () => document.documentElement.classList.remove('es-focusing');
  }, [dimOn]);

  // Gebundene Karte gelöscht → Timer läuft frei weiter (auch der gemeinsame)
  useEffect(() => {
    if (s.t?.note && !No.noteById(ws, s.t.note)) {
      const { note: _n, ...rest } = s.t;
      setStore({ ...state, t: rest });
    }
    const lost = s.more.find((m) => m.kind === 'team' && m.note && !No.noteById(ws, m.note));
    if (lost) {
      const { note: _n, ...rest } = lost as TM.TeamTimer;
      swap(lost.id, rest as TM.TeamTimer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws, s.t, s.more]);

  useEffect(() => {
    if (open) window.setTimeout(() => pop.current?.querySelector<HTMLElement>('button, input')?.focus(), 0);
  }, [open]);
  useEffect(() => {
    if (list) {
      const a = document.activeElement as HTMLElement | null;
      listFrom.current = a && a !== document.body && !a.closest('.tb-tl') ? a : null;
    }
    if (list) window.setTimeout(() => listPop.current?.querySelector<HTMLElement>('.tb-tl__rows button, .tb-tl__add button')?.focus(), 0);
  }, [list]);
  // V197: Fokus bleibt in der Liste, wenn ihr Inhalt wechselt (z. B. 5. Timer → Formular verschwindet)
  useEffect(() => {
    if (!list) return;
    const box = listPop.current;
    if (!box || box.contains(document.activeElement)) return;
    const a = document.activeElement;
    if (a && a !== document.body) return;
    box.querySelector<HTMLElement>('.tb-tl__rows button, .tb-tl__add button, .tb-ft__x')?.focus();
  }, [list, s.more.length, !!s.t, team === null]);
  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };
  const closeList = () => {
    setList(false);
    setTeam(null);
    const back = listFrom.current;
    listFrom.current = null;
    (back && back.isConnected ? back : (listBtn.current ?? btn.current))?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  const onListKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (team) {
      setTeam(null);
      window.setTimeout(() => listPop.current?.querySelector<HTMLElement>('.tb-tl__teambtn')?.focus(), 0);
    } else closeList();
  };

  // Ort von Fenster und Meldung: unter dem Knopf; liegt der Knopf im Überlauf (»), unter dem Überlauf-Knopf bzw. der Kopfleiste
  const [at, setAt] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open && !msg && !list) return;
    const place = () => {
      const b = btn.current?.getBoundingClientRect();
      const r = b && b.width > 0 ? b : ((document.querySelector('.toolbar button.tb-clock') ?? document.querySelector('.toolbar .ovf__knob, .toolbar'))?.getBoundingClientRect() ?? null);
      if (!r) return;
      const w = Math.min(320, window.innerWidth - 16);
      const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
      setAt({ top: r.bottom + 6, left, width: w });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, msg, list]);

  const t = s.t;
  const phaseWord = t ? (FT.isLongPause(t, s.cfg) ? T.phase.long : T.phase[t.phase]) : '';
  const left = t ? FT.clock(FT.remaining(t, now)) : '';
  const cardTitle = t?.note ? titleOf(t.note) : '';
  const setCfg = (k: keyof FT.FocusCfg, v: string) => setStore({ ...state, cfg: FT.cleanCfg({ ...state.cfg, [k]: Number(v) }) });
  // V196 (M4): ohne Fokus-Timer zeigt die Uhr den Timer, der als Nächstes abläuft
  const front = !t && s.more.length ? [...s.more].sort((a, b) => FT.remaining(a, now) - FT.remaining(b, now))[0] : undefined;
  const others = s.more.length - (front ? 1 : 0);
  const frontLeft = front ? FT.clock(FT.remaining(front, now)) : '';
  const rowLabel = (m: TM.ExtraTimer) => TX.row(TX.kinds[m.kind], m.name && m.name !== TX.kinds[m.kind] ? `„${m.name}“` : '', FT.clock(FT.remaining(m, now)), m.heldAt !== undefined).replace(/\s+:/, ':');
  const label = t
    ? `${T.title}: ${phaseWord}, ${T.left(left)}${t.heldAt !== undefined ? `, ${T.held}` : ''}${cardTitle ? `, ${T.on(cardTitle)}` : ''}`
    : front
      ? rowLabel(front)
      : T.title;
  const all = TM.countAll(t, s.more);
  const people = Ps.personList(ws);
  const me = Ps.meId(ws);
  const cards = (ws.notes ?? []).filter((n) => n.state !== 'done' && n.state !== 'archived').slice(-200).reverse();
  // V197: Uhr sofort neu stellen – sonst springt die Restzeit nach „Weiter“ kurz um 1 s
  const toggleHold = (m: TM.ExtraTimer) => {
    const at = Date.now();
    swap(m.id, m.heldAt !== undefined ? FT.resume(m, at) : FT.hold(m, at));
    setNow(at);
  };
  const endExtra = (m: TM.ExtraTimer) => {
    if (m.kind === 'team') {
      const step = TM.teamStop(m, Date.now());
      swap(m.id);
      applyTeam(m, step.book, step.book ? TX.ended(nameOf(m)) : TX.ended(nameOf(m)));
    } else {
      swap(m.id);
      say({ text: TX.ended(nameOf(m)) });
    }
    window.setTimeout(() => listPop.current?.querySelector<HTMLElement>('.tb-tl__rows button, .tb-tl__add button')?.focus(), 0);
  };

  return (
    <span className="tb-ft tb-ft--inclock">
      <button
        ref={btn}
        type="button"
        className={`tb-ft__btn${t ? ` is-${t.phase}` : ''}${t?.heldAt !== undefined ? ' is-held' : ''}`}
        onClick={() => (front ? (list ? closeList() : (setOpen(false), setList(true))) : open ? close() : (setList(false), setOpen(true)))}
        title={t ? label : T.buttonTip}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={front ? list : open}
        aria-controls={front ? (list ? listId : undefined) : open ? popId : undefined}
        aria-keyshortcuts={front ? 'Alt+R' : 'Alt+O'}
      >
        <Icon name={t?.phase === 'pause' ? 'pause' : front ? (front.kind === 'team' ? 'catPeople' : 'clock') : 'focus'} size={15} />
        {front ? (
          <>
            <span className="tb-ft__clock">{frontLeft}</span>
            <span className="tb-ft__card">{nameOf(front)}</span>
          </>
        ) : t ? (
          <>
            <span className="tb-ft__clock">{left}</span>
            {cardTitle && <span className="tb-ft__card">{cardTitle}</span>}
          </>
        ) : (
          <span className="tb-ft__name">{T.button}</span>
        )}
      </button>
      <button
        ref={listBtn}
        type="button"
        className={`tb-ft__more${(t ? s.more.length : others) ? ' is-on' : ''}`}
        onClick={() => (list ? closeList() : (setOpen(false), setList(true)))}
        title={(t ? s.more.length : others) ? TX.moreTip(t ? s.more.length : others) : TX.listTip}
        aria-label={(t ? s.more.length : others) ? TX.moreTip(t ? s.more.length : others) : TX.listTip}
        aria-haspopup="dialog"
        aria-expanded={list}
        aria-controls={list ? listId : undefined}
        aria-keyshortcuts="Alt+R"
      >
        {(t ? s.more.length : others) ? TX.more(t ? s.more.length : others) : <Icon name="plus" size={11} />}
      </button>
      {msg &&
        createPortal(
        <span className="tb-ft__msg" role="status" style={at}>
          {msg.text}
          {msg.undo && (
            <button type="button" onClick={msg.undo}>
              {T.undo}
            </button>
          )}
          {msg.act && (
            <button type="button" onClick={msg.act.run}>
              {msg.act.label}
            </button>
          )}
        </span>,
          document.body,
        )}
      {open &&
        createPortal(
        <div ref={pop} id={popId} className="tb-ft__pop" role="dialog" aria-label={T.title} onKeyDown={onKey} style={msg ? { ...at, top: (Number(at.top) || 0) + 44 } : at}>
          <p className="tb-ft__head">
            <strong>{T.title}</strong>
            <button type="button" className="tb-ft__x" aria-label={T.close} onClick={close}>
              <Icon name="close" size={12} />
            </button>
          </p>
          {t ? (
            <>
              <p className="tb-ft__state">
                <strong>{phaseWord}</strong> · {T.left(left)}
                {t.heldAt !== undefined && ` · ${T.held}`}
                <br />
                {cardTitle ? T.on(cardTitle) : T.freeOn}
              </p>
              <p className="tb-ft__row">
                <button
                  type="button"
                  onClick={() => {
                    const at = Date.now();
                    setStore({ ...state, t: t.heldAt !== undefined ? FT.resume(t, at) : FT.hold(t, at) });
                    setNow(at);
                  }}
                >
                  <Icon name={t.heldAt !== undefined ? 'play' : 'pause'} size={12} /> {t.heldAt !== undefined ? T.resume : T.hold}
                </button>
                {t.phase === 'focus' ? (
                  <button type="button" onClick={() => apply(FT.toPause(t.heldAt !== undefined ? FT.resume(t, Date.now()) : t, Date.now(), state.cfg))}>
                    {T.pauseNow}
                  </button>
                ) : (
                  <button type="button" onClick={() => start(t.note)}>
                    {T.skip}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const step = FT.stop(t, Date.now());
                    apply(step, step.book ? undefined : t.phase === 'focus' && t.note ? T.nothing : T.stopped);
                  }}
                >
                  <Icon name="stop" size={12} /> {T.stop}
                </button>
              </p>
              <p className="tb-ft__hint">{T.round(t.phase === 'focus' ? (t.rounds % s.cfg.every) + 1 : t.rounds % s.cfg.every || s.cfg.every, s.cfg.every)}</p>
            </>
          ) : (
            <>
              <p className="tb-ft__hint">{T.explain}</p>
              <p className="tb-ft__row">
                <button type="button" onClick={() => start()}>
                  <Icon name="play" size={12} /> {T.start(s.cfg.focus)}
                </button>
              </p>
              <p className="tb-ft__hint">
                {T.free} {T.onCard}
              </p>
            </>
          )}
          <fieldset className="tb-ft__cfg">
            <legend>{T.settings}</legend>
            {(['focus', 'pause', 'long'] as const).map((k) => (
              <label key={k}>
                {T[k]}
                <input type="number" min={1} max={k === 'focus' ? 180 : 90} value={s.cfg[k]} onChange={(e) => setCfg(k, e.target.value)} />
              </label>
            ))}
          </fieldset>
          <label className="tb-ft__dim">
            <input type="checkbox" checked={s.dim} onChange={(e) => setStore({ ...state, dim: e.target.checked })} />
            {T.dim}
          </label>
        </div>,
          document.body,
        )}
      {list &&
        createPortal(
          <div ref={listPop} id={listId} className="tb-ft__pop tb-tl" role="dialog" aria-label={TX.list} onKeyDown={onListKey} style={msg ? { ...at, top: (Number(at.top) || 0) + 44 } : at}>
            <p className="tb-ft__head">
              <strong>{TX.list}</strong>
              <span className="tb-tl__count">
                {all} / {TM.MAX_TIMERS}
              </span>
              <button type="button" className="tb-ft__x" aria-label={TX.close} onClick={closeList}>
                <Icon name="close" size={12} />
              </button>
            </p>
            <p className="tb-ft__hint">{TX.intro}</p>
            {all === 0 ? (
              <p className="tb-ft__hint">{TX.none}</p>
            ) : (
              <ul className="tb-tl__rows">
                {t && (
                  <li className={`tb-tl__row is-focus${t.heldAt !== undefined ? ' is-held' : ''}`} aria-label={label}>
                    <span className="tb-tl__what">
                      <Icon name="focus" size={13} /> <strong>{TX.kinds.focus}</strong> · {phaseWord}
                      {cardTitle && <> · {T.on(cardTitle)}</>}
                    </span>
                    <span className="tb-tl__clock">{left}</span>
                    <span className="tb-tl__btns">
                      <button type="button" onClick={() => (setList(false), setOpen(true))}>
                        {T.title} …
                      </button>
                    </span>
                  </li>
                )}
                {s.more.map((m) => (
                  <li key={m.id} className={`tb-tl__row is-${m.kind}${m.heldAt !== undefined ? ' is-held' : ''}`} aria-label={rowLabel(m)}>
                    <span className="tb-tl__what">
                      <Icon name={m.kind === 'team' ? 'catPeople' : 'clock'} size={13} /> <strong>{nameOf(m)}</strong>
                      {m.kind === 'team' && (
                        <>
                          {' '}
                          · {FT.isLongPause(m, cfgOf('team')) ? T.phase.long : T.phase[m.phase]} ·{' '}
                          {TX.teamWho(m.people.map((id) => (id === me ? TX.you : (Ps.personById(ws, id)?.name ?? '?'))).join(', '))}
                          {m.note && <> · {T.on(titleOf(m.note))}</>}
                        </>
                      )}
                      {m.kind === 'count' && <> · {TX.kinds.count}</>}
                      {m.heldAt !== undefined && <> · {TX.held}</>}
                    </span>
                    <span className="tb-tl__clock">{FT.clock(FT.remaining(m, now))}</span>
                    <span className="tb-tl__btns">
                      <button type="button" onClick={() => toggleHold(m)}>
                        <Icon name={m.heldAt !== undefined ? 'play' : 'pause'} size={12} /> {m.heldAt !== undefined ? TX.resume : TX.hold}
                      </button>
                      {m.kind === 'team' &&
                        (m.phase === 'focus' ? (
                          <button
                            type="button"
                            onClick={() => {
                              const r = TM.teamToPause(m, Date.now(), cfgOf('team'));
                              if (r.t) swap(m.id, r.t);
                              applyTeam(m, r.book, r.t ? T.pauseStart(Math.round(r.t.length / FT.MIN), FT.isLongPause(r.t, cfgOf('team'))) : undefined);
                            }}
                          >
                            {T.pauseNow}
                          </button>
                        ) : (
                          <button type="button" onClick={() => swap(m.id, TM.teamSkip(m, Date.now(), cfgOf('team')))}>
                            {T.skip}
                          </button>
                        ))}
                      <button type="button" title={TX.endTip(nameOf(m))} aria-label={TX.endTip(nameOf(m))} onClick={() => endExtra(m)}>
                        <Icon name="stop" size={12} /> {TX.end}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {all >= TM.MAX_TIMERS ? (
              <p className="tb-ft__hint" role="note">
                {TX.full}
              </p>
            ) : (
              <div className="tb-tl__add">
                <fieldset className="tb-ft__cfg tb-tl__set">
                  <legend>{TX.newCount}</legend>
                  <p className="tb-ft__hint">{TX.newCountHint}</p>
                  <p className="tb-ft__row">
                    {TM.PRESETS.map((pr) => (
                      <button key={pr.id} type="button" title={TX.presetTip(TX.presets[pr.id], pr.min)} onClick={() => addCount(TX.presets[pr.id], pr.min)}>
                        {TX.presets[pr.id]} {pr.min} min
                      </button>
                    ))}
                  </p>
                  <p className="tb-ft__row tb-tl__free">
                    <label>
                      {TX.freeName}
                      <input value={free.name} placeholder={TX.freeNamePh} maxLength={40} onChange={(e) => setFree({ ...free, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addFree()} />
                    </label>
                    <label>
                      {TX.freeMin}
                      <input type="number" min={1} max={600} value={free.min} onChange={(e) => setFree({ ...free, min: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addFree()} />
                    </label>
                    <button type="button" onClick={addFree}>
                      <Icon name="play" size={12} /> {TX.freeStart}
                    </button>
                  </p>
                </fieldset>
                {s.more.some((m) => m.kind === 'team') ? (
                  <p className="tb-ft__hint">{TX.teamOne}</p>
                ) : team === null ? (
                    <p className="tb-ft__row">
                      <button type="button" className="tb-tl__teambtn" title={TX.newTeamHint} onClick={() => (setTeam({ name: '', people: [], note: '' }), window.setTimeout(() => listPop.current?.querySelector<HTMLElement>('#tb-tl-team-name')?.focus(), 0))}>
                        <Icon name="catPeople" size={12} /> {TX.newTeam}
                      </button>
                    </p>
                  ) : (
                    <fieldset className="tb-ft__cfg tb-tl__set tb-tl__team">
                      <legend>{TX.kinds.team}</legend>
                      <p className="tb-ft__hint">{TX.newTeamHint}</p>
                      <label className="tb-tl__line">
                        {TX.teamName}
                        <input id="tb-tl-team-name" value={team.name} placeholder={TX.teamNamePh} maxLength={40} onChange={(e) => setTeam({ ...team, name: e.target.value })} />
                      </label>
                      <div role="group" aria-label={TX.teamPeople} className="tb-tl__people">
                        <span className="tb-tl__lab">{TX.teamPeople}</span>
                        {people.filter((x) => x.id !== me).length === 0 && <span className="tb-ft__hint">{TX.teamNoPeople}</span>}
                        {people.map((x) => (
                          <label key={x.id}>
                            <input
                              type="checkbox"
                              checked={x.id === me || team.people.includes(x.id)}
                              disabled={x.id === me}
                              onChange={(e) => setTeam({ ...team, people: e.target.checked ? [...team.people, x.id] : team.people.filter((y) => y !== x.id) })}
                            />
                            {x.id === me && x.name.trim().toLowerCase() !== TX.me.toLowerCase() ? `${x.name} (${TX.me})` : x.name}
                          </label>
                        ))}
                      </div>
                      <label className="tb-tl__line">
                        {TX.teamCard}
                        <select value={team.note} onChange={(e) => setTeam({ ...team, note: e.target.value })}>
                          <option value="">{TX.teamCardNone}</option>
                          {cards.map((n) => (
                            <option key={n.id} value={n.id}>
                              {No.titleOf(n) || NOTE_TEXT.untitled}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className="tb-ft__row">
                        <button type="button" onClick={startTeam}>
                          <Icon name="play" size={12} /> {TX.teamStart(cfgOf('team').focus)}
                        </button>
                        <button type="button" onClick={() => (setTeam(null), window.setTimeout(() => listPop.current?.querySelector<HTMLElement>('.tb-tl__teambtn')?.focus(), 0))}>
                          {TX.cancel}
                        </button>
                      </p>
                    </fieldset>
                  )}
              </div>
            )}
            <label className="tb-ft__dim">
              <input type="checkbox" checked={s.sound} onChange={(e) => setStore({ ...state, sound: e.target.checked })} />
              <span>
                {TX.sound}
                <br />
                <span className="tb-ft__hint">{TX.soundHint}</span>
              </span>
            </label>
            <p className="tb-ft__hint">{TX.rulesHint}</p>
          </div>,
          document.body,
        )}
    </span>
  );
}
