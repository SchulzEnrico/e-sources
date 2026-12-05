/**
 * V289 (F-273, Vorschlag Claude – Notizen → Tasks): In den Details einer Notiz mit offenen Punkten ☐ der Knopf
 * „n Punkte als Aufgaben …“. Er öffnet am Ort eine Auswahl der Aufgaben-Sheets (wie „+ Dokument …“: Suchfeld, Pfeile,
 * Enter, Esc schließt nur die Auswahl) und legt je offenen Punkt eine Aufgabe an – mit Verweis zurück auf die Notiz.
 * Die Meldung steht am Ort, mit „Rückgängig“; der Fokus bleibt auf dem Knopf (Regel „Fokus zurück zum Auslöser“).
 * Aufbau und Aussehen wie die Dokument-Zeile darüber (Leitsatz „weitestgehend gleicher Aufbau“).
 */
import { type Dispatch, type KeyboardEvent, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, NoteView, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as NT from '../workspace/noteTasks';
import { newId } from '../workspace/workspace';
import { NOTE_DOCS_TEXT as TX } from '../workspace/terms';
import { Icon } from './Icon';
// wie KIND_ICON in SheetViews (hier eigen, um keinen Kreis-Import zu bauen)
const KIND_ICON = { block: 'note', todo: 'todo', kanban: 'kanban', eisenhower: 'matrix' } as const;

export function NoteTaskOut({ ws, note, dispatch, by }: { ws: Workspace; note: Note; dispatch: Dispatch<Action>; by?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const refTitle = (id: string) => {
    const n = No.noteById(ws, id);
    return n ? No.titleOf(n) : undefined;
  };
  const points = NT.openPoints(note.text ?? '', refTitle);
  if (!points.length && !msg) return null;
  const targets = open ? NT.taskTargets(ws, note.id, q) : [];
  const back = () => window.setTimeout(() => btn.current?.focus(), 0);
  const close = () => {
    setOpen(false);
    setQ('');
    back();
  };
  const take = (v: NoteView) => {
    const { add, skip } = NT.splitPoints(ws, v, points);
    setOpen(false);
    setQ('');
    back();
    if (!add.length) return setMsg({ text: TX.ptAllThere(v.name) });
    const body = NT.pointBody(TX.ptFrom, No.titleOf(note), note.id);
    const ids = add.map(() => newId());
    add.forEach((title, k) => dispatch({ type: 'sheetAdd', view: v.id, title, note: ids[k], body, bodyMd: true, by }));
    setMsg({
      text: TX.ptDone(add.length, v.name, skip.length),
      // Rückgängig nimmt nur die eben angelegten Aufgaben heraus; Fokus zurück auf den Knopf
      undo: () => {
        for (const id of ids) dispatch({ type: 'noteDelete', id, keepChildren: true });
        setMsg({ text: TX.ptBack(add.length) });
        back();
      },
    });
  };
  const listKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return close();
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const btns = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    if (!btns.length) return;
    e.preventDefault();
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    btns[Math.max(0, Math.min(btns.length - 1, e.key === 'ArrowDown' ? i + 1 : i - 1))]?.focus();
  };
  return (
    <div className="ndocs ntasks" role="group" aria-label={TX.ptAddHint}>
      {points.length > 0 && (
        <button ref={btn} type="button" className="ndocs__add" onClick={() => (open ? close() : setOpen(true))} aria-expanded={open} title={TX.ptAddHint}>
          <Icon name="todo" size={13} /> {TX.ptAdd(points.length)}
        </button>
      )}
      {open && (
        <div className="ndocs__pick" onKeyDown={listKey}>
          <span className="ntasks__head">{TX.ptPick}</span>
          <input
            autoFocus
            type="search"
            value={q}
            placeholder={TX.ptFind}
            aria-label={TX.ptFind}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && targets[0]) {
                e.preventDefault();
                take(targets[0]);
              }
            }}
          />
          <ul ref={list} className="ndocs__list">
            {targets.length === 0 && <li className="ndocs__none">{TX.ptNone}</li>}
            {targets.map((v) => {
              const s = NT.splitPoints(ws, v, points);
              const here = No.idsIn(v).includes(note.id);
              return (
                <li key={v.id}>
                  <button type="button" onClick={() => take(v)} aria-label={TX.ptRow(v.name, s.add.length, s.skip.length)}>
                    <Icon name={KIND_ICON[v.kind]} size={13} /> {v.name}
                    <span className="ndocs__kind">
                      {TX.ptRow('', s.add.length, s.skip.length).replace(/^: /, '')}
                      {here ? ` · ${TX.ptHere}` : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {msg && (
        <span className="ndocs__msg" role="status">
          {msg.text}
          {msg.undo && (
            <button type="button" onClick={msg.undo}>
              {TX.undo}
            </button>
          )}
        </span>
      )}
    </div>
  );
}
