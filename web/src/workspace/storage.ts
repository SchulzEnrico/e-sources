import { parseSyncStamps } from './merge';
import { parseDeskGroups, parseGroupMode, parseGroupOn } from './groups';
import { mergeStale } from './staleMerge';
import { PRUEFLISTE_VIEW, parsePruefSeen, seedPruefliste, unionPruefSeen } from './pruefliste';
import { clearLoadFailed, loadFailed, markLoadFailed } from './loadGuard';
import { parseCaseTemplates } from './caseTemplates';
import { cleanTimerRules } from './timers';
import { ZEN_SHEET, adoptFiles, docSheet, parseDocs } from './docs';
import { CATEGORY_ICONS } from './icons';
import { parseFit, parseZoom } from './zoom';
import { parseCalendar } from './calendar';
import { parseTagColors } from './tags';
import { parseDocColors } from './docLook';
import { parseDeskProjects } from './deskProject';
import { parseBoardTemplates } from './boardTemplates';
import { parseFeedback, parseFeedbackPrefs, parseWheels } from './feedback';
import { parseTopics } from './crm';
import { parseDecisions } from './decisions';
import { cleanGpmRefs } from './gpm';
import { parseFormTemplates } from './formKit';
import { parseLayoutTemplates } from './layoutRules';
import type { Arrangement, Bookmark, BookmarkOrigin, Category, Closed, DeskNotes, DevView, OriginVia, Named, PanelMeta, Tab, Workspace } from './types';
import { cleanProjectRefs, cleanRefs, parseFocusViews, parsePadDesks, parsePads, parsePersons, parseProjects, personsFromDelegated } from './noteObjects';
import { parseDeskLooks, parseLook } from './look';
import { parseTint } from './tint';
import { PAUSE_CHOICES, SHOWN_CHOICES } from './pause';
import { ENGINE_DEFAULT, isEngine } from './websearch';
import { parseProfile } from './profile';
import { parseDevView } from './dev';
import { face, packedPanelIds, parseDevices } from './deviceDesks';
import { parseSetSlots } from './portalPlace';
import { parsePortalSets, tidySeen } from './portalSets';
import { type Trimmed, noteTrim, trimLimits } from './limits';
import { parseActiveCase, parseCases, parseLayoutCases, parseSpaces } from './cases';
import { carrySpaces, parseAfterWork, hasWork, parseDeskSpaces, parseVacation, parseWorkPlan, spaceField } from './afterWork';
import { type FocusRule, fixRule } from './focus';
import { RELOAD_STEPS, RULER_COLORS, RULER_DEFAULT, defaultWorkspace, isArrangement, newId } from './workspace';
import { demoWorkspace } from './demo';
import { PROBE, probeWorkspace } from './probe';
import { DEMO, DEMO_KEY } from './demoMode';
import { crmDemoWorkspace } from './crmDemo';
import { parseLayoutKey } from './screen';
import { fixDelegated, parseNoteViews, parseNotes } from './notes';
import type { DeskLayout, DeskLayouts } from './deskLayouts';
import { parseRuleSet } from './ruleSet';
import { type NotesLayout, type NotesLayouts, adoptOldTree } from './notesLayouts';
import { isNode, leaves as treeLeaves } from './tree';
import { linesKey } from './screen';
import { parseClock } from './timeSheet';
import { cleanSortRename } from './sortHelp';

/**
 * Stufe 1: Die Arbeitsfläche liegt nur im Browser (localStorage). Später kommt der Server dazu.
 * v8: Notes & Tasks (F-206, V65) – Pads, Projekte, Personen, Anordnungsbeziehungen EA/AA/EE/AE;
 * aus v7 werden Vorgänger umgeschrieben und „delegiert an“-Namen zu Personen (beim Lesen).
 * v7: Plätze heißen Areas (`areas` statt `places`) und haben Namen (F-128).
 * v6: dazu Lesezeichen und Kategorien (F-30 bis F-32). Ältere Stände werden beim ersten Laden
 * umgewandelt: v6 bekommt `areas`, v5 eine leere Sammlung; bei v4 bleiben Panels und Seiten, die
 * Anordnung entsteht neu.
 */
// V334 (P-01 C1/P5): der Demo-Bereich „Beispiel-CRM“ (?demo=crm) hat einen eigenen Speicherplatz – nie die echte Arbeitsfläche
const KEY = DEMO ? DEMO_KEY : 'esource.workspace.v8';
/** F-27: Schlüssel, auf dessen Änderung andere Fenster hören (storage-Ereignis). */
export const WORKSPACE_KEY = KEY;
const OLD_KEYS = ['esource.workspace.v7', 'esource.workspace.v6', 'esource.workspace.v5', 'esource.workspace.v4'];

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const optStr = (x: unknown) => x === undefined || typeof x === 'string';
const strList = (v: unknown) => Array.isArray(v) && v.every((h) => typeof h === 'string');

/** Seite mit Verlauf; gilt für Tabs und für Panels aus v4 (dort lag die Seite direkt am Panel). */
function pageOf(v: Record<string, unknown>): Omit<Tab, 'id'> | null {
  if (!optStr(v.url) || !(v.pos === undefined || isNum(v.pos)) || !(v.history === undefined || strList(v.history))) return null;
  const page: Omit<Tab, 'id'> = {};
  if (typeof v.url === 'string') page.url = v.url;
  if (v.history) page.history = v.history as string[];
  if (isNum(v.pos)) page.pos = v.pos as number;
  return page;
}

function parseTab(v: unknown): Tab | null {
  if (!isObj(v) || typeof v.id !== 'string') return null;
  const page = pageOf(v);
  if (!page) return null;
  const tab: Tab = { id: v.id, ...page, ...(v.keep === true ? { keep: true } : {}) };
  // F-206: Verweis auf Notiz bzw. Ansicht – nur ohne Adresse (ein Tab zeigt genau eines)
  if (!tab.url && typeof v.note === 'string' && v.note) tab.note = v.note;
  else if (!tab.url && typeof v.view === 'string' && v.view) tab.view = v.view;
  // V160: Projekt im Tab (mit Ansicht)
  else if (!tab.url && typeof v.project === 'string' && v.project) {
    tab.project = v.project;
    if (typeof v.projectView === 'string' && v.projectView) tab.projectView = v.projectView;
  }
  // V193 (F-148 D1, W8): Dokument im Tab
  else if (!tab.url && typeof v.doc === 'string' && v.doc) tab.doc = v.doc;
  // V347 (F-281): Weiterbildungsordner im Tab – nur der Pfad, ohne `..`
  else if (!tab.url && typeof v.folder === 'string' && v.folder && v.folder.length < 400 && !v.folder.split('/').includes('..')) tab.folder = v.folder;
  // A467 (F-200): Untersuchen eines anderen Portals – ob es das noch gibt, prüft tidyInspect
  else if (!tab.url && typeof v.inspect === 'string' && v.inspect) tab.inspect = v.inspect;
  return tab;
}

/** Panel im Format v5 oder v4 (ohne Tabs: die Seite wird zum ersten Tab). */
export function parsePanel(v: unknown): PanelMeta | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.name !== 'string' || !optStr(v.home)) return null;
  let tabs: Tab[];
  if (Array.isArray(v.tabs)) {
    const parsed = v.tabs.map(parseTab);
    if (parsed.length === 0 || parsed.some((t) => !t)) return null;
    tabs = parsed as Tab[];
  } else {
    const page = pageOf(v);
    if (!page) return null;
    tabs = [{ id: newId(), ...page }];
  }
  const panel: PanelMeta = {
    id: v.id,
    name: v.name,
    tabs,
    activeTab: typeof v.activeTab === 'string' && tabs.some((t) => t.id === v.activeTab) ? v.activeTab : tabs[0].id,
  };
  if (typeof v.home === 'string') panel.home = v.home;
  // F-116: bis V08 hieß die Sphere „area“
  const sphere = v.sphere ?? v.area;
  if (typeof sphere === 'string') panel.sphere = sphere;
  if (typeof v.scenario === 'string') panel.scenario = v.scenario;
  if (typeof v.ruler === 'boolean') panel.ruler = v.ruler;
  if (v.dev === true) panel.dev = true;
  if (typeof v.areaName === 'string') panel.areaName = v.areaName;
  if (typeof v.set === 'string') panel.set = v.set; // A503 (F-290)
  if (typeof v.linkTo === 'string' && v.linkTo && v.linkTo !== v.id) panel.linkTo = v.linkTo; // A508 (F-108)
  if (typeof v.win === 'string' && v.win) panel.win = v.win;
  const tint = parseTint(v.tint);
  if (tint) panel.tint = tint;
  if (typeof v.category === 'string') panel.category = v.category;
  if (v.keep === true) panel.keep = true;
  if (typeof v.reload === 'number' && RELOAD_STEPS.includes(v.reload)) panel.reload = v.reload;
  const zoom = parseZoom(v.zoom);
  if (zoom) panel.zoom = zoom;
  const fit = parseFit(v.fit);
  if (fit) panel.fit = fit;
  // A469 (Enrico 22.12. 14:47): Bei ausgeschaltetem Entwickler-Modus bleibt die Akzentfarbe, sonst war sie nach dem Neuladen weg
  const dv = parseDevView(v.devView);
  if (dv && panel.dev) panel.devView = dv;
  else if (dv?.color) panel.devView = { color: dv.color };
  if (panel.dev && v.devKeep && typeof v.devKeep === 'object') {
    const k = v.devKeep as Record<string, unknown>;
    const kz = parseZoom(k.zoom);
    const kf = parseFit(k.fit);
    if (kz || kf) panel.devKeep = { ...(kz ? { zoom: kz } : {}), ...(kf ? { fit: kf } : {}) };
  }
  return panel;
}

/**
 * Anordnungen ab Format v5; bis v6 hießen die Areas `places`. Ältere (reiner Baum) entfallen und
 * entstehen beim Anzeigen neu.
 */
function arrangements(v: unknown): Record<string, Arrangement> {
  const out: Record<string, Arrangement> = {};
  if (!isObj(v)) return out;
  for (const [k, a] of Object.entries(v)) {
    const arr = isObj(a) && a.areas === undefined && isObj(a.places) ? { tree: a.tree, areas: a.places } : a;
    if (isArrangement(arr)) out[k] = arr;
  }
  return out;
}

function namedList(v: unknown): Named[] {
  return Array.isArray(v) ? v.filter((n): n is Named => isObj(n) && typeof n.id === 'string' && typeof n.name === 'string') : [];
}

/** Lesezeichen (F-30); fehlerhafte Einträge fallen weg, statt die ganze Arbeitsfläche zu verwerfen. */
const VIAS: OriginVia[] = ['hand', 'launcher', 'import', 'sample', 'workspace', 'note'];

/** F-185: Herkunft aus gespeicherten Daten; Unbrauchbares fällt weg. */
function originFrom(v: unknown): BookmarkOrigin | undefined {
  if (!isObj(v) || !VIAS.includes(v.via as OriginVia) || typeof v.at !== 'string' || Number.isNaN(Date.parse(v.at))) return undefined;
  const o: BookmarkOrigin = { via: v.via as OriginVia, at: v.at };
  for (const k of ['by', 'from', 'folder'] as const) if (typeof v[k] === 'string' && v[k]) o[k] = v[k] as string;
  return o;
}

function bookmarkList(v: unknown, panelIds: Set<string>, categoryIds: Set<string>): Bookmark[] {
  if (!Array.isArray(v)) return [];
  const out: Bookmark[] = [];
  for (const b of v) {
    if (!isObj(b) || typeof b.id !== 'string' || typeof b.url !== 'string' || !b.url) continue;
    const item: Bookmark = {
      id: b.id,
      title: typeof b.title === 'string' ? b.title : b.url,
      url: b.url,
      category: typeof b.category === 'string' && categoryIds.has(b.category) ? b.category : '',
      tags: strList(b.tags) ? (b.tags as string[]) : [],
      panels: strList(b.panels) ? (b.panels as string[]).filter((id) => panelIds.has(id)) : [],
    };
    if (typeof b.note === 'string' && b.note) item.note = b.note;
    const origin = originFrom(b.origin);
    if (origin) item.origin = origin;
    if (b.keep === true) item.keep = true;
    if (b.open === 'portal' || b.open === 'out') item.open = b.open;
    out.push(item);
  }
  return out;
}

/**
 * Prüft gespeicherte oder importierte Daten (F-121); null, wenn es keine Arbeitsfläche ist.
 * Nimmt auch Stände v4/v5 (Datei-Version 1/2) an und wandelt sie um.
 */
/**
 * F-51: Layouts je Desk. Nur bekannte Desks; das aktive Layout hat keinen Vorrat, alle anderen
 * brauchen einen gültigen. Ist etwas kaputt, fällt der ganze Eintrag des Desks weg (die aktuelle
 * Belegung bleibt ja in der Arbeitsfläche). A497: Auch ein einziges Layout behält Kennung und Namen, sonst hieß es nach
 * dem Neuladen wieder „Layout 1“, und das Standard-Layout zeigte ins Leere.
 */
export function parseDeskLayouts(v: unknown, winIds: Set<string>): Record<string, DeskLayouts> | undefined {
  if (!isObj(v)) return undefined;
  const out: Record<string, DeskLayouts> = {};
  for (const [win, d] of Object.entries(v)) {
    if ((win !== '' && !winIds.has(win)) || !isObj(d) || typeof d.active !== 'string' || !Array.isArray(d.list)) continue;
    const list: DeskLayout[] = [];
    let ok = true;
    for (const l of d.list) {
      if (!isObj(l) || typeof l.id !== 'string' || typeof l.name !== 'string' || list.some((x) => x.id === l.id)) { ok = false; break; }
      if (l.id === d.active) { list.push({ id: l.id, name: l.name }); continue; }
      const c = l.saved;
      if (!isObj(c) || !Array.isArray(c.panels)) { ok = false; break; }
      const panels = c.panels.map(parsePanel);
      if (panels.length === 0 || panels.some((p) => !p)) { ok = false; break; }
      const areaNames = namedList(c.areaNames).map((a) => {
        const tint = parseTint((a as { tint?: unknown }).tint);
        return tint ? { id: a.id, name: a.name, tint } : { id: a.id, name: a.name };
      });
      const ps = (panels as PanelMeta[]).map(({ win: _w, ...p }) => p);
      list.push({ id: l.id, name: l.name, saved: { panels: ps, layouts: arrangements(c.layouts), preferred: arrangements(c.preferred), areaNames } });
    }
    if (ok && list.some((l) => l.id === d.active)) out[win] = { active: d.active, list };
  }
  return Object.keys(out).length ? out : undefined;
}

/** F-206 v8: Notes & Docs Desk, Board-Layouts und Main Stage je Desk ('' = Main Desk). */
/**
 * F-210 Schritt 5 (V91): Notizen-Layouts eines Desks – Namen, Bäume je Einstellung (jedes Pad
 * einmal), gespeicherte Pads mit bekannten Sheets. Ohne gültiges aktives Layout fällt alles weg.
 */
function parseNotesLayouts(v: unknown, sheetIds: ReadonlySet<string>, winIds: Set<string>): NotesLayouts | undefined {
  if (!isObj(v) || typeof v.active !== 'string' || !Array.isArray(v.list)) return undefined;
  const list: NotesLayout[] = [];
  for (const l of v.list) {
    if (!isObj(l) || typeof l.id !== 'string' || !l.id || typeof l.name !== 'string' || !l.name.trim() || list.some((x) => x.id === l.id)) continue;
    const out: NotesLayout = { id: l.id, name: l.name.trim() };
    if (isObj(l.trees)) {
      const trees: Record<string, NonNullable<NotesLayout['trees']>[string]> = {};
      for (const [k, t] of Object.entries(l.trees)) {
        if (!isNode(t)) continue;
        const ids = treeLeaves(t);
        if (ids.length && ids.length === new Set(ids).size) trees[k] = t;
      }
      if (Object.keys(trees).length) out.trees = trees;
    }
    // V192 (F-250 L6): Main Stage im Task Desk
    const st = l.stage;
    if (isObj(st) && (st.kind === 'doc' || st.kind === 'note' || st.kind === 'portal') && typeof st.id === 'string' && st.id) out.stage = { kind: st.kind, id: st.id };
    if (l.id !== v.active) {
      const saved = isObj(l.saved) ? l.saved : {};
      out.saved = { pads: parsePads(saved.pads, sheetIds, winIds).map(({ desk: _d, ...p }) => p) };
    }
    list.push(out);
  }
  if (!list.some((l) => l.id === v.active)) return undefined;
  return { active: v.active, list, ...(v.kind === 'tasks' ? { kind: 'tasks' as const } : {}) };
}

function parseDeskNotes(v: unknown, winIds: Set<string>, sheetIds: ReadonlySet<string>): Record<string, DeskNotes> | undefined {
  if (!isObj(v)) return undefined;
  const out: Record<string, DeskNotes> = {};
  for (const [desk, d] of Object.entries(v)) {
    if (!(desk === '' || winIds.has(desk)) || !isObj(d)) continue;
    const dn: DeskNotes = {};
    if (d.noteMode === true) dn.noteMode = true;
    const board = parseNotesLayouts(d.board, sheetIds, winIds);
    if (board) dn.board = board;
    // V191 (F-250): Aufgaben-Layouts
    const tasks = parseNotesLayouts(d.tasks, sheetIds, winIds);
    if (tasks) dn.tasks = { ...tasks, kind: 'tasks' };
    const st = d.stage;
    if (isObj(st) && typeof st.area === 'string' && st.area) {
      dn.stage = {
        area: st.area,
        ...(st.fixed === true ? { fixed: true } : {}),
        ...(st.allDesks === true ? { allDesks: true } : {}),
        ...(st.insides === false ? { insides: false as const } : {}),
        ...(isObj(st.share) && ['left', 'right', 'top', 'bottom'].includes((st.share as { side?: string }).side ?? '') && isNum((st.share as { f?: number }).f) && (st.share as { f: number }).f > 0 && (st.share as { f: number }).f < 1
          ? { share: { side: (st.share as { side: 'left' | 'right' | 'top' | 'bottom' }).side, f: (st.share as { f: number }).f } }
          : {}),
        ...(isNum(st.minW) && (st.minW as number) > 0 ? { minW: st.minW as number } : {}),
        ...(isNum(st.minH) && (st.minH as number) > 0 ? { minH: st.minH as number } : {}),
      };
    }
    if (Object.keys(dn).length) out[desk] = dn;
  }
  return Object.keys(out).length ? out : undefined;
}

export function parseWorkspace(data: unknown, told?: (t: Trimmed) => void): Workspace | null {
  const read = parseWorkspaceRaw(data);
  const tidy = read && tidySeen(read); // A522: alte Listen „gemerkt“ einmal aufräumen
  if (!tidy) return null;
  // A532 (F-292): Stände älterer Fassungen auf die Grenzen bringen – überall gleich, damit der Abgleich nichts zurückholt
  const cut = trimLimits(tidy);
  told?.(cut);
  const ws = cut.ws;
  // V91 (F-210 Schritt 5): Baum aus V90 (geräteeigen) in das aktive Notizen-Layout übernehmen
  if (!Object.values(ws.padDesks ?? {}).some((d) => d.notes)) return ws;
  return adoptOldTree(ws, (desk) => {
    const s = ws.winSetup[desk] ? parseLayoutKey(ws.winSetup[desk]) : null;
    return s ? linesKey(s.cls, s.orientation) : 'any';
  });
}

function parseWorkspaceRaw(data: unknown): Workspace | null {
  if (!isObj(data) || !Array.isArray(data.panels)) return null;
  const panels = data.panels.map(parsePanel);
  if (panels.some((p) => !p)) return null;
  const embed: Record<string, boolean> = {};
  if (isObj(data.embed)) for (const [k, v] of Object.entries(data.embed)) if (typeof v === 'boolean') embed[k] = v;
  const lines: Record<string, 1 | 2> = {};
  if (isObj(data.lines)) for (const [k, v] of Object.entries(data.lines)) if (v === 1 || v === 2) lines[k] = v;
  // F-163: Farben der Kategorie prüfen; Unbrauchbares fällt weg
  // F-183 Stufe 2: Zeichen nur aus dem Satz
  const categories: Category[] = namedList(data.categories).map((c) => {
    const tint = parseTint((c as { tint?: unknown }).tint);
    const icon = (c as { icon?: unknown }).icon;
    return {
      id: c.id,
      name: c.name,
      ...(tint ? { tint } : {}),
      ...(typeof icon === 'string' && (CATEGORY_ICONS as readonly string[]).includes(icon) ? { icon } : {}),
    };
  });
  const catIds = new Set(categories.map((c) => c.id));
  for (const p of panels as PanelMeta[]) if (p.category && !catIds.has(p.category)) delete p.category;
  const siteCategory: Record<string, string> = {};
  if (isObj(data.siteCategory)) for (const [k, v] of Object.entries(data.siteCategory)) if (typeof v === 'string' && (v === '' || catIds.has(v))) siteCategory[k] = v;
  // V224: eigene Namen der eingebauten Vorschläge der Sortierhilfe
  const sortRename = cleanSortRename(data.sortRename);
  // V196 (F-90 Rest): eigene Timer-Regeln
  const timerRules = cleanTimerRules(data.timerRules);
  const timerIds = new Set(timerRules.map((r) => r.id));
  // F-164: ausgeschaltete Regeln – nur bekannte Arten, ohne Doppelte
  // V196: bisher gingen „invite“, „pause“ und „arbzg“ beim Laden verloren (blieben nach Neuladen an) – jetzt alle eingebauten
  const rulesOff = Array.isArray(data.rulesOff)
    ? [...new Set((data.rulesOff as unknown[]).filter((x): x is string => typeof x === 'string' && ((x.startsWith('tint:') && catIds.has(x.slice(5))) || /^site:./.test(x) || (x.startsWith('timer:') && timerIds.has(x.slice(6))) || ['ask', 'collect', 'invite', 'pause', 'arbzg'].includes(x))))]
    : [];
  const rulesOn = Array.isArray(data.rulesOn) ? [...new Set((data.rulesOn as unknown[]).filter((x): x is string => x === 'offer'))] : [];
  // F-51: Desks früh prüfen, damit Sammlungen von Portalen in gespeicherten Layouts erhalten bleiben
  const winIdsEarly = new Set(namedList(data.windows).map((w) => w.id));
  const deskLayouts = parseDeskLayouts(data.deskLayouts, winIdsEarly);
  // F-116: Spaces (früher Spheres/areas) und Cases; A534: ohne gültigen Space bleibt der Case ohne Space
  const spheres = parseSpaces(data.spheres ?? data.areas);
  const scenarios = parseCases(data.scenarios, spheres);
  const layoutCases = parseLayoutCases(data.layoutCases, scenarios);
  const activeCase = parseActiveCase(data.activeCase, scenarios);
  // V264 (F-116): Space je Desk, Zeitplan, Stellung von Hand (geräteeigen)
  const spaceIds = new Set(spheres.map((s) => s.id));
  const deskSpaces = parseDeskSpaces(data.deskSpaces, winIdsEarly, spaceIds);
  const workPlan = parseWorkPlan(data.workPlan);
  const vacation = parseVacation(data.vacation); // A542
  const afterWork = hasWork({ spheres }) ? parseAfterWork(data.afterWork) : undefined;
  for (const p of panels as PanelMeta[]) if (p.sphere !== undefined && spaceField(p.sphere, spaceIds) === undefined) delete p.sphere;
  const own = parseDevices(data); // A522: Desks der übrigen Geräte
  const storedIds = Object.values(deskLayouts ?? {}).flatMap((d) => d.list.flatMap((l) => l.saved?.panels.map((p) => p.id) ?? []));
  const bookmarks = bookmarkList(
    data.bookmarks,
    new Set([...(panels as PanelMeta[]).map((p) => p.id), ...storedIds, ...packedPanelIds(own.deskSets)]),
    new Set(categories.map((c) => c.id)),
  );
  // F-128: Namen der Areas; Zuordnungen zu unbekannten Namen fallen weg.
  // F-154: alte Standardnamen („NewArea 3“, „NewSlot 3“) heißen jetzt „Slot 3“.
  const areaNames = namedList(data.areaNames).map((a) => {
    const m = /^New(?:Area|Slot) (\d+)$/.exec(a.name);
    // F-162: Farben des Slots prüfen; Unbrauchbares fällt weg
    const tint = parseTint((a as { tint?: unknown }).tint);
    const entry = { id: a.id, name: m ? `Slot ${m[1]}` : a.name };
    return tint ? { ...entry, tint } : entry;
  });
  const portalSets = parsePortalSets(data.portalSets);
  const nameIds = new Set(areaNames.map((a) => a.id));
  for (const p of panels as PanelMeta[]) if (p.areaName && !nameIds.has(p.areaName)) delete p.areaName;
  // F-27: Panels in unbekannten Fenstern kommen ins Hauptfenster.
  const windows = namedList(data.windows);
  const winIds = new Set(windows.map((w) => w.id));
  const setSlots = parseSetSlots(data.setSlots, winIds, portalSets);
  for (const p of panels as PanelMeta[]) if (p.win && !winIds.has(p.win)) delete p.win;
  // F-28: Einstellung je Fenster; nur bekannte Fenster und gültige Schlüssel des Fensters.
  const winSetup: Record<string, string> = {};
  if (isObj(data.winSetup))
    for (const [k, v] of Object.entries(data.winSetup))
      if ((k === '' || winIds.has(k)) && typeof v === 'string' && (parseLayoutKey(v)?.win ?? '') === k) winSetup[k] = v;
  // F-24: Zuletzt geschlossen – nur gültige Einträge, Desks wie oben.
  const closed: Closed[] = [];
  if (Array.isArray(data.closed))
    for (const c of data.closed) {
      if (!isObj(c) || typeof c.id !== 'string' || !isNum(c.at)) continue;
      const win = typeof c.win === 'string' && winIds.has(c.win) ? c.win : '';
      if (c.kind === 'portal') {
        const panel = parsePanel(c.panel);
        if (panel) closed.push({ id: c.id, kind: 'portal', win, at: c.at as number, panel, ...(typeof c.area === 'string' ? { area: c.area } : {}) });
      } else if (c.kind === 'tab' && isObj(c.tab) && typeof c.tab.id === 'string' && typeof c.panelId === 'string') {
        const tab = parseTab(c.tab);
        if (tab) closed.push({ id: c.id, kind: 'tab', win, at: c.at as number, tab, index: isNum(c.index) ? (c.index as number) : 0, panelId: c.panelId, panelName: typeof c.panelName === 'string' ? c.panelName : '' });
      }
    }
  // F-206: Notizen und Ansichten; Tabs auf Unbekanntes bleiben stehen (zeigen „Notiz fehlt“, kommt evtl. per Abgleich)
  const parsedNotes = parseNotes(data.notes, catIds);
  const noteViews = parseNoteViews(data.noteViews, new Set(parsedNotes.map((n) => n.id)), catIds);
  // F-206 v8: Projekte, Personen, Pads; Bezüge der Notes nur auf Bekanntes
  const projects = cleanProjectRefs(parseProjects(data.projects, new Set(scenarios.map((c) => c.id))), new Set(parsedNotes.map((n) => n.id)));
  const moved = personsFromDelegated(fixDelegated(parsedNotes, new Set(noteViews.map((v) => v.id))), parsePersons(data.persons));
  const persons = moved.persons;
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const personIds = new Set(persons.map((p) => p.id));
  // F-226 (V109): Phase nur im eigenen Projekt, Einsätze nur bekannte Personen
  const notes0 = cleanRefs(moved.notes, new Set(projects.map((p) => p.id)), personIds).map((n) => cleanGpmRefs(n, projectMap, personIds));
  // V189 (F-248): Dokumente; alte Datei-Anhänge (`file`) werden zu Dokumenten mit Verweis `doc`
  const adopted = adoptFiles(notes0, parseDocs(data.docs), new Set(projects.map((p) => p.id)));
  const notes = adopted.notes;
  const docs = adopted.docs;
  // V193 (W8): Dokument-Reiter `doc:<Id>` gelten wie Sheets (auch in gemerkten Layouts)
  const tabIds = new Set([...noteViews.map((v) => v.id), ...docs.map((d) => docSheet(d.id)), ZEN_SHEET]);
  const pads = parsePads(data.pads, tabIds, winIds);
  const deskGroups = parseDeskGroups(data.deskGroups, new Set((panels as PanelMeta[]).map((p) => p.id)), winIds);
  const padDesks = parsePadDesks(data.padDesks, new Set(pads.map((p) => p.id)), winIds);
  const deskNotes = parseDeskNotes(data.deskNotes, winIds, tabIds);
  const focusViews = parseFocusViews(data.focusViews);
  // V88 (BL1): eigene Board-Vorlagen
  const boardTemplates = parseBoardTemplates(data.boardTemplates);
  // F-221 / F-220 (Dateiformat 11): Feedback, Einstellung „War das Melden einfach?“, Ordnung der Räder
  const feedback = parseFeedback(data.feedback);
  const topics = parseTopics(data.topics); // V334 (P-01 B4)
  const feedbackPrefs = parseFeedbackPrefs(data.feedbackPrefs);
  const wheels = parseWheels(data.wheels);
  // V116 (K7): Arbeitskalender
  const calendar = parseCalendar(data.calendar);
  // V122 (F-231 K4): gemeinsame Tag-Farben
  const tagColors = parseTagColors(data.tagColors);
  const docColors = parseDocColors(data.docColors); // V313 (F-275)
  // V117 (Inside): Bindungen nur an vorhandene Desks und Projekte
  const deskProjects = parseDeskProjects(data.deskProjects, winIds, new Set(projects.map((p) => p.id)));
  // F-222 (N11): Entscheidungen, Projekt-Bezug nur auf vorhandene Projekte
  const decisions = parseDecisions(data.decisions, new Set(projects.map((p) => p.id)));
  // F-226 (V109, G4): eigene Formular-Vorlagen
  const formTemplates = parseFormTemplates(data.formTemplates);
  const caseTemplates = parseCaseTemplates(data.caseTemplates); // V265 (F-116 Schritt 3)
  // V155 (F-236 G2): Layout-Vorlagen ohne Projekt
  const layoutTemplates = parseLayoutTemplates(data.layoutTemplates);
  // V187 (S, Z16): Stechuhr und Grenze für große Abweichungen
  const clock = parseClock(data.clock);
  const devLimit = isObj(data.devLimit) && isNum((data.devLimit as Record<string, unknown>).pct) && isNum((data.devLimit as Record<string, unknown>).h)
    ? { pct: Math.max(1, Math.min(500, Math.round((data.devLimit as { pct: number }).pct))), h: Math.max(0, Math.min(1000, (data.devLimit as { h: number }).h)) }
    : undefined;
  return {
    ...(docs.length ? { docs: carrySpaces(data.docs, docs, spaceIds) } : {}),
    ...(deskSpaces ? { deskSpaces } : {}),
    ...(workPlan ? { workPlan } : {}),
    ...(vacation ? { vacation } : {}),
    ...(afterWork ? { afterWork } : {}),
    ...(clock ? { clock } : {}),
    ...(devLimit ? { devLimit } : {}),
    ...(layoutTemplates.length ? { layoutTemplates } : {}),
    ...(decisions.length ? { decisions } : {}),
    ...(formTemplates.length ? { formTemplates } : {}),
    ...(caseTemplates.length ? { caseTemplates } : {}),
    ...(feedback.length ? { feedback } : {}),
    ...(topics.length ? { topics } : {}),
    ...(feedbackPrefs ? { feedbackPrefs } : {}),
    ...(wheels ? { wheels } : {}),
    ...(calendar ? { calendar } : {}),
    ...(tagColors ? { tagColors } : {}),
    ...(docColors ? { docColors } : {}),
    ...(deskProjects ? { deskProjects } : {}),
    ...(boardTemplates.length ? { boardTemplates } : {}),
    ...(pads.length ? { pads: carrySpaces(data.pads, pads, spaceIds) } : {}),
    ...(padDesks ? { padDesks } : {}),
    ...(projects.length ? { projects: carrySpaces(data.projects, projects, spaceIds) } : {}),
    ...(persons.length ? { persons } : {}),
    ...(deskNotes ? { deskNotes } : {}),
    ...(focusViews ? { focusViews } : {}),
    ...(closed.length ? { closed } : {}),
    ...(notes.length ? { notes: carrySpaces(data.notes, notes, spaceIds) } : {}),
    ...(noteViews.length ? { noteViews: carrySpaces(data.noteViews, noteViews, spaceIds) } : {}),
    ...(isObj(data.focus) ? { focus: fixRule(data.focus as Partial<FocusRule>) } : {}),
    ...(parseProfile(data.profile) ? { profile: parseProfile(data.profile) } : {}),
    ...(parsePruefSeen(data.pruef) ? { pruef: parsePruefSeen(data.pruef)! } : {}),
    ...own,
    ...(parseSyncStamps(data.sync) ? { sync: parseSyncStamps(data.sync)! } : {}),
    panels: panels as PanelMeta[],
    layouts: arrangements(data.layouts),
    preferred: arrangements(data.preferred),
    lines,
    nextNumber: isNum(data.nextNumber) ? (data.nextNumber as number) : panels.length + 1,
    spheres,
    scenarios,
    ...(portalSets.length ? { portalSets } : {}),
    ...(layoutCases ? { layoutCases } : {}),
    ...(activeCase ? { activeCase } : {}),
    // V209 (F-64): Portal-Gruppen je Desk, hervorgehobene Gruppe (geräteeigen), Art des Zurücktretens
    ...(deskGroups ? { deskGroups } : {}),
    ...(parseGroupOn(data.groupOn, deskGroups) ? { groupOn: parseGroupOn(data.groupOn, deskGroups) } : {}),
    ...(parseGroupMode(data.groupMode) ? { groupMode: parseGroupMode(data.groupMode) } : {}),
    embed,
    bookmarks,
    categories,
    ...(Object.keys(siteCategory).length ? { siteCategory } : {}),
    ...(sortRename ? { sortRename } : {}),
    ...(rulesOff.length ? { rulesOff } : {}),
    ...(rulesOn.length ? { rulesOn } : {}),
    ...(timerRules.length ? { timerRules } : {}),
    ...(parseRuleSet(data.ruleSet) ? { ruleSet: parseRuleSet(data.ruleSet) } : {}),
    ruler: isObj(data.ruler)
      ? {
          on: data.ruler.on === true,
          labels: data.ruler.labels !== false,
          color: isNum(data.ruler.color) && (data.ruler.color as number) >= 0 && (data.ruler.color as number) < RULER_COLORS.length ? Math.floor(data.ruler.color as number) : 0,
        }
      : { ...RULER_DEFAULT },
    areaNames,
    nextArea: isNum(data.nextArea) && (data.nextArea as number) >= 1 ? Math.floor(data.nextArea as number) : areaNames.length + 1,
    look: parseLook(data.look),
    windows,
    winSetup,
    ...(setSlots ? { setSlots } : {}),
    deskLooks: parseDeskLooks(data.deskLooks, winIds),
    ...(deskLayouts ? { deskLayouts } : {}),
    ...(isNum(data.pause) && (PAUSE_CHOICES as readonly number[]).includes(data.pause as number) ? { pause: data.pause as number } : {}),
    ...(isNum(data.pauseShown) && (SHOWN_CHOICES as readonly number[]).includes(data.pauseShown as number) ? { pauseShown: data.pauseShown as number } : {}),
    ...(isEngine(data.engine) && data.engine !== ENGINE_DEFAULT ? { engine: data.engine } : {}),
  };
}

export function loadWorkspace(): Workspace {
  if (PROBE) return probeWorkspace();
  if (DEMO) return loadDemo();
  try {
    let raw = localStorage.getItem(KEY);
    HOLD.known = raw;
    for (const k of OLD_KEYS) raw ??= localStorage.getItem(k);
    // F-133: erster Besuch – Beispiel-Layout statt leerer Panels.
    if (!raw) return withPruefliste(demoWorkspace());
    let parsed: Workspace | null = null;
    try {
      parsed = parseWorkspace(JSON.parse(raw), noteTrim);
    } catch (e) {
      // V304 (loadGuard.ts): Ladefehler – nichts speichern, nichts abgleichen, Original bleibt
      markLoadFailed(e, raw);
      return defaultWorkspace();
    }
    if (!parsed) {
      markLoadFailed(new Error('Arbeitsstand nicht lesbar'), raw);
      return defaultWorkspace();
    }
    return withPruefliste(parsed);
  } catch (e) {
    markLoadFailed(e, null);
    return defaultWorkspace();
  }
}

/** V334: Demo-Bereich – gespeicherter Demo-Stand oder der Ausgangsstand; ohne Prüfliste, ohne alte Schlüssel. */
function loadDemo(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    HOLD.known = raw;
    const parsed = raw ? parseWorkspace(JSON.parse(raw)) : null;
    return parsed ?? crmDemoWorkspace();
  } catch {
    return crmDemoWorkspace();
  }
}

/** V285 (F-269): Prüfliste der Testphase als To-do-Liste – einmal anlegen, neue Punkte ergänzen; gemerkt je Gerät. */
// v2: v1 merkte sich „angelegt“, bevor die Liste gespeichert war – ein zweites Laden hielt sie dann für gelöscht
const PRUEF_KEY = 'esource.pruefliste.v2';
let pruefNew = false;
/** V285: Wurde die Prüfliste bei diesem Start neu angelegt? Gibt das nur einmal zurück. */
export function takePruefNew(): boolean {
  const was = pruefNew;
  pruefNew = false;
  return was;
}
function withPruefliste(ws: Workspace): Workspace {
  return pruefSeed(ws, true);
}
/**
 * V328: Nach einem übernommenen Stand (Gist-Abgleich) die Prüfliste wie beim Laden prüfen – fehlende Punkte ohne
 * Lösch-Vermerk kommen wieder. Speichert nicht selbst (der Aufrufer speichert den übernommenen Stand).
 */
export function reseedPruefliste(ws: Workspace): Workspace {
  return pruefSeed(ws, false);
}
/**
 * V348 (Befund Enrico 09.12. 10:20 – am Rechner der Dozentin war die Prüfliste die erste Anzeige): Die Prüfliste gehört
 * nur auf Enricos eigene Geräte. Beim Laden kommt sie nur dazu, wenn dieser Browser schon eine hatte (Merker oder Sheet)
 * oder mit dem Abgleich (Gist) verbunden ist; ein fremder, frischer Browser bekommt sie nicht. Nach einem Abgleich
 * (`reseedPruefliste`) gilt das Gerät als eigenes.
 */
export function ownPruefDevice(ws: Workspace): boolean {
  if ((ws.noteViews ?? []).some((v) => v.id === PRUEFLISTE_VIEW) || ws.pruef) return true;
  try {
    if (localStorage.getItem(PRUEF_KEY) !== null) return true;
    const g: unknown = JSON.parse(localStorage.getItem('esource.gist.v1') ?? 'null');
    return isObj(g) && typeof g.token === 'string' && g.token !== '';
  } catch {
    return false;
  }
}
function pruefSeed(ws: Workspace, save: boolean): Workspace {
  if (!mayStore()) return ws;
  if (save && !ownPruefDevice(ws)) return ws;
  try {
    // V309 (Vorschlag b): Merker am Arbeitsstand; der alte Gerätemerker wird einmal hineinvereinigt (nichts geht verloren)
    let device: unknown = null;
    try {
      device = JSON.parse(localStorage.getItem(PRUEF_KEY) ?? 'null');
    } catch {
      device = null;
    }
    const seen = unionPruefSeen(parsePruefSeen(device), ws.pruef) ?? { view: false, nrs: [] };
    const r = seedPruefliste(ws, seen);
    const out: Workspace = JSON.stringify(ws.pruef ?? null) === JSON.stringify(r.seen) && r.ws === ws ? ws : { ...r.ws, pruef: r.seen };
    // erst die Arbeitsfläche mit der Liste (und dem Merker) speichern, dann den Gerätemerker – nie umgekehrt
    if (save && out !== ws) saveWorkspace(out);
    // eben (wieder) angelegt – App öffnet sie einmal als Pad (V304: auch nach Verschwinden)
    if (!(ws.noteViews ?? []).some((v) => v.id === PRUEFLISTE_VIEW) && (r.ws.noteViews ?? []).some((v) => v.id === PRUEFLISTE_VIEW)) pruefNew = true;
    localStorage.setItem(PRUEF_KEY, JSON.stringify(r.seen));
    return out;
  } catch {
    return ws;
  }
}

/**
 * Eine in einem Panel eingebettete E-Source (F-18) liest dieselbe Arbeitsfläche, speichert aber
 * nicht: Sonst überschreiben sich äußere und innere E-Source gegenseitig.
 */
// Testbelegung (?test=voll) speichert ebenfalls nichts.
const EMBEDDED = (typeof window !== 'undefined' && window.self !== window.top) || PROBE;

/** V157: Darf diese Seite speichern und den Gerätespeicher aufräumen? Nein in der Testbelegung und eingebettet. */
export function mayStore(): boolean {
  // V334: auch nicht im Demo-Bereich – er kennt die echten Bilder, Töne und Tinte nicht
  return !EMBEDDED && !DEMO;
}

/** Zeitpunkte für die Abgleich-Regel (F-121), in Millisekunden. */
export interface SyncMeta {
  /** Letzte Änderung der Arbeitsfläche auf diesem Gerät. */
  changedAt: number;
  /** Letzter Export oder Import auf diesem Gerät. */
  syncedAt: number;
}
const META_KEY = 'esource.sync.v1';

export function loadSyncMeta(): SyncMeta {
  try {
    const m: unknown = JSON.parse(localStorage.getItem(META_KEY) ?? 'null');
    if (isObj(m) && isNum(m.changedAt) && isNum(m.syncedAt)) return { changedAt: m.changedAt as number, syncedAt: m.syncedAt as number };
  } catch {
    // unlesbar: wie neu
  }
  return { changedAt: 0, syncedAt: 0 };
}

export function saveSyncMeta(m: SyncMeta): void {
  if (EMBEDDED) return;
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  } catch {
    // ohne Speicher keine Regel, Arbeitsfläche läuft weiter
  }
}

/**
 * F-121: Importierte Arbeitsfläche speichern und als abgeglichen markieren. Danach findet das
 * automatische Speichern keinen Unterschied mehr und zählt den Import nicht als Änderung.
 */
export function storeImported(ws: Workspace): void {
  if (EMBEDDED) return;
  // ein bewusster Import ist wieder ein gewollter Stand
  clearLoadFailed();
  try {
    HOLD.known = stampWs(ws);
    localStorage.setItem(KEY, HOLD.known);
    const now = Date.now();
    saveSyncMeta({ changedAt: now, syncedAt: now });
  } catch {
    // ohne Speicher läuft die Arbeitsfläche trotzdem weiter
  }
}

/** Felder, die nur zu diesem Gerät gehören und beim Abgleich (F-169) nicht übernommen werden. */
/** F-206 v8: dazu Pad-Plätze und Dock je Desk (Datenmodell V65). */
/** V187 (Z22): dazu die Stechuhr – jedes Gerät stempelt für sich, bis Konten kommen (F-81). */
/** V209 (F-64 G8): dazu die hervorgehobene Portal-Gruppe je Desk. */
/** V264 (F-116 FS7): dazu die Stellung „Arbeit · Feierabend“ von Hand. */
/** A523 (F-290 M7): dazu der Slot, in dem eine Collection zuletzt lag. */
export const DEVICE_FIELDS = ['winSetup', 'setSlots', 'padDesks', 'clock', 'groupOn', 'afterWork'] as const;

/** Stand ohne geräteeigene Felder (für Vergleiche beim Abgleich). */
export function sharedPart(ws: Workspace): string {
  const copy: Record<string, unknown> = { ...ws };
  for (const k of DEVICE_FIELDS) delete copy[k];
  delete copy[WRITER_MARK];
  return JSON.stringify(copy);
}

/** Unterscheidet sich der neue Stand vom gespeicherten nur in geräteeigenen Feldern? */
export function onlyDeviceChanged(prevJson: string, ws: Workspace): boolean {
  try {
    return sharedPart(JSON.parse(prevJson) as Workspace) === sharedPart(ws);
  } catch {
    return false;
  }
}

/**
 * V348 (Regel „Ein älteres Fenster löscht nichts, was es nicht kennt“, Befund Enrico 09.12. 08:32 – Ordner-Tab sprang
 * sofort zurück, weil ein Fenster mit älterem Stand jede Änderung ohne das neue Tab-Feld zurückschrieb):
 * Jeder Speicherstand trägt oben die Kennung `_w` mit dem Stand der schreibenden Fassung. Fehlt sie, ist er älter als V348.
 * A470 (Befund beim Online-Prüfen: Farbe und Reiter „Untersuchen“ verschwanden nach 0,4 s): Die Kennung war immer 1, ein
 * Fenster von V348 bis A469 galt darum als aktuell. **Kommt ein Feld an Tab oder `devView` dazu: `WRITER_REV` um 1 erhöhen
 * und das Feld unten mit diesem Stand eintragen** (`TAB_SINCE`, `VIEW_SINCE`; ohne Eintrag baut TypeScript nicht).
 */
export const WRITER_MARK = '_w';
export const WRITER_REV = 3;
export const stampWs = (ws: Workspace): string => JSON.stringify({ ...ws, [WRITER_MARK]: WRITER_REV });
/** Stand der Fassung, die das geschrieben hat: 0 = vor V348 (ohne Kennung), 1 = V348 bis A469; unlesbar = wie diese. */
export function writerRev(raw: string | null): number {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (!isObj(v)) return WRITER_REV;
    const w = v[WRITER_MARK];
    return typeof w === 'number' ? w : 0;
  } catch {
    return WRITER_REV;
  }
}
/** Kommt dieser gespeicherte Stand von einer älteren Fassung? */
export const fromOldWriter = (raw: string | null): boolean => writerRev(raw) < WRITER_REV;
/** Was ein Tab zeigt – hat der fremde Tab nichts davon, hat die ältere Fassung es womöglich nur nicht gekannt. */
const TAB_SHOWS = ['url', 'note', 'view', 'project', 'doc', 'folder', 'inspect'] as const;
/** A470: ab welchem Stand (`_w`) eine Fassung dieses Feld sicher kennt. Vollständig, damit kein neues Feld vergessen wird. */
export const TAB_SINCE: Record<keyof Tab, number> = { id: 0, url: 1, history: 1, pos: 1, keep: 1, note: 1, view: 1, project: 1, projectView: 1, doc: 1, folder: 1, inspect: 2 };
/** A522: Felder des Arbeitsstands, die ältere Fassungen beim Lesen wegwerfen */
export const WS_SINCE = { deskOwner: 3, deskSets: 3, devices: 3 } as const satisfies Partial<Record<keyof Workspace, number>>;
export const VIEW_SINCE: Record<keyof DevView, number> = { device: 1, turned: 1, scale: 1, grid: 1, inspect: 1, inspectW: 1, color: 2 };
/**
 * V348: Stand einer älteren Fassung übernehmen, ohne Tab-Inhalte zu verlieren, die sie nicht kennt: Ist ein Tab dort leer
 * (zeigt nichts), hier aber nicht, bleiben die hiesigen Felder, die dort fehlen. Gelöschte Tabs und Portale bleiben gelöscht.
 * A470: nur Inhalte, die eine Fassung vom Stand `rev` nicht kennen konnte – wer dort eine Seite leert, leert sie auch hier.
 * Dazu die Farbe im Entwickler-Modus (A468): Seit A469 wird jede Wahl gespeichert, eine fehlende ist also nur unbekannt.
 */
export function keepNewTabFields(mine: Workspace, theirs: Workspace, rev = 0): Workspace {
  const unknown = TAB_SHOWS.filter((k) => TAB_SINCE[k] > rev);
  const mp = new Map(mine.panels.map((p) => [p.id, p]));
  let changed = false;
  const panels = theirs.panels.map((p) => {
    const m = mp.get(p.id);
    if (!m) return p;
    const mt = new Map(m.tabs.map((t) => [t.id, t]));
    let hit = false;
    const tabs = p.tabs.map((t) => {
      const own = mt.get(t.id);
      if (!own || TAB_SHOWS.some((k) => t[k] !== undefined)) return t;
      const extra = Object.fromEntries(Object.entries(own).filter(([k]) => !(k in t)));
      if (!unknown.some((k) => k in extra)) return t;
      hit = true;
      return { ...t, ...extra };
    });
    const color = VIEW_SINCE.color > rev && !p.devView?.color ? m.devView?.color : undefined;
    if (!hit && !color) return p;
    changed = true;
    return { ...p, ...(hit ? { tabs } : {}), ...(color ? { devView: { ...p.devView, color } } : {}) };
  });
  const kept = Object.fromEntries((Object.keys(WS_SINCE) as (keyof typeof WS_SINCE)[]).filter((k) => WS_SINCE[k] > rev && theirs[k] === undefined && mine[k] !== undefined).map((k) => [k, mine[k]]));
  const next = Object.keys(kept).length ? { ...theirs, ...kept } : theirs;
  return changed ? { ...next, panels } : next;
}

/** Geholter Stand mit den geräteeigenen Feldern dieses Geräts (F-169). */
export function keepDeviceFields(remote: Workspace, local: Workspace): Workspace {
  const out: Record<string, unknown> = { ...remote };
  for (const k of DEVICE_FIELDS) {
    if (local[k] !== undefined) out[k] = local[k];
  }
  return out as unknown as Workspace;
}

/** V303: der gespeicherte Stand, den dieses Fenster zuletzt kannte (geladen, selbst geschrieben oder übernommen). */
/**
 * V307 (Regel „Ein Neuladen von Modulen vergisst nichts“): Der zuletzt gesehene Stand lag in einer Modul-Variable.
 * Lud der Dev-Server `storage.ts` beim Speichern einer Datei neu ein, stand er wieder auf `null` – die offene Seite
 * führte dann nicht mehr zusammen, sondern überschrieb, was ein anderes Fenster inzwischen gespeichert hatte
 * (so ging Prüfpunkt 142 verloren). Jetzt hängt er an `globalThis` und überlebt das Neuladen.
 */
const HOLD = ((globalThis as { __esStoreHold?: { known: string | null } }).__esStoreHold ??= { known: null });
/** V303: ein anderes Fenster hat gespeichert und dieses hat es übernommen (storage-Ereignis, Aufwachen). */
export function noteKnown(raw: string | null): void {
  HOLD.known = raw;
}
/** V303: Hat ein anderes Fenster seit dem letzten Stand dieses Fensters gespeichert? Dann den neuen Stand. */
export function newerStored(): string | null {
  try {
    const cur = localStorage.getItem(KEY);
    return cur !== null && HOLD.known !== null && cur !== HOLD.known ? cur : null;
  } catch {
    return null;
  }
}

/**
 * Speichert den Stand. V303 (Regel: kein Fenster überschreibt neuere Änderungen eines anderen): hat inzwischen ein
 * anderes Fenster gespeichert, werden beide Stände zusammengeführt (staleMerge.ts) – Rückgabe ist dann der
 * zusammengeführte Stand, den das Fenster übernehmen muss; sonst `ws` selbst.
 */
export function saveWorkspace(ws: Workspace): Workspace {
  if (EMBEDDED) return ws;
  // V304: nach einem Ladefehler nie speichern – sonst überschreibt der Ersatzstand den echten
  if (loadFailed()) return ws;
  try {
    let out = ws;
    let next = stampWs(ws);
    const prev = localStorage.getItem(KEY);
    if (prev === next) return ((HOLD.known = prev), ws); // nichts geändert (z. B. direkt nach dem Laden)
    if (prev !== null && HOLD.known !== null && prev !== HOLD.known) {
      const base = parseWorkspace(JSON.parse(HOLD.known));
      const got = parseWorkspace(JSON.parse(prev));
      // A470: auch hier löscht ein älteres Fenster nichts, was es nicht kennt (verpasstes storage-Ereignis)
      const theirs = got && keepNewTabFields(ws, got, writerRev(prev));
      if (base && theirs) {
        // A522: Zeigt ein Fenster inzwischen die Desks eines anderen Geräts, vorher auf dieselben Desks drehen
        const to = ws.deskOwner !== base.deskOwner ? ws.deskOwner : theirs.deskOwner;
        out = to ? mergeStale(face(base, to), face(ws, to), face(theirs, to)) : mergeStale(base, ws, theirs);
        next = stampWs(out);
        if (next === prev) return ((HOLD.known = prev), out);
      }
    }
    localStorage.setItem(KEY, next);
    HOLD.known = next;
    // Der allererste Stand (leeres Gerät) zählt nicht als Änderung, sonst fragt der erste Import unnötig.
    // V58: Nur geräteeigene Felder geändert (Bildschirm-Einstellung je Fenster) zählt ebenfalls nicht –
    // sonst hält jedes Gerät beim Öffnen seinen Stand für neuer und überschreibt beim Abgleich die anderen.
    if (!DEMO && prev !== null && !onlyDeviceChanged(prev, out)) saveSyncMeta({ ...loadSyncMeta(), changedAt: Date.now() });
    return out;
  } catch {
    // Speicher voll oder gesperrt (z. B. privater Modus): Arbeitsfläche läuft weiter, nur ohne Speichern.
    return ws;
  }
}
