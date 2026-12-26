/**
 * V122 (F-231 K7, T5): Kommentare und Aktivität im Kartenfenster – wie Trello. Ein Kommentar ist ein Eintrag der Spur
 * (Autor = Profilname, Zeit, „bearbeitet“); Rad „Zeigen“: Kommentare | Alles (Spur und Kommentare zusammen).
 * @Name erwähnt eine Person (hervorgehoben, „erwähnt: …“). Bearbeiten und Löschen mit Rückgängig am Ort.
 * Tastatur: Strg/⌘+Enter speichert, Esc bricht das Bearbeiten ab.
 */
import { type Dispatch, type ReactNode, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { NoteEvent, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as Cm from '../workspace/comments';
import { COMMENT_TEXT as T, MAIL_TEXT, NOTE_TEXT, PAUSE_TEXT } from '../workspace/terms';
import { meId, personOfName } from '../workspace/persons';
import { PersonBadge } from './PersonChips';
import { newId } from '../workspace/workspace';
import { ModeWheel } from './ModeWheel';
import { MentionField } from './MentionField';
import { Icon } from './Icon';
import { useKeptDraft } from './useKeptDraft';
import { DraftMark } from './DraftMark';
import * as Dr from '../workspace/drafts';

const when = (at: number) => new Date(at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function Body({ ws, text }: { ws: Workspace; text: string }) {
  const parts = Cm.splitMentions(ws, text);
  return (
    <span className="kcm__text">
      {parts.map((x, i) =>
        x.person ? (
          <strong key={i} className="kcm__at">
            {x.text}
          </strong>
        ) : (
          <span key={i}>{x.text}</span>
        ),
      )}
    </span>
  );
}

/** Eingabe mit „@ Person …“ – V307: Feld und Vorschläge aus dem Baustein `MentionField` (überall gleich). */
function Editor(props: { ws: Workspace; value: string; onChange: (v: string) => void; onSave: () => void; onCancel?: () => void; label: string; autoFocus?: boolean; restored?: boolean; onDiscard?: () => void; saveLabel?: string; saveHint?: string; extra?: ReactNode }) {
  return (
    <div className="kcm__edit">
      {props.restored && props.value && <DraftMark onDiscard={props.onDiscard} />}
      <MentionField
        ws={props.ws}
        value={props.value}
        onChange={props.onChange}
        onSave={props.onSave}
        onCancel={props.onCancel}
        label={props.label}
        autoFocus={props.autoFocus}
        maxLength={Cm.COMMENT_MAX}
        before={
          <>
            <button type="button" className="help__run" disabled={!props.value.trim()} title={props.saveHint} onClick={props.onSave}>
              {props.saveLabel ?? T.save}
            </button>
            {props.extra}
          </>
        }
        after={
          props.onCancel && (
            <button type="button" className="help__run" onClick={props.onCancel}>
              {T.cancel}
            </button>
          )
        }
      />
    </div>
  );
}

export function CardComments(props: { ws: Workspace; dispatch: Dispatch<Action>; noteId: string; say: (t: string) => void }) {
  const { ws, dispatch, noteId, say } = props;
  const n = No.noteById(ws, noteId);
  // V303: ungespeicherte Eingaben überleben das Neuladen (je Notiz im Gerätespeicher, gekennzeichnet als Entwurf)
  const kept = useKeptDraft(Dr.commentDraftKey(noteId));
  const draft = kept.value;
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState<{ cid: string; text: string; restored?: boolean } | null>(null);
  // V312 (Enrico 13:56): Antwort auf einen fremden Kommentar – danach gelesen bzw. erledigt
  const [replying, setReplying] = useState<{ cid: string; text: string } | null>(null);
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  // V303: Bearbeiten eines Kommentars ebenso sichern – nach dem Neuladen geht das Bearbeiten mit dem Entwurf weiter
  useEffect(() => {
    const all = Dr.readDrafts();
    const pre = Dr.commentDraftKey(noteId) + ':';
    const k = Object.keys(all).find((x) => x.startsWith(pre));
    if (k) setEditing({ cid: k.slice(pre.length), text: all[k].v, restored: true });
  }, [noteId]);
  const editTo = (cid: string, text: string) => (setEditing({ cid, text }), Dr.keepDraft(Dr.commentDraftKey(noteId, cid), text));
  const editEnd = (cid: string) => (setEditing(null), Dr.dropDraft(Dr.commentDraftKey(noteId, cid)));
  const box = useRef<HTMLElement>(null);
  if (!n) return null;
  const by = ws.profile?.name || undefined;
  const tell = (text: string, undo?: () => void) => (setMsg({ text, undo }), say(text));
  const list = Cm.activityOf(n, all);
  const count = Cm.commentsOf(n).length;
  const save = () => {
    const t = draft.trim();
    if (!t) return;
    const cid = newId();
    dispatch({ type: 'commentAdd', id: noteId, text: t, cid, by });
    kept.clear();
    tell(T.added, () => dispatch({ type: 'commentDelete', id: noteId, cid }));
  };
  /** V312: Antwort speichern; der beantwortete Kommentar gilt als gelesen bzw. erledigt (Rückgängig nimmt beides zurück). */
  const reply = (e: NoteEvent, done: boolean) => {
    const t = (replying?.text ?? '').trim();
    if (!t || !e.id) return;
    const cid = newId();
    const me = meId(ws);
    const wasSeen = Cm.isSeenBy(e, me);
    const wasDone = Cm.isDoneBy(e, me);
    dispatch({ type: 'commentAdd', id: noteId, text: t, cid, by });
    dispatch({ type: 'commentSeen', id: noteId, cid: e.id, on: true });
    if (done) dispatch({ type: 'commentDone', id: noteId, cid: e.id, on: true });
    setReplying(null);
    tell(done ? T.repliedDone : T.repliedRead, () => {
      dispatch({ type: 'commentDelete', id: noteId, cid });
      if (done && !wasDone) dispatch({ type: 'commentDone', id: noteId, cid: e.id!, on: false });
      if (!wasSeen) dispatch({ type: 'commentSeen', id: noteId, cid: e.id!, on: false });
    });
    focusOf(e.id);
  };
  const focusOf = (cid: string) => window.setTimeout(() => box.current?.querySelector<HTMLElement>(`[data-cm="${cid}"] button`)?.focus(), 0);
  const row = (e: NoteEvent, i: number) => {
    if (e.what !== 'comment') {
      const st = e.what === 'state' && e.detail ? (NOTE_TEXT.states[e.detail] ?? e.detail) : e.detail;
      return (
        <li key={`ev-${e.at}-${i}`} className="kcm__ev">
          <span className="kcm__meta">
            {e.by || T.me} · {when(e.at)}
          </span>{' '}
          {T.events[e.what] ?? e.what}
          {st ? ` ${e.what === 'state' ? '→ ' : ''}${st}` : ''}
        </li>
      );
    }
    const who = e.by || T.me;
    const ment = Cm.mentionsIn(ws, e.text ?? '');
    // V304 (Enrico 10:17): eine Erwähnung an mich läuft, bis ich sie hier (oder in den Mitteilungen) erledige
    const me = meId(ws);
    const myName = (ws.profile?.name ?? '').trim().toLocaleLowerCase('de');
    const forMe = ment.some((p) => p.id === me || p.me || (!!myName && p.name.trim().toLocaleLowerCase('de') === myName));
    const done = Cm.isDoneBy(e, me);
    // V312 (Enrico 13:57/13:58 „das sollte immer nur der Eigentümer können“): allgemeine Regel – Bearbeiten und Löschen nur
    // beim eigenen Kommentar; bei fremden (Claude, andere Personen) stattdessen „Antworten“
    const fold = (s?: string) => (s ?? '').trim().toLocaleLowerCase('de');
    const own = !e.by || (!!by && fold(e.by) === fold(by));
    return (
      <li key={e.id} className="kcm__item" data-cm={e.id}>
        <span className="kcm__meta">
          {/* V306: Kennzeichen des Verfassers statt Sprechblase – wie in Mitteilungen und Laufband */}
          <PersonBadge person={personOfName(ws, e.by)} size={16} /> <strong>{who}</strong> · {when(e.at)}
          {e.edited ? ` · ${T.edited}` : ''}
        </span>
        {editing && editing.cid === e.id ? (
          <Editor
            ws={ws}
            autoFocus
            label={T.editOf(who)}
            value={editing.text}
            restored={editing.restored}
            onDiscard={() => (editEnd(e.id!), focusOf(e.id!))}
            onChange={(text) => editTo(e.id!, text)}
            onCancel={() => (editEnd(e.id!), focusOf(e.id!))}
            onSave={() => {
              if (!editing) return;
              const old = e.text ?? '';
              if (editing.text.trim() && editing.text.trim() !== old) {
                dispatch({ type: 'commentEdit', id: noteId, cid: e.id!, text: editing.text });
                tell(T.changed, () => dispatch({ type: 'commentEdit', id: noteId, cid: e.id!, text: old }));
              }
              editEnd(e.id!);
              focusOf(e.id!);
            }}
          />
        ) : (
          <>
            <Body ws={ws} text={e.text ?? ''} />
            {ment.length > 0 && <span className="lc__muted kcm__ment">{T.mentions(ment.map((p) => p.name).join(', '))}</span>}
            <span className="kcm__acts">
              {forMe && (
                <button
                  type="button"
                  className={`note__undo kcm__done${done ? ' is-done' : ''}`}
                  aria-pressed={done}
                  title={MAIL_TEXT.commentDoneHint}
                  onClick={() => {
                    dispatch({ type: 'commentDone', id: noteId, cid: e.id!, on: !done });
                    if (!done) tell(MAIL_TEXT.doneSaid(T.head), () => dispatch({ type: 'commentDone', id: noteId, cid: e.id!, on: false }));
                  }}
                >
                  {done ? `${MAIL_TEXT.commentDoneMark} · ${MAIL_TEXT.commentReopen}` : MAIL_TEXT.commentDone}
                </button>
              )}
              {!own && (
                <button type="button" className="note__undo" aria-label={T.replyOf(who)} aria-expanded={replying?.cid === e.id} onClick={() => setReplying(replying?.cid === e.id ? null : { cid: e.id!, text: `@${who} ` })}>
                  {T.reply}
                </button>
              )}
              {own && (
              <button type="button" className="note__undo" aria-label={T.editOf(who)} onClick={() => setEditing({ cid: e.id!, text: e.text ?? '' })}>
                {T.edit}
              </button>
              )}
              {own && (
              <button data-del=""
                type="button"
                className="note__undo"
                aria-label={T.delOf(who)}
                onClick={() => {
                  dispatch({ type: 'commentDelete', id: noteId, cid: e.id! });
                  tell(T.deleted, () => dispatch({ type: 'commentPut', id: noteId, ev: e }));
                  window.setTimeout(() => box.current?.querySelector<HTMLElement>('textarea')?.focus(), 0);
                }}
              >
                {T.del}
              </button>
              )}
            </span>
            {/* V312: Antwortfeld direkt unter dem Kommentar (am Ort), zwei Wege zum Speichern */}
            {replying?.cid === e.id && (
              <Editor
                ws={ws}
                autoFocus
                label={T.replyOf(who)}
                value={replying?.text ?? ""}
                onChange={(text) => setReplying({ cid: e.id!, text })}
                onCancel={() => (setReplying(null), focusOf(e.id!))}
                onSave={() => reply(e, false)}
                saveLabel={T.replyRead}
                saveHint={T.replyReadHint}
                extra={
                  <button type="button" className="help__run" disabled={!replying?.text.trim()} title={T.replyDoneHint} onClick={() => reply(e, true)}>
                    {T.replyDone}
                  </button>
                }
              />
            )}
          </>
        )}
      </li>
    );
  };
  return (
    <section className="cardwin__comments kcm" aria-label={`${T.head}, ${T.count(count)}`} ref={box}>
      <div className="kcm__head">
        <p className="cardwin__checkhead">
          <Icon name="comment" size={12} /> <strong>{T.head}</strong> <span>{count}</span>
        </p>
        <ModeWheel
          id={`${noteId}-cmshow`}
          className="sheet__wheel"
          label={T.wheel}
          options={[
            { id: 'c', name: T.onlyComments, icon: 'comment', hint: T.onlyHint },
            { id: 'a', name: T.all, icon: 'recent', hint: T.allHint },
          ]}
          value={all ? 'a' : 'c'}
          onChange={(x) => setAll(x === 'a')}
        />
      </div>
      <Editor ws={ws} label={T.label} value={draft} onChange={kept.set} onSave={save} restored={kept.restored} onDiscard={kept.clear} />
      {msg && (
        <p className="sheet__msg" role="status">
          {msg.text}
          {msg.undo && (
            <button type="button" className="note__undo" onClick={() => (msg.undo?.(), setMsg(null))}>
              {PAUSE_TEXT.undo}
            </button>
          )}
        </p>
      )}
      {list.length ? <ul className="kcm__list" tabIndex={0} aria-label={`${T.head}, ${T.count(count)}`}>{list.map(row)}</ul> : <p className="lc__muted">{all ? T.noneAll : T.none}</p>}
    </section>
  );
}
