# Übergabe V230 → V231 E-Sources

Stand: 01.12.2026 · Chat V230 · Nächster Chat: **V231 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V231 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V230“**, **F-253**, **F-232**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223–V226). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc `container {kind: project, id: <Kennung>}`, `object: "utterance"`; alle bisherigen Einträge sind vom 28./29.11.; Doc V224 hat seit V230 einen Abschnitt „5. Nachtrag V230 (SN6)“ von Claude – kein Kommentar; Kennungen per `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* | sed 's#artifact/##' | sort -u` – 54 Kennungen, Doc-Slugs und Link-Slugs gemischt; Abfragen parallel in Blöcken). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.**
>
> **Neue Wünsche von Enrico gehen vor.** F-253 ist bis auf Schritte 5 und 6 gebaut (5 Report-Blätter Befund 2/3 und Verzeichnisse, 6 Durchgang am Bildschirm) – beides in der Testphase ab 07.12. Termin Fr 04.12. Bis dahin nur Enricos Wünsche und kleine Punkte; **F-116 (Doc V218) erst nach dem 04.12.**, F-207 Anteil im Heimat-Desk als Doc nach dem 04.12., iCloud-Ablage und Desktop-App nach dem 04.12.
>
> Sonst wie V228: Funktion vor Design; Enricos Daten nicht verändern (nur http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900, nicht auf „Bericht“ klicken, keine localStorage-Schlüssel); **vor dem Speichern unter `web/src` fragen, ob Enrico in seiner App arbeitet**; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken – alles auf einer Mitte. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer; in `run.sh` gehören nur die Zeilen 13–16, nicht die `EOS`-Zeile). Tests V230: **1244** grün (**88** `*.test.ts`). `npx tsc --noEmit -p .` sauber. **Eingebauter Browser:** wie V229 (Project Desk im Testmodus, „Live-Projekt E-Sources“; Rad „Ansicht des gewählten Projekts“ mit Pfeiltasten drehen – die Ansicht wechselt beim Drehen, **Enter springt eins weiter**). Im Testmodus hat das Live-Projekt kein Kanban-Board – „Kanban-Board anlegen“ ist dort gefahrlos (nichts wird gespeichert). Der Abgleich-Dialog zeigt im Testmodus keine Schritte (kein GitHub-Abgleich).

## Was in V230 gebaut wurde

Kein neuer Wunsch (Platzhalter in der Startnachricht, Enrico: „Kein neuer Wunsch“). Doc V218 (F-116) weiter ohne Antwort, alle 54 Docs ohne neue Kommentare (geprüft 01.12. ~10:52).

1. **Link „Schlüssel-Seite“ im Abgleich-Fenster (Offen seit V224):** Ursache – die Tour „Abgleich einrichten“ startet beim ersten Öffnen von selbst, ihr Schatten lag über dem ganzen Dialog und beendete bei jedem Klick nur die Tour, auch beim Klick auf den hervorgehobenen Link. Jetzt (alle Touren): Klick im Rahmen um das Ziel reicht einen Link darunter durch (`Tour.tsx` `shadeClick`, `tour.ts` `insideRing`), neuer Tab, Tour bleibt offen; außerhalb beendet der Schatten die Tour wie bisher. Neues Schrittfeld `link` + Knopf in der Tour-Karte: „GitHub-Konto anlegen ↗︎“, „Schlüssel-Seite öffnen ↗︎“ (Tastatur, Fokus bleibt auf „Weiter“).
2. **Doc V224 Nachtrag SN6:** Zeile SN6 und Abschnitt 4 angepasst, Abschnitt „5. Nachtrag V230 (SN6)“ – Zuordnungen speichern die Kategorie-Kennung wie F-163; PDF `docs/Arbeitspakete/F-180_V224_Eigene_Vorschlaege_Sortierhilfe.pdf` erneuert (weiter **67** Entscheidungs-PDFs).
3. **Kanban bei 5120 px (Enrico: „Spalten wachsen mit“):** `.kcol { flex: 0 0 clamp(248px, 17.5cqi, 360px) }` – nach Breite des Blatts (`.sheet` ist Container): 1440 → 248, 1920/2560 → 266, 5120 → 360 px; schmale Portale bleiben schmal.
4. Handbuch 5 und 10, Änderungsverzeichnis, Lastenheft „Gebaut V230“, APP_VERSION V230, Live-Projekt V230 (222 F-Punkte, 174 fertig, 18 teilweise, 26 offen).

## Offen

- **Bis Fr 04.12. nur Enricos Wünsche und kleine Punkte.** Noch offene kleine Vorschläge: Englisch NF-04 (Vorschlag an Enrico); Kopfleiste: Gruppe um die Uhr nicht symmetrisch – nur falls Enrico das meint.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251.

## Prüfliste für Enrico (zusätzlich zu V77–V229, ab 07.12.)

- **Abgleich-Tour mit Link:** in Chrome mit einem noch **nicht verbundenen** E-Sources (z. B. privates Fenster der Demo) Zahnrad › Daten & Geräte › „Abgleich zwischen Geräten …“ – Tour startet; bei Schritt 2 auf den hervorgehobenen Link „GitHub-Seite für den Schlüssel öffnen“ klicken → GitHub öffnet in neuem Tab, Tour bleibt offen; ebenso Knopf „Schlüssel-Seite öffnen ↗︎“ (Tab bis zum Knopf, Enter); Schritt 1 „GitHub-Konto anlegen ↗︎“; Klick auf die dunkle Fläche außerhalb beendet die Tour.
- **Kanban auf 27" und 49":** Live-Projekt › Kanban – Spalten breiter (ca. 266 bzw. 360 px), auf 1440 unverändert; Kanban im schmalen Portal bleibt schmal; Ziehen von Karten und Spaltenmenü wie gewohnt.

## Commit-Text V230 (e-sources)

**Summary:** `V230: Link in der Abgleich-Tour öffnet, Kanban-Spalten wachsen auf breiten Bildschirmen, Doc V224 Nachtrag SN6`

**Description:**
```
- Fehler (Offen seit V224): Link „Schlüssel-Seite“ im Abgleich-Fenster öffnete nicht – der Schatten der Tour „Abgleich einrichten“ lag darüber und beendete nur die Tour
- Alle Touren: Klick im Rahmen um das Ziel reicht einen Link durch (neuer Tab, Tour bleibt offen); außerhalb beendet der Schatten die Tour wie bisher (Tour.tsx shadeClick, tour.ts insideRing)
- Neues Schrittfeld link: Knöpfe „GitHub-Konto anlegen ↗“ und „Schlüssel-Seite öffnen ↗“ in der Tour, auch per Tastatur, Fokus bleibt auf „Weiter“
- Kanban: Spalten wachsen mit der Breite des Blatts – clamp(248px, 17.5cqi, 360px); 1440 unverändert, 27" ca. 266 px, 49" 360 px, schmale Portale bleiben schmal
- Doc V224 Nachtrag SN6 (Zuordnungen speichern die Kategorie-Kennung), PDF erneuert
- Handbuch 5/10, Änderungsverzeichnis, Lastenheft „Gebaut V230“
- Tests 1244 (88 Dateien), APP_VERSION V230, Live-Projekt V230, Übergabe V230

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5abghhfGaYznNnrQz
```
