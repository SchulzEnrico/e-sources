/**
 * A449 (Enrico 21.12.2026, Frage aus A448: „Ja, gleich anbieten“): Kachel umbenannt – die früheren Einträge auf Wunsch mit umbenennen.
 * Anders als „Frühere Einträge anpassen“ (tidy.ts) ändert sich hier NUR der Name: Tag, Uhrzeit, Menge, Stärke, Nährwerte und „Dazu“ bleiben.
 * Nie von selbst, immer mit Rückweg (`Snap`, zurück mit `untidy`). Im Zweifel bleibt ein Eintrag stehen (`skip`), dann hilft tidy.ts.
 */
import type { Entry, Profile, State } from './data';
import { metOf } from './energy';
import { fromEntry } from './habitRate';
import * as H from './habits';
import * as M from './meds';
import * as S from './medSame';
import { type Snap, alike, bare, low, medGoals, newest, oldMeds } from './tidy';

/** Kachel aus Essen, Trinken, Bewegung, Befinden · Gewohnheit · eigene Medikamenten-Kachel · Mittel aus dem Plan */
export type RenKind = 'tile' | 'habit' | 'med' | 'plan';
export interface OldName { name: string; group?: string; str?: string }
export interface RenAt { kind: RenKind; id: string; /** alle Namen, seit das Fenster offen ist */ olds: OldName[] }
export interface Renames { /** heutiger Name */ name: string; days: string[]; /** Zahl der Einträge */ n: number; /** gehören dazu, bleiben aber stehen: Mit dem neuen Namen würde sich mehr ändern */ skip: number; entries: Map<string, string>; once: Map<string, { name: string; str?: string }>; habits: Map<string, { name: string; str?: string }>; /** „zählt zu …“ wandert mit */ same: M.Same[] }

const none = (name = ''): Renames => ({ name, days: [], n: 0, skip: 0, entries: new Map(), once: new Map(), habits: new Map(), same: [] });
const done = (r: Renames, days: string[]): Renames => ({ ...r, n: days.length, days: [...new Set(days)].sort() });
/** Alkohol, Koffein und Bewegung werden zum Teil am Namen erkannt. Käme mit dem neuen Namen etwas anderes heraus, bleibt der Eintrag stehen */
const reads = (s: State, e: Entry): string => JSON.stringify([fromEntry(s, e).map(({ name: _, ...x }) => x), e.cat === 'bewegung' ? metOf(e) : null]);

function tileNames(s: State, p: Profile, a: RenAt): Renames {
  const t = p.tiles.find((x) => x.id === a.id); if (!t) return none(); const r = none(t.name); const days: string[] = [];
  const taken = new Set(p.tiles.filter((x) => x.id !== t.id && x.cat === t.cat).map((x) => low(x.name))); const olds = new Set(a.olds.map((x) => low(x.name)).filter((x) => !taken.has(x)));
  for (const e of p.entries) {
    if (e.cat !== t.cat || e.sleep || e.name === t.name || !olds.has(low(e.name))) continue;
    if (e.ref && t.ref && newest(s, e.ref) !== t.ref && !t.was?.includes(e.ref)) continue; // gleicher Name, anderes Produkt
    if (bare(e, t) || reads(s, e) !== reads(s, { ...e, name: t.name })) { r.skip++; continue; }
    r.entries.set(e.id, t.name); days.push(e.day);
  }
  return done(r, days);
}
function habitNames(p: Profile, a: RenAt): Renames {
  const l = H.agreed(p) ? H.tilesOf(p) : []; const t = l.find((x) => x.id === a.id); if (!t) return none(); const r = none(t.name); const days: string[] = [];
  const taken = new Set(l.filter((x) => x.id !== t.id && x.group === t.group).map((x) => low(x.name))); const olds = new Set(a.olds.map((x) => low(x.name)).filter((x) => !taken.has(x)));
  for (const h of p.habits ?? []) if (h.group === t.group && h.name !== t.name && olds.has(low(h.name))) { r.habits.set(h.id, { name: t.name }); days.push(h.day); }
  return done(r, days);
}
/** Mittel: gleiche Kennung wie der frühere Name, und die Stärke widerspricht nicht. Gibt es den früheren Namen noch als andere Kachel, zählt nur, was in der Stärke eindeutig ist */
function medNames(p: Profile, a: RenAt): Renames {
  if (!M.medsOk(p)) return none(); const all = medGoals(p); const me = all.find((x) => x.key === `${a.kind === 'plan' ? 'p' : 'm'}:${a.id}`); if (!me) return none();
  const name = S.partsOf(me.name, me.str, me.group).name || me.name; const now = S.nameKey(me.name, me.group, me.str); const r = none(name); const days: string[] = []; const same = S.samesOf(p);
  for (const o of a.olds) {
    const key = S.nameKey(o.name, o.group ?? me.group, o.str); if (key.startsWith('~') || now.startsWith('~')) continue;
    if (key !== now && ![key, now].includes(S.goalOf(same, key).key)) continue; // zählt schon zu einem dritten Mittel
    const strOf = (x: { name: string; str?: string; group: string }) => S.strKey(S.partsOf(x.name, x.str, x.group).str); const was = strOf({ name: o.name, str: o.str, group: o.group ?? me.group });
    const rest = all.filter((x) => x.key !== me.key && S.nameKey(x.name, x.group, x.str) === key);
    const fits = (x: { name: string; str?: string; group: string }): boolean => { const k = strOf(x); if (rest.length) return !!k && !!was && alike(k, was) && !rest.some((y) => alike(strOf(y), k)); return !k || !was || alike(k, was); };
    const see = (x: M.Once | H.Habit, into: Renames['once']) => { const q = S.partsOf(x.name, x.str, x.group); if (into.has(x.id) || S.nameKey(x.name, x.group, x.str) !== key || q.name === name || !fits(x)) return; into.set(x.id, { name, ...(q.str ? { str: q.str } : {}) }); days.push(x.day); };
    M.onceOf(p).forEach((x) => see(x, r.once)); oldMeds(p).forEach((x) => see(x, r.habits));
    // Was bisher zum früheren Namen zählte, zählt jetzt zum neuen – nur, wenn der frühere Name danach nirgends mehr steht
    if (key !== now && !rest.length && ![...M.onceOf(p), ...oldMeds(p)].some((x) => S.nameKey(x.name, x.group, x.str) === key && !r.once.has(x.id) && !r.habits.has(x.id))) for (const x of same) if (x.to === key && x.is === 'yes') r.same.push(x.from === now ? { ...x, is: 'no' } : { ...x, to: now, name });
  }
  return done(r, days);
}
export function renamesOf(s: State, pid: string, a: RenAt): Renames { const p = s.profiles.find((x) => x.id === pid); return !p ? none() : a.kind === 'tile' ? tileNames(s, p, a) : a.kind === 'habit' ? habitNames(p, a) : medNames(p, a); }

export function rename(s: State, pid: string, a: RenAt, at = Date.now()): { state: State; snap: Snap } | null {
  const r = renamesOf(s, pid, a); if (!r.n) return null; const p0 = s.profiles.find((x) => x.id === pid)!;
  const snap: Snap = { pid, at, n: r.n, entries: [], habits: [], once: [], list: [], same: [], tiles: [], foods: [], off: p0.off ?? [] };
  const put = <T extends { id: string }>(l: T[], m: Map<string, object>, into: T[]): T[] => l.map((x) => { const n = m.get(x.id); if (!n) return x; into.push(x); return { ...x, ...n, changed: at }; });
  const state: State = { ...s, changed: at, profiles: s.profiles.map((p) => (p.id !== pid ? p : {
    ...p, entries: put(p.entries, new Map([...r.entries].map(([k, name]) => [k, { name }])), snap.entries), ...(p.habits ? { habits: put(p.habits, r.habits, snap.habits) } : {}),
    ...(p.meds && (r.once.size || r.same.length) ? { meds: { ...p.meds, once: put(p.meds.once ?? [], r.once, snap.once), ...(p.meds.same ? { same: put(p.meds.same, new Map(r.same.map((x) => [x.id, x])), snap.same) } : {}), changed: at } } : {}),
  })) };
  return { state, snap };
}
