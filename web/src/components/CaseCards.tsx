/**
 * A534 (F-290, Doc A531, P9): Oben im Cockpit „Collections“ die Cases, nach Spaces geordnet, sobald es welche gibt. Jeder Case ist eine Karte mit kleinem Bild seiner
 * Aufteilung, seinen Collections und „Aufrufen“. Anlegen, zuordnen, umbenennen und löschen geht gleich hier.
 */
import { type FormEvent, useRef, useState } from 'react';
import { caseHasContent, caseIsOpen } from '../workspace/caseOpen';
import { planSets } from '../workspace/casePlan';
import { setsOfCase } from '../workspace/caseSets';
import * as Cs from '../workspace/cases';
import { sheetTitle } from '../workspace/pads';
import type { ScreenSetup } from '../workspace/screen';
import { CASE_SET_TEXT as ST, CASE_TEXT as CT, PROJECT_CASE_TEXT as PJT } from '../workspace/terms';
import { projectOfCase } from '../workspace/projectCase';
import type { Case, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { newId } from '../workspace/workspace';
import { CaseSets, ColorSelect, NameRow, RemoveButton } from './Cases';
import { CaseAlso, SpaceButton, SpacePick } from './CaseSpaces';
import { Icon } from './Icon';
import { PlanPic } from './PlanPic';

export function CaseCards(p: { ws: Workspace; dispatch: (a: Action) => void; say: (t: string) => void; onCase: (id: string) => void; desk?: () => ScreenSetup; onManage: () => void }) {
  const { ws } = p; const box = useRef<HTMLElement>(null); const spaces = Cs.spacesOf(ws); const cases = Cs.casesOf(ws);
  const [name, setName] = useState(''); const [error, setError] = useState('');
  const [spaceOpen, setSpaceOpen] = useState(''); // A539
  const [made, setMade] = useState(''); const [gone, setGone] = useState<{ snap: Cs.CasesSnap; name: string } | null>(null);
  const focus = (sel: string) => window.setTimeout(() => box.current?.querySelector<HTMLElement>(sel)?.focus(), 0);
  const add = (e: FormEvent) => {
    e.preventDefault(); const n = name.trim();
    if (!n) return setError(CT.needName);
    if (cases.length >= Cs.CASE_MAX) return setError(CT.fullCases(Cs.CASE_MAX));
    const id = newId(); p.dispatch({ type: 'caseAdd', id, space: '', name: n, color: Cs.nextColor(cases.map((c) => c.color)) });
    setName(''); setError(''); setGone(null); setMade(id); p.say(ST.made(n)); focus(`.csets[data-case="${CSS.escape(id)}"] .csets__pick input`);
  };
  const remove = (c: Case) => { setGone({ snap: Cs.snapCases(ws), name: c.name }); p.dispatch({ type: 'caseDelete', id: c.id }); p.say(CT.removed(c.name)); focus('.csets__gone button'); };
  const free = cases.filter((c) => !spaces.some((s) => s.id === c.space));
  const call = (c: Case) => caseHasContent(ws, c) && <button type="button" className="csets__call" aria-label={ST.callOf(c.name, setsOfCase(ws, c).length)} onClick={() => p.onCase(c.id)}><Icon name="collection" className="icon icon--inline" /> {caseIsOpen(ws, c.id) ? ST.show : ST.call}</button>;
  /** A539: von einem weiteren Space zur Karte im ersten */
  const toCard = (c: Case) => { const b = box.current?.querySelector<HTMLElement>(`[data-spacebtn="${CSS.escape(c.id)}"]`); b?.closest('.ccard')?.scrollIntoView({ block: 'nearest' }); b?.focus(); };
  const cards = (list: Case[], label: string, space = '') => <ul className="csets__list ccard__list" aria-label={label}>{list.map((c) => { if (c.space !== space && space) return <CaseAlso key={c.id} ws={ws} c={c} onGo={() => toCard(c)}>{call(c)}</CaseAlso>; const sets = setsOfCase(ws, c); const inPlan = planSets(c.plan); const rest = c.plan?.tree ? sets.filter((x) => !inPlan.includes(x.id)) : []; return (
    <li key={c.id} className="cases__space ccard">
      <NameRow id={c.id} name={c.name} color={c.color} onRename={(n) => { p.dispatch({ type: 'caseEdit', id: c.id, name: n }); p.say(CT.renamed(n.trim())); }}>
        <ColorSelect value={c.color} label={CT.colorOf(c.name)} onPick={(color) => p.dispatch({ type: 'caseEdit', id: c.id, color })} />
        {/* Den Space zeigt die Karte erst, wenn es welche gibt. Er steht zuletzt, bei mehreren Namen rutscht nur er in die nächste Zeile */}
        <RemoveButton name={c.name} ask={CT.askCase(c.name)} onRemove={() => remove(c)} />
        <SpaceButton ws={ws} c={c} open={spaceOpen === c.id} onOpen={(o) => setSpaceOpen(o ? c.id : '')} />
      </NameRow>
      <SpacePick ws={ws} c={c} open={spaceOpen === c.id} onOpen={(o) => setSpaceOpen(o ? c.id : '')} dispatch={p.dispatch} say={p.say} root={() => box.current} />
      <PlanPic c={c} sets={sets} title={(s) => sheetTitle(ws, s)} />
      {projectOfCase(ws, c) && <p className="sset__at ccard__project">{PJT.of(projectOfCase(ws, c)!.name)}</p>}
      {rest.length > 0 && <p className="sset__at">{ST.rest(rest.map((x) => x.name))}</p>}
      <CaseSets ws={ws} c={c} dispatch={p.dispatch} say={p.say} desk={p.desk} chips startOpen={made === c.id}>
        {call(c)}
      </CaseSets>
    </li>
  ); })}</ul>;
  return (
    <section ref={box} className="cases__space csets__box" aria-label={ST.head}>
      <div className="csets__head"><h3 className="cases__subhead">{ST.head}</h3><p className="help__text">{ST.term}</p>
        <button type="button" onClick={p.onManage}><Icon name="layouts" className="icon icon--inline" /> {ST.manage}</button></div>
      <form className="sset__new ccard__new" onSubmit={add}>
        <label className="srcc__filter-label"><span>{CT.newCase}</span><input className="radar__filter srcc__filter" value={name} maxLength={60} placeholder={ST.newCaseHint} onChange={(e) => { setName(e.target.value); setError(''); }} /></label>
        <button type="submit"><Icon name="plus" className="icon icon--inline" /> {ST.addCase}</button>
        {error && <span className="sset__say" role="alert">{error}</span>}
      </form>
      {gone && <p className="sset__gone csets__gone" role="status">{CT.removed(gone.name)}{' '}
        <button type="button" onClick={() => { p.dispatch({ type: 'casesRestore', snap: gone.snap }); p.say(CT.undone(gone.name)); setGone(null); focus('.ccard__new input'); }}><Icon name="undo" className="icon icon--inline" /> {CT.undo}</button></p>}
      {!cases.length && <p className="help__text">{CT.empty}</p>}
      {free.length > 0 && (spaces.length ? <section className="ccard__space" aria-label={CT.noSpaceHead}><h4 className="ccard__spacename">{CT.noSpaceHead}</h4>{cards(free, CT.noSpaceHead)}</section> : cards(free, CT.cases))}
      {spaces.map((s) => { const mine = Cs.casesIn(ws, s.id); return (
        <section key={s.id} className="ccard__space" aria-label={CT.spaceLabel(s.name)}>
          <h4 className="ccard__spacename"><span className="cases__dot" style={s.color ? { background: s.color } : undefined} aria-hidden="true" /> {s.name} <span className="sset__tag">{ST.spaceTag}</span></h4>
          {mine.length ? cards(mine, CT.casesIn(s.name), s.id) : <p className="help__text">{CT.noCases}</p>}
        </section>
      ); })}
    </section>
  );
}
