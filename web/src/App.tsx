import { panelsOfSet, planOpen, setOf } from './workspace/portalSets';
import * as PP from './workspace/portalPlace';
import { SlotAsk } from './components/SlotAsk';
import { NAMED_TEXT, PORTAL_DOCK_TEXT, SLOT_ASK_TEXT } from './workspace/terms';
import { linkTarget } from './workspace/linkTo';
import { LINK_TO_TEXT } from './workspace/terms';
import { isSeat, keepsDetails, keepsPasswords, showsPages, signOutPages, whenBarred, whenDetails } from './workspace/webPage';
import { PasswordsDialog } from './components/Passwords';
import { MyDetailsDialog } from './components/MyDetails';
import { DETAILS_TEXT, PASSWORD_TEXT } from './workspace/terms';
import { desktopOutdated, desktopVersion, onWindows } from './workspace/desktop';
import { SAMPLES, hasSample, shownSamples } from './workspace/samples';
import { createPortal, flushSync } from 'react-dom';
import * as AW from './workspace/afterWork';
import { dayText } from './workspace/dayText';
import { AFTER_WORK_TEXT, CASE_SET_TEXT, CASE_TIME_TEXT } from './workspace/terms';
import { uiLocale } from './workspace/lang';
import { FreeMark } from './components/FreeMark';
import { refreshSample } from './workspace/sampleRefresh';
import { liveLocked, liveStale } from './workspace/liveProject';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ZOOM_DEFAULT, fitFor, fitStart, frameWidth, nearestStep, shownZoom, zoomOf, zoomStep } from './workspace/zoom';
import * as NS from './workspace/noteSources';
import * as RCH from './workspace/research';
import { focusWeekOf } from './components/FocusCockpit';
import { NOTE_FOR_PAGE_EVENT, OPEN_NOTE_EVENT, OPEN_SHEET_EVENT, OPEN_SOURCE_EVENT, noteForPage, type OpenSourceDetail } from './components/SourceChips';
import './App.css';
import { usePause } from './workspace/usePause';
import { PAUSE_CHOICES, SHOWN_CHOICES, keepTabOf, keptBySource, keptSources, pauseMinutes, shownMinutes, tabKey } from './workspace/pause';
import { Item, Menu, MenuHead, MenuPages, PanelFrame, SpaceMenu } from './components/PanelFrame';
import { TemplatePick } from './components/BoardTemplates';
import { OpacitySlider, Pad as PadView, type Edge as PadEdge, type PadSide } from './components/Pad';
import * as NT from './workspace/noteTree';
import * as St from './workspace/stage';
import { clampX, clipAt, deskOver, roomFor, scrolled, seenAt, stepX } from './workspace/deskScroll';
import * as Grp from './workspace/groups';
import { GroupMode } from './components/PortalGroups';
import * as SF from './workspace/stageFetch';
import { activeNotesLayout } from './workspace/notesLayouts';
import * as NL from './workspace/notesLayouts';
import * as TS from './workspace/taskStage';
import { StagePick, TaskStageView } from './components/TaskStage';
import { type PadUndo } from './workspace/pads';
import { PAD_SHEETS_MAX } from './workspace/noteObjects';
import { type PlanPreview, SitePlan } from './components/SitePlan';
import { type PlanPick, type PlanSide, type PlanTile, pickName, pickRect } from './workspace/sitePlan';
import { useF6 } from './components/useF6';
import { DOCK_TAB_W, PAD_MIN, PAD_START, clampDockW, deskPadsOn, dockOf, dockedOn, padMinW, padTitle, type PadArea, sheetTitle, padsOn, padsShow, placeOf, zonePlace } from './workspace/pads';
import {
  type Lines,
  type Orientation,
  type ScreenClassId,
  SCREEN_CLASSES,
  allowsTwoLines,
  detectScreen,
  linesKey,
  screenClass,
  slotSize,
} from './workspace/screen';
import * as T from './workspace/tree';
import type { Bookmark, PanelMeta, Slot } from './workspace/types';
import { loadSyncMeta, mayStore, saveSyncMeta, storeImported, takePruefNew } from './workspace/storage';
import { PRUEFLISTE_VIEW } from './workspace/pruefliste';
import { backupDue } from './workspace/backupDue';
import { fullBackupFile, looksLikeBackup, openFullBackup } from './workspace/fullBackup';
import { backUpNow, canDaily, showBackups, useDaily, watchDaily, worthSaving } from './workspace/dailyBackup';
import { FILE_NAME, deviceLabel, needsConfirm, readTransferFile, toTransferFile, transferFileName } from './workspace/transfer';
import { type Selection, mergeParts } from './workspace/transferParts';
import { TransferPick } from './components/TransferPick';
import { type Action, padOpenResult, useWorkspace } from './workspace/useWorkspace';
import type { Workspace } from './workspace/types';
import { type SearchHit, NO_CATEGORY, addSamples, bookmarkOf, openBookmark, openElsewhere, originOf, sameUrl, sameUrlKey } from './workspace/bookmarks';
import { Launcher, LauncherIcon } from './components/Launcher';
import { InspectFloat, useFloatRect } from './components/InspectFloat';
import { InspectHost } from './components/InspectHost';
import { lastDevColor } from './workspace/dev';
import * as IP from './workspace/inspectPlace';
import { ZEN_FLOAT_EVENT, ZenFloat, ZenMenu } from './components/ZenFloat';
import { ZEN_URL, isZen, type ZenWindow, loadZen, saveZen } from './workspace/zenWindow';
import { type How, type LauncherState, HOW_IN, launcherCount, loadLauncher, openOutside, saveLauncher } from './workspace/launcher';
import { NewsBell } from './components/NewsBell';
import { loadFailed } from './workspace/loadGuard';
import { Search } from './components/Search';
import { Tooltips, focusQuiet } from './components/Tooltip';
import { FocusMeter, Overview } from './components/Overview';
import { arrangeText, colorWord, effectOf, focusOf, placeText, pointsText, radarOf, ruleOf } from './workspace/focus';
import { snapColors, snapDesign } from './workspace/reset';
import { loadRecent, newestSources, recentLists, recentSources, saveRecent, touch } from './workspace/recent';
import { edgeFor, sizeCmdOf, sizeStep } from './workspace/sizing';
import { contrastWarning, hasOwnLook, lookOf, pickLook, THEMES, resolveTheme, accentInk, accentVars, signalVars, cssHex, type InkBase } from './workspace/look';
import { MAIN_NAME, collectedDesks, deskGone, deskRing, deskSaid, nextWindowName, stepDesk, windowList, windowName, windowUrl, winFromSearch } from './workspace/windows';
import { deskHit, dockAt, dropOnDesk } from './workspace/deskDrag';
import { type PadDrop, type PadDropUndo, type PadSpotAt, dropPad, padSpot, placePad } from './workspace/padDrag';
import type { PadAim, PadLoaded } from './components/NotesCockpit';
import { type TabAt, blankPanel, blankTab, dropTab, tabIndex, tabRoom } from './workspace/tabDrag';
import { type MovePlace } from './components/DeskMoves';
import { linkSpot } from './workspace/linkSpot';
import { carryPages } from './workspace/webPage';
import type { DragWhat, Hit } from './workspace/deskDragTypes';
import { type DeskDragTarget, useDeskDrag } from './workspace/useDeskDrag';
import { DESK_DRAG_TEXT } from './workspace/terms';
import { openAppWindow, useOpenWindows, windowTarget } from './workspace/useWindows';
import { type MoveTarget, fetchPanels, moveTargets, setupOfWindow } from './workspace/move';
import { PROBE, PROBE_KIND } from './workspace/probe';
import { DemoBar } from './components/CrmView';
import { Praesentation } from './components/Praesentation';
import { DEMO, PRAES_START, fullUrl } from './workspace/demoMode';
import { greetClosed, greetOnStart, greetToday, localDay, markGreeted } from './workspace/greetDay';
import { Help } from './components/Help';
import { ShowMe } from './components/ShowMe';
import { Tour } from './components/Tour';
import { ProjectCockpit, shownProjectId } from './components/ProjectCockpit';
import { TaskDesk } from './components/TaskDesk';
import { DocDialog } from './components/DocView';
import { openWithHandles } from './components/docSave';
import * as Dc from './workspace/docs';
import { DOCX_MIME, XLSX_MIME, baseFrom, blankDocx, blankXlsx, freeName } from './workspace/blankDoc';
import { delDoc, getDoc, putDoc } from './workspace/docStore';
import { setDocText, textFrom } from './workspace/docText';
import { DOC_TEXT, LAUNCHER_TEXT, WEB_PAGE_TEXT, ZEN_TEXT, RESEARCH_TEXT, SOURCE_OPEN_TEXT } from './workspace/terms';
import { opensOutside, sourceAt } from './workspace/sourceOpen';
import { ProjectLogo } from './components/FieldMedia';
import { type DueTask, type TasksPatch, isTaskSheet, taskCardSheet } from './workspace/taskDesk';
import { CardWindow } from './components/SheetViews';
import { TASKS_TEXT } from './workspace/terms';
import { STEER_EVENT } from './components/ProjectSteer';
import { holdProjectLink, parseProjectLink, withoutProjectLink } from './workspace/projectLink';
import { type ProjectHit, targetOf } from './workspace/projectSearch';
import { DECISION_EVENT } from './components/ProjectDecisions';
import { DECISION_TEXT, DESK_PROJECT_TEXT, EXCHANGE_TEXT, LAYOUT_UNDO_TEXT, OVERFLOW_TEXT } from './workspace/terms';
import { focusShown, ovfReveal, useOverflow } from './components/Overflow';
import { WORKPAD_EVENT, WorkPad, openWorkPad, type WorkPadOpen } from './components/WorkPad';
import { SlotMachine } from './components/SlotMachine';
import { type Cleanup, type InviteWhy, type RedundantSlot, INVITE_KEY, INVITE_LATER, INVITE_PAUSE, dupCount, inviteWhy } from './workspace/jackpot';
import { TOUR_EVENT, type TourId, requestTour, setTourSeen, setToursAuto, tourAutoStart, tourRequestedAuto, toursAuto } from './workspace/tour';
import { Design } from './components/Design';
import { DOC_COLORS_EVENT, DocColors, shareDocColors } from './components/DocLook';
import { CONTENT_WIDTH_DEFAULT, CONTENT_WIDTH_KEY, contentVars, parseContentWidth, type ContentWidth } from './workspace/contentWidth';
import { WIDTH_TEXT } from './workspace/terms';
import { type HelpEntry, browserExportLine } from './workspace/help';
import type { ScreenSetup } from './workspace/screen';
import { ColorPicker } from './components/ColorPicker';
import { type PadLoadAt, isPadFile, loadPad, readPadFile } from './workspace/padFile';
import { wrongFile } from './workspace/fileKind';
import { readPart, withPics } from './workspace/filePics';
import { planLayoutLoad } from './workspace/loadLayoutFile';
import { type SlotLoaded, importSlot, isSlotFile, readSlotFile, slotFileName, slotToFile } from './workspace/slotFile';
import { type NoteHit, tabShowing, titleOf as noteTitleOf, viewById, viewsOf as noteViewsOf, idsIn as noteIdsIn, noteById as noteByIdOf, dayOf as dayOfLocal } from './workspace/notes';
import { NOTE_OPEN_EVENT } from './workspace/noteRefs';
import type { Note, NoteView, NoteViewKind, Pad as PadT, PadPlace } from './workspace/types';
import { activeTab, loadColor, STACK_WARN, toDock, NEW_AREA, STACK_MAX, TAB_MAX, newId, panelsIn, addPanel as addTo, overflowOf, areaIn, canAddArea, areaLabel, areaOf, slotNameId, describe, hostOf, panelUrl, setupFor, splitSelection, stackFull, tabLabel, tryPlace, viewOf, setPanelSize, resetPanel, addArea as addAreaTo, distribute as distributeIn } from './workspace/workspace';
import { DESK_MODE_TEXT, DOCK_TEXT, NOTES_LAYOUT_TEXT, TASK_LAYOUT_TEXT, TASK_STAGE_TEXT, NOTES_TREE_TEXT, NT_TEXT, PLAN_TEXT, sampleText, SAMPLE_REFRESH_TEXT, STAGE_TEXT, VIEW_TEXT, PHONE_PAD_TEXT, SOLO_PICK_TEXT } from './workspace/terms';
import { DESK_MODE_ORDER, type DeskMode, PHONE_MQ, isDeskMode, modeOf, loadModes, saveModes, startModes, withMode } from './workspace/deskMode';
import { GUEST_TEXT, INBOX_TEXT, INK_TEXT, CATEGORY_ICON_LABEL, CATEGORY_TEXT, DESK_GONE_TEXT, DESK_LAYOUT_TEXT, DESK_LOOK_TEXT, DEV_TEXT, DIALOG_TEXT, DISPLAY_TEXT, DROP_FILE_TEXT, FILE_KIND_TEXT, FULL_BACKUP_TEXT, GREET_TEXT, JACKPOT_TEXT, NOTE_TEXT, PAD_FILE_TEXT, PAD_TEXT, PAUSE_TEXT, GROUP_TEXT, INSPECT_TEXT, PAD_STAGE_TEXT, PICKER_TEXT, RULE_SET_TEXT, SEND_TEXT, SLOT_FILE_TEXT, TERMS, SYNC_TEXT, TINT_TEXT, TRANSFER_TEXT, TRANSFER_PICK_TEXT, WEB_TEXT, ZOOM_TEXT } from './workspace/terms';
import { ENGINES, engineOf, openBeside, searchUrl } from './workspace/websearch';
import { BOOKMARK_FILE, BOOKMARK_NAME, bookmarkFile, bookmarklet, sendBase } from './workspace/send';
import { browserOf, currentUa, modKey } from './workspace/browser';
import { useSendReceiver } from './workspace/useSend';
import { setCompact, setDockOpacity, setFavicons, setPadOpacity } from './workspace/display';
import { useDisplay } from './components/SiteIcon';
import { PortalDock } from './components/PortalDock';
import { takeTrim } from './workspace/limits';
import { categoryIcon, type IconName } from './workspace/icons';
import { clearDeskTints, deskTintCount, shownTint, slotTint } from './workspace/tint';
import { categoryOf, categoryPortals, categoryTint, suggestCategory } from './workspace/category';
import { ruleOn, tintRuleId } from './workspace/rules';
import { domainOf } from './workspace/sortHelp';
import { FIXED_TEXT, SOURCE_ACT_TEXT } from './workspace/terms';
import { libOps } from './workspace/libOps';

import { Colors } from './components/Colors';
import { Closed as ClosedDialog } from './components/Closed';
import type { LayoutOps } from './components/DeskLayouts';
import { type DeletedLayout, type LayoutContent, activeLayout, deleteLayout, findLayout, layoutsOf, resetToStandard, standardContent } from './workspace/deskLayouts';
import { type CaseCall, callCase } from './workspace/caseSets';
import { caseOfDesk, openCase } from './workspace/caseOpen';
import { type CaseGone, caseGone, lastCaseGone } from './workspace/caseReopen';
import { projectOfCase } from './workspace/projectCase';
import { freeDeskOf, loadFreeDesk, noteTurn, turnedHere } from './workspace/caseWheel';
import { CaseWheel } from './components/CaseWheel';
import { isCaseDesk } from './workspace/caseDeskId';
import { CASE_SEEN_KEY, answerOf, readSeen, suggestFit, writeSeen } from './workspace/caseTime';
import { CaseHint } from './components/CaseTime';
import { CasesDialog, caseOpened, caseSaid } from './components/Cases';
import { PORTAL_MIN_PX, setStandardRef } from './workspace/device';
import { FocusRule as FocusRuleDialog } from './components/FocusRule';
import { ImportBookmarks } from './components/ImportBookmarks';
import { SortHelp } from './components/SortHelp';
import { Greeting } from './components/Greeting';
import { FocusTimer, openFocusTimer, openTimerList, startFocusOn } from './components/FocusTimer';
import { ClockButton, toggleClock } from './components/TimeSheet';
import { DeskClock, openDeskClock } from './components/DeskClock';
import { ExplainMode, toggleExplain } from './components/ExplainMode';
import { UpdateNotice } from './components/UpdateNotice';
import { useUpdateCheck } from './workspace/useUpdate';
import { Avatar, ProfileDialog } from './components/Profile';
import { loadLast, profileOf, saveLast } from './workspace/profile';
import { welcomeText } from './workspace/welcome';
import { BOOKMARKS_FILE_NAME, type BrowserBookmark, bookmarkFileOf, looksLikeBookmarkFile, parseBookmarkFile } from './workspace/browserBookmarks';
import { closedOf, restoreClosed, restoredSaid } from './workspace/closed';
import { PORTAL_ALONE, nextTabOf, portalSaid, stepIn, tabAlone, tabSaid } from './workspace/cycle';
import { Icon } from './components/Icon';
import { ModeWheel } from './components/ModeWheel';
import { DeviceAway, DeviceHint, DeviceTag, deskAway } from './components/DeviceDesk';
import { fromFile } from './workspace/deviceMerge';
import { SyncDialog } from './components/Sync';
import { GuestBar, GuestFiles } from './components/Guest';
import { asGuest, guestUrl } from './workspace/guestMode';
import { type Anchor as FbAnchor, FEEDBACK_EVENT, FeedbackQuick, domPlace, mainView } from './components/FeedbackQuick';
import { ParkingLot } from './components/ParkingLot';
import { InkDialog } from './components/InkDialog';
import { INK_OPEN, type InkOpenDetail, openInk, sweepInk } from './workspace/inkStore';
import { inkRefs } from './workspace/ink';
import * as In from './workspace/inbox';
import * as Ww from './workspace/whereWas';
import { FeedbackCard } from './components/FeedbackCard';
import { setWheelSource } from './components/wheelPrefs';
import { setCalendar } from './workspace/calendar';
import { buildTime } from './workspace/update';
import { APP_VERSION, askEase as fbAskEase, envOf as fbEnvOf, newCount as fbNewCount } from './workspace/feedback';
import type { FeedbackEnv, FeedbackKind, FeedbackPlace } from './workspace/types';
import { restoreBackup, useGistState, useGistSync } from './workspace/useGistSync';
import { EXPLAIN_TEXT, FEEDBACK_TEXT, FOCUS_SHOW_TEXT, LOOK_TEXT, MENU_TEXT, NEW_TEXT, SETTINGS_TEXT, TOPBAR_TEXT, type NewPage, type SettingsPage } from './workspace/terms';
import { FLASH_EVENT, type FlashRequest, anchorFits, barSpot, flash, flash as flashOut, popupMs, setNoticeMs } from './workspace/flash';
import { noticeMs, switchOf } from './workspace/ruleSet';
import { isClaimed, runCheck, runOf } from './workspace/ruleRun';
import { KIT_TEXT, RADAR_TEXT, DESK_NAME_TEXT } from './workspace/terms';
import { APP_TEXT } from './workspace/terms';
import { sweepClips } from './workspace/audioStore';
import { sweepPics } from './workspace/imageStore';
import { audioRefs, imageRefs, isFinished, shownNote } from './workspace/notes';
import { boardChapters, chaptersOf, noteDocx, notesDocx, taskChapters } from './workspace/noteDocx';
import { theMatrix } from './workspace/sheets';
import * as Dp from './workspace/deskProject';
import { DeskProjectMenu, carryMsg } from './components/DeskProject';
import type { ImportMsg } from './components/ProjectExchange';
import { projectById } from './workspace/projects';

/** Knopf im Hinweis unten (F-162, F-163). */
interface FlashAction {
  label: string;
  run: () => void;
}

/** A517: größere Dateien liest das Hineinziehen gar nicht erst. Platz für die Bilder einer Datei (A518, `FILE_PICS_MAX` als Base64). */
const DROP_MAX = 110_000_000;
/** Datei vom Rechner – ein Bild aus einer Webseite bringt zusätzlich seine Adresse mit und gilt als Link. */
const fileDrop = (e: DragEvent) => {
  const types = [...(e.dataTransfer?.types ?? [])];
  return types.includes('Files') && !types.includes('text/uri-list');
};

/** Abstand zwischen den Panels und zum Rand in Pixeln. */
const GAP = 8;
/** Mindestgröße eines Panels in Pixeln (F-02). */
const MIN_W_PX = 180;
const MIN_H_PX = 120;
/** Ab dieser Mausbewegung wird aus einem Klick auf die Titelleiste ein Ziehen. */
const DRAG_START_PX = 6;
/** Randbereich eines Panels (Anteil), in dem abgelegt wird, um anzudocken. */
const EDGE_BAND = 0.25;
/** So nah am Rand der Arbeitsfläche (Pixel) dockt ein Panel an die ganze Fläche an. */
const AREA_BAND_PX = 22;

/** F-146, F-183: Symbole der Kopfleiste kommen aus dem Symbolsatz (workspace/icons.ts). */
const DistributeIcon = <Icon name="distribute" />;
const BackIcon = <Icon name="back" />;
const GearIcon = <Icon name="settings" size={18} />;
/** F-254 (V226): Kategorien des Zahnrads in dieser Reihenfolge, je mit Symbol */
const SETTINGS_PAGES: readonly SettingsPage[] = ['look', 'layout', 'portals', 'tools', 'web', 'data', 'profile', 'tours'];
/** V227: Seiten des Rads „New“ je mit Symbol */
/** A541 (F-290, P17): Wie weit jeder Desk nach rechts gescrollt ist, bis E-Sources neu lädt */
const DESK_X = new Map<string, number>();
const NEW_ICON: Record<NewPage, IconName> = { desk: 'newDesk', slot: 'newSlot', pad: 'newPad', portal: 'portal', note: 'note', doc: 'doc', task: 'todo', project: 'project', source: 'external' };
const SETTINGS_ICON: Record<SettingsPage, IconName> = { look: 'design', layout: 'layouts', portals: 'pause', tools: 'ruler', web: 'search', data: 'transfer', profile: 'profile', tours: 'tour' };

/** F-127: Ansichten des Knopfs „Ansicht“, in der Reihenfolge des Weiterschaltens (wie Hineinzoomen). */
type ViewKind = 'area' | 4 | 2 | 1;
const VIEW_NEXT: Record<ViewKind, ViewKind> = { area: 4, 4: 2, 2: 1, 1: 'area' };
const VIEW_NAME = FIXED_TEXT.viewNames as Record<ViewKind, string>; // V242 (NF-04)

/**
 * F-127: Symbol des Knopfs „Ansicht“ – zeigt die aktuelle Ansicht: freie Arbeitsfläche
 * (hohes Panel links, zwei rechts), 2 × 2, 2 Spalten oder ein Panel allein.
 */
function ViewIcon({ view }: { view: ViewKind }) {
  const lines = { area: 'M8 1v12M8 7h11', 4: 'M10 1v12M1 7h18', 2: 'M10 1v12', 1: '' }[view];
  return (
    <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true" className="icon">
      <rect x="0.75" y="0.75" width="18.5" height="12.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      {lines ? <path d={lines} stroke="currentColor" strokeWidth="1.3" /> : <rect x="3" y="3" width="14" height="8" rx="1" fill="currentColor" opacity="0.45" />}
    </svg>
  );
}

type Mode = { kind: 'area' } | { kind: 'max'; id: string } | { kind: 'split'; count: 2 | 4 };
interface Drag {
  id: string;
  x: number;
  y: number;
  target: string | null;
  zone: T.Zone | null;
  /** F-28: Eintrag aus der Stapel-Leiste – `id` ist dann ein Panel, das Ziel eine Area. */
  stack?: { from: string; ok: boolean; label: string };
  /** A484 (F-286): kommt aus einem anderen Desk – Name des gezogenen Teils, weil es hier noch nicht liegt. */
  far?: string;
  /** V305 (Andock-Anzeige überall): Ziel da, aber es geht nicht (z. B. feste Main Stage tauschen) – grau statt still. */
  no?: boolean;
  /** A485 (F-286, Z5): Tab über einer Tab-Leiste – Fläche und Text der Anzeige. */
  bar?: { rect: CSSProperties; label: string };
  /** A485: Grund oder Hinweis am gezogenen Teil. */
  hint?: string;
}

/** A484 (F-286): Ergebnis beim Loslassen – hat ein anderer Desk es genommen? */
type FarDrop = 'done' | 'none';

/** F-153: Benennung wie im Fokus-Radar – Mitte = tauschen, Rand = an dieser Position einsetzen. */
const ZONE_LABEL: Record<T.Zone, string> = APP_TEXT.zone;
const AREA_LABEL: Record<T.Side, string> = APP_TEXT.area;
const SIDE_AT: Record<T.Side, string> = APP_TEXT.sideAt;
/** Hinweis am Zeiger, z. B. „links an „Recherche“ einsetzen“. */
const ghostLabel = (target: string, zone: T.Zone, name: string) =>
  target === T.AREA ? AREA_LABEL[zone as T.Side] ?? '' : zone === 'center' ? APP_TEXT.ghostSwap(name) : APP_TEXT.ghostSide(SIDE_AT[zone], name);
/** Hervorhebung wie im Fokus-Radar: einsetzen gestreift in der Akzentfarbe, ablegen blau, tauschen schlicht. */
const zoneClass = (zone: T.Zone) => (zone === 'center' ? 'drop--swap' : 'drop--dock');
const dropLabel = (target: string, zone: T.Zone) => (target === T.AREA && zone !== 'center' ? AREA_LABEL[zone] : ZONE_LABEL[zone]);

/** F-160: Ansagen rund um gesammelte Desks. */
const DESK_KEYS = APP_TEXT.deskKeys;
const DESK_NONE_HERE = APP_TEXT.deskNoneHere;
const DESK_ALONE = APP_TEXT.deskAlone;
const POPUP_BLOCKED = asGuest() ? GUEST_TEXT.oneWindow : APP_TEXT.popupBlocked;

/**
 * F-27: Name des Zusatzfensters in der Kopfleiste. Klick (oder Doppelklick, Enter, F2) öffnet ein
 * Eingabefeld; Enter oder Verlassen speichert, Esc bricht ab. Leerer Name = keine Änderung.
 */
function WindowName(props: { name: string; fx?: { color?: string; text: string }; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const done = (save: boolean) => {
    if (save && draft !== null && draft.trim() && draft.trim() !== props.name) props.onRename(draft.trim());
    setDraft(null);
    window.setTimeout(() => btn.current?.focus(), 0);
  };
  if (draft !== null)
    return (
      <input
        className="tb-win tb-win--edit"
        title={DIALOG_TEXT.renameHint}
        value={draft}
        maxLength={40}
        autoFocus
        aria-label={TOPBAR_TEXT.deskInput}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => done(true)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            done(true);
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            done(false);
          }
        }}
      />
    );
  return (
    <button
      ref={btn}
      type="button"
      className="tb-win fx-desk"
      style={{ '--fx': props.fx?.color } as CSSProperties}
      title={TOPBAR_TEXT.deskTitle(props.name, TERMS.desk, props.fx?.text)}
      aria-label={TOPBAR_TEXT.deskLabel(props.name)}
      onClick={() => setDraft(props.name)}
      onKeyDown={(e) => {
        if (e.key === 'F2') {
          e.preventDefault();
          setDraft(props.name);
        }
      }}
    >
      {props.name}
    </button>
  );
}

/** F-160: Was die Hülle einem Desk mitgibt; beim Wechsel wird der Desk frisch aufgebaut (key = Desk-Id). */
interface DeskProps {
  ws: Workspace;
  dispatch: (a: Action) => void;
  /** V111: letzte Anordnung zurück (Strg/⌘+Z); false = nichts mehr da */
  undoLayout: () => boolean | CaseGone;
  /** Desk, den dieses Browserfenster zeigt ('' = Main Desk). */
  win: string;
  /** true, wenn dieses Fenster schon einen anderen Desk gezeigt hat (dann keine Begrüßung). */
  switched: boolean;
  /** Ansage nach dem Wechsel. */
  said: string;
  /** Anderen Desk in diesem Browserfenster zeigen, ohne die Seite neu zu laden. */
  onSwitch: (win: string, said?: string, focus?: string) => void;
  /** F-193: Portal, das nach dem Wechsel nach vorn kommt. */
  focus?: string;
  /** Desk wurde in einem anderen Fenster gesammelt: dieses Fenster gibt ihn ab. */
  onPark: () => void;
  /** F-189 Stufe 2: per „An E-Sources senden“ mitgebrachte Seite (E-Sources war nicht offen). */
  sent?: string;
}

/**
 * F-207 Stufe 2 (V202, M3): Kante der Gast-Stage – Ziehen oder Pfeiltasten ändern den Anteil; er gilt auf allen Desks
 * (auch im Heimat-Desk beim nächsten Öffnen). Als Trenner bedienbar (NF-03): Pfeile ±2 %, Umschalt ±10 %, Pos1/Ende.
 */
function GuestEdge(props: { side: 'left' | 'right' | 'top' | 'bottom'; f: number; onShare: (f: number, say: boolean) => void }) {
  const lr = props.side === 'left' || props.side === 'right';
  const grow = props.side === 'left' || props.side === 'top' ? 1 : -1;
  const drag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const wrap = e.currentTarget.closest('.guestwrap')?.getBoundingClientRect();
    if (!wrap) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    document.body.classList.add('gesture');
    const at = (ev: PointerEvent) => {
      const pos = lr ? (ev.clientX - wrap.left) / wrap.width : (ev.clientY - wrap.top) / wrap.height;
      return grow > 0 ? pos : 1 - pos;
    };
    const move = (ev: PointerEvent) => props.onShare(at(ev), false);
    const up = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      document.body.classList.remove('gesture');
      props.onShare(at(ev), true);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };
  return (
    <div
      className={`gueststage__edge gueststage__edge--${props.side}`}
      role="separator"
      tabIndex={0}
      aria-orientation={lr ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(props.f * 100)}
      aria-valuemin={15}
      aria-valuemax={85}
      aria-label={STAGE_TEXT.edge}
      title={STAGE_TEXT.edge}
      onPointerDown={drag}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.1 : 0.02;
        const fwd = lr ? (props.side === 'left' ? 'ArrowRight' : 'ArrowLeft') : props.side === 'top' ? 'ArrowDown' : 'ArrowUp';
        const back = lr ? (props.side === 'left' ? 'ArrowLeft' : 'ArrowRight') : props.side === 'top' ? 'ArrowUp' : 'ArrowDown';
        let f: number | null = null;
        if (e.key === fwd) f = props.f + step;
        else if (e.key === back) f = props.f - step;
        else if (e.key === 'Home') f = 0.15;
        else if (e.key === 'End') f = 0.85;
        if (f === null) return;
        e.preventDefault();
        props.onShare(f, true);
      }}
    />
  );
}

function DeskApp(props: DeskProps) {
  const { ws, dispatch, win } = props;
  const mine = useMemo(() => panelsIn(ws.panels, win), [ws.panels, win]);
  // V117 (Inside, PD3): ein gebundener Desk trägt den Namen seines Projekts
  const boundPj = projectById(ws, Dp.boundProject(ws, win));
  const winLabel = windowName(ws, win);
  // V117 (PD9): zuletzt gezeigtes Projekt je Desk (je Gerät); PD5: „Alles zeigen“ je Desk (je Gerät)
  const [shownMap, setShownMap] = useState(Dp.loadShown);
  const [showAll, setShowAll] = useState(() => Dp.loadShowAll(win));
  useEffect(() => setShowAll(Dp.loadShowAll(win)), [win]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ win: string; all: boolean }>).detail;
      if (d?.win === win) setShowAll(d.all);
    };
    window.addEventListener(Dp.SCOPE_EVENT, on);
    return () => window.removeEventListener(Dp.SCOPE_EVENT, on);
  }, [win]);
  const deskShown = Dp.shownOn(ws, win, shownMap);
  const showProject = (id: string | undefined) => {
    Dp.saveShown(win, id);
    setShownMap(Dp.loadShown());
  };
  // PD4/PD5 für alle Bausteine dieses Fensters (wie der Arbeitskalender: bei jedem Zeichnen)
  const binding = Dp.bindingOf(ws, win);
  const caseHere = caseOfDesk(ws, win);
  Dp.setDeskScope({ win, project: binding ? deskShown : undefined, assign: binding?.assign !== false, all: showAll, caseProject: caseHere && projectOfCase(ws, caseHere)?.id });
  useEffect(() => {
    document.title = win ? `${winLabel} – E-Sources` : 'E-Sources';
  }, [win, winLabel]);
  useEffect(() => {
    // Fenster über seinen Desk wiederfindbar machen (nicht in einer eingebetteten E-Source, F-18).
    // F-160: Wechselt ein Fenster den Desk, trägt es danach dessen Namen.
    if (window.self === window.top) window.name = windowTarget(win);
  }, [win]);
  // F-60, F-61, F-130: Darstellung und Akzentfarbe auf die ganze Seite anwenden; „wie System“ folgt dem Gerät.
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // F-161: jedes Fenster zeigt die Farben seines Desks; ein Desk ohne eigene folgt dem Main Desk
  const look = lookOf(ws, win);
  // V219 (Enrico 30.11.: 27"- und 49"-Monitor): Inhaltsbreite je Gerät – im Testmodus nur bis zum Neuladen
  const [contentWidth, setContentWidthState] = useState<ContentWidth>(() => {
    try {
      return parseContentWidth(localStorage.getItem(CONTENT_WIDTH_KEY));
    } catch {
      return CONTENT_WIDTH_DEFAULT;
    }
  });
  const setContentWidth = (w: ContentWidth) => {
    setContentWidthState(w);
    if (!PROBE) {
      try {
        localStorage.setItem(CONTENT_WIDTH_KEY, w);
      } catch {
        /* nur bis zum Neuladen */
      }
    }
  };
  useEffect(() => {
    const v = contentVars(contentWidth);
    const st = document.documentElement.style;
    st.setProperty('--content-max', v.content);
    st.setProperty('--pad-max', v.pad);
    st.setProperty('--note-max', v.note);
    st.setProperty('--table-max', v.table);
  }, [contentWidth]);
  // andere Fenster desselben Geräts ziehen mit
  useEffect(() => {
    if (PROBE) return;
    const on = (e: StorageEvent) => e.key === CONTENT_WIDTH_KEY && setContentWidthState(parseContentWidth(e.newValue));
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);
  const shownTheme = resolveTheme(look.theme, systemDark);
  // V267: Designfarben für die Akzent-Schriften – auch Portale mit eigener Akzentfarbe rechnen damit (accentVars)
  const [inkBase, setInkBase] = useState<InkBase | undefined>(undefined);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = shownTheme;
    // V258: Schrift in Akzentfarbe immer ≥ 4,5 : 1 (Silber ab Werk war auf Hell nur 1,5 : 1); Blätter sind immer hell
    root.style.setProperty('--accent-ink-light', accentInk(look.accent, 'light'));
    // V260: Neben- und zurückgenommene Schrift auf dem Chip-Ton (Kartenfenster, offene Notiz) ≥ 4,5 : 1 – aus den
    // Farben des gezeigten Designs gerechnet, damit es für jede Akzentfarbe und jedes Design gilt
    root.style.removeProperty('--muted-chip');
    root.style.removeProperty('--faded-chip');
    root.style.removeProperty('--accent-ink-chip');
    for (const k of ['--ok-text', '--warn-text', '--danger-text']) root.style.removeProperty(k);
    const cs = getComputedStyle(root);
    // V262: Variablen über ein Probe-Element aufgelöst – auch color-mix()/var() (Terminal) gehen so in die Rechnung ein
    const probe = document.createElement('span');
    probe.style.display = 'none';
    root.appendChild(probe);
    const val = (n: string) => {
      probe.style.color = `var(${n})`;
      return cssHex(getComputedStyle(probe).color);
    };
    const triple = (n: string) => '#' + cs.getPropertyValue(n).split(',').map((x) => Number(x.trim()).toString(16).padStart(2, '0')).join('');
    const base: InkBase = { neu: [val('--neu-top'), val('--neu-bottom')], muted: val('--muted'), faded: val('--faded'), text: val('--text'), hi: triple('--hi'), lo: triple('--lo') };
    // V267: Signal-Schrift (Stechuhr „da“, Warnungen) in jedem Design ≥ 4,5 : 1
    const signal = signalVars(shownTheme, { ok: val('--ok'), warn: val('--warn-text'), danger: val('--danger-text') });
    probe.remove();
    for (const [k, v] of Object.entries(signal)) root.style.setProperty(k, v);
    // V263/V267: Akzent-Schrift auf dem Chip-Ton (--accent-ink-chip) und alle übrigen Akzent-Variablen aus einer Regel
    for (const [k, v] of Object.entries(accentVars(look.accent, shownTheme, base))) root.style.setProperty(k, v);
    setInkBase((old) => (old && JSON.stringify(old) === JSON.stringify(base) ? old : base));
  }, [shownTheme, look.accent]);
  const lookWarning = (() => {
    const w = contrastWarning(look.accent, shownTheme);
    // F-178: im Terminal sagen, dass ersatzweise Terminal-Grün leuchtet
    return w && shownTheme === 'terminal' ? APP_TEXT.terminalGreen(w) : w;
  })();
  const [active, setActive] = useState<string | null>(mine[0]?.id ?? null);
  /** F-206 Schritt 3: Pads aus-/einblenden (nur in diesem Fenster) und geöffnete Note je Notizblock. */
  const [padsHidden, setPadsHidden] = useState(false);
  // V75 (F-215): Source Desk / Notes & Docs Desk je Desk (je Gerät); Telefon = schmal → startet im Notes & Docs Desk
  // V159: Start je Desk im zuletzt auf diesem Gerät gewählten Modus (erster Start: Notizen)
  const [deskModes, setDeskModes] = useState(() => startModes(!win));
  // V76 (Enrico: Querformat auf dem Telefon): Telefon = schmal oder im Querformat niedrig mit Touch – sonst sprang
  // E-Sources beim Drehen in den Source Desk (über 600 px breit)
  const [phone, setPhone] = useState(() => typeof matchMedia === 'function' && matchMedia(PHONE_MQ).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(PHONE_MQ);
    const f = () => setPhone(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const [padPick, setPadPick] = useState<Record<string, string>>({});
  const pickInPad = (sheet: string, note: string | null) =>
    setPadPick((m) => {
      const x = { ...m };
      if (note) x[sheet] = note;
      else delete x[sheet];
      return x;
    });
  const [mode, setMode] = useState<Mode>({ kind: 'area' });
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  /** F-28: Übersicht aller Panels (ausgeklappte Kopfleiste) und ihr Abstand von oben. */
  const [overview, setOverview] = useState(false);
  /** F-164: Cockpit gleich mit der Regelübersicht öffnen (aus Hilfe und Suche). */
  const [overviewRules, setOverviewRules] = useState(false);
  const [overviewTop, setOverviewTop] = useState(0);
  const toolbarRef = useRef<HTMLElement>(null);
  const meterRef = useRef<HTMLButtonElement>(null);
  /** V90 (Enrico): im Notes & Docs Desk öffnet das Cockpit gleich in „Notizen“. */
  const notesModeRef = useRef(false);
  const tasksModeRef = useRef(false);
  const toggleOverview = useCallback(() => {
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverviewFocus(false);
    setOverviewFeedback(false);
    setOverviewDecision(null);
    // V304 (Enrico 10:22 „gilt für alle Ansichten“): das Cockpit öffnet immer in der Ansicht, aus der es kommt –
    // Tasks → Tasks-Cockpit, Notes & Docs → Notizen, Desk → Portale
    setOverviewTasks(tasksModeRef.current);
    setOverviewNotes(notesModeRef.current && !tasksModeRef.current); // V85: Fokus-Knopf öffnet die Portale – V90: im Notes & Docs Desk die Notizen
    setOverview((o) => !o);
  }, []);
  // F-28: Strg/⌘+. klappt die Übersicht auf und zu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === '.') {
        e.preventDefault();
        toggleOverview();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleOverview]);
  /** F-156: Hilfe offen (at = Eintrag, zu dem sie springt) oder zu (null). */
  const [helpAt, setHelpAt] = useState<{ at: string | null; gloss?: string | null } | null>(null);
  /** V175 (F-157 B5): „Zeig es mir“ – Teil auf dem Desk eingerahmt */
  const [showMe, setShowMe] = useState<{ sel: string; term: string } | null>(null);
  const endShowMe = useCallback(() => setShowMe(null), []);
  // F-221 (V102, FB4/FB5): Feedback „Schnell erfassen“ am Ort des Geschehens
  // V141 (F-106, K14 I4): Gedankenparkplatz
  const [parkOpen, setParkOpen] = useState(false);
  // V143 (F-238 S2): Handschrift – ein Fenster für alle Wege (Ereignis esource:ink)
  const [inkReq, setInkReq] = useState<InkOpenDetail | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      setParkOpen(false);
      setInkReq({ ...((e as CustomEvent<InkOpenDetail>).detail ?? {}) });
    };
    window.addEventListener(INK_OPEN, on);
    return () => window.removeEventListener(INK_OPEN, on);
  }, []);
  const [fbAt, setFbAt] = useState<{ anchor: FbAnchor | null; place: FeedbackPlace; env: FeedbackEnv; kind?: FeedbackKind } | null>(null);
  // F-221 Bau 3 (V103): Feedback ausarbeiten – Kartenfenster
  const [fbCard, setFbCard] = useState<string | null>(null);
  /** F-95: Tour – beim ersten Start einmal von selbst (nicht in der Testbelegung, nicht in Zusatz-Desks). */
  const [tour, setTourId] = useState<TourId | null>(null);
  /** F-173: Tour von selbst gestartet (zeigt „Nicht mehr automatisch anzeigen“). */
  const [tourAuto, setTourAuto] = useState(false);
  const [autoTours, setAutoTours] = useState(toursAuto);
  const setTour = (id: TourId | null | ((t: TourId | null) => TourId | null), auto = false) => {
    setTourId(id);
    setTourAuto(auto);
  };
  /** F-174: Dialog „Design anpassen“. */
  const [design, setDesign] = useState(false);
  // V313 (F-275): Sprung vom Dokument-Chip zu Zahnrad › Darstellung › „Dokumentfarben“ (Zähler je Sprung)
  const [designDocs, setDesignDocs] = useState(0);
  useEffect(() => {
    if (PROBE || win || !tourAutoStart('start')) return;
    const t = window.setTimeout(() => setTour('start', true), 800);
    return () => window.clearTimeout(t);
  }, []);
  /** F-172: Cockpit-Tour beim ersten Öffnen des Cockpits einmal von selbst (nicht in der Testbelegung). */
  useEffect(() => {
    if (!overview) {
      // Cockpit zu → seine Tour endet mit (ihre Ziele sind weg)
      setTour((t) => (t === 'cockpit' || t === 'feedback' ? null : t));
      return;
    }
    if (PROBE || tour || overviewFeedback || !tourAutoStart('cockpit')) return;
    const t = window.setTimeout(() => setTour((x) => x ?? 'cockpit', true), 450);
    return () => window.clearTimeout(t);
  }, [overview]);
  /** F-171: Design-Tour beim ersten Öffnen von „Design anpassen“; Dialog zu → Tour endet mit. */
  useEffect(() => {
    if (!design) {
      setTour((t) => (t === 'design' ? null : t));
      return;
    }
    // V313: vom Dokument-Chip gesprungen – keine Tour, der Fokus gehört der Farbwahl
    if (PROBE || tour || designDocs || !tourAutoStart('design')) return;
    const t = window.setTimeout(() => setTour((x) => x ?? 'design', true), 300);
    return () => window.clearTimeout(t);
  }, [design]);
  /** F-36: gewählte Lesezeichen-Datei → Dialog „Lesezeichen importieren“ */
  const [bmImport, setBmImport] = useState<{ name: string; list: BrowserBookmark[] } | null>(null);
  /** F-181: Import-Tour beim ersten Import-Dialog (ohne die Schritte, die vorher schon liefen); Dialog zu → Tour endet mit. */
  const importOpen = !!bmImport;
  useEffect(() => {
    if (!importOpen) {
      setTour((t) => (t === 'import' ? null : t));
      return;
    }
    // Tour von vorher (ohne Dialog) ist mit „Datei wählen“ schon beendet
    setTour((t) => (t === 'import' ? null : t));
    if (PROBE || !tourAutoStart('import')) return;
    const t = window.setTimeout(() => setTour((x) => x ?? 'import', true), 300);
    return () => window.clearTimeout(t);
  }, [importOpen]);
  const startDesignTour = () => {
    setDesign(true);
    window.setTimeout(() => setTour('design'), design ? 0 : 150);
  };
  // F-183 Stufe 2: Kompakt und Webseiten-Symbole (gelten für diesen Browser)
  const display = useDisplay();
  const switchCompact = () => {
    setCompact(!display.compact);
    notify(display.compact ? DISPLAY_TEXT.compactOff : DISPLAY_TEXT.compactOn);
  };
  const switchFavicons = () => {
    setFavicons(!display.favicons);
    notify(display.favicons ? DISPLAY_TEXT.faviconsOff : DISPLAY_TEXT.faviconsOn);
  };
  const switchAutoTours = () => {
    const on = !autoTours;
    setToursAuto(on);
    setAutoTours(on);
    notify(on ? APP_TEXT.toursOn : APP_TEXT.toursOff);
  };
  /** F-172: Cockpit-Tour von Hand – Cockpit erst öffnen, dann (nach dem Aufbau) die Tour. */
  const startCockpitTour = () => {
    if (!overview) toggleOverview();
    window.setTimeout(() => setTour('cockpit'), overview ? 0 : 250);
  };
  /** V104 (F-217): Tour „Feedback“ – Cockpit „Feedback“ öffnen, dann die Tour. */
  const startFeedbackTour = () => {
    openFeedbackCockpitRef.current();
    window.setTimeout(() => setTour('feedback'), 300);
  };
  const openFeedbackCockpitRef = useRef<() => void>(() => {});
  const openDecisionRef = useRef<(id?: string) => void>(() => {});
  // F-156: „?“ (außerhalb von Eingabefeldern) öffnet die Hilfe.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === '?' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        // V174 (F-208): steht gerade ein Tooltip mit Begriff, geht das Glossar an diesem Begriff auf
        const g = document.querySelector<HTMLElement>('#es-tooltip[data-gloss]')?.dataset.gloss ?? null;
        setHelpAt({ at: null, gloss: g });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [flash, setFlash] = useState<string | null>(null);
  // V118 (#perfekte Fokussierung): Hinweis am Ort – unter dem Bedienteil, das ihn ausgelöst hat (sonst unten mittig)
  const [flashAt, setFlashAt] = useState<{ text: string; top: number; left: number; above: number } | null>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  /** F-24: Hinweis, an dem der Knopf „Wiederherstellen“ steht (gleich `flash`). */
  const [undoFor, setUndoFor] = useState<string | null>(null);
  /** F-162: Knopf im Hinweis (z. B. „Farbe wählen …“ nach dem Anlegen), gilt nur für diesen Hinweis. */
  const [flashAction, setFlashAction] = useState<{ text: string; actions: FlashAction[] } | null>(null);
  /** F-162: Dialog „Farben“ für dieses Portal (Id). */
  const [colorsFor, setColorsFor] = useState<string | null>(null);
  // F-163: Dialog „Farben“ über „Kategorie“ am Portal – Fokus auf die Wahl der Kategorie
  const [colorsCat, setColorsCat] = useState(false);
  /** F-162: Stand vor „Alle auf Desk-Farben zurücksetzen“, solange der Design-Dialog offen ist. */
  /** F-24: Dialog „Zuletzt geschlossen“. */
  const [closedOpen, setClosedOpen] = useState(false);
  /** F-51: Dialog „Layouts“ dieses Desks. */
  /** F-187: Cockpit im Modus „Layouts“ öffnen (Zahnrad › „Layouts …“, Hilfe, Suche). */
  const [overviewLayouts, setOverviewLayouts] = useState(false);
  /** V85 (F-206 Schritt 5, N8): Cockpit gleich in der Ansicht „Notizen“ öffnen („Im Cockpit ordnen …“). */
  const [overviewNotes, setOverviewNotes] = useState(false);
  /** V189 (F-248, W17): Cockpit gleich in der Ansicht „Aufgaben“ öffnen. */
  const [overviewTasks, setOverviewTasks] = useState(false);
  /** F-221 Bau 4 (V103): Cockpit gleich in „Feedback“ */
  const [overviewFeedback, setOverviewFeedback] = useState(false);
  /** V108 (F-222 E1/E6): Cockpit „Entscheidungen“ – '' = ohne bestimmte Entscheidung, sonst deren Id. */
  const [overviewDecision, setOverviewDecision] = useState<string | null>(null);
  /** V183 (Suche, S4): Person, mit der das Cockpit „Personen“ aufgeht (nur beim Öffnen, danach wieder leer). */
  const [overviewNamed, setOverviewNamed] = useState(false); // A538
  const [overviewPerson, setOverviewPerson] = useState<{ id: string; at: number } | null>(null);
  /** V95 (Bau 5): Fokus-Zeile öffnet „Notizen“ › „Fokus“. */
  const [overviewFocus, setOverviewFocus] = useState(false);
  const [layoutUndo, setLayoutUndo] = useState<DeletedLayout | null>(null);
  const [resetUndo, setResetUndo] = useState<{ old: LayoutContent; name: string } | null>(null);
  /** F-29 Rest: Dialog „Fokusanzeige anpassen“. */
  const [ruleOpen, setRuleOpen] = useState(false);
  /** F-147: Farbpipette */
  const [pickerOpen, setPickerOpen] = useState(false);
  /** F-179: Dialog „Profil“ und Begrüßung beim Start (nicht beim allerersten Start – da läuft die Tour –, nicht in Zusatz-Desks). */
  const [profileOpen, setProfileOpen] = useState(false);
  /** F-116: Dialog „Cases & Spaces“ (aus Hilfe und Suche; im Cockpit öffnet ihn „Benannte Portale“ selbst) */
  const [casesOpen, setCasesOpen] = useState(false);
  /** F-169 Stufe 2: Dialog „Abgleich zwischen Geräten“ */
  const [syncOpen, setSyncOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [detOpen, setDetOpen] = useState(false);
  useEffect(() => whenDetails(() => setDetOpen(true)), []); // A494: „Meine Angaben eintragen …“ am Feld einer Seite
  /** V59: Tour „Abgleich einrichten“ (F-169 f) läuft im Dialog; beim ersten Öffnen von selbst, Dialog zu → Tour endet mit. */
  useEffect(() => {
    if (!syncOpen) {
      setTour((t) => (t === 'sync' ? null : t));
      return;
    }
    if (PROBE || !tourAutoStart('sync')) return;
    const t = window.setTimeout(() => setTour((x) => x ?? 'sync', true), 300);
    return () => window.clearTimeout(t);
  }, [syncOpen]);
  const gist = useGistState();
  const gistSeen = useRef(gist.at);
  useEffect(() => {
    if (gist.at === gistSeen.current) return;
    gistSeen.current = gist.at;
    // F-278 (V333, Z8): nach dem Zusammenführen kurz am Abgleich-Zeichen (2 s), mit Rückgängig
    if (gist.last === 'merged' && gist.merged) {
      const spot = barSpot('.tb-sync');
      return notify(SYNC_TEXT.merged(gist.merged.n, gist.merged.from, gist.merged.alts, gist.merged.desks), 2000, false, { label: SYNC_TEXT.undo, run: () => notify(restoreBackup(dispatch) ? SYNC_TEXT.undone : SYNC_TEXT.undoGone, undefined, false, undefined, barSpot('.tb-sync')) }, spot);
    }
    if (gist.last !== 'pulled') return;
    // NF-03: Ansage über den Hinweis unten; wurden Änderungen hier ersetzt, mit „Rückgängig“
    // V165 (F-214 Rest): Hintergrund ohne Handlung – Ort ist das Abgleich-Zeichen in der Kopfleiste (sonst unten)
    const syncAt = () => barSpot('.tb-sync');
    if (gist.undo)
      notify(SYNC_TEXT.pulledOver, 12000, false, { label: SYNC_TEXT.undo, run: () => notify(restoreBackup(dispatch) ? SYNC_TEXT.undone : SYNC_TEXT.undoGone, undefined, false, undefined, syncAt()) }, syncAt());
    else notify(SYNC_TEXT.pulled, undefined, false, undefined, syncAt());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gist.at, gist.last]);
  // V158: höchstens einmal am Tag (Start oder Pause, was zuerst kommt)
  const [greetOn, setGreetOn] = useState(() => !win && !props.switched && !tourAutoStart('start') && profileOf(ws).greet && greetOnStart(localDay()));
  useEffect(() => {
    if (greetOn) markGreeted(localDay());
  }, [greetOn]);
  // V156 (F-109 „Wo war ich?“): nach einer Pause (Tab verborgen oder ohne Eingabe ≥ 30 min) kommt die Begrüßung wieder
  const [greetBack, setGreetBack] = useState(0);
  const greetOk = useRef(false);
  greetOk.current = !win && profileOf(ws).greet;
  useEffect(() => {
    if (win) return;
    let lastInput = Date.now();
    let hiddenAt = 0;
    const back = (since: number) => {
      const now = Date.now();
      if (!greetOk.current || !Ww.isPause(since, now) || !greetToday(localDay())) return;
      setGreetBack(Math.max(1, Math.round((now - since) / 60_000)));
      setGreetOn(true);
    };
    const onInput = () => {
      back(lastInput);
      lastInput = Date.now();
    };
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else {
        back(hiddenAt || lastInput);
        hiddenAt = 0;
        lastInput = Date.now();
      }
    };
    document.addEventListener('pointerdown', onInput, true);
    document.addEventListener('keydown', onInput, true);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('pointerdown', onInput, true);
      document.removeEventListener('keydown', onInput, true);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [win]);
  /** Zuletzt offenes Portal – beim Start gelesen, bevor das aktuelle es überschreibt. */
  const [lastAtStart] = useState(() => loadLast(win ?? ''));
  /** F-155: Größen-Modus (Alt/⌥+A) und seine letzte Ansage. */
  const [sizeMode, setSizeMode] = useState(false);
  const [sizeSaid, setSizeSaid] = useState('');
  const sizeKeyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => sizeKeyRef.current(e);
    // Erfassungsphase: im Größen-Modus gehen Pfeile, Esc usw. nicht an andere Kürzel.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  /** F-23: Ansage nach Tab-/Portal-Wechsel per Kürzel (eigene, immer vorhandene Live-Region). */
  const [cycleSaid, setCycleSaid] = useState('');
  // V337 (F-280, Doc P-02 Q2/Q3): Im Demo-Bereich zuerst die Präsentation (nur CRM-Sicht), auf Wunsch die ganze Anwendung
  const [praes, setPraes] = useState(PRAES_START);
  const praesSwitched = useRef(false);
  const togglePraes = () => {
    praesSwitched.current = true;
    window.history.replaceState(window.history.state, '', fullUrl(window.location.href, praes));
    setPraes(!praes);
  };
  useEffect(() => {
    // Nach dem Wechsel landet die Tastatur auf dem Gegenstück in der Demo-Leiste – nie im Leeren
    if (praesSwitched.current) document.querySelector<HTMLElement>('[data-praes-toggle]')?.focus();
  }, [praes]);
  /** Text in die immer vorhandene Live-Region (gleicher Text zweimal wird erneut angesagt). */
  const sayLive = (text: string) => setCycleSaid((old) => (old === text ? `${text}\u00a0` : text));
  // V85 (F-206 N13, P7/D11): F6 reihum Kopfleiste → Slots → Dock → Pads, Umschalt+F6 rückwärts
  useF6(sayLive, false);
  // F-168: neue Version im Hintergrund erkennen (nicht in eingebetteten E-Sources). Zum Ausprobieren:
  // ?test=voll&version=alt tut so, als liefe eine ältere Version.
  const update = useUpdateCheck(PROBE && new URLSearchParams(window.location.search).get('version') === 'alt' ? 'alt' : __BUILD_ID__, window.self === window.top);
  useEffect(() => {
    if (update.found) sayLive(APP_TEXT.update);
  }, [update.found]);
  /** F-40 bis F-42, F-149: Launcher – Lage, offen/eingeklappt und Wahl Tab/Fenster je Desk. */
  const [launcher, setLauncherState] = useState<LauncherState>(() => loadLauncher(win ?? ''));
  const [launcherFocus, setLauncherFocus] = useState(0);
  const [launcherEdit, setLauncherEdit] = useState<Bookmark | null>(null);
  const launcherEdited = useCallback(() => setLauncherEdit(null), []);
  const setLauncher = (patch: Partial<LauncherState>) =>
    setLauncherState((old) => {
      const next = { ...old, ...patch };
      if (!PROBE) saveLauncher(win ?? '', next);
      return next;
    });
  /** A454 (F-283): schwebendes Fenster mit ES-zen – Lage und Größe je Desk */
  const [zen, setZenState] = useState<ZenWindow>(() => loadZen(win ?? ''));
  const [zenFocus, setZenFocus] = useState(0);
  // A467 (F-200): Ort von „Untersuchen“ und Lage seines Fensters – je Gerät
  const [inspPrefs, setInspPrefsState] = useState<IP.InspectPrefs>(IP.loadPrefs);
  const setInspPrefs = (change: Partial<IP.InspectPrefs>) =>
    setInspPrefsState((old) => {
      const next = { ...old, ...change };
      IP.savePrefs(next);
      return next;
    });
  const [inspFront, setInspFront] = useState<string | null>(null);
  const openInspectRef = useRef<(id: string) => void>(() => {});
  const setZen = (patch: Partial<ZenWindow>) =>
    setZenState((old) => {
      const next = { ...old, ...patch };
      if (!PROBE) saveZen(win ?? '', next);
      return next;
    });
  /** Launcher öffnen (oder aufklappen) und den Fokus hineinlegen. */
  const showLauncher = () => {
    setLauncher({ open: true, min: false });
    setLauncherFocus((n) => n + 1);
  };
  /** Source außerhalb öffnen; die Wahl gilt ab jetzt als Voreinstellung (F-149). */
  const launch = (url: string, title: string, how: How) => {
    openOutside(url, how);
    if (how !== launcher.how) setLauncher({ how });
    sayLive(LAUNCHER_TEXT.opensSay(title, HOW_IN[how]));
  };
  const cycleKeyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => cycleKeyRef.current(e);
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('sizing', sizeMode);
  }, [sizeMode]);
  /** Wichtiger Hinweis als Dialog, der bestätigt werden muss (F-26). */
  const [notice, setNotice] = useState<string | null>(null);
  /** F-52: Rückfrage mit zwei Knöpfen; danach kehrt der Fokus zum Auslöser zurück (NF-03). */
  const [ask, setAsk] = useState<{ text: string; yes: string; run: () => void; /** A455: Knopf, dessen Menü die Rückfrage auslöste (das Menü selbst ist dann schon zu) */ back?: string; /** A464: `run` legt den Fokus selbst (auf das Neue) */ moves?: boolean } | null>(null);
  const askBack = useRef<HTMLElement | null>(null);
  // A455: schon beim Zeichnen merken – im Effekt läge der Fokus bereits auf „Trotzdem anlegen“ (autoFocus), er fand nie zurück
  const askSeen = useRef<typeof ask>(null);
  if (askSeen.current !== ask) {
    askSeen.current = ask;
    if (ask) askBack.current = (document.activeElement as HTMLElement | null) ?? null;
  }
  const closeAsk = (run?: () => void) => {
    const from = ask?.back;
    const moves = !!run && !!ask?.moves;
    setAsk(null);
    run?.();
    if (moves) return;
    window.setTimeout(() => {
      const back = askBack.current;
      focusShown(back?.isConnected && back !== document.body ? back : ((from ? document.querySelector<HTMLElement>(from) : null) ?? document.querySelector<HTMLElement>('button.tb-newslot, .tb-newwheel') ?? document.querySelector<HTMLElement>('button.tb-gear')));
    });
  };
  /** F-52: auf die empfohlene Zahl Slots zurück, mit Rückgängig. */
  const fitBack = () => {
    const before = view.arrangement;
    dispatch({ type: 'fitSlots', setup });
    setMode({ kind: 'area' });
    notify(DESK_LAYOUT_TEXT.fitDone(rec), 10000, false, before ? { label: DESK_LAYOUT_TEXT.undo, run: () => { dispatch({ type: 'setArrangement', setup, arr: before }); notify(DESK_LAYOUT_TEXT.fitUndone); } } : undefined);
  };
  /** F-114: Hinweis an einem Portal (statt Dialog über der Fläche). */
  const [hint, setHint] = useState<{ id: string; text: string } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  /** F-158: Datei-Wahl für „Slot aus Datei laden …“ */
  const slotImportRef = useRef<HTMLInputElement>(null);
  // F-36: Lesezeichen-Datei aus dem Browser
  const bookmarkFileRef = useRef<HTMLInputElement>(null);
  // F-180
  const [sortOpen, setSortOpen] = useState(false);
  // Testbelegung: so tun, als wäre es ein 49-Zoll-Monitor.
  const [clsOverride, setClsOverride] = useState<ScreenClassId | 'auto'>(PROBE ? 'superwide' : 'auto');
  const [oriOverride, setOriOverride] = useState<Orientation | 'auto'>('auto');
  /** Anordnung während eine Kante gezogen wird (wird beim Loslassen übernommen). */
  const [draft, setDraft] = useState<T.Node | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const cleanup = useRef<(() => void) | null>(null);

  // Größe der Arbeitsfläche messen: bestimmt Bildschirmklasse und Ausrichtung (F-03).
  const areaRef = useRef<HTMLDivElement>(null);
  // Klasse und Ausrichtung richten sich nach dem ganzen Fenster (Gerät), nicht nach der Fläche unter
  // der Kopfleiste – sonst gilt ein iPhone im Hochformat als „quer“, wenn die Kopfleiste viel Höhe braucht.
  const [area, setArea] = useState({
    width: window.innerWidth,
    height: window.innerHeight - 60,
    vw: window.innerWidth,
    vh: window.innerHeight,
  });
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const measure = () =>
      setArea({ width: el.clientWidth, height: el.clientHeight, vw: window.innerWidth, vh: window.innerHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  useEffect(() => () => cleanup.current?.(), []);

  const detected = detectScreen(area.vw, area.vh);
  const cls = clsOverride === 'auto' ? detected.cls : clsOverride;
  const orientation = oriOverride === 'auto' ? detected.orientation : oriOverride;
  // F-52: mit Nachfrage bis doppelt so viele Slots wie empfohlen
  const rec = screenClass(cls).capacity;
  const setup = useMemo(() => ({ ...setupFor(ws, cls, orientation, win), capacity: rec * 2 }), [ws.lines, cls, orientation, win, rec]); // eslint-disable-line react-hooks/exhaustive-deps
  /** F-29: Gesamtfokus, ändert sich sofort mit Panels und Tabs. */
  // F-292: nur der Desk, den man sieht
  const focus = useMemo(() => focusOf(ws, setup), [ws, setup]);
  /** F-167: Plus-Knöpfe in der Ampelfarbe danach (+1 Portal bzw. +1 Tab); Desk-Name in der Farbe seines Fokus. */
  const fx = useMemo(() => {
    const of = (e: { level: number; text: string }) => ({ color: loadColor(e.level), text: e.text });
    return { panel: of(effectOf(ws, 1, 0, setup)), tab: of(effectOf(ws, 0, 1, setup)) };
  }, [ws, setup]);
  const deskFx = (id: string) => {
    const f = focusOf(ws, id === win ? setup : id);
    const word = colorWord(f.color);
    return { color: f.level ? loadColor(f.level) : undefined, text: FOCUS_SHOW_TEXT.desk(word, pointsText(f.points), f.panels), word };
  };
  const view = useMemo(() => viewOf(ws, setup), [ws, setup]); // eslint-disable-line react-hooks/exhaustive-deps
  /** F-27: offene Fenster; ein anderes Fenster kann hier ein Panel nach vorn holen lassen. */
  const windows = useOpenWindows(win, (id) => {
    if (!mine.some((x) => x.id === id)) return;
    dispatch({ type: 'stackFront', setup, id });
    setActive(id);
    setMode((m) => (m.kind === 'max' && m.id !== id ? { kind: 'max', id } : m));
  }, () => {
    // F-160: Ein anderes Fenster sammelt alle Desks. Selbst geöffnete Fenster schließen sich;
    // sonst gibt dieses Fenster den Desk ab und zeigt nur noch einen Hinweis.
    window.close();
    window.setTimeout(props.onPark, 150);
  });
  // A484 (F-286): Slots und Portale zwischen Desks ziehen – die Regeln der Anzeige stehen unten bei `farTarget`
  const farTarget = useRef<DeskDragTarget>({ hit: () => null, show: () => {}, drop: () => {} });
  const deskDrag = useDeskDrag(win, { hit: (...a) => farTarget.current.hit(...a), show: (d) => farTarget.current.show(d), drop: (...a) => farTarget.current.drop(...a), why: (what) => farTarget.current.why?.(what), others: () => windows.open.size - 1 });
  // A481 (F-43): Die Desktop-App merkt, dass eine Seite das Einbetten verbietet. Online steht sie dann von selbst im Launcher.
  useEffect(() => whenBarred((url) => dispatch({ type: 'embedLearn', url })), [dispatch]);
  // F-28: Das Fenster merkt sich seine Einstellung, damit andere Fenster seine Areas als Ziel anbieten.
  useEffect(() => dispatch({ type: 'seen', setup }), [view.key]); // eslint-disable-line react-hooks/exhaustive-deps
  // F-207 (V97): Stage auf einem Slot, den es in keiner Anordnung mehr gibt (geschlossen, verschoben, geladen) → lösen
  useEffect(() => {
    const st = St.stageOf(ws, win);
    if (!st || view.slots.some((x) => x.id === st.area)) return;
    const known = new Set(Object.values(ws.layouts).flatMap((arr) => (arr ? Object.keys(arr.areas) : [])));
    const next = St.dropStaleStage(ws, win, known);
    if (next !== ws) dispatch({ type: 'stageSet', desk: win, area: null });
  }, [view, ws.layouts, ws.deskNotes]); // eslint-disable-line react-hooks/exhaustive-deps
  // F-207 Stufe 2 (V202, M2/M3): Im Heimat-Desk Seite und Anteil der Stage „auf allen Desks“ nachführen. Beim Öffnen
  // des Desks gilt ein auf einem anderen Desk gezogener Anteil auch hier (ein Maß für alle Desks).
  const shareSeen = useRef(false);
  useEffect(() => {
    const st = St.stageOf(ws, win);
    if (!st?.allDesks || !view.tree) return;
    const r = view.slots.find((x) => x.id === st.area)?.rect;
    if (!r) return;
    const own = St.shareOf(r);
    const first = !shareSeen.current;
    shareSeen.current = true;
    const sh = st.share;
    if (sh && first && sh.side === own.side && Math.abs(sh.f - own.f) > 0.01) {
      const lr = sh.side === 'left' || sh.side === 'right';
      const iwNow = Math.max(1, area.width - GAP), ihNow = Math.max(1, area.height - GAP);
      const next = T.setLeafSize(view.tree, st.area, lr ? sh.f : null, lr ? null : sh.f, { w: Math.min(PORTAL_MIN_PX.w / iwNow, 0.5), h: Math.min(PORTAL_MIN_PX.h / ihNow, 0.5) });
      if (next !== view.tree) return dispatch({ type: 'setLayout', setup, tree: next });
    }
    if (!sh || sh.side !== own.side || Math.abs(sh.f - own.f) > 0.005) dispatch({ type: 'stageEdit', desk: win, patch: { share: own } });
  }, [view, ws.deskNotes]); // eslint-disable-line react-hooks/exhaustive-deps
  // F-128: Stapel ohne Namen (alte Stände, kleinerer Bildschirm) bekommen „NewArea n“.
  useEffect(() => dispatch({ type: 'ensureAreas', setup }), [view]); // eslint-disable-line react-hooks/exhaustive-deps
  // F-207 (V97, M5): Breite des offenen Docks – die Main Stage behält dann ihre Breite in px, nur die anderen Slots rücken
  const [dockKeep, setDockKeep] = useState(0);
  const baseView = useMemo(() => {
    const base = draft ? draft : view.tree;
    const st = dockKeep > 0 ? St.ownStage(ws, win, !!binding) : undefined;
    const iwNow = Math.max(1, area.width - GAP);
    const kept = st && base ? St.keepStageWidth(base, st.area, iwNow / (iwNow + dockKeep), { w: Math.min(PORTAL_MIN_PX.w / iwNow, 0.5), h: 0.01 }) : base;
    if (kept === view.tree || !view.arrangement || !kept) return view;
    return describe(ws, view.key, view.spec, { ...view.arrangement, tree: kept });
  }, [draft, ws, view, dockKeep, area.width, win]);
  // A541 (F-290, P17): Portale ohne Slot liegen rechts neben dem Desk, die Main Stage bleibt beim Scrollen stehen
  const over = deskOver(ws, win);
  const [deskX, setDeskX] = useState(() => DESK_X.get(win) ?? 0);
  const [gliding, setGliding] = useState(false);
  const room = useMemo(() => (over === 'scroll' && mode.kind === 'area' && baseView.dock.length ? roomFor(baseView, baseView.dock.length, St.ownStage(ws, win, !!binding)?.area, Math.round(1 / slotSize(baseView.spec).w)) : null), [over, mode.kind, baseView, ws.deskNotes, win]); // eslint-disable-line react-hooks/exhaustive-deps
  const atX = clampX(deskX, room);
  const shownView = useMemo(() => scrolled(baseView, atX, room?.still), [baseView, atX, room]);
  const scrollTo = (x: number, glide = true) => {
    const next = clampX(x, room);
    DESK_X.set(win, next);
    setDeskX(next);
    if (glide) setGliding(true);
  };
  useEffect(() => {
    if (!gliding) return;
    const t = window.setTimeout(() => setGliding(false), 320);
    return () => window.clearTimeout(t);
  }, [gliding, atX]);
  const tree = shownView.tree;
  /** NF-07: Panels, deren Größe sich beim Ziehen gerade ändert. */
  const resizing = useMemo(() => (draft ? T.resizedLeaves(view.tree, draft) : new Set<string>()), [draft, view.tree]);

  // Innenmaß der Fläche ohne Außenabstand; Mindestgröße als Anteil davon.
  const iw = Math.max(1, area.width - GAP);
  const ih = Math.max(1, area.height - GAP);
  const slot = slotSize(view.spec);
  // F-52: ohne Grenzen gilt nur die feste Untergrenze je Portal
  const min: T.Min = view.slots.length > rec
    ? { w: Math.min(PORTAL_MIN_PX.w / iw, 0.5), h: Math.min(PORTAL_MIN_PX.h / ih, 0.5) }
    : { w: Math.min(MIN_W_PX / iw, slot.w * 0.9), h: Math.min(MIN_H_PX / ih, slot.h * 0.9) };
  const px = (r: T.FRect) => ({ left: GAP + r.x * iw, top: GAP + r.y * ih, width: Math.max(0, r.w * iw - GAP), height: Math.max(0, r.h * ih - GAP) });

  // Lange Hinweise bleiben länger stehen (etwa Lesetempo).
  // F-196: Zeitgeber des Hinweises – hält an, solange Maus oder Fokus darauf liegen, und läuft danach neu
  const flashTimer = useRef({ id: 0, text: '', ms: 0 });
  const flashRun = useCallback((text: string, ms: number) => {
    window.clearTimeout(flashTimer.current.id);
    // V309: keine Meldung länger als 2 s (POPUP_MAX)
    const wait = popupMs(ms);
    flashTimer.current = { id: window.setTimeout(() => setFlash((f) => (f === text ? null : f)), wait), text, ms: wait };
  }, []);
  const lastFlashAt = useRef<{ text: string; top: number; left: number; above: number } | null>(null);
  const notify = useCallback((text: string, ms = Math.max(3000, text.length * 50), undo = false, action?: FlashAction | FlashAction[], at?: Element | null) => {
    setFlash(text);
    let fromToast = false;
    // V163 (F-214, „Meldungen am Ort“ für alle Stellen): ohne genannten Ort am Bedienelement mit dem Fokus – dort, wo
    // gerade gehandelt wurde; nicht an Seiten-Rahmen (iframe), großen Flächen oder dem Hinweis selbst
    if (at === undefined) {
      const f = document.activeElement as HTMLElement | null;
      const fits = (el: Element | null | undefined): boolean => !!el && anchorFits(el.getBoundingClientRect(), el.tagName, innerHeight);
      // V179 (Browser-Prüfung): Knopf in einer Meldung (z. B. „Später“ an der Einladung) – die Folgemeldung bleibt am selben Ort
      fromToast = !!f?.closest('.toast');
      if (!f || fromToast) at = null;
      else if (fits(f)) at = f;
      else {
        // V164 (F-214 Rest): Fokus in einer Webseite (iframe) bzw. auf einer großen Fläche (Notiztext, Blatt) –
        // dann am Reiter des Portals bzw. Pads, in dem gehandelt wurde, sonst an dessen Kopfleiste
        const box = f.closest('section[data-panel-id], [data-pad-id]');
        const cand = box?.querySelector('.tab--on, .pad__tab.is-on') ?? box?.querySelector('.win__bar, .pad__head');
        at = cand && fits(cand) ? cand : null;
      }
    }
    const r = at?.isConnected ? at.getBoundingClientRect() : null;
    const pos = r && r.width + r.height > 0 ? { text, top: Math.min(r.bottom + 6, innerHeight - 80), left: Math.max(8, Math.min(r.left, innerWidth - 420)), above: r.top - 6 } : fromToast && lastFlashAt.current ? { ...lastFlashAt.current, text } : null;
    lastFlashAt.current = pos;
    setFlashAt(pos);
    setUndoFor(undo ? text : null);
    const actions = action ? (Array.isArray(action) ? action : [action]) : [];
    setFlashAction(actions.length ? { text, actions } : null);
    flashRun(text, ms);
  }, [flashRun]);
  // V168 (Bild Enrico 18:02): Ein langer Hinweis am Ort lief unten aus dem Fenster – nach dem Zeichnen messen;
  // passt er unter dem Bedienelement nicht, steht er darüber, sonst so tief wie möglich ganz im Fenster
  useLayoutEffect(() => {
    const el = toastRef.current;
    if (!el || !flashAt || flashAt.text !== flash) return;
    const h = el.offsetHeight;
    const top = flashAt.top + h <= innerHeight - 8 ? flashAt.top : flashAt.above - h >= 8 ? flashAt.above - h : Math.max(8, innerHeight - 8 - h);
    el.style.top = `${top}px`;
  }, [flash, flashAt]);
  // V163 (F-214): Meldung am Pad – unter dessen aktivem Reiter; erst nach dem Zeichnen vorhanden (neues Pad)
  const notifyAtPad = useCallback((padId: string, text: string, focusSel?: string) => {
    window.setTimeout(() => {
      const tab = document.querySelector<HTMLElement>(`[data-pad-id="${padId}"] .pad__tab.is-on`);
      notify(text, undefined, false, undefined, tab);
      // A460 (Lehre 350): ohne Tooltip – er läge sonst über dem Kopf des Pads, das gerade entstanden ist
      if (focusSel) focusQuiet(document.querySelector<HTMLElement>(`[data-pad-id="${padId}"] ${focusSel}`));
    }, 60);
  }, [notify]);
  // V50: Hinweise aus Bauteilen ohne eigenen Draht nach oben (Library, Cockpit) – workspace/flash.ts
  useEffect(() => {
    const on = (e: Event) => {
      const r = (e as CustomEvent<FlashRequest>).detail;
      if (r?.text) notify(r.text, r.ms, false, r.action, r.at ? document.querySelector(r.at) : undefined);
    };
    window.addEventListener(FLASH_EVENT, on);
    return () => window.removeEventListener(FLASH_EVENT, on);
  }, [notify]);
  // F-221 (FB4): Feedback aus ⋮ in Portal und Pad – am Knopf des Menüs
  const openFeedbackRef = useRef<(from?: Element | null, kind?: FeedbackKind) => void>(() => {});
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ from?: Element | null; kind?: FeedbackKind }>).detail;
      openFeedbackRef.current(d?.from ?? null, d?.kind);
    };
    window.addEventListener(FEEDBACK_EVENT, on);
    return () => window.removeEventListener(FEEDBACK_EVENT, on);
  }, []);
  // F-203: Touren aus Bauteilen starten (z. B. Knopf „Tour“ in Library und Cockpit „Sources“)
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<TourId>).detail;
      // V54: Tour „Entwickler-Modus“ (Angebot aus der Leiste beim ersten Einschalten)
      if (id === 'dev') {
        window.setTimeout(() => setTour('dev'), 0);
        return;
      }
      // V106 (F-225 Rest): Tour „Projekte“ – im Project Desk, Cockpit bleibt zu
      if (id === 'projects') {
        const auto = tourRequestedAuto();
        setOverview(false);
        // V201 (F-217): der Project Desk stellt für die Tour die Ansicht „Steckbrief“ ein (Kalender, Inside, Import, Instanzen) – kurz warten
        window.setTimeout(() => setTour((x) => (auto && x ? x : 'projects'), auto), 120);
        return;
      }
      // V110 (F-226): Tour „Formulare“ – wo die Formulare gerade offen sind (Project Desk oder Pad)
      if (id === 'forms') {
        const auto = tourRequestedAuto();
        setOverview(false);
        // V201 (F-217): sind keine Formulare offen – im Project Desk stellt er die Ansicht „Formulare“ ein, sonst öffnen sie im Pad
        const open = !!document.querySelector('.pjf .pjf__chapter');
        const desk = !!document.querySelector('.projlayer .pj .pj__viewwheel');
        if (!open && !desk) setWorkPad((w) => w ?? { tab: 'forms' });
        window.setTimeout(() => setTour((x) => (auto && x ? x : 'forms')), open ? 0 : desk ? 160 : 400);
        return;
      }
      // V111 (F-222): Tour „Entscheidungen“ – wo sie gerade offen sind (Projekt, Cockpit oder Pad), sonst im Pad
      if (id === 'decisions') {
        const auto = tourRequestedAuto();
        // V200 (F-217): im Cockpit „Entscheidungen“ läuft die Tour dort – kein Pad dahinter öffnen
        if (!document.querySelector('.dc .dc__stepbar') && !document.querySelector('#overview.is-decisions .dc')) setWorkPad((w) => w ?? { tab: 'decisions' });
        window.setTimeout(() => setTour((x) => (auto && x ? x : 'decisions')), 400);
        return;
      }
      // F-217 (V98): auch „Notizen & Aufgaben“ und „Main Stage“
      // V201 (F-189): auch „Im Web suchen“
      if (id !== 'sources' && id !== 'notes' && id !== 'stage' && id !== 'web') return;
      setOverview(false);
      window.setTimeout(() => setTour(id), 0);
    };
    window.addEventListener(TOUR_EVENT, on);
    return () => window.removeEventListener(TOUR_EVENT, on);
  }, []);

  // F-162: Nach dem Anlegen bietet der Hinweis die Farbwahl an; das neueste Portal steht hinten in der Liste.
  const wsNow = useRef(ws);
  wsNow.current = ws;
  const offerColors = (text: string, id?: string) =>
    !ruleOn(wsNow.current, 'offer') ? notify(text) : notify(text, 8000, false, { label: TINT_TEXT.offer, run: () => setColorsFor(id ?? wsNow.current.panels[wsNow.current.panels.length - 1]?.id ?? null) });
  /**
   * F-163/A502 (Enrico 24.12. 16:48 „Dieses Popup nervt. Das brauchen wir nicht“): Hier fragt nichts mehr nach der Kategorie. Hat Enrico
   * sich für eine Seite schon eine gemerkt (Regel „Seite → Kategorie“), bekommt ein neues Portal sie still. Sonst bleibt es ohne.
   */
  const askedCat = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    const here = ws.panels.filter((p) => (p.win ?? '') === (win ?? ''));
    if (!askedCat.current) {
      // V203 (M9 „Hierher holen“): alle Portale merken, nicht nur die hiesigen – ein Portal, das aus einem anderen Desk
      // herüberkommt, ist nicht neu und behält, was es hat
      askedCat.current = new Map(ws.panels.map((p) => [p.id, domainOf(activeTab(p).url ?? '')]));
      return;
    }
    for (const p of here) {
      const url = activeTab(p).url;
      if (p.category !== undefined || !url) continue;
      // A455: ES-zen ist die eigene App, keine Source – sonst schlüge E-Sources die Kategorie des Portfolios vor (gleiche Domain)
      if (isZen(url)) continue;
      const site = domainOf(url);
      if (askedCat.current.get(p.id) === site) continue;
      askedCat.current.set(p.id, site);
      const sug = suggestCategory(ws, url);
      if (sug?.from === 'site' && sug.id !== undefined) dispatch({ type: 'panelCategory', id: p.id, category: sug.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws.panels]);
  // A464: `zen` nur für ES-zen – `done` läuft erst, wenn der Slot wirklich angelegt ist (nicht bei „kein Platz“ oder „Abbrechen“)
  const newSlot = (side: T.Side, near?: string, zen?: { url: string; back: string; done: () => void }) => {
    const url = zen?.url;
    toSources();
    // F-52: ab der Empfehlung erst nachfragen; dann gleich verteilen – und nur, wenn jedes Portal
    // danach mindestens 240 × 160 Pixel groß bleibt.
    if (view.slots.length + 1 > rec) {
      const n = view.slots.length;
      if (n >= rec * 2) return notify(DESK_LAYOUT_TEXT.fullSlots(rec * 2), 6000);
      const even = distributeIn(addAreaTo(ws, setup, side, near), setup);
      const fits = [...T.rects(viewOf(even, setup).tree).values()].every((r) => r.w * iw - GAP >= PORTAL_MIN_PX.w && r.h * ih - GAP >= PORTAL_MIN_PX.h);
      if (!fits) return notify(DESK_LAYOUT_TEXT.noRoom(PLAN_TEXT.side[side]), 8000);
      return setAsk({
        text: DESK_LAYOUT_TEXT.askMore(n, rec, rec * 2),
        yes: DESK_LAYOUT_TEXT.more,
        back: zen?.back,
        moves: !!zen,
        run: () => {
          dispatch({ type: 'addArea', setup, side, near, url });
          dispatch({ type: 'distribute', setup });
          notify(DESK_LAYOUT_TEXT.small(n + 1, rec), 8000);
          if (!zen) askFresh();
          zen?.done();
        },
      });
    }
    dispatch({ type: 'addArea', setup, side, near, url });
    const text = near ? FIXED_TEXT.slotNew : FIXED_TEXT.slotNewSide(PLAN_TEXT.side[side]);
    if (zen || !askFresh(text)) offerColors(text);
    zen?.done();
  };
  /**
   * A523 (F-290 M3, M4): Das + eines Slots und ein neuer Slot fragen „Neues Portal oder Collection?“. Ohne Collection gibt es nichts zu
   * wählen, dann bleibt es beim neuen Portal. Beim neuen Slot liegt das leere Portal schon da, eine Collection nimmt seinen Platz ein.
   */
  const [slotAsk, setSlotAsk] = useState<{ area: string; panel: string; fresh?: string } | null>(null);
  const [freshAsk, setFreshAsk] = useState<{ had: Set<string>; text: string } | null>(null);
  const askFresh = (text = ''): boolean => {
    if (!ws.portalSets?.length) return false;
    setFreshAsk({ had: new Set(ws.panels.map((p) => p.id)), text });
    return true;
  };
  useEffect(() => {
    if (!freshAsk) return;
    const p = panelsIn(ws.panels, win).find((x) => !freshAsk.had.has(x.id));
    if (!p) return;
    const area = areaOf(viewOf(ws, setup), p.id);
    setFreshAsk(null);
    if (area) setSlotAsk({ area, panel: p.id, fresh: freshAsk.text });
  }, [ws.panels, freshAsk]); // eslint-disable-line react-hooks/exhaustive-deps
  const askAdd = (area: string) => {
    if (slotAsk?.area === area) return setSlotAsk(null);
    const slot = viewOf(ws, setup).slots.find((s) => s.id === area);
    if (!slot || !ws.portalSets?.length || stackFull(ws, setup, area)) return addPanel(area);
    setSlotAsk({ area, panel: slot.front.id });
  };
  /** Das sichtbare + am Slot; steckt es im Überlauf, die Kopfleiste des Portals */
  const slotAskAt = (): Element | null => {
    const id = slotAsk?.panel; if (!id) return null;
    const own = `section[data-panel-id="${id}"]`;
    const seen = (sel: string) => [...document.querySelectorAll(sel)].find((el) => el.getBoundingClientRect().width > 0);
    return seen(`${own} .win__stack-add`) ?? seen(`${own} .stack__add`) ?? seen(`${own} .win__bar .ovf__knob`) ?? seen(`${own} .win__bar`) ?? seen(own) ?? null;
  };
  const closeSlotAsk = (focus: boolean) => {
    const at = slotAskAt(); setSlotAsk(null);
    if (focus) window.setTimeout(() => { const el = at?.matches('button') ? at : at?.querySelector('button'); if (el instanceof HTMLElement) focusQuiet(el); }, 0);
  };
  /** A523: Collection in genau diesen Slot. Liegt sie schon woanders, zieht sie um, „Rückgängig“ steht an ihrem neuen Platz. */
  const placeSetAt = (id: string, t: { win: string; area: string; label?: string }, drop?: string) => {
    const name = setOf(ws, id)?.name ?? ''; const blank = newId();
    const lock = planOpen(ws, id, t.win).live.find((p) => stageLockOf(p.id)?.single);
    if (lock) return notify(STAGE_TEXT.lockedMove);
    const r = PP.placeSet(ws, setup, id, { win: t.win, area: t.area }, { blank, drop });
    if (!r) { const front = viewOf(ws, setup).slots.find((s) => s.id === t.area)?.front.id; const text = SLOT_ASK_TEXT.noRoom(name); return front ? setHint({ id: front, text }) : notify(text, 2000); }
    setOverview(false);
    toSources();
    dispatch({ type: 'portalSetAt', setup, id, spot: { win: t.win, area: t.area }, blank, drop });
    const there = t.win !== win;
    const text = r.undo ? SLOT_ASK_TEXT.moved(name, there ? windowName(ws, t.win) : '', r.pages) : NAMED_TEXT.opened(name, r.pages, !!planOpen(ws, id, t.win).live.length, r.out);
    const undo = r.undo;
    window.setTimeout(() => {
      const p = panelsOfSet(wsNow.current, id, t.win)[0];
      const el = p && document.querySelector<HTMLElement>(`section[data-panel-id="${p.id}"] .win__bar`);
      notify(text, 2000, false, undo ? { label: DESK_DRAG_TEXT.undo, run: () => dispatch({ type: 'deskDropUndo', undo }) } : undefined, el ?? undefined);
      sayLive(text);
      const go = p && document.querySelector<HTMLElement>(`section[data-panel-id="${p.id}"] [role="tab"][aria-selected="true"]`);
      if (go) focusQuiet(go, { preventScroll: true });
    }, 80);
    if (!there) return setSetCall(id);
    if (asGuest()) return switchDesk(t.win);
    if (!openAppWindow(t.win)) notify(POPUP_BLOCKED);
  };

  // F-36: Lesezeichen aus Chrome, Safari, Firefox, Edge (HTML-Datei) übernehmen und die Library so ausgeben.
  const exportBookmarks = async () => {
    if (!ws.bookmarks.length) return notify(APP_TEXT.libEmpty);
    // F-197: „Öffnen in“ mit Symbol gleich mit in die Datei – wer die Library im Browser importiert, hat es dabei
    const icon = await sendIconPng();
    const blob = new Blob([bookmarkFileOf(ws, new Date(), { href: sendCode, title: BOOKMARK_NAME, icon })], { type: 'text/html' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = BOOKMARKS_FILE_NAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    const text = SEND_TEXT.exported(ws.bookmarks.length, BOOKMARKS_FILE_NAME);
    notify(text);
    sayLive(text);
  };
  const chooseBookmarkFile = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0];
    input.value = '';
    if (!chosen) return;
    const html = await chosen.text();
    if (!looksLikeBookmarkFile(html)) {
      setNotice(APP_TEXT.notBookmarks(chosen.name, browserExportLine()));
      return;
    }
    const list = parseBookmarkFile(html);
    if (!list.length) return setNotice(APP_TEXT.noBookmarks(chosen.name));
    setBmImport({ name: chosen.name, list });
  };
  /**
   * F-181: Beim ersten Import zeigt die Tour „Import“ vorher, wie man die Datei im Browser speichert
   * (Teil 1, ohne „gesehen“ – der Rest folgt im Dialog). Nur einmal je Sitzung, nicht in der Testbelegung.
   */
  const [importPre, setImportPre] = useState(false);
  const importBookmarks = () => {
    if (!PROBE && !importPre && tourAutoStart('import')) {
      setImportPre(true);
      return setTour('import', true);
    }
    bookmarkFileRef.current?.click();
  };
  const startImportTour = () => {
    if (!bmImport) setImportPre(true);
    setTour('import');
  };

  /**
   * Neues Panel mit Ampel-Regel (F-26): Hinweis bei 3 (gelb), Grenze bei 5 Panels je Area (F-292).
   * Mit `area` kommt es auf diese Area obendrauf (F-09).
   */
  const addPanel = (area?: string) => {
    // Hinweise nennen das Panel, auf das gestapelt wird – sein Name zeigt, wofür der Nutzer die Area verwendet.
    const frontId = area ? viewOf(ws, setup).arrangement?.areas[area]?.front : undefined;
    const target = frontId ? `„${ws.panels.find((x) => x.id === frontId)?.name ?? ''}“` : APP_TEXT.thisStack;
    if (stackFull(ws, setup, area)) {
      const text = APP_TEXT.stackFull(target, STACK_MAX);
      // F-114: am vorderen Portal des Stacks; ohne bekanntes Portal bleibt es beim Dialog
      return frontId ? setHint({ id: frontId, text }) : setNotice(text);
    }
    const id = newId();
    const probe = addTo(ws, setup, area, id);
    const added = probe.panels[probe.panels.length - 1];
    const arr = viewOf(probe, setup).arrangement;
    const at = areaIn(arr, added.id);
    const after = at ? arr!.areas[at].panels.length : 1;
    dispatch({ type: 'add', setup, area, id });
    offerColors(TINT_TEXT.added(`Portal „${added.name}“`), added.id);
    if (!at) notify(PORTAL_DOCK_TEXT.docked(added.name));
    if (after === STACK_WARN) {
      // F-114: am neuen Portal, das jetzt vorn auf dem Stack liegt
      setHint({
        id: added.id,
        text: APP_TEXT.stackWarn(STACK_WARN, target),
      });
    }
  };

  // Esc beendet Tauschen, Ziehen, Maximieren und Splitscreen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (overview) setOverview(false);
      else if (cleanup.current) cleanup.current();
      else if (swapFrom) setSwapFrom(null);
      else if (mode.kind !== 'area') setMode({ kind: 'area' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [swapFrom, mode, overview]);

  // Geschlossene Panels aus Ansicht und Fokus entfernen.
  useEffect(() => {
    // F-27: Auch Panels, die in ein anderes Fenster gewandert sind, verschwinden hier.
    const exists = (id: string) => mine.some((p) => p.id === id);
    if (mode.kind === 'max' && !exists(mode.id)) setMode({ kind: 'area' });
    if (active && !exists(active)) setActive(mine[0]?.id ?? null);
    if (swapFrom && !exists(swapFrom)) setSwapFrom(null);
    if (hint && !exists(hint.id)) setHint(null);
  }, [mine, mode, active, swapFrom, hint]);

  // Klick in eine eingebettete Seite: Das iframe schluckt das Mausereignis, deshalb
  // erkennen wir den Wechsel am Fokus (Fenster verliert ihn an ein iframe) und fragen
  // danach regelmäßig nach, solange der Fokus in iframes liegt (Wechsel zwischen Panels).
  const activateRef = useRef<(id: string) => void>(() => {});
  useEffect(() => {
    let timer = 0;
    let last: Element | null = null;
    const check = () => {
      const el = document.activeElement;
      if (el === last) return;
      last = el;
      if (!isSeat(el)) return;
      const id = el?.closest<HTMLElement>('[data-panel-id]')?.dataset.panelId;
      if (id) activateRef.current(id);
    };
    const onBlur = () => {
      window.setTimeout(check, 0);
      window.clearInterval(timer);
      timer = window.setInterval(check, 200);
    };
    const onFocus = () => {
      window.clearInterval(timer);
      last = null;
    };
    // A479 (Lehre 401): Mit der Tabulatortaste meldet ein `<webview>` nur „focus“, und nur mit capture
    const onSeat = (e: FocusEvent) => (e.target as Element | null)?.nodeType === 1 && isSeat(e.target as Element) && onBlur();
    window.addEventListener('focus', onSeat, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onSeat, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  /** Startet eine Zeiger-Geste; Bewegen und Loslassen laufen über das ganze Fenster. */
  const track = (onMove: (e: PointerEvent) => void, onUp: (e: PointerEvent, far: FarDrop) => void, cursor?: string, onEnd?: () => void) => {
    cleanup.current?.();
    const up = (e: PointerEvent) => {
      // A484: erst loslassen, dann aufräumen – `done` meldet dem anderen Desk sonst den Abbruch
      const far = deskDrag.drop((late) => onUp(e, late));
      done();
      if (far !== 'wait') onUp(e, far);
    };
    const done = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', up);
      document.body.style.cursor = '';
      document.body.classList.remove('gesture');
      cleanup.current = null;
      deskDrag.off();
      setDraft(null);
      setDrag(null);
      // A485: Esc ließ die Vorschau von Pads und Sheets stehen
      setNoteDrag(null);
      setTearDrag(null);
      onEnd?.();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', up);
    if (cursor) document.body.style.cursor = cursor;
    document.body.classList.add('gesture');
    cleanup.current = done;
  };

  // ---------------------------------------------------------------- F-02 Kanten ziehen

  /**
   * F-207 (V97, M6): Mindestgröße der Main Stage (px). Eine Änderung, die die Stage unter die Mindestgröße
   * schrumpft, gilt nicht; wächst sie (oder war sie schon kleiner, z. B. nach kleinerem Fenster), geht es.
   */
  const stageOk = (before: T.Node | null | undefined, after: T.Node | null | undefined): boolean => {
    const st = notesMode ? undefined : St.ownStage(ws, win, !!binding);
    if (!st || (!st.minW && !st.minH) || !after) return true;
    const ra = T.rects(after).get(st.area);
    if (!ra) return true;
    const rb = before ? T.rects(before).get(st.area) : undefined;
    const a = px(ra);
    const b = rb ? px(rb) : a;
    const c = St.clampToMin(st, a.width, a.height);
    const tooW = c.w > a.width + 1 && a.width < b.width - 0.5;
    const tooH = c.h > a.height + 1 && a.height < b.height - 0.5;
    return !tooW && !tooH;
  };
  const stageSizeSaid = () => {
    const st = St.stageOf(ws, win);
    notify(STAGE_TEXT.lockedSize(st?.minW ?? 0, st?.minH ?? 0));
  };
  /** Anordnung dieses Desks setzen – mit Prüfung der Mindestgröße der Stage. */
  const layoutTo = (tree: T.Node): boolean => {
    if (!stageOk(view.tree, tree)) {
      stageSizeSaid();
      return false;
    }
    dispatch({ type: 'setLayout', setup, tree });
    return true;
  };
  const startResize = (e: ReactPointerEvent, id: string, x: 'left' | 'right' | undefined, y: 'top' | 'bottom' | undefined, cursor: string) => {
    const base = view.tree;
    if (!base || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const x0 = e.clientX;
    const y0 = e.clientY;
    // M6: über die Mindestgröße der Stage hinaus bleibt die Kante am letzten erlaubten Stand stehen
    let ok = base;
    const at = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / iw;
      const dy = (ev.clientY - y0) / ih;
      const t = x && y ? T.resizeCross(base, id, { x, dx, y, dy }, min) : T.resizeEdges(base, id, { x, dx, y, dy }, min);
      if (stageOk(base, t)) ok = t;
      return ok;
    };
    track(
      (ev) => setDraft(at(ev)),
      (ev) => {
        const t = at(ev);
        if (t !== base) dispatch({ type: 'setLayout', setup, tree: t });
      },
      cursor,
    );
  };

  // ---------------------------------------------------------------- F-11 Ziehen: tauschen oder andocken

  const hitTest = (cx: number, cy: number, slots: readonly { id: string; rect: T.FRect }[]): { target: string; zone: T.Zone } | null => {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = cx - box.left;
    const y = cy - box.top;
    // Ganz am Rand der Fläche: an die ganze Arbeitsfläche andocken.
    const edge: [T.Side, number][] = [
      ['left', x],
      ['right', box.width - x],
      ['top', y],
      ['bottom', box.height - y],
    ];
    edge.sort((a, b) => a[1] - b[1]);
    if (edge[0][1] >= -AREA_BAND_PX && edge[0][1] < AREA_BAND_PX) return { target: T.AREA, zone: edge[0][0] };
    for (const s of slots) {
      const r = px(s.rect);
      if (x < r.left || x > r.left + r.width || y < r.top || y > r.top + r.height) continue;
      const u = (x - r.left) / r.width;
      const v = (y - r.top) / r.height;
      const d: [T.Side, number][] = [
        ['left', u],
        ['right', 1 - u],
        ['top', v],
        ['bottom', 1 - v],
      ];
      d.sort((a, b) => a[1] - b[1]);
      return { target: s.id, zone: d[0][1] < EDGE_BAND ? d[0][0] : 'center' };
    }
    return null;
  };

  /**
   * F-207 (V97, M6): „fest im Layout“ – die Main Stage lässt sich nicht verschieben, tauschen oder schließen.
   * Gilt für den Slot; einzelne Portale eines Stacks dürfen gehen, solange der Slot bleibt.
   */
  const fixedStage = (): string | null => {
    const st = St.ownStage(ws, win, !!binding);
    return st?.fixed && !notesMode ? st.area : null;
  };
  const stageLockOf = (panelId: string): { slot: Slot; single: boolean } | null => {
    const area = fixedStage();
    const slot = area ? shownView.slots.find((x) => x.id === area) : undefined;
    return slot && slot.panels.some((m) => m.id === panelId) ? { slot, single: slot.panels.length === 1 } : null;
  };
  const startDrag = (e: ReactPointerEvent, id: string) => {
    if (swapFrom) return;
    const farOk = !notesMode && !projectsMode && windows.open.size > 1;
    if (view.slots.length + view.pads.length < 2 && !farOk) return noTarget(e, NOTES_TREE_TEXT.onlyOneSlot);
    if (id === fixedStage()) return notify(STAGE_TEXT.lockedMove);
    const x0 = e.clientX;
    const y0 = e.clientY;
    const slots = shownView.slots;
    // A536 (P11): Plätze von Pads sind gleichwertige Ziele, Mitte = tauschen, Rand = daneben
    const goals = [...slots, ...shownView.pads];
    const at = e.currentTarget as Element;
    const fixed = fixedStage();
    const what = farOk ? farWhat(slots.find((s) => s.id === id)) : null;
    let started = false;
    let outside = false;
    let last: Drag | null = null;
    track(
      (ev) => {
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX) return;
        if (!started) document.body.style.cursor = 'grabbing';
        started = true;
        outside = !!what && deskDrag.move(what, ev);
        if (outside) return setDrag((last = { id, x: ev.clientX, y: ev.clientY, target: null, zone: null }));
        const hit = hitTest(ev.clientX, ev.clientY, goals);
        const target = hit && hit.target !== id ? hit.target : null;
        last = { id, x: ev.clientX, y: ev.clientY, target, zone: target ? hit!.zone : null, no: !!target && hit!.zone === 'center' && target === fixed };
        setDrag(last);
      },
      (_ev, far) => {
        if (far === 'done') return;
        if (started && outside) return notify(deskDrag.why() ?? DESK_DRAG_TEXT.none, undefined, false, undefined, at);
        // V305: losgelassen ohne Ziel – Meldung am Griff statt Stille
        if (started && !last?.target) return notify(NOTES_TREE_TEXT.noDrop, undefined, false, undefined, at);
        if (last?.target && last.zone) {
          // M6: in die Mitte der festen Stage = tauschen – geht nicht
          if (last.zone === 'center' && last.target === fixedStage()) return notify(STAGE_TEXT.lockedSwap);
          dispatch({ type: 'drop', setup, id, target: last.target, zone: last.zone });
        }
      },
    );
  };

  // ---------------------------------------------------------------- F-28 Aus der Stapel-Leiste ziehen

  /** Area unter dem Zeiger (ohne Randzonen). */
  const slotAt = (cx: number, cy: number, slots: Slot[]): Slot | null => {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = cx - box.left;
    const y = cy - box.top;
    return (
      slots.find((s) => {
        const r = px(s.rect);
        return x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;
      }) ?? null
    );
  };

  /** Panel aus der Stapel-Leiste auf eine andere Area ziehen: Loslassen legt es dort obendrauf. */
  const startStackDrag = (e: ReactPointerEvent, id: string, from: string) => {
    const farOk = !notesMode && !projectsMode && windows.open.size > 1;
    if (swapFrom || (view.slots.length < 2 && !farOk)) return;
    const el = e.currentTarget as Element;
    const meta = ws.panels.find((x) => x.id === id);
    const what: DragWhat | null = farOk && meta && guest?.meta.id !== id && !stageLockOf(id)?.single ? { id, ids: [id], whole: false, name: meta.name, from: setup } : null;
    let outside = false;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const slots = shownView.slots;
    let started = false;
    let last: Drag | null = null;
    track(
      (ev) => {
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX) return;
        if (!started) document.body.style.cursor = 'grabbing';
        started = true;
        outside = !!what && deskDrag.move(what, ev);
        if (outside) return setDrag((last = { id, x: ev.clientX, y: ev.clientY, target: null, zone: null, stack: { from, ok: false, label: '' } }));
        const s = slotAt(ev.clientX, ev.clientY, slots);
        const target = s && s.id !== from ? s : null;
        const ok = !!target && !!tryPlace(ws, setup, [id], target.id);
        const label = target ? areaLabel(ws, target) || target.front.name : '';
        last = { id, x: ev.clientX, y: ev.clientY, target: target?.id ?? null, zone: target ? 'center' : null, stack: { from, ok, label } };
        setDrag(last);
      },
      (_ev, far) => {
        if (far === 'done') return;
        if (started && outside) return notify(deskDrag.why() ?? DESK_DRAG_TEXT.none, undefined, false, undefined, el);
        const d = last;
        if (!d?.target || !d.stack) return;
        const name = ws.panels.find((x) => x.id === id)?.name ?? '';
        if (!d.stack.ok) return notify(APP_TEXT.stackFullDrop(d.stack.label, STACK_MAX));
        dispatch({ type: 'move', ids: [id], from: setup, win, area: d.target });
        notify(APP_TEXT.stackMoved(name, d.stack.label));
      },
    );
  };

  // ---------------------------------------------------------------- F-286 Zwischen Desks ziehen (A484)

  /** Ganzer Slot als Gezogenes; ein Portal, das hier nur zu Gast ist, bleibt. */
  const farWhat = (s: Slot | undefined): DragWhat | null =>
    !s || (guest && s.panels.some((m) => m.id === guest.meta.id)) ? null : { id: s.id, ids: s.panels.map((m) => m.id), whole: true, name: areaLabel(ws, s) || s.front.name, from: setup };
  farTarget.current = {
    hit: (what, x, y) => {
      if (what.pad) return { target: '', zone: 'center', ok: !!padHitFar(what, x, y).drop };
      if (what.tab) return tabHit(what, x, y).hit;
      return notesMode || tasksMode || projectsMode || mode.kind !== 'area' || groupFill ? null : deskHit(ws, what, what.from, setup, hitTest(x, y, shownView.slots), fixedStage());
    },
    why: (what) => {
      if (what.pad) return tasksMode && !ws.pads?.find((p) => p.id === what.pad!.id)?.tasks ? DESK_DRAG_TEXT.onlyTasks : undefined;
      return deskModeNow === 'desk' ? undefined : DESK_DRAG_TEXT.notShown(windowName(ws, win), DESK_MODE_TEXT[deskModeNow]);
    },
    show: (d) => {
      if (!d) return setDrag(null), setTearDrag(null);
      if (d.what.pad) return setTearDrag({ sheet: '', name: d.what.name, x: d.x, y: d.y, ...padHitFar(d.what, d.x, d.y) });
      if (d.what.tab) return setDrag(tabHit(d.what, d.x, d.y).drag);
      setDrag({ id: d.what.id, x: d.x, y: d.y, target: d.hit?.target ?? null, zone: d.hit?.zone ?? null, no: d.hit ? !d.hit.ok : undefined, far: d.what.name, stack: d.hit?.zone === 'center' && !d.what.whole ? { from: '', ok: d.hit.ok, label: '' } : undefined });
    },
    drop: (what, x, y) => {
      if (what.pad) {
        const { drop } = padHitFar(what, x, y);
        const d = drop && padDropOf(what.pad, drop);
        return d && putPad(d, what.name) ? window.focus() : notify(DESK_DRAG_TEXT.nonePad);
      }
      if (what.tab) {
        const at = tabHit(what, x, y).hit;
        return at?.ok && at.tab && putTab(what, setup, at.tab) ? window.focus() : notify(DESK_DRAG_TEXT.noneTab);
      }
      const hit = farTarget.current.hit(what, x, y);
      if (!hit?.ok || !putPortal(what, setup, hit.target, hit.zone)) return notify(DESK_DRAG_TEXT.none);
      window.focus();
    },
  };
  /** A485: Meldung mit „Rückgängig“ am neuen Platz; liegt er in einem anderen Fenster, am Bedienelement mit dem Fokus. */
  const said = (text: string, spot: string, undo: Action, after?: (el: HTMLElement) => void) =>
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(spot);
      notify(text, 2000, false, { label: DESK_DRAG_TEXT.undo, run: () => dispatch(undo) }, el ?? undefined);
      sayLive(text);
      if (el) after?.(el);
    }, 80);
  /** Slot oder Portal aus einem anderen Desk bzw. aus diesem in den Desk `to`. */
  const putPortal = (what: DragWhat, to: ScreenSetup, target: string, zone: T.Zone): boolean => {
    const blank = newId();
    const r = dropOnDesk(ws, what, what.from, to, target, zone, blank);
    if (!r) return false;
    dispatch({ type: 'deskDrop', what, to, target, zone, blank });
    if ((to.win ?? '') === win) setActive(what.ids[0]);
    said(DESK_DRAG_TEXT.done(what.name), `section[data-panel-id="${what.ids[0]}"] .win__bar`, { type: 'deskDropUndo', undo: r.undo });
    return true;
  };

  // ---------------------------------------------------------------- F-286 Schritt 4 (A485): Tabs ziehen

  const tabWhat = (panel: string, id: string): DragWhat | null => {
    const p = ws.panels.find((x) => x.id === panel);
    const t = p?.tabs.find((x) => x.id === id);
    return p && t ? { id: panel, ids: [panel], whole: false, name: tabLabel(t, ws), from: setup, tab: { panel, id, fixed: guest?.meta.id === panel || !!stageLockOf(panel)?.single } } : null;
  };
  /** Wo läge der Tab an dieser Stelle? Z5: Tab-Leiste = in dieses Portal, Rand eines Slots = eigenes Portal. */
  const tabHit = (what: DragWhat, x: number, y: number): { hit: Hit | null; drag: Drag } => {
    const ref = what.tab!;
    const base: Drag = { id: `tab:${ref.id}`, x, y, target: null, zone: null, far: what.name };
    const none = (hint = ''): { hit: null; drag: Drag } => ({ hit: null, drag: { ...base, hint } });
    const box = areaRef.current?.getBoundingClientRect();
    const src = ws.panels.find((p) => p.id === ref.panel);
    const t = src?.tabs.find((q) => q.id === ref.id);
    const el = document.elementFromPoint(x, y);
    if (!box || !src || !t || notesMode || tasksMode || projectsMode || !el?.closest('.area, .gueststage')) return none();
    if (el.closest('[data-pad-id], .dock')) return none(DESK_DRAG_TEXT.tabHint);
    const here = (what.from.win ?? '') === win;
    const bar = el.closest<HTMLElement>('.tabs');
    const host = bar?.closest<HTMLElement>('section[data-panel-id]')?.dataset.panelId;
    const into = (id: string, index: number, r: DOMRect) => {
      const p = ws.panels.find((q) => q.id === id);
      if (!p || t.inspect || blankTab(t)) return none();
      const ok = tabRoom(p);
      const label = ok ? DESK_DRAG_TEXT.tabInto(p.name) : DESK_DRAG_TEXT.tabFull(TAB_MAX);
      return { hit: { target: '', zone: 'center' as const, ok, tab: { kind: 'bar' as const, panel: id, index } }, drag: { ...base, no: !ok, bar: { rect: { left: r.left, top: r.top, width: r.width, height: r.height }, label } } };
    };
    if (bar && host) {
      const tabs = [...bar.querySelectorAll<HTMLElement>('[role="tab"]')].filter((q) => q.getClientRects().length);
      const mids = tabs.map((q) => q.getBoundingClientRect()).map((r) => r.left + r.width / 2);
      const own = here && host === ref.panel;
      const index = tabIndex(mids, x, own ? src.tabs.indexOf(t) : -1);
      if (!own) return into(host, index, bar.getBoundingClientRect());
      const mark = tabs[Math.min(index, tabs.length - 1)]?.getBoundingClientRect() ?? bar.getBoundingClientRect();
      return { hit: { target: '', zone: 'center', ok: true, tab: { kind: 'bar', panel: host, index } }, drag: { ...base, bar: { rect: { left: mark.left, top: mark.top, width: mark.width, height: mark.height }, label: '' } } };
    }
    if (mode.kind !== 'area' || groupFill || t.inspect) return none(DESK_DRAG_TEXT.tabHint);
    // A487: Gast-Portal – seine Tab-Leiste nimmt Tabs auf (oben), ist es leer, auch die Fläche; Ränder hat es hier nicht
    if (guest && el.closest('.gueststage')) return guest.meta.id !== ref.panel && blankPanel(guest.meta) ? into(guest.meta.id, 0, el.closest('.gueststage')!.getBoundingClientRect()) : none(DESK_DRAG_TEXT.tabHint);
    const h = hitTest(x, y, shownView.slots);
    if (!h) return none();
    if (h.zone === 'center') {
      const front = shownView.slots.find((q) => q.id === h.target)?.front;
      const sec = el.closest('section[data-panel-id]');
      return front && sec && front.id !== ref.panel && blankPanel(front) ? into(front.id, 0, sec.getBoundingClientRect()) : none(DESK_DRAG_TEXT.tabHint);
    }
    const at: TabAt = { kind: 'edge', target: h.target, zone: h.zone };
    const ok = !(ref.fixed && src.tabs.length === 1) && !!dropTab(ws, ref, what.from, setup, at, 'probe');
    return ok ? { hit: { ...h, ok, tab: at }, drag: { ...base, target: h.target, zone: h.zone } } : none(DESK_DRAG_TEXT.noRoom);
  };
  const putTab = (what: DragWhat, to: ScreenSetup, at: TabAt): boolean => {
    const id = newId();
    const r = dropTab(ws, what.tab!, what.from, to, at, id);
    if (!r) return false;
    if (what.from.win === to.win) carryPages(what.tab!.panel, r.panel, what.tab!.id);
    dispatch({ type: 'tabDrop', tab: what.tab!, from: what.from, to, at, id });
    if ((to.win ?? '') === win) setActive(r.panel);
    const text = at.kind === 'bar' ? DESK_DRAG_TEXT.tabDone(what.name, ws.panels.find((p) => p.id === r.panel)?.name ?? '') : DESK_DRAG_TEXT.tabOwn(what.name);
    said(text, `section[data-panel-id="${r.panel}"] [role="tab"][aria-selected="true"]`, { type: 'tabDropUndo', undo: r.undo }, (el) => focusQuiet(el, { preventScroll: true }));
    return true;
  };
  const startTabDrag = (e: ReactPointerEvent, panel: string, id: string) => {
    const what = tabWhat(panel, id);
    if (!what || swapFrom) return;
    const el = e.currentTarget as Element;
    const t = ws.panels.find((p) => p.id === panel)!.tabs.find((q) => q.id === id)!;
    const link = t.url ? linkSpot(t.url, NS.sourceForUrl(ws, t.url)?.title || NS.pageTitle(t.url)) : null;
    const farOk = windows.open.size > 1;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let started = false;
    let outside = false;
    let onLink = false;
    let hit: Hit | null = null;
    track(
      (ev) => {
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX * 2) return;
        if (!started) document.body.style.cursor = 'grabbing';
        started = true;
        hit = null;
        outside = farOk && deskDrag.move(what, ev);
        onLink = !outside && !!link?.over(ev.clientX, ev.clientY);
        const plain: Drag = { id: `tab:${id}`, x: ev.clientX, y: ev.clientY, target: null, zone: null, far: what.name };
        if (outside || onLink) return setDrag(plain);
        const h = tabHit(what, ev.clientX, ev.clientY);
        hit = h.hit;
        setDrag(h.drag);
      },
      (ev, far) => {
        if (far === 'done' || !started) return;
        if (onLink) return void link!.drop(ev.clientX, ev.clientY);
        const at = hit?.ok ? hit.tab : undefined;
        if (at?.kind === 'bar' && at.panel === panel) return dispatch({ type: 'moveTab', id: panel, tab: id, to: at.index });
        if (!at || !putTab(what, setup, at)) notify((outside && deskDrag.why()) || DESK_DRAG_TEXT.noneTab, 2000, false, undefined, el);
      },
      undefined,
      () => link?.leave(),
    );
  };

  // ---------------------------------------------------------------- F-286 Schritt 5 (A485, Z7): dieselben Ziele über das Menü

  /** Slot, Portal oder Tab über den Lageplan eines Desks an eine Stelle legen. */
  const placesFor = (what: DragWhat | null): MovePlace[] => {
    if (!what) return [];
    const src = ws.panels.find((p) => p.id === what.ids[0]);
    const lock = what.tab ? what.tab.fixed && src?.tabs.length === 1 : !!stageLockOf(what.ids[0]) && (what.whole || stageLockOf(what.ids[0])!.single);
    return windowList(ws).flatMap((w): MovePlace[] => {
      const here = w.id === win;
      const to = here ? setup : setupOfWindow(ws, w.id);
      const v = to && (here ? shownView : viewOf(ws, to));
      if (!to || !v?.slots.length || (here && (notesMode || tasksMode || projectsMode))) return [];
      const tiles: PlanTile[] = v.slots.map((sl) => ({ id: sl.id, name: areaLabel(ws, sl) || sl.front.name, rect: sl.rect }));
      const own = here ? v.slots.find((sl) => sl.panels.some((m) => m.id === what.ids[0])) : undefined;
      const spot = (pick: PlanPick): { target: string; zone: T.Zone } | null => (pick.zone === 'full' ? (pick.tile ? { target: pick.tile, zone: 'center' } : null) : { target: pick.tile ?? T.AREA, zone: pick.zone });
      const go = (pick: PlanPick, dry: boolean): boolean => {
        const s = spot(pick);
        if (!s || lock || (here && s.zone === 'center' && s.target === own?.id)) return false;
        const { target, zone } = s;
        if (what.tab) {
          const front = v.slots.find((sl) => sl.id === target)?.front;
          const at: TabAt = zone === 'center' ? { kind: 'bar', panel: front?.id ?? '', index: front?.tabs.length ?? 0 } : { kind: 'edge', target, zone };
          return dry ? !!dropTab(ws, what.tab, setup, to, at, 'probe') : putTab(what, to, at);
        }
        if (!here) return dry ? !!dropOnDesk(ws, what, setup, to, target, zone, 'probe') : putPortal(what, to, target, zone);
        if (what.whole || own?.panels.length === 1) {
          if (target === own?.id || (zone === 'center' && target === fixedStage())) return false;
          if (!dry) dispatch({ type: 'drop', setup, id: own!.id, target, zone });
          return true;
        }
        if (dry) return zone === 'center' ? !!tryPlace(ws, setup, what.ids, target) : !!dockAt(ws, setup, what.ids, target, zone);
        dispatch(zone === 'center' ? { type: 'move', ids: what.ids, from: setup, win, area: target } : { type: 'deskDock', setup, id: what.ids[0], target, zone });
        return true;
      };
      const name = windowName(ws, w.id);
      return [
        {
          id: w.id,
          name,
          plan: (done, back) => (
            <SitePlan
              title={DESK_DRAG_TEXT.planTitle(what.name, name)}
              kind={what.tab ? 'tabMove' : what.whole ? 'slotMove' : 'portalMove'}
              tiles={tiles}
              start={{ tile: tiles.find((x) => x.id !== own?.id)?.id ?? tiles[0].id, zone: 'right' }}
              ar={deskAr}
              blocked={(pick) => (go(pick, true) ? null : DESK_DRAG_TEXT.noRoom)}
              edgeFrac={(side) => T.sideShare(v.tree, side)}
              onPreview={here ? setPlanPrev : () => {}}
              onBack={back}
              onPick={(pick) => {
                done();
                if (go(pick, false) && !here) openAppWindow(w.id);
              }}
            />
          ),
        },
      ];
    });
  };

  // ---------------------------------------------------------------- Zentrale Suche (F-34)

  /** Aktives Panel, sonst das erste sichtbare. */
  const currentPanel = (): string | null =>
    (active && ws.panels.some((x) => x.id === active) ? active : null) ?? shownView.slots[0]?.front.id ?? null;

  // ---------------------------------------------------------------- F-206 Schritt 3: Pads

  /** Schwebende Pads dieses Desks (Reihenfolge = Stapel, zuletzt = oben). */
  // V103 (Enrico): Pads aus dem Notes & Docs Desk bleiben dort – Desk- und Project Desk zeigen sie nicht
  // V190 (Enrico 11:52): im Task Desk schweben nur seine Pads, die anderen liegen dort im Dock – und umgekehrt
  // V264 (F-116, Doc V218 B): Arbeit · Feierabend – Uhr im 30-s-Takt, Prüfer fürs Ausblenden (FS3)
  const [awNow, setAwNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setAwNow(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);
  const offF = useMemo(() => AW.offFilter(ws, awNow), [ws, awNow]);
  const awOff = AW.isOff(ws, awNow);
  const awVac = awOff ? AW.vacationNow(ws, awNow) : undefined; // A542: Urlaub
  // V265 (FS3): Listen, Suche, Erinnerungen und Pads sehen im Feierabend nur, was nicht zur Arbeit gehört (allgemein:
  // eine gefilterte Arbeitsfläche statt Einzelprüfungen je Liste); `replace` aus diesen Ansichten holt Ausgeblendetes zurück
  const wsShown = useMemo(() => AW.shownWs(ws, offF), [ws, offF]);
  // Suche zeigt im Feierabend auch keine Portale aus Arbeits-Spaces (nur lesen – kein Zurückschreiben)
  const wsSearch = useMemo(() => (offF ? { ...wsShown, panels: wsShown.panels.filter((p) => !offF.panel(p)), windows: wsShown.windows.filter((w) => !offF.desk(w.id)) } : wsShown), [wsShown, offF]);
  // V266 (allgemeine Regel): Positionen aus gefilterten Listen (Pads, Sheets, Spalten) gelten in der ganzen Liste
  const dispatchShown = (a: Action) => {
    if (!offF) return dispatch(a);
    if (a.type === 'replace' || a.type === 'exchange') return dispatch({ ...a, ws: AW.keepHidden(ws, wsShown, a.ws) });
    for (const x of AW.mapShown(ws, wsShown, a as Action & { type: string; [k: string]: unknown })) dispatch(x as Action);
  };
  // V264 (FS3): Pads aus Arbeits-Spaces ruhen im Feierabend
  const deskPads = deskPadsOn(wsShown, win, !phone && modeOf(deskModes, win, phone) === 'tasks').filter((p) => !p.docked && !offF?.pad(p));
  const slotRectOf = (panelId: string | null) => (panelId ? shownView.slots.find((s) => s.panels.some((m) => m.id === panelId))?.rect : undefined);
  /** F-207 (V97, M4/M9): Lage der Main Stage auf dem Desk (Anteile) – nur im Source Desk. */
  const stageRect = (): T.FRect | undefined => {
    const st = notesMode ? undefined : St.ownStage(ws, win, !!binding);
    return st ? shownView.slots.find((x) => x.id === st.area)?.rect : undefined;
  };
  /** M4: Pad-Platz neben die Stage rücken. */
  const besideStage = (p: PadPlace): PadPlace => {
    const sr = stageRect();
    return sr ? St.avoidStage(p, sr) : p;
  };
  /** P2/P5: ohne Platz über der rechten Hälfte des Slots seines Portals bzw. des aktiven Slots. */
  const padHome = (p?: PadT): PadPlace => besideStage(padHome0(p));
  const padHome0 = (p?: PadT): PadPlace => {
    const r = (p?.from && slotRectOf(p.from)) || slotRectOf(currentPanel());
    const z = r ? zonePlace(r, 'right') : { x: 0.5, y: 0, w: 0.5, h: 1 };
    // V74: Startgröße 520 × 720 px (statt Mindestgröße 260 × 200) – in kleinen Slots ragt das Pad nach links bzw. oben
    const w = Math.min(1, Math.max(z.w, PAD_START.w / iw));
    const h = Math.min(1, Math.max(z.h, PAD_START.h / ih));
    // V271 (Recherche: Seite und Notiz nebeneinander): Passt das Pad neben den Slot, liegt es daneben statt über der
    // Seite – zuerst rechts, sonst links; nur wenn beides nicht geht, wie bisher über der rechten Hälfte.
    if (r && r.w < 0.75) {
      const y = Math.max(0, Math.min(r.y, 1 - h));
      if (r.x + r.w + w <= 1.0001) return { x: r.x + r.w, y, w, h };
      if (r.x - w >= -0.0001) return { x: Math.max(0, r.x - w), y, w, h };
    }
    return { x: Math.max(0, Math.min(z.x + z.w - w, 1 - w)), y: Math.max(0, Math.min(z.y, 1 - h)), w, h };
  };
  // Beim ersten Zeigen bekommt ein Pad seinen Platz fest (danach bleibt es dort, auch wenn Slots wechseln).
  const padsWithout = area.width > 0 ? deskPads.filter((p) => !placeOf(ws, win, p.id)).map((p) => p.id).join() : '';
  useEffect(() => {
    if (!padsWithout) return;
    for (const p of deskPads) if (!placeOf(ws, win, p.id) && !view.pads.some((x) => x.pad === p.id)) dispatch({ type: 'padPlace', desk: win, id: p.id, place: padHome(p) });
  }, [padsWithout]); // eslint-disable-line react-hooks/exhaustive-deps
  const newPad = (focus = true) => {
    const id = newId();
    // F-218 A6 (V92): Platz eines neuen Pads – rechte Hälfte des aktiven Slots (Werk) oder am zuletzt benutzten Platz
    const lastPad = switchOf(ws, 'newPad') === 'last' ? [...deskPads].reverse().find((p) => placeOf(ws, win, p.id)) : undefined;
    const lastPlace = lastPad && placeOf(ws, win, lastPad.id);
    dispatch({ type: 'padNew', desk: win, id, sheet: newId(), place: lastPlace ? besideStage(lastPlace) : padHome() });
    setPadsHidden(false);
    // im Cockpit meldet das Cockpit selbst (Meldung am Ort)
    sayLive(PAD_TEXT.created);
    if (focus) notifyAtPad(id, PAD_TEXT.created, '.nblock__new');
  };

  // ---------------------------------------------------------------- F-210 (V89): Lageplan
  const [planPrev, setPlanPrev] = useState<PlanPreview | null>(null);
  const planSlots: PlanTile[] = baseView.slots.map((sl) => ({ id: sl.id, name: areaLabel(ws, sl) || sl.front.name, rect: sl.rect }));
  const planStart: PlanPick = { tile: shownView.slots.find((sl) => sl.panels.some((m) => m.id === currentPanel()))?.id ?? planSlots[0]?.id ?? null, zone: 'right' };
  const deskAr = iw / ih;
  /** L2: Das Pad nimmt die gewählte Zone genau ein – mindestens 260 × 200 px. */
  const placeFrom = (pick: PlanPick, minW?: number): PadPlace => besideStage(placeFrom0(pick, minW));
  const placeFrom0 = (pick: PlanPick, minW: number = PAD_MIN.w): PadPlace => {
    const r = pickRect(planSlots, pick);
    const w = Math.min(1, Math.max(r.w, minW / iw));
    const h = Math.min(1, Math.max(r.h, PAD_MIN.h / ih));
    return { x: Math.max(0, Math.min(r.x, 1 - w)), y: Math.max(0, Math.min(r.y, 1 - h)), w, h };
  };
  /** M4: Lageplan sperrt Plätze über der Main Stage (Grund am Ort). */
  const padPlanBlocked = (pick: PlanPick): string | null => {
    const sr = stageRect();
    return sr && St.overlaps(placeFrom0(pick), sr) ? STAGE_TEXT.planBlocked : null;
  };
  const padPlan = (title: string, onTake: (pick: PlanPick) => void) => (done: () => void, back: () => void) => (
    <SitePlan title={title} kind="pad" tiles={planSlots} start={planStart} ar={deskAr} blocked={padPlanBlocked} onPreview={setPlanPrev} onBack={back} onPick={(p) => (done(), onTake(p))} />
  );
  const newPadAt = (pick: PlanPick) => {
    const id = newId();
    dispatch({ type: 'padNew', desk: win, id, sheet: newId(), place: placeFrom(pick) });
    setPadsHidden(false);
    const where = PLAN_TEXT.placed(pickName(planSlots, pick, 'pad'));
    sayLive(`${PAD_TEXT.created} ${where}`);
    notifyAtPad(id, `${PAD_TEXT.created} ${where}`, '.nblock__new');
  };
  const movePadTo = (id: string, pick: PlanPick) => {
    dispatch({ type: 'padPlace', desk: win, id, place: placeFrom(pick, padMinW(deskPads.find((p) => p.id === id)?.active)) });
    dispatch({ type: 'padRaise', id });
    sayLive(PLAN_TEXT.placed(pickName(planSlots, pick, 'pad')));
    // A460: auf den aktiven Reiter wie im Notes & Docs Desk – der Kopf selbst nimmt keinen Fokus an
    focusPadHead(id);
  };
  /** NewSlot (L3–L5): Rand eines Slots = daneben (halbiert ihn), Mitte = stapeln, Außenrand = Spalte/Zeile am Desk-Rand. */
  const slotTiles: PlanTile[] = view.slots.map((sl) => ({ id: sl.id, name: areaLabel(ws, sl) || sl.front.name, rect: sl.rect }));
  const slotBlocked = (pick: PlanPick): string | null => {
    if (pick.zone === 'full') {
      if (!pick.tile) return PLAN_TEXT.noWhole;
      return stackFull(ws, setup, pick.tile) ? PLAN_TEXT.slotStackFull : null;
    }
    if (!canAddArea(ws, setup) || view.slots.length >= rec * 2) return PLAN_TEXT.slotFull;
    const r = pickRect(slotTiles, pick, slotShare(pick.zone));
    return r.w * iw - GAP < PORTAL_MIN_PX.w || r.h * ih - GAP < PORTAL_MIN_PX.h ? PLAN_TEXT.slotSmall : null;
  };
  const slotShare = (side: PlanSide) => T.sideShare(view.tree, side);
  const newSlotAt = (pick: PlanPick) => {
    if (pick.zone === 'full') {
      if (!pick.tile) return;
      toSources();
      dispatch({ type: 'add', setup, area: pick.tile });
      return offerColors(PLAN_TEXT.placed(pickName(slotTiles, pick, 'slot')));
    }
    newSlot(pick.zone, pick.tile ?? undefined);
  };
  /** A454 (F-283): ES-zen im gewählten Tab, Portal oder Slot zeigen. Slots gibt es nur im Source Desk – sonst zuerst dorthin. */
  // A463 (Enrico 22.12. 11:17 „vom schwebenden Fenster umschalten“): Aus dem Fenster heraus wandert ES-zen – es schließt sich,
  // sonst wäre die App danach doppelt offen.
  const zenMoved = (float: boolean) => float && setZen({ open: false });
  const openZenFloat = () => (setZen({ open: true, min: false }), setZenFocus((n) => n + 1), sayLive(ZEN_TEXT.opened));
  const zenPad = (float: boolean, at: { pad?: string; place?: PadPlace }) => {
    const id = at.pad ?? newId();
    dispatch({ type: 'padZen', desk: win, id, ...(at.pad ? { pad: at.pad } : { place: at.place ?? padHome() }) });
    setPadsHidden(false);
    zenMoved(float);
    sayLive(ZEN_TEXT.shownPad);
    focusPadHead(id);
  };
  const zenFloatRef = useRef<(pad: string) => void>(() => {});
  zenFloatRef.current = (pad) => (dispatch({ type: 'padCloseSheet', id: pad, sheet: Dc.ZEN_SHEET }), openZenFloat());
  useEffect(() => {
    const on = (e: Event) => zenFloatRef.current((e as CustomEvent<string>).detail);
    window.addEventListener(ZEN_FLOAT_EVENT, on);
    return () => window.removeEventListener(ZEN_FLOAT_EVENT, on);
  }, []);
  /**
   * A464: Fokus auf den Reiter, in dem ES-zen jetzt steht – wie beim Pad. Vorher lag er danach auf irgendeinem Ziel (offene
   * Notiz) oder nirgends. Kommt E-Sources gerade aus einem anderen Desk, entstehen die Portale erst: dann noch einmal suchen.
   */
  const focusZenTab = (id?: string, tries = 6): void =>
    void window.setTimeout(() => {
      const at = id ?? wsNow.current.panels[wsNow.current.panels.length - 1]?.id;
      const tab = document.querySelector<HTMLElement>(`[data-panel-id="${at}"] [role="tab"][aria-selected="true"]`);
      if (tab?.getClientRects().length) return focusQuiet(tab, { preventScroll: true });
      if (tries > 1) return focusZenTab(at, tries - 1);
      focusShown(tab, { preventScroll: true });
    }, 60);
  const zenShow = (float: boolean, id: string, run: () => void, say: string) => {
    zenMoved(float);
    if (deskModeNow !== 'desk') setDeskMode('desk');
    dispatch({ type: 'stackFront', setup, id });
    run();
    setActive(id);
    if (mode.kind === 'max' && mode.id !== id) setMode({ kind: 'max', id });
    sayLive(say);
    focusZenTab(id);
  };
  const zenMenu = (float: boolean) => (
    <ZenMenu
      ws={ws}
      className={float ? 'launcher__btn zenwin__switch' : `tb-zen${zen.open ? ' on' : ''}`}
      phone={phone}
      slots={view.slots.map((sl) => ({ id: sl.id, name: areaLabel(ws, sl) || sl.front.name, panels: sl.panels, full: stackFull(ws, setup, sl.id) }))}
      plan={(close, back) => (
        <SitePlan title={PLAN_TEXT.pickSlot} kind="slot" tiles={slotTiles} start={{ tile: planStart.tile, zone: 'right' }} ar={deskAr} blocked={slotBlocked} edgeFrac={slotShare} onPreview={setPlanPrev} onBack={back} onPick={(p) => (close(), zenAt(float, p))} />
      )}
      pads={(notesMode ? notePads : tasksMode ? [] : deskPads).map((x) => ({ id: x.id, name: padTitle(ws, x), full: x.sheets.length >= PAD_SHEETS_MAX, here: x.sheets.includes(Dc.ZEN_SHEET) }))}
      onPad={(pad) => zenPad(float, { pad })}
      padPlan={notesMode || tasksMode ? undefined : padPlan(ZEN_TEXT.padPlan, (pick) => zenPad(float, { place: placeFrom(pick, padMinW(Dc.ZEN_SHEET)) }))}
      onFloat={float ? undefined : openZenFloat}
      onNewTab={(id) => zenShow(float, id, () => dispatch({ type: 'openBookmark', panel: id, url: ZEN_URL }), ZEN_TEXT.shown(ws.panels.find((x) => x.id === id)?.name ?? ''))}
      onTab={(id, t) => zenShow(float, id, () => (dispatch({ type: 'selectTab', id, tab: t.id }), dispatch({ type: 'setUrl', id, url: ZEN_URL })), ZEN_TEXT.shown(ws.panels.find((x) => x.id === id)?.name ?? ''))}
      onStack={(slot) => zenAt(float, { tile: slot, zone: 'full' })}
      onOutside={(how) => (openOutside(ZEN_URL, how), sayLive(LAUNCHER_TEXT.opensSay('ES-zen', HOW_IN[how])))}
      onHelp={() => setHelpAt({ at: 'zenOpen' })}
    />
  );
  /** Platz aus dem Lageplan: Mitte = neues Portal im Stack dieses Slots, Rand = neuer Slot daneben. */
  const zenAt = (float: boolean, pick: PlanPick) => {
    if (pick.zone !== 'full') {
      // A464: Das Fenster schließt sich erst, wenn der Slot steht – nach „Abbrechen“ wäre ES-zen sonst nirgends mehr offen
      return newSlot(pick.zone, pick.tile ?? undefined, { url: ZEN_URL, back: float ? '.zenwin__switch' : '.toolbar .tb-zen', done: () => (zenMoved(float), focusZenTab()) });
    }
    if (!pick.tile || stackFull(ws, setup, pick.tile)) return;
    zenMoved(float);
    const id = newId();
    if (deskModeNow !== 'desk') setDeskMode('desk');
    dispatch({ type: 'add', setup, area: pick.tile, id });
    dispatch({ type: 'openBookmark', panel: id, url: ZEN_URL });
    // A455: Das Portal heißt wie die App statt „Portal 6“
    dispatch({ type: 'rename', id, name: 'ES-zen' });
    setActive(id);
    sayLive(PLAN_TEXT.placed(pickName(slotTiles, pick, 'slot')));
    focusZenTab(id);
  };
  // V75 (F-215): Notes & Docs Desk – das oberste Pad füllt den Desk; fehlt eins, legt E-Sources es an
  // V76 (Enrico: „Schalte die Notizen in der Mobilansicht vorerst weg“): auf dem Telefon keine Pads, kein NewPad
  // und kein Umschalter – erst alle Funktionen, die Mobilansicht der Notizen kommt später
  // V171 (Enrico 19:45: „Auf dem Smartphone sollte vorerst nur der Notes & Docs Desk verfügbar sein“): auf dem Telefon gibt es
  // die Notizen wieder (ersetzt V76), aber nur den Notes & Docs Desk – kein Desk- und kein Project Desk, kein Umschalt-Rad
  const notesOff = false;
  const notesMode = phone || modeOf(deskModes, win, phone) === 'notes';
  notesModeRef.current = notesMode;
  // V99 (F-206 Schritt 10): Project Desk – Projektliste und Steckbrief füllen den Desk, Pads schweben wie im Source Desk
  const projectsMode = !phone && modeOf(deskModes, win, phone) === 'projects';
  // V189 (F-248, W17): Task Desk – alle Aufgaben-Sheets, Pads schweben wie im Project Desk darüber
  const tasksMode = !phone && modeOf(deskModes, win, phone) === 'tasks';
  // F-207 Stufe 2 (V202, Doc V202 M2/M7/M9/M10/M11): Stage eines anderen Desks hier zu Gast – nur im Source Desk, nicht am Telefon
  const guestRaw = !phone && !notesMode && !tasksMode && !projectsMode ? St.guestStage(ws, win, !!binding) : undefined;
  const guestKey = (() => {
    if (!guestRaw) return undefined;
    const base = win && view.key.startsWith(`${win}/`) ? view.key.slice(win.length + 1) : view.key;
    return guestRaw.home ? `${guestRaw.home}/${base}` : base;
  })();
  const guestMetaId = guestRaw ? St.stageFrontId(ws, guestRaw.home, guestRaw.stage.area, guestKey) : undefined;
  const guestMeta = guestMetaId ? ws.panels.find((x) => x.id === guestMetaId) : undefined;
  /** M9: Heimat-Desk in eigenem Fenster offen – hier keine Kopie, nur die Leiste */
  const guestApart = !!guestRaw && !!guestMeta && windows.open.has(guestRaw.home);
  /** M8: Solo/⤢ zeigt nur das gezeigte Portal */
  const guest =
    guestRaw && guestMeta && !guestApart && mode.kind !== 'max'
      ? { home: guestRaw.home, stage: guestRaw.stage, meta: guestMeta, share: guestRaw.stage.share ?? { side: 'left' as const, f: 0.6 }, homeName: windowName(ws, guestRaw.home) }
      : undefined;
  /** M8: in 2 × 2 und 2 zählt die Gast-Stage als ein Platz */
  const splitCount = (n: number) => (guest ? Math.max(1, n - 1) : n);
  tasksModeRef.current = tasksMode;
  const deskModeNow: DeskMode = notesMode ? 'notes' : tasksMode ? 'tasks' : projectsMode ? 'projects' : 'desk';
  /** F-221 (FB4–FB6): Feedback öffnen – am Knopf/Menü `from`, Ort und Gerät automatisch, nichts aus Inhalten. */
  const openFeedback = (from?: Element | null, kind?: FeedbackKind) => {
    const at = from ?? document.activeElement;
    const r = from?.getBoundingClientRect();
    const deskName = win ? ws.windows.find((w) => w.id === win)?.name ?? '' : '';
    // aus der Kopfleiste: Ansicht = was im Hauptbereich steht (z. B. Projektliste, Pad, Portal)
    const here = domPlace(at instanceof Element ? at : null);
    const main = document.querySelector('main');
    const inBar = at instanceof Element && !!at.closest('header, [role="banner"]');
    const view = here.view && !inBar ? here.view : mainView(main) ?? here.view;
    const place: FeedbackPlace = { mode: FEEDBACK_TEXT.modes[deskModeNow], desk: deskName, ...here, ...(view ? { view } : {}) };
    const env = fbEnvOf({
      ua: navigator.userAgent,
      device: deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1),
      screen: { w: screen.width, h: screen.height },
      win: { w: innerWidth, h: innerHeight },
    });
    setFbAt({ anchor: r ? { top: r.top, left: r.left, bottom: r.bottom, right: r.right } : null, place, env, ...(kind ? { kind } : {}) });
  };
  openFeedbackRef.current = openFeedback;
  /** `quiet`: ohne eigene Meldung, wenn der Auslöser den Wechsel selbst ansagt (A506) */
  const setDeskMode = (m: DeskMode, quiet = false) => {
    const next = withMode(deskModes, win, m);
    setDeskModes(next);
    saveModes(next);
    if (m === 'notes' || m === 'tasks') setPadsHidden(false);
    if (quiet) return;
    const text = m === 'notes' ? DESK_MODE_TEXT.nowNotes : m === 'tasks' ? DESK_MODE_TEXT.nowTasks : m === 'projects' ? DESK_MODE_TEXT.nowProjects : DESK_MODE_TEXT.nowDesk;
    // am Rad „Sources · Notes & Docs · Tasks · Projects“ (Kopfleiste bzw. Menü), sonst am bedienten Element
    const wheel = [...document.querySelectorAll<HTMLElement>('.tb-mode')].find((el) => el.offsetParent !== null);
    notify(text, undefined, false, undefined, wheel ?? (document.activeElement !== document.body ? document.activeElement : null));
    sayLive(text);
  };
  /**
   * A486 (Enrico 23.12. 18:48 „Der hat die in Sources angelegt“): Slots und Portale gibt es nur in „Sources“. Wer sie aus
   * einer anderen Ansicht anlegt, kommt zuerst dorthin – sonst entstünden sie unsichtbar dahinter.
   */
  const toSources = () => {
    if (!phone && deskModeNow !== 'desk') setDeskMode('desk');
  };
  // V160 (Entscheidung V159 „Portale“, P7): Knopf im leeren Tab „Notes & Docs Desk öffnen“ bzw. „Project Desk öffnen“
  const setDeskModeRef = useRef(setDeskMode);
  setDeskModeRef.current = setDeskMode;
  useEffect(() => {
    const on = (e: Event) => {
      const m = (e as CustomEvent<string>).detail;
      if (isDeskMode(m) && m !== 'desk') setDeskModeRef.current(m);
    };
    window.addEventListener('esource:deskmode', on);
    return () => window.removeEventListener('esource:deskmode', on);
  }, []);
  /** V106 (F-225 Rest): Tour „Projekte“ aus Hilfe/Suche – wechselt erst in den Project Desk. */
  const openProjectsTour = () => {
    setOverview(false);
    if (!projectsMode && !phone) setDeskMode('projects');
    window.setTimeout(() => setTour('projects'), projectsMode ? 0 : 400);
  };
  // V110 (F-226 G2, F-222 E1-C): Formulare/Entscheidungen im Pad im Vollbild
  const [workPad, setWorkPad] = useState<WorkPadOpen | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      setOverview(false);
      setWorkPad({ ...(e as CustomEvent<WorkPadOpen>).detail });
    };
    window.addEventListener(WORKPAD_EVENT, on);
    return () => window.removeEventListener(WORKPAD_EVENT, on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // V108 (F-222 E2): „Öffnen“ an einer vorbereiteten Entscheidung – Cockpit „Entscheidungen“ mit ihr
  useEffect(() => {
    const on = (e: Event) => openDecisionRef.current((e as CustomEvent<string>).detail);
    window.addEventListener(DECISION_EVENT, on);
    return () => window.removeEventListener(DECISION_EVENT, on);
  }, []);
  // V107 (F-225 P8, R7): „Öffnen“ an Risiko/Änderung aus einer Meldung – in den Project Desk wechseln
  useEffect(() => {
    const on = () => {
      setOverview(false);
      if (!projectsMode && !phone) setDeskMode('projects');
    };
    window.addEventListener(STEER_EVENT, on);
    return () => window.removeEventListener(STEER_EVENT, on);
  }, [projectsMode, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  // V146 (F-232 P10): Adresse aus dem QR-Code eines Blatts (?projekt=…&blatt=…&zeile=…) – einmal beim Start in den Project Desk
  const toProject = useRef(false); // A446: Wechsel in den Project Desk steht an – sonst lag beim allerersten Öffnen ein neues, leeres Notizblock-Pad über dem Blatt
  useEffect(() => {
    const l = parseProjectLink(window.location.search);
    if (!l) return;
    window.history.replaceState(window.history.state, '', withoutProjectLink(window.location.href));
    // A445: Am iPhone gibt es den Project Desk nicht – dort öffnet das Blatt im Pad (vorher geschah nach dem Scannen nichts)
    if (phone) return openWorkPad({ tab: 'forms', project: l.project, form: l.form ?? 'charter', row: l.row });
    holdProjectLink(l);
    toProject.current = notesMode;
    window.dispatchEvent(new CustomEvent(STEER_EVENT));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // V81 (D12): im Notes & Docs Desk gibt es kein Dock – dort zählen alle Pads, auch die aus dem Dock
  const allPads = padsOn(wsShown, win).filter((p) => !offF?.pad(p)); // V264 (FS3); V265: Pads ohne ruhende Sheets
  // V245 (F-261, Enrico 19:05): der Notes & Docs Desk („Notes & Docs“) zeigt nur seine eigenen Pads – Aufgaben-Pads des
  // Task Desks (`tasks`) erscheinen dort nicht mehr an gleicher Stelle
  const notePads = allPads.filter((p) => !p.tasks);
  // V265 (FS3): ausgeblendete Pads dieses Desks – ist im Feierabend keins mehr zu sehen, steht ein Hinweis am Ort
  const offPadsHere = (() => {
    if (!offF || !(notesMode || tasksMode)) return null;
    const off = padsOn(ws, win).filter((p) => offF.pad(p) && (notesMode ? !p.tasks : !!p.tasks));
    const shownCount = notesMode ? notePads.length : allPads.filter((p) => !!p.tasks).length;
    return off.length && !shownCount ? { count: off.length, space: AW.offSpaceOfPad(ws, off[0], awOff) } : null;
  })();
  // V191 (F-250, Doc V190 L1–L6): Task Desk wie der Notes & Docs Desk – die Aufgaben-Pads liegen gekachelt im eigenen
  // Teilungsbaum (Aufgaben-Layouts, `deskNotes[desk].tasks`); Kanten ziehen, Rad „Ansicht“, „Gleich verteilen“ wie dort
  const tileMode = notesMode || tasksMode;
  const tilePads = notesMode ? notePads : tasksMode ? deskPads : [];
  const tileRealm: NL.LayoutRealm = tasksMode ? 'tasks' : 'notes';
  useEffect(() => {
    // V265 (FS3): ruhen im Feierabend Pads dieses Desks, steht statt eines neuen leeren Pads der Hinweis am Ort (mit „Neues Pad“)
    if (toProject.current) { toProject.current = false; return; }
    if (notesMode && notePads.length === 0 && !offPadsHere) dispatch({ type: 'padNew', desk: win, id: newId(), sheet: newId(), place: padHome(), filler: true });
  }, [notesMode, notePads.length, win, !!offPadsHere]); // eslint-disable-line react-hooks/exhaustive-deps
  // V103 (Enrico): Pads gehören zu dem Modus, in dem sie geöffnet wurden. Neu im Notes & Docs Desk = nur dort;
  // im Desk- oder Project Desk neu geöffnet bzw. ein Sheet darin geöffnet = gehört (wieder) zum Desk.
  const padSnap = useRef<{ win: string; pads: Map<string, string>; top?: string } | null>(null);
  useEffect(() => {
    const cur = new Map(allPads.map((p) => [p.id, `${p.active}|${p.sheets.join()}`]));
    const prev = padSnap.current;
    padSnap.current = { win, pads: cur, top: allPads.at(-1)?.id };
    if (!prev || prev.win !== win) return;
    const fresh = allPads.filter((p) => !prev.pads.has(p.id));
    if (notesMode) {
      const ids = fresh.filter((p) => !p.notes && !p.docked).map((p) => p.id);
      if (ids.length) dispatch({ type: 'padNotes', ids, on: true });
    } else {
      // geändertes Sheet oder nach oben geholt (z. B. Suche öffnet eine Notiz in diesem Pad)
      const top = allPads.at(-1)?.id;
      const raised = top && top !== prev.top ? top : null;
      const touched = allPads.filter((p) => prev.pads.has(p.id) && (prev.pads.get(p.id) !== cur.get(p.id) || p.id === raised));
      const ids = [...fresh, ...touched].filter((p) => p.notes).map((p) => p.id);
      if (ids.length) dispatch({ type: 'padNotes', ids, on: false });
      // V190 (Enrico 11:52): im Task Desk geöffnet = gehört dorthin, in Source/Project Desk geöffnet = wieder dorthin
      const move = [...fresh, ...touched].filter((p) => !p.docked && (tasksMode ? !p.tasks : !!p.tasks)).map((p) => p.id);
      if (move.length) dispatch({ type: 'padTasks', ids: move, on: tasksMode });
    }
  }, [allPads, notesMode, tasksMode, win]); // eslint-disable-line react-hooks/exhaustive-deps
  const FULL = { x: 0, y: 0, w: 1, h: 1 };
  // V87 (Enrico): Vollbild je Pad (in beiden Modi) – Knopf im Kopf des Pads, zurück zur Übersicht
  const [fullPad, setFullPad] = useState<string | null>(null);
  const fullOn = fullPad && (notesMode ? notePads : deskPads).some((x) => x.id === fullPad) ? fullPad : null;
  const toggleFull = (id: string, name: string) => {
    const on = fullOn !== id;
    setFullPad(on ? id : null);
    if (on) dispatch({ type: 'padRaise', id });
    sayLive(on ? PAD_TEXT.fullNow(name) : PAD_TEXT.fullBack);
  };
  // V87 (Enrico): im Notes & Docs Desk alle Pads verteilt im Raster, feste Reihenfolge (nicht nach „oben“)
  const noteOrder = [...tilePads].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const padOrder = [...deskPads].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  // ---------------------------------------------------------------- F-210 Schritt 4 (V90): Notes & Docs Desk als Baum (F1–F5)
  // Pads liegen lückenlos im Teilungsbaum wie Slots; seit V91 (Z2) liegt der Baum im aktiven Notizen-Layout je Bildschirm.
  const noteMin: T.Min = { w: Math.min(1, PAD_MIN.w / iw), h: Math.min(1, PAD_MIN.h / ih) };
  const noteKey = linesKey(setup.cls, setup.orientation);
  const storedNotes = NT.noteTreeOf(tasksMode ? NL.realmWs(ws, win, 'tasks') : ws, win, noteKey);
  // V192 (F-250 L6): Main Stage im Task Desk – Blatt `@stage` im Baum, solange ihr Inhalt da ist
  const taskStage0 = tasksMode ? TS.taskStageOf(ws, win) : undefined;
  const taskStage = taskStage0 && TS.stageAlive(ws, win, taskStage0) ? taskStage0 : undefined;
  // F3: ein neues Pad kommt rechts neben das zuletzt aktive Pad, das schon im Baum liegt
  const noteNear = [...tilePads].reverse().find((p) => storedNotes && T.hasLeaf(storedNotes, p.id))?.id;
  const noteSync = NT.syncNoteTree(storedNotes, [...(taskStage ? [TS.STAGE_LEAF] : []), ...noteOrder.map((p) => p.id)], { near: noteNear, min: noteMin, aspect: deskAr, ...(taskStage ? { keep: TS.STAGE_LEAF } : {}) });
  const [noteDraft, setNoteDraft] = useState<T.Node | null>(null);
  const noteTree = noteDraft ?? noteSync.tree;
  const noteRects = T.rects(noteTree);
  // V111 (Enrico: „der View Button geht dort auch nicht“): View im Notes & Docs Desk – Dashboard (alle Pads im Baum),
  // 2 × 2, 2 oder Solo, jeweils ab dem obersten (zuletzt benutzten) Pad in Lesereihenfolge; der Baum bleibt unverändert
  const [notesView, setNotesView0] = useState<ViewKind>('area');
  // V112 (Enrico: „Wenn ich im Notes & Docs Desk auf ein Pad klicke … wechseln dann die Fenster ihre Position“): Die View
  // beginnt bei dem Pad, das beim Umschalten oben war – ein Klick aktiviert danach nur noch und rotiert nichts
  const [viewStart, setViewStart] = useState<string | undefined>(undefined);
  // V198 (offen seit V195 „Task Desk Solo mit Stage: Pads nur über einen View-Wechsel erreichbar“): in Solo wählt das
  // Rad „Zeigt“, was den Desk füllt – Main Stage oder ein Pad; leer = wie bisher (Stage, sonst das oberste Pad)
  const [soloPick, setSoloPick] = useState<string | undefined>(undefined);
  const setNotesView = (v: ViewKind) => (setViewStart(tilePads.at(-1)?.id), setSoloPick(undefined), setNotesView0(v));
  // V111 (Enrico: „im 2 × 2 Modus sind auch keine Anfasser da“): View-Stellungen sind ein eigener kleiner Baum mit
  // Kanten und Anfassern; Ziehen ändert nur diese Ansicht (bis zum Wechsel), die Anordnung im Dashboard bleibt
  const [viewOver, setViewOver] = useState<{ key: string; tree: T.Node } | null>(null);
  const [viewDraft, setViewDraft] = useState<T.Node | null>(null);
  const noteViewTree: { key: string; tree: T.Node } | null = (() => {
    // V172 (V75 D12 „das oberste Pad füllt den Desk“; Telefon 390 px zeigte zwei Pads à 195 px): auf dem Telefon immer
    // Solo mit dem obersten Pad – gewechselt wird über das Rad „Pad“ an der Stelle von View
    const nv: ViewKind = phone ? 1 : notesView;
    if (!tileMode || nv === 'area' || !noteSync.tree) return null;
    const order = T.readingOrder(noteSync.tree).filter((id) => tilePads.some((x) => x.id === id));
    // V195 (offen seit V192): Die Main Stage bleibt auch in 2 × 2, 2 und Solo sichtbar – sie steht immer zuerst
    // (oben links bzw. links), Solo zeigt nur sie; die Pads rotieren wie bisher dahinter. Telefon wie bisher.
    const pin = !!taskStage && !phone && T.hasLeaf(noteSync.tree, TS.STAGE_LEAF);
    if (!order.length && !pin) return null;
    const top = !phone && viewStart && order.includes(viewStart) ? viewStart : tilePads.at(-1)?.id;
    const start = Math.max(0, top ? order.indexOf(top) : 0);
    const solo = nv === 1 && !phone && soloPick && (order.includes(soloPick) || (pin && soloPick === TS.STAGE_LEAF)) ? soloPick : undefined;
    const ids = solo ? [solo] : [...(pin ? [TS.STAGE_LEAF] : []), ...order.slice(start), ...order.slice(0, start)].slice(0, nv);
    const key = `${nv}:${ids.join(',')}`;
    if (viewDraft && viewOver?.key === key) return { key, tree: viewDraft };
    if (viewOver?.key === key) return viewOver;
    const leaf = (id: string): T.Node => ({ id });
    const pair = (a: T.Node, b: T.Node | undefined, dir: T.Dir): T.Node => (b ? { dir, children: [a, b], sizes: [0.5, 0.5] } : a);
    // 2 × 2: zwei Spalten mit je zwei Pads – Reihenfolge oben links, oben rechts, unten links, unten rechts
    const tree =
      ids.length === 1
        ? leaf(ids[0])
        : notesView === 4 && ids.length > 2
          ? pair(pair(leaf(ids[0]), ids[2] ? leaf(ids[2]) : undefined, 'col'), pair(leaf(ids[1]), ids[3] ? leaf(ids[3]) : undefined, 'col'), 'row')
          : pair(leaf(ids[0]), leaf(ids[1]), 'row');
    return { key, tree };
  })();
  const noteViewRects: Map<string, T.FRect> | null = noteViewTree ? T.rects(noteViewTree.tree) : null;
  const noteName = (id: string) => {
    if (id === TS.STAGE_LEAF) return TASK_STAGE_TEXT.word;
    const p = allPads.find((x) => x.id === id);
    return (p && viewById(ws, p.active)?.name) || TERMS.pad.split(' =')[0];
  };
  // V198: Auswahl für das Rad „Zeigt“ (nur View Solo, nicht auf dem Telefon – dort gilt das Rad „Pad“)
  const soloChoices: string[] =
    tileMode && !phone && notesView === 1 && noteSync.tree
      ? [...(taskStage && T.hasLeaf(noteSync.tree, TS.STAGE_LEAF) ? [TS.STAGE_LEAF] : []), ...T.readingOrder(noteSync.tree).filter((id) => tilePads.some((x) => x.id === id))]
      : [];
  // V210 (Enrico 30.11.): Platz für „Zeigt“ immer frei halten, wenn Solo mehr als eines zeigen könnte – sonst verspringt die Leiste
  const soloSpace = tileMode && !phone && tilePads.length + (taskStage ? 1 : 0) > 1;
  const soloNow = (noteViewTree && T.leaves(noteViewTree.tree)[0]) ?? soloChoices[0] ?? '';
  // V219 (Enrico 30.11.: „Wenn man durch die Desks schaltet, verspringen die Elemente“): Das Rad „Zeigt“ hängt außen links
  // am View-Rad und nimmt keinen Platz in der Leiste. Nur wenn es dort an die Desk-Knöpfe links stößt, läuft es im Fluss mit;
  // geprüft wird nach dem Zeichnen und nach jeder Größenänderung des Fensters neu
  const viewGroupRef = useRef<HTMLSpanElement>(null);
  const [soloFlow, setSoloFlow] = useState(false);
  useEffect(() => {
    const reset = () => setSoloFlow(false);
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);
  useLayoutEffect(() => {
    if (soloFlow) return;
    const id = requestAnimationFrame(() => {
      const group = viewGroupRef.current;
      const box = group?.querySelector<HTMLElement>(':scope > .tb-solobox:not(.tb-solobox--space)');
      const brand = group?.closest('.toolbar, header')?.querySelector<HTMLElement>('.brand');
      if (!box || !brand || getComputedStyle(box).position !== 'absolute') return;
      const right = Math.max(0, ...Array.from(brand.children, (c) => c.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => r.right));
      if (box.getBoundingClientRect().left < right + 8) setSoloFlow(true);
    });
    return () => cancelAnimationFrame(id);
  });
  // V198: ein Pad, das in Solo nach vorn kommt (neu angelegt, aus Dock oder Cockpit geholt), füllt den Desk –
  // vorher blieb es hinter der Main Stage unsichtbar
  const soloTop = tilePads.at(-1)?.id;
  const soloTopWas = useRef(soloTop);
  useEffect(() => {
    const was = soloTopWas.current;
    soloTopWas.current = soloTop;
    if (soloTop && was !== soloTop && notesView === 1 && soloChoices.includes(soloTop)) setSoloPick(soloTop);
  }, [soloTop]); // eslint-disable-line react-hooks/exhaustive-deps
  const noteAdd = tileMode && noteSync.added && iw > 0 ? `${tileRealm}:${T.leaves(noteSync.tree).join()}` : '';
  useEffect(() => {
    if (noteAdd) dispatch({ type: 'noteTree', desk: win, tree: noteSync.tree, key: noteKey, realm: tileRealm });
  }, [noteAdd]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveNotes = (t: T.Node | null) => dispatch({ type: 'noteTree', desk: win, tree: t, key: noteKey, realm: tileRealm });
  // A461 (Lehre 350): ohne Tooltip – er lag sonst über dem Pad, das gerade erst angekommen ist
  const focusPadHead = (id: string) =>
    window.setTimeout(() => {
      const tab = document.querySelector<HTMLElement>(`[data-pad-id="${id}"] .pad__tab.is-on`);
      if (tab?.getClientRects().length) focusQuiet(tab);
      else focusShown(tab);
    }, 60);
  /** Ränder mit einer Grenze zum Nachbarn (am Desk-Rand gibt es nichts zu ziehen). */
  const noteGrips = (id: string): PadEdge[] => {
    const live = noteViewTree?.tree ?? noteTree;
    if (!live) return [];
    const can = (side: T.Side) => T.canResize(live, id, side);
    const out: PadEdge[] = [];
    if (can('top')) out.push('n');
    if (can('bottom')) out.push('s');
    if (can('right')) out.push('e');
    if (can('left')) out.push('w');
    if (can('right') && can('bottom')) out.push('se');
    return out;
  };
  /** A534: Anfasser an jeder Kreuzung, auch wenn dort kein Pad seine rechte untere Ecke hat */
  const noteCross = T.junctions(noteViewTree?.tree ?? noteTree);
  const startNoteResize = (e: ReactPointerEvent, id: string, edge: PadEdge | { x: 'left' | 'right'; y: 'top' | 'bottom' }) => {
    const inView = noteViewTree;
    const base = inView?.tree ?? noteTree;
    if (!base) return;
    e.preventDefault();
    e.stopPropagation();
    const at0 = typeof edge === 'object' ? edge : null;
    const x = at0 ? at0.x : edge === 'e' || edge === 'se' ? 'right' : edge === 'w' || edge === 'nw' ? 'left' : undefined;
    const y = at0 ? at0.y : edge === 's' || edge === 'se' ? 'bottom' : edge === 'n' || edge === 'nw' ? 'top' : undefined;
    const x0 = e.clientX;
    const y0 = e.clientY;
    // V111 (Enrico: „Man kann noch immer nicht alle gleichzeitig in der Größe anpassen“): die ganze durchgehende Linie
    // geht mit – alle Kanten auf derselben Höhe bzw. Breite, auch über Spalten und Zeilen hinweg
    const at = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / iw;
      const dy = (ev.clientY - y0) / ih;
      return x && y ? T.resizeCross(base, id, { x, dx, y, dy }, noteMin) : T.resizeAligned(base, id, { x, dx, y, dy }, noteMin);
    };
    track(
      (ev) => (inView ? setViewDraft(at(ev)) : setNoteDraft(at(ev))),
      (ev) => {
        if (inView) {
          setViewOver({ key: inView.key, tree: at(ev) });
          setViewDraft(null);
        } else {
          saveNotes(at(ev));
          setNoteDraft(null);
        }
      },
      x && y ? 'nwse-resize' : x ? 'ew-resize' : 'ns-resize',
    );
  };
  // F1: Kopf ziehen = an ein anderes Pad andocken (Rand) bzw. tauschen (Mitte), ganz am Rand = über die ganze Fläche
  const [noteDrag, setNoteDrag] = useState<Drag | null>(null);
  const noteHit = (cx: number, cy: number, rs: Map<string, T.FRect>): { target: string; zone: T.Zone } | null => {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = cx - box.left;
    const y = cy - box.top;
    const edge: [T.Side, number][] = [
      ['left', x],
      ['right', box.width - x],
      ['top', y],
      ['bottom', box.height - y],
    ];
    edge.sort((a, b) => a[1] - b[1]);
    if (edge[0][1] >= -AREA_BAND_PX && edge[0][1] < AREA_BAND_PX) return { target: T.AREA, zone: edge[0][0] };
    for (const [id, fr] of rs) {
      const r = px(fr);
      if (x < r.left || x > r.left + r.width || y < r.top || y > r.top + r.height) continue;
      const u = (x - r.left) / r.width;
      const v = (y - r.top) / r.height;
      const d: [T.Side, number][] = [
        ['left', u],
        ['right', 1 - u],
        ['top', v],
        ['bottom', 1 - v],
      ];
      d.sort((a, b) => a[1] - b[1]);
      return { target: id, zone: d[0][1] < EDGE_BAND ? d[0][0] : 'center' };
    }
    return null;
  };
  /** V302 (allgemeine Regel): Ziehen ohne mögliches Ziel bleibt nicht still – nach dem ersten Stück Weg eine Meldung am Ort */
  const noTarget = (e: ReactPointerEvent, text: string) => {
    const x0 = e.clientX;
    const y0 = e.clientY;
    const at = e.currentTarget as Element;
    let told = false;
    track(
      (ev) => {
        if (told || Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX) return;
        told = true;
        notify(text, undefined, false, undefined, at);
      },
      () => {},
    );
  };
  const startNoteDrag = (e: ReactPointerEvent, id: string) => {
    const base = noteTree;
    if (e.button !== 0 || !base) return;
    const pad = allPads.find((p) => p.id === id);
    const what = pad ? padWhat(pad, e.clientX, e.clientY) : null;
    if (T.isLeaf(base) && !what) return noTarget(e, NOTES_TREE_TEXT.onlyOne);
    let outside = false;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const rs = T.rects(base);
    const at = e.currentTarget as Element;
    let started = false;
    let last: Drag | null = null;
    track(
      (ev) => {
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX) return;
        if (!started) document.body.style.cursor = 'grabbing';
        started = true;
        outside = !!what && deskDrag.move(what, ev);
        const hit = outside ? null : noteHit(ev.clientX, ev.clientY, rs);
        const ok = !!hit && hit.target !== id && !(hit.target === T.AREA && hit.zone === 'center');
        last = { id, x: ev.clientX, y: ev.clientY, target: ok ? hit.target : null, zone: ok ? hit.zone : null };
        setNoteDrag(last);
      },
      (_ev, far) => {
        if (far === 'done') return;
        if (started && outside) return notify(deskDrag.why() ?? DESK_DRAG_TEXT.nonePad, 2000, false, undefined, at);
        const d = last;
        // V305: losgelassen ohne Ziel – Meldung am Pad-Kopf statt Stille
        if (started && !d?.target) return notify(NOTES_TREE_TEXT.noDrop, undefined, false, undefined, at);
        if (!d?.target || !d.zone) return;
        const t = T.drop(base, id, d.target, d.zone);
        if (t === base) return;
        saveNotes(t);
        const where = d.target === T.AREA ? PLAN_TEXT.notesEdge(d.zone as T.Side) : d.zone === 'center' ? PLAN_TEXT.notesSwap(noteName(d.target)) : PLAN_TEXT.notesNext(noteName(d.target), d.zone);
        sayLive(NOTES_TREE_TEXT.docked(where));
        focusPadHead(id);
      },
    );
  };
  const noteSwap = (id: string, dir: PadSide) => {
    if (!noteTree) return;
    const r = NT.swapToward(noteTree, id, dir);
    if (!r) return sayLive(NOTES_TREE_TEXT.noNeighbour);
    saveNotes(r.tree);
    sayLive(NOTES_TREE_TEXT.swapped(noteName(id), noteName(r.with)));
  };
  const noteEdge = (id: string, dir: PadSide) => {
    if (!noteTree) return;
    const t = sizeStep(noteTree, id, { kind: 'edge', dir, other: false }, noteMin);
    if (t === noteTree) return sayLive(NOTES_TREE_TEXT.noBorder);
    saveNotes(t);
    const r = T.rects(t).get(id);
    if (r) sayLive(NOTES_TREE_TEXT.sized(Math.round(r.w * iw), Math.round(r.h * ih)));
  };
  /** F1: „Gleich verteilen“ – im Notes & Docs Desk für die Pads (gleicher Knopf, gleiche Taste wie bei Slots, NF-08). */
  // V210 (Enrico 30.11.): Pad als Main Stage – Scheinwerfer im Pad-Kopf; zurück holt die Anordnung von vorher
  const padStageBack = useRef(new Map<string, T.Node | null>());
  const togglePadStage = (id: string, name: string, at: HTMLElement | null) => {
    if (tilePads.length < 2) return sayLive(PAD_STAGE_TEXT.alone);
    const on = !NT.isPadStage(noteTree, id);
    if (on) {
      padStageBack.current.set(id, noteTree);
      saveNotes(NT.padOnStage(noteTree, id));
    } else {
      const back = padStageBack.current.get(id);
      padStageBack.current.delete(id);
      // die alte Anordnung nur, wenn noch dieselben Pads drin sind – sonst gleich verteilen
      const same = back && tilePads.every((x) => T.hasLeaf(back, x.id)) && T.leaves(back).length === T.leaves(noteTree ?? back).length;
      if (same) saveNotes(back);
      else evenNotes();
    }
    sayLive(PAD_STAGE_TEXT.said(name, on));
    window.setTimeout(() => (at?.isConnected ? at : document.querySelector<HTMLElement>(`[data-pad-id="${CSS.escape(id)}"] .pad__stage`))?.focus(), 60);
  };
  const evenNotes = () => {
    if (!noteTree || T.isLeaf(noteTree)) return notify(NOTES_TREE_TEXT.evenOne);
    saveNotes(NT.equalNotes(noteTree));
    notify(NOTES_TREE_TEXT.even(T.leaves(noteTree).length));
  };
  // F3/F1: Lageplan im Notes & Docs Desk – Kacheln = Pads; neues Pad: Mitte = als Reiter; Pad versetzen: Mitte = tauschen
  const notesPlan = (title: string, kind: 'notes' | 'notesMove', self: string | null, onTake: (pick: PlanPick) => void) => (done: () => void, back: () => void) => {
    const tiles = NT.noteTilesOf(noteTree, noteName);
    const first = self ? (tiles.find((x) => x.id !== self)?.id ?? null) : (tilePads.at(-1)?.id ?? tiles[0]?.id ?? null);
    const share = (side: PlanSide) => T.sideShare(noteTree, side);
    const blocked = (pick: PlanPick): string | null => {
      if (self && pick.tile === self) return PLAN_TEXT.notesSelf;
      if (pick.tile && pick.zone === 'full') {
        if (kind === 'notesMove') return null;
        const p = allPads.find((x) => x.id === pick.tile);
        return p && p.sheets.length >= PAD_SHEETS_MAX ? PAD_TEXT.full(PAD_SHEETS_MAX) : null;
      }
      if (!pick.tile && pick.zone === 'full') return PLAN_TEXT.noWhole;
      const r = pickRect(tiles, pick, pick.tile ? 0.5 : share(pick.zone as PlanSide));
      return r.w + 1e-9 < noteMin.w || r.h + 1e-9 < noteMin.h ? PLAN_TEXT.notesSmall : null;
    };
    return (
      <SitePlan
        title={title}
        kind={kind}
        tiles={tiles}
        start={{ tile: first, zone: 'right' }}
        ar={deskAr}
        blocked={blocked}
        edgeFrac={share}
        onPreview={setPlanPrev}
        onBack={back}
        onPick={(p) => (done(), onTake(p))}
      />
    );
  };
  const newNoteAt = (pick: PlanPick) => {
    const where = PLAN_TEXT.placed(pickName(NT.noteTilesOf(noteTree, noteName), pick, 'notes'));
    if (pick.tile && pick.zone === 'full') {
      const sheet = newId();
      dispatch({ type: 'padAddSheet', id: pick.tile, kind: 'block', sheet });
      const text = NOTES_TREE_TEXT.tab(noteName(pick.tile));
      sayLive(text);
      notifyAtPad(pick.tile, text, '.nblock__new');
      return;
    }
    if (pick.zone === 'full') return;
    const id = newId();
    dispatch({ type: 'padNew', desk: win, id, sheet: newId(), place: padHome() });
    dispatch({ type: 'noteTree', desk: win, tree: NT.addInTree(noteTree, id, pick.tile, pick.zone), key: noteKey, realm: tileRealm });
    sayLive(`${PAD_TEXT.created} ${where}`);
    notifyAtPad(id, `${PAD_TEXT.created} ${where}`, '.nblock__new');
  };
  const moveNoteTo = (id: string, pick: PlanPick) => {
    if (!noteTree) return;
    const where = pickName(NT.noteTilesOf(noteTree, noteName), pick, 'notesMove');
    saveNotes(NT.moveInTree(noteTree, id, pick.tile, pick.zone));
    dispatch({ type: 'padRaise', id });
    sayLive(PLAN_TEXT.placed(where));
    focusPadHead(id);
  };
  // F4: „Pad geschlossen · Rückgängig“ am alten Platz des Pads (Meldung am Ort)
  const [padGone, setPadGone] = useState<{ undo: PadUndo; rect: T.FRect } | null>(null);
  useEffect(() => {
    if (!padGone) return;
    const t = window.setTimeout(() => setPadGone(null), 6000);
    return () => window.clearTimeout(t);
  }, [padGone]);
  const undoPadGone = () => {
    if (!padGone) return;
    const id = padGone.undo.pad.id;
    dispatch({ type: 'padRestore', undo: padGone.undo });
    setPadGone(null);
    sayLive(NOTES_TREE_TEXT.restored);
    focusPadHead(id);
  };
  // V162 (Enrico 15:43: „Man kann einen Tab nicht an die Position eines neuen Pads ziehen und es somit aus dem bisherigen
  // Pad auslagern“ – „natürlich auch im Source Desk“): Reiter ziehen wie im Browser. Über einem anderen Pad = als Reiter
  // dorthin; im Notes & Docs Desk am Rand eines Pads bzw. der Fläche = neues Pad an dieser Seite; im Source Desk auf freier
  // Fläche = neues Pad an dieser Stelle (in der Größe des alten). Einziger Reiter: im Source Desk wandert das Pad,
  // im Notes & Docs Desk Hinweis auf den Kopf. Vorschau als Fläche wie beim Andocken, Meldung danach am neuen Ort.
  type TearDrop = { kind: 'into'; pad: string } | { kind: 'side'; target: string; zone: T.Side } | { kind: 'free'; place: PadPlace } | { kind: 'move'; place: PadPlace };
  const [tearDrag, setTearDrag] = useState<{ sheet: string; name: string; x: number; y: number; drop: TearDrop | null; rect: CSSProperties | null; label: string } | null>(null);
  // V163: Meldung am Ort – unter dem Reiter im Ziel-Pad (erst nach dem Zeichnen vorhanden)
  const tearMsgAt = (padId: string, text: string) => {
    sayLive(text);
    notifyAtPad(padId, text, '.pad__tab.is-on');
  };
  const tearDo = (from: PadT, sheet: string, drop: TearDrop) => {
    const name = viewById(ws, sheet)?.name ?? 'Sheet';
    if (drop.kind === 'into') {
      const to = allPads.find((x) => x.id === drop.pad);
      if (!to) return;
      if (to.sheets.length >= PAD_SHEETS_MAX) return notify(PAD_TEXT.full(PAD_SHEETS_MAX), undefined, false, undefined, document.querySelector(`[data-pad-id="${to.id}"] .pad__tab.is-on`));
      dispatch({ type: 'padTakeSheet', id: to.id, sheet });
      return tearMsgAt(to.id, PAD_TEXT.movedInto(name, padName(to)));
    }
    if (drop.kind === 'move') {
      dispatch({ type: 'padPlace', desk: win, id: from.id, place: drop.place });
      dispatch({ type: 'padRaise', id: from.id });
      return;
    }
    const id = newId();
    if (drop.kind === 'free') {
      dispatch({ type: 'padTearOut', desk: win, id, sheet, place: drop.place });
    } else {
      dispatch({ type: 'padTearOut', desk: win, id, sheet, place: padHome(), notes: notesMode });
      dispatch({ type: 'noteTree', desk: win, tree: NT.addInTree(noteTree, id, drop.target === T.AREA ? null : drop.target, drop.zone), key: noteKey, realm: tileRealm });
    }
    tearMsgAt(id, PAD_TEXT.tornOut(name));
  };
  const tearHit = (from: PadT, cx: number, cy: number, far?: NonNullable<DragWhat['pad']>): { drop: TearDrop | null; rect: CSSProperties | null; label: string } => {
    const box = areaRef.current?.getBoundingClientRect();
    if (!box) return { drop: null, rect: null, label: '' };
    const one = from.sheets.length < 2;
    const under = document.elementsFromPoint(cx, cy).find((el) => el.closest('[data-pad-id]'))?.closest<HTMLElement>('[data-pad-id]');
    const overId = under?.dataset.padId;
    const rel = (r: DOMRect): CSSProperties => ({ left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height });
    if (tileMode && !fullOn && noteTree) {
      const hit = noteHit(cx, cy, T.rects(noteTree));
      if (!hit) return { drop: null, rect: null, label: '' };
      if (hit.zone === 'center' && far && !far.sheet && hit.target !== T.AREA) hit.zone = 'right'; // ein ganzes Pad wird kein Reiter
      if (hit.zone === 'center') {
        if (hit.target === T.AREA || hit.target === from.id) return { drop: null, rect: null, label: PAD_TEXT.tearSelf };
        const to = allPads.find((x) => x.id === hit.target);
        const el = document.querySelector<HTMLElement>(`[data-pad-id="${hit.target}"]`);
        return to && el ? { drop: { kind: 'into', pad: to.id }, rect: rel(el.getBoundingClientRect()), label: PAD_TEXT.tearInto(padName(to)) } : { drop: null, rect: null, label: '' };
      }
      if (one && !far) return { drop: null, rect: null, label: PAD_TEXT.tearOnly };
      const side = hit.zone as T.Side;
      const r = hit.target === T.AREA ? { x: 0, y: 0, w: 1, h: 1 } : (T.rects(noteTree).get(hit.target) ?? FULL);
      const half = side === 'left' ? { ...r, w: r.w / 2 } : side === 'right' ? { ...r, x: r.x + r.w / 2, w: r.w / 2 } : side === 'top' ? { ...r, h: r.h / 2 } : { ...r, y: r.y + r.h / 2, h: r.h / 2 };
      const label = hit.target === T.AREA ? PAD_TEXT.tearEdge(AREA_LABEL[side]) : PAD_TEXT.tearSide(SIDE_AT[side], noteName(hit.target));
      return { drop: { kind: 'side', target: hit.target, zone: side }, rect: px(half), label };
    }
    if (overId && overId !== from.id && !under?.closest('.dock') && (!far || far.sheet)) {
      const to = allPads.find((x) => x.id === overId);
      return to && under ? { drop: { kind: 'into', pad: to.id }, rect: rel(under.getBoundingClientRect()), label: PAD_TEXT.tearInto(padName(to)) } : { drop: null, rect: null, label: '' };
    }
    if (overId === from.id) return { drop: null, rect: null, label: PAD_TEXT.tearSelf };
    if (cx < box.left || cx > box.right || cy < box.top || cy > box.bottom) return { drop: null, rect: null, label: '' };
    if (far) {
      const place = besideStage(padSpot(far, { x: cx - box.left, y: cy - box.top }, { w: iw, h: ih, gap: GAP }, { w: padMinW(far.sheet ?? from.active), h: PAD_MIN.h }));
      return { drop: { kind: 'free', place }, rect: px(place), label: far.sheet && !one ? PAD_TEXT.tearNew : DESK_DRAG_TEXT.padHere };
    }
    const old = placeOf(ws, win, from.id) ?? padHome(from);
    const w = old.w;
    const h = old.h;
    const x = Math.max(0, Math.min(1 - w, (cx - box.left - GAP) / iw - w / 2));
    const y = Math.max(0, Math.min(1 - h, (cy - box.top - GAP) / ih - 0.02));
    const place = { x, y, w, h };
    return { drop: one ? { kind: 'move', place } : { kind: 'free', place }, rect: px(place), label: one ? PAD_TEXT.tearMovePad : PAD_TEXT.tearNew };
  };
  // ---------------------------------------------------------------- F-286 Schritt 3 (A485): Pads und Sheets zwischen Desks
  /** Bereich, den dieser Desk gerade zeigt. */
  const padAreaNow: PadArea = notesMode ? 'notes' : tasksMode ? 'tasks' : 'float';
  const padHitFar = (what: DragWhat, x: number, y: number) => {
    const from = ws.pads?.find((p) => p.id === what.pad!.id);
    const none = { drop: null, rect: null, label: '' };
    // Ein Pad im Vollbild füllt den Desk; im Task Desk liegen nur Aufgaben-Pads
    if (!from || fullOn || (tasksMode && !from.tasks) || (tileMode && !noteTree)) return none;
    const h = tearHit(from, x, y, what.pad);
    return h.drop && !dropPad(ws, padDropOf(what.pad!, h.drop)) ? { ...none, label: h.drop.kind === 'into' ? PAD_TEXT.full(PAD_SHEETS_MAX) : '' } : h;
  };
  const padDropOf = (pad: NonNullable<DragWhat['pad']>, drop: TearDrop): PadDrop => {
    const from = ws.pads?.find((p) => p.id === pad.id);
    const whole = !pad.sheet || (from?.sheets.length ?? 0) < 2;
    const id = newId();
    const at = { pad: pad.id, ...(pad.sheet ? { sheet: pad.sheet } : {}), desk: win, id, area: padAreaNow };
    if (drop.kind === 'into') return { ...at, into: drop.pad };
    if (drop.kind === 'side') return { ...at, tree: { tree: NT.addInTree(noteTree, whole ? pad.id : id, drop.target === T.AREA ? null : drop.target, drop.zone), key: noteKey } };
    return { ...at, place: drop.place };
  };
  const putPad = (d: PadDrop, name: string): boolean => {
    const r = dropPad(ws, d);
    if (!r) return false;
    dispatch({ type: 'padDrop', drop: d });
    if (d.desk === win) setPadsHidden(false);
    said(DESK_DRAG_TEXT.done(name), `[data-pad-id="${r.id}"] .pad__tab.is-on`, { type: 'padDropUndo', undo: r.undo }, (el) => focusQuiet(el, { preventScroll: true }));
    return true;
  };
  /** Pad (oder Sheet daraus) als Gezogenes, mit Größe und Griffstelle. null = es ist nur dieser Desk offen. */
  const padWhat = (p: PadT, cx: number, cy: number, sheet?: string): DragWhat | null => {
    const r = document.querySelector(`[data-pad-id="${p.id}"]`)?.getBoundingClientRect();
    if (!r || windows.open.size < 2) return null;
    return { id: p.id, ids: [], whole: true, name: sheet ? (sheetTitle(ws, sheet) ?? 'Sheet') : padTitle(ws, p), from: setup, pad: { id: p.id, ...(sheet ? { sheet } : {}), w: r.width, h: r.height, gx: sheet ? r.width / 2 : cx - r.left, gy: sheet ? 14 : cy - r.top } };
  };
  /** Z7: Pad bzw. Sheet über das Menü – Lageplan je Desk, für ein Sheet dazu jedes andere Pad. */
  const padPlaces = (p: PadT, sheet?: string): MovePlace[] =>
    windowList(ws).flatMap((w): MovePlace[] => {
      const here = w.id === win;
      const area: PadArea = here ? padAreaNow : modeOf(deskModes, w.id, false) === 'notes' ? 'notes' : 'float';
      const name = windowName(ws, w.id);
      const title = sheet ? (sheetTitle(ws, sheet) ?? 'Sheet') : padTitle(ws, p);
      const put = (d: Partial<PadDrop>) => {
        if (putPad({ pad: p.id, ...(sheet ? { sheet } : {}), desk: w.id, id: newId(), area, ...d }, title) && !here) openAppWindow(w.id);
      };
      const into = sheet ? padsOn(ws, w.id).filter((x) => x.id !== p.id).map((x) => ({ id: x.id, name: DESK_DRAG_TEXT.intoPad(padTitle(ws, x)), full: x.sheets.length >= PAD_SHEETS_MAX, run: () => put({ into: x.id }) })) : [];
      if (here) return into.length ? [{ id: w.id, name, into }] : [];
      const to = setupOfWindow(ws, w.id);
      const tiles: PlanTile[] = (to ? viewOf(ws, to).slots : []).map((sl) => ({ id: sl.id, name: areaLabel(ws, sl) || sl.front.name, rect: sl.rect }));
      return [
        {
          id: w.id,
          name,
          into,
          plan: (done, back) => (
            <SitePlan title={DESK_DRAG_TEXT.planTitle(title, name)} kind="pad" tiles={tiles} start={{ tile: tiles[0]?.id ?? null, zone: 'right' }} ar={deskAr} onPreview={() => {}} onBack={back} onPick={(pick) => (done(), put(area === 'notes' ? {} : { place: pickRect(tiles, pick) }))} />
          ),
        },
      ];
    });
  const startTearDrag = (e: ReactPointerEvent, from: PadT, sheet: string) => {
    const what = padWhat(from, e.clientX, e.clientY, sheet);
    const el = e.currentTarget as Element;
    let outside = false;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const name = viewById(ws, sheet)?.name ?? 'Sheet';
    let started = false;
    let last: TearDrop | null = null;
    track(
      (ev) => {
        if (!started && Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_START_PX * 2) return;
        if (!started) document.body.style.cursor = 'grabbing';
        started = true;
        outside = !!what && deskDrag.move(what, ev);
        const h = outside ? { drop: null, rect: null, label: '' } : tearHit(from, ev.clientX, ev.clientY);
        last = h.drop;
        setTearDrag({ sheet, name, x: ev.clientX, y: ev.clientY, ...h });
      },
      (_ev, far) => {
        if (far === 'done') return;
        if (started && outside) return notify(deskDrag.why() ?? DESK_DRAG_TEXT.nonePad, 2000, false, undefined, el);
        if (started && last) tearDo(from, sheet, last);
      },
    );
  };
  /** Tastatur (Umschalt+Enter auf dem Reiter): eigenes Pad – Desk: versetzt neben das alte; Notizen: rechts daneben. */
  const tearKey = (from: PadT, sheet: string) => {
    if (from.sheets.length < 2) return notify(PAD_TEXT.tearOnly, undefined, false, undefined, document.querySelector(`[data-pad-id="${from.id}"] .pad__tab.is-on`));
    if (tileMode && !fullOn && noteTree) return tearDo(from, sheet, { kind: 'side', target: from.id, zone: 'right' });
    const old = placeOf(ws, win, from.id) ?? padHome(from);
    const dx = Math.min(0.04, 1 - old.x - old.w);
    tearDo(from, sheet, { kind: 'free', place: { ...old, x: Math.max(0, old.x + (dx > 0.01 ? dx : -0.04)), y: Math.min(1 - old.h, old.y + 0.04) } });
  };
  // ---------------------------------------------------------------- V192 (F-250 L6): Main Stage im Task Desk
  const [stagePick, setStagePick] = useState<{ back: HTMLElement | null } | null>(null);
  const stageBox = (r: T.FRect) => ({ left: GAP + r.x * iw, top: GAP + r.y * ih, width: Math.max(0, r.w * iw - GAP), height: Math.max(0, r.h * ih - GAP) });
  /** Stage setzen bzw. lösen – Baum mit/ohne Blatt `@stage`, Meldung am Ort mit „Rückgängig“. */
  const putOnStage = (st: TS.TaskStage | null, at?: HTMLElement | null) => {
    const prev = taskStage ?? null;
    if (prev && st && prev.kind === st.kind && prev.id === st.id) return;
    const before = noteTree;
    const tree = TS.withStageLeaf(noteTree, !!st);
    dispatch({ type: 'taskStage', desk: win, stage: st, tree, key: noteKey });
    const name = st ? TS.stageName(ws, st) : prev ? TS.stageName(ws, prev) : '';
    const text = !st ? TASK_STAGE_TEXT.cleared(name) : prev ? TASK_STAGE_TEXT.replaced(name, TS.stageName(ws, prev)) : TASK_STAGE_TEXT.set(name);
    const undo = () => dispatch({ type: 'taskStage', desk: win, stage: prev, tree: before, key: noteKey });
    notify(text, 8000, false, [{ label: TASK_STAGE_TEXT.undo, run: undo }], at?.isConnected ? at : document.querySelector('.tdk--strip .tdk__stagebtn'));
    sayLive(text);
  };
  // ---------------------------------------------------------------- A536 (F-290, P11): Pads mit festem Platz auf dem Desk eines Case
  const deskNameOf = (leaf: string): string => { const pad = view.pads.find((x) => x.id === leaf); const p = pad && allPads.find((x) => x.id === pad.pad); const sl = view.slots.find((x) => x.id === leaf); return p ? padName(p) : sl ? areaLabel(ws, sl) || sl.front.name : ''; };
  const caseTile = (leaf: string) => ({
    grips: [], // die Anfasser liegen in der Lücke, wie bei den Slots
    onGrip: () => {},
    onHead: (e: ReactPointerEvent) => startDrag(e, leaf),
    onSwap: (dir: PadSide) => {
      const r = view.tree && NT.swapToward(view.tree, leaf, dir);
      if (!r) return sayLive(NOTES_TREE_TEXT.noNeighbour);
      if (r.with === fixedStage()) return notify(STAGE_TEXT.lockedSwap);
      if (layoutTo(r.tree)) sayLive(NOTES_TREE_TEXT.swapped(deskNameOf(leaf), deskNameOf(r.with)));
    },
    onEdge: (dir: PadSide) => {
      if (!view.tree) return;
      const t = sizeStep(view.tree, leaf, { kind: 'edge', dir, other: false }, min);
      if (t === view.tree) return sayLive(NOTES_TREE_TEXT.noBorder);
      const r = layoutTo(t) && T.rects(t).get(leaf);
      if (r) sayLive(NOTES_TREE_TEXT.sized(Math.round(r.w * iw), Math.round(r.h * ih)));
    },
  });
  /** Schweben oder fester Platz. Fest wird es neben dem aktiven Slot, an dessen längerer Seite */
  const toggleFixed = (p: PadT) => {
    const at = view.pads.find((x) => x.pad === p.id);
    if (at) dispatch({ type: 'padPlace', desk: win, id: p.id, place: { ...at.rect } });
    else {
      const sl = view.slots.find((x) => x.panels.some((m) => m.id === currentPanel())) ?? view.slots[0];
      if (!sl) return;
      dispatch({ type: 'padTile', setup, id: p.id, near: sl.id, side: sl.rect.w * iw >= sl.rect.h * ih ? 'right' : 'bottom' });
    }
    sayLive(at ? PAD_TEXT.floats(padName(p)) : PAD_TEXT.fixed(padName(p)));
    focusPadHead(p.id);
  };
  const caseTilePlan = (leaf: string, name: string) => (done: () => void, back: () => void) => {
    const tiles: PlanTile[] = [...view.slots, ...view.pads].map((x) => ({ id: x.id, name: deskNameOf(x.id), rect: x.rect }));
    const blocked = (pick: PlanPick): string | null => {
      if (pick.tile === leaf) return PLAN_TEXT.notesSelf;
      if (pick.zone === 'full') return !pick.tile ? PLAN_TEXT.noWhole : pick.tile === fixedStage() ? STAGE_TEXT.lockedSwap : null;
      const r = pickRect(tiles, pick, pick.tile ? 0.5 : T.sideShare(view.tree, pick.zone));
      return r.w + 1e-9 < min.w || r.h + 1e-9 < min.h ? PLAN_TEXT.notesSmall : null;
    };
    return (
      <SitePlan title={PLAN_TEXT.movePad(name)} kind="notesMove" tiles={tiles} start={{ tile: tiles.find((x) => x.id !== leaf)?.id ?? null, zone: 'right' }} ar={deskAr} blocked={blocked} edgeFrac={(side) => T.sideShare(view.tree, side)} onPreview={setPlanPrev} onBack={back}
        onPick={(pick) => { done(); if (view.tree && layoutTo(NT.moveInTree(view.tree, leaf, pick.tile, pick.zone))) sayLive(PLAN_TEXT.placed(pickName(tiles, pick, 'notesMove'))); }} />
    );
  };
  /** Erst beim Zeichnen gerechnet: Die Lage hängt auch an der Gruppe, die den Desk gerade füllt (`groupFill`) */
  const padLayer = () => {
    const fixedPads = new Map(tileMode || phone || mode.kind !== 'area' ? [] : shownView.pads.map((x) => [x.pad, { id: x.id, rect: groupFill?.rects.get(x.id) ?? x.rect }] as const));
    /** Ausblenden gilt nur für schwebende Pads; in Solo und Split View ruhen feste Pads wie die übrigen Slots */
    const seenPads = padOrder.filter((p) => (fixedPads.size && fixedPads.has(p.id)) || (!padsHidden && !(mode.kind !== 'area' && !phone && view.pads.some((x) => x.pad === p.id))));
    return !notesOff && (notesMode ? notePads.length > 0 : seenPads.length > 0 || !!taskStage) ? (
      <div className={`padlayer${tileMode ? ' is-notes' : ''}${tasksMode ? ' is-tasks' : ''}`}>
        {(fullOn ? (notesMode ? notePads : deskPads).filter((x) => x.id === fullOn) : tileMode ? (noteViewRects ? noteOrder.filter((x) => noteViewRects.has(x.id)) : noteOrder) : seenPads).map((p, i) => {
          const z = tileMode ? i : deskPads.indexOf(p);
          const place = fullOn ? FULL : tileMode ? (noteViewRects?.get(p.id) ?? noteRects.get(p.id) ?? FULL) : (fixedPads.get(p.id)?.rect ?? placeOf(ws, win, p.id) ?? padHome(p));
          const own = fullOn ? undefined : fixedPads.get(p.id);
          // A541 (P17): Beim Scrollen laufen auch schwebende Pads mit, feste stehen in `shownView` schon an ihrer Stelle
          const slide = tileMode || fullOn || own || mode.kind !== 'area' || !scrollOn ? 0 : atX;
          const at = { ...place, x: place.x - slide };
          if (atX > 0 && scrollOn && !tileMode && !fullOn && seenAt(at, stillRect) === 'out') return null;
          const tiled = tileMode && !fullOn;
          return (
            <PadView
              stage={!tiled && !fullOn && !own ? stageRect() : undefined}
              fix={isCaseDesk(win) && !tileMode && !fullOn && !phone && mode.kind === 'area' ? { on: !!own, toggle: () => toggleFixed(p) } : undefined}
              key={p.id}
              ws={wsShown}
              dispatch={dispatchShown}
              pad={p}
              desk={win}
              place={place}
              slide={atX > 0 && scrollOn && !tileMode && !fullOn ? { dx: slide * iw, clip: clipAt(at, stillRect, iw) } : undefined}
              box={{ w: iw, h: ih, gap: GAP }}
              top={fullOn ? true : tileMode ? p.id === tilePads.at(-1)?.id : z === deskPads.length - 1}
              full={{ on: fullOn === p.id, toggle: () => toggleFull(p.id, padName(p)) }}
              stageBtn={tiled && !phone ? { on: NT.isPadStage(noteTree, p.id), toggle: (at) => togglePadStage(p.id, padName(p), at) } : undefined}
              plan={
                fullOn
                  ? undefined
                  : tileMode
                    ? tilePads.length > 1
                      ? notesPlan(PLAN_TEXT.movePad(noteName(p.id)), 'notesMove', p.id, (pick) => moveNoteTo(p.id, pick))
                      : undefined
                    : own ? caseTilePlan(own.id, padName(p)) : padPlan(PLAN_TEXT.movePad(viewById(ws, p.active)?.name ?? 'Pad'), (pick) => movePadTo(p.id, pick))
              }
              toNotes={
                notesMode
                  ? undefined
                  : () => {
                      dispatch({ type: 'padNotes', ids: [p.id], on: true });
                      const t = PAD_TEXT.toNotesDone(padName(p));
                      notify(t);
                      sayLive(t);
                    }
              }
              tile={
                tiled
                  ? {
                      grips: noteGrips(p.id),
                      onGrip: (e, edge) => startNoteResize(e, p.id, edge),
                      onHead: (e) => startNoteDrag(e, p.id),
                      onSwap: (dir) => noteSwap(p.id, dir),
                      onEdge: (dir) => noteEdge(p.id, dir),
                    }
                  : own ? caseTile(own.id) : undefined
              }
              onClosed={(u) => u && setPadGone({ undo: u, rect: place })}
              tear={fullOn ? undefined : { onDrag: (e, sheet) => startTearDrag(e, p, sheet), onKey: (sheet) => tearKey(p, sheet) }}
              far={
                fullOn || windows.open.size < 2
                  ? undefined
                  : (x, y) => {
                      const what = padWhat(p, x, y);
                      return what && { move: (ev) => deskDrag.move(what, ev), drop: deskDrag.drop, off: deskDrag.off, none: (at) => notify(deskDrag.why() ?? DESK_DRAG_TEXT.nonePad, 2000, false, undefined, at) };
                    }
              }
              moves={fullOn ? undefined : (sheet) => padPlaces(p, sheet)}
              z={own ? 1 : z + 2}
              picked={padPick}
              onPick={pickInPad}
              notify={notify}
              say={sayLive}
            />
          );
        })}
        {/* V112 (Enrico: Anfasser „laufen über Elemente der Pads“ · „wird vom Pad darunter überlagert“): die sichtbaren
            Knöpfe ↕︎ ↔︎ ⤡︎ liegen einmal über allen Pads mittig in der Lücke – unabhängig davon, welches Pad zuletzt
            gezeichnet wird; die Greifstreifen an den Kanten bleiben im Pad */}
        {tileMode &&
          !fullOn &&
          (noteViewRects ? [...noteViewRects.entries()] : [...noteRects.entries()]).flatMap(([id, r]) => {
            if (!tilePads.some((x) => x.id === id) && !(id === TS.STAGE_LEAF && taskStage)) return [];
            const gr = noteGrips(id);
            const R = r.x + r.w;
            const B = r.y + r.h;
            const cx = GAP + r.x * iw + (r.w * iw - GAP) / 2;
            const cy = GAP + r.y * ih + (r.h * ih - GAP) / 2;
            const ex = R * iw + GAP / 2;
            const sy = B * ih + GAP / 2;
            const at: [PadEdge, number, number, string][] = [];
            // V179 (iPad): U+FE0E – Zeichen als Schrift, nicht als Emoji
            if (gr.includes('s')) at.push(['s', cx, sy, '↕\uFE0E']);
            if (gr.includes('e')) at.push(['e', ex, cy, '↔\uFE0E']);
            const cross = noteCross.filter((j) => j.id === id);
            return [...cross.map((j) => (
              <div
                key={`${id}-${j.corner}`}
                className="notegrip notegrip--se"
                style={{ left: j.px * iw + GAP / 2, top: j.py * ih + GAP / 2, ...(j.corner === 'bl' || j.corner === 'tr' ? { cursor: 'nesw-resize' } : {}) }}
                aria-hidden="true"
                title={PAD_TEXT.border}
                onPointerDown={(e) => e.button === 0 && startNoteResize(e, id, { x: j.x, y: j.y })}
              >
                {j.corner === 'bl' || j.corner === 'tr' ? '⤢\uFE0E' : '⤡\uFE0E'}
              </div>
            )), ...at.map(([edge, x, y, sign]) => (
              <div
                key={`${id}-${edge}`}
                className={`notegrip notegrip--${edge}`}
                style={{ left: x, top: y }}
                aria-hidden="true"
                title={PAD_TEXT.border}
                onPointerDown={(e) => e.button === 0 && startNoteResize(e, id, edge)}
              >
                {sign}
              </div>
            ))];
          })}
      </div>
    ) : null;
  };

  // ---------------------------------------------------------------- F-206 Schritt 4 (V81): Dock
  // D1: Leiste am rechten Rand (D3), ein Pad sichtbar, Reiter je Pad, einklappbar zur Lasche.
  // D2: Das Dock steht neben der Desk-Fläche – Slots und schwebende Pads rücken in die Restfläche.
  const dockedAll = dockedOn(ws, win, notesMode ? undefined : tasksMode);
  const docked = notesOff || notesMode ? [] : dockedAll;
  const dockSt = dockOf(ws, win);
  // V103 (Enrico): Das Dock ist im Normalzustand eingeklappt – beim Start, beim Wechsel des Desks und des Modus
  useEffect(() => {
    if (!dockOf(ws, win).folded) dispatch({ type: 'dockSet', desk: win, folded: true });
  }, [win, deskModeNow]); // eslint-disable-line react-hooks/exhaustive-deps
  /** D8: Zahl am NewPad-Knopf – ausgeblendete Pads und Pads im weggeschalteten Dock. */
  const padsAway = (padsHidden ? deskPads.length : 0) + (dockSt.off ? dockedAll.length : 0);
  // V227 (Enrico 01.12.): Rad „New“ – gewählte Stellung, Startseite beim Öffnen und Zugriff für Alt/⌥+N und Alt/⌥+B
  const [newPickUi, setNewPickUi] = useState<NewPage>('slot');
  const [newPickContent, setNewPickContent] = useState<NewPage>('note');
  const [newStart, setNewStart] = useState<NewPage>('slot');
  // A486: Das Rad steht auf dem, was die gezeigte Ansicht aufnimmt – Pads in Notes & Docs und Tasks, sonst Slots
  const newFits: NewPage = notesMode || tasksMode ? 'pad' : 'slot';
  useEffect(() => setNewPickUi(newFits), [newFits]);
  const newCtl = useRef<{ toggle: () => void; open: boolean } | null>(null);
  // V227 (Enrico 09:03): Rad 1 = Bedienelemente, Rad 2 = Inhalte
  const newUi: NewPage[] = phone ? (notesOff ? [] : ['pad']) : ['desk', 'slot', ...(notesOff ? [] : ['pad' as const]), 'portal'];
  const newContent: NewPage[] = [...(notesOff ? [] : ['note' as const, 'doc' as const, 'task' as const]), ...(phone ? [] : ['project' as const, 'source' as const])];
  /** Öffnet „New“ auf einer Seite – steckt das Rad unter „weitere“, klappt die Leiste erst auf. */
  const openNew = (pg: NewPage) => {
    const ctl = newCtl.current;
    if (!ctl) return false;
    const box = document.querySelector<HTMLElement>('.tb-newmenu');
    const hidden = !!box && !box.getBoundingClientRect().width;
    if (hidden) ovfReveal(box);
    if (newUi.includes(pg)) setNewPickUi(pg);
    else setNewPickContent(pg);
    setNewStart(pg);
    // schon offen: schließen und auf der gewünschten Seite neu öffnen
    if (ctl.open) ctl.toggle();
    window.setTimeout(() => newCtl.current?.toggle(), hidden || ctl.open ? 80 : 0);
    return true;
  };
  const openNewRef = useRef(openNew);
  openNewRef.current = openNew;
  const dockFrontPad = dockedAll.at(-1);
  const dockShown = docked.length > 0 && !dockSt.off;
  const [dockLive, setDockLive] = useState<number | null>(null);
  const dockWidth = clampDockW(dockLive ?? dockSt.w, area.vw);
  const keepNow = dockShown && !dockSt.folded ? dockWidth : 0;
  useEffect(() => setDockKeep(keepNow), [keepNow]);
  const padName = (p: PadT) => DOCK_TEXT.padName(viewById(ws, p.active)?.name ?? '');
  const setFold = (folded: boolean) => {
    dispatch({ type: 'dockSet', desk: win, folded });
    const t = folded ? DOCK_TEXT.folded : DOCK_TEXT.unfolded;
    sayLive(t);
    window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(folded ? '.dock__open' : '.dock .pad__tab.is-on')), 60);
  };
  const dockStep = (dir: number, repeat: boolean) => {
    const w = clampDockW(dockSt.w + dir * (repeat ? 60 : 20), area.vw);
    dispatch({ type: 'dockSet', desk: win, w });
    sayLive(DOCK_TEXT.widthSaid(w));
  };
  const dockGrip = (e: ReactPointerEvent) => {
    e.preventDefault();
    const x0 = e.clientX;
    const w0 = dockWidth;
    let w = w0;
    const move = (ev: PointerEvent) => {
      w = clampDockW(w0 + (x0 - ev.clientX), area.vw);
      setDockLive(w);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setDockLive(null);
      if (w !== w0) dispatch({ type: 'dockSet', desk: win, w });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  // V162 (Enrico 15:34): Eingeklapptes Dock fährt beim Überfahren mit der Maus aus („Peek“) – als Ebene über dem Desk,
  // die Slots rücken dabei nicht. Weg mit der Maus → fährt wieder ein, außer der Fokus steht darin, ein Menü ist offen
  // oder es wird gezogen. Klick auf die Lasche bzw. ein Kürzel klappt wie bisher fest aus. Nur Maus/Stift, nicht Touch.
  const [peek, setPeek] = useState(false);
  const [peekPart, setPeekPart] = useState<'own' | 'other'>('own');
  const peekRef = useRef<HTMLDivElement>(null);
  const peekTimer = useRef(0);
  const peekOn = peek && dockSt.folded && dockShown;
  useEffect(() => {
    if (!dockSt.folded || !dockShown) setPeek(false);
  }, [dockSt.folded, dockShown]);
  useEffect(() => () => window.clearTimeout(peekTimer.current), []);
  const peekBusy = () => {
    const el = peekRef.current;
    if (!el) return false;
    return el.matches(':hover') || el.contains(document.activeElement) || !!document.querySelector('.menu__list--float') || dockLive !== null;
  };
  const endPeek = (now = false) => {
    window.clearTimeout(peekTimer.current);
    if (now) {
      setPeek(false);
      window.setTimeout(() => document.querySelector<HTMLElement>('.dock__open')?.focus(), 60);
      return;
    }
    const check = () => {
      if (peekBusy()) peekTimer.current = window.setTimeout(check, 300);
      else setPeek(false);
    };
    peekTimer.current = window.setTimeout(check, 350);
  };
  const peekEnter = (e: ReactPointerEvent) => {
    if (e.pointerType === 'touch' || !dockSt.folded) return;
    window.clearTimeout(peekTimer.current);
    if (!peek) peekTimer.current = window.setTimeout(() => setPeek(true), 180);
  };
  const peekLeave = (e: ReactPointerEvent) => {
    if (e.pointerType === 'touch' || !dockSt.folded) return;
    window.clearTimeout(peekTimer.current);
    if (peek) endPeek();
  };
  // V191 (F-250, Enrico 29.11. 11:56): zwei Docks rechts untereinander – oben die eigenen gedockten Pads, darunter die
  // Pads des anderen Bereichs (im Task Desk die aus Source/Project Desk, dort die aus dem Task Desk)
  const dockOwn = docked.filter((p) => p.docked);
  const dockOther = docked.filter((p) => !p.docked);
  const dockParts: { id: 'own' | 'other'; list: PadT[]; label: string }[] = [
    { id: 'own' as const, list: dockOwn, label: DOCK_TEXT.partOwn },
    { id: 'other' as const, list: dockOther, label: tasksMode ? DOCK_TEXT.partFromDesk : DOCK_TEXT.partFromTasks },
  ].filter((x) => x.list.length > 0);
  const dockBody = (front: PadT, list: PadT[] = docked, part = 'own', grip = true, share = 1) => (
    <>
      {grip && <div className="dock__grip" aria-hidden="true" title={DOCK_TEXT.width} onPointerDown={dockGrip} />}
      {list.length > 1 && (
        <div className="dock__pads" role="tablist" aria-label={DOCK_TEXT.pads}>
          {list.map((p, i) => {
            const on = p === front;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                className={`dock__padtab${on ? ' is-on' : ''}`}
                title={DOCK_TEXT.tabTitle(padName(p))}
                onClick={() => dispatch({ type: 'padRaise', id: p.id })}
                onKeyDown={(e) => {
                  const n = list.length;
                  const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
                  if (j < 0 || e.altKey) return;
                  e.preventDefault();
                  dispatch({ type: 'padRaise', id: list[j].id });
                  window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`.dock [data-part="${part}"] .dock__padtab.is-on, .dock__peek .dock__padtab.is-on`)), 0);
                }}
              >
                <Icon name="pad" size={12} />
                <span>{padName(p)}</span>
              </button>
            );
          })}
        </div>
      )}
      <PadView
        key={front.id}
        ws={wsShown}
        dispatch={dispatchShown}
        pad={front}
        desk={win}
        place={FULL}
        box={{ w: dockWidth, h: area.height * share, gap: 0 }}
        top
        z={1}
        picked={padPick}
        onPick={pickInPad}
        notify={notify}
        say={sayLive}
        dock={{ onWidth: dockStep, onFold: peekOn ? () => endPeek(true) : () => setFold(true) }}
      />
    </>
  );
  const dockEl =
    dockShown && dockFrontPad ? (
      <aside
        className={`dock${dockSt.folded ? ' is-folded' : ''}${peekOn ? ' is-peek' : ''}${dockLive !== null ? ' is-sizing' : ''}`}
        style={{ width: dockSt.folded ? DOCK_TAB_W : dockWidth }}
        aria-label={DOCK_TEXT.name}
        onPointerEnter={peekEnter}
        onPointerLeave={peekLeave}
        onKeyDown={(e) => {
          if (peekOn && e.key === 'Escape') {
            e.stopPropagation();
            endPeek(true);
          }
        }}
      >
        {dockSt.folded ? (
          <>
            {/* V192 (Enrico 13:08–13:10): zwei Docks bleiben auch eingeklappt zwei getrennte Laschen untereinander –
                sie klappen gemeinsam, werden aber nie zu einer zusammengefasst; Überfahren zeigt nur das eigene Dock */}
            {(dockParts.length ? dockParts : [{ id: 'own' as const, list: docked, label: DOCK_TEXT.partOwn }]).map((part) => (
              <div
                key={part.id}
                className={`dock__tab sunken${dockParts.length > 1 ? ' dock__tab--part' : ''}`}
                data-part={part.id}
                role={dockParts.length > 1 ? 'group' : undefined}
                aria-label={dockParts.length > 1 ? part.label : undefined}
                title={dockParts.length > 1 ? part.label : undefined}
                onPointerEnter={() => setPeekPart(part.id)}
              >
                <button
                  type="button"
                  className="dock__open"
                  onClick={() => {
                    endPeek(true);
                    setFold(false);
                  }}
                  aria-label={dockParts.length > 1 ? `${DOCK_TEXT.unfold} – ${part.label}` : DOCK_TEXT.unfold}
                  title={DOCK_TEXT.unfoldTitle}
                >
                  <Icon name="dockOpen" size={14} />
                </button>
                {part.list.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`dock__mono${p === part.list.at(-1) ? ' is-on' : ''}${viewById(ws, p.active)?.kind === 'block' ? ' is-notes' : ''}`}
                    title={DOCK_TEXT.tabTitle(padName(p))}
                    aria-label={DOCK_TEXT.tabTitle(padName(p))}
                    onClick={() => {
                      dispatch({ type: 'padRaise', id: p.id });
                      window.clearTimeout(peekTimer.current);
                      setPeek(false);
                      setFold(false);
                    }}
                  >
                    {padName(p).trim().charAt(0).toUpperCase() || '·'}
                  </button>
                ))}
              </div>
            ))}
            {peekOn && (
              <div
                ref={peekRef}
                className="dock__peek"
                style={{ width: dockWidth }}
                role="region"
                aria-label={DOCK_TEXT.peek}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) endPeek();
                }}
              >
                {(() => {
                  const part = dockParts.find((x) => x.id === peekPart) ?? dockParts[0];
                  return part ? dockBody(part.list.at(-1)!, part.list, part.id) : dockBody(dockFrontPad);
                })()}
              </div>
            )}
          </>
        ) : dockParts.length > 1 ? (
          dockParts.map((part, k) => (
            <section key={part.id} className="dock__part" data-part={part.id} aria-label={part.label}>
              <h3 className="dock__parthead">{part.label}</h3>
              {dockBody(part.list.at(-1)!, part.list, part.id, k === 0, 0.5)}
            </section>
          ))
        ) : (
          dockBody(dockFrontPad, docked, dockParts[0]?.id ?? 'own')
        )}
      </aside>
    ) : null;
  const toggleDock = () => {
    const off = !dockSt.off;
    dispatch({ type: 'dockOff', desk: win, off });
    // sichtbar: Dock verschwindet bzw. kommt, die Zahl am NewPad-Knopf; Meldung nur für Bildschirmleser
    sayLive(off ? DOCK_TEXT.isOff(dockedAll.length) : DOCK_TEXT.isOn);
  };
  // V83 (F-206 Schritt 5, N4): Rad „Pads“ – Verteilt · Im Dock · Ausgeblendet (ersetzt vier Menüeinträge);
  // die sichtbare Änderung ist die Rückmeldung, angesagt wird für Bildschirmleser
  const padsNow = padsShow(deskPads.length, dockedAll.length, padsHidden, dockSt.off);
  const setPadsShow = (m: string) => {
    if (m === 'spread') {
      if (dockedAll.length) dispatch({ type: 'padDockAll', desk: win, on: false });
      if (dockSt.off) dispatch({ type: 'dockOff', desk: win, off: false });
      setPadsHidden(false);
      sayLive(NT_TEXT.nowSpread);
    } else if (m === 'dock') {
      if (deskPads.length) dispatch({ type: 'padDockAll', desk: win, on: true });
      if (dockSt.off) dispatch({ type: 'dockOff', desk: win, off: false });
      setPadsHidden(false);
      sayLive(NT_TEXT.nowDock);
    } else if (m === 'hidden') {
      setPadsHidden(true);
      if (dockedAll.length && !dockSt.off) dispatch({ type: 'dockOff', desk: win, off: true });
      sayLive(NT_TEXT.nowHidden);
    }
  };


  // ---------------------------------------------------------------- F-171 Stufe 2 Tour „Farben“

  /** Tour „Farben“ beim ersten Öffnen des Dialogs (nicht über „Kategorie“ am Portal – da soll man gleich wählen); Dialog zu → Tour endet mit. */
  const colorsOpen = !!colorsFor;
  useEffect(() => {
    if (!colorsOpen) {
      setTour((t) => (t === 'colors' ? null : t));
      return;
    }
    if (PROBE || tour || colorsCat || !tourAutoStart('colors')) return;
    const t = window.setTimeout(() => setTour((x) => x ?? 'colors', true), 300);
    return () => window.clearTimeout(t);
  }, [colorsOpen]);
  /** Tour „Farben“ von Hand: Dialog für das aktive Portal öffnen (auch aus der Design-Tour heraus). */
  const startColorsTour = () => {
    const id = colorsFor ?? currentPanel();
    if (!id) return notify(APP_TEXT.colorsTourNeedsPortal);
    setDesign(false);
    setColorsCat(false);
    setColorsFor(id);
    window.setTimeout(() => setTour('colors'), colorsFor ? 0 : 200);
  };
  /** Letzter Schritt der Tour „Farben“: Dialog zu, Cockpit mit der Regelübersicht auf. */
  const showRulesFromTour = () => {
    setColorsFor(null);
    setColorsCat(false);
    window.setTimeout(() => {
      setOverviewRules(true);
      setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
      setOverview(true);
    }, 60);
  };

  // ---------------------------------------------------------------- F-51/F-187 Layouts (Cockpit-Modus)
  /** V85 (N4/N8): „Im Cockpit ordnen …“ – Cockpit in der Ansicht „Notizen“. */
  /** F-221 Bau 4 (V103, FB8): Cockpit „Feedback“ (aus dem Feedback-Fenster, der Hilfe und der Suche). */
  openFeedbackCockpitRef.current = () => openFeedbackCockpit();
  function openFeedbackCockpit() {
    setOverviewRules(false);
    setOverviewLayouts(false);
    setOverviewTasks(false);
    setOverviewNotes(false);
    setOverviewFocus(false);
    setOverviewFeedback(true);
    setOverviewDecision(null);
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(false);
    window.setTimeout(() => setOverview(true), 0);
  }
  /** V108 (F-222 E1/E6): Cockpit „Entscheidungen“, optional mit einer Entscheidung offen (Suche, „Öffnen“). */
  openDecisionRef.current = (id) => openDecisionCockpit(id);
  function openDecisionCockpit(id?: string) {
    setOverviewRules(false);
    setOverviewLayouts(false);
    setOverviewTasks(false);
    setOverviewNotes(false);
    setOverviewFocus(false);
    setOverviewFeedback(false);
    setOverviewDecision(id ?? '');
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(false);
    window.setTimeout(() => setOverview(true), 0);
  }
  /** V183 (Suche, S4): Cockpit „Personen“ mit dieser Person (Zeile gewählt, Fokus darauf). */
  function openPersonCockpit(id: string) {
    setOverviewRules(false);
    setOverviewLayouts(false);
    setOverviewTasks(false);
    setOverviewNotes(false);
    setOverviewFocus(false);
    setOverviewFeedback(false);
    setOverviewDecision(null);
    setOverviewPerson({ id, at: Date.now() });
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(false);
    window.setTimeout(() => setOverview(true), 0);
    // nur für dieses Öffnen – später geht das Cockpit wieder wie gewohnt auf
    window.setTimeout(() => setOverviewPerson(null), 400);
  }
  /** A538 (F-290, P12): Aus dem Projekt ins Cockpit „Collections“, Fokus auf „Plan bearbeiten“ an diesem Case */
  function editCaseInCockpit(id: string) {
    for (const off of [setOverviewRules, setOverviewLayouts, setOverviewTasks, setOverviewNotes, setOverviewFocus, setOverviewFeedback]) off(false);
    setOverviewDecision(null); setOverviewNamed(true);
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(false); window.setTimeout(() => setOverview(true), 0);
    window.setTimeout(() => { setOverviewNamed(false); const b = document.querySelector<HTMLElement>(`.overview .csets[data-case="${CSS.escape(id)}"] .csets__plan`); b?.closest('.ccard')?.scrollIntoView({ block: 'nearest' }); b?.focus(); }, 500);
  }
  /** V95 (P13) / V227: Cockpit „Notizen“ › „Fokus“ – vorher Klick auf die Fokus-Zeile, jetzt aus der Uhr */
  const openFocusCockpit = () => {
    setOverviewRules(false);
    setOverviewLayouts(false);
    setOverviewTasks(false);
    setOverviewNotes(true);
    setOverviewFocus(true);
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(true);
  };
  const openNotesCockpit = () => {
    setOverviewFeedback(false);
    setOverviewDecision(null);
    setOverviewRules(false);
    setOverviewLayouts(false);
    setOverviewTasks(false);
    setOverviewNotes(true);
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(true);
  };
  /** V85 (N8): Pad zeigen – liegt es auf einem anderen Desk, dorthin wechseln; im Dock: Dock zeigen und ausklappen. */
  const showPad = (id: string, sheet?: string) => {
    const pad = (ws.pads ?? []).find((x) => x.id === id);
    if (!pad) return;
    if (sheet) dispatch({ type: 'padShow', id, sheet });
    dispatch({ type: 'padRaise', id });
    if (pad.docked) {
      dispatch({ type: 'dockOff', desk: pad.desk, off: false });
      dispatch({ type: 'dockSet', desk: pad.desk, folded: false });
    }
    if (pad.desk !== win) {
      switchDesk(pad.desk);
      return;
    }
    setPadsHidden(false);
    // V158: mit Sheet (z. B. „Eingang“ aus dem Cockpit) auf dessen Reiter, sonst wie bisher
    window.setTimeout(() => focusShown((sheet ? document.querySelector<HTMLElement>(`[data-pad-id="${id}"] [data-sheet="${sheet}"]`) : null) ?? document.querySelector<HTMLElement>(`[data-pad-id="${id}"] .nblock__new, [data-pad-id="${id}"] button`)), 80);
  };
  /** V85 (N10): Pad auf einen anderen Desk – hierher: schwebend über dem aktiven Slot; sonst Platz beim ersten Zeigen. */
  const padToDesk = (id: string, desk: string) => {
    dispatch({ type: 'padToDesk', id, desk, place: desk === win ? padHome() : undefined });
    if (desk === win) setPadsHidden(false);
  };
  /** A514 (F-206, N9): Pad-Datei als neues Pad oben auf diesen Desk; `error` = was mit der Datei nicht stimmt. */
  const loadPadText = (text: string): PadLoaded => {
    const r = readPadFile(text);
    if (!r.ok) return { error: wrongFile(text, 'pad') ?? PAD_FILE_TEXT.fileError[r.error] };
    const id = newId();
    const at: PadLoadAt = { desk: win, id, area: padAreaNow, place: padHome() };
    dispatch({ type: 'padLoad', file: r.file, at });
    setPadsHidden(false);
    // Name wie danach zu sehen („Einkauf 2“, wenn es „Einkauf“ schon gibt)
    const next = loadPad(ws, r.file, at);
    return { id, name: padTitle(next, next.pads!.find((x) => x.id === id)!) };
  };
  /** A513 (F-206, Option C2): Pad im Lageplan des Cockpits abgelegt. Der Platz gilt wie bei „Platz wählen …“. */
  const padSpotAt = (id: string, desk: string, aim: PadAim): PadDropUndo | null => {
    const own = desk === win;
    const from = ws.pads?.find((p) => p.id === id);
    if (!from) return null;
    let at: PadSpotAt = { pad: id, desk, area: 'float' };
    if (aim === 'dock') at = { ...at, dock: true };
    else if (own && notesMode) {
      const { tile, zone } = aim.pick;
      if (!noteTree || (tile && !T.hasLeaf(noteTree, tile))) return null;
      const tree = T.hasLeaf(noteTree, id) ? NT.moveInTree(noteTree, id, tile, zone) : NT.addInTree(noteTree, id, tile, zone === 'full' ? 'right' : zone);
      at = { ...at, area: 'notes', tree: { tree, key: noteKey } };
    } else if (modeOf(deskModes, desk, false) === 'notes') at = { ...at, area: 'notes' };
    else {
      const w = Math.min(1, Math.max(aim.rect.w, padMinW(from.active) / iw));
      const h = Math.min(1, Math.max(aim.rect.h, PAD_MIN.h / ih));
      const place = { x: Math.max(0, Math.min(aim.rect.x, 1 - w)), y: Math.max(0, Math.min(aim.rect.y, 1 - h)), w, h };
      at = { ...at, place: own ? besideStage(place) : place };
    }
    const r = placePad(ws, at);
    if (!r) return null;
    dispatch({ type: 'padSpot', at });
    if (own) setPadsHidden(false);
    return r.undo;
  };
  const openLayouts = () => {
    setOverviewRules(false);
    setOverviewLayouts(true);
    setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
    setOverview(true);
  };
  const here = win ?? '';
  // V209 (F-64): Portal-Gruppen – hervorgehobene Gruppe, zurücktretende Portale; „Doch zeigen“ weckt einzelne bis zum nächsten Wechsel
  const groupNow = Grp.activeGroupOf(ws, here);
  const groupMode = Grp.groupModeOf(ws);
  const [groupWake, setGroupWake] = useState<{ group: string; ids: string[] }>({ group: '', ids: [] });
  const groupWoken = (id: string) => groupWake.group === (groupNow?.id ?? '') && groupWake.ids.includes(id);
  const recedes = (id: string) => !!groupNow && !groupNow.panels.includes(id) && !groupWoken(id);
  const offSpaceOf = (id: string): string | null => {
    const p = offF ? ws.panels.find((x) => x.id === id) : undefined;
    return p && offF?.panel(p) ? (AW.spaceById(ws, AW.spaceOfPanel(ws, p))?.name ?? '') : null;
  };
  const offHides = (id: string) => offSpaceOf(id) !== null;
  const groupSleeps = (meta: PanelMeta) => ((groupMode !== 'dim' && recedes(meta.id)) || offHides(meta.id)) && !meta.keep;
  /** V211 (F-64 Rest): „Aus“ – die Gruppe füllt den Desk; Slots ohne sichtbares Portal fallen nur in der Anzeige weg. V264: ebenso im Feierabend. */
  const anyOffHere = !!offF && panelsIn(ws.panels, here).some((p) => offF.panel(p));
  const groupFill = useMemo(() => {
    if ((!groupNow || groupMode !== 'hide') && !anyOffHere) return null;
    if (mode.kind !== 'area') return null;
    const hides = (id: string) => offHides(id) || (!!groupNow && groupMode === 'hide' && recedes(id));
    const f = Grp.fillTree(tree, shownView.slots.map((s) => ({ id: s.id, panels: s.panels.map((m) => m.id) })), (id) => !hides(id));
    return f && { gone: f.gone, rects: T.rects(f.tree), tree: f.tree };
  }, [groupNow, groupMode, mode.kind, tree, shownView.slots, groupWake, offF, anyOffHere]); // eslint-disable-line react-hooks/exhaustive-deps
  /** V264 (FS4–FS6): Schalter umlegen; zurück zur Arbeit gegen den Zeitplan fragt erst kurz am Ort. */
  const [awAsk, setAwAsk] = useState(false);
  /** Platz der Rückfrage: direkt unter dem Rad, rechtsbündig (wie die Menüs der Kopfleiste). */
  const awAskAt = (): CSSProperties => {
    const r = document.querySelector('.tb-awbox')?.getBoundingClientRect();
    return r ? { top: r.bottom + 6, right: Math.max(8, window.innerWidth - r.right), bottom: 'auto' } : {};
  };
  /** Umschalten von Hand – dann meldet sich nicht zusätzlich der Zeitplan. */
  const awByHand = useRef(false);
  const awWhen = (ms: number) => new Date(ms).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const awAskText = awVac ? AFTER_WORK_TEXT.vacAsk : AFTER_WORK_TEXT.askBack;
  /** Umschalten und die Meldung am Ort zeigen (Rad, Tastenkürzel, Suche, „Jetzt arbeiten“ im Portal); die Rückfrage meldet sich selbst. */
  const awSwitch = (off: boolean, force = false, at?: Element | null) => {
    const text = setAfterWork(off, force);
    if (text) notify(text, undefined, false, undefined, at ?? document.querySelector('.tb-awbox'));
  };
  /** Was jetzt gilt und was dabei ruht, von Hand umgeschaltet oder nach Zeitplan (A542: auch Urlaub) */
  const awSaid = (off: boolean, now: number, plan: boolean): string => {
    const vac = off ? AW.vacationNow(ws, now) : undefined;
    const rests = AW.restsIn(ws, off);
    if (vac && rests) return AFTER_WORK_TEXT.vacStart(dayText(vac.to));
    if (plan && !vac) return off === rests ? AFTER_WORK_TEXT.planSwitched(off) : off ? AFTER_WORK_TEXT.planOffFree : AFTER_WORK_TEXT.planWorkRest;
    return off === rests ? (off ? AFTER_WORK_TEXT.nowOff : AFTER_WORK_TEXT.nowWork) : off ? AFTER_WORK_TEXT.nowOffFree : AFTER_WORK_TEXT.nowWorkRest;
  };
  /** Umschalten; leer = erst kommt die Rückfrage, die sich selbst meldet */
  const setAfterWork = (off: boolean, force = false): string => {
    const now = Date.now();
    if (!off && !force && AW.asksBack(ws, now)) {
      setAwAsk(true);
      window.setTimeout(() => document.querySelector<HTMLElement>('.tb-awask button')?.focus(), 0);
      return '';
    }
    setAwAsk(false);
    awByHand.current = true;
    const until = AW.setOff(ws, off, now).afterWork?.until;
    dispatch({ type: 'afterWork', off, now });
    setAwNow(now);
    const text = awSaid(off, now, false) + (until ? (AW.vacationNow(ws, now) ? AFTER_WORK_TEXT.vacUntil : AFTER_WORK_TEXT.until(awWhen(until))) : '');
    sayLive(text);
    return text;
  };
  // Zeitplan schaltet von selbst um → Meldung; abgelaufene Stellung von Hand wegräumen
  const awWas = useRef(awOff);
  useEffect(() => {
    const byHand = awByHand.current;
    awByHand.current = false;
    if (awWas.current !== awOff && !byHand && AW.offSource(ws, awNow) === 'plan' && !ws.afterWork) {
      notify(awSaid(awOff, awNow, true), undefined, false, undefined, document.querySelector('.tb-awbox'));
      sayLive(awSaid(awOff, awNow, true));
    }
    awWas.current = awOff;
    if (ws.afterWork?.until !== undefined && awNow >= ws.afterWork.until) dispatch({ type: 'afterWorkTidy', now: awNow });
  }, [awOff, awNow]); // eslint-disable-line react-hooks/exhaustive-deps
  // FS3: Liegt dieser Desk in einem Arbeits-Space, geht es im Feierabend zum ersten sichtbaren Desk
  useEffect(() => {
    if (!offF || !offF.desk(here)) return;
    const to = ['', ...ws.windows.map((w) => w.id)].find((d) => !offF.desk(d));
    if (to === undefined || to === here) return;
    // V265 (allgemeine Regel): ein Desk-Wechsel baut den Desk neu – ist gerade ein Dialog offen (z. B. „Spaces und
    // Cases“, in dem man den Desk eben zur Arbeit gemacht hat), wird erst nach dem Schließen gewechselt
    const go = () => props.onSwitch(to, (awOff ? AFTER_WORK_TEXT.deskGone : AFTER_WORK_TEXT.privDeskGone)(windowName(ws, here)));
    const busy = () => !!document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"]');
    if (!busy()) return go();
    const t = window.setInterval(() => {
      if (busy()) return;
      window.clearInterval(t);
      go();
    }, 400);
    return () => window.clearInterval(t);
  }, [offF, here]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickGroup = (id: string | null) => {
    const g = Grp.groupById(ws, here, id ?? undefined);
    dispatch({ type: 'groupOn', desk: here, id: g ? g.id : null });
    setGroupWake({ group: '', ids: [] });
    const text = g ? GROUP_TEXT.on(g.name, GROUP_TEXT.modeSaid[groupMode]) : GROUP_TEXT.off;
    sayLive(text);
    return text;
  };
  /** A504 (F-290 S9): Angaben zum Aufrufen der benannten Portale eines Cases auf diesem Desk */
  const caseCall = (): CaseCall => ({ setup, max: rec, near: shownView.slots.find((s) => s.panels.some((m) => m.id === currentPanel()))?.id });
  /** F-116: Case aus der Suche oder dem Cockpit wählen – seine benannten Portale kommen auf den Desk, das Layout bleibt (A507). */
  // A509/A511 (F-117): Case, der zur Uhrzeit oder zum Termin passt – die Antwort gilt auf allen Desks dieses Geräts bis zur nächsten Zeit
  const [caseSeen, setCaseSeen] = useState(readSeen);
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === CASE_SEEN_KEY || e.key === null) setCaseSeen(readSeen()); };
    window.addEventListener('storage', on); return () => window.removeEventListener('storage', on);
  }, []);
  const caseNow = useMemo(() => (phone || asGuest() ? null : suggestFit(ws, awNow, caseSeen, offF)), [ws, awNow, caseSeen, offF, phone]);
  const caseDone = (c: (typeof ws.scenarios)[number]) => { const add = { ...answerOf(ws, c, awNow), ...answerOf(ws, c, Date.now()) }; if (Object.keys(add).length) setCaseSeen(writeSeen(ws, add)); };
  /** Der Knopf verschwindet mit der Antwort: Fokus auf das Rad der Ansicht daneben */
  const besideHint = () => { const at = document.querySelector<HTMLElement>('header .tb-mode'); if (at) focusQuiet(at); return at; };
  const caseSkip = (c: (typeof ws.scenarios)[number]) => {
    const said = caseNow?.meet ? CASE_TIME_TEXT.meetSkipped(c.name) : CASE_TIME_TEXT.skipped(c.name);
    caseDone(c); const at = besideHint();
    notify(said, 2000, false, undefined, at); sayLive(said);
  };
  const pickCaseHere = (caseId: string) => {
    const c = ws.scenarios.find((x) => x.id === caseId); if (!c) return;
    caseDone(c);
    // A533 (F-290, P6): Der Case öffnet als eigener Desk, der freie Desk bleibt, wie er ist. Auf dem Smartphone gibt es keine Slots
    const own = phone ? null : openCase(ws, caseId, setup, rec);
    if (own) {
      const said = caseOpened(c, own);
      if (own.win === win) { setMode({ kind: 'area' }); setOverview(false); toSources(); return notify(said, 2000); }
      dispatch({ type: 'caseOpen', caseId, setup, max: rec });
      if (!own.already) saveModes(withMode(loadModes(), own.win, 'desk'));
      setOverview(false);
      if (windows.open.has(own.win)) return switchDesk(own.win);
      props.onSwitch(own.win, said);
      return void window.setTimeout(() => flashOut({ text: said, ms: 2000 }), 450);
    }
    const call = caseCall(); const res = callCase(ws, here, caseId, call);
    dispatch({ type: 'casePick', win: here, caseId, call });
    if (res.sets.length) {
      setMode({ kind: 'area' });
      setOverview(false);
      toSources(); // vor der Meldung, sonst überdeckt „Source Desk …“ sie
    }
    notify(caseSaid(c, res), 2000);
    if (res.sets.length) setSetCall(res.sets.find((id) => panelsOfSet(res.ws, id, here).length) ?? res.sets[0]!);
  };
  const layoutOps: LayoutOps = {
    evenCount: screenClass(setup.cls).capacity,
    onSwitch: (id) => {
      dispatch({ type: 'layoutSwitch', win: here, id });
      setMode({ kind: 'area' });
      notify(DESK_LAYOUT_TEXT.switched(layoutsOf(ws, here).list.find((l) => l.id === id)?.name ?? ''));
    },
    onAdd: (from, name) => {
      const before = new Set(layoutsOf(ws, here).list.map((l) => l.id));
      dispatch({ type: 'layoutAdd', win: here, setup, from, name });
      setMode({ kind: 'area' });
      window.setTimeout(() => {
        const made = layoutsOf(wsNow.current, here).list.find((l) => !before.has(l.id));
        if (made) notify(DESK_LAYOUT_TEXT.added(made.name));
      });
    },
    onRename: (id, name) => {
      dispatch({ type: 'layoutRename', win: here, id, name });
      notify(DESK_LAYOUT_TEXT.renamed(name.trim()));
    },
    onCopy: (id) => {
      const before = new Set(layoutsOf(ws, here).list.map((l) => l.id));
      dispatch({ type: 'layoutCopy', win: here, id });
      window.setTimeout(() => {
        const made = layoutsOf(wsNow.current, here).list.find((l) => !before.has(l.id));
        if (made) notify(DESK_LAYOUT_TEXT.copied(made.name));
      });
    },
    onDelete: (id) => {
      const { deleted } = deleteLayout(wsNow.current, here, id);
      if (!deleted) return notify(DESK_LAYOUT_TEXT.last);
      dispatch({ type: 'layoutDelete', win: here, id });
      setLayoutUndo(deleted);
    },
    undoName: layoutUndo?.layout.name ?? null,
    onUndo: () => {
      if (!layoutUndo) return;
      dispatch({ type: 'layoutRestore', deleted: layoutUndo });
      notify(DESK_LAYOUT_TEXT.undone(layoutUndo.layout.name));
      setLayoutUndo(null);
    },
    standard: display.standard && findLayout(ws, display.standard.win, display.standard.id) ? display.standard : null,
    onStandard: (id) => {
      setStandardRef(id ? { win: here, id } : null);
      notify(id ? DESK_LAYOUT_TEXT.standardSet(layoutsOf(ws, here).list.find((l) => l.id === id)?.name ?? '') : DESK_LAYOUT_TEXT.standardEvenSet);
    },
    // F-191: „Zurücksetzen“ im Dialog „Standard-Layout“ – Verweis beim Öffnen wieder setzen (ohne Hinweis)
    onStandardRef: (ref) => setStandardRef(ref),
    onReset: () => {
      const std = standardContent(ws, display.standard, setup);
      const name = activeLayout(ws, here).name;
      const { undo } = resetToStandard(ws, here, std);
      dispatch({ type: 'layoutReset', win: here, std });
      setMode({ kind: 'area' });
      setResetUndo({ old: undo, name });
      notify(DESK_LAYOUT_TEXT.resetDone(name, std.name));
    },
    resetUndoName: resetUndo?.name ?? null,
    onResetUndo: () => {
      if (!resetUndo) return;
      dispatch({ type: 'layoutUnreset', win: here, old: resetUndo.old });
      notify(DESK_LAYOUT_TEXT.resetUndone(resetUndo.name));
      setResetUndo(null);
    },
  };

  // ---------------------------------------------------------------- F-24 Zuletzt geschlossen

  /** Portal schließen; mit Seite wird es gemerkt und der Hinweis bietet „Wiederherstellen“. */
  const closePortal = (id: string) => {
    const p = ws.panels.find((x) => x.id === id);
    if (!p) return;
    // A467: Schließt der Untersuchen-Slot, geht der Fokus zurück ans zuletzt untersuchte Portal
    const inspects = p.tabs.find((t) => t.id === p.activeTab && IP.isInspectTab(t))?.inspect;
    if (stageLockOf(id)?.single) return notify(STAGE_TEXT.lockedClose);
    const here = (p.win ?? '') === (win ?? '');
    const target = here ? setup : (setupOfWindow(ws, p.win ?? '') ?? setup);
    if (inspects) flushSync(() => dispatch({ type: 'remove', id, setup: target }));
    else dispatch({ type: 'remove', id, setup: target });
    if (inspects) inspectLeft(inspects);
    if (here && p.tabs.some((t) => t.url)) notify(APP_TEXT.portalClosed(p.name), HINT_SHORT, true);
  };
  /** Tab schließen; mit Seite wird er gemerkt. */
  const closeTabOf = (id: string, tabId: string) => {
    const t = ws.panels.find((x) => x.id === id)?.tabs.find((x) => x.id === tabId);
    if (t && IP.isInspectTab(t)) {
      flushSync(() => dispatch({ type: 'closeTab', id, tab: tabId }));
      return inspectLeft(t.inspect);
    }
    dispatch({ type: 'closeTab', id, tab: tabId });
    if (t?.url) notify(APP_TEXT.tabClosed(tabLabel(t)), HINT_SHORT, true);
  };
  /** F-170: Slotmaschine offen? */
  const [jackpot, setJackpot] = useState(false);

  // ---------------------------------------------------------------- F-189 Web-Suche und Links von außen
  /** Ein Link wird von außen über E-Sources gezogen (Ablageflächen an den Portalen). */
  const [linkDrag, setLinkDrag] = useState(false);
  /** Nach einer Web-Suche: E-Sources ist im Hintergrund – eingebettete Seiten lassen Gezogenes durch. */
  const [away, setAway] = useState(false);
  /** A517: Eine Datei vom Rechner wird über E-Sources gezogen. */
  const [fileDrag, setFileDrag] = useState(false);
  const searched = useRef(false);
  useEffect(() => {
    let inner = false;
    const start = () => (inner = true);
    const end = () => (inner = false);
    const enter = (e: DragEvent) => {
      if (inner || !e.dataTransfer) return;
      if (fileDrop(e)) return setFileDrag(true);
      if ([...e.dataTransfer.types].some((t) => t === 'text/uri-list' || t === 'text/plain')) setLinkDrag(true);
    };
    const leave = (e: DragEvent) => {
      if (e.relatedTarget === null && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) over();
    };
    const over = () => (setLinkDrag(false), setFileDrag(false));
    const drop = () => window.setTimeout(over);
    // A517: Was kein Ziel darunter genommen hat (Notiz, Feld), landet hier – sonst öffnet der Browser die Datei statt E-Sources
    const fileOver = (e: DragEvent) => {
      if (e.defaultPrevented || !fileDrop(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = 'copy';
    };
    const fileHere = (e: DragEvent) => {
      if (e.defaultPrevented || !fileDrop(e)) return;
      e.preventDefault();
      const files = [...e.dataTransfer!.files];
      if (files.length) void dropRef.current(files, e.clientX, e.clientY);
    };
    // A490 (Enrico 24.12. 09:16 „Er bleibt meist im Modus für den Esources Mauszeiger. Und dann kann ich nichts anklicken“): Liegt
    // der Fokus in einer fremden Seite der App, meldet das Fenster ebenfalls „kein Fokus“. Im Hintergrund ist es deshalb nicht.
    const behind = () => searched.current && !document.hasFocus() && !isSeat(document.activeElement);
    const blur = () => window.setTimeout(() => setAway(behind()), 50);
    const focus = () => setAway(false);
    // Bewegt sich die Maus ohne gedrückte Taste, zieht niemand etwas: Seiten wieder anklickbar machen. Beim Ziehen meldet der
    // Browser keine Mausbewegung. Ein Link, der aus einer Seite kommt oder daneben losgelassen wird, beendet sich sonst nie.
    const idle = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      setLinkDrag(false);
      setFileDrag(false);
      setAway(false);
      // ebenso ein Ziehen, dessen Loslassen verloren ging (anderes Fenster, Hinweis des Systems)
      if (!document.body.classList.contains('gesture')) return void (stuck = 0);
      if (++stuck < 3) return;
      stuck = 0;
      (e.target ?? window).dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: e.pointerId, pointerType: 'mouse', clientX: e.clientX, clientY: e.clientY }));
      document.body.classList.remove('gesture');
    };
    let stuck = 0;
    const out = () => setAway(behind());
    window.addEventListener('dragstart', start, true);
    window.addEventListener('dragend', end, true);
    window.addEventListener('dragenter', enter, true);
    window.addEventListener('dragleave', leave, true);
    window.addEventListener('drop', drop, true);
    window.addEventListener('dragover', fileOver);
    window.addEventListener('drop', fileHere);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    window.addEventListener('pointermove', idle, true);
    document.documentElement.addEventListener('pointerleave', out);
    return () => {
      window.removeEventListener('dragover', fileOver);
      window.removeEventListener('drop', fileHere);
      window.removeEventListener('pointermove', idle, true);
      document.documentElement.removeEventListener('pointerleave', out);
      window.removeEventListener('dragstart', start, true);
      window.removeEventListener('dragend', end, true);
      window.removeEventListener('dragenter', enter, true);
      window.removeEventListener('dragleave', leave, true);
      window.removeEventListener('drop', drop, true);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle('is-linkdrop', linkDrag || away || fileDrag);
  }, [linkDrag, away, fileDrag]);
  // ---------------------------------------------------------------- F-189 Stufe 2 „An E-Sources senden“

  /** Gesendete Seite ins aktive Portal (wie ein Treffer der Suche). */
  const takeSent = (url: string, panel?: string | null) => {
    const host = hostOf(url);
    if (opensOutside(ws, url)) {
      const text = SEND_TEXT.blocked(host);
      notify(text);
      return sayLive(text);
    }
    const id = panel === null ? null : panel && mine.some((x) => x.id === panel) ? panel : currentPanel();
    if (!id) {
      // Kein Portal offen oder „Neuer Slot“ gewählt: neuen Slot mit der Seite anlegen.
      if (!canAddArea(ws, setup)) return notify(SEND_TEXT.noRoom);
      dispatch({ type: 'sendNewSlot', setup, url });
      const text = SEND_TEXT.newSlot(host);
      notify(text);
      return sayLive(text);
    }
    const name = ws.panels.find((x) => x.id === id)?.name ?? '';
    const { result: r, panel: at } = openBookmark(ws, id, url);
    dispatch({ type: 'stackFront', setup, id });
    dispatch({ type: 'openBookmark', panel: id, url });
    if (at !== id) dispatch({ type: 'stackFront', setup, id: at });
    rememberUrl(url);
    setActive(at);
    if (mode.kind === 'max' && mode.id !== at) setMode({ kind: 'max', id: at });
    const text = r === 'here' ? SEND_TEXT.here(host, name) : r === 'more' ? APP_TEXT.tabMore(name, TAB_MAX) : r === 'tab' ? SEND_TEXT.tab(host, name) : SEND_TEXT.switched(host, name);
    notify(text);
    sayLive(text);
  };
  useSendReceiver(
    win,
    () => {
      const cur = currentPanel();
      const targets = view.slots.flatMap((sl, i) => sl.panels.map((p) => ({ id: p.id, name: p.name, slot: areaLabel(ws, sl) || (sl.panels.length < 2 ? p.name : `Slot ${i + 1}`) })));
      return { desk: winLabel, portal: ws.panels.find((x) => x.id === cur)?.name ?? null, active: cur, targets };
    },
    takeSent,
  );
  // E-Sources war nicht offen: Die mitgebrachte Seite einmal beim Start öffnen.
  const sentDone = useRef(false);
  useEffect(() => {
    if (!props.sent || sentDone.current) return;
    sentDone.current = true;
    const url = props.sent;
    window.setTimeout(() => {
      sayLive(SEND_TEXT.alone);
      takeRef.current(url);
    }, 300);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const takeRef = useRef(takeSent);
  takeRef.current = takeSent;
  /** Code des Lesezeichens für diese Anwendung (im Testmodus mit test=…). */
  const sendCode = bookmarklet(sendBase(window.location.href, PROBE_KIND));
  /** Symbol wie das Favicon, mit grünem Pfeil (public/send-icon.svg), als PNG 32 × 32 (data:-Adresse); leer, wenn es nicht geht. */
  const sendIconPng = async (): Promise<string> => {
    try {
      const img = new Image();
      img.src = `${import.meta.env.BASE_URL}send-icon.svg`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      c.getContext('2d')!.drawImage(img, 0, 0, 32, 32);
      return c.toDataURL('image/png');
    } catch {
      return '';
    }
  };
  /** Lesezeichen mit eigenem Symbol (Logo mit Pfeil) als Datei zum Importieren. */
  const downloadSendBookmark = async (inTour = false) => {
    const icon = await sendIconPng();
    const blob = new Blob([bookmarkFile(sendCode, icon)], { type: 'text/html' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = BOOKMARK_FILE;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    // F-197: in der Tour nur kurz (die nächsten Schritte stehen dort)
    const done = inTour ? SEND_TEXT.fileSaved : SEND_TEXT.fileDone;
    notify(done, inTour ? 6000 : 15000);
    sayLive(done);
  };
  const copySendCode = () => {
    const ok = () => {
      notify(SEND_TEXT.copied, 12000);
      sayLive(SEND_TEXT.copied);
    };
    const fail = () => notify(SEND_TEXT.copyFailed);
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(sendCode).then(ok, fail);
  };
  /** F-197: Aktionen der Tour „Öffnen in einrichten“ (Tour bleibt offen) bzw. Wechsel aus der Tour „Import“. */
  const sendTourAction = (id: string) => {
    if (id === 'file') return void downloadSendBookmark(true);
    if (id === 'manager') {
      const address = browserOf(currentUa()) === 'Edge' ? 'edge://favorites' : 'chrome://bookmarks';
      const fail = () => {
        notify(SEND_TEXT.addressFailed(address), 12000);
        sayLive(SEND_TEXT.addressFailed(address));
      };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(address).then(() => {
        const text = SEND_TEXT.addressCopied(address, modKey(currentUa()));
        notify(text, 12000);
        sayLive(text);
      }, fail);
    }
  };
  const startSendTour = () => window.setTimeout(() => setTour('send'), 0);

  const webSearch = (query: string) => {
    const engine = engineOf(ws);
    searched.current = true;
    openBeside(searchUrl(ws, query));
    const text = WEB_TEXT.opened(engine.name);
    notify(text, 12000);
    sayLive(text);
  };
  /** F-170: Duplikate schließen (nach Bestätigung im Dialog); alles wird gemerkt (Zuletzt geschlossen). */
  const cleanupDuplicates = (c: Cleanup) => {
    for (const t of c.tabs) dispatch({ type: 'closeTab', id: t.panel, tab: t.tab });
    for (const id of c.portals) {
      const p = ws.panels.find((x) => x.id === id);
      if (!p) continue;
      const here = (p.win ?? '') === (win ?? '');
      dispatch({ type: 'remove', id, setup: here ? setup : (setupOfWindow(ws, p.win ?? '') ?? setup) });
    }
  };
  /** F-170 Stufe 2: Slot zusammenlegen (nur Slots dieses Desks). */
  const mergeSlot = (r: RedundantSlot) => dispatch({ type: 'mergeSlot', keep: r.keep, others: r.others, setup });

  /**
   * F-170 Stufe 2: Einladung zur Runde. Wird der Grund neu wahr (Fokus rot, ab 3 Duplikaten, redundanter
   * Slot), zeigt der Hinweis unten „Hebel ziehen“ und „Später“ – höchstens einmal je Stunde (gemeinsam für
   * alle Desk-Fenster), „Später“ pausiert 4 Stunden; nur im Fenster, das gerade den Fokus hat; erst
   * 15 s nach dem Start. Der Hinweis ist role=status und nimmt den Tastaturfokus nicht weg (NF-03).
   */
  const inviteWas = useRef<InviteWhy | null>(null);
  const memPause = useRef(0);
  const [inviteReady, setInviteReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setInviteReady(true), 15000);
    return () => window.clearTimeout(t);
  }, []);
  const pauseUntil = (): number => {
    if (PROBE) return memPause.current;
    try {
      return Number(localStorage.getItem(INVITE_KEY)) || 0;
    } catch {
      return memPause.current;
    }
  };
  const pauseFor = (ms: number) => {
    memPause.current = Date.now() + ms;
    if (PROBE) return;
    try {
      localStorage.setItem(INVITE_KEY, String(memPause.current));
    } catch {
      /* ohne Speicher gilt die Pause nur in diesem Fenster */
    }
  };
  useEffect(() => {
    if (!inviteReady) return;
    const why = ruleOn(ws, 'invite') ? inviteWhy(ws, view.slots, focus.color) : null;
    const before = inviteWas.current;
    inviteWas.current = why;
    if (!why || before !== null || jackpot) return;
    if (typeof document.hasFocus === 'function' && !document.hasFocus()) return;
    if (Date.now() < pauseUntil()) return;
    pauseFor(INVITE_PAUSE);
    const text = why === 'dups' ? JACKPOT_TEXT.invite.dups(dupCount(ws)) : JACKPOT_TEXT.invite[why];
    notify(text, 12000, false, [
      { label: JACKPOT_TEXT.lever, run: () => setJackpot(true) },
      {
        label: JACKPOT_TEXT.later,
        run: () => {
          pauseFor(INVITE_LATER);
          notify(JACKPOT_TEXT.laterSaid);
        },
      },
    ]);
  }, [ws, view.slots, focus.color, inviteReady]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Neuesten (oder gewählten) Eintrag zurückholen, ansagen, Fokus auf den Tab. */
  const restore = (entry?: string) => {
    // V278 (Regel „Was man schließt, holt Alt+Z zurück“): steht noch „Pad geschlossen · Rückgängig“, ist das Pad das
    // zuletzt Geschlossene – Alt/⌥+Z holt es zurück (vorher: „Nichts zum Wiederherstellen“)
    if (!entry && padGone) return undoPadGone();
    // A543: dasselbe für einen Case, solange danach nichts anderes geschlossen wurde
    const gone = entry ? undefined : lastCaseGone(ws, closedOf(ws, win)[0]?.at);
    if (gone) return caseBack(gone);
    const r = restoreClosed(ws, setup, entry);
    const text = restoredSaid(r);
    notify(text);
    sayLive(text);
    if (r.result !== 'ok' || !r.panel) return;
    dispatch({ type: 'restore', setup, entry: r.entry?.id });
    const id = r.panel;
    setActive(id);
    if (mode.kind === 'max') setMode({ kind: 'max', id });
    window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`[data-panel-id="${id}"] [role="tab"][aria-selected="true"]`), { preventScroll: true }), 50);
  };

  /**
   * F-218 A9 (V92): Source schon in einem anderen Portal offen? „neuer Tab“ (Werk) öffnet trotzdem hier,
   * „zum offenen springen“ zeigt das andere Portal, „fragen“ meldet es mit „Hier öffnen“. true = hier öffnen.
   */
  const sameSourceOk = (id: string, url: string, openHere: () => void): boolean => {
    const mode = switchOf(ws, 'sameSource');
    const there = mode === 'newTab' ? null : openElsewhere(ws, id, url);
    if (!there) return true;
    if (mode === 'jump') {
      showPanel(there.panel, there.tab);
      notify(RULE_SET_TEXT.jumped(there.name));
      return false;
    }
    notify(RULE_SET_TEXT.openThere(there.name), 8000, false, { label: RULE_SET_TEXT.openHere, run: openHere });
    return false;
  };

  /** Treffer im zugehörigen Panel öffnen; liegt das Panel im Stapel hinten, kommt es nach vorn. */
  const openHit = (h: SearchHit, swap = false) => {
    // F-149: Sources, die sich nicht einbetten lassen, gehen außerhalb auf
    if (opensOutside(ws, h.bookmark.url)) return launch(h.bookmark.url, h.bookmark.title, swap ? (launcher.how === 'tab' ? 'window' : 'tab') : launcher.how);
    const id = h.panel?.id ?? currentPanel();
    if (!id) return notify(APP_TEXT.slotFirstSource);
    const name = ws.panels.find((x) => x.id === id)?.name ?? '';
    if (!sameSourceOk(id, h.bookmark.url, () => openHitIn(id, h.bookmark.url, name))) return;
    openHitIn(id, h.bookmark.url, name);
  };
  const openHitIn = (id: string, url: string, name: string) => {
    const { result, panel: at } = openBookmark(ws, id, url);
    dispatch({ type: 'stackFront', setup, id });
    dispatch({ type: 'openBookmark', panel: id, url });
    if (at !== id) dispatch({ type: 'stackFront', setup, id: at });
    if (result === 'more') notify(APP_TEXT.tabMore(name, TAB_MAX));
    rememberUrl(url);
    setActive(at);
    if (mode.kind === 'max' && mode.id !== at) setMode({ kind: 'max', id: at });
  };

  /** A508 (F-108): Link aus Portal `from` in das verknüpfte Portal. Gearbeitet wird in `from` weiter; false = nicht verknüpft. */
  const openLinked = (from: string, url: string): boolean => {
    const to = linkTarget(ws, from);
    if (!to || opensOutside(ws, url)) return false;
    const more = openBookmark(ws, to.id, url).panel;
    dispatch({ type: 'stackFront', setup, id: to.id });
    dispatch({ type: 'openBookmark', panel: to.id, url });
    if (more !== to.id) dispatch({ type: 'stackFront', setup, id: more });
    rememberUrl(url);
    // Ist das Ziel in „Solo“ oder „2“ nicht zu sehen, kommt es nach vorn
    const at = areaOf(view, to.id);
    if (mode.kind === 'max' ? mode.id !== to.id : mode.kind === 'split' && !splitSelection(view, active && areaOf(view, active), splitCount(mode.count)).includes(at ?? '')) {
      setActive(to.id);
      if (mode.kind === 'max') setMode({ kind: 'max', id: to.id });
    }
    sayLive(LINK_TO_TEXT.opened(hostOf(url), to.name));
    return true;
  };

  /**
   * F-206 Schritt 6 (V93, Q5): Quelle aus einer Notiz öffnen – ist die Seite schon in einem Portal offen, dorthin
   * (Stelle wird in diesem Tab angesprungen), sonst als neuer Tab im vorderen Portal der Main Stage (F-207, V97) bzw.
   * ohne Stage im aktiven Portal.
   */
  const openSourceUrl = (url: string, title: string, from?: string) => {
    if (opensOutside(ws, url)) return launch(url, title, launcher.how);
    const key = sameUrlKey(NS.urlWithoutSpot(url));
    for (const p of ws.panels)
      for (const t of p.tabs)
        if (t.url && sameUrlKey(NS.urlWithoutSpot(t.url)) === key) {
          showPanel(p.id, t.id);
          if (!sameUrl(t.url, url)) dispatch({ type: 'setUrl', id: p.id, url });
          return;
        }
    if (from && openLinked(from, url)) return;
    const st = notesMode ? undefined : St.stageOf(ws, win);
    const id = (st && shownView.slots.find((x) => x.id === st.area)?.front.id) || currentPanel();
    if (!id) return notify(APP_TEXT.slotFirstQuelle);
    openHitIn(id, url, ws.panels.find((x) => x.id === id)?.name ?? '');
  };
  // A525 (F-291): Öffnen aus der Library, einzeln oder mehrere auf einmal
  libOps.current = {
    targets: () => ws.panels.filter((x) => (x.win ?? '') === win).map((x) => ({ id: x.id, name: x.name, full: x.tabs.length >= TAB_MAX })),
    outside: (b) => (openOutside(b.url, launcher.how), sayLive(LAUNCHER_TEXT.opensSay(b.title, HOW_IN[launcher.how]))),
    open: (items, to, stay) => {
      const leave = () => {
        if (stay) return;
        setOverview(false);
        toSources();
      };
      if (items.length === 1 && !to) {
        if (!opensOutside(ws, items[0].url)) leave();
        return openSourceUrl(items[0].url, items[0].title);
      }
      const id = to ?? currentPanel();
      if (!id) return notify(APP_TEXT.slotFirstSource);
      let next = ws;
      let n = 0;
      let at = id;
      for (const b of items) {
        if (!to && opensOutside(ws, b.url)) continue;
        const r = openBookmark(next, id, b.url);
        if (r.result === 'full') continue;
        next = r.ws;
        at = r.panel;
        n++;
        dispatch({ type: 'openBookmark', panel: id, url: b.url });
        rememberUrl(b.url);
      }
      const name = ws.panels.find((x) => x.id === id)?.name ?? '';
      if (n) {
        dispatch({ type: 'stackFront', setup, id: at });
        setActive(at);
        if (mode.kind === 'max' && mode.id !== at) setMode({ kind: 'max', id: at });
        leave();
      }
      notify(SOURCE_ACT_TEXT.opened(n, name, items.length - n));
    },
  };
  const openSourceRef = useRef(openSourceUrl);
  openSourceRef.current = openSourceUrl;
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<OpenSourceDetail>).detail;
      if (d?.url) openSourceRef.current(d.url, d.title, d.from);
    };
    window.addEventListener(OPEN_SOURCE_EVENT, on);
    return () => window.removeEventListener(OPEN_SOURCE_EVENT, on);
  }, []);
  // V93 (Q4/Q6): Notiz aus Portal-Kopf bzw. Library im Pad öffnen; neue Notiz zu einer Seite anlegen und öffnen
  const [openWhenReady, setOpenWhenReady] = useState<string | null>(null);
  const openNoteRef = useRef<(id: string) => void>(() => {});
  // V312 (F-274): Sheet öffnen (Notizblock „Recherche“ aus Portal-Kopf und Notiz-Bibliothek)
  const openResearchRef = useRef<(id: string) => void>(() => {});
  openResearchRef.current = (id: string) => {
    const view = noteViewsOf(ws).find((v) => v.id === id);
    if (view) openNoteHit({ kind: 'view', view });
  };
  openNoteRef.current = (id: string) => {
    const note = (ws.notes ?? []).find((n) => n.id === id);
    if (!note) return setOpenWhenReady(id);
    openNoteHit({ kind: 'note', note, title: noteTitleOf(note), snippet: '' });
  };
  useEffect(() => {
    if (openWhenReady && (ws.notes ?? []).some((n) => n.id === openWhenReady)) {
      setOpenWhenReady(null);
      openNoteRef.current(openWhenReady);
    }
  }, [ws, openWhenReady]);
  useEffect(() => {
    const onOpen = (e: Event) => openNoteRef.current((e as CustomEvent<string>).detail);
    const onNew = (e: Event) => {
      const d = (e as CustomEvent<OpenSourceDetail>).detail;
      const note = newId();
      // V312 (F-274, Doc V311): Zwischenablage nur in diesem Moment und nur als Text lesen – Markierung (Cmd/Strg+C) wird
      // Zitat und Stelle, ein „Link zu Markierung“ Quelle + Stelle; die Notiz landet im Notizblock „Recherche“ je Projekt
      const go = (clip?: string) => {
        const use = RCH.clipUse(clip, RCH.lastClip());
        if (use.kind !== 'none') RCH.rememberClip(clip ?? '');
        const page = use.kind === 'link' && NS.urlWithoutSpot(use.url) !== NS.urlWithoutSpot(d.url) ? { url: NS.urlWithoutSpot(use.url), title: NS.sourceForUrl(ws, use.url)?.title || NS.pageTitle(use.url) } : d;
        dispatch({
          type: 'noteForPage', note, url: page.url, title: page.title, sid: newId(), by: ws.profile?.name || undefined,
          ...(use.kind !== 'none' ? { quote: use.quote, ...(use.at ? { at: use.at } : {}) } : {}),
          project: Dp.scopeProject(), view: newId(),
        });
        if (use.kind !== 'none') sayLive(use.kind === 'link' ? RESEARCH_TEXT.linked : RESEARCH_TEXT.quoted);
        setOpenWhenReady(note);
      };
      const cb = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
      if (PROBE || !cb?.readText) return go();
      let done = false;
      const once = (t?: string) => void (done || ((done = true), go(t)));
      cb.readText().then(once, () => once());
      window.setTimeout(() => once(), 1500);
    };
    const onSheet = (e: Event) => openResearchRef.current((e as CustomEvent<string>).detail);
    window.addEventListener(OPEN_NOTE_EVENT, onOpen);
    window.addEventListener(NOTE_FOR_PAGE_EVENT, onNew);
    window.addEventListener(OPEN_SHEET_EVENT, onSheet);
    return () => (window.removeEventListener(OPEN_NOTE_EVENT, onOpen), window.removeEventListener(NOTE_FOR_PAGE_EVENT, onNew), window.removeEventListener(OPEN_SHEET_EVENT, onSheet));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // V93 (Q2 a): aktives Portal für „neue Notiz auf aktiver Seite verknüpft“
  useEffect(() => NS.setActivePanel(active ?? null), [active]);

  // F-179: aktives Portal je Desk merken (nur im Browser, nicht im Testmodus)
  useEffect(() => {
    if (!PROBE && active) saveLast(win ?? '', active);
    // F-193: Verlauf für „Zuletzt benutzt“
    if (active) {
      const r = loadRecent(!PROBE);
      saveRecent({ ...r, panels: touch(r.panels, active, Date.now()) }, !PROBE);
    }
  }, [active, win]);
  /** F-193: geöffnete Adresse für „Zuletzt benutzt“ merken. */
  const rememberUrl = (url: string) => {
    const r = loadRecent(!PROBE);
    saveRecent({ ...r, urls: touch(r.urls, url, Date.now()) }, !PROBE);
  };
  /** F-193: nach einem Wechsel mit Ziel-Portal dieses nach vorn holen. */
  useEffect(() => {
    if (props.focus && mine.some((x) => x.id === props.focus)) focusPortal(props.focus);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lastPanel = lastAtStart ? mine.find((x) => x.id === lastAtStart) : undefined;
  const greetLast = lastPanel ? { name: lastPanel.name, source: hostOf(panelUrl(lastPanel) ?? '') } : null;
  // F-205: gewählte Begrüßung; Zufall „bei jedem Öffnen“ würfelt einmal je Start
  const [greetSeed] = useState(Math.random);
  const greetText = welcomeText(profileOf(ws).welcome, new Date(), profileOf(ws).name, greetSeed);
  // Begrüßung höflich ansagen (einmal beim Start)
  /** V156 (F-109): laufende Karte und offene Gedanken für die Begrüßung (Start und nach einer Pause) */
  const greetWhere = greetOn ? Ww.whereWas(ws, Date.now()) : undefined;
  const whereSaid = (w: Ww.WhereWas | undefined) => (w ? GREET_TEXT.say(w.card ? `${w.card.kind === 'doing' ? GREET_TEXT.doing : GREET_TEXT.lastCard} ${w.card.title || GREET_TEXT.untitled}.` : '', w.thoughts.length + w.more) : '');
  useEffect(() => {
    if (greetOn) sayLive(`${greetText}${/[.!?…]$/.test(greetText) ? '' : '.'}${greetLast ? APP_TEXT.lastOpen(greetLast.name) : ''} ${whereSaid(greetWhere)}`.trim());
  }, []);
  useEffect(() => {
    if (greetBack) sayLive(`${GREET_TEXT.back} ${GREET_TEXT.backSub(greetBack)}${greetLast ? APP_TEXT.lastOpenShort(greetLast.name) : ''} ${whereSaid(Ww.whereWas(ws, Date.now()))}`.trim());
  }, [greetBack]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeGreeting = useCallback(() => (greetClosed(), setGreetOn(false), setGreetBack(0)), []);
  const continueLast = () => {
    closeGreeting();
    if (lastPanel) focusPortal(lastPanel.id);
  };
  /** Portal dieses Desks nach vorn holen, ansagen und den Fokus in seine Adresszeile setzen. */
  const focusPortal = (id: string) => {
    showPanel(id);
    sayLive(APP_TEXT.active(ws.panels.find((x) => x.id === id)?.name ?? APP_TEXT.portal));
    // Fokus ins Portal (Adresszeile), damit die Tastatur dort weitermacht
    window.setTimeout(() => document.querySelector<HTMLElement>(`main section[data-panel-id="${id}"] input[data-address]`)?.focus(), 60);
  };
  /** F-193: Portal aus „Zuletzt benutzt“ – hier, im offenen Fenster seines Desks oder Desk hierher holen. */
  const openRecentPortal = (target: string, id: string) => {
    setGreetOn(false);
    if (target === win) return focusPortal(id);
    if (windows.open.has(target)) return showPanel(id);
    props.onSwitch(target, switchSaid(target), id);
  };
  /** F-193: Lesezeichen aus „Zuletzt benutzt“ wie einen Treffer der Suche öffnen. */
  const openRecentSource = (b: Bookmark) => {
    setGreetOn(false);
    openHit({ bookmark: b, panel: null, category: '' });
  };

  /** F-206: Schreibmarke in die Notiz des Portals setzen (alte Notiz-Tabs bis zum Umstieg). */
  const focusNote = (id: string) =>
    window.setTimeout(() => document.querySelector<HTMLElement>(`main section[data-panel-id="${id}"] .nedit`)?.focus(), 80);
  /** F-206 Schritt 3: Schreibmarke in die Note im Pad setzen. */
  const focusPadNote = (pad: string) => window.setTimeout(() => document.querySelector<HTMLElement>(`[data-pad-id="${pad}"] .nedit`)?.focus(), 80);
  /** F-206 Schritt 3 (P3): Note bzw. Sheet aus der Suche im Pad zeigen – liegt sie dort schon, dorthin, sonst ins oberste Pad. */
  const [taskCard, setTaskCard] = useState<{ note: string; sheet: string } | null>(null);
  const taskCardBack = useRef<HTMLElement | null>(null);
  const openNoteHit = (h: NoteHit) => {
    const ref = h.kind === 'note' ? { note: h.note.id } : { view: h.view.id };
    const title = h.kind === 'note' ? noteTitleOf(h.note) || NOTE_TEXT.untitled : h.view.name;
    // bis zum Umstieg (P5) können Notizen noch in Tabs liegen
    const shown = tabShowing(ws, ref);
    if (shown) {
      showPanel(shown.panel, shown.tab);
      if (h.kind === 'note') focusNote(shown.panel);
      return;
    }
    // V272 (F-267): im Task Desk öffnet eine Aufgabe aus einem hier unsichtbaren Sheet als Kartenfenster
    if (tasksMode && h.kind === 'note') {
      const sh = taskCardSheet(ws, win, h.note.id);
      if (sh) {
        taskCardBack.current = document.activeElement as HTMLElement | null;
        setTaskCard({ note: h.note.id, sheet: sh.id });
        return;
      }
    }
    const ids = [newId(), newId()];
    const own = tasksMode && !!ref.view;
    // V271: nur im Source bzw. Project Desk – dort ein frei schwebendes Pad nehmen, damit das Geöffnete sichtbar ist
    const area = notesMode || tasksMode ? undefined : ('float' as const);
    const r = padOpenResult(ws, { desk: win, ref, ids, own, area });
    if (r.result === 'missing') return notify(NOTE_TEXT.missing);
    setPadsHidden(false);
    dispatch({ type: 'padOpen', desk: win, ref, ids, own, area });
    if (h.kind === 'note') {
      pickInPad(r.sheet, h.note.id);
      focusPadNote(r.pad);
    }
    sayLive(PAD_TEXT.opened(title));
  };
  // V283 (F-268, V3): Verweis auf eine Notiz öffnet sie sichtbar als Kartenfenster über dem jetzigen Desk (nichts wird
  // umgehängt, Esc schließt, Fokus zurück zum Verweis); liegt sie in keinem Sheet, wie aus der Suche
  const openRefNote = useRef<(id: string) => void>(() => {});
  openRefNote.current = (id: string) => {
    const note = noteByIdOf(ws, id);
    if (!note) return notify(NOTE_TEXT.missing);
    const views = noteViewsOf(ws).filter((v) => noteIdsIn(v).includes(id));
    if (!views.length) return openNoteHit({ kind: 'note', note, title: noteTitleOf(note), snippet: '' });
    // aus einem Kartenfenster heraus: das neue ersetzt es – zurück geht es dann zum ursprünglichen Auslöser
    const act = document.activeElement as HTMLElement | null;
    if (!act?.closest('.cardwin')) taskCardBack.current = act;
    setTaskCard({ note: id, sheet: (views.find(isTaskSheet) ?? views[0]).id });
    sayLive(PAD_TEXT.opened(noteTitleOf(note) || NOTE_TEXT.untitled));
  };
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (typeof id === 'string' && id) openRefNote.current(id);
    };
    window.addEventListener(NOTE_OPEN_EVENT, on);
    return () => window.removeEventListener(NOTE_OPEN_EVENT, on);
  }, []);
  /** V189 (F-248): Task Desk – Sheet bzw. Karte im Pad zeigen (dasselbe Sheet, kein Duplikat), neues Aufgaben-Sheet. */
  const openSheet = (view: NoteView) => openNoteHit({ kind: 'view', view });
  // V285 (F-269, Enrico 18:27 „mach das mal direkt auf, damit ich das in Tasks immer gleich sehe“): die eben angelegte
  // Prüfliste einmal als Pad öffnen – danach bleibt das Pad, wie Enrico es lässt
  const openSheetRef = useRef(openSheet);
  openSheetRef.current = openSheet;
  const wsRef285 = useRef(ws);
  wsRef285.current = ws;
  // V304 (loadGuard.ts): Ladefehler sichtbar melden – gespeichert und abgeglichen wird in diesem Fenster nichts
  useEffect(() => {
    const f = loadFailed();
    if (f) notify(FIXED_TEXT.loadFailed(f.error), 60000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A532 (F-292): beim ersten Start mit den neuen Grenzen sagen, was geschlossen wurde
  useEffect(() => {
    const t = takeTrim();
    if (t) window.setTimeout(() => (notify(PORTAL_DOCK_TEXT.trimmed(t.tabs, t.portals)), sayLive(PORTAL_DOCK_TEXT.trimmed(t.tabs, t.portals))), 1500);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!takePruefNew()) return;
    // ohne Aufräumen: im Entwicklungsmodus läuft der Effekt zweimal, der Merker gilt aber nur beim ersten Mal
    window.setTimeout(() => {
      const v = viewById(wsRef285.current, PRUEFLISTE_VIEW);
      if (v) openSheetRef.current(v);
    }, 800);
  }, []);
  const openTask = (t: DueTask) => openNoteHit({ kind: 'note', note: t.note, title: t.title, snippet: '' });
  // V295 (Regel „Abhaken, wo die Aufgabe steht“): Haken in „Alle Aufgaben“ – derselbe Weg wie im Sheet; Rückgängig stellt die Notiz wieder her
  const checkDueTask = (t: DueTask) => dispatch({ type: 'taskCheck', note: t.note.id, here: t.sheet.id, by: ws.profile?.name || undefined });
  const uncheckDueTask = (before: Note) => dispatch({ type: 'taskUncheck', before });
  const postponeDueTask = (t: DueTask) => dispatch({ type: 'taskPostpone', note: t.note.id, today: dayOfLocal(), by: ws.profile?.name || undefined });
  // V296: Mehrfachauswahl in „Alle Aufgaben“
  const checkDueTasks = (ts: DueTask[]) => dispatch({ type: 'taskCheckMany', items: ts.map((t) => ({ note: t.note.id, here: t.sheet.id })), by: ws.profile?.name || undefined });
  const postponeDueTasks = (ts: DueTask[]) => dispatch({ type: 'taskPostponeMany', notes: ts.map((t) => t.note.id), today: dayOfLocal(), by: ws.profile?.name || undefined });
  const uncheckDueTasks = (before: Note[]) => dispatch({ type: 'taskUncheckMany', before });
  // V297: mehreren gewählten Aufgaben „Fällig am …“ bzw. „Zuständig“ geben
  const patchDueTasks = (ts: DueTask[], patch: TasksPatch) => dispatch({ type: 'taskPatchMany', notes: ts.map((t) => t.note.id), patch, by: ws.profile?.name || undefined });
  const newTaskSheet = (kind: NoteViewKind) => {
    // V190 (Enrico 11:44: „Kanban-Board geht nicht auf, wenn man ein Neues in Tasks aufmachen will“): vorher öffnete das
    // einen Klick auf den Knopf „Aufgaben“ – der liegt im Task Desk oft im Überlauf „»“. Jetzt entsteht das leere Board
    // direkt im Pad; eine Vorlage wählt man dort im leeren Sheet (Rad „Art“ › Kanban › „Vorlage“) oder über „Aufgaben“.
    newNoteHere(kind);
    if (kind === 'kanban') sayLive(TASKS_TEXT.kanbanMade);
  };
  // V189 (F-148 D1, W2/W3): Dokument öffnen – Datei vom Gerät in den Gerätespeicher, Verweis in Workspace.docs
  const [docOpen, setDocOpen] = useState<string | null>(null);
  // V313 (F-275): Dokumentfarben für Stellen ohne Arbeitsstand teilen; Sprung zur Einstellung
  useEffect(() => shareDocColors(ws.docColors), [ws.docColors]);
  useEffect(() => {
    const on = () => {
      setDesign(true);
      setDesignDocs((x) => x + 1);
    };
    window.addEventListener(DOC_COLORS_EVENT, on);
    return () => window.removeEventListener(DOC_COLORS_EVENT, on);
  }, []);
  // V192 (F-148 D1-Reste): Dokument aus Notiz-Chips oder Cockpit „Notizen“ › Dokumente öffnen
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (typeof id === 'string' && id) setDocOpen(id);
    };
    window.addEventListener(Dc.DOC_OPEN_EVENT, on);
    return () => window.removeEventListener(Dc.DOC_OPEN_EVENT, on);
  }, []);
  const docInput = useRef<HTMLInputElement>(null);
  const docAnchor = useRef<Element | null>(null);
  const docAttach = useRef<string | undefined>(undefined);
  // V288 (Regel „Fokus zurück zum Auslöser“, alle Dokumentfenster): beim Öffnen merken, wer es geöffnet hat – den
  // Auslöser von „+ Dokument …“, „Neues Text-Dokument“ usw. bzw. das gerade fokussierte Element (Chip, Liste). Beim
  // Schließen kommt der Fokus dorthin zurück, auch wenn er in einer inzwischen zugeklappten Leiste sitzt (focusShown).
  const docBack = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (!docOpen) return;
    const a = docAnchor.current;
    const act = document.activeElement;
    docBack.current = a?.isConnected && a !== document.body ? a : act && act !== document.body ? act : null;
    docAnchor.current = null;
  }, [docOpen]);
  const closeDocDialog = () => {
    const back = docBack.current as HTMLElement | null;
    docBack.current = null;
    setDocOpen(null);
    setDocFresh(null);
    window.setTimeout(() => back?.isConnected && focusShown(back, { preventScroll: true }), 0);
  };
  // V190 (D2, W23): in Chrome/Edge mit Zugang zur Originaldatei öffnen („Ins Original speichern“ ohne erneute Wahl)
  const pickDocs = (from?: Element | null, attachTo?: string) => {
    docAnchor.current = from ?? document.activeElement;
    docAttach.current = attachTo;
    void openWithHandles(['.docx', '.docm', '.xlsx', '.xlsm', '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.heic', '.txt', '.csv', '.md', '.json', '.doc', '.xls', '.ppt', '.pptx', '.pages', '.numbers', '.key']).then((got) => {
      if (got === null) return docInput.current?.click();
      if (got.length) void takeDocs(got.map((g) => g.file), got.map((g) => g.handle));
      else docAnchor.current = null; // abgebrochen – kein veralteter Auslöser für das nächste Dokument
    });
  };
  const takeDocs = async (files: File[], handles: unknown[] = []) => {
    const at = docAnchor.current;
    // V272 (F-267): angelegt bzw. gewählt aus „+ Dokument …“ an einer Notiz – gleich dort anhängen
    const attachTo = docAttach.current;
    docAttach.current = undefined;
    let last: string | null = null;
    let n = 0;
    // V314 (Prüfpunkt 10): keine feste Größengrenze – nur der freie Gerätespeicher; der Browser soll ihn behalten
    const store = (navigator as Navigator & { storage?: StorageManager }).storage;
    void store?.persist?.().catch(() => false);
    let est = await store?.estimate?.().catch(() => undefined);
    for (const [fi, f] of files.entries()) {
      if (!Dc.fitsStorage(f.size, est)) {
        notify(DOC_TEXT.noRoom(f.name), undefined, false, undefined, at);
        continue;
      }
      if (est?.usage !== undefined) est = { ...est, usage: est.usage + f.size };
      const id = newId();
      if (!(await putDoc({ id, blob: f, name: f.name, mime: f.type, at: Date.now(), ...(handles[fi] ? { handle: handles[fi] } : {}) }))) {
        notify(DOC_TEXT.noStore, undefined, false, undefined, at);
        return;
      }
      const doc: Dc.DocFile = {
        id,
        name: f.name,
        kind: Dc.docKindOf(f.name, f.type),
        at: new Date().toISOString(),
        size: f.size,
        dev: deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1),
        ...(f.type ? { mime: f.type } : {}),
        ...(ws.profile?.name ? { by: ws.profile.name } : {}),
        ...(Dc.hasMacros(f.name) ? { macro: true as const } : {}),
      };
      dispatch({ type: 'docAdd', doc, ...(attachTo ? { attachTo } : {}) });
      last = id;
      n++;
    }
    if (n) sayLive(DOC_TEXT.added(n));
    if (last) setDocOpen(last);
    return last;
  };
  // F-258 (V235): leeres Text-Dokument bzw. leere Tabelle anlegen und gleich zum Bearbeiten öffnen
  const [docFresh, setDocFresh] = useState<string | null>(null);
  const noteRefTitle = (rid: string) => {
    const t = noteByIdOf(ws, rid);
    return t ? noteTitleOf(t) : undefined;
  };
  const newBlankDoc = async (kind: 'word' | 'note' | 'excel' | 'sheet', from?: Element | null, attachTo?: string, sheetId?: string, openOnly?: boolean) => {
    docAnchor.current = from ?? document.activeElement;
    docAttach.current = attachTo;
    const taken = (ws.docs ?? []).map((d) => d.name);
    // V282 (F-267, Regel „Was aus einer Sache entsteht, trägt ihren Namen“): an einer Notiz heißt das Dokument wie die Notiz
    const owner = attachTo ? (ws.notes ?? []).find((n) => n.id === attachTo) : undefined;
    // V288 (F-272): aus einem ganzen Sheet – das Dokument heißt wie das Sheet
    const view = kind === 'sheet' && sheetId ? viewById(ws, sheetId) : undefined;
    if (kind === 'sheet' && !view) return;
    const ownTitle = owner ? noteTitleOf(owner) : view ? view.name.trim() : '';
    const base = baseFrom(ownTitle === NOTE_TEXT.untitled ? '' : ownTitle, kind === 'excel' ? NT_TEXT.sheetName : NT_TEXT.textName);
    const name = freeName(base, kind === 'excel' ? 'xlsx' : 'docx', taken);
    // V287 (F-272): aus einer Notiz – ihr Text, Links und Quellen als Word-Dokument; Verweise mit aktuellem Titel
    const refTitle = (rid: string) => (rid.startsWith('d:') ? Dc.docById(ws, rid.slice(2))?.name : noteRefTitle(rid));
    const bytes = view
      ? await notesDocx(
          ownTitle || NT_TEXT.textName,
          // Kanban: je Spalte ein Kapitel, archivierte Spalten fehlen; sonst die Liste in ihrer Reihenfolge
          (() => {
            const ch = view.kind === 'kanban'
              ? boardChapters(view.cols ?? [], (id) => noteByIdOf(ws, id))
              : chaptersOf(noteIdsIn(view).map((id) => noteByIdOf(ws, id)).filter((n): n is Note => !!n));
            // V289 (F-272): Aufgaben-Sheets mit Haken ☐/☑︎ vor jedem Kapitel, wahlweise nur offene Aufgaben
            const marked = isTaskSheet(view) ? taskChapters<Note>(ch, (n) => isFinished(n.state), !!openOnly) : ch;
            return marked.map((c) => ('note' in c ? { ...c, note: shownNote(c.note as Note) } : c));
          })(),
          { sources: NT_TEXT.fromNoteSources, image: NT_TEXT.fromNoteImage, untitled: NOTE_TEXT.untitled },
          refTitle,
        )
      : kind === 'note' && owner
        ? await noteDocx(shownNote(owner), { sources: NT_TEXT.fromNoteSources, image: NT_TEXT.fromNoteImage }, (rid) => (rid.startsWith('d:') ? Dc.docById(ws, rid.slice(2))?.name : noteRefTitle(rid)))
        : kind === 'excel'
          ? await blankXlsx(NT_TEXT.sheetTab)
          : await blankDocx();
    const id = await takeDocs([new File([bytes as BlobPart], name, { type: kind === 'excel' ? XLSX_MIME : DOCX_MIME })]);
    if (!id) return;
    setDocFresh(id);
    sayLive(kind === 'sheet' ? (openOnly ? NT_TEXT.fromSheetOpenCreated(name) : NT_TEXT.fromSheetCreated(name)) : kind === 'note' ? NT_TEXT.fromNoteCreated(name) : NT_TEXT.created(name));
  };
  // V272 (F-267): „+ Dokument …“ an einer Notiz legt neu an bzw. wählt vom Gerät – und hängt an
  useEffect(() => {
    const on = (e: Event) => {
      const r = (e as CustomEvent<Dc.DocNewRequest>).detail;
      if (!r) return;
      if (r.kind === 'file') {
        pickDocs(document.activeElement, r.attachTo);
      } else void newBlankDoc(r.kind, document.activeElement, r.attachTo, r.sheet, r.openOnly);
    };
    window.addEventListener(Dc.DOC_NEW_EVENT, on);
    return () => window.removeEventListener(Dc.DOC_NEW_EVENT, on);
  });
  // V190 (W7): Volltext der Dokumente für die Suche – einmal je Inhalt aus dem Gerätespeicher lesen (nur hier)
  const docTextDone = useRef(new Map<string, string>());
  useEffect(() => {
    for (const d of Dc.docsOf(ws)) {
      const stamp = `${d.saved ?? d.at}|${d.size ?? ''}`;
      if (docTextDone.current.get(d.id) === stamp || !['word', 'excel', 'text', 'iwork'].includes(d.kind)) continue;
      docTextDone.current.set(d.id, stamp);
      void getDoc(d.id).then(async (st) => (st ? setDocText(d.id, await textFrom(d.kind, await st.blob.arrayBuffer())) : undefined));
    }
  }, [ws.docs]); // eslint-disable-line react-hooks/exhaustive-deps
  const removeDoc = (doc: Dc.DocFile) => {
    setDocOpen(null);
    dispatch({ type: 'docRemove', id: doc.id });
    // Inhalt und alle Fassungen (V263) erst nach der Frist für „Rückgängig“ löschen
    const t = window.setTimeout(() => Dc.storedKeys(doc).forEach((k) => void delDoc(k)), 15000);
    notify(DOC_TEXT.removed(doc.name), 12000, false, { label: DOC_TEXT.undo, run: () => (window.clearTimeout(t), dispatch({ type: 'docAdd', doc })) });
  };
  const openTasksCockpit = () => {
    openNotesCockpit();
    setOverviewNotes(false);
    setOverviewTasks(true);
  };
  /** V141 (K14): Eingang zeigen – wie ein Sheet aus der Suche. */
  const openInbox = () => {
    const v = viewById(ws, In.INBOX_ID);
    if (v) openNoteHit({ kind: 'view', view: v });
  };
  /** V310: Adresse der Seite im aktiven Portal (Source Desk) – sonst null. */
  const pageOfActive = (): string | null => {
    if (!active) return null;
    const pm = ws.panels.find((x) => x.id === active);
    const tab = pm?.tabs.find((t) => t.id === pm.activeTab);
    return tab?.url || null;
  };
  /** F-206 Schritt 3 (P3): Note bzw. Sheet im obersten Pad anlegen (Suche, Hilfe). */
  const newNoteHere = (kind: 'note' | NoteViewKind, tpl?: string, focus = true) => {
    // V271 (Recherche: Seite und Notiz gehören zusammen): Im Source Desk bekommt eine neue Notiz die Seite des aktiven
    // Portals gleich als Quelle – wie „Neue Notiz zu dieser Seite“; sie öffnet frei schwebend neben der Seite.
    if (kind === 'note' && !notesMode && !tasksMode && active) {
      const pm = ws.panels.find((x) => x.id === active);
      const tab = pm?.tabs.find((t) => t.id === pm.activeTab);
      if (tab?.url) return noteForPage({ url: tab.url, title: NS.sourceForUrl(ws, tab.url)?.title || NS.pageTitle(tab.url) });
    }
    const ids = [newId(), newId(), newId()];
    const by = ws.profile?.name || undefined;
    const own = tasksMode && kind !== 'note';
    const area = notesMode || tasksMode ? undefined : ('float' as const);
    const r = padOpenResult(ws, { desk: win, create: kind, ids, by, tpl, own, area });
    if (r.result === 'missing') return;
    setPadsHidden(false);
    dispatch({ type: 'padCreate', desk: win, kind, ids, by, own, area, ...(tpl ? { tpl } : {}) });
    // V88 (BL2): Fokus auf den neuen Reiter
    if (!focus) return;
    if (kind === 'kanban' && r.sheet) window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`[data-sheet="${r.sheet}"]`)), 0);
    if (kind === 'note' && r.id) {
      pickInPad(r.sheet, r.id);
      focusPadNote(r.pad);
    }
  };

  // V111 (Enrico: „Tastenkürzel zurück, wenn man ein Pad oder Panel versehentlich verschoben hat“): Strg/⌘+Z außerhalb
  // von Eingabefeldern macht die letzte Anordnung rückgängig (Portale, Pads, Notes & Docs Desk); Felder behalten ihr eigenes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.code !== 'KeyZ' || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
      e.preventDefault();
      const ok = props.undoLayout();
      if (typeof ok === 'object') return caseBack(ok);
      notify(ok ? LAYOUT_UNDO_TEXT.done : LAYOUT_UNDO_TEXT.none, 2500);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [notify]); // eslint-disable-line react-hooks/exhaustive-deps

  // F-228 (V111): Überlauf der Kopfleiste – die Mitte wird knapp (Suche bleibt), „»“ zeigt sie schwebend ganz
  const tbCenterRef = useRef<HTMLDivElement>(null);
  const tbOvf = useOverflow(tbCenterRef, { label: OVERFLOW_TEXT.toolbar, keep: '.tb-clock, .focus-meter, .tb-mode, .tb-casebox--keep', fill: true });

  /** V111 (Enrico): „Entscheidung“ neben den Sheets – freie Entscheidung anlegen, im Pad im Vollbild öffnen (E1-C). */
  const newDecisionHere = () => {
    const id = newId();
    dispatch({ type: 'dcAdd', id, ids: Array.from({ length: 5 }, newId), title: PAD_TEXT.newDecisionTitle, at: new Date().toISOString(), names: { criterion: [1, 2, 3].map(DECISION_TEXT.criterion), option: [1, 2].map(DECISION_TEXT.option) } });
    setWorkPad({ tab: 'decisions', decision: id });
  };

  /** F-141: Panel aus der Suche nach vorn holen und aktiv machen. */
  /**
   * V181 (F-141/F-118, Doc „Projekte in der Suche“ S4/S5): Projekt-Treffer öffnen. Projekt schon in einem Portal-Tab
   * offen → dorthin (wie Portale); sonst Project Desk mit Ansicht, Formular/Zeile bzw. hervorgehobenem Vorgang.
   * Alt/⌥+Enter öffnet Vorgang und Eintrag als Notiz im Pad.
   */
  const openProjectHit = (h: ProjectHit, asNote: boolean) => {
    const note = h.kind === 'task' || h.kind === 'entry' ? h.note : null;
    const t = targetOf(ws, h);
    if (h.kind === 'person') return openPersonCockpit(h.person.id);
    if (!t) return;
    if (note && (asNote || (!t.view && !t.form))) return openNoteHit({ kind: 'note', note, title: noteTitleOf(note), snippet: '' });
    if (h.kind === 'project') {
      const at = ws.panels.flatMap((pn) => pn.tabs.map((tab) => ({ pn, tab }))).find((x) => !x.tab.url && x.tab.project === h.project.id);
      if (at) return showPanel(at.pn.id, at.tab.id);
    }
    // gebundener Desk: das gefundene Projekt wird das gezeigte (wie „Öffnen“ am Inside)
    if (Dp.bindingOf(ws, win)) showProject(t.project);
    holdProjectLink(t);
    window.dispatchEvent(new CustomEvent(STEER_EVENT));
  };
  /** A503 (F-290, S3): benanntes Portal aufrufen – gezeigt wird es, sobald es da ist */
  const [setCall, setSetCall] = useState<string | null>(null);
  const callPortal = (id: string) => {
    const plan = planOpen(ws, id, win); const name = setOf(ws, id)?.name ?? '';
    setOverview(false);
    toSources(); // aus dem Notes & Docs Desk zurück zu den Portalen
    dispatch({ type: 'portalSetOpen', setup, id, max: rec, near: shownView.slots.find((s) => s.panels.some((m) => m.id === currentPanel()))?.id });
    notify(NAMED_TEXT.opened(name, plan.missing.length, plan.live.length > 0, plan.out), 2000);
    setSetCall(id);
  };
  useEffect(() => {
    if (!setCall) return;
    const at = panelsOfSet(ws, setCall, win)[0] ?? panelsOfSet(ws, setCall)[0];
    setSetCall(null);
    if (at) showPanel(at.id);
  }, [setCall]); // eslint-disable-line react-hooks/exhaustive-deps
  /** A532 (F-292): Portal aus dem Dock – freier Slot, sonst Tausch mit dem vorderen Portal des aktiven Slots */
  const openDocked = (id: string) => {
    if (scrollOn) {
      setActive(id);
      reveal(id);
      window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`[data-panel-id="${id}"] [role="tab"][aria-selected="true"]`), { preventScroll: true }), 60);
      return;
    }
    const cur = shownView.slots.find((s) => s.panels.some((m) => m.id === currentPanel()));
    dispatch({ type: 'stackFront', setup, id, ...(cur && cur.id !== fixedStage() && shownView.slots.length >= rec ? { near: cur.id } : {}) });
    setActive(id);
    if (mode.kind === 'max') setMode({ kind: 'max', id });
    window.setTimeout(() => focusShown(document.querySelector<HTMLElement>(`[data-panel-id="${id}"] [role="tab"][aria-selected="true"]`), { preventScroll: true }), 50);
  };
  /** A532 (F-292): Der achte Tab liegt in einem neuen Portal im selben Stack – dort geht es weiter */
  const showMore = (id: string, from: string) => {
    dispatch({ type: 'stackFront', setup, id });
    setActive(id);
    if (mode.kind === 'max') setMode({ kind: 'max', id });
    notify(APP_TEXT.tabMore(from, TAB_MAX));
    sayLive(APP_TEXT.tabMore(from, TAB_MAX));
  };
  /** A541 (P17): Portal von rechts auf den Desk holen – freier Slot, sonst Tausch mit dem Slot ganz rechts, nie mit einer festen Main Stage */
  const undockPortal = (id: string) => {
    const name = ws.panels.find((x) => x.id === id)?.name ?? '';
    dispatch({ type: 'portalUndock', setup, id });
    setActive(id);
    scrollTo(0);
    notify(PORTAL_DOCK_TEXT.fetched(name));
    sayLive(PORTAL_DOCK_TEXT.fetched(name));
  };
  const dockPortal = (id: string) => {
    if (stageLockOf(id)?.single) return notify(STAGE_TEXT.lockedClose);
    // A541: Das weggelegte Portal ist nicht mehr das aktive, sonst liefe der Desk ihm nach
    if (over === 'scroll' && active === id) setActive(shownView.slots.flatMap((s) => (s.front.id !== id ? [s.front.id] : s.panels.filter((m) => m.id !== id).map((m) => m.id)))[0] ?? id);
    dispatch({ type: 'portalDock', setup, id });
    const name = ws.panels.find((x) => x.id === id)?.name ?? '';
    const said = over === 'scroll' ? PORTAL_DOCK_TEXT.right(name) : PORTAL_DOCK_TEXT.docked(name);
    notify(said);
    sayLive(said);
  };
  const showPanel = (id: string, tabId?: string) => {
    // F-27: Liegt das Panel in einem anderen Fenster, holt jenes es nach vorn.
    const other = ws.panels.find((x) => x.id === id && (x.win ?? '') !== win);
    if (other) {
      const target = other.win ?? '';
      if (tabId) dispatch({ type: 'selectTab', id, tab: tabId });
      // A482 (F-285): als Gast nur ein Fenster – der andere Desk erscheint hier
      if (asGuest()) return switchDesk(target);
      windows.show(target, id);
      if (!openAppWindow(target)) notify(POPUP_BLOCKED);
      return;
    }
    dispatch({ type: 'stackFront', setup, id });
    if (tabId) dispatch({ type: 'selectTab', id, tab: tabId });
    setActive(id);
    reveal(id); // A541
    if (mode.kind === 'max' && mode.id !== id) setMode({ kind: 'max', id });
  };

  /**
   * F-27: Panel (whole = ganze Area) in ein Fenster verschieben; null = neues Fenster. Das Ziel
   * öffnet sich bzw. kommt nach vorn – direkt aus dem Klick heraus, sonst blockt der Browser.
   */
  /**
   * F-160: anderen Desk zeigen. Ist er schon in einem eigenen Fenster offen, dorthin springen;
   * sonst zeigt dieses Browserfenster ihn (neu geladen mit seiner Id in der Adresse).
   */
  const switchDesk = (target: string) => {
    if (target === win) return;
    if (windows.open.has(target)) {
      if (!openAppWindow(target)) notify(POPUP_BLOCKED);
      return;
    }
    props.onSwitch(target, switchSaid(target));
  };
  /**
   * F-190: Diesen Desk verlassen, ohne neue Fenster: Zeigt ein anderes Fenster den Main Desk,
   * schließt sich dieses (geht nur bei selbst geöffneten); bleibt es offen oder gibt es keinen
   * Main Desk, zeigt dieses Fenster den Main Desk.
   */
  const leaveDesk = (said: string, to = '') => {
    if (!openRef.current.has(to)) return props.onSwitch(to, said);
    window.close();
    window.setTimeout(() => props.onSwitch(to, said), 300);
  };
  /** A543 (F-290): „Case schließen“ zurücknehmen, sein Desk liegt wieder da wie vorher */
  const caseBack = (gone: CaseGone) => {
    const said = CASE_SET_TEXT.reopened(windowName(gone.before, gone.win));
    dispatch({ type: 'caseReopen', gone });
    props.onSwitch(gone.win, said);
    window.setTimeout(() => flashOut({ text: said, ms: 2000, at: '.tb-win' }), 450);
  };
  // F-190: Gibt es den Desk dieses Fensters nicht mehr, wird es zum Main Desk (bzw. schließt sich,
  // wenn der Main Desk schon in einem anderen Fenster offen ist). Kurz warten, bis sich die offenen
  // Fenster gemeldet haben.
  const gone = deskGone(ws, win);
  useEffect(() => {
    if (!gone) return;
    const t = window.setTimeout(() => leaveDesk(DESK_GONE_TEXT.here), 1500);
    return () => window.clearTimeout(t);
  }, [gone]); // eslint-disable-line react-hooks/exhaustive-deps
  /** F-160: Ansage für den Desk, der gleich hier erscheint (Stelle im Ring nach dem Wechsel). */
  const switchSaid = (target: string) => {
    const ring = deskRing(ws, target, new Set([...windows.open].filter((w) => w !== win)));
    const at = ring.findIndex((d) => d.id === target);
    return deskSaid(windowName(ws, target), at, ring.length, panelsIn(ws.panels, target).length);
  };
  /** F-160: Alt/⌥+K – nächster bzw. voriger gesammelter Desk in diesem Fenster. */
  const stepDeskHere = (dir: 1 | -1) => {
    const next = stepDesk(deskRing(ws, win, windows.open), win, dir);
    if (!next) return sayLive(ws.windows.length ? DESK_NONE_HERE : DESK_ALONE);
    props.onSwitch(next.id, switchSaid(next.id));
  };
  /** F-160: alle Desks in dieses Fenster holen – die anderen Fenster geben ihren Desk ab. */
  const collectHere = () => {
    const others = [...windows.open].filter((w) => w !== win).length;
    if (others === 0) return notify(APP_TEXT.allHere(DESK_KEYS));
    quietUntil.current = Date.now() + 4000;
    windows.collect();
    notify(APP_TEXT.gathered(others, DESK_KEYS));
  };
  /** F-160: jeden gesammelten Desk wieder in einem eigenen Browserfenster öffnen (direkt aus dem Klick). */
  const distributeDesks = () => {
    if (asGuest()) return notify(GUEST_TEXT.oneWindow);
    const list = collectedDesks(ws, win, windows.open);
    if (list.length === 0) return notify(ws.windows.length ? APP_TEXT.allOwn : DESK_ALONE);
    const blocked = list.filter((d) => !openAppWindow(d.id));
    if (blocked.length === 0) return notify(APP_TEXT.spread(list.length));
    const opened = list.length - blocked.length;
    notify(APP_TEXT.spreadBlocked(opened, list.length, blocked.map((d) => d.name)), 8000);
  };
  /**
   * F-160: Automatisch sammeln – schließt ein Desk-Fenster, wartet sein Desk im Main Desk. Das
   * Fenster, das den Main Desk zeigt, sagt es an (nicht bei Neuladen: kurz warten, ob es wiederkommt;
   * nicht direkt nach „Desks hier sammeln“; nicht, wenn der Desk dabei aufgelöst wurde).
   */
  const quietUntil = useRef(0);
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const openRef = useRef(windows.open);
  const prevOpen = useRef(windows.open);
  openRef.current = windows.open;
  useEffect(() => {
    const gone = [...prevOpen.current].filter((w) => w !== win && !windows.open.has(w));
    prevOpen.current = windows.open;
    if (win !== '' || gone.length === 0) return;
    const t = window.setTimeout(() => {
      if (Date.now() < quietUntil.current || !ruleOn(wsRef.current, 'collect')) return;
      const names = gone.filter((w) => !openRef.current.has(w) && wsRef.current.windows.some((d) => d.id === w)).map((w) => `„${windowName(wsRef.current, w)}“`);
      if (names.length === 0) return;
      notify(APP_TEXT.backToMain(names, MAIN_NAME, DESK_KEYS));
    }, 2000);
    return () => window.clearTimeout(t);
  }, [windows.open]); // eslint-disable-line react-hooks/exhaustive-deps
  /** F-160: nach einem Wechsel ansagen und die Tastatur auf den Desk setzen (Tab des ersten Portals, sonst ⇄). */
  useEffect(() => {
    if (!props.said) return;
    const t = window.setTimeout(() => {
      sayLive(props.said);
      if (turnedHere(win)) return noteTurn(null); // A534: am Rad „Case“ gedreht, der Fokus bleibt dort
      const tab = document.querySelector<HTMLElement>('main .tile:not(.is-back) [role="tab"][aria-selected="true"]');
      focusShown(tab ?? document.querySelector<HTMLElement>('.tb-desk-switch button'), { preventScroll: true });
    }, 250);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toWindow = (id: string, target: string | null, whole: boolean) => {
    const slot = shownView.slots.find((s) => s.panels.some((m) => m.id === id));
    const ids = whole && slot ? slot.panels.map((m) => m.id) : [id];
    const dest = target ?? newId();
    if (dest === win) return;
    const lock = stageLockOf(id);
    if (lock && (whole || lock.single)) return notify(STAGE_TEXT.lockedMove);
    if (guest && ids.includes(guest.meta.id)) return notify(STAGE_TEXT.guestMove(guest.homeName));
    dispatch({ type: 'toWindow', ids, win: dest });
    const name = ws.panels.find((x) => x.id === id)?.name ?? '';
    const what = ids.length > 1 ? APP_TEXT.portals(ids.length) : APP_TEXT.quoted(name);
    if (!openAppWindow(dest)) return notify(APP_TEXT.movedBlocked(what, POPUP_BLOCKED));
    notify(APP_TEXT.movedTo(what, !!dest));
  };

  /** F-28: Einstellung, in der ein Panel gerade liegt (eigenes Fenster: diese, sonst die zuletzt gesehene). */
  const setupOfPanel = (id: string): ScreenSetup | null => {
    const w = ws.panels.find((x) => x.id === id)?.win ?? '';
    return w === win ? setup : setupOfWindow(ws, w);
  };
  /** F-28: Panel bzw. ganze Area (whole) eines Panels. */
  const moveIds = (id: string, whole: boolean) => {
    const from = setupOfPanel(id);
    const slots = from === setup ? shownView.slots : from ? viewOf(ws, from).slots : [];
    const slot = slots.find((s) => s.panels.some((m) => m.id === id));
    return whole && slot ? slot.panels.map((m) => m.id) : [id];
  };
  /** F-28: Ziele für ein Panel bzw. seine ganze Area. */
  const targetsFor = (id: string, whole: boolean): MoveTarget[] => {
    const from = setupOfPanel(id);
    return from ? moveTargets(ws, moveIds(id, whole), from) : [];
  };

  /**
   * F-28: Panel (whole = ganze Area) auf eine Area legen – auch in einem anderen Fenster, das sich
   * dann öffnet bzw. nach vorn kommt (direkt aus dem Klick heraus, sonst blockt der Browser).
   */
  const moveTo = (id: string, t: MoveTarget, whole: boolean) => {
    const ids = moveIds(id, whole);
    const from = setupOfPanel(id);
    if (t.disabled || !from) return;
    const lock = stageLockOf(id);
    if (lock && (whole || lock.single)) return notify(STAGE_TEXT.lockedMove);
    dispatch({ type: 'move', ids, from, win: t.win, area: t.area });
    const name = ws.panels.find((x) => x.id === id)?.name ?? '';
    const what = ids.length > 1 ? APP_TEXT.portals(ids.length) : APP_TEXT.quoted(name);
    const where = t.area === NEW_AREA ? APP_TEXT.ownSlot : t.area ? APP_TEXT.onSlot(t.label) : '';
    if (t.win === win) return notify(APP_TEXT.nowAt(what, where));
    const there = APP_TEXT.inDesk(where, windowName(ws, t.win));
    if (!openAppWindow(t.win)) return notify(APP_TEXT.nowAtBlocked(what, there, POPUP_BLOCKED));
    notify(APP_TEXT.nowAt(what, there));
  };

  /**
   * F-27/F-28: Panels aus anderen Fenstern hierher holen – auf freie Areas, der Rest
   * liegt im Dock (F-292). Gibt die Ansage zurück.
   */
  const fetchHere = (ids: string[]): string => {
    const { moved, ws: after } = fetchPanels(ws, ids, setup);
    if (moved > 0) dispatch({ type: 'fetch', ids, setup });
    const docked = viewOf(after, setup).dock.filter((p) => ids.includes(p.id)).length;
    const text = `${RADAR_TEXT.fetched(moved)}${docked ? ` ${over === 'scroll' ? PORTAL_DOCK_TEXT.someRight(docked) : PORTAL_DOCK_TEXT.some(docked)}` : ''}`;
    notify(text);
    return text;
  };

  // ---------------------------------------------------------------- Panels

  const activate = (id: string) => {
    if (swapFrom && swapFrom !== id) {
      if (stageLockOf(swapFrom) || stageLockOf(id)) {
        setSwapFrom(null);
        setActive(id);
        return notify(STAGE_TEXT.lockedSwap);
      }
      dispatch({ type: 'swap', setup, a: swapFrom, b: id });
      setSwapFrom(null);
    }
    setActive(id);
  };
  activateRef.current = activate;

  // ---------------------------------------------------------------- F-155 Größe per Tastatur

  const slotOfPanel = (id: string | null) => (id ? view.slots.find((s) => s.panels.some((m) => m.id === id)) : undefined);
  const slotName = (s: Slot) => areaLabel(ws, s) || s.front.name;
  const startSizeMode = (id?: string) => {
    const target = id ?? currentPanel();
    const slot = slotOfPanel(target);
    if (!target || !slot) return notify(TOPBAR_TEXT.slotFirst);
    setActive(target);
    setSizeMode(true);
    setSizeSaid(APP_TEXT.adjustStart(slotName(slot), placeText(slot.rect)));
  };
  sizeKeyRef.current = (e: KeyboardEvent) => {
    // F-155: Alt+G (Mac ⌥G) bzw. G im Größen-Modus = alle Areas gleich verteilen.
    const evenly = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (tileMode) return evenNotes();
      if (mode.kind !== 'area') setMode({ kind: 'area' });
      dispatch({ type: 'distribute', setup });
      const text = FIXED_TEXT.slotsEven(view.slots.length);
      if (sizeMode) setSizeSaid(text);
      else notify(text);
    };
    // V209 (F-64 G4): Alt/⌥+Umschalt+G – Gruppen reihum (Alle → Gruppe 1 → …)
    if (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyG' && !e.repeat) {
      if (!Grp.groupsOf(ws, here).some((g) => g.panels.length)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      notify(pickGroup(Grp.cycleGroup(ws, here, 1)));
      return;
    }
    if (e.altKey && !e.metaKey && e.code === 'KeyG' && !e.repeat) return evenly();
    // V210 (F-200 Untersuchen, Doc V210 U9): Alt/⌥+Umschalt+I – Untersuchen-Slot am aktiven Portal im Entwickler-Modus
    if (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyI' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      // A467: Steht der Fokus im Untersuchen-Slot, gilt das Portal seines Reiters
      const cur = currentPanel();
      const curMeta = ws.panels.find((x) => x.id === cur);
      const id = (curMeta && !activeTab(curMeta).url && activeTab(curMeta).inspect) || cur;
      const pm = id ? ws.panels.find((x) => x.id === id) : undefined;
      if (!pm?.dev) return notify(INSPECT_TEXT.needDev);
      if (!pm.devView?.inspect && !panelUrl(pm)) return notify(INSPECT_TEXT.btnNone);
      return toggleInspect(pm.id);
    }
    // V141 (F-106, K14 I4): Alt/⌥+E öffnet überall den Gedankenparkplatz (vorher frei)
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return setParkOpen(true);
    }
    // V143 (F-238 S2): Alt/⌥+W öffnet überall die Schreibfläche „Handschrift“ (vorher frei)
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyW' && !e.repeat && !document.querySelector('dialog.inkdlg[open]')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return openInk();
    }
    // V186 (F-90/F-107, T2): Alt/⌥+O – in einer Notiz Fokus auf diese Karte starten, sonst den Fokus-Timer öffnen
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyO' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const card = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-note-id]');
      return card?.dataset.noteId ? startFocusOn(card.dataset.noteId) : openFocusTimer();
    }
    // V196 (F-90 Rest, Doc V195 M4): Alt/⌥+R öffnet die Liste aller Timer (Alt/⌥+Q ist in der Notiz „Quelle wählen“)
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyR' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return openTimerList();
    }
    // V187 (S, Z10): Alt/⌥+U öffnet die Stechuhr
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyU' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return toggleClock();
    }
    // V234 (F-256, EM3): Alt/⌥+? (Taste ß/? bzw. /) schaltet den Erklär-Modus
    if (e.altKey && !e.metaKey && !e.ctrlKey && (e.code === 'Minus' || e.code === 'Slash') && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return toggleExplain();
    }
    // V223 (Doc „Uhr mit Klapp-Anzeige“, U11): Alt/⌥+D öffnet das Blatt der Uhr (Timer · Kalender)
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyD' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return openDeskClock();
    }
    // V264 (F-116 FS4): Alt/⌥+Umschalt+F – Arbeit · Feierabend (vor Alt/⌥+F)
    if (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyF' && !e.repeat) {
      if (!AW.hasWork(ws)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      awSwitch(!awOff, false, document.querySelector('.tb-awbox'));
      return;
    }
    // F-221 (FB4): Alt/⌥+F öffnet Feedback am Ort (auch über offenen Fenstern, nicht über Feedback selbst)
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyF' && !e.repeat && !document.querySelector('dialog.fbq')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return openFeedback(document.querySelector('.tb-gear'));
    }
    // V83 (F-206 Schritt 5, N11): Alt/⌥+N öffnete das Menü „Notizen & Dokumente“ (bis V188 „Notizen & Aufgaben“);
    // V189 (F-248, W16): Alt/⌥+B das Menü „Aufgaben“ (im Überlauf „»“ der Knopf dort)
    if (e.altKey && !e.metaKey && !e.ctrlKey && (e.code === 'KeyN' || e.code === 'KeyB') && !e.repeat && !shownModal()) {
      // V310 (Enrico, Prüfpunkt 4 „Mit der Tastenkombination funktioniert das nicht“): Im Source Desk mit einer Seite im
      // aktiven Portal legt Alt/⌥+N gleich die Notiz zu dieser Seite an (Quelle gesetzt, öffnet daneben) – ohne Umweg über „New“.
      if (e.code === 'KeyN' && !e.shiftKey && !notesMode && !tasksMode && pageOfActive()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        newNoteHere('note');
        return;
      }
      // V227: beide öffnen das Rad „New“ – Alt/⌥+N auf der Seite „Note“, Alt/⌥+B auf „Task“
      if (newCtl.current) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openNewRef.current(e.code === 'KeyB' ? 'task' : 'note');
        return;
      }
    }
    if (sizeMode && !e.ctrlKey && !e.metaKey && e.code === 'KeyG') return evenly();
    // Alt+A (Mac ⌥A) startet und beendet – linke oder rechte Alt-Taste (AltGr meldet zusätzlich Strg).
    if (e.altKey && !e.metaKey && e.code === 'KeyA' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (sizeMode) setSizeMode(false);
      else startSizeMode();
      return;
    }
    if (!sizeMode || e.ctrlKey || e.metaKey) return;
    const done = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      done();
      setSizeMode(false);
      return;
    }
    const slot = slotOfPanel(currentPanel());
    if (!slot) return;
    const name = slotName(slot);
    if (e.code === 'KeyM' || e.code === 'KeyF') {
      done();
      const isMax = mode.kind === 'max';
      setMode(isMax ? { kind: 'area' } : { kind: 'max', id: slot.front.id });
      setSizeSaid(isMax ? APP_TEXT.backOnDash(name) : APP_TEXT.maximized(name));
      return;
    }
    if (e.key === 'Tab') {
      done();
      const order = T.readingOrder(view.tree);
      const i = order.indexOf(slot.id);
      const next = view.slots.find((s) => s.id === order[(i + (e.shiftKey ? -1 : 1) + order.length) % order.length]);
      if (!next) return;
      setActive(next.front.id);
      if (mode.kind === 'max') setMode({ kind: 'max', id: next.front.id });
      setSizeSaid(APP_TEXT.nowSlot(slotName(next), placeText(next.rect)));
      return;
    }
    const cmd = sizeCmdOf(e);
    if (!cmd || !view.tree) return;
    done();
    if (mode.kind !== 'area') setMode({ kind: 'area' });
    const next = sizeStep(view.tree, slot.id, cmd, min);
    if (JSON.stringify(next) === JSON.stringify(view.tree)) {
      const horiz = cmd.kind === 'edge' && (cmd.dir === 'left' || cmd.dir === 'right');
      setSizeSaid(
        cmd.kind === 'edge' && !edgeFor(view.tree, slot.id, cmd.dir, cmd.other)
          ? cmd.other
            ? APP_TEXT.oneEdge(name, horiz)
            : APP_TEXT.noEdge(name, horiz)
          : APP_TEXT.stuck(name),
      );
      return;
    }
    if (!layoutTo(next)) return;
    const r = T.rects(next).get(slot.id);
    if (r) setSizeSaid(arrangeText(name, r));
  };

  /**
   * F-23: Alt/⌥+T = nächster Tab im aktiven Portal, Alt/⌥+P = nächstes Portal (Slots in
   * Lesereihenfolge, im Solo- und 2er-View wird mitgeschaltet); mit Umschalt jeweils rückwärts.
   * Danach liegt der Tastaturfokus auf dem sichtbaren Tab, die Ansage geht an die Live-Region.
   */
  /** F-194: Zoom eines Portals setzen, mit Ansage (NF-03). */
  const zoomPanel = (id: string, z: number) => {
    const meta = ws.panels.find((x) => x.id === id);
    if (!meta) return;
    // F-200 Stufe 2: im Entwickler-Modus kein freier Zoom (Zoom-Test in der Leiste)
    if (meta.dev) return sayLive(DEV_TEXT.noZoom(meta.name));
    const w = frameWidth(id);
    const cur = Math.round(shownZoom(meta, w));
    // F-194 Stufe 2: mit „Breite halten“ ändert Zoomen die gemerkte Seitenbreite, der Modus bleibt an
    if (meta.fit && w > 0) dispatch({ type: 'fitPanel', id, fit: fitFor(w, z) });
    else dispatch({ type: 'zoomPanel', id, zoom: z });
    sayLive(z === cur ? ZOOM_TEXT.edge(meta.name, z) : ZOOM_TEXT.said(meta.name, z));
  };
  /** F-194 Stufe 2: „Breite halten“ ein (Seite behält die Breite, die sie gerade hat) oder aus (Zoom bleibt, wie er gerade ist). */
  const fitPanel = (id: string, on: boolean) => {
    const meta = ws.panels.find((x) => x.id === id);
    const w = frameWidth(id);
    if (!meta || w <= 0) return;
    if (on) {
      const px = fitStart(w, zoomOf(meta));
      dispatch({ type: 'fitPanel', id, fit: px });
      sayLive(ZOOM_TEXT.fitOn(meta.name, px));
    } else {
      const z = shownZoom(meta, w);
      dispatch({ type: 'fitPanel', id, zoom: z });
      sayLive(ZOOM_TEXT.fitOff(meta.name, nearestStep(z)));
    }
  };
  const ZOOM_KEYS: Record<string, 1 | -1 | 0> = { Equal: 1, NumpadAdd: 1, BracketRight: 1, Minus: -1, NumpadSubtract: -1, Slash: -1, Digit0: 0, Numpad0: 0 };

  cycleKeyRef.current = (e: KeyboardEvent) => {
    // F-194: Alt/⌥+Plus/Minus zoomt das aktive Portal, Alt/⌥+0 setzt zurück (Plus/Minus auch auf deutscher Tastatur: + und -)
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code in ZOOM_KEYS && !shownModal()) {
      const cur = currentPanel();
      const meta = cur ? ws.panels.find((x) => x.id === cur) : undefined;
      if (!meta) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const dir = ZOOM_KEYS[e.code];
      return zoomPanel(meta.id, dir === 0 ? ZOOM_DEFAULT : zoomStep(Math.round(shownZoom(meta, frameWidth(meta.id))), dir));
    }
    if (!e.altKey || e.ctrlKey || e.metaKey || (e.code !== 'KeyT' && e.code !== 'KeyP' && e.code !== 'KeyZ' && e.code !== 'KeyL' && e.code !== 'KeyK' && e.code !== 'KeyJ')) return;
    // nicht hinter offenen Dialogen (Hilfe, Design, Hinweis, Tour)
    if (shownModal()) return;
    // V272 (allgemeine Regel): in einer offenen Notiz gehört Alt/⌥+Z der Notiz („Zuständig“, P7) – vorher holte es
    // zugleich das zuletzt Geschlossene zurück und die Auswahl „Zuständig“ ging nie auf
    if (e.code === 'KeyZ' && (document.activeElement as HTMLElement | null)?.closest('.note')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    // F-24: Alt/⌥+Z holt das zuletzt Geschlossene zurück
    if (e.code === 'KeyZ') return e.repeat ? undefined : restore();
    // F-170: Alt/⌥+J öffnet die Slotmaschine
    if (e.code === 'KeyJ') return e.repeat ? undefined : setJackpot(true);
    // F-160: Alt/⌥+K nächster, mit Umschalt voriger gesammelter Desk
    if (e.code === 'KeyK') return e.repeat ? undefined : stepDeskHere(e.shiftKey ? -1 : 1);
    // F-40: Alt/⌥+L öffnet den Launcher bzw. geht hinein; steht der Fokus schon darin, schließt er
    if (e.code === 'KeyL') {
      if (e.repeat) return;
      if (launcher.open && document.activeElement?.closest('.launcher, .launcher-min')) {
        setLauncher({ open: false });
        sayLive(APP_TEXT.launcherClosed);
        return window.setTimeout(() => document.querySelector<HTMLElement>('.tb-launcher')?.focus());
      }
      return showLauncher();
    }
    const dir = e.shiftKey ? -1 : 1;
    const say = (text: string) => {
      // gleicher Text zweimal hintereinander soll erneut angesagt werden
      sayLive(text);
      if (sizeMode) setSizeSaid(text);
    };
    const focusTab = (id: string) =>
      // nach dem Neuzeichnen (setTimeout statt requestAnimationFrame: läuft auch, wenn das Fenster im Hintergrund ist)
      window.setTimeout(() =>
        focusShown(document.querySelector<HTMLElement>(`[data-panel-id="${id}"] [role="tab"][aria-selected="true"]`), { preventScroll: true }),
      );
    const cur = currentPanel();
    if (!cur) return say(APP_TEXT.slotFirst);
    if (e.code === 'KeyT') {
      const meta = ws.panels.find((x) => x.id === cur);
      if (!meta) return;
      setActive(cur);
      const next = nextTabOf(meta, dir);
      if (!next) return say(tabAlone(meta));
      dispatch({ type: 'selectTab', id: cur, tab: next });
      say(tabSaid(meta, next));
      return focusTab(cur);
    }
    const order = T.readingOrder(groupFill?.tree ?? shownView.tree);
    const slots = order.map((sid) => shownView.slots.find((s) => s.id === sid)).filter((s): s is Slot => !!s);
    if (slots.length < 2) return say(PORTAL_ALONE);
    const here = slots.find((s) => s.panels.some((x) => x.id === cur)) ?? null;
    const next = stepIn(slots, here, dir);
    if (!next) return;
    const id = next.front.id;
    setActive(id);
    if (mode.kind === 'max') setMode({ kind: 'max', id });
    say(portalSaid(next.front, slots.indexOf(next), slots.length, next.panels.length));
    focusTab(id);
  };

  /**
   * F-155 Mausrad: Im Größen-Modus liegt über jedem Panel eine durchsichtige Fläche (die
   * eingebettete Seite bekäme das Scrollen sonst selbst). Scrollen verschiebt die Kante in
   * Scrollrichtung – hoch/runter die untere bzw. obere, links/rechts (Trackpad, Umschalt+Rad) die
   * rechte bzw. linke. Gesammelt je Bild, damit es flüssig bleibt.
   */
  const wheel = useRef<{ leaf: string; dx: number; dy: number; frame: number }>({ leaf: '', dx: 0, dy: 0, frame: 0 });
  const applyWheelRef = useRef<() => void>(() => {});
  applyWheelRef.current = () => {
    const w = wheel.current;
    w.frame = 0;
    const slot = view.slots.find((s) => s.id === w.leaf);
    const tree = view.tree;
    const { dx, dy } = w;
    w.dx = 0;
    w.dy = 0;
    if (!slot || !tree) return;
    // Ein Raster des Mausrads (≈ 100 px) ≈ 5 % – wie ein Tastenschritt; Trackpads liefern feinere Schritte.
    const SPEED = 0.35;
    let t = tree;
    if (dx) {
      const edge = edgeFor(t, slot.id, dx > 0 ? 'right' : 'left', false);
      if (edge) t = T.resizeEdge(t, slot.id, edge, (dx * SPEED) / iw, min);
    }
    if (dy) {
      const edge = edgeFor(t, slot.id, dy > 0 ? 'bottom' : 'top', false);
      if (edge) t = T.resizeEdge(t, slot.id, edge, (dy * SPEED) / ih, min);
    }
    if (t === tree) return;
    if (!layoutTo(t)) return;
    const r = T.rects(t).get(slot.id);
    if (r) setSizeSaid(arrangeText(slotName(slot), r));
  };
  const onSizeWheel = (e: React.WheelEvent, slot: Slot) => {
    let dx = e.deltaX;
    let dy = e.deltaY;
    // Mausrad mit Umschalt = waagrecht (Windows meldet es weiter als deltaY).
    if (e.shiftKey && !dx) {
      dx = dy;
      dy = 0;
    }
    const lines = e.deltaMode === 1 ? 16 : 1;
    const w = wheel.current;
    if (w.leaf !== slot.id) Object.assign(w, { leaf: slot.id, dx: 0, dy: 0 });
    w.dx += dx * lines;
    w.dy += dy * lines;
    if (active !== slot.front.id) setActive(slot.front.id);
    if (!w.frame) w.frame = requestAnimationFrame(() => applyWheelRef.current());
  };

  /** Panel, das auf einer Area sichtbar ist (beim Stapel das vorderste). */
  const shown = (slotId: string): PanelMeta | null => shownView.slots.find((s) => s.id === slotId)?.front ?? null;

  // F-06: Verdecktes (Tabs im Hintergrund, Portale hinten im Stack) lädt erst beim Ansehen und pausiert nach einer Weile.
  /** A541 (P17): Portale rechts vom Desk an ihrer jetzigen Stelle. Füllt eine Gruppe den Desk, gilt solange die Leiste wie beim Dock */
  const scrollOn = !!room && !groupFill && !phone && !notesMode && !tasksMode && !projectsMode;
  const stillRect = room?.still ? shownView.slots.find((s) => s.id === room.still)?.rect : undefined;
  const rightTiles = scrollOn ? shownView.dock.map((meta, i) => { const r = room.rects[i]!; const rect = { ...r, x: r.x - atX }; return { meta, rect, seen: seenAt(rect, stillRect) }; }) : [];
  /** Portal ganz ins Bild holen, wenn der Desk scrollt */
  const reveal = (id: string) => {
    if (!scrollOn) return;
    const i = shownView.dock.findIndex((m) => m.id === id);
    if (i >= 0) return rightTiles[i]!.seen === 'all' ? undefined : scrollTo(room.stops[i + 1]!);
    const s = shownView.slots.find((x) => x.panels.some((m) => m.id === id));
    if (s && atX > 0 && s.id !== room.still && seenAt(s.rect, stillRect) !== 'all') scrollTo(0);
  };
  /** Trackpad oder Magic Mouse quer über Kopfzeilen und Ränder. Über den Seiten selbst scrollt die Seite */
  const onDeskWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    for (let el = e.target as HTMLElement | null; el && el !== e.currentTarget; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    scrollTo(atX + e.deltaX / iw, false);
  };
  const dockedIds = shownView.dock.map((m) => m.id).join('|');
  useEffect(() => {
    if (over !== 'scroll' || !active) return;
    if (shownView.dock.some((m) => m.id === active)) {
      // Eine Gruppe füllt den Desk: Dort gibt es kein Rechts, das Portal kommt wie aus dem Dock auf einen Slot
      if (groupFill && mode.kind === 'area') return dispatch({ type: 'portalUndock', setup, id: active });
      if (mode.kind === 'split') return setMode({ kind: 'area' });
      if (rightTiles.find((r) => r.meta.id === active)?.seen === 'out') reveal(active);
    } else {
      const s = shownView.slots.find((x) => x.front.id === active);
      if (s && atX > 0 && seenAt(s.rect, stillRect) === 'out') reveal(active);
    }
  }, [active, dockedIds, over, mode.kind, !groupFill]); // eslint-disable-line react-hooks/exhaustive-deps
  const pauseShown: PanelMeta[] =
    mine.length === 0
      ? []
      : mode.kind === 'max'
        ? ws.panels.filter((x) => x.id === mode.id)
        : mode.kind === 'split'
          ? splitSelection(view, active && areaOf(view, active), splitCount(mode.count)).map(shown).filter((m): m is PanelMeta => !!m)
          : [...shownView.slots.filter((s) => atX === 0 || seenAt(s.rect, stillRect) !== 'out').map((s) => s.front), ...rightTiles.flatMap((r) => (r.seen === 'out' ? [] : r.meta))];
  // F-202: Sources mit „Nie pausieren“
  /** F-202: Einstellungen öffnen und auf „Verdecktes pausieren“ springen */
  const openPauseSettings = () => openGear(() => document.getElementById('set-pause')?.focus());
  /**
   * V208: Zahnrad „Einstellungen“ öffnen – steckt es in der eingeklappten Kopfleiste, klappt sie erst auf
   * (sonst hat der Knopf keine Lage und das Menü bliebe unsichtbar). Danach optional `then`.
   */
  const openGear = (then?: () => void) => {
    const gear = document.querySelector<HTMLButtonElement>('button.tb-gear');
    if (!gear) return;
    const wait = ovfReveal(gear) ? 160 : 0;
    window.setTimeout(() => {
      if (gear.getAttribute('aria-expanded') !== 'true') gear.click();
      if (then) window.setTimeout(then, 80);
    }, wait);
  };
  const keptSrc = useMemo(() => keptSources(ws), [ws.bookmarks]);
  const { isAwake, asleep, touch: usedNow, pauseNow } = usePause([...shownView.slots.flatMap((s) => s.panels), ...shownView.dock], pauseShown, pauseMinutes(ws), shownMinutes(ws), active, keptSrc);
  /** F-06 Stufe 2: Tab geladen? „Nicht pausieren“ (Portal oder Tab) immer; im pausierten Portal sonst nichts. */
  const tabAwake = (meta: PanelMeta, tab: string) => keepTabOf(meta, tab, keptSrc) || (!asleep(meta.id) && isAwake(tabKey(meta.id, tab)));

  /**
   * F-207 (V97, M1/M2/M7): Main Stage dieses Slots – Scheinwerfer im Portal-Kopf und Eintrag im ⋮. Eine Stage je Desk;
   * eine neue löst die alte ab, die Meldung am Ort bietet „Rückgängig“. Nur im Source Desk (M9).
   */
  const stageOf = (slot: Slot) => {
    const cur = St.stageOf(ws, win);
    // V202 (M7): ruht, solange eine Stage eines anderen Desks hier zu Gast ist
    const rests = cur?.area === slot.id && St.stageRests(ws, win, !!binding);
    const on = cur?.area === slot.id && !rests;
    const g = rests ? St.globalStage(ws) : undefined;
    const gName = g ? ws.panels.find((x) => x.id === St.stageFrontId(ws, g.home, g.stage.area))?.name ?? '' : '';
    return {
      on,
      rests: rests ? gName : undefined,
      allDesks: on
        ? {
            on: !!cur?.allDesks,
            insides: cur?.insides !== false,
            onSet: (all: boolean) => {
              const name = slotName(slot);
              const r = St.setAllDesks(ws, win, all, St.shareOf(slot.rect));
              dispatch({ type: 'stageAll', desk: win, on: all, share: St.shareOf(slot.rect) });
              const text = !all ? STAGE_TEXT.allCleared(name) : r.replaced !== undefined ? STAGE_TEXT.allReplaced(name, windowName(ws, r.replaced)) : STAGE_TEXT.allSet(name);
              return { text, undo: () => dispatch({ type: 'stageAllRestore', undo: r.undo }) };
            },
          }
        : undefined,
      fixed: on && !!cur?.fixed,
      minW: on ? cur?.minW : undefined,
      minH: on ? cur?.minH : undefined,
      onEdit: (patch: Partial<Pick<St.Stage, 'fixed' | 'minW' | 'minH'>>) => dispatch({ type: 'stageEdit', desk: win, patch }),
      onToggle: () => {
        const name = slotName(slot);
        const r = St.setStage(ws, win, on ? null : slot.id);
        dispatch({ type: 'stageSet', desk: win, area: on ? null : slot.id });
        // F-217 (V98): bei der ersten Main Stage einmal die Tour – nach der Meldung am Ort
        if (!on && !PROBE && tourAutoStart('stage')) window.setTimeout(() => setTour((x) => x ?? 'stage', true), 2300);
        const prev = r.undo && r.undo.area !== slot.id ? shownView.slots.find((x) => x.id === r.undo!.area) : undefined;
        const text = on ? STAGE_TEXT.cleared(name) : prev ? STAGE_TEXT.replaced(name, slotName(prev)) : STAGE_TEXT.set(name);
        return { text, undo: () => dispatch({ type: 'stageRestore', desk: win, undo: r.undo }) };
      },
    };
  };

  /**
   * F-207 M9 (V203): „Hierher holen“ – die Stage „auf allen Desks“ samt Slot aus ihrem Heimat-Desk in diesen Desk; hier
   * steht sie dann auf allen Desks (an derselben Seite, mit demselben Anteil). Meldung am Ort mit „Rückgängig“.
   */
  const fetchGuestStage = (at: Element | null) => {
    if (!guestRaw) return;
    const home = windowName(ws, guestRaw.home);
    const name = guestMeta?.name ?? '';
    const r = SF.fetchStage(ws, setup, guestKey);
    if (!r.ok) return notify(r.why === 'full' ? STAGE_TEXT.fetchFull : STAGE_TEXT.fetchNone, undefined, false, undefined, at);
    dispatch({ type: 'stageFetch', setup, prefer: guestKey });
    const prev = r.replaced !== undefined ? shownView.slots.find((x) => x.id === St.stageOf(ws, win)?.area) : undefined;
    const text = prev ? STAGE_TEXT.fetchedReplaced(name, slotName(prev)) : STAGE_TEXT.fetched(name, home);
    notify(text, 10000, false, { label: STAGE_TEXT.undo, run: () => { dispatch({ type: 'stageFetchRestore', undo: r.undo }); notify(STAGE_TEXT.fetchUndone(name, home)); } }, at);
  };
  /** V202 (M12/M13): Scheinwerfer und „Main Stage …“ der Gast-Stage – Änderungen gelten im Heimat-Desk. */
  const guestStageProps = guest && {
    on: true,
    fixed: !!guest.stage.fixed,
    minW: guest.stage.minW,
    minH: guest.stage.minH,
    from: guest.homeName,
    onFetch: fetchGuestStage,
    onEdit: (patch: Partial<Pick<St.Stage, 'fixed' | 'minW' | 'minH'>> & { insides?: boolean }) => dispatch({ type: 'stageEdit', desk: guest.home, patch }),
    onToggle: () => {
      const r = St.setStage(ws, guest.home, null);
      dispatch({ type: 'stageSet', desk: guest.home, area: null });
      return { text: STAGE_TEXT.cleared(guest.meta.name), undo: () => dispatch({ type: 'stageRestore', desk: guest.home, undo: r.undo }) };
    },
    allDesks: {
      on: true,
      insides: guest.stage.insides !== false,
      onSet: (all: boolean) => {
        const r = St.setAllDesks(ws, guest.home, all);
        dispatch({ type: 'stageAll', desk: guest.home, on: all });
        return { text: all ? STAGE_TEXT.allSet(guest.meta.name) : STAGE_TEXT.allCleared(guest.meta.name), undo: () => dispatch({ type: 'stageAllRestore', undo: r.undo }) };
      },
    },
  };
  /** V202: Seiten der Stage „auf allen Desks“ liegen in der festen Ablage (kein Neuladen beim Desk-Wechsel). */
  const keptStageId = (() => {
    const g = St.globalStage(ws);
    return g ? St.stageFrontId(ws, g.home, g.stage.area, g.home === win ? view.key : guestKey) : undefined;
  })();
  // ---------------------------------------------------------------- A467 (F-200, Doc A466) Ort von „Untersuchen“
  const srcDesk = !notesMode && !tasksMode;
  const inspOn = IP.inspectedIn(ws, win ?? '');
  const isShown = (id: string) => pauseShown.some((x) => x.id === id);
  const inspHost = IP.inspectHost(ws, win ?? '');
  const floatAt = useFloatRect(inspPrefs, srcDesk && inspPrefs.place === 'float' && inspOn.length > 0);
  /** Wo „Untersuchen“ für dieses Portal gerade steht. Ist der Slot daneben nicht zu sehen (Vollbild), steht es im Portal. */
  const inspAt = (id: string): 'slot' | 'inside' | 'float' => {
    if (!srcDesk || phone) return 'inside';
    if (inspHost?.tabs.some((t) => IP.isInspectTab(t) && t.inspect === id)) return mode.kind === 'area' || isShown(inspHost.id) ? 'slot' : 'inside';
    return inspPrefs.place === 'float' && floatAt ? 'float' : 'inside';
  };
  const floats = inspOn.filter((x) => inspAt(x.id) === 'float');
  const floatFront = floats.find((x) => x.id === inspFront) ?? floats[floats.length - 1];
  const hostTab = inspHost && isShown(inspHost.id) ? activeTab(inspHost) : undefined;
  /** Das gerade untersuchte Portal (Rahmen an ihm und am Slot bzw. Fenster) */
  const inspNow = floatFront?.id ?? (hostTab && IP.isInspectTab(hostTab) && inspAt(hostTab.inspect) === 'slot' ? hostTab.inspect : undefined);
  // Solange es untersucht wird, schläft es nicht ein (von Hand pausiert bleibt pausiert)
  useEffect(() => {
    if (!inspNow) return;
    usedNow(inspNow);
    const t = window.setInterval(() => usedNow(inspNow), 30_000);
    return () => window.clearInterval(t);
  }, [inspNow, usedNow]);
  /** Warum daneben kein Platz ist; undefined = es geht */
  const besideWhy = (id: string): string | undefined => {
    if (inspHost) return inspHost.tabs.length >= TAB_MAX ? INSPECT_TEXT.tabsFull : undefined;
    const sl = view.slots.find((x) => x.panels.some((m) => m.id === id));
    if (!sl || !canAddArea(ws, setup) || view.slots.length >= rec * 2) return INSPECT_TEXT.noSlot;
    if ((sl.rect.w * iw) / 2 - GAP < PORTAL_MIN_PX.w || sl.rect.h * ih - GAP < PORTAL_MIN_PX.h) return INSPECT_TEXT.noRoom;
    const next = IP.openBeside(ws, setup, id);
    if (!next) return INSPECT_TEXT.noSlot;
    return stageOk(view.tree, viewOf(next, setup).tree) ? undefined : INSPECT_TEXT.noStage;
  };
  const openInspect = (id: string) => {
    setInspFront(id);
    dispatch({ type: 'inspectOpen', id, setup, beside: srcDesk && !phone && mode.kind === 'area' && inspPrefs.place === 'beside' && !besideWhy(id) });
  };
  openInspectRef.current = openInspect;
  /** Nach dem Schließen: ansagen, Fokus auf „Untersuchen“ in der Leiste des Portals – im selben Schritt (Lehre 375) */
  const inspectLeft = (id: string) => {
    sayLive(INSPECT_TEXT.closed(ws.panels.find((x) => x.id === id)?.name ?? ''));
    const btn = document.querySelector<HTMLElement>(`main section[data-panel-id="${id}"] .devbar__inspect`);
    if (btn?.getClientRects().length) focusQuiet(btn, { preventScroll: true });
  };
  const closeInspect = (id: string) => {
    flushSync(() => dispatch({ type: 'devView', id, inspect: null }));
    inspectLeft(id);
  };
  const bringUp = (id: string) => {
    dispatch({ type: 'stackFront', setup, id });
    setActive(id);
    if (mode.kind !== 'area') setMode({ kind: 'area' });
  };
  const toggleInspect = (id: string) => {
    if (!ws.panels.find((x) => x.id === id)?.devView?.inspect) return openInspect(id);
    // Untersucht, aber gerade liegt ein anderer Reiter vorn: erst zeigen, nicht ausschalten
    const at = inspAt(id);
    if (at === 'float' && inspNow !== id) return setInspFront(id);
    if (at === 'slot' && inspNow !== id) return dispatch({ type: 'inspectOpen', id, setup, beside: true });
    closeInspect(id);
  };
  const placeInspect = (id: string, place: IP.InspectPlace) => {
    const beside = place === 'beside' && !besideWhy(id);
    flushSync(() => {
      setInspPrefs({ place });
      setInspFront(id);
      if (beside && mode.kind !== 'area') setMode({ kind: 'area' });
      dispatch({ type: 'inspectPlace', id, setup, beside });
    });
    sayLive(INSPECT_TEXT.placed(ws.panels.find((x) => x.id === id)?.name ?? '', place));
    // Der Fokus zieht mit: auf dasselbe Rad am neuen Ort (Lehre 366)
    const wheel = [...document.querySelectorAll<HTMLElement>('.insp__placewheel')].find((x) => x.closest('.inspwin') || x.closest(`section[data-panel-id="${id}"]`) || (beside && x.closest('.insp--slot')));
    if (wheel) focusQuiet(wheel, { preventScroll: true });
  };
  const inspNote = (id: string): { text?: string; retry?: boolean } | undefined => {
    if (!srcDesk || phone || inspAt(id) !== 'inside' || inspPrefs.place === 'inside') return undefined;
    if (inspPrefs.place === 'float') return { text: INSPECT_TEXT.noFloat };
    if (inspHost?.tabs.some((t) => t.inspect === id) || mode.kind !== 'area') return { text: INSPECT_TEXT.alone };
    const text = besideWhy(id);
    return text ? { text } : { retry: true };
  };
  const inspectNode = (id: string, at: 'slot' | 'inside' | 'float'): ReactNode => {
    const meta = ws.panels.find((x) => x.id === id);
    return (
      meta && (
        <InspectHost
          key={`${id}/${at}`}
          meta={meta}
          at={at}
          place={!srcDesk || phone ? undefined : at === 'slot' ? 'beside' : at === 'float' ? 'float' : inspPrefs.place}
          note={at === 'inside' ? inspNote(id) : undefined}
          visible={at === 'inside' || isShown(id)}
          onFront={() => {
            // Der Knopf verschwindet mit dem Satz: Fokus im selben Schritt auf das Rad „Ansicht“ (Lehre 375)
            flushSync(() => bringUp(id));
            focusQuiet(document.querySelector<HTMLElement>('.insp--slot .insp__wheel, .inspwin .insp__wheel'), { preventScroll: true });
          }}
          onPlace={(p) => placeInspect(id, p)}
          onClose={() => closeInspect(id)}
          dispatch={dispatch}
        />
      )
    );
  };
  const frame = (meta: PanelMeta, onArea?: { slotId: string; rect: T.FRect }) => {
    const slotOfMeta = shownView.slots.find((s) => s.panels.some((m) => m.id === meta.id));
    const inStack = !!slotOfMeta && slotOfMeta.panels.length > 1;
    const full = !slotOfMeta || slotOfMeta.panels.length >= STACK_MAX;
    return (
      <PanelFrame
        panel={meta}
        fx={fx}
        tint={shownTint(meta, slotOfMeta ? slotTint(ws, slotOfMeta) : undefined, categoryTint(ws, meta), Grp.groupFrameOf(ws, meta.win ?? '', meta.id)?.color)}
        tintVars={(t: string) => accentVars(t, shownTheme, inkBase)}
        onColors={() => setColorsFor(meta.id)}
        onDock={slotOfMeta && toDock(ws, setup, [meta.id]) ? () => dockPortal(meta.id) : undefined}
        dockRight={over === 'scroll'}
        onUndock={scrollOn && !slotOfMeta && shownView.dock.some((m) => m.id === meta.id) ? () => undockPortal(meta.id) : undefined}
        onExportSlot={() => void (slotOfMeta ? exportSlot(slotOfMeta.panels.map((x) => x.id), slotOfMeta.front.id) : exportSlot([meta.id], meta.id))}
        onCategory={() => (setColorsCat(true), setColorsFor(meta.id))}
        category={(() => {
          const c = categoryOf(ws, meta);
          return c ? { name: c.name, color: c.tint?.frame ?? c.tint?.accent, icon: categoryIcon(c) } : undefined;
        })()}
        share={onArea && { w: onArea.rect.w, h: onArea.rect.h }}
        stage={slotOfMeta && !notesMode ? stageOf(slotOfMeta) : guest && meta.id === guest.meta.id ? guestStageProps || undefined : undefined}
        keep={!!keptStageId && meta.id === keptStageId}
        stack={
          inStack && slotOfMeta
            ? {
                members: slotOfMeta.panels,
                frontId: slotOfMeta.front.id,
                onSelect: (id) => {
                  dispatch({ type: 'stackFront', setup, id });
                  setActive(id);
                },
                onStep: (step) => dispatch({ type: 'stackStep', setup, area: slotOfMeta.id, step }),
                areaName: areaLabel(ws, slotOfMeta),
                onRenameArea: (name) => dispatch({ type: 'renameArea', setup, area: slotOfMeta.id, name }),
                onRemove: (id) => closePortal(id),
                onAdd: full ? undefined : () => askAdd(slotOfMeta.id),
                addFx: fx.panel,
                onRename: (id, name) => dispatch({ type: 'rename', id, name }),
                onDragStart: onArea ? (e, id) => startStackDrag(e, id, slotOfMeta.id) : undefined,
                paused: (m) => m.id !== slotOfMeta.front.id && !isAwake(m.id, keepTabOf(m, m.activeTab, keptSrc)),
              }
            : undefined
        }
        active={meta.id === active}
        maximized={mode.kind === 'max' && mode.id === meta.id}
        swapSource={swapFrom === meta.id}
        swapTarget={swapFrom !== null && swapFrom !== meta.id}
        dragging={!!onArea && drag?.id === onArea.slotId}
        onActivate={() => activate(meta.id)}
        onFocusIn={() => active !== meta.id && !swapFrom && setActive(meta.id)}
        onDragStart={onArea ? (e) => startDrag(e, onArea.slotId) : undefined}
        onRename={(name) => dispatch({ type: 'rename', id: meta.id, name })}
        onNavigate={(url) => dispatch({ type: 'setUrl', id: meta.id, url })}
        onHistory={(step) => dispatch({ type: 'history', id: meta.id, step })}
        onHome={() => dispatch({ type: 'home', id: meta.id })}
        onAddTab={() => {
          const more = meta.tabs.length >= TAB_MAX ? overflowOf(ws, meta.id)?.id : undefined;
          dispatch({ type: 'addTab', id: meta.id });
          if (more) showMore(more, meta.name);
        }}
        onCloseTab={(tab) => closeTabOf(meta.id, tab)}
        onSelectTab={(tab) => {
          usedNow(meta.id, true);
          dispatch({ type: 'selectTab', id: meta.id, tab });
        }}
        awake={(tab) => (groupSleeps(meta) ? keepTabOf(meta, tab, keptSrc) : tabAwake(meta, tab))}
        asleep={asleep(meta.id) || groupSleeps(meta)}
        groups={{
          list: Grp.groupsOf(ws, here).map((g) => ({ id: g.id, name: g.name, color: g.color, member: g.panels.includes(meta.id) })),
          full: Grp.groupsOf(ws, here).length >= Grp.GROUP_MAX,
          onToggle: (gid) => {
            const g = Grp.groupById(ws, here, gid);
            if (!g) return;
            const was = g.panels.includes(meta.id);
            dispatch({ type: 'groupMember', desk: here, id: gid, panel: meta.id, on: !was });
            sayLive(was ? GROUP_TEXT.removedFrom(meta.name, g.name) : GROUP_TEXT.added(meta.name, g.name));
          },
          onNew: () => {
            const name = GROUP_TEXT.defaultName(Grp.groupsOf(ws, here).length + 1);
            dispatch({ type: 'groupAdd', desk: here, id: newId(), name, panels: [meta.id] });
            notify(GROUP_TEXT.created(name));
            sayLive(GROUP_TEXT.created(name));
          },
          onManage: openLayouts,
          recede: recedes(meta.id) && groupNow ? { group: groupNow.name, mode: groupMode } : undefined,
          offWork: offSpaceOf(meta.id) !== null ? { space: offSpaceOf(meta.id) ?? '', atWork: !awOff, onWork: () => awSwitch(!awOff, false, document.querySelector(`[data-panel-id="${meta.id}"]`)) } : undefined,
          onShowThis: () => setGroupWake((w) => ({ group: groupNow?.id ?? '', ids: [...(w.group === (groupNow?.id ?? '') ? w.ids : []), meta.id] })),
          onShowAll: () => notify(pickGroup(null)),
        }}
        keptBySource={(u) => keptBySource(keptSrc, u)}
        sourceOf={(u) => {
          const b = bookmarkOf(ws, u, meta.id);
          return b ? { id: b.id, keep: !!b.keep } : undefined;
        }}
        onKeepSource={(id, keep) => {
          dispatch({ type: 'keepSources', ids: [id], keep });
          const b = ws.bookmarks.find((x) => x.id === id);
          const text = PAUSE_TEXT.sourceKept(b?.title || hostOf(b?.url ?? ''), keep);
          notify(text);
          sayLive(text);
        }}
        onPauseSettings={openPauseSettings}
        onUse={(wake) => {
          // V209 (F-64): ruht ein Portal nur wegen der Gruppe, weckt ein Klick es bis zum nächsten Gruppenwechsel
          if (wake && groupSleeps(meta)) setGroupWake((w) => ({ group: groupNow?.id ?? '', ids: [...(w.group === (groupNow?.id ?? '') ? w.ids : []), meta.id] }));
          if (wake && (asleep(meta.id) || groupSleeps(meta))) sayLive(PAUSE_TEXT.woke(meta.name));
          usedNow(meta.id, wake);
        }}
        onPauseNow={() => {
          pauseNow(meta.id);
          const text = PAUSE_TEXT.pausedNow(meta.name);
          notify(text);
          sayLive(text);
        }}
        onKeepTab={(id) => {
          const t = meta.tabs.find((x) => x.id === (id ?? meta.activeTab));
          if (!t) return;
          dispatch({ type: 'keepTab', id: meta.id, tab: t.id });
          const label = t.url ? hostOf(t.url) : 'Neuer Tab';
          const text = t.keep ? PAUSE_TEXT.keepTabOff(label) : PAUSE_TEXT.keepTabOn(label);
          notify(text);
          sayLive(text);
        }}
        onSearch={webSearch}
        inspect={(() => {
          const t = activeTab(meta);
          const node = IP.isInspectTab(t) ? (inspAt(t.inspect) === 'slot' ? inspectNode(t.inspect, 'slot') : undefined) : meta.devView?.inspect && inspAt(meta.id) === 'inside' ? inspectNode(meta.id, 'inside') : undefined;
          return { node, lit: !!inspNow && (inspNow === meta.id || (!floatFront && meta.id === inspHost?.id && IP.isInspectTab(t))), onToggle: () => toggleInspect(meta.id) };
        })()}
        engineName={engineOf(ws).name}
        linkDrag={linkDrag}
        onLink={(url) => openLinked(meta.id, url)}
        onOpenNewTab={(url) => {
          const more = meta.tabs.length >= TAB_MAX ? overflowOf(ws, meta.id)?.id : undefined;
          dispatch({ type: 'addTab', id: meta.id, url });
          if (more) showMore(more, meta.name);
          else setActive(meta.id);
          sayLive(WEB_TEXT.openedNewTab(hostOf(url)));
        }}
        onZoom={meta.dev ? undefined : (z) => zoomPanel(meta.id, z)}
        onFit={(on) => fitPanel(meta.id, on)}
        onKeep={() => {
          dispatch({ type: 'keepPanel', id: meta.id });
          const text = meta.keep ? PAUSE_TEXT.keepOff(meta.name) : PAUSE_TEXT.keepOn(meta.name);
          notify(text);
          sayLive(text);
        }}
        onTabDrag={onArea || guest?.meta.id === meta.id ? (e, tab) => startTabDrag(e, meta.id, tab) : undefined}
        places={(kind) => placesFor(kind === 'tab' ? tabWhat(meta.id, meta.activeTab) : kind === 'area' ? farWhat(slotOfMeta) : guest?.meta.id === meta.id ? null : { id: meta.id, ids: [meta.id], whole: false, name: meta.name, from: setup })}
        onMoveTab={(tab, to) => dispatch({ type: 'moveTab', id: meta.id, tab, to })}
        isBlocked={(u) => opensOutside(ws, u)}
        onEmbed={(url, ok) => {
          // V208 (F-37 Rest): Hat die Source eine eigene Wahl, gilt die Änderung für diese Source
          const own = sourceAt(ws, url);
          if (own) {
            dispatch({ type: 'saveBookmark', bookmark: { ...own, open: ok ? 'portal' : 'out' } });
            return notify(SOURCE_OPEN_TEXT.changed(own.title || hostOf(url), ok));
          }
          dispatch({ type: 'embed', url, ok });
          if (!ok) notify(APP_TEXT.outsideNoted);
        }}
        onImportBookmarks={importBookmarks}
        onToLauncher={(tabId, url) => {
          // F-43 Rest: als Source speichern (falls noch nicht da), Tab schließen, Launcher zeigen
          const known = bookmarkOf(ws, url);
          if (!known) {
            // A451 (Enrico 22.12. 05:13): gleich gespeichert, damit nichts verloren geht; im Launcher geht dazu das Fenster mit allen Angaben auf
            const b: Bookmark = { id: newId(), title: '', url, category: NO_CATEGORY, tags: [], panels: [], origin: originOf(ws, 'launcher') };
            dispatch({ type: 'saveBookmark', bookmark: b });
            setLauncherEdit(b);
          }
          closeTabOf(meta.id, tabId);
          setLauncher({ open: true, min: false });
          sayLive(APP_TEXT.inLauncher(known?.title ?? hostOf(url)));
        }}
        onAddHere={() => (slotOfMeta ? askAdd(slotOfMeta.id) : addPanel())}
        hint={hint?.id === meta.id ? hint.text : undefined}
        onHint={(text) => setHint({ id: meta.id, text })}
        onHintDone={() => setHint(null)}
        onSetHome={() => {
          dispatch({ type: 'setHome', id: meta.id });
          notify(APP_TEXT.startSource);
        }}
        notify={notify}
        ws={ws}
        dispatch={dispatch}
        windows={windowList(ws).filter((w) => w.id !== win)}
        onToWindow={(target, whole) => toWindow(meta.id, target, whole)}
        moveTargets={(whole) => targetsFor(meta.id, whole)}
        onMove={(t, whole) => moveTo(meta.id, t, whole)}
        onOpenBookmark={(url) => {
          // V208 (F-37 Rest): Source mit Wahl „Außerhalb“ geht ohne Umweg außerhalb auf
          const own = sourceAt(ws, url);
          if (own?.open === 'out') return launch(url, own.title || hostOf(url), launcher.how);
          // A479 (F-80, Entscheidung 11): online öffnen sich gesperrte Seiten aus der Library gleich in einem neuen Fenster
          if (opensOutside(ws, url)) {
            openOutside(url, 'window');
            return sayLive(LAUNCHER_TEXT.opensSay(bookmarkOf(ws, url)?.title || hostOf(url), HOW_IN.window));
          }
          // F-218 A9 (V92): schon in einem anderen Portal offen?
          if (!sameSourceOk(meta.id, url, () => (dispatch({ type: 'openBookmark', panel: meta.id, url }), rememberUrl(url)))) return;
          // F-21: als Tab öffnen; ist das Portal voll, in einem neuen im selben Stack (F-292)
          const more = openBookmark(ws, meta.id, url).panel;
          dispatch({ type: 'openBookmark', panel: meta.id, url });
          if (more !== meta.id) showMore(more, meta.name);
          rememberUrl(url);
        }}
        onClose={() => closePortal(meta.id)}
        onStartSwap={() => {
          if (mine.length < 2) return notify(APP_TEXT.swapNeedsTwo);
          if (stageLockOf(meta.id)) return notify(STAGE_TEXT.lockedSwap);
          setSwapFrom(swapFrom === meta.id ? null : meta.id);
        }}
        onSetSize={(w, h) => {
          if (!stageOk(view.tree, viewOf(setPanelSize(ws, setup, meta.id, w, h, min), setup).tree)) return stageSizeSaid();
          dispatch({ type: 'setSize', setup, id: meta.id, w, h, min });
        }}
        onReset={() => {
          if (!stageOk(view.tree, viewOf(resetPanel(ws, setup, meta.id, min), setup).tree)) return stageSizeSaid();
          dispatch({ type: 'resetPanel', setup, id: meta.id, min });
        }}
        onSizeKeys={() => startSizeMode(meta.id)}
        onToggleMaximize={() =>
          setMode(mode.kind === 'max' && mode.id === meta.id ? { kind: 'area' } : { kind: 'max', id: meta.id })
        }
      />
    );
  };

  /**
   * Griffe an den Kanten und Ecken, die sich ziehen lassen (nicht am Rand der Fläche).
   * Jede gemeinsame Kante bekommt nur einen Griff: Er gehört dem Panel links bzw. oberhalb
   * (dessen rechte/untere Kante ist die linke/obere Kante des Nachbarn).
   */
  const grips = (id: string) => {
    if (!tree || drag || atX > 0) return null; // A541: Größen ändern sich nur am Anfang des Desks, dort stimmen die Kanten
    const can = {
      left: false,
      right: T.canResize(tree, id, 'right'),
      top: false,
      bottom: T.canResize(tree, id, 'bottom'),
    };
    const out: ReactNode[] = [];
    (['left', 'right'] as const).forEach((side) => {
      if (can[side])
        out.push(
          <div key={side} className={`grip grip--${side}`} title={APP_TEXT.gripW} onPointerDown={(e) => startResize(e, id, side, undefined, 'ew-resize')} />,
        );
    });
    (['top', 'bottom'] as const).forEach((side) => {
      if (can[side])
        out.push(
          <div key={side} className={`grip grip--${side}`} title={APP_TEXT.gripH} onPointerDown={(e) => startResize(e, id, undefined, side, 'ns-resize')} />,
        );
    });
    // A534: Der Anfasser im Kreuz gehört zur Kreuzung, nicht zu einer bestimmten Ecke
    for (const j of T.junctions(tree)) {
      if (j.id !== id) continue;
      const k = { c: j.corner, x: j.x, y: j.y };
      const cursor = k.c === 'tl' || k.c === 'br' ? 'nwse-resize' : 'nesw-resize';
      out.push(
        <div key={k.c} className={`grip grip--${k.c}`} title={APP_TEXT.gripWH} onPointerDown={(e) => startResize(e, id, k.x, k.y, cursor)} />,
      );
    }
    return out;
  };

  /** F-127: View weiterschalten – Dashboard → 2 × 2 → 2 → Solo → Dashboard (Knopf und Hilfe). */
  const viewNow: ViewKind = tileMode ? notesView : mode.kind === 'max' ? 1 : mode.kind === 'split' ? mode.count : 'area';
  const cycleView = () => setView(VIEW_NEXT[viewNow]);
  /** V83 (F-216): View direkt wählen (Umschalt-Rad) */
  const setView = (next: ViewKind) => {
    if (next === viewNow) return;
    if (tileMode) return setNotesView(next);
    if (next === 'area') return setMode({ kind: 'area' });
    if (next === 1) {
      const id = (active && ws.panels.some((x) => x.id === active) ? active : null) ?? shownView.slots[0]?.front.id;
      return setMode(id ? { kind: 'max', id } : { kind: 'area' });
    }
    setMode({ kind: 'split', count: next });
  };
  /** F-165: leeren Desk anlegen und in eigenem Browserfenster öffnen. */
  const addNewDesk = () => {
    const dest = newId();
    const name = nextWindowName(ws.windows);
    // F-52: neuer Desk startet mit dem Standard-Layout dieses Geräts
    dispatch({ type: 'addDesk', win: dest, std: standardContent(ws, display.standard, setup) });
    // F-160: Blockiert der Browser das Fenster, erscheint der neue Desk hier (der alte bleibt gesammelt).
    if (!openAppWindow(dest)) return props.onSwitch(dest, FIXED_TEXT.deskBlocked(name, DESK_KEYS));
    notify(APP_TEXT.newWindow(name));
  };
  /** V117 (PD2): „Eigener Desk“ – neuer Desk nur für ein Projekt, in eigenem Fenster, gleich im Project Desk. */
  const addOwnDesk = (pid: string, justMade?: string, sheet?: string, msg?: ImportMsg) => {
    // V118 (F-230 F4): direkt nach einem Import steht das Projekt erst im nächsten Stand – Name kommt mit
    const pj = projectById(ws, pid) ?? (justMade ? { name: justMade } : undefined);
    if (!pj) return;
    const dest = newId();
    const name = nextWindowName(ws.windows);
    const modes = withMode(deskModes, dest, 'projects');
    setDeskModes(modes);
    saveModes(modes);
    Dp.saveShown(dest, pid);
    dispatch({ type: 'deskOwn', win: dest, project: pid, std: standardContent(ws, display.standard, setup), ...(sheet ? { sheet } : {}) });
    if (!openAppWindow(dest)) {
      // V120 (F-230 Schritt 3): Import-Meldung mit Rückgängig erscheint am ⋮ des neuen Desks; Rückgängig nimmt Projekt
      // und Desk zurück und zeigt wieder den Desk, auf dem importiert wurde
      const from = win;
      if (msg) carryMsg(dest, { text: msg.text, undo: () => (msg.undo(), props.onSwitch(from, EXCHANGE_TEXT.importUndone(pj.name))) });
      return props.onSwitch(dest, DESK_PROJECT_TEXT.ownHere(pj.name, name));
    }
    notify(DESK_PROJECT_TEXT.ownMade(pj.name, name));
  };
  /** F-156: Funktion aus Suche oder Hilfe ausführen. */
  const runHelp = (e: HelpEntry) => {
    // aus dem Hilfe-Dialog: erst schließen, dann ausführen
    setHelpAt(null);
    switch (e.run) {
      case 'help':
        return setHelpAt({ at: null });
      case 'feedback':
        return openFeedback(document.querySelector('.tb-gear'));
      case 'feedbackCockpit':
        return openFeedbackCockpit();
      case 'cockpit':
        setOverviewRules(false);
        return toggleOverview();
      case 'rules':
        setOverviewRules(true);
        setOverviewTop((toolbarRef.current?.getBoundingClientRect().bottom ?? 60) + 6);
        return setOverview(true);
      case 'view':
        cycleView();
        return notify(APP_TEXT.viewNow(VIEW_NAME[VIEW_NEXT[viewNow]]));
      case 'adjust':
        return startSizeMode();
      case 'distribute':
        dispatch({ type: 'distribute', setup });
        return notify(APP_TEXT.evened(view.slots.length));
      case 'maximize': {
        const id = currentPanel() ?? shownView.slots[0]?.front.id;
        if (!id) return notify(APP_TEXT.noMax);
        return setMode({ kind: 'max', id });
      }
      case 'newSlot':
        if (!canAddArea(ws, setup)) return notify(TOPBAR_TEXT.screenFull(view.slots.length, view.spec.max ?? view.spec.capacity), 5000);
        return newSlot('right');
      case 'newDesk':
        return addNewDesk();
      case 'nextDesk':
        return stepDeskHere(1);
      case 'collectDesks':
        return collectHere();
      case 'distributeDesks':
        return distributeDesks();
      case 'tour':
        return setTour('start');
      case 'tourCockpit':
        return startCockpitTour();
      case 'design':
        return setDesign(true);
      case 'tourDesign':
        return startDesignTour();
      case 'jackpot':
        setOverview(false);
        return setJackpot(true);
      case 'tourColors':
        return startColorsTour();
      case 'tourImport':
        return startImportTour();
      case 'tourSend':
        return startSendTour();
      case 'tourSources':
        setOverview(false);
        return window.setTimeout(() => setTour('sources'), 0);
      case 'tourFeedback':
        return startFeedbackTour();
      case 'tourProjects':
        return openProjectsTour();
      case 'tourDecisions':
        return requestTour('decisions');
      case 'tourForms':
        // V201 (F-217): wie der Knopf „Tour“ – im Project Desk die Ansicht „Formulare“, sonst im Pad
        return requestTour('forms');
      case 'tourWeb':
        return requestTour('web');
      case 'tourNotes':
      case 'tourStage':
        setOverview(false);
        return window.setTimeout(() => setTour(e.run === 'tourNotes' ? 'notes' : 'stage'), 0);
      case 'toursAuto':
        return switchAutoTours();
      case 'compact':
        return switchCompact();
      case 'favicons':
        return switchFavicons();
      case 'restore':
        return restore();
      case 'closed':
        return setClosedOpen(true);
      case 'layouts':
        return openLayouts();
      case 'cases':
        setOverview(false);
        return setCasesOpen(true);
      case 'limits':
        return view.slots.length > rec ? fitBack() : newSlot('right');
      case 'focusRule':
        return setRuleOpen(true);
      case 'launcher':
        return showLauncher();
      case 'importBookmarks':
        return importBookmarks();
      case 'exportBookmarks':
        return exportBookmarks();
      case 'sendDesks':
        return sendWorkspace();
      case 'loadDesks':
        return importRef.current?.click();
      case 'saveSlot': {
        const id = currentPanel();
        const slot = id ? view.slots.find((x) => x.panels.some((m) => m.id === id)) : view.slots[0];
        if (!slot) return notify(APP_TEXT.noSlot);
        return void exportSlot(slot.panels.map((m) => m.id), slot.front.id);
      }
      case 'loadSlot':
        return slotImportRef.current?.click();
      case 'colorPicker':
        return setPickerOpen(true);
      case 'newNote':
        return newNoteHere('note');
      case 'newTodo':
        return newNoteHere('todo');
      case 'newKanban':
        return newNoteHere('kanban');
      case 'newEisenhower':
        return newNoteHere('eisenhower');
      case 'newDecision':
        return newDecisionHere();
      case 'dock':
        // V81 (D8): aus der Suche – Dock ein- bzw. wegschalten; ohne Pads im Dock das oberste Pad hineinlegen
        if (notesMode) return notify(DOCK_TEXT.notesMode);
        if (dockedAll.length) return toggleDock();
        if (deskPads.length) {
          dispatch({ type: 'padDock', id: deskPads[deskPads.length - 1].id, on: true });
          return sayLive(DOCK_TEXT.docked(padName(deskPads[deskPads.length - 1])));
        }
        return setHelpAt({ at: null });
      case 'syncDesks':
        return setSyncOpen(true);
      case 'tourSync':
        setOverview(false);
        setSyncOpen(true);
        return window.setTimeout(() => setTour('sync'), syncOpen ? 0 : 150);
      case 'sortHelp':
        return setSortOpen(true);
      case 'profile':
        return setProfileOpen(true);
      case 'settings': {
        // V208 (F-25 Rest): Einstellungen über die Suche (Befehlspalette) – das Menü setzt den Fokus selbst
        return openGear();
      }
      case 'afterWork': {
        // V264 (F-116 FS4): über die Suche umschalten; ohne Arbeits-Space zum Dialog „Cases & Spaces“
        if (!AW.hasWork(ws)) {
          notify(AFTER_WORK_TEXT.noWorkYet);
          setOverview(false);
          return setCasesOpen(true);
        }
        return awSwitch(!awOff, false, document.querySelector('.tb-awbox'));
      }
      case 'groupNext': {
        // V209 (F-64 G4): über die Suche die nächste Gruppe hervorheben; ohne Gruppen ein Hinweis, wo man sie anlegt
        if (!Grp.groupsOf(ws, here).some((g) => g.panels.length)) return notify(GROUP_TEXT.noGroups);
        return notify(pickGroup(Grp.cycleGroup(ws, here, 1)));
      }
      case 'reload':
        return window.location.reload();
      case 'tourDev': {
        // V54: Tour am aktiven Portal; ist dort der Entwickler-Modus aus, wird er eingeschaltet
        setOverview(false);
        const id = currentPanel();
        const pm = id ? ws.panels.find((x) => x.id === id) : undefined;
        if (!pm) return notify(APP_TEXT.devTourFirst);
        if (!pm.dev) dispatch({ type: 'devPanel', id: pm.id, color: lastDevColor() });
        return window.setTimeout(() => setTour('dev'), pm.dev ? 0 : 250);
      }
      case 'devInspect': {
        // V210 (F-200 Untersuchen): am aktiven Portal; ist der Entwickler-Modus aus, wird er mit eingeschaltet
        const id = currentPanel();
        const pm = id ? ws.panels.find((x) => x.id === id) : undefined;
        if (!pm) return notify(INSPECT_TEXT.needDev);
        if (!pm.dev) dispatch({ type: 'devPanel', id: pm.id, color: lastDevColor() });
        return window.setTimeout(() => openInspectRef.current(pm.id), pm.dev ? 0 : 50);
      }
      case 'devMode': {
        const id = currentPanel();
        const pm = id ? ws.panels.find((x) => x.id === id) : undefined;
        if (!pm) return notify(APP_TEXT.devFirst);
        dispatch({ type: 'devPanel', id: pm.id, color: lastDevColor() });
        return notify(DEV_TEXT.switched(pm.name, !pm.dev));
      }
      case 'search':
        return window.setTimeout(() => window.dispatchEvent(new CustomEvent('esource:find', { detail: { kind: 'all' } })), 0);
    }
  };

  let content: ReactNode;
  if (mine.length === 0) {
    content = (
      <div className="empty">
        <FreeMark />
        <p>{win ? DESK_GONE_TEXT.empty : DESK_NAME_TEXT.noPortals}</p>
        {win && (
          <button type="button" title={DESK_GONE_TEXT.toMainTitle} onClick={() => props.onSwitch('', DESK_GONE_TEXT.here)}>
            {DESK_GONE_TEXT.toMain}
          </button>
        )}
        <button
          type="button"
          className="fx tb-newslot"
          style={{ '--fx': fx.panel.color } as CSSProperties}
          title={DESK_NAME_TEXT.newSlotTitle(fx.panel.text)}
          onClick={() => newSlot('right')}
        >
          <Icon name="newSlot" size={15} className="icon tb-plus" /><span className="tb-label"> NewSlot</span>
        </button>
        {win && (
          <button type="button" onClick={() => window.close()}>
            {DESK_NAME_TEXT.closeDesk}
          </button>
        )}
      </div>
    );
  } else {
    // F-06 Stufe 2: Alle Portale liegen in fester Reihenfolge unter einem Eltern-Element; die View
    // (Dashboard, Maximieren, 2 × 2) ändert nur Lage und Sichtbarkeit. So bleiben Seiten beim
    // Wechsel geladen – ein iframe, das im DOM verschoben wird, lädt sonst neu.
    const chosen =
      mode.kind === 'split'
        ? splitSelection(view, active && areaOf(view, active), splitCount(mode.count))
            .map(shown)
            .filter((m): m is PanelMeta => !!m)
        : [];
    const cols = chosen.length >= 4 ? 2 : Math.max(1, chosen.length);
    const rows = chosen.length >= 4 ? 2 : 1;
    const cellStyle = (i: number): CSSProperties => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const w = `((100% - ${16 + (cols - 1) * 8}px) / ${cols})`;
      const h = `((100% - ${16 + (rows - 1) * 8}px) / ${rows})`;
      return { left: `calc(8px + ${c} * (${w} + 8px))`, top: `calc(8px + ${r} * (${h} + 8px))`, width: `calc(${w})`, height: `calc(${h})` };
    };
    const MAX_STYLE: CSSProperties = { left: 8, top: 8, width: 'calc(100% - 16px)', height: 'calc(100% - 16px)' };
    const slotOfId = new Map(shownView.slots.flatMap((sl) => sl.panels.map((m) => [m.id, sl] as const)));
    const inDock = new Set(shownView.dock.map((m) => m.id)); // bleiben geladen wie Verdecktes im Stack
    const list = ws.panels.filter((m) => slotOfId.has(m.id) || inDock.has(m.id) || (mode.kind === 'max' && m.id === mode.id));
    content = (
      <>
        {list.map((m) => {
          const s = slotOfId.get(m.id);
          const meta = s ? shown(s.id) : null;
          const front = !!s && meta?.id === m.id;
          const at = chosen.findIndex((x) => x.id === m.id);
          const gone = !!s && !!groupFill?.gone.has(s.id);
          const fillRect = s && !gone ? groupFill?.rects.get(s.id) : undefined;
          const right = rightTiles.find((r) => r.meta.id === m.id); // A541 (P17)
          const still = !!s && s.id === room?.still;
          const away = atX > 0 && !!s && !still && seenAt(s.rect, stillRect) === 'out';
          const visible = mode.kind === 'max' ? m.id === mode.id : mode.kind === 'split' ? at >= 0 : right ? right.seen !== 'out' : front && !gone && !away;
          if (!visible && !isAwake(m.id, keepTabOf(m, m.activeTab, keptSrc))) return null;
          // V195 (offen seit V192): Liegt das Portal auf der Main Stage, lädt es nur dort – die verdeckte Kopie im
          // Source Desk entfällt, solange der Task Desk offen ist (zurück im Source Desk lädt es einmal neu)
          if (tasksMode && taskStage?.kind === 'portal' && taskStage.id === m.id) return null;
          const style = mode.kind === 'max' ? MAX_STYLE : mode.kind === 'split' ? (at >= 0 ? cellStyle(at) : undefined) : s || inDock.has(m.id) ? { ...px(fillRect ?? right?.rect ?? (s ?? shownView.slots.at(-1))?.rect ?? FULL), ...(room && !still && visible ? { clipPath: clipAt(right?.rect ?? s!.rect, stillRect, iw) } : {}) } : undefined;
          // V211: solange die Gruppe den Desk füllt, keine Griffe und Ablagen – der gespeicherte Aufbau bleibt unberührt
          const onSlot = mode.kind === 'area' && front && !groupFill && s;
          const over = onSlot && drag?.target === s.id ? drag.zone : null;
          return (
            <div
              key={m.id}
              className={['tile', still && atX > 0 && 'is-still', !visible && 'is-back', onSlot && resizing.has(s.id) && 'tile--resizing'].filter(Boolean).join(' ')}
              style={style}
              aria-hidden={visible ? undefined : true}
            >
              {frame(m, mode.kind === 'area' && s ? { slotId: s.id, rect: fillRect ?? s.rect } : undefined)}
              {onSlot && (
                <>
                  {grips(s.id)}
                  {/* F-155: im Größen-Modus fängt diese Fläche Mausrad und Klick ab (statt der eingebetteten Seite) */}
                  {sizeMode && (
                    <div
                      className={`sizepad${meta?.id === active ? ' is-active' : ''}`}
                      aria-hidden="true"
                      title={APP_TEXT.edgeHint}
                      onWheel={(e) => onSizeWheel(e, s)}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        if (meta) setActive(meta.id);
                        setSizeSaid(APP_TEXT.nowSlot(slotName(s), placeText(s.rect)));
                      }}
                    />
                  )}
                  {over && (
                    <div className={`drop drop--${over} ${drag?.stack ? (drag.stack.ok ? 'drop--in' : 'drop--no') : drag?.no ? 'drop--no' : zoneClass(over)}`}>
                      <span>{drag?.stack ? (drag.stack.ok ? FIXED_TEXT.dropInPortal : FIXED_TEXT.stackFull(STACK_MAX)) : drag?.no ? NOTES_TREE_TEXT.noSwap : ZONE_LABEL[over]}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
        {/* A536 (P11): Anfasser und Ablage an den festen Plätzen der Pads, sonst wie an jedem Slot */}
        {mode.kind === 'area' && !groupFill && !phone && shownView.pads.map((x) => (
          <div key={x.id} className={`tile padtile${padsHidden || deskPads.every((p) => view.pads.some((v) => v.pad === p.id)) ? ' is-top' : ''}`} style={px(x.rect)}>
            {grips(x.id)}
            {drag?.target === x.id && drag.zone && <div className={`drop drop--${drag.zone} ${zoneClass(drag.zone)}`}><span>{ZONE_LABEL[drag.zone]}</span></div>}
          </div>
        ))}
        {drag?.target === T.AREA && drag.zone && (
          <div className="area-drop">
            <div className={`drop drop--${drag.zone} drop--dock`}>
              <span>{dropLabel(T.AREA, drag.zone)}</span>
            </div>
          </div>
        )}
        {drag?.bar && (
          <div className={`notedrop tabdrop${drag.bar.label ? '' : ' is-own'}`} aria-hidden="true" style={{ position: 'fixed', ...drag.bar.rect } /* A487: das Gast-Portal liegt neben dieser Fläche */}>
            <div className={`drop drop--center ${drag.no ? 'drop--no' : 'drop--swap'}`}>{drag.bar.label && <span>{drag.bar.label}</span>}</div>
          </div>
        )}
        {drag && (
          <div className="ghost" style={{ left: drag.x + 12, top: drag.y + 12 }}>
            {drag.far ? drag.far : drag.stack ? (ws.panels.find((x) => x.id === drag.id)?.name ?? '') : (shown(drag.id)?.name ?? deskNameOf(drag.id))}
            {drag.hint ? ` · ${drag.hint}` : ''}
            {drag.stack
              ? drag.target
                ? ` → ${drag.stack.ok ? (drag.far ? FIXED_TEXT.dropInPortal : `in „${drag.stack.label}“ ablegen`) : 'Stack voll'}`
                : ''
              : drag.target && drag.zone
                ? ` → ${ghostLabel(drag.target, drag.zone, shown(drag.target)?.name ?? deskNameOf(drag.target))}`
                : ''}
          </div>
        )}
      </>
    );
  }

  const onArea = mode.kind === 'area';
  const hasPreferred = !!ws.preferred[view.key];
  /** Panels hinter dem jeweils sichtbaren, auf allen Areas zusammen. */
  const stacked = view.slots.reduce((n, s) => n + s.panels.length - 1, 0);
  const canTwoLines = allowsTwoLines(cls);
  const lineWord = MENU_TEXT.lineWords[orientation === 'landscape' ? 'landscape' : 'portrait'];

  // F-121: Arbeitsfläche als JSON-Datei zwischen Geräten weitergeben.
  const device = () => deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1);
  const transferFile = (sel?: Selection) => {
    const data = toTransferFile(ws, device(), new Date(), sel);
    return new File([JSON.stringify(data, null, 2)], transferFileName(data.parts), { type: 'application/json' });
  };
  const download = (file: File) => {
    const href = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = href;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    // F-240: nur der ganze Stand zählt als abgeglichen
    if (file.name === FILE_NAME) saveSyncMeta({ ...loadSyncMeta(), syncedAt: Date.now() });
  };
  /** F-240 (V169): erst die Auswahl, was mitgeht – am Zeichen „Auf anderes Gerät …“ bzw. am Zahnrad. */
  const [transferPick, setTransferPick] = useState<{ kind: 'send' | 'save'; anchor: Element | null } | null>(null);
  const gearBtn = () => document.querySelector<HTMLElement>('button.tb-gear');
  const exportWorkspace = () => setTransferPick({ kind: 'save', anchor: gearBtn() });
  const sendWorkspace = () => setTransferPick({ kind: 'send', anchor: document.querySelector('.tb-todevice') ?? gearBtn() });
  const saveWithSel = (sel: Selection) => {
    const file = transferFile(sel);
    download(file);
    notify(TRANSFER_TEXT.saved(file.name), undefined, false, undefined, transferPick?.anchor);
  };
  // F-169 Stufe 1: Teilen-Menü des Systems (AirDrop, Nachrichten, Mail); ohne Teilen-Funktion als Datei speichern
  const sendWithSel = async (sel: Selection) => {
    const at = transferPick?.anchor;
    const file = transferFile(sel);
    if (!navigator.canShare?.({ files: [file] })) {
      download(file);
      return notify(TRANSFER_TEXT.noShare(file.name), undefined, false, undefined, at);
    }
    try {
      await navigator.share({ files: [file], title: TRANSFER_TEXT.shareTitle });
      if (file.name === FILE_NAME) saveSyncMeta({ ...loadSyncMeta(), syncedAt: Date.now() });
      notify(TRANSFER_TEXT.sent, undefined, false, undefined, at);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // im Teilen-Menü abgebrochen
      download(file);
      notify(TRANSFER_TEXT.noShare(file.name), undefined, false, undefined, at);
    }
  };
  // F-158: einen Slot (Stack mit Portalen, Tabs, Name, Farben) als Datei speichern; zurück kommt die Meldung
  const saveSlotFile = async (ids: string[], front: string): Promise<string | null> => {
    const data = slotToFile(ws, ids, front, device());
    if (!data) return null;
    const file = slotFileName(data.name ?? ws.panels.find((x) => x.id === front)?.name);
    const { file: full, missing } = await withPics(data);
    download(new File([JSON.stringify(full, null, 2)], file, { type: 'application/json' }));
    return SLOT_FILE_TEXT.saved(data.name ?? '', file, missing);
  };
  const exportSlot = async (ids: string[], front: string) => {
    const text = await saveSlotFile(ids, front);
    if (!text) return;
    notify(text);
    sayLive(text);
  };
  // F-158: Slot-Datei als neuen Slot rechts auf diesem Desk laden
  const loadSlotText = (text: string): SlotLoaded => {
    const read = readSlotFile(text);
    if (!read.ok) return { error: wrongFile(text, 'slot') ?? read.error };
    const r = importSlot(ws, setup, read.file);
    if (!r.ok) return { error: SLOT_FILE_TEXT.full(view.slots.length) };
    dispatch({ type: 'replace', ws: r.ws });
    setActive(r.front);
    setMode({ kind: 'area' });
    return { area: r.area, name: r.name, undo: r.undo };
  };
  /** Außerhalb des Cockpits: Meldung am Zahnrad mit „Rückgängig“ (A515), danach auch dessen Ergebnis am selben Ort (A517). */
  const tellAt = (text: string, at: Element | null, actions?: FlashAction[]) => {
    notify(text, undefined, false, actions, at);
    sayLive(text);
    // nach einem Knopf in der Meldung: der ist weg, der Fokus steht wieder am Zahnrad
    if (!actions && at && at === gearBtn()) gearBtn()?.focus();
  };
  const tellLoaded = (text: string, undo: Action, undone: string, at: Element | null, more: FlashAction[] = []) =>
    tellAt(text, at, [...more, { label: SLOT_FILE_TEXT.undo, run: () => (dispatch(undo), tellAt(undone, at)) }]);
  const loadSlotAt = (text: string, at: Element | null = gearBtn(), missing = 0) => {
    const r = loadSlotText(text);
    if ('error' in r) return tellAt(r.error, at);
    tellLoaded(SLOT_FILE_TEXT.loaded(r.name, missing), { type: 'slotUnload', undo: r.undo }, SLOT_FILE_TEXT.undone, at);
  };
  /**
   * A517: Dateien, die etwas dazulegen (Slot, Pad, Layouts, Board-Vorlage) – über „Aus Datei laden …“ und beim Hineinziehen;
   * `at` = Ort der Meldung, `missing` = Bilder, die hier fehlen (A519). false = keine solche Datei oder ihr Bereich fehlt hier.
   */
  const loadPartAt = (text: string, at: Element | null = gearBtn(), missing = 0): boolean => {
    // F-158: Slot-Datei → als neuen Slot laden statt Fehlermeldung
    if (isSlotFile(text)) {
      loadSlotAt(text, at, missing);
      return true;
    }
    // A514: Pad-Datei ebenso – als neues Pad auf diesem Desk
    if (isPadFile(text) && !notesOff) {
      const r = loadPadText(text);
      if ('error' in r) setNotice(r.error);
      else tellLoaded(PAD_FILE_TEXT.loaded(r.name, missing), { type: 'padUnload', id: r.id }, PAD_FILE_TEXT.undone, at);
      return true;
    }
    const plan = planLayoutLoad(ws, here, text, { notes: !notesOff, tasks: !phone }, missing);
    if (!plan) return false;
    if ('error' in plan) {
      setNotice(plan.error);
      return true;
    }
    dispatch(plan.load);
    const { apply } = plan;
    const go = () => {
      if (!apply) return;
      dispatch(apply.action);
      setMode({ kind: 'area' });
      if (!phone || apply.mode !== 'desk') setDeskModeRef.current(apply.mode, true);
      tellAt(apply.text, at);
    };
    tellLoaded(plan.text, plan.undo, plan.undone, at, apply ? [{ label: DESK_LAYOUT_TEXT.switchTo, run: go }] : []);
    return true;
  };
  /**
   * A517: Datei vom Rechner auf E-Sources gezogen. Was dazukommt, wird geladen. Ein ganzer Stand nicht, das wäre ein Ersetzen
   * aus Versehen. Ohne diese Stelle öffnete der Browser die Datei und E-Sources war weg.
   */
  const dropFiles = async (files: File[], x: number, y: number) => {
    if (document.querySelector('dialog[open]')) return;
    const at = { isConnected: true, getBoundingClientRect: () => new DOMRect(x, y, 1, 1) } as unknown as Element;
    if (files.length > 1) return tellAt(DROP_FILE_TEXT.one, at);
    const [f] = files;
    if (await looksLikeBackup(f).catch(() => false)) return tellAt(FILE_KIND_TEXT.desks, at);
    const none = { text: '', missing: 0 };
    const { text: raw, missing } = f.size <= DROP_MAX ? await readPart(f).catch(() => none) : none;
    if (!loadPartAt(raw, at, missing)) tellAt(readTransferFile(raw).ok ? FILE_KIND_TEXT.desks : (wrongFile(raw) ?? DROP_FILE_TEXT.other), at);
  };
  const dropRef = useRef(dropFiles);
  dropRef.current = dropFiles;
  const importSlotFile = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0];
    input.value = '';
    if (!chosen) return;
    const { text, missing } = await readPart(chosen);
    loadSlotAt(text, undefined, missing);
  };
  // A480 (F-80, Schritt 4): „Alles sichern“ und eine solche Datei laden
  const why = (e: unknown) => (e instanceof Error ? e.message : String(e));
  const saveFull = async () => {
    notify(FULL_BACKUP_TEXT.working, 2000, false, undefined, gearBtn());
    try {
      const { file } = await fullBackupFile(ws, device());
      download(file);
      notify(desktopVersion() ? FULL_BACKUP_TEXT.chooseFolder : FULL_BACKUP_TEXT.saved(file.name), 2000, false, undefined, gearBtn());
    } catch (e) {
      setNotice(FULL_BACKUP_TEXT.failed(why(e)));
    }
  };
  const loadFull = async (file: File) => {
    notify(FULL_BACKUP_TEXT.loading, 2000, false, undefined, gearBtn());
    try {
      const b = await openFullBackup(file);
      const when = new Date(b.info.savedAt).toLocaleString(uiLocale(), { dateStyle: 'short', timeStyle: 'short' });
      setAsk({
        text: FULL_BACKUP_TEXT.ask(b.info.device, when, FULL_BACKUP_TEXT.counts(b.counts)),
        yes: FULL_BACKUP_TEXT.yes,
        back: 'button.tb-gear, .tb-gear button',
        run: () =>
          void (async () => {
            try {
              // In der App liegt der bisherige Stand vorher als Sicherung im Ordner; geht das nicht, wird auch nichts ersetzt
              if (canDaily() && worthSaving(ws, loadSyncMeta().changedAt) && !(await backUpNow(ws, device()))) throw new Error(FULL_BACKUP_TEXT.daily);
              await b.restore();
              dispatch({ type: 'replace', ws: b.workspace.workspace });
              // Einstellungen liest E-Sources beim Start
              window.setTimeout(() => window.location.reload(), 300);
            } catch (e) {
              setNotice(FULL_BACKUP_TEXT.loadFailed(why(e)));
            }
          })(),
      });
    } catch (e) {
      setNotice(FULL_BACKUP_TEXT.loadFailed(why(e)));
    }
  };
  const daily = useDaily();
  const dailyNow = useRef({ ws, device: '', changedAt: 0 });
  dailyNow.current = { ws, device: device(), changedAt: 0 };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => (win || !mayStore() ? undefined : watchDaily(() => ({ ...dailyNow.current, changedAt: loadSyncMeta().changedAt }))), []);
  const importWorkspace = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0];
    input.value = ''; // dieselbe Datei darf später noch einmal gewählt werden
    if (!chosen) return;
    if (await looksLikeBackup(chosen).catch(() => false)) return loadFull(chosen);
    const { text: raw, missing } = await readPart(chosen);
    if (loadPartAt(raw, undefined, missing)) return;
    const result = readTransferFile(raw);
    if (!result.ok) {
      setNotice(wrongFile(raw, 'desks') ?? result.error);
      return;
    }
    const { file } = result;
    const when = new Date(file.savedAt).toLocaleString(uiLocale(), { dateStyle: 'short', timeStyle: 'short' });
    // F-240 (W5): Teil-Datei ergänzt – gleiche Id gewinnt die Datei, „Rückgängig“ holt den Stand davor zurück
    if (file.parts) {
      const before = ws;
      const r = mergeParts(ws, file.workspace, file.parts);
      dispatch({ type: 'replace', ws: r.ws });
      const at = gearBtn();
      notify(TRANSFER_PICK_TEXT.merged(r.added, r.replaced, file.device), 12000, false, { label: TRANSFER_PICK_TEXT.undo, run: () => { dispatch({ type: 'replace', ws: before }); notify(TRANSFER_PICK_TEXT.undone, undefined, false, undefined, at); } }, at);
      return;
    }
    if (
      needsConfirm(loadSyncMeta(), file.savedAt) &&
      !window.confirm(APP_TEXT.newerHere(file.device, when))
    )
      return;
    const taken = fromFile(file.workspace); // A522: Desks dieses Geräts, sonst als Kopie
    storeImported(taken);
    dispatch({ type: 'replace', ws: taken });
    setActive(file.workspace.panels[0]?.id ?? null);
    setMode({ kind: 'area' });
    notify(APP_TEXT.taken(file.device, when));
  };


  if (praes) return <Praesentation ws={ws} dispatch={dispatch} onFull={togglePraes} />;
  return (
    <div className={display.compact ? 'app app--compact' : 'app'} style={{ '--pad-opacity': display.padOpacity / 100, '--dock-opacity': display.dockOpacity / 100 } as CSSProperties}>
      {/* V334 (Doc P-01 C1/P5): Leiste des Demo-Bereichs „Beispiel-CRM“ (nur mit ?demo=crm) */}
      <DemoBar ws={ws} dispatch={dispatch} praes={DEMO ? { full: true, onToggle: togglePraes } : undefined} />
      <header className={deskAway(ws) ? 'toolbar toolbar--away' : 'toolbar'} ref={toolbarRef}>
        {/* F-154: Logo und Name des Desks teilen sich die linke Spalte; der Main Desk heißt fest so, weitere Desks lassen sich umbenennen */}
        <div className="brand">
          {/* A411 (Enrico 20.12. 08:56/08:57 „das E von E-Sources soll auch hier hin … nur bei diesen Hintergründen … als gesamtes Logo“): im Kopf nur das App-Symbol E; das ganze Logo bleibt der Hintergrund leerer Portale und Pads (.esmark) */}
          {/* A483 (Enrico 23.12. 10:38): Online trägt das E ein kleines O im senkrechten Strich, die Desktop-App nicht */}
          <img className="brand-logo brand-logo--mark" src={`${import.meta.env.BASE_URL}${desktopVersion() ? 'logo-app' : 'favicon'}.svg`} alt="E-Sources" width={34} height={34} />
          {/* V305 (Enrico 11:23): eigenes Kennzeichen neben dem Logo – Klick öffnet das Profil */}
          <button type="button" className="tb-me" title={`${profileOf(ws).name || FIXED_TEXT.profileName} – ${APP_TEXT.meProfile}`} aria-label={`${profileOf(ws).name || FIXED_TEXT.profileName} – ${APP_TEXT.meProfile}`} onClick={() => setProfileOpen(true)}>
            <Avatar profile={profileOf(ws)} size={30} />
          </button>
          {/* A522 (G10): Gerät vor dem Desk, bei fremdem Desk farbig */}
          {ws.deskOwner && <DeviceTag ws={ws} dispatch={dispatch} say={sayLive} />}
          {/* A534 (F-290, P16): vor dem Namen, damit das Rad beim Drehen stehen bleibt, auch wenn der Name kürzer oder länger wird */}
          {!phone && <CaseWheel ws={ws} win={win} hidden={offF ? (d) => offF.desk(d) : undefined} onGo={switchDesk} />}
          {win ? (
            <WindowName
              name={winLabel}
              fx={deskFx(win)}
              // V117 (PD3): gebunden = der Name ist der des Projekts – umbenennen benennt das Projekt um
              onRename={(name) => (boundPj ? dispatch({ type: 'projectEdit', id: boundPj.id, patch: { name } }) : dispatch({ type: 'renameWindow', win, name }))}
            />
          ) : (
            <span className="tb-win tb-win--main fx-desk" title={`${MAIN_NAME}${boundPj ? ` · ${DESK_PROJECT_TEXT.boundHead(boundPj.name)}` : ''} · ${TERMS.desk} · ${deskFx('').text}`} style={{ '--fx': deskFx('').color } as CSSProperties}>
              {MAIN_NAME}
              {boundPj && <span className="tb-win__pj"> · {boundPj.name}</span>}
            </span>
          )}
          {/* V117 (PD2): ⋮ am Desk – an ein Projekt binden, lösen, „Alles zeigen“ */}
          <DeskProjectMenu
            ws={ws}
            win={win}
            deskName={win ? windowName(ws, win) : MAIN_NAME}
            dispatch={dispatch}
            say={sayLive}
            onOwn={addOwnDesk}
            onOpen={() => {
              showProject(Dp.boundProject(ws, win));
              if (!projectsMode && !phone) setDeskMode('projects');
            }}
          />
          {/* V227 (Enrico 09:03): „+ NewDesk“ steht jetzt im Rad „New“ › Desk */}
        </div>
        {/* F-146: Logo links, Bedienelemente mittig, Gesamtfokus ganz rechts */}
        <div ref={tbCenterRef} className={`tb-center${tbOvf.cls}`} style={{ '--fx-slot': fx.panel.color } as CSSProperties}>
        {/* F-27: Zusatzfenster zeigen ihren Namen und können alles zurückgeben */}
        {win && (
          <>
            <button
              type="button"
              disabled={mine.length === 0}
              title={isCaseDesk(win) ? CASE_SET_TEXT.closeHint(winLabel) : APP_TEXT.allBack(winLabel, MAIN_NAME)}
              onClick={() => {
                const go = (dissolve: boolean) => {
                  const gone = caseGone(ws, win);
                  dispatch({ type: 'returnAll', win, dissolve });
                  // F-190: keine neuen Fenster – schließen oder hier zum Main Desk werden
                  if (!isCaseDesk(win)) return leaveDesk(DESK_GONE_TEXT.returned);
                  leaveDesk(CASE_SET_TEXT.closed(winLabel), freeDeskOf(ws, win, loadFreeDesk())); // A534: zurück auf den freien Desk, von dem du gekommen bist
                  // A543: „Rückgängig“ gleich in der Meldung, danach mit Strg/⌘+Z oder Alt/⌥+Z
                  if (gone) window.setTimeout(() => flashOut({ text: CASE_SET_TEXT.closed(winLabel), ms: 2000, at: '.tb-win', action: { label: DESK_DRAG_TEXT.undo, run: () => caseBack(gone) } }), 450);
                };
                // F-51: gespeicherte Layouts gingen verloren – erst nachfragen
                const others = layoutsOf(ws, win).list.length - 1;
                if (others > 0) return setAsk({ text: DESK_LAYOUT_TEXT.askDissolve(winLabel, others), yes: DESK_LAYOUT_TEXT.dissolve, run: () => go(true) });
                go(false);
              }}
            >
              {isCaseDesk(win) ? <><Icon name="close" size={12} className="icon icon--inline" /><span className="tb-label"> {CASE_SET_TEXT.close}</span></> : <>⇤<span className="tb-label"> Alles ins {MAIN_NAME}</span></>}
            </button>
          </>
        )}
        {/* V227 (Enrico 09:19): links neben dem View-Rad. „Zum Dashboard“ nimmt außerhalb des Dashboards den Platz von „Gleich verteilen“ ein (dort ohnehin gesperrt) –
            so verschiebt sich beim Durchschalten nichts und der View-Knopf bleibt unter Finger und Maus */}
        {onArea ? (
          <button
            type="button"
            className="tb-view tb-distribute"
            // V171 (Enrico 19:58): auf dem Smartphone nicht nötig (ein Pad füllt den Desk)
            hidden={phone}
            onClick={() => (tileMode ? evenNotes() : dispatch({ type: 'distribute', setup }))}
            title={tileMode ? NOTES_TREE_TEXT.distribute : TOPBAR_TEXT.distributeTitle}
            aria-label={TOPBAR_TEXT.distribute}
            aria-keyshortcuts="Alt+G"
          >
            {DistributeIcon}
          </button>
        ) : (
          <button type="button" className="tb-view tb-home" onClick={() => setMode({ kind: 'area' })} title={TOPBAR_TEXT.homeTitle(TERMS.dashboard)} aria-label={TOPBAR_TEXT.home} aria-keyshortcuts="Escape">
            {BackIcon}
          </button>
        )}
        {/* V210 (Enrico 30.11.): Rad „Zeigt“ hängt links am View-Rad, ohne Platz in der Leiste zu nehmen – sonst verspringt die zentrierte Gruppe beim Wechsel auf Solo */}
        <span className={`tb-viewgroup${soloFlow ? ' tb-viewgroup--flow' : ''}`} ref={viewGroupRef}>
        {/* Platz immer frei halten, sobald Solo etwas zu wählen hätte – unsichtbar, solange nicht Solo */}
        {soloSpace && soloChoices.length <= 1 && (
          <span className="tb-padbox tb-solobox tb-solobox--space" aria-hidden="true">
            <span className="tb-padname">{SOLO_PICK_TEXT.label}</span>
            <span className="tb-solospace" />
          </span>
        )}
        {soloChoices.length > 1 && (
          <span className="tb-padbox tb-solobox">
            <span className="tb-padname" aria-hidden="true">{SOLO_PICK_TEXT.label}</span>
            <ModeWheel
              className="tb-viewwheel tb-padwheel tb-solowheel"
              label={SOLO_PICK_TEXT.wheel}
              value={soloNow}
              onChange={(id) => {
                setSoloPick(id);
                sayLive(SOLO_PICK_TEXT.now(noteName(id)));
              }}
              options={soloChoices.map((id) => ({ id, name: noteName(id), hint: SOLO_PICK_TEXT.hint(noteName(id)) }))}
            />
          </span>
        )}
        {/* F-127: Knopf „Ansicht“ – Arbeitsfläche → 2 × 2 → 2 → 1; V83 (F-216): als Umschalt-Rad (Anschlag) */}
        {/* V172: auf dem Telefon zeigt der Notes & Docs Desk immer ein Pad – statt View wechselt das Rad „Pad“ zwischen den Pads */}
        {phone && notesMode ? (
          notePads.length > 1 && (
            // V174: Rad „Pad“ sichtbar beschriftet wie „Zeigen“ in der Hilfe (Begriffe sichtbar erklären)
            <span className="tb-padbox">
            <span className="tb-padname" aria-hidden="true">{PHONE_PAD_TEXT.label}</span>
            <ModeWheel
              className="tb-viewwheel tb-padwheel"
              label={PHONE_PAD_TEXT.label}
              value={notePads.at(-1)?.id ?? ''}
              onChange={(id) => {
                const p = notePads.find((x) => x.id === id);
                if (!p) return;
                dispatch({ type: 'padRaise', id });
                sayLive(PHONE_PAD_TEXT.now(padName(p)));
              }}
              options={(noteSync.tree ? T.readingOrder(noteSync.tree).filter((id) => notePads.some((x) => x.id === id)) : noteOrder.map((x) => x.id)).map((id) => {
                const p = notePads.find((x) => x.id === id)!;
                return { id, name: padName(p), hint: PHONE_PAD_TEXT.hint(padName(p)) };
              })}
            />
            </span>
          )
        ) : (
        <ModeWheel
          className="tb-viewwheel mwheel--icons"
          label={VIEW_TEXT.label}
          value={String(viewNow)}
          onChange={(v) => setView(v === 'area' ? 'area' : (Number(v) as ViewKind))}
          options={(['area', 4, 2, 1] as ViewKind[]).map((k) => ({ id: String(k), name: VIEW_TEXT.short[String(k)], glyph: <ViewIcon view={k} />, hint: `${VIEW_NAME[k]}${k === 'area' ? ' (Esc)' : ''} · ${TERMS.view}` }))}
        />
        )}
        </span>
        {/* V227 (Enrico 09:16/09:19): Desk wechseln in der Mitte, rechts neben dem View-Rad (links davon springt es, wenn „Zeigt“ erscheint). F-160: Desk wechseln – zeigt einen anderen Desk in diesem Browserfenster; dazu Sammeln und Verteilen */}
        {ws.windows.length > 0 && (
          <span className="tb-desk-switch">
            <Menu className="tb-switchdesk" icon={<span className="tb-switch" aria-hidden="true"><Icon name="switchDesk" /></span>} label={TOPBAR_TEXT.switchDesk(TERMS.switchDesk)}>
              {(close) => (
                <>
                  {/* V189 (F-249, W21/W22): Insides (an ein Projekt gebundene Desks) als eigene Gruppe mit Projektlogo */}
                  {(() => {
                    const pjOf = (id: string) => projectById(ws, Dp.boundProject(ws, id));
                    // V264 (F-116 FS3): im Feierabend keine Desks aus Arbeits-Spaces
                    const list = windowList(ws).filter((d) => !offF?.desk(d.id));
                    const cases = list.filter((d) => !pjOf(d.id) && !!caseOfDesk(ws, d.id)); // A533: offene Cases als eigene Gruppe
                    const plain = list.filter((d) => !pjOf(d.id) && !cases.includes(d));
                    const insides = list.filter((d) => !!pjOf(d.id));
                    const row = (d: (typeof list)[number]) => {
                    const pj = pjOf(d.id);
                    const here = d.id === win;
                    const elsewhere = !here && windows.open.has(d.id);
                    const n = panelsIn(ws.panels, d.id).length;
                    return (
                      <Item
                        key={d.id || 'main'}
                        disabled={here}
                        title={elsewhere ? TOPBAR_TEXT.jumpWindow : here ? undefined : TERMS.collected}
                        onClick={() => {
                          close();
                          switchDesk(d.id);
                        }}
                      >
                        {here ? '● ' : ''}
                        {/* F-161: Akzentfarbe des Desks; der Name bleibt das Merkmal (NF-03) */}
                        <span className="desk-swatch" aria-hidden="true" style={{ '--swatch': lookOf(ws, d.id).accent } as CSSProperties} />
                        {pj && <ProjectLogo p={pj} size={16} />}
                        {pj && <span className="sr-only">{DESK_PROJECT_TEXT.insideLong(pj.name)} – </span>}
                        {windowName(ws, d.id)} · {TOPBAR_TEXT.portals(n)}
                        {hasOwnLook(ws, d.id) ? DESK_LOOK_TEXT.ownShort : ''}
                        {` · ${deskFx(d.id).word}`}
                        {here ? TOPBAR_TEXT.here : elsewhere ? TOPBAR_TEXT.ownWindow : TOPBAR_TEXT.collected}
                      </Item>
                    );
                    };
                    return (
                      <>
                        {plain.map(row)}
                        {cases.length > 0 && <MenuHead>{CASE_SET_TEXT.head}</MenuHead>}
                        {cases.map(row)}
                        {insides.length > 0 && <MenuHead>{DESK_PROJECT_TEXT.insides}</MenuHead>}
                        {insides.map(row)}
                      </>
                    );
                  })()}
                  <MenuHead>{TOPBAR_TEXT.windows}</MenuHead>
                  <Item
                    title={TERMS.collectDesks}
                    onClick={() => {
                      close();
                      collectHere();
                    }}
                  >
                    {TOPBAR_TEXT.collectHere}
                  </Item>
                  <Item
                    title={TERMS.distributeDesks}
                    onClick={() => {
                      close();
                      distributeDesks();
                    }}
                  >
                    {TOPBAR_TEXT.distributeDesks}
                  </Item>
                </>
              )}
            </Menu>
          </span>
        )}
        {/* V209 (F-64 G4): Rad „Gruppe“ – nur im Source Desk und nur, wenn dieser Desk Gruppen mit Portalen hat */}
        {!tileMode && !projectsMode && Grp.groupsOf(ws, here).some((g) => g.panels.length) && (
          <span className="tb-padbox tb-groupbox">
            <span className="tb-padname" aria-hidden="true">{GROUP_TEXT.wheel}</span>
            <ModeWheel
              className="tb-viewwheel tb-padwheel tb-groupwheel"
              label={GROUP_TEXT.wheelLabel}
              value={groupNow?.id ?? ''}
              onChange={(id) => notify(pickGroup(id || null))}
              options={[
                { id: '', name: GROUP_TEXT.all, hint: GROUP_TEXT.allHint },
                ...Grp.groupsOf(ws, here)
                  .filter((g) => g.panels.length)
                  .map((g) => ({ id: g.id, name: g.name, hint: GROUP_TEXT.pickHint(g.name, g.panels.length), glyph: <span className="tb-groupdot" style={{ background: g.color }} aria-hidden="true" /> })),
              ]}
            />
          </span>
        )}
        {/* V264 (F-116 FS4): Rad „Arbeit · Feierabend“ – sobald ein Space als Arbeit markiert ist */}
        {AW.hasWork(ws) && (
          <span className="tb-padbox tb-awbox">
            <span className="tb-padname" aria-hidden="true">{AFTER_WORK_TEXT.wheel}</span>
            <ModeWheel
              className="tb-viewwheel tb-padwheel tb-awwheel"
              label={AFTER_WORK_TEXT.wheelLabel}
              value={awOff ? 'off' : 'work'}
              onChange={(id) => awSwitch(id === 'off', false, document.querySelector('.tb-awbox'))}
              options={[
                { id: 'work', name: AFTER_WORK_TEXT.work, hint: AW.restsIn(ws, false) ? AFTER_WORK_TEXT.workRestHint : AFTER_WORK_TEXT.workHint },
                awVac ? { id: 'off', name: AFTER_WORK_TEXT.vac, hint: AFTER_WORK_TEXT.vacHint(dayText(awVac.to)) } : { id: 'off', name: AFTER_WORK_TEXT.off, hint: AFTER_WORK_TEXT.offHint },
              ]}
            />
            {/* Wie die Menüs der Kopfleiste an <body> gehängt – sonst greifen die Knopf-Farben der Kopfleiste (V264, Lesbarkeit) */}
            {awAsk && createPortal(
              <span className="tb-awask menu__list menu__list--float menu__list--toolbar" style={awAskAt()} role="group" aria-label={awAskText} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setAwAsk(false); sayLive(AFTER_WORK_TEXT.stayed); } }}>
                <span>{awAskText}</span>
                <button type="button" onClick={() => awSwitch(false, true, document.querySelector('.tb-awbox'))}>{AFTER_WORK_TEXT.askYes}</button>
                <button type="button" onClick={() => { setAwAsk(false); sayLive(AFTER_WORK_TEXT.stayed); window.setTimeout(() => document.querySelector<HTMLElement>('.tb-awbox [role=slider]')?.focus(), 0); }}>{AFTER_WORK_TEXT.askNo}</button>
              </span>,
              document.body,
            )}
          </span>
        )}
        {/* A509 (F-117): passt ein Case zur Uhrzeit, steht er hier – in der Leiste, nie über der Fläche */}
        {caseNow && <CaseHint key={`${caseNow.c.id}|${caseNow.meet?.key ?? ''}`} c={caseNow.c} meet={caseNow.meet} say={(t) => { sayLive(t); const at = barSpot('.tb-casebox'); if (at && !at.classList.contains('tb-casebox')) notify(t, 2000, false, undefined, at); }} onCall={() => { besideHint(); pickCaseHere(caseNow.c.id); }} onSkip={() => caseSkip(caseNow.c)} />}
        {/* V227 (Enrico 09:06 „Es fehlt jetzt aber der Umschalter“): wieder an seinem Platz links neben der Suche, nie unter „weitere“.
            V75 (F-215, Entscheidung Enrico V72): Umschalter Desk | Notes bei den Layout-Ansichten, je Desk;
            V83 (F-216): als Umschalt-Rad */}
        {!phone && (
        <ModeWheel
          className="tb-mode"
          label={DESK_MODE_TEXT.group}
          value={deskModeNow}
          onChange={(m) => setDeskMode(m as DeskMode)}
          options={DESK_MODE_OPTIONS}
        />
        )}
        {/* V223 (U1), V224 (Enrico: „Das Suchfeld muss links neben die Uhr“): Uhr rechts neben der Suche, auf der Mittelachse – rückt selbst unter die Mitte der Leiste, soweit Platz ist */}
        <DeskClock
          ws={wsShown}
          dispatch={dispatchShown}
          week={notesOff ? null : focusWeekOf(ws)}
          onOpenWeek={openFocusCockpit}
          onOpenNote={(n) => openNoteHit({ kind: 'note', note: n, title: noteTitleOf(n) || NOTE_TEXT.untitled, snippet: '' })}
          onOpenProject={(pid) => {
            const project = ws.projects?.find((x) => x.id === pid);
            if (project && !phone) openProjectHit({ kind: 'project', project }, false);
          }}
        />
        {/* F-29 Gesamtfokus; Klick klappt das Fokus-Radar (F-28) aus – V227 (Enrico 01.12. 08:53): rechts neben der Uhr */}
        <FocusMeter focus={focus} open={overview} onToggle={toggleOverview} btnRef={meterRef} />
        {/* V227 (Enrico 01.12.): „New“ statt NewSlot · NewDoc · NewTask · NewDesk – zwei Räder hinter der Aufschrift (09:03):
            erst die Bedienelemente der Anwendung (Desk · Slot · Pad · Portal), dahinter die Inhalte (Note · Doc · Task · Project ·
            Source). Drehen wählt, Klick bzw. Enter öffnet die Menüseite dazu. Jede Seite wie im Zahnrad (F-254): „‹ Zurück“ zur
            Übersicht (← und Esc), Einträge, „… suchen“, „Hilfe zu …“. Den Desk wechselt nur das Rad „Arbeitsweise“ (09:01: nichts doppelt).
            V173: auf dem Telefon gibt es keine Slots, Portale, Desks und keinen Project Desk. */}
        {newUi.length + newContent.length > 0 && (
        <Menu
          className="tb-new"
          wrapClass="tb-newmenu"
          icon={null}
          label={NEW_TEXT.label}
          control={(toggle, open) => {
            newCtl.current = { toggle, open };
            const inbox = notesOff ? 0 : In.inboxCount(ws);
            const away = notesOff ? 0 : padsAway;
            const wheel = (cls: string, label: string, list: NewPage[], value: NewPage, set: (v: NewPage) => void) => (
              <ModeWheel
                className={`tb-viewwheel tb-padwheel tb-newwheel ${cls}`}
                label={label}
                value={list.includes(value) ? value : list[0]}
                onChange={(id) => set(id as NewPage)}
                options={list.map((pg) => ({ id: pg, name: NEW_TEXT.pages[pg].name, icon: NEW_ICON[pg], hint: `${NEW_TEXT.pages[pg].hint}${NEW_TEXT.pages[pg].key ? ` · ${NEW_TEXT.pages[pg].key}` : ''}` }))}
                onPress={(id) => {
                  set(id as NewPage);
                  setNewStart(id as NewPage);
                  toggle();
                }}
              />
            );
            return (
              <span className="tb-padbox tb-newbox">
                <span className="tb-padname" aria-hidden="true">{NEW_TEXT.cap}</span>
                {newUi.length > 0 && wheel('tb-newwheel--ui', `${NEW_TEXT.wheelUi}${away ? ` – ${NEW_TEXT.badgeAway(away)}` : ''}`, newUi, newPickUi, setNewPickUi)}
                {away > 0 && <span className="tb-newpad__n" aria-hidden="true" title={NEW_TEXT.badgeAway(away)}>{away}</span>}
                {newContent.length > 0 && wheel('tb-newwheel--content', `${NEW_TEXT.wheelContent}${inbox ? ` – ${NEW_TEXT.badgeInbox(inbox)}` : ''}`, newContent, newPickContent, setNewPickContent)}
                {inbox > 0 && <span className="tb-newpad__n tb-inbox__n" aria-hidden="true" title={INBOX_TEXT.countHint}>{inbox}</span>}
              </span>
            );
          }}
        >
          {(close) => (
            <MenuPages start={newStart}>
              {(page, go) => {
                const N = NEW_TEXT;
                // Zurück: die Seite, aus der man kam, bekommt in der Übersicht wieder den Fokus (NF-03, wie im Zahnrad)
                const back = (pg: NewPage) => (
                  <Item icon="back" back hint={N.backHint} onClick={() => {
                    go('');
                    window.setTimeout(() => [...document.querySelectorAll<HTMLElement>('.menu__list [role="menuitem"]')].find((b) => b.textContent?.startsWith(N.pages[pg].name))?.focus(), 0);
                  }}>
                    {N.back(N.pages[pg].name)}
                  </Item>
                );
                const foot = (pg: NewPage, at: string) => (
                  <>
              <li className="menu__sep" role="separator" />
                    <Item icon="help" onClick={() => (close(), setHelpAt({ at }))}>{N.helpOn(N.pages[pg].name)}</Item>
                  </>
                );
                if (page === 'desk') return (
            <>
              {back('desk')}
              {/* F-165: leeren Desk anlegen und in eigenem Browserfenster öffnen (bis V226 Knopf „+ NewDesk“ links) */}
              <Item icon="newDesk" hint={`${TERMS.newDesk.split(' = ')[1]} · ${fx.panel.text}`} onClick={() => (close(), addNewDesk())}>
                {N.newDesk}
              </Item>
              {foot('desk', 'newDesk')}
            </>
                );
                if (page === 'slot-place') return (
                  <SitePlan
                    title={PLAN_TEXT.pickSlot}
                    kind="slot"
                    tiles={slotTiles}
                    start={{ tile: planStart.tile, zone: 'right' }}
                    ar={deskAr}
                    blocked={slotBlocked}
                    edgeFrac={slotShare}
                    onPreview={setPlanPrev}
                    onBack={() => go('slot')}
                    onPick={(p) => (close(), newSlotAt(p))}
                  />
                );
                if (page === 'slot') return (
            <>
              {back('slot')}
              {canAddArea(ws, setup) ? (
                <>
                  <Item icon="newSlot" hint={fx.panel.text} onClick={() => (newSlot('right'), close())}>{TOPBAR_TEXT.newColumn}</Item>
                  <Item icon="newSlot" hint={fx.panel.text} onClick={() => (newSlot('bottom'), close())}>{TOPBAR_TEXT.newRow}</Item>
                  {/* F-210 (V89): Lageplan – neben jedem Slot und an allen vier Desk-Rändern */}
                  <Item icon="slot" hint={PLAN_TEXT.menuSlotHint} onClick={() => go('slot-place')}>
                    {PLAN_TEXT.menuSlot}
                  </Item>
                </>
              ) : (
                // NF-03: bleibt erreichbar und sagt beim Klick, warum kein Slot mehr dazukommt
                <Item icon="slot" hint={N.fullHint} onClick={() => (close(), notify(TOPBAR_TEXT.screenFull(view.slots.length, view.spec.max ?? view.spec.capacity), 5000))}>
                  {N.full(view.slots.length, view.spec.max ?? view.spec.capacity)}
                </Item>
              )}
              {foot('slot', 'newSlot')}
            </>
                );
                if (page === 'pad-place') return notesMode ? notesPlan(PLAN_TEXT.pickPad, 'notes', null, newNoteAt)(close, () => go('pad')) : padPlan(PLAN_TEXT.pickPad, newPadAt)(close, () => go('pad'));
                if (page === 'pad') return (
            <>
              {back('pad')}
              <Item icon="newPad" hint={PAD_TEXT.menuNewHint} onClick={() => (!notesMode && switchOf(ws, 'newPad') === 'plan' ? go('pad-place') : (close(), newPad()))}>
                {PAD_TEXT.menuNew}
              </Item>
              <Item icon="slot" hint={notesMode ? PLAN_TEXT.menuNotesHint : PLAN_TEXT.menuPadHint} onClick={() => go('pad-place')}>
                {PAD_TEXT.menuPlace}
              </Item>
              <li role="none" className="menu__wheel">
                <span className="menu__wheel-cap" aria-hidden="true">{NT_TEXT.pads}</span>
                <ModeWheel
                  label={NT_TEXT.pads}
                  value={padsNow}
                  onChange={setPadsShow}
                  between={{ name: padsNow === 'none' ? NT_TEXT.none : NT_TEXT.mixed, after: 0 }}
                  disabled={padsNow === 'none' || notesMode}
                  disabledHint={notesMode ? NT_TEXT.padsNotes : NT_TEXT.noPads}
                  options={[
                    { id: 'spread', name: NT_TEXT.spread, icon: 'spread', hint: NT_TEXT.spreadHint },
                    { id: 'dock', name: NT_TEXT.dock, icon: 'dock', hint: NT_TEXT.dockHint },
                    { id: 'hidden', name: NT_TEXT.hidden, icon: 'hide', hint: NT_TEXT.hiddenHint },
                  ]}
                />
              </li>
              <OpacitySlider label={PAD_TEXT.opacityPads} hint={PAD_TEXT.opacityHint} value={display.padOpacity} onChange={setPadOpacity} />
              <OpacitySlider label={PAD_TEXT.opacityDock} hint={PAD_TEXT.opacityDockHint} value={display.dockOpacity} onChange={setDockOpacity} />
              {foot('pad', 'notesTasks')}
            </>
                );
                if (page === 'portal') {
                  const cur = currentPanel();
                  const slot = cur ? view.slots.find((sl) => sl.panels.some((x) => x.id === cur)) : undefined;
                  return (
            <>
              {back('portal')}
              <Item icon="portal" hint={slot ? `${N.newPortalHint} – „${slotName(slot)}“` : N.newPortalHint} onClick={() => (close(), slot ? (toSources(), addPanel(slot.id)) : notify(TOPBAR_TEXT.slotFirst))}>
                {N.newPortal}
              </Item>
              {foot('portal', 'newPortal')}
            </>
                  );
                }
                if (page === 'note') return (
            <>
              {back('note')}
              <Item icon="note" hint={N.newNoteHint} onClick={() => (close(), newNoteHere('note'))}>
                {N.newNote}
              </Item>
              {/* V141 (K14): Eingang zeigen und Gedankenparkplatz */}
              <Item icon="inbox" hint={INBOX_TEXT.tabTitle(In.inboxCount(ws))} onClick={() => (close(), openInbox())}>
                {INBOX_TEXT.tab(In.inboxCount(ws))}
              </Item>
              <Item icon="inbox" hint={INBOX_TEXT.parkHint} onClick={() => (close(), setParkOpen(true))}>
                {INBOX_TEXT.park} (Alt/⌥+E)
              </Item>
              <Item icon="pen" hint={INK_TEXT.openHint} onClick={() => (close(), openInk())}>
                {INK_TEXT.open} ({INK_TEXT.openKey})
              </Item>
              <Item icon="sliders" hint={PAD_TEXT.addDecisionHint} onClick={() => (close(), newDecisionHere())}>
                {PAD_TEXT.addDecision}
              </Item>
              {/* F-217 (V98): Tour „Notizen & Aufgaben“ */}
              <Item icon="tour" hint={NT_TEXT.tourHint} onClick={() => (close(), setOverview(false), window.setTimeout(() => setTour('notes'), 0))}>
                {NT_TEXT.tour}
              </Item>
              {foot('note', 'notesTasks')}
            </>
                );
                if (page === 'doc') return (
            <>
              {back('doc')}
              {/* V189 (F-148 D1, W2): Dokument öffnen (Word, Excel, PDF, Bild, Text) */}
              <Item icon="doc" hint={NT_TEXT.openDocHint} onClick={() => (close(), pickDocs(document.querySelector('.tb-newmenu')))}>
                {NT_TEXT.openDoc}
              </Item>
              {/* F-258 (V235): leeres Dokument – öffnet gleich im Bearbeiten */}
              <Item icon="catEditor" hint={NT_TEXT.newTextHint} onClick={() => (close(), void newBlankDoc('word', document.querySelector('.tb-newmenu')))}>
                {NT_TEXT.newText}
              </Item>
              <Item icon="table" hint={NT_TEXT.newSheetHint} onClick={() => (close(), void newBlankDoc('excel', document.querySelector('.tb-newmenu')))}>
                {NT_TEXT.newSheet}
              </Item>
              {foot('doc', 'docs')}
            </>
                );
                if (page === 'task-kanban') return <TemplatePick ws={ws} onBack={() => go('task')} onPick={(tpl) => (close(), newNoteHere('kanban', tpl))} />;
                if (page === 'task') return (
            <>
              {back('task')}
              {/* V272 (F-267): das Häufigste zuerst – eine einzelne Aufgabe in „Eingang“ (Gedankenparkplatz) */}
              <Item icon="inbox" hint={INBOX_TEXT.taskHint} onClick={() => (close(), setParkOpen(true))}>
                {INBOX_TEXT.task} (Alt/⌥+E)
              </Item>
              <Item icon="todo" hint={NT_TEXT.newTodoHint} onClick={() => (close(), newNoteHere('todo'))}>
                {NT_TEXT.newTodo}
              </Item>
              {/* V88 (BL2): „Neues Kanban-Board“ fragt „Leer · Vorlage …“ */}
              <Item icon="kanban" hint={NT_TEXT.newKanbanHint} onClick={() => go('task-kanban')}>
                {NT_TEXT.newKanban} …
              </Item>
              <Item icon="matrix" hint={NT_TEXT.matrixHint(!!theMatrix(ws))} onClick={() => (close(), newNoteHere('eisenhower'))}>
                {NT_TEXT.matrix}
              </Item>
              {foot('task', 'tasks')}
            </>
                );
                if (page === 'project') return (
            <>
              {back('project')}
              <Item icon="project" hint={N.newProjectHint} onClick={() => {
                close();
                setOverview(false);
                const was = projectsMode;
                if (!was) setDeskMode('projects');
                window.setTimeout(() => document.querySelector<HTMLElement>('#pj-add')?.click(), was ? 0 : 400);
              }}>
                {N.newProject}
              </Item>
              <Item icon="tour" hint={N.tourProjectsHint} onClick={() => (close(), openProjectsTour())}>
                {N.tourProjects}
              </Item>
              {foot('project', 'projects')}
            </>
                );
                if (page === 'source') return (
            <>
              {back('source')}
              <Item icon="external" hint={N.openPageHint} onClick={() => (close(), window.setTimeout(() => window.dispatchEvent(new CustomEvent('esource:find', { detail: { kind: 'all' } })), 0))}>
                {N.openPage}
              </Item>
              <Item icon="download" hint={N.importBmHint} onClick={() => (close(), importBookmarks())}>
                {N.importBm}
              </Item>
              {foot('source', 'source')}
            </>
                );
                // Übersicht: beide Gruppen mit ›, wie die Startseite des Zahnrads
                const group = (head: string, list: NewPage[]) => list.length > 0 && (
                  <li role="none">
                    <ul role="group" aria-label={head} className="menu__group">
                      <MenuHead>{head}</MenuHead>
                      {list.map((pg) => (
                        <Item key={pg} icon={NEW_ICON[pg]} hint={`${N.pages[pg].hint}${N.pages[pg].key ? ` · ${N.pages[pg].key}` : ''}`} onClick={() => go(pg)}>
                          {N.pages[pg].name}
                          <span className="menu__more" aria-hidden="true">{N.more}</span>
                        </Item>
                      ))}
                    </ul>
                  </li>
                );
                return (
            <>
              {group(N.groupUi, newUi)}
              {group(N.groupContent, newContent)}
            </>
                );
              }}
            </MenuPages>
          )}
        </Menu>
        )}
        {/* F-40: Launcher für Sources, die sich nicht einbetten lassen – V227 (Enrico 08:59): hinter „New“ und „Arbeitsweise“ */}
        {(() => {
          const n = launcherCount(ws);
          return (
            <button
              type="button"
              className={launcher.open ? 'on tb-launcher' : 'tb-launcher'}
              onClick={() => (launcher.open && !launcher.min ? setLauncher({ open: false }) : showLauncher())}
              title={TOPBAR_TEXT.launcherTitle(n, TERMS.launcher)}
              aria-label={TOPBAR_TEXT.launcherLabel(n)}
              aria-pressed={launcher.open}
              aria-keyshortcuts="Alt+L"
            >
              {LauncherIcon}
            </button>
          );
        })()}
        {/* F-52: über der Empfehlung – ein Klick zurück auf die empfohlene Zahl */}
        {deskModeNow === 'desk' && view.slots.length > rec && (
          <button type="button" className="tb-fit" onClick={fitBack} title={DESK_LAYOUT_TEXT.fitTitle(rec)} aria-label={`${DESK_LAYOUT_TEXT.fit(rec)} – ${TOPBAR_TEXT.fitOf(view.slots.length, rec)}`}>
            <Icon name="restore" size={15} className="icon tb-plus" />
            <span className="tb-label"> {DESK_LAYOUT_TEXT.fit(rec)}</span>
          </button>
        )}
        {/* V186 (F-90/F-107): Fokus-Timer – frei oder auf einer Karte (Alt/⌥+O) */}
        <FocusTimer ws={ws} dispatch={dispatch} />
        {/* V187 (S): Stechuhr – Kommen, Pause, Gehen (Alt/⌥+U), nur auf diesem Gerät */}
        <ClockButton ws={wsShown} dispatch={dispatch} />
        <input ref={importRef} type="file" accept="application/json,.json,application/zip,.zip" hidden onChange={(e) => void importWorkspace(e.currentTarget)} />
        <input ref={slotImportRef} type="file" accept="application/json,.json" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => void importSlotFile(e.currentTarget)} />
        <input ref={bookmarkFileRef} type="file" accept="text/html,.html,.htm" hidden aria-label={TOPBAR_TEXT.bookmarkFile} onChange={(e) => void chooseBookmarkFile(e.currentTarget)} />
        {swapFrom && <span className="hint">{TOPBAR_TEXT.swapHint}</span>}
        {tbOvf.knob}
        </div>
        {/* V227 (Enrico 08:53/09:04): Fokusanzeige steht neben der Uhr, die Woche im Blatt der Uhr; „Design anpassen“ und
            „Auf anderes Gerät …“ nur noch im Zahnrad (Darstellung bzw. Daten & Geräte). Rechts: Abgleich und Zahnrad. */}
        <div className="tb-end">
          {/* A454 (F-283, Enrico 22.12. 06:17/06:18 „Mache ein Icon in den Header … natürlich das Logo/Favicon“): ES-zen öffnen; steht rechts, damit es auch in der knappen Leiste nie unter „»“ verschwindet */}
          {zenMenu(false)}
          {/* A476 (Enrico 05:50): Glocke, Abgleich und Zahnrad als Knopfleiste, das Z bleibt einzeln */}
          <div className="kbar tb-sysbar" role="group" aria-label={TOPBAR_TEXT.sysBar}>
          {/* V304 (Doc V303 C7): Glocke „Mitteilungen“ rechts in der Kopfleiste – Erwähnungen an mich, Beobachtetes, Briefkasten */}
          <NewsBell ws={ws} say={sayLive} dispatch={dispatch} />
          {/* V227 (Enrico 09:04 „ganz rechts kann dann der Synchronisieren-Button/Anzeige hin und der Einstellung-Button“) */}
          {/* F-169 Stufe 2: ruhiges Zeichen für den Abgleich (nur wenn eingerichtet) */}
          {/* V271: ohne Abgleich – Erinnerung an eine Sicherung (Daten liegen sonst nur in diesem Browser) */}
          {(() => {
            if (!mayStore() || PROBE) return null;
            // A480: Die Desktop-App sichert selbst; das Zeichen kommt dort nur, wenn das nicht geklappt hat
            if (canDaily()) {
              if (!daily.error) return null;
              const text = `${FULL_BACKUP_TEXT.daily}: ${FULL_BACKUP_TEXT.dailyError(daily.error)}`;
              return (
                <button type="button" className="tb-sync tb-backup is-error" onClick={() => void backUpNow(ws, device())} title={text} aria-label={text}>
                  <Icon name="transfer" size={15} />
                  <span className="tb-sync__dot" aria-hidden="true">!</span>
                </button>
              );
            }
            const m = loadSyncMeta();
            const due = backupDue(m, Date.now(), gist.status !== 'off');
            if (due === null) return null;
            const label = SYNC_TEXT.backupDue(due, !m.syncedAt);
            return (
              <button type="button" className="tb-sync tb-backup is-error" onClick={exportWorkspace} title={label} aria-label={label}>
                <Icon name="transfer" size={15} />
                <span className="tb-sync__dot" aria-hidden="true">!</span>
              </button>
            );
          })()}
          {gist.status !== 'off' && (
            <button
              type="button"
              className={`tb-sync is-${gist.status}`}
              onClick={() => setSyncOpen(true)}
              title={`${SYNC_TEXT.badge[gist.status]}${gist.status === 'error' && gist.error ? ` – ${gist.error}` : ''}${TOPBAR_TEXT.syncClick}`}
              aria-label={`${SYNC_TEXT.badge[gist.status]}${TOPBAR_TEXT.syncDetails}`}
              aria-haspopup="dialog"
            >
              <Icon name="sync" size={15} />
              {gist.status === 'error' && <span className="tb-sync__dot" aria-hidden="true">!</span>}
            </button>
          )}
        {/* F-254 (V226, Doc V226, Enrico 08:16/08:18/08:24): Hilfe (?) und Feedback stehen jetzt oben im Zahnrad; das Zahnrad ist
            eine Startseite mit acht Kategorien – jede eine eigene Menüseite mit „‹ Zurück“ (← und Esc), am Ende „Hilfe zu …“.
            Taste ? und Alt/⌥+F bleiben; die Zahl neuer Feedback-Meldungen steht am Zahnrad. */}
        <Menu className="tb-gear" icon={<>{GearIcon}{fbNewCount(ws) > 0 && <span className="tb-fb__n" aria-hidden="true">{fbNewCount(ws)}</span>}</>} label={SETTINGS_TEXT.label}>
          {(close) => (
            <MenuPages>
              {(page, go) => {
                const S = SETTINGS_TEXT;
                // Zurück: die Kategorie, aus der man kam, bekommt wieder den Fokus (NF-03)
                const back = (pg: SettingsPage) => (
                  <Item icon="back" back hint={S.backHint} onClick={() => {
                    go('');
                    window.setTimeout(() => [...document.querySelectorAll<HTMLElement>('.menu__list [role="menuitem"]')].find((b) => b.textContent?.startsWith(S.pages[pg].name))?.focus(), 0);
                  }}>
                    {S.back(S.pages[pg].name)}
                  </Item>
                );
                const foot = (pg: SettingsPage, at: string) => (
                  <>
              <li className="menu__sep" role="separator" />
                    <Item icon="help" onClick={() => (close(), setHelpAt({ at }))}>{S.helpOn(S.pages[pg].name)}</Item>
                  </>
                );
                if (page === 'look') return (
            <>
              {back('look')}
              {/* F-174: Darstellung und Akzentfarbe im eigenen Dialog (vorher lose hier) */}
              <Item icon="design"
                onClick={() => {
                  close();
                  setDesign(true);
                }}
              >
                {MENU_TEXT.design}
              </Item>
              {/* F-29 Rest */}
              <Item icon="sliders"
                onClick={() => {
                  close();
                  setRuleOpen(true);
                }}
              >
                {MENU_TEXT.focusRule}
              </Item>
              {/* F-183 Stufe 2: Anzeige der Symbole */}
              <Item checked={display.compact} onClick={switchCompact}>
                {DISPLAY_TEXT.compact}
              </Item>
              <Item checked={display.favicons} onClick={switchFavicons}>
                {DISPLAY_TEXT.favicons}
              </Item>
              {foot('look', 'compact')}
            </>
                );
                if (page === 'layout') return (
            <>
              {back('layout')}
              {/* F-51: Layouts dieses Desks; V91 (F-210 Schritt 5, Z3): im Notes & Docs Desk die Notizen-Layouts */}
              <Item icon="layouts"
                onClick={() => {
                  close();
                  openLayouts();
                  if (tileMode)
                    window.setTimeout(() => {
                      const g = document.querySelector<HTMLElement>(tasksMode ? '.lc__group.nl--tasks' : '.lc__group.nl:not(.nl--tasks)');
                      g?.scrollIntoView({ block: 'start' });
                      g?.querySelector<HTMLElement>('.lc__card.is-sel')?.focus({ preventScroll: true });
                    }, 120);
                }}
              >
                {notesMode ? NOTES_LAYOUT_TEXT.menu : tasksMode ? TASK_LAYOUT_TEXT.menu : DESK_LAYOUT_TEXT.menu}
                <span className="menu__hint"> {notesMode ? activeNotesLayout(ws, win ?? '').name : tasksMode ? activeNotesLayout(NL.realmWs(ws, win ?? '', 'tasks'), win ?? '').name : activeLayout(ws, win ?? '').name}</span>
              </Item>
              <Item icon="dashboard"
                onClick={() => {
                  dispatch({ type: 'savePreferred', setup });
                  notify(MENU_TEXT.savedPreferred);
                  close();
                }}
              >
                {MENU_TEXT.savePreferred}
              </Item>
              <Item icon="restore"
                onClick={() => {
                  dispatch({ type: 'resetLayout', setup });
                  setMode({ kind: 'area' });
                  notify(hasPreferred ? MENU_TEXT.restoredPreferred : MENU_TEXT.restoredStandard);
                  close();
                }}
              >
                {hasPreferred ? MENU_TEXT.resetPreferred : MENU_TEXT.reset}
              </Item>
              {hasPreferred && (
                <Item icon="remove"
                  onClick={() => {
                    dispatch({ type: 'clearPreferred', setup });
                    notify(MENU_TEXT.clearedPreferred);
                    close();
                  }}
                >
                  {MENU_TEXT.clearPreferred}
                </Item>
              )}
              {/* V84 (F-216, NF-08): Bildschirm als Umschalt-Rad wie das Gerät in der Layouts-Vorschau (Anschlag, der Größe nach) */}
              <li role="none" className="menu__wheel">
                <span className="menu__wheel-cap" aria-hidden="true">{MENU_TEXT.screen}</span>
                <ModeWheel
                  label={MENU_TEXT.screen}
                  wrap={false}
                  value={clsOverride}
                  onChange={(v) => setClsOverride(v as ScreenClassId | 'auto')}
                  options={[
                    { id: 'auto', name: MENU_TEXT.auto(screenClass(detected.cls).label) },
                    ...SCREEN_CLASSES.map((c) => ({ id: c.id, name: c.label, hint: MENU_TEXT.visible(c.capacity) })),
                  ]}
                />
              </li>
              {/* V84 (F-216, U6): Ausrichtung und Reihen als Umschalt-Räder */}
              <li role="none" className="menu__wheel">
                <span className="menu__wheel-cap" aria-hidden="true">{MENU_TEXT.orientation}</span>
                <ModeWheel
                  label={MENU_TEXT.orientation}
                  value={oriOverride}
                  onChange={(v) => setOriOverride(v as Orientation | 'auto')}
                  options={[
                    { id: 'auto', name: MENU_TEXT.auto(detected.orientation === 'landscape' ? MENU_TEXT.landscapeShort : MENU_TEXT.portraitShort) },
                    { id: 'landscape', name: MENU_TEXT.landscape },
                    { id: 'portrait', name: MENU_TEXT.portrait },
                  ]}
                />
              </li>
              {canTwoLines && (
                <li role="none" className="menu__wheel">
                  <span className="menu__wheel-cap" aria-hidden="true">{MENU_TEXT.lines}</span>
                  <ModeWheel
                    label={MENU_TEXT.lines}
                    value={String(setup.lines)}
                    onChange={(v) => dispatch({ type: 'setLines', cls, orientation, lines: Number(v) as Lines })}
                    options={([1, 2] as Lines[]).map((n) => ({ id: String(n), name: lineWord[n - 1] }))}
                  />
                </li>
              )}
              {foot('layout', 'layouts')}
            </>
                );
                if (page === 'portals') return (
            <>
              {back('portals')}
              {/* A541 (F-290, P17): dieselbe Einstellung wie im Cockpit „Regeln“ */}
              <li role="none" className="menu__wheel" title={RULE_SET_TEXT.sw.overflow.text}>
                <span className="menu__wheel-cap" aria-hidden="true">{RULE_SET_TEXT.sw.overflow.name}</span>
                <ModeWheel
                  id="set-overflow"
                  label={RULE_SET_TEXT.sw.overflow.name}
                  wrap={false}
                  value={switchOf(ws, 'overflow')}
                  onChange={(v) => {
                    dispatch({ type: 'ruleSwitch', id: 'overflow', value: v });
                    sayLive(RULE_SET_TEXT.said(RULE_SET_TEXT.sw.overflow.name, RULE_SET_TEXT.sw.overflow.choices[v as 'dock' | 'scroll']));
                  }}
                  options={(['dock', 'scroll'] as const).map((v) => ({ id: v, name: RULE_SET_TEXT.sw.overflow.choices[v], hint: RULE_SET_TEXT.sw.overflow.text }))}
                />
              </li>
              {/* F-06: Verdecktes pausieren – V84 (F-216, U6): als Umschalt-Rad (Anschlag) */}
              <li role="none" className="menu__wheel" title={PAUSE_TEXT.settingHint}>
                <span className="menu__wheel-cap" aria-hidden="true">{PAUSE_TEXT.setting}</span>
                <ModeWheel
                  id="set-pause"
                  label={PAUSE_TEXT.setting}
                  wrap={false}
                  value={String(pauseMinutes(ws))}
                  onChange={(v) => {
                    const min = Number(v);
                    dispatch({ type: 'pause', minutes: min });
                    sayLive(PAUSE_TEXT.changed(min));
                  }}
                  options={PAUSE_CHOICES.map((m) => ({ id: String(m), name: PAUSE_TEXT.choice(m), hint: PAUSE_TEXT.settingHint }))}
                />
              </li>
              {/* F-06 Stufe 2: Sichtbares pausieren – V84 (F-216, U6): als Umschalt-Rad */}
              <li role="none" className="menu__wheel" title={PAUSE_TEXT.shownHint}>
                <span className="menu__wheel-cap" aria-hidden="true">{PAUSE_TEXT.shownSetting}</span>
                <ModeWheel
                  label={PAUSE_TEXT.shownSetting}
                  wrap={false}
                  value={String(shownMinutes(ws))}
                  onChange={(v) => {
                    const min = Number(v);
                    dispatch({ type: 'pauseShown', minutes: min });
                    sayLive(PAUSE_TEXT.shownChanged(min));
                  }}
                  options={SHOWN_CHOICES.map((m) => ({ id: String(m), name: PAUSE_TEXT.shownChoice(m), hint: PAUSE_TEXT.shownHint }))}
                />
              </li>
              {/* V209 (F-64 G5): Was Portale außerhalb der hervorgehobenen Gruppe tun */}
              <li role="none" className="menu__wheel" title={GROUP_TEXT.modeHint}>
                <GroupMode ws={ws} dispatch={dispatch} say={sayLive} />
              </li>
              {/* F-24 */}
              <Item icon="closed"
                onClick={() => {
                  close();
                  setClosedOpen(true);
                }}
              >
                {MENU_TEXT.closed}
              </Item>
              {foot('portals', 'pause')}
            </>
                );
                if (page === 'tools') return (
            <>
              {back('tools')}
              {/* F-125, F-146: Lineal für alle Panels (vorher eigener Knopf in der Kopfleiste) */}
              <Item icon="ruler"
                onClick={() => {
                  dispatch({ type: 'rulerAll' });
                  close();
                }}
              >
                {ws.ruler.on ? MENU_TEXT.rulerHide : MENU_TEXT.rulerShow}
              </Item>
              {/* F-147: Farbpipette – Werkzeug wie das Lineal */}
              <Item icon="pipette" title={PICKER_TEXT.menuTitle}
                onClick={() => {
                  close();
                  setPickerOpen(true);
                }}
              >
                {PICKER_TEXT.menu}
              </Item>
              {foot('tools', 'colorPicker')}
            </>
                );
                if (page === 'web') return (
            <>
              {back('web')}
              {/* F-189: Suchmaschine für „Im Web suchen“ */}
              <li className="menu__field">
                <label title={WEB_TEXT.engineHint}>
                  {WEB_TEXT.engine}
                  <select
                    value={engineOf(ws).id}
                    aria-description={WEB_TEXT.engineHint}
                    onChange={(e) => {
                      dispatch({ type: 'engine', id: e.target.value });
                      sayLive(WEB_TEXT.engineChanged(ENGINES.find((x) => x.id === e.target.value)?.name ?? ''));
                    }}
                  >
                    {ENGINES.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
              {/* F-189 Stufe 2: Lesezeichen „An E-Sources senden“ */}
              <li className="menu__field menu__send">
                <span id="send-label">{SEND_TEXT.setting}</span>
                <span className="menu__send-row">
                  <a
                    className="sendlink"
                    ref={(el) => el?.setAttribute('href', sendCode)}
                    draggable
                    aria-label={SEND_TEXT.bookmarkLabel}
                    aria-describedby="send-hint"
                    title={SEND_TEXT.dragHint}
                    onClick={(e) => {
                      e.preventDefault();
                      notify(SEND_TEXT.notHere, 10000);
                      sayLive(SEND_TEXT.notHere);
                    }}
                  >
                    <span className="sendlink__logo" aria-hidden="true">
                      <img src={`${import.meta.env.BASE_URL}send-icon.svg`} alt="" width={20} height={20} draggable={false} />
                    </span>
                    {BOOKMARK_NAME}
                  </a>
                  <button type="button" title={SEND_TEXT.fileHint} aria-description={SEND_TEXT.fileHint} onClick={() => void downloadSendBookmark()}>
                    {SEND_TEXT.file}
                  </button>
                  <button type="button" title={SEND_TEXT.copyHint} aria-description={SEND_TEXT.copyHint} onClick={copySendCode}>
                    {SEND_TEXT.copy}
                  </button>
                  {/* F-197: geführte Anleitung je Browser */}
                  <button type="button" title={SEND_TEXT.guideHint} aria-description={SEND_TEXT.guideHint} onClick={() => {
                      close();
                      // Fokus nach der Tour zurück aufs Zahnrad (NF-03)
                      document.querySelector<HTMLElement>('button.tb-gear')?.focus();
                      startSendTour();
                    }}>
                    {SEND_TEXT.guide}
                  </button>
                </span>
                <span id="send-hint" className="menu__hint">
                  {SEND_TEXT.dragHint}
                </span>
              </li>
              {/* F-36 */}
              <Item icon="import"
                onClick={() => {
                  importBookmarks();
                  close();
                }}
              >
                {MENU_TEXT.importBookmarks}
              </Item>
              <Item icon="export"
                onClick={() => {
                  exportBookmarks();
                  close();
                }}
              >
                {MENU_TEXT.exportLibrary}
              </Item>
              {/* F-180 */}
              <Item icon="sort"
                onClick={() => {
                  close();
                  setSortOpen(true);
                }}
              >
                {MENU_TEXT.sortHelp}
              </Item>
              {foot('web', 'webSearch')}
            </>
                );
                if (page === 'data') return (
            <>
              {back('data')}
              {/* A482 (F-285): Als Gast gehen nur der Abgleich und das Abmelden, ganze Stände verlassen den Tab nie */}
              {!asGuest() && <>
              {/* F-169 Stufe 1: Desks auf ein anderes Gerät bringen */}
              <Item icon="send" title={TRANSFER_TEXT.sendTitle}
                onClick={() => {
                  close();
                  sendWorkspace();
                }}
              >
                {TRANSFER_TEXT.send}
              </Item>
              <Item icon="transfer" title={TRANSFER_TEXT.saveTitle}
                onClick={() => {
                  exportWorkspace();
                  close();
                }}
              >
                {TRANSFER_TEXT.save}
              </Item>
              {/* A480 (F-80, Schritt 4): alles in einer Datei; in der App dazu Stand und Ordner der täglichen Sicherung */}
              <Item icon="transfer" hint={FULL_BACKUP_TEXT.saveHint} onClick={() => (close(), void saveFull())}>{FULL_BACKUP_TEXT.save}</Item>
              {/* A520 (F-80): der Weg zur Windows-App; A521: auch in der App am Mac (Enrico fand ihn dort nicht) */}
              {!(desktopVersion() && onWindows()) && <Item icon="desk" hint={FULL_BACKUP_TEXT.windowsHint} onClick={() => (close(), void window.open(`${import.meta.env.BASE_URL}windows/`, '_blank', 'noopener'))}>{FULL_BACKUP_TEXT.windowsApp}</Item>}
              {canDaily() && (
                <Item icon="catFolder"
                  hint={daily.error ? FULL_BACKUP_TEXT.dailyError(daily.error) : daily.last ? FULL_BACKUP_TEXT.dailyLast(new Date(daily.last.zeit).toLocaleString(uiLocale(), { dateStyle: 'short', timeStyle: 'short' }), Dc.sizeText(daily.last.groesse)) : daily.known ? FULL_BACKUP_TEXT.dailyNone : FULL_BACKUP_TEXT.dailyLooking}
                  onClick={() => (close(), void (daily.error ? backUpNow(ws, device()) : showBackups()))}
                >
                  {FULL_BACKUP_TEXT.daily}
                </Item>
              )}
              <Item icon="import" title={TRANSFER_TEXT.loadTitle}
                onClick={() => {
                  importRef.current?.click();
                  close();
                }}
              >
                {TRANSFER_TEXT.load}
              </Item>
              <Item icon="import" title={SLOT_FILE_TEXT.loadTitle}
                onClick={() => {
                  slotImportRef.current?.click();
                  close();
                }}
              >
                {SLOT_FILE_TEXT.load}
              </Item>
              </>}
              {/* F-169 Stufe 2: automatischer Abgleich über ein geheimes GitHub Gist */}
              <Item icon="sync" title={SYNC_TEXT.menuTitle}
                onClick={() => {
                  close();
                  setSyncOpen(true);
                }}
              >
                {SYNC_TEXT.menu}
              </Item>
              {!asGuest() && !desktopVersion() && !PROBE && (
                <Item icon="catLock" hint={GUEST_TEXT.menuHint} onClick={() => (close(), window.location.assign(guestUrl(window.location.href)))}>
                  {GUEST_TEXT.menu}
                </Item>
              )}
              {/* A491 (F-288): eigener Passwortspeicher der Desktop-App */}
              {keepsPasswords() && (
                <Item icon="key" hint={PASSWORD_TEXT.menuHint} onClick={() => (close(), setPwOpen(true))}>
                  {PASSWORD_TEXT.menu}
                </Item>
              )}
              {/* A494 (F-289): eigene Angaben für Kontaktformulare */}
              {keepsDetails() && (
                <Item icon="profile" hint={DETAILS_TEXT.menuHint} onClick={() => (close(), setDetOpen(true))}>
                  {DETAILS_TEXT.menu}
                </Item>
              )}
              {/* A479 (F-80, Entscheidung 10): nur in der Desktop-App – dort bleiben Anmeldungen in fremden Seiten erhalten */}
              {showsPages() && (
                <Item icon="blocked" hint={WEB_PAGE_TEXT.signOutHint}
                  onClick={() => {
                    close();
                    setAsk({
                      text: WEB_PAGE_TEXT.signOutAsk,
                      yes: WEB_PAGE_TEXT.signOut,
                      back: 'button.tb-gear, .tb-gear button',
                      run: () => void signOutPages().then((ok) => notify(ok ? WEB_PAGE_TEXT.signedOut : WEB_PAGE_TEXT.signOutFailed, 2000, false, undefined, document.querySelector('.tb-gear'))),
                    });
                  }}
                >
                  {WEB_PAGE_TEXT.signOut}
                </Item>
              )}
              {foot('data', 'exportDesks')}
            </>
                );
                if (page === 'profile') return (
            <>
              {back('profile')}
              {/* F-179 */}
              <Item icon="profile"
                onClick={() => {
                  close();
                  setProfileOpen(true);
                }}
              >
                {MENU_TEXT.profile}
              </Item>
              {/* F-145: Beispiel-Lesezeichen zum Ausprobieren */}
              <Item icon="source"
                onClick={() => {
                  const n = addSamples(ws, newId).added;
                  if (n) dispatch({ type: 'addSamples' });
                  notify(n ? MENU_TEXT.samplesAdded(n) : MENU_TEXT.samplesAll);
                  close();
                }}
              >
                {MENU_TEXT.samples}
              </Item>
              {/* V100 (F-206 Schritt 10): Beispielprojekt aus Enricos Projektreport zum Testen von PSP, Gantt & Co. */}
              {/* V134 (F-233): je Beispielprojekt ein Eintrag */}
              {SAMPLES.filter((sm) => shownSamples(import.meta.env.DEV).includes(sm) || hasSample(ws, sm.key)).map((sm) => {
                const st = sampleText(sm);
                const has = hasSample(ws, sm.key);
                return (
                  <Item key={sm.key} icon="project"
                    onClick={() => {
                      dispatch({ type: 'sampleProject', on: !has, key: sm.key });
                      notify(!has ? st.added : st.removed, undefined, false, undefined, document.querySelector('button.tb-gear'));
                      close();
                    }}
                  >
                    {has ? st.remove : st.add}
                  </Item>
                );
              })}
              {/* V159: Beispiel auffrischen – ergänzt, was seit der Anlage neu ins Beispiel kam (Teamrollen, Logo …) */}
              {SAMPLES.filter((sm) => hasSample(ws, sm.key)).map((sm) => (
                <Item key={`${sm.key}-refresh`} icon="restore" title={SAMPLE_REFRESH_TEXT.hint(sm.name)}
                  onClick={() => {
                    const at = Date.now();
                    const r = refreshSample(ws, sm.key, at);
                    const gear = document.querySelector('button.tb-gear');
                    if (!r.undo) notify(SAMPLE_REFRESH_TEXT.nothing(sm.name), undefined, false, undefined, gear);
                    else {
                      const u = r.undo;
                      dispatch({ type: 'sampleRefresh', key: sm.key, at });
                      notify(SAMPLE_REFRESH_TEXT.done(sm.name, r.added), 12000, false, { label: SAMPLE_REFRESH_TEXT.undo, run: () => { dispatch({ type: 'sampleRefreshUndo', undo: u }); notify(SAMPLE_REFRESH_TEXT.undone(sm.name), undefined, false, undefined, gear); } }, gear);
                    }
                    close();
                  }}
                >
                  {SAMPLE_REFRESH_TEXT.menu(sm.name)}
                </Item>
              ))}
              {foot('profile', 'profile')}
            </>
                );
                if (page === 'tours') return (
            <>
              {back('tours')}
              {/* F-95: Tour jederzeit wieder starten */}
              <Item icon="tour"
                onClick={() => {
                  close();
                  setTour('start');
                }}
              >
                {MENU_TEXT.tourStart}
              </Item>
              {/* V271: Begriffe und Bedienelemente als eigene Tour (vorher Teil der Starttour) */}
              <Item icon="tour" hint={MENU_TEXT.tourBasicsHint}
                onClick={() => {
                  close();
                  setTour('basics');
                }}
              >
                {MENU_TEXT.tourBasics}
              </Item>
              {/* F-173: Touren beim ersten Mal von selbst starten – ein/aus */}
              <Item checked={autoTours} onClick={switchAutoTours}>
                {MENU_TEXT.toursAuto}
              </Item>
              {/* V308 (Enrico 12:16 an Prüfpunkt 1 „Die Starttour erscheint weiterhin nicht“): die Starttour kommt je Browser
                  nur einmal – hier holt man den ersten Start zurück, ohne privates Fenster; schaltet „automatisch“ mit ein */}
              <Item icon="tour" hint={MENU_TEXT.tourAgainHint}
                onClick={() => {
                  close();
                  setTourSeen(false, 'start');
                  if (!autoTours) (setToursAuto(true), setAutoTours(true));
                  notify(MENU_TEXT.tourAgainDone);
                }}
              >
                {MENU_TEXT.tourAgain}
              </Item>
              {/* V234 (F-256, EM3): Erklär-Modus – anklicken und erklären lassen */}
              <Item icon="help" hint={EXPLAIN_TEXT.menuHint} onClick={() => (close(), window.setTimeout(() => toggleExplain(true), 0))}>
                {EXPLAIN_TEXT.menu}
              </Item>
              {foot('tours', 'toursAuto')}
            </>
                );
                const fbN = fbNewCount(ws);
                return (
            <>
              {/* A472 (F-284, Enrico 22.12. 17:07 „ins Menü ganz oben rein … ins Einstellungsmenü“): Versionsnummer mit Zeitpunkt des Bauens als erste Zeile */}
              <li className="menu__copy menu__ver">{APP_TEXT.versionTip(APP_VERSION, buildTime(__BUILD_ID__))}</li>
              {/* A477 (F-80, Entscheidung 1): keine automatischen Updates der Hülle – das Menü meldet eine neue Fassung */}
              {desktopVersion() && <li className="menu__copy">{desktopOutdated(desktopVersion()) ? (onWindows() ? APP_TEXT.shellOldWin : APP_TEXT.shellOld) : APP_TEXT.shell(desktopVersion()!)}</li>}
              <Item icon="help" hint={S.helpHint} onClick={() => (close(), setHelpAt({ at: null }))}>{S.help}</Item>
              <Item icon="feedback" hint={S.feedbackHint} onClick={() => {
                  close();
                  openFeedback(document.querySelector('.tb-gear'));
                }}>
                {fbN ? S.feedbackNew(fbN) : S.feedback}
              </Item>
              <Item icon="feedback" hint={S.feedbackAllHint} onClick={() => (close(), openFeedbackCockpit())}>{S.feedbackAll}</Item>
              <li className="menu__sep" role="separator" />
              {SETTINGS_PAGES.map((pg) => (
                <Item key={pg} icon={SETTINGS_ICON[pg]} hint={S.pages[pg].hint} onClick={() => go(pg)}>
                  {S.pages[pg].name}
                  <span className="menu__more" aria-hidden="true">{S.more}</span>
                </Item>
              ))}
              <li className="menu__sep" role="separator" />
              <li className="menu__copy">©︎ 2026 Enrico Schulz</li>
            </>
                );
              }}
            </MenuPages>
          )}
        </Menu>
          </div>
        </div>
        {/* F-34: Suche über alles – V228 (Enrico 01.12. 09:20/09:26): kein Feld mehr in der Leiste, sondern eine rote
            Lasche, die mittig unter der Kopfleiste herausschaut (Search.tsx) */}
        <Search ws={wsSearch} activeName={ws.panels.find((x) => x.id === currentPanel())?.name ?? null} onOpen={openHit} onShowPanel={showPanel} onRun={runHelp} onHelp={(id) => setHelpAt({ at: id })} launchHow={launcher.how} onWebSearch={webSearch} engineName={engineOf(ws).name} onPickCase={pickCaseHere} onOpenNote={openNoteHit} onOpenDecision={(id) => openDecisionRef.current(id)} onOpenDoc={setDocOpen} onOpenProject={phone ? undefined : openProjectHit} onOpenPerson={phone ? undefined : openPersonCockpit} />
      </header>
      <DeviceHint ws={ws} dispatch={dispatch} say={sayLive} />
      {asGuest() && <GuestBar />}
      {asGuest() && <GuestFiles />}
      {PROBE && (
        <a className="probe" href={window.location.pathname} title={TOPBAR_TEXT.probeTitle}>
          {TOPBAR_TEXT.probe(PROBE_KIND ?? '')}
        </a>
      )}
      {/* V234 (F-256): Erklär-Modus – Streifen, Rahmen mit Namensschild, Mini-Tour */}
      <ExplainMode onHelp={(id) => setHelpAt({ at: id })} say={sayLive} />
      {tour && tour !== 'design' && tour !== 'colors' && tour !== 'sync' && !(tour === 'import' && bmImport) && (
        <Tour
          key={tour}
          tour={tour}
          auto={tourAuto}
          onClose={() => setTour(null)}
          onAutoOff={() => setAutoTours(false)}
          // F-181: Teil 1 der Import-Tour – „Datei wählen …“ öffnet die Dateiauswahl; gesehen erst nach dem Dialog-Teil
          onAction={tour === 'import' ? (id) => (id === 'sendToo' ? startSendTour() : bookmarkFileRef.current?.click()) : tour === 'send' ? sendTourAction : tour === 'start' ? (id) => id === 'explain' && window.setTimeout(() => toggleExplain(true), 0) : undefined}
          markSeen={tour !== 'import'}
        />
      )}
      {design && (
        <Design width={contentWidth} onWidth={(w) => { setContentWidth(w); sayLive(WIDTH_TEXT.now(WIDTH_TEXT.names[w])); }} look={look} warning={lookWarning} desk={winLabel} main={!win} own={hasOwnLook(ws, win)} onLook={(change) => {
            // F-178: passende Akzentfarbe mitnehmen, wenn die bisherige im neuen Design schlecht lesbar wäre
            const next = pickLook(look, change, systemDark);
            const first = !!win && !hasOwnLook(ws, win);
            dispatch({ type: 'look', win, ...next });
            // F-161: Der erste Klick auf einem Zusatz-Desk gibt ihm eigene Farben – das ansagen
            const msgs = [first ? DESK_LOOK_TEXT.nowOwn(winLabel) : '', next.accent && !change.accent ? LOOK_TEXT.accentFixed(THEMES.find((t) => t.id === change.theme)?.label ?? '') : ''].filter(Boolean);
            if (msgs.length) notify(msgs.join(' '));
          }} tinted={deskTintCount(ws, win)} onResetTints={() => {
            const { before } = clearDeskTints(ws, win);
            const n = Object.keys(before.panels).length + Object.keys(before.slots).length;
            dispatch({ type: 'clearTints', win });
            notify(TINT_TEXT.resetAllDone(n), 8000, false, { label: TINT_TEXT.undo, run: () => dispatch({ type: 'restoreTints', snap: before }) });
            // F-191: der Knopf verschwindet – Fokus auf „Zurücksetzen“ unten, das alles zurückholt (NF-03)
            window.setTimeout(() => document.querySelector<HTMLElement>('#design .dialog-foot__reset')?.focus(), 0);
          }} now={snapDesign(ws, win ?? '')} onRestore={(st) => {
            dispatch({ type: 'restoreDesign', snap: st });
            setFlash(null);
            sayLive(DIALOG_TEXT.resetDone);
          }} onFollowMain={() => {
            dispatch({ type: 'followMainLook', win });
            notify(DESK_LOOK_TEXT.nowFollows(winLabel));
          }} onClose={() => {
            setDesign(false);
            setDesignDocs(0);
          }} onTour={startDesignTour} focusDocs={designDocs} docColors={<DocColors ws={ws} dispatch={dispatch} onSay={sayLive} />}>
          {tour === 'design' && <Tour key="design" tour="design" auto={tourAuto} onClose={() => setTour(null)} onAutoOff={() => setAutoTours(false)} onAction={() => window.setTimeout(startColorsTour, 0)} />}
        </Design>
      )}
      {colorsFor &&
        (() => {
          // F-162: Portal und sein Slot; fällt das Portal weg, schließt der Dialog von selbst
          const meta = ws.panels.find((x) => x.id === colorsFor);
          const slot = shownView.slots.find((s) => s.panels.some((m) => m.id === colorsFor));
          if (!meta || !slot) return null;
          const nameId = slotNameId(ws, slot.panels.map((m) => m.id), slot.front.id);
          const slotName = ws.areaNames.find((n) => n.id === nameId)?.name ?? TINT_TEXT.unnamed;
          return (
            <Colors
              portalName={meta.name}
              slotName={slotName}
              portal={meta.tint}
              slot={slotTint(ws, slot)}
              groupFrame={Grp.groupFrameOf(ws, meta.win ?? '', meta.id)}
              shown={shownTheme}
              categories={ws.categories}
              category={meta.category}
              categoryTint={categoryOf(ws, meta)?.tint}
              categoryOff={!!meta.category && !ruleOn(ws, tintRuleId(meta.category))}
              categoryPortals={meta.category ? categoryPortals(ws, meta.category) : 0}
              focusCategory={colorsCat}
              onCategory={(id) => dispatch({ type: 'panelCategory', id: meta.id, category: id, url: activeTab(meta).url })}
              onNewCategory={(name) => dispatch({ type: 'panelNewCategory', id: meta.id, name, catId: newId(), url: activeTab(meta).url })}
              onCategoryTint={(change) => meta.category && dispatch({ type: 'tintCategory', id: meta.category, change })}
              onCategoryIcon={(icon) => {
                const c = categoryOf(ws, meta);
                if (!c) return;
                dispatch({ type: 'iconCategory', id: c.id, icon });
                const shown = icon ?? categoryIcon({ name: c.name });
                sayLive(CATEGORY_TEXT.iconDone(c.name, CATEGORY_ICON_LABEL[shown] ?? shown));
              }}
              onPortal={(change) => dispatch({ type: 'tintPanel', id: meta.id, change })}
              onSlot={(change) => dispatch({ type: 'tintSlot', setup, area: slot.id, change })}
              now={snapColors(ws, meta.id, slotTint(ws, slot))}
              onRestore={(st) => {
                dispatch({ type: 'restoreColors', snap: st });
                dispatch({ type: 'tintSlot', setup, area: slot.id, change: { frame: st.slotTint?.frame ?? null, accent: st.slotTint?.accent ?? null } });
                sayLive(DIALOG_TEXT.resetDone);
              }}
              onReset={() => {
                dispatch({ type: 'tintPanel', id: meta.id, change: { frame: null, accent: null } });
                dispatch({ type: 'tintSlot', setup, area: slot.id, change: { frame: null, accent: null } });
                notify(TINT_TEXT.resetOneDone(meta.name));
              }}
              onClose={() => {
                setColorsFor(null);
                setColorsCat(false);
                // NF-03: Das Menü ist schon zu – Fokus zurück auf ⋮ dieses Portals
                window.setTimeout(() => document.querySelector<HTMLElement>(`[data-panel-id="${meta.id}"] .win__options > button`)?.focus(), 0);
              }}
              onTour={startColorsTour}
            >
              {tour === 'colors' && <Tour key="colors" tour="colors" auto={tourAuto} onClose={() => setTour(null)} onAutoOff={() => setAutoTours(false)} onAction={showRulesFromTour} />}
            </Colors>
          );
        })()}
      {jackpot && <SlotMachine ws={ws} here={win ?? ''} slots={view.slots} onCleanup={cleanupDuplicates} onMerge={mergeSlot} onClose={() => setJackpot(false)} />}
      {bmImport && (
        <ImportBookmarks
          ws={ws}
          fileName={bmImport.name}
          list={bmImport.list}
          onClose={() => setBmImport(null)}
          onTour={() => setTour('import')}
          onImport={(plan) => {
            dispatch({ type: 'importBookmarks', plan, from: bmImport.name });
            setBmImport(null);
            const cats = plan.newCategories.length;
            const loose = plan.fresh.filter((b) => !b.category).length;
            // F-180: viele Sources ohne Kategorie → gleich die Sortierhilfe anbieten
            const text = APP_TEXT.imported(plan.fresh.length, cats, loose);
            notify(text);
            sayLive(text);
            if (loose >= 5) window.setTimeout(() => setSortOpen(true), 0);
          }}
        >
          {tour === 'import' && (
            <Tour key="import-dialog" tour="import" auto={tourAuto} skip={importPre && tourAuto ? ['intro', 'export'] : undefined} onClose={() => setTour(null)} onAutoOff={() => setAutoTours(false)} onAction={(id) => id === 'sendToo' && startSendTour()} />
          )}
        </ImportBookmarks>
      )}
      {greetOn && !tour && (
        <Greeting
          profile={profileOf(ws)}
          greeting={greetText}
          last={greetLast}
          onContinue={continueLast}
          recent={() => {
            const r = loadRecent(!PROBE);
            const sources = recentSources(ws.bookmarks, r.urls, 5);
            return {
              lists: recentLists(radarOf(ws, baseView.slots, setup, windows.open), r.panels, GREET_TEXT.deskWhere),
              sources: sources.length ? sources : newestSources(ws.bookmarks, 5),
              sourcesNew: sources.length === 0,
              closed: closedOf(ws, win ?? ''),
            };
          }}
          onPortal={openRecentPortal}
          onSource={openRecentSource}
          onRestore={(id) => (closeGreeting(), restore(id))}
          onAllClosed={() => (closeGreeting(), setClosedOpen(true))}
          onProfile={() => {
            setGreetOn(false);
            setProfileOpen(true);
          }}
          onClose={closeGreeting}
          onNever={() => {
            closeGreeting();
            dispatch({ type: 'profile', change: { greet: false } });
            notify(GREET_TEXT.neverSaid, 8000, false, { label: GREET_TEXT.neverUndo, run: () => dispatch({ type: 'profile', change: { greet: true } }) });
          }}
          where={greetWhere}
          back={greetBack || undefined}
          onNote={(id) => (closeGreeting(), openNoteRef.current(id))}
          onInbox={() => (closeGreeting(), openInbox())}
        />
      )}
      {update.found && !asGuest() && <UpdateNotice onReload={() => window.location.reload()} onLater={update.later} />}
      {casesOpen && <CasesDialog ws={ws} dispatch={dispatch} say={sayLive} onClose={() => setCasesOpen(false)} call={caseCall} onCase={(id) => { setCasesOpen(false); pickCaseHere(id); }} />}
      {transferPick && (
        <TransferPick
          ws={ws}
          kind={transferPick.kind}
          anchor={transferPick.anchor}
          onClose={() => setTransferPick(null)}
          onGo={(sel) => {
            setTransferPick(null);
            if (transferPick.kind === 'send') void sendWithSel(sel);
            else saveWithSel(sel);
          }}
        />
      )}
      {pwOpen && <PasswordsDialog onClose={() => setPwOpen(false)} />}
      {detOpen && <MyDetailsDialog name={ws.profile?.name ?? ''} onClose={() => setDetOpen(false)} />}
      {syncOpen && (
        <SyncDialog
          ws={ws}
          dispatch={dispatch}
          onClose={() => setSyncOpen(false)}
          onSend={() => {
            setSyncOpen(false);
            sendWorkspace();
          }}
          say={(text) => notify(text)}
          onTour={() => setTour('sync')}
        >
          {tour === 'sync' && <Tour key="sync" tour="sync" auto={tourAuto} onClose={() => setTour(null)} onAutoOff={() => setAutoTours(false)} />}
        </SyncDialog>
      )}
      {profileOpen && <ProfileDialog profile={profileOf(ws)} onChange={(change) => dispatch({ type: 'profile', change })} onRestored={() => sayLive(DIALOG_TEXT.resetDone)} onClose={() => setProfileOpen(false)} />}
      {sortOpen && (
        <SortHelp
          ws={ws}
          onSort={(ids, name) => dispatch({ type: 'sortInto', ids, name })}
          onSortAll={() => dispatch({ type: 'sortAll' })}
          dispatch={dispatch}
          onClose={() => setSortOpen(false)}
        />
      )}
      {pickerOpen && <ColorPicker onClose={() => setPickerOpen(false)} />}
      {ruleOpen && <FocusRuleDialog rule={ruleOf(ws)} points={focus.points} onChange={(rule) => dispatch({ type: 'focusRule', rule })} onClose={() => setRuleOpen(false)} />}
      {closedOpen && (
        <ClosedDialog
          entries={closedOf(ws, win ?? '')}
          onRestore={(id) => {
            setClosedOpen(false);
            restore(id);
          }}
          onClose={() => setClosedOpen(false)}
        />
      )}
      {floatAt && floatFront && (
        <InspectFloat
          rect={floatAt}
          tabs={floats}
          front={floatFront.id}
          onFront={setInspFront}
          onCloseTab={closeInspect}
          onClose={() => {
            flushSync(() => floats.forEach((x) => dispatch({ type: 'devView', id: x.id, inspect: null })));
            inspectLeft(floatFront.id);
          }}
          onRect={setInspPrefs}
          say={sayLive}
        >
          {inspectNode(floatFront.id, 'float')}
        </InspectFloat>
      )}
      {zen.open && <ZenFloat state={zen} onState={setZen} focusReq={zenFocus} say={sayLive} menu={zenMenu(true)} />}
      {launcher.open && (
        <Launcher
          ws={ws}
          state={launcher}
          onState={setLauncher}
          onOpen={(b, how) => launch(b.url, b.title, how)}
          dispatch={dispatch}
          editReq={launcherEdit}
          onEditReq={launcherEdited}
          say={sayLive}
          focusReq={launcherFocus}
        />
      )}
      {helpAt && (
        <Help
          at={helpAt.at}
          gloss={helpAt.gloss}
          onClose={() => setHelpAt(null)}
          onRun={runHelp}
          onShowMe={(sel, term) => {
            setHelpAt(null);
            // erst nach dem Schließen des Dialogs einrahmen (Fokus springt sonst zurück zum Auslöser)
            window.setTimeout(() => setShowMe({ sel, term }), 60);
          }}
        />
      )}
      {showMe && <ShowMe selector={showMe.sel} term={showMe.term} onEnd={endShowMe} say={sayLive} />}
      <ParkingLot
        open={parkOpen}
        say={sayLive}
        onClose={() => setParkOpen(false)}
        onPark={(text) => {
          const id = newId();
          const by = ws.profile?.name || undefined;
          const r = In.captureToInbox(ws, text, { id, by });
          if (!r) return null;
          dispatch({ type: 'inboxCapture', text, note: id, by });
          const n = r.ws.notes?.find((x) => x.id === id);
          return { id, title: (n && noteTitleOf(n)) || NOTE_TEXT.untitled, count: In.inboxCount(r.ws) };
        }}
        onUndo={(id) => dispatch({ type: 'inboxDrop', note: id })}
        onInk={() => (setParkOpen(false), openInk())}
      />
      <InkDialog ws={ws} req={inkReq} dispatch={dispatch} say={sayLive} onClose={() => setInkReq(null)} />
      {fbAt && (
        <FeedbackQuick
          ws={ws}
          anchor={fbAt.anchor}
          place={fbAt.place}
          env={fbAt.env}
          kind={fbAt.kind}
          project={projectsMode ? shownProjectId() : undefined}
          askEase={fbAskEase(ws)}
          onSave={(v) => {
            const id = newId();
            // V293: gezeigte Stelle gehört zum Ort des Geschehens
            const { spot, ...rest } = v;
            dispatch({ type: 'fbAdd', id, v: { ...rest, place: { ...fbAt.place, ...(spot ? { spot } : {}) }, env: fbAt.env }, at: new Date().toISOString() });
            return id;
          }}
          onUndo={(id) => dispatch({ type: 'fbRemove', id })}
          onEase={(id, n) => dispatch({ type: 'fbEdit', id, patch: { ease: n } })}
          onNeverAsk={() => dispatch({ type: 'fbAskEase', on: false })}
          onElaborate={(id) => (setFbAt(null), setFbCard(id))}
          onAll={() => (setFbAt(null), openFeedbackCockpit())}
          onClose={() => setFbAt(null)}
        />
      )}
      {fbCard && <FeedbackCard ws={ws} dispatch={dispatch} id={fbCard} onOpen={setFbCard} onClose={() => setFbCard(null)} />}
      {slotAsk && (() => {
        const slot = view.slots.find((s) => s.id === slotAsk.area);
        if (!slot) return null;
        const { area, panel, fresh } = slotAsk;
        return (
          <SlotAsk
            key={area}
            ws={ws}
            setup={setup}
            area={area}
            slotName={slotName(slot)}
            anchor={slotAskAt}
            deskName={(w) => windowName(ws, w)}
            onNew={() => { closeSlotAsk(true); if (fresh === undefined) addPanel(area); else if (fresh) offerColors(fresh, panel); }}
            onPick={(id) => { setSlotAsk(null); placeSetAt(id, { win, area }, fresh === undefined ? undefined : panel); }}
            onCreate={(name) => {
              const id = newId(); setSlotAsk(null);
              dispatch({ type: 'portalSetNew', setup, id, name, spot: { win, area }, drop: fresh === undefined ? undefined : panel });
              setSetCall(id); notify(SLOT_ASK_TEXT.made(name), 2000);
            }}
            onClose={closeSlotAsk}
          />
        );
      })()}
      {overview && (
        <Overview
          ws={wsShown}
          slots={view.slots}
          setup={setup}
          focus={focus}
          activeId={currentPanel()}
          top={overviewTop}
          toggleRef={meterRef}
          info={`${view.slots.length}/${view.spec.capacity} Slots belegt${stacked > 0 ? ` · ${stacked} im Stack` : ''} · ${screenClass(cls).label}, ${orientation === 'landscape' ? 'quer' : 'hoch'}`}
          win={win}
          open={windows.open}
          onShow={showPanel}
          onNamedPortal={callPortal}
          setTargets={(id) => PP.setTargets(ws, setup, id)}
          whereOf={(id) => { const w = planOpen(ws, id, win).live[0]; return w && (w.win ?? '') !== win ? windowName(ws, w.win ?? '') : null; }}
          onPlaceSet={(id, t) => placeSetAt(id, t)}
          onCase={pickCaseHere}
          caseCall={caseCall}
          onFetch={(id) => fetchHere([id])}
          onFetchAll={(from) => fetchHere(ws.panels.filter((x) => (x.win ?? '') === from).map((x) => x.id))}
          onOpenWindow={(target) => {
            if (!openAppWindow(target)) notify(POPUP_BLOCKED);
          }}
          onShowDesk={(target) => {
            setOverview(false);
            switchDesk(target);
          }}
          onCollect={collectHere}
          onDistribute={distributeDesks}
          onClose={(id) => closePortal(id)}
          onRename={(id, name) => dispatch({ type: 'rename', id, name })}
          onExportSlot={saveSlotFile}
          onLoadSlot={loadSlotText}
          moveTargets={targetsFor}
          onMove={moveTo}
          onNewWindow={(id, whole) => toWindow(id, null, whole)}
          min={min}
          onLayout={(w, tree) => {
            // F-153: Anordnung auch für ein anderes Fenster (dessen zuletzt gesehene Einstellung).
            const s = w === win ? setup : setupOfWindow(ws, w);
            if (w === win) return layoutTo(tree);
            if (s) dispatch({ type: 'setLayout', setup: s, tree });
            return !!s;
          }}
          onDismiss={() => {
            setOverview(false);
            setOverviewRules(false);
            setOverviewLayouts(false);
            setOverviewTasks(false);
            setOverviewNotes(false);
            setOverviewFocus(false);
            setOverviewFeedback(false);
            setOverviewDecision(null);
            setLayoutUndo(null);
            setResetUndo(null);
          }}
          onTour={startCockpitTour}
          onFeedbackTour={(auto) => {
            if (!auto) return setTour('feedback');
            if (!PROBE) setTour((x) => x ?? 'feedback', true);
          }}
          onJackpot={() => {
            setOverview(false);
            setOverviewRules(false);
            setJackpot(true);
          }}
          keepOpen={tour === 'cockpit' || tour === 'feedback'}
          dispatch={dispatchShown}
          shown={shownTheme}
          startRules={overviewRules}
          layoutOps={layoutOps}
          onNotesApplied={notesOff ? undefined : () => { if (!notesModeRef.current) setDeskMode('notes'); }}
          onTasksApplied={phone ? undefined : () => { if (!tasksModeRef.current) setDeskMode('tasks'); }}
          startLayouts={overviewLayouts}
          startNotes={overviewNotes}
          startTasks={overviewTasks}
          tasks={notesOff ? undefined : { onOpen: openSheet, onOpenTask: openTask, onNew: (k) => newNoteHere(k, undefined, false) }}
          startFeedback={overviewFeedback}
          startDecisions={overviewDecision !== null}
          openDecision={overviewDecision || null}
          openPerson={overviewPerson?.id ?? null}
          openPersonAt={overviewPerson?.at}
          startFocus={overviewFocus}
          startNamed={overviewNamed}
          onNotesNew={notesOff ? undefined : (kind) => (kind === 'pad' ? newPad(false) : kind === 'decision' ? newDecisionHere() : newNoteHere(kind, undefined, false))}
          onShowPad={notesOff ? undefined : showPad}
          onPadToDesk={notesOff ? undefined : padToDesk}
          onPadSpot={notesOff ? undefined : padSpotAt}
          onLoadPad={notesOff ? undefined : loadPadText}
          opacity={{ pads: display.padOpacity, dock: display.dockOpacity, setPads: setPadOpacity, setDock: setDockOpacity }}
        />
      )}
      {/* F-142: schnelle Tooltips */}
      <Tooltips />
      {/* F-155: Größen-Modus – Hilfe und Ansage */}
      {sizeMode && (
        <div className="sizebar" role="region" aria-label={APP_TEXT.sizeRegion}>
          <strong title={TERMS.adjust}>{APP_TEXT.sizeTitle}</strong>
          <span className="sizebar__keys">
            {APP_TEXT.sizeKeys}
          </span>
          <span className="sizebar__said" role="status">
            {sizeSaid}
          </span>
          <button type="button" onClick={() => setSizeMode(false)} aria-label={APP_TEXT.sizeEnd} title={APP_TEXT.sizeDone}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {/* F-23: Ansage für Tab-/Portal-Wechsel per Kürzel */}
      <span className="sr-only" role="status" aria-live="polite">
        {cycleSaid}
      </span>
      {flash && !swapFrom && (
        <div
          ref={toastRef}
          className={`toast${flashAt?.text === flash ? ' toast--at' : ''}`}
          style={flashAt?.text === flash ? { top: flashAt.top, left: flashAt.left } : undefined}
          role="status"
          // F-196: Maus oder Fokus darauf hält den Hinweis an; Verlassen startet die Zeit neu
          onPointerEnter={() => window.clearTimeout(flashTimer.current.id)}
          onPointerLeave={(e) => !e.currentTarget.contains(document.activeElement) && flashTimer.current.text === flash && flashRun(flash, flashTimer.current.ms)}
          onFocus={() => window.clearTimeout(flashTimer.current.id)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && !e.currentTarget.matches(':hover') && flashTimer.current.text === flash && flashRun(flash, flashTimer.current.ms)}
        >
          <span>{flash}</span>
          {undoFor === flash && (
            <button
              type="button"
              className="toast__undo"
              onClick={() => {
                setFlash(null);
                restore();
              }}
              title={APP_TEXT.restore}
            >
              {FIXED_TEXT.restore}
            </button>
          )}
          {flashAction?.text === flash &&
            flashAction.actions.map((a) => (
              <button
                key={a.label}
                type="button"
                className="toast__undo"
                onClick={() => {
                  setFlash(null);
                  a.run();
                }}
              >
                {a.label}
              </button>
            ))}
          <button type="button" onClick={() => setFlash(null)} aria-label={APP_TEXT.hintClose} title={APP_TEXT.close}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
      {/* V191 (F-250, L2): „Alle Aufgaben“ schmal oben, darunter die Kacheln – die Übersicht steht im Cockpit „Aufgaben“ */}
      {tasksMode && (tilePads.length > 0 || !!taskStage) && (
        <TaskDesk ws={wsShown} dispatch={dispatch} onCheck={checkDueTask} onUncheck={uncheckDueTask} onPostpone={postponeDueTask} onCheckMany={checkDueTasks} onPostponeMany={postponeDueTasks} onUncheckMany={uncheckDueTasks} onPatchMany={patchDueTasks} strip onOpen={openSheet} onOpenTask={openTask} onNew={newTaskSheet} onOverview={openTasksCockpit} stage={{ name: taskStage ? TS.stageName(ws, taskStage) : undefined, onOpen: (at) => setStagePick({ back: at }) }} />
      )}
      {/* V202 (M9): Heimat-Desk der Stage „auf allen Desks“ hat ein eigenes Fenster – hier nur die Leiste */}
      {guestApart && guestRaw && guestMeta && (
        <div className="guestbar" role="note" title={STAGE_TEXT.barHint}>
          <Icon name="spotlight" size={14} />
          <span>{STAGE_TEXT.bar(guestMeta.name, windowName(ws, guestRaw.home))}</span>
          <button type="button" onClick={() => switchDesk(guestRaw.home)}>
            {STAGE_TEXT.toHome}
          </button>
          <button type="button" title={STAGE_TEXT.fetchHint(windowName(ws, guestRaw.home))} onClick={(e) => fetchGuestStage(e.currentTarget)}>
            {STAGE_TEXT.fetch}
          </button>
        </div>
      )}
      <div className="deskrow">
        {/* V202 (F-207 Stufe 2, Option C): Gast-Stage auf einem freigehaltenen Platz an derselben Seite wie im Heimat-Desk */}
        <div
          className={`guestwrap${guest ? ` guestwrap--${guest.share.side}` : ''}`}
          style={guest ? ({ '--gf': guest.share.f, '--dockw': `${guest.share.side === 'left' || guest.share.side === 'right' ? dockKeep : 0}px` } as CSSProperties) : undefined}
        >
        {guest && (
          <section className="gueststage" aria-label={STAGE_TEXT.region(guest.meta.name, guest.homeName)}>
            <div className="tile gueststage__tile">{frame(guest.meta)}</div>
            <GuestEdge
              side={guest.share.side}
              f={guest.share.f}
              onShare={(f, say) => {
                dispatch({ type: 'stageEdit', desk: guest.home, patch: { share: St.nudgeShare(guest.share, f - guest.share.f) } });
                // Meldung am Ort: an der Kante
                if (say) notify(STAGE_TEXT.edgeSay(Math.round(St.nudgeShare(guest.share, f - guest.share.f).f * 100)), undefined, false, undefined, document.querySelector<HTMLElement>('.gueststage__edge'));
              }}
            />
          </section>
        )}
        <main className={`area${notesMode ? ' is-notes' : ''}${projectsMode ? ' is-projects' : ''}${tasksMode ? ' is-tasks' : ''}${gliding ? ' is-gliding' : ''}`} ref={areaRef} onWheel={scrollOn ? onDeskWheel : undefined}>
          {/* V192 (F-250 L6): Main Stage vor dem verdeckten Source Desk – gleiche Portal-Id, Fokus findet zuerst diese */}
          {taskStage && !fullOn && (noteViewRects ?? noteRects).get(TS.STAGE_LEAF) && (
            <TaskStageView
              ws={ws}
              stage={taskStage}
              dispatch={dispatch}
              style={stageBox((noteViewRects ?? noteRects).get(TS.STAGE_LEAF)!)}
              portal={(id) => {
                const meta = ws.panels.find((x) => x.id === id);
                return meta ? frame(meta) : null;
              }}
              onChange={(at) => setStagePick({ back: at })}
              onOff={(at) => putOnStage(null, at)}
              onSwap={(dir) => noteSwap(TS.STAGE_LEAF, dir)}
              onEdge={(dir) => noteEdge(TS.STAGE_LEAF, dir)}
            />
          )}
          {content}
          {tasksMode && tilePads.length === 0 && !taskStage && (
            <div className="tasklayer">
              <TaskDesk ws={wsShown} dispatch={dispatch} onCheck={checkDueTask} onUncheck={uncheckDueTask} onPostpone={postponeDueTask} onCheckMany={checkDueTasks} onPostponeMany={postponeDueTasks} onUncheckMany={uncheckDueTasks} onPatchMany={patchDueTasks} onOpen={openSheet} onOpenTask={openTask} onNew={newTaskSheet} stage={{ onOpen: (at) => setStagePick({ back: at }) }} />
            </div>
          )}
          {stagePick && (
            <StagePick
              ws={ws}
              desk={win}
              current={taskStage}
              onClose={() => {
                const back = stagePick.back;
                setStagePick(null);
                window.setTimeout(() => back?.isConnected && back.focus(), 0);
              }}
              onPick={(c) => {
                const back = stagePick.back;
                setStagePick(null);
                putOnStage({ kind: c.kind, id: c.id }, back);
              }}
            />
          )}
          {projectsMode && (
            <div className="projlayer">
              <ProjectCockpit ws={wsShown} dispatch={dispatchShown} say={sayLive} desk={{ win, shown: deskShown, onShow: showProject, onOwn: addOwnDesk, onCase: pickCaseHere, onCaseEdit: editCaseInCockpit }} />
            </div>
          )}
          {padLayer()}
          {offPadsHere && (
            // V265 (FS3): Desk zeigt im Feierabend keine Pads mehr – sagen warum, zurück zur Arbeit am Ort
            <div className="aw-deskhint" role="group" aria-label={awOff ? AFTER_WORK_TEXT.hidden : AFTER_WORK_TEXT.privHidden}>
              <Icon name="hide" size={24} />
              <span className="win__paused-title">{awOff ? AFTER_WORK_TEXT.hidden : AFTER_WORK_TEXT.privHidden}</span>
              <span className="win__paused-host">{(awOff ? AFTER_WORK_TEXT.padsHidden : AFTER_WORK_TEXT.privPads)(offPadsHere.count, offPadsHere.space)}</span>
              <span className="win__hidden-btns">
                <button type="button" className="help__run" onClick={(e) => awSwitch(!awOff, false, e.currentTarget)}>{awOff ? AFTER_WORK_TEXT.backToWork : AFTER_WORK_TEXT.toOff}</button>
                {notesMode && (
                  <button type="button" className="help__run" title={AFTER_WORK_TEXT.newPadHint} onClick={() => dispatch({ type: 'padNew', desk: win, id: newId(), sheet: newId(), place: padHome() })}>
                    {AFTER_WORK_TEXT.newPad}
                  </button>
                )}
                {tasksMode && (
                  // V267: im Task Desk entsteht eine To-do-Liste als eigenes Pad (ohne Space, bleibt sichtbar)
                  <button type="button" className="help__run" title={AFTER_WORK_TEXT.newTodoHint} onClick={() => newNoteHere('todo')}>
                    {AFTER_WORK_TEXT.newTodo}
                  </button>
                )}
              </span>
            </div>
          )}
          {workPad && <WorkPad ws={wsShown} dispatch={dispatchShown} say={sayLive} at={workPad} onClose={() => setWorkPad(null)} />}
          {taskCard && viewById(ws, taskCard.sheet) && (
            <CardWindow
              key={taskCard.note}
              ws={wsShown}
              dispatch={dispatchShown}
              noteId={taskCard.note}
              sheetId={taskCard.sheet}
              where={viewById(ws, taskCard.sheet)!.name}
              say={sayLive}
              onClose={() => {
                const back = taskCardBack.current;
                setTaskCard(null);
                window.setTimeout(() => back?.isConnected && back.focus({ preventScroll: true }), 0);
              }}
            />
          )}
          {docOpen && Dc.docById(ws, docOpen) && (
            <DocDialog
              doc={Dc.docById(ws, docOpen)!}
              startEditing={docFresh === docOpen}
              onClose={closeDocDialog}
              onRemove={() => removeDoc(Dc.docById(ws, docOpen)!)}
              dispatch={dispatch}
              by={ws.profile?.name || undefined}
              onStage={tasksMode ? () => putOnStage({ kind: 'doc', id: docOpen }) : undefined}
              extra={<SpaceMenu ws={ws} kind="doc" id={docOpen} what={Dc.docById(ws, docOpen)!.name} dispatch={dispatch} say={sayLive} />}
            />
          )}
          <input
            ref={docInput}
            type="file"
            multiple
            hidden
            accept=".docx,.docm,.xlsx,.xlsm,.pdf,.png,.jpg,.jpeg,.gif,.webp,.svg,.heic,.txt,.csv,.md,.json,.doc,.xls,.ppt,.pptx,.pages,.numbers,.key,*/*"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = '';
              if (files.length) void takeDocs(files);
            }}
          />
          {planPrev && (
            <div
              className="planprev"
              aria-hidden="true"
              style={{ left: GAP + planPrev.rect.x * iw, top: GAP + planPrev.rect.y * ih, width: Math.max(0, planPrev.rect.w * iw - GAP), height: Math.max(0, planPrev.rect.h * ih - GAP) }}
            >
              <span className="planprev__label">{planPrev.label}</span>
            </div>
          )}
          {tileMode && noteDrag?.target && noteDrag.zone && (
            <div className="notedrop" aria-hidden="true" style={noteDrag.target === T.AREA ? { inset: 0 } : px(noteRects.get(noteDrag.target) ?? FULL)}>
              <div className={`drop drop--${noteDrag.zone} ${noteDrag.target === T.AREA ? 'drop--dock' : zoneClass(noteDrag.zone)}`}>
                <span>{dropLabel(noteDrag.target, noteDrag.zone)}</span>
              </div>
            </div>
          )}
          {tearDrag?.rect && tearDrag.drop && (
            <div className="notedrop teardrop" aria-hidden="true" style={tearDrag.rect}>
              <div className={`drop drop--center ${tearDrag.drop.kind === 'into' ? 'drop--swap' : 'drop--dock'}`}>
                <span>{tearDrag.label}</span>
              </div>
            </div>
          )}
          {tearDrag && (
            <div className="ghost" aria-hidden="true" style={{ left: tearDrag.x + 12, top: tearDrag.y + 12 }}>
              {tearDrag.name}
              {/* V164: Ziel steht schon in der Vorschau – im Ghost nur, wenn es keine Vorschau gibt */}
              {tearDrag.label && !(tearDrag.rect && tearDrag.drop) ? ` → ${tearDrag.label}` : ''}
            </div>
          )}
          {tileMode && noteDrag && (
            <div className="ghost" aria-hidden="true" style={{ left: noteDrag.x + 12, top: noteDrag.y + 12 }}>
              {noteName(noteDrag.id)}
              {noteDrag.target && noteDrag.zone ? ` → ${ghostLabel(noteDrag.target, noteDrag.zone, noteName(noteDrag.target))}` : ''}
            </div>
          )}
          {padGone && (
            <div className="padgone" role="status" style={{ left: GAP + (padGone.rect.x + padGone.rect.w / 2) * iw, top: GAP + (padGone.rect.y + padGone.rect.h / 2) * ih }}>
              <span>{NOTES_TREE_TEXT.closed}</span>
              <button type="button" onClick={undoPadGone}>
                {NOTES_TREE_TEXT.undo}
              </button>
            </div>
          )}
        </main>
        </div>
        {dockEl}
        {!notesMode && !tasksMode && !projectsMode && (
          <PortalDock list={shownView.dock} onClose={closePortal} onOpen={openDocked} scroll={scrollOn ? { back: atX > 0.001, on: atX < room.max - 0.001, step: (dir) => scrollTo(stepX(atX, dir, room)), shown: rightTiles.filter((r) => r.seen === 'all').map((r) => r.meta.id) } : undefined} />
        )}
      </div>
      {ask && (
        <div className="notice" role="alertdialog" aria-modal="true" aria-labelledby="ask-text" onClick={() => closeAsk()} onKeyDown={(e) => e.key === 'Escape' && closeAsk()}>
          <div className="notice__box" onClick={(e) => e.stopPropagation()}>
            <p id="ask-text">{ask.text}</p>
            <div className="notice__btns">
              <button type="button" autoFocus onClick={() => closeAsk(ask.run)}>
                {ask.yes}
              </button>
              <button type="button" onClick={() => closeAsk()}>
                {DESK_LAYOUT_TEXT.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
      {notice && (
        <div className="notice" role="alertdialog" aria-modal="true" onClick={() => setNotice(null)}>
          <div className="notice__box" onClick={(e) => e.stopPropagation()}>
            <p>{notice}</p>
            <button type="button" autoFocus onClick={() => setNotice(null)}>
              {FIXED_TEXT.understood}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * F-160 Stufe 2: Hülle um den Desk. Sie hält die Arbeitsfläche und den Desk, den dieses
 * Browserfenster zeigt. Ein Wechsel baut den Desk ohne Neuladen frisch auf (Adresse per
 * replaceState); gibt das Fenster seinen Desk beim Sammeln ab, zeigt es nur noch einen Hinweis.
 */
/** F-196: kurze Hinweise (Kategorie-Frage, Portal/Tab geschlossen) – Wunsch Enrico: erst 3, dann 2 Sekunden. */
const HINT_SHORT = 2000;


/** Rad „Arbeitsweise dieses Desks“ (Kopfzeile und Menü gleich, NF-08) – Reihenfolge in `DESK_MODE_ORDER` */
const DESK_MODE_ICONS = { desk: 'desk', notes: 'note', tasks: 'todo', projects: 'project' } as const;
const DESK_MODE_OPTIONS = DESK_MODE_ORDER.map((m) => ({ id: m, name: DESK_MODE_TEXT[m], icon: DESK_MODE_ICONS[m], hint: DESK_MODE_TEXT[`${m}Hint`] }));

/**
 * V311 (Prüfpunkt 4, Enrico 13:29 „es passiert weiterhin nichts“): Nur ein **sichtbares** modales Fenster sperrt
 * Tastenkürzel wie Alt/⌥+N. Ein verstecktes (z. B. ein Kartenfenster eines anderen Desks, das im Baum bleibt) sperrt nicht mehr.
 */
function shownModal(): boolean {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"], dialog:modal'))) {
    if (el.matches('dialog:modal')) return true;
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    return true;
  }
  return false;
}

export default function App(props: { sent?: string }) {
  const [ws, dispatch, undoLayout] = useWorkspace();
  useGistSync(ws, dispatch);
  // F-215 (V79, T8): Töne ohne Notiz endgültig entfernen – einmal nach dem Start, wenn der Abgleich durch ist
  const wsNow = useRef(ws);
  wsNow.current = ws;
  useEffect(() => {
    // V157: nie in der Testbelegung (?test=voll/slot) oder eingebettet – deren Arbeitsfläche kennt die echten
    // Medien nicht, der Gerätespeicher ist aber derselbe; sonst würden echte Bilder, Töne und Tinte gelöscht.
    if (!mayStore()) return;
    const t = window.setTimeout(() => (void sweepClips(audioRefs(wsNow.current)), void sweepPics(imageRefs(wsNow.current)), void sweepInk(inkRefs(wsNow.current))), 30000);
    return () => window.clearTimeout(t);
  }, []);
  // F-231 K10a (V129): Lauf einer Regel-Kette, den kein Board am Ort gemeldet hat (z. B. Zustand in einer Notiz geändert)
  useEffect(() => {
    const r = runOf(ws);
    if (!r || isClaimed(r)) return;
    flash({ text: [KIT_TEXT.ran(r.names, r.cards, !!r.cut, r.made, r.late), ...r.texts].join(' '), ms: 6000, action: { label: KIT_TEXT.undo, run: () => dispatch({ type: 'exchange', ws: r.before }) } });
  }, [ws, dispatch]);
  // F-235 (V136): Online-Demo – Live-Projekt E-Sources von selbst anlegen bzw. auf den Stand dieser Fassung bringen
  // V343: höchstens einmal je Tab – ein zweiter Tab mit einer anderen Fassung darf keine Schleife auslösen
  const liveDone = useRef(false);
  useEffect(() => {
    if (liveDone.current || !liveLocked() || !liveStale(ws)) return;
    liveDone.current = true;
    dispatch({ type: 'liveProject', at: Date.now() });
  }, [ws, dispatch]);
  // F-218 A1 (V92): Dauer der Meldungen am Ort für alle Bauteile
  setNoticeMs(noticeMs(ws));
  // V116 (K7): Arbeitskalender (Feiertage, freie Tage) für alle Terminrechnungen
  setCalendar(ws.calendar);
  // F-220 (V116): Anheften und Belegung der Umschalt-Räder für alle Räder
  useLayoutEffect(() => setWheelSource(ws.wheels, (wheel, prefs) => dispatch({ type: 'wheelPrefs', wheel, prefs })), [ws.wheels, dispatch]);
  // F-218 W3/W4 (V92) / F-231 K10a (V129): Regeln „regelmäßig“ (z. B. altes Erledigtes archivieren, Fälliges dringend) –
  // 30 s nach dem Start (Abgleich durch), dann stündlich; Meldung mit „Rückgängig“ für die ganze Kette
  // V131 (K10c): Zeitplan- und Fälligkeits-Regeln alle 5 Minuten; beim ersten Lauf werden verpasste Termine nachgeholt
  useEffect(() => {
    const run = (checks: boolean, timed: boolean) => {
      const w = wsNow.current;
      const now = Date.now();
      // Meldung mit „Rückgängig“ kommt über den Bericht des Laufs (Effekt oben); ohne Bericht nur der Stand der Uhr-Regeln
      if (runCheck(w, now, { checks, timed }).ws !== w) dispatch({ type: 'ruleSweep', now, checks, timed });
    };
    const first = window.setTimeout(() => run(true, true), 30000);
    const every = window.setInterval(() => run(true, false), 3600000);
    const timed = window.setInterval(() => run(false, true), 300000);
    return () => (window.clearTimeout(first), window.clearInterval(every), window.clearInterval(timed));
  }, [dispatch]);
  const [desk, setDesk] = useState<{ win: string; switched: boolean; said: string; focus?: string }>(() => ({ win: winFromSearch(window.location.search), switched: false, said: '' }));
  const [parked, setParked] = useState(false);
  const onSwitch = useCallback((target: string, said = '', focus?: string) => {
    window.history.replaceState(window.history.state, '', windowUrl(window.location.href, target));
    setDesk({ win: target, switched: true, said, focus });
  }, []);
  const onPark = useCallback(() => setParked(true), []);
  if (parked) return <Parked name={windowName(ws, desk.win)} onBack={() => setParked(false)} />;
  if (desk.win && deskAway(ws) && deskGone(ws, desk.win)) return <DeviceAway ws={ws} dispatch={dispatch} say={() => undefined} />;
  return <DeskApp key={`${ws.deskOwner ?? ''}|${desk.win}`} ws={ws} dispatch={dispatch} undoLayout={undoLayout} win={desk.win} switched={desk.switched} said={desk.said} focus={desk.focus} onSwitch={onSwitch} onPark={onPark} sent={desk.switched ? undefined : props.sent} />;
}

/** F-160: Dieses Fenster hat seinen Desk an ein anderes Fenster abgegeben (Fenster ließ sich nicht selbst schließen). */
function Parked(props: { name: string; onBack: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${props.name} gesammelt – E-Sources`;
    ref.current?.focus();
  }, [props.name]);
  return (
    <main className="parked" aria-labelledby="parked-title">
      <h1 id="parked-title" ref={ref} tabIndex={-1}>
        {APP_TEXT.parked(props.name)}
      </h1>
      <p>{TERMS.parked}</p>
      <div className="parked__actions">
        <button type="button" onClick={() => window.close()} title={APP_TEXT.closeWindowHint}>
          {APP_TEXT.closeWindow}
        </button>
        <button type="button" onClick={props.onBack}>
          {APP_TEXT.showHere}
        </button>
      </div>
    </main>
  );
}
