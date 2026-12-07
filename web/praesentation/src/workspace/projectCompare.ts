/**
 * V252 (F-260 Schritt 4, ZP7): Vergleichen über Vorgänge hinaus und blasse Leerzeilen „nur in …“ an der passenden Stelle.
 *
 * - `compareBy`: eine Regel für alle Listen (Risiken, Änderungen, Entscheidungen …) – Schlüssel wie bei Vorgängen der Titel
 *   (ohne Groß/Klein und doppelte Leerzeichen), gleicher Titel mehrfach wird der Reihe nach gepaart.
 * - `ghostSlots`: wo ein Vorgang, den es nur auf der anderen Seite gibt, auf dieser Seite stünde – hinter seinem
 *   Gegenstück-Geschwister (samt dessen Zweig) bzw. als erstes Kind unter seinem Gegenstück-Ober-Vorgang.
 */
import type { Note, Workspace } from './types';
import { notesOf } from './notes';
import { personById } from './persons';
import { decisionsOf } from './decisions';
import { compareKey } from './projectCopy';

export interface CmpEntry {
  mark: 'same' | 'diff';
  /** Gegenstück auf der anderen Seite */
  other: string;
  /** abweichende Werte der anderen Seite (Feld → Wert als Text) */
  diff: Record<string, string>;
}
export interface CmpResult {
  a: Map<string, CmpEntry>;
  b: Map<string, CmpEntry>;
  onlyA: string[];
  onlyB: string[];
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Zwei Listen vergleichen – Schlüssel, Id und Werte je Eintrag; leere Werte auf beiden Seiten zählen nicht. */
export function compareBy<T>(A: readonly T[], B: readonly T[], key: (x: T) => string, id: (x: T) => string, values: (x: T) => Record<string, string>): CmpResult {
  const pool = new Map<string, T[]>();
  for (const x of B) {
    const k = norm(key(x));
    if (k) pool.set(k, [...(pool.get(k) ?? []), x]);
  }
  const res: CmpResult = { a: new Map(), b: new Map(), onlyA: [], onlyB: [] };
  for (const x of A) {
    const k = norm(key(x));
    const m = k ? pool.get(k)?.shift() : undefined;
    if (!m) { res.onlyA.push(id(x)); continue; }
    const va = values(x);
    const vb = values(m);
    const da: Record<string, string> = {};
    const db: Record<string, string> = {};
    for (const f of new Set([...Object.keys(va), ...Object.keys(vb)])) {
      const p = (va[f] ?? '').trim();
      const q = (vb[f] ?? '').trim();
      if (p !== q) { da[f] = q; db[f] = p; }
    }
    const mark = Object.keys(da).length ? 'diff' : 'same';
    res.a.set(id(x), { mark, other: id(m), diff: da });
    res.b.set(id(m), { mark, other: id(x), diff: db });
  }
  res.onlyB = B.filter((x) => !res.b.has(id(x))).map(id);
  return res;
}

const txt = (v: unknown): string => (v === undefined || v === null || v === false ? '' : v === true ? '1' : String(v));
const body = (n: Pick<Note, 'text'>) => n.text.split('\n').slice(1).join('\n').trim();

/** Felder, die beim Vergleich von Risiken zählen (Nummer, Herkunft, verknüpfter Vorgang nicht – die sind je Projekt). */
export const RISK_FIELDS = ['text', 'cause', 'event', 'effect', 'p', 'i', 'ew', 'impact', 'strategy', 'measure', 'owner', 'state', 'chance', 'measures'] as const;
/** Felder, die beim Vergleich von Änderungsanträgen zählen. */
export const CHANGE_FIELDS = ['text', 'why', 'days', 'cost', 'perf', 'scope', 'by', 'state'] as const;
/** Felder, die beim Vergleich von Entscheidungen zählen (Bewertungen nicht – die gehören zum Projekt). */
export const DECISION_FIELDS = ['question', 'state', 'criteria', 'options'] as const;

function steerValues(ws: Workspace, n: Note): Record<string, string> {
  if (n.type === 'risk') {
    const r = n.risk ?? ({} as NonNullable<Note['risk']>);
    return {
      text: body(n), cause: txt(r.cause), event: txt(r.event), effect: txt(r.effect), p: txt(r.p), i: txt(r.i), ew: txt(r.ew), impact: txt(r.impact),
      strategy: txt(r.strategy), measure: txt(r.measure), owner: r.owner ? personById(ws, r.owner)?.name ?? '' : '', state: txt(r.state ?? 'open'), chance: txt(r.chance),
      measures: (r.measures ?? []).map((m) => m.text.trim()).filter(Boolean).join(' · '),
    };
  }
  const c = n.change ?? ({} as NonNullable<Note['change']>);
  return { text: body(n), why: txt(c.why), days: txt(c.days), cost: txt(c.cost), perf: txt(c.perf), scope: txt(c.scope), by: c.by ? personById(ws, c.by)?.name ?? c.by : '', state: txt(c.state ?? 'asked') };
}

const steerOf = (ws: Workspace, project: string, t: 'risk' | 'change') => notesOf(ws).filter((n) => n.project === project && n.type === t);

/** Risiken bzw. Änderungsanträge zweier Projekte vergleichen. */
export function compareSteer(ws: Workspace, a: string, b: string, t: 'risk' | 'change'): CmpResult {
  return compareBy(steerOf(ws, a, t), steerOf(ws, b, t), (n) => compareKey(n), (n) => n.id, (n) => steerValues(ws, n));
}

/** Entscheidungen zweier Projekte vergleichen – Frage, Zustand, Kriterien (mit Gewicht) und Optionen. */
export function compareDecisions(ws: Workspace, a: string, b: string): CmpResult {
  const of = (p: string) => decisionsOf(ws).filter((d) => d.projectId === p);
  return compareBy(of(a), of(b), (d) => d.title, (d) => d.id, (d) => ({
    question: txt(d.question),
    state: txt(d.state),
    criteria: d.criteria.map((c) => `${c.name.trim()}${c.weight !== undefined ? ` (${c.weight} %)` : ''}${c.must ? ' !' : ''}`).join(' · '),
    options: d.options.map((o) => o.name.trim()).join(' · '),
  }));
}

export interface GhostRow {
  /** Id auf der anderen Seite */
  id: string;
  /** Einrückung auf dieser Seite */
  depth: number;
}

/**
 * Blasse Leerzeilen an der passenden Stelle: Ergebnis je Zeile dieser Seite, hinter der sie stehen ('' = ganz oben).
 * `here` = sichtbare Zeilen dieser Seite, `there` = alle Zeilen der anderen Seite (ganzer Baum, Reihenfolge wie im PSP),
 * `twin` = Id drüben → Id hier, `only` = Ids nur drüben, `closed` = zugeklappte Zeilen hier (dort darunter nichts zeigen).
 * Leerzeilen, deren Platz in einem zugeklappten Zweig liegt, fallen weg – wie die echten Zeilen darin.
 */
export function ghostSlots(
  here: readonly { id: string; depth: number }[],
  there: readonly { id: string; depth: number }[],
  twin: ReadonlyMap<string, string>,
  only: ReadonlySet<string>,
  closed: ReadonlySet<string> = new Set(),
): Map<string, GhostRow[]> {
  const pos = new Map(here.map((r, i) => [r.id, i]));
  /** wohin eine Leerzeile gehört: hinter welche Zeile hier und mit welcher Tiefe (null = unsichtbar) */
  const placed = new Map<string, { key: string; depth: number } | null>();
  const out = new Map<string, GhostRow[]>();
  const endOf = (i: number) => {
    let j = i;
    while (j + 1 < here.length && here[j + 1].depth > here[i].depth) j++;
    return here[j].id;
  };
  there.forEach((r, j) => {
    if (!only.has(r.id)) return;
    let spot: { key: string; depth: number } | null = { key: '', depth: 0 };
    for (let k = j - 1; k >= 0; k--) {
      const q = there[k];
      if (q.depth > r.depth) continue;
      if (only.has(q.id)) {
        const g = placed.get(q.id) ?? null;
        // Geschwister ohne Gegenstück: gleich daneben; Ober-Vorgang ohne Gegenstück: eine Stufe tiefer
        spot = g && (q.depth === r.depth ? g : { key: g.key, depth: g.depth + 1 });
        break;
      }
      const h = twin.get(q.id);
      if (h === undefined || !pos.has(h)) {
        if (h !== undefined) { spot = null; break; } // Gegenstück liegt in einem zugeklappten Zweig
        continue;
      }
      const i = pos.get(h)!;
      if (q.depth === r.depth) spot = { key: endOf(i), depth: here[i].depth };
      else spot = closed.has(h) ? null : { key: h, depth: here[i].depth + 1 };
      break;
    }
    placed.set(r.id, spot);
    if (spot) out.set(spot.key, [...(out.get(spot.key) ?? []), { id: r.id, depth: spot.depth }]);
  });
  return out;
}

/** Sichtbare Zeilen und Leerzeilen in einer Folge – für PSP und Gantt (gleiche Höhe je Zeile). */
export function withGhosts<R extends { id: string }>(rows: readonly R[], slots: ReadonlyMap<string, GhostRow[]>): ({ row: R; i: number } | { ghost: GhostRow })[] {
  const out: ({ row: R; i: number } | { ghost: GhostRow })[] = [];
  for (const g of slots.get('') ?? []) out.push({ ghost: g });
  rows.forEach((row, i) => {
    out.push({ row, i });
    for (const g of slots.get(row.id) ?? []) out.push({ ghost: g });
  });
  return out;
}

/**
 * V254: Leerzeilen „nur in …“ für flache Listen (Risiken, Änderungen, Entscheidungen) – dieselbe Regel wie im PSP: hinter
 * dem Gegenstück des Eintrags, der drüben davor steht, sonst ganz oben. Gegenstücke, die hier nicht sichtbar sind, zählen
 * nicht (flache Liste: kein zugeklappter Zweig).
 */
export function listGhosts(here: readonly string[], there: readonly string[], twin: ReadonlyMap<string, string>, only: ReadonlySet<string>): Map<string, GhostRow[]> {
  const shown = new Set(here);
  const t = new Map([...twin].filter(([, h]) => shown.has(h)));
  return ghostSlots(here.map((id) => ({ id, depth: 0 })), there.map((id) => ({ id, depth: 0 })), t, only);
}

export interface GhostCol {
  id: string;
  name: string;
  /** Bedeutung der Spalte (offen, in Arbeit, erledigt …) */
  state: string;
  /** Karten in Reihenfolge (hier: nur die sichtbaren) */
  ids: readonly string[];
}

/**
 * V254: Kanban – Karten, die es nur drüben gibt, stehen blass in der Spalte gleichen Namens (sonst gleicher Bedeutung) an
 * der Stelle wie drüben. `match` = Spalte hier → passende Spalten drüben, `rest` = Ids drüben ohne passende Spalte hier
 * oder gar nicht auf dem Board drüben.
 */
export function boardGhosts(here: readonly Omit<GhostCol, 'ids'>[], there: readonly GhostCol[], only: readonly string[]): { match: Map<string, GhostCol[]>; rest: string[] } {
  const want = new Set(only);
  const match = new Map<string, GhostCol[]>();
  const placed = new Set<string>();
  for (const tc of there) {
    const hc = here.find((c) => norm(c.name) === norm(tc.name)) ?? here.find((c) => c.state === tc.state);
    const mine = tc.ids.filter((id) => want.has(id));
    if (!hc || !mine.length) continue;
    match.set(hc.id, [...(match.get(hc.id) ?? []), tc]);
    mine.forEach((id) => placed.add(id));
  }
  return { match, rest: only.filter((id) => !placed.has(id)) };
}

/** V254: Leerzeilen einer Kanban-Spalte – `shown` = sichtbare Karten hier, `there` = passende Spalten drüben. */
export function colGhosts(shown: readonly string[], there: readonly GhostCol[], twin: ReadonlyMap<string, string>, only: readonly string[]): Map<string, GhostRow[]> {
  const want = new Set(only);
  const out = new Map<string, GhostRow[]>();
  for (const tc of there) for (const [k, g] of listGhosts(shown, tc.ids, twin, want)) out.set(k, [...(out.get(k) ?? []), ...g]);
  return out;
}
