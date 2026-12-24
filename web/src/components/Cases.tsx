/**
 * F-116 mit F-53 Stufe 1 (V54): Oberfläche für Spaces und Cases.
 * - CasesDialog: Spaces und Cases anlegen, umbenennen, einfärben, verschieben, löschen (Rückfrage + Rückgängig).
 * - LayoutCases: im Layout-Modus des Cockpits ein Layout Cases zuordnen (Haken, nach Space gruppiert).
 * - CasePicker: Case wählen – ein Layout = gleich gewechselt, mehrere = Angebot.
 * Alles mit nativen Bedienelementen, vollständig per Tastatur (NF-03); Begriffe stehen sichtbar dabei.
 */
import { focusShown } from './Overflow';
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import * as Cs from '../workspace/cases';
import type { DeskLayout } from '../workspace/deskLayouts';
import { activeLayout } from '../workspace/deskLayouts';
import { newId } from '../workspace/workspace';
import { type CaseCall, type Called, setsOfCase } from '../workspace/caseSets';
import { AFTER_WORK_TEXT as AT, CASE_SET_TEXT as ST, CASE_TEXT as CT, DIALOG_TEXT, GROUP_TEXT } from '../workspace/terms';
import * as AW from '../workspace/afterWork';
import * as CTpl from '../workspace/caseTemplates';
import { CASE_TPL_TEXT as TT } from '../workspace/terms';
import type { Case, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { DialogFoot } from './DialogFoot';
import { Icon } from './Icon';
import { MoreLine } from './MoreLine';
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
function RemoveButton({ name, ask, onRemove }: { name: string; ask: string; onRemove: () => void }) {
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
        <button type="button" className="help__run" autoFocus onClick={onRemove}>
          {CT.remove}
        </button>
        <button type="button" className="help__run" onClick={cancel}>
          {DIALOG_TEXT.cancel}
        </button>
      </span>
    );
  }
  return (
    <button type="button" ref={btn} className="help__run" aria-label={CT.removeOf(name)} title={CT.removeOf(name)} onClick={() => setAsking(true)}>
      <Icon name="remove" size={13} className="icon icon--inline" />
    </button>
  );
}

export function CasesDialog({ ws, dispatch, say, onClose, win = '', call, showSources }: { ws: Workspace; dispatch: (a: Action) => void; say: (text: string) => void; onClose: () => void; /** V265: Desk, auf dem Vorlagen angelegt werden */ win?: string; /** A505: damit eine Vorlage ihre benannten Portale gleich aufruft */ call?: () => CaseCall; /** A506: Source Desk zeigen, liefert den Rückweg */ showSources?: () => (() => void) | null }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [start] = useState(() => Cs.snapCases(ws));
  const [undo, setUndo] = useState<{ snap: Cs.CasesSnap; name: string } | null>(null);
  const [back] = useState(() => document.activeElement as HTMLElement | null);
  const spaces = Cs.spacesOf(ws);
  const cases = Cs.casesOf(ws);
  // V209 (F-64 G7): Gruppen aller Desks (mit Desk-Namen, sobald es mehrere Desks mit Gruppen gibt)
  const groupDesks = Object.keys(ws.deskGroups ?? {});
  const groupChoices = groupDesks.flatMap((d) =>
    (ws.deskGroups?.[d] ?? []).map((g) => ({ id: g.id, label: groupDesks.length > 1 ? `${g.name} (${d ? (ws.windows.find((w) => w.id === d)?.name ?? d) : 'Main Desk'})` : g.name })),
  );
  const changed = JSON.stringify(start) !== JSON.stringify(Cs.snapCases(ws));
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
          <b>{CT.spaceTerm}</b> <b>{CT.caseTerm}</b>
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
        {spaces.length === 0 && <p className="help__text">{CT.empty}</p>}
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
                <RemoveButton name={s.name} ask={CT.askSpace(s.name, mine.length)} onRemove={() => removed(s.name, { type: 'spaceDelete', id: s.id })} />
              </NameRow>
              {mine.length === 0 ? (
                <p className="help__text cases__none">{CT.noCases}</p>
              ) : (
                <ul className="cases__list" aria-label={CT.casesIn(s.name)}>
                  {mine.map((c) => (
                    <li key={c.id}>
                      <NameRow id={c.id} name={c.name} color={c.color} onRename={(name) => { dispatch({ type: 'caseEdit', id: c.id, name }); say(CT.renamed(name.trim())); }}>
                        <ColorSelect value={c.color} label={CT.colorOf(c.name)} onPick={(col) => { dispatch({ type: 'caseEdit', id: c.id, color: col }); say(CT.recolored(c.name, colorName(col ?? undefined))); }} />
                        {spaces.length > 1 && (
                          <label className="cases__move" title={CT.moveOf(c.name)}>
                            <span className="sr-only">{CT.moveOf(c.name)}</span>
                            <select
                              value={c.space}
                              aria-label={CT.moveOf(c.name)}
                              onChange={(e) => {
                                const to = spaces.find((x) => x.id === e.target.value);
                                if (!to) return;
                                dispatch({ type: 'caseEdit', id: c.id, space: to.id });
                                say(CT.moved(c.name, to.name));
                              }}
                            >
                              {spaces.map((x) => (
                                <option key={x.id} value={x.id}>
                                  {x.name}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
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
                      <CaseSets ws={ws} c={c} dispatch={dispatch} say={say} />
                    </li>
                  ))}
                </ul>
              )}
              <AddForm label={CT.newCaseIn(s.name)} hint={CT.newCaseHint} disabled={cases.length >= Cs.CASE_MAX ? CT.fullCases(Cs.CASE_MAX) : undefined} onAdd={(name) => addCase(s.id, name)} />
            </section>
          );
        })}
        {spaces.length > 0 && <AfterWorkPart ws={ws} dispatch={dispatch} say={say} />}
        <TemplatesPart ws={ws} dispatch={dispatch} say={say} win={win} call={call} showSources={showSources} />
        <section className="cases__space cases__space--new" aria-label={CT.newSpace}>
          <AddForm label={CT.newSpace} hint={CT.newSpaceHint} disabled={spaces.length >= Cs.SPACE_MAX ? CT.fullSpaces(Cs.SPACE_MAX) : undefined} onAdd={addSpace} />
        </section>
      </div>
      <DialogFoot
        changed={changed}
        onReset={() => {
          dispatch({ type: 'casesRestore', snap: start });
          setUndo(null);
          say(DIALOG_TEXT.resetDone);
        }}
        onDone={onClose}
      />
    </dialog>
  );
}

/** A504 (F-290 S9): benannte Portale eines Cases, zuordnen mit Haken – im Dialog und im Cockpit „Benannte Portale“ gleich */
export function CaseSets({ ws, c, dispatch, say, children }: { ws: Workspace; c: Case; dispatch: (a: Action) => void; say: (text: string) => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false); const btn = useRef<HTMLButtonElement>(null);
  const mine = setsOfCase(ws, c); const all = ws.portalSets ?? [];
  return (
    <div className="csets" data-case={c.id}>
      <span className="csets__names">{ST.portals(mine.map((s) => s.name))}</span>
      <span className="csets__do">
        {children}
        <button type="button" ref={btn} className="help__run csets__assign" aria-expanded={open} aria-label={open ? undefined : ST.assignOf(c.name)} onClick={() => setOpen(!open)}>{open ? ST.done : ST.assign}</button>
      </span>
      {open && (all.length ? (
        <div className="csets__pick" role="group" aria-label={ST.assignOf(c.name)} onKeyDown={(e) => escape(e, () => { setOpen(false); btn.current?.focus(); })}>
          {all.map((s) => { const on = mine.some((m) => m.id === s.id); return (
            <label key={s.id}><input type="checkbox" checked={on} onChange={() => { dispatch({ type: 'caseSet', caseId: c.id, set: s.id, on: !on }); say(ST.assigned(s.name, c.name, !on)); }} /><Dot color={s.tint?.accent ?? s.tint?.frame} /> {s.name}</label>
          ); })}
        </div>
      ) : <p className="help__text csets__pick">{ST.none}</p>)}
    </div>
  );
}

/** Was nach dem Wählen eines Cases gesagt wird */
export function caseSaid(c: Case, r: Called): string {
  if (r.sets.length) return ST.called(c.name, r.switched?.name ?? null, r.sets.length, r.pages, r.away, r.out);
  if (r.switched) return CT.switched(c.name, r.switched.name);
  return r.offer.length > 1 ? CT.offer(c.name, r.offer.length) : CT.noLayouts(c.name);
}

/** Layout-Modus: Cases dieses Layouts als Chips, Zuordnen per Haken (nach Space gruppiert). */
export function LayoutCases({ ws, win, layout, dispatch, say, onManage, inline = false }: { ws: Workspace; win: string; layout: DeskLayout; dispatch: (a: Action) => void; say: (text: string) => void; onManage: () => void; inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const mine = Cs.casesOfLayout(ws, win, layout.id);
  const spaces = Cs.spacesOf(ws);
  return (
    <div className={inline ? 'lc__cases lc__cases--inline' : 'lc__cases'}>
      {/* V56: im Layout-Modus in der Zeile der Layout-Aktionen – „Cases: (keine)“ */}
      {inline ? (
        <span className="lc__inline-label" title={CT.caseTerm}>
          {CT.inlineHead}
        </span>
      ) : (
        <h4 className="lc__sub" title={CT.caseTerm}>
          {CT.layoutHead}
        </h4>
      )}
      {mine.length ? (
        <ul className="cases__chips" aria-label={CT.layoutHead}>
          {mine.map((c) => (
            <li key={c.id} className="cases__chip">
              <Dot color={c.color} /> {c.name}
            </li>
          ))}
        </ul>
      ) : inline ? (
        <span className="lc__muted" title={CT.layoutNone}>
          {CT.inlineNone}
        </span>
      ) : (
        <p className="help__text">{CT.layoutNone}</p>
      )}
      <div className="layouts__tools">
        {spaces.length > 0 && Cs.casesOf(ws).length > 0 && (
          <button type="button" className="help__run" aria-expanded={open} title={CT.assignTitle} onClick={() => setOpen(!open)}>
            <Icon name="layouts" size={13} className="icon icon--inline" /> {CT.assign}
          </button>
        )}
        <button type="button" className="help__run" title={CT.manageTitle} onClick={onManage}>
          <Icon name="rename" size={13} className="icon icon--inline" /> {CT.manage}
        </button>
      </div>
      {open && (
        <div className="cases__assign" role="group" aria-label={CT.assignLegend(layout.name)} onKeyDown={(e) => escape(e, () => setOpen(false))}>
          {spaces.map((s) => {
            const list = Cs.casesIn(ws, s.id);
            if (!list.length) return null;
            return (
              <fieldset key={s.id}>
                <legend>
                  <Dot color={s.color} /> {s.name}
                </legend>
                {list.map((c) => {
                  const on = mine.some((m) => m.id === c.id);
                  return (
                    <label key={c.id}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => {
                          dispatch({ type: 'layoutCase', win, layout: layout.id, caseId: c.id, on: !on });
                          say(CT.assigned(c.name, layout.name, !on));
                        }}
                      />{' '}
                      <Dot color={c.color} /> {c.name}
                    </label>
                  );
                })}
              </fieldset>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Case wählen; App wechselt bei genau einem Layout und gibt das Ergebnis zurück. */
export function CasePicker({ ws, win, onPick, say }: { ws: Workspace; win: string; onPick: (caseId: string | null, layout?: string) => Called; say: (text: string) => void }) {
  const active = Cs.activeCaseOf(ws, win);
  const spaces = Cs.spacesOf(ws);
  // V56: Kommt der Case aus der Suche (mehrere Layouts), steht das Angebot beim Öffnen schon da.
  const [offer, setOffer] = useState<DeskLayout[]>(() => {
    const list = active ? Cs.layoutsForCase(ws, win, active.id) : [];
    return list.length > 1 ? list : [];
  });
  if (!Cs.casesOf(ws).length) return null;
  return (
    <div className="lc__case" role="group" aria-label={CT.pick}>
      <label title={CT.pickTitle}>
        <Dot color={active?.color} /> {CT.pick}
        <select
          value={active?.id ?? ''}
          onChange={(e) => {
            const id = e.target.value || null;
            const c = Cs.casesOf(ws).find((x) => x.id === id);
            const res = onPick(id);
            setOffer(res.offer.length > 1 ? res.offer : []);
            if (!c) return say(CT.pickedOff);
            say(caseSaid(c, res));
          }}
        >
          <option value="">{CT.pickNone}</option>
          {spaces.map((s) => {
            const list = Cs.casesIn(ws, s.id);
            return list.length ? (
              <optgroup key={s.id} label={s.name}>
                {list.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ) : null;
          })}
        </select>
      </label>
      {active && offer.length > 1 && (
        <span className="lc__offer" role="group" aria-label={CT.offer(active.name, offer.length)}>
          <span>{CT.offer(active.name, offer.length)}</span>
          {offer.map((l) => (
            <button
              key={l.id}
              type="button"
              className="help__run"
              onClick={(e) => {
                e.currentTarget.closest('.lc__case')?.querySelector('select')?.focus(); // der Knopf verschwindet, der Fokus bleibt hier
                say(caseSaid(active, onPick(active.id, l.id))); // A504: das Layout bringt die Portale des Cases mit
                setOffer([]);
              }}
            >
              {CT.switchTo(l.name)}
            </button>
          ))}
        </span>
      )}
    </div>
  );
}

/** V264 (F-116 FS1/FS5): Space je Desk und Zeitplan für den Feierabend – im Dialog „Spaces und Cases“. */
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
                        {x.work ? ` · ${AT.workBox}` : ''}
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
    </>
  );
}

const TPL_SAVE = 'esource:casetplsave';

/**
 * V265 (F-116 Schritt 3, FS9/FS10): Case-Vorlagen – eigene (V1, „Als Vorlage“ am Case) und mitgelieferte (V2).
 * Inhalt vor dem Anlegen zeigen; Anlegen auf dem Desk, aus dem der Dialog geöffnet wurde; Meldungen mit Rückgängig am Ort.
 */
function TemplatesPart({ ws, dispatch, say, win, call, showSources }: { ws: Workspace; dispatch: (a: Action) => void; say: (text: string) => void; win: string; call?: () => CaseCall; showSources?: () => (() => void) | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; undo?: Workspace; back?: (() => void) | null; act?: { label: string; run: () => void } } | null>(null);
  const box = useRef<HTMLElement>(null);
  const list = CTpl.templatesOf(ws);
  const deskName = win ? (ws.windows.find((w) => w.id === win)?.name ?? win) : AT.mainDesk;
  const tell = (text: string, undo?: Workspace, act?: { label: string; run: () => void }, back?: (() => void) | null) => {
    setNote({ text, undo, act, back });
    say(text);
    window.setTimeout(() => box.current?.querySelector<HTMLElement>(undo || act ? '.cases__tplnote button' : '.cases__tplnote')?.focus(), 0);
  };
  /** Case als Vorlage speichern; `before` = Stand für „Rückgängig“ (falls vorher noch ein Layout zugeordnet wurde). */
  const saveCase = (w: Workspace, id: string, name: string, before: Workspace) => {
    const t = CTpl.templateFromCase(w, id, name, newId);
    if (!t || !CTpl.hasContent(t)) return false;
    const next = CTpl.saveTemplate(w, t);
    if (!next) return tell(TT.full(CTpl.TEMPLATE_MAX)), true;
    dispatch({ type: 'replace', ws: next });
    tell(TT.saved(t.name, t.layouts.length, t.sets?.length ?? 0), before);
    box.current?.scrollIntoView({ block: 'nearest' });
    return true;
  };
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const c = Cs.casesOf(ws).find((x) => x.id === id);
      if (!c) return;
      if (saveCase(ws, id, c.name, ws)) return;
      // V266: ohne Layout gleich anbieten, das Layout dieses Desks zuzuordnen (statt nur auf das Cockpit zu verweisen)
      const lay = activeLayout(ws, win);
      if (!lay) return tell(TT.noLayouts(c.name));
      const before = ws;
      tell(TT.noLayoutsHere(c.name, lay.name, deskName), undefined, {
        label: TT.assignSave(lay.name),
        run: () => { if (!saveCase(Cs.setLayoutCase(before, win, lay.id, id, true), id, c.name, before)) tell(TT.noLayouts(c.name)); },
      });
      box.current?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener(TPL_SAVE, on);
    return () => window.removeEventListener(TPL_SAVE, on);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const apply = (t: CTpl.CaseTemplate) => {
    const r = CTpl.applyTemplate(ws, t, win, newId, undefined, call?.());
    if (!r) return tell(TT.cannot);
    dispatch({ type: 'replace', ws: r.ws });
    const name = Cs.casesOf(r.ws).find((x) => x.id === r.caseId)?.name ?? t.name;
    // A506: Liegt Neues auf diesem Desk, wechselt er dahinter zum Source Desk; „Rückgängig“ bleibt hier und führt zurück
    const back = CTpl.landsHere(r) ? showSources?.() : null;
    tell(TT.applied(name, deskName, r.skipped.filter((x) => x !== 'group'), r.skipped.includes('group'), { all: r.sets, fresh: r.newSets, away: r.away }) + (back ? TT.nowSources : ''), ws, undefined, back);
  };
  const remove = (t: CTpl.CaseTemplate) => {
    dispatch({ type: 'replace', ws: CTpl.removeTemplate(ws, t.id) });
    tell(TT.removed(t.name), ws);
  };
  return (
    <section ref={box} className="cases__space cases__tpls" aria-labelledby="cases-tpls">
      <h3 id="cases-tpls" className="cases__subhead">{TT.head}</h3>
      <p className="help__text cases__tplintro">{TT.intro}</p>
      {note && (
        <p className="cases__tplnote layouts__undo" role="status" tabIndex={-1}>
          {note.text}{' '}
          {note.act && (
            <button type="button" className="help__run" onClick={note.act.run}>
              {note.act.label}
            </button>
          )}
          {note.undo && (
            <button type="button" className="help__run" onClick={() => { dispatch({ type: 'replace', ws: note.undo! }); note.back?.(); tell(TT.undone); }}>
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
                  <span className="cases__tplmeta">{` · ${TT.spaceLine(pv.space, pv.work)}${t.builtin ? ` · ${TT.builtin}` : ''}`}</span>
                </span>
                <span className="cases__tools">
                  <button type="button" className="help__run" aria-expanded={shown} aria-controls={`tpl-${t.id}`} onClick={() => setOpen(shown ? null : t.id)}>
                    {shown ? TT.hide : TT.show}
                  </button>
                  <button type="button" className="help__run" title={TT.applyHint(deskName)} onClick={() => apply(t)}>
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
                  {pv.layouts.map((l, i) => (
                    <div key={i} className="cases__tpllayout">
                      <span className="cases__tplhead">{TT.layoutLine(l.name, l.portals.length)}</span>
                      <ul>
                        {l.portals.map((p, k) => (
                          <li key={k}>
                            {p.name}
                            {p.inGroup && pv.group ? <span className="cases__tplgroup">{` · ${TT.inGroup(pv.group)}`}</span> : null}
                            <span className="cases__tplurl">{p.urls.length ? ` – ${p.urls.join(', ')}` : ` – ${TT.emptyTab}`}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {pv.sets.length > 0 && (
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
                  )}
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
