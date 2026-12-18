# A372 – Übergabe E-Sources (ES-zen: andere Wörter in der Suche, App verkleinert, Bericht mit Auswahl)

Stand: 18.12.2026 · Chat A372 · Nächster Chat: **A373 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A373 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A372-Commit prüfen (447 erwartet; 446 zu A371 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Dann die **Ringe zum Soll** bauen – entschieden im Doc „A372 – Farben zeigen, ob ich im Soll liege“ (https://claude.ai/artifact/EJyBk9eERX3Vbp3GuEVufJ, F1–F10, alle beantwortet). Die offiziellen Werte vor dem Einbau per Websuche prüfen und mit Quelle hinterlegen (DGE Trinken, WHO Bewegung, EFSA Koffein, DGE Alkohol wie in `habitRate.ts`, ArbZG wie in `work.ts`). Das Dashboard mit Erkenntnissen erst, wenn T1–T9 da sind. Danach: PIN für Workbooks (W7), Gast-Modus. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf 446 (A371) grün. „2 Aus ES-zen“ am 18.12. um 07:45 leer (kein Unterordner „Feedback“), also kein Feedback. T1–T9 im Doc weiter unbeantwortet, ohne Kommentare.

## Gebaut
1. **Andere Wörter für dasselbe in der Suche** (`model/alias.ts`, aus A370 beim Testen aufgefallen): rund 70 feste Paare für Sorten, Gegend und Schreibweise. „Rotwein“, „Weißwein“ → Wein, „Prosecco“ → Sekt, „Pils“ → Bier, „Möhre“ → Karotte, „Semmel“ → Brötchen, „Topfen“ → Quark, „Erdäpfel“ → Kartoffeln, „Tzatziki“ → Zaziki, „Fahrrad“ → Radfahren, „Fitnessstudio“ → Krafttraining … Dazu: Akzente egal („creme fraiche“), „Sauce“ = „Soße“.
   - Unter dem Treffer steht „gefunden über „Rotwein““, damit kein Treffer rätselhaft wirkt.
   - Gilt überall, wo `searchPool` sucht: „Aus der Liste wählen“, „Anderes suchen“ unter „Dazu“, Zutaten im Gericht, eigene Produkte.
   - Ein anderes Wort zählt ab 4 Buchstaben. Ist das Getippte selbst schon ein Wort aus einem Namen im Pool („Bohnen“, „Apfel“, „schwarz“), zählt nur genaue Gleichheit – sonst fände „Bohnen“ den Kaffee über „Bohnenkaffee“. Ziele mit „=“ nur als ganzes Wort („Wein“ findet keine Weintrauben).
   - Reihenfolge: Wortanfang, im Namen, über ein anderes Wort (Name beginnt damit zuerst: Brötchen vor Belegtes Brötchen), über die Gruppe.
2. **App verkleinert:** 732 KB statt 2.130 KB, gepackt 248 KB statt 719 KB. Ursache: `terms.ts` legt am Ende die englische Fassung über alle Texte (`import * as SELF`), dadurch kamen alle Texte von E-Sources samt Englisch mit. Für ES-zen (nur deutsch) lässt `germanOnly()` in `es-zen/vite.config.ts` diesen Block weg; `moduleSideEffects` lässt ungenutzte Teile aus `web/src` ganz weg (sonst zog `deviceLabel` aus `transfer.ts` den Speicher von E-Sources mit). **E-Sources selbst ist unverändert.** Ändert sich der englische Block in `terms.ts`, bricht das Bauen von ES-zen mit Hinweis ab.
3. **Bericht mit Auswahl** (Enrico 07:54: „in dem Bericht … steht nichts über die Gewohnheiten, oder auch Medikamente … Bereiche dennoch mit aufgeführt … vorher aus/abwählen“): Neues Fenster **„Was soll in den Bericht?“** (`ui/ReportSheet.tsx`) vor „Bericht als PDF“, „Diesen Tag als PDF“ und „Beim Arzttermin zeigen“. Bereiche als Knöpfe, Medikamente und Gewohnheiten einzeln (alle Stoffe, auch ohne Eintrag), Körperwerte wie bisher. **Gewählte Bereiche stehen immer im Bericht**, ohne Eintrag mit „In diesem Zeitraum nichts eingetragen“ bzw. „An diesem Tag …“; bei Gewohnheiten zusätzlich „Medikamente ohne Eintrag: …“ und „Ohne Eintrag: …“. Ohne Einwilligung: „In ES-zen nicht eingerichtet“. Gewohnheiten bleiben ab Werk aus (Doc A362). Der Überblick selbst zeigt weiter keine leeren Karten. Ursache bei Enrico: Gewohnheiten waren nicht angetippt, die Auswahl stand nur unten im Überblick.
4. **Doc „A372 – Farben zeigen, ob ich im Soll liege“** (Enrico 07:56 und 07:58: Farben fürs Soll, auch darüber, abschaltbar, Kreis, der sich schließt): https://claude.ai/artifact/EJyBk9eERX3Vbp3GuEVufJ, PDF in `docs/Arbeitspakete/`. **Entschieden 08:03** („Mach das nach deinen Vorschlägen. Standart ist immer eine offizielle Quelle. Änderungen durch ärztlichen Ratschlag müssen immer möglich sein“): F1–F9 wie Vorschlag, dazu F10 „Ärztlich festgelegt“ bei jedem Soll und jeder Grenze (frei eintippen, auch außerhalb der Rasten, Mindest- oder Höchstwert, geht immer vor, Zurücksetzen auf den offiziellen Standard). Standard nur aus offizieller Quelle; Mahlzeiten, Ruhe, Workbooks ohne Standard. Bau in A373 (in A372 kein Platz mehr im Chat).
5. Hilfe (Suchen, neues Fenster „Bericht wählen“ mit zwei Themen, Texte zu PDF und Arzttermin), Handbuch, LIESMICH (neue Dateien, drei Regeln), Lastenheft.

## Selbst entschieden (Enrico kann es ändern)
- Nur feste Paare, nichts wird geraten oder aus Wortteilen abgeleitet.
- „Semmel“ findet alle Brötchen (auch Fisch- und Franzbrötchen), „Pils“ auch das alkoholfreie Bier.
- Getippt „Rotwein Bier“ findet Wein, weil „Bier“ wie bisher über die Gruppe „Bier und Wein“ passt.

## Geprüft
- **2474 Tests grün** (220 Dateien), 9 neu in `alias.test.ts`, 5 neu in `report372.test.ts` (leere Bereiche nur im Bericht, Gewohnheiten ab Werk aus, ohne Einwilligung „nicht eingerichtet“, Medikamente ohne Eintrag, abgewählt fehlt) (darunter: jedes Ziel steht im Pool, „rot“, „Bohnen“, „Apfel“, „schwarz“ treffen nichts Falsches). `tsc` sauber.
- Gebaute Fassung in Chrome (390 px): Start ohne Fehler, Profil angelegt; Suche Rotwein/Prosecco/Pils/Weißwein/Semmel/Möhre mit „gefunden über …“; Synchronisieren, Feedback, Profil, Ordner verbinden, Als Datei sichern (Download), Hell, Gewohnheiten, Überblick öffnen ohne Fehler in der Konsole. Danach Bericht: Fenster öffnet sich vor dem PDF, Gewohnheiten angetippt, PDF enthält alle Bereiche mit „nichts eingetragen“ und „nicht eingerichtet“; Esc gibt den Fokus an den Knopf zurück; „Beim Arzttermin zeigen“ › „Jetzt zeigen“ mit leeren Karten.
- **Nicht geprüft** (weiter offen): echte Antwort von Open Food Facts (CORS), echtes iPhone/Safari, echtes GitHub mit Enricos Konto, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der AUDIT-PDFs.

## Einmal nötig (Enrico)
- Nach dem Hochladen auf dem iPhone „Jetzt laden“. Dann Eintragen › Trinken › „Aus der Liste wählen“ › „Rotwein“ tippen. Und Überblick › „Bericht als PDF“: im Fenster Gewohnheiten und die Medikamente antippen, erstellen. Und wie in A371: Strichcode der Pils-Dose, eine fremde Packung mit „Bei Open Food Facts nachsehen“ (kommt „hat gerade nicht geantwortet“ trotz Internet → CORS, bitte als Feedback).
- Weiter von A370: am Mac in Chrome ES-zen › Menü › „Mit einem Ordner auf diesem Rechner“ › „ES-zen Austausch“.

## Danach
Dashboard mit Erkenntnissen und „An Tagen mit …“ (S10) warten auf T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ). Als Nächstes: Ringe zum Soll (entschieden). Danach: PIN für Workbooks (W7), Gast-Modus (Stufe 5), Live-Kamera für den Strichcode, weitere andere Wörter, wenn Enrico etwas nicht findet (einfach als Feedback melden).

## Lehren
- **138:** Andere Wörter brauchen eine Sperre gegen Teilwörter: Wer „Bohnen“ tippt, meint Bohnen, nicht „Bohnenkaffee“. Ein Test prüft jedes Wort des Pools gegen die Liste.
- **139:** Wer aus einem großen Programm nur Bausteine holt, prüft die gebaute Größe. Ein `import * as` mit Überlagerung hält beim Bauen alles fest. Nach dem Verkleinern die gebaute App einmal ganz durchklicken: Tests merken nicht, wenn ein weggelassener Seiteneffekt fehlt.
- Testen wie in A371: Linux-Kopie ohne `node_modules` (`rsync … --exclude node_modules`, dann `npm ci`). Die gebaute App lässt sich als Zip in `web/dist/` (gitignore) in den Arbeitsbereich holen und dort in Chrome prüfen.
