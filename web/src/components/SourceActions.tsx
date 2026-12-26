/**
 * F-291 (A525, Enrico 25.12. 18:12 und 18:13): Optionen direkt an der angeklickten Zeile der Library, ohne nach oben zu scrollen.
 * Knopfleiste Öffnen · Vorschau (A531) · Kategorie · Collection (A534) · Bearbeiten · ⋮, im Cockpit und in der Library eines Portals gleich (NF-08).
 * Sind mehrere gewählt, gilt alles außer „Bearbeiten“ für alle gewählten.
 */
import { type DragEvent, type FormEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { type BulkChange, NO_CATEGORY, bulkSources, categoryBefore, categoryByName } from '../workspace/bookmarks';
import { flash } from '../workspace/flash';
import { categoryIcon } from '../workspace/icons';
import { newId } from '../workspace/workspace';
import { libOps } from '../workspace/libOps';
import { BULK_TEXT, CATEGORY_TEXT, PAUSE_TEXT, SOURCE_ACT_TEXT as T } from '../workspace/terms';
import type { Bookmark, Workspace } from '../workspace/types';
import { type Action, reducer } from '../workspace/useWorkspace';
import { BookmarkEditor, keepSourcesWithUndo } from './Bookmarks';
import { Icon } from './Icon';
import { setDragUrl } from './SourceChips';
import { Item, Menu, MenuHead, MenuPages } from './PanelFrame';
import { SourceView } from './SourcePreview';

/** Gemeinsam ändern, mit „Rückgängig“. false = es war schon so. */
export function bulkWithUndo(ws: Workspace, dispatch: (a: Action) => void, ids: readonly string[], change: BulkChange, what: string, base: Workspace = ws): boolean {
  const r = bulkSources(base, ids, change);
  if (r.changed.length === 0) {
    flash({ text: BULK_TEXT.nothing, ms: 4000 });
    return false;
  }
  const before = ws.bookmarks.filter((b) => r.changed.includes(b.id));
  const order = ws.bookmarks.map((b) => b.id);
  flash({
    text: BULK_TEXT.done(what, r.changed.length),
    ms: 8000,
    action: {
      label: PAUSE_TEXT.undo,
      run: () => {
        dispatch({ type: 'restoreSources', before, order });
        flash({ text: PAUSE_TEXT.undone, ms: 3000 });
      },
    },
  });
  dispatch({ type: 'bulkSources', ids: r.changed, change });
  return true;
}

interface Props {
  ws: Workspace;
  b: Bookmark;
  picked: Set<string>;
  setPicked: (s: Set<string>) => void;
  dispatch: (a: Action) => void;
  onEdit: (b: Bookmark) => void;
  /** Library eines Portals: „Öffnen“ öffnet dort */
  onOpen?: (url: string) => void;
}

/** Womit gearbeitet wird: alle gewählten, wenn die Zeile dazugehört, sonst nur die Zeile */
export const actOn = (ws: Workspace, b: Bookmark, picked: Set<string>): Bookmark[] => (picked.has(b.id) ? ws.bookmarks.filter((x) => picked.has(x.id)) : [b]);

export function openRow(p: Pick<Props, 'ws' | 'b' | 'picked' | 'onOpen'>, stay = false): void {
  const items = actOn(p.ws, p.b, p.picked);
  if (p.onOpen && items.length === 1) return p.onOpen(items[0].url);
  libOps.current?.open(items, null, stay);
}

/** Nach dem Verschieben oder Löschen verschwindet die Zeile hier: Der Fokus geht zur nächsten, ohne zu springen (NF-03). */
function keepPlace(id: string): void {
  const row = document.querySelector<HTMLElement>(`[data-src="${id}"]`);
  const near = (row?.nextElementSibling ?? row?.previousElementSibling) as HTMLElement | null;
  const next = near?.dataset.src;
  window.setTimeout(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    document.querySelector<HTMLElement>(next ? `[data-src="${next}"] .bm-pick` : '.bm-pickbar__all input')?.focus({ preventScroll: true });
  }, 60);
}

/**
 * A527 (F-291, Enrico 25.12. 19:29): Lesezeichen in eine andere Kategorie ziehen. Gehört die gezogene Zeile zur Auswahl,
 * kommen alle gewählten mit; am Zeiger steht dann ihre Anzahl. Gibt die gezogenen Kennungen zurück.
 */
export function startSourceDrag(e: DragEvent<HTMLElement>, ws: Workspace, b: Bookmark, picked: Set<string>): string[] {
  const items = actOn(ws, b, picked);
  const dt = e.dataTransfer;
  dt.effectAllowed = 'move';
  dt.setData('text/uri-list', items.map((x) => x.url).join('\r\n'));
  setDragUrl(dt, b.url, b.title);
  if (items.length > 1) {
    const ghost = document.createElement('div');
    ghost.className = 'srcc__ghost';
    ghost.textContent = T.dragging(items.length);
    document.body.appendChild(ghost);
    dt.setDragImage(ghost, 12, 12);
    window.setTimeout(() => ghost.remove(), 0);
  } else dt.setDragImage(e.currentTarget, 12, 12);
  return items.map((x) => x.id);
}

/** Gezogene ablegen, mit „Rückgängig“. `at` = Ort der Meldung. false = sie lagen schon dort. */
export function dropSources(ws: Workspace, dispatch: (a: Action) => void, ids: readonly string[], category: string, at?: HTMLElement | null): boolean {
  const known = (id: string) => (ws.categories.some((c) => c.id === id) ? id : NO_CATEGORY);
  const move = ws.bookmarks.filter((b) => ids.includes(b.id) && known(b.category) !== category).map((b) => b.id);
  if (!move.length) return false;
  at?.focus({ preventScroll: true });
  return bulkWithUndo(ws, dispatch, move, { kind: 'category', category }, BULK_TEXT.what.category(ws.categories.find((c) => c.id === category)?.name ?? CATEGORY_TEXT.none));
}

/** A527 (F-291, Enrico 25.12. 19:31): Kategorie löschen, mit „Rückgängig“. `next` bekommt den Fokus und die Meldung. */
export function deleteCategoryWithUndo(ws: Workspace, dispatch: (a: Action) => void, id: string, next?: HTMLElement | null): void {
  const before = categoryBefore(ws, id);
  if (!before) return;
  next?.focus({ preventScroll: true });
  flash({
    text: T.catDeleted(before.category.name),
    action: { label: PAUSE_TEXT.undo, run: () => (dispatch({ type: 'restoreCategory', before }), flash({ text: PAUSE_TEXT.undone })) },
  });
  dispatch({ type: 'deleteCategory', id });
}

/** Menüseite „In andere Kategorie verschieben“ */
function CatPage(p: Omit<Props, 'onEdit'> & { close: () => void; back?: () => void }) {
  const items = actOn(p.ws, p.b, p.picked);
  const [making, setMaking] = useState(false);
  const [name, setName] = useState('');
  const same = items.every((x) => x.category === items[0].category) ? items[0].category : null;
  const known = (id: string) => p.ws.categories.some((c) => c.id === id);
  const at = same === null ? null : known(same) ? same : NO_CATEGORY;
  const move = (id: string, label: string, base?: Workspace) => {
    p.close();
    keepPlace(p.b.id);
    if (bulkWithUndo(p.ws, p.dispatch, items.map((x) => x.id), { kind: 'category', category: id }, BULK_TEXT.what.category(label), base)) p.setPicked(new Set());
  };
  const make = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    const found = categoryByName(p.ws, n);
    if (found) return move(found.id, found.name);
    const id = newId();
    p.dispatch({ type: 'addCategory', id, name: n });
    move(id, n, reducer(p.ws, { type: 'addCategory', id, name: n }));
  };
  return (
    <>
      {p.back && <Item icon="back" back onClick={p.back}>{T.back}</Item>}
      <MenuHead>{T.moveHead(items.length)}</MenuHead>
      {making ? (
        <li>
          <form className="srcact__new" onSubmit={make}>
            <input autoFocus value={name} maxLength={60} aria-label={BULK_TEXT.newCategoryName} placeholder={BULK_TEXT.newCategoryPlaceholder} onChange={(e) => setName(e.target.value)} />
            <button type="submit" disabled={!name.trim()}>{BULK_TEXT.createCategory}</button>
          </form>
        </li>
      ) : (
        <Item icon="plus" onClick={() => setMaking(true)}>{T.newCategory}</Item>
      )}
      {p.ws.categories.map((c) => (
        <Item key={c.id} icon={categoryIcon(c)} checked={at === c.id} onClick={() => (at === c.id ? p.close() : move(c.id, c.name))}>{c.name}</Item>
      ))}
      <Item icon="category" checked={at === NO_CATEGORY} onClick={() => (at === NO_CATEGORY ? p.close() : move(NO_CATEGORY, CATEGORY_TEXT.none))}>{CATEGORY_TEXT.none}</Item>
    </>
  );
}

/** Menüseite „Zu Collection“: Haken an und aus, das Menü bleibt dabei offen. A534: „Neue Collection“ gleich hier */
function SetPage(p: Pick<Props, 'ws' | 'b' | 'picked' | 'dispatch'> & { back?: () => void }) {
  const ids = actOn(p.ws, p.b, p.picked).map((x) => x.id); const sets = p.ws.portalSets ?? [];
  const [making, setMaking] = useState(false); const [name, setName] = useState('');
  const put = (id: string, next: string[]) => p.dispatch({ type: 'portalSet', edit: { k: 'sources', id, ids: next } });
  const make = (e: FormEvent) => {
    e.preventDefault(); const n = name.trim(); if (!n) return;
    const found = sets.find((s) => s.name.trim().toLowerCase() === n.toLowerCase()); const id = found?.id ?? newId();
    if (!found) p.dispatch({ type: 'portalSet', edit: { k: 'new', id, name: n } });
    put(id, [...new Set([...(found?.sources ?? []), ...ids])]); setName(''); setMaking(false);
    // Das Feld verschwindet: Der Fokus geht auf den neuen Eintrag, sonst schlösse Esc das ganze Cockpit
    window.setTimeout(() => [...document.querySelectorAll<HTMLElement>('.menu__list--float [role^=menuitem]')].find((x) => x.textContent?.includes(found?.name ?? n))?.focus(), 30);
  };
  return (
    <>
      {p.back && <Item icon="back" back onClick={p.back}>{T.back}</Item>}
      <MenuHead>{T.setHead(ids.length)}</MenuHead>
      {making ? (
        <li><form className="srcact__new" onSubmit={make}>
          <input autoFocus value={name} maxLength={60} aria-label={T.newSetName} placeholder={T.newSetHint} onChange={(e) => setName(e.target.value)} />
          <button type="submit" disabled={!name.trim()}>{BULK_TEXT.createCategory}</button>
        </form></li>
      ) : <Item icon="plus" onClick={() => setMaking(true)}>{T.newSet}</Item>}
      {sets.map((s) => { const all = ids.every((id) => s.sources.includes(id)); return (
        <Item key={s.id} icon="collection" checked={all} onClick={() => put(s.id, all ? s.sources.filter((x) => !ids.includes(x)) : [...s.sources, ...ids])}>{s.name}</Item>
      ); })}
    </>
  );
}

/** A534 (Enrico 26.12. 12:21): Knopf „Collection“ neben „Kategorie“, an der Zeile und in der Leiste für mehrere */
export function CollectionMenu(p: Pick<Props, 'ws' | 'b' | 'picked' | 'dispatch'> & { wide?: boolean }) {
  const n = actOn(p.ws, p.b, p.picked).length;
  return (
    <Menu className={p.wide ? undefined : 'srcact__btn'} icon={p.wide ? <><Icon name="collection" className="icon icon--inline" /> {T.collection}</> : <Icon name="collection" size={14} />} label={n > 1 ? T.setHead(n) : T.setOf(p.b.title)}>
      {() => <SetPage {...p} />}
    </Menu>
  );
}

/** Der Knopf ⋮ mit allem, was mit einer Source geht */
export function SourceMenu(p: Props & { onView: () => void }) {
  const items = actOn(p.ws, p.b, p.picked);
  const ids = items.map((x) => x.id);
  const n = items.length;
  const keep = items.every((x) => x.keep);
  const copy = () => {
    const done = (ok: boolean) => flash({ text: ok ? T.copied(n) : T.copyFailed, ms: 2000 });
    if (!navigator.clipboard?.writeText) return done(false);
    navigator.clipboard.writeText(items.map((x) => x.url).join('\n')).then(() => done(true), () => done(false));
  };
  return (
    <Menu className="srcact__btn" icon={<Icon name="more" size={14} />} label={T.more(p.b.title)}>
      {(close) => (
        <MenuPages>
          {(page, go) =>
            page === 'cat' ? (
              <CatPage {...p} close={close} back={() => go('')} />
            ) : page === 'in' ? (
              <>
                <Item icon="back" back onClick={() => go('')}>{T.back}</Item>
                <MenuHead>{T.openIn}</MenuHead>
                {(libOps.current?.targets() ?? []).map((t) => (
                  <Item key={t.id} icon="portal" disabled={t.full} title={t.full ? T.full : undefined} onClick={() => (close(), libOps.current?.open(items, t.id, false))}>{t.name}</Item>
                ))}
              </>
            ) : page === 'set' ? (
              <SetPage {...p} back={() => go('')} />
            ) : page === 'del' ? (
              <>
                <Item icon="back" back onClick={() => go('')}>{T.back}</Item>
                <Item icon="trash" onClick={() => { close(); keepPlace(p.b.id); if (bulkWithUndo(p.ws, p.dispatch, ids, { kind: 'delete' }, BULK_TEXT.what.delete)) p.setPicked(new Set()); }}>{BULK_TEXT.removeSure(n)}</Item>
              </>
            ) : (
              <>
                <MenuHead>{n > 1 ? PAUSE_TEXT.selected(n) : p.b.title}</MenuHead>
                <Item icon="source" onClick={() => (close(), openRow(p))}>{T.open}</Item>
                {n === 1 && <Item icon="show" onClick={() => (close(), p.onView())}>{T.view}</Item>}
                <Item icon="portal" onClick={() => go('in')}>{T.openIn}</Item>
                {n === 1 && <Item icon="external" onClick={() => (close(), libOps.current?.outside(p.b))}>{T.outside}</Item>}
                <li className="menu__sep" role="separator" />
                {n === 1 && <Item icon="edit" onClick={() => (close(), p.onEdit(p.b))}>{T.editMore}</Item>}
                <Item icon="category" onClick={() => go('cat')}>{T.move}</Item>
                <Item icon="collection" onClick={() => go('set')}>{T.toSet}</Item>
                <Item icon="keep" checked={keep} onClick={() => (close(), keepSourcesWithUndo(p.ws, p.dispatch, ids, !keep))}>{PAUSE_TEXT.sourceKeep}</Item>
                <Item icon="copy" onClick={() => (close(), copy())}>{T.copy(n)}</Item>
                <li className="menu__sep" role="separator" />
                <Item icon="trash" onClick={() => go('del')}>{BULK_TEXT.remove}</Item>
              </>
            )
          }
        </MenuPages>
      )}
    </Menu>
  );
}

/** Knopf „Kategorie“: öffnet gleich die Liste der Kategorien. `wide` = mit Beschriftung in der Leiste für mehrere */
export function CategoryMenu(p: Omit<Props, 'onEdit'> & { wide?: boolean }) {
  const n = actOn(p.ws, p.b, p.picked).length;
  return (
    <Menu className={p.wide ? undefined : 'srcact__btn'} icon={p.wide ? <><Icon name="category" className="icon icon--inline" /> {T.category}</> : <Icon name="category" size={14} />} label={n > 1 ? T.moveHead(n) : T.moveOf(p.b.title)}>
      {(close) => <CatPage {...p} close={close} />}
    </Menu>
  );
}

/** Knopfleiste an der gewählten Zeile */
export function SourceActions(p: Props) {
  const [view, setView] = useState(false);
  return (
    <span className="srcact" role="group" aria-label={T.group(p.b.title)}>
      <button type="button" className="srcact__btn" title={T.openTitle} aria-label={T.openOf(p.b.title)} onClick={(e) => openRow(p, e.ctrlKey || e.metaKey)}>
        <Icon name="open" size={14} />
      </button>
      <button type="button" className="srcact__btn srcact__view" title={T.viewTitle} aria-label={T.viewOf(p.b.title)} aria-haspopup="dialog" onClick={() => setView(true)}>
        <Icon name="show" size={14} />
      </button>
      <CategoryMenu {...p} />
      <CollectionMenu {...p} />
      <button type="button" className="srcact__btn srcact__edit" title={T.editTitle} aria-label={T.editOf(p.b.title)} onClick={() => p.onEdit(p.b)}>
        <Icon name="edit" size={14} />
      </button>
      <SourceMenu {...p} onView={() => setView(true)} />
      {view && <SourceView ws={p.ws} b={p.b} onOpen={p.onOpen} onClose={() => setView(false)} />}
    </span>
  );
}

/** Tasten am Haken: Enter öffnet, F2 bearbeitet, V zeigt die große Vorschau, sobald gewählt (Leertaste wählt wie bisher) */
export function rowKeys(e: KeyboardEvent, p: Pick<Props, 'ws' | 'b' | 'picked' | 'onOpen' | 'onEdit'>): void {
  if (!(e.target as HTMLElement).classList.contains('bm-pick')) return;
  if (e.key === 'Enter') openRow(p, e.ctrlKey || e.metaKey);
  else if (e.key === 'F2') p.onEdit(p.b);
  else if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey && !e.altKey) (e.target as HTMLElement).closest('[data-src]')?.querySelector<HTMLElement>('.srcact__view')?.click();
  else return;
  e.preventDefault();
  e.stopPropagation();
}

/** Bearbeiten neben der Zeile, damit die Stelle in der Liste bleibt */
export function EditBeside(p: { ws: Workspace; b: Bookmark; dispatch: (a: Action) => void; onOther: (b: Bookmark) => void; onDone: (text?: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const from = useRef(p.b.id);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const place = () => {
    const el = box.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    const r = document.querySelector(`[data-src="${from.current}"]`)?.getBoundingClientRect();
    const fit = (v: number, size: number, max: number) => Math.max(8, Math.min(v, max - size - 8));
    const left = !r ? (innerWidth - w) / 2 : r.right + 8 + w <= innerWidth - 8 ? r.right + 8 : r.left - w - 8;
    const next = { left: fit(left, w, innerWidth), top: fit(r ? r.top - 40 : 60, h, innerHeight) };
    setAt((o) => (o && o.left === next.left && o.top === next.top ? o : next));
  };
  useLayoutEffect(() => {
    place();
    const ro = typeof ResizeObserver !== 'undefined' && box.current ? new ResizeObserver(place) : null;
    if (ro && box.current) ro.observe(box.current);
    window.addEventListener('resize', place);
    return () => (ro?.disconnect(), window.removeEventListener('resize', place));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = (text?: string) => {
    p.onDone(text);
    window.setTimeout(() => {
      const row = document.querySelector<HTMLElement>(`[data-src="${p.b.id}"]`);
      (row?.querySelector<HTMLElement>('.srcact__edit') ?? row?.querySelector<HTMLElement>('.bm-pick') ?? document.querySelector<HTMLElement>('.bm-pickbar__all input'))?.focus({ preventScroll: true });
    }, 60);
  };
  // Die gemeinte Zeile bleibt markiert, solange daneben bearbeitet wird
  useEffect(() => {
    const row = document.querySelector(`[data-src="${from.current}"]`);
    row?.classList.add('is-edited');
    return () => row?.classList.remove('is-edited');
  }, []);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return done();
    }
    if (e.key === 'Tab') {
      const all = [...(box.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]') ?? [])].filter((x) => x.offsetParent);
      const i = all.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? i <= 0 : i === all.length - 1) {
        e.preventDefault();
        all[e.shiftKey ? all.length - 1 : 0]?.focus();
      }
    }
    e.stopPropagation();
  };
  return createPortal(
    <div ref={box} className="srcedit" role="dialog" aria-label={T.editOf(p.b.title)} style={at ?? { opacity: 0, left: 8, top: 8 } /* nicht „hidden“: Der Fokus geht gleich ins Titelfeld */} onKeyDown={onKey}>
      <BookmarkEditor key={p.b.id} ws={p.ws} bookmark={p.b} isNew={false} dispatch={p.dispatch} onDone={done} onEditOther={p.onOther} />
    </div>,
    document.body,
  );
}
