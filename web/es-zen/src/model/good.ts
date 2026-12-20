/**
 * A381 (F-282, Doc A380 „ES-zen: Was mir guttut“, GT1–GT9, Enrico 18.12.2026 14:56–14:58) – reine Logik, kein Browser.
 * Enrico 14:34: „eintragen können, wofür sie sind und wobei sie helfen … danach suchen können, wenn es uns schlecht geht … Lesson Learned,
 * was einem selbst guttut“; 14:58: „es könnte auch immer was zu Essen, ein Getränk, oder auch eine Aktivität, oder schlafen usw. sein“.
 * - GT1 (E3): eigene Sammlung „Was mir guttut“ – Essen, Getränk, Bewegung, Schlaf und Ruhe, Menschen, Spielregeln, Anderes – und Mittel
 *   aus dem Medikamenten-Plan. Je Eintrag Stichworte („hilft mir bei …“) und Erfahrungen mit Datum in eigenen Worten.
 * - GT2: Suche im Fenster „Wenn es zu viel wird“ (immer im Menü, nie gesperrt): Suchfeld und Stichwort-Knöpfe.
 * - GT3: Ein Treffer zeigt nur deine Worte mit Datum, bei Mitteln dazu Name, Stärke und „Wofür“ mit Quelle. Nie eine Menge, nie „nimm …“.
 * - GT4/GT5: Erst alles ohne Mittel, dann Nahrungsergänzung und Homöopathisches, dann Medikamente; Mittel, die abhängig machen können,
 *   immer zuletzt und mit festem Satz (`RISKY_NOTE`).
 * - GT6: keine Sterne, keine Punkte; „hat geholfen“ / „eher nicht“ nur als Wort und freiwillig, ohne Einfluss auf die Reihenfolge.
 * - GT7: Mittel gehören zur Medikamenten-Einwilligung (Erfahrungen und Stichworte liegen in `profile.meds`); alles andere in `profile.good`
 *   ohne Einwilligung. Abgleich ja, Teilen nie, verbundener Ordner nie.
 * ES-zen sagt selbst nie, dass etwas hilft: Es zeigt nur, was du eingetragen hast.
 */
import { fold } from './alias';
import { type Exp, type Med, type MedArea, type OnceTile, NOT_MIXED, cleanExps, cleanTags, medsOk, mergeById } from './meds';
import { syncInfo } from './medInfo';

export const GOOD_KINDS = [
  { id: 'essen', name: 'Essen' }, { id: 'trinken', name: 'Getränk' }, { id: 'bewegung', name: 'Bewegung und Aktivität' },
  { id: 'schlaf', name: 'Schlaf und Ruhe' }, { id: 'mensch', name: 'Menschen' }, { id: 'regel', name: 'Spielregel oder Satz' }, { id: 'anders', name: 'Etwas anderes' },
] as const;
export type GoodKind = (typeof GOOD_KINDS)[number]['id'];
export const kindName = (k: string): string => GOOD_KINDS.find((x) => x.id === k)?.name ?? 'Etwas anderes';
/** Vorschläge für Stichworte – eigene kommen dazu */
export const TAG_SUGGEST = ['Schlaf', 'Unruhe', 'Angst', 'Traurigkeit', 'Stress', 'Grübeln', 'Erschöpfung', 'Kopfschmerz', 'Schmerz', 'Magen', 'Einsamkeit', 'Wut'] as const;
export const HELP = [{ id: 'ja', name: 'hat geholfen' }, { id: 'nein', name: 'eher nicht' }] as const;
/** GT4: Arten, die abhängig machen können – nie oben, immer mit festem Satz */
export const RISKY: readonly string[] = ['benzo', 'opi', 'kombi', 'gaba', 'stim']; // A410: + Pregabalin/Gabapentin, Stimulanzien
export const RISKY_NOTE = 'Nur so, wie es verordnet ist. Bei Unsicherheit: Praxis oder Apotheke.';
/** Steht über der Suche – ES-zen bewertet nicht */
export const ONLY_YOURS = 'Hier steht nur, was du selbst eingetragen hast. ES-zen sagt nie, dass etwas hilft.';

export interface Good { id: string; name: string; kind: GoodKind; tags?: string[]; created: number; changed?: number; gone?: true }
export interface GoodArea { items?: Good[]; exps?: Exp[] }
interface P { good?: GoodArea; meds?: MedArea }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown, n: number): string | undefined => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined);
const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const pick = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const put = <X extends { id: string }>(l: X[] = [], x: X): X[] => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [...l, x]);

// ---------------------------------------------------------------- Sammlung (ohne Mittel)
export const goodsOf = (p: P): Good[] => (p.good?.items ?? []).filter((x) => !x.gone).sort((a, b) => a.name.localeCompare(b.name, 'de'));
export const goodOf = (p: P, id: string): Good | undefined => p.good?.items?.find((x) => x.id === id && !x.gone);
export const putGood = <T extends P>(p: T, x: Good): T => {
  const old = p.good?.items?.find((y) => y.id === x.id);
  const v = pick({ ...x, name: x.name.trim().slice(0, 80), tags: cleanTags(x.tags), changed: old ? Date.now() : undefined });
  return { ...p, good: pick({ ...p.good, items: put(p.good?.items, v) }) };
};
/** Gelöscht bleibt als Vermerk stehen, damit es im Abgleich ankommt; Rückgängig = `putGood` mit dem alten Stand */
export const dropGood = <T extends P>(p: T, id: string): T => ({ ...p, good: pick({ ...p.good, items: (p.good?.items ?? []).map((x) => (x.id === id ? { id: x.id, name: x.name, kind: x.kind, created: x.created, changed: Date.now(), gone: true as const } : x)) }) });

// ---------------------------------------------------------------- Mittel: Stichworte am Mittel, Erfahrungen im Bereich Medikamente (GT7)
// A410 (Doc A409b W4): Erfahrungen und „Hilft auch bei“ auch an eigenen Medikamenten-Kacheln
const isMed = (p: P, of: string) => !!p.meds?.list?.some((m) => m.id === of) || !!p.meds?.tiles?.some((t) => t.id === of);
export function setMedTags<T extends P>(p: T, med: string, tags: string[]): T {
  if (!medsOk(p) || (!p.meds?.list && !p.meds?.tiles)) return p;
  const put = <X extends { id: string; tags?: string[] }>(m: X): X => (m.id === med ? pick({ ...syncInfo({ ...m, tags: cleanTags(tags) }), changed: Date.now() }) : m);
  return { ...p, meds: { ...p.meds, ...(p.meds.list ? { list: p.meds.list.map(put) } : {}), ...(p.meds.tiles ? { tiles: p.meds.tiles.map(put) } : {}), changed: Date.now() } };
}

// ---------------------------------------------------------------- Erfahrungen (beide Arten)
const expList = (p: P, of: string): Exp[] => (isMed(p, of) ? (medsOk(p) ? p.meds?.exps : undefined) : p.good?.exps) ?? [];
/** Neueste zuerst */
export const expsOf = (p: P, of: string): Exp[] => expList(p, of).filter((x) => x.of === of && !x.gone).sort((a, b) => b.day.localeCompare(a.day) || b.created - a.created);
export function putExp<T extends P>(p: T, x: Exp): T {
  const text = x.text.trim().slice(0, 2000); if (!text) return p;
  const old = expList(p, x.of).find((y) => y.id === x.id);
  // Nur zu einem Mittel im Plan oder einem Eintrag der Sammlung – nach dem Zurücknehmen landet nichts woanders
  if (!isMed(p, x.of) && !p.good?.items?.some((y) => y.id === x.of)) return p;
  if (isMed(p, x.of)) {
    if (!medsOk(p)) return p;
    const v = pick({ ...x, text, created: Math.max(x.created, (p.meds?.wiped ?? 0) + 1), changed: old ? Date.now() : undefined });
    return { ...p, meds: { ...p.meds, exps: put(p.meds?.exps, v), changed: Date.now() } };
  }
  const v = pick({ ...x, text, changed: old ? Date.now() : undefined });
  return { ...p, good: pick({ ...p.good, exps: put(p.good?.exps, v) }) };
}
export function dropExp<T extends P>(p: T, of: string, id: string): T {
  const gone = (l: Exp[] = []) => l.map((x) => (x.id === id ? { ...x, gone: true as const, changed: Date.now() } : x));
  if (isMed(p, of)) return medsOk(p) ? { ...p, meds: { ...p.meds, exps: gone(p.meds?.exps), changed: Date.now() } } : p;
  return { ...p, good: pick({ ...p.good, exps: gone(p.good?.exps) }) };
}

// ---------------------------------------------------------------- Suche (GT2–GT5)
export type Hit = { kind: 'good'; item: Good; exps: Exp[]; rank: 0 } | { kind: 'med'; med: Med; exps: Exp[]; rank: 1 | 2 | 3; risky: boolean };
/** Mittel mit eigener Erfahrung oder eigenen Stichworten – nur mit Einwilligung */
/** A410 (W4): eigene Kachel wie ein Mittel lesen – ohne Menge und Uhrzeit (die zeigt „Was mir guttut“ nie) */
export const tileMed = (t: OnceTile): Med => pick({ id: t.id, name: t.name, strength: t.str, group: t.group, fuer: t.fuer, tags: t.tags, lists: t.lists, herst: t.herst, dose: '', times: [], from: '', created: t.created, changed: t.changed }) as Med;
export const medsWithGood = (p: P): Med[] => (medsOk(p) ? [...(p.meds?.list ?? []), ...(p.meds?.tiles ?? []).map(tileMed)].filter((m) => !m.gone && (m.tags?.length || expsOf(p, m.id).length)) : []);
export const medRank = (m: Med): 1 | 2 | 3 => (m.group && RISKY.includes(m.group) ? 3 : m.group && NOT_MIXED.includes(m.group) ? 1 : 2);
/** Alles, wonach man in der Suche greifen kann, in fester Reihenfolge (GT5) */
export function allHits(p: P): Hit[] {
  const g: Hit[] = goodsOf(p).map((item) => ({ kind: 'good', item, exps: expsOf(p, item.id), rank: 0 }));
  const m: Hit[] = medsWithGood(p).map((med) => ({ kind: 'med', med, exps: expsOf(p, med.id), rank: medRank(med), risky: medRank(med) === 3 }));
  const last = (h: Hit) => h.exps[0]?.day ?? '';
  const name = (h: Hit) => (h.kind === 'good' ? h.item.name : h.med.name);
  // GT6: „hat geholfen“ ändert die Reihenfolge nicht – zuletzt Erlebtes zuerst, dann nach Namen
  return [...g, ...m].sort((a, b) => a.rank - b.rank || last(b).localeCompare(last(a)) || name(a).localeCompare(name(b), 'de'));
}
const tagsOfHit = (h: Hit): string[] => (h.kind === 'good' ? h.item.tags : h.med.tags) ?? [];
function hay(h: Hit): string {
  const own = [...tagsOfHit(h), ...h.exps.map((e) => e.text)];
  return fold((h.kind === 'good' ? [h.item.name, kindName(h.item.kind), ...own] : [h.med.name, h.med.wirk ?? '', h.med.fuer?.text ?? '', ...own]).join(' '));
}
/** Suche: alle Wörter müssen vorkommen; ein Stichwort muss genau dastehen. Ohne beides: alles */
export function findGood(p: P, q: string, tag?: string): Hit[] {
  const words = fold(q).split(' ').filter(Boolean); const t = tag ? fold(tag) : '';
  return allHits(p).filter((h) => (!t || tagsOfHit(h).some((x) => fold(x) === t)) && words.every((w) => hay(h).includes(w)));
}
/** Stichwort-Knöpfe: erst die benutzten (häufigste zuerst), dann die Vorschläge */
export function tagsInUse(p: P): string[] {
  const n = new Map<string, { t: string; c: number }>();
  for (const h of allHits(p)) for (const t of tagsOfHit(h)) { const k = fold(t); const o = n.get(k); n.set(k, { t: o?.t ?? t, c: (o?.c ?? 0) + 1 }); }
  return [...n.values()].sort((a, b) => b.c - a.c || a.t.localeCompare(b.t, 'de')).map((x) => x.t);
}
export const tagChoices = (p: P): string[] => { const used = tagsInUse(p); const have = new Set(used.map(fold)); return [...used, ...TAG_SUGGEST.filter((t) => !have.has(fold(t)))]; };

// ---------------------------------------------------------------- Prüfen und Zusammenführen
export function cleanGood(x: unknown): GoodArea | undefined {
  if (!isObj(x)) return undefined;
  const items = (Array.isArray(x.items) ? x.items : []).filter((o): o is Record<string, unknown> => isObj(o) && typeof o.id === 'string' && !!str(o.name, 80))
    .map((o) => pick({ id: o.id as string, name: str(o.name, 80)!, kind: (GOOD_KINDS.some((k) => k.id === o.kind) ? o.kind : 'anders') as GoodKind, tags: cleanTags(o.tags), created: num(o.created), changed: num(o.changed) || undefined, gone: o.gone === true ? (true as const) : undefined }) as Good);
  const exps = cleanExps(x.exps);
  return items.length || exps ? pick({ items: items.length ? items : undefined, exps }) : undefined;
}
export const mergeGood = (a: GoodArea = {}, b: GoodArea = {}): GoodArea => cleanGood({ items: mergeById(a.items, b.items), exps: mergeById(a.exps, b.exps) }) ?? {};

// ---------------------------------------------------------------- Vorschlag beim Befinden (A411, Doc A409b W8, Vorschlag B)
/**
 * Fester Bezug Befinden → Stichworte aus `TAG_SUGGEST` – nur feste Paare, nichts raten. Angenehmes Befinden (Ruhe und Kraft,
 * Freude und Nähe, hungrig, satt) steht nicht darin und bekommt keinen Vorschlag.
 */
export const MOOD_TAGS: Record<string, string[]> = {
  angespannt: ['Unruhe', 'Stress'], unruhig: ['Unruhe'], überfordert: ['Stress'], abgelenkt: [], gestresst: ['Stress'], nervös: ['Unruhe', 'Angst'], rastlos: ['Unruhe'], grübelnd: ['Grübeln'], 'unter Druck': ['Stress'], überreizt: ['Unruhe', 'Stress'],
  müde: ['Erschöpfung', 'Schlaf'], erschöpft: ['Erschöpfung'], antriebslos: ['Erschöpfung'], leer: ['Traurigkeit', 'Erschöpfung'], schwer: ['Traurigkeit'], kraftlos: ['Erschöpfung'], lustlos: [], gelangweilt: [],
  traurig: ['Traurigkeit'], einsam: ['Einsamkeit'], enttäuscht: ['Traurigkeit'], sehnsüchtig: ['Traurigkeit', 'Einsamkeit'], verletzt: ['Traurigkeit'], hilflos: ['Angst'], hoffnungslos: ['Traurigkeit'], niedergeschlagen: ['Traurigkeit'],
  ängstlich: ['Angst'], besorgt: ['Angst', 'Grübeln'], unsicher: ['Angst'], misstrauisch: [], erschrocken: ['Angst'], beschämt: [], schuldig: ['Grübeln'],
  gereizt: ['Wut', 'Stress'], wütend: ['Wut'], genervt: ['Wut'], frustriert: ['Wut'], ungeduldig: ['Unruhe'], eifersüchtig: [],
  Kopfschmerzen: ['Kopfschmerz', 'Schmerz'], Bauchschmerzen: ['Magen', 'Schmerz'], Rückenschmerzen: ['Schmerz'], verspannt: ['Schmerz', 'Stress'], übel: ['Magen'], schwindelig: [], appetitlos: ['Magen'], frierend: [], Herzklopfen: ['Unruhe', 'Angst'],
};
/** Befinden, bei dem zusätzlich „Wenn es zu viel wird“ angeboten wird */
export const MOOD_HALT: readonly string[] = ['hilflos', 'hoffnungslos', 'niedergeschlagen', 'überfordert', 'leer'];
export const MOOD_MAX = 4;
export const moodKey = (mood: string): string | undefined => Object.keys(MOOD_TAGS).find((k) => fold(k) === fold(mood));
/**
 * W8: Was dir bei diesem Befinden laut deinen eigenen Stichworten oder Erfahrungen schon gutgetan hat – in der Reihenfolge der Suche
 * (`allHits`: ohne Mittel zuerst). Mittel, die abhängig machen können (`RISKY`), werden hier nie vorgeschlagen, nur in der Suche gefunden.
 * Es zeigt nur eigene Worte, nie Menge oder Uhrzeit, und sagt nie, dass etwas hilft.
 */
export function moodHits(p: P, mood: string): Hit[] {
  const key = moodKey(mood); if (!key) return [];
  const word = fold(key); const want = new Set([word, ...MOOD_TAGS[key]!.map(fold)]);
  return allHits(p).filter((h) => !(h.kind === 'med' && h.risky))
    .filter((h) => tagsOfHit(h).some((t) => want.has(fold(t))) || h.exps.some((e) => fold(e.text).split(' ').includes(word)))
    .slice(0, MOOD_MAX);
}
