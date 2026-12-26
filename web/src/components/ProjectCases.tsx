/**
 * A538 (F-290, Doc A531, P12): Cases eines Projekts am Steckbrief – anlegen, aufrufen, zuordnen. Beim Anlegen hakst du an, was der Case
 * öffnet: Collections, dazu Notizen, Tasks und Docs aus dem Projekt. Plan, Uhrzeit und Farbe stehen im Cockpit „Collections“.
 */
import { type FormEvent, useRef, useState } from 'react';
import { caseHasContent, caseIsOpen } from '../workspace/caseOpen';
import { setsOfCase } from '../workspace/caseSets';
import * as Cs from '../workspace/cases';
import { type NewSheet, SHEET_GROUPS, casesOfProject, freeCases, projectSheets } from '../workspace/projectCase';
import { researchName, researchView } from '../workspace/research';
import { CASE_SET_TEXT as ST, CASE_TEXT as CT, PLAN_EDIT_TEXT as PT, PROJECT_CASE_TEXT as T } from '../workspace/terms';
import type { Project, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { newId } from '../workspace/workspace';
import { sheetTitle } from '../workspace/pads';
import { PlanPic } from './PlanPic';
import { Dot } from './Cases';
import { Icon } from './Icon';

interface Said { text: string; undo?: () => void }

export function ProjectCases({ ws, p, dispatch, say, onCase, onEdit }: { ws: Workspace; p: Project; dispatch: (a: Action) => void; say: (t: string) => void; onCase?: (id: string) => void; /** Cockpit „Collections“ an diesem Case */ onEdit?: (id: string) => void }) {
  const box = useRef<HTMLElement>(null); const [open, setOpen] = useState(false); const [said, setSaid] = useState<Said | null>(null);
  const [name, setName] = useState(p.name); const [error, setError] = useState(''); const [on, setOn] = useState<ReadonlySet<string>>(new Set());
  const mine = casesOfProject(ws, p); const free = freeCases(ws); const all = ws.portalSets ?? []; const sheets = projectSheets(ws, p.id);
  const focus = (sel: string) => window.setTimeout(() => box.current?.querySelector<HTMLElement>(sel)?.focus(), 0);
  const tell = (text: string, undo?: () => void) => { setSaid({ text, undo }); say(text); };
  const shut = () => { setOpen(false); setError(''); focus('.pjcase__new'); };
  const show = () => { setName(p.name); setOn(new Set()); setSaid(null); setError(''); setOpen(true); focus('.pjcase__form input'); };
  const toggle = (id: string) => { const next = new Set(on); if (!next.delete(id)) next.add(id); setOn(next); };
  const tick = (id: string, label: string, dot?: string, isNew?: boolean) => <label key={id}><input type="checkbox" checked={on.has(id)} onChange={() => toggle(id)} />{dot !== undefined && <Dot color={dot} />} <span>{label}{isNew && <small> · {T.fresh}</small>}</span></label>;
  const add = (e: FormEvent) => {
    e.preventDefault(); const n = name.trim();
    if (!n) return setError(CT.needName);
    if (Cs.casesOf(ws).length >= Cs.CASE_MAX) return setError(CT.fullCases(Cs.CASE_MAX));
    const id = newId(); const make: NewSheet[] = [];
    if (on.has('new:block')) make.push({ id: newId(), kind: 'block', name: researchName(ws, p.id), research: true });
    if (on.has('new:todo')) make.push({ id: newId(), kind: 'todo', name: PT.newNames.todo!(n) });
    const sets = all.filter((s) => on.has(s.id)).map((s) => s.id); const picked = sheets.filter((s) => on.has(s.id)).map((s) => s.id);
    dispatch({ type: 'projectCase', wish: { id, project: p.id, name: n, color: p.accent ?? Cs.nextColor(Cs.casesOf(ws).map((c) => c.color)), sets, sheets: picked, make } });
    setOpen(false); setError('');
    tell(T.made(n, sets.length + picked.length + make.length > 0), () => { dispatch({ type: 'projectCaseUndo', id, made: make.map((m) => m.id) }); setSaid(null); say(CT.undone(n)); focus('.pjcase__new'); });
    focus(sets.length + picked.length + make.length ? `li[data-case="${CSS.escape(id)}"] .csets__call` : `li[data-case="${CSS.escape(id)}"] .pjcase__edit`);
  };
  const link = (id: string, to: string | null) => {
    const c = Cs.casesOf(ws).find((x) => x.id === id); if (!c) return; const was = p.scope === id;
    dispatch({ type: 'caseProject', id, project: to });
    tell(to ? T.linked(c.name) : T.out(c.name), () => { dispatch({ type: 'caseProject', id, project: to ? null : p.id }); if (was) dispatch({ type: 'projectEdit', id: p.id, patch: { scope: id } }); setSaid(null); say(CT.undone(c.name)); focus('.pjcase__new'); });
    focus('.csets__note button');
  };
  return (
    <section ref={box} className="pjcase csets__box" aria-label={T.head}>
      <div className="csets__head"><h5 className="cases__subhead">{T.head}</h5><p className="help__text">{T.lead}</p></div>
      {said && <p className="csets__note" role="status">{said.text}{said.undo && <button type="button" className="help__run" onClick={said.undo}><Icon name="undo" size={13} className="icon icon--inline" /> {CT.undo}</button>}</p>}
      {mine.length > 0 && <ul className="csets__list ccard__list" aria-label={T.list(p.name)}>{mine.map((c) => { const sets = setsOfCase(ws, c); return (
        <li key={c.id} className="cases__space ccard" data-case={c.id}>
          <div className="cases__row"><span className="cases__name"><Dot color={c.color} /> {c.name}</span></div>
          <PlanPic c={c} sets={sets} title={(s) => sheetTitle(ws, s)} />
          <span className="csets__do">
            {onCase && caseHasContent(ws, c) && <button type="button" className="csets__call" aria-label={ST.callOf(c.name, sets.length)} onClick={() => onCase(c.id)}><Icon name="collection" className="icon icon--inline" /> {caseIsOpen(ws, c.id) ? ST.show : ST.call}</button>}
            {onEdit && <button type="button" className="help__run pjcase__edit" title={T.editHint} aria-label={T.editOf(c.name)} onClick={() => onEdit(c.id)}>{T.edit}</button>}
            <button type="button" className="help__run pjcase__out" title={T.takeOutHint} aria-label={T.takeOutOf(c.name)} onClick={() => link(c.id, null)}>{T.takeOut}</button>
          </span>
        </li>
      ); })}</ul>}
      <div className="csets__do">
        <button type="button" className="help__run pjcase__new" aria-expanded={open} onClick={() => (open ? shut() : show())}><Icon name="plus" size={13} className="icon icon--inline" /> {T.add}</button>
        {free.length > 0 && <label className="pjcase__have"><span>{T.have}</span><select value="" onChange={(e) => e.target.value && link(e.target.value, p.id)}><option value="">{T.choose}</option>{free.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      </div>
      {open && (
        <form className="pjcase__form" aria-label={T.formOf(p.name)} onSubmit={add} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } }}>
          <label className="pjcase__name"><span>{T.name}</span><input value={name} maxLength={60} aria-invalid={!!error} onChange={(e) => { setName(e.target.value); setError(''); }} /></label>
          <p className="help__text">{T.pick}</p>
          <fieldset><legend>{T.collections}</legend>{all.length ? <div className="csets__pick">{all.map((s) => tick(s.id, s.name, s.tint?.accent ?? s.tint?.frame ?? ''))}</div> : <p className="help__text">{ST.none}</p>}</fieldset>
          {SHEET_GROUPS.map((g) => { const l = sheets.filter((s) => s.group === g); const fresh = g === 'notes' && !researchView(ws, p.id) ? tick('new:block', researchName(ws, p.id), undefined, true) : g === 'tasks' ? tick('new:todo', PT.newNames.todo!(name.trim() || p.name), undefined, true) : null; return (l.length > 0 || fresh) && (
            <fieldset key={g}><legend>{T.groups[g]}</legend><div className="csets__pick">{l.map((s) => tick(s.id, s.name))}{fresh}</div></fieldset>
          ); })}
          {error && <p className="layouts__error" role="alert">{error}</p>}
          <span className="csets__do"><button type="submit" className="csets__call"><Icon name="plus" className="icon icon--inline" /> {ST.addCase}</button><button type="button" className="help__run" onClick={shut}>{T.cancel}</button></span>
        </form>
      )}
    </section>
  );
}
