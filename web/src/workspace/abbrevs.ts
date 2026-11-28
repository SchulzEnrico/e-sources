/**
 * F-243 (V177, Doc „V177 – F-243 Abkürzungsverzeichnis/Glossar im Report“, entschieden 28.11.2026, 21:45: alle
 * Vorschläge, Option B): Abkürzungen eines Projekts – eine Liste für Report, Organigramm und Tooltip.
 *
 * Quelle in dieser Reihenfolge (spätere gewinnen): Grundliste (A10) → Erklärungen im Text wie „Projektbüro (PA)“ →
 * eigene Einträge im Formular 17.1 (A9: eigener Eintrag gewinnt). Im Report steht das Kapitel nach den Anlagen (A2,
 * wie 18.1 im Report Z20-0173), alphabetisch, mit allen vorkommenden und allen eigenen Abkürzungen (A3). Jedes
 * Vorkommen im Fließtext und in Tabellen verlinkt auf seine Zeile (A5) – nicht in Überschriften, Inhalt, Glossar,
 * Grafiken, Links und Unterschriftsfeldern; im Druck ohne Farbe und Unterstrich (A6).
 */
import type { AbbrevItem, Project } from './types';

export const ABBREV_TEXT = {
  chapter: 'Anhang',
  title: 'Abkürzungsverzeichnis/Glossar (alphabetische Reihenfolge)',
  empty: 'Im Bericht kommen keine bekannten Abkürzungen vor. Eigene trägst du im Formular 17.1 ein.',
  /** Tooltip in der Anwendung (A7) */
  tip: (code: string, meaning: string) => `${code} – ${meaning}`,
  tipHint: '? – im Abkürzungsverzeichnis zeigen',
  unknown: (code: string) => `${code} – noch ohne Bedeutung`,
  unknownHint: '? – ins Abkürzungsverzeichnis aufnehmen',
  added: (code: string) => `„${code}“ steht jetzt im Abkürzungsverzeichnis – Bedeutung eintragen`,
  sayTip: (code: string, meaning: string) => `Abkürzung ${code}: ${meaning}`,
  /** V177 (Enrico 22:00): Zurück an die Stelle, von der „?“ ins Abkürzungsverzeichnis sprang */
  backTo: (where: string) => `↩︎ Zurück zu ${where}`,
  backForm: '↩︎ Zurück zum vorigen Formular',
  backHint: 'Zurück zur Ansicht, aus der du ins Abkürzungsverzeichnis gesprungen bist (Alt/⌥+←)',
  /** V178 (offen aus V177): auf Touch zeigt ein Tippen aufs Kürzel den Tooltip mit Knopf (dort gibt es kein „?“) */
  touchShow: 'Im Abkürzungsverzeichnis zeigen',
  touchAdd: 'Als Abkürzung aufnehmen',
  /** V179 (Browser-Prüfung F-243): „?“ an einem Kürzel der Grundliste landete in 17.1, ohne dass es dort stand –
   *  das Formular zeigt jetzt unter den eigenen Zeilen, was der Bericht von selbst dazunimmt */
  derived: 'Im Bericht kommen von selbst dazu',
  derivedHint: 'Aus der Grundliste oder im Text erklärt (z. B. „Projektbüro (PB)“) – sie stehen im Bericht, weil sie dort vorkommen. „Anpassen“ übernimmt eine Zeile als eigene; eigene gewinnen.',
  derivedNone: 'Im Bericht kommen noch keine Abkürzungen aus der Grundliste vor.',
  notInReport: 'kommt im Bericht noch nicht vor',
  adapt: 'Anpassen',
  adaptLabel: (code: string) => `„${code}“ als eigene Zeile übernehmen und anpassen`,
  adapted: (code: string) => `„${code}“ steht jetzt als eigene Zeile in der Tabelle – Bedeutung anpassen`,
  sayFound: (code: string, meaning: string) => `${code} – ${meaning}, im Abkürzungsverzeichnis`,
};

/** A10: Grundliste – gängige Kürzel aus ICB4, GPM-Leitfaden und den Reports; jederzeit erweiterbar. */
export const ABBREV_BASE: Record<string, string> = {
  AG: 'Auftraggeber',
  AP: 'Arbeitspaket',
  APV: 'Arbeitspaket-Verantwortliche/r',
  AWT: 'Anwendungstechnik',
  DL: 'Dienstleister',
  DSGVO: 'Datenschutz-Grundverordnung',
  EV: 'Earned Value (Fertigstellungswert)',
  EW: 'Eintrittswahrscheinlichkeit',
  FAZ: 'Frühester Anfangszeitpunkt',
  FEZ: 'Frühester Endzeitpunkt',
  GF: 'Geschäftsführung',
  GL: 'Gebietsleitung',
  GPM: 'Deutsche Gesellschaft für Projektmanagement',
  ICB4: 'Individual Competence Baseline 4',
  IHK: 'Industrie- und Handelskammer',
  IPMA: 'International Project Management Association',
  KW: 'Kalenderwoche',
  LB: 'Leitung Buchhaltung',
  MA: 'Mitarbeiter/in',
  MTA: 'Meilenstein-Trendanalyse',
  PA: 'Projektassistenz',
  Ph: 'Personenstunden',
  PL: 'Projektleitung',
  PM: 'Projektmanagement',
  PMA: 'Projektmitarbeiter/in',
  PMO: 'Projektmanagement-Office',
  PSP: 'Projektstrukturplan',
  QM: 'Qualitätsmanagement',
  QMB: 'Beauftragte/r Qualitätsmanagement',
  RW: 'Risikowert',
  SAZ: 'Spätester Anfangszeitpunkt',
  SEZ: 'Spätester Endzeitpunkt',
  SH: 'Stakeholder',
  TL: 'Teamleitung',
  TW: 'Tragweite',
};

const LETTER = 'A-Za-zÄÖÜäöüß0-9';
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** „Projektbüro (PA)“ → PA = Projektbüro (Wort mit Kleinbuchstaben, gleicher Anfangsbuchstabe – nicht „QMB (CG)“). */
export function explainedIn(texts: readonly string[]): Map<string, string> {
  const own = new Map<string, string>();
  for (const t of texts)
    for (const m of t.matchAll(/([A-ZÄÖÜa-zäöüß][A-Za-zÄÖÜäöüß\- ]{1,60}?)\s*\(([A-ZÄÖÜ][A-ZÄÖÜ0-9]{1,4})\)/g)) {
      // von hinten: das letzte Wort („Projektbüro (PB)“) oder so viele Wörter, wie das Kürzel Anfangsbuchstaben hat
      const words = m[1].trim().split(/\s+/);
      const code = m[2];
      const last = words.at(-1)!;
      const many = words.slice(-code.length);
      const initials = many.map((w) => w[0]?.toUpperCase()).join('');
      const word = many.length === code.length && initials === code.replace(/[0-9]/g, '').slice(0, many.length) && many.length > 1 ? many.join(' ') : last;
      if (/[a-zäöüß]/.test(word) && word[0].toUpperCase() === code[0]) own.set(code, word);
    }
  return own;
}

/** Eigene Einträge eines Projekts (leere Kürzel weg, Leerzeichen am Rand weg). */
export function ownAbbrevs(p: Pick<Project, 'abbrevs'> | undefined): AbbrevItem[] {
  return (p?.abbrevs ?? []).map((a) => ({ ...a, code: a.code.trim(), meaning: a.meaning?.trim() })).filter((a) => a.code);
}

/** Alle bekannten Abkürzungen eines Projekts: Grundliste, dann Erklärungen im Text, dann eigene (gewinnen). Eigene ohne
 *  Bedeutung zählen nicht als bekannt (sie stehen aber im Kapitel). */
export function abbrevMap(p: Pick<Project, 'abbrevs'> | undefined, texts: readonly string[] = []): Map<string, string> {
  const m = new Map<string, string>(Object.entries(ABBREV_BASE));
  for (const [k, v] of explainedIn(texts)) m.set(k, v);
  for (const [k, v] of ownMeanings(p)) m.set(k, v);
  return m;
}

/** Suchmuster für eine Menge Kürzel: ganzes Wort, längere zuerst („QMB“ vor „QM“). */
export function abbrevPattern(codes: Iterable<string>): RegExp | null {
  const list = [...new Set(codes)].filter(Boolean).sort((a, b) => b.length - a.length || a.localeCompare(b));
  if (!list.length) return null;
  // nicht vor „-Ziffer“: CG-1.6.4 ist ein PSP-Code, keine Abkürzung im Text
  return new RegExp(`(?<![${LETTER}])(${list.map(reEsc).join('|')})(?![${LETTER}]|-[0-9])`, 'g');
}

/** Kandidat für eine noch unbekannte Abkürzung: 2–5 Zeichen, beginnt groß, nur Großbuchstaben/Ziffern, mind. 2 Buchstaben. */
export const CANDIDATE = new RegExp(`(?<![${LETTER}])([A-ZÄÖÜ][A-ZÄÖÜ0-9]{1,4})(?![${LETTER}])`, 'g');
/** Kurze Großschreibungen, die keine Abkürzung im Sinne des Glossars sind (Einheiten, römische Zahlen, Antworten). */
const NOT_ABBR = new Set(['OK', 'JA', 'NEIN', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'XL', 'XS', 'XXL', 'EUR', 'CET', 'UTC']);
export function isCandidate(code: string): boolean {
  return /^[A-ZÄÖÜ][A-ZÄÖÜ0-9]{1,4}$/.test(code) && (code.match(/[A-ZÄÖÜ]/g)?.length ?? 0) >= 2 && !NOT_ABBR.has(code);
}

/** Anker im Report (eindeutig, nur sichere Zeichen; „n.N“, „LB / LtB“ gehen auch). */
export function abbrevAnchor(code: string): string {
  return `abk-${[...code].map((c) => (/[A-Za-z0-9]/.test(c) ? c : `_${c.codePointAt(0)!.toString(16)}`)).join('')}`;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

/** Elemente, in denen nichts verlinkt wird (A5). */
const SKIP_TAGS = new Set(['head', 'title', 'style', 'script', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'nav', 'svg', 'a', 'button', 'textarea', 'figcaption']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** Klassen bzw. Attribute, deren Inhalt nicht verlinkt wird: Unterschriftsfelder, Glossar selbst, ausdrücklich ausgenommen */
const SKIP_ATTR = /\bdata-noabk\b|class="[^"]*\b(?:signs|sign|release|sheethead__qr|toc|abklist)\b/;

/**
 * Geht den Text eines HTML-Dokuments durch (außerhalb der ausgenommenen Stellen) und ruft `fn` je Textstück; gibt
 * das HTML mit den Rückgaben zurück. Robust gegen nicht geschlossene Elemente (schließendes Tag nimmt alles bis zum
 * passenden öffnenden vom Stapel).
 */
function mapText(html: string, fn: (text: string) => string): string {
  const out: string[] = [];
  const stack: { tag: string; skip: boolean }[] = [];
  const skipping = () => stack.some((s) => s.skip);
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
  let last = 0;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const text = html.slice(last, m.index);
    if (text) out.push(skipping() ? text : fn(text));
    out.push(m[0]);
    last = re.lastIndex;
    const tag = m[1]?.toLowerCase();
    if (!tag) continue;
    if (m[0][1] === '/') {
      const i = stack.map((s) => s.tag).lastIndexOf(tag);
      if (i >= 0) stack.length = i;
    } else if (!VOID.has(tag) && !m[0].endsWith('/>')) {
      stack.push({ tag, skip: SKIP_TAGS.has(tag) || SKIP_ATTR.test(m[0]) });
    }
  }
  const rest = html.slice(last);
  if (rest) out.push(skipping() ? rest : fn(rest));
  return out.join('');
}

/** Welche der Kürzel kommen im (verlinkbaren) Text des HTML vor? */
export function abbrevsIn(html: string, codes: Iterable<string>): Set<string> {
  const re = abbrevPattern(codes);
  const found = new Set<string>();
  if (!re) return found;
  mapText(html, (t) => {
    for (const m of unesc(t).matchAll(re)) found.add(m[1]);
    return t;
  });
  return found;
}

/** Reiner Text des HTML (für Erklärungen wie „Projektbüro (PA)“). */
export function htmlText(html: string): string {
  const parts: string[] = [];
  mapText(html, (t) => (parts.push(unesc(t)), t));
  return parts.join(' ');
}

/** A5: jedes Vorkommen eines Kürzels im Text als Link auf seine Zeile im Glossar. */
export function linkAbbrevs(html: string, codes: Iterable<string>): string {
  const re = abbrevPattern(codes);
  if (!re) return html;
  return mapText(html, (t) => {
    // Text ist schon HTML-maskiert; Kürzel enthalten kein & < > – Suche direkt im maskierten Text, Entitäten
    // („&amp;“) zählen als Buchstaben-Grenze nicht mit, weil „amp“ klein geschrieben ist und kein Kürzel trifft.
    return t.replace(re, (code) => `<a class="abk" href="#${abbrevAnchor(code)}">${code}</a>`);
  });
}

export interface GlossRow {
  code: string;
  meaning: string;
  own: boolean;
}

/** A3/A9: Zeilen des Kapitels – vorkommende bekannte und alle eigenen, alphabetisch (ohne Groß-/Kleinschreibung).
 *  Mehrere eigene Einträge zum selben Kürzel stehen in einer Zeile, mit „;“ getrennt. */
export function glossRows(p: Pick<Project, 'abbrevs'> | undefined, used: ReadonlySet<string>, known: ReadonlyMap<string, string>): GlossRow[] {
  const rows = new Map<string, GlossRow>();
  for (const code of used) {
    const m = known.get(code);
    if (m) rows.set(code, { code, meaning: m, own: false });
  }
  const own = new Map<string, string[]>();
  for (const a of ownAbbrevs(p)) own.set(a.code, [...(own.get(a.code) ?? []), ...(a.meaning ? [a.meaning] : [])]);
  for (const [code, ms] of own) rows.set(code, { code, meaning: [...new Set(ms)].join('; '), own: true });
  return [...rows.values()].sort((a, b) => a.code.localeCompare(b.code, 'de', { sensitivity: 'base' }) || a.code.localeCompare(b.code));
}

/** Zeilen des Kapitels aus dem Bericht-HTML (das Kapitel selbst zählt nicht mit, `data-noabk`). V179: auch für Formular 17.1. */
export function glossaryRowsOf(html: string, p: Pick<Project, 'abbrevs'>): GlossRow[] {
  const known = abbrevMap(p, [htmlText(html)]);
  return glossRows(p, abbrevsIn(html, known.keys()), known);
}

/** Kapitel 17.1 im Bericht – Zeilen wie im Report („AP – Arbeitspaket“), je Zeile ein Anker. */
export function glossaryHtml(chapter: string, rows: readonly GlossRow[]): string {
  const body = rows.length
    ? `<ul class="abklist">${rows.map((r) => `<li id="${abbrevAnchor(r.code)}"><span class="abklist__k">${esc(r.code)}</span> – <span class="abklist__v">${esc(r.meaning || '…')}</span></li>`).join('')}</ul>`
    : `<p class="note">${esc(ABBREV_TEXT.empty)}</p>`;
  return `<section id="f-abbrevs" data-noabk=""><h2>${esc(`${chapter} ${ABBREV_TEXT.title}`)}</h2>${body}</section>`;
}

/** CSS für Bericht: Links ohne Farbe und Unterstrich (A6), Liste wie im Report eingerückt. */
export const ABBREV_CSS = `a.abk { color: inherit; text-decoration: none; }
.abklist { list-style: none; margin: 6pt 0 0 18pt; padding: 0; } .abklist li { margin: 0 0 7pt; break-inside: avoid; } .abklist__k { font-weight: 600; }`;

/**
 * Ganzer Ablauf für den Bericht: Abkürzungen im fertigen HTML finden, Kapitel vor `</body>` einsetzen (nach den
 * Anlagen), dann alle Vorkommen verlinken. `chapter` = Nummer des Formulars (17.1).
 */
export function withGlossary(html: string, p: Pick<Project, 'abbrevs'>, chapter: string): string {
  const rows = glossaryRowsOf(html, p);
  const at = html.lastIndexOf('</body>');
  const withChapter = at < 0 ? html + glossaryHtml(chapter, rows) : `${html.slice(0, at)}${glossaryHtml(chapter, rows)}\n${html.slice(at)}`;
  return linkAbbrevs(withChapter, rows.map((r) => r.code));
}

/** A7: Abkürzungen in einem Text – für Tooltip und Unterlinie in der Anwendung. */
export function findAbbrevs(text: string, known: ReadonlyMap<string, string>): { code: string; at: number; meaning?: string }[] {
  const out: { code: string; at: number; meaning?: string }[] = [];
  const re = abbrevPattern(known.keys());
  if (re) for (const m of text.matchAll(re)) out.push({ code: m[1], at: m.index!, meaning: known.get(m[1]) });
  for (const m of text.matchAll(CANDIDATE)) if (!known.has(m[1]) && isCandidate(m[1]) && !out.some((o) => o.at === m.index)) out.push({ code: m[1], at: m.index! });
  return out.sort((a, b) => a.at - b.at);
}

/** Nur die eigenen Bedeutungen (Organigramm: eigene gewinnen vor Text und Grundliste). */
export function ownMeanings(p: Pick<Project, 'abbrevs'> | undefined): Map<string, string> {
  const m = new Map<string, string>();
  for (const a of ownAbbrevs(p)) if (a.meaning) m.set(a.code, m.has(a.code) ? `${m.get(a.code)}; ${a.meaning}` : a.meaning);
  return m;
}

/**
 * V177 (Enrico 22:00 „Es fehlt auch immer ein Zurück-Button, wenn man aus dem Glossar wieder an die Stelle zurück
 * will“): Im Bericht am Bildschirm merkt sich ein Sprung über einen Verweis im Dokument (Abkürzung, Inhalt) die Stelle;
 * unten rechts erscheint „↩︎ Zurück zur Stelle“ (auch Esc). Der Knopf hängt per Skript am Dokument (übersteht das
 * Aufteilen in Seiten durch Paged.js), Stil direkt am Knopf, beim Drucken weg. Im PDF übernimmt das der Betrachter
 * (Vorschau ⌘[, Acrobat Alt+←).
 */
export const BACK_LABEL = '↩︎ Zurück zur Stelle';
export const BACK_SCRIPT = `<script>(function(){var y=null,from=null,b=null;
function btn(){if(b)return b;b=document.createElement('button');b.type='button';b.className='backbtn';b.textContent=${JSON.stringify(BACK_LABEL)};
b.setAttribute('style','position:fixed;right:16px;bottom:16px;z-index:50;padding:7px 14px;border-radius:8px;border:1px solid #8a8a8a;background:#fff;color:#1b1b1b;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)');
b.onclick=function(){if(y===null)return;window.scrollTo(0,y);if(from&&from.isConnected)from.focus({preventScroll:true});y=null;b.hidden=true;};
document.body.appendChild(b);return b;}
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href^="#"]'):null;if(!a)return;y=window.scrollY;from=a;btn().hidden=false;},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&b&&!b.hidden)b.click();});
window.addEventListener('beforeprint',function(){if(b)b.hidden=true;});})();</script>`;
