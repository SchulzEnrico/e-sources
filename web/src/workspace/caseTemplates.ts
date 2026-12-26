/**
 * V265 (F-116 Schritt 3, Doc V218 V1 + V2, FS9/FS10): Case-Vorlagen.
 *
 * - Eine Vorlage hält Space (Name, Arbeit ja/nein), Case-Name und -Farbe, die benannten Portale des Cases mit Name, Farbe und
 *   Adressen (`sets`, A505) sowie die hervorgehobene Gruppe – keine Notizen, Verläufe, Anmeldungen oder Verweise auf eigene Inhalte (FS9).
 * - V1: „Als Vorlage speichern …“ am Case (`templateFromCase`), V2: drei mitgelieferte Vorlagen (`BUILTIN_TEMPLATES`).
 * - Anlegen (`applyTemplate`): Space suchen oder anlegen, Case anlegen, Portale zuordnen und aufrufen. Gibt es schon ein Portal mit
 *   dem Namen, gilt dieses unverändert, sonst entsteht es neu.
 * - A507: Cases und Layouts haben keinen Zusammenhang, eine Vorlage kennt deshalb keine Layouts mehr. Portale aus den Layouts älterer
 *   Vorlagen werden beim Laden zu benannten Portalen (`fromLayouts`). `layouts: []` bleibt gespeichert, sonst ließe ein Gerät
 *   mit A505 oder A506 die Vorlage beim Laden fallen.
 */
import { SYNC_ROOM } from './syncRoom';
import type { Tint, Workspace } from './types';
import { addCase, addSpace, casesOf } from './cases';
import { addGroup, groupById, setCaseGroup, setGroupOn } from './groups';
import { sameUrlKey } from './bookmarks';
import { type CaseCall, callCase, setsOfCase } from './caseSets';
import { SEEN_MAX, isOwnName, pagesOf, panelsOfSet, trackPortals } from './portalSets';
import { parseTint } from './tint';
import { isWorkName, setSpaceWork } from './afterWork';
import { CASE_TPL_TEXT as T } from './terms';
import { hostOf } from './workspace';

/** Benanntes Portal in einer Vorlage – Adressen statt Verweise auf eigene Lesezeichen (FS9). */
export interface TemplateSet {
  name: string;
  urls: string[];
  tint?: Tint;
}

export interface CaseTemplate {
  id: string;
  name: string;
  /** Name des Space (beim Anlegen gesucht, sonst neu angelegt). */
  space: string;
  work?: true;
  color?: string;
  /** Immer leer; muss für Geräte mit A505 und A506 dabei sein. */
  layouts: never[];
  /** Benannte Portale, die der Case zusammen aufruft. */
  sets: TemplateSet[];
  /** Hervorgehobene Gruppe; die Portale des Cases kommen beim Aufrufen hinein (S9g). `panels` bleibt leer, ältere Geräte erwarten es. */
  group?: { name: string; color?: string; panels: never[] };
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

/** Vorlage aus einem Case: seine benannten Portale mit Adressen und seine hervorgehobene Gruppe. */
export function templateFromCase(ws: Workspace, caseId: string, name: string, newId: () => string): CaseTemplate | null {
  const c = casesOf(ws).find((x) => x.id === caseId);
  if (!c) return null;
  const sp = ws.spheres.find((s) => s.id === c.space);
  const mine = setsOfCase(ws, c);
  // Die Gruppe gehört dazu, wenn eins der benannten Portale darin liegt
  const g = c.group ? Object.values(ws.deskGroups ?? {}).flat().find((x) => x.id === c.group) : undefined;
  const group = g && mine.some((s) => panelsOfSet(ws, s.id).some((p) => g.panels.includes(p.id))) ? { name: g.name, ...(g.color ? { color: g.color } : {}), panels: [] } : undefined;
  const sets = mine.map((s): TemplateSet => ({ name: s.name, urls: pagesOf(ws, s).map((p) => p.url).filter(webUrl), ...(s.tint ? { tint: s.tint } : {}) }));
  return {
    id: newId(),
    name: name.trim().slice(0, 60) || c.name,
    space: sp?.name ?? T.noSpace,
    ...(sp?.work ? { work: true as const } : {}),
    ...(c.color ? { color: c.color } : {}),
    layouts: [],
    sets,
    ...(group ? { group } : {}),
  };
}

/** Steht für „kein Space“; beide Sprachen, die Vorlage kann vom Gerät mit der anderen kommen */
export const noSpaceName = (s: string): boolean => [T.noSpace, 'Ohne Space', 'No space'].some((x) => fold(x) === fold(s));

/** Lohnt sich die Vorlage? Ohne benanntes Portal wäre sie leer. */
export const hasContent = (t: CaseTemplate): boolean => t.sets.length > 0;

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

/** Inhalt für die Vorschau (FS10): Space, die benannten Portale mit Adressen, die Gruppe. */
export function previewOf(t: CaseTemplate): { space: string; work: boolean; sets: { name: string; urls: string[] }[]; group?: string } {
  return { space: t.space, work: !!t.work || isWorkName(t.space), sets: t.sets.map((s) => ({ name: s.name, urls: s.urls })), ...(t.group ? { group: t.group.name } : {}) };
}

// ---------------------------------------------------------------- Anlegen

export interface Applied {
  ws: Workspace;
  caseId: string;
  spaceId: string;
  /** Die Gruppe passte nicht mehr auf den Desk (GROUP_MAX). */
  noGroup: boolean;
  newSpace: boolean;
  /** benannte Portale des Cases und wie viele davon neu sind; `away` = liegen auf einem anderen Desk und bleiben dort */
  sets: number;
  newSets: number;
  away: number;
}

/** A506: Hat das Anlegen auf diesem Desk ein Portal hingelegt? Nur dann wird er gezeigt. */
export const landsHere = (r: Pick<Applied, 'sets' | 'away'>): boolean => r.sets > r.away;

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
      hit = { id: newId(), name: s.name, ...(s.tint ? { tint: s.tint } : {}), sources, ...(seen.length ? { seen } : {}), tidy: true };
      list.push(hit);
      made++;
    }
    ids.push(hit.id);
  }
  return { ws: made ? { ...ws, portalSets: list } : ws, ids, made };
}

/**
 * Case aus einer Vorlage auf Desk `win` anlegen und wählen. Null, wenn kein Case mehr angelegt werden kann.
 * Mit `call` ruft der Case seine benannten Portale gleich auf (wie beim Wählen, S9a–S9h).
 */
export function applyTemplate(ws: Workspace, t: CaseTemplate, win: string, newId: () => string, caseName?: string, call?: CaseCall): Applied | null {
  let next = ws;
  let sp = next.spheres.find((s) => fold(s.name) === fold(t.space));
  let newSpace = false;
  // A534 (Enrico: Space erst, wenn man ihn braucht): Ohne Spaces entsteht hier keiner, ebenso bei Vorlagen aus einem Case ohne Space
  if (!sp && next.spheres.length && !noSpaceName(t.space)) {
    const made = addSpace(next, t.space, newId);
    if (!made.id) return null;
    next = made.ws;
    newSpace = true;
    sp = next.spheres.find((s) => s.id === made.id)!;
  }
  if (sp && newSpace && t.work && !sp.work) next = setSpaceWork(next, sp.id, true);
  const taken = new Set(casesOf(next).map((c) => fold(c.name)));
  const base = (caseName ?? t.name).trim() || t.name;
  let name = base;
  for (let i = 2; taken.has(fold(name)); i++) name = `${base} ${i}`;
  const c = addCase(next, sp?.id ?? '', name, newId, t.color && HEX.test(t.color) ? t.color : undefined);
  if (!c.id) return null;
  next = c.ws;
  const named = setsFor(next, t, newId);
  next = named.ws;
  if (named.ids.length) next = { ...next, scenarios: next.scenarios.map((x) => (x.id === c.id ? { ...x, sets: named.ids } : x)) };
  let noGroup = false;
  if (t.group && named.ids.length) {
    const g = addGroup(next, win, t.group.name, newId, { color: t.group.color, panels: [] });
    if (g.id) next = setCaseGroup(g.ws, c.id, g.id);
    else noGroup = true;
  }
  next = { ...next, activeCase: { ...next.activeCase, [win]: c.id } };
  let away = 0;
  if (call && named.ids.length) {
    // Portale, die hier schon mit diesem Namen liegen, zuerst verbinden, sonst ginge dasselbe Portal ein zweites Mal auf
    const done = callCase(trackPortals(ws, next), win, c.id, call);
    next = done.ws;
    away = done.away;
    const gid = casesOf(next).find((x) => x.id === c.id)?.group;
    if (gid && !groupById(next, win, gid)?.panels.length) next = setGroupOn(next, win, null); // eine leere Gruppe hebt nichts hervor
  }
  return { ws: next, caseId: c.id, spaceId: sp?.id ?? '', noGroup, newSpace, sets: named.ids.length, newSets: named.made, away };
}

// ---------------------------------------------------------------- Lesen aus dem Speicher

const SETS_MAX = 60;
const URLS_MAX = 200;
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const texts = (v: unknown): string[] => list(v).filter((u): u is string => typeof u === 'string');

/** Portal dazunehmen; gleiche Namen sind dasselbe Portal, die erste Farbe gilt, jede Adresse kommt einmal vor */
function putSet(out: TemplateSet[], name: string, urls: string[], rawTint: unknown): void {
  const hit = out.find((x) => fold(x.name) === fold(name));
  const have = new Set(hit?.urls.map(sameUrlKey));
  const fresh = urls.filter((u) => webUrl(u) && !have.has(sameUrlKey(u)) && !!have.add(sameUrlKey(u)));
  if (hit) return void (hit.urls = [...hit.urls, ...fresh].slice(0, URLS_MAX));
  if (out.length >= SETS_MAX) return;
  const tint = parseTint(rawTint);
  out.push({ name, urls: fresh.slice(0, URLS_MAX), ...(tint ? { tint } : {}) });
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

export function parseCaseTemplates(v: unknown): CaseTemplate[] {
  if (!Array.isArray(v)) return [];
  const out: CaseTemplate[] = [];
  for (const t of v.slice(0, TEMPLATE_MAX * SYNC_ROOM)) {
    if (!isObj(t) || typeof t.id !== 'string' || !str(t.name)) continue;
    const sets: TemplateSet[] = [];
    const known = new Set<string>();
    for (const s of list(t.sets)) {
      if (!isObj(s) || !str(s.name)) continue;
      putSet(sets, str(s.name), texts(s.urls), s.tint);
      for (const id of texts(s.panels)) known.add(id);
    }
    fromLayouts(sets, t.layouts, known);
    if (!sets.length) continue;
    const g = isObj(t.group) && str(t.group.name) ? { name: str(t.group.name), ...(typeof t.group.color === 'string' && HEX.test(t.group.color) ? { color: t.group.color } : {}), panels: [] } : undefined;
    out.push({
      id: t.id, name: str(t.name, 60), space: str(t.space) || T.noSpace, layouts: [],
      ...(t.work === true ? { work: true as const } : {}),
      ...(typeof t.color === 'string' && HEX.test(t.color) ? { color: t.color } : {}),
      sets,
      ...(g ? { group: g } : {}),
    });
  }
  return out;
}
