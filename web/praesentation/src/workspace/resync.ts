/**
 * F-230 Option D (V222, Doc „Abgleich mit MS Project, iTaskX und Trello“, AB1–AB12): Wiedereinlesen einer Datei in ein
 * vorhandenes Projekt – mit Vorschau statt immer neuem Projekt.
 *
 * Kennungen (in dieser Reihenfolge): E-Sources-Id (Trello `eSources.id`, CSV „E-Sources-Id“, GUID aus der Id), GUID und
 * UID aus MS Project/iTaskX, Trello-Karten-Id; sonst gleicher Name (mit Hinweis).
 *
 * Drei-Wege-Vergleich je Feld: Datei – gesendeter Stand beim letzten Export (`foreign.sent`, AB7) – E-Sources. Alle drei
 * Seiten laufen durch dieselbe „Linse“ (Export → Import), damit Rundungen und Vorgaben keine Scheinänderungen erzeugen.
 * Nur die Datei geändert → übernehmen; nur E-Sources → behalten; beide → Konflikt, vorgewählt E-Sources (AB5).
 * In der Datei Gelöschtes wird nie gelöscht, nur „ins Archiv“ angeboten (AB6).
 */
import type { Note, Project, SentFacts, SyncKind, Workspace } from './types';
import { exportMspdiStamped, guidOf, importMspdi, mspdiNameClashes } from './mspdi';
import { exportTrello, importTrello, trelloNameClashes } from './trello';
import { csvNameClashes, exportCsv, importCsv } from './tableFiles';
import { notesOf, titleOf } from './notes';
import { personById } from './persons';
import { projectById } from './projects';

const fold = (s: string) => s.trim().toLocaleLowerCase('de');
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Felder, die das Format wirklich trägt – nur diese werden verglichen. */
export const SYNC_FIELDS: Record<SyncKind, readonly (keyof SentFacts)[]> = {
  mspdi: ['name', 'text', 'dur', 'ms', 'nb', 'due', 'pc', 'work', 'cost', 'preds', 'people'],
  trello: ['name', 'text', 'nb', 'due', 'done', 'people'],
  csv: ['name', 'text', 'dur', 'ms', 'due', 'pc', 'work', 'cost', 'preds', 'people'],
};

/** Woran E-Sources das Format einer Datei erkennt. */
export function syncKindOf(name: string, text: string): SyncKind | null {
  const t = text.trimStart().replace(/^﻿/, '');
  if (t.startsWith('{')) return 'trello';
  if (t.startsWith('<')) return 'mspdi';
  if (/\.(csv|tsv|txt)$/i.test(name) || t.includes(';') || t.includes(',')) return 'csv';
  return null;
}

// ---------------------------------------------------------------- Werte und Kennungen

const tasksIn = (ws: Workspace, pid: string): Note[] => notesOf(ws).filter((n) => n.project === pid && n.state !== 'archived');

function factsOf(ws: Workspace, n: Note, kind: SyncKind, mapId: (id: string) => string): SentFacts {
  const people = (n.use?.length ? n.use.map((u) => u.person) : n.assignee ? [n.assignee] : [])
    .map((id) => fold(personById(ws, id)?.name ?? id))
    .sort()
    .join(', ');
  const work = n.use?.length ? Math.round(n.use.reduce((s, u) => s + (u.hours ?? 0), 0) * 100) / 100 || undefined : n.effort?.plan;
  const all: SentFacts = {
    name: n.title,
    text: (n.text ?? '').trim(),
    ...(n.milestone ? {} : n.duration !== undefined ? { dur: n.duration } : {}),
    ms: !!n.milestone,
    ...(n.notBefore ? { nb: n.notBefore } : {}),
    ...(n.due ? { due: n.due } : {}),
    pc: n.wp?.progress ?? (n.state === 'done' ? 100 : 0),
    done: n.state === 'done',
    ...(work !== undefined ? { work } : {}),
    ...(n.cost?.plan !== undefined ? { cost: n.cost.plan } : {}),
    preds: (n.after ?? [])
      .map((l) => `${mapId(l.id)}:${l.rel}:${l.lag ?? 0}`)
      .sort()
      .join(' '),
    people,
  };
  const out: SentFacts = {};
  for (const f of SYNC_FIELDS[kind]) if (all[f] !== undefined) (out as Record<string, unknown>)[f] = all[f];
  return out;
}

const guidIn = (n: Note): string | undefined => {
  const g = n.foreign?.mspdi?.find((e) => e.n === 'GUID');
  return g ? /^<[^>]+>([^<]*)</.exec(g.x)?.[1]?.trim().toUpperCase() || undefined : undefined;
};

/** Kennungen einer Notiz; `own` = Notiz in E-Sources (ihre Id ist selbst eine Kennung). */
function keysOf(n: Note, own: boolean): string[] {
  const f = n.foreign;
  const k: string[] = [];
  if (own) k.push(`e:${n.id}`);
  if (f?.esid) k.push(`e:${f.esid}`);
  const g = guidIn(n) ?? (own ? guidOf(n.id) : undefined);
  if (g) k.push(`g:${g}`);
  const tid = (f?.trello as { id?: unknown } | undefined)?.id;
  if (typeof tid === 'string') k.push(`t:${tid}`);
  if (f?.ms?.uid) k.push(`u:${f.ms.uid}`);
  return k;
}

/** Datei als eigenes Projekt einlesen (Personen mit gleichem Namen zusammengeführt). */
function readFile(ws: Workspace, kind: SyncKind, text: string, now: number): { ws: Workspace; pid: string } | { error: string } {
  if (kind === 'mspdi') {
    const r = importMspdi(ws, text, { merge: mspdiNameClashes(ws, text), name: 'Abgleich', now });
    return r.ok ? { ws: r.ws, pid: r.project } : { error: r.error };
  }
  if (kind === 'trello') {
    const r = importTrello(ws, text, { merge: trelloNameClashes(ws, text), name: 'Abgleich', now });
    return r.ok ? { ws: r.ws, pid: r.project } : { error: r.error };
  }
  const r = importCsv(ws, text, { merge: csvNameClashes(ws, text), name: 'Abgleich', now });
  return r.ok ? { ws: r.ws, pid: r.project } : { error: r.error };
}

/** Projekt so, wie die Datei es tragen würde: Export → Import, zurück auf die Ids in E-Sources. */
function lens(ws: Workspace, pid: string, kind: SyncKind, now: number, text?: string, uids?: Map<string, number>): Map<string, SentFacts> {
  let file = text;
  let byUid = uids ? new Map([...uids].map(([id, u]) => [u, id])) : undefined;
  if (file === undefined) {
    if (kind === 'mspdi') {
      const e = exportMspdiStamped(ws, pid);
      file = e.xml;
      byUid = new Map([...e.stamps.tasks].map(([id, u]) => [u, id]));
    } else file = kind === 'trello' ? exportTrello(ws, pid) : exportCsv(ws, pid);
  }
  const out = new Map<string, SentFacts>();
  const r = readFile(ws, kind, file, now);
  if ('error' in r) return out;
  // zurück auf die Ids in E-Sources: vergebene UIDs, sonst dieselben Kennungen wie beim Abgleich
  const byKey = new Map<string, string>();
  for (const n of tasksIn(ws, pid)) for (const k of keysOf(n, true)) if (!byKey.has(k)) byKey.set(k, n.id);
  const back = new Map<string, string>();
  const used = new Set<string>();
  for (const n of tasksIn(r.ws, r.pid)) {
    const id = byUid?.get(n.foreign?.ms?.uid ?? -1) ?? keysOf(n, false).map((k) => byKey.get(k)).find((x) => x && !used.has(x));
    if (id) {
      back.set(n.id, id);
      used.add(id);
    }
  }
  for (const n of tasksIn(r.ws, r.pid)) {
    const id = back.get(n.id);
    if (id) out.set(id, factsOf(r.ws, n, kind, (x) => back.get(x) ?? `?${x}`));
  }
  return out;
}

// ---------------------------------------------------------------- Export merken (AB7)

/**
 * Nach dem Export: UIDs (MS Project) und den gesendeten Stand je Vorgang am Arbeitsstand merken.
 * `uids` aus `exportMspdiStamped` (nur MSPDI).
 */
export function markExported(
  ws: Workspace,
  pid: string,
  kind: SyncKind,
  text: string,
  stamps?: { tasks: Map<string, number>; persons: Map<string, number>; asg: Map<string, number> },
  now = Date.now(),
): Workspace {
  if (!projectById(ws, pid)) return ws;
  const facts = lens(ws, pid, kind, now, text, stamps?.tasks);
  const asgOf = new Map<string, Record<string, number>>();
  for (const [k, u] of stamps?.asg ?? []) {
    const [nid, person] = k.split('\u0000');
    asgOf.set(nid, { ...asgOf.get(nid), [person]: u });
  }
  return {
    ...ws,
    notes: (ws.notes ?? []).map((n) => {
      const f = facts.get(n.id);
      const uid = stamps?.tasks.get(n.id);
      if (!f && uid === undefined) return n;
      const ms = uid !== undefined ? { ...n.foreign?.ms, uid, ...(asgOf.has(n.id) ? { asg: asgOf.get(n.id) } : {}) } : n.foreign?.ms;
      return { ...n, foreign: { ...n.foreign, ...(ms ? { ms } : {}), ...(f ? { sent: { ...n.foreign?.sent, [kind]: f } } : {}) } };
    }),
    persons: stamps?.persons.size
      ? (ws.persons ?? []).map((p) => (stamps.persons.has(p.id) ? { ...p, foreign: { ...p.foreign, ms: { ...p.foreign?.ms, uid: stamps.persons.get(p.id)! } } } : p))
      : ws.persons,
  };
}

/** Nach einem Import als neues Projekt: der Stand der Datei ist der gemeinsame (sonst wäre beim Wiedereinlesen alles Konflikt). */
export function markImported(ws: Workspace, pid: string, kind: SyncKind, text: string, now = Date.now()): Workspace {
  return markExported(ws, pid, kind, text, undefined, now);
}

// ---------------------------------------------------------------- Vorschau (AB4)

export type SyncItemKind = 'new' | 'changed' | 'conflict' | 'gone';
export interface SyncField {
  f: keyof SentFacts;
  file: unknown;
  mine: unknown;
  /** beide Seiten geändert (oder kein gesendeter Stand) */
  conflict: boolean;
}
export interface SyncItem {
  /** `c:<Id in E-Sources>` bzw. `n:<Id der neuen Notiz>` */
  key: string;
  kind: SyncItemKind;
  title: string;
  /** Notiz in E-Sources */
  note?: string;
  /** Notiz aus der Datei (im Zwischenstand `scratch`) */
  inc?: string;
  /** nur über den gleichen Namen gefunden */
  byName?: boolean;
  fields: SyncField[];
  /** vorgewählt */
  pick: boolean;
}
export interface SyncPlan {
  ok: true;
  kind: SyncKind;
  pid: string;
  /** Arbeitsstand mit der Datei als eigenem Projekt – nur für `applyResync` */
  scratch: Workspace;
  scratchPid: string;
  items: SyncItem[];
  /** unverändert gefunden */
  same: number;
  /** nur in E-Sources geändert (bleibt) */
  mineOnly: number;
  /** Zuordnung Datei-Notiz → E-Sources-Notiz */
  map: Record<string, string>;
}
export type SyncResult = SyncPlan | { ok: false; error: string };

/** Stammt die Datei von diesem Projekt (mindestens ein Vorgang über eine Kennung gefunden)? – für die Vorwahl (AB3). */
export function fromProject(ws: Workspace, pid: string, kind: SyncKind, text: string, now = Date.now()): boolean {
  const r = readFile(ws, kind, text, now);
  if ('error' in r) return false;
  const mine = new Set(tasksIn(ws, pid).flatMap((n) => keysOf(n, true)));
  return tasksIn(r.ws, r.pid).some((n) => keysOf(n, false).some((k) => mine.has(k)));
}

export function planResync(ws: Workspace, pid: string, kind: SyncKind, text: string, now = Date.now()): SyncResult {
  if (!projectById(ws, pid)) return { ok: false, error: 'project' };
  const r = readFile(ws, kind, text, now);
  if ('error' in r) return { ok: false, error: r.error };
  const cur = tasksIn(ws, pid);
  const inc = tasksIn(r.ws, r.pid);

  // Zuordnung über Kennungen; eine GUID auf beiden Seiten, die nicht passt, schließt die UID aus
  const byKey = new Map<string, Note>();
  for (const n of cur) for (const k of keysOf(n, true)) if (!byKey.has(k)) byKey.set(k, n);
  const map = new Map<string, string>();
  const taken = new Set<string>();
  const byName = new Set<string>();
  for (const n of inc) {
    const ks = keysOf(n, false);
    const g = ks.find((k) => k.startsWith('g:'));
    for (const k of ks) {
      const c = byKey.get(k);
      if (!c || taken.has(c.id)) continue;
      if (k.startsWith('u:') && g && !keysOf(c, true).includes(g) && guidIn(c)) continue;
      map.set(n.id, c.id);
      taken.add(c.id);
      break;
    }
  }
  // sonst gleicher Name, wenn er auf beiden Seiten nur einmal vorkommt
  const tn = (n: Note) => fold(titleOf(n));
  const count = (list: Note[]) => list.reduce((m, n) => m.set(tn(n), (m.get(tn(n)) ?? 0) + 1), new Map<string, number>());
  const cCount = count(cur);
  const iCount = count(inc);
  for (const n of inc) {
    if (map.has(n.id) || iCount.get(tn(n)) !== 1 || cCount.get(tn(n)) !== 1) continue;
    const c = cur.find((x) => tn(x) === tn(n))!;
    if (taken.has(c.id)) continue;
    map.set(n.id, c.id);
    taken.add(c.id);
    byName.add(n.id);
  }

  const mineF = lens(ws, pid, kind, now);
  const items: SyncItem[] = [];
  let same0 = 0;
  let mineOnly = 0;
  for (const n of inc) {
    const cid = map.get(n.id);
    if (!cid) {
      items.push({ key: `n:${n.id}`, kind: 'new', title: titleOf(n), inc: n.id, fields: [], pick: true });
      continue;
    }
    const c = cur.find((x) => x.id === cid)!;
    const file = factsOf(r.ws, n, kind, (x) => map.get(x) ?? `?${x}`);
    const mine = mineF.get(cid) ?? factsOf(ws, c, kind, (x) => x);
    const base = c.foreign?.sent?.[kind];
    const fields: SyncField[] = [];
    let mineChanged = false;
    for (const f of SYNC_FIELDS[kind]) {
      if (same(file[f], mine[f])) continue;
      if (base && same(file[f], base[f])) {
        mineChanged = true;
        continue;
      }
      fields.push({ f, file: file[f], mine: mine[f], conflict: !base || !same(mine[f], base[f]) });
    }
    if (!fields.length) {
      if (mineChanged) mineOnly++;
      else same0++;
      continue;
    }
    const conflict = fields.some((x) => x.conflict);
    items.push({ key: `c:${cid}`, kind: conflict ? 'conflict' : 'changed', title: titleOf(c), note: cid, inc: n.id, ...(byName.has(n.id) ? { byName: true } : {}), fields, pick: true });
  }
  // in der Datei nicht mehr da – nur, was schon einmal mit diesem Format gereist ist
  const travelled = (n: Note) =>
    !!n.foreign?.sent?.[kind] || (kind === 'mspdi' ? !!n.foreign?.ms?.uid : kind === 'trello' ? !!(n.foreign?.trello as { id?: unknown } | undefined)?.id : !!n.foreign?.esid);
  for (const c of cur) if (!taken.has(c.id) && travelled(c)) items.push({ key: `c:${c.id}`, kind: 'gone', title: titleOf(c), note: c.id, fields: [], pick: false });

  const rank: Record<SyncItemKind, number> = { conflict: 0, changed: 1, new: 2, gone: 3 };
  items.sort((a, b) => rank[a.kind] - rank[b.kind]);
  return { ok: true, kind, pid, scratch: r.ws, scratchPid: r.pid, items, same: same0, mineOnly, map: Object.fromEntries(map) };
}

// ---------------------------------------------------------------- Übernehmen (AB5, AB6, AB8, AB9)

export interface SyncChoice {
  /** Zeile übernehmen (fehlt = Vorwahl) */
  pick?: Record<string, boolean>;
  /** Konflikt je `<key>|<Feld>`: 'file' übernimmt die Datei (fehlt = E-Sources behalten) */
  side?: Record<string, 'file' | 'mine'>;
  /** AB10: Eintrag im Verlauf der geänderten Vorgänge, z. B. „Abgleich mit MS Project (Plan.xml)“ */
  detail?: string;
}
export interface SyncApplied {
  ws: Workspace;
  changed: number;
  added: number;
  archived: number;
  conflicts: number;
}

/** Werte eines Feldes von der Datei-Notiz `src` auf `dst` übertragen. */
function takeField(dst: Note, src: Note, f: keyof SentFacts, mapId: (id: string) => string): Note {
  const o: Note = { ...dst };
  const set = <K extends keyof Note>(k: K, v: Note[K] | undefined) => {
    if (v === undefined) delete o[k];
    else o[k] = v;
  };
  switch (f) {
    case 'name':
      o.title = src.title;
      break;
    case 'text':
      o.text = src.text ?? '';
      break;
    case 'dur':
      set('duration', src.duration);
      break;
    case 'ms':
      set('milestone', src.milestone);
      if (src.milestone) delete o.duration;
      break;
    case 'nb':
      set('notBefore', src.notBefore);
      set('manual', src.manual);
      break;
    case 'due':
      set('due', src.due);
      set('dueTime', src.dueTime);
      break;
    case 'pc':
    case 'done':
      if (src.wp?.progress !== undefined || dst.wp) set('wp', { ...dst.wp, progress: src.wp?.progress ?? 0 });
      if (src.state === 'done' || dst.state === 'done' || f === 'done' || (src.wp?.progress ?? 0) > 0) set('state', src.state);
      break;
    case 'work':
      if (src.use?.length) set('use', src.use);
      else set('effort', src.effort?.plan !== undefined ? { ...dst.effort, plan: src.effort.plan } : dst.effort?.actual !== undefined ? { actual: dst.effort.actual } : undefined);
      break;
    case 'cost':
      set('cost', src.cost?.plan !== undefined ? { ...dst.cost, plan: src.cost.plan } : dst.cost?.actual !== undefined ? { actual: dst.cost.actual } : undefined);
      break;
    case 'preds':
      set('after', src.after?.length ? src.after.map((l) => ({ ...l, id: mapId(l.id) })) : undefined);
      break;
    case 'people':
      set('use', src.use);
      set('assignee', src.assignee);
      break;
  }
  return o;
}

export function applyResync(plan: SyncPlan, choice: SyncChoice = {}, before: Workspace, now = Date.now()): SyncApplied {
  let ws = plan.scratch;
  const notes = new Map((ws.notes ?? []).map((n) => [n.id, n]));
  const picked = (it: SyncItem) => choice.pick?.[it.key] ?? it.pick;
  const log = (n: Note, what: 'edited' | 'state'): Note => (choice.detail ? { ...n, trail: [...(n.trail ?? []), { at: now, what, detail: choice.detail }] } : n);
  // Datei-Id → E-Sources-Id; neue Notizen behalten ihre Id
  const map = new Map(Object.entries(plan.map));
  const mapId = (id: string) => map.get(id) ?? id;
  let changed = 0;
  let added = 0;
  let archived = 0;
  let conflicts = 0;
  const addNew = new Set(plan.items.filter((it) => it.kind === 'new' && picked(it)).map((it) => it.inc!));
  const order: Record<string, string[]> = { ...(projectById(ws, plan.pid)?.order ?? {}) };

  for (const it of plan.items) {
    if (!picked(it)) continue;
    if (it.kind === 'gone') {
      const n = notes.get(it.note!);
      if (n) notes.set(n.id, log({ ...n, state: 'archived', changed: now }, 'state'));
      archived++;
      continue;
    }
    if (it.kind === 'new') {
      const n = notes.get(it.inc!)!;
      const parent = n.parent ? (map.get(n.parent) ?? (addNew.has(n.parent) ? n.parent : undefined)) : undefined;
      const moved: Note = { ...n, project: plan.pid, changed: now };
      if (parent) moved.parent = parent;
      else delete moved.parent;
      if (n.after?.length) moved.after = n.after.map((l) => ({ ...l, id: mapId(l.id) })).filter((l) => map.has(l.id) || addNew.has(l.id) || [...map.values()].includes(l.id));
      notes.set(n.id, log(moved, 'edited'));
      (order[parent ?? ''] ??= []).push(n.id);
      added++;
      continue;
    }
    const src = notes.get(it.inc!)!;
    let dst = notes.get(it.note!)!;
    for (const fl of it.fields) {
      const take = fl.conflict ? choice.side?.[`${it.key}|${fl.f}`] === 'file' : true;
      if (fl.conflict) conflicts++;
      if (take) dst = takeField(dst, src, fl.f, mapId);
    }
    notes.set(dst.id, log({ ...dst, changed: now }, 'edited'));
    changed++;
  }
  // AB8: Unbekanntes und Kennungen kommen aus der neuen Datei; neuer gemeinsamer Stand = Datei
  for (const [incId, cid] of map) {
    const src = notes.get(incId);
    const dst = notes.get(cid);
    if (!src || !dst) continue;
    const { sent: _s, esid: _e, ...fromFile } = src.foreign ?? {};
    const fileFacts = factsOf(ws, src, plan.kind, mapId);
    notes.set(cid, { ...dst, foreign: { ...dst.foreign, ...fromFile, ms: { ...dst.foreign?.ms, ...fromFile.ms }, sent: { ...dst.foreign?.sent, [plan.kind]: fileFacts } } });
  }
  // Zwischenprojekt und alles, was nur dazu gehört, wieder weg
  const keepIds = new Set([...notes.values()].filter((n) => n.project !== plan.scratchPid).map((n) => n.id));
  const finalNotes = [...notes.values()].filter((n) => keepIds.has(n.id));
  const used = new Set(finalNotes.flatMap((n) => [...(n.use ?? []).map((u) => u.person), ...(n.assignee ? [n.assignee] : [])]));
  const had = new Set((before.persons ?? []).map((p) => p.id));
  ws = {
    ...ws,
    notes: finalNotes,
    persons: (ws.persons ?? []).filter((p) => had.has(p.id) || used.has(p.id)),
    projects: (ws.projects ?? []).filter((p) => p.id !== plan.scratchPid).map((p): Project => (p.id === plan.pid ? { ...p, order } : p)),
    ...(ws.noteViews ? { noteViews: ws.noteViews.filter((v) => (v as { owner?: string }).owner !== plan.scratchPid) } : {}),
  };
  return { ws, changed, added, archived, conflicts };
}
