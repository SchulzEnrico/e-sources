# Übergabe V161 → V162 E-Sources

Stand: 28.11.2026 · Chat V161 · Nächster Chat: **V162 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V162 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V161“** (nach „Gebaut V160“), **F-239** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V161: keine Kommentare. **Erstes Paket V162:** Enricos Rückmeldungen zur Prüfliste V161/V160, Mängel beheben (Funktion vor Design); dann offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V160_…` und unten, kleine Punkte aus `V74_`–`V161_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat.

**Ordner:** In V161 war nur `~/Projects/e-sources` verbunden → in der VM unter `$HOME/mnt/e-sources` (nicht `mnt/Projects/e-sources`). Test-Skript entsprechend: `cd $HOME/mnt/e-sources/web` und `cp $HOME/mnt/e-sources/docs/uebergaben/vitest-ersatz.js …`; sonst wie `V157_Uebergabe_E-Sources.md` (jetzt **36** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V161: **820** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V161 (nichts gelöscht). In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V161 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale: keine neuen Kommentare. In Enricos Startnachricht standen bei `npm audit` und iPad-Test wieder nur die Platzhalter.
2. **Test-Fehler aus V160 behoben:** `gpm.test.ts` zählte noch 203 Live-Punkte – mit F-239 sind es 204.
3. **Rückmeldung Enrico 15:18 (Bildschirmfoto leerer Tab, „Portal 102“):** „Logo größer, Bedienelemente weiter unten, Zahl hinter Portal raus.“
   - `.ppick` hat `container-type: size`; `.esmark--flow` `width: clamp(64px, min(46cqw, 36cqh), 300px)`, `margin-bottom: clamp(4px, 6cqh, 56px)`. Zuerst mit `vh` gebaut – im kleinen Portal war der Abstand dann zu groß, deshalb Containermaße.
   - `workspace.pickName`: „Portal 102“ → „Portal“, eigene Namen unverändert; der gespeicherte Name bleibt (Suche, Durchschalten). Test in `portalShow.test.ts`.
   - Im eingebauten Browser: maximiert 1400×900 Zeichen 265 px, Leiste deutlich tiefer; Portal 246×348 Zeichen 102 px.
4. **Notiz-Tab (alt, `tab.note`)** zeigt jetzt `PortalNote`: dieselbe Kopfzeile wie Sheet/Projekt mit „Andere Auswahl“ (NF-08). **Nicht im Browser geprüft** (im Test gibt es keinen solchen Tab).
5. **Aufgeräumt:** `NewInTab`, `ViewTab` + Texte `NOTE_TEXT.create/createHint/viewSoon/addSoon` entfernt (CSS `.newin*` bleibt, wird von `PortalPick` benutzt).
6. **„mehr“:** Gantt-Summenzeile (`ganttSum`), Einführung Cases (`casesIntro`), Regeln (`rulesIntro`). Nicht im Browser angesehen (siehe Browser-Hinweise).
7. **F-222 nachgeprüft:** „Noch offen“ (Bezüge-Chips, Ziehen, Punkte-Spalten, Tour, E3 im Pad) war längst gebaut – im Lastenheft durchgestrichen.
8. Handbuch V161 (Kap. 1, 2, Änderungsverzeichnis), Lastenheft „Gebaut V161“, `APP_VERSION = 'V161'`, Live-Projekt V161 (207 F-Punkte, 3 ersetzt, 132 fertig, 25 teilweise, 47 offen).

## Offen

- **`npm audit`** und **iPad-Test** weiter offen (Anleitung wie V160: `web` → `npm run dev -- --host`, dann http://192.168.178.126:2910/).
- **Portale:** ob Rad „Sheet“ nach Pad gruppiert werden soll; ob „Teilen“ (P6) mehr meint als Adresse/Library/Stapeln/Schließen; „+ Neue Notiz“ im Notizblock des Portals (legt im Sheet an) – ggf. ausblenden, wenn Enrico „nur zeigen“ strenger meint.
- **Gantt in schmalen Fenstern**, **schmale Formular-Tabellen mit vielen Betragsspalten** – wie V159.
- Lastenheft-Vermerke „Noch offen“ bei älteren Punkten sind teils veraltet (siehe F-222) – bei Gelegenheit gegen den Code prüfen.

## Prüfliste für Enrico (zusätzlich zu V77–V160)

- **Leerer Tab:** ES-Zeichen deutlich größer, Leiste mit Abstand darunter; im kleinen Portal wird beides kleiner, nichts liegt übereinander.
- **Name:** Bei Standardnamen steht nur „Portal“; ein umbenanntes Portal zeigt seinen Namen.
- **Notiz-Tab** (falls du noch Tabs mit einer einzelnen Notiz hast): oben Kopfzeile mit Name und „Andere Auswahl“ → Tab wird leer.
- **Gantt:** Summenzeile oben einzeilig, bei zu wenig Platz „mehr“.
- **Cockpit › Cases** und **Regeln:** Einführung einzeilig mit „mehr“.
- Weiter offen aus V160 (Portale, Stage-Knopf, Formular-Unterschriften, iPad) und V159–V149.

## Browser-Hinweise (V161)

- Der Testmodus startet im **zuletzt gewählten Modus**. Steht er auf „Desk“, fehlt der Knopf „Beispielprojekt …“. `.tb-mode` ist in einem Projekt-Desk das Rad „Arbeitsweise dieses Desks“ – **nicht** der Wechsel Desk/Notizen/Projekte; Home/Umschalt+Klick darauf brachten nichts. Für V162 zuerst den richtigen Modus-Umschalter suchen (evtl. im Überlauf „weitere Elemente“) und hier notieren.
- Nach Änderungen an `.tsx` lud Vite die Seite neu → Testdaten weg (anders als V157).

## Commit-Text V161 (e-sources)

**Summary:** `V161: Leerer Tab mit größerem ES-Zeichen und tieferer Leiste, „Portal“ ohne Zahl, Notiz-Tab mit „Andere Auswahl“`

**Description:**
```
- Leerer Tab: ES-Zeichen größer und mit der Portalgröße wachsend, Leiste mit Abstand weiter unten
- Name im leeren Tab ohne laufende Zahl („Portal 102“ → „Portal“), eigene Namen bleiben
- Alter Notiz-Tab mit derselben Kopfzeile und „Andere Auswahl“ wie Sheet und Projekt
- Unbenutzte Bauteile NewInTab/ViewTab und ihre Texte entfernt
- Gantt-Summenzeile, Einführungen bei Cases und Regeln einzeilig mit „mehr“
- Test zählt 204 Live-Punkte (F-239); Tests 820
- Handbuch V161, Lastenheft „Gebaut V161“ (F-222-Vermerk nachgeprüft), APP_VERSION V161, Live-Projekt V161, Übergabe V161

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q7M4ABZvnSZjLTTkQw
```
