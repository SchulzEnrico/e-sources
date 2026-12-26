import type { DocFile } from './docs';
import type { DeskLayouts } from './deskLayouts';
import type { CaseTemplate } from './caseTemplates';
import type { NotesLayouts } from './notesLayouts';
import type { RuleSet } from './ruleSet';
import type { FocusRule } from './focus';
import type { Look } from './look';
import type { DeskBinding } from './deskProject';
import type { Profile } from './profile';
import type { FRect, Node } from './tree';

/** Ein Tab im Panel (F-21, F-22): eine geöffnete Seite mit eigenem Verlauf. */
export interface Tab {
  id: string;
  /** Gerade angezeigte Adresse (F-14); fehlt = leerer Tab. */
  url?: string;
  /**
   * Eigener Verlauf des Tabs (F-14): alle über die Adresszeile geöffneten Adressen.
   * Klicks innerhalb einer fremden Seite sind nicht erfassbar (iframe, cross-origin).
   */
  history?: string[];
  /** Position von `url` in `history`. */
  pos?: number;
  /** F-06 Stufe 2: dieser Tab pausiert nie (z. B. Musik, Chat, laufender Upload). */
  keep?: boolean;
  /** F-206: Tab zeigt diese Notiz (Id aus Workspace.notes) – nur Verweis, kein Inhalt. */
  note?: string;
  /** F-206: Tab zeigt diese Ansicht (Id aus Workspace.noteViews) – nur Verweis. */
  view?: string;
  /** V160 (Entscheidung V159 „Portale“, P4): Tab zeigt dieses Projekt (Id aus Workspace.projects) – nur Verweis. */
  project?: string;
  /** V160: Ansicht des Projekts im Tab (wie im Project Desk, z. B. 'brief', 'forms', 'gantt'). */
  projectView?: string;
  /** V193 (F-148 D1, Doc V188 W8): Tab zeigt dieses Dokument (Id aus Workspace.docs) – nur Verweis, Inhalt im Gerätespeicher. */
  doc?: string;
  /** V347 (F-281, Doc V346): Tab zeigt den Weiterbildungsordner (nur lesend) – `'.'` = ganzer Ordner als Baum, sonst
   *  Pfad der gezeigten Datei relativ zum Ordner. Nur Verweis: Dateien liegen nie im Gist. */
  folder?: string;
  /** A467 (F-200): Tab untersucht dieses Portal (Id aus Workspace.panels) – nur Verweis, siehe inspectPlace.ts. */
  inspect?: string;
}

/** Ein Panel – gilt für alle Bildschirmklassen. */
export interface PanelMeta {
  id: string;
  name: string;
  /** Tabs in Reihenfolge, mindestens einer, höchstens TAB_MAX (F-26). */
  tabs: Tab[];
  /** Id des sichtbaren Tabs. */
  activeTab: string;
  /** Startseite für den Home-Knopf, gilt für alle Tabs des Panels; ohne Angabe die erste geöffnete Adresse. */
  home?: string;
  /** F-116 (V264, Doc V218 B): eigener Space des Portals (Id aus Workspace.spheres, '' = bewusst ohne Space); fehlt = erbt vom Desk. */
  sphere?: string;
  /** F-116 (vorbereitet): Szenario, zu dem das Panel gehört (Id aus Workspace.scenarios). */
  scenario?: string;
  /**
   * F-128: Name der Area, zu der das Panel gehört (Id aus Workspace.areaNames). Hängt am Panel,
   * damit der Name in jeder Bildschirm-Einstellung gilt, obwohl die Anordnung je Einstellung
   * gespeichert ist.
   */
  areaName?: string;
  /** A503 (F-290): Verweis auf das benannte Portal (Id aus portalSets); '' = in der Übersicht gelöscht, nicht von selbst neu anlegen */
  set?: string;
  /** A508 (F-108): Links aus diesem Portal öffnen sich in jenem (Id oder `set:<Id>` eines benannten Portals); gilt nur auf demselben Desk (linkTo.ts); fehlt = hier. */
  linkTo?: string;
  /** F-15, F-125: Lineal nur für dieses Panel ein (true) oder aus (false); fehlt = wie Workspace.ruler.on. */
  ruler?: boolean;
  /** F-27: Zusatzfenster, in dem das Panel liegt (Id aus Workspace.windows); fehlt = Hauptfenster. */
  win?: string;
  /** F-162: eigene Rahmen- und Akzentfarbe; fehlt = wie Slot bzw. Desk. */
  tint?: Tint;
  /**
   * F-163: Kategorie des Portals (Id aus Workspace.categories). '' = bewusst ohne Kategorie;
   * fehlt = noch nicht gefragt.
   */
  category?: string;
  /** F-06: Portal nie pausieren (z. B. Musik, Chat, laufender Upload); bleibt mit allen Tabs geladen. */
  keep?: boolean;
  /** F-19 (V198): aktiven Tab alle n Minuten neu laden (Stufe aus RELOAD_STEPS); fehlt = aus. */
  reload?: number;
  /** F-194: Zoom der Seiten in diesem Portal in Prozent (Stufe aus ZOOM_STEPS); fehlt = 100. */
  zoom?: number;
  /** F-194 Stufe 2: „Breite halten“ – so breit (px) sieht die Seite, der Zoom folgt der Slot-Breite; fehlt = aus. */
  fit?: number;
  /** F-200: Entwickler-Modus – zeigt die echte Größe der Seite in CSS-Pixeln; fehlt = aus. */
  dev?: boolean;
  /** F-200 (Entscheidung Enrico V52): Zoom und „Breite halten“ vor dem Entwickler-Modus – kommen beim Ausschalten zurück */
  devKeep?: { zoom?: number; fit?: number };
  /** F-200 Stufe 2: Werkbank – Gerät (Id aus DEV_DEVICES, fehlt = Slot frei), gedreht, Zoom-Test (fehlt = 100). */
  devView?: DevView;
}

/** F-200 Stufe 2: Einstellung der Entwickler-Leiste eines Portals. */
export interface DevView {
  device?: string;
  turned?: boolean;
  scale?: number;
  /** V199 (F-115): Raster alle 8 Seiten-Pixel über der Seite. */
  grid?: boolean;
  /** V210 (F-200 Untersuchen, Doc V210): Untersuchen-Slot offen mit dieser Ansicht; fehlt = zu. */
  inspect?: 'elements' | 'styles' | 'edit' | 'source' | 'console';
  /** V210: Breite des Untersuchen-Slots als Anteil am Portal (0,25–0,7); fehlt = 0,4. */
  inspectW?: number;
  /** A468: eigene Akzentfarbe (`DEV_COLORS`); fehlt = Grün, im Design „Terminal“ Weiß. Bleibt beim Ausschalten erhalten. */
  color?: import('./dev').DevColor;
}

/** F-116: Space – Lebensbereich mit Name und Farbe. */
export interface Space extends Named {
  color?: string;
  /** V264 (F-116 FS2): Arbeits-Space – „Feierabend“ blendet alles daraus aus; fehlt = privat. */
  work?: true;
  /** A542: ruht bei der Arbeit, das Gegenstück zu `work`; nie beides. Fehlen beide, ist er immer zu sehen. */
  priv?: true;
}

/** F-116: Case – Fall, auf Wunsch in einem Space (A534: `space` '' = ohne Space). */
export interface Case extends Named {
  color?: string;
  space: string;
  /** A539 (F-290): weitere Spaces, in denen der Case auch liegt (Ids aus spheres), nie ohne `space` */
  more?: string[];
  /** V209 (F-64, Doc V209 G7): Portal-Gruppe, die beim Wählen dieses Cases hervorgehoben wird (Id aus deskGroups). */
  group?: string;
  /** A504 (F-290 S9): benannte Portale, die dieser Case zusammen aufruft (Ids aus portalSets). */
  sets?: string[];
  /** A509 (F-117): zu dieser Zeit schlägt sich der Case in der Kopfleiste vor */
  when?: CaseWhen;
  /** A511 (F-117): schlägt sich vor Terminen aus seinen Projekten vor */
  meets?: true;
  /** A533 (F-290, Weg B): Plan mit Slots und Pads, gilt auf allen Geräten; fehlt = gleich große Slots */
  plan?: CasePlan;
  /** A538 (F-290, P12): Projekt, zu dem der Case gehört (Id aus projects); gibt es das nicht mehr, bleibt der Case ohne */
  project?: string;
  /** A541 (F-290, P17): Portale ohne Slot an diesem Case; fehlt = wie für alles eingestellt */
  over?: 'dock' | 'scroll';
}

/** A533 (F-290, P11): Pad im Plan eines Case */
export interface CasePad { sheets: string[]; active?: string; /** Lage als Anteil des Desks */ place?: PadPlace; docked?: true; /** A536: eigener Platz = Blatt von `tree`, fehlt = schwebt */ slot?: string }
/** A533 (F-290, P2): Plätze (Blätter von `tree`) und was in jedem liegt, die vordere Collection zuerst. Ohne `tree` nur Pads */
export interface CasePlan { tree?: Node; slots: Record<string, string[]>; pads?: CasePad[]; /** Platz der Main Stage */ stage?: string; fixed?: true }

/** A509 (F-117): Uhrzeit von–bis (HH:MM) an diesen Wochentagen (0 = Sonntag); `to` vor `from` = über Mitternacht. */
export interface CaseWhen { from: string; to: string; days: number[] }

/** V264 (F-116 FS5): Zeitplan – Feierabend ab `off`, Arbeit ab `on` (HH:MM), freie Wochentage ganz Feierabend (0 = Sonntag). */
export interface WorkPlan {
  off: string;
  on: string;
  free: number[];
}

/** A542: Urlaub von … bis einschließlich (JJJJ-MM-TT), so lange gilt durchgehend Feierabend. */
export interface Vacation { from: string; to: string }

/** V264 (F-116 FS6): Stellung von Hand; `until` = gilt bis zum nächsten Wechsel im Zeitplan (ms), fehlt = bis zum nächsten Umschalten. */
export interface AfterWork {
  off: boolean;
  until?: number;
}

/** V209 (F-64, Doc V209 Option B): benannte Gruppe von Portalen eines Desks; ein Portal darf in mehreren sein. */
export interface PortalGroup extends Named {
  color?: string;
  /** V217 (F-63): Gruppenfarbe auch als voller Rahmen der Portale (fehlt = nur Streifen am Kopf). */
  frame?: boolean;
  /** Portal-Ids in Reihenfolge des Hinzufügens. */
  panels: string[];
}

/** V209 (F-64, G5): Was Portale außerhalb der hervorgehobenen Gruppe tun – blasser, blasser und pausiert, ausgeblendet. */
export type GroupMode = 'dim' | 'pause' | 'hide';

/** F-162: Rahmen- und Akzentfarbe (#rrggbb); was fehlt, erbt. */
export interface Tint {
  frame?: string;
  accent?: string;
}

/** F-30, F-163: Kategorie der Library; ihre Farben gelten für alle Portale dieser Kategorie (Farbregel). */
export interface Category extends Named {
  tint?: Tint;
  /** F-183 Stufe 2: gewähltes Zeichen (Name aus CATEGORY_ICONS); fehlt = Vorschlag nach Name. */
  icon?: string;
}

/** F-128, F-162: Name eines Slots, mit eigenen Farben. */
export interface SlotName extends Named {
  tint?: Tint;
}

/** A503 (F-290, Doc A503): Benanntes Portal mit seinen Seiten. Liegt für sich, damit es geschlossen erhalten bleibt und ein Case es aufrufen kann. */
export interface PortalSet extends Named {
  tint?: Tint;
  /** zugeordnete Lesezeichen (Ids aus bookmarks) */
  sources: string[];
  /** von selbst gemerkte Adressen */
  seen?: string[];
  /** A522: gemerkt ist nur, was zuletzt offen war. Fehlt es, stammt die Liste aus einer älteren Fassung (`tidySeen`) */
  tidy?: true;
  /** entfernte Adressen – kommen nicht von selbst wieder */
  off?: string[];
  /** A508 (F-108): Links aus diesem Portal öffnen sich in jenem benannten Portal (`set:<Id>`) */
  linkTo?: string;
  /** A537 (F-290, P4): Stammplatz, fehlt er, gilt der letzte Slot */
  home?: SetHome;
}
/** A537: Platz `slot` in der Aufteilung `tree`, siehe `homePlace.ts` */
export interface SetHome { tree: Node; slot: string }

/** F-125: Lineal für alle Panels, mit Beschriftung und Strichfarbe (Index in RULER_COLORS). */
export interface RulerSettings {
  on: boolean;
  labels: boolean;
  color: number;
}

/** F-116 (vorbereitet): eine Sphere oder ein Szenario mit Namen. */
export interface Named {
  id: string;
  name: string;
}

/**
 * Eine Area auf der Arbeitsfläche (F-08, F-09). Liegen mehrere Panels darauf, ist sie ein Stapel;
 * `front` ist das sichtbare.
 */
export interface Area {
  id: string;
  panels: string[];
  front: string;
}

/** Anordnung einer Bildschirm-Einstellung: Teilungsbaum (Blätter = Areas) und die Areas selbst. */
export interface Arrangement {
  tree: Node;
  areas: Record<string, Area>;
  /** A532 (F-292): offene Portale ohne Slot, sie liegen im Dock. Reihenfolge = Reihenfolge dort. Fehlt = nichts im Dock */
  dock?: string[];
  /** A533: Wo ein Portal im Dock vorher seinen eigenen Slot hatte. Hat sich sonst nichts geändert, kommt es genau dorthin zurück */
  dockWas?: Record<string, { tree: Node; area: string }>;
  /** A536 (F-290, P11): Plätze (Blätter von `tree`), auf denen statt eines Slots ein Pad fest liegt → Kennung des Pads */
  pads?: Record<string, string>;
}

/** Eine Area für die Anzeige, mit Lage als Anteil der Fläche. */
export interface Slot {
  id: string;
  rect: FRect;
  /** Panels auf der Area, in Reihenfolge. */
  panels: PanelMeta[];
  /** Sichtbares Panel. */
  front: PanelMeta;
}

/**
 * Ein Lesezeichen (F-30). Die Reihenfolge in `Workspace.bookmarks` ist zugleich die Position in
 * der Kategorie (F-31).
 */
export interface Bookmark {
  id: string;
  title: string;
  url: string;
  /** Id aus Workspace.categories; leer = ohne Kategorie. */
  category: string;
  tags: string[];
  note?: string;
  /** F-32: Panels, in deren Sammlung das Lesezeichen fest im Menü steht. */
  panels: string[];
  /** F-185: wer, woher, wann; fehlt bei Sources von vor V29 („Herkunft unbekannt“). */
  origin?: BookmarkOrigin;
  /** F-202: Tabs mit dieser Source pausieren nie. */
  keep?: boolean;
  /** V208 (F-37 Rest): wo die Source aufgeht – fehlt = automatisch nach der Domain (F-43). */
  open?: 'portal' | 'out';
}

/** F-185: Wie eine Source in die Library kam. */
export type OriginVia = 'hand' | 'launcher' | 'import' | 'sample' | 'workspace' | 'note';

export interface BookmarkOrigin {
  via: OriginVia;
  /** Zeitpunkt (ISO 8601). */
  at: string;
  /** Profilname (F-179), später das Konto; fehlt ohne Namen. */
  by?: string;
  /** Lesezeichen-Import: Dateiname; Import der Arbeitsfläche: Gerät. */
  from?: string;
  /** Lesezeichen-Import: Ordnerpfad im Browser („Oben › Unten“). */
  folder?: string;
  /** V295 (Regel „Eine Source zeigt, aus welcher Notiz sie kommt“): Id der Notiz, in der sie verknüpft wurde. */
  note?: string;
}

/** Zustand der Arbeitsfläche, der im Browser gespeichert wird. */
/** A522: Desks eines anderen Geräts, verpackt (Felder aus DESK_FIELDS in deviceDesks.ts und ihre Zeiten) */
export interface DeskSet {
  f: Pick<Workspace, 'panels'> & Partial<Workspace>;
  sync?: SyncStamps;
}
/** A522 (G10): Name eines Geräts. `auto` = vom Gerät vorgeschlagen, `gone` = aus dem Abgleich genommen */
export interface DeviceInfo {
  name: string;
  /** dazugekommen (ms) */
  c: number;
  /** zuletzt geändert (ms) */
  at: number;
  auto?: true;
  gone?: true;
}

export interface Workspace {
  /** A522 (F-278): Gerät, dem die Desks in diesem Stand gehören; fehlt = Stand von vor A522 */
  deskOwner?: string;
  /** A522: Desks der übrigen Geräte (Schlüssel = Kennung des Geräts) */
  deskSets?: Record<string, DeskSet>;
  devices?: Record<string, DeviceInfo>;
  panels: PanelMeta[];
  /**
   * Anordnung je Bildschirm-Einstellung (Schlüssel aus layoutKey). Panels, die dort noch keinen
   * Area haben, bekommen beim Anzeigen eine neue oder landen auf der Area ganz rechts.
   */
  layouts: Record<string, Arrangement>;
  /** Wunsch-Anordnung je Bildschirm-Einstellung (F-05). */
  preferred: Record<string, Arrangement>;
  /** Wahl ein-/zweizeilig je Klasse und Ausrichtung (Schlüssel aus linesKey). */
  lines: Record<string, 1 | 2>;
  /** Laufende Nummer für den Standardnamen neuer Panels. */
  nextNumber: number;
  /** F-116: Spaces (Privat, Firma, Schule …); im Code weiter „spheres“. */
  spheres: Space[];
  /** F-116: Cases, auf Wunsch einem Space zugeordnet; im Code weiter „scenarios“. */
  scenarios: Case[];
  /** Bis A506: Layout → Cases (Schlüssel „Desk|Layout“). Seit A507 nur noch aufbewahrt, nicht mehr benutzt. */
  layoutCases?: Record<string, string[]>;
  /** F-116: gewählter Case je Desk. */
  activeCase?: Record<string, string>;
  /** V264 (F-116 FS1, Dateiformat 18): Space je Desk (Schlüssel = Desk-Id, '' = Main Desk); fehlt = ohne Space (privat, FS8). */
  deskSpaces?: Record<string, string>;
  /** V264 (F-116 FS5): Zeitplan für den Feierabend (abgeglichen); fehlt = nur von Hand. */
  workPlan?: WorkPlan;
  /** A542: eingetragene Urlaube (abgeglichen), nach Beginn sortiert; fehlt = keiner. */
  vacation?: Vacation[];
  /** V264 (F-116 FS6/FS7): Stellung „Arbeit · Feierabend“ von Hand – geräteeigen (DEVICE_FIELDS); fehlt = wie Zeitplan bzw. Arbeit. */
  afterWork?: AfterWork;
  /** V209 (F-64): Portal-Gruppen je Desk (Schlüssel = Desk-Id, '' = Main Desk); fehlt = keine. */
  deskGroups?: Record<string, PortalGroup[]>;
  /** V209 (F-64, G8): hervorgehobene Gruppe je Desk – geräteeigen (DEVICE_FIELDS). */
  groupOn?: Record<string, string>;
  /** V209 (F-64, G5): fehlt = 'dim' (blasser). */
  groupMode?: GroupMode;
  /**
   * F-43: eigene Wahl je Domain, ob sie sich einbetten lässt (true) oder gesperrt ist (false).
   * Geht vor der eingebauten Liste bekannter Sperr-Seiten.
   */
  embed: Record<string, boolean>;
  /** F-30 bis F-32: alle Lesezeichen des Nutzers (Gesamtsammlung). */
  bookmarks: Bookmark[];
  /** F-20: frei angelegte Kategorien, in Reihenfolge. */
  categories: Category[];
  /** F-163: gemerkte Wahl je Domain (ohne „www.“) → Kategorie-Id oder '' (ohne); Vorschlag beim nächsten Portal. */
  siteCategory?: Record<string, string>;
  /**
   * V224 (Doc V224 SN4): eigene Namen für die eingebauten Vorschläge der Sortierhilfe (Schlüssel = eingebauter Name wie
   * „Entwicklung“) → eigener Name, '' = diese Kategorie nie vorschlagen; fehlt = eingebaute Namen.
   */
  sortRename?: Record<string, string>;
  /** F-164: Ids ausgeschalteter Regeln (tint:<Kategorie>, site:<Domain>, ask, offer, collect); fehlt = alle an. */
  rulesOff?: string[];
  /** F-164: eingeschaltete Regeln, die ab Werk aus sind (DEFAULT_OFF, z. B. offer). */
  rulesOn?: string[];
  /** V196 (F-90 Rest, Doc V195 M7/M8, Dateiversion 16): eigene Timer-Regeln; ein/aus über rulesOff (`timer:<id>`). */
  timerRules?: TimerRule[];
  /** F-218 (V91, v8): Schalter A1–A9 und eingeschaltete Wenn-dann-Regeln (nur Abweichungen vom Werk). */
  ruleSet?: RuleSet;
  /** F-125: Lineal (F-15). */
  ruler: RulerSettings;
  /** F-128: Namen der Areas (Stapel). */
  areaNames: SlotName[];
  /** A503 (F-290): benannte Portale mit ihren Seiten; fehlt = keine */
  portalSets?: PortalSet[];
  /** F-60, F-61: Hell/Dunkel und Akzentfarbe. */
  look: Look;
  /** F-161: eigene Farben je Zusatz-Desk (Schlüssel = Id aus windows); fehlt = folgt dem Main Desk. */
  deskLooks?: Record<string, Look>;
  /** F-206 Schritt 10 Inside (V117, PD1–PD10): Desk → gebundenes Projekt (Schlüssel = Desk-Id, '' = Main Desk); optional im Dateiformat 11. */
  deskProjects?: Record<string, DeskBinding>;
  /** F-128: laufende Nummer für den Standardnamen neuer Areas („NewArea 1“ …). */
  nextArea: number;
  /** F-27: Zusatzfenster („Fenster 2“ …); das Hauptfenster steht nicht in der Liste. */
  windows: Named[];
  /**
   * F-28: zuletzt genutzte Bildschirm-Einstellung je Fenster (Schlüssel '' = Hauptfenster, Wert aus
   * layoutKey). Damit lassen sich die Areas eines anderen Fensters als Ziel anbieten.
   */
  winSetup: Record<string, string>;
  /** A523 (F-290, M7): je Desk der Slot, in dem eine Collection zuletzt lag (Desk-Id → Collection → Slot); geräteeigen (DEVICE_FIELDS). */
  setSlots?: Record<string, Record<string, string>>;
  /** F-24: zuletzt geschlossene Portale und Tabs, neueste zuerst, je Desk höchstens CLOSED_MAX. */
  closed?: Closed[];
  /** F-29 Rest: eigene Grenzen der Fokusanzeige; fehlt = Voreinstellung FOCUS_RULE. */
  focus?: FocusRule;
  /** F-51: benannte Layouts je Desk (Schlüssel '' = Main Desk); fehlt = nur die aktuelle Belegung. */
  deskLayouts?: Record<string, DeskLayouts>;
  /** V265 (F-116 Schritt 3, FS9): eigene Case-Vorlagen (Space, Case, benannte Portale mit Adressen, Gruppe). */
  caseTemplates?: CaseTemplate[];
  /** F-179: lokales Profil (Name, Kennfarbe, Begrüßung); fehlt = Voreinstellung. */
  profile?: Profile;
  /**
   * V309 (Vorschlag b): Merker der Prüfliste (welche Punkte schon einmal angelegt wurden, Stand der Texte) – liegt am
   * Arbeitsstand, damit er mit ihm gespeichert, gesichert und abgeglichen wird (vorher nur je Gerät im Browser).
   */
  pruef?: { view: boolean; nrs: number[]; rev?: number; again?: number[]; weg?: number[] };
  /** F-278 (V333): Änderungszeit je Eintrag und Feld (`_` = Eintrag) und Löschvermerke je Liste – für das Zusammenführen im Abgleich */
  sync?: SyncStamps;
  /** F-06: Minuten, nach denen Verdecktes pausiert; 0 = nie; fehlt = PAUSE_DEFAULT. */
  pause?: number;
  /** F-06 Stufe 2: Minuten, nach denen ein sichtbares, unbenutztes Portal pausiert; 0 = nie; fehlt = SHOWN_DEFAULT. */
  pauseShown?: number;
  /** F-189: Suchmaschine für „Im Web suchen“ (Id aus ENGINES); fehlt = Google. */
  engine?: string;
  /** F-206: alle Notizen (eigene Objekte, unabhängig von Tabs); fehlt = keine. */
  notes?: Note[];
  /** F-206: Ansichten (Notizblock, To-do, Kanban, Eisenhower), die Notizen nur anordnen; fehlt = keine. */
  noteViews?: NoteView[];
  /** V189 (F-248/F-148): Dokumente (Word, Excel, PDF, Bild, Text) – nur Verweise, Inhalt im Gerätespeicher (docs.ts). */
  docs?: DocFile[];
  /** V313 (F-275): eigene Farben je Dokumentart (Word, Excel …); fehlt = Standard (docLook.ts). */
  docColors?: Partial<Record<DocFile['kind'], string>>;
  /** F-206 (v8): Pads je Desk; fehlt = keine. */
  pads?: Pad[];
  /** F-206 (v8): Pad-Plätze und Dock je Desk – geräteeigen (DEVICE_FIELDS). */
  padDesks?: Record<string, PadDesk>;
  /** F-206 (v8): Projekte; fehlt = keine. */
  projects?: Project[];
  /** F-206 (v8): Personen, Teams, Rollen; fehlt = keine. */
  persons?: Person[];
  /** V187 (S): Stechuhr – Tage je Person; nur dieses Gerät (DEVICE_FIELDS). */
  clock?: ClockDay[];
  /** V187 (Z16): ab wann eine Abweichung Plan/Ist groß ist (Prozent und Stunden); fehlt = 20 % und 2 h. */
  devLimit?: { pct: number; h: number };
  /** F-206 (v8): Notes & Docs Desk, Board, Main Stage je Desk ('' = Main Desk). */
  deskNotes?: Record<string, DeskNotes>;
  /** F-206 (v8): gewählte Darstellungen des Projektfokus; fehlt = alle (Werk, V96 `focusViewsOf`). */
  focusViews?: FocusView[];
  /** V88 (BL1): eigene Board-Vorlagen (Spalten ohne Karten); mitgelieferte stehen im Code (BUILTIN_TEMPLATES). */
  boardTemplates?: BoardTemplate[];
  /** F-221 (V102, Dateiformat 11, FB11): Feedback – Fehler, Wünsche, Fragen, Lob; fehlt = keine. */
  feedback?: Feedback[];
  /** V334 (P-01 B4): Themen der Rückmeldungen mit Paarvergleich. */
  topics?: FeedbackTopic[];
  /** F-221 (FB12): `askEase: false` = „War das Melden einfach?“ nicht mehr fragen. */
  feedbackPrefs?: { askEase?: false };
  /**
   * F-220 (R2/R5, Dateiformat 11): eigene Ordnung je Umschalt-Rad (Schlüssel = Id des Rads) – angeheftete
   * Einträge, ausgeblendete Einträge, „Automatisch ordnen“ aus. Abgeglichen; die Zählung der Nutzung (R1)
   * liegt je Gerät außerhalb der Arbeitsfläche.
   */
  wheels?: Record<string, WheelPrefs>;
  /** F-222 (V103, Dateiformat 11, N1/N11): Entscheidungen per Nutzwertanalyse, frei oder am Projekt; fehlt = keine. */
  decisions?: Decision[];
  /** F-226 (G4): eigene Formular-Vorlagen (die Vorlage „GPM Level D“ ist eingebaut). */
  formTemplates?: FormTemplate[];
  /** V155 (F-236 G2): gespeicherte Layout-Vorlagen ohne Projekt – nur die Abweichungen von „Report ColorGentlemen“. */
  layoutTemplates?: { id: string; name: string; rules: Partial<import('./layoutRules').LayoutRules> }[];
  /** F-206 Schritt 10 (V116, K7): Arbeitskalender für alle Projekte – Feiertage nach Bundesland, eigene freie Tage; fehlt = Mo–Fr. */
  calendar?: WorkCalendar;
  /**
   * V122 (F-231 K4, T4): gemeinsame Tag-Farben für alle Notizen – Tag-Name → Farbe (Id aus TAG_COLORS, auch Trello-Stufe
   * wie „green_dark“). Ein Eintrag ohne Notiz ist ein angelegter, noch unbenutzter Tag. Fehlt = alle Tags ohne Farbe.
   */
  tagColors?: Record<string, string>;
}

/** K7 (V116): Arbeitskalender. `region` = Bundesland (`DE` = nur bundesweite Feiertage). */
export interface WorkCalendar {
  region?: import('./calendar').Region;
  free?: { day: string; name?: string }[];
}

/** F-220 (R2): Einstellung eines Umschalt-Rads; fehlt ein Feld = Werk. */
export interface WheelPrefs {
  /** angeheftete Einträge in eigener Reihenfolge (Ids), stehen vorn */
  pinned?: string[];
  /** ausgeblendete Einträge („Rad belegen …“) */
  hidden?: string[];
  /** Schalter „Automatisch ordnen“, nur wenn er vom Werk abweicht (Cockpit ab Werk aus, A531; sonst an) */
  auto?: boolean;
  /** letzte gezeigte Reihenfolge (R1: neu geordnet nur beim Öffnen) */
  order?: string[];
}

/** F-221 (FB2): Art der Meldung. */
export type FeedbackKind = 'bug' | 'wish' | 'question' | 'praise';
/** F-221 (FB8): Zustand – Spalten des Feedback-Boards. */
/** V334 (P-01 B3): 'replied' = „Zurückgemeldet“ – der Geber hat erfahren, was aus seiner Rückmeldung wurde. */
export type FeedbackState = 'new' | 'seen' | 'planned' | 'done' | 'dropped' | 'replied';
/** F-221 (FB3): Schweregrad – stört kaum · behindert · blockiert. */
export type FeedbackSeverity = 'minor' | 'hinders' | 'blocks';

/** F-221 (FB5/FB6): Ort des Geschehens – automatisch, nichts aus Notizen oder Seiten. */
export interface FeedbackPlace {
  /** Ansicht, z. B. „Desk“, „Cockpit › Kanban“, „Projekt › Gantt“ */
  view?: string;
  /** Modus, z. B. „Desk“, „Notizen“, „Projekte“ */
  mode?: string;
  /** offenes Menü oder Fenster, z. B. „⚙︎ Einstellungen“ */
  menu?: string;
  /** Desk ('' = Main Desk) */
  desk?: string;
  /** V293 (Enrico: „etwas anklicken wie in der Tour“): gezeigte Stelle – Name des angeklickten Elements, z. B. „Rad Arbeitsweise“ */
  spot?: string;
}

/** F-221 (FB6): Umgebung – automatisch. */
export interface FeedbackEnv {
  /** App-Stand, z. B. „V102“ */
  version?: string;
  /** Gerät, z. B. „Mac“, „iPhone“ */
  device?: string;
  /** Browser, z. B. „Safari 18“ */
  browser?: string;
  /** Bildschirm „1440 × 900“ */
  screen?: string;
  /** Fenster „1280 × 800“ */
  window?: string;
}

/** F-221 (FB9): Vermerk zur Weiterverarbeitung. */
export interface FeedbackMark {
  /** ISO-Zeitpunkt */
  at: string;
  /** V106 (F-225 P9): 'to' = weitergegeben an eine andere Instanz */
  kind: 'note' | 'decision' | 'ref' | 'fixed' | 'state' | 'to';
  text: string;
  /** Person-Id oder Name */
  by?: string;
}

/** F-221 (FB11): eine Meldung – Problemstellung in zwei Stufen (FB3). */
/** F-225 (V106, P4): eigenes Feld im Formular eines Projekts. */
export type FeedbackFieldType = 'text' | 'number' | 'date' | 'choice' | 'bool';
export interface FeedbackFieldDef {
  id: string;
  name: string;
  type: FeedbackFieldType;
  /** nur „Auswahl“: die Möglichkeiten */
  options?: string[];
  required?: boolean;
}
/** F-225 (P4/P5): Formular für Projektmeldungen – Felder aus, Pflichtfelder, eigene Felder, Arten umbenannt. */
export interface FeedbackFormRaw {
  off?: string[];
  required?: string[];
  custom?: FeedbackFieldDef[];
  kinds?: Partial<Record<FeedbackKind, string>>;
}

export interface Feedback {
  id: string;
  kind: FeedbackKind;
  title: string;
  state: FeedbackState;
  /** F-225 (V105, P2): Projektmeldung – Id des Projekts; fehlt = Meldung an E-Sources */
  project?: string;
  /** F-225 (P3): Empfänger – Id der Instanz (Rolle) im Projekt */
  to?: string;
  /** F-225 (V106, P4): Werte der eigenen Felder des Projekts (Schlüssel = Id des Felds) */
  extra?: Record<string, string | number | boolean>;
  /** ISO-Zeitpunkt der Meldung */
  at: string;
  /** ISO-Zeitpunkt der letzten Änderung */
  changed?: string;
  place?: FeedbackPlace;
  env?: FeedbackEnv;
  // Stufe 2 „Ausarbeiten“ – alles freiwillig
  /** Anlass & Kontext: was passiert bzw. fehlt */
  what?: string;
  /** Fehler: Schritte zum Nachstellen */
  steps?: string;
  /** Fehler: erwartet */
  expected?: string;
  /** Fehler: tatsächlich */
  actual?: string;
  /** wer oder was betroffen ist */
  affected?: string;
  /** Umgehung, falls bekannt */
  workaround?: string;
  /** Lösungsansatz: Ziele */
  goals?: string;
  /** Lösungsansatz: Nicht-Ziele */
  nonGoals?: string;
  /** Relevanz */
  severity?: FeedbackSeverity;
  /** Folgen (Relevanz) */
  impact?: string;
  /** Hypothese / Vermutung */
  guess?: string;
  /** „noch offen: …“ */
  open?: string;
  /** Bezug Lastenheft, z. B. „F-206“ */
  refs?: string[];
  /** ähnliche Meldungen (Ids) */
  related?: string[];
  /** Bilder (Schlüssel im Bildspeicher wie Notizbilder, nur auf dem Gerät) */
  pics?: string[];
  /** FB12: „War das Melden einfach?“ 1–5 */
  ease?: 1 | 2 | 3 | 4 | 5;
  /** FB9: Entscheidung */
  decision?: string;
  /** FB9: „behoben in Vxx“ */
  fixedIn?: string;
  /** FB9: Vermerke */
  marks?: FeedbackMark[];
  /** F-225 P8 (V107, R7): wurde zu Risiko bzw. Änderungsantrag (Notiz-Id) */
  /** F-225 P8 (R7) – V108 (F-222 E2): auch 'decision', dann ist `note` die Id der Entscheidung. */
  became?: { note: string; type: 'risk' | 'change' | 'decision' };
  /** V334 (P-01 B1): Absender – Id einer Person aus dem Cockpit „Personen“ (ihr Kunde steht an der Person). */
  from?: string;
  /** V334 (P-01 B2): „Wie wahrscheinlich empfehlen Sie uns weiter?“ 0–10 (NPS). */
  nps?: number;
  /** V334 (P-01 B4): Thema (Id aus `Workspace.topics`). */
  topic?: string;
  /** V334 (P-01 B3): Rückmeldung an den Geber – Text und ISO-Zeitpunkt; mit ihr wird der Zustand „Zurückgemeldet“. */
  reply?: { text: string; at: string };
}

/**
 * V334 (P-01 B4): Thema, an dem Rückmeldungen hängen. Themen werden paarweise verglichen (2 · 1 · 0 wie F-222).
 * Jedes Paar steht genau einmal – am jüngeren Thema (`vs`: Punkte dieses Themas gegen das ältere, 2 = wichtiger).
 * So braucht ein neues Thema nur n−1 Vergleiche, und der Abgleich (F-278) führt je Thema zusammen.
 */
export interface FeedbackTopic {
  id: string;
  name: string;
  /** ISO-Zeitpunkt des Anlegens – bestimmt, an welchem Thema ein Paar steht. */
  at: string;
  /** Punkte gegen ältere Themen (Id → 0 · 1 · 2). */
  vs?: Record<string, 0 | 1 | 2>;
  /** Rang vor der letzten Vergleichsrunde (1 = oben) – für die Pfeile ↑↓. */
  was?: number;
  /** Eisenhower als zweite Sicht. */
  urgent?: boolean;
  important?: boolean;
}

/** V88 (BL1): Spalte einer Board-Vorlage – Name, Bedeutung, WIP-Limit, ohne Karten. */
export interface TemplateColumn {
  name: string;
  state: ColState;
  wip?: number;
  /** V126 (F-231 K11): Spaltenfarbe. */
  color?: string;
}

/** V88 (BL1): Board-Vorlage für neue Kanban-Boards (wie Trello-Vorlagen). */
export interface BoardTemplate {
  id: string;
  name: string;
  cols: TemplateColumn[];
  /** Regel „Abnahme nötig“. */
  review?: boolean;
}

/**
 * F-206: Zustand einer Notiz. „wartet“ kommt auch von selbst (offener Vorgänger, „nicht beginnen
 * vor“) – das rechnet stateOf aus; gespeichert ist nur die eigene Wahl.
 */
export type NoteState = 'open' | 'waiting' | 'doing' | 'review' | 'done' | 'archived';

/**
 * F-206 (Datenmodell V65, M3): Anordnungsbeziehung nach ICB4 – EA Normalfolge (Ende → Anfang),
 * AA Anfangsfolge, EE Endfolge, AE Sprungfolge. Jede plant den Termin; „wartet darauf“ sperrt
 * zusätzlich den Beginn des Nachfolgers. Bis v7: `kind: 'done'` = EA + wartet, `'date'` = EA.
 */
export type NoteRel = 'EA' | 'AA' | 'EE' | 'AE';

export interface NoteLink {
  /** Id der Vorgänger-Notiz. */
  id: string;
  rel: NoteRel;
  /** Zeitabstand in Tagen (auch negativ); fehlt = 0. */
  lag?: number;
  /** Nachfolger darf erst beginnen, wenn die Bedingung erfüllt ist; fehlt = nur Terminplanung. */
  wait?: boolean;
}

/** F-206 (V65): Stelle in einer Quelle – alles optional, eine Angabe genügt. */
export interface SourceSpot {
  /** Zeitmarke in Sekunden (Video, Audio). */
  time?: number;
  /** Abschnitt: Anker (#…) oder Text. */
  section?: string;
  /** PDF-Seite (ab 1). */
  page?: number;
  /** V312 (F-274): Textstelle aus einer Markierung – `section` ist der Anfang, `to` das Ende einer langen Stelle; springt per Textfragment. */
  quote?: true;
  to?: string;
}

/**
 * F-206 (V65): Verbindung zu einer Source (n:m, nur an Note, Sheet bzw. Projekt gespeichert).
 * Titel und Adresse als Kopie – bleibt die Source gelöscht, steht hier „Quelle gelöscht“.
 */
export interface SourceLink {
  /** Id der Source (Bookmark). */
  id: string;
  title: string;
  url: string;
  at?: SourceSpot;
}

/** F-206 (V65, M1): Arten nach ICB4; fehlt = gewöhnliche Note (Gedanke, Task, Reminder). */
export type NoteType = 'requirement' | 'risk' | 'stakeholder' | 'procurement' | 'change' | 'minutes';

/** F-225 P8 (V107, R2): Strategie gegen ein Risiko (ICB4 Chancen und Risiken). */
export type RiskStrategy = 'avoid' | 'reduce' | 'transfer' | 'accept';
/** F-225 P8 (R2): Zustand eines Risikos. */
export type RiskState = 'open' | 'doing' | 'occurred' | 'closed';
/** Stufe 1–5 (Eintrittswahrscheinlichkeit bzw. Auswirkung). */
export type RiskLevel = 1 | 2 | 3 | 4 | 5;
/** F-225 P8 (V107, R2): Risiko nach ICB4 – Titel/Text der Notiz = Bezeichnung und Beschreibung. */
export interface NoteRisk {
  /** R8: laufende Nummer je Projekt (R-1, R-2 …) */
  no: number;
  cause?: string;
  event?: string;
  effect?: string;
  /** Eintrittswahrscheinlichkeit 1–5 */
  p?: RiskLevel;
  /** Auswirkung 1–5 */
  i?: RiskLevel;
  strategy?: RiskStrategy;
  measure?: string;
  /** Risikoeigner (Person-Id) */
  owner?: string;
  state?: RiskState;
  /** R7: entstanden aus Meldung (Feedback-Id) */
  from?: string;
  /** R6: Vorgang für die Maßnahme (Notiz-Id) */
  task?: string;
  /** F-226 (G6): Chance statt Risiko (fehlt = Risiko). */
  chance?: boolean;
  /** F-226 (G5): Eintrittswahrscheinlichkeit in Prozent (0–100) – gesetzt rechnet sich `p` daraus. */
  ew?: number;
  /** F-226 (G5): Tragweite in Euro – gesetzt (mit Budget) rechnet sich `i` daraus. */
  impact?: number;
  /** F-226 (L4): Maßnahmen präventiv bzw. korrektiv mit Kosten und Beschluss. */
  measures?: RiskMeasure[];
}
/** F-226 (L4): Maßnahme gegen ein Risiko bzw. für eine Chance. */
export interface RiskMeasure {
  id: string;
  /** präventiv (vorher) oder korrektiv (wenn es eintritt) */
  kind: 'prev' | 'corr';
  text: string;
  /** Kosten der Maßnahme in Euro */
  cost?: number;
  /** beschlossen */
  decided?: boolean;
  /** EW in % nach der Maßnahme */
  ewAfter?: number;
  /** Tragweite in € nach der Maßnahme */
  impactAfter?: number;
}
/** F-225 P8 (R4): Zustand eines Änderungsantrags. */
export type ChangeState = 'asked' | 'review' | 'approved' | 'rejected' | 'parked';
/** F-225 P8 (V107, R4): Änderungsantrag (Change Request) nach ICB4. */
export interface NoteChange {
  /** R8: laufende Nummer je Projekt (Ä-1, Ä-2 …) */
  no: number;
  /** Begründung */
  why?: string;
  /** Auswirkung auf den Termin in Arbeitstagen (+ später, − früher) */
  days?: number;
  /** Auswirkung auf die Kosten in Euro */
  cost?: number;
  /** Auswirkung auf die Leistung (Qualität) */
  perf?: string;
  /** Auswirkung auf den Umfang (Scope) */
  scope?: string;
  /** beantragt von (Person-Id oder Name) */
  by?: string;
  /** entscheidet – Id der Instanz im Projekt (ab Werk Lenkungskreis) */
  decider?: string;
  state?: ChangeState;
  /** Entscheidung: ISO-Zeitpunkt, Begründung, wer */
  decided?: { at: string; text?: string; who?: string };
  from?: string;
  task?: string;
}

/** F-206 (V65): Plan- und Istwert (Aufwand in Stunden, Kosten in Euro). */
/** F-107 (V186, T7): ein Zeiteintrag – Tag ('' = alter Ist-Wert ohne Tag), Minuten (von Hand auch negativ), Herkunft. */
/**
 * V196 (F-90 Rest, Doc V195 M7): eigene Timer-Regel. `streak` = nach `n` Minuten Fokus ohne Pause ein Hinweis an der Uhr;
 * `every` = nach jeder `n`-ten Fokus-Phase die lange Pause. `for` = nur Fokus-Timer bzw. nur gemeinsamer Timer (fehlt = beide).
 */
export interface TimerRule {
  id: string;
  kind: 'streak' | 'every';
  n: number;
  for?: 'focus' | 'team';
}

export interface TimeEntry {
  day: string;
  min: number;
  src: 'timer' | 'hand';
  /** V187 (Z4): wer gebucht hat (Person-Id); fehlt = das eigene Profil. */
  person?: string;
}

/** V187 (S, Z10): Stempel der Stechuhr – Kommen, Pause, Weiter, Gehen (Uhrzeit HH:MM). */
export type StampKind = 'in' | 'pause' | 'back' | 'out';
export interface Stamp {
  k: StampKind;
  t: string;
  /** Z20: nachträglich gestempelt oder geändert. */
  edited?: true;
}
/** Z20: Verlauf einer Änderung (from fehlt = nachgetragen, to fehlt = gelöscht). */
export interface ClockEdit {
  at: number;
  k: StampKind;
  from?: string;
  to?: string;
}
/** V187 (S): ein Tag der Stechuhr einer Person (nur dieses Gerät, DEVICE_FIELDS). */
export interface ClockDay {
  person: string;
  day: string;
  stamps: Stamp[];
  edits?: ClockEdit[];
}

export interface PlanActual {
  plan?: number;
  actual?: number;
}

/** F-206 (V65): Erinnerung einer Note (dann ein Reminder). */
/** V287 (F-271): Wiederholung einer Aufgabe – täglich, an Arbeitstagen (Mo–Fr), wöchentlich, monatlich, jährlich. */
export type NoteRepeat = 'day' | 'workday' | 'week' | 'month' | 'year';

export interface NoteRemind {
  /** Zeitpunkt (ISO 8601). */
  at: string;
  repeat?: 'day' | 'week' | 'month' | 'year';
  /** Geschlummert bis (ISO 8601). */
  snooze?: string;
}

/** F-206 (V65): Abnahmekriterium (Prüfliste). */
export interface NoteCheck {
  text: string;
  ok?: boolean;
  /** F-226 Stufe 2 (V113, L11): Termin der Abnahme (JJJJ-MM-TT). */
  due?: string;
  /** L11: Leistung von (Rolle, Person oder Firma, frei). */
  by?: string;
  /** L11: Abnahme durch. */
  acceptor?: string;
  /** L11: Prüfdokument. */
  doc?: string;
}

/** F-206: Eintrag der Spur (Zeitleiste einer Notiz). */
export type NoteEventKind =
  | 'created'
  | 'edited'
  | 'state'
  | 'parent'
  | 'link'
  | 'unlink'
  | 'placed'
  | 'moved'
  | 'removed'
  | 'delegated'
  | 'forwarded'
  | 'attached'
  | 'restored'
  /** V122 (F-231 K7, T5): Kommentar – Text in `text`, eigene Id in `id` */
  | 'comment';

export interface NoteEvent {
  /** Zeitpunkt (ms seit 1970). */
  at: number;
  what: NoteEventKind;
  /** Profilname (F-179), später das Konto; fehlt ohne Namen. */
  by?: string;
  /** Kurzer Zusatz, z. B. neuer Zustand oder Name der Ansicht. */
  detail?: string;
  /** V122 (F-231 K7): nur bei `comment` – Id, Text (mit @Person), zuletzt bearbeitet, Id der Trello-Aktion (Rundlauf). */
  id?: string;
  text?: string;
  edited?: number;
  ref?: string;
  /** V304 (Doc V303 C3, G2): nur bei `comment` – gelesen je Person (Person-Id → ms). Fehlt das Feld (alter Stand),
   *  gilt der Kommentar als gelesen; neue Kommentare tragen mindestens die Person, die ihn geschrieben hat. */
  seen?: Record<string, number>;
  /** V304 (C3/C5): nur bei `comment` – Erwähnung erledigt je Person (Person-Id → ms). */
  done?: Record<string, number>;
}

/** F-206: Anhang – Datei (liegt nur auf dem Gerät), andere Notiz oder Source.
 *  F-215 (V79, Entscheidung T1): `audio` = Tonaufnahme einer Sprachnotiz; der Ton liegt nur auf dem Gerät, auf dem
 *  er aufgenommen wurde (IndexedDB, Schlüssel `ref`), abgeglichen wird nur dieser Verweis. */
export interface NoteAttachment {
  /** V143 (F-238 Handschrift): `ink` = handschriftliche Notiz; die Striche liegen nur auf dem Gerät (IndexedDB
   *  `esource.ink`, Schlüssel `ref`), abgeglichen werden Verweis, Größe und umgewandelter Text. */
  /** V189 (F-248): `doc` = Verweis auf ein Dokument (Id aus Workspace.docs); `file` nur noch beim Laden alter Stände
   *  (wird dort zu `doc`, docs.ts `adoptFiles`). */
  kind: 'file' | 'doc' | 'note' | 'source' | 'audio' | 'ink';
  /** Id der Notiz bzw. Source; bei Dateien und Ton eine Id im Gerätespeicher. */
  ref: string;
  name?: string;
  /** Ton: Länge in Sekunden. */
  dur?: number;
  /** Ton: aufgenommen am (ISO 8601). */
  at?: string;
  /** Ton: Gerät, auf dem er liegt (z. B. „Mac · Chrome“). */
  dev?: string;
  /** Ton: Format (z. B. audio/webm). */
  mime?: string;
  /** Handschrift: Größe der Schreibfläche in Punkten. */
  w?: number;
  h?: number;
  /** Handschrift: umgewandelter bzw. dazugeschriebener Text (Textalternative, Suche). */
  text?: string;
}

/** V124 (F-231 K6): Titelbild einer Karte. Entweder `color` (Trello-Farbe, ohne Stufe) oder `img` (Schlüssel im
 *  Bildspeicher des Geräts, wie `es-img:`); `size: 'full'` = ganzflächig, fehlt = klein (Trello „normal“). */
export interface NoteCover {
  color?: string;
  img?: string;
  size?: 'full';
}

/** V125 (F-231 K8): Art eines eigenen Felds wie Trello „Custom Fields“ (Trello `checkbox` = `check`). */
export type CardFieldType = 'text' | 'number' | 'date' | 'list' | 'check';
/** V125 (F-231 K8): Wahl eines Auswahl-Felds mit optionaler Farbe (Tag-Farben). */
export interface CardFieldOption {
  id: string;
  name: string;
  color?: string;
}
/** V125 (F-231 K8): eigenes Feld eines Boards; `onCard` = auf der Karte vorn zeigen (Trello `display.cardFront`). */
export interface CardFieldDef {
  id: string;
  name: string;
  type: CardFieldType;
  options?: CardFieldOption[];
  onCard?: true;
}
/** V125 (F-231 K8): Wert eines eigenen Felds – Text, Zahl, Datum (JJJJ-MM-TT), Id der Wahl bzw. `true` (angehakt). */
export type CardFieldValue = string | number | true;

/** F-206: Wie eine Notiz entstand (wie BookmarkOrigin). */
/** F-260 (V245, ZP2): Herkunftsvermerk einer Kopie aus einem anderen Projekt. */
export interface CopiedFrom {
  project: string;
  name: string;
  at: number;
  note?: string;
}

export interface NoteOrigin {
  via: 'hand' | 'quick' | 'voice' | 'ink' | 'slot' | 'import';
  /** Zeitpunkt (ISO 8601). */
  at: string;
  by?: string;
  /** Slot-Datei oder Import: Gerät bzw. Dateiname. */
  from?: string;
}

/** F-206: eine Notiz – Gedanke, Aufgabe oder Erinnerung. */
/** F-278 (V333): Zeitstempel für das Zusammenführen (merge.ts). */
export interface SyncStamps {
  t?: Record<string, Record<string, Record<string, number>>>;
  gone?: Record<string, Record<string, number>>;
}

export interface Note {
  id: string;
  /** Titel; leer = Vorschlag aus der ersten Zeile (titleOf). */
  title: string;
  /** Text mit Markdown-Zeichen. */
  text: string;
  /** Eigene Wahl; „wartet“ von selbst rechnet stateOf aus. */
  state: NoteState;
  /** Grund bei „wartet“ von Hand. */
  waitReason?: string;
  /** Eltern-Notiz (genau eine); Unter-Notizen stehen in der Reihenfolge von Workspace.notes. */
  parent?: string;
  /** Vorgänger (Netzplan); Nachfolger ergeben sich daraus. */
  after?: NoteLink[];
  /** Spur, älteste zuerst, höchstens TRAIL_MAX. */
  trail: NoteEvent[];
  /** V132 (F-231 K10d, B8): wer die Karte beobachtet (Profilnamen, ohne Namen „ich“) – watch.ts. */
  watch?: string[];
  category?: string;
  tags?: string[];
  origin?: NoteOrigin;
  important?: boolean;
  urgent?: boolean;
  attach?: NoteAttachment[];
  /**
   * Delegiert an: Name (Anzeige) und Person (Id aus Workspace.persons, ab v8) oder Board (Id einer
   * Ansicht).
   */
  delegated?: { to: string; person?: string; view?: string };
  /** Weitergeleitet (neueste zuletzt). */
  forwarded?: { at: number; to: string }[];
  /** F-278 (V333, Z3): Text der anderen Seite, wenn beide Geräte die Notiz seit dem letzten Abgleich geändert haben */
  alt?: { text: string; title?: string; at: number; from: string };
  /** „nicht beginnen vor“ (Datum JJJJ-MM-TT). */
  notBefore?: string;
  /** „fällig am“ (Datum JJJJ-MM-TT). */
  due?: string;
  /** V121 (F-231 K5): Uhrzeit zu „fällig“ (HH:MM, 24 h); fehlt = ganztägig (Ende des Tages). */
  dueTime?: string;
  /** V121 (F-231 K1): Kartenvorlage (wie Trello „Card template“) – „+ Karte aus Vorlage“ kopiert sie. */
  template?: true;
  /** V124 (F-231 K6): Titelbild wie Trello „Cover“ – Farbe oder Bild, klein oder ganzflächig (covers.ts). */
  cover?: NoteCover;
  /** V125 (F-231 K8): Werte der eigenen Felder des Boards (Feld-Id → Wert, cardFields.ts). */
  fields?: Record<string, CardFieldValue>;
  /** V125 (F-231 K8): Stimmen wie Trello „Votes“ – Ids der Personen, die für die Karte gestimmt haben. */
  votes?: string[];
  /** V65: Art nach ICB4 (M1). */
  type?: NoteType;
  /** F-225 P8 (V107, R2): Angaben als Risiko (nur bei `type: 'risk'`). */
  risk?: NoteRisk;
  /** F-225 P8 (V107, R4): Angaben als Änderungsantrag (nur bei `type: 'change'`). */
  change?: NoteChange;
  /** V65: Projekt (Id aus Workspace.projects). */
  project?: string;
  /** V264 (F-116): eigener Space ('' = bewusst ohne); fehlt = erbt von Projekt, Eltern-Notiz bzw. Sheet. */
  space?: string;
  /** V65: zuständig (Id aus Workspace.persons). */
  assignee?: string;
  /** V65: Aufwand in Stunden (Punkte rechnet das Projekt um). */
  effort?: PlanActual;
  /** F-107 (V186): Zeiteinträge (Fokus-Timer, von Hand); `effort.actual` = ihre Summe in Stunden. */
  timeLog?: TimeEntry[];
  /** V65: Kosten in Euro. */
  cost?: PlanActual;
  /** V65: Meilenstein (Dauer 0). */
  milestone?: boolean;
  /** F-104 Scrum (V212, S3): Sprint (Id aus Project.sprints); fehlt = Product Backlog. */
  sprint?: string;
  /** F-104 (S4): Story Points (Fibonacci-Vorschläge, freie Zahl erlaubt). */
  storyPoints?: number;
  /** F-226 (G8): Phase (Id aus Project.phases). */
  phase?: string;
  /** F-226 (G7): Einsatz mehrerer Ressourcen mit Plan-Stunden; Kosten aus dem Stundensatz, Hand-Eingabe geht vor. */
  use?: NoteUse[];
  /** F-226 (Kap. 7/8.3, ICB4 4.5.3): Ergebnisse bzw. Lieferobjekte eines Meilensteins oder Arbeitspakets. */
  results?: string[];
  /** F-226 (ICB4 4.5.9): Angaben zur Beschaffung (nur bei `type: 'procurement'`). */
  procure?: NoteProcure;
  /** F-226 Stufe 2 (V113, L17): Arbeitspaket-Beschreibung nach GPM 8.3. */
  wp?: NoteWp;
  /**
   * F-206 Schritt 10 (V100, K1): Dauer in Arbeitstagen (Mo–Fr, K7), ganze Tage ab 0. Fehlt = Abstand
   * „nicht beginnen vor“ bis „fällig am“, sonst 1 Tag; Meilenstein = 0 (`durationOf` in schedule.ts).
   */
  duration?: number;
  /** F-206 Schritt 10 (V100, K2): manuell geplant (wie MS Project); fehlt = automatisch nach den Vorgängern. */
  manual?: boolean;
  remind?: NoteRemind;
  /** V287 (F-271): wiederkehrende Aufgabe – beim Erledigen rückt „fällig“ auf den nächsten Termin (repeat.ts). */
  repeat?: NoteRepeat;
  /** A526 (F-271): letzter möglicher Tag der Wiederholung (JJJJ-MM-TT); fehlt = ohne Ende. */
  repeatEnd?: string;
  /** F-215 (V72, E2): Ort der Erinnerung – freier Text, vorerst nur angezeigt. */
  place?: string;
  /** V65: Abnahmekriterien. */
  accept?: NoteCheck[];
  /** V65: verknüpfte Sources mit Stelle. */
  sources?: SourceLink[];
  /**
   * F-213 (V68): Entwurf – Änderungen, die erst „Speichern“ übernimmt. Liegt an der Note in der Library
   * (mit Gist-Abgleich), damit er später als „vorläufig“ im Projektfokus erscheinen kann (S10).
   */
  draft?: NoteDraft;
  /** F-213: Note wurde noch nie gespeichert (neu im Pad); „Verwerfen“ entfernt sie ganz. */
  unsaved?: boolean;
  /** V118 (F-230 Option C): mitgeführte Fremddaten aus einem Import (unbekannte Task-Elemente, Zuordnungen). */
  foreign?: ForeignBag;
  /** F-260 (V245, ZP2): Kopie aus einem anderen Projekt – Herkunft (Projekt-Id, Name zur Zeit der Kopie, Zeitpunkt, Original-Notiz). */
  copiedFrom?: CopiedFrom;
  created: number;
  changed: number;
}

/** F-213 (V68): Felder, die ein Entwurf ändern kann (S9: alles in der Note). */
export type NoteDraftField = 'title' | 'text' | 'state' | 'waitReason' | 'important' | 'urgent' | 'notBefore' | 'due' | 'dueTime' | 'repeat' | 'repeatEnd' | 'remind' | 'place' | 'assignee' | 'effort';
/** F-213: Entwurf; `null` = Feld beim Speichern entfernen. */
export interface NoteDraft {
  fields: { [K in NoteDraftField]?: Note[K] | null };
  at: number;
  by?: string;
}

/** F-206: Arten von Ansichten; Scrum kommt später. */
export type NoteViewKind = 'block' | 'todo' | 'kanban' | 'eisenhower';

export interface NoteColumn {
  id: string;
  name: string;
  ids: string[];
  /** V65: WIP-Limit (höchstens so viele Karten); fehlt = ohne. */
  wip?: number;
  /** V86 (K2): Bedeutung der Spalte – Karte hier = dieser Zustand der Notiz; fehlt = aus dem Namen geraten (colStateOf). */
  state?: ColState;
  /** V121 (F-231 K3): nur in `NoteView.archivedCols` – wann archiviert und an welcher Stelle die Spalte stand. */
  archivedAt?: number;
  archivedFrom?: number;
  /** V126 (F-231 K11): Spaltenfarbe – eine der zehn Trello-Listenfarben (`COL_COLORS`); fehlt = ohne. */
  color?: string;
  /** V132 (F-231 K10d, B8): wer die Spalte beobachtet (Profilnamen, ohne Namen „ich“) – watch.ts. */
  watch?: string[];
}

/** V86 (K2): Bedeutung einer Kanban-Spalte. */
export type ColState = 'open' | 'doing' | 'review' | 'done';

/** V65: Besitzer eines Sheets. */
export interface SheetOwner {
  kind: 'person' | 'project' | 'scope';
  id: string;
}

/** V65: Bereich eines Übersichts-Sheets; `id` fehlt nur bei „all“. */
export interface SheetRange {
  kind: 'project' | 'scope' | 'space' | 'all';
  id?: string;
}

/** F-206: Ansicht – ordnet Notizen nur an (eine Notiz kann in mehreren Ansichten liegen). */
/** V321 (F-276): Verteilplan am Sheet – Wahlen (planBase.ts) plus die Tage, die er gesetzt hat (`tasks`), die ersten
 * Tage (`base`, für „n hinterher“), angelegt am (`made`) und zuletzt nachgeführt (`followed`, JJJJ-MM-TT). */
export type SheetPlan = import('./planBase').PlanSettings & { tasks: Record<string, string>; base: Record<string, string>; made: number; followed?: string };

export interface NoteView {
  id: string;
  kind: NoteViewKind;
  name: string;
  /** V132 (F-231 K10d, B8): wer das Board beobachtet (Profilnamen, ohne Namen „ich“) – watch.ts. */
  watch?: string[];
  category?: string;
  /** Reihenfolge (Notizblock, To-do, Eisenhower – das Feld der Matrix ergibt sich aus wichtig/dringend). */
  ids: string[];
  /** Nur Kanban: Spalten (höchstens COLUMN_MAX). */
  cols?: NoteColumn[];
  /** V121 (F-231 K3): archivierte Spalten mit ihren Karten (neueste zuerst, höchstens ARCHIVED_COL_MAX) – Board zeigt sie nicht, Archiv stellt sie wieder her. */
  archivedCols?: NoteColumn[];
  /** V122 (F-231 K4, T4): in diesem Board ausgeblendete Tags (klein geschrieben) – die gemeinsame Liste bleibt, nur die Karten zeigen sie hier nicht. */
  hiddenTags?: string[];
  /** V124 (F-231 K6): Titelbilder in diesem Board nicht zeigen (Trello `prefs.cardCovers: false`); die Karten behalten sie. */
  noCovers?: true;
  /** V125 (F-231 K8): eigene Felder des Boards (höchstens FIELD_MAX, Trello `customFields`). */
  fields?: CardFieldDef[];
  /** V125 (F-231 K8): Abstimmen in diesem Board an (Trello `prefs.voting` ≠ „disabled“). */
  votes?: true;
  /** V127 (F-231 K9): Karten, die hier als Spiegel liegen (Heimat auf einem anderen Board, mirrors.ts). */
  mirrors?: string[];
  /** V128 (F-231 K12): Stern wie Trello „Board markieren“ – steht in „+ Sheet“ › „Mit Stern …“ und in Ziel-Listen vorn (stars.ts). */
  star?: true;
  /** V286 (Regel „Sheets wählen, ob sie in „Alle Aufgaben“ stehen“): Karten dieses Sheets fehlen in der Leiste „Alle Aufgaben“
   *  des Task Desks (z. B. die Prüfliste); das Sheet selbst bleibt überall erreichbar. */
  notAll?: true;
  /** V320: jeden Morgen ein Tagesboard (Kanban) mit den an diesem Tag fälligen Aufgaben dieses Sheets anlegen. */
  dayBoards?: true;
  /** V320: dieses Kanban ist das Tagesboard von Sheet `sheet` für den Tag `date` (JJJJ-MM-TT). */
  dayOf?: { sheet: string; date: string };
  /** V321 (F-276, Doc V320): gespeicherter Verteilplan – Wahlen, gesetzte Tage, Nachführen jeden Morgen (plan.ts). */
  plan?: SheetPlan;
  /** V312 (F-274): Notizblock „Recherche“ – Notizen zur Seite landen hier; `project` = Projekt-Filter (fehlt = ohne Projekt). */
  research?: { project?: string };
  /** Regel „Abnahme nötig“: erledigt → „in Prüfung“, bis bestätigt. */
  review?: boolean;
  /** V140 (F-237 H2): nur Eisenhower – für wen die Matrix gilt (Name; fehlt = ich) und Datum der Einschätzung. */
  person?: string;
  date?: string;
  /** V65 (Sheet): Besitzer. */
  owner?: SheetOwner;
  /** V264 (F-116): eigener Space ('' = bewusst ohne); fehlt = erbt vom Pad bzw. Desk. */
  space?: string;
  /** V65: Bereich für Übersichten. */
  range?: SheetRange;
  /** V65: Planungs-Check an. */
  check?: boolean;
  /** V65: verknüpfte Sources. */
  sources?: SourceLink[];
}

/** F-206 (V65): Pad – schwebendes Fenster über einem Desk mit bis zu PAD_SHEETS_MAX Sheets. */
export interface Pad {
  id: string;
  /** Desk ('' = Main Desk, sonst Id aus Workspace.windows). */
  desk: string;
  /** Sheets (Ids aus Workspace.noteViews) in Reihenfolge; ein Sheet liegt höchstens in einem Pad. */
  sheets: string[];
  /** Sichtbares Sheet. */
  active: string;
  /** Im Dock statt schwebend. */
  docked?: boolean;
  /** V264 (F-116): eigener Space ('' = bewusst ohne); fehlt = erbt vom Desk. */
  space?: string;
  /** V103 (Enrico): im Notes & Docs Desk geöffnet – Desk- und Project Desk zeigen es nicht (der Notes & Docs Desk zeigt alle). */
  notes?: true;
  /** V190 (Enrico 11:52): im Task Desk geöffnet – Source und Project Desk zeigen es nur im Dock. */
  tasks?: true;
  /** A486: leerer Notizblock, den E-Sources selbst angelegt hat, damit „Notes & Docs“ nicht leer ist. Macht Platz, sobald ein anderes Pad kommt. */
  filler?: true;
  /** Umstieg aus Notiz-Tabs: Portal, über dessen Slot das Pad zuerst liegt (bis ein Platz gesetzt ist). */
  from?: string;
  /** F-215 (V70): zuletzt genutzt, neueste zuerst, höchstens 5 – „n:<Note-Id>“ bzw. „s:<Sheet-Id>“. */
  recent?: string[];
}

/** V65: Platz eines Pads auf diesem Gerät (Anteile der Desk-Fläche, 0…1). */
export interface PadPlace {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** V65: Pad-Plätze und Dock je Desk – nur auf diesem Gerät (DEVICE_FIELDS). */
export interface PadDesk {
  places: Record<string, PadPlace>;
  /** Dock-Ort: Rand und Lage am Rand (0…1); V81: Breite in px (D4) und eingeklappt zur Lasche (D1/D8). */
  dock?: { edge: 'left' | 'right' | 'top' | 'bottom'; at: number; w?: number; folded?: boolean };
  /** Dock ganz weggeschaltet. */
  dockOff?: boolean;
  /** F-210 Schritt 4 (V90, F1): Teilungsbaum der Pads im Notes & Docs Desk – seit V91 nur noch beim Laden
   *  gelesen und in das aktive Notizen-Layout übernommen (`adoptOldTree`). */
  notes?: Node;
}

/** F-206 (V65, M5): Projekt in einem Scope, mit Teilprojekten. */
/**
 * F-104 Scrum (V212, Doc V211 „Scrum (F-104)“, Option B): Sprint als Zeitkasten des Projekts – wie Jira
 * (geplant → läuft → abgeschlossen), Begriffe nach ICB4 (Iteration im agilen Vorgehensmodell).
 */
export interface Sprint {
  id: string;
  name: string;
  /** Sprint-Ziel. */
  goal?: string;
  /** JJJJ-MM-TT */
  start?: string;
  end?: string;
  state: 'planned' | 'active' | 'closed';
  /** Zusage beim Start: Summe der Story Points im Sprint. */
  committed?: number;
  /** Beim Abschluss: Zeitpunkt, erledigte Points, Vorgänge, die weitergingen (für Velocity und Sprint-Bericht). */
  closed?: { at: number; done: number; carried: number };
  /** S9 (V214): Ergebnis des Sprint Reviews – steht im Sprint-Bericht. */
  review?: string;
  /** S9 (V214): Sprint-Retrospektive – was lief gut, was verbessern, Maßnahmen. */
  retro?: { good?: string; improve?: string; actions?: string };
  /** V217 (F-104, wie 12/12.1): Unterschrift als Tinte – Product Owner im Sprint-Bericht (12.2), Scrum Master in der Retrospektive (12.3). */
  inkPo?: string;
  inkSm?: string;
  /** V218 (F-104): einzeln verschobene oder entfallene Scrum-Termine – Schlüssel „Art:geplanter Tag“ (wie Ausnahmen einer Serie in Outlook/MS Project). */
  meets?: Record<string, SprintMeet>;
}

/** V218 (F-104): Ausnahme eines Scrum-Termins – anderer Tag und/oder andere Uhrzeit, oder entfällt. */
export interface SprintMeet {
  /** JJJJ-MM-TT */
  day?: string;
  /** HH:MM */
  start?: string;
  off?: true;
}

export interface Project {
  id: string;
  name: string;
  /** V154 (F-236 B): Layout-Vorlage – nur Regeln, die von „Report ColorGentlemen“ abweichen (layoutRules.ts) */
  layout?: Partial<import('./layoutRules').LayoutRules>;
  /** Scope (Id aus Workspace.scenarios). */
  scope?: string;
  /** V264 (F-116): eigener Space ('' = bewusst ohne); fehlt = erbt über den Case, den gebundenen Desk bzw. das Eltern-Projekt. */
  space?: string;
  /** Übergeordnetes Projekt. */
  parent?: string;
  /** PSP: Präfix der Codes und Gliederungsart. */
  psp?: { prefix?: string; style?: 'num' | 'alpha' | 'mixed' };
  /** S10 (V214): Uhrzeiten der Scrum-Termine (HH:MM) – Planning, Daily, Review (Retrospektive folgt dem Review). */
  scrumAt?: { planning?: string; daily?: string; review?: string };
  /** Steckbrief. */
  brief?: { goal?: string; approach?: string; org?: string };
  /** JJJJ-MM-TT */
  start?: string;
  end?: string;
  /** Budget in Euro. */
  budget?: number;
  /** 1 (hoch) bis 5 (niedrig). */
  priority?: number;
  state?: 'idea' | 'planned' | 'running' | 'paused' | 'done' | 'stopped';
  /** M6: Aufwand in Punkten zeigen, 1 Punkt = so viele Stunden; fehlt = Stunden. */
  points?: number;
  /** V116 (Schritt 10, J9): Task-Limit je Person in diesem Projekt (offene Aufgaben); fehlt = keins. */
  taskLimit?: number;
  /** V117 (Inside, PD3): Farbe des Projekts (#rrggbb) – gebundene Desks nehmen sie als Akzentfarbe. */
  accent?: string;
  sources?: SourceLink[];
  /** F-206 Schritt 10 (V100, K4/K5): ein Basisplan (Soll) zum Vergleich mit dem Ist. */
  baseline?: ProjectBaseline;
  /**
   * F-206 Schritt 10 (V100, K6): Ordnung im PSP – je Ebene die Ids in ihrer Reihenfolge. Schlüssel `''` =
   * oberste Ebene des Projekts, sonst Id der Eltern-Notiz. Werte: Notizen (Vorgänge) und auf der obersten
   * Ebene auch Teilprojekte. Fehlende Ids hängt der PSP hinten an, unbekannte überspringt er.
   */
  order?: Record<string, string[]>;
  /** F-225 (V105, P3): Instanzen der Projektorganisation (ICB4 Governance) – fehlt = Vorgabe Projektleitung, Lenkungskreis, Auftraggeber. */
  roles?: ProjectRole[];
  /** F-225 (P4/P5): Formular für Projektmeldungen – Felder aus und Pflichtfelder. */
  feedbackForm?: FeedbackFormRaw;
  /** F-226 (V109, L9/G11): Steckbrief-Felder nach GPM und ICB4 4.5.1/4.3.1 (neben dem Text in `brief`). */
  charter?: ProjectCharter;
  /** F-226 (L1): Ziele, Nicht-Ziele (ICB4 4.5.2). */
  goals?: ProjectGoal[];
  /** F-226 (L1): Zielkonflikte. */
  conflicts?: GoalConflict[];
  /** F-226 (L2/G9): Stakeholder (ICB4 4.5.12, 4.3.4). */
  stakeholders?: Stakeholder[];
  /** F-226 (L7/G8): Phasen (ICB4 4.5.4). */
  phases?: ProjectPhase[];
  /** F-226 (G1/G4): Formulare – Vorlage, eigene Felder und ihre Werte. */
  forms?: ProjectForms;
  /** F-226 Stufe 2 (V113, L8): Kommunikationsplan (DKI-Matrix). */
  comms?: CommItem[];
  /** F-226 Stufe 2 (V113, L12): Statusberichte. */
  reports?: StatusReport[];
  /** F-226 Stufe 2 Rest (V115): Dokumentation (ICB4 4.5.5), Prüfungen am Lieferobjekt (4.5.6), Lessons Learned (4.5.10), Veränderung (4.5.13), Auflagen (4.3.3), Abschluss (4.5.10). */
  docs?: DocItem[];
  checks?: QualityCheck[];
  lessons?: Lesson[];
  changes?: ChangeItem[];
  rules?: RuleItem[];
  close?: ProjectClose;
  /** F-253 Schritt 3 (V227): Text je Textkapitel (Blatt-Id › Text), z. B. ICB-Elemente ohne eigenes Blatt */
  texts?: Record<string, string>;
  /** F-234 (V137): AP-Statusberichte (D5), Teamrollen nach Belbin, Nachrichtenquadrat, Moderation, Maßnahmenplan, Anlagen (D6/D7). */
  wpReports?: WpReport[];
  teamRoles?: TeamRole[];
  messages?: MessageItem[];
  moderations?: ModerationItem[];
  actions?: ActionItem[];
  annexes?: AnnexItem[];
  /** F-243 (V177, Doc „V177 – F-243 Abkürzungsverzeichnis/Glossar im Report“): eigene Abkürzungen des Projekts (Kürzel · Bedeutung); gewinnen vor der Grundliste. */
  abbrevs?: AbbrevItem[];
  /** F-234 D3 (V137): von Hand verschobene Kästen je Grafik (Zielhierarchie, Organigramm) – Kasten-Id › Versatz in px. */
  figLayout?: Record<string, Record<string, { dx: number; dy: number }>>;
  /** V155 (F-236 B Schritt 3, G5): Farbe einzelner Kästen je Grafik, abweichend von der Layout-Vorlage – Kasten-Id › #rrggbb. */
  figTone?: Record<string, Record<string, string>>;
  /** V140 (F-237 H6): Eisenhower-Matrizen aus dem Notes & Docs Desk, die in 15.2 abgebildet sind (Ids von Sheets). */
  eisenMaps?: string[];
  /** V140 (F-237): in 15.2 gewählte Matrix. */
  eisenSel?: string;
  /** V140 (F-237 H8): Matrix mit den offenen Arbeitspaketen einmalig angelegt. */
  eisenInit?: true;
  /** V118 (F-230 F6): eigener Arbeitskalender des Projekts (auch leer = ohne Feiertage); fehlt = der gemeinsame. */
  calendar?: WorkCalendar;
  /** F-104 Scrum (V212, Doc V211 S2/S5): Sprints des Projekts (nur bei Vorgehensmodell „agil“ oder „hybrid“ angeboten). */
  sprints?: Sprint[];
  /** F-260 (V246, ZP2): Herkunftsvermerk kopierter Formularzeilen – Zeilen-Id › Herkunft (Vorgänge tragen ihn an der Notiz). */
  copied?: Record<string, CopiedFrom>;
  /** F-104 (S5): Sprint-Länge in Wochen (1–4); fehlt = 2. */
  sprintWeeks?: number;
  /** F-104 (S7): Reihenfolge im Product Backlog (Ids von Vorgängen); fehlende hängt die Ansicht hinten an. */
  backlog?: string[];
  /** V118 (F-230 Option C): was eine importierte Datei trägt, E-Sources aber nicht kennt – geht beim Export unverändert zurück. */
  foreign?: ForeignBag;
  /** F-235 (V136): nur am Live-Projekt – Stand (Chat), aus dem es erzeugt wurde. */
  live?: string;
  created: number;
  changed: number;
}

/**
 * V118 (F-230 Option C): mitgeführte Fremddaten. `mspdi` = unbekannte XML-Elemente (roh, mit Namen und dem Element davor,
 * damit sie beim Export an ihrem Platz landen), `assign` = je Person die unbekannten Teile ihrer Zuordnung (nur am Vorgang),
 * `trello` = unbekannte Felder aus dem Trello-JSON. `from` = woher (Datei, Zeitpunkt).
 */
export interface ForeignBag {
  mspdi?: ForeignEl[];
  assign?: Record<string, ForeignEl[]>;
  trello?: Record<string, unknown>;
  /** MSPDI: unbekannte Teile der Projektsammelzeile (Task UID 0) */
  summary?: ForeignEl[];
  /** MSPDI: Kalender beim Import, wie E-Sources ihn verstanden hat (JSON) – unverändert = Originalkalender zurückschreiben */
  calSig?: string;
  from?: { kind: 'mspdi' | 'trello'; name?: string; at: string; app?: string };
  /** V222 (F-230 D): E-Sources-Id, aus der die Karte bzw. Zeile beim Export entstand (Trello `eSources.id`, CSV „E-Sources-Id“) */
  esid?: string;
  /** V222 (F-230 D): MS Project/iTaskX – feste UID und Originalwerte, die E-Sources nur gerundet versteht */
  ms?: MsOrig;
  /** V222 (F-230 D, AB7): Stand beim letzten Export je Format – Grundlage für „wer hat was geändert“ beim Wiedereinlesen */
  sent?: Partial<Record<SyncKind, SentFacts>>;
}
/** V222 (F-230 D): Dateiformate mit Abgleich. */
export type SyncKind = 'mspdi' | 'trello' | 'csv';
/** V222 (F-230 D): Originalwerte aus MS Project/iTaskX – zurückgeschrieben, solange der gerundete Wert in E-Sources gleich ist. */
export interface MsOrig {
  /** UID des Vorgangs bzw. der Ressource in der Datei */
  uid?: number;
  /** [Dauer in ganzen Arbeitstagen, Duration roh] – z. B. [1, 'PT4H0M0S'] */
  dur?: [number, string];
  /** je UID des Vorgängers: [Abstand in Tagen, LinkLag roh, LagFormat roh] */
  lag?: Record<string, [number, string, string]>;
  /** [ConstraintType, ConstraintDate roh] für Arten, die E-Sources nicht selbst kennt (1, 2, 3, 5, 6, 7) */
  cons?: [string, string];
  /** je Person-Id: UID der Zuordnung */
  asg?: Record<string, number>;
}
/** V222 (F-230 D, AB7): verglichene Werte eines Vorgangs; Vorgänger und Personen als sortierte Texte. */
export interface SentFacts {
  name?: string;
  text?: string;
  dur?: number;
  ms?: boolean;
  nb?: string;
  due?: string;
  pc?: number;
  done?: boolean;
  work?: number;
  cost?: number;
  preds?: string;
  people?: string;
}
export interface ForeignEl {
  /** Elementname, z. B. „ExtendedAttribute“ */
  n: string;
  /** das ganze Element als XML-Text */
  x: string;
  /** Name des Elements davor in der Datei (für die Reihenfolge beim Export) */
  after?: string;
}

/** F-225 (V105, P3): Instanz im Projekt – Rolle mit Person oder Team. */
export interface ProjectRole {
  id: string;
  name: string;
  /** Person-Id */
  person?: string;
  /** V137 (Enrico 13:15): Hierarchie wie Abb. 7 – übergeordnete Rolle, Art (Linie, Stabsstelle, extern), Verbindung nach oben, Firma */
  parent?: string;
  kind?: 'staff' | 'external';
  link?: 'full' | 'tech' | 'contract';
  org?: string;
  /** F-226 Stufe 2 (V113, L10): AKV – Aufgaben, Kompetenzen/Befugnisse, Verantwortung. */
  tasks?: string;
  powers?: string;
  duty?: string;
}

/** F-226 Stufe 2 (V113, L8): Zeile der DKI-Matrix (Dokumentation, Kommunikation, Information). */
export interface CommItem {
  id: string;
  /** Was: Bericht, Protokoll, Besprechung … */
  content: string;
  sender?: string;
  receiver?: string;
  /** Bring- oder Holschuld */
  strategy?: 'push' | 'pull';
  /** Wie dokumentiert (Ablage, Format) */
  doc?: string;
  /** Wie informiert (E-Mail, Termin, Aushang …) */
  info?: string;
  /** Wie oft */
  freq?: string;
}

/** F-226 Stufe 2 Rest (V115, ICB4 4.5.5): Dokument im Projekt (Dokumentenmanagement). */
export interface DocItem {
  id: string;
  code?: string;
  title: string;
  /** Art: Plan, Protokoll, Bericht, Vertrag, Nachweis … */
  kind?: string;
  /** Person-Id */
  owner?: string;
  version?: string;
  date?: string;
  state?: 'draft' | 'review' | 'released' | 'archived';
  /** Ablageort bzw. Link */
  place?: string;
  /** Verteiler */
  dist?: string;
}
/** V115 (ICB4 4.5.6): Prüfung am Lieferobjekt (Qualitätsprüfung). */
export interface QualityCheck {
  id: string;
  /** Lieferobjekt bzw. Ergebnis */
  object: string;
  /** Arbeitspaket (Code oder Name, frei) */
  task?: string;
  criterion?: string;
  method?: 'visual' | 'measure' | 'test' | 'review' | 'accept';
  date?: string;
  /** Person-Id */
  by?: string;
  result?: 'open' | 'passed' | 'defects' | 'failed';
  defects?: string;
  action?: string;
  due?: string;
}
/** V115 (ICB4 4.5.10): Erfahrung aus dem Projekt. */
export interface Lesson {
  id: string;
  topic: string;
  kind?: 'good' | 'bad' | 'improve';
  /** Phase-Id */
  phase?: string;
  what?: string;
  cause?: string;
  advice?: string;
  /** Person-Id */
  owner?: string;
  shared?: boolean;
  /** V187 (Z17): aus der Auswertung Plan gegen Ist – Stunden und Vorgang. */
  planH?: number;
  actualH?: number;
  note?: string;
}
/** V115 (ICB4 4.5.13): Veränderung in der Organisation (Change und Transformation). */
export interface ChangeItem {
  id: string;
  area: string;
  today?: string;
  target?: string;
  affected?: string;
  resistance?: 'low' | 'mid' | 'high';
  measure?: string;
  /** Person-Id */
  owner?: string;
  due?: string;
  state?: 'planned' | 'running' | 'done';
}
/** V115 (ICB4 4.3.3): Auflage – Gesetz, Norm, Vertrag, interne Regel. */
export interface RuleItem {
  id: string;
  code?: string;
  title: string;
  source?: 'law' | 'norm' | 'contract' | 'internal' | 'authority';
  authority?: string;
  duty?: string;
  proof?: string;
  due?: string;
  /** Person-Id */
  owner?: string;
  state?: 'open' | 'met' | 'na';
}
/** V115 (ICB4 4.5.10): Projektabschluss. */
export interface ProjectClose {
  date?: string;
  result?: string;
  goals?: string;
  acceptedBy?: string;
  acceptedOn?: string;
  handover?: string;
  open?: string;
  team?: string;
  archived?: boolean;
  thanks?: string;
}

/** F-226 Stufe 2 (V113, L12): Statusbericht – Werte beim Anlegen eingefroren, Text frei. */
export interface StatusReport {
  id: string;
  /** Stichtag JJJJ-MM-TT */
  date: string;
  from?: string;
  to?: string;
  /** Ampel */
  light?: 'green' | 'yellow' | 'red';
  /** Fortschrittsgrad in % – Termin, Kosten, Leistung */
  progTime?: number;
  progCost?: number;
  progWork?: number;
  /** eingefroren: Plan und Ist (Ph, €), Rest */
  planHours?: number;
  actHours?: number;
  planCost?: number;
  actCost?: number;
  /** V118: eingefroren – Fertigstellungswert EV (€) am Stichtag (Earned-Value-Grafik) */
  ev?: number;
  /** erledigte bzw. geplante Aktivitäten, Steuerungsmaßnahmen, Bemerkung */
  done?: string;
  next?: string;
  measures?: string;
  note?: string;
  /** V144 (Statusbericht als Blatt): Ort der Unterschrift und Unterschrift PL als Handschrift (inkStore) */
  place?: string;
  inkPl?: string;
  /** V115 (MTA): Ende der Meilensteine laut Gantt am Stichtag, je Notiz-Id */
  ms?: Record<string, string>;
}

/** F-234 (V137, D5): AP-Statusbericht wie Abb. 15 im Report – je Arbeitspaket, Werte beim Anlegen eingefroren. */
export interface WpReport {
  id: string;
  /** Arbeitspaket (Notiz-Id) */
  wp: string;
  /** Stichtag JJJJ-MM-TT */
  date: string;
  from?: string;
  to?: string;
  light?: 'green' | 'yellow' | 'red';
  /** Ist-Fortschrittsgrad in % */
  progress?: number;
  /** Plan = Basisplan, Soll = heutiger Plan (Gantt), Ist = von Hand */
  planStart?: string;
  planEnd?: string;
  sollStart?: string;
  sollEnd?: string;
  actStart?: string;
  actEnd?: string;
  planHours?: number;
  sollHours?: number;
  actHours?: number;
  planCost?: number;
  sollCost?: number;
  actCost?: number;
  /** Aktuelle Aktivitäten, notwendige Steuerungsmaßnahmen, Ort */
  done?: string;
  measures?: string;
  place?: string;
  /** V144 (F-238 S6): Unterschriften AP-Verantwortlich bzw. Projektleitung als Handschrift (inkStore) */
  inkOwner?: string;
  inkPl?: string;
}
/** F-234 (V137, D6, ICB4 4.4.1): Teamrollen nach Belbin – Punkte je Rolle (Selbsteinschätzung). */
export interface TeamRole {
  id: string;
  person?: string;
  date?: string;
  /** Perfektionist, Umsetzer, Macher (handlungsorientiert) · Erfinder, Spezialist, Beobachter (wissensorientiert) · Weichensteller, Teamarbeiter, Koordinator (kommunikationsorientiert) */
  pf?: number;
  um?: number;
  ma?: number;
  er?: number;
  sp?: number;
  be?: number;
  ws?: number;
  ta?: number;
  ko?: number;
  /** Reflexion */
  text?: string;
}
/** F-234 (V137, D6, ICB4 4.4.3): Nachrichtenquadrat nach Schulz von Thun – je Ebene was der Sender meint und der Empfänger hört. */
export interface MessageItem {
  id: string;
  topic: string;
  date?: string;
  sender?: string;
  receiver?: string;
  message?: string;
  reaction?: string;
  sFact?: string;
  rFact?: string;
  sSelf?: string;
  rSelf?: string;
  sRel?: string;
  rRel?: string;
  sAppeal?: string;
  rAppeal?: string;
  /** Folge bzw. Lösung */
  result?: string;
}
/** F-234 (V137, D6, ICB4 4.4.8): eingesetzte Moderationstechnik mit Anlass. */
export interface ModerationItem {
  id: string;
  occasion: string;
  date?: string;
  technique?: string;
  participants?: string;
  goal?: string;
  result?: string;
}
/** F-234 (V137, D6): Zeile im Maßnahmenplan. */
export interface ActionItem {
  id: string;
  code?: string;
  title: string;
  activity?: string;
  owner?: string;
  /** Zuordnung: Arbeitspaket, Moderation, Thema */
  assign?: string;
  due?: string;
  state?: 'open' | 'doing' | 'done';
  note?: string;
}
/** F-234 (V137, D7): Anlage – Datei bzw. Link oder ein Kapitel, das als Anlage eingereiht wird. */
/** F-243 (V177): Abkürzung im Projekt – Kapitel 17.1 Abkürzungsverzeichnis/Glossar wie 18.1 im Report. */
export interface AbbrevItem {
  id: string;
  code: string;
  meaning?: string;
}
export interface AnnexItem {
  id: string;
  code?: string;
  title: string;
  /** Formular-Id aus der Vorlage (Kapitel als Anlage) */
  form?: string;
  /** Datei, Ablageort oder Link */
  place?: string;
  text?: string;
}

/** F-206 Schritt 10 (V100, K5): Soll eines Vorgangs im Basisplan. */
export interface BaselineTask {
  /** JJJJ-MM-TT */
  start?: string;
  end?: string;
  /** Arbeitstage. */
  duration?: number;
  /** Plan-Aufwand in Stunden. */
  effort?: number;
  /** Plan-Kosten in Euro. */
  cost?: number;
}

/** F-206 Schritt 10 (V100, K4/K5): Basisplan am Projekt – „Basisplan speichern“ überschreibt ihn. */
export interface ProjectBaseline {
  /** Zeitpunkt des Speicherns (ISO 8601). */
  at: string;
  start?: string;
  end?: string;
  budget?: number;
  /** Je Vorgang (Id der Notiz); bleibt auch für später gelöschte Vorgänge stehen („entfallen“). */
  tasks: Record<string, BaselineTask>;
}

/** V65: Befugnisse einer Person (AKV). */
/** V105 (F-224): 'feedback' = „Feedback bearbeiten“ – als einzige nicht ab Werk (Ausnahme von P18). */
export type PersonRight = 'release' | 'spend' | 'decide' | 'accept' | 'feedback';

/** F-206 (V65, M4): Person, Team oder Rolle – lokal in der Arbeitsfläche, später mit Konto. */
export interface Person {
  id: string;
  name: string;
  /** V304 (Doc V303 C4): `assistant` = Claude – erwähnbar und zuständig, zählt nicht in Auslastung und Kapazität. */
  kind: 'person' | 'team' | 'role' | 'assistant';
  /** Team: Mitglieder (Ids). */
  members?: string[];
  /** Kapazität in Stunden je Woche. */
  capacity?: number;
  /** V322 (F-276, Doc V320 Abschnitt 4): eigene Arbeitstage (0 = So … 6 = Sa); fehlt = Mo–Fr. Die Wochenkapazität
   *  verteilt sich gleich auf diese Tage. */
  workDays?: number[];
  /** Task-Limits: gesamt und je Projekt. */
  limit?: { total?: number; perProject?: number };
  rights?: PersonRight[];
  /** Vertretung: wer (Id), von/bis (JJJJ-MM-TT). */
  stand?: { by: string; from?: string; to?: string }[];
  /** Das eigene Profil. */
  me?: boolean;
  /** F-206 Schritt 8 (V94, P1): Kennfarbe (Index in PROFILE_COLORS); „ich“ nimmt die Farbe aus dem Profil. */
  color?: number;
  /** V305 (Enrico 11:08): frei gemischte Kennfarbe (#rrggbb) – geht vor `color`. */
  hex?: string;
  /** V305 (Enrico 11:08): Profilbild als data-URL (verkleinert, siehe photo.ts). */
  photo?: string;
  /** F-206 Schritt 8 (V94, P9/P21): Ressourcenkalender – Abwesenheiten (Kapazität 0), JJJJ-MM-TT einschließlich. */
  away?: { from: string; to: string; why?: string }[];
  /** Später: Konto-Id (F-81). */
  account?: string;
  /** F-226 (L6): Stundensatz in Euro. */
  rate?: number;
  /** V118 (F-230 Option C): mitgeführte Fremddaten aus einem Import (unbekannte Resource-Elemente). */
  foreign?: ForeignBag;
  /** F-226 (L2/L13): Firma bzw. Funktion, Qualifikation. */
  org?: string;
  qual?: string;
  /** V334 (P-01 B1): Kunde (Organisation), für den diese Person Rückmeldungen gibt. */
  customer?: string;
  /** V268 (F-253 Schritt 5, Doc V225 R7): Ressourcengruppe für den Verrechnungssatz (leer = Firma/Funktion). */
  group?: string;
  /** V268: Zuschläge in Prozent auf den Stundensatz (Gemeinkosten, Lohnnebenkosten …) → Verrechnungssatz. */
  surcharge?: number;
}

/** F-207 Stufe 2 (V202, M2): Seite und Anteil der Stage im Heimat-Desk – so steht sie auf den anderen Desks. */
export interface StageShare {
  side: 'left' | 'right' | 'top' | 'bottom';
  /** Anteil an Breite (links/rechts) bzw. Höhe (oben/unten), 0–1 */
  f: number;
}

/** F-206 (V65): Note-Einstellungen eines Desks (Board, Main Stage). */
export interface DeskNotes {
  /** Notes & Docs Desk: Desk ist ein Board. */
  noteMode?: boolean;
  /** F-210 Schritt 5 (V91, Z1–Z4): Notizen-Layouts – Pads mit Sheets und Baum je Bildschirm (wie deskLayouts). */
  board?: NotesLayouts;
  /** V191 (F-250, Doc V190 L1–L6, Dateiformat 16): Aufgaben-Layouts des Task Desks – gleicher Aufbau wie `board`. */
  tasks?: NotesLayouts;
  /**
   * F-207 Main Stage: Slot (Area-Id) und Verhalten. Stufe 2 (V202, Doc V202 M1–M13): `allDesks` = auch auf allen anderen
   * Desks (höchstens eine), `insides: false` = nicht in Insides (M10, sonst an), `share` = Seite und Anteil im Heimat-Desk (M2).
   */
  stage?: { area: string; fixed?: boolean; allDesks?: boolean; insides?: false; share?: StageShare; minW?: number; minH?: number };
}

/** V65: Darstellungen des Projektfokus (kombinierbar). */
export type FocusView = 'line' | 'week' | 'ring' | 'grid';

/** F-24: ein geschlossenes Portal (mit Tabs und Verlauf) oder ein geschlossener Tab. */
export type Closed =
  | { id: string; kind: 'portal'; win: string; at: number; panel: PanelMeta; area?: string }
  | { id: string; kind: 'tab'; win: string; at: number; tab: Tab; index: number; panelId: string; panelName: string };

/** F-222 (N7): Zustand einer Entscheidung. */
export type DecisionState = 'draft' | 'rated' | 'decided';

/** F-222: Kriterium mit Gewicht in % (N2), Muss-Kriterium als Vorfilter (N4). */
export interface DecisionCriterion {
  id: string;
  name: string;
  /** Gewicht in Prozent (Summe 100); fehlt = noch nicht gewichtet */
  weight?: number;
  /** Muss-Kriterium: wer es nicht erfüllt, „scheidet aus“ */
  must?: true;
  /** Wie wird geprüft? (Faustregel „prüfbar“, N12) */
  hint?: string;
}

/** F-222: Lösung (Alternative), optional mit Bezügen wie V93 (N5). */
export interface DecisionOption {
  id: string;
  name: string;
  note?: string;
  /** Bezüge: Notiz-, Source-, Personen- oder Feedback-Ids */
  links?: DecisionLink[];
  /** Muss-Kriterium nicht erfüllt (Ids der Kriterien) */
  fails?: string[];
}

/** F-222 (N5): Bezug wie bei Notiz ↔︎ Quelle (V93). */
export interface DecisionLink {
  kind: 'note' | 'bookmark' | 'person' | 'feedback';
  id: string;
}

/** F-222 (N4/N10): Bewertung 0–10 einer Lösung für ein Kriterium, Begründung freiwillig, `by` für Stufe 2. */
export interface DecisionScore {
  /** Kriterium-Id */
  c: string;
  /** Lösungs-Id */
  o: string;
  /** 0 = gar nicht · 5 = teilweise · 10 = voll */
  v: number;
  why?: string;
  by?: string;
}

/** F-226 Stufe 2 (V113, L17/L12): Arbeitspaket-Beschreibung (GPM 8.3). */
export interface NoteWp {
  /** Ziel bzw. Inhalt des Arbeitspakets */
  goal?: string;
  /** Aktivitäten, eine Zeile je Aktivität */
  activities?: string;
  /** Voraussetzungen bzw. Schnittstellen */
  inputs?: string;
  /** Chancen und Risiken im Arbeitspaket */
  risks?: string;
  /** V148 (Report Abb. 11): Sachmittel bzw. Anlagen (Beilagen) der Arbeitspaketbeschreibung */
  material?: string;
  annex?: string;
  /** Fortschrittsmessung */
  method?: ProgressMethod;
  /** Fertigstellungsgrad in % (bei Schätzung bzw. aufwandsproportional von Hand) */
  progress?: number;
  /** Freigabe Projektleitung bzw. AP-Verantwortlicher (JJJJ-MM-TT) */
  releasePl?: string;
  releaseOwner?: string;
  /** V144 (F-238 S6): Unterschrift als Handschrift – Schlüssel im Tintenspeicher des Geräts (inkStore) */
  inkPl?: string;
  inkOwner?: string;
}
/** Fortschrittsmessmethoden nach GPM: 0/100, 50/50, 20/80, aufwandsproportional, Meilensteine, Schätzung. */
export type ProgressMethod = 'zero' | 'half' | 'twenty' | 'effort' | 'steps' | 'estimate';

/** F-222 (N2): Paarvergleich – Schlüssel „a|b“ (a vor b in der Kriterienliste), 2 = a wichtiger, 1 = gleich, 0 = b wichtiger. */
export type DecisionPairs = Record<string, 0 | 1 | 2>;

/** F-222 (N7): Eintrag in der Spur. */
export interface DecisionMark {
  at: string;
  text: string;
  by?: string;
}

/** F-222 (N1): eine Entscheidung (Nutzwertanalyse). */
export interface Decision {
  id: string;
  title: string;
  state: DecisionState;
  /** ISO-Zeitpunkt der Anlage */
  at: string;
  changed?: string;
  /** Wozu / Frage der Entscheidung */
  question?: string;
  /** am Projekt (Id aus Workspace.projects); fehlt = frei */
  projectId?: string;
  criteria: DecisionCriterion[];
  options: DecisionOption[];
  scores?: DecisionScore[];
  /** N2: Gewichte per Paarvergleich ermittelt; fehlt = frei */
  pairs?: DecisionPairs;
  /** Bezüge der Entscheidung selbst (z. B. „Entscheidung vorbereiten …“ aus der Notiz) */
  links?: DecisionLink[];
  /** N7: gewählte Lösung („Entscheiden …“) */
  chosen?: string;
  /** N7: Begründung – Pflicht nur bei Abweichung vom Sieger */
  why?: string;
  /** N7: gesperrt nach „Entschieden“ */
  locked?: true;
  /** N7: Spur */
  marks?: DecisionMark[];
}

// ---------------------------------------------------------------- F-226 (V109): Projektformulare nach GPM

/** F-226 (G7): Einsatz einer Ressource an einem Vorgang. */
export interface NoteUse {
  /** Person-Id (Person, Team, Rolle oder Qualifikationsgruppe) */
  person: string;
  /** Plan-Aufwand in Personenstunden */
  hours?: number;
  /** Kosten in Euro von Hand – geht vor Stunden × Satz */
  cost?: number;
}

/** F-226 (ICB4 4.5.9): Zustand einer Beschaffung. */
export type ProcureState = 'open' | 'asked' | 'offered' | 'ordered' | 'delivered';
/** F-226 (ICB4 4.5.9): Beschaffung – Titel der Notiz = Gegenstand. */
export interface NoteProcure {
  /** selbst machen oder zukaufen */
  make?: 'make' | 'buy';
  supplier?: string;
  /** Angebot bzw. Preis in Euro */
  offer?: number;
  contract?: string;
  state?: ProcureState;
}

/** F-226 (L9, ICB4 4.5.1 / 4.3.1): Steckbrief-Felder. */
export interface ProjectCharter {
  /** V154 (F-232 P12): Logo der Kopfzeile – `es-img:<Schlüssel>`, das Bild liegt nur auf dem Gerät */
  logo?: string;
  /** Projektnummer, z. B. Z20-0173 */
  no?: string;
  /** V204: Deckblatt – Untertitel, Titelbild (Feld mit Medien-Verweis), Verfasser, Grundlage („Report erstellt gemäß“), Vorgelegt am */
  coverSub?: string;
  coverPic?: string;
  author?: string;
  basis?: string;
  submitted?: string;
  /** Projektart, z. B. Organisationsprojekt */
  kind?: string;
  client?: string;
  clientKind?: 'in' | 'ex';
  clientAddress?: string;
  /** Nutzen (4.3.1) und Messgröße */
  benefit?: string;
  benefitMeasure?: string;
  /** Business Case, Strategiebezug (4.3.1) */
  businessCase?: string;
  /** Eigenaufwand in Ph, Fremdaufwand in Euro */
  ownEffort?: number;
  extEffort?: number;
  /** Kostenarten in Euro */
  costPm?: number;
  costStaff?: number;
  costMaterial?: number;
  /** Risikorücklage in Euro */
  reserve?: number;
  reporting?: string;
  special?: string;
  /** Freigabe (JJJJ-MM-TT) durch Projektleitung bzw. Auftraggeber */
  releasePl?: string;
  releaseAg?: string;
  /** ICB4 4.5.1: Erfolgskriterien, Vorgehensmodell, Tailoring, Komplexität 1–5 */
  success?: string;
  model?: 'classic' | 'agile' | 'hybrid';
  tailoring?: string;
  complexity?: number;
  /** V132 (F-232, Abbildung 3 im Report): Hauptziele/Kurzbeschreibung, Projektbeteiligte, Unterschriften (Namen), fixierte Meilensteine (Notiz-Ids). */
  main?: string;
  team?: string;
  steering?: string;
  vendors?: string;
  others?: string;
  signAg?: string;
  signPl?: string;
  /** V143 (F-238 S6): Unterschrift als Handschrift – Schlüssel im Tintenspeicher des Geräts (inkStore). */
  inkAg?: string;
  inkPl?: string;
  fixed?: string[];
}

export type GoalKind = 'perf' | 'social' | 'non';
export type GoalLevel = 'must' | 'should' | 'can';
/** F-226 (L1): Ziel nach ICB4 4.5.2 – auch Nicht-Ziel (`kind: 'non'`). */
export interface ProjectGoal {
  id: string;
  /** z. B. L1.1, S2 */
  code?: string;
  text: string;
  /** Operationalisierung (messbar) */
  measure?: string;
  level?: GoalLevel;
  /** Person-Id oder Name */
  owner?: string;
  consequence?: string;
  kind?: GoalKind;
  /** Oberziel (Hierarchie) */
  parent?: string;
}
/** F-226 (L1): Zielkonflikt zwischen zwei Zielen. */
export interface GoalConflict {
  id: string;
  a: string;
  b: string;
  text?: string;
  measure?: string;
  /** Vorrang hat Ziel a oder b */
  first?: 'a' | 'b';
}

export type StakeStrategy = 'participative' | 'informative' | 'discursive' | 'repressive';
/** F-226 (L2, G9): Stakeholder – verweist auf eine Person oder steht für sich (z. B. „Anwohner“). */
export interface Stakeholder {
  id: string;
  /** z. B. SH-IN 01, SH-EX 04 */
  code?: string;
  name: string;
  person?: string;
  side?: 'in' | 'ex';
  /** Umfeld sachlich oder sozial */
  area?: 'fact' | 'social';
  interests?: string;
  fears?: string;
  strategy?: StakeStrategy;
  measures?: string;
  /** Einstellung −2 (dagegen) bis +2 (dafür) */
  attitude?: number;
  /** Konfliktpotenzial, Macht/Einfluss: 1 gering – 3 hoch */
  conflict?: number;
  power?: number;
}
/** F-226 (L7, G8): Phase. */
export interface ProjectPhase {
  id: string;
  name: string;
  /** Schwerpunkt */
  focus?: string;
  goal?: string;
  start?: string;
  end?: string;
  /** Anteil am Aufwand in Prozent */
  share?: number;
  /** freigegeben am (JJJJ-MM-TT) */
  release?: string;
}

/** F-226 (G4): Typ eines Formularfelds – wie eigene Felder im Feedback (V106) plus Person. */
export type FormFieldType = FeedbackFieldType | 'person';
/** F-226 (G4): eigenes Feld bzw. eigene Spalte eines Formulars. */
export interface FormFieldDef {
  id: string;
  name: string;
  type: FormFieldType;
  options?: string[];
  required?: boolean;
}
/** F-226: Woher ein Formular seine Zeilen nimmt. */
export type FormSource = 'charter' | 'goals' | 'conflicts' | 'stakeholders' | 'risks' | 'phases' | 'milestones' | 'tasks' | 'uses' | 'persons' | 'procure' | 'roles' | 'accept' | 'comms' | 'reports' | 'wp' | 'costs' | 'ev' | 'mta' | 'docs' | 'checks' | 'lessons' | 'changes' | 'rules' | 'close' | 'wpReports' | 'teamRoles' | 'eisenhower' | 'messages' | 'moderations' | 'actions' | 'annexes' | 'abbrevs' | 'sprints' | 'texts' | 'rates';
/** F-226: Spalte bzw. Feld eines Formulars – eingebautes Feld (`key`) oder eigenes (`custom:<id>`). */
export interface FormColumn {
  key: string;
  label?: string;
  required?: boolean;
  /** V269 (F-253 Schritt 5, Doc V225 R8): Ja/Nein-Feld als Wort statt Haken – [nein, ja], z. B. ['offen', 'abgenommen'] */
  words?: [string, string];
  /** V269 (Doc V225 R8/R9): weitere Felder in derselben Zelle darunter, z. B. Phasenziel unter dem Schwerpunkt („Ziel: …“) */
  join?: FormJoin[];
  /** A459: Beschriftung, solange weitere Felder in der Zelle stehen („Code/Bezeichnung“); sonst gilt `label` bzw. die des Felds. */
  joinLabel?: string;
  /** V269 (Doc V225 R9): Vorsilbe vor dem Hauptfeld der Zelle, z. B. „präventiv:“ */
  lead?: string;
  /** V269 (Doc V225 R9): Zahl als Wort, z. B. Einstellung −2 … +2 = „sehr negativ“ … „sehr positiv“ (`from` = Zahl des ersten Worts) */
  scale?: { from: number; words: string[] };
}
/** V269: weiteres Feld in einer Zelle */
export interface FormJoin {
  key: string;
  prefix?: string;
  /** Ja/Nein-Feld als Wort [nein, ja] */
  words?: [string, string];
}
/** F-226: ein Formular der Vorlage. */
export interface FormDef {
  id: string;
  /** Kapitel nach Leitfaden, z. B. „2.2“ */
  chapter: string;
  name: string;
  source: FormSource;
  /** Tabelle (Zeilen) oder Feldliste (ein Objekt); V113: `record` = Feldliste je Zeile (Auswahl-Rad), `chart` = Ganglinie, `portfolio` = Grafik */
  layout: 'table' | 'fields' | 'record' | 'chart' | 'portfolio' | 'figure';
  /** F-234 (V135): Grafik eines Kapitel-Blatts mit Layout `figure` (gpmFigures.ts) */
  figure?: 'goalTree' | 'org' | 'phasePlan' | 'psp' | 'gantt' | 'load' | 'wpReport' | 'statusReport' | 'belbin' | 'eisenhower' | 'square' | 'sprintReport' | 'retro';
  columns: FormColumn[];
  /** A459 (F-232): `join`-Felder stehen in der Zelle statt in einer eigenen Spalte. `hide` heißt dabei wirklich ausgeblendet –
   *  eine frühere Spaltenwahl des Projekts gilt unverändert weiter, und nichts erscheint doppelt. */
  fold?: true;
  /** Zeilen-Filter, z. B. Ziel-Art `non` */
  filter?: string;
  /** Stufe 1–3 (F-226 G11) */
  stage?: number;
  /** ICB4-Element, z. B. „4.5.2“ */
  icb?: string;
  /** eigene Felder, die zur Vorlage gehören (aus „Als Vorlage speichern“) */
  fields?: FormFieldDef[];
  /** F-253 (V225): Untertitel im Wortlaut des Leitfadens, z. B. „Darstellung von operationalisierten Zielen …“ */
  sub?: string;
  /** F-253: Einrückung in der Gliederung – 0 Kapitel (Standard), 1 Unterkapitel, 2 Unter-Unterkapitel */
  depth?: 1 | 2;
  /** F-253: ausgeblendet – fehlt in Kapitel-Rad, Inhalt, Bericht und Suche; Inhalte bleiben gespeichert */
  off?: true;
  /** F-253 Schritt 3 (V227): Gedankenstütze über einem Textkapitel (Quelle `texts`), z. B. Kompetenzindikatoren der ICB 4.0 in eigenen Worten */
  guide?: string[];
  /** F-253 Schritt 5 (V267, Doc V225 R7): Erläuterung als eigener Absatz am Blatt (z. B. 6.1 „Begründung der
   *  Projektorganisation“ über dem Organigramm, 8.2 „Begründung der Gliederungsart“ unter dem PSP). Text in
   *  `Project.texts[noteKey(id)]` – eine Stelle, ein Ursprung. */
  note?: FormNote;
  /** V268 (F-253 Schritt 5, Doc V225 R7): Unterschrift unter dem Blatt (Ort, Datum, Name, Unterschrift in Tinte) – wie
   *  die Freigabe im Steckbrief; Werte in `Project.texts[signKey(id, …)]`. */
  sign?: FormSign;
  /** V268 (F-253 Schritt 5, Doc V225 R8): Spalten, die ab Werk ausgeblendet sind (über „Felder“ zuschaltbar); stellt das
   *  Projekt unter „Felder“ selbst etwas ein, gilt seine Liste. */
  hide?: string[];
  /** V268: Textkapitel schlägt seinen Text aus diesen Feldern des Steckbriefs vor (z. B. 1.1 aus Nutzen, Erfolgskriterien). */
  suggest?: string[];
  /** V269 (F-253 Schritt 5, Doc V225 R8): Zeilen der obersten Ebene mit Unterzeilen stehen als Zwischenzeile über die
   *  ganze Breite (z. B. Oberziele in 2.2 wie im Report). */
  band?: true;
  /** V269 (Doc V225 R9): Summenzeile unter der Tabelle für diese Felder (auch Felder in einer Zelle), z. B. RW vor/nach */
  sum?: string[];
  /** V270 (F-253 Schritt 5, Doc V225 R10): Beschriftung im Bericht („Tabelle n: …“ / „Abbildung n: …“), sonst der Name */
  caption?: string;
}
/** V268: Unterschriftsblock eines Blatts. */
export interface FormSign {
  /** Beschriftung unter der Linie, z. B. „Unterschrift Verfasser“ */
  label: string;
}
/** F-253 Schritt 5 (V267): Erläuterungs-Absatz eines Blatts. */
export interface FormNote {
  pos: 'above' | 'below';
  /** Überschrift des Absatzes, z. B. „8.2 Begründung der Gliederungsart des PSP“ */
  label: string;
  guide?: string[];
}
/** F-226 (G3/G4): Vorlage – Reihe von Formularen. */
export interface FormTemplate {
  id: string;
  name: string;
  forms: FormDef[];
  /** F-253 (V225): Kapitelnummern zählt E-Sources nach Reihenfolge und Einrückung (sonst gilt `chapter` je Blatt) */
  auto?: true;
  /** V270 (Doc V225 R10): Titel der Hauptkapitel im Bericht und im Inhalt, z. B. `{ '2': 'Anforderung und Ziele [4.5.2]' }` */
  chapters?: Record<string, string>;
}
/** F-226 (G4): Formulare eines Projekts – Vorlage, Änderungen daran und Werte eigener Felder. */
export interface ProjectForms {
  /** Vorlage (Id aus Workspace.formTemplates oder `gpm-d`) */
  template?: string;
  /** eigene Felder je Formular */
  extra?: Record<string, FormFieldDef[]>;
  /** ausgeblendete Spalten je Formular */
  hidden?: Record<string, string[]>;
  /** Werte eigener Felder: Zeilen-Id › Feld-Id › Wert */
  values?: Record<string, Record<string, string | number | boolean>>;
}
