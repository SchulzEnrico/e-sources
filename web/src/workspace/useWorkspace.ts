import { type DeskDropUndo, dockAt, dropOnDesk, undoDeskDrop } from './deskDrag';
import { keepLinks, setLinkTo } from './linkTo';
import type { DragWhat } from './deskDragTypes';
import { type PadDrop, type PadDropUndo, type PadSpotAt, dropPad, placePad, undoPadDrop } from './padDrag';
import { type TabAt, type TabDropUndo, type TabRef, dropTab, undoTabDrop } from './tabDrag';
import { resolveAlt, stampChanges } from './merge';
import * as TMR from './timers';
import * as DLook from './docLook';
import * as AW from './afterWork';
import * as G from './groups';
import type { StageShare, TimerRule } from './types';
import * as Lv from './liveProject';
import { setFit, setZoom } from './zoom';
import { type ColorsSnap, type DesignSnap, restoreColors, restoreDesign } from './reset';
import { setPause, setPauseShown, setSourcesKeep, toggleKeep, toggleKeepTab } from './pause';
import { setEngine } from './websearch';
import { openInNewSlot } from './send';
import * as DD from './deviceDesks';
import { readFaced } from './deviceMerge';
import { deviceKindName, shellDevice } from './deviceNames';
import * as SS from './portalSets';
import { joinTwins, spreadNames } from './setNames';
import * as PP from './portalPlace';
import { type CaseCall, callCase, setCaseSet } from './caseSets';
import { caseIdOf, isCaseDesk } from './caseDeskId';
import { sheetsFollow } from './caseNames';
import { type CaseGone, caseGone, noteCaseGone, reopenCase } from './caseReopen';
import * as Co from './caseOpen';
import { deskOver } from './deskScroll';
import { setCaseMeets, setCaseWhen } from './caseTime';
import type { CasePlan, CaseWhen } from './types';
import { useEffect, useReducer, useRef } from 'react';
import * as LU from './layoutUndo';
import type { Lines, Orientation, ScreenClassId, ScreenSetup } from './screen';
import { WORKSPACE_KEY, fromOldWriter, keepNewTabFields, loadWorkspace, mayStore, newerStored, noteKnown, parseWorkspace, saveWorkspace, writerRev } from './storage';
import * as PL from './pruefliste';
import { PROBE } from './probe';
import { type Profile, setProfile } from './profile';
import * as Win from './windows';
import * as Mv from './move';
import type { Min, Node, Zone } from './tree';
import type { Arrangement, Bookmark, DevView, NoteAttachment, Workspace } from './types';
import * as B from './bookmarks';
import * as W from './workspace';
import * as C from './closed';
import * as DL from './deskLayouts';
import { mergeSlotTabs } from './jackpot';
import * as F from './focus';
import * as IP from './inspectPlace';
import type { FocusRule } from './focus';
import { followMainLook, type Look, setDeskLook } from './look';
import { clearDeskTints, restoreTints, setPanelTint, setSlotTint, type TintKind, type TintSnapshot } from './tint';
import { type ImportPlan, applyImport } from './browserBookmarks';
import { setSortRename, sortAll, sortInto } from './sortHelp';
import { setCategoryIcon, setCategoryTint, setPanelCategory, setPanelNewCategory } from './category';
import { type CaseWish, linkCase, makeProjectCase, undoProjectCase } from './projectCase';
import * as Cs from './cases';
import * as NS from './noteSources';
import * as RCH from './research';
import * as NK from './noteTasks';
import * as No from './notes';
import * as Ink from './ink';
import * as Pd from './pads';
import * as ES from './emptySheet';
import * as Sr from './stars';
import * as NT from './noteTree';
import * as TS from './taskStage';
import * as NL from './notesLayouts';
import { type FileLayout, addLoadedLayout, unloadLayout } from './notesLayoutFile';
import { type PadFile, type PadLoadAt, loadPad, unloadPad } from './padFile';
import { type SlotUndo, unloadSlot } from './slotFile';
import { type DeskLayoutUndo, unloadDeskLayout } from './deskLayoutFile';
import * as RS from './ruleSet';
import * as RK from './ruleKit';
import * as RR from './ruleRun';
import * as RT from './ruleTime';
import type { BoardTemplate, ColState, FocusView, NoteState, NoteView, NoteViewKind, PadPlace, Person, Project, ProjectBaseline, SourceLink, SourceSpot } from './types';
import * as Bl from './baseline';
import * as Wo from './wheelOrder';
import * as Dp from './deskProject';
import * as Cal from './calendar';
import * as BT from './boardTemplates';
import * as Tg from './tags';
import * as Cv from './covers';
import * as CFd from './cardFields';
import * as Cm from './comments';
import * as KM from './kanbanMore';
import * as Mi from './mirrors';
import * as CL from './columnLook';
import * as Sh from './sheets';
import * as TD from './taskDesk';
import * as NB from './noteBulk';
import * as DB from './docBulk';
import * as Pk from './projectKanban';
import * as Ps from './persons';
import * as Db from './dayBoards';
import * as Pn from './plan';
import * as Mb from './mailbox';
import * as Sp from './sprints';
import * as Se from './scrumEvents';
import * as Pj from './projects';
import * as Psp from './psp';
import * as Sc from './schedule';
import * as Gt from './gantt';
import * as Fb from './feedback';
import * as Crm from './crm';
import * as Dc from './decisions';
import * as Pr from './prepare';
/** V108 (F-222 E2): Namen für vorbereitete Entscheidungen – als Listen, damit die Aktion nur Daten trägt. */
export type PrepareNames = { criterion: string[]; option: string[]; changeCriteria: string[]; changeOptions: string[] };
const prepareTexts = (n: PrepareNames): Pr.PrepareTexts => ({
  criterion: (i) => n.criterion[i - 1] ?? `${i}`,
  option: (i) => n.option[i - 1] ?? `${i}`,
  changeCriteria: n.changeCriteria,
  changeOptions: n.changeOptions,
});
import * as Rk from './risks';
import * as Ol from './outline';
import * as Fk from './formKit';
import * as In from './inbox';
import * as Sm from './samples';
import * as SRf from './sampleRefresh';
import * as Gp from './gpm';
import * as Wt from './watch';
import * as FL from './focusLoad';
import * as St from './stage';
import * as SF from './stageFetch';
import { type RuleUndo, deleteRule, restoreRule, setRuleOn, setSiteCategory } from './rules';
import * as FT from './focusTimer';
import * as TSh from './timeSheet';
import * as Dcs from './docs';
import * as PCopy from './projectCopy';
import * as PRun from './projectCopyRun';

type S = { setup: ScreenSetup };

export type Action =
  | ({ type: 'add'; area?: string; id?: string } & S)
  /** F-134: neue Area als Spalte rechts oder Zeile unten. */
  | ({ type: 'addArea'; side: 'left' | 'right' | 'top' | 'bottom'; near?: string; /** A454: diese Seite gleich im neuen Slot öffnen */ url?: string } & S)
  /** F-24: mit `setup` wird das Portal unter „Zuletzt geschlossen“ gemerkt. */
  | { type: 'remove'; id: string; setup?: ScreenSetup }
  /** F-170 Stufe 2: Slot zusammenlegen – weitere Seiten als Tabs ins bleibende Portal, die anderen schließen (→ Zuletzt geschlossen). */
  | { type: 'mergeSlot'; keep: string; others: string[]; setup: ScreenSetup }
  | { type: 'restore'; setup: ScreenSetup; entry?: string }
  /** F-29 Rest: Grenzen der Fokusanzeige; null = Voreinstellung. */
  | { type: 'focusRule'; rule: Partial<FocusRule> | null }
  | { type: 'profile'; change: Partial<Profile> }
  | { type: 'rename'; id: string; name: string }
  /** F-36: Lesezeichen aus einer Browser-Datei in die Library übernehmen. */
  | { type: 'importBookmarks'; plan: ImportPlan; from?: string }
  /** F-180: Sortierhilfe – Sources in eine Kategorie (per Name, wird bei Bedarf angelegt) bzw. alle Vorschläge. */
  | { type: 'sortInto'; ids: string[]; name: string }
  | { type: 'sortAll' }
  /** V224: eigener Name für eine eingebaute Vorschlags-Kategorie (undefined = eingebauter, '' = nie vorschlagen) */
  | { type: 'sortRename'; builtin: string; name: string | undefined }
  | { type: 'setUrl'; id: string; url: string }
  | { type: 'history'; id: string; step: number }
  | { type: 'home'; id: string }
  | { type: 'setHome'; id: string }
  /** F-43: Domain als einbettbar oder gesperrt merken. */
  | { type: 'embed'; url: string; ok: boolean }
  | { type: 'embedLearn'; url: string }
  | { type: 'addTab'; id: string; url?: string }
  | { type: 'closeTab'; id: string; tab: string }
  | { type: 'selectTab'; id: string; tab: string }
  | { type: 'moveTab'; id: string; tab: string; to: number }
  | ({ type: 'swap'; a: string; b: string } & S)
  | ({ type: 'drop'; id: string; target: string; zone: Zone } & S)
  | ({ type: 'setLayout'; tree: Node } & S)
  | ({ type: 'setSize'; id: string; w: number; h: number; min: Min } & S)
  | ({ type: 'resetPanel'; id: string; min: Min } & S)
  | ({ type: 'distribute' } & S)
  | ({ type: 'savePreferred' } & S)
  | ({ type: 'clearPreferred' } & S)
  | ({ type: 'resetLayout' } & S)
  | ({ type: 'stackFront'; id: string; /** A532: Slot, mit dem ein Portal aus dem Dock tauscht */ near?: string } & S)
  /** A532 (F-292): Portal ins Dock legen */
  | ({ type: 'portalDock'; id: string } & S)
  /** A541 (P17): Portal von rechts bzw. aus dem Dock auf einen Slot holen */
  | ({ type: 'portalUndock'; id: string; near?: string } & S)
  | ({ type: 'stackStep'; area: string; step: number } & S)
  /** F-128: Area umbenennen; Stapel ohne Namen benennen. */
  | ({ type: 'renameArea'; area: string; name: string } & S)
  // A503 (F-290): benannte Portale
  | ({ type: 'portalSetAt'; id: string; spot: PP.PlaceSpot; blank?: string; drop?: string } & S)
  | ({ type: 'portalSetNew'; id: string; name: string; spot: PP.PlaceSpot; drop?: string } & S)
  | ({ type: 'portalSetOpen'; id: string; near?: string; max: number } & S)
  | { type: 'portalSet'; edit: SS.SetEdit }
  | ({ type: 'ensureAreas' } & S)
  | { type: 'setLines'; cls: ScreenClassId; orientation: Orientation; lines: Lines }
  /** F-30 bis F-32: Lesezeichen und Kategorien. */
  | { type: 'saveBookmark'; bookmark: Bookmark }
  | { type: 'deleteBookmark'; id: string }
  | { type: 'moveBookmark'; id: string; to: number; category?: string }
  | { type: 'dropBookmark'; id: string; target: string }
  | { type: 'toggleBookmarkPanel'; id: string; panel: string }
  | { type: 'openBookmark'; panel: string; url: string }
  | { type: 'openNote'; panel: string; ref: No.NoteRef }
  | { type: 'tabLeave'; id: string; tab: string }
  /** V160 (Entscheidung V159 „Portale“): leerer Tab zeigt ein vorhandenes Sheet bzw. ein Projekt mit Ansicht */
  | { type: 'tabShow'; id: string; tab: string; view?: string; project?: string; projectView?: string; doc?: string; folder?: string }
  | { type: 'tabProjectView'; id: string; tab: string; view: string }
  | { type: 'newNote'; panel: string; kind: 'note' | NoteViewKind; by?: string }
  /** F-189 Stufe 2: gesendete Seite in einem neuen Slot öffnen. */
  | ({ type: 'sendNewSlot'; url: string } & S)
  | { type: 'addCategory'; id: string; name: string }
  | { type: 'renameCategory'; id: string; name: string }
  | { type: 'deleteCategory'; id: string }
  | { type: 'restoreCategory'; before: B.CategoryBefore }
  | { type: 'moveCategory'; id: string; to: number }
  | { type: 'addSamples' }
  /** F-15, F-125: Lineal. */
  | { type: 'rulerAll' }
  | { type: 'rulerPanel'; id: string }
  /** F-200: Entwickler-Modus je Portal */
  | { type: 'devPanel'; id: string; color?: DevView['color'] }
  | { type: 'panelReload'; id: string; min?: number }
  | { type: 'panelLink'; id: string; to?: string }
  /** A467 (F-200): Untersuchen einschalten bzw. den Ort wechseln; `beside` = im eigenen Slot neben dem Portal */
  | { type: 'inspectOpen'; id: string; setup: ScreenSetup; beside: boolean }
  | { type: 'inspectPlace'; id: string; setup: ScreenSetup; beside: boolean }
  | { type: 'devView'; id: string; device?: string | null; turned?: boolean; scale?: number; grid?: boolean; inspect?: DevView['inspect'] | null; inspectW?: number; color?: DevView['color'] | null }
  /** F-06: Portale pausieren. */
  | { type: 'pause'; minutes: number }
  /** V209 (F-64): Portal-Gruppen je Desk */
  | { type: 'groupAdd'; desk: string; id: string; name: string; panels?: string[] }
  | { type: 'groupEdit'; desk: string; id: string; name?: string; color?: string; frame?: boolean }
  | { type: 'groupRemove'; desk: string; id: string }
  | { type: 'groupRestore'; removed: G.RemovedGroup }
  | { type: 'groupMember'; desk: string; id: string; panel: string; on?: boolean }
  | { type: 'groupOn'; desk: string; id: string | null }
  | { type: 'groupMode'; mode: G.GroupMode }
  | { type: 'caseGroup'; caseId: string; group: string | null }
  | { type: 'keepPanel'; id: string }
  | { type: 'pauseShown'; minutes: number }
  | { type: 'keepTab'; id: string; tab: string }
  /** F-202: Sources nie pausieren (eine oder viele) */
  | { type: 'keepSources'; ids: string[]; keep: boolean }
  /** F-204: Mehrfachauswahl – gemeinsam einstellen und Rückgängig */
  | { type: 'bulkSources'; ids: string[]; change: B.BulkChange }
  | { type: 'restoreSources'; before: Bookmark[]; order: string[] }
  | { type: 'zoomPanel'; id: string; zoom: number }
  | { type: 'fitPanel'; id: string; fit?: number; zoom?: number }
  /** F-189: Suchmaschine. */
  | { type: 'engine'; id: string }
  | { type: 'rulerStyle'; labels?: boolean; color?: number }
  /** F-60, F-61: Darstellung. */
  | ({ type: 'look'; win?: string } & Partial<Look>)
  | { type: 'followMainLook'; win: string }
  | { type: 'panelCategory'; id: string; category: string; url?: string }
  | { type: 'panelNewCategory'; id: string; name: string; catId: string; url?: string }
  | { type: 'tintCategory'; id: string; change: Partial<Record<TintKind, string | null>> }
  // F-183 Stufe 2: Zeichen je Kategorie
  | { type: 'iconCategory'; id: string; icon: string | null }
  | { type: 'restoreColors'; snap: ColorsSnap }
  | { type: 'restoreDesign'; snap: DesignSnap }
  // F-164: Regeln ein/aus, Seite → Kategorie, löschen und wiederherstellen
  | { type: 'ruleOn'; id: string; on: boolean }
  | { type: 'siteCategory'; domain: string; category: string }
  | { type: 'ruleDelete'; id: string }
  | { type: 'ruleRestore'; undo: RuleUndo }
  // F-218 (V92): Schalter A1–A9 und Wenn-dann-Regeln W1–W4
  | { type: 'ruleSwitch'; id: RS.SwitchId; value: string }
  | { type: 'ruleWhen'; id: RS.WhenRule; on: boolean }
  | { type: 'ruleSweep'; now?: number; checks?: boolean; timed?: boolean }
  // V129 (F-231 K10a): Regel-Baukasten
  | { type: 'kitSave'; rule: RK.KitRule }
  | { type: 'kitOn'; id: string; on: boolean }
  | { type: 'kitCopy'; id: string; newId: string }
  | { type: 'kitRemove'; id: string }
  | { type: 'kitRestore'; undo: RK.RuleUndo }
  | { type: 'kitReset'; id: string }
  | { type: 'kitMove'; id: string; dir: -1 | 1 }
  // V130 (F-231 K10b): Karten- und Board-Knöpfe
  | { type: 'btnSave'; button: RK.KitButton }
  | { type: 'btnCopy'; id: string; newId: string }
  | { type: 'btnRemove'; id: string }
  | { type: 'btnRestore'; undo: RK.ButtonUndo }
  | { type: 'btnMove'; id: string; dir: -1 | 1 }
  | { type: 'btnPress'; button: RK.KitButton; ids: string[]; view: string; now: number; token?: string }
  | { type: 'tintPanel'; id: string; change: Partial<Record<TintKind, string | null>> }
  | { type: 'tintSlot'; setup: ScreenSetup; area: string; change: Partial<Record<TintKind, string | null>> }
  | { type: 'clearTints'; win: string }
  | { type: 'restoreTints'; snap: TintSnapshot }
  /** F-121: ganze Arbeitsfläche durch eine importierte ersetzen. */
  | { type: 'replace'; ws: Workspace }
  /** A522 (F-278): Desks eines anderen Geräts zeigen (oder wieder die eigenen), als Kopie holen, Gerät benennen, altes Gerät löschen */
  | { type: 'deskFrom'; id: string }
  | { type: 'deskCopy'; from: string; own: string; name: string }
  | { type: 'deviceName'; id: string; name: string; now: number }
  | { type: 'deviceDrop'; id: string; own: string; now: number }
  /** F-278 (V333, Z3): andere Fassung einer Notiz übernehmen oder verwerfen */
  | { type: 'noteAlt'; id: string; take: boolean }
  /** F-27: Stand aus einem anderen Fenster übernehmen (wird hier nicht erneut gespeichert). */
  | { type: 'remote'; ws: Workspace }
  | { type: 'layoutUndo'; snap: LU.LayoutSnap }
  /** F-27: Panels in ein Fenster verschieben ('' = Hauptfenster; unbekannte Id = neues Fenster). */
  | { type: 'toWindow'; ids: string[]; win: string }
  /** A484 (F-286): Slot oder Portal aus einem anderen Desk hier ablegen, und zurück. */
  | { type: 'deskDrop'; what: DragWhat; to: ScreenSetup; target: string; zone: Zone; blank: string }
  | { type: 'deskDropUndo'; undo: DeskDropUndo }
  | { type: 'deskDock'; setup: ScreenSetup; id: string; target: string; zone: Zone }
  | { type: 'padDrop'; drop: PadDrop }
  | { type: 'padDropUndo'; undo: PadDropUndo }
  | { type: 'padSpot'; at: PadSpotAt }
  | { type: 'tabDrop'; tab: TabRef; from: ScreenSetup; to: ScreenSetup; at: TabAt; id: string }
  | { type: 'tabDropUndo'; undo: TabDropUndo }
  /** F-165: leeren Desk mit einem neuen Panel anlegen. */
  | { type: 'addDesk'; win: string; std?: ReturnType<typeof DL.standardContent> }
  /** F-27/F-28: Panels in dieses Fenster holen, höchstens so viele, wie Platz haben. */
  | { type: 'fetch'; ids: string[]; setup: ScreenSetup }
  | { type: 'returnAll'; win: string; dissolve?: boolean }
  | ({ type: 'fitSlots' } & S)
  | ({ type: 'setArrangement'; arr: Arrangement } & S)
  | { type: 'renameWindow'; win: string; name: string }
  /** F-28: Panels auf eine Area legen (auch in einem anderen Fenster); area = Id, 'new' oder ''. */
  | { type: 'move'; ids: string[]; from: ScreenSetup; win: string; area: string }
  /** F-28: Fenster merkt sich seine Bildschirm-Einstellung. */
  | { type: 'seen'; setup: ScreenSetup }
  // F-51: Layouts je Desk
  | { type: 'layoutSwitch'; win: string; id: string }
  | { type: 'layoutAdd'; win: string; setup: ScreenSetup; from: 'current' | 'even'; name?: string }
  | { type: 'layoutCopy'; win: string; id: string }
  | { type: 'layoutRename'; win: string; id: string; name: string }
  | { type: 'layoutDelete'; win: string; id: string }
  | { type: 'layoutRestore'; deleted: DL.DeletedLayout }
  /** A516 (F-51): „Rückgängig“ nach dem Laden eines Desk-Layouts */
  | { type: 'layoutUnload'; undo: DeskLayoutUndo }
  | { type: 'layoutReset'; win: string; std: ReturnType<typeof DL.standardContent> }
  | { type: 'layoutUnreset'; win: string; old: DL.LayoutContent }
  // F-187: Slots eines (auch nicht aktiven) Layouts
  | { type: 'layoutSlotSwap'; win: string; id: string; setup: ScreenSetup; a: string; b: string }
  | { type: 'layoutSlotClose'; win: string; id: string; setup: ScreenSetup; area: string }
  | { type: 'layoutContent'; win: string; id: string; content: DL.LayoutContent }
  | { type: 'layoutArrange'; win: string; id: string; setup: ScreenSetup; op: DL.ArrangeOp }
  // F-116: Cases & Spaces (Id kommt vom Aufrufer, damit er gleich darauf zeigen kann)
  | { type: 'spaceAdd'; id: string; name: string; color?: string }
  | { type: 'spaceEdit'; id: string; name?: string; color?: string | null }
  | { type: 'spaceDelete'; id: string }
  | { type: 'caseAdd'; id: string; space: string; name: string; color?: string }
  | { type: 'caseEdit'; id: string; name?: string; color?: string | null; space?: string; /** A539: genau diese Spaces */ spaces?: string[]; /** A541 (P17): Portale ohne Slot, null = wie für alles */ over?: 'dock' | 'scroll' | null }
  | { type: 'caseDelete'; id: string }
  | { type: 'projectCase'; wish: CaseWish }
  | { type: 'projectCaseUndo'; id: string; made: string[] }
  | { type: 'caseProject'; id: string; project: string | null }
  | { type: 'casesRestore'; snap: Cs.CasesSnap }
  | { type: 'casePick'; win: string; caseId: string | null; /** A504 (F-290 S9): seine benannten Portale mit aufrufen */ call?: CaseCall }
  /** A533 (F-290): Case als eigener Desk; `casePlan` ohne `setup` entfernt den Plan */
  | { type: 'caseOpen'; caseId: string; setup: ScreenSetup; max: number }
  /** A543: „Case schließen“ zurücknehmen */
  | { type: 'caseReopen'; gone: CaseGone }
  /** A540: Case-Vorlage gespeichert, entfernt oder angelegt. Anders als `replace` mit Zeiten und Löschvermerken für den Abgleich */
  | { type: 'caseTpl'; ws: Workspace }
  | { type: 'casePlan'; caseId: string; setup?: ScreenSetup }
  /** A536 (P11): `make` legt das Sheet eines neuen Pads gleich mit an, `drop` nimmt ein leeres beim Rückgängig wieder weg */
  | { type: 'casePlanSet'; caseId: string; plan?: CasePlan; sets: string[]; make?: { id: string; kind: NoteViewKind; name: string }; drop?: string }
  | { type: 'caseSet'; caseId: string; set: string; on: boolean }
  | { type: 'caseWhen'; caseId: string; /** A509 (F-117): null = keine Uhrzeit */ when: CaseWhen | null }
  | { type: 'caseMeets'; caseId: string; /** A511 (F-117): vor Terminen vorschlagen */ on: boolean }
  // V264 (F-116, Doc V218 B): Space am Desk, eigener Space, Arbeit, Zeitplan, Schalter „Arbeit · Feierabend“
  | { type: 'deskSpace'; desk: string; space: string | null }
  | { type: 'ownSpace'; kind: AW.SpaceKind; id: string; space: string | null }
  | { type: 'spaceWork'; id: string; work: boolean }
  | { type: 'workPlan'; plan: AW.WorkPlan | null; now: number }
  | { type: 'spacePriv'; id: string; /** A542: bei der Arbeit ausblenden */ priv: boolean }
  | { type: 'vacation'; /** A542: alle Urlaube */ list: AW.Vacation[]; now: number }
  | { type: 'afterWork'; off: boolean; now: number }
  | { type: 'afterWorkTidy'; now: number }
  /** F-206: im Tab eine neue Notiz bzw. Ansicht anlegen (Tab zeigt nur darauf). */
  | { type: 'tabNote'; id: string; tab: string; kind: 'note' | NoteViewKind; by?: string; noteId?: string }
  | { type: 'noteEdit'; id: string; patch: No.NotePatch; by?: string }
  /** V186 (F-107): Fokus-Timer bucht Minuten auf eine Karte bzw. nimmt die Buchung zurück. */
  | { type: 'focusBook'; id: string; min: number; now: number }
  | { type: 'focusUnbook'; id: string; min: number }
  /** V196 (F-91, M10): gemeinsamer Timer bucht je Teilnehmer einen Eintrag mit Person. */
  | { type: 'teamBook'; id: string; min: number; people: string[]; now: number }
  | { type: 'teamUnbook'; id: string; min: number; people: string[] }
  /** V196 (M7): eigene Timer-Regeln. */
  | { type: 'timerRuleAdd'; rule: TimerRule }
  | { type: 'timerRuleChange'; id: string; patch: Partial<Omit<TimerRule, 'id'>> }
  // V187 (Doc V187): Einträge, Stundenzettel, Stechuhr, Auswertung Plan gegen Ist, Erfahrungswert
  | { type: 'timeLog'; id: string; op: TSh.LogOp; now: number }
  | { type: 'clock'; op: TSh.ClockOp; now: number }
  // V189 (F-248/F-148): Klasse Dokument – Verweis anlegen (optional an einer Notiz), umbenennen, an Projekt/Vorgang, entfernen
  | { type: 'docAdd'; doc: Dcs.DocFile; attachTo?: string }
  | { type: 'docRename'; id: string; name: string }
  | { type: 'docPlace'; id: string; project?: string; task?: string }
  | { type: 'docRemove'; id: string }
  // V302: „Mehrere …“ in der Dokumente-Liste – Projekt zuordnen/lösen, an eine Notiz hängen, gemeinsames „Rückgängig“
  | { type: 'docProjectMany'; ids: string[]; project?: string }
  | { type: 'docAttachMany'; ids: string[]; note: string }
  | { type: 'docDetachMany'; ids: string[] }
  | { type: 'docsBack'; before: Dcs.DocFile[] }
  /** V190 (D2, W24): gespeichert – voriger Stand wird Fassung */
  | { type: 'docSaved'; id: string; size: number; at: string; by?: string; prev: Dcs.DocVer }
  | { type: 'devLimit'; v: { pct: number; h: number } | undefined }
  | { type: 'lessonFromDev'; pid: string; row: TSh.DevRow; id: string; now: number }
  | { type: 'adoptEstimate'; id: string; est: TSh.Estimate; factor: number; now: number }
  /** F-206 Schritt 8 (V94): Personen und Zuständig */
  | { type: 'personAdd'; name: string; kind?: Person['kind']; extra?: Partial<Person>; assignTo?: string; by?: string }
  | { type: 'personEdit'; id: string; patch: Partial<Omit<Person, 'id' | 'me'>> }
  | { type: 'focusView'; view: FocusView; on: boolean }
  // F-207 (V96): Main Stage je Desk
  | { type: 'stageSet'; desk: string; area: string | null }
  | { type: 'stageEdit'; desk: string; patch: Partial<Pick<St.Stage, 'fixed' | 'minW' | 'minH' | 'share'>> & { insides?: boolean } }
  | { type: 'stageAll'; desk: string; on: boolean; share?: StageShare }
  | { type: 'stageAllRestore'; undo: St.AllDesksUndo }
  /** F-207 M9 (V203): Stage „auf allen Desks“ samt Slot in diesen Desk holen (`prefer` = Layout-Schlüssel des Heimat-Desks) */
  | { type: 'stageFetch'; setup: ScreenSetup; prefer?: string }
  | { type: 'stageFetchRestore'; undo: SF.StageFetchUndo }
  | { type: 'stageRestore'; desk: string; undo: St.Stage | undefined }
  | { type: 'personRemove'; id: string }
  /* F-206 Schritt 10 (V98): Projekte */
  | { type: 'projectAdd'; name: string; extra?: Partial<Omit<Project, 'id' | 'created' | 'changed'>> }
  | { type: 'projectEdit'; id: string; patch: Partial<Omit<Project, 'id' | 'created' | 'changed'>> }
  /** V249 (F-260 Schritt 3): Vorgänge/PSP-Zweige in ein anderes Projekt kopieren – `made` sind die vorab vergebenen Ids (Rückgängig am Ort) */
  | { type: 'projectCopyTasks'; ids: string[]; target: string; after?: string; under?: string; made: string[]; at: number; by?: string }
  /** V249: Kopien wieder herausnehmen */
  | { type: 'projectCopyUndo'; ids: string[] }
  // V250 (F-260 Schritt 3): eine Aktion für alles Übernehmen (Formularzeilen, Formulare, Steckbrief, Entscheidung, Verschieben …)
  | { type: 'projectCopyRun'; payload: PRun.CopyPayload; target: string; after?: string; under?: string; made: string[]; at: number; by?: string }
  | { type: 'projectCopyRevert'; undo: PRun.CopyUndo }
  | { type: 'projectRemove'; id: string }
  | { type: 'projectRestore'; undo: Pj.ProjectUndo }
  | { type: 'noteProject'; id: string; project?: string }
  /* F-206 Schritt 10 (V100): PSP und Planung je Vorgang */
  | { type: 'pspAdd'; project: string; title: string; note: string; after?: string; under?: string; by?: string }
  | { type: 'pspMove'; project: string; id: string; by: number }
  | { type: 'pspShift'; project: string; id: string; out: boolean }
  | { type: 'taskPlan'; id: string; plan: Sc.TaskPlan }
  | { type: 'taskPreds'; project: string; id: string; links: Gt.PredInput['links'] }
  | { type: 'baselineSave'; project: string; at: string }
  | { type: 'baselineSet'; project: string; b?: ProjectBaseline }
  /* F-220 (V116): Umschalt-Rad anheften, belegen, automatisch ordnen; prefs fehlt = Werk */
  | { type: 'wheelPrefs'; wheel: string; prefs?: import('./types').WheelPrefs }
  // V117 (Inside, PD1–PD7)
  | { type: 'deskBind'; win: string; project?: string }
  | { type: 'deskAssign'; win: string; on: boolean }
  | { type: 'deskOwn'; win: string; project: string; std?: ReturnType<typeof DL.standardContent>; sheet?: string }
  /* V116 (K7): Arbeitskalender */
  | { type: 'calRegion'; region?: Cal.Region; project?: string }
  | { type: 'calFree'; day: string; name?: string; remove?: boolean; project?: string }
  | { type: 'calSet'; cal?: import('./types').WorkCalendar; project?: string }
  | { type: 'calOwn'; project: string; on: boolean }
  /** V118 (F-230): Import fertig gerechnet (bzw. Rückgängig) – Stand übernehmen */
  | { type: 'exchange'; ws: Workspace }
  | { type: 'sampleProject'; on: boolean; key?: import('./samples').SampleKey }
  /** V159: Beispiel auffrischen – nur Fehlendes ergänzen (sampleRefresh.ts), mit Rückgängig */
  | { type: 'sampleRefresh'; key?: import('./samples').SampleKey; at: number }
  | { type: 'sampleRefreshUndo'; undo: import('./sampleRefresh').SampleRefreshUndo }
  /** F-235 (V135): Live-Projekt E-Sources anlegen bzw. aktualisieren */
  | { type: 'liveProject'; at?: number }
  | { type: 'liveCopy'; id?: string; at?: number }
  /* F-221 (V102): Feedback */
  | { type: 'fbAdd'; id: string; v: Fb.NewFeedback; at: string }
  | { type: 'fbEdit'; id: string; patch: Fb.FeedbackPatch }
  /** V334 (P-01 B1–B4): Kundenfeedback – Absender, NPS, Thema, Rückmeldung, Themen und Paarvergleich */
  | { type: 'crm'; o: Crm.CrmOp; at: string }
  | { type: 'fbState'; id: string; state: Fb.FeedbackStateName; why?: string; by?: string }
  | { type: 'fbMark'; id: string; kind: 'note' | 'decision' | 'ref'; text: string; by?: string }
  | { type: 'fbTo'; id: string; to: string; from: string; toName: string; by?: string }
  | { type: 'fbList'; list: import('./types').Feedback[] }
  | { type: 'fbRemove'; id: string }
  | { type: 'fbRestore'; undo: Fb.FeedbackUndo }
  /* F-225 P8 (V107): Risiken und Änderungsanträge (ICB4) */
  | { type: 'steerAdd'; project: string; kind: Rk.SteerType; id: string; title: string; text?: string; at: number; by?: string }
  | { type: 'riskEdit'; id: string; patch: Rk.RiskPatch }
  /** F-226 (V109): Formular-Baukasten – Zellen, Zeilen, eigene Felder, Vorlagen */
  | { type: 'form'; op: Fk.FormOp | Ol.OutlineAction }
  /** F-104 Scrum (V212): Sprints, Backlog, Story Points (sprints.ts) */
  | { type: 'scrum'; op: Sp.ScrumOp }
  | { type: 'scrumTime'; pid: string; key: Se.ScrumTimeKey; value: string }
  | { type: 'scrumMeet'; pid: string; sid: string; key: string; patch: { day?: string; start?: string; off?: boolean } | null }
  | { type: 'changeEdit'; id: string; patch: Rk.ChangePatch }
  | { type: 'changeDecide'; id: string; state: import('./types').ChangeState; text?: string; who?: string; at: number }
  | { type: 'steerTask'; id: string; task: string; at: number; by?: string }
  | { type: 'fbBecome'; id: string; kind: Rk.SteerType; note: string; label: string; at: number; by?: string }
  | { type: 'fbBecomeUndo'; undo: Rk.BecomeUndo }
  /** V108 (F-222 E2): Entscheidung vorbereiten aus Notiz/Änderungsantrag bzw. Projektmeldung „Wird zu …“ › Entscheidung */
  | { type: 'dcPrepare'; from: Pr.PrepareFrom; id: string; ids: string[]; at: string; names: PrepareNames }
  | { type: 'fbBecomeDecision'; id: string; decision: string; ids: string[]; label: string; at: number; by?: string; names: PrepareNames }
  | { type: 'fbBecomeDecisionUndo'; undo: Pr.DecisionBecomeUndo }
  // F-222 (V104): Nutzwertanalyse
  | { type: 'dcAdd'; id: string; ids: string[]; title: string; projectId?: string; at: string; names: { criterion: string[]; option: string[] } }
  | { type: 'dcExample'; id: string; ids: string[]; which: 'flat' | 'painter'; projectId?: string; at: string }
  | { type: 'dc'; id: string; o: Dc.DecisionOp; at: string }
  | { type: 'dcRemove'; id: string }
  | { type: 'dcRestore'; undo: Dc.DecisionUndo }
  | { type: 'fbAskEase'; on: boolean }
  | { type: 'personRestore'; undo: Ps.PersonUndo }
  | { type: 'noteAssign'; id: string; person?: string; by?: string }
  | { type: 'noteDelegate'; id: string; person: string; by?: string }
  // F-206 Schritt 6 (V93): Notiz ↔︎ Quelle – `sid` = Id für eine neu anzulegende Source (Reducer bleibt rein)
  | { type: 'noteLink'; id: string; url: string; title: string; at?: SourceSpot; sid: string; by?: string }
  | { type: 'noteUnlink'; id: string; index: number; by?: string }
  /** V299: Mehrfachauswahl in der Notiz-Bibliothek – mehrere Notizen mit einer Source verknüpfen bzw. davon lösen; zurück per `noteSourcesBack` */
  | { type: 'noteLinkMany'; ids: string[]; source: string; by?: string }
  | { type: 'noteUnlinkMany'; ids: string[]; source: string; by?: string }
  // V300: mehrere Notizen archivieren bzw. gemeinsam zurücksetzen („Rückgängig“)
  | { type: 'noteArchiveMany'; ids: string[]; by?: string }
  | { type: 'noteProjectMany'; ids: string[]; project?: string }
  | { type: 'notesBack'; before: import('./types').Note[] }
  | { type: 'noteSourcesBack'; back: NS.SourcesBack; by?: string }
  | { type: 'noteRelink'; id: string; index: number; link: SourceLink; by?: string }
  | { type: 'noteSpot'; id: string; index: number; at?: SourceSpot; by?: string }
  | { type: 'sourceRevive'; link: SourceLink }
  | { type: 'noteForPage'; note: string; url: string; title: string; sid: string; by?: string; quote?: string; at?: SourceSpot; project?: string; view?: string }
  /** V312 (F-274 C): eingefügter „Link zu Markierung“ – Quelle mit Stelle an die Notiz. */
  | { type: 'noteLinkSpot'; note: string; url: string; title: string; at: SourceSpot; sid: string; by?: string }
  | { type: 'noteForward'; id: string; to: string; by?: string }
  | { type: 'noteState'; id: string; state: NoteState; reason?: string; by?: string }
  | { type: 'noteDelete'; id: string; keepChildren?: boolean }
  /** V290 (F-273 Rückweg): übernommene Punkte der Notiz verweisen auf ihre Aufgaben – und zurück (Rückgängig). */
  | { type: 'notePointsLink'; id: string; links: NK.PointLink[]; by?: string }
  | { type: 'notePointsBack'; id: string; back: Record<string, string>; by?: string }
  | { type: 'noteRestore'; undo: No.NoteUndo; by?: string }
  // F-206 Schritt 3: Pads (Ids kommen vom Aufrufer, damit er weiß, was entsteht)
  | { type: 'padNew'; desk: string; id: string; sheet: string; place?: PadPlace; filler?: true }
  | { type: 'padPlace'; desk: string; id: string; place: PadPlace }
  /** A536 (F-290, P11): Pad fest neben diesen Platz legen */
  | { type: 'padTile'; setup: ScreenSetup; id: string; near: string; side: 'left' | 'right' | 'top' | 'bottom' }
  /** F-210 Schritt 4 (V90): Baum der Pads im Notes & Docs Desk setzen. */
  | { type: 'noteTree'; desk: string; tree: Node | null; key: string; realm?: NL.LayoutRealm }
  /** V192 (F-250 L6): Main Stage im Task Desk setzen/lösen, samt Baum mit bzw. ohne Blatt `@stage` */
  | { type: 'taskStage'; desk: string; stage: TS.TaskStage | null; tree?: Node | null; key?: string }
  /** F-210 Schritt 5 (V91, Z1–Z4): Notizen-Layouts je Desk; V191 (F-250): `realm: 'tasks'` = Aufgaben-Layouts des Task Desks. */
  | { type: 'notesSwitch'; desk: string; id: string; realm?: NL.LayoutRealm }
  | { type: 'notesAdd'; desk: string; from: NL.NotesFrom; key: string; name?: string; id: string; realm?: NL.LayoutRealm }
  | { type: 'notesCopy'; desk: string; id: string; realm?: NL.LayoutRealm }
  | { type: 'notesLoad'; desk: string; id: string; name: string; layout: FileLayout; realm?: NL.LayoutRealm }
  /** A516 (F-210): „Rückgängig“ nach dem Laden einer Layout-Datei */
  | { type: 'notesUnload'; desk: string; id: string; realm?: NL.LayoutRealm }
  | { type: 'notesRename'; desk: string; id: string; name: string; realm?: NL.LayoutRealm }
  | { type: 'notesDelete'; desk: string; id: string; realm?: NL.LayoutRealm }
  | { type: 'notesRestore'; deleted: NL.DeletedNotesLayout; realm?: NL.LayoutRealm }
  | { type: 'padRaise'; id: string }
  /** F-206 Schritt 4 (V81): Dock – Pad hinein/heraus, alle, Breite/Lasche, ein/aus (geräteeigen außer `docked`). */
  | { type: 'padDock'; id: string; on: boolean }
  | { type: 'padNotes'; ids: string[]; on: boolean }
  | { type: 'padTasks'; ids: string[]; on: boolean }
  | { type: 'padDockAll'; desk: string; on: boolean }
  | { type: 'dockSet'; desk: string; w?: number; folded?: boolean }
  | { type: 'dockOff'; desk: string; off: boolean }
  | { type: 'padShow'; id: string; sheet: string }
  | { type: 'padRecent'; id: string; note?: string; sheet?: string }
  | { type: 'padAddSheet'; id: string; kind: NoteViewKind; sheet: string; tpl?: string }
  | { type: 'padMoveSheet'; id: string; sheet: string; to: number }
  /** V162: Reiter herausziehen – als neues Pad (notes = im Notes & Docs Desk) bzw. in ein anderes Pad */
  | { type: 'padTearOut'; desk: string; id: string; sheet: string; place?: PadPlace; notes?: boolean }
  | { type: 'padTakeSheet'; id: string; sheet: string }
  | { type: 'padZen'; desk: string; id: string; pad?: string; place?: PadPlace }
  | { type: 'padCloseSheet'; id: string; sheet: string }
  | { type: 'padEmptySwap'; id: string; sheet: string; choice: ES.EmptyChoice }
  | { type: 'padEmptyUndo'; undo: ES.EmptyUndo }
  /** A514 (F-206, N9): Pad aus Datei laden und „Rückgängig“ dazu */
  | { type: 'padLoad'; file: PadFile; at: PadLoadAt }
  | { type: 'padUnload'; id: string }
  /** A515 (F-158): „Rückgängig“ nach dem Laden einer Slot-Datei */
  | { type: 'slotUnload'; undo: SlotUndo }
  | { type: 'padClose'; id: string }
  /** F-206 Schritt 5 (V85): Cockpit „Notizen“ – Pad auf einen anderen Desk (N10), Schließen rückgängig. */
  | { type: 'padToDesk'; id: string; desk: string; place?: PadPlace }
  | { type: 'padRestore'; undo: Pd.PadUndo }
  | { type: 'padRestoreSheet'; undo: Pd.SheetUndo }
  | { type: 'padRenameSheet'; sheet: string; name: string }
  | { type: 'padNote'; id: string; sheet: string; note: string; by?: string; inbox?: boolean }
  // V141 (F-231 K14): Eingang
  | { type: 'inboxCapture'; text: string; note: string; by?: string }
  // V143 (F-238 S8): neue Handschrift-Notiz im Eingang
  | { type: 'inkCapture'; note: string; att: NoteAttachment; title: string; by?: string }
  | { type: 'inboxDrop'; note: string }
  | { type: 'inboxToProject'; note: string; project: string; by?: string }
  | { type: 'inboxFromProject'; note: string; project?: string; by?: string }
  // F-206 Schritt 7 (V86): To-do, Kanban, Eisenhower
  | { type: 'sheetDone'; note: string; here?: string; by?: string }
  // V295: Haken in „Alle Aufgaben“ zurücknehmen (Notiz wie vorher)
  | { type: 'taskCheck'; note: string; here?: string; by?: string }
  | { type: 'taskPostpone'; note: string; today: string; by?: string }
  | { type: 'taskUncheck'; before: import('./types').Note }
  // V296: Mehrfachauswahl in „Alle Aufgaben“ – ein Schritt, ein Rückgängig
  | { type: 'taskCheckMany'; items: { note: string; here?: string }[]; by?: string }
  | { type: 'taskPostponeMany'; notes: string[]; today: string; by?: string }
  | { type: 'taskUncheckMany'; before: import('./types').Note[] }
  | { type: 'taskPatchMany'; notes: string[]; patch: import('./taskDesk').TasksPatch; by?: string }
  | { type: 'sheetAdd'; view: string; title: string; note: string; col?: string; index?: number; by?: string; body?: string; bodyMd?: boolean }
  | { type: 'sheetShift'; view: string; note: string; by: number }
  | { type: 'sheetRemove'; view: string; note: string; by?: string }
  | { type: 'sheetRestore'; view: NoteView }
  | { type: 'cardMove'; view: string; note: string; col: string; index?: number; from?: string; by?: string }
  | { type: 'sheetMoveTo'; note: string; from: string; to: string; by?: string; at?: Sh.SheetSpot }
  | { type: 'colAdd'; view: string; name: string; col: string }
  | { type: 'colRename'; view: string; col: string; name: string }
  | { type: 'colMove'; view: string; col: string; index: number }
  | { type: 'colRemove'; view: string; col: string }
  | { type: 'colState'; view: string; col: string; state: ColState }
  | { type: 'colWip'; view: string; col: string; wip?: number }
  /** V126 (F-231 K11): Spaltenfarbe (`undefined` = ohne). */
  | { type: 'colColor'; view: string; col: string; color?: string }
  | { type: 'sheetReview'; view: string; on: boolean }
  | { type: 'sheetStar'; view: string; on: boolean }
  | { type: 'sheetNotAll'; view: string; on: boolean }
  | { type: 'padStarOpen'; id: string; sheet: string; ids: string[] }
  | { type: 'colSort'; view: string; col: string; by: Sh.ColSort }
  | { type: 'colMoveAll'; view: string; col: string; to: string; by?: string }
  // V121 (F-231 K3, K1)
  | { type: 'colArchive'; view: string; col: string }
  | { type: 'colRestore'; view: string; col: string }
  | { type: 'colCopy'; view: string; col: string; name?: string; id: string; by?: string }
  | { type: 'colToSheet'; view: string; col: string; to: string; by?: string }
  | { type: 'cardCopy'; note: string; view: string; id: string; to?: string; col?: string; index?: number; keep?: KM.CopyKeep; title?: string; asTemplate?: boolean; by?: string }
  | { type: 'cardArchive'; note: string; by?: string }
  /** V127 (F-231 K9): Spiegelkarten – anlegen, entfernen, Heimat wechseln. */
  | { type: 'cardMirror'; note: string; to: string; col?: string; by?: string }
  | { type: 'cardUnmirror'; view: string; note: string; by?: string }
  | { type: 'sprintPull'; sheet: string; ids: string[]; by?: string }
  | { type: 'sprintUnpull'; sheet: string; ids: string[]; by?: string }
  | { type: 'cardMakeHome'; view: string; note: string }
  | { type: 'cardRestore'; view: string; note: string; by?: string }
  /* V122 (F-231 K4): Tags mit Farbe – gemeinsame Liste, je Board ausblendbar */
  | { type: 'tagColor'; tag: string; color?: string }
  /** V313 (F-275): Farbe einer Dokumentart; ohne Farbe = Standard, `kind` fehlt = alle auf Standard */
  | { type: 'docColor'; kind?: import('./docs').DocKind; color?: string }
  | { type: 'tagCreate'; tag: string; color?: string }
  | { type: 'tagRename'; from: string; to: string }
  | { type: 'tagRemoveIn'; view: string; tag: string }
  | { type: 'tagHide'; view: string; tag: string; hide: boolean }
  | { type: 'noteTags'; id: string; tags: string[]; by?: string }
  /* V124 (F-231 K6): Titelbild der Karte, Board-Schalter „Titelbilder zeigen“ */
  | { type: 'noteCover'; id: string; cover?: import('./types').NoteCover; by?: string }
  | { type: 'boardCovers'; view: string; show: boolean }
  // V125 (F-231 K8): eigene Felder und Abstimmen
  | { type: 'fieldAdd'; view: string; name: string; fieldType: import('./types').CardFieldType; id?: string; onCard?: boolean }
  | { type: 'fieldEdit'; view: string; field: string; name?: string; onCard?: boolean }
  | { type: 'fieldMove'; view: string; field: string; dir: -1 | 1 }
  | { type: 'fieldRemove'; view: string; field: string }
  | { type: 'optionAdd'; view: string; field: string; name: string; color?: string; id?: string }
  | { type: 'optionEdit'; view: string; field: string; option: string; name?: string; color?: string | null }
  | { type: 'optionMove'; view: string; field: string; option: string; dir: -1 | 1 }
  | { type: 'optionRemove'; view: string; field: string; option: string }
  | { type: 'fieldValue'; view: string; field: string; id: string; value: unknown; by?: string }
  | { type: 'vote'; id: string; person: string }
  /** V132 (F-232): Steckbrief-Blatt – Felder des Projektauftrags; '' bzw. null löscht. */
  | { type: 'charterEdit'; id: string; patch: Record<string, unknown> }
  /** V154 (F-236 B): Regeln der Layout-Vorlage ändern bzw. alle auf die Vorgabe zurücksetzen */
  | { type: 'layoutEdit'; id: string; patch: Record<string, unknown> | 'reset' }
  | { type: 'layoutTemplate'; op: 'save'; pid: string; id: string }
  | { type: 'layoutTemplate'; op: 'apply'; pid: string; id: string }
  | { type: 'layoutTemplate'; op: 'remove'; id: string }
  | { type: 'layoutTemplate'; op: 'restore'; t: { id: string; name: string; rules: Record<string, unknown> }; index: number }
  /** V132 (F-231 K10d): Beobachten an/aus. */
  | { type: 'watch'; target: Wt.WatchTarget; on: boolean }
  | { type: 'boardVotes'; view: string; on: boolean }
  /* V122 (F-231 K7): Kommentare = Spur-Einträge mit Text */
  | { type: 'commentAdd'; id: string; text: string; cid: string; by?: string }
  | { type: 'commentEdit'; id: string; cid: string; text: string }
  | { type: 'commentDelete'; id: string; cid: string }
  | { type: 'commentPut'; id: string; ev: import('./types').NoteEvent }
  // V304 (Doc V303 C3/C5/C7): gelesen und erledigt je Person; `person` fehlt = ich
  | { type: 'commentsSeen'; id: string; person?: string }
  | { type: 'commentSeen'; id: string; cid: string; on: boolean; person?: string }
  | { type: 'commentDone'; id: string; cid: string; on: boolean; person?: string }
  | { type: 'mentionsAllSeen'; person?: string }
  // V304 (C1/C2/C5): Antworten aus dem Briefkasten – Kommentar „von <Person>“ und Erwähnung erledigt
  | { type: 'mailIn'; replies: import('./mailbox').Reply[] }
  /** V320: fällige Tagesboards von heute anlegen (jeden Morgen) */
  | { type: 'dayBoards'; now: number; by?: string }
  | { type: 'dayBoardsSet'; view: string; on: boolean }
  /** V321 (F-276): Verteilplan übernehmen (mit `view` und `save` am Sheet gespeichert), Rückgängig, Plan entfernen */
  | { type: 'planApply'; view?: string; ids: string[]; settings: Pn.PlanSettings; save: boolean; now: number; today: string; by?: string }
  | { type: 'planUndo'; undo: Pn.PlanUndo; by?: string }
  | { type: 'planDrop'; view: string }
  /** V340: Plan beenden und alle Termine des Sheets entfernen (Karten bleiben) */
  | { type: 'planClear'; view: string; by?: string }
  /** V322 (F-276 B9): „Nächste holen“ am Tagesboard und Rückgängig */
  | { type: 'dayPull'; board: string; now: number; by?: string }
  | { type: 'dayPullUndo'; undo: Db.PullUndo; by?: string }
  | { type: 'cardTemplate'; note: string; on: boolean }
  | { type: 'cardFromTpl'; tpl: string; view: string; col: string; id: string; top?: boolean; by?: string }
  | { type: 'quadSet'; view: string; note: string; q: Sh.Quad; by?: string }
  /** V190 (Doc V190, E4): Einträge aus To-do-Listen in eine persönliche Matrix */
  | { type: 'matrixTake'; view: string; ids: string[] }
  /** V190: Reihenfolge einer Matrix zurücklegen (Rückgängig) */
  | { type: 'matrixIds'; view: string; ids: string[] }
  | { type: 'checkToTask'; note: string; index: number; view?: string; id: string; by?: string }
  | { type: 'reviewOk'; note: string; by?: string }
  | { type: 'taskRename'; note: string; title: string; by?: string }
  // F-213 (V68): Entwurf bis „Speichern“
  | { type: 'noteDraft'; id: string; patch: No.DraftPatch; by?: string }
  | { type: 'noteSave'; id: string; by?: string }
  | { type: 'noteDiscard'; id: string }
  | { type: 'noteUndoDiscard'; undo: No.DraftUndo; by?: string }
  | { type: 'padOpen'; desk: string; ref: No.NoteRef; ids: string[]; own?: boolean; area?: Pd.PadArea }
  | { type: 'padCreate'; desk: string; kind: 'note' | NoteViewKind; ids: string[]; by?: string; tpl?: string; own?: boolean; area?: Pd.PadArea }
  // V88 (BL): Board-Vorlagen
  | { type: 'tplFromBoard'; view: string; name: string; id: string }
  | { type: 'tplAdd'; tpl: Omit<BoardTemplate, 'id'>; id: string }
  | { type: 'tplRename'; id: string; name: string }
  | { type: 'tplDelete'; id: string }
  | { type: 'tplRestore'; undo: BT.TemplateUndo };

/** V140 (F-237 H8) + V141 (K14 I2): beim Laden, Abgleich, Import – Matrizen und Eingang ergänzen. */
// V184 (F-244): altes ColorGentlemen (geplant, 2026/27) einmal durch das abgeschlossene ersetzen
const ensureAll = (w: Workspace): Workspace => In.ensureInbox(Fk.ensureMatrices(Sm.upgradeSamples(Sm.dropRetiredSamples(w))));

/**
 * F-206 Schritt 3: Note/Sheet in einem Pad öffnen bzw. neu anlegen und öffnen (P3). Aufrufer und
 * Reducer rechnen mit denselben Ids, damit die Oberfläche weiß, welches Pad und Sheet entsteht.
 */
export function padOpenResult(ws: Workspace, a: { desk: string; ref?: No.NoteRef; create?: 'note' | NoteViewKind; ids: string[]; by?: string; tpl?: string; own?: boolean; area?: Pd.PadArea }): Pd.OpenInPadResult & { id?: string } {
  const make = idSeq(a.ids);
  // V140 (F-237): mehrere Eisenhower-Matrizen erlaubt (vorher E3 „genau eine“)
  if (a.create) {
    // V88 (BL2): Kanban aus einer Vorlage – Spalten-Ids kommen danach zufällig (Aufrufer braucht nur die Sheet-Id)
    const made =
      a.create === 'note'
        ? No.createNote(ws, { unsaved: true }, { by: a.by, id: make() })
        : a.create === 'kanban' && a.tpl
          ? BT.createBoard(ws, a.tpl, { id: make() })
          : No.createView(ws, a.create, No.defaultViewName(ws, a.create), { id: make() });
    const r = a.create === 'note' ? Pd.openNoteInPad(made.ws, a.desk, made.id, { makeId: make, area: a.area }) : Pd.openSheetInPad(made.ws, a.desk, made.id, { makeId: make, area: a.area, own: a.own });
    return { ...r, id: made.id };
  }
  return a.ref?.note ? Pd.openNoteInPad(ws, a.desk, a.ref.note, { makeId: make, area: a.area }) : Pd.openSheetInPad(ws, a.desk, a.ref?.view ?? '', { makeId: make, own: a.own, area: a.area });
}

/** Ids der Reihe nach ausgeben (danach zufällig) – Aufrufer und Reducer kommen so auf dieselben Ids. */
export const idSeq = (ids: readonly string[]) => {
  let i = 0;
  return () => ids[i++] ?? W.newId();
};

/** F-206 Schritt 8 (V94, P6): Aktionen, die eine Notiz neu anlegen – sie bekommt „ich“ als zuständig. */
const NEW_NOTE = new Set<Action['type']>(['padOpen', 'newNote', 'tabNote', 'noteForPage', 'sheetAdd', 'padNote', 'checkToTask', 'pspAdd', 'inboxCapture']);

/** V129 (K10a): Aktionen, nach denen keine Regeln laufen (Abgleich, Rückgängig, Regeln selbst ändern). */
const NO_RULES = new Set<Action['type']>(['remote', 'replace', 'exchange', 'layoutUndo', 'caseReopen', 'sheetRestore', 'noteUndoDiscard', 'tplRestore', 'ruleSweep', 'kitSave', 'kitOn', 'kitCopy', 'kitRemove', 'kitRestore', 'kitReset', 'kitMove', 'btnSave', 'btnCopy', 'btnRemove', 'btnRestore', 'btnMove', 'btnPress', 'ruleWhen', 'ruleSwitch']);

/**
 * A522: Umschalten ist keine Änderung an einem Desk. Diese Aktionen laufen darum nicht durch Regeln und Zeitstempel, sonst gälten danach
 * alle Desks beider Geräte als geändert.
 */
function deviceStep(ws: Workspace, a: Action): Workspace | null {
  switch (a.type) {
    case 'deskFrom':
      return readFaced(ws, a.id);
    case 'deskCopy': {
      const c = DD.copyHere(ws, a.from, a.own, a.name);
      return c ? stampChanges(c.before, c.ws, Date.now()) : ws;
    }
    case 'deviceName':
      return DD.nameDevice(ws, a.id, a.name, a.now);
    case 'deviceDrop':
      return DD.dropDevice(ws, a.id, a.own, a.now);
    default:
      return null;
  }
}

export function reducer(ws: Workspace, a: Action): Workspace {
  const other = deviceStep(ws, a);
  if (other) return other;
  // A467 (F-200): Untersuchen-Reiter und untersuchte Portale passen nach jeder Aktion zusammen. Beim Wechsel des Orts und beim
  // Laden eines ganzen Stands heißt ein fehlender Reiter nicht „geschlossen“; ein geholter Stand bleibt, wie er ist.
  const stepped = step(ws, a);
  const raw = a.type === 'remote' || stepped === ws ? stepped : IP.tidyInspect(a.type === 'inspectPlace' || GONE_SKIP.has(a.type) ? stepped : ws, stepped);
  const next00 = NEW_NOTE.has(a.type) && raw !== ws ? Ps.defaultAssignee(ws, raw) : raw;
  // V291 (F-273): Verweis-Punkte in Notizen und ihre Aufgaben zeigen denselben Stand (nicht beim Abgleich/Rückgängig)
  const next0 = NO_RULES.has(a.type) || next00 === ws ? next00 : NK.syncPoints(ws, next00, (w, id, d) => Sh.syncBoards(No.setState(w, id, d ? 'done' : 'open', {}), id));
  // F-218 (V92) / F-231 K10a (V129): Regel-Baukasten nach jeder Änderung (nicht beim Abgleich – das andere Gerät hat
  // sie schon angewandt – und nicht beim Zurückholen eines alten Stands, sonst lösen „Rückgängig“-Schritte Regeln aus)
  const next = NO_RULES.has(a.type) || next0 === ws ? next0 : RR.applyRules(ws, next0);
  // F-27: Fensterliste passend zu den Panels halten (leere Fenster fallen weg).
  // F-51: leerer Zusatz-Desk mit gespeicherten Layouts wechselt, statt wegzufallen.
  const done = a.type === 'remote' || next === ws ? next : RR.carryRun(next, Win.syncWindows(DL.rescueEmptyDesks(next)));
  // F-235 (V136): Live-Projekt in der Online-Demo nur zum Ansehen – zentral hier abgewiesen (Abgleich, Laden und
  // „Live-Projekt aktualisieren“ ausgenommen); beim Entwickeln ist der Schutz aus
  const kept = LIVE_FREE.has(a.type) ? done : Lv.keepLive(ws, done);
  // V328: gelöschte Prüfpunkte am Stand vermerken – nur bei Bedienung, nie beim Abgleich oder Laden eines Stands
  // F-278 (V333, Bauplan 1): Änderungszeit je Eintrag und Feld, Löschvermerke – nur bei Bedienung
  if (GONE_SKIP.has(a.type)) return kept;
  const tracked = PP.noteSlots(ws, joinTwins(spreadNames(ws, SS.trackPortals(ws, kept)))); // A524: Name und Kennung einer Collection überall gleich
  const marked = PL.markPruefGone(ws, keepLinks(ws, a.type === 'closeTab' ? SS.forgetClosed(ws, tracked, a.id, a.tab) : tracked)); // A503 (F-290): benannte Portale merken sich ihre Seiten
  return RR.carryRun(marked, stampChanges(ws, marked, Date.now())); // die Spur eines Knopf-/Regel-Laufs hängt am Stand
}
/** V328: Aktionen, die einen ganzen Stand übernehmen – dort fehlende Prüfpunkte sind nicht gelöscht. */
const GONE_SKIP = new Set<Action['type']>(['remote', 'replace', 'exchange']);
/** F-235 (V136): Aktionen, die das Live-Projekt trotz Schreibschutz ändern dürfen. */
// V303 (Regel: online muss alles richtig funktionieren; Kommentare gehören immer dem Anwender): Kommentare am
// Live-Projekt sind nie gesperrt – sie bleiben auch beim Aktualisieren (refreshLiveProject).
const LIVE_FREE = new Set<Action['type']>(['remote', 'replace', 'exchange', 'liveProject', 'commentAdd', 'commentEdit', 'commentDelete', 'commentPut']);

function step(ws: Workspace, a: Action): Workspace {
  switch (a.type) {
    case 'deskFrom':
    case 'deskCopy':
    case 'deviceName':
    case 'deviceDrop':
      return ws; // schon in deviceStep
    case 'add':
      return W.addPanel(ws, a.setup, a.area, a.id);
    case 'addArea':
      return a.url ? openInNewSlot(ws, a.setup, a.url, a.side, a.near) : W.addArea(ws, a.setup, a.side, a.near);
    case 'mergeSlot': {
      let next = mergeSlotTabs(ws, a.keep, a.others);
      for (const id of a.others) next = C.closePanel(next, id, a.setup);
      return next;
    }
    case 'remove':
      return a.setup ? C.closePanel(ws, a.id, a.setup) : W.removePanel(ws, a.id);
    case 'profile':
      return setProfile(ws, a.change);
    case 'focusRule':
      return F.setFocusRule(ws, a.rule);
    case 'restore':
      return C.restoreClosed(ws, a.setup, a.entry).ws;
    case 'rename':
      return W.renamePanel(ws, a.id, a.name);
    case 'setUrl': {
      // F-206: Adresse im Tab einer leeren Notiz → Notiz still verwerfen
      const p = ws.panels.find((x) => x.id === a.id);
      const t = p?.tabs.find((x) => x.id === p.activeTab);
      const next = W.navigatePanel(ws, a.id, a.url);
      return t?.note && !t.url && next !== ws ? No.dropIfEmpty(next, t.note) : next;
    }
    case 'newNote': {
      const made = a.kind === 'note' ? No.createNote(ws, {}, { by: a.by }) : No.createView(ws, a.kind, '');
      const r = No.openNoteIn(made.ws, a.panel, a.kind === 'note' ? { note: made.id } : { view: made.id });
      // V141 (K14 I3): „Neue Notiz“ im Portal liegt zusätzlich zum Tab im Eingang
      return r.result === 'opened' ? (a.kind === 'note' ? In.toInbox(r.ws, made.id, { by: a.by }) : r.ws) : ws;
    }
    case 'tabLeave':
      return No.leaveTab(ws, a.id, a.tab);
    case 'tabShow':
      if (a.doc) return No.showInTab(ws, a.id, a.tab, { doc: a.doc });
      if (a.folder) {
        // V348 (F-281 Schritt 3): aus der Library – zeigt der Tab eine Seite, kommt der Ordner in einen neuen Tab
        const pan = ws.panels.find((x) => x.id === a.id);
        const cur = pan?.tabs.find((x) => x.id === a.tab);
        if (pan && cur?.url) {
          const added = W.addTab(ws, a.id);
          const nt = added.panels.find((x) => x.id === a.id)?.activeTab;
          return added === ws || !nt ? ws : No.showInTab(added, a.id, nt, { folder: a.folder });
        }
        return No.showInTab(ws, a.id, a.tab, { folder: a.folder });
      }
      return a.view ? No.showInTab(ws, a.id, a.tab, { view: a.view }) : a.project ? No.showInTab(ws, a.id, a.tab, { project: a.project, projectView: a.projectView }) : ws;
    case 'tabProjectView':
      return No.tabProjectView(ws, a.id, a.tab, a.view);
    case 'openNote': {
      const r = No.openNoteIn(ws, a.panel, a.ref);
      return r.result === 'opened' ? r.ws : ws;
    }
    case 'history':
      return W.historyStep(ws, a.id, a.step);
    case 'home':
      return W.goHome(ws, a.id);
    case 'setHome':
      return W.setHome(ws, a.id);
    case 'embed':
      return W.setEmbed(ws, a.url, a.ok);
    case 'embedLearn':
      return W.learnBarred(ws, a.url);
    case 'addTab':
      return W.addTab(ws, a.id, a.url);
    case 'closeTab': {
      // F-206: leere Notiz still verwerfen; alles andere bleibt in der Library
      const t = ws.panels.find((p) => p.id === a.id)?.tabs.find((x) => x.id === a.tab);
      if (t && IP.isInspectTab(t)) return IP.closeInspectTab(ws, t.id);
      const cleared = t && !t.url ? No.dropIfEmpty(ws, t.note, t.id) : ws;
      if (cleared !== ws) return W.closeTab(cleared, a.id, a.tab);
      return C.closeTabRemember(ws, a.id, a.tab, (w) => W.closeTab(w, a.id, a.tab));
    }
    case 'tabNote': {
      const tab = ws.panels.find((p) => p.id === a.id)?.tabs.find((x) => x.id === a.tab);
      if (!tab || tab.url || tab.note || tab.view || tab.project || tab.doc || tab.folder || tab.inspect) return ws;
      const made =
        a.kind === 'note'
          ? No.createNote(ws, {}, { by: a.by, ...(a.noteId ? { id: a.noteId } : {}) })
          : No.createView(ws, a.kind, '', a.noteId ? { id: a.noteId } : {});
      const key = a.kind === 'note' ? 'note' : 'view';
      // V141 (K14 I3): neue Notiz im leeren Tab liegt zusätzlich im Eingang
      const base = a.kind === 'note' ? In.toInbox(made.ws, made.id, { by: a.by }) : made.ws;
      return {
        ...base,
        panels: base.panels.map((p) => (p.id === a.id ? { ...p, tabs: p.tabs.map((x) => (x.id === a.tab ? { ...x, [key]: made.id } : x)) } : p)),
      };
    }
    case 'focusBook':
      return FT.book(ws, a.id, a.min, a.now);
    case 'focusUnbook':
      return FT.unbook(ws, a.id, a.min);
    case 'teamBook':
      return TMR.bookTeam(ws, a.id, a.min, a.people, a.now, Ps.meId(ws));
    case 'teamUnbook':
      return TMR.unbookTeam(ws, a.id, a.min, a.people, Ps.meId(ws));
    case 'timerRuleAdd':
      return TMR.addTimerRule(ws, a.rule);
    case 'timerRuleChange':
      return TMR.changeTimerRule(ws, a.id, a.patch);
    case 'timeLog':
      return TSh.applyLog(ws, a.id, a.op, a.now);
    case 'clock':
      return TSh.applyClock(ws, a.op, a.now);
    case 'docAdd':
      return Dcs.addDoc(ws, a.doc, a.attachTo);
    case 'docRename':
      return Dcs.renameDoc(ws, a.id, a.name);
    case 'docPlace':
      return Dcs.placeDoc(ws, a.id, { project: a.project, task: a.task });
    case 'docRemove':
      return Dcs.removeDoc(ws, a.id);
    case 'docProjectMany':
      return DB.projectDocs(ws, a.ids, a.project).ws;
    case 'docAttachMany':
      return DB.attachDocs(ws, a.ids, a.note).ws;
    case 'docDetachMany':
      return DB.detachDocs(ws, a.ids).ws;
    case 'docsBack':
      return DB.restoreDocs(ws, a.before);
    case 'docSaved':
      return Dcs.savedDoc(ws, a.id, a).ws;
    case 'devLimit': {
      const out = { ...ws };
      if (a.v) out.devLimit = a.v;
      else delete out.devLimit;
      return out;
    }
    case 'lessonFromDev':
      return Gp.addItem(ws, a.pid, 'lessons', TSh.lessonOf(ws, a.row, a.id), undefined, a.now);
    case 'adoptEstimate':
      return TSh.adoptEstimate(ws, a.id, a.est, a.factor, a.now);
    case 'noteEdit': {
      const out = No.updateNote(ws, a.id, a.patch, { by: a.by });
      return a.patch.assignee === Ps.ME_ID ? Ps.ensureMe(out) : out;
    }
    case 'personAdd': {
      const r = Ps.addPerson(ws, a.name, a.kind, a.extra);
      if (!r) return ws;
      return a.assignTo ? Ps.assign(r.ws, a.assignTo, r.id, { by: a.by }) : r.ws;
    }
    case 'personEdit':
      return Ps.editPerson(ws, a.id, a.patch);
    case 'focusView':
      return FL.setFocusView(ws, a.view, a.on) ?? ws;
    case 'stageSet':
      return St.setStage(ws, a.desk, a.area).ws;
    case 'stageEdit':
      return St.editStage(ws, a.desk, a.patch);
    case 'stageRestore':
      return St.restoreStage(ws, a.desk, a.undo);
    case 'stageAll':
      return St.setAllDesks(ws, a.desk, a.on, a.share).ws;
    case 'stageAllRestore':
      return St.restoreAllDesks(ws, a.undo);
    case 'stageFetch': {
      const r = SF.fetchStage(ws, a.setup, a.prefer);
      return r.ok ? r.ws : ws;
    }
    case 'stageFetchRestore':
      return SF.restoreFetch(ws, a.undo);
    case 'projectAdd':
      // V147 (V140 offen): von Hand angelegte Projekte brauchen keine Umstellung – Merker gleich setzen, sonst entstünde beim
      // nächsten Laden überraschend eine Eisenhower-Matrix; Matrizen legt der Anwender selbst an (F-237)
      return Pj.addProject(ws, a.name, { ...a.extra, eisenInit: true })?.ws ?? ws;
    case 'projectCopyTasks': {
      let k = 0;
      const r = PCopy.copyTasks(ws, a.ids, a.target, { after: a.after, under: a.under, now: a.at, by: a.by, makeId: () => a.made[k++] ?? W.newId() });
      return r ? r.ws : ws;
    }
    case 'projectCopyUndo':
      return PCopy.undoCopy(ws, a.ids);
    case 'projectCopyRun': {
      let k = 0;
      const r = PRun.runCopy(ws, a.payload, a.target, { after: a.after, under: a.under, now: a.at, by: a.by, makeId: () => a.made[k++] ?? W.newId() });
      return r ? r.ws : ws;
    }
    case 'projectCopyRevert':
      return PRun.revertCopy(ws, a.undo);
    case 'projectEdit':
      return Pj.editProject(ws, a.id, a.patch);
    case 'scrum':
      return Sp.applyScrum(ws, a.op);
    case 'scrumTime':
      return Se.setScrumTime(ws, a.pid, a.key, a.value);
    case 'scrumMeet':
      return Se.moveScrumEvent(ws, a.pid, a.sid, a.key, a.patch);
    case 'projectRemove':
      return Pj.removeProject(ws, a.id)?.ws ?? ws;
    case 'projectRestore':
      return Pj.undoRemoveProject(ws, a.undo);
    case 'noteProject':
      return Pj.setNoteProject(ws, a.id, a.project);
    case 'pspAdd':
      return Psp.addPspTask(ws, a.project, a.title, { id: a.note, after: a.after, under: a.under, by: a.by })?.ws ?? ws;
    case 'pspMove':
      return Psp.movePsp(ws, a.project, a.id, a.by);
    case 'pspShift': {
      const r = a.out ? Psp.outdentPsp(ws, a.project, a.id) : Psp.indentPsp(ws, a.project, a.id);
      return r.ok ? r.ws : ws;
    }
    case 'taskPlan':
      return Sc.setTaskPlan(ws, a.id, a.plan);
    case 'baselineSave':
      return Bl.saveBaseline(ws, a.project, a.at)?.ws ?? ws;
    case 'baselineSet':
      return Bl.setBaseline(ws, a.project, a.b);
    case 'deskBind':
      return a.project ? Dp.bindDesk(ws, a.win, a.project) : Dp.unbindDesk(ws, a.win);
    case 'deskAssign':
      return Dp.setAssign(ws, a.win, a.on);
    case 'deskOwn': {
      // PD2 „Eigener Desk“: neuer Desk mit dem Standard-Layout, gleich an das Projekt gebunden
      const made = a.std ? DL.addDeskWith(ws, a.win, a.std) : Win.addDesk(ws, a.win, W.newPanel(`Portal ${ws.nextNumber}`));
      const bound = Dp.bindDesk(made, a.win, a.project);
      // V119 (F-230 Trello): das Kanban-Sheet des importierten Boards gleich in einem Pad des neuen Desks
      return a.sheet ? Pd.openSheetInPad(bound, a.win, a.sheet).ws : bound;
    }
    case 'wheelPrefs':
      return Wo.setWheel(ws, a.wheel, a.prefs);
    case 'calRegion':
      return Cal.setRegion(ws, a.region, a.project);
    case 'calFree':
      return a.remove ? Cal.removeFree(ws, a.day, a.project) : (Cal.addFree(ws, a.day, a.name, a.project) ?? ws);
    case 'calSet':
      return Cal.restoreCalendar(ws, a.cal, a.project);
    case 'calOwn':
      return Cal.setOwnCalendar(ws, a.project, a.on);
    case 'exchange':
      return ensureAll(a.ws); // V140 (F-237 H8)
    case 'taskPreds': {
      const r = Gt.setPreds(ws, a.project, a.id, a.links);
      return r.ok ? r.ws : ws;
    }
    case 'fbAdd':
      return Fb.addFeedback(ws, a.v, { id: a.id, now: new Date(a.at) })?.ws ?? ws;
    case 'fbEdit':
      return Fb.editFeedback(ws, a.id, a.patch);
    case 'crm':
      return Crm.crmEdit(ws, a.o, new Date(a.at));
    case 'dcAdd':
      return Dc.addDecision(ws, { title: a.title, projectId: a.projectId }, { id: a.id, ids: a.ids, now: new Date(a.at), names: { criterion: (n) => a.names.criterion[n - 1] ?? `${n}`, option: (n) => a.names.option[n - 1] ?? `${n}` } })?.ws ?? ws;
    case 'dcExample': {
      const ids = [...a.ids];
      return Dc.addExample(ws, a.which, { id: a.id, newId: () => ids.shift() ?? `${a.id}-${ids.length}`, projectId: a.projectId, now: new Date(a.at) })?.ws ?? ws;
    }
    case 'dc':
      return Dc.editDecision(ws, a.id, a.o, new Date(a.at));
    case 'dcRemove':
      return Dc.removeDecision(ws, a.id)?.ws ?? ws;
    case 'dcRestore':
      return Dc.undoRemoveDecision(ws, a.undo);
    case 'fbState':
      return Fb.setFeedbackState(ws, a.id, a.state, { why: a.why, by: a.by });
    case 'fbMark':
      return Fb.addMark(ws, a.id, a.kind, a.text, { by: a.by });
    case 'fbList':
      return Fb.setFeedbackList(ws, a.list);
    case 'fbTo':
      return Fb.forwardFeedback(ws, a.id, a.to, { from: a.from, to: a.toName }, { by: a.by });
    case 'fbRemove':
      return Fb.removeFeedback(ws, a.id)?.ws ?? ws;
    case 'fbRestore':
      return Fb.undoRemoveFeedback(ws, a.undo);
    case 'steerAdd':
      return Rk.addSteer(ws, a.project, a.kind, { title: a.title, text: a.text }, { id: a.id, now: a.at, by: a.by })?.ws ?? ws;
    case 'riskEdit':
      return Rk.editRisk(ws, a.id, a.patch);
    case 'form':
      // F-253 Schritt 2 (V226): Gliederung einer Vorlage (outline.ts)
      return Ol.isOutlineAction(a.op) ? Ol.applyOutline(ws, a.op) : Fk.applyForm(ws, a.op);
    case 'changeEdit':
      return Rk.editChange(ws, a.id, a.patch);
    case 'changeDecide':
      return Rk.decideChange(ws, a.id, a.state, { text: a.text, who: a.who, now: a.at });
    case 'steerTask':
      return Rk.makeTask(ws, a.id, { id: a.task, now: a.at, by: a.by })?.ws ?? ws;
    case 'fbBecome':
      return Rk.becomeFromFeedback(ws, a.id, a.kind, { id: a.note, label: a.label, now: a.at, by: a.by })?.ws ?? ws;
    case 'fbBecomeUndo':
      return Rk.undoBecome(ws, a.undo);
    case 'dcPrepare':
      return Pr.prepareDecision(ws, a.from, prepareTexts(a.names), { id: a.id, ids: a.ids, now: new Date(a.at) })?.ws ?? ws;
    case 'fbBecomeDecision':
      return Pr.becomeDecision(ws, a.id, prepareTexts(a.names), { id: a.decision, ids: a.ids, label: a.label, now: a.at, by: a.by })?.ws ?? ws;
    case 'fbBecomeDecisionUndo':
      return Pr.undoBecomeDecision(ws, a.undo);
    case 'fbAskEase':
      return Fb.setAskEase(ws, a.on);
    case 'liveProject':
      return ensureAll(Lv.refreshLiveProject(ws, a.at ?? Date.now()));
    case 'liveCopy': {
      // F-235 (V136): Besucher der Demo legen eine eigene, bearbeitbare Kopie an
      const r = Lv.copyLiveProject(ws, a.at ?? Date.now());
      return ensureAll(r.ws);
    }
    case 'sampleProject':
      // V134 (F-233): Beispiel nach Kennung (ohne = ColorGentlemen wie bisher)
      return Sm.toggleSample(ws, a.key, a.on);
    case 'sampleRefresh':
      return SRf.refreshSample(ws, a.key, a.at).ws;
    case 'sampleRefreshUndo':
      return SRf.undoRefreshSample(ws, a.undo);
    case 'personRemove':
      return Ps.removePerson(ws, a.id)?.ws ?? ws;
    case 'personRestore':
      return Ps.undoRemovePerson(ws, a.undo);
    case 'noteAssign':
      return Ps.assign(ws, a.id, a.person, { by: a.by });
    case 'noteDelegate':
      return Ps.delegate(ws, a.id, a.person, { by: a.by });
    case 'noteLink':
      return NS.linkSource(ws, a.id, { url: a.url, title: a.title, ...(a.at ? { at: a.at } : {}) }, () => a.sid, { by: a.by }).ws;
    case 'noteUnlink':
      return NS.unlinkSource(ws, a.id, a.index, { by: a.by }).ws;
    case 'noteLinkMany':
      return NS.linkMany(ws, a.ids, a.source, { by: a.by }).ws;
    case 'noteUnlinkMany':
      return NS.unlinkMany(ws, a.ids, a.source, { by: a.by }).ws;
    case 'noteArchiveMany':
      return NB.archiveNotes(ws, a.ids, { by: a.by }).ws;
    case 'noteProjectMany':
      return NB.projectNotes(ws, a.ids, a.project).ws;
    case 'notesBack':
      return NB.restoreNotes(ws, a.before);
    case 'noteSourcesBack':
      return NS.sourcesBack(ws, a.back, { by: a.by });
    case 'noteRelink':
      return NS.restoreLink(ws, a.id, a.index, a.link, { by: a.by });
    case 'noteSpot':
      return NS.setLinkSpot(ws, a.id, a.index, a.at, { by: a.by });
    case 'sourceRevive':
      return NS.reviveSource(ws, a.link);
    case 'noteForPage': {
      // V93 (Q4): „+ Neue Notiz zu dieser Seite“ – Notiz mit Verbindung; öffnet die App danach im Pad
      // V274 (F-267, Regel wie padNote/padOpen): eine neue Notiz von Hand ist ein Entwurf bis „Speichern“ – bleibt sie
      // leer, verschwindet sie beim Schließen still (die Verbindung zur Seite allein macht sie nicht „voll“)
      // V312 (F-274): Markierung als Zitat (erste Zeile bleibt frei), Stelle an der Quelle, Notizblock „Recherche“ je Projekt
      const init = { unsaved: true, ...(a.quote ? { text: RCH.quoteNoteText(a.quote) } : {}), ...(a.view ? { project: a.project && (ws.projects ?? []).some((p) => p.id === a.project) ? a.project : undefined } : {}) };
      if (a.view && !init.project) delete init.project;
      const made = No.createNote(ws, init, { by: a.by, id: a.note });
      const linked = NS.linkSource(made.ws, a.note, { url: a.url, title: a.title, ...(a.at ? { at: a.at } : {}) }, () => a.sid, { by: a.by }).ws;
      return a.view ? RCH.intoResearch(linked, a.note, a.project, a.view) : linked;
    }
    case 'noteLinkSpot':
      return NS.linkSource(ws, a.note, { url: a.url, title: a.title, at: a.at }, () => a.sid, { by: a.by }).ws;
    case 'noteForward':
      return No.markForwarded(ws, a.id, a.to, { by: a.by });
    case 'noteState':
      // V86 (K2): Kanbans ziehen nach
      return Sh.syncBoards(No.setState(ws, a.id, a.state, { by: a.by }, a.reason), a.id);
    case 'sheetDone':
      return Sh.toggleDone(ws, a.note, a.here, { by: a.by });
    case 'taskCheck':
      return TD.checkTask(ws, a.note, a.here, { by: a.by })?.ws ?? ws;
    case 'taskPostpone':
      return TD.postponeTask(ws, a.note, a.today, { by: a.by })?.ws ?? ws;
    case 'taskUncheck':
      return TD.uncheckTask(ws, a.before);
    case 'taskCheckMany':
      return TD.checkTasks(ws, a.items, { by: a.by }).ws;
    case 'taskPostponeMany':
      return TD.postponeTasks(ws, a.notes, a.today, { by: a.by }).ws;
    case 'taskUncheckMany':
      return TD.uncheckTasks(ws, a.before);
    case 'taskPatchMany':
      return TD.patchTasks(ws, a.notes, a.patch, { by: a.by }).ws;
    case 'sheetAdd':
      return Sh.addTask(ws, a.view, a.title, { by: a.by, id: a.note, col: a.col, index: a.index, ...(a.body ? { body: a.body } : {}), ...(a.bodyMd ? { bodyMd: true } : {}) })?.ws ?? ws;
    case 'sheetShift':
      return No.viewById(ws, a.view)?.kind === 'eisenhower' ? Sh.shiftInQuad(ws, a.view, a.note, a.by < 0 ? -1 : 1) : Sh.shiftIn(ws, a.view, a.note, a.by);
    case 'sheetRemove':
      return No.removeFromView(ws, a.note, a.view, { by: a.by });
    case 'sheetRestore':
      return { ...ws, noteViews: No.viewsOf(ws).map((v) => (v.id === a.view.id ? a.view : v)) };
    case 'sheetMoveTo': {
      const r = Sh.moveToSheet(ws, a.note, a.from, a.to, { by: a.by }, a.at);
      return r.ok ? r.ws : ws;
    }
    case 'cardMove': {
      const r = Sh.moveCard(ws, a.view, a.note, a.col, a.index, { by: a.by, from: a.from });
      return r.ok ? r.ws : ws;
    }
    case 'colAdd': {
      const r = No.addColumn(ws, a.view, a.name, { makeId: () => a.col });
      return r.ok ? r.ws : ws;
    }
    case 'colRename':
      return No.renameColumn(ws, a.view, a.col, a.name);
    case 'colMove':
      return No.moveColumn(ws, a.view, a.col, a.index);
    case 'colRemove': {
      const r = No.removeColumn(ws, a.view, a.col);
      return r.ok ? r.ws : ws;
    }
    case 'colState':
      return Sh.setColState(ws, a.view, a.col, a.state);
    case 'colWip':
      return Sh.setWip(ws, a.view, a.col, a.wip);
    case 'colColor':
      return CL.setColColor(ws, a.view, a.col, a.color);
    case 'sheetReview':
      return No.updateView(ws, a.view, { review: a.on });
    // V128 (F-231 K12): Stern
    case 'sheetStar':
      return No.updateView(ws, a.view, { star: a.on });
    // V286: Sheet in „Alle Aufgaben“ zeigen oder nicht
    case 'sheetNotAll':
      return No.updateView(ws, a.view, { notAll: a.on });
    case 'padStarOpen':
      return Sr.openStarred(ws, a.id, a.sheet, idSeq(a.ids)).ws;
    case 'colSort':
      return Sh.sortCol(ws, a.view, a.col, a.by);
    case 'colMoveAll':
      return Sh.moveAllCards(ws, a.view, a.col, a.to, { by: a.by });
    case 'colArchive': {
      const r = KM.archiveColumn(ws, a.view, a.col);
      return r.ok ? r.ws : ws;
    }
    case 'colRestore': {
      const r = KM.restoreColumn(ws, a.view, a.col);
      return r.ok ? r.ws : ws;
    }
    case 'colCopy': {
      let k = 0;
      const r = KM.copyColumn(ws, a.view, a.col, a.name, { by: a.by, makeId: () => (k++ ? W.newId() : a.id) });
      return r.ok ? r.ws : ws;
    }
    case 'colToSheet':
      return KM.moveColumnCards(ws, a.view, a.col, a.to, { by: a.by }).ws;
    case 'cardCopy':
      return KM.copyCard(ws, a.note, a.view, { to: a.to, col: a.col, index: a.index, keep: a.keep, title: a.title, asTemplate: a.asTemplate, by: a.by, id: a.id })?.ws ?? ws;
    case 'cardArchive':
      return KM.archiveCard(ws, a.note, { by: a.by });
    case 'cardMirror': {
      const r = Mi.mirrorCard(ws, a.note, a.to, { col: a.col, by: a.by, colState: Sh.colStateOf });
      return r.ok ? r.ws : ws;
    }
    case 'cardUnmirror':
      return Mi.unmirror(ws, a.view, a.note, { by: a.by });
    case 'sprintPull':
      return Pk.pullSprintStories(ws, a.sheet, a.ids, { by: a.by, colState: Sh.colStateOf }).ws;
    case 'sprintUnpull':
      return Pk.unpullSprintStories(ws, a.sheet, a.ids, { by: a.by });
    case 'cardMakeHome':
      return Mi.makeHome(ws, a.view, a.note);
    case 'cardRestore':
      return KM.restoreCard(ws, a.view, a.note, { by: a.by });
    case 'cardTemplate':
      return KM.setTemplate(ws, a.note, a.on);
    case 'commentAdd':
      return Cm.addComment(ws, a.id, a.text, { by: a.by, cid: a.cid })?.ws ?? ws;
    case 'commentEdit':
      return Cm.editComment(ws, a.id, a.cid, a.text);
    case 'commentDelete':
      return Cm.deleteComment(ws, a.id, a.cid);
    case 'commentPut':
      return Cm.putComment(ws, a.id, a.ev);
    case 'commentsSeen':
      return Cm.markCommentsSeen(ws, a.id, a.person ?? Ps.meId(ws));
    case 'commentSeen':
      return Cm.setCommentSeen(ws, a.id, a.cid, a.person ?? Ps.meId(ws), a.on);
    case 'commentDone':
      return Cm.setCommentDone(ws, a.id, a.cid, a.person ?? Ps.meId(ws), a.on);
    case 'mentionsAllSeen': {
      const me = a.person ?? Ps.meId(ws);
      let out = ws;
      for (const m of Cm.mentionsFor(ws, me, { name: a.person ? undefined : ws.profile?.name, own: true, open: true })) if (!m.seen) out = Cm.setCommentSeen(out, m.note, m.cid, me, true);
      return out;
    }
    case 'mailIn':
      return Mb.applyReplies(ws, a.replies).ws;
    case 'dayBoards':
      // V321 (F-276): erst die Verteilpläne nachführen, dann die Tagesboards
      return Pn.morning(ws, a.now, { by: a.by, now: a.now });
    case 'planApply': {
      const r = Pn.computePlan(ws, a.ids, a.settings, a.view ? (No.viewById(ws, a.view)?.plan?.tasks ?? {}) : {});
      return Pn.applyResult(ws, r, a.settings, { view: a.view, save: a.save, now: a.now, today: a.today, by: a.by }).ws;
    }
    case 'planUndo':
      return Pn.undoApply(ws, a.undo, { by: a.by });
    case 'planDrop':
      return Pn.dropPlan(ws, a.view);
    case 'planClear':
      return Pn.clearDates(ws, a.view, { by: a.by }).ws;
    case 'dayPull':
      return Db.pullNext(ws, a.board, { now: a.now, ...(a.by ? { by: a.by } : {}) })?.ws ?? ws;
    case 'dayPullUndo':
      return Db.undoPull(ws, a.undo, a.by ? { by: a.by } : {});
    case 'dayBoardsSet':
      return Db.setDayBoards(ws, a.view, a.on);
    case 'tagColor':
      return Tg.setTagColor(ws, a.tag, a.color);
    case 'docColor':
      return a.kind ? DLook.setDocColor(ws, a.kind, a.color) : DLook.resetDocColors(ws);
    case 'tagCreate':
      return Tg.createTag(ws, a.tag, a.color).ws;
    case 'tagRename':
      return Tg.renameTag(ws, a.from, a.to).ws;
    case 'tagRemoveIn':
      return Tg.removeTagIn(ws, a.view, a.tag).ws;
    case 'tagHide':
      return Tg.setHidden(ws, a.view, a.tag, a.hide);
    case 'noteTags': {
      const tags = Tg.normalizeTags(ws, a.tags);
      return No.updateNote(ws, a.id, { tags: tags.length ? tags : undefined }, { by: a.by });
    }
    case 'noteCover':
      return Cv.setCover(ws, a.id, a.cover, { by: a.by });
    case 'fieldAdd':
      return CFd.addField(ws, a.view, a.name, a.fieldType, { id: a.id, onCard: a.onCard })?.ws ?? ws;
    case 'fieldEdit':
      return CFd.updateField(ws, a.view, a.field, { name: a.name, onCard: a.onCard });
    case 'fieldMove':
      return CFd.moveField(ws, a.view, a.field, a.dir);
    case 'fieldRemove':
      return CFd.removeField(ws, a.view, a.field).ws;
    case 'optionAdd':
      return CFd.addOption(ws, a.view, a.field, a.name, a.color, { id: a.id })?.ws ?? ws;
    case 'optionEdit':
      return CFd.updateOption(ws, a.view, a.field, a.option, { name: a.name, color: a.color });
    case 'optionMove':
      return CFd.moveOption(ws, a.view, a.field, a.option, a.dir);
    case 'optionRemove':
      return CFd.removeOption(ws, a.view, a.field, a.option).ws;
    case 'fieldValue': {
      const def = CFd.fieldById(No.viewById(ws, a.view), a.field);
      return def ? CFd.setFieldValue(ws, a.id, def, a.value, { by: a.by }) : ws;
    }
    case 'charterEdit':
      return Gp.editCharter(ws, a.id, a.patch);
    case 'layoutEdit':
      return Gp.editLayout(ws, a.id, a.patch);
    case 'layoutTemplate':
      if (a.op === 'save') return Gp.saveLayoutTemplate(ws, a.pid, a.id)?.ws ?? ws;
      if (a.op === 'apply') return Gp.applyLayoutTemplate(ws, a.pid, a.id);
      if (a.op === 'remove') return Gp.removeLayoutTemplate(ws, a.id)?.ws ?? ws;
      return Gp.restoreLayoutTemplate(ws, a.t as Parameters<typeof Gp.restoreLayoutTemplate>[1], a.index);
    case 'watch':
      return Wt.setWatch(ws, a.target, a.on);
    case 'vote':
      return CFd.toggleVote(ws, a.id, a.person);
    case 'boardVotes':
      return CFd.setBoardVotes(ws, a.view, a.on);
    case 'boardCovers':
      return { ...ws, noteViews: (ws.noteViews ?? []).map((v) => (v.id !== a.view ? v : a.show ? (({ noCovers: _n, ...r }) => (void _n, r))(v) : { ...v, noCovers: true as const })) };
    case 'cardFromTpl':
      return KM.cardFromTemplate(ws, a.tpl, a.view, a.col, { by: a.by, id: a.id, top: a.top })?.ws ?? ws;
    case 'matrixTake':
      return Sh.takeIntoMatrix(ws, a.view, a.ids);
    case 'matrixIds':
      return Sh.setMatrixIds(ws, a.view, a.ids);
    case 'quadSet':
      return Sh.setQuad(ws, a.view, a.note, a.q, { by: a.by });
    case 'checkToTask':
      return Sh.checklistToTask(ws, a.note, a.index, a.view, { by: a.by, id: a.id })?.ws ?? ws;
    case 'taskRename':
      return Sh.renameTask(ws, a.note, a.title, { by: a.by });
    case 'reviewOk':
      return Sh.syncBoards(No.confirmReview(ws, a.note, { by: a.by }), a.note);
    case 'noteDraft': {
      const out = No.setDraft(ws, a.id, a.patch, { by: a.by });
      return a.patch.assignee === Ps.ME_ID ? Ps.ensureMe(out) : out;
    }
    case 'noteSave':
      return No.saveDraft(ws, a.id, { by: a.by });
    case 'noteDiscard': {
      // V93: Sources, die nur für diese neue Notiz angelegt wurden (auf aktiver Seite verknüpft), fallen mit weg
      const n = No.noteById(ws, a.id);
      const out = No.discardDraft(ws, a.id)?.ws ?? ws;
      return n?.unsaved && n.sources?.length ? NS.pruneNoteSources(out, n.sources.map((l) => l.id)) : out;
    }
    case 'noteUndoDiscard':
      return No.undoDiscard(ws, a.undo, { by: a.by });
    case 'notePointsLink':
      return NK.linkNotePoints(ws, a.id, a.links, { by: a.by });
    case 'notePointsBack':
      return NK.unlinkNotePoints(ws, a.id, a.back, { by: a.by });
    case 'noteDelete':
      return No.deleteNote(ws, a.id, { keepChildren: a.keepChildren })?.ws ?? ws;
    case 'noteRestore':
      return No.restoreNotes(ws, a.undo, { by: a.by });
    case 'padNew': {
      const v = No.createView(ws, 'block', No.defaultViewName(ws, 'block'), { id: a.sheet });
      const made = Pd.createPad(v.ws, a.desk, [a.sheet], { id: a.id, place: a.place }).ws;
      return a.filler ? { ...made, pads: made.pads?.map((p) => (p.id === a.id ? { ...p, filler: true as const } : p)) } : made;
    }
    case 'layoutUndo':
      return LU.restoreLayout(ws, a.snap);
    case 'padPlace':
      return Pd.setPlace(W.untilePad(ws, a.desk, a.id), a.desk, a.id, a.place);
    case 'padTile':
      return W.tilePad(ws, a.setup, a.id, a.near, a.side);
    case 'taskStage': {
      const next = TS.setTaskStage(ws, a.desk, a.stage).ws;
      return a.key && a.tree !== undefined ? NL.inRealm(next, a.desk, 'tasks', (w) => NT.setNoteTree(w, a.desk, a.tree ?? null, a.key!)) : next;
    }
    case 'noteTree':
      return a.realm === 'tasks' ? NL.inRealm(ws, a.desk, 'tasks', (w) => NT.setNoteTree(w, a.desk, a.tree, a.key)) : NT.setNoteTree(ws, a.desk, a.tree, a.key);
    case 'notesSwitch':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => NL.switchNotesLayout(w, a.desk, a.id));
    case 'notesAdd':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => NL.addNotesLayout(w, a.desk, a.from, { key: a.key, name: a.name, id: a.id }));
    case 'notesCopy':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => NL.copyNotesLayout(w, a.desk, a.id));
    case 'notesLoad':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => addLoadedLayout(w, a.desk, a.layout, { id: a.id, name: a.name }));
    case 'notesUnload':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => unloadLayout(w, a.desk, a.id));
    case 'notesRename':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => NL.renameNotesLayout(w, a.desk, a.id, a.name));
    case 'notesDelete':
      return NL.inRealm(ws, a.desk, a.realm ?? 'notes', (w) => NL.deleteNotesLayout(w, a.desk, a.id).ws);
    case 'notesRestore':
      return NL.inRealm(ws, a.deleted.desk, a.realm ?? 'notes', (w) => NL.restoreNotesLayout(w, a.deleted));
    case 'padRaise':
      return Pd.raisePad(ws, a.id);
    case 'padDock':
      return Pd.dockPad(ws, a.id, a.on);
    case 'padDockAll':
      return Pd.dockAll(ws, a.desk, a.on);
    case 'padNotes':
      return Pd.setNotesOnly(ws, a.ids, a.on);
    case 'padTasks':
      return Pd.setTasksOnly(ws, a.ids, a.on);
    case 'dockSet':
      return Pd.setDock(ws, a.desk, { w: a.w, folded: a.folded });
    case 'dockOff':
      return Pd.setDockOff(ws, a.desk, a.off);
    case 'padShow':
      return Pd.showSheet(ws, a.id, a.sheet);
    case 'padRecent':
      return Pd.touchRecent(ws, a.id, { note: a.note, sheet: a.sheet });
    case 'padAddSheet': {
      const v = a.kind === 'kanban' && a.tpl ? BT.createBoard(ws, a.tpl, { id: a.sheet }) : No.createView(ws, a.kind, No.defaultViewName(ws, a.kind), { id: a.sheet });
      const r = Pd.addSheet(v.ws, a.id, a.sheet);
      return r.ok ? Pd.raisePad(r.ws, a.id) : ws;
    }
    case 'padMoveSheet':
      return Pd.moveSheet(ws, a.id, a.sheet, a.to);
    case 'padTearOut':
      return Pd.tearOut(ws, a.desk, a.sheet, { id: a.id, place: a.place, notes: a.notes });
    case 'padTakeSheet': {
      const r = Pd.addSheet(ws, a.id, a.sheet);
      return r.ok ? Pd.raisePad(r.ws, a.id) : ws;
    }
    case 'padZen':
      return Pd.openZenPad(ws, a.desk, a);
    case 'padEmptySwap': {
      // F-241 (V171): leeres Sheet umwandeln bzw. Vorhandenes holen
      const r = ES.replaceEmpty(ws, a.id, a.sheet, a.choice);
      return r.ok ? Pd.raisePad(r.ws, a.id) : ws;
    }
    case 'padEmptyUndo':
      return ES.undoEmpty(ws, a.undo) ?? ws;
    case 'padCloseSheet':
      return Pd.closeSheet(ws, a.id, a.sheet);
    case 'padLoad':
      return loadPad(ws, a.file, a.at);
    case 'padUnload':
      return unloadPad(ws, a.id);
    case 'slotUnload':
      return unloadSlot(ws, a.undo);
    case 'padClose':
      return Pd.closePad(ws, a.id);
    case 'padToDesk':
      return Pd.dropFillers(Pd.movePadToDesk(ws, a.id, a.desk, a.place), [a.desk]);
    case 'padRestore':
      return Pd.restorePad(ws, a.undo);
    case 'padRestoreSheet':
      return Pd.restoreSheet(ws, a.undo);
    case 'padRenameSheet':
      return a.name.trim() ? Pd.keepFiller(No.updateView(ws, a.sheet, { name: a.name.trim() }), a.sheet) : ws;
    case 'padNote': {
      // F-213: neue Note im Pad ist Entwurf, bis sie gespeichert wird
      const made = No.createNote(ws, { unsaved: true }, { by: a.by, id: a.note });
      const r = No.placeNote(made.ws, a.note, { view: a.sheet });
      // V141 (K14 I3): Dock-Notiz (Knopf im Pad) landet zusätzlich im Eingang
      return r.ok ? Pd.raisePad(a.inbox && a.sheet !== In.INBOX_ID ? In.toInbox(r.ws, a.note, { by: a.by }) : r.ws, a.id) : ws;
    }
    case 'inboxCapture':
      return In.captureToInbox(ws, a.text, { id: a.note, by: a.by })?.ws ?? ws;
    case 'inkCapture':
      return Ink.captureInk(ws, a.att, { id: a.note, by: a.by, title: a.title }).ws;
    case 'inboxDrop': {
      // Rückgängig nach dem Gedankenparkplatz: Notiz wieder ganz weg
      return No.deleteNote(ws, a.note)?.ws ?? ws;
    }
    case 'inboxToProject':
      return In.inboxToProject(ws, a.note, a.project, { by: a.by });
    case 'inboxFromProject':
      return In.undoInboxToProject(ws, a.note, a.project, { by: a.by });
    case 'padOpen':
      return padOpenResult(ws, { desk: a.desk, ref: a.ref, ids: a.ids, own: a.own, area: a.area }).ws;
    case 'padCreate':
      return padOpenResult(ws, { desk: a.desk, create: a.kind, ids: a.ids, by: a.by, tpl: a.tpl, own: a.own, area: a.area }).ws;
    case 'tplFromBoard': {
      const r = BT.templateFromBoard(ws, a.view, a.name, { id: a.id });
      return r.ok ? r.ws : ws;
    }
    case 'tplAdd': {
      const r = BT.addTemplate(ws, a.tpl, { id: a.id });
      return r.ok ? r.ws : ws;
    }
    case 'tplRename':
      return BT.renameTemplate(ws, a.id, a.name);
    case 'tplDelete':
      return BT.deleteTemplate(ws, a.id)?.ws ?? ws;
    case 'tplRestore':
      return BT.restoreTemplate(ws, a.undo);
    case 'selectTab':
      return W.selectTab(ws, a.id, a.tab);
    case 'moveTab':
      return W.moveTab(ws, a.id, a.tab, a.to);
    case 'swap':
      return W.swapPanels(ws, a.setup, a.a, a.b);
    case 'drop':
      return W.dropSlot(ws, a.setup, a.id, a.target, a.zone);
    case 'setLayout':
      return W.setLayout(ws, a.setup, a.tree);
    case 'setSize':
      return W.setPanelSize(ws, a.setup, a.id, a.w, a.h, a.min);
    case 'resetPanel':
      return W.resetPanel(ws, a.setup, a.id, a.min);
    case 'distribute':
      return W.distribute(ws, a.setup);
    case 'savePreferred':
      return W.savePreferred(ws, a.setup);
    case 'clearPreferred':
      return W.clearPreferred(ws, a.setup);
    case 'resetLayout':
      return W.resetLayout(ws, a.setup);
    case 'stackFront':
      return a.near ? W.setStackFront(W.fromDock(ws, a.setup, a.id, a.near), a.setup, a.id) : W.setStackFront(ws, a.setup, a.id, deskOver(ws, a.setup.win) === 'dock'); // A541 (P17): sonst scrollt der Desk dorthin
    case 'portalUndock':
      return W.fromDock(ws, a.setup, a.id, a.near);
    case 'portalDock':
      return W.toDock(ws, a.setup, [a.id]) ?? ws;
    case 'stackStep':
      return W.stepStack(ws, a.setup, a.area, a.step);
    case 'renameArea':
      return W.renameArea(ws, a.setup, a.area, a.name);
    case 'portalSetOpen':
      return SS.openSet(ws, a.setup, a.id, a.max, a.near);
    case 'portalSetAt':
      return PP.placeSet(ws, a.setup, a.id, a.spot, { blank: a.blank, drop: a.drop })?.ws ?? ws;
    case 'portalSetNew':
      return PP.newSetAt(ws, a.setup, a.id, a.name, a.spot, a.drop);
    case 'portalSet':
      return SS.editSet(ws, a.edit);
    case 'ensureAreas':
      return W.ensureAreaNames(ws, a.setup);
    case 'setLines':
      return W.setLines(ws, a.cls, a.orientation, a.lines);
    case 'saveBookmark':
      return B.saveBookmark(ws, a.bookmark);
    case 'deleteBookmark':
      return B.deleteBookmark(ws, a.id);
    case 'moveBookmark':
      return B.moveBookmark(ws, a.id, a.to, a.category);
    case 'dropBookmark':
      return B.dropBookmark(ws, a.id, a.target);
    case 'toggleBookmarkPanel':
      return B.toggleBookmarkPanel(ws, a.id, a.panel);
    case 'sendNewSlot':
      return openInNewSlot(ws, a.setup, a.url);
    case 'openBookmark':
      return B.openBookmark(ws, a.panel, a.url).ws;
    case 'addCategory':
      return B.addCategory(ws, a.id, a.name);
    case 'renameCategory':
      return B.renameCategory(ws, a.id, a.name);
    case 'deleteCategory':
      return B.deleteCategory(ws, a.id);
    case 'restoreCategory':
      return B.restoreCategory(ws, a.before);
    case 'moveCategory':
      return B.moveCategory(ws, a.id, a.to);
    case 'importBookmarks':
      return applyImport(ws, a.plan, W.newId, a.from);
    case 'sortInto':
      return sortInto(ws, a.ids, a.name, W.newId);
    case 'sortAll':
      return sortAll(ws, W.newId);
    case 'sortRename':
      return setSortRename(ws, a.builtin, a.name);
    case 'addSamples':
      return B.addSamples(ws, W.newId).ws;
    case 'rulerAll':
      return W.toggleRulerAll(ws);
    case 'rulerPanel':
      return W.toggleRulerPanel(ws, a.id);
    case 'panelLink':
      return setLinkTo(ws, a.id, a.to);
    case 'panelReload':
      return W.setPanelReload(ws, a.id, a.min);
    case 'devPanel':
      return W.toggleDevPanel(ws, a.id, a.color);
    case 'devView':
      return W.setDevView(ws, a.id, { device: a.device, turned: a.turned, scale: a.scale, grid: a.grid, inspect: a.inspect, inspectW: a.inspectW, color: a.color });
    case 'inspectOpen': {
      const on = W.setDevView(ws, a.id, { inspect: ws.panels.find((p) => p.id === a.id)?.devView?.inspect ?? 'elements' });
      return a.beside ? (IP.openBeside(on, a.setup, a.id) ?? on) : on;
    }
    case 'inspectPlace': {
      if (!a.beside) return IP.leaveBeside(ws, a.setup.win ?? '');
      // alle untersuchten Portale dieses Desks ziehen mit, vorn liegt das gewünschte
      const ids = [...IP.inspectedIn(ws, a.setup.win ?? '').map((p) => p.id).filter((id) => id !== a.id), a.id];
      return [a.id, ...ids].reduce((w, id) => IP.openBeside(w, a.setup, id) ?? w, ws);
    }
    case 'pause':
      return setPause(ws, a.minutes);
    case 'keepPanel':
      return toggleKeep(ws, a.id);
    case 'pauseShown':
      return setPauseShown(ws, a.minutes);
    case 'keepTab':
      return toggleKeepTab(ws, a.id, a.tab);
    case 'keepSources':
      return setSourcesKeep(ws, a.ids, a.keep);
    case 'bulkSources':
      return B.bulkSources(ws, a.ids, a.change).ws;
    case 'restoreSources':
      return B.restoreSources(ws, a.before, a.order);
    case 'zoomPanel':
      return setZoom(ws, a.id, a.zoom);
    case 'fitPanel':
      return setFit(ws, a.id, a.fit, a.zoom);
    case 'engine':
      return setEngine(ws, a.id);
    case 'rulerStyle':
      return W.setRulerStyle(ws, { labels: a.labels, color: a.color });
    case 'look':
      return setDeskLook(ws, a.win ?? '', { theme: a.theme, accent: a.accent });
    case 'followMainLook':
      return followMainLook(ws, a.win);
    case 'panelCategory':
      return setPanelCategory(ws, a.id, a.category, a.url);
    case 'panelNewCategory':
      return setPanelNewCategory(ws, a.id, a.name, () => a.catId, a.url);
    case 'tintCategory':
      return setCategoryTint(ws, a.id, a.change);
    case 'iconCategory':
      return setCategoryIcon(ws, a.id, a.icon);
    case 'restoreColors':
      return restoreColors(ws, a.snap);
    case 'restoreDesign':
      return restoreDesign(ws, a.snap);
    case 'ruleOn':
      return setRuleOn(ws, a.id, a.on);
    case 'siteCategory':
      return setSiteCategory(ws, a.domain, a.category);
    case 'ruleDelete':
      return deleteRule(ws, a.id).ws;
    case 'ruleSwitch':
      return RS.setSwitch(ws, a.id, a.value as RS.SwitchValue<typeof a.id>);
    case 'ruleWhen':
      return RS.setWhen(ws, a.id, a.on);
    case 'ruleSweep':
      return RR.runCheck(ws, a.now, { checks: a.checks, timed: a.timed }).ws;
    case 'kitSave': {
      // V131 (K10c): Zeitplan-/Fälligkeits-Regeln nach dem Speichern scharf stellen (nur Termine ab jetzt)
      const old = RK.kitOf(ws).find((r) => r.id === a.rule.id);
      return RT.armIfNeeded(RK.saveRule(ws, a.rule), old, a.rule.id, Date.now());
    }
    case 'kitOn': {
      const old = RK.kitOf(ws).find((r) => r.id === a.id);
      return RT.armIfNeeded(RK.setOn(ws, a.id, a.on), old, a.id, Date.now());
    }
    case 'kitCopy':
      return RK.copyRule(ws, a.id, a.newId);
    case 'kitRemove':
      return RK.removeRule(ws, a.id)?.ws ?? ws;
    case 'kitRestore':
      return RK.restoreRule(ws, a.undo);
    case 'kitReset':
      return RK.resetBuiltIn(ws, a.id);
    case 'kitMove':
      return RK.moveRule(ws, a.id, a.dir);
    case 'btnSave':
      return RK.saveButton(ws, a.button);
    case 'btnCopy':
      return RK.copyButton(ws, a.id, a.newId);
    case 'btnRemove':
      return RK.removeButton(ws, a.id)?.ws ?? ws;
    case 'btnRestore':
      return RK.restoreButton(ws, a.undo);
    case 'btnMove':
      return RK.moveButton(ws, a.id, a.dir);
    // Knopf: Aktionen + ausgelöste Regeln in einem Schritt (Kette läuft in pressButton, nicht noch einmal danach)
    case 'btnPress':
      return RR.pressButton(ws, a.button, a.ids, a.view, a.now, a.token);
    case 'layoutSwitch':
      return DL.switchLayout(ws, a.win, a.id);
    case 'spaceAdd':
      return Cs.addSpace(ws, a.name, () => a.id, a.color).ws;
    case 'spaceEdit':
      return Cs.editSpace(ws, a.id, a);
    case 'spaceDelete':
      return Cs.deleteSpace(ws, a.id);
    case 'caseAdd':
      return Cs.addCase(ws, a.space, a.name, () => a.id, a.color).ws;
    case 'caseEdit':
      return sheetsFollow(ws, Cs.editCase(ws, a.id, a), a.id);
    case 'caseDelete':
      return Cs.deleteCase(ws, a.id);
    case 'projectCase':
      return makeProjectCase(ws, a.wish);
    case 'projectCaseUndo':
      return undoProjectCase(ws, a.id, a.made);
    case 'caseProject':
      return linkCase(ws, a.id, a.project);
    case 'casesRestore':
      return Cs.restoreCases(ws, a.snap);
    case 'caseSet':
      return setCaseSet(ws, a.caseId, a.set, a.on);
    case 'caseWhen':
      return setCaseWhen(ws, a.caseId, a.when);
    case 'caseMeets':
      return setCaseMeets(ws, a.caseId, a.on);
    case 'caseOpen':
      return Co.openCase(ws, a.caseId, a.setup, a.max)?.ws ?? ws;
    case 'caseReopen':
      return reopenCase(ws, a.gone);
    case 'caseTpl':
      return a.ws;
    case 'casePlan':
      return a.setup ? Co.takePlan(ws, a.caseId, a.setup)?.ws ?? ws : Co.dropPlan(ws, a.caseId);
    case 'casePlanSet': {
      let next = a.make ? No.createView(ws, a.make.kind, a.make.name, { id: a.make.id }).ws : ws;
      next = Co.setPlan(next, a.caseId, a.plan, a.sets);
      return a.drop && Pd.isEmptySheet(No.viewById(next, a.drop)) && !Pd.padWith(next, a.drop) ? (No.deleteView(next, a.drop)?.ws ?? next) : next;
    }
    case 'casePick':
      if (a.call) return callCase(ws, a.win, a.caseId, a.call).ws;
      // V209 (F-64 G7): hat der Case eine Gruppe dieses Desks, wird sie gleich hervorgehoben
      return G.applyCaseGroup(Cs.pickCase(ws, a.win, a.caseId), a.win, a.caseId);
    case 'groupAdd':
      return G.addGroup(ws, a.desk, a.name, () => a.id, { panels: a.panels }).ws;
    case 'groupEdit':
      return G.editGroup(ws, a.desk, a.id, { name: a.name, color: a.color, frame: a.frame });
    case 'groupRemove':
      return G.removeGroup(ws, a.desk, a.id).ws;
    case 'groupRestore':
      return G.restoreGroup(ws, a.removed);
    case 'groupMember':
      return G.setMember(ws, a.desk, a.id, a.panel, a.on);
    case 'groupOn':
      return G.setGroupOn(ws, a.desk, a.id);
    case 'deskSpace':
      return AW.setDeskSpace(ws, a.desk, a.space);
    case 'ownSpace':
      return AW.setSpace(ws, a.kind, a.id, a.space);
    case 'spaceWork':
      return AW.setSpaceWork(ws, a.id, a.work);
    case 'spacePriv':
      return AW.setSpacePriv(ws, a.id, a.priv);
    case 'vacation':
      return AW.setVacation(ws, a.list, a.now);
    case 'workPlan':
      return AW.setWorkPlan(ws, a.plan, a.now);
    case 'afterWork':
      return AW.setOff(ws, a.off, a.now);
    case 'afterWorkTidy':
      return AW.tidyHand(ws, a.now);
    case 'groupMode':
      return G.setGroupMode(ws, a.mode);
    case 'caseGroup':
      return G.setCaseGroup(ws, a.caseId, a.group);
    case 'layoutAdd':
      return DL.addLayout(ws, a.win, a.setup, a.from, a.name);
    case 'layoutCopy':
      return DL.copyLayout(ws, a.win, a.id);
    case 'layoutRename':
      return DL.renameLayout(ws, a.win, a.id, a.name);
    case 'layoutDelete':
      return DL.deleteLayout(ws, a.win, a.id).ws;
    case 'layoutRestore':
      return DL.restoreLayout(ws, a.deleted);
    case 'layoutUnload':
      return unloadDeskLayout(ws, a.undo);
    case 'layoutReset':
      return DL.resetToStandard(ws, a.win, a.std).ws;
    case 'layoutSlotSwap':
      return DL.swapSlots(ws, a.win, a.id, a.setup, a.a, a.b);
    case 'layoutSlotClose':
      return DL.closeLayoutSlot(ws, a.win, a.id, a.setup, a.area) ?? ws;
    case 'layoutContent':
      return DL.setContent(ws, a.win, a.id, a.content);
    case 'layoutArrange':
      return DL.arrangeLayout(ws, a.win, a.id, a.setup, a.op);
    case 'layoutUnreset':
      return DL.undoReset(ws, a.win, a.old);
    case 'ruleRestore':
      return restoreRule(ws, a.undo);
    case 'tintPanel':
      return setPanelTint(ws, a.id, a.change);
    case 'tintSlot':
      return setSlotTint(ws, a.setup, a.area, a.change);
    case 'clearTints':
      return clearDeskTints(ws, a.win).ws;
    case 'restoreTints':
      return restoreTints(ws, a.snap);
    case 'replace':
      return ensureAll(a.ws); // V140 (F-237 H8): ältere Dateien bekommen ihre Matrix wie Abb. 17
    case 'remote':
      return a.ws;
    case 'noteAlt':
      return resolveAlt(ws, a.id, a.take);
    case 'deskDrop':
      return dropOnDesk(ws, a.what, a.what.from, a.to, a.target, a.zone, a.blank)?.ws ?? ws;
    case 'deskDropUndo':
      return undoDeskDrop(ws, a.undo);
    case 'deskDock':
      return dockAt(ws, a.setup, [a.id], a.target, a.zone) ?? ws;
    case 'padDrop': {
      const r = dropPad(ws, a.drop);
      return r ? Pd.dropFillers(r.ws, [a.drop.desk]) : ws;
    }
    case 'padSpot': {
      const r = placePad(ws, a.at);
      return r ? Pd.dropFillers(r.ws, [a.at.desk]) : ws;
    }
    case 'padDropUndo':
      return Pd.dropFillers(undoPadDrop(ws, a.undo), a.undo.desks.map((d) => d.desk));
    case 'tabDrop':
      return dropTab(ws, a.tab, a.from, a.to, a.at, a.id)?.ws ?? ws;
    case 'tabDropUndo':
      return undoTabDrop(ws, a.undo);
    case 'toWindow':
      return Win.moveToWindow(ws, a.ids, a.win);
    case 'addDesk':
      // F-52: neuer Desk mit dem Standard-Layout dieses Geräts
      return a.std ? DL.addDeskWith(ws, a.win, a.std) : Win.addDesk(ws, a.win, W.newPanel(`Portal ${ws.nextNumber}`));
    case 'fetch':
      return Mv.fetchPanels(ws, a.ids, a.setup).ws;
    case 'returnAll': {
      // A533 (P16): Ein Case schließt samt seinen Portalen und Pads, auf den freien Desk kommt nichts
      if (isCaseDesk(a.win)) return Co.closeCase(ws, a.win);
      // F-51: „Auflösen“ bestätigt – gespeicherte Layouts fallen mit weg, statt den Desk zu halten
      if (!a.dissolve || !ws.deskLayouts?.[a.win]) return Win.returnAll(ws, a.win);
      const { [a.win]: _gone, ...rest } = ws.deskLayouts;
      return Win.returnAll({ ...ws, deskLayouts: Object.keys(rest).length ? rest : undefined }, a.win);
    }
    case 'fitSlots':
      return W.fitSlots(ws, a.setup);
    case 'setArrangement':
      return W.setArrangement(ws, a.setup, a.arr);
    case 'renameWindow':
      return caseIdOf(a.win) && Co.caseOfDesk(ws, a.win) ? sheetsFollow(ws, Cs.editCase(ws, caseIdOf(a.win), { name: a.name }), caseIdOf(a.win)) : Win.renameWindow(ws, a.win, a.name);
    case 'move':
      return Mv.movePanels(ws, a.ids, a.from, a.win, a.area);
    case 'seen':
      return Co.planHere(Mv.noteSetup(ws, a.setup), a.setup);
  }
}

/** A524: Was braucht ⌘Z, um diesen Umzug zurückzunehmen? undefined = es zieht nichts um */
export function movedBy(ws: Workspace, a: Action): DeskDropUndo | undefined {
  if (a.type === 'portalSetAt') return PP.placeSet(ws, a.setup, a.id, a.spot, { blank: a.blank, drop: a.drop })?.undo;
  if (a.type === 'deskDrop') return dropOnDesk(ws, a.what, a.what.from, a.to, a.target, a.zone, a.blank)?.undo;
  return undefined;
}

/**
 * Arbeitsfläche mit automatischem Speichern im Browser. F-27: Ändert ein anderes Fenster (oder
 * Tab) der Anwendung den gespeicherten Stand, meldet der Browser das per storage-Ereignis; der
 * neue Stand wird übernommen, ohne ihn zurückzuschreiben. V303: Ein Fenster mit veraltetem Stand überschreibt nicht
 * mehr („die letzte Änderung gilt“ ist abgelöst) – beim Speichern wird zusammengeführt (staleMerge.ts), beim Aufwachen
 * übernommen.
 */
export function useWorkspace() {
  // V277: leere Entwürfe aus einer beendeten Sitzung fallen beim Start weg (wie beim leeren Schließen, samt eigener Quellen)
  const [ws, raw] = useReducer(reducer, undefined, () => {
    const read = ensureAll(loadWorkspace());
    // A522 (G5): Jedes Gerät startet mit seinen eigenen Desks
    const start = mayStore() ? DD.startHere(read, DD.ownDevice(), shellDevice() || deviceKindName(), Date.now(), !Win.winFromSearch(window.location.search)) : read;
    return No.staleEmptyDrafts(start, Date.now()).reduce((w, id) => reducer(w, { type: 'noteDiscard', id }), start);
  });
  const remote = useRef<Workspace | null>(null);
  // V111: Rückgängig für Anordnungen (Strg/⌘+Z) – vor jeder Anordnungs-Aktion den Stand merken
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const undoList = useRef<LU.LayoutSnap[]>([]);
  const dispatch = useRef((a: Action) => {
    if (a.type === 'deskFrom' || a.type === 'deskCopy') undoList.current = []; // A522: „Rückgängig“ gilt nur für die gezeigten Desks
    if (LU.LAYOUT_ACTIONS.has(a.type)) undoList.current = LU.pushSnap(undoList.current, LU.layoutSnap(wsRef.current));
    // A524: Umziehen einer Collection und Ablegen auf einem anderen Desk – die Meldung mit „Rückgängig“ steht nur 2 Sekunden
    const moved = movedBy(wsRef.current, a);
    if (moved) undoList.current = LU.pushSnap(undoList.current, { ...LU.layoutSnap(wsRef.current), drop: moved });
    // A543: „Case schließen“ geht genauso zurück, mit ⌘Z und Alt/⌥+Z
    const gone = a.type === 'returnAll' && isCaseDesk(a.win) ? caseGone(wsRef.current, a.win) : undefined;
    if (gone) { noteCaseGone(gone); undoList.current = LU.pushSnap(undoList.current, { ...LU.layoutSnap(wsRef.current), gone }); }
    raw(a);
  }).current;
  /** Letzte Anordnung zurück; false = nichts mehr rückgängig zu machen. Ein geschlossener Case kommt als Ergebnis, die Oberfläche öffnet seinen Desk */
  const undoLayout = useRef((): boolean | CaseGone => {
    const r = LU.popSnap(wsRef.current, undoList.current);
    if (!r) return false;
    undoList.current = r.rest;
    if (r.snap.gone) return r.snap.gone;
    raw(r.snap.drop ? { type: 'deskDropUndo', undo: r.snap.drop } : { type: 'layoutUndo', snap: r.snap });
    return true;
  }).current;
  useEffect(() => {
    if (ws === remote.current) return;
    // V303: hat ein anderes Fenster inzwischen gespeichert, kommt der zusammengeführte Stand zurück – übernehmen
    const out = saveWorkspace(ws);
    if (out !== ws) {
      remote.current = out;
      raw({ type: 'remote', ws: out });
    }
  }, [ws]);
  // V303: Aufwachen (Tab war im Hintergrund oder schlief) – verpasste Änderungen anderer Fenster sofort übernehmen
  useEffect(() => {
    const wake = () => {
      if (PROBE || document.visibilityState === 'hidden') return;
      const cur = newerStored();
      if (!cur) return;
      try {
        const got = parseWorkspace(JSON.parse(cur));
        if (!got) return;
        // V348: Stand einer älteren Fassung – Tab-Inhalte, die sie nicht kennt, hier behalten (ohne zurückzuschreiben)
        const next = fromOldWriter(cur) ? keepNewTabFields(wsRef.current, got, writerRev(cur)) : got;
        noteKnown(cur);
        remote.current = next;
        raw({ type: 'remote', ws: next });
      } catch {
        // unlesbar: eigenen behalten, beim Speichern wird zusammengeführt
      }
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
    document.addEventListener('resume', wake);
    return () => (document.removeEventListener('visibilitychange', wake), window.removeEventListener('focus', wake), window.removeEventListener('pageshow', wake), document.removeEventListener('resume', wake));
  }, []);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (PROBE || e.key !== WORKSPACE_KEY || !e.newValue) return;
      try {
        const got = parseWorkspace(JSON.parse(e.newValue));
        if (!got) return;
        // V348 (Regel „Ein älteres Fenster löscht nichts, was es nicht kennt“): Tab-Inhalte behalten, ohne zurückzuschreiben
        const old = fromOldWriter(e.newValue);
        const next = old ? keepNewTabFields(wsRef.current, got, writerRev(e.newValue)) : got;
        if (old && next !== got) console.warn('E-Sources: Ein Fenster mit älterem Stand schreibt mit – bitte dort neu laden (⌘+Umschalt+R).');
        noteKnown(e.newValue);
        remote.current = next;
        raw({ type: 'remote', ws: next });
      } catch {
        // unlesbarer Stand: eigenen behalten
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return [ws, dispatch, undoLayout] as const;
}
