/**
 * A425 (F-282, Doc A424b O1–O12, Enrico 20.12. 18:12 „Wir bauen das nach deinem Vorschlag. Mach das intuitiv, übersichtlich und leicht
 * zu handhaben … wie ein Reiter irgendwo an der Seite“): „Oft genutzt“ – Kacheln aus allen Bereichen an einer Stelle.
 * Oben die angehefteten in eigener Reihenfolge, darunter höchstens `AUTO_MAX` der häufigsten (eine gemeinsame Zählung `useCompare`,
 * dieselbe wie bei den Medikamenten, A423). Nie eine Zahl, nie eine Bewertung (O11).
 * Kennungen: `t:<Kachel>` (Essen, Trinken, Bewegung, Befinden; `t:schlaf` = Schlaf), `h:<Gewohnheits-Kachel>`, `m:<eigene
 * Medikamenten-Kachel>`, `p:<Plan-Mittel>`, `v:<Körperwert>` bzw. `v:gewicht`, `w:arbeit`.
 * Was es nicht mehr gibt (Kachel gelöscht, Einwilligung zurückgenommen), fällt beim Auflösen weg – die Stecknadel geht mit (O12).
 */
import type { Profile, Tile } from './data';
import type { Habit, HabitTile } from './habits';
import * as H from './habits';
import * as M from './meds';
import type { VitalId } from './vitals';
import { kindOf, shownKinds } from './vitals';

/** O7: automatisch höchstens 12 Plätze, angeheftete immer und zusätzlich */
export const AUTO_MAX = 12;
export const PIN_MAX = 40;
export interface OftenSet { pins?: string[]; /** O10: „Hier nicht zeigen“ – nur im Bereich „Oft genutzt“ */ hide?: string[]; changed: number }
export type OftenArea = 'essen' | 'trinken' | 'medikamente' | 'bewegung' | 'befinden' | 'koerper' | 'arbeit' | 'gewohnheit';
export const AREA_NAME: Record<OftenArea, string> = { essen: 'Essen', trinken: 'Trinken', medikamente: 'Medikamente', bewegung: 'Bewegung', befinden: 'Befinden', koerper: 'Körper', arbeit: 'Arbeit und Erholung', gewohnheit: 'Gewohnheiten' };
/** O9: Farbe des Bereichs – nur als Streifen und Punkt, nie als Bewertung */
export const AREA_COLOR: Record<OftenArea, string> = { essen: '#e39a3b', trinken: '#3b9be3', medikamente: '#66afe1', bewegung: '#4cbf6b', befinden: '#b07be0', koerper: '#e0607a', arbeit: '#8f9ab0', gewohnheit: '#c9a227' };
/** O4: Gewohnheiten, die nie von selbst erscheinen (illegale Drogen) – nur angeheftet */
export const NEVER_AUTO_HABITS: readonly string[] = ['ghb', 'droge'];

export type Use = M.UseOf;
export interface Item {
  key: string; area: OftenArea; name: string; /** Medikamente: Art (Farbe, rote Kachel) */ group?: string;
  /** O4: nur angeheftet */ never?: true; use: Use;
}

const low = (s: string | undefined): string => (s ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
/** Eine Zählung für alle Bereiche (O5) – dieselbe wie bei den Medikamenten (`M.useCounter`, `M.useCompare`) */
export const counter = M.useCounter;
export const useCompare = M.useCompare;

type P = Profile;
/** Gewohnheits-Eintrag → Kachel: gleiche Art und gleicher Name, sonst die fertige Kachel, sonst die erste Kachel der Art */
function habitTileOf(tiles: HabitTile[], h: Habit): HabitTile | undefined {
  const same = tiles.filter((t) => t.group === h.group);
  return same.find((t) => low(t.name) === low(h.name)) ?? same.find((t) => H.presetOf({ id: '', group: h.group, name: h.name })?.id === (t.from ?? t.id)) ?? same[0];
}

/** Alle Kacheln, die „Oft genutzt“ kennt – nur, was im eigenen Bereich gerade sichtbar ist (O3, O12) */
export function itemsOf(p: P, today: string): Item[] {
  const out: Item[] = [];
  const cat = (t: Tile) => t.cat as OftenArea;
  // Essen, Trinken, Bewegung, Befinden
  for (const t of p.tiles) {
    const c = counter(today); for (const e of p.entries) if (!e.sleep && e.cat === t.cat && e.name === t.name) c.add(e.day, e.time);
    out.push({ key: `t:${t.id}`, area: cat(t), name: t.name, use: c.use });
  }
  { const c = counter(today); for (const e of p.entries) if (e.sleep) c.add(e.day, e.sleep.to); out.push({ key: 't:schlaf', area: 'befinden', name: 'Schlaf', use: c.use }); }
  // Medikamente – nur mit Einwilligung; Gleichnamige zählen mit Stärke (wie A423)
  if (M.medsOk(p)) {
    const plan = M.medsOf(p).filter((m) => M.activeOn(m, today)); const own = M.tilesOfMeds(p);
    const seen = new Map<string, number>(); for (const x of [...plan, ...own]) seen.set(low(x.name), (seen.get(low(x.name)) ?? 0) + 1);
    const twin = (n: string) => (seen.get(low(n)) ?? 0) > 1;
    for (const m of plan) { const g = m.group ?? 'med'; out.push({ key: `p:${m.id}`, area: 'medikamente', name: twin(m.name) && m.strength ? M.onceTitle({ name: m.name, str: m.strength }) : m.name, group: g, ...(M.RED_GROUPS.includes(g as M.MedGroup) ? { never: true as const } : {}), use: M.useOf(p, { id: m.id, group: g, name: m.name, ...(m.strength ? { str: m.strength } : {}) }, today, twin(m.name)) }); }
    for (const x of own) out.push({ key: `m:${x.id}`, area: 'medikamente', name: twin(x.name) && x.str ? M.onceTitle(x) : x.name, group: x.group, ...(M.RED_GROUPS.includes(x.group) ? { never: true as const } : {}), use: M.useOf(p, x, today, twin(x.name)) });
  }
  // Gewohnheiten – nur mit Einwilligung, ohne Medikamenten-Arten (stehen unter Medikamente)
  if (H.agreed(p)) {
    const tiles = H.tilesOf(p).filter((t) => !M.MOVE_GROUPS.includes(t.group));
    const cs = new Map(tiles.map((t) => [t.id, counter(today)]));
    for (const h of p.habits ?? []) { const t = habitTileOf(tiles, h); if (t) cs.get(t.id)!.add(h.day, h.time); }
    for (const t of tiles) out.push({ key: `h:${t.id}`, area: 'gewohnheit', name: t.name, ...(NEVER_AUTO_HABITS.includes(t.group) ? { never: true as const } : {}), use: cs.get(t.id)!.use });
  }
  // Körper
  for (const k of shownKinds(p)) {
    const c = counter(today);
    if (k === 'gewicht') for (const w of p.base.weights) c.add(w.day); else for (const v of p.vitals ?? []) if (v.kind === k) c.add(v.day, v.time);
    out.push({ key: `v:${k}`, area: 'koerper', name: k === 'gewicht' ? 'Gewicht' : kindOf(k as VitalId).name, use: c.use });
  }
  // Arbeit und Erholung (Schlaf steht schon unter Befinden)
  { const c = counter(today); for (const w of p.work ?? []) if (!w.gone) c.add(w.day, w.from); out.push({ key: 'w:arbeit', area: 'arbeit', name: 'Arbeitszeit', use: c.use }); }
  return out;
}

export interface Often { pinned: Item[]; auto: Item[]; hidden: Item[]; rest: Item[] }
/** O1, O4, O7, O10: Angeheftete in eigener Reihenfolge, dann bis `AUTO_MAX` häufigste aus den letzten 30 Tagen */
export function oftenOf(p: P, today: string): Often {
  const all = itemsOf(p, today); const by = new Map(all.map((x) => [x.key, x]));
  const pins = p.often?.pins ?? []; const hide = new Set(p.often?.hide ?? []);
  const pinned = pins.map((k) => by.get(k)).filter((x): x is Item => !!x);
  const pinSet = new Set(pinned.map((x) => x.key));
  const auto = all.filter((x) => !pinSet.has(x.key) && !hide.has(x.key) && !x.never && !x.key.startsWith('p:') /* Plan-Mittel stehen schon im Plan oben */ && x.use.n > 0).sort((a, b) => useCompare(a.use, b.use, a.name, b.name)).slice(0, AUTO_MAX);
  const autoSet = new Set(auto.map((x) => x.key));
  return { pinned, auto, hidden: all.filter((x) => hide.has(x.key) && !pinSet.has(x.key)), rest: all.filter((x) => !pinSet.has(x.key) && !autoSet.has(x.key)) };
}
export const isPinned = (p: Pick<P, 'often'>, key: string): boolean => (p.often?.pins ?? []).includes(key);
export const isHidden = (p: Pick<P, 'often'>, key: string): boolean => (p.often?.hide ?? []).includes(key);

const set = <T extends Pick<P, 'often'>>(p: T, part: Partial<OftenSet>): T => {
  const x = { ...p.often, ...part }; const pins = x.pins?.length ? x.pins : undefined; const hide = x.hide?.length ? x.hide : undefined;
  return { ...p, often: pins || hide ? { ...(pins ? { pins } : {}), ...(hide ? { hide } : {}), changed: Date.now() } : { changed: Date.now() } };
};
/** O8: anheften (kommt ans Ende der Angehefteten); ein ausgeblendeter wird dabei wieder gezeigt */
export const pin = <T extends Pick<P, 'often'>>(p: T, key: string): T => (isPinned(p, key) ? p : set(p, { pins: [...(p.often?.pins ?? []), key].slice(-PIN_MAX), hide: (p.often?.hide ?? []).filter((k) => k !== key) }));
export const unpin = <T extends Pick<P, 'often'>>(p: T, key: string): T => set(p, { pins: (p.often?.pins ?? []).filter((k) => k !== key) });
export const togglePin = <T extends Pick<P, 'often'>>(p: T, key: string): T => (isPinned(p, key) ? unpin(p, key) : pin(p, key));
/** Angeheftete ordnen (Baustein `DragSort`): `to` = Platz unter den sichtbaren angehefteten; unsichtbare Kennungen bleiben hinten */
export function movePin<T extends Pick<P, 'often'>>(p: T, key: string, to: number, shown: string[]): T {
  const l = shown.filter((k) => k !== key); if (!shown.includes(key)) return p; l.splice(Math.max(0, Math.min(to, l.length)), 0, key);
  return set(p, { pins: [...l, ...(p.often?.pins ?? []).filter((k) => !shown.includes(k))] });
}
/** O10: „Hier nicht zeigen“ – bleibt im eigenen Bereich; `show` nimmt es zurück */
export const hideHere = <T extends Pick<P, 'often'>>(p: T, key: string): T => (isHidden(p, key) ? p : set(p, { hide: [...(p.often?.hide ?? []), key].slice(-200), pins: (p.often?.pins ?? []).filter((k) => k !== key) }));
export const showHere = <T extends Pick<P, 'often'>>(p: T, key: string): T => set(p, { hide: (p.often?.hide ?? []).filter((k) => k !== key) });

const KEY = /^(t|h|m|p|v|w):[\w.-]{1,80}$/;
/** Prüfung beim Laden und nach dem Abgleich */
export function cleanOften(x: unknown): OftenSet | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const o = x as Record<string, unknown>;
  const keys = (v: unknown, max: number) => (Array.isArray(v) ? [...new Set(v.filter((k): k is string => typeof k === 'string' && KEY.test(k)))].slice(0, max) : []);
  const pins = keys(o.pins, PIN_MAX); const hide = keys(o.hide, 200).filter((k) => !pins.includes(k));
  const changed = Number(o.changed) || 0;
  return pins.length || hide.length || changed ? { ...(pins.length ? { pins } : {}), ...(hide.length ? { hide } : {}), changed } : undefined;
}
