# Übergabe V168 → V169 E-Sources

Stand: 28.11.2026 · Chat V168 · Nächster Chat: **V169 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V169 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V168“** (vor „Gebaut V167“), **F-214**, **F-239**, **F-169** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V168: keine Kommentare. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – Fragen in einfachen Worten stellen (in V168 verstand Enrico „Teilen (P6)“ nicht; erst die Erklärung half). **Erstes Paket V169: Entscheidungs-Doc „Auf anderes Gerät – Auswahl, was mitgeht“** (Wunsch Enrico 18:20, siehe „Offen“) als Claude Doc an der Seite anlegen (Optionen, Vor-/Nachteile, was davon abhängt, Fragen mit Vorschlag + Spalte „Antwort Enrico“), PDF nach `docs/Arbeitspakete/`; erst nach seiner Antwort ins Lastenheft und bauen. Danach Rückmeldungen zur Prüfliste, offene Punkte unten (Funktion vor Design). Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort** (ab V163 Grundregel in `notify`, ab V168 bleiben sie ganz im Fenster), **ES-Zeichen nie hinter Inhalt** (ab V168 Bauteil `FreeMark`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V168_…`, kleine Punkte aus `V74_`–`V168_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen (Kap. 11 ab V168 begonnen). **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat. **Chat-Platz:** Browser-Snapshots (`tabs.create`/`getActive`) sind riesig – nach dem ersten Öffnen nur noch gezielt lesen; in V168 hat das viel Platz gekostet.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; 37 `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V168: **832** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V168 (nichts gelöscht; `git checkout` scheitert deshalb – Dateien aus `git show HEAD:<pfad>` zurückschreiben). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V168 passiert ist

1. **Docs** ohne neue Kommentare. Platzhalter per `AskUserQuestion`: `npm audit` und iPad noch nicht gemacht, Prüfliste „Tests folgen später“.
2. **„Teilen“ (P6):** Enrico verstand die Frage nicht → erklärt; dann „bau es ein und wir gucken“ → Knopf im leeren Tab gebaut, angesehen, Enrico: gehört nicht ins Portal („so denkt man, es wäre das Portal“), „senden“ nicht sinnbildlich. Auswahl: **Kopfleiste rechts**, Name **„Auf anderes Gerät …“**. Ergebnis: Knopf im leeren Tab wieder entfernt; neues Zeichen `toDevice` (icons.ts, Rechner → Telefon) in `.tb-end` vor „Design anpassen“ (`className="tb-design tb-todevice"`, ruft `sendWorkspace`), Tooltip `TRANSFER_TEXT.barTitle`. „An anderes Gerät senden …“ heißt überall „Auf anderes Gerät …“ (terms, help `exportDesks`). Tour „Design“ zielt jetzt auf `.tb-design:not(.tb-todevice)`. Enrico in Chrome geprüft: Datei im Download-Ordner (Chrome am Mac ohne Teilen-Menü) – „ist gut so“.
3. **ES-Zeichen nie hinter Inhalt** (Bild Enrico: leeres Kanban „Vertrieb“, Zeichen scheint durch die Spalten): neues Bauteil `components/FreeMark.tsx` – misst im Elternelement die Unterkante des sichtbaren Inhalts (ohne Flächen ≥ 85 % Höhe) und setzt das Zeichen mittig in die freie Fläche darunter (16 px Abstand, max. 220 px, 42 % Breite), unter 72 px gar nicht. Eingesetzt in leeren Sheets (Pad.tsx, `pad__body`), leerer Notizfläche, leerem Desk (`.empty`, App.tsx) und leerer Projektliste (`.pj__empty`, ProjectCockpit – lag dort unter dem Text). `::before`-Regeln aus V162 entfernt. Enrico: „ist jetzt ok“.
4. **Meldung lief aus dem Fenster** (Bild Enrico, langer Hinweis „Dieser Browser kann nicht direkt …“): `notify` rechnete mit ≤ 74 px Höhe. Jetzt `toastRef` + `useLayoutEffect` nach `notify`: passt der gezeichnete Hinweis nicht unter das Bedienelement, steht er darüber (`flashAt.above`), sonst so tief wie möglich ganz im Fenster. Gilt für alle Meldungen am Ort. Nicht im Browser nachgestellt (Download im Testbrowser nicht auslösbar).
5. Handbuch (Kap. 2, 5, 7, **11 begonnen**, Änderungsverzeichnis), Hilfe, Lastenheft „Gebaut V168“, `APP_VERSION = 'V168'`, Live-Projekt V168 (207 F-Punkte, 3 ersetzt, **137 fertig, 27 teilweise, 40 offen**).

## Offen

- **Erstes Paket V169 – Entscheidungs-Doc „Auf anderes Gerät: Auswahl, was mitgeht“** (Enrico 18:20: „Sollten wir da aber nicht eine Auswahl anbieten, was man alles teilen will?“). Heute: `toTransferFile(ws)` = ganzer Stand; „Desks aus Datei laden …“ **ersetzt alles**. Im Doc klären: (A) wie heute alles, (B) Auswahl beim Weitergeben (Häkchen: Desks/Portale/Layouts · Library · Notizen/Sheets · Projekte · Profil/Begrüßung; ggf. einzelnes Projekt/Sheet), (C) zusätzlich Auswahl beim Laden. Abhängig: Laden muss bei Teil-Dateien **ergänzen statt ersetzen** (Konflikte bei gleichen Ids: neuer gewinnt? Kopie?), Dateiformat (Kennzeichen „Teil“), Abgleich F-169/Gist bleibt ganzer Stand, vorhandenes „Slot als Datei speichern“ (F-158) einordnen, Projekt-Export/Import (7.2) und Rechte F-211 später. Vorschlag zum Mitgeben: B mit Häkchen + Laden ergänzt (gleiche Id: Stand aus der Datei gewinnt, mit „Rückgängig“).
- **ES-Zeichen im leeren Tab fehlte bei Enrico trotz Platz** (Bilder 18:01/18:02, Rad auf „Projekt“ bzw. „Seite“, Portal 51 % × 100 %): oben große leere Fläche, kein Zeichen; im höheren Portal (Bild 18:02 später) war es da. Im Testbrowser nicht nachgestellt (dort sichtbar). Verdacht: `@container (max-height: 300px)` blendet `.esmark--flow` aus bzw. Schrumpfen auf `min-height` – Grenze ist zu grob. Prüfen, ggf. wie `FreeMark` nach freier Fläche entscheiden.
- **`npm audit`** (nur am Mac) und **iPad-Test** – noch nicht gemacht.
- „Abgleich geholt“ am Abgleich-Zeichen nicht im Browser geprüft; Buchstabenreste rechts neben dem Dock (V162) nicht nachvollziehbar; Status-Vermerke älterer „Offen“-Sätze gegen den Code prüfen; Kanban-/To-do-Sheets im Portal mit Datumsfeldern einzeln ansehen.

## Prüfliste für Enrico (zusätzlich zu V77–V167)

- **Leere Sheets, leere Notizfläche, leerer Desk, leere Projektliste:** ES-Zeichen nur in freier Fläche, nie hinter Spalten, Text oder Knöpfen; bei wenig Platz kleiner bzw. weg.
- **Kopfleiste rechts:** Zeichen „Auf anderes Gerät …“ (Rechner → Telefon) vor „Design anpassen“; Tooltip lesbar. In **Safari** öffnet sich das Teilen-Menü (AirDrop aufs iPhone, dort Zahnrad › „Desks aus Datei laden …“), in Chrome Download.
- **Lange Meldung am Knopf** (z. B. Chrome: „Dieser Browser kann nicht direkt …“): steht ganz im Fenster, ggf. über dem Knopf.
- **Zahnrad, Abgleich-Dialog, Hilfe:** überall „Auf anderes Gerät …“ statt „An anderes Gerät senden …“.
- **Leerer Tab bei „Seite“:** wieder nur Adresse · Library · Stapeln · Portal schließen.
- Weiter offen aus V167–V149.

## Browser-Hinweise (V168)

- Eingebauter Browser wurde mehrmals geschlossen (vermutlich beim Wechsel im Seitenfenster) → `browser.tabs.create(…)` neu; Variablennamen nicht wiederverwenden (`p`, `q`, `g`, `h` vergeben).
- Leere Portale: `?test=voll` → „+ NewDesk“ (öffnet im Notizen-Modus) → Rad „Arbeitsweise“ fokussieren, End (Desk) → Rad „Zeigen“ (`[data-w="kind"] [role=slider]`) Home = Seite. Großes Portal: Rad „View“ End = Solo.
- Leeres Kanban: im Notizen-Modus `[aria-label^="Sheet hinzufügen"]` fokussieren, 3× ↓ (Kanban-Board), Enter, Vorlage „Vertrieb“.
- Hinweis „Fokus steht auf rot – Slotmaschine?“ überdeckt Bilder → „Später“.
- Weiter gilt V167/V166 (`setViewportSize` vor dem Ansehen, am Ende `null`).

## Commit-Text V168 (e-sources)

**Summary:** `V168: ES-Zeichen nie hinter Inhalt, „Auf anderes Gerät …“ in der Kopfleiste, Meldungen ganz im Fenster`

**Description:**
```
- ES-Zeichen nur in freier Fläche (Bauteil FreeMark): leere Sheets, Notizfläche, Desk, Projektliste – scheint nie mehr durch Inhalt
- „An anderes Gerät senden …“ heißt „Auf anderes Gerät …“ und hat ein eigenes Zeichen rechts in der Kopfleiste (toDevice)
- Meldungen am Ort bleiben ganz im Fenster – passt ein langer Hinweis nicht unter das Bedienelement, steht er darüber
- „Teilen“ (P6) geklärt: kein Knopf im leeren Tab
- Handbuch (Kap. 11 begonnen), Hilfe, Lastenheft „Gebaut V168“, APP_VERSION V168, Live-Projekt V168, Übergabe V168; Tests 832

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q47ew3wZ5P5EJTJGhb
```
