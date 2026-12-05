/**
 * V192 (F-148 D1-Reste, Doc „V188 – Word und Excel“, W2/W8/W13):
 * - `NoteDocChips`: Dokumente an einer Notiz als Chips – Klick öffnet, × löst den Verweis (Rückgängig am Ort),
 *   „+ Dokument …“ hängt ein abgelegtes Dokument an, Ziehen eines Dokuments auf die Notiz ebenso.
 * - `DocsList`: Liste aller Dokumente im Cockpit „Notizen“ (Filter „Dokumente“) – Enter öffnet, Ziehen hängt an.
 * Öffnen läuft über das Fenster-Ereignis `DOC_OPEN_EVENT` (App zeigt das Dokument-Fenster).
 */
import { uiLocale } from '../workspace/lang';
import { type DragEvent, type KeyboardEvent, useRef, useState } from 'react';
import type { Dispatch, MutableRefObject } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { DocFile } from '../workspace/docs';
import type { Note, Workspace } from '../workspace/types';
import * as Dc from '../workspace/docs';
import { DOC_TEXT, NOTE_DOCS_TEXT as TX } from '../workspace/terms';
import { Icon } from './Icon';

export const openDoc = (id: string) => window.dispatchEvent(new CustomEvent(Dc.DOC_OPEN_EVENT, { detail: id }));
const kindName = (d: DocFile) => DOC_TEXT.kinds[d.kind] ?? d.kind;
const hasDoc = (e: DragEvent) => [...e.dataTransfer.types].includes(Dc.DOC_DRAG);
export const dragDoc = (e: DragEvent, d: DocFile) => {
  e.dataTransfer.setData(Dc.DOC_DRAG, d.id);
  e.dataTransfer.setData('text/plain', d.name);
  e.dataTransfer.effectAllowed = 'copyLink';
};

export function NoteDocChips({ ws, note, dispatch, by, dropRef }: { ws: Workspace; note: Note; dispatch: Dispatch<Action>; by?: string; dropRef?: MutableRefObject<((id: string) => void) | null> }) {
  const docs = Dc.docsOfNote(ws, note);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const [over, setOver] = useState(false);
  const addBtn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const choices = adding ? Dc.docsToAttach(ws, note, q) : [];
  const setAttach = (attach: Note['attach']) => dispatch({ type: 'noteEdit', id: note.id, patch: { attach }, by });
  const attach = (d: DocFile) => {
    setAttach(Dc.attachDocRef(note, d));
    setMsg({ text: TX.attached(d.name) });
    setAdding(false);
    setQ('');
    window.setTimeout(() => addBtn.current?.focus(), 0);
  };
  // V278 (Prüfliste 20): die ganze Notiz nimmt ein gezogenes Dokument an – angehängt wird hier, mit Meldung am Ort
  if (dropRef)
    dropRef.current = (id: string) => {
      const d = Dc.docById(ws, id);
      if (d) attach(d);
    };
  const newDoc = (kind: Dc.DocNewRequest['kind']) => {
    setAdding(false);
    setQ('');
    window.dispatchEvent(new CustomEvent<Dc.DocNewRequest>(Dc.DOC_NEW_EVENT, { detail: { kind, attachTo: note.id } }));
  };
  const detach = (d: DocFile) => {
    const before = note.attach;
    setAttach(Dc.detachDocRef(note, d.id));
    setMsg({ text: TX.detached(d.name), undo: () => (setAttach(before), setMsg(null)) });
  };
  const listKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setAdding(false);
      addBtn.current?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const btns = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    if (!btns.length) return;
    e.preventDefault();
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    btns[Math.max(0, Math.min(btns.length - 1, e.key === 'ArrowDown' ? i + 1 : i - 1))]?.focus();
  };
  return (
    <div
      className={`ndocs${over ? ' is-over' : ''}`}
      role="group"
      aria-label={TX.group}
      onDragOver={(e) => {
        if (!hasDoc(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'link';
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!hasDoc(e)) return;
        e.preventDefault();
        setOver(false);
        const d = Dc.docById(ws, e.dataTransfer.getData(Dc.DOC_DRAG));
        if (d) attach(d);
      }}
    >
      {docs.map((d) => (
        <span key={d.id} className="ndocs__chip">
          <button type="button" className="ndocs__open" onClick={() => openDoc(d.id)} draggable onDragStart={(e) => dragDoc(e, d)} title={TX.open(d.name)} aria-label={`${TX.open(d.name)} (${kindName(d)})`}>
            <Icon name="doc" size={13} />
            <span className="ndocs__name">{d.name}</span>
            <span className="ndocs__kind">{kindName(d)}</span>
          </button>
          {Dc.docBound(d, note.id) ? (
            <span className="ndocs__bound">{TX.bound}</span>
          ) : (
            <button type="button" className="ndocs__x" onClick={() => detach(d)} title={TX.detach(d.name)} aria-label={TX.detach(d.name)}>
              <Icon name="close" size={12} />
            </button>
          )}
        </span>
      ))}
      <button ref={addBtn} type="button" className="ndocs__add" onClick={() => setAdding((x) => !x)} aria-expanded={adding} title={TX.addHint}>
        {TX.add}
      </button>
      {over && <span className="ndocs__drop">{TX.drop}</span>}
      {adding && (
        <div className="ndocs__pick" onKeyDown={listKey}>
          <input
            autoFocus
            type="search"
            value={q}
            placeholder={TX.find}
            aria-label={TX.find}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && choices[0]) {
                e.preventDefault();
                attach(choices[0]);
              }
            }}
          />
          <ul ref={list} className="ndocs__list">
            {choices.length === 0 && <li className="ndocs__none">{TX.none}</li>}
            {choices.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => attach(d)}>
                  <Icon name="doc" size={13} /> {d.name} <span className="ndocs__kind">{kindName(d)}</span>
                </button>
              </li>
            ))}
            {/* V272 (F-267, allgemeine Regel): wo man etwas anhängt, kann man es auch gleich neu anlegen */}
            {/* V287 (F-272): „Text-Dokument aus dieser Notiz“ – die Recherche als Dokument ausarbeiten */}
            {(['word', 'note', 'excel', 'file'] as const).map((k) => (
              <li key={k} className="ndocs__new">
                <button type="button" onClick={() => newDoc(k)} title={TX.newHint[k]}>
                  <Icon name={k === 'excel' ? 'table' : k === 'file' ? 'download' : k === 'note' ? 'note' : 'catEditor'} size={13} /> {TX.newKind[k]}
                </button>
              </li>
            ))}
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

export function DocsList({ ws, query, onStage }: { ws: Workspace; query: string; onStage?: (d: DocFile) => void }) {
  const all = Dc.docsOf(ws);
  const list = Dc.docsList(ws, query, (k) => DOC_TEXT.kinds[k] ?? k);
  const box = useRef<HTMLUListElement>(null);
  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    const btns = [...(box.current?.querySelectorAll<HTMLButtonElement>('.dlist__open') ?? [])];
    const i = btns.indexOf(e.currentTarget);
    const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    btns[Math.max(0, Math.min(btns.length - 1, to))]?.focus();
  };
  return (
    <section className="dlist" aria-label={TX.listHead(list.length)}>
      <h3 className="dlist__head">
        <Icon name="doc" size={15} /> {TX.listHead(list.length)}
      </h3>
      {all.length === 0 ? (
        <p className="dlist__none">{TX.listEmpty}</p>
      ) : list.length === 0 ? (
        <p className="dlist__none">{TX.listNone}</p>
      ) : (
        <ul ref={box} className="dlist__rows">
          {list.map((d) => {
            const n = Dc.notesWithDoc(ws, d.id).length;
            const where = TX.where(n);
            return (
              <li key={d.id} className="dlist__row">
                <button type="button" className="dlist__open" draggable onDragStart={(e) => dragDoc(e, d)} onKeyDown={move} onClick={() => openDoc(d.id)} aria-label={TX.row(d.name, kindName(d), where)}>
                  <Icon name="doc" size={14} />
                  <span className="dlist__name">{d.name}</span>
                  <span className="dlist__cell">{kindName(d)}</span>
                  <span className="dlist__cell">{Dc.sizeText(d.size)}</span>
                  <span className="dlist__cell" title={TX.cols.where}>
                    {where}
                  </span>
                  <span className="dlist__cell">{new Date(d.saved ?? d.at).toLocaleDateString(uiLocale())}</span>
                </button>
                {onStage && (
                  <button type="button" className="dlist__stage" onClick={() => onStage(d)} title={TX.stage} aria-label={`${TX.stage}: ${d.name}`}>
                    <Icon name="spotlight" size={14} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
