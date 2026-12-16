# A354 – Übergabe E-Sources (letzter Bildersatz für die Präsentation)

Stand: 16.12.2026 ~17:45 · Chat A354 · Nächster Chat: **A355 E-Sources** (A354 kann nach dem cpo auch selbst weitermachen)

## Startanweisung für den neuen Chat
> Das ist Chat **A355 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md`, `A353_Uebergabe_E-Sources.md` (Abschnitte „Offen“ und „Lehren“) und Lastenheft **F-282**. Zuerst den **Lauf zum A354-Commit** prüfen (423 erwartet, 422 war grün; `gh api repos/SchulzEnrico/e-sources/actions/runs?per_page=3`, vorher `add_repo`): `npm test`, „Präsentation (eigene Kopie)“, „ES-zen (eigene App)“ und deploy müssen `success` sein. Danach online prüfen: https://schulzenrico.github.io/e-sources/praesentation/ – Folie 8 mit Kästen links und Matrix rechts, Folie 10 „Frau K. gibt eine 3.“. Befunde zur Präsentation (Do 17.12.) gehen vor.

## Was in A354 geschah
1. **Lauf 422 (zweiter A353-Commit) grün**, alle Schritte einzeln geprüft – ES-zen mit Feedback-Fenster ist online.
2. **Bestellung P05 16.12. 17:20 (NACHTRAG 2) umgesetzt:** alle 53 Schrittbilder neu eingelesen, Prüfsummen gleich mit dem Ordner von P; `Folie_05_5`, `Folie_08_5`, `Folie_09_5` gelöscht.
3. **Wortlaut der Soll-Anzeige** (P05 13.12. 10:25, war noch offen): „→ Extra-Satz“ · „im Plan“ · „→ Extra-Satz weglassen“.
4. **Folge davon behoben:** Mit dem längeren Text ragte „Neu starten“ bei 1024 px um 31 px und bei 900 px um 46 px links aus der Leiste. Kurzform („Soll 11–13 · jetzt 9 → Extra-Satz“) jetzt unter 1120 px statt 960 px, unter 960 px engere Knöpfe.
5. Test `v351folien.test.ts` auf den neuen Bildersatz gestellt, Handbuch und `web/praesentation/LIESMICH.md` nachgeführt.

## Geprüft (Cloud-Arbeitsbereich, gebaute Präsentation, Chromium)
- 2280 Tests grün, Bau der Präsentation mit genau 53 Bildern.
- Alle 47 Schritte mit Pfeil rechts durchgeblättert: nach `Folie_05_4` → Live, zurück auf Folie 6; nach `Folie_09_4` → Live, zurück auf Folie 10; Ende Folie 12.
- Ein gemerkter alter Stand (Folie 5, Schritt 6) landet auf dem letzten vorhandenen Schritt.
- Leiste bei 13 Breiten von 860 bis 1920 px mit dem längsten Text: nichts ragt hinaus.
- Nicht geprüft: Safari, Rechner der Dozentin, online (erst nach cpo).

## Wichtig für den Vortrag
- Die Live-Ansicht richtet sich nach der **Sprache des Browsers**: Steht er auf Englisch, erscheint sie englisch. Abhilfe ohne Änderung: Adresse mit **`?lang=de`** öffnen (geprüft, bleibt auch beim Neuladen deutsch). Nichts am Code geändert, weil „Sonst nichts ändern“ galt.

## Offen
1. **Enricos Meldungen zu ES-zen:** `docs/Briefkasten/an-Claude-ES-zen.json` gab es am 16.12. 17:40 noch nicht (keine Meldung vom Mac angekommen). Vom iPhone fügt Enrico sie im Chat ein.
2. Danach in dieser Reihenfolge: Nährwerte für den Pool → mehr Kacheln mit ausklappbarer Ansicht (zuerst Sport) → Stufe 2 mit Zielen und Schutzregeln. Einzelheiten: A353-Übergabe, „Offen“ 1–4.
3. **Pfade im Weiterbildungsordner (Austausch L13 14.12. 15:30, 15:40, 16:00):** E-Sources auf `04_Lernmaterial/M01_CRM/4 Handouts`, `5 Prüfungsfragen`, Unterordner `Ukrainisch/` und die neuen Namen in `02_Quellen/M01_CRM/` umstellen – in A354 nicht geprüft und nicht angefasst.
4. `web/praesentation/folien_holen.sh` kopiert nur: Fallen Bilder weg, müssen sie vorher gelöscht werden.
5. Weiter aus A352/A353: Verdacht „altes Fenster“ (Lehre 99), F-281 Schritte 4–7, Prüfung von ES-zen auf iPhone/Safari.

## Lehren
- **108:** Wird ein Text in einer festen Leiste länger, immer bei allen Breiten nachmessen (linkester Knopf ≥ 0) – die Leiste ist rechtsbündig, der Überlauf verschwindet links unbemerkt.
- **109:** Beim Prüfen im Browser die Sprache mitgeben (`locale: 'de-DE'`), sonst läuft die Prüfung englisch.
