import { isGuest, keep } from './keep';
/**
 * A366 (F-282, Wunsch Enrico 17.12. 06:42): Texte für Rundgang, Hilfe und „Erklären durch Antippen“ – eine Quelle für alle drei.
 * `at` ist ein CSS-Ausdruck für die Stelle, `n` prüft zusätzlich ihre Beschriftung. `in` nennt Fenster (`data-place`) oder Seiten (`p:…`).
 * Ohne `in` gilt ein Thema überall, aber nur, wenn nichts Genaueres passt; `top` gilt überall und auch innerhalb genauerer Stellen.
 * Ohne `at` steht es nur in der Hilfe. Die Schutzregeln aus Doc A362 gelten auch für jeden Satz hier.
 */
export type PageId = 'p:tag' | 'p:books' | 'p:over' | 'p:start';
export type GroupId = 'start' | 'ein' | 'kachel' | 'menge' | 'koerper' | 'arbeit' | 'gewohn' | 'tag' | 'books' | 'over' | 'menu' | 'alle';
export interface Topic { id: string; g: GroupId; name: string; what: string; how?: string; at?: string; n?: RegExp; in?: string[]; top?: boolean }
export interface Place { g: GroupId; name: string; about: string }

export const GROUPS: { id: GroupId; name: string }[] = [
  { id: 'start', name: 'Erste Schritte' }, { id: 'ein', name: 'Eintragen' }, { id: 'menge', name: 'Menge, Uhrzeit und „Dazu“' }, { id: 'kachel', name: 'Kacheln und eigene Produkte' },
  { id: 'tag', name: 'Tagesansicht' }, { id: 'koerper', name: 'Körper' }, { id: 'arbeit', name: 'Arbeit und Erholung' }, { id: 'gewohn', name: 'Gewohnheiten' },
  { id: 'books', name: 'Workbooks' }, { id: 'over', name: 'Überblick, Ziele und Berichte' }, { id: 'menu', name: 'Menü, Abgleich und Sichern' }, { id: 'alle', name: 'Überall gleich' },
];

const NEW = ['Eintragen', 'Eintrag ändern'];
const VIT = ['Körperwert eintragen', 'Körperwert ändern'];
const HAB = ['Gewohnheit eintragen', 'Gewohnheit ändern'];
const WORK = ['Arbeitszeit eintragen', 'Arbeitszeit ändern'];
const FOOD = ['Eigenes Produkt', 'Eigenes Getränk', 'Produkt ändern'];
const DISH = ['Neues Gericht', 'Neue Mischung', 'Gericht ändern', 'Mischung ändern'];
const PLAIN = ['Eigene Aktivität', 'Eigenes Befinden'];
const TAG = ['p:tag']; const BOOKS = ['p:books']; const OVER = ['p:over']; const MAINS = ['p:tag', 'p:books', 'p:over'];

/** Wofür eine Seite oder ein Fenster da ist – steht oben in der Hilfe */
export const PLACES: Record<string, Place> = {
  'p:start': { g: 'start', name: 'Startseite', about: 'Hier legst du dein Profil an. Nur der Name ist nötig, alles andere ist freiwillig und lässt sich später ändern.' },
  'p:tag': { g: 'ein', name: 'Eintragen', about: 'Hier trägst du ein, was du isst, trinkst und tust und wie es dir geht. Daneben oder darunter steht, was an diesem Tag schon eingetragen ist.' },
  'p:books': { g: 'books', name: 'Workbooks', about: 'Workbooks sind Sammlungen von Fragen, die du für dich beantwortest, zum Beispiel zu einem Moment, der dich beschäftigt.' },
  'p:over': { g: 'over', name: 'Überblick', about: 'Hier siehst du, was in einem Zeitraum zusammengekommen ist, und nimmst es als PDF oder Tabelle mit.' },
  Eintragen: { g: 'menge', name: 'Eintragen', about: 'Stell Menge und Uhrzeit ein und tippe unten auf „Eintragen“. Alles andere ist freiwillig.' },
  'Eintrag ändern': { g: 'menge', name: 'Eintrag ändern', about: 'Ändere, was nicht stimmt, und tippe unten auf „Speichern“. Ganz unten löschst du den Eintrag.' },
  'Körperwert eintragen': { g: 'koerper', name: 'Körperwert eintragen', about: 'Stell den gemessenen Wert ein und wähle, wann du gemessen hast.' },
  'Körperwert ändern': { g: 'koerper', name: 'Körperwert ändern', about: 'Ändere den Wert und tippe unten auf „Speichern“.' },
  'Körperwerte einstellen': { g: 'koerper', name: 'Körperwerte einstellen', about: 'Hier wählst du, was du messen kannst und ob ES-zen die Werte einordnet.' },
  Gewicht: { g: 'koerper', name: 'Gewicht', about: 'Stell dein Gewicht für diesen Tag ein. ES-zen ordnet es nie ein, der Verlauf steht im Überblick.' },
  'Arbeitszeit eintragen': { g: 'arbeit', name: 'Arbeitszeit eintragen', about: 'Stell Beginn, Ende und alle Pausen zusammen ein. Niemand außer dir sieht das, auch kein Arbeitgeber.' },
  'Arbeitszeit ändern': { g: 'arbeit', name: 'Arbeitszeit ändern', about: 'Ändere Beginn, Ende oder Pause und tippe unten auf „Speichern“.' },
  'Gewohnheit eintragen': { g: 'gewohn', name: 'Gewohnheit eintragen', about: 'Halte fest, was und wie viel es war. Genauer musst du nur sein, wenn du magst.' },
  'Gewohnheit ändern': { g: 'gewohn', name: 'Gewohnheit ändern', about: 'Ändere, was nicht stimmt, und tippe unten auf „Speichern“.' },
  'Gewohnheiten einstellen': { g: 'gewohn', name: 'Gewohnheiten einstellen', about: 'Hier wählst du deine Kacheln, stellst die Einordnung ein und nimmst deine Einwilligung zurück, wenn du das möchtest.' },
  Fragebögen: { g: 'gewohn', name: 'Fragebögen', about: 'Drei anerkannte Fragebögen helfen dir einzuschätzen, ob etwas zur Abhängigkeit wird. Feststellen kann das nur eine Ärztin oder ein Arzt.' },
  'Kachel-Menü': { g: 'kachel', name: 'Kachel-Menü', about: 'Alles, was du mit dieser einen Kachel machen kannst.' },
  'Kachel teilen': { g: 'kachel', name: 'Kachel teilen', about: 'Gib eine Kachel samt Produkt weiter: als Link über das Teilen-Menü, als QR-Code zum Abscannen oder, bei mehreren, als kleine Datei. Deine Einträge, dein Name und dein Profil gehen nie mit.' },
  'Kacheln teilen': { g: 'kachel', name: 'Kacheln teilen', about: 'Wähle mit Häkchen, welche eigenen Produkte, Gerichte und Mischungen du weitergeben möchtest. Sie gehen zusammen als eine kleine Datei.' },
  'Geteilte Kachel': { g: 'kachel', name: 'Geteilte Kachel', about: 'Jemand hat dir eine Kachel geschickt. Sieh dir die Werte an; erst wenn du „Übernehmen“ antippst, legt ES-zen eine eigene Kopie an.' },
  'Kachel austauschen': { g: 'kachel', name: 'Kachel austauschen', about: 'Eine andere Sorte auf dieselbe Kachel legen: ein eigenes Produkt, das es schon gibt, oder ein neues.' },
  'Kachel anpassen': { g: 'kachel', name: 'Kachel anpassen', about: 'Gib der Kachel einen anderen Namen oder sag, wie groß deine Tasse oder Scheibe ist.' },
  'Kachel hinzufügen': { g: 'kachel', name: 'Kachel hinzufügen', about: 'Such in der Liste und tippe an, was als Kachel erscheinen soll.' },
  'Eigene Aktivität': { g: 'kachel', name: 'Eigene Aktivität', about: 'Leg an, was in der Liste fehlt. Danach steht es als Kachel bereit.' },
  'Eigenes Befinden': { g: 'kachel', name: 'Eigenes Befinden', about: 'Leg ein Wort an, das zu dir passt. Danach steht es als Kachel bereit.' },
  'Wohin gehört es?': { g: 'kachel', name: 'Wohin gehört es?', about: 'Wähle den Bereich für ein neues Produkt: Essen, Trinken oder Genussmittel. Vorgewählt ist nur, was Open Food Facts nahelegt. Bitte prüfen, du kannst es immer ändern.' },
  Strichcode: { g: 'kachel', name: 'Strichcode', about: 'Lies den Strichcode einer Packung live mit der Kamera, fotografiere ihn oder tippe die Ziffern ein. Hast du das Produkt schon angelegt, findest du es hier wieder. Sonst legst du es neu an, auf Wunsch mit den Werten von Open Food Facts.' },
  'Eigenes Produkt': { g: 'kachel', name: 'Eigenes Produkt', about: 'Leg ein Lebensmittel mit seinen Nährwerten an, am schnellsten mit einem Foto der Packung. Von Hand geht es genauso.' },
  'Eigenes Getränk': { g: 'kachel', name: 'Eigenes Getränk', about: 'Leg ein Getränk mit seinen Nährwerten an, am schnellsten mit einem Foto der Packung. Von Hand geht es genauso.' },
  'Produkt ändern': { g: 'kachel', name: 'Produkt ändern', about: 'Ändere Name, Größe oder Nährwerte. Das gilt auch für Einträge, die es schon gibt.' },
  'Neues Gericht': { g: 'kachel', name: 'Neues Gericht', about: 'Fass mehrere Lebensmittel zu einem Gericht zusammen, zum Beispiel Kartoffeln mit Steak und Bohnen. Danach trägst du es mit einem Tipp ein.' },
  'Neue Mischung': { g: 'kachel', name: 'Neue Mischung', about: 'Misch ein Getränk aus mehreren Zutaten, zum Beispiel Pulver und Hafermilch. Die Trinkmenge kommt aus den Getränken darin.' },
  'Gericht ändern': { g: 'kachel', name: 'Gericht ändern', about: 'Ändere Name, Zutaten oder Portionen. Das gilt ab dem nächsten Eintrag, alte Einträge bleiben, wie sie waren.' },
  'Mischung ändern': { g: 'kachel', name: 'Mischung ändern', about: 'Ändere Name, Zutaten oder Menge. Das gilt ab dem nächsten Eintrag, alte Einträge bleiben, wie sie waren.' },
  'Kacheln ordnen und entfernen': { g: 'kachel', name: 'Kacheln ordnen und entfernen', about: 'Bring deine Kacheln in die Reihenfolge, die dir passt. Was du entfernst, verschwindet nur als Kachel.' },
  Workbook: { g: 'books', name: 'Workbook', about: 'Alle Einträge dieses Workbooks, sortiert nach ihrem Stand. Oben beginnst du einen neuen.' },
  'Überblick im Workbook': { g: 'books', name: 'Überblick im Workbook', about: 'Hier liest du alle Einträge dieses Workbooks an einer Stelle. Es steht nur da, was du selbst geschrieben hast.' },
  'Vorlage nehmen': { g: 'books', name: 'Vorlage nehmen', about: 'Zehn fertige Workbooks zur Auswahl. Nach dem Nehmen kannst du alles daran ändern.' },
  'Eintrag im Workbook': { g: 'books', name: 'Eintrag im Workbook', about: 'Beantworte, was für dich passt. Alles darf leer bleiben, und beim Schreiben wird von selbst gespeichert.' },
  'Eintrag wählen': { g: 'books', name: 'Eintrag wählen', about: 'Wähle, womit du diese Frage verbinden möchtest.' },
  Baukasten: { g: 'books', name: 'Baukasten', about: 'Stell dein Workbook zusammen: Teile, Fragen und wie du antwortest. Jede Änderung ist sofort gespeichert.' },
  Spielregeln: { g: 'books', name: 'Spielregeln', about: 'Hier sammelst du die Sätze, die du dir merken willst.' },
  'Raum zum Kritzeln': { g: 'books', name: 'Raum zum Kritzeln', about: 'Eine Fläche für Finger, Stift oder Maus. Es muss nichts Schönes werden.' },
  'Beim Arzttermin zeigen': { g: 'over', name: 'Beim Arzttermin zeigen', about: 'Dein Bericht groß und hell auf dem ganzen Bildschirm. Er enthält dasselbe wie das PDF. Das X oben links schließt ihn.' },
  Tagesziele: { g: 'over', name: 'Tagesziele', about: 'Wähle, was du an einem Tag mindestens schaffen möchtest. Es ist keins voreingestellt.' },
  'Bericht wählen': { g: 'over', name: 'Was soll in den Bericht?', about: 'Bevor Bericht, Tagesbericht oder die Ansicht beim Arzttermin entstehen, wählst du hier die Bereiche. Gewähltes steht immer darin, ohne Eintrag mit „nichts eingetragen“.' },
  'Workbooks entsperren': { g: 'books', name: 'Workbooks entsperren', about: 'Deine Workbooks sind mit einer PIN geschützt. Gib sie ein, dann sind sie bis zum Schließen der App oder eine Minute im Hintergrund offen.' },
  'PIN für Workbooks': { g: 'books', name: 'PIN für Workbooks', about: 'Eine eigene PIN nur für Workbooks und Momente: einschalten, ändern, abschalten oder bei „PIN vergessen?“ mit dem Kennwort des Abgleichs entfernen. Sie schützt vor Blicken, nicht vor Technik.' },
  'Ärztliche Empfehlungen': { g: 'over', name: 'Ärztliche Empfehlungen', about: 'Alles, was deine Ärztinnen und Ärzte gesagt haben, an einer Stelle: oben Medikamente mit Einnahmeplan, dann deine Praxen, Empfehlungen ohne Zahl und alle Werte wie Trinken, Bewegung, Nährwerte, Schlaf und Gewicht. Ärztliche Werte gehen immer vor.' },
  'Medikamente einrichten': { g: 'over', name: 'Medikamente einrichten', about: 'Bevor etwas in den Medikamenten-Plan kommt, braucht ES-zen dein Ja. Danach geht es gleich mit dem Mittel weiter.' },
  Medikament: { g: 'over', name: 'Medikament', about: 'Ein Mittel im Plan, auch Nahrungsergänzung oder Homöopathisches: Name, Art, wofür laut Packung, Beipackzettel oder Praxis, Stärke, Menge je Einnahme, Uhrzeiten und Wochentage oder bei Bedarf, seit und bis, die verordnende Praxis und ein Vermerk. Ändert sich die Verordnung, trägst du bei „Seit“ das neue Datum ein; der alte Plan bleibt im Verlauf.' },
  Praxis: { g: 'over', name: 'Praxis', about: 'Eine Praxis aus „Meine Praxen“: Name, Fachrichtung und freiwillig die Telefonnummer. Medikamente, ärztliche Werte und Empfehlungen nennen sie.' },
  'Empfehlung ohne Zahl': { g: 'over', name: 'Empfehlung ohne Zahl', about: 'Ein ärztlicher Rat ohne Zahl, zum Beispiel „2 Wochen kein Sport“. Solange er gilt, steht er oben auf der Seite „Tag“.' },
  'Soll und Grenzen': { g: 'over', name: 'Soll und Grenzen', about: 'Je Bereich der offizielle Standard mit Quelle, dein Tagesziel und was deine Ärztin oder dein Arzt festgelegt hat. Ärztlich Festgelegtes geht immer vor.' },
  'Hinweise einstellen': { g: 'over', name: 'Hinweise einstellen', about: 'Entscheide einzeln, worauf ES-zen dich aufmerksam machen darf.' },
  Menü: { g: 'menu', name: 'Menü', about: 'Profil, Abgleich, Sichern, Darstellung und Hilfe an einer Stelle. Oben rechts im Kopf: „Als Gast“ bzw. als Gast „Abmelden“.' },
  'Profil und Grunddaten': { g: 'menu', name: 'Profil und Grunddaten', about: 'Dein Name, dein Aussehen in der App und freiwillige Angaben über dich.' },
  'Neues Profil': { g: 'menu', name: 'Neues Profil', about: 'Für eine andere Person auf diesem Gerät. Jedes Profil hat eigene Einträge und Kacheln.' },
  'Als Gast öffnen': { g: 'menu', name: 'Als Gast öffnen', about: 'Am fremden Gerät dein Profil nur für diese Sitzung öffnen: mit Schlüssel und Kennwort, alles bleibt im Arbeitsspeicher und geht sofort in deinen Abgleich. Nach dem Abmelden bleibt dort nichts.' },
  'Datei auf diesem Gerät?': { g: 'menu', name: 'Datei auf diesem Gerät?', about: 'Als Gast fragt ES-zen vor jeder Datei, weil sie im Ordner „Downloads“ des fremden Geräts liegen bleiben würde. Am Bildschirm zeigen geht ohne Datei.' },
  'Auf allen meinen Geräten': { g: 'menu', name: 'Auf allen meinen Geräten', about: 'Der Abgleich bringt dieses Profil auf alle deine Geräte. Alles wird vorher mit deinem Kennwort verschlüsselt.' },
  'Ordner verbinden': { g: 'menu', name: 'Ordner verbinden', about: 'Verbindet ES-zen mit einem Ordner auf diesem Rechner. Neue Dateien kommen dann von selbst herein, und deine Workbooks werden dort gesichert. Auch dein Feedback kommt dort an.' },
  'Wenn es zu viel wird': { g: 'menu', name: 'Wenn es zu viel wird', about: 'Nummern, unter denen du sofort einen Menschen erreichst, dein eigener Halteplan und die Suche in deiner Sammlung „Was mir guttut“.' },
  'Was mir guttut': { g: 'menu', name: 'Was mir guttut', about: 'Deine eigene Sammlung: was dir selbst guttut, mit Stichworten und Erfahrungen mit Datum. In schweren Momenten findest du es unter „Wenn es zu viel wird“. ES-zen sagt nie selbst, dass etwas hilft.' },
  'Etwas, das mir guttut': { g: 'menu', name: 'Etwas, das mir guttut', about: 'Ein Eintrag in deiner Sammlung: Essen, Getränk, Bewegung, Schlaf und Ruhe, Menschen, ein Satz oder etwas anderes. Mit Stichworten und deinen Erfahrungen.' },
  'Meine Erfahrung mit einem Mittel': { g: 'menu', name: 'Meine Erfahrung mit einem Mittel', about: 'Deine eigene Erfahrung mit einem Mittel aus dem Medikamenten-Plan, getrennt von dem, was auf der Packung steht. Gehört zur Einwilligung für Medikamente.' },
  Datenschutz: { g: 'menu', name: 'Datenschutz', about: 'Was ES-zen speichert, wo es liegt und wer es sehen kann.' },
  'Ruhiger Timer': { g: 'ein', name: 'Ruhiger Timer', about: 'Zählt die Zeit für dich und trägt die Minuten am Ende von selbst ein.' },
};

export const TOPICS: Topic[] = [
  // ------------------------------------------------ Startseite und Erste Schritte
  { id: 'st-sync', g: 'start', in: ['p:start'], at: 'button', n: /schon auf einem anderen Gerät/, name: 'Profil von einem anderen Gerät holen', what: 'Holt dein Profil mit allen Einträgen über den Abgleich auf dieses Gerät.', how: 'Du brauchst den Schlüssel von GitHub und dein Kennwort. Den Schlüssel kopierst du auf dem ersten Gerät im Menü unter „Auf allen meinen Geräten“.' },
  { id: 'st-install', g: 'start', in: ['p:start'], at: '.install', name: 'Auf den Home-Bildschirm legen', what: 'Über ein Symbol öffnet sich ES-zen wie eine App und läuft nach dem ersten Öffnen auch ohne Internet.', how: 'Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“. Leg dein Profil erst danach an: Safari und das Symbol speichern getrennt.' },
  { id: 'st-name', g: 'start', in: ['p:start', 'Neues Profil', 'Profil und Grunddaten'], at: 'label', n: /^(Dein )?Name/, name: 'Name', what: 'So heißt dein Profil in der App.', how: 'Ein Vorname oder Spitzname reicht. Er steht oben neben dem Menü.' },
  { id: 'st-avatar', g: 'start', in: ['p:start', 'Neues Profil', 'Profil und Grunddaten'], at: '.kpick, [class*="kpick"], [class*="avatar"]', name: 'Avatar und Akzentfarbe', what: 'Bild und Farbe, an denen du dein Profil erkennst.', how: 'Antippen genügt. Bei der Akzentfarbe kannst du auch eine eigene Farbe mischen.' },
  { id: 'st-body', g: 'start', in: ['p:start', 'Neues Profil', 'Profil und Grunddaten'], at: 'label, fieldset, .choices', n: /Geburtsjahr|Größe|Gewicht|Geschlecht|normaler Tag/, name: 'Angaben über dich', what: 'Geburtsjahr, Größe, Gewicht, Geschlecht und dein normaler Tag. Alles ist freiwillig.', how: 'Das Geburtsjahr entscheidet mit, ob ES-zen Werte einordnet, denn die Richtwerte gelten für Erwachsene. Sport zählt beim normalen Tag nicht mit.' },
  { id: 'st-tiles', g: 'start', in: ['p:start', 'Neues Profil'], at: 'fieldset.chips, details', name: 'Kacheln zum Start', what: 'Was du hier antippst, steht nachher als Kachel bereit.', how: 'Unter „Mehr zur Auswahl“ klappt der Rest auf. Du kannst auch ohne Kacheln beginnen und sie später holen.' },
  { id: 'st-go', g: 'start', in: ['p:start', 'Neues Profil'], at: 'button.go', name: 'Beginnen', what: 'Legt das Profil an und öffnet die Seite „Eintragen“.', how: 'Nur der Name muss ausgefüllt sein.' },
  { id: 'st-menu', g: 'start', in: MAINS, at: '.mains__all', name: 'Die drei Seiten', what: '„Eintragen“ für den Tag, „Workbooks“ für Gedanken und Fragen, „Überblick“ für Verläufe und Berichte.', how: 'Antippen wechselt die Seite. „Eintragen“ führt immer zurück zu heute.' },
  { id: 'st-span', g: 'start', in: ['p:tag', 'p:over'], at: '.mains .dial', name: 'Zeitraum', what: 'Dieses Rad wählt Tag, Woche, Monat oder Jahr.', how: 'Wischen oder antippen, am Rechner auch Mausrad und Pfeiltasten. Weiter als „Tag“ öffnet den Überblick, zurück auf „Tag“ bringt dich wieder zum Eintragen.' },
  { id: 'st-offline', g: 'start', name: 'Geht ES-zen ohne Internet?', what: 'Ja. Nach dem ersten Öffnen läuft alles auch ohne Netz. Nur der Abgleich wartet, bis wieder Internet da ist.' },
  { id: 'st-where', g: 'start', name: 'Wo liegen meine Einträge?', what: 'Nur in diesem Browser auf diesem Gerät, solange du keinen Abgleich einrichtest. Löschst du die Browserdaten, sind sie weg.', how: 'Sichere deshalb ab und zu eine Datei (Menü, „Als Datei sichern“) oder richte den Abgleich ein.' },
  { id: 'st-symbol', g: 'start', name: 'Warum fehlt auf dem iPhone, was ich in Safari eingetragen habe?', what: 'Safari und das Symbol auf dem Home-Bildschirm haben getrennte Speicher.', how: 'Öffne ES-zen in Safari, geh ins Menü und auf „Als Datei sichern“. Öffne danach das Symbol und nimm dort im Menü „Datei laden …“.' },

  // ------------------------------------------------ Seite „Eintragen“
  { id: 'ein-area', g: 'ein', in: TAG, at: 'section[aria-label="Eintragen"] > .dial', name: 'Bereich', what: 'Wählt, was du eintragen möchtest: Essen, Trinken, Bewegung, Befinden, Körper, Arbeit und Erholung oder Gewohnheiten.', how: 'Wischen oder antippen, bis der Bereich dasteht. Am Rechner gehen auch Mausrad und Pfeiltasten.' },
  { id: 'ein-sleep', g: 'ein', in: TAG, at: '.tile', n: /^Schlaf/, name: 'Schlaf', what: 'Trägt ein, wann du ins Bett gegangen und aufgestanden bist.', how: 'Antippen und beide Zeiten einstellen. Unter „Befinden“ und unter „Arbeit und Erholung“ ist es derselbe Eintrag.' },
  { id: 'ein-work', g: 'arbeit', in: TAG, at: '[data-fb="Kachel Arbeitszeit"]', name: 'Arbeitszeit', what: 'Trägt einen Arbeitstag mit Beginn, Ende und Pause ein.', how: 'Hast du zweimal am Tag gearbeitet, trag beides einzeln ein.' },
  { id: 'ein-vital', g: 'koerper', in: TAG, at: '[data-fb="Kachel Körper"]', name: 'Kachel für einen Körperwert', what: 'Öffnet das Fenster zum Eintragen dieses Werts.', how: 'Welche Werte hier stehen, wählst du unter „Werte auswählen“.' },
  { id: 'ein-habit', g: 'gewohn', in: TAG, at: '[data-fb="Kachel Gewohnheiten"]', name: 'Kachel für eine Gewohnheit', what: 'Öffnet das Fenster zum Eintragen.', how: 'Größe und Stärke wählst du erst dort. Was schon unter „Trinken“ steht, zählt von selbst mit, trag es nur einmal ein.' },
  { id: 'ein-back', g: 'kachel', in: TAG, at: '.tile--undo', name: 'Kachel zurückholen', what: 'Holt die eben entfernte Kachel zurück.' },
  { id: 'ein-tile', g: 'ein', in: TAG, at: '[data-fb="Kachel"]', name: 'Kachel', what: 'Was du oft einträgst, steht hier zum Antippen.', how: 'Antippen öffnet das Fenster für Menge und Uhrzeit. Langes Drücken (Maus: Rechtsklick) öffnet das Menü der Kachel mit Anpassen, Verschieben und Entfernen.' },
  { id: 'ein-order', g: 'kachel', in: TAG, at: 'button', n: /^Kacheln ordnen/, name: 'Kacheln ordnen oder entfernen', what: 'Öffnet die Liste deiner Kacheln.', how: 'Dort schiebst du sie nach vorn oder hinten und entfernst, was du nicht brauchst. Deine Einträge bleiben.' },
  { id: 'ein-own', g: 'kachel', in: TAG, at: '.add', n: /^Eigene?s? .*anlegen/, name: 'Eigenes anlegen', what: 'Legt etwas an, das in der Liste fehlt.', how: 'Bei Essen und Trinken kannst du die Nährwerttabelle der Packung fotografieren. Danach steht es hier als Kachel.' },
  { id: 'ein-dish', g: 'kachel', in: TAG, at: '.add', n: /^(Gericht zusammenstellen|Getränk mischen)/, name: 'Gericht oder Mischung', what: 'Fasst mehrere Zutaten zu einer Kachel zusammen. Die Nährwerte rechnet ES-zen aus den Zutaten.', how: 'Einmal anlegen und immer wieder nehmen. War an einem Tag etwas anderes drin, änderst du es beim Eintragen.' },
  { id: 'ein-code', g: 'kachel', in: TAG, at: '.add', n: /^Strichcode/, name: 'Strichcode', what: 'Findet ein eigenes Produkt über seinen Strichcode wieder oder legt ein neues an, auf Wunsch mit den Werten von Open Food Facts.', how: 'Fotografiere die Striche oder tippe die Ziffern darunter ein. Das Foto bleibt auf dem Gerät.' },
  { id: 'ein-list', g: 'kachel', in: TAG, at: '.add', n: /^Aus der Liste/, name: 'Aus der Liste wählen', what: 'Über 300 Lebensmittel und Getränke, über 120 Aktivitäten und über 70 Wörter für dein Befinden.', how: 'Suchen oder blättern und antippen. Was einen Haken hat, steht als Kachel bereit.' },
  { id: 'ko-setup', g: 'koerper', in: TAG, at: 'button.add, button.link, button.btn', n: /Werte auswählen/, name: 'Werte auswählen', what: 'Hier schaltest du weitere Werte dazu, zum Beispiel Blutdruck oder Blutzucker.', how: 'Dort stehen auch eigene Grenzen aus deiner Praxis und wie ES-zen Essen und Bewegung verbindet.' },
  { id: 'ar-tips', g: 'arbeit', in: TAG, at: '.add', n: /Hinweise/, name: 'Hinweise zu Arbeit und Schlaf', what: 'Hier stellst du ein, ob ES-zen dich auf lange Arbeitstage, kurze Pausen oder weniger Schlaf aufmerksam macht.' },
  { id: 'ge-setup', g: 'gewohn', in: TAG, at: '.add', n: /^Einstellen/, name: 'Gewohnheiten einstellen', what: 'Kacheln wählen, eigene anlegen, Einordnung an oder aus.', how: 'Dort nimmst du auch deine Einwilligung zurück. Dann wird alles aus diesem Bereich gelöscht.' },
  { id: 'ge-tests', g: 'gewohn', in: ['p:tag', 'p:over'], at: 'button', n: /^Fragebögen/, name: 'Fragebögen', what: 'Hilft dir einzuschätzen, ob etwas zur Abhängigkeit wird.', how: 'Gemerkt werden nur Tag und Punkte, und nur, wenn du es möchtest.' },
  { id: 'ge-help', g: 'gewohn', in: ['p:tag', 'p:over'], at: 'button', n: /^Hilfe und Beratung/, name: 'Hilfe und Beratung', what: 'Nummern, unter denen du rund um die Uhr einen Menschen erreichst, und Beratungsstellen in deiner Nähe.' },
  { id: 'ge-ask', g: 'gewohn', in: TAG, at: '.consent', name: 'Einwilligung für „Gewohnheiten“', what: 'Dieser Bereich speichert besonders Persönliches. Deshalb fragt ES-zen vorher und sagt, was gespeichert wird und wo.', how: 'Das ist freiwillig. Zurücknehmen kannst du es jederzeit unter „Einstellen“, dann wird dieser Bereich gelöscht.' },
  { id: 'ein-fed', g: 'ein', in: TAG, at: '.fedask', name: 'Frage nach der Mahlzeit', what: 'Erscheint, wenn heute Bewegung, aber noch keine Mahlzeit eingetragen ist. Vielleicht fehlt nur der Eintrag.', how: 'Ganz ausschalten kannst du sie unter „Körper“, „Werte auswählen“, „Essen und Bewegung verbinden“.' },

  // ------------------------------------------------ Tagesansicht
  { id: 'tag-nav', g: 'tag', in: TAG, at: '.days', name: 'Tag wählen', what: 'Zeigt, für welchen Tag du gerade einträgst.', how: 'Mit den Pfeilen gehst du einen Tag zurück oder vor, mit dem Datum öffnest du den Kalender. So trägst du auch etwas nach.' },
  { id: 'tag-aims', g: 'over', in: TAG, at: '.aims', name: 'Deine Tagesziele', what: 'Die Ringe zeigen, wie weit du heute bist und was noch fehlt.', how: 'Ändern kannst du die Ziele im Überblick.' },
  { id: 'tag-hint', g: 'tag', in: TAG, at: '.row--hint', name: 'Hinweis am Eintrag', what: 'ES-zen ist etwas aufgefallen. Darunter steht immer, woher der Maßstab kommt.', how: '„Gelesen“ blendet den Hinweis aus.' },
  { id: 'tag-mix', g: 'gewohn', in: ['p:tag', 'p:over', ...NEW, ...HAB], at: '.mix', name: 'Warnung beim Mischen', what: 'Erscheint, wenn am selben Tag oder am Vortag Mittel zusammenkommen, die sich gefährlich verstärken können.', how: 'Sie lässt sich nicht abschalten, weil sie Leben schützen kann. Bei Atemnot oder wenn jemand nicht aufwacht: sofort 112.' },
  { id: 'tag-gone', g: 'tag', in: MAINS, at: '.row--gone', name: 'Rückgängig', what: 'Holt zurück, was du eben gelöscht hast.', how: 'Die Zeile steht zwei Sekunden da. Danach holst du das zuletzt Gelöschte im Menü zurück oder mit Strg/⌘+Z.' },
  { id: 'tag-rows', g: 'tag', in: TAG, at: '[data-fb="Eintrag in der Tagesansicht"]', name: 'Das steht drin', what: 'Alles von diesem Tag nach Uhrzeit, auch Einträge aus deinen Workbooks.', how: 'Antippen öffnet einen Eintrag zum Ändern oder Löschen.' },
  { id: 'tag-quick', g: 'tag', in: TAG, at: '.chips--day', name: 'Etwas festhalten', what: 'Beginnt einen neuen Eintrag in einem deiner Workbooks, gleich mit diesem Tag.' },
  { id: 'tag-note', g: 'tag', in: TAG, at: '.grow', n: /^Kurznotiz/, name: 'Kurznotiz zum Tag', what: 'Platz für alles, was sonst noch war.', how: 'Sie wird beim Schreiben von selbst gespeichert. In Bericht und Tabellen steht sie nur, wenn du „Notizen“ im Überblick antippst.' },
  { id: 'tag-pdf', g: 'tag', in: TAG, at: '.btn', n: /Diesen Tag als PDF/, name: 'Diesen Tag als PDF', what: 'Macht aus diesem Tag einen Bericht zum Mitnehmen.', how: 'Vorher fragt ES-zen, welche Bereiche hinein sollen. Gewähltes steht immer darin, ohne Eintrag mit „nichts eingetragen“. Die Datei ist nicht verschlüsselt.' },
  { id: 'tag-past', g: 'tag', in: TAG, at: '[data-fb="Andere Tage"]', name: 'Andere Tage', what: 'Die letzten Tage, an denen etwas eingetragen ist. Antippen öffnet den Tag.' },

  // ------------------------------------------------ Fenster „Eintragen“
  { id: 'me-unit', g: 'menge', in: NEW, at: '.sheet__body > .dial', name: 'Womit zählst du?', what: 'Wählt die Einheit, zum Beispiel Scheiben oder Gramm, Kilometer oder Minuten.', how: 'Die Menge wird umgerechnet, wo das geht.' },
  { id: 'me-sleep', g: 'menge', in: NEW, at: '.wheels--sleep', name: 'Zu Bett und auf', what: 'Stell ein, wann du ins Bett gegangen und wann du aufgestanden bist. Darunter steht die Dauer.' },
  { id: 'me-time', g: 'menge', in: NEW, at: '.wheel, .link', n: /^(Stunde|Minute|auf jetzt|ohne Uhrzeit)/, name: 'Uhrzeit', what: 'Steht auf jetzt. Drehe daran, wenn es früher war.', how: 'Für einen anderen Tag darf die Uhrzeit auch fehlen.' },
  { id: 'me-amount', g: 'menge', in: NEW, at: '.wheels:not(.wheels--sleep) .wheel', name: 'Menge', what: 'Wie viel es war. Vorgeschlagen ist deine letzte Menge.', how: 'Drehen oder in der Mitte antippen und die Zahl tippen. So gehen auch Werte dazwischen, zum Beispiel 32 g.' },
  { id: 'me-share', g: 'menge', in: NEW, at: 'fieldset', n: /^Nur ein Teil/, name: 'Nur ein Teil davon', what: 'Stellt die Menge auf die Hälfte, ein Drittel und so weiter. Die Nährwerte rechnen mit.', how: 'Für „anderthalb“ oder mehr drehst du am Rad oder tippst die Zahl ein.' },
  { id: 'me-size', g: 'menge', in: NEW, at: '.sizeask', name: 'Gewicht nachtragen', what: 'Für dieses Produkt fehlt noch, wie viel ein Stück oder eine Portion wiegt.', how: 'Trag es ein, dann stimmen die Nährwerte für deine Menge, auch beim nächsten Mal.' },
  { id: 'me-timer', g: 'menge', in: NEW, at: '.btn', n: /^Timer für/, name: 'Ruhiger Timer', what: 'Startet einen Timer und trägt die Minuten am Ende von selbst ein.' },
  { id: 'me-same', g: 'menge', in: NEW, at: '.dishbox .btn--wide', n: /^Beim nächsten Mal/, name: 'Beim nächsten Mal auch so', what: 'Merkt sich die geänderten Zutaten für das Gericht. Alte Einträge bleiben, wie sie waren.' },
  { id: 'me-dish', g: 'menge', in: NEW, at: '.dishbox', name: 'Das ist drin', what: 'Die Zutaten deines Gerichts. Hier änderst du, was heute anders war.', how: 'Das gilt nur für diesen Eintrag. Die Mengen meinen das ganze Gericht, nicht nur deinen Teil.' },
  { id: 'me-adds', g: 'menge', in: NEW, at: '.adds-edit', name: 'Dazu', what: 'Was zusammen mit dem Eintrag zählt: Butter aufs Brot, Milch in den Kaffee, Wasser ins Pulver.', how: 'Antippen, Menge oder Anteil einstellen und „Übernehmen“. Über „Anderes suchen“ findest du alles aus der Liste. Beim nächsten Mal ist es schon vorgeschlagen.' },
  { id: 'me-nut', g: 'menge', in: NEW, at: 'details.more', n: /Nährwerte/, name: 'Alle Nährwerte dieser Menge', what: 'Die Werte für genau deine Menge und woher sie kommen.', how: 'Es sind Richtwerte. Ausblenden kannst du sie im Menü unter „Profil und Grunddaten“, Anzeige.' },
  { id: 'me-how', g: 'menge', in: NEW, at: 'fieldset', n: /^Wie (ging es|war der Schlaf)/, name: 'Wie ging es?', what: 'Ein Wort dazu, wie es dir dabei ging. Freiwillig.', how: 'Noch einmal antippen nimmt die Wahl zurück.' },
  { id: 'me-effort', g: 'menge', in: NEW, at: 'fieldset', n: /^Anstrengung/, name: 'Anstrengung', what: 'Leicht heißt, Singen ginge noch. Mittel heißt, Reden geht, Singen nicht. Stark heißt, nur noch einzelne Wörter.' },
  { id: 'me-vit', g: 'koerper', in: NEW, at: '.movevit', name: 'Körperwerte zur Bewegung', what: 'Zum Beispiel dein Puls davor, dabei oder danach.', how: 'Wert antippen, Zahl eintragen und wählen, wann gemessen wurde.' },
  { id: 'me-around', g: 'menge', in: ['p:tag', ...NEW], at: '.around', name: 'Davor und danach', what: 'Was du rund um diese Bewegung gegessen und getrunken hast.', how: 'Wie viele Stunden dazuzählen, stellst du unter „Körper“, „Werte auswählen“ ein. Bewegung wird nie vom Essen abgezogen.' },
  { id: 'me-nutline', g: 'menge', in: NEW, at: '.foot__nut', name: 'Nährwerte auf einen Blick', what: 'Rechnet mit, während du die Menge änderst.' },

  // ------------------------------------------------ Timer
  { id: 'ti-go', g: 'menge', in: ['Ruhiger Timer'], at: '.go', name: 'Starten und anhalten', what: 'Startet den Timer, hält ihn an und lässt ihn weiterlaufen.', how: 'Schließt du das Fenster, wird nichts eingetragen.' },
  { id: 'ti-end', g: 'menge', in: ['Ruhiger Timer'], at: '.btn', n: /^Jetzt beenden/, name: 'Früher beenden', what: 'Trägt die Minuten ein, die schon gelaufen sind.' },
  { id: 'ti-tone', g: 'menge', in: ['Ruhiger Timer'], at: '.check', name: 'Ton am Ende', what: 'Ein leiser Ton, wenn die Zeit um ist.', how: 'Ist das Telefon gesperrt, kommt er erst, wenn du zurückkehrst.' },

  // ------------------------------------------------ Körper
  { id: 'ko-wheel', g: 'koerper', in: [...VIT, 'Gewicht'], at: '.wheels', name: 'Wert einstellen', what: 'Drehe bis zu deinem Wert oder tippe in die Mitte und gib die Zahl ein.' },
  { id: 'ko-when', g: 'koerper', in: VIT, at: 'fieldset', n: /^Wann gemessen/, name: 'Wann gemessen?', what: 'Für die Einordnung zählt nur, was du in Ruhe gemessen hast.' },
  { id: 'ko-rate', g: 'koerper', in: VIT, at: '.rated', name: 'Einordnung', what: 'Sagt, ob der Wert im üblichen Bereich liegt, immer mit Quelle. Das ersetzt keine Ärztin und keinen Arzt.', how: 'Eigene Grenzen aus deiner Praxis gehen vor. Du trägst sie unter „Werte auswählen“ ein.' },
  { id: 'ko-time', g: 'koerper', in: [...VIT, ...HAB], at: '.wheels--time, .link', n: /Uhrzeit|Stunde|Minute/, name: 'Uhrzeit', what: 'Mit Uhrzeit steht der Eintrag an der richtigen Stelle im Tag. Sie darf fehlen.' },
  { id: 'ko-kinds', g: 'koerper', in: ['Körperwerte einstellen'], at: '.choices', name: 'Was kannst du messen?', what: 'Was einen Haken hat, steht im Bereich „Körper“ als Kachel.' },
  { id: 'ko-plain', g: 'koerper', in: ['Körperwerte einstellen'], at: '.check', n: /einordnen/, name: 'Werte einordnen', what: 'Vergleicht Werte in Ruhe mit offiziellen Richtwerten für Erwachsene. Dein Gewicht ordnet ES-zen nie ein.' },
  { id: 'ko-unit', g: 'koerper', in: ['Körperwerte einstellen'], at: 'fieldset', n: /^Blutzucker in/, name: 'Einheit beim Blutzucker', what: 'Nimm die Einheit, die dein Messgerät anzeigt.' },
  { id: 'ko-limits', g: 'koerper', in: ['Körperwerte einstellen'], at: 'details', n: /^Eigene Grenzen/, name: 'Eigene Grenzen', what: 'Grenzen, die du mit deiner Praxis festgelegt hast. Sie gelten dann statt der Richtwerte.', how: 'Dazu kannst du einen Satz schreiben, der dann erscheint, zum Beispiel „Praxis anrufen“.' },
  { id: 'ko-link', g: 'koerper', in: ['Körperwerte einstellen'], at: 'details', n: /^Essen und Bewegung/, name: 'Essen und Bewegung verbinden', what: 'Legt fest, wie viele Stunden vor und nach einer Bewegung mitzählen und ob ES-zen nach einer Mahlzeit fragt.' },
  { id: 'ko-del', g: 'koerper', in: [...VIT, 'Gewicht'], at: '.link--wide', name: 'Wert löschen', what: 'Entfernt diesen Wert.' },

  // ------------------------------------------------ Arbeit und Erholung
  { id: 'ar-from', g: 'arbeit', in: WORK, at: '.wheel', n: /Beginn|Ende|^(Stunde|Minute)/, name: 'Beginn und Ende', what: 'Wann du angefangen und aufgehört hast.', how: 'Liegt das Ende vor dem Beginn, zählt es als nächster Tag. So geht auch eine Nachtschicht.' },
  { id: 'ar-pause', g: 'arbeit', in: WORK, at: '.wheel', n: /^Pause/, name: 'Pause zusammen', what: 'Alle Pausen dieses Arbeitstags zusammengezählt.' },
  { id: 'ar-law', g: 'arbeit', name: 'Welche Hinweise gibt es zur Arbeit?', what: 'Mehr als 10 Stunden am Tag, zu kurze Pausen, weniger als 11 Stunden zwischen zwei Arbeitstagen und 55 Stunden in 7 Tagen. Maßstab sind das Arbeitszeitgesetz und bei der Woche WHO und ILO.', how: 'Das ist zur Orientierung und keine Rechtsauskunft. Abschalten geht unter „Hinweise einstellen“.' },

  // ------------------------------------------------ Gewohnheiten
  { id: 'ge-size', g: 'gewohn', in: HAB, at: '.chips--size', name: 'Größe und Stärke', what: 'Daraus schätzt ES-zen Gramm Alkohol oder Milligramm Koffein.', how: 'Übliche Größe antippen oder eintippen, was auf der Flasche steht. Beim nächsten Mal ist deine letzte Wahl voreingestellt.' },
  { id: 'ge-many', g: 'gewohn', in: HAB, at: '.wheels--one', name: 'Wie viel', what: 'Wie oft oder wie viele es waren. Drehen oder in der Mitte antippen und tippen.' },
  { id: 'ge-way', g: 'gewohn', in: HAB, at: 'fieldset', n: /^Wie hast du es genommen/, name: 'Wie genommen?', what: 'Freiwillig. Gegessen wirkt es später und länger als geraucht.' },
  { id: 'ge-weed', g: 'gewohn', in: HAB, at: 'fieldset, .link', n: /^Menge und Gehalt|^Als meine üblichen/, name: 'Menge und Gehalt', what: 'Gramm, THC und CBD stehen auf der Packung. Alles ist freiwillig.', how: '„Als meine üblichen Werte merken“ stellt sie beim nächsten Mal voreingestellt ein.' },
  { id: 'ge-med', g: 'gewohn', in: HAB, at: 'label', n: /^(Name|Menge)/, name: 'Name und Menge', what: 'Nur, wenn du magst. Die Gruppe allein reicht.' },
  { id: 'ge-rx', g: 'gewohn', in: HAB, at: '.check', name: 'Ärztlich verordnet', what: 'Dann ordnet ES-zen nichts ein. Nur die Warnung beim Mischen bleibt.', how: 'Ändere an Verordnetem nichts ohne deine Praxis.' },
  { id: 'ge-pick', g: 'gewohn', in: ['Gewohnheiten einstellen'], at: '.choices', name: 'Was möchtest du mitzählen?', what: 'Was einen Haken hat, steht als Kachel bereit.' },
  { id: 'ge-mine', g: 'gewohn', in: ['Gewohnheiten einstellen'], at: '[data-fb="Eigene Kacheln Gewohnheiten"], .owntile', name: 'Eigene Kacheln', what: 'Leg an, was in der Auswahl fehlt. Entfernst du eine Kachel, bleiben die Einträge.' },
  { id: 'ge-usual', g: 'gewohn', in: ['Gewohnheiten einstellen'], at: 'fieldset', n: /^Je Mal/, name: 'Deine üblichen Werte', what: 'Sie stehen beim Eintragen schon da und lassen sich dort jedes Mal ändern.' },
  { id: 'ge-plain', g: 'gewohn', in: ['Gewohnheiten einstellen'], at: '.check', name: 'Einordnung', what: 'Vergleicht mit amtlichen Grenzen und weist früh darauf hin. Ausgeschaltet zählt ES-zen nur.', how: 'Die Warnung beim Mischen bleibt immer an.' },
  { id: 'ge-wipe', g: 'gewohn', in: ['Gewohnheiten einstellen'], at: 'button, .ask', n: /^Zurücknehmen|wirklich löschen|^(Behalten|Überall löschen|Endgültig löschen)/, name: 'Zurücknehmen und löschen', what: 'Nimmt deine Einwilligung zurück und löscht alles aus diesem Bereich. Das lässt sich nicht zurückholen.', how: 'Vorher fragt ES-zen noch einmal. Mit Abgleich gilt es auch für deine anderen Geräte.' },
  { id: 'ge-privacy', g: 'gewohn', in: ['Gewohnheiten einstellen'], at: '.link', n: /^Datenschutz/, name: 'Datenschutz lesen', what: 'Öffnet die Erklärung, was gespeichert wird und wer es sehen kann.' },
  { id: 'ge-count', g: 'gewohn', name: 'Muss ich Bier oder Kaffee zweimal eintragen?', what: 'Nein. Was unter „Trinken“ steht, zählt bei den Gewohnheiten von selbst mit.' },
  { id: 'ge-seen', g: 'gewohn', name: 'Wer sieht meine Gewohnheiten?', what: 'Nur du. In einen verbundenen Ordner kommen sie nie, in Bericht und Tabellen nur, wenn du sie im Überblick antippst. In einer Datei aus „Als Datei sichern“ sind sie dabei.' },
  { id: 'fr-list', g: 'gewohn', in: ['Fragebögen'], at: '.pick, .go, h3', name: 'Fragebogen', what: 'Beim AUDIT beantwortest du in ES-zen zehn Fragen zum Alkohol. Die beiden anderen füllst du auf einer fremden Webseite aus und trägst hier nur die Punkte ein.', how: 'Eine Antwort antippen führt zur nächsten Frage. Zurück geht immer.' },
  { id: 'fr-nav', g: 'gewohn', in: ['Fragebögen'], at: '.btn', n: /^(Zurück|Weiter)/, name: 'Zurück und weiter', what: 'Geht zur Frage davor oder zur nächsten. Deine Antworten bleiben dabei stehen.' },
  { id: 'fr-points', g: 'gewohn', in: ['Fragebögen'], at: 'label', name: 'Punkte eintragen', what: 'Die Summe, die am Ende des Fragebogens steht.' },

  // ------------------------------------------------ Kacheln und Produkte
  { id: 'ka-open', g: 'kachel', in: ['Kachel-Menü'], at: '.btn', n: /^Eintragen/, name: 'Eintragen', what: 'Öffnet das Fenster für Menge und Uhrzeit, wie ein kurzer Tipp auf die Kachel.' },
  { id: 'ka-edit', g: 'kachel', in: ['Kachel-Menü'], at: '.btn', n: /^Anpassen|ändern/, name: 'Anpassen', what: 'Name, Größe deiner Tasse oder Scheibe und bei eigenen Produkten die Nährwerte.' },
  { id: 'ka-move', g: 'kachel', in: ['Kachel-Menü'], at: '.btn', n: /nach (vorn|hinten)/i, name: 'Nach vorn, nach hinten', what: 'Verschiebt die Kachel um einen Platz.' },
  { id: 'ka-drop', g: 'kachel', in: ['Kachel-Menü'], at: '.btn', n: /entfernen/i, name: 'Kachel entfernen', what: 'Nimmt nur die Kachel weg. Deine Einträge bleiben, und zurückholen geht sofort danach oder über die Liste.' },
  { id: 'ka-swap', g: 'kachel', in: ['Kachel-Menü'], at: '.btn', n: /^Austauschen/, name: 'Austauschen: andere Sorte', what: 'Legt ein anderes eigenes Produkt auf diese Kachel, zum Beispiel die neue Hafermilch statt der alten. Die Kachel bleibt an ihrem Platz.', how: 'Geht auch bei Kacheln aus der Liste. Einträge von früher bleiben, wie sie waren; Menge und Einheit vom letzten Mal werden wieder vorgeschlagen.' },
  { id: 'sw-new', g: 'kachel', in: ['Kachel austauschen'], at: '.btn', n: /^Neue Sorte anlegen/, name: 'Neue Sorte anlegen', what: 'Öffnet das Formular für ein eigenes Produkt. Nach dem Anlegen liegt es gleich auf dieser Kachel.' },
  { id: 'sw-pick', g: 'kachel', in: ['Kachel austauschen'], at: '.swaplist', name: 'Eigenes Produkt wählen', what: 'Antippen legt dieses Produkt auf die Kachel. Hat es schon eine eigene Kachel, wandert sie hierher. So steht es nicht doppelt da.' },
  { id: 'ka-share', g: 'kachel', in: ['Kachel-Menü'], at: '.btn', n: /^Teilen/, name: 'Kachel teilen', what: 'Öffnet das Fenster zum Teilen: Link über das Teilen-Menü, QR-Code oder Datei.', how: 'Geht bei eigenen Produkten, Gerichten, Mischungen und Kacheln mit angepasster Größe. Befinden, Gewohnheiten und Medikamente lassen sich nie teilen.' },
  { id: 'sh-link', g: 'kachel', in: ['Kachel teilen'], at: '.btn', n: /^(Teilen …|Link kopieren)/, name: 'Teilen und Link kopieren', what: 'Öffnet das Teilen-Menü des Geräts mit einem Link zu dieser Kachel. Ohne Teilen-Menü wird der Link kopiert.', how: 'Die Kachel steckt in der Adresse hinter „#“. Dieser Teil geht nie an den Server, steht aber lesbar in Nachricht oder Mail.' },
  { id: 'sh-qr', g: 'kachel', in: ['Kachel teilen'], at: '.guestqr', name: 'QR-Code der Kachel', what: 'Mit der Kamera des anderen Geräts abscannen, dann öffnet sich dort ES-zen mit der Vorschau.' },
  { id: 'sh-file', g: 'kachel', in: ['Kachel teilen'], at: '.btn', n: /^Als Datei teilen/, name: 'Als Datei teilen', what: 'Für mehrere Kacheln oder eine, die für einen Link zu groß ist.', how: 'Drüben in ES-zen: Menü › „Datei laden“. Dann kommt dieselbe Vorschau wie beim Link.' },
  { id: 'sh-give', g: 'kachel', in: ['Kachel teilen'], at: '.btn', n: /^An „/, name: 'An ein Profil auf diesem Gerät', what: 'Legt die Kachel sofort auch bei einer anderen Person an diesem Gerät an. Das Produkt liegt hier schon.' },
  { id: 'sh-pick', g: 'kachel', in: ['Kacheln teilen'], at: '.check', name: 'Kacheln wählen', what: 'Häkchen bei allem, was mitgehen soll. Unten auf „… teilen“ tippen.' },
  { id: 'rc-take', g: 'kachel', in: ['Geteilte Kachel'], at: '.btn', n: /^Übernehmen/, name: 'Übernehmen', what: 'Legt Produkt und Kachel als eigene Kopie an, mit neuen Kennungen. Spätere Änderungen des Absenders kommen nicht an.' },
  { id: 'rc-clash', g: 'kachel', in: ['Geteilte Kachel'], at: 'fieldset', name: 'Gibt es schon', what: 'Gleicher Strichcode: dein Produkt behalten oder die geteilten Werte übernehmen. Gleicher Name: trotzdem anlegen (mit „(geteilt)“) oder nicht.' },
  { id: 'rc-app', g: 'kachel', in: ['Geteilte Kachel'], at: '.btn', n: /^In meinen Kachelpool/, name: 'In meinen Kachelpool übernehmen', what: 'Auf dem iPhone und iPad hat die App vom Home-Bildschirm einen eigenen Speicher, getrennt von Safari. Der Knopf kopiert den Link. In der App dann Menü, „Geteilte Kachel einfügen“: Nach der Vorschau kommt die Kachel in deinen eigenen Pool.' },
  { id: 'rc-guest', g: 'kachel', in: ['Geteilte Kachel'], at: '.btn', n: /^Als Gast übernehmen/, name: 'Als Gast übernehmen', what: 'Am fremden Gerät: erst als Gast anmelden, dann kommt die Kachel in dein eigenes Profil. Auf dem Gerät bleibt nichts.' },
  { id: 'rc-no', g: 'kachel', in: ['Geteilte Kachel'], at: '.btn', n: /^Nicht übernehmen/, name: 'Nicht übernehmen', what: 'Schließt die Vorschau. Es wird nichts angelegt.' },
  { id: 'ka-size', g: 'kachel', in: ['Kachel anpassen'], at: 'label', n: /^Meine/, name: 'Deine Größe', what: 'Wie viel in deine Tasse passt oder was deine Scheibe wiegt. Damit rechnet ES-zen ab jetzt.' },
  { id: 'ka-name', g: 'kachel', in: ['Kachel anpassen', ...PLAIN, ...FOOD, ...DISH], at: 'label', n: /^Name/, name: 'Name', what: 'So heißt es auf der Kachel und in der Tagesansicht.' },
  { id: 'ka-search', g: 'kachel', in: ['Kachel hinzufügen'], at: 'label', n: /^Suchen/, name: 'Suchen', what: 'Tippe die ersten Buchstaben. Fehlt etwas, legst du es gleich darunter selbst an.', how: 'Andere Wörter für dasselbe gehen auch, etwa „Rotwein“ für Wein, „Möhre“ für Karotte oder „Semmel“ für Brötchen. Unter dem Treffer steht dann, worüber er gefunden wurde.' },
  { id: 'ka-pick', g: 'kachel', in: ['Kachel hinzufügen'], at: '.pick', name: 'Auswählen', what: 'Antippen macht daraus eine Kachel. Noch einmal antippen nimmt sie wieder weg, deine Einträge bleiben.' },
  { id: 'ka-foodedit', g: 'kachel', in: ['Kachel hinzufügen'], at: '.round', n: /ändern$/, name: 'Eigenes Produkt ändern', what: 'Öffnet dein Produkt, um Name, Größe oder Nährwerte zu ändern.' },
  { id: 'ka-new', g: 'kachel', in: ['Kachel hinzufügen'], at: '.btn', n: /neu anlegen|^Neu anlegen/, name: 'Eigenes anlegen', what: 'Öffnet das Formular für etwas, das in der Liste fehlt.' },
  { id: 'ka-code', g: 'kachel', in: ['Kachel hinzufügen'], at: '.btn', n: /^Strichcode/, name: 'Strichcode', what: 'Findet ein eigenes Produkt über seinen Strichcode wieder oder legt ein neues an.', how: 'Tippst du die Ziffern oben ins Suchfeld, findet das Suchen es ebenso.' },
  { id: 'code-live', g: 'kachel', in: ['Strichcode'], at: '.shoot, .btn', n: /mit der Kamera lesen|^Kamera beenden/, name: 'Strichcode live mit der Kamera', what: 'Zeigt das Bild der Kamera und liest den Strichcode von selbst, ohne Foto. Gilt erst, wenn zwei Bilder hintereinander dieselbe Nummer zeigen.', how: 'Das Bild bleibt im Arbeitsspeicher und wird weder gespeichert noch verschickt. Die Kamera geht aus, sobald gelesen ist, mit „Kamera beenden“ oder wenn ES-zen in den Hintergrund geht.' },
  { id: 'code-photo', g: 'kachel', in: ['Strichcode'], at: '.shoot, .btn', n: /fotografieren|Bild oder Screenshot/, name: 'Strichcode aus einem Foto', what: 'ES-zen liest den Strichcode auf deinem Gerät. Das Bild wird nicht gespeichert und nicht verschickt.', how: 'Geh nah heran und halte die Kamera gerade, alle Striche müssen im Bild sein. Klappt es nicht, tippe die Ziffern darunter ein.' },
  { id: 'code-type', g: 'kachel', in: ['Strichcode'], at: 'label', n: /Ziffern/, name: 'Ziffern eintippen', what: 'Die Zahl unter den Strichen, 13 oder 8 Ziffern. Leerzeichen stören nicht.', how: 'Die letzte Ziffer ist eine Prüfziffer. Passt sie nicht, hat sich irgendwo ein Tippfehler eingeschlichen.' },
  { id: 'code-off', g: 'kachel', in: ['Strichcode'], at: '.go', n: /Open Food Facts/, name: 'Bei Open Food Facts nachsehen', what: 'Fragt die freie Datenbank Open Food Facts nach Name und Nährwerten. Dabei geht nur die Nummer ins Internet.', how: 'Die Werte dort tragen Menschen selbst ein. Sie kommen ins Formular und sind markiert, damit du sie vor dem Speichern mit der Packung vergleichst.' },
  { id: 'code-art', g: 'kachel', in: ['Strichcode', 'Wohin gehört es?'], at: 'fieldset.arts', name: 'Bereich wählen', what: 'Drei Knöpfe: Essen, Trinken oder Genussmittel. Immer von Hand wählbar, auch um ein Produkt später in einen anderen Bereich zu verschieben.', how: 'Ein Vorschlag kommt nur aus den Angaben bei Open Food Facts (Kategorie, sonst Alkohol und ml). Wird nichts erkannt, ist nichts vorgewählt. Getränke über 0,5 % vol sind Genussmittel: Sie stehen unter Trinken, zählen als Trinkmenge und mit eingerichteten Gewohnheiten zugleich als Alkohol.' },
  { id: 'art-go', g: 'kachel', in: ['Wohin gehört es?'], at: '.go', name: 'Weiter', what: 'Legt das Produkt im gewählten Bereich an. Tabak, Vape und Ähnliches werden eine Kachel unter Gewohnheiten, mit dem Strichcode zum Wiederfinden.', how: 'Gewohnheiten brauchen deine Einwilligung. Ohne sie steht ein alkoholisches Getränk nur unter Trinken.' },
  { id: 'med-photo', g: 'over', in: ['Medikament'], at: '.medread .add', name: 'Packung oder Beipackzettel fotografieren', what: 'Liest Name, Stärke, Form, Wirkstoff, PZN und wofür das Mittel ist, nur was klar dasteht. Wofür übernimmt ES-zen wörtlich aus Abschnitt 1 des Beipackzettels oder den Anwendungsgebieten der Packung.', how: 'Das Foto bleibt auf dem Gerät und wird nicht gespeichert. Übernommenes ist markiert: bitte mit der Packung vergleichen.' },
  { id: 'med-code', g: 'over', in: ['Medikament'], at: '.medread .btn', n: /^Strichcode lesen/, name: 'Strichcode lesen', what: 'Bei Nahrungsergänzung holt ES-zen auf Antippen den Namen von Open Food Facts. Bei Arzneimitteln steckt im Strichcode oft die PZN.', how: 'Den kleinen quadratischen Code auf Arzneimitteln kann ES-zen nicht lesen. Die PZN steht aber gedruckt daneben.' },
  { id: 'med-fuer', g: 'over', in: ['Medikament'], at: 'label', n: /^Wofür/, name: 'Wofür', what: 'So, wie es auf Packung, Beipackzettel oder bei der Praxis steht, mit der Quelle dazu. Freiwillig.', how: 'ES-zen erklärt nicht selbst, wofür ein Mittel ist, und bewertet keins. Fragen dazu: Praxis oder Apotheke. Im Bericht steht es nur, wenn du Medikamente dort antippst.' },
  { id: 'med-bfarm', g: 'over', in: ['Medikament'], at: '.btn', n: /^Beim BfArM nachsehen/, name: 'Beim BfArM nachsehen', what: 'Öffnet die amtliche Arzneimittel-Datenbank des Bundesinstituts für Arzneimittel (AMIce, öffentlicher Teil) im Browser und kopiert die PZN.', how: 'Dort die PZN einfügen. ES-zen schickt selbst nichts dorthin und übernimmt von dort nichts von selbst.' },
  { id: 'code-med', g: 'kachel', in: ['Strichcode', 'Wohin gehört es?'], at: '.codehit .go, .btn', n: /Medikamenten-Plan/, name: 'In den Medikamenten-Plan', what: 'Arzneimittel und Nahrungsergänzung gehören in den Medikamenten-Plan, mit Einnahmezeiten und Erinnerung.', how: 'Das braucht die Einwilligung für Medikamente.' },
  { id: 'code-own', g: 'kachel', in: ['Strichcode'], at: '.btn', n: /^Selbst anlegen/, name: 'Selbst anlegen', what: 'Öffnet das Formular für ein eigenes Produkt, mit dem Strichcode schon eingetragen.' },
  { id: 'code-hit', g: 'kachel', in: ['Strichcode'], at: '.codehit .go, .codehit .btn', n: /^Eintragen|Kachel|ansehen oder ändern/, name: 'Gefundenes Produkt', what: 'Trag es gleich ein, zeig es als Kachel oder sieh dir seine Werte an.' },
  { id: 'food-code', g: 'kachel', in: FOOD, at: 'label, .btn', n: /^Strichcode|Open Food Facts füllen/, name: 'Strichcode am Produkt', what: 'Mit dem Strichcode findest du das Produkt später über „Strichcode“ oder das Suchen wieder.', how: 'Steht er mit im Foto der Nährwerttabelle, trägt ES-zen ihn von selbst ein. „Leere Felder von Open Food Facts füllen“ ergänzt nur, was noch leer ist.' },
  { id: 'ka-dish', g: 'kachel', in: ['Kachel hinzufügen'], at: '.btn', n: /Zutaten$/, name: 'Gericht oder Mischung', what: 'Fasst mehrere Zutaten zu einer Kachel zusammen.' },
  { id: 'ka-group', g: 'kachel', in: ['Kachel hinzufügen'], at: 'summary', name: 'Gruppe', what: 'Antippen klappt die Gruppe auf und wieder zu.' },
  { id: 'ka-count', g: 'kachel', in: [...PLAIN, ...FOOD], at: 'fieldset', n: /^Womit zählst du/, name: 'Womit zählst du es?', what: 'Stück, Scheibe, Portion, Minuten: was du beim Eintragen einstellen möchtest.' },
  { id: 'ka-eat', g: 'kachel', in: FOOD, at: '.btn', n: /^Anlegen und gleich/, name: 'Anlegen und gleich eintragen', what: 'Speichert das Produkt und öffnet sofort das Eintragen. Dort wählst du, wie viel du davon hattest, auch die Hälfte oder ein Drittel.' },
  { id: 'ka-photo', g: 'kachel', in: FOOD, at: '.shoot, .btn', n: /fotografieren|Bild oder Screenshot/, name: 'Nährwerttabelle aus einem Foto', what: 'ES-zen liest die Werte aus dem Foto oder Screenshot. Das Bild bleibt auf dem Gerät und wird nicht gespeichert.', how: 'Halte die Kamera gerade und nah an die Tabelle. Vergleiche danach die Zahlen: Unsicheres ist mit „bitte prüfen“ markiert, nicht Lesbares bleibt leer.' },
  { id: 'ka-weight', g: 'kachel', in: FOOD, at: 'label', n: /^Wie viel/, name: 'Gewicht oder Inhalt', what: 'Wie viel ein Stück wiegt oder wie viel hineinpasst.', how: 'Beim Essen darf es leer bleiben, dann zählst du nur in Stück. Getränke brauchen die ml, sonst stimmt die Trinkmenge nicht.' },
  { id: 'ka-basis', g: 'kachel', in: FOOD, at: 'fieldset', n: /^Die Werte gelten für/, name: 'Wofür die Werte gelten', what: 'Schau auf die Packung: Gelten die Zahlen je 100 g, je 100 ml oder für ein Stück?' },
  { id: 'ka-more', g: 'kachel', in: FOOD, at: 'button, .nutadd, details details', n: /^Feld hinzufügen|^(Vitamine|Mineral|Spuren|Eigenes Feld|Fette)/, name: 'Feld hinzufügen', what: 'Für Vitamine, Mineralstoffe, einzelne Fette oder ein eigenes Feld.' },
  { id: 'ka-vol', g: 'kachel', in: FOOD, at: 'label', n: /^Alkohol \(% vol\)/, name: 'Alkohol (% vol)', what: 'Der Alkoholgehalt laut Packung, bei Getränken wie bei Essen. Alkoholfrei heißt in Deutschland unter 0,5 % vol.', how: 'Steht „< 0,5“ auf der Packung, tippe auf „<“ und trag 0,5 ein. Gezählt wird dann mit 0,5, lieber zu viel als zu wenig. Ohne Angabe schätzt ES-zen aus dem Namen.' },
  { id: 'ka-lt', g: 'kachel', in: FOOD, at: '.lt__btn', name: 'Weniger als', what: 'Für Packungen, auf denen vor der Zahl ein „<“ steht.' },
  { id: 'ka-nut', g: 'kachel', in: FOOD, at: 'details', name: 'Nährwerte von der Packung', what: 'Trag ein, was auf der Packung steht. Was fehlt, bleibt einfach leer.' },
  { id: 'di-find', g: 'kachel', in: DISH, at: '.chip--find', name: 'Zutat suchen', what: 'Findet alles aus der Liste und deine eigenen Produkte. Fehlt etwas, legst du es hier gleich an.' },
  { id: 'di-parts', g: 'kachel', in: DISH, at: '.adds-edit', name: 'Zutaten', what: 'Tippe an, was hineinkommt, stell die Menge ein und tippe auf „Übernehmen“.', how: 'Vorgeschlagen ist, was du als Kachel hast. Stell die Mengen für alles zusammen ein, auch wenn es für mehrere Portionen reicht.' },
  { id: 'di-makes', g: 'kachel', in: DISH, at: '.makes', name: 'Wie viele werden daraus?', what: 'Für wie viele Portionen, Teller oder Gläser die Zutaten reichen.', how: 'Beim Eintragen wählst du dann, wie viel du davon hattest.' },
  { id: 'di-count', g: 'kachel', in: DISH, at: 'fieldset', n: /^Womit zählst du/, name: 'Womit zählst du es?', what: 'Portion, Teller, Stück oder Glas: was du beim Eintragen einstellen möchtest.' },
  { id: 'di-sum', g: 'kachel', in: DISH, at: '.percalc', name: 'Nährwerte', what: 'Gerechnet aus den Zutaten. Fehlt ein Wert, steht hier lieber keine Summe als eine falsche.' },
  { id: 'di-eat', g: 'kachel', in: DISH, at: '.btn', n: /^Anlegen und gleich/, name: 'Anlegen und gleich eintragen', what: 'Speichert und öffnet sofort das Eintragen.' },
  { id: 'or-area', g: 'kachel', in: ['Kacheln ordnen und entfernen'], at: '.dial', name: 'Bereich', what: 'Wählt, welche Kacheln du ordnest.' },
  { id: 'or-row', g: 'kachel', in: ['Kacheln ordnen und entfernen'], at: '[data-fb="Kacheln ordnen: Zeile"], .order li', name: 'Kachel verschieben oder entfernen', what: 'Die Pfeile schieben die Kachel nach vorn oder hinten, der Papierkorb entfernt sie.', how: 'Solange das Fenster offen ist, holst du Entferntes unten zurück.' },
  { id: 'or-add', g: 'kachel', in: ['Kacheln ordnen und entfernen'], at: '.btn--wide', name: 'Kachel dazunehmen', what: 'Öffnet die Liste oder holt eine eben entfernte Kachel zurück.' },

  // ------------------------------------------------ Workbooks
  { id: 'wo-new', g: 'books', in: BOOKS, at: '[data-fb="Neuer Eintrag im Workbook"]', name: 'Neuer Eintrag', what: 'Beginnt sofort einen Eintrag mit Tag und Uhrzeit.', how: 'Er entsteht erst, wenn du etwas hineinschreibst.' },
  { id: 'wo-book', g: 'books', in: BOOKS, at: '[data-fb="Workbook"]', name: 'Workbook öffnen', what: 'Zeigt alle Einträge dieses Workbooks. Dort änderst du auch Fragen und Name.' },
  { id: 'wo-tpl', g: 'books', in: BOOKS, at: '.add', n: /^Vorlage/, name: 'Vorlage nehmen', what: 'Zehn fertige Workbooks, zum Beispiel „Moment betrachten“, „Drei gute Dinge“ oder „Halteplan“.' },
  { id: 'wo-build', g: 'books', in: BOOKS, at: '.add', n: /^Eigenes Workbook/, name: 'Eigenes Workbook bauen', what: 'Du legst Teile und Fragen selbst fest.' },
  { id: 'wo-load', g: 'books', in: BOOKS, at: 'details.more, .btn', n: /^Vorhandene Einträge/, name: 'Vorhandene Einträge laden', what: 'Holt Einträge aus einer Datei in die passenden Workbooks. Zweimal laden verdoppelt nichts.' },
  { id: 'wo-rules', g: 'books', in: BOOKS, at: '[data-fb="Spielregeln"]', name: 'Meine Spielregeln', what: 'Sammelt die Sätze, die du aus deinen Einträgen übernommen hast.' },
  { id: 'wo-out', g: 'books', in: BOOKS, at: '.btn', n: /^Alle Workbooks/, name: 'Alles mitnehmen', what: 'Alle Workbooks mit allen Einträgen als PDF oder für Excel. Die Dateien sind nicht verschlüsselt.' },
  { id: 'wo-folder', g: 'books', in: BOOKS, at: '.btn', n: /^Ordner verbinden/, name: 'Ordner verbinden', what: 'Danach kommen neue Dateien von selbst herein, solange ES-zen offen ist.', how: 'Das geht am Rechner mit Chrome oder Edge.' },
  { id: 'wo-stand', g: 'books', in: BOOKS, at: 'section .dial', name: 'Stand', what: 'Zeigt nur Einträge, die neu, mit Abstand betrachtet oder übernommen sind.' },
  { id: 'wo-search', g: 'books', in: BOOKS, at: 'label', n: /^Suchen/, name: 'Suchen', what: 'Findet Einträge, in denen ein Wort vorkommt.' },
  { id: 'wo-list', g: 'books', in: BOOKS, at: 'section[aria-label="Einträge"]', name: 'Einträge', what: 'Alle Einträge aus allen Workbooks. Antippen öffnet sie zum Lesen und Weiterschreiben.' },
  { id: 'bo-new', g: 'books', in: ['Workbook'], at: '.go', name: 'Neuer Eintrag', what: 'Beginnt einen Eintrag mit Tag und Uhrzeit.' },
  { id: 'bo-look', g: 'books', in: ['Workbook'], at: '.btn', n: /^Überblick über alle/, name: 'Überblick über alle Einträge', what: 'Zeigt alle Antworten dieses Workbooks auf einer Seite, nach Fragen oder nach Einträgen.' },
  { id: 'lo-view', g: 'books', in: ['Überblick im Workbook'], at: '.look__view', name: 'Nach Fragen oder nach Einträgen', what: '„Nach Fragen“ sammelt unter jeder Frage alle Antworten. „Nach Einträgen“ zeigt jeden Eintrag von oben bis unten.' },
  { id: 'lo-pick', g: 'books', in: ['Überblick im Workbook'], at: '.look__pick', name: 'Eingrenzen', what: 'Zeigt nur Einträge mit einem bestimmten Stand oder dreht die Reihenfolge um.' },
  { id: 'lo-find', g: 'books', in: ['Überblick im Workbook'], at: 'label', n: /^Suchen/, name: 'Suchen', what: 'Nach Fragen bleiben die Antworten stehen, in denen deine Wörter vorkommen. Nach Einträgen bleiben ganze Einträge stehen.' },
  { id: 'lo-chart', g: 'books', in: ['Überblick im Workbook'], at: '.chart', name: 'Verlauf einer Skala', what: 'Jede Säule ist ein Eintrag, der älteste steht links. ES-zen bewertet die Zahlen nicht.', how: 'Antippen oder Pfeiltasten zeigen den einzelnen Wert.' },
  { id: 'lo-all', g: 'books', in: ['Überblick im Workbook'], at: '.link', n: /^Alle(s)? (auf|zu)klappen/, name: 'Alles aufklappen', what: 'Zeigt die Antworten zu allen Fragen auf einmal. Noch einmal antippen klappt sie zu.' },
  { id: 'lo-open', g: 'books', in: ['Überblick im Workbook'], at: '.look__when', name: 'Eintrag öffnen', what: 'Der Tag führt zu diesem Eintrag, zum Ändern oder Weiterschreiben. Danach bist du wieder an derselben Stelle.' },
  { id: 'lo-list', g: 'books', in: ['Überblick im Workbook'], at: '.look__q, .look__page', name: 'Antworten', what: 'Deine Antworten im vollen Wortlaut. Eine Frage ohne Antwort steht hier nicht.' },
  { id: 'bo-edit', g: 'books', in: ['Workbook'], at: '.btn', n: /^Name, Teile/, name: 'Name, Teile und Fragen ändern', what: 'Öffnet den Baukasten. Deine Antworten bleiben erhalten.' },
  { id: 'bo-copy', g: 'books', in: ['Workbook'], at: '.btn', n: /^Kopieren/, name: 'Kopieren', what: 'Legt dasselbe Workbook noch einmal an, nur mit den Fragen.' },
  { id: 'bo-drop', g: 'books', in: ['Workbook'], at: '.btn, .ask', n: /^Entfernen|^Behalten|wirklich entfernen/, name: 'Workbook entfernen', what: 'Nimmt das Workbook mit seinen Einträgen weg. ES-zen fragt vorher.', how: 'Zurückholen geht im Menü, solange du danach nichts anderes löschst.' },
  { id: 'bo-list', g: 'books', in: ['Workbook'], at: '.rows', name: 'Einträge nach Stand', what: 'Neu, mit Abstand betrachtet oder übernommen. Antippen öffnet den Eintrag.' },
  { id: 'vo-look', g: 'books', in: ['Vorlage nehmen'], at: 'details', name: 'Fragen ansehen', what: 'Zeigt alle Fragen der Vorlage, bevor du sie nimmst.' },
  { id: 'vo-take', g: 'books', in: ['Vorlage nehmen'], at: '.btn', name: 'Nehmen', what: 'Legt das Workbook bei dir an. Danach kannst du alles daran ändern.' },
  { id: 'pa-when', g: 'books', in: ['Eintrag im Workbook'], at: 'label', n: /^(Tag|Uhrzeit)/, name: 'Tag und Uhrzeit', what: 'Mit einem Tag steht der Eintrag auch in der Tagesansicht.' },
  { id: 'pa-later', g: 'books', in: ['Eintrag im Workbook'], at: '.later > summary', name: 'Mit etwas Abstand', what: 'Dieser Teil ist für später. Er bleibt zugeklappt, bis du so weit bist.', how: 'Schreibst du hier etwas, wechselt der Stand auf „Mit Abstand betrachtet“.' },
  { id: 'pa-rule', g: 'books', in: ['Eintrag im Workbook'], at: '.btn--rule', name: 'In die Spielregeln übernehmen', what: 'Merkt sich diesen Satz in „Meine Spielregeln“ und setzt den Stand auf „Übernommen“.' },
  { id: 'pa-field', g: 'books', in: ['Eintrag im Workbook'], at: '[data-fb="Frage im Workbook"]', name: 'Frage', what: 'Antworte, so kurz oder lang du magst, oder lass sie leer. Gespeichert wird von selbst.' },
  { id: 'pa-stand', g: 'books', in: ['Eintrag im Workbook'], at: '.dial', name: 'Stand', what: 'Neu, mit Abstand betrachtet oder übernommen. So siehst du später, womit du durch bist.' },
  { id: 'pa-pdf', g: 'books', in: ['Eintrag im Workbook'], at: '.btn', n: /^Diesen Eintrag als PDF/, name: 'Diesen Eintrag als PDF', what: 'Nur dieser eine Eintrag zum Mitnehmen.' },
  { id: 'li-pick', g: 'books', in: ['Eintrag wählen'], at: '.pick, label', name: 'Eintrag wählen', what: 'Suche und tippe den Eintrag an, der dazugehört. Die Verbindung kannst du jederzeit lösen.' },
  { id: 'ba-name', g: 'books', in: ['Baukasten'], at: '.sheet__body > label, .sheet__body > .grow', name: 'Name und Zweck', what: 'Wie das Workbook heißt und wofür du es nutzt.' },
  { id: 'ba-later', g: 'books', in: ['Baukasten'], at: '.check', n: /^Erst später/, name: 'Erst später ausfüllen', what: 'Der Teil bleibt im Eintrag zugeklappt, bis du so weit bist.' },
  { id: 'ba-addq', g: 'books', in: ['Baukasten'], at: '.btn', n: /^Frage hinzufügen/, name: 'Frage hinzufügen', what: 'Setzt eine neue Frage ans Ende dieses Teils.' },
  { id: 'ba-field', g: 'books', in: ['Baukasten'], at: '.bpart li', name: 'Frage ändern', what: 'Antippen öffnet Text und Art der Antwort. Die Reihenfolge änderst du am Griff oder mit den Pfeilen.', how: 'Entfernst du eine Frage mit Antworten, bleiben die Antworten in den alten Einträgen stehen.' },
  { id: 'ba-part', g: 'books', in: ['Baukasten'], at: '.bpart', name: 'Teil', what: 'Ein Abschnitt mit eigener Überschrift. Mit den Pfeilen verschiebst du ihn, der Papierkorb entfernt ihn mit seinen Fragen.' },
  { id: 'ba-addp', g: 'books', in: ['Baukasten'], at: '.sheet__body > .btn', name: 'Teil hinzufügen', what: 'Setzt einen neuen Abschnitt ans Ende.' },
  { id: 'ba-old', g: 'books', in: ['Baukasten'], at: '.sheet__body > details', name: 'Entfernte Fragen', what: 'Fragen, zu denen es noch Antworten gibt. Hier holst du sie zurück.' },
  { id: 'ru-add', g: 'books', in: ['Spielregeln'], at: '.sheet__body > .grow, .sheet__body > .btn', n: /^Neuer Satz|^Dazunehmen/, name: 'Neuer Satz', what: 'Schreib einen Satz auf und tippe auf „Dazunehmen“.' },
  { id: 'ru-one', g: 'books', in: ['Spielregeln'], at: '[data-fb="Satz in den Spielregeln"]', name: 'Satz', what: 'Du kannst ihn ändern oder löschen. „Aus: …“ öffnet den Eintrag, aus dem er stammt.' },
  { id: 'kr-bar', g: 'books', in: ['Raum zum Kritzeln'], at: '.inkbar, .round, .btn', name: 'Farben, Striche und Radieren', what: 'Vier Farben, drei Stärken, Radieren und Rückgängig. „Alles weg“ leert die Fläche.' },
  { id: 'kr-area', g: 'books', in: ['Raum zum Kritzeln'], at: 'canvas, .ink', name: 'Fläche', what: 'Einfach mit Finger, Stift oder Maus loslegen. Gespeichert wird von selbst.' },

  // ------------------------------------------------ Überblick
  { id: 'ov-nav', g: 'over', in: OVER, at: '.days', name: 'Zeitraum verschieben', what: 'Die Pfeile blättern zurück und wieder vor.' },
  { id: 'ov-free', g: 'over', in: OVER, at: 'button, .over__free', n: /^(Eigenen Zeitraum|Von|Bis)/, name: 'Eigener Zeitraum', what: 'Wähle selbst, von wann bis wann, zum Beispiel seit dem letzten Arzttermin.' },
  { id: 'ov-aims', g: 'over', in: OVER, at: '.aims', name: 'Tagesziele', what: 'Die Ringe zeigen, wie weit du heute bist. Welche Ziele du hast, bestimmst du selbst.', how: 'Kalorien und Gewicht sind keine Tagesziele.' },
  { id: 'ov-days', g: 'over', in: OVER, at: '.aimdays', name: 'So oft geschafft', what: 'An wie vielen Tagen im Zeitraum du ein Ziel erreicht hast.' },
  { id: 'ov-tips', g: 'over', in: OVER, at: '.tips', name: 'Hinweise', what: 'Was ES-zen aufgefallen ist, jeder mit Bereich und Quelle.', how: 'Antippen klappt den Text auf. „Gelesen“ lässt den Hinweis vier Wochen ruhen.' },
  { id: 'ov-habit', g: 'gewohn', in: OVER, at: '.card.c-habits', name: 'Karte „Gewohnheiten“', what: 'Je Stoff die letzten 7 und 30 Tage und, wenn du es nicht abgeschaltet hast, die Einordnung mit Quelle.', how: 'Auch unter einer Grenze gibt es keine Garantie, dass es unbedenklich ist.' },
  { id: 'ov-chart', g: 'over', in: OVER, at: '.chart', name: 'Verlauf', what: 'Jeder Balken oder Punkt ist ein Tag, im Jahr ein Monat. Lücken heißen: nichts eingetragen.', how: 'Tippe hinein oder nimm die Pfeiltasten, dann steht der Wert daneben.' },
  { id: 'ov-byday', g: 'over', in: OVER, at: '.card details', name: 'Tag für Tag', what: 'Klappt die einzelnen Tage auf. Antippen öffnet den Tag zum Ändern.' },
  { id: 'ov-card', g: 'over', in: OVER, at: '.card', name: 'Karte', what: 'Ein Bereich im gewählten Zeitraum: an wie vielen Tagen etwas eingetragen ist, der Verlauf und die wichtigsten Zahlen.' },
  { id: 'ov-what', g: 'over', in: OVER, at: 'fieldset', n: /^(Was soll dabei sein|Welche Körperwerte|Welche Gewohnheiten)/, name: 'Was soll dabei sein?', what: 'Gilt für den Überblick, den Bericht und die Tabellen gleich.', how: 'Notizen, Workbooks und Gewohnheiten sind nur dabei, wenn du sie antippst.' },
  { id: 're-cats', g: 'over', in: ['Bericht wählen'], at: '.chips', n: /^Bereiche/, name: 'Bereiche im Bericht', what: 'Angetippt heißt: Der Bereich steht im Bericht. Hast du dort nichts eingetragen, steht „nichts eingetragen“, damit niemand denkt, er fehle.', how: 'Notizen, Workbooks und Gewohnheiten sind ab Werk nicht dabei. Die Auswahl gilt auch unten im Überblick und bleibt für das nächste Mal.' },
  { id: 're-habit', g: 'over', in: ['Bericht wählen'], at: '.chips', n: /^Welche (Medikamente|Gewohnheiten)/, name: 'Medikamente und Gewohnheiten', what: 'Jedes Medikament und jede Gewohnheit einzeln. Gewähltes ohne Eintrag steht im Bericht als „ohne Eintrag“.' },
  { id: 'ov-set', g: 'over', in: OVER, at: '.btn', n: /^Hinweise einstellen/, name: 'Hinweise einstellen', what: 'Schaltet jeden Hinweis einzeln an oder ab.' },
  { id: 'ov-show', g: 'over', in: OVER, at: '.show-open', name: 'Beim Arzttermin zeigen', what: 'Öffnet den Bericht im Vollbild, groß, hell und ohne Knöpfe. Vorher wählst du, was dabei ist.', how: 'Wähl vorher den Zeitraum, zum Beispiel seit dem letzten Termin. Gibst du iPhone oder iPad aus der Hand, hält der „Geführte Zugriff“ es auf dieser Ansicht. Den schaltest du in den Einstellungen des Geräts unter „Bedienungshilfen“ ein.' },
  { id: 'sh-body', g: 'over', in: ['Beim Arzttermin zeigen'], at: '.show__body', name: 'Bericht zum Zeigen', what: 'Oben steht alles auf einen Blick, darunter Tag für Tag. Hinweise und Einordnungen von ES-zen stehen hier nicht.', how: 'In eine Grafik tippen zeigt den Wert eines Tages.' },
  { id: 'ov-pdf', g: 'over', in: OVER, at: '.files .btn', n: /PDF/, name: 'Bericht als PDF', what: 'Für dich oder den Arzttermin: vorn alles auf einen Blick, hinten Tag für Tag.', how: 'Vorher wählst du, was hinein soll. Gewählte Bereiche stehen auch ohne Eintrag darin, mit „nichts eingetragen“. Die Datei ist nicht verschlüsselt.' },
  { id: 'ov-csv', g: 'over', in: OVER, at: '.files .btn', n: /Excel/, name: 'Tabellen für Excel', what: 'Je Bereich eine Tabelle mit denselben Daten wie im Überblick.', how: 'Ist „Medikamente“ angetippt, kommen der Plan mit Praxis und alle abgehakten Einnahmen als zwei Tabellen mit.' },
  { id: 'zi-one', g: 'over', in: ['Tagesziele'], at: '.aimset', name: 'Ziel wählen', what: 'Mit dem Haken schaltest du ein Ziel ein, am Rad stellst du ein, wie viel es mindestens sein soll.', how: 'Fang lieber klein an. Hat dir deine Praxis etwas anderes gesagt, gilt das.' },
  { id: 'ov-soll', g: 'over', in: [...OVER, ...TAG], at: '.soll', name: 'Ring zum Soll', what: 'Der Ring schließt sich, je näher du deinem Soll kommst. Erreicht: volle Farbe und Haken, darüber läuft ein zweiter, dünner Ring. Bei Koffein, Alkohol, Salz und Arbeitszeit ist das Soll eine Grenze: Darüber wird der Ring bernsteinfarben und es steht „über dem Richtwert“ dabei.', how: 'Antippen öffnet „Soll und Grenzen“. Im Zeitraum zeigt der Ring den Schnitt je Tag mit Eintrag. Im Bericht und beim Arzttermin gibt es keine Ringe.' },
  { id: 'ov-nostd', g: 'over', in: [...OVER, ...TAG], at: '.soll--free', name: 'Kein offizieller Standard', what: 'Für Mahlzeiten, Ruhe, Workbooks und Gewicht gibt es keinen offiziellen Standard. Der gestrichelte Ring zeigt, dass du hier selbst ein Ziel festlegen kannst. Beim Gewicht geht nur einen Wert deiner Ärztin oder deines Arztes.', how: 'Antippen öffnet „Soll und Grenzen“ an dieser Stelle.' },
  { id: 'day-rings', g: 'over', in: MAINS, at: '.dayrings', name: 'Kleine Ringe für den Tag', what: 'Unter dem Kopf siehst du klein, wie weit du heute bei Essen, Trinken, Schlaf und Bewegung bist. Alkohol und Koffein erscheinen hier erst, wenn sie 80 Prozent ihrer Grenze erreichen.', how: 'Antippen öffnet „Soll und Grenzen“ an dieser Stelle. Auf der Seite „Tag“ gelten die Ringe für den gewählten Tag.' },
  { id: 'md-take', g: 'over', in: TAG, at: '.medday', name: 'Medikamente abhaken', what: 'Steht ein Medikament im Plan, erscheint jede Einnahme dieses Tages als Zeile. „Genommen“ trägt sie mit der Uhrzeit ein, „Zurück“ nimmt das wieder zurück.', how: 'Eine Einnahme, die noch nicht abgehakt ist, heißt einfach „nicht abgehakt“. Was dann zu tun ist, steht im Beipackzettel; sonst fragst du deine Praxis oder Apotheke.' },
  { id: 'md-rat', g: 'over', in: TAG, at: '.ratday', name: 'Ärztliche Empfehlung am Tag', what: 'Eine Empfehlung ohne Zahl steht oben auf der Seite „Tag“, solange sie gilt.', how: 'Antippen öffnet „Ärztliche Empfehlungen“.' },
  { id: 'md-plan', g: 'over', in: ['Ärztliche Empfehlungen'], at: '.medset', name: 'Medikamente, Praxen und Empfehlungen', what: 'Medikamente brauchen eine eigene Einwilligung. Danach legst du mit „Medikament“ den Plan an. „In den Kalender“ sichert eine Datei mit den Einnahmezeiten, die dein Kalender als Erinnerung übernimmt.', how: 'Unter „Meine Praxen“ legst du deine Praxen an. Sagt eine andere Praxis später etwas anderes, gilt das Neue; das Alte bleibt im Verlauf. Widerspricht es sich, steht „Bitte mit beiden Praxen klären“ da, bis du „Geklärt“ antippst.' },
  { id: 'so-arzt', g: 'over', in: ['Soll und Grenzen'], at: '.sollset', name: 'Ärztlich festgelegt', what: 'Hat deine Praxis dir einen anderen Wert gesagt, setz den Haken und tipp ihn ein, auch außerhalb der üblichen Werte. Wähle „Mindestens“ oder „Höchstens“, zum Beispiel höchstens 1.200 ml trinken.', how: 'Das geht immer vor, auch vor deinem Tagesziel. Mit „Zurück auf den offiziellen Standard“ gilt wieder der Wert aus der Quelle.' },
  { id: 'hi-one', g: 'over', in: ['Hinweise einstellen'], at: '.tipset', name: 'Hinweis an oder aus', what: 'Ohne Haken kommt dieser Hinweis nicht mehr. Deine Einträge bleiben.' },
  { id: 'ov-food', g: 'over', name: 'Wann kommt ein Hinweis zu Zucker oder Fett?', what: 'Erst wenn an mindestens 5 der letzten 7 Tage Essen eingetragen ist. Die Werte sind geschätzt, Zucker aus Obst, Gemüse und Milch zählt nicht mit.', how: 'ES-zen rät dabei nie, weniger zu essen.' },
  { id: 'ov-empty', g: 'over', name: 'Was bedeutet ein leerer Tag?', what: 'Nur, dass nichts eingetragen ist. ES-zen zählt ihn nie als null.' },

  // ------------------------------------------------ Menü, Abgleich, Sichern
  { id: 'mn-profile', g: 'menu', in: ['Menü'], at: '.btn', n: /^Profil und Grunddaten/, name: 'Profil und Grunddaten', what: 'Name, Avatar, Farbe, freiwillige Angaben und ob Nährwerte gezeigt werden.' },
  { id: 'mn-switch', g: 'menu', in: ['Menü'], at: 'fieldset', name: 'Profil wechseln', what: 'Zeigt die Einträge der gewählten Person. Die Profile bleiben getrennt.' },
  { id: 'mn-new', g: 'menu', in: ['Menü'], at: '.btn', n: /^Neues Profil/, name: 'Neues Profil', what: 'Für eine andere Person an diesem Gerät.' },
  { id: 'mn-order', g: 'menu', in: ['Menü'], at: '.btn', n: /^Kacheln ordnen/, name: 'Kacheln ordnen und entfernen', what: 'Reihenfolge ändern und Kacheln wegnehmen.' },
  { id: 'mn-paste', g: 'menu', in: ['Menü'], at: '.btn', n: /^Geteilte Kachel einfügen/, name: 'Geteilte Kachel einfügen', what: 'Liest einen kopierten Link einer geteilten Kachel aus der Zwischenablage und zeigt die Vorschau. Erlaubt der Browser das Lesen nicht, erscheint ein Feld zum Einfügen.', how: 'Übernommen wird erst, wenn du in der Vorschau „Übernehmen“ antippst, als eigene Kopie in deinem Kachelpool.' },
  { id: 'mn-shares', g: 'menu', in: ['Menü'], at: '.btn', n: /^Mehrere Kacheln teilen/, name: 'Mehrere Kacheln teilen', what: 'Eigene Produkte, Gerichte und Mischungen mit Häkchen wählen und als eine Datei weitergeben.' },
  { id: 'mn-undo', g: 'menu', in: ['Menü'], at: '.btn', n: /zurückholen/, name: 'Zuletzt Gelöschtes zurückholen', what: 'Bringt den zuletzt gelöschten Eintrag wieder an seinen Platz.' },
  { id: 'mn-sync', g: 'menu', in: ['Menü'], at: '.btn', n: /^Auf allen meinen Geräten/, name: 'Auf allen meinen Geräten', what: 'Richtet den Abgleich ein und zeigt, wann zuletzt abgeglichen wurde.' },
  { id: 'mn-folder', g: 'menu', in: ['Menü'], at: '.btn', n: /^Mit einem Ordner/, name: 'Mit einem Ordner auf diesem Rechner', what: 'Holt Dateien von selbst herein und sichert deine Workbooks dort.' },
  { id: 'mn-save', g: 'menu', in: ['Menü'], at: '.btn', n: /^(Als Datei sichern|Datei gesichert)/, name: 'Als Datei sichern', what: 'Schreibt alles aus diesem Profil in eine Datei, auch Workbooks und Gewohnheiten.', how: 'Sie ist nicht verschlüsselt. Leg sie dorthin, wo nur du herankommst.' },
  { id: 'mn-load', g: 'menu', in: ['Menü', 'p:start'], at: '.btn', n: /^Datei laden/, name: 'Datei laden', what: 'Holt eine gesicherte Datei zurück. ES-zen fragt vorher, ob ergänzt oder ersetzt werden soll.' },
  { id: 'mn-look', g: 'menu', in: ['Menü'], at: '.dial', name: 'Darstellung', what: 'Hell, dunkel oder so, wie dein Gerät eingestellt ist.' },
  { id: 'mn-crisis', g: 'menu', in: ['Menü'], at: '.btn', n: /^Wenn es zu viel wird/, name: 'Wenn es zu viel wird', what: 'Nummern, unter denen du sofort einen Menschen erreichst, und dein Halteplan.' },
  { id: 'mn-good', g: 'menu', in: ['Menü'], at: '.btn', n: /^Was mir guttut/, name: 'Was mir guttut', what: 'Deine eigene Sammlung: was dir guttut, mit Stichworten und Erfahrungen mit Datum.' },
  { id: 'mn-guide', g: 'menu', in: ['Menü'], at: '.btn', n: /^Hilfe zu ES-zen/, name: 'Hilfe zu ES-zen', what: 'Rundgang, Erklären durch Antippen und alle Themen zum Nachlesen.' },
  { id: 'mn-privacy', g: 'menu', in: ['Menü', 'p:start'], at: 'button', n: /^Datenschutz/, name: 'Datenschutz', what: 'Was gespeichert wird, wo es liegt und wer es sehen kann.' },
  { id: 'pr-es', g: 'menu', in: ['Profil und Grunddaten'], at: '.btn', n: /aus E-Sources/, name: 'Aus E-Sources übernehmen', what: 'Nimmt Avatar und Farben aus deinem E-Sources-Profil in diesem Browser.' },
  { id: 'pr-num', g: 'menu', in: ['Profil und Grunddaten', 'p:start', 'Neues Profil'], at: '.check', n: /^Nährwerte/, name: 'Nährwerte zeigen', what: 'Blendet kcal, Fett und die anderen Werte überall ein oder aus.', how: 'Tun dir Zahlen beim Essen nicht gut, lass sie aus. Eintragen geht genauso.' },
  { id: 'pr-kg', g: 'menu', in: ['Profil und Grunddaten'], at: 'details', name: 'Gewicht bisher', what: 'Alle eingetragenen Gewichte. Einzelne kannst du entfernen.' },
  { id: 'pr-del', g: 'menu', in: ['Profil und Grunddaten'], at: '.ask, .btn', n: /löschen|^Behalten/i, name: 'Profil löschen', what: 'Löscht dieses Profil mit allen Einträgen von diesem Gerät. ES-zen fragt vorher.', how: 'Sichere vorher eine Datei, wenn du etwas behalten möchtest.' },
  { id: 'gs-open', g: 'menu', in: ['p:start', 'Menü'], at: '.btn', n: /als Gast öffnen|^Als Gast$/, name: 'Als Gast öffnen', what: 'Öffnet dein Profil an einem fremden Gerät nur für diese Sitzung. Auf dem Gerät bleibt danach nichts. Im Menü steht der Knopf „Als Gast“ ganz oben rechts im Kopf.', how: 'Du brauchst den Schlüssel von GitHub und dein Kennwort für den Abgleich. Am eigenen Gerät steht unter „Auf allen meinen Geräten“ ein QR-Code, der die Anmeldung direkt öffnet.' },
  { id: 'gs-off', g: 'menu', in: ['Menü'], at: '.gs-head', n: /^Abmelden$/, name: 'Abmelden (als Gast)', what: 'Steht als Gast oben rechts im Kopf des Menüs statt „Als Gast“. Meldet dich sofort ab: erst wird gesendet, dann ist auf diesem Gerät nichts mehr davon.', how: 'Fehlt die Verbindung, fragt ES-zen, bevor etwas verloren geht.' },
  { id: 'gs-key', g: 'menu', in: ['Als Gast öffnen'], at: 'label, .hint', n: /Schlüssel/, name: 'Gast-Schlüssel', what: 'Mit dem Schlüssel holt ES-zen deinen verschlüsselten Stand aus GitHub. Er wird nicht gespeichert.', how: 'Am sichersten ist ein eigener Gast-Schlüssel mit nur dem Recht „gist“ und 7 Tagen Ablauf. Danach bei GitHub löschen.' },
  { id: 'gs-min', g: 'menu', in: ['Als Gast öffnen'], at: '.dial, fieldset', n: /Abmelden nach/, name: 'Abmelden nach … ohne Eingabe', what: 'So lange darf das Gerät ohne Eingabe liegen, dann meldet ES-zen dich ab. Eine Minute vorher kommt ein Hinweis mit „Weiter“.' },
  { id: 'gs-bar', g: 'menu', in: MAINS, at: '.guestbar', name: 'Gast-Leiste', what: 'Zeigt, dass du als Gast angemeldet bist und ob alles gesendet ist.', how: '„Abmelden“ sendet zuerst und leert dann alles. Ohne Verbindung fragt ES-zen, bevor etwas verloren geht.' },
  { id: 'gs-qr', g: 'menu', in: ['Auf allen meinen Geräten'], at: '.guestqr, .btn', n: /Adresse kopieren|QR/, name: 'QR-Code für den Gast-Modus', what: 'Öffnet am fremden Gerät gleich die Gast-Anmeldung. Er enthält nur die Adresse, keinen Schlüssel und kein Kennwort.' },
  { id: 'sy-bar', g: 'menu', in: MAINS, at: '.syncbar:not(.syncbar--folder, .syncbar--fresh, .scanbar)', name: 'Synchronisieren', what: 'Gleicht sofort mit deinen anderen Geräten ab. Daneben steht, wann zuletzt.', how: 'Ist der Abgleich eingerichtet, läuft er auch von selbst. Beim ersten Antippen öffnet sich die Einrichtung.' },
  { id: 'top-code', g: 'kachel', in: MAINS, at: '.scanbar', name: 'Strichcode für alles', what: 'Liest den Strichcode einer Packung, egal ob Essen, Trinken oder Genussmittel. Der Knopf steht auf jeder Seite oben.', how: 'Hast du das Produkt schon, findest du es wieder. Sonst fragt ES-zen, wohin es gehört, und schlägt nur vor, was Open Food Facts nahelegt.' },
  { id: 'sy-folder', g: 'menu', in: MAINS, at: '.syncbar--folder', name: 'Verbundener Ordner', what: 'Zeigt, ob der Ordner auf diesem Rechner verbunden ist und wann zuletzt gesichert wurde.' },
  { id: 'sy-fresh', g: 'menu', in: MAINS, at: '.syncbar--fresh', name: 'Neue Fassung', what: 'Es gibt eine neuere Fassung von ES-zen. „Jetzt laden“ holt sie, deine Einträge bleiben.' },
  { id: 'sy-key', g: 'menu', in: ['Auf allen meinen Geräten'], at: 'label, details, .btn, .go', n: /Schlüssel/, name: 'Schlüssel von GitHub', what: 'Damit darf ES-zen in deinem eigenen GitHub-Konto ein geheimes Gist für den Abgleich anlegen.', how: 'Der Link im Fenster führt an die richtige Stelle bei GitHub. Ist E-Sources in diesem Browser verbunden, reicht „Schlüssel aus E-Sources nehmen“.' },
  { id: 'sy-pass', g: 'menu', in: ['Auf allen meinen Geräten'], at: '.secrets, label, details', n: /Kennwort/, name: 'Eigenes Kennwort', what: 'Verschlüsselt alles, bevor es dein Gerät verlässt. Auf jedem weiteren Gerät gibst du dasselbe ein.', how: 'Mindestens 8 Zeichen. Es wird nirgends gespeichert. Auf einem verbundenen Gerät kannst du ein neues festlegen.' },
  { id: 'sy-undo', g: 'menu', in: ['Auf allen meinen Geräten'], at: '.btn', n: /^Stand vor/, name: 'Stand vor dem letzten Abgleich', what: 'Macht das letzte Zusammenführen auf diesem Gerät rückgängig.' },
  { id: 'sy-end', g: 'menu', in: ['Auf allen meinen Geräten'], at: '.btn', n: /beenden|Beenden|^Weiter abgleichen/, name: 'Abgleich beenden', what: 'Trennt nur dieses Gerät. Deine Einträge bleiben hier und auf den anderen Geräten.' },
  { id: 'sy-now', g: 'menu', in: ['Auf allen meinen Geräten'], at: '.btn, .go', name: 'Verbinden und abgleichen', what: 'Führt den nächsten Schritt aus. Was gerade geschieht, steht daneben.' },
  { id: 'or-dir', g: 'menu', in: ['Ordner verbinden'], at: 'button', name: 'Ordner wählen', what: 'Verbindet, sichert oder trennt den Ordner auf diesem Rechner.', how: 'Fragt der Browser nach, nimm „Bei jedem Besuch zulassen“.' },
  { id: 'or-fb', g: 'menu', in: ['Ordner verbinden'], at: '.check', n: /^Mein Feedback/, name: 'Feedback im Ordner ablegen', what: 'Legt jede Meldung als eigene Textdatei mit ihren Bildern in den Ordner. Mit Abgleich auch die vom iPhone und iPad.', how: 'Ohne Haken bleiben Meldungen auf dem Gerät, bis du sie selbst sendest.' },
  { id: 'or-all', g: 'menu', in: ['Ordner verbinden'], at: '.check', name: 'Was gesichert wird', what: 'Workbooks und Spielregeln immer, Essen, Trinken und alles andere nur mit Haken. Einträge aus „Gewohnheiten“ kommen nie in den Ordner.' },
  { id: 'cr-phone', g: 'menu', in: ['Wenn es zu viel wird'], at: '.phones', name: 'Nummern', what: 'Antippen ruft an. Die Telefonseelsorge ist kostenlos und rund um die Uhr da, bei akuter Gefahr gilt 112.' },
  { id: 'cr-plan', g: 'menu', in: ['Wenn es zu viel wird'], at: '[data-fb="Halteplan"]', name: 'Mein Halteplan', what: 'Was dir hilft und wen du anrufen kannst, in ruhigen Zeiten aufgeschrieben.' },
  { id: 'gt-find', g: 'menu', in: ['Wenn es zu viel wird'], at: '[data-fb="Was mir guttut"]', name: 'Was mir guttut', what: 'Suche in deiner Sammlung nach einem Wort oder einem Stichwort wie „Schlaf“ oder „Unruhe“. Hier steht nur, was du selbst eingetragen hast, mit Datum.', how: 'Zuerst kommt alles ohne Mittel, dann Nahrungsergänzung und Homöopathisches, dann Medikamente. Mittel, die abhängig machen können, stehen immer zuletzt und mit dem Satz „Nur so, wie es verordnet ist.“ ES-zen nennt nie eine Menge und sagt nie, dass etwas hilft.' },
  { id: 'gt-add', g: 'menu', in: ['Was mir guttut'], at: '.add', name: 'Etwas, das mir guttut', what: 'Essen, Getränk, Bewegung, Schlaf und Ruhe, Menschen, ein Satz oder etwas anderes. Bei Essen, Getränk und Bewegung kannst du eine deiner Kacheln antippen.' },
  { id: 'gt-tags', g: 'menu', in: ['Etwas, das mir guttut', 'Meine Erfahrung mit einem Mittel', 'Medikament'], at: '.good__tagpick', name: 'Stichworte', what: 'Wobei es dir hilft, zum Wiederfinden in schweren Momenten. Eigene Stichworte kannst du dazuschreiben.' },
  { id: 'gt-exp', g: 'menu', in: ['Etwas, das mir guttut', 'Meine Erfahrung mit einem Mittel', 'Medikament'], at: '.good__exp', name: 'Meine Erfahrung', what: 'Was war und was es mit dir gemacht hat, in deinen Worten und mit Datum. Freiwillig dazu „hat geholfen“ oder „eher nicht“, ohne Sterne und ohne Punkte.', how: 'Die Reihenfolge in der Suche richtet sich nicht danach: Zuletzt Erlebtes steht vorn.' },
  { id: 'gt-med', g: 'menu', in: ['Medikament', 'Was mir guttut'], at: '.good__med, .good__meds', name: 'Erfahrung mit Mitteln', what: 'Deine eigene Erfahrung mit einem Mittel aus dem Plan, getrennt von dem, was auf der Packung steht.', how: 'Gehört zur Einwilligung für Medikamente. Kommt nie in einen verbundenen Ordner und wird nie geteilt. Fragen zum Mittel: Praxis oder Apotheke.' },
  { id: 'sy-two', g: 'menu', name: 'Was passiert, wenn ich auf zwei Geräten gleichzeitig ändere?', what: 'ES-zen führt beides zusammen. Haben beide denselben Text geändert, stehen beide Fassungen untereinander.' },

  // ------------------------------------------------ Überall gleich (nur, wenn nichts Genaueres passt)
  { id: 'al-tour', g: 'alle', in: TAG, at: '.invite', name: 'Angebot für den Rundgang', what: 'Steht nur hier, bis du dich entschieden hast. Danach findest du den Rundgang über das Fragezeichen.' },
  { id: 'al-menu', g: 'alle', in: MAINS, at: '.who', name: 'Menü', what: 'Profil, Abgleich, Sichern, Darstellung und Hilfe.', how: 'Hier steht auch „Wenn es zu viel wird“ mit Nummern, die rund um die Uhr erreichbar sind.' },
  { id: 'al-help', g: 'alle', top: true, at: '.gd-open', name: 'Hilfe', what: 'Das Fragezeichen öffnet die Hilfe zu genau der Seite oder dem Fenster, in dem du bist.', how: 'Am Rechner geht auch Alt/⌥+H.' },
  { id: 'al-fb', g: 'alle', top: true, at: '.fb-own', n: /^Feedback/, name: 'Feedback', what: 'Melde hier Wünsche, Fehler, Fragen oder Lob. Aus deinen Einträgen geht dabei nichts von selbst mit.', how: 'Mit Abgleich und verbundenem Ordner kommt es von selbst am Rechner an. Dort öffnet auch Alt/⌥+F das Feedback.' },
  { id: 'al-close', g: 'alle', top: true, at: '.pad__head button, .show__head button', n: /^Schließen/, name: 'Schließen', what: 'Schließt das Fenster. Was noch nicht eingetragen oder gespeichert ist, wird nicht übernommen.', how: 'Esc macht dasselbe.' },
  { id: 'al-back', g: 'alle', top: true, at: '.pad__head button', n: /^Zurück/, name: 'Zurück', what: 'Geht einen Schritt zurück, dorthin, wo du herkommst.' },
  { id: 'al-mic', g: 'alle', top: true, at: '.grow__foot .btn', name: 'Einsprechen', what: 'Schreibt, was du sagst, an die Stelle der Schreibmarke. Erkannt wird nur auf deinem Gerät.', how: 'Auf iPhone und iPad nimmst du das Mikrofon der Tastatur.' },
  { id: 'al-note', g: 'alle', at: '.grow', name: 'Textfeld', what: 'Schreib so viel du magst. Das Feld wächst mit.' },
  { id: 'al-go', g: 'alle', at: '.sheet__foot .go, .sheet .go:not(.go--take)', name: 'Zum Schluss', what: 'Der große Knopf speichert, was du eingestellt hast, und schließt das Fenster.' },
  { id: 'al-del', g: 'alle', at: '.link--wide', n: /löschen/, name: 'Löschen', what: 'Entfernt den Eintrag. Direkt danach kannst du es rückgängig machen.' },
  { id: 'al-wheel', g: 'alle', at: '.wheel', name: 'Scrollrad', what: 'Drehen durch Wischen, Mausrad oder Pfeiltasten.', how: 'Bei Mengen kannst du in der Mitte antippen und die Zahl tippen.' },
  { id: 'al-dial', g: 'alle', at: '.dial', name: 'Umschalt-Rad', what: 'Wechselt zwischen mehreren Möglichkeiten.', how: 'Wischen oder antippen, am Rechner auch Mausrad und Pfeiltasten.' },
  { id: 'al-pdf', g: 'alle', at: '.btn', n: /PDF|Excel/, name: 'Mitnehmen', what: 'Macht eine Datei daraus. Auf Telefon und Tablet öffnet sich das Teilen-Menü, am Rechner wird gesichert. Sie ist nicht verschlüsselt.' },
  { id: 'al-chips', g: 'alle', at: 'fieldset', name: 'Auswahl', what: 'Antippen wählt aus, noch einmal antippen nimmt die Wahl zurück.' },
  { id: 'al-check', g: 'alle', at: '.check', name: 'Haken', what: 'Schaltet etwas an oder aus. Es gilt sofort.' },
  { id: 'al-fold', g: 'alle', at: 'summary', name: 'Aufklappen', what: 'Antippen zeigt mehr, noch einmal antippen klappt es wieder zu.' },
  { id: 'al-link', g: 'alle', at: 'a[href^="http"]', name: 'Link nach draußen', what: 'Öffnet eine andere Webseite in einem neuen Tab. ES-zen schickt nichts mit.' },
  { id: 'al-field', g: 'alle', at: '.field', name: 'Feld', what: 'Tippe hinein und schreib. Was mit „wenn du magst“ beschriftet ist, darf leer bleiben.' },
  { id: 'al-keys', g: 'alle', name: 'Tasten am Rechner', what: 'Tab springt weiter, Enter drückt einen Knopf, Esc schließt das Fenster. Strg/⌘+Z holt den zuletzt gelöschten Eintrag zurück, Alt/⌥+H öffnet die Hilfe, Alt/⌥+F das Feedback.' },
];

/** Reihenfolge im Rundgang einer Seite; in Fenstern zählt die Reihenfolge auf dem Bildschirm */
export const TOURS: Record<PageId, string[]> = {
  'p:start': ['st-install', 'st-sync', 'st-name', 'st-avatar', 'st-body', 'st-tiles', 'pr-num', 'st-go', 'mn-load', 'al-help'],
  'p:tag': ['st-menu', 'st-span', 'tag-nav', 'ein-area', 'ein-tile', 'ein-vital', 'ein-work', 'ein-habit', 'ge-ask', 'ein-own', 'ein-dish', 'ein-code', 'ein-list', 'ko-setup', 'ge-setup', 'tag-rows', 'tag-note', 'sy-bar', 'al-menu', 'al-help'],
  'p:books': ['st-menu', 'wo-book', 'wo-new', 'wo-tpl', 'wo-build', 'wo-rules', 'wo-stand', 'wo-search', 'wo-list', 'wo-out', 'al-help'],
  'p:over': ['st-span', 'ov-nav', 'ov-free', 'ov-aims', 'ov-days', 'ov-tips', 'ov-card', 'ov-chart', 'ov-what', 'ov-set', 'ov-show', 'ov-pdf', 'ov-csv', 'al-help'],
};
export const isPage = (p: string): p is PageId => p in TOURS;
export const topicOf = (id: string): Topic | undefined => TOPICS.find((t) => t.id === id);
const here = (t: Topic, place: string) => !!t.in?.includes(place);

/** Nur das, was die Suche nach einem Thema von einem Element braucht – so geht es auch im Test ohne Browser */
export interface Spot<E> { closest: (e: E, css: string) => E | null; label: (e: E) => string; inside: (a: E, b: E) => boolean }
/** Erstes Element auf dem Weg nach oben, das zu Stelle und Beschriftung passt */
export function hitOf<E>(t: Topic, from: E, s: Spot<E>, up: (e: E) => E | null): E | null {
  for (let e = t.at ? s.closest(from, t.at) : null; e; ) {
    if (!t.n || t.n.test(s.label(e))) return e;
    const p = up(e); e = p && s.closest(p, t.at!);
  }
  return null;
}
/** Genaues vor Allgemeinem, darunter die innerste Stelle, bei Gleichstand die Reihenfolge der Liste */
export function explain<E>(from: E, place: string, s: Spot<E>, up: (e: E) => E | null): { topic: Topic; el: E } | null {
  const best = (l: Topic[]) => {
    let r: { topic: Topic; el: E } | null = null;
    for (const topic of l) { const el = hitOf(topic, from, s, up); if (el && (!r || (el !== r.el && s.inside(el, r.el)))) r = { topic, el }; }
    return r;
  };
  return best(TOPICS.filter((t) => t.top || here(t, place))) ?? best(TOPICS.filter((t) => !t.in && !t.top));
}

/** Themen zu einer Seite oder einem Fenster, für „Hier“ in der Hilfe */
export const topicsAt = (place: string): Topic[] => TOPICS.filter((t) => here(t, place));
const plain = (s: string) => s.toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/([aou])e/g, '$1'); // „geraet“ findet „Gerät“
/** Suche: jedes Wort muss vorkommen; Treffer im Namen stehen vorn */
export function findTopics(q: string): Topic[] {
  const words = plain(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = (t: Topic) => { const n = plain(t.name); const all = plain(`${t.name} ${t.what} ${t.how ?? ''} ${GROUPS.find((g) => g.id === t.g)!.name}`); return words.every((w) => all.includes(w)) ? (words.every((w) => n.includes(w)) ? 0 : 1) : 9; };
  return TOPICS.map((t) => [rank(t), t] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
}

// ---------------------------------------------------------------- Einladung zum Rundgang: je Gerät, nie in den Einträgen
const KEY = 'esource.zen.guide.v1';
export const wasInvited = (): boolean => { if (isGuest()) return true; /* A376: Rundgang am fremden Gerät nicht anbieten */ try { return !!keep.get(KEY); } catch { return true; } };
export const setInvited = () => { try { keep.set(KEY, '1'); } catch { /* ohne Speicher fragt ES-zen beim nächsten Öffnen nicht noch einmal */ } };
