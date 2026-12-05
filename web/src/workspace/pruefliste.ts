/**
 * V285 (F-269, Enrico 05.12.2026: „Ich will, dass das Aufgaben in E-Sources werden“): die Prüfliste der Testphase.
 * Steht gleich im Doc „V272 – Start-Prüfliste“ (Spalte „Befund Enrico“). Beim Laden legt `seedPruefliste` daraus die
 * To-do-Liste „Prüfliste Testphase“ (mit Stern) an und ergänzt neue Punkte. **Pflege:** neue Prüfpunkte hinten anhängen,
 * Nummern nie wiederverwenden – was einmal angelegt wurde, legt E-Sources nicht noch einmal an (auch nicht nach Löschen).
 */
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as ND from './noteDoc';

export type PruefPunkt = { nr: number; titel: string; schritte: readonly string[]; erwartet: string };

// V285 (Enrico 18:35 „detaillierter und als Schritt-für-Schritt-Anleitung“): jeder Punkt mit nummerierten Schritten
export const PRUEFLISTE: readonly PruefPunkt[] = [
  { nr: 1, titel: "Starttour beim ersten Start", schritte: ["Oben in der Adresszeile von E-Sources Cmd+R drücken (Seite neu laden).", "Warten, bis E-Sources geladen ist."], erwartet: "Die Tour „Erste Schritte“ erscheint einmal mit 10 Schritten. „Weiter →“ bzw. Pfeil rechts führt durch, Esc beendet sie." },
  { nr: 2, titel: "Im leeren Tab recherchieren", schritte: ["Source Desk öffnen: oben das Rad „Arbeitsweise“ auf „Sources“ drehen.", "In einem Portal oben auf „+“ klicken (neuer Tab).", "In die Adresszeile eine Adresse (z. B. wikipedia.org) oder einen Suchbegriff tippen.", "Enter drücken."], erwartet: "Die Seite bzw. die Web-Suche öffnet im neuen Tab." },
  { nr: 3, titel: "Seite mit dem Stern merken", schritte: ["Eine Seite in einem Portal-Tab offen haben.", "In der Adresszeile auf den Stern klicken."], erwartet: "Das Formular „Source speichern“ geht auf; Titel und Kategorie sind schon ausgefüllt." },
  { nr: 4, titel: "Notiz zur Seite", schritte: ["Im Source Desk eine Seite in einem Portal offen haben.", "Alt/⌥+N drücken."], erwartet: "Eine neue Notiz öffnet sich neben der Seite; unter „Quellen“ steht diese Seite." },
  { nr: 5, titel: "Notiz im schmalen Pad", schritte: ["Ein Pad schmal ziehen (rechte Kante des Pads nach links).", "Darin eine Notiz öffnen."], erwartet: "Die Schreibfläche steht oben; darüber eine Zeile „Details …“ mit dem Wichtigsten (Zustand, fällig …)." },
  { nr: 6, titel: "Details auf- und zuklappen", schritte: ["In einer offenen Notiz auf „Details“ klicken.", "Noch einmal auf „Details“ klicken."], erwartet: "Beim ersten Klick klappen Zustand, Termine, Erinnerung, Dokumente, Zuständig, Projekt und Quellen auf; beim zweiten wieder zu." },
  { nr: 7, titel: "Zuständig per Tastatur", schritte: ["Eine Notiz öffnen, Details zugeklappt lassen.", "In die Schreibfläche klicken.", "Alt/⌥+Z drücken."], erwartet: "Die Details gehen auf, die Auswahl „Zuständig“ öffnet sich. Nichts Geschlossenes kommt zurück." },
  { nr: 8, titel: "Neues Text-Dokument an der Notiz", schritte: ["Eine Notiz öffnen, „Details“ aufklappen.", "Auf „+ Dokument …“ klicken.", "„Neues Text-Dokument“ wählen."], erwartet: "Das Dokument hängt an der Notiz (unter „Dokumente“) und öffnet sich zum Schreiben." },
  { nr: 9, titel: "Dokument umbenennen", schritte: ["Ein Dokument öffnen (z. B. aus Punkt 8).", "Oben auf den Namen mit dem Stift klicken.", "Einen neuen Namen tippen, Enter."], erwartet: "Der Name ist geändert, die Endung (.docx) bleibt; daneben steht „Rückgängig“." },
  { nr: 10, titel: "Tipps im Dokument", schritte: ["Ein Text-Dokument öffnen.", "Auf „Bearbeiten“ klicken."], erwartet: "Die Tipps stehen in einer Zeile; „mehr“ klappt sie auf." },
  { nr: 11, titel: "Dokument im Portal-Tab", schritte: ["In einem Portal einen Tab öffnen.", "Das Rad „Zeigen“ auf „Dokument“ drehen.", "Ein Dokument wählen, Enter."], erwartet: "Das Dokument steht im Tab; „Umbenennen“ gibt es auch dort." },
  { nr: 12, titel: "Fällige Aufgabe aus einer Notiz", schritte: ["Eine Notiz öffnen, „Details“ aufklappen.", "„fällig am“ auf heute setzen und „wichtig“ anhaken.", "„Speichern“ klicken.", "Oben das Rad „Arbeitsweise“ auf „Tasks“ drehen (Task Desk)."], erwartet: "Die Notiz steht unter „Alle Aufgaben“ mit dem Schild „wichtig“ – auch wenn sie im Notizblock liegt." },
  { nr: 13, titel: "Aufgabe als Kartenfenster", schritte: ["Im Task Desk unter „Alle Aufgaben“ die Aufgabe aus Punkt 12 anklicken.", "Esc drücken."], erwartet: "Sie öffnet als Kartenfenster über dem Task Desk. Esc schließt es, der Fokus steht wieder auf der Aufgabe." },
  { nr: 14, titel: "Gedankenparkplatz", schritte: ["Alt/⌥+B drücken.", "„Neue Aufgabe in „Eingang“ …“ wählen.", "Einen Gedanken tippen, Enter."], erwartet: "Der Gedankenparkplatz öffnet sich; Enter legt die Aufgabe in der To-do-Liste „Eingang“ ab, mit Meldung und Rückgängig." },
  { nr: 15, titel: "Sicherungs-Erinnerung", schritte: ["E-Sources 3 Tage lang ohne Abgleich und ohne Sicherung benutzen.", "Oben rechts schauen."], erwartet: "Der Knopf „Sichern“ trägt ein rotes !; ein Klick sichert alles als Datei." },
  { nr: 16, titel: "Online-Fassung", schritte: ["Nach einem Push https://schulzenrico.github.io/e-sources/ öffnen.", "Zahnrad › Hilfe: die Version unten ansehen."], erwartet: "Die Online-Fassung zeigt die neueste Version." },
  { nr: 17, titel: "Lesbarkeit in anderen Darstellungen", schritte: ["Zahnrad › Darstellung › „Design anpassen …“.", "Eine Darstellung wählen (z. B. Hell oder Amiga Workbench), „Fertig“.", "Die Punkte 5–13 noch einmal ansehen.", "Zum Schluss wieder „Wie System“ einstellen."], erwartet: "Alles bleibt gut lesbar (keine graue Schrift auf grauem Grund)." },
  { nr: 18, titel: "Esc in der Dokument-Auswahl", schritte: ["Eine Notiz öffnen, „Details“ aufklappen.", "Auf „+ Dokument …“ klicken.", "Esc drücken.", "Noch einmal Esc drücken."], erwartet: "Das erste Esc schließt nur die Auswahl, der Fokus steht auf „+ Dokument …“. Das zweite Esc schließt die Notiz." },
  { nr: 19, titel: "Aufgabe aus dem Notizblock im Kartenfenster", schritte: ["Im Task Desk eine Aufgabe anklicken, die in einem Notizblock liegt."], erwartet: "Das Kartenfenster zeigt oben „Details …“ und gleich darunter den Text – ohne Tags und Titelbild. Eine Kanban-Karte zeigt Tags und Titelbild weiterhin." },
  { nr: 20, titel: "Dokument auf eine Notiz ziehen", schritte: ["Eine Notiz im schmalen Pad öffnen, Details zugeklappt.", "Aus einer anderen Notiz ein Dokument (Chip unter „Dokumente“) greifen.", "Auf diese Notiz ziehen und loslassen."], erwartet: "Die Details gehen auf, das Dokument liegt unter „Dokumente“." },
  { nr: 21, titel: "Esc bei aufgeklappter Leiste", schritte: ["Ein Portal schmal ziehen, bis oben „»“ erscheint.", "Mit der Maus auf „»“ – die Leiste klappt auf.", "In eine Notiz klicken.", "Esc drücken."], erwartet: "Zuerst reagiert die Notiz; die Leiste schließt erst beim nächsten Esc bzw. wenn du wegfährst." },
  { nr: 22, titel: "Ungespeicherte Änderung und Esc", schritte: ["Im Task Desk eine Aufgabe öffnen.", "Den Text ändern.", "Esc drücken – eine Rückfrage erscheint.", "In die Schreibfläche klicken, noch einmal Esc."], erwartet: "Das Fenster bleibt offen, der Fokus springt zur Rückfrage." },
  { nr: 23, titel: "Verwerfen in der Notiz", schritte: ["Eine Notiz öffnen, Text ändern.", "„Verwerfen“ klicken.", "Enter drücken."], erwartet: "Nach „Verwerfen“ steht der Fokus auf „Rückgängig“; Enter holt den Text zurück, der Fokus steht in der Schreibfläche." },
  { nr: 24, titel: "Neue Notiz zu einer Seite als Entwurf", schritte: ["Im Source Desk am Portal-Kopf „»“ › „Notizen zu dieser Seite“.", "„Neue Notiz zu dieser Seite“ wählen.", "Nichts schreiben und die Notiz schließen."], erwartet: "Es entsteht ein Entwurf mit „Speichern“; leer geschlossen ist die Notiz wieder weg." },
  { nr: 25, titel: "Offene Notiz im Source Desk", schritte: ["In Notes & Docs eine Notiz im Pad offen lassen.", "Das Rad „Arbeitsweise“ auf „Sources“ drehen.", "Dieselbe Notiz über die Suche (rote Lasche oben) öffnen."], erwartet: "Die Notiz erscheint in einem schwebenden Pad neben der Seite." },
  { nr: 26, titel: "Kanban-Karte erledigt und zurück", schritte: ["Ein Kanban-Board öffnen, eine Karte mit Tab wählen.", "Strg/⌘+Enter drücken (erledigt).", "In der Meldung „Rückgängig“ wählen."], erwartet: "Die Karte ist wieder an ihrem Platz und hat den Fokus." },
  { nr: 27, titel: "Aufgabe entfernen und zurück", schritte: ["Eine To-do-Liste öffnen, eine Aufgabe mit Tab wählen.", "Entf drücken.", "„Rückgängig“ wählen."], erwartet: "Die Aufgabe ist zurück, der Fokus steht auf ihrer Zeile." },
  { nr: 28, titel: "Fokus nach Speichern", schritte: ["Irgendwo „Speichern“ oder „Hinzufügen“ mit der Tastatur auslösen (Tab hin, Enter)."], erwartet: "Du kannst sofort weitertippen; der Fokus ist nicht verloren und Tab beginnt nicht wieder oben." },
  { nr: 29, titel: "Details im schmalen Pad", schritte: ["Eine Notiz im schmalen Pad öffnen.", "„Details“ aufklappen."], erwartet: "Werkzeugleiste und Text bleiben voll sichtbar, die Notiz rollt; nichts liegt unter „Speichern“." },
  { nr: 30, titel: "Notizliste in drei Darstellungen", schritte: ["Einen Notizblock mit Notizen und einem Entwurf öffnen.", "Nacheinander Dunkel, Hell und Amiga Workbench einstellen (Zahnrad › Darstellung › Design anpassen).", "Jeweils mit der Maus über „Neue Notiz“ und die Einträge fahren."], erwartet: "„Neue Notiz“, „Entwurf“ und „offen“ sind gut lesbar; in Amiga behält „Neue Notiz“ beim Darüberfahren die weiße Fläche." },
  { nr: 31, titel: "Rad Arbeitsweise schnell drehen", schritte: ["Mit Tab auf das Rad „Arbeitsweise“ oben.", "Schnell mehrmals Pfeil runter und Pfeil hoch drücken."], erwartet: "Das Rad bleibt dort stehen, wo du aufhörst." },
  { nr: 32, titel: "Tooltip am neuen Board", schritte: ["Im Task Desk mit der Maus über den Knopf „Kanban-Board …“ fahren."], erwartet: "Der Tooltip lautet „Neues Kanban-Board als Pad im Task Desk“." },
  { nr: 33, titel: "Neue Notiz vorne im Pad", schritte: ["Im Source Desk ein schwebendes Notiz-Pad offen haben.", "Am Portal-Kopf „»“ › „Notizen zu dieser Seite“ › „Neue Notiz zu dieser Seite“."], erwartet: "Die neue Notiz liegt vorne im Pad neben der Seite; du kannst sofort schreiben." },
  { nr: 34, titel: "Kopfleiste klappt zu", schritte: ["Eine schmale Kopfleiste per Maus über „»“ aufklappen.", "Mit der Maus wegfahren."], erwartet: "Die Leiste klappt nach kurzer Zeit wieder zu." },
  { nr: 35, titel: "Leere Entwürfe verschwinden", schritte: ["„Neue Notiz“ anlegen, nichts schreiben.", "Seite neu laden (Cmd+R).", "2 Minuten warten, noch einmal neu laden."], erwartet: "In der Liste steht kein „Ohne Titel · Entwurf“." },
  { nr: 36, titel: "Original herunterladen", schritte: ["Ein Dokument öffnen.", "„Original herunterladen“ klicken.", "Die Datei mit Pages bzw. Numbers öffnen."], erwartet: "Der Knopf heißt „Original herunterladen“; die Datei lädt und öffnet sich." },
  { nr: 37, titel: "Dokument auf die Schreibfläche ziehen", schritte: ["Zwei Notizen nebeneinander öffnen.", "Ein Dokument aus Notiz A auf die Schreibfläche von Notiz B ziehen."], erwartet: "Es hängt an Notiz B, die Meldung steht unter „Dokumente“; im Pad entsteht kein neuer Reiter." },
  { nr: 38, titel: "Sheet umbenennen im schmalen Pad", schritte: ["Ein Pad schmal ziehen.", "⋮ › „Sheet umbenennen …“.", "Neuen Namen tippen, Enter."], erwartet: "Die Reiterleiste klappt auf, der Name ist markiert; Enter übernimmt." },
  { nr: 39, titel: "Vorhandene Notiz zur Seite öffnen", schritte: ["Im Source Desk am Portal-Kopf „»“ › „Notizen zu dieser Seite“.", "Eine vorhandene Notiz wählen."], erwartet: "Ihr Notizblock kommt als Reiter dazu; das vorher sichtbare Sheet bleibt unverändert." },
  { nr: 40, titel: "Pad schließen und zurückholen", schritte: ["Den letzten Reiter eines Pads mit × schließen.", "Alt/⌥+Z drücken."], erwartet: "Am alten Platz steht „Pad geschlossen · Rückgängig“ mit dem Fokus darauf; Alt/⌥+Z holt das Pad zurück." },
  { nr: 41, titel: "Fokus in schmalen Leisten", schritte: ["Das Fenster schmal ziehen, bis oben „»“ erscheint.", "Eine Rückfrage (z. B. beim Anlegen eines Slots) mit Esc schließen.", "Im schmalen Pad mit vielen Reitern einen Reiter mit × schließen."], erwartet: "Nach Esc klappt die Leiste auf und der Fokus steht sichtbar auf „New“; nach × steht er sichtbar auf dem nächsten Reiter." },
  { nr: 42, titel: "Zurück landet beim Auslöser", schritte: ["Rad „New“ › „Pad“ › „Platz wählen …“, dann Esc, noch einmal Esc.", "Im Zahnrad eine Seite öffnen (z. B. „Darstellung“), dann Esc."], erwartet: "Erst Fokus auf „Platz wählen …“, dann auf „Pad ›“. Im Zahnrad steht der Fokus auf dem Eintrag, mit dem du die Seite geöffnet hast." },
  { nr: 43, titel: "Verwerfen mit Rückgängig", schritte: ["Im Pad „Neue Notiz“, etwas tippen, „Verwerfen“.", "Enter auf „Rückgängig“.", "Dasselbe in einem Dokument: „Bearbeiten“, etwas ändern, „Verwerfen“."], erwartet: "Der Fokus steht auf „Rückgängig“, die Meldung bleibt, solange er dort steht; Enter holt die Notiz zurück, sie hat den Fokus." },
  { nr: 44, titel: "Alle Aufgaben: Rad und Filter", schritte: ["Im Task Desk das Rad an „Alle Aufgaben“ auf „Demnächst“ drehen, dann auf „Alle offen“.", "Seite neu laden.", "Oben rechts ins Filterfeld tippen."], erwartet: "Passende Aufgaben mit „morgen · Sheet“ bzw. „ohne Termin · Sheet“; die Stellung bleibt nach dem Neuladen; der Filter gilt auch für die Aufgaben, der Platzhalter ist lesbar." },
  { nr: 45, titel: "Esc im Notizblock", schritte: ["Im Notizblock eine Notiz öffnen.", "In die Schreibfläche klicken.", "Esc drücken."], erwartet: "Die Notiz geht zu, der Fokus steht auf ihrem Eintrag in der Liste." },
  { nr: 46, titel: "Fokus bei Portal-Tabs", schritte: ["In einem Portal auf „+“ klicken.", "An einem anderen Tab auf × klicken."], erwartet: "Nach „+“ steht der Fokus im neuen Tab (Adresszeile oder Rad „Zeigen“); nach × auf dem Nachbar-Tab." },
  { nr: 47, titel: "Name des neuen Dokuments", schritte: ["Eine Notiz mit Titel öffnen, „Details“ aufklappen.", "„+ Dokument …“ › „Neues Text-Dokument“."], erwartet: "Das Dokument heißt wie die Notiz." },
  { nr: 48, titel: "Zuständig ohne Profilnamen", schritte: ["Im Profil keinen Namen eingetragen haben.", "In einer Notiz „Zuständig“ ansehen."], erwartet: "Dort steht „Ich“ (nicht „Ich (ich)“)." },
  { nr: 49, titel: "+ Quelle nimmt die aktive Seite", schritte: ["In ein Portal mit einer Seite klicken (oder mit Tab hinein).", "In einer schmalen Notiz „+ Quelle“ wählen."], erwartet: "Diese Seite steht oben in der Auswahl; die Auswahl ragt nicht aus der Notiz, nichts rollt seitlich." },
  { nr: 50, titel: "Verweis mit [[", schritte: ["In einer Notiz „[[“ tippen.", "Ein paar Buchstaben eines Titels tippen.", "Mit den Pfeilen wählen, Enter.", "Noch einmal „[[“ tippen, dann Esc."], erwartet: "Eine Auswahl mit „Notizen“ und „Dokumente“ erscheint am Ort; Enter setzt einen Chip mit dem Titel; Esc schließt nur die Auswahl." },
  { nr: 51, titel: "Knopf Verweis", schritte: ["In einer Notiz in der Schreib-Leiste auf „Verweis“ klicken."], erwartet: "Dieselbe Auswahl wie bei „[[“ erscheint." },
  { nr: 52, titel: "Verweis-Chip öffnen", schritte: ["Einen Verweis-Chip anklicken (oder mit Tab hin und Enter).", "Esc drücken.", "Einen Dokument-Chip öffnen."], erwartet: "Die Notiz öffnet als Kartenfenster; Esc bringt den Fokus zurück auf den Chip. Ein Dokument-Chip öffnet das Dokument." },
  { nr: 53, titel: "Erwähnt in", schritte: ["Notiz A mit Verweis auf Notiz B speichern.", "Notiz B öffnen, „Details“ aufklappen.", "Auf den Eintrag unter „Erwähnt in“ klicken."], erwartet: "Dort steht „Erwähnt in (1)“; der Klick öffnet Notiz A." },
  { nr: 54, titel: "Neue Notiz aus der Verweis-Auswahl", schritte: ["In einer Notiz „[[“ tippen.", "Einen Titel tippen, den es noch nicht gibt.", "„Neue Notiz ‚…‘ anlegen“ wählen."], erwartet: "Die neue Notiz steht im selben Sheet, im Text steht ihr Chip." },
  { nr: 55, titel: "Verwiesene Notiz löschen", schritte: ["Die Notiz löschen, auf die ein Chip zeigt.", "Den Chip in der anderen Notiz ansehen.", "„Rückgängig“ wählen."], erwartet: "Der Chip ist durchgestrichen mit „gelöscht“; nach Rückgängig ist er wieder normal." },
  { nr: 56, titel: "Verwiesene Notiz umbenennen", schritte: ["Die Notiz umbenennen, auf die ein Chip zeigt.", "Den Chip ansehen."], erwartet: "Der Chip zeigt den neuen Titel." },
  { nr: 57, titel: "Erwähnt in mit Entwurf", schritte: ["In Notiz A einen Verweis auf Notiz B setzen, nicht speichern.", "Notiz B öffnen, „Details“ aufklappen.", "Notiz A speichern, Notiz B erneut ansehen."], erwartet: "Erst „Erwähnt in (1)“ mit A und dem Zusatz „Entwurf“ (gestrichelter Rand); nach dem Speichern ohne Zusatz." },
  { nr: 58, titel: "Verschieben im Notizblock", schritte: ["Im Notizblock links einen Eintrag mit Tab wählen.", "V drücken.", "Mit den Pfeilen ein Ziel wählen, Enter."], erwartet: "Die Leiste „… verschieben nach:“ steht direkt darunter; danach steht die Meldung an der Stelle des Eintrags, der Fokus auf „Rückgängig“." },
  { nr: 59, titel: "Rückgängig nach dem Verschieben", schritte: ["Nach Punkt 58 Enter auf „Rückgängig“.", "Dasselbe in einer To-do-Liste und im Kanban-Board probieren."], erwartet: "Der Eintrag steht wieder an seiner alten Stelle (nicht am Ende) und hat den Fokus; im Kanban in derselben Spalte am selben Platz." },
  { nr: 60, titel: "n weitere zeigen", schritte: ["Im Task Desk das Rad an „Alle Aufgaben“ auf „Alle offen“ drehen (mehr als 12 Aufgaben nötig).", "Mit Tab auf „n weitere zeigen“, Enter.", "Dann „weniger zeigen“, Enter."], erwartet: "Nach „n weitere zeigen“ steht der Fokus auf der 13. Aufgabe; nach „weniger zeigen“ bleibt er auf dem Knopf." },
  { nr: 61, titel: "Kalender: + n weitere", schritte: ["Im Kanban-Board die Ansicht „Kalender“ wählen.", "An einem Tag mit vielen Karten „+ n weitere“ wählen."], erwartet: "Der Fokus steht auf dem ersten neu gezeigten Termin." },
  { nr: 62, titel: "Schmale Leiste Alle Aufgaben", schritte: ["Im Task Desk ein Pad öffnen (z. B. „Eingang“), sodass oben die schmale Leiste „Alle Aufgaben“ erscheint.", "Die Leiste ansehen und seitlich rollen."], erwartet: "Jede Aufgabe steht einzeilig und lesbar (lange Titel enden mit „…“); die Leiste rollt seitlich." },
  { nr: 63, titel: "Verschieben in der To-do-Liste", schritte: ["In einer To-do-Liste einen Eintrag mit Tab wählen, V drücken.", "Ziel mit den Pfeilen wählen, Enter.", "Enter auf „Rückgängig“."], erwartet: "Die Leiste steht direkt unter dem Eintrag; die Meldung an seiner alten Stelle; danach ist er zurück und hat den Fokus." },
  { nr: 64, titel: "Verschieben und erledigt im Kanban und in der Matrix", schritte: ["Im Kanban-Board eine Karte mit Tab wählen, V drücken, Esc.", "Dieselbe Karte mit Strg/⌘+Enter erledigen.", "Dasselbe in einer Eisenhower-Matrix."], erwartet: "Die Leiste steht direkt unter der Karte; die Meldung steht bei der Karte, nicht am unteren Rand." },
  { nr: 65, titel: "Schrift im Stack", schritte: ["Im Source Desk mit der Maus auf die Stack-Leiste rechts am Slot fahren (sie klappt auf)."], erwartet: "Die Namen der Portale sind größer und gut lesbar; Kopf und Zähler ebenso." },
  { nr: 66, titel: "Zeilen als Aufgaben einfügen", schritte: ["Mehrere Zeilen Text kopieren (oder Tabellenzeilen aus einem Doc oder Excel).", "In einer To-do-Liste in „Neue Aufgabe …“ klicken, Cmd+V.", "Tab, Enter auf „Rückgängig“."], erwartet: "Je Zeile eine Aufgabe, eine Nummer vorn kommt in den Titel, weitere Spalten in den Text; Rückgängig nimmt sie wieder heraus, der Fokus steht im Feld." },
  { nr: 67, titel: "Prüfliste im Task Desk", schritte: ["Im Task Desk die Aufgaben-Sheets ansehen.", "Eine Aufgabe dieser Liste öffnen."], erwartet: "„Prüfliste Testphase“ steht mit Stern da; jede Aufgabe hat nummerierte Schritte und „Erwartet“. Neue Prüfpunkte kommen beim Neuladen von selbst dazu." },
  { nr: 68, titel: "Überschrift-Rad wie alle Räder", schritte: ["Eine Notiz öffnen.", "Die Schreib-Leiste ansehen, mit der Maus über „Überschrift H1“ scrollen.", "Mit Tab auf das Rad."], erwartet: "Das Überschrift-Rad sieht aus wie die anderen Glas-Räder (gleiche Höhe und Schrift, kein Rahmen drumherum); der Fokus-Ring ist derselbe." },
  { nr: 69, titel: "Notiz als Karte ins Board, Kartenfenster oben", schritte: ["Im Task Desk ein Pad mit einem Notizblock und eines mit einem Kanban-Board offen haben (beide eher klein).", "Im Notizblock eine Notiz mit Tab wählen, V drücken, mit den Pfeilen „Kanban-Board“ wählen, Enter.", "Im Board die neue Karte mit Tab wählen, Enter.", "Esc."], erwartet: "Die Notiz steht als Karte in der ersten Spalte. Das Kartenfenster öffnet oben: das X oben links ist sichtbar und hat den Fokus. Nach Esc steht der Fokus wieder auf der Karte." },
  { nr: 70, titel: "Kleine Schrift überall lesbar", schritte: ["Im Task Desk die Leiste „Alle Aufgaben“ ansehen („1 heute fällig“).", "Eine Notiz öffnen und „Details“ aufklappen.", "Im Kanban-Board das Rad „Ansicht“ auf Kalender, Zeitleiste und Kennzahlen drehen."], erwartet: "Alle Beischriften (Details, Zustand, wichtig, Fokus, Löschen, Monat, KW, Kennzahlen, „mehr“) sind mindestens so groß wie die Zähler im Stack (12 px) und gut lesbar; nichts ist abgeschnitten." },
  { nr: 71, titel: "Prüfliste nicht in „Alle Aufgaben“", schritte: ["Im Task Desk das Rad an „Alle Aufgaben“ auf „Alle offen“ drehen.", "Im Pad „Prüfliste Testphase“ das ⋮ öffnen.", "„In „Alle Aufgaben“ zeigen“ einschalten, dann wieder ausschalten."], erwartet: "Ohne Häkchen stehen die Prüfpunkte nicht in „Alle Aufgaben“. Mit Häkchen sind sie dort; die Meldung dazu steht unten im Pad, der Fokus bleibt am ⋮." },
  { nr: 72, titel: "Wiederkehrende Aufgabe", schritte: ["In einer To-do-Liste eine neue Aufgabe „Wochenbericht“ anlegen und öffnen.", "„Details“ aufklappen, „fällig am“ auf heute setzen.", "Das Rad „Wiederholen“ (hinter „fällig am“) auf „wöchentlich“ drehen, „Speichern“.", "In den Text zwei Punkte als Aufgabe schreiben („[] Zahlen“, „[] Text“), einen abhaken, „Speichern“, Fenster schließen.", "In der To-do-Liste den Haken der Aufgabe setzen.", "In der Meldung „Rückgängig“ wählen."], erwartet: "In der Liste steht „↻ wöchentlich“. Nach dem Haken bleibt die Aufgabe offen, „fällig“ steht eine Woche später, beide Punkte im Text sind wieder offen; die Meldung am Ort sagt „… erledigt – wieder fällig TT.MM.“. Rückgängig holt den alten Termin und den abgehakten Punkt zurück." },
  { nr: 73, titel: "Schalter im ⋮ ohne falsches Häkchen", schritte: ["Ein Kanban-Board im Pad öffnen, das ⋮ des Pads öffnen.", "Den Eintrag „Abnahme nötig“ ansehen, einschalten, wieder ausschalten."], erwartet: "Vor „Abnahme nötig“ steht ein Auge-Symbol; ein Häkchen erscheint nur links, wenn die Regel an ist." },
  { nr: 74, titel: "Text-Dokument aus einer Notiz", schritte: ["Im Source Desk eine Seite offen haben und mit Alt/⌥+N eine Notiz dazu anlegen (die Seite wird Quelle).", "In die Notiz schreiben: eine Zeile als Titel, „## Ergebnisse“, zwei Listenpunkte, einen Link (z. B. eine Adresse einfügen), mit „Verweis“ eine andere Notiz einsetzen. „Speichern“.", "„Details“ aufklappen, „+ Dokument …“, „Text-Dokument aus dieser Notiz“ wählen.", "Das Dokument ansehen, „Original herunterladen“ und in Pages bzw. Word öffnen."], erwartet: "Das Dokument heißt wie die Notiz, hängt an ihr und öffnet zum Weiterschreiben. Oben steht der Titel einmal als Überschrift, darunter „Ergebnisse“ als Überschrift, die Listenpunkte mit •, der Verweis mit dem Titel der anderen Notiz; am Ende „Quellen“ mit Titel und Adresse der Seite. In Pages/Word ist der Link anklickbar." },
  { nr: 75, titel: "Ganzes Sheet als Text-Dokument", schritte: ["Einen Notizblock mit mindestens zwei Notizen im Pad öffnen (eine davon mit Quelle, eine mit Überschrift „## …“ im Text).", "Das ⋮ des Pads öffnen.", "„Sheet als Text-Dokument“ wählen.", "Das Dokument ansehen, dann „Original herunterladen“ und in Pages oder Word öffnen."], erwartet: "Das Dokument heißt wie das Sheet und öffnet gleich zum Weiterschreiben; die Meldung sagt „… aus dem Sheet angelegt – je Notiz ein Kapitel“. Oben steht der Name des Sheets als Überschrift 1, darunter je Notiz ein Kapitel mit ihrem Titel (nicht doppelt), Überschriften aus dem Text eine Stufe tiefer, Unter-Notizen als Unterkapitel; leere Notizen fehlen. Am Ende steht „Quellen“ mit jeder Adresse genau einmal. In Word erscheinen die Kapitel im Navigationsbereich." },
  { nr: 76, titel: "Dokument schließen: Fokus zurück", schritte: ["Mit der Tastatur (Tab) zum ⋮ eines Pads gehen, Enter.", "„Sheet als Text-Dokument“ wählen (Pfeile, Enter).", "Das Dokument mit Esc bzw. dem X oben links schließen.", "Dasselbe mit einem Dokument-Chip an einer Notiz: Chip mit Tab wählen, Enter, Esc."], erwartet: "Nach dem Schließen steht der Fokus sichtbar wieder auf dem ⋮ – auch wenn die Kopfleiste schmal ist (sie klappt dafür auf) – bzw. auf dem Chip. Du kannst sofort weiterarbeiten." },
];

export const PRUEFLISTE_VIEW = 'pruefliste-testphase';
export const PRUEFLISTE_NAME = 'Prüfliste Testphase';
export const pruefId = (nr: number) => `pruef-${nr}`;
/** Was schon einmal angelegt wurde (je Gerät gemerkt) – Gelöschtes kommt nicht wieder. `rev`: Stand der Texte. */
export type PruefSeen = { view: boolean; nrs: number[]; rev?: number };
/** Stand der Texte; steigt, wenn die Anleitungen neu geschrieben werden (unveränderte Aufgaben ziehen dann nach). */
export const PRUEF_REV = 4;

/** Text einer Aufgabe: Überschrift, nummerierte Schritte, „Erwartet“. */
export function pruefText(p: PruefPunkt): string {
  const steps = p.schritte.map((s, i) => `${i + 1}. ${ND.escInline(s)}`).join('\n');
  return `${Sh.headText(`${p.nr}. ${p.titel}`)}\n\n${steps}\n\n**Erwartet:** ${ND.escInline(p.erwartet)}`;
}
/** V285 Stand 1 (vor der Schritt-Anleitung): „# 12. Was tun“ + Leerzeile + „Erwartet: …“ – nur so unverändert ersetzbar. */
const OLD_V1 = /^# \d+\. [^\n]*\n\nErwartet: [^\n]*$/;

/** Legt die Liste (einmal) und fehlende Punkte an; bringt unveränderte ältere Fassungen auf den neuen Text; rein, für Tests. */
export function seedPruefliste(ws: Workspace, seen: PruefSeen, list: readonly PruefPunkt[] = PRUEFLISTE): { ws: Workspace; seen: PruefSeen; added: number } {
  let next = ws;
  const s: PruefSeen = { view: seen.view, nrs: [...seen.nrs], rev: PRUEF_REV };
  if (!No.viewById(next, PRUEFLISTE_VIEW)) {
    if (s.view) return { ws, seen: s, added: 0 };
    // V286: die Prüfliste steht nicht in „Alle Aufgaben“ (Schalter im ⋮ des Pads)
    next = No.updateView(No.createView(next, 'todo', PRUEFLISTE_NAME, { id: PRUEFLISTE_VIEW }).ws, PRUEFLISTE_VIEW, { star: true, notAll: true });
    s.view = true;
  }
  let added = 0;
  // V286 (Stand 4): eine schon angelegte Prüfliste einmal aus „Alle Aufgaben“ nehmen – danach entscheidet der Schalter
  if ((seen.rev ?? 1) < 4) next = No.updateView(next, PRUEFLISTE_VIEW, { notAll: true });
  // Texte nachziehen: nur Aufgaben, die noch genau im alten Wortlaut stehen (von Enrico nicht verändert)
  if ((seen.rev ?? 1) < PRUEF_REV) {
    const byNr = new Map(list.map((p) => [pruefId(p.nr), p]));
    next = { ...next, notes: (next.notes ?? []).map((n) => (byNr.has(n.id) && OLD_V1.test(n.text ?? '') ? { ...n, text: pruefText(byNr.get(n.id)!) } : n)) };
  }
  for (const p of list) {
    if (s.nrs.includes(p.nr)) continue;
    s.nrs.push(p.nr);
    if (No.noteById(next, pruefId(p.nr))) continue;
    const r = Sh.addTask(next, PRUEFLISTE_VIEW, `${p.nr}. ${p.titel}`, { id: pruefId(p.nr) });
    if (!r) continue;
    next = { ...r.ws, notes: (r.ws.notes ?? []).map((n) => (n.id === pruefId(p.nr) ? { ...n, text: pruefText(p) } : n)) };
    added++;
  }
  return { ws: next, seen: s, added };
}
