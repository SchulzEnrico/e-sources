/**
 * A441 (Enrico 21.12. 11:29 „Kannst du alle Medikamente und sonstigen Eintragungen wie Turmbräu glatt ziehen und sie alle an die aktuellen
 * Kacheln anpassen, damit die Auswertung im Überblick immer korrekt ist? Nimm überall die Angaben, die aktuell der Neuste Stand sind …
 * Entferne danach alle anderen aus der Historie und mach, dass man sie nicht mehr anwählen kann.“): Einträge glattziehen.
 * Ausnahme zur Regel „alte Tage ändern sich nie“ – nur hier, nur auf Antippen und mit Rückweg (`Snap`).
 * `rowsOf` sagt, welcher frühere Name zu welcher heutigen Kachel gehört: `sure` = dieselbe Kennung, frühere Fassung oder derselbe Name;
 * alles andere ist nur ein Vorschlag und zählt erst nach einem Ja. Tage, Uhrzeiten und gezählte Mengen bleiben immer, wie sie sind.
 */
import { fold } from './alias';
import type { Add, Entry, Food, Profile, State, Tile } from './data';
import * as D from './data';
import * as H from './habits';
import * as M from './meds';
import * as S from './medSame';
import { keep } from './keep';
import { poolById } from './pool';

export type Kind = 'entry' | 'dish' | 'add' | 'habit' | 'med' | 'plan';
export interface Goal { key: string; name: string }
export interface Row { key: string; kind: Kind; /** wie bisher eingetragen */ name: string; /** Tage mit solchen Einträgen */ days: string[]; /** Kachel, zu der es gehört oder gehören könnte */ to?: Goal; /** steht fest, keine Frage nötig */ sure?: true; /** A444: Name danach, wenn er mehr sagt als die Kachel („Lasea 80 mg“ behält die Stärke) */ keeps?: string; note?: string; /** wählbare Kacheln im selben Bereich */ goals: Goal[]; area: string }
type Foods = Pick<State, 'foods'>;

// ---------------------------------------------------------------- Namen vergleichen
export const low = (s: string): string => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
const same = (a: unknown, b: unknown): boolean => stable(a) === stable(b);
const stable = (x: unknown): string => (Array.isArray(x) ? `[${x.map(stable).join()}]` : x && typeof x === 'object' ? `{${Object.entries(x).filter(([k, v]) => v !== undefined && k !== 'changed').sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}:${stable(v)}`).join()}}` : JSON.stringify(x) ?? '');
const SKIP = new Set(['g', 'l', 'mit', 'und', 'aus', 'ohne', 'der', 'die', 'das', 'ml', 'mg', 'kg', 'im', 'in', 'zu', 'von']);
/** Marken, deren Name nicht sagt, was es ist („Es gibt auch keinen Kaffee mit Hafermilch mehr. Das war schon immer Oatly“) */
const BRAND: Record<string, string[]> = { oatly: ['hafermilch', 'haferdrink'], alpro: ['sojamilch', 'sojadrink'] };
/** `digits`: „Vitamin B 6“ und „Vitamin B 12“ – bei Mitteln zählt jede Ziffer */
const wordsOf = (s: string, digits = false): string[] => fold(s).split(' ').filter((w) => w && (digits || !/^\d+$/.test(w)) && !SKIP.has(w));
const near = (a: string, b: string): boolean => {
  if (a === b || BRAND[a]?.includes(b) || BRAND[b]?.includes(a)) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a]; if (s.length >= 4 && l.startsWith(s)) return true;
  if (s.length < 6 || l.length - s.length > 1) return false; let i = 0; while (i < s.length && s[i] === l[i]) i++; let k = 0; while (k < s.length - i && s.at(-1 - k) === l.at(-1 - k)) k++; return l.length - i - k <= 1;
};
/** 0 = nichts gemeinsam, 1 = dieselben Wörter. Sonst müssen alle Wörter des kürzeren Namens im anderen vorkommen; nur das erste Wort gleich („Turmbräu Pils“, „Turmbräu Export“) ist schwach (`WEAK`), bei Mitteln gar nichts */
const WEAK = 0.1;
export function likeness(a: string, b: string, med = false): number {
  const x = wordsOf(a, med), y = wordsOf(b, med); if (!x.length || !y.length) return 0; const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return s.every((w) => l.some((v) => near(w, v))) ? s.length / l.length : !med && x[0]!.length >= 5 && x[0] === y[0] ? WEAK : 0;
}
const best = <T>(l: T[], name: string, of: (x: T) => string, med = false): T | undefined => l.map((x) => ({ x, n: likeness(name, of(x), med) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]?.x;
/** Hinweis an einem schwachen Vorschlag – er kommt nie über „Alle Vorschläge annehmen“ */
const weak = (a: string, b: string): { note?: string } => (likeness(a, b) === WEAK ? { note: 'Nur das erste Wort ist gleich. Schau bitte genau hin.' } : {});
const dayList = (l: { day: string }[]): string[] => [...new Set(l.map((x) => x.day))].sort();

// ---------------------------------------------------------------- Essen, Trinken, Bewegung
/** Neueste Fassung eines eigenen Produkts */
export function newest(s: Foods, ref: string | undefined): string | undefined { let r = ref; const seen = new Set<string>(); for (;;) { const f = r && !seen.has(r) ? s.foods.find((x) => x.id === r) : undefined; if (!f?.next) return r; seen.add(r!); r = f.next; } }
const CATS = ['essen', 'trinken', 'bewegung'];
function ownTile(s: Foods, p: Profile, e: Entry): Tile | undefined {
  const l = p.tiles.filter((t) => t.cat === e.cat); const r = newest(s, e.ref);
  const byRef = e.ref ? l.filter((t) => t.ref && (t.ref === r || t.was?.includes(e.ref!))) : [];
  return byRef.find((t) => low(t.name) === low(e.name)) ?? byRef[0] ?? l.find((t) => low(t.name) === low(e.name));
}
/** Menge in der Einheit der Kachel. Kennt die Kachel die Einheit nicht, wird über g bzw. ml umgerechnet; geht das nicht, bleibt es (null) */
function measure(s: Foods, e: Entry, t: Tile): Pick<Entry, 'unit' | 'amount' | 'per'> | null {
  const same1 = e.ref === t.ref || newest(s, e.ref) === t.ref; const known = (u: string) => t.units.includes(u) || !!t.per?.[u] || !!D.foodInfo(s, t.ref)?.gram(u);
  if (!e.unit || known(e.unit)) return { unit: e.unit, amount: e.amount, per: t.per?.[e.unit] ?? (same1 || !D.foodInfo(s, t.ref)?.gram(e.unit) ? e.per : undefined) };
  const u = t.use?.unit && t.units.includes(t.use.unit) ? t.use.unit : t.units[0]!; const per = t.per?.[u]; if (e.amount == null) return { unit: u, amount: null, per };
  const was = D.gramsOf(s, e); const f = s.foods.find((x) => x.id === t.ref); const one = D.gramsOf(s, { ref: t.ref, unit: u, amount: 1, per, cat: t.cat, ...(f?.dish ? { dish: f.dish } : {}) });
  return was && one && !f?.noSize ? { unit: u, amount: Math.max(0.01, Math.round((was / one) * 100) / 100), per } : null;
}
/** Eintrag mit den Angaben der Kachel. `dish` = auch das heutige Rezept übernehmen */
export function toTile(s: Foods, e: Entry, t: Tile, dish: boolean): Entry | null {
  const m = CATS.indexOf(t.cat) < 2 ? measure(s, e, t) : { unit: e.unit, amount: e.amount, per: e.per }; if (!m) return null;
  const f = s.foods.find((x) => x.id === t.ref); const moved = newest(s, e.ref) !== t.ref && !(!e.ref && low(e.name) === low(t.name));
  // Fertige Mischung aus der Liste („Kaffee mit Hafermilch“): Die Milch steckt in der eigenen Kachel schon drin oder steht dort unter „Dazu“
  const mix = moved ? D.mixedOf(e.ref) : null; const extra = (e.adds ?? []).filter((a) => !mix?.some((x) => x.ref === a.ref)); const usual = t.use?.adds ?? [];
  const plainPool = !f && !D.mixedOf(t.ref); let adds = e.adds;
  if (mix) adds = usual.length ? [...usual, ...extra.filter((a) => !usual.some((x) => x.ref === a.ref))] : plainPool ? e.adds : extra;
  const q: Entry = { ...e, name: t.name, ...m, adds: adds?.length ? adds : undefined }; const ref = t.ref ?? (moved ? undefined : e.ref); if (ref) q.ref = ref; else delete q.ref;
  if (moved || dish) { if (f?.dish) q.dish = f.dish; else delete q.dish; }
  return q;
}
/** A442: „Kaffee, schwarz“ aus der Liste, die Kachel heißt heute „Kaffee mit Oatly“ und bringt die Milch mit – an dem Tag steht aber nichts unter „Dazu“. Das kann wirklich schwarzer Kaffee gewesen sein, also fragen */
export const bare = (e: Entry, t: Tile | undefined): boolean => !!t?.use?.adds?.length && !e.adds?.length && !!e.ref && e.ref === t.ref && !!poolById(e.ref) && low(e.name) !== low(t.name);
/** A443: Umgekehrt steht hier schon der Name der Kachel („Kaffee mit Oatly“), aber nichts unter „Dazu“. So hat A441 schwarzen Kaffee hinterlassen (ohne Rückfrage umbenannt); Name und Nährwerte passen nicht zusammen. Welcher es war, weiß nur, wer ihn getrunken hat */
const hollow = (e: Entry, t: Tile | undefined): boolean => !!t?.use?.adds?.length && !e.adds?.length && !!e.ref && e.ref === t.ref && low(e.name) === low(t.name) && !!poolById(e.ref) && low(poolById(e.ref)!.name) !== low(t.name);
const entryKey = (e: Entry): string => `e|${e.cat}|${e.ref ?? ''}|${low(e.name)}`;
const goalOfTile = (t: Tile): Goal => ({ key: `t:${t.id}`, name: t.name });
const AREA: Record<string, string> = { essen: 'Essen', trinken: 'Trinken', bewegung: 'Bewegung' };

function entryRows(s: Foods, p: Profile): Row[] {
  const by = new Map<string, Entry[]>(); for (const e of p.entries) if (!e.sleep && CATS.includes(e.cat)) by.set(entryKey(e), [...(by.get(entryKey(e)) ?? []), e]);
  const out: Row[] = [];
  for (const [key, l] of by) {
    const e = l[0]!; const goals = p.tiles.filter((t) => t.cat === e.cat); const t = ownTile(s, p, e); const base = { key, name: e.name, area: AREA[e.cat]!, goals: goals.map(goalOfTile) };
    if (!t) { const b = best(goals, e.name, (x) => x.name); out.push({ ...base, kind: 'entry', days: dayList(l), ...(b ? { to: goalOfTile(b), ...weak(e.name, b.name) } : {}) }); continue; }
    const pure = l.filter((x) => bare(x, t)); if (pure.length) out.push({ ...base, key: `p|${key}`, kind: 'entry', days: dayList(pure), to: goalOfTile(t), goals: [goalOfTile(t)], note: `An ${dayList(pure).length === 1 ? 'diesem Tag' : 'diesen Tagen'} steht nichts unter „Dazu“. Ja heißt: ${t.use!.adds!.map((a) => a.name).join(', ')} war auch da dabei.` });
    const empty = l.filter((x) => hollow(x, t)); if (empty.length) { const plain: Goal = { key: `o:${e.ref}`, name: poolById(e.ref)!.name }; const n = t.use!.adds!.map((a) => a.name).join(', '); out.push({ ...base, key: `q|${key}`, kind: 'entry', days: dayList(empty), to: plain, goals: [plain, goalOfTile(t)], note: `An ${dayList(empty).length === 1 ? 'diesem Tag' : 'diesen Tagen'} heißt der Eintrag „${t.name}“, aber unter „Dazu“ steht nichts. Was war es? Bei „${t.name}“ kommt ${n} dazu.` }); }
    const diff = l.filter((x) => { if (bare(x, t) || hollow(x, t)) return false; const q = toTile(s, x, t, false); return q && !same(q, x); }); if (diff.length) out.push({ ...base, kind: 'entry', days: dayList(diff), to: goalOfTile(t), sure: true });
    const f = s.foods.find((x) => x.id === t.ref); const other = f?.dish ? l.filter((x) => x.dish && !same(x.dish, f.dish)) : [];
    if (other.length) out.push({ ...base, key: `r|${key}`, kind: 'dish', days: dayList(other), to: goalOfTile(t), goals: [goalOfTile(t)], note: 'An diesen Tagen steht ein anderes Rezept als heute. Ja heißt: überall das heutige Rezept.' });
  }
  // Produkte, die nur noch in der Auswahl stehen: gleicher oder ähnlicher Name wie eine Kachel, aber ohne Eintrag und ohne Kachel
  const used = usedRefs(s, [p]);
  for (const f of D.shownFoods(s)) if (!used.has(f.id) && f.cat !== undefined) { const goals = p.tiles.filter((t) => t.cat === f.cat && t.ref !== f.id); const b = best(goals, f.name, (x) => x.name); if (b) out.push({ key: `f|${f.id}`, kind: 'entry', name: f.name, days: [], to: goalOfTile(b), goals: goals.map(goalOfTile), area: AREA[f.cat]!, note: 'Kein Eintrag, steht nur noch in der Auswahl.' }); }
  return out;
}
function usedRefs(s: Foods, l: Profile[]): Set<string> {
  const r = new Set<string>(); const adds = (x?: Add[]) => x?.forEach((a) => a.ref && r.add(a.ref));
  for (const p of l) { for (const t of p.tiles) { if (t.ref) r.add(t.ref); adds(t.use?.adds); } for (const e of p.entries) { if (e.ref) r.add(e.ref); adds(e.adds); adds(e.dish?.parts); } }
  for (const f of s.foods) if (!f.next) adds(f.dish?.parts); return r;
}

// ---------------------------------------------------------------- „Dazu“ und Zutaten
const addKey = (a: Add): string => `a|${a.ref ?? ''}|${low(a.name)}`;
/** Eigene Produkte (keine Gerichte), die als Zutat in Frage kommen */
const addGoals = (s: Foods): Food[] => D.shownFoods(s).filter((f) => !f.dish);
export function toFood(s: Foods, a: Add, f: Food): Add | null {
  const q = { ...a, name: f.name, ref: f.id }; if (a.part !== undefined) return q; const own = a.ref === f.id || newest(s, a.ref) === f.id;
  if (D.foodUnits(f).includes(a.unit ?? '') || (a.unit === f.base && !f.noSize)) { if (!own) delete q.per; return q; }
  const g = a.per && a.unit !== 'g' && a.unit !== 'ml' ? a.per * (a.amount ?? 0) : (D.foodInfo(s, a.ref)?.gram(a.unit ?? '') ?? 0) * (a.amount ?? 0); if (!g || f.noSize) return null; delete q.per; return { ...q, unit: f.base, amount: Math.round(g * 10) / 10 };
}
function addRows(s: Foods, p: Profile): Row[] {
  const by = new Map<string, { a: Add; days: string[] }>(); const see = (a: Add, day?: string) => { const o = by.get(addKey(a)) ?? { a, days: [] }; if (day) o.days.push(day); by.set(addKey(a), o); };
  for (const e of p.entries) for (const a of [...(e.adds ?? []), ...(e.dish?.parts ?? [])]) see(a, e.day);
  for (const t of p.tiles) t.use?.adds?.forEach((a) => see(a)); const mine = new Set(p.tiles.map((t) => t.ref)); for (const f of s.foods) if (mine.has(f.id)) f.dish?.parts.forEach((a) => see(a));
  const all = addGoals(s); const goals = all.map((f) => ({ key: `f:${f.id}`, name: f.name }));
  return [...by].flatMap(([key, { a, days }]): Row[] => {
    const now = all.find((f) => f.id === newest(s, a.ref)); const base = { key, kind: 'add' as const, name: a.name, days: [...new Set(days)].sort(), goals, area: 'Dazu und Zutaten' };
    if (now) return now.id === a.ref && now.name === a.name ? [] : [{ ...base, to: { key: `f:${now.id}`, name: now.name }, sure: true }];
    if (a.ref && mine.has(a.ref)) return []; // steht selbst als Kachel da, also der heutige Stand
    const b = best(all, a.name, (f) => f.name); return b ? [{ ...base, to: { key: `f:${b.id}`, name: b.name }, ...weak(a.name, b.name) }] : []; // Butter, Zucker … ohne eigenes Produkt sind richtig, wie sie sind
  });
}

// ---------------------------------------------------------------- Gewohnheiten (ohne Medikamente)
const isMed = (g: string): boolean => M.MOVE_GROUPS.includes(g);
export function toHabit(h: H.Habit, t: H.HabitTile): H.Habit {
  const own = !H.isPresetTile(t); const fixed = !H.sizesOf(t).length; // feste Größe – sonst ist die Größe das, was an dem Tag wirklich getrunken wurde
  return { ...h, name: t.name, ...(own && t.vol ? { vol: t.vol, ml: fixed || !h.ml ? t.ml : h.ml } : {}), ...(own && t.mg && (fixed || !h.mg) ? { mg: t.mg } : {}) };
}
function habitRows(p: Profile): Row[] {
  if (!H.agreed(p)) return []; const tiles = H.tilesOf(p).filter((t) => !isMed(t.group)); const by = new Map<string, H.Habit[]>();
  for (const h of p.habits ?? []) if (!isMed(h.group)) { const k = `h|${h.group}|${low(h.name)}`; by.set(k, [...(by.get(k) ?? []), h]); }
  return [...by].flatMap(([key, l]): Row[] => {
    const h = l[0]!; const mine = tiles.filter((t) => t.group === h.group); const g = (t: H.HabitTile): Goal => ({ key: `h:${t.id}`, name: t.name }); const base = { key, kind: 'habit' as const, name: h.name, goals: mine.map(g), area: 'Gewohnheiten' };
    const pre = H.presetOf({ id: '', group: h.group, name: h.name }); const t = mine.find((x) => low(x.name) === low(h.name)) ?? mine.find((x) => !!pre && x.id === pre.id);
    if (t) { const diff = l.filter((x) => !same(toHabit(x, t), x)); return diff.length ? [{ ...base, days: dayList(diff), to: g(t), sure: true }] : []; }
    const b = best(mine, h.name, (x) => x.name) ?? mine.find((x) => !!pre && x.from === pre.id); return [{ ...base, days: dayList(l), ...(b ? { to: g(b), ...weak(h.name, b.name) } : {}) }];
  });
}

// ---------------------------------------------------------------- Medikamente
interface MedGoal { key: string; group: string; name: string; str?: string; dose?: string; rx?: true; wirks?: M.Wirk[] }
export const medGoals = (p: Profile): MedGoal[] => [...M.tilesOfMeds(p).map((t) => ({ key: `m:${t.id}`, group: t.group as string, name: t.name, str: t.str, dose: t.dose, rx: t.rx, wirks: t.wirks })), ...M.medsOf(p).map((m) => ({ key: `p:${m.id}`, group: (m.group ?? 'med') as string, name: m.name, str: m.strength, dose: m.dose, wirks: m.wirks }))];
const medTitle = (x: { name: string; str?: string }): string => M.onceTitle(x);
type Taken = { group: string; name: string; str?: string; dose?: string; rx?: true; wirks?: M.Wirk[] };
const strOf = (x: Taken | MedGoal): string => S.strKey(S.partsOf(x.name, x.str, x.group).str);
export const alike = (a: string, b: string): boolean => a === b || ((/^[\d.]+$/.test(a) || /^[\d.]+$/.test(b)) && parseFloat(a) === parseFloat(b) && !/[+/]/.test(a + b));
export function toMed<T extends Taken>(x: T, t: MedGoal): T {
  const was = S.partsOf(x.name, x.str, x.group); const now = S.partsOf(t.name, t.str, t.group); const inName = !t.str && !!now.str;
  const q: T = { ...x, group: M.MED_GROUPS.some((g) => g.id === t.group) ? t.group : x.group, name: t.name, str: t.str ?? (inName ? undefined : was.str || undefined) };
  // Wie viel genommen wurde, bleibt immer stehen; ergänzt wird nur, was leer ist, oder „1“ zu „1 Tablette“
  const d = x.dose?.trim(); if (t.dose && (!d || (/^[\d.,]+$/.test(d) && d.replace(',', '.') === /^[\d.,]+/.exec(t.dose)?.[0].replace(',', '.')))) q.dose = t.dose;
  if (t.rx) q.rx = true; if (t.wirks?.length && x.wirks) q.wirks = t.wirks; if (!q.str) delete q.str; return q;
}
export const oldMeds = (p: Profile): H.Habit[] => (H.agreed(p) ? (p.habits ?? []).filter((h) => isMed(h.group)) : []);
const medKey = (p: Profile, x: Taken): string => `m|${S.goalOf(S.samesOf(p), S.nameKey(x.name, x.group, x.str)).key}|${S.nameKey(x.name, x.group, x.str)}|${strOf(x)}`;
const habitMed = (h: H.Habit, t: MedGoal): H.Habit => { const q = toMed(h as Taken, t) as H.Habit; return isMed(q.group) ? q : { ...q, group: h.group }; };
function medRows(p: Profile): Row[] {
  if (!M.medsOk(p)) return []; const all = medGoals(p); const l = S.samesOf(p); const g = (t: MedGoal): Goal => ({ key: t.key, name: medTitle(t) });
  const goals = all.map(g).filter((x, i, a) => a.findIndex((y) => low(y.name) === low(x.name)) === i); const by = new Map<string, (M.Once | H.Habit)[]>();
  for (const x of [...M.onceOf(p), ...oldMeds(p)]) by.set(medKey(p, x), [...(by.get(medKey(p, x)) ?? []), x]);
  const out: Row[] = [...by].flatMap(([key, xs]): Row[] => {
    const x = xs[0]!; const k = S.goalOf(l, S.nameKey(x.name, x.group, x.str)).key; const c = all.filter((t) => S.goalOf(l, S.nameKey(t.name, t.group, t.str)).key === k); const base = { key, kind: 'med' as const, name: medTitle(x), goals, area: 'Medikamente' }; const str = strOf(x);
    const diff = (t: MedGoal) => xs.filter((y) => !same(toMed(y as Taken, t), y));
    const hit = c.find((t) => str && strOf(t) === str) ?? c.find((t) => str && alike(strOf(t), str)) ?? (str ? c.find((t) => !strOf(t)) : new Set(c.map(strOf).filter(Boolean)).size <= 1 ? c.find((t) => strOf(t)) ?? c[0] : undefined);
    if (hit) { const d = diff(hit); const then = medTitle(toMed(x as Taken, hit)); return d.length ? [{ ...base, days: dayList(d), to: g(hit), sure: true, ...(then !== medTitle(hit) ? { keeps: then } : {}) }] : []; }
    if (c.length) return [{ ...base, days: dayList(xs), to: g(c[0]!), note: str ? `Eingetragen mit ${S.strShow(S.partsOf(x.name, x.str, x.group).str)}, deine Kachel hat ${S.strShow(S.partsOf(c[0]!.name, c[0]!.str, c[0]!.group).str) || 'keine Stärke'}.` : 'Ohne Stärke eingetragen, und du hast Kacheln mit verschiedenen Stärken.' }];
    const unnamed = S.nameKey(x.name, x.group, x.str).startsWith('~'); const kin = all.filter((t) => t.group === x.group); const b = unnamed ? (new Set(kin.map((t) => low(t.name))).size === 1 ? kin[0] : undefined) : best(all, S.partsOf(x.name, x.str, x.group).name, (t) => S.partsOf(t.name, t.str, t.group).name, true);
    return [{ ...base, days: dayList(xs), ...(b ? { to: g(b) } : {}) }];
  });
  // Frühere Stärken im Plan: Ohne Angabe oder ohne Einheit ist nur unvollständig, eine andere Zahl kann eine echte Umstellung sein
  for (const m of M.medsOf(p)) { const old = (m.was ?? []).filter((w) => S.strKey(w.strength) !== S.strKey(m.strength)); if (!m.strength || !old.length) continue; const t = { key: `p:${m.id}`, name: medTitle({ name: m.name, str: m.strength }) }; const real = old.filter((w) => w.strength && !alike(S.strKey(w.strength), S.strKey(m.strength)));
    out.push({ key: `w|${m.id}`, kind: 'plan', name: `${m.name} im Plan, ${[...new Set(old.map((w) => S.strShow(w.strength) || 'ohne Stärke'))].join(', ')}`, days: [], to: t, goals: [t], area: 'Medikamente', ...(real.length ? { note: 'Hat deine Praxis die Stärke wirklich geändert? Dann lass es so.' } : { sure: true as const }) }); }
  return out;
}

export const rowsOf = (s: Foods, p: Profile): Row[] => [...medRows(p), ...habitRows(p), ...entryRows(s, p), ...addRows(s, p)];

// ---------------------------------------------------------------- Übernehmen und zurückholen
export interface Snap { pid: string; at: number; n: number; entries: Entry[]; habits: H.Habit[]; once: M.Once[]; list: M.Med[]; same: M.Same[]; tiles: Tile[]; foods: Food[]; off: string[] }
/** `picks`: Zeile → Kachel. Was nicht darin steht, bleibt unberührt. Ein Schritt für alles, mit dem Stand davor für den Rückweg */
export function tidy(s: State, pid: string, picks: Record<string, string>, at = Date.now()): { state: State; snap: Snap } | null {
  const p = s.profiles.find((x) => x.id === pid); if (!p) return null; const snap: Snap = { pid, at, n: 0, entries: [], habits: [], once: [], list: [], same: [], tiles: [], foods: [], off: p.off ?? [] };
  const swap = <T extends object>(old: T, nu: T | null, into: T[]): T => { if (!nu || same(old, nu)) return old; into.push(old); return { ...nu, changed: at }; };
  const food = (k: string | undefined): Food | undefined => (k?.startsWith('f:') ? s.foods.find((f) => f.id === k.slice(2)) : undefined);
  const add = (a: Add): Add => { const f = food(picks[addKey(a)]); return (f && toFood(s, a, f)) ?? a; };
  const adds = (l: Add[] | undefined): Add[] | undefined => l?.map(add).filter((a, i, x) => x.findIndex((b) => b.ref === a.ref && b.name === a.name && b.unit === a.unit && same(b, a)) === i);
  const off = new Set(snap.off); const next = new Map<string, string>(); const leave = (ref: string | undefined, to: string | undefined) => { if (!ref || ref === to) return; if (s.foods.some((f) => f.id === ref)) { if (to && s.foods.some((f) => f.id === to)) next.set(ref, to); else off.add(ref); } else if (poolById(ref)) off.add(ref); };
  // Kacheln und eigene Gerichte zuerst: Sie geben den Stand vor
  const tiles = p.tiles.map((t) => { if (!t.use?.adds) return t; const nu = { ...t, use: { ...t.use, adds: adds(t.use.adds)! } }; if (same(nu, t)) return t; snap.tiles.push(t); return nu; });
  const mine = new Set(p.tiles.map((t) => t.ref)); let foods = s.foods.map((f) => (f.dish && mine.has(f.id) ? swap(f, { ...f, dish: { ...f.dish, parts: adds(f.dish.parts)! } }, snap.foods) : f)); const now: Foods = { foods };
  const entries = p.entries.map((e) => {
    const own1 = ownTile(s, p, e); const pure = bare(e, own1); const husk = hollow(e, own1); const goal = picks[`${pure ? 'p|' : husk ? 'q|' : ''}${entryKey(e)}`]; const t = tiles.find((x) => `t:${x.id}` === goal); const own = t ?? (picks[`r|${entryKey(e)}`] ? own1 : undefined); const tt = own && (tiles.find((x) => x.id === own.id) ?? own);
    const inner: Entry = { ...e, adds: adds(e.adds), ...(e.dish ? { dish: { ...e.dish, parts: adds(e.dish.parts)! } } : {}) }; const nu = tt ? toTile(now, inner, tt, !!picks[`r|${entryKey(e)}`]) : inner; if (nu && (pure || husk) && tt) nu.adds = tt.use?.adds; if (husk && goal === `o:${e.ref}`) return swap(e, { ...inner, name: poolById(e.ref)!.name }, snap.entries);
    if (nu && t) leave(e.ref, t.ref); return swap(e, nu, snap.entries);
  });
  for (const [k, v] of Object.entries(picks)) if (k.startsWith('f|')) leave(k.slice(2), tiles.find((t) => `t:${t.id}` === v)?.ref); else if (k.startsWith('a|')) leave(k.split('|')[1], food(v)?.id);
  const hTiles = H.tilesOf(p); const all = medGoals(p); const medOf = (x: Taken) => all.find((t) => t.key === picks[medKey(p, x)]);
  const habits = p.habits?.map((h) => { if (isMed(h.group)) { const t = M.medsOk(p) ? medOf(h) : undefined; return t ? swap(h, habitMed(h, t), snap.habits) : h; } const t = hTiles.find((x) => `h:${x.id}` === picks[`h|${h.group}|${low(h.name)}`]); return t ? swap(h, toHabit(h, t), snap.habits) : h; });
  let meds = p.meds;
  if (meds && M.medsOk(p)) {
    const once = meds.once?.map((x) => { const t = x.gone ? undefined : medOf(x); return t ? swap(x, toMed(x as Taken, t) as M.Once, snap.once) : x; });
    const list = meds.list?.map((m) => (picks[`w|${m.id}`] && !m.gone ? swap(m, { ...m, was: m.was?.map((w) => ({ ...w, strength: m.strength })) }, snap.list) : m));
    // Eine Kachel zählt ab jetzt unter ihrem eigenen Namen: frühere „zählt zu …“ von ihr weg gelten nicht mehr
    const keys = new Set(Object.entries(picks).filter(([k]) => k.startsWith('m|')).map(([, v]) => all.find((t) => t.key === v)).filter((t) => !!t).map((t) => S.nameKey(t.name, t.group, t.str)));
    const sames = meds.same?.map((x) => (x.is === 'yes' && keys.has(x.from) ? swap(x, { ...x, is: 'no' as const }, snap.same) : x));
    if (snap.once.length || snap.list.length || snap.same.length) meds = { ...meds, ...(once ? { once } : {}), ...(list ? { list } : {}), ...(sames ? { same: sames } : {}), changed: at };
  }
  // Aus der Auswahl: nie, was noch eine Kachel ist – auch nicht bei einer anderen Person auf diesem Gerät
  const shown = new Set(s.profiles.flatMap((x) => x.tiles.map((t) => t.ref))); const elsewhere = usedRefs({ foods: [] }, s.profiles.filter((x) => x.id !== pid));
  foods = foods.map((f) => { const to = next.get(f.id); if (!to || f.next || shown.has(f.id) || elsewhere.has(f.id)) return f; if (!snap.foods.some((x) => x.id === f.id)) snap.foods.push(s.foods.find((x) => x.id === f.id)!); const { code: _c, ...rest } = f; const goal = foods.find((x) => x.id === to); return { ...rest, ...(f.code && goal?.code ? {} : f.code ? { code: f.code } : {}), next: to, changed: at }; });
  for (const r of [...off]) if (p.tiles.some((t) => t.ref === r)) off.delete(r); const offs = [...off]; const hid = offs.length !== snap.off.length || offs.some((x) => !snap.off.includes(x));
  snap.n = snap.entries.length + snap.habits.length + snap.once.length; if (!snap.n && !snap.list.length && !snap.foods.length && !snap.tiles.length && !snap.same.length && !hid) return null;
  return { state: { ...s, foods, changed: at, profiles: s.profiles.map((x) => (x.id === pid ? { ...x, tiles, entries, ...(habits ? { habits } : {}), ...(meds ? { meds } : {}), ...(hid ? { off: offs } : {}) } : x)) }, snap };
}
/** Rückweg: nur, was seit dem Glattziehen niemand geändert oder gelöscht hat */
export function untidy(s: State, b: Snap, now = Date.now()): State {
  const back = <T extends { id: string; changed?: number }>(l: T[] | undefined, old: T[]): T[] | undefined => { const m = new Map(old.map((x) => [x.id, x])); return l?.map((x) => { const o = m.get(x.id); return o && x.changed === b.at ? { ...o, changed: now } : x; }); };
  return { ...s, changed: now, foods: back(s.foods, b.foods)!, profiles: s.profiles.map((p) => (p.id !== b.pid ? p : { ...p, entries: back(p.entries, b.entries)!, tiles: p.tiles.map((t) => b.tiles.find((x) => x.id === t.id) ?? t), off: b.off.length ? b.off : undefined, ...(p.habits && H.agreed(p) ? { habits: back(p.habits, b.habits) } : {}), ...(p.meds && M.medsOk(p) ? { meds: { ...p.meds, once: back(p.meds.once, b.once), list: back(p.meds.list, b.list), same: back(p.meds.same, b.same), changed: now } } : {}) })) };
}

// ---------------------------------------------------------------- Stand davor (nur auf diesem Gerät)
const KEY = 'esource.zen.tidy.v1';
export const keepSnap = (b: Snap): boolean => { try { keep.set(KEY, JSON.stringify(b)); return true; } catch { return false; } };
export const readSnap = (pid: string): Snap | null => { try { const b = JSON.parse(keep.get(KEY) ?? 'null') as Snap | null; return b?.pid === pid && Array.isArray(b.entries) ? b : null; } catch { return null; } };
/** Beim Zurückholen, beim Löschen des Profils und beim Zurücknehmen einer Einwilligung – sonst bliebe Gelöschtes hier liegen */
export const dropSnap = (pid: string): void => { if (readSnap(pid)) keep.remove(KEY); keepLeft(pid, []); };
/** Nach „Stand davor zurückholen“: Die Antworten „So lassen“ gelten weiter */
export const usedSnap = (pid: string): void => { if (readSnap(pid)) keep.remove(KEY); };

// ---------------------------------------------------------------- „So lassen“ (A442)
/** Nur auf diesem Gerät: In den Namen stecken auch Medikamente und Gewohnheiten, die nie in den Ordner dürfen und beim Zurücknehmen mitgehen (`dropSnap`) */
const LEFT = 'esource.zen.tidyleft.v1';
/** Gilt für den früheren Namen UND die vorgeschlagene Kachel: Kommt später eine passendere Kachel dazu, fragt ES-zen wieder */
export const leftKey = (r: Row): string => `${r.key}>${r.to?.key ?? ''}`;
/** A443: Wer eben „das war schwarz“ gesagt hat, wird nicht gleich danach gefragt, ob es doch mit Milch war */
export const leftAfter = (r: Row, goal: string): string | null => { if (!r.key.startsWith('q|') || !goal.startsWith('o:')) return null; const t = r.goals.find((g) => g.key.startsWith('t:')); const [, , cat, ref] = r.key.split('|'); return t ? `p|e|${cat}|${ref}|${low(r.goals.find((g) => g.key === goal)!.name)}>${t.key}` : null; };
const allLeft = (): Record<string, string[]> => { try { const x = JSON.parse(keep.get(LEFT) ?? '{}') as unknown; return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, string[]>) : {}; } catch { return {}; } };
export const readLeft = (pid: string): string[] => { const l = allLeft()[pid]; return Array.isArray(l) ? l.filter((k) => typeof k === 'string') : []; };
export function keepLeft(pid: string, l: string[]): void { const { [pid]: old, ...x } = allLeft(); if (!l.length && !old) return; if (l.length) x[pid] = l; try { if (Object.keys(x).length) keep.set(LEFT, JSON.stringify(x)); else keep.remove(LEFT); } catch { /* kein Platz: fragt beim nächsten Mal wieder */ } }
/** Aus der Auswahl genommen (Kennungen aus der Liste und eigene Produkte) */
export const isOff = (p: Pick<Profile, 'off'> | null | undefined, ref: string | undefined): boolean => !!ref && !!p?.off?.includes(ref);
