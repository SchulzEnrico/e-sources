/**
 * A355 (F-282, W1–W10): Momente und Workbooks – reine Funktionen. Ein Workbook (`Book`) besteht aus Teilen mit Feldern,
 * ein Eintrag (`Page`) hält die Antworten je Feld-Id. Felder mit Antworten werden nie gelöscht, nur ausgeblendet (`off`).
 */
import type { Profile } from './data';

export type Kind = 'lang' | 'kurz' | 'skala' | 'auswahl' | 'liste' | 'zeit' | 'kritzeln' | 'link';
/** Feldarten in Worten – so stehen sie im Baukasten (W2/W3) */
export const KINDS: { id: Kind; name: string; hint: string }[] = [
  { id: 'lang', name: 'Langer Text', hint: 'wächst mit, zum Schreiben oder Einsprechen' },
  { id: 'kurz', name: 'Kurzer Text', hint: 'eine Zeile, z. B. ein Name oder ein Ort' },
  { id: 'skala', name: 'Skala 1 bis 10', hint: 'am Scrollrad, z. B. wie laut oder wie stark' },
  { id: 'auswahl', name: 'Auswahl zum Antippen', hint: 'Möglichkeiten, die du selbst festlegst' },
  { id: 'liste', name: 'Liste', hint: 'mehrere Punkte untereinander' },
  { id: 'zeit', name: 'Datum und Uhrzeit', hint: 'zusätzlich zur Zeit des Eintrags' },
  { id: 'kritzeln', name: 'Raum zum Kritzeln', hint: 'mit Finger, Stift oder Maus' },
  { id: 'link', name: 'Verbindung', hint: 'zeigt auf einen anderen Eintrag' },
];
export interface Field { id: string; kind: Kind; name: string; hint?: string; options?: string[]; /** lässt sich in die Spielregeln übernehmen (W5) */ rule?: true; off?: true }
/** `later` = „Mit etwas Abstand“: zugeklappt, solange nichts darin steht */
export interface Part { id: string; name: string; hint?: string; later?: true; fields: Field[] }
export interface Book { id: string; name: string; about: string; parts: Part[]; from?: string; created: number; changed?: number }
/** Kritzelfläche: 1000 breit, `c` Farbe, `w` Strichbreite, `p` = x, y, x, y … in ganzen Zahlen */
export interface Stroke { c: number; w: number; p: number[] }
export interface Ink { s: Stroke[] }
export const INK_W = 1000;
export const INK_H = 1200;
/** Farbe 0 ist die Schriftfarbe: dunkel auf Papier, hell im dunklen Design */
export const INKS = ['', '#d8452a', '#2f7fd6', '#2e9457'];
export type Value = string | number | string[] | Ink;
export type Status = 'neu' | 'abstand' | 'fertig';
export const STATUS: { id: Status; name: string }[] = [{ id: 'neu', name: 'Neu' }, { id: 'abstand', name: 'Mit Abstand betrachtet' }, { id: 'fertig', name: 'Übernommen' }];
export interface Page { id: string; book: string; day: string; time: string; /** A356: ohne bekanntes Datum (übernommen) – steht im Workbook, aber an keinem Tag */ undated?: true; status: Status; values: Record<string, Value>; created: number; changed?: number }
export interface Rule { id: string; text: string; /** woher: Eintrag, aus dem die Regel stammt */ page?: string; created: number; changed?: number }
export interface Rules { name: string; list: Rule[] }
export const NO_RULES: Rules = { name: 'Meine Spielregeln', list: [] };

// ---------------------------------------------------------------- die 10 Vorlagen (Spezifikation, Abschnitt „Momente und Workbooks“)
type F = [Kind, string, string?, (string[] | 'regel')?];
const tpl = (id: string, name: string, about: string, parts: [string, string, F[], 'später'?][]): Book => ({
  id, name, about, created: 0,
  parts: parts.map(([n, hint, fields, later], i) => ({ id: `t${i}`, name: n, ...(hint ? { hint } : {}), ...(later ? { later: true as const } : {}), fields: fields.map(([kind, fn, fh, x], k) => ({ id: `t${i}f${k}`, kind, name: fn, ...(fh ? { hint: fh } : {}), ...(Array.isArray(x) ? { options: x } : {}), ...(x === 'regel' ? { rule: true as const } : {}) })) })),
});
const LOUD = '1 = leise, 10 = unerträglich laut';
const LESSON: F = ['lang', 'Erkenntnis', 'Ein Satz, den ich mir merken will', 'regel'];
export const TEMPLATES: Book[] = [
  tpl('moment', 'Moment betrachten', 'Ein starker Moment, solange er frisch ist. Ich beantworte einfach die Fragen, so gut es gerade geht. Was ich nicht beantworten kann, lasse ich leer.', [
    ['Im Moment selbst', 'kurz, so wie es gerade kommt', [
      ['lang', 'Auslöser', 'Was ist passiert, was habe ich gesehen, gelesen oder gedacht?'], ['lang', 'Was in mir los ist', 'Gefühle, Gedanken, was ich im Körper spüre'], ['skala', 'Wie laut', LOUD],
      ['lang', 'Mein Drang', 'Was will ich gerade tun?'], ['lang', 'Was ich stattdessen tue'], ['kritzeln', 'Raum zum Kritzeln', 'Zeichnung, Stichworte, alles, was gerade rausmuss']]],
    ['Mit etwas Abstand', 'Stunden oder Tage später', [
      ['lang', 'Hintergrund', 'Kenne ich das schon? Welches Muster steckt dahinter?'], ['lang', 'Was ich wirklich brauche', 'Was steckt unter dem Drang?'], ['lang', 'Wenn ich dem Drang gefolgt wäre', 'Was wäre passiert, für mich und für andere?'],
      ['lang', 'Was hat geholfen, was nicht?'], ['lang', 'Ziel', 'Was will ich beim nächsten Mal anders machen?'], ['lang', 'Kein Ziel', 'Was muss ich nicht lösen?'], LESSON, ['kritzeln', 'Raum zum Kritzeln', 'Gedanken ordnen, Verbindungen einzeichnen']], 'später'],
  ]),
  tpl('situation', 'Situation betrachten', 'Was haben meine Worte bei jemandem ausgelöst? Ich schreibe auf, was ich gehört und gesehen habe, und vermute nichts über den anderen. Was ich nicht weiß, lasse ich leer.', [
    ['Was passiert ist', 'kurz, so wie ich es noch weiß', [
      ['kurz', 'Mit wem'], ['lang', 'Meine Worte', 'Was habe ich gesagt oder geschrieben? Möglichst wörtlich'], ['lang', 'Wie ich es gesagt habe', 'Ton, Tempo, Zeitpunkt'], ['skala', 'Wie laut war es in mir', LOUD],
      ['lang', 'Was in mir los war', 'Kurz bevor ich es gesagt habe'], ['lang', 'Was ich wollte', 'Was wollte ich damit erreichen?'], ['kritzeln', 'Raum zum Kritzeln', 'Zeichnung, Stichworte, alles, was rausmuss']]],
    ['Mit etwas Abstand', 'Stunden oder Tage später', [
      ['lang', 'Was zurückkam', 'Was hat der andere gesagt oder getan? Nur, was ich gehört und gesehen habe'], ['lang', 'Wie ich reagiert habe', 'Habe ich zugehört, mich erklärt, mich zurückgezogen?'], ['lang', 'Welches Muster', 'Kenne ich das von mir?'],
      ['lang', 'Ein besserer Satz', 'Was hätte besser gezeigt, was ich meine?', 'regel'], ['lang', 'Ziel', 'Was will ich beim nächsten Mal anders machen?'], ['lang', 'Kein Ziel', 'Was muss ich nicht lösen? Was liegt nicht bei mir?'], LESSON, ['kritzeln', 'Raum zum Kritzeln', 'Gedanken ordnen, Verbindungen einzeichnen']], 'später'],
  ]),
  tpl('trigger', 'Trigger-Workbook', 'Eigene Auslöser und Muster kennenlernen.', [
    ['Was passiert', '', [['lang', 'Auslöser', 'Welche Worte, welcher Ton, welche Lage?'], ['lang', 'Erste Reaktion', 'Was tue oder sage ich dann als Erstes?'], ['skala', 'Wie stark', '1 = kaum, 10 = überwältigend'], ['lang', 'Warnzeichen', 'Woran merke ich früh, dass es losgeht?']]],
    ['Was dahintersteckt', 'Stunden oder Tage später', [['lang', 'Bedürfnis dahinter', 'Was fehlt mir in dem Moment?'], ['lang', 'Was hilft'], LESSON], 'später'],
  ]),
  tpl('gedanken', 'Gedankenprotokoll', 'Einen belastenden Gedanken in Ruhe prüfen.', [
    ['Der Gedanke', '', [['lang', 'Situation', 'Wo war ich, was ist passiert?'], ['lang', 'Gedanke', 'Möglichst wörtlich'], ['kurz', 'Gefühl'], ['skala', 'Gefühl vorher', '1 = schwach, 10 = sehr stark']]],
    ['Prüfen', '', [['liste', 'Was dafür spricht'], ['liste', 'Was dagegen spricht'], ['lang', 'Andere Sicht', 'Wie würde ich es einem Freund sagen?', 'regel'], ['skala', 'Gefühl danach', '1 = schwach, 10 = sehr stark']], 'später'],
  ]),
  tpl('beduerfnis', 'Bedürfnis-Check', 'Ein Gefühl in ein Bedürfnis und eine Bitte übersetzen.', [
    ['Schritt für Schritt', '', [['lang', 'Was ich beobachte', 'Nur, was man sehen oder hören kann'], ['lang', 'Was ich fühle'], ['lang', 'Was ich brauche'], ['lang', 'Worum ich bitten kann', 'Konkret und so, dass ein Nein möglich ist', 'regel']]],
  ]),
  tpl('tag', 'Tagesrückblick', 'Den Tag kurz abschließen.', [
    ['Heute', '', [['skala', 'Energie', '1 = leer, 10 = voll da'], ['lang', 'Was gut lief'], ['lang', 'Was schwer war'], ['lang', 'Eine Sache für morgen']]],
  ]),
  tpl('drei', 'Drei gute Dinge', 'Den Blick auf Gelungenes lenken.', [
    ['Heute', 'Kleines zählt genauso', [['liste', 'Drei gute Dinge'], ['lang', 'Mein Anteil daran']]],
  ]),
  tpl('gruebeln', 'Grübeln und Schlaf', 'Gedanken vor dem Schlafen ablegen.', [
    ['Ablegen', '', [['lang', 'Was mich beschäftigt'], ['auswahl', 'Kann ich heute noch etwas tun?', undefined, ['Ja, etwas Kleines', 'Nein, heute nicht', 'Es liegt nicht bei mir']], ['zeit', 'Wann kümmere ich mich darum?']]],
  ]),
  tpl('essen', 'Essen und Gefühl', 'Zusammenhänge zwischen Essen und Befinden sehen – ohne Wertung.', [
    ['Vorher', '', [['link', 'Zu welchem Eintrag?', 'z. B. das Frühstück von heute'], ['skala', 'Hunger vorher', '1 = keiner, 10 = sehr groß'], ['kurz', 'Stimmung vorher']]],
    ['Danach', '', [['lang', 'Wie es ging'], ['kurz', 'Stimmung danach']], 'später'],
  ]),
  tpl('halt', 'Halteplan „Wenn es zu viel wird“', 'Vorher festlegen, was in schweren Momenten hilft. Er ist auch im Menü unter „Wenn es zu viel wird“ zu finden.', [
    ['Mein Plan', 'In ruhigen Zeiten ausfüllen', [['liste', 'Meine Warnzeichen'], ['liste', 'Was mir hilft'], ['liste', 'Menschen, die ich anrufen kann', 'Name und Nummer'], ['liste', 'Sichere Orte']]],
  ]),
];

// ---------------------------------------------------------------- Lesen
export const bookOf = (p: Profile, id: string): Book | undefined => p.books.find((b) => b.id === id);
export const isInk = (v: unknown): v is Ink => !!v && typeof v === 'object' && Array.isArray((v as Ink).s);
/** Ober- und Unterkante des Gemalten – Vorschau und PDF zeigen kein leeres Papier */
export function inkSpan(ink: Ink): [number, number] { let a = INK_H, b = 0; for (const s of ink.s) for (let i = 1; i < s.p.length; i += 2) { a = Math.min(a, s.p[i]! - s.w); b = Math.max(b, s.p[i]! + s.w); } return [Math.max(0, a - 10), Math.max(a + 40, Math.min(INK_H, b + 10))]; }
export const filled = (v: Value | undefined): boolean => (typeof v === 'string' ? !!v.trim() : typeof v === 'number' ? v > 0 : Array.isArray(v) ? v.some((x) => x.trim()) : isInk(v) && v.s.length > 0);
export const fieldsOf = (b: Book): Field[] => b.parts.flatMap((x) => x.fields);
/** Ausgeblendete Felder erscheinen im Eintrag nur, wenn dort etwas steht */
export const shownFields = (part: Part, page?: Page): Field[] => part.fields.filter((f) => !f.off || filled(page?.values[f.id]));
export const newestFirst = (a: Page, b: Page): number => a.undated && b.undated ? a.created - b.created : Number(!!a.undated) - Number(!!b.undated) || b.day.localeCompare(a.day) || b.time.localeCompare(a.time) || b.created - a.created;
export const pagesOf = (p: Profile, book?: string, status?: Status): Page[] => p.pages.filter((x) => (!book || x.book === book) && (!status || x.status === status)).sort(newestFirst);
/** Zum Nachlesen (PDF, Tabellen): ältester Tag zuerst, danach die ohne Datum in ihrer ursprünglichen Reihenfolge */
export const inOrder = (l: Page[]): Page[] => [...l].sort((a, b) => a.undated && b.undated ? a.created - b.created : Number(!!a.undated) - Number(!!b.undated) || a.day.localeCompare(b.day) || a.time.localeCompare(b.time) || a.created - b.created);
export const pagesOn = (p: Profile, day: string): Page[] => p.pages.filter((x) => x.day === day && !x.undated).sort((a, b) => a.time.localeCompare(b.time) || a.created - b.created);
/** Erste Worte eines Eintrags – damit man ihn in der Liste wiedererkennt */
export function excerpt(p: Profile, page: Page, max = 90): string {
  const b = bookOf(p, page.book);
  for (const f of b ? fieldsOf(b) : []) {
    const v = page.values[f.id];
    if (!filled(v) || (f.kind !== 'lang' && f.kind !== 'kurz' && f.kind !== 'liste')) continue;
    const t = (Array.isArray(v) ? v.filter((x) => x.trim()).join(', ') : String(v)).replace(/\s+/g, ' ').trim();
    return t.length > max ? `${t.slice(0, max).replace(/\s\S*$/, '')} …` : t;
  }
  if (b && fieldsOf(b).some((f) => isInk(page.values[f.id]) && filled(page.values[f.id]))) return 'Gekritzeltes';
  // A447: nur Skalen oder Auswahlen beantwortet – vorher stand „Noch ohne Text“ da, als wäre der Eintrag leer
  const t = (b ? fieldsOf(b) : []).flatMap((f) => { const v = page.values[f.id]; return filled(v) && (f.kind === 'skala' || f.kind === 'auswahl') ? [`${f.name.replace(/[?:.\s]+$/, '')}: ${f.kind === 'skala' ? `${v} von 10` : Array.isArray(v) ? v.join(', ') : v}`] : []; }).join(' · ');
  return t.length > max ? `${t.slice(0, max).replace(/\s\S*$/, '')} …` : t;
}
export const usesField = (p: Profile, book: string, field: string): boolean => p.pages.some((x) => x.book === book && filled(x.values[field]));
/** Suche in allen Antworten und im Namen des Workbooks */
export function findPages(p: Profile, list: Page[], query: string): Page[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((x) => { const t = [bookOf(p, x.book)?.name ?? '', ...Object.values(x.values).map((v) => (Array.isArray(v) ? v.join(' ') : isInk(v) ? '' : String(v)))].join(' ').toLowerCase(); return words.every((w) => t.includes(w)); });
}

// ---------------------------------------------------------------- Ändern (alles auf einem Profil; `editProfile` aus data.ts drumherum)
const now = () => Date.now();
let count = 0;
const nid = (): string => now().toString(36) + (count++).toString(36) + Math.random().toString(36).slice(2, 6);
/** Vorlage oder Workbook kopieren – mit eigenen Feld-Ids, damit sich Kopien nie vermischen */
export function copyBook(b: Book, name = b.name): Book {
  return { id: nid(), name, about: b.about, ...(b.created ? {} : { from: b.id }), created: now(), parts: b.parts.map((x) => ({ ...x, id: nid(), fields: x.fields.filter((f) => !f.off).map((f) => ({ ...f, id: nid() })) })) };
}
/** „Moment betrachten“, „Moment betrachten 2“ … */
export function freeName(p: Profile, name: string): string { let n = name; for (let i = 2; p.books.some((b) => b.name === n); i++) n = `${name} ${i}`; return n; }
export const emptyBook = (name: string): Book => ({ id: nid(), name, about: '', created: now(), parts: [{ id: nid(), name: 'Im Moment', fields: [newField('lang', 'Was ist passiert?')] }] });
export function newField(kind: Kind = 'lang', name = ''): Field { return { id: nid(), kind, name, ...(kind === 'auswahl' ? { options: ['Ja', 'Nein'] } : {}) }; }
export const newPart = (name = 'Neuer Teil'): Part => ({ id: nid(), name, fields: [newField()] });
export const putBook = (p: Profile, b: Book): Profile => ({ ...p, books: p.books.some((x) => x.id === b.id) ? p.books.map((x) => (x.id === b.id ? { ...b, changed: now() } : x)) : [...p.books, b] });
export const editBook = (p: Profile, id: string, f: (b: Book) => Book): Profile => ({ ...p, books: p.books.map((b) => (b.id === id ? { ...f(b), changed: now() } : b)) });
export const editPart = (b: Book, id: string, f: (x: Part) => Part): Book => ({ ...b, parts: b.parts.map((x) => (x.id === id ? f(x) : x)) });
export const editField = (b: Book, id: string, f: (x: Field) => Field): Book => ({ ...b, parts: b.parts.map((x) => ({ ...x, fields: x.fields.map((y) => (y.id === id ? f(y) : y)) })) });
/** Steht in einem Eintrag etwas im Feld, wird es nur ausgeblendet – nichts Geschriebenes geht verloren */
export const dropField = (p: Profile, book: string, id: string): Profile => editBook(p, book, (b) => (usesField(p, book, id) ? editField(b, id, (f) => ({ ...f, off: true })) : { ...b, parts: b.parts.map((x) => ({ ...x, fields: x.fields.filter((f) => f.id !== id) })) }));
/** Teil auflösen: Felder mit Antworten wandern ausgeblendet in den Teil davor bzw. danach */
export function dropPart(p: Profile, book: string, id: string): Profile {
  return editBook(p, book, (b) => {
    const at = b.parts.findIndex((x) => x.id === id);
    if (at < 0 || b.parts.length < 2) return b;
    const keep = b.parts[at]!.fields.filter((f) => usesField(p, book, f.id)).map((f) => ({ ...f, off: true as const }));
    const rest = b.parts.filter((x) => x.id !== id);
    const to = rest[Math.max(0, at - 1)]!.id;
    return { ...b, parts: rest.map((x) => (x.id === to ? { ...x, fields: [...x.fields, ...keep] } : x)) };
  });
}
/** Feld vor ein anderes ziehen (`before` leer = ans Ende des Teils) */
export function placeField(b: Book, id: string, part: string, before?: string): Book {
  const f = fieldsOf(b).find((x) => x.id === id);
  if (!f || before === id || !b.parts.some((x) => x.id === part)) return b;
  return { ...b, parts: b.parts.map((x) => { const l = x.fields.filter((y) => y.id !== id); if (x.id !== part) return { ...x, fields: l }; const i = before ? l.findIndex((y) => y.id === before) : -1; return { ...x, fields: i < 0 ? [...l, f] : [...l.slice(0, i), f, ...l.slice(i)] }; }) };
}
/** Mit den Pfeilen: eine Stelle weiter, am Rand in den Teil davor bzw. danach. Ausgeblendete Felder zählen nicht. */
export function moveField(b: Book, id: string, dir: -1 | 1): Book {
  const at = b.parts.findIndex((x) => x.fields.some((f) => f.id === id));
  if (at < 0) return b;
  const seen = b.parts[at]!.fields.filter((f) => !f.off);
  const i = seen.findIndex((f) => f.id === id);
  if (dir < 0) { if (i > 0) return placeField(b, id, b.parts[at]!.id, seen[i - 1]!.id); return at > 0 ? placeField(b, id, b.parts[at - 1]!.id) : b; }
  if (i < seen.length - 1) return placeField(b, id, b.parts[at]!.id, seen[i + 2]?.id);
  const next = b.parts[at + 1];
  return next ? placeField(b, id, next.id, next.fields.find((f) => !f.off)?.id) : b;
}
export function movePart(b: Book, id: string, dir: -1 | 1): Book {
  const i = b.parts.findIndex((x) => x.id === id); const o = b.parts[i + dir];
  if (i < 0 || !o) return b;
  const parts = [...b.parts]; parts[i + dir] = parts[i]!; parts[i] = o;
  return { ...b, parts };
}
export const newPage = (book: string, day: string, time: string): Page => ({ id: nid(), book, day, time, status: 'neu', values: {}, created: now() });
/** Antwort eintragen. Der erste Text in „Mit etwas Abstand“ setzt den Stand von selbst weiter. */
export function setValue(p: Profile, blank: Page, field: Field, v: Value | undefined): Profile {
  const old = p.pages.find((x) => x.id === blank.id) ?? blank;
  const values = { ...old.values };
  if (v === undefined || (!filled(v) && typeof v !== 'string')) delete values[field.id]; else values[field.id] = v;
  if (typeof v === 'string' && !v) delete values[field.id];
  const later = bookOf(p, old.book)?.parts.some((x) => x.later && x.fields.some((f) => f.id === field.id));
  return putPage(p, { ...old, values, status: later && filled(v) && old.status === 'neu' ? 'abstand' : old.status });
}
/** Ein neuer Eintrag entsteht erst, wenn etwas darin steht – leere bleiben nicht liegen */
export function putPage(p: Profile, x: Page): Profile {
  const has = p.pages.some((y) => y.id === x.id);
  if (!has && !Object.values(x.values).some(filled)) return p;
  return { ...p, pages: has ? p.pages.map((y) => (y.id === x.id ? { ...x, changed: now() } : y)) : [...p.pages, x] };
}
/** Erkenntnis ins Regelwerk (W5): derselbe Satz desselben Eintrags steht nur einmal da */
export function takeRule(p: Profile, page: Page, text: string): Profile {
  const t = text.trim();
  if (!t) return p;
  const list = p.rules.list.some((r) => r.page === page.id && r.text === t) ? p.rules.list : [{ id: nid(), text: t, page: page.id, created: now() }, ...p.rules.list];
  return { ...p, rules: { ...p.rules, list }, pages: p.pages.map((x) => (x.id === page.id ? { ...x, status: 'fertig' as const, changed: now() } : x)) };
}
export const putRule = (p: Profile, r: Rule): Profile => ({ ...p, rules: { ...p.rules, list: p.rules.list.some((x) => x.id === r.id) ? p.rules.list.map((x) => (x.id === r.id ? { ...r, changed: now() } : x)) : [r, ...p.rules.list] } });
export const newRule = (text: string): Rule => ({ id: nid(), text, created: now() });

/**
 * A356: Workbooks aus einer Übernahme-Datei in vorhandene einsortieren. Dasselbe Workbook (gleiche Id, gleiche Vorlage oder
 * gleicher Name) gibt es danach nur einmal; Fragen finden sich über ihren Namen wieder, fehlende kommen in den passenden Teil dazu.
 */
export function adopt(old: Book[], add: Book[], pages: Page[]): { books: Book[]; pages: Page[] } {
  const books = [...old]; let moved = pages;
  for (const b of add) {
    const at = [books.findIndex((x) => x.id === b.id), books.findIndex((x) => !!b.from && x.from === b.from), books.findIndex((x) => x.name.trim() === b.name.trim())].find((i) => i >= 0) ?? -1;
    if (at < 0) { books.push(b); continue; }
    let to = books[at]!; const used = new Set<string>(); const map: Record<string, string> = {};
    b.parts.forEach((part, pi) => part.fields.forEach((f) => {
      const all = fieldsOf(to).filter((x) => !used.has(x.id));
      const same = all.find((x) => x.id === f.id) ?? all.find((x) => x.name.trim() === f.name.trim() && x.kind === f.kind);
      if (!same) { const home = to.parts.find((x) => !!x.later === !!part.later) ?? to.parts[Math.min(pi, to.parts.length - 1)]; to = home ? editPart(to, home.id, (x) => ({ ...x, fields: [...x.fields, f] })) : { ...to, parts: [part] }; }
      map[f.id] = same?.id ?? f.id; used.add(map[f.id]!);
    }));
    books[at] = to;
    moved = moved.map((x) => (x.book === b.id ? { ...x, book: to.id, values: Object.fromEntries(Object.entries(x.values).map(([k, v]) => [map[k] ?? k, v])) } : x));
  }
  return { books, pages: moved };
}

// ---------------------------------------------------------------- Prüfen (Datei und Speicher)
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown): string => (typeof x === 'string' ? x : '');
const KIND_IDS = KINDS.map((k) => k.id) as string[];
const cleanInk = (x: Record<string, unknown>): Ink => ({ s: (Array.isArray(x.s) ? x.s : []).filter((s) => isObj(s) && Array.isArray(s.p) && s.p.length >= 2 && s.p.every((n) => Number.isFinite(n))).map((s) => ({ c: Number(s.c) in INKS ? Number(s.c) : 0, w: Number(s.w) > 0 ? Number(s.w) : 6, p: s.p as number[] })) });
const cleanValue = (v: unknown): Value | null => (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) ? v : Array.isArray(v) ? v.map(str) : isObj(v) && Array.isArray(v.s) ? cleanInk(v) : null);
export const cleanBooks = (x: unknown): Book[] => (Array.isArray(x) ? x : []).filter((b) => isObj(b) && str(b.id) && Array.isArray(b.parts)).map((b) => ({
  ...b, name: str(b.name), about: str(b.about), created: Number(b.created) || 1,
  parts: (b.parts as unknown[]).filter((p) => isObj(p) && str(p.id)).map((p) => { const q = p as Record<string, unknown>; return { ...q, name: str(q.name), fields: (Array.isArray(q.fields) ? q.fields : []).filter((f) => isObj(f) && str(f.id) && KIND_IDS.includes(str(f.kind))).map((f) => ({ ...f, name: str(f.name), ...(f.options !== undefined ? { options: (Array.isArray(f.options) ? f.options : []).filter((o: unknown) => typeof o === 'string') } : {}) })) }; }),
})) as Book[];
export const cleanPages = (x: unknown): Page[] => (Array.isArray(x) ? x : []).filter((p) => isObj(p) && str(p.id) && str(p.book) && /^\d{4}-\d{2}-\d{2}$/.test(str(p.day))).map((p) => ({
  ...p, time: /^\d{2}:\d{2}$/.test(str(p.time)) ? p.time : '', undated: p.undated === true ? true : undefined, status: STATUS.some((s) => s.id === p.status) ? p.status : 'neu', created: Number(p.created) || 0,
  values: Object.fromEntries(Object.entries(isObj(p.values) ? p.values : {}).flatMap(([k, v]) => { const c = cleanValue(v); return c === null ? [] : [[k, c]]; })),
})) as Page[];
export const cleanRules = (x: unknown): Rules => (isObj(x) ? { name: str(x.name) || NO_RULES.name, list: (Array.isArray(x.list) ? x.list : []).filter((r) => isObj(r) && str(r.id) && str(r.text)) as unknown as Rule[] } : NO_RULES);
