/**
 * V186 (F-90/F-107, Option B, T1–T10): Fokus-Timer in der Kopfleiste. Läuft frei oder auf einer Karte; beim Stopp,
 * bei „Pause jetzt“ und am Ende der Fokus-Phase bucht er die gelaufenen Minuten in „Aufwand – Ist“ der Karte –
 * Meldung am Ort (unter dem Knopf) mit „Rückgängig“. Stand und Dauer liegen auf diesem Gerät (localStorage),
 * im Testmodus nirgends. Während der Fokus-Phase dunkelt er auf Wunsch den Rest ab (T4, Klasse `es-focusing`).
 */
import { type CSSProperties, type Dispatch, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import * as FT from '../workspace/focusTimer';
import * as No from '../workspace/notes';
import { ruleOn } from '../workspace/rules';
import { FOCUS_TIMER_TEXT as T, NOTE_TEXT, TIME_TEXT as TT } from '../workspace/terms';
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
}

function load(): Store {
  const base: Store = { cfg: FT.FOCUS_DEFAULT, dim: true };
  if (PROBE) return base;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw) return base;
    const t = FT.cleanTimer(raw.t);
    return { ...(t ? { t } : {}), cfg: FT.cleanCfg(raw.cfg), dim: raw.dim !== false };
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
export const startFocusOn = (note?: string) => startHandler?.(note);
export const openFocusTimer = () => openHandler?.();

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
    const t = FT.startFocus(prev, at, state.cfg, note);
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
  openHandler = () => setOpen(true);
  useEffect(
    () => () => {
      startHandler = null;
      openHandler = null;
    },
    [],
  );

  // Uhr: jede Sekunde ein Schritt (Phasenende, Pausenregel)
  const running = !!s.t && s.t.heldAt === undefined;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      const t = state.t;
      if (!t) return;
      const step = FT.tick(t, at, state.cfg, ruleOn(wsRef.current, 'pause'));
      if (step.event === 'focusEnd' && step.t) {
        apply(step, T.pauseStart(Math.round(step.t.length / FT.MIN), FT.isLongPause(step.t, state.cfg)));
      } else if (step.event === 'pauseEnd') {
        apply({}, T.pauseEnd);
      } else if (step.event === 'break') {
        setStore({ ...state, t: step.t });
        say({ text: T.breakHint });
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

  // Gebundene Karte gelöscht → Timer läuft frei weiter
  useEffect(() => {
    if (s.t?.note && !No.noteById(ws, s.t.note)) {
      const { note: _n, ...rest } = s.t;
      setStore({ ...state, t: rest });
    }
  }, [ws, s.t]);

  useEffect(() => {
    if (open) window.setTimeout(() => pop.current?.querySelector<HTMLElement>('button, input')?.focus(), 0);
  }, [open]);
  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };

  // Ort von Fenster und Meldung: unter dem Knopf; liegt der Knopf im Überlauf (»), unter dem Überlauf-Knopf bzw. der Kopfleiste
  const [at, setAt] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open && !msg) return;
    const place = () => {
      const b = btn.current?.getBoundingClientRect();
      const r = b && b.width > 0 ? b : (document.querySelector('.toolbar .ovf__knob, .toolbar')?.getBoundingClientRect() ?? null);
      if (!r) return;
      const w = Math.min(320, window.innerWidth - 16);
      const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
      setAt({ top: r.bottom + 6, left, width: w });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, msg]);

  const t = s.t;
  const phaseWord = t ? (FT.isLongPause(t, s.cfg) ? T.phase.long : T.phase[t.phase]) : '';
  const left = t ? FT.clock(FT.remaining(t, now)) : '';
  const cardTitle = t?.note ? titleOf(t.note) : '';
  const setCfg = (k: keyof FT.FocusCfg, v: string) => setStore({ ...state, cfg: FT.cleanCfg({ ...state.cfg, [k]: Number(v) }) });
  const label = t ? `${T.title}: ${phaseWord}, ${T.left(left)}${t.heldAt !== undefined ? `, ${T.held}` : ''}${cardTitle ? `, ${T.on(cardTitle)}` : ''}` : T.title;

  return (
    <span className="tb-ft" data-ovf-keep={t ? '' : undefined}>
      <button
        ref={btn}
        type="button"
        className={`tb-ft__btn${t ? ` is-${t.phase}` : ''}${t?.heldAt !== undefined ? ' is-held' : ''}`}
        onClick={() => (open ? close() : setOpen(true))}
        title={t ? label : T.buttonTip}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-keyshortcuts="Alt+O"
      >
        <Icon name={t?.phase === 'pause' ? 'pause' : 'focus'} size={15} />
        {t ? (
          <>
            <span className="tb-ft__clock">{left}</span>
            {cardTitle && <span className="tb-ft__card">{cardTitle}</span>}
          </>
        ) : (
          <span className="tb-ft__name">{T.button}</span>
        )}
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
                <button type="button" onClick={() => setStore({ ...state, t: t.heldAt !== undefined ? FT.resume(t, Date.now()) : FT.hold(t, Date.now()) })}>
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
    </span>
  );
}
