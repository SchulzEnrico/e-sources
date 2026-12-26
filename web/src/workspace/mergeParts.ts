/**
 * A487 (F-278, Lehre 437): Zusammenführen für alles, was keine Liste mit Kennungen ist, aber eigene Inhalte trägt.
 * Vorher kam es beim Abgleich ganz von der neueren Seite: Legte ein Gerät eine Tag-Farbe oder ein Layout an und
 * änderte das andere danach irgendetwas, war beides weg.
 *
 * Jeder Teil wird als Schlüssel → Wert gelesen (`get`) und wieder geschrieben (`put`). Je Schlüssel gilt die spätere
 * Änderung; was es nur auf einem Gerät gibt, bleibt, außer das andere hat es danach gelöscht (`gone`, 30 Tage).
 *
 * A488: Desks mit ihren Portalen laufen je Desk (`mergeDesks.ts`, ersetzt Z2). Benannte Layouts, die nur die unterlegene
 * Fassung eines Desks hat, gehen dabei nicht verloren (`rescueLayouts`).
 */
import { DESK_PART_IDS, deskKeys, filled, keepLosers, mergeDesks, stampDesks, type DeskMerge } from './mergeDesks';
import { shareSpace, spacesOfCase, withSpaces } from './caseSpaces';
import { freeName } from './names';
import { layoutsOf, takeOut, type DeskLayout, type LayoutContent } from './deskLayouts';
import { notesLayoutsOf, realmWs, takeOutPads, type LayoutRealm, type NotesLayout, type NotesLayouts } from './notesLayouts';
import { kitOf, type BuiltIn, type KitButton, type KitRule } from './ruleKit';
import type { RuleSet } from './ruleSet';
import type { Case, SyncStamps, WorkCalendar, Workspace } from './types';

type Rec = Record<string, unknown>;
type Vals = Map<string, unknown>;
type Times = Record<string, Record<string, number>>;
type Gone = Record<string, number>;
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const rec = (ws: Workspace, k: string): Rec => ((ws as unknown as Rec)[k] as Rec | undefined) ?? {};
/** Trenner in zusammengesetzten Schlüsseln */
const SEP = '|';
const cut = (k: string): [string, string] => [k.slice(0, k.indexOf(SEP)), k.slice(k.indexOf(SEP) + 1)];
const setOr = (out: Rec, k: string, v: Rec | unknown[] | undefined) => {
  if (v && (Array.isArray(v) ? v.length : Object.keys(v).length)) out[k] = v;
  else delete out[k];
};

export interface Part {
  /** Name in `sync.t` und `sync.gone` */
  id: string;
  /** Felder des Arbeitsstands, aus denen der Teil besteht */
  src: readonly (keyof Workspace)[];
  get: (ws: Workspace) => Vals;
  /** Schreibt den zusammengeführten Teil; fehlt = nur Zeiten (Layouts, siehe `rescueLayouts`) */
  put?: (out: Rec, v: Vals, here: Workspace, there: Workspace, hereNewer: boolean) => void;
}

/** Zuordnung Schlüssel → Wert (Tag-Farben, gemerkte Kategorie je Seite …) */
const record = (k: keyof Workspace): Part => ({
  id: k,
  src: [k],
  get: (ws) => new Map(Object.entries(rec(ws, k)).filter(([, v]) => v !== undefined)),
  put: (out, v) => setOr(out, k, Object.fromEntries(v)),
});
/** Liste aus Kennungen (aus- und eingeschaltete Regeln) */
const flags = (k: 'rulesOff' | 'rulesOn'): Part => ({
  id: k,
  src: [k],
  get: (ws) => new Map((ws[k] ?? []).map((x) => [x, true])),
  put: (out, v) => setOr(out, k, [...v.keys()]),
});

/** Einzelne Einstellungen: jede ist eine Wahl mit eigener Zeit. */
const SETTINGS = ['workPlan', 'vacation', 'devLimit', 'focus', 'focusViews', 'engine', 'feedbackPrefs', 'groupMode', 'pause', 'pauseShown', 'look', 'ruler'] as const;

const deskLayoutVals = (ws: Workspace): Vals =>
  new Map(Object.entries(ws.deskLayouts ?? {}).flatMap(([win, d]) => d.list.map((l) => [win + SEP + l.id, { name: l.name, saved: l.saved }] as [string, unknown])));
const padLayoutVals = (ws: Workspace, field: 'board' | 'tasks'): Vals =>
  new Map(Object.entries(ws.deskNotes ?? {}).flatMap(([desk, d]) => (d[field]?.list ?? []).map((l) => [desk + SEP + l.id, l] as [string, unknown])));

export const PARTS: readonly Part[] = [
  record('tagColors'),
  record('siteCategory'),
  record('sortRename'),
  record('docColors'),
  record('layoutCases'),
  record('deskSpaces'),
  record('deskLooks'),
  flags('rulesOff'),
  flags('rulesOn'),
  {
    // Räder: Angeheftetes, Ausgeblendetes und die Reihenfolge sind je Rad getrennt
    id: 'wheels',
    src: ['wheels'],
    get: (ws) => new Map(Object.entries(ws.wheels ?? {}).flatMap(([id, w]) => Object.entries(w).filter(([, v]) => v !== undefined).map(([f, v]) => [f + SEP + id, v] as [string, unknown]))),
    put: (out, v) => {
      const all: Record<string, Rec> = {};
      for (const [k, x] of v) {
        const [f, id] = cut(k);
        (all[id] ??= {})[f] = x;
      }
      setOr(out, 'wheels', all);
    },
  },
  {
    id: 'calendar',
    src: ['calendar'],
    get: (ws) => new Map<string, unknown>([...(ws.calendar?.region ? [['region', ws.calendar.region] as [string, unknown]] : []), ...(ws.calendar?.free ?? []).map((f) => ['day' + SEP + f.day, f] as [string, unknown])]),
    put: (out, v) => {
      const free = [...v].filter(([k]) => k !== 'region').map(([, f]) => f as { day: string; name?: string }).sort((a, b) => a.day.localeCompare(b.day));
      setOr(out, 'calendar', { ...(v.has('region') ? { region: v.get('region') as WorkCalendar['region'] } : {}), ...(free.length ? { free } : {}) });
    },
  },
  {
    // Schalter, eigene Regeln und Knöpfe
    id: 'ruleSet',
    src: ['ruleSet'],
    get: (ws) =>
      new Map<string, unknown>([
        ...Object.entries(ws.ruleSet?.sw ?? {}).map(([k, v]) => ['sw' + SEP + k, v] as [string, unknown]),
        ...kitOf(ws).map((r) => ['rule' + SEP + r.id, r] as [string, unknown]),
        ...(ws.ruleSet?.buttons ?? []).map((b) => ['button' + SEP + b.id, b] as [string, unknown]),
      ]),
    put: (out, v, here, there, hereNewer) => {
      const of = (p: string) => [...v].filter(([k]) => k.startsWith(p + SEP));
      const rs: RuleSet = {};
      const sw = of('sw');
      if (sw.length) rs.sw = Object.fromEntries(sw.map(([k, x]) => [cut(k)[1], x])) as RuleSet['sw'];
      const rules = numbered(of('rule').map(([, r]) => r as KitRule));
      if (here.ruleSet?.rules || there.ruleSet?.rules) rs.rules = rules;
      else {
        const when = rules.filter((r) => r.w && r.on).map((r) => r.w as BuiltIn);
        if (when.length) rs.when = when;
      }
      const buttons = of('button').map(([, b]) => b as KitButton);
      if (buttons.length) rs.buttons = buttons;
      const ran = mergeRan(here.ruleSet?.ran, there.ruleSet?.ran, hereNewer);
      if (ran) rs.ran = ran;
      setOr(out, 'ruleSet', rs as Rec);
    },
  },
  {
    id: 'settings',
    src: SETTINGS,
    get: (ws) => new Map(SETTINGS.filter((k) => ws[k] !== undefined).map((k) => [k, ws[k]])),
    put: (out, v) => {
      for (const k of SETTINGS) {
        if (v.has(k)) out[k] = v.get(k);
        else delete out[k];
      }
    },
  },
  { id: 'deskLayouts', src: ['deskLayouts'], get: deskLayoutVals },
  { id: 'noteLayouts', src: ['deskNotes'], get: (ws) => padLayoutVals(ws, 'board') },
  { id: 'taskLayouts', src: ['deskNotes'], get: (ws) => padLayoutVals(ws, 'tasks') },
];
export const PART_IDS: readonly string[] = [...PARTS.map((p) => p.id), ...DESK_PART_IDS];

/** Haben beide Geräte eine eigene Regel „R1“ angelegt, bekommt die später gelistete die nächste freie Nummer. */
function numbered(rules: KitRule[]): KitRule[] {
  const used = new Set<number>();
  let max = rules.reduce((m, r) => Math.max(m, r.no), 0);
  return rules.map((r) => {
    if (r.w || !used.has(r.no)) {
      if (!r.w) used.add(r.no);
      return r;
    }
    return { ...r, no: ++max };
  });
}

/** Zuletzt gelaufene Uhr-Regeln: Bei Zeitplänen gilt der spätere Lauf, sonst liefe derselbe zweimal. */
function mergeRan(here: Record<string, string> | undefined, there: Record<string, string> | undefined, hereNewer: boolean): Record<string, string> | undefined {
  if (!here || !there) return here ?? there;
  const out = hereNewer ? { ...there, ...here } : { ...here, ...there };
  for (const k of Object.keys(out)) if (!k.includes(SEP) && here[k] && there[k]) out[k] = here[k] > there[k] ? here[k] : there[k];
  return out;
}

const timesOf = (ws: Workspace, id: string): Times => ws.sync?.t?.[id] ?? {};
const goneOf = (ws: Workspace, id: string): Gone => ws.sync?.gone?.[id] ?? {};

/** Nach jeder Bedienung: Zeit je geändertem Schlüssel, Löschvermerk für Entferntes. */
export function stampParts(prev: Workspace, next: Workspace, now: number): Workspace {
  let sync: SyncStamps | undefined;
  for (const p of PARTS) {
    if (p.src.every((k) => prev[k] === next[k])) continue;
    const a = p.get(prev);
    const b = p.get(next);
    const set = [...b].filter(([k, v]) => !a.has(k) || !same(a.get(k), v)).map(([k]) => k);
    const off = [...a.keys()].filter((k) => !b.has(k));
    if (!set.length && !off.length) continue;
    const t: Times = { ...timesOf(next, p.id) };
    const g: Gone = { ...goneOf(next, p.id) };
    for (const k of set) {
      t[k] = { _: now };
      delete g[k];
    }
    for (const k of off) {
      g[k] = now;
      delete t[k];
    }
    sync ??= { ...next.sync };
    sync.t = { ...sync.t, [p.id]: t };
    sync.gone = { ...sync.gone, [p.id]: g };
    if (!Object.keys(t).length) delete sync.t[p.id];
    if (!Object.keys(g).length) delete sync.gone[p.id];
    if (!Object.keys(sync.t).length) delete sync.t;
    if (!Object.keys(sync.gone).length) delete sync.gone;
  }
  return stampDesks(prev, sync ? { ...next, sync } : next, now);
}

/** A521: Zeit für jeden Teil und jeden Desk neu setzen, auch wo sich nichts unterscheidet (`claimState` in merge.ts). */
export function claimParts(ws: Workspace, now: number): Workspace {
  const t = { ...ws.sync?.t };
  for (const [id, keys] of [...PARTS.map((p) => [p.id, [...p.get(ws).keys()]] as [string, string[]]), ...deskKeys(ws)]) if (keys.length) t[id] = Object.fromEntries(keys.map((k) => [k, { _: now }]));
  return { ...ws, sync: { ...ws.sync, t } };
}

/**
 * A521: Einstellungen, für die beim ersten Verbinden allein der Stand aus dem Abgleich gilt, auch wenn dort nichts steht (= Voreinstellung).
 * Eigene Inhalte des neuen Geräts (Regeln, Knöpfe, Tag-Farben, freie Tage) bleiben.
 */
const isSetting = (part: string, k: string, there: Workspace): boolean =>
  ['settings', 'rulesOff', 'rulesOn', 'wheels'].includes(part) || (part === 'ruleSet' && k.startsWith('sw' + SEP)) || (part === 'calendar' && k === 'region') ||
  (['deskLooks', 'deskSpaces'].includes(part) && (k === '' || there.windows.some((w) => w.id === k)));

/** Führt alle Teile zusammen; schreibt in `out` (Stand der neueren Seite) und in die Zeiten. `first` = dieses Gerät verbindet sich zum ersten Mal. */
export function mergeParts(out: Rec, here: Workspace, there: Workspace, hereNewer: boolean, since: number, t: NonNullable<SyncStamps['t']>, gone: NonNullable<SyncStamps['gone']>, nameOf: (side: Workspace) => string, first = false): { took: number; desks: string[] } {
  let took = 0;
  for (const p of PARTS) {
    const H = p.get(here);
    const T = p.get(there);
    const ht = timesOf(here, p.id);
    const tt = timesOf(there, p.id);
    const hg = goneOf(here, p.id);
    const tg = goneOf(there, p.id);
    const v: Vals = new Map();
    for (const k of new Set([...(hereNewer ? H : T).keys(), ...(hereNewer ? T : H).keys()])) {
      const a = ht[k]?._ ?? 0;
      const b = tt[k]?._ ?? 0;
      if (H.has(k) && T.has(k)) {
        const useThere = first || b > a || (b === a && !hereNewer);
        v.set(k, useThere ? T.get(k) : H.get(k));
        if (p.put && useThere && !same(H.get(k), T.get(k))) took++;
      } else if (H.has(k)) {
        if (!(tg[k] && tg[k] >= a) && !(first && isSetting(p.id, k, there))) v.set(k, H.get(k));
      } else if (first || !(hg[k] && hg[k] >= b)) {
        v.set(k, T.get(k));
        if (p.put) took++;
      }
    }
    p.put?.(out, v, here, there, hereNewer);
    const lt: Times = {};
    for (const k of v.keys()) {
      const at = first && T.has(k) ? (tt[k]?._ ?? 0) : Math.max(ht[k]?._ ?? 0, tt[k]?._ ?? 0);
      if (at > since) lt[k] = { _: at };
    }
    const lg: Gone = {};
    for (const [k, at] of [...(first ? [] : Object.entries(hg)), ...Object.entries(tg)]) if (!v.has(k) && at > since) lg[k] = Math.max(lg[k] ?? 0, at);
    if (Object.keys(lt).length) t[p.id] = lt;
    if (Object.keys(lg).length) gone[p.id] = lg;
  }
  const ws = out as unknown as Workspace;
  const m = mergeDesks(ws, here, there, hereNewer, since, t, gone, first);
  took += m.took + rescueLayouts(ws, m, here, first);
  const desks = keepLosers(ws, m, nameOf);
  // Zeiten und Löschvermerke der Layouts passend zu dem, was jetzt da ist
  for (const p of PARTS) {
    if (p.put) continue;
    const now = p.get(out as unknown as Workspace);
    for (const k of Object.keys(t[p.id] ?? {})) if (!now.has(k)) delete t[p.id][k];
    for (const k of now.keys()) if (gone[p.id]) delete gone[p.id][k];
    if (t[p.id] && !Object.keys(t[p.id]).length) delete t[p.id];
    if (gone[p.id] && !Object.keys(gone[p.id]).length) delete gone[p.id];
  }
  return { took, desks };
}

// ---------------------------------------------------------------- Benannte Layouts

/**
 * Je Desk: Layouts der unterlegenen Fassung, die der geltenden fehlen, kommen in deren Vorrat (auch das dort gerade gezeigte). Sind alle
 * Portale schon da, ist es dasselbe Layout unter anderer Kennung. Beide haben es im Vorrat: Es gilt die spätere Fassung.
 * `ws` ist der entstehende Stand und wird hier geändert. Rückgabe: wie viele von dort kamen.
 */
function rescueLayouts(ws: Workspace, m: DeskMerge, here: Workspace, first: boolean): number {
  let n = 0;
  for (const [win, s] of m.sides) if (s.lose) n += rescueDesk(ws, win, s.win, s.lose, s.win === here, first);
  return n;
}

function rescueDesk(ws: Workspace, win: string, newer: Workspace, older: Workspace, hereNewer: boolean, first: boolean): number {
  let n = 0;
  const later = (part: string, k: string) => !first && (timesOf(older, part)[k]?._ ?? 0) > (timesOf(newer, part)[k]?._ ?? 0);
  const deleted = (part: string, k: string) => {
    const at = goneOf(newer, part)[k];
    return !!at && at >= (timesOf(older, part)[k]?._ ?? 0);
  };
  /** Dort gelöscht und hier seitdem nicht geändert: fällt weg, außer es ist das gerade gezeigte. */
  const goneThere = (part: string, k: string) => {
    const at = goneOf(older, part)[k];
    return !first && !!at && at >= (timesOf(newer, part)[k]?._ ?? 0);
  };
  {
    const old = older.deskLayouts?.[win];
    // A497: Die geltende Seite kennt keine Layouts, die andere genau eins: Es ist dasselbe, Kennung und Name bleiben
    const sole = !first && !newer.deskLayouts?.[win] && old?.list.length === 1 && old.list[0].id !== layoutsOf(ws, win).active && !deleted('deskLayouts', win + SEP + old.list[0].id) ? old : null;
    const d = sole ?? layoutsOf(ws, win);
    if (sole) ws.deskLayouts = { ...ws.deskLayouts, [win]: sole };
    const list: DeskLayout[] = d.list.filter((l) => !l.saved || !goneThere('deskLayouts', win + SEP + l.id));
    const portals = () => new Set([...ws.panels.map((p) => p.id), ...Object.entries({ ...ws.deskLayouts, [win]: { ...d, list } }).flatMap(([, x]) => x.list.flatMap((l) => l.saved?.panels.map((p) => p.id) ?? []))]);
    for (const l of old?.list ?? []) {
      const k = win + SEP + l.id;
      const at = list.findIndex((x) => x.id === l.id);
      const saved: LayoutContent = l.saved ?? takeOut(older, win).content;
      if (at >= 0) {
        const mine = list[at];
        // A497: beide zeigen es – der später gewählte Name gilt, auch wenn der Desk der anderen Seite gewinnt
        if (!mine.saved && !l.saved && l.name !== mine.name && later('deskLayouts', k) && !list.some((x) => x.name === l.name)) {
          list[at] = { ...mine, name: l.name };
          if (hereNewer) n++;
        }
        if (!mine.saved || !l.saved || !later('deskLayouts', k) || same(mine, l)) continue;
        const own = new Set(mine.saved.panels.map((p) => p.id));
        const known = portals();
        if (saved.panels.some((p) => known.has(p.id) && !own.has(p.id))) continue; // ein Portal liegt inzwischen anderswo
        list[at] = l;
      } else {
        if (deleted('deskLayouts', k)) continue;
        const known = portals();
        const panels = saved.panels.filter((p) => !known.has(p.id));
        if (!panels.length || (first && !l.saved && !panels.some(filled))) continue;
        list.push({ id: l.id, name: freeName(l.name, list), saved: panels.length === saved.panels.length ? saved : without(saved, new Set(panels.map((p) => p.id))) });
      }
      if (!hereNewer) continue;
      n++;
    }
    if (!same(list, d.list)) ws.deskLayouts = { ...ws.deskLayouts, [win]: { active: d.active, list } };
  }

  {
    for (const realm of ['notes', 'tasks'] as LayoutRealm[]) {
      const field = realm === 'tasks' ? 'tasks' : 'board';
      const part = realm === 'tasks' ? 'taskLayouts' : 'noteLayouts';
      const d: NotesLayouts = notesLayoutsOf(realmWs(ws, win, realm), win);
      const list: NotesLayout[] = d.list.filter((l) => !l.saved || !goneThere(part, win + SEP + l.id));
      for (const l of older.deskNotes?.[win]?.[field]?.list ?? []) {
        const k = win + SEP + l.id;
        const at = list.findIndex((x) => x.id === l.id);
        if (at >= 0) {
          // A488: beide zeigen dasselbe Layout – es gilt die später geänderte Aufteilung der Pads
          if (!list[at].saved && !l.saved && l.trees && later(part, k)) list[at] = { ...list[at], trees: l.trees };
          if (!list[at].saved || !l.saved || !later(part, k) || same(list[at], l)) continue;
          list[at] = l;
        } else {
          if (deleted(part, k)) continue;
          const saved = l.saved ?? takeOutPads(realmWs(older, win, realm), win).content;
          const known = new Set([...(ws.pads ?? []).map((p) => p.id), ...list.flatMap((x) => x.saved?.pads.map((p) => p.id) ?? [])]);
          const pads = saved.pads.filter((p) => !known.has(p.id));
          if (!pads.length) continue;
          list.push({ ...l, name: freeName(l.name, list), saved: { pads } });
        }
        if (hereNewer) n++;
      }
      if (!same(list, d.list)) ws.deskNotes = { ...ws.deskNotes, [win]: { ...ws.deskNotes?.[win], [field]: { ...d, list } } };
    }
  }
  return n;
}

/** Belegung nur mit diesen Portalen; Anordnungen, in denen eins fehlt, baut E-Sources beim Öffnen neu. */
function without(c: LayoutContent, keep: ReadonlySet<string>): LayoutContent {
  return { panels: c.panels.filter((p) => keep.has(p.id)), layouts: {}, preferred: {}, areaNames: c.areaNames };
}

/** Listen, in denen ein Name nur einmal vorkommen darf (beim Laden fiele der zweite sonst weg). Cases: je Space. */
const NAMED = ['spheres', 'scenarios', 'caseTemplates', 'boardTemplates', 'layoutTemplates'] as const;

/**
 * Nach dem Zusammenführen: gleiche Namen bekommen eine Nummer, und ein Case, der blieb (Ändern schlägt Löschen),
 * behält seinen Space, sonst stünde er beim nächsten Laden ohne ihn da.
 */
export function mendRefs(out: Rec, here: Workspace, there: Workspace, gone: NonNullable<SyncStamps['gone']>): void {
  const ws = out as unknown as Workspace;
  const has = new Set(ws.spheres.map((s) => s.id));
  for (const c of ws.scenarios) {
    if (!c.space || has.has(c.space)) continue;
    const s = [...here.spheres, ...there.spheres].find((x) => x.id === c.space);
    if (!s) continue;
    has.add(s.id);
    ws.spheres = [...ws.spheres, s];
    if (gone.spheres) delete gone.spheres[s.id];
    if (gone.spheres && !Object.keys(gone.spheres).length) delete gone.spheres;
  }
  // A539: Weitere Spaces holt ein Case nicht zurück. Ein Gerät bis A538 löscht einen Space, ohne `more` zu kennen, er käme sonst wieder
  if (ws.scenarios.some((c) => c.more?.some((id) => !has.has(id)))) ws.scenarios = ws.scenarios.map((c) => (c.more ? withSpaces(c, spacesOfCase(c).filter((id) => has.has(id))) : c));
  for (const k of NAMED) {
    const list = out[k] as { id: string; name: string; space?: string; more?: string[] }[] | undefined;
    if (!list) continue;
    const done: typeof list = [];
    for (const x of list) {
      const name = freeName(x.name, k === 'scenarios' ? done.filter((y) => shareSpace(y as Case, x as Case)) : done);
      done.push(name === x.name ? x : { ...x, name });
    }
    out[k] = done;
  }
}

