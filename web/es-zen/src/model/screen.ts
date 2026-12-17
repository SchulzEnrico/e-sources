/**
 * A364 (F-282, Doc A362, Stufe 2, S8): Fragebögen AUDIT, Fagerström, ASSIST – reine Logik.
 *
 * Rechte, geprüft am 17.12.2026:
 * AUDIT – als WHO-Instrument gemeinfrei, ohne Erlaubnis nutzbar, solange nichts berechnet und nichts wesentlich geändert wird
 *   (auditscreen.org/about/faqs). Wortlaut: deutsche Fassung 1 (Lübeck) von dort, dieselbe wie in der S3-Leitlinie. NICHT umformulieren.
 * Fagerström – das englische Original darf laut NIH (cde.nida.nih.gov/node/29) frei wiedergegeben werden; die deutsche Testausgabe
 *   verkauft Hogrefe, für den deutschen Wortlaut gibt es keine klare Auskunft. Deshalb verlinken und nur die Punkte eintragen.
 * ASSIST – WHO und Adelaide University verlangen eine Erlaubnis. Verlinken und nur die Punkte eintragen.
 *
 * Gespeichert werden nur Tag und Punkte, nie die Antworten, und erst, wenn man es antippt. Sie liegen in `habitSet`: ohne
 * Einwilligung, beim Zurücknehmen und im verbundenen Ordner sind sie damit genauso weg wie alles andere aus „Gewohnheiten“.
 * Schutzregeln: kein Lob unter der Grenze, nie zum plötzlichen Aufhören raten, die Diagnose stellt nur die Praxis.
 */
import * as D from './data';
import { type GroupId, type Test, type TestId, agreed, editSet } from './habits';
import { type Source, type Use, ASK, LESS, NOT_SUDDEN, alkWeek, young } from './habitRate';

export interface Question { q: string; sub?: string; a: [text: string, points: number][] }
const often = (week: string): Question['a'] => [['Niemals', 0], ['Seltener als 1 mal im Monat', 1], ['1 mal im Monat', 2], [week, 3], ['Täglich oder fast täglich', 4]];
const harm: Question['a'] = [['Nein', 0], ['Ja, aber nicht im letzten Jahr', 2], ['Ja, im letzten Jahr', 4]];
/** Wörtlich, auch „wieviel“ und „Alkoholgenuß“ */
export const AUDIT: Question[] = [
  { q: 'Wie oft nehmen Sie ein alkoholisches Getränk zu sich?', a: [['Niemals', 0], ['1 mal im Monat oder seltener', 1], ['2 bis 4 mal im Monat', 2], ['2 bis 3 mal pro Woche', 3], ['4 mal oder mehrmals in der Woche', 4]] },
  { q: 'Wenn Sie alkoholische Getränke zu sich nehmen, wieviel trinken Sie dann typischerweise an einem Tag?', sub: 'Ein alkoholhaltiges Getränk ist z.B. ein kleines Glas oder eine Flasche Bier, ein kleines Glas Wein oder Sekt, ein einfacher Schnaps oder ein Glas Likör.', a: [['1 - 2', 0], ['3 - 4', 1], ['5 - 6', 2], ['7 - 9', 3], ['10 oder mehr', 4]] },
  { q: 'Wie oft trinken Sie 6 oder mehr Gläser Alkohol bei einer Gelegenheit?', a: often('1 mal pro Woche') },
  { q: 'Wie oft haben Sie in den letzten 12 Monaten erlebt, dass Sie nicht mehr mit dem Trinken aufhören konnten, nachdem Sie einmal begonnen hatten?', a: often('1 mal pro Woche') },
  { q: 'Wie oft passierte es in den letzten 12 Monaten, dass Sie wegen des Trinkens Erwartungen, die man normaler Weise an Sie hat, nicht mehr erfüllen konnten?', a: often('1 mal pro Woche') },
  { q: 'Wie oft brauchten Sie während der letzten 12 Monate am Morgen ein alkoholisches Getränk, um sich nach einem Abend mit viel Alkoholgenuß wieder fit zu fühlen?', a: often('1 mal in der Woche') },
  { q: 'Wie oft hatten Sie während der letzten 12 Monate wegen Ihrer Trinkgewohnheiten Schuldgefühle oder Gewissensbisse?', a: often('1 mal in der Woche') },
  { q: 'Wie oft haben Sie sich während der letzten 12 Monate nicht mehr an den vorangegangenen Abend erinnern können, weil Sie getrunken hatten?', a: often('1 mal in der Woche') },
  { q: 'Haben Sie sich oder eine andere Person unter Alkoholeinfluss schon mal verletzt?', a: harm },
  { q: 'Hat ein Verwandter, Freund oder auch ein Arzt schon einmal Bedenken wegen Ihres Trinkverhaltens geäußert oder vorgeschlagen, dass Sie Ihren Alkoholkonsum einschränken?', a: harm },
];
/** Wer „Niemals“ antwortet, für den sind Frage 2 bis 8 hinfällig (WHO-Handbuch 2001): Es geht mit 9 und 10 weiter */
export const askedIn = (first: number | null | undefined): number[] => AUDIT.map((_, i) => i).filter((i) => first !== 0 || i === 0 || i > 7);
export const sumOf = (a: (number | null)[]): number | null => { const l = askedIn(a[0]).map((i) => a[i]); return l.some((x) => x == null) ? null : l.reduce<number>((n, x) => n + x!, 0); };

export const LINKS = {
  audit: { name: 'AUDIT der WHO, deutsche Fassung Lübeck (auditscreen.org)', url: 'https://auditscreen.org/translations/' },
  score: { name: 'auditscreen.org', url: 'https://auditscreen.org/about/scoring-audit/' },
  fager: { name: 'Bundesinstitut für Öffentliche Gesundheit', url: 'https://shop.bioeg.de/pdf/31350018.pdf' },
  fager2: { name: 'Universität Würzburg', url: 'https://www.uni-wuerzburg.de/fileadmin/99122100/fagerstroemtest.pdf' },
  assist: { name: 'WHO-Handbuch zum ASSIST', url: 'https://www.afro.who.int/sites/default/files/2017-06/9789241599382_eng.pdf' },
  assistForms: { name: 'ASSIST Portal der Adelaide University', url: 'https://assistportal.adelaide.edu.au/resources/' },
  assistWeb: { name: 'eASSIST', url: 'https://eassist.assistportal.com.au/#/e-assist' },
} satisfies Record<string, Source>;

export interface Bogen { id: TestId; name: string; about: string; hint: string; max: number }
export const BOGEN: Bogen[] = [
  { id: 'audit', name: 'AUDIT', about: 'Alkohol', hint: '10 Fragen der WHO, etwa 3 Minuten, gleich hier', max: 40 },
  { id: 'fager', name: 'Fagerström-Test', about: 'Zigaretten', hint: '6 Fragen auf einer anderen Seite, hier trägst du die Punkte ein', max: 10 },
  { id: 'assist', name: 'ASSIST', about: 'alle Stoffe, auch Cannabis, Medikamente und andere Drogen', hint: '8 Fragen der WHO auf einer anderen Seite, hier trägst du die Punkte ein', max: 39 },
];
export const bogenOf = (id: TestId): Bogen => BOGEN.find((b) => b.id === id)!;
/** Stoffgruppen des ASSIST; `g` = passt zu diesen Gewohnheiten, `stop` = Entzug kann gefährlich werden */
export const SUBS: { id: string; name: string; g: GroupId[]; stop?: keyof typeof NOT_SUDDEN; max?: number }[] = [
  { id: 'tabak', name: 'Tabak', g: ['nik'], max: 31 }, { id: 'alkohol', name: 'Alkohol', g: ['alk'], stop: 'alk' }, { id: 'cannabis', name: 'Cannabis', g: ['can'] }, { id: 'kokain', name: 'Kokain', g: [] }, { id: 'amphetamine', name: 'Amphetamine', g: [] },
  { id: 'inhalantien', name: 'Schnüffelstoffe', g: [] }, { id: 'beruhigung', name: 'Schlaf- und Beruhigungsmittel', g: ['benzo'], stop: 'benzo' }, { id: 'halluzinogene', name: 'Halluzinogene', g: [] }, { id: 'opioide', name: 'Opioide', g: ['opi'], stop: 'opi' }, { id: 'andere', name: 'Andere Drogen, auch GHB', g: ['ghb'], stop: 'benzo' },
];
export const subOf = (id: string | undefined) => SUBS.find((s) => s.id === id);
export const maxOf = (id: TestId, sub?: string): number => (id === 'assist' ? (subOf(sub)?.max ?? 39) : bogenOf(id).max);
export const testName = (t: Pick<Test, 'kind' | 'sub'>): string => `${bogenOf(t.kind).name}${t.kind === 'assist' ? `, ${subOf(t.sub)?.name ?? ''}` : ''}`;

/** `level` 0 = unter der Grenze, 1 = darüber, 2 = spricht für eine Abhängigkeit */
export interface Result { level: 0 | 1 | 2; word: string; text: string; /** steht abgesetzt, darf nie fehlen */ safe?: string; source: Source; free?: true }
export const ONLY = 'Ob jemand abhängig ist, stellt nur eine Ärztin oder ein Arzt fest.';
const TALK = 'Sprich mit deiner Praxis oder einer Suchtberatung darüber. Das Ergebnis kannst du dorthin mitnehmen.';
export function resultOf(t: Pick<Test, 'kind' | 'sub' | 'points'>): Result {
  const n = t.points;
  if (t.kind === 'audit') {
    const source = LINKS.score;
    if (n >= 15) return { level: 2, word: 'spricht für eine Abhängigkeit', text: `Ab 15 Punkten ist eine Alkoholabhängigkeit wahrscheinlich. ${TALK}`, safe: NOT_SUDDEN.alk, source };
    if (n >= 8) return { level: 1, word: 'riskant oder schon schädlich', text: `Ab 8 Punkten besteht der Verdacht auf ein Alkoholproblem. Je mehr Punkte, desto wahrscheinlicher ist eine Abhängigkeit. ${TALK}`, safe: NOT_SUDDEN.alk, source };
    return { level: 0, word: n ? 'geringes Risiko' : '', text: n ? `Unter 8 Punkten gilt das Risiko als gering, aber nicht als null. ${LESS}` : `0 Punkte: kein Hinweis auf ein Problem mit Alkohol.`, source };
  }
  if (t.kind === 'fager') {
    const word = n >= 8 ? 'sehr stark' : n >= 6 ? 'stark' : n >= 3 ? 'mittel' : 'gering';
    return { level: n >= 6 ? 2 : n >= 3 ? 1 : 0, word: `Abhängigkeit ${word}`, text: `${n < 3 ? 'Auch wenige Zigaretten schaden, eine unbedenkliche Menge gibt es nicht.' : 'So stark ist dein Körper an Nikotin gewöhnt. Gegen das Verlangen gibt es wirksame Hilfe.'} Möchtest du etwas ändern, beraten dich deine Praxis, deine Apotheke oder das Rauchfrei-Telefon.`, source: LINKS.fager, free: true };
  }
  const s = subOf(t.sub); const mid = t.sub === 'alkohol' ? 11 : 4; const source = LINKS.assist;
  const safe = s?.stop ? `${NOT_SUDDEN[s.stop]}${s.stop === 'opi' ? ' Danach verträgt der Körper weniger: Die gewohnte Menge kann dann lebensgefährlich sein.' : ''}` : undefined;
  if (n >= 27) return { level: 2, word: 'hohes Risiko', text: `Ab 27 Punkten ist eine Abhängigkeit wahrscheinlich. ${TALK}`, ...(safe ? { safe } : {}), source };
  if (n >= mid) return { level: 1, word: 'mittleres Risiko', text: `${mid} bis 26 Punkte sprechen für Schäden an der Gesundheit oder im Alltag, jetzt oder später. ${TALK}`, ...(safe ? { safe } : {}), source };
  return { level: 0, word: 'geringes Risiko', text: `Bis ${mid - 1} Punkte gilt das Risiko als gering. Unbedenklich heißt das nicht.`, source };
}

// ---------------------------------------------------------------- Speichern
export const testsOf = (p: Pick<D.Profile, 'habitSet'>): Test[] => (p.habitSet?.tests ?? []).filter((t) => !t.gone).sort((a, b) => b.day.localeCompare(a.day) || b.created - a.created);
export const putTest = (p: D.Profile, t: Omit<Test, 'created'>): D.Profile => (agreed(p) ? editSet(p, { tests: [...(p.habitSet?.tests ?? []).filter((x) => x.id !== t.id), { ...t, created: Math.max(Date.now(), (p.habitSet?.wiped ?? 0) + 1) }] }) : p);
/** Gelöscht bleibt nur die Kennung stehen, damit ein anderes Gerät das Ergebnis nicht zurückbringt */
export const dropTest = (p: D.Profile, id: string): D.Profile => editSet(p, { tests: (p.habitSet?.tests ?? []).map((t) => (t.id === id ? { id, kind: t.kind, day: '', points: 0, created: t.created, changed: Math.max(Date.now(), t.created + 1), gone: true as const } : t)) });
/** Das neueste Ergebnis je Fragebogen und Stoff */
export const latest = (p: Pick<D.Profile, 'habitSet'>, kind: TestId, sub?: string): Test | undefined => testsOf(p).find((t) => t.kind === kind && (kind !== 'assist' || !sub || t.sub === sub));

// ---------------------------------------------------------------- Anbieten (S8)
export const PAUSE = 92;
/** Welcher Fragebogen zu einer Gewohnheit passt. Vape: Fagerström gilt nur für Zigaretten, eine eigene Skala fehlt. */
export const bogenFor = (g: GroupId): { id: TestId; sub?: string } | null => (g === 'alk' ? { id: 'audit' } : g === 'nik' ? { id: 'fager' } : ['can', 'benzo', 'opi', 'ghb', 'droge'].includes(g) ? { id: 'assist', sub: SUBS.find((s) => s.g.includes(g))?.id } : null);
const offerKey = (id: TestId, sub?: string) => `bogen:${id}${sub ? `:${sub}` : ''}`;
/** Höchstens alle drei Monate, gerechnet ab dem letzten Angebot oder Ergebnis; selbst starten geht immer */
export function offer(p: D.Profile, g: GroupId, day: string): { id: TestId; sub?: string } | null {
  const b = bogenFor(g); if (!b || p.habitSet?.plain || young(p)) return null;
  const near = D.addDays(day, -PAUSE); const told = p.habitSet?.seen?.[offerKey(b.id, b.sub)] ?? ''; const done = latest(p, b.id, b.sub)?.day ?? '';
  return told > near || done > near ? null : b;
}
export const offered = (seen: Record<string, string>, g: GroupId, day: string): Record<string, string> => { const b = bogenFor(g); return b ? { ...seen, [offerKey(b.id, b.sub)]: day } : seen; };

// ---------------------------------------------------------------- Ziel „alkoholfreie Tage“
/**
 * Darf das Ziel angeboten werden? Spricht ein Fragebogen für eine Abhängigkeit, geht es zuerst in die Praxis. Über 81 g in der
 * Woche gilt dasselbe, bis der AUDIT etwas anderes sagt: Wer viel trinkt, soll nicht durch ein Ziel plötzlich aussetzen.
 */
export function freeGate(p: D.Profile, l: Use[], day: string): 'ok' | 'ask' | 'test' | 'young' {
  if (young(p)) return 'young';
  const a = latest(p, 'audit'), s = latest(p, 'assist', 'alkohol');
  if ((a && resultOf(a).level === 2) || (s && resultOf(s).level === 2)) return 'ask';
  return Math.max(alkWeek(l, day).g, alkWeek(l, D.addDays(day, -7)).g) > 81 && !(a && a.day > D.addDays(day, -PAUSE)) ? 'test' : 'ok';
}
export const GATE = { ask: `Dein Fragebogen spricht für eine Abhängigkeit. Sprich zuerst mit deiner Praxis, bevor du dir hier ein Ziel setzt. ${NOT_SUDDEN.alk}`, test: `In den letzten zwei Wochen lag Alkohol über 81 g in 7 Tagen. Mach zuerst den AUDIT-Fragebogen im Bereich „Gewohnheiten“. ${NOT_SUDDEN.alk}`, young: 'Das Ziel gibt es nur für Erwachsene. Jugendliche sollen nach der DGE ganz auf Alkohol verzichten.' } as const;
export { ASK };
