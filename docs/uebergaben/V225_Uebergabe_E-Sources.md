# Übergabe V225 → V226 E-Sources

Stand: 01.12.2026 · Chat V225 · Nächster Chat: **V226 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V226 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V225“**, **F-253**, **F-232**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V222_Uebergabe_E-Sources.md`, dazu Doc V223, Doc V224 und **neu Doc V225** unten). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`; Fragen-Tabelle im Reiter `7d863bfe-be86` – `export` Format `markdown`, Spalte „Antwort Enrico“; „io“ = alle Vorschläge übernehmen); dann alle anderen Docs nur auf neue Kommentare (Abfrage je Doc: `container {kind: project, id: <Doc-Slug>}`, `object: "utterance"`, ohne `payload`; alle bisherigen Einträge sind vom 28./29.11.; Kennungen: `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|artifact/[A-Za-z0-9]{20,24}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* | sed 's#artifact/##' | sort -u` – Doc V225 ist der Slug `7d061b6d-6182-4a14-ba6a-4486ff58aebd`). **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen.** **Erstes Paket V226:** Neue Wünsche von Enrico gehen vor. **Zuerst Enricos Wünsche 08:16/08:18 aus „Offen“ (Fragezeichen und Feedback in die Einstellungen).** Dann **F-253 Schritt 2: Fenster „Gliederung“** (Doc V225 R3/R4, entschieden 08:06 „nach deinem Vorschlag“): je Vorlage, aufgebaut wie das Kapitel-Rad; Zeile = Blatt mit Nummer, Titel, Untertitel, ICB-Bezug, Format, Haken „im Bericht“ (= nicht `off`); ziehen und Alt+Pfeil hoch/runter (`move`), Alt+Pfeil rechts/links (`indent`), Schalter „Nummern automatisch“ (`auto`); bei der mitgelieferten Vorlage zuerst „Kopie anlegen“ (`copyTemplate`, `copyName`) – Meldungen am Ort, volle Tastaturbedienung, Begriffe sichtbar erklärt, Rückgängig am Ort. Datenmodell steht (`workspace/outline.ts`, `formKit.ts` `outlineNumbers`/`resolvedTemplate`); es fehlt eine Aktion in `applyForm`/Reducer (`outline`), die Oberfläche (Einstieg neben dem Vorlagen-Wechsel in der Ansicht „Formulare“ und im Inhalt), Untertitel auf dem Blatt und im Bericht (`ProjectForms.tsx`, `gpmReport.ts`), Hilfe-Eintrag (Symbol in `icons.ts` `HELP_ICON`), Glossar „Gliederung“ (`TERM_EXAMPLE`), Tour-Schritt, Handbuch. Danach **Schritt 3: mitgelieferte Vorlagen** „ICB 4.0 – Projektmanagement“ (28 Kompetenzelemente, Zuordnung wie Tabelle im Doc V225, Elemente ohne Blatt als Textkapitel – dafür braucht es ein Textblatt, `layout: 'text'` o. ä.) und „GPM Level D – Report 2020 (Z01D Rev. 09)“ (Nummern Befund 1). Ziel bis Do 03.12. (Schritte 1–3), Termin Fr 04.12., Testphase ab 07.12. F-116 erst nach dem 04.12. Funktion vor Design. Enricos Daten nicht verändern: nur `?test=voll` (http://localhost:2910/?test=voll, Ansicht zuerst 1440 × 900), nicht auf „Bericht“ klicken, keine localStorage-Schlüssel setzen. **Bevor unter `web/src` gespeichert wird, Enrico fragen, ob er gerade in seiner App arbeitet** (Vite lädt sonst neu). Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**). Handbuch mitführen, Dashboards wie V127, am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Antworten an Enrico immer auf Deutsch – auch die Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Bei Terminal-/Technik-Anleitungen immer nur den nächsten Schritt nennen und nachfragen. Neue Zeichen im Code immer mit U+FE0E. `xmlLite.ts` gehört MS Project – der Office-Leser heißt `officeXml.ts`. Gesamtkonzept des Designs und Accessibility immer mitdenken. iCloud-Ablage und Desktop-App erst nach dem 04.12.; F-207 als Doc nach dem 04.12. Enrico arbeitet zusätzlich an einem 27"- und einem 49"-Monitor.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; VM ist nach jedem Chat leer – erst `ls $HOME/vt2` prüfen, sonst neu anlegen). Tests im Vordergrund (`timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/all.txt`, `timeout_ms: 180000`; Summe: `awk '/grün/{g+=$1; r+=$3} END{print g" grün, "r" rot"}' $HOME/vt2/all.txt`). Tests V225: **1197** grün (**81** `*.test.ts`). `npx tsc --noEmit -p .` sauber. F-Punkte in `gpm.test.ts`: **217** (V225 mit F-253). Dateien nur direkt auf dem Rechner ändern (python/sed über `device_bash`). Im eingebauten Browser misst `pg.evaluate` die Uhr: `.tb-clock__faces` Mitte gegen `.toolbar` Mitte.

**Docs:** K14–V224 ohne neue Kommentare (geprüft 01.12. ~07:20); Doc V218 weiter **ohne Antwort**. **Neu Doc V225 „E-Sources – ICB4-Blätter gegen den Report (F-232), V225“** https://claude.ai/artifact/GSS3Txw7XnbVFdqNuwM1Bz (Doc-Slug `7d061b6d-6182-4a14-ba6a-4486ff58aebd`, Reiter `2b56e2a4-51f6`, Body `97d64f45-daf5`) – **entschieden** 08:06 (R1–R11 wie Vorschlag, Spalte „Antwort Enrico“ gefüllt). PDF `docs/Arbeitspakete/F-232_V225_ICB4_Blaetter_gegen_Report.pdf` zeigt den Stand **vor** Enricos Richtungswechsel 08:04 (Befunde, alte Fragen R1–R11) – **beim nächsten Doc-Durchgang PDF aus dem Doc erneuern** (Markdown in `$HOME/pdf` → `pandoc` → .docx → `soffice --convert-to pdf`). In `docs/Arbeitspakete` liegen **66** Entscheidungs-PDFs. Offen aus V224: Doc V224 Nachtrag SN6.

## Was in V225 gebaut wurde

1. **Fehler Uhr-Mitte** (`DeskClock.tsx`): `ResizeObserver` auf jedem Element der mittleren Gruppe (Ein-/Ausblenden über „weitere“ löst Neumessung aus); Messung beginnt immer bei 0 und misst die Wirkung des Randes (halb in der zentrierten Gruppe, ganz oder gar nicht neben dem Überlauf-Knopf mit `margin-left: auto`), bester Wert gewinnt. Gemessen 2560/3440/5120: Ziffern = Mitte, Lücke 6 px; 1440/1920: links fehlt Platz (862/720, 1083/960).
2. **Durchgang ICB4-Blätter gegen den Report** → Doc V225; Enrico 08:04: Gliederung frei anpassbar, ICB 4.0 als Grundlage, Leitfäden/Methoden einlesen → **F-253**.
3. **F-253 Schritt 1 Datenmodell:** `FormDef.sub`, `depth`, `off`; `FormTemplate.auto`; `outlineNumbers`, `resolvedTemplate` (in `templateOf`), `parseFormTemplates`; neu `workspace/outline.ts`; Test `outline.test.ts` (5).
4. **Uhr-Blatt mit Fokus-Timer und Stechuhr** (Enrico 08:13/08:15): Rad „Timer & Stechuhr · Kalender“, Fokus starten, Stempel Kommen/Pause/Weiter/Gehen mit Meldung am Ort; Knöpfe in der Kopfleiste ausgeblendet, Alt/⌥+O und Alt/⌥+U öffnen ihre Fenster unter der Uhr.
5. **Knöpfe umbenannt** (Enrico 08:16): „Notizen & Dokumente“ → **NewDoc**, „Aufgaben“ → **NewTask** (`NT_TEXT`, `TASKS_TEXT`, Tour, Hilfe mit alten Namen als Suchwörter).
6. Handbuch Kap. 6 (Uhr) und Änderungsverzeichnis V225, Lastenheft F-253 und „Gebaut V225“, `APP_VERSION = 'V225'`, Live-Projekt V225 (221 F-Punkte, 173 fertig, 18 teilweise, 26 offen).

## Offen

- **Neuer Wunsch Enrico 08:16, zuerst in V226:** „Das Fragezeichen soll in Einstellungen landen“ – Hilfe-Knopf (?) aus der Kopfleiste ins Einstellungs-Menü (⚙/Design) verlegen, Alt/⌥-Kürzel und Tour-Schritt mitziehen. **08:18 „Feedback kommt auch in die Einstellungen“** – Feedback-Knopf ebenso ins Einstellungs-Menü (F-221 Schnell-Feedback und Kürzel bleiben erreichbar). Danach F-253 Schritt 2.

- **F-253 Schritte 2–6** (siehe Startanweisung und Lastenheft).
- **Frage an Enrico (Uhr):** Soll die Suche bei 1440–1920 px schmaler werden (z. B. 240 → 120 px), damit die Ziffern ganz auf die Mitte kommen? Noch keine Antwort.
- Abgleich-Fenster: Link „Schlüssel-Seite“ prüfen; Vorschläge an Enrico: Englisch NF-04, Kanban-Ansichten bei 5120 px.
- Aus V224: Doc V224 Nachtrag SN6; F-252 VoiceOver ab 07.12.; F-230 echte Dateien, F-251, F-116, F-189, F-200, F-209, F-207, iCloud-Ablage, Desktop-App.

## Prüfliste für Enrico (zusätzlich zu V77–V224, ab 07.12.)

- **Uhr-Blatt:** Rad „Timer & Stechuhr“ – Fokus starten, Kommen/Pause/Weiter/Gehen stempeln (Meldung direkt darunter), „Stechuhr …“; Alt/⌥+U und Alt/⌥+O öffnen ihre Fenster unter der Uhr; keine eigenen Knöpfe mehr in der Kopfleiste.
- **Uhr:** 27" und 49" – Ziffern genau unter der Mitte der Kopfleiste; Fenster schmaler ziehen, bis Knöpfe unter „weitere“ wandern, und wieder breiter – die Uhr rückt jedes Mal nach; Sekunden, Wochentag, Datum zu- und abschalten.

## Commit-Text V225 (e-sources)

**Summary:** `V225: Uhr wieder auf der Mitte mit Fokus-Timer und Stechuhr, Durchgang ICB4 gegen den Report, F-253 Gliederung – Datenmodell`

**Description:**
```
- Fehler: Uhr-Ziffern standen rund 100 px rechts der Mitte – die Uhr misst jetzt neu, wenn Knöpfe unter „weitere“ wandern, beginnt immer bei 0 und misst die Wirkung des Ausgleichsrandes (ab 2560 px genau mittig, Lücke zur Suche 6 px)
- Knöpfe „NewDoc“ (vorher Notizen & Dokumente) und „NewTask“ (vorher Aufgaben)
- Uhr-Blatt „Timer & Stechuhr“: Fokus-Timer starten und Stechuhr stempeln direkt an der Uhr, Meldung am Ort; eigene Knöpfe in der Kopfleiste entfallen (Alt/⌥+O, Alt/⌥+U öffnen unter der Uhr)
- Durchgang ICB4-Blätter gegen den Report: Entscheidungs-Doc V225 (Kapitelnummern, fehlende Kapitel, Spalten, Verzeichnisse); PDF in docs/Arbeitspakete
- F-253 neu (Enrico 08:04/08:06): ICB 4.0 als Grundlage, Gliederung frei anpassbar, Leitfäden und Methoden einlesen – R1 bis R11 wie Vorschlag
- F-253 Schritt 1: Datenmodell der Gliederung (Untertitel, Einrückung, Ausblenden, automatische Nummern), templateOf liefert die aufgelöste Gliederung; neu workspace/outline.ts (Kopie anlegen, verschieben, einrücken, ausblenden, umbenennen); Tests
- Handbuch Kap. 6 und Änderungsverzeichnis; Lastenheft F-253, „Gebaut V225“
- Tests 1197 (81 Dateien), APP_VERSION V225, Live-Projekt V225, Übergabe V225

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4NfpV9xbdvX3pBTs4
```
