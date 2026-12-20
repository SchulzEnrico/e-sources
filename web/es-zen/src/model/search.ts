/**
 * A411 (F-282, Doc A409b W7 „Globale Suche“, nach Vorschlag A – Enrico 08:25 „vergiss … nicht“; Spalte „Antwort Enrico“ leer):
 * Eine Suche über alles, was du selbst eingetragen hast – Lupe im Kopf neben dem Fragezeichen. Ein Treffer öffnet die Stelle.
 * - Kacheln (Essen, Trinken, Bewegung, Befinden; Gewohnheiten nur mit deren Einwilligung)
 * - Was mir guttut (ohne Mittel)
 * - Einträge mit Notiz, Kurznotizen der Tage, Gewohnheiten (Einwilligung)
 * - Workbooks nur, wenn sie nicht mit PIN gesperrt sind (`locked`); Seiten aus „Wenn es zu viel wird“ (`from: 'halt'`) immer
 * - Mittel (Plan und eigene Kacheln, mit Indikation, Wirkung, „Hilft auch bei“, Erfahrungen) und Einnahmen nur mit Medikamenten-Einwilligung
 * Schutzregeln A362/A380/A381: ES-zen sagt nie, dass etwas hilft; ein Treffer zeigt nie Menge oder Uhrzeit eines Mittels und nie „nimm“.
 * Mittel und Einnahmen, die abhängig machen können (`RISKY`), stehen immer ganz zuletzt, getrennt und mit `RISKY_NOTE`.
 * Reine Logik, kein Browser.
 */
import { fold } from './alias';
import * as D from './data';
import { CATS } from './units';
import { type Page, bookOf } from './books';
import * as G from './good';
import * as H from './habits';
import * as M from './meds';
import { INFO_KEYS, listsOf } from './medInfo';

export type Target =
  | { k: 'tile'; id: string }
  | { k: 'habitTile'; id: string }
  | { k: 'medTile'; id: string }
  | { k: 'plan'; id: string }
  | { k: 'entry'; id: string; day: string }
  | { k: 'once'; id: string; day: string }
  | { k: 'habit'; id: string; day: string }
  | { k: 'note'; day: string }
  | { k: 'good'; id: string }
  | { k: 'page'; id: string };
export type FindGroup = 'kacheln' | 'gut' | 'eintraege' | 'workbooks' | 'mittel' | 'risky';
export const GROUP_NAME: Record<FindGroup, string> = {
  kacheln: 'Kacheln', gut: 'Was mir guttut', eintraege: 'Einträge und Notizen', workbooks: 'Workbooks', mittel: 'Mittel', risky: 'Mittel, die abhängig machen können',
};
export const FIND_ORDER: FindGroup[] = ['kacheln', 'gut', 'eintraege', 'workbooks', 'mittel', 'risky'];
export interface Found { key: string; group: FindGroup; title: string; sub: string; to: Target; /** Sortierung innerhalb der Gruppe: neuer zuerst */ at: string }
export const FIND_MIN = 2;
/** je Gruppe höchstens so viele, der Rest wird nur gezählt */
export const FIND_MAX = 25;

const words = (q: string): string[] => fold(q).split(' ').filter(Boolean);
const hit = (w: string[], ...parts: (string | undefined | null)[]): boolean => { const h = fold(parts.filter(Boolean).join(' ')); return w.every((x) => h.includes(x)); };
const flat = (v: unknown): string => (Array.isArray(v) ? v.join(' ') : typeof v === 'string' || typeof v === 'number' ? String(v) : '');
const riskyGroup = (g?: string) => !!g && G.RISKY.includes(g);

/** Text eines Mittels für die Suche: Name, Stärke, Hersteller, Indikation, Wirkung, „Hilft auch bei“ (auch Früheres), Erfahrungen – nie Menge oder Uhrzeit */
function medHay(p: D.Profile, m: { id: string; name: string; strength?: string; herst?: string } & Parameters<typeof listsOf>[0]): string {
  const l = listsOf(m);
  return [m.name, m.strength, m.herst, ...INFO_KEYS.flatMap((k) => l[k].map((i) => i.text)), ...(m.tags ?? []), ...G.expsOf(p, m.id).map((e) => e.text)].filter(Boolean).join(' ');
}
const medSub = (group: string | undefined, ind: string): string => [M.MED_GROUPS.find((g) => g.id === group)?.name, ind && `Indikation: ${ind}`].filter(Boolean).join(' · ');
const nowInd = (x: Parameters<typeof listsOf>[0]): string => listsOf(x).ind.filter((i) => !i.to).map((i) => i.text).join(', ');

export interface FindOpts { today: string; /** Workbooks mit PIN gesperrt */ locked: boolean }

export function findAll(p: D.Profile, q: string, o: FindOpts): Found[] {
  const w = words(q); if (fold(q).replace(/ /g, '').length < FIND_MIN) return [];
  const out: Found[] = []; const day = (d: string) => D.dayName(d, o.today, false);
  // Kacheln
  for (const t of p.tiles) if (hit(w, t.name)) out.push({ key: `t:${t.id}`, group: 'kacheln', title: t.name, sub: `Kachel · ${CATS.find((c) => c.id === t.cat)?.name ?? ''}`, to: { k: 'tile', id: t.id }, at: '' });
  if (H.agreed(p)) for (const t of H.tilesOf(p)) if (!H.groupOf(t.group).med && hit(w, t.name)) out.push({ key: `h:${t.id}`, group: 'kacheln', title: t.name, sub: `Kachel · Gewohnheiten · ${H.groupOf(t.group).name}`, to: { k: 'habitTile', id: t.id }, at: '' });
  // Was mir guttut (ohne Mittel)
  for (const g of G.goodsOf(p)) if (hit(w, g.name, G.kindName(g.kind), ...(g.tags ?? []), ...G.expsOf(p, g.id).map((e) => e.text))) out.push({ key: `g:${g.id}`, group: 'gut', title: g.name, sub: [G.kindName(g.kind), (g.tags ?? []).join(', ')].filter(Boolean).join(' · '), to: { k: 'good', id: g.id }, at: G.expsOf(p, g.id)[0]?.day ?? '' });
  // Einträge und Notizen
  for (const e of p.entries) if (hit(w, e.name, e.note, e.how)) out.push({ key: `e:${e.id}`, group: 'eintraege', title: e.name, sub: [day(e.day), CATS.find((c) => c.id === e.cat)?.name, e.note].filter(Boolean).join(' · '), to: { k: 'entry', id: e.id, day: e.day }, at: `${e.day} ${e.time}` });
  for (const [d, n] of Object.entries(p.notes ?? {})) if (n && hit(w, n)) out.push({ key: `n:${d}`, group: 'eintraege', title: `Kurznotiz ${day(d)}`, sub: n.length > 90 ? `${n.slice(0, 90)} …` : n, to: { k: 'note', day: d }, at: `${d} 99` });
  if (H.agreed(p)) for (const h of p.habits ?? []) {
    if (!hit(w, h.name, h.note)) continue;
    const r = riskyGroup(h.group); const g = H.groupOf(h.group);
    // Mittel aus der Zeit vor dem Umzug: nie Menge oder Uhrzeit
    out.push({ key: `hb:${h.id}`, group: r ? 'risky' : 'eintraege', title: [h.name, h.str].filter(Boolean).join(' '), sub: [day(h.day), g.name, g.med ? '' : h.note].filter(Boolean).join(' · '), to: { k: 'habit', id: h.id, day: h.day }, at: `${h.day} ${h.time}` });
  }
  if (M.medsOk(p)) {
    for (const x of M.onceOf(p)) if (hit(w, x.name, x.str, x.note)) out.push({ key: `o:${x.id}`, group: riskyGroup(x.group) ? 'risky' : 'eintraege', title: [x.name, x.str].filter(Boolean).join(' ') || (M.MED_GROUPS.find((g) => g.id === x.group)?.name ?? ''), sub: [day(x.day), M.MED_GROUPS.find((g) => g.id === x.group)?.name].filter(Boolean).join(' · '), to: { k: 'once', id: x.id, day: x.day }, at: `${x.day} ${x.time}` });
    for (const m of M.medsOf(p)) if (hit(w, medHay(p, m))) out.push({ key: `m:${m.id}`, group: riskyGroup(m.group) ? 'risky' : 'mittel', title: [m.name, m.strength].filter(Boolean).join(' '), sub: medSub(m.group, nowInd(m)) || 'Medikamenten-Plan', to: { k: 'plan', id: m.id }, at: G.expsOf(p, m.id)[0]?.day ?? '' });
    for (const t of M.tilesOfMeds(p)) if (hit(w, medHay(p, { ...t, strength: t.str }))) out.push({ key: `mt:${t.id}`, group: riskyGroup(t.group) ? 'risky' : 'mittel', title: [t.name, t.str].filter(Boolean).join(' '), sub: medSub(t.group, nowInd(t)), to: { k: 'medTile', id: t.id }, at: G.expsOf(p, t.id)[0]?.day ?? '' });
  }
  // Workbooks – gesperrt nur „Wenn es zu viel wird“
  for (const pg of p.pages) {
    const b = bookOf(p, pg.book); if (!b || (o.locked && b.from !== 'halt')) continue;
    const text = Object.values(pg.values).map(flat).join(' ');
    if (!hit(w, b.name, text)) continue;
    const at = fold(text).indexOf(w[0] ?? ''); const raw = Object.values(pg.values).map(flat).filter(Boolean).join(' · ');
    out.push({ key: `p:${pg.id}`, group: 'workbooks', title: b.name, sub: [pg.undated ? 'ohne Datum' : day(pg.day), snippet(raw, w[0] ?? '', at)].filter(Boolean).join(' · '), to: { k: 'page', id: pg.id }, at: pg.undated ? '' : `${pg.day} ${pg.time}` });
  }
  // Mittel innerhalb der Gruppe in fester Reihenfolge (NOT_MIXED vor Medikamenten), sonst neuer zuerst
  const rank = (f: Found) => (f.group === 'mittel' ? (f.sub.match(/Nahrungsergänzung|Homöopathisch|Pflanzliches/) ? 0 : 1) : 0);
  return out.sort((a, b) => FIND_ORDER.indexOf(a.group) - FIND_ORDER.indexOf(b.group) || rank(a) - rank(b) || b.at.localeCompare(a.at) || a.title.localeCompare(b.title, 'de'));
}

/** Ein kurzer Ausschnitt um die Fundstelle */
function snippet(text: string, word: string, _at: number): string {
  if (!word) return text.slice(0, 80);
  const f = fold(text); const i = f.indexOf(word);
  if (i < 0) return text.slice(0, 80);
  const from = Math.max(0, i - 30); const s = text.slice(from, from + 90);
  return `${from > 0 ? '… ' : ''}${s}${from + 90 < text.length ? ' …' : ''}`;
}

/** Gruppiert, je Gruppe höchstens `FIND_MAX`, dazu die Zahl der übrigen */
export function grouped(l: Found[]): { group: FindGroup; items: Found[]; more: number }[] {
  return FIND_ORDER.flatMap((g) => { const all = l.filter((x) => x.group === g); return all.length ? [{ group: g, items: all.slice(0, FIND_MAX), more: Math.max(0, all.length - FIND_MAX) }] : []; });
}
export type { Page };
export const FIND_HINT_EMPTY = 'Sucht in Kacheln, Einträgen und Notizen, „Was mir guttut“, Workbooks und Mitteln. Hier steht nur, was du selbst eingetragen hast. ES-zen sagt nie, dass etwas hilft.';
