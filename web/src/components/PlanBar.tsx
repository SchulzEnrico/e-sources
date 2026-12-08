/**
 * V321 (F-276, Entscheidungs-Doc V320 „Aufgaben verteilen“, Abschnitt 2 und 3): Dialog „Verteilen …“ mit Vorschau,
 * Warnung und Rückgängig sowie die Planzeile über einer To-do-Liste bzw. einem Kanban-Board mit gespeichertem Plan
 * („Plan bis So 13.12. · heute 27 · im Plan“, „Plan …“, „Neu verteilen“, „Plan beenden“).
 *
 * Gleicher Aufbau wie „Design anpassen“: natives <dialog>, X oben links, Abschnitte mit Überschrift, Räder für jede
 * Wahl, alles mit Tab und Pfeilen; Esc schließt ohne zu verteilen. Meldungen stehen am Ort (Planzeile) und bleiben
 * höchstens 2 s; „Rückgängig“ nimmt Termine, Zuständige und Plan zurück.
 */
import { type Dispatch, useEffect, useMemo, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { NoteView, Person, Workspace } from '../workspace/types';
import * as Pn from '../workspace/plan';
import * as Cal from '../workspace/calendar';
import * as Db from '../workspace/dayBoards';
import * as No from '../workspace/notes';
import { personList, personsOf, workDaysOf } from '../workspace/persons';
import { PROFILE_COLORS } from '../workspace/profile';
import { PERSONS_TEXT, PROJECTS_TEXT, SPREAD_TEXT as T } from '../workspace/terms';
import { backdropClose } from '../workspace/backdrop';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';
import { useNoticeTimer } from './useNoticeTimer';

const opts = <K extends string>(ids: readonly K[], names: Record<string, string>) => ids.map((id) => ({ id, name: names[id] ?? id }));
const colorFor = (id: string) => [...id].reduce((s, c) => s + c.charCodeAt(0), 0) % PROFILE_COLORS.length;
const hexOf = (p?: Person) => (p ? p.hex ?? PROFILE_COLORS[p.color ?? colorFor(p.id)]?.hex ?? '#888' : 'var(--accent)');
const addDays = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const num = (v: string, dflt: number) => {
  const x = Number(v.replace(',', '.'));
  return Number.isFinite(x) ? x : dflt;
};
let uid = 0;

export interface SpreadProps {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  /** Sheet, an dem der Plan gespeichert wird (fehlt = einmal verteilen, z. B. aus „Alle Aufgaben“) */
  view?: NoteView;
  /** Aufgaben (Listenreihenfolge); ohne = die offenen des Sheets */
  ids?: string[];
  /** Auswahl aus „Mehrere …“ */
  pick?: string[];
  /** Name für die Überschrift */
  name: string;
  /** Wahlen eines gespeicherten Plans („Plan …“) */
  start?: Pn.PlanSettings;
  onClose: () => void;
  /** Ergebnis: Meldung und Rückgängig */
  onDone: (text: string, undo: () => void) => void;
}

/** Dialog „Verteilen …“. */
export function SpreadDialog({ ws, dispatch, view, ids: given, pick, name, start, onClose, onDone }: SpreadProps) {
  const dlg = useRef<HTMLDialogElement>(null);
  const today = Db.localDay(Date.now());
  const [id] = useState(() => `spread-${++uid}`);
  const [s, setS] = useState<Pn.PlanSettings>(() => {
    const base = start ?? Pn.defaultSettings(ws, today);
    return pick?.length ? { ...base, scope: 'pick', pick } : base;
  });
  const set = (p: Partial<Pn.PlanSettings>) => setS((o) => ({ ...o, ...p }));
  const ids = useMemo(() => given ?? (view ? Pn.openIn(ws, view) : []), [given, view, ws]);
  const owned = view?.plan?.tasks ?? {};
  const r = useMemo(() => Pn.computePlan(ws, ids, s, owned), [ws, ids, s, owned]);
  const rows = useMemo(() => Pn.previewRows(ws, r), [ws, r]);
  const hours = s.measure === 'hours';
  const people = useMemo(() => personList(ws).filter((p) => p.kind !== 'assistant'), [ws]);
  const byId = useMemo(() => new Map(personsOf(ws).concat(people).map((p) => [p.id, p])), [ws, people]);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('.mwheel')?.focus();
    // Fokus zurück zum Auslöser – erst nach dem Zeichnen, wenn der modale Dialog fort ist (vorher ist der Rest gesperrt);
    // nach „Übernehmen“ setzt die Planzeile den Fokus selbst auf „Rückgängig“
    const host = d.parentElement?.closest<HTMLElement>('.pad') ?? null;
    return () => {
      window.setTimeout(() => {
        if (!document.activeElement || document.activeElement === document.body || !document.contains(document.activeElement)) (back && document.contains(back) ? back : host?.querySelector<HTMLElement>('.planbar__btn') ?? host?.querySelector<HTMLElement>('.pad__more button'))?.focus({ preventScroll: true });
      }, 0);
    };
  }, []);

  const apply = () => {
    if (!r.places.length) return;
    const now = Date.now();
    const by = ws.profile?.name || undefined;
    // Rückgängig aus demselben Stand rechnen, den der Reducer gleich übernimmt
    const { undo, count, days } = Pn.applyResult(ws, r, s, { view: view?.id, save: !!view, now, today, by });
    dispatch({ type: 'planApply', view: view?.id, ids, settings: s, save: !!view, now, today, by });
    onDone(T.done(count, days), () => dispatch({ type: 'planUndo', undo, by }));
    onClose();
  };

  const max = Math.max(1, ...rows.map((x) => Math.max(x.sum + x.kept, x.target)));
  const lab = (k: string) => `${id}-${k}`;

  return (
    <dialog
      ref={dlg}
      className="help design spreaddlg"
      aria-labelledby={lab('t')}
      aria-describedby={lab('i')}
      onClose={onClose}
      onCancel={(e) => (e.preventDefault(), onClose())}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={T.closeTitle} aria-label={T.close}>
          <Icon name="close" size={14} />
        </button>
        <h2 id={lab('t')}>{T.title(name)}</h2>
      </header>
      <p id={lab('i')} className="help__intro">
        {view ? T.intro : T.introOnce}
      </p>
      <div className="spreaddlg__main">
        <div className="help__body spreaddlg__set">
          <section className="design__group" aria-labelledby={lab('what')}>
            <h3 id={lab('what')} className="help__group">{T.what}</h3>
            <ModeWheel
              label={T.what}
              value={s.scope}
              options={(pick?.length ? Pn.PLAN_SCOPES : Pn.PLAN_SCOPES.filter((x) => x !== 'pick')).map((x) => ({ id: x, name: x === 'pick' ? T.scopePick(pick!.length) : T.scope[x] }))}
              onChange={(v) => set({ scope: v as Pn.PlanScope, ...(v === 'pick' ? { pick } : {}) })}
            />
            {s.scope !== 'undated' && (
              <div className="spreaddlg__row" title={T.datedHint}>
                <span className="spreaddlg__lab">{T.dated}</span>
                <ModeWheel label={T.dated} value={s.keepDated ? 'keep' : 'new'} options={[{ id: 'keep', name: T.datedKeep }, { id: 'new', name: T.datedNew }]} onChange={(v) => set({ keepDated: v === 'keep' })} />
              </div>
            )}
          </section>

          <section className="design__group" aria-labelledby={lab('when')}>
            <h3 id={lab('when')} className="help__group">{T.when}</h3>
            <div className="spreaddlg__row">
              <label className="spreaddlg__field">
                <span>{T.from}</span>
                <input type="date" value={s.from} onChange={(e) => e.target.value && set({ from: e.target.value, ...(s.to < e.target.value ? { to: e.target.value } : {}) })} />
              </label>
              <label className="spreaddlg__field">
                <span>{T.to}</span>
                <input type="date" value={s.to} min={s.from} onChange={(e) => e.target.value && e.target.value >= s.from && set({ to: e.target.value })} />
              </label>
              {[7, 14].map((n) => (
                <button key={n} type="button" className="spreaddlg__quick" title={T.plusHint(n)} onClick={() => set({ to: addDays(s.from, n - 1) })}>
                  {T.plus(n)}
                </button>
              ))}
              <label className="spreaddlg__field spreaddlg__field--num" title={T.bufferHint}>
                <span>{T.buffer}</span>
                <input type="number" min={0} max={Pn.BUFFER_MAX} value={s.buffer} onChange={(e) => set({ buffer: Math.max(0, Math.min(Pn.BUFFER_MAX, Math.round(num(e.target.value, 0)))) })} />
              </label>
            </div>
          </section>

          <section className="design__group" aria-labelledby={lab('days')}>
            <h3 id={lab('days')} className="help__group">{T.days}</h3>
            <ModeWheel label={T.days} value={s.week} options={opts(Pn.PLAN_WEEKS, T.week)} onChange={(v) => set({ week: v as Pn.PlanWeek, ...(v === 'own' && !s.days?.length ? { days: [1, 2, 3, 4, 5] } : {}) })} />
            {s.week === 'own' && (
              <fieldset className="spreaddlg__wd">
                <legend>{T.weekOwn}</legend>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <label key={d}>
                    <input
                      type="checkbox"
                      checked={!!s.days?.includes(d)}
                      onChange={(e) => {
                        const next = e.target.checked ? [...(s.days ?? []), d] : (s.days ?? []).filter((x) => x !== d);
                        if (next.length) set({ days: [...new Set(next)].sort() });
                      }}
                    />
                    {T.weekDays[d]}
                  </label>
                ))}
              </fieldset>
            )}
            <div className="spreaddlg__row">
              <span className="spreaddlg__lab">{T.holidays}</span>
              <ModeWheel
                label={T.holidays}
                value={s.holidays ? s.region : '-'}
                wrap
                options={[{ id: '-', name: T.noHolidays }, ...Cal.REGIONS.map((x) => ({ id: x, name: PROJECTS_TEXT.calRegions[x] ?? x }))]}
                onChange={(v) => set(v === '-' ? { holidays: false } : { holidays: true, region: v as Cal.Region })}
              />
            </div>
            <div className="spreaddlg__free" role="group" aria-label={T.free}>
              <span className="spreaddlg__lab">{T.free}</span>
              {!s.free.length && <span className="spreaddlg__none">{T.freeNone}</span>}
              {s.free.map((f, i) => (
                <span key={i} className="spreaddlg__range">
                  <input type="date" aria-label={T.freeFrom} value={f.from} onChange={(e) => e.target.value && set({ free: s.free.map((x, j) => (j === i ? { from: e.target.value, to: x.to < e.target.value ? e.target.value : x.to } : x)) })} />
                  <span aria-hidden="true">–</span>
                  <input type="date" aria-label={T.freeTo} value={f.to} min={f.from} onChange={(e) => e.target.value && set({ free: s.free.map((x, j) => (j === i ? { from: x.from, to: e.target.value } : x)) })} />
                  <button type="button" className="spreaddlg__del" title={T.freeDel} aria-label={T.freeDel} onClick={() => set({ free: s.free.filter((_, j) => j !== i) })}>
                    <Icon name="close" size={12} />
                  </button>
                </span>
              ))}
              {s.free.length < Pn.FREE_MAX && (
                <button type="button" className="spreaddlg__quick" title={T.freeAddHint} onClick={() => set({ free: [...s.free, { from: s.from, to: s.from }] })}>
                  {T.freeAdd}
                </button>
              )}
            </div>
          </section>

          <section className="design__group" aria-labelledby={lab('order')}>
            <h3 id={lab('order')} className="help__group">{T.order}</h3>
            <ModeWheel label={T.order} value={s.order} options={opts(Pn.PLAN_ORDERS, T.orderName)} onChange={(v) => set({ order: v as Pn.PlanOrder })} />
            <p className="spreaddlg__hint">{T.orderHint}</p>
          </section>

          <section className="design__group" aria-labelledby={lab('amount')}>
            <h3 id={lab('amount')} className="help__group">{T.amount}</h3>
            <div className="spreaddlg__row">
              <ModeWheel label={T.amount} value={s.measure} options={opts(Pn.PLAN_MEASURES, T.measure)} onChange={(v) => set({ measure: v as Pn.PlanMeasure })} />
              {hours && (
                <label className="spreaddlg__field spreaddlg__field--num">
                  <span>{T.hoursDefault}</span>
                  <input type="number" min={0.25} max={40} step={0.25} value={s.hoursDefault} onChange={(e) => set({ hoursDefault: Math.max(0.25, Math.min(40, num(e.target.value, 0.5))) })} />
                </label>
              )}
            </div>
            <div className="spreaddlg__row">
              <ModeWheel label={T.amount} value={s.curve} options={opts(Pn.PLAN_CURVES, T.curve)} onChange={(v) => set({ curve: v as Pn.PlanCurve })} />
              {(s.curve === 'front' || s.curve === 'back') && (
                <label className="spreaddlg__field">
                  <span>{T.ratio}</span>
                  <input type="range" min={Pn.RATIO_MIN} max={Pn.RATIO_MAX} step={0.5} value={s.ratio} aria-valuetext={T.ratioText(s.ratio)} onChange={(e) => set({ ratio: num(e.target.value, 2) })} />
                  <output>{T.ratioText(s.ratio)}</output>
                </label>
              )}
              {s.curve === 'fixed' && (
                <label className="spreaddlg__field spreaddlg__field--num">
                  <span>{T.perDay(hours)}</span>
                  <input type="number" min={hours ? 0.25 : 1} max={Pn.PER_DAY_MAX} step={hours ? 0.25 : 1} value={s.perDay} onChange={(e) => set({ perDay: Math.max(hours ? 0.25 : 1, Math.min(Pn.PER_DAY_MAX, num(e.target.value, 1))) })} />
                </label>
              )}
            </div>
          </section>

          <section className="design__group" aria-labelledby={lab('who')}>
            <h3 id={lab('who')} className="help__group">{T.who}</h3>
            <ModeWheel label={T.who} value={s.who} options={opts(Pn.PLAN_WHOS, T.whoName)} onChange={(v) => set({ who: v as Pn.PlanWho })} />
            {s.who === 'people' && (
              <>
                {people.length ? (
                  <fieldset className="spreaddlg__people">
                    <legend>{T.people}</legend>
                    {people.map((p) => (
                      <label key={p.id} className={`spreaddlg__person${s.people.includes(p.id) ? ' is-on' : ''}`}>
                        <input type="checkbox" checked={s.people.includes(p.id)} onChange={(e) => set({ people: e.target.checked ? [...s.people, p.id] : s.people.filter((x) => x !== p.id) })} />
                        <span className="spreaddlg__dot" style={{ background: hexOf(p) }} aria-hidden="true" />
                        {p.name}
                        {p.kind === 'team' ? <span className="spreaddlg__small"> · {T.team}</span> : p.kind !== 'role' && <span className="spreaddlg__small"> · {T.personFacts(p.capacity ?? Pn.CAPACITY_DEFAULT, PERSONS_TEXT.workDaysShort(workDaysOf(p)))}</span>}
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  <p className="spreaddlg__hint">{T.peopleNone}</p>
                )}
                <ModeWheel label={T.who} value={s.split} options={opts(Pn.PLAN_SPLITS, T.split)} onChange={(v) => set({ split: v as Pn.PlanSplit })} />
              </>
            )}
            {!!r.people.length && (
              <p className="spreaddlg__hint">{r.people.map((p) => `${p.name} ${T.perDayCap(p.hours)}`).join(' · ')}</p>
            )}
          </section>

          <section className="design__group" aria-labelledby={lab('mode')}>
            <h3 id={lab('mode')} className="help__group">{T.mode}</h3>
            <ModeWheel label={T.mode} value={s.mode} options={opts(Pn.PLAN_MODES, T.modeName)} onChange={(v) => set({ mode: v as Pn.PlanMode })} />
            <p className="spreaddlg__hint">{T.modeHint}</p>
          </section>

          {view && (
            <section className="design__group" aria-labelledby={lab('follow')}>
              <h3 id={lab('follow')} className="help__group">{T.follow}</h3>
              <ModeWheel label={T.follow} value={s.catchUp} options={opts(Pn.PLAN_CATCHES, T.catchName)} onChange={(v) => set({ catchUp: v as Pn.PlanCatch })} />
              <p className="spreaddlg__hint">{T.catchHint}</p>
            </section>
          )}
        </div>

        <section className="spreaddlg__preview" aria-labelledby={lab('pv')}>
          <h3 id={lab('pv')} className="help__group">{T.preview}</h3>
          {r.empty ? (
            <p className="spreaddlg__empty" role="status">{T.empty[r.empty]}</p>
          ) : (
            <p className="spreaddlg__sum" role="status">{T.sum(r.places.length, new Set(r.places.map((p) => p.day)).size, hours, r.places.reduce((a, p) => a + p.size, 0))}</p>
          )}
          {r.short > 0 && !r.empty && (
            <div className="spreaddlg__warn" role="alert">
              <p>{T.warn(r.short, hours, s.to)}</p>
              {r.needTo && (
                <button type="button" onClick={() => set({ to: r.needTo! })}>
                  {T.moveTo(r.needTo)}
                </button>
              )}
              {r.needPerDay !== undefined && (
                <button type="button" onClick={() => set(r.people.length && hours ? { curve: 'fixed', perDay: r.needPerDay!, who: 'keep' } : { curve: 'fixed', perDay: r.needPerDay! })}>
                  {T.morePerDay(r.needPerDay, hours)}
                </button>
              )}
            </div>
          )}
          <ul className="spreaddlg__bars">
            {rows.map((x) => {
              const who = Object.entries(x.byPerson)
                .filter(([k]) => k)
                .map(([k, v]) => `${byId.get(k)?.name ?? k} ${hours ? T.perDayCap(v).replace('/Tag', '') : v}`)
                .join(', ');
              return (
                <li key={x.day} className={`spreaddlg__day${x.work ? '' : ' is-off'}`} aria-label={x.work ? T.dayLabel(x.day, x.count, hours, x.sum, who) + (x.kept ? ` · ${T.dayKept(x.kept, hours)}` : '') : `${T.dayShort(x.day)}: ${x.off?.name ?? T.off[x.off?.why ?? 'week']}`}>
                  <span className="spreaddlg__bar" aria-hidden="true">
                    {x.work && (
                      <span className="spreaddlg__fill" style={{ width: `${((x.sum + x.kept) / max) * 100}%` }}>
                        {!!x.kept && <span className="spreaddlg__seg spreaddlg__seg--kept" style={{ flexGrow: x.kept }} />}
                        {Object.entries(x.byPerson).map(([k, v]) => (
                          <span key={k} className="spreaddlg__seg" style={{ flexGrow: v, background: k ? hexOf(byId.get(k)) : undefined }} />
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="spreaddlg__num" aria-hidden="true">{x.work ? (hours ? String(Math.round((x.sum + x.kept) * 10) / 10).replace('.', ',') : x.count + (x.kept ? `+${x.kept}` : '')) : ''}</span>
                  <span className="spreaddlg__dname" aria-hidden="true">{T.dayShort(x.day)}</span>
                  <span className="spreaddlg__titles" aria-hidden="true">
                    {x.work ? (
                      <>
                        {x.titles.map((t, i) => (
                          <span key={i}>{t}</span>
                        ))}
                        {x.count > x.titles.length && <span className="spreaddlg__small">{T.more(x.count - x.titles.length)}</span>}
                      </>
                    ) : (
                      <span className="spreaddlg__small">{x.off?.name ?? T.off[x.off?.why ?? 'week']}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <footer className="dialog-foot">
        <span className="dialog-foot__hint" />
        <button type="button" className="dialog-foot__reset" onClick={onClose}>
          {T.cancel}
        </button>
        <button type="button" className="dialog-foot__done" onClick={apply} disabled={!r.places.length} title={T.applyHint}>
          {T.apply}
        </button>
      </footer>
    </dialog>
  );
}

/**
 * Planzeile über dem Sheet (nur mit gespeichertem Plan oder einer gerade laufenden Meldung) und der Dialog.
 * `openTick` (aus dem ⋮ des Pads bzw. der Leiste „Mehrere …“) öffnet den Dialog; `pick` = Auswahl.
 */
export function PlanBar({ ws, dispatch, view, say, openTick, pick }: { ws: Workspace; dispatch: Dispatch<Action>; view: NoteView; say: (t: string) => void; openTick?: number; pick?: string[] }) {
  const [open, setOpen] = useState<null | { start?: Pn.PlanSettings; pick?: string[] }>(null);
  const [msg, setMsg] = useState<{ text: string; undo?: () => void; back?: string } | null>(null);
  const timer = useNoticeTimer();
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(openTick ?? 0);
  useEffect(() => {
    if (openTick && openTick !== seen.current) {
      seen.current = openTick;
      setOpen({ start: view.plan ? Pn.settingsOf(view.plan) : undefined, pick });
    }
  }, [openTick]); // eslint-disable-line react-hooks/exhaustive-deps
  // V324 (allgemeine Regel): `back` = Knopf, der die Aktion ausgelöst hat – nach „Rückgängig“ kehrt der Fokus dorthin
  // zurück (sonst landete er z. B. am Tagesboard auf der ersten Karte)
  const tell = (text: string, undo?: () => void, back?: string) => {
    say(text);
    timer.stop();
    setMsg({ text, undo, back });
    timer.arm(() => setMsg(null));
    // Fokus an den Ort der Meldung (Rückgängig bzw. Planzeile)
    window.setTimeout(() => (box.current?.querySelector<HTMLElement>('.planbar__undo') ?? box.current?.querySelector<HTMLElement>('.planbar__btn'))?.focus({ preventScroll: true }), 0);
  };
  const undoNow = (m: { undo?: () => void; back?: string }) => {
    setMsg(null);
    m.undo?.();
    window.setTimeout(() => {
      (box.current?.querySelector<HTMLElement>(m.back ?? '.planbar__btn') ?? box.current?.querySelector<HTMLElement>('.planbar__btn'))?.focus({ preventScroll: true });
    }, 0);
  };
  const today = Db.localDay(Date.now());
  const plan = view.plan;
  const st = plan ? Pn.planState(ws, plan, today) : null;
  const redo = () => {
    if (!plan) return;
    const s = Pn.redoSettings(plan, today);
    const ids = Pn.openIn(ws, view);
    const r = Pn.computePlan(ws, ids, s, plan.tasks);
    const now = Date.now();
    const by = ws.profile?.name || undefined;
    const { undo, count } = Pn.applyResult(ws, r, s, { view: view.id, now, today, by });
    dispatch({ type: 'planApply', view: view.id, ids, settings: s, save: true, now, today, by });
    tell(T.redone(count), () => (dispatch({ type: 'planUndo', undo, by }), say(T.undone)), '.planbar__redo');
  };
  const drop = () => {
    if (!plan) return;
    dispatch({ type: 'planDrop', view: view.id });
    const keep = plan;
    tell(T.dropped, () => (dispatch({ type: 'planUndo', undo: { view: view.id, plan: keep, dayBoards: !!view.dayBoards, notes: [] } }), say(T.undone)), '.planbar__drop');
  };
  // V340: Plan beenden und alle Termine entfernen – Karten bleiben (Sheet und Tagesboards); Rückgängig am Ort
  const clear = () => {
    if (!plan) return;
    const by = ws.profile?.name || undefined;
    const { undo, count } = Pn.clearDates(ws, view.id);
    dispatch({ type: 'planClear', view: view.id, by });
    tell(T.cleared(count), () => (dispatch({ type: 'planUndo', undo, by }), say(T.undone)), '.planbar__clear');
  };
  // V322 (F-276 Abschnitt 5, B9 Pull): am Tagesboard eine eigene Zeile mit „Nächste holen“ – holt die nächste Aufgabe
  // aus dem Plan des Sheets (bzw. nach Termin) aufs Board; Meldung am Ort mit Rückgängig
  const daySrc = view.dayOf ? No.viewById(ws, view.dayOf.sheet) : undefined;
  const next = view.dayOf ? Db.pullNext(ws, view.id) : null;
  const pullOne = () => {
    if (!next) return tell(T.pullNone);
    const by = ws.profile?.name || undefined;
    const title = No.titleOf(No.noteById(ws, next.id)!) || T.untitled;
    dispatch({ type: 'dayPull', board: view.id, now: Date.now(), by });
    tell(T.pulled(title), () => (dispatch({ type: 'dayPullUndo', undo: next.undo, by }), say(T.pullUndone(title))), '.planbar__pull');
  };
  if (!plan && !msg && !open && !view.dayOf) return null;
  return (
    <div ref={box} className="planbar" role="group" aria-label={view.dayOf ? T.boardLabel : T.lineLabel}>
      {view.dayOf && (
        <p className="planbar__line">
          <Icon name="calendarView" size={14} />
          <span>{T.dayLine(daySrc?.name ?? '')}</span>
          <span className="planbar__small">· {daySrc?.plan?.mode === 'pull' ? T.dayPull : T.dayDue}</span>
          <span className="planbar__btns">
            <button type="button" className="planbar__btn planbar__pull" title={next ? T.pullHint : T.pullNone} aria-disabled={!next} onClick={pullOne}>
              {T.pull}
            </button>
          </span>
        </p>
      )}
      {plan && st && (
        <p className="planbar__line planbar__line--plan">
          <Icon name="calendarView" size={14} />
          <span>{T.line(plan.to)}</span>
          {st.over ? (
            <span className="planbar__state">{st.total && st.done === st.total ? T.lineDone : T.lineOver}</span>
          ) : (
            <>
              <span>· {T.lineToday(st.today)}</span>
              <span className={`planbar__state${st.behind ? ' is-behind has-fx' : ''}`}>· {st.behind ? T.lineBehind(st.behind) : T.lineOk}</span>
            </>
          )}
          <span className="planbar__small">· {T.lineProgress(st.done, st.total)}</span>
          <span className="planbar__btns">
            <button type="button" className="planbar__btn" title={T.editHint} onClick={() => setOpen({ start: Pn.settingsOf(plan) })}>
              {T.edit}
            </button>
            <button type="button" className="planbar__btn planbar__redo" title={T.redoHint} onClick={redo}>
              {T.redo}
            </button>
            <button type="button" className="planbar__btn planbar__drop" title={T.dropHint} onClick={drop}>
              {T.drop}
            </button>
            <button type="button" className="planbar__btn planbar__clear" title={T.clearHint} onClick={clear}>
              {T.clear}
            </button>
          </span>
        </p>
      )}
      {msg && (
        <p className="planbar__msg" role="status">
          {msg.text}
          {msg.undo && (
            <button type="button" className="note__undo planbar__undo" onClick={() => undoNow(msg)}>
              {T.undo}
            </button>
          )}
        </p>
      )}
      {open && (
        <SpreadDialog
          ws={ws}
          dispatch={dispatch}
          view={view}
          pick={open.pick}
          start={open.start}
          name={view.name}
          onClose={() => setOpen(null)}
          onDone={(text, undo) => tell(text, () => (undo(), say(T.undone)))}
        />
      )}
    </div>
  );
}
