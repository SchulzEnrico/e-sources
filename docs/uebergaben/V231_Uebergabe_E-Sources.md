# Übergabe V231 → V232 E-Sources

Stand: 01.12.2026 · Chat V231 · Nächster Chat: **V232 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V232 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V231“**, **F-253**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223–V226 und **neu Doc V231** unten). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc `container {kind: project, id: <Kennung>}`, `object: "utterance"`; alle bisherigen Einträge sind vom 28./29.11.; Kennungen per `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* | sed 's#artifact/##' | sort -u` – 56 Kennungen; Abfragen parallel in Blöcken).
>
> **Nicht mehr nach einem neuen Wunsch fragen** (Enrico 01.12.: Platzhalter „ZUERST: <mein neuer Wunsch>“ ist gestrichen; hat er einen Wunsch, schreibt er ihn selbst in die Startnachricht).
>
> **Erstes Paket V232: NF-04 Englisch übernehmen und weiterbauen** (Enrico 01.12. 11:42 „Bau das so, dass das passt“). Die Dateien liegen fertig und geprüft in `docs/Arbeitspakete/NF-04_Dateien/` – **Claude übernimmt sie selbst nach `web/src`** nach `LIESMICH.md` dort (Enrico: „Ich will nichts sortieren“). Ersetzte Dateien (`terms.ts`, `Design.tsx`, `main.tsx`) nur, wenn sie seit V230 unverändert sind (`git diff --quiet`), sonst Änderungen einzeln nachziehen. Danach Tests, `tsc`, Browser `http://localhost:2910/?test=voll&lang=en` (Ansicht 1440 × 900), CSS `.design__langgo`, Hilfe/Handbuch, dann Schritt 2 (Kopfleiste, Menüs, Zahnrad). **Falls das Speichern unter `web/src` wieder gesperrt ist:** nicht mehrfach versuchen, Enrico sofort Bescheid geben.
>
> Sonst wie V230: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc nach dem 04.12., iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll`, nicht auf „Bericht“ klicken, keine localStorage-Schlüssel – die Sprachwahl im Testmodus geht in sessionStorage); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken – alles auf einer Mitte. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; in `run.sh` nur Z. 13–16). Repo-Tests V231 unverändert **1244** (88 Dateien); mit den NF-04-Dateien **1251** (89). Probe-Kopie in V231 lag unter `$HOME/try` (VM ist danach leer).

**Docs:** neu **Doc V231 „E-Sources – Englisch als zweite Sprache (NF-04), V231“** https://claude.ai/artifact/2kdAXjov3fa6onWNeEx3SP (Doc-Slug `0e306866-be8b-46d9-8cac-0974d1b25150`, Reiter `4f2d44b9-7e92`, Body `a24ce0b6-7def`) – **entschieden** (Option B, EN1–EN8 wie Vorschlag, Spalte „Antwort Enrico“ gefüllt), PDF `docs/Arbeitspakete/NF-04_V231_Englisch.pdf`. In `docs/Arbeitspakete` liegen **68** Entscheidungs-PDFs.

## Was in V231 geschah

1. Platzhalter in der Startnachricht – Enrico: „Immer noch kein neuer Wunsch. Streiche das endlich“ → gestrichen.
2. Doc V218 weiter ohne Antwort; alle 54 Docs ohne neue Kommentare (01.12. ~11:35).
3. **NF-04 Englisch:** Doc V231 angelegt und entschieden; Bauweise auf der vorhandenen Wortliste `terms.ts` (6.501 Zeilen, 140 Gruppen, 141 Dateien nutzen sie): `terms.en.ts` gleicher Aufbau, beim Start darübergelegt, fehlende Texte bleiben deutsch.
4. **Speichern unter `web/src` gesperrt:** dreimal von der automatischen Prüfung abgelehnt (auch Ordner-Anfrage), Enricos Freigabe kam dort nicht an, Schalter fand er nicht. Deshalb alles fertig in `docs/Arbeitspakete/NF-04_Dateien/` (in einer Kopie geprüft: tsc sauber, 1251 Tests grün).
5. Alte Regeln `.tb-center .search`: schon in V229 entfernt (kein Rest).
6. Lastenheft NF-04 und „Gebaut V231“, Live-Projekt V231.

## Offen

- **V232:** NF-04 Dateien übernehmen, Browser-Prüfung, Hilfe/Handbuch, APP_VERSION V232; dann Schritte 2–5 aus Doc V231 (Kopfleiste/Menüs/Zahnrad → Desks/Pads/Notizen/Library → Project Desk → Hilfe/Touren/Glossar/Datum). Feste Texte in Komponenten wandern dabei nach `terms.ts`.
- Kopfleiste: Gruppe um die Uhr nicht symmetrisch – nur falls Enrico das meint.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V230, ab 07.12.)

- Noch nichts Neues in der App (NF-04 kommt mit V232).

## Commit-Text V231 (e-sources)

**Summary:** `V231: NF-04 Englisch entschieden (Doc V231, Option B), Lastenheft und Übergabe`

**Description:**
```
- NF-04 Englisch: Entscheidungs-Doc V231 „Englisch als zweite Sprache“, Option B (Oberfläche, Hilfe, Touren; Handbuch und ICB4-Report-Blätter bleiben deutsch), EN1–EN8 wie Vorschlag
- Bauweise: terms.en.ts mit gleichem Aufbau wie terms.ts, beim Start darübergelegt; fehlende Texte bleiben deutsch; Sprache je Gerät, Rad im Dialog „Design anpassen“
- Grundgerüst (lang.ts, terms.en.ts, Rad „Sprache“, lang der Seite, Test) fertig und geprüft, Übernahme nach web/src in V232 (Speichern dort war in V231 gesperrt)
- Lastenheft NF-04 und „Gebaut V231“, Live-Projekt V231, Übergabe V231

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7zUCXsGxsrxXUurPo
```
