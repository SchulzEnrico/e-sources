/**
 * V234 (F-256, Doc „V234 – F-256 Erklär-Modus“, Option B, EM1–EM6): Erklär-Katalog.
 * Je Eintrag: Selektor des Elements, Texte aus EXPLAIN_TEXT.items (geschrieben von Claude), Ziele für „Wirkt auf“
 * (gleiche Reihenfolge wie `affects` der Texte), dazu Hilfe-Eintrag und große Tour für „Mehr dazu“.
 * Gefunden wird der nächste Eintrag vom angeklickten Element aufwärts; ohne Eintrag hilft der Tooltip.
 */
import { EXPLAIN_TEXT as T, type ExplainText } from './terms';
import { helpById } from './help';
import type { TourId, TourStep } from './tour';

export interface ExplainEntry {
  id: string;
  /** Selektor des Elements (das nächste passende vom Klick aufwärts gewinnt) */
  sel: string;
  /** Ziele für „Wirkt auf“ – je Text in `affects` ein Selektor; fehlt das Ziel gerade, fällt der Schritt weg */
  affects?: string[];
  help?: string;
  tour?: TourId;
}

/** Markierung am angeklickten Element für die Dauer der Mini-Tour */
export const HERE = 'data-explain-here';
export const HERE_SEL = `[${HERE}]`;

export const EXPLAIN: ExplainEntry[] = [
  // V348 (Enrico 09.12. 17:40): Kundenfeedback im CRM – Erklär-Modus auch in der Präsentation (Beamer)
  { id: 'crmNps', sel: '.crm__kpis > .crm__kpi:first-child', affects: ['.crm__table'] },
  { id: 'crmLoopsKpi', sel: '.crm__kpis > .crm__kpi:nth-child(2)', affects: ['.crm__loops'] },
  { id: 'crmGuest', sel: '.crm__guestbtn', affects: ['.crm__kpis > .crm__kpi:first-child', '.crm__ranks, .crm__matrix'] },
  { id: 'crmCustomers', sel: '.crm__table' },
  { id: 'crmTopicWheel', sel: '.crm__topichead .fbc__wheel', affects: ['.crm__ranks, .crm__matrix'] },
  { id: 'crmRanks', sel: '.crm__ranks' },
  { id: 'crmPair', sel: '.crm__pair' },
  { id: 'crmMatrix', sel: '.crm__matrix' },
  { id: 'crmLoops', sel: '.crm__loops', affects: ['.crm__kpis > .crm__kpi:nth-child(2)'] },
  { id: 'crmReply', sel: '.crm__replyrow', affects: ['.crm__kpis > .crm__kpi:nth-child(2)'] },
  { id: 'crmGuestForm', sel: '.guest__form', affects: ['.crm__kpis > .crm__kpi:first-child'] },
  { id: 'crmCard', sel: '.fbc__crm' },
  { id: 'demoBar', sel: '.demobar' },
  // Kopfleiste
  { id: 'deskName', sel: '.toolbar .tb-win', help: 'desk' },
  { id: 'caseWheel', sel: '.toolbar .tb-casewheelbox', affects: ['main'], help: 'cases' }, // A534 (F-290, P16)
  { id: 'projectFilter', sel: '.dpj__chip', affects: ['.toolbar .search-tab', '.toolbar .focus-meter'], help: 'projectDesk', tour: 'projects' },
  { id: 'projectFilterClear', sel: '.dpj__x', help: 'projectDesk' },
  { id: 'distribute', sel: '.toolbar .tb-distribute', affects: ['main'], help: 'undoLayout' },
  { id: 'viewWheel', sel: '.toolbar .tb-viewwheel:not(.tb-newwheel):not(.tb-awwheel):not(.tb-casewheel)', affects: ['main'], help: 'view' },
  // V266 (F-116): Arbeit · Feierabend und Case-Vorlagen
  { id: 'afterWorkWheel', sel: '.toolbar .tb-awbox', affects: ['main', '.toolbar .tb-desk-switch'], help: 'afterWork', tour: 'start' },
  { id: 'afterWorkPortal', sel: '.win__hidden', help: 'afterWork' },
  { id: 'afterWorkDesk', sel: '.aw-deskhint', help: 'afterWork' },
  { id: 'caseTemplates', sel: '.cases__tpls', help: 'cases' },
  { id: 'caseTime', sel: '.csets__clock, .tb-casebox', help: 'cases' },
  { id: 'casePlan', sel: '.csets__plan', help: 'cases' }, // A535 (P2)
  { id: 'caseTake', sel: '.csets__take', help: 'cases' },
  { id: 'caseSets', sel: '.csets__assign', help: 'cases' },
  { id: 'caseSetsCall', sel: '.csets__call', affects: ['main'], help: 'cases' },
  { id: 'caseTemplateSave', sel: '.cases__tplsave', affects: ['.cases__tpls'], help: 'cases' },
  // V267 (F-253 Schritt 5): Erläuterungs-Absatz am Blatt; Feierabend-Hinweis kennt „Neue To-do-Liste“
  { id: 'formNote', sel: '.pjf__note', help: 'formOutline' },
  { id: 'formSign', sel: '.pjf__signblock', help: 'formOutline' },
  // V269 (F-253 Schritt 5, R8/R9): Zwischenzeile, mehrere Angaben in einer Zelle, Bewertung als Wort, Summenzeile
  { id: 'formBand', sel: '.pjf__band', help: 'formOutline' },
  { id: 'formJoin', sel: '.pjf__join', help: 'formOutline' },
  { id: 'formScale', sel: '.pjf__table .pjf__sel', help: 'formOutline' },
  { id: 'formSum', sel: '.pjf__ro--sum', help: 'formOutline' },
  // V270 (F-253 Schritt 5, R10): Unterkapitel im Wortlaut des Leitfadens – Überschrift im Bericht
  { id: 'formSub', sel: '.paper__sub', help: 'formOutline' },
  { id: 'formSuggest', sel: '.pjf__suggest', help: 'formOutline' },
  { id: 'switchDesk', sel: '.tb-desk-switch' },
  // V322 (F-276, Doc V320 Abschnitt 6): Verteilen, Planzeile, Tagesboard, Arbeitstage
  { id: 'spreadDlg', sel: '.spreaddlg .help__body', help: 'spread', tour: 'notes' },
  { id: 'spreadPreview', sel: '.spreaddlg__bars', help: 'spread' },
  { id: 'spreadWarn', sel: '.spreaddlg__warn', help: 'spread' },
  { id: 'spreadPick', sel: '.tdk__spread', affects: ['.tdk__duelist'], help: 'spread' },
  { id: 'planLine', sel: '.planbar__line--plan', help: 'spread' },
  { id: 'planRedo', sel: '.planbar__redo', help: 'spread' },
  { id: 'planDrop', sel: '.planbar__drop', help: 'spread' },
  { id: 'planClear', sel: '.planbar__clear', help: 'spread' },
  { id: 'dayPull', sel: '.planbar__pull', help: 'spread' },
  { id: 'personDays', sel: '.pc__days', help: 'spread' },
  { id: 'deskMode', sel: '.toolbar .tb-mode', affects: ['main'], help: 'deskMode' },
  { id: 'clock', sel: '.toolbar .tb-clock', help: 'deskClock' },
  { id: 'focusMeter', sel: '.toolbar .focus-meter', affects: ['main'], help: 'focus' },
  { id: 'newUi', sel: '.toolbar .tb-newwheel--ui', help: 'newMenu' },
  { id: 'newContent', sel: '.toolbar .tb-newwheel--content', help: 'newMenu' },
  { id: 'launcher', sel: '.toolbar .tb-launcher', help: 'launcher' },
  { id: 'zen', sel: '.toolbar .tb-zen', help: 'zenOpen' },
  { id: 'gear', sel: '.toolbar .tb-gear', help: 'help' },
  { id: 'searchTab', sel: '.search-tab__tag', help: 'search' },
  { id: 'overflow', sel: '.ovf__knob' },
  // Projektliste (Project Desk)
  { id: 'pjList', sel: '.pj table', help: 'projects', tour: 'projects' },
  { id: 'pjSearch', sel: '.pj search', help: 'projectSearch' },
  { id: 'pjTour', sel: '.pj .pj__tour', tour: 'projects' },
  { id: 'pjLive', sel: '.pj .pj__live' },
  { id: 'pjImport', sel: '.pj .pj__import', tour: 'projects' },
  { id: 'pjAdd', sel: '#pj-add', help: 'projects' },
  { id: 'pjSwitch', sel: '.dpj__bar', help: 'projectDesk' },
  { id: 'pjView', sel: '.pj .pj__viewwheel', affects: ['.pj .pj__body, .pj > section, .pj'], help: 'projects', tour: 'projects' },
  // Leerer Tab (V234, F-257 – fester Kasten)
  { id: 'tabKind', sel: '.ppick__wheel[data-w="kind"]', affects: ['.ppick__slot--pick', '.ppick__acts--fixed'], help: 'emptyTab' },
  { id: 'tabPick', sel: '.ppick__slot--pick', help: 'emptyTab' },
  { id: 'tabView', sel: '.ppick__slot--view', help: 'emptyTab' },
  { id: 'tabGo', sel: '.ppick__go', help: 'emptyTab' },
  { id: 'pjSwitchBack', sel: '.dpj__bar .help__run', help: 'projectDesk' },
  // Pad
  { id: 'padTabClose', sel: '.pad__tabx' },
  { id: 'padTab', sel: '.pad__tab' },
  { id: 'padNewTab', sel: '.pad__newtab' },
  { id: 'padMenu', sel: '.pad__menu' },
  { id: 'padClose', sel: '.pad__close' },
  { id: 'padHead', sel: '.pad__head', help: 'note', tour: 'notes' },
  // Portal
  { id: 'winClose', sel: '.win__close' },
  { id: 'winNav', sel: '.win__nav' },
  { id: 'winLib', sel: '.win__coll', help: 'library' },
  { id: 'winStar', sel: '.win__star', help: 'source' },
  { id: 'winAddress', sel: '.win__address', help: 'portal' },
  // V271: Adresszeile direkt im leeren Tab
  { id: 'portalAddr', sel: '.ppick__addr', help: 'portal' },
  // V271: Erinnerung an eine Sicherung
  { id: 'backupDue', sel: '.toolbar .tb-backup' },
  { id: 'noteDetails', sel: '.note__detbtn' },
  { id: 'docRename', sel: '.docv__namebtn' },
  { id: 'docNewHere', sel: '.ndocs__new' },
  // V289 (F-273): offene Punkte einer Notiz als Aufgaben
  { id: 'noteTaskOut', sel: '.ntasks .ndocs__add' },
  { id: 'noteTaskCarry', sel: '.ntasks__carry .mwheel' },
  { id: 'dueFlags', sel: '.tdk__flag' },
  // V292: Herkunft einer Aufgabe in „Alle Aufgaben“
  { id: 'taskFrom', sel: '.tdk__from', help: 'tasks' },
  // V296: Wahl-Kästchen der Mehrfachauswahl steht vor taskCheck (gleiches Element – bei Gleichstand gewinnt der erste)
  { id: 'taskPickRow', sel: '.tdk__pick', help: 'tasks' },
  { id: 'taskCheck', sel: '.tdk__check', help: 'tasks' },
  { id: 'taskLater', sel: '.tdk__later', help: 'tasks' },
  { id: 'taskPick', sel: '.tdk__pickbtn', help: 'tasks' },
  // V299: Mehrfachauswahl der Notiz-Bibliothek – vor den Aufgaben-Leisten (gleiche Grundklassen)
  { id: 'padPickBtn', sel: '.nblock__pickbtn', help: 'library' },
  { id: 'libPickBtn', sel: '.libnotes__pickbtn', help: 'library' },
  { id: 'libPickBar', sel: '.libnotes__pick .tdk__pickbar', help: 'library' },
  // V297: „Fällig am …“/„Zuständig“ in der Leiste stehen vor taskPickBar (liegen darin)
  { id: 'taskPickSet', sel: '.tdk__pickset', help: 'tasks' },
  { id: 'taskPickBar', sel: '.tdk__pickbar', help: 'tasks' },
  { id: 'srcNotes', sel: '.srcnotes__btn' },
  // V297: Library nach Herkunfts-Notiz filtern
  // V298: Notiz-Bibliothek nach Source – vor srcFromFilter (gleiche Grundklasse)
  { id: 'srcToNotes', sel: '.srcnotes__tonotes' },
  { id: 'libSrcPick', sel: '.libnotes__src' },
  { id: 'srcFromFilter', sel: '.srcnotes__filter' },
  { id: 'libFromChip', sel: '.bm-fromchip' },
  // V293: Herkunft im Kartenfenster; Feedback – Stelle zeigen und letzte Schritte
  // V295: steht vor cardFrom – gleicher Knopf, bei Gleichstand gewinnt der erste Eintrag
  { id: 'sourceFrom', sel: '.bm-from .cardwin__frombtn', help: 'library' },
  { id: 'cardFrom', sel: '.cardwin__frombtn', help: 'tasks' },
  { id: 'fbSpot', sel: '.fbq__spot' },
  { id: 'fbSteps', sel: '.fbq__trail' },
  { id: 'fbcSpot', sel: '.fbc__spot' },
  // V282: Rad an „Alle Aufgaben“ und „n weitere zeigen“
  { id: 'taskShow', sel: '.tdk__show', help: 'tasks' },
  // V283 (F-268): Verweise zwischen Notizen
  { id: 'noteRef', sel: '.nref', help: 'note' },
  { id: 'noteMentions', sel: '.note__refs', help: 'note' },
  // V284: Verschieben nach … (Taste V) – in allen Sheets gleich, auch im Notizblock
  { id: 'moveTo', sel: '.sheet__move', help: 'note' },
  { id: 'taskMore', sel: '.tdk__morebtn', help: 'tasks' },
  // V273: Auswahl „+ Dokument …“ (Esc schließt nur sie)
  { id: 'docPick', sel: '.ndocs__pick' },
  { id: 'winZoom', sel: '.win__zoombtn', help: 'zoom' },
  { id: 'winDev', sel: '.win__devbtn', help: 'devMode' },
  { id: 'winStage', sel: '.win__stagebtn', help: 'mainStage', tour: 'stage' },
  { id: 'winMax', sel: '.win__max', help: 'maximize' },
  { id: 'winNotes', sel: '.win__notes', help: 'noteSource' },
  { id: 'winNewNote', sel: '.win__newnote', help: 'noteSource' },
  { id: 'winTitle', sel: '.win__title', help: 'portal' },
  { id: 'winBar', sel: '.win__bar', help: 'portal', tour: 'start' },
  // Kanban-Board (V243)
  { id: 'kbBoard', sel: '.kanban__board', help: 'kanbanUse', tour: 'notes' },
  { id: 'kbView', sel: '.sheet--kanban [id$="-kview"]', affects: ['.sheet--kanban'], help: 'kanbanViews' },
  { id: 'kbFilter', sel: '.sheet--kanban .sheet__filterbtn:not(.kb__btns)', affects: ['.sheet--kanban .kanban__board'], help: 'kanbanTags' },
  { id: 'kbButtons', sel: '.sheet--kanban .kb__btns', help: 'kitButtons' },
  { id: 'kbColHead', sel: '.kcol__head', help: 'kanbanUse' },
  { id: 'kbColName', sel: '.kcol__name', help: 'kanbanUse' },
  { id: 'kbColFold', sel: '.kcol__foldbtn', help: 'kanbanColumns' },
  { id: 'kbColMore', sel: '.kcol__more:not(.kcol__foldbtn)', help: 'kanbanUse' },
  { id: 'kbFolded', sel: '.kcol--folded', help: 'kanbanColumns' },
  { id: 'kbAddCard', sel: '.kcol__add:not(.kcol__addcol):not(.kcol__arch)', help: 'kanbanUse' },
  { id: 'kbAddCol', sel: '.kcol__addcol', help: 'kanbanUse' },
  { id: 'kbCard', sel: '.kcard:not(.mcard)', help: 'cardWindow' },
  { id: 'kbCardDone', sel: '.kcard:not(.mcard) .kcard__done', help: 'kanbanUse' },
  { id: 'kbArchive', sel: '.kb__arch', help: 'kanbanArchive' },
  { id: 'kbTags', sel: '.kb__tags', help: 'kanbanTags' },
  { id: 'kbCovers', sel: '.kb__covers', help: 'cardCover' },
  { id: 'kbFields', sel: '.kb__fields', help: 'cardFields' },
  { id: 'kbRules', sel: '.kb__rules', help: 'ruleKit' },
  // Profil-Dialog (V243)
  { id: 'prName', sel: '.profile__name', affects: ['.welcome__preview'], help: 'profile' },
  { id: 'prColors', sel: '.profile__colors', help: 'profile' },
  { id: 'prGreetOn', sel: '.profile__greet', help: 'profile' },
  { id: 'prMode', sel: '.welcome__wheel[data-w="mode"]', affects: ['.welcome__preview'], help: 'profile' },
  { id: 'prPick', sel: '.welcome__field', affects: ['.welcome__preview'], help: 'profile' },
  { id: 'prForm', sel: '.welcome__wheel[data-w="form"]', affects: ['.welcome__preview'], help: 'profile' },
  { id: 'prEvery', sel: '.welcome__wheel[data-w="every"]', help: 'profile' },
  { id: 'prPool', sel: '.welcome__pool', help: 'profile' },
  { id: 'prPreview', sel: '.welcome__preview', help: 'profile' },
  { id: 'prApply', sel: '.welcome__apply', help: 'profile' },
  // Sheets: Kopf in To-do-Liste, Kanban-Board und Eisenhower-Matrix (V244)
  { id: 'shFind', sel: '.sheet__find', affects: ['.sheet--todo .todo__list, .sheet--kanban .kanban__board, .sheet--matrix .matrix'], help: 'todoUse' },
  { id: 'shWho', sel: '.sheet__wheel[id$="-who"]', affects: ['.sheet--todo .todo__list, .sheet--kanban .kanban__board, .sheet--matrix .matrix'], help: 'persons' },
  { id: 'shShow', sel: '.sheet__wheel[id$="-show"]', affects: ['.sheet--todo .todo__list, .sheet--kanban .kanban__board, .sheet--matrix .matrix'], help: 'todoUse' },
  // To-do-Liste (V244)
  { id: 'tdOrder', sel: '.sheet__wheel[id$="-order"]', affects: ['.sheet--todo .todo__list'], help: 'todoUse' },
  { id: 'tdNew', sel: '.todo__new:not(.mstrip__new)', affects: ['.sheet--todo .todo__list', '.sheet--todo .todo__list'], help: 'newTodo' },
  { id: 'tdInk', sel: '.todo__inkbtn', help: 'handwriting' },
  { id: 'tdList', sel: '.todo__list', help: 'todoUse' },
  { id: 'tdRow', sel: '.todo__row', help: 'todoUse' },
  { id: 'tdTick', sel: '.todo__tick', help: 'noteState' },
  { id: 'tdTitle', sel: '.todo__title', help: 'cardWindow' },
  { id: 'tdDone', sel: '.todo__donebtn', help: 'todoUse' },
  // Eisenhower-Matrix (V244)
  { id: 'mxMatrix', sel: '.matrix', help: 'matrixUse' },
  { id: 'mxCell', sel: '.mcell', help: 'matrixUse' },
  { id: 'mxCellName', sel: '.mcell__name', help: 'matrixUse' },
  { id: 'mxStrip', sel: '.mstrip', help: 'matrixUse' },
  { id: 'mxNew', sel: '.mstrip__new', affects: ['.mstrip'], help: 'newEisenhower' },
  { id: 'mxCard', sel: '.mcard', help: 'cardWindow' },
  { id: 'mxCardDone', sel: '.mcard .kcard__done', help: 'noteState' },
  { id: 'mxDue', sel: '.mcard__act--due', help: 'dueTime' },
  { id: 'mxDelegate', sel: '.mcard__act--delegate', help: 'persons' },
  { id: 'mxArchive', sel: '.mcard__act--archive', help: 'matrixUse' },
  { id: 'mxTrash', sel: '.mtrash', help: 'matrixUse' },
  { id: 'mxTake', sel: '.matrix__take', affects: ['.mstrip'], help: 'eisenhower' },
  // Kartenfenster (V244)
  { id: 'cwBox', sel: '.cardwin__box', help: 'cardWindow' },
  { id: 'cwWhere', sel: '.cardwin__where', help: 'cardWindow' },
  { id: 'cwClose', sel: '.cardwin__x', help: 'cardWindow' },
  { id: 'cwTags', sel: '.cardwin__tags:not(.cardwin__cover):not(.cardwin__mirrors):not(.cardwin__buttons)', help: 'kanbanTags' },
  { id: 'cwCover', sel: '.cardwin__cover', help: 'cardCover' },
  { id: 'cwMirrors', sel: '.cardwin__mirrors', help: 'cardMirror' },
  { id: 'cwButtons', sel: '.cardwin__buttons', help: 'kitButtons' },
  { id: 'cwCheck', sel: '.cardwin__check', help: 'cardWindow' },
  { id: 'cwComments', sel: '.cardwin__comments', help: 'cardComments' },
  { id: 'cwCmView', sel: '.kcm__head .mwheel', affects: ['.cardwin__comments'], help: 'cardComments' },
  // Notiz – im Pad und im Kartenfenster (V244)
  { id: 'ntNote', sel: '.note[data-note-id]', help: 'note', tour: 'notes' },
  { id: 'ntState', sel: '.note__opt--state', help: 'noteState' },
  { id: 'ntReason', sel: '.note__opt--reason', help: 'noteState' },
  { id: 'ntImp', sel: '.note__opt--imp', help: 'eisenhower' },
  { id: 'ntUrg', sel: '.note__opt--urg', help: 'eisenhower' },
  { id: 'ntStart', sel: '.note__opt--start', help: 'note' },
  { id: 'ntDue', sel: '.note__opt--due', help: 'dueTime' },
  { id: 'ntLater', sel: '.note__later', help: 'dueTime' },
  { id: 'ntTime', sel: '.note__opt--time', help: 'dueTime' },
  { id: 'ntRepeat', sel: '.note__opt--repeat', help: 'repeatTask' },
  { id: 'ntFocus', sel: '.note__focus', help: 'focusTimer' },
  { id: 'ntDecide', sel: '.note__bar .dc__prep', help: 'newDecision' },
  { id: 'ntDelete', sel: '.note__del', help: 'noteDelete' },
  { id: 'ntRemind', sel: '.remind', help: 'noteRemind' },
  { id: 'ntDocs', sel: '.ndocs', help: 'docs' },
  { id: 'ntWho', sel: '.people__who', help: 'persons' },
  { id: 'ntEffort', sel: '.people__eff', help: 'timeEntries' },
  { id: 'ntProject', sel: '.people__proj', help: 'projects' },
  { id: 'ntSources', sel: '.srcs:not(.people)', help: 'noteSource' },
  { id: 'ntTools', sel: '.nedit__tools', affects: ['.nedit'], help: 'noteWrite' },
  { id: 'ntText', sel: '.nedit', help: 'noteWrite' },
  { id: 'ntStatus', sel: '.note__status', help: 'note' },
  { id: 'ntSave', sel: '.note__save', help: 'note' },
  { id: 'ntDiscard', sel: '.note__discard', help: 'note' },
  { id: 'ntBack', sel: '.note__back', help: 'note' },
  // Dialog „Design anpassen“ (V244)
  { id: 'dgTour', sel: '.design .design__tour', help: 'design', tour: 'design' },
  { id: 'dgClose', sel: '.design .help__x', help: 'design' },
  { id: 'dgScope', sel: '.design__scope', help: 'design' },
  { id: 'dgFollow', sel: '.design__scope .design__follow', help: 'design' },
  { id: 'dgTheme', sel: '.design__theme .mwheel', help: 'design' },
  { id: 'dgRetro', sel: '.design__retros', help: 'design' },
  { id: 'dgAccent', sel: '.design__accent .mwheel', help: 'colors', tour: 'colors' },
  { id: 'dgCustom', sel: '.look__custom', help: 'colors' },
  { id: 'dgWarn', sel: '.look__warn', help: 'colors' },
  { id: 'dgWidth', sel: '.design__width .mwheel', affects: ['main'], help: 'contentWidth' },
  { id: 'dgLang', sel: '.design__lang .mwheel', help: 'design' },
  { id: 'dgLangGo', sel: '.design__langgo', help: 'design' },
  { id: 'dgTints', sel: '.design__tints', help: 'colors' },
  // Fußleiste in Dialogen mit Sofort-Vorschau (V244)
  { id: 'dlgReset', sel: '.dialog-foot__reset', help: 'design' },
  { id: 'dlgDone', sel: '.dialog-foot__done', help: 'design' },
  // V252 (F-260 Schritt 5): zwei Projekte im Project Desk – Seiten, Vergleich, Koppeln, Übernehmen
  { id: 'pjSplitOpen', sel: '.pj__splitbtn', help: 'projectSplit', tour: 'projects' },
  { id: 'pjSplit', sel: '.pj__splitwheel', affects: ['.pj2'], help: 'projectSplit', tour: 'projects' },
  { id: 'pjCompare', sel: '.pj__cmpwheel', affects: ['.pj2__body'], help: 'projectSplit', tour: 'projects' },
  { id: 'pjLink', sel: '.pj__link', affects: ['.pj2__body'], help: 'projectSplit', tour: 'projects' },
  { id: 'pjSwap', sel: '.pj2__swap', help: 'projectSplit' },
  { id: 'pjGhost', sel: '[data-cmp="ghost"]', help: 'projectSplit' },
  // V254: „Als Kopie“ in der Meldung nach dem Ziehen eines Dokuments
  { id: 'pjAsCopy', sel: '.pj2__ascopy', help: 'projectSplit' },
  { id: 'pjAxis', sel: '.pj2__axis', help: 'projectSplit' },
];

export const textOf = (id: string): ExplainText | undefined => T.items[id];

/** Kleinster Abstand (in Ebenen) vom Element aufwärts bis zu einem Treffer des Selektors, sonst -1. */
function depth(el: Element, sel: string): number {
  let d = 0;
  for (let n: Element | null = el; n; n = n.parentElement, d++) {
    try {
      if (n.matches(sel)) return d;
    } catch {
      return -1;
    }
  }
  return -1;
}

/** Nächster Katalog-Eintrag vom Element aufwärts (das innerste gewinnt) samt dem Element, das er meint. */
export function explainFor(el: Element | null): { entry: ExplainEntry; el: Element } | null {
  if (!el) return null;
  let best: { entry: ExplainEntry; d: number } | null = null;
  for (const entry of EXPLAIN) {
    const d = depth(el, entry.sel);
    if (d >= 0 && (!best || d < best.d)) best = { entry, d };
  }
  if (!best) return null;
  let at: Element = el;
  for (let i = 0; i < best.d; i++) at = at.parentElement!;
  return { entry: best.entry, el: at };
}

/** Bedienbares Element unter dem Zeiger (Knopf, Feld, Rad …) – für Elemente ohne Katalog-Eintrag. */
export function controlOf(el: Element | null): Element | null {
  return el?.closest('button, a[href], input, select, textarea, [role="slider"], [role="tab"], [role="button"], [tabindex]:not([tabindex="-1"])') ?? null;
}

/** Name fürs Schild: aus dem Katalog, sonst Tooltip/Beschriftung. */
export function labelOf(el: Element | null): string {
  const hit = explainFor(el);
  if (hit) return textOf(hit.entry.id)?.name ?? T.unknown;
  const c = controlOf(el);
  const raw = c?.getAttribute('aria-label') || c?.getAttribute('title') || c?.getAttribute('data-tip') || '';
  return (raw.split(/ [–(]/)[0] || T.unknown).trim();
}

/**
 * Schritte der Mini-Tour: Was ist das · Was tut es · Wirkt auf … · Mehr dazu (EM4).
 * Das angeklickte Element trägt dafür `HERE`; „Wirkt auf“-Ziele, die gerade fehlen, fallen in der Tour weg.
 */
export function explainSteps(entry: ExplainEntry | null, fallback?: { name: string; hint: string }): TourStep[] {
  if (!entry) {
    const name = fallback?.name || T.unknown;
    return [{ id: 'what', title: name, text: fallback?.hint ? `${fallback.hint} – ${T.unknownWhat}` : T.unknownNone, target: HERE_SEL }];
  }
  const tx = textOf(entry.id);
  if (!tx) return [{ id: 'what', title: T.unknown, text: T.unknownNone, target: HERE_SEL }];
  const steps: TourStep[] = [
    { id: 'what', title: `${tx.name} – ${T.stepWhat}`, text: tx.what, target: HERE_SEL },
    { id: 'does', title: `${tx.name} – ${T.stepDoes}`, text: tx.keys ? `${tx.does} ${T.keys(tx.keys)}.` : tx.does, target: HERE_SEL },
  ];
  (tx.affects ?? []).forEach((text, i) => {
    const sel = entry.affects?.[i];
    if (sel) steps.push({ id: `affects${i}`, title: `${tx.name} – ${T.stepAffects}`, text, target: sel });
  });
  const helpName = entry.help ? helpById(entry.help)?.name : undefined;
  const tourName = entry.tour ? (helpById(`tour${entry.tour[0].toUpperCase()}${entry.tour.slice(1)}`)?.name ?? '').replace(/^Tour „|“$/g, '') || undefined : undefined;
  if (helpName || tourName) {
    steps.push({ id: 'more', title: `${tx.name} – ${T.stepMore}`, text: T.more(helpName, tourName), target: HERE_SEL, action: helpName ? T.openHelp : T.openTour, keep: false });
  }
  return steps;
}
