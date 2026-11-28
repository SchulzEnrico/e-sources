# Übergabe V172 → V173 E-Sources

Stand: 28.11.2026 · Chat V172 · Nächster Chat: **V173 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V173 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V172“** (vor „Gebaut V171“), **F-242**, **F-241**, **F-240**, **F-239**, **F-214** und **F-227** (Handbuch). Docs K14 https://claude.ai/artifact/4u9FXZYv8BKUVC2VqzQ5Wy, F-236 https://claude.ai/artifact/HfV14fYQiE26JdKwsMQnGP, F-232 https://claude.ai/artifact/FJY3u5QVqoNtku1MhNDhKn, V156 https://claude.ai/artifact/F7iBBE93raKoH4eGpZVQep, V159 Portale https://claude.ai/artifact/VWfLCHtfkeR7oKv9jjRRT8, V169 Auf anderes Gerät https://claude.ai/artifact/FzugfGCevKWd3wAByum4xu, **V171 Leere Pads https://claude.ai/artifact/YAgec86f9vDTvjWcprvJSD** sind entschieden – nur auf neue Kommentare prüfen: Docs `query` mit `container {kind: project, id: <Slug aus dem Link>}`, **`object: "utterance"`**, `payload {under: {object: file, id: <Tab-Id>}}`. Tab-Ids: K14 `0bcc4a34-acc2`, F-236 `a8d6803d-5122`, F-232 `46a5e669-c1bd`, V156 `f5a6eb8d-75bd`, V159 Portale `ff01c696-81db`, V169 `5cc218f2-9ce7`, **V171: Body-Knoten `2a763478-288f`** (`under: {object: node, id: "2a763478-288f"}`, Doc-Slug `fc656d33-7cb6-4edf-94c3-10e2758bb712`). Stand V172: alle Kommentare beantwortet. **Stehen in Enricos Startnachricht Platzhalter, gleich mit `AskUserQuestion` abfragen** – in einfachen Worten. `npm audit` und iPad-Test macht Enrico erst ab 07.12. **Erstes Paket V173:** Enricos Prüfung am iPhone der V172-Punkte (Worte im aufgeklappten Überlauf, ein Pad füllt den Desk, Rad „Pad“) aufnehmen; dann übrige offene Punkte (unten), Funktion vor Design. Enricos Daten nicht verändern: nur ansehen bzw. mit `?test=voll`, nicht auf „Bericht“ klicken. **In jedem Chat vor der Übergabe:** `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`. Termin Fr 04.12., Testphase ab 07.12. **Prüfdateien (F9) erst ab 07.12.** Leitlinien: **Rangfolge 1. IPMA ICB4, 2. MS Project/iTaskX/Trello, 3. unsere Sicht**, **Dokumente wie im Report**, **Funktion vor Design**, **Texte in Grafiken nie über Feldränder**, **in Zellen immer alles lesbar (global)**, **Meldungen am Ort**, **ES-Zeichen nie hinter Inhalt** (`FreeMark`, `FlowMark`, neu `FreeArea`), NF-08, F-231. Arbeitsregeln und Technik `V61_Uebergabe_E-Sources.md` (+ Nachtrag), Umschalt-Rad `V83_…`, Browser-Hinweise `V150_…`–`V172_…`, kleine Punkte aus `V74_`–`V172_…` gelten weiter. **Handbuch** bei jeder Änderung mitführen. **Dashboards** zählen wie V127. Am Ende nach dem Begrüßungstext den **Projektstand** als Textbaustein. **iPhone/iPad:** wenn Enrico auf Geräten testen soll, immer eine kurze Anleitung mit anklickbarer Adresse (http://192.168.178.126:2910/) in den Chat. **Chat-Platz:** `tabs.create` druckt einen riesigen Snapshot – nur einmal öffnen, dann gezielt lesen.

**Ordner:** `~/Projects` verbunden → in der VM `$HOME/mnt/Projects/e-sources`. Test-Skript wie `V157_Uebergabe_E-Sources.md` (Zeilen 11–17) (VM ist nach jedem Chat leer – `$HOME/vt2` neu anlegen; **40** `*.test.ts`). Aufruf: `timeout 175 bash $HOME/vt2/run.sh > $HOME/vt2/last.txt 2>&1; grep FAIL $HOME/vt2/last.txt; grep grün $HOME/vt2/last.txt | awk '{s+=$1} END{print s}'` mit `timeout_ms: 180000`. Tests V172: **849** grün (40 `*.test.ts`, neu `ovfLabel.test.ts`). `npx tsc --noEmit -p .` sauber.

**PDF eines Docs ablegen (neu V171):** Export als PDF ist inline zu groß. Weg: Docs `export` mit `format: markdown` → Base64 per Heredoc in der VM dekodieren → `pandoc doc.md -o doc.docx` → `soffice --headless --convert-to pdf doc.docx` → nach `docs/Arbeitspakete/`.

**Löschen:** keine Freigabe in V171. In `Projects/Claude outputs` können weiter weg: `toc-02.png`, `toc-03.png`, `v158-ref-03.png`, `v158-cg-logo.png`.

## Was in V172 passiert ist

1. **Docs** ohne neue Kommentare; Platzhalter abgefragt: Prüfliste V171 „Alles ok“.
2. **F-242 (Enrico 20:05, iPhone-Bildschirmfoto der aufgeklappten Kopfleiste: „Das versteht so keiner“):** jede senkrecht aufgeklappte Leiste außer dem Pad-Kopf (der hat seit V171 eigene Worte) zeigt neben jedem Symbol den Namen. Technik: `useOverflow` (components/Overflow.tsx) setzt bei `open && tight && vertical` am Knopf (`labelTarget`: Kind selbst oder erster Knopf darin) `data-ovf-label` = `shortLabel(aria-label || title)` (`workspace/ovfLabel.ts`, +2 Tests); Knöpfe mit lesbarem Text bleiben; CSS am Ende von App.css (`[data-ovf-label]::after { content: attr(…) }`, versteckte `.tb-label` sichtbar, `.menu:has(.tb-label) > button` als Zeile, ☰ ▾ „Leiste schließen“).
3. **Smartphone-Notizen-Modus (V75 D12):** auf dem Telefon immer Solo mit dem obersten Pad (`noteViewTree`: `nv = phone ? 1 : notesView`, Start immer beim obersten Pad); ab zwei Pads Rad **„Pad“** an der Stelle von View (`tb-padwheel`, `PHONE_PAD_TEXT` in terms.ts, `padRaise` + Ansage). Baum/Anordnung unverändert. Im eingebauten Browser 390 × 844 geprüft: Pad 374 × 747, Rad wechselt Notizblock 2 → Notizblock; Kopfleiste offen mit allen Worten.
4. Hilfe `phonePad` (Symbol `note`), Handbuch Kap. 1 + Verzeichnis, `APP_VERSION = 'V172'`, Lastenheft „Gebaut V172“ + F-242, Test Live-Projekt **207** F-Punkte, Live-Projekt V172 (210 F-Punkte, 3 ersetzt, 140 fertig, 27 teilweise, 40 offen). Tests 849.

## Offen

- **Am Gerät prüfen (Enrico):** Worte im aufgeklappten Überlauf (Kopfleiste), ein Pad füllt den Desk, Rad „Pad“.
- Rad „Pad“ zeigt in der zugeklappten Kopfleiste nur den Drehknopf ohne Namen (Name im Tooltip/Bildschirmleser und im aufgeklappten Überlauf) – ggf. sichtbar beschriften, wenn Enrico es vermisst.
- Auf dem Telefon steht „NewSlot“ weiter in der Kopfleiste, obwohl dort nur der Notizen-Modus gilt – prüfen, ob ausblenden.
- Leere Kanban-Fläche: unter der Leiste „Art …“ scheint der waagerechte Rollbalken durch (rein optisch).
- F-240 Teil-Datei nur durch Tests geprüft; „Abgleich geholt“ nicht im Browser; `npm audit` und iPad-Test ab 07.12.

## Prüfliste für Enrico (zusätzlich zu V77–V171)

- **iPhone, Kopfleiste:** ☰ ▾ antippen → neben jedem Symbol steht sein Name (Pad, Launcher, NewSlot, Notizen & Aufgaben, Feedback, Hilfe, Einstellungen, Leiste schließen). Tippen auf das Wort wirkt wie aufs Symbol.
- **iPhone, Notizen:** immer nur ein Pad auf dem ganzen Desk. Mit zwei oder mehr Pads: Rad „Pad“ (vorn in der Kopfleiste bzw. im Überlauf) antippen → das nächste Pad füllt den Desk.

## Commit-Text V172 (e-sources)

**Summary:** `V172: Worte neben Symbolen in aufgeklappten Leisten (F-242), Telefon: ein Pad füllt den Desk mit Rad „Pad“`

**Description:**
```
- Senkrecht aufgeklappte Leisten (Kopfleiste, Portal-Kopf, Ansichts-Köpfe) zeigen neben jedem Symbol seinen Namen; Tippen aufs Wort wirkt wie aufs Symbol (F-242, Enrico iPhone 20:05)
- Smartphone im Notizen-Modus: immer ein Pad auf dem ganzen Desk statt zwei schmaler Pads; Rad „Pad“ an der Stelle von View wechselt zwischen den Pads
- Hilfe „Pad wechseln auf dem Smartphone“, Handbuch Kap. 1, Lastenheft „Gebaut V172“/F-242, APP_VERSION V172, Live-Projekt V172, Übergabe V172; Tests 849

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Thf8Q4mYjE3zeRjMYp9Zu7
```
