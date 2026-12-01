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
  // Kopfleiste
  { id: 'deskName', sel: '.toolbar .tb-win', help: 'desk' },
  { id: 'projectFilter', sel: '.dpj__chip', affects: ['.toolbar .search-tab', '.toolbar .focus-meter'], help: 'projectDesk', tour: 'projects' },
  { id: 'projectFilterClear', sel: '.dpj__x', help: 'projectDesk' },
  { id: 'distribute', sel: '.toolbar .tb-distribute', affects: ['main'], help: 'undoLayout' },
  { id: 'viewWheel', sel: '.toolbar .tb-viewwheel:not(.tb-newwheel)', affects: ['main'], help: 'view' },
  { id: 'switchDesk', sel: '.tb-desk-switch' },
  { id: 'deskMode', sel: '.toolbar .tb-mode', affects: ['main'], help: 'deskMode' },
  { id: 'clock', sel: '.toolbar .tb-clock', help: 'deskClock' },
  { id: 'focusMeter', sel: '.toolbar .focus-meter', affects: ['main'], help: 'focus' },
  { id: 'newUi', sel: '.toolbar .tb-newwheel--ui', help: 'newMenu' },
  { id: 'newContent', sel: '.toolbar .tb-newwheel--content', help: 'newMenu' },
  { id: 'launcher', sel: '.toolbar .tb-launcher', help: 'launcher' },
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
  { id: 'winZoom', sel: '.win__zoombtn', help: 'zoom' },
  { id: 'winDev', sel: '.win__devbtn', help: 'devMode' },
  { id: 'winStage', sel: '.win__stagebtn', help: 'mainStage', tour: 'stage' },
  { id: 'winMax', sel: '.win__max', help: 'maximize' },
  { id: 'winNotes', sel: '.win__notes', help: 'noteSource' },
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
  { id: 'kbCard', sel: '.kcard', help: 'cardWindow' },
  { id: 'kbCardDone', sel: '.kcard__done', help: 'kanbanUse' },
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
