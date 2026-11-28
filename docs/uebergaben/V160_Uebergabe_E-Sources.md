# Übergabe V160 → V161 E-Sources

Stand: 28.11.2026 · Chat V160 · Nächster Chat: **V161 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V161 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **F-239** und **„Gebaut V160“** (nach „Gebaut V159“) und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, **V159 Portale** https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8 sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`. Stand V160: keine Kommentare. **Erstes Paket V161:** Enricos Rückmeldungen zur Prüfliste V160 (Portale, Stage-Knopf) und V159, Mängel beheben (Funktion vor Design); dann offene Punkte unten. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll` + Knopf „Beispielprojekt ‚ColorGentlemen‘ anlegen“, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Enricos Testphase ab 07.12., Termin Fr 04.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report** (Vorlage `docs/Arbeitspakete/Vorlagen/Report_ColorGentlemen_CG-1.pdf`), **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`/`V152_…`/`V156_…`–`V159_…` und unten, kleine Punkte aus `V74_`–`V160_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse in den Chat (unten).

**Tests** (VM ist nach jedem Chat leer – neu anlegen): Befehl wie in `V157_Uebergabe_E-Sources.md` (Testliste aus den Dateien, jetzt **36** `*.test.ts`, neu `portalShow`). Aufruf: Ausgabe in eine Datei schreiben und dann zählen – `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V160: **819** grün. `npx tsc --noEmit -p .` sauber.

**Löschen:** keine Freigabe in V160 (nichts gelöscht). In `Projects/Claude outputs` können weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V160 passiert ist

1. **Docs** K14, F-236, F-232, V156, V159 Portale: keine neuen Kommentare.
2. **F-239 Portale – leerer Tab zeigt statt anzulegen** (Doc V159, Option B, P1–P8, Zusatz ES-Zeichen frei):
   - Datenmodell: `Tab.project` + `Tab.projectView` (gespeichert in `storage.parseTab`, Tab-Name = Projektname in `tabLabel`). `notes.showInTab` / `notes.tabProjectView`, Aktionen `tabShow` / `tabProjectView`. `leaveTab` leert auch Projekt-Tabs und **löscht nie ein Sheet, das in einem Pad liegt** (vorher hätte „Zurück“ ein leeres Board gelöscht). `tabNote` und Link-Ziehen achten auf `tab.project`.
   - `components/PortalShow.tsx`: **`PortalPick`** – ES-Zeichen als eigenes Element oben (`.esmark--flow`, nichts liegt darüber), Name, Leiste `.ppick__bar` mit `ModeWheel` „Zeigen“ (Seite · Notizen · Projekt), „Sheet“ bzw. „Projekt“ + „Ansicht“, Knopf „Zeigen“ (Enter auf einem Rad zeigt auch). Seite: Hinweis + Adresse · Library · Stapeln · Portal schließen (P6). Notizen/Projekt: Hinweis mit „mehr“ + „Notizen-Modus öffnen“ / „Projekt-Modus öffnen“ (P7; Ereignis `esource:deskmode`, App hört darauf). Letzte Wahl je Gerät `esource.portalShow.v1`. **`PortalSheet`** – Sheet mit denselben Bauteilen wie im Pad (`NoteBlock` jetzt exportiert, `TodoSheet`, `KanbanSheet`, `MatrixSheet`) in `.pad.pad--portal`. **`PortalProject`** – `ProjectViewBody` (neu exportiert aus `ProjectCockpit`, dieselben 13 Ansichten, Steckbrief = Blatt `ProjectSheet`) in `.projlayer.pportal`; Rad „Ansicht“ in der klebenden Kopfzeile, je Tab gemerkt; Unterprojekt aus PSP/Gantt öffnet im selben Tab.
   - „Andere Auswahl“ leert den Tab, Fokus aufs Rad. Meldungen „Tab zeigt …“ / „Tab ist wieder leer.“ **am Ort** (Kopfzeile bzw. unter der Leiste, `carryPortalMsg`). `NewInTab` wird nicht mehr benutzt (steht noch in `NoteTab.tsx`).
   - Hilfe „Leerer Tab: Seite, Notizen oder Projekt zeigen“ (Symbol `tab`), „Neue Notiz“ korrigiert (legt im Pad an), Tour-Schritt „Leerer Tab“ (nur wenn sichtbar), Handbuch Kap. 1, 2, 5.
   - Im eingebauten Browser geprüft (`?test=voll`, 1400×900): Seite/Notizen/Projekt-Leiste, Steckbrief, Formulare, Gantt, Eisenhower-Matrix im Tab, Leeren, Meldungen; schmales Portal 270 px: ES-Zeichen frei, Leiste bricht um.
3. **Stage-Knopf (Enrico 14:53: Bezeichnung nicht lesbar, soll immer wie helles Glas aussehen):** `.win__stagebtn` in jedem Design und Zustand helles Glas, dunkle Schrift „Stage“ + Scheinwerfer (Wort jetzt immer dabei), aktiv mit Akzentring und Leuchten; Kontrastmodus mit Systemfarben. Bewusst starker Selektor (5× Klasse), weil die Kopf-Knopf-Haptik V92/V93 ihn sonst dunkel färbt. Sichtbarkeit unverändert: Main Stage immer, sonst bei Hover/Fokus. Im Browser gesehen.
4. **Offen aus V159 erledigt:** Grafik-Unterschriften in Formularen (`figcaption` unter der Grafik, z. B. 12.1, 15.1) einzeilig mit „mehr“ (`MoreLine` store `formFigCaption`).
5. Handbuch V160, Lastenheft F-239 + „Gebaut V160“, `APP_VERSION = 'V160'`, Live-Projekt V160 (207 F-Punkte, 3 ersetzt, 132 fertig, 25 teilweise, 47 offen).

## Offen

- **`npm audit`** und **iPad-Test**: In Enricos Startnachricht V160 standen wieder nur die Platzhalter „[hier einfügen]“. Einordnung `npm audit` wie V157 (Paged.js bringt `@babel/polyfill`, `core-js` 2 u. a. mit). iPad-Anleitung:
  1. Mac: im Ordner `e-sources/web` → `npm run dev -- --host` (läuft schon einer: erst Ctrl+C)
  2. iPhone/iPad im selben WLAN
  3. Antippen: http://192.168.178.126:2910/ (Adresse kann sich ändern → steht bei „Network:“)
  Erst nach Rückmeldung ggf. `server.host: true` fest in `vite.config.ts`.
- **Portale – Feinschliff nach Enricos Blick:** Größe/Deckkraft des ES-Zeichens im leeren Tab (`.esmark--flow`: clamp(56px, min(30 %, 22vh), 170px), 0,32); ob Rad „Sheet“ nach Pad gruppiert werden soll; ob „Teilen“ in P6 etwas anderes meint als Stapeln/Schließen (gebaut: Adresse, Library, Stapeln, Schließen); Tabs mit einzelner Notiz (`tab.note`, alt) zeigen weiter `NoteTab` – ggf. auch „Andere Auswahl“ dort.
- **Notizblock im Portal:** „+ Neue Notiz“ im Notizblock legt die Notiz in diesem Sheet an (wie im Pad, gleicher Aufbau). Falls Enrico „nur zeigen“ strenger meint: Knopf im Portal ausblenden.
- **`NewInTab`/`ViewTab`** in `NoteTab.tsx` sind jetzt unbenutzt – bei Gelegenheit entfernen.
- **Gantt in schmalen Fenstern**, **schmale Formular-Tabellen mit vielen Betragsspalten**, weitere `MoreLine` (Gantt-Summe, Cases/Rules-Intros) – wie V159.

## Prüfliste für Enrico (zusätzlich zu V77–V159)

- **Leerer Tab:** Tab ohne Seite → oben das ES-Zeichen frei, darunter Portalname und Leiste; nichts liegt über dem Zeichen – auch in kleinen Portalen.
- **Rad „Zeigen“:** Zeiger drauf und scrollen bzw. Pfeile → Seite · Notizen · Projekt; bei „Seite“ Knöpfe Adresse, Library, Stapeln, Portal schließen.
- **Notizen:** Rad „Sheet“ → ein Board wählen → „Zeigen“ (oder Enter) → Board erscheint wie im Pad, Meldung „Tab zeigt …“ oben im Tab; Karte bearbeiten → im Pad gleich geändert.
- **Projekt:** Projekt + Ansicht wählen → „Zeigen“ → Ansicht wie im Projekt-Modus; oben Rad „Ansicht“ wechselt (Formulare, Gantt …); nach Neuladen steht der Tab auf derselben Ansicht.
- **„Andere Auswahl“:** Tab wird leer, Meldung „Tab ist wieder leer.“ unter der Leiste; das Board ist im Pad weiter da.
- **„Notizen-Modus öffnen“ / „Projekt-Modus öffnen“** wechseln den Modus.
- **Stage-Knopf:** im Portal-Kopf helles Glas, „Stage“ gut lesbar – auf der Main Stage mit Ring und Leuchten, sonst beim Drüberfahren.
- **Formulare:** Unterschrift unter einer Grafik (z. B. 12.1 AP-Statusbericht) einzeilig mit „mehr“.
- **iPad:** Adresse oben öffnen, Leiste im leeren Tab per Touch bedienen.
- Weiter offen aus V159/V158/V157/V156/V155/V154/V153/V152/V151/V150/V149.

## Browser-Hinweise (V160)

- Nach Änderungen an `.ts`-Dateien unter `workspace/` (z. B. `terms.ts`) lädt Vite die Seite neu → Testdaten weg: `?test=voll`, Rad Modus auf „Projekte“ (Pfeil links vom Desk), Knopf „Beispielprojekt „ColorGentlemen“ anlegen“, zurück auf „Desk“ (Taste Ende auf `.tb-mode`).
- **Leerer Tab im Test:** Alle Portale haben 9 Tabs (Neuer Tab gesperrt), Stapeln steckt im Überlauf. Portal `p-H-1-1` hat aber leere Tabs „Neuer Tab“: per `evaluate` den `[role="tab"]` mit „Neuer Tab“ anklicken und `button[aria-label="Maximieren"]` – dann ist `.ppick` sichtbar.
- Leiste: `.ppick__bar [role="slider"]` (0 = Zeigen, 1 = Sheet bzw. Projekt, 2 = Ansicht), Knopf `.ppick__go`; im Projekt-Tab Rad `.pportal__head [role="slider"]`, zurück `.pportal__back`.

## Kleine Punkte

- `ProjectViewBody` zeigt beim Steckbrief nur das Blatt (`ProjectSheet`), nicht den Info-Kasten mit Umbenennen/Löschen/Export – das bleibt im Projekt-Modus.
- Projekt-Kanban im Portal bekommt `desk=""` (Main Desk) für neue Pads aus dem Board.
- Offen aus V158: Inhaltsverzeichnis im Bericht 2 Seiten bei 53 Einträgen; Eisenhower 15.2 Alt+Pfeile vs. Sheet Alt+↑/↓ (NF-08); „Starttermin: gespeichert.“ in der Testbelegung; „nach unten verschoben“ klein; zwei Meldungen beim Bild-Einfügen.

## Commit-Text V160 (e-sources)

**Summary:** `V160: Portale zeigen Notizen und Projekte (leerer Tab mit Leiste unter dem ES-Zeichen), Stage-Knopf aus hellem Glas`

**Description:**
```
- Leerer Tab legt nichts mehr an, er zeigt: ES-Zeichen frei oben, darunter Leiste wie die Kopfleiste mit Rad „Zeigen“ (Seite · Notizen · Projekt)
- Notizen: vorhandenes Sheet/Board aus den Pads im Tab, mit denselben Bauteilen wie im Pad; leere Boards aus Pads werden beim Leeren nie gelöscht
- Projekt: Projekt + Ansicht (Steckbrief, Formulare, Gantt …) im Tab wie im Projekt-Modus, Ansicht je Tab gemerkt
- Seite: Adresse, Library, Stapeln, Portal schließen; „Notizen-Modus öffnen“ / „Projekt-Modus öffnen“ statt Anlegen
- „Andere Auswahl“ leert den Tab; Meldungen am Ort
- Stage-Knopf immer helles Glas mit lesbarer Schrift „Stage“, aktiv mit Akzentring
- Grafik-Unterschriften in Formularen einzeilig mit „mehr“
- Hilfe „Leerer Tab“, „Neue Notiz“ korrigiert, Tour-Schritt, Handbuch V160 (Kap. 1, 2, 5)
- Tests 819 (portalShow); Lastenheft F-239 + „Gebaut V160“, APP_VERSION V160, Live-Projekt V160, Übergabe V160

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q6ZU1eVTBgpSW3Rcm1
```
