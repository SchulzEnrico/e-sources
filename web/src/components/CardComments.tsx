/**
 * V122 (F-231 K7, T5): Kommentare und Aktivität im Kartenfenster – wie Trello. Ein Kommentar ist ein Eintrag der Spur
 * (Autor = Profilname, Zeit, „bearbeitet“); Rad „Zeigen“: Kommentare | Alles (Spur und Kommentare zusammen).
 * @Name erwähnt eine Person (hervorgehoben, „erwähnt: …“). Bearbeiten und Löschen mit Rückgängig am Ort.
 * Tastatur: Strg/⌘+Enter speichert, Esc bricht das Bearbeiten ab.
 */
import { type Dispatch, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { NoteEvent, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as Cm from '../workspace/comments';
import { COMMENT_TEXT as T, MAIL_TEXT, NOTE_TEXT, PAUSE_TEXT } from '../workspace/terms';
import { meId, personOfName, personsWithClaude } from '../workspace/persons';
import { PersonBadge } from './PersonChips';
import { newId } from '../workspace/workspace';
import { ModeWheel } from './ModeWheel';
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

/** Eingabe mit „@ Person …“; Strg/⌘+Enter speichert, Esc bricht ab (nur wenn `onCancel`). */
function Editor(props: { ws: Workspace; value: string; onChange: (v: string) => void; onSave: () => void; onCancel?: () => void; label: string; autoFocus?: boolean; restored?: boolean; onDiscard?: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // V306: Claude gehört dazu (auch in der Auswahl „@ Person …“)
  const persons = personsWithClaude(props.ws);
  // V306 (Enrico 11:45 „Namen hinter dem @ in ganzer Länge als Vorauswahl“): Vorschläge direkt unter dem Feld
  const listId = useId();
  const [caret, setCaret] = useState<number | null>(null);
  const [pick, setPick] = useState(0);
  const [shut, setShut] = useState<number | null>(null); // Esc: für diese „@“-Stelle geschlossen
  const mq = caret === null ? null : Cm.mentionQuery(props.value, caret);
  const hits = mq && shut !== mq.start ? Cm.mentionMatches(persons, mq.q) : [];
  const open = !!mq && shut !== mq.start && (hits.length > 0 || mq.q.trim().length > 0);
  const sel = Math.min(pick, Math.max(0, hits.length - 1));
  const track = () => {
    const el = ref.current;
    setCaret(el && document.activeElement === el ? el.selectionStart : null);
  };
  const take = (name: string) => {
    if (!mq || caret === null) return;
    const r = Cm.applyMention(props.value, caret, mq.start, name);
    props.onChange(r.text);
    setPick(0);
    window.setTimeout(() => {
      const el = ref.current;
      el?.focus();
      el?.setSelectionRange(r.caret, r.caret);
      setCaret(r.caret);
    }, 0);
  };
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (open && hits.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') return void (e.preventDefault(), setPick((sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length));
      if ((e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey) || (e.key === 'Tab' && !e.shiftKey)) return void (e.preventDefault(), take(hits[sel].name));
    }
    if (open && e.key === 'Escape') return void (e.preventDefault(), e.stopPropagation(), setShut(mq!.start));
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) (e.preventDefault(), props.onSave());
    else if (e.key === 'Escape' && props.onCancel) (e.preventDefault(), e.stopPropagation(), props.onCancel());
  };
  const insert = (name: string) => {
    const el = ref.current;
    const v = props.value;
    const at = el?.selectionStart ?? v.length;
    const pre = v.slice(0, at);
    const ins = `${pre && !/\s$/.test(pre) ? ' ' : ''}@${name} `;
    props.onChange(pre + ins + v.slice(at));
    window.setTimeout(() => {
      el?.focus();
      el?.setSelectionRange(at + ins.length, at + ins.length);
    }, 0);
  };
  return (
    <div className="kcm__edit">
      {props.restored && props.value && <DraftMark onDiscard={props.onDiscard} />}
      <textarea
        ref={ref}
        rows={2}
        value={props.value}
        placeholder={T.ph}
        aria-label={props.label}
        title={T.hint}
        autoFocus={props.autoFocus}
        maxLength={Cm.COMMENT_MAX}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && hits.length ? `${listId}-${sel}` : undefined}
        onChange={(e) => {
          props.onChange(e.target.value);
          setCaret(e.target.selectionStart);
          setPick(0);
          setShut(null);
        }}
        onKeyDown={key}
        onKeyUp={(e) => !['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key) && track()}
        onClick={track}
        onFocus={track}
        onBlur={() => window.setTimeout(track, 150)}
      />
      {open && (
        <div className="kcm__suggest">
          {hits.length ? (
            <ul id={listId} role="listbox" aria-label={T.suggest}>
              {hits.map((p, i) => (
                <li
                  key={p.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === sel}
                  className={i === sel ? 'is-sel' : undefined}
                  onMouseDown={(e) => (e.preventDefault(), take(p.name))}
                  onMouseEnter={() => setPick(i)}
                >
                  <PersonBadge person={p} size={18} /> <span>{p.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="kcm__suggest-none" role="status">{T.suggestNone(mq!.q.trim())}</p>
          )}
          {hits.length > 0 && <p className="kcm__suggest-keys" aria-hidden="true">{T.suggestKeys}</p>}
          <span className="sr-only" role="status" aria-live="polite">{hits.length ? T.suggestCount(hits.length) : ''}</span>
        </div>
      )}
      <div className="kcm__bar">
        <button type="button" className="help__run" disabled={!props.value.trim()} onClick={props.onSave}>
          {T.save}
        </button>
        {persons.length > 0 && (
          <select
            className="kcm__mention"
            value=""
            aria-label={T.mention}
            title={T.mentionHint}
            onChange={(e) => {
              const p = persons.find((x) => x.id === e.target.value);
              if (p) insert(p.name);
            }}
          >
            <option value="">{T.mention}</option>
            {persons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        {props.onCancel && (
          <button type="button" className="help__run" onClick={props.onCancel}>
            {T.cancel}
          </button>
        )}
      </div>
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
              <button type="button" className="note__undo" aria-label={T.editOf(who)} onClick={() => setEditing({ cid: e.id!, text: e.text ?? '' })}>
                {T.edit}
              </button>
              <button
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
            </span>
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
      {list.length ? <ul className="kcm__list">{list.map(row)}</ul> : <p className="lc__muted">{all ? T.noneAll : T.none}</p>}
    </section>
  );
}
