# Übergabe V166 → V167 E-Sources

Stand: 28.11.2026 · Chat V166 · Nächster Chat: **V167 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V167 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V166“** (nach „Gebaut V165“), **F-214**, **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V166: keine Kommentare. **Erstes Paket V167:** Enricos Rückmeldungen zur Prüfliste (unten, V166–V162) und Antworten zu den offenen Fragen (Grau im Portal, Portale), Mängel beheben (Funktion vor Design); danach offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (ab V163 Grundregel in `notify`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V166_…`, kleine Punkte aus `V74_`–`V166_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; 37 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V166: **830** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V166 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V166 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159-Portale ohne neue Kommentare. Startnachricht wieder mit Platzhaltern (fünfter Chat) – Enrico im Chat gebeten, die Antworten kurz hineinzuschreiben.
2. **`npm audit`** in der VM versucht – Netz gesperrt (403 auf registry.npmjs.org). Bleibt bei Enrico am Mac (`cd web && npm audit`).
3. **Begrüßung und „Neue Version“ (offen aus V165):** `clearOf` in `flash.ts` (3 Tests): überdeckt der Hinweis die Begrüßung, rückt er 8 px unter sie; passt er darunter nicht ins Fenster, bleibt er. `UpdateNotice` beobachtet Erscheinen/Verschwinden (MutationObserver) und Größe (ResizeObserver, „Mehr …“) der Begrüßung. Im eingebauten Browser geprüft (1400 × 900): 42 → 258 (Begrüßung 192 px) → 372 (300 px) → wieder oben.
4. **Lastenheft-Vermerke:** In der Detail-Liste standen F-216, F-218, F-219, F-221, F-222, F-226, F-227 noch auf „○ neu“ – `live_project.py` liest genau diese Zeilen, das Live-Projekt zählte sie als offen. An die Übersicht angeglichen („Vermerk angeglichen, vorher …“, bewusst ohne neue V-Nummer, damit die Chat-Zählung je Punkt stimmt); F-215 in der Übersicht „○“ → „◐“. Live-Projekt jetzt 207 F-Punkte, 3 ersetzt, **137 fertig, 27 teilweise, 40 offen** (V165: 133/24/47).
5. Handbuch V166 (Kap. 9, Änderungsverzeichnis), Lastenheft „Gebaut V166“, `APP_VERSION = 'V166'`, Live-Projekt V166.

## Offen

- **Grau im Portal:** Eingabefelder (Notiz-Textfeld, Datumsfelder) auch im Portal-Grau? (Frage an Enrico seit V162.)
- **`npm audit`** (nur am Mac) und **iPad-Test** (Anleitung: `web` → `npm run dev -- --host`, dann http://192.168.178.126:2910/).
- **Portale** (Fragen aus V160/V161): Rad „Sheet“ nach Pad gruppieren?; „Teilen“ (P6) mehr als Adresse/Library/Stapeln/Schließen?; „+ Neue Notiz“ im Portal ausblenden?
- „Abgleich geholt“ am Abgleich-Zeichen nicht im Browser geprüft (im Test kein Gist eingerichtet).
- Buchstabenreste rechts neben dem Dock (V162) – im Test nicht nachvollziehbar.
- Weitere Status-Vermerke: Übersicht (nummerierte Liste) und Detail-Liste stimmen jetzt im Zeichen (○/◐/●) überein; Inhalte älterer „Offen“-Sätze in Detailzeilen bei Gelegenheit gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V165)

- **Begrüßung + Neue Version:** Kommen beim Start beide, steht „Neue Version verfügbar“ unter der Begrüßung; schließt sich die Begrüßung, rückt der Hinweis unter das „?“ hoch. Mit „Mehr …“ in der Begrüßung rückt er mit nach unten.
- Weiter offen aus V165 (Neue Version unter „?“, „Abgleich geholt“ am Abgleich-Zeichen) und V164–V149.

## Browser-Hinweise (V166)

- Dev-Server läuft bei Enrico (`http://localhost:2910/`), Änderungen kommen per Hot-Reload.
- **Begrüßung bleibt nicht stehen**, während ein Skript wartet (Fenster verliert den Fokus → schließt). Zum Prüfen von Überdeckungen eine Fläche `section.greeting` (Höhe per `style.height`) in `body` einsetzen und wieder entfernen.
- `setViewportSize({width:1400,height:900})` vor `goto`, am Ende `setViewportSize(null)`.
- Weiter gilt V165 (Versions-Hinweis per `pageshow` nach ≥ 60 s) und V164.

## Commit-Text V166 (e-sources)

**Summary:** `V166: „Neue Version“ rückt unter die Begrüßung, Lastenheft-Vermerke angeglichen`

**Description:**
```
- Hinweis „Neue Version verfügbar“ überdeckt die Begrüßung nicht mehr – rückt unter sie und wieder hoch (clearOf, 3 Tests, jetzt 830)
- Lastenheft: Status-Vermerke F-215, F-216, F-218, F-219, F-221, F-222, F-226, F-227 an den Stand angeglichen (Live-Projekt zählte sie als offen)
- Handbuch V166, Lastenheft „Gebaut V166“, APP_VERSION V166, Live-Projekt V166 (137 fertig, 27 teilweise, 40 offen), Übergabe V166

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4Lijhqmf8AWZr8GZf
```
