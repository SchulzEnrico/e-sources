# A363 – Übergabe E-Sources (ES-zen: Bereich „Gewohnheiten“, Schritte 1–3)

Stand: 17.12.2026 · Chat A363 · Nächster Chat: **A364 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A364 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln zu Gewohnheiten) und das Doc https://claude.ai/artifact/5JKw4rF3ZuJoyETSrVtuC8 (PDF `docs/Arbeitspakete/A362_ES-zen_Gewohnheiten_einschaetzen.pdf`, mit `pdftotext -layout` lesbar). Den Lauf zum A363-Commit prüfen. Dann **Schritt 4** bauen. Die Schutzregeln im Doc gelten fest.

## Gebaut
1. **Datenschutz, Einwilligung, Löschen** – `ui/Privacy.tsx` (Menü, Startseite, Einwilligung), `model/habits.ts`, `HabitAsk` und `Wipe` in `ui/Habits.tsx`. Jede Aussage der Erklärung ist am Code geprüft (einzige Netzzugriffe: eigene Seite und GitHub). Name und Link zum Impressum stehen darin.
2. **Kacheln, Zählen, Mischen** – neun Kacheln ab Werk, weitere und eigene unter „Einstellen“. `fromEntry` in `habitRate.ts` holt Alkohol und Koffein aus „Trinken“ über den Namen (Tabellen `VOL`, `KOFF`) oder das Feld „Koffein“ am eigenen Produkt. Die Warnung steht im Fenster vor dem Eintragen (auch bei Bier unter „Trinken“), in der Tagesansicht und im Überblick.
3. **Einordnung, Hinweise, Hilfe** – `rateOf`, `hintsOf`, Karte `HabitCard` im Überblick, Sucht-Hotline und DHS-Verzeichnis unter „Wenn es zu viel wird“.

**Dabei behoben:** Die Workbook-Sicherung im verbundenen Ordner enthielt seit A361 auch Körperwerte und deren Einstellungen, dazu Tagesziele. Jetzt nur Workbooks und Spielregeln. Ältere Dateien in „2 Aus ES-zen“ haben sie noch.

## Selbst entschieden (Enrico kann es ändern)
- In den verbundenen Ordner kommen Gewohnheiten nie, auch nicht mit „Auch Essen, Trinken … sichern“. „Als Datei sichern“ im Menü enthält sie.
- „Nur auf diesem Gerät löschen“ gibt es mit Abgleich nicht; der Weg ist: erst hier den Abgleich beenden. Das steht im Fenster.
- Aus einer Datei kommen Gewohnheiten nur mit, wenn im Profil schon zugestimmt ist (neues Profil aus Datei: deren Einwilligung gilt).
- Unter 19 keine Stufen, wie bei den Körperwerten.

## Geprüft
- 2383 Tests grün, 20 davon neu (`habits.test.ts`, `habitRate.test.ts`), darunter drei Geräte gegen ein nachgebautes GitHub: Löschen überall, ohne Netz, gleichzeitiges Senden während des Umzugs, Gist von Hand gelöscht.
- In Chromium an der gebauten Fassung durchgespielt, dunkel und hell, 320 bis 1200 Punkte.
- **Nicht geprüft:** echtes GitHub (neues Gist anlegen, altes löschen), iPhone/Safari.
- **Wichtig:** Erst alle Geräte auf die neue Fassung bringen, dann dort Gewohnheiten nutzen oder löschen. Eine ältere Fassung findet das umgezogene Gist nicht und legt ein zweites an.

## Schritt 4: Fragebögen – Nutzungsrechte geklärt (17.12.)
- **AUDIT:** darf für nicht-kommerzielle Zwecke ohne Erlaubnis verwendet werden (https://auditscreen.org/about/faqs/; WHO-Heft 2001: frei wiederzugeben und zu übersetzen, nicht zum Verkauf). Wörtlich einbauen, WHO als Quelle nennen. Deutsche Fassung vorher heraussuchen (Bundesärztekammer, Link im Doc) und deren Rechte kurz ansehen.
- **ASSIST:** Die WHO verlangt eine Erlaubnis, auch für nicht-kommerzielle Wiedergabe (Impressum im Handbuch 2010). Also wie im Doc: verlinken und nur die Punkte eintragen lassen. Geprüfte deutsche Fassung weiter unbekannt.
- **Fagerström:** Rechte noch offen. Ohne klare Auskunft genauso verlinken und Punkte eintragen.
- Angebot höchstens alle drei Monate (S8), selbst starten immer. Ergebnis in einem eigenen Feld in `habitSet` oder als eigene Liste mit Zelle je Ergebnis (`merge.ts`, Muster `h/…`); bei `wipe` muss es mit weg, `cleanSet` muss es kennen.
- Danach das freiwillige Ziel „mindestens … alkoholfreie Tage“ (`aims.ts`, Wochenziel); nicht anbieten, wenn der Fragebogen für eine Abhängigkeit spricht.

## Danach
5. Bericht und Excel, ab Werk aus: Kategorie in `CATEGORIES` mit `PRIVATE` (`stats.ts`), dann Satz „Nur hier zu sehen …“ in `HabitCard` und die Texte in Einwilligung, Datenschutz und Handbuch anpassen. Am Knopf „nicht verschlüsselt“ dazuschreiben.
6. Zucker und gesättigte Fette (ab 5 von 7 Tagen mit Essen, ohne Kalorien), danach „Arbeit und Erholung“ (Arbeitszeitgesetz vorher neu prüfen).

Dann weiter wie im Nachtrag von `A356_Uebergabe_E-Sources.md`: Tour und Hilfe · Überblick je Workbook · Dashboard mit Erkenntnissen · Feedback vom iPhone. Wartet auf Enrico: T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ).

## Lehren
- **120:** Ein Gist behält seinen Verlauf. Wirklich löschen heißt: neues Gist, altes weg, und die anderen Geräte müssen den Umzug erkennen.
- **121:** „Ändern schlägt Löschen“ passt nicht zu einer zurückgenommenen Einwilligung. Dafür braucht es eine Löschmarke mit Zeitpunkt, die auch spätere Änderungen an Altem überstimmt.
- **122:** Nimmt eine Ausgabe „alles außer …“, rutscht jedes neue Feld mit hinein (Körperwerte im Ordner). Neue Felder immer gegen `outFile` prüfen.
