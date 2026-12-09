# V346 – Übergabe E-Sources

Stand: 09.12.2026 · Chat V346 (V345 ohne Repo-Änderung) · Nächster Chat: **V347 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V347 E-Sources**. **Zuerst das Regelwerk der Weiterbildung lesen** (Ordner `~/Desktop/WB Key Account Manager`, zusätzlich zu `~/Projects` freigegeben): `00_Steuerung/00_LIESMICH_ZUERST.md` (Fassung **R7**, Abschnitte 1, 7, 7a, 7b, 8), offene Einträge „an V“ und „an alle“ in `00_Steuerung/03_Austausch.md`, `01_Basis_Weiterbildung.md`. Dann diese Datei, `V344_…` (Lehren 94–96, Werkzeuge) und `V343_…`/`V340_…` wie dort beschrieben.
>
> **Neue Dauerregeln (Enrico 08./09.12., in jede Übergabe übernehmen):**
> - Nur der Anwendungs-Chat (Vxx) darf `~/Projects` ändern und programmieren.
> - Bei **jeder Übergabe**: `00_Steuerung/04_Status_Anwendung.md` neu schreiben · neue Präsentationsunterlagen nach `07_Praesentationen/M01_CRM_Referat_Kundenfeedback/Unterlagen_aus_Anwendungs-Chat/` kopieren (nur dorthin, sonst nichts im Referat-Ordner) · Austausch auf „an V“ prüfen.
> - Austausch nur **anhängen** (`cat >>`), `[x]`/`→ erledigt V…` nur an Einträgen an V, Datei direkt davor neu lesen. Beschlüsse als `BESCHLUSS … an alle` mit „Zu tun“ je Chat (L, U, V, P).
> - „**Update**“ / `/wb-update` von Enrico = sofort Regelwerk, Austausch, eigene Übergabe, Basis neu lesen, kurz melden „Update gelesen (R…)“ + höchstens 5 Punkte, weiterarbeiten.
> - Vor jeden Begrüßungstext den **Titel des neuen Chats** schreiben.
> - Seit R7 gibt es den **Präsentations-Chat P** (`Pxx WB Präsentation`): Er macht alle Inhalte des Referats (Abgabe-PowerPoint, ausgeblendete Folien, Quellen, Sprechzettel, Anleitung Dozentin, Proben, Leitfaden). **V programmiert `web/praesentation/` nur auf Bestellung von P.**
>
> **Zuerst Baulauf prüfen** (Lehre 71/83): Lauf zum V346-Commit (**388** erwartet) `completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`. V346 ändert nur Doku (Lastenheft F-281, Übergabe) – die App bleibt **V344**.
>
> **HAUPTAUFGABE V347 – F-281 bauen** (Lastenheft F-281, Doc „V346 – Weiterbildungs-Dokumente in E-Sources“ https://claude.ai/artifact/T34tX5SyLfYKXXPyimzePo, W1–W12 beantwortet, PDF `docs/Arbeitspakete/F-281_V346_Weiterbildungs-Dokumente.pdf`). Reihenfolge (Funktion vor Design):
> 1. Ordner verbinden **nur lesen** (Technik aus `workspace/mailbox.ts`: `showDirectoryPicker` mit `mode: 'read'`, eigene `id`, Handle in IndexedDB, Neu-Freigabe per Klick). Reine Funktionen testbar machen: Baum aus Einträgen, Sortierung Neuestes zuerst, `_alt_`/`_alt/` immer raus, Paar Dunkel/Hell über gleichen Namen in `Druckversionen hell/`, „neu seit letztem Öffnen“.
> 2. Tab-Art **„Ordner“** im Rad „Zeigen“ (Seite · Sheets · Projekt · Dokument · **Ordner**): ganzer Ordner als aufklappbarer Baum (Handouts, Lernmaterial, Prüfung oben), PDFs im Tab (Blob-URL), andere Dateien herunterladen, Rad „Fassung“ Dunkel · Hell, Knopf „Drucken“ (⌘+P → helle Fassung). Tastatur vollständig, Meldungen am Ort ≤ 2 s.
> 3. **In den Sources**: Library-Kategorie „Weiterbildung KAM“ (Rad „Sources · Notizen · Dateien“ bzw. Einträge in der Library), Suche.
> 4. **Notizen** aus einer solchen Datei → immer Notizblock „Key Account Manager“ (vorhanden in Enricos Daten; fehlt er, anlegen), Datei als Quelle verknüpft.
> 5. Knopf **„Weiterbildung einrichten“** (Lehre 91 – Enrico drückt ihn selbst): Source Desk mit 3 Fenstern – links Slot mit Ordner-Tab, rechts 2 Slots, schwebendes Pad mit Notizblock „Key Account Manager“; Rückgängig am Ort.
> 6. iPad/Safari: statt Ordner „Datei wählen …“ (einzelne PDF aus iCloud Drive).
> **Wichtig (Enrico 05:53, muss um 6:50 mit dem Rechner los):** Halbfertiges bleibt **lokal, kein cpo** – online kommt F-281 erst nach grüner Abnahme, damit die Online-Fassung während der Weiterbildung stabil bleibt. Bis 6:50 realistisch Schritt 1–2, Rest abends.
> 7. **Abnahme vor der Freigabe (Enrico 09.12. 05:50 – „während der WB möchte ich nicht, dass wir etwas am Code ändern müssen“):** Anlegen von Notizen aus einer Datei **online** Taste für Taste prüfen – Notiz landet im Notizblock „Key Account Manager“ mit Datei als Quelle; Buchstaben, Enter auf leerer Zeile, mehrfach Enter, Pfeile (Text vollständig, Schreibmarke sichtbar, Lehren 93–96); zwei Tabs (0 Speichervorgänge im Leerlauf); Speichern/Verwerfen/Neuladen/Gist-Abgleich; fehlender Notizblock nur einmal angelegt. Checkliste im Doc V346 unter der Fragentabelle. Erst danach Freigabe an Enrico.
> Nach dem Bau: Prüfpunkte, APP_VERSION, Tests, Handbuch (Kap. 3 Sources + Änderungsverzeichnis), Lastenheft „Gebaut V347“, Live-Projekt (`tools/live_project.py`, neue F-Nummer → `gpm.test.ts` Z. 761 anpassen), Austausch-Eintrag 04:40 (L04 an V) erst dann `[x]`.
>
> **Auch offen:** Datum **18.12. → 17.12.** in Code-Kommentaren, Live-Projekt (F-279/F-280 `day`), Lastenheft F-279/F-280 und `web/praesentation/LIESMICH.md` (Folie 1, Deck-Titel, Leitfaden, P-01 sind schon umgestellt). Prüfpunkt 224 („Termine entfernen“) bei Enrico offen – Briefkasten 08.12. 11:45 UTC zeigte noch Plan aktiv. F-278 Bauplan 5 (Punkt 217, zwei Geräte) nur mit Enrico.
>
> **Werkzeuge:** wie V344 (Test-Gerüst, `tp.js`, 186 Testdateien: `head -93` / `tail -n +94`), `v344.test.ts` prüft Länge 226 und „V344“ → bei neuen Punkten auf „≥“. `device_bash` darf nichts löschen.

## Was in V345/V346 geschah

1. **V345** (keine Repo-Änderung): Lauf 387 grün, Prüfpunkt 226 online bestätigt (nach Enter ≥ 12 px, Tippen ≥ 13 px, Pfeile ≥ 12 px). Lehre: Der Notiz-Editor meldet bei Enter nur `beforeinput`.
2. **V346 Präsentation:** Termin ist **Do 17.12.** (nicht 18.12.). Folie 1 und Deck-Titel („Kundenfeedback im CRM – Präsentation 17.12.“), Leitfaden (Titel, Plan B fremder Rechner im Browser mit Folien-PDF vom USB-Stick, Proben Mo 14.–Mi 16.12., letzter Stand So 13.12., Mi vormittags Klausur, Netz im Raum vorhanden) und P-01 (Termin, zwei Wege, Zeitplan-Grafik) umgestellt; PDFs `Leitfaden_Praesentation_17-12.pdf`, `P-01_…pdf` in `docs/Arbeitspakete/`. Uhrzeit erfährt Enrico vorher nicht.
3. **Weiterbildungsordner:** 15 Dateien nach `Unterlagen_aus_Anwendungs-Chat/` kopiert (Leitfaden 17-12, P-01, 12 Ersatzfotos, `Praesentationsfassung_LIESMICH.md`; alter Leitfaden → `…18-12_alt_2026-12-08.pdf`), `04_Status_Anwendung.md` neu, Austausch-Einträge an V erledigt bzw. an P übergeben (R7). Reserve-pptx `…Präsentation 18.12.pptx` ist alter Stand (P kümmert sich).
4. **F-281 entschieden** (Doc V346, Kommentare 05:34–05:49) und ins Lastenheft eingetragen.

## Prüfliste für Enrico

**226** Punkte (unverändert). Offen bei dir: **224** („Termine entfernen“).
