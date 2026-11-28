# Übergabe V177 → V178 E-Sources

Stand: 28.11.2026 · Chat V177 · Nächster Chat: **V178 E-Sources**

## Startanweisung für den neuen Chat


> Das ist Chat **V178 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V177“** (vor „Gebaut V176“), **F-243** (neu), **F-157**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, **V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), **V177: Tab `33932f3c-6126`** (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`). Stand V177: keine offenen Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V178:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V177_…`, kleine Punkte aus `V74_`–`V177_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **43** `*.test.ts`, neu `abbrevs.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V177: **873** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (V175–V177):** Der eingebaute Browser erreichte http://192.168.178.126:2910/ in V175, V176 und V177 nicht (Dev-Server lief nicht). Heimnetz-Adressen gibt er nur für einen Ladevorgang frei – vor jedem Skript `request_access` (scope site), alles in **einem** Skript; `browser.tabs.create(url)` nur einmal (großer Snapshot).

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder).

## Was in V177 passiert ist

1. **Docs** ohne neue Kommentare. Dev-Server nicht erreichbar → F-157 weiter nicht im Browser geprüft.
2. **F-157 B5:** „Zeig es mir“ auch für Sheet (Reiter im Pad), Kanban-Board, To-do-Liste, Eisenhower-Matrix, Cockpit (`SHOW_ME` in termPics.ts).
3. **F-157 B2 (Enrico: „Ja, alle drei“):** Abb. 10 Projektstrukturplan (PSP · Sammelvorgang · Vorgang · PSP-Code), Abb. 11 Gantt mit kritischem Pfad (· Puffer · Meilenstein aus `PSP_TEXT.milestone`), Abb. 12 Netzplan mit Puffer. Begriffe: PSP, PSP-Code, Sammelvorgang, Vorgang, Gantt, Kritischer Pfad, Netzplan, Puffer (32 mit Bild). Projekt-Tour: Schritte Ansicht (PSP), Gantt, Netzplan mit Bild. Bilder im Bildbetrachter geprüft.
4. **F-243 neu** (Enrico 21:43, Doc V177, entschieden 21:45 „nach deinen Vorschlägen“; A2 von mir korrigiert: nach den Anlagen wie im Report): `workspace/abbrevs.ts` (Grundliste `ABBREV_BASE`, `explainedIn`, `abbrevMap`, `linkAbbrevs`, `withGlossary`, `findAbbrevs`), Projektliste `abbrevs` (types/gpm/formKit), Formular **17.1** in GPM Level D, `GPM_CHAPTERS['17'] = 'Anhang'`; `reportHtml` hängt das Kapitel nach allen Anlagen an und verlinkt jede Abkürzung (`a.abk`, im Druck unsichtbar). Nicht verlinkt: Überschriften, nav.toc, Glossar, svg, Links, button, Unterschriften (`signs/sign/release`), QR-Zelle, Kürzel vor „-Ziffer“ (PSP-Codes). Organigramm: `orgAbbrevs(texts, ownMeanings(p))`. `components/AbbrevTips.tsx`: Unterlinie über CSS-Highlight `::highlight(es-abk)`, Tooltip `#es-abktip` am Wort (Maus) bzw. am Element (Tastatur, aria-describedby), „?“ (window-Capture vor der Hilfe) → `abbrevJump` in ProjectCockpit: springt in Formulare › 17.1 bzw. legt ein unbekanntes Kürzel als Zeile an, Meldung am Formular (`jump.note`). Eingehängt im Projekt-Modus (`pc__body`) und in `ProjectViewBody` (Portal). Beispielprojekt ColorGentlemen: projekteigene Abkürzungen aus 18.1 des Reports. Test `abbrevs.test.ts` (6); bestehende Bericht-Tests vergleichen jetzt ohne Links (`unlinked`).
5. **Zurück an die Stelle (Enrico 22:00):** Sprung-Objekt `jump.back` (ProjectCockpit `abbrevJump(…, from, goBack)`) → ProjectForms zeigt am Formular 17.1 „↩ Zurück zu <Ansicht>“ bzw. „↩ Zurück zum vorigen Formular“ (merkt das vorige Formular selbst), auch Alt/⌥+←. Bericht: `BACK_SCRIPT` (abbrevs.ts) im Kopf – Klick auf einen Verweis im Dokument merkt die Stelle, unten rechts „↩ Zurück zur Stelle“ (Esc), Stil am Knopf, `beforeprint` blendet aus. PDF: Zurück-Funktion des Betrachters (Hilfe/Handbuch). Gesprungen wird nur über Abkürzung oder Inhalt – das Hilfe-Glossar (F-208) schließt mit Esc und gibt den Fokus zurück wie bisher.
6. Hilfe „Abkürzungsverzeichnis/Glossar (Projekt)“ (Symbol `tag`), Tour Formulare, Handbuch 7.1/10/13 (Abb. 10–12), Änderungsverzeichnis V177. Lastenheft F-243, F-157, „Gebaut V177“; `APP_VERSION = 'V177'`; Live-Projekt V177 (211 F-Punkte, 3 ersetzt, 145 fertig, 29 teilweise, 34 offen). Entscheidungs-PDF `docs/Arbeitspakete/V177_F-243_Abkuerzungsverzeichnis.pdf`.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad), `npm audit`, Prüfdateien (F9).
- **F-157 und F-243 im Browser nicht geprüft** (Server nicht erreichbar). Sobald der Server läuft, zuerst: Bild in der Hilfe (hell/dunkel/Kontrast, 390 px), „Zeig es mir“, Tour-Schritte; Abkürzungs-Unterlinie und Tooltip im Projekt-Modus (Formulare, PSP, Gantt), „?“ am Tooltip, Bericht-Kapitel 17.1 und Links (Bericht nur im Testprojekt, nicht auf „Bericht“ in Enricos Daten).
- F-243 klein: Unterlinie/Tooltip im Pad-Vollbild der Formulare (`WorkPad`, `inPad`) noch nicht eingehängt; bei Bedarf ein Knopf „Als Abkürzung aufnehmen“ am Tooltip für Touch (Touch zeigt bisher keinen Tooltip).
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V176, Testphase ab 07.12.)

- **Bilder 10–12:** ? → Rad „Zeigen“ → „Glossar A–Z“ → bei PSP, PSP-Code, Sammelvorgang, Vorgang, Gantt, Kritischer Pfad, Netzplan, Puffer „Bild zeigen“: das passende Teil leuchtet, Legende darunter, „Abb. 10/11/12 – …“.
- **Projekt-Tour** (Projekt-Modus → Tour): Schritte Ansicht, Gantt, Netzplan zeigen ein Bild.
- **„Zeig es mir“** bei Kanban-Board, To-do-Liste, Eisenhower-Matrix, Sheet, Cockpit – nur wenn gerade eines zu sehen ist; rahmt es ein.
- **Abkürzungen im Projekt** (ColorGentlemen, `?test=voll`): in Formularen, PSP, Gantt sind AP, PL, QMB, CG … fein gepunktet unterstrichen; Maus darüber → „PL – Projektleitung“ am Wort; Tab auf eine Zeile → bis zu drei Bedeutungen am Element; ? → Formulare › 17.1.
- **Kürzel ohne Bedeutung:** z. B. in einen Arbeitspaket-Namen „XYZ“ schreiben, Feld verlassen, Maus über XYZ → „noch ohne Bedeutung“, ? → neue Zeile XYZ in 17.1, Meldung am Formular, Bedeutung eintragen → Unterlinie erscheint.
- **Formular 17.1:** + Zeile, Abkürzung und Bedeutung eintragen; AG mit zwei Zeilen → im Tooltip „Auftraggeber; Arbeitgeber-Anteil“.
- **Bericht (Testprojekt):** im Inhalt „17. Anhang“ und „17.1. Abkürzungsverzeichnis/Glossar“ mit Seitenzahl, Kapitel nach den Anlagen, alphabetisch; Abkürzungen im Text sehen aus wie normaler Text, ein Klick springt ins Glossar; Überschriften, Unterschriften und PSP-Codes (CG-1.6.4) sind nicht verlinkt.
- **PDF** (Safari und Chrome, „als PDF sichern“): Inhaltsverzeichnis und Abkürzungen sind im PDF klickbar.
- **Zurück:** im Bericht am Bildschirm auf eine Abkürzung oder einen Eintrag im Inhalt klicken → unten rechts „↩ Zurück zur Stelle“ → zurück an genau die Stelle (auch Esc); im Druck kein Knopf. Im Projekt-Modus: in Gantt über „AP“ fahren, ? → Formular 17.1 mit „↩ Zurück zu Gantt“ (auch Alt/⌥+←); aus einem Formular (z. B. 8.3) heraus → „↩ Zurück zum vorigen Formular“. Im PDF: Vorschau ⌘+[ bzw. Acrobat Alt+←.
- **Organigramm:** Legende „Abkürzungen“ nimmt eigene Bedeutungen (z. B. TL anders benennen).
- **Handbuch** Kap. 7.1 (Abkürzungsverzeichnis) und Kap. 13: Abbildungen 10–12 sichtbar.

## Commit-Text V177 (e-sources)

**Summary:** `V177: Abkürzungsverzeichnis/Glossar im Report mit Links, Tooltips und Zurück (F-243), Bilder 10–12 PSP/Gantt/Netzplan (F-157)`

**Description:**
```
- F-243 neu (Doc V177, entschieden 21:45): Formular 17.1 Abkürzungsverzeichnis/Glossar für eigene Abkürzungen; im Bericht Kapitel 17 Anhang nach den Anlagen, alphabetisch, jede Abkürzung im Text als Link dorthin (auch im PDF, im Druck unsichtbar); Grundliste + Erklärungen im Text + eigene Einträge
- F-243: in den Projekt-Ansichten gepunktete Unterlinie, Tooltip mit Bedeutung am Ort, ? springt ins Verzeichnis bzw. nimmt ein unbekanntes Kürzel auf; Organigramm nimmt eigene Bedeutungen
- Zurück an die Stelle: „↩ Zurück zu …“ am Abkürzungsverzeichnis (Alt+←), „↩ Zurück zur Stelle“ im Bericht nach jedem Sprung (Esc, beim Drucken weg)
- F-157: Abb. 10 PSP, Abb. 11 Gantt mit kritischem Pfad, Abb. 12 Netzplan mit Puffer (32 Begriffe mit Bild), Projekt-Tour mit Bildern, „Zeig es mir“ auch für Sheets und Cockpit
- Hilfe, Tour Formulare, Handbuch 7.1/10/13, Lastenheft F-243/F-157/„Gebaut V177“, APP_VERSION V177, Live-Projekt V177, Übergabe V177; Tests 873

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4ELmDjkmhTsjvKY32
```
