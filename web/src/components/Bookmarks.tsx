import { SourceNotes, noteName, openNote } from './SourceChips';
import { FoldButton, useFold } from './Fold';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { LibraryWheel, NoteLibrary, notesOfPanel, useLibMode } from './LibraryNotes';
import { notesOfSource, originNotesOf, pageTitle, sourceForUrl, sourcesFromNote } from '../workspace/noteSources';
import { titleOf as noteTitleOf } from '../workspace/notes';
import { LIB_TEXT, LINK_CHECK_TEXT, SOURCE_FORM_TEXT, SOURCE_OPEN_TEXT, SOURCE_SUGGEST_TEXT } from '../workspace/terms';
import { sourceSuggestions } from '../workspace/sourceSuggest';
import { type SourceOpen, openHint, openOf } from '../workspace/sourceOpen';
import { type CheckEvery, type CheckMemo, type LinkState, checkDue, checkLinks, linkSummary, linkTargets, memoAfter, memoKey, readMemo, writeMemo } from '../workspace/linkCheck';
import { PROBE } from '../workspace/probe';
import { SiteIcon, useDisplay } from './SiteIcon';
import { categoryIcon } from '../workspace/icons';
import { WbLibraryGroup } from './WbFolder';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { type Action, reducer } from '../workspace/useWorkspace';
import type { Bookmark, Workspace } from '../workspace/types';
import { SourcePeek } from './SourcePreview';
import { CategoryMenu, CollectionMenu, SourceActions, bulkWithUndo, openRow, rowKeys, dropSources, startSourceDrag } from './SourceActions';
import { SOURCE_ACT_TEXT } from '../workspace/terms';
import { type BulkChange, NO_CATEGORY, categoryByName, collectionSize, groups, originGroups, originKey, originOf, originText } from '../workspace/bookmarks';
import { hostOf, newId } from '../workspace/workspace';
import { CATEGORY_TEXT, BULK_TEXT, DIALOG_TEXT, NOTE_TEXT, PAUSE_TEXT, TERMS } from '../workspace/terms';
import { offerTourOnce, requestTour } from '../workspace/tour';
import { flash } from '../workspace/flash';

/** Zuletzt gewählte Kategorie, damit mehrere Lesezeichen hintereinander schnell in dieselbe gehen. */
let lastCategory = NO_CATEGORY;

/** Symbol für die Sammlung (F-20): Lesezeichen-Band mit Zeilen. */
export const CollectionIcon = (
  <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className="icon">
    <path d="M3 1.8h6.2v12.4L6.1 11.6 3 14.2z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M11 4h3M11 7h3M11 10h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

/** Seitenleiste im Panel: liegt über der Seite, lässt sich mit Esc oder × schließen. */
function Drawer(props: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && props.onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [props]);
  return (
    // Zeiger-Ereignisse bleiben in der Leiste, damit Wischen am Panel (Stapel) nicht auslöst.
    <aside className="drawer" onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <header className="drawer__head">
        <button type="button" className="drawer__x" onClick={props.onClose} title={LIB_TEXT.closeHint} aria-label={LIB_TEXT.close}>
          <Icon name="close" size={14} />
        </button>
        <h3>{props.title}</h3>
      </header>
      <div className="drawer__body">{props.children}</div>
      {props.footer && <footer className="drawer__foot">{props.footer}</footer>}
    </aside>
  );
}

/** Neues Lesezeichen mit Vorgaben für die gerade gezeigte Seite. */
export function draftFor(url: string, title: string, panelId: string): Bookmark {
  return { id: newId(), title, url, category: lastCategory, tags: [], panels: [panelId] };
}

const NEW = '__neu__';

/** F-14, F-30, F-31: Lesezeichen anlegen oder bearbeiten. */
export function BookmarkEditor(props: {
  ws: Workspace;
  bookmark: Bookmark;
  isNew: boolean;
  dispatch: (a: Action) => void;
  onDone: (text?: string) => void;
  /** V207: andere Source mit derselben Adresse öffnen */
  onEditOther?: (b: Bookmark) => void;
}) {
  const { ws, bookmark: b } = props;
  const fromNotes = originNotesOf(ws, b);
  // V271 (Regel: Vorschläge gleich einsetzen): Bei einer neuen Source stehen der vorgeschlagene Titel und die
  // vorgeschlagene Kategorie schon im Feld – ändern geht wie immer; „Übernehmen“ braucht es dann nicht mehr.
  const first = useRef<ReturnType<typeof sourceSuggestions> | null>(null);
  const cat0 = ws.categories.some((c) => c.id === b.category) ? b.category : ws.categories.length ? NO_CATEGORY : NEW;
  if (first.current === null) first.current = props.isNew ? sourceSuggestions(ws, { id: b.id, title: b.title, url: b.url, category: cat0 === NEW ? NO_CATEGORY : cat0 }) : null;
  const pre = first.current;
  const [title, setTitle] = useState(pre?.title ?? b.title);
  const [url, setUrl] = useState(b.url);
  const [category, setCategory] = useState(pre?.category ? (pre.category.id !== undefined ? pre.category.id : NEW) : cat0);
  const [newCat, setNewCat] = useState(pre?.category && pre.category.id === undefined ? pre.category.name : '');
  const [tags, setTags] = useState(b.tags.join(', '));
  const [note, setNote] = useState(b.note ?? '');
  const [panels, setPanels] = useState<string[]>(b.panels);
  const [keep, setKeep] = useState(!!b.keep);
  // V208 (F-37 Rest): wo die Source aufgeht
  const [open, setOpen] = useState<SourceOpen>(openOf(b));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  // A451: Ohne Adresse (Launcher, „+ Source anlegen“) beginnt man bei der Adresse
  useEffect(() => {
    const el = b.url ? titleRef.current : urlRef.current;
    el?.focus();
    el?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // V207 (F-38 Rest): Vorschläge für Titel, Symbol und Kategorie, gleiche Adresse – am Ort unter der Adresse
  const display = useDisplay();
  const sug = sourceSuggestions(ws, { id: b.id, title, url, category: category === NEW && newCat.trim() ? '__eigen__' : category === NEW ? NO_CATEGORY : category });
  const [said, setSaid] = useState('');
  const catRef = useRef<HTMLSelectElement>(null);
  // Der Knopf verschwindet nach dem Übernehmen – Fokus ins übernommene Feld, damit er nicht verloren geht (NF-03)
  const takeTitle = (t: string) => {
    setTitle(t);
    titleRef.current?.focus();
  };
  const takeCategory = (c: NonNullable<typeof sug.category>) => {
    if (c.id !== undefined) {
      setCategory(c.id);
      catRef.current?.focus();
    } else {
      setCategory(NEW);
      setNewCat(c.name);
    }
  };

  const save = () => {
    if (!url.trim()) return;
    let cat = category === NEW ? NO_CATEGORY : category;
    if (category === NEW && newCat.trim()) {
      const found = categoryByName(ws, newCat);
      cat = found?.id ?? newId();
      if (!found) props.dispatch({ type: 'addCategory', id: cat, name: newCat });
    }
    lastCategory = cat;
    // F-185: neue Sources von Hand (☆ oder Library); beim Ändern bleibt die Herkunft
    const origin = b.origin ?? (props.isNew ? originOf(ws, 'hand') : undefined);
    props.dispatch({ type: 'saveBookmark', bookmark: { ...b, title, url, category: cat, tags: tags.split(','), note, panels, origin, keep, open: open === 'auto' ? undefined : open } });
    props.onDone(props.isNew ? SOURCE_FORM_TEXT.saved : SOURCE_FORM_TEXT.changed);
  };

  return (
    <Drawer
      title={props.isNew ? SOURCE_FORM_TEXT.headNew : SOURCE_FORM_TEXT.headEdit}
      onClose={() => props.onDone()}
      footer={
        <>
          {!props.isNew &&
            (confirmDelete ? (
              <button data-del=""
                type="button"
                className="drawer__danger"
                onClick={() => {
                  props.dispatch({ type: 'deleteBookmark', id: b.id });
                  props.onDone(SOURCE_FORM_TEXT.deleted);
                }}
              >
                {SOURCE_FORM_TEXT.deleteSure}
              </button>
            ) : (
              <button data-del="" type="button" className="drawer__quiet" onClick={() => setConfirmDelete(true)}>
                {SOURCE_FORM_TEXT.delete}
              </button>
            ))}
          <span className="drawer__grow" />
          <button type="button" onClick={() => props.onDone()}>
            {SOURCE_FORM_TEXT.cancel}
          </button>
          <button type="submit" form={`bm-${b.id}`} className="drawer__primary" disabled={!url.trim()}>
            {SOURCE_FORM_TEXT.save}
          </button>
        </>
      }
    >
      <form
        id={`bm-${b.id}`}
        className="bm-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label>
          {SOURCE_FORM_TEXT.title}
          <input ref={titleRef} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={hostOf(url) || SOURCE_FORM_TEXT.title} />
        </label>
        <label>
          {SOURCE_FORM_TEXT.address}
          <input ref={urlRef} value={url} onChange={(e) => setUrl(e.target.value)} spellCheck={false} required />
        </label>
        {(sug.symbol || sug.title || sug.category || sug.same) && (
          <div className="bm-sug" role="group" aria-label={SOURCE_SUGGEST_TEXT.group}>
            {sug.same && (
              <p className="bm-sug__same">
                <span>
                  {SOURCE_SUGGEST_TEXT.same(sug.same.title || hostOf(sug.same.url))} {props.isNew && SOURCE_SUGGEST_TEXT.sameHint}
                </span>
                {props.onEditOther && (
                  <button type="button" onClick={() => sug.same && props.onEditOther?.(sug.same)}>
                    {SOURCE_SUGGEST_TEXT.sameEdit}
                  </button>
                )}
              </p>
            )}
            {sug.symbol && (
              <p className="bm-sug__row" title={SOURCE_SUGGEST_TEXT.symbolHint}>
                <SiteIcon url={url} size={18} on={display.favicons} />
                <span>{display.favicons ? SOURCE_SUGGEST_TEXT.symbol(sug.symbol) : SOURCE_SUGGEST_TEXT.symbolOff(sug.symbol)}</span>
              </p>
            )}
            {sug.title && (
              <p className="bm-sug__row">
                <span>{SOURCE_SUGGEST_TEXT.title(sug.title)}</span>
                <button type="button" aria-label={SOURCE_SUGGEST_TEXT.takeTitle(sug.title)} onClick={() => (takeTitle(sug.title!), setSaid(SOURCE_SUGGEST_TEXT.taken(SOURCE_FORM_TEXT.title)))}>
                  {SOURCE_SUGGEST_TEXT.take}
                </button>
              </p>
            )}
            {sug.category && (
              <p className="bm-sug__row">
                <span>
                  {SOURCE_SUGGEST_TEXT.category(sug.category.name)}{' '}
                  <small>
                    ({sug.category.id === undefined ? `${SOURCE_SUGGEST_TEXT.isNew}, ` : ''}
                    {SOURCE_SUGGEST_TEXT.from[sug.category.from]})
                  </small>
                </span>
                <button type="button" aria-label={SOURCE_SUGGEST_TEXT.takeCategory(sug.category.name)} onClick={() => (takeCategory(sug.category!), setSaid(SOURCE_SUGGEST_TEXT.taken(SOURCE_FORM_TEXT.category)))}>
                  {SOURCE_SUGGEST_TEXT.take}
                </button>
              </p>
            )}
            {sug.title && sug.category && (
              <p className="bm-sug__row bm-sug__all">
                <button
                  type="button"
                  onClick={() => {
                    takeTitle(sug.title!);
                    takeCategory(sug.category!);
                    setSaid(SOURCE_SUGGEST_TEXT.taken(SOURCE_FORM_TEXT.titleAndCategory));
                  }}
                >
                  {SOURCE_SUGGEST_TEXT.takeAll}
                </button>
              </p>
            )}
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {said}
        </p>
        {/* F-185: ruhige Zeile direkt unter der Adresse (sonst unter langer Portal-Liste versteckt), wer die Source wann und woher angelegt hat */}
        {!props.isNew && (
          <p className="bm-origin" title={TERMS.origin}>
            {originText(b.origin)}
          </p>
        )}
        {/* V295 (Regel „Eine Source zeigt, aus welcher Notiz sie kommt“): gleicher Knopf wie oben im Kartenfenster einer Aufgabe – öffnet die Notiz */}
        {!props.isNew && fromNotes.length > 0 && (
          <p className="cardwin__from bm-from" role="group" aria-label={SOURCE_FORM_TEXT.fromNotes}>
            {fromNotes.map((n) => {
              const nt = noteTitleOf(n) || NOTE_TEXT.untitled;
              return (
                <button key={n.id} type="button" className="cardwin__frombtn" title={SOURCE_FORM_TEXT.fromNoteHint(nt)} aria-label={SOURCE_FORM_TEXT.fromNoteHint(nt)} onClick={() => (props.onDone(), openNote(n.id))}>
                  <span aria-hidden="true">↗︎</span> {SOURCE_FORM_TEXT.fromNote(nt)}
                </button>
              );
            })}
          </p>
        )}
        <label>
          {SOURCE_FORM_TEXT.category}
          <select ref={catRef} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value={NO_CATEGORY}>{SOURCE_FORM_TEXT.noCategory}</option>
            {ws.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value={NEW}>{SOURCE_FORM_TEXT.newCategory}</option>
          </select>
        </label>
        {category === NEW && (
          <label>
            {SOURCE_FORM_TEXT.newCategoryName}
            <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder={SOURCE_FORM_TEXT.newCategoryPlaceholder} autoFocus />
          </label>
        )}
        <label>
          {SOURCE_FORM_TEXT.tags} <small>{SOURCE_FORM_TEXT.tagsNote}</small>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder={SOURCE_FORM_TEXT.tagsPlaceholder} />
        </label>
        <label>
          {SOURCE_FORM_TEXT.note} <small>{SOURCE_FORM_TEXT.optional}</small>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </label>
        {/* F-202: Tabs mit dieser Source pausieren nie */}
        <label className="bm-check" title={PAUSE_TEXT.sourceKeepHint}>
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} aria-describedby="bm-keep-hint" />
          <Icon name="keep" size={14} /> {PAUSE_TEXT.sourceKeep}
        </label>
        <p className="bm-hint" id="bm-keep-hint">{PAUSE_TEXT.sourceKeepHint}</p>
        {/* V208 (F-37 Rest): Öffnen je Source – geht vor der Wahl je Domain */}
        <div className="bm-openform">
          <span className="bm-open__label" aria-hidden="true">
            {SOURCE_OPEN_TEXT.wheel}
          </span>
          <ModeWheel
            id="bm-open"
            label={SOURCE_FORM_TEXT.openLabel(SOURCE_OPEN_TEXT.wheel)}
            value={open}
            onChange={(v) => setOpen(v as SourceOpen)}
            options={[
              { id: 'auto', name: SOURCE_OPEN_TEXT.nameAuto, icon: 'rules' },
              { id: 'portal', name: SOURCE_OPEN_TEXT.namePortal, icon: 'portal' },
              { id: 'out', name: SOURCE_OPEN_TEXT.nameOut, icon: 'external' },
            ]}
          />
          <p className="bm-hint" id="bm-open-hint" aria-live="polite">{openHint(ws, url, open, SOURCE_OPEN_TEXT)}</p>
        </div>
        {/* F-14, F-32: in der Sammlung eines oder mehrerer Panels ablegen */}
        <fieldset>
          <legend>{SOURCE_FORM_TEXT.inLibraryOf}</legend>
          {ws.panels.map((p) => (
            <label key={p.id} className="bm-check">
              <input
                type="checkbox"
                checked={panels.includes(p.id)}
                onChange={(e) => setPanels((list) => (e.target.checked ? [...list, p.id] : list.filter((x) => x !== p.id)))}
              />
              {p.name}
            </label>
          ))}
          {panels.length === 0 && <p className="bm-hint">{SOURCE_FORM_TEXT.noPortal}</p>}
        </fieldset>
      </form>
    </Drawer>
  );
}

/** F-20, F-31, F-32, F-33: Menü der Sammlung, nach Kategorien gegliedert und durchsuchbar. */
export function CollectionDrawer(props: {
  ws: Workspace;
  panelId: string;
  panelName: string;
  /** Ist die gezeigte Seite schon gespeichert? Dann heißt der Knopf „bearbeiten“. */
  saved?: boolean;
  dispatch: (a: Action) => void;
  onOpen: (url: string) => void;
  onEdit: (b: Bookmark) => void;
  onSaveCurrent?: () => void;
  /** F-36: Lesezeichen aus dem Browser übernehmen. */
  onImport?: () => void;
  onClose: () => void;
  /** V348 (F-281 Schritt 3): Datei bzw. ganzen Weiterbildungsordner im Tab zeigen */
  onShowFolder?: (path: string) => void;
}) {
  const { ws, panelId } = props;
  const own = collectionSize(ws, panelId);
  const [scope, setScope] = useState<'panel' | 'all'>(own > 0 ? 'panel' : 'all');
  const [query, setQuery] = useState('');
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [editCat, setEditCat] = useState<string | null>(null);
  const [catDraft, setCatDraft] = useState('');
  const [deleteCat, setDeleteCat] = useState<string | null>(null);
  const [newCat, setNewCat] = useState('');
  // F-144: Kategorie, die gerade gezogen wird, und Ansage für Bildschirmleser
  const [dragCat, setDragCat] = useState<string | null>(null);
  /** Wohin die gezogene Kategorie fällt: vor oder hinter diese Kategorie. */
  const [catDrop, setCatDrop] = useState<{ id: string; after: boolean } | null>(null);
  const [announce, setAnnounce] = useState('');
  // F-202 Stufe 2: Mehrfachauswahl (Haken je Source), z. B. „Ausgewählte nie pausieren“
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const catCount = ws.categories.length;
  const moveCat = (id: string, to: number) => {
    const target = Math.max(0, Math.min(catCount - 1, to));
    const name = ws.categories.find((c) => c.id === id)?.name ?? '';
    props.dispatch({ type: 'moveCategory', id, to: target });
    setAnnounce(LIB_TEXT.movedCategory(name, target + 1, catCount));
  };
  // V297 (Recherche): Library nach Herkunfts-Notiz filtern – Sources einer Notiz liegen oft in anderen Portalen
  const from = useFromNote(ws, () => setScope('all'));
  const fromIds = from.ids;
  const found = groups(ws, scope === 'panel' ? panelId : null, query).map((g) => (fromIds ? { ...g, items: g.items.filter((b) => fromIds.has(b.id)) } : g));
  const origin = useOrigin(ws, found.flatMap((g) => g.items)); // A521 (F-185)
  const list = found
    .map((g) => (origin.on ? { ...g, items: g.items.filter(origin.keep) } : g))
    .filter((g) => (!fromIds && !origin.on) || g.items.length > 0);
  const display = useDisplay();
  const [catSaid, setCatSaid] = useState('');
  const total = list.reduce((n, g) => n + g.items.length, 0);
  const shownIds = list.flatMap((g) => g.items.map((b) => b.id));
  const fold = useFold(!!query.trim() || !!fromIds || origin.on); // A503: eine lange Kategorie schiebt die anderen nicht mehr aus dem Bild
  const togglePick = (id: string) => setPicked((old) => togglePicked(old, id));
  // V97 (L1–L4): Library-Rad „Sources · Notizen“ – Wahl je Portal gemerkt
  const [libMode, setLibModeRaw] = useLibMode(panelId);
  // V298: Notiz-Bibliothek nach Source filtern; Sprung „↳ Alle Notizen …“ an einer Source stellt das Rad auf „Notizen“
  const [libSrc, setLibSrc] = useState<string | null>(null);
  const setLibMode = (m: typeof libMode) => (setLibModeRaw(m), m === 'sources' && setLibSrc(null));
  const showSrcNotes = (id: string) => (setLibSrc(id), setLibModeRaw('notes'));
  const panelOnly = notesOfPanel(ws, panelId);
  // eine Source aus „Alle“ kann Notizen außerhalb dieses Portals haben – die gehören dann mit in die Liste
  const panelNotes = libSrc ? [...panelOnly, ...notesOfSourceId(ws, libSrc).filter((n) => !panelOnly.some((x) => x.id === n.id))] : panelOnly;
  const pageUrl = (() => {
    const pm = ws.panels.find((x) => x.id === panelId);
    return pm?.tabs.find((t) => t.id === pm.activeTab)?.url;
  })();

  /** A527: gehört das gezogene Lesezeichen zu mehreren gewählten, kommen alle mit in die Kategorie (wie im Cockpit) */
  const many = (id: string) => picked.has(id) && picked.size > 1;
  const dropMany = (id: string, category: string, at: HTMLElement | null) => {
    const spot = at?.matches('.bm-pick') ? at : at?.querySelector<HTMLElement>('button');
    if (many(id) && dropSources(ws, props.dispatch, [...picked], category, spot)) setPicked(new Set());
  };
  const endDrag = () => {
    setDrag(null);
    setDragCat(null);
    setCatDrop(null);
    setOver(null);
  };
  const renameCat = () => {
    if (editCat) props.dispatch({ type: 'renameCategory', id: editCat, name: catDraft });
    setEditCat(null);
  };

  return (
    <Drawer
      title={`Library · ${props.panelName}`}
      onClose={props.onClose}
      footer={
        libMode === 'notes' ? undefined : <form
          className="bm-newcat"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCat.trim()) return;
            props.dispatch({ type: 'addCategory', id: newId(), name: newCat });
            setCatSaid(DIALOG_TEXT.created(LIB_TEXT.categoryCreated(newCat.trim())));
            setNewCat('');
            setScope('all');
          }}
        >
          <input
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            onKeyDown={(e) => {
              // F-191 (a): Esc leert erst das Feld, danach schließt die Library wie gewohnt
              if (e.key === 'Escape' && newCat) {
                e.preventDefault();
                e.stopPropagation();
                setNewCat('');
              }
            }}
            placeholder={LIB_TEXT.newCategory}
            aria-label={LIB_TEXT.newCategory}
            title={DIALOG_TEXT.createHint}
          />
          {/* F-191 (a): sichtbarer Abschluss „Anlegen“ / „Abbrechen“ (Enter / Esc) */}
          <button type="button" className="bm-newcat__cancel" disabled={!newCat} onClick={() => setNewCat('')}>
            {DIALOG_TEXT.cancel}
          </button>
          <button type="submit" className="drawer__primary" disabled={!newCat.trim()}>
            {DIALOG_TEXT.create}
          </button>
          <span className="sr-only" role="status">
            {catSaid}
          </span>
        </form>
      }
    >
      {/* V97 (L1): oberstes Rad – an derselben Stelle wie im Cockpit „Library“ */}
      <div className="lib-top">
        <LibraryWheel value={libMode} onChange={setLibMode} sources={own} notes={panelOnly.length} />
      </div>
      {libMode === 'notes' ? (
        <NoteLibrary ws={ws} notes={panelNotes} src={libSrc} onSrc={setLibSrc} dispatch={props.dispatch} empty={LIB_TEXT.emptyPanel} page={pageUrl ? { url: pageUrl, title: sourceForUrl(ws, pageUrl)?.title || pageTitle(pageUrl) } : undefined} />
      ) : (
      <>
      <div className="bm-tools">
        {/* V84 (F-216, U6): Dieses Portal | Alle als Umschalt-Rad („Panel“ heißt seit F-183 „Portal“) */}
        <ModeWheel
          className="bm-scope"
          label={LIB_TEXT.scopeLabel}
          value={scope}
          onChange={(v) => setScope(v as typeof scope)}
          options={[
            { id: 'panel', name: LIB_TEXT.scopePortal(own), icon: 'portal' },
            { id: 'all', name: LIB_TEXT.scopeAll(ws.bookmarks.length), icon: 'source' },
          ]}
        />
        <input className="bm-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={LIB_TEXT.search} aria-label={LIB_TEXT.searchLabel} />
        {origin.field}
        {from.chip}
        {props.onSaveCurrent && (
          <button type="button" className="bm-save-current" onClick={props.onSaveCurrent}>
            <Icon name={props.saved ? 'starOn' : 'star'} className="icon icon--inline" /> {props.saved ? LIB_TEXT.editThis : LIB_TEXT.saveThis}
          </button>
        )}
      </div>
      {/* V206 (F-38): Erreichbarkeit der gezeigten Sources – Ergebnis direkt unter der Leiste (Meldung am Ort) */}
      {total > 0 && <LinkCheck items={list.flatMap((g) => g.items)} all={ws.bookmarks} onOpen={props.onOpen} onEdit={props.onEdit} />}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      {total > 0 && <PickBar ws={ws} shownIds={shownIds} picked={picked} setPicked={setPicked} dispatch={props.dispatch} />}
      {total === 0 && list.length === 0 && (
        <p className="bm-hint">
          {fromIds ? LIB_TEXT.fromNone : query || origin.on ? LIB_TEXT.none : scope === 'panel' ? LIB_TEXT.emptyPortal : LIB_TEXT.emptyLibrary}
        </p>
      )}
      {/* F-36: eine leere Library lässt sich mit den eigenen Lesezeichen füllen */}
      {!query && ws.bookmarks.length === 0 && props.onImport && (
        <button type="button" className="bm-import" onClick={props.onImport} title={TERMS.importBookmarks}>
          {LIB_TEXT.importBrowser}
        </button>
      )}
      {list.map((g) => {
        const catId = g.category?.id ?? NO_CATEGORY;
        const key = `cat:${catId}`;
        return (
          <section
            key={key}
            className={[
              'bm-group',
              dragCat === catId && 'bm-group--dragging',
              catDrop?.id === catId && (catDrop.after ? 'bm-group--after' : 'bm-group--before'),
            ]
              .filter(Boolean)
              .join(' ')}
            // F-144: Die ganze Kategorie ist Ziel; obere Hälfte = davor, untere = dahinter
            onDragOver={(e) => {
              if (!dragCat || !g.category || dragCat === catId) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              const r = e.currentTarget.getBoundingClientRect();
              const after = e.clientY > r.top + r.height / 2;
              if (catDrop?.id !== catId || catDrop.after !== after) setCatDrop({ id: catId, after });
            }}
            onDrop={(e) => {
              if (!dragCat || !catDrop) return;
              e.preventDefault();
              const rest = ws.categories.filter((c) => c.id !== dragCat);
              const at = rest.findIndex((c) => c.id === catDrop.id);
              if (at >= 0) moveCat(dragCat, at + (catDrop.after ? 1 : 0));
              endDrag();
            }}
          >
            <div
              className={over === key ? 'bm-cat bm-over' : 'bm-cat'}
              // F-144: Kategorien (nicht „Ohne Kategorie“) lassen sich am Kopf ziehen
              draggable={!!g.category && editCat !== catId}
              onDragStart={(e) => {
                if (!g.category || e.target !== e.currentTarget) return;
                setDragCat(catId);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', g.category.name);
              }}
              onDragEnd={endDrag}
              onDragOver={(e) => {
                if (!drag) return;
                e.preventDefault();
                setOver(key);
              }}
              onDragLeave={() => setOver((o) => (o === key ? null : o))}
              onDrop={(e) => {
                if (!drag) return;
                e.preventDefault();
                if (many(drag)) dropMany(drag, catId, e.currentTarget);
                else props.dispatch({ type: 'moveBookmark', id: drag, to: 0, category: catId });
                endDrag();
              }}
            >
              {g.category && (
                <button
                  type="button"
                  className="bm-icon bm-cat__grip"
                  title={LIB_TEXT.moveCategoryHint}
                  aria-label={LIB_TEXT.moveCategory(g.category.name, ws.categories.findIndex((c) => c.id === catId) + 1, catCount)}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                    e.preventDefault();
                    const at = ws.categories.findIndex((c) => c.id === catId);
                    moveCat(catId, at + (e.key === 'ArrowUp' ? -1 : 1));
                  }}
                >
                  ⋮⋮
                </button>
              )}
              {editCat === catId && g.category ? (
                <input
                  className="bm-cat__input"
                  title={DIALOG_TEXT.renameHint}
                  value={catDraft}
                  autoFocus
                  onChange={(e) => setCatDraft(e.target.value)}
                  onBlur={renameCat}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') renameCat();
                    if (e.key === 'Escape') {
                      e.preventDefault(); // schließt nur das Umbenennen, nicht die Leiste
                      setEditCat(null);
                    }
                  }}
                  aria-label={LIB_TEXT.renameCategory}
                />
              ) : (
                <span className="bm-cat__name" onDoubleClick={() => g.category && (setEditCat(catId), setCatDraft(g.category.name))}>
                  {g.category && <Icon name={categoryIcon(g.category)} size={14} className="icon bm-cat__icon" />}
                  {g.category?.name ?? 'Ohne Kategorie'}
                </span>
              )}
              <span className="bm-cat__count">{g.items.length}</span>
              {g.category && (
                <>
                  <button type="button" className="bm-icon" title={LIB_TEXT.renameCategory} aria-label={LIB_TEXT.renameCategory} onClick={() => (setEditCat(catId), setCatDraft(g.category!.name))}>
                    ✎
                  </button>
                  {deleteCat === catId ? (
                    <button data-del=""
                      type="button"
                      className="bm-icon bm-icon--danger"
                      title={LIB_TEXT.deleteCategoryHint}
                      onClick={() => {
                        props.dispatch({ type: 'deleteCategory', id: catId });
                        setDeleteCat(null);
                      }}
                      onBlur={() => setDeleteCat(null)}
                    >
                      {LIB_TEXT.deleteCategorySure}
                    </button>
                  ) : (
                    <button type="button" className="bm-icon" title={LIB_TEXT.deleteCategory} aria-label={LIB_TEXT.deleteCategory} onClick={() => setDeleteCat(catId)}>
                      <Icon name="close" size={14} />
                    </button>
                  )}
                </>
              )}
            </div>
            <CatPick name={g.category?.name ?? CATEGORY_TEXT.none} ids={g.items.map((b) => b.id)} picked={picked} setPicked={setPicked} />
            <ul className="bm-list">
              {fold.cut(key, g.items).map((b) => {
                const mine = b.panels.includes(panelId);
                return (
                  <li
                    key={b.id}
                    data-src={b.id}
                    onKeyDown={(e) => rowKeys(e, { ws, b, picked, onOpen: props.onOpen, onEdit: props.onEdit })}
                    className={['bm-item', drag === b.id && 'bm-dragging', over === b.id && 'bm-over'].filter(Boolean).join(' ')}
                    draggable
                    onDragStart={(e) => {
                      startSourceDrag(e, ws, b, picked);
                      setDrag(b.id);
                    }}
                    onDragEnd={endDrag}
                    onDragOver={(e) => {
                      if (!drag || drag === b.id) return;
                      e.preventDefault();
                      setOver(b.id);
                    }}
                    onDragLeave={() => setOver((o) => (o === b.id ? null : o))}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (drag && many(drag)) dropMany(drag, catId, e.currentTarget.querySelector<HTMLElement>('.bm-pick'));
                      else if (drag) props.dispatch({ type: 'dropBookmark', id: drag, target: b.id });
                      endDrag();
                    }}
                  >
                    <span className="bm-grip" aria-hidden="true">
                      ⋮⋮
                    </span>
                    <input type="checkbox" className="bm-pick" checked={picked.has(b.id)} onChange={() => togglePick(b.id)} aria-label={PAUSE_TEXT.selectItem(b.title)} />
                    <KeepToggle ws={ws} id={b.id} title={b.title} keep={!!b.keep} dispatch={props.dispatch} />
                    <button type="button" className="bm-open" onClick={() => props.onOpen(b.url)} title={`${b.url}${b.note ? `\n${b.note}` : ''}`}>
                      <span className="bm-title">
                        <SiteIcon url={b.url} on={display.favicons} />
                        {b.title}
                      </span>
                      {b.tags.length > 0 && <span className="bm-host">{b.tags.map((t) => `#${t}`).join(' ')}</span>}
                    </button>
                    <SourceNotes ws={ws} id={b.id} url={b.url} title={b.title} origin={b.origin} onFrom={from.filter} onNotes={showSrcNotes} />
                    <button
                      type="button"
                      className={mine ? 'bm-icon bm-pin bm-pin--on' : 'bm-icon bm-pin'}
                      onClick={() => props.dispatch({ type: 'toggleBookmarkPanel', id: b.id, panel: panelId })}
                      title={mine ? LIB_TEXT.portalOut : LIB_TEXT.portalIn}
                      aria-label={mine ? LIB_TEXT.portalOutLabel : LIB_TEXT.portalInLabel}
                      aria-pressed={mine}
                    >
                      <Icon name={mine ? 'starOn' : 'star'} size={14} />
                    </button>
                    {picked.has(b.id) ? (
                      <SourceActions ws={ws} b={b} picked={picked} setPicked={setPicked} dispatch={props.dispatch} onEdit={props.onEdit} onOpen={props.onOpen} />
                    ) : (
                      <button type="button" className="bm-icon" onClick={() => props.onEdit(b)} title={LIB_TEXT.edit} aria-label={LIB_TEXT.edit}>
                        ✎
                      </button>
                    )}
                  </li>
                );
              })}
              {g.items.length === 0 && <li className="bm-empty">{LIB_TEXT.emptyCategory}</li>}
            </ul>
            <FoldButton fold={fold} id={key} name={g.category?.name ?? CATEGORY_TEXT.none} ids={g.items.map((b) => b.id)} picked={picked} />
          </section>
        );
      })}
      {/* V348 (F-281 Schritt 3): Kategorie „Weiterbildung KAM“ – nur lesen, nicht bei „Notizen von …“ */}
      {props.onShowFolder && !fromIds && <WbLibraryGroup query={query} onShow={props.onShowFolder} />}
      <SourcePeek ws={ws} picked={picked} off={!!drag} onOpen={props.onOpen} />
      </>
      )}
    </Drawer>
  );
}

/** F-202 Stufe 2/3: eine Source in der Auswahl an- oder abwählen. */
/** A502 (Enrico 24.12. 16:54 „fehlt auch noch sowas wie alle wählen, über jeder Kategorie“): Haken über den Sources einer Kategorie. Wählt nur, was gerade angezeigt ist. */
export function pickGroup(old: Set<string>, ids: string[], on: boolean): Set<string> {
  const next = new Set(old);
  for (const id of ids) if (on) next.add(id); else next.delete(id);
  return next;
}
export function CatPick(p: { name: string; ids: string[]; picked: Set<string>; setPicked: (s: Set<string>) => void }) {
  const box = useRef<HTMLInputElement>(null);
  const n = p.ids.filter((id) => p.picked.has(id)).length;
  useEffect(() => {
    if (box.current) box.current.indeterminate = n > 0 && n < p.ids.length;
  });
  if (!p.ids.length) return null;
  return (
    <label className="bm-catpick" title={PAUSE_TEXT.selectCat(p.name)}>
      <input ref={box} type="checkbox" className="bm-pick" checked={n === p.ids.length} onChange={(e) => p.setPicked(pickGroup(p.picked, p.ids, e.target.checked))} aria-label={PAUSE_TEXT.selectCat(p.name)} />
      {PAUSE_TEXT.selectCatShort}
    </label>
  );
}
export function togglePicked(old: Set<string>, id: string): Set<string> {
  const next = new Set(old);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/**
 * V50: Sources auf „nie pausieren“ stellen oder zurück – mit Bestätigung unten und „Rückgängig“.
 * Nur Sources, die sich wirklich ändern, werden beim Zurücknehmen wieder umgestellt.
 */
export function keepSourcesWithUndo(ws: Workspace, dispatch: (a: Action) => void, ids: readonly string[], keep: boolean): number {
  const changed = ws.bookmarks.filter((b) => ids.includes(b.id) && !!b.keep !== keep).map((b) => b.id);
  if (changed.length === 0) {
    flash({ text: PAUSE_TEXT.selectedAlready(keep), ms: 4000 });
    return 0;
  }
  dispatch({ type: 'keepSources', ids: changed, keep });
  const one = changed.length === 1 ? ws.bookmarks.find((b) => b.id === changed[0]) : undefined;
  flash({
    text: one ? PAUSE_TEXT.sourceKept(one.title, keep) : PAUSE_TEXT.selectedKept(changed.length, keep),
    ms: 8000,
    action: {
      label: PAUSE_TEXT.undo,
      run: () => {
        dispatch({ type: 'keepSources', ids: changed, keep: !keep });
        flash({ text: PAUSE_TEXT.undone, ms: 3000 });
      },
    },
  });
  return changed.length;
}

/**
 * V50: Schalter je Source (Library und Cockpit) – Pause-Zeichen grau = pausiert normal,
 * rot durchgestrichen = pausiert nie. Ein Klick schaltet um (aria-pressed, NF-03).
 */
export function KeepToggle(p: { ws: Workspace; id: string; title: string; keep: boolean; dispatch: (a: Action) => void }) {
  return (
    <button
      type="button"
      className={p.keep ? 'bm-icon bm-keep-toggle is-on' : 'bm-icon bm-keep-toggle'}
      aria-pressed={p.keep}
      aria-label={PAUSE_TEXT.toggleLabel(p.title)}
      title={p.keep ? PAUSE_TEXT.toggleOn : PAUSE_TEXT.toggleOff}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        keepSourcesWithUndo(p.ws, p.dispatch, [p.id], !p.keep);
      }}
    >
      <Icon name={p.keep ? 'keep' : 'pause'} size={14} className={p.keep ? 'icon bm-keep-icon' : 'icon'} />
    </button>
  );
}

/**
 * F-202 Stufe 2/3, V50 umgebaut: Haken stehen immer an den Sources. Oben „Alle angezeigten wählen“;
 * sobald etwas gewählt ist, erscheint die Leiste „n gewählt: Nie pausieren · Normal pausieren · Fertig“.
 * Nach dem Ausführen ist die Auswahl leer, unten kommt die Bestätigung mit „Rückgängig“.
 */
export function PickBar(props: { ws: Workspace; shownIds: string[]; picked: Set<string>; setPicked: (s: Set<string>) => void; dispatch: (a: Action) => void; }) {
  const { ws, shownIds, picked } = props;
  const allBox = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [cat, setCat] = useState(NO_CATEGORY);
  /** V54 (Wunsch Enrico): neue Kategorie direkt in der Mehrfachauswahl anlegen */
  const [newCat, setNewCat] = useState('');
  const [tags, setTags] = useState('');
  const [panel, setPanel] = useState(ws.panels[0]?.id ?? '');
  const [sure, setSure] = useState(false);
  const [more, setMore] = useState(false);
  const moreId = useId();
  // Nur, was noch existiert, zählt als gewählt (gelöschte Sources fallen heraus)
  const pickedIds = ws.bookmarks.filter((b) => picked.has(b.id)).map((b) => b.id);
  // A525 (Enrico 25.12. 18:21): Die Leiste ist nur für mehrere da; bei einem Lesezeichen stehen die Optionen an der Zeile
  const many = pickedIds.length > 1;
  const one0 = ws.bookmarks.find((b) => b.id === pickedIds[0]);
  const shownPicked = shownIds.filter((id) => picked.has(id)).length;
  useEffect(() => {
    if (allBox.current) allBox.current.indeterminate = shownPicked > 0 && shownPicked < shownIds.length;
  });
  useEffect(() => {
    if (pickedIds.length === 0) setSure(false);
  }, [pickedIds.length]);
  // F-203: Tour beim ersten Mal anbieten, nicht nur über die Suche
  useEffect(() => {
    if (!offerTourOnce('sources')) return;
    const t = window.setTimeout(() => flash({ text: BULK_TEXT.tourOffer, ms: 12000, action: { label: BULK_TEXT.tourStart, run: () => requestTour('sources') } }), 600);
    return () => window.clearTimeout(t);
  }, []);
  const pickAll = (on: boolean) => {
    const next = new Set(picked);
    for (const id of shownIds) if (on) next.add(id);
    else next.delete(id);
    props.setPicked(next);
  };
  // Leiste verschwindet danach – Fokus zurück auf „Alle angezeigten wählen“, nicht ins Leere (NF-03)
  const finish = () => {
    props.setPicked(new Set());
    allBox.current?.focus();
  };
  const keep = (on: boolean) => {
    if (pickedIds.length === 0) return;
    keepSourcesWithUndo(ws, props.dispatch, pickedIds, on);
    finish();
  };
  // F-204: gemeinsam einstellen, Bestätigung unten mit „Rückgängig“; Auswahl bleibt (außer beim Löschen)
  const bulk = (change: BulkChange, what: string, base: Workspace = ws) => {
    if (bulkWithUndo(ws, props.dispatch, pickedIds, change, what, base) && change.kind === 'delete') finish();
  };
  const catName = (id: string) => ws.categories.find((c) => c.id === id)?.name ?? BULK_TEXT.noCategory;
  const panelName = (id: string) => ws.panels.find((p) => p.id === id)?.name ?? '';
  const tagList = () => tags.split(',').map((t) => t.trim()).filter(Boolean);
  const tagWords = () => tagList().map((t) => `#${t.replace(/^#+/, '')}`).join(', ');
  return (
    <div className={many ? 'bm-pickbar is-active' : 'bm-pickbar'} role="group" aria-label={PAUSE_TEXT.selectAll}>
      <div className="bm-pickbar__head">
        <label className="bm-check bm-pickbar__all">
          <input ref={allBox} type="checkbox" checked={shownIds.length > 0 && shownPicked === shownIds.length} disabled={shownIds.length === 0} onChange={(e) => pickAll(e.target.checked)} />
          {PAUSE_TEXT.selectAll}
        </label>
        <button type="button" className="bm-pickbar__tour" title={BULK_TEXT.tourTitle} aria-label={BULK_TEXT.tourTitle} onClick={() => requestTour('sources')}>
          <Icon name="tour" className="icon icon--inline" /> {BULK_TEXT.tour}
        </button>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {pickedIds.length > 0 ? PAUSE_TEXT.selected(pickedIds.length) : ''}
      </span>
      {many && (
        <div className="bm-pickbar__actions">
          <div className="bm-pickbar__row">
            <span className="bm-pickbar__count" aria-hidden="true">
              {PAUSE_TEXT.selected(pickedIds.length)}
            </span>
            <button type="button" onClick={(e) => one0 && openRow({ ws, b: one0, picked }, e.ctrlKey || e.metaKey)}>
              <Icon name="open" className="icon icon--inline" /> {SOURCE_ACT_TEXT.open}
            </button>
            {one0 && <CategoryMenu ws={ws} b={one0} picked={picked} setPicked={(s) => (props.setPicked(s), allBox.current?.focus({ preventScroll: true }))} dispatch={props.dispatch} wide />}
            {one0 && <CollectionMenu ws={ws} b={one0} picked={picked} dispatch={props.dispatch} wide />}
            <button type="button" onClick={() => keep(true)} aria-describedby={hintId}>
              <Icon name="keep" className="icon icon--inline bm-keep-icon" /> {PAUSE_TEXT.keepSelected}
            </button>
            <button type="button" onClick={() => keep(false)}>
              <Icon name="pause" className="icon icon--inline" /> {PAUSE_TEXT.unkeepSelected}
            </button>
            <button type="button" aria-expanded={more} aria-controls={more ? moreId : undefined} onClick={() => setMore(!more)}>
              {more ? BULK_TEXT.less : BULK_TEXT.more}
            </button>
            <span className="drawer__grow" />
            <button type="button" className="drawer__primary" title={PAUSE_TEXT.doneSelectionTitle} onClick={finish}>
              {PAUSE_TEXT.doneSelection}
            </button>
          </div>
          {more && (
          <div className="bm-pickbar__more" id={moreId}>
          <div className="bm-pickbar__row">
            <label className="bm-pickbar__label">
              {BULK_TEXT.category}
              <select value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value={NO_CATEGORY}>{BULK_TEXT.noCategory}</option>
                {ws.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value={NEW}>{BULK_TEXT.newCategory}</option>
              </select>
            </label>
            {cat === NEW && (
              <label className="bm-pickbar__label">
                <span className="sr-only">{BULK_TEXT.newCategoryName}</span>
                <input
                  type="text"
                  autoFocus
                  value={newCat}
                  aria-label={BULK_TEXT.newCategoryName}
                  placeholder={BULK_TEXT.newCategoryPlaceholder}
                  onChange={(e) => setNewCat(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    (e.currentTarget.closest('.bm-pickbar__row')?.querySelector('.bm-pickbar__setcat') as HTMLButtonElement | null)?.click();
                  }}
                />
              </label>
            )}
            <button
              type="button"
              className="bm-pickbar__setcat"
              disabled={cat === NEW && !newCat.trim()}
              title={cat === NEW ? BULK_TEXT.newCategoryTitle : undefined}
              onClick={() => {
                if (cat !== NEW) return bulk({ kind: 'category', category: cat }, BULK_TEXT.what.category(catName(cat)));
                const name = newCat.trim();
                if (!name) return;
                // Gibt es den Namen schon, wird diese Kategorie genommen; sonst angelegt und gleich gesetzt
                const found = categoryByName(ws, name);
                const id = found?.id ?? newId();
                const base = found ? ws : reducer(ws, { type: 'addCategory', id, name });
                if (!found) props.dispatch({ type: 'addCategory', id, name });
                bulk({ kind: 'category', category: id }, BULK_TEXT.what.category(found?.name ?? name), base);
                setCat(id);
                setNewCat('');
              }}
            >
              {cat === NEW ? BULK_TEXT.createCategory : BULK_TEXT.setCategory}
            </button>
          </div>
          <div className="bm-pickbar__row">
            <label className="bm-pickbar__label">
              {BULK_TEXT.tags}
              <input type="text" value={tags} placeholder={BULK_TEXT.tagsPlaceholder} onChange={(e) => setTags(e.target.value)} />
            </label>
            <button type="button" disabled={tagList().length === 0} onClick={() => bulk({ kind: 'addTags', tags: tagList() }, BULK_TEXT.what.addTags(tagWords()))}>
              {BULK_TEXT.addTags}
            </button>
            <button type="button" disabled={tagList().length === 0} onClick={() => bulk({ kind: 'removeTags', tags: tagList() }, BULK_TEXT.what.removeTags(tagWords()))}>
              {BULK_TEXT.removeTags}
            </button>
          </div>
          {ws.panels.length > 0 && (
            <div className="bm-pickbar__row">
              <label className="bm-pickbar__label">
                {BULK_TEXT.panel}
                <select value={panel} onChange={(e) => setPanel(e.target.value)}>
                  {ws.panels.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" disabled={!panel} onClick={() => bulk({ kind: 'addPanel', panel }, BULK_TEXT.what.addPanel(panelName(panel)))}>
                {BULK_TEXT.addPanel}
              </button>
              <button type="button" disabled={!panel} onClick={() => bulk({ kind: 'removePanel', panel }, BULK_TEXT.what.removePanel(panelName(panel)))}>
                {BULK_TEXT.removePanel}
              </button>
            </div>
          )}
          <div className="bm-pickbar__row bm-pickbar__end">
            {sure ? (
              <button type="button" className="drawer__danger" autoFocus onClick={() => bulk({ kind: 'delete' }, BULK_TEXT.what.delete)} onBlur={() => setSure(false)}>
                {BULK_TEXT.removeSure(pickedIds.length)}
              </button>
            ) : (
              <button data-del="" type="button" className="drawer__quiet" onClick={() => setSure(true)}>
                {BULK_TEXT.remove}
              </button>
            )}
          </div>
          </div>
          )}
          <p className="bm-hint" id={hintId}>
            {more ? `${PAUSE_TEXT.selectHint} ${BULK_TEXT.hint}` : PAUSE_TEXT.selectHint}
          </p>
        </div>
      )}
    </div>
  );
}

/** F-202: rot durchgestrichenes Pause-Zeichen hinter dem Namen einer Source, die nie pausiert. */
export function KeepBadge() {
  return (
    <span className="bm-keep" title={PAUSE_TEXT.sourceKeepHint}>
      <Icon name="keep" size={12} className="icon bm-keep-icon" />
      <span className="sr-only">({PAUSE_TEXT.keptBadge})</span>
    </span>
  );
}

/** V206 (F-38): Knopf „Erreichbarkeit prüfen“ mit Fortschritt und Liste der nicht erreichbaren Sources am Ort. */
export function LinkCheck(props: { items: readonly Bookmark[]; all?: readonly Bookmark[]; onOpen: (url: string) => void; onEdit: (b: Bookmark) => void }) {
  const T = LINK_CHECK_TEXT;
  const [prog, setProg] = useState<{ d: number; t: number } | null>(null);
  const [res, setRes] = useState<Map<string, LinkState> | null>(null);
  // V207 (F-38 Rest): regelmäßig von selbst – Einstellung und letzte Prüfung für diesen Browser
  const key = memoKey(PROBE);
  const [memo, setMemo] = useState<CheckMemo>(() => readMemo(key));
  const [auto, setAuto] = useState(false);
  const [hideLast, setHideLast] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const boxId = useId();
  useEffect(() => () => ctl.current?.abort(), []);
  const all = props.all ?? props.items;
  const run = async (items: readonly Bookmark[] = props.items, byItself = false) => {
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setRes(null);
    setAuto(byItself);
    const urls = items.map((b) => b.url);
    const r = await checkLinks(urls, { signal: c.signal, onProgress: (d, t) => setProg({ d, t }) });
    if (ctl.current !== c) return;
    ctl.current = null;
    setProg(null);
    setRes(r);
    // Gemerkt wird nur eine Prüfung der ganzen Library (sonst stünde ein Ausschnitt als „zuletzt geprüft“ da)
    if (linkTargets(urls).length === linkTargets(all.map((b) => b.url)).length) {
      const m = memoAfter(readMemo(key), r);
      writeMemo(key, m);
      setMemo(m);
    }
  };
  // fällig → beim Öffnen der Library einmal von selbst prüfen (alle Sources)
  useEffect(() => {
    if (checkDue(memo) && linkTargets(all.map((b) => b.url)).length) void run(all, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setEvery = (every: CheckEvery) => {
    const m = { ...readMemo(key), every };
    writeMemo(key, m);
    setMemo(m);
  };
  const stop = () => {
    ctl.current?.abort();
    ctl.current = null;
    setProg(null);
  };
  const busy = !!prog;
  const lastDown = !res && !busy && memo.at && !hideLast ? all.filter((b) => memo.down.includes(b.url.trim())) : [];
  const showLast = !res && !busy && !!memo.at && !hideLast;
  const down = res ? (auto ? all : props.items).filter((b) => res.get(b.url.trim()) === 'down') : lastDown;
  const sum = res && linkSummary(res);
  const nothing = res && linkTargets(props.items.map((b) => b.url)).length === 0;
  return (
    <div className="bm-reach">
      <button
        type="button"
        className="bm-reach__btn"
        title={T.hint}
        aria-describedby={`${boxId}-h`}
        aria-controls={res || busy ? boxId : undefined}
        aria-expanded={res || busy ? true : undefined}
        onClick={busy ? stop : () => void run()}
      >
        <Icon name="search" className="icon icon--inline" /> {busy ? T.stop : res ? T.again : T.button}
      </button>
      <span className="bm-reach__auto" title={T.autoHint}>
        <span className="bm-reach__autolabel" aria-hidden="true">
          {T.autoWheel}
        </span>
        <ModeWheel
          label={`${T.autoWheel} – ${T.autoHint}`}
          value={memo.every}
          onChange={(v) => setEvery(v as CheckEvery)}
          options={[
            { id: 'off', name: T.autoOff },
            { id: 'week', name: T.autoWeek },
            { id: 'month', name: T.autoMonth },
          ]}
        />
      </span>
      <span id={`${boxId}-h`} className="sr-only">
        {T.hint}
      </span>
      {(busy || res || showLast) && (
        <div id={boxId} className="bm-reach__box" role="status" aria-live="polite">
          {busy && prog && (
            <p className="bm-reach__run">
              <progress max={Math.max(1, prog.t)} value={prog.d} aria-hidden="true" /> {T.running(prog.d, prog.t)}
            </p>
          )}
          {showLast && memo.at && (
            <p className="bm-reach__sum">
              {T.last(new Date(memo.at).toLocaleDateString('de-DE'), memo.total ?? 0, lastDown.length)}
              <button type="button" className="bm-reach__x" aria-label={T.close} title={T.close} onClick={() => setHideLast(true)}>
                ✕︎
              </button>
            </p>
          )}
          {!busy && sum && (
            <>
              <p className="bm-reach__sum">
                {auto && `${T.autoRan} `}
                {nothing ? T.none : `${T.result(sum.ok, sum.down, sum.skip)}${sum.down === 0 && sum.ok > 0 ? ` ${T.allOk}` : ''}`}
                <button type="button" className="bm-reach__x" aria-label={T.close} title={T.close} onClick={() => (setRes(null), setHideLast(true))}>
                  ✕︎
                </button>
              </p>
            </>
          )}
          {!busy && (sum || showLast) && (
            <>
              {down.length > 0 && (
                <>
                  <p className="bm-reach__head">{T.downHead}</p>
                  <ul className="bm-reach__list">
                    {down.map((b) => (
                      <li key={b.id} title={T.downTip}>
                        <span className="bm-reach__name">{b.title || hostOf(b.url)}</span>
                        <span className="bm-reach__url">{b.url}</span>
                        <button type="button" onClick={() => props.onOpen(b.url)}>
                          {T.open}
                        </button>
                        <button type="button" onClick={() => props.onEdit(b)}>
                          {T.edit}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * V297 (Recherche: Library nach Herkunfts-Notiz filtern; gleicher Aufbau in Portal-Library und Cockpit „Library“):
 * Filter-Zustand und Chip „Aus „…“: n Sources ✕“ neben der Suche. `filter` kommt vom Notiz-Zähler einer Source
 * („Alle Sources aus …“), der Fokus geht auf das ✕ des Chips; ✕ hebt auf, der Fokus geht ins Suchfeld daneben.
 */
export function useFromNote(ws: Workspace, onSet?: () => void) {
  const [id, setId] = useState<string | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const note = id ? ws.notes?.find((n) => n.id === id) : undefined;
  const ids = note ? new Set(sourcesFromNote(ws, note.id).map((b) => b.id)) : null;
  const filter = (noteId: string) => {
    setId(noteId);
    onSet?.();
    window.setTimeout(() => ref.current?.focus(), 0);
  };
  const clear = () => {
    const home = ref.current?.parentElement?.parentElement;
    setId(null);
    window.setTimeout(() => home?.querySelector<HTMLElement>('input[type="search"]')?.focus(), 0);
  };
  const chip =
    note && ids ? (
      <span className="bm-fromchip" role="status">
        <Icon name="note" size={12} /> {LIB_TEXT.fromChip(noteName(note), ids.size)}
        <button ref={ref} type="button" className="bm-fromchip__x" onClick={clear} title={LIB_TEXT.fromClear(noteName(note))} aria-label={LIB_TEXT.fromClear(noteName(note))}>
          <Icon name="close" size={11} />
        </button>
      </span>
    ) : null;
  return { ids, filter, chip };
}

/**
 * A521 (F-185): Library nach Herkunft filtern, gleich in Portal-Library und Cockpit. `items` = was ohne diesen Filter in Frage kommt.
 * Das Feld steht nur da, wenn es mehr als eine Herkunft gibt. Ist die gewählte aus der Library verschwunden, gilt wieder „Alle“.
 */
export function useOrigin(ws: Workspace, items: readonly Bookmark[]) {
  const [want, setWant] = useState('');
  const all = originGroups(ws.bookmarks); const now = all.find((g) => g.key === want); const here = originGroups(items);
  const opts = now && !here.some((g) => g.key === want) ? [{ ...now, count: 0 }, ...here] : here;
  const field = all.length > 1 ? (
    <label className="libnotes__src bm-originpick" title={LIB_TEXT.originHint}>
      {LIB_TEXT.originPick}
      <select value={now ? want : ''} onChange={(e) => setWant(e.target.value)}>
        <option value="">{LIB_TEXT.originAll}</option>
        {opts.map((g) => <option key={g.key} value={g.key}>{LIB_TEXT.srcOpt(g.name, g.count)}</option>)}
      </select>
    </label>
  ) : null;
  return { on: !!now, field, keep: (b: Bookmark) => !now || originKey(b.origin) === want };
}

/** V298: Notizen einer Source über ihre Id (gleiche Regel wie überall: `notesOfSource`). */
function notesOfSourceId(ws: Workspace, id: string) {
  const b = ws.bookmarks.find((x) => x.id === id);
  return b ? notesOfSource(ws, { id: b.id, url: b.url }) : [];
}
