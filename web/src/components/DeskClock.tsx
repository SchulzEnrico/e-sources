/**
 * V223 (Doc „Uhr mit Klapp-Anzeige, Timer und Kalender in der Kopfleiste“, Option B mit K2, U1–U11; Enrico 30.11. 22:50):
 * - Uhr auf der Mittelachse der Kopfleiste (U1): steht im Fluss der Mitte und rückt – soweit Platz ist – genau unter die
 *   Mitte der ganzen Leiste (`translateX`, nie über die Nachbarn). Klapptafeln im Glasknopf-Stil (U3), HH:MM, Sekunden und
 *   Datum wählbar (U2), unter 1600 px schlicht (U4, CSS). Läuft ein Timer, zeigt ein Balken unten seinen Fortschritt (U5).
 * - Klick, Enter oder Alt/⌥+D (U11) öffnet darunter das Blatt mit Rad „Timer · Kalender“ (U6, merkt sich die Wahl).
 * - Kalender K2 (U7–U9): Monat oder Woche, KW, Punkte je Art, Filter-Chips, Tagesliste, „+ Aufgabe“ / „+ Erinnerung“.
 * Einstellungen nur auf diesem Gerät (`es-desk-clock-v1`), im Testmodus nirgends. Meldungen am Ort, im Blatt.
 */
import { uiLocale } from '../workspace/lang';
import { type CSSProperties, type Dispatch, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Action } from '../workspace/useWorkspace';
import type { Note, Workspace } from '../workspace/types';
import * as DC from '../workspace/deskCalendar';
import * as FT from '../workspace/focusTimer';
import * as No from '../workspace/notes';
import { isoDay, isoWeek, shiftDay, shiftMonth } from '../workspace/kanbanViews';
import { CLOCK_TEXT as T } from '../workspace/terms';
import { PROBE } from '../workspace/probe';
import { noticeLater } from '../workspace/flash';
import { openFocusTimer, openTimerList, startFocusOn, useFocusTimer } from './FocusTimer';
import { toggleClock } from './TimeSheet';
import * as TS from '../workspace/timeSheet';
import * as Ps from '../workspace/persons';
import { TIME_TEXT } from '../workspace/terms';
import type { StampKind } from '../workspace/types';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';

const KEY = 'es-desk-clock-v1';
type Tab = 'timer' | 'cal';
interface Prefs {
  sec: boolean;
  /** V224 (Enrico: „Ein direkt angezeigtes Datum mit Tag wäre auch gut“): Wochentag und Datum neben der Uhr; neuer Schlüssel `day`, Standard an */
  day: boolean;
  /** V224 (Enrico 23:53 „Wochentag und Datum sollten getrennt auswählbar sein“): Datum getrennt vom Wochentag, Standard an */
  dat: boolean;
  tab: Tab;
  view: DC.CalView;
  kinds: DC.CalKind[];
}
function load(): Prefs {
  const base: Prefs = { sec: false, day: true, dat: true, tab: 'cal', view: 'month', kinds: [...DC.CAL_KINDS] };
  if (PROBE) return base;
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null;
    if (!r) return base;
    return { sec: r.sec === true, day: r.day !== false, dat: r.dat !== false, tab: r.tab === 'timer' ? 'timer' : 'cal', view: DC.parseCalView(r.view), kinds: [...DC.parseKinds(r.kinds)] };
  } catch {
    return base;
  }
}
function save(p: Prefs) {
  if (PROBE) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* Speicher gesperrt – Wahl gilt bis zum Neuladen */
  }
}

let openHandler: (() => void) | null = null;
/** Alt/⌥+D (U11): Blatt der Uhr öffnen bzw. schließen. */
export const openDeskClock = () => openHandler?.();

const pad = (n: number) => String(n).padStart(2, '0');
const dayLong = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(uiLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
/**
 * V224 (Enrico 23:43 „Ein direkt angezeigtes Datum mit Tag wäre auch gut“, 23:47 „geht das auch als flip? und mit jahr?“):
 * Wochentag als Klapptafel in Uhrzeit-Größe, Datum „30.11.26“ in normaler Schrift, links vor der Uhrzeit; klappt um Mitternacht.
 */
function DateFlaps({ d, day, dat }: { d: Date; day: boolean; dat: boolean }) {
  // 23:49: „Wochentag genauso groß wie die Uhrzeit und als Flip beibehalten, Datum als normale Schrift“
  const wd = d.toLocaleDateString(uiLocale(), { weekday: 'short' }).replace(/\.$/, '');
  const date = d.toLocaleDateString(uiLocale(), { day: '2-digit', month: '2-digit', year: '2-digit' });
  return (
    <span className="tb-clock__date">
      {day && <Flap ch={wd} cls="flip--w" />}
      {dat && <span className={day ? 'tb-clock__day' : 'tb-clock__day tb-clock__day--solo'}>{date}</span>}
    </span>
  );
}
const monthName = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' });
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/** Eine Klapptafel: neue Ziffer steht, die alte klappt als obere Hälfte herunter (U3). */
function Flap({ ch, cls }: { ch: string; cls?: string }) {
  const prev = useRef(ch);
  const [old, setOld] = useState<string | null>(null);
  useEffect(() => {
    if (prev.current !== ch) {
      setOld(prev.current);
      prev.current = ch;
    }
  }, [ch]);
  return (
    <span className={cls ? `flip ${cls}` : 'flip'}>
      <span className="flip__face">{ch}</span>
      {old !== null && (
        <span key={`${old}>${ch}`} className="flip__fold" onAnimationEnd={() => setOld(null)}>
          {old}
        </span>
      )}
    </span>
  );
}

/** Fortschritt des vordersten Timers (0–1) für den Balken unter der Uhr (U5). */
function runOf(s: ReturnType<typeof useFocusTimer>, now: number): { p: number; pause: boolean; name: string } | null {
  if (s.t) return { p: Math.min(1, FT.elapsed(s.t, now) / Math.max(1, s.t.length)), pause: s.t.phase === 'pause', name: s.t.phase === 'pause' ? T.runPause : T.runFocus };
  const next = [...s.more].sort((a, b) => FT.remaining(a, now) - FT.remaining(b, now))[0];
  return next ? { p: Math.min(1, FT.elapsed(next, now) / Math.max(1, next.length)), pause: next.kind === 'team' && next.phase === 'pause', name: next.name } : null;
}

/** V227: Fokus-Zeile der Woche im Blatt der Uhr (vorher eigener Knopf rechts in der Kopfleiste; Enrico 08:59: erst sichtbar, wenn die Uhr offen ist) */
export type ClockWeek = { line: string; h: string; cap: string; tone: 'calm' | 'warn' | 'over'; toneText: string };
export function DeskClock({ ws, dispatch, onOpenNote, onOpenProject, week, onOpenWeek }: { ws: Workspace; dispatch: Dispatch<Action>; onOpenNote: (n: Note) => void; onOpenProject: (pid: string) => void; week?: ClockWeek | null; onOpenWeek?: () => void }) {
  const [prefs, setPrefsState] = useState<Prefs>(load);
  const setPrefs = (patch: Partial<Prefs>) =>
    setPrefsState((p) => {
      const next = { ...p, ...patch };
      save(next);
      return next;
    });
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const sheetId = useId();
  const timers = useFocusTimer();

  // Takt: jede Sekunde nachsehen, neu zeichnen nur, wenn sich die Anzeige ändert
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow((old) => (prefs.sec || open || timers.t || timers.more.length || Math.floor(old / 60000) !== Math.floor(t / 60000) ? t : old));
    }, 1000);
    return () => window.clearInterval(id);
  }, [prefs.sec, open, timers.t, timers.more.length]);

  // U1: genau unter die Mitte der ganzen Leiste rücken, soweit die Nachbarn Platz lassen
  const [dx, setDx] = useState(0);
  useLayoutEffect(() => {
    const b = btn.current;
    const bar = b?.closest<HTMLElement>('.toolbar');
    if (!b || !bar) return;
    // Rand im Fluss statt Verschieben: In der mittig ausgerichteten Gruppe rückt die Uhr um die Hälfte ihres Randes;
    // die Nachbarn rücken mit, nichts überdeckt sich. Höchstens so viel Rand, wie die Mitte frei hat (kein Überlauf).
    const measure = () => {
      const center = b.parentElement;
      if (!center) return;
      const shown = [...center.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.offsetParent !== null && el.getBoundingClientRect().width > 0);
      let m = Number(b.dataset.m || 0);
      // V224 (Enrico 23:56 „jetzt alles links dichter an die Zeitanzeige“): Der Rand steht nicht mehr an der Uhr, sondern
      // vor dem ersten (bzw. hinter dem letzten) Element der mittleren Gruppe – Suche & Co. bleiben dicht an der Uhr,
      // die ganze Gruppe wandert zur Mitte.
      const place = (v: number) => {
        const first = shown[0] ?? b;
        const last = shown[shown.length - 1] ?? b;
        for (const el of center.querySelectorAll<HTMLElement>('[data-clkm]')) {
          el.style.marginLeft = '';
          el.style.marginRight = '';
          delete el.dataset.clkm;
        }
        b.style.marginLeft = '';
        b.style.marginRight = '';
        // V227 (Enrico 09:14 „Bring die alle weiter zusammen … dass nichts verspringt“): nach links hängt der Rand hinter dem
        // letzten Element vor dem Überlauf-Knopf (der hat margin-left: auto) – nicht mehr an der Uhr, sonst klaffte eine
        // Lücke zwischen Uhr und Fokusanzeige. Wirkt er dort nicht, misst die Schleife das und nimmt weniger.
        const tail = [...shown].reverse().find((el) => !el.classList.contains('ovf__knob') && el !== b) ?? b;
        void last;
        const el = v > 0 ? first : tail;
        if (v > 0) el.style.marginLeft = `${v}px`;
        else if (v < 0) el.style.marginRight = `${-v}px`;
        if (v) el.dataset.clkm = '1';
      };
      // V225 (Fehler Uhr-Mitte): immer bei 0 beginnen (sonst hängt das Ergebnis vom vorigen Rand ab, der die Suche
      // stauchen kann) und messen, wie stark der Rand wirkt: In der mittig ausgerichteten Gruppe halb, steht am Ende der
      // Überlauf-Knopf mit margin-left: auto, ganz – oder gar nicht (dann frisst der auto-Rand ihn).
      m = 0;
      place(0);
      const facesX = () => {
        const r = (b.querySelector<HTMLElement>('.tb-clock__faces') ?? b).getBoundingClientRect();
        return r.left + r.width / 2;
      };
      const t = bar.getBoundingClientRect();
      const target = t.left + t.width / 2;
      const c = center.getBoundingClientRect();
      // frei = Breite der Mitte – Breiten aller sichtbaren Elemente – Abstände (ohne Rand gemessen)
      const gap = parseFloat(getComputedStyle(center).columnGap) || 0;
      const used = shown.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0) + gap * Math.max(0, shown.length - 1);
      const free = Math.max(0, c.width - used - 8);
      let x = facesX();
      let best = { m: 0, d: Math.abs(target - x) };
      let gain = 0.5;
      for (let i = 0; i < 6 && best.d >= 1; i++) {
        const next = Math.round(Math.max(-free, Math.min(free, m + (target - x) / gain)));
        if (next === m) break;
        place(next);
        const nx = facesX();
        const g = (nx - x) / (next - m);
        m = next;
        x = nx;
        if (Math.abs(target - x) < best.d) best = { m, d: Math.abs(target - x) };
        if (g < 0.1) break; // Rand wirkt in diese Richtung nicht
        gain = g;
      }
      if (best.m !== m) {
        m = best.m;
        place(m);
      }
      b.dataset.m = String(m);
      setDx(m);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    ro.observe(b); // V224: Breite ändert sich, wenn Datum oder Sekunden erscheinen (Rand zählt nicht mit – keine Schleife)
    const center = b.parentElement;
    // V225 (Fehler Uhr-Mitte): Die Kopfleiste blendet Elemente per Klasse ein und aus („10 weitere“) – das ändert weder
    // die Breite der Mitte noch ihre Kinderliste. Darum jedes Element der Gruppe beobachten: Ein- und Ausblenden ändert
    // seine Größe, der Ausgleichsrand nicht (Rand zählt nicht zur Größe – keine Schleife).
    const watchKids = () => {
      if (!center) return;
      for (const el of center.children) ro.observe(el);
    };
    if (center) ro.observe(center);
    watchKids();
    const mo = center
      ? new MutationObserver(() => {
          watchKids();
          measure();
        })
      : null;
    mo?.observe(center!, { childList: true, subtree: false });
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [prefs.sec, prefs.day, prefs.dat]);

  const toggle = () => {
    if (open) return close();
    from.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  };
  const close = (back = true) => {
    setOpen(false);
    if (back) (from.current && from.current.isConnected && from.current !== document.body ? from.current : btn.current)?.focus();
  };
  useEffect(() => {
    openHandler = toggle;
    return () => {
      if (openHandler === toggle) openHandler = null;
    };
  });

  // Esc schließt auch, wenn der Fokus gerade nirgends im Blatt liegt (z. B. nach „Rückgängig“)
  useEffect(() => {
    if (!open) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const a = document.activeElement;
      if (a && a !== document.body && !sheet.current?.contains(a) && a !== btn.current) return;
      e.preventDefault();
      close();
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);
  // Klick daneben schließt (ohne Fokus zu holen)
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (sheet.current?.contains(t) || btn.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [open]);

  const d = new Date(now);
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  const today = isoDay(now);
  const run = runOf(timers, now);
  // V227 (Enrico 08:59 „Die Wochenanzeige erst sichtbar, wenn die Uhr geöffnet ist“): Woche nur im Blatt
  const label = T.label(`${hh}:${mm}`, dayLong(today), run?.name);

  // Lage des Blatts: mittig unter der Uhr, im Fenster gehalten
  const [pos, setPos] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btn.current?.getBoundingClientRect();
      const w = sheet.current?.offsetWidth ?? 380;
      if (!r) return;
      const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
      setPos({ top: r.bottom + 6, left });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, dx]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`tb-clock${run ? ' tb-clock--run' : ''}${run?.pause ? ' tb-clock--pause' : ''}${open ? ' on' : ''}`}
        style={{ '--clk-dx': `${dx}px`, '--clk-run': run ? run.p : 0 } as CSSProperties}
        onClick={toggle}
        aria-label={label}
        title={`${label} (Alt/⌥+D)`}
        aria-expanded={open}
        aria-controls={open ? sheetId : undefined}
        aria-keyshortcuts="Alt+D"
      >
        {(prefs.day || prefs.dat) && (
          <span className="tb-clock__datewrap" aria-hidden="true">
            <DateFlaps d={d} day={prefs.day} dat={prefs.dat} />
          </span>
        )}
        <span className="tb-clock__faces" aria-hidden="true">
          <Flap ch={hh[0]} />
          <Flap ch={hh[1]} />
          <span className="tb-clock__colon">:</span>
          <Flap ch={mm[0]} />
          <Flap ch={mm[1]} />
          {prefs.sec && (
            <span className="tb-clock__sec">
              <span className="tb-clock__colon">:</span>
              {/* V224 (Enrico 23:53 „wenn ich Sekunden dazuschalte, sind die nicht als Flip“) */}
              <Flap ch={ss[0]} />
              <Flap ch={ss[1]} />
            </span>
          )}
        </span>
        <span className="tb-label tb-clock__word">{T.word}</span>
        {run && <span className="tb-clock__run" aria-hidden="true" />}
      </button>
      {open &&
        createPortal(
          <ClockSheet
            refEl={sheet}
            id={sheetId}
            style={pos}
            ws={ws}
            dispatch={dispatch}
            prefs={prefs}
            setPrefs={setPrefs}
            now={now}
            timers={timers}
            onClose={() => close()}
            onOpenNote={(n) => {
              close(false);
              onOpenNote(n);
            }}
            onOpenProject={(p) => {
              close(false);
              onOpenProject(p);
            }}
            week={week ?? null}
            onOpenWeek={onOpenWeek}
          />,
          document.body,
        )}
    </>
  );
}

function ClockSheet(props: {
  refEl: React.RefObject<HTMLDivElement>;
  id: string;
  style: CSSProperties;
  ws: Workspace;
  dispatch: Dispatch<Action>;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  now: number;
  timers: ReturnType<typeof useFocusTimer>;
  onClose: () => void;
  onOpenNote: (n: Note) => void;
  onOpenProject: (pid: string) => void;
  week: ClockWeek | null;
  onOpenWeek?: () => void;
}) {
  const { prefs, setPrefs, now, ws } = props;
  const headId = useId();
  const wheelId = useId();
  // Fokus beim Öffnen aufs Rad
  useEffect(() => {
    const el = document.getElementById(wheelId);
    (el?.querySelector<HTMLElement>('[tabindex="0"], button') ?? el)?.focus();
  }, [wheelId]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      props.onClose();
    }
  };
  return (
    <div ref={props.refEl} id={props.id} className="clk-sheet" role="dialog" aria-labelledby={headId} style={props.style} onKeyDown={onKey}>
      <div className="clk-sheet__head">
        <button type="button" className="clk-sheet__x" onClick={props.onClose} aria-label={T.close} title={`${T.close} (Esc)`}>
          <Icon name="close" size={14} />
        </button>
        <h2 id={headId} className="clk-sheet__title">
          {T.sheetTitle}
        </h2>
        <ModeWheel
          id={wheelId}
          label={T.wheel}
          className="clk-wheel"
          options={[
            { id: 'timer', name: T.tabTimer },
            { id: 'cal', name: T.tabCal },
          ]}
          value={prefs.tab}
          onChange={(v) => setPrefs({ tab: v === 'timer' ? 'timer' : 'cal' })}
        />
      </div>
      {/* V227 (Enrico 01.12. 08:53): Fokus-Zeile der Woche steht jetzt in der Uhr */}
      {props.week && (
        <section className="clk-part" aria-labelledby="clk-week-h">
          <h3 id="clk-week-h" className="clk-part__head">
            <Icon name="focus" size={14} /> {T.weekHead}
            <span className={`clk-part__state clk-week is-${props.week.tone}`}>{props.week.line}</span>
          </h3>
          {props.onOpenWeek && (
            <div className="clk-timers__acts">
              <button type="button" title={T.weekOpenHint} onClick={() => (props.onClose(), window.setTimeout(props.onOpenWeek!, 0))}>
                {T.weekOpen}
              </button>
            </div>
          )}
        </section>
      )}
      {prefs.tab === 'timer' ? <TimerPart ws={ws} dispatch={props.dispatch} timers={props.timers} now={now} onClose={props.onClose} /> : <CalendarPart ws={ws} dispatch={props.dispatch} prefs={prefs} setPrefs={setPrefs} now={now} onOpenNote={props.onOpenNote} onOpenProject={props.onOpenProject} />}
      <fieldset className="clk-sheet__show">
        <legend>{T.showLegend}</legend>
        <label>
          <input type="checkbox" checked={prefs.sec} onChange={(e) => setPrefs({ sec: e.target.checked })} /> {T.showSec}
        </label>
        <label>
          <input type="checkbox" checked={prefs.day} onChange={(e) => setPrefs({ day: e.target.checked })} /> {T.showDay}
        </label>
        <label>
          <input type="checkbox" checked={prefs.dat} onChange={(e) => setPrefs({ dat: e.target.checked })} /> {T.showDat}
        </label>
      </fieldset>
    </div>
  );
}

/** U6: zweiter Zugang zu den Timern – Überblick hier, Bedienung wie gewohnt am Fokus-Timer. */
function TimerPart({ ws, dispatch, timers, now, onClose }: { ws: Workspace; dispatch: Dispatch<Action>; timers: ReturnType<typeof useFocusTimer>; now: number; onClose: () => void }) {
  const rows: { name: string; rest: string; held: boolean }[] = [];
  if (timers.t) rows.push({ name: timers.t.phase === 'pause' ? T.runPause : T.runFocus, rest: FT.clock(FT.remaining(timers.t, now)), held: !!timers.t.heldAt });
  for (const m of timers.more) rows.push({ name: m.name, rest: FT.clock(FT.remaining(m, now)), held: !!m.heldAt });
  // V225: Meldung am Ort (Stempel, Start) – direkt unter dem Knopf, der sie ausgelöst hat
  const [said, setSaid] = useState<{ at: 'focus' | 'clock'; text: string } | null>(null);
  useEffect(() => {
    if (!said) return;
    const id = window.setTimeout(() => setSaid(null), 4000);
    return () => window.clearTimeout(id);
  }, [said]);
  const go = (fn: () => void) => {
    onClose();
    window.setTimeout(fn, 0);
  };
  // V225 (Enrico 08:13): Stechuhr im Uhr-Blatt – Zustand, heutige Zeit und Stempel wie im Stechuhr-Fenster (Alt/⌥+U)
  const me = Ps.meId(ws);
  const day = TS.clockDay(ws, me, TS.dayOf(now));
  const st = TS.clockState(day);
  const pr = day ? TS.presence(day, now) : { work: 0, pause: 0 };
  const kinds: StampKind[] = st === 'out' ? ['in'] : st === 'pause' ? ['back', 'out'] : ['pause', 'out'];
  const stamp = (kind: StampKind) => {
    const t = Date.now();
    dispatch({ type: 'clock', op: { k: 'stamp', person: me, kind }, now: t });
    setSaid({ at: 'clock', text: TIME_TEXT.stamped(TIME_TEXT.stamp[kind], TS.timeOf(t)) });
  };
  return (
    <div className="clk-timers">
      <section className="clk-part" aria-labelledby="clk-focus-h">
        <h3 id="clk-focus-h" className="clk-part__head">
          <Icon name="focus" size={14} /> {T.focusHead}
        </h3>
        {rows.length ? (
          <ul className="clk-timers__list" aria-label={T.timersRunning(rows.length)}>
            {rows.map((r, i) => (
              <li key={i}>
                <span className="clk-timers__name">{r.name}</span>
                <span className="clk-timers__rest">
                  {r.rest}
                  {r.held ? ` · ${T.held}` : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="clk-empty">{T.noTimers}</p>
        )}
        <div className="clk-timers__acts">
          {!timers.t && (
            <button
              type="button"
              onClick={() => {
                startFocusOn();
                setSaid({ at: 'focus', text: T.focusStarted });
              }}
            >
              {T.focusStart}
            </button>
          )}
          <button type="button" onClick={() => go(openFocusTimer)}>
            {T.focusTimer}
          </button>
          <button type="button" onClick={() => go(openTimerList)}>
            <Icon name="clock" size={14} /> {T.allTimers}
          </button>
        </div>
        {said?.at === 'focus' && (
          <p className="clk-said" role="status">
            {said.text}
          </p>
        )}
      </section>
      <section className="clk-part" aria-labelledby="clk-stamp-h">
        <h3 id="clk-stamp-h" className="clk-part__head">
          <Icon name="clock" size={14} /> {T.clockHead}
          <span className={`clk-part__state is-${st}`}>{T.clockLine(TIME_TEXT.clockState[st], TS.hm(pr.work))}</span>
        </h3>
        <div className="clk-timers__acts">
          {kinds.map((k) => (
            <button key={k} type="button" onClick={() => stamp(k)}>
              {TIME_TEXT.stamp[k]}
            </button>
          ))}
          <button type="button" onClick={() => go(toggleClock)} aria-keyshortcuts="Alt+U">
            {T.clockOpen}
          </button>
        </div>
        {said?.at === 'clock' && (
          <p className="clk-said" role="status">
            {said.text}
          </p>
        )}
      </section>
    </div>
  );
}

const KIND_WORD = (x: DC.CalItem): string =>
  x.kind === 'project' ? (x.edge === 'start' ? T.projectStart : x.edge === 'end' ? T.projectEnd : x.milestone ? T.milestone : T.projectTask) : T.kind[x.kind];

function CalendarPart(props: { ws: Workspace; dispatch: Dispatch<Action>; prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void; now: number; onOpenNote: (n: Note) => void; onOpenProject: (pid: string) => void }) {
  const { ws, prefs, setPrefs } = props;
  const today = isoDay(props.now);
  const [anchor, setAnchor] = useState(today);
  const [picked, setPicked] = useState(today);
  const [title, setTitle] = useState('');
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const msgT = useRef(0);
  const grid = useRef<HTMLTableElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  const focusDay = useRef(false);
  const kinds = new Set(prefs.kinds);
  const days = DC.gridDays(prefs.view, anchor);
  const items = DC.calendarItems(ws, days[0], days[days.length - 1], { kinds, now: props.now });
  const list = DC.calendarItems(ws, picked, picked, { kinds, now: props.now }).get(picked) ?? [];
  const weeks: string[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const month = anchor.slice(0, 7);

  useEffect(() => {
    if (!focusDay.current) return;
    focusDay.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${picked}"]`)?.focus();
  });
  useEffect(() => () => window.clearTimeout(msgT.current), []);

  const say = (text: string, undo?: () => void) => {
    window.clearTimeout(msgT.current);
    setMsg({ text, undo });
    msgT.current = noticeLater(() => setMsg(null), undo ? 3 : 2);
  };
  const pick = (day: string, focus = true) => {
    setPicked(day);
    if (prefs.view === 'week' ? !DC.gridDays('week', anchor).includes(day) : day.slice(0, 7) !== month) setAnchor(day);
    focusDay.current = focus;
  };
  const step = (k: -1 | 1) => {
    const next = prefs.view === 'week' ? shiftDay(anchor, 7 * k) : shiftMonth(anchor, k);
    setAnchor(next);
    setPicked(prefs.view === 'week' ? shiftDay(picked, 7 * k) : shiftMonth(picked, k));
  };
  const onGridKey = (e: KeyboardEvent) => {
    const by: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (by[e.key] !== undefined) {
      e.preventDefault();
      return pick(shiftDay(picked, by[e.key]));
    }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const wd = (new Date(`${picked}T12:00:00`).getDay() + 6) % 7;
      return pick(shiftDay(picked, e.key === 'Home' ? -wd : 6 - wd));
    }
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      return pick(prefs.view === 'week' ? shiftDay(picked, e.key === 'PageUp' ? -7 : 7) : shiftMonth(picked, e.key === 'PageUp' ? -1 : 1));
    }
  };
  const toggleKind = (k: DC.CalKind) => {
    const next = kinds.has(k) ? prefs.kinds.filter((x) => x !== k) : [...prefs.kinds, k];
    setPrefs({ kinds: next.length ? DC.CAL_KINDS.filter((x) => next.includes(x)) : [...DC.CAL_KINDS] });
  };
  // U9: „+ Aufgabe“ legt eine Aufgabe mit „fällig“ an, „+ Erinnerung“ eine Notiz mit Erinnerung um 9:00 – kein neuer Typ
  const add = (what: 'task' | 'remind') => {
    const name = title.trim() || (what === 'task' ? T.newTask : T.newRemind);
    const init = what === 'task' ? { title: name, due: picked } : { title: name, remind: { at: new Date(`${picked}T09:00:00`).toISOString() } };
    const made = No.createNote(ws, init);
    props.dispatch({ type: 'replace', ws: made.ws });
    setTitle('');
    say(what === 'task' ? T.addedTask(name, dayLong(picked)) : T.addedRemind(name, dayLong(picked)), () => {
      props.dispatch({ type: 'noteDelete', id: made.id });
      say(T.undone);
      addRef.current?.focus();
    });
  };
  const open = (x: DC.CalItem) => {
    const n = x.note ? ws.notes?.find((y) => y.id === x.note) : undefined;
    if (n) return props.onOpenNote(n);
    if (x.project) props.onOpenProject(x.project);
  };

  return (
    <div className="clk-cal">
      <div className="clk-cal__bar">
        <button type="button" onClick={() => step(-1)} aria-label={prefs.view === 'week' ? T.prevWeek : T.prevMonth} title={prefs.view === 'week' ? T.prevWeek : T.prevMonth}>
          ‹
        </button>
        <span className="clk-cal__month" aria-live="polite">
          {prefs.view === 'week' ? T.weekOf(isoWeek(anchor), monthName(anchor)) : monthName(anchor)}
        </span>
        <button type="button" onClick={() => step(1)} aria-label={prefs.view === 'week' ? T.nextWeek : T.nextMonth} title={prefs.view === 'week' ? T.nextWeek : T.nextMonth}>
          ›
        </button>
        <button type="button" className="clk-cal__today" onClick={() => pick(today)}>
          {T.today}
        </button>
        <ModeWheel
          label={T.viewWheel}
          className="clk-wheel clk-wheel--view"
          options={[
            { id: 'month', name: T.month },
            { id: 'week', name: T.week },
          ]}
          value={prefs.view}
          onChange={(v) => setPrefs({ view: DC.parseCalView(v) })}
        />
      </div>
      <div className="clk-cal__chips" role="group" aria-label={T.filter}>
        {DC.CAL_KINDS.map((k) => (
          <button key={k} type="button" className={`clk-chip clk-chip--${k}`} aria-pressed={kinds.has(k)} onClick={() => toggleKind(k)}>
            <span className={`clk-dot clk-dot--${k}`} aria-hidden="true" />
            {T.kinds[k]}
          </button>
        ))}
      </div>
      <table ref={grid} className={`clk-grid clk-grid--${prefs.view}`} role="grid" aria-label={T.gridLabel} onKeyDown={onGridKey}>
        <thead>
          <tr>
            <th scope="col" className="clk-grid__kw">
              <abbr title={T.kwLong}>KW</abbr>
            </th>
            {WD.map((w) => (
              <th key={w} scope="col">
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((wk) => (
            <tr key={wk[0]}>
              <th scope="row" className="clk-grid__kw">
                {isoWeek(wk[0])}
              </th>
              {wk.map((day) => {
                const its = items.get(day);
                const ks = DC.kindsOfDay(its);
                const hol = its?.find((x) => x.kind === 'holiday');
                const outside = prefs.view === 'month' && day.slice(0, 7) !== month;
                return (
                  <td key={day} role="gridcell" aria-selected={day === picked}>
                    <button
                      type="button"
                      data-day={day}
                      tabIndex={day === picked ? 0 : -1}
                      className={`clk-day${day === today ? ' clk-day--today' : ''}${outside ? ' clk-day--out' : ''}${hol ? ' clk-day--off' : ''}${day === picked ? ' clk-day--on' : ''}`}
                      aria-current={day === today ? 'date' : undefined}
                      aria-label={T.dayLabel(dayLong(day), its?.length ?? 0, hol?.title)}
                      onClick={() => pick(day)}
                    >
                      <span className="clk-day__n">{Number(day.slice(8))}</span>
                      <span className="clk-day__dots" aria-hidden="true">
                        {ks.map((k) => (
                          <span key={k} className={`clk-dot clk-dot--${k}`} />
                        ))}
                      </span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <section className="clk-daylist" aria-label={dayLong(picked)}>
        <h3 className="clk-daylist__head">{dayLong(picked)}</h3>
        {list.length ? (
          <ul>
            {list.map((x, i) => (
              <li key={i} className={`clk-item clk-item--${x.kind}${x.done ? ' clk-item--done' : ''}${x.again ? ' clk-item--again' : ''}`}>
                <span className={`clk-dot clk-dot--${x.kind}`} aria-hidden="true" />
                <span className="clk-item__time">{x.time ?? T.allDay}</span>
                {x.note || x.project ? (
                  <button type="button" className="clk-item__open" onClick={() => open(x)}>
                    <span className="clk-item__kind">{KIND_WORD(x)}</span> {x.title}
                    {x.done ? ` · ${T.done}` : ''}
                    {x.again && (
                      <span className="clk-item__again" title={T.againHint}>
                        {' · '}
                        <span aria-hidden="true">↻</span> {T.again}
                      </span>
                    )}
                  </button>
                ) : (
                  <span className="clk-item__open">
                    <span className="clk-item__kind">{KIND_WORD(x)}</span> {x.kind === 'clock' && x.work !== undefined ? T.present(x.work) : x.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="clk-empty">{T.nothing}</p>
        )}
        <div className="clk-add">
          <input
            ref={addRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add(e.altKey ? 'remind' : 'task');
              }
            }}
            placeholder={T.addPlaceholder}
            aria-label={T.addLabel(dayLong(picked))}
          />
          <button type="button" onClick={() => add('task')} title={T.addTaskTitle}>
            + {T.task}
          </button>
          <button type="button" onClick={() => add('remind')} title={T.addRemindTitle}>
            + {T.remind}
          </button>
        </div>
        {msg && (
          <p className="clk-msg" role="status">
            {msg.text}
            {msg.undo && (
              <button type="button" onClick={msg.undo}>
                {T.undo}
              </button>
            )}
          </p>
        )}
      </section>
    </div>
  );
}
