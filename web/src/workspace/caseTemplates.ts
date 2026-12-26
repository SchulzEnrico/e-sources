/**
 * V265 (F-116 Schritt 3, Doc V218 V1 + V2, FS9/FS10): Case-Vorlagen.
 *
 * - Eine Vorlage hält Space (Name, Arbeit ja/nein), Case-Name und -Farbe, die benannten Portale des Cases mit Name, Farbe und
 *   Adressen (`sets`, A505) sowie die hervorgehobene Gruppe – keine Notizen, Verläufe, Anmeldungen oder Verweise auf eigene Inhalte (FS9).
 * - V1: „Als Vorlage speichern …“ am Case (`templateFromCase`), V2: drei mitgelieferte Vorlagen (`BUILTIN_TEMPLATES`).
 * - Anlegen (`applyTemplate`): Spaces suchen oder anlegen, Case anlegen, Collections zuordnen. Gibt es schon eine mit dem Namen, gilt
 *   diese unverändert, sonst entsteht sie neu.
 * - A507: Cases und Layouts haben keinen Zusammenhang, eine Vorlage kennt deshalb keine Layouts mehr. Portale aus den Layouts älterer
 *   Vorlagen werden beim Laden zu benannten Portalen (`fromLayouts`). `layouts: []` bleibt gespeichert, sonst ließe ein Gerät
 *   mit A505 oder A506 die Vorlage beim Laden fallen.
 * - A540 (F-290, Doc A531 „Case-Vorlagen nehmen den Plan mit“): dazu der Plan mit seinen Pads, der Stammplatz jeder Collection, alle Spaces
 *   und das Projekt. Im Plan stehen Namen statt Kennungen. Pads kommen als leere Sheets mit, ihr Inhalt nie (FS9). Projekt und Gruppe gelten
 *   nur, wenn es sie mit diesem Namen schon gibt. Der freie Desk bleibt beim Anlegen, wie er ist (P6), aufgerufen wird der Case danach.
 */
import { SYNC_ROOM } from './syncRoom';
import type { Case, CasePad, CasePlan, ColState, NoteViewKind, SetHome, Tint, Workspace } from './types';
import { addCase, addSpace, casesOf } from './cases';
import { groupsOf, setCaseGroup } from './groups';
import { sameUrlKey } from './bookmarks';
import { parsePlan } from './casePlan';
import { type Over, isOver } from './deskScroll';
import { setsOfCase } from './caseSets';
import { spacesOfCase, withSpaces } from './caseSpaces';
import { isColColor } from './columnLook';
import { isZenSheet } from './docs';
import { parseHome } from './homePlace';
import { COLUMN_MAX, createView, viewById, viewsOf } from './notes';
import { SEEN_MAX, isOwnName, pagesOf } from './portalSets';
import { projectOfCase } from './projectCase';
import { parseTint } from './tint';
import { isWorkName, setSpacePriv, setSpaceWork } from './afterWork';
import { CASE_TPL_TEXT as T } from './terms';
import { hostOf } from './workspace';

/** Benanntes Portal in einer Vorlage – Adressen statt Verweise auf eigene Lesezeichen (FS9). */
export interface TemplateSet {
  name: string;
  urls: string[];
  tint?: Tint;
  /** A540: Stammplatz, gilt nur, wenn die Collection hier neu entsteht */
  home?: SetHome;
}

/** A540: Sheet eines Pads. Beim Anlegen entsteht es leer; `{case}` im Namen steht für den Namen des neuen Case */
export interface TemplateSheet {
  id: string;
  kind: NoteViewKind;
  name: string;
  /** Spalten eines Kanban-Boards ohne Karten */
  cols?: { name: string; state?: ColState; color?: string; wip?: number }[];
}

export interface CaseTemplate {
  id: string;
  name: string;
  /** Name des Space (beim Anlegen gesucht, sonst neu angelegt). */
  space: string;
  work?: true;
  /** A542: ruht bei der Arbeit */
  priv?: true;
  /** A540: weitere Spaces, in denen der Case liegt */
  more?: { name: string; work?: true; priv?: true }[];
  color?: string;
  /** Immer leer; muss für Geräte mit A505 und A506 dabei sein. */
  layouts: never[];
  /** Benannte Portale, die der Case zusammen aufruft. */
  sets: TemplateSet[];
  /** Hervorgehobene Gruppe, gilt nur, wenn es sie hier gibt (A540). `panels` bleibt leer, ältere Geräte erwarten es. */
  group?: { name: string; color?: string; panels: never[] };
  /** A540: Plan. In `slots` stehen Namen aus `sets`, in den Pads Kennungen aus `sheets` */
  plan?: CasePlan;
  sheets?: TemplateSheet[];
  /** A540: Name des Projekts, zu dem der Case gehört */
  project?: string;
  /** A541: Portale ohne Slot, wenn der Case davon abweicht */
  over?: Over;
  /** Mitgeliefert (nicht gespeichert, nicht löschbar). */
  builtin?: true;
  /** Kurzbeschreibung für die Vorschau. */
  about?: string;
}

export const TEMPLATE_MAX = 20;
const HEX = /^#[0-9a-f]{6}$/i;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const webUrl = (u: string | undefined) => !!u && /^https?:\/\//i.test(u);

// ---------------------------------------------------------------- V1: aus einem Case

const KINDS: readonly NoteViewKind[] = ['block', 'todo', 'kanban', 'eisenhower'];
const STATES: readonly ColState[] = ['open', 'doing', 'review', 'done'];
const CASE = '{case}';
/** Name des Case im Namen eines Sheets, nur als ganzes Wort („KI“ nicht in „Kiosk“) */
const markCase = (name: string, c: string): string => name.replace(new RegExp(`(?<![\\p{L}\\p{N}])${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu'), () => CASE);
const fillCase = (name: string, c: string): string => name.split(CASE).join(c);

/** Kommt dieser Reiter leer mit? Dokumente und Tagesboards gehören zum Inhalt, sie bleiben draußen */
const bringable = (ws: Workspace, s: string): boolean => { const v = viewById(ws, s); return isZenSheet(s) || (!!v && !v.dayOf); };
/** Reiter im Plan, die eine Vorlage nicht mitnimmt */
export const leftOut = (ws: Workspace, c: Case): number => (c.plan?.pads ?? []).flatMap((p) => p.sheets).filter((s) => !bringable(ws, s)).length;

function planFromCase(ws: Workspace, c: Case, names: ReadonlyMap<string, string>): Pick<CaseTemplate, 'plan' | 'sheets'> {
  if (!c.plan) return {};
  const sheets: TemplateSheet[] = []; const key = new Map<string, string>();
  for (const s of c.plan.pads?.flatMap((p) => p.sheets) ?? []) {
    if (key.has(s) || !bringable(ws, s)) continue;
    const v = viewById(ws, s); if (!v) { key.set(s, s); continue; } // ES-zen
    const id = `b${sheets.length + 1}`; key.set(s, id);
    const cols = v.kind === 'kanban' ? (v.cols ?? []).map((x) => ({ name: x.name, ...(x.state ? { state: x.state } : {}), ...(x.color ? { color: x.color } : {}), ...(x.wip ? { wip: x.wip } : {}) })) : undefined;
    sheets.push({ id, kind: v.kind, name: markCase(v.name, c.name), ...(cols?.length ? { cols } : {}) });
  }
  const plan = parsePlan({ ...c.plan, slots: Object.fromEntries(Object.entries(c.plan.slots).map(([k, l]) => [k, l.flatMap((id) => names.get(id) ?? [])])), pads: remapPads(c.plan.pads, key) });
  return plan ? { plan, ...(sheets.length ? { sheets } : {}) } : {};
}
const remapPads = (pads: CasePad[] | undefined, to: ReadonlyMap<string, string>): CasePad[] => (pads ?? []).map((p) => ({ ...p, sheets: p.sheets.flatMap((s) => to.get(s) ?? []), ...(p.active ? { active: to.get(p.active) } : {}) }));

/** Vorlage aus einem Case: Collections mit Adressen und Stammplatz, Plan mit leeren Sheets, Spaces, Projekt und Gruppe. */
export function templateFromCase(ws: Workspace, caseId: string, name: string, newId: () => string): CaseTemplate | null {
  const c = casesOf(ws).find((x) => x.id === caseId);
  if (!c) return null;
  const [sp, ...others] = spacesOfCase(c).flatMap((id) => ws.spheres.find((s) => s.id === id) ?? []);
  const mine = setsOfCase(ws, c);
  const g = c.group ? Object.values(ws.deskGroups ?? {}).flat().find((x) => x.id === c.group) : undefined;
  const sets = mine.map((s): TemplateSet => ({ name: s.name, urls: pagesOf(ws, s).map((p) => p.url).filter(webUrl), ...(s.tint ? { tint: s.tint } : {}), ...(s.home ? { home: s.home } : {}) }));
  const project = projectOfCase(ws, c)?.name;
  return {
    id: newId(),
    name: name.trim().slice(0, 60) || c.name,
    space: sp?.name ?? T.noSpace,
    ...(sp?.work ? { work: true as const } : sp?.priv ? { priv: true as const } : {}),
    ...(others.length ? { more: others.map((s) => ({ name: s.name, ...(s.work ? { work: true as const } : s.priv ? { priv: true as const } : {}) })) } : {}),
    ...(c.color ? { color: c.color } : {}),
    layouts: [],
    sets,
    ...planFromCase(ws, c, new Map(mine.map((s) => [s.id, s.name]))),
    ...(project ? { project } : {}),
    ...(c.over ? { over: c.over } : {}),
    ...(g ? { group: { name: g.name, ...(g.color ? { color: g.color } : {}), panels: [] } } : {}),
  };
}

/** Steht für „kein Space“; beide Sprachen, die Vorlage kann vom Gerät mit der anderen kommen */
export const noSpaceName = (s: string): boolean => [T.noSpace, 'Ohne Space', 'No space'].some((x) => fold(x) === fold(s));

/** Lohnt sich die Vorlage? Ohne Collection und ohne Pad wäre sie leer. */
export const hasContent = (t: CaseTemplate): boolean => t.sets.length > 0 || !!t.plan?.pads?.length;

/** Eigene Vorlage speichern (gleicher Name ersetzt); null, wenn schon TEMPLATE_MAX da sind. */
export function saveTemplate(ws: Workspace, t: CaseTemplate): Workspace | null {
  const list = ws.caseTemplates ?? [];
  const same = list.findIndex((x) => x.name.toLocaleLowerCase('de') === t.name.toLocaleLowerCase('de'));
  if (same < 0 && list.length >= TEMPLATE_MAX) return null;
  const { builtin: _b, ...own } = t; // eslint-disable-line @typescript-eslint/no-unused-vars
  const next = same >= 0 ? list.map((x, i) => (i === same ? { ...own, id: x.id } : x)) : [...list, own];
  return { ...ws, caseTemplates: next };
}

export function removeTemplate(ws: Workspace, id: string): Workspace {
  const list = (ws.caseTemplates ?? []).filter((t) => t.id !== id);
  const { caseTemplates: _c, ...rest } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return list.length ? { ...rest, caseTemplates: list } : rest;
}

// ---------------------------------------------------------------- V2: mitgelieferte Vorlagen

const tpl = (name: string, ...urls: string[]): TemplateSet => ({ name, urls });

/** FS10: Recherche, Projektarbeit, Lernen – nur allgemeine, frei erreichbare Seiten. */
export const BUILTIN_TEMPLATES: CaseTemplate[] = [
  { id: 'tpl-research', name: T.research, space: T.spacePrivate, about: T.researchAbout, builtin: true, layouts: [], sets: [
    tpl(T.pSearch, 'https://duckduckgo.com/'), tpl(T.pWiki, 'https://de.wikipedia.org/'), tpl(T.pScholar, 'https://scholar.google.com/'), tpl(T.pTranslate, 'https://www.deepl.com/translator'),
  ] },
  { id: 'tpl-project', name: T.project, space: T.spaceWork, work: true, about: T.projectAbout, builtin: true, layouts: [], sets: [
    tpl(T.pBoard, 'https://trello.com/'), tpl(T.pCalendar, 'https://calendar.google.com/'), tpl(T.pMail, 'https://mail.google.com/'), tpl(T.pDocs, 'https://docs.google.com/'), tpl(T.pMeet, 'https://meet.google.com/'),
  ] },
  { id: 'tpl-learn', name: T.learn, space: T.spacePrivate, about: T.learnAbout, builtin: true, layouts: [], sets: [
    tpl(T.pCourse, 'https://www.khanacademy.org/'), tpl(T.pWiki, 'https://de.wikipedia.org/'), tpl(T.pVideo, 'https://www.youtube.com/'), tpl(T.pCards, 'https://ankiweb.net/'),
  ] },
];

export const templatesOf = (ws: Workspace): CaseTemplate[] => [...BUILTIN_TEMPLATES, ...(ws.caseTemplates ?? [])];

export interface TemplatePad { names: string[]; fixed: boolean }
/** Inhalt für die Vorschau (FS10): Spaces, Collections mit Adressen, Pads mit ihren leeren Sheets, Projekt und Gruppe. */
export function previewOf(t: CaseTemplate): { space: string; work: boolean; more: string[]; sets: { name: string; urls: string[] }[]; pads: TemplatePad[]; project?: string; group?: string } {
  return {
    space: t.space, work: !!t.work || isWorkName(t.space), more: (t.more ?? []).map((s) => s.name), sets: t.sets.map((s) => ({ name: s.name, urls: s.urls })),
    pads: (t.plan?.pads ?? []).map((p) => ({ names: p.sheets.map((s) => sheetLabel(t, s)), fixed: !!p.slot })),
    ...(t.project ? { project: t.project } : {}), ...(t.group ? { group: t.group.name } : {}),
  };
}
/** Name eines Sheets der Vorlage, `{case}` durch ihren Namen ersetzt */
export const sheetLabel = (t: CaseTemplate, id: string): string => { const s = t.sheets?.find((x) => x.id === id); return s ? fillCase(s.name, t.name) : T.zen; };

// ---------------------------------------------------------------- Anlegen

export interface Applied {
  ws: Workspace;
  caseId: string;
  spaceId: string;
  newSpace: boolean;
  /** Collections des Case und wie viele davon neu sind */
  sets: number;
  newSets: number;
  pads: number;
  /** Projekt, dem der Case jetzt zugeordnet ist */
  project?: string;
}

const fold = (s: string) => s.trim().toLocaleLowerCase('de');

/** A505: benannte Portale einer Vorlage – vorhandene mit gleichem Namen gelten unverändert, fehlende entstehen neu. */
function setsFor(ws: Workspace, t: CaseTemplate, newId: () => string): { ws: Workspace; ids: string[]; made: number } {
  const list = [...(ws.portalSets ?? [])];
  const ids: string[] = [];
  let made = 0;
  for (const s of t.sets) {
    let hit = list.find((x) => fold(x.name) === fold(s.name));
    if (!hit) {
      // Eigene Lesezeichen mit derselben Adresse werden zugeordnet, die übrigen Seiten merkt sich das Portal
      const known = new Map(ws.bookmarks.map((b) => [sameUrlKey(b.url), b.id]));
      const sources = [...new Set(s.urls.flatMap((u) => known.get(sameUrlKey(u)) ?? []))];
      const seen = s.urls.filter((u) => !known.has(sameUrlKey(u))).slice(0, SEEN_MAX);
      hit = { id: newId(), name: s.name, ...(s.tint ? { tint: s.tint } : {}), ...(s.home ? { home: s.home } : {}), sources, ...(seen.length ? { seen } : {}), tidy: true };
      list.push(hit);
      made++;
    }
    ids.push(hit.id);
  }
  return { ws: made ? { ...ws, portalSets: list } : ws, ids, made };
}

/** Space mit diesem Namen, sonst neu. A534 (Enrico: Space erst, wenn man ihn braucht): Ohne Spaces entsteht keiner. null = kein Platz mehr */
function spaceFor(ws: Workspace, want: { name: string; work?: true; priv?: true }, newId: () => string): { ws: Workspace; id: string; made: boolean } | null {
  const hit = ws.spheres.find((s) => fold(s.name) === fold(want.name)); if (hit) return { ws, id: hit.id, made: false };
  if (!ws.spheres.length || noSpaceName(want.name)) return { ws, id: '', made: false };
  const r = addSpace(ws, want.name, newId); if (!r.id) return null;
  return { ws: want.work ? setSpaceWork(r.ws, r.id, true) : want.priv ? setSpacePriv(r.ws, r.id, true) : r.ws, id: r.id, made: true };
}

/** Leere Sheets für die Pads, benannt nach dem neuen Case. Gleiche Namen bekommen eine Nummer */
function sheetsFor(ws: Workspace, t: CaseTemplate, caseName: string, newId: () => string): { ws: Workspace; key: Map<string, string> } {
  let next = ws; const key = new Map<string, string>(); const used = new Set((t.plan?.pads ?? []).flatMap((p) => p.sheets));
  for (const id of used) if (isZenSheet(id)) key.set(id, id);
  for (const s of t.sheets ?? []) {
    if (!used.has(s.id)) continue;
    const base = fillCase(s.name, caseName); let name = base; for (let n = 2; viewsOf(next).some((v) => fold(v.name) === fold(name)); n++) name = `${base} ${n}`;
    const id = newId(); key.set(s.id, id); next = createView(next, s.kind, name, { id, makeId: newId }).ws;
    if (s.kind === 'kanban' && s.cols?.length) next = { ...next, noteViews: viewsOf(next).map((v) => (v.id === id ? { ...v, cols: s.cols!.map((x) => ({ ...x, id: newId(), ids: [] })) } : v)) };
  }
  return { ws: next, key };
}

/** Case aus einer Vorlage anlegen. Kein Desk ändert sich, „Aufrufen“ kommt danach. null = es gibt schon zu viele Cases oder Spaces */
export function applyTemplate(ws: Workspace, t: CaseTemplate, newId: () => string, caseName?: string): Applied | null {
  let next = ws; let newSpace = false; const spaces: string[] = [];
  for (const want of [{ name: t.space, ...(t.work ? { work: t.work } : t.priv ? { priv: t.priv } : {}) }, ...(t.more ?? [])]) {
    const r = spaceFor(next, want, newId); if (!r) return null;
    next = r.ws; newSpace ||= r.made; if (r.id) spaces.push(r.id);
  }
  const taken = new Set(casesOf(next).map((c) => fold(c.name)));
  const base = (caseName ?? t.name).trim() || t.name;
  let name = base;
  for (let i = 2; taken.has(fold(name)); i++) name = `${base} ${i}`;
  const made = addCase(next, spaces[0] ?? '', name, newId, t.color && HEX.test(t.color) ? t.color : undefined);
  if (!made.id) return null;
  const id = made.id; const named = setsFor(made.ws, t, newId); const sheets = sheetsFor(named.ws, t, name, newId); next = sheets.ws;
  const setId = new Map(t.sets.map((s, i) => [fold(s.name), named.ids[i]!]));
  const plan = t.plan && parsePlan({ ...t.plan, slots: Object.fromEntries(Object.entries(t.plan.slots).map(([k, l]) => [k, l.flatMap((n) => setId.get(fold(n)) ?? [])])), pads: remapPads(t.plan.pads, sheets.key) });
  const project = t.project ? next.projects?.find((p) => fold(p.name) === fold(t.project!)) : undefined;
  next = { ...next, scenarios: casesOf(next).map((c) => (c.id === id ? { ...withSpaces(c, spaces), ...(named.ids.length ? { sets: named.ids } : {}), ...(plan ? { plan } : {}), ...(project ? { project: project.id } : {}), ...(t.over ? { over: t.over } : {}) } : c)) };
  const group = t.group && Object.keys(next.deskGroups ?? {}).flatMap((d) => groupsOf(next, d)).find((g) => fold(g.name) === fold(t.group!.name));
  if (group) next = setCaseGroup(next, id, group.id);
  return { ws: next, caseId: id, spaceId: spaces[0] ?? '', newSpace, sets: named.ids.length, newSets: named.made, pads: plan?.pads?.length ?? 0, ...(project ? { project: project.name } : {}) };
}

// ---------------------------------------------------------------- Lesen aus dem Speicher

const SETS_MAX = 60;
const URLS_MAX = 200;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const texts = (v: unknown): string[] => list(v).filter((u): u is string => typeof u === 'string');

/** Portal dazunehmen; gleiche Namen sind dasselbe Portal, die erste Farbe gilt, jede Adresse kommt einmal vor */
function putSet(out: TemplateSet[], name: string, urls: string[], rawTint: unknown, rawHome?: unknown): void {
  const hit = out.find((x) => fold(x.name) === fold(name));
  const have = new Set(hit?.urls.map(sameUrlKey));
  const fresh = urls.filter((u) => webUrl(u) && !have.has(sameUrlKey(u)) && !!have.add(sameUrlKey(u)));
  if (hit) return void (hit.urls = [...hit.urls, ...fresh].slice(0, URLS_MAX));
  if (out.length >= SETS_MAX) return;
  const tint = parseTint(rawTint);
  const home = parseHome(rawHome);
  out.push({ name, urls: fresh.slice(0, URLS_MAX), ...(tint ? { tint } : {}), ...(home ? { home } : {}) });
}

/**
 * A507: Vorlagen bis A506 hielten Portale in Layouts. Jedes davon wird ein benanntes Portal, außer es gehört schon zu einem (`panels`).
 * „Portal 3“ heißt nach seiner ersten Seite; ohne Seite sagt es nichts und bleibt weg.
 */
function fromLayouts(out: TemplateSet[], layouts: unknown, known: ReadonlySet<string>): void {
  for (const l of list(layouts)) {
    const c = isObj(l) && isObj(l.content) ? l.content : null;
    for (const p of list(c?.panels)) {
      if (!isObj(p) || (typeof p.id === 'string' && known.has(p.id))) continue;
      const urls = list(p.tabs).flatMap((t) => (isObj(t) && typeof t.url === 'string' && webUrl(t.url) ? [t.url] : []));
      const own = str(p.name);
      const name = isOwnName(own) ? own : urls[0] ? hostOf(urls[0]) : '';
      if (name) putSet(out, name, urls, p.tint);
    }
  }
}

/** A540: Plan und Sheets, nur mit bekannten Collections und Sheets */
function parseTplPlan(plan: unknown, raw: unknown, sets: readonly TemplateSet[]): Pick<CaseTemplate, 'plan' | 'sheets'> {
  if (!isObj(plan)) return {};
  const sheets: TemplateSheet[] = [];
  for (const s of list(raw)) {
    if (!isObj(s) || typeof s.id !== 'string' || !str(s.name) || !KINDS.includes(s.kind as NoteViewKind) || sheets.some((x) => x.id === s.id) || isZenSheet(s.id)) continue;
    const cols = s.kind !== 'kanban' ? [] : list(s.cols).slice(0, COLUMN_MAX).flatMap((x) => (isObj(x) && str(x.name) ? [{ name: str(x.name), ...(STATES.includes(x.state as ColState) ? { state: x.state as ColState } : {}), ...(isColColor(x.color) ? { color: x.color } : {}), ...(typeof x.wip === 'number' && x.wip > 0 ? { wip: x.wip } : {}) }] : []));
    sheets.push({ id: s.id, kind: s.kind as NoteViewKind, name: str(s.name), ...(cols.length ? { cols } : {}) });
  }
  const nameOf = (n: string) => sets.find((x) => fold(x.name) === fold(n))?.name ?? [];
  const known = (s: string) => isZenSheet(s) || sheets.some((x) => x.id === s);
  const out = parsePlan({
    ...plan,
    slots: isObj(plan.slots) ? Object.fromEntries(Object.entries(plan.slots).map(([k, l]) => [k, texts(l).flatMap(nameOf)])) : {},
    pads: list(plan.pads).filter(isObj).map((p) => ({ ...p, sheets: texts(p.sheets).filter(known) })),
  });
  if (!out) return {};
  const used = new Set(out.pads?.flatMap((p) => p.sheets)); const mine = sheets.filter((s) => used.has(s.id));
  return { plan: out, ...(mine.length ? { sheets: mine } : {}) };
}

export function parseCaseTemplates(v: unknown): CaseTemplate[] {
  if (!Array.isArray(v)) return [];
  const out: CaseTemplate[] = [];
  for (const t of v.slice(0, TEMPLATE_MAX * SYNC_ROOM)) {
    if (!isObj(t) || typeof t.id !== 'string' || !str(t.name)) continue;
    const sets: TemplateSet[] = [];
    const known = new Set<string>();
    for (const s of list(t.sets)) {
      if (!isObj(s) || !str(s.name)) continue;
      putSet(sets, str(s.name), texts(s.urls), s.tint, s.home);
      for (const id of texts(s.panels)) known.add(id);
    }
    fromLayouts(sets, t.layouts, known);
    const more = list(t.more).flatMap((s) => (isObj(s) && str(s.name) ? [{ name: str(s.name), ...(s.work === true ? { work: true as const } : s.priv === true ? { priv: true as const } : {}) }] : []));
    const planned = parseTplPlan(t.plan, t.sheets, sets);
    if (!sets.length && !planned.plan?.pads) continue;
    const g = isObj(t.group) && str(t.group.name) ? { name: str(t.group.name), ...(typeof t.group.color === 'string' && HEX.test(t.group.color) ? { color: t.group.color } : {}), panels: [] } : undefined;
    out.push({
      id: t.id, name: str(t.name, 60), space: str(t.space) || T.noSpace, layouts: [],
      ...(t.work === true ? { work: true as const } : t.priv === true ? { priv: true as const } : {}),
      ...(typeof t.color === 'string' && HEX.test(t.color) ? { color: t.color } : {}),
      ...(more.length ? { more } : {}),
      sets,
      ...planned,
      ...(str(t.project) ? { project: str(t.project) } : {}),
      ...(isOver(t.over) ? { over: t.over } : {}),
      ...(g ? { group: g } : {}),
    });
  }
  return out;
}
