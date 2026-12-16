# A353 – Übergabe E-Sources (ES-zen Stufe 1)

Stand: 16.12.2026 ~16:35 · Chat A353 · Nächster Chat: **A354 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A354 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft **F-282**; bei Bedarf das Doc „A352 – ES-zen … Spezifikation“ (PDF: `docs/Arbeitspakete/A352_ES-zen_Spezifikation.pdf`). Zuerst den **Lauf zum zweiten A353-Commit** prüfen (422 erwartet, 421 war grün; `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3`, vorher `add_repo` mit access push): `npm test`, „Präsentation (eigene Kopie)“, **„ES-zen (eigene App)“** und deploy müssen `success` sein. Befunde zur Präsentation (Do 17.12.) gehen vor.

## Was in A353 geschah
1. **Lauf 420 (A352-Commit) war rot** – nicht wegen A352: `v308.test.ts` und `v323.test.ts` rechneten mit der echten Uhr gegen feste Daten vom 06.12.; nach `FOREIGN_KEEP_DAYS` (7 Tage) fielen die Einträge weg. Beide nehmen jetzt einen festen Zeitpunkt. Ganze Testreihe auch mit Uhr +1 und +45 Tage grün. Online blieb der Stand von Lauf 419 (Präsentation unverändert).
2. Spezifikation als PDF in `docs/Arbeitspakete/`.
3. **ES-zen Stufe 1** in `web/es-zen/` (Aufbau: `LIESMICH.md`), gebaut von `web/es-zen.sh`, neuer Schritt im Lauf. Dazu Handbuch Kapitel 15, Beispiel-Source in der Library.
4. Geprüft im Cloud-Arbeitsbereich: 2280 Tests, 31 davon neu für ES-zen; Bau von App, Präsentation, ES-zen; Playwright (Chromium) 390 × 844 dunkel und 1200 × 800 hell: anlegen, eintragen, Einheit wechseln, Schlaf, löschen/zurückholen, Suche, Datei sichern/laden, neu laden, ohne Internet.

5. Nach Enricos Durchsicht (16:40–16:42): Knöpfe „Eigenes Produkt anlegen“ und „Aus der Liste wählen“ statt „+ Kachel“; Alltagsaktivität in fünf Stufen mit Beispielen (PAL-Werte der DGE, `ACTIVITY` in `data.ts`, ohne Sport); Anstrengung mit Sprechprobe erklärt. **Regel (Enrico):** Auswahlen wie „wenig/viel“ sind uneindeutig – immer mit Beispiel (`Choices` in `ui/Sheet.tsx`).

6. 16:43: Grunddaten werden schon beim ersten Öffnen gefragt; im Profil steht „Speichern“ fest unten; Kurznotiz meldet „Gespeichert ✓“.

7. **16:45–16:52 gewünscht und gebaut:**
   - **Foto der Nährwerttabelle (N1 vorgezogen):** tesseract.js 7 fest im Ordner `src/vendor/ocr/` (kein `npm install` nötig), Auswertung `model/label.ts`. Die vier Testfotos im Browser: Knuspermüsli 8/8, Nussbeisser 8/8, Pils 6/8, Maxi King 4/8 (Folie mit Falten) – kein falscher Wert, Fehlendes leer und markiert, ~5 s je Foto. Im Paket ist das Mitgeben der Sprachdaten defekt (nimmt den Inhalt als Namen) → Umweg über `langPath …?f=`.
   - **„Dazu“** für Essen und Trinken (`AddsEdit.tsx`, `Entry.adds`): eigene Menge oder Anteil am Getränk, Vorschläge je Gruppe, eigene Produkte zuerst.
   - **Kachel-Menü** beim langen Drücken/Rechtsklick (`TileMenu.tsx`): Anpassen (Name, Größe der eigenen Tasse/Scheibe), verschieben, entfernen mit Rückgängig.
   - **Design:** Neumorph dunkel (wie Portfolio, Standard) und hell; Avatar (`KennPick`) und Akzentfarben aus E-Sources; vorhandenes E-Sources-Profil wird beim ersten Öffnen übernommen (`model/esources.ts`, nur lesen).

8. **Lauf 421 grün** (17:14, ES-zen online). Danach auf Enricos Wunsch (17:12) **Feedback-Fenster wie in E-Sources** gebaut (zweiter A353-Commit): `model/feedback.ts`, `model/feedbackStore.ts`, `ui/Feedback.tsx`, `ui/fbTools.ts`. Meldungen liegen in `esource.zen.feedback.v1`; am Server auf 2910 schreibt ES-zen sie von selbst nach **`docs/Briefkasten/an-Claude-ES-zen.json`** (`meldungen[]`, Bilder als data-URL) – **dort zu Beginn und zwischendurch nachsehen**. Vom iPhone kommen sie als Text über „An Claude senden“ in den Chat.
9. Befund Enrico 17:19: iPhone-Symbol und Safari haben getrennte Speicher → Hinweis auf der Startseite in Safari; Enrico hat sein Profil am Symbol neu angelegt.

## Entscheidungen von Claude (änderbar)
- **Nährwerte ab Werk ausgeblendet**, keine Summen. Ziele, Bewertungen und Schutzregeln kommen zusammen in Stufe 2 – Zielzahlen ohne Schutzregeln gibt es zu keinem Zeitpunkt.
- **ES-zen wird nicht automatisch in die Library geschrieben:** Das Laden gälte als Änderung; ein Gerät mit altem Stand könnte den neueren im Gist überschreiben. Stattdessen Beispiel-Source.
- Das E-Sources-Profil wird einmal übernommen, nicht laufend abgeglichen.
- Einsprechen speichert nur Text, keinen Ton.

## Offen
1. **Nährwerte des Pools** (`poolValues.json` ist leer). Quelle geprüft: Schweizer Nährwertdatenbank, Version 7.1, kostenlos, auch für Apps, **Quellenvermerk nötig** (https://naehrwertdaten.ch/de/downloads/). Die Excel-Datei ist aus dem Cloud-Arbeitsbereich nicht erreichbar, der Abruf über Enricos Browser wurde von der automatischen Freigabe abgelehnt → Enrico lädt sie und legt sie in `docs/Arbeitspakete/MeinTag/`. Dann zuordnen (über den Namen), Quelle in der App nennen, Test „Werte gehören zu bekannten Namen“ ist da. Neu: Der Bundeslebensmittelschlüssel (BLS 4.0) ist seit 16.12.2025 ebenfalls kostenfrei – das Doc nennt ihn noch lizenzpflichtig; Lizenztext vor Nutzung prüfen.
2. Prüfung durch Enrico auf iPhone (Safari) und Mac – Safari wurde nicht getestet, ebenso das Einsprechen mit echtem Mikrofon.
3. Foto-Erkennung auf dem iPhone prüfen (Kamera, Dauer). Schlechte Fotos (Maxi King) durch Ausschneiden der Tabelle verbessern. Größe der App (540 KB gepackt, weil alle E-Sources-Texte mitkommen) verkleinern.
3b. Stufe 2 (Ziele, ärztliche Werte, Schutzregeln, Ausnahmesituation), danach 3–5 laut F-282. Gerichte per Mehrfachauswahl = N4, Stufe 3.
4. **Gemerkt, nicht sofort bauen (Enrico 16.12. 16:39, Bild „Kacheln zum Start“):** „hier fehlt dann später aber noch eine ganze Menge“ – vor allem beim Sport, aber auch bei allen anderen Bereichen; „vllt. als ausklappbare Ansicht anbieten“. Vorschlag: je Bereich bleiben die häufigsten sichtbar, darunter „Mehr … anzeigen“ klappt Gruppen aus dem Pool auf (Stand der Auswahl als Zahl am Bereich). Dafür den Pool selbst erweitern, zuerst Sport (heute nur 19 Aktivitäten: Ballsport, Kampfsport, Wassersport, Wintersport, Fitnesskurse, Geräte fehlen), auch Befinden (16). Gleicher Aufbau dann in „Kachel hinzufügen“.
5. Aus A352 weiter offen: Befunde zur Präsentation, Verdacht „altes Fenster“ (Lehre 99), F-281 Schritte 4–7.

## Lehren
- **106:** Formulare: Hinweise unter Feldern sofort beim Tippen entfernen, nicht erst beim Verlassen – sonst rutscht der nächste Knopf unter dem Finger weg und der Tipp geht ins Leere.
- **107:** Auf iPhone/iPad hat das Symbol auf dem Home-Bildschirm einen eigenen Speicher.
- **103:** Tests nie mit der echten Uhr gegen feste Daten rechnen lassen – `now` mitgeben. Prüfen: Testreihe mit verschobenem `Date` (setupFiles) laufen lassen.
- **104:** Enricos Dev-Server auf 2910 liefert auch `web/es-zen/` aus (http://localhost:2910/es-zen/), weil `index.html` das Skript mit `./src/…` lädt.
- **105:** Scrollräder in `<dialog>`: Werte erst setzen, wenn das Fenster offen ist (ResizeObserver) – sonst zeigt das Rad 00:00, obwohl der Wert stimmt.
