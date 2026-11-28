# Übergabe V164 → V165 E-Sources

Stand: 28.11.2026 · Chat V164 · Nächster Chat: **V165 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V165 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V164“** (nach „Gebaut V163“), **F-214**, **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V164: keine Kommentare. **Erstes Paket V165:** Enricos Rückmeldungen zur Prüfliste (unten, V163 und V162), Mängel beheben (Funktion vor Design); danach offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (ab V163 Grundregel in `notify`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V164_…`, kleine Punkte aus `V74_`–`V164_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; jetzt 37 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V164: **824** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V164 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V164 passiert ist

1. **Docs** ohne neue Kommentare. In der Startnachricht bei `npm audit`, iPad-Test, „Eingabefelder grau“ und Portale wieder Platzhalter – keine Prüflisten-Rückmeldung.
2. **F-214 Rest:** `notify` ohne Ort – liegt der Fokus in einer Webseite (iframe) oder auf einer großen Fläche (Notiztext, Blatt), steht die Meldung unter dem aktiven Reiter des Portals (`.tab--on`) bzw. Pads (`.pad__tab.is-on`), sonst an dessen Kopfleiste. Geprüft im Browser (iframe fokussiert → 6 px unter dem Reiter).
3. **Ghost beim Reiter-Ziehen:** Ziel nur noch in der Vorschau (vorher doppelt).
4. **Formular-Tabellen (V159 offen):** Textspalten bekommen den Rest nach den festen Spalten (`max(min, calc((100% − feste px) × Anteil))`, Aktionsspalte 26 px mitgezählt); Mindestbreite bei ≤ 3 Textspalten `max(72, 45 × Gewicht)` px, sonst 48 px. Earned Value „Arbeitspaket“ 53 → 79 px (760) / 143 px (1400). Alle Kapitel bei 1400 px ohne seitliches Rollen gemessen.
5. **Pfeilleiste der Formulare (Enrico 16:23/16:24, Bilder):** Knöpfe im Grau der Kopfleiste (`#444549 → #333438`), heller Pfeil `#eceef1`, Hover `#55565b → #404146`.
6. Handbuch V164 (Kap. 5, 7, 9, Änderungsverzeichnis), Lastenheft F-214 und „Gebaut V164“, `APP_VERSION = 'V164'`, Live-Projekt V164 (207 F-Punkte, 3 ersetzt, 132 fertig, 25 teilweise, 47 offen).

## Offen

- **Grau im Portal:** Eingabefelder (Notiz-Textfeld, Datumsfelder) auch im Portal-Grau? (Frage an Enrico seit V162.)
- **`npm audit`** und **iPad-Test** weiter offen (Anleitung: `web` → `npm run dev -- --host`, dann http://192.168.178.126:2910/).
- **Portale** (Fragen aus V160/V161): Rad „Sheet“ nach Pad gruppieren?; „Teilen“ (P6) mehr als Adresse/Library/Stapeln/Schließen?; „+ Neue Notiz“ im Portal ausblenden?
- **F-214 Rest:** Meldungen ganz ohne Fokus-Element (Hintergrund wie Gist-Abgleich, neue Version) stehen weiter unten.
- Buchstabenreste rechts neben dem Dock (V162) – im Test nicht nachvollziehbar.
- Lastenheft-Vermerke „Noch offen“ bei älteren Punkten teils veraltet – bei Gelegenheit gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V163)

- **Formulare › Pfeilleiste** (« ‹ Nummer › »): Knöpfe jetzt im Grau der Kopfleiste mit hellem Pfeil – passt der Ton?
- **Formulare › 11 Earned Value** im schmalen Fenster: Spalte „Arbeitspaket“ bricht nicht mehr fast Buchstabe für Buchstabe um (Tabelle rollt dafür seitlich).
- **Webseite im Portal angeklickt**, dann ein Kürzel mit Meldung: Meldung steht unter dem Reiter des Portals.
- **Reiter ziehen:** das Schild am Zeiger zeigt nur den Namen, das Ziel steht in der Vorschau.
- Weiter offen aus V163/V162 (Meldungen am Ort, Gantt-Trenner, Dock, leerer Tab, Grau, ES-Zeichen) und V161–V149.

## Browser-Hinweise (V164)

- **Projekt-Modus im Test:** Rad „Arbeitsweise dieses Desks“ steht auf „Desk, 3 von 3“ – **Pfeil links** führt zu „Projekte“. Bei 760 px ist der Beispielknopf ohne Umschalten sichtbar.
- **Kapitel durchgehen:** `p.locator('nav button').all()`, je Klick 200 ms warten, Tabellen `.pjf__table.is-fixed` messen (Breite gegen `parentElement`).
- **Meldung am Ort testen:** `iframe.focus()`, dann `window.dispatchEvent(new CustomEvent('esource:flash', {detail:{text:'…'}}))`, `.toast--at` messen.
- Weiter gilt V163 (Pads verdecken die Projektliste → neu laden; Ziehen per PointerEvents).

## Commit-Text V164 (e-sources)

**Summary:** `V164: Meldungen am Portal-/Pad-Reiter, breitere Textspalten in Formularen, Pfeilleiste im Grau der Kopfleiste`

**Description:**
```
- Meldungen bei Fokus in einer Webseite oder großen Fläche erscheinen am Reiter des Portals bzw. Pads (F-214)
- Reiter ziehen: Ziel steht nur noch in der Vorschau, nicht doppelt am Zeiger
- Formular-Tabellen: Textspalten teilen sich den Rest nach den festen Spalten, mit Mindestbreite (Earned Value lesbar)
- Pfeilleiste der Formulare: Knöpfe im Grau der Kopfleiste mit hellem Pfeil (Wunsch Enrico)
- Handbuch V164, Lastenheft „Gebaut V164“ und F-214, APP_VERSION V164, Live-Projekt V164, Übergabe V164

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q5Ce6JHHJETZ58y1oi
```
