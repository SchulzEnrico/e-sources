/**
 * V289 (F-273, Vorschlag Claude – Notizen → Tasks): In den Details einer Notiz mit offenen Punkten ☐ der Knopf
 * „n Punkte als Aufgaben …“. Er öffnet am Ort eine Auswahl der Aufgaben-Sheets (wie „+ Dokument …“: Suchfeld, Pfeile,
 * Enter, Esc schließt nur die Auswahl) und legt je offenen Punkt eine Aufgabe an – mit Verweis zurück auf die Notiz.
 * Die Meldung steht am Ort, mit „Rückgängig“; der Fokus bleibt auf dem Knopf (Regel „Fokus zurück zum Auslöser“).
 * Aufbau und Aussehen wie die Dokument-Zeile darüber (Leitsatz „weitestgehend gleicher Aufbau“).
 */
import { type Dispatch, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Note, NoteView, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as NT from '../workspace/noteTasks';
import { newId } from '../workspace/workspace';
import { NOTE_DOCS_TEXT as TX } from '../workspace/terms';
import { personById } from '../workspace/persons';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
// wie KIND_ICON in SheetViews (hier eigen, um keinen Kreis-Import zu bauen)
const KIND_ICON = { block: 'note', todo: 'todo', kanban: 'kanban', eisenhower: 'matrix' } as const;

export function NoteTaskOut({ ws, note, dispatch, by }: { ws: Workspace; note: Note; dispatch: Dispatch<Action>; by?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  // V291 (F-273): Rad „Mitgeben“ – Fälligkeit/Zuständig der Notiz wahlweise an die neuen Aufgaben
  const [carry, setCarry] = useState<NT.Carry>('none');
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const undoBtn = useRef<HTMLButtonElement>(null);
  const msgEl = useRef<HTMLSpanElement>(null);
  const want = useRef(0);
  // Regel „Fokus geht nie verloren“ (V290): Das Anlegen ändert die Notiz erst in einem späteren Zeichnen – verschwindet
  // der Knopf dabei, setzt jedes Zeichnen im kurzen Fenster danach den Fokus nach (Knopf, sonst Rückgängig, sonst Meldung).
  useEffect(() => {
    if (!want.current) return;
    if (Date.now() - want.current > 800) {
      want.current = 0;
      return;
    }
    const t = btn.current ?? undoBtn.current ?? msgEl.current;
    if (t && document.activeElement !== t) t.focus({ preventScroll: true });
  });
  const refTitle = (id: string) => {
    const n = No.noteById(ws, id);
    return n ? No.titleOf(n) : undefined;
  };
  // V290 (F-273 Rückweg): Punkte, die schon auf ihre Aufgabe verweisen, zählen nicht mehr
  const points = NT.openPoints(note.text ?? '', refTitle, (id) => NT.isTaskNote(ws, id));
  if (!points.length && !msg) return null;
  const targets = open ? NT.taskTargets(ws, note.id, q) : [];
  const carries = NT.carryChoices(note);
  const how: NT.Carry = carries.includes(carry) ? carry : 'none';
  const who = note.assignee ? (personById(ws, note.assignee)?.name ?? '') : '';
  const due = note.due ? `${note.due.slice(8, 10)}.${note.due.slice(5, 7)}.${note.dueTime ? ` ${note.dueTime}` : ''}` : '';
  // Regel „Fokus geht nie verloren“: zurück auf den Knopf – ist er weg (alle Punkte übernommen), auf „Rückgängig“ bzw. die Meldung
  const back = () => {
    want.current = Date.now();
    window.setTimeout(() => (btn.current ?? undoBtn.current ?? msgEl.current)?.focus(), 0);
  };
  const close = () => {
    setOpen(false);
    setQ('');
    back();
  };
  const take = (v: NoteView) => {
    const { add, skip, skipIds } = NT.splitPoints(ws, v, points);
    setOpen(false);
    setQ('');
    back();
    const body = NT.pointBody(TX.ptFrom, No.titleOf(note), note.id);
    const ids = add.map(() => newId());
    add.forEach((title, k) => dispatch({ type: 'sheetAdd', view: v.id, title, note: ids[k], body, bodyMd: true, by }));
    const patch = NT.carryPatch(note, how);
    if (Object.keys(patch).length) for (const id of ids) dispatch({ type: 'noteEdit', id, patch, by });
    // V290 (F-273 Rückweg): jeder übernommene Punkt verweist in der Notiz auf seine Aufgabe – auch die schon vorhandenen
    const links: NT.PointLink[] = [
      ...add.map((title, k) => ({ key: title.toLowerCase(), id: ids[k], title })),
      ...skip.map((title, k) => ({ key: title.toLowerCase(), id: skipIds[k], title })),
    ];
    const was = NT.linkPoints(note.text ?? '', links, refTitle).back;
    if (Object.keys(was).length) dispatch({ type: 'notePointsLink', id: note.id, links, by });
    const unlink = () => {
      if (Object.keys(was).length) dispatch({ type: 'notePointsBack', id: note.id, back: was, by });
    };
    if (!add.length) {
      return setMsg({
        text: TX.ptAllThere(v.name) + (Object.keys(was).length ? ` ${TX.ptLinked}` : ''),
        undo: Object.keys(was).length
          ? () => {
              unlink();
              setMsg({ text: TX.ptUnlinked });
              back();
            }
          : undefined,
      });
    }
    setMsg({
      text: TX.ptDone(add.length, v.name, skip.length) + (Object.keys(was).length ? ` ${TX.ptLinked}` : ''),
      // Rückgängig nimmt die eben angelegten Aufgaben heraus und gibt den Punkten ihren Wortlaut zurück; Fokus auf den Knopf
      undo: () => {
        unlink();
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
    // das Rad dreht selbst mit den Pfeilen
    if ((e.target as HTMLElement).closest?.('.mwheel')) return;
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
          {carries.length > 0 && (
            <div className="ntasks__carry">
              <span className="ntasks__carrylabel" aria-hidden="true">
                {TX.ptCarry}
              </span>
              <ModeWheel
                label={TX.ptCarryHint}
                value={how}
                onChange={(c) => setCarry(c as NT.Carry)}
                options={carries.map((c) => ({ id: c, name: TX.ptCarryName(c, due, who), hint: TX.ptCarryOpt[c] }))}
              />
            </div>
          )}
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
        <span ref={msgEl} className="ndocs__msg" role="status" tabIndex={-1}>
          {msg.text}
          {msg.undo && (
            <button ref={undoBtn} type="button" onClick={msg.undo}>
              {TX.undo}
            </button>
          )}
        </span>
      )}
    </div>
  );
}
