/**
 * V307 (Übergabe V306 Vorschlag a, Leitsatz „weitestgehend gleicher Aufbau“): ein Baustein für jedes Feld, in dem man
 * Kommentare oder Erwähnungen schreibt. Hinter „@“ erscheinen die Namen in ganzer Länge mit Kennzeichen direkt unter
 * dem Feld (V306, Enrico 11:45); Pfeiltasten wählen, Enter/Tab übernimmt, Esc schließt die Liste für diese Stelle.
 * Dazu die Auswahl „@ Person …“ in der Leiste. Enter speichert, Umschalt+Enter macht einen Absatz (V312), Esc bricht ab (nur mit `onCancel`).
 */
import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from 'react';
import type { Workspace } from '../workspace/types';
import * as Cm from '../workspace/comments';
import { COMMENT_TEXT as T } from '../workspace/terms';
import { mentionPersons } from '../workspace/mentionScope';
import { PersonBadge } from './PersonChips';

export interface MentionFieldProps {
  ws: Workspace;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onCancel?: () => void;
  label: string;
  placeholder?: string;
  title?: string;
  autoFocus?: boolean;
  maxLength?: number;
  rows?: number;
  /** Knöpfe vor bzw. nach der Auswahl „@ Person …“ in der Leiste unter dem Feld (z. B. Speichern, Abbrechen). */
  before?: ReactNode;
  after?: ReactNode;
}

export function MentionField(props: MentionFieldProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // V306: Claude gehört dazu (auch in der Auswahl „@ Person …“)
  const persons = mentionPersons(props.ws);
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
    // V312 (Enrico 14:09): Enter speichert, Umschalt+Enter macht einen Absatz (Strg/⌘+Enter speichert weiterhin)
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.nativeEvent.isComposing) (e.preventDefault(), props.onSave());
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
    <>
      <textarea
        ref={ref}
        rows={props.rows ?? 2}
        value={props.value}
        placeholder={props.placeholder ?? T.ph}
        aria-label={props.label}
        title={props.title ?? T.hint}
        autoFocus={props.autoFocus}
        maxLength={props.maxLength}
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
        {props.before}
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
        {props.after}
      </div>
    </>
  );
}
