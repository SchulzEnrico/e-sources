/**
 * A439 (Enrico 21.12. 10:29 „Der Bericht stimmt nicht. Ich habe zopiclon viel öfter genommen und auch eingetragen … Das kommt davon,
 * weil wir die Namen geändert haben. Finde dafür eine Lösung. Ich will damit zum Arzt.“): gleiche Mittel zusammenzählen.
 * Bisher zählte jede Schreibweise für sich: „Zopiclon“, „Zopiclon 7,5 mg“ und „Zopiclon 7.5 mg“ standen als drei Mittel da, Einnahmen
 * „bei Bedarf“ aus dem Plan fehlten in der Zählung ganz.
 * Von selbst zusammen: gleicher Name, egal wie Stärke, Komma, Leerzeichen oder Groß- und Kleinschreibung geschrieben sind; die Stärken
 * stehen dann einzeln dahinter. Andere Namen NUR nach einem Ja (`meds.same`) – ES-zen rät nie, dass zwei Namen dasselbe Mittel sind.
 * Die Einträge selbst bleiben immer, wie sie eingetragen wurden.
 * A440 (Enrico 21.12. 10:51 „Das steht da immernoch nicht richtig drin. Zink Zählt er ja auch nicht zusammen.“): im Bericht je Mittel EINE
 * Zeile – Plan und Genommenes standen getrennt da (`medFacts`). „7,5“ und „7,5 mg“ sind eine Stärke, „Magnesium 400“ ist Magnesium mit
 * Stärke, und bei fast gleichen Namen (Zink, Zinkorot) fragt ES-zen von selbst (`nearsOf`).
 */
import { splitStr } from './habits';
import { MED_GROUPS, type Med, type MedArea, type Once, type Same, medLinesOf, medsOk, onceOf } from './meds';

type P = { meds?: MedArea; habits?: Parameters<typeof medLinesOf>[0]['habits'] };
const groupName = (g: string): string => MED_GROUPS.find((x) => x.id === g)?.name ?? '';
/** Gleicher Name heißt hier nicht gleiches Mittel (Arnika als Globuli, Salbe, Tropfen) – diese Arten zählen für sich */
const APART: readonly string[] = ['homoe', 'haut', 'nase', 'auge'];
const plain = (s: string | undefined): string => (s ?? '').replace(/μ/g, 'µ').replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
/** „7,5 mg“, „7.5mg“ und „7,50 mg“ sind dieselbe Stärke; „1.000“ bleibt, wie es ist (Tausenderpunkt oder Komma ist nicht zu erkennen) */
export const strKey = (s: string | undefined): string => plain(s).toLocaleLowerCase('de').replace(/\b(mcg|ug)\b/g, 'µg').replace(/\s/g, '').replace(/\d+(?:[.,]\d+)?/g, (n) => (/^\d{1,3}\.\d{3}$/.test(n) ? n : String(parseFloat(n.replace(',', '.')))));
/** Anzeige mit deutschem Komma und Abstand vor der Einheit */
export const strShow = (s: string | undefined): string => plain(s).replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2').replace(/(\d)(?=(?:mg|µg|mcg|ug|g|ml)(?![\p{L}\d]))/giu, '$1 ');
const NUM = '\\d+(?:[.,]\\d+)?'; const UNIT = '\\s?(?:mg|µg|mcg|g|ml)';
/** „Foster 200 µg + 6 µg“: mehrere Stärken am Ende gehören zusammen */
const MORE_STR = new RegExp(`^(.*?\\S)\\s+(${NUM}(?:${UNIT})?(?:\\s?[+/]\\s?${NUM}(?:${UNIT})?)+)$`, 'i');
/** „Magnesium 400“, „Zopiclon 7,5“: Zahl ohne Einheit am Ende. Nicht bei „Vitamin B 12“, „Coenzym Q 10“, „Omega 3“ – dort gehört sie zum Namen */
const BARE_STR = /^((?:.*\s)?\S*\p{L}{2}\S*)\s+(\d{2,}(?:[.,]\d+)?|\d+[.,]\d+)$/u;
const split = (t: string): { name: string; str?: string } => { const m = MORE_STR.exec(t); if (m) return { name: m[1]!, str: m[2]! }; const x = splitStr(t); if (x.str) return x; const b = BARE_STR.exec(t); return b ? { name: b[1]!, str: b[2]! } : x; };
const bare = (k: string): boolean => /^\d+(\.\d+)?$/.test(k);
/** Name und Stärke getrennt, auch wenn beides im Namen steht (oder die Stärke in beiden Feldern) */
export const partsOf = (name: string, str: string | undefined, group: string): { name: string; str: string } => { const x = split(plain(name)); const own = plain(str); const two = own && !(x.str && bare(strKey(own))) ? own : x.str ?? own; return { name: x.name === groupName(group) ? '' : x.name, str: plain(two) }; };
/** Schreibweise des Namens: Groß und klein, Bindestrich, Punkt am Ende zählen nicht */
const keyName = (n: string): string => split(plain(n.normalize('NFC'))).name.toLocaleLowerCase('de').replace(/[-–]/g, ' ').replace(/\.(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
/** Kennung eines Mittels; ohne Namen zählt die Art („~benzo“) */
export function nameKey(name: string, group: string, str?: string): string { const n = keyName(partsOf(name, str, group).name); return n ? (APART.includes(group) ? `${group}|${n}` : n) : `~${group}`; }
/** Kennungen aus A439 in die heutige Schreibweise bringen – sonst wäre eine gegebene Antwort verloren */
const reKey = (k: string): string => { if (k.startsWith('~')) return k; const g = APART.find((x) => k.startsWith(`${x}|`)); return g ? `${g}|${keyName(k.slice(g.length + 1))}` : keyName(k); };

export interface Dose { day: string; time: string; group: string; name: string; str: string; dose?: string; rx?: true; /** Kennung, wie eingetragen */ key: string; /** Einnahme aus dem Plan zu einer Uhrzeit */ slot?: true }
/** Alles Genommene des Zeitraums: einmal Genommenes, noch nicht umgezogene Gewohnheiten und Einnahmen aus dem Plan */
export function dosesOf(p: P, days?: string[], on: (group: string) => boolean = () => true): Dose[] {
  if (!medsOk(p as never)) return [];
  const all = days ?? [...new Set([...onceOf(p as never), ...(p.habits ?? []), ...(p.meds?.takes ?? [])].map((x) => x.day))]; const span = new Set(all);
  const out: Dose[] = medLinesOf(p as never, all, on).map((x) => { const q = partsOf(x.name ?? '', x.str, x.group); return { day: x.day, time: x.time, group: x.group, ...q, ...(x.dose ? { dose: x.dose } : {}), ...(x.rx ? { rx: true as const } : {}), key: nameKey(x.name ?? '', x.group, x.str) }; });
  const med = new Map((p.meds?.list ?? []).map((m) => [m.id, m] as const));
  for (const t of p.meds?.takes ?? []) {
    const m = med.get(t.med); if (t.gone || !m || !span.has(t.day)) continue; const group = m.group ?? 'med';
    const then = [...(m.was ?? [])].sort((a, b) => a.until.localeCompare(b.until)).find((w) => w.until >= t.day); const str = (then ?? m).strength; // Stärke, die an dem Tag galt
    out.push({ day: t.day, time: t.time, group, ...partsOf(m.name, str, group), ...(t.dose ? { dose: t.dose } : {}), key: nameKey(m.name, group, str), ...(t.slot ? { slot: true as const } : {}) });
  }
  return out.sort((a, b) => (a.day + (a.time || '99')).localeCompare(b.day + (b.time || '99')));
}

// ---------------------------------------------------------------- Zusammengezählt, nur nach einem Ja
export const samesOf = (p: P): Same[] => (medsOk(p as never) ? (p.meds?.same ?? []).map((x) => ({ ...x, from: reKey(x.from), to: reKey(x.to) })).filter((x) => x.from !== x.to) : []);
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
  return put(p, make(l, from, partsOf(old.name, old.str, old.group).name || groupName(old.group), to, partsOf(now.name, now.str, now.group).name || groupName(now.group), 'ask'));
}
/** Offene Fragen – nur solange es Einträge unter dem alten Namen gibt */
export const asksOf = (p: P): Same[] => { const l = samesOf(p).filter((x) => x.is === 'ask'); if (!l.length) return l; const k = new Set(dosesOf(p).map((x) => x.key)); return l.filter((x) => k.has(x.from)); };
/** Fast gleiche Namen („Zink“ und „Zinkorot“, ein Buchstabe anders): nur ein Vorschlag, gefragt wird je Paar einmal */
const close = (a: string, b: string): boolean => {
  const [s, l] = a.length <= b.length ? [a, b] : [b, a]; if (s.length >= 4 && l.startsWith(s)) return true;
  if (s.length < 6 || l.length - s.length > 1) return false; let i = 0; while (i < s.length && s[i] === l[i]) i++; let k = 0; while (k < s.length - i && s.at(-1 - k) === l.at(-1 - k)) k++;
  return l.length - i - k <= 1 && !/\d/.test(l.slice(i, l.length - k)); // „Vitamin D2“ und „D3“ sind nie ein Tippfehler
};
export function nearsOf(p: P): { from: Named; to: Named }[] {
  const same = samesOf(p); const all = namesOf(p).filter((x) => !x.key.startsWith('~')); const plan = (p.meds?.list ?? []).filter((m) => !m.gone).map((m) => ({ key: nameKey(m.name, m.group ?? 'med', m.strength), name: partsOf(m.name, m.strength, m.group ?? 'med').name, group: m.group ?? 'med', days: [] as string[] }));
  const l: Named[] = [...plan.filter((x, i) => plan.findIndex((y) => y.key === x.key) === i).map((x) => all.find((y) => y.key === x.key) ?? x), ...all.filter((x) => !plan.some((y) => y.key === x.key))];
  const out: { from: Named; to: Named }[] = []; const area = (g: string) => (APART.includes(g) ? g : '');
  l.forEach((to, i) => { for (const from of l.slice(i + 1)) {
    if (!from.days.length || area(from.group) !== area(to.group) || out.some((x) => x.from.key === from.key) || !close(keyName(from.name), keyName(to.name))) continue;
    if (goalOf(same, from.key).key === goalOf(same, to.key).key || same.some((x) => (x.from === from.key && x.to === to.key) || (x.from === to.key && x.to === from.key))) continue;
    out.push({ from, to });
  } });
  return out;
}
/** Nein zu einem Vorschlag: gilt nur für dieses Paar */
export const notSame = <T extends P>(p: T, from: Named, to: Named): T => put(p, { ...make(samesOf(p), from.key, from.name, to.key, to.name, 'no'), id: `s:${from.key}>${to.key}` });
const nameOf = (l: Dose[]): string => l.at(-1)!.name || groupName(l.at(-1)!.group);
/** Alle Namen, wie eingetragen, mit ihren Tagen – die zuletzt genommenen zuerst */
export function namesOf(p: P): Named[] {
  const m = new Map<string, Dose[]>(); for (const x of dosesOf(p)) m.set(x.key, [...(m.get(x.key) ?? []), x]);
  return [...m].map(([key, l]) => ({ key, name: nameOf(l), group: l.at(-1)!.group, days: [...new Set(l.map((x) => x.day))].sort() })).sort((a, b) => b.days.at(-1)!.localeCompare(a.days.at(-1)!) || a.name.localeCompare(b.name, 'de'));
}

/** A505: Stärke und Menge, wie dasselbe Mittel schon genommen wurde */
export interface Last { str: string; dose: string; day: string }
/**
 * A505 (Enrico 24.12. 19:01 „nicht das letzte was ich eingenommen habe aus allen, sondern das letzte mal des selben Medikaments in seiner
 * Menge, Dosirung“): Stärken und Mengen dieses Mittels, das letzte Mal zuerst, jede Verbindung einmal – aus einmal Genommenem und dem Plan,
 * auch unter einem Namen, der dazugehört (`same`). Ohne Namen und ohne jede Angabe nichts. `before`: beim Ändern nur, was davor war.
 */
export function lastsOf(p: P, x: { name: string; group: string; str?: string }, before?: { day: string; time: string }, max = 5): Last[] {
  const own = nameKey(x.name, x.group, x.str); if (own.startsWith('~') || !medsOk(p as never)) return [];
  const same = samesOf(p); const goal = goalOf(same, own).key; const at = (y: { day: string; time: string }) => y.day + (y.time || '99'); const seen = new Set<string>(); const out: Last[] = [];
  const mine = dosesOf(p).reverse().filter((y) => goalOf(same, y.key).key === goal && !(before && at(y) >= at(before)));
  // „400“ ist „400 mg“, wenn es genau eine Stärke mit dieser Zahl gibt (wie im Bericht)
  const full = new Map<string, string>(); for (const s of strsOf(mine)) for (const y of s.l) full.set(strKey(y.str), s.str);
  for (const y of mine) {
    const str = strShow(full.get(strKey(y.str)) ?? y.str); const dose = plain(y.dose); const k = lastKey(str, dose); if ((!str && !dose) || seen.has(k)) continue;
    seen.add(k); out.push({ str, dose, day: y.day }); if (out.length >= max) break;
  }
  return out;
}
export const lastKey = (str: string, dose: string): string => `${strKey(str)}|${plain(dose).toLocaleLowerCase('de')}`;

// ---------------------------------------------------------------- Bericht
const nDays = (n: number): string => `${n} ${n === 1 ? 'Tag' : 'Tagen'}`;
/** Eine bloße Zahl als Menge ist sonst nicht zu lesen */
export const doseShow = (d: string | undefined): string => { const t = plain(d); return /^[\d.,/½¼ ]+$/.test(t) && t ? `Menge ${t}` : t; };
/** Genommenes des Zeitraums je Mittel, nach allen Antworten zusammengezählt */
function groupsOf(p: P, days: string[], on: (group: string) => boolean): Map<string, { name?: string; l: Dose[] }> {
  const same = samesOf(p); const m = new Map<string, { name?: string; l: Dose[] }>();
  for (const x of dosesOf(p, days, on)) { const g = goalOf(same, x.key); const o = m.get(g.key) ?? { name: g.name, l: [] }; o.l.push(x); if (g.name) o.name = g.name; m.set(g.key, o); }
  return m;
}
const count = (l: Dose[]) => new Set(l.map((x) => x.day)).size;
/** Stärken eines Mittels. „7,5“ zählt zu „7,5 mg“, wenn es genau eine Stärke mit dieser Zahl gibt; bei „100 mg“ und „100 µg“ bliebe „100“ allein */
function strsOf(l: Dose[], plan: string[] = []): { key: string; str: string; l: Dose[] }[] {
  const all = new Map([...plan, ...l.map((x) => x.str)].map((x) => [strKey(x), x])); const full = (k: string): string => { if (!bare(k)) return k; const c = [...all.keys()].filter((x) => !bare(x) && /^[\d.]+(?=[^\d.+/]+$)/.exec(x)?.[0] === k); return c.length === 1 ? c[0]! : k; };
  const m = new Map<string, Dose[]>(); for (const x of l) { const k = full(strKey(x.str)); m.set(k, [...(m.get(k) ?? []), x]); }
  return [...m].map(([key, x]) => ({ key, str: all.get(key) ?? '', l: x }));
}
const strText = (s: { str: string; l: Dose[] }[]): string => s.map((x) => `${x.str ? strShow(x.str) : 'ohne Angabe der Stärke'} an ${nDays(count(x.l))}`).join(', ');
const otherText = (l: Dose[], key: string, name: string): string => { const o = [...new Map(l.filter((x) => x.key !== key).map((x) => [x.key, x.name || groupName(x.group)])).values()].filter((x) => x !== name); return o.length ? `. Auch eingetragen als ${o.map((x) => `„${x}“`).join(', ')}` : ''; };
/**
 * „an … von … Tagen“ je Mittel – jeder Tag zählt einmal. Mittel, die es nur mit festen Uhrzeiten im Plan gibt, stehen dort mit „abgehakt“
 * und hier nicht noch einmal. Verschiedene Stärken stehen einzeln dahinter, ebenso, unter welchen anderen Namen eingetragen wurde.
 * `skip` = Kennungen, die schon in einer Zeile des Plans stehen.
 */
export const sameFacts = (p: P, days: string[], on?: (group: string) => boolean, skip?: Set<string>): string[] => sameRows(p, days, on, skip).map((x) => x.text);
/** A442: Zeile im Bericht mit der Art des Mittels – daraus kommt der farbige Balken davor */
export interface MedRow { text: string; group: string }
function sameRows(p: P, days: string[], on: (group: string) => boolean = () => true, skip: Set<string> = new Set()): MedRow[] {
  return [...groupsOf(p, days, on)].filter(([key, o]) => !skip.has(key) && o.l.some((x) => !x.slot)).map(([key, o]) => {
    const own = o.l.filter((x) => x.key === key); const group = (own.length ? own : o.l).at(-1)!.group; const name = own.length ? nameOf(own) : o.name ?? nameOf(o.l);
    const strs = strsOf(o.l); const one = strs.length === 1 && !!strs[0]!.str;
    const doses = [...new Set(o.l.map((x) => x.dose?.trim()).filter(Boolean))] as string[]; const dose = doses.length === 1 ? doseShow(doses[0]) : '';
    const title = one ? `${name} ${strShow(strs[0]!.str)}` : name;
    return { group, text: `${title}${title !== groupName(group) ? ` (${groupName(group)})` : ''}${dose ? `, ${dose}` : ''}${o.l.every((x) => x.rx) ? ', ärztlich verordnet' : ''}: an ${count(o.l)} von ${days.length} Tagen${strs.length > 1 ? ` (${strText(strs)})` : ''}${otherText(o.l, key, name)}` };
  });
}
/**
 * A440: Plan und Genommenes in EINER Zeile je Mittel. `row` liefert zu einem Mittel im Plan Titel, Plan und Indikation; dahinter kommt, an
 * wie vielen Tagen des Zeitraums es insgesamt genommen wurde – auch, was vor dem Plan oder daneben einzeln eingetragen ist.
 */
export function medFacts(p: P, days: string[], list: Med[], row: (m: Med) => { title: string; text: string; end: string }, on: (group: string) => boolean = () => true): MedRow[] {
  const same = samesOf(p); const got = days.length > 1 ? groupsOf(p, days, on) : new Map<string, { l: Dose[] }>(); const plan = new Map<string, Med[]>();
  for (const m of list) { const k = goalOf(same, nameKey(m.name, m.group ?? 'med', m.strength)).key; plan.set(k, [...(plan.get(k) ?? []), m]); }
  const rows = [...plan].map(([key, ms]) => {
    const r = ms.map(row); const l = got.get(key)?.l ?? []; const own = ms.map((m) => partsOf(m.name, m.strength, m.group ?? 'med').str); const strs = strsOf(l, own);
    const plain1 = strs.length === 1 && ms.length === 1 && (strs[0]!.str ? strs[0]!.key : '') === (strsOf([{ str: own[0]! } as Dose], l.map((x) => x.str))[0]?.key ?? ''); // dieselbe Stärke wie im Plan steht schon im Titel
    const all = l.some((x) => !x.slot) ? `. Genommen an ${count(l)} von ${days.length} Tagen${plain1 ? '' : ` (${strText(strs)})`}${otherText(l, nameKey(ms[0]!.name, ms[0]!.group ?? 'med', ms[0]!.strength), partsOf(ms[0]!.name, ms[0]!.strength, ms[0]!.group ?? 'med').name)}` : '';
    const more = r.slice(1).map((x) => `; ${x.title === r[0]!.title ? '' : `${x.title}, `}${x.text}`).join('');
    return { group: ms[0]!.group ?? 'med', text: `${r[0]!.title}, ${r[0]!.text}${more}${all}${[...new Set(r.map((x) => x.end))].join('')}` };
  });
  return [...rows, ...(days.length > 1 ? sameRows(p, days, on, new Set(plan.keys())) : [])];
}
/** Zusatz in „Tag für Tag“, wenn ein Eintrag zu einem anderen Namen zählt */
export const countsTo = (p: P, x: { name?: string; group: string; str?: string }): string => { const g = goalOf(samesOf(p), nameKey(x.name ?? '', x.group, x.str)); return g.name ? `, zählt zu ${g.name}` : ''; };

// ---------------------------------------------------------------- Nachtragen aus einer Datei
export interface Added { added: number; /** A440: Stärke oder Menge ergänzt */ filled: number; /** Tage, an denen das Mittel oder etwas derselben Art schon stand */ there: string[] }
/**
 * Einnahmen aus einer Übernahme-Datei (`into`). Nie doppelt: Steht an dem Tag schon dasselbe Mittel, bleibt der eigene Eintrag. Steht dort
 * etwas derselben Art unter anderem Namen, wird auch nichts dazugetragen, sondern gefragt, ob es dasselbe Mittel ist.
 * Die Einwilligung kommt nie aus der Datei.
 */
export function addOnces<T extends P>(p: T, l: Once[], putOne: (p: T, x: Once) => T): { p: T; r: Added } {
  const r: Added = { added: 0, filled: 0, there: [] }; if (!medsOk(p as never)) return { p, r }; let q = p;
  for (const x of l) {
    const mine = (q.meds?.once ?? []).find((y) => y.id === x.id);
    // A440: dieselbe Datei noch einmal, jetzt mit Stärke oder Menge: nur ergänzen, was bei dieser Einnahme noch leer ist
    if (mine && !x.gone && !mine.gone && ((x.str && !mine.str) || (x.dose && !mine.dose))) { q = putOne(q, { ...mine, str: mine.str || x.str, dose: mine.dose || x.dose }); r.filled++; continue; }
    if (x.gone || mine) continue;
    const same = samesOf(q); const key = nameKey(x.name, x.group, x.str); const day = dosesOf(q, [x.day]).filter((y) => y.day === x.day);
    if (day.some((y) => goalOf(same, y.key).key === goalOf(same, key).key)) { r.there.push(x.day); continue; }
    const near = x.name ? day.find((y) => y.group === x.group && !same.some((z) => z.from === y.key && z.to === key && z.is === 'no')) : undefined; // schon verneint: ein anderes Mittel, also eintragen
    if (near) { r.there.push(x.day); q = askSame(q, { name: near.name, group: near.group, str: near.str }, x); continue; }
    q = putOne(q, x); r.added++;
  }
  return { p: q, r };
}
