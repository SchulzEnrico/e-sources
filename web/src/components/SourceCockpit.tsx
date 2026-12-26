import { inScope } from '../workspace/deskProject';
import { ScopeNote } from './DeskProject';
import { SourceNotes } from './SourceChips';
import { type DragEvent, type FormEvent, useMemo, useRef, useState } from 'react';
import { openMap, sourcesSummary, whereOpen } from '../workspace/sourceMap';
import { LibraryWheel, NoteLibrary, allNotes, useLibMode } from './LibraryNotes';
import { Icon } from './Icon';
import { SiteIcon, useDisplay } from './SiteIcon';
import { CatPick, KeepToggle, PickBar, togglePicked, useFromNote, useOrigin } from './Bookmarks';
import { categoryIcon } from '../workspace/icons';
import { groups } from '../workspace/bookmarks';
import { type Action, reducer } from '../workspace/useWorkspace';
import { NO_CATEGORY, categoryByName } from '../workspace/bookmarks';
import { newId } from '../workspace/workspace';
import { SourcePeek } from './SourcePreview';
import { EditBeside, SourceActions, bulkWithUndo, deleteCategoryWithUndo, dropSources, rowKeys, startSourceDrag } from './SourceActions';
import { BULK_TEXT, CATEGORY_TEXT, DESK_LAYOUT_TEXT, DIALOG_TEXT, LIB_TEXT, PAUSE_TEXT, SOURCE_ACT_TEXT, SOURCE_MAP_TEXT } from '../workspace/terms';
import { flash } from '../workspace/flash';
import type { Bookmark, Category, Workspace } from '../workspace/types';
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
  const filtered = !!query.trim() || onlyOpen || !!from.ids || origin.on;
  // A525: ungefiltert stehen auch leere Kategorien da, sonst sähe man eine neu angelegte nicht
  const list = found.map((g) => (origin.on ? { ...g, items: g.items.filter(origin.keep) } : g)).filter((g) => g.items.length > 0 || (!filtered && g.category && g.category.id !== NO_CATEGORY));
  const fold = useFold(!!query.trim() || onlyOpen || !!from.ids || origin.on);
  const [edit, setEdit] = useState<Bookmark | null>(null); // F-291
  const [newCat, setNewCat] = useState<string | null>(null);
  // A527 (Enrico 25.12. 19:29): Zeilen in eine andere Kategorie ziehen – auf die Gruppe oder oben auf ihren Namen
  const [drag, setDrag] = useState<string[] | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const endDrag = () => (setDrag(null), setOver(null));
  const target = (key: string, onDrop: (e: DragEvent<HTMLElement>) => void) => ({
    onDragOver: (e: DragEvent<HTMLElement>) => {
      if (!drag) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (over !== key) setOver(key);
    },
    onDragLeave: (e: DragEvent<HTMLElement>) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver((o) => (o === key ? null : o)),
    onDrop: (e: DragEvent<HTMLElement>) => {
      if (!drag) return;
      e.preventDefault();
      e.stopPropagation();
      onDrop(e);
      endDrag();
    },
  });
  const dropInto = (category: string, at: HTMLElement | null) => {
    if (drag && dropSources(p.ws, p.dispatch, drag, category, at) && drag.some((id) => picked.has(id))) setPicked(new Set());
  };
  // A532 (Enrico 26.12. 10:03): Kategorien durch Ziehen am Namen ordnen, per Tastatur am Griff mit den Pfeilen
  const [catDrag, setCatDrag] = useState<string | null>(null);
  const [catOver, setCatOver] = useState<{ id: string; after: boolean } | null>(null);
  const endCat = () => (setCatDrag(null), setCatOver(null));
  const placeCat = (id: string, near: string, after: boolean) => {
    const from = p.ws.categories.findIndex((c) => c.id === id);
    const at = p.ws.categories.filter((c) => c.id !== id).findIndex((c) => c.id === near);
    const to = at + (after ? 1 : 0);
    if (from < 0 || at < 0 || to === from) return;
    p.dispatch({ type: 'moveCategory', id, to });
    const name = p.ws.categories[from]!.name;
    window.setTimeout(() => {
      groupsRef.current?.querySelector<HTMLElement>(`[data-cat="${id}"] .srcc__catgrip`)?.focus({ preventScroll: true });
      flash({ text: SOURCE_ACT_TEXT.catMoved(name), action: { label: PAUSE_TEXT.undo, run: () => (p.dispatch({ type: 'moveCategory', id, to: from }), flash({ text: PAUSE_TEXT.undone })) } });
    }, 0);
  };
  /** Nachbar in der gezeigten Reihenfolge, auch bei gesetztem Filter */
  const stepCat = (id: string, step: -1 | 1) => {
    const ids = list.flatMap((g) => (g.category && g.category.id !== NO_CATEGORY ? [g.category.id] : []));
    const near = ids[ids.indexOf(id) + step];
    if (near) placeCat(id, near, step > 0);
  };
  const catTarget = (id: string | undefined) => ({
    onDragOverCapture: (e: DragEvent<HTMLElement>) => {
      if (!catDrag || !id || id === catDrag) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      const r = e.currentTarget.getBoundingClientRect();
      const after = e.clientX > r.left + r.width / 2;
      if (catOver?.id !== id || catOver.after !== after) setCatOver({ id, after });
    },
    onDropCapture: (e: DragEvent<HTMLElement>) => {
      if (!catDrag) return;
      e.preventDefault();
      e.stopPropagation();
      if (catOver) placeCat(catDrag, catOver.id, catOver.after);
      endCat();
    },
  });
  const addBtn = useRef<HTMLButtonElement>(null);
  const [catSaid, setCatSaid] = useState('');
  const sayCat = (t: string) => (noteT.stop(), setCatSaid(t), noteT.arm(() => setCatSaid('')));
  const closeNew = () => (setNewCat(null), window.setTimeout(() => addBtn.current?.focus(), 0));
  /** Neue Kategorie anlegen; sind Sources gewählt, kommen sie gleich hinein */
  const addCat = (e: FormEvent) => {
    e.preventDefault();
    const name = (newCat ?? '').trim();
    if (!name) return;
    const there = categoryByName(p.ws, name);
    const ids = p.ws.bookmarks.filter((b) => picked.has(b.id)).map((b) => b.id);
    if (there && !ids.length) return sayCat(SOURCE_ACT_TEXT.exists(there.name));
    const id = there?.id ?? newId();
    if (!there) p.dispatch({ type: 'addCategory', id, name });
    if (ids.length) {
      const base = there ? p.ws : reducer(p.ws, { type: 'addCategory', id, name });
      if (bulkWithUndo(p.ws, p.dispatch, ids, { kind: 'category', category: id }, BULK_TEXT.what.category(there?.name ?? name), base)) setPicked(new Set());
    } else sayCat(SOURCE_ACT_TEXT.added(name));
    closeNew();
  };
  /** Aufgeklappt über die ganze Breite und ans Ende, damit alle anderen Kategorien darüber sichtbar bleiben */
  const wide = (g: (typeof list)[number]) => Number(isLong(g.items.length) && fold.isOpen(g.category?.id ?? 'none'));
  /** Beim Ziehen stehen oben alle Kategorien, auch wenn ein Filter sie unten ausblendet */
  const jumps = !drag
    ? list.length > 1 ? list.map((g) => ({ key: g.category?.id ?? 'none', name: g.category?.name ?? CATEGORY_TEXT.none, n: g.items.length })) : []
    : [...p.ws.categories.map((c) => ({ key: c.id, name: c.name })), { key: 'none', name: CATEGORY_TEXT.none }].map((c) => ({ ...c, n: list.find((g) => (g.category?.id ?? 'none') === c.key)?.items.length ?? 0 }));
  const goCat = (key: string) => {
    const h = groupsRef.current?.querySelector<HTMLElement>(`[data-cat="${key}"] .srcc__cat`);
    h?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    h?.focus({ preventScroll: true });
  };
  const shownIds = list.flatMap((g) => g.items.map((b) => b.id));
  if (p.ws.bookmarks.length === 0) return <p className="overview__empty">{DESK_LAYOUT_TEXT.sourcesEmpty}</p>;
  return (
    <div className={drag ? 'srcc is-dragging' : 'srcc'}>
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
        {/* A532 (Enrico 26.12. 10:21: „unübersichtlich“): ein Auswahlfeld statt einer Wolke aus allen Namen. Beim Ziehen stehen sie da, als Ziele */}
        {!drag && jumps.length > 0 && (
          <select className="srcc__goto" value="" aria-label={SOURCE_MAP_TEXT.index} onChange={(e) => goCat(e.target.value)}>
            <option value="" disabled hidden>{SOURCE_ACT_TEXT.goto}</option>
            {jumps.map(({ key, name, n }) => <option key={key} value={key}>{`${name} (${n})`}</option>)}
          </select>
        )}
        {drag && jumps.map(({ key, name, n }) => {
            return (
              <button
                key={key}
                type="button"
                className={over === `top:${key}` ? 'srcc__jump is-over' : 'srcc__jump'}
                aria-label={SOURCE_MAP_TEXT.jump(name, n)}
                {...target(`top:${key}`, (e) => dropInto(key === 'none' ? NO_CATEGORY : key, e.currentTarget))}
                onClick={() => goCat(key)}
              >
                {name} <span className="bm-cat__count">{n}</span>
              </button>
            );
          })}
        {/* A525 (F-291, Enrico 25.12. 18:14): neue Kategorie ohne Umweg */}
        {newCat === null ? (
          <button ref={addBtn} type="button" className={over === 'new' ? 'srcc__jump srcc__newcat is-over' : 'srcc__jump srcc__newcat'} onClick={() => setNewCat('')} {...target('new', () => (setPicked(new Set(drag)), setNewCat('')))}>
            <Icon name="plus" size={12} className="icon icon--inline" /> {SOURCE_ACT_TEXT.newCategory}
          </button>
        ) : (
          <form className="srcact__new" onSubmit={addCat} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeNew(); } }}>
            <input autoFocus value={newCat} maxLength={60} aria-label={BULK_TEXT.newCategoryName} placeholder={BULK_TEXT.newCategoryPlaceholder} onChange={(e) => setNewCat(e.target.value)} />
            <button type="submit" disabled={!newCat.trim()}>{picked.size ? BULK_TEXT.createCategory : SOURCE_ACT_TEXT.add}</button>
          </form>
        )}
        <span className="srcc__said" role="status">{catSaid}</span>
      </nav>
      {list.length === 0 && <p className="overview__empty">{DESK_LAYOUT_TEXT.sourcesNone}</p>}
      <div className="srcc__groups" ref={groupsRef}>
        {[...list].sort((a, b) => wide(a) - wide(b)).map((g) => {
          const name = g.category?.name ?? CATEGORY_TEXT.none; const key = g.category?.id ?? 'none';
          return (
            <section key={key} data-cat={key} {...catTarget(g.category && g.category.id !== NO_CATEGORY ? g.category.id : undefined)} className={['srcc__group sunken', wide(g) && 'is-wide', over === key && 'is-over', catDrag === key && 'is-moving', catOver?.id === key && (catOver.after ? 'is-after' : 'is-before')].filter(Boolean).join(' ')} {...target(key, (e) => dropInto(key === 'none' ? NO_CATEGORY : key, (e.target as Element).closest?.('.srcc__row')?.querySelector<HTMLElement>('.bm-pick') ?? e.currentTarget.querySelector<HTMLElement>('.srcc__cat')))} aria-label={`${name}, ${g.items.length}`}>
              <CatHead ws={p.ws} dispatch={p.dispatch} category={g.category} name={name} n={g.items.length} onStep={stepCat} onDrag={(id) => (id ? window.setTimeout(() => setCatDrag(id), 0) : endCat())} />
              <CatPick name={name} ids={g.items.map((b) => b.id)} picked={picked} setPicked={setPicked} />
              {g.items.length === 0 && (
                <div className="srcc__none">
                  {SOURCE_ACT_TEXT.empty}
                  {g.category && (
                    <button
                      type="button"
                      className="srcc__catdel"
                      aria-label={SOURCE_ACT_TEXT.catDeleteOf(name)}
                      onClick={(e) => {
                        const sec = e.currentTarget.closest('.srcc__group');
                        const near = sec?.nextElementSibling ?? sec?.previousElementSibling;
                        deleteCategoryWithUndo(p.ws, p.dispatch, g.category!.id, near?.querySelector<HTMLElement>('.srcc__cat'));
                      }}
                    >
                      <Icon name="trash" size={12} className="icon icon--inline" /> {SOURCE_ACT_TEXT.catDelete}
                    </button>
                  )}
                </div>
              )}
              <ul className="srcc__list">
                {fold.cut(key, g.items).map((b) => (
                  <li key={b.id} data-src={b.id} className={drag?.includes(b.id) ? 'srcc__row bm-dragging' : 'srcc__row'} title={b.url} draggable onDragStart={(e) => { const ids = startSourceDrag(e, p.ws, b, picked); window.setTimeout(() => setDrag(ids), 0); }} onDragEnd={endDrag} onKeyDown={(e) => rowKeys(e, { ws: p.ws, b, picked, onEdit: setEdit })}>
                    <input type="checkbox" className="bm-pick" checked={picked.has(b.id)} onChange={() => setPicked(togglePicked(picked, b.id))} aria-label={PAUSE_TEXT.selectItem(b.title)} />
                    <KeepToggle ws={p.ws} id={b.id} title={b.title} keep={!!b.keep} dispatch={p.dispatch} />
                    {/* Klick auf Name/Adresse setzt den Haken – wie früher die ganze Zeile */}
                    <span className="srcc__label" onClick={() => setPicked(togglePicked(picked, b.id))} aria-hidden="true">
                      <SiteIcon url={b.url} on={display.favicons} />
                      <span className="srcc__title">{b.title}</span>
                    </span>
                    {picked.has(b.id) && <SourceActions ws={p.ws} b={b} picked={picked} setPicked={setPicked} dispatch={p.dispatch} onEdit={setEdit} />}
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
      <SourcePeek ws={p.ws} picked={picked} off={!!edit || !!drag} />
      {edit && (
        <EditBeside
          ws={p.ws}
          b={edit}
          dispatch={p.dispatch}
          onOther={setEdit}
          onDone={(text) => {
            setEdit(null);
            if (!text) return;
            noteT.stop();
            setNote({ id: edit.id, text });
            noteT.arm(() => setNote(null));
          }}
        />
      )}
    </div>
  );
}

/** Überschrift einer Kategorie. A531 (Enrico 26.12. 09:12): Name hier ändern – Stift, Doppelklick oder F2 */
function CatHead(p: { ws: Workspace; dispatch: (a: Action) => void; category?: Category | null; name: string; n: number; onStep: (id: string, step: -1 | 1) => void; onDrag: (id: string | null) => void }) {
  const c = p.category && p.category.id !== NO_CATEGORY ? p.category : undefined;
  const [draft, setDraft] = useState<string | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const taken = !!c && draft !== null && !!draft.trim() && (categoryByName(p.ws, draft.trim())?.id ?? c.id) !== c.id;
  const end = (back: boolean) => (setDraft(null), back && window.setTimeout(() => head.current?.focus({ preventScroll: true }), 0));
  const save = (back: boolean) => {
    const name = (draft ?? '').trim();
    if (!c || draft === null) return;
    if (taken) return back ? undefined : end(false);
    end(back);
    if (!name || name === c.name) return;
    const old = c.name;
    p.dispatch({ type: 'renameCategory', id: c.id, name });
    window.setTimeout(() => flash({ text: SOURCE_ACT_TEXT.catRenamed(name), action: { label: PAUSE_TEXT.undo, run: () => (p.dispatch({ type: 'renameCategory', id: c.id, name: old }), flash({ text: PAUSE_TEXT.undone })) } }), 0);
  };
  const start = () => c && setDraft(c.name);
  const icon = c && <Icon name={categoryIcon(c)} size={13} className="icon icon--inline" />;
  if (c && draft !== null)
    return (
      <div className="srcc__cat srcc__catedit">
        {icon}
        <input
          autoFocus
          value={draft}
          maxLength={60}
          aria-label={SOURCE_ACT_TEXT.catRenameOf(p.name)}
          aria-invalid={taken || undefined}
          title={DIALOG_TEXT.renameHint}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => save(false)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation(); // Esc beendet nur das Umbenennen, nicht das Cockpit
            if (e.key === 'Enter') save(true);
            else end(true);
          }}
        />
        {taken && <span className="srcc__said" role="status">{SOURCE_ACT_TEXT.exists((draft ?? '').trim())}</span>}
      </div>
    );
  return (
    <h4
      ref={head}
      className={c ? 'srcc__cat is-movable' : 'srcc__cat'}
      tabIndex={-1}
      draggable={!!c}
      onDragStart={(e) => {
        if (!c) return;
        e.stopPropagation();
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', c.name);
        p.onDrag(c.id);
      }}
      onDragEnd={() => p.onDrag(null)}
      onDoubleClick={start} onKeyDown={(e) => { if (e.key === 'F2' && c) (e.preventDefault(), start()); }}>
      {icon} {p.name} <span className="bm-cat__count">{p.n}</span>
      {c && (
        <button
          type="button"
          className="srcc__catname srcc__catgrip"
          title={LIB_TEXT.moveCategoryHint}
          aria-label={LIB_TEXT.moveCategory(p.name, p.ws.categories.findIndex((x) => x.id === c.id) + 1, p.ws.categories.length)}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0;
            if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            e.stopPropagation();
            p.onStep(c.id, step);
          }}
        >
          <span aria-hidden="true">⠿</span>
        </button>
      )}
      {c && (
        <button type="button" className="srcc__catname" title={SOURCE_ACT_TEXT.catRename} aria-label={SOURCE_ACT_TEXT.catRenameOf(p.name)} onClick={start}>
          <Icon name="edit" size={12} />
        </button>
      )}
    </h4>
  );
}
