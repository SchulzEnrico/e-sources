/**
 * V173 (F-208): Glossar – alle Begriffe von A bis Z mit kurzer Erklärung.
 * Quelle bleibt `terms.ts` (Einträge der Form „Name = Erklärung“) und die Hilfe-Gruppe „Begriffe“ in `help.ts`,
 * damit nichts doppelt gepflegt wird. Gleicher Begriff in beiden: der Hilfe-Eintrag gewinnt (hat Symbol und Sprungziel).
 */
import { HELP } from './help';
import {
  BTN_TEXT,
  CASE_TEXT,
  CATEGORY_TEXT,
  DECISION_TEXT,
  DESK_LAYOUT_TEXT,
  GLOSS_KEY,
  KANBAN_MORE_TEXT,
  KANBAN_TEXT,
  KIT_TEXT,
  RULES_TEXT,
  STEER_TEXT,
  TERM_EXAMPLE,
  TERMS,
} from './terms';

export interface GlossEntry {
  /** eindeutig; bei Hilfe-Einträgen deren Id (Sprung „help-…“), sonst „term-<Schlüssel>“ */
  id: string;
  term: string;
  text: string;
  /** Anfangsbuchstabe ohne Umlaut (Ä → A), Ziffern und Zeichen → „#“ */
  letter: string;
  /** Id des Hilfe-Eintrags, wenn es einen gibt */
  help?: string;
  /** V175 (F-157 B4): Beispiel „Beispiel: …“ aus `TERM_EXAMPLE` */
  example?: string;
}

/** V175 (F-157 B4): Beispiel zu einem Begriff (Glossar-Schlüssel), sonst undefined */
export function exampleFor(term: string): string | undefined {
  return TERM_EXAMPLE[termKey(term)];
}

/** Teilt „Name = Erklärung“; null, wenn der Text keinen Begriff erklärt (oder der Name zu lang ist). */
export function splitTerm(s: string): { term: string; text: string } | null {
  const i = s.indexOf(' = ');
  if (i < 1 || i > 60) return null;
  const term = s.slice(0, i).trim();
  const text = s.slice(i + 3).trim();
  return term && text ? { term, text: upFirst(text) } : null;
}

const upFirst = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('de') + s.slice(1) : s);

/** Vergleichsschlüssel: klein, ohne Anführungszeichen und Klammerzusatz („Alter einer Karte (Work Item Age)“). */
export function termKey(t: string): string {
  // V241 (NF-04): auf Englisch führt GLOSS_KEY.canon den Namen auf den deutschen Schlüssel zurück
  return GLOSS_KEY.canon(t.toLocaleLowerCase('de').replace(/[„“"‚‘']/g, '').replace(/\s*\(.*\)\s*$/, '').trim());
}

export function letterOf(term: string): string {
  const c = term.replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).normalize('NFD').charAt(0).toLocaleUpperCase('de');
  return /^[A-Z]$/.test(c) ? c : '#';
}

/** Alle Begriffe sortiert (deutsch, Groß/klein egal). */
export function glossary(): GlossEntry[] {
  const byKey = new Map<string, GlossEntry>();
  for (const [k, v] of Object.entries(TERMS)) {
    if (typeof v !== 'string') continue;
    const t = splitTerm(v);
    if (!t) continue;
    const key = termKey(t.term);
    if (!byKey.has(key)) byKey.set(key, { id: `term-${k}`, term: t.term, text: t.text, letter: letterOf(t.term) });
  }
  // V174: Begriffe, die außerhalb von TERMS erklärt sind (eine Quelle bleibt die jeweilige Textgruppe)
  for (const [k, v] of Object.entries(EXTRA)) {
    const t = splitTerm(v);
    if (!t) continue;
    const key = termKey(t.term);
    if (!byKey.has(key)) byKey.set(key, { id: `term-${k}`, term: t.term, text: t.text, letter: letterOf(t.term) });
  }
  for (const e of HELP) {
    if (e.group !== 'Begriffe') continue;
    byKey.set(termKey(e.name), { id: e.id, term: e.name, text: e.text, letter: letterOf(e.name), help: e.id });
  }
  // V174: gleichnamiger Hilfe-Eintrag in einer anderen Gruppe (z. B. Dock, Adjust) → „In der Hilfe“ springt dorthin
  const helpByKey = new Map(HELP.map((e) => [termKey(e.name), e.id] as const));
  for (const [key, e] of byKey) {
    if (!e.help && helpByKey.has(key)) e.help = helpByKey.get(key);
    if (TERM_EXAMPLE[key]) e.example = TERM_EXAMPLE[key];
  }
  return [...byKey.values()].sort((a, b) => a.term.localeCompare(b.term, 'de', { sensitivity: 'base' }));
}

/** Nur der erste Satz („Kategorie = …. Ihre Farben …“ → bis zum ersten Punkt), damit die Erklärung kurz bleibt. */
export function firstTerm(s: string): string {
  const m = /^(.+?(?<!\b\w)\.)\s+(?=\p{Lu})/u.exec(s); // „z. B.“ zählt nicht als Satzende
  return m ? m[1] : s;
}

const EXTRA: Record<string, string> = {
  layout: DESK_LAYOUT_TEXT.term,
  space: CASE_TEXT.spaceTerm,
  case: CASE_TEXT.caseTerm,
  button: BTN_TEXT.term,
  // V175: weitere Begriffe, die nur in ihrer Textgruppe erklärt sind (Bedienhinweise wie „Enter = anlegen“ bleiben draußen)
  standardLayout: DESK_LAYOUT_TEXT.standardTerm,
  moreSlots: DESK_LAYOUT_TEXT.moreTerm,
  lines: DESK_LAYOUT_TEXT.linesTerm,
  category: firstTerm(CATEGORY_TEXT.intro),
  rule: firstTerm(RULES_TEXT.intro),
  wip: KANBAN_TEXT.wipHint,
  cardTemplate: KANBAN_MORE_TEXT.tplHint,
  boardArchive: KANBAN_MORE_TEXT.archiveBtnHint,
  mustCriterion: DECISION_TEXT.colMustHint,
  riskScore: STEER_TEXT.colScoreHint,
  ruleWhen: KIT_TEXT.termWhen,
  ruleIf: KIT_TEXT.termIf,
  ruleThen: KIT_TEXT.termThen,
  ruleChain: KIT_TEXT.termChain,
  ruleTime: KIT_TEXT.termTime,
  ruleRecur: KIT_TEXT.termRecur,
};

let cache: Map<string, GlossEntry> | null = null;

/**
 * V174 (F-208: „Tooltips verlinken dorthin“): Begriff zu einem Tooltip. Ein Tooltip erklärt einen Begriff, wenn er –
 * ganz oder in einem seiner Teile „… · …“ – die Form „Name = Erklärung“ hat und der Name im Glossar steht.
 */
export function glossFor(tip: string): GlossEntry | null {
  if (!tip || !tip.includes(' = ')) return null;
  if (!cache) cache = new Map(glossary().map((e) => [termKey(e.term), e] as const));
  for (const part of tip.split(' · ')) {
    const t = splitTerm(part);
    const e = t && cache.get(termKey(t.term));
    if (e) return e;
  }
  return null;
}

/** Vorhandene Anfangsbuchstaben in Reihenfolge („#“ zuletzt). */
export function glossLetters(list: GlossEntry[]): string[] {
  const s = [...new Set(list.map((e) => e.letter))];
  return [...s.filter((l) => l !== '#').sort(), ...s.filter((l) => l === '#')];
}

/** Alle Wörter der Suche müssen in Begriff oder Erklärung vorkommen; Treffer im Begriff zuerst. */
export function glossFilter(list: GlossEntry[], q: string): GlossEntry[] {
  const words = q.toLocaleLowerCase('de').split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const hit = list.filter((e) => {
    const hay = `${e.term} ${e.text}`.toLocaleLowerCase('de');
    return words.every((w) => hay.includes(w));
  });
  const inTerm = (e: GlossEntry) => words.every((w) => e.term.toLocaleLowerCase('de').includes(w));
  return [...hit.filter(inTerm), ...hit.filter((e) => !inTerm(e))];
}
