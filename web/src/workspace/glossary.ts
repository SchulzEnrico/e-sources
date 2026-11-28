/**
 * V173 (F-208): Glossar – alle Begriffe von A bis Z mit kurzer Erklärung.
 * Quelle bleibt `terms.ts` (Einträge der Form „Name = Erklärung“) und die Hilfe-Gruppe „Begriffe“ in `help.ts`,
 * damit nichts doppelt gepflegt wird. Gleicher Begriff in beiden: der Hilfe-Eintrag gewinnt (hat Symbol und Sprungziel).
 */
import { HELP } from './help';
import { TERMS } from './terms';

export interface GlossEntry {
  /** eindeutig; bei Hilfe-Einträgen deren Id (Sprung „help-…“), sonst „term-<Schlüssel>“ */
  id: string;
  term: string;
  text: string;
  /** Anfangsbuchstabe ohne Umlaut (Ä → A), Ziffern und Zeichen → „#“ */
  letter: string;
  /** Id des Hilfe-Eintrags, wenn es einen gibt */
  help?: string;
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
  return t.toLocaleLowerCase('de').replace(/[„“"‚‘']/g, '').replace(/\s*\(.*\)\s*$/, '').trim();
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
  for (const e of HELP) {
    if (e.group !== 'Begriffe') continue;
    byKey.set(termKey(e.name), { id: e.id, term: e.name, text: e.text, letter: letterOf(e.name), help: e.id });
  }
  return [...byKey.values()].sort((a, b) => a.term.localeCompare(b.term, 'de', { sensitivity: 'base' }));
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
