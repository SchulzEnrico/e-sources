# Übergabe V232 → V233 E-Sources

Stand: 01.12.2026 · Chat V232 · Nächster Chat: **V233 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V233 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **NF-04**, **„Gebaut V232“**, **„Gebaut V231“**, **F-253**, **F-116** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md` (Docs-Liste wie in `V231_Uebergabe_E-Sources.md`, 56 Kennungen – Befehl dort). **Zuerst Doc V218 „Feierabend-Schalter und Case-Vorlagen“ auf Antwort/Kommentare prüfen** (Doc-Slug `bc9452f3-ae2d-485b-bafc-d40a9a19b39d`, Reiter `7d863bfe-be86`, `export` markdown, Spalte „Antwort Enrico“; „io“ = alle Vorschläge); dann alle anderen Docs nur auf neue Kommentare (alle bisherigen Einträge sind vom 28./29.11.).
>
> **Nicht nach einem neuen Wunsch fragen.** Enrico schreibt ihn selbst in die Startnachricht.
>
> **Erstes Paket V233: NF-04 Rest von Schritt 2, dann Schritt 3** (Doc V231). Noch deutsch in der Kopfleiste (Browser `http://localhost:2910/?test=voll&lang=en`, Ansicht 1440 × 900): Tooltip-Teile aus `TERMS` (switchDesk, collected, collectDesks, distributeDesks, Main-Desk-Erklärung), Knopf „Inside“ (`DESK_PROJECT_TEXT`), Fokusanzeige (`focus.ts` – fester Text „Fokusanzeige: …“, „Cockpit öffnen“), Begrüßung (`GREET_TEXT`), Seiten des Rads „New“ (PAD_TEXT, PLAN_TEXT, NT_TEXT, INBOX_TEXT, INK_TEXT, NEW_TEXT.pages.*.name/key), Uhr-Blatt (Rest `CLOCK_TEXT`), `SYNC_TEXT`, `PICKER_TEXT`, `SAMPLE_REFRESH_TEXT`, `sampleText`, Dialog „Fokusanzeige anpassen“ (`FocusRule.tsx` fest). Datum/Wochentag an der Uhr und die Einleitung im Dialog „Design anpassen“ (Hilfe-Text) gehören zu Schritt 5. Danach **Schritt 3** (Desks, Pads, Notizen, Library). **Feste Texte in Komponenten wandern nach `terms.ts` (deutscher Wortlaut unverändert), dann Englisch in `terms.en.ts`; fertige Gruppen in `lang.test.ts` unter `done` eintragen.**
>
> **Wichtig beim Übersetzen:** (1) Kein Code darf Elemente über deutsche `aria-label` suchen – in V232 auf `button.tb-gear` umgestellt; vor jedem Übersetzen eines Labels `grep -rn 'aria-label[\^]*="<Wortlaut>' web/src` (auch `tour.ts`-Ziele). (2) Kein Code darf Daten über übersetzte Namen finden (V232: `LOOK_DEFAULT` suchte „Silber“ → weiße Seite auf Englisch). (3) Module, die `terms.ts` importieren, dürfen nicht von `terms.ts` importiert werden (keine Kreise). (4) Nach jedem Schritt im **frischen Tab** auf `pageErrors()` prüfen – die Liste eines alten Tabs sammelt alte Fehler.
>
> **Commit:** Enrico hat den V231-Stand **nicht** committet. Der nächste cpo enthält V231 **und** V232 – Commit-Text unten deckt beides ab.
>
> Sonst wie V231: Termin Fr 04.12. – bis dahin bleibt die deutsche App bei jedem Schritt unverändert; F-116 (Doc V218) erst nach dem 04.12., F-207 Anteil im Heimat-Desk als Doc nach dem 04.12., iCloud-Ablage und Desktop-App nach dem 04.12.; F-253 Schritte 5–6 ab 07.12. Funktion vor Design; Enricos Daten nicht verändern (nur `?test=voll`, nicht auf „Bericht“ klicken; Sprachwahl im Testmodus nur sessionStorage); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` (**nie mit `--help`**); Handbuch mitführen; Dashboards wie V127; am Ende Begrüßungstext + Projektstand; Summary, Description, Begrüßungstext vollständig im Chat. **Immer Deutsch, auch Beschreibungen der Werkzeug-Aufrufe; „wir bauen“.** Terminal-Anleitungen nur Schritt für Schritt. Neue Zeichen im Code mit U+FE0E. `xmlLite.ts` gehört MS Project, der Office-Leser heißt `officeXml.ts`. Gesamtkonzept Design und Accessibility mitdenken – alles auf einer Mitte. Enrico arbeitet auch an 27" und 49". Bei ca. 80 % Chat-Füllstand von sich aus auf die Übergabe hinweisen. Speichern unter `web/src` ging in V232 wieder; ist es gesperrt, Enrico sofort Bescheid geben.

**Ordner/Test:** wie V192 (`$HOME/vt2` nach `V157_Uebergabe_E-Sources.md` Z. 11–17; in `run.sh` nur Z. 13–16). Tests V232: **1253** grün (**89** `*.test.ts`), `npx tsc --noEmit -p .` sauber. Hinweis: Node meldet `navigator.language` „en-US“ – `uiLang()` nimmt ohne Browserfenster jetzt immer Deutsch.

## Was in V232 geschah

1. Doc V218 weiter ohne Antwort; alle 56 Docs ohne neue Kommentare (01.12. ~12:00).
2. NF-04-Dateien selbst nach `web/src` übernommen (Speichern ging), CSS `.design__langgo`, APP_VERSION V232. Browser: Rad „Language“, Vorwahl-Knopf am Ort, Reset nimmt sie weg, `lang` der Seite en-GB/de-DE.
3. Fehler Node/en-US in Tests behoben (lang.ts, + Test).
4. Schritt 2 zum größten Teil: neue Gruppen `TOPBAR_TEXT`, `MENU_TEXT`, `SCREEN_TEXT`, `LOOK_TEXT`, `WHEEL_TEXT.pos`; Englisch für 16 Gruppen; 15 Knopf-Suchen auf `button.tb-gear`; `LOOK_DEFAULT` über `LOOK_TEXT`.
5. Hilfe „Design anpassen“ (Rad „Sprache“), Handbuch Kap. 11 + V232, Lastenheft „Gebaut V232“ und NF-04, Live-Projekt V232 (222 F-Punkte, 174 fertig, 18 teilweise, 26 offen).

## Offen

- **V233:** Rest Schritt 2 (siehe oben), dann Schritte 3–5 aus Doc V231.
- Nach dem 04.12.: F-116 (Doc V218), F-207 Anteil im Heimat-Desk als Doc, iCloud-Ablage, Desktop-App.
- Ab 07.12.: F-253 Schritte 5–6, PDF-Leser mit Enricos Dateien, F-252 VoiceOver, F-230, F-209 Rest, F-189 Touch; F-200 Brücken-Skript nach der Testphase; F-251; Prüfung beider Sprachen.

## Prüfliste für Enrico (zusätzlich zu V77–V231, ab 07.12.)

- Zahnrad › Darstellung › „Design anpassen …“ › Rad „Sprache“ auf English → Knopf „English übernehmen und neu laden“ → Zahnrad, Kopfleiste und Dialog englisch; zurück auf Deutsch genauso. Deutsch muss genau wie vorher aussehen.

## Commit-Text V231 + V232 (e-sources)

**Summary:** `V231–V232: NF-04 Englisch – Sprache wählbar, Kopfleiste und Zahnrad englisch`

**Description:**
```
- NF-04 Englisch: Entscheidungs-Doc V231, Option B (Oberfläche, Hilfe, Touren; Handbuch und ICB4-Report-Blätter bleiben deutsch), EN1–EN8 wie Vorschlag
- Grundgerüst: lang.ts (Sprache je Gerät, ?lang=en|de, Testmodus nur sessionStorage, Wechsel lädt neu), terms.en.ts über terms.ts gelegt, fehlende Texte bleiben deutsch
- Rad „Sprache“ in „Design anpassen“, Vorwahl mit Knopf am Ort „… übernehmen und neu laden“, lang der Seite de-DE/en-GB
- Kopfleiste und Zahnrad: feste Texte nach terms.ts (TOPBAR_TEXT, MENU_TEXT, SCREEN_TEXT, LOOK_TEXT, WHEEL_TEXT.pos), Englisch für 16 Gruppen
- Knopf-Suchen über aria-label „Einstellungen“ auf button.tb-gear umgestellt (auch Touren); LOOK_DEFAULT ohne Namensvergleich
- Tests: ohne Browserfenster immer Deutsch (Node meldet en-US); lang.test.ts 9 Prüfungen, 1253 grün
- Hilfe, Handbuch Kap. 11, Lastenheft NF-04 und „Gebaut V231/V232“, Live-Projekt V232, Übergaben V231 und V232

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6j1zFe9RR7jz7DqCV
```
