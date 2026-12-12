/**
 * V334 (Doc P-01 V333, C1/P5/P11): Demo-Bereich „Beispiel-CRM“ für die Präsentation am 18.12.2026.
 * Adresse mit `?demo=crm`: eigener Speicher (nie Enricos echte Arbeitsfläche), kein Abgleich (wie LOCAL_DEV),
 * kein Aufräumen des Gerätespeichers, keine Prüfliste. „Demo zurücksetzen“ legt den Ausgangsstand neu an.
 * Beispieldaten aus Abschnitt D: 9 widersprüchliche Rückmeldungen von 6 Beispielkunden zu 6 Themen,
 * NPS +11, Rangfolge T2 · T4 · T3 · T6 · T1 · T5. Alles „Beispiel – fiktiv“.
 */
import type { Feedback, Person, Workspace } from './types';
import { crmEdit } from './crm';
import { demoWorkspace } from './demo';

export { DEMO, DEMO_KEY, FICTIVE, demoUrl, realUrl } from './demoMode';

/** Kunden und Ansprechpartner aus Abschnitt D, dazu die Rolle der Dozentin für den Live-Teil. */
export const DEMO_PERSONS: readonly (Pick<Person, 'id' | 'name' | 'customer'>)[] = [
  { id: 'dp-a', name: 'Frau A. Muster', customer: 'Musterlogistik Nord GmbH' },
  { id: 'dp-b', name: 'Herr B. Beispiel', customer: 'Beispielkontor KG' },
  { id: 'dp-c', name: 'Frau C. Probe', customer: 'Testwerk Elbe AG' },
  { id: 'dp-d', name: 'Herr D. Fiktiv', customer: 'Musterhaus Alster GmbH' },
  { id: 'dp-e', name: 'Herr E. Muster', customer: 'Musterlogistik Nord GmbH' },
  { id: 'dp-f', name: 'Frau F. Beispiel', customer: 'Beispielflotte e. K.' },
  { id: 'dp-g', name: 'Frau G. Beispiel', customer: 'Beispielkontor KG' },
  { id: 'dp-h', name: 'Herr H. Probe', customer: 'Probehandel Speicherstadt GmbH' },
  { id: 'dp-i', name: 'Herr I. Probe', customer: 'Testwerk Elbe AG' },
  // V348 (Enrico 12.12. 08:09): im Live-Teil gibt die Dozentin Feedback – als Ansprechpartnerin, nicht „Dozentin“; Firma Hanse College Hamburg
  { id: 'dp-k', name: 'Frau K. Beispiel', customer: 'Hanse College Hamburg' },
];
/** Die Person, als die im Live-Teil Feedback gegeben wird. */
export const DEMO_GUEST = 'dp-k';

export const DEMO_TOPICS: readonly { id: string; name: string }[] = [
  { id: 'dt-1', name: 'T1 Einfacher' },
  { id: 'dt-2', name: 'T2 Mehr im Notizblock' },
  { id: 'dt-3', name: 'T3 Offline unterwegs' },
  { id: 'dt-4', name: 'T4 Team-Daten' },
  { id: 'dt-5', name: 'T5 Nur auf dem Gerät' },
  { id: 'dt-6', name: 'T6 Outlook-Kalender' },
];
/** Vorbereitete Rangfolge (oben zuerst) – jedes höhere Thema gewinnt seinen Vergleich (2 · 0). */
const ORDER = ['dt-2', 'dt-4', 'dt-3', 'dt-6', 'dt-1', 'dt-5'];

type Row = { from: string; topic: string; text: string; nps: number; kind: Feedback['kind']; state: Feedback['state']; reply?: string };
/** Die 9 Rückmeldungen aus Abschnitt D – mit Zuständen, damit Board und „offene Schleifen“ etwas zeigen. */
export const DEMO_FEEDBACK: readonly Row[] = [
  { from: 'dp-a', topic: 'dt-1', text: 'Zu viele Knöpfe – neue Kollegen finden sich nicht zurecht.', nps: 6, kind: 'wish', state: 'seen' },
  { from: 'dp-b', topic: 'dt-2', text: 'Ich brauche Tabellen und Vorlagen direkt in Notizen.', nps: 9, kind: 'wish', state: 'done' },
  { from: 'dp-c', topic: 'dt-4', text: 'Wir wollen Kundendaten im Team teilen.', nps: 7, kind: 'wish', state: 'planned' },
  { from: 'dp-d', topic: 'dt-5', text: 'Kundendaten dürfen unser Gerät nicht verlassen.', nps: 8, kind: 'wish', state: 'seen' },
  { from: 'dp-e', topic: 'dt-3', text: 'Im Außendienst habe ich oft kein Netz – trotzdem arbeiten.', nps: 10, kind: 'wish', state: 'replied', reply: 'Danke! ESources arbeitet ohne Netz weiter und gleicht ab, sobald wieder Verbindung besteht.' },
  { from: 'dp-f', topic: 'dt-1', text: 'Schön gestaltet, aber zu viele Einstellungen.', nps: 5, kind: 'wish', state: 'dropped' },
  { from: 'dp-g', topic: 'dt-6', text: 'Termine aus Outlook sollen von selbst erscheinen.', nps: 9, kind: 'wish', state: 'new' },
  { from: 'dp-h', topic: 'dt-2', text: 'Mehr Ansichten für Projekte, gern noch eine Zeitleiste.', nps: 9, kind: 'wish', state: 'done' },
  { from: 'dp-i', topic: 'dt-4', text: 'Eine gemeinsame Kundenliste statt Excel-Dateien.', nps: 4, kind: 'bug', state: 'new' },
];

/**
 * V348 (BESTELLUNG P02 12.12., Doc E-P01): feste Beispieldaten für das Scoring – Kundenwert je Beispielkunde (ABC)
 * und Aufwand je Thema (5 = wenig Aufwand). „Anzahl“ und „NPS-Wirkung“ rechnet scoring.ts aus den Rückmeldungen.
 */
export const DEMO_ABC: Readonly<Record<string, 'A' | 'B' | 'C'>> = {
  'Musterlogistik Nord GmbH': 'A',
  'Beispielkontor KG': 'A',
  'Testwerk Elbe AG': 'A',
  'Musterhaus Alster GmbH': 'B',
  'Beispielflotte e. K.': 'C',
  'Probehandel Speicherstadt GmbH': 'A',
  'Hanse College Hamburg': 'A',
};
export const DEMO_EFFORT: Readonly<Record<string, number>> = { 'dt-1': 3, 'dt-2': 5, 'dt-3': 5, 'dt-4': 3, 'dt-5': 2, 'dt-6': 4 };

/** Echte (nicht erfundene) Kunden in den Beispieldaten – bekommen kein „Beispiel – fiktiv“. */
export const DEMO_REAL: ReadonlySet<string> = new Set(['Hanse College Hamburg']);

/** Das vorbereitete Feedback der Dozentin (Karte zum Vorlesen). */
export const DEMO_GUEST_CARD = {
  topic: 'dt-1',
  nps: 3,
  text: 'Für meine Teilnehmenden ist ESources zu überladen. Ich würde lieber weniger, dafür sofort verständliche Funktionen sehen.',
};

/**
 * V349 (Bestellung P02 12.12. 09:10 „Vom Opponenten zum Promotor“): vorbereitete Antwort an Frau K. (Schritt 1)
 * und ihr zweites Feedback (Schritt 2) – im Live-Teil wird nur ausgewählt und gesendet, nichts getippt.
 */
export const DEMO_GUEST_REPLY =
  'Danke, Frau K.! Sie hatten recht – wir haben die Ansicht aufgeräumt: weniger Knöpfe, das Wichtige auf einen Blick. Würden Sie uns jetzt weiterempfehlen?';
export const DEMO_GUEST_CARD2 = {
  topic: 'dt-1',
  nps: 9,
  text: 'Mein Feedback kam zurück – und wurde umgesetzt. Jetzt ist es übersichtlich. So empfehle ich ESources gern weiter.',
};

/** Ausgangsstand des Demo-Bereichs – immer gleich, damit jede Probe gleich beginnt. `now` = Zeitpunkt des Zurücksetzens. */
export function crmDemoWorkspace(now = new Date()): Workspace {
  const base = demoWorkspace();
  const day = (d: number, h = 9) => new Date(now.getTime() - d * 86400000 + h * 3600000 - now.getHours() * 3600000).toISOString();
  const me: Person = { id: 'dp-me', name: 'Enrico (Vortrag)', kind: 'person', me: true, rights: ['release', 'spend', 'decide', 'accept', 'feedback'] };
  const persons: Person[] = [me, ...DEMO_PERSONS.map((p) => ({ ...p, kind: 'person' as const }))];
  let ws: Workspace = { ...base, persons, topics: DEMO_TOPICS.map((t, i) => ({ ...t, at: day(30 - i) })) };
  for (let i = 0; i < ORDER.length; i++) for (let j = i + 1; j < ORDER.length; j++) ws = crmEdit(ws, { op: 'pair', a: ORDER[i], b: ORDER[j], score: 2 }, now);
  const feedback: Feedback[] = DEMO_FEEDBACK.map((r, i) => {
    const at = day(20 - i * 2, 10);
    const f: Feedback = { id: `df-${i + 1}`, kind: r.kind, title: r.text, state: r.state, at, from: r.from, nps: r.nps, topic: r.topic, what: r.text };
    if (r.reply) f.reply = { text: r.reply, at: day(3, 11) };
    return f;
  });
  return { ...ws, feedback };
}

/**
 * V348 (Enrico 12.12. 08:49): Ein schon gespeicherter Demo-Stand behält sonst die alten Beispielpersonen
 * („Dozentin (Rolle im Live-Teil) · Bildungswerk Beispiel e. V.“). Beim Laden werden Name und Firma der
 * Beispielpersonen deshalb immer auf den aktuellen Stand gebracht – Rückmeldungen, NPS und Vergleiche bleiben.
 */
export function refreshDemoPersons(ws: Workspace): Workspace {
  const want = new Map(DEMO_PERSONS.map((p) => [p.id, p]));
  let changed = false;
  const persons = (ws.persons ?? []).map((p) => {
    const w = want.get(p.id);
    if (!w || (p.name === w.name && p.customer === w.customer)) return p;
    changed = true;
    return { ...p, name: w.name, customer: w.customer };
  });
  return changed ? { ...ws, persons } : ws;
}
