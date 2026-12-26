import { ProjectLogo } from './FieldMedia';
import { escClosesLayer } from '../workspace/escLayer';
import { FIXED_TEXT, LIB_TEXT } from '../workspace/terms';
import * as Pj from '../workspace/projects';
import { isTaskSheet, sheetProject } from '../workspace/taskDesk';
/**
 * F-206 Schritt 3 (V67): Pad – schwebendes Fenster über dem Desk mit Sheets als Reitern.
 * Logik in workspace/pads.ts; hier nur Darstellung, Ziehen/Größe und Tastatur.
 * Entscheidungen: Claude Doc „Pads mit Notizblock und Lageplan“ (P1–P9).
 */
import { askFeedback } from './FeedbackQuick';
import { INBOX_TEXT, FEEDBACK_TEXT, KIT_TEXT, PAD_STAGE_TEXT } from '../workspace/terms';
import * as In from '../workspace/inbox';
import { type CSSProperties, type Dispatch, type KeyboardEvent, type PointerEvent, type ReactNode, Fragment, useEffect, useRef, useState } from 'react';
import { useKeyboard } from './useKeyboard';
import { FreeArea, FreeMark } from './FreeMark';
import { EmptyPick } from './EmptyPick';
import type { Action } from '../workspace/useWorkspace';
import type { NoteViewKind, Pad as PadT, PadPlace, Workspace } from '../workspace/types';
import { DRAG_NOTE } from './SourceChips';
import * as NS from '../workspace/noteSources';
import * as No from '../workspace/notes';
import * as Sh from '../workspace/sheets';
import { padTitle, PAD_MIN, type PadUndo, ZEN_NAME, padMinW, padUndoOf, padWith, sheetTitle } from '../workspace/pads';
import { PAD_SHEETS_MAX } from '../workspace/noteObjects';
import { switchOf } from '../workspace/ruleSet';
import { SPREAD_TEXT, ALL_TASKS_TEXT, NT_TEXT, INK_TEXT, AUDIO_TEXT, BOARD_TPL_TEXT, DOCK_TEXT, DRAFT_TEXT, FOOT_TEXT, KANBAN_MORE_TEXT, TAG_TEXT, KANBAN_TEXT, NOTE_TEXT, PAD_TEXT, PAUSE_TEXT, PLAN_TEXT, STAGE_TEXT, STAR_TEXT, TERMS, VOICE_TEXT } from '../workspace/terms';
import { starredViews } from '../workspace/stars';
import { archiveCount } from '../workspace/kanbanMore';
import { newId } from '../workspace/workspace';
import { openInk } from '../workspace/inkStore';
import * as Ink from '../workspace/ink';
import { type Notice, NoteTab, freshNotes } from './NoteTab';
import { CardComments } from './CardComments';
import { type FootItem, PadFooter, type VoiceProps } from './PadFooter';
import type { AudioTake } from './useVoice';
import { clipsChanged, putClip } from '../workspace/audioStore';
import { deviceLabel } from '../workspace/transfer';
import type { VoiceTarget } from '../workspace/voice';
import type { SwipeDir } from '../workspace/footArc';
import { FMT_EVENT, type FmtTool, IMG_EVENT, type ImgDetail, INSERT_EVENT, type InsertDetail, type NoteTpl, UNINSERT_EVENT, type UninsertDetail } from './NoteEditor';
import { getClip } from '../workspace/audioStore';
import { getPic, picFileName } from '../workspace/imageStore';
import { audioFileName } from '../workspace/voice';
import * as ND from '../workspace/noteDoc';

/** V71: Wischrichtung → Werkzeug im Editor */
const FMT_OF: Record<SwipeDir, FmtTool> = { left: 'li', right: 'task', up: 'h2', down: 'bold' };
/** V71: Wischrichtung ohne offene Note → Vorlage der neuen Note (unten: Erinnerung folgt) */
// V72: ↓ = Neue Erinnerung (Titel H1, darunter Text; Zeit und Ort über die Chips „Wann?“/„Wo?“ über der Note)
const TPL_OF: Record<SwipeDir, NoteTpl | undefined> = { up: 'tpl-note', right: 'tpl-todo', left: 'tpl-list', down: 'tpl-remind' };
import { recentIn, type RecentRef } from '../workspace/pads';
import { Item, Menu, MenuPages, SpaceItem, SpacePage } from './PanelFrame';
import { ModeWheel } from './ModeWheel';
import { focusShown, revealFocus, useOverflow } from './Overflow';
import { focusAfterUndo } from './keepFocus';
import { PlanBar } from './PlanBar';
import { OVERFLOW_TEXT, DOC_TEXT as DOCS_T } from '../workspace/terms';
import { DOC_DRAG, DOC_NEW_EVENT, type DocNewRequest, docById, docSheet, isZenSheet, sheetDoc } from '../workspace/docs';
import { ZEN_FLOAT_EVENT, ZenFrame, ZenLogo } from './ZenFloat';
import { dropTaken } from '../workspace/dropClaim';
import { DESK_DRAG_TEXT } from '../workspace/terms';
import { DeskMoves, type MovePlace } from './DeskMoves';
import { DocView } from './DocView';
import { openWorkPad } from './WorkPadOpen';
import { DECISION_TEXT, DUE_TEXT, ZEN_TEXT } from '../workspace/terms';
import { repeatWord } from './repeatDone';
import { SaveTemplateBar, TemplatePick } from './BoardTemplates';
import { Icon } from './Icon';
import { DocKindIcon } from './DocLook';
import { boardTags } from '../workspace/tags';
import { avoidStage, overlaps } from '../workspace/stage';
import type { FRect } from '../workspace/tree';
import { CommentSigns, MoveToBar, TodoSheet } from './SheetViews';
import { useNotePick } from './NotePick';
import { KanbanSheet } from './KanbanSheet';
import { MatrixSheet } from './MatrixSheet';
import { RemindAlarm, useReminders } from './RemindAlarm';
import { remindLabel } from '../workspace/remind';
import { useDisplay } from './SiteIcon';
import { KNOB_OP_MIN, OPACITY_MIN, OPACITY_STEP, setDockOpacity, setKnobOpacity, setKnobX, setPadOpacity, setVoice } from '../workspace/display';
import type { IconName } from '../workspace/icons';
import { useNoticeTimer } from './useNoticeTimer';
import { withHeic } from '../workspace/heic';

const KIND_ICON: Record<NoteViewKind, IconName> = { block: 'note', todo: 'todo', kanban: 'kanban', eisenhower: 'matrix' };
const KINDS: NoteViewKind[] = ['block', 'todo', 'kanban', 'eisenhower'];
const explain = (t: string) => t.replace(/^[^=]*=\s*/, '');
/** Schritt der Tastatur (Anteil der Desk-Fläche). */
export const PAD_STEP = 0.02;
/** V68: Taste gedrückt halten = großer Schritt (statt eigener Tastenkombination – Alt+Strg/⌘+Pfeil wechselt im Browser den Tab). */
export const PAD_STEP_HOLD = 0.06;
type BlockCmd = 'home' | 'new' | 'go' | 'search';
type Cmd = { k: BlockCmd; n: number; id?: string };

export type Edge = 'n' | 's' | 'e' | 'w' | 'se' | 'nw';
export type PadSide = 'left' | 'right' | 'top' | 'bottom';

export interface PadFar {
  /** true = die Maus ist außerhalb dieses Fensters */
  move: (e: globalThis.PointerEvent) => boolean;
  drop: (end: (far: 'done' | 'none') => void) => 'done' | 'none' | 'wait';
  off: () => void;
  /** Meldung am Griff: hier geht es nicht (Z6) */
  none: (at: Element | null) => void;
}
export interface PadProps {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  pad: PadT;
  desk: string;
  place: PadPlace;
  /** Innenmaß der Fläche und Abstand (wie die Slots). */
  box: { w: number; h: number; gap: number };
  /** A541 (P17): Der Desk ist nach rechts gescrollt – so viele Pixel weiter links, neben der Main Stage beschnitten */
  slide?: { dx: number; clip?: string };
  top: boolean;
  /** Stapelhöhe (DOM-Reihenfolge bleibt fest, damit der Fokus beim Nach-oben-Holen nicht verloren geht). */
  z: number;
  /** Geöffnete Note je Notizblock. */
  picked: Record<string, string>;
  onPick: (sheet: string, note: string | null) => void;
  notify: (text: string) => void;
  say: (text: string) => void;
  /** F-206 Schritt 4 (V81): Pad im Dock – füllt die Leiste, ohne Ziehen/Größe und ohne Steuerknopf (K5 zurückgestellt). */
  dock?: { onWidth: (dx: number, repeat: boolean) => void; onFold: () => void };
  /** V87 (Enrico): Vollbild – Pad füllt den Desk bzw. zurück zur Übersicht (alle Pads). */
  full?: { on: boolean; toggle: () => void };
  /** V210 (Enrico 30.11.): Scheinwerfer im Pad-Kopf – Pad als Main Stage (nur gekachelt im Notes & Docs Desk / Task Desk). */
  stageBtn?: { on: boolean; toggle: (at: HTMLElement | null) => void };
  /** F-210 (V89): Seite „Platz wählen …“ im ⋮ – Lageplan für dieses Pad (fehlt = gesperrt). */
  plan?: (done: () => void, back: () => void) => ReactNode;
  /**
   * F-210 Schritt 4 (V90, F1): im Notes & Docs Desk liegt das Pad lückenlos im Baum wie ein Slot –
   * Kopf ziehen = andocken/tauschen, Ränder = Grenze zum Nachbarn, Alt + Pfeil = mit Nachbar
   * tauschen, Alt + Umschalt + Pfeil = Grenze verschieben.
   */
  /** A536 (F-290, P11): auf dem Desk eines Case hat das Pad einen festen Platz oder schwebt */
  fix?: { on: boolean; toggle: () => void };
  /** V103 (Enrico): im Desk-/Project Desk – Pad nur noch im Notes & Docs Desk zeigen */
  toNotes?: () => void;
  tile?: {
    /** Ränder, an denen eine Grenze liegt (am Desk-Rand nicht). */
    grips: Edge[];
    onGrip: (e: PointerEvent, edge: Edge) => void;
    onHead: (e: PointerEvent) => void;
    onSwap: (dir: PadSide) => void;
    onEdge: (dir: PadSide) => void;
  };
  /** V90 (F4): nach „Pad schließen“ – zeigt „Rückgängig“ am alten Platz. */
  onClosed?: (undo: PadUndo | null) => void;
  /** F-207 (V97, M4): Lage der Main Stage (Anteile) – das Pad liegt nie darüber. */
  stage?: FRect;
  /** V162 (Enrico 15:43): Reiter herausziehen – in ein anderes Pad oder als neues Pad an freier Stelle. */
  /** A485 (F-286): Pad in einen anderen offenen Desk ziehen; Griffstelle im Fenster. */
  far?: (x: number, y: number) => PadFar | null;
  /** A485 (Z7): Ziele für das Pad bzw. nur dieses Sheet im ⋮. */
  moves?: (sheet?: string) => MovePlace[];
  tear?: { onDrag: (e: PointerEvent, sheet: string) => void; onKey: (sheet: string) => void };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Pad({ ws, dispatch, pad, desk, place, box, top, z, picked, onPick, notify, say, dock, full, stageBtn, plan, tile, onClosed, stage, toNotes, tear, far, moves, fix, slide }: PadProps) {
  const [live, setLive] = useState<PadPlace | null>(null);
  const [renaming, setRenaming] = useState(false);
  /** V88 (BL3): „Als Vorlage speichern …“ – Leiste unter dem Kopf */
  const [tplSave, setTplSave] = useState(false);
  const display = useDisplay();
  // V75 (F-215 A2): Bildschirmtastatur offen? Der Knopf schwebt dann nur beim Pad, in dem gerade geschrieben wird
  const kbBottom = useKeyboard();
  const [focusIn, setFocusIn] = useState(false);
  const minW = Math.min(1, padMinW(pad.active) / box.w);
  const minH = Math.min(1, PAD_MIN.h / box.h);
  const sheet = No.viewById(ws, pad.active);
  // V289 (F-272): gibt es offene Aufgaben für „Nur offene Aufgaben als Text-Dokument“?
  const openTasks = !!sheet && No.activeIdsIn(sheet).some((id) => { const n = No.noteById(ws, id); return !!n && !No.isFinished(n.state); });
  // V193 (F-148 D1, Doc V188 W8): Reiter mit Dokument (`doc:<Id>`)
  const activeDoc = sheetDoc(pad.active);
  const doc = activeDoc ? docById(ws, activeDoc) : undefined;
  /** A463 (F-283): Reiter mit ES-zen – `other` ist der Name des Pads, wenn kein Sheet offen ist */
  const zen = isZenSheet(pad.active);
  const other = doc ?? (zen ? { name: ZEN_NAME } : undefined);
  const [docOver, setDocOver] = useState(false);
  // V190 (Enrico 11:37): leer = keine Einträge; die persönliche Matrix zeigt auch eingesammelte Notizen (wichtig/dringend)
  const sheetEmpty = !!sheet && (sheet.kind === 'eisenhower' ? Sh.matrixEntries(ws, sheet, 'all').length === 0 : No.idsIn(sheet).length === 0);
  const tabsRef = useRef<HTMLDivElement>(null);
  // F-228 (V111): Überlauf – Kopf und Reiter werden bei Platzmangel knapp, „»“ zeigt die ganze Leiste schwebend
  const headRef = useRef<HTMLElement>(null);
  const headOvf = useOverflow(headRef, { label: OVERFLOW_TEXT.padHead });
  const tabsOvf = useOverflow(tabsRef, { label: OVERFLOW_TEXT.padTabs, keepActive: true, drop: true, forceTight: headOvf.open && pad.sheets.length > 1 });
  const self = useRef<HTMLElement>(null);
  // F-215: Befehle der Fußleiste an den Notizblock (Zähler, damit derselbe Befehl erneut wirkt)
  const [cmd, setCmd] = useState<Cmd | null>(null);
  const send = (k: BlockCmd, id?: string) => setCmd((c) => ({ k, n: (c?.n ?? 0) + 1, id }));
  const isBlock = sheet?.kind === 'block';
  // V86 (S2): Fußleiste auch in den Sheets To-do/Kanban/Eisenhower – Home, Neue Aufgabe, Suche sinngemäß
  const isSheetUi = !!sheet;
  const footItems: FootItem[] = [
    { id: 'recent', label: FOOT_TEXT.recent, icon: 'recent', run: () => setRecentOpen(true) },
    { id: 'new', label: FOOT_TEXT.newNote, icon: 'plus', run: isSheetUi ? () => send('new') : undefined },
    { id: 'voice', label: FOOT_TEXT.voice, icon: 'mic', run: isBlock ? () => voiceStart.current?.() : undefined },
    { id: 'task', label: FOOT_TEXT.newTask, icon: 'task', run: () => (isBlock ? newTask() : isSheetUi ? send('new') : undefined) },
    { id: 'search', label: FOOT_TEXT.search, icon: 'search', run: () => (isSheetUi ? send('search') : say(FOOT_TEXT.searchNoBlock)) },
    { id: 'share', label: FOOT_TEXT.share, icon: 'share', run: () => setShareOpen(true) },
  ];
  const home = () => {
    if (isSheetUi) send('home');
    say(FOOT_TEXT.atHome);
  };
  // F-215 (V71, Wunsch Enrico): Wischen am Knopf formatiert die Zeile der offenen Note – links Liste,
  // rechts Aufgabe, oben Überschrift H2, unten fett; dieselbe Geste noch einmal = wieder Text.
  // Ohne offene Note: neue Note anlegen und deren erste Zeile formatieren. Der Editor hört auf `esource:fmt`.
  const curNote = sheet ? picked[sheet.id] : undefined;
  // V71 (Wunsch Enrico): Ist keine Note offen, legt Wischen eine neue an – nach Verwendung benannt:
  // ↑ Neue Note, → Neue To-do-Liste, ← Neue Liste, ↓ Neue Erinnerung (folgt). Alle beginnen mit Titel H1.
  // Ist eine Note offen (geöffnet oder gerade angelegt), formatiert Wischen sofort die Zeile.
  const editor = () => self.current?.querySelector<HTMLElement>('.nedit');
  const swipeLabel = (dir: SwipeDir) => (isBlock && !editor() ? FOOT_TEXT.make[dir] : FOOT_TEXT.fmt[dir]);
  const swipe = (dir: SwipeDir) => {
    if (!isBlock) return say(FOOT_TEXT.fmtNoBlock);
    const now = editor();
    if (now) return void now.dispatchEvent(new CustomEvent(FMT_EVENT, { detail: FMT_OF[dir] }));
    const tpl = TPL_OF[dir];
    if (!tpl) return say(FOOT_TEXT.make[dir]);
    send('new');
    // warten, bis die neue Note mit ihrem Editor da ist (höchstens ~1 s)
    let tries = 60;
    const wait = () => {
      const el = editor();
      if (el) {
        el.dispatchEvent(new CustomEvent(FMT_EVENT, { detail: tpl }));
        say(FOOT_TEXT.make[dir]);
      } else if (--tries > 0) requestAnimationFrame(wait);
      else say(FOOT_TEXT.fmtNoEdit);
    };
    requestAnimationFrame(wait);
  };
  // F-215 Schritt 4 (V78): Neue Aufgabe – offene Notiz: neue leere Aufgabe an der Schreibmarke (nie zurück zu Text);
  // ohne offene Notiz: neue To-do-Liste (Titel H1, darunter eine Aufgabe) wie Wischen nach rechts
  const newTask = () => {
    if (!isBlock) return say(FOOT_TEXT.taskNoBlock);
    const now = editor();
    if (!now) return swipe('right');
    now.dispatchEvent(new CustomEvent(FMT_EVENT, { detail: 'task-new' satisfies FmtTool }));
    say(FOOT_TEXT.taskAdded);
  };
  // F-215 Schritt 3 (V77): Sprachnotiz übernehmen – als Entwurf in die offene Notiz (an der Schreibmarke) oder neue Notiz
  const voiceStart = useRef<(() => void) | null>(null);
  /** Auf den Editor einer (neuen) Notiz warten – wie beim Wischen, höchstens ~1 s */
  const nextEditor = (was: HTMLElement | null | undefined) =>
    new Promise<HTMLElement | null>((done) => {
      let tries = 60;
      const wait = () => {
        const el = editor();
        if (el && el !== was) return done(el);
        if (--tries > 0) requestAnimationFrame(wait);
        else done(null);
      };
      requestAnimationFrame(wait);
    });
  const insertInto = (el: HTMLElement, text: string) => {
    const d: InsertDetail = { text };
    el.dispatchEvent(new CustomEvent(INSERT_EVENT, { detail: d }));
    return d.after;
  };
  // V79: neueste Arbeitsfläche und offene Notiz für spätere Schritte (Lösen, Ton anhängen nach dem Warten)
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const curRef = useRef(curNote);
  curRef.current = curNote;
  const by = ws.profile?.name || undefined;
  /** Id der Notiz, deren Editor gerade offen ist (nach dem Anlegen erst im nächsten Bild bekannt) */
  const openNoteId = () =>
    new Promise<string | undefined>((done) => requestAnimationFrame(() => done(curRef.current)));
  /** V79 (T1): Ton auf diesem Gerät speichern und an die Notiz hängen (am Ende, T4) */
  const attachAudio = async (noteId: string | undefined, take: AudioTake | null) => {
    if (!noteId || !take) return null;
    const ref = newId();
    const atMs = Date.now() - Math.round(take.dur * 1000);
    if (!(await putClip({ id: ref, blob: take.blob, mime: take.mime, dur: take.dur, at: atMs }))) {
      notify(VOICE_TEXT.saveFail);
      return null;
    }
    const n = No.noteById(wsRef.current, noteId);
    if (!n) return null;
    const a = { kind: 'audio' as const, ref, dur: Math.round(take.dur * 10) / 10, at: new Date(atMs).toISOString(), dev: deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1), mime: take.mime };
    dispatch({ type: 'noteEdit', id: noteId, patch: { attach: No.addAudio(n, a) }, by });
    clipsChanged();
    return a;
  };
  /** Neue Notiz aus der Sprache: Herkunft „Sprachnotiz“ (T10); nur Ton = Tonnotiz mit Titel (T6) */
  const toNewNote = async (text: string) => {
    const was = editor();
    send('new');
    const el = await nextEditor(was);
    if (!el) return undefined;
    if (text) insertInto(el, text);
    const id = await openNoteId();
    if (id) {
      dispatch({ type: 'noteEdit', id, patch: { origin: { via: 'voice', at: new Date().toISOString(), ...(by ? { by } : {}) } }, by });
      if (!text) dispatch({ type: 'noteDraft', id, patch: { title: `${VOICE_TEXT.toneTitle} ${remindLabel(new Date().toISOString())}` }, by });
    }
    return id;
  };
  const voiceCommit = async (text: string, target: VoiceTarget, audio: AudioTake | null) => {
    if (!isBlock) {
      say(VOICE_TEXT.noBlock);
      return null;
    }
    const el = editor();
    if (target === 'new' || !el) {
      const id = await toNewNote(text);
      if (!id) say(FOOT_TEXT.fmtNoEdit);
      else await attachAudio(id, audio);
      return null;
    }
    const here = curRef.current;
    const after = text ? insertInto(el, text) : '';
    if (after === undefined) return null;
    const clip = await attachAudio(here, audio);
    // „Als neue Notiz lösen“: Einfügen zurücknehmen (nur ohne spätere Änderung), dann als neue Notiz anlegen;
    // V79 (T9): der Ton wandert mit
    return async () => {
      const now = editor();
      if (!now) return false;
      if (text) {
        const d: UninsertDetail = { after };
        now.dispatchEvent(new CustomEvent(UNINSERT_EVENT, { detail: d }));
        if (!d.ok) return false;
      }
      if (clip && here) {
        const old = No.noteById(wsRef.current, here);
        if (old) dispatch({ type: 'noteEdit', id: here, patch: { attach: No.dropAudio(old, clip.ref) }, by });
      }
      const id = await toNewNote(text);
      if (!id) return false;
      if (clip) {
        const n = No.noteById(wsRef.current, id);
        dispatch({ type: 'noteEdit', id, patch: { attach: No.addAudio(n ?? {}, clip) }, by });
        clipsChanged();
      }
      return true;
    };
  };
  const voice: VoiceProps = { on: display.voice, onEnable: () => setVoice(true), noteOpen: () => !!editor(), commit: voiceCommit, startRef: voiceStart };
  // F-215 (V70): Zuletzt genutzt – Pad merkt sich geöffnete Sheets und Notes (gespeichert, je Pad)
  const [recentOpen, setRecentOpen] = useState(false);
  useEffect(() => {
    if (pad.active && !zen && !sheetDoc(pad.active)) dispatch({ type: 'padRecent', id: pad.id, sheet: pad.active });
  }, [pad.active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (curNote) dispatch({ type: 'padRecent', id: pad.id, note: curNote });
  }, [curNote]); // eslint-disable-line react-hooks/exhaustive-deps
  const recent = recentOpen ? recentIn(ws, pad.id, { sheet: pad.active, note: isBlock ? curNote : undefined }) : [];
  const recentText = (r: RecentRef) => {
    if (r.kind === 'sheet') return FOOT_TEXT.toSheet(No.viewById(ws, r.id)?.name ?? '');
    const n = No.noteById(ws, r.id);
    return FOOT_TEXT.toNote((n && No.titleOf(No.shownNote(n))) || NOTE_TEXT.untitled);
  };
  const toKnob = () => self.current?.querySelector<HTMLElement>('.padfoot__home')?.focus();
  const openRecent = (r: RecentRef) => {
    setRecentOpen(false);
    if (r.kind === 'sheet') show(r.id);
    else if (r.sheet === pad.active) send('go', r.id);
    else {
      show(r.sheet);
      onPick(r.sheet, r.id);
    }
    say(recentText(r));
  };
  const recentKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button')];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setRecentOpen(false);
      toKnob();
    }
  };
  useEffect(() => {
    if (recentOpen) window.setTimeout(() => self.current?.querySelector<HTMLElement>('.padfoot__recent button')?.focus(), 0);
  }, [recentOpen]);

  // ---------------------------------------------------------------- V80 (F-215 S1–S4): Bild & Teilen
  const [shareOpen, setShareOpen] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const hintT = useNoticeTimer();
  /** Hinweis am Ort über dem Knopf (2 s) und für Bildschirmleser */
  const tellHere = (t: string) => {
    say(t);
    hintT.stop();
    setHint(t);
    hintT.arm(() => setHint(null));
  };
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  /** Bilder in die offene Notiz – ohne offene Notiz in eine neue (S4) */
  const addPics = async (files: File[]) => {
    if (!files.length) return;
    if (!isBlock) return tellHere(FOOT_TEXT.picNoBlock);
    let el = editor();
    if (!el) {
      send('new');
      el = await nextEditor(null);
    }
    if (!el) return tellHere(FOOT_TEXT.fmtNoEdit);
    const d: ImgDetail = { files };
    el.dispatchEvent(new CustomEvent(IMG_EVENT, { detail: d }));
    const n = await (d.done ?? Promise.resolve(0));
    if (n) say(NOTE_TEXT.imgAdded(n));
  };
  const onFiles = (e: { currentTarget: HTMLInputElement }) => {
    const files = Array.from(e.currentTarget.files ?? []);
    e.currentTarget.value = '';
    void addPics(files);
  };
  /** Inhalt zum Teilen – schon beim Öffnen der Liste vorbereitet, damit das Teilen-Menü direkt nach dem Antippen kommt
   *  (Safari erlaubt es nur unmittelbar nach einer Bedienung) */
  type Payload = { id: string; title: string; text: string; clip: string; files: File[] };
  const payload = useRef<Payload | null>(null);
  const buildShare = async (): Promise<Payload | null> => {
    const id = curRef.current;
    const raw = id ? No.noteById(wsRef.current, id) : undefined;
    if (!id || !raw) return null;
    const n = No.shownNote(raw);
    const t = No.shareText(n);
    const files: File[] = [];
    const names = new Set<string>();
    const add = (blob: Blob, name: string, type: string) => {
      let nm = name;
      for (let k = 2; names.has(nm); k++) nm = name.replace(/(\.[a-z0-9]+)$/, `-${k}$1`);
      names.add(nm);
      files.push(new File([blob], nm, { type }));
    };
    if (typeof File === 'function') {
      for (const a of No.audioOf(raw)) {
        const c = await getClip(a.ref);
        if (c) add(c.blob, audioFileName(a.at ?? new Date(c.at).toISOString(), c.mime), c.mime);
      }
      for (const r of ND.imgRefs(n.text)) {
        const pic = await getPic(r);
        if (pic) add(pic.blob, picFileName(pic.at, pic.mime), pic.mime);
      }
    }
    return { id, ...t, files };
  };
  useEffect(() => {
    if (!shareOpen) return;
    payload.current = null;
    let live = true;
    void buildShare().then((p) => live && (payload.current = p));
    window.setTimeout(() => self.current?.querySelector<HTMLElement>('.padfoot__share button')?.focus(), 0);
    return () => {
      live = false;
    };
  }, [shareOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Teilen (S1/S2): Teilen-Menü mit Text und Dateien, sonst nur Text (Hinweis), ohne Teilen-Menü Zwischenablage.
   *  Hinweis nur, wenn etwas nicht geht. */
  const shareNote = async () => {
    setShareOpen(false);
    if (!isBlock || !curRef.current) return tellHere(FOOT_TEXT.shareNeedNote);
    const p = payload.current ?? (await buildShare());
    if (!p) return tellHere(FOOT_TEXT.shareNeedNote);
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    const done = (to: string) => dispatch({ type: 'noteForward', id: p.id, to, by });
    if (typeof nav.share === 'function') {
      const withFiles = p.files.length > 0 && !!nav.canShare?.({ files: p.files });
      try {
        await nav.share(withFiles ? { title: p.title, text: p.text, files: p.files } : { title: p.title, text: p.text });
        done(FOOT_TEXT.shareTo);
        if (p.files.length && !withFiles) tellHere(FOOT_TEXT.shareNoFiles);
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') tellHere(FOOT_TEXT.shareFailed);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(p.clip);
      done(FOOT_TEXT.shareClip);
      tellHere(p.files.length ? FOOT_TEXT.shareCopiedNoFiles : FOOT_TEXT.shareCopied);
    } catch {
      tellHere(FOOT_TEXT.shareFailed);
    }
  };
  const shareKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button')];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setShareOpen(false);
      toKnob();
    }
  };

  const raise = () => {
    if (!top) dispatch({ type: 'padRaise', id: pad.id });
  };
  const commit = (next: PadPlace) => dispatch({ type: 'padPlace', desk, id: pad.id, place: next });

  // ---------------------------------------------------------------- Ziehen und Größe
  const fit = (r: PadPlace): PadPlace => {
    const w = clamp(r.w, minW, 1);
    const h = clamp(r.h, minH, 1);
    return { x: clamp(r.x, 0, 1 - w), y: clamp(r.y, 0, 1 - h), w, h };
  };
  // gezeigt wird immer mindestens 260 × 200 px und ganz im Desk (z. B. nach kleinerem Fenster)
  // F-207 (M4): ein alter Platz über der Main Stage rückt in der Anzeige daneben (beim Ziehen nicht – dort „hier nicht“)
  // V113 (Enrico: Anfasser „nicht richtig positioniert“): Im Notes & Docs Desk (gekachelt) gilt die Kachel des Baums genau –
  // reicht der Platz nicht für die Mindestgröße, wird das Pad knapp (Überlauf F-228) statt über den Nachbarn zu rutschen;
  // so liegen Pads und die Anfasser in der Lücke immer an derselben Stelle
  const p = tile && !live ? place : live || !stage ? fit(live ?? place) : avoidStage(fit(place), stage);
  /** M4: Pad läge über der Stage? */
  const onStage = (r: PadPlace) => !!stage && overlaps(r, stage);
  const where = PAD_TEXT.where(p.x + p.w / 2, p.y + p.h / 2);
  const gesture = (e: PointerEvent, edge: Edge | null) => {
    if (e.button !== 0) return;
    e.preventDefault();
    raise();
    const sx = e.clientX;
    const sy = e.clientY;
    const start = p;
    let last = start;
    const away = !edge && !tile ? far?.(sx, sy) : null;
    let outside = false;
    const move = (ev: globalThis.PointerEvent) => {
      // A485: über einem anderen Fenster bleibt das Pad hier an seinem Platz, der andere Desk zeigt die Stelle
      outside = !!away?.move(ev);
      if (outside) return setLive(start);
      const dx = (ev.clientX - sx) / box.w;
      const dy = (ev.clientY - sy) / box.h;
      let r = { ...start };
      if (!edge) r = { ...r, x: start.x + dx, y: start.y + dy };
      else {
        if (edge === 'e' || edge === 'se') r.w = Math.max(minW, start.w + dx);
        if (edge === 's' || edge === 'se') r.h = Math.max(minH, start.h + dy);
        if (edge === 'w') {
          const w = Math.max(minW, start.w - dx);
          r = { ...r, x: start.x + start.w - w, w };
        }
        if (edge === 'n') {
          const h = Math.max(minH, start.h - dy);
          r = { ...r, y: start.y + start.h - h, h };
        }
      }
      last = fit(r);
      setLive(last);
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', esc, true);
      document.body.classList.remove('gesture');
      setLive(null);
    };
    // A485: Esc bricht das Ziehen ab wie bei Slots, das Pad bleibt offen und an seinem Platz
    const esc = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault();
      ev.stopPropagation();
      away?.off();
      end();
    };
    const up = () => {
      // A487: antwortet der andere Desk erst nach dem Loslassen, kommt die Absage später
      const missed = (got?: string) => (got === 'none' ? away?.none(headRef.current) : undefined);
      const got = away?.drop(missed);
      end();
      if (outside) return missed(got);
      // M4: über der Stage losgelassen → das Pad springt zurück
      if (onStage(last)) return say(STAGE_TEXT.padNotHere);
      if (last !== start) commit(last);
    };
    document.body.classList.add('gesture');
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', esc, true);
  };

  // ---------------------------------------------------------------- Tastatur (P7)
  const typing = (t: EventTarget) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  const onKey = (e: KeyboardEvent) => {
    // Alt + Pfeil verschieben, Alt + Umschalt + Pfeil Größe
    // V158: hat ein Inhalt (z. B. Karte im Sheet: Alt+↑/↓ stellt um) die Taste schon genommen, tauscht das Pad nicht mit
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.startsWith('Arrow') && !typing(e.target) && !e.defaultPrevented) {
      e.preventDefault();
      e.stopPropagation();
      // V81 (D11): im Dock ändert Alt + Pfeil links/rechts die Breite (das Dock wächst nach links)
      if (dock) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') dock.onWidth(e.key === 'ArrowLeft' ? 1 : -1, e.repeat);
        return;
      }
      // V90 (F1): im Notes & Docs Desk tauscht Alt + Pfeil mit dem Nachbarn, mit Umschalt wandert die Grenze
      if (tile) {
        const dir: PadSide = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : e.key === 'ArrowUp' ? 'top' : 'bottom';
        if (e.shiftKey) tile.onEdge(dir);
        else if (!e.repeat) tile.onSwap(dir);
        return;
      }
      const step = e.repeat ? PAD_STEP_HOLD : PAD_STEP;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      const next = fit(e.shiftKey ? { ...p, w: p.w + dx, h: p.h + dy } : { ...p, x: p.x + dx, y: p.y + dy });
      // M4: nicht über die Stage – beim Verschieben springt das Pad über sie hinweg auf die andere Seite
      if (onStage(next)) {
        if (e.shiftKey || !stage) return say(STAGE_TEXT.padNotHere);
        const jump = fit({ ...next, x: dx > 0 ? stage.x + stage.w : dx < 0 ? stage.x - next.w : next.x, y: dy > 0 ? stage.y + stage.h : dy < 0 ? stage.y - next.h : next.y });
        if (onStage(jump) || jump.x < -1e-6 || jump.y < -1e-6) return say(STAGE_TEXT.padNotHere);
        commit(jump);
        say(PAD_TEXT.moved(PAD_TEXT.where(jump.x + jump.w / 2, jump.y + jump.h / 2)));
        return;
      }
      commit(next);
      say(e.shiftKey ? PAD_TEXT.sized(Math.round(next.w * box.w), Math.round(next.h * box.h)) : PAD_TEXT.moved(PAD_TEXT.where(next.x + next.w / 2, next.y + next.h / 2)));
      return;
    }
    // V87: Alt + Enter = Vollbild an/aus
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === 'Enter' && full) {
      e.preventDefault();
      e.stopPropagation();
      full.toggle();
      return;
    }
    // F-215: Alt + H = Home (fängt auch „ª“ auf dem Mac ab)
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyH') {
      e.preventDefault();
      e.stopPropagation();
      home();
      return;
    }
    // F-215 Schritt 3 (V77): Alt + M = Sprachnotiz, festgestellt (fängt auch „µ“ auf dem Mac ab)
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM') {
      e.preventDefault();
      e.stopPropagation();
      if (dock) say(DOCK_TEXT.noKnob);
      else if (isBlock) voiceStart.current?.();
      else say(VOICE_TEXT.noBlock);
      return;
    }
    // Strg + 1…9: Sheet wählen
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[1-9]$/.test(e.key)) {
      const id = pad.sheets[Number(e.key) - 1];
      if (id) {
        e.preventDefault();
        e.stopPropagation();
        show(id, true);
      }
    }
  };

  const show = (id: string, focus = false) => {
    dispatch({ type: 'padShow', id: pad.id, sheet: id });
    raise();
    if (focus) window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${id}"]`)), 0);
  };
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const n = pad.sheets.length;
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % n;
    else if (e.key === 'ArrowLeft') j = (i - 1 + n) % n;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = n - 1;
    if (j < 0 || e.altKey) return;
    e.preventDefault();
    if (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      dispatch({ type: 'padMoveSheet', id: pad.id, sheet: pad.sheets[i], to: j });
      window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${pad.sheets[i]}"]`)), 0);
      return;
    }
    show(pad.sheets[j], true);
  };

  const addSheet = (kind: NoteViewKind, tpl?: string) => {
    // V140 (F-237): mehrere Eisenhower-Matrizen erlaubt (vorher E3 „genau eine“) – nur die persönliche sammelt ein
    if (pad.sheets.length >= PAD_SHEETS_MAX) return notify(PAD_TEXT.full(PAD_SHEETS_MAX));
    const id = newId();
    dispatch({ type: 'padAddSheet', id: pad.id, kind, sheet: id, ...(tpl ? { tpl } : {}) });
    window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${id}"]`)), 0);
  };
  // V128 (F-231 K12): Stern setzen/entfernen (Meldung am Ort im Pad) und Sheet mit Stern öffnen
  const toggleStar = () => {
    if (!sheet) return;
    const on = !sheet.star;
    dispatch({ type: 'sheetStar', view: sheet.id, on });
    tellHere(on ? STAR_TEXT.set(sheet.name) : STAR_TEXT.unset(sheet.name));
  };
  // V286 (Regel „Sheets wählen, ob sie in „Alle Aufgaben“ stehen“): Meldung am Ort im Pad
  const toggleAll = () => {
    if (!sheet) return;
    const off = !sheet.notAll;
    dispatch({ type: 'sheetNotAll', view: sheet.id, on: off });
    tellHere(off ? ALL_TASKS_TEXT.off(sheet.name) : ALL_TASKS_TEXT.on(sheet.name));
  };
  const openStar = (id: string) => {
    const v = No.viewById(ws, id);
    if (!v) return;
    const there = padWith(ws, id);
    const full = !there && pad.sheets.length >= PAD_SHEETS_MAX;
    dispatch({ type: 'padStarOpen', id: pad.id, sheet: id, ids: [newId()] });
    tellHere(there ? STAR_TEXT.shown(v.name) : full ? STAR_TEXT.full : STAR_TEXT.opened(v.name));
    if (!there && !full) window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${id}"]`)), 0);
  };
  // V111 (Enrico: „In Panels sollte man auch noch unter Sheets eine Entscheidung anlegen können“): freie
  // Entscheidung anlegen und im Pad im Vollbild öffnen (E1-C) – Titel ändert man dort oben
  const addDecision = () => {
    const id = newId();
    dispatch({ type: 'dcAdd', id, ids: Array.from({ length: 5 }, newId), title: PAD_TEXT.newDecisionTitle, at: new Date().toISOString(), names: { criterion: [1, 2, 3].map(DECISION_TEXT.criterion), option: [1, 2].map(DECISION_TEXT.option) } });
    window.setTimeout(() => openWorkPad({ tab: 'decisions', decision: id }), 0);
  };
  const [sheetPick, setSheetPick] = useState('');
  // V321 (F-276): Zähler öffnet den Dialog „Verteilen …“ in der Planzeile
  const [spreadTick, setSpreadTick] = useState(0);
  const [menuStart, setMenuStart] = useState('');
  // V87 (Enrico): × an jedem Reiter bzw. Entf auf dem Reiter schließt genau dieses Sheet
  const closeSheet = (id = sheet?.id) => {
    if (!id) return;
    const i = pad.sheets.indexOf(id);
    const d = sheetDoc(id);
    const name = sheetTitle(ws, id) ?? '';
    // V278 (allgemeine Regel „Gleiche Wirkung, gleiche Behandlung“): Der letzte Reiter schließt das Pad – dann wie
    // „Pad schließen“ mit „Rückgängig“ am alten Platz (vorher nur eine Meldung ohne Rückgängig).
    if (pad.sheets.length <= 1) return closePad();
    dispatch({ type: 'padCloseSheet', id: pad.id, sheet: id });
    say(d || isZenSheet(id) ? PAD_TEXT.docClosed(name) : PAD_TEXT.sheetClosed(name));
    const next = pad.sheets.filter((x) => x !== id)[Math.max(0, i - 1)];
    if (next) window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${next}"]`)), 0);
  };
  /** Fokus nach dem Schließen auf das Rad „New“ (V227; vorher NewPad) – sonst fiele er auf body. */
  // V278 (Regel V274 „nach dem Schließen ist Rückgängig erreichbar“): zuerst „Rückgängig“ am alten Platz des Pads; sonst das
  // Rad „New“ – steckt es in der zugeklappten Kopfleiste (schmales Fenster), klappt sie dafür auf (vorher Fokus ins Leere)
  const focusAway = () =>
    window.setTimeout(() => {
      const undo = document.querySelector<HTMLElement>('.padgone button');
      if (undo) return undo.focus({ preventScroll: true });
      revealFocus(document.querySelector<HTMLElement>('.tb-newwheel'));
    }, 60);
  const closePad = () => {
    const undo = onClosed ? padUndoOf(ws, pad.id) : null;
    dispatch({ type: 'padClose', id: pad.id });
    // V90 (F4): „Rückgängig“ am alten Platz (Meldung am Ort), sonst wie bisher unten
    if (onClosed) onClosed(undo);
    else notify(PAD_TEXT.closed);
    say(PAD_TEXT.closed);
    focusAway();
  };

  const style: CSSProperties = dock ? {} : {
    left: box.gap + p.x * box.w,
    ...(slide ? { marginLeft: -slide.dx, clipPath: slide.clip } : {}),
    top: box.gap + p.y * box.h,
    width: Math.max(0, p.w * box.w - box.gap),
    height: Math.max(0, p.h * box.h - box.gap),
    zIndex: z,
  };
  const titleId = `pad-${pad.id}-t`;
  const toDock = (on: boolean) => {
    const name = sheet?.name ?? TERMS.pad.split(' =')[0];
    dispatch({ type: 'padDock', id: pad.id, on });
    // Meldung nur für Bildschirmleser – man sieht das Pad an seinen neuen Ort wandern (Meldungen am Ort)
    say(on ? DOCK_TEXT.docked(name) : DOCK_TEXT.undocked(name));
    // Fokus folgt dem Pad an seinen neuen Ort
    window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`[data-pad-id="${pad.id}"] .pad__tab.is-on`)), 60);
  };

  // V193 (W8): Dokument aus dem Cockpit, einer Notiz oder der Main Stage auf das Pad ziehen – wird ein Reiter
  const isDocDrag = (e: React.DragEvent) => [...e.dataTransfer.types].includes(DOC_DRAG);
  const docDrop = {
    onDragOver: (e: React.DragEvent) => {
      // V278: hat ein Ziel im Pad (Notiz, Zeile „Dokumente“) das Ziehen genommen, bleibt das Pad still
      if (!isDocDrag(e) || dropTaken(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!docOver) setDocOver(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDocOver(false);
    },
    onDrop: (e: React.DragEvent) => {
      setDocOver(false);
      if (!isDocDrag(e) || dropTaken(e)) return;
      e.preventDefault();
      e.stopPropagation();
      putDoc(e.dataTransfer.getData(DOC_DRAG));
    },
  };
  const putDoc = (id: string) => {
    const d = docById(ws, id);
    if (!d) return tellHere(PAD_TEXT.docMissing);
    const key = docSheet(id);
    if (pad.sheets.includes(key)) return (show(key, true), tellHere(PAD_TEXT.docThere(d.name)));
    if (pad.sheets.length >= PAD_SHEETS_MAX) return tellHere(PAD_TEXT.full(PAD_SHEETS_MAX));
    const other = padWith(ws, key);
    dispatch({ type: 'padTakeSheet', id: pad.id, sheet: key });
    tellHere(other ? PAD_TEXT.docMoved(d.name) : PAD_TEXT.docAdded(d.name));
    window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${key}"]`)), 0);
  };

  return (
    <section
      ref={self}
      className={`pad${dock ? ' pad--docked' : ''}${sheet?.kind === 'block' ? ' pad--notes' : ''}${top ? ' is-top' : ''}${live ? ' is-moving' : ''}${live && onStage(live) ? ' is-nohere' : ''}${curNote ? ' has-note' : ''}${doc ? ' pad--doc' : ''}${zen ? ' pad--zen' : ''}${docOver ? ' is-docover' : ''}`}
      data-docdrop={docOver ? PAD_TEXT.docDrop : undefined}
      {...docDrop}
      data-nohere={live && onStage(live) ? STAGE_TEXT.padHere : undefined}
      style={style}
      role="region"
      aria-label={dock ? DOCK_TEXT.region(sheet?.name ?? other?.name ?? TERMS.pad.split(' =')[0]) : PAD_TEXT.region(sheet?.name ?? other?.name ?? TERMS.pad.split(' =')[0], where)}
      data-pad-id={pad.id}
      onPointerDownCapture={raise}
      onFocusCapture={() => (raise(), setFocusIn(true))}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusIn(false);
      }}
      onKeyDown={onKey}
    >
      <header
        ref={headRef}
        className={`pad__head${headOvf.cls}`}
        title={dock ? DOCK_TEXT.width : tile ? PAD_TEXT.moveTile : PAD_TEXT.move}
        onPointerDown={(e) => {
          if (dock || (e.target as HTMLElement).closest('button, input, [role="tab"], .menu')) return;
          if (tile) return (raise(), tile.onHead(e));
          gesture(e, null);
        }}
        onKeyDown={(e) => {
          // V274 (escLayer.ts): nur ein freies Esc – innen Genommenes (Auswahl, Feld) bleibt dort
          if (escClosesLayer({ key: e.key, defaultPrevented: e.defaultPrevented, canClose: !renaming }) && !(e.target as HTMLElement).closest('.menu__list')) {
            e.preventDefault();
            e.stopPropagation();
            if (dock) dock.onFold();
            else closePad();
          }
        }}
      >
        {/* V244 (Enrico): Schließen-X oben links wie in den Slots – im Dock bleibt rechts „Einklappen“ */}
        {!dock && (
          <button type="button" data-ovf-keep="" className="pad__close" onClick={closePad} title={`${PAD_TEXT.closePad} (Esc im Kopf) – ${PAD_TEXT.closePadHint}`} aria-label={PAD_TEXT.closePad}>
            <Icon name="close" size={14} />
          </button>
        )}
        {/* V302 (Enrico: „keinen Platz, um es mit der Maus zu greifen“ – allgemeine Regel): jedes verschiebbare Fenster hat
            vorn einen festen Griff, den keine Reiter, Knöpfe oder Räder verdecken; er startet immer das Verschieben */}
        {!dock && (
          <span data-ovf-keep="" className="hold pad__hold" aria-hidden="true" title={tile ? PAD_TEXT.moveTile : PAD_TEXT.move}>
            ⠿
          </span>
        )}
        <span data-ovf-keep="" className="pad__iconwrap"><Icon name={dock ? 'dock' : 'pad'} size={14} className="icon pad__icon" /></span>
        <div className={`pad__tabs${tabsOvf.cls}`} role="tablist" aria-label={PAD_TEXT.tabs} ref={tabsRef} data-ovf-min="" data-ovf-keep="" style={{ '--ovf-min': '12em' } as CSSProperties}>
          {pad.sheets.map((id, i) => {
            const dId = sheetDoc(id);
            // A463: ES-zen als Reiter – gleicher Aufbau wie ein Dokument, nur Logo und Texte sind eigene
            const app = isZenSheet(id);
            if (dId || app) {
              const d = dId ? docById(ws, dId) : undefined;
              if (!d && !app) return null;
              const on = id === pad.active;
              const kind = d ? (DOCS_T.kinds[d.kind] ?? d.kind) : '';
              const name = d?.name ?? ZEN_NAME;
              const closeText = d ? PAD_TEXT.closeDocTab(d.name) : ZEN_TEXT.closeTab;
              return (
                <span key={id} className={`pad__tabwrap${on ? ' is-on' : ''}`} role="presentation">
                  <button
                    type="button"
                    role="tab"
                    data-sheet={id}
                    id={`pad-${pad.id}-tab-${id}`}
                    aria-selected={on}
                    aria-controls={`pad-${pad.id}-panel`}
                    aria-label={d ? `${name}, ${kind}` : name}
                    tabIndex={on ? 0 : -1}
                    className={`pad__tab pad__tab--doc${on ? ' is-on' : ''}`}
                    title={`${d ? PAD_TEXT.docTab(name, kind) : ZEN_TEXT.padTab}${i < 9 ? FIXED_TEXT.tabKey(i + 1) : ''}`}
                    onClick={() => show(id)}
                    onPointerDown={(e) => {
                      if (tear && e.button === 0 && e.pointerType !== 'touch') tear.onDrag(e, id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Delete') return (e.preventDefault(), closeSheet(id));
                      if (tear && e.key === 'Enter' && e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) return (e.preventDefault(), tear.onKey(id));
                      onTabKey(e, i);
                    }}
                  >
                    {d ? <DocKindIcon ws={ws} kind={d.kind} size={13} /> : <ZenLogo size={13} />}
                    <span className="pad__tabname">{name}</span>
                  </button>
                  <button type="button" tabIndex={-1} className="pad__tabx" title={closeText} aria-label={closeText} onClick={() => closeSheet(id)}>
                    <Icon name="close" size={10} />
                  </button>
                </span>
              );
            }
            const v = No.viewById(ws, id);
            if (!v) return null;
            const on = id === pad.active;
            if (on && renaming)
              return (
                <input
                  key={id}
                  className="pad__rename"
                  aria-label={PAD_TEXT.renameLabel}
                  defaultValue={v.name}
                  ref={(el) => revealFocus(el)}
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      dispatch({ type: 'padRenameSheet', sheet: id, name: e.currentTarget.value });
                      setRenaming(false);
                      show(id, true);
                    } else if (e.key === 'Escape') {
                      e.stopPropagation();
                      setRenaming(false);
                      show(id, true);
                    }
                  }}
                  onBlur={(e) => {
                    dispatch({ type: 'padRenameSheet', sheet: id, name: e.currentTarget.value });
                    setRenaming(false);
                  }}
                />
              );
            return (
              <span key={id} className={`pad__tabwrap${on ? ' is-on' : ''}`} role="presentation">
              <button
                type="button"
                role="tab"
                data-sheet={id}
                id={`pad-${pad.id}-tab-${id}`}
                aria-selected={on}
                aria-controls={`pad-${pad.id}-panel`}
                tabIndex={on ? 0 : -1}
                className={`pad__tab${on ? ' is-on' : ''}`}
                title={`${In.isInbox(id) ? INBOX_TEXT.tabTitle(In.inboxCount(ws)) + ' ' : ''}${v.name}${i < 9 ? FIXED_TEXT.tabKey(i + 1) : ''}${FIXED_TEXT.padTabMove}${tear ? FIXED_TEXT.padTabTear : ''}`}
                onClick={() => show(id)}
                onDoubleClick={() => setRenaming(true)}
                onPointerDown={(e) => {
                  if (tear && e.button === 0 && e.pointerType !== 'touch') tear.onDrag(e, id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Delete') return (e.preventDefault(), closeSheet(id));
                  // V162: Umschalt+Enter = Reiter als eigenes Pad (Tastatur-Weg zum Herausziehen)
                  if (tear && e.key === 'Enter' && e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) return (e.preventDefault(), tear.onKey(id));
                  onTabKey(e, i);
                }}
              >
                {/* V189 (F-249, W22): Sheet eines Projekts trägt das Projektlogo */}
                {(() => {
                  const pid = sheetProject(v);
                  const pj = pid ? (ws.projects ?? []).find((x) => x.id === pid) : undefined;
                  return pj ? <ProjectLogo p={pj} size={13} /> : <Icon name={In.isInbox(id) ? 'inbox' : KIND_ICON[v.kind]} size={13} />;
                })()}
                <span className="pad__tabname">{v.name}</span>
                {/* V141 (K14 I6): offene Einträge im Eingang am Reiter */}
                {In.isInbox(id) && In.inboxCount(ws) > 0 && (
                  <span className="pad__tabcount" title={INBOX_TEXT.countHint}>
                    {In.inboxCount(ws)}
                    <span className="sr-only">, {INBOX_TEXT.count(In.inboxCount(ws))}</span>
                  </span>
                )}
                {/* V128 (F-231 K12): Stern am Reiter */}
                {v.star && (
                  <span className="pad__tabstar" title={STAR_TEXT.mark}>
                    <Icon name="star" size={10} />
                    <span className="sr-only">, {STAR_TEXT.mark}</span>
                  </span>
                )}
              </button>
              <button type="button" tabIndex={-1} className="pad__tabx" title={PAD_TEXT.closeSheetTab(v.name)} aria-label={PAD_TEXT.closeSheetTab(v.name)} onClick={() => closeSheet(id)}>
                <Icon name="close" size={10} />
              </button>
              </span>
            );
          })}
          {tabsOvf.knob}
          {/* V171 (Enrico 19:57): „+“ neben den Reitern wie im Browser – legt ein leeres Sheet an, das dann die Auswahl
              „Art · Vorhandenes“ zeigt (F-241); im Dock nicht */}
          {!dock && (
            <button
              type="button"
              data-ovf-keep=""
              className="tabs__add pad__newtab"
              onClick={() => addSheet('block')}
              disabled={pad.sheets.length >= PAD_SHEETS_MAX}
              title={PAD_TEXT.newTabHint(PAD_SHEETS_MAX)}
              aria-label={PAD_TEXT.newTab}
            >
              +
            </button>
          )}
        </div>
        {dock ? (
          <OpacityInline value={display.dockOpacity} onChange={setDockOpacity} label={PAD_TEXT.opacityDock} hint={PAD_TEXT.opacityDockHint} />
        ) : (
          <OpacityInline value={display.padOpacity} onChange={setPadOpacity} />
        )}
        <span id={titleId} className="sr-only">
          {sheet?.name}
        </span>
        <Menu
          className="pad__menu"
          icon={<span className="pad__add" title={explain(TERMS.sheet)}>{PAD_TEXT.addSheet}</span>}
          label={`${PAD_TEXT.addSheetLabel} – ${explain(TERMS.sheet)}`}
          control={(toggle) => (
            // V111 (Enrico): Auswahl-Rad – „+ Sheet“ zuerst (Klick öffnet das Menü wie bisher), dann die Arten
            <ModeWheel
              className="pad__sheetwheel"
              label={PAD_TEXT.addSheetWheel}
              value={sheetPick}
              onChange={setSheetPick}
              options={[
                { id: '', name: PAD_TEXT.addSheet, hint: `${explain(TERMS.sheet)} – ${PAD_TEXT.addSheetMenuHint}` },
                // kurze Namen im Kopf, damit das Rad die Reiter nicht verdrängt; V113 (F-228 Rest): in der schwebenden
                // Leiste (Kopf läuft über) ist Platz – dort stehen die vollen Namen
                ...KINDS.map((k) => ({ id: k, name: headOvf.open ? No.VIEW_BASE[k] : PAD_TEXT.addSheetShort[k], icon: KIND_ICON[k], hint: PAD_TEXT.addSheetKindHint(No.VIEW_BASE[k]) })),
                { id: 'decision', name: PAD_TEXT.addDecisionShort, icon: 'sliders' as const, hint: PAD_TEXT.addDecisionHint },
              ]}
              onPress={(id) => {
                if (!id) return (setMenuStart(''), toggle());
                if (id === 'decision') return addDecision();
                if (id === 'kanban') return (setMenuStart('kanban'), toggle());
                addSheet(id as NoteViewKind);
              }}
            />
          )}
        >
          {(close) => (
            // V88 (BL2): Kanban fragt „Leer · Vorlage …“
            <MenuPages start={menuStart}>
              {(page, go) =>
                page === 'kanban' ? (
                  <TemplatePick ws={ws} onBack={() => go('')} onPick={(tpl) => (close(), addSheet('kanban', tpl))} />
                ) : page === 'star' ? (
                  // V128 (F-231 K12): Sheets mit Stern öffnen – wie Trello „Markierte Boards“
                  <>
                    <Item icon="back" onClick={() => go('')}>{BOARD_TPL_TEXT.back}</Item>
                    {starredViews(ws, pad.sheets).map((v) => (
                      <Item key={v.id} icon={KIND_ICON[v.kind]} hint={No.VIEW_BASE[v.kind]} onClick={() => (close(), openStar(v.id))}>
                        {v.name}
                      </Item>
                    ))}
                  </>
                ) : (
                  KINDS.map((k) => (
                    <Item
                      key={k}
                      icon={KIND_ICON[k]}
                      disabled={pad.sheets.length >= PAD_SHEETS_MAX}
                      title={pad.sheets.length >= PAD_SHEETS_MAX ? PAD_TEXT.full(PAD_SHEETS_MAX) : undefined}
                      onClick={() => {
                        if (k === 'kanban') return go('kanban');
                        close();
                        addSheet(k);
                      }}
                    >
                      {k === 'kanban' ? `${No.VIEW_BASE[k]} …` : No.VIEW_BASE[k]}
                    </Item>
                  )).concat(
                    <Item key="decision" icon="sliders" hint={PAD_TEXT.addDecisionHint} onClick={() => (close(), addDecision())}>
                      {PAD_TEXT.addDecision}
                    </Item>,
                    // V128 (F-231 K12): „Mit Stern …“ – ohne Sterne erklärt der Eintrag, wo man einen setzt
                    <Item key="star" icon="star" disabled={!starredViews(ws, pad.sheets).length} title={starredViews(ws, pad.sheets).length ? undefined : STAR_TEXT.none} hint={STAR_TEXT.openHint} onClick={() => go('star')}>
                      {STAR_TEXT.open}
                    </Item>,
                  )
                )
              }
            </MenuPages>
          )}
        </Menu>
        {/* A476 (Enrico 05:46): Stage steht einzeln, „⋮“ und Vollbild bilden eine Knopfleiste */}
        {stageBtn && (
          <button
            type="button"
            className={`pad__close pad__stage${stageBtn.on ? ' is-on' : ''}`}
            aria-pressed={stageBtn.on}
            onClick={(e) => stageBtn.toggle(e.currentTarget)}
            title={`${stageBtn.on ? PAD_STAGE_TEXT.off((sheet?.name ?? other?.name ?? TERMS.pad.split(' =')[0])) : PAD_STAGE_TEXT.on((sheet?.name ?? other?.name ?? TERMS.pad.split(' =')[0]))}\n${TERMS.mainStage}`}
            aria-label={PAD_STAGE_TEXT.label((sheet?.name ?? other?.name ?? TERMS.pad.split(' =')[0]), stageBtn.on)}
          >
            <Icon name="spotlight" size={14} />
          </button>
        )}
        <Menu className="pad__menu pad__more" icon={<Icon name="more" size={16} />} label={PAD_TEXT.options}>
          {(close) => (
            <MenuPages>
              {(page, go) => page === 'place' && plan ? plan(close, () => go('')) : (page.startsWith('toDesk') || page.startsWith('toSheet')) && moves ? (
                <DeskMoves page={page} root={page.startsWith('toSheet') ? 'toSheet' : 'toDesk'} go={go} close={close} head={page.startsWith('toSheet') ? DESK_DRAG_TEXT.sheetHead(sheetTitle(ws, pad.active) ?? 'Sheet') : DESK_DRAG_TEXT.padHead(padTitle(ws, pad))} places={moves(page.startsWith('toSheet') ? pad.active : undefined)} />
              ) : page === 'space' && sheet ? (
                <SpacePage ws={ws} kind="sheet" id={sheet.id} what={sheet.name} dispatch={dispatch} go={go} say={say} />
              ) : (
            <>
              {zen && (
                <Item icon="layouts" hint={ZEN_TEXT.toFloatHint} onClick={() => (close(), window.dispatchEvent(new CustomEvent(ZEN_FLOAT_EVENT, { detail: pad.id })))}>
                  {ZEN_TEXT.toFloat}
                </Item>
              )}
              <Item
                icon="rename"
                disabled={!sheet}
                onClick={() => {
                  close();
                  setRenaming(true);
                }}
              >
                {PAD_TEXT.rename}
              </Item>
              {/* V128 (F-231 K12): Stern wie Trello „Board markieren“ */}
              <Item icon="star" checked={!!sheet?.star} disabled={!sheet} hint={STAR_TEXT.menuHint} onClick={() => (close(), toggleStar())}>
                {STAR_TEXT.menu}
              </Item>
              {/* V286: nur Aufgaben-Sheets – Prüfliste u. Ä. aus „Alle Aufgaben“ heraushalten */}
              {sheet && isTaskSheet(sheet) && (
                <Item icon="todo" checked={!sheet.notAll} hint={ALL_TASKS_TEXT.menuHint} onClick={() => (close(), toggleAll())}>
                  {ALL_TASKS_TEXT.menu}
                </Item>
              )}
              {/* V321 (F-276, Doc V320 F1): To-do-Liste und Kanban – offene Aufgaben auf Tage (und Personen) verteilen */}
              {sheet && (sheet.kind === 'todo' || sheet.kind === 'kanban') && (
                <Item icon="calendarView" hint={SPREAD_TEXT.menuHint} onClick={() => (close(), setSpreadTick((n) => n + 1))}>
                  {SPREAD_TEXT.menu}
                </Item>
              )}
              {/* V288 (F-272, Vorschlag Claude): die Recherche eines Sheets als ein Dokument ausarbeiten – je Notiz ein Kapitel */}
              {/* V289: Zähler nur über aktive Spalten – ein Board mit nur archivierten Karten bleibt ausgegraut */}
              {sheet && (
                <Item
                  icon="catEditor"
                  disabled={!No.activeIdsIn(sheet).length}
                  title={No.activeIdsIn(sheet).length ? undefined : NT_TEXT.fromSheetEmpty}
                  hint={isTaskSheet(sheet) ? NT_TEXT.fromTasksHint : NT_TEXT.fromSheetHint}
                  onClick={() => (close(), window.dispatchEvent(new CustomEvent<DocNewRequest>(DOC_NEW_EVENT, { detail: { kind: 'sheet', sheet: sheet.id } })))}
                >
                  {NT_TEXT.fromSheet}
                </Item>
              )}
              {/* V289 (F-272, Vorschlag Claude): Aufgaben-Sheets – dasselbe ohne erledigte Aufgaben (z. B. als offene Liste zum Weitergeben) */}
              {sheet && isTaskSheet(sheet) && (
                <Item
                  icon="todo"
                  disabled={!openTasks}
                  title={openTasks ? undefined : NT_TEXT.fromSheetNoOpen}
                  hint={NT_TEXT.fromSheetOpenHint}
                  onClick={() => (close(), window.dispatchEvent(new CustomEvent<DocNewRequest>(DOC_NEW_EVENT, { detail: { kind: 'sheet', sheet: sheet.id, openOnly: true } })))}
                >
                  {NT_TEXT.fromSheetOpen}
                </Item>
              )}
              <Item icon="close" hint={PAD_TEXT.closeSheetHint} disabled={!sheet} onClick={() => (close(), closeSheet())}>
                {PAD_TEXT.closeSheet}
              </Item>
              {/* V87 (L2): Board-Regel „Abnahme nötig“ für Kanban und To-do */}
              {(sheet?.kind === 'kanban' || sheet?.kind === 'todo') && (
                <Item icon="show" checked={!!sheet.review} hint={KANBAN_TEXT.reviewSettingHint} onClick={() => (close(), dispatch({ type: 'sheetReview', view: sheet.id, on: !sheet.review }))}>
                  {KANBAN_TEXT.reviewSetting}
                </Item>
              )}
              {/* V121 (F-231 K1/K3): Archiv des Boards */}
              {sheet?.kind === 'kanban' && (
                <Item icon="archive" hint={KANBAN_MORE_TEXT.archiveBtnHint} onClick={() => (close(), window.dispatchEvent(new CustomEvent('esource:kanbanarchive', { detail: sheet.id })))}>
                  {KANBAN_MORE_TEXT.archiveBtn(archiveCount(ws, sheet.id))} …
                </Item>
              )}
              {/* V122 (F-231 K4): Tags des Boards – wie „Archiv …“ */}
              {sheet?.kind === 'kanban' && (
                <Item icon="tag" hint={TAG_TEXT.manageHint} onClick={() => (close(), window.dispatchEvent(new CustomEvent('esource:kanbantags', { detail: sheet.id })))}>
                  {TAG_TEXT.manage(boardTags(ws, sheet.id).filter((t) => t.count).length)} …
                </Item>
              )}
              {/* V129 (F-231 K10a): Automatisierung – Regeln dieses Boards (dieselbe Liste wie im Cockpit „Regeln“) */}
              {sheet?.kind === 'kanban' && (
                <Item icon="rules" hint={KIT_TEXT.menuHint} onClick={() => (close(), window.dispatchEvent(new CustomEvent('esource:kanbanrules', { detail: sheet.id })))}>
                  {KIT_TEXT.menu} …
                </Item>
              )}
              {/* V88 (BL3): Spalten dieses Boards als Vorlage merken */}
              {sheet?.kind === 'kanban' && (
                <Item icon="layouts" hint={BOARD_TPL_TEXT.saveAsHint} onClick={() => (close(), setTplSave(true))}>
                  {BOARD_TPL_TEXT.saveAs}
                </Item>
              )}
              {/* V265 (F-116 FS1): eigener Space des Sheets – wie „Space: …“ im ⋮ der Portale */}
              {sheet && ws.spheres.length > 0 && <SpaceItem ws={ws} kind="sheet" id={sheet.id} go={go} />}
              {/* V81 (D5/D6): ins Dock bzw. heraus an den letzten Platz */}
              <Item icon="dock" hint={dock ? DOCK_TEXT.undockHint : DOCK_TEXT.toDockHint} onClick={() => (close(), toDock(!dock))}>
                {dock ? DOCK_TEXT.undock : DOCK_TEXT.toDock}
              </Item>
              {toNotes && !dock && (
                <Item icon="note" hint={PAD_TEXT.toNotesHint} onClick={() => (close(), toNotes())}>
                  {PAD_TEXT.toNotes}
                </Item>
              )}
              {!dock && (
                <Item icon="slot" disabled={!plan} hint={plan ? (tile ? PLAN_TEXT.notesMoveHint : PLAN_TEXT.padMoveHint) : undefined} title={plan ? undefined : PAD_TEXT.menuPlaceNotes} onClick={() => go('place')}>
                  {PAD_TEXT.menuPlace}
                </Item>
              )}
              {fix && !dock && (
                <Item icon="pin" checked={fix.on} hint={fix.on ? PAD_TEXT.fixOnHint : PAD_TEXT.fixOffHint} onClick={() => (close(), fix.toggle())}>
                  {PAD_TEXT.fix}
                </Item>
              )}
              {!dock && moves && !!moves().length && (
                <Item icon="desk" hint={DESK_DRAG_TEXT.padMoveHint} onClick={() => go('toDesk')}>
                  {DESK_DRAG_TEXT.padMove}
                </Item>
              )}
              {!dock && moves && !!moves(pad.active).length && (
                <Item icon="move" hint={DESK_DRAG_TEXT.sheetMoveHint} onClick={() => go('toSheet')}>
                  {DESK_DRAG_TEXT.sheetMove}
                </Item>
              )}
              <Item icon="close" hint={PAD_TEXT.closePadHint} onClick={() => (close(), closePad())}>
                {PAD_TEXT.closePad}
              </Item>
              {/* V77: Sprachnotiz je Gerät – ab Werk aus, nur lokal */}
              <Item icon="mic" checked={display.voice} hint={VOICE_TEXT.settingHint} onClick={() => setVoice(!display.voice)}>
                {VOICE_TEXT.setting}
              </Item>
              {dock ? (
                <OpacitySlider label={PAD_TEXT.opacityDock} hint={PAD_TEXT.opacityDockHint} value={display.dockOpacity} onChange={setDockOpacity} />
              ) : (
                <OpacitySlider label={PAD_TEXT.opacityPads} hint={PAD_TEXT.opacityHint} value={display.padOpacity} onChange={setPadOpacity} />
              )}
              {/* V75 (F-215 A2): Steuerknopf über der Bildschirmtastatur – je Gerät */}
              <OpacitySlider label={PAD_TEXT.knobOpacity} hint={PAD_TEXT.knobOpacityHint} value={display.knobOpacity} min={KNOB_OP_MIN} onChange={setKnobOpacity} />
              <OpacitySlider label={PAD_TEXT.knobX} hint={PAD_TEXT.knobXHint} value={display.knobX} min={0} step={1} valueText={PAD_TEXT.knobXValue} onChange={setKnobX} />
              {/* F-221 (FB4): Feedback am Ort */}
              <Item icon="feedback" title={FEEDBACK_TEXT.menuHint} onClick={() => (askFeedback(), close())}>{FEEDBACK_TEXT.menuItem}</Item>
            </>
              )}
            </MenuPages>
          )}
        </Menu>
        {full && (
          <button
            type="button"
            className="pad__close pad__full"
            aria-pressed={full.on}
            onClick={full.toggle}
            title={full.on ? PAD_TEXT.fullOff : PAD_TEXT.fullOn}
            aria-label={full.on ? PAD_TEXT.fullOff : PAD_TEXT.fullOn}
          >
            <Icon name={full.on ? 'minimize' : 'maximize'} size={14} />
          </button>
        )}
        {/* V131 (Enrico: „der Schalter verspringt, weil neben dem X der Maximieren-Knopf auftaucht“): „»“ steht direkt
            vor ✕ – rechts von ihm ist aufgeklappt wie zugeklappt nur ✕, so bleibt er unter dem Zeiger */}
        {headOvf.knob}
        {dock && (
          <button type="button" data-ovf-keep="" className="pad__close" onClick={dock.onFold} title={DOCK_TEXT.foldTitle} aria-label={DOCK_TEXT.fold}>
            <Icon name="dockFold" size={14} />
          </button>
        )}
      </header>
      {tplSave && sheet?.kind === 'kanban' && (
        <SaveTemplateBar
          ws={ws}
          dispatch={dispatch}
          sheetId={sheet.id}
          say={say}
          onClose={() => {
            setTplSave(false);
            window.setTimeout(() => focusShown(tabsRef.current?.querySelector<HTMLElement>(`[data-sheet="${sheet.id}"]`)), 0);
          }}
        />
      )}
      <div
        className={`pad__body${sheet && sheet.kind !== 'block' && sheetEmpty ? ' is-empty' : ''}`}
        role="tabpanel" id={`pad-${pad.id}-panel`} aria-labelledby={sheet ? `pad-${pad.id}-tab-${sheet.id}` : other ? `pad-${pad.id}-tab-${pad.active}` : titleId}>
        {/* V168: ES-Zeichen nur in der freien Fläche des leeren Sheets */}
        {/* V171 (F-241): mit der Leiste „Art · Vorlage · Vorhandenes“ (Option B), nicht im Dock und nicht im Eingang */}
        {/* V190 (Enrico 11:37, global): ES-Zeichen groß in der Mitte, solange das Sheet keine Einträge hat – leere Felder
            oder Spalten zählen nicht; mit dem ersten Eintrag verschwindet es. Die Leiste „Art · Vorhandenes“ bleibt in der freien Fläche. */}
        {sheet && sheetEmpty && sheet.kind !== 'block' && <FreeMark key={`m-${sheet.id}`} />}
        {sheet && sheetEmpty && sheet.kind !== 'block' && !dock && !In.isInbox(sheet.id) && (
          // V194: eigener Schlüssel – `sheet.id` trägt schon das Sheet daneben (React-Warnung „same key“)
          <FreeArea key={`a-${sheet.id}`} mark={false}>
            <EmptyPick ws={ws} dispatch={dispatch} padId={pad.id} sheetId={sheet.id} say={say} />
          </FreeArea>
        )}
        {/* V321 (F-276): Planzeile über Liste bzw. Board und Dialog „Verteilen …“ */}
        {sheet && !doc && !activeDoc && (sheet.kind === 'todo' || sheet.kind === 'kanban') && (
          <PlanBar key={`plan-${sheet.id}`} ws={ws} dispatch={dispatch} view={sheet} say={say} openTick={spreadTick} />
        )}
        {zen ? (
          <ZenFrame className="pad__zen" />
        ) : doc ? (
          <DocView key={doc.id} doc={doc} dispatch={dispatch} by={ws.profile?.name || undefined} />
        ) : activeDoc ? (
          <p className="win__placeholder win__placeholder--small">{PAD_TEXT.docMissing}</p>
        ) : !sheet ? (
          <p className="win__placeholder win__placeholder--small">{NOTE_TEXT.missingView}</p>
        ) : sheet.kind === 'block' ? (
          <NoteBlock ws={ws} dispatch={dispatch} padId={pad.id} sheetId={sheet.id} picked={picked[sheet.id]} onPick={(n) => onPick(sheet.id, n)} say={say} cmd={cmd} emptyPick={!dock} />
        ) : sheet.kind === 'todo' ? (
          <TodoSheet key={sheet.id} ws={ws} dispatch={dispatch} desk={pad.desk} sheetId={sheet.id} say={say} cmd={cmd} />
        ) : sheet.kind === 'kanban' ? (
          <KanbanSheet key={sheet.id} ws={ws} dispatch={dispatch} desk={pad.desk} sheetId={sheet.id} say={say} cmd={cmd} />
        ) : sheet.kind === 'eisenhower' ? (
          <MatrixSheet key={sheet.id} ws={ws} dispatch={dispatch} desk={pad.desk} sheetId={sheet.id} say={say} cmd={cmd} />
        ) : (
          <div className="pad__soon">
            <p className="win__placeholder">
              <Icon name={KIND_ICON[sheet.kind]} size={22} /> {sheet.name}
            </p>
            <p className="win__hint">{PAD_TEXT.soon(No.VIEW_BASE[sheet.kind], No.countIn(ws, sheet))}</p>
          </div>
        )}
      </div>
      {recentOpen && (
        <div
          className="padfoot__recent"
          role="menu"
          aria-label={FOOT_TEXT.recentList}
          title={FOOT_TEXT.recentHint}
          onKeyDown={recentKey}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setRecentOpen(false);
          }}
        >
          <p className="padfoot__recenthead" aria-hidden="true">
            <Icon name="recent" size={13} /> {FOOT_TEXT.recentList}
          </p>
          {recent.length ? (
            recent.map((r) => (
              <button key={`${r.kind}:${r.id}`} type="button" role="menuitem" className="padfoot__recentitem" onClick={() => openRecent(r)}>
                <Icon name={r.kind === 'sheet' ? KIND_ICON[No.viewById(ws, r.id)?.kind ?? 'block'] : 'note'} size={14} />
                <span>{recentText(r)}</span>
              </button>
            ))
          ) : (
            <button type="button" role="menuitem" className="padfoot__recentitem is-empty" onClick={() => (setRecentOpen(false), toKnob())}>
              {FOOT_TEXT.recentNone}
            </button>
          )}
        </div>
      )}
      {shareOpen && (
        <div
          className="padfoot__recent padfoot__share"
          role="menu"
          aria-label={FOOT_TEXT.shareList}
          title={FOOT_TEXT.shareListHint}
          onKeyDown={shareKey}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setShareOpen(false);
          }}
        >
          <p className="padfoot__recenthead" aria-hidden="true">
            <Icon name="share" size={13} /> {FOOT_TEXT.shareList}
          </p>
          {coarse && (
            <button type="button" role="menuitem" className="padfoot__recentitem" onClick={() => (setShareOpen(false), camRef.current?.click())}>
              <Icon name="image" size={14} />
              <span>{FOOT_TEXT.photo}</span>
            </button>
          )}
          <button type="button" role="menuitem" className="padfoot__recentitem" onClick={() => (setShareOpen(false), fileRef.current?.click())}>
            <Icon name="image" size={14} />
            <span>{FOOT_TEXT.pickPic}</span>
          </button>
          {/* V143 (F-238 S2): Handschrift – an die offene Notiz, sonst neue Notiz im Eingang */}
          <button
            type="button"
            role="menuitem"
            className="padfoot__recentitem"
            title={editor() && curNote ? INK_TEXT.attachHint : INK_TEXT.openHint}
            onClick={() => (setShareOpen(false), openInk(editor() && curNote ? { note: curNote } : {}))}
          >
            <Icon name="pen" size={14} />
            <span>{INK_TEXT.parkInk}</span>
          </button>
          <button type="button" role="menuitem" className="padfoot__recentitem" onClick={() => void shareNote()}>
            <Icon name="share" size={14} />
            <span>{FOOT_TEXT.shareNote}</span>
          </button>
        </div>
      )}
      <input ref={camRef} type="file" accept={withHeic('image/*')} capture="environment" hidden tabIndex={-1} onChange={onFiles} />
      <input ref={fileRef} type="file" accept={withHeic('image/*')} multiple hidden tabIndex={-1} onChange={onFiles} />
      {hint && (
        <p className="padfoot__hint" role="status">
          {hint}
        </p>
      )}
      {!dock && !zen && <PadFooter items={footItems} onHome={home} say={say} onSwipe={swipe} swipeLabel={swipeLabel} voice={voice} knob={{ bottom: focusIn ? kbBottom : null, opacity: display.knobOpacity, x: display.knobX, onX: setKnobX }} />}
      {!dock && (tile ? tile.grips : (['n', 's', 'e', 'w', 'se'] as Edge[])).map((edge) => (
        <div
          key={edge}
          className={`pad__grip pad__grip--${edge}${tile ? ' is-border' : ''}`}
          aria-hidden="true"
          title={tile ? PAD_TEXT.border : PAD_TEXT.resize}
          onPointerDown={(e) => (tile ? (e.button === 0 && tile.onGrip(e, edge)) : gesture(e, edge))}
        />
      ))}
    </section>
  );
}

// ---------------------------------------------------------------- Deckkraft (V67, Wunsch Enrico)

/** Schieberegler für die Deckkraft – als Eintrag in einem Menü (Pfeiltasten bleiben beim Regler). */
export function OpacitySlider(props: { label: string; hint: string; value: number; onChange: (v: number) => void; min?: number; step?: number; valueText?: (v: number) => string }) {
  const vt = props.valueText ?? PAD_TEXT.opacityValue;
  const id = `op-${props.label.replace(/\W+/g, '')}`;
  return (
    <li role="none" className="menu__range">
      <label htmlFor={id}>{props.label}</label>
      <span className="menu__range-row">
        <input
          id={id}
          type="range"
          min={props.min ?? OPACITY_MIN}
          max={100}
          step={props.step ?? OPACITY_STEP}
          value={props.value}
          aria-valuetext={vt(props.value)}
          aria-describedby={`${id}-d`}
          onChange={(e) => props.onChange(Number(e.target.value))}
        />
        <output htmlFor={id}>{vt(props.value)}</output>
      </span>
      <span id={`${id}-d`} className="menu__range-hint">
        {props.hint}
      </span>
    </li>
  );
}

/** V68 (Wunsch Enrico): Regler direkt im Pad-Kopf – sichtbar ohne Menü; in schmalen Pads nur im ⋮. */
export function OpacityInline(props: { value: number; onChange: (v: number) => void; label?: string; hint?: string }) {
  return (
    <label className="pad__op" title={`${props.label ?? PAD_TEXT.opacityPads}: ${PAD_TEXT.opacityValue(props.value)} – ${props.hint ?? PAD_TEXT.opacityHintShort}`}>
      <Icon name="contrast" size={13} />
      <input
        type="range"
        min={OPACITY_MIN}
        max={100}
        step={OPACITY_STEP}
        value={props.value}
        aria-label={props.label ?? PAD_TEXT.opacityPads}
        aria-valuetext={PAD_TEXT.opacityValue(props.value)}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

// ---------------------------------------------------------------- Notizblock: Liste + geöffnete Note

export function NoteBlock(props: {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  padId: string;
  sheetId: string;
  picked?: string;
  onPick: (note: string | null) => void;
  say: (text: string) => void;
  cmd?: Cmd | null;
  /** F-241 (V171): leerer Notizblock im Pad zeigt die Leiste „Art · Vorhandenes“ (im Portal nicht, L7) */
  emptyPick?: boolean;
}) {
  const { ws, dispatch, padId, sheetId, onPick } = props;
  const v = No.viewById(ws, sheetId)!;
  const notes = No.idsIn(v)
    .map((id) => No.noteById(ws, id))
    .filter((n): n is NonNullable<typeof n> => !!n);
  const open = props.picked && notes.some((n) => n.id === props.picked) ? props.picked : undefined;
  // V78 (F-215 Schritt 4): Suche im Notizblock – Feld über der Liste, filtert nach Titel, Text, Tags
  const [find, setFind] = useState<string | null>(null);
  const findRef = useRef<HTMLInputElement>(null);
  const shownNotes = find ? notes.filter((n) => No.noteMatches(No.shownNote(n), find)) : notes;
  // V302 (Vorschlag V301, wie die Notiz-Bibliothek): Projekt je Zeile – nur, wo es unterscheidet (stehen alle Notizen
  // des Sheets im selben Projekt oder alle ohne, sagt die Angabe nichts und entfällt)
  const projNames = new Map(notes.map((n) => [n.id, Pj.projectById(ws, n.project)?.name ?? '']));
  const projShown = new Set(projNames.values()).size > 1;
  const closeFind = (toKnob = false) => {
    setFind(null);
    window.setTimeout(() => {
      const knob = sideRef.current?.closest('.pad')?.querySelector<HTMLElement>('.padfoot__home');
      (toKnob ? knob : listRef.current?.querySelector<HTMLElement>('button') ?? knob)?.focus({ preventScroll: true });
    }, 0);
  };
  const findKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return closeFind(true);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      return listRef.current?.querySelector<HTMLElement>('button')?.focus();
    }
    if (e.key === 'Enter' && shownNotes[0]) {
      e.preventDefault();
      pick(shownNotes[0].id);
    }
  };
  const listRef = useRef<HTMLUListElement>(null);
  // V284 (Leitsatz „gleicher Aufbau“): Taste V verschiebt einen Eintrag wie in To-do, Kanban und Matrix in ein anderes Sheet
  const [moving, setMoving] = useState<string | null>(null);
  // Stelle des eben verschobenen Eintrags – dort steht die Meldung mit „Rückgängig“ (Meldungen am Ort)
  const [movedAt, setMovedAt] = useState<number | null>(null);
  const itemKey = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if ((e.key === 'v' || e.key === 'V') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      setMoving(id);
    }
  };
  const reminders = useReminders(notes, { sound: switchOf(ws, 'remindSound') === 'on', system: switchOf(ws, 'remindSystem') === 'on' });
  // V68: Meldungen im Notizblock selbst (in der Note bzw. oben in der Liste), nicht unten am Rand
  const [msg, setMsg] = useState<Notice | null>(null);
  const timer = useNoticeTimer();
  const notice = (m: Notice) => {
    timer.stop();
    setMsg(m);
    // V79 (Wunsch Enrico): alle Meldungen im Notizblock höchstens 2 Sekunden
    timer.arm(() => setMsg(null), 1, m.ms);
  };
  const runUndo = msg?.undo ? () => (setMsg(null), msg.undo!()) : undefined;
  const shown = msg ? { ...msg, ...(runUndo ? { undo: runUndo } : {}) } : null;
  useEffect(() => {
    if (!msg) setMovedAt(null);
  }, [msg]);
  const msgLine = (s: Notice, cls: string) => (
    <p className={cls} role="status">
      {s.text}
      {s.undo && (
        <button type="button" className="note__undo" onClick={(e) => (focusAfterUndo(e.currentTarget.closest('.nblock'), s), s.undo!())}>
          {PAUSE_TEXT.undo}
        </button>
      )}
    </p>
  );
  // Note verschwunden (gelöscht, verschoben) → Auswahl lösen
  useEffect(() => {
    if (props.picked && !open) onPick(null);
  }, [props.picked, open]); // eslint-disable-line react-hooks/exhaustive-deps

  // V141 (K14 I3): `knob` = vom Knopf im Pad (Dock-Notiz) – die Notiz liegt zusätzlich im Eingang
  const add = (knob = false) => {
    leave();
    const id = newId();
    freshNotes.add(id); // V75 (T5): neue Note – Tastatur darf sofort aufgehen
    dispatch({ type: 'padNote', id: padId, sheet: sheetId, note: id, by: ws.profile?.name || undefined, ...(knob ? { inbox: true } : {}) });
    // F-206 Schritt 6 (V93, Q2 a): im Source Desk mit der Seite im aktiven Portal verknüpft – abwählbar über × am Chip
    const page = document.querySelector('.padlayer.is-notes') ? null : NS.activePage(ws);
    if (page) {
      dispatch({ type: 'noteLink', id, url: page.url, title: page.title, sid: newId(), by: ws.profile?.name || undefined });
      props.say(NS.SOURCE_LINK_TEXT.autoLinked(page.title));
    }
    onPick(id);
  };
  // F-213 (S8): beim Wechsel bleibt ein Entwurf still erhalten; nur eine leere neue Note fällt weg
  const leave = () => {
    const cur = open ? No.noteById(ws, open) : undefined;
    if (cur && No.isEmptyDraft(ws, cur)) dispatch({ type: 'noteDiscard', id: cur.id });
  };
  const pick = (id: string) => {
    if (id !== open) leave();
    onPick(id);
  };
  const back = () => {
    const was = open;
    leave();
    onPick(null);
    // V282 (Regel „Fokus-Ersatz nur, wenn das Ziel fehlt“): Ersatz per ?? hinter focus() lief immer weiter zum Ersatz,
    // weil focus() nichts zurückgibt – der Fokus sprang auf den ersten Eintrag statt auf die eben geschlossene Notiz
    window.setTimeout(() => (listRef.current?.querySelector<HTMLElement>(`[data-note="${was}"]`) ?? listRef.current?.querySelector<HTMLElement>('button'))?.focus(), 0);
  };
  // F-215: Home = zur Liste (Fokus auf den Listenanfang), Neue Note aus dem Halbkreis
  const sideRef = useRef<HTMLDivElement>(null);
  // V300 (Leitsatz „gleicher Aufbau“, Vorschlag V299): „Mehrere …“ wie in der Notiz-Bibliothek – verschieben,
  // mit Source verknüpfen, archivieren; nur bei offener Liste (keine Notiz geöffnet)
  const P = useNotePick({
    ws,
    dispatch,
    by: ws.profile?.name || undefined,
    root: sideRef,
    shown: open ? [] : shownNotes,
    rowSel: (id) => `.nblock__item[data-note="${id}"]`,
    focusFirst: () => listRef.current?.querySelector<HTMLElement>('.nblock__item')?.focus(),
    btnClass: 'nblock__pickbtn',
    sheetId,
    say: props.say,
  });
  const done = useRef(props.cmd?.n ?? 0);
  useEffect(() => {
    if (!props.cmd || props.cmd.n === done.current) return;
    done.current = props.cmd.n;
    if (props.cmd.k === 'new') return add(true);
    if (props.cmd.k === 'go') return props.cmd.id ? pick(props.cmd.id) : undefined;
    if (props.cmd.k === 'search') {
      setFind((f) => f ?? '');
      return void window.setTimeout(() => findRef.current?.focus({ preventScroll: true }), 0);
    }
    if (open) leave();
    onPick(null);
    window.setTimeout(() => (listRef.current?.querySelector<HTMLElement>('button') ?? sideRef.current?.querySelector<HTMLElement>('button'))?.focus(), 0);
  }, [props.cmd?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`nblock${open ? ' has-open' : ''}${find !== null ? ' is-finding' : ''}${P.pick ? ' is-picking' : ''}`}>
      <div className="nblock__side" ref={sideRef}>
        <button type="button" className="nblock__new" onClick={() => add()} title={explain(TERMS.note)}>
          <Icon name="plus" size={14} /> <span className="nblock__newtext">{PAD_TEXT.newNote}</span>
        </button>
        {!open && P.button}
        {!open && P.bar}
        {find !== null && (
          <div className="nblock__find" role="search">
            <Icon name="search" size={13} />
            <input
              ref={findRef}
              type="search"
              value={find}
              placeholder={FOOT_TEXT.findPh}
              aria-label={FOOT_TEXT.find}
              aria-describedby={`${sheetId}-findhint`}
              title={FOOT_TEXT.findHint}
              onChange={(e) => setFind(e.target.value)}
              onKeyDown={findKey}
            />
            <button type="button" className="nblock__findx" aria-label={FOOT_TEXT.findClose} title={FOOT_TEXT.findClose} onClick={() => closeFind()}>
              <Icon name="close" size={11} />
            </button>
            <span id={`${sheetId}-findhint`} className="sr-only">{FOOT_TEXT.findHint}</span>
            <span className="sr-only" role="status">{find ? FOOT_TEXT.findCount(shownNotes.length, notes.length) : ''}</span>
          </div>
        )}
        {find && !shownNotes.length && notes.length > 0 && <p className="nblock__empty">{FOOT_TEXT.findNone}</p>}
        {shownNotes.length ? (
          <ul className="nblock__list" aria-label={PAD_TEXT.list} ref={listRef}>
            {shownNotes.map((raw, idx) => {
              const n = No.shownNote(raw);
              const t = No.titleOf(n) || NOTE_TEXT.untitled;
              const draft = No.hasDraft(raw);
              // V79 (T10/T11): Sprachnotiz bzw. Notiz mit Ton – eigener Farbton und Symbol, nie Farbe allein
              const tone = No.hasAudio(raw);
              const spoken = tone || No.isVoiceNote(raw);
              const mark = tone ? AUDIO_TEXT.listTone : spoken ? AUDIO_TEXT.listVoice : '';
              const pic = No.hasImage(n);
              return (
                <Fragment key={n.id}>
                {!open && shown && movedAt === idx && <li className="nblock__msgrow">{msgLine(shown, 'nblock__msg')}</li>}
                <li>
                  <button
                    type="button"
                    data-note={n.id}
                    draggable
                    onDragStart={(e) => {
                      // V93 (Q2 c): Notiz auf ein Portal ziehen = mit dessen Seite verknüpfen
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData(DRAG_NOTE, n.id);
                    }}
                    className={`nblock__item${n.id === open ? ' is-on' : ''}${P.pick?.has(n.id) ? ' is-picked' : ''}${No.isFinished(n.state) ? ' is-done' : ''}${draft ? ' is-draft' : ''}${spoken ? ' is-voice' : ''}${tone ? ' has-tone' : ''}`}
                    data-row={n.id}
                    aria-current={n.id === open ? 'true' : undefined}
                    aria-keyshortcuts="V"
                    {...(P.pick ? P.rowAct(n.id, t) : { onClick: () => pick(n.id), title: `${mark ? `${t} – ${tone && No.isVoiceNote(raw) ? `${AUDIO_TEXT.listVoice} ${mark}` : mark}` : t} · ${PAD_TEXT.itemMoveKey}` })}
                    onKeyDown={(e) => (P.esc(e) ? undefined : P.pick ? undefined : itemKey(e, n.id))}
                  >
                    {/* V69: Kürzel für die schmale Randleiste (Liste verschwindet nie ganz) */}
                    <span className="nblock__mono" aria-hidden="true">{t.trim().charAt(0).toUpperCase() || '·'}</span>
                    <span className="nblock__title">
                      {P.pick && (
                        <span className="libnotes__tick" aria-hidden="true">
                          {P.tick(n.id)}{' '}
                        </span>
                      )}
                      {spoken && (
                        <span className="nblock__voice" aria-hidden="true">
                          <Icon name={tone ? 'micWave' : 'mic'} size={13} />
                        </span>
                      )}
                      {/* V80 (B5): Bild im Text – kleines Symbol vor dem Titel, keine eigene Farbe */}
                      {pic && (
                        <span className="nblock__pic" aria-hidden="true">
                          <Icon name="image" size={13} />
                        </span>
                      )}
                      {/* V143 (F-238 S8): Handschrift – Stift-Symbol, gedämpft, keine eigene Farbe */}
                      {Ink.hasInk(raw) && (
                        <span className="nblock__pic" aria-hidden="true">
                          <Icon name="pen" size={13} />
                        </span>
                      )}
                      {t}
                      {mark && <span className="sr-only">, {tone && No.isVoiceNote(raw) ? `${AUDIO_TEXT.listVoice} ${mark}` : mark}</span>}
                      {Ink.hasInk(raw) && <span className="sr-only">, {INK_TEXT.listInk}</span>}
                      {pic && <span className="sr-only">, {NOTE_TEXT.imgListMark}</span>}
                    </span>
                    {/* V304 (Doc V303 C8): Kommentare, Erwähnungen, Laufband wie in den Aufgabenlisten */}
                    <CommentSigns ws={ws} n={raw} />
                    <span className="nblock__state">
                      {draft && <span className="nblock__draft">{DRAFT_TEXT.listDraft}</span>}
                      {NOTE_TEXT.states[No.stateOf(ws, n).state]}
                      {/* V73: Erinnerung in der Liste sichtbar */}
                      {raw.remind && <span className="nblock__when"> · {remindLabel(raw.remind.at)}</span>}
                      {/* V287 (F-271): wiederkehrend – mit Wort, nicht nur Zeichen */}
                      {raw.repeat && raw.due && <span className="nblock__when" title={DUE_TEXT.repeatSignHint(repeatWord(raw))}> · <span aria-hidden="true">↻</span> {repeatWord(raw)}</span>}
                      {projShown && projNames.get(n.id) && (
                        <span className="nblock__proj" title={LIB_TEXT.projOf(projNames.get(n.id)!)}>
                          {' · '}
                          <Icon name="project" size={11} className="icon icon--inline" /> <span className="sr-only">{LIB_TEXT.projPick}: </span>
                          {projNames.get(n.id)}
                        </span>
                      )}
                    </span>
                  </button>
                  {moving === n.id && (
                    <MoveToBar
                      ws={ws}
                      dispatch={dispatch}
                      sheetId={sheetId}
                      noteId={n.id}
                      say={props.say}
                      notice={(m) => (setMovedAt(shownNotes.findIndex((x) => x.id === n.id)), notice(m))}
                      onClose={() => {
                        const id = moving;
                        setMoving(null);
                        window.setTimeout(() => (listRef.current?.querySelector<HTMLElement>(`[data-note="${id}"]`) ?? listRef.current?.querySelector<HTMLElement>('button'))?.focus(), 0);
                      }}
                    />
                  )}
                </li>
                </Fragment>
              );
            })}
            {!open && shown && movedAt !== null && movedAt >= shownNotes.length && <li className="nblock__msgrow">{msgLine(shown, 'nblock__msg')}</li>}
          </ul>
        ) : find ? null : (
          <>
            {/* V284: letzter Eintrag verschoben – die Meldung steht dort, wo er war */}
            {!open && shown && movedAt !== null && <div className="nblock__msgrow">{msgLine(shown, 'nblock__msg')}</div>}
            <p className="nblock__empty">{PAD_TEXT.empty}</p>
          </>
        )}
      </div>
      <div className="nblock__main">
        {open ? (
          <>
            <button type="button" className="nblock__back" onClick={back}>
              <Icon name="back" size={14} /> {PAD_TEXT.toList}
            </button>
            {/* V74: Erinnerung über der Leiste Speichern/Verwerfen/Schließen (am Ort, F-214) */}
            <NoteTab ws={ws} noteId={open} dispatch={dispatch} sheet={sheetId} draft={{ onClose: back, say: props.say, notice, shown, above: <RemindAlarm r={reminders} onOpen={pick} /> }} />
            {/* V307 (Leitsatz gleicher Aufbau): Kommentare mit @-Vorschlägen wie im Kartenfenster – unter der Notiz */}
            <CardComments ws={ws} dispatch={dispatch} noteId={open} say={props.say} />
          </>
        ) : (
          <>
            {/* V159: leere Notizfläche mit ES-Zeichen – ab V168 nur in der freien Fläche (FreeMark);
                V171 (F-241 L6): Notizblock ganz ohne Notizen – Zeichen mit der Leiste „Art · Vorhandenes“ */}
            {/* V190 (Enrico 11:37): Zeichen nur, solange der Notizblock keine Notizen hat */}
            {!notes.length && <FreeMark />}
            {props.emptyPick && !notes.length && !In.isInbox(sheetId) ? (
              <FreeArea mark={false}>
                <EmptyPick ws={ws} dispatch={dispatch} padId={padId} sheetId={sheetId} say={props.say} />
              </FreeArea>
            ) : (
              <p className="nblock__pick">{PAD_TEXT.pick}</p>
            )}
          </>
        )}
      </div>
      {/* V74 (Wunsch Enrico): ohne offene Note erscheinen Meldungen unten in der Notizfläche – dort, wo eben
          noch Speichern/Verwerfen/Schließen standen –, nicht in der Seitenleiste */}
      {!open && ((shown && movedAt === null) || reminders.shown.length > 0) && (
        <div className="nblock__float">
          <RemindAlarm r={reminders} onOpen={pick} />
          {shown && movedAt === null && msgLine(shown, 'nblock__msg')}
        </div>
      )}
    </div>
  );
}
