/**
 * F-206 Schritt 2: Notiz im Tab. Der Tab zeigt nur auf die Notiz (Tab.note); Inhalt und Zustand
 * liegen in Workspace.notes. Geschrieben wird direkt formatiert (NoteEditor), gespeichert als Markdown.
 * Ansichten (To-do, Kanban, Eisenhower) zeigen hier vorerst nur einen Platzhalter.
 */
import { uiLocale } from '../workspace/lang';
import { FIXED_TEXT, SYNC_TEXT } from '../workspace/terms';
import { NoteDocChips } from './NoteDocs';
import { NoteTaskOut } from './NoteTaskOut';
import { type Dispatch, type KeyboardEvent, type ReactNode, useEffect, useRef, useState, type DragEvent } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { NoteRepeat, NoteState, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import { DRAFT_TEXT, DUE_TEXT, NOTE_TEXT, PAUSE_TEXT, SHEET_TEXT, TASKS_TEXT, TERMS } from '../workspace/terms';
import { laterDue } from '../workspace/taskDesk';
import { ModeWheel } from './ModeWheel';
import { repeatDone } from './repeatDone';
import { NOTE_REPEATS } from '../workspace/repeat';
import { remindBeforeDue } from '../workspace/kanbanMore';
import * as Sh from '../workspace/sheets';
import { newId } from '../workspace/workspace';
import * as NS from '../workspace/noteSources';
import { flash } from '../workspace/flash';
import { NoteEditor, type RefHost } from './NoteEditor';
import { DOC_REF, NOTE_OPEN_EVENT, isDocRef, mentionsLive, refChoices, refLook, sheetForNew } from '../workspace/noteRefs';
import { DOC_OPEN_EVENT } from '../workspace/docs';
import { RemindChips } from './RemindChips';
import { AudioChips } from './AudioChips';
import { InkChips } from './InkChips';
import * as Ink from '../workspace/ink';
import { SourceChips } from './SourceChips';
import { TrelloExtras } from './TrelloExtras';
import { ProjectChip } from './ProjectChips';
import { PeopleRow } from './PersonChips';
import { mentionPersons } from '../workspace/mentionScope';
import { recentPlaces } from '../workspace/remind';
import { Icon } from './Icon';
import { DocSign } from './DocLook';
import { PrepareLine } from './ProjectDecisions';
import { FOCUS_TIMER_TEXT, NOTE_DETAILS_TEXT as DET } from '../workspace/terms';
import { detailLine, NOTE_DETAILS_NARROW } from '../workspace/noteDetails';
import { cardSel, focusUndo, keepFocus } from './keepFocus';
import { escClosesLayer } from '../workspace/escLayer';
import * as FT from '../workspace/focusTimer';
import { EstimateBox, TimeLogBox } from './TimeSheet';
import { openFocusTimer, startFocusOn, useFocusTimer } from './FocusTimer';
import { DOC_DRAG } from '../workspace/docs';
import { dropFor } from '../workspace/dropClaim';

/** Wählbare Zustände (archiviert nur von Hand, „in Prüfung“ kommt über die Board-Regel). */
const STATES: NoteState[] = ['open', 'waiting', 'doing', 'review', 'done', 'archived'];

const when = (ms: number) =>
  new Date(ms).toLocaleString(uiLocale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const dayDe = (d: string) => d.split('-').reverse().join('.');

/** Erklärung eines Begriffs ohne „Wort = “ vorn. */
const explain = (t: string) => t.replace(/^[^=]*=\s*/, '');

// ---------- Notiz ----------

interface NoteProps {
  ws: Workspace;
  noteId: string;
  dispatch: Dispatch<Action>;
  /**
   * F-213 (V68): Entwurf bis „Speichern“ (im Pad). Ohne diese Angabe speichert die Note wie bisher sofort
   * (alter Notiz-Tab bis zum Umstieg).
   */
  draft?: { onClose: () => void; say: (text: string) => void; notice: (n: Notice) => void; shown?: Notice | null; above?: ReactNode };
  /** V273 (cardParts.ts): Angaben immer in der Zeile „Details“ wie im schmalen Pad (z. B. im Kartenfenster). */
  fold?: boolean;
  /** V88 (L1 „überall“): Sheet, in dem die Note gerade gezeigt wird – dort gilt kein Schloss (z. B. das Kanban selbst). */
  sheet?: string;
}

/** V68 (Wunsch Enrico, „perfekte Fokussierung“): Meldung am Ort des Geschehens statt unten am Bildschirmrand. */
export interface Notice {
  text: string;
  undo?: () => void;
  ms?: number;
  /** V275: Ziel für den Fokus nach „Rückgängig“ (z. B. `cardSel(id)`) – sonst gilt `focusAfterUndo`. */
  focus?: string;
  /** V275: hatte beim Melden den Fokus (setzt `useNotice`). */
  back?: Element | null;
}

/** V75 (F-215, T5): Tastatur sofort nur bei einer neu angelegten Note – auf Touch-Geräten öffnet eine bestehende
 *  leere Note die Bildschirmtastatur nicht von selbst. Neue Notes meldet, wer sie anlegt (Pad: Neue Note). */
export const freshNotes = new Set<string>();
const coarsePointer = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** V272: „Details“ auf/zu merkt sich das Gerät (gilt für alle Notizen in schmalen Pads).
 *  V331 (Enrico 10:03 „Irgendwie kann ich die Details der Notiz nicht mehr ausblenden“): Die Zeile „Details“ steht in
 *  jedem Pad – gleicher Aufbau überall. Schmal anfangs zu, breit anfangs offen; das Gerät merkt sich beides getrennt. */
const DET_KEY = 'esource.noteDetails.v1';
const DET_WIDE_KEY = 'esource.noteDetailsWide.v1';
const loadDetOpen = (): boolean => {
  try {
    return localStorage.getItem(DET_KEY) === '1';
  } catch {
    return false;
  }
};
const loadDetWideOpen = (): boolean => {
  try {
    return localStorage.getItem(DET_WIDE_KEY) !== '0';
  } catch {
    return true;
  }
};
const saveDetOpen = (open: boolean, wide = false) => {
  try {
    if (wide) localStorage.setItem(DET_WIDE_KEY, open ? '1' : '0');
    else if (open) localStorage.setItem(DET_KEY, '1');
    else localStorage.removeItem(DET_KEY);
  } catch {
    // ohne Speicher: gilt bis zum Neuladen
  }
};

export function NoteTab({ ws, noteId, dispatch, draft, sheet, fold }: NoteProps) {
  const raw = No.noteById(ws, noteId);
  const by = ws.profile?.name || undefined;
  const [ask, setAsk] = useState(0);
  const [askClose, setAskClose] = useState(false);
  const [lockMsg, setLockMsg] = useState(false);
  const delBtn = useRef<HTMLButtonElement>(null);
  const askFirst = useRef<HTMLButtonElement>(null);
  const closeFirst = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ask) askFirst.current?.focus();
  }, [ask]);
  useEffect(() => {
    if (askClose) closeFirst.current?.focus();
  }, [askClose]);
  // V272 (F-267 Schritt 3): Breite der Notiz messen – schmal = Angaben in der Zeile „Details“
  const rootEl = useRef<HTMLDivElement>(null);
  const detBtn = useRef<HTMLButtonElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [detNarrowOpen, setDetNarrowOpen] = useState(loadDetOpen);
  const [detWideOpen, setDetWideOpen] = useState(loadDetWideOpen);
  const detOpen = narrow ? detNarrowOpen : detWideOpen;
  const setDetOpen = (open: boolean) => (narrow ? setDetNarrowOpen(open) : setDetWideOpen(open));
  useEffect(() => {
    const el = rootEl.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const check = () => setNarrow(!!fold || (el.clientWidth > 0 && el.clientWidth < NOTE_DETAILS_NARROW));
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [!!raw, !!fold]);
  if (!raw) return <p className="win__placeholder win__placeholder--small">{NOTE_TEXT.missing}</p>;
  // im Entwurfsmodus zeigt die Note den Entwurf
  const n = draft ? No.shownNote(raw) : raw;
  const dirty = !!draft && No.hasDraft(raw);
  const info = No.stateOf(ws, n);
  const title = No.titleOf(n);
  const edit = (patch: No.NotePatch & No.DraftPatch) =>
    draft ? dispatch({ type: 'noteDraft', id: n.id, patch: patch as No.DraftPatch, by }) : dispatch({ type: 'noteEdit', id: n.id, patch, by });
  // V88 (L1 „überall“): liegt die Note auf einem Kanban bzw. einem Sheet mit Abnahme, wird erledigt dort gesetzt
  const lock = Sh.lockOf(ws, n.id, sheet);
  const doneLike = (s: NoteState) => s === 'done' || s === 'review';
  const toBoard = (board: string) => {
    setLockMsg(false);
    const desk = (ws.pads ?? []).find((p) => (sheet && p.sheets.includes(sheet)) || p.sheets.includes(board))?.desk ?? '';
    dispatch({ type: 'padOpen', desk, ref: { view: board }, ids: [newId(), newId(), newId()] });
  };
  const changeState = (state: NoteState, reason?: string) => {
    if (lock.length && doneLike(state) !== doneLike(n.state)) {
      setLockMsg(true);
      return draft?.say(SHEET_TEXT.locked(lock.map((b) => b.name).join('“, „')));
    }
    // V287 (F-271): wiederkehrend – erledigt rückt „fällig“ weiter (im Entwurf beim Speichern), Meldung am Ort
    const rep = !draft && state === 'done' ? repeatDone(ws, n, title || NOTE_TEXT.untitled, dispatch, by) : null;
    draft
      ? dispatch({ type: 'noteDraft', id: n.id, patch: reason === undefined ? { state } : { state, waitReason: reason }, by })
      : dispatch({ type: 'noteState', id: n.id, state, by, ...(reason === undefined ? {} : { reason }) });
    if (rep) tell(rep.text, 10000, rep.undo);
  };

  // V296: „→ Morgen“ am Feld „fällig am“ – Fokus danach aufs Datumsfeld (der Knopf verschwindet), Rückgängig setzt den alten Termin
  const laterTo = laterDue(n);
  const later = () => {
    if (!laterTo) return;
    const old = n.due;
    edit({ due: laterTo });
    tell(TASKS_TEXT.laterDone(title || NOTE_TEXT.untitled, TASKS_TEXT.dayShort(laterTo)), 10000, () => edit({ due: old }), undefined, '.note__opt--due input');
    keepFocus(rootEl.current, '.note__opt--due input', '.note__status .note__undo');
  };

  /** Meldung: im Pad an Ort und Stelle (Statuszeile bzw. Liste), sonst wie bisher unten. */
  const tell = (text: string, ms: number, undo?: () => void, undone?: string, focus?: string) => {
    if (draft) {
      draft.say(text);
      draft.notice({ text, ms, ...(focus ? { focus } : {}), ...(undo ? { undo: () => (undo(), undone && draft.notice({ text: undone, ms: 3000 })) } : {}) });
    } else
      flash({ text, ms, ...(undo ? { action: { label: PAUSE_TEXT.undo, run: () => (undo(), undone && flash({ text: undone, ms: 3000 })) } } : {}) });
  };

  // ---------- F-213: Speichern, Verwerfen, Schließen
  const save = () => {
    if (!draft || !dirty) return;
    // V287 (F-271): im Entwurf „erledigt“ gewählt – beim Speichern rückt „fällig“ weiter
    const rep = raw.draft?.fields.state === 'done' ? repeatDone(ws, { ...n, state: raw.state }, title || NOTE_TEXT.untitled, dispatch, by) : null;
    dispatch({ type: 'noteSave', id: n.id, by });
    if (rep) tell(rep.text, 10000, rep.undo);
    else tell(DRAFT_TEXT.saved, 3000);
    keepFocus(rootEl.current, '.nedit'); // V274: „Speichern“ sperrt sich – weiterschreiben
  };
  const discard = (then?: () => void) => {
    if (!draft) return;
    const r = No.discardDraft(ws, n.id);
    if (!r) return then?.();
    const wasNew = !!raw.unsaved;
    dispatch({ type: 'noteDiscard', id: n.id });
    // V281: nach „Rückgängig“ steht der Fokus auf der zurückgeholten Notiz (Listeneintrag bzw. Karte, Regel V275)
    tell(wasNew ? DRAFT_TEXT.discardedNew : DRAFT_TEXT.discarded, 10000, () => dispatch({ type: 'noteUndoDiscard', undo: r.undo, by }), undefined, wasNew || then ? `[data-note="${n.id}"], ${cardSel(n.id)}` : undefined);
    // V281 (Regel „Nach dem Verwerfen ist Rückgängig erreichbar“): geht die Notiz dabei zu (neue Notiz, „Verwerfen“
    // aus der Nachfrage beim Schließen), steht der Fokus auf „Rückgängig“ der Meldung am Ort (vorher erstes
    // Bedienelement des Sheets bzw. Listenanfang)
    if (wasNew || then) focusUndo(rootEl.current);
    if (wasNew) draft.onClose();
    else {
      then?.();
      if (!then) keepFocus(rootEl.current, '.note__undo', '.nedit'); // V274: „Verwerfen“ sperrt sich – gleich „Rückgängig“ erreichbar
    }
  };
  const close = () => {
    if (!draft) return;
    if (No.isEmptyDraft(ws, raw)) {
      dispatch({ type: 'noteDiscard', id: n.id });
      return draft.onClose();
    }
    if (dirty) return setAskClose(true);
    draft.onClose();
  };
  const cancelClose = () => {
    setAskClose(false);
    closeBtn.current?.focus();
  };
  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    // V272: Alt/⌥+Z (Zuständig) braucht die Angaben – zugeklappte Details gehen dafür auf
    if (folded && e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyZ') setDetOpen(true);
    if (!draft) return;
    // V68: Strg/⌘+S (Strg/⌘+Enter hakt im Editor schon Aufgaben ab)
    if (e.key.toLowerCase() === 's' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      save();
    }
  };
  // V273 (F-267): Dokument auf eine zugeklappte Notiz ziehen – „Details“ gehen auf, damit das Ziel „Dokumente“ sichtbar wird
  // (nur für diesen Moment, ohne das Gerät umzustellen); Ablegen dann wie gewohnt in der Zeile „Dokumente“.
  const onRootDrag = (e: DragEvent<HTMLDivElement>) => {
    if (folded && [...e.dataTransfer.types].includes(DOC_DRAG)) setDetOpen(true);
  };
  // V278 (allgemeine Regel „Ein Ablegen gehört dem innersten Ziel“, dropClaim.ts): Ein Dokument, das irgendwo auf der
  // Notiz losgelassen wird, hängt an ihr – nicht nur genau über „Dokumente“. Vorher nahm dann das Pad es als Reiter.
  const dropDoc = useRef<((id: string) => void) | null>(null);
  const onRootOver = (e: DragEvent<HTMLDivElement>) => {
    if (!dropDoc.current || !dropFor(e, e.dataTransfer.types, DOC_DRAG)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'link';
  };
  const onRootDrop = (e: DragEvent<HTMLDivElement>) => {
    if (!dropDoc.current || !dropFor(e, e.dataTransfer.types, DOC_DRAG)) return;
    e.preventDefault();
    dropDoc.current(e.dataTransfer.getData(DOC_DRAG));
  };
  // V273 (allgemeine Regel, escLayer.ts): Esc schließt nur die innerste Ebene – die Notiz hört deshalb in der normalen
  // Phase; was darin Esc selbst nimmt (Auswahl „+ Dokument …“, „Wann?“/„Wo?“, Bild, Menü), stoppt es vorher.
  const onRootEsc = (e: KeyboardEvent<HTMLDivElement>) => {
    // V274: Eine offene Rückfrage gehört das Esc – auch wenn der Fokus gerade nicht in ihr liegt; nicht an den Behälter
    // (Kartenfenster, Pad) weitergeben, sonst ginge die Notiz samt Rückfrage zu.
    if (e.key === 'Escape' && !e.defaultPrevented && (!!ask || askClose)) {
      e.preventDefault();
      e.stopPropagation();
      // Fokus an die Rückfrage, damit man sieht, wo die Antwort fehlt
      rootEl.current?.querySelector<HTMLElement>('.note__ask button')?.focus();
      return;
    }
    if (!escClosesLayer({ key: e.key, defaultPrevented: e.defaultPrevented, canClose: !!draft, asking: !!ask || askClose })) return;
    if ((e.target as HTMLElement).closest('.nedit__tools, .remind__menu, .remind__chip--input')) return; // V73
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  const auto =
    info.cause === 'after' ? NOTE_TEXT.autoAfter(info.blockers?.length ?? 0) : info.cause === 'notBefore' || info.cause === 'date' ? NOTE_TEXT.autoFrom(dayDe(info.from!)) : '';

  // Löschen (Entscheidung Enrico, V62): ohne offene Unter-Notizen sofort mit „Rückgängig“, sonst Rückfrage
  const remove = (keepChildren: boolean) => {
    const r = No.deleteNote(ws, n.id, { keepChildren });
    if (!r) return;
    const more = r.undo.notes.length - 1;
    const name = title || NOTE_TEXT.untitled;
    setAsk(0);
    dispatch({ type: 'noteDelete', id: n.id, keepChildren });
    tell(more > 0 ? NOTE_TEXT.deletedMore(name, more) : NOTE_TEXT.deleted(name), 10000, () => dispatch({ type: 'noteRestore', undo: r.undo, by }), NOTE_TEXT.restored);
  };
  const askDelete = () => {
    const open = No.openDescendants(ws, n.id).length;
    if (open === 0) remove(false);
    else setAsk(open);
  };
  const cancel = () => {
    setAsk(0);
    delBtn.current?.focus();
  };
  const archive = () => {
    setAsk(0);
    changeState('archived');
    tell(draft ? DRAFT_TEXT.archivedDraft : n.project ? NOTE_TEXT.archivedInProject : NOTE_TEXT.archived, 5000);
    delBtn.current?.focus();
  };

  // V283 (F-268): Verweise im Text – was sie zeigen, Auswahl, Öffnen, neue Notiz (V5) im selben Sheet
  const refHost: RefHost = {
    look: (id, stored) => refLook(ws, id, stored),
    choices: (q) => refChoices(ws, q, n.id),
    // V309: Namensvorschläge hinter „@“ auch im Notiztext
    persons: () => mentionPersons(ws),
    open: openRefTarget,
    create: (title) => {
      const view = sheetForNew(ws, n.id, sheet);
      if (!view) return undefined;
      const id = newId();
      dispatch({ type: 'sheetAdd', view, title, note: id, by });
      return id;
    },
  };

  // V272 (F-267 Schritt 3): im schmalen Pad stehen die Angaben zugeklappt in einer Zeile „Details“
  const folded = !detOpen;
  const toggleDet = () => {
    const open = !detOpen;
    setDetOpen(open);
    saveDetOpen(open, !narrow);
    if (!open && rootEl.current?.querySelector('.note__det')?.contains(document.activeElement)) detBtn.current?.focus({ preventScroll: true });
  };
  const det = (node: ReactNode) => (
    <div className="note__det" hidden={folded}>
      {node}
    </div>
  );
  const meta = `${raw.unsaved ? DRAFT_TEXT.neverSaved : `${NOTE_TEXT.created(when(n.created))} · ${NOTE_TEXT.changed(when(n.changed))}`}${n.origin?.by ? ` · ${n.origin.by}` : ''}`;
  return (
    <div ref={rootEl} className={`note${draft ? ' note--draft' : ''}${narrow ? ' is-narrow' : ''}`} data-note-id={n.id} role="region" aria-label={FIXED_TEXT.noteRegion(`${title || NOTE_TEXT.untitled}${dirty ? ` (${DRAFT_TEXT.badge})` : ''}`)} onKeyDownCapture={onRootKey} onKeyDown={onRootEsc} onDragEnter={onRootDrag} onDragOver={onRootOver} onDrop={onRootDrop}>
      {(
        <button ref={detBtn} type="button" className="note__detbtn" aria-expanded={detOpen} onClick={toggleDet} title={detOpen ? DET.hide : DET.show}>
          <Icon name={detOpen ? 'chevronUp' : 'chevronDown'} size={12} className="icon icon--inline" />
          <span className="note__detlabel">{DET.label}</span>
          <span className="note__detline">{detailLine(ws, n)}</span>
          {/* V313 (F-275): bei zugeklappten Details sieht man trotzdem, dass Dokumente dranhängen */}
          {raw && <DocSign ws={ws} n={raw} quiet />}
        </button>
      )}
      {det(<div className="note__bar">
        <label className="note__opt note__opt--state">
          <span title={explain(TERMS.noteState)}>{NOTE_TEXT.state}</span>
          {lock.length > 0 && (
            <span title={SHEET_TEXT.locked(lock.map((b) => b.name).join('“, „'))}>
              <Icon name="lock" size={11} className="icon icon--inline" />
            </span>
          )}
          <select value={n.state} onChange={(e) => changeState(e.target.value as NoteState)}>
            {STATES.map((s) => (
              <option key={s} value={s}>
                {NOTE_TEXT.states[s]}
              </option>
            ))}
          </select>
        </label>
        {n.state === 'waiting' && (
          <label className="note__opt note__opt--reason">
            {NOTE_TEXT.reason}
            <input
              type="text"
              defaultValue={n.waitReason ?? ''}
              onBlur={(e) => e.target.value.trim() !== (n.waitReason ?? '') && changeState('waiting', e.target.value)}
            />
          </label>
        )}
        <label className="note__opt note__opt--imp">
          <input type="checkbox" checked={!!n.important} onChange={(e) => edit({ important: e.target.checked || undefined })} />
          {NOTE_TEXT.important}
        </label>
        <label className="note__opt note__opt--urg">
          <input type="checkbox" checked={!!n.urgent} onChange={(e) => edit({ urgent: e.target.checked || undefined })} />
          {NOTE_TEXT.urgent}
        </label>
        <label className="note__opt note__opt--start">
          {NOTE_TEXT.notBefore}
          <input type="date" value={n.notBefore ?? ''} onChange={(e) => edit({ notBefore: e.target.value || undefined })} />
        </label>
        <label className="note__opt note__opt--due">
          {NOTE_TEXT.due}
          <input type="date" value={n.due ?? ''} onChange={(e) => edit({ due: e.target.value || undefined, ...(e.target.value ? {} : { dueTime: undefined }) })} />
        </label>
        {/* V296 (Regel „Verschieben, wo der Termin steht“): überfällig oder heute fällig → „→ Morgen“ direkt am Feld, mit Rückgängig */}
        {laterTo && (
          <button type="button" className="note__undo note__later" title={TASKS_TEXT.laterHint(title || NOTE_TEXT.untitled)} aria-label={TASKS_TEXT.laterHint(title || NOTE_TEXT.untitled)} onClick={later}>
            <span aria-hidden="true">→</span> {TASKS_TEXT.later}
          </button>
        )}
        {/* V121 (F-231 K5): Uhrzeit wahlweise; Vorschlag „Erinnern 1 Tag vorher“ am Ort */}
        {n.due && (
          <label className="note__opt note__opt--time" title={DUE_TEXT.timeHint}>
            {DUE_TEXT.time}
            <input type="time" value={n.dueTime ?? ''} onChange={(e) => edit({ dueTime: e.target.value || undefined })} />
          </label>
        )}
        {/* V287 (F-271): wiederkehrende Aufgabe – Rad wie alle Umschalter */}
        {n.due && (
          <span className="note__opt note__opt--repeat" title={DUE_TEXT.repeatHint}>
            <span>{DUE_TEXT.repeat}</span>
            <ModeWheel
              label={DUE_TEXT.repeat}
              value={n.repeat ?? 'none'}
              onChange={(r) => edit(r === 'none' ? { repeat: undefined, repeatEnd: undefined } : { repeat: r as NoteRepeat })}
              options={(['none', ...NOTE_REPEATS] as const).map((r) => ({ id: r, name: DUE_TEXT.repeats[r], hint: DUE_TEXT.repeatHints[r] }))}
            />
          </span>
        )}
        {/* A526 (F-271): Ende der Serie – leer = ohne Ende */}
        {n.due && n.repeat && (
          <label className="note__opt note__opt--till" title={DUE_TEXT.repeatEndHint}>
            {DUE_TEXT.repeatEnd}
            <input type="date" min={n.due} value={n.repeatEnd ?? ''} onChange={(e) => edit({ repeatEnd: e.target.value || undefined })} />
          </label>
        )}
        {n.due && !n.remind && remindBeforeDue(n) && (
          <button type="button" className="note__undo" title={DUE_TEXT.remindDayHint} onClick={() => edit({ remind: { at: remindBeforeDue(n)! } })}>
            <Icon name="recent" size={12} /> {DUE_TEXT.remindDay}
          </button>
        )}
        {/* V186 (F-107, T2): Fokus-Timer auf dieser Notiz – die Zeit landet in „Aufwand – Ist“ */}
        <FocusBtn noteId={n.id} />
        <PrepareLine ws={ws} from={{ kind: 'note', id: n.id }} title={title || NOTE_TEXT.untitled} project={n.project} dispatch={dispatch} say={() => undefined} compact />
        <button ref={delBtn} type="button" className="note__del" title={NOTE_TEXT.removeHint} aria-expanded={ask > 0} onClick={askDelete}>
          <Icon name="trash" size={14} /> {NOTE_TEXT.remove}
        </button>
      </div>)}
      {lockMsg && lock.length > 0 && (
        <p className="sheet__msg" role="status">
          <Icon name="lock" size={12} /> {SHEET_TEXT.locked(lock.map((b) => b.name).join('“, „'))}
          {lock.map((b) => (
            <button key={b.id} type="button" className="note__undo" onClick={() => toBoard(b.id)}>
              {lock.length > 1 ? `${SHEET_TEXT.toBoard}: ${b.name}` : SHEET_TEXT.toBoard}
            </button>
          ))}
          <button type="button" className="sheet__msgx" aria-label={SHEET_TEXT.cardClose} onClick={() => setLockMsg(false)}>
            <Icon name="close" size={11} />
          </button>
        </p>
      )}
      {ask > 0 && (
        <div className="note__ask" role="alertdialog" aria-labelledby="note-ask-t" aria-describedby="note-ask-d" onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), cancel())}>
          <strong id="note-ask-t">{NOTE_TEXT.askOpen(ask)}</strong>
          <span id="note-ask-d" className="note__hint">{NOTE_TEXT.askKeepHint}</span>
          <button ref={askFirst} type="button" onClick={() => remove(true)}>
            {NOTE_TEXT.askKeep}
          </button>
          <button data-del="" type="button" onClick={() => remove(false)}>
            {NOTE_TEXT.askAll}
          </button>
          <button type="button" onClick={archive}>
            {NOTE_TEXT.archive}
          </button>
          <button type="button" onClick={cancel}>
            {NOTE_TEXT.cancel}
          </button>
        </div>
      )}
      {auto && (
        <p className="note__auto" role="status">
          <Icon name="pause" size={14} /> {auto}
        </p>
      )}
      {/* F-215 (V72, Variante A): Erinnerung als zwei Chips direkt über dem Text */}
      {det(
        <RemindChips
          remind={n.remind}
          place={n.place}
          places={recentPlaces(ws)}
          onRemind={(remind) => edit({ remind })}
          onPlace={(place) => edit({ place })}
        />,
      )}
      {/* F-215 (V79): Tonaufnahmen der Sprachnotiz – je Aufnahme ein Chip über dem Text (T3, T4); Ton gehört
          nicht zum Entwurf, Löschen wirkt sofort, mit „Rückgängig“ am Ort */}
      <AudioChips
        clips={No.audioOf(raw ?? n)}
        onRemove={(ref) => raw && dispatch({ type: 'noteEdit', id: raw.id, patch: { attach: No.dropAudio(raw, ref) }, by })}
        onUndo={(a, index) => {
          const cur = No.noteById(ws, noteId);
          if (!cur) return;
          const list = [...(cur.attach ?? [])];
          const audios = list.filter((x) => x.kind === 'audio');
          const before = audios[index];
          const at = before ? list.indexOf(before) : list.length;
          list.splice(at, 0, a);
          dispatch({ type: 'noteEdit', id: cur.id, patch: { attach: list }, by });
        }}
      />
      {/* V143 (F-238 S4): Handschrift – Tinte über dem Text, umgewandelter Text darunter; wie Ton nicht Teil des Entwurfs */}
      <InkChips
        note={noteId}
        inks={Ink.inkOf(raw ?? n)}
        onRemove={(ref) => raw && dispatch({ type: 'noteEdit', id: raw.id, patch: { attach: Ink.dropInk(raw, ref) }, by })}
        onUndo={(a, index) => {
          const cur = No.noteById(ws, noteId);
          if (!cur) return;
          const list = [...(cur.attach ?? [])];
          const inks = list.filter((x) => x.kind === 'ink');
          const before = inks[index];
          list.splice(before ? list.indexOf(before) : list.length, 0, a);
          dispatch({ type: 'noteEdit', id: cur.id, patch: { attach: list }, by });
        }}
      />
      {/* V283 (F-268, V4): Rückverweise – Notizen, die auf diese verweisen */}
      {det(<NoteMentions ws={ws} id={n.id} />)}
      {/* V289 (F-273, Vorschlag Claude): offene Punkte ☐ als Aufgaben in ein Aufgaben-Sheet übernehmen */}
      {raw && det(<NoteTaskOut ws={ws} note={n} dispatch={dispatch} by={by} />)}
      {/* V192 (F-148 D1-Reste, W2/W8): Dokumente an der Notiz – anklickbar, anhängen, lösen, Ziehen */}
      {det(
        <>
      {raw && <NoteDocChips ws={ws} note={raw} dispatch={dispatch} by={by} dropRef={dropDoc} />}
      {/* F-206 Schritt 8 (V94, P5/P8): Zuständig und Aufwand – Teil des Entwurfs (im Projektfokus „vorläufig“) */}
      <PeopleRow
        ws={ws}
        note={n}
        onAssign={(assignee) => edit({ assignee })}
        onEffort={(effort) => edit({ effort })}
        onCreate={(name) => dispatch({ type: 'personAdd', name })}
        after={<ProjectChip ws={ws} note={raw} dispatch={dispatch} />}
      />
      {/* V187 (Z2, Z18): Zeiteinträge unter „Aufwand – Ist“ und Erfahrungswert aus abgeschlossenen Projekten */}
      {(raw.timeLog?.length || raw.effort || raw.project) && <TimeLogBox ws={ws} note={raw} dispatch={dispatch} />}
      {raw.project && <EstimateBox ws={ws} note={raw} dispatch={dispatch} />}
      {/* F-206 Schritt 6 (V93, Q1): Quellen der Notiz – wirken sofort, nicht Teil des Entwurfs */}
      <SourceChips ws={ws} note={raw} dispatch={dispatch} by={by} />
        </>,
      )}
      {/* F-278 (V333, Z3/Z8): andere Fassung aus dem Abgleich – sichtbar über dem Text, bis übernommen oder verworfen */}
      {raw.alt && (
        <div className="note__alt" role="group" aria-label={SYNC_TEXT.altHead(raw.alt.from, new Date(raw.alt.at).toLocaleString(uiLocale(), { dateStyle: 'short', timeStyle: 'short' }))}>
          <p className="note__althead">
            <strong>{SYNC_TEXT.altHead(raw.alt.from, new Date(raw.alt.at).toLocaleString(uiLocale(), { dateStyle: 'short', timeStyle: 'short' }))}</strong>
          </p>
          <p className="note__althint">{SYNC_TEXT.altHint}</p>
          <details>
            <summary>{raw.alt.title || raw.alt.text.split('\n')[0].slice(0, 60) || '…'}</summary>
            <pre className="note__alttext">{raw.alt.text}</pre>
          </details>
          <div className="note__altbtns">
            <button type="button" onClick={() => dispatch({ type: 'noteAlt', id: raw.id, take: true })}>
              {SYNC_TEXT.altTake}
            </button>
            <button type="button" onClick={() => dispatch({ type: 'noteAlt', id: raw.id, take: false })}>
              {SYNC_TEXT.altDrop}
            </button>
          </div>
        </div>
      )}
      {/* V312 (F-274): eine neue Notiz mit Zitat (Markierung) bekommt den Fokus in der leeren ersten Zeile; ein eingefügter
          „Link zu Markierung“ wird Quelle + Stelle, in den Text kommt der markierte Wortlaut */}
      <NoteEditor
        key={n.id}
        text={n.text}
        label={NOTE_TEXT.text}
        autoFocus={(!n.text || (!!raw?.unsaved && n.text.startsWith('\n>'))) && !n.title && (freshNotes.delete(n.id) || !coarsePointer())}
        onChange={(text) => edit({ text })}
        refs={refHost}
        onPasteText={(t) => {
          const s = t.trim();
          if (!/^https?:\/\/\S+$/i.test(s) || !s.includes(':~:text=')) return null;
          const at = NS.textFragment(s.slice(s.indexOf('#') + 1));
          if (!at?.section) return null;
          dispatch({ type: 'noteLinkSpot', note: n.id, url: NS.urlWithoutSpot(s), title: NS.sourceForUrl(ws, s)?.title || NS.pageTitle(s), at, sid: newId(), by });
          return NS.spotText(at);
        }}
      />
      {/* V119 (F-230): Kommentare und Anhänge aus Trello, nur lesen */}
      <TrelloExtras ws={ws} note={raw} />
      {/* V74 (Wunsch Enrico): unter dem Textfeld nur noch der Zustand (Leiste unten); angelegt/geändert/von
          stehen im Tooltip des Zustands und für Bildschirmleser darin */}
      {draft && (
        <div className="note__actions" role="group" aria-label={DRAFT_TEXT.group}>
          {/* V74: Meldungen (z. B. Erinnerung) schweben über dieser Leiste */}
          {draft.above && <div className="note__above">{draft.above}</div>}
          {askClose && (
          <div className="note__ask" role="alertdialog" aria-labelledby="note-close-t" aria-describedby="note-close-d" onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), cancelClose())}>
            <strong id="note-close-t">{DRAFT_TEXT.askTitle}</strong>
            <span id="note-close-d" className="note__hint">{DRAFT_TEXT.askHint}</span>
            <button
              ref={closeFirst}
              type="button"
              onClick={() => {
                save();
                setAskClose(false);
                draft?.onClose();
              }}
            >
              {DRAFT_TEXT.save}
            </button>
            <button
              type="button"
              onClick={() => {
                setAskClose(false);
                discard(() => draft?.onClose());
              }}
            >
              {DRAFT_TEXT.discard}
            </button>
            <button type="button" onClick={cancelClose}>
              {NOTE_TEXT.cancel}
            </button>
          </div>
        )}
          <span className={`note__status${draft.shown ? ' is-notice' : dirty ? ' is-draft' : ''}`} role="status" title={meta}>
            {draft.shown ? (
              <>
                {draft.shown.text}
                {draft.shown.undo && (
                  <button type="button" className="note__undo" onClick={() => (draft.shown?.undo?.(), keepFocus(rootEl.current, '.nedit'))}>
                    {PAUSE_TEXT.undo}
                  </button>
                )}
              </>
            ) : dirty ? (
              raw.draft ? DRAFT_TEXT.since(when(raw.draft.at)) : DRAFT_TEXT.badge
            ) : (
              DRAFT_TEXT.clean
            )}
          </span>
          <button type="button" className="note__save" disabled={!dirty} onClick={save} title={DRAFT_TEXT.saveHint}>
            <Icon name="check" size={14} /> {DRAFT_TEXT.save}
          </button>
          <button type="button" className="note__discard" disabled={!dirty} onClick={() => discard()} title={raw.unsaved ? DRAFT_TEXT.discardNewHint : DRAFT_TEXT.discardHint}>
            <Icon name="back" size={14} /> {DRAFT_TEXT.discard}
          </button>
          <button ref={closeBtn} type="button" className="note__back" onClick={close} title={DRAFT_TEXT.closeHint}>
            <Icon name="close" size={14} /> {DRAFT_TEXT.close}
          </button>
        </div>
      )}
    </div>
  );
}

/** V186 (F-107): Knopf „Fokus“ in der Notiz; läuft der Timer hier, zeigt er die Restzeit und öffnet den Timer. */
function FocusBtn({ noteId }: { noteId: string }) {
  const s = useFocusTimer();
  const [, setTick] = useState(0);
  const mine = s.t?.note === noteId;
  useEffect(() => {
    if (!mine) return;
    const id = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [mine]);
  const T = FOCUS_TIMER_TEXT;
  return mine && s.t ? (
    <button type="button" className="note__focus is-on" title={T.cardOnTip} aria-haspopup="dialog" onClick={() => openFocusTimer()}>
      <Icon name={s.t.phase === 'pause' ? 'pause' : 'focus'} size={12} /> {T.cardOn(FT.clock(FT.remaining(s.t, Date.now())))}
    </button>
  ) : (
    <button type="button" className="note__focus" title={T.cardTip} aria-keyshortcuts="Alt+O" onClick={() => startFocusOn(noteId)}>
      <Icon name="focus" size={12} /> {T.cardBtn}
    </button>
  );
}

/** V283 (F-268): Ziel eines Verweises öffnen – Dokument wie aus den Chips, Notiz sichtbar als Kartenfenster (App). */
export function openRefTarget(id: string) {
  if (isDocRef(id)) window.dispatchEvent(new CustomEvent(DOC_OPEN_EVENT, { detail: id.slice(DOC_REF.length) }));
  else window.dispatchEvent(new CustomEvent(NOTE_OPEN_EVENT, { detail: id }));
}

/** V283 (F-268, V4): Zeile „Erwähnt in (n)“ in den Details – jeder Eintrag öffnet die verweisende Notiz. */
function NoteMentions({ ws, id }: { ws: Workspace; id: string }) {
  const list = mentionsLive(ws, id);
  if (!list.length) return null;
  const label = NOTE_TEXT.mentionedIn(list.length);
  return (
    <div className="note__refs" role="group" aria-label={label}>
      <span className="note__refslabel" title={NOTE_TEXT.mentionedHint}>
        {label}
      </span>
      {list.map(({ note: m, title, draft }) => {
        // V292 (Regel „Ein Verweis auf eine Aufgabe zeigt ihren Stand“): auch hier – z. B. „· in Arbeit“
        const st = refLook(ws, m.id, title).state;
        const stLabel = st ? NOTE_TEXT.states[st] : '';
        return (
          <button
            key={m.id}
            type="button"
            className={`note__refbtn${draft ? ' is-draft' : ''}`}
            title={draft ? NOTE_TEXT.mentionedDraftHint : NOTE_TEXT.refOpenNote}
            onClick={() => openRefTarget(m.id)}
          >
            <Icon name="note" size={12} className="icon icon--inline" /> {title || NOTE_TEXT.untitled}
            {stLabel && <span className="note__refstate"> · {stLabel}</span>}
            {draft && <span className="note__refdraft"> · {NOTE_TEXT.mentionedDraft}</span>}
          </button>
        );
      })}
    </div>
  );
}
