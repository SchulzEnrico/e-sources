# Übergabe V178 → V179 E-Sources

Stand: 28.11.2026 · Chat V178 · Nächster Chat: **V179 E-Sources**

## Startanweisung für den neuen Chat


> Das ist Chat **V179 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V178“** (vor „Gebaut V177“), **F-243**, **F-157**, **F-141**, **F-208**, **F-242**, **F-241**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD, V175 F-157 https://claude.ai/artifact/7er9dup8mG3uAKTjMdbzHS, **V177 F-243 https://claude.ai/artifact/EEM1eiZzt3iChTtYJAaXmB** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`; dort nur alte, aufgelöste Fäden), V175: Tab `b06faa05-6654` (Doc-Slug `35dfa3fa-483d-48cc-9f35-d435a1ba344d`), **V177: Tab `33932f3c-6126`** (Doc-Slug `6b23cdce-d679-48b1-8e43-af3a01322fd2`). Stand V178: keine offenen Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V179:** offene Punkte unten (Funktion vor Design); **alle Gerätetests macht Enrico erst ab 07.12.** – nicht nach Ergebnissen fragen, Prüfliste weiter sammeln. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4 (und Enricos Report), 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V178_…`, kleine Punkte aus `V74_`–`V178_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **43** `*.test.ts`, neu `abbrevs.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V178: **873** grün. `npx tsc --noEmit -p .` sauber. `vite build` geht in der VM nicht (Rollup-Modul nur für den Mac) – tsc genügt.

**PDF eines Docs ablegen:** wie V171 – oder (V177, kürzer) den Markdown-Text des Docs per Heredoc in die VM schreiben → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → `docs/Arbeitspakete/`.

**Handbuch-Abbildungen (ab V177 Abb. 1–12):** `bash tools/handbuch_bilder.sh` (aus `e-sources`) zeichnet die Schema-Bilder aus `components/TermPic.tsx` neu nach `docs/Handbuch/bilder/abb-<n>-<art>.svg`. Nach jeder Änderung an `TermPic.tsx` laufen lassen. Ansehen: `convert -density 200 -background white x.svg x.png` (nach `Projects/Claude outputs/`), dann stagen und lesen.

**Browser (V175–V178):** Der eingebaute Browser erreichte http://192.168.178.126:2910/ in V175–V178 nicht (Dev-Server lief nicht). Heimnetz-Adressen gibt er nur für einen Ladevorgang frei – vor jedem Skript `request_access` (scope site; gilt trotzdem nur für einen Ladevorgang), alles in **einem** Skript; `browser.tabs.create(url)` nur einmal (großer Snapshot).

**Löschen:** keine Freigabe. In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`, Ordner `v175/`, `v176/` und `v177/` (Prüfbilder).

## Was in V178 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale, V169, V171, V175, V177 ohne neue Kommentare (V171 nur alte, aufgelöste Fäden). Dev-Server wieder nicht erreichbar (`tabs.create` → „has not loaded“) → F-157 und F-243 weiter nicht im Browser geprüft.
2. **F-243 im Pad-Vollbild (offen aus V177):** `components/WorkPad.tsx` hängt `AbbrevTips` über `ProjectForms` ein (Wurzel `.pad__body`), eigener `jump`-Zustand; „?“ → `abbrevJump(p, code, known, dispatch, by, 'forms', …)` (in ProjectCockpit jetzt `export`) → Formular 17.1 mit „↩ Zurück zum vorigen Formular“.
3. **F-243 Touch (offen aus V177):** `AbbrevTips` – `pointerdown`/`pointerup` mit `pointerType === 'touch'`, Tippen ≤ 10 px Bewegung, nicht auf `TAP_SKIP` (Knöpfe, Links, Label, summary, Rollen button/tab/option/menuitem) → Tooltip mit `touch: true`: `role="dialog"`, Klasse `tooltip--touch` (`pointer-events: auto`), Knopf `.tooltip__act` (mind. 44 px) „Im Abkürzungsverzeichnis zeigen“ bzw. „Als Abkürzung aufnehmen“ (`ABBREV_TEXT.touchShow/touchAdd`). Tippen daneben schließt (`onDocDown` überspringt `#es-abktip`), `pointerleave` auf Touch schließt nicht, `focusout` schließt den Touch-Tooltip nicht (`onBlur`). Hilfe-Prüfung wie bisher (`hitAt` gemeinsam für Maus und Touch).
4. **Vermerke angeglichen:** F-25 (Case wechseln über die Suche seit V54) und F-141 (Cases seit V54, Notizen seit V64, Entscheidungen seit V108 in der Suche; offen nur Vorgänge/Projekte, F-118).
5. Hilfe „Abkürzungsverzeichnis/Glossar (Projekt)“ (Touch, Pad-Vollbild, Suchwörter Tippen/Touch), Handbuch 7.1 und Änderungsverzeichnis V178, Lastenheft F-243/F-25/F-141, „Gebaut V178“; `APP_VERSION = 'V178'`; Live-Projekt V178 (211 F-Punkte, 3 ersetzt, 145 fertig, 29 teilweise, 34 offen). Tests 873, tsc sauber.

## Offen

- **Ab 07.12. (Enrico):** alle Gerätetests (iPhone, iPad), `npm audit`, Prüfdateien (F9).
- **F-157 und F-243 im Browser nicht geprüft** (Server nicht erreichbar). Sobald der Server läuft, zuerst: Bild in der Hilfe (hell/dunkel/Kontrast, 390 px), „Zeig es mir“, Tour-Schritte; Abkürzungs-Unterlinie und Tooltip im Projekt-Modus (Formulare, PSP, Gantt) und im Pad-Vollbild, „?“ am Tooltip, Bericht-Kapitel 17.1 und Links (Bericht nur im Testprojekt). Touch-Tooltip lässt sich im Browser mit Geräte-Emulation (Touch) ansehen.
- **Vorschlag (noch nicht entschieden):** Projekte in der Suche finden und öffnen (F-141 „Vorgänge“, F-25) – klein, aber neue Funktion; vorher kurz fragen bzw. Doc an der Seite.
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser.
- Offene F-Punkte ohne Vermerk (F-16, F-19, F-115, F-148, F-90/F-107 Fokus-Timer …) sind große bzw. spätere Pakete – vor dem Bauen Doc an der Seite.

## Prüfliste für Enrico (zusätzlich zu V77–V177, Testphase ab 07.12.)

- **Pad-Vollbild der Formulare** (Formular-Knopf „Vollbild“ bzw. Pad Formulare, `?test=voll`): Abkürzungen wie AP, PL, QMB sind gepunktet unterstrichen, Maus darüber → Bedeutung am Wort, ? → Formular 17.1 mit „↩ Zurück zum vorigen Formular“.
- **Touch (iPad/iPhone):** im Projekt-Modus auf „AP“ in einem Text tippen (nicht auf einen Knopf) → Tooltip „AP – Arbeitspaket“ mit Knopf „Im Abkürzungsverzeichnis zeigen“ → springt in 17.1; bei einem Kürzel ohne Bedeutung (z. B. XYZ) Knopf „Als Abkürzung aufnehmen“ → neue Zeile, Meldung am Formular. Wischen/Rollen öffnet nichts, Tippen daneben schließt. Knöpfe und Links mit Kürzeln reagieren wie bisher.

## Commit-Text V178 (e-sources)

**Summary:** `V178: Abkürzungs-Tooltips im Pad-Vollbild und auf Touch mit Knopf (F-243), Vermerke F-25/F-141`

**Description:**
```
- F-243: Abkürzungs-Tooltips (Unterlinie, Bedeutung, ? ins Verzeichnis) auch im Pad-Vollbild der Formulare, Zurück zum vorigen Formular
- F-243 Touch: Tippen auf ein Kürzel zeigt die Bedeutung mit Knopf „Im Abkürzungsverzeichnis zeigen“ bzw. „Als Abkürzung aufnehmen“ (44 px, nicht auf Knöpfen/Links, Wischen öffnet nichts)
- Lastenheft: Vermerke F-25 und F-141 angeglichen (Cases seit V54 in der Suche), F-243, „Gebaut V178“
- Hilfe, Handbuch 7.1, APP_VERSION V178, Live-Projekt V178, Übergabe V178; Tests 873

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4Nf5Drnp4qJGpoYv1
```
