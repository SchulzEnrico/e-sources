/**
 * A439 (Enrico 21.12. 10:29 „Der Bericht stimmt nicht. Ich habe zopiclon viel öfter genommen und auch eingetragen … Das kommt davon,
 * weil wir die Namen geändert haben. Finde dafür eine Lösung. Ich will damit zum Arzt.“): gleiche Mittel zusammenzählen.
 * Bisher zählte jede Schreibweise für sich: „Zopiclon“, „Zopiclon 7,5 mg“ und „Zopiclon 7.5 mg“ standen als drei Mittel da, Einnahmen
 * „bei Bedarf“ aus dem Plan fehlten in der Zählung ganz.
 * Von selbst zusammen: gleicher Name, egal wie Stärke, Komma, Leerzeichen oder Groß- und Kleinschreibung geschrieben sind; die Stärken
 * stehen dann einzeln dahinter. Andere Namen NUR nach einem Ja (`meds.same`) – ES-zen rät nie, dass zwei Namen dasselbe Mittel sind.
 * Die Einträge selbst bleiben immer, wie sie eingetragen wurden.
 */
import { splitStr } from './habits';
import { MED_GROUPS, type MedArea, type Once, type Same, medLinesOf, medsOk, onceOf } from './meds';

type P = { meds?: MedArea; habits?: Parameters<typeof medLinesOf>[0]['habits'] };
const groupName = (g: string): string => MED_GROUPS.find((x) => x.id === g)?.name ?? '';
/** Gleicher Name heißt hier nicht gleiches Mittel (Arnika als Globuli, Salbe, Tropfen) – diese Arten zählen für sich */
const APART: readonly string[] = ['homoe', 'haut', 'nase', 'auge'];
const plain = (s: string | undefined): string => (s ?? '').replace(/μ/g, 'µ').replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
/** „7,5 mg“, „7.5mg“ und „7,50 mg“ sind dieselbe Stärke; „1.000“ bleibt, wie es ist (Tausenderpunkt oder Komma ist nicht zu erkennen) */
export const strKey = (s: string | undefined): string => plain(s).toLocaleLowerCase('de').replace(/\b(mcg|ug)\b/g, 'µg').replace(/\s/g, '').replace(/\d+(?:[.,]\d+)?/g, (n) => (/^\d{1,3}\.\d{3}$/.test(n) ? n : String(parseFloat(n.replace(',', '.')))));
/** Anzeige mit deutschem Komma */
export const strShow = (s: string | undefined): string => plain(s).replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2');
/** Name und Stärke getrennt, auch wenn beides im Namen steht */
const parts = (name: string, str: string | undefined, group: string): { name: string; str: string } => { const x = str ? { name: plain(name), str } : splitStr(plain(name)); return { name: x.name === groupName(group) ? '' : x.name, str: plain(x.str) }; };
/** Kennung eines Mittels; ohne Namen zählt die Art („~benzo“) */
export function nameKey(name: string, group: string, str?: string): string { const n = parts(name, str, group).name.toLocaleLowerCase('de'); return n ? (APART.includes(group) ? `${group}|${n}` : n) : `~${group}`; }

export interface Dose { day: string; time: string; group: string; name: string; str: string; dose?: string; rx?: true; /** Kennung, wie eingetragen */ key: string; /** Einnahme aus dem Plan zu einer Uhrzeit */ slot?: true }
/** Alles Genommene des Zeitraums: einmal Genommenes, noch nicht umgezogene Gewohnheiten und Einnahmen aus dem Plan */
export function dosesOf(p: P, days?: string[], on: (group: string) => boolean = () => true): Dose[] {
  if (!medsOk(p as never)) return [];
  const all = days ?? [...new Set([...onceOf(p as never), ...(p.habits ?? []), ...(p.meds?.takes ?? [])].map((x) => x.day))]; const span = new Set(all);
  const out: Dose[] = medLinesOf(p as never, all, on).map((x) => { const q = parts(x.name ?? '', x.str, x.group); return { day: x.day, time: x.time, group: x.group, ...q, ...(x.dose ? { dose: x.dose } : {}), ...(x.rx ? { rx: true as const } : {}), key: nameKey(x.name ?? '', x.group, x.str) }; });
  const med = new Map((p.meds?.list ?? []).map((m) => [m.id, m] as const));
  for (const t of p.meds?.takes ?? []) {
    const m = med.get(t.med); if (t.gone || !m || !span.has(t.day)) continue; const group = m.group ?? 'med';
    const then = [...(m.was ?? [])].sort((a, b) => a.until.localeCompare(b.until)).find((w) => w.until >= t.day); const str = (then ?? m).strength; // Stärke, die an dem Tag galt
    out.push({ day: t.day, time: t.time, group, ...parts(m.name, str, group), ...(t.dose ? { dose: t.dose } : {}), key: nameKey(m.name, group, str), ...(t.slot ? { slot: true as const } : {}) });
  }
  return out.sort((a, b) => (a.day + (a.time || '99')).localeCompare(b.day + (b.time || '99')));
}

// ---------------------------------------------------------------- Zusammengezählt, nur nach einem Ja
export const samesOf = (p: P): Same[] => (medsOk(p as never) ? (p.meds?.same ?? []) : []);
/** Wohin eine Kennung zählt; Ketten werden verfolgt, Kreise enden beim ersten Wiedersehen */
export function goalOf(l: Same[], key: string): { key: string; name?: string } {
  let at: { key: string; name?: string } = { key }; const seen = new Set([key]);
  for (;;) { const s = l.find((x) => x.from === at.key && x.is === 'yes'); if (!s || seen.has(s.to)) return at; seen.add(s.to); at = { key: s.to, name: s.name }; }
}
const put = <T extends P>(p: T, s: Same): T => { const l = p.meds?.same ?? []; return { ...p, meds: { ...p.meds, same: [...l.filter((x) => x.id !== s.id), s], changed: Date.now() } }; };
const make = (l: Same[], from: string, was: string, to: string, name: string, is: Same['is']): Same => { const old = l.find((x) => x.id === `s:${from}`); return { id: `s:${from}`, from, was, to, name, is, created: old?.created ?? Date.now(), changed: Date.now() }; };
export interface Named { key: string; name: string; group: string; days: string[] }
/** Ja: Einträge mit dieser Kennung zählen ab jetzt zu `to`. Zeigte `to` bisher hierher, dreht sich die Richtung um (sonst Kreis) */
export function joinSame<T extends P>(p: T, from: Named, to: Pick<Named, 'key' | 'name'>): T {
  if (!medsOk(p as never) || from.key === to.key) return p; let q = p;
  if (goalOf(samesOf(q), to.key).key === from.key) { const back = samesOf(q).find((x) => x.from === to.key); if (back) q = put(q, { ...back, is: 'no', changed: Date.now() }); }
  if (goalOf(samesOf(q), to.key).key === from.key) return p;
  return put(q, make(samesOf(q), from.key, from.name, to.key, to.name, 'yes'));
}
export const answerSame = <T extends P>(p: T, id: string, yes: boolean): T => { const s = samesOf(p).find((x) => x.id === id); return s ? put(p, { ...s, is: yes ? 'yes' : 'no', changed: Date.now() }) : p; };
/** Umbenannt und es gibt Einträge unter dem alten Namen: fragen, ob sie dazugehören – nie von selbst zusammenlegen */
export function askSame<T extends P>(p: T, old: { name: string; group: string; str?: string }, now: { name: string; group: string; str?: string }): T {
  const from = nameKey(old.name, old.group, old.str); const to = nameKey(now.name, now.group, now.str); const l = samesOf(p);
  if (!medsOk(p as never) || from === to || goalOf(l, from).key === goalOf(l, to).key || !dosesOf(p).some((x) => x.key === from)) return p;
  return put(p, make(l, from, parts(old.name, old.str, old.group).name || groupName(old.group), to, parts(now.name, now.str, now.group).name || groupName(now.group), 'ask'));
}
/** Offene Fragen – nur solange es Einträge unter dem alten Namen gibt */
export const asksOf = (p: P): Same[] => { const l = samesOf(p).filter((x) => x.is === 'ask'); if (!l.length) return l; const k = new Set(dosesOf(p).map((x) => x.key)); return l.filter((x) => k.has(x.from)); };
const nameOf = (l: Dose[]): string => l.at(-1)!.name || groupName(l.at(-1)!.group);
/** Alle Namen, wie eingetragen, mit ihren Tagen – die zuletzt genommenen zuerst */
export function namesOf(p: P): Named[] {
  const m = new Map<string, Dose[]>(); for (const x of dosesOf(p)) m.set(x.key, [...(m.get(x.key) ?? []), x]);
  return [...m].map(([key, l]) => ({ key, name: nameOf(l), group: l.at(-1)!.group, days: [...new Set(l.map((x) => x.day))].sort() })).sort((a, b) => b.days.at(-1)!.localeCompare(a.days.at(-1)!) || a.name.localeCompare(b.name, 'de'));
}

// ---------------------------------------------------------------- Bericht
const nDays = (n: number): string => `${n} ${n === 1 ? 'Tag' : 'Tagen'}`;
/**
 * „an … von … Tagen“ je Mittel – jeder Tag zählt einmal. Mittel, die es nur mit festen Uhrzeiten im Plan gibt, stehen dort mit „abgehakt“
 * und hier nicht noch einmal. Verschiedene Stärken stehen einzeln dahinter, ebenso, unter welchen anderen Namen eingetragen wurde.
 */
export function sameFacts(p: P, days: string[], on: (group: string) => boolean = () => true): string[] {
  const same = samesOf(p); const m = new Map<string, { name?: string; l: Dose[] }>();
  for (const x of dosesOf(p, days, on)) { const g = goalOf(same, x.key); const o = m.get(g.key) ?? { name: g.name, l: [] }; o.l.push(x); if (g.name) o.name = g.name; m.set(g.key, o); }
  return [...m].filter(([, o]) => o.l.some((x) => !x.slot)).map(([key, o]) => {
    const own = o.l.filter((x) => x.key === key); const group = (own.length ? own : o.l).at(-1)!.group; const name = own.length ? nameOf(own) : o.name ?? nameOf(o.l);
    const count = (l: Dose[]) => new Set(l.map((x) => x.day)).size;
    const strs = [...new Map(o.l.map((x) => [strKey(x.str), x.str])).entries()]; const one = strs.length === 1 && !!strs[0]![1];
    const doses = [...new Set(o.l.map((x) => x.dose?.trim()).filter(Boolean))] as string[]; const dose = doses.length === 1 ? (/^[\d.,/½¼ ]+$/.test(doses[0]!) ? `Menge ${doses[0]}` : doses[0]!) : '';
    const other = [...new Map(o.l.filter((x) => x.key !== key).map((x) => [x.key, x.name || groupName(x.group)])).values()].filter((x) => x !== name);
    const title = one ? `${name} ${strShow(strs[0]![1])}` : name;
    return `${title}${title !== groupName(group) ? ` (${groupName(group)})` : ''}${dose ? `, ${dose}` : ''}${o.l.every((x) => x.rx) ? ', ärztlich verordnet' : ''}: an ${count(o.l)} von ${days.length} Tagen`
      + (strs.length > 1 ? ` (${strs.map(([k, s]) => `${s ? strShow(s) : 'ohne Angabe der Stärke'} an ${nDays(count(o.l.filter((x) => strKey(x.str) === k)))}`).join(', ')})` : '')
      + (other.length ? `. Auch eingetragen als ${other.map((x) => `„${x}“`).join(', ')}` : '');
  });
}
/** Zusatz in „Tag für Tag“, wenn ein Eintrag zu einem anderen Namen zählt */
export const countsTo = (p: P, x: { name?: string; group: string; str?: string }): string => { const g = goalOf(samesOf(p), nameKey(x.name ?? '', x.group, x.str)); return g.name ? `, zählt zu ${g.name}` : ''; };

// ---------------------------------------------------------------- Nachtragen aus einer Datei
export interface Added { added: number; /** Tage, an denen das Mittel oder etwas derselben Art schon stand */ there: string[] }
/**
 * Einnahmen aus einer Übernahme-Datei (`into`). Nie doppelt: Steht an dem Tag schon dasselbe Mittel, bleibt der eigene Eintrag. Steht dort
 * etwas derselben Art unter anderem Namen, wird auch nichts dazugetragen, sondern gefragt, ob es dasselbe Mittel ist.
 * Die Einwilligung kommt nie aus der Datei.
 */
export function addOnces<T extends P>(p: T, l: Once[], putOne: (p: T, x: Once) => T): { p: T; r: Added } {
  const r: Added = { added: 0, there: [] }; if (!medsOk(p as never)) return { p, r }; let q = p;
  for (const x of l) {
    if (x.gone || (p.meds?.once ?? []).some((y) => y.id === x.id)) continue;
    const same = samesOf(q); const key = nameKey(x.name, x.group, x.str); const day = dosesOf(q, [x.day]).filter((y) => y.day === x.day);
    if (day.some((y) => goalOf(same, y.key).key === goalOf(same, key).key)) { r.there.push(x.day); continue; }
    const near = x.name ? day.find((y) => y.group === x.group && !same.some((z) => z.from === y.key && z.to === key && z.is === 'no')) : undefined; // schon verneint: ein anderes Mittel, also eintragen
    if (near) { r.there.push(x.day); q = askSame(q, { name: near.name, group: near.group, str: near.str }, x); continue; }
    q = putOne(q, x); r.added++;
  }
  return { p: q, r };
}
