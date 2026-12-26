/**
 * A524 (F-290): Name und Kennung einer Collection überall gleich halten.
 *
 * - `joinTwins`: Zwei Geräte, die vor dem ersten Abgleich je ein Portal „ES-zen“ hatten, brachten zwei Collections dieses Namens mit. Nach der
 *   Regel aus A503 („Portale mit gleichem Namen teilen sich die Seiten“) wird daraus eine. Es bleibt immer die kleinere Kennung, damit zwei
 *   Geräte, die gleichzeitig aufräumen, dasselbe Ergebnis haben.
 * - `spreadNames`: Umbenannt wird auch in gespeicherten Layouts und auf den verpackten Desks der anderen Geräte.
 * - `carrySets`: Beim Zusammenführen folgen die eigenen Portale dem, was das andere Gerät umbenannt oder zusammengelegt hat.
 */
import { relinkPlan } from './casePlan';
import { sameUrlKey } from './bookmarks';
import { SEEN_MAX } from './portalSets';
import type { DeskSet, PanelMeta, PortalSet, Workspace } from './types';

type Desk = Pick<Workspace, 'panels' | 'deskLayouts' | 'closed' | 'setSlots'>;
/** `to`: alte Kennung → neue; `names`: alte Kennung → [alter Name, neuer Name] */
interface Links { to: ReadonlyMap<string, string>; names: ReadonlyMap<string, readonly [string, string]> }
const low = (t: string) => t.trim().toLocaleLowerCase('de');
const SET = 'set:';

/** Liste nur dann neu, wenn sich darin etwas geändert hat */
function mapSame<T>(list: T[], f: (x: T) => T): T[] {
  let hit = false;
  const out = list.map((x) => { const y = f(x); if (y !== x) hit = true; return y; });
  return hit ? out : list;
}
function linkOf(v: string | undefined, to: Links['to']): string | undefined {
  const id = v?.startsWith(SET) ? to.get(v.slice(SET.length)) : undefined;
  return id ? SET + id : v;
}
function fixPanel(p: PanelMeta, l: Links): PanelMeta {
  let q = p;
  const n = p.set ? l.names.get(p.set) : undefined;
  if (n && n[0] !== n[1]) {
    // Ab der zehnten Seite gibt es ein zweites Portal, „Jobsuche 2“
    const nr = p.name.startsWith(`${n[0]} `) ? p.name.slice(n[0].length) : '';
    if (p.name === n[0]) q = { ...q, name: n[1] };
    else if (/^ \d+$/.test(nr)) q = { ...q, name: n[1] + nr };
  }
  const id = p.set ? l.to.get(p.set) : undefined;
  if (id) q = { ...q, set: id };
  const link = linkOf(p.linkTo, l.to);
  if (link !== p.linkTo) q = { ...q, linkTo: link };
  return q;
}
function fixDesk<D extends Desk>(d: D, l: Links): D {
  const fix = (p: PanelMeta) => fixPanel(p, l);
  const out: D = { ...d }; let hit = false;
  const panels = mapSame(d.panels, fix); if (panels !== d.panels) { out.panels = panels; hit = true; }
  if (d.closed) { const c = mapSame(d.closed, (x) => { if (x.kind !== 'portal') return x; const p = fix(x.panel); return p === x.panel ? x : { ...x, panel: p }; }); if (c !== d.closed) { out.closed = c; hit = true; } }
  if (d.deskLayouts) {
    let moved = false;
    const all = Object.fromEntries(Object.entries(d.deskLayouts).map(([win, dl]) => {
      const list = dl.list && mapSame(dl.list, (x) => { if (!x.saved?.panels) return x; const ps = mapSame(x.saved.panels, fix); return ps === x.saved.panels ? x : { ...x, saved: { ...x.saved, panels: ps } }; });
      if (list === dl.list) return [win, dl]; moved = true; return [win, { ...dl, list }];
    }));
    if (moved) { out.deskLayouts = all as Workspace['deskLayouts']; hit = true; }
  }
  if (d.setSlots && Object.values(d.setSlots).some((m) => Object.keys(m).some((k) => l.to.has(k)))) {
    // Der Platz der bleibenden Collection geht vor
    out.setSlots = Object.fromEntries(Object.entries(d.setSlots).map(([w, m]) => [w, Object.fromEntries([...Object.entries(m).filter(([k]) => l.to.has(k)).map(([k, v]) => [l.to.get(k)!, v]), ...Object.entries(m).filter(([k]) => !l.to.has(k))])]));
    hit = true;
  }
  return hit ? out : d;
}
/** Alle Verweise auf Collections nachziehen: eigene Desks, gespeicherte Layouts, Desks der anderen Geräte, Cases, verknüpfte Portale */
function relink(ws: Workspace, l: Links): Workspace {
  let next = fixDesk(ws, l);
  if (ws.deskSets) {
    let moved = false;
    const sets = Object.fromEntries(Object.entries(ws.deskSets).map(([id, s]): [string, DeskSet] => { const f = fixDesk(s.f as unknown as Desk, l) as unknown as DeskSet['f']; if (f === s.f) return [id, s]; moved = true; return [id, { ...s, f }]; }));
    if (moved) next = { ...next, deskSets: sets };
  }
  if (!l.to.size) return next;
  const scenarios = mapSame(next.scenarios, (c) => (c.sets?.some((id) => l.to.has(id)) ? { ...c, sets: [...new Set(c.sets.map((id) => l.to.get(id) ?? id))], ...(c.plan ? { plan: relinkPlan(c.plan, l.to) } : {}) } : c));
  if (scenarios !== next.scenarios) next = { ...next, scenarios };
  const sets = next.portalSets && mapSame(next.portalSets, (s) => { const link = linkOf(s.linkTo, l.to); if (link === s.linkTo) return s; const { linkTo: _l, ...rest } = s; return link === SET + s.id ? rest : { ...rest, linkTo: link }; });
  return sets === next.portalSets ? next : { ...next, portalSets: sets };
}

function joinTwo(keep: PortalSet, other: PortalSet): PortalSet {
  const uniq = (l: string[]) => { const have = new Set<string>(); return l.filter((u) => { const k = sameUrlKey(u); return have.has(k) ? false : !!have.add(k); }); };
  const off = uniq([...(keep.off ?? []), ...(other.off ?? [])]); const gone = new Set(off.map(sameUrlKey));
  const seen = uniq([...(keep.seen ?? []), ...(other.seen ?? [])]).filter((u) => !gone.has(sameUrlKey(u))).slice(-SEEN_MAX);
  const { seen: _s, off: _o, tidy: _t, ...rest } = keep;
  const tint = keep.tint ?? other.tint; const linkTo = keep.linkTo ?? other.linkTo; const home = keep.home ?? other.home;
  return { ...rest, sources: [...new Set([...keep.sources, ...other.sources])], ...(tint ? { tint } : {}), ...(linkTo ? { linkTo } : {}), ...(home ? { home } : {}), ...(seen.length ? { seen } : {}), ...(off.length ? { off } : {}), ...(keep.tidy && other.tidy ? { tidy: true as const } : {}) };
}
/** Collections mit gleichem Namen zu einer zusammenlegen; ohne Doppelte kommt derselbe Stand zurück */
export function joinTwins(ws: Workspace): Workspace {
  const list = ws.portalSets; if (!list || list.length < 2) return ws;
  const by = new Map<string, PortalSet[]>();
  for (const s of list) by.set(low(s.name), [...(by.get(low(s.name)) ?? []), s]);
  if (by.size === list.length) return ws;
  const to = new Map<string, string>(); const names = new Map<string, readonly [string, string]>(); const made = new Map<string, PortalSet>();
  for (const twins of by.values()) {
    if (twins.length < 2) continue;
    const [keep, ...rest] = [...twins].sort((a, b) => (a.id < b.id ? -1 : 1)) as [PortalSet, ...PortalSet[]];
    made.set(keep.id, rest.reduce(joinTwo, keep));
    for (const r of rest) { to.set(r.id, keep.id); names.set(r.id, [r.name, keep.name]); }
  }
  return relink({ ...ws, portalSets: list.filter((s) => !to.has(s.id)).map((s) => made.get(s.id) ?? s) }, { to, names });
}

/** Nach einer Bedienung: neue Namen auch in Layouts und auf die Desks der anderen Geräte schreiben */
export function spreadNames(prev: Workspace, next: Workspace): Workspace {
  if (prev.portalSets === next.portalSets || !next.portalSets) return next;
  const was = new Map((prev.portalSets ?? []).map((s) => [s.id, s.name])); const names = new Map<string, readonly [string, string]>();
  for (const s of next.portalSets) { const old = was.get(s.id); if (old !== undefined && old !== s.name) names.set(s.id, [old, s.name]); }
  return names.size ? relink(next, { to: new Map(), names }) : next;
}

/** Nach dem Zusammenführen: Was dort umbenannt oder zusammengelegt wurde, gilt auch für die Portale von hier */
export function carrySets(here: Workspace, merged: Workspace): Workspace {
  if (!here.portalSets?.length || !merged.portalSets) return merged;
  const now = new Map(merged.portalSets.map((s) => [s.id, s])); const byName = new Map(merged.portalSets.map((s) => [low(s.name), s]));
  const to = new Map<string, string>(); const names = new Map<string, readonly [string, string]>();
  for (const s of here.portalSets) {
    const same = now.get(s.id); const twin = same ? undefined : byName.get(low(s.name));
    if (twin) to.set(s.id, twin.id);
    const n = (same ?? twin)?.name; if (n !== undefined && n !== s.name) names.set(s.id, [s.name, n]);
  }
  return to.size || names.size ? relink(merged, { to, names }) : merged;
}
