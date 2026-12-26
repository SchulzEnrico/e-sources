/**
 * F-116 mit F-53 Stufe 1 (V54): Oberfläche für Cases & Spaces.
 * - CasesDialog: Cases & Spaces anlegen, umbenennen, einfärben, verschieben, löschen (Rückfrage + Rückgängig).
 * - CaseSets: benannte Portale eines Cases zuordnen, auch im Cockpit „Benannte Portale“. Mit Layouts hat ein Case nichts zu tun (A507).
 * Alles mit nativen Bedienelementen, vollständig per Tastatur (NF-03); Begriffe stehen sichtbar dabei.
 */
import { focusShown } from './Overflow';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import * as Cs from '../workspace/cases';
import { newId } from '../workspace/workspace';
import { type CaseCall, type Called, setsOfCase } from '../workspace/caseSets';
import { type Opened, caseHasContent, takePlan } from '../workspace/caseOpen';
import { planSize } from '../workspace/casePlan';
import { spacesOfCase } from '../workspace/caseSpaces';
import type { ScreenSetup } from '../workspace/screen';
import { AFTER_WORK_TEXT as AT, CASE_SET_TEXT as ST, CASE_SPACE_TEXT as CST, CASE_TEXT as CT, CASE_TIME_TEXT as WT, DIALOG_TEXT, GROUP_TEXT } from '../workspace/terms';
import * as AW from '../workspace/afterWork';
import * as CTpl from '../workspace/caseTemplates';
import { CASE_TPL_TEXT as TT } from '../workspace/terms';
import type { Case, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { DialogFoot } from './DialogFoot';
import { Icon } from './Icon';
import { MoreLine } from './MoreLine';
import { CaseAlso, SpaceButton, SpacePick } from './CaseSpaces';
import { CaseWhenRow, whenText } from './CaseTime';
import { PlanEdit } from './PlanEdit';
import { VacationPart } from './Vacation';
import { PlanPic } from './PlanPic';
import { backdropClose } from '../workspace/backdrop';

const colorName = (c?: string) => {
  const i = c ? Cs.CASE_COLORS.indexOf(c as (typeof Cs.CASE_COLORS)[number]) : -1;
  return i >= 0 ? CT.colorNames[i] : CT.noColor;
};

/** Farbpunkt – nur Bild, die Farbe steht als Text daneben bzw. im Namen des Felds. */
export const Dot = ({ color }: { color?: string }) => <span className="cases__dot" style={color ? { background: color } : undefined} aria-hidden="true" />;

/** Esc nur hier verbrauchen (sonst schließt der Dialog bzw. das Cockpit). */
const escape = (e: KeyboardEvent, run: () => void) => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  run();
};

export function ColorSelect({ value, label, onPick }: { value?: string; label: string; onPick: (c: string | null) => void }) {
  return (
    <label className="cases__color" title={label}>
      <Dot color={value} />
      <span className="sr-only">{label}</span>
      <select value={value ?? ''} aria-label={label} onChange={(e) => onPick(e.target.value || null)}>
        <option value="">{CT.noColor}</option>
        {Cs.CASE_COLORS.map((c, i) => (
          <option key={c} value={c}>
            {CT.colorNames[i]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Name mit „Umbenennen“ – Bearbeiten als kleines Formular mit sichtbarem Abschluss (F-191). */
export function NameRow(p: { id: string; name: string; color?: string; heading?: boolean; onRename: (name: string) => void; children?: ReactNode }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(p.name);
  const btn = useRef<HTMLButtonElement>(null);
  const close = () => {
    setEdit(false);
    window.setTimeout(() => btn.current?.focus(), 0);
  };
  if (edit) {
    return (
      <form
        className="cases__edit"
        onKeyDown={(e) => escape(e, close)}
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim() && draft.trim() !== p.name) p.onRename(draft);
          close();
        }}
      >
        <input autoFocus value={draft} maxLength={60} aria-label={CT.renameOf(p.name)} title={DIALOG_TEXT.renameHint} onChange={(e) => setDraft(e.target.value)} />
        <button type="submit" className="help__run">
          {DIALOG_TEXT.apply}
        </button>
        <button type="button" className="help__run" onClick={close}>
          {DIALOG_TEXT.cancel}
        </button>
      </form>
    );
  }
  const Tag = p.heading ? 'h3' : 'span';
  return (
    <div className="cases__row" data-id={p.id}>
      <Tag className="cases__name">
        <Dot color={p.color} /> {p.name}
      </Tag>
      <span className="cases__tools">
        <button
          type="button"
          ref={btn}
          className="help__run"
          aria-label={CT.renameOf(p.name)}
          title={CT.renameOf(p.name)}
          onClick={() => {
            setDraft(p.name);
            setEdit(true);
          }}
        >
          <Icon name="rename" size={13} className="icon icon--inline" />
        </button>
        {p.children}
      </span>
    </div>
  );
}

/** Kleines Formular „Neuer Space“/„Neuer Case“ mit Anlegen-Knopf. */
function AddForm(p: { label: string; hint: string; disabled?: string; onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (p.disabled) return setError(p.disabled);
    if (!name.trim()) return setError(CT.needName);
    p.onAdd(name);
    setName('');
    setError('');
  };
  return (
    <form className="cases__add" onSubmit={submit} title={DIALOG_TEXT.createHint}>
      <label>
        <span className="sr-only">{p.label}</span>
        <input value={name} maxLength={60} placeholder={`${p.label} – ${p.hint}`} aria-label={p.label} aria-invalid={!!error} onChange={(e) => { setName(e.target.value); setError(''); }} />
      </label>
      <button type="submit" className="help__run">
        <Icon name="plus" size={13} className="icon icon--inline" /> {DIALOG_TEXT.create}
      </button>
      {error && (
        <span className="layouts__error" role="alert">
          {error}
        </span>
      )}
    </form>
  );
}

/** Löschen mit Rückfrage an Ort und Stelle (Fokus auf „Löschen“, Esc bricht ab). */
export function RemoveButton({ name, ask, onRemove }: { name: string; ask: string; onRemove: () => void }) {
  const [asking, setAsking] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const cancel = () => {
    setAsking(false);
    window.setTimeout(() => btn.current?.focus(), 0);
  };
  if (asking) {
    return (
      <span className="layouts__ask cases__ask" role="group" aria-label={ask} onKeyDown={(e) => escape(e, cancel)}>
        <span>{ask}</span>
        <button data-del="" type="button" className="help__run" autoFocus onClick={onRemove}>
          {CT.remove}
        </button>
        <button type="button" className="help__run" onClick={cancel}>
          {DIALOG_TEXT.cancel}
        </button>
      </span>
    );
  }
  return (
    <button type="button" data-del="" ref={btn} className="help__run" aria-label={CT.removeOf(name)} title={CT.removeOf(name)} onClick={() => setAsking(true)}>
      <Icon name="remove" size={13} className="icon icon--inline" />
    </button>
  );
}

export function CasesDialog({ ws, dispatch, say, onClose, call, onCase }: { ws: Workspace; dispatch: (a: Action) => void; say: (text: string) => void; onClose: () => void; /** Bildschirm des Desks, für „Vom Desk übernehmen“ */ call?: () => CaseCall; /** A540: Case aufrufen, der Dialog schließt vorher */ onCase?: (id: string) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [start] = useState(() => Cs.snapCases(ws));
  const [startTimes] = useState(() => ({ plan: ws.workPlan, vacation: ws.vacation })); // A542: „Zurücksetzen“ nimmt auch Zeitplan und Urlaub zurück
  const [undo, setUndo] = useState<{ snap: Cs.CasesSnap; name: string } | null>(null);
  const [spaceOpen, setSpaceOpen] = useState(''); // A539
  const [back] = useState(() => document.activeElement as HTMLElement | null);
  const spaces = Cs.spacesOf(ws);
  const cases = Cs.casesOf(ws);
  // V209 (F-64 G7): Gruppen aller Desks (mit Desk-Namen, sobald es mehrere Desks mit Gruppen gibt)
  const groupDesks = Object.keys(ws.deskGroups ?? {});
  const groupChoices = groupDesks.flatMap((d) =>
    (ws.deskGroups?.[d] ?? []).map((g) => ({ id: g.id, label: groupDesks.length > 1 ? `${g.name} (${d ? (ws.windows.find((w) => w.id === d)?.name ?? d) : 'Main Desk'})` : g.name })),
  );
  const changed = JSON.stringify([start, startTimes]) !== JSON.stringify([Cs.snapCases(ws), { plan: ws.workPlan, vacation: ws.vacation }]);
  const focusLater = (sel: string) => window.setTimeout(() => dlg.current?.querySelector<HTMLElement>(sel)?.focus(), 0);

  useEffect(() => {
    const el = dlg.current;
    if (!el) return;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('.cases__body input, .cases__body button')?.focus();
    return () => {
      // A506: Aus der Suche geöffnet oder nach dem Wechsel zum Source Desk gibt es den Auslöser nicht mehr – dann ans Rad der Ansicht
      window.setTimeout(() => {
        const alive = back?.isConnected && back !== document.body && back.offsetParent;
        focusShown(alive ? back : document.querySelector<HTMLElement>('header .tb-mode') ?? document.querySelector<HTMLElement>('button.tb-gear'));
      }, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSpace = (name: string) => {
    const id = newId();
    dispatch({ type: 'spaceAdd', id, name, color: Cs.nextColor(spaces.map((s) => s.color)) });
    say(CT.added('Space', name.trim()));
    focusLater(`[data-space="${CSS.escape(id)}"] .cases__add input`);
  };
  const addCase = (space: string, name: string) => {
    const sp = spaces.find((s) => s.id === space);
    dispatch({ type: 'caseAdd', id: newId(), space, name, color: sp?.color ?? Cs.nextColor(cases.map((c) => c.color)) });
    say(CT.added('Case', name.trim()));
  };
  const removed = (name: string, run: Action) => {
    setUndo({ snap: Cs.snapCases(ws), name });
    dispatch(run);
    say(CT.removed(name));
    focusLater('.cases__undo button');
  };

  const caseRow = (c: Case) => (
                    <li key={c.id}>
                      <NameRow id={c.id} name={c.name} color={c.color} onRename={(name) => { dispatch({ type: 'caseEdit', id: c.id, name }); say(CT.renamed(name.trim())); }}>
                        <ColorSelect value={c.color} label={CT.colorOf(c.name)} onPick={(col) => { dispatch({ type: 'caseEdit', id: c.id, color: col }); say(CT.recolored(c.name, colorName(col ?? undefined))); }} />
                        <SpaceButton ws={ws} c={c} open={spaceOpen === c.id} onOpen={(o) => setSpaceOpen(o ? c.id : '')} />
                        {/* V209 (F-64 G7): Gruppe, die dieser Case hervorhebt */}
                        {groupChoices.length > 0 && (
                          <label className="cases__move" title={GROUP_TEXT.caseHint}>
                            <span className="sr-only">{`${GROUP_TEXT.caseField}: ${c.name}`}</span>
                            <select
                              value={c.group ?? ''}
                              aria-label={`${GROUP_TEXT.caseField}: ${c.name}`}
                              onChange={(e) => {
                                const g = groupChoices.find((x) => x.id === e.target.value);
                                dispatch({ type: 'caseGroup', caseId: c.id, group: g ? g.id : null });
                                say(`${GROUP_TEXT.caseField}: ${g ? g.label : GROUP_TEXT.caseNone}.`);
                              }}
                            >
                              <option value="">{`${GROUP_TEXT.caseField}: ${GROUP_TEXT.caseNone}`}</option>
                              {groupChoices.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        {/* V265 (F-116 Schritt 3, V1): Case als Vorlage speichern – Meldung im Abschnitt „Case-Vorlagen“ */}
                        <button type="button" className="help__run cases__tplsave" title={TT.saveHint} onClick={() => window.dispatchEvent(new CustomEvent(TPL_SAVE, { detail: c.id }))}>
                          {TT.save}
                        </button>
                        <RemoveButton name={c.name} ask={CT.askCase(c.name)} onRemove={() => removed(c.name, { type: 'caseDelete', id: c.id })} />
                      </NameRow>
                      <SpacePick ws={ws} c={c} open={spaceOpen === c.id} onOpen={(o) => setSpaceOpen(o ? c.id : '')} dispatch={dispatch} say={say} root={() => dlg.current} />
                      <CaseSets ws={ws} c={c} dispatch={dispatch} say={say} desk={call && (() => call().setup)} />
                    </li>
  );
  const free = cases.filter((c) => !spaces.some((s) => s.id === c.space));
  const full = cases.length >= Cs.CASE_MAX ? CT.fullCases(Cs.CASE_MAX) : undefined;
  return (
    <dialog
      ref={dlg}
      className="help layouts cases"
      aria-labelledby="cases-title"
      aria-describedby="cases-intro"
      onClose={onClose}
      onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={DIALOG_TEXT.closeEsc} aria-label={DIALOG_TEXT.closeOf(CT.title)}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="cases-title">
          <Icon name="layouts" size={16} className="icon icon--inline" /> {CT.title}
        </h2>
      </header>
      <div className="help__intro" id="cases-intro">
        {/* V161: Einführung einzeilig mit „mehr“ */}
        <MoreLine store="casesIntro">{CT.intro}</MoreLine>
        <p className="help__text">
          <b>{CT.caseTerm}</b> <b>{CT.spaceTerm}</b>
        </p>
      </div>
      <div className="help__body cases__body">
        {undo && (
          <p className="layouts__undo cases__undo" role="status">
            {CT.removed(undo.name)}{' '}
            <button
              type="button"
              className="help__run"
              onClick={() => {
                dispatch({ type: 'casesRestore', snap: undo.snap });
                say(CT.undone(undo.name));
                setUndo(null);
              }}
            >
              {CT.undo}
            </button>
          </p>
        )}
        {/* A534 (Enrico 26.12. 12:16: „erstmal nur Cases anlegen“): Cases ohne Space zuerst, ein Space ist nie nötig */}
        <section className="cases__space cases__free" aria-label={spaces.length ? CT.noSpaceHead : CT.cases}>
          <h3 className="cases__subhead">{spaces.length ? CT.noSpaceHead : CT.cases}</h3>
          <AddForm label={CT.newCase} hint={CT.newCaseHint} disabled={full} onAdd={(name) => addCase('', name)} />
          {free.length > 0 && <ul className="cases__list">{free.map(caseRow)}</ul>}
        </section>
        {spaces.map((s) => {
          const mine = Cs.casesIn(ws, s.id);
          return (
            <section key={s.id} className="cases__space" data-space={s.id} aria-label={CT.spaceLabel(s.name)}>
              <NameRow id={s.id} name={s.name} color={s.color} heading onRename={(name) => { dispatch({ type: 'spaceEdit', id: s.id, name }); say(CT.renamed(name.trim())); }}>
                <ColorSelect value={s.color} label={CT.colorOf(s.name)} onPick={(c) => { dispatch({ type: 'spaceEdit', id: s.id, color: c }); say(CT.recolored(s.name, colorName(c ?? undefined))); }} />
                {/* V264 (F-116 FS2): Arbeits-Space – „Feierabend“ blendet alles daraus aus */}
                <label className="cases__work" title={AT.workBoxHint}>
                  <input type="checkbox" checked={!!s.work} aria-label={AT.workOf(s.name)} onChange={(e) => { dispatch({ type: 'spaceWork', id: s.id, work: e.target.checked }); say(AT.workSaid(s.name, e.target.checked)); }} />
                  <span>{AT.workBox}</span>
                </label>
                {/* A542: das Gegenstück, nur wo es Sinn ergibt */}
                {!s.work && (
                  <label className="cases__work cases__priv" title={AT.privBoxHint}>
                    <input type="checkbox" checked={!!s.priv} aria-label={AT.privOf(s.name)} onChange={(e) => { dispatch({ type: 'spacePriv', id: s.id, priv: e.target.checked }); say(AT.privSaid(s.name, e.target.checked)); }} />
                    <span>{AT.privBox}</span>
                  </label>
                )}
                <RemoveButton name={s.name} ask={CT.askSpace(s.name, mine.length)} onRemove={() => removed(s.name, { type: 'spaceDelete', id: s.id })} />
              </NameRow>
              {mine.length === 0 ? (
                <p className="help__text cases__none">{CT.noCases}</p>
              ) : (
                <ul className="cases__list" aria-label={CT.casesIn(s.name)}>
                  {mine.map((c) => (c.space === s.id ? caseRow(c) : <CaseAlso key={c.id} ws={ws} c={c} onGo={() => focusLater(`[data-spacebtn="${CSS.escape(c.id)}"]`)} />))}
                </ul>
              )}
              <AddForm label={CT.newCaseIn(s.name)} hint={CT.newCaseHint} disabled={full} onAdd={(name) => addCase(s.id, name)} />
            </section>
          );
        })}
        {/* A534 (Enrico 26.12. 12:13 „wo kann ich einen Case anlegen?“): direkt unter den Spaces, vor den Vorlagen */}
        <section className="cases__space cases__space--new" aria-label={CT.newSpace}>
          <p className="help__text">{CT.whySpace}</p>
          <AddForm label={CT.newSpace} hint={CT.newSpaceHint} disabled={spaces.length >= Cs.SPACE_MAX ? CT.fullSpaces(Cs.SPACE_MAX) : undefined} onAdd={addSpace} />
        </section>
        {spaces.length > 0 && <AfterWorkPart ws={ws} dispatch={dispatch} say={say} />}
        <TemplatesPart ws={ws} dispatch={dispatch} say={say} onCase={onCase} />
      </div>
      <DialogFoot
        changed={changed}
        onReset={() => {
          dispatch({ type: 'casesRestore', snap: start });
          if (JSON.stringify(startTimes.plan) !== JSON.stringify(ws.workPlan)) dispatch({ type: 'workPlan', plan: startTimes.plan ?? null, now: Date.now() });
          if (JSON.stringify(startTimes.vacation) !== JSON.stringify(ws.vacation)) dispatch({ type: 'vacation', list: startTimes.vacation ?? [], now: Date.now() });
          setUndo(null);
          say(DIALOG_TEXT.resetDone);
        }}
        onDone={onClose}
      />
    </dialog>
  );
}

/** A504 (F-290 S9): benannte Portale eines Cases, zuordnen mit Haken – im Dialog und im Cockpit „Benannte Portale“ gleich */
export function CaseSets({ ws, c, dispatch, say, children, desk, chips, startOpen }: { /** A534: Collections als einzelne Schilder mit ✕ (Karte im Cockpit) */ chips?: boolean; /** A534: frisch angelegt, das Zuordnen ist gleich offen */ startOpen?: boolean; ws: Workspace; c: Case; dispatch: (a: Action) => void; say: (text: string) => void; children?: ReactNode; /** A533: gezeigter Desk für „Vom Desk übernehmen“ */ desk?: () => ScreenSetup }) {
  const [took, setTook] = useState<{ text: string; snap?: Cs.CasesSnap } | null>(null); const takeBtn = useRef<HTMLButtonElement>(null); const note = useRef<HTMLParagraphElement>(null);
  const tell = (text: string, snap?: Cs.CasesSnap) => { setTook({ text, snap }); say(text); if (snap) window.setTimeout(() => note.current?.querySelector('button')?.focus(), 0); };
  const take = () => { const r = desk && takePlan(ws, c.id, desk()); if (!r) return tell(ST.tookNone); const snap = Cs.snapCases(ws); dispatch({ type: 'casePlan', caseId: c.id, setup: desk!() }); tell(ST.took(c.name, r.slots, r.pads, r.dock, r.unnamed), snap); };
  const drop = () => { const snap = Cs.snapCases(ws); dispatch({ type: 'casePlan', caseId: c.id }); tell(ST.dropped(c.name), snap); };
  const size = planSize(c.plan);
  const [open, setOpen] = useState(!!startOpen); const btn = useRef<HTMLButtonElement>(null);
  const [edit, setEdit] = useState(false); const editBtn = useRef<HTMLButtonElement>(null); // A535 (P2)
  const [clock, setClock] = useState(false); const clockBtn = useRef<HTMLButtonElement>(null);
  const mine = setsOfCase(ws, c); const all = ws.portalSets ?? [];
  return (
    <div className="csets" data-case={c.id}>
      {chips && mine.length > 0 && <ul className="csets__chips" aria-label={ST.portals(mine.map((s) => s.name))}>{mine.map((s) => (
        <li key={s.id}><Dot color={s.tint?.accent ?? s.tint?.frame} /> {s.name}
          <button type="button" className="sset__x" title={ST.takeOut(s.name, c.name)} aria-label={ST.takeOut(s.name, c.name)} onClick={() => { const snap = Cs.snapCases(ws); dispatch({ type: 'caseSet', caseId: c.id, set: s.id, on: false }); tell(ST.assigned(s.name, c.name, false), snap); }}><Icon name="close" size={11} /></button></li>
      ))}</ul>}
      <span className="csets__names">{chips && mine.length ? ST.setCount(mine.length) : ST.portals(mine.map((s) => s.name))}{c.when && <> · {whenText(c.when)}</>}{c.meets && <> · {WT.meetLine}</>} · {ST.plan(size.slots, size.pads)}</span>
      <span className="csets__do">
        {children}
        <button type="button" ref={btn} className="help__run csets__assign" aria-expanded={open} aria-label={open ? undefined : ST.assignOf(c.name)} onClick={() => setOpen(!open)}>{open ? ST.done : ST.assign}</button>
        <button type="button" ref={clockBtn} className="help__run csets__assign csets__clock" aria-expanded={clock} aria-label={clock ? undefined : WT.of(c.name)} onClick={() => setClock(!clock)}>{clock ? ST.done : WT.set}</button>
        <button type="button" ref={editBtn} className="help__run csets__assign csets__plan" aria-expanded={edit} aria-label={edit ? undefined : ST.editOf(c.name)} onClick={() => setEdit(!edit)}>{edit ? ST.done : ST.edit}</button>
        {desk && <button type="button" ref={takeBtn} className="help__run csets__assign csets__take" title={ST.takeHint} aria-label={ST.takeOf(c.name)} onClick={take}>{ST.take}</button>}
        {c.plan && <button type="button" data-del="" className="help__run csets__assign csets__noplan" aria-label={ST.dropOf(c.name)} onClick={drop}>{ST.drop}</button>}
      </span>
      {took && <p ref={note} className="csets__note" role="status">{took.text}{took.snap && <>{' '}<button type="button" className="help__run" onClick={() => { dispatch({ type: 'casesRestore', snap: took.snap! }); setTook(null); say(CT.undone(c.name)); takeBtn.current?.focus(); }}><Icon name="undo" size={13} className="icon icon--inline" /> {CT.undo}</button></>}</p>}
      {edit && <PlanEdit ws={ws} c={c} dispatch={dispatch} say={say} onClose={() => { setEdit(false); editBtn.current?.focus(); }} />}
      {open && (all.length ? (
        <div className="csets__pick" role="group" aria-label={ST.assignOf(c.name)} onKeyDown={(e) => escape(e, () => { setOpen(false); btn.current?.focus(); })}>
          {all.map((s) => { const on = mine.some((m) => m.id === s.id); return (
            <label key={s.id}><input type="checkbox" checked={on} onChange={() => { dispatch({ type: 'caseSet', caseId: c.id, set: s.id, on: !on }); say(ST.assigned(s.name, c.name, !on)); }} /><Dot color={s.tint?.accent ?? s.tint?.frame} /> {s.name}</label>
          ); })}
        </div>
      ) : <p className="help__text csets__pick">{ST.none}</p>)}
      {clock && <CaseWhenRow ws={ws} c={c} dispatch={dispatch} say={say} back={clockBtn} />}
    </div>
  );
}

/** Was nach dem Wählen eines Cases gesagt wird */
export const caseSaid = (c: Case, r: Called): string => (r.sets.length ? ST.called(c.name, r.sets.length, r.pages, r.away, r.out) : ST.empty(c.name));

/** A533: Case als eigener Desk */
export const caseOpened = (c: Case, r: Opened): string => (r.already ? ST.there(c.name) : ST.opened(c.name, r.sets.length, r.pages, r.out));

/** V264 (F-116 FS1/FS5): Space je Desk und Zeitplan für den Feierabend – im Dialog „Cases & Spaces“. */
function AfterWorkPart({ ws, dispatch, say }: { ws: Workspace; dispatch: (a: Action) => void; say: (text: string) => void }) {
  const desks = [{ id: '', name: AT.mainDesk }, ...ws.windows];
  const plan = ws.workPlan;
  const now = () => Date.now();
  const setPlan = (next: AW.WorkPlan | null) => dispatch({ type: 'workPlan', plan: next, now: now() });
  return (
    <>
      <section className="cases__space cases__desks" aria-labelledby="cases-desks">
        <h3 id="cases-desks" className="cases__subhead">{AT.desksHead}</h3>
        <p className="help__text">{AT.desksIntro}</p>
        <ul className="cases__list">
          {desks.map((d) => {
            const cur = AW.deskSpaceOf(ws, d.id);
            const multi = AW.multiCaseOf(ws, d.id);
            // A539: Der Desk eines Case in mehreren Spaces richtet sich nach dem Case, hier ist nichts zu wählen
            if (multi) return <li key={d.id} className="cases__deskrow"><p className="help__text">{CST.desk(d.name, CST.list(spacesOfCase(multi).flatMap((id) => ws.spheres.find((x) => x.id === id)?.name ?? [])))}</p></li>;
            return (
              <li key={d.id || 'main'} className="cases__deskrow">
                <label className="cases__move">
                  <span>{d.name}</span>
                  <select
                    value={cur}
                    aria-label={AT.deskOf(d.name)}
                    onChange={(e) => {
                      const sp = ws.spheres.find((x) => x.id === e.target.value);
                      dispatch({ type: 'deskSpace', desk: d.id, space: sp ? sp.id : null });
                      say(AT.deskSaid(d.name, sp ? sp.name : null));
                    }}
                  >
                    <option value="">{AT.noSpace}</option>
                    {ws.spheres.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                        {x.work ? ` · ${AT.workBox}` : x.priv ? AT.privMark : ''}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="cases__space cases__plan" aria-labelledby="cases-plan">
        <h3 id="cases-plan" className="cases__subhead">{AT.planHead}</h3>
        {!AW.hasWork(ws) && <p className="help__text">{AT.noWorkYet}</p>}
        <label className="cases__work" title={AT.planHint}>
          <input
            type="checkbox"
            checked={!!plan}
            onChange={(e) => {
              setPlan(e.target.checked ? AW.PLAN_DEFAULT : null);
              say(AT.planSaid(e.target.checked));
            }}
          />
          <span>{AT.planBox}</span>
        </label>
        <p className="help__text">{AT.planHint}</p>
        {plan && (
          <div className="cases__planrow">
            <label className="cases__time">
              <span>{AT.planOff}</span>
              <input type="time" value={plan.off} onChange={(e) => e.target.value && setPlan({ ...plan, off: e.target.value })} />
            </label>
            <label className="cases__time">
              <span>{AT.planOn}</span>
              <input type="time" value={plan.on} onChange={(e) => e.target.value && setPlan({ ...plan, on: e.target.value })} />
            </label>
            <fieldset className="cases__days">
              <legend>{AT.planFree}</legend>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <label key={d} className="cases__day" title={AT.days[d]}>
                  <input
                    type="checkbox"
                    checked={plan.free.includes(d)}
                    aria-label={AT.days[d]}
                    onChange={(e) => setPlan({ ...plan, free: e.target.checked ? [...plan.free, d] : plan.free.filter((x) => x !== d) })}
                  />
                  <span aria-hidden="true">{AT.daysShort[d]}</span>
                </label>
              ))}
            </fieldset>
          </div>
        )}
      </section>
      <VacationPart ws={ws} dispatch={dispatch} say={say} />
    </>
  );
}

const TPL_SAVE = 'esource:casetplsave';

/**
 * V265 (F-116 Schritt 3, FS9/FS10): Case-Vorlagen – eigene (V1, „Als Vorlage“ am Case) und mitgelieferte (V2).
 * Inhalt vor dem Anlegen zeigen, seit A540 mit dem Plan als kleinem Bild. Anlegen ändert keinen Desk, „Aufrufen“ und „Rückgängig“ stehen am Ort.
 */
function TemplatesPart({ ws, dispatch, say, onCase }: { ws: Workspace; dispatch: (a: Action) => void; say: (text: string) => void; onCase?: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; undo?: Workspace; act?: { label: string; run: () => void }; /** angelegter Case: „Aufrufen“ muss den Stand nach dem Anlegen kennen, deshalb keine fertige Funktion */ made?: string } | null>(null);
  const box = useRef<HTMLElement>(null);
  const list = CTpl.templatesOf(ws);
  const tell = (text: string, undo?: Workspace, act?: { label: string; run: () => void }, made?: string) => {
    setNote({ text, undo, act, made });
    say(text);
    window.setTimeout(() => box.current?.querySelector<HTMLElement>(undo || act ? '.cases__tplnote button' : '.cases__tplnote')?.focus(), 0);
  };
  /** Case als Vorlage speichern; ohne Portal gleich zum Zuordnen am Case führen */
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const t = CTpl.templateFromCase(ws, id, '', newId);
      if (!t) return;
      if (!CTpl.hasContent(t)) {
        tell(TT.noPortals(t.name), undefined, { label: ST.assign, run: () => {
          setNote(null);
          const b = box.current?.closest('dialog')?.querySelector<HTMLElement>(`.csets[data-case="${CSS.escape(id)}"] .csets__assign`);
          if (b?.getAttribute('aria-expanded') === 'false') b.click();
          b?.focus();
          b?.scrollIntoView({ block: 'nearest' });
        } });
      } else {
        const next = CTpl.saveTemplate(ws, t);
        if (!next) return tell(TT.full(CTpl.TEMPLATE_MAX));
        dispatch({ type: 'caseTpl', ws: next });
        const c = Cs.casesOf(ws).find((x) => x.id === id);
        tell(TT.saved(t.name, t.sets.length, t.plan?.pads?.length ?? 0) + (c && CTpl.leftOut(ws, c) ? TT.leftOut(CTpl.leftOut(ws, c)) : ''), ws);
      }
      box.current?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener(TPL_SAVE, on);
    return () => window.removeEventListener(TPL_SAVE, on);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const apply = (t: CTpl.CaseTemplate) => {
    const r = CTpl.applyTemplate(ws, t, newId);
    if (!r) return tell(TT.cannot);
    dispatch({ type: 'caseTpl', ws: r.ws });
    const c = Cs.casesOf(r.ws).find((x) => x.id === r.caseId)!;
    tell(TT.applied(c.name, r), ws, undefined, caseHasContent(r.ws, c) ? r.caseId : undefined);
  };
  const remove = (t: CTpl.CaseTemplate) => {
    dispatch({ type: 'caseTpl', ws: CTpl.removeTemplate(ws, t.id) });
    tell(TT.removed(t.name), ws);
  };
  return (
    <section ref={box} className="cases__space cases__tpls" aria-labelledby="cases-tpls">
      <h3 id="cases-tpls" className="cases__subhead">{TT.head}</h3>
      <p className="help__text cases__tplintro">{TT.intro}</p>
      {note && (
        <p className="cases__tplnote layouts__undo" role="status" tabIndex={-1}>
          {note.text}{' '}
          {note.made && onCase && (
            <button type="button" className="help__run" onClick={() => onCase(note.made!)}>
              {ST.call}
            </button>
          )}
          {note.act && (
            <button type="button" className="help__run" onClick={note.act.run}>
              {note.act.label}
            </button>
          )}
          {note.undo && (
            <button type="button" className="help__run" onClick={() => { dispatch({ type: 'caseTpl', ws: note.undo! }); tell(TT.undone); }}>
              {CT.undo}
            </button>
          )}
        </p>
      )}
      <ul className="cases__list cases__tpllist">
        {list.map((t) => {
          const pv = CTpl.previewOf(t);
          const shown = open === t.id;
          return (
            <li key={t.id} className="cases__tpl">
              <div className="cases__row">
                <span className="cases__name">
                  <b>{t.name}</b>
                  <span className="cases__tplmeta">{`${ws.spheres.length && !CTpl.noSpaceName(pv.space) ? ` · ${TT.spaceLine([pv.space, ...pv.more].join(', '), pv.work && !pv.more.length)}` : ''}${t.builtin ? ` · ${TT.builtin}` : ''}`}</span>
                </span>
                <span className="cases__tools">
                  <button type="button" className="help__run" aria-expanded={shown} aria-controls={`tpl-${t.id}`} onClick={() => setOpen(shown ? null : t.id)}>
                    {shown ? TT.hide : TT.show}
                  </button>
                  <button type="button" className="help__run" title={TT.applyHint} onClick={() => apply(t)}>
                    {TT.apply}
                  </button>
                  {!t.builtin && (
                    <button type="button" className="help__run" onClick={() => remove(t)}>
                      {TT.remove}
                    </button>
                  )}
                </span>
              </div>
              {shown && (
                <div id={`tpl-${t.id}`} className="cases__tplshow">
                  {t.about && <p className="help__text">{t.about}</p>}
                  <div className="cases__tplpic"><PlanPic c={t} sets={t.sets.map((s) => ({ ...s, id: s.name }))} title={(s) => CTpl.sheetLabel(t, s)} /></div>
                  <div className="cases__tpllayout">
                    <span className="cases__tplhead">{TT.setsLine(pv.sets.length)}</span>
                    <ul>
                      {pv.sets.map((s) => (
                        <li key={s.name}>
                          {s.name}
                          <span className="cases__tplurl">{s.urls.length ? ` – ${s.urls.join(', ')}` : ` – ${TT.noPages}`}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {pv.pads.length > 0 && (
                    <div className="cases__tpllayout">
                      <span className="cases__tplhead">{TT.padsLine(pv.pads.length)}</span>
                      <ul>
                        {pv.pads.map((x, i) => (
                          <li key={i}>{x.names.join(', ')}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {pv.project && <p className="help__text">{TT.projectLine(pv.project)}</p>}
                  {pv.group && <p className="help__text">{TT.groupLine(pv.group)}</p>}
                  <p className="help__text cases__tplnot">{TT.notIncluded}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
