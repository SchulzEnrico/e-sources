/**
 * F-244 (V184, Enrico 29.11.2026, 07:31: „ColorGentlemen muss ein abgeschlossenes Projekt sein … zu allen
 * Arbeitspaketen und anderen notwendigen Dokumenten entsprechend ausgefüllte Formulare“; Doc „V184 –
 * ColorGentlemen als abgeschlossenes Projekt“, Option A, Termine original aus dem Report).
 *
 * Macht aus dem geplanten Beispiel das abgeschlossene Projekt (Stand 30.06.2021):
 * - Basisplan vom 14.12.2020 (Freigabe der Planung durch den AG), danach alle Vorgänge erledigt mit Ist-Werten,
 * - je Arbeitspaket Beschreibung (8.3), Einsatz (10) und AP-Statusberichte (12.1; lange Pakete mit Zwischenbericht),
 * - 15 Projekt-Statusberichte im 14-Tage-Takt mit Fortschritt T/K/L, Earned Value und MTA-Prognosen,
 * - Auflagen, Dokumentation, Prüfungen am Lieferobjekt, Beschaffung, Veränderung, Protokolle, Projektabschluss,
 *   weitere Lessons Learned, Ausgang der Risiken und Änderungen.
 * Aus dem Report (Planungsreport, Stand 17.05.2021) kommt alles bis zum AP-Statusbericht CG-1.6.4; was danach
 * geschah, ist glaubhaft ergänzt (Liste „ergänzt, nicht aus dem Report“ im Handbuch, Kap. 10).
 */
import type { DocItem, Lesson, Note, NoteWp, Project, QualityCheck, RuleItem, StatusReport, Workspace, WpReport, ChangeItem } from './types';
import { createNote, notesOf } from './notes';
import { saveBaseline } from './baseline';

export interface ClosedRow {
  nr: number;
  code: string;
  name: string;
  parent?: number;
  days: number;
  start: string;
  end: string;
  effort?: number;
  cost?: number;
  who?: string;
  text?: string;
  results?: string[];
}
export interface ClosedCtx {
  pid: string;
  rows: readonly ClosedRow[];
  noteId: (nr: number) => string;
  /** Ressourcengruppe (PL, PA, LM, GL, LB) → Personen-Id */
  personId: (res: string) => string;
  /** Stundensätze je Gruppe (Kap. 11, Tab. 12) */
  rate: (res: string) => number;
  me: string;
  client: string;
}

/** Tag des Projektendes (Abschluss-Sitzung). */
export const CLOSED_DAY = '2021-06-30';
/** Freigabe der Planung durch den AG (Basisplan). */
export const BASELINE_DAY = '2020-12-14';

const at = (d: string, h = 16) => Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00.000Z`);
const dmy = (d: string) => d.split('-').reverse().join('.');
const dayNo = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / 864e5);

/**
 * Ist-Werte je Arbeitspaket (Zeile in MS Project). Ohne Eintrag: Ist = Plan.
 * Abweichungen nach Report und Lessons Learned: Engpass PL im 2. Monat (CG-1.1.5), europaweite Ausschreibung
 * (R1, CG-1.6.1, 2.000 €), versteckte Mängel teilweise eingetreten (R3, CG-1.2.2/1.2.3), Rest knapp unter Plan.
 */
const ACT: Record<number, { effort?: number; cost?: number }> = {
  3: { effort: 42, cost: 1822 },
  4: { effort: 156 },
  7: { effort: 518, cost: 26418 },
  11: { cost: 4380 },
  12: { cost: 16990 },
  13: { cost: 62840 },
  15: { cost: 6490 },
  17: { cost: 6890 },
  19: { cost: 4310 },
  20: { cost: 71280 },
  24: { cost: 67950 },
  26: { cost: 67950 },
  28: { effort: 61, cost: 4501 },
  30: { effort: 172, cost: 5886 },
  31: { effort: 291, cost: 10188 },
};

/** Ziel und Tätigkeiten je Arbeitspaket (8.3); CG-1.6.4 hat seine Beschreibung aus dem Report (Abb. 11). */
const WPD: Record<number, [goal: string, activities: string]> = {
  3: ['Das Projekt ist beauftragt, das Kernteam eingewiesen, Steckbrief und Ziele sind freigegeben.', 'Kick-off vorbereiten und moderieren (Mindmap mit Big Points, Epic Points, Red Line), Projektsteckbrief und Ziele mit dem AG abstimmen, Projekthandbuch anlegen.'],
  4: ['Alle Pläne (PSP, Ablauf, Termine, Ressourcen, Kosten) sind erstellt, vom AG unterschrieben und bei Änderungen nachgeführt.', 'PSP und Vorgangsliste in MS Project erstellen, Balkenplan mit kritischem Pfad, Einsatzmittel- und Kostenplanung mit der Buchhaltung, Basisplan nach der Freigabe sichern.'],
  5: ['Alle Stakeholder sind erfasst, bewertet und werden nach Kommunikationsplan eingebunden.', 'Umfeld- und Stakeholder-Portfolio erstellen, Erwartungen und Befürchtungen erfragen, Maßnahmen aus der DKI-Matrix umsetzen, Bezirksschornsteinfeger früh einbinden.'],
  6: ['Risiken und Chancen sind bekannt, bewertet und mit Maßnahmen hinterlegt; der Risikowert sinkt im Verlauf.', 'Risiken in der Statusbesprechung prüfen (Epic Points), präventive Maßnahmen beschließen und überwachen, Ausgang dokumentieren.'],
  7: ['Das Projekt bleibt im Rahmen von Terminen, Kosten und Leistung; Abweichungen werden früh erkannt und gesteuert.', '14-tägliche Statusberichte mit Fortschritt (T, K, L), Meilenstein-Trendanalyse und Earned Value, Steuerungsmaßnahmen mit dem AG abstimmen, Änderungen nach Änderungsverfahren.'],
  8: ['Das Projekt ist ausgewertet, die Erfahrungen gesichert, die Ergebnisse an die Linie übergeben und das Team aufgelöst.', 'Abschlussbericht und Lessons Learned erstellen, Nutzen des Kanban-Verfahrens bewerten (M-4), Abschluss-Sitzung und Abschlussfeier, Dokumente archivieren.'],
  10: ['Das Gebäude ist übernommen, alle Vorschäden sind aufgenommen und bewertet.', 'Schlüsselübergabe mit dem Vermieter, Begehung mit Fotodokumentation, Schadensliste mit Kostenschätzung erstellen.'],
  11: ['Die aufgenommenen Schäden (Heizung, Sanitär, Tore) sind behoben.', 'Handwerker beauftragen, Reparatur und Wartung der Heizung und der Rolltore begleiten, Abnahme mit Mängelliste.'],
  12: ['Das Gebäude ist für Werkstatt, Lackiererei und Büro umgebaut.', 'Umbau nach Bauplan beauftragen und überwachen, Durchbrüche und Fundamente für die Lackierkabinen herstellen lassen, versteckte Mängel bewerten (R3).'],
  13: ['Die elektrischen Anlagen sind erneuert, geprüft und für die Lackieranlagen ausgelegt.', 'Elekto.de beauftragen, Hauptverteilung und Leitungen erneuern, Anschlüsse für beide Lackieranlagen vorbereiten, Prüfung nach DGUV V3.'],
  15: ['EDV und Netzwerk laufen; alle Arbeitsplätze sind an ERP und Zentrale angebunden.', 'Netzwerk verkabeln, Server und Arbeitsplätze einrichten, VPN zur Zentrale, ERP-Zugänge anlegen.'],
  16: ['Die Büroräume sind gestrichen und bezugsfertig.', 'Malerbetrieb beauftragen, Arbeiten abnehmen.'],
  17: ['Die Büroräume sind eingerichtet (nach Änderung 1 minimal verschoben).', 'Büromöbel und Telefonanlage bestellen, aufbauen lassen, Arbeitsplätze übergeben.'],
  19: ['Die vorhandene Werkstatttechnik ist gewartet und betriebsbereit.', 'Hebebühnen, Kompressor und Absaugung warten und prüfen lassen, Prüfprotokolle ablegen.'],
  20: ['Die Werkstatt ist mit neuer Technik ausgestattet (Werkzeugwagen, Sandstrahlanlage, Richtbank).', 'Bestellungen nach Ausstattungsliste auslösen, Lieferungen prüfen, Aufstellung und Einweisung.'],
  22: ['Die Stromversorgung der Lackieranlagen ist hergestellt.', 'Anschlüsse nach Vorgabe des Herstellers herstellen lassen, Messprotokoll prüfen.'],
  23: ['Die Gasversorgung der Lackieranlagen ist hergestellt und abgenommen.', 'Die Klempner beauftragen, Gasleitung verlegen, Dichtheitsprüfung, Abnahme durch den Bezirksschornsteinfeger vorbereiten.'],
  24: ['Lackieranlage 1 ist installiert, angeschlossen und betriebsbereit (M-LA1).', 'Aufbau durch Fuchs LA begleiten, Inbetriebnahme, Abnahme nach Werkvertrag, Freigabe durch den Bezirksschornsteinfeger.'],
  25: ['Luftmassendurchsatz, Heizleistung und Lackmaterial sind aufeinander abgestimmt.', 'Grundeinstellungen mit Fuchs LA, Testlackierungen mit Glasklar, Feinabstimmung des Lackmaterials.'],
  26: ['Lackieranlage 2 ist installiert und in Betrieb (M-LA2).', 'Aufbau durch Fuchs LA, Übernahme der Einstellungen von Lackieranlage 1, Abnahme nach Werkvertrag.'],
  28: ['Der/die Lackiermeister/in ist eingestellt und eingearbeitet (M3).', 'Stelle europaweit und über Social Media ausschreiben, Handelskammern ansprechen, Gespräche führen, Vertrag, Einarbeitung in der Zentrale Berlin.'],
  29: ['Die Aufbauorganisation der Betriebsstätte ist festgelegt.', 'Organigramm, Stellenbeschreibungen und Vertretungen mit Gebietsleitung und Lackiermeister festlegen.'],
  30: ['Alle 14 Mitarbeiter sind eingestellt und eingewiesen.', 'Stellen ausschreiben, Auswahl mit dem Lackiermeister, Verträge, Einweisung und Arbeitsschutzunterweisung.'],
};

/** Statusberichte im 14-Tage-Takt (wie im Report); Texte je Bericht. */
const REPORTS: { date: string; light: StatusReport['light']; done: string; next: string; measures?: string }[] = [
  { date: '2020-12-14', light: 'green', done: 'Kick-off am 01.12. durchgeführt, Steckbrief und Ziele freigegeben, Planung vom AG unterschrieben (Basisplan).', next: 'Schlüsselübergabe und Schadensaufnahme, Detailplanung.' },
  { date: '2020-12-28', light: 'green', done: 'M1 Schlüsselübergabe am 23.12. erreicht, Schadensaufnahme abgeschlossen.', next: 'Start Beauftragung & Umbau am 04.01., Ausschreibung Lackiermeister/in.' },
  { date: '2021-01-11', light: 'yellow', done: 'Umbau, Elektro und EDV beauftragt; Ausschreibung Lackiermeister/in europaweit gestartet.', next: 'Büroräume, Werkstattwartung.', measures: 'Einsatzmittelganglinie der PL überschreitet im 2. Monat den Vorrat – Änderung 1 (CG-1.3.3 verschieben) mit dem AG abstimmen.' },
  { date: '2021-01-25', light: 'yellow', done: 'Änderung 1 abgestimmt, EDV und Netzwerk fertig, Büroräume gestrichen.', next: 'Detailplanung abschließen (M2), Gespräch mit der Gebietsleitung zu den Lackieranlagen.', measures: 'Änderungswunsch „Günstigere Lackieranlagen“: alle Anforderungen und Termine an Hr. Kabel, Frist bis Ende der Detailplanung (M-1).' },
  { date: '2021-02-08', light: 'yellow', done: 'M2 am 29.01. erreicht (Büroräume nach Änderung 1 am 03.02. fertig), Umbau des Gebäudes abgeschlossen.', next: 'Werkstattausstattung, Einstellung Lackiermeister/in bis M3.', measures: 'R1: zwei Bewerbungen aus der Ausschreibung, Gespräche am 10. und 12.02.' },
  { date: '2021-02-22', light: 'green', done: 'Lackiermeister/in eingestellt (Start 01.03.), neue Werkstatttechnik geliefert.', next: 'M3, Aufbaustruktur, Strom- und Gasversorgung.' },
  { date: '2021-03-08', light: 'green', done: 'M3 am 26.02. erreicht, Stromversorgung hergestellt, Aufbaustruktur festgelegt.', next: 'Gasversorgung, Mitarbeiter einstellen, elektrische Anlagen fertigstellen.' },
  { date: '2021-03-22', light: 'green', done: 'Gasversorgung hergestellt und dicht, 5 von 14 Mitarbeitern eingestellt.', next: 'Elektroprüfung, Aufbau Lackieranlage 1 ab 06.04.' },
  { date: '2021-04-06', light: 'green', done: 'Elektrische Anlagen fertig, Prüfung nach DGUV V3 ohne Mängel.', next: 'Lackieranlage 1 installieren, Abnahme durch den Bezirksschornsteinfeger.' },
  { date: '2021-04-19', light: 'green', done: 'M-LA1 am 16.04. erreicht, Freigabe durch Hr. Klar (SH-EX 04) ohne Auflagen.', next: 'Abstimmung der Einstellungen, Prozesse festlegen.' },
  { date: '2021-05-03', light: 'green', done: 'Grundeinstellungen der Lackieranlage 1 vorgenommen, 10 von 14 Mitarbeitern eingestellt.', next: 'Testlackierungen, Vorbereitung Lackieranlage 2.', measures: 'Liefertermin Lackieranlage 2 bei Fuchs LA bestätigen lassen (Prognose M-LA2 +2 Tage).' },
  { date: '2021-05-17', light: 'green', done: 'Testlackierungen weitgehend durchgeführt, Prozessschritte definiert, Textvorlagen im ERP in der Testphase; Liefertermin LA 2 bestätigt.', next: 'Lackieranlage 2 installieren, Projektabschluss vorbereiten.' },
  { date: '2021-05-31', light: 'green', done: 'M-LA2 am 28.05. erreicht, alle 14 Mitarbeiter eingestellt.', next: 'Prozesse abschließen, Abnahme Umbau & Inbetriebnahme (M4).' },
  { date: '2021-06-14', light: 'green', done: 'Prozessbeschreibungen und Ablaufdiagramme übergabefertig, Werkstatt im Regelbetrieb.', next: 'M4 am 18.06., Abschlussbericht und Lessons Learned.' },
  { date: '2021-06-30', light: 'green', done: 'M4 am 18.06. erreicht, Abschluss-Sitzung mit Präsentation des Abschlussberichts, Abschlussfeier, Projekt am 30.06. abgeschlossen.', next: 'keine – Übergabe an die Werkstattleitung erfolgt.' },
];

/** Meilenstein-Prognosen, die vom Plan abweichen (Bericht → Zeile → Datum). */
const MS_DEV: Record<string, Record<number, string>> = {
  '2021-01-11': { 35: '2021-02-02', 36: '2021-03-01' },
  '2021-01-25': { 36: '2021-03-01' },
  '2021-02-08': { 36: '2021-03-01' },
  '2021-05-03': { 38: '2021-06-01' },
};

const DOCS: Omit<DocItem, 'id'>[] = [
  { code: 'D-01', title: 'Projektsteckbrief', kind: 'Planung', owner: 'PL', version: '1.0', date: '2020-12-09', state: 'released', place: 'Projektordner / Trello', dist: 'AG, Kernteam' },
  { code: 'D-02', title: 'Projekthandbuch (PM-Handbuch der FIT GmbH, projektspezifisch)', kind: 'Organisation', owner: 'PL', version: '1.1', date: '2020-12-14', state: 'released', place: 'Projektordner', dist: 'alle Projektbeteiligten' },
  { code: 'D-03', title: 'PSP, Vorgangsliste und Balkenplan (MS Project)', kind: 'Planung', owner: 'PL', version: '1.3', date: '2021-01-29', state: 'released', place: 'Projektordner', dist: 'AG, Kernteam' },
  { code: 'D-04', title: 'Kosten- und Einsatzmittelplanung', kind: 'Planung', owner: 'PL', version: '1.1', date: '2021-01-21', state: 'released', place: 'Projektordner', dist: 'AG, Leitung Buchhaltung' },
  { code: 'D-05', title: 'Arbeitspaketbeschreibungen mit QR-Code zur Arbeitskarte', kind: 'Planung', owner: 'PA', version: '1.0', date: '2021-01-21', state: 'released', place: 'Trello', dist: 'Verantwortliche der Arbeitspakete' },
  { code: 'D-06', title: 'Statusberichte (14-täglich) und AP-Statusberichte', kind: 'Steuerung', owner: 'PL', version: 'je Bericht', date: '2021-06-30', state: 'archived', place: 'Projektordner', dist: 'AG' },
  { code: 'D-07', title: 'Risikoliste und Änderungsanträge', kind: 'Steuerung', owner: 'PL', version: '1.4', date: '2021-06-14', state: 'archived', place: 'Projektordner', dist: 'AG, Gebietsleitung' },
  { code: 'D-08', title: 'Werkverträge Lackieranlagen, Elektro, Gas (Abnahmeprotokolle)', kind: 'Vertrag', owner: 'LB', version: '1.0', date: '2021-05-28', state: 'released', place: 'Buchhaltung', dist: 'AG, PL' },
  { code: 'D-09', title: 'Prozessbeschreibungen und Ablaufdiagramme der Lackiererei', kind: 'Ergebnis', owner: 'LM', version: '1.0', date: '2021-06-18', state: 'released', place: 'QM-Handbuch', dist: 'Werkstattleitung, Mitarbeiter' },
  { code: 'D-10', title: 'Abschlussbericht mit Lessons Learned', kind: 'Abschluss', owner: 'PL', version: '1.0', date: '2021-06-30', state: 'released', place: 'Projektordner, PM-Handbuch der FIT', dist: 'AG, PMO' },
];

const CHECKS: Omit<QualityCheck, 'id'>[] = [
  { object: 'Gebäude nach Umbau', task: '12', criterion: 'Umbau nach Bauplan, Fundamente für zwei Lackierkabinen', method: 'visual', date: '2021-01-29', by: 'PL, Hr. Licher', result: 'defects', defects: 'Rolltor 2 schließt nicht dicht', action: 'Nachbesserung durch den Handwerker', due: '2021-02-05' },
  { object: 'Elektrische Anlagen', task: '13', criterion: 'Prüfung nach DGUV V3, Anschlusswerte für beide Lackieranlagen', method: 'measure', date: '2021-04-16', by: 'Hr. Kurz (Elekto.de)', result: 'passed' },
  { object: 'Gasversorgung', task: '23', criterion: 'Dichtheitsprüfung, Abnahme durch den Bezirksschornsteinfeger', method: 'test', date: '2021-03-12', by: 'Hr. Licher, Hr. Klar', result: 'passed' },
  { object: 'Werkstattausstattung', task: '20', criterion: 'Lieferung vollständig nach Ausstattungsliste, Einweisung erfolgt', method: 'accept', date: '2021-02-26', by: 'Gebietsleitung', result: 'passed' },
  { object: 'Lackieranlage 1', task: '24', criterion: 'Abnahme nach Werkvertrag, Freigabe zum Betrieb durch den Bezirksschornsteinfeger', method: 'accept', date: '2021-04-16', by: 'PL, Hr. Klar', result: 'passed' },
  { object: 'Lackergebnis (Testlackierungen)', task: '25', criterion: 'Schichtdicke und Farbton innerhalb der Toleranz des Lackausrüsters', method: 'measure', date: '2021-05-17', by: 'Lackiermeister/in, Hr. Talib', result: 'passed' },
  { object: 'Lackieranlage 2', task: '26', criterion: 'Abnahme nach Werkvertrag (Leistung LM)', method: 'accept', date: '2021-05-28', by: 'Lackiermeister/in', result: 'passed' },
  { object: 'Prozessbeschreibungen', task: '31', criterion: 'übergabefertig, im ERP getestet, QM-Freigabe', method: 'review', date: '2021-06-18', by: 'Fr. Mikitta (QMB)', result: 'passed' },
];

const RULES: Omit<RuleItem, 'id'>[] = [
  { code: 'A-01', title: 'Betriebsfreigabe der Lackieranlagen', source: 'authority', authority: 'Bezirksschornsteinfeger (Hr. Klar)', duty: 'Freigabe vor Inbetriebnahme jeder Lackieranlage', proof: 'Abnahmebescheinigung', due: '2021-05-28', owner: 'PL', state: 'met' },
  { code: 'A-02', title: 'Lösemittel-Emissionen (31. BImSchV)', source: 'law', authority: 'Behörde für Umwelt', duty: 'Grenzwerte für flüchtige organische Verbindungen einhalten, Lösemittelbilanz führen', proof: 'Herstellererklärung, Lösemittelbilanz', due: '2021-06-18', owner: 'LM', state: 'met' },
  { code: 'A-03', title: 'Elektrische Anlagen (DGUV Vorschrift 3)', source: 'norm', authority: 'Berufsgenossenschaft', duty: 'Prüfung vor Inbetriebnahme', proof: 'Prüfprotokoll Elekto.de', due: '2021-04-16', owner: 'PL', state: 'met' },
  { code: 'A-04', title: 'Arbeitsschutz und Gefährdungsbeurteilung', source: 'law', authority: 'Berufsgenossenschaft', duty: 'Gefährdungsbeurteilung Lackiererei, Unterweisung aller Mitarbeiter', proof: 'Unterweisungsnachweise', due: '2021-05-26', owner: 'LM', state: 'met' },
  { code: 'A-05', title: 'Brandschutz', source: 'authority', authority: 'Bauprüfabteilung', duty: 'Brandschutzkonzept für Lackierkabinen und Lacklager', proof: 'Brandschutznachweis', due: '2021-04-06', owner: 'GL', state: 'met' },
  { code: 'A-06', title: 'CI-Vorgaben der FIT GmbH', source: 'internal', authority: 'Geschäftsführung', duty: 'Projektdokumente und Betriebsstätte nach CI', proof: 'Freigabe AG', due: '2021-06-30', owner: 'PL', state: 'met' },
];

const CHANGES: Omit<ChangeItem, 'id'>[] = [
  { area: 'Neue Betriebsstätte Hamburg', today: 'kein Standort in der Region', target: 'Lackiererei und Werkstatt im Regelbetrieb mit 15 Mitarbeitern', affected: 'Gebietsleitung, neue Mitarbeiter, Kunden der Region', resistance: 'low', measure: 'Einarbeitung in der Zentrale, Patenschaft durch den Lackiermeister aus Berlin', owner: 'GL', due: '2021-06-18', state: 'done' },
  { area: 'Prozesse und ERP-Textvorlagen', today: 'Vorlagen der Zentrale, nicht auf zwei Lackieranlagen ausgelegt', target: 'eigene Prozessketten mit abrechnungsrelevanten Textvorlagen', affected: 'Werkstatt, Buchhaltung', resistance: 'mid', measure: 'Testphase im ERP, Schulung der Mitarbeiter', owner: 'LM', due: '2021-06-18', state: 'done' },
  { area: 'Kanban-Board als Projektwerkzeug', today: 'Abstimmung per E-Mail und Statusbericht', target: 'Fortschritt jederzeit im Board, QR-Code auf jedem AP-Formular', affected: 'Projektteam, AG, Projektbüro', resistance: 'mid', measure: 'Einweisung im Kick-off, Moderation durch die Projektassistenz', owner: 'PA', due: '2021-01-15', state: 'done' },
];

const LESSONS_MORE: Omit<Lesson, 'id' | 'owner'>[] = [
  { topic: 'Bezirksschornsteinfeger früh einbinden', kind: 'good', phase: 'cg-ph4', what: 'Hr. Klar war seit Beginn der Detailplanung eingebunden; beide Lackieranlagen wurden ohne Auflagen freigegeben (R2 nicht eingetreten).', cause: 'Präventive Maßnahme aus der Risikoanalyse beschlossen und umgesetzt.', advice: 'Genehmigende Stellen schon in der Detailplanung einladen und ihre Anforderungen in Verträge übernehmen.', shared: true },
  { topic: 'Fachkräfte europaweit suchen', kind: 'good', phase: 'cg-ph3', what: 'Die Stelle Lackiermeister/in war nach der europaweiten Ausschreibung vor M3 besetzt (R1 nicht eingetreten).', cause: 'Ausschreibung zusätzlich über Social Media und Handelskammern.', advice: 'Schlüsselstellen mit dem Projektstart ausschreiben und das Budget für die Ausschreibung einplanen.', shared: true },
  { topic: 'Puffer für Altbauten einplanen', kind: 'improve', phase: 'cg-ph4', what: 'Beim Umbau zeigten sich versteckte Mängel (R3 teilweise eingetreten, 1.650 € über Plan in CG-1.2.2/1.2.3).', cause: 'Schadensaufnahme nur durch Begehung, ohne Fachgutachter.', advice: 'Bei Bestandsgebäuden einen Gutachter zur Schadensaufnahme hinzuziehen und das Risikobudget gezielt dafür vorsehen.', shared: true },
  { topic: 'Kanban-Board als zentrale Schnittstelle', kind: 'good', phase: 'cg-ph5', what: 'Das Board mit QR-Codes auf den AP-Formularen hat Rückfragen zwischen den Statusberichten deutlich verringert; der Lackiermeister war in zwei Tagen eingearbeitet.', cause: 'Alle Arbeitskarten im Board, Moderation durch die Projektassistenz.', advice: 'Das Verfahren ins PM-Handbuch der FIT aufnehmen (Ergebnis der Bewertung M-4).', shared: true },
];

/** Leere Notizen: Beschaffungen (11) und Protokolle. */
const PROCURE: { id: string; title: string; text: string; supplier: string; offer: number; contract: string; task: number }[] = [
  { id: 'cg-b1', title: 'Zwei Lackieranlagen', text: 'Lieferung, Aufbau und Inbetriebnahme von zwei Lackierkabinen mit Trocknung.', supplier: 'Fuchs LA', offer: 136354, contract: 'Werkvertrag Lackieranlagen vom 18.01.2021', task: 24 },
  { id: 'cg-b2', title: 'Lackmaterial und Anwendungstechnik', text: 'Lackmaterial, Testlackierungen und Prozessberatung durch den Anwendungstechniker (Servicebestandteil).', supplier: 'Glasklar GmbH', offer: 0, contract: 'Lackausrüster-Vertrag vom 21.01.2021', task: 25 },
  { id: 'cg-b3', title: 'Elektrische Anlagen erneuern', text: 'Hauptverteilung, Leitungen und Anschlüsse für beide Lackieranlagen, Prüfung DGUV V3.', supplier: 'Elekto.de', offer: 63510, contract: 'Werkvertrag Elektro vom 14.01.2021', task: 13 },
  { id: 'cg-b4', title: 'Gasversorgung herstellen', text: 'Gasleitung zu den Lackieranlagen, Dichtheitsprüfung.', supplier: 'Die Klempner', offer: 165, contract: 'Auftrag vom 22.02.2021', task: 23 },
  { id: 'cg-b5', title: 'Werkstattausstattung', text: '7 Werkzeugwagen Lackierer, 5 Werkzeugwagen Mechatroniker & Blechner, 1 Sandstrahlanlage, Richtbank.', supplier: 'verschiedene (Rahmenvertrag FIT)', offer: 71950, contract: 'Bestellungen vom 01.02.2021', task: 20 },
];
const MINUTES: { id: string; title: string; day: string; text: string }[] = [
  { id: 'cg-p1', title: 'Protokoll Kick-off-Meeting', day: '2020-12-01', text: 'Teilnehmer: Hr. Meier (AG), Hr. Schulz (PL), Fr. Mikitta (PA), Lackiermeister der Zentrale (Telefon).\n\n- Projektauftrag und Ziele vorgestellt, Steckbrief zur Freigabe bis 09.12.\n- Mindmap: Big Points verbunden, drei Epic Points (Lackiermeister/in, gesetzliche Anforderungen, versteckte Mängel), Red Line.\n- Kanban-Board als zentrale Ablage vereinbart (M-3).' },
  { id: 'cg-p2', title: 'Protokoll Gespräch Gebietsleitung (Lackieranlagen)', day: '2021-01-27', text: 'Teilnehmer: Hr. Kabel (GL), Hr. Schulz (PL).\n\n- Wunsch nach günstigeren Lackieranlagen (Änderung 2).\n- PL übergibt alle technischen Anforderungen und Termine (M-1), Frist bis Ende der Detailplanung.\n- Ergebnis 26.02.: keine gleichwertige günstigere Anlage – Änderung abgelehnt, Planung bleibt.' },
  { id: 'cg-p3', title: 'Protokoll Abnahme Lackieranlage 2', day: '2021-05-28', text: 'Teilnehmer: Lackiermeister/in, Hr. Baum (Fuchs LA), Hr. Klar (Bezirksschornsteinfeger).\n\n- Anlage nach Werkvertrag abgenommen, keine Mängel.\n- Freigabe zum Betrieb erteilt.' },
  { id: 'cg-p4', title: 'Protokoll Projektabschluss-Sitzung', day: '2021-06-30', text: 'Teilnehmer: alle internen Projektbeteiligten.\n\n- Abschlussbericht präsentiert, Ziele erreicht (L1.5 als SOLL erreicht).\n- Lessons Learned besprochen, Kanban-Verfahren wird ins PM-Handbuch aufgenommen.\n- Projekt vom AG abgenommen, Team aufgelöst, Abschlussfeier.' },
];

/** Macht das frisch angelegte Beispiel zum abgeschlossenen Projekt (siehe Kopf). */
export function closeSample(ws: Workspace, c: ClosedCtx, now: number): Workspace {
  const { pid, rows } = c;
  // 1. Basisplan zum Stand der Freigabe (alles noch geplant)
  let next = saveBaseline(ws, pid, `${BASELINE_DAY}T12:00:00.000Z`, now)?.ws ?? ws;
  const kids = new Set(rows.map((r) => r.parent).filter((x): x is number => !!x));
  const leaves = rows.filter((r) => r.days > 0 && !kids.has(r.nr));
  const actOf = (r: ClosedRow) => ({ effort: ACT[r.nr]?.effort ?? r.effort, cost: ACT[r.nr]?.cost ?? r.cost });

  // 2. Vorgänge: erledigt (Zeitpunkt = Ende), Ist-Werte, Abnahmen, Beschreibung, Einsatz
  const byId = new Map(rows.map((r) => [c.noteId(r.nr), r]));
  const releasePl = (r: ClosedRow) => (r.start < '2021-01-04' ? BASELINE_DAY : '2021-01-21');
  next = {
    ...next,
    notes: notesOf(next).map((n): Note => {
      if (n.project !== pid) return n;
      const r = byId.get(n.id);
      if (!r) return n;
      const out: Note = { ...n, state: 'done', trail: [...n.trail, { at: at(r.end), what: 'state', detail: 'done' }] };
      if (n.accept) out.accept = n.accept.map((a) => ({ ...a, ok: true }));
      if (r.days > 0 && !kids.has(r.nr)) {
        const a = actOf(r);
        if (n.effort || a.effort) out.effort = { ...n.effort, ...(a.effort ? { actual: a.effort } : {}) };
        if (n.cost || a.cost) out.cost = { ...n.cost, ...(a.cost ? { actual: a.cost } : {}) };
        const d = WPD[r.nr];
        if (d && !n.wp) {
          const wp: NoteWp = {
            goal: d[0],
            activities: d[1],
            material: r.text?.startsWith('Sachmittel:') ? r.text.split('\n')[0].replace(/^Sachmittel:\s*/, '') : 'keine',
            annex: 'keine',
            risks: r.nr === 28 ? 'R1 Lackiermeister/in fehlt (siehe Risikoliste)' : r.nr === 24 || r.nr === 26 ? 'R2 gesetzliche Anforderungen (siehe Risikoliste)' : r.nr === 11 || r.nr === 12 ? 'R3 versteckte Mängel (siehe Risikoliste)' : 'keine besonderen',
            method: r.days >= 20 ? 'effort' : 'half',
            releasePl: releasePl(r),
            releaseOwner: releasePl(r),
          };
          out.wp = wp;
        }
        if (!n.use?.length && r.effort && r.who) out.use = [{ person: c.personId(r.who), hours: r.effort, cost: r.effort * c.rate(r.who) }];
      }
      return out;
    }),
  };

  // 3. Risiken, Chance und Änderungen: Ausgang
  const outcome: Record<string, { state: string; text: string }> = {
    'cg-r1': { state: 'closed', text: 'Nicht eingetreten: Die europaweite Ausschreibung hat gewirkt, Lackiermeister/in ab 01.03.2021 eingestellt (M3 gehalten). Kosten der Maßnahme 2.000 € (in CG-1.6.1).' },
    'cg-r2': { state: 'closed', text: 'Nicht eingetreten: Hr. Klar (SH-EX 04) war ab der Detailplanung eingebunden, beide Lackieranlagen ohne Auflagen freigegeben (16.04. und 28.05.2021).' },
    'cg-r3': { state: 'occurred', text: 'Teilweise eingetreten: versteckte Mängel an Heizung und Rolltor beim Umbau, 1.650 € über Plan (CG-1.2.2, CG-1.2.3), aus dem Risikobudget gedeckt.' },
    'cg-ch1': { state: 'closed', text: 'Genutzt: Die Betriebsstätte ist mit zwei Lackieranlagen der technisch fortschrittlichste Standort der FIT GmbH.' },
  };
  next = {
    ...next,
    notes: notesOf(next).map((n): Note => {
      const o = outcome[n.id];
      if (o && n.risk) return { ...n, state: 'done', text: `${n.text}\n\n**Ausgang (30.06.2021):** ${o.text}`, risk: { ...n.risk, state: o.state as NonNullable<Note['risk']>['state'] }, trail: [...n.trail, { at: at(CLOSED_DAY), what: 'state', detail: 'done' }] };
      if (n.id === 'cg-c2' && n.change) return { ...n, state: 'done', change: { ...n.change, state: 'rejected', decided: { at: '2021-02-26T10:00:00.000Z', text: 'Abgelehnt: Die Gebietsleitung fand bis zum Ende der Detailplanung keine gleichwertige günstigere Anlage; die Planung bleibt.', who: c.client } } };
      if (n.id === 'cg-c1') return { ...n, state: 'done' };
      return n;
    }),
  };

  // 4. Beschaffungen und Protokolle
  for (const b of PROCURE) {
    next = createNote(next, { title: b.title, text: `${b.text}\n\nZu CG-${rows.find((r) => r.nr === b.task)?.code ?? ''}.`, project: pid, type: 'procurement', state: 'done', procure: { make: 'buy', supplier: b.supplier, ...(b.offer ? { offer: b.offer } : {}), contract: b.contract, state: 'delivered' } }, { id: b.id, now }).ws;
  }
  for (const m of MINUTES) next = createNote(next, { title: m.title, text: `${m.text}\n\nDatum: ${dmy(m.day)}.`, project: pid, type: 'minutes', state: 'done' }, { id: m.id, now }).ws;

  // 5. Status- und AP-Statusberichte
  const bac = leaves.reduce((s, r) => s + (r.cost ?? 0), 0);
  const plannedShare = (r: ClosedRow, d: string) => Math.max(0, Math.min(1, (dayNo(d) - dayNo(r.start) + 1) / (dayNo(r.end) - dayNo(r.start) + 1)));
  const msRows = rows.filter((r) => r.days === 0);
  const reports: StatusReport[] = REPORTS.map((x, i) => {
    let pv = 0, ev = 0, ac = 0, ph = 0, ah = 0;
    for (const r of leaves) {
      const f = plannedShare(r, x.date);
      // kleiner Rückstand im Januar (Engpass PL), danach im Plan
      const g = x.date >= '2021-01-11' && x.date <= '2021-02-08' && r.start < '2021-02-08' && f < 1 ? f * 0.92 : f;
      const a = actOf(r);
      pv += (r.cost ?? 0) * f;
      ev += (r.cost ?? 0) * g;
      ac += (a.cost ?? 0) * g;
      ph += (r.effort ?? 0) * f;
      ah += (a.effort ?? 0) * g;
    }
    const ms: Record<string, string> = {};
    for (const m of msRows) ms[c.noteId(m.nr)] = MS_DEV[x.date]?.[m.nr] ?? m.end;
    const prev = REPORTS[i - 1]?.date;
    return {
      id: `cg-sb${i + 1}`,
      date: x.date,
      ...(prev ? { from: prev, to: x.date } : { from: '2020-12-01', to: x.date }),
      light: x.light,
      progTime: Math.round(((dayNo(x.date) - dayNo('2020-12-01') + 1) / (dayNo(CLOSED_DAY) - dayNo('2020-12-01') + 1)) * 100),
      progCost: Math.round((ac / bac) * 100),
      progWork: Math.round((ev / bac) * 100),
      planHours: Math.round(ph),
      actHours: Math.round(ah),
      planCost: Math.round(pv),
      actCost: Math.round(ac),
      ev: Math.round(ev),
      done: x.done,
      next: x.next,
      measures: x.measures ?? 'keine',
      place: 'Hamburg',
      ms,
    };
  });
  const p0 = (next.projects ?? []).find((p) => p.id === pid);
  const wpReports: WpReport[] = [...(p0?.wpReports ?? [])];
  for (const r of leaves) {
    const a = actOf(r);
    const base = { planStart: r.start, planEnd: r.end, sollStart: r.start, sollEnd: r.end, actStart: r.start, planHours: r.effort, sollHours: r.effort, planCost: r.cost, sollCost: r.cost, place: 'Hamburg' };
    const mid = r.days >= 30 ? REPORTS.find((x) => x.date > r.start && plannedShare(r, x.date) >= 0.45 && plannedShare(r, x.date) < 1) : undefined;
    if (mid && !wpReports.some((w) => w.wp === c.noteId(r.nr))) {
      const f = plannedShare(r, mid.date);
      wpReports.push({ id: `cg-wz${r.nr}`, wp: c.noteId(r.nr), date: mid.date, light: 'green', progress: Math.round(f * 100), ...base, actHours: a.effort ? Math.round(a.effort * f) : undefined, actCost: a.cost ? Math.round(a.cost * f) : undefined, done: `Planmäßig in Arbeit: ${WPD[r.nr]?.[1] ?? r.name}`, measures: 'keine' });
    }
    wpReports.push({ id: `cg-we${r.nr}`, wp: c.noteId(r.nr), date: r.end, light: 'green', progress: 100, ...base, actEnd: r.end, actHours: a.effort, actCost: a.cost, done: `Abgeschlossen: ${WPD[r.nr]?.[0] ?? r.name}${a.cost !== r.cost && a.cost && r.cost ? ` Ist-Kosten ${a.cost.toLocaleString('de-DE')} € (Plan ${r.cost.toLocaleString('de-DE')} €).` : ''}`, measures: 'keine' });
  }

  // 6. Projekt: Zustand, Formulare, Abschluss
  const actTotal = leaves.reduce((s, r) => s + (actOf(r).cost ?? 0), 0);
  const id = (pre: string, i: number) => `${pre}${i + 1}`;
  const ownerOf = (code: string | undefined) => (code === 'PL' || !code ? c.me : c.personId(code));
  next = {
    ...next,
    projects: (next.projects ?? []).map((p): Project => {
      if (p.id !== pid) return p;
      return {
        ...p,
        state: 'done',
        reports,
        wpReports: wpReports.map((w) => Object.fromEntries(Object.entries(w).filter(([, v]) => v !== undefined)) as unknown as WpReport),
        docs: DOCS.map((d, i) => ({ id: id('cg-d', i), ...d, owner: ownerOf(d.owner) })),
        checks: CHECKS.map((q, i) => ({ id: id('cg-q', i), ...q, task: q.task ? c.noteId(Number(q.task)) : undefined })),
        rules: RULES.map((r, i) => ({ id: id('cg-a', i), ...r, owner: ownerOf(r.owner) })),
        changes: CHANGES.map((x, i) => ({ id: id('cg-v', i), ...x, owner: ownerOf(x.owner) })),
        lessons: [...(p.lessons ?? []), ...LESSONS_MORE.map((l, i) => ({ id: `cg-ll${(p.lessons?.length ?? 0) + i + 1}`, ...l, owner: c.me }))],
        actions: (p.actions ?? []).map((a) => ({ ...a, state: 'done' as const })),
        close: {
          date: CLOSED_DAY,
          result: `Die neue Betriebsstätte in Hamburg ist errichtet und seit 18.06.2021 mit zwei Lackieranlagen im Regelbetrieb. Termine gehalten (M5 am 30.06.2021), Kosten ${actTotal.toLocaleString('de-DE')} € bei ${bac.toLocaleString('de-DE')} € Plan (Budget 400.000 €).`,
          goals: 'Alle MUSS-Ziele erreicht; L1.5 (Lackieranlage 2 bis 18.06.) nach Änderung als SOLL-Ziel erreicht (M-LA2 am 28.05.). Sozialziel: Team in zwei Tagen eingearbeitet, keine Fluktuation. Nicht-Ziele eingehalten.',
          acceptedBy: 'Hr. Meier (GF/AG)',
          acceptedOn: CLOSED_DAY,
          handover: 'Werkstatt, Lackiererei, Prozessbeschreibungen und QM-Unterlagen an die Werkstattleitung (Lackiermeister/in) und die Gebietsleitung übergeben.',
          open: 'keine – Restarbeiten (Rolltor 2) am 05.02.2021 erledigt.',
          team: 'Projektteam am 30.06.2021 aufgelöst; Rückmeldung an die Linienvorgesetzten zu jedem Teammitglied.',
          archived: true,
          thanks: 'Abschlussfeier am 30.06.2021 mit allen Beteiligten und den neuen Mitarbeitern der Betriebsstätte.',
        },
      };
    }),
  };
  return next;
}
