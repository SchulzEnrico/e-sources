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
import * as Pj from '../workspace/projects';
import { notesOf, stateOf, titleOf } from '../workspace/notes';
import { LIB_TEXT, NOTE_TEXT } from '../workspace/terms';
import { useNotePick } from './NotePick';
import { ArrangedWheel } from './ArrangedWheel';
import { SortWheel, useNoteSort } from './SortWheel';
import * as LS from '../workspace/listSort';
import { Icon } from './Icon';
import { noteForPage, openNote, openSheet } from './SourceChips';
import { researchView } from '../workspace/research';
import { scopeProject } from '../workspace/deskProject';
import { RESEARCH_TEXT } from '../workspace/terms';
import { CommentSigns } from './SheetViews';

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
  // V301: nach Projekt filtern ('' = alle, '-' = ohne Projekt) – Gegenstück zu „Projekt zuordnen“ in „Mehrere …“
  const [proj, setProj] = useState('');
  const src = srcIn !== undefined ? srcIn : srcOwn;
  const setSrc = (id: string | null) => (onSrc ? onSrc(id) : setSrcOwn(id));
  const list = useRef<HTMLUListElement>(null);
  const srcRef = useRef<HTMLSelectElement>(null);
  const q = query.trim().toLowerCase();
  // V298 (Recherche, Gegenstück zu V297): nach Source filtern – Auswahl aus den Sources dieser Notizen, meiste zuerst
  const srcList = NS.sourcesOfNotes(ws, notes);
  const srcNow = src ? ws.bookmarks.find((b) => b.id === src) : undefined;
  const base0 = srcNow ? NS.notesWithSource(ws, notes, srcNow.id) : notes;
  const projList = Pj.projectsOfNotes(ws, notes);
  const projNow = proj === '-' ? null : Pj.projectById(ws, proj);
  const projOn = proj === '-' || !!projNow;
  const noProj = notes.filter((n) => !Pj.projectById(ws, n.project)).length;
  const base = projOn ? Pj.notesInProject(ws, base0, proj) : base0;
  // V302: Rad „Sortieren“ (wie angelegt / zuletzt geändert / Titel / Zustand) – gleiche Bauart wie in der Dokumente-Liste
  const [sortBy, setSortBy] = useNoteSort();
  const shown = LS.sortNotes(ws, base.filter((n) => match(n, q)), sortBy);
  // V299 (Leitsatz „gleicher Aufbau“ – wie „Mehrere …“ bei Aufgaben, V296–V298): Notizen gemeinsam mit einer Source
  // verknüpfen oder davon lösen, V300 auch archivieren – Leiste und Regeln in NotePick.tsx (gleich im Notizblock).
  const root = useRef<HTMLDivElement>(null);
  const rowSel = (id: string) => `.libnotes__open[data-id="${id}"]`;
  const P = useNotePick({ ws, dispatch, by, root, shown, rowSel, focusFirst: () => items()[0]?.focus(), btnClass: 'libnotes__pickbtn', srcNow });
  const pick = P.pick;
  const escPick = P.esc;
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
        {(projList.length > 0 || projOn) && (
          <label className="libnotes__src libnotes__proj" title={LIB_TEXT.projPickHint}>
            {LIB_TEXT.projPick}
            <select value={projOn ? proj : ''} onChange={(e) => setProj(e.target.value)}>
              <option value="">{LIB_TEXT.projAll}</option>
              {projList.map((x) => (
                <option key={x.project.id} value={x.project.id}>
                  {LIB_TEXT.srcOpt(x.project.name, x.count)}
                </option>
              ))}
              {noProj > 0 && <option value="-">{LIB_TEXT.srcOpt(LIB_TEXT.projWithout, noProj)}</option>}
            </select>
          </label>
        )}
        {notes.length > 1 && <SortWheel kind="notes" value={sortBy} onChange={(v) => setSortBy(v as LS.NoteSort)} />}
        {page && (
          <button type="button" className="libnotes__new" onClick={() => noteForPage(page)}>
            <Icon name="plus" size={13} /> {LIB_TEXT.newForPage}
          </button>
        )}
        {/* V312 (F-274): Notizblock „Recherche“ des Projekts öffnen */}
        {(() => {
          const rv = researchView(ws, scopeProject());
          return rv ? (
            <button type="button" className="libnotes__new" title={RESEARCH_TEXT.openHint} onClick={() => openSheet(rv.id)}>
              <Icon name="note" size={13} /> {RESEARCH_TEXT.open}
            </button>
          ) : null;
        })()}
        {P.button}
      </div>
      {P.bar}
      {!shown.length && <p className="bm-hint">{q || srcNow || projOn ? LIB_TEXT.none : empty}</p>}
      {!!shown.length && (
        <ul ref={list} className="libnotes__list" aria-label={LIB_TEXT.listLabel(shown.length)} onKeyDown={onKey}>
          {shown.map((n) => {
            const st = NOTE_TEXT.states[stateOf(ws, n).state] ?? '';
            const links = n.sources?.length ?? 0;
            // V301: Projekt der Notiz sichtbar, solange nicht schon danach gefiltert wird
            const pn = projOn ? '' : (Pj.projectById(ws, n.project)?.name ?? '');
            const t = titleOf(n) || LIB_TEXT.untitled;
            const on = !!pick?.has(n.id);
            // V299: in der Auswahl wählt Klick/Leertaste/Enter die Notiz statt sie zu öffnen (wie Kanban und Matrix, V298)
            const act = pick ? P.rowAct(n.id, t) : { onClick: () => openNote(n.id), title: LIB_TEXT.openHint };
            return (
              <li key={n.id} className={on ? 'is-picked' : undefined}>
                <button type="button" className="libnotes__open" data-id={n.id} {...act}>
                  {pick ? (
                    <span className="libnotes__tick" aria-hidden="true">
                      {P.tick(n.id)}
                    </span>
                  ) : (
                    <Icon name="note" size={13} />
                  )}
                  <span className="libnotes__title">{t}</span>
                  {/* V304 (Doc V303 C8) */}
                  <CommentSigns ws={ws} n={n} />
                  <span className="libnotes__meta">
                    {st}
                    {links > 0 && (
                      <>
                        {' · '}
                        <Icon name="clip" size={11} className="icon icon--inline" /> {links}
                      </>
                    )}
                    {pn && (
                      <span className="libnotes__pname" title={LIB_TEXT.projOf(pn)}>
                        {' · '}
                        <Icon name="project" size={11} className="icon icon--inline" /> {pn}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <span className="sr-only" role="status">
        {q ? LIB_TEXT.found(shown.length) : srcNow ? LIB_TEXT.srcFound(srcNow.title, shown.length) : projOn ? LIB_TEXT.projFound(projNow?.name ?? LIB_TEXT.projWithout, shown.length) : ''}
      </span>
    </div>
  );
}

/** Alle Notizen für das Cockpit „Library“. */
export const allNotes = (ws: Workspace): Note[] => notesOf(ws).filter((n) => n.state !== 'archived');
