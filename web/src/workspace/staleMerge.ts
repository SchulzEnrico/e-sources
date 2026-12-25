/**
 * V303 (Regel nach Enricos zweimal verlorenem Kommentar, 06.12.): Kein Fenster überschreibt neuere Änderungen eines
 * anderen. Vorher galt „die letzte Änderung gewinnt“ (F-27) – ein schlafendes Fenster (Chrome legt Hintergrund-Tabs
 * schlafen und stellt ihnen keine storage-Ereignisse zu) speicherte beim Aufwachen seinen alten Stand über den neuen.
 *
 * Dreiweg-Zusammenführung: `base` = der Stand, den dieses Fenster zuletzt kannte; `mine` = sein Stand jetzt;
 * `theirs` = was inzwischen gespeichert ist. Je Feld des Arbeitsstands: nur ich geändert → meins, sonst ihres.
 * Listen mit Ids (Notizen, Projekte …) je Eintrag ebenso; neu angelegte Einträge beider Seiten bleiben, gelöscht ist
 * nur, was eine Seite gelöscht und die andere nicht geändert hat. Ändern beide dieselbe Notiz, gewinnt meine Fassung,
 * aber die Spur (Kommentare!) wird vereinigt – ein Kommentar geht nie verloren.
 */
import type { NoteEvent, Workspace } from './types';
import { mergePersonTimes } from './comments';
import { unionPruefSeen } from './pruefliste';

type Rec = Record<string, unknown>;
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const hasIds = (v: unknown): v is { id: string }[] => Array.isArray(v) && v.length > 0 && v.every((x) => !!x && typeof x === 'object' && typeof (x as Rec).id === 'string');

/** Spur zweier Fassungen vereinigen: jeder Eintrag einmal (Kommentar nach Id, sonst nach Zeit + Art + Zusatz), nach Zeit. */
export function unionTrail(a: readonly NoteEvent[] = [], b: readonly NoteEvent[] = []): NoteEvent[] {
  const key = (e: NoteEvent) => (e.what === 'comment' && e.id ? `c:${e.id}` : `${e.at}|${e.what}|${e.detail ?? ''}|${e.by ?? ''}`);
  const out = new Map<string, NoteEvent>();
  for (const e of a) out.set(key(e), e);
  for (const e of b) {
    const k = key(e);
    const have = out.get(k);
    if (!have) out.set(k, e);
    // V304 (C3): derselbe Kommentar – gelesen und erledigt beider Seiten zusammenführen (sonst würde „gelesen“ auf einem Gerät verloren gehen)
    else if (e.what === 'comment' && (e.seen || e.done)) {
      const seen = mergePersonTimes(have.seen, e.seen);
      const done = mergePersonTimes(have.done, e.done);
      out.set(k, { ...have, ...(seen ? { seen } : {}), ...(done ? { done } : {}) });
    }
  }
  return [...out.values()].sort((x, y) => x.at - y.at);
}

function mergeItem(base: Rec | undefined, mine: Rec, theirs: Rec): Rec {
  if (same(mine, theirs)) return theirs;
  if (base && same(base, mine)) return theirs;
  if (base && same(base, theirs)) return mine;
  // beide geändert: meine Fassung, Spur vereinigt
  if (Array.isArray(mine.trail) || Array.isArray(theirs.trail)) return { ...mine, trail: unionTrail(mine.trail as NoteEvent[], theirs.trail as NoteEvent[]) };
  return mine;
}

function mergeList(base: unknown, mine: { id: string }[], theirs: unknown): unknown {
  const b = new Map((hasIds(base) ? base : []).map((x) => [x.id, x as unknown as Rec]));
  const t = new Map((hasIds(theirs) ? theirs : []).map((x) => [x.id, x as unknown as Rec]));
  const m = new Map(mine.map((x) => [x.id, x as unknown as Rec]));
  const out: Rec[] = [];
  // Reihenfolge wie bei „ihnen“, meine neuen hinten an
  for (const [id, tv] of t) {
    const mv = m.get(id);
    if (mv) out.push(mergeItem(b.get(id), mv, tv));
    else if (!b.has(id) || !same(b.get(id), tv)) out.push(tv); // ich habe es nicht gekannt oder sie haben es geändert → bleibt
    // sonst: ich habe es gelöscht, sie haben es nicht angefasst → weg
  }
  for (const [id, mv] of m) {
    if (t.has(id)) continue;
    if (!b.has(id) || !same(b.get(id), mv)) out.push(mv); // neu bei mir oder von mir geändert → bleibt
  }
  return out;
}

/**
 * A488: Zeiten beider Fenster vereinigen. Vorher galt nur die Fassung dieses Fensters, und die Zeit einer Änderung im
 * anderen Desk-Fenster ging verloren.
 */
export function unionSync(a: Workspace['sync'], b: Workspace['sync']): Workspace['sync'] {
  if (!a || !b) return a ?? b;
  const t: NonNullable<NonNullable<Workspace['sync']>['t']> = {};
  const gone: NonNullable<NonNullable<Workspace['sync']>['gone']> = {};
  for (const s of [a, b]) {
    for (const [l, m] of Object.entries(s.t ?? {})) for (const [id, f] of Object.entries(m)) for (const [k, n] of Object.entries(f)) ((t[l] ??= {})[id] ??= {})[k] = Math.max(t[l][id][k] ?? 0, n);
    for (const [l, m] of Object.entries(s.gone ?? {})) for (const [id, n] of Object.entries(m)) (gone[l] ??= {})[id] = Math.max(gone[l]?.[id] ?? 0, n);
  }
  // da oder gelöscht: das Spätere gilt
  for (const [l, m] of Object.entries(gone)) for (const [id, n] of Object.entries(m)) {
    if (!t[l]?.[id]) continue;
    if ((t[l][id]._ ?? 0) > n) delete m[id];
    else delete t[l][id];
  }
  for (const r of [t, gone]) for (const l of Object.keys(r)) if (!Object.keys(r[l]).length) delete r[l];
  return { ...(Object.keys(t).length ? { t } : {}), ...(Object.keys(gone).length ? { gone } : {}) };
}

/** A522: Pakete und Namen der Geräte je Gerät */
function mergeKeys(b: Rec | undefined, m: Rec, t: Rec): Rec {
  const out: Rec = {};
  for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) {
    const v = same(b?.[k], m[k]) ? t[k] : m[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function mergeStale(base: Workspace, mine: Workspace, theirs: Workspace): Workspace {
  const B = base as unknown as Rec, M = mine as unknown as Rec, T = theirs as unknown as Rec;
  const out: Rec = {};
  for (const k of new Set([...Object.keys(M), ...Object.keys(T)])) {
    const bv = B[k], mv = M[k], tv = T[k];
    if (same(mv, tv)) out[k] = tv;
    // V309: Prüflisten-Merker vereinigen – was ein Fenster angelegt hat, gilt überall als angelegt
    else if (k === 'pruef') out[k] = unionPruefSeen(mv as Workspace['pruef'], tv as Workspace['pruef']) ?? undefined;
    else if (k === 'sync') out[k] = unionSync(mv as Workspace['sync'], tv as Workspace['sync']);
    else if ((k === 'deskSets' || k === 'devices') && mv && tv) out[k] = mergeKeys(bv as Rec | undefined, mv as Rec, tv as Rec);
    else if (same(bv, mv)) out[k] = tv;
    else if (same(bv, tv)) out[k] = mv;
    else if (hasIds(mv) || hasIds(tv)) out[k] = mergeList(bv, hasIds(mv) ? mv : [], tv);
    else out[k] = mv;
    if (out[k] === undefined) delete out[k];
  }
  return out as unknown as Workspace;
}
