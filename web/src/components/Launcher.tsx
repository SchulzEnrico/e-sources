/**
 * F-40 bis F-42, F-149: Launcher – schwebendes Fenster über dem Raster mit allen Sources, die sich
 * nicht in einem Portal anzeigen lassen. Frei verschiebbar (Maus am Kopf, Tastatur am Griff mit
 * den Pfeiltasten), zu einem Symbol einklappbar. Ein Klick öffnet eine Source außerhalb von
 * E-Sources – in einem neuen Browser-Tab oder Fenster, je nach Wahl; Strg/⌘ nimmt einmalig das
 * andere (und merkt es als neue Voreinstellung).
 *
 * Barrierefreiheit (NF-03): nicht-modaler Dialog mit Überschrift und Beschreibung; ↑/↓ gehen durch
 * die Sources, Pos1/Ende springen; Esc schließt (zuerst das Formular) und gibt den Fokus an den
 * Knopf in der Kopfleiste zurück. Ansagen laufen über die Live-Region der App.
 */
import { isSeat } from '../workspace/webPage';
import { type CSSProperties, type RefObject, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type How, type LauncherState, type Sort, HOW_IN, HOW_NAME, catKey, clampPos, inLauncher, isClosed, launcherCount, launcherGroups, toggleClosed } from '../workspace/launcher';
import { originOf } from '../workspace/bookmarks';
import { LAUNCHER_TEXT as L, SOURCE_FORM_TEXT, TERMS } from '../workspace/terms';
import type { Bookmark, Workspace } from '../workspace/types';
import { hostOf } from '../workspace/workspace';
import type { Action } from '../workspace/useWorkspace';
import { BookmarkEditor, draftFor } from './Bookmarks';
import { Icon } from './Icon';
import { SiteIcon } from './SiteIcon';

interface Props {
  ws: Workspace;
  state: LauncherState;
  onState: (patch: Partial<LauncherState>) => void;
  /** Source außerhalb öffnen. */
  onOpen: (b: Bookmark, how: How) => void;
  /** F-42, A451: Sources anlegen und bearbeiten */
  dispatch: (a: Action) => void;
  /** A451 (Enrico 22.12. 05:13): gerade aus dem Portal hierher verschoben – gleich Kategorie, Tags usw. angeben */
  editReq: Bookmark | null;
  onEditReq: () => void;
  /** Ansage über die Live-Region. */
  say: (text: string) => void;
  /** Zählt hoch, wenn der Launcher den Fokus bekommen soll (Alt/⌥+L). */
  focusReq: number;
}

/** Symbol: Pfeil aus dem Kasten (öffnet außerhalb). */
export const LauncherIcon = <Icon name="launcher" size={15} />;

const other = (h: How): How => (h === 'tab' ? 'window' : 'tab');
const STEP = 20;

export function Launcher({ ws, state, onState, onOpen, dispatch, editReq, onEditReq, say, focusReq }: Props) {
  const uid = useId().replace(/:/g, '');
  const box = useRef<HTMLElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  /** A451 (Enrico 22.12. 05:11): Anlegen und Bearbeiten mit dem Fenster „Source speichern/bearbeiten“ – alle Angaben wie bei jeder anderen Source */
  const [edit, setEdit] = useState<{ b: Bookmark; isNew: boolean } | null>(null);
  const [said, setSaid] = useState('');
  const saidT = useRef(0);
  useEffect(() => {
    if (!editReq) return;
    setEdit({ b: editReq, isNew: true });
    onEditReq();
  }, [editReq, onEditReq]);
  useEffect(() => () => window.clearTimeout(saidT.current), []);
  const drag = useRef<{ dx: number; dy: number; id: number } | null>(null);

  const list = useMemo(() => launcherGroups(ws, query, state.sort), [ws, query, state.sort]);
  const count = launcherCount(ws);
  /** immer der neueste Stand – nach dem Speichern steht die Kategorie der Source erst hier */
  const wsNow = useRef(ws);
  wsNow.current = ws;
  const allClosed = list.length > 0 && list.every((g) => isClosed(state.closed, g.category?.id));
  const shown = list.reduce((n, g) => n + g.items.length, 0);

  // Fokus auf Wunsch (Alt/⌥+L): ins Filterfeld bzw. auf das Symbol
  useEffect(() => {
    if (!focusReq) return;
    window.setTimeout(() => (state.min ? box.current : filterRef.current)?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusReq]);

  // Im sichtbaren Bereich halten – nach dem Zeichnen und wenn das Fenster kleiner wird
  const keepInside = () => {
    const el = box.current;
    if (!el || state.x < 0) return;
    const r = el.getBoundingClientRect();
    const p = clampPos(state.x, state.y, r.width, r.height, window.innerWidth, window.innerHeight);
    if (p.x !== state.x || p.y !== state.y) onState(p);
  };
  /**
   * Ohne eigene Lage (nie verschoben) öffnet der Launcher direkt unter seinem Knopf in der
   * Kopfleiste – auf breiten Monitoren sonst weite Mauswege bis in die Ecke. Wird nicht
   * gespeichert, damit er dem Knopf folgt, wenn sich die Fenstergröße ändert.
   */
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const placeAtButton = () => {
    if (state.x >= 0) return;
    const btn = document.querySelector<HTMLElement>('.tb-launcher')?.getBoundingClientRect();
    const el = box.current?.getBoundingClientRect();
    if (!btn || !el) return;
    const p = clampPos(btn.left + btn.width / 2 - el.width / 2, btn.bottom + 8, el.width, el.height, window.innerWidth, window.innerHeight);
    if (!anchor || Math.abs(anchor.x - p.x) > 0.5 || Math.abs(anchor.y - p.y) > 0.5) setAnchor(p);
  };
  useLayoutEffect(() => {
    keepInside();
    placeAtButton();
  });
  useEffect(() => {
    const onResize = () => {
      keepInside();
      placeAtButton();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  // Klick außerhalb (auch in eine eingebettete Seite) schließt den aufgeklappten Launcher; der Fokus bleibt, wo geklickt wurde.
  useEffect(() => {
    if (state.min || edit) return; // A451: Beim Eintragen schließt ein Klick daneben nicht – sonst wäre alles Eingetippte weg
    const outside = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || box.current?.contains(t) || t.closest('.tb-launcher, dialog, .toast')) return;
      onState({ open: false });
      say(L.closed);
    };
    // Klicks in ein iframe erreichen das Dokument nicht – dort verliert nur das Fenster den Fokus.
    const blur = () =>
      window.setTimeout(() => {
        if (isSeat(document.activeElement)) {
          onState({ open: false });
          say(L.closed);
        }
      }, 0);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('blur', blur);
    };
  }, [state.min, edit, onState, say]);

  const pos: CSSProperties =
    state.x >= 0 ? { left: state.x, top: state.y, right: 'auto' } : anchor ? { left: anchor.x, top: anchor.y, right: 'auto' } : { visibility: 'hidden' };

  /** Aktuelle Lage in Pixeln (auch wenn noch die Vorgabe oben rechts gilt). */
  const here = () => {
    const r = box.current?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 };
  };

  const startDrag = (e: ReactPointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button:not(.launcher__grip), input, select')) return;
    const r = here();
    drag.current = { dx: e.clientX - r.x, dy: e.clientY - r.y, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const moveDrag = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const r = here();
    onState(clampPos(e.clientX - d.dx, e.clientY - d.dy, r.w, r.h, window.innerWidth, window.innerHeight));
  };
  const endDrag = () => (drag.current = null);

  /** Griff: Pfeiltasten verschieben (mit Umschalt in großen Schritten). */
  /** Zurück an den Knopf in der Kopfleiste (Doppelklick auf den Kopf, Pos1 auf dem Griff). */
  const toButton = () => {
    onState({ x: -1, y: -1 });
    say(L.atButton);
  };
  const gripKeys = (e: ReactKeyboardEvent) => {
    if (e.key === 'Home') {
      e.preventDefault();
      return toButton();
    }
    const step = e.shiftKey ? STEP * 5 : STEP;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const r = here();
    const p = clampPos(r.x + d[0], r.y + d[1], r.w, r.h, window.innerWidth, window.innerHeight);
    onState(p);
    say(L.moved(p.x, p.y));
  };

  const collapse = () => {
    onState({ min: true });
    say(L.collapsed(count));
    window.setTimeout(() => box.current?.focus());
  };
  const expand = () => {
    onState({ min: false });
    window.setTimeout(() => filterRef.current?.focus());
  };
  const close = () => {
    onState({ open: false });
    say(L.closed);
    window.setTimeout(() => document.querySelector<HTMLElement>('.tb-launcher')?.focus());
  };

  const open = (b: Bookmark, swap: boolean) => {
    const how = swap ? other(state.how) : state.how;
    onOpen(b, how);
  };

  /** ↑/↓ und Pos1/Ende zwischen den Sources; Esc schließt. */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (edit) return endEdit(edit.b.id);
      if (query && e.target === filterRef.current) return setQuery('');
      return close();
    }
    const items = [...(box.current?.querySelectorAll<HTMLElement>('.launcher__item') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const inFilter = e.target === filterRef.current;
    if (!items.length || (at < 0 && !inFilter)) return;
    let to = -1;
    if (e.key === 'ArrowDown') to = at < 0 ? 0 : (at + 1) % items.length;
    else if (e.key === 'ArrowUp') to = at < 0 ? items.length - 1 : (at - 1 + items.length) % items.length;
    else if (e.key === 'Home' && at >= 0) to = 0;
    else if (e.key === 'End' && at >= 0) to = items.length - 1;
    if (to < 0) return;
    e.preventDefault();
    items[to].focus();
  };

  /** A451: neue Source mit demselben Fenster wie überall – „Außerhalb“ ist vorgewählt, damit sie im Launcher steht. */
  const startNew = () => setEdit({ b: { ...draftFor('', '', ''), panels: [], open: 'out', origin: originOf(ws, 'launcher') }, isNew: true });
  /** Fenster zu: Fokus auf die Source, sonst auf „+ Source anlegen“; steht sie nicht (mehr) im Launcher, sagt es ein Hinweis am Ort. */
  const endEdit = (id: string, text?: string) => {
    setEdit(null);
    if (text) {
      say(text);
      setQuery('');
    }
    window.setTimeout(() => {
      // A454: Liegt sie in einer zugeklappten Kategorie, geht die auf – sonst stünde „nicht im Launcher“ da
      const b = wsNow.current.bookmarks.find((x) => x.id === id);
      if (b && inLauncher(wsNow.current, b) && isClosed(state.closed, b.category)) {
        onState({ closed: toggleClosed(state.closed, b.category) });
        return void window.setTimeout(() => [...(box.current?.querySelectorAll<HTMLElement>('.launcher__item') ?? [])].find((x) => x.dataset.id === id)?.focus(), 30);
      }
      const row = [...(box.current?.querySelectorAll<HTMLElement>('.launcher__item') ?? [])].find((x) => x.dataset.id === id);
      (row ?? box.current?.querySelector<HTMLElement>('.launcher__add'))?.focus();
      if (!row && text && text !== SOURCE_FORM_TEXT.deleted) {
        setSaid(L.elsewhere);
        window.clearTimeout(saidT.current);
        saidT.current = window.setTimeout(() => setSaid(''), 2000);
      }
    }, 0);
  };

  if (state.min)
    return (
      <button
        ref={box as RefObject<HTMLButtonElement>}
        type="button"
        className="launcher-min"
        style={pos}
        onClick={() => !drag.current && expand()}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            close();
          } else gripKeys(e);
        }}
        aria-expanded={false}
        aria-label={L.expandLabel(count)}
        title={L.expandTitle(count, TERMS.launcher)}
      >
        {LauncherIcon}
        <span className="launcher-min__n">{count}</span>
      </button>
    );

  return (
    <section
      ref={box}
      className={edit ? 'launcher is-edit' : 'launcher'}
      style={pos}
      role="dialog"
      aria-labelledby={`${uid}-t`}
      aria-describedby={edit ? undefined : `${uid}-d`}
      onKeyDown={onKeyDown}
      // Zeiger bleibt im Launcher, damit darunter nichts zieht oder wischt. Erst beim Aufsteigen stoppen –
      // in der Capture-Phase käme das Drücken nie beim Kopf an und der Launcher ließe sich nicht ziehen.
      onPointerDown={(e) => e.stopPropagation()}
    >
      <header className="launcher__head" onDoubleClick={(e) => !(e.target as HTMLElement).closest('button:not(.launcher__grip), input, select') && toButton()} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <button type="button" className="launcher__grip" onKeyDown={gripKeys} aria-label={L.gripLabel} title={L.gripTitle}>
          ⠿
        </button>
        <h2 id={`${uid}-t`} className="launcher__title">
          {L.title} <span className="launcher__count">{count}</span>
        </h2>
        {!edit && (
          <button type="button" className="launcher__btn" onClick={collapse} aria-label={L.collapseLabel} title={L.collapseTitle}>
            –
          </button>
        )}
        <button type="button" className="launcher__btn" onClick={close} aria-label={L.closeLabel} title={L.closeTitle}>
          <Icon name="close" size={14} />
        </button>
      </header>
      {edit ? (
        <BookmarkEditor key={edit.b.id} ws={ws} bookmark={edit.b} isNew={edit.isNew} dispatch={dispatch} onDone={(text) => endEdit(edit.b.id, text)} onEditOther={(o) => setEdit({ b: o, isNew: false })} />
      ) : (
        <>
          {/* A454 (Enrico 22.12. 06:45 „muss nach oben und ist viel zu unauffällig“) */}
          <button type="button" className="launcher__add" onClick={startNew}>
            {L.add}
          </button>
          {said && (
            <p className="launcher__note" role="status">
              {said}
            </p>
          )}
          <p id={`${uid}-d`} className="launcher__intro">
            {L.intro}
          </p>
          <div className="launcher__bar">
            <input
              ref={filterRef}
              className="launcher__filter"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L.filter}
              aria-label={L.filterLabel}
              spellCheck={false}
              autoComplete="off"
            />
            <div className="launcher__opts">
              <fieldset className="launcher__how">
                <legend className="sr-only">{L.openIn}</legend>
                {(['tab', 'window'] as How[]).map((h) => (
                  <label key={h} className={state.how === h ? 'is-on' : undefined}>
                    <input type="radio" name={`${uid}-how`} checked={state.how === h} onChange={() => onState({ how: h })} />
                    {h === 'tab' ? L.tab : L.window}
                  </label>
                ))}
              </fieldset>
              <select className="launcher__sort" value={state.sort} onChange={(e) => onState({ sort: e.target.value as Sort })} aria-label={L.sortLabel}>
                <option value="library">{L.sortLibrary}</option>
                <option value="az">{L.sortAz}</option>
              </select>
            </div>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {query ? (shown ? L.found(shown) : L.none) : ''}
          </span>
          {list.length > 1 && !query && (
            <button type="button" className="launcher__all" onClick={() => onState({ closed: allClosed ? '' : list.map((g) => catKey(g.category?.id)).join(' ') })}>
              {allClosed ? L.openAll : L.closeAll}
            </button>
          )}
          <div className="launcher__body">
            {count === 0 ? (
              <p className="launcher__empty">
                {L.empty}
              </p>
            ) : shown === 0 ? (
              <p className="launcher__empty">{L.none}</p>
            ) : (
              list.map((g) => {
                // Beim Filtern ist alles offen, sonst bliebe ein Treffer versteckt
                const shut = !query && isClosed(state.closed, g.category?.id);
                const name = g.category?.name ?? L.noCategory;
                const hid = `${uid}-g-${g.category?.id ?? 'none'}`;
                return (
                  <section key={hid} className="launcher__group" aria-labelledby={hid}>
                    <h3 className="launcher__cat">
                      <button type="button" aria-expanded={!shut} disabled={!!query} onClick={() => onState({ closed: toggleClosed(state.closed, g.category?.id) })} title={shut ? L.openCat(name) : L.closeCat(name)}>
                        <Icon name="chevronDown" size={12} className={shut ? 'icon is-shut' : 'icon'} />
                        <span id={hid}>{name}</span>
                        <span className="launcher__catn" aria-label={L.found(g.items.length)}>{g.items.length}</span>
                      </button>
                    </h3>
                    <ul className="launcher__list" hidden={shut}>
                      {!shut && g.items.map((b) => (
                        <li key={b.id}>
                          <button
                            type="button"
                            className="launcher__item"
                            data-id={b.id}
                            onClick={(e) => open(b, e.ctrlKey || e.metaKey)}
                            aria-label={L.itemLabel(b.title, hostOf(b.url), HOW_IN[state.how])}
                            title={L.itemTitle(b.url, HOW_NAME[state.how], HOW_NAME[other(state.how)])}
                          >
                            {/* A454 (Enrico 22.12. 06:49 „Es soll immer angezeigt werden“): Symbol der Seite, unabhängig von der Einstellung „Symbole“ */}
                            <SiteIcon url={b.url} on eager />
                            <span className="launcher__name">{b.title}</span>
                            <span className="launcher__host">{hostOf(b.url)}</span>
                          </button>
                          <button type="button" className="launcher__btn" onClick={() => setEdit({ b, isNew: false })} title={L.edit(b.title)} aria-label={L.edit(b.title)}>
                            ✎
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })
            )}
          </div>
        </>
      )}
    </section>
  );
}
