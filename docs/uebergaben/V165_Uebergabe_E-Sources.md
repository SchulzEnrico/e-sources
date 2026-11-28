# Übergabe V165 → V166 E-Sources

Stand: 28.11.2026 · Chat V165 · Nächster Chat: **V166 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V166 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V165“** (nach „Gebaut V164“), **F-214**, **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V165: keine Kommentare. **Erstes Paket V166:** Enricos Rückmeldungen zur Prüfliste (unten, V164–V162), Mängel beheben (Funktion vor Design); danach offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (ab V163 Grundregel in `notify`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V165_…`, kleine Punkte aus `V74_`–`V165_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; jetzt 37 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V165: **827** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V165 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V165 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159-Portale ohne neue Kommentare. In der Startnachricht bei `npm audit`, iPad-Test, „Eingabefelder grau“ und Portale wieder Platzhalter (vierter Chat in Folge) – Enrico im Chat darauf hingewiesen.
2. **F-214 Rest – Hintergrund-Meldungen am festen Ort:** „Abgleich geholt“ (auch „… ersetzt · Rückgängig“ und dessen Ergebnis) steht unter dem Abgleich-Zeichen `.tb-sync`; der Hinweis „Neue Version verfügbar“ (`UpdateNotice`) rechtsbündig unter der Hilfe `.tb-help`. Liegt das Element unter „weitere Elemente“, steht die Meldung an dessen Knopf (`barSpot` in `flash.ts`). Lage `placeBelow` (3 Tests). Ohne Ort wie bisher unten. Ansage und Hilfe „Neu laden“ angepasst. **F-214 jetzt ● gebaut, Prüfung offen.**
3. **Geprüft im eingebauten Browser** (`?test=voll&version=alt`, 1400 px, nach ≥ 60 s `pageshow` auslösen): Hinweis 757–1097 px direkt unter „weitere Elemente“ (1058–1097).
4. Handbuch V165 (Kap. 9, Änderungsverzeichnis; verirrtes „#-“ vor „Zellen lesbar“ in 7.1 entfernt), Lastenheft F-214 und „Gebaut V165“, `APP_VERSION = 'V165'`, Live-Projekt V165 (207 F-Punkte, 3 ersetzt, 133 fertig, 24 teilweise, 47 offen).

## Offen

- **Grau im Portal:** Eingabefelder (Notiz-Textfeld, Datumsfelder) auch im Portal-Grau? (Frage an Enrico seit V162.)
- **`npm audit`** und **iPad-Test** weiter offen (Anleitung: `web` → `npm run dev -- --host`, dann http://192.168.178.126:2910/).
- **Portale** (Fragen aus V160/V161): Rad „Sheet“ nach Pad gruppieren?; „Teilen“ (P6) mehr als Adresse/Library/Stapeln/Schließen?; „+ Neue Notiz“ im Portal ausblenden?
- **Begrüßung und „Neue Version“** stehen beide oben rechts – kommen sie gleichzeitig (nur beim Start möglich), liegen sie übereinander. Selten; bei Gelegenheit den Hinweis unter die Begrüßung schieben.
- „Abgleich geholt“ am Abgleich-Zeichen nicht im Browser geprüft (im Test kein Gist eingerichtet).
- Buchstabenreste rechts neben dem Dock (V162) – im Test nicht nachvollziehbar.
- Lastenheft-Vermerke „Noch offen“ bei älteren Punkten teils veraltet – bei Gelegenheit gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V164)

- **Neue Version:** Wenn „Neue Version verfügbar“ kommt, steht der Hinweis oben rechts unter „?“ bzw. unter „weitere Elemente“ – nicht mehr unten links.
- **Abgleich (Gist):** „Abgleich geholt“ steht unter dem Abgleich-Zeichen in der Kopfleiste.
- Weiter offen aus V164 (Pfeilleiste im Grau, Earned Value schmal, Meldung am Portal-Reiter, Reiter ziehen) und V163–V149.

## Browser-Hinweise (V165)

- **Versions-Hinweis testen:** `goto("/?test=voll&version=alt")`, `browser.show()`, ≥ 60 s warten (`waitForFunction(() => performance.now() > 62000)`), dann `window.dispatchEvent(new PageTransitionEvent('pageshow'))`, `.update.update--at` messen.
- Weiter gilt V164 (Projekt-Modus, Kapitel durchgehen, Meldung am Ort per `esource:flash`).

## Commit-Text V165 (e-sources)

**Summary:** `V165: Hintergrund-Meldungen am festen Ort in der Kopfleiste (Abgleich, neue Version)`

**Description:**
```
- „Abgleich geholt“ steht unter dem Abgleich-Zeichen in der Kopfleiste (F-214)
- Hinweis „Neue Version verfügbar“ steht unter der Hilfe „?“ bzw. unter „weitere Elemente“ statt unten links
- Neue Hilfsfunktionen barSpot und placeBelow (3 Tests, jetzt 827)
- Handbuch V165, Lastenheft F-214 ● und „Gebaut V165“, APP_VERSION V165, Live-Projekt V165, Übergabe V165

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q42Bmka8ccndzJTXNf
```
