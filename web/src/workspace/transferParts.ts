import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';

/**
 * F-240 (V169): Auf anderes Gerät – Auswahl, was mitgeht. Entschieden im Claude Doc V169 (Enrico folgt allen
 * Vorschlägen): fünf Teile, Varianten als Umschalt-Rad, „Alles“ ersetzt wie bisher, eine Teil-Datei ergänzt
 * (gleiche Id → Stand aus der Datei gewinnt).
 */
export type PartId = 'desks' | 'library' | 'notes' | 'projects' | 'settings';
export const PARTS: PartId[] = ['desks', 'library', 'notes', 'projects', 'settings'];

/** Jedes Feld der Arbeitsfläche gehört zu genau einem Teil oder ist geräteeigen (geht nie mit). TS prüft die Vollständigkeit. */
export const PART_OF: Record<keyof Workspace, PartId | 'device'> = {
  panels: 'desks', layouts: 'desks', preferred: 'desks', lines: 'desks', nextNumber: 'desks', spheres: 'desks',
  scenarios: 'desks', layoutCases: 'desks', activeCase: 'desks', embed: 'desks', ruler: 'desks', areaNames: 'desks', portalSets: 'desks',
  deskLooks: 'desks', deskProjects: 'desks', nextArea: 'desks', windows: 'desks', closed: 'desks', deskLayouts: 'desks',
  bookmarks: 'library', categories: 'library', siteCategory: 'library', sortRename: 'library',
  notes: 'notes', noteViews: 'notes', docs: 'notes', docColors: 'settings', pads: 'notes', deskNotes: 'notes', boardTemplates: 'notes', tagColors: 'notes',
  projects: 'projects', persons: 'projects', decisions: 'projects', focusViews: 'projects', calendar: 'projects',
  formTemplates: 'projects', layoutTemplates: 'projects',
  rulesOff: 'settings', rulesOn: 'settings', timerRules: 'settings', ruleSet: 'settings', look: 'settings', focus: 'settings', profile: 'settings',
  pause: 'settings', pauseShown: 'settings', engine: 'settings', feedback: 'settings', topics: 'settings', feedbackPrefs: 'settings', wheels: 'settings',
  winSetup: 'device', setSlots: 'device', padDesks: 'device', clock: 'device', devLimit: 'settings',
  // V209 (F-64): Gruppen reisen mit den Desks, die Wahl bleibt am Gerät
  deskGroups: 'desks', groupOn: 'device', groupMode: 'settings',
  deskSpaces: 'desks', workPlan: 'settings', vacation: 'settings', afterWork: 'device', caseTemplates: 'desks', pruef: 'notes', sync: 'notes',
  // A522: Desks je Gerät – eine Teil-Datei trägt nur die gezeigten
  deskOwner: 'device', deskSets: 'device', devices: 'device',
};

export type VariantId = 'all' | 'workspace' | 'projects' | 'library' | 'custom';
export const VARIANTS: { id: VariantId; parts: PartId[] }[] = [
  { id: 'all', parts: [...PARTS] },
  { id: 'workspace', parts: ['desks', 'library', 'notes'] },
  { id: 'projects', parts: ['projects'] },
  { id: 'library', parts: ['library'] },
  { id: 'custom', parts: [] },
];

/** Welche Variante passt zu den gewählten Teilen? Sonst „Eigene Auswahl“. */
export function variantOf(parts: PartId[]): VariantId {
  const key = PARTS.filter((p) => parts.includes(p)).join();
  return VARIANTS.find((v) => v.id !== 'custom' && v.parts.join() === key)?.id ?? 'custom';
}

export interface Selection {
  parts: PartId[];
  /** nur bei Teil „Projekte“: gewählte Projekte; fehlt = alle */
  projectIds?: string[];
}

export const isAll = (s: Selection) => PARTS.every((p) => s.parts.includes(p)) && !s.projectIds;

const ids = <T extends { id: string }>(xs: T[] | undefined) => new Set((xs ?? []).map((x) => x.id));

/** Gewählte Projekte samt Teilprojekten (Eltern in der Auswahl). */
function projectSet(ws: Workspace, chosen: string[]): Set<string> {
  const set = new Set(chosen);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of ws.projects ?? []) if (p.parent && set.has(p.parent) && !set.has(p.id)) (set.add(p.id), (grew = true));
  }
  return set;
}

/** Personen, auf die der Text verweist (Id in Anführungszeichen), dazu Mitglieder genannter Teams eine Stufe. */
function referencedPersons(ws: Workspace, text: string): Set<string> {
  const out = new Set<string>();
  for (const p of ws.persons ?? []) if (text.includes(JSON.stringify(p.id))) out.add(p.id);
  for (const p of ws.persons ?? []) if (out.has(p.id)) for (const m of p.members ?? []) out.add(m);
  return out;
}

/** Was eine Auswahl mitnimmt – für den grauen Hinweis (W6). */
export function selectionCounts(ws: Workspace, sel: Selection) {
  const part = pickParts(ws, sel);
  return {
    desks: sel.parts.includes('desks') ? 1 + ws.windows.length : 0,
    bookmarks: part.bookmarks?.length ?? 0,
    notes: part.notes?.length ?? 0,
    projects: part.projects?.length ?? 0,
    persons: part.persons?.length ?? 0,
  };
}

/** Die gewählten Felder der Arbeitsfläche (nur gewählte Teile, Projekte ggf. gefiltert samt Verweisen). */
export function pickParts(ws: Workspace, sel: Selection): Partial<Workspace> {
  const out: Record<string, unknown> = {};
  for (const [k, part] of Object.entries(PART_OF) as [keyof Workspace, PartId | 'device'][]) {
    if (part === 'device' || !sel.parts.includes(part)) continue;
    if (ws[k] !== undefined) out[k] = ws[k];
  }
  const pjChosen = sel.parts.includes('projects');
  if (pjChosen && sel.projectIds) {
    const set = projectSet(ws, sel.projectIds);
    const projects = (ws.projects ?? []).filter((p) => set.has(p.id));
    const decisions = (ws.decisions ?? []).filter((d) => d.projectId && set.has(d.projectId));
    const pjNotes = (ws.notes ?? []).filter((n) => n.project && set.has(n.project));
    const persons = referencedPersons(ws, JSON.stringify([projects, decisions, pjNotes]));
    out.projects = projects;
    out.decisions = decisions;
    out.persons = (ws.persons ?? []).filter((p) => persons.has(p.id));
  }
  // Vorgänge eines Projekts sind Notizen: Sie gehen mit dem Projekt mit, auch ohne Teil „Notizen“ (W6)
  if (pjChosen) {
    const set = ids(out.projects as Workspace['projects']);
    const mine = (ws.notes ?? []).filter((n) => n.project && set.has(n.project));
    if (sel.parts.includes('notes')) {
      // Notizen fremder (nicht gewählter) Projekte bleiben zu Hause
      out.notes = (ws.notes ?? []).filter((n) => !n.project || set.has(n.project));
    } else out.notes = mine;
  } else if (sel.parts.includes('notes')) out.notes = (ws.notes ?? []).filter((n) => !n.project);
  return out as Partial<Workspace>;
}

/** Arbeitsfläche für die Datei: gewählte Teile, alles andere Werk (damit ältere Leser sie prüfen können). */
export function partialWorkspace(ws: Workspace, sel: Selection): Workspace {
  return isAll(sel) ? ws : { ...defaultWorkspace(), ...pickParts(ws, sel) };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const hasIds = (v: unknown[]) => v.every((x) => isObj(x) && typeof x.id === 'string');

/** Ein Feld ergänzen: Listen mit Ids nach Id (Datei gewinnt), sonst vereinigen; Tabellen je Schlüssel; Zähler größer; Rest Datei. */
function mergeField(mine: unknown, theirs: unknown): unknown {
  if (theirs === undefined) return mine;
  if (mine === undefined) return theirs;
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    if (hasIds(mine) && hasIds(theirs)) {
      const byId = new Map((theirs as { id: string }[]).map((x) => [x.id, x]));
      const kept = (mine as { id: string }[]).map((x) => byId.get(x.id) ?? x);
      const have = new Set(kept.map((x) => x.id));
      return [...kept, ...(theirs as { id: string }[]).filter((x) => !have.has(x.id))];
    }
    return [...new Set([...mine, ...theirs])];
  }
  if (typeof mine === 'number' && typeof theirs === 'number') return Math.max(mine, theirs);
  if (isObj(mine) && isObj(theirs)) return { ...mine, ...theirs };
  return theirs;
}

/** Ganze Felder, die beim Ergänzen nicht zusammengelegt, sondern übernommen werden (ein Wert). */
const WHOLE: (keyof Workspace)[] = ['ruler', 'look', 'focus', 'profile', 'pause', 'pauseShown', 'engine', 'ruleSet', 'calendar', 'feedbackPrefs'];

export interface MergeResult {
  ws: Workspace;
  /** wie viele Einträge neu dazukamen bzw. ersetzt wurden (Projekte, Notizen, Sources, Portale) */
  added: number;
  replaced: number;
}

/** F-240 (W5): Teil-Datei ergänzt die Arbeitsfläche; gleiche Id → Stand aus der Datei gewinnt. Geräteeigenes bleibt. */
export function mergeParts(ws: Workspace, file: Workspace, parts: PartId[]): MergeResult {
  const out: Record<string, unknown> = { ...ws };
  let added = 0;
  let replaced = 0;
  for (const [k, part] of Object.entries(PART_OF) as [keyof Workspace, PartId | 'device'][]) {
    if (part === 'device' || !parts.includes(part)) continue;
    const a = ws[k];
    const b = file[k];
    if (Array.isArray(a) && Array.isArray(b) && hasIds(b) && ['projects', 'notes', 'bookmarks', 'panels'].includes(k)) {
      const have = ids(a as { id: string }[]);
      for (const x of b as { id: string }[]) have.has(x.id) ? replaced++ : added++;
    }
    out[k] = WHOLE.includes(k) ? (b ?? a) : mergeField(a, b);
  }
  if (parts.includes('projects') && !parts.includes('notes')) out.notes = mergeField(ws.notes, file.notes);
  return { ws: out as unknown as Workspace, added, replaced };
}
