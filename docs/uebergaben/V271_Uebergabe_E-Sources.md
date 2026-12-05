# Übergabe V271 → V272 E-Sources

Stand: 05.12.2026 · Chat V271 · Nächster Chat: **V272 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V272 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V271“** und **F-267** (Startklar für die Testphase) und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (30 Docs; Stand 05.12. weiter ohne neue Kommentare).
>
> **Wichtig: Morgen (07.12.2026) beginnt Enricos Weiterbildung und damit seine Testphase.** Ziel: eine gut funktionierende Anwendung, **die sich selbst erklärt und mit der er direkt arbeiten kann**. Schwerpunkt (Enrico 12:25): **Recherche (Sources), Notizen, Dokumente und Docs, Tasks** – Funktion und **Zusammenspiel**, UX/UI wichtig. **Projektmanagement inkl. F-253 Schritt 6 ruht** und läuft in der Testphase nebenbei.
>
> **Zuerst Enricos Rückmeldung** einarbeiten (jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer). **Danach F-267 weiter (Funktion vor Design):**
> 1. **Dokumente/Docs im Zusammenspiel** durchspielen: Dokument anlegen (New › Doc), an Notiz hängen („+ Dokument …“), im Portal zeigen (Rad „Zeigen“ › Dokument) – Fehler sofort beheben.
> 2. **Tasks:** Notiz → Aufgabe (Leiste „Aufgabe“), Alt/⌥+B, Task Desk „Alle Aufgaben“, fällig/wichtig/dringend – sichtbar dort, wo man gerade ist (Regel V271 `PadArea`).
> 3. **Notiz-Editor im schmalen Pad:** Schreibfläche steht unter ~12 Bedienelementen (Zustand, Termine, Wann/Wo, Dokument, Zuständig, Aufwand, Projekt, Quellen, Formate) – Vorschlag: Schreibfläche nach oben, Angaben in eine zuklappbare Zeile „Details“ (in breiten Pads wie bisher). Nach Vorschlag umsetzen.
> 4. **Online-Version** prüfen (GitHub Pages baut nach Push über `.github/workflows/pages.yml`): https://schulzenrico.github.io/e-sources/ – erster Start, Tour, Recherche, Notiz.
> 5. **Start-Prüfliste** (≈ 15 Punkte, nur Recherche/Notizen/Dokumente/Tasks/Sichern/Feedback) für Enrico als Claude Doc an der Seite – Fehler meldet er über **Feedback** (Zahnrad oder Alt/⌥+F).
> Neue Oberflächen in allen 15 Darstellungen messen; neue Funktionen in den Erklär-Katalog (`explain.ts` + `terms.ts`/`terms.en.ts`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie in V270 (Test-Gerüst `$HOME/vt2`: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh` – **nicht nach /tmp schreiben, dort „Permission denied“** –, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`). **Leerer Zustand zum Testen (neu V271):** im eingebauten Browser `http://127.0.0.1:2910/?lang=de` öffnen – eigener Speicher, Enricos Daten unter `localhost` bleiben unberührt; Starttour neu zeigen: `localStorage.removeItem('esource.tour.v2')`. Kontrast-Messer misst nur, wenn der Browser sichtbar ist (`browser.show()`), sonst „geprüft 0“.
>
> Sonst wie V270: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V271:** **1449** grün (**116** `*.test.ts`, neu `v271.test.ts` 5), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V271 geschah

1. **Docs geprüft:** alle 30 ohne neue Kommentare.
2. **Kurswechsel (Enrico 12:21/12:25):** Testphase ab 07.12. – Schwerpunkt Recherche, Notizen, Dokumente/Docs, Tasks; F-253 Schritt 6 nach hinten. Neu im Lastenheft **F-267** „Startklar für die Testphase“.
3. **Erster Start wie ein Fremder** (leerer Zustand unter 127.0.0.1) – Befunde und Lösungen (alle als allgemeine Regeln):
   - Leerer Tab hatte keine Adresszeile („Adresse“ meldete nur „steckt im Überlauf“) → **Adresszeile mitten im leeren Tab** (`PortalPick` `onGo`, `.ppick__addr`; Suchbegriff = Web-Suche).
   - Adresszeile in der aufgeklappten Portal-Leiste war **38 px** breit → feste Breite (`.win__bar.is-ovf-open > .win__address`), sonst mind. 11em.
   - Source speichern: Titel „de.wikipedia.org“ statt Vorschlag → **Vorschläge (Titel, Kategorie) gleich eingesetzt** (`BookmarkEditor`).
   - **Neue Notiz im Source Desk war unsichtbar** (landete im Notes-Pad) → `Pd.PadArea` (`float`/`notes`/`tasks`), `topPadIn`, `inArea`, `padOpenResult(…, area)`; im Source/Project Desk schwebendes Pad; **neue Notiz bekommt die Seite des aktiven Portals als Quelle**; neues Pad **neben** dem Slot statt über der Seite (`padHome0`).
   - Starttour war ein Begriffs-Lexikon (14 Schritte, mit „ab 1600 px“, „seit V227“) → **„Erste Schritte“** (10 Schritte) + neue Tour **`basics` „Bedienung im Detail“** (Zahnrad › Touren). Schritt „Suchen“ wurde nie gezeigt (falsches Ziel) → `.search-tab__tag`. Versionsnummern aus Anwendertexten der Hilfe entfernt. Starttour-Schlüssel `esource.tour.v2` (Enrico sieht sie einmal neu).
4. **Daten absichern:** `backupDue.ts` – ohne Abgleich nach 3 Tagen ungesicherter Änderungen Knopf **„Sichern“** (`.tb-backup`, rotes !) ganz rechts oben → Datei sichern.
5. **Rückmeldung Enrico 12:30/12:33:** Knöpfe der Kopfleiste schlecht als Knöpfe erkennbar → **Glasknopf wie die Räder** für `.tb-distribute, .tb-switchdesk, .tb-sync, .tb-launcher, .tb-gear, .tb-fit, .dpj__x, .dpj__chip` (hell/dunkel; Spezifität `.toolbar×5` schlägt V234-Neumorph); **Chromrahmen aller Glasknöpfe 1 px** (auch Räder). Enrico sah zuerst einen Zwischenstand – nach Neuladen prüfen lassen.
6. Erklär-Katalog `portalAddr`, `backupDue`; Handbuch 1 + 11 + Änderungsverzeichnis; APP_VERSION V271; Live-Projekt V271 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).
7. **Gemessen:** leerer Tab und Kopfleiste in allen 15 Darstellungen ohne Befund.

## Offen für V272

- **F-267 Schritte 1–5** – siehe Startanweisung.
- Notiz über „Neue Notiz zu dieser Seite“ ist sofort gespeichert (kein Entwurf), über „Neue Notiz“ ohne Seite ein Entwurf – vereinheitlichen?
- Bereits offene Notiz in einem Notes-Pad wird im Source Desk weiter dort „gezeigt“ (unsichtbar) – ggf. in ein schwebendes Pad holen.
- Rad „Arbeitsweise“: beim schnellen Mehrfachdrehen per Pfeiltaste blieb der Wert einmal stehen (nicht sicher nachgestellt).
- Aus V270 weiter: F-253 Schritt 6 (ruht), Punkte aus V260/V267, Fragen an Enrico (nur mit seiner Antwort).

## Prüfliste für Enrico (ab 07.12., zuerst diese)

- Seite neu laden: **Starttour „Erste Schritte“** erscheint einmal – passt sie?
- **Kopfleiste:** Glasknöpfe mit schmalem Rahmen (Projekt-Filter, ✥, ⇄, ⧉, ↻, ⚙).
- **Leerer Tab:** Adresse oder Suchbegriff tippen, Enter.
- **Stern** in der Adresszeile: Titel und Kategorie schon ausgefüllt.
- **Source Desk + Alt/⌥+N:** Notiz öffnet neben der Seite, Quelle ist eingetragen.
- **Sichern:** ohne Abgleich erscheint nach 3 Tagen oben rechts der Knopf mit rotem !.
