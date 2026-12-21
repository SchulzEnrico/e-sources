/**
 * A421 – Fragebögen zur mentalen Gesundheit (Doc A420b F1–F8 und F5a, Enrico 20.12.2026 16:25 „wir bauen das nach deinen Vorschlägen.
 * Mach es so, dass es Sinn ergibt und den Anwendern eine Hilfe ist“; 16:26 „Beruhend auf offiziellen Angaben“).
 *
 * Wortlaut nur aus den offiziellen deutschen Fassungen, am 20.12.2026 aufgerufen – nichts umformuliert, gekürzt oder ergänzt
 * (einzige Ausnahme: ein fehlendes Leerzeichen nach dem Komma in PHQ-9 Frage 3 der PDF-Fassung):
 *  • PHQ-9 „German for Germany“ und GAD-7 „German for Austria“ von phqscreeners.com (Pfizer). Für Deutschland gibt es dort keinen eigenen
 *    GAD-7 und keinen deutschen PHQ-4. Nutzung: „Für die Vervielfältigung, Übersetzung, Darstellung oder Verteilung ist keine Genehmigung
 *    erforderlich.“
 *  • Auswertung PHQ-9: autorisiertes deutsches Manual „PHQ-D Gesundheitsfragebogen für Patienten“ (Löwe, Spitzer, Zipfel, Herzog, Pfizer 2002,
 *    2. Auflage), Abschnitt 4.2, Universitätsklinikum Heidelberg.
 *  • Auswertung GAD-7 und Kurztest: „Instructions for Patient Health Questionnaire (PHQ) and GAD-7 Measures“ (phqscreeners.com, englisch).
 *  • WHO-5: „WHO (Fünf) – Fragebogen zum Wohlbefinden (Version 1998)“, Psychiatric Research Unit, WHO Collaborating Center for Mental Health,
 *    Hillerød; Schwelle aus „The World Health Organization-Five Well-Being Index (WHO-5)“, WHO 2024 (CC BY-NC-SA 3.0 IGO).
 * Kurztest = PHQ-2 und GAD-2: die ersten beiden Fragen von PHQ-9 und GAD-7, je mit ihren eigenen Antwortstufen (so setzt sich der PHQ-4 zusammen).
 *
 * Fest (Doc A362, A420b): keine Diagnose, kein Rot, kein Lob, kein Vorwurf, keine Serie; aus Befinden wird nichts geschätzt, nur die eigenen
 * Worte und die Zahl der Tage genannt. Eigenes Feld `profile.mind` mit eigener Einwilligung (`MIND_CONSENT`), nie in `outFile`, `shareOf`,
 * Suche oder Überblick. PHQ-9 Frage 9 (`Q9`): jede Antwort außer „Überhaupt nicht“ zeigt sofort die Hilfe-Nummern und den Halteplan.
 */
import { type Curve, type CurvePoint, PAD, ticksOf } from './vitalCurve';

export const CHECKED = '20.12.2026';
export type MindId = 'who5' | 'kurz' | 'phq9' | 'gad7';
export interface Src { name: string; url: string; note?: string }
export interface Scale { a: [text: string, points: number][] }
export interface Form {
  id: MindId; name: string; long: string; about: string; minutes: number;
  /** Anleitung wörtlich; `stem` steht vor jeder Aussage (WHO-5) */
  intro: string; stem?: string;
  /** je Frage Text und Antwortstufen (Kurztest: zwei verschiedene Stufen) */
  items: { q: string; scale: Scale; from?: MindId }[];
  /** nicht gezählte Zusatzfrage (PHQ-9) */
  extra?: { q: string; a: string[] };
  credit: string; src: Src[]; max: number;
}

const PHQ: Scale = { a: [['Überhaupt nicht', 0], ['An einzelnen Tagen', 1], ['An mehr als der Hälfte der Tage', 2], ['Beinahe jeden Tag', 3]] };
const GAD: Scale = { a: [['Nie', 0], ['An manchen Tagen', 1], ['An mehr als der Hälfte der Tage', 2], ['Beinahe jeden Tag', 3]] };
const WHO: Scale = { a: [['Die ganze Zeit', 5], ['Meistens', 4], ['Etwas mehr als die Hälfte der Zeit', 3], ['Etwas weniger als die Hälfte der Zeit', 2], ['Ab und zu', 1], ['Zu keinem Zeitpunkt', 0]] };

export const PHQ9_Q = [
  'Wenig Interesse oder Freude an Ihren Tätigkeiten',
  'Niedergeschlagenheit, Schwermut oder Hoffnungslosigkeit',
  'Schwierigkeiten, ein- oder durchzuschlafen, oder vermehrter Schlaf',
  'Müdigkeit oder Gefühl, keine Energie zu haben',
  'Verminderter Appetit oder übermäßiges Bedürfnis zu essen',
  'Schlechte Meinung von sich selbst; Gefühl, ein Versager zu sein oder die Familie enttäuscht zu haben',
  'Schwierigkeiten, sich auf etwas zu konzentrieren, z. B. beim Zeitungslesen oder Fernsehen',
  'Waren Ihre Bewegungen oder Ihre Sprache so verlangsamt, dass es auch anderen auffallen würde? Oder waren Sie im Gegenteil „zappelig“ oder ruhelos und hatten dadurch einen stärkeren Bewegungsdrang als sonst?',
  'Gedanken, dass Sie lieber tot wären oder sich Leid zufügen möchten',
];
export const GAD7_Q = [
  'Gefühle der Nervosität, Ängstlichkeit oder Anspannung',
  'Unfähigkeit, Sorgen zu stoppen oder zu kontrollieren',
  'Übermäßige Sorgen bezüglich verschiedener Angelegenheiten',
  'Schwierigkeiten, sich zu entspannen',
  'So rastlos sein, dass das Stillsitzen schwer fällt',
  'Schnelle Verärgerung oder Gereiztheit',
  'Angstgefühle, so als könnte etwas Schreckliches passieren',
];
const PHQ_INTRO = 'Wie oft fühlten Sie sich im Verlauf der letzten 2 Wochen durch die folgenden Beschwerden beeinträchtigt?';
const GAD_INTRO = 'Wie oft fühlten Sie sich im Verlauf der letzten 2 Wochen durch folgende Beschwerden beeinträchtigt?';
const PHQ_CREDIT = 'Entwickelt von Dr. Robert L. Spitzer, Dr. Janet B.W. Williams, Dr. Kurt Kroenke und Kollegen, mit Forschungsbeihilfe von Pfizer Inc. Für die Vervielfältigung, Übersetzung, Darstellung oder Verteilung ist keine Genehmigung erforderlich.';
const GAD_CREDIT = 'Entwickelt von Dr. Robert L. Spitzer, Dr. Janet B.W. Williams, Dr. Kurt Kroenke und Kollegen, unterstützt durch eine Forschungsförderung von Pfizer Inc. Die Vervielfältigung, Übersetzung, Abbildung oder Verbreitung bedarf keiner Genehmigung.';
export const SRC = {
  phq9: { name: 'PHQ-9, deutsche Fassung für Deutschland (phqscreeners.com, Pfizer)', url: 'https://www.phqscreeners.com/select-screener' },
  gad7: { name: 'GAD-7, deutsche Fassung für Österreich (phqscreeners.com, Pfizer)', url: 'https://www.phqscreeners.com/select-screener', note: 'Für Deutschland gibt es dort keine eigene Fassung.' },
  manual: { name: 'PHQ-D Manual, autorisierte deutsche Version (Löwe, Spitzer, Zipfel, Herzog; Pfizer 2002), Abschnitt 4.2', url: 'https://www.klinikum.uni-heidelberg.de/fileadmin/Psychosomatische_Klinik/download/PHQ_Manual1.pdf' },
  instr: { name: 'Instructions for Patient Health Questionnaire (PHQ) and GAD-7 Measures (phqscreeners.com, englisch)', url: 'https://www.phqscreeners.com/images/sites/g/files/g10016261/f/201412/instructions.pdf' },
  who5: { name: 'WHO (Fünf) – Fragebogen zum Wohlbefinden, Version 1998 (Psychiatric Research Unit, WHO Collaborating Center for Mental Health, Hillerød)', url: 'https://www.psykiatri-regionh.dk/who-5/Documents/WHO5_German.pdf', note: 'Diese deutsche Fassung stammt nicht von der WHO selbst.' },
  who2024: { name: 'The World Health Organization-Five Well-Being Index (WHO-5), WHO 2024, CC BY-NC-SA 3.0 IGO', url: 'https://cdn.who.int/media/docs/default-source/mental-health/who-5_english-original4da539d6ed4b49389e3afe47cda2326a.pdf' },
} satisfies Record<string, Src>;

export const FORMS: Form[] = [
  { id: 'who5', name: 'WHO-5', long: 'Fragebogen zum Wohlbefinden', about: 'Wohlbefinden, fünf Aussagen', minutes: 1,
    intro: 'Die folgenden Aussagen betreffen Ihr Wohlbefinden in den letzten zwei Wochen. Bitte markieren Sie bei jeder Aussage die Rubrik, die Ihrer Meinung nach am besten beschreibt, wie Sie sich in den letzten zwei Wochen gefühlt haben.',
    stem: 'In den letzten zwei Wochen …',
    items: ['… war ich froh und guter Laune', '… habe ich mich ruhig und entspannt gefühlt', '… habe ich mich energisch und aktiv gefühlt', '… habe ich mich beim Aufwachen frisch und ausgeruht gefühlt', '… war mein Alltag voller Dinge, die mich interessieren'].map((q) => ({ q, scale: WHO })),
    credit: '© Psychiatric Research Unit, WHO Collaborating Center for Mental Health, Frederiksborg General Hospital, DK-3400 Hillerød', src: [SRC.who5, SRC.who2024], max: 25 },
  { id: 'kurz', name: 'Kurztest (PHQ-4)', long: 'Niedergeschlagenheit und Angst, je zwei Fragen', about: 'Die ersten beiden Fragen aus PHQ-9 und GAD-7', minutes: 1,
    intro: PHQ_INTRO,
    items: [...PHQ9_Q.slice(0, 2).map((q) => ({ q, scale: PHQ, from: 'phq9' as const })), ...GAD7_Q.slice(0, 2).map((q) => ({ q, scale: GAD, from: 'gad7' as const }))],
    credit: `${PHQ_CREDIT} ${GAD_CREDIT}`, src: [SRC.phq9, SRC.gad7, SRC.instr], max: 12 },
  { id: 'phq9', name: 'PHQ-9', long: 'Gesundheitsfragebogen für Patienten', about: 'Niedergeschlagenheit, neun Fragen', minutes: 3,
    intro: PHQ_INTRO, items: PHQ9_Q.map((q) => ({ q, scale: PHQ })),
    extra: { q: 'Wenn eines oder mehrere der bisher in diesem Fragebogen beschriebenen Probleme bei Ihnen vorliegen, geben Sie bitte an, wie sehr diese Probleme es Ihnen erschwert haben, Ihre Arbeit zu tun, Ihren Haushalt zu regeln oder mit anderen Menschen zurecht zu kommen:', a: ['Überhaupt nicht erschwert', 'Etwas erschwert', 'Stark erschwert', 'Extrem erschwert'] },
    credit: PHQ_CREDIT, src: [SRC.phq9, SRC.manual], max: 27 },
  { id: 'gad7', name: 'GAD-7', long: 'Angst, Unruhe und Sorgen', about: 'Angst und Sorgen, sieben Fragen', minutes: 2,
    intro: GAD_INTRO, items: GAD7_Q.map((q) => ({ q, scale: GAD })), credit: GAD_CREDIT, src: [SRC.gad7, SRC.instr], max: 21 },
];
export const formOf = (id: MindId): Form => FORMS.find((f) => f.id === id)!;
/** PHQ-9 Frage 9 (Index 8) */
export const Q9 = 8;
export const q9Alarm = (id: MindId, a: (number | null)[]): boolean => id === 'phq9' && (a[Q9] ?? 0) > 0;

export const sumOf = (a: (number | null | undefined)[], n: number): number | null => (a.length >= n && a.slice(0, n).every((x) => typeof x === 'number') ? (a.slice(0, n) as number[]).reduce((s, x) => s + x, 0) : null);

// ---------------------------------------------------------------- Auswertung (F3: Satz aus der Quelle, neutral)
export interface Result { sum: number; max: number; /** Zahl in Worten der Quelle, wörtlich */ quote: string; /** woher der Satz stammt */ src: Src; /** Bereich, in dem die Summe liegt */ band?: string; /** welcher Bogen als Nächstes angeboten wird */ next?: MindId[]; percent?: number; parts?: { name: string; sum: number; max: number }[] }
export const ONLY = 'Ein Fragebogen gibt nur einen ersten Hinweis, keine Diagnose. Ob eine Erkrankung vorliegt, stellt nur eine Ärztin, ein Arzt oder eine Psychotherapeutin bzw. ein Psychotherapeut fest.';
export const PHQ9_QUOTE = {
  low: 'Ein Punktwert unter 5 entspricht praktisch immer dem Fehlen einer depressiven Störung',
  mild: 'ein Punktwert zwischen 5 und 10 wird zumeist bei Patienten mit leichten oder unterschwelligen depressiven Störungen gefunden und entspricht einem milden Schweregrad.',
  high: 'Bei Patienten mit Major Depression ist ein Punktwert von 10 und höher zu erwarten, wobei von einem mittleren (10-14), ausgeprägten (15-19) und schwersten (20-27) Ausmaß der Störung auszugehen ist.',
};
export const INSTR_QUOTE = {
  cut: 'cutpoints of 5, 10, and 15 represent mild, moderate, and severe levels of depressive, anxiety, and somatic symptoms, on the PHQ-9, GAD-7, and PHQ-15 respectively.',
  brief: 'For the ultra-brief measures (PHQ-2 and GAD-2), a score of 3 or greater should prompt administration of the full PHQ-9 and/or GAD-7, as well as a clinical interview to determine whether a mental disorder is present.',
};
export const WHO5_QUOTE = {
  raw: 'Der Rohwert kommt durch einfaches Addieren der Antworten zustande. Der Rohwert erstreckt sich von 0 bis 25, wobei 0 das geringste Wohlbefinden/niedrigste Lebensqualität und 25 grösstes Wohlbefinden, höchste Lebensqualität bezeichnen.',
  cut: 'A percentage score below 50 (or a raw score below 13) has been suggested as a cut-off',
};
const band = (s: number, l: [number, string][]): string => l.filter(([from]) => s >= from).pop()![1];
export function resultOf(id: MindId, a: (number | null)[]): Result | null {
  const f = formOf(id); const sum = sumOf(a, f.items.length); if (sum == null) return null;
  if (id === 'who5') return { sum, max: 25, percent: sum * 4, quote: WHO5_QUOTE.raw, src: SRC.who5, band: sum < 13 ? 'unter 13' : '13 oder mehr', next: sum < 13 ? ['phq9'] : undefined };
  if (id === 'kurz') {
    const d = (a[0] ?? 0) + (a[1] ?? 0); const g = (a[2] ?? 0) + (a[3] ?? 0);
    const next = [...(d >= 3 ? ['phq9' as const] : []), ...(g >= 3 ? ['gad7' as const] : [])];
    return { sum, max: 12, quote: INSTR_QUOTE.brief, src: SRC.instr, parts: [{ name: 'Niedergeschlagenheit (PHQ-2)', sum: d, max: 6 }, { name: 'Angst (GAD-2)', sum: g, max: 6 }], next: next.length ? next : undefined };
  }
  if (id === 'phq9') return { sum, max: 27, src: SRC.manual, quote: sum < 5 ? PHQ9_QUOTE.low : sum < 10 ? PHQ9_QUOTE.mild : PHQ9_QUOTE.high, band: band(sum, [[0, '0 bis 4'], [5, '5 bis 9'], [10, '10 bis 14'], [15, '15 bis 19'], [20, '20 bis 27']]) };
  return { sum, max: 21, src: SRC.instr, quote: INSTR_QUOTE.cut, band: band(sum, [[0, '0 bis 4'], [5, '5 bis 9'], [10, '10 bis 14'], [15, '15 bis 21']]) };
}

// ---------------------------------------------------------------- Daten (F4, F6)
export interface MindTest { id: string; kind: MindId; day: string; /** Punkte je Frage */ a: number[]; /** PHQ-9 Zusatzfrage, Index in `extra.a` */ extra?: number; created: number; changed?: number; gone?: true }
export interface MindArea { ok?: { at: number; v: number }; wiped?: number; tests?: MindTest[]; /** F5: Anstoß aus Befinden – ab Werk aus */ nudge?: { on: boolean; at: number }; /** zuletzt angeboten oder „Nicht jetzt“ (Tag) */ asked?: string; changed?: number }
interface P { mind?: MindArea }
export const MIND_CONSENT = 1;
export const MIND_CONSENT_TEXT = 'Antworten aus Fragebögen zur seelischen Gesundheit sind Gesundheitsdaten und besonders geschützt. Mit deinem Ja speichert ES-zen Bogen, Tag, deine Antworten und die Summe in deinem Profil – auf diesem Gerät und, wenn du ihn eingerichtet hast, verschlüsselt im Abgleich. Sie kommen nie in den verbundenen Ordner, nie in die Suche, nie zum Teilen und in Bericht und Arzttermin nur, wenn du sie dort antippst. „Zurücknehmen“ löscht alles auf allen Geräten.';
export const mindOk = (p: P): boolean => p.mind?.ok?.v === MIND_CONSENT;
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const isId = (x: unknown): x is MindId => typeof x === 'string' && FORMS.some((f) => f.id === x);
export function cleanMind(x: unknown): MindArea | undefined {
  if (!x || typeof x !== 'object') return undefined; const o = x as Record<string, unknown>;
  const wiped = num(o.wiped) ? (o.wiped as number) : undefined;
  const okRaw = o.ok as { at?: unknown; v?: unknown } | undefined; const ok = okRaw && num(okRaw.at) && num(okRaw.v) && (okRaw.at as number) > (wiped ?? 0) ? { at: okRaw.at as number, v: okRaw.v as number } : undefined;
  const tests = ok ? (Array.isArray(o.tests) ? o.tests : []).flatMap((t): MindTest[] => {
    if (!t || typeof t !== 'object') return []; const r = t as Record<string, unknown>;
    if (typeof r.id !== 'string' || !isId(r.kind) || typeof r.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(r.day) || !num(r.created)) return [];
    if (r.gone) return [{ id: r.id, kind: r.kind, day: r.day, a: [], created: r.created as number, ...(num(r.changed) ? { changed: r.changed as number } : {}), gone: true }];
    const f = formOf(r.kind); const top = Math.max(...f.items[0]!.scale.a.map((s) => s[1]));
    const a = Array.isArray(r.a) ? r.a.slice(0, f.items.length).map((v) => (num(v) ? Math.max(0, Math.min(top, Math.round(v as number))) : NaN)) : [];
    if (a.length !== f.items.length || a.some(Number.isNaN)) return [];
    return [{ id: r.id, kind: r.kind, day: r.day, a, created: r.created as number, ...(num(r.extra) && f.extra ? { extra: Math.max(0, Math.min(f.extra.a.length - 1, r.extra as number)) } : {}), ...(num(r.changed) ? { changed: r.changed as number } : {}) }];
  }) : [];
  const n = o.nudge as { on?: unknown; at?: unknown } | undefined;
  const out: MindArea = { ...(ok ? { ok } : {}), ...(wiped ? { wiped } : {}), ...(tests.length ? { tests } : {}), ...(ok && n && typeof n.on === 'boolean' && num(n.at) ? { nudge: { on: n.on, at: n.at as number } } : {}), ...(ok && typeof o.asked === 'string' ? { asked: o.asked } : {}), ...(num(o.changed) ? { changed: o.changed as number } : {}) };
  return Object.keys(out).length ? out : undefined;
}
const area = <T extends P>(p: T, m: Partial<MindArea>): T => ({ ...p, mind: cleanMind({ ...p.mind, ...m, changed: Date.now() }) });
export const agreeMind = <T extends P>(p: T): T => area(p, { ok: { at: Math.max(Date.now(), (p.mind?.wiped ?? 0) + 1), v: MIND_CONSENT } });
/** Zurücknehmen: alles weg, Löschmarke für die anderen Geräte */
export const wipeMind = <T extends P>(p: T): T => ({ ...p, mind: { wiped: Date.now(), changed: Date.now() } });
export const testsOfMind = (p: P, kind?: MindId): MindTest[] => (p.mind?.tests ?? []).filter((t) => !t.gone && (!kind || t.kind === kind)).sort((a, b) => b.day.localeCompare(a.day) || b.created - a.created);
export function putMindTest<T extends P>(p: T, t: Omit<MindTest, 'created'> & { created?: number }): T {
  if (!mindOk(p)) return p; const l = p.mind?.tests ?? []; const was = l.find((x) => x.id === t.id);
  const next: MindTest = { ...t, created: was?.created ?? t.created ?? Date.now(), ...(was ? { changed: Date.now() } : {}) };
  return area(p, { tests: was ? l.map((x) => (x.id === t.id ? next : x)) : [...l, next] });
}
export const dropMindTest = <T extends P>(p: T, id: string): T => area(p, { tests: (p.mind?.tests ?? []).map((t) => (t.id === id ? { id, kind: t.kind, day: t.day, a: [], created: t.created, changed: Date.now(), gone: true as const } : t)) });
export function mergeMind(a: MindArea, b: MindArea): MindArea {
  const wiped = Math.max(a.wiped ?? 0, b.wiped ?? 0) || undefined;
  const ok = [a.ok, b.ok].filter((o) => o && o.at > (wiped ?? 0)).sort((m, n) => n!.at - m!.at)[0];
  // gelöscht bleibt gelöscht, sonst gilt die neuere Änderung
  const byId = new Map<string, MindTest>();
  for (const t of [...(a.tests ?? []), ...(b.tests ?? [])]) { const o = byId.get(t.id); if (!o || (!o.gone && (t.gone || (t.changed ?? t.created) > (o.changed ?? o.created)))) byId.set(t.id, t); }
  const tests = [...byId.values()].filter((t) => t.created > (wiped ?? 0));
  const nudge = [a.nudge, b.nudge].filter(Boolean).sort((m, n) => n!.at - m!.at)[0];
  const asked = [a.asked, b.asked].filter(Boolean).sort().pop();
  return cleanMind({ ok, wiped, tests, nudge, asked, changed: Math.max(a.changed ?? 0, b.changed ?? 0) || undefined }) ?? {};
}

// ---------------------------------------------------------------- Anstoß aus Befinden (F5, F5a)
/** F5a: Befinden-Wörter, die zählen – alle stehen als Kachel im Pool (prüft a421.test.ts) */
export const NUDGE_WORDS = ['niedergeschlagen', 'traurig', 'antriebslos', 'hoffnungslos', 'leer', 'erschöpft', 'ängstlich', 'angespannt', 'unruhig'];
export const NUDGE_DAYS = 14; export const NUDGE_MIN = 7;
export const NUDGE_NOTE = 'Die Schwelle (an mindestens 7 der letzten 14 Tage) ist eine Abmachung angelehnt an die Antwortstufe „An mehr als der Hälfte der Tage“, keine geprüfte Regel. ES-zen schätzt aus deinem Befinden nichts.';
const addDays = (day: string, n: number): string => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
/** An wie vielen der letzten 14 Tage (bis heute) stand welches Wort im Befinden? Nur Wörter aus `NUDGE_WORDS` */
export function moodCount(entries: { day: string; cat: string; name: string }[], today: string): { days: number; words: [string, number][] } {
  const from = addDays(today, -(NUDGE_DAYS - 1)); const days = new Set<string>(); const per = new Map<string, Set<string>>();
  for (const e of entries) { if (e.cat !== 'befinden' || e.day < from || e.day > today) continue; const w = e.name.trim().toLocaleLowerCase('de'); if (!NUDGE_WORDS.includes(w)) continue; days.add(e.day); per.set(w, (per.get(w) ?? new Set()).add(e.day)); }
  return { days: days.size, words: [...per.entries()].map(([w, s]) => [w, s.size] as [string, number]).sort((a, b) => b[1] - a[1]) };
}
/** Anstoß nur mit Einwilligung, Schalter an, ab 7 Tagen und höchstens alle 14 Tage (auch nach „Nicht jetzt“ oder einem ausgefüllten Bogen) */
export function nudgeOf(p: P & { entries: { day: string; cat: string; name: string }[] }, today: string): { days: number; words: [string, number][] } | null {
  if (!mindOk(p) || !p.mind?.nudge?.on) return null;
  const last = [p.mind.asked, ...testsOfMind(p).map((t) => t.day)].filter(Boolean).sort().pop();
  if (last && last > addDays(today, -NUDGE_DAYS)) return null;
  const c = moodCount(p.entries, today); return c.days >= NUDGE_MIN ? c : null;
}
/** „Du hast an 8 der letzten 14 Tage ›niedergeschlagen‹ eingetragen.“ – nur deine Worte und die Zahl der Tage */
export const nudgeText = (c: { days: number; words: [string, number][] }): string => `Du hast an ${c.days} der letzten ${NUDGE_DAYS} Tage ${c.words.slice(0, 3).map(([w]) => `„${w}“`).join(', ').replace(/, ([^,]*)$/, ' oder $1')} eingetragen. Magst du den WHO-5 ausfüllen?`;
export const setNudge = <T extends P>(p: T, on: boolean): T => (mindOk(p) ? area(p, { nudge: { on, at: Date.now() } }) : p);
export const markAsked = <T extends P>(p: T, day: string): T => (mindOk(p) ? area(p, { asked: day }) : p);

// ---------------------------------------------------------------- A422: Kurve auf Antippen (F4) – ohne Grenzlinien, ohne Einordnung
/** Kurve der Summen eines Bogens; erst ab zwei ausgefüllten. Achse immer 0 bis Höchstwert, damit kleine Unterschiede nicht groß aussehen */
export function mindCurve(p: P, kind: MindId): Curve | null {
  const f = formOf(kind); const l = testsOfMind(p, kind).slice().reverse();
  if (l.length < 2) return null;
  const at = (day: string) => { const [y, m, d] = day.split('-').map(Number) as [number, number, number]; return Date.UTC(y, m - 1, d) / 60000 + 720; };
  const a = at(l[0]!.day), b = at(l.at(-1)!.day); const w = Math.max(1, b - a);
  const points: CurvePoint[] = l.flatMap((t, k) => { const r = resultOf(kind, t.a); if (!r) return []; const n = at(t.day) + k * 0.001; return [{ at: PAD + ((n - a) / w) * (1 - 2 * PAD), v: r.sum, rest: true, day: t.day, time: '', text: `${dayText(t.day)}: ${r.sum} von ${r.max} Punkten${r.percent !== undefined ? ` (${r.percent} %)` : ''}` }]; });
  return { kind: 'mind', name: `${f.name}, Summe`, unit: 'Punkte', points, plain: true, ticks: ticksOf(a - 720, b - 720) /* A447: Tag genau unter dem Punkt */, range: [0, f.max],
    sub: `${points.length}-mal ausgefüllt, ${dayText(l[0]!.day)} bis ${dayText(l.at(-1)!.day)}`, each: 'Bogen für Bogen', hint: MIND_CURVE_NOTE };
}
export const MIND_CURVE_NOTE = 'Jeder Punkt ist ein ausgefüllter Bogen. Nur deine Summen, ohne Grenzlinien und ohne Einordnung.';
const dayText = (day: string): string => `${Number(day.slice(8))}.${Number(day.slice(5, 7))}.${day.slice(0, 4)}`;

// ---------------------------------------------------------------- A422: Bericht und Arzttermin (F8) – nur auf Auswahl
/** Einzelne Antworten nur mit eigenem Haken (in `view.on`) */
export const MIND_ANSWERS = 'mind:a';
export const MIND_REPORT_NOTE = 'Bogen, Tag und Summe wie ausgefüllt, dazu der Satz aus der Quelle. ES-zen ordnet nichts ein. ' + ONLY;
export const mindAnswersOn = (p: { view?: { on?: string[] } }): boolean => !!p.view?.on?.includes(MIND_ANSWERS);
export function toggleMindAnswers<T extends { view?: { on?: string[] } }>(p: T): T {
  const l = p.view?.on ?? []; return { ...p, view: { ...p.view, on: l.includes(MIND_ANSWERS) ? l.filter((x) => x !== MIND_ANSWERS) : [...l, MIND_ANSWERS] } };
}
/** Zeilen je Tag: Bogen, Summe, Satz aus der Quelle mit Quelle; einzelne Antworten nur mit `answers` */
export function mindRows(p: P, days: string[], answers: boolean): { day: string; lines: string[] }[] {
  if (!mindOk(p)) return [];
  const inside = new Set(days);
  const l = testsOfMind(p).filter((t) => inside.has(t.day)).sort((a, b) => a.day.localeCompare(b.day) || a.created - b.created);
  const by = new Map<string, string[]>();
  for (const t of l) {
    const f = formOf(t.kind); const r = resultOf(t.kind, t.a); if (!r) continue;
    const out = [`${f.name} (${f.long}): ${r.sum} von ${r.max} Punkten${r.percent !== undefined ? ` (${r.percent} %)` : ''}${r.parts ? `; ${r.parts.map((x) => `${x.name} ${x.sum} von ${x.max}`).join(', ')}` : ''}`,
      `Satz aus der Quelle: „${r.quote}“ (${r.src.name})`];
    if (t.kind === 'who5') out.push(`Satz aus der Quelle: „${WHO5_QUOTE.cut}“ (${SRC.who2024.name})`);
    if (answers) {
      f.items.forEach((it, i) => { const a = it.scale.a.find(([, v]) => v === t.a[i]); out.push(`${i + 1}. ${f.stem ? `${f.stem} `.replace(/ …\s*$/, ' ') : ''}${f.stem ? it.q.replace(/^…\s*/, '… ') : it.q}: ${a ? a[0] : t.a[i]}`); /* A423: „In den letzten zwei Wochen … war ich …“ statt „… …“ */ });
      if (f.extra && t.extra !== undefined) out.push(`${f.extra.q} ${f.extra.a[t.extra]}`);
    }
    by.set(t.day, [...(by.get(t.day) ?? []), ...out]);
  }
  return [...by.entries()].map(([day, lines]) => ({ day, lines }));
}
