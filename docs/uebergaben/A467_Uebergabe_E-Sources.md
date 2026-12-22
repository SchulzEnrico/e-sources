# A467 – Übergabe E-Sources („Untersuchen“ als eigener Slot, Lineal folgt dem Raster)

Stand: 22.12.2026 · Chat A467 · Nächster Chat: **A468 E-Sources** · ein Commit nach Enricos „cpo“ (nur E-Sources, Portfolio unverändert)

## Startanweisung für den neuen Chat
> Das ist Chat **A468 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` („Ort von ‚Untersuchen‘ (E-Sources, A467)“ und Lehren 383–385) und Lastenheft F-200 („Gebaut A467“). **Online-Lauf zum letzten Commit prüfen (3435 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A467 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A468
1. **Rückmeldungen von Enrico zuerst.** Erweiterung: Er wurde in A467 gefragt, ob in `chrome://extensions` 1.0.0 oder 1.1.0 steht; die Antwort steht noch aus. Immer nur den nächsten Schritt nennen und fragen, was er sieht (auf den Pfeil zum Neuladen, dann E-Sources neu laden, dann svgviewer.dev › „Element wählen“ und „Download SVG“).
2. **A467 online prüfen** (`?test=slot`, frisch laden, Lehre 357): „Untersuchen“ daneben, im Portal, schwebend; zwei Portale mit Reitern; Rahmen springt mit; Vollbild; Raster mit Lineal.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A468, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A467
- **Online-Lauf zu `97adb42` (A466):** build „success“ 12:33:07 UTC, deploy „success“ 12:33:31 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A466 online** (`?test=slot`, 1920 px, frisch geladen): Portfolio mit Angaben im Baum, „Gewählt: …“, Stile und Quelltext farbig, Markierung nach jedem Wechsel der Ansicht am gewählten Element; „Erneut versuchen“ an einer Wikipedia-Seite meldet „Keine Antwort.“ und behält den Fokus. Library im Demo-Bestand: Hover eckig (Radius 0) über die ganze Zeile (320 px), Namen links. Kein Befund.
- **A467** im Container in Chromium (2560 und 1440 px): alle drei Orte, zwei Portale mit Reitern, Main Stage, Vollbild, verdecktes Portal, Schließen auf allen Wegen, Ziehen und Pfeiltasten am Fenster, Fokus nach jedem Schritt; „Element wählen“ über den Slot hinweg an einer eigenen und, mit Erweiterung 1.1.0, an einer fremden Testseite.
- **Nicht geprüft:** A467 online, Safari, iPhone, iPad, englische Oberfläche, Zusatzfenster mit „Untersuchen“ daneben, „Weiterbildung KAM“ mit verbundenem Ordner.

## Gebaut in A467
- **„Untersuchen“ als eigener Slot** (Doc A466, alle sieben Punkte). `inspectPlace.ts` (Reiter, Abgleich, Lage des Fensters), `inspectSource.ts` (Rahmen und Adresse des untersuchten Portals), `InspectHost.tsx` (dieselbe Ansicht an jedem Ort, Rad „Ort“, Hinweise), `InspectFloat.tsx`.
  - Von mir festgelegt: Die Wahl gilt für alle untersuchten Portale des Desks. Steht der Slot gerade nicht im Bild (Vollbild), steht „Untersuchen“ im Portal. Liegt am Slot ein anderer Reiter vorn, holt „Untersuchen“ in der Leiste zuerst den richtigen nach vorn. Von Hand Pausiertes bleibt pausiert.
- **Lineal und Raster** (Enrico 13:33): Mit Raster hat das Lineal dessen Schritte (8, 32, 64 px), ohne Raster wie bisher.
- **Tooltip nach Esc** (stand unter „Offen“): Klappt eine Leiste zu oder auf, bekommt der Knopf den Fokus ohne Tooltip.
- Handbuch, Hilfe, Lastenheft F-200, Lehren 383–385, `live_project.py A467 2026-12-22`, Tests `a467.test.ts` (9). Erweiterung unverändert (1.1.0).

## Prüfliste A467 für Enrico
Portal › „</>“ › „Untersuchen“: Slot daneben, Rad „Ort“ durchdrehen, zweites Portal dazu, Reiter wechseln und auf den Rahmen achten. „Raster“ und „Lineal“ zusammen einschalten. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Schmale Slots:** „Daneben“ halbiert das Portal, jede Hälfte braucht 240 px. Vier Slots nebeneinander bei 1440 px sind dafür zu schmal, dann steht „Untersuchen“ im Portal mit Hinweis (so entschieden). Nur ändern, wenn Enrico es meldet.
- Wechselt „Untersuchen“ den Ort oder den Reiter, ist kein Element mehr gewählt; Änderungen in der Seite bleiben und lassen sich weiter zurücknehmen.
- **Untersuchen, Grenzen:** wie in A466 (Rahmen in der Seite, Schattenbaum, Fehler vor dem Öffnen).
- Weg C (Erweiterung im Store, mit „An E-Sources senden“, F-198): später, nur auf Enricos Wunsch.
- **Ältere offene Fenster** nach dem Update einmal neu laden (neuer Reiter `Tab.inspect`).
- Alles Weitere unverändert wie in A465 unter „Offen“ (ab „Nachtrag-Datei vom 21.12.“), Prüflisten jetzt A379–A467.

## Werkzeuge
Wie A466, dazu: Dev-Server für die Erweiterung unter `http://localhost:2910` aufrufen, `127.0.0.1` lässt sie nicht zu.
