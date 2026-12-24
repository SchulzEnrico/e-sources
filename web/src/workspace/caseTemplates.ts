/**
 * V265 (F-116 Schritt 3, Doc V218 V1 + V2, FS9/FS10): Case-Vorlagen.
 *
 * - Eine Vorlage hält Space (Name, Arbeit ja/nein), Case-Name und -Farbe, die Layouts des Cases mit Portal-Namen und
 *   -Adressen sowie die hervorgehobene Gruppe – keine Notizen, Verläufe, Anmeldungen oder Verweise auf eigene Inhalte (FS9).
 * - V1: „Als Vorlage speichern …“ am Case (`templateFromCase`), V2: drei mitgelieferte Vorlagen (`BUILTIN_TEMPLATES`).
 * - Anlegen (`applyTemplate`): Space suchen oder anlegen, Case anlegen, Layouts auf dem Desk anlegen und zum ersten
 *   wechseln, Gruppe anlegen und mit dem Case verbinden. Was nicht passt (Layout- oder Gruppen-Höchstzahl), meldet `skipped`.
 */
import { SYNC_ROOM } from './syncRoom';
import type { Arrangement, PanelMeta, Tab, Workspace } from './types';
import type { LayoutContent } from './deskLayouts';
import { LAYOUT_MAX, addLayoutWith, contentOf, layoutsOf } from './deskLayouts';
import { addCase, addSpace, casesOf, layoutsForCase, setLayoutCase } from './cases';
import { addGroup, setCaseGroup, setGroupOn } from './groups';
import { isWorkName, setSpaceWork } from './afterWork';
import { CASE_TPL_TEXT as T } from './terms';

export interface TemplatePortal {
  name: string;
  urls: string[];
}

export interface TemplateLayout {
  name: string;
  content: LayoutContent;
}

export interface CaseTemplate {
  id: string;
  name: string;
  /** Name des Space (beim Anlegen gesucht, sonst neu angelegt). */
  space: string;
  work?: true;
  color?: string;
  layouts: TemplateLayout[];
  /** Hervorgehobene Gruppe im ersten Layout: Name und Portal-Ids aus dessen Belegung. */
  group?: { name: string; color?: string; panels: string[] };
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

// ---------------------------------------------------------------- Belegung säubern (FS9)

/** Nur Name, Adressen und Aussehen eines Portals – ohne Verlauf, Verweise auf Notizen/Projekte/Dokumente, Space, Case. */
export function cleanPanel(p: PanelMeta): PanelMeta {
  const tabs: Tab[] = p.tabs.filter((t) => webUrl(t.url)).map((t) => ({ id: t.id, url: t.url, ...(t.keep ? { keep: true } : {}) }));
  const list = tabs.length ? tabs : [{ id: p.tabs[0]?.id ?? `${p.id}-t` }];
  const active = list.some((t) => t.id === p.activeTab) ? p.activeTab : list[0].id;
  const out: PanelMeta = { id: p.id, name: p.name, tabs: list, activeTab: active };
  if (p.areaName) out.areaName = p.areaName; // A503: der Verweis `set` bleibt weg – eine Vorlage kennt die Liste nicht
  if (p.tint) out.tint = p.tint;
  if (p.category) out.category = p.category;
  if (p.zoom) out.zoom = p.zoom;
  if (p.fit) out.fit = p.fit;
  if (p.keep) out.keep = true;
  return out;
}

export function cleanContent(c: LayoutContent): LayoutContent {
  return { ...c, panels: c.panels.map(cleanPanel) };
}

// ---------------------------------------------------------------- V1: aus einem Case

/** Vorlage aus einem Case: Layouts aller Desks, die dem Case zugeordnet sind, und seine hervorgehobene Gruppe. */
export function templateFromCase(ws: Workspace, caseId: string, name: string, newId: () => string): CaseTemplate | null {
  const c = casesOf(ws).find((x) => x.id === caseId);
  if (!c) return null;
  const sp = ws.spheres.find((s) => s.id === c.space);
  const layouts: TemplateLayout[] = [];
  let group: CaseTemplate['group'];
  for (const win of ['', ...ws.windows.map((w) => w.id)]) {
    for (const l of layoutsForCase(ws, win, caseId)) {
      const content = contentOf(ws, win, l.id);
      if (!content) continue;
      layouts.push({ name: l.name, content: cleanContent(content) });
      if (!group && c.group) {
        const g = ws.deskGroups?.[win]?.find((x) => x.id === c.group);
        const ids = new Set(content.panels.map((p) => p.id));
        const panels = g?.panels.filter((id) => ids.has(id)) ?? [];
        if (g && panels.length) {
          // die Gruppe gehört zum Layout, in dem ihre Portale liegen – das kommt nach vorn
          group = { name: g.name, ...(g.color ? { color: g.color } : {}), panels };
          layouts.unshift(layouts.pop()!);
        }
      }
    }
  }
  return {
    id: newId(),
    name: name.trim().slice(0, 60) || c.name,
    space: sp?.name ?? T.noSpace,
    ...(sp?.work ? { work: true as const } : {}),
    ...(c.color ? { color: c.color } : {}),
    layouts,
    ...(group ? { group } : {}),
  };
}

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

/** Belegung aus Portalen (ohne Anordnung – E-Sources verteilt sie wie bei neuen Portalen). */
export function simpleContent(portals: TemplatePortal[], prefix: string): LayoutContent {
  const panels = portals.map((p, i): PanelMeta => {
    const tabs = (p.urls.length ? p.urls : ['']).map((u, k) => ({ id: `${prefix}-${i}-${k}`, ...(u ? { url: u } : {}) }));
    return { id: `${prefix}-${i}`, name: p.name, tabs, activeTab: tabs[0].id };
  });
  return { panels, layouts: {} as Record<string, Arrangement>, preferred: {}, areaNames: [] };
}

function builtin(id: string, name: string, space: string, about: string, layouts: { name: string; portals: TemplatePortal[] }[], group?: { name: string; portals: number[] }, work?: boolean): CaseTemplate {
  const ls = layouts.map((l, i) => ({ name: l.name, content: simpleContent(l.portals, `${id}-${i}`) }));
  return {
    id, name, space, about, builtin: true, layouts: ls,
    ...(work ? { work: true as const } : {}),
    ...(group ? { group: { name: group.name, panels: group.portals.map((k) => ls[0].content.panels[k].id) } } : {}),
  };
}

/** FS10: Recherche, Projektarbeit, Lernen – nur allgemeine, frei erreichbare Seiten. */
export const BUILTIN_TEMPLATES: CaseTemplate[] = [
  builtin('tpl-research', T.research, T.spacePrivate, T.researchAbout, [
    { name: T.research, portals: [
      { name: T.pSearch, urls: ['https://duckduckgo.com/'] },
      { name: T.pWiki, urls: ['https://de.wikipedia.org/'] },
      { name: T.pScholar, urls: ['https://scholar.google.com/'] },
      { name: T.pTranslate, urls: ['https://www.deepl.com/translator'] },
    ] },
  ], { name: T.gSources, portals: [1, 2] }),
  builtin('tpl-project', T.project, T.spaceWork, T.projectAbout, [
    { name: T.project, portals: [
      { name: T.pBoard, urls: ['https://trello.com/'] },
      { name: T.pCalendar, urls: ['https://calendar.google.com/'] },
      { name: T.pMail, urls: ['https://mail.google.com/'] },
      { name: T.pDocs, urls: ['https://docs.google.com/'] },
    ] },
    { name: T.projectMeet, portals: [
      { name: T.pMeet, urls: ['https://meet.google.com/'] },
      { name: T.pNotes, urls: [''] },
    ] },
  ], { name: T.gDaily, portals: [0, 1] }, true),
  builtin('tpl-learn', T.learn, T.spacePrivate, T.learnAbout, [
    { name: T.learn, portals: [
      { name: T.pCourse, urls: ['https://www.khanacademy.org/'] },
      { name: T.pWiki, urls: ['https://de.wikipedia.org/'] },
      { name: T.pVideo, urls: ['https://www.youtube.com/'] },
      { name: T.pCards, urls: ['https://ankiweb.net/'] },
    ] },
  ], { name: T.gFocus, portals: [0, 3] }),
];

export const templatesOf = (ws: Workspace): CaseTemplate[] => [...BUILTIN_TEMPLATES, ...(ws.caseTemplates ?? [])];

/** Inhalt für die Vorschau (FS10): Space, je Layout die Portale mit Adressen, die Gruppe. */
export function previewOf(t: CaseTemplate): { space: string; work: boolean; layouts: { name: string; portals: { name: string; urls: string[]; inGroup: boolean }[] }[]; group?: string } {
  const g = new Set(t.group?.panels ?? []);
  return {
    space: t.space,
    work: !!t.work || isWorkName(t.space),
    layouts: t.layouts.map((l, i) => ({
      name: l.name,
      portals: l.content.panels.map((p) => ({ name: p.name, urls: p.tabs.map((x) => x.url).filter((u): u is string => !!u), inGroup: i === 0 && g.has(p.id) })),
    })),
    ...(t.group ? { group: t.group.name } : {}),
  };
}

// ---------------------------------------------------------------- Anlegen

export interface Applied {
  ws: Workspace;
  caseId: string;
  spaceId: string;
  /** Layouts, die nicht mehr auf den Desk passten (LAYOUT_MAX), bzw. 'group' (GROUP_MAX). */
  skipped: string[];
  newSpace: boolean;
}

/** Case aus einer Vorlage auf Desk `win` anlegen und dorthin wechseln. Null, wenn kein Case mehr angelegt werden kann. */
export function applyTemplate(ws: Workspace, t: CaseTemplate, win: string, newId: () => string, caseName?: string): Applied | null {
  let next = ws;
  const fold = (s: string) => s.trim().toLocaleLowerCase('de');
  let sp = next.spheres.find((s) => fold(s.name) === fold(t.space));
  let newSpace = false;
  if (!sp) {
    const made = addSpace(next, t.space, newId);
    if (!made.id) return null;
    next = made.ws;
    newSpace = true;
    sp = next.spheres.find((s) => s.id === made.id)!;
  }
  if (newSpace && t.work && !sp.work) next = setSpaceWork(next, sp.id, true);
  const taken = new Set(casesOf(next).map((c) => fold(c.name)));
  const base = (caseName ?? t.name).trim() || t.name;
  let name = base;
  for (let i = 2; taken.has(fold(name)); i++) name = `${base} ${i}`;
  const c = addCase(next, sp.id, name, newId, t.color && HEX.test(t.color) ? t.color : undefined);
  if (!c.id) return null;
  next = c.ws;
  const skipped: string[] = [];
  let firstPanels: { tpl: string[]; real: string[] } | null = null;
  t.layouts.forEach((l, i) => {
    const r = addLayoutWith(next, win, l.name, l.content, i === 0);
    if (!r) return void skipped.push(l.name);
    next = setLayoutCase(r.ws, win, r.id, c.id as string, true);
    if (i === 0) firstPanels = { tpl: l.content.panels.map((p) => p.id), real: r.panels };
  });
  const fp = firstPanels as { tpl: string[]; real: string[] } | null;
  if (t.group && fp) {
    const map = new Map(fp.tpl.map((id, k) => [id, fp.real[k]]));
    const g = addGroup(next, win, t.group.name, newId, { color: t.group.color, panels: t.group.panels.map((id) => map.get(id)).filter((x): x is string => !!x) });
    // die Gruppe des Cases ist gleich hervorgehoben – wie beim Wählen des Cases
    if (g.id) next = setGroupOn(setCaseGroup(g.ws, c.id, g.id), win, g.id);
    else skipped.push('group');
  }
  return { ws: { ...next, activeCase: { ...next.activeCase, [win]: c.id } }, caseId: c.id, spaceId: sp.id, skipped, newSpace };
}

// ---------------------------------------------------------------- Lesen aus dem Speicher

function parseContent(v: unknown): LayoutContent | null {
  if (!isObj(v) || !Array.isArray(v.panels)) return null;
  const panels: PanelMeta[] = [];
  for (const p of v.panels.slice(0, 60)) {
    if (!isObj(p) || typeof p.id !== 'string' || !Array.isArray(p.tabs)) continue;
    const tabs: Tab[] = p.tabs.filter((t): t is Record<string, unknown> => isObj(t) && typeof t.id === 'string').slice(0, 30)
      .map((t) => ({ id: t.id as string, ...(typeof t.url === 'string' && webUrl(t.url) ? { url: t.url } : {}) }));
    if (!tabs.length) continue;
    panels.push(cleanPanel({ ...(p as unknown as PanelMeta), name: str(p.name) || 'Portal', tabs, activeTab: typeof p.activeTab === 'string' ? p.activeTab : tabs[0].id }));
  }
  if (!panels.length) return null;
  const rec = (r: unknown) => (isObj(r) ? (r as Record<string, Arrangement>) : {});
  return { panels, layouts: rec(v.layouts), preferred: rec(v.preferred), areaNames: Array.isArray(v.areaNames) ? (v.areaNames as LayoutContent['areaNames']) : [] };
}

export function parseCaseTemplates(v: unknown): CaseTemplate[] {
  if (!Array.isArray(v)) return [];
  const out: CaseTemplate[] = [];
  for (const t of v.slice(0, TEMPLATE_MAX * SYNC_ROOM)) {
    if (!isObj(t) || typeof t.id !== 'string' || !str(t.name) || !Array.isArray(t.layouts)) continue;
    const layouts = t.layouts.map((l) => (isObj(l) ? { name: str(l.name) || str(t.name), content: parseContent(l.content) } : null))
      .filter((l): l is TemplateLayout => !!l && !!l.content).slice(0, 12);
    if (!layouts.length) continue;
    const ids = new Set(layouts[0].content.panels.map((p) => p.id));
    const g = isObj(t.group) && str(t.group.name) && Array.isArray(t.group.panels) ? { name: str(t.group.name), ...(typeof t.group.color === 'string' && HEX.test(t.group.color) ? { color: t.group.color } : {}), panels: t.group.panels.filter((x): x is string => typeof x === 'string' && ids.has(x)) } : undefined;
    out.push({
      id: t.id, name: str(t.name, 60), space: str(t.space) || T.noSpace, layouts,
      ...(t.work === true ? { work: true as const } : {}),
      ...(typeof t.color === 'string' && HEX.test(t.color) ? { color: t.color } : {}),
      ...(g && g.panels.length ? { group: g } : {}),
    });
  }
  return out;
}

export const layoutRoom = (ws: Workspace, win: string): number => LAYOUT_MAX - layoutsOf(ws, win).list.length;
