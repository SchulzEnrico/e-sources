# A413 – Übergabe E-Sources (ES-zen: Training sortieren, „Wert speichern“, Gewicht, Hilfsmittel, Beschreibung; Workbooks am Ende; Kurzbefehl „ES-zen-Werte“; A412 online geprüft)

Stand: 20.12.2026, mittags · Chat A413 · Nächster Chat: **A414 E-Sources** · ein Commit (nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A414 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A413: `DragSort.tsx`, „Wert speichern“, Gewicht/Band, Beschreibung, Seiten-Rad, Kurzbefehl-Name, Esc) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2985 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A413 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A413 neu angelegt).

## Auftrag A414
1. **A413 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A414“, danach löschen, eigene Produkte wegräumen, Darstellung „Dunkel“, auch 390 px und Tastatur). Plan mit 3–4 Übungen in zwei Gruppen anlegen, eine mit Sätzen:
   - **Plan ändern:** Griff ziehen (Maus) und Griff + Pfeil hoch/runter (Fokus bleibt am Griff), Linie zeigt die Zielstelle; „i“ öffnet die Beschreibung, Link darin klickbar; „Änderungen übernehmen“ speichert; kein Haken „Mit Gewicht“ mehr.
   - **Training heute:** Gewicht-Rad bei jeder Übung (nicht bei „erledigt“), „Wert speichern“ neben den Rädern → Übung zu mit Wert, Fokus auf nächste offene Übung, „Ändern“ öffnet; ohne Wert „Erst einen Wert einstellen.“ (2 s am Ort); Band-Feld mit „Zuletzt benutzt“; Griff im Training → darunter „Reihenfolge der Übungen“ mit „Änderungen übernehmen“; nach „Fertig“ steht die Reihenfolge des Trainings in der Tabelle.
   - **Nur Gespeichertes zählt:** Rad drehen ohne „Wert speichern“ → vor „Fertig“ „Gedreht, aber nicht gespeichert – zählt nicht: …“, nach „Fertig“ fehlt die Übung; Tag in der Tabelle antippen → Training zugeklappt, „Ändern“ › „Nicht gemacht“ nimmt eine Übung heraus.
   - **Plan umbenennen:** Plan mit Training umbenennen → Tagesansicht und Überblick zeigen den neuen Namen.
   - **Seiten-Rad:** Eintragen · Training · Überblick · Workbooks; bei Workbooks Zeitraum-Rad „Tag“, Drehen auf Woche → Überblick, zurück auf Tag → Workbooks; kein Springen.
   - **Suche:** Esc im Suchfeld schließt; Treffer unter „Was mir guttut“ liegt oben (Eintrag über der Liste).
   - 390 px: Kopf einer Übung (Griff, Name, i, Pfeile in „Plan ändern“) ohne Überstand.
2. Wenn Enrico „Werte aus Health“ getestet hat (Kurzbefehl heißt jetzt „ES-zen-Werte“): Rückmeldung bearbeiten.
3. Doc A409b W1–W8 und Doc A412 V1–V8 sind nach Vorschlag gebaut – widerspricht Enrico bei einer Nummer, anpassen.
4. Am Ende: Übergabe A414, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A413
- **Online-Lauf zu `561e72c` (A412) grün:** build und deploy „success“, Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ und Briefkasten leer.
- **A412 online (Prüfprofil „Prüfung A413“, danach gelöscht – 0 Profile, 0 eigene Produkte, `dark`):** Startseite › „Ich nutze ES-zen schon …“ zeigt „Schon ein Gerät verbunden?“ mit „QR-Code scannen“ und „Verbindungs-Link einfügen“ ✓; Gast-Adresse → „Das ist der QR-Code für Gäste …“ ✓; Unsinn → „Das ist kein Code zum Verbinden von ES-zen.“ ✓. Gast: 5/15/30 Minuten, 1 Stunde, 4 Stunden, Arbeitstag (10 Stunden) ✓. Menü › Sichern mit Warnsatz zum Home-Bildschirm ✓, Hilfe „ES-zen vom Home-Bildschirm entfernen und neu hinzufügen“ ✓. Alt+S mit Fokus im Feld ✓; „Stress“ → eigener Eintrag unter „Was mir guttut“ ✓, Zurück → Suche mit Wort ✓. Kasten nach „angespannt“ ohne Aufzählungspunkt ✓, „Ausblenden“ → Fokus in der Tagesliste ✓, „Nicht mehr zeigen“ → „Wieder einschalten: Überblick › „Hinweise einstellen“.“ ✓. 390 px Seite, Menü, Abgleich ohne Überstand ✓.

## Behoben in A413 (beim Prüfen gefunden)
- **Esc im Suchfeld schloss das Fenster gar nicht** (A412 hatte `preventDefault` gesetzt, das auch das Schließen des `<dialog>` verhindert) → schließt jetzt selbst (`props.onClose()`).
- **Treffer aus der Suche lag unter der Liste „Was mir guttut“** (inneres Fenster öffnete im selben Durchgang zuerst) → `GoodSheet` öffnet `start` erst in `useEffect`.
- Hilfe-Suche las „7 $Treffer“ vor → „7 Treffer“.

## Gebaut in A413 (Enrico 20.12. 12:11 beim Training, 12:27 Kurzbefehl)
- **Sortieren am Griff** (`ui/DragSort.tsx`: `useDragSort`, `Grip` – Pointer-Ereignisse für Maus, Finger, Stift, Autoscroll am Rand, Linie an der Zielstelle; Pfeil hoch/runter am Griff): in „Plan ändern“ (statt HTML-`draggable`, Pfeil-Knöpfe bleiben) und in „Training heute“. Im Training eigener Stand `local` (auch in `running`), in den Plan über `ApplyChanges` „Reihenfolge der Übungen“ (`T.takeOrder`, `T.orderKey`).
- **Nur Gespeichertes zählt** (Enrico 12:34, Foto: Pull-ups am 20.12. mit Werten, obwohl nicht gemacht – das Mausrad dreht beim Scrollen die Räder mit, und bisher zählte jedes bewegte Rad): Räder sind Entwurf (`vals`), es zählt nur `saved` (`take`, „Erledigt“); „Nicht gemacht“ (`drop`); vor „Fertig“ steht, was gedreht, aber nicht gespeichert ist (`unsaved`). **Training korrigieren:** Tag oben in der Tabelle der Seite „Training“ öffnet es (`PlanGrid onSession`).
- **„Wert speichern“** neben den Rädern: nimmt den angezeigten Wert (`shownV`), Gewicht und Band, klappt zu (`shut`), Fokus zur nächsten offenen Übung; „Ändern“ öffnet; „Erledigt“ klappt ebenfalls zu; ein gespeichertes Training öffnet zugeklappt. Gespeichert wird weiter mit „Fertig“.
- **Rad „Gewicht kg“** bei jeder Übung (außer „erledigt“), startet beim letzten Gewicht; Haken „Mit Gewicht“ im Plan entfällt.
- **„Band oder Hilfsmittel“** im Training (Freitext, `Vals.band`) mit „Zuletzt benutzt“ (`T.bandsOf`: diese Übung zuerst, dann andere Trainings, dann Pläne).
- **Übungsbeschreibung hinter „i“** (`InfoButton`, `HowText`, `ExInfo`): bis 2000 Zeichen (`HOW_MAX`), Links über `T.howParts` anklickbar; im Training speichert „Änderungen übernehmen“ direkt im Plan, in „Plan ändern“ über den Entwurf. Feld „Kurze Anleitung oder Link“ in den Feldern entfällt.
- **Plan umbenennen** (Enrico 12:31): `T.putPlanNamed` übernimmt den neuen Namen in alle Trainings dieses Plans (nur `planName`); Meldung „Plan geändert ✓ – neuer Name auch in n Trainings“; Feld heißt „Name des Plans (gilt auch für alle eingetragenen Trainings)“.
- **Seiten-Rad:** Workbooks ans Ende (`MAINS`, `PAGES` folgt), Zeitraum-Rad auch bei Workbooks (`ONDAY`).
- **Kurzbefehl** (Enrico 12:27, Foto „Der Kurzbefehl „ES-zen Werte“ konnte nicht gefunden werden“): `SHORTCUT_NAME = 'ES-zen-Werte'` wie die Datei; sichtbare Texte, Hilfe und Handbuch angepasst; `SHORT_HEAD` bleibt.
- Hilfe: `td-take`, `td-shut`, `td-kg`, `td-band`, `td-info`, `td-grip`, Texte zu Plan ändern/Training heute/Seiten-Rad. Tests `a413.test.ts` (21); `a388`/`a395`/`a396`/`a400`/`a410`/`a412` an die neuen Stellen angepasst. Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, `live_project.py A413 2026-12-20`. **Ganzer Lauf 2985 grün** (1404 + 823 + 758), Typprüfung sauber, Probebau gelungen.

## Für Enrico
ES-zen neu laden. **Kurzbefehl:** Heißt er bei dir „ES-zen-Werte“ (mit Bindestrich), passt er jetzt – nicht umbenennen. Hast du ihn zwischendurch in „ES-zen Werte“ umbenannt, wieder zurück auf „ES-zen-Werte“. **Training:** am Griff (vier Pfeile) ziehen zum Sortieren; „Wert speichern“ neben den Rädern klappt die Übung zu; Gewicht hat ein eigenes Rad; Band oder Hilfsmittel als Feld; „i“ für die Beschreibung. Und: ES-zen am Mac in Chrome als App installieren.

## Prüfliste A413 für Enrico (wenn er Zeit hat)
1. „Werte aus Health“ am iPhone → Kurzbefehl startet, neue Herzfrequenz und Blutsauerstoff erscheinen zum Prüfen?
2. Training am iPhone: Übung am Griff mit dem Finger verschieben – klappt es, scrollt die Seite nicht stattdessen?
3. „Wert speichern“ → Übung zu, nächste Übung oben? „Ändern“ öffnet wieder?
4. Gewicht-Rad und Band-Feld verständlich? „i“ mit Beschreibung und Link?
5. Seiten-Rad: Workbooks am Ende, kein Springen mehr?
6. Training vom 20.12. korrigieren: Seite „Training“ › Tabelle › Tag „20.12.“ antippen › Pull-ups „Ändern“ › „Nicht gemacht“ › „Fertig“.
7. Plan umbenennen (Plan ändern › Name des Plans › Änderungen übernehmen) → neuer Name auch bei alten Trainings?

## Offen
- Eigene Produkte geräteweit statt je Profil (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A413, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.
- Idee: ein angefangenes Training übersteht keinen Neustart der App (liegt nur im Arbeitsspeicher). Falls Enrico das stört: „Wert speichern“ zusätzlich zwischenspeichern.
- Prüfen, ob das Mausrad die Räder beim bloßen Scrollen der Seite überhaupt drehen soll (jetzt harmlos, weil nur Gespeichertes zählt, aber störend).

## Lehren
- **250:** `preventDefault` auf Esc in einem `<dialog>` verhindert auch das Schließen – wer Esc abfängt, schließt selbst. Online immer mit echtem Tastendruck im Feld prüfen.
- **251:** Ein Fenster, das beim ersten Zeigen gleich ein inneres Fenster öffnet, setzt das innere erst nach dem eigenen `showModal` (in `useEffect`) – sonst liegt das innere darunter.
- **252:** Das iPhone benennt einen Kurzbefehl nach seiner Datei. Name in der App und Dateiname müssen gleich sein (`ES-zen-Werte`).
- **254:** Ein Rad, das sich bewegt, ist kein Eintrag – am Mac dreht das Mausrad beim Scrollen der Seite alle Räder mit, über die der Zeiger fährt. Gezählt wird nur, was ausdrücklich gespeichert wurde.
- **253:** HTML-`draggable` taugt nicht fürs Sortieren auf dem iPhone und stört in Eingabefeldern – Griff mit Pointer-Ereignissen und `touch-action: none`, dazu Pfeiltasten.
