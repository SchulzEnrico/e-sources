/**
 * F-116 mit F-53 Stufe 1: Cases & Spaces. Ein Case ist, was man nutzt (Kunde XY, Veranstaltung, Projekt). Ein Space ist ein
 * Lebensbereich (z. B. Privat, Firma) und steht über den Cases. A534 (Enrico 26.12.2026): Ein Case braucht keinen Space (`space: ''`),
 * er wird erst zugeordnet, wenn man unterscheiden will. Ein gelöschter Space nimmt seine Cases nicht mit. A507 (Enrico 24.12.2026: „Cases und Layouts sollen keinen Zusammenhang haben“): Ein Case ruft nur seine benannten
 * Portale auf (`caseSets.ts`) und hebt seine Gruppe hervor, ein Layout wählt oder wechselt er nie.
 *
 * Im Code heißen Spaces weiter `spheres`, Cases `scenarios` (Benennung F-154).
 * `layoutCases` (Schlüssel „Desk|Layout“) stammt aus V53–A506. Es wird weiter gelesen, gespeichert und abgeglichen, damit nichts
 * verloren geht, aber nirgends mehr benutzt.
 */
import { SYNC_ROOM } from './syncRoom';
import type { Case, Space, Workspace } from './types';
import { cleanSpaces, isWorkName, setDeskSpace } from './afterWork';
import { parseWhen } from './caseTime';
import { caseDesk } from './caseDeskId';
import { parsePlan } from './casePlan';
import { type Over, isOver, setOver } from './deskScroll';
import { restSpace, shareSpace, spaceFields, spacesOfCase } from './caseSpaces';

export type { Space, Case } from './types';

/** Farben zur Wahl (gut lesbar auf Hell und Dunkel). */
export const CASE_COLORS = ['#d3514a', '#e28a5b', '#ecb85c', '#64a970', '#66afe1', '#7f8fd0', '#b064a6', '#c8ccd6'] as const;

/** Höchstzahlen – halten Listen überschaubar. */
export const SPACE_MAX = 12;
export const CASE_MAX = 60;

const HEX = /^#[0-9a-f]{6}$/i;
const clean = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, 60);

// ---------------------------------------------------------------- Lesen aus dem Speicher

export function parseSpaces(v: unknown): Space[] {
  if (!Array.isArray(v)) return [];
  const out: Space[] = [];
  for (const s of v) {
    if (!s || typeof s !== 'object') continue;
    const o = s as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || !clean(o.name) || out.some((x) => x.id === o.id)) continue;
    out.push({ id: o.id, name: clean(o.name), ...(typeof o.color === 'string' && HEX.test(o.color) ? { color: o.color } : {}), ...(o.work === true ? { work: true as const } : o.priv === true ? { priv: true as const } : {}) });
  }
  return out.slice(0, SPACE_MAX * SYNC_ROOM);
}

/** A534: Fehlt der Space oder gibt es ihn nicht mehr, bleibt der Case ohne Space (bis A533 fiel er weg). */
export function parseCases(v: unknown, spaces: Space[]): Case[] {
  if (!Array.isArray(v)) return [];
  const out: Case[] = [];
  for (const c of v) {
    if (!c || typeof c !== 'object') continue;
    const o = c as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || !clean(o.name) || out.some((x) => x.id === o.id)) continue;
    const sets = Array.isArray(o.sets) ? [...new Set(o.sets.filter((x): x is string => typeof x === 'string' && !!x))] : [];
    const when = parseWhen(o.when); const plan = parsePlan(o.plan);
    // A539: unbekannte Spaces fallen weg, der nächste rückt nach
    const at = spaceFields([o.space, ...(Array.isArray(o.more) ? o.more : [])].filter((x): x is string => typeof x === 'string' && spaces.some((s) => s.id === x)));
    out.push({ id: o.id, name: clean(o.name), ...at, ...(typeof o.color === 'string' && HEX.test(o.color) ? { color: o.color } : {}), ...(isOver(o.over) ? { over: o.over } : {}), ...(typeof o.group === 'string' && o.group ? { group: o.group } : {}), ...(sets.length ? { sets } : {}), ...(when ? { when } : {}), ...(o.meets === true ? { meets: true as const } : {}), ...(plan ? { plan } : {}), ...(typeof o.project === 'string' && o.project ? { project: o.project } : {}) });
  }
  return out.slice(0, CASE_MAX * SYNC_ROOM);
}

/** Alte Zuordnung Layout → Cases (bis A506), nur noch aufbewahrt; nur bekannte Cases, leere Einträge fallen weg. */
export function parseLayoutCases(v: unknown, cases: Case[]): Record<string, string[]> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Record<string, string[]> = {};
  for (const [k, ids] of Object.entries(v as Record<string, unknown>)) {
    if (!k.includes('|') || !Array.isArray(ids)) continue;
    const ok = [...new Set(ids.filter((id): id is string => typeof id === 'string' && cases.some((c) => c.id === id)))];
    if (ok.length) out[k] = ok;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Gewählter Case je Desk; nur bekannte Cases. */
export function parseActiveCase(v: unknown, cases: Case[]): Record<string, string> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [win, id] of Object.entries(v as Record<string, unknown>)) if (typeof id === 'string' && cases.some((c) => c.id === id)) out[win] = id;
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------- Spaces

export const spacesOf = (ws: Workspace): Space[] => ws.spheres;
export const casesOf = (ws: Workspace): Case[] => ws.scenarios;
export const casesIn = (ws: Workspace, space: string): Case[] => casesOf(ws).filter((c) => (space ? spacesOfCase(c).includes(space) : !c.space));

/** Name ohne Doppel (gleiche Namen bekommen eine Nummer). */
function freeName(taken: string[], name: string): string {
  const base = clean(name);
  const lower = taken.map((t) => t.toLowerCase());
  if (!lower.includes(base.toLowerCase())) return base;
  for (let i = 2; ; i++) if (!lower.includes(`${base} ${i}`.toLowerCase())) return `${base} ${i}`;
}

export function addSpace(ws: Workspace, name: string, newId: () => string, color?: string): { ws: Workspace; id: string | null } {
  const spaces = spacesOf(ws);
  if (!clean(name) || spaces.length >= SPACE_MAX) return { ws, id: null };
  const id = newId();
  // V264 (F-116 FS2): „Geschäftlich“ (und ähnliche Namen) gilt gleich als Arbeits-Space
  const space: Space = { id, name: freeName(spaces.map((s) => s.name), name), ...(color && HEX.test(color) ? { color } : {}), ...(isWorkName(name) ? { work: true as const } : {}) };
  return { ws: { ...ws, spheres: [...spaces, space] }, id };
}

export function editSpace(ws: Workspace, id: string, change: { name?: string; color?: string | null }): Workspace {
  const spaces = spacesOf(ws);
  const s = spaces.find((x) => x.id === id);
  if (!s) return ws;
  const name = change.name !== undefined && clean(change.name) ? freeName(spaces.filter((x) => x.id !== id).map((x) => x.name), change.name) : s.name;
  const { color: _c, ...rest } = s; // eslint-disable-line @typescript-eslint/no-unused-vars
  const color = change.color === null ? undefined : change.color && HEX.test(change.color) ? change.color : s.color;
  return { ...ws, spheres: spaces.map((x) => (x.id === id ? { ...rest, name, ...(color ? { color } : {}) } : x)) };
}

/** A534: Löscht nur den Space. Seine Cases bleiben, in ihren übrigen Spaces (A539) oder ohne Space. */
export function deleteSpace(ws: Workspace, id: string): Workspace {
  let next = ws;
  for (const c of casesIn(ws, id)) next = editCase(next, c.id, { spaces: spacesOfCase(c).filter((s) => s !== id) });
  next = { ...next, spheres: spacesOf(next).filter((s) => s.id !== id) };
  // V264: Desks und Elemente mit diesem Space erben danach wieder (Space am Desk, eigene Werte)
  return cleanSpaces(next);
}

// ---------------------------------------------------------------- Cases

export function addCase(ws: Workspace, into: string, name: string, newId: () => string, color?: string): { ws: Workspace; id: string | null } {
  const cases = casesOf(ws);
  if (!clean(name) || cases.length >= CASE_MAX) return { ws, id: null };
  const space = spacesOf(ws).some((s) => s.id === into) ? into : '';
  const id = newId();
  const c: Case = { id, name: freeName(casesIn(ws, space).map((x) => x.name), name), space, ...(color && HEX.test(color) ? { color } : {}) };
  return { ws: { ...ws, scenarios: [...cases, c] }, id };
}

export function editCase(ws: Workspace, id: string, change: { name?: string; color?: string | null; space?: string; spaces?: readonly string[]; project?: string | null; /** A541: null = wie für alles eingestellt */ over?: Over | null }): Workspace {
  const cases = casesOf(ws);
  const c = cases.find((x) => x.id === id);
  if (!c) return ws;
  const known = (s: string) => spacesOf(ws).some((x) => x.id === s);
  const want = change.spaces ? change.spaces.filter(known) : change.space === '' ? [] : change.space && known(change.space) ? [change.space] : spacesOfCase(c);
  const at = spaceFields(want);
  const others = cases.filter((x) => x.id !== id && shareSpace(x, at)).map((x) => x.name);
  const name = freeName(others, change.name !== undefined && clean(change.name) ? change.name : c.name);
  const { color: _c, project: _p, more: _m, ...rest } = c; // eslint-disable-line @typescript-eslint/no-unused-vars
  const color = change.color === null ? undefined : change.color && HEX.test(change.color) ? change.color : c.color;
  const project = change.project === undefined ? c.project : change.project || undefined; // A538
  // A533: Der Desk des Case heißt wie der Case
  const windows = ws.windows.some((w) => w.id === caseDesk(id) && w.name !== name) ? ws.windows.map((w) => (w.id === caseDesk(id) ? { ...w, name } : w)) : ws.windows;
  const next = { ...ws, windows, scenarios: cases.map((x) => (x.id === id ? setOver({ ...rest, name, ...at, ...(color ? { color } : {}), ...(project ? { project } : {}) }, change.over === undefined ? c.over ?? null : change.over) : x)) };
  // A534: Ist der Case offen, wechselt sein Desk den Space mit, sonst ruhte er im Feierabend falsch
  return spacesOfCase(c).join() !== want.join() ? setDeskSpace(next, caseDesk(id), restSpace(next, at)) : next;
}

export function deleteCase(ws: Workspace, id: string): Workspace {
  const layoutCases: Record<string, string[]> = {};
  for (const [k, ids] of Object.entries(ws.layoutCases ?? {})) {
    const rest = ids.filter((x) => x !== id);
    if (rest.length) layoutCases[k] = rest;
  }
  const activeCase = Object.fromEntries(Object.entries(ws.activeCase ?? {}).filter(([, c]) => c !== id));
  const { layoutCases: _l, activeCase: _a, ...base } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  return {
    ...base,
    scenarios: casesOf(ws).filter((c) => c.id !== id),
    panels: ws.panels.map((p) => (p.scenario === id ? dropKey(p, 'scenario') : p)),
    ...(Object.keys(layoutCases).length ? { layoutCases } : {}),
    ...(Object.keys(activeCase).length ? { activeCase } : {}),
  };
}

function dropKey<T extends object, K extends keyof T>(o: T, k: K): Omit<T, K> {
  const { [k]: _drop, ...rest } = o; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

// ---------------------------------------------------------------- Case wählen

/** Case auf diesem Desk wählen (oder mit null abwählen). Das Layout bleibt, wie es ist (A507). */
export function pickCase(ws: Workspace, win: string, caseId: string | null): Workspace {
  const { activeCase: old, ...base } = ws;
  const activeCase = { ...old };
  if (caseId && casesOf(ws).some((c) => c.id === caseId)) activeCase[win] = caseId;
  else delete activeCase[win];
  return Object.keys(activeCase).length ? { ...base, activeCase } : base;
}

// ---------------------------------------------------------------- Rückgängig, Farben (V54)

/** Stand von Cases & Spaces für „Rückgängig“ nach dem Löschen. */
export type CasesSnap = Pick<Workspace, 'spheres' | 'scenarios' | 'layoutCases' | 'activeCase'> & { spaceRefs?: SpaceRefs };

/** V264: Space-Verweise (Desks, Portale, Pads, Sheets, Notizen, Dokumente, Projekte) für „Rückgängig“. */
export type SpaceRefs = { deskSpaces?: Record<string, string>; own: [string, string, string][] };

const KINDS = [['panel', 'panels', 'sphere'], ['pad', 'pads', 'space'], ['sheet', 'noteViews', 'space'], ['note', 'notes', 'space'], ['doc', 'docs', 'space'], ['project', 'projects', 'space']] as const;

function snapRefs(ws: Workspace): SpaceRefs {
  const own: [string, string, string][] = [];
  for (const [kind, list, field] of KINDS)
    for (const x of ((ws as unknown as Record<string, { id: string }[] | undefined>)[list] ?? [])) {
      const v = (x as unknown as Record<string, string | undefined>)[field];
      if (v !== undefined) own.push([kind, x.id, v]);
    }
  return { ...(ws.deskSpaces ? { deskSpaces: ws.deskSpaces } : {}), own };
}

export const snapCases = (ws: Workspace): CasesSnap => ({ spheres: ws.spheres, scenarios: ws.scenarios, layoutCases: ws.layoutCases, activeCase: ws.activeCase, spaceRefs: snapRefs(ws) });

/** Setzt den gemerkten Stand wieder ein. */
export function restoreCases(ws: Workspace, snap: CasesSnap): Workspace {
  const { layoutCases: _l, activeCase: _a, ...base } = ws; // eslint-disable-line @typescript-eslint/no-unused-vars
  let next: Workspace = { ...base, spheres: snap.spheres, scenarios: snap.scenarios, ...(snap.layoutCases ? { layoutCases: snap.layoutCases } : {}), ...(snap.activeCase ? { activeCase: snap.activeCase } : {}) };
  // V264: Space-Verweise zurück, soweit Desks und Elemente noch da sind
  const refs = snap.spaceRefs;
  if (refs) {
    // Space am Desk: genau der gemerkte Stand (auch „Zurücksetzen“ im Dialog), nur noch vorhandene Desks
    const ok = Object.fromEntries(Object.entries(refs.deskSpaces ?? {}).filter(([d]) => d === '' || next.windows.some((w) => w.id === d)));
    const { deskSpaces: _d, ...noDesk } = next; // eslint-disable-line @typescript-eslint/no-unused-vars
    next = Object.keys(ok).length ? { ...noDesk, deskSpaces: ok } : noDesk;
    for (const [kind, list, field] of KINDS) {
      const want = new Map(refs.own.filter(([k]) => k === kind).map(([, id, v]) => [id, v]));
      const cur = (next as unknown as Record<string, { id: string }[] | undefined>)[list];
      if (!want.size || !cur) continue;
      next = { ...next, [list]: cur.map((x) => (want.has(x.id) ? { ...x, [field]: want.get(x.id) } : x)) };
    }
  }
  return next;
}

/** Erste noch nicht benutzte Farbe (sonst reihum). */
export function nextColor(used: (string | undefined)[]): string {
  return CASE_COLORS.find((c) => !used.includes(c)) ?? CASE_COLORS[used.length % CASE_COLORS.length];
}

/** Suche (V54): Cases, deren Name oder Space alle Wörter enthält; Treffer im Case-Namen vorn. */
export function searchCases(ws: Workspace, query: string, max = 4): { c: Case; spaces: Space[] }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const all = casesOf(ws).map((c) => ({ c, spaces: spacesOfCase(c).flatMap((id) => spacesOf(ws).find((s) => s.id === id) ?? []) }));
  const found = all.filter((h) => words.every((w) => `${h.c.name} ${h.spaces.map((s) => s.name).join(' ')}`.toLowerCase().includes(w)));
  const inName = (h: { c: Case }) => words.every((w) => h.c.name.toLowerCase().includes(w));
  return [...found.filter(inName), ...found.filter((h) => !inName(h))].slice(0, max);
}

export const activeCaseOf = (ws: Workspace, win: string): Case | undefined => {
  const id = ws.activeCase?.[win];
  return id ? casesOf(ws).find((c) => c.id === id) : undefined;
};
