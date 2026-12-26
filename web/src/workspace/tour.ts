/**
 * F-95/F-172: Touren – zeigen Schritt für Schritt auf die Bedienelemente.
 * Mehrere Touren (Start, Cockpit, später Design F-171), jede mit eigenem „gesehen“-Merker.
 * Texte kommen aus help.ts/terms.ts (F-156), damit nichts doppelt geschrieben wird.
 * Schritte, deren Ziel gerade fehlt (z. B. kein Stack offen), werden übersprungen.
 */
import { OPENED_BY_LINK } from './projectLink';
import { BROWSER_EXPORT, browserSend, helpById } from './help';
import { type BrowserName, browserOf, currentUa, modKey } from './browser';
import { CASE_SET_TEXT, CASE_TEXT, CATEGORY_TEXT, DESK_LAYOUT_TEXT, DEV_TEXT, PAUSE_TEXT, SYNC_TEXT, TINT_TEXT, INSPECT_TEXT, TOUR_TEXT, TOUR_WORDS } from './terms';

export interface TourStep {
  id: string;
  title: string;
  text: string;
  /** CSS-Selektor des Elements, auf das der Schritt zeigt; ohne = mittig. */
  target?: string;
  /** V202 (Offen V201): bei mehreren Treffern das Ziel oben links nehmen – breite (ab PICK_MIN_W px) vor schmalen. */
  topLeft?: boolean;
  /** Ziel für die Dauer des Schritts aufklappen (Klasse is-open), z. B. den Stack mit Namen. */
  expand?: boolean;
  /** V201 (F-217): zugeklappter Bereich (`<details>`), der für die Dauer des Schritts aufgeht – z. B. „Verwaltung“ im Steckbrief. */
  open?: string;
  /** Teil des Ziels, um den der Rahmen liegt (nach dem Aufklappen), sonst das Ziel selbst. */
  ring?: string;
  /** V175 (F-157 B3): Begriff, dessen Schema-Bild der Schritt zeigt (`termPics.picFor`). */
  pic?: string;
  /** V175 (F-157): fehlt das Ziel, Schritt trotzdem zeigen – mittig, mit Bild statt Rahmen. */
  picIfMissing?: boolean;
  /** Schritt nur zeigen, wenn es dieses Element gibt (ohne Rahmen darum), z. B. nur im Import-Dialog. */
  when?: string;
  /** Schritt nur zeigen, wenn es dieses Element nicht gibt, z. B. „Datei wählen“ nur ohne offenen Dialog. */
  unless?: string;
  /** Aufzählung unter dem Text, z. B. die Wege je Browser. */
  list?: string[];
  /** Beschriftung eines Knopfs, der die Tour beendet und den nächsten Schritt selbst ausführt. */
  action?: string;
  /** F-197: Aktion lässt die Tour offen (z. B. „Datei laden“, „Adresse kopieren“), statt sie zu beenden. */
  keep?: boolean;
  /**
   * V230 (Offen V224, Enrico: Link „Schlüssel-Seite“ öffnete nicht): Selektor eines Links im Ziel. Der Knopf `action`
   * öffnet ihn (neuer Tab), die Tour bleibt offen – so geht es auch mit der Tastatur; der Fokus bleibt auf „Weiter“.
   */
  link?: string;
}

export type TourId = 'start' | 'basics' | 'cockpit' | 'design' | 'import' | 'colors' | 'send' | 'sources' | 'dev' | 'sync' | 'notes' | 'stage' | 'feedback' | 'projects' | 'forms' | 'decisions' | 'web';

const t = (id: string) => helpById(id)?.text ?? '';

/** Cockpit-Elemente liegen im Dialog #overview, Design-Elemente im Dialog #design. */
const C = '#overview';
const D = '#design';
/** Import-Dialog (F-36) */
const I = 'dialog.import';
/** F-171 Stufe 2: Dialog „Farben“ eines Portals (F-162 bis F-164, F-183) */
const K = 'dialog.colors';
/** F-202 Stufe 4: vorderes Portal auf dem Desk */
const P = 'main section[data-panel-id]';
/** V54: sichtbares Portal im Entwickler-Modus (F-200) */
/** V106: Project Desk */
const PJ = '.projlayer .pj';
const V = 'main .tile:not(.is-back) section.win--dev';
/** V59: Dialog „Abgleich zwischen Geräten“ (F-169 Stufe 2) */
const Y = 'dialog.sync';
const ST = SYNC_TEXT.tour;
/** V241 (NF-04): Tour „Öffnen in einrichten“ */
const ST2 = TOUR_TEXT.send;
/** V241 (NF-04): Zusätze an Texten aus Hilfe und terms.ts */
const TM = TOUR_TEXT.more;

const TOURS_RAW: Record<TourId, TourStep[]> = {
  start: [
    // V271 (Enrico 05.12.: „eine Anwendung, die sich selbst erklärt und mit der ich direkt arbeiten kann“): Erste Schritte
    // entlang der Arbeit – Recherche, Notizen, Dokumente, Aufgaben; die Begriffe stehen in der Tour „Bedienung im Detail“.
    {
      id: 'welcome',
      title: 'Willkommen bei E-Sources',
      text: 'E-Sources bündelt Recherche, Notizen, Dokumente und Aufgaben an einem Ort – so siehst du die Seite und deine Notiz dazu nebeneinander. Diese Tour zeigt in einer Minute die ersten Schritte – mit → weiter, mit Esc beenden.',
    },
    { id: 'deskMode', title: 'Vier Arbeitsbereiche', target: '.toolbar .tb-mode', text: 'Das Rad oben wechselt den Arbeitsbereich: „Sources“ zeigt deine Webseiten in Portalen (Recherche), „Notes & Docs“ deine Notizen und Dokumente, „Tasks“ alle Aufgaben, „Projects“ deine Projekte. Drehen (Scrollen, Pfeile) und Klick oder Enter wechselt.' },
    { id: 'addrField', title: 'Recherche beginnen', target: 'main .ppick__addr', topLeft: true, text: 'In einem leeren Tab tippst du eine Adresse (z. B. wikipedia.org) oder einen Suchbegriff und drückst Enter – die Seite erscheint hier, ein Suchbegriff startet die Web-Suche. Einen Link kannst du auch einfach hierher ziehen.' },
    { id: 'address', title: 'Adresse', target: 'main section[data-panel-id] input[data-address]', topLeft: true, text: 'Hier gibst du eine Adresse ein oder ziehst einen Link hinein – das Portal zeigt dann diese Source.' },
    { id: 'star', title: 'Seite merken', target: 'main .win__star', topLeft: true, text: 'Der Stern in der Adresszeile speichert die Seite als Source in der Library – Titel und Kategorie sind schon vorgeschlagen. So findest du sie später über die Suche und in jedem Portal unter „Library“ wieder.' },
    { id: 'newWheel', title: 'Notiz, Dokument, Aufgabe', target: '.toolbar .tb-newmenu', text: 'Über „New“ legst du Neues an: Note, Doc (Dokument), Task (Aufgabe), Project oder Source. Schnell geht es mit Alt/⌥+N (Notiz) und Alt/⌥+B (Aufgabe). Im Source Desk bekommt eine neue Notiz die gerade gezeigte Seite gleich als Quelle und öffnet sich daneben.' },
    // V271: Ziel ist der rote Anfasser oben in der Mitte (vorher fand die Tour ihn nicht und übersprang den Schritt)
    { id: 'search', title: 'Suchen', target: '.search-tab__tag', text: t('search') },
    { id: 'feedback', title: 'Feedback', target: '.toolbar .tb-gear', text: 'Fehler gefunden, Wunsch oder Frage? Im Zahnrad steht ganz oben „Feedback …“ (oder Alt/⌥+F) – ein kleines Fenster öffnet sich genau hier; Titel und Art genügen, Ort und Gerät kommen automatisch mit. Die Zahl am Zahnrad zählt neue Meldungen. Alle deine Meldungen stehen im Cockpit am Rad „Feedback“ – mit eigener kurzer Tour.' },
    { id: 'more', title: 'Mehr erfahren', target: '.toolbar .tb-gear', text: 'Was ein Desk, Slot, Stack oder die Main Stage ist, wie View, Gruppen, Uhr und Fokusanzeige arbeiten: Zahnrad › Touren › „Tour „Bedienung im Detail““. Eigene kurze Touren gibt es auch für Notizen, Projekte, Feedback und die Web-Suche.' },
    { id: 'help', title: 'Hilfe und Einstellungen', target: '.toolbar .tb-gear', text: 'Im Zahnrad stehen oben die Hilfe (alle Funktionen und Tastenkürzel, auch mit der Taste ?) und Feedback, darunter die Einstellungen nach Kategorien – Darstellung, Anordnung & Bildschirm, Portale & Leistung, Werkzeuge, Web & Lesezeichen, Daten & Geräte, Profil & Beispiele, Touren. Unter „Touren“ startest du diese Tour wieder.' },
    { id: 'explain', title: 'Erklären durch Anklicken', target: '.toolbar .tb-gear', text: 'Du willst wissen, was ein Knopf, ein Rad oder ein Feld macht? Zahnrad › Touren › „Erklären durch Anklicken“ – oder Alt/⌥+? (Taste ß/?). Dann löst ein Klick nichts aus, sondern startet eine kurze Tour: was es ist, was es tut und worauf es wirkt – mit Zeigen auf die betroffenen Stellen. Mit der Tastatur: Tab wandert, Enter erklärt. Esc beendet den Erklär-Modus.', action: 'Jetzt ausprobieren' },
  ],
  // V271: Begriffe und Bedienelemente (vorher Teil der Starttour)
  basics: [
    { id: 'desk', title: 'Desk', target: '.toolbar .tb-win', pic: 'Desk', text: `${t('desk')} ${TM.desk}` },
    { id: 'portal', title: 'Portal', target: 'main section[data-panel-id]', pic: 'Portal', text: t('portal') + TM.portal },
    { id: 'emptyTab', title: 'Leerer Tab', target: 'main .ppick__bar', text: 'Ein leerer Tab legt nichts an, er zeigt – in einem festen Kasten, in dem beim Drehen nichts verrutscht: Das Rad „Zeigen“ wählt Seite, Sheets, Projekt oder Dokument. Bei „Sheets“ wählst du ein vorhandenes Sheet jeder Art aus deinen Pads, bei „Projekt“ Projekt und Ansicht – „Zeigen“ öffnet es hier. Neues legst du im Pad bzw. im Project Desk an.' },
    { id: 'stackAdd', title: 'Portal stapeln', target: 'main section[data-panel-id] .win__stack-add', text: t('newPortal') + TM.stackAdd },
    { id: 'stack', title: 'Stack', target: 'main .stack', expand: true, ring: '.stack__inner', pic: 'Stack', picIfMissing: true, text: t('stack') + TM.stack },
    { id: 'stage', title: 'Main Stage', target: 'main .win__stagebtn', pic: 'Main Stage', picIfMissing: true, text: 'Der helle Knopf „Stage“ mit dem Scheinwerfer im Portal-Kopf macht diesen Slot zur Main Stage – dem Slot, aus dem du arbeitest. Pads und Dock liegen nie darüber. Er erscheint, wenn du über den Portal-Kopf fährst. Eigene kurze Tour: Hilfe (?) › „Tour Main Stage“.' },
    { id: 'view', title: 'View', target: '.tb-center .tb-viewwheel', pic: 'View', text: t('view') },
    { id: 'groups', title: 'Gruppen', target: '.toolbar .tb-groupbox, main section[data-panel-id]', text: 'Portale lassen sich zu Gruppen bündeln (z. B. „Recherche“): im Portal ⋮ › „Zu Gruppe …“. Sobald es Gruppen gibt, steht oben das Rad „Gruppe“ – es hebt eine Gruppe hervor, die übrigen Portale treten zurück (Alt/⌥+Umschalt+G reihum). Wie, stellst du im Zahnrad unter „Zurücktreten“ ein: Blasser, Pausiert oder Aus – bei „Aus“ füllt die Gruppe den Desk, mit „Alle“ kommt dein Aufbau zurück.' },
    { id: 'afterWork', title: 'Arbeit · Feierabend', target: '.toolbar .tb-awbox, .toolbar .tb-gear', text: 'Arbeit und Privates trennen: Hakst du im Dialog „Cases & Spaces“ (Suche „Spaces“) bei einem Space „Arbeit“ an und gibst den Desks ihren Space, steht oben das Rad „Arbeit · Feierabend“ (Alt/⌥+Umschalt+F). „Feierabend“ lässt alles aus Arbeits-Spaces ruhen – Desks, Portale, Pads, Notizen, Dokumente, Projekte, Suchtreffer und Erinnerungen. Nichts wird gelöscht; „Arbeit“ holt alles zurück. Einzelnes weicht über „Space: …“ im ⋮ ab. Umgekehrt ruht ein privater Space mit „bei der Arbeit ausblenden“ während der Arbeit, und im selben Dialog trägst du Urlaub ein.' },
    { id: 'clock', title: 'Uhr, Timer und Kalender', target: '.tb-center .tb-clock', text: t('deskClock') },
    { id: 'focus', title: 'Fokusanzeige', target: '.toolbar .focus-meter', text: `${t('focus')} ${TM.focusStart}` },
    { id: 'design', title: 'Design', target: '.toolbar .tb-gear', text: `${t('design')} ${TM.design}` },
  ],
  // F-217 (V98): je Ansicht des Cockpit-Rads (NF-08) – gleicher Anfang, dann nur die Schritte der offenen Ansicht
  // (Klasse is-portals, is-notes, is-focus, is-persons, is-layouts, is-named, is-sources am #overview), gleiches Ende
  cockpit: [
    {
      id: 'cockpit',
      title: 'Das Cockpit',
      text: `${t('cockpit')} ${TM.cockpit}`,
    },
    {
      id: 'focus',
      title: 'Fokusanzeige',
      target: `${C} .overview__info`,
      text: `${t('focus')} ${TM.focusCockpit}`,
    },
    {
      id: 'modes',
      title: 'Was das Cockpit zeigt',
      target: `${C} .overview__mode`,
      text: 'Das Rad schaltet um, was das Cockpit zeigt. Es dreht mit Scrollen, Klick oder Pfeiltasten. Die Reihenfolge ist fest, über ⋮ bzw. Rechtsklick änderst du sie. Esc führt aus jeder Ansicht zurück zu „Portale“. Jede Ansicht ist gleich aufgebaut: links das Bild, rechts die Liste mit den Werkzeugen. Die Tour zeigt, was gerade offen ist – für eine andere Ansicht dort einfach „Tour“ noch einmal wählen.',
      list: [
        'Portale – Radar aller Desks mit ihren Slots und Portalen',
        'Library – deine gespeicherten Sources mit Gesamtübersicht und alle Notizen',
        'Notizen – Pads und Sheets je Desk, dazu Fokus und Regeln',
        'Aufgaben – alle To-do-Listen, Kanban-Boards und Eisenhower-Matrizen, dazu „Alle Aufgaben“',
        'Personen – Ressourcentabelle: wer wie viel Zeit hat',
        'Layouts – gespeicherte Anordnungen des Desks',
        'Collections – deine Themen mit ihren Seiten, dazu Cases, die mehrere davon zusammen aufrufen',
        'Feedback – Meldungen, Wünsche und Fragen (eigene Tour)',
        'Entscheidungen – alle Nutzwertanalysen (eigene Tour)',
      ],
    },
    // Ansicht „Portale“
    {
      id: 'radar',
      title: 'Radar',
      target: `${C}.is-portals .radar__maps`,
      text: 'Jeder Desk erscheint als kleiner Bildschirm mit seinen Slots an ihrer Stelle. Die Leiste in jedem Slot zeigt in Ampelfarben, wie viele Portale darauf liegen; der Scheinwerfer markiert die Main Stage. Pfeiltasten wandern zwischen den Slots.',
    },
    {
      id: 'portals',
      title: 'Portale des Slots',
      target: `${C}.is-portals .radar__detail`,
      text: 'Rechts stehen die Portale des gewählten Slots. Enter oder Klick zeigt das Portal – auch auf einem anderen Desk. F2 benennt um, Entf schließt, S macht den Slot zur Main Stage. In einem Stack zeigt eine farbige Kante links die Stelle jedes Portals wie ein Equalizer (grün → gelb → rot), der Punkt davor die Zahl seiner Tabs.',
    },
    {
      id: 'move',
      title: 'Verschieben und Holen',
      target: `${C}.is-portals .overview__list .overview__row`,
      text: 'V verschiebt ein Portal auf einen anderen Slot oder Desk, Umschalt+V den ganzen Slot oder tauscht seinen Platz mit einem anderen. Mit dem Finger: ⇅ an der Zeile antippen, das Rad wählt „Nur dieses Portal“ oder „Ganzer Slot“. H holt ein Portal von einem anderen Desk hierher. Mit der Maus ziehst du eine Zeile auf einen Slot im Radar.',
    },
    {
      id: 'arrange',
      title: 'Slots anordnen',
      target: `${C}.is-portals .radar__map:not(.lc__map)`,
      text: 'Eine Slot-Kachel auf eine andere ziehen: in die Mitte = dort ablegen, an den Rand = an dieser Stelle einsetzen, mit gedrückter Umschalttaste = Platz tauschen. Die Kante zwischen zwei Slots ändert die Größe. Per Tastatur: Alt+Pfeil versetzt, Alt+Umschalt+Pfeil ändert die Größe. Eine feste Main Stage bleibt, wo sie ist.',
    },
    {
      id: 'filter',
      title: 'Filtern',
      target: `${C}.is-portals .radar__filter`,
      text: 'Findet Portale, Slots, Desks und Sources auf allen Desks. Pfeil runter springt in die Treffer.',
    },
    // Ansicht „Notizen“ (V85, weitestgehend wie „Portale“)
    {
      id: 'notesNew',
      title: 'Neu anlegen',
      target: `${C}.is-notes:not(.is-focus):not(.is-rules) .overview__new`,
      text: 'Legt ein neues Pad (Notizblock) oder ein Sheet an – To-do-Liste, Kanban-Board oder Eisenhower-Matrix. Es erscheint auf diesem Desk und hier in der Liste.',
    },
    {
      id: 'notesRadar',
      title: 'Pads im Radar',
      target: `${C}.is-notes:not(.is-focus) .radar__maps`,
      text: 'Wie bei „Portale“ ist jeder Desk ein kleiner Bildschirm. Die Slots stehen nur blass als Lage darin, die schwebenden Pads als Rahmen an ihrem Platz, das Dock als geriffelter Streifen am rechten Rand.',
    },
    {
      id: 'notesList',
      title: 'Pads und Sheets',
      target: `${C}.is-notes:not(.is-focus) .overview__list`,
      text: 'Rechts stehen die Pads mit ihren Sheets – dieselben Werkzeuge an denselben Stellen wie bei Portalen: Enter zeigt, V verschiebt auf einen anderen Desk, H holt hierher, D legt ins Dock oder löst daraus, F2 benennt um, Entf schließt (mit Rückgängig).',
    },
    // A513: wie „Slots anordnen“ bei „Portale“
    {
      id: 'notesMove',
      title: 'Pads anordnen',
      target: `${C}.is-notes:not(.is-focus) .ncp__map`,
      text: 'Den Rahmen eines Pads oder seine Zeile auf einen Slot ziehen: Mitte = ganzer Slot, nahe am Rand = diese Hälfte. Auch an den Rand des Desks, ins Dock oder auf einen anderen Desk; Esc bricht ab. Per Tastatur: Alt+Pfeil versetzt, Alt+Umschalt+Pfeil ändert die Größe.',
    },
    {
      id: 'notesFilter',
      title: 'Filtern',
      target: `${C}.is-notes:not(.is-focus) .radar__filter`,
      text: 'Findet Pads, Sheets und Desks auf allen Desks. Pfeil runter springt in die Treffer.',
    },
    {
      id: 'notesWheel',
      title: 'Notizen · Fokus · Regeln',
      target: `${C}.is-notes .overview__rules`,
      text: '„Fokus“ zeigt, wie viel Arbeit auf dir oder deinem Team liegt – Woche für Woche gegen die Zeit, die da ist. „Regeln“ zeigt, was E-Sources bei Notizen von selbst tut.',
    },
    // „Fokus“ im Cockpit „Notizen“ (V95/V96, Vorbild Auslastungsgrafik MS Project/iTaskX)
    {
      id: 'focusViews',
      title: 'Darstellungen',
      target: `${C}.is-focus .fc__views`,
      text: 'Wähle, was du sehen willst: Fokus-Zeile im Desk-Kopf, Wochenbalken, Fokus-Ring und Auslastungs-Raster – einzeln oder zusammen.',
    },
    {
      id: 'focusBars',
      title: 'Auslastung',
      target: `${C}.is-focus .fc__top`,
      text: 'Bis 80 % bleibt es ruhig, bis 100 % gelb, darüber rot – immer mit Zahl, z. B. „44 von 40 h“. Vorläufige Aufgaben sind schraffiert. Pfeile wählen eine Woche, Enter zeigt ihre Aufgaben; ein Klick öffnet die Notiz.',
    },
    // Ansicht „Personen“ (V95, Ressourcentabelle nach MS Project/iTaskX)
    {
      id: 'persons',
      title: 'Ressourcentabelle',
      target: `${C}.is-persons .pc__tablewrap`,
      text: 'Alle Personen und Teams mit Art, Kapazität je Woche, Abwesenheit, Befugnissen und offenen Aufgaben. Pfeile wählen, F2 benennt um, Entf löscht (mit Rückfrage und Rückgängig), Enter springt nach rechts.',
    },
    {
      id: 'personInfo',
      title: 'Ressourceninformationen',
      target: `${C}.is-persons .pc__info`,
      text: 'Hier stellst du die gewählte Person ein: Kapazität, Task-Limit, Kennfarbe, Mitglieder eines Teams, Befugnisse, Abwesenheiten im Ressourcenkalender und die Vertretung.',
    },
    // Ansicht „Library“ (V97: Library-Rad)
    // V200 (F-217): Ansicht „Aufgaben“ (F-248) – vorher liefen hier die Portal-Schritte
    {
      id: 'tasksNew',
      title: 'Neue Aufgaben-Sheets',
      target: `${C}.is-tasks .overview__new`,
      text: 'Legt hier direkt eine To-do-Liste, ein Kanban-Board oder eine Eisenhower-Matrix an. Das neue Sheet erscheint unten in der Liste und bleibt auch im Notes & Docs Desk, im Task Desk, im Portal-Tab und in der Suche abrufbar.',
    },
    {
      id: 'tasksFilter',
      title: 'Filtern',
      target: `${C}.is-tasks .radar__filter`,
      text: 'Findet Sheets und Aufgaben über alle Desks. Pfeil runter springt zur ersten fälligen Aufgabe bzw. zum ersten Sheet.',
    },
    {
      id: 'tasksDue',
      title: 'Alle Aufgaben',
      target: `${C}.is-tasks .tdk__due`,
      text: 'Was überfällig oder heute fällig ist – aus allen To-do-Listen, Boards und Matrizen. Ein Klick öffnet die Aufgabe dort, wo sie steht.',
    },
    {
      id: 'tasksSheets',
      title: 'Aufgaben-Sheets',
      target: `${C}.is-tasks .tdk__grid, ${C}.is-tasks .tdk__none`,
      text: 'Alle Aufgaben-Sheets als Karten mit offenen und erledigten Einträgen; der Stern hält ein Sheet oben. Enter oder Klick öffnet es im Pad.',
    },
    {
      id: 'library',
      title: 'Sources · Notizen',
      target: `${C}.is-sources .lib-wheel`,
      text: 'Dasselbe Rad wie in der Library jedes Portals: „Sources“ zeigt deine gespeicherten Sources nach Kategorie, „Notizen“ alle Notizen. Die Wahl bleibt auf diesem Gerät gemerkt.',
    },
    {
      id: 'libraryMap',
      title: 'Gesamtübersicht',
      target: `${C}.is-sources .srcc__sum`,
      text: 'Unter „Sources“ steht, wie viele Kategorien und Sources es gibt und wie viele gerade in einem Portal offen sind. Darunter springst du über das Inhaltsverzeichnis zu einer Kategorie, „Nur in Portalen“ blendet den Rest aus, und „Zum Portal“ an einer Source zeigt ihr Portal – auch auf einem anderen Desk.',
    },
    {
      id: 'libraryList',
      title: 'Die Liste',
      target: `${C}.is-sources .srcc, ${C}.is-sources .libnotes`,
      text: 'Oben filtern, Pfeile wandern durch die Liste. Bei Sources schaltet das Pause-Zeichen „nie pausieren“, Haken stellen mehrere auf einmal ein; bei Notizen öffnet Enter die Notiz im Pad.',
    },
    // Ansicht „Collections“ (A507: Cases haben mit Layouts nichts zu tun)
    {
      id: 'cases',
      title: 'Cases & Spaces',
      target: `${C}.is-named .csets__box`,
      text: `${CASE_TEXT.spaceTerm} ${CASE_TEXT.caseTerm} ${TM.cases(CASE_SET_TEXT.manage, CASE_SET_TEXT.assign, CASE_SET_TEXT.call)}`,
    },
    // Ansicht „Layouts“ (V56)
    {
      id: 'layouts',
      title: 'Layouts',
      target: `${C}.is-layouts .lc__cards`,
      text: `${DESK_LAYOUT_TEXT.term}. ${TM.layouts}`,
    },
    {
      id: 'layoutActions',
      title: 'Aktionen des Layouts',
      target: `${C}.is-layouts .lc__actions`,
      text: 'Direkt unter den Karten steht, was du mit dem gewählten Layout tun kannst: wechseln, umbenennen, kopieren, löschen (mit Rückfrage und Rückgängig).',
    },
    {
      id: 'preview',
      title: 'Vorschau für ein Gerät',
      target: `${C}.is-layouts .lc__prevhead`,
      text: `${DESK_LAYOUT_TEXT.deviceTerm}. ${TM.preview(DESK_LAYOUT_TEXT.thisDevice)}`,
    },
    {
      id: 'slots',
      title: 'Slots ordnen',
      target: `${C}.is-layouts .lc__side`,
      text: 'Neben dem Bild legst du Slots an und verteilst sie gleichmäßig. Wähle einen Slot im Bild (Klick oder Pfeile), dann kannst du ihn mit einem anderen tauschen oder schließen – seine Portale kommen in den Nachbar-Slot.',
    },
    {
      id: 'rules',
      title: 'Regeln',
      target: `${C}.is-portals .overview__rules`,
      text: 'Zeigt alles, was E-Sources von selbst tut – bei Portalen Farbregeln je Kategorie, Seite → Kategorie und eingebaute Regeln wie „Farbe anbieten“, bei Notizen z. B. Board-Regeln. Ein Häkchen schaltet eine Regel ein oder aus; ändern und löschen geht hier auch.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      target: `${C} .overview__restart`,
      text: 'Über diesen Knopf, die Hilfe (?) oder die Suche („Tour Cockpit“) startest du diese Tour jederzeit wieder. Esc schließt das Cockpit.',
    },
  ],
  // F-181: vor dem Wählen der Datei (ohne Dialog) und im Import-Dialog; Schritte passen sich an
  import: [
    {
      id: 'intro',
      title: 'Lesezeichen übernehmen',
      text: 'Deine Lesezeichen aus dem Browser kommen in drei Schritten in die Library: im Browser als Datei speichern, die Datei hier wählen, festlegen, wie die Ordner zu Kategorien werden. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'export',
      title: 'Im Browser als Datei speichern',
      text: 'Jeder Browser kann seine Lesezeichen als HTML-Datei speichern. So findest du es:',
      list: BROWSER_EXPORT.map((b) => `${b.browser}: ${b.how}`),
      action: 'Datei wählen …',
    },
    {
      id: 'choose',
      title: 'Datei wählen',
      unless: I,
      text: 'Wähle die gespeicherte Datei – meist liegt sie im Ordner „Downloads“ und heißt z. B. „bookmarks.html“ oder „favorites.html“. E-Sources liest sie nur, hochgeladen wird nichts.',
      action: 'Datei wählen …',
    },
    { id: 'summary', title: 'Was die Datei bringt', target: `${I} .import__sum`, text: 'Hier steht, wie viele Lesezeichen neu sind. Was schon in der Library ist, wird übersprungen – du kannst also ohne Sorge noch einmal importieren.' },
    {
      id: 'how',
      title: 'Wie fein sortiert?',
      target: `${I} .import__how`,
      text: '„Ordner wie im Browser“ macht aus jedem Unterordner eine Kategorie. „Nur oberste Ordnerebene“ gibt weniger, größere Kategorien. „Alles in eine Kategorie“ sammelt alles unter dem heutigen Datum. Pfeiltasten wählen.',
    },
    { id: 'go', title: 'Übernehmen', target: `${I} .import__go`, text: 'Übernimmt die neuen Sources in die Library. Portalen wird dabei nichts zugeordnet – deine Desks bleiben, wie sie sind.' },
    {
      id: 'sort',
      title: 'Danach: Sortierhilfe',
      when: I,
      text: `${t('sortHelp')} ${TM.importAgain}`,
    },
    {
      id: 'sendToo',
      title: 'Noch ein Tipp: „Öffnen in“',
      when: I,
      text: 'Du kennst jetzt den Lesezeichen-Manager deines Browsers. Dort lässt sich in einer Minute auch „Öffnen in“ einrichten: ein Lesezeichen in der Leiste, das jede offene Seite mit einem Klick an E-Sources schickt.',
      action: 'Anleitung zeigen',
    },
  ],
  send: sendTour(browserOf(currentUa()), modKey(currentUa())),
  // F-171 Stufe 1 (V20) und Stufe 2 (V36): Darstellung, Akzent, Farben des Desks; weiter in der Tour „Farben“
  design: [
    {
      id: 'design',
      title: 'Design anpassen',
      text: `${t('design')} ${TM.designIntro}`,
    },
    {
      id: 'theme',
      title: 'Darstellung',
      target: `${D} .design__theme`,
      text: 'Das Rad wählt Dunkel, Hell oder „Wie System“ – dann folgt E-Sources der Einstellung deines Geräts. Es dreht mit Scrollen, Klick oder Pfeiltasten.',
    },
    {
      id: 'retro',
      title: 'Alte Systeme',
      target: `${D} .design__oldsys`,
      text: 'Darunter stehen Stile im Look älterer Systeme. Wählst du einen, steht das Rad oben zwischen den Rasten auf dessen Namen.',
    },
    {
      id: 'accent',
      title: 'Akzentfarbe',
      target: `${D} .design__accent .design__wheel`,
      text: 'Die Akzentfarbe färbt Knöpfe, Rahmen, Markierungen und den Lichtkegel der Main Stage. Dreh das Rad – die Farbe gilt sofort für alle Desks.',
    },
    {
      id: 'custom',
      title: 'Eigene Farbe',
      target: `${D} .design__accent .look__custom`,
      text: 'Hier wählst du jede beliebige Farbe. Ist sie zu blass oder zu grell für die Darstellung, erscheint darunter ein Hinweis zum Kontrast.',
    },
    {
      id: 'tints',
      title: 'Slots und Portale',
      target: `${D} .design__tints`,
      text: 'Hier siehst du, wie viele Slots und Portale dieses Desks eigene Farben haben. Ein Knopf setzt alle auf einmal auf die Farben des Desks zurück – mit „Rückgängig“, falls es zu schnell ging.',
    },
    {
      id: 'more',
      title: 'Farben je Portal und Kategorie',
      text: 'Eigene Farben für ein Portal oder seinen Slot, die Kategorie mit Farbe und Zeichen wählst du am Portal: ⋮ Portal-Optionen → „Farben …“. Dort gibt es eine eigene kurze Tour – der Knopf öffnet sie für das aktive Portal.',
      action: 'Farben zeigen',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      target: `${D} .design__tour`,
      text: 'Über diesen Knopf, die Hilfe (?) oder die Suche („Tour Design“) startest du diese Tour jederzeit wieder. Esc schließt den Dialog.',
    },
  ],
  // F-171 Stufe 2: im Dialog „Farben“ – Portal, Slot, Kategorie (Farbregel, Zeichen), Vorrang, Regelübersicht
  colors: [
    {
      id: 'intro',
      title: 'Farben eines Portals',
      text: `${TINT_TEXT.short} ${TM.colorsIntro}`,
    },
    {
      id: 'portal',
      title: 'Dieses Portal',
      target: `${K} section[aria-labelledby="colors-portal"]`,
      text: 'Rahmen = farbige Linie um das Portal, Akzent = Leuchten, Portalname und Hervorhebungen. „Wie Slot“ übernimmt die Farbe von darunter; „Eigene Farbe“ erlaubt jede Farbe.',
    },
    {
      id: 'slot',
      title: 'Dieser Slot',
      target: `${K} section[aria-labelledby="colors-slot"]`,
      text: `${TINT_TEXT.slotNote} ${TM.slot}`,
    },
    {
      id: 'category',
      title: 'Kategorie',
      target: `${K} #colors-cat`,
      text: `${CATEGORY_TEXT.intro} ${TM.category}`,
    },
    {
      id: 'catColors',
      title: 'Farbregel der Kategorie',
      target: `${K} .colors__row:has(#colors-cf)`,
      text: 'Diese Farben gelten für alle Portale der Kategorie auf allen Desks – z. B. alle Editoren mit grünem Rahmen. So entsteht eine Farbregel.',
    },
    {
      id: 'catNone',
      title: 'Farbregel der Kategorie',
      unless: `${K} #colors-cf`,
      text: 'Sobald das Portal eine Kategorie hat, erscheinen hier ihre Rahmen- und Akzentfarbe und ihr Zeichen. Die Farben gelten dann für alle Portale der Kategorie auf allen Desks – z. B. alle Editoren mit grünem Rahmen.',
    },
    {
      id: 'icon',
      title: 'Zeichen der Kategorie',
      target: `${K} .colors__icons`,
      text: 'Das Zeichen steht vor dem Kategorienamen – im Portal, in der Library und in den Regeln. „Vorschlag“ wählt es nach dem Namen; Pfeiltasten wählen ein anderes.',
    },
    {
      id: 'order',
      title: 'Was gilt, wenn mehreres passt?',
      text: 'Vorrang hat immer das Nächste: erst das Portal, dann der Slot, dann die Kategorie, zuletzt der Desk. „Alles wie Desk“ oben löscht die Farben von Portal und Slot auf einmal.',
    },
    {
      id: 'rules',
      title: 'Regelübersicht',
      text: `Alle Farbregeln stehen auch im Cockpit unter „Regeln“ – mit einem Satz je Regel. Ein Häkchen schaltet eine Regel aus, ohne sie zu löschen. Wieder starten: Knopf „Tour“ im Dialog, Hilfe (?) oder Suche („Tour Farben“).`,
      action: 'Regeln zeigen',
    },
  ],
  // F-202 Stufe 4: alle Stellen, an denen man einstellt, wie sich eine Source verhält und wie sie angezeigt wird
  sources: [
    {
      id: 'intro',
      title: 'Verhalten von Sources einstellen',
      text: 'Diese Tour zeigt alle Stellen, an denen du festlegst, wie sich eine Source verhält und wie sie aussieht – mit → weiter, mit Esc beenden.',
    },
    {
      id: 'pauseSign',
      title: 'Pause-Zeichen am Tab',
      target: `${P} .tab__pause`,
      text: 'Steht hinten am Tab vor dem ×. Schlicht = pausiert nach der eingestellten Zeit, hervorgehoben = gerade pausiert, rot durchgestrichen = pausiert nie. Ein Klick öffnet ein kleines Menü:',
      list: TM.pauseList(PAUSE_TEXT.keepTabMenu, PAUSE_TEXT.keepPanelMenu),
    },
    {
      id: 'star',
      title: 'Stern in der Adresszeile',
      target: `${P} .win__star`,
      text: 'Speichert die Source in der Library oder bearbeitet sie (gefüllter Stern = schon gespeichert): Titel, Kategorie, Tags, Notiz, „Nie pausieren“, das Rad „Öffnen“ (Automatisch · Im Portal · Außerhalb – nur für diese Source) und in welchen Portalen sie in der Library steht.',
    },
    {
      id: 'library',
      title: 'Library dieses Portals',
      target: `${P} .win__coll`,
      text: 'Oben schaltet das Rad zwischen „Sources“ und „Notizen“ (die Notizen zu diesem Portal). Unter „Sources“ stehen die Sources dieses Portals, mit „Alle“ die ganze Library. Das Pause-Zeichen vorne an jeder Source schaltet „nie pausieren“ um (rot = nie); mit Haken stellst du mehrere auf einmal ein. Der Stern je Zeile nimmt eine Source in dieses Portal auf, ✎ bearbeitet sie.',
    },
    {
      id: 'cockpit',
      title: 'Alle Sources im Cockpit',
      target: '.toolbar .focus-meter',
      text: 'Ein Klick auf die Fokusanzeige öffnet das Cockpit. Unter „Library“ stehen alle Sources nach Kategorie – mit Suchfeld, Pause-Zeichen je Zeile und Haken für mehrere auf einmal. Oben dasselbe Rad „Sources · Notizen“ wie im Portal.',
    },
    {
      id: 'colors',
      title: 'Kategorie und Farben',
      target: `${P} .win__options > button`,
      text: TM.sourcesColors(TINT_TEXT.menu, CATEGORY_TEXT.intro),
    },
    {
      id: 'launcher',
      title: 'Seiten, die sich nicht einbetten lassen',
      target: '.toolbar .tb-launcher',
      text: 'Manche Seiten verbieten das Anzeigen in einem Portal. Solche Sources landen von selbst im Launcher und öffnen außerhalb – in neuem Tab oder neuem Fenster, das wählst du im Launcher (Strg/⌘+Klick nimmt das andere). Im Portal hilft „Trotzdem hier versuchen“. Für eine einzelne Source stellst du es im Rad „Öffnen“ beim Bearbeiten ein – das geht vor der Domain.',
    },
    {
      id: 'settings',
      title: 'Einstellungen',
      target: 'button.tb-gear',
      text: 'Im Zahnrad stellst du ein, nach wie viel Zeit Unbenutztes pausiert, und ob vor jeder Source das Symbol ihrer Webseite steht (sonst der Anfangsbuchstabe).',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Diese Tour findest du jederzeit in der Hilfe (?) und in der Suche („Tour Sources“).',
    },
  ],
  // F-217 (V98): Notizen & Aufgaben (seit V189 „Notizen & Dokumente“) am Desk (F-206 Schritte 3–8); Schritte ohne Ziel (kein Pad offen …) entfallen
  notes: [
    {
      id: 'intro',
      title: 'Notizen & Dokumente',
      text: 'Eine Notiz ist ein eigenes Ding: Du siehst sie im Notizblock, in einer To-do-Liste, auf einem Kanban-Board oder in der Eisenhower-Matrix – überall dieselbe Notiz. Diese Tour zeigt, wo du was findest. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'button',
      title: 'Der Knopf',
      target: '.toolbar .tb-newmenu',
      text: 'Hinter „New“: Im ersten Rad „Pad“ – neues Pad, Platz wählen (Lageplan), Rad „Pads“ (Verteilt · Im Dock · Ausgeblendet), Deckkraft. Ordnen kannst du Pads im Cockpit unter „Notizen“. Im zweiten „Note“ – neue Notiz, Eingang, Gedankenparkplatz, Handschrift (Alt/⌥+N), „Doc“ öffnet Word, Excel, PDF, „Task“ legt To-do, Kanban und Eisenhower an (Alt/⌥+B). Die Zahl am ersten Rad zeigt Pads, die gerade nicht zu sehen sind.',
    },
    {
      id: 'pad',
      title: 'Pad',
      target: '.pad:not(.pad--docked)',
      text: 'Ein Pad schwebt über dem Desk, nie über der Main Stage. Am Kopf ziehen versetzt es, Alt+Pfeil per Tastatur, Alt+Umschalt+Pfeil ändert die Größe.',
    },
    {
      id: 'sheets',
      title: 'Sheets',
      target: '.pad .pad__tabs',
      text: 'Jedes Pad hat Reiter – die Sheets: Notizblock, To-do-Liste, Kanban-Board, Eisenhower-Matrix. Mit + legst du eins an; F2 benennt um. Eine Notiz lässt sich in mehreren Sheets zeigen.',
    },
    // V153 (K14, I1–I9 entschieden): Eingang und Gedankenparkplatz
    {
      id: 'inbox',
      title: 'Eingang',
      target: '.pad .pad__tab[data-sheet="inbox"]',
      text: 'Der Eingang sammelt alles, was du schnell erfasst: Gedankenparkplatz, Dock-Notiz und „Neue Notiz“ im Portal. Die Zahl am Reiter zeigt die offenen Einträge. Mit V sortierst du ein – in ein anderes Sheet, eine Eisenhower-Matrix oder ein Projekt. Den Eingang gibt es immer genau einmal; umbenennen geht, löschen nicht.',
    },
    {
      // V158: Eingang ist in keinem Pad offen – Schritt trotzdem zeigen (mittig) und sagen, wo er zu finden ist
      id: 'inboxClosed',
      title: 'Eingang',
      unless: '.pad .pad__tab[data-sheet="inbox"]',
      text: 'Der Eingang sammelt alles, was du schnell erfasst: Gedankenparkplatz, Dock-Notiz und „Neue Notiz“ im Portal. Mit V sortierst du ein – in ein anderes Sheet, eine Eisenhower-Matrix oder ein Projekt. Gerade ist er in keinem Pad offen: Im Cockpit unter „Notizen“ zeigt ein Klick auf „Eingang“ ihn im obersten Pad.',
    },
    {
      id: 'parking',
      title: 'Gedankenparkplatz',
      text: 'Alt/⌥+E öffnet überall ein kleines Feld oben in der Mitte. Enter legt den Gedanken in den Eingang, Umschalt+Enter macht eine neue Zeile, Esc schließt – und du bist wieder genau dort, wo du warst.',
    },
    {
      id: 'sources',
      title: 'Quellen',
      target: '.pad .srcs:not(.people)',
      text: 'Verbindet die Notiz mit Seiten – auch mit einer Stelle darin (Minute im Video, Seite im PDF). „+ Quelle“ oder Alt/⌥+Q, oder einen Portal-Reiter hierher ziehen. Ein Klick öffnet die Seite an der Stelle.',
    },
    {
      id: 'people',
      title: 'Zuständig und Aufwand',
      target: '.pad .people',
      text: 'Wer die Aufgabe erledigt und wie viele Stunden sie braucht. Neue Notizen gehören erst dir. Alt/⌥+Z wählt; in Listen und Boards Z, Umschalt+Z und Q für „Nur meine“.',
    },
    {
      id: 'dock',
      title: 'Dock',
      target: '.dock',
      text: 'Die Leiste am rechten Rand für Pads, die immer griffbereit sein sollen – oben deine eigenen, darunter die aus dem anderen Bereich (Task Desk bzw. Source/Project Desk). Die anderen Slots rücken dafür zusammen, die Main Stage bleibt gleich breit.',
    },
    {
      id: 'mode',
      title: 'Notes & Docs Desk · Task Desk · Project Desk · Source Desk',
      target: '.toolbar .tb-mode',
      text: '„Notes“ legt die Pads dieses Desks wie Slots nebeneinander – eine Arbeitsfläche nur für Notizen. „Tasks“ kachelt die Aufgaben-Pads unter der Leiste „Alle Aufgaben“ (mit eigenen Aufgaben-Layouts und einer Main Stage für Dokument, Notiz oder Portal), „Projects“ die Projekte, „Sources“ bringt die Portale zurück.',
    },
    {
      id: 'portalNotes',
      title: 'Notizen am Portal',
      target: 'main .win__notes',
      text: 'Hat eine Seite Notizen, zeigt der Portal-Kopf das Zeichen mit Zahl. Ein Klick listet sie; Enter öffnet im Pad, „Neue Notiz zu dieser Seite“ legt eine verknüpfte an.',
    },
    {
      id: 'focusLine',
      title: 'Fokus-Zeile',
      target: '.toolbar .tb-clock',
      text: 'Ein Klick auf die Uhr (Alt/⌥+D) zeigt oben, wie viel Arbeit diese Woche auf dir liegt, gegen deine Zeit, z. B. „Diese Woche 32 von 40 h“ – ruhig, gelb ab 80 %, rot über 100 %. „Fokus im Cockpit …“ öffnet den Fokus im Cockpit.',
    },
    // V322 (F-276, Doc V320 Abschnitt 6): Aufgaben verteilen
    {
      id: 'spread',
      title: 'Aufgaben verteilen',
      text: 'Im ⋮ des Pads einer To-do-Liste oder eines Kanban-Boards verteilt „Verteilen …“ die offenen Aufgaben bis zu einer Deadline auf Tage und Personen – mit Vorschau, Warnung und „Rückgängig“; in „Mehrere …“ (auch in „Alle Aufgaben“) nur die Auswahl. Danach steht die Planzeile über dem Sheet, und jeden Morgen kommt ein Tagesboard mit den Aufgaben des Tages – Unerledigtes wandert mit, „Nächste holen“ holt mehr.',
    },
    {
      id: 'cockpit',
      title: 'Ordnen im Cockpit',
      text: 'Im Cockpit unter „Notizen“ siehst du alle Pads und Sheets aller Desks, unter „Personen“ wer wie viel Zeit hat. F6 springt reihum durch Kopfleiste, Slots, Dock und Pads.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Diese Tour findest du im Rad „New“ auf der Seite „Note“, in der Hilfe (?) und in der Suche („Tour Notizen“).',
    },
  ],
  // F-217 (V98): Main Stage (F-207 Stufe 1, F-206 Schritt 9)
  stage: [
    {
      id: 'intro',
      title: 'Main Stage',
      text: 'Die Main Stage ist der Slot, auf den du schaust und aus dem du arbeitest. Je Desk gibt es eine. Pads und Dock liegen nie darüber. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'spot',
      title: 'Scheinwerfer',
      target: 'main .win__stagebtn',
      text: 'Ein Klick macht diesen Slot zur Main Stage; eine neue löst die alte ab, „Rückgängig“ steht direkt daneben. Ohne Stage erscheint der Scheinwerfer, wenn du über den Portal-Kopf fährst oder mit Tab hinkommst.',
    },
    {
      id: 'cone',
      title: 'Lichtkegel',
      target: 'main .win__cone',
      text: 'So erkennst du die Stage: Lichtkegel in der Akzentfarbe und das Wort „Stage“ am Scheinwerfer. Im Kontrastmodus steht stattdessen ein Rahmen.',
    },
    {
      id: 'menu',
      title: 'Im Menü ⋮',
      target: `${P} .win__options > button`,
      text: '„Auf die Main Stage“ schaltet um – auch ohne Maus und auf Touch-Geräten. „Main Stage …“ öffnet die Einstellungen.',
    },
    {
      id: 'settings',
      title: 'Main Stage …',
      text: 'Ein Klick auf den Scheinwerfer der Stage öffnet die Einstellungen am Ort:',
      list: [
        'Im Layout: Frei · Fest – fest heißt: nicht ziehen, nicht tauschen, nicht verschieben, nicht schließen',
        'Mindestgröße: kleiner lässt sich die Stage nicht ziehen („Heutige Größe nehmen“)',
        'Auf allen Desks: die Stage steht auch auf den anderen Desks an derselben Stelle – die Seite lädt beim Wechsel nicht neu; darunter „Auch auf Desks mit Projekt-Filter“. In einem anderen Desk holt „Hierher holen“ sie samt Slot dorthin',
        'Von der Main Stage nehmen',
      ],
    },
    {
      id: 'pads',
      title: 'Pads und Dock',
      text: 'Neue Pads legen sich neben die Stage; ziehst du eins darüber, springt es zurück. Der Lageplan sperrt Plätze über der Stage. Öffnet sich das Dock, rücken nur die anderen Slots zusammen.',
    },
    {
      id: 'cockpit',
      title: 'Im Cockpit',
      text: 'Unter „Portale“ macht die Taste S einen Slot zur Main Stage – auch auf anderen Desks. Der Scheinwerfer im Radar zeigt, wo sie ist.',
    },
    {
      id: 'source',
      title: 'Quellen aus Notizen',
      text: 'Klickst du in einer Notiz auf eine Quelle, die nirgends offen ist, öffnet sie in der Main Stage.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Diese Tour findest du in „Main Stage …“, in der Hilfe (?) und in der Suche („Tour Main Stage“).',
    },
  ],
  // V110 (F-226): Formulare nach GPM – Kapitel, Zeilen, Pflichtfelder, gerechnet, Felder, Pad im Vollbild
  forms: [
    {
      id: 'intro',
      title: 'Formulare',
      text: 'Die Formulare folgen dem GPM-Leitfaden für die Zertifizierung IPMA Level D: Du gibst das Projekt so ein, wie es im Projektreport steht – und alles, was du hier einträgst, steht auch im Steckbrief, im PSP, im Gantt und bei den Risiken (und umgekehrt). Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'chapter',
      title: 'Kapitel',
      target: '.pjf .pjf__chapter',
      text: 'Das Rad „Kapitel“ wählt das Formular in der Reihenfolge des GPM-Leitfadens: 2 Steckbrief, Ziele, Zielkonflikte, Auflagen · 3.1 Abnahmekriterien · 4 Stakeholder und Portfolios · 5 Chancen und Risiken · 6 Organisation (AKV), Kommunikationsplan, Dokumentation · 7 Phasen, Meilensteine, Meilenstein-Trendanalyse · 8 Arbeitspakete und ihre Beschreibung · 9 Prüfung am Lieferobjekt · 10 Ressourcen und Einsatz · 11 Kostenganglinie, Earned Value, Beschaffung · 12 Statusbericht · 13 Veränderung · 14 Abschluss und Lessons Learned · 15 Selbstreflexion · 16 Anlagen · 17.1 Abkürzungsverzeichnis/Glossar (eigene Abkürzungen; im Bericht verlinkt). Maus darüber und scrollen oder klicken; mit der Tastatur Pfeile.',
    },
    {
      id: 'computed',
      title: 'Gerechnete Formulare',
      target: '.pjf .pjf__figure',
      text: 'Manche Formulare rechnet E-Sources selbst und zeigt sie als Grafik mit Tabelle: Kostenganglinie, Earned Value (mit Summenzeile für das Projekt) und die Meilenstein-Trendanalyse. Die MTA bekommt mit jedem Statusbericht einen neuen Punkt – der Bericht hält die Termine der Meilensteine fest. Hier gibt es kein „+ Zeile“.',
    },
    {
      id: 'table',
      title: 'Zeilen und Zellen',
      target: '.pjf .pjf__body',
      text: 'Jede Zeile ist ein echtes Objekt des Projekts (Ziel, Stakeholder, Arbeitspaket …). Tab wandert durch die Felder, Enter übernimmt, Esc verwirft; Alt/⌥+↑/↓ verschiebt die Zeile. Löschen geht mit Rückgängig am Ort.',
    },
    {
      id: 'add',
      title: 'Neue Zeile',
      target: '.pjf .pjf__addrow',
      text: '„+ Zeile“ legt eine neue Zeile in diesem Formular an – im Formular „Einsatz je AP“ wählst du dafür Arbeitspaket und Ressource.',
    },
    {
      id: 'open',
      title: 'Pflichtfelder',
      target: '.pjf .pjf__open',
      text: 'Hier steht, wie viele Pflichtfelder nach GPM noch leer sind; leere Pflichtfelder sind in der Tabelle markiert. Werte mit der Marke „gerechnet“ ergeben sich aus anderen Angaben – z. B. W und A aus EW % und Tragweite, Aufwand und Kosten aus den Einsätzen. Eine Eingabe von Hand geht vor.',
    },
    {
      id: 'fields',
      title: 'Felder',
      target: '.pjf .pjf__fieldsbtn',
      text: '„Felder“ blendet Spalten aus (GPM-Pflichtfelder bleiben), legt eigene Felder an (Text, Zahl, Datum, Auswahl, Ja/Nein, Person; auch als Pflicht) und speichert alle Formulare des Projekts als eigene Vorlage für andere Projekte.',
    },
    {
      id: 'outline',
      title: 'Gliederung',
      target: '.pjf .pjf__outlinebtn',
      text: '„Gliederung“ zeigt alle Blätter der Vorlage wie ein Inhaltsverzeichnis: verschieben (ziehen oder Alt/⌥+Pfeil), ein- und ausrücken, Titel und Untertitel ändern, Blätter aus dem Bericht nehmen, Nummern automatisch zählen lassen. Die mitgelieferte Vorlage kopierst du dafür zuerst – die Inhalte bleiben immer an ihrem Blatt.',
    },
    {
      id: 'report',
      title: 'Bericht',
      target: '.pjf .pjf__report',
      text: '„Bericht“ setzt alle Formulare zu einem Projektbericht zusammen – mit Deckblatt, Inhaltsverzeichnis, Kopf- und Fußzeile und „Seite x von y“, breite Tabellen im Querformat. Im neuen Fenster sicherst du ihn über „Drucken bzw. als PDF sichern“.',
    },
    {
      id: 'pad',
      title: 'Im Pad',
      target: '.pjf .workpad__open',
      text: '„Im Pad“ öffnet die Formulare im Pad im Vollbild – mit mehr Platz zum Ausfüllen. Dort wechselst du oben zwischen Formularen und Entscheidungen, Alt/⌥+Enter schaltet zwischen Vollbild und Fenster, Esc im Kopf schließt.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Über den Knopf „Tour“ in den Formularen, die Hilfe (?) oder die Suche („Tour Formulare“) startest du diese Tour jederzeit wieder.',
    },
  ],
  // V111 (F-222): Entscheidungen – Nutzwertanalyse Schritt für Schritt (Projekt-Ansicht, Cockpit oder Pad)
  decisions: [
    {
      id: 'intro',
      title: 'Entscheidungen',
      text: 'Eine Nutzwertanalyse vergleicht mehrere Lösungen nach gewichteten Kriterien und macht die Wahl nachvollziehbar – nach IPMA ICB4 und wie die Vorlage aus der Weiterbildung, nur als Werkzeug statt Tabelle. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'why',
      title: 'Wozu?',
      target: '.dc .dc__why',
      text: 'Der Satz oben sagt, wann sich die Analyse lohnt: mehrere Lösungen und mehrere Gesichtspunkte. Bei nur einem Gesichtspunkt oder einer klaren Sache lass sie weg.',
    },
    {
      id: 'list',
      title: 'Liste und Anlegen',
      target: '.dc .dc__top',
      text: '„+ Entscheidung“ legt eine neue an (3 Kriterien, 2 Lösungen), „Beispiel ansehen“ eine fertig bewertete zum Ausprobieren. Im Cockpit wählt das Rad „Zeigen“ alle, freie oder die eines Projekts. Neu anlegen geht auch über „+ Sheet“ im Pad.',
    },
    {
      id: 'steps',
      title: 'Rad „Schritt“',
      target: '.dc .dc__stepbar',
      text: 'Die Analyse geht in vier Schritten: Kriterien · Paarvergleich · Bewertung · Ergebnis. Vorn steht immer nur der aktuelle Schritt – du musst die Reihenfolge nicht einhalten. „Noch offen“ darunter sagt, was bis „Bewertet“ fehlt.',
    },
    {
      id: 'crit',
      title: 'Kriterien und Gewichte',
      target: '.dc .dc__main',
      text: 'Erst die Kriterien, dann die Lösungen. Jedes Kriterium bekommt ein Gewicht in %, zusammen 100 % („Auf 100 % verteilen“ hilft). Muss-Kriterien sind ein Vorfilter: Wer sie nicht erfüllt, scheidet aus. Zeilen ziehst du am Griff ⠿ an eine andere Stelle, mit der Tastatur über ↑ ↓.',
    },
    {
      id: 'pair',
      title: 'Paarvergleich',
      text: 'Unsicher bei den Gewichten? Im Schritt „Paarvergleich“ fragt E-Sources je Paar „Was ist wichtiger?“ und rechnet daraus die Gewichte. „Gewichte übernehmen“ trägt sie ein; von Hand nachstellen geht danach.',
    },
    {
      id: 'score',
      title: 'Bewertung, Punkte und Bezüge',
      text: 'Im Schritt „Bewertung“ gibst du je Lösung und Kriterium 0–10 (0 gar nicht · 5 teilweise · 10 voll); unter der Tabelle steht die Begründung des gewählten Felds. Das Rad „Punkte“ zeigt auf Wunsch Gewicht × Bewertung je Zelle. „+ Bezug“ an einer Lösung verbindet Notiz, Source, Person oder Feedback – z. B. das Angebot.',
    },
    {
      id: 'rank',
      title: 'Rangliste',
      target: '.dc .dc__side',
      text: 'Die Rangliste rechnet live mit: Nutzwert je Lösung, gestapelte Balken je Kriterium, ausgeschiedene am Ende. So siehst du bei jeder Eingabe, was sie bewirkt.',
    },
    {
      id: 'result',
      title: 'Entscheiden',
      text: 'Im Schritt „Ergebnis“ entscheidest du für eine Lösung. Weichst du vom Sieger ab, ist eine Begründung Pflicht. Danach ist die Analyse gesperrt (Spur bleibt), „Wieder öffnen“ hebt die Sperre auf. In Projekten braucht Entscheiden die Befugnis „Entscheiden“; Markdown und CSV gibt es zum Weitergeben.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Über den Knopf „Tour“ bei den Entscheidungen, die Hilfe (?) oder die Suche („Tour Entscheidungen“) startest du diese Tour jederzeit wieder.',
    },
  ],
  // V201 (F-189, „später Tour“): Im Web suchen – Suche oben, Adresszeile, Treffer herüberziehen, Tastaturweg, Suchmaschine
  web: [
    {
      id: 'intro',
      title: 'Im Web suchen',
      text: 'Google und andere Suchmaschinen lassen sich nicht in ein Portal einbetten. E-Sources öffnet die Suche darum in einem eigenen Fenster rechts daneben – einen Treffer holst du dann herüber. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'search',
      title: 'Suche oben',
      target: '.toolbar .search-tab',
      text: 'Tippe einen Suchbegriff ohne Adresse: Unter den Treffern aus Library, Notizen und Funktionen steht zuletzt „… im Web suchen“. Pfeiltasten wählen, Enter öffnet die Suchmaschine im Fenster rechts neben E-Sources.',
    },
    {
      id: 'address',
      title: 'Adresszeile eines Portals',
      target: `${P} input[data-address]`,
      topLeft: true,
      text: 'Dasselbe in der Adresszeile: Text statt Adresse zeigt „Öffnen: …“, passende Sources aus der Library und zuletzt „… im Web suchen“. Eine Adresse öffnet direkt in diesem Portal.',
    },
    {
      id: 'drag',
      title: 'Treffer herüberziehen',
      target: P,
      text: 'Zieh einen Treffer aus dem Suchfenster in E-Sources: auf ein leeres Portal = dort öffnen; auf ein Portal mit Seite erscheint „Hier öffnen | Als neuer Tab“; auf die Tab-Leiste = neuer Tab (bis 7 Tabs). Lesezeichen aus der Lesezeichenleiste des Browsers ziehst du genauso.',
    },
    {
      id: 'keys',
      title: 'Ohne Ziehen',
      text: 'Per Tastatur oder auf dem iPad: im Suchfenster die Adresse kopieren und in die Adresszeile eines Portals einfügen (Enter öffnet). Noch schneller geht es mit dem Lesezeichen „An E-Sources senden“ – ein Klick schickt die offene Seite ins aktive Portal (Tour „An E-Sources senden“).',
    },
    {
      id: 'engine',
      title: 'Suchmaschine wählen',
      target: '.toolbar button.tb-gear',
      text: 'Welche Suchmaschine öffnet, stellst du im Zahnrad unter „Suchmaschine“ ein – Google, DuckDuckGo, Ecosia oder Bing.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Über die Hilfe (?) oder die Suche („Tour Web-Suche“) startest du diese Tour jederzeit wieder.',
    },
  ],
  // V106 (F-225 Rest, F-217): Project Desk – Liste, Ansichten, Steckbrief, Instanzen, Meldungen
  projects: [
    {
      id: 'intro',
      title: 'Projekte',
      text: 'Der Project Desk zeigt deine Projekte wie die Projektübersicht in MS Project bzw. iTaskX – aufgebaut nach IPMA ICB4. Diese Tour zeigt, wo du was findest, und stellt dafür beim gewählten Projekt die Ansicht „Steckbrief“ ein. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'list',
      title: 'Projektliste',
      target: `${PJ} .pj__table`,
      text: 'Name (Unterprojekte eingerückt), Zustand, Termine, Fortschritt, Vorgänge, Aufwand, Meilensteine und Verzug. Pfeile wählen ein Projekt, F2 benennt um, Entf löscht – mit Rückgängig am Ort.',
    },
    // V183 (Doc „V183 – Personen in der Projekt-Suche“, S8/S10; Enrico: „Muss auch in der Tour gut erklärt sein.“)
    {
      id: 'find',
      title: 'Suche im Projekt',
      target: `${PJ} .pjq__input`,
      text: 'Dieses Feld sucht nur im gewählten Projekt (mit Unterprojekten) – Vorgänge, Register-Einträge, Dokumente und jede Zeile jedes Formulars: Rollen, Stakeholder, Ziele, Umfeld-Portfolio, Lessons Learned … Gibt es noch kein Projekt, sucht es in allen; am Ende der Liste schaltet „In allen Projekten suchen“ auf alle um. Das Feld sagt immer, wo es sucht. Enter öffnet genau dort, die Zeile mittig mit Fokus. Bei einer Person zeigt „Alles von …“ nur ihre Vorgänge, Risiken, Rollen und Stakeholder (Marke „@Name“, Rückschritt nimmt sie weg). Alt/⌥+S springt hinein; die Suche oben (Strg/⌘+K) findet dasselbe zusammen mit Portalen und Library.',
    },
    {
      id: 'views',
      title: 'Ansicht',
      target: `${PJ} .pj__viewwheel`,
      pic: 'PSP', // V177 (F-157): Abb. 10
      text: 'Das Rad wählt, was zum gewählten Projekt steht: Steckbrief, Formulare (Kapitel nach GPM), PSP (Projektstrukturplan), Gantt (Balkenplan), Netzplan, Ressourcen, Kanban, Backlog (Scrum), Risiken, Änderungen, Entscheidungen (Nutzwertanalyse) und Meldungen. Maus darüber und scrollen oder klicken; mit der Tastatur Pfeile. Häufig Genutztes rückt nach vorn – ⋮ daneben heftet an oder blendet aus.',
    },
    // V117 (F-217): Basisplan, Netzplan, Ressourcen, Arbeitskalender, Inside
    {
      id: 'plan',
      title: 'Gantt und Basisplan',
      target: `${PJ} .pj__viewwheel`,
      pic: 'Gantt', // V177 (F-157): Abb. 11
      text: 'Ansicht › „Gantt“ zeigt den Balkenplan mit Vorgängen, Meilensteinen und Abhängigkeiten. „Basisplan speichern“ friert den Plan als Soll ein; danach steht unter jedem Balken grau der Basisplan und die Abweichung in Tagen – wie in MS Project.',
    },
    {
      id: 'net',
      title: 'Netzplan',
      target: `${PJ} .pj__viewwheel`,
      pic: 'Netzplan', // V177 (F-157): Abb. 12
      text: 'Ansicht › „Netzplan“ zeigt jeden Vorgang als Kasten mit frühestem und spätestem Start und Ende, Dauer und Puffer (P). Rot ist der kritische Pfad: Verzögert sich dort etwas, verschiebt sich das Projektende. Pfeile wandern zwischen den Kästen, Enter öffnet die Notiz.',
    },
    {
      id: 'res',
      title: 'Ressourcen',
      target: `${PJ} .pj__viewwheel`,
      text: 'Ansicht › „Ressourcen“ zeigt je Person die geplanten Stunden je Woche gegen ihre Kapazität – rot heißt überlastet. ▸ klappt die Vorgänge auf, „Vorgänge zeigen“ alle auf einmal; ein Klick öffnet die Notiz.',
    },
    // V213 (F-104): Scrum
    {
      id: 'scrum',
      title: 'Scrum: Backlog und Sprints',
      target: `${PJ} .pj__viewwheel`,
      text: 'Ansicht › „Backlog“ plant wie Jira Scrum (bei Vorgehen „agil“ oder „hybrid“): oben die Sprints – Zeitkästen von 1 bis 4 Wochen –, unten das Product Backlog mit allen offenen Stories ohne Sprint. Stories ziehst du in einen Sprint, Story Points schätzen den Umfang. „Sprint starten“ merkt die Zusage, „Sprint abschließen“ fragt, wohin Offenes geht. Darunter Burndown (Rest-Points je Tag) und Velocity (erledigte Points je Sprint). Läuft ein Sprint, zeigt „Kanban“ zuerst nur seine Stories.',
    },
    {
      id: 'calendar',
      title: 'Arbeitskalender',
      target: `${PJ} .pj__cal`,
      open: `${PJ} .pj__admin`,
      text: 'Im Steckbrief legst du die Feiertage nach Bundesland und eigene freie Tage fest. Das Rad „Kalender“ wählt: gemeinsam für alle Projekte oder ein eigener nur für dieses Projekt (wie in MS Project). Gantt, Netzplan, Ressourcen und Fokus rechnen nur mit Arbeitstagen.',
    },
    {
      id: 'desk',
      // V234 (F-255, Enrico 13:57 „Denke daran die Tour dahingehend auch korrekt anzupassen“): Projekt-Filter statt Inside
      title: 'Projekt-Filter',
      target: `${PJ} .pj__owndesk`,
      text: 'Ein Desk kann nur ein Projekt zeigen: „Eigener Desk“ legt einen Desk nur für dieses Projekt an – oder „Nur dieses Projekt zeigen“ daneben nimmt den Desk, auf dem du gerade bist. Dann steht oben links neben dem Desk-Namen „Nur <Projekt>“, der Desk trägt Name und Farbe des Projekts, oben wechselt ein Umschalter das gezeigte Projekt (ohne den Filter zu ändern), neue Notizen bekommen das Projekt, und Suche, Library-Notizen und Fokus zeigen nur dieses. × am Chip hebt den Filter auf, „Alles zeigen“ im Chip-Menü lockert ihn nur für Suche, Notizen und Fokus.',
    },
    {
      id: 'exchange',
      title: 'Import und Export',
      target: `${PJ} .pj__xchg`,
      text: '„Exportieren …“ fragt nach dem Format und speichert das Projekt als XML für MS Project oder iTaskX bzw. als JSON-Datei eines Trello-Boards; „Importieren …“ hier liest so eine Datei wieder in dieses Projekt ein: Eine Vorschau zeigt Neues, Geändertes und Konflikte, du entscheidest je Zeile. Was E-Sources nicht kennt, bleibt erhalten und geht beim nächsten Export zurück – nichts geht verloren.',
    },
    // V234 (F-255, PJ4): „Importieren …“ als neues Projekt steht oben in der Projektliste neben „+ Projekt“
    {
      id: 'pjimport',
      title: 'Projekt importieren',
      target: `${PJ} .pj__import`,
      text: '„Importieren …“ neben „+ Projekt“ lädt eine Datei als neues Projekt mit eigenem Desk: XML aus MS Project oder iTaskX, JSON eines Trello-Boards (Listen werden ein Kanban-Sheet), Tabelle (CSV aus Excel, Asana, Jira, Planner, Todoist) oder Kalender (.ics). Die Meldung mit „Rückgängig“ steht danach am neuen Desk.',
    },
    {
      id: 'brief',
      title: 'Steckbrief',
      target: `${PJ} .pj__brief`,
      open: `${PJ} .pj__admin`,
      text: 'Ziel, Termine, Budget und Organisation des Projekts – wie der Projektsteckbrief nach IPMA ICB4. Darüber steht, welche Angaben noch fehlen.',
    },
    {
      id: 'roles',
      title: 'Instanzen',
      target: `${PJ} .pj__roles`,
      open: `${PJ} .pj__admin`,
      text: 'Instanzen sind die Stellen, an die Meldungen zum Projekt gehen – ab Werk Projektleitung, Lenkungskreis und Auftraggeber. Du kannst sie umbenennen, bis zu 12 anlegen und je eine Person oder ein Team zuordnen.',
    },
    {
      id: 'report',
      title: 'Etwas melden',
      target: '.toolbar .tb-gear',
      text: 'Ein Problem, ein Wunsch oder eine Frage zum Projekt? Zahnrad › „Feedback …“ oder Alt/⌥+F: Im Project Desk zeigt das Rad „An“ schon das gewählte Projekt, das Rad „Instanz“ wählt, wer die Meldung bekommt.',
    },
    {
      id: 'inbox',
      title: 'Meldungen',
      target: `${PJ} .pj__viewwheel`,
      text: 'Unter Ansicht › „Meldungen“ stehen alle Meldungen an dieses Projekt; die Zahl am Rad zeigt neue. Mit der Befugnis „Feedback bearbeiten“ (Cockpit „Personen“) siehst du sie als Board und stellst über „Formular einstellen“ ein, welche Felder das Formular zeigt und welche Pflicht sind.',
    },
    {
      id: 'steer',
      title: 'Risiken und Änderungen',
      target: `${PJ} .pj__viewwheel`,
      text: 'Unter Ansicht › „Risiken“ und „Änderungen“ steuerst du das Projekt nach IPMA ICB4: Risiken mit Bewertung (W × A) und Risikomatrix, Änderungsanträge mit Auswirkung auf Termin, Kosten, Leistung und Umfang. Sie zählen nicht als Vorgänge. Aus einer Meldung wird eins mit „Wird zu …“ in ihrer Karte.',
    },
    // V252 (F-260 Schritt 5): zwei Projekte nebeneinander – Seiten, Übernehmen, Vergleichen, Koppeln
    {
      id: 'split',
      title: 'Zwei Projekte nebeneinander',
      target: `${PJ} .pj__splitwheel, ${PJ} .pj__splitbtn`,
      text: '„⧉ Vergleichen & Kopieren“ bzw. das Rad „Seiten“ öffnet ein zweites Projekt neben dem gewählten – nebeneinander oder übereinander. Jede Seite hat eigenes Rad „Projekt“, eigenes Rad „Ansicht“ und eigene Suchleiste; ⇄ tauscht die Seiten, ✕ schließt die zweite. Das aktuelle Projekt ist hell, die Vergleichsgrundlage dunkel.',
    },
    {
      id: 'copy',
      title: 'Übernehmen',
      target: `${PJ} .pj__splitwheel, ${PJ} .pj__splitbtn`,
      text: 'Vorgänge, Formularzeilen, ganze Formulare, Steckbrief-Felder, Entscheidungen, Kanban-Aufbau, Layout, Kalender, Einsatz und Dokumente ziehst du auf die andere Seite – oder Alt/⌥+Umschalt+C. Mit Umschalt bzw. Alt/⌥+Umschalt+V wird verschoben (mit Nachfrage). Kopien sind geplant, ohne Ist-Werte; „Rückgängig“ steht am Ort. „⧉ Neues Projekt aus …“ im Steckbrief legt ein Projekt mit dem ganzen Aufbau an, Termine und Phasen ab dem neuen Start.',
    },
    {
      id: 'compare',
      title: 'Vergleichen und Koppeln',
      target: `${PJ} .pj__cmpwheel, ${PJ} .pj__splitwheel, ${PJ} .pj__splitbtn`,
      text: 'Das Rad „Vergleich“ markiert „=“ gleich, „≠“ anders (Tooltip mit den Werten der anderen Seite) und blass „◌ nur in …“ – im PSP und Gantt genau an der Stelle, an der der Vorgang drüben steht; ebenso in Formularen, Kanban, Risiken, Änderungen und Entscheidungen. „Koppeln“ zeigt beide Seiten in derselben Ansicht und scrollt sie gleich, der Gantt mit gleicher Zeitachse ab Projektstart.',
    },
    {
      id: 'add',
      title: 'Neues Projekt',
      target: '#pj-add',
      text: '„+ Projekt“ legt ein Projekt an – auf Wunsch als Unterprojekt. Ähnliche Namen zeigt E-Sources schon beim Tippen.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      target: `${PJ} .pj__tour`,
      text: 'Über den Knopf „Tour“ hier oben, die Hilfe (?) oder die Suche („Tour Projekte“) startest du diese Tour jederzeit wieder.',
    },
  ],
  // V104 (F-217): Cockpit „Feedback“ (F-221) – Anwender sehen „Meine Meldungen“, mit „Bearbeitung“ das Board
  feedback: [
    {
      id: 'intro',
      title: 'Feedback',
      text: 'Hier stehen alle deine Meldungen – Fehler, Wünsche, Fragen und Lob. Neue meldest du mit dem Knopf „Feedback“ oben neben „?“ oder Alt/⌥+F, direkt an der Stelle, um die es geht. Mit → weiter, mit Esc beenden.',
    },
    {
      id: 'filter',
      title: 'Filtern und suchen',
      target: `${C}.is-feedback .fbb__bar`,
      text: 'Die Räder zeigen nur eine Art (Fehler, Wunsch, Frage, Lob) oder einen Schweregrad – wie stark etwas die Arbeit stört: stört kaum, behindert, blockiert. Die Suche findet Titel und Text.',
    },
    {
      id: 'list',
      title: 'Meine Meldungen',
      target: `${C}.is-feedback .fbb__mine`,
      text: 'Die neueste steht oben, mit Art, Schweregrad und Datum. „2 offen“ heißt: Zwei Angaben könnten noch helfen. Pfeile hoch/runter wandern, Entf löscht – mit Rückgängig direkt über der Liste.',
    },
    {
      id: 'board',
      title: 'Board (Bearbeitung)',
      target: `${C}.is-feedback .fbb__board`,
      text: 'Mit „Bearbeitung“ siehst du die Meldungen als Board wie Kanban: Neu, Gesichtet, Geplant, Erledigt, Verworfen. Ziehen oder Alt/⌥+Pfeil links/rechts verschiebt, Verworfen fragt am Ort nach dem Grund.',
    },
    {
      id: 'card',
      title: 'Genauer beschreiben',
      target: `${C}.is-feedback .fbb__card`,
      text: 'Klick oder Enter öffnet die Meldung: Was ist passiert, was hast du erwartet, warum ist es wichtig? „Noch offen: …“ springt zu den Feldern, die noch fehlen. Bilder hängst du an oder fügst sie mit Strg/⌘+V ein. Alles speichert von selbst.',
    },
    {
      id: 'file',
      title: 'Als Datei speichern',
      target: `${C}.is-feedback .fbb__file`,
      text: 'Speichert deine Meldungen als zwei Dateien in den Downloads – Markdown zum Lesen und JSON zum Weitergeben. So kommen sie zu uns.',
    },
    {
      id: 'triage',
      title: 'Bearbeitung',
      target: `${C}.is-feedback .fbb__triage`,
      when: `${C}.is-feedback .fbb__triage`,
      text: 'Nur mit der Befugnis „Feedback bearbeiten“ (Cockpit „Personen“): zeigt das Board mit dem Zustand und in den Karten Zustand, Bezüge, Vermerke und „Behoben in“. Gilt nur auf diesem Gerät.',
    },
    {
      id: 'again',
      title: 'Tour wieder starten',
      target: `${C} .overview__restart`,
      text: 'Über den Knopf „Tour“ im Cockpit „Feedback“, die Hilfe (?) oder die Suche („Tour Feedback“) startest du diese Tour jederzeit wieder. Esc schließt das Cockpit.',
    },
  ],
  // V54: Werkbank des Entwickler-Modus (F-200 Stufe 2) mit „Untersuchen“ (F-200 e)
  dev: [
    {
      id: 'intro',
      title: 'Entwickler-Modus',
      target: V,
      text: 'Dieses Portal ist jetzt eine Werkbank für Entwickler und Designer: Terminal-Look und eine eigene Leiste unter der Kopfzeile. Mit → weiter, mit Esc beenden.',
    },
    { id: 'device', title: 'Gerät', target: `${V} .devbar__field`, text: DEV_TEXT.deviceTitle + TM.device },
    { id: 'turn', title: 'Drehen', target: `${V} .devbar__turn`, text: 'Wechselt zwischen Hoch- und Querformat des gewählten Geräts. Die Beschriftung zeigt die aktuelle Lage.' },
    { id: 'scale', title: 'Zoom-Test', target: `${V} .devbar__scales`, text: DEV_TEXT.scaleTitle },
    { id: 'color', title: 'Farbe', target: `${V} .devbar__color`, text: 'Akzentfarbe dieses Portals: Grün, Weiß, Rot, Orange, Bernstein, Gelb, Cyan, Blau, Violett oder Magenta. Sie gilt für Schrift, Rahmen, Raster und die Markierung beim Untersuchen und bleibt nach dem Neuladen. Drehen mit dem Mausrad, mit einem Klick oder den Pfeiltasten.' },
    { id: 'size', title: 'Maße', target: `${V} .devbar__size`, text: 'So groß ist die Seite in CSS-Pixeln – danach richten sich ihre Media Queries. Dahinter die Geräteklasse (Smartphone, Tablet, Laptop …). Der Tooltip nennt auf Retina-Bildschirmen auch die Bildschirmpunkte, so groß wird ein Screenshot.' },
    { id: 'end', title: 'Werkzeuge', target: `${V} .devbar__end`, text: '„Maße kopieren“ legt Größe, Geräteklasse, Gerät und Zoom-Test in die Zwischenablage. „Raster“ legt Linien alle 8 Pixel über die Seite (jede 8. kräftiger). „Lineal“ legt Maßstäbe an den Rand der Seite. „Eigener Tab“ öffnet die Seite in einem eigenen Browser-Tab – dort lassen sich die Entwicklerwerkzeuge frei andocken. Aus geht der Entwickler-Modus mit demselben Knopf im Kopf des Portals, mit dem du ihn eingeschaltet hast – Zoom und Design kommen zurück.' },
    // V210 (F-200 Untersuchen, Doc V210): eigener Untersuchen-Slot; fremde Seiten weiter über die Browser-Werkzeuge
    { id: 'inspect', title: 'Untersuchen', target: `${V} .devbar__inspect`, text: `${INSPECT_TEXT.help} ${TM.inspect}` },
    {
      id: 'again',
      title: 'Tour wieder starten',
      text: 'Diese Tour findest du jederzeit in der Hilfe (?) und in der Suche („Tour Entwickler“).',
    },
  ],
  // V59: Abgleich einrichten (F-169 f) – läuft im Dialog; vor dem Verbinden die drei Schritte, danach Zustand und Knöpfe
  sync: [
    { id: 'intro', title: 'Abgleich einrichten', text: ST.intro },
    { id: 'account', title: '1. GitHub-Konto', target: `${Y} .sync__steps > li:nth-child(1)`, text: ST.account, action: ST.accountLink, link: `${Y} .sync__steps > li:nth-child(1) a[href]` },
    { id: 'token', title: '2. Schlüssel anlegen', target: `${Y} .sync__steps > li:nth-child(2)`, text: ST.token, action: ST.tokenLink, link: `${Y} .sync__steps > li:nth-child(2) a[href]` },
    { id: 'paste', title: '3. Einfügen und verbinden', target: `${Y} .sync__form`, text: ST.paste },
    { id: 'privacy', title: 'Datenschutz', target: `${Y} .sync__privacy`, text: ST.privacy },
    { id: 'manual', title: 'Ohne GitHub', target: `${Y} .sync__manual`, text: ST.manual },
    { id: 'state', title: 'Zustand', target: `${Y} .sync__state`, text: ST.state },
    { id: 'buttons', title: 'Abgleichen, ansehen, trennen', target: `${Y} .sync__btns`, text: ST.buttons },
    { id: 'devices', title: 'Weitere Geräte', text: ST.devices },
    { id: 'again', title: 'Tour wieder starten', text: ST.again },
  ],
};

/** V241 (NF-04 Schritt 5): Schritte über das Tour-Wörterbuch (TOUR_WORDS.tr, englisch in tourWords.en.ts); deutsch unverändert. */
export const TOURS = Object.fromEntries(
  (Object.entries(TOURS_RAW) as [TourId, TourStep[]][]).map(([id, steps]) => [id, steps.map((st) => TOUR_WORDS.tr(id, st))]),
) as Record<TourId, TourStep[]>;
/** Rohfassung (deutsch) für den Test des Wörterbuchs. */
export const TOURS_DE = TOURS_RAW;

/** Starttour (F-95) – bleibt für bestehende Stellen erhalten. */
export const TOUR = TOURS.start;

/** V202: Mindestbreite, ab der ein Ziel als „breit genug zum Zeigen“ gilt (Adresszeile schmaler Portale ≈ 40 px). */
export const PICK_MIN_W = 120;

/**
 * V202 (Offen V201, Schritt „Adresse“): aus mehreren sichtbaren Zielen das oben links wählen – zuerst unter den breiten
 * (≥ PICK_MIN_W), sonst unter allen. Zeilen gelten als gleich hoch, wenn sie weniger als 24 px auseinanderliegen.
 * Gibt den Index zurück oder -1, wenn keines sichtbar ist.
 */
export function pickTopLeft(boxes: readonly { top: number; left: number; width: number; height: number }[]): number {
  const vis = boxes.map((b, i) => ({ ...b, i })).filter((b) => b.width > 0 && b.height > 0);
  if (!vis.length) return -1;
  const wide = vis.filter((b) => b.width >= PICK_MIN_W);
  const pool = wide.length ? wide : vis;
  pool.sort((a, b) => (Math.abs(a.top - b.top) < 24 ? a.left - b.left : a.top - b.top));
  return pool[0].i;
}

/** Nur Schritte, deren Ziel es gerade gibt (Schritte ohne Ziel immer). */
/**
 * V230 (Offen V224): Liegt ein Klick auf den Schatten der Tour innerhalb des Rahmens um das Ziel? Dann reicht die Tour
 * einen Link darunter durch, statt sich zu beenden. `pad` ist der Abstand des Rahmens zum Ziel; der Rand zählt als innen.
 */
export function insideRing(r: { left: number; top: number; width: number; height: number } | null, x: number, y: number, pad = 4): boolean {
  if (!r) return false;
  return x >= r.left - pad && x <= r.left + r.width + pad && y >= r.top - pad && y <= r.top + r.height + pad;
}

export function tourSteps(has: (selector: string) => boolean, steps: TourStep[] = TOUR): TourStep[] {
  return steps.flatMap((s) => {
    if ((s.when && !has(s.when)) || (s.unless && has(s.unless))) return [];
    if (!s.target || has(s.target)) return [s];
    // V201 (F-217): Ziel liegt in einem zugeklappten Bereich, der für den Schritt aufgeht
    if (s.open && has(s.open)) return [s];
    // V175 (F-157): ohne Ziel mittig mit Bild, statt den Schritt zu überspringen
    return s.picIfMissing && s.pic ? [{ ...s, target: undefined, expand: false, ring: undefined }] : [];
  });
}

/** Speicherschlüssel je Tour; die Starttour behält ihren bisherigen Schlüssel. */
// V271: Starttour neu („Erste Schritte“) – neuer Schlüssel, damit sie jedem einmal neu begegnet
export const TOUR_KEY: Record<TourId, string> = { start: 'esource.tour.v2', basics: 'esource.tour.basics.v1', cockpit: 'esource.tour.cockpit.v1', design: 'esource.tour.design.v1', import: 'esource.tour.import.v1', colors: 'esource.tour.colors.v1', send: 'esource.tour.send.v1', sources: 'esource.tour.sources.v1', dev: 'esource.tour.dev.v1', sync: 'esource.tour.sync.v1', notes: 'esource.tour.notes.v1', stage: 'esource.tour.stage.v1', feedback: 'esource.tour.feedback.v1', projects: 'esource.tour.projects.v1', forms: 'esource.tour.forms.v1', decisions: 'esource.tour.decisions.v1', web: 'esource.tour.web.v1' };

/** Wurde die Tour schon gezeigt (beendet oder übersprungen)? */
export function tourSeen(id: TourId = 'start'): boolean {
  try {
    return localStorage.getItem(TOUR_KEY[id]) === 'done';
  } catch {
    return true; // ohne Speicher nicht bei jedem Start aufdrängen
  }
}

export function setTourSeen(seen = true, id: TourId = 'start'): void {
  try {
    if (seen) localStorage.setItem(TOUR_KEY[id], 'done');
    else localStorage.removeItem(TOUR_KEY[id]);
  } catch {
    // ohne Speicher: nichts zu merken
  }
}

/** F-173: Touren von selbst starten? (Grundeinstellung an; von Hand starten geht immer.) */
const AUTO_KEY = 'esource.tours.auto';

export function toursAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) !== 'off';
  } catch {
    return false;
  }
}

export function setToursAuto(on: boolean): void {
  try {
    if (on) localStorage.removeItem(AUTO_KEY);
    else localStorage.setItem(AUTO_KEY, 'off');
  } catch {
    // ohne Speicher: nichts zu merken
  }
}

/** F-173: Startet diese Tour jetzt von selbst? */
export const tourAutoStart = (id: TourId): boolean => !OPENED_BY_LINK && toursAuto() && !tourSeen(id);

/**
 * F-197: Tour „Öffnen in einrichten“ – die Schritte für den erkannten Browser; unbekannter Browser:
 * alle Wege als Liste. Ohne Ziele (mittig), weil man dabei zwischen E-Sources und Browser wechselt.
 */
export function sendTour(browser: BrowserName | null, mod: string): TourStep[] {
  const all = browserSend(mod);
  const b = browser ? all[browser] : null;
  const each = (k: 'manager' | 'import' | 'bar') => (Object.keys(all) as BrowserName[]).map((n) => `${n}: ${all[n][k]}`);
  return [
    {
      id: 'intro',
      title: ST2.introTitle,
      text: ST2.intro(browser),
    },
    {
      id: 'file',
      title: ST2.fileTitle,
      text: ST2.file,
      action: ST2.fileAction,
      keep: true,
    },
    {
      id: 'manager',
      title: ST2.managerTitle,
      text: b ? b.manager : ST2.manager,
      list: b ? undefined : each('manager'),
      action: b?.address ? ST2.copyAddress : undefined,
      keep: true,
    },
    {
      id: 'import',
      title: ST2.importTitle,
      text: b ? b.import : ST2.import,
      list: b ? undefined : each('import'),
    },
    {
      id: 'bar',
      title: ST2.barTitle,
      text: b ? b.bar : ST2.bar,
      list: b ? undefined : each('bar'),
    },
    {
      id: 'try',
      title: ST2.tryTitle,
      text: ST2.try,
    },
  ];
}

/** F-203: Touren aus jedem Bauteil starten (App hört auf das Ereignis). */
export const TOUR_EVENT = 'esource:tour';
let requestedAuto = false;
/** V106: Wurde die zuletzt angeforderte Tour von selbst gestartet (zeigt „Nicht mehr automatisch anzeigen“)? */
export const tourRequestedAuto = (): boolean => requestedAuto;
export function requestTour(id: TourId, auto = false): void {
  requestedAuto = auto;
  window.dispatchEvent(new CustomEvent<TourId>(TOUR_EVENT, { detail: id }));
}

/**
 * F-203: Eine Tour einmalig anbieten, wenn man ihr Thema zum ersten Mal berührt – nur wenn Touren
 * von selbst starten dürfen und sie noch nicht gesehen ist. Gibt true zurück, wenn jetzt angeboten wird.
 */
export function offerTourOnce(id: TourId): boolean {
  if (!tourAutoStart(id)) return false;
  const key = `esource.tour.offered.${id}`;
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
  } catch {
    return false;
  }
  return true;
}
