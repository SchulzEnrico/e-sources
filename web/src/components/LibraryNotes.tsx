/**
 * F-206 Schritt 9 Bau 5 (V97, Entscheidungs-Doc V96, L1–L4): Library-Rad „Sources · Notizen“ – in der Library eines
 * Portals und im Cockpit „Library“ an derselben Stelle (NF-08). Im Portal zeigt „Notizen“ die mit seinen Seiten bzw.
 * Sources verknüpften Notizen, im Cockpit alle – mit denselben Werkzeugen: Filter, Liste, Enter öffnet im Pad,
 * „+ Neue Notiz zu dieser Seite“ (nur im Portal mit Seite). Die Wahl merkt sich jedes Portal bzw. das Cockpit je Gerät.
 * Tastatur (NF-03): ↓ vom Filter in die Liste, ↑/↓, Pos1/Ende, Enter öffnet, Esc leert den Filter.
 */
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { Note, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import * as NS from '../workspace/noteSources';
import { notesOf, stateOf, titleOf } from '../workspace/notes';
import { LIB_TEXT, NOTE_TEXT, TASKS_TEXT } from '../workspace/terms';
import { NoticeLine, useNotice } from './SheetViews';
import { ArrangedWheel } from './ArrangedWheel';
import { Icon } from './Icon';
import { noteForPage, openNote } from './SourceChips';

export type LibMode = 'sources' | 'notes';
const KEY = 'esource.libraryMode.v1';

function readModes(): Record<string, LibMode> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** L4: Wahl je Portal (Id) bzw. 'cockpit', je Gerät gemerkt – nicht im Abgleich. */
export function useLibMode(where: string): [LibMode, (m: LibMode) => void] {
  const [mode, setMode] = useState<LibMode>(() => (readModes()[where] === 'notes' ? 'notes' : 'sources'));
  const set = (m: LibMode) => {
    setMode(m);
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...readModes(), [where]: m }));
    } catch {
      /* privater Modus: nur für diese Sitzung */
    }
  };
  return [mode, set];
}

/** L2: Notizen, die mit einer Seite (Tab) oder einer Source dieses Portals verknüpft sind. */
export function notesOfPanel(ws: Workspace, panelId: string): Note[] {
  const p = ws.panels.find((x) => x.id === panelId);
  if (!p) return [];
  const seen = new Set<string>();
  const out: Note[] = [];
  const add = (list: Note[]) => list.forEach((n) => !seen.has(n.id) && (seen.add(n.id), out.push(n)));
  for (const t of p.tabs) if (t.url) add(NS.notesOfSource(ws, { url: t.url }));
  for (const b of ws.bookmarks) if (b.panels?.includes(panelId)) add(NS.notesOfSource(ws, { id: b.id, url: b.url }));
  return out;
}

export function LibraryWheel({ value, onChange, sources, notes }: { value: LibMode; onChange: (m: LibMode) => void; sources: number; notes: number }) {
  return (
    <ArrangedWheel
      wheel="library"
      className="lib-wheel"
      label={LIB_TEXT.wheel}
      value={value}
      onChange={(v) => onChange(v as LibMode)}
      options={[
        { id: 'sources', name: `${LIB_TEXT.sources} (${sources})`, icon: 'source', hint: LIB_TEXT.sourcesHint },
        { id: 'notes', name: `${LIB_TEXT.notes} (${notes})`, icon: 'note', hint: LIB_TEXT.notesHint },
      ]}
    />
  );
}

const match = (n: Note, q: string) => !q || `${titleOf(n)} ${n.text ?? ''} ${(n.sources ?? []).map((l) => l.title).join(' ')}`.toLowerCase().includes(q);

/** L3: Liste der Notizen mit Filter – im Portal und im Cockpit gleich. */
export function NoteLibrary({ ws, notes, page, empty, src: srcIn, onSrc, dispatch, by }: {
  ws: Workspace;
  notes: Note[];
  page?: { url: string; title: string };
  empty: string;
  /** V298: gewählte Source (Filter), von außen gesteuert – z. B. aus „↳ Alle Notizen …“ an einer Source */
  src?: string | null;
  onSrc?: (id: string | null) => void;
  /** V299: ohne `dispatch` keine Mehrfachauswahl */
  dispatch?: (a: Action) => void;
  by?: string;
}) {
  const [query, setQuery] = useState('');
  const [srcOwn, setSrcOwn] = useState<string | null>(null);
  const src = srcIn !== undefined ? srcIn : srcOwn;
  const setSrc = (id: string | null) => (onSrc ? onSrc(id) : setSrcOwn(id));
  const list = useRef<HTMLUListElement>(null);
  const srcRef = useRef<HTMLSelectElement>(null);
  const q = query.trim().toLowerCase();
  // V298 (Recherche, Gegenstück zu V297): nach Source filtern – Auswahl aus den Sources dieser Notizen, meiste zuerst
  const srcList = NS.sourcesOfNotes(ws, notes);
  const srcNow = src ? ws.bookmarks.find((b) => b.id === src) : undefined;
  const base = srcNow ? NS.notesWithSource(ws, notes, srcNow.id) : notes;
  const shown = base.filter((n) => match(n, q));
  // V299 (Leitsatz „gleicher Aufbau“ – wie „Mehrere …“ bei Aufgaben, V296–V298): Notizen gemeinsam mit einer Source
  // verknüpfen oder davon lösen. Gezählt werden nur gezeigte Notizen; Meldung unter der Leiste, Fokus auf „Rückgängig“.
  const root = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<Set<string> | null>(null);
  const [at, setAt] = useState(false);
  const [linkTo, setLinkTo] = useState('');
  const { notice, shown: msg } = useNotice();
  const picked = pick ? shown.filter((n) => pick.has(n.id)) : [];
  const allPicked = !!shown.length && picked.length === shown.length;
  const toggle = (id: string) =>
    setPick((old) => {
      const next = new Set(old ?? []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const rowSel = (id: string) => `.libnotes__open[data-id="${id}"]`;
  const startPick = () => (setPick(new Set()), window.setTimeout(() => items()[0]?.focus(), 0));
  const endPick = () => (setPick(null), setAt(false), window.setTimeout(() => root.current?.querySelector<HTMLElement>('.libnotes__pickbtn')?.focus(), 0));
  const many = (type: 'noteLinkMany' | 'noteUnlinkMany', source: { id: string; title: string }) => {
    if (!dispatch || !picked.length) return;
    const ids = picked.map((n) => n.id);
    const r = type === 'noteLinkMany' ? NS.linkMany(ws, ids, source.id) : NS.unlinkMany(ws, ids, source.id);
    setAt(true);
    if (!r.done) return notice({ text: LIB_TEXT.manyNone });
    dispatch({ type, ids, source: source.id, by });
    const back = r.back;
    const changed = Object.keys(back);
    notice({
      text: type === 'noteLinkMany' ? LIB_TEXT.linkedMany(r.done, source.title, ids.length - r.done) : LIB_TEXT.unlinkedMany(r.done, source.title),
      focus: rowSel(changed[0]),
      undo: () => {
        dispatch({ type: 'noteSourcesBack', back, by });
        setPick((old) => (old ? new Set(ids) : old));
      },
    });
    window.setTimeout(() => root.current?.querySelector<HTMLElement>('.todo__pickmsg .note__undo')?.focus(), 0);
  };
  const linkSource = ws.bookmarks.find((b) => b.id === linkTo);
  const linkList = [...ws.bookmarks].sort((a, b) => a.title.localeCompare(b.title, 'de'));
  /** V298-Regel auch hier: Esc in Leiste oder Liste beendet die Auswahl, Fokus auf „Mehrere …“ */
  const escPick = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Escape' || !pick) return false;
    e.preventDefault();
    e.stopPropagation();
    endPick();
    return true;
  };
  // Sprung von einer Source hierher: Fokus aufs Feld „Source“, damit klar ist, wonach gefiltert wird
  useEffect(() => {
    if (srcIn) window.setTimeout(() => srcRef.current?.focus(), 0);
  }, [srcIn]);
  const items = () => [...(list.current?.querySelectorAll<HTMLButtonElement>('.libnotes__open') ?? [])];
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const all = items();
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    if (escPick(e)) return;
    const to = (j: number) => (e.preventDefault(), all[Math.max(0, Math.min(all.length - 1, j))]?.focus());
    if (e.key === 'ArrowDown') to(i + 1);
    else if (e.key === 'ArrowUp') (i <= 0 ? (e.preventDefault(), list.current?.parentElement?.querySelector<HTMLInputElement>('.libnotes__filter')?.focus()) : to(i - 1));
    else if (e.key === 'Home') to(0);
    else if (e.key === 'End') to(all.length - 1);
  };
  return (
    <div className="libnotes" ref={root}>
      <div className="libnotes__tools">
        <input
          className="bm-search libnotes__filter"
          type="search"
          value={query}
          placeholder={LIB_TEXT.filter}
          aria-label={LIB_TEXT.filterLabel}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') (e.preventDefault(), items()[0]?.focus());
            if (e.key === 'Escape' && query) (e.preventDefault(), e.stopPropagation(), setQuery(''));
          }}
        />
        {(srcList.length > 0 || srcNow) && (
          <label className="libnotes__src" title={LIB_TEXT.srcPickHint}>
            {LIB_TEXT.srcPick}
            <select ref={srcRef} value={srcNow?.id ?? ''} onChange={(e) => setSrc(e.target.value || null)}>
              <option value="">{LIB_TEXT.srcAll}</option>
              {srcNow && !srcList.some((x) => x.source.id === srcNow.id) && <option value={srcNow.id}>{LIB_TEXT.srcOpt(srcNow.title, 0)}</option>}
              {srcList.map((x) => (
                <option key={x.source.id} value={x.source.id}>
                  {LIB_TEXT.srcOpt(x.source.title, x.count)}
                </option>
              ))}
            </select>
          </label>
        )}
        {page && (
          <button type="button" className="libnotes__new" onClick={() => noteForPage(page)}>
            <Icon name="plus" size={13} /> {LIB_TEXT.newForPage}
          </button>
        )}
        {dispatch && !pick && shown.length > 0 && (
          <button type="button" className="tdk__pickbtn todo__pickbtn libnotes__pickbtn help__run" onClick={startPick} title={LIB_TEXT.pickModeHint} aria-label={LIB_TEXT.pickModeHint}>
            {LIB_TEXT.pickMode}
          </button>
        )}
      </div>
      {pick && (
        <div className="todo__pick libnotes__pick">
          <div className="tdk__pickbar" role="group" aria-label={LIB_TEXT.pickBar} onKeyDown={escPick}>
            <span className="tdk__pickn" role="status">
              {TASKS_TEXT.picked(picked.length)}
            </span>
            <span className="tdk__pickset" role="group" aria-label={LIB_TEXT.linkHint}>
              <label className="tdk__picklbl">
                {LIB_TEXT.linkTo}
                <select value={linkTo} onChange={(e) => setLinkTo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && linkSource && (e.preventDefault(), many('noteLinkMany', linkSource))}>
                  <option value="">{LIB_TEXT.linkChoose}</option>
                  {linkList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="help__run" disabled={!picked.length || !linkSource} onClick={() => linkSource && many('noteLinkMany', linkSource)} title={LIB_TEXT.linkHint}>
                {LIB_TEXT.linkSet}
              </button>
            </span>
            {srcNow && (
              <button type="button" className="help__run" disabled={!picked.length} onClick={() => many('noteUnlinkMany', srcNow)} title={LIB_TEXT.unlinkHint}>
                {LIB_TEXT.unlinkFrom(srcNow.title)}
              </button>
            )}
            <button type="button" className="help__run" onClick={() => setPick(allPicked ? new Set() : new Set(shown.map((n) => n.id)))}>
              {allPicked ? TASKS_TEXT.pickNone : TASKS_TEXT.pickAll}
            </button>
            <button type="button" className="help__run tdk__pickend" onClick={endPick} title={LIB_TEXT.pickDoneHint}>
              {TASKS_TEXT.pickDone}
            </button>
          </div>
          {at && (
            <div className="todo__pickmsg">
              <NoticeLine shown={msg} />
            </div>
          )}
        </div>
      )}
      {!shown.length && <p className="bm-hint">{q || srcNow ? LIB_TEXT.none : empty}</p>}
      {!!shown.length && (
        <ul ref={list} className="libnotes__list" aria-label={LIB_TEXT.listLabel(shown.length)} onKeyDown={onKey}>
          {shown.map((n) => {
            const st = NOTE_TEXT.states[stateOf(ws, n).state] ?? '';
            const links = n.sources?.length ?? 0;
            const t = titleOf(n) || LIB_TEXT.untitled;
            const on = !!pick?.has(n.id);
            // V299: in der Auswahl wählt Klick/Leertaste/Enter die Notiz statt sie zu öffnen (wie Kanban und Matrix, V298)
            const act = pick ? { role: 'checkbox' as const, 'aria-checked': on, onClick: () => toggle(n.id), title: TASKS_TEXT.pickRow(t) } : { onClick: () => openNote(n.id), title: LIB_TEXT.openHint };
            return (
              <li key={n.id} className={on ? 'is-picked' : undefined}>
                <button type="button" className="libnotes__open" data-id={n.id} {...act}>
                  {pick ? (
                    <span className="libnotes__tick" aria-hidden="true">
                      {on ? '☑︎' : '☐︎'}
                    </span>
                  ) : (
                    <Icon name="note" size={13} />
                  )}
                  <span className="libnotes__title">{t}</span>
                  <span className="libnotes__meta">
                    {st}
                    {links > 0 && (
                      <>
                        {' · '}
                        <Icon name="clip" size={11} className="icon icon--inline" /> {links}
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <span className="sr-only" role="status">
        {q ? LIB_TEXT.found(shown.length) : srcNow ? LIB_TEXT.srcFound(srcNow.title, shown.length) : ''}
      </span>
    </div>
  );
}

/** Alle Notizen für das Cockpit „Library“. */
export const allNotes = (ws: Workspace): Note[] => notesOf(ws).filter((n) => n.state !== 'archived');
