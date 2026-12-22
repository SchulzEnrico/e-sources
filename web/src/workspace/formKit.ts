/**
 * F-226 (V109, G1–G4): Formular-Baukasten. Ein Formular ist eine Vorlage aus Spalten bzw. Feldern über
 * den Objekten eines Projekts (gpm.ts, risks.ts, Notizen, Personen) – Eingabe = Ausgabe, keine Kopie
 * der Daten. Eigene Felder je Formular und Projekt (wie V106), Zeilen anlegen/löschen/verschieben,
 * „Als Vorlage speichern“. Mitgeliefert: Vorlage „GPM Level D“ nach GPM-Leitfaden Z01D Rev. 09 mit den
 * ICB4-Ergänzungen der Stufe 1. Reine Funktionen, Tests in workspace.test.ts („F-226 Baukasten“).
 */
import type {
  FormColumn,
  FormJoin,
  NoteRisk,
  RiskMeasure,
  FormDef,
  FormFieldDef,
  FormFieldType,
  FormNote,
  FormSign,
  FormSource,
  FormTemplate,
  Note,
  Project,
  ProjectForms,
  Workspace,
} from './types';
import { addItem, editCharter, editItem, goalsOf, moveItem, nextCode, parseWp, planCost, planHours, billRate, removeItem, riskLevels, riskValue, riskValueAfter, setPhase, setUse, undoRemoveItem, useCost, type GpmList, type GpmUndo, ACTION_STATES, BELBIN, COMM_STRATEGIES, CHANGE_RESIST, CHANGE_STATES, CHECK_METHODS, CHECK_RESULTS, DOC_STATES, editClose, editText, LESSON_KINDS, RULE_SOURCES, RULE_STATES, GOAL_KINDS, GOAL_LEVELS, MODELS, PROCURE_STATES, PROGRESS_METHODS, REPORT_LIGHTS, STAKE_STRATEGIES } from './gpm';
import { costCurve, earnedValue, mtaOf, newReport, newWpReport, progressOf } from './gpmCalc';
import { ganttOf } from './gantt';
import { type Act, createNote, deleteNote, notesOf, type NoteUndo, restoreNotes, titleOf, updateNote } from './notes';
import { editProject, editRoles, projectById, rolesOf } from './projects';
import { addSteer, editRisk, risksOf, RISK_STATES, RISK_STRATEGIES, steerCode } from './risks';
import { editPerson, personById } from './persons';
import { pspRows, pspTree } from './psp';
import * as Sh from './sheets';
import { normHex } from './layoutRules';
import { FORM_WORDS } from './terms';
import { reportSprints, scrumOn, setSprintInk, setSprintText, sprintById, sprintSum, sprintText, editSprint, SPRINT_TEXT_KEYS, type SprintTextKey } from './sprints';
import { createView, deleteView, placeNote, removeFromView, restoreView, viewById, viewsOf, type ViewUndo } from './notes';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

// ---------------------------------------------------------------- Feldkatalog

/** Darstellung eines Felds; `long` = mehrzeilig, `lines` = eine Zeile je Eintrag. */
export type FieldKind = 'text' | 'long' | 'lines' | 'number' | 'money' | 'pct' | 'date' | 'choice' | 'bool' | 'person' | 'goal' | 'phase' | 'role';
export interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  options?: readonly { v: string; label: string }[];
  /** gerechnet bzw. nur Anzeige */
  readonly?: boolean;
  /** Pflichtfeld nach GPM (ab Werk) */
  gpm?: boolean;
  /** Erklärung des Begriffs (NF: Begriffe erklären) */
  help?: string;
  /** V115: feste Nachkommastellen in der Anzeige (SPI/CPI = 2) */
  digits?: number;
}
const opts = <T extends string>(vs: readonly T[], labels: Record<T, string>) => vs.map((v) => ({ v, label: labels[v] }));

export const GOAL_KIND_LABEL = { perf: 'Leistungsziel', social: 'Sozialziel', non: 'Nicht-Ziel' } as const;
export const GOAL_LEVEL_LABEL = { must: 'MUSS', should: 'SOLL', can: 'KANN' } as const;
export const STAKE_STRATEGY_LABEL = { participative: 'partizipativ', informative: 'informativ', discursive: 'diskursiv', repressive: 'repressiv' } as const;
export const PROCURE_STATE_LABEL = { open: 'offen', asked: 'angefragt', offered: 'Angebot liegt vor', ordered: 'bestellt', delivered: 'geliefert' } as const;
export const MODEL_LABEL = { classic: 'klassisch', agile: 'agil', hybrid: 'hybrid' } as const;
const RISK_STRATEGY_LABEL = { avoid: 'vermeiden', reduce: 'vermindern', transfer: 'übertragen', accept: 'akzeptieren' } as const;
const RISK_STATE_LABEL = { open: 'offen', doing: 'in Bearbeitung', occurred: 'eingetreten', closed: 'erledigt' } as const;
export const COMM_STRATEGY_LABEL = { push: 'Bringschuld', pull: 'Holschuld' } as const;
// V115: Auswahl-Texte der Stufe 2 (Rest)
export const DOC_STATE_LABEL = { draft: 'Entwurf', review: 'in Prüfung', released: 'freigegeben', archived: 'archiviert' } as const;
export const CHECK_METHOD_LABEL = { visual: 'Sichtprüfung', measure: 'Messung', test: 'Test/Funktionsprüfung', review: 'Review', accept: 'Abnahmeprüfung' } as const;
export const CHECK_RESULT_LABEL = { open: 'offen', passed: 'bestanden', defects: 'mit Mängeln', failed: 'nicht bestanden' } as const;
export const LESSON_KIND_LABEL = { good: 'lief gut', bad: 'lief schlecht', improve: 'Verbesserung' } as const;
export const CHANGE_RESIST_LABEL = { low: 'gering', mid: 'mittel', high: 'hoch' } as const;
export const CHANGE_STATE_LABEL = { planned: 'geplant', running: 'läuft', done: 'umgesetzt' } as const;
export const RULE_SOURCE_LABEL = { law: 'Gesetz/Verordnung', norm: 'Norm/Standard', contract: 'Vertrag', internal: 'interne Regel', authority: 'Auflage einer Behörde' } as const;
export const RULE_STATE_LABEL = { open: 'offen', met: 'erfüllt', na: 'nicht zutreffend' } as const;
export const MTA_TREND_LABEL = { earlier: 'früher', same: 'gleich', later: 'später' } as const;
export const REPORT_LIGHT_LABEL = { green: 'grün – im Plan', yellow: 'gelb – Abweichung, beherrschbar', red: 'rot – Eingriff nötig' } as const;
export const ACTION_STATE_LABEL = { open: 'offen', doing: 'in Arbeit', done: 'erledigt' } as const;
/** F-234 (V137): Teamrollen nach Belbin in der Reihenfolge von Abb. 16 – handlungs-, wissens-, kommunikationsorientiert. */
export const BELBIN_LABEL = { pf: 'Perfektionist', um: 'Umsetzer', ma: 'Macher', er: 'Erfinder', sp: 'Spezialist', be: 'Beobachter', ws: 'Weichensteller', ta: 'Teamarbeiter', ko: 'Koordinator' } as const;
export const BELBIN_GROUP = { pf: 'act', um: 'act', ma: 'act', er: 'know', sp: 'know', be: 'know', ws: 'talk', ta: 'talk', ko: 'talk' } as const;
const BELBIN_HELP = {
  pf: 'handlungsorientiert: sorgfältig, findet Fehler, vollendet',
  um: 'handlungsorientiert: diszipliniert, setzt Pläne in Taten um',
  ma: 'handlungsorientiert: dynamisch, treibt an, hat Mut zu Hindernissen',
  er: 'wissensorientiert: kreativ, bringt neue Ideen, löst schwierige Probleme',
  sp: 'wissensorientiert: Fachwissen, engagiert sich für sein Gebiet',
  be: 'wissensorientiert: nüchtern, strategisch, wägt alle Möglichkeiten ab',
  ws: 'kommunikationsorientiert: begeistert, knüpft Kontakte, erkundet Möglichkeiten',
  ta: 'kommunikationsorientiert: kooperativ, hört zu, verhindert Reibung',
  ko: 'kommunikationsorientiert: klärt Ziele, delegiert, fördert Entscheidungen',
} as const;
/** F-234 (V137): Quadranten der Eisenhower-Matrix (wichtig/dringend). */
export const EISENHOWER_LABEL = { do: 'erledigen (wichtig und dringend)', plan: 'planen (wichtig, nicht dringend)', delegate: 'delegieren (dringend, nicht wichtig)', drop: 'liegen lassen (weder noch)' } as const;
export const quadrantOf = (important?: boolean, urgent?: boolean): keyof typeof EISENHOWER_LABEL => (important ? (urgent ? 'do' : 'plan') : urgent ? 'delegate' : 'drop');
export const PROGRESS_METHOD_LABEL = { zero: '0/100', half: '50/50', twenty: '20/80', effort: 'aufwandsproportional', steps: 'Meilensteine/Teilschritte', estimate: 'Schätzung' } as const;

export const FIELDS: Record<FormSource, readonly FieldSpec[]> = {
  // V147 (F-232): Reihenfolge und Bezeichnungen wie Abbildung 3 im Report (Projektsteckbrief), danach die Ergänzungen nach ICB4
  charter: [
    { key: 'name', label: 'Projekttitel', kind: 'text', gpm: true },
    { key: 'no', label: 'Projektnummer', kind: 'text', gpm: true },
    { key: 'client', label: 'Auftraggeber (AG)', kind: 'text', gpm: true },
    { key: 'clientKind', label: 'AG intern/extern (Kunde)', kind: 'choice', options: [{ v: 'in', label: 'intern' }, { v: 'ex', label: 'extern' }] },
    { key: 'clientAddress', label: 'Anschrift AG', kind: 'long' },
    { key: 'kind', label: 'Projektart', kind: 'text', gpm: true, help: 'z. B. Organisationsprojekt, Investitionsprojekt' },
    { key: 'goal', label: 'Oberziel', kind: 'long', gpm: true },
    { key: 'main', label: 'Hauptziele/ Kurzbeschreibung Projektinhalt', kind: 'long' },
    { key: 'benefit', label: 'Angestrebter Nutzen', kind: 'long', gpm: true, help: 'ICB4 4.3.1: Was das Projekt der Organisation bringt' },
    { key: 'start', label: 'Starttermin', kind: 'date', gpm: true },
    { key: 'end', label: 'Endtermin', kind: 'date', gpm: true },
    { key: 'ownEffort', label: 'Eigenaufwand (ph)', kind: 'number', help: 'Personenstunden der eigenen Leute' },
    { key: 'extEffort', label: 'Fremdaufwand (€)', kind: 'money' },
    { key: 'budget', label: 'Budget insgesamt (€)', kind: 'money', gpm: true },
    { key: 'costPm', label: 'PM-Kosten (€)', kind: 'money' },
    { key: 'costStaff', label: 'Personalkosten allg. (€)', kind: 'money' },
    { key: 'costMaterial', label: 'Sachkosten allg. (€)', kind: 'money' },
    { key: 'reserve', label: 'Risikorücklage (€)', kind: 'money', help: 'Betrag für eintretende Risiken, meist ein Anteil vom Budget' },
    { key: 'team', label: 'Projektbeteiligte: Fachteam', kind: 'long' },
    { key: 'steering', label: 'Projektbeteiligte: Lenkungsausschuss', kind: 'long' },
    { key: 'vendors', label: 'Projektbeteiligte: Externe Dienstleister', kind: 'long' },
    { key: 'others', label: 'Projektbeteiligte: Weitere wichtige SH', kind: 'long' },
    { key: 'reporting', label: 'Berichterstattung', kind: 'long' },
    { key: 'special', label: 'Besonderheiten', kind: 'long' },
    { key: 'releaseAg', label: 'Freigabe: Datum AG', kind: 'date' },
    { key: 'releasePl', label: 'Freigabe: Datum PL', kind: 'date' },
    { key: 'benefitMeasure', label: 'Messgröße des Nutzens', kind: 'text', help: 'ICB4 4.3.1: Woran der Nutzen gemessen wird' },
    { key: 'businessCase', label: 'Business Case und Strategiebezug', kind: 'long', help: 'ICB4 4.3.1: Begründung des Projekts aus Kosten und Nutzen' },
    { key: 'model', label: 'Vorgehensmodell', kind: 'choice', options: opts(MODELS, MODEL_LABEL), help: 'ICB4 4.5.1: klassisch (Phasen), agil (Iterationen) oder hybrid' },
    { key: 'tailoring', label: 'Tailoring', kind: 'long', help: 'ICB4 4.5.1: Wie die Methoden auf dieses Projekt zugeschnitten sind' },
    { key: 'complexity', label: 'Projektkomplexität (1–5)', kind: 'number', help: 'ICB4 4.5.1: 1 einfach – 5 sehr komplex' },
    { key: 'success', label: 'Erfolgskriterien', kind: 'long', help: 'ICB4 4.5.1: Woran man nach dem Projekt den Erfolg erkennt' },
    { key: 'approach', label: 'Vorgehen', kind: 'long' },
    { key: 'org', label: 'Projektorganisation', kind: 'long' },
    // V204 (Enrico 30.11., 07:41): Deckblatt des Reports – Titel (Projekttitel), Untertitel, Titelbild, Verfasser, Grundlage, Datum
    { key: 'coverSub', label: 'Untertitel', kind: 'text', help: 'Zeile unter dem Titel, z. B. „Errichtung und Inbetriebnahme einer neuen Betriebsstätte“' },
    { key: 'coverPic', label: 'Titelbild', kind: 'long', help: 'Großes Bild in der Mitte des Deckblatts – über „Bild einfügen …“ am Feld' },
    { key: 'author', label: 'Verfasser', kind: 'text' },
    { key: 'basis', label: 'Report erstellt gemäß', kind: 'text', help: 'Grundlage des Reports, z. B. „Dok.-Nr. Z01D_Leitfaden Rev. 09, vom 04.02.2020“' },
    { key: 'submitted', label: 'Vorgelegt am', kind: 'date' },
  ],
  goals: [
    { key: 'code', label: 'Code', kind: 'text', gpm: true },
    { key: 'kind', label: 'Art', kind: 'choice', options: opts(GOAL_KINDS, GOAL_KIND_LABEL) },
    { key: 'text', label: 'Ziel', kind: 'long', gpm: true },
    { key: 'measure', label: 'Operationalisierung', kind: 'long', gpm: true, help: 'Woran man das Erreichen messen kann (Größe, Wert, Termin)' },
    { key: 'level', label: 'Priorität', kind: 'choice', options: opts(GOAL_LEVELS, GOAL_LEVEL_LABEL), gpm: true, help: 'MUSS = unverzichtbar, SOLL = wichtig, KANN = wünschenswert' },
    { key: 'owner', label: 'Verantwortlich', kind: 'person' },
    { key: 'consequence', label: 'Konsequenz bei Nichteinhaltung', kind: 'long' },
    { key: 'parent', label: 'Oberziel', kind: 'goal', help: 'Ziel, zu dem dieses Ziel beiträgt (Zielhierarchie)' },
  ],
  conflicts: [
    { key: 'a', label: 'Ziel A', kind: 'goal', gpm: true },
    { key: 'b', label: 'Ziel B', kind: 'goal', gpm: true },
    { key: 'text', label: 'Konflikt', kind: 'long', gpm: true },
    { key: 'measure', label: 'Maßnahme', kind: 'long' },
    { key: 'first', label: 'Vorrang', kind: 'choice', options: [{ v: 'a', label: 'Ziel A' }, { v: 'b', label: 'Ziel B' }] },
  ],
  stakeholders: [
    { key: 'code', label: 'Code', kind: 'text', gpm: true, help: 'SH-IN = intern, SH-EX = extern' },
    { key: 'name', label: 'Stakeholder', kind: 'text', gpm: true },
    { key: 'person', label: 'Person', kind: 'person', help: 'Verweis ins Personen-Cockpit; leer bei Gruppen wie „Anwohner“' },
    { key: 'side', label: 'intern/extern', kind: 'choice', options: [{ v: 'in', label: 'intern' }, { v: 'ex', label: 'extern' }] },
    { key: 'area', label: 'Umfeld', kind: 'choice', options: [{ v: 'fact', label: 'sachlich' }, { v: 'social', label: 'sozial' }] },
    { key: 'interests', label: 'Interessen und Erwartungen', kind: 'long', gpm: true },
    { key: 'fears', label: 'Befürchtungen', kind: 'long' },
    { key: 'attitude', label: 'Einstellung (−2 bis +2)', kind: 'number', help: '−2 klar dagegen, 0 neutral, +2 klar dafür' },
    { key: 'conflict', label: 'Konfliktpotenzial (1–3)', kind: 'number' },
    { key: 'power', label: 'Macht/Einfluss (1–3)', kind: 'number', help: 'ICB4 4.3.4: auch informeller Einfluss' },
    { key: 'strategy', label: 'Strategie', kind: 'choice', options: opts(STAKE_STRATEGIES, STAKE_STRATEGY_LABEL), gpm: true, help: 'partizipativ = einbinden, informativ = informieren, diskursiv = verhandeln, repressiv = durchsetzen' },
    { key: 'measures', label: 'Maßnahmen', kind: 'long', gpm: true },
  ],
  risks: [
    { key: 'code', label: 'Code', kind: 'text', readonly: true },
    { key: 'chance', label: 'Chance', kind: 'bool', help: 'Chance = positives Ereignis; sonst Risiko' },
    { key: 'title', label: 'Bezeichnung', kind: 'text', gpm: true },
    { key: 'cause', label: 'Ursache', kind: 'long', gpm: true },
    { key: 'event', label: 'Ereignis', kind: 'long' },
    { key: 'effect', label: 'Auswirkung', kind: 'long', gpm: true },
    { key: 'ew', label: 'EW (%)', kind: 'pct', gpm: true, help: 'Eintrittswahrscheinlichkeit in Prozent' },
    { key: 'impact', label: 'Tragweite (€)', kind: 'money', gpm: true, help: 'Schaden bzw. Nutzen in Euro, wenn es eintritt' },
    { key: 'value', label: 'Risikowert (€)', kind: 'money', readonly: true, help: 'EW × Tragweite' },
    { key: 'p', label: 'W (1–5)', kind: 'number', help: 'Stufe der Wahrscheinlichkeit; mit EW gerechnet' },
    { key: 'i', label: 'A (1–5)', kind: 'number', help: 'Stufe der Auswirkung; mit Tragweite und Budget gerechnet' },
    { key: 'strategy', label: 'Strategie', kind: 'choice', options: opts(RISK_STRATEGIES, RISK_STRATEGY_LABEL) },
    { key: 'measure', label: 'Maßnahmen', kind: 'long', gpm: true },
    { key: 'valueAfter', label: 'Wert nach Maßnahme (€)', kind: 'money', readonly: true },
    { key: 'owner', label: 'Risikoeigner', kind: 'person' },
    { key: 'state', label: 'Zustand', kind: 'choice', options: opts(RISK_STATES, RISK_STATE_LABEL) },
    // V269 (F-253 Schritt 5, Doc V225 R9): Maßnahmen am Risiko (dieselben wie in der Steuerung) als Felder des Blatts
    { key: 'prevText', label: 'Präventive Maßnahmen', kind: 'lines', help: 'Eine Zeile je Maßnahme – dieselben Maßnahmen wie in der Steuerung' },
    { key: 'prevCost', label: 'Kosten der Präventivmaßnahme (€)', kind: 'money', help: 'Summe der präventiven Maßnahmen; eine Eingabe ändert die erste' },
    { key: 'prevOk', label: 'Präventiv beschlossen', kind: 'bool' },
    { key: 'ewAfter', label: 'EW nach Maßnahme (%)', kind: 'pct', help: 'Eintrittswahrscheinlichkeit nach der präventiven Maßnahme' },
    { key: 'corrText', label: 'Korrektive Maßnahmen', kind: 'lines', help: 'Was im Eintrittsfall getan wird – eine Zeile je Maßnahme' },
    { key: 'corrCost', label: 'Kosten der Korrektivmaßnahme (€)', kind: 'money', help: 'Summe der korrektiven Maßnahmen; eine Eingabe ändert die erste' },
    { key: 'corrOk', label: 'Korrektiv beschlossen', kind: 'bool' },
  ],
  phases: [
    { key: 'name', label: 'Phase', kind: 'text', gpm: true },
    { key: 'focus', label: 'Schwerpunkt', kind: 'long', gpm: true },
    { key: 'goal', label: 'Phasenziel', kind: 'long' },
    { key: 'start', label: 'Beginn', kind: 'date', gpm: true },
    { key: 'end', label: 'Ende', kind: 'date', gpm: true },
    { key: 'share', label: 'Aufwand (%)', kind: 'pct' },
    { key: 'release', label: 'Freigabe am', kind: 'date' },
    // V269 (F-253 Schritt 5, Doc V225 R8): Dauer wie im Report – gerechnet, eine Stelle, ein Ursprung
    { key: 'months', label: 'Dauer (Monate)', kind: 'number', readonly: true, digits: 1, help: 'aus Beginn und Ende gerechnet' },
  ],
  milestones: [
    { key: 'code', label: 'Code', kind: 'text', readonly: true },
    { key: 'title', label: 'Meilenstein', kind: 'text', gpm: true },
    { key: 'due', label: 'Termin', kind: 'date', gpm: true },
    { key: 'phase', label: 'Phase', kind: 'phase' },
    { key: 'results', label: 'Ergebnisse', kind: 'lines', gpm: true, help: 'Eine Zeile je Ergebnis' },
    // V269 (Doc V225 R8): SOLL in Wochen ab Projektstart (Starttermin im Steckbrief)
    { key: 'weeks', label: 'SOLL (Wochen)', kind: 'number', readonly: true, help: 'Wochen vom Starttermin des Projekts bis zum Termin' },
  ],
  tasks: [
    { key: 'code', label: 'PSP-Code', kind: 'text', readonly: true },
    { key: 'title', label: 'Arbeitspaket', kind: 'text', gpm: true },
    { key: 'phase', label: 'Phase', kind: 'phase' },
    { key: 'assignee', label: 'Verantwortlich', kind: 'person' },
    { key: 'hours', label: 'Aufwand (Ph)', kind: 'number', help: 'Von Hand; sonst Summe der Einsätze' },
    { key: 'cost', label: 'Kosten (€)', kind: 'money', help: 'Von Hand; sonst Stunden × Stundensatz der Einsätze' },
    { key: 'results', label: 'Lieferobjekte', kind: 'lines', help: 'ICB4 4.5.3: Ergebnisse des Arbeitspakets, eine Zeile je Lieferobjekt' },
    // V138 (Balkenplan am Ort): Termine wie im Notiz-Editor – nicht in der Tabelle „8 Arbeitspakete“, aber über „Felder“ zuschaltbar
    { key: 'duration', label: 'Dauer (Arbeitstage)', kind: 'number', help: 'Leer = aus „frühester Beginn“ bis „fällig am“, sonst 1 Tag' },
    { key: 'notBefore', label: 'Frühester Beginn', kind: 'date', help: 'Nicht vor diesem Tag beginnen' },
    { key: 'due', label: 'Fällig am', kind: 'date' },
  ],
  uses: [
    { key: 'task', label: 'Arbeitspaket', kind: 'text', readonly: true },
    { key: 'person', label: 'Ressource', kind: 'text', readonly: true },
    { key: 'hours', label: 'Aufwand (Ph)', kind: 'number', gpm: true },
    { key: 'rate', label: 'Stundensatz (€)', kind: 'money', readonly: true, help: 'Verrechnungssatz der Ressource (Stundensatz mit Zuschlägen)' },
    { key: 'cost', label: 'Kosten (€)', kind: 'money', help: 'Leer = Aufwand × Stundensatz; eine Eingabe geht vor' },
  ],
  persons: [
    { key: 'name', label: 'Ressource', kind: 'text', readonly: true },
    { key: 'qual', label: 'Qualifikation', kind: 'long' },
    { key: 'org', label: 'Firma/Funktion', kind: 'text' },
    { key: 'rate', label: 'Stundensatz (€)', kind: 'money', gpm: true },
    { key: 'capacity', label: 'Kapazität (h/Woche)', kind: 'number' },
    // V268 (F-253 Schritt 5, Doc V225 R7): Grundlage der Tabelle „Verrechnungssatz“ (11.1 im Report)
    { key: 'group', label: 'Ressourcengruppe', kind: 'text', help: 'z. B. Projektleitung, Fachkraft, Hilfskraft – leer = Firma/Funktion' },
    { key: 'surcharge', label: 'Zuschläge (%)', kind: 'number', help: 'Aufschlag auf den Stundensatz, z. B. Gemeinkosten und Lohnnebenkosten; Kosten rechnen mit dem Verrechnungssatz' },
  ],
  procure: [
    { key: 'title', label: 'Gegenstand', kind: 'text', gpm: true },
    { key: 'make', label: 'Make or Buy', kind: 'choice', options: [{ v: 'make', label: 'selbst machen' }, { v: 'buy', label: 'zukaufen' }], help: 'Selbst erstellen oder einkaufen' },
    { key: 'supplier', label: 'Lieferant', kind: 'text' },
    { key: 'offer', label: 'Angebot (€)', kind: 'money' },
    { key: 'contract', label: 'Vertrag', kind: 'text' },
    { key: 'due', label: 'benötigt bis', kind: 'date' },
    { key: 'state', label: 'Zustand', kind: 'choice', options: opts(PROCURE_STATES, PROCURE_STATE_LABEL) },
  ],
  roles: [
    { key: 'name', label: 'Rolle bzw. Instanz', kind: 'text', gpm: true },
    { key: 'person', label: 'Besetzt mit', kind: 'person', gpm: true },
    { key: 'tasks', label: 'Aufgaben', kind: 'long', gpm: true, help: 'AKV: Was die Rolle im Projekt tut' },
    { key: 'powers', label: 'Kompetenzen/Befugnisse', kind: 'long', gpm: true, help: 'AKV: Was die Rolle entscheiden und freigeben darf' },
    { key: 'duty', label: 'Verantwortung', kind: 'long', gpm: true, help: 'AKV: Wofür die Rolle geradesteht' },
    // V137 (Enrico 13:15, Abb. 7): Hierarchie, Stabsstellen und externe Rollen
    { key: 'parent', label: 'Übergeordnete Rolle', kind: 'role', help: 'Rolle, an die diese Rolle berichtet (Organigramm)' },
    { key: 'kind', label: 'Art', kind: 'choice', options: [{ v: 'staff', label: 'Stabsstelle' }, { v: 'external', label: 'extern (Dienstleister)' }], help: 'leer = Linie im Projektteam; Stabsstelle = berät neben der Linie; extern = unter der Abgrenzung der Organisation' },
    { key: 'link', label: 'Verbindung nach oben', kind: 'choice', options: [{ v: 'full', label: 'fachliche und disziplinarische Weisung' }, { v: 'tech', label: 'fachliche Weisung' }, { v: 'contract', label: 'Vertrag' }], help: 'Linienart im Organigramm wie in der Legende' },
    { key: 'org', label: 'Firma', kind: 'text', help: 'Bei externen Rollen: Firma; gleiche Firma steht im Organigramm untereinander' },
    // V269 (Doc V225 R8): Code wie im Report – aus dem Stakeholder-Code derselben Person (z. B. SH-IN 01)
    { key: 'code', label: 'Code', kind: 'text', readonly: true, help: 'aus dem Stakeholder-Code derselben Person bzw. desselben Namens' },
  ],
  // ---------------------------------------------------------------- Stufe 2 (V113)
  accept: [
    { key: 'task', label: 'Meilenstein bzw. Arbeitspaket', kind: 'text', readonly: true },
    { key: 'text', label: 'Abnahmekriterium', kind: 'long', gpm: true },
    { key: 'due', label: 'Datum', kind: 'date', gpm: true },
    { key: 'by', label: 'Leistung von', kind: 'text', gpm: true, help: 'Wer die Leistung erbringt (Rolle, Person, Firma)' },
    { key: 'acceptor', label: 'Abnahme durch', kind: 'text', gpm: true, help: 'Wer abnimmt (z. B. Auftraggeber, Prüfgesellschaft)' },
    { key: 'doc', label: 'Prüfdokument', kind: 'text', help: 'Womit die Abnahme belegt wird (Protokoll, Bescheinigung …)' },
    { key: 'ok', label: 'abgenommen', kind: 'bool' },
  ],
  comms: [
    { key: 'content', label: 'Inhalt', kind: 'text', gpm: true, help: 'Was kommuniziert wird: Bericht, Protokoll, Besprechung …' },
    { key: 'sender', label: 'Sender', kind: 'text', gpm: true },
    { key: 'receiver', label: 'Empfänger', kind: 'text', gpm: true },
    { key: 'strategy', label: 'Strategie', kind: 'choice', options: opts(COMM_STRATEGIES, COMM_STRATEGY_LABEL), help: 'Bringschuld = der Sender liefert, Holschuld = der Empfänger holt sich die Information' },
    { key: 'doc', label: 'Dokumentation', kind: 'text', help: 'Wo und in welcher Form es abgelegt wird' },
    { key: 'info', label: 'Information', kind: 'text', help: 'Auf welchem Weg informiert wird (E-Mail, Termin, Aushang …)' },
    { key: 'freq', label: 'Häufigkeit', kind: 'text', gpm: true },
  ],
  reports: [
    { key: 'date', label: 'Stichtag', kind: 'date', gpm: true },
    { key: 'from', label: 'Berichtszeitraum von', kind: 'date' },
    { key: 'to', label: 'bis', kind: 'date' },
    { key: 'light', label: 'Ampel', kind: 'choice', options: opts(REPORT_LIGHTS, REPORT_LIGHT_LABEL), gpm: true },
    { key: 'progTime', label: 'Fortschritt Termin (%)', kind: 'pct', help: 'Anteil der verstrichenen Projektzeit (beim Anlegen gerechnet)' },
    { key: 'progCost', label: 'Fortschritt Kosten (%)', kind: 'pct', help: 'Ist-Kosten im Verhältnis zu den Plan-Kosten' },
    { key: 'progWork', label: 'Fortschritt Leistung (%)', kind: 'pct', gpm: true, help: 'Fertigstellungsgrad aller Arbeitspakete, gewichtet mit dem Plan-Aufwand' },
    { key: 'planHours', label: 'Plan-Aufwand (Ph)', kind: 'number', readonly: true },
    { key: 'actHours', label: 'Ist-Aufwand (Ph)', kind: 'number', readonly: true },
    { key: 'planCost', label: 'Plan-Kosten (€)', kind: 'money', readonly: true },
    { key: 'actCost', label: 'Ist-Kosten (€)', kind: 'money', readonly: true },
    { key: 'done', label: 'Erledigte Aktivitäten', kind: 'long', gpm: true },
    { key: 'next', label: 'Nächste Schritte', kind: 'long' },
    { key: 'measures', label: 'Steuerungsmaßnahmen', kind: 'long', gpm: true },
    { key: 'note', label: 'Bemerkung', kind: 'long' },
    { key: 'place', label: 'Ort', kind: 'text', help: 'Ort der Unterschrift, z. B. Hamburg' },
  ],
  wp: [
    // V148 (Abgleich mit dem Report, Abb. 11 S. 19): Reihenfolge und Bezeichnungen wie auf dem Blatt; „Ziel und Inhalt“
    // und der Fertigstellungsgrad stehen nicht auf dem Blatt des Reports (Ergänzung nach ICB4 4.5.3)
    { key: 'title', label: 'AP Bezeichnung', kind: 'text', gpm: true },
    { key: 'code', label: 'AP.Nr. (PSP CODE)', kind: 'text', readonly: true },
    { key: 'phase', label: 'Phase', kind: 'phase' },
    { key: 'assignee', label: 'Verantwortlicher', kind: 'person', gpm: true, help: 'AP-Verantwortliche/r' },
    { key: 'start', label: 'Start', kind: 'date', readonly: true, help: 'aus dem Gantt' },
    { key: 'end', label: 'Ende', kind: 'date', readonly: true, help: 'aus dem Gantt' },
    { key: 'risks', label: 'Chancen/Risiken', kind: 'long' },
    { key: 'inputs', label: 'Voraussetzungen', kind: 'long', help: 'Vorgänger und Nachfolger kommen aus dem Netzplan; hier, was sonst vorliegen muss (Schnittstellen)' },
    { key: 'activities', label: 'Aktivitäten', kind: 'lines', gpm: true, help: 'Eine Zeile je Aktivität' },
    { key: 'results', label: 'Ergebnisse', kind: 'lines', gpm: true, help: 'Ergebnisse bzw. Lieferobjekte, eine Zeile je Ergebnis' },
    { key: 'hours', label: 'Arbeitsaufwand (Ph)', kind: 'number', help: 'Von Hand; sonst Summe der Einsätze (Personal)' },
    { key: 'cost', label: 'Personalkosten (€)', kind: 'money', help: 'Von Hand; sonst Stunden × Stundensatz der Einsätze' },
    { key: 'material', label: 'Sachmittel', kind: 'long', help: 'Was außer Personal gebraucht wird und wer es stellt' },
    { key: 'annex', label: 'Anlagen', kind: 'long', help: 'Beilagen zum Arbeitspaket, sonst „keine“' },
    { key: 'method', label: 'Fortschrittsmessung', kind: 'choice', options: opts(PROGRESS_METHODS, PROGRESS_METHOD_LABEL), gpm: true, help: '0/100: erst fertig zählt · 50/50 bzw. 20/80: Anteil beim Beginn · aufwandsproportional: Ist ÷ Plan · Teilschritte: Abnahmekriterien bzw. Unter-Vorgänge · Schätzung: von Hand' },
    { key: 'progress', label: 'Fertigstellungsgrad (%)', kind: 'pct', help: 'Gerechnet nach der Fortschrittsmessung; eine Eingabe geht vor' },
    { key: 'goal', label: 'Ziel und Inhalt', kind: 'long', gpm: true, help: 'Ergänzung nach ICB4 4.5.3 – nicht auf dem Blatt des Reports' },
    { key: 'releasePl', label: 'Freigabe Projektleitung', kind: 'date' },
    { key: 'releaseOwner', label: 'Freigabe AP-Verantwortlich', kind: 'date' },
  ],
  ev: [
    { key: 'code', label: 'Code', kind: 'text', readonly: true },
    { key: 'title', label: 'Arbeitspaket', kind: 'text', readonly: true },
    { key: 'bac', label: 'Plan-Kosten BAC (€)', kind: 'money', readonly: true, help: 'Budget at Completion: Plan-Kosten des Arbeitspakets' },
    { key: 'pv', label: 'Planwert PV (€)', kind: 'money', readonly: true, help: 'Planned Value: so viel sollte bis heute laut Gantt geleistet sein' },
    { key: 'ev', label: 'Fertigstellungswert EV (€)', kind: 'money', readonly: true, help: 'Earned Value: Plan-Kosten × Fertigstellungsgrad' },
    { key: 'ac', label: 'Ist-Kosten AC (€)', kind: 'money', readonly: true, help: 'Actual Cost: Ist-Kosten von Hand' },
    { key: 'sv', label: 'Terminabweichung SV (€)', kind: 'money', readonly: true, help: 'EV − PV; negativ = hinter dem Plan' },
    { key: 'cv', label: 'Kostenabweichung CV (€)', kind: 'money', readonly: true, help: 'EV − AC; negativ = teurer als geplant' },
    { key: 'spi', label: 'SPI', kind: 'number', readonly: true, digits: 2, help: 'Termin-Kennzahl EV ÷ PV; unter 1 = verspätet' },
    { key: 'cpi', label: 'CPI', kind: 'number', readonly: true, digits: 2, help: 'Kosten-Kennzahl EV ÷ AC; unter 1 = teurer' },
    { key: 'eac', label: 'Prognose EAC (€)', kind: 'money', readonly: true, help: 'Estimate at Completion: BAC ÷ CPI' },
  ],
  // ---------------------------------------------------------------- Stufe 2 Rest (V115)
  mta: [
    { key: 'code', label: 'Code', kind: 'text', readonly: true },
    { key: 'title', label: 'Meilenstein', kind: 'text', readonly: true },
    { key: 'base', label: 'Basisplan', kind: 'date', readonly: true, help: 'Soll-Termin aus dem gespeicherten Basisplan' },
    { key: 'first', label: 'Erste Prognose', kind: 'date', readonly: true, help: 'Termin im ersten Statusbericht' },
    { key: 'last', label: 'Letzter Bericht', kind: 'date', readonly: true, help: 'Termin im letzten Statusbericht' },
    { key: 'now', label: 'Heute (Gantt)', kind: 'date', readonly: true, help: 'Termin, wie der Gantt ihn heute rechnet' },
    { key: 'delta', label: 'Abweichung (AT)', kind: 'number', readonly: true, help: 'Arbeitstage gegen Basisplan bzw. erste Prognose; + = später' },
    { key: 'trend', label: 'Trend', kind: 'choice', readonly: true, options: opts(['earlier', 'same', 'later'] as const, MTA_TREND_LABEL), help: 'Richtung seit dem letzten Bericht' },
  ],
  docs: [
    { key: 'code', label: 'Nr.', kind: 'text' },
    { key: 'title', label: 'Dokument', kind: 'text', gpm: true },
    { key: 'kind', label: 'Art', kind: 'text', help: 'Plan, Protokoll, Bericht, Vertrag, Nachweis …' },
    { key: 'owner', label: 'Verantwortlich', kind: 'person', gpm: true },
    { key: 'version', label: 'Version', kind: 'text' },
    { key: 'date', label: 'Stand', kind: 'date' },
    { key: 'state', label: 'Status', kind: 'choice', options: opts(DOC_STATES, DOC_STATE_LABEL), gpm: true, help: 'Entwurf → in Prüfung → freigegeben → archiviert' },
    { key: 'place', label: 'Ablageort', kind: 'text', gpm: true, help: 'Ordner, Laufwerk oder Link' },
    { key: 'dist', label: 'Verteiler', kind: 'text', help: 'Wer das Dokument bekommt' },
  ],
  checks: [
    { key: 'object', label: 'Lieferobjekt', kind: 'text', gpm: true, help: 'Was geprüft wird: Ergebnis, Bauteil, Dokument' },
    { key: 'task', label: 'Arbeitspaket', kind: 'text', help: 'Code oder Name des Arbeitspakets' },
    { key: 'criterion', label: 'Prüfkriterium', kind: 'long', gpm: true, help: 'Woran gemessen wird – oft ein Abnahmekriterium' },
    { key: 'method', label: 'Prüfart', kind: 'choice', options: opts(CHECK_METHODS, CHECK_METHOD_LABEL) },
    { key: 'date', label: 'Datum', kind: 'date', gpm: true },
    { key: 'by', label: 'Prüfer', kind: 'person', gpm: true },
    { key: 'result', label: 'Ergebnis', kind: 'choice', options: opts(CHECK_RESULTS, CHECK_RESULT_LABEL), gpm: true },
    { key: 'defects', label: 'Mängel', kind: 'long' },
    { key: 'action', label: 'Maßnahme', kind: 'long', help: 'Nacharbeit, erneute Prüfung' },
    { key: 'due', label: 'Frist', kind: 'date' },
  ],
  changes: [
    { key: 'area', label: 'Bereich', kind: 'text', gpm: true, help: 'Wo sich etwas ändert: Abteilung, Prozess, System' },
    { key: 'today', label: 'Heute (Ist)', kind: 'long' },
    { key: 'target', label: 'Künftig (Soll)', kind: 'long', gpm: true },
    { key: 'affected', label: 'Betroffene', kind: 'text', gpm: true },
    { key: 'resistance', label: 'Widerstand', kind: 'choice', options: opts(CHANGE_RESIST, CHANGE_RESIST_LABEL), help: 'Erwarteter Widerstand der Betroffenen' },
    { key: 'measure', label: 'Maßnahme', kind: 'long', gpm: true, help: 'Information, Beteiligung, Schulung, Begleitung' },
    { key: 'owner', label: 'Verantwortlich', kind: 'person' },
    { key: 'due', label: 'Termin', kind: 'date' },
    { key: 'state', label: 'Stand', kind: 'choice', options: opts(CHANGE_STATES, CHANGE_STATE_LABEL) },
  ],
  rules: [
    { key: 'code', label: 'Nr.', kind: 'text' },
    { key: 'title', label: 'Auflage', kind: 'text', gpm: true, help: 'Gesetz, Norm, Vertragspflicht oder interne Regel, die das Projekt einhalten muss' },
    { key: 'source', label: 'Herkunft', kind: 'choice', options: opts(RULE_SOURCES, RULE_SOURCE_LABEL), gpm: true },
    { key: 'authority', label: 'Stelle', kind: 'text', help: 'Behörde, Prüfstelle, Vertragspartner' },
    { key: 'duty', label: 'Anforderung', kind: 'long', gpm: true },
    { key: 'proof', label: 'Nachweis', kind: 'text', help: 'Womit die Einhaltung belegt wird' },
    { key: 'due', label: 'Frist', kind: 'date' },
    { key: 'owner', label: 'Verantwortlich', kind: 'person' },
    { key: 'state', label: 'Stand', kind: 'choice', options: opts(RULE_STATES, RULE_STATE_LABEL) },
  ],
  // ---------------------------------------------------------------- F-234 (V137): AP-Statusbericht, Persönliche Kompetenzen, Anlagen
  wpReports: [
    { key: 'task', label: 'Arbeitspaket', kind: 'text', readonly: true },
    { key: 'date', label: 'Stichtag', kind: 'date', gpm: true },
    { key: 'from', label: 'Berichtszeitraum von', kind: 'date' },
    { key: 'to', label: 'bis', kind: 'date' },
    { key: 'light', label: 'Status (Ampel)', kind: 'choice', options: opts(REPORT_LIGHTS, REPORT_LIGHT_LABEL), gpm: true },
    { key: 'progress', label: 'Ist-Fortschrittsgrad (%)', kind: 'pct', gpm: true, help: 'Beim Anlegen nach der Fortschrittsmessung des Arbeitspakets gerechnet' },
    { key: 'planStart', label: 'Plan-Start', kind: 'date', readonly: true, help: 'aus dem Basisplan (sonst heutiger Plan)' },
    { key: 'planEnd', label: 'Plan-Ende', kind: 'date', readonly: true, help: 'aus dem Basisplan (sonst heutiger Plan)' },
    { key: 'sollStart', label: 'Soll-Start', kind: 'date', readonly: true, help: 'heutiger Plan aus dem Gantt am Stichtag' },
    { key: 'sollEnd', label: 'Soll-Ende', kind: 'date', readonly: true, help: 'heutiger Plan aus dem Gantt am Stichtag' },
    { key: 'actStart', label: 'Ist-Start', kind: 'date' },
    { key: 'actEnd', label: 'Ist-Ende', kind: 'date' },
    { key: 'planHours', label: 'Aufwand Plan (Ph)', kind: 'number', readonly: true },
    { key: 'sollHours', label: 'Aufwand Soll (Ph)', kind: 'number', readonly: true },
    { key: 'actHours', label: 'Aufwand Ist (Ph)', kind: 'number', readonly: true },
    { key: 'restHours', label: 'Aufwand Rest (Ph)', kind: 'number', readonly: true, help: 'Soll − Ist' },
    { key: 'planCost', label: 'Kosten Plan (€)', kind: 'money', readonly: true },
    { key: 'sollCost', label: 'Kosten Soll (€)', kind: 'money', readonly: true },
    { key: 'actCost', label: 'Kosten Ist (€)', kind: 'money', readonly: true },
    { key: 'restCost', label: 'Kosten Rest (€)', kind: 'money', readonly: true, help: 'Soll − Ist' },
    { key: 'done', label: 'Aktuelle Aktivitäten', kind: 'long', gpm: true },
    { key: 'measures', label: 'Notwendige Steuerungsmaßnahmen', kind: 'long', gpm: true },
    { key: 'place', label: 'Ort', kind: 'text', help: 'Ort der Unterschrift, z. B. Hamburg' },
  ],
  teamRoles: [
    { key: 'person', label: 'Teammitglied', kind: 'person', gpm: true },
    { key: 'date', label: 'Datum der Bestimmung', kind: 'date' },
    ...BELBIN.map((k): FieldSpec => ({ key: k, label: BELBIN_LABEL[k], kind: 'number', help: `${BELBIN_HELP[k]} – Punkte aus dem Belbin-Test` })),
    { key: 'text', label: 'Reflexion der eigenen Teamrolle', kind: 'long', gpm: true, help: 'ICB4 4.4.1: Was die Rollen für die Arbeit im Projekt bedeuten, welche Schwächen wer ausgleicht' },
  ],
  eisenhower: [
    { key: 'code', label: 'PSP-Code', kind: 'text', readonly: true },
    { key: 'title', label: 'Aufgabe', kind: 'text', help: 'Eintrag der Matrix – eigene Aufgabe oder übernommenes Arbeitspaket (dieselbe Notiz wie im Notes & Docs Desk)' },
    { key: 'important', label: 'wichtig', kind: 'bool', help: 'Wie im Notes & Docs Desk: trägt zu den Zielen bei' },
    { key: 'urgent', label: 'dringend', kind: 'bool', help: 'Wie im Notes & Docs Desk: hat einen nahen Termin' },
    { key: 'quadrant', label: 'Quadrant', kind: 'choice', readonly: true, options: opts(['do', 'plan', 'delegate', 'drop'] as const, EISENHOWER_LABEL) },
  ],
  messages: [
    { key: 'topic', label: 'Anlass', kind: 'text', gpm: true, help: 'Gespräch bzw. Situation, z. B. Meinungsverschiedenheit über eine Anschaffung' },
    { key: 'date', label: 'Datum', kind: 'date' },
    { key: 'sender', label: 'Sender', kind: 'text', gpm: true },
    { key: 'receiver', label: 'Empfänger', kind: 'text', gpm: true },
    { key: 'message', label: 'Nachricht', kind: 'long', gpm: true, help: 'Was gesagt wurde (Mitte des Quadrats)' },
    { key: 'reaction', label: 'Reaktion', kind: 'long', help: 'Was der Empfänger geantwortet hat' },
    { key: 'sFact', label: 'Sachebene – Sender', kind: 'long', help: 'Worüber ich informiere' },
    { key: 'rFact', label: 'Sachebene – Empfänger', kind: 'long' },
    { key: 'sSelf', label: 'Selbstkundgabe – Sender', kind: 'long', help: 'Was ich von mir zeige oder verberge' },
    { key: 'rSelf', label: 'Selbstkundgabe – Empfänger', kind: 'long' },
    { key: 'sRel', label: 'Beziehungsebene – Sender', kind: 'long', help: 'Wie wir zueinander stehen' },
    { key: 'rRel', label: 'Beziehungsebene – Empfänger', kind: 'long' },
    { key: 'sAppeal', label: 'Appellseite – Sender', kind: 'long', help: 'Wozu ich dich veranlassen will' },
    { key: 'rAppeal', label: 'Appellseite – Empfänger', kind: 'long' },
    { key: 'result', label: 'Folge und Lösung', kind: 'long', gpm: true, help: 'Wie das Gespräch gelöst wurde und was es für das Projekt bedeutete' },
  ],
  moderations: [
    { key: 'occasion', label: 'Anlass', kind: 'text', gpm: true, help: 'z. B. Kick-off, Workshop, Abstimmung' },
    { key: 'date', label: 'Datum', kind: 'date' },
    { key: 'technique', label: 'Moderationstechnik', kind: 'text', gpm: true, help: 'z. B. Brainstorming, Brainwriting, Kartenabfrage, Metaplan, Mindmap, Kanban-Board' },
    { key: 'participants', label: 'Teilnehmende', kind: 'text' },
    { key: 'goal', label: 'Ziel', kind: 'long' },
    { key: 'result', label: 'Ergebnis', kind: 'long', gpm: true },
  ],
  actions: [
    { key: 'code', label: 'Nr.', kind: 'text' },
    { key: 'title', label: 'Maßnahme', kind: 'text', gpm: true },
    { key: 'activity', label: 'Tätigkeit', kind: 'long' },
    { key: 'owner', label: 'Verantwortlich', kind: 'person', gpm: true },
    { key: 'assign', label: 'Zuordnung', kind: 'text', help: 'Arbeitspaket, Besprechung oder Thema' },
    { key: 'due', label: 'Termin', kind: 'date', gpm: true },
    { key: 'state', label: 'Stand', kind: 'choice', options: opts(ACTION_STATES, ACTION_STATE_LABEL) },
    { key: 'note', label: 'Bemerkung', kind: 'long' },
  ],
  // F-243 (V177): Abkürzungsverzeichnis/Glossar wie 18.1 im Report – Kürzel · Bedeutung
  abbrevs: [
    { key: 'code', label: 'Abkürzung', kind: 'text', gpm: true, help: 'So, wie sie im Text steht, z. B. AP oder QMB' },
    { key: 'meaning', label: 'Bedeutung', kind: 'text', gpm: true, help: 'Ausgeschrieben, z. B. Arbeitspaket; zwei Bedeutungen mit ; trennen' },
  ],
  annexes: [
    { key: 'code', label: 'Nr.', kind: 'text' },
    { key: 'title', label: 'Anlage', kind: 'text', gpm: true },
    { key: 'form', label: 'Kapitel als Anlage', kind: 'choice', options: [], help: 'Ein Kapitel dieser Vorlage, das im Bericht als Anlage eingereiht wird (z. B. Zentraltabelle der Kosten)' },
    { key: 'place', label: 'Datei bzw. Link', kind: 'text', help: 'Ablageort, Dateiname oder Adresse' },
    { key: 'text', label: 'Beschreibung', kind: 'long' },
  ],
  // F-253 Schritt 3 (V227): Textkapitel – ein Text je Blatt (gespeichert unter der Blatt-Id)
  texts: [{ key: 'text', label: 'Text', kind: 'long', help: 'Freier Text dieses Kapitels – die Gedankenstütze darüber nennt, worauf es ankommt' }],
  close: [
    { key: 'date', label: 'Abschlussdatum', kind: 'date', gpm: true },
    { key: 'result', label: 'Ergebnis', kind: 'long', gpm: true, help: 'Was erreicht und übergeben wurde' },
    { key: 'goals', label: 'Zielerreichung', kind: 'long', gpm: true, help: 'Je Ziel: erreicht, teilweise, nicht – mit Begründung' },
    { key: 'acceptedBy', label: 'Abnahme durch', kind: 'text', gpm: true },
    { key: 'acceptedOn', label: 'Abnahme am', kind: 'date', gpm: true },
    { key: 'handover', label: 'Übergabe in die Linie', kind: 'long', help: 'Wer betreibt das Ergebnis künftig, was wurde übergeben' },
    { key: 'open', label: 'Offene Punkte', kind: 'long', help: 'Restarbeiten mit Verantwortlichen' },
    { key: 'team', label: 'Auflösung des Teams', kind: 'long', help: 'Rückführung der Mitarbeitenden, Würdigung' },
    { key: 'archived', label: 'Dokumentation archiviert', kind: 'bool' },
    { key: 'thanks', label: 'Abschlussveranstaltung', kind: 'long' },
  ],
  lessons: [
    { key: 'topic', label: 'Thema', kind: 'text', gpm: true },
    { key: 'kind', label: 'Art', kind: 'choice', options: opts(LESSON_KINDS, LESSON_KIND_LABEL), gpm: true },
    { key: 'phase', label: 'Phase', kind: 'phase' },
    { key: 'what', label: 'Was ist passiert', kind: 'long', gpm: true },
    { key: 'cause', label: 'Ursache', kind: 'long' },
    { key: 'advice', label: 'Empfehlung für künftige Projekte', kind: 'long', gpm: true },
    { key: 'owner', label: 'Eingebracht von', kind: 'person' },
    { key: 'shared', label: 'weitergegeben', kind: 'bool', help: 'In die Wissensdatenbank bzw. an andere Projekte gegeben' },
  ],
  // S9 (V214, Doc V211): Sprint-Bericht und Retrospektive – eine Zeile je laufendem bzw. abgeschlossenem Sprint
  sprints: [
    { key: 'name', label: 'Sprint', kind: 'text', gpm: true },
    { key: 'goal', label: 'Sprint-Ziel', kind: 'long', gpm: true, help: 'Was der Sprint erreichen soll (Sprint Planning)' },
    { key: 'start', label: 'Beginn', kind: 'date', gpm: true },
    { key: 'end', label: 'Ende', kind: 'date', gpm: true },
    { key: 'state', label: 'Stand', kind: 'choice', readonly: true, options: [{ v: 'active', label: 'läuft' }, { v: 'closed', label: 'abgeschlossen' }, { v: 'planned', label: 'geplant' }] },
    { key: 'committed', label: 'Zusage (Story Points)', kind: 'number', readonly: true, help: 'Summe der Story Points beim Start des Sprints' },
    { key: 'done', label: 'Erledigt (Story Points)', kind: 'number', readonly: true, help: 'Beim Abschluss erledigte Story Points; im laufenden Sprint bis heute' },
    { key: 'stories', label: 'Stories erledigt', kind: 'text', readonly: true },
    { key: 'carried', label: 'Weitergegeben (Stories)', kind: 'number', readonly: true, help: 'Offene Stories, die beim Abschluss in den nächsten Sprint oder ins Backlog gingen' },
    { key: 'review', label: 'Ergebnis des Sprint Reviews', kind: 'long', gpm: true, help: 'Was gezeigt wurde, Rückmeldungen der Stakeholder, Änderungen am Product Backlog' },
    { key: 'good', label: 'Was lief gut', kind: 'long', gpm: true },
    { key: 'improve', label: 'Was verbessern', kind: 'long', gpm: true },
    { key: 'actions', label: 'Maßnahmen', kind: 'long', gpm: true, help: 'Konkrete Verbesserungen für den nächsten Sprint, eine Zeile je Maßnahme' },
  ],
  // V268 (F-253 Schritt 5, Doc V225 R7): Tabelle „Verrechnungssatz“ – gerechnet aus den Ressourcen (eine Zeile je Gruppe und Satz)
  rates: [
    { key: 'group', label: 'Ressourcengruppe', kind: 'text', readonly: true, help: 'Aus „Ressourcen“: Ressourcengruppe, sonst Firma/Funktion, sonst der Name' },
    { key: 'members', label: 'Ressourcen', kind: 'text', readonly: true },
    { key: 'rate', label: 'Stundensatz (€)', kind: 'money', readonly: true },
    { key: 'surcharge', label: 'Zuschläge (%)', kind: 'number', readonly: true },
    { key: 'bill', label: 'Verrechnungssatz (€)', kind: 'money', readonly: true, help: 'Stundensatz × (1 + Zuschläge) – damit rechnen die Kosten der Einsätze' },
  ],
  costs: [
    { key: 'month', label: 'Monat', kind: 'text', readonly: true },
    { key: 'cost', label: 'Plan-Kosten (€)', kind: 'money', readonly: true },
    { key: 'costSum', label: 'Summe (€)', kind: 'money', readonly: true },
    { key: 'hours', label: 'Aufwand (Ph)', kind: 'number', readonly: true },
    { key: 'hoursSum', label: 'Summe (Ph)', kind: 'number', readonly: true },
  ],
};
/** V115: Zahl deutsch – Euro ganz oder mit genau zwei Nachkommastellen, `digits` fest (SPI/CPI), sonst wie eingegeben.
 * V238 (NF-04): `loc` für die Anzeige in der gewählten Sprache; der ICB4-Bericht ruft ohne `loc` auf und bleibt deutsch. */
export const fmtNumber = (v: number, kind: FieldKind, digits?: number, loc = 'de-DE'): string => {
  if (digits !== undefined) return v.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (kind === 'money') return v.toLocaleString(loc, { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
  return loc === 'de-DE' ? String(v).replace('.', ',') : String(v);
};
/** Stichtag für Earned Value: heute. */
export const evDay = (): string => new Date().toISOString().slice(0, 10);
export const fieldSpec = (src: FormSource, key: string): FieldSpec | undefined => FIELDS[src].find((f) => f.key === key);
/** V240 (NF-04 4b): Feld mit Beschriftung, Hilfe und Auswahl in der Sprache der Oberfläche (nicht für den Bericht). */
export const shownField = (src: FormSource, key: string): FieldSpec | undefined => {
  const f = fieldSpec(src, key);
  const w = FORM_WORDS.tr;
  return f && { ...f, label: w(f.label), ...(f.help ? { help: w(f.help) } : {}), ...(f.options ? { options: f.options.map((o) => ({ ...o, label: w(o.label) })) } : {}) };
};
/** V240 (NF-04 4b): Formular- oder Vorlagenname in der Sprache der Oberfläche (eigene Namen bleiben). */
export const shownName = (name: string): string => FORM_WORDS.tr(name);

// ---------------------------------------------------------------- Vorlage „GPM Level D“

/** V269 (Doc V225 R9): Felder aus den Maßnahmen eines Risikos (präventiv/korrektiv) */
const RISK_MEASURE: Record<string, { kind: 'prev' | 'corr'; f: 'text' | 'cost' | 'ok' | 'ewAfter' }> = {
  prevText: { kind: 'prev', f: 'text' }, prevCost: { kind: 'prev', f: 'cost' }, prevOk: { kind: 'prev', f: 'ok' }, ewAfter: { kind: 'prev', f: 'ewAfter' },
  corrText: { kind: 'corr', f: 'text' }, corrCost: { kind: 'corr', f: 'cost' }, corrOk: { kind: 'corr', f: 'ok' },
};
const RISK_MEASURE_KEYS = Object.keys(RISK_MEASURE);
const cols = (src: FormSource, keys?: string[]): FormColumn[] => (keys ?? FIELDS[src].map((f) => f.key)).map((key) => ({ key }));
/** A459 (F-232, Doc A459 Weg C, Enrico 22.12. 09:08): zusammengehörige Angaben untereinander in einer Zelle – 7 statt 12 und
 *  9 statt 16 Spalten, damit beide Tabellen bei 1440 px aufs Blatt passen. */
type Fold = Record<string, Omit<FormColumn, 'key'>>;
const foldCols = (src: FormSource, fold: Fold): FormColumn[] => cols(src).map((c) => ({ ...c, ...fold[c.key] }));
const STAKE_FOLD: Fold = {
  code: { joinLabel: 'Code/Stakeholder', join: [{ key: 'name' }, { key: 'person', prefix: 'Person:' }] },
  side: { joinLabel: 'Umfeld', join: [{ key: 'area' }] },
  interests: { join: [{ key: 'fears', prefix: 'Befürchtungen:' }] },
  conflict: { label: 'Konflikt (1–3)' },
  strategy: { joinLabel: 'Strategie und Maßnahmen', join: [{ key: 'measures' }] },
};
const RISK_FOLD: Fold = {
  code: { joinLabel: 'Code/Bezeichnung', join: [{ key: 'title' }, { key: 'chance', prefix: 'Chance:' }] },
  cause: { joinLabel: 'Ursache/Ereignis', join: [{ key: 'event', prefix: 'Ereignis:' }] },
  value: { join: [{ key: 'valueAfter', prefix: 'nach:' }] },
  p: { joinLabel: 'Stufe W/A', lead: 'W:', join: [{ key: 'i', prefix: 'A:' }] },
  strategy: { joinLabel: 'Strategie und Maßnahmen', join: [{ key: 'measure' }] },
  owner: { joinLabel: 'Risikoeigner/Zustand', join: [{ key: 'state' }] },
};
export const GPM_D_ID = 'gpm-d';
/** V204: Felder des Deckblatts (stehen im Steckbrief-Speicher, aber nicht im Formular 2.1). */
export const COVER_KEYS = ['name', 'coverSub', 'coverPic', 'author', 'basis', 'submitted'];
const CHARTER_KEYS = FIELDS.charter.map((f) => f.key).filter((k) => k === 'name' || !COVER_KEYS.includes(k));
const FIGURES: NonNullable<FormDef['figure']>[] = ['goalTree', 'org', 'phasePlan', 'psp', 'gantt', 'load', 'wpReport', 'statusReport', 'belbin', 'eisenhower', 'square', 'sprintReport', 'retro'];
/** G3: nach GPM-Leitfaden Z01D Rev. 09, Kapitel wie im Report; dazu ICB4-Ergänzungen der Stufe 1 (G11). */
export const GPM_D: FormTemplate = {
  id: GPM_D_ID,
  name: 'GPM Level D',
  forms: [
    // V204: Deckblatt wie Seite 1 im Report (Logo, Titel, Untertitel, Titelbild, Verfasser, Grundlage, Vorgelegt am)
    { id: 'cover', chapter: '0', name: 'Deckblatt', source: 'charter', layout: 'fields', columns: cols('charter', COVER_KEYS), stage: 1 },
    { id: 'charter', chapter: '2.1', name: 'Projektsteckbrief', source: 'charter', layout: 'fields', columns: cols('charter', CHARTER_KEYS), stage: 1, icb: '4.5.1 · 4.3.1' },
    { id: 'goals', chapter: '2.2', name: 'Projektziele', source: 'goals', layout: 'table', columns: cols('goals'), filter: 'perf,social', stage: 1, icb: '4.5.2' },
    { id: 'nongoals', chapter: '2.2', name: 'Nicht-Ziele', source: 'goals', layout: 'table', columns: cols('goals', ['code', 'text', 'consequence']), filter: 'non', stage: 1, icb: '4.5.2 · 4.5.3' },
    // F-234 (V135): Grafiken aus den vorhandenen Daten als eigene Kapitel-Blätter wie im Report (nur zum Lesen, Daten in den Formularen daneben)
    { id: 'goalTree', chapter: '2.2', name: 'Zielhierarchie', source: 'goals', layout: 'figure', figure: 'goalTree', columns: [], stage: 1, icb: '4.5.2' },
    { id: 'conflicts', chapter: '2.3', name: 'Zielkonflikte', source: 'conflicts', layout: 'table', columns: cols('conflicts'), stage: 1, icb: '4.5.2' },
    { id: 'rules', chapter: '2.4', name: 'Auflagen', source: 'rules', layout: 'table', columns: cols('rules'), stage: 2, icb: '4.3.3' },
    { id: 'accept', chapter: '3.1', name: 'Abnahmekriterien', source: 'accept', layout: 'table', columns: cols('accept'), stage: 2, icb: '4.5.3 · 4.5.6' },
    { id: 'stakeholders', chapter: '4', name: 'Stakeholderanalyse', source: 'stakeholders', layout: 'table', columns: foldCols('stakeholders', STAKE_FOLD), fold: true, stage: 1, icb: '4.5.12 · 4.3.4' },
    { id: 'envPortfolio', chapter: '4', name: 'Umfeld-Portfolio', source: 'stakeholders', layout: 'portfolio', columns: cols('stakeholders', ['code', 'name', 'side', 'area']), filter: 'env', stage: 2, icb: '4.5.12' },
    { id: 'shPortfolio', chapter: '4', name: 'Stakeholder-Portfolio', source: 'stakeholders', layout: 'portfolio', columns: cols('stakeholders', ['code', 'name', 'side', 'attitude', 'power', 'conflict']), filter: 'sh', stage: 2, icb: '4.5.12 · 4.3.4' },
    { id: 'risks', chapter: '5', name: 'Chancen und Risiken', source: 'risks', layout: 'table', columns: foldCols('risks', RISK_FOLD), fold: true, stage: 1, icb: '4.5.11', hide: [...RISK_MEASURE_KEYS] },
    { id: 'org', chapter: '6.1', name: 'Projektorganisation (Organigramm)', source: 'roles', layout: 'figure', figure: 'org', columns: [], stage: 1, icb: '4.5.5 · 4.3.2' },
    { id: 'roles', chapter: '6.2', name: 'Projektorganisation (AKV)', source: 'roles', layout: 'table', columns: cols('roles'), stage: 1, icb: '4.5.5 · 4.3.2', hide: ['code'] },
    { id: 'comms', chapter: '6.3', name: 'Kommunikationsplan (DKI-Matrix)', source: 'comms', layout: 'table', columns: cols('comms'), stage: 2, icb: '4.5.5 · 4.5.12' },
    { id: 'docs', chapter: '6.4', name: 'Dokumentation', source: 'docs', layout: 'table', columns: cols('docs'), stage: 2, icb: '4.5.5' },
    { id: 'phasePlan', chapter: '7', name: 'Phasenplan (Grafik)', source: 'phases', layout: 'figure', figure: 'phasePlan', columns: [], stage: 1, icb: '4.5.4' },
    { id: 'phases', chapter: '7', name: 'Phasenplan', source: 'phases', layout: 'table', columns: cols('phases'), stage: 1, icb: '4.5.4', hide: ['months'] },
    { id: 'milestones', chapter: '7', name: 'Meilensteine', source: 'milestones', layout: 'table', columns: cols('milestones'), stage: 1, icb: '4.5.4', hide: ['weeks'] },
    { id: 'mta', chapter: '7', name: 'Meilenstein-Trendanalyse', source: 'mta', layout: 'chart', columns: cols('mta'), stage: 2, icb: '4.5.4 · 4.5.10' },
    { id: 'pspChart', chapter: '8', name: 'Projektstrukturplan (PSP)', source: 'tasks', layout: 'figure', figure: 'psp', columns: [], stage: 1, icb: '4.5.3' },
    { id: 'tasks', chapter: '8', name: 'Arbeitspakete', source: 'tasks', layout: 'table', columns: cols('tasks', ['code', 'title', 'phase', 'assignee', 'hours', 'cost', 'results']), stage: 1, icb: '4.5.3 · 4.5.4' },
    { id: 'wp', chapter: '8.3', name: 'Arbeitspaketbeschreibung', source: 'wp', layout: 'record', columns: cols('wp'), stage: 2, icb: '4.5.3 · 4.5.10' },
    { id: 'ganttChart', chapter: '9', name: 'Balkenplan mit kritischem Pfad', source: 'tasks', layout: 'figure', figure: 'gantt', columns: [], stage: 1, icb: '4.5.4' },
    { id: 'checks', chapter: '9', name: 'Prüfung am Lieferobjekt', source: 'checks', layout: 'table', columns: cols('checks'), stage: 2, icb: '4.5.6' },
    { id: 'persons', chapter: '10', name: 'Ressourcen', source: 'persons', layout: 'table', columns: cols('persons'), stage: 1, icb: '4.5.8' },
    { id: 'uses', chapter: '10', name: 'Einsatz je Arbeitspaket', source: 'uses', layout: 'table', columns: cols('uses'), stage: 1, icb: '4.5.8 · 4.5.7' },
    { id: 'load', chapter: '10', name: 'Auslastungsdiagramm', source: 'persons', layout: 'figure', figure: 'load', columns: [], stage: 2, icb: '4.5.8' },
    { id: 'costs', chapter: '11', name: 'Kostenganglinie', source: 'costs', layout: 'chart', columns: cols('costs'), stage: 2, icb: '4.5.7' },
    { id: 'ev', chapter: '11', name: 'Earned Value (Fertigstellungswert)', source: 'ev', layout: 'table', columns: cols('ev'), stage: 2, icb: '4.5.7' },
    { id: 'procure', chapter: '11', name: 'Beschaffung', source: 'procure', layout: 'table', columns: cols('procure'), stage: 1, icb: '4.5.9' },
    // V144: Statusbericht als Blatt im Aussehen von Abb. 15 – Blatt oben, Felder darunter
    { id: 'reports', chapter: '12', name: 'Statusbericht', source: 'reports', layout: 'record', figure: 'statusReport', columns: cols('reports'), stage: 2, icb: '4.5.10' },
    // F-234 (V137, D5): AP-Statusbericht wie Abb. 15 – Blatt oben, Felder darunter
    { id: 'wpReports', chapter: '12.1', name: 'AP-Statusbericht', source: 'wpReports', layout: 'record', figure: 'wpReport', columns: cols('wpReports'), stage: 2, icb: '4.5.10' },
    // S9 (V214, Doc V211): bei agilem/hybridem Vorgehen nach den Statusberichten – Blatt oben, Felder darunter
    { id: 'sprintReport', chapter: '12.2', name: 'Sprint-Bericht', source: 'sprints', layout: 'record', figure: 'sprintReport', columns: cols('sprints', ['name', 'goal', 'start', 'end', 'state', 'committed', 'done', 'stories', 'carried', 'review']), stage: 2, icb: '4.5.10 · 4.5.4' },
    { id: 'retro', chapter: '12.3', name: 'Sprint-Retrospektive', source: 'sprints', layout: 'record', figure: 'retro', columns: cols('sprints', ['name', 'good', 'improve', 'actions']), stage: 2, icb: '4.5.10 · 4.4.8' },
    { id: 'changes', chapter: '13', name: 'Veränderung', source: 'changes', layout: 'table', columns: cols('changes'), stage: 2, icb: '4.5.13' },
    { id: 'close', chapter: '14', name: 'Projektabschluss', source: 'close', layout: 'fields', columns: cols('close'), stage: 2, icb: '4.5.10' },
    { id: 'lessons', chapter: '14', name: 'Lessons Learned', source: 'lessons', layout: 'table', columns: cols('lessons'), stage: 2, icb: '4.5.10' },
    // F-234 (V137, D6): Kapitelgruppe „Persönliche Kompetenzen“ (ICB4 4.4) wie Kap. 13–15 im Report, D7: Anlagen
    { id: 'teamRoles', chapter: '15.1', name: 'Teamrollen nach Belbin', source: 'teamRoles', layout: 'record', figure: 'belbin', columns: cols('teamRoles'), stage: 2, icb: '4.4.1' },
    { id: 'eisenhower', chapter: '15.2', name: 'Darstellung von Projektaufgaben in einer Eisenhower-Matrix', source: 'eisenhower', layout: 'table', figure: 'eisenhower', columns: cols('eisenhower'), stage: 2, icb: '4.4.1', caption: 'Eisenhower-Matrix' },
    { id: 'messages', chapter: '15.3', name: 'Nachrichtenquadrat', source: 'messages', layout: 'record', figure: 'square', columns: cols('messages'), stage: 2, icb: '4.4.3' },
    { id: 'moderations', chapter: '15.4', name: 'Moderationstechniken', source: 'moderations', layout: 'table', columns: cols('moderations'), stage: 2, icb: '4.4.8' },
    { id: 'actions', chapter: '15.5', name: 'Maßnahmenplan', source: 'actions', layout: 'table', columns: cols('actions'), stage: 2, icb: '4.4.8 · 4.5.10' },
    { id: 'annexes', chapter: '16', name: 'Anlagen', source: 'annexes', layout: 'table', columns: cols('annexes'), stage: 2 },
    // F-243 (V177): Anhang wie im Report – steht im Bericht nach allen Anlagen
    { id: 'abbrevs', chapter: '17.1', name: 'Abkürzungsverzeichnis/Glossar (alphabetische Reihenfolge)', source: 'abbrevs', layout: 'table', columns: cols('abbrevs'), stage: 1 },
  ],
};

// ---------------------------------------------------------------- F-253 Schritt 3 (V227): mitgelieferte Vorlagen

export const ICB4_ID = 'icb4';
export const REPORT_2020_ID = 'gpm-d-2020';
/** Vorlagen, die E-Sources mitliefert – nicht änderbar, nur „Kopie anlegen und anpassen“. */
/** F-253 Schritt 4 C (V229, Doc V225 R6 C): mitgelieferte Methoden-Vorlagen – nur Struktur und eigene Worte */
export const METHOD_IDS = { scrum: 'm-scrum', kanban: 'm-kanban', hybrid: 'm-hybrid', phases: 'm-phasen' } as const;
export const BUILT_IN_IDS: readonly string[] = [GPM_D_ID, ICB4_ID, REPORT_2020_ID, ...Object.values(METHOD_IDS)];
const sheet = (id: string): FormDef => {
  const f = GPM_D.forms.find((x) => x.id === id);
  if (!f) throw new Error(`Blatt ${id} fehlt in GPM_D`);
  return f;
};
/** Textkapitel für ein ICB-Element ohne eigenes Blatt – Gedankenstütze in eigenen Worten (keine Texte der ICB). */
const textSheet = (code: string, sub: string, guide: string[]): FormDef => ({
  id: `icb-${code.replace(/\./g, '-')}`, chapter: code, name: sub, source: 'texts', layout: 'fields', columns: [{ key: 'text' }], stage: 2, icb: code, guide,
});
/** Blatt mit Kapitel = ICB-Element und dem Elementnamen als Untertitel */
const at = (id: string, code: string, sub: string): FormDef => ({ ...sheet(id), chapter: code, sub, icb: code });
/** ICB 4.0 der GPM (Doc V225 R1): gegliedert nach den 28 Kompetenzelementen – Kontext 4.3, persönlich-sozial 4.4, Praxis 4.5.
 *  Elemente mit Blatt tragen die Blätter (Zuordnung über ihren ICB-Bezug, Tabelle Doc V225), die übrigen sind Textkapitel. */
export const ICB4: FormTemplate = {
  id: ICB4_ID,
  name: 'ICB 4.0 – Projektmanagement',
  forms: [
    sheet('cover'),
    textSheet('4.3.1', 'Strategie', ['Wie hängt das Projekt mit Vision, Mission und Strategie der Organisation zusammen?', 'Welcher Nutzen wird erwartet, und woran misst man ihn?', 'Wie wird der Beitrag zur Strategie während des Projekts überprüft?']),
    textSheet('4.3.2', 'Governance, Strukturen und Prozesse', ['In welche Organisation, welches Programm oder Portfolio ist das Projekt eingebettet?', 'Welche Entscheidungswege, Gremien und Freigaben gelten?', 'Welche Unterstützungsfunktionen (z. B. PMO, Einkauf, IT) werden genutzt?']),
    at('rules', '4.3.3', 'Compliance, Standards und Regularien'),
    textSheet('4.3.4', 'Macht und Interessen', ['Wer hat formell und informell Einfluss auf das Projekt?', 'Welche persönlichen und Gruppeninteressen spielen hinein?', 'Wie wird mit Macht und Interessen umgegangen (Bezug Stakeholder 4.5.12)?']),
    textSheet('4.3.5', 'Kultur und Werte', ['Welche Werte und Normen prägen Organisation und Umfeld?', 'Welche kulturellen Unterschiede gibt es im Team oder bei Partnern?', 'Wie berücksichtigt das Projekt sie?']),
    at('teamRoles', '4.4.1', 'Selbstreflexion und Selbstmanagement'),
    at('eisenhower', '4.4.1', 'Selbstreflexion und Selbstmanagement'),
    textSheet('4.4.2', 'Persönliche Integrität und Verlässlichkeit', ['Welche eigenen Werte leiten Entscheidungen im Projekt?', 'Wie werden Zusagen eingehalten und Verantwortung übernommen?', 'Wo wurde Konsistenz im Handeln sichtbar?']),
    at('messages', '4.4.3', 'Persönliche Kommunikation'),
    textSheet('4.4.4', 'Beziehungen und Engagement', ['Wie werden Beziehungen und Netzwerke aufgebaut und gepflegt?', 'Wie zeigt sich Empathie und Vertrauen?', 'Wie werden andere für Ziele gewonnen und begeistert?']),
    textSheet('4.4.5', 'Führung', ['Welche Richtung und Orientierung gibt die Projektleitung?', 'Wie werden Führungsstil und Situation aufeinander abgestimmt?', 'Wie werden Entscheidungen getroffen und vertreten?']),
    textSheet('4.4.6', 'Teamarbeit', ['Wie wurde das Team ausgewählt und aufgebaut?', 'Wie fördert das Projekt Zusammenarbeit und Lernen?', 'Wie werden Aufgaben übertragen und Ergebnisse gemeinsam verantwortet?']),
    textSheet('4.4.7', 'Konflikte und Krisen', ['Welche Konflikte oder Krisen sind aufgetreten oder zu erwarten?', 'Wie wurden sie erkannt, bewertet und bearbeitet?', 'Was wurde daraus gelernt?']),
    at('moderations', '4.4.8', 'Vielseitigkeit'),
    at('actions', '4.4.8', 'Vielseitigkeit'),
    at('retro', '4.4.8', 'Vielseitigkeit'),
    textSheet('4.4.9', 'Verhandlungen', ['Welche Verhandlungen waren nötig (z. B. Ressourcen, Verträge, Umfang)?', 'Welche Interessen und Alternativen gab es auf beiden Seiten?', 'Welches Ergebnis wurde erreicht und wie dauerhaft ist es?']),
    textSheet('4.4.10', 'Ergebnisorientierung', ['Wie bleibt der Blick auf den Nutzen und das Ergebnis gerichtet?', 'Wie werden Hindernisse beseitigt und Prioritäten gesetzt?', 'Woran zeigt sich, dass Ergebnisse geliefert wurden?']),
    at('charter', '4.5.1', 'Projektdesign'),
    at('goals', '4.5.2', 'Anforderungen und Ziele'),
    at('nongoals', '4.5.2', 'Anforderungen und Ziele'),
    at('goalTree', '4.5.2', 'Anforderungen und Ziele'),
    at('conflicts', '4.5.2', 'Anforderungen und Ziele'),
    at('pspChart', '4.5.3', 'Leistungsumfang und Lieferobjekte'),
    at('tasks', '4.5.3', 'Leistungsumfang und Lieferobjekte'),
    at('wp', '4.5.3', 'Leistungsumfang und Lieferobjekte'),
    at('phasePlan', '4.5.4', 'Ablauf und Termine'),
    at('phases', '4.5.4', 'Ablauf und Termine'),
    at('milestones', '4.5.4', 'Ablauf und Termine'),
    at('mta', '4.5.4', 'Ablauf und Termine'),
    at('ganttChart', '4.5.4', 'Ablauf und Termine'),
    at('sprintReport', '4.5.4', 'Ablauf und Termine'),
    at('org', '4.5.5', 'Organisation, Information und Dokumentation'),
    at('roles', '4.5.5', 'Organisation, Information und Dokumentation'),
    at('comms', '4.5.5', 'Organisation, Information und Dokumentation'),
    at('docs', '4.5.5', 'Organisation, Information und Dokumentation'),
    at('accept', '4.5.6', 'Qualität'),
    at('checks', '4.5.6', 'Qualität'),
    at('costs', '4.5.7', 'Kosten und Finanzierung'),
    at('ev', '4.5.7', 'Kosten und Finanzierung'),
    at('persons', '4.5.8', 'Ressourcen'),
    at('uses', '4.5.8', 'Ressourcen'),
    at('load', '4.5.8', 'Ressourcen'),
    at('procure', '4.5.9', 'Beschaffung'),
    at('reports', '4.5.10', 'Planung und Steuerung'),
    at('wpReports', '4.5.10', 'Planung und Steuerung'),
    at('close', '4.5.10', 'Planung und Steuerung'),
    at('lessons', '4.5.10', 'Planung und Steuerung'),
    at('risks', '4.5.11', 'Chancen und Risiken'),
    at('stakeholders', '4.5.12', 'Stakeholder'),
    at('envPortfolio', '4.5.12', 'Stakeholder'),
    at('shPortfolio', '4.5.12', 'Stakeholder'),
    at('changes', '4.5.13', 'Change und Transformation'),
    { ...sheet('annexes'), chapter: '5' },
    { ...sheet('abbrevs'), chapter: '6.1' },
  ],
};
/** Dein Report 2020 nach Z01D Rev. 09 (Doc V225 R2, Befund 1): Nummern wie im Report, unsere Ergänzungen als Unterkapitel
 *  (9.3 Prüfung am Lieferobjekt, 12.5 Veränderung, 12.6 Abschluss, 12.7 Lessons Learned, 15.2 Maßnahmenplan). */
const R2020: Record<string, { chapter: string; depth?: 1; name?: string; filter?: string }> = {
  ganttChart: { chapter: '9.2', depth: 1 }, checks: { chapter: '9.3', depth: 1 },
  wpReports: { chapter: '12.1', depth: 1 }, sprintReport: { chapter: '12.2', depth: 1 }, retro: { chapter: '12.3', depth: 1 }, reports: { chapter: '12.4', depth: 1 },
  changes: { chapter: '12.5', depth: 1 }, close: { chapter: '12.6', depth: 1 }, lessons: { chapter: '12.7', depth: 1 },
  teamRoles: { chapter: '13.1', depth: 1 }, eisenhower: { chapter: '13.2', depth: 1 }, messages: { chapter: '14.1', depth: 1 },
  ev: { chapter: '11.2', depth: 1 }, procure: { chapter: '11.3', depth: 1 },
  risks: { chapter: '5.1', depth: 1 },
  moderations: { chapter: '15.1', depth: 1 }, actions: { chapter: '15.2', depth: 1 }, annexes: { chapter: '17' }, abbrevs: { chapter: '18.1', depth: 1 },
};
/** V268 (F-253 Schritt 5, Doc V225 R8, Befund 3): Spalten wie im Report – Reihenfolge, Beschriftung, Rest ab Werk ausgeblendet
 *  (gespeichert bleibt alles, über „Felder“ zuschaltbar). */
/** V269 (R8-Reste): `more` = weitere Angaben je Spalte (Wort statt Haken, zweites Feld in der Zelle), `band` = Zwischenzeilen. */
const R2020_COLS: Record<string, { keys: string[]; labels?: Record<string, string>; more?: Record<string, Pick<FormColumn, 'words' | 'join' | 'lead' | 'scale'>>; hide: string[]; band?: true; sum?: string[] }> = {
  goals: { keys: ['code', 'text', 'measure', 'level', 'owner', 'consequence'], labels: { measure: 'Operationalisierung/Abnahmekriterien', level: 'Kategorie' }, hide: ['kind', 'parent'], band: true },
  accept: { keys: ['task', 'text', 'due', 'by', 'acceptor', 'ok'], labels: { task: 'Leistung', text: 'Kriterium', by: 'Verantwortlich für Leistungserbringung', acceptor: 'Abnahme', ok: 'Status' }, more: { ok: { words: ['offen', 'abgenommen'] } }, hide: ['doc'] },
  // V269 (Doc V225 R9): zusammengefasste Zellen wie Tabelle 4 im Report, Bewertungen als Wort
  stakeholders: {
    keys: ['code', 'interests', 'strategy', 'attitude', 'conflict', 'power'],
    labels: { code: 'Code/Stakeholder', interests: 'Interessen, Erwartungen/Befürchtungen', strategy: 'Strategie und Maßnahmen', attitude: 'Einstellung', conflict: 'Konfliktpotenzial', power: 'Macht/Einfluss' },
    more: {
      code: { join: [{ key: 'name' }] },
      interests: { join: [{ key: 'fears', prefix: 'Befürchtungen:' }] },
      strategy: { join: [{ key: 'measures' }] },
      attitude: { scale: { from: -2, words: ['sehr negativ', 'negativ', 'neutral', 'positiv', 'sehr positiv'] } },
      conflict: { scale: { from: 1, words: ['gering', 'mittel', 'hoch'] } },
      power: { scale: { from: 1, words: ['gering', 'mittel', 'hoch'] } },
    },
    hide: ['name', 'fears', 'measures', 'person', 'side', 'area'],
  },
  // V269 (Doc V225 R9): 5.1 Risikotabelle 1 – Code mit Risikoart und EW, Ursache, Auswirkung mit Tragweite, Maßnahmen
  risks: {
    keys: ['code', 'cause', 'effect', 'prevText'],
    labels: { code: 'Code/Risikoart', effect: 'Auswirkung', prevText: 'Strategien und Maßnahmen' },
    more: {
      code: { join: [{ key: 'title' }, { key: 'ew', prefix: 'EW' }] },
      effect: { join: [{ key: 'impact', prefix: 'geschätzte Tragweite' }] },
      prevText: { lead: 'präventiv:', join: [{ key: 'corrText', prefix: 'korrektiv:' }] },
    },
    hide: ['chance', 'title', 'event', 'ew', 'impact', 'value', 'p', 'i', 'strategy', 'measure', 'valueAfter', 'owner', 'state', 'prevCost', 'prevOk', 'ewAfter', 'corrText', 'corrCost', 'corrOk'],
  },
  // 5.2 Risikotabelle 2 – Bewertung vor/nach Maßnahme, Kosten und Entscheidung, Summen
  risks2: {
    keys: ['code', 'title', 'ew', 'impact', 'value', 'strategy', 'prevCost', 'prevOk', 'corrCost', 'owner'],
    labels: { title: 'Risikoart', impact: 'TW (€)', value: 'RW (€)', strategy: 'Maßnahme', prevCost: 'Kosten der Präventivmaßnahme (€)', prevOk: 'Entscheidung', corrCost: 'Kosten der Korrektivmaßnahme (€)', owner: 'Verantwortlich' },
    more: {
      ew: { join: [{ key: 'ewAfter', prefix: 'nach:' }] },
      value: { join: [{ key: 'valueAfter', prefix: 'nach:' }] },
      strategy: { lead: 'präventiv:' },
      prevOk: { words: ['nein', 'ja'], lead: 'präventiv:', join: [{ key: 'corrOk', prefix: 'korrektiv:', words: ['nein', 'ja'] }] },
    },
    hide: ['chance', 'cause', 'event', 'effect', 'p', 'i', 'measure', 'state', 'prevText', 'corrText', 'ewAfter', 'valueAfter', 'corrOk'],
    sum: ['value', 'valueAfter', 'prevCost', 'corrCost'],
  },
  // 5.3 Chance – Code mit Bezeichnung, Ursache, Nutzen mit Tragweite, EW, Maßnahmen zur Förderung
  chances: {
    keys: ['code', 'cause', 'effect', 'ew', 'prevText', 'owner'],
    labels: { code: 'Code/Chance', effect: 'Nutzen', prevText: 'Maßnahmen zur Förderung', owner: 'Verantwortlich' },
    more: { code: { join: [{ key: 'title' }] }, effect: { join: [{ key: 'impact', prefix: 'geschätzter Nutzen' }] } },
    hide: ['chance', 'title', 'event', 'impact', 'value', 'p', 'i', 'strategy', 'measure', 'valueAfter', 'state', 'prevCost', 'prevOk', 'ewAfter', 'corrText', 'corrCost', 'corrOk'],
  },
  roles: { keys: ['code', 'name', 'tasks', 'powers', 'duty'], labels: { name: 'Rolle' }, hide: ['person', 'parent', 'kind', 'link', 'org'] },
  phases: { keys: ['name', 'focus', 'months', 'share'], labels: { focus: 'Tätigkeitsschwerpunkt', months: 'Dauer (Monat)', share: 'Geschätzter Aufwand (%)' }, more: { focus: { join: [{ key: 'goal', prefix: 'Ziel:' }] } }, hide: ['goal', 'start', 'end', 'release'] },
  milestones: { keys: ['code', 'title', 'results', 'weeks', 'due'], labels: { title: 'Name', due: 'Plan-Termin' }, hide: ['phase'] },
};
const r20Cols = (f: FormDef): FormDef => {
  const c = R2020_COLS[f.id];
  if (!c) return f;
  // A459: Der Report hat seine eigene Zusammenfassung – die der Grundvorlage gilt hier nicht
  const { fold, ...plain } = f;
  const rest = f.columns.filter((x) => !c.keys.includes(x.key)).map((x) => (fold ? { key: x.key } : x));
  return { ...plain, columns: [...c.keys.map((key) => ({ key, ...(c.labels?.[key] ? { label: c.labels[key] } : {}), ...(c.more?.[key] ?? {}) })), ...rest], hide: c.hide, ...(c.band ? { band: true as const } : {}), ...(c.sum ? { sum: c.sum } : {}) };
};
/** V267 (F-253 Schritt 5, Doc V225 R7): Erläuterungen, die im Report als Fließtext am Blatt stehen (6.1, 8.2, 10.1, 11.1). */
const R2020_NOTES: Record<string, FormNote> = {
  org: { pos: 'above', label: 'Begründung der Projektorganisation', guide: ['Warum diese Form der Projektorganisation (z. B. Stab, Matrix, reine Projektorganisation)?', 'Welche Vor- und Nachteile hat sie für dieses Projekt?'] },
  pspChart: { pos: 'below', label: 'Begründung der Gliederungsart des PSP', guide: ['Ist der PSP nach Objekten, Funktionen, Phasen oder gemischt gegliedert?', 'Warum passt diese Gliederung zu Projekt und Lieferobjekten?'] },
  persons: { pos: 'above', label: 'Nennung der benötigten Ressourcen', guide: ['Welches Personal wird gebraucht, mit welcher Qualifikation?', 'Welche Sachmittel (Räume, Geräte, Material) sind nötig?'] },
  rates: { pos: 'above', label: 'Vorgehen der Kostenermittlung', guide: ['Wie wurden die Kosten ermittelt (z. B. aus Aufwand je Arbeitspaket × Verrechnungssatz)?', 'Welche Verrechnungssätze je Ressourcengruppe gelten, mit welchen Zuschlägen?'] },
};
const r20Text = (id: string, chapter: string, name: string, guide: string[], depth?: 1): FormDef => ({
  id, chapter, name, source: 'texts', layout: 'fields', columns: [{ key: 'text' }], stage: 2, guide, ...(depth ? { depth } : {}),
});
const R2020_SUCCESS: FormDef = {
  ...r20Text('r20-1-1', '1.1', 'Projekterfolg aus Sicht des Kunden', [
    'Welchen Nutzen hat der Kunde vom Ergebnis (siehe Steckbrief: Nutzen, Business Case)?',
    'Woran misst der Kunde den Erfolg (Erfolgskriterien), und wie gewichtet er Leistung, Termine und Kosten (Magisches Dreieck)?',
  ], 1),
  // V268: Vorschlag aus dem Steckbrief (eine Stelle, ein Ursprung – übernommen wird nur auf Knopfdruck)
  suggest: ['benefit', 'benefitMeasure', 'success', 'businessCase'],
};
const R2020_DECLARATION: FormDef = {
  ...r20Text('r20-16', '16', 'Eigenständigkeitserklärung', [
    'Erklärung, dass der Report selbst verfasst wurde und alle Quellen und Hilfsmittel angegeben sind.',
    'Ort, Datum und Unterschrift stehen im Block darunter.',
  ]),
  sign: { label: 'Unterschrift Verfasser' },
};
/** 11.1 Tabelle Verrechnungssatz (Report Tabelle 12) – gerechnet aus „Ressourcen“ */
const R2020_RATES: FormDef = { id: 'rates', chapter: '11.1', depth: 1, name: 'Verrechnungssatz', source: 'rates', layout: 'table', columns: cols('rates', ['group', 'rate', 'surcharge', 'bill']), stage: 2, icb: '4.5.7', note: R2020_NOTES.rates };
/** 9.1 Vollständige Vorgangsliste (Report Abb. 12) – dieselben Arbeitspakete wie Kapitel 8, mit Dauer und Terminen */
const R2020_TASKLIST: FormDef = { id: 'taskList', chapter: '9.1', depth: 1, name: 'Vorgangsliste', source: 'tasks', layout: 'table', columns: cols('tasks', ['code', 'title', 'duration', 'notBefore', 'due', 'assignee']), stage: 1, icb: '4.5.4' };
/** V270 (F-253 Schritt 5, Doc V225 R10): Unterkapitel im Wortlaut des Leitfadens (Überschrift im Bericht), Nummern wie im
 *  Report und die Beschriftung von Tabelle bzw. Abbildung wie dort; der Name bleibt im Kapitel-Rad und in der Suche. */
const R2020_HEAD: Record<string, Pick<FormDef, 'sub' | 'caption'> & { chapter?: string }> = {
  'r20-1-1': { sub: 'Beschreibung des Projekterfolgs aus der Sicht des Kunden/Auftraggebers' },
  charter: { sub: 'Erstellung eines Projektsteckbriefs', caption: 'Formular: Projektsteckbrief' },
  goals: { sub: 'Darstellung von operationalisierten Zielen mit Sozialziel und Nichtziel', caption: 'Zielbeschreibung mit Operationalisierung' },
  nongoals: { sub: 'Darstellung von operationalisierten Zielen mit Sozialziel und Nichtziel' },
  goalTree: { sub: 'Darstellung von operationalisierten Zielen mit Sozialziel und Nichtziel' },
  conflicts: { sub: 'Gegenüberstellung und Priorisierung ausgewählter konkurrierender Ziele mit Begründung', caption: 'konkurrierende Ziele' },
  accept: { sub: 'Benennung der Abnahmekriterien im Sinne von: Leistungsanforderungen, Zeitpunkt und Lieferung, erfolgreicher Testbetrieb oder Mindestrentabilität', caption: 'Abnahmekriterien des Projekts' },
  envPortfolio: { chapter: '4.1', sub: 'Erstellung eines Umfeld-Portfolios (sachlich-sozial und intern-extern)', caption: 'Umfeld-Portfolio' },
  stakeholders: { chapter: '4.2', sub: 'Beschreibung der Stakeholder-Interessen und deren Erwartungen und Befürchtungen sowie geeignete Maßnahmen zur Stakeholdersteuerung und Benennung der Strategie' },
  shPortfolio: { chapter: '4.3', sub: 'Darstellung eines Stakeholder-Portfolios', caption: 'Stakeholder-Portfolio' },
  risks: { sub: 'Erfassung und Benennung von drei Risiken und deren Ursache', caption: 'Risikotabelle 1 (qualifizierte Analyse)' },
  risks2: { sub: 'Ermitteln von präventiven und korrektiven Maßnahmen und Berechnung des Risikowertes', caption: 'Risikotabelle 2 (qualifizierte Analyse)' },
  chances: { sub: 'Erfassung und Benennung einer Chance' },
  org: { sub: 'Benennung und Begründung der gewählten Projektorganisation', caption: 'Projektorganisation' },
  roles: { sub: 'Beschreibung der Rollen mit Aufgabe/Kompetenzen/Befugnissen/Verantwortung', caption: 'Rollenbeschreibung mit AKV-Matrix' },
  comms: { sub: 'Erstellung einer Dokumenten-/Kommunikations-/Informationsmatrix aus Sicht des PL', caption: 'DKI-Matrix aus Sicht des Projektleiters' },
  phasePlan: { chapter: '7.1', sub: 'Grafische Darstellung des Phasenplans', caption: 'Phasenplan' },
  phases: { chapter: '7.1', sub: 'Grafische Darstellung des Phasenplans', caption: 'Phasentabelle' },
  milestones: { chapter: '7.1', sub: 'Grafische Darstellung des Phasenplans', caption: 'Meilenstein-Termin-Tabelle' },
  mta: { chapter: '7.2' },
  pspChart: { chapter: '8.1', sub: 'Grafische Darstellung eines codierten PSP (Projektstrukturplan)', caption: 'Projektstrukturplan' },
  tasks: { chapter: '8.1', sub: 'Grafische Darstellung eines codierten PSP (Projektstrukturplan)' },
  wp: { sub: 'Beschreibung eines Arbeitspaketes des PSP' },
  taskList: { sub: 'Erstellung einer vollständigen Vorgangsliste', caption: 'vollständige Vorgangsliste' },
  ganttChart: { sub: 'Erstellung eines vollständigen Balkenplans mit kritischem Pfad', caption: 'vernetzter Balkenplan mit kritischem Pfad' },
  persons: { chapter: '10.1', sub: 'Nennung der benötigten Ressourcen', caption: 'Beschreibung der Qualifikationsgruppen' },
  uses: { chapter: '10.1', sub: 'Nennung der benötigten Ressourcen' },
  load: { chapter: '10.2', sub: 'Darstellung einer Ressourcenganglinie (Einsatzmittelganglinie) für eine Ressource', caption: 'Auslastungsdiagramm mit Einsatzmittelganglinie' },
  rates: { sub: 'Erläuterung des Vorgehens der Kostenermittlung', caption: 'Berechnung des Verrechnungssatzes für Personal' },
  wpReports: { sub: 'Erstellung eines Statusberichts mit Angabe des Fortschrittsgrades (T, K, L)', caption: 'Statusbericht für das gewählte Arbeitspaket' },
  teamRoles: { sub: 'Reflexion der eigenen Teamrolle', caption: 'Darstellung der Teamrollen nach Belbin' },
  eisenhower: { caption: 'Eisenhower-Matrix' },
  messages: { sub: 'Darstellung eines im Projekt angewendeten Kommunikationsmodells', caption: 'Nachrichtenquadrat nach Schulz von Thun' },
  moderations: { sub: 'Darstellung der im Projekt zu welchem Anlass verwendeten Moderationstechniken' },
};
/** V270 (R10): Hauptkapitel wie im Inhaltsverzeichnis des Reports (Z20-0173) */
const R2020_CHAPTERS: Record<string, string> = {
  '1': 'Projektdesign [4.5.1]', '2': 'Anforderung und Ziele [4.5.2]', '3': 'Qualität [4.5.6]', '4': 'Stakeholder [4.5.12]',
  '5': 'Chancen und Risiken [4.5.11]', '6': 'Organisation, Information und Dokumentation', '7': 'Ablauf und Termine [4.5.4] - Teil 1',
  '8': 'Leistungsumfang und Lieferobjekte [4.5.3]', '9': 'Ablauf und Termine [4.5.4] - Teil 2', '10': 'Ressourcen [4.5.8]',
  '11': 'Kosten und Finanzierung [4.5.7]', '12': 'Planung und Steuerung', '13': 'Selbstreflexion und Selbstmanagement [4.4.1]',
  '14': 'Persönliche Kommunikation [4.4.3]', '15': 'Vielseitigkeit', '16': 'Eigenständigkeitserklärung', '17': 'Anlagen', '18': 'Anhang',
};
const R2020_ORDER = ['wpReports', 'sprintReport', 'retro', 'reports', 'changes', 'close', 'lessons'];
export const REPORT_2020: FormTemplate = {
  id: REPORT_2020_ID,
  name: 'GPM Level D – Report 2020 (Z01D Rev. 09)',
  chapters: R2020_CHAPTERS,
  forms: (() => {
    const all = GPM_D.forms.map((f) => r20Cols(R2020[f.id] ? { ...f, ...R2020[f.id] } : f));
    // Kapitel 12: AP-Statusbericht, Sprint, Projekt-Statusbericht, dann Veränderung, Abschluss, Lessons Learned
    const twelve = R2020_ORDER.map((id) => all.find((f) => f.id === id)!);
    const rest = all.filter((f) => !R2020_ORDER.includes(f.id));
    const before = rest.findIndex((f) => f.id === 'teamRoles');
    const list = [...rest.slice(0, before), ...twelve, ...rest.slice(before)].map((f) => (R2020_NOTES[f.id] ? { ...f, note: R2020_NOTES[f.id] } : f));
    // V267 (F-253 Schritt 5, Doc V225 R7): fehlende Report-Kapitel 1.1, 9.1 und 16
    const after = (id: string, add: FormDef) => list.splice(list.findIndex((f) => f.id === id) + 1, 0, add);
    after('cover', R2020_SUCCESS);
    list.splice(list.findIndex((f) => f.id === 'ganttChart'), 0, R2020_TASKLIST);
    list.splice(list.findIndex((f) => f.id === 'annexes'), 0, R2020_DECLARATION);
    // V268: 11.1 Kostenermittlung mit Erläuterung und Tabelle Verrechnungssatz direkt nach 11 Kostenganglinie;
    // Earned Value und Beschaffung sind Ergänzungen und stehen danach als 11.2 und 11.3
    after('costs', R2020_RATES);
    // V269 (F-253 Schritt 5, Doc V225 R9): Kapitel 5 aus denselben Risiken – 5.1 Ursache/Auswirkung, 5.2 Bewertung und
    // Maßnahmen, 5.3 Chance (Inhalte gehören den Risiken; die Blätter zeigen sie nur verschieden)
    const risk = list.find((f) => f.id === 'risks')!;
    const sub = (id: string, chapter: string, name: string, filter: string) => r20Cols({ ...risk, id, chapter, name, filter, depth: 1, columns: cols('risks') });
    list.splice(list.indexOf(risk), 1, { ...risk, name: 'Risiken: Ursache und Auswirkung', filter: 'risk' }, sub('risks2', '5.2', 'Risiken: Bewertung und Maßnahmen', 'risk'), sub('chances', '5.3', 'Chance', 'chance'));
    // V270 (Doc V225 R10): 4.1 Umfeld-Portfolio vor der Stakeholderanalyse wie im Report
    const env = list.findIndex((f) => f.id === 'envPortfolio');
    list.splice(list.findIndex((f) => f.id === 'stakeholders'), 0, ...list.splice(env, 1));
    return list.map((f) => (R2020_HEAD[f.id] ? { ...f, ...R2020_HEAD[f.id], ...(R2020_HEAD[f.id].chapter?.includes('.') ? { depth: 1 as const } : {}) } : f));
  })(),
};

// ---------------------------------------------------------------- F-253 Schritt 4 C (V229): Methoden-Vorlagen
/*
 * Vier Gliederungen für typische Vorgehen – Scrum, Kanban, hybrid und phasenorientiert (klassisch). Sie nutzen die
 * vorhandenen Blätter (Inhalte bleiben je Blatt-Kennung erhalten) und ergänzen Textkapitel mit Leitfragen in eigenen
 * Worten; Texte aus Standards oder Leitfäden werden nicht übernommen. Nummern zählt E-Sources selbst (auto).
 */
/** Blatt der Standardvorlage mit eigenem Titel (alter Name bleibt als Untertitel) und Ebene */
const m = (id: string, name?: string, depth: 0 | 1 | 2 = 0): FormDef => {
  const f = sheet(id);
  // V270 (R10): der Name des Blatts wird die Beschriftung im Bericht („Tabelle n: Abnahmekriterien“), der Titel die Überschrift
  const g: FormDef = { ...f, chapter: '', ...(name && name !== f.name ? { name, caption: f.caption ?? f.name } : {}) };
  if (depth) g.depth = depth as 1 | 2;
  else delete g.depth;
  return g;
};
/** Textkapitel mit Leitfragen (Kennung eindeutig über alle Vorlagen, Texte hängen an ihr) */
const mt = (id: string, name: string, depth: 0 | 1 | 2, guide: string[]): FormDef => ({
  id, chapter: '', name, source: 'texts', layout: 'fields', columns: [{ key: 'text' }], stage: 2, guide, ...(depth ? { depth: depth as 1 | 2 } : {}),
});
const method = (id: string, name: string, forms: FormDef[]): FormTemplate => ({ id, name, auto: true, forms: [sheet('cover'), ...forms, m('annexes'), m('abbrevs')] });

export const METHOD_SCRUM = method(METHOD_IDS.scrum, 'Methode: Scrum', [
  mt('ms-vision', 'Produktvision', 0, ['Welches Problem löst das Produkt, und für wen?', 'Woran erkennt man, dass es erfolgreich ist?', 'Was gehört ausdrücklich nicht dazu?']),
  m('goals', 'Produktziel und Sprint-Ziele', 1),
  m('nongoals', undefined, 1),
  mt('ms-team', 'Team und Verantwortlichkeiten', 0, ['Wer verantwortet den Wert des Produkts und ordnet die Wünsche (Product Owner)?', 'Wer sorgt dafür, dass das Team gut arbeiten kann und Hindernisse verschwinden (Scrum Master)?', 'Wer setzt die Arbeit um, und wie organisiert sich das Team selbst?']),
  m('roles', 'Rollen und Zuständigkeiten', 1),
  m('teamRoles', undefined, 1),
  mt('ms-backlog', 'Product Backlog', 0, ['Product Backlog = geordnete Liste aller bekannten Wünsche an das Produkt. Wie wird sie gepflegt und geordnet?', 'Wie werden Einträge so verfeinert, dass sie in einen Sprint passen?', 'Wer darf Einträge hinzufügen oder ändern?']),
  m('tasks', 'Einträge im Backlog', 1),
  m('accept', 'Definition of Done', 1),
  mt('ms-sprints', 'Sprints', 0, ['Sprint = fester Zeitraum (meist 1–4 Wochen), in dem ein nutzbares Teilergebnis entsteht. Wie lang sind die Sprints und warum?', 'Wie laufen Planung, tägliche Abstimmung und Vorstellung der Ergebnisse ab?', 'Wie fließen Rückmeldungen der Stakeholder ins Backlog zurück?']),
  m('sprintReport', 'Sprint-Berichte', 1),
  m('retro', 'Retrospektiven', 1),
  m('stakeholders', undefined, 0),
  m('risks', 'Risiken und Hindernisse', 0),
  m('lessons', undefined, 0),
]);

export const METHOD_KANBAN = method(METHOD_IDS.kanban, 'Methode: Kanban', [
  mt('mk-service', 'Auftrag und Leistungsversprechen', 0, ['Welche Arbeit kommt herein, und von wem?', 'Was verspricht das Team seinen Kunden (z. B. Durchlaufzeit, Qualität)?', 'Welche Arten von Arbeit und Dringlichkeit gibt es?']),
  m('goals', undefined, 1),
  mt('mk-flow', 'Arbeitsfluss sichtbar machen', 0, ['Welche Stufen durchläuft eine Aufgabe von „Eingang“ bis „Fertig“ (Spalten des Boards)?', 'Woran erkennt man, wann eine Aufgabe in die nächste Stufe darf (Regeln je Spalte)?', 'Wo warten Aufgaben, und wo stauen sie sich?']),
  m('tasks', 'Aufgaben auf dem Board', 1),
  mt('mk-wip', 'WIP-Limits und Regeln', 0, ['WIP-Limit = Höchstzahl gleichzeitig angefangener Aufgaben je Stufe. Welche Grenzen gelten und warum?', 'Was passiert, wenn eine Grenze erreicht ist?', 'Wie werden Blockaden sichtbar gemacht und gelöst?']),
  mt('mk-metrics', 'Fluss messen', 0, ['Wie lange braucht eine Aufgabe vom Start bis fertig (Durchlaufzeit)?', 'Wie viele Aufgaben werden je Woche fertig (Durchsatz)?', 'Welche Kennzahl zeigt, ob sich der Fluss verbessert?']),
  m('comms', 'Abstimmungen und Feedback', 0),
  mt('mk-improve', 'Laufend verbessern', 0, ['Welche Engpässe wurden erkannt?', 'Welche kleinen Änderungen wurden ausprobiert, und mit welcher Wirkung?']),
  m('actions', undefined, 1),
  m('lessons', undefined, 1),
  m('risks', undefined, 0),
]);

export const METHOD_HYBRID = method(METHOD_IDS.hybrid, 'Methode: Hybrid', [
  m('charter', undefined, 0),
  m('goals', undefined, 1),
  m('nongoals', undefined, 1),
  mt('mh-approach', 'Vorgehen', 0, ['Welche Teile des Projekts werden klassisch geplant (z. B. Bau, Beschaffung, Verträge), welche agil (z. B. Software, Inhalte)?', 'Warum diese Aufteilung?', 'Wo und wie greifen beide Teile ineinander (Übergaben, gemeinsame Meilensteine)?']),
  m('stakeholders', undefined, 0),
  m('org', 'Organisation', 0),
  m('roles', undefined, 1),
  m('comms', undefined, 1),
  mt('mh-plan', 'Klassisch geplante Teile', 0, ['Welche Phasen und Meilensteine stehen fest?', 'Welche Arbeitspakete gehören dazu?']),
  m('phasePlan', undefined, 1),
  m('milestones', undefined, 1),
  m('pspChart', undefined, 1),
  mt('mh-agile', 'Agil umgesetzte Teile', 0, ['Wie werden Wünsche gesammelt und geordnet (Backlog)?', 'In welchem Takt entstehen Teilergebnisse (Sprints)?']),
  m('tasks', 'Backlog und Aufgaben', 1),
  m('sprintReport', undefined, 1),
  m('retro', undefined, 1),
  mt('mh-control', 'Steuerung', 0, ['Wie wird der Fortschritt beider Teile gemeinsam berichtet?', 'Wer entscheidet über Änderungen am Umfang?']),
  m('reports', undefined, 1),
  m('risks', undefined, 1),
  m('changes', undefined, 1),
  m('close', undefined, 0),
  m('lessons', undefined, 1),
]);

export const METHOD_PHASES = method(METHOD_IDS.phases, 'Methode: Phasenorientiert (klassisch)', [
  mt('mp-init', 'Initiierung', 0, ['Warum gibt es das Projekt, und wer ist Auftraggeber?', 'Welche Ergebnisse werden erwartet?']),
  m('charter', undefined, 1),
  m('goals', undefined, 1),
  m('nongoals', undefined, 1),
  m('stakeholders', undefined, 1),
  mt('mp-def', 'Definition', 0, ['Woran wird das Ergebnis abgenommen?', 'Welche Vorgaben, Normen und Auflagen gelten?']),
  m('accept', undefined, 1),
  m('rules', undefined, 1),
  mt('mp-plan', 'Planung', 0, ['Wie gliedert sich die Arbeit, und in welcher Reihenfolge wird sie erledigt?', 'Wer arbeitet mit, und was kostet es?']),
  m('pspChart', undefined, 1),
  m('wp', undefined, 1),
  m('phasePlan', undefined, 1),
  m('milestones', undefined, 1),
  m('ganttChart', undefined, 1),
  m('persons', undefined, 1),
  m('costs', undefined, 1),
  m('risks', undefined, 1),
  mt('mp-control', 'Steuerung', 0, ['Wie wird Fortschritt gemessen und berichtet?', 'Wie werden Abweichungen und Änderungen behandelt?']),
  m('reports', undefined, 1),
  m('wpReports', undefined, 1),
  m('mta', undefined, 1),
  m('ev', undefined, 1),
  m('changes', undefined, 1),
  mt('mp-close', 'Abschluss', 0, ['Wie wird das Ergebnis übergeben?', 'Was nimmt die Organisation für künftige Projekte mit?']),
  m('close', undefined, 1),
  m('lessons', undefined, 1),
]);
export const METHODS: readonly FormTemplate[] = [METHOD_SCRUM, METHOD_KANBAN, METHOD_HYBRID, METHOD_PHASES];

// D7: Auswahl „Kapitel als Anlage“ = Formulare der Vorlage (ohne die Anlagen selbst)
(FIELDS.annexes.find((f) => f.key === 'form') as { options?: { v: string; label: string }[] }).options = GPM_D.forms.filter((f) => f.id !== 'annexes' && f.id !== 'cover').map((f) => ({ v: f.id, label: `${f.chapter} ${f.name}` }));

export const templatesOf = (ws: Workspace): FormTemplate[] => [GPM_D, REPORT_2020, ICB4, ...METHODS, ...(ws.formTemplates ?? [])];
/** S9 (V214): Formulare über Sprints gibt es nur bei agilem/hybridem Vorgehen (S2) – sonst fehlen sie in Liste, Bericht und Suche. */
const SCRUM_LESS = new WeakMap<FormTemplate, FormTemplate>();
function withoutScrum(t: FormTemplate): FormTemplate {
  if (!t.forms.some((f) => f.source === 'sprints')) return t;
  let out = SCRUM_LESS.get(t);
  if (!out) SCRUM_LESS.set(t, (out = { ...t, forms: t.forms.filter((f) => f.source !== 'sprints') }));
  return out;
}
/** F-253 (V225): Kapitelnummern der Gliederung – eigene Nummern je Blatt oder automatisch nach Reihenfolge und Einrückung
 *  (ausgeblendete Blätter zählen nicht mit, das Deckblatt behält seine Nummer). */
export function outlineNumbers(t: FormTemplate): Map<string, string> {
  const out = new Map<string, string>();
  const c = [0, 0, 0];
  for (const f of t.forms) {
    if (f.off) continue;
    if (!t.auto || f.id === 'cover') {
      out.set(f.id, f.chapter);
      continue;
    }
    const d = f.depth ?? 0;
    c[d]++;
    for (let i = d + 1; i < c.length; i++) c[i] = 0;
    // eingerückt ohne Kapitel davor: die fehlende Ebene zählt als 1
    for (let i = 0; i < d; i++) if (!c[i]) c[i] = 1;
    out.set(f.id, c.slice(0, d + 1).join('.'));
  }
  return out;
}
/** F-253: Vorlage, wie Kapitel-Rad, Inhalt, Bericht und Suche sie sehen – ohne ausgeblendete Blätter, mit den Nummern der Gliederung. */
const RESOLVED = new WeakMap<FormTemplate, FormTemplate>();
export function resolvedTemplate(t: FormTemplate): FormTemplate {
  if (!t.auto && !t.forms.some((f) => f.off)) return t;
  let out = RESOLVED.get(t);
  if (!out) {
    const nums = outlineNumbers(t);
    RESOLVED.set(t, (out = { ...t, forms: t.forms.filter((f) => !f.off).map((f) => ({ ...f, chapter: nums.get(f.id) ?? f.chapter })) }));
  }
  return out;
}
export const templateOf = (ws: Workspace, p: Project | undefined): FormTemplate => {
  // V226: Scrum-Blätter erst weglassen, dann zählen – sonst entsteht bei automatischen Nummern eine Lücke (31 → 34)
  const raw = templatesOf(ws).find((x) => x.id === p?.forms?.template) ?? GPM_D;
  return resolvedTemplate(scrumOn(p) ? raw : withoutScrum(raw));
};

/** Spalte im Formular, aufgelöst: eingebautes oder eigenes Feld. */
export interface FormCol {
  key: string;
  label: string;
  kind: FieldKind;
  options?: readonly { v: string; label: string }[];
  readonly?: boolean;
  required?: boolean;
  help?: string;
  digits?: number;
  /** eigenes Feld (aus Vorlage oder Projekt) */
  custom?: FormFieldDef;
  /** eigenes Feld nur dieses Projekts (löschbar) */
  own?: boolean;
  /** V269: Ja/Nein als Wort [nein, ja] */
  words?: [string, string];
  /** V269: weitere Felder in derselben Zelle (mit Vorsilbe, z. B. „Ziel:“) */
  join?: (FormCol & { prefix?: string })[];
  /** V269: Vorsilbe vor dem Hauptfeld, z. B. „präventiv:“ */
  lead?: string;
  /** V269: Zahl als Wort (Auswahl der Wörter statt Zahl) */
  scale?: { from: number; words: string[] };
}
const kindOfType = (t: FormFieldType): FieldKind => (t === 'number' ? 'number' : t === 'date' ? 'date' : t === 'choice' ? 'choice' : t === 'bool' ? 'bool' : t === 'person' ? 'person' : 'text');
const customCol = (f: FormFieldDef, own: boolean): FormCol => ({
  key: `custom:${f.id}`,
  label: f.name,
  kind: kindOfType(f.type),
  ...(f.options ? { options: f.options.map((o) => ({ v: o, label: o })) } : {}),
  ...(f.required ? { required: true } : {}),
  custom: f,
  ...(own ? { own: true } : {}),
});

/** Spalten eines Formulars im Projekt: Vorlage ohne ausgeblendete, dann eigene Felder der Vorlage und des Projekts. */
/** V240 (NF-04 4b): `de` = deutsche Beschriftungen wie in der Vorlage (ICB4-Bericht); sonst in der Sprache der Oberfläche. */
/** V268 (F-253 Schritt 5, Doc V225 R8): ausgeblendete Spalten eines Blatts – eigene Einstellung des Projekts, sonst die der Vorlage. */
export const hiddenOf = (p: Pick<Project, 'forms'> | undefined, form: Pick<FormDef, 'id' | 'hide'>): string[] => p?.forms?.hidden?.[form.id] ?? form.hide ?? [];
export function columnsOf(p: Project | undefined, form: FormDef, withHidden = false, de = false): FormCol[] {
  const w = de ? (x: string) => x : FORM_WORDS.tr;
  const hidden = new Set(hiddenOf(p, form));
  const out: FormCol[] = [];
  // A459: Felder, die in der Zelle einer sichtbaren Spalte stehen. Ist deren Hauptfeld ausgeblendet, bekommen sie ihre eigene
  // Spalte zurück. Die Auswahl unter „Felder“ (`withHidden`) zeigt jedes Feld einzeln.
  const folded = new Set(form.fold && !withHidden ? form.columns.flatMap((c) => (hidden.has(c.key) ? [] : (c.join ?? []).map((j) => j.key))) : []);
  for (const c of form.columns) {
    if ((!withHidden && hidden.has(c.key)) || folded.has(c.key)) continue;
    if (c.key.startsWith('custom:')) {
      const f = form.fields?.find((x) => `custom:${x.id}` === c.key);
      if (f) out.push(customCol(f, false));
      continue;
    }
    const s = fieldSpec(form.source, c.key);
    if (!s) continue;
    const one = (s: FieldSpec, label?: string, req?: boolean): FormCol => ({ key: s.key, label: w(label ?? s.label), kind: s.kind, ...(s.options ? { options: de ? s.options : s.options.map((o) => ({ ...o, label: w(o.label) })) } : {}), ...(s.readonly ? { readonly: true } : {}), ...((req ?? s.gpm) ? { required: true } : {}), ...(s.help ? { help: w(s.help) } : {}), ...(s.digits !== undefined ? { digits: s.digits } : {}) });
    const col = one(s, c.label, c.required);
    // V269 (Doc V225 R8/R9): Wort statt Haken, Zahl als Wort, Vorsilbe, weitere Felder in derselben Zelle – ein weiteres Feld
    // nur, solange es nicht selbst als Spalte steht
    if (c.words && s.kind === 'bool') col.words = [w(c.words[0]), w(c.words[1])];
    if (c.scale && s.kind === 'number') col.scale = { from: c.scale.from, words: c.scale.words.map(w) };
    const joins = (c.join ?? []).flatMap((j) => {
      const js = fieldSpec(form.source, j.key);
      if (form.fold && (!folded.has(j.key) || hidden.has(j.key) || !form.columns.some((x) => x.key === j.key))) return [];
      if (!js || j.key === c.key || (!form.fold && form.columns.some((x) => x.key === j.key) && !hidden.has(j.key))) return [];
      return [{ ...one(js), ...(j.prefix ? { prefix: w(j.prefix) } : {}), ...(j.words && js.kind === 'bool' ? { words: [w(j.words[0]), w(j.words[1])] as [string, string] } : {}) }];
    });
    if (c.lead && (joins.length || !form.fold)) col.lead = w(c.lead);
    if (joins.length) {
      col.join = joins;
      if (c.joinLabel) col.label = w(c.joinLabel);
    }
    out.push(col);
  }
  for (const f of form.fields ?? []) if (!form.columns.some((c) => c.key === `custom:${f.id}`) && (withHidden || !hidden.has(`custom:${f.id}`))) out.push(customCol(f, false));
  for (const f of p?.forms?.extra?.[form.id] ?? []) if (withHidden || !hidden.has(`custom:${f.id}`)) out.push(customCol(f, true));
  return out;
}

// ---------------------------------------------------------------- Zeilen

export interface FormRow {
  id: string;
  /** Vorgang bzw. Notiz hinter der Zeile */
  note?: string;
  /** Einsatz: Person */
  person?: string;
  /** Tiefe (Ziele: Hierarchie, Arbeitspakete: PSP) */
  depth?: number;
}

const goalDepth = (p: Project, id: string): number => {
  let d = 0;
  let cur = p.goals?.find((g) => g.id === id);
  const seen = new Set<string>();
  while (cur?.parent && !seen.has(cur.parent) && d < 10) {
    seen.add(cur.parent);
    cur = p.goals?.find((g) => g.id === cur!.parent);
    d++;
  }
  return d;
};
const taskRows = (ws: Workspace, pid: string) => pspRows(pspTree(ws, pid)).filter((n) => n.kind === 'task' && n.owner === pid);
/** Personen eines Projekts: Einsätze, Zuständige, Instanzen, Stakeholder mit Person. */
export function projectPersons(ws: Workspace, pid: string): string[] {
  const p = projectById(ws, pid);
  const ids: string[] = [];
  const add = (x: string | undefined) => x && !ids.includes(x) && personById(ws, x) && ids.push(x);
  for (const n of notesOf(ws)) if (n.project === pid) { // V185: Archiviertes zählt im Projekt mit
    add(n.assignee);
    for (const u of n.use ?? []) add(u.person);
  }
  for (const r of rolesOf(p)) add(r.person);
  for (const s of p?.stakeholders ?? []) add(s.person);
  return ids;
}

/** Zeilen eines Formulars (Feldliste: genau eine Zeile = das Projekt). */
export function rowsOf(ws: Workspace, pid: string, form: FormDef): FormRow[] {
  const p = projectById(ws, pid);
  if (!p) return [];
  switch (form.source) {
    case 'charter':
      return [{ id: pid }];
    case 'goals': {
      const kinds = form.filter ? form.filter.split(',') : undefined;
      return goalsOf(p).filter((g) => !kinds || kinds.includes(g.kind ?? 'perf')).map((g) => ({ id: g.id, depth: goalDepth(p, g.id) }));
    }
    case 'conflicts':
      return (p.conflicts ?? []).map((c) => ({ id: c.id }));
    case 'stakeholders':
      return (p.stakeholders ?? []).map((s) => ({ id: s.id }));
    case 'phases':
      return (p.phases ?? []).map((x) => ({ id: x.id }));
    case 'risks':
      return risksOf(ws, pid)
        .filter((n) => !form.filter || (form.filter === 'chance') === !!n.risk?.chance)
        .map((n) => ({ id: n.id, note: n.id }));
    case 'milestones':
      return taskRows(ws, pid).filter((n) => n.milestone).map((n) => ({ id: n.id, note: n.id }));
    case 'tasks':
      return taskRows(ws, pid).filter((n) => !n.milestone).map((n) => ({ id: n.id, note: n.id, depth: n.depth }));
    case 'uses': {
      const out: FormRow[] = [];
      for (const t of taskRows(ws, pid)) {
        const n = notesOf(ws).find((x) => x.id === t.id);
        for (const u of n?.use ?? []) out.push({ id: `${t.id}|${u.person}`, note: t.id, person: u.person });
      }
      return out;
    }
    case 'persons':
      return projectPersons(ws, pid).map((id) => ({ id, person: id }));
    case 'procure':
      return notesOf(ws).filter((n) => n.project === pid && n.type === 'procurement').map((n) => ({ id: n.id, note: n.id }));
    case 'roles':
      return rolesOf(p).map((r) => ({ id: r.id }));
    case 'accept': {
      const out: FormRow[] = [];
      for (const t of taskRows(ws, pid)) {
        const n = noteOf(ws, t.id);
        (n?.accept ?? []).forEach((_, i) => out.push({ id: `${t.id}#${i}`, note: t.id }));
      }
      return out;
    }
    case 'comms':
    case 'docs':
    case 'checks':
    case 'lessons':
    case 'changes':
    case 'rules':
    case 'teamRoles':
    case 'messages':
    case 'moderations':
    case 'actions':
    case 'annexes':
    case 'abbrevs':
      return (p[form.source] ?? []).map((x) => ({ id: x.id }));
    case 'wpReports': {
      // nach Arbeitspaket (PSP-Reihenfolge), je Arbeitspaket der neueste zuerst
      const order = new Map(taskRows(ws, pid).map((t, i) => [t.id, i]));
      return [...(p.wpReports ?? [])]
        .sort((a, b) => (order.get(a.wp) ?? 1e9) - (order.get(b.wp) ?? 1e9) || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
        .map((x) => ({ id: x.id, note: x.wp }));
    }
    case 'eisenhower': {
      // V140 (F-237): Einträge der gewählten Matrix – nicht mehr fest die Arbeitspakete aus dem PSP
      const v = Sh.projectMatrix(ws, pid);
      return v ? Sh.matrixEntries(ws, v).map(({ note }) => ({ id: note.id, note: note.id })) : [];
    }
    case 'close':
    case 'texts':
      return [{ id: pid }];
    case 'mta':
      return mtaOf(ws, pid, evDay()).rows.map((r) => ({ id: r.id, note: r.id }));
    case 'reports':
      return [...(p.reports ?? [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).map((x) => ({ id: x.id }));
    case 'wp':
      return taskRows(ws, pid).filter((n) => !n.milestone).map((n) => ({ id: n.id, note: n.id, depth: n.depth }));
    case 'sprints':
      return reportSprints(p).map((s) => ({ id: s.id }));
    case 'costs':
      return costCurve(ws, pid).months.map((m) => ({ id: m.month }));
    case 'rates':
      return rateGroups(ws, pid).map((g) => ({ id: g.id }));
    case 'ev':
      return earnedValue(ws, pid, evDay()).rows.map((r) => ({ id: r.id, note: r.id }));
  }
}
const splitCheck = (rowId: string) => {
  const i = rowId.lastIndexOf('#');
  return { note: rowId.slice(0, i), i: Number(rowId.slice(i + 1)) };
};

/** V268 (F-253 Schritt 5, Doc V225 R7): Tabelle „Verrechnungssatz“ – Ressourcen des Projekts mit Stundensatz, gruppiert nach
 *  Ressourcengruppe (sonst Firma/Funktion, sonst Name – bei Rollen wie „Projektleitung“ ist das die Gruppe); verschiedene Sätze in einer Gruppe stehen als eigene Zeilen. */
export interface RateGroup { id: string; group: string; members: string; rate: number; surcharge?: number; bill: number }
export function rateGroups(ws: Workspace, pid: string): RateGroup[] {
  const by = new Map<string, { group: string; names: string[]; rate: number; surcharge?: number }>();
  for (const id of projectPersons(ws, pid)) {
    const x = personById(ws, id);
    if (!x || typeof x.rate !== 'number') continue;
    const group = x.group?.trim() || x.org?.trim() || x.name;
    const key = `${group}|${x.rate}|${x.surcharge ?? 0}`;
    const g = by.get(key) ?? { group, names: [], rate: x.rate, ...(x.surcharge ? { surcharge: x.surcharge } : {}) };
    g.names.push(x.name);
    by.set(key, g);
  }
  return [...by.entries()]
    .map(([id, g]) => ({ id, group: g.group, members: g.names.join(', '), rate: g.rate, ...(g.surcharge ? { surcharge: g.surcharge } : {}), bill: billRate(g)! }))
    .sort((a, b) => b.bill - a.bill || a.group.localeCompare(b.group, 'de'));
}

// ---------------------------------------------------------------- Lesen und Schreiben einer Zelle

export type CellValue = string | number | boolean | undefined;
/** V269 (Doc V225 R9): Wert eines Maßnahmen-Felds – Texte zeilenweise, Kosten als Summe, beschlossen = eine beschlossen */
export function measureValue(r: NoteRisk, key: string): CellValue {
  const m = RISK_MEASURE[key];
  if (!m) return undefined;
  const list = (r.measures ?? []).filter((x) => x.kind === m.kind);
  if (m.f === 'text') return list.map((x) => x.text).join('\n') || undefined;
  if (m.f === 'cost') return list.some((x) => typeof x.cost === 'number') ? Math.round(list.reduce((a, x) => a + (x.cost ?? 0), 0) * 100) / 100 : undefined;
  if (m.f === 'ok') return list.length ? list.some((x) => x.decided) : undefined;
  const done = list.filter((x) => x.decided && typeof x.ewAfter === 'number');
  return done.length ? done[done.length - 1].ewAfter : list.find((x) => typeof x.ewAfter === 'number')?.ewAfter;
}
/** V269 (Doc V225 R9): Maßnahmen-Feld setzen – Text: eine Zeile je Maßnahme (fehlende angelegt, überzählige entfernt);
 *  Kosten: die Summe wird zum eingegebenen Wert (die erste Maßnahme gleicht aus); beschlossen: alle dieser Art;
 *  EW danach: an der (zuletzt beschlossenen) Maßnahme. Gibt es noch keine Maßnahme dieser Art, entsteht eine. */
export function setMeasure(r: NoteRisk, key: string, v: CellValue | null, idOf: (i: number) => string): RiskMeasure[] | null {
  const m = RISK_MEASURE[key];
  const all = r.measures ?? [];
  if (!m) return all.length ? all : null;
  const other = all.filter((x) => x.kind !== m.kind);
  let mine = all.filter((x) => x.kind === m.kind);
  const empty = v === null || v === undefined || v === '';
  const strip = (x: RiskMeasure, k: 'cost' | 'decided' | 'ewAfter'): RiskMeasure => { const y = { ...x }; delete y[k]; return y; };
  if (m.f === 'text') {
    const lines = String(v ?? '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, Math.max(0, 10 - other.length));
    mine = lines.map((t, i) => (mine[i] ? { ...mine[i], text: t.slice(0, 500) } : { id: idOf(i), kind: m.kind, text: t.slice(0, 500) }));
  } else {
    if (!mine.length) {
      if (empty || v === false || other.length >= 10) return all.length ? all : null;
      mine = [{ id: idOf(0), kind: m.kind, text: m.kind === 'prev' ? 'Präventivmaßnahme' : 'Korrektivmaßnahme' }];
    }
    if (m.f === 'cost') {
      const total = typeof v === 'number' && v >= 0 ? v : null;
      if (total === null) mine = mine.map((x) => strip(x, 'cost'));
      else {
        const rest = mine.slice(1).reduce((a, x) => a + (x.cost ?? 0), 0);
        mine = [{ ...mine[0], cost: Math.round(Math.max(0, total - rest) * 100) / 100 }, ...mine.slice(1)];
      }
    } else if (m.f === 'ok') mine = mine.map((x) => (v === true ? { ...x, decided: true } : strip(x, 'decided')));
    else {
      const at = Math.max(0, mine.map((x) => !!x.decided).lastIndexOf(true));
      const ew = typeof v === 'number' && v >= 0 && v <= 100 ? v : null;
      mine = mine.map((x, i) => (i !== at ? x : ew === null ? strip(x, 'ewAfter') : { ...x, ewAfter: ew }));
    }
  }
  const out = m.kind === 'prev' ? [...mine, ...other] : [...other, ...mine];
  return out.length ? out : null;
}
/** V269 (Doc V225 R9): Summenzeile eines Blatts (`FormDef.sum`) – Text je Spalte, auch für Felder in einer Zelle */
export function sumRow(ws: Workspace, pid: string, form: FormDef, cols: readonly FormCol[], rows: readonly FormRow[], loc?: string, label = 'Summe'): Record<string, string> | undefined {
  if (!form.sum?.length || !rows.length || !cols.length) return undefined;
  const keys = new Set(form.sum);
  const tot = (key: string) => Math.round(rows.reduce((a, r) => { const v = cellValue(ws, pid, form, r.id, key); return a + (typeof v === 'number' ? v : 0); }, 0) * 100) / 100;
  const fmt = (n: number, c: FormCol) => (c.kind === 'money' ? `${fmtNumber(n, 'money', undefined, loc)} €` : `${fmtNumber(n, c.kind, c.digits, loc)}${c.kind === 'pct' ? ' %' : ''}`);
  const out: Record<string, string> = {};
  for (const c of cols) {
    const parts: string[] = [];
    if (keys.has(c.key)) parts.push(`${c.lead ? `${c.lead} ` : ''}${fmt(tot(c.key), c)}`);
    for (const j of c.join ?? []) if (keys.has(j.key)) parts.push(`${j.prefix ? `${j.prefix} ` : ''}${fmt(tot(j.key), j)}`);
    if (parts.length) out[c.key] = parts.join('\n');
  }
  if (!Object.keys(out).length) return undefined;
  if (!out[cols[0].key]) out[cols[0].key] = label;
  return out;
}
const isoDay = (x?: string): number | null => (x && /^\d{4}-\d{2}-\d{2}/.test(x) ? Date.UTC(+x.slice(0, 4), +x.slice(5, 7) - 1, +x.slice(8, 10)) / 864e5 : null);
/** V269 (Doc V225 R8): Dauer in Monaten (eine Nachkommastelle), Beginn und Ende eingeschlossen */
export function monthsBetween(start?: string, end?: string): number | undefined {
  const a = isoDay(start), b = isoDay(end);
  if (a === null || b === null || b < a) return undefined;
  return Math.round(((b - a + 1) / 30.4375) * 10) / 10;
}
/** V269 (Doc V225 R8): SOLL in ganzen Wochen vom Projektstart bis zum Termin (gerundet) */
export function weeksBetween(start?: string, due?: string): number | undefined {
  const a = isoDay(start), b = isoDay(due);
  return a === null || b === null ? undefined : Math.round((b - a) / 7);
}
const norm = (x?: string) => (x ?? '').trim().toLocaleLowerCase('de');
/** V269 (Doc V225 R8): Code einer Rolle = Code des Stakeholders mit derselben Person, sonst mit demselben Namen (Rolle oder Person) */
export function roleCode(ws: Workspace, p: Project, r: { name?: string; person?: string }): string | undefined {
  const sh = (p.stakeholders ?? []).filter((s) => s.code?.trim());
  const pname = norm(r.person ? personById(ws, r.person)?.name : undefined);
  const hit = (r.person ? sh.find((s) => s.person === r.person) : undefined)
    ?? sh.find((s) => norm(s.name) && (norm(s.name) === norm(r.name) || norm(s.name) === pname))
    ?? (pname ? sh.find((s) => s.person && norm(personById(ws, s.person)?.name) === pname) : undefined);
  return hit?.code?.trim();
}
/** V269 (Doc V225 R8): Zwischenzeilen – Zeilen der obersten Ebene, denen Unterzeilen folgen (nur Blätter mit `band`) */
export function bandRows(form: Pick<FormDef, 'band'>, rows: readonly FormRow[]): Set<string> {
  const out = new Set<string>();
  if (!form.band) return out;
  rows.forEach((r, i) => { if (!(r.depth ?? 0) && (rows[i + 1]?.depth ?? 0) > 0) out.add(r.id); });
  return out;
}
const noteOf = (ws: Workspace, id: string | undefined): Note | undefined => (id ? notesOf(ws).find((n) => n.id === id) : undefined);
const splitRow = (rowId: string) => {
  const i = rowId.indexOf('|');
  return i < 0 ? { note: rowId, person: '' } : { note: rowId.slice(0, i), person: rowId.slice(i + 1) };
};

/** Wert einer Zelle (Listen als Text mit einer Zeile je Eintrag). */
export function cellValue(ws: Workspace, pid: string, form: FormDef, rowId: string, key: string): CellValue {
  const p = projectById(ws, pid);
  if (!p) return undefined;
  if (key.startsWith('custom:')) return p.forms?.values?.[rowId]?.[key.slice(7)];
  switch (form.source) {
    case 'charter': {
      if (key === 'name') return p.name;
      if (key === 'start' || key === 'end' || key === 'budget') return p[key];
      if (key === 'goal' || key === 'approach' || key === 'org') return p.brief?.[key];
      return (p.charter as Record<string, CellValue> | undefined)?.[key];
    }
    case 'phases':
      if (key === 'months') {
        const x = p.phases?.find((y) => y.id === rowId);
        return x ? monthsBetween(x.start, x.end) : undefined;
      }
      return ((p.phases ?? []) as unknown as Record<string, CellValue>[]).find((x) => x.id === rowId)?.[key];
    case 'goals':
    case 'conflicts':
    case 'stakeholders':
      return ((p[form.source] ?? []) as unknown as Record<string, CellValue>[]).find((x) => x.id === rowId)?.[key];
    case 'risks': {
      const n = noteOf(ws, rowId);
      const r = n?.risk;
      if (!n || !r) return undefined;
      if (key === 'code') return steerCode(ws, n);
      if (key === 'title') return titleOf(n);
      if (key === 'value') return riskValue(r);
      if (key === 'valueAfter') return riskValueAfter(r);
      if (key === 'p' || key === 'i') return riskLevels(r, p.budget)[key];
      if (key === 'chance') return !!r.chance;
      if (RISK_MEASURE[key]) return measureValue(r, key);
      return (r as unknown as Record<string, CellValue>)[key];
    }
    case 'milestones':
    case 'tasks': {
      const n = noteOf(ws, rowId);
      if (!n) return undefined;
      if (key === 'code') return taskRows(ws, pid).find((t) => t.id === rowId)?.code;
      if (key === 'title') return titleOf(n);
      if (key === 'weeks') return weeksBetween(p.start, n.due);
      if (key === 'results') return n.results?.join('\n');
      if (key === 'hours') return planHours(ws, n);
      if (key === 'cost') return planCost(ws, n);
      return (n as unknown as Record<string, CellValue>)[key];
    }
    case 'uses': {
      const { note, person } = splitRow(rowId);
      const n = noteOf(ws, note);
      const u = n?.use?.find((x) => x.person === person);
      if (!n || !u) return undefined;
      const rate = billRate(personById(ws, person));
      if (key === 'task') return titleOf(n);
      if (key === 'person') return personById(ws, person)?.name ?? person;
      if (key === 'hours') return u.hours;
      if (key === 'rate') return rate;
      if (key === 'cost') return useCost(u, rate);
      return undefined;
    }
    case 'persons': {
      const x = personById(ws, rowId);
      return x ? (x as unknown as Record<string, CellValue>)[key] : undefined;
    }
    case 'procure': {
      const n = noteOf(ws, rowId);
      if (!n) return undefined;
      if (key === 'title') return titleOf(n);
      if (key === 'due') return n.due;
      return (n.procure as Record<string, CellValue> | undefined)?.[key];
    }
    case 'roles': {
      const r = rolesOf(p).find((x) => x.id === rowId);
      if (r && key === 'code') return roleCode(ws, p, r);
      return r ? (r as unknown as Record<string, CellValue>)[key] : undefined;
    }
    case 'accept': {
      const { note, i } = splitCheck(rowId);
      const n = noteOf(ws, note);
      const c = n?.accept?.[i];
      if (!n || !c) return undefined;
      if (key === 'task') return `${taskRows(ws, pid).find((t) => t.id === note)?.code ?? ''} ${titleOf(n)}`.trim();
      if (key === 'ok') return !!c.ok;
      return (c as unknown as Record<string, CellValue>)[key];
    }
    case 'comms':
    case 'reports':
    case 'docs':
    case 'checks':
    case 'lessons':
    case 'changes':
    case 'rules':
    case 'teamRoles':
    case 'messages':
    case 'moderations':
    case 'actions':
    case 'annexes':
    case 'abbrevs':
      return ((p[form.source] ?? []) as unknown as Record<string, CellValue>[]).find((x) => x.id === rowId)?.[key];
    case 'wpReports': {
      const r = (p.wpReports ?? []).find((x) => x.id === rowId);
      if (!r) return undefined;
      if (key === 'task') {
        const n = noteOf(ws, r.wp);
        return `${taskRows(ws, pid).find((t) => t.id === r.wp)?.code ?? ''} ${n ? titleOf(n) : '(entfallen)'}`.trim();
      }
      if (key === 'restHours') return r.sollHours !== undefined ? Math.round(((r.sollHours ?? 0) - (r.actHours ?? 0)) * 100) / 100 : undefined;
      if (key === 'restCost') return r.sollCost !== undefined ? Math.round(((r.sollCost ?? 0) - (r.actCost ?? 0)) * 100) / 100 : undefined;
      return (r as unknown as Record<string, CellValue>)[key];
    }
    case 'eisenhower': {
      const n = noteOf(ws, rowId);
      if (!n) return undefined;
      // V140 (H10): PSP-Code auch für Arbeitspakete der Teilprojekte
      if (key === 'code') return pspRows(pspTree(ws, pid)).find((t) => t.kind === 'task' && t.id === rowId)?.code;
      if (key === 'title') return titleOf(n);
      if (key === 'important') return !!n.important;
      if (key === 'urgent') return !!n.urgent;
      if (key === 'quadrant') return quadrantOf(n.important, n.urgent);
      return undefined;
    }
    case 'close':
      return key === 'archived' ? !!p.close?.archived : (p.close as Record<string, CellValue> | undefined)?.[key];
    case 'texts':
      return key === 'text' ? p.texts?.[form.id] : undefined;
    case 'mta': {
      if (key === 'code') return taskRows(ws, pid).find((t) => t.id === rowId)?.code;
      if (key === 'title') { const n = noteOf(ws, rowId); return n ? titleOf(n) : undefined; }
      const m = mtaOf(ws, pid, evDay());
      const r = m.rows.find((x) => x.id === rowId);
      if (!r) return undefined;
      const reps = r.series.filter((_, i) => m.points[i].label !== 'Basisplan' && m.points[i].label !== 'heute').filter((x): x is string => !!x);
      if (key === 'first') return reps[0];
      if (key === 'last') return reps[reps.length - 1];
      return (r as unknown as Record<string, CellValue>)[key];
    }
    case 'wp': {
      const n = noteOf(ws, rowId);
      if (!n) return undefined;
      if (key === 'code') return taskRows(ws, pid).find((t) => t.id === rowId)?.code;
      if (key === 'title') return titleOf(n);
      if (key === 'results') return n.results?.join('\n');
      if (key === 'hours') return planHours(ws, n);
      if (key === 'cost') return planCost(ws, n);
      if (key === 'phase' || key === 'assignee') return n[key];
      if (key === 'start' || key === 'end') {
        const r = ganttOf(ws, pid).byId.get(rowId);
        return r?.planned ? r[key] : undefined;
      }
      if (key === 'progress') return n.wp?.progress ?? progressOf(ws, n);
      return (n.wp as Record<string, CellValue> | undefined)?.[key];
    }
    case 'ev': {
      if (key === 'code') return taskRows(ws, pid).find((t) => t.id === rowId)?.code;
      if (key === 'title') { const n = noteOf(ws, rowId); return n ? titleOf(n) : undefined; }
      const r = earnedValue(ws, pid, evDay()).rows.find((x) => x.id === rowId);
      return r ? (r as unknown as Record<string, CellValue>)[key] : undefined;
    }
    case 'sprints': {
      const s = sprintById(p, rowId);
      if (!s) return undefined;
      if (key === 'name' || key === 'goal' || key === 'start' || key === 'end' || key === 'state' || key === 'committed') return s[key];
      if (SPRINT_TEXT_KEYS.includes(key as SprintTextKey)) return sprintText(s, key as SprintTextKey);
      const sum = sprintSum(ws, pid, s.id);
      if (key === 'done') return s.closed ? s.closed.done : sum.done;
      if (key === 'carried') return s.closed?.carried;
      if (key === 'stories') return `${sum.doneCount} von ${sum.count}`;
      if (key === 'inkPo' || key === 'inkSm') return s[key];
      return undefined;
    }
    case 'rates': {
      const g = rateGroups(ws, pid).find((x) => x.id === rowId);
      return g ? (g as unknown as Record<string, CellValue>)[key] : undefined;
    }
    case 'costs': {
      const m = costCurve(ws, pid).months.find((x) => x.month === rowId);
      if (!m) return undefined;
      if (key === 'month') return `${rowId.slice(5, 7)}/${rowId.slice(0, 4)}`;
      return (m as unknown as Record<string, CellValue>)[key];
    }
  }
}

/** Ist die Zelle von Hand gesetzt (true) oder gerechnet? Nur für W/A, Aufwand, Kosten. */
export function cellAuto(ws: Workspace, pid: string, form: FormDef, rowId: string, key: string): boolean {
  const p = projectById(ws, pid);
  if (form.source === 'risks' && (key === 'p' || key === 'i')) {
    const l = riskLevels(noteOf(ws, rowId)?.risk, p?.budget);
    return key === 'p' ? l.pAuto : l.iAuto;
  }
  if (form.source === 'wp' && key === 'progress') return noteOf(ws, rowId)?.wp?.progress === undefined;
  if ((form.source === 'tasks' || form.source === 'wp') && (key === 'hours' || key === 'cost')) {
    const n = noteOf(ws, rowId);
    return !!n?.use?.length && (key === 'hours' ? n.effort?.plan === undefined : n.cost?.plan === undefined);
  }
  if (form.source === 'uses' && key === 'cost') {
    const { note, person } = splitRow(rowId);
    return noteOf(ws, note)?.use?.find((u) => u.person === person)?.cost === undefined;
  }
  return false;
}

const num = (v: CellValue): number | null => (v === undefined || v === '' ? null : typeof v === 'number' ? v : Number.isFinite(Number(String(v).replace(',', '.'))) ? Number(String(v).replace(',', '.')) : null);
const strOrNull = (v: CellValue): string | null => (v === undefined || v === '' ? null : String(v));

function patchNote(ws: Workspace, id: string, fn: (n: Note) => Note, now: number): Workspace {
  let hit = false;
  const notes = notesOf(ws).map((n) => {
    if (n.id !== id) return n;
    const next = fn(n);
    if (JSON.stringify(next) === JSON.stringify(n)) return n;
    hit = true;
    return { ...next, changed: now };
  });
  return hit ? { ...ws, notes } : ws;
}
const setOpt = <T extends object>(o: T, k: string, v: unknown): T => {
  const out = { ...o } as Record<string, unknown>;
  if (v === null || v === undefined || v === '') delete out[k];
  else out[k] = v;
  return out as T;
};

/** V144 (F-238 S6): Unterschrift als Tinte in 8.3 Arbeitspaketbeschreibung, 12 Statusbericht bzw. 12.1 AP-Statusbericht – kein Formularfeld,
 *  sondern der Schlüssel im Tintenspeicher des Geräts (wie charter.inkAg/inkPl). `null` entfernt. */
export function setSignInk(ws: Workspace, pid: string, form: FormDef, rowId: string, key: 'inkPl' | 'inkOwner' | 'inkPo' | 'inkSm', ref: string | null, now = Date.now()): Workspace {
  // V217 (F-104): Sprint-Bericht (12.2) und Retrospektive (12.3)
  if (form.source === 'sprints') return key === 'inkPo' || key === 'inkSm' ? setSprintInk(ws, pid, rowId, key, ref, now) : ws;
  if (key === 'inkPo' || key === 'inkSm') return ws;
  if (form.source === 'wp') return patchNote(ws, rowId, (n) => setOpt(n, 'wp', parseWp(setOpt(n.wp ?? {}, key, ref)) ?? null), now);
  if (form.source === 'wpReports') return editItem(ws, pid, 'wpReports', rowId, { [key]: ref }, now);
  if (form.source === 'reports' && key === 'inkPl') return editItem(ws, pid, 'reports', rowId, { inkPl: ref }, now);
  return ws;
}

/** Zelle setzen – schreibt in das Objekt hinter der Zeile (G2 „und andersrum“). Leer löscht. */
export function setCell(ws: Workspace, pid: string, form: FormDef, rowId: string, key: string, v: CellValue, act: Act = {}): Workspace {
  const now = act.now ?? Date.now();
  const p = projectById(ws, pid);
  if (!p) return ws;
  if (key.startsWith('custom:')) return setCustomValue(ws, pid, rowId, key.slice(7), v, now);
  const spec = fieldSpec(form.source, key);
  if (!spec || spec.readonly) return ws;
  const isNumKind = spec.kind === 'number' || spec.kind === 'money' || spec.kind === 'pct';
  const val: unknown = spec.kind === 'bool' ? v === true : isNumKind ? num(v) : strOrNull(v);
  switch (form.source) {
    case 'charter':
      if (key === 'name') return typeof val === 'string' ? editProject(ws, pid, { name: val }, now) : ws;
      if (key === 'start' || key === 'end' || key === 'budget') return editProject(ws, pid, { [key]: val ?? undefined }, now);
      if (key === 'goal' || key === 'approach' || key === 'org') return editProject(ws, pid, { brief: { [key]: (val as string | null) ?? '' } }, now);
      return editCharter(ws, pid, { [key]: val }, now);
    case 'goals':
    case 'conflicts':
    case 'stakeholders':
    case 'phases':
      return editItem(ws, pid, form.source, rowId, { [key]: val }, now);
    case 'risks':
      if (key === 'title') return typeof val === 'string' ? updateNote(ws, rowId, { title: val }, act) : ws;
      if (key === 'chance') return editRisk(ws, rowId, { chance: val === true ? true : null }, now);
      if (key === 'p' || key === 'i') return editRisk(ws, rowId, { [key]: typeof val === 'number' && val >= 1 && val <= 5 ? Math.round(val) : null } as never, now);
      if (RISK_MEASURE[key]) {
        const r = noteOf(ws, rowId)?.risk;
        return r ? editRisk(ws, rowId, { measures: setMeasure(r, key, val as CellValue | null, (i) => `m${now.toString(36)}-${key}-${i}`) }, now) : ws;
      }
      return editRisk(ws, rowId, { [key]: val } as never, now);
    case 'milestones':
    case 'tasks':
      if (key === 'title') return typeof val === 'string' ? updateNote(ws, rowId, { title: val }, act) : ws;
      if (key === 'due') return updateNote(ws, rowId, { due: (val as string | null) ?? undefined }, act);
      if (key === 'assignee') return updateNote(ws, rowId, { assignee: (val as string | null) ?? undefined }, act);
      if (key === 'phase') return setPhase(ws, rowId, (val as string | null) ?? undefined, now);
      if (key === 'results') {
        const lines = typeof val === 'string' ? val.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 50) : [];
        return patchNote(ws, rowId, (n) => setOpt(n, 'results', lines.length ? lines : null), now);
      }
      if (key === 'hours') return patchNote(ws, rowId, (n) => setOpt(n, 'effort', setOpt(n.effort ?? {}, 'plan', val)), now);
      if (key === 'cost') return patchNote(ws, rowId, (n) => setOpt(n, 'cost', setOpt(n.cost ?? {}, 'plan', val)), now);
      if (key === 'notBefore') return updateNote(ws, rowId, { notBefore: (val as string | null) || undefined }, act);
      if (key === 'duration') return patchNote(ws, rowId, (n) => (n.milestone ? n : setOpt(n, 'duration', typeof val === 'number' && val >= 1 ? Math.min(9999, Math.round(val)) : null)), now);
      return ws;
    case 'uses': {
      const { note, person } = splitRow(rowId);
      if (key === 'hours') return setUse(ws, note, person, { hours: val as number | null }, now);
      if (key === 'cost') return setUse(ws, note, person, { cost: val as number | null }, now);
      return ws;
    }
    case 'persons':
      return editPerson(ws, rowId, { [key]: val === null ? undefined : val } as never);
    case 'procure':
      if (key === 'title') return typeof val === 'string' ? updateNote(ws, rowId, { title: val }, act) : ws;
      if (key === 'due') return updateNote(ws, rowId, { due: (val as string | null) ?? undefined }, act);
      return patchNote(ws, rowId, (n) => {
        const pr = setOpt(n.procure ?? {}, key, val);
        return setOpt(n, 'procure', Object.keys(pr).length ? pr : null);
      }, now);
    case 'roles':
      if (key === 'name') return typeof val === 'string' ? editRoles(ws, pid, { kind: 'name', role: rowId, name: val }) : ws;
      if (key === 'tasks' || key === 'powers' || key === 'duty') return editRoles(ws, pid, { kind: 'akv', role: rowId, key, text: (val as string | null) ?? undefined });
      if (key === 'parent' || key === 'kind' || key === 'link' || key === 'org') return editRoles(ws, pid, { kind: 'set', role: rowId, key, value: (val as string | null) ?? undefined });
      return editRoles(ws, pid, { kind: 'person', role: rowId, person: (val as string | null) ?? undefined });
    case 'accept': {
      const { note, i } = splitCheck(rowId);
      return patchNote(ws, note, (n) => {
        const list = [...(n.accept ?? [])];
        const c = list[i];
        if (!c) return n;
        if (key === 'text') {
          if (typeof val !== 'string' || !val.trim()) return n;
          list[i] = { ...c, text: val.slice(0, 2000) };
        } else if (key === 'ok') list[i] = setOpt(c, 'ok', val === true ? true : null);
        else list[i] = setOpt(c, key, typeof val === 'string' ? val.slice(0, 300) : val);
        return { ...n, accept: list };
      }, now);
    }
    case 'comms':
    case 'reports':
    case 'docs':
    case 'checks':
    case 'lessons':
    case 'changes':
    case 'rules':
    case 'wpReports':
    case 'teamRoles':
    case 'messages':
    case 'moderations':
    case 'actions':
    case 'annexes':
    case 'abbrevs':
      return editItem(ws, pid, form.source, rowId, { [key]: val }, now);
    case 'eisenhower':
      if (key === 'important' || key === 'urgent') return updateNote(ws, rowId, { [key]: val === true }, act);
      if (key === 'title') return typeof val === 'string' && val.trim() ? updateNote(ws, rowId, { title: val.trim() }, act) : ws;
      return ws;
    case 'close':
      return editClose(ws, pid, { [key]: val }, now);
    case 'texts':
      return key === 'text' ? editText(ws, pid, form.id, val, now) : ws;
    case 'wp':
      if (key === 'title') return typeof val === 'string' ? updateNote(ws, rowId, { title: val }, act) : ws;
      if (key === 'assignee') return updateNote(ws, rowId, { assignee: (val as string | null) ?? undefined }, act);
      if (key === 'phase') return setPhase(ws, rowId, (val as string | null) ?? undefined, now);
      if (key === 'results') {
        const lines = typeof val === 'string' ? val.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 50) : [];
        return patchNote(ws, rowId, (n) => setOpt(n, 'results', lines.length ? lines : null), now);
      }
      if (key === 'hours') return patchNote(ws, rowId, (n) => setOpt(n, 'effort', setOpt(n.effort ?? {}, 'plan', val)), now);
      if (key === 'cost') return patchNote(ws, rowId, (n) => setOpt(n, 'cost', setOpt(n.cost ?? {}, 'plan', val)), now);
      return patchNote(ws, rowId, (n) => setOpt(n, 'wp', parseWp(setOpt(n.wp ?? {}, key, val)) ?? null), now);
    case 'sprints':
      if (SPRINT_TEXT_KEYS.includes(key as SprintTextKey)) return setSprintText(ws, pid, rowId, key as SprintTextKey, typeof val === 'string' ? val : '', now);
      if (key === 'name' || key === 'goal' || key === 'start' || key === 'end') return editSprint(ws, pid, rowId, { [key]: typeof val === 'string' ? val : '' }, now);
      return ws;
    default:
      return ws;
  }
}

// ---------------------------------------------------------------- Zeilen anlegen, löschen, verschieben

const LIST: Partial<Record<FormSource, GpmList>> = { goals: 'goals', conflicts: 'conflicts', stakeholders: 'stakeholders', phases: 'phases', comms: 'comms', reports: 'reports', docs: 'docs', checks: 'checks', lessons: 'lessons', changes: 'changes', rules: 'rules', wpReports: 'wpReports', teamRoles: 'teamRoles', messages: 'messages', moderations: 'moderations', actions: 'actions', annexes: 'annexes', abbrevs: 'abbrevs' };
/** V115: gerechnete Formulare ohne eigene Zeilen. */
/** S9 (V214): Sprints entstehen in der Ansicht „Backlog“ – im Formular weder anlegen noch löschen. */
const COMPUTED: readonly FormSource[] = ['persons', 'costs', 'ev', 'mta', 'sprints', 'rates'];
/** Kann das Formular Zeilen anlegen? (Ressourcen entstehen über Einsätze; Einsätze brauchen Vorgang und Person.) */

/** V133 (F-232 P9): breite Tabellen (mehr als 7 Spalten) stehen im Querformat – im Bericht (Seite „wide“) und auf dem Blatt. */
export function isWideForm(f: FormDef, colCount: number): boolean {
  // F-234: Balkenplan und PSP brauchen das Querformat wie Abb. 10/13 im Report
  if (f.layout === 'figure') return f.figure === 'gantt' || f.figure === 'psp' || f.figure === 'goalTree';
  return (f.layout === 'table' || f.layout === 'chart' || f.layout === 'portfolio') && colCount > 7;
}

export const canAddRow = (form: FormDef): boolean => (form.layout === 'table' || form.layout === 'record') && !COMPUTED.includes(form.source);
/** Kann man Zeilen von Hand verschieben? (nur Listen am Projekt) */
/** V115: Zeilen löschen – nicht bei gerechneten Formularen (Earned Value, Kosten) und Ressourcen. */
export const canRemoveRow = (form: FormDef): boolean => form.layout === 'table' && !COMPUTED.includes(form.source);
export const canMoveRow = (form: FormDef): boolean => !!LIST[form.source] && form.source !== 'reports' && form.source !== 'wpReports' && form.layout === 'table';

/** G4: Zeile anlegen; Einsatz braucht `init.task` und `init.person`, Zielkonflikt nimmt sonst die ersten zwei Ziele. */
/** Vorgaben für eine neue Zeile (V140: `quad` = Feld eines neuen Eisenhower-Eintrags). */
export type RowInit = { code?: string; meaning?: string; task?: string; person?: string; a?: string; b?: string; parent?: string; rkind?: 'staff' | 'external'; quad?: EisenQuadKey };
export type EisenQuadKey = 'do' | 'plan' | 'delegate' | 'drop';

export function addRow(ws: Workspace, pid: string, form: FormDef, act: Act & { id: string; at?: number; init?: RowInit }): { ws: Workspace; id: string } | null {
  const p = projectById(ws, pid);
  if (!p || !canAddRow(form)) return null;
  const now = act.now ?? Date.now();
  const kinds = form.filter?.split(',');
  switch (form.source) {
    case 'eisenhower': {
      // V140 (F-237 H3): neuer Eintrag in der gewählten Matrix, im angegebenen Feld (sonst „liegen lassen“)
      const v = Sh.projectMatrix(ws, pid);
      if (!v) return null;
      const q = act.init?.quad ?? 'drop';
      const made = createNote(ws, { title: 'Neuer Eintrag', important: q === 'do' || q === 'plan', urgent: q === 'do' || q === 'delegate' }, { id: act.id, now, by: act.by });
      const r = placeNote(made.ws, made.id, { view: v.id }, { now, by: act.by });
      return { ws: r.ok ? r.ws : made.ws, id: made.id };
    }
    case 'goals': {
      // V137 (Bearbeiten im Blatt): Unterziel – Art und Code vom Oberziel (L1 → L1.n)
      const up = act.init?.parent ? (p.goals ?? []).find((g) => g.id === act.init!.parent) : undefined;
      const kind = (up?.kind ?? kinds?.[0] ?? 'perf') as 'perf' | 'social' | 'non';
      const code = up?.code ? nextCode((p.goals ?? []).map((g) => g.code), `${up.code}.`) : nextCode((p.goals ?? []).map((g) => g.code), kind === 'perf' ? 'L' : kind === 'social' ? 'S' : 'N');
      const out = addItem(ws, pid, 'goals', { id: act.id, code, text: kind === 'non' ? 'Neues Nicht-Ziel' : up ? 'Neues Unterziel' : 'Neues Ziel', kind, ...(up ? { parent: up.id, level: up.level } : {}) }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'conflicts': {
      const g = p.goals ?? [];
      const a = act.init?.a ?? g[0]?.id;
      const b = act.init?.b ?? g.find((x) => x.id !== a)?.id;
      if (!a || !b) return null;
      const out = addItem(ws, pid, 'conflicts', { id: act.id, a, b }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'stakeholders': {
      const code = nextCode((p.stakeholders ?? []).map((s) => s.code), 'SH-IN ', 2);
      const out = addItem(ws, pid, 'stakeholders', { id: act.id, code, name: 'Neuer Stakeholder', side: 'in' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'phases': {
      const out = addItem(ws, pid, 'phases', { id: act.id, name: `Phase ${(p.phases?.length ?? 0) + 1}` }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'risks':
      return addSteer(ws, pid, 'risk', { title: form.filter === 'chance' ? 'Neue Chance' : 'Neues Risiko', ...(form.filter === 'chance' ? { risk: { chance: true } } : {}) }, { ...act, id: act.id } as Act);
    case 'milestones':
      return createNote(ws, { title: 'Neuer Meilenstein', project: pid, milestone: true }, { now, by: act.by, id: act.id });
    case 'tasks': {
      // V137 (Bearbeiten im Blatt): unter einem Vorgang anlegen
      const up = act.init?.parent ? noteOf(ws, act.init.parent) : undefined;
      return createNote(ws, { title: 'Neues Arbeitspaket', project: pid, ...(up && up.project === pid ? { parent: up.id } : {}) }, { now, by: act.by, id: act.id });
    }
    case 'procure':
      return createNote(ws, { title: 'Neue Beschaffung', project: pid, type: 'procurement' }, { now, by: act.by, id: act.id });
    case 'uses': {
      const t = act.init?.task;
      const who = act.init?.person;
      const n = noteOf(ws, t);
      if (!n || n.project !== pid || !who || !personById(ws, who) || n.use?.some((u) => u.person === who)) return null;
      const out = setUse(ws, n.id, who, {}, now);
      return out === ws ? null : { ws: out, id: `${n.id}|${who}` };
    }
    case 'roles': {
      const out = editRoles(ws, pid, { kind: 'add', name: act.init?.rkind === 'staff' ? 'Neue Stabsstelle' : act.init?.rkind === 'external' ? 'Neue externe Rolle' : 'Neue Rolle', rid: act.id, parent: act.init?.parent, rkind: act.init?.rkind });
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'accept': {
      // an den gewählten Meilenstein bzw. Vorgang, sonst an den ersten Meilenstein (sonst ersten Vorgang)
      const rows = taskRows(ws, pid);
      const t = (act.init?.task && rows.find((r) => r.id === act.init!.task)) || rows.find((r) => r.milestone) || rows[0];
      const n = noteOf(ws, t?.id);
      if (!n || (n.accept?.length ?? 0) >= 50) return null;
      const out = patchNote(ws, n.id, (x) => ({ ...x, accept: [...(x.accept ?? []), { text: 'Neues Abnahmekriterium' }] }), now);
      return { ws: out, id: `${n.id}#${(n.accept ?? []).length}` };
    }
    case 'comms': {
      const out = addItem(ws, pid, 'comms', { id: act.id, content: 'Neuer Eintrag' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'docs': {
      const out = addItem(ws, pid, 'docs', { id: act.id, code: nextCode((p.docs ?? []).map((x) => x.code ?? ''), 'D-'), title: 'Neues Dokument', state: 'draft' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'rules': {
      const out = addItem(ws, pid, 'rules', { id: act.id, code: nextCode((p.rules ?? []).map((x) => x.code ?? ''), 'A-'), title: 'Neue Auflage', state: 'open' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'checks': {
      const out = addItem(ws, pid, 'checks', { id: act.id, object: 'Neues Lieferobjekt', result: 'open' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'lessons': {
      const out = addItem(ws, pid, 'lessons', { id: act.id, topic: 'Neue Erfahrung' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'changes': {
      const out = addItem(ws, pid, 'changes', { id: act.id, area: 'Neuer Bereich', state: 'planned' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'reports': {
      const day = new Date(now).toISOString().slice(0, 10);
      const out = addItem(ws, pid, 'reports', newReport(ws, pid, act.id, day), act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'wp':
      return createNote(ws, { title: 'Neues Arbeitspaket', project: pid }, { now, by: act.by, id: act.id });
    case 'wpReports': {
      // an das gewählte Arbeitspaket, sonst an das erste laufende (sonst das erste)
      const rows = taskRows(ws, pid).filter((t) => !t.milestone && !t.summary);
      const t = (act.init?.task && rows.find((r) => r.id === act.init!.task)) || rows.find((r) => noteOf(ws, r.id)?.state === 'doing') || rows[0];
      if (!t) return null;
      const day = new Date(now).toISOString().slice(0, 10);
      const rep = newWpReport(ws, pid, act.id, t.id, day);
      if (!rep) return null;
      const out = addItem(ws, pid, 'wpReports', rep, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'teamRoles': {
      const who = act.init?.person ?? rolesOf(p).find((r) => r.id === 'lead')?.person;
      const out = addItem(ws, pid, 'teamRoles', { id: act.id, ...(who ? { person: who } : {}) }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'messages': {
      const out = addItem(ws, pid, 'messages', { id: act.id, topic: 'Neues Gespräch' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'moderations': {
      const out = addItem(ws, pid, 'moderations', { id: act.id, occasion: 'Neuer Anlass' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'actions': {
      const out = addItem(ws, pid, 'actions', { id: act.id, code: nextCode((p.actions ?? []).map((x) => x.code ?? ''), 'M-'), title: 'Neue Maßnahme', state: 'open' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'abbrevs': {
      const out = addItem(ws, pid, 'abbrevs', { id: act.id, code: act.init?.code ?? 'ABK', ...(act.init?.meaning ? { meaning: act.init.meaning } : {}) }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    case 'annexes': {
      const out = addItem(ws, pid, 'annexes', { id: act.id, code: `Anlage ${(p.annexes?.length ?? 0) + 1}`, title: 'Neue Anlage' }, act.at, now);
      return out === ws ? null : { ws: out, id: act.id };
    }
    default:
      return null;
  }
}

/** Rückgängig nach dem Löschen einer Zeile. */
export type RowUndo =
  | { kind: 'gpm'; undo: GpmUndo }
  | { kind: 'note'; undo: NoteUndo }
  | { kind: 'use'; note: string; use: NonNullable<Note['use']> }
  | { kind: 'roles'; pid: string; roles: Project['roles'] }
  | { kind: 'accept'; note: string; accept: NonNullable<Note['accept']> }
  | { kind: 'eisen'; view: string; ids: string[]; note: string; flags?: Pick<Note, 'important' | 'urgent'>; del?: NoteUndo };

/** Zeile löschen (Notizen samt Unter-Notizen, wie überall); Ressourcen nicht (Personen-Cockpit). */
export function removeRow(ws: Workspace, pid: string, form: FormDef, rowId: string, now = Date.now()): { ws: Workspace; undo: RowUndo } | null {
  const l = LIST[form.source];
  if (l) {
    const r = removeItem(ws, pid, l, rowId, now);
    return r ? { ws: r.ws, undo: { kind: 'gpm', undo: r.undo } } : null;
  }
  switch (form.source) {
    case 'risks':
    case 'milestones':
    case 'tasks':
    case 'wp':
    case 'procure': {
      const r = deleteNote(ws, rowId);
      return r ? { ws: r.ws, undo: { kind: 'note', undo: r.undo } } : null;
    }
    case 'uses': {
      const { note, person } = splitRow(rowId);
      const n = noteOf(ws, note);
      if (!n?.use?.some((u) => u.person === person)) return null;
      return { ws: setUse(ws, note, person, null, now), undo: { kind: 'use', note, use: n.use } };
    }
    case 'roles': {
      const p = projectById(ws, pid);
      if (!p || rolesOf(p).length <= 1) return null;
      const out = editRoles(ws, pid, { kind: 'remove', role: rowId });
      return out === ws ? null : { ws: out, undo: { kind: 'roles', pid, roles: p.roles } };
    }
    case 'eisenhower': {
      // V140 (F-237 H3): aus der Matrix nehmen; eine Notiz, die es nur hier gab, wird gelöscht (Rückgängig am Ort)
      const v = Sh.projectMatrix(ws, pid);
      const n = noteOf(ws, rowId);
      if (!v || !n) return null;
      if (!v.ids.includes(rowId)) {
        // von der persönlichen Matrix eingesammelt: Einstufung zurücknehmen, dann ist sie draußen
        const flags = { important: n.important, urgent: n.urgent };
        return { ws: updateNote(ws, rowId, { important: undefined, urgent: undefined }, { now }), undo: { kind: 'eisen', view: v.id, ids: v.ids, note: rowId, flags } };
      }
      let out = removeFromView(ws, rowId, v.id, { now });
      const elsewhere = viewsOf(out).some((x) => (x.kind === 'kanban' ? (x.cols ?? []).some((c) => c.ids.includes(rowId)) : x.ids.includes(rowId)));
      const only = !n.project && !elsewhere && !notesOf(out).some((c) => c.parent === rowId);
      let del: NoteUndo | undefined;
      if (only) {
        const d = deleteNote(out, rowId);
        if (d) (out = d.ws), (del = d.undo);
      }
      return { ws: out, undo: { kind: 'eisen', view: v.id, ids: v.ids, note: rowId, ...(del ? { del } : {}) } };
    }
    case 'accept': {
      const { note, i } = splitCheck(rowId);
      const n = noteOf(ws, note);
      if (!n?.accept?.[i]) return null;
      const out = patchNote(ws, note, (x) => {
        const list = (x.accept ?? []).filter((_, j) => j !== i);
        return setOpt(x, 'accept', list.length ? list : null);
      }, now);
      return { ws: out, undo: { kind: 'accept', note, accept: n.accept } };
    }
    default:
      return null;
  }
}
export function undoRemoveRow(ws: Workspace, u: RowUndo, now = Date.now()): Workspace {
  if (u.kind === 'gpm') return undoRemoveItem(ws, u.undo, now);
  if (u.kind === 'note') return restoreNotes(ws, u.undo, { now });
  if (u.kind === 'use') return patchNote(ws, u.note, (n) => ({ ...n, use: u.use }), now);
  if (u.kind === 'accept') return patchNote(ws, u.note, (n) => ({ ...n, accept: u.accept }), now);
  if (u.kind === 'eisen') {
    let out = u.del ? restoreNotes(ws, u.del, { now }) : ws;
    if (u.flags) out = updateNote(out, u.note, u.flags, { now });
    return Sh.setMatrixIds(out, u.view, u.ids);
  }
  return editProject(ws, u.pid, { roles: u.roles }, now);
}

/** Zeile verschieben (nur Listen am Projekt). */
export function moveRow(ws: Workspace, pid: string, form: FormDef, rowId: string, by: number, now = Date.now()): Workspace {
  const l = LIST[form.source];
  const p = projectById(ws, pid);
  if (!l || !p) return ws;
  const all = (p[l] ?? []) as { id: string }[];
  // innerhalb der gefilterten Zeilen schieben: Ziel ist die Stelle des Nachbarn
  const rows = rowsOf(ws, pid, form).map((r) => r.id);
  const i = rows.indexOf(rowId);
  const j = i + by;
  if (i < 0 || j < 0 || j >= rows.length) return ws;
  return moveItem(ws, pid, l, rowId, all.findIndex((x) => x.id === rows[j]), now);
}

// ---------------------------------------------------------------- Eigene Felder (G4)

export const FORM_FIELDS_MAX = 12;
const withForms = (ws: Workspace, pid: string, fn: (f: ProjectForms) => ProjectForms | null, now: number): Workspace => {
  const p = projectById(ws, pid);
  if (!p) return ws;
  const next = fn(structuredCloneForms(p.forms));
  if (!next) return ws;
  const clean = tidyForms(next);
  const patch: Partial<Project> = { forms: clean };
  return editProject(ws, pid, patch, now);
};
const structuredCloneForms = (f: ProjectForms | undefined): ProjectForms => JSON.parse(JSON.stringify(f ?? {}));
function tidyForms(f: ProjectForms): ProjectForms | undefined {
  for (const k of ['extra', 'hidden', 'values'] as const) {
    const m = f[k] as Record<string, unknown[] | Record<string, unknown>> | undefined;
    if (!m) continue;
    for (const [id, v] of Object.entries(m)) if ((Array.isArray(v) ? v.length : Object.keys(v).length) === 0) delete m[id];
    if (!Object.keys(m).length) delete f[k];
  }
  return Object.keys(f).length ? f : undefined;
}

/** Eigenes Feld anlegen (Name Pflicht, Auswahl braucht Möglichkeiten). */
export function addField(ws: Workspace, pid: string, formId: string, def: FormFieldDef, now = Date.now()): Workspace {
  const name = def.name.trim().slice(0, 60);
  const options = def.type === 'choice' ? [...new Set((def.options ?? []).map((o) => o.trim()).filter(Boolean))].slice(0, 20) : undefined;
  if (!name || (def.type === 'choice' && !options?.length)) return ws;
  return withForms(
    ws,
    pid,
    (f) => {
      const list = f.extra?.[formId] ?? [];
      if (list.length >= FORM_FIELDS_MAX || list.some((x) => x.id === def.id || x.name.toLowerCase() === name.toLowerCase())) return null;
      f.extra = { ...f.extra, [formId]: [...list, { id: def.id, name, type: def.type, ...(options ? { options } : {}), ...(def.required ? { required: true } : {}) }] };
      return f;
    },
    now,
  );
}
/** Eigenes Feld ändern (Name, Pflicht, Möglichkeiten). */
export function editField(ws: Workspace, pid: string, formId: string, fieldId: string, patch: Partial<Pick<FormFieldDef, 'name' | 'required' | 'options'>>, now = Date.now()): Workspace {
  return withForms(
    ws,
    pid,
    (f) => {
      const list = f.extra?.[formId] ?? [];
      const i = list.findIndex((x) => x.id === fieldId);
      if (i < 0) return null;
      const x = { ...list[i] };
      if (patch.name !== undefined) {
        const n = patch.name.trim().slice(0, 60);
        if (!n) return null;
        x.name = n;
      }
      if (patch.required !== undefined) {
        if (patch.required) x.required = true;
        else delete x.required;
      }
      if (patch.options && x.type === 'choice') {
        const o = [...new Set(patch.options.map((s) => s.trim()).filter(Boolean))].slice(0, 20);
        if (!o.length) return null;
        x.options = o;
      }
      f.extra![formId] = list.map((y, j) => (j === i ? x : y));
      return f;
    },
    now,
  );
}
export interface FieldUndo {
  pid: string;
  formId: string;
  field: FormFieldDef;
  index: number;
  values: Record<string, CellValue>;
}
/** Eigenes Feld löschen – mit seinen Werten, Rückgängig am Ort. */
export function removeField(ws: Workspace, pid: string, formId: string, fieldId: string, now = Date.now()): { ws: Workspace; undo: FieldUndo } | null {
  const p = projectById(ws, pid);
  const list = p?.forms?.extra?.[formId] ?? [];
  const index = list.findIndex((x) => x.id === fieldId);
  if (!p || index < 0) return null;
  const values: Record<string, CellValue> = {};
  for (const [row, m] of Object.entries(p.forms?.values ?? {})) if (fieldId in m) values[row] = m[fieldId];
  const out = withForms(
    ws,
    pid,
    (f) => {
      f.extra![formId] = list.filter((x) => x.id !== fieldId);
      for (const row of Object.keys(values)) delete f.values![row][fieldId];
      if (f.hidden?.[formId]) f.hidden[formId] = f.hidden[formId].filter((k) => k !== `custom:${fieldId}`);
      return f;
    },
    now,
  );
  return { ws: out, undo: { pid, formId, field: list[index], index, values } };
}
export function undoRemoveField(ws: Workspace, u: FieldUndo, now = Date.now()): Workspace {
  return withForms(
    ws,
    u.pid,
    (f) => {
      const list = [...(f.extra?.[u.formId] ?? [])];
      if (list.some((x) => x.id === u.field.id)) return null;
      list.splice(Math.min(u.index, list.length), 0, u.field);
      f.extra = { ...f.extra, [u.formId]: list };
      f.values = f.values ?? {};
      for (const [row, v] of Object.entries(u.values)) if (v !== undefined) f.values[row] = { ...f.values[row], [u.field.id]: v };
      return f;
    },
    now,
  );
}
function setCustomValue(ws: Workspace, pid: string, rowId: string, fieldId: string, v: CellValue, now: number): Workspace {
  return withForms(
    ws,
    pid,
    (f) => {
      const cur = f.values?.[rowId]?.[fieldId];
      const val = v === '' || v === undefined || v === false ? undefined : typeof v === 'string' ? v.slice(0, 2000) : v;
      if (cur === val) return null;
      f.values = f.values ?? {};
      const row = { ...f.values[rowId] };
      if (val === undefined) delete row[fieldId];
      else row[fieldId] = val;
      f.values[rowId] = row;
      return f;
    },
    now,
  );
}

/** Spalte ein- oder ausblenden (Pflichtfelder nach GPM bleiben sichtbar). */
export function setColumnHidden(ws: Workspace, pid: string, form: FormDef, key: string, hidden: boolean, now = Date.now()): Workspace {
  const col = columnsOf(projectById(ws, pid), form, true).find((c) => c.key === key);
  if (!col || (hidden && col.required && !col.custom)) return ws;
  return withForms(
    ws,
    pid,
    (f) => {
      const list = new Set(hiddenOf({ forms: f }, form));
      if (hidden === list.has(key)) return null;
      if (hidden) list.add(key);
      else list.delete(key);
      f.hidden = { ...f.hidden, [form.id]: [...list] };
      return f;
    },
    now,
  );
}

// ---------------------------------------------------------------- „noch offen“ und Vorlagen

/** Leere Pflichtfelder je Zeile (GPM und eigene Pflichtfelder). */
export function missingOf(ws: Workspace, pid: string, form: FormDef): { row: string; keys: string[] }[] {
  const p = projectById(ws, pid);
  // A459: Pflichtfelder in zusammengefassten Zellen zählen weiter mit
  const req = columnsOf(p, form).flatMap((c): FormCol[] => (form.fold ? [c, ...(c.join ?? [])] : [c])).filter((c) => c.required && !c.readonly);
  const out: { row: string; keys: string[] }[] = [];
  for (const r of rowsOf(ws, pid, form)) {
    const keys = req.filter((c) => {
      const v = cellValue(ws, pid, form, r.id, c.key);
      return v === undefined || v === '' || (c.kind === 'bool' ? false : v === null);
    }).map((c) => c.key);
    if (keys.length) out.push({ row: r.id, keys });
  }
  return out;
}

/**
 * V111 (F-226 Feinschliff): doppelte Codes in einem Formular (z. B. zwei Ziele „L1.1“, zwei Stakeholder „SH-IN-1“) –
 * nur bei Code-Spalten zum Eintippen, ohne Groß-/Kleinschreibung und Leerzeichen. Ergebnis: Zeilen-Ids je Code.
 */
export function dupCodesOf(ws: Workspace, pid: string, form: FormDef): Map<string, string[]> {
  const p = projectById(ws, pid);
  const col = columnsOf(p, form).find((c) => c.key === 'code' && !c.readonly);
  const out = new Map<string, string[]>();
  if (!col) return out;
  const seen = new Map<string, string[]>();
  // über alle Zeilen der Quelle (Ziele und Nicht-Ziele teilen sich die Codes)
  const all: FormDef = { ...form, filter: undefined };
  for (const r of rowsOf(ws, pid, all)) {
    const v = cellValue(ws, pid, all, r.id, 'code');
    if (typeof v !== 'string' || !v.trim()) continue;
    const k = v.replace(/\s+/g, '').toLocaleUpperCase('de');
    seen.set(k, [...(seen.get(k) ?? []), r.id]);
  }
  for (const [k, ids] of seen) if (ids.length > 1) out.set(k, ids);
  return out;
}

/** Vorlage für ein Projekt wählen; eigene Felder des Projekts bleiben. */
export function setTemplate(ws: Workspace, pid: string, templateId: string, now = Date.now()): Workspace {
  if (!templatesOf(ws).some((t) => t.id === templateId)) return ws;
  return withForms(
    ws,
    pid,
    (f) => {
      if ((f.template ?? GPM_D_ID) === templateId) return null;
      if (templateId === GPM_D_ID) delete f.template;
      else f.template = templateId;
      return f;
    },
    now,
  );
}

export const TEMPLATES_MAX = 20;
/** G4: Formulare des Projekts als eigene Vorlage speichern – eigene Felder gehen in die Vorlage, ausgeblendete Spalten fallen weg; das Projekt nutzt danach die neue Vorlage. */
export function saveTemplate(ws: Workspace, pid: string, name: string, tid: string, now = Date.now()): { ws: Workspace; id: string } | null {
  const p = projectById(ws, pid);
  const n = name.trim().slice(0, 60);
  if (!p || !n || (ws.formTemplates?.length ?? 0) >= TEMPLATES_MAX || templatesOf(ws).some((t) => t.id === tid || t.name.toLowerCase() === n.toLowerCase())) return null;
  const base = templateOf(ws, p);
  const forms: FormDef[] = base.forms.map((f) => {
    const hidden = new Set(hiddenOf(p, f));
    const extra = p.forms?.extra?.[f.id] ?? [];
    const fields = [...(f.fields ?? []), ...extra].filter((x) => !hidden.has(`custom:${x.id}`));
    const columns = [...f.columns.filter((c) => !hidden.has(c.key)), ...fields.filter((x) => !f.columns.some((c) => c.key === `custom:${x.id}`)).map((x) => ({ key: `custom:${x.id}` }))];
    const out: FormDef = { ...f, columns };
    if (fields.length) out.fields = fields;
    else delete out.fields;
    return out;
  });
  const t: FormTemplate = { id: tid, name: n, forms };
  let out: Workspace = { ...ws, formTemplates: [...(ws.formTemplates ?? []), t] };
  out = withForms(out, pid, () => ({ ...(p.forms?.values ? { values: p.forms.values } : {}), template: tid }), now);
  return { ws: out, id: tid };
}
/** Eigene Vorlage löschen – Projekte, die sie nutzen, fallen auf „GPM Level D“ zurück (Werte bleiben). */
export function removeTemplate(ws: Workspace, tid: string): { ws: Workspace; undo: { template: FormTemplate; index: number; projects: string[] } } | null {
  const list = ws.formTemplates ?? [];
  const index = list.findIndex((t) => t.id === tid);
  if (index < 0) return null;
  const projects = (ws.projects ?? []).filter((p) => p.forms?.template === tid).map((p) => p.id);
  const out: Workspace = { ...ws, projects: (ws.projects ?? []).map((p) => (projects.includes(p.id) ? { ...p, forms: tidyForms({ ...p.forms, template: undefined }) } : p)) };
  const rest = list.filter((t) => t.id !== tid);
  if (rest.length) out.formTemplates = rest;
  else delete out.formTemplates;
  for (const p of out.projects ?? []) if (!p.forms) delete p.forms;
  return { ws: out, undo: { template: list[index], index, projects } };
}

// ---------------------------------------------------------------- Speicher

const FIELD_TYPES: readonly FormFieldType[] = ['text', 'number', 'date', 'choice', 'bool', 'person'];
const SOURCES = Object.keys(FIELDS) as FormSource[];
function parseFieldDefs(v: unknown): FormFieldDef[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: FormFieldDef[] = [];
  for (const x of v) {
    if (!isObj(x) || typeof x.id !== 'string' || !x.id || typeof x.name !== 'string' || !x.name.trim() || !FIELD_TYPES.includes(x.type as FormFieldType) || out.some((y) => y.id === x.id)) continue;
    const options = x.type === 'choice' && Array.isArray(x.options) ? x.options.filter((o): o is string => typeof o === 'string' && !!o.trim()).slice(0, 20) : undefined;
    if (x.type === 'choice' && !options?.length) continue;
    out.push({ id: x.id, name: x.name.trim().slice(0, 60), type: x.type as FormFieldType, ...(options ? { options } : {}), ...(x.required === true ? { required: true } : {}) });
    if (out.length >= FORM_FIELDS_MAX * 2) break;
  }
  return out.length ? out : undefined;
}
/** Liest `Project.forms`. */
export function parseProjectForms(v: unknown): ProjectForms | undefined {
  if (!isObj(v)) return undefined;
  const f: ProjectForms = {};
  if (typeof v.template === 'string' && v.template && v.template !== GPM_D_ID) f.template = v.template;
  if (isObj(v.extra)) {
    const extra: Record<string, FormFieldDef[]> = {};
    for (const [k, x] of Object.entries(v.extra)) {
      const d = parseFieldDefs(x);
      if (d) extra[k] = d;
    }
    f.extra = extra;
  }
  if (isObj(v.hidden)) {
    const hidden: Record<string, string[]> = {};
    for (const [k, x] of Object.entries(v.hidden)) if (Array.isArray(x)) hidden[k] = [...new Set(x.filter((s): s is string => typeof s === 'string' && !!s))];
    f.hidden = hidden;
  }
  if (isObj(v.values)) {
    const values: Record<string, Record<string, string | number | boolean>> = {};
    for (const [row, m] of Object.entries(v.values)) {
      if (!isObj(m)) continue;
      const r: Record<string, string | number | boolean> = {};
      for (const [k, x] of Object.entries(m)) if (typeof x === 'string' ? x !== '' : typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) r[k] = typeof x === 'string' ? x.slice(0, 2000) : (x as number | boolean);
      values[row] = r;
    }
    f.values = values;
  }
  return tidyForms(f);
}
/** Liest `Workspace.formTemplates`; die eingebaute Vorlage wird nie gespeichert. */
/** V269: weitere Felder einer Zelle aus einer gespeicherten Vorlage – nur bekannte Felder der Quelle */
function parseJoins(v: unknown, src: FormSource): FormJoin[] | undefined {
  const list = (Array.isArray(v) ? v : isObj(v) ? [v] : []) // V269: auch die kurze Form als einzelnes Objekt
    .filter((j): j is Record<string, unknown> => isObj(j) && typeof j.key === 'string' && !!fieldSpec(src, j.key))
    .slice(0, 4)
    .map((j) => ({
      key: j.key as string,
      ...(typeof j.prefix === 'string' && j.prefix.trim() ? { prefix: j.prefix.trim().slice(0, 30) } : {}),
      ...(Array.isArray(j.words) && j.words.length === 2 && j.words.every((x) => typeof x === 'string' && x.trim()) ? { words: [String(j.words[0]).trim().slice(0, 30), String(j.words[1]).trim().slice(0, 30)] as [string, string] } : {}),
    }));
  return list.length ? list : undefined;
}
export function parseFormTemplates(v: unknown): FormTemplate[] {
  if (!Array.isArray(v)) return [];
  const out: FormTemplate[] = [];
  for (const t of v) {
    if (!isObj(t) || typeof t.id !== 'string' || !t.id || BUILT_IN_IDS.includes(t.id) || typeof t.name !== 'string' || !t.name.trim() || !Array.isArray(t.forms) || out.some((x) => x.id === t.id)) continue;
    const forms: FormDef[] = [];
    for (const f of t.forms) {
      if (!isObj(f) || typeof f.id !== 'string' || !f.id || !SOURCES.includes(f.source as FormSource) || !Array.isArray(f.columns) || forms.some((x) => x.id === f.id)) continue;
      const fields = parseFieldDefs(f.fields);
      const columns = f.columns
        .filter((c): c is Record<string, unknown> => isObj(c) && typeof c.key === 'string')
        .filter((c) => ((c.key as string).startsWith('custom:') ? !!fields?.some((x) => `custom:${x.id}` === c.key) : !!fieldSpec(f.source as FormSource, c.key as string)))
        .map((c) => ({
          key: c.key as string,
          ...(typeof c.label === 'string' && c.label.trim() ? { label: c.label.trim().slice(0, 60) } : {}),
          ...(typeof c.required === 'boolean' ? { required: c.required } : {}),
          // V269: Wort statt Haken und zweites Feld in der Zelle bleiben in Kopien erhalten
          ...(Array.isArray(c.words) && c.words.length === 2 && c.words.every((x) => typeof x === 'string' && x.trim()) ? { words: [String(c.words[0]).trim().slice(0, 30), String(c.words[1]).trim().slice(0, 30)] as [string, string] } : {}),
          ...(parseJoins(c.join, f.source as FormSource) ? { join: parseJoins(c.join, f.source as FormSource)! } : {}),
          ...(typeof c.joinLabel === 'string' && c.joinLabel.trim() ? { joinLabel: c.joinLabel.trim().slice(0, 60) } : {}),
          ...(typeof c.lead === 'string' && c.lead.trim() ? { lead: c.lead.trim().slice(0, 30) } : {}),
          ...(isObj(c.scale) && typeof c.scale.from === 'number' && Number.isInteger(c.scale.from) && Array.isArray(c.scale.words) && c.scale.words.length >= 2 && c.scale.words.length <= 11 && c.scale.words.every((x) => typeof x === 'string' && x.trim())
            ? { scale: { from: c.scale.from, words: (c.scale.words as string[]).map((x) => x.trim().slice(0, 30)) } }
            : {}),
        }));
      forms.push({
        id: f.id,
        chapter: typeof f.chapter === 'string' ? f.chapter.slice(0, 12) : '',
        name: typeof f.name === 'string' && f.name.trim() ? f.name.trim().slice(0, 80) : 'Formular',
        source: f.source as FormSource,
        layout: f.layout === 'fields' || f.layout === 'record' || f.layout === 'chart' || f.layout === 'portfolio' || f.layout === 'figure' ? f.layout : 'table',
        ...(typeof f.figure === 'string' && FIGURES.includes(f.figure as NonNullable<FormDef['figure']>) ? { figure: f.figure as NonNullable<FormDef['figure']> } : {}),
        columns,
        ...(typeof f.filter === 'string' && f.filter ? { filter: f.filter } : {}),
        ...(typeof f.stage === 'number' ? { stage: f.stage } : {}),
        ...(typeof f.icb === 'string' && f.icb ? { icb: f.icb.slice(0, 40) } : {}),
        ...(fields ? { fields } : {}),
        ...(typeof f.sub === 'string' && f.sub.trim() ? { sub: f.sub.trim().slice(0, 160) } : {}),
        ...(f.depth === 1 || f.depth === 2 ? { depth: f.depth } : {}),
        ...(f.off === true ? { off: true as const } : {}),
        // V229: Gedankenstütze eines Textkapitels bleibt erhalten (vorher fiel sie beim Laden einer Kopie weg)
        ...(Array.isArray(f.guide) && f.guide.some((g) => typeof g === 'string' && g.trim())
          ? { guide: f.guide.filter((g): g is string => typeof g === 'string' && !!g.trim()).map((g) => g.trim().slice(0, 300)).slice(0, 12) }
          : {}),
        // V267 (F-253 Schritt 5): Erläuterungs-Absatz am Blatt bleibt erhalten
        ...(parseNote(f.note) ? { note: parseNote(f.note)! } : {}),
        // V268: Unterschriftsblock und Vorschlag aus dem Steckbrief bleiben in Kopien erhalten
        ...(parseSign(f.sign) ? { sign: parseSign(f.sign)! } : {}),
        ...(Array.isArray(f.hide) && f.hide.some((k: unknown) => typeof k === 'string') ? { hide: [...new Set((f.hide as unknown[]).filter((k): k is string => typeof k === 'string' && !!k))].slice(0, 40) } : {}),
        ...(f.band === true ? { band: true as const } : {}),
        ...(f.fold === true ? { fold: true as const } : {}),
        // V270 (R10): Beschriftung im Bericht bleibt in Kopien erhalten
        ...(typeof f.caption === 'string' && f.caption.trim() ? { caption: f.caption.trim().slice(0, 120) } : {}),
        ...(Array.isArray(f.sum) && f.sum.some((k: unknown) => typeof k === 'string' && !!fieldSpec(f.source as FormSource, k)) ? { sum: (f.sum as unknown[]).filter((k): k is string => typeof k === 'string' && !!fieldSpec(f.source as FormSource, k)).slice(0, 12) } : {}),
        ...(Array.isArray(f.suggest) && f.suggest.some((k: unknown) => typeof k === 'string' && CHARTER_FIELD_KEYS.has(k))
          ? { suggest: (f.suggest as unknown[]).filter((k): k is string => typeof k === 'string' && CHARTER_FIELD_KEYS.has(k)).slice(0, 12) }
          : {}),
      });
    }
    // V145: Kopien von GPM_D aus der Zeit vor einem neuen Blatt (z. B. Statusbericht V144) bekommen die Figur der Standardvorlage
    for (const f of forms) {
      if (f.figure || f.layout === 'figure') continue;
      const std = GPM_D.forms.find((x) => x.id === f.id && x.source === f.source && x.layout === f.layout && x.figure);
      if (std) f.figure = std.figure;
    }
    // V270 (R10): Titel der Hauptkapitel bleiben in Kopien erhalten
    const chapters = isObj(t.chapters) ? Object.fromEntries(Object.entries(t.chapters).filter(([k, v]) => /^[0-9]{1,3}$/.test(k) && typeof v === 'string' && v.trim()).slice(0, 60).map(([k, v]) => [k, String(v).trim().slice(0, 120)])) : {};
    if (forms.length) out.push({ id: t.id, name: t.name.trim().slice(0, 60), forms, ...(t.auto === true ? { auto: true as const } : {}), ...(Object.keys(chapters).length ? { chapters } : {}) });
    if (out.length >= TEMPLATES_MAX) break;
  }
  return out;
}

// ---------------------------------------------------------------- Eine Action für den Reducer

/** Alle Änderungen der Formulare als eine Action (`{ type: 'form', op }` in useWorkspace). */
/** F-253 Schritt 5 (V267): Schlüssel des Erläuterungs-Absatzes eines Blatts in `Project.texts`. */
export const noteKey = (formId: string) => `${formId}--note`;
/** V268 (F-253 Schritt 5): Schlüssel des Unterschriftsblocks eines Blatts in `Project.texts` (Ort, Datum, Name, Tinte). */
export type SignPart = 'place' | 'date' | 'name' | 'ink';
export const signKey = (formId: string, part: SignPart) => `${formId}--sign-${part}`;
export function parseSign(v: unknown): FormSign | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const label = typeof (v as { label?: unknown }).label === 'string' ? (v as { label: string }).label.trim().slice(0, 120) : '';
  return label ? { label } : undefined;
}
const CHARTER_FIELD_KEYS = new Set(FIELDS.charter.map((f) => f.key));
/** V268 (F-253 Schritt 5, Doc V225 R7): Vorschlag eines Textkapitels aus dem Steckbrief – je gefülltem Feld ein Absatz
 *  „Bezeichnung: Text“; leer, wenn nichts davon ausgefüllt ist. */
export function suggestText(p: Pick<Project, 'charter'>, form: Pick<FormDef, 'suggest'>): string {
  const c = (p.charter ?? {}) as Record<string, unknown>;
  return (form.suggest ?? [])
    .map((k) => {
      const v = c[k];
      const t = typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
      return t ? `${fieldSpec('charter', k)?.label ?? k}: ${t}` : '';
    })
    .filter(Boolean)
    .join('\n\n');
}
/** Gespeicherten Erläuterungs-Absatz prüfen. */
export function parseNote(v: unknown): FormNote | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const label = typeof o.label === 'string' ? o.label.trim().slice(0, 160) : '';
  if (!label) return undefined;
  const guide = Array.isArray(o.guide) ? o.guide.filter((g): g is string => typeof g === 'string' && !!g.trim()).map((g) => g.trim().slice(0, 300)).slice(0, 12) : [];
  return { pos: o.pos === 'below' ? 'below' : 'above', label, ...(guide.length ? { guide } : {}) };
}

export type FormOp =
  | { op: 'note'; pid: string; form: string; text: string; at: number }
  | { op: 'text'; pid: string; key: string; text: string; at: number }
  | { op: 'ink'; pid: string; form: FormDef; row: string; key: 'inkPl' | 'inkOwner' | 'inkPo' | 'inkSm'; ref: string | null; at: number }
  | { op: 'cell'; pid: string; form: FormDef; row: string; key: string; value: CellValue; at: number; by?: string }
  | { op: 'add'; pid: string; form: FormDef; id: string; at: number; by?: string; init?: RowInit }
  | { op: 'eisen'; pid: string; act: EisenAct; at: number }
  | { op: 'figMove'; pid: string; fig: string; key: string; dx: number; dy: number; at: number }
  | { op: 'figReset'; pid: string; fig: string; at: number }
  | { op: 'figTone'; pid: string; fig: string; key: string; color: string | null; at: number }
  | { op: 'figToneReset'; pid: string; fig?: string; at: number }
  | { op: 'figToneAll'; pid: string; tones: Project['figTone']; at: number }
  | { op: 'remove'; pid: string; form: FormDef; row: string; at: number }
  | { op: 'undoRow'; undo: RowUndo; at: number }
  | { op: 'move'; pid: string; form: FormDef; row: string; by: number; at: number }
  | { op: 'addField'; pid: string; form: string; def: FormFieldDef; at: number }
  | { op: 'editField'; pid: string; form: string; field: string; patch: Partial<Pick<FormFieldDef, 'name' | 'required' | 'options'>>; at: number }
  | { op: 'removeField'; pid: string; form: string; field: string; at: number }
  | { op: 'undoField'; undo: FieldUndo; at: number }
  | { op: 'hide'; pid: string; form: FormDef; key: string; hidden: boolean; at: number }
  | { op: 'template'; pid: string; template: string; at: number }
  | { op: 'saveTemplate'; pid: string; name: string; id: string; at: number }
  | { op: 'removeTemplate'; id: string }
  | { op: 'undoTemplate'; template: FormTemplate; index: number; projects: string[]; at: number };

/** F-234 D3 (V137): Kasten einer Grafik von Hand verschieben (Versatz zur errechneten Lage; 0/0 = zurück). */
export function setFigOffset(ws: Workspace, pid: string, fig: string, key: string, dx: number, dy: number, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  if (!p || !/^[a-zA-Z]{1,20}$/.test(fig) || !key) return ws;
  const all = JSON.parse(JSON.stringify(p.figLayout ?? {})) as NonNullable<Project['figLayout']>;
  const m = all[fig] ?? {};
  const x = Math.max(-3000, Math.min(3000, Math.round(dx)));
  const y = Math.max(-3000, Math.min(3000, Math.round(dy)));
  if (x || y) m[key] = { dx: x, dy: y };
  else delete m[key];
  if (Object.keys(m).length) all[fig] = m;
  else delete all[fig];
  return editProject(ws, pid, { figLayout: Object.keys(all).length ? all : undefined }, now);
}
export function resetFigLayout(ws: Workspace, pid: string, fig: string, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  if (!p?.figLayout?.[fig]) return ws;
  const all = { ...p.figLayout };
  delete all[fig];
  return editProject(ws, pid, { figLayout: Object.keys(all).length ? all : undefined }, now);
}

/** V155 (F-236 B Schritt 3, G5): Farbe eines Kastens abweichend von der Layout-Vorlage (null = „auf Regel zurücksetzen“). */
export function setFigTone(ws: Workspace, pid: string, fig: string, key: string, color: string | null, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  if (!p || !/^[a-zA-Z]{1,20}$/.test(fig) || !key) return ws;
  const c = color === null ? undefined : normHex(color);
  if (color !== null && !c) return ws;
  const all = JSON.parse(JSON.stringify(p.figTone ?? {})) as NonNullable<Project['figTone']>;
  const m = all[fig] ?? {};
  if ((m[key] ?? null) === (c ?? null)) return ws;
  if (c) m[key] = c;
  else delete m[key];
  if (Object.keys(m).length) all[fig] = m;
  else delete all[fig];
  return editProject(ws, pid, { figTone: Object.keys(all).length ? all : undefined }, now);
}
/** Alle Abweichungen einer Grafik (oder aller Grafiken) auf die Regel zurücksetzen */
export function resetFigTone(ws: Workspace, pid: string, fig?: string, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  if (!p?.figTone || (fig && !p.figTone[fig])) return ws;
  const all = { ...p.figTone };
  if (fig) delete all[fig];
  return editProject(ws, pid, { figTone: fig && Object.keys(all).length ? all : undefined }, now);
}
/** Anzahl der Kästen mit eigener Farbe (für die Ansicht „Layout“) */
export const figToneCount = (p: Pick<Project, 'figTone'>): number => Object.values(p.figTone ?? {}).reduce((s, m) => s + Object.keys(m).length, 0);

export function applyForm(ws: Workspace, o: FormOp): Workspace {
  switch (o.op) {
    case 'figTone':
      return setFigTone(ws, o.pid, o.fig, o.key, o.color, o.at);
    case 'figToneReset':
      return resetFigTone(ws, o.pid, o.fig, o.at);
    case 'figToneAll':
      return projectById(ws, o.pid) ? editProject(ws, o.pid, { figTone: o.tones && Object.keys(o.tones).length ? JSON.parse(JSON.stringify(o.tones)) : undefined }, o.at) : ws;
    case 'figMove':
      return setFigOffset(ws, o.pid, o.fig, o.key, o.dx, o.dy, o.at);
    case 'eisen':
      return applyEisen(ws, o.pid, o.act, o.at);
    case 'figReset':
      return resetFigLayout(ws, o.pid, o.fig, o.at);
    case 'note':
      return editText(ws, o.pid, noteKey(o.form), o.text, o.at);
    case 'text':
      return editText(ws, o.pid, o.key, o.text, o.at);
    case 'cell':
      return setCell(ws, o.pid, o.form, o.row, o.key, o.value, { now: o.at, by: o.by });
    case 'ink':
      return setSignInk(ws, o.pid, o.form, o.row, o.key, o.ref, o.at);
    case 'add':
      return addRow(ws, o.pid, o.form, { id: o.id, now: o.at, by: o.by, init: o.init })?.ws ?? ws;
    case 'remove':
      return removeRow(ws, o.pid, o.form, o.row, o.at)?.ws ?? ws;
    case 'undoRow':
      return undoRemoveRow(ws, o.undo, o.at);
    case 'move':
      return moveRow(ws, o.pid, o.form, o.row, o.by, o.at);
    case 'addField':
      return addField(ws, o.pid, o.form, o.def, o.at);
    case 'editField':
      return editField(ws, o.pid, o.form, o.field, o.patch, o.at);
    case 'removeField':
      return removeField(ws, o.pid, o.form, o.field, o.at)?.ws ?? ws;
    case 'undoField':
      return undoRemoveField(ws, o.undo, o.at);
    case 'hide':
      return setColumnHidden(ws, o.pid, o.form, o.key, o.hidden, o.at);
    case 'template':
      return setTemplate(ws, o.pid, o.template, o.at);
    case 'saveTemplate':
      return saveTemplate(ws, o.pid, o.name, o.id, o.at)?.ws ?? ws;
    case 'removeTemplate':
      return removeTemplate(ws, o.id)?.ws ?? ws;
    case 'undoTemplate': {
      if ((ws.formTemplates ?? []).some((t) => t.id === o.template.id)) return ws;
      const list = [...(ws.formTemplates ?? [])];
      list.splice(Math.min(o.index, list.length), 0, o.template);
      let out: Workspace = { ...ws, formTemplates: list };
      for (const pid of o.projects) out = setTemplate(out, pid, o.template.id, o.at);
      return out;
    }
  }
}

// ---------------------------------------------------------------- V140 (F-237): Eisenhower-Matrizen in 15.2

/** Aktionen an den Matrizen von 15.2 (eine Matrix = ein Eisenhower-Sheet wie im Notes & Docs Desk). */
export type EisenAct =
  | { kind: 'new'; id: string; name: string; person?: string; date?: string }
  | { kind: 'select'; view: string }
  | { kind: 'map'; view: string; on: boolean }
  | { kind: 'edit'; view: string; name?: string; person?: string; date?: string }
  | { kind: 'take'; view: string; ids: string[] }
  | { kind: 'delete'; view: string }
  | { kind: 'restore'; undo: ViewUndo; maps?: string[]; sel?: string };

/** Offene Arbeitspakete des Projekts (ohne Meilensteine und Sammelvorgänge) – Auswahl für „Arbeitspakete übernehmen …“. */
export function openWorkPackages(ws: Workspace, pid: string, withSubs = false): { id: string; code?: string; title: string; project: string }[] {
  // V140 (H10): auf Wunsch mit den Arbeitspaketen der Teilprojekte (PSP-Code aus dem Gesamt-PSP)
  // V184 (F-244): in einem abgeschlossenen Projekt zählen auch die erledigten (sonst bliebe 15.2 leer)
  const closed = projectById(ws, pid)?.state === 'done';
  return pspRows(pspTree(ws, pid))
    .filter((t) => t.kind === 'task' && (withSubs || t.owner === pid))
    .filter((t) => !t.milestone && !t.summary)
    .filter((t) => { const n = noteOf(ws, t.id); return !!n && (closed || (n.state !== 'done' && n.state !== 'archived')); })
    .map((t) => ({ id: t.id, ...(t.code ? { code: t.code } : {}), title: t.title, project: t.owner }));
}

export function applyEisen(ws: Workspace, pid: string, a: EisenAct, now = Date.now()): Workspace {
  const p = projectById(ws, pid);
  if (!p) return ws;
  switch (a.kind) {
    case 'new': {
      const made = createView(ws, 'eisenhower', a.name, { id: a.id });
      const out = Sh.editMatrix(made.ws, made.id, { owner: { kind: 'project', id: pid }, person: a.person, date: a.date });
      return editProject(out, pid, { eisenSel: made.id }, now);
    }
    case 'select':
      return Sh.projectMatrices(ws, pid).some((v) => v.id === a.view) ? editProject(ws, pid, { eisenSel: a.view }, now) : ws;
    case 'map': {
      const v = viewById(ws, a.view);
      if (!v || v.kind !== 'eisenhower' || Sh.matrixProject(v) === pid) return ws;
      const maps = (p.eisenMaps ?? []).filter((x) => x !== a.view);
      if (a.on) maps.push(a.view);
      return editProject(ws, pid, { eisenMaps: maps.length ? maps : undefined, eisenSel: a.on ? a.view : p.eisenSel === a.view ? undefined : p.eisenSel }, now);
    }
    case 'edit':
      return Sh.editMatrix(ws, a.view, { name: a.name, person: a.person, date: a.date });
    case 'take': {
      let out = ws;
      for (const id of a.ids) {
        const r = placeNote(out, id, { view: a.view }, { now });
        if (r.ok) out = r.ws;
      }
      return out;
    }
    case 'delete': {
      const v = viewById(ws, a.view);
      if (!v || Sh.matrixProject(v) !== pid) return ws;
      const r = deleteView(ws, a.view);
      return r ? editProject(r.ws, pid, { eisenSel: p.eisenSel === a.view ? undefined : p.eisenSel }, now) : ws;
    }
    case 'restore':
      return editProject(restoreView(ws, a.undo), pid, { eisenMaps: a.maps, eisenSel: a.sel ?? a.undo.view.id }, now);
  }
}

/**
 * V140 (F-237 H8): Einmalig je Projekt eine Matrix mit den offenen Arbeitspaketen anlegen – so sieht 15.2 (Abb. 17)
 * nach dem Umbau aus wie vorher. Läuft beim Laden; danach merkt sich das Projekt `eisenInit`.
 */
export function ensureMatrices(ws: Workspace, now = Date.now()): Workspace {
  let out = ws;
  for (const p of ws.projects ?? []) {
    if (p.eisenInit) continue;
    const id = `eis-${p.id}`;
    if (!viewById(out, id) && !viewsOf(out).some((v) => v.kind === 'eisenhower' && Sh.matrixProject(v) === p.id)) {
      const wps = openWorkPackages(out, p.id);
      if (wps.length) {
        out = applyEisen(out, p.id, { kind: 'new', id, name: Sh.prioName(p.name) }, now);
        out = applyEisen(out, p.id, { kind: 'take', view: id, ids: wps.map((w) => w.id) }, now);
      }
    }
    // Merker ohne „geändert“-Zeit, damit der Abgleich das Laden nicht als Änderung zählt
    out = { ...out, projects: (out.projects ?? []).map((x) => (x.id === p.id ? { ...x, eisenInit: true as const } : x)) };
  }
  return personalMatrices(out);
}

/**
 * V190 (Doc „V190 – Eisenhower-Matrix nur für persönliche Aufgaben“, E2/E3/E5), beim Laden: Projekt-Matrizen mit dem
 * alten Namen „Eisenhower-Matrix …“ heißen „Priorisierung der Projektaufgaben – …“; persönliche Matrizen verlieren
 * Vorgänge eines Projekts (die Vorgänge bleiben im Projekt); abgebildete persönliche Matrizen (`eisenMaps`) entfallen.
 * Ändert nichts, wenn schon alles passt.
 */
export function personalMatrices(ws: Workspace): Workspace {
  const notes = new Map((ws.notes ?? []).map((n) => [n.id, n]));
  const names = new Map((ws.projects ?? []).map((p) => [p.id, p.name]));
  let changed = false;
  const views = viewsOf(ws).map((v) => {
    if (v.kind !== 'eisenhower') return v;
    if (Sh.isProjectMatrix(v)) {
      const pn = names.get(v.owner!.id);
      if (pn && /^Eisenhower-Matrix\b/.test(v.name)) return (changed = true), { ...v, name: Sh.prioName(pn) };
      return v;
    }
    const ids = v.ids.filter((id) => !notes.get(id)?.project);
    return ids.length === v.ids.length ? v : ((changed = true), { ...v, ids });
  });
  const okSel = (id?: string) => !id || views.some((v) => v.id === id && Sh.isProjectMatrix(v));
  const projects = (ws.projects ?? []).map((p) => {
    if (!p.eisenMaps && okSel(p.eisenSel)) return p;
    changed = true;
    const { eisenMaps: _m, eisenSel, ...rest } = p;
    return okSel(eisenSel) && eisenSel ? { ...rest, eisenSel } : rest;
  });
  return changed ? { ...ws, noteViews: views, projects } : ws;
}
