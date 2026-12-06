/**
 * F-206 Schritt 7 (V86): Sheets To-do, Kanban, Eisenhower im Pad – gemeinsamer Rahmen.
 *
 * Entscheidungen im Claude Doc „F-206 V86 – To-do, Kanban, Eisenhower (Schritt 7)“: an Trello und unserer
 * UX/UI ausgerichtet. S1: Notiz öffnet als Kartenfenster mittig über dem Sheet; S3: gleiche Kopfzeile
 * (Filter + Rad „Offen · Alle“); F: gleiche Tasten wie Cockpit „Notizen“ (NF-08); Meldungen am Ort (2 s).
 */
import { SpreadDialog } from './PlanBar';
import * as Pn from '../workspace/plan';
import { FIXED_TEXT } from '../workspace/terms';
import { escClosesLayer } from '../workspace/escLayer';
import { type ClipboardEvent, type Dispatch, type KeyboardEvent, type ReactNode, Fragment, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, NoteView, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import { repeatDone } from './repeatDone';
import * as NS from '../workspace/noteSources';
import * as Sh from '../workspace/sheets';
import { loadSheetPref, saveSheetPref } from '../workspace/sheetPrefs';
import { noticeLater } from '../workspace/flash';
import { switchOf } from '../workspace/ruleSet';
import * as Gp from '../workspace/gpm';
import { DIALOG_TEXT, DUE_TEXT, NOTE_TEXT, PAUSE_TEXT, PERSON_TEXT, SHEET_TEXT } from '../workspace/terms';
import { dueKind } from '../workspace/kanbanMore';
import * as Ps from '../workspace/persons';
import { hoursText } from '../workspace/focusLoad';
import { PersonBadge } from './PersonChips';
import { type Who, usePersonKeys } from './usePersonKeys';
export { usePersonKeys };
import { newId } from '../workspace/workspace';
import { type Notice, NoteTab } from './NoteTab';
import { ModeWheel } from './ModeWheel';
import { CardChecklists } from './CardChecklists';
import { CardTags } from './KanbanTags';
import { CardComments } from './CardComments';
import { CardCover } from './CardCover';
import { CardFields } from './CardFields';
import { StarMark } from './StarMark';
import { Icon } from './Icon';
import { DocSign } from './DocLook';
import * as DL from '../workspace/docLook';
import * as RS from '../workspace/rowSigns';
import * as CS from '../workspace/commentSeen';
import { useDraftsVersion } from './useKeptDraft';
import { KEPT_TEXT, ROW_SIGN_TEXT, COMMENT_TEXT } from '../workspace/terms';
const COMMENT_ME = COMMENT_TEXT.me;
import { SpaceMenu } from './PanelFrame';
import * as In from '../workspace/inbox';
import { INBOX_TEXT, INK_TEXT } from '../workspace/terms';
import * as Ink from '../workspace/ink';
import { openInk } from '../workspace/inkStore';
import { cardParts, foldInCard } from '../workspace/cardParts';
import { pointOrigins } from '../workspace/noteTasks';
import { NOTE_OPEN_EVENT } from '../workspace/noteRefs';
import { cardSel, focusAfterUndo, focusUndo, openAtTop } from './keepFocus';
import * as TD from '../workspace/taskDesk';
import { TASKS_TEXT } from '../workspace/terms';
import { TaskPickBar, personName } from './TaskPickBar';

export type SheetCmd = { k: 'home' | 'new' | 'go' | 'search'; n: number; id?: string };
export type Show = 'open' | 'all';

/** Meldung am Ort, höchstens 2 s (V79), mit „Rückgängig“. */
export function useNotice() {
  const [msg, setMsg] = useState<Notice | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const notice = (m: Notice) => {
    window.clearTimeout(timer.current);
    const a = document.activeElement;
    setMsg({ ...m, back: m.back ?? (a && a !== document.body ? a : null) }); // V275: Fokus-Ziel nach „Rückgängig“
    timer.current = noticeLater(() => setMsg(null), 1, m.ms);
  };
  const shown = msg ? { ...msg, ...(msg.undo ? { undo: () => (setMsg(null), msg.undo!()) } : {}) } : null;
  return { notice, shown, clear: () => setMsg(null) };
}

export function NoticeLine({ shown, extra }: { shown: Notice | null; extra?: ReactNode }) {
  const at = useRef<HTMLParagraphElement>(null);
  if (!shown) return null;
  // V275: Der Knopf verschwindet – Fokus geht an die Karte, um die es ging (allgemeine Regel, keepFocus.ts)
  const undo = () => {
    // V285: steht die Meldung in einer eigenen Listenzeile (Meldung am Ort), verschwindet diese mit – gesucht wird ab der Liste
    const home = at.current?.parentElement?.closest(':not(li)');
    shown.undo!();
    focusAfterUndo(home, shown);
  };
  return (
    <p className="sheet__msg" role="status" ref={at}>
      {shown.text}
      {shown.undo && (
        <button type="button" className="note__undo" onClick={undo}>
          {PAUSE_TEXT.undo}
        </button>
      )}
      {extra}
    </p>
  );
}

export const KIND_ICON = { block: 'note', todo: 'todo', kanban: 'kanban', eisenhower: 'matrix' } as const;

/**
 * V88 (F/K4): „Verschieben nach …“ (Taste V) – Leiste am Ort mit allen anderen Sheets (wie im Cockpit
 * das Ziel wählen). Nach dem Verschieben Meldung mit „Rückgängig“; Esc bringt den Fokus zurück.
 */
export function MoveToBar(props: { ws: Workspace; dispatch: Dispatch<Action>; sheetId: string; noteId: string; say: (t: string) => void; notice: (m: Notice) => void; onClose: () => void }) {
  const { ws, dispatch, sheetId, noteId, say } = props;
  const n = No.noteById(ws, noteId);
  const targets = Sh.moveTargets(ws, sheetId);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('button')?.focus();
    if (!targets.length && !(In.isInbox(sheetId) && In.inboxProjects(ws).length)) say(SHEET_TEXT.moveNone);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!n) return null;
  const title = No.titleOf(No.shownNote(n)) || NOTE_TEXT.untitled;
  const from = No.viewById(ws, sheetId)?.name ?? '';
  const by = ws.profile?.name || undefined;
  const pick = (to: NoteView) => {
    const at = Sh.spotOf(ws, sheetId, noteId); // V284: „Rückgängig“ setzt den Eintrag an seine alte Stelle
    dispatch({ type: 'sheetMoveTo', note: noteId, from: sheetId, to: to.id, by });
    const text = SHEET_TEXT.movedTo(title, to.name);
    say(text);
    props.notice({ text, focus: cardSel(noteId), undo: () => (dispatch({ type: 'sheetMoveTo', note: noteId, from: to.id, to: sheetId, by, ...(at ? { at } : {}) }), say(SHEET_TEXT.moveBack(title, from))) });
    // V284 (allgemeine Regel „Nach dem Verschieben ist Rückgängig erreichbar“, wie V281 beim Verwerfen): der Eintrag ist fort –
    // der Fokus steht auf „Rückgängig“ der Meldung am Ort, nicht auf einem fremden Eintrag
    focusUndo(box.current);
    props.onClose();
  };
  // V141 (K14 I5): aus dem Eingang auch ins Projekt – die Notiz wird Vorgang und verlässt den Eingang
  const projects = In.isInbox(sheetId) ? In.inboxProjects(ws) : [];
  const toProject = (pid: string, name: string) => {
    const was = n.project;
    dispatch({ type: 'inboxToProject', note: noteId, project: pid, by });
    const text = INBOX_TEXT.movedToProject(title, name);
    say(text);
    props.notice({ text, focus: cardSel(noteId), undo: () => (dispatch({ type: 'inboxFromProject', note: noteId, project: was, by }), say(INBOX_TEXT.backFromProject(title))) });
    focusUndo(box.current);
    props.onClose();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const btns = [...(box.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const i = btns.indexOf(document.activeElement as HTMLElement);
    let j = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = Math.min(btns.length - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = Math.max(0, i - 1);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = btns.length - 1;
    else if (e.key === 'Escape') return void (e.preventDefault(), e.stopPropagation(), props.onClose());
    if (j < 0) return;
    e.preventDefault();
    e.stopPropagation();
    btns[j]?.focus();
  };
  return (
    <div className="sheet__move" role="group" aria-label={SHEET_TEXT.moveTo(title)} title={SHEET_TEXT.moveHint} ref={box} onKeyDown={key}>
      <span className="sheet__move-cap">{SHEET_TEXT.moveTo(title)}</span>
      {targets.length ? (
        targets.map((t) => (
          <button key={t.id} type="button" className="help__run" onClick={() => pick(t)}>
            <Icon name={KIND_ICON[t.kind]} size={12} className="icon icon--inline" /> {t.name}
            <StarMark on={t.star} />
          </button>
        ))
      ) : (
        <span className="lc__muted">{SHEET_TEXT.moveNone}</span>
      )}
      {projects.length > 0 && <span className="sheet__move-cap">{INBOX_TEXT.projects}</span>}
      {projects.map((pj) => (
        <button key={pj.id} type="button" className="help__run" onClick={() => toProject(pj.id, pj.name)}>
          <Icon name="project" size={12} className="icon icon--inline" /> {INBOX_TEXT.toProject(pj.name)}
        </button>
      ))}
      <button type="button" className="help__run" onClick={props.onClose}>
        {DIALOG_TEXT.cancel}
      </button>
    </div>
  );
}

/** S3: dieselbe Kopfzeile in allen Sheets – Filterfeld links, Räder rechts. */
export function SheetHead(props: { id: string; filter: string; onFilter: (q: string) => void; show: Show; onShow: (s: Show) => void; onDown: () => void; filterRef?: React.RefObject<HTMLInputElement>; children?: ReactNode; who?: Who; onWho?: (w: Who) => void }) {
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      props.onDown();
    } else if (e.key === 'Escape' && props.filter) {
      e.preventDefault();
      e.stopPropagation();
      props.onFilter('');
    }
  };
  return (
    <div className="sheet__head">
      <div className="nblock__find sheet__find" role="search">
        <Icon name="search" size={13} />
        <input ref={props.filterRef} type="search" value={props.filter} placeholder={SHEET_TEXT.filterPh} aria-label={SHEET_TEXT.filter} title={SHEET_TEXT.filterHint} onChange={(e) => props.onFilter(e.target.value)} onKeyDown={key} />
      </div>
      {props.children}
      {/* V94 (P7): Rad „Alle · Nur meine“ (Q) – in allen Sheets an derselben Stelle */}
      {props.onWho && (
        <ModeWheel
          id={`${props.id}-who`}
          className="sheet__wheel"
          label={PERSON_TEXT.whoLabel}
          options={[
            { id: 'all', name: PERSON_TEXT.whoAll, icon: 'catPeople', hint: PERSON_TEXT.whoHint },
            { id: 'mine', name: PERSON_TEXT.whoMine, icon: 'profile', hint: PERSON_TEXT.whoHint },
          ]}
          value={props.who ?? 'all'}
          onChange={(v) => props.onWho?.(v as Who)}
        />
      )}
      <ModeWheel
        id={`${props.id}-show`}
        className="sheet__wheel"
        label={SHEET_TEXT.show}
        options={[
          { id: 'open', name: SHEET_TEXT.showOpen, icon: 'todo', hint: SHEET_TEXT.showHint },
          { id: 'all', name: SHEET_TEXT.showAll, icon: 'check', hint: SHEET_TEXT.showHint },
        ]}
        value={props.show}
        onChange={(v) => props.onShow(v as Show)}
      />
    </div>
  );
}

const day = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;

export { repeatDone };

/** Kleine Zeichen einer Zeile bzw. Karte (Entscheidung V61: nie Farbe allein). */
/** V303: Stand „gelesen“ je Gerät; zählt neu, sobald eine Aufgabe geöffnet wurde. */
function useSeen(): CS.Seen {
  const [s, setS] = useState(() => CS.readSeen());
  useEffect(() => {
    const f = () => setS(CS.readSeen());
    window.addEventListener(CS.SEEN_EVENT, f);
    window.addEventListener('storage', f);
    return () => (window.removeEventListener(CS.SEEN_EVENT, f), window.removeEventListener('storage', f));
  }, []);
  return s;
}

/** V303 (Wunsch Enrico 06.12. 09:46/09:47): neue Kommentare, in denen ich erwähnt bin, laufen in der Zeile durch – Maus darauf oder Fokus hält an,
 *  bei „Bewegung reduzieren“ steht der Text still (gekürzt, ganz im Hinweis); Bildschirmleser hören ihn ganz. */
/** V304 (Enrico 10:48): läuft nur, wenn der Text nicht in den Platz passt – sonst steht er still; langsamer
 *  (etwa 3,5 Zeichen je Sekunde, mindestens 14 s je Durchlauf). */
function TickerRun({ text, body }: { text: string; body?: ReactNode }) {
  const win = useRef<HTMLSpanElement>(null);
  const one = useRef<HTMLSpanElement>(null);
  // V304 (Enrico 10:50): nie zweimal denselben Kommentar zugleich – Abstand zwischen den Durchläufen = ganze Breite
  const [m, setM] = useState<{ fits: boolean; gap: number; dur: number }>({ fits: false, gap: 0, dur: 14 });
  useEffect(() => {
    const w = win.current;
    if (!w) return;
    const check = () => {
      const t = one.current?.firstElementChild as HTMLElement | null;
      // V305 (Enrico 11:06 „Laufband läuft nicht mehr durch“): ein Inline-Element meldet scrollWidth 0 – echte Breite messen
      const tw = Math.ceil(Math.max(t?.scrollWidth ?? 0, t?.getBoundingClientRect().width ?? 0));
      const ww = w.clientWidth;
      const fits = tw <= ww;
      // etwa 40 Pixel je Sekunde, mindestens 14 s je Durchlauf
      setM({ fits, gap: ww, dur: Math.max(14, Math.round((tw + ww) / 40)) });
    };
    check();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    ro?.observe(w);
    return () => ro?.disconnect();
  }, [text]);
  return (
    <span ref={win} className={`tick__win${m.fits ? ' is-still' : ''}`} aria-hidden="true">
      <span className="tick__run" style={{ ['--tick-s' as string]: `${m.dur}s`, ['--tick-gap' as string]: `${m.gap}px` }}>
        <span ref={one} className="tick__one"><span>{body ?? text}</span></span>
        {!m.fits && <span><span>{body ?? text}</span></span>}
      </span>
    </span>
  );
}

export function NewsTicker({ ws, n }: { ws: Workspace; n: Note }) {
  const seen = useSeen();
  const news = CS.newsForMe(ws, n, seen);
  if (!news.length) return null;
  const text = CS.tickerText(news, COMMENT_ME);
  return (
    <span className="tick" title={`${ROW_SIGN_TEXT.newsHint}\n${text}`}>
      <span className="tick__tag">{ROW_SIGN_TEXT.newsTag} {news.length}</span>
      {/* V304 (Enrico 10:53): je Kommentar das Kennzeichen der Person (Claude „AC“ in Orange) */}
      <TickerRun
        text={text}
        body={news.map((c, i) => {
          const found = Ps.personsWithClaude(ws).find((p) => p.name === (c.by ?? ''));
          // ich: Name, Farbe und Kennzeichen aus dem Profil
          const who = found?.me || !c.by || c.by === ws.profile?.name ? Ps.meOf(ws) : found;
          return (
            <span key={c.id ?? i} className="tick__item">
              {i > 0 && <span className="tick__sep">·</span>}
              <PersonBadge person={who ?? { id: c.by ?? '?', name: c.by ?? '?', kind: 'person' }} size={16} />
              {(c.text ?? '').replace(/\s+/g, ' ').trim()}
            </span>
          );
        })}
      />
      <span className="sr-only">{`, ${ROW_SIGN_TEXT.news(news.length)}: ${text}`}</span>
    </span>
  );
}

export function Signs({ ws, n }: { ws: Workspace; n: Note }) {
  const drafts = useDraftsVersion();
  const out: ReactNode[] = [];
  const st = No.stateOf(ws, n).state;
  if (n.important) out.push(<span key="i" className="sign sign--imp">{SHEET_TEXT.important}</span>);
  if (n.urgent) out.push(<span key="u" className="sign sign--urg">{SHEET_TEXT.urgent}</span>);
  // V121 (F-231 K5): Uhrzeit und Färbung wie Trello – mit Text, nicht nur Farbe
  if (n.due) {
    const dk = dueKind(n);
    const txt = `${SHEET_TEXT.due(day(n.due))}${n.dueTime ? ` ${n.dueTime}` : ''}`;
    out.push(
      <span key="d" className={`sign${dk && dk !== 'later' ? ` sign--due-${dk}` : ''}`} title={dk ? DUE_TEXT.hint[dk] : undefined}>
        {dk && dk !== 'later' && <Icon name={dk === 'done' ? 'check' : 'recent'} size={10} />}
        {txt}
        {dk && dk !== 'later' && <span className="sign__due">{` · ${DUE_TEXT.kind[dk]}`}</span>}
      </span>,
    );
    // V287 (F-271): wiederkehrend – Zeichen mit Wort, nicht nur Symbol
    if (n.repeat) out.push(<span key="rp" className="sign sign--repeat" title={DUE_TEXT.repeatSignHint(DUE_TEXT.repeats[n.repeat])}>
        <span aria-hidden="true">↻</span> {DUE_TEXT.repeats[n.repeat]}
      </span>);
  }
  // V303 (Wunsch Enrico 06.12.): worauf die Aufgabe wartet – mit Grund, nicht nur „wartet“
  const rs = RS.rowSigns(ws, n, drafts);
  if (st === 'waiting') out.push(<span key="w" className="sign sign--wait" title={rs.waits}>{rs.waits ?? SHEET_TEXT.waiting}</span>);
  if (st === 'review') out.push(<span key="r" className="sign">{NOTE_TEXT.states.review}</span>);
  // V94 (P4/P8): Aufwand und Zuständig (Kennzeichen wie Trello-Mitglieder); „delegiert“ nur, wenn noch an diese Person
  // V111 (F-226 G7): mit Einsätzen gerechnet, Hand-Eingabe geht vor
  const ph = Gp.planHours(ws, n);
  if (ph !== undefined) out.push(<span key="e" className="sign" title={n.effort?.plan === undefined ? PERSON_TEXT.fromUseTitle : PERSON_TEXT.effortTitle}>{hoursText(ph)}</span>);
  if (n.delegated && (!n.delegated.person || n.delegated.person === Ps.assigneeOf(n))) out.push(<span key="g" className="sign">{SHEET_TEXT.delegated(n.delegated.to)}</span>);
  const who = Ps.personById(ws, Ps.assigneeOf(n));
  if (who) out.push(<span key="a" className="sign sign--who" title={`${PERSON_TEXT.assignee}: ${who.name}`}><PersonBadge person={who} size={18} /><span className="sr-only">{`${PERSON_TEXT.assignee}: ${who.name}`}</span></span>);
  const cl = Sh.checklistOf(n);
  if (cl) out.push(<span key="c" className="sign" title={SHEET_TEXT.progress(cl.done, cl.all)}><Icon name="check" size={11} /> {cl.done}/{cl.all}</span>);
  // V93 (Q10): Büroklammer + Zahl, wenn die Notiz Quellen hat (wie Trello-Anhänge)
  const src = n.sources?.length ?? 0;
  if (src) out.push(<span key="s" className="sign" title={NS.SOURCE_LINK_TEXT.clip(src)} aria-label={NS.SOURCE_LINK_TEXT.clip(src)}><Icon name="clip" size={11} /> {src}</span>);
  // V313 (F-275): Dokumente – farbige Büroklammer mit Zahl und Symbol der Art (Quellen bleiben neutral)
  if (DL.docSignOf(ws, n)) out.push(<DocSign key="doc" ws={ws} n={n} />);
  const p = No.progress(ws, n.id);
  if (p.total) out.push(<span key="p" className="sign" title={SHEET_TEXT.sub(p.done, p.total)}>{p.done}/{p.total}</span>);
  // V303 (Wunsch Enrico 06.12.): Kommentare, Erwähnungen und ungespeicherter Entwurf direkt in der Zeile
  if (rs.comments) out.push(<span key="cm" className="sign sign--cm" title={ROW_SIGN_TEXT.comments(rs.comments)} aria-label={ROW_SIGN_TEXT.comments(rs.comments)}><Icon name="comment" size={11} /> {rs.comments}</span>);
  if (rs.mentions.length) out.push(<span key="at" className="sign sign--at" title={ROW_SIGN_TEXT.mentions(rs.mentions)} aria-label={ROW_SIGN_TEXT.mentions(rs.mentions)}>{RS.mentionShort(rs.mentions)}</span>);
  if (rs.draft) out.push(<span key="dr" className="sign draft__chip" title={KEPT_TEXT.rowHint}>✎ {KEPT_TEXT.row}</span>);
  // V303 (Enrico 09:50): Laufband neben den Zeichen; wird es eng, rutscht es in eine eigene Zeile und die Zeile wächst
  return (
    <>
      {out.length > 0 && <span className="sheet__signs">{out}</span>}
      <NewsTicker ws={ws} n={n} />
    </>
  );
}

/**
 * V304 (Doc V303 C8, Leitsatz gleicher Aufbau): dieselben Zeichen für Kommentare, Erwähnungen, „wartet …“, Entwurf und
 * das Laufband auch in „Alle Aufgaben“, im Notizblock und in der Notiz-Bibliothek – ohne die Zeichen, die diese Listen
 * schon selbst zeigen (Fälligkeit, wichtig/dringend, Zustand).
 */
// V314 (Enrico 15:18 „nicht übersichtlich“): `ticker={false}` – in „Alle Aufgaben“ statt Laufband nur das Schild „Neu n“
export function CommentSigns({ ws, n, wait = true, ticker = true }: { ws: Workspace; n: Note; wait?: boolean; ticker?: boolean }) {
  const drafts = useDraftsVersion();
  const rs = RS.rowSigns(ws, n, drafts);
  const st = No.stateOf(ws, n).state;
  const out: ReactNode[] = [];
  if (wait && st === 'waiting' && rs.waits) out.push(<span key="w" className="sign sign--wait" title={rs.waits}>{rs.waits}</span>);
  if (rs.comments) out.push(<span key="cm" className="sign sign--cm" title={ROW_SIGN_TEXT.comments(rs.comments)} aria-label={ROW_SIGN_TEXT.comments(rs.comments)}><Icon name="comment" size={11} /> {rs.comments}</span>);
  if (rs.mentions.length) out.push(<span key="at" className="sign sign--at" title={ROW_SIGN_TEXT.mentions(rs.mentions)} aria-label={ROW_SIGN_TEXT.mentions(rs.mentions)}>{RS.mentionShort(rs.mentions)}</span>);
  if (rs.draft) out.push(<span key="dr" className="sign draft__chip" title={KEPT_TEXT.rowHint}>✎ {KEPT_TEXT.row}</span>);
  // V313 (F-275): Dokumente auch im Notizblock, in der Bibliothek und in „Alle Aufgaben“ (gleicher Aufbau)
  if (DL.docSignOf(ws, n)) out.push(<DocSign key="doc" ws={ws} n={n} />);
  if (!out.length && !CS.newsForMe(ws, n).length) return null;
  return (
    <span className="csigns">
      {out.length > 0 && <span className="sheet__signs">{out}</span>}
      {ticker ? <NewsTicker ws={ws} n={n} /> : <NewsTag ws={ws} n={n} />}
    </span>
  );
}

/** V314: neue Kommentare als kleines Schild (Titel = Text der Kommentare) – für enge Zeilen. */
function NewsTag({ ws, n }: { ws: Workspace; n: Note }) {
  const seen = useSeen();
  const news = CS.newsForMe(ws, n, seen);
  if (!news.length) return null;
  return (
    <span className="sign tick__tag" title={`${ROW_SIGN_TEXT.newsHint}\n${CS.tickerText(news, COMMENT_ME)}`}>
      {ROW_SIGN_TEXT.newsTag} {news.length}
    </span>
  );
}

/**
 * S1 (D, wie Trello): Notiz als Kartenfenster mittig über dem Sheet; Sheet dahinter abgedunkelt. Esc, ✕ oder
 * Klick daneben schließt, der Fokus geht zurück an die Karte (Aufrufer). Tab bleibt im Fenster.
 */
export function CardWindow(props: { ws: Workspace; dispatch: Dispatch<Action>; noteId: string; where: string; sheetId: string; onClose: () => void; say: (t: string) => void; acts?: ReactNode; extra?: ReactNode; extra2?: ReactNode }) {
  const { ws, dispatch, noteId } = props;
  const n = No.noteById(ws, noteId);
  const box = useRef<HTMLElement>(null);
  const { notice, shown } = useNotice();
  useEffect(() => {
    // V286: Regel „Ein Fenster öffnet immer oben“ – X oben links sichtbar und fokussiert
    openAtTop(box.current, '.cardwin__x');
    // V303: Öffnen liest die neuen Kommentare – beim Schließen ebenso (was während des Lesens kam)
    CS.markSeen(noteId);
    return () => CS.markSeen(noteId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!n) return null;
  const key = (e: KeyboardEvent) => {
    // V274 (escLayer.ts): nur wenn innen niemand das Esc genommen hat (Auswahl, Rückfrage, Umbenennen …)
    if (e.key === 'Escape') {
      if (!escClosesLayer({ key: e.key, defaultPrevented: e.defaultPrevented, canClose: true })) return;
      e.preventDefault();
      e.stopPropagation();
      props.onClose();
    } else if (e.key === 'Tab' && box.current) {
      const f = [...box.current.querySelectorAll<HTMLElement>('button, input, textarea, select, [contenteditable="true"], [tabindex="0"]')].filter((x) => !x.hasAttribute('disabled'));
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) (e.preventDefault(), f[f.length - 1].focus());
      else if (!e.shiftKey && i === f.length - 1) (e.preventDefault(), f[0].focus());
    }
  };
  const t = No.titleOf(No.shownNote(n)) || NOTE_TEXT.untitled;
  const origins = pointOrigins(ws, noteId);
  // erst schließen (Fokus geht an den Auslöser zurück), dann die Notiz öffnen wie ein Verweis – zurück führt zum Auslöser
  const openOrigin = (id: string) => {
    props.onClose();
    window.setTimeout(() => window.dispatchEvent(new CustomEvent(NOTE_OPEN_EVENT, { detail: id })), 0);
  };
  const parts = cardParts(No.viewById(ws, props.sheetId)?.kind, n);
  return (
    <div className="cardwin desk-over" onMouseDown={(e) => e.target === e.currentTarget && props.onClose()}>
      <section ref={box} className="cardwin__box" role="dialog" aria-modal="true" aria-label={`${SHEET_TEXT.card}: ${t}`} onKeyDown={key}>
        <header className="cardwin__head">
          <button type="button" className="cardwin__x" onClick={props.onClose} title={SHEET_TEXT.cardClose} aria-label={SHEET_TEXT.cardClose}>
            <Icon name="close" size={14} />
          </button>
          <span className="cardwin__where">
            <Icon name="todo" size={13} /> {SHEET_TEXT.inPlace(props.where)}
          </span>
          {/* V121 (F-231 K1): Karten-Aktionen des Boards (Kopieren, Archivieren, Kartenvorlage) */}
          {props.acts && <span className="cardwin__acts">{props.acts}</span>}
          {/* V265 (F-116 FS1): eigener Space der Karte */}
          <SpaceMenu ws={ws} kind="note" id={noteId} what={t} dispatch={dispatch} say={props.say} className="cardwin__space" />
        </header>
        {/* V293 (Regel „Eine Aufgabe zeigt, woher sie kommt“): Herkunft oben im Kartenfenster – Knopf öffnet die Notiz */}
        {origins.length > 0 && (
          <p className="cardwin__from">
            {origins.map((o) => {
              const ot = No.titleOf(o) || NOTE_TEXT.untitled;
              return (
                <button key={o.id} type="button" className="cardwin__frombtn" title={SHEET_TEXT.cardFromHint(ot)} aria-label={SHEET_TEXT.cardFromHint(ot)} onClick={() => openOrigin(o.id)}>
                  <span aria-hidden="true">↗︎</span> {SHEET_TEXT.cardFrom(ot)}
                </button>
              );
            })}
          </p>
        )}
        {/* V127 (F-231 K9): Abschnitte des Boards vor den Karteninhalten (Spiegel) */}
        {props.extra}
        {props.extra2}
        {/* V121 (F-231 K2): mehrere benannte Checklisten wie bei Trello */}
        {/* V122 (F-231 K4): Tags mit Farbe */}
        {/* V273 (cardParts.ts): Board-Teile nur bei Kanban-Karten bzw. wenn die Notiz schon Tags/Titelbild hat */}
        {parts.tags && <CardTags ws={ws} dispatch={dispatch} noteId={noteId} sheetId={props.sheetId} say={props.say} />}
        {/* V124 (F-231 K6): Titelbild wie Trello „Cover“ */}
        {parts.cover && <CardCover ws={ws} dispatch={dispatch} noteId={noteId} say={props.say} />}
        {/* V125 (F-231 K8): Abstimmen und eigene Felder wie Trello „Voting“ und „Custom Fields“ */}
        <CardFields ws={ws} dispatch={dispatch} noteId={noteId} sheetId={props.sheetId} say={props.say} />
        {parts.checklists && <CardChecklists ws={ws} dispatch={dispatch} noteId={noteId} sheetId={props.sheetId} say={props.say} />}
        <div className="cardwin__note">
          <NoteTab ws={ws} noteId={noteId} dispatch={dispatch} sheet={props.sheetId} draft={{ onClose: props.onClose, say: props.say, notice, shown }} fold={foldInCard} />
        </div>
        {/* V122 (F-231 K7): Kommentare und Aktivität wie bei Trello – unter der Notiz */}
        <CardComments ws={ws} dispatch={dispatch} noteId={noteId} say={props.say} />
      </section>
    </div>
  );
}

/** Wo erledigt gesetzt wird (L1) – Hinweis mit „Zum Kanban“. */
export function lockText(boards: NoteView[]): string {
  return SHEET_TEXT.locked(boards.map((b) => b.name).join('“, „'));
}

// ---------- To-do-Liste (T2, T3) ----------

/** F-218 A5 (V92): bei „nach 2 Sekunden“/„nach einem Tag“ neu zeichnen, damit Erledigte rechtzeitig einklappen. */
export function useFoldTick(ws: Workspace) {
  const [, setTick] = useState(0);
  const mode = switchOf(ws, 'fold');
  useEffect(() => {
    if (mode === '2s') {
      const t = window.setTimeout(() => setTick((x) => x + 1), 2100);
      return () => window.clearTimeout(t);
    }
    if (mode === 'day') {
      const t = window.setInterval(() => setTick((x) => x + 1), 60000);
      return () => window.clearInterval(t);
    }
  }, [mode, ws.notes]);
}

/**
 * V298 (Leitsatz „weitestgehend gleicher Aufbau“): Mehrfachauswahl von Aufgaben – ein Ablauf für To-do-Liste,
 * Kanban-Board und Eisenhower-Matrix (wie V297 in der To-do-Liste): „Mehrere …“ im Kopf, darunter die gemeinsame
 * Leiste `TaskPickBar`, Meldung direkt unter der Leiste mit Fokus auf „Rückgängig“; danach sind die Aufgaben wieder
 * gewählt. Erledigte bzw. „in Prüfung“ sind nicht wählbar. Esc/Fertig → Fokus zurück auf „Mehrere …“.
 */
export function useTaskPick(o: {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  sheetId: string;
  by?: string;
  rootRef: { current: HTMLElement | null };
  /** gezeigte Aufgaben in ihrer Reihenfolge */
  notes: Note[];
  noticeRaw: (m: Notice) => void;
  shown: Notice | null;
  /** Wähler der Zeile/Karte einer Aufgabe (für den Fokus nach „Rückgängig“) */
  rowSel: (id: string) => string;
  focusFirst: () => void;
  /** andere Meldungsorte leeren */
  onMsg?: () => void;
}) {
  const { ws, dispatch, sheetId, by } = o;
  const view = No.viewById(ws, sheetId);
  const [pick, setPick] = useState<Set<string> | null>(null);
  const [at, setAt] = useState(false);
  // V321 (F-276): Dialog „Verteilen …“ für die Auswahl
  const [spreadIds, setSpreadIds] = useState<string[] | null>(null);
  const today = No.dayOf();
  const canPick = (n: Note) => !(No.isFinished(n.state) || n.state === 'review');
  const pickable = o.notes.filter(canPick);
  const picked = pick ? pickable.filter((n) => pick.has(n.id)) : [];
  const toggle = (id: string) =>
    setPick((old) => {
      const next = new Set(old ?? []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const pickNotice = (r: TD.TasksResult, text: string) => {
    o.onMsg?.();
    setAt(true);
    if (!r.before.length) return o.noticeRaw({ text: TASKS_TEXT.patchNone });
    const ids = r.before.map((n) => n.id);
    o.noticeRaw({
      text,
      focus: o.rowSel(ids[0]),
      undo: () => {
        dispatch({ type: 'taskUncheckMany', before: r.before });
        setPick((old) => (old ? new Set(ids) : old));
      },
    });
    window.setTimeout(() => o.rootRef.current?.querySelector<HTMLElement>('.todo__pickmsg .note__undo')?.focus(), 0);
  };
  const check = () => {
    const r = TD.checkTasks(ws, picked.map((n) => ({ note: n.id, here: sheetId })));
    if (r.before.length) dispatch({ type: 'taskCheckMany', items: r.before.map((n) => ({ note: n.id, here: sheetId })), by });
    pickNotice(r, r.before.length ? TASKS_TEXT.checkedMany(r.before.length, r.locked.length) : TASKS_TEXT.manyNone);
  };
  const later = () => {
    const r = TD.postponeTasks(ws, picked.map((n) => n.id), today);
    if (r.before.length) dispatch({ type: 'taskPostponeMany', notes: r.before.map((n) => n.id), today, by });
    pickNotice(r, TASKS_TEXT.laterManyDone(r.before.length, TASKS_TEXT.dayShort(No.shiftDay(today, 1)), picked.length - r.before.length));
  };
  const patch = (pt: TD.TasksPatch, text: (n: number, rest: number) => string) => {
    const r = TD.patchTasks(ws, picked.map((n) => n.id), pt);
    if (r.before.length) dispatch({ type: 'taskPatchMany', notes: r.before.map((n) => n.id), patch: pt, by });
    pickNotice(r, text(r.before.length, picked.length - r.before.length));
  };
  const start = () => (setPick(new Set()), o.focusFirst());
  const end = () => (setPick(null), setAt(false), window.setTimeout(() => o.rootRef.current?.querySelector<HTMLElement>('.todo__pickbtn')?.focus(), 0));
  const button =
    !pick && pickable.length > 0 ? (
      <button type="button" className="tdk__pickbtn todo__pickbtn help__run" onClick={start} title={TASKS_TEXT.pickModeHint} aria-label={TASKS_TEXT.pickModeHint}>
        {TASKS_TEXT.pickMode}
      </button>
    ) : null;
  const bar = pick ? (
    <div className="todo__pick">
      <TaskPickBar
        ws={ws}
        today={today}
        count={picked.length}
        total={pickable.length}
        canLater={picked.some((n) => TD.laterDue(n, today))}
        onCheck={check}
        onLater={later}
        onDue={(day) => patch({ due: day }, (k, rest) => TASKS_TEXT.dueManyDone(k, TASKS_TEXT.dayShort(day), rest))}
        onWho={(who) => patch({ assignee: who }, (k, rest) => TASKS_TEXT.whoManyDone(k, personName(ws, who), rest))}
        onSpread={view && view.kind !== 'eisenhower' ? () => setSpreadIds(picked.map((n) => n.id)) : undefined}
        onAll={() => setPick(new Set(pickable.map((n) => n.id)))}
        onNone={() => setPick(new Set())}
        onEnd={end}
      />
      {at && (
        <div className="todo__pickmsg">
          <NoticeLine shown={o.shown} />
        </div>
      )}
      {spreadIds && view && (
        <SpreadDialog
          ws={ws}
          dispatch={dispatch}
          view={view}
          pick={spreadIds}
          start={view.plan ? Pn.settingsOf(view.plan) : undefined}
          name={view.name}
          onClose={() => setSpreadIds(null)}
          onDone={(text, undo) => {
            o.onMsg?.();
            setAt(true);
            o.noticeRaw({ text, undo });
            window.setTimeout(() => o.rootRef.current?.querySelector<HTMLElement>('.todo__pickmsg .note__undo')?.focus(), 0);
          }}
        />
      )}
    </div>
  ) : null;
  /** in der Auswahl und wählbar */
  const on = (n: Note) => !!pick && canPick(n);
  /** Wahl-Kästchen statt Haken (gleich in allen Ansichten) */
  const tick = (n: Note, t: string, className: string) => (
    <button type="button" role="checkbox" aria-checked={!!pick?.has(n.id)} tabIndex={-1} className={`${className} tdk__pick`} onClick={() => toggle(n.id)} title={TASKS_TEXT.pickRow(t)} aria-label={TASKS_TEXT.pickRow(t)}>
      <span aria-hidden="true">{pick?.has(n.id) ? '☑︎' : '☐︎'}</span>
    </button>
  );
  /** V298 (allgemeine Regel): Esc auf einer Zeile/Karte beendet die Auswahl wie Esc in der Leiste – Fokus auf „Mehrere …“ */
  const esc = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Escape' || !pick) return false;
    e.preventDefault();
    e.stopPropagation();
    end();
    return true;
  };
  return { pick, picked, on, toggle, tick, button, bar, esc, leave: () => setAt(false), msgHere: !!pick && at, mark: (n: Note) => (on(n) && pick!.has(n.id) ? ' is-picked' : '') };
}

export function TodoSheet(props: { ws: Workspace; dispatch: Dispatch<Action>; desk: string; sheetId: string; say: (t: string) => void; cmd?: SheetCmd | null }) {
  const { ws, dispatch, sheetId, say } = props;
  useFoldTick(ws);
  const v = No.viewById(ws, sheetId)!;
  const by = ws.profile?.name || undefined;
  const [filter, setFilter] = useState('');
  const pk = usePersonKeys(ws, dispatch, by, say);
  // V88: Rad-Wahl „Zeigen“ und „Ordnung“ je Sheet und Gerät merken
  const [show, setShowRaw] = useState<Show>(() => loadSheetPref(sheetId).show ?? 'open');
  const setShow = (s: Show) => (setShowRaw(s), saveSheetPref(sheetId, { show: s }));
  const [order, setOrderRaw] = useState<Sh.TodoOrder>(() => loadSheetPref(sheetId).order ?? 'own');
  const setOrder = (o: Sh.TodoOrder) => (setOrderRaw(o), saveSheetPref(sheetId, { order: o }));
  const [openDone, setOpenDone] = useState(false);
  const [card, setCard] = useState<string | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const { notice: noticeRaw, shown } = useNotice();
  const [moving, setMoving] = useState<string | null>(null);
  const [lockMsg, setLockMsg] = useState<{ note: string; boards: NoteView[] } | null>(null);
  // V285 (allgemeine Regel „Meldungen am Ort“, wie V284 im Notizblock): die Meldung steht dort, wo der Eintrag war bzw. ist
  const [msgSpot, setMsgSpot] = useState<{ id: string; at: number } | null>(null);

  const all = Sh.todoRows(ws, v, order, show);
  const rows = all.rows.filter((r) => Sh.matchesFilter(No.shownNote(r.note), filter) && pk.pass(r.note));
  const [atNew, setAtNew] = useState(false); // V285: Meldung zum Einfügen steht unter dem Feld „Neue Aufgabe …“
  const notice = (m: Notice, id?: string, here?: 'new') => {
    const at = id ? rows.findIndex((r) => r.note.id === id) : -1;
    setMsgSpot(id && at >= 0 ? { id, at } : null);
    setAtNew(here === 'new');
    tp.leave();
    noticeRaw(m);
  };
  // V285 (Enrico: Prüfliste als Aufgaben in E-Sources): mehrere Zeilen einfügen → je Zeile eine Aufgabe, mit Rückgängig
  const pasteMany = (e: ClipboardEvent<HTMLInputElement>) => {
    const items = Sh.pasteItems(Sh.tableText(e.clipboardData.getData('text/html')) || e.clipboardData.getData('text/plain'));
    if (!items.length) return;
    e.preventDefault();
    const ids = items.map(() => newId());
    items.forEach((it, k) => dispatch({ type: 'sheetAdd', view: sheetId, title: it.title, note: ids[k], by, ...(it.body ? { body: it.body } : {}) }));
    const text = SHEET_TEXT.pastedMany(items.length, v.name);
    say(text);
    // Rückgängig löscht nur die eben angelegten Aufgaben (nichts anderes, was inzwischen geschah); Fokus zurück ins Feld
    notice({ text, focus: '.todo__new input', undo: () => { for (const id of ids) dispatch({ type: 'noteDelete', id, keepChildren: true }); say(SHEET_TEXT.pastedBack(items.length)); } }, undefined, 'new');
  };
  const spot = Sh.noticeSpot(rows.map((r) => r.note.id), shown ? msgSpot : null);
  const msgRow = (k: string) => (
    <li key={k} className="todo__msgrow">
      <NoticeLine shown={shown} />
    </li>
  );
  const done = all.done.filter((n) => Sh.matchesFilter(No.shownNote(n), filter) && pk.pass(n));
  // V297/V298 (Mehrfachauswahl wie „Alle Aufgaben“, gleicher Aufbau – useTaskPick auch in Kanban und Matrix)
  const sheetRef = useRef<HTMLDivElement>(null);
  const tp = useTaskPick({
    ws, dispatch, sheetId, by, rootRef: sheetRef, notes: rows.map((r) => r.note), noticeRaw, shown,
    rowSel: (id) => `[data-row="${CSS.escape(id)}"]`,
    focusFirst: () => focusRow(),
    onMsg: () => (setMsgSpot(null), setAtNew(false)),
  });
  const { pick, toggle: togglePick } = tp;
  const focusRow = (id?: string) =>
    window.setTimeout(() => (listRef.current?.querySelector<HTMLElement>(id ? `[data-row="${id}"]` : '[data-row]') ?? newRef.current)?.focus({ preventScroll: true }), 0);

  // Fußleiste (S2): Home = Liste, Neue Aufgabe = Feld, Suche = Filter, go = Karte
  const seen = useRef(props.cmd?.n ?? 0);
  useEffect(() => {
    const c = props.cmd;
    if (!c || c.n === seen.current) return;
    seen.current = c.n;
    if (c.k === 'new') return void newRef.current?.focus();
    if (c.k === 'search') return void filterRef.current?.focus();
    if (c.k === 'go' && c.id) return setCard(c.id);
    setCard(null);
    focusRow();
  }, [props.cmd?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = (n: Note) => No.titleOf(No.shownNote(n)) || NOTE_TEXT.untitled;
  const toggle = (n: Note) => {
    const boards = Sh.lockOf(ws, n.id, sheetId);
    if (boards.length) {
      setLockMsg({ note: n.id, boards });
      return say(lockText(boards));
    }
    const wasDone = No.isFinished(n.state) || n.state === 'review';
    const rep = repeatDone(ws, n, title(n), dispatch, by);
    dispatch({ type: 'sheetDone', note: n.id, here: sheetId, by });
    if (rep) notice({ focus: cardSel(n.id), ...rep }, n.id);
    else if (!wasDone) notice({ focus: cardSel(n.id), text: SHEET_TEXT.doneMsg(title(n)), undo: () => dispatch({ type: 'sheetDone', note: n.id, here: sheetId, by }) }, n.id);
    say(wasDone ? SHEET_TEXT.uncheck(title(n)) : SHEET_TEXT.check(title(n)));
  };
  const remove = (n: Note) => {
    const before = v;
    dispatch({ type: 'sheetRemove', view: sheetId, note: n.id, by });
    notice({ focus: cardSel(n.id), text: SHEET_TEXT.removed(title(n)), undo: () => dispatch({ type: 'sheetRestore', view: before }) }, n.id);
  };
  const add = () => {
    if (!draft.trim()) return;
    dispatch({ type: 'sheetAdd', view: sheetId, title: draft, note: newId(), by });
    say(FIXED_TEXT.createdSay(draft.trim()));
    setDraft('');
  };
  const toBoard = (board: string) => {
    setLockMsg(null);
    dispatch({ type: 'padOpen', desk: props.desk, ref: { view: board }, ids: [newId(), newId(), newId()] });
  };
  const rowKey = (e: KeyboardEvent<HTMLElement>, n: Note) => {
    const ids = [...(listRef.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [])];
    const i = ids.indexOf(e.currentTarget);
    // V158: ohne eigene Reihenfolge bleibt Alt+↑/↓ beim Pad (kein preventDefault)
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.altKey && order === 'own' && v.ids.includes(n.id)) {
      e.preventDefault();
      const d = e.key === 'ArrowUp' ? -1 : 1;
      dispatch({ type: 'sheetShift', view: sheetId, note: n.id, by: d });
      say(SHEET_TEXT.moved(d));
      return focusRow(n.id);
    }
    if (e.key === 'ArrowDown' && !e.altKey) return void (e.preventDefault(), ids[i + 1]?.focus());
    if (e.key === 'ArrowUp' && !e.altKey) return void (e.preventDefault(), i > 0 ? ids[i - 1].focus() : newRef.current?.focus());
    if (e.key === 'Home') return void (e.preventDefault(), ids[0]?.focus());
    if (e.key === 'End') return void (e.preventDefault(), ids[ids.length - 1]?.focus());
    if (tp.esc(e)) return;
    if (e.key === ' ') return void (e.preventDefault(), tp.on(n) ? togglePick(n.id) : toggle(n));
    // V88 (F/K4): V = Verschieben nach … (Ziel-Sheet wählen)
    if (pk.onKey(e, n)) return;
    if ((e.key === 'v' || e.key === 'V') && !e.ctrlKey && !e.metaKey && !e.altKey) return void (e.preventDefault(), setMoving(n.id));
    if (e.key === 'F2') return void (e.preventDefault(), setEdit(n.id));
    if ((e.key === 'Delete' || e.key === 'Backspace') && v.ids.includes(n.id)) {
      e.preventDefault();
      remove(n);
      return void ids[i + 1 < ids.length ? i + 1 : i - 1]?.focus();
    }
  };
  const row = (n: Note, depth: number, dim = false) => {
    const t = title(n);
    const fin = No.isFinished(n.state) || n.state === 'review';
    const lock = Sh.lockOf(ws, n.id, sheetId);
    return (
      <li key={n.id} className={`todo__row${fin ? ' is-done' : ''}${dim ? ' is-dim' : ''}${pk.mark(n)}${pick?.has(n.id) && !fin ? ' is-picked' : ''}`} style={{ ['--depth' as string]: depth }}>
        {pk.picker(n, () => focusRow(n.id))}
        {pick && !fin ? (
          <button type="button" role="checkbox" aria-checked={pick.has(n.id)} tabIndex={-1} className="todo__tick tdk__pick" onClick={() => togglePick(n.id)} title={TASKS_TEXT.pickRow(t)} aria-label={TASKS_TEXT.pickRow(t)}>
            <span aria-hidden="true">{pick.has(n.id) ? '☑︎' : '☐︎'}</span>
          </button>
        ) : (
        <button
          type="button"
          role="checkbox"
          aria-checked={fin}
          tabIndex={-1}
          className={`todo__tick${lock.length ? ' is-locked' : ''}`}
          title={lock.length ? SHEET_TEXT.lockedHint(lock.map((b) => b.name).join(', ')) : fin ? SHEET_TEXT.uncheck(t) : SHEET_TEXT.check(t)}
          aria-label={lock.length ? SHEET_TEXT.lockedHint(lock.map((b) => b.name).join(', ')) : t}
          onClick={() => toggle(n)}
        >
          <Icon name={lock.length ? 'lock' : fin ? 'check' : 'tick'} size={lock.length ? 13 : 15} />
        </button>
        )}
        {edit === n.id ? (
          <input
            className="todo__edit"
            autoFocus
            defaultValue={t}
            aria-label={SHEET_TEXT.rename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const val = e.currentTarget.value.trim();
                if (val) dispatch({ type: 'taskRename', note: n.id, title: val, by });
                setEdit(null);
                focusRow(n.id);
              } else if (e.key === 'Escape') {
                e.stopPropagation();
                setEdit(null);
                focusRow(n.id);
              }
            }}
            onBlur={() => setEdit(null)}
          />
        ) : (
          <button type="button" data-row={n.id} className="todo__title" title={`${SHEET_TEXT.open(t)} – ${SHEET_TEXT.rowKeys}`} aria-label={pick && !fin ? TASKS_TEXT.pickState(t, pick.has(n.id)) : undefined} aria-describedby={`${sheetId}-rowkeys`} onClick={() => setCard(n.id)} onKeyDown={(e) => rowKey(e, n)}>
            {/* V143 (F-238 S8): Handschrift – Stift-Symbol, gedämpft, keine eigene Farbe; vorgelesen „Handschrift“ */}
            {Ink.hasInk(n) && <Icon name="pen" size={13} className="icon todo__ink" />}
            <span className="todo__text">{t}</span>
            {Ink.hasInk(n) && <span className="sr-only">, {INK_TEXT.listInk}</span>}
            <Signs ws={ws} n={n} />
            <span className="sr-only">, {fin ? NOTE_TEXT.states.done : NOTE_TEXT.states[No.stateOf(ws, n).state]}{lock.length ? `, ${lockText(lock)}` : ''}</span>
          </button>
        )}
      </li>
    );
  };
  const cardNote = card ? No.noteById(ws, card) : undefined;
  return (
    <div className="sheet sheet--todo" ref={sheetRef}>
      <SheetHead id={sheetId} filter={filter} onFilter={setFilter} show={show} onShow={setShow} onDown={() => focusRow()} filterRef={filterRef} who={pk.who} onWho={pk.setWho}>
        <ModeWheel
          id={`${sheetId}-order`}
          className="sheet__wheel"
          label={SHEET_TEXT.order}
          options={Sh.TODO_ORDERS.map((o) => ({ id: o, name: Sh.TODO_ORDER_NAME[o], icon: o === 'own' ? 'sort' : o === 'due' ? 'closed' : 'todo', hint: SHEET_TEXT.orderHint }))}
          value={order}
          onChange={(o) => setOrder(o as Sh.TodoOrder)}
        />
        {tp.button}
      </SheetHead>
      {tp.bar}
      <div className="todo__new">
        <Icon name="plus" size={14} />
        <input
          ref={newRef}
          value={draft}
          placeholder={SHEET_TEXT.newTask}
          aria-label={SHEET_TEXT.newTask}
          title={SHEET_TEXT.newTaskHint}
          onChange={(e) => setDraft(e.target.value)}
          onPaste={pasteMany}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.preventDefault(), add());
            else if (e.key === 'ArrowDown') (e.preventDefault(), focusRow());
          }}
        />
        {/* V143 (F-238): im Eingang direkt mit der Hand schreiben */}
        {In.isInbox(sheetId) && (
          <button type="button" className="todo__inkbtn" title={INK_TEXT.openHint} aria-label={INK_TEXT.parkInk} onClick={() => openInk()}>
            <Icon name="pen" size={14} />
          </button>
        )}
      </div>
      {atNew && <NoticeLine shown={shown} />}
      <span id={`${sheetId}-rowkeys`} className="sr-only">{SHEET_TEXT.rowKeys}</span>
      <span className="sr-only" role="status">{SHEET_TEXT.sheetInfo(all.rows.filter((r) => r.depth === 0).length, all.done.length)}</span>
      {rows.length ? (
        <ul className="todo__list" aria-label={`${v.name} – ${SHEET_TEXT.list}`} ref={listRef}>
          {rows.map((r, i) => (
            <Fragment key={r.note.id}>
              {spot.kind === 'before' && spot.at === i && msgRow('msg')}
              {row(r.note, r.depth, show === 'all' && (No.isFinished(r.note.state) || r.note.state === 'review'))}
              {/* V285 (Leitsatz „gleicher Aufbau“ wie V284 im Notizblock): „Verschieben nach …“ direkt unter dem Eintrag */}
              {moving === r.note.id && (
                <li className="todo__moverow">
                  <MoveToBar ws={ws} dispatch={dispatch} sheetId={sheetId} noteId={moving} say={say} notice={(m) => notice(m, r.note.id)} onClose={() => { const id = moving; setMoving(null); focusRow(id); }} />
                </li>
              )}
              {spot.kind === 'after' && spot.at === i && msgRow('msg')}
            </Fragment>
          ))}
          {spot.kind === 'end' && msgRow('msg')}
        </ul>
      ) : (
        filter || !In.isInbox(sheetId) ? (
          <p className="nblock__empty">{filter ? SHEET_TEXT.none : SHEET_TEXT.empty}</p>
        ) : (
          // V141 (K14 I7): leerer Eingang mit Erklärung des Kürzels
          <p className="nblock__empty" title={INBOX_TEXT.emptyHint}>
            {INBOX_TEXT.empty} <span className="lc__muted">{INBOX_TEXT.emptyHint}</span>
          </p>
        )
      )}
      {lockMsg && (
        <p className="sheet__msg" role="status">
          <Icon name="lock" size={12} /> {lockText(lockMsg.boards)}
          {lockMsg.boards.map((b) => (
            <button key={b.id} type="button" className="note__undo" onClick={() => toBoard(b.id)}>
              {lockMsg.boards.length > 1 ? `${SHEET_TEXT.toBoard}: ${b.name}` : SHEET_TEXT.toBoard}
            </button>
          ))}
          <button type="button" className="sheet__msgx" aria-label={SHEET_TEXT.cardClose} onClick={() => setLockMsg(null)}>
            <Icon name="close" size={11} />
          </button>
        </p>
      )}
      {moving && !rows.some((r) => r.note.id === moving) && (
        <MoveToBar ws={ws} dispatch={dispatch} sheetId={sheetId} noteId={moving} say={say} notice={(m) => notice(m)} onClose={() => { const id = moving; setMoving(null); focusRow(id); }} />
      )}
      {spot.kind === 'none' && !atNew && !tp.msgHere && <NoticeLine shown={shown} />}
      {show === 'open' && done.length > 0 && (
        <div className="todo__done">
          <button type="button" className="todo__donebtn" aria-expanded={openDone} title={SHEET_TEXT.doneHint} onClick={() => setOpenDone((o) => !o)}>
            <Icon name={openDone ? 'chevronDown' : 'chevronRight'} size={12} /> {SHEET_TEXT.doneCount(done.length)}
          </button>
          {openDone && (
            <ul className="todo__list" ref={undefined}>
              {done.map((n) => row(n, 0, true))}
            </ul>
          )}
        </div>
      )}
      {cardNote && (
        <CardWindow
          ws={ws}
          dispatch={dispatch}
          noteId={cardNote.id}
          where={v.name}
          sheetId={sheetId}
          say={say}
          onClose={() => {
            const id = cardNote.id;
            const cur = No.noteById(ws, id);
            if (cur && No.isEmptyDraft(ws, cur)) dispatch({ type: 'noteDiscard', id });
            setCard(null);
            focusRow(id);
          }}
        />
      )}
    </div>
  );
}
