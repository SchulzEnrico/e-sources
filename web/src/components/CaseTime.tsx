/**
 * A509 (F-117): Uhrzeit eines Cases einstellen (`CaseWhenRow`) und der Vorschlag in der Kopfleiste (`CaseHint`).
 * Der Vorschlag liegt in der Leiste, nie über der Fläche, nimmt keinen Fokus und wechselt nichts von selbst.
 */
import { type KeyboardEvent, type RefObject, useEffect, useState } from 'react';
import { type CaseMeet, MEET_BEFORE, WEEK, WHEN_DEFAULT, daysText, projectsOfCase } from '../workspace/caseTime';
import { AFTER_WORK_TEXT as AT, CASE_TIME_TEXT as T } from '../workspace/terms';
import type { Case, CaseWhen, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { Icon } from './Icon';

export const whenText = (w: CaseWhen): string => (w.days.length ? T.at(daysText(w.days, AT.daysShort, T.daily), w.from, w.to) : T.noDay);

export function CaseWhenRow({ ws, c, dispatch, say, back }: { ws: Workspace; c: Case; dispatch: (a: Action) => void; say: (t: string) => void; back: RefObject<HTMLButtonElement | null>; }) {
  const w = c.when;
  const put = (when: CaseWhen | null, on?: boolean) => { dispatch({ type: 'caseWhen', caseId: c.id, when }); if (on !== undefined) say(T.said(c.name, on)); };
  const from = projectsOfCase(ws, c.id).map((p) => p.name);
  const esc = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); back.current?.click(); back.current?.focus(); };
  return (
    <div className="csets__when" role="group" aria-label={T.of(c.name)} onKeyDown={esc}>
      <label className="cases__work"><input type="checkbox" checked={!!w} onChange={(e) => put(e.target.checked ? WHEN_DEFAULT : null, e.target.checked)} /><span>{T.box}</span></label>
      <p className="help__text">{T.hint}</p>
      {w && (
        <div className="cases__planrow">
          <label className="cases__time"><span>{T.from}</span><input type="time" value={w.from} onChange={(e) => e.target.value && put({ ...w, from: e.target.value })} /></label>
          <label className="cases__time"><span>{T.to}</span><input type="time" value={w.to} onChange={(e) => e.target.value && put({ ...w, to: e.target.value })} /></label>
          <fieldset className="cases__days"><legend>{T.days}</legend>
            {WEEK.map((d) => (
              <label key={d} className="cases__day" title={AT.days[d]}>
                <input type="checkbox" checked={w.days.includes(d)} aria-label={AT.days[d]} onChange={(e) => put({ ...w, days: e.target.checked ? [...w.days, d] : w.days.filter((x) => x !== d) })} />
                <span aria-hidden="true">{AT.daysShort[d]}</span>
              </label>
            ))}
          </fieldset>
        </div>
      )}
      <label className="cases__work"><input type="checkbox" checked={!!c.meets} onChange={(e) => { dispatch({ type: 'caseMeets', caseId: c.id, on: e.target.checked }); say(T.meetSaid(c.name, e.target.checked)); }} /><span>{T.meetBox}</span></label>
      <p className="help__text">{T.meetHint(MEET_BEFORE)}{c.meets && <> {from.length ? T.meetFrom(from) : T.meetNone}</>}</p>
    </div>
  );
}

/** Ab dieser Breite bleibt der Vorschlag immer sichtbar, darunter liegt er bei Platzmangel unter „weitere Elemente“ */
const WIDE = '(min-width: 1000px)';
/** „Passt jetzt: Bewerbung | ✕“ in der Kopfleiste, vor einem Termin „Termin 10:00: Bewerbung | ✕“ */
export function CaseHint({ c, meet: m, say, onCall, onSkip }: { c: Case; meet?: CaseMeet; say: (t: string) => void; onCall: () => void; onSkip: () => void }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => { const m = window.matchMedia(WIDE); const on = () => setWide(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  // erst nach dem Messen der Leiste ansagen, dann steht fest, ob der Knopf zu sehen ist
  useEffect(() => { const t = window.setTimeout(() => say(m ? T.meetNow(c.name, m.time) : T.now(c.name)), 400); return () => window.clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span key={wide ? 'wide' : 'slim'} className={`tb-padbox tb-casebox${wide ? ' tb-casebox--keep' : ''}`} role="group" aria-label={m ? T.meetGroup : T.group}>
      <span className="tb-padname" aria-hidden="true">{m ? T.meetCap(m.time) : T.cap}</span>
      <span className="kbar tb-casebar">
        <button type="button" className="tb-casego" title={m ? T.meetGoHint(c.name, m.time, m.title) : T.goHint(c.name)} aria-label={m ? T.meetGo(c.name, m.time, m.title) : T.go(c.name)} onClick={onCall}>
          <span className="cases__dot" style={c.color ? { background: c.color } : undefined} aria-hidden="true" /><span className="tb-casename">{c.name}</span>
        </button>
        <button type="button" className="tb-caseno" title={m ? T.meetSkipHint : T.skipHint} aria-label={m ? T.meetSkip(c.name) : T.skip(c.name)} onClick={onSkip}><Icon name="close" size={12} /></button>
      </span>
    </span>
  );
}
