import { guestSafe } from '../workspace/guestMode';
import { KeptFrame, keptFrameOf } from './KeptFrame';
import { focusShown, useOverflow } from './Overflow';
import { OVERFLOW_TEXT } from '../workspace/terms';
import { tipUrl } from '../workspace/tipUrl';
import { DevBar } from './DevBar';
import { INSPECT_TEXT } from '../workspace/terms';
import { dropSource, publishSource } from '../workspace/inspectSource';
import { askFeedback } from './FeedbackQuick';
import { FEEDBACK_TEXT } from '../workspace/terms';
import { devColorVars, devFrame, devGridStep, devSizeOf, lastDevColor } from '../workspace/dev';
import { flash } from '../workspace/flash';
import { TOUR_EVENT } from '../workspace/tour';
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type DragEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { ZOOM_DEFAULT, ZOOM_STEPS, nearestStep, setFrameWidth, shownZoom, zoomStep, zoomStyle } from '../workspace/zoom';
import { LauncherIcon } from './Launcher';
import { openOutside } from '../workspace/launcher';
import { createPortal, flushSync } from 'react-dom';
import { focusQuiet } from './Tooltip';
import type { Bookmark, Named, PanelMeta, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import type { MoveTarget } from '../workspace/move';
import { bookmarkOf, collectionSize, searchAll } from '../workspace/bookmarks';
import { BookmarkEditor, CollectionDrawer, CollectionIcon, draftFor } from './Bookmarks';
import { NEW_AREA, TAB_MAX, TAB_WARN, reloadStep, rulerShown, activeTab, canGoBack, canGoForward, hostOf, isSelfUrl, normalizeUrl, stackColor, tabColor, tabLabel } from '../workspace/workspace';
import { StackBar, type StackProps, useSwipe } from './StackBar';
import { Ruler } from './Ruler';
import * as FH from '../workspace/frameHistory';
import { shareOrDownload } from '../workspace/fileOut';
import { onWindows } from '../workspace/desktop';
import * as WP from '../workspace/webPage';
import { SaveBar } from './Passwords';
import { WebPage } from './WebPage';
import { PORTAL_DOCK_TEXT, PORTAL_SHOW_TEXT } from '../workspace/terms';
import { AFTER_WORK_TEXT, GROUP_TEXT } from '../workspace/terms';
import { PORTAL_HEAD_TEXT as H } from '../workspace/terms';
import { CATEGORY_TEXT, DEV_TEXT, PAUSE_TEXT, SLOT_FILE_TEXT, STAGE_TEXT, TERMS, TINT_TEXT, WEB_PAGE_TEXT, WEB_TEXT, ZOOM_TEXT, DIALOG_TEXT, RELOAD_TEXT, LINK_TO_TEXT } from '../workspace/terms';
import { linkChoices, linkTarget, plainLink } from '../workspace/linkTo';
import { looksLikeAddress } from '../workspace/websearch';
import type { ShownTint } from '../workspace/tint';
import { inkOn, lookOf, rgbOf } from '../workspace/look';
import { Icon } from './Icon';
import { StagePanel } from './StagePanel';
import { PortalDoc, PortalNote, PortalPick, PortalProject, PortalSheet, carryPortalMsg } from './PortalShow';
import { PortalFolder } from './WbFolder';
import { DRAG_NOTE, noteForPage, openNote, openSheet, setDragUrl } from './SourceChips';
import { researchView } from '../workspace/research';
import { scopeProject } from '../workspace/deskProject';
import { RESEARCH_TEXT } from '../workspace/terms';
import { newId } from '../workspace/workspace';
import * as NS from '../workspace/noteSources';
import { titleOf as noteTitleOf } from '../workspace/notes';
import type { IconName } from '../workspace/icons';
import * as AW from '../workspace/afterWork';
import { dropTaken } from '../workspace/dropClaim';
import { DeskMoves, type MovePlace } from './DeskMoves';
import { DESK_DRAG_TEXT } from '../workspace/terms';
import { useNoticeTimer } from './useNoticeTimer';
import { readPaper } from '../workspace/framePaper';

/** Voreingestellte Größen (F-12) als Anteil von Breite und Höhe der Arbeitsfläche. */
export const SIZE_PRESETS: { key: keyof typeof H.sizes; w: number; h: number }[] = [
  { key: 'w4', w: 1 / 4, h: 1 },
  { key: 'w3', w: 1 / 3, h: 1 },
  { key: 'w2', w: 1 / 2, h: 1 },
  { key: 'w23', w: 2 / 3, h: 1 },
  { key: 'full', w: 1, h: 1 },
  { key: 'w2h2', w: 1 / 2, h: 1 / 2 },
  { key: 'w3h2', w: 1 / 3, h: 1 / 2 },
];

/** V209 (F-64): Portal-Gruppen am Portal – Kennzeichen, Menü „Zu Gruppe …“, Zurücktreten. */
export interface PanelGroups {
  list: { id: string; name: string; color?: string; member: boolean }[];
  full: boolean;
  onToggle: (id: string) => void;
  onNew: () => void;
  onManage: () => void;
  /** Gesetzt, wenn das Portal gerade zurücktritt: Name der hervorgehobenen Gruppe und Art. */
  recede?: { group: string; mode: 'dim' | 'pause' | 'hide' };
  /** V264 (F-116 FS3): im Feierabend ausgeblendet – Name des Arbeits-Space, „Jetzt arbeiten“ am Ort. */
  offWork?: { space: string; /** A542: ruht bei der Arbeit, sonst im Feierabend */ atWork?: boolean; onWork: () => void };
  onShowThis: () => void;
  onShowAll: () => void;
}

interface Props {
  panel: PanelMeta;
  /** V209 (F-64) */
  groups?: PanelGroups;
  /** Größe als Anteil der Arbeitsfläche (zur Anzeige). */
  share?: { w: number; h: number };
  /** Gesetzt, wenn das Panel im Stapel liegt (F-08). */
  stack?: StackProps;
  /** F-167: Fokus-Auswirkung von „neues Portal“ und „neuer Tab“. */
  fx?: { panel: Fx; tab: Fx };
  /** F-162: Rahmen- und Akzentfarbe (Portal → Slot → Desk). */
  tint?: ShownTint;
  /** V267: alle Akzent-Variablen zur eigenen Farbe (accentVars) – Schrift und Chip-Töne bleiben lesbar */
  tintVars?: (accent: string) => Record<string, string>;
  /**
   * F-207 (V97): Main Stage – nur gesetzt, wenn das Portal auf einem Slot im Source Desk liegt. `onToggle` setzt bzw. löst
   * die Stage und gibt die Meldung am Ort samt „Rückgängig“ zurück.
   */
  stage?: {
    on: boolean;
    fixed: boolean;
    minW?: number;
    minH?: number;
    onEdit: (patch: { fixed?: boolean; minW?: number; minH?: number; insides?: boolean }) => void;
    onToggle: () => { text: string; undo: () => void };
    /** Stufe 2 (V202, M13): „Auf allen Desks“ an/aus – gibt die Meldung am Ort samt „Rückgängig“ zurück. */
    allDesks?: { on: boolean; insides: boolean; onSet: (on: boolean) => { text: string; undo: () => void } };
    /** M12: Diese Stage ist zu Gast – Name des Heimat-Desks. */
    from?: string;
    /** M9 (V203): Gast-Stage samt Slot hierher holen – `at` = Ort der Meldung. */
    onFetch?: (at: Element | null) => void;
    /** M7: Die eigene Stage dieses Desks ruht – Name der Stage, die gerade auf allen Desks steht. */
    rests?: string;
  };
  /** F-207 Stufe 2 (V202): Seiten dieses Portals in der festen Ablage halten (Stage auf allen Desks). */
  keep?: boolean;
  /** F-162: Dialog „Farben“ öffnen. */
  onColors?: () => void;
  /** F-158: Slot dieses Portals als Datei speichern. */
  /** A532 (F-292): Portal ins Dock legen; fehlt = geht nicht (letztes auf dem Desk) */
  onDock?: () => void;
  /** A541 (F-290, P17): Portale ohne Slot liegen rechts neben dem Desk statt im Dock */
  dockRight?: boolean;
  /** A541: Portal rechts vom Desk auf einen Slot holen */
  onUndock?: () => void;
  onExportSlot?: () => void;
  /** F-163: Kategorie des Portals – Name und ihre Rahmenfarbe (falls gesetzt), in der Kopfzeile. */
  category?: { name: string; color?: string; icon?: IconName };
  /** F-163: „Farben“ mit Fokus auf der Kategorie öffnen (Klick auf die Kategorie in der Kopfzeile). */
  onCategory?: () => void;
  active: boolean;
  maximized: boolean;
  swapSource: boolean;
  swapTarget: boolean;
  /** Wird gerade gezogen (zum Tauschen oder Andocken). */
  dragging?: boolean;
  onActivate: () => void;
  /** V282 (F-267, Regel „Tastatur gleichwertig“): Fokus kommt ins Portal – macht es aktiv wie ein Klick (ohne Tausch) */
  onFocusIn?: () => void;
  /** Ziehen am Namen beginnt (nur auf der Arbeitsfläche). */
  onDragStart?: (e: PointerEvent) => void;
  onRename: (name: string) => void;
  /** Adresse öffnen (F-14). */
  onNavigate: (url: string) => void;
  /** Im eigenen Verlauf des Panels zurück (−1) oder vor (+1). */
  onHistory: (step: number) => void;
  onHome: () => void;
  onSetHome: () => void;
  /** Tabs (F-21, F-22). */
  onAddTab: () => void;
  onCloseTab: (tab: string) => void;
  onSelectTab: (tab: string) => void;
  onMoveTab: (tab: string, to: number) => void;
  /** F-09: neues Panel auf dieser Area obendrauf legen. */
  onAddHere: () => void;
  /** F-114: Hinweis an diesem Portal (statt Dialog über der Fläche); solange er steht, leuchtet der Rahmen rot. */
  hint?: string;
  /** F-114: Hinweis an diesem Portal zeigen. */
  onHint: (text: string) => void;
  /** F-114: Hinweis bestätigt. */
  onHintDone: () => void;
  /** F-43: Lässt sich die Seite voraussichtlich nicht einbetten? */
  isBlocked: (url: string) => boolean;
  /** F-43: Domain als einbettbar (true) oder gesperrt (false) merken. */
  onEmbed: (url: string, ok: boolean) => void;
  /** F-43 Rest: gesperrte Source in den Launcher verschieben (speichern, Tab schließen). */
  onToLauncher: (tab: string, url: string) => void;
  /** F-36: Lesezeichen aus dem Browser importieren. */
  onImportBookmarks?: () => void;
  onClose: () => void;
  onStartSwap: () => void;
  onSetSize: (w: number, h: number) => void;
  onReset: () => void;
  onToggleMaximize: () => void;
  /** F-155: Größen-Modus für dieses Panel starten (Alt/⌥+A). */
  onSizeKeys?: () => void;
  /** Kurze Meldung für den Nutzer (z. B. „Adresse kopiert“). */
  notify: (text: string) => void;
  /** F-14, F-20, F-30 bis F-32: Lesezeichen und Kategorien der ganzen Arbeitsfläche. */
  ws: Workspace;
  dispatch: (a: Action) => void;
  /** F-21: Lesezeichen in diesem Panel öffnen. */
  onOpenBookmark: (url: string) => void;
  /** F-27: andere Fenster, in die sich das Panel verschieben lässt (Hauptfenster: id ''). */
  windows: Named[];
  /** F-27: Panel (whole = ganze Area) in ein Fenster verschieben; null = neues Fenster. */
  onToWindow: (win: string | null, whole: boolean) => void;
  /** F-28: Ziele für dieses Panel (whole = ganze Area) in allen Fenstern. */
  moveTargets: (whole: boolean) => MoveTarget[];
  /** F-28: Panel (whole = ganze Area) auf ein Ziel legen. */
  onMove: (target: MoveTarget, whole: boolean) => void;
  /** A485 (F-286, Z5): Tab mit der Maus ziehen; am Finger bleibt das Ziehen des Browsers (Reihenfolge, Link auf eine Notiz). */
  onTabDrag?: (e: PointerEvent, tab: string) => void;
  /** A485 (Z7): Stellen je Desk für Portal, ganzen Slot oder den sichtbaren Tab. */
  places?: (kind: 'panel' | 'area' | 'tab') => MovePlace[];
  /** F-06: Ist dieser Tab geladen? Fehlt = alle Tabs geladen. */
  awake?: (tab: string) => boolean;
  /** F-06: „Nicht pausieren“ umschalten. */
  onKeep?: () => void;
  /** F-06 Stufe 2: Portal ist sichtbar, aber pausiert (Platzhalter statt Seite). */
  asleep?: boolean;
  /** F-06 Stufe 2: Benutzung melden; wake = auch von Hand Pausiertes wecken (Klick). */
  onUse?: (wake: boolean) => void;
  /** F-06 Stufe 2: dieses Portal jetzt pausieren. */
  onPauseNow?: () => void;
  /** F-06 Stufe 2: „Nicht pausieren“ für den sichtbaren Tab umschalten. */
  /** F-201: ohne Angabe der vordere Tab */
  onKeepTab?: (tab?: string) => void;
  /** F-202: Pausiert eine Source mit dieser Adresse nie (Library)? */
  keptBySource?: (url: string | undefined) => boolean;
  /** F-202: gespeicherte Source zu dieser Adresse (für das Pause-Menü am Tab) */
  sourceOf?: (url: string | undefined) => { id: string; keep: boolean } | undefined;
  onKeepSource?: (id: string, keep: boolean) => void;
  /** F-202: Einstellungen an der Stelle „Pausieren“ öffnen */
  onPauseSettings?: () => void;
  /** F-194: Zoom dieses Portals setzen (Prozent). */
  onZoom?: (zoom: number) => void;
  /** F-194 Stufe 2: „Breite halten“ ein- oder ausschalten. */
  onFit?: (on: boolean) => void;
  /** F-189: Text ohne Adresse – im Web suchen (neuer Browser-Tab). */
  onSearch?: (query: string) => void;
  /** F-189: Ein Link wird gerade von außen über E-Sources gezogen – Ablagefläche zeigen. */
  linkDrag?: boolean;
  /** F-189: Link als neuen Tab in diesem Portal öffnen. */
  onOpenNewTab?: (url: string) => void;
  /** A508 (F-108): Link in dem, was das Portal zeigt; false = nicht verknüpft, dann gilt der übliche Weg */
  onLink?: (url: string) => boolean;
  /** A467 (F-200): Untersuchen – `node` = Ansicht in diesem Portal (im Portal rechts oder im Reiter), `lit` = wird gerade untersucht bzw. zeigt es */
  inspect?: { node?: ReactNode; lit: boolean; onToggle: () => void };
  /** F-189: Name der Suchmaschine für den Vorschlag „im Web suchen“. */
  engineName?: string;
}

/** Seitenleiste im Panel: Sammlung oder Lesezeichen bearbeiten. */
type Drawer = null | { kind: 'collection' } | { kind: 'edit'; bookmark: Bookmark; isNew: boolean; back: boolean };

const pct = (v: number) => `${Math.round(v * 100)} %`;

/** F-135: Warum Zurück/Vor gesperrt sind – der Verlauf fremder Seiten im Panel ist nicht lesbar. */

/** Symbol für die Größen-Voreinstellungen: Rahmen der Fläche mit einem Panel darin und Pfeil zur Ecke. */
const SizeIcon = (
  <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" className="icon">
    <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
    <rect x="3" y="3" width="6" height="6" rx="0.8" fill="currentColor" opacity="0.55" />
    <path d="M9.5 9.5 L13 13 M13 10 V13 H10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * F-09: Knopf „Panel auf diese Area legen“ – ein Plus im Stil des ES-Logos:
 * roter Verlauf, silberne Lichtkante (wie der E-Sources-Knopf im Portfolio).
 */
/** F-167: Farbe und Satz zur Fokus-Auswirkung eines Plus-Knopfs. */
export interface Fx {
  color: string;
  text: string;
}

/** F-09 Plus zum Stapeln; F-167: mit `color` in der Ampelfarbe der Fokus-Auswirkung. */
export function StackAddIcon(props: { color?: string } = {}) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" className="icon">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={props.color ?? '#a3352a'} />
          <stop offset="1" stopColor={props.color ?? '#5a130c'} stopOpacity={props.color ? 0.7 : 1} />
        </linearGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1f1f4" />
          <stop offset="1" stopColor="#8d8d96" />
        </linearGradient>
      </defs>
      <path
        d="M10.6 4.2a1 1 0 0 1 1-1h.8a1 1 0 0 1 1 1v6.4h6.4a1 1 0 0 1 1 1v.8a1 1 0 0 1-1 1h-6.4v6.4a1 1 0 0 1-1 1h-.8a1 1 0 0 1-1-1v-6.4H4.2a1 1 0 0 1-1-1v-.8a1 1 0 0 1 1-1h6.4z"
        fill={`url(#${id}f)`}
        stroke={`url(#${id}e)`}
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const FOCUSABLE = '[role="menuitem"], button, select, input:not([type="hidden"]), [tabindex]:not([tabindex="-1"])';

/**
 * Ausklappmenü (Größen, Panel-Optionen F-20, Kopfleiste). Die Liste hängt per Portal direkt an der
 * Seite und liegt mit fester Lage über allen Areas – sonst verschwindet sie unter Nachbar-Panels.
 * Sie klappt nach unten oder, wenn dort zu wenig Platz ist, nach oben auf und scrollt notfalls.
 * Tastatur (NF-03): Öffnen setzt den Fokus auf den ersten Eintrag, ↑/↓/Pos1/Ende wandern,
 * Tab läuft durch die Liste und schließt sie an ihrem Ende; Esc schließt; beides führt zum Knopf zurück.
 */
/**
 * F-150: Adresse aus einem hineingezogenen Element – Link aus einem anderen Browser-Tab, der
 * Lesezeichenleiste oder der Sammlung (text/uri-list), sonst Text, der wie eine Adresse aussieht.
 */
export function linkFromDrop(dt: Pick<DataTransfer, 'getData'>): string {
  const list = dt
    .getData('text/uri-list')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('#'));
  if (list) return list;
  const text = dt.getData('text/plain').trim();
  return /^\S+\.\S+$/.test(text) || /^https?:\/\//.test(text) ? text : '';
}

export function Menu(props: {
  icon: ReactNode;
  label: string;
  children: (close: () => void) => ReactNode;
  className?: string;
  /** V111: eigenes Bedienteil statt des Knopfs (z. B. Auswahl-Rad „+ Sheet“) – bekommt „öffnen/schließen“ und den Zustand */
  control?: (toggle: () => void, open: boolean) => ReactNode;
  /** F-220 (V116): Klasse für die Hülle (z. B. Rad mit ⋮) */
  wrapClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [place, setPlace] = useState<{ up: boolean; max: number; right: number; y: number; toolbar: boolean } | null>(null);
  const close = (focusButton = false) => {
    setOpen(false);
    if (focusButton) (btn.current ?? ref.current?.querySelector<HTMLElement>('[tabindex="0"], button'))?.focus();
  };
  useLayoutEffect(() => {
    if (!open) return setPlace(null);
    const fit = () => {
      const b = (btn.current ?? ref.current)?.getBoundingClientRect();
      const ul = list.current;
      if (!b || !ul) return;
      // V131 (Enrico: „Die Menüs öffnen sich alle oben links“): ist der Knopf gerade nicht zu sehen (z. B. eine
      // aufgeklappte Leiste klappt wieder zu), hat er keine Lage – dann bleibt das Menü, wo es ist
      if (!b.width && !b.height) return;
      const gap = 8;
      const below = window.innerHeight - b.bottom - gap;
      const above = b.top - gap;
      const up = ul.scrollHeight > below && above > below;
      setPlace({
        up,
        max: Math.max(120, up ? above : below),
        // rechtsbündig zum Knopf; ragte die Liste links hinaus (Knopf ganz links), rückt sie nach rechts
        right: Math.max(gap, Math.min(window.innerWidth - b.right, window.innerWidth - ul.offsetWidth - gap)),
        y: up ? window.innerHeight - b.top + 2 : b.bottom + 2,
        toolbar: !!ref.current?.closest('.toolbar'),
      });
    };
    fit();
    // V118: Seiten im Menü (MenuPages) sind unterschiedlich breit – die Breite der ersten Seite bleibt als
    // Mindestbreite stehen, und ändert sich die Größe doch, rechnet die Lage neu (die Liste sprang sonst seitlich).
    const ul = list.current;
    if (ul) ul.style.minWidth = `${ul.offsetWidth}px`;
    const ro = typeof ResizeObserver !== 'undefined' && ul ? new ResizeObserver(() => fit()) : null;
    if (ro && ul) ro.observe(ul);
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', fit, true);
    return () => {
      ro?.disconnect();
      if (ul) ul.style.minWidth = '';
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', fit, true);
    };
  }, [open]);
  // Fokus auf den ersten Eintrag, sobald die Liste liegt.
  useEffect(() => {
    if (open && place) list.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  }, [open, !!place]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      const t = e.target as globalThis.Node;
      if (!ref.current?.contains(t) && !list.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const all = [...(list.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => !el.hasAttribute('disabled'));
    const at = all.indexOf(document.activeElement as HTMLElement);
    // Tab wandert durch die Liste; wer sie am Anfang oder Ende verlässt, schließt sie.
    if (e.key === 'Tab') {
      if ((e.shiftKey && at <= 0) || (!e.shiftKey && at === all.length - 1)) {
        e.preventDefault();
        close(true);
      }
      return;
    }
    // F-254 (V226): Auf einer Menüseite mit „Zurück“ führen Esc und ← eine Seite zurück, erst auf der ersten Seite schließt Esc
    const back = list.current?.querySelector<HTMLElement>('[data-back]');
    if (back && (e.key === 'Escape' || (e.key === 'ArrowLeft' && (e.target as HTMLElement).getAttribute('role')?.startsWith('menuitem')))) {
      e.preventDefault();
      e.stopPropagation();
      return back.click();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      return close(true);
    }
    // Pfeiltasten nur auf Menüeinträgen – in Auswahllisten und Feldern behalten sie ihre Wirkung.
    const target = e.target as HTMLElement;
    const isItem = (el: Element) => ['menuitem', 'menuitemcheckbox'].includes(el.getAttribute('role') ?? '');
    if (!isItem(target)) return;
    const items = all.filter(isItem);
    const i = items.indexOf(target);
    const go = (k: number) => items[(k + items.length) % items.length]?.focus();
    const keys: Record<string, () => void> = {
      ArrowDown: () => go(i + 1),
      ArrowUp: () => go(i - 1),
      Home: () => go(0),
      End: () => go(items.length - 1),
    };
    const f = keys[e.key];
    if (!f) return;
    e.preventDefault();
    e.stopPropagation();
    f();
  };
  return (
    <div className={`menu${props.wrapClass ? ` ${props.wrapClass}` : ''}`} ref={ref} data-menu-open={open ? '' : undefined}>
      {props.control ? props.control(() => setOpen((v) => !v), open) : <button
        ref={btn}
        className={props.className}
        type="button"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        title={props.label}
        aria-label={props.label}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {props.icon}
      </button>}
      {open &&
        createPortal(
          <ul
            ref={list}
            className={`menu__list menu__list--float${place?.up ? ' menu__list--up' : ''}${place?.toolbar ? ' menu__list--toolbar' : ''}`}
            role="menu"
            aria-label={props.label}
            onKeyDown={onKey}
            style={
              place
                ? { right: place.right, maxHeight: place.max, ...(place.up ? { top: 'auto', bottom: place.y } : { top: place.y, bottom: 'auto' }) }
                : { visibility: 'hidden', top: 0, right: 0 }
            }
          >
            {props.children(() => close(true))}
          </ul>,
          document.body,
        )}
    </div>
  );
}

export function Item(props: { onClick: () => void; children: ReactNode; disabled?: boolean; title?: string; checked?: boolean; icon?: IconName; hint?: string; /** F-254 (V226): „Zurück“ einer Menüseite – ← und Esc lösen ihn aus */ back?: boolean }) {
  // checked gesetzt = Schalter (menuitemcheckbox), Häkchen sichtbar und angesagt
  const check = props.checked !== undefined;
  // V49: hint = kurze sichtbare Erklärung unter dem Eintrag, als Beschreibung angesagt (NF-03)
  const hintId = useId();
  return (
    <li>
      <button type="button" className={props.hint ? `has-hint${check ? ' is-check' : ''}${props.icon ? ' is-icon' : ''}` : undefined} role={check ? 'menuitemcheckbox' : 'menuitem'} aria-checked={check ? props.checked : undefined} aria-describedby={props.hint ? hintId : undefined} onClick={props.onClick} disabled={props.disabled} title={props.title} data-back={props.back ? '' : undefined} aria-keyshortcuts={props.back ? 'ArrowLeft Escape' : undefined}>
        {check && (
          <span className="menu__check" aria-hidden="true">
            {props.checked ? '✓' : ''}
          </span>
        )}
        {props.icon && <Icon name={props.icon} className="icon menu__icon" />}
        {props.children}
        {props.hint && (
          <span className="menu__hint" id={hintId}>
            {props.hint}
          </span>
        )}
      </button>
    </li>
  );
}

/** Überschrift einer Gruppe im Menü (z. B. ein Fenster); Bildschirmleser lesen sie mit. */
export function MenuHead(props: { children: ReactNode }) {
  return (
    <li role="presentation" className="menu__head">
      {props.children}
    </li>
  );
}

/**
 * V265 (F-116 FS1): Menüseite „Space: …“ – gleicher Aufbau für Portal, Pad, Sheet, Notiz, Dokument und Projekt.
 * Häkchen wandert am Ort, das Menü bleibt offen (wie bei den Gruppen).
 */
export function SpaceItem(props: { ws: Workspace; kind: AW.SpaceKind; id: string; go: (page: string) => void }) {
  const c = AW.spaceChoices(props.ws, props.kind, props.id);
  return (
    <Item icon="tag" hint={AFTER_WORK_TEXT.spaceMenuHint} onClick={() => props.go('space')}>
      {AFTER_WORK_TEXT.spaceMenu(c.now)}
    </Item>
  );
}

export function SpacePage(props: { ws: Workspace; kind: AW.SpaceKind; id: string; what: string; dispatch: (a: Action) => void; go: (page: string) => void; say?: (t: string) => void; /** eigenes Menü nur für den Space – ohne „Zurück“ */ alone?: boolean }) {
  const c = AW.spaceChoices(props.ws, props.kind, props.id);
  const pick = (x: AW.SpaceChoice) => {
    props.dispatch({ type: 'ownSpace', kind: props.kind, id: props.id, space: x.space });
    props.say?.(AFTER_WORK_TEXT.spaceSaid(props.what, x.space === null ? c.from.name : x.name, x.space === null));
  };
  const mark = (x: AW.SpaceChoice) => (x.work ? AFTER_WORK_TEXT.spaceWorkMark : x.priv ? AFTER_WORK_TEXT.privMark : '');
  return (
    <>
      {!props.alone && <Item icon="back" back onClick={() => props.go('')}>{PORTAL_HEAD_TEXT_BACK()}</Item>}
      <MenuHead>{AFTER_WORK_TEXT.spaceHead(props.what)}</MenuHead>
      <Item icon="tag" checked={c.from.checked} onClick={() => pick(c.from)}>{AFTER_WORK_TEXT.spaceInherit(AFTER_WORK_TEXT.spaceFrom[props.kind], c.from.name)}{mark(c.from)}</Item>
      {c.list.map((x) => (
        <Item key={x.space ?? '-'} icon="tag" checked={x.checked} onClick={() => pick(x)}>
          {x.space === '' ? AFTER_WORK_TEXT.noSpace : x.name}{mark(x)}
        </Item>
      ))}
    </>
  );
}
const PORTAL_HEAD_TEXT_BACK = () => H.back;

/** V265 (F-116 FS1): eigenes kleines Menü „Space: …“ mit sichtbarer Beschriftung (Kartenfenster, Dokumente, Projekte). */
export function SpaceMenu(props: { ws: Workspace; kind: AW.SpaceKind; id: string; what: string; dispatch: (a: Action) => void; say?: (t: string) => void; className?: string }) {
  if (!props.ws.spheres.length) return null;
  const now = AW.spaceChoices(props.ws, props.kind, props.id).now;
  return (
    <Menu
      className="spacemenu"
      wrapClass={props.className}
      icon={<><Icon name="tag" size={13} /><span className="spacemenu__text">{AFTER_WORK_TEXT.spaceMenu(now)}</span></>}
      label={`${AFTER_WORK_TEXT.spaceMenu(now)} – ${AFTER_WORK_TEXT.spaceMenuHint}`}
    >
      {() => (
        <MenuPages>
          {(_page, go) => <SpacePage ws={props.ws} kind={props.kind} id={props.id} what={props.what} dispatch={props.dispatch} go={go} say={props.say} alone />}
        </MenuPages>
      )}
    </Menu>
  );
}

/**
 * F-28: Menü mit mehreren Seiten (z. B. „Verschieben nach …“). Beim Seitenwechsel springt der
 * Fokus auf den ersten Eintrag der neuen Seite (NF-03); schließt das Menü, beginnt es wieder vorn.
 * V280 – allgemeine Regel „Zurück landet beim Auslöser“: Geht es (Zurück, ← oder Esc) auf die Seite
 * zurück, aus der eine Seite geöffnet wurde, bekommt der Eintrag den Fokus, der sie geöffnet hat
 * (z. B. „Platz wählen …“ nach dem Lageplan) – nicht der erste Eintrag. Gilt für jedes Menü mit Seiten.
 */
export function MenuPages(props: { children: (page: string, go: (page: string) => void) => ReactNode; start?: string }) {
  const [page, setPage] = useState(props.start ?? '');
  const mark = useRef<HTMLLIElement>(null);
  const first = useRef(true);
  /** Seite → woher sie geöffnet wurde (Seite und Platz des Auslösers in deren Liste). */
  const opener = useRef(new Map<string, { from: string; idx: number }>());
  const want = useRef(-1);
  const items = () => [...(mark.current?.closest('ul')?.querySelectorAll<HTMLElement>(`${FOCUSABLE}:not([disabled])`) ?? [])];
  const go = (next: string) => {
    const back = opener.current.get(page);
    want.current = -1;
    if (back && back.from === next) {
      want.current = back.idx;
      opener.current.delete(page);
    } else {
      const idx = items().indexOf(document.activeElement as HTMLElement);
      if (idx >= 0) opener.current.set(next, { from: page, idx });
    }
    setPage(next);
  };
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // A454: Der Lageplan nimmt den Fokus selbst – sonst läge er auf „Zurück“, und Enter ginge zurück statt den Platz zu übernehmen
    if (document.activeElement?.closest('[data-own-focus]')) return;
    const list = items();
    (list[want.current] ?? list[0])?.focus();
  }, [page]);
  return (
    <>
      <li hidden ref={mark} />
      {props.children(page, go)}
    </>
  );
}

/** F-28: Ziele einer Verschiebung als Menüeinträge, nach Fenstern gruppiert. */
function MoveList(props: { targets: MoveTarget[]; here: string; windowName: (win: string) => string; onPick: (t: MoveTarget) => void; onNewWindow: () => void }) {
  const wins = [...new Set(props.targets.map((t) => t.win))].sort((a, b) => (a === props.here ? -1 : b === props.here ? 1 : 0));
  const label = (t: MoveTarget) => {
    if (!t.area) return H.toDesk(props.windowName(t.win));
    if (t.area === NEW_AREA) return `${H.ownSlot}${t.disabled ? H.noRoom : ''}`;
    return `${H.dropIn(t.label, t.count)}${t.disabled ? H.stackFull : ''}`;
  };
  return (
    <>
      {wins.map((w) => {
        // Im eigenen Fenster gibt es dafür „Aus dem Stapel lösen“.
        const items = props.targets.filter((t) => t.win === w && !(w === props.here && t.area === NEW_AREA));
        if (items.length === 0) return null;
        return (
          <li key={w || 'main'} role="none">
            <ul role="group" aria-label={w === props.here ? H.thisDesk : props.windowName(w)} className="menu__group">
              <MenuHead>{w === props.here ? H.thisDesk : props.windowName(w)}</MenuHead>
              {items.map((t) => (
                <Item key={`${t.win}/${t.area}`} icon={!t.area ? 'desk' : t.area === NEW_AREA ? 'slot' : 'stack'} disabled={t.disabled} onClick={() => props.onPick(t)}>
                  {label(t)}
                </Item>
              ))}
            </ul>
          </li>
        );
      })}
      <li className="menu__sep" role="separator" />
      <Item icon="newDesk" onClick={props.onNewWindow}>{H.newDesk}</Item>
    </>
  );
}

/** A489: Was im Portal-Kopf zuerst stehen bleibt, wenn der Platz nicht für alles reicht – die Bedienung der Seite vor allem anderen */
const BAR_FIRST = ['.win__nav', '.win__coll', '.win__options', '.win__viewbar', '.win__newnote', '.win__stack-add', '.win__notes'] as const;

export function PanelFrame(p: Props) {
  /** Was gerade umbenannt wird: der Panelname oder der Name der Area (F-128). */
  const [editing, setEditing] = useState<null | 'panel' | 'area'>(null);
  // F-194: Zoom-Feld unter der Lupe in der Kopfleiste
  // 'hover' = offen, solange die Maus über Lupe oder Feld ist; 'pin' = per Klick/Tastatur geöffnet, bleibt
  const [zoomOpen, setZoomOpen] = useState<null | 'hover' | 'pin'>(null);
  const zoomBtn = useRef<HTMLButtonElement>(null);
  // F-228 (V111): Überlauf – Kopf und Tabs werden bei Platzmangel knapp (Schließen, Name/Verschieben bleiben), „»“ zeigt alles
  const barRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const barOvf = useOverflow(barRef, { label: OVERFLOW_TEXT.portalHead, fill: true, first: BAR_FIRST });
  const tabsOvf = useOverflow(tabsRef, { label: p.stack ? OVERFLOW_TEXT.stack : OVERFLOW_TEXT.portalTabs, keepActive: true, drop: true });
  const zoomTimer = useRef(0);
  // F-194 Stufe 2: Breite des Seitenbereichs messen – mit „Breite halten“ folgt der Zoom ihr
  const body = useRef<HTMLDivElement>(null);
  const [bodyW, setBodyW] = useState(0);
  const [bodyH, setBodyH] = useState(0);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      setFrameWidth(p.panel.id, w);
      setBodyW(w);
      setBodyH(Math.round(r.height));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.panel.id]);
  const zoomExact = shownZoom(p.panel, bodyW);
  const zoomNow = Math.round(zoomExact);
  // F-200 Stufe 2: Entwickler-Modus – Gerät eingepasst, Zoom-Test statt freiem Zoom
  const dv = p.panel.dev ? devFrame(p.panel.devView, bodyW, bodyH) : null;
  const devBox = dv?.device ? { left: Math.round((bodyW - dv.shown.w) / 2), top: Math.round((bodyH - dv.shown.h) / 2), width: dv.shown.w, height: dv.shown.h } : null;
  const frameStyle: CSSProperties | undefined = dv
    ? devBox
      ? { inset: 'auto', left: devBox.left, top: devBox.top, width: dv.page.w, height: dv.page.h, transform: `scale(${dv.scale})`, transformOrigin: '0 0' }
      : zoomStyle(dv.scale * 100)
    : zoomStyle(zoomExact);
  // so breit ist die Seite wirklich (bei 50 % ist Schluss – ein sehr schmaler Slot erreicht die gemerkte Breite nicht)
  const pagePx = p.panel.fit && bodyW > 0 ? Math.round((bodyW * 100) / zoomExact) : p.panel.fit;
  const zoomHover = (on: boolean) => {
    window.clearTimeout(zoomTimer.current);
    zoomTimer.current = window.setTimeout(() => setZoomOpen((o) => (on ? (o ?? 'hover') : o === 'hover' ? null : o)), on ? 120 : 450);
  };
  useEffect(() => () => window.clearTimeout(zoomTimer.current), []);
  // Mausrad über der Lupe zoomt direkt (nicht passiv, damit nichts anderes mitscrollt)
  useWheelZoom(zoomBtn, p.onZoom ? (dir) => p.onZoom?.(zoomStep(zoomNow, dir)) : null);
  const areaName = p.stack?.areaName ?? '';
  // F-207 (V97): Meldung am Ort nach „Auf die Main Stage“ – mit „Rückgängig“
  const [stageNote, setStageNote] = useState<null | { text: string; undo: () => void; canUndo?: boolean }>(null);
  const stageT = useNoticeTimer();
  const stageBtn = useRef<HTMLButtonElement>(null);
  const toggleStage = () => {
    if (!p.stage) return;
    const r = p.stage.onToggle();
    stageT.stop();
    setStageNote(r);
    stageT.arm(() => setStageNote(null), 2);
  };
  /** V202 (M13): „Auf allen Desks“ – Meldung am Ort mit „Rückgängig“. */
  const allStage = (on: boolean) => {
    if (!p.stage?.allDesks) return;
    const r = p.stage.allDesks.onSet(on);
    stageT.stop();
    setStageNote(r);
    stageT.arm(() => setStageNote(null), 2);
  };
  const stageName = areaName || p.panel.name;
  // M3: „Main Stage …“ am Ort – Klick auf den Scheinwerfer einer Stage
  const [stageOpen, setStageOpen] = useState(false);
  useEffect(() => {
    if (!p.stage?.on) setStageOpen(false);
  }, [p.stage?.on]);
  const slotPx = () => {
    const r = body.current?.closest('section')?.getBoundingClientRect();
    return { w: Math.round(r?.width ?? 0), h: Math.round(r?.height ?? 0) };
  };
  /** M6: letztes Portal einer festen Stage lässt sich nicht schließen – Grund am Ort. */
  const closeLocked = !!p.stage?.fixed && !p.stack;
  /** V160: Tab mit Sheet bzw. Projekt wieder leeren – Fokus auf die Leiste im leeren Tab. */
  const leaveShown = () => {
    carryPortalMsg(tab.id, PORTAL_SHOW_TEXT.left);
    p.dispatch({ type: 'tabLeave', id: p.panel.id, tab: tab.id });
    window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`main section[data-panel-id="${p.panel.id}"] .ppick__bar [role="slider"], main section[data-panel-id="${p.panel.id}"] .ppick__bar button`), { preventScroll: true }), 60);
  };
  const stageSay = (text: string) => {
    stageT.stop();
    setStageNote({ text, undo: () => {}, canUndo: false });
    stageT.arm(() => setStageNote(null), 3);
  };
  const [draft, setDraft] = useState(p.panel.name);
  const tab = activeTab(p.panel);
  const url = tab.url;
  // V93 (Q2 c): Notiz wird auf dieses Portal gezogen
  const [noteOver, setNoteOver] = useState(false);
  const [address, setAddress] = useState(url ?? '');
  /** Zähler für „Neu laden“ je Tab: ein neuer Schlüssel lädt dessen iframe neu. */
  const [reloads, setReloads] = useState<Record<string, number>>({});
  // F-135: Schritte innerhalb der eingebetteten Seiten (gemeinsamer Browser-Verlauf)
  useSyncExternalStore(FH.subscribe, FH.getVersion);
  useSyncExternalStore(WP.subscribe, WP.getVersion);
  const frameKey = (t: { id: string; url?: string }) => `${p.panel.id}/${t.id}#${t.url}#${reloads[t.id] ?? 0}`;
  const liveKeys = p.panel.tabs.filter((t) => t.url).map(frameKey);
  const keysRef = useRef<string[]>([]);
  useEffect(() => {
    const now = new Set(liveKeys);
    const gone = keysRef.current.filter((k) => !now.has(k));
    FH.forget(gone);
    WP.forgetPages(gone);
    keysRef.current = liveKeys;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveKeys.join('|')]);
  useEffect(() => () => FH.forget(keysRef.current), []);
  const curKey = frameKey(tab);
  // A479 (F-80): fremde Seite in der Desktop-App – ihr eigener Verlauf zählt, und E-Sources kennt ihre echte Adresse
  const web = WP.isPage(url);
  const page = web ? WP.pageState(curKey) : undefined;
  /** Adresse, die gerade zu sehen ist; im Browser immer die geöffnete */
  const seen = page?.url ?? url;
  /** Name der Seite für Notizen: Source aus der Library, sonst ihr Titel */
  const pageName = seen ? NS.sourceForUrl(p.ws, seen)?.title || page?.title || NS.pageTitle(seen) : '';
  /** A489 (F-288, F-289): „Passwörter“ und „Kontakt“ von Apple am Feld der Seite; E-Sources sieht das Eingesetzte nie */
  const canFill = web && WP.fillsFields();
  const FILL = {
    passwort: { icon: 'key', label: WEB_PAGE_TEXT.password, title: WEB_PAGE_TEXT.passwordTitle, none: WEB_PAGE_TEXT.passwordNone },
    kontakt: { icon: 'profile', label: WEB_PAGE_TEXT.contact, title: onWindows() ? WEB_PAGE_TEXT.contactTitleWin : WEB_PAGE_TEXT.contactTitle, none: WEB_PAGE_TEXT.contactNone },
    karte: { icon: 'card', label: WEB_PAGE_TEXT.card, title: WEB_PAGE_TEXT.cardTitle, none: WEB_PAGE_TEXT.cardNone },
  } as const;
  const fillIn = (kind: WP.FillKind) => void WP.fillField(curKey, kind).then((ok) => ok || p.notify(FILL[kind].none));
  const backOk = page?.back || FH.canBack(curKey) || canGoBack(p.panel);
  const fwdOk = page?.fwd || FH.canForward(curKey) || canGoForward(p.panel);
  const goBack = () => {
    if (page?.back) WP.backPage(curKey);
    else if (FH.canBack(curKey)) FH.back(curKey);
    else if (canGoBack(p.panel)) p.onHistory(-1);
    else p.notify(FH.hasSteps(curKey) ? H.navOther : H.navHint);
  };
  const goForward = () => {
    if (page?.fwd) WP.forwardPage(curKey);
    else if (FH.canForward(curKey)) FH.forward(curKey);
    else if (canGoForward(p.panel)) p.onHistory(1);
    else p.notify(FH.hasSteps(curKey) ? H.navOther : H.navHint);
  };
  // F-135: kurze Drehung als Rückmeldung beim Neuladen
  const [spin, setSpin] = useState(false);
  const reload = () => {
    if (!WP.reloadPage(curKey)) setReloads((r) => ({ ...r, [tab.id]: (r[tab.id] ?? 0) + 1 }));
    setSpin(true);
    window.setTimeout(() => setSpin(false), 600);
  };
  useEffect(() => setAddress(seen ?? ''), [seen, tab.id]);
  /** Adresse öffnen – heißt der Tab schon so, ist die Seite selbst aber weitergegangen, führt sie dorthin zurück. */
  const goTo = (to: string, open: (to: string) => void = p.onNavigate) => {
    if (page && url && normalizeUrl(to) === url) return WP.loadPage(curKey, url);
    open(to);
  };
  // A467 (F-200): Dieser Reiter untersucht ein anderes Portal – Aussehen wie der Entwickler-Modus, ohne Adresse und Zoom
  const showsInsp = !url && !!tab.inspect;
  const devLook = !!p.panel.dev || showsInsp;
  // A468: eigene Akzentfarbe; der Untersuchen-Slot trägt die des untersuchten Portals
  const devColor = devLook ? (showsInsp ? p.ws.panels.find((x) => x.id === tab.inspect) : p.panel)?.devView?.color : undefined;
  // Untersucht jemand dieses Portal, bekommt der Slot hier Rahmen und Adresse
  const inspOn = !!p.panel.dev && !!p.panel.devView?.inspect;
  const inspKey = `${tab.id}#${url}#${reloads[tab.id] ?? 0}#${p.asleep ? 1 : 0}`;
  const navRef = useRef(p.onNavigate);
  navRef.current = p.onNavigate;
  useEffect(() => {
    if (!inspOn) return;
    publishSource(p.panel.id, {
      key: inspKey,
      url: url || undefined,
      frame: () => (p.keep ? keptFrameOf(`${p.panel.id}:${tab.id}`) : body.current?.querySelector<HTMLIFrameElement>('iframe.win__frame:not([hidden])')) ?? null,
      tools: web ? () => WP.inspectPage(curKey) : undefined,
      navigate: (to) => navRef.current(to),
    });
  }, [inspOn, inspKey, p.keep, p.panel.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => (inspOn ? () => dropSource(p.panel.id) : undefined), [inspOn, p.panel.id]);
  // F-19 (V198): aktiven Tab alle n Minuten neu laden – nicht, solange er schläft oder der Fokus in der Seite steht
  // (sonst gingen Eingaben verloren); der Takt beginnt bei jedem Wechsel von Tab, Adresse oder Intervall neu
  const reloadMin = p.panel.reload ?? 0;
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (!reloadMin || !url || p.asleep) return;
    const t = window.setInterval(() => {
      const f = document.activeElement;
      if (WP.isSeat(f) && f?.closest(`[data-panel-id="${p.panel.id}"]`)) return;
      reloadRef.current();
    }, reloadMin * 60_000);
    return () => window.clearInterval(t);
  }, [reloadMin, url, tab.id, p.asleep, p.panel.id]);
  // A508 (F-108): Links aus diesem Portal öffnen sich in einem anderen
  const linksIn = linkTarget(p.ws, p.panel.id);
  const pageLink = (link: string) => void (p.onLink?.(link) || p.onOpenNewTab?.(link));
  // Das Häkchen im offenen Menü ist die Rückmeldung; eine Meldung läge darüber
  const setLink = (to?: string) => p.dispatch({ type: 'panelLink', id: p.panel.id, to });
  const setReloadMin = (min: number) => {
    p.dispatch({ type: 'panelReload', id: p.panel.id, min });
    p.notify(RELOAD_TEXT.said(p.panel.name, min));
  };
  const [drawer, setDrawer] = useState<Drawer>(null);
  // F-203: Startet eine Tour (z. B. aus der Library), geht die Library zu – sonst verdeckt sie die Schritte
  useEffect(() => {
    const on = () => setDrawer(null);
    window.addEventListener(TOUR_EVENT, on);
    return () => window.removeEventListener(TOUR_EVENT, on);
  }, []);
  const saved = bookmarkOf(p.ws, seen, p.panel.id);
  const ownCount = collectionSize(p.ws, p.panel.id);
  /** F-14: aktuelle Seite speichern bzw. ihr Lesezeichen bearbeiten. */
  const editCurrent = (back = false) => {
    if (!seen) return;
    setDrawer(
      saved
        ? { kind: 'edit', bookmark: saved, isNew: false, back }
        : { kind: 'edit', bookmark: draftFor(seen, page?.title || tabLabel(tab, p.ws), p.panel.id), isNew: true, back },
    );
  };
  /** Tab, der gerade gezogen wird (F-22). */
  const dragTab = useRef<string | null>(null);
  /** A485: womit der Reiter gerade angefasst wurde */
  const tabPointer = useRef('');
  /** F-150: Ein Link wird gerade über das leere Panel gezogen. */
  const [linkOver, setLinkOver] = useState(false);
  const linkDrag = (e: DragEvent<HTMLDivElement>) =>
    !url && !tab.note && !tab.view && !tab.project && !tab.doc && !tab.folder && !tab.inspect && !dragTab.current && [...e.dataTransfer.types].some((t) => t === 'text/uri-list' || t === 'text/plain');
  const linkDrop = (e: DragEvent<HTMLDivElement>) => {
    if (!linkDrag(e)) return;
    e.preventDefault();
    setLinkOver(false);
    const link = linkFromDrop(e.dataTransfer);
    if (link) goTo(link);
    else p.notify(H.notLink);
  };
  const inputRef = useRef<HTMLInputElement>(null);
  // F-189: Vorschläge unter der Adresszeile
  const [sugOpen, setSugOpen] = useState(false);
  const [sugSel, setSugSel] = useState(0);
  const sugId = useId().replace(/:/g, '');
  const typed = address.trim();
  type Sug = { kind: 'go' | 'bm'; url: string; label: string } | { kind: 'web'; label: string };
  const sugItems: Sug[] =
    sugOpen && typed && typed !== (seen ?? '')
      ? [
          ...(looksLikeAddress(typed) ? [{ kind: 'go' as const, url: typed, label: WEB_TEXT.go(typed) }] : []),
          ...searchAll(p.ws, typed, 6).map((h) => ({ kind: 'bm' as const, url: h.bookmark.url, label: h.bookmark.title || hostOf(h.bookmark.url) })),
          ...(p.onSearch ? [{ kind: 'web' as const, label: WEB_TEXT.searchFor(typed, p.engineName ?? 'Google') }] : []),
        ]
      : [];
  const sugShown = sugItems.length > 0;
  const pickSug = (it: Sug) => {
    if (it.kind === 'web') {
      p.onSearch?.(typed);
      setAddress(seen ?? '');
    } else if (it.kind === 'bm') goTo(it.url, p.onOpenBookmark);
    else goTo(it.url);
  };
  /** F-189: Link über der Tab-Leiste bzw. über einer Hälfte der Ablagefläche. */
  const [tabsOver, setTabsOver] = useState(false);
  const [padOver, setPadOver] = useState<null | 'here' | 'tab'>(null);
  useEffect(() => {
    if (!p.linkDrag) setPadOver(null);
    if (!p.linkDrag) setTabsOver(false);
  }, [p.linkDrag]);
  const hasLink = (e: DragEvent) => [...e.dataTransfer.types].some((t) => t === 'text/uri-list' || t === 'text/plain');
  const padZone = (zone: 'here' | 'tab', label: string) => (
    <div
      className={`linkpad__zone${padOver === zone ? ' is-over' : ''}`}
      onDragOver={(e) => {
        if (!hasLink(e) || dropTaken(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setPadOver(zone);
      }}
      onDragLeave={() => setPadOver((z) => (z === zone ? null : z))}
      onDrop={(e) => {
        setPadOver(null);
        if (dropTaken(e)) return; // V278: ein inneres Ziel hat es schon genommen
        e.preventDefault();
        e.stopPropagation();
        const link = linkFromDrop(e.dataTransfer);
        if (!link) return p.notify(H.notLink);
        if (zone === 'here') goTo(link);
        else p.onOpenNewTab?.(link);
      }}
    >
      {label}
    </div>
  );
  const swipe = useSwipe(p.stack?.onStep);
  // E-Source darf sich selbst laden (F-18), aber nur auf oberster Ebene: Eine eingebettete
  // E-Source lädt sich nicht noch einmal, sonst verschachtelt es sich endlos.
  const embedded = window.self !== window.top;
  const base = new URL(import.meta.env.BASE_URL, window.location.origin).href;
  const isSelf = (u: string | undefined) => !!u && embedded && isSelfUrl(u, base);
  /** Anzahl auf dieser Area für die Ampel (F-26). */
  const load = p.stack ? p.stack.members.length : 1;
  const tabCount = p.panel.tabs.length;
  /** F-06: Tab mit Adresse, der gerade nicht geladen ist. */
  const isPaused = (t: { id: string; url?: string }) => !!t.url && (t.id === tab.id ? !!p.asleep : !!p.awake && !p.awake(t.id));

  /** Neuer Tab mit Ampel-Regel (F-26, F-292): Hinweis bei Gelb. Ist das Portal voll, öffnet die App ein neues im selben Stack. */
  const addTab = () => {
    p.onAddTab();
    if (tabCount >= TAB_MAX) return;
    if (tabCount + 1 === TAB_WARN) p.onHint(H.focusWarn(TAB_WARN));
    // V282 (F-267, Regel „Was eine Aktion öffnet, bekommt den Fokus“): „+“ setzt den Fokus in den neuen Tab – in die
    // Adresszeile (Recherche zuerst), sonst auf das Rad „Zeigen“; vorher blieb er auf „+“. Der neue Tab erscheint erst
    // nach dem nächsten Zeichnen – bis zu 10 Bilder lang suchen.
    const box = tabsRef.current?.closest('section');
    let tries = 0;
    const seek = () => {
      const to = box?.querySelector<HTMLElement>('.ppick__addr input') ?? box?.querySelector<HTMLElement>('.ppick [role="slider"]');
      if (to) return to.focus({ preventScroll: true });
      if (++tries < 10) requestAnimationFrame(seek);
    };
    requestAnimationFrame(seek);
  };
  const dropTab = (e: DragEvent, to: number) => {
    e.preventDefault();
    const id = dragTab.current;
    dragTab.current = null;
    if (id) p.onMoveTab(id, to);
  };

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  // F-114: Hinweis bekommt den Tastaturfokus; nach „Verstanden“ geht er dorthin zurück, wo er vorher war.
  const hintBtn = useRef<HTMLButtonElement>(null);
  const hintBack = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!p.hint) return;
    const prev = document.activeElement;
    if (prev instanceof HTMLElement && prev !== hintBtn.current) hintBack.current = prev;
    hintBtn.current?.focus({ preventScroll: true });
  }, [p.hint]);
  const hintDone = () => {
    const back = hintBack.current;
    hintBack.current = null;
    p.onHintDone();
    if (back && back.isConnected) back.focus({ preventScroll: true });
  };

  const startEdit = (what: 'panel' | 'area' = 'panel') => {
    setDraft(what === 'area' ? areaName : p.panel.name);
    setEditing(what);
  };
  const commit = () => {
    if (editing === 'area') p.stack?.onRenameArea(draft);
    else p.onRename(draft);
    setEditing(null);
  };
  const noPicture = !page || !!page.fault;
  const savePicture = async () => {
    const shot = await WP.takePicture(curKey);
    if (shot) await shareOrDownload(shot, WP.pictureName(seen ?? url ?? ''));
    else p.notify(WEB_PAGE_TEXT.pictureFailed);
  };
  const copyUrl = async () => {
    if (!seen) return;
    try {
      await navigator.clipboard.writeText(seen);
      p.notify(H.copied);
    } catch {
      p.notify(H.copyFailed);
    }
  };

  const cls = [
    'win',
    p.active && 'win--active',
    p.swapSource && 'win--swap-source',
    p.swapTarget && 'win--swap-target',
    p.dragging && 'win--dragging',
    p.hint && 'win--alert',
    !devLook && p.tint?.frame && 'win--framed',
    !devLook && p.tint?.accent && 'win--tinted',
    devLook && 'win--dev',
    p.inspect?.lit && 'win--insp',
    p.stage?.on && 'win--stage',
    p.groups?.offWork ? 'win--recede win--recede-hide win--offwork' : p.groups?.recede && `win--recede win--recede-${p.groups.recede.mode}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      className={noteOver ? `${cls} win--noteover` : cls}
      aria-description={p.groups?.offWork ? (p.groups.offWork.atWork ? AFTER_WORK_TEXT.privWhy : AFTER_WORK_TEXT.hiddenWhy)(p.groups.offWork.space) : p.groups?.recede ? GROUP_TEXT.recede(p.groups.recede.group) : p.inspect?.lit && !showsInsp ? INSPECT_TEXT.lit : undefined}
      onDragOver={(e) => {
        if (!url || !e.dataTransfer.types.includes(DRAG_NOTE) || dropTaken(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setNoteOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setNoteOver(false)}
      onDrop={(e) => {
        setNoteOver(false);
        const id = e.dataTransfer.getData(DRAG_NOTE);
        if (!id || !seen || dropTaken(e)) return;
        e.preventDefault();
        const title = pageName;
        p.dispatch({ type: 'noteLink', id, url: seen, title, sid: newId(), by: p.ws.profile?.name || undefined });
        flash({ text: NS.SOURCE_LINK_TEXT.autoLinked(title), ms: 3000 });
      }}
      onClickCapture={(e) => {
        const link = linksIn ? plainLink(e, window.location.origin) : null;
        if (link && p.onLink?.(link)) (e.preventDefault(), e.stopPropagation());
      }}
      onMouseDown={p.onActivate}
      onFocus={p.onFocusIn}
      onPointerDownCapture={() => p.onUse?.(true)}
      onFocusCapture={() => p.onUse?.(false)}
      // Das Portal selbst scrollt nie (overflow: hidden). Fokus auf ein breites Element (z. B. das
      // Menü in einem schmalen Portal) schob den Inhalt sonst seitlich weg, und er blieb verschoben.
      onScroll={(e) => {
        const el = e.currentTarget;
        if (e.target !== el || (!el.scrollLeft && !el.scrollTop)) return;
        el.scrollLeft = 0;
        el.scrollTop = 0;
      }}
      aria-label={p.panel.name}
      data-panel-id={p.panel.id}
      style={
        {
          '--load': stackColor(load),
          ...devColorVars(devColor),
          // F-162: eigene Farben gelten nur in diesem Portal
          ...(!devLook && p.tint?.frame ? { '--frame': p.tint.frame } : {}),
          ...(!devLook && p.tint?.accent ? (p.tintVars?.(p.tint.accent) ?? { '--accent-rgb': rgbOf(p.tint.accent).join(', '), '--on-accent': inkOn(p.tint.accent) }) : {}),
        } as CSSProperties
      }
    >
        {/* Kopfleiste wie im Browser (F-14): Schließen · Zurück · Vor · Neu laden · Home · Adresse · Größen · Name · Menü · Stapeln (F-140) */}
        <header ref={barRef} className={`win__bar${barOvf.cls}`}>
          {/* F-140: Schließen ganz links */}
          <button
            data-ovf-keep=""
            type="button"
            className={closeLocked ? 'win__close is-off' : 'win__close'}
            aria-disabled={closeLocked || undefined}
            onClick={() => (closeLocked ? stageSay(STAGE_TEXT.lockedClose) : p.onClose())}
            title={closeLocked ? STAGE_TEXT.lockedClose : H.close}
            aria-label={H.close}
          >
            <Icon name="close" size={14} />
          </button>
          {!showsInsp && <>
          {/* A476 (Enrico 23.12. 05:34): Knopfleisten – was zusammengehört, liegt lückenlos in einer Leiste, rund sind nur die Enden.
              Blättern wie in Chrome (05:39): Zurück, Vor, Neu laden, Startseite; die Library steht für sich */}
          <div className="win__nav kbar" role="group" aria-label={H.barHistory}>
            {/* F-135, NF-03: Nicht verfügbare Knöpfe bleiben erreichbar (aria-disabled) und sagen beim Klick, warum. */}
            <button
              type="button"
              className={backOk ? undefined : 'is-off'}
              aria-disabled={!backOk}
              onClick={goBack}
              title={backOk ? H.back : H.backNone}
              aria-label={H.back}
            >
              <Icon name="arrowLeft" size={14} />
            </button>
            <button
              type="button"
              className={fwdOk ? undefined : 'is-off'}
              aria-disabled={!fwdOk}
              onClick={goForward}
              title={fwdOk ? H.fwd : H.fwdNone}
              aria-label={H.fwd}
            >
              <Icon name="arrowRight" size={14} />
            </button>
            <button
              type="button"
              className={!url ? 'is-off' : spin ? 'is-spin' : undefined}
              aria-disabled={!url}
              onClick={() => {
                if (!url) return p.notify(H.reloadEmpty);
                reload();
              }}
              title={H.reload}
              aria-label={H.reload}
            >
              <span className="win__spin" aria-hidden="true"><Icon name="reload" size={14} /></span>
            </button>
            <button
              type="button"
              className={p.panel.home ? undefined : 'is-off'}
              aria-disabled={!p.panel.home}
              onClick={() => {
                if (!p.panel.home) return p.notify(H.homeNoneSay);
                // Schon auf der Startseite: frisch laden, damit sie wieder oben beginnt.
                if (url === p.panel.home && page) WP.loadPage(curKey, url);
                else if (url === p.panel.home) reload();
                else p.onHome();
              }}
              title={p.panel.home ? H.homeTitle(p.panel.home) : H.homeNone}
              aria-label={H.home}
            >
              <Icon name="home" size={14} />
            </button>
          </div>
          {/* F-20: Sammlung des Panels */}
          <button
            type="button"
            className={drawer?.kind === 'collection' ? 'win__coll win__coll--on' : 'win__coll'}
            onClick={() => setDrawer(drawer?.kind === 'collection' ? null : { kind: 'collection' })}
            title={H.libTitle(ownCount, TERMS.library)}
            aria-label={H.libLabel}
            aria-expanded={drawer?.kind === 'collection'}
          >
            {CollectionIcon}
          </button>
          {/* V309: bleibt auch bei Platzmangel als kurzes Feld sichtbar (klappt beim Hineinklicken über die Leiste auf) */}
          <form
            data-ovf-keep=""
            data-ovf-base="112"
            className="win__address"
            onSubmit={(e) => {
              e.preventDefault();
              // F-189: gewählter Vorschlag (Adresse, Source aus der Library, Web-Suche); sonst Adresse
              if (sugItems[sugSel]) pickSug(sugItems[sugSel]);
              else goTo(address);
              setSugOpen(false);
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <input
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setSugOpen(true);
                setSugSel(0);
              }}
              onFocus={(e) => e.target.select()}
              onBlur={() => setSugOpen(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (sugShown) return setSugOpen(false);
                  setAddress(seen ?? '');
                  e.currentTarget.blur();
                }
                if (sugShown && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                  e.preventDefault();
                  const n = sugItems.length;
                  setSugSel((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
                }
              }}
              placeholder={H.addressHint}
              aria-label={H.address}
              data-address=""
              spellCheck={false}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={sugShown}
              aria-controls={sugShown ? sugId : undefined}
              aria-activedescendant={sugShown ? `${sugId}-${sugSel}` : undefined}
            />
            {/* F-189: Vorschläge – Adresse, Sources aus der Library, zuletzt die Web-Suche */}
            {sugShown && (
              <ul className="addrsug" id={sugId} role="listbox" aria-label={WEB_TEXT.suggest} onMouseDown={(e) => e.preventDefault()}>
                {sugItems.map((it, i) => (
                  <li
                    key={i}
                    id={`${sugId}-${i}`}
                    role="option"
                    aria-selected={i === sugSel}
                    className={i === sugSel ? 'addrsug__item is-on' : 'addrsug__item'}
                    onMouseEnter={() => setSugSel(i)}
                    onClick={() => {
                      pickSug(it);
                      setSugOpen(false);
                    }}
                  >
                    <Icon name={it.kind === 'bm' ? 'source' : it.kind === 'web' ? 'search' : 'portal'} size={13} />
                    <span className="addrsug__title">{it.label}</span>
                    {it.kind === 'bm' && <span className="addrsug__where">{hostOf(it.url)}</span>}
                    {it.kind === 'web' && <span className="addrsug__where">{H.ownWindow}</span>}
                  </li>
                ))}
              </ul>
            )}
            {/* A489 (F-288 K4, F-289): Schlüssel, Person oder Karte – nur in der App und nur, solange die Seite ein passendes Feld zeigt */}
            {canFill && page?.fill && (
              <button
                type="button"
                className="win__star win__key"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => page.fill && fillIn(page.fill)}
                title={FILL[page.fill].title}
                aria-label={FILL[page.fill].label}
              >
                <Icon name={FILL[page.fill].icon} size={14} />
              </button>
            )}
            {/* F-14: Lesezeichen speichern – Stern in der Adresszeile wie im Browser */}
            {url && (
              <button
                type="button"
                className={saved ? 'win__star win__star--on' : 'win__star'}
                // A489 (Enrico 24.12. 08:40): Ohne das klappt die Adresszeile beim Drücken auf, der Stern springt unter der Maus weg
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editCurrent()}
                title={saved ? H.sourceEdit : H.sourceSave}
                aria-label={saved ? H.sourceEdit : H.sourceSave}
              >
                <Icon name={saved ? 'starOn' : 'star'} size={14} />
              </button>
            )}
          </form>
          </>}
          {/* Leiste „Ansicht“: in schmalen Portalen bleibt sie nur stehen, solange der Entwickler-Modus an ist (dann allein mit dessen Knopf) */}
          <div className="win__viewbar kbar" role="group" aria-label={H.barView} data-ovf-keep={p.panel.dev && !showsInsp ? '' : undefined}>
          {/* F-194: Zoom – Lupe immer sichtbar, zeigt den Wert, wenn er nicht 100 % ist */}
          {!showsInsp && p.onZoom && (
            <button
              type="button"
              ref={zoomBtn}
              className={zoomNow !== ZOOM_DEFAULT || p.panel.fit ? 'win__zoombtn win__zoombtn--on' : 'win__zoombtn'}
              onClick={() => setZoomOpen((o) => (o === 'pin' ? null : 'pin'))}
              onPointerEnter={(e) => e.pointerType === 'mouse' && zoomHover(true)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && zoomHover(false)}
              title={p.panel.fit ? ZOOM_TEXT.btnFitTitle(zoomNow, pagePx ?? p.panel.fit) : ZOOM_TEXT.btnTitle(zoomNow)}
              aria-label={ZOOM_TEXT.btnLabel(zoomNow, pagePx)}
              aria-expanded={!!zoomOpen}
              aria-haspopup="true"
            >
              <Icon name="zoom" size={14} />
              {(zoomNow !== ZOOM_DEFAULT || p.panel.fit) && <span className="win__zoomval">{p.panel.fit ? '↔︎ ' : ''}{zoomNow} %</span>}
            </button>
          )}
          {/* F-15: Lineal – in der Kopfzeile nur im Entwickler-Modus (Leiste); sonst über ⋮ und die Suche (F-200 Stufe 2) */}
          {/* V54 (Wunsch Enrico): Entwickler-Modus direkt einschalten. A464 (Enrico 22.12. 12:02 „verschwindet der Button, mit dem man
              es wieder ausschalten könnte“): derselbe Knopf schaltet ihn aus und bleibt solange auch in schmalen Portalen sichtbar */}
          {!showsInsp && <button
            type="button"
            className="win__devbtn"
            data-ovf-keep={p.panel.dev ? '' : undefined}
            aria-pressed={!!p.panel.dev}
            onClick={(e) => {
              const btn = e.currentTarget;
              flushSync(() => p.dispatch({ type: 'devPanel', id: p.panel.id, color: lastDevColor() }));
              // A465: Aus verschwindet der Knopf in schmalen Portalen wieder in der Leiste – Fokus auf „☰“ statt ins Adressfeld,
              // wo ein zweites Enter die Seite neu geladen hätte
              if (p.panel.dev && (!btn.getClientRects().length || getComputedStyle(btn).visibility === 'hidden')) focusQuiet(btn.closest('.win__bar')?.querySelector<HTMLElement>('.ovf__knob') ?? null);
              if (p.panel.dev) flash({ text: DEV_TEXT.switched(p.panel.name, false) });
            }}
            title={p.panel.dev ? DEV_TEXT.endTitle : `${DEV_TEXT.btnTitle} ${DEV_TEXT.menuHint}`}
            aria-label={DEV_TEXT.btnLabel(p.panel.name)}
          >
            <Icon name="dev" size={14} />
          </button>}
          <button
            type="button"
            className="win__max"
            onClick={p.onToggleMaximize}
            title={p.maximized ? H.minimizeEsc : H.maximize}
            aria-label={p.maximized ? H.minimize : H.maximize}
          >
            <Icon name={p.maximized ? 'minimize' : 'maximize'} size={14} />
          </button>
          {!p.maximized && (
            <Menu icon={SizeIcon} label={H.sizeMenu}>
              {(close) => [
                ...SIZE_PRESETS.map((s) => (
                  <Item
                    key={s.key}
                    onClick={() => {
                      p.onSetSize(s.w, s.h);
                      close();
                    }}
                  >
                    {H.sizes[s.key]}
                  </Item>
                )),
                p.onSizeKeys && (
                  <Item
                    key="keys"
                    onClick={() => {
                      close();
                      p.onSizeKeys?.();
                    }}
                  >
                    {H.sizeKeys}
                  </Item>
                ),
              ]}
            </Menu>
          )}
          </div>
          <div
            data-ovf-keep=""
            data-ovf-base="96"
            className={p.onDragStart ? 'win__title win-drag' : 'win__title'}
            onPointerDown={(e) => {
              if (!editing && e.button === 0) p.onDragStart?.(e);
            }}
            onDoubleClick={() => startEdit('panel')}
            title={
              (areaName ? H.titleSlot(areaName, p.panel.name) : H.titlePortal(p.panel.name)) +
              (p.onDragStart ? H.titleDrag : H.titleRename)
            }
          >
            {/* V302 (allgemeine Regel): fester Griff vorn im Titel – auch wenn der Name schmal wird, bleibt etwas zum Greifen */}
            {p.onDragStart && !editing && (
              <span className="hold win__hold" aria-hidden="true">
                ⠿
              </span>
            )}
            {editing ? (
              <input
                ref={inputRef}
                className="win__name-input"
                title={DIALOG_TEXT.renameHint}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commit();
                  if (e.key === 'Escape') setEditing(null);
                }}
                aria-label={editing === 'area' ? H.nameSlot : H.namePortal}
              />
            ) : areaName ? (
              // F-128: im Stapel groß die Area, klein darunter das aktive Panel
              <>
                <span
                  className="win__area"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    startEdit('area');
                  }}
                >
                  {areaName}
                </span>
                <span className="win__name win__name--sub">{p.panel.name}</span>
              </>
            ) : (
              <span className="win__name">{p.panel.name}</span>
            )}
            {/* V209 (F-64 G6): ein Farbstreifen je Gruppe, Namen im Tooltip */}
            {!!p.groups?.list.some((g) => g.member) && (
              <span className="win__groups" title={GROUP_TEXT.marks(p.groups.list.filter((g) => g.member).map((g) => g.name))} aria-label={GROUP_TEXT.marks(p.groups.list.filter((g) => g.member).map((g) => g.name))} role="img">
                {p.groups.list.filter((g) => g.member).map((g) => (
                  <span key={g.id} className="win__group" style={{ background: g.color }} />
                ))}
              </span>
            )}
          </div>
          {/* F-206 Schritt 6 (V93, Q4): Notizen zu dieser Seite – Symbol + Zahl ab 1, Liste am Ort */}
          {seen &&
            (() => {
              const linked = NS.notesOfSource(p.ws, { url: seen });
              if (!linked.length) return null;
              const here = { url: seen, title: pageName };
              return (
                <Menu
                  className="win__notes"
                  label={NS.SOURCE_LINK_TEXT.notesTitle(linked.length)}
                  icon={
                    <>
                      <Icon name="note" size={14} />
                      <span className="win__notes-n">{linked.length}</span>
                    </>
                  }
                >
                  {(close) => (
                    <>
                      <MenuHead>{NS.SOURCE_LINK_TEXT.notes(linked.length)}</MenuHead>
                      {linked.slice(0, 12).map((n) => (
                        <Item key={n.id} icon="note" onClick={() => (close(), openNote(n.id))}>
                          {noteTitleOf(n) || H.untitled}
                        </Item>
                      ))}
                      <li className="menu__sep" role="separator" />
                      <Item icon="plus" onClick={() => (close(), noteForPage(here))}>
                        {NS.SOURCE_LINK_TEXT.newForPage.replace(/^\+ /, '')}
                      </Item>
                      {/* V312 (F-274): Notizblock „Recherche“ des Projekts (auch über „»“ erreichbar) */}
                      {(() => {
                        const rv = researchView(p.ws, scopeProject());
                        return rv ? (
                          <Item icon="note" title={RESEARCH_TEXT.openHint} onClick={() => (close(), openSheet(rv.id))}>
                            {RESEARCH_TEXT.open}
                          </Item>
                        ) : null;
                      })()}
                    </>
                  )}
                </Menu>
              );
            })()}
          {/* V311 (Enrico 13:29 an Prüfpunkt 4 „Mach erstmal einen Button fertig“): sichtbarer Knopf im Portal-Kopf – legt die Notiz
              zu dieser Seite an, egal wo der Fokus gerade steht (auch wenn die Seite selbst Alt/⌥+N schluckt). Bleibt immer sichtbar. */}
          {seen && (
            <button
              type="button"
              data-ovf-keep=""
              data-ovf-slimw="32"
              className="win__newnote"
              title={H.newNoteTitle}
              aria-label={H.newNote}
              onClick={() => noteForPage({ url: seen, title: pageName })}
            >
              <Icon name="note" size={14} />
              <span className="win__newnote-word">{H.newNoteWord}</span>
            </button>
          )}
          {/* F-207 (V97, M1/M7): Scheinwerfer – sichtbar, wenn dieser Slot die Main Stage ist, sonst bei Hover/Fokus */}
          {p.stage && (
            <button
              type="button"
              ref={stageBtn}
              className={['win__stagebtn', p.stage.on && 'is-on', p.stage.allDesks?.on && 'is-all', p.stage.rests && 'is-rest'].filter(Boolean).join(' ')}
              aria-pressed={p.stage.on}
              aria-expanded={p.stage.on ? stageOpen : undefined}
              aria-haspopup={p.stage.on ? 'dialog' : undefined}
              onClick={() => (p.stage?.rests ? stageSay(STAGE_TEXT.rests(p.stage.rests)) : p.stage?.on ? setStageOpen((o) => !o) : toggleStage())}
              title={`${p.stage.rests ? STAGE_TEXT.rests(p.stage.rests) : p.stage.on ? STAGE_TEXT.btnMenu(stageName) : STAGE_TEXT.btnOn(stageName)}${p.stage.fixed ? ` · ${STAGE_TEXT.fixedHint}` : ''}${p.stage.allDesks?.on ? ` · ${STAGE_TEXT.allOnHint(p.stage.from)}` : ''}\n${TERMS.mainStage}`}
              aria-label={p.stage.rests ? STAGE_TEXT.restsWord : p.stage.allDesks?.on ? STAGE_TEXT.allWord(p.stage.from) : STAGE_TEXT.word}
            >
              <Icon name="spotlight" size={14} />
              {/* M12: kleines Zusatzzeichen „alle Desks“ */}
              {p.stage.allDesks?.on && <span className="win__stageall" aria-hidden="true">{'\u29C9\uFE0E'}</span>}
              {/* V160 (Enrico 14:53): Bezeichnung immer lesbar – auch bevor der Slot Stage ist */}
              <span className="win__stageword">{p.stage.rests ? STAGE_TEXT.restsShort : p.stage.from ? STAGE_TEXT.fromShort(p.stage.from) : 'Stage'}</span>
            </button>
          )}
          {/* F-163: Kategorie nie nur als Farbe – Name steht dabei; Klick öffnet „Farben“ (NF-03) */}
          {p.category && (
            <button
              type="button"
              className="win__cat"
              title={CATEGORY_TEXT.badge(p.category.name)}
              aria-label={CATEGORY_TEXT.badge(p.category.name)}
              onClick={p.onCategory ?? p.onColors}
            >
              {p.category.color && <span className="win__cat-dot" aria-hidden="true" style={{ background: p.category.color }} />}
              {p.category.icon && <Icon name={p.category.icon} size={14} className="icon win__cat-icon" />}
              <span className="win__cat-name">{p.category.name}</span>
            </button>
          )}
          {/* Panel-Optionen (F-20); Sammlung, Verhalten und Szenarien kommen später dazu. */}
          <Menu icon={<Icon name="more" size={16} />} label={H.options} wrapClass="win__options">
            {(close) => {
              const run = (f: () => void) => () => {
                f();
                close();
              };
              return (
                <MenuPages>
                  {(page, go) =>
                    page === 'space' ? (
                      <SpacePage ws={p.ws} kind="panel" id={p.panel.id} what={p.panel.name} dispatch={p.dispatch} go={go} />
                    ) : page === 'link' ? (
                      // A508 (F-108): Häkchen wandert am Ort, das Menü bleibt offen (wie bei Space und Gruppen)
                      <>
                        <Item icon="back" back onClick={() => go('')}>{H.back}</Item>
                        <MenuHead>{LINK_TO_TEXT.head(p.panel.name)}</MenuHead>
                        <Item icon="portal" checked={!linksIn} onClick={() => setLink()}>{LINK_TO_TEXT.own}</Item>
                        {linkChoices(p.ws, p.panel.id).map((c) => (
                          <Item key={c.id} icon="send" checked={c.checked} onClick={() => setLink(c.id)}>{c.name}</Item>
                        ))}
                        <li className="menu__note" role="none">{!linkChoices(p.ws, p.panel.id).length ? LINK_TO_TEXT.none : WP.showsPages() ? LINK_TO_TEXT.noteApp : LINK_TO_TEXT.note}</li>
                      </>
                    ) : page === 'groups' && p.groups ? (
                      // V209 (F-64 G3): Gruppen dieses Portals – Häkchen je Gruppe, neue Gruppe, Verwaltung
                      <>
                        <Item icon="back" onClick={() => go('')}>{H.back}</Item>
                        <MenuHead>{GROUP_TEXT.head(p.panel.name)}</MenuHead>
                        {!p.groups.list.length && <li className="menu__note" role="none">{GROUP_TEXT.none}</li>}
                        {p.groups.list.map((g) => (
                          <Item key={g.id} icon="groups" checked={g.member} onClick={() => p.groups?.onToggle(g.id)}>
                            {g.name}
                          </Item>
                        ))}
                        <Item icon="plus" disabled={p.groups.full} title={p.groups.full ? GROUP_TEXT.full(9) : undefined} onClick={run(p.groups.onNew)}>
                          {GROUP_TEXT.add}
                        </Item>
                        {!!p.groups.list.length && <Item icon="settings" onClick={run(p.groups.onManage)}>{GROUP_TEXT.manage}</Item>}
                      </>
                    ) : /^(panel|area|tab):/.test(page) || page === 'tab' ? (
                      <DeskMoves page={page} root={page.split(':')[0]} back={page.startsWith('tab') ? '' : page.split(':')[0]} go={go} close={close} head={DESK_DRAG_TEXT.tabHead(tabLabel(tab, p.ws))} places={p.places?.(page.split(':')[0] as 'panel' | 'area' | 'tab') ?? []} />
                    ) : page ? (
                      // F-28: zweite Seite „Verschieben nach …“
                      <>
                        <Item icon="back" onClick={() => go('')}>{H.back}</Item>
                        <MenuHead>{page === 'area' ? H.moveHeadSlot(areaName || p.panel.name) : H.moveHead(p.panel.name)}</MenuHead>
                        <MoveList
                          targets={p.moveTargets(page === 'area')}
                          here={p.panel.win ?? ''}
                          windowName={(w) => [{ id: '', name: 'Main Desk' }, ...p.windows].find((x) => x.id === w)?.name ?? w}
                          onPick={(t) => run(() => p.onMove(t, page === 'area'))()}
                          onNewWindow={run(() => p.onToWindow(null, page === 'area'))}
                        />
                        {/* A485 (Z7): dieselben Stellen wie mit der Maus – Rand, Desk-Rand, tauschen */}
                        <li className="menu__sep" role="separator" />
                        {p.places?.(page as 'panel' | 'area').map((x) => (
                          <Item key={x.id || 'main'} icon="layouts" onClick={() => go(`${page}:${x.id}`)}>
                            {DESK_DRAG_TEXT.dockIn(x.name)}
                          </Item>
                        ))}
                      </>
                    ) : (
                <>
                  <Item icon="library" onClick={run(() => setDrawer({ kind: 'collection' }))}>Library ({ownCount})</Item>
                  {url && <Item icon={saved ? 'starOn' : 'star'} onClick={run(() => editCurrent())}>{saved ? H.sourceEdit : H.sourceSave}</Item>}
                  <li className="menu__sep" role="separator" />
                  {/* F-207 (V97, M1): Schalter im ⋮ – auch für Touch, wo der Scheinwerfer erst bei Fokus erscheint */}
                  {p.stage && (
                    <Item icon="spotlight" checked={p.stage.on} title={TERMS.mainStage} onClick={run(toggleStage)}>
                      {STAGE_TEXT.on}
                    </Item>
                  )}
                  {p.stage?.on && <Item icon="spotlight" onClick={run(() => setStageOpen(true))}>{STAGE_TEXT.menu}</Item>}
                  {/* V202 (M13): „Auf allen Desks“ auch im ⋮ */}
                  {p.stage?.on && p.stage.allDesks && (
                    <Item icon="spotlight" checked={p.stage.allDesks.on} title={TERMS.stageAllDesks} onClick={run(() => allStage(!p.stage?.allDesks?.on))}>
                      {STAGE_TEXT.allDesks}
                    </Item>
                  )}
                  <Item icon="newTab" onClick={run(addTab)}>{H.newTab}</Item>
                  <Item icon="stackOn" onClick={run(p.onAddHere)}>{H.stackLabel(p.panel.name)}</Item>
                  {p.onLink && <Item icon="send" hint={LINK_TO_TEXT.menuHint} onClick={() => go('link')}>{LINK_TO_TEXT.menu(linksIn?.name)}</Item>}
                  {/* F-27, F-28: Panel oder ganze Area auf eine andere Area, auch in ein anderes Fenster */}
                  <li className="menu__sep" role="separator" />
                  <Item icon="move" onClick={() => go('panel')}>{H.movePortal}</Item>
                  {p.stack && <Item icon="move" onClick={() => go('area')}>{H.moveSlot}</Item>}
                  {p.onDock && !tab.inspect && <Item icon="dock" title={p.dockRight ? PORTAL_DOCK_TEXT.toRightHint : TERMS.portalDock} onClick={run(p.onDock)}>{p.dockRight ? PORTAL_DOCK_TEXT.toRight : H.toDock}</Item>}
                  {p.onUndock && !tab.inspect && <Item icon="dock" title={PORTAL_DOCK_TEXT.fetchHint} onClick={run(p.onUndock)}>{PORTAL_DOCK_TEXT.fetch}</Item>}
                  {p.places && !tab.inspect && <Item icon="move" onClick={() => go('tab')}>{DESK_DRAG_TEXT.tabMove}</Item>}
                  {p.stack &&
                    (() => {
                      const own = p.moveTargets(false).find((t) => t.win === (p.panel.win ?? '') && t.area === NEW_AREA);
                      return (
                        <Item
                          icon="detach"
                          disabled={!own || own.disabled}
                          title={!own || own.disabled ? H.noFreeSlot : undefined}
                          onClick={run(() => own && p.onMove(own, false))}
                        >
                          {H.detach}{!own || own.disabled ? H.noRoom : ''}
                        </Item>
                      );
                    })()}
                  {/* F-158: ganzen Slot als Datei */}
                  {p.onExportSlot && <Item icon="transfer" title={SLOT_FILE_TEXT.saveTitle} onClick={run(p.onExportSlot)}>{SLOT_FILE_TEXT.save}</Item>}
                  {/* V265 (F-116 FS1): eigener Space des Portals */}
                  {p.ws.spheres.length > 0 && <SpaceItem ws={p.ws} kind="panel" id={p.panel.id} go={go} />}
                  {/* V209 (F-64): Gruppen */}
                  {p.groups && (
                    <Item icon="groups" hint={GROUP_TEXT.menuHint} onClick={() => go('groups')}>
                      {GROUP_TEXT.menu}
                    </Item>
                  )}
                  <li className="menu__sep" role="separator" />
                  {/* F-200: Entwickler-Modus je Portal */}
                  <Item icon="dev" checked={!!p.panel.dev} hint={DEV_TEXT.menuHint} onClick={run(() => p.dispatch({ type: 'devPanel', id: p.panel.id, color: lastDevColor() }))}>
                    {DEV_TEXT.on}
                  </Item>
                  <Item icon="ruler" onClick={run(() => p.dispatch({ type: 'rulerPanel', id: p.panel.id }))}>
                    {rulerShown(p.ws, p.panel) ? H.rulerHide : H.rulerShow}
                  </Item>
                  {p.onZoom && (
                    // F-194: Zoom – Menü bleibt offen, damit man mehrmals klicken kann
                    <li className="menu__zoom" role="group" aria-label={ZOOM_TEXT.label}>
                      <Icon name="zoom" className="icon menu__icon" />
                      <span className="menu__zoom-label" aria-hidden="true">{ZOOM_TEXT.label}</span>
                      <button type="button" role="menuitem" aria-label={ZOOM_TEXT.out} title={ZOOM_TEXT.outTitle} disabled={zoomNow <= ZOOM_STEPS[0]} onClick={() => p.onZoom?.(zoomStep(zoomNow, -1))}>
                        −
                      </button>
                      <button type="button" role="menuitem" className="menu__zoom-value" title={ZOOM_TEXT.resetTitle(zoomNow)} aria-label={ZOOM_TEXT.resetTitle(zoomNow)} onClick={() => p.onZoom?.(ZOOM_DEFAULT)}>
                        {ZOOM_TEXT.menuValue(zoomNow)}
                      </button>
                      <button type="button" role="menuitem" aria-label={ZOOM_TEXT.in} title={ZOOM_TEXT.inTitle} disabled={zoomNow >= ZOOM_STEPS[ZOOM_STEPS.length - 1]} onClick={() => p.onZoom?.(zoomStep(zoomNow, 1))}>
                        +
                      </button>
                    </li>
                  )}
                  {url && (
                    // F-19 (V198): Automatisch neu laden – wie Zoom: − Wert +, das Menü bleibt offen
                    <li className="menu__zoom" role="group" aria-label={RELOAD_TEXT.group}>
                      <Icon name="reload" className="icon menu__icon" />
                      <span className="menu__zoom-label" aria-hidden="true">{RELOAD_TEXT.label}</span>
                      <button type="button" role="menuitem" aria-label={RELOAD_TEXT.less} title={RELOAD_TEXT.less} disabled={!reloadMin} onClick={() => setReloadMin(reloadStep(reloadMin, -1))}>
                        −
                      </button>
                      <button type="button" role="menuitem" className="menu__zoom-value" title={RELOAD_TEXT.valueTitle(reloadMin)} aria-label={`${RELOAD_TEXT.group}: ${RELOAD_TEXT.value(reloadMin)}. ${RELOAD_TEXT.valueTitle(reloadMin)}`} onClick={() => reloadMin && setReloadMin(0)}>
                        {RELOAD_TEXT.value(reloadMin)}
                      </button>
                      <button type="button" role="menuitem" aria-label={RELOAD_TEXT.more} title={RELOAD_TEXT.more} disabled={reloadMin >= 60} onClick={() => setReloadMin(reloadStep(reloadMin, 1))}>
                        +
                      </button>
                    </li>
                  )}
                  {p.onKeep && (
                    <Item icon="pause" checked={!!p.panel.keep} title={PAUSE_TEXT.keepTitle} onClick={run(p.onKeep)}>
                      {PAUSE_TEXT.keepMenu}
                    </Item>
                  )}
                  {p.onKeepTab && p.panel.tabs.length > 1 && (
                    <Item icon="pause" checked={!!tab.keep || !!p.panel.keep} disabled={!!p.panel.keep} title={PAUSE_TEXT.keepTabTitle} onClick={run(() => p.onKeepTab?.())}>
                      {PAUSE_TEXT.keepTabMenu}
                    </Item>
                  )}
                  {p.onPauseNow && url && !p.asleep && (
                    <Item icon="pause" disabled={!!p.panel.keep || !!tab.keep} title={p.panel.keep || tab.keep ? PAUSE_TEXT.pauseNowKept : PAUSE_TEXT.pauseNowTitle} onClick={run(p.onPauseNow)}>
                      {PAUSE_TEXT.pauseNow}
                    </Item>
                  )}
                  <Item icon="rename" onClick={run(() => startEdit('panel'))}>{H.renamePortal}</Item>
                  {p.onColors && <Item icon="colors" onClick={run(p.onColors)}>{TINT_TEXT.menu}</Item>}
                  {p.stack && <Item icon="rename" onClick={run(() => startEdit('area'))}>{H.renameSlot}</Item>}
                  {!p.maximized && <Item icon="swap" onClick={run(p.onStartSwap)}>{H.swap}</Item>}
                  {!p.maximized && <Item icon="restore" onClick={run(p.onReset)}>{H.reset}</Item>}
                  <Item icon={p.maximized ? 'minimize' : 'maximize'} onClick={run(p.onToggleMaximize)}>{p.maximized ? H.minimizeEsc : H.maximize}</Item>
                  {url && (
                    <>
                      <li className="menu__sep" role="separator" />
                      <Item icon="home" onClick={run(() => {
                        // A479: Startseite wird die Seite, die zu sehen ist
                        if (seen && seen !== url) p.onNavigate(seen);
                        p.onSetHome();
                      })}>{H.setHome}</Item>
                      <Item icon="copy" onClick={run(() => void copyUrl())}>{H.copyUrl}</Item>
                      {/* A510 (F-16): Bild der Seite, nur in der Desktop-App */}
                      {web && <Item icon="image" title={WEB_PAGE_TEXT.pictureHint} disabled={noPicture} onClick={run(savePicture)}>{WEB_PAGE_TEXT.picture}</Item>}
                      {canFill && (WP.hasApple() ? (['passwort', 'kontakt', 'karte'] as const) : (['kontakt'] as const)).map((k) => <Item key={k} icon={FILL[k].icon} onClick={run(() => fillIn(k))}>{FILL[k].label}</Item>)}
                      {canFill && WP.hasApple() && <Item icon="key" title={WEB_PAGE_TEXT.passwordsHint} onClick={run(() => void WP.openPasswords().then((ok) => ok || p.notify(WEB_PAGE_TEXT.passwordsFailed)))}>{WEB_PAGE_TEXT.passwords}</Item>}
                      {WP.showsPages() ? (
                        <Item icon="external" onClick={run(() => WP.openInBrowser(seen ?? url))}>{WEB_PAGE_TEXT.browser}</Item>
                      ) : (
                        <>
                          <Item icon="external" onClick={run(() => openOutside(url, 'tab'))}>{H.openTab}</Item>
                          <Item icon="newWindow" onClick={run(() => openOutside(url, 'window'))}>{H.openWindow}</Item>
                        </>
                      )}
                      {p.isBlocked(url) ? (
                        <Item icon="show" onClick={run(() => p.onEmbed(url, true))}>{H.showHere(hostOf(url))}</Item>
                      ) : WP.showsPages() ? null : (
                        <Item icon="blocked" onClick={run(() => p.onEmbed(url, false))}>{H.blockHost(hostOf(url))}</Item>
                      )}
                    </>
                  )}
                  {/* F-221 (FB4): Feedback am Ort */}
                  <Item icon="feedback" title={FEEDBACK_TEXT.menuHint} onClick={() => (askFeedback(), close())}>{FEEDBACK_TEXT.menuItem}</Item>
                </>
                    )
                  }
                </MenuPages>
              );
            }}
          </Menu>
          {barOvf.knob}
          {/* F-09, F-140: Stapeln ganz rechts */}
          <button
            type="button"
            className="win__stack-add"
            onClick={p.onAddHere}
            title={`${H.stackTitle(p.panel.name)}${p.fx ? ` – ${p.fx.panel.text}` : ''}`}
            aria-label={`${H.stackLabel(p.panel.name)}${p.fx ? `, ${p.fx.panel.text}` : ''}`}
          >
            <StackAddIcon color={p.fx?.panel.color} />
          </button>
        </header>
        {/* F-207 (V97, M7): Lichtkegel oben am Portal in Akzentfarbe; das Wort für Bildschirmleser trägt der Knopf */}
        {p.stage?.on && <span className="win__cone" aria-hidden="true" />}
        {p.stage?.on && stageOpen && (
          <StagePanel
            name={stageName}
            fixed={p.stage.fixed}
            minW={p.stage.minW}
            minH={p.stage.minH}
            now={slotPx()}
            onEdit={p.stage.onEdit}
            all={p.stage.allDesks && { on: p.stage.allDesks.on, insides: p.stage.allDesks.insides, from: p.stage.from }}
            onAll={allStage}
            onFetch={p.stage.onFetch && (() => { const at = stageBtn.current; setStageOpen(false); p.stage?.onFetch?.(at); })}
            onOff={() => {
              setStageOpen(false);
              toggleStage();
              stageBtn.current?.focus({ preventScroll: true });
            }}
            onClose={(back) => {
              setStageOpen(false);
              if (back) stageBtn.current?.focus({ preventScroll: true });
            }}
            anchor={stageBtn}
          />
        )}
        {/* F-207 (V97): Meldung am Ort, direkt unter dem Scheinwerfer */}
        {stageNote && (
          <div className="win__stagenote" role="status">
            <Icon name="spotlight" size={14} />
            <span>{stageNote.text}</span>
            {stageNote.canUndo !== false && <button
              type="button"
              className="audio__undo"
              onClick={() => {
                stageT.stop();
                stageNote.undo();
                setStageNote(null);
                stageBtn.current?.focus({ preventScroll: true });
              }}
            >
              {STAGE_TEXT.undo}
            </button>}
          </div>
        )}
        {p.panel.dev && dv && (
          <DevBar
            view={p.panel.devView}
            page={dv.page}
            url={url && /^https?:/i.test(url) ? url : undefined}
            hasPage={!!url}
            ruler={rulerShown(p.ws, p.panel)}
            theme={lookOf(p.ws, p.panel.win ?? '').theme}
            onView={(change) => {
              p.dispatch({ type: 'devView', id: p.panel.id, ...change });
              // Wunsch Enrico (V53): Gerät gewählt oder gedreht → Slot wächst auf das Seitenverhältnis des Geräts
              if (change.scale !== undefined || change.color !== undefined || p.maximized) return;
              const cur = p.panel.devView ?? {};
              const next = change.device === null ? undefined : devSizeOf({ device: change.device ?? cur.device, turned: change.device !== undefined ? false : (change.turned ?? cur.turned) });
              const sec = body.current?.closest('section');
              const desk = sec?.closest('main');
              if (!next || !sec || !desk || !body.current) return;
              const d = desk.getBoundingClientRect();
              const r = sec.getBoundingClientRect();
              const b = body.current.getBoundingClientRect();
              const dx = r.width - b.width;
              const dy = r.height - b.height;
              const fit = Math.min(1, (d.width - dx) / next.w, (d.height - dy) / next.h);
              if (fit <= 0 || !d.width || !d.height) return;
              p.onSetSize(Math.min(1, (next.w * fit + dx) / d.width), Math.min(1, (next.h * fit + dy) / d.height));
            }}
            onRuler={() => p.dispatch({ type: 'rulerPanel', id: p.panel.id })}
            inspect={!!p.panel.devView?.inspect}
            onInspect={p.inspect?.onToggle}
          />
        )}
        {/* F-21, F-22: Tabs unter der Kopfleiste (die Kopfleiste bleibt der Griff zum Verschieben), Ampel an der unteren Kante (F-26) */}
        <div
          ref={tabsRef}
          className={['tabs', p.stack && 'tabs--stacked', tabsOver && 'tabs--drop'].filter(Boolean).join(' ') + tabsOvf.cls}
          role="tablist"
          aria-label={H.tabs}
          style={{ '--tabload': tabColor(tabCount) } as CSSProperties}
          title={tabsOver ? WEB_TEXT.tabbar : undefined}
          // F-189: Link von außen auf die Tab-Leiste = neuer Tab
          onDragOver={(e) => {
            if (dragTab.current || !p.onOpenNewTab || !hasLink(e) || dropTaken(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            setTabsOver(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as globalThis.Node | null)) setTabsOver(false);
          }}
          onDrop={(e) => {
            if (dragTab.current || !p.onOpenNewTab || dropTaken(e)) return;
            const link = linkFromDrop(e.dataTransfer);
            setTabsOver(false);
            if (!link) return;
            e.preventDefault();
            e.stopPropagation();
            p.onOpenNewTab(link);
          }}
        >
          {p.panel.tabs.map((t, i) => (
            <div
              key={t.id}
              // F-68 (V200): Equalizer auch für Tabs (F-21) – jeder Tab in der Ampelfarbe seiner Nummer, weich zum nächsten
              style={{ '--eq': tabColor(i + 1), '--eq-next': tabColor(Math.min(i + 2, p.panel.tabs.length)) } as CSSProperties}
              role="tab"
              aria-selected={t.id === tab.id}
              // F-23: nur der sichtbare Tab liegt in der Tab-Reihenfolge; Pfeile wechseln (Muster „Tabs“ der WAI-ARIA)
              tabIndex={t.id === tab.id ? 0 : -1}
              onKeyDown={(e) => {
                const n = p.panel.tabs.length;
                const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
                if (to < 0 || e.target !== e.currentTarget) return;
                e.preventDefault();
                const el = e.currentTarget.parentElement;
                p.onSelectTab(p.panel.tabs[to].id);
                window.setTimeout(() => focusShown(el?.querySelectorAll<HTMLElement>('[role="tab"]')[to]));
              }}
              className={['tab', t.id === tab.id && 'tab--on', isPaused(t) && 'tab--paused'].filter(Boolean).join(' ')}
              aria-description={isPaused(t) ? PAUSE_TEXT.paused : (t.keep || p.keptBySource?.(t.url)) && !p.panel.keep ? PAUSE_TEXT.tabKept : undefined}
              draggable
              onPointerDown={(e) => {
                tabPointer.current = e.pointerType;
                if (e.button === 0 && e.pointerType !== 'touch' && !(e.target as HTMLElement).closest('button')) p.onTabDrag?.(e, t.id);
              }}
              onDragStart={(e) => {
                if (p.onTabDrag && tabPointer.current !== 'touch') return e.preventDefault();
                dragTab.current = t.id;
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', t.url ?? '');
                if (t.url) setDragUrl(e.dataTransfer, t.url, NS.sourceForUrl(p.ws, t.url)?.title || NS.pageTitle(t.url));
              }}
              onDragOver={(e) => dragTab.current && e.preventDefault()}
              onDrop={(e) => dropTab(e, i)}
              onClick={() => p.onSelectTab(t.id)}
              title={`${t.url ? tipUrl(t.url) : tabLabel(t, p.ws)}${isPaused(t) ? ` · ${PAUSE_TEXT.paused}` : (t.keep || p.keptBySource?.(t.url)) && !p.panel.keep ? ` · ${PAUSE_TEXT.tabKept}` : ''}${t.id === tab.id && reloadMin ? ` · ${RELOAD_TEXT.badge(reloadMin)}` : ''}${linksIn ? ` · ${LINK_TO_TEXT.badge(linksIn.name)}` : ''}`}
            >
              <span className="tab__label">{(WP.isPage(t.url) && WP.pageState(frameKey(t))?.title) || tabLabel(t, p.ws)}</span>
              {/* F-201/F-202: Pause-Zeichen vor dem × – Zustand auf einen Blick, Klick öffnet das Pause-Menü */}
              {t.url && !p.isBlocked(t.url) && (() => {
                const src = p.sourceOf?.(t.url);
                const kept = !!p.panel.keep || !!t.keep || !!src?.keep;
                const sleeping = !kept && isPaused(t);
                const state = kept ? PAUSE_TEXT.tabKept : sleeping ? PAUSE_TEXT.paused : PAUSE_TEXT.stateNormal;
                return (
                  <span className="tab__pause" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
                    <Menu
                      className={`tab__keep${kept ? ' is-on' : sleeping ? ' is-asleep' : ''}`}
                      icon={<Icon name={kept ? 'keep' : 'pause'} size={13} />}
                      label={PAUSE_TEXT.tabMenu(tabLabel(t, p.ws), state)}
                    >
                      {(close) => {
                        const run = (f: () => void) => () => {
                          f();
                          close();
                        };
                        return (
                          <>
                            <MenuHead>{PAUSE_TEXT.tabMenu(tabLabel(t, p.ws), state)}</MenuHead>
                            {p.onKeepTab && (
                              <Item icon="keep" checked={!!t.keep || !!p.panel.keep} disabled={!!p.panel.keep} title={PAUSE_TEXT.keepTabTitle} hint={p.panel.keep ? PAUSE_TEXT.hintTabByPortal : PAUSE_TEXT.hintTab} onClick={run(() => p.onKeepTab?.(t.id))}>
                                {PAUSE_TEXT.keepTabMenu}
                              </Item>
                            )}
                            {p.onKeepSource && (
                              <Item icon="source" checked={!!src?.keep} disabled={!src} title={src ? PAUSE_TEXT.sourceKeepHint : PAUSE_TEXT.sourceNone} hint={src ? PAUSE_TEXT.hintSource : PAUSE_TEXT.hintSourceNone} onClick={run(() => src && p.onKeepSource?.(src.id, !src.keep))}>
                                {src ? PAUSE_TEXT.sourceKeepMenu : PAUSE_TEXT.sourceKeepMenuNone}
                              </Item>
                            )}
                            {p.onKeep && (
                              <Item icon="portal" checked={!!p.panel.keep} title={PAUSE_TEXT.keepTitle} hint={PAUSE_TEXT.hintPortal} onClick={run(p.onKeep)}>
                                {PAUSE_TEXT.keepPanelMenu}
                              </Item>
                            )}
                            {t.id === tab.id && p.onPauseNow && (
                              <Item icon="pause" disabled={kept} title={kept ? PAUSE_TEXT.pauseNowKept : PAUSE_TEXT.pauseNowTitle} hint={kept ? PAUSE_TEXT.hintPauseNowKept : PAUSE_TEXT.hintPauseNow} onClick={run(p.onPauseNow)}>
                                {PAUSE_TEXT.pauseNow}
                              </Item>
                            )}
                            {p.onPauseSettings && (
                              <Item icon="settings" hint={PAUSE_TEXT.hintSettings} onClick={run(p.onPauseSettings)}>
                                {PAUSE_TEXT.settingsMenu}
                              </Item>
                            )}
                          </>
                        );
                      }}
                    </Menu>
                  </span>
                );
              })()}
              <button
                type="button"
                className="tab__close"
                aria-label={H.tabClose(tabLabel(t, p.ws))}
                title={H.tabCloseTitle}
                onClick={(e) => {
                  e.stopPropagation();
                  const bar = e.currentTarget.closest('[role="tablist"]');
                  p.onCloseTab(t.id);
                  // V282 (F-267, Regel „Fokus geht nie verloren“): × an einem Portal-Tab ließ den Fokus auf die Seite fallen;
                  // jetzt bekommt der Tab an derselben Stelle (sonst der letzte) den Fokus – nur wenn ihn sonst niemand hat
                  window.setTimeout(() => {
                    const a = document.activeElement;
                    if (a && a !== document.body) return;
                    const tabs = bar?.isConnected ? bar.querySelectorAll<HTMLElement>('[role="tab"]') : undefined;
                    const to = tabs?.length ? tabs[Math.min(i, tabs.length - 1)] : undefined;
                    if (to) focusShown(to);
                  });
                }}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          ))}
          {tabsOvf.knob}
          <button
            type="button"
            data-ovf-keep=""
            className={`tabs__add${p.fx && tabCount < TAB_MAX ? ' has-fx' : ''}`}
            onClick={addTab}
            title={tabCount >= TAB_MAX ? H.tabMax(TAB_MAX) : `${H.newTab}${p.fx ? ` – ${p.fx.tab.text}` : ''}`}
            aria-label={`${H.newTab}${p.fx && tabCount < TAB_MAX ? `, ${p.fx.tab.text}` : ''}`}
            // V313: Ampelfarbe als Variable – auf hellen Flächen dunkelt CSS sie ab (Regel „Ampel als Schrift lesbar“)
            style={p.fx && tabCount < TAB_MAX ? ({ '--fx': p.fx.tab.color } as CSSProperties) : undefined}
            onDragOver={(e) => dragTab.current && e.preventDefault()}
            onDrop={(e) => dropTab(e, tabCount - 1)}
          >
            +
          </button>
        </div>
        {/* A491 (F-288): „Anmeldung speichern?“ am Ort, unter der Adresszeile dieses Portals */}
        {page?.save && <SaveBar page={curKey} ask={page.save} say={(t) => t && p.notify(t)} />}
        {/* F-67: Kopf- und Tab-Leiste gehen über die ganze Breite, die Stapel-Leiste beginnt darunter. */}
        <div className="win__row">
        <div className="win__main">
        {/* F-124: roter Schatten nach innen, wenn die Seite sich nicht einbetten lässt */}
        <div
          ref={body}
          className={['win__body', url && p.isBlocked(url) && 'win__body--blocked', linkOver && 'win__body--drop'].filter(Boolean).join(' ')}
          {...swipe}
          onDragOver={(e) => {
            if (!linkDrag(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            setLinkOver(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as globalThis.Node | null)) setLinkOver(false);
          }}
          onDrop={linkDrop}
        >
          {zoomOpen && p.onZoom && (
            <ZoomPanel
              zoom={zoomNow}
              name={p.panel.name}
              pinned={zoomOpen === 'pin'}
              onZoom={p.onZoom}
              fit={pagePx}
              onFit={p.onFit}
              onHover={zoomHover}
              onClose={(back) => {
                window.clearTimeout(zoomTimer.current);
                setZoomOpen(null);
                if (back) zoomBtn.current?.focus();
              }}
              anchor={zoomBtn}
            />
          )}
          {/* F-06: Tabs im Hintergrund bleiben eine Weile geladen (wie im Browser) und pausieren dann; sichtbar ist nur der aktive. */}
          {p.panel.tabs.map((t) =>
            t.url && !isSelf(t.url) && !p.isBlocked(t.url) && (t.id === tab.id ? !p.asleep : !p.awake || p.awake(t.id)) ? (
              // F-207 Stufe 2 (V202): Stage auf allen Desks – die Seite liegt in der festen Ablage und lädt beim Desk-Wechsel nicht neu
              p.keep ? (
                <KeptFrame
                  key={t.id}
                  id={`${p.panel.id}:${t.id}`}
                  gen={reloads[t.id] ?? 0}
                  onLoad={() => FH.loaded(frameKey(t))}
                  hidden={t.id !== tab.id}
                  style={frameStyle}
                  src={t.url}
                  web={WP.isPage(t.url) ? frameKey(t) : undefined}
                  onTab={pageLink}
                  title={`${p.panel.name} – ${tabLabel(t, p.ws)}`}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="fullscreen; picture-in-picture; encrypted-media; clipboard-write"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads"
                />
              ) : WP.isPage(t.url) ? (
                <WebPage key={frameKey(t)} id={frameKey(t)} url={t.url} label={`${p.panel.name} – ${tabLabel(t, p.ws)}`} hidden={t.id !== tab.id} style={frameStyle} onTab={pageLink} />
              ) : (
              <iframe
                key={`${t.id}#${t.url}#${reloads[t.id] ?? 0}`}
                onLoad={(e) => {
                  readPaper(e.currentTarget); // A474: Farbe der Seite hinter dem Rollbalken
                  FH.loaded(frameKey(t));
                }}
                className="win__frame"
                hidden={t.id !== tab.id}
                style={frameStyle}
                src={guestSafe(t.url)}
                // A473: Name ohne `title` – der Tooltip bliebe sonst über Reitern und Leiste stehen, solange die Maus in der Seite ist
                aria-label={`${p.panel.name} – ${tabLabel(t, p.ws)}`}
                // F-133: Nur die Domain von E-Source geht mit (Standard der Browser). Ohne sie
                // verweigern eingebettete Player wie YouTube den Dienst (Fehler 153).
                referrerPolicy="strict-origin-when-cross-origin"
                allow="fullscreen; picture-in-picture; encrypted-media; clipboard-write"
                allowFullScreen
                // Ohne allow-top-navigation: Die Seite darf E-Source nicht wegnavigieren.
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads"
              />
              )
            ) : null,
          )}
          {/* F-189: Link von außen über einer Seite – hier öffnen oder als neuer Tab */}
          {p.linkDrag && url && (
            <div className="linkpad" aria-hidden="true" title={WEB_TEXT.padTitle}>
              {padZone('here', WEB_TEXT.here)}
              {p.onOpenNewTab && padZone('tab', WEB_TEXT.newTab)}
            </div>
          )}
          {p.groups?.offWork ? (
            // V264 (F-116 FS3): Feierabend – Lage bleibt, Inhalt ruht; zurück zur Arbeit am Ort
            <div className="win__hidden" role="group" aria-label={p.groups.offWork.atWork ? AFTER_WORK_TEXT.privHidden : AFTER_WORK_TEXT.hidden}>
              <Icon name="hide" size={24} />
              <span className="win__paused-title">{p.groups.offWork.atWork ? AFTER_WORK_TEXT.privHidden : AFTER_WORK_TEXT.hidden}</span>
              <span className="win__paused-host">{(p.groups.offWork.atWork ? AFTER_WORK_TEXT.privWhy : AFTER_WORK_TEXT.hiddenWhy)(p.groups.offWork.space)}</span>
              <span className="win__hidden-btns">
                <button type="button" className="help__run" onClick={p.groups.offWork.onWork}>{p.groups.offWork.atWork ? AFTER_WORK_TEXT.toOff : AFTER_WORK_TEXT.backToWork}</button>
              </span>
            </div>
          ) : p.groups?.recede?.mode === 'hide' ? (
            // V209 (F-64 G5): ausgeblendet, weil eine andere Gruppe hervorgehoben ist – Lage bleibt, Inhalt ruht
            <div className="win__hidden" role="group" aria-label={GROUP_TEXT.hidden}>
              <Icon name="groups" size={24} />
              <span className="win__paused-title">{GROUP_TEXT.hidden}</span>
              <span className="win__paused-host">{GROUP_TEXT.hiddenWhy(p.groups.recede.group)}</span>
              <span className="win__hidden-btns">
                <button type="button" className="help__run" onClick={p.groups.onShowThis}>{GROUP_TEXT.showThis}</button>
                <button type="button" className="help__run" onClick={p.groups.onShowAll}>{GROUP_TEXT.showAll}</button>
              </span>
            </div>
          ) : isSelf(url) ? (
            <p className="win__placeholder win__placeholder--small">{H.self}</p>
          ) : url && p.isBlocked(url) ? (
            // F-43: Ersatzanzeige statt leerer grauer Fläche
            <div className="fallback">
              <p className="fallback__title">{H.blockedHead(hostOf(url))}</p>
              <p className="fallback__text">{WP.showsPages() ? WEB_PAGE_TEXT.outside : H.blockedText}</p>
              {/* F-123: Tab oder eigenes Fenster */}
              <span className="fallback__choice">
                <button type="button" className="fallback__open" onClick={() => openOutside(url, 'tab')}>
                  {WP.showsPages() ? WEB_PAGE_TEXT.browser : H.inTab}
                </button>
                {!WP.showsPages() && (
                  <button type="button" className="fallback__open" onClick={() => openOutside(url, 'window')}>
                    {H.inWindow}
                  </button>
                )}
              </span>
              {/* F-43 Rest: hier liegt sie nur im Weg – ab in den Launcher (Alt/⌥+Z holt den Tab zurück) */}
              <button type="button" className="fallback__open fallback__launch" onClick={() => p.onToLauncher(tab.id, url)} title={H.toLauncherTitle(TERMS.launcher)}>
                {LauncherIcon} {H.toLauncher}
              </button>
              <button type="button" className="fallback__try" onClick={() => p.onEmbed(url, true)}>
                {H.tryHere}
              </button>
            </div>
          ) : url && p.asleep ? (
            // F-06 Stufe 2: sichtbar, aber pausiert – ein Klick lädt die Seite neu
            <button type="button" className="win__paused" onClick={() => p.onUse?.(true)} title={PAUSE_TEXT.wakeTitle}>
              <Icon name="pause" size={28} />
              <span className="win__paused-title">{PAUSE_TEXT.asleep}</span>
              <span className="win__paused-host">{hostOf(url)}</span>
            </button>
          ) : !url && tab.note ? (
            // F-206: Notiz im Tab (nur Verweis; Inhalt liegt in der Library)
            <PortalNote ws={p.ws} dispatch={p.dispatch} tabId={tab.id} noteId={tab.note} onBack={leaveShown} />
          ) : !url && tab.view ? (
            // V160 (Entscheidung V159 „Portale“, P3/P8): Sheet bzw. Board aus einem Pad – Aussehen wie im Pad
            <PortalSheet ws={p.ws} dispatch={p.dispatch} tabId={tab.id} viewId={tab.view} onBack={leaveShown} say={p.notify} />
          ) : !url && tab.project ? (
            // V160 (P4/P5): Projekt mit Ansicht wie im Project Desk
            <PortalProject ws={p.ws} dispatch={p.dispatch} panelId={p.panel.id} tab={tab} onBack={leaveShown} say={p.notify} />
          ) : !url && tab.doc ? (
            // V193 (F-148 D1, Doc V188 W8): Dokument im Tab wie im Dokument-Fenster
            <PortalDoc ws={p.ws} dispatch={p.dispatch} tabId={tab.id} docId={tab.doc} onBack={leaveShown} say={p.notify} />
          ) : !url && tab.folder ? (
            // V347 (F-281, Doc V346): Weiterbildungsordner nur lesend – Baum oder Datei
            <PortalFolder ws={p.ws} dispatch={p.dispatch} panelId={p.panel.id} tabId={tab.id} path={tab.folder} onBack={leaveShown} />
          ) : showsInsp ? (
            // A467 (F-200): Untersuchen eines anderen Portals
            p.inspect?.node
          ) : !url ? (
            // V160 (Option B, P1–P8): leerer Tab zeigt statt anzulegen – ES-Zeichen frei oben, Leiste wie die Kopfleiste darunter
            <PortalPick
              ws={p.ws}
              dispatch={p.dispatch}
              panelId={p.panel.id}
              panelName={p.panel.name}
              tabId={tab.id}
              linkOver={linkOver}
              meta={p.share ? `${H.share(pct(p.share.w), pct(p.share.h))}${p.stack ? H.shareStack(p.stack.members.length) : ''}` : undefined}
              closeLocked={closeLocked}
              onAddress={() => {
                const el = document.querySelector<HTMLInputElement>(`main section[data-panel-id="${p.panel.id}"] .win__address input`);
                if (el && el.offsetParent !== null) el.focus();
                else p.notify(H.addressHidden);
              }}
              onGo={(t) => (looksLikeAddress(t) || !p.onSearch ? p.onNavigate(t) : p.onSearch(t))}
              onLibrary={() => setDrawer({ kind: 'collection' })}
              onStack={p.onAddHere}
              onClose={() => (closeLocked ? stageSay(STAGE_TEXT.lockedClose) : p.onClose())}
              say={p.notify}
            />
          ) : null}
          {devBox && <div className="devscreen" style={devBox} aria-hidden="true" />}
          {dv && p.panel.devView?.grid && (() => {
            // V199 (F-115): Raster über der Seite – im Gerät genau über dem Gerät, sonst über dem ganzen Seitenbereich
            const g = devGridStep(dv.scale);
            return (
              <div
                className="devgrid"
                aria-hidden="true"
                style={{ ...(devBox ?? { left: 0, top: 0, right: 0, bottom: 0 }), '--grid': `${g.px}px`, '--grid-major': `${g.px * 8}px` } as unknown as CSSProperties}
              />
            );
          })()}
          {rulerShown(p.ws, p.panel) && (
            <Ruler
              settings={p.ws.ruler}
              scale={dv ? dv.scale : zoomExact / 100}
              box={devBox}
              page={dv?.page}
              grid={!!dv && !!p.panel.devView?.grid}
              onStyle={(change) => p.dispatch({ type: 'rulerStyle', ...change })}
              onClose={() => p.dispatch({ type: 'rulerPanel', id: p.panel.id })}
            />
          )}
          {drawer?.kind === 'collection' && (
            <CollectionDrawer
              ws={p.ws}
              panelId={p.panel.id}
              panelName={p.panel.name}
              saved={!!saved}
              dispatch={p.dispatch}
              onOpen={(u) => {
                p.onOpenBookmark(u);
                setDrawer(null);
              }}
              onEdit={(b) => setDrawer({ kind: 'edit', bookmark: b, isNew: false, back: true })}
              onSaveCurrent={url ? () => editCurrent(true) : undefined}
              onShowFolder={(path) => {
                p.dispatch({ type: 'tabShow', id: p.panel.id, tab: tab.id, folder: path });
                setDrawer(null);
              }}
              onImport={
                p.onImportBookmarks
                  ? () => {
                      setDrawer(null);
                      p.onImportBookmarks?.();
                    }
                  : undefined
              }
              onClose={() => setDrawer(null)}
            />
          )}
          {drawer?.kind === 'edit' && (
            <BookmarkEditor
              key={drawer.bookmark.id}
              ws={p.ws}
              bookmark={drawer.bookmark}
              isNew={drawer.isNew}
              dispatch={p.dispatch}
              onDone={(text) => {
                if (text) p.notify(text);
                // Aus der Sammlung heraus bearbeitet: zurück dorthin.
                setDrawer(drawer.back ? { kind: 'collection' } : null);
              }}
              onEditOther={(o) => setDrawer({ kind: 'edit', bookmark: o, isNew: false, back: drawer.back })}
            />
          )}
          {/* F-114: Hinweis am Portal statt Dialog über der ganzen Fläche */}
          {p.hint && (
            <div className="win__alert" role="alert" onMouseDown={(e) => e.stopPropagation()}>
              <p>{p.hint}</p>
              <button type="button" ref={hintBtn} onClick={hintDone} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), hintDone())}>
                {H.gotIt}
              </button>
            </div>
          )}
        </div>
        </div>
        {/* V210/A467 (F-200): Untersuchen rechts neben der Seite im Portal */}
        {inspOn && !showsInsp && p.inspect?.node}
        {p.stack && <StackBar {...p.stack} />}
        </div>
    </section>
  );
}

/**
 * F-194: Mausrad über einem Element zoomt (hoch = größer). Nicht passiv, damit weder E-Sources (Stack
 * blättern) noch die Seite mitscrollt; Trackpads liefern viele kleine Schritte – darum gesammelt.
 */
function useWheelZoom(ref: { current: HTMLElement | null }, step: ((dir: 1 | -1) => void) | null) {
  const fn = useRef(step);
  fn.current = step;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let sum = 0;
    const wheel = (e: WheelEvent) => {
      if (!fn.current) return;
      e.preventDefault();
      e.stopPropagation();
      sum += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      if (Math.abs(sum) < 40) return;
      fn.current(sum < 0 ? 1 : -1);
      sum = 0;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });
}

/**
 * F-194: Zoom-Feld unter der Lupe. Öffnet beim Darüberfahren mit der Maus von selbst und schließt
 * beim Verlassen; per Klick, Tippen (Touch) oder Tastatur geöffnet bleibt es, bis man daneben klickt
 * oder Esc drückt (Fokus zurück auf die Lupe, NF-03). Senkrechter Regler (oben = größer): ziehen,
 * tippen, Mausrad oder Pfeiltasten; „+“ oben, „−“ unten, „100 %“ setzt zurück.
 */
function ZoomPanel({ zoom, name, pinned, onZoom, fit, onFit, onHover, onClose, anchor }: { zoom: number; name: string; pinned: boolean; onZoom: (z: number) => void; fit?: number; onFit?: (on: boolean) => void; onHover: (on: boolean) => void; onClose: (back: boolean) => void; anchor: { current: HTMLElement | null } }) {
  const box = useRef<HTMLDivElement>(null);
  const fitId = useId();
  const track = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ right: number; top: number }>({ right: 8, top: 6 });
  const n = ZOOM_STEPS.length;
  // mit „Breite halten“ ist der Zoom krumm (z. B. 73 %) – der Regler steht dann auf der nächsten Stufe
  const idx = Math.max(0, ZOOM_STEPS.indexOf(nearestStep(zoom) as (typeof ZOOM_STEPS)[number]));
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useWheelZoom(box, (dir) => onZoom(zoomStep(zoomRef.current, dir)));
  // unter die Lupe setzen (Feld liegt im Seitenbereich des Portals)
  useLayoutEffect(() => {
    const b = box.current, a = anchor.current, parent = box.current?.offsetParent as HTMLElement | null;
    if (!b || !a || !parent) return;
    const ar = a.getBoundingClientRect(), pr = parent.getBoundingClientRect();
    const want = pr.right - (ar.left + ar.width / 2) - b.offsetWidth / 2;
    // direkt unter die Lupe – auch über die Tab-Leiste hinweg
    setPos({ right: Math.max(8, Math.min(want, pr.width - b.offsetWidth - 8)), top: ar.bottom - pr.top + 4 });
  }, [anchor]);
  useEffect(() => {
    if (pinned) slider.current?.focus();
    const away = (e: globalThis.PointerEvent) => {
      const t = e.target as globalThis.Node;
      if (!box.current?.contains(t) && !anchor.current?.contains(t)) onClose(false);
    };
    const blur = () => window.setTimeout(() => WP.isSeat(document.activeElement) && onClose(false), 0);
    document.addEventListener('pointerdown', away, true);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      window.removeEventListener('blur', blur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);
  const fromY = (y: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return;
    const f = 1 - Math.min(1, Math.max(0, (y - r.top) / r.height));
    const i = Math.round(f * (n - 1));
    if (ZOOM_STEPS[i] !== zoomRef.current) onZoom(ZOOM_STEPS[i]);
  };
  const pct = (idx / (n - 1)) * 100;
  return (
    <div
      ref={box}
      className="zoompanel"
      style={{ right: pos.right, top: pos.top, maxHeight: `calc(100% - ${pos.top + 8}px)` }}
      role="group"
      aria-label={ZOOM_TEXT.panelLabel(name)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (e.defaultPrevented) return; // V274 (escLayer.ts): innen schon genommen
          e.preventDefault();
          e.stopPropagation();
          onClose(true);
        } else if (e.key === '+' || e.key === '-') {
          e.preventDefault();
          onZoom(zoomStep(zoom, e.key === '+' ? 1 : -1));
        }
      }}
    >
      <div className="zoompanel__mid">
        <div
          ref={slider}
          className="zoompanel__slider"
          role="slider"
          tabIndex={0}
          aria-label={ZOOM_TEXT.label}
          aria-orientation="vertical"
          aria-valuemin={ZOOM_STEPS[0]}
          aria-valuemax={ZOOM_STEPS[n - 1]}
          aria-valuenow={zoom}
          aria-valuetext={`${zoom} %`}
          onKeyDown={(e) => {
            const go = (i: number) => {
              e.preventDefault();
              e.stopPropagation();
              onZoom(ZOOM_STEPS[Math.max(0, Math.min(n - 1, i))]);
            };
            if (e.key === 'ArrowUp' || e.key === 'ArrowRight') go(idx + 1);
            else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') go(idx - 1);
            else if (e.key === 'PageUp') go(idx + 2);
            else if (e.key === 'PageDown') go(idx - 2);
            else if (e.key === 'Home') go(0);
            else if (e.key === 'End') go(n - 1);
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            fromY(e.clientY);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromY(e.clientY)}
        >
          <div ref={track} className="zoompanel__track">
            <div className="zoompanel__fill" style={{ height: `${pct}%` }} />
            <div className="zoompanel__mark" style={{ bottom: `${(ZOOM_STEPS.indexOf(ZOOM_DEFAULT) / (n - 1)) * 100}%` }} />
            <div className="zoompanel__thumb" style={{ bottom: `${pct}%` }} />
          </div>
        </div>
        <div className="zoompanel__scale" aria-hidden="true">
          <span>{ZOOM_STEPS[n - 1]}</span>
          <span className="zoompanel__value">{zoom} %</span>
          <span>{ZOOM_STEPS[0]}</span>
        </div>
      </div>
      <div className="zoompanel__steps">
        <button type="button" className="zoompanel__step" onClick={() => onZoom(zoomStep(zoom, -1))} disabled={zoom <= ZOOM_STEPS[0]} aria-label={ZOOM_TEXT.out} title={ZOOM_TEXT.outTitle}>
        −
        </button>
        <button type="button" className="zoompanel__step" onClick={() => onZoom(zoomStep(zoom, 1))} disabled={zoom >= ZOOM_STEPS[n - 1]} aria-label={ZOOM_TEXT.in} title={ZOOM_TEXT.inTitle}>
        +
        </button>
      </div>
      <button type="button" className="zoompanel__reset" onClick={() => onZoom(ZOOM_DEFAULT)} disabled={zoom === ZOOM_DEFAULT} title={ZOOM_TEXT.resetTitle(zoom)}>
        100 %
      </button>
      {onFit && (
        <label className="zoompanel__fit" title={ZOOM_TEXT.fitTitle}>
          <input type="checkbox" checked={!!fit} onChange={(e) => onFit(e.target.checked)} aria-describedby={fitId} />
          {ZOOM_TEXT.fit}
        </label>
      )}
      {onFit && (
        <p id={fitId} className="zoompanel__hint">
          {fit ? ZOOM_TEXT.fitShows(fit) : ZOOM_TEXT.fitTitle.split(':')[0]}
        </p>
      )}
      <p className="zoompanel__hint">{ZOOM_TEXT.hint}</p>
    </div>
  );
}
