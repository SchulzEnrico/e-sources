import { inScope } from '../workspace/deskProject';
import { ScopeNote } from './DeskProject';
import { SourceNotes } from './SourceChips';
import { useMemo, useRef, useState } from 'react';
import { openMap, sourcesSummary, whereOpen } from '../workspace/sourceMap';
import { LibraryWheel, NoteLibrary, allNotes, useLibMode } from './LibraryNotes';
import { Icon } from './Icon';
import { SiteIcon, useDisplay } from './SiteIcon';
import { CatPick, KeepToggle, PickBar, togglePicked, useFromNote, useOrigin } from './Bookmarks';
import { categoryIcon } from '../workspace/icons';
import { groups } from '../workspace/bookmarks';
import { hostOf } from '../workspace/workspace';
import { CATEGORY_TEXT, DESK_LAYOUT_TEXT, LIB_TEXT, PAUSE_TEXT, SOURCE_MAP_TEXT } from '../workspace/terms';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import { useNoticeTimer } from './useNoticeTimer';
import { FoldButton, isLong, useFold } from './Fold';

/**
 * F-202 Stufe 3: Modus „Sources“ im Cockpit – alle Sources der Library nach Kategorie, mit Filter
 * und Haken je Source; die Leiste (PickBar) stellt die gewählten gemeinsam ein („nie pausieren“).
 * V50: Schalter je Zeile (KeepToggle), Suchfeld mit sichtbarer Beschriftung.
 * Tastatur (NF-03): Tab wandert Filter → Leiste → Haken; Leertaste setzt den Haken.
 */
/** V97 (L1–L4): Rad „Sources · Notizen“ oben – an derselben Stelle wie in der Library eines Portals. */
export function SourceCockpit(p: { ws: Workspace; dispatch: (a: Action) => void; onShow?: (id: string) => void }) {
  const [mode, setMode] = useLibMode('cockpit');
  const [src, setSrc] = useState<string | null>(null); // V298: Notiz-Bibliothek nach Source filtern
  // V117 (Inside, PD5): auf einem gebundenen Desk ab Werk nur die Notizen des gezeigten Projekts
  const notes = allNotes(p.ws).filter((n) => inScope(n));
  return (
    <>
      <div className="lib-top">
        <LibraryWheel value={mode} onChange={setMode} sources={p.ws.bookmarks.length} notes={notes.length} />
      </div>
      {mode === 'notes' && <ScopeNote ws={p.ws} />}
      {mode === 'notes' ? <NoteLibrary ws={p.ws} notes={notes} src={src} onSrc={setSrc} dispatch={p.dispatch} empty={LIB_TEXT.emptyAll} /> : <SourceList {...p} onNotes={(id) => (setSrc(id), setMode('notes'))} />}
    </>
  );
}

function SourceList(p: { ws: Workspace; dispatch: (a: Action) => void; onShow?: (id: string) => void; onNotes?: (id: string) => void }) {
  const [query, setQuery] = useState('');
  // F-35 (V199): wo ist jede Source gerade offen; Inhaltsverzeichnis der Kategorien; Filter „Nur offene“
  const map = useMemo(() => openMap(p.ws), [p.ws]);
  const sum = sourcesSummary(p.ws, map);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const noteT = useNoticeTimer();
  const groupsRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const display = useDisplay();
  const from = useFromNote(p.ws); // V297: wie in der Portal-Library
  const found = groups(p.ws, null, query)
    .map((g) => (onlyOpen ? { ...g, items: g.items.filter((b) => whereOpen(map, b.url).length > 0) } : g))
    .map((g) => (from.ids ? { ...g, items: g.items.filter((b) => from.ids!.has(b.id)) } : g));
  const origin = useOrigin(p.ws, found.flatMap((g) => g.items)); // A521 (F-185): wie in der Portal-Library
  const list = found.map((g) => (origin.on ? { ...g, items: g.items.filter(origin.keep) } : g)).filter((g) => g.items.length > 0);
  const fold = useFold(!!query.trim() || onlyOpen || !!from.ids || origin.on);
  /** Aufgeklappt über die ganze Breite und ans Ende, damit alle anderen Kategorien darüber sichtbar bleiben */
  const wide = (g: (typeof list)[number]) => Number(isLong(g.items.length) && fold.isOpen(g.category?.id ?? 'none'));
  const shownIds = list.flatMap((g) => g.items.map((b) => b.id));
  if (p.ws.bookmarks.length === 0) return <p className="overview__empty">{DESK_LAYOUT_TEXT.sourcesEmpty}</p>;
  return (
    <div className="srcc">
      <p className="srcc__intro">{DESK_LAYOUT_TEXT.sourcesIntro}</p>
      <p className="srcc__sum">{SOURCE_MAP_TEXT.summary(sum.cats, sum.total, sum.open)}</p>
      <label className="srcc__filter-label">
        <span>{DESK_LAYOUT_TEXT.sourcesFilterLabel}</span>
      <input
        className="radar__filter srcc__filter"
        type="search"
        value={query}
        placeholder={DESK_LAYOUT_TEXT.sourcesFilter}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && query) {
            e.preventDefault();
            e.stopPropagation();
            setQuery('');
          }
        }}
      />
      </label>
      {origin.field}
      {from.chip}
      <PickBar ws={p.ws} shownIds={shownIds} picked={picked} setPicked={setPicked} dispatch={p.dispatch} />
      <nav className="srcc__index" aria-label={SOURCE_MAP_TEXT.index}>
        <label className="srcc__only" title={SOURCE_MAP_TEXT.onlyOpenTitle}>
          <input type="checkbox" checked={onlyOpen} onChange={() => setOnlyOpen(!onlyOpen)} /> {SOURCE_MAP_TEXT.onlyOpen}
        </label>
        {list.length > 1 &&
          list.map((g) => {
            const name = g.category?.name ?? CATEGORY_TEXT.none;
            const key = g.category?.id ?? 'none';
            return (
              <button
                key={key}
                type="button"
                className="srcc__jump"
                aria-label={SOURCE_MAP_TEXT.jump(name, g.items.length)}
                onClick={() => {
                  const h = groupsRef.current?.querySelector<HTMLElement>(`[data-cat="${key}"] .srcc__cat`);
                  h?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                  h?.focus({ preventScroll: true });
                }}
              >
                {name} <span className="bm-cat__count">{g.items.length}</span>
              </button>
            );
          })}
      </nav>
      {list.length === 0 && <p className="overview__empty">{DESK_LAYOUT_TEXT.sourcesNone}</p>}
      <div className="srcc__groups" ref={groupsRef}>
        {[...list].sort((a, b) => wide(a) - wide(b)).map((g) => {
          const name = g.category?.name ?? CATEGORY_TEXT.none; const key = g.category?.id ?? 'none';
          return (
            <section key={key} data-cat={key} className={wide(g) ? 'srcc__group is-wide' : 'srcc__group'} aria-label={`${name}, ${g.items.length}`}>
              <h4 className="srcc__cat" tabIndex={-1}>
                {g.category && <Icon name={categoryIcon(g.category)} size={13} className="icon icon--inline" />} {name} <span className="bm-cat__count">{g.items.length}</span>
              </h4>
              <CatPick name={name} ids={g.items.map((b) => b.id)} picked={picked} setPicked={setPicked} />
              <ul className="srcc__list">
                {fold.cut(key, g.items).map((b) => (
                  <li key={b.id} className="srcc__row" title={b.url}>
                    <input type="checkbox" className="bm-pick" checked={picked.has(b.id)} onChange={() => setPicked(togglePicked(picked, b.id))} aria-label={PAUSE_TEXT.selectItem(b.title)} />
                    <KeepToggle ws={p.ws} id={b.id} title={b.title} keep={!!b.keep} dispatch={p.dispatch} />
                    {/* Klick auf Name/Adresse setzt den Haken – wie früher die ganze Zeile */}
                    <span className="srcc__label" onClick={() => setPicked(togglePicked(picked, b.id))} aria-hidden="true">
                      <SiteIcon url={b.url} on={display.favicons} />
                      <span className="srcc__title">{b.title}</span>
                      <span className="srcc__host">{hostOf(b.url)}</span>
                    </span>
                    {(() => {
                      const at = whereOpen(map, b.url);
                      if (!at.length) return null;
                      const where = at.map((a) => SOURCE_MAP_TEXT.openWhere(a.name, a.deskName, a.front)).join('; ');
                      return (
                        <button
                          type="button"
                          className="srcc__open"
                          title={SOURCE_MAP_TEXT.openTitle(where)}
                          aria-label={`${b.title}: ${SOURCE_MAP_TEXT.openTitle(where)}`}
                          disabled={!p.onShow}
                          onClick={() => {
                            p.onShow?.(at[0].panel);
                            noteT.stop();
                            setNote({ id: b.id, text: SOURCE_MAP_TEXT.shown(at[0].name, at[0].deskName) });
                            noteT.arm(() => setNote(null));
                          }}
                        >
                          {SOURCE_MAP_TEXT.openChip(at.length)}
                        </button>
                      );
                    })()}
                    <SourceNotes ws={p.ws} id={b.id} url={b.url} title={b.title} origin={b.origin} onFrom={from.filter} onNotes={p.onNotes} />
                    {note?.id === b.id && (
                      <span className="toast toast--at srcc__note" role="status">
                        {note.text}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <FoldButton fold={fold} id={key} name={name} ids={g.items.map((b) => b.id)} picked={picked} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
