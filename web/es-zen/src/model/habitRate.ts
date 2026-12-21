/**
 * A363 (F-282, Doc A362): Gewohnheiten zählen, beim Mischen warnen, nach amtlichen Grenzen einordnen. Alles gilt nur mit
 * Einwilligung. Bier, Wein, Kaffee … aus „Trinken“ zählen von selbst mit (nichts doppelt), Gramm und Milligramm sind Schätzungen.
 * Grenzen nur mit Quelle ändern. Quellen nachgeschlagen am 17.12.2026.
 */
import * as D from './data';
import type * as H from './habits';
import { type GroupId, type Habit, agreed, groupOf } from './habits';

import { de } from './units';
import { medOf, medsOk, NOT_MIXED, onceOf, onceTitle } from './meds';

type S = Pick<D.State, 'foods'>;
export interface Use { id: string; day: string; time: string; group: GroupId; name: string; /** g reiner Alkohol; null = Größe unbekannt */ g?: number | null; mg?: number; n?: number; rx?: true; /** Cannabis fast ohne THC */ cbd?: true; /** steht unter „Trinken“ */ drink?: true; /** A390: alkoholfrei laut Kennzeichnung (bis 0,5 % vol) – zählt nirgends, nur für die Warnung beim Mischen */ low?: true }

/** g reiner Alkohol: ml × % × 0,8 */
export const grams = (ml: number, vol: number): number => (ml * vol * 0.8) / 100;
// Übliche Stärken in % vol. Bier, Wein und Spirituosen wie in der DGE-Grafik 2024; der Rest übliche Werte. Reihenfolge zählt.
const VOL: [RegExp, number][] = [
  [/alkoholfrei|ohne alkohol|malzbier|ingwerbier|root ?beer|0,0/i, 0], [/radler|alster\b|alsterwasser/i, 2.5], [/glühwein|glögg/i, 10], [/wein.?schorle/i, 6],
  [/bier\b|\bpils|weizen\b|hefeweizen|kölsch|\balt\b|\bipa\b|lager\b|\bale\b/i, 5], [/cider|apfelwein|äppel/i, 5], [/spritz|aperol|hugo\b/i, 8], [/sekt|prosecco|champagner|cava\b|crémant/i, 11], [/portwein|sherry|wermut/i, 18],
  [/wein\b|riesling|merlot|chardonnay|rosé/i, 12], [/likör|baileys/i, 20], [/schnaps|wodka|vodka|\bgin\b|\brum\b|whisk|\bkorn\b|tequila|cognac|weinbrand|obstler|grappa|ouzo|raki\b/i, 38], [/cocktail|long ?drink|mojito|caipirinha/i, 10],
];
/** A390: bis hierhin alkoholfrei (Kennzeichnung in Deutschland: höchstens 0,5 % vol) */
export const FREE_VOL = 0.5;
export const volOf = (name: string): number => VOL.find(([r]) => r.test(name))?.[1] ?? 0;
/** A377: Steht am eigenen Produkt ein Alkoholgehalt, gilt er (bei „< 0,5“ gerechnet mit 0,5 – lieber zu viel als zu wenig); sonst die Schätzung aus dem Namen */
export const volFor = (s: S, name: string, ref?: string): number => { const f = ref ? s.foods.find((x) => x.id === ref) : undefined; return f?.vol ? f.vol.v : volOf(name); };
// mg Koffein je ml: BfR (Kaffee, Espresso, Schwarztee, Cola, Energydrink) und AGES (Grüntee, Eistee); Cappuccino und Latte mit einem Espresso zu 30 ml
const KOFF: [RegExp, number][] = [
  [/koffeinfrei|entkoffeiniert|ohne koffein|malzkaffee|getreidekaffee/i, 0], [/espresso|ristretto/i, 80 / 60], [/cappuccino|flat white/i, 40 / 180], [/latte/i, 40 / 300], [/kaffee|coffee/i, 90 / 200],
  [/schwarzer tee|schwarztee|earl gr[ae]y|darjeeling|assam/i, 45 / 200], [/grüner tee|grüntee/i, 22 / 220], [/eistee/i, 14 / 250], [/energy/i, 80 / 250], [/cola\b/i, 35 / 330],
];
/** Getränk eines Eintrags und was darin ist, mit ml (null = Größe unbekannt). `meal` = Zutat eines Gerichts unter „Essen“ */
function partsIn(s: S, e: D.Entry): { name: string; ref?: string; ml: number | null; meal?: boolean }[] {
  const total = e.cat === 'trinken' ? D.gramsOf(s, e) : null;
  const adds = D.mixOpen(e) ? [...(e.adds ?? []), ...(D.mixedOf(e.ref) ?? [])] : (e.adds ?? []);
  const share = adds.reduce((a, x) => a + (x.part ?? 0), 0);
  // Gericht oder Mischung: Es zählt, welche Getränke drin sind, nicht der Name.
  const mixed = e.dish ?? s.foods.find((f) => f.id === e.ref)?.dish;
  const inside = (l: D.Piece[], meal: boolean) => l.filter((x) => x.wet).map((x) => ({ name: x.name!, ref: x.ref, ml: x.grams, meal }));
  return [
    ...(mixed ? inside(D.partsOf(s, e.ref, D.gramsOf(s, e), adds, e).slice(0, mixed.parts.length), e.cat === 'essen') : e.cat === 'trinken' ? [{ name: e.name, ref: e.ref, ml: total === null ? null : (total * Math.max(0, 100 - share)) / 100 }] : declared(s, e.ref) ? [{ name: e.name, ref: e.ref, ml: D.gramsOf(s, e) }] : []),
    ...adds.flatMap((a) => { const sub = s.foods.find((f) => f.id === a.ref && f.dish); if (sub) return inside(D.partsOf(s, undefined, total, [a]).slice(1), sub.cat === 'essen'); const one = a.part === undefined ? (a.unit === 'ml' ? 1 : (D.foodInfo(s, a.ref)?.gram(a.unit ?? '') ?? null)) : null; return [{ name: a.name, ref: a.ref, ml: a.part !== undefined ? (total === null ? null : (total * a.part) / 100) : one === null ? null : one * (a.amount ?? 0) }]; }),
  ];
}
const DRINKS = new Set(['essen', 'trinken']);
/** A377: Essen mit Alkohol laut Packung (z. B. Weinbrandbohnen) zählt – anders als Wein in einer selbst gekochten Soße */
function declared(s: S, ref: string | undefined): boolean { const f = ref ? s.foods.find((x) => x.id === ref) : undefined; return !!f && !f.dish && (f.vol?.v ?? 0) > 0; }
/** Was ein Eintrag unter „Essen“ oder „Trinken“ an Alkohol und Koffein enthält */
export function fromEntry(s: S, e: D.Entry): Use[] {
  if (!DRINKS.has(e.cat)) return [];
  const parts = partsIn(s, e); const at = { id: e.id, day: e.day, time: e.time, name: e.name, drink: true as const };
  // Wein in der Soße zählt nicht (Enrico 17.12. 19:21): Wie viel nach dem Kochen übrig ist, lässt sich nicht bestimmen. Gemischte Getränke zählen.
  const alk = parts.filter((x) => !x.meal && volFor(s, x.name, x.ref) > 0); const out: Use[] = [];
  // A390 (Enrico 19.12. 10:34): Bis 0,5 % vol ist ein Getränk alkoholfrei – zählt nicht als Alkohol, sonst bräche schon alkoholfreies Bier (oder Apfelsaft) den Tag ohne Alkohol
  const strong = alk.filter((x) => volFor(s, x.name, x.ref) > FREE_VOL);
  const sum = (l: typeof alk) => (l.some((x) => x.ml === null) ? null : l.reduce((a, x) => a + grams(x.ml!, volFor(s, x.name, x.ref)), 0));
  if (strong.length) out.push({ ...at, group: 'alk', g: sum(strong) });
  else if (alk.length) out.push({ ...at, group: 'alk', g: sum(alk), low: true });
  const own = D.entryExtras(s, e).find((x) => x.id === 'koffein' && x.unit === 'mg')?.v;
  const mg = own ?? parts.reduce((a, x) => a + (x.ml ?? 0) * (KOFF.find(([r]) => r.test(x.name))?.[1] ?? 0), 0);
  if (mg >= 1) out.push({ ...at, group: 'koff', mg });
  return out;
}
export const gramsIn = (h: Pick<Habit, 'ml' | 'vol' | 'n'>): number | null => (h.ml && h.vol ? grams(h.ml, h.vol) * (h.n ?? 1) : null);
/**
 * Fast reines CBD (Enrico 17.12. 16:57): THC angegeben und höchstens 0,3 %, die Grenze für Nutzhanf im Konsumcannabisgesetz (§ 1 Nr. 9 KCanG), dazu CBD.
 * CBD macht nach der WHO (40. Expertenausschuss 2018) nicht abhängig – also kein Hinweis und kein ASSIST. Ohne Angabe zum THC gilt es als normales Cannabis.
 */
export const isCbd = (h: Pick<Habit, 'group'> & H.Weed): boolean => h.group === 'can' && h.thc !== undefined && h.thc <= 0.3 && (h.cbd ?? 0) > h.thc;
const fromHabit = (h: Habit): Use => ({ id: h.id, day: h.day, time: h.time, group: h.group, name: h.str ? `${h.name} ${h.str}` : h.name, /* A398: Stärke gehört im Bericht zum Namen */ ...(h.n !== undefined ? { n: h.n } : {}), ...(h.rx ? { rx: true as const } : {}), ...(isCbd(h) ? { cbd: true as const } : {}), ...(h.group === 'alk' ? { g: gramsIn(h), ...(h.vol !== undefined && h.vol <= FREE_VOL ? { low: true as const } : {}) } : {}), ...(h.group === 'koff' ? { mg: (h.mg ?? 0) * (h.n ?? 1) } : {}) });
/** Alles mit Alkohol, Koffein usw., auch Alkoholfreies. Ohne Einwilligung: nichts. */
const allUses = (s: S, p: D.Profile): Use[] => (agreed(p) ? [...(p.habits ?? []).map(fromHabit), ...p.entries.flatMap((e) => fromEntry(s, e))] : []);
/**
 * A401 (Doc A399 MB4/MB7): einmal Genommenes aus dem Bereich „Medikamente“ – nur mit der Medikamenten-Einwilligung, ohne `NOT_MIXED`.
 * Eigene Kennungen, deshalb nie doppelt mit den Gewohnheiten (ein umgezogener Eintrag steht nur noch hier, MB6).
 */
export const onceUses = (p: D.Profile): Use[] => onceOf(p).filter((x) => !NOT_MIXED.includes(x.group)).map((x): Use => ({ id: x.id, day: x.day, time: x.time, group: x.group as GroupId, name: onceTitle(x) || groupOf(x.group).name, ...(x.rx ? { rx: true as const } : {}) }));
/** Alles, was zählt – ohne Alkoholfreies (`low`, A390). Gewohnheiten nur mit ihrer, Medikamente nur mit ihrer Einwilligung (A401). */
const KEPT = new WeakMap<D.Profile, { sig: readonly unknown[]; l: Use[] }>();
/** A446: je Stand des Profils einmal gerechnet – mit einem Jahr Einträgen kostete jeder Aufruf spürbar Zeit. Die Liste nie verändern (`filter`, `slice`, nie `sort` am Ort). */
export function usesOf(s: S, p: D.Profile): Use[] {
  const sig = [s.foods, p.entries, p.entries.length, p.habits, p.habits?.length, p.habitSet, p.meds, p.meds?.once?.length]; const k = KEPT.get(p);
  if (k && k.sig.every((x, i) => x === sig[i])) return k.l;
  const l = [...allUses(s, p).filter((x) => !x.low), ...onceUses(p)]; KEPT.set(p, { sig, l }); return l;
}
/** A401 (Doc A399 MB4): Medikamente mit derselben ruhigen Einordnung wie bisher bei den Gewohnheiten – nie Verordnetes (`rateOf`) */
export const MED_RATED: GroupId[] = ['benzo', 'opi', 'kombi', 'schmerz', 'nase'];
/** Alle Medikamente aus beiden Stellen (Gewohnheiten bis zum Umzug, Bereich „Medikamente“) */
export const medUses = (s: S, p: D.Profile): Use[] => usesOf(s, p).filter((x) => groupOf(x.group).med);
/**
 * A375 (Doc A374, M6): Die Warnung beim Mischen liest auch abgehakte Medikamente (mit ihrer Art, z. B. Schlafmittel). Mit der Einwilligung
 * für Medikamente liest sie dafür auch Alkohol unter „Trinken“ – nur für diese Warnung, gezählt oder gespeichert wird dabei nichts.
 */
export function mixUses(s: S, p: D.Profile): Use[] {
  // A390: Alkoholfreies (bis 0,5 % vol) bleibt in der Warnung – bei manchen Mitteln zählt auch so wenig (Schutzregel Doc A362)
  if (!medsOk(p)) return allUses(s, p);
  const meds = (p.meds?.takes ?? []).filter((x) => !x.gone).flatMap((x): Use[] => { const m = medOf(p, x.med); return m && !NOT_MIXED.includes(m.group ?? '') ? [{ id: x.id, day: x.day, time: x.time, group: (m.group ?? 'med') as GroupId, name: m.name, rx: true }] : []; });
  // A400 (Doc A399 MB7): einmal Genommenes aus dem Medikamenten-Bereich – immer dabei, auch während des Umzugs aus den Gewohnheiten
  return [...(agreed(p) ? allUses(s, p) : p.entries.flatMap((e) => fromEntry(s, e)).filter((x) => x.group === 'alk')), ...meds, ...onceUses(p)];
}

// ---------------------------------------------------------------- Mischen (feste Schutzregel, nicht abschaltbar)
/** Dämpfen alle die Atmung */
const DAMP: GroupId[] = ['alk', 'benzo', 'opi', 'ghb', 'gaba', 'antih', 'psych']; // A410: dämpfende Arten dazu
export interface Mix { names: string[]; rx: boolean }
/** Zwei davon am selben Tag oder am Vortag; `add` = gerade im Fenster, auch der Tag danach zählt (nachgetragen) */
export function mixOf(l: Use[], day: string, add?: { group: GroupId; rx?: boolean }): Mix | null {
  if (add && !DAMP.includes(add.group)) return null;
  const from = D.addDays(day, -1), to = add ? D.addDays(day, 1) : day;
  const near = l.filter((x) => DAMP.includes(x.group) && x.day >= from && x.day <= to);
  if (!add && !near.some((x) => x.day === day)) return null;
  const has = new Set([...near.map((x) => x.group), ...(add ? [add.group] : [])]);
  return has.size > 1 ? { names: DAMP.filter((g) => has.has(g)).map((g) => groupOf(g).name), rx: near.some((x) => x.rx) || !!add?.rx } : null;
}
export const listText = (l: string[]): string => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);

// ---------------------------------------------------------------- Einordnung
export interface Source { name: string; url: string }
const ABDA: Source = { name: 'ABDA, Stand Juli 2026', url: 'https://www.abda.de/fileadmin/user_upload/assets/Faktenblaetter/Faktenblatt_Arzneimittelmissbrauch.pdf' };
export const SOURCES = {
  alk: { name: 'DGE 2024, Grafik beim DKFZ', url: 'https://dkfz.de/fileadmin/user_upload/Krebspraevention/Download/pdf/Weitere_Publikationen/DGE_2024_Empfehlung_Alkoholkonsum_Grafik.pdf' },
  dhs: { name: 'Deutsche Hauptstelle für Suchtfragen (DHS)', url: 'https://www.der-paritaetische.de/fileadmin/user_upload/Schwerpunkte/Kindertagesbetreuung/kita/doc/DHS_Empfehlungen_zum_Umgang_mit_Alkohol.pdf' },
  free: { name: 'Ärztekammer Nordrhein nach DHS', url: 'https://www.aekno.de/fileadmin/user_upload/aekno/downloads/2026/flyer-alkohol-praevention-2026-01.pdf' },
  koff: { name: 'BfR und EFSA', url: 'https://www.bfr.bund.de/fragen-und-antworten/thema/fragen-und-antworten-zu-koffein-und-koffeinhaltigen-lebensmitteln-einschliesslich-energy-drinks/' },
  can: { name: 'BZgA, Tipps zur Risikominderung', url: 'https://shop.bzga.de/pdf/33222001.pdf' },
  cbd: { name: 'WHO 2018', url: 'https://www.who.int/news/item/13-09-2018-40th-ecdd-news-briefing' },
  schmerz: ABDA, kombi: ABDA, opi: ABDA, nase: ABDA,
  benzo: { name: 'Deutsches Ärzteblatt', url: 'https://www.aerzteblatt.de/archiv/benzodiazepine-hohes-abhaengigkeitsrisiko-0aa6712d-4694-4b3c-b44e-60a5d4a8de1f' },
} satisfies Record<string, Source>;
/** `level` 0 = nur Auskunft, ab 1 ein Hinweis, 2 = deutlicher */
export interface Rate { level: 0 | 1 | 2 | 3; word: string; text: string; source?: Source }
export const ASK = 'Sprich mit deiner Praxis oder Apotheke.';
export const NOT_SUDDEN = { alk: 'Hör nach längerem, starkem Trinken nicht plötzlich auf, das kann lebensgefährlich werden. Aufhören nur mit ärztlicher Begleitung. Bei Krampfanfall, starker Verwirrtheit oder Halluzinationen 112 rufen.', benzo: 'Setz es nicht plötzlich ab. Aufhören nur mit ärztlicher Begleitung. Bei Krampfanfall, starker Verwirrtheit oder Halluzinationen 112 rufen.', opi: 'Setz es nicht plötzlich ab. Aufhören nur mit ärztlicher Begleitung.' };
export const LESS = 'Weniger ist immer besser.';

const back = (day: string, n: number) => D.addDays(day, 1 - n);
const within = (l: Use[], g: GroupId, day: string, n: number) => { const from = back(day, n); return l.filter((x) => x.group === g && x.day >= from && x.day <= day); };
export const daysWith = (l: Use[], g: GroupId, day: string, n: number): number => new Set(within(l, g, day, n).map((x) => x.day)).size;
/** Tage am Stück bis `day`; steht heute noch nichts da, zählt die Reihe bis gestern */
export function streak(l: Use[], g: GroupId, day: string): number {
  const has = new Set(l.filter((x) => x.group === g).map((x) => x.day)); let d = has.has(day) ? day : D.addDays(day, -1); let n = 0;
  while (has.has(d)) { n++; d = D.addDays(d, -1); }
  return n;
}
export const alkWeek = (l: Use[], day: string): { g: number; open: number } => { const x = within(l, 'alk', day, 7); return { g: x.reduce((a, y) => a + (y.g ?? 0), 0), open: x.filter((y) => y.g === null).length }; };
/** Koffein am Tag und höchstens auf einmal (innerhalb einer Stunde) */
export function koffDay(l: Use[], day: string): { day: number; once: number } {
  const x = l.filter((y) => y.group === 'koff' && y.day === day); const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return { day: x.reduce((a, y) => a + (y.mg ?? 0), 0), once: Math.max(0, ...x.map((y) => (y.time ? x.filter((z) => z.time && min(z.time) >= min(y.time) && min(z.time) < min(y.time) + 60).reduce((a, z) => a + (z.mg ?? 0), 0) : (y.mg ?? 0)))) };
}
export const young = (p: Pick<D.Profile, 'base'>, year = new Date().getFullYear()): boolean => !!p.base.birthYear && year - p.base.birthYear < 19;
const alkLevel = (g: number): 0 | 2 | 3 => (g > 81 ? 3 : g >= 27 ? 2 : 0);
const often = (n: number, m: number) => `An ${n} von ${m} Tagen eingetragen.`;

/** Stand eines Stoffs am Ende von `day`; null = nichts dazu zu sagen */
export function rateOf(p: D.Profile, l: Use[], g: GroupId, day: string): Rate | null {
  const month = within(l, g, day, 30);
  if (!month.length) return null;
  if (groupOf(g).med && month.some((x) => x.rx)) return { level: 0, word: '', text: `Ärztlich verordnet: ${ASK}` };
  if (p.habitSet?.plain) return null;
  if (g === 'ghb' || g === 'droge') return { level: 1, word: '', text: 'Eine sichere Menge gibt es nicht, deshalb nennt ES-zen auch keine. Zum Einschätzen gibt es den Fragebogen ASSIST.' };
  if (young(p)) return { level: 0, word: '', text: g === 'alk' ? 'Die Stufen gelten nur für Erwachsene. Jugendliche sollen nach der DGE ganz auf Alkohol verzichten.' : 'Die Grenzen gelten nur für Erwachsene.', ...(g === 'alk' ? { source: SOURCES.alk } : {}) };
  switch (g) {
    case 'alk': {
      const w = alkWeek(l, day); if (!within(l, g, day, 7).length) return null;
      const lv = alkLevel(w.g); const sum = `Rund ${de(Math.round(w.g))} g reiner Alkohol in 7 Tagen${w.open ? `, ${w.open === 1 ? 'ein Getränk' : `${w.open} Getränke`} ohne bekannte Größe nicht mitgerechnet` : ''}.`;
      if (lv === 3) return { level: 3, word: 'riskant', text: `${sum} Über 81 g gilt als riskant. Sprich mit deiner Praxis darüber. ${NOT_SUDDEN.alk}`, source: SOURCES.alk };
      if (lv === 2) return { level: 2, word: 'moderates Risiko', text: `${sum} Von 27 bis 81 g spricht man von einem moderaten Risiko. ${LESS}`, source: SOURCES.alk };
      return { level: 0, word: w.g ? 'risikoarm' : '', text: `${sum} ${w.g ? 'Unter 27 g gilt das Risiko als gering, aber nicht als null. ' : ''}${LESS}`, source: SOURCES.alk };
    }
    case 'koff': {
      const k = koffDay(l, day); if (!k.day) return null;
      const high = k.day > 400 ? 'Über 400 mg am Tag' : k.once > 200 ? 'Über 200 mg auf einmal' : '';
      return { level: high ? 1 : 0, word: high ? 'über dem Richtwert' : '', text: `Geschätzt ${de(Math.round(k.day / 5) * 5)} mg Koffein an diesem Tag.${high ? ` ${high} ist mehr, als für gesunde Erwachsene als unbedenklich gilt.` : ' Für gesunde Erwachsene gelten bis 400 mg am Tag und 200 mg auf einmal als unbedenklich.'} Schwanger oder stillend sind es 200 mg am Tag.`, source: SOURCES.koff };
    }
    case 'schmerz': case 'kombi': case 'opi': {
      const limit = g === 'schmerz' ? 15 : 10; const n = daysWith(l, g, day, 30); const long = [30, 60].every((x) => daysWith(l, g, D.addDays(day, -x), 30) >= limit);
      const stop = g === 'opi' ? ` ${NOT_SUDDEN.opi}` : '';
      if (n < limit) return { level: 0, word: '', text: `${often(n, 30)} Für Dosis und Dauer gilt die Packungsbeilage.` };
      return { level: long ? 2 : 1, word: 'sehr häufig', text: `${often(n, 30)} Ab ${limit} Tagen im Monat${long ? ', und das seit drei Monaten,' : ' über drei Monate'} können die Mittel selbst Kopfschmerzen auslösen. ${ASK}${stop}`, source: ABDA };
    }
    case 'nase': { const n = streak(l, g, day); return n > 7 ? { level: 1, word: 'länger als empfohlen', text: `${de(n)} Tage am Stück. Abschwellende Sprays sind für höchstens 7 Tage gedacht, danach kann die Nase ohne Spray verstopfen. ${ASK}`, source: ABDA } : { level: 0, word: '', text: often(daysWith(l, g, day, 30), 30) }; }
    case 'benzo': { const n = streak(l, g, day); return n >= 14 ? { level: 2, word: 'Gewöhnung möglich', text: `${de(n)} Tage am Stück. Etwa ab 14 Tagen gewöhnt sich der Körper daran. ${ASK} ${NOT_SUDDEN.benzo}`, source: SOURCES.benzo } : { level: 0, word: '', text: `${often(daysWith(l, g, day, 30), 30)} Für Dosis und Dauer gilt die Packungsbeilage.` }; }
    case 'nik': case 'vape': { const w = within(l, g, day, 7); if (!w.length) return null; const n = w.reduce((a, x) => a + (x.n ?? 1), 0); return { level: 0, word: '', text: `${de(n)} in 7 Tagen. ${g === 'nik' ? 'Eine unbedenkliche Menge gibt es beim Rauchen nicht.' : 'Eine amtliche Grenze gibt es dafür nicht.'}` }; }
    case 'can': if (month.every((x) => x.cbd)) return { level: 0, word: '', text: 'Nur Cannabis mit höchstens 0,3 % THC, also fast reines CBD. Das macht nach der WHO nicht abhängig. Nimmst du Medikamente, frag in der Apotheke, ob es sich verträgt.', source: SOURCES.cbd }; l = l.filter((x) => !x.cbd); return { level: 0, word: '', text: `An ${daysWith(l, g, day, 7)} von 7 Tagen eingetragen. Eine amtliche Grenze gibt es nicht. Je häufiger, desto größer das Risiko.`, source: SOURCES.can };
    default: return { level: 0, word: '', text: often(daysWith(l, g, day, 30), 30) };
  }
}

// ---------------------------------------------------------------- Hinweise von selbst (S7): je einmal, direkt am Eintrag
export interface Hint { key: string; group: GroupId; title: string; text: string; source?: Source; /** Eintrag, unter dem er steht */ at: string; help?: true }
/** In den letzten 7 Tagen deutlich öfter als in den vier Wochen davor – nur, wenn es die vier Wochen überhaupt gibt */
export function oftener(l: Use[], g: GroupId, day: string): { now: number; before: number } | null {
  const mine = l.filter((x) => x.group === g); const first = l.reduce((a, x) => (x.day < a ? x.day : a), day);
  if (first > D.addDays(day, -34)) return null;
  const now = daysWith(mine, g, day, 7); const before = daysWith(mine, g, D.addDays(day, -7), 28) / 4;
  return now >= 3 && now >= before + 2 ? { now, before } : null;
}
export const gapDays = (a: string, b: string) => Math.round((D.dayDate(b).getTime() - D.dayDate(a).getTime()) / 864e5);
export function hintsOf(p: D.Profile, all: Use[], day: string): Hint[] {
  const l = all.filter((x) => !x.cbd);
  if (p.habitSet?.plain || young(p)) return [];
  const seen = p.habitSet?.seen ?? {}; const out: Hint[] = [];
  for (const g of new Set(l.filter((x) => x.day === day).map((x) => x.group))) {
    const mine = l.filter((x) => x.day === day && x.group === g);
    if (groupOf(g).med && within(l, g, day, 30).some((x) => x.rx)) continue; // Verordnetes bleibt Sache der Praxis
    const at = [...mine].sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).at(-1)!.id;
    const r = rateOf(p, l, g, day); const key = r && `${g}:${r.level}`;
    if (r && r.word && r.level > 0 && g !== 'ghb' && g !== 'droge') {
      const ack = seen[key!]; let show = !ack;
      // Neu ist eine Stufe erst wieder, wenn sie seit dem Lesen einmal unterschritten war; Koffein zählt je Tag, dort reicht einmal in vier Wochen
      if (ack && ack < day) { const n = gapDays(ack, day); if (g === 'koff') show = n > 28; else for (let i = 1; i < Math.min(n, 120) && !show; i++) show = (rateOf(p, l, g, D.addDays(day, -i))?.level ?? 0) < r.level; }
      if (show) { out.push({ key: key!, group: g, title: `${groupOf(g).name}: ${r.word}`, text: r.text, source: r.source, at, ...(r.level > 1 ? { help: true as const } : {}) }); continue; }
    }
    const o = g === 'ghb' || g === 'droge' || g === 'eigen' || g === 'med' ? null : oftener(l, g, day); const ack = seen[`mehr:${g}`];
    if (o && (!ack || gapDays(ack, day) > 28)) out.push({ key: `mehr:${g}`, group: g, title: `${groupOf(g).name}: öfter als sonst`, text: `In den letzten 7 Tagen an ${o.now} Tagen, in den vier Wochen davor im Schnitt an ${de(Math.round(o.before * 10) / 10)}. Vielleicht magst du kurz darauf schauen.`, at });
  }
  return out;
}
/** Gelesen: auch die Stufen darunter – beim Zurückgehen meldet sich nichts */
export const ack = (p: D.Profile, h: Hint, day: string): Record<string, string> => { const [g, n] = h.key.split(':'); const l = Number(n); return { ...p.habitSet?.seen, [h.key]: day, ...(l ? Object.fromEntries(Array.from({ length: l }, (_, i) => [`${g}:${i + 1}`, day])) : {}) }; };

// ---------------------------------------------------------------- Text
/** Was an THC drin ist, in mg; wie viel davon wirkt, hängt davon ab, wie man es nimmt */
export const thcIn = (h: H.Weed & Pick<Habit, 'n'>): number | null => (h.gr && h.thc ? h.gr * h.thc * 10 * (h.n ?? 1) : null);
export const weedText = (h: H.Weed & Pick<Habit, 'n'>): string => { const mg = thcIn(h); return [h.gr ? `je ${de(h.gr)} g` : '', h.thc !== undefined ? `THC ${de(h.thc)} %` : '', h.cbd !== undefined ? `CBD ${de(h.cbd)} %` : '', mg ? `rund ${de(Math.round(mg))} mg THC` : ''].filter(Boolean).join(', '); };
/** 330 → „0,33 l“, 20 → „2 cl“ */
export const sizeText = (ml: number): string => (ml < 100 ? `${de(ml / 10)} cl` : `${de(ml / 1000)} l`);
export function habitAmount(h: Habit): string {
  const g = groupOf(h.group);
  if (h.dose?.trim()) return h.dose.trim();
  if (!g.unit || h.n === undefined) return '';
  return `${de(h.n)} ${h.n <= 1 ? g.unit[0] : g.unit[1]}`;
}

/** Stoffe der letzten 30 Tage in der Reihenfolge der Liste; `span` = längerer Zeitraum im Überblick (A446: im Jahr fehlte sonst alles, was älter als 30 Tage ist) */
export const groupsIn = (l: Use[], day: string, order: GroupId[], span = 30): GroupId[] => { const from = back(day, Math.max(30, span)); const have = new Set(l.filter((x) => x.day >= from && x.day <= day).map((x) => x.group)); return order.filter((g) => have.has(g)); };
