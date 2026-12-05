# Übergabe V275 → V276 E-Sources

Stand: 05.12.2026 · Chat V275 · Nächster Chat: **V276 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V276 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V275“**, **„Gebaut V274“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**: die 30 bisherigen plus **Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`** – Inhalt lesen, Spalte „Befund Enrico“). Kennungen in einem Schritt: `grep -ohE "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" V189_* V190_* V192_* V195_* V202_* V209_* V210_* V211_* V212_* V215_* V216_* V218_* V222_* V223_* V224_* V225_* V226_* V231_* V234_*` (im Ordner `docs/uebergaben`) plus `2d141367-fad9-4ab4-aa3e-e97179821286`, `f9023c68-2c33-49d2-9750-d01bc0a16683`, `a1559ad3-8709-4c66-8087-308f3f2adfe1`. Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V274. **Neu V275:** Im **verdeckten** eingebauten Browser nimmt die Seite **keinen Fokus** an (`document.hasFocus()` false, auch `el.focus()` und Playwright-`focus()` wirken nicht) – Fokus-Prüfungen gehen nur bei sichtbarem Browser (Enrico muss den Browser-Bereich in der Desktop-App zeigen: Cmd+Shift+B). Messen und Lesen gehen weiter verdeckt. Online-Bau prüfen per WebFetch auf `https://api.github.com/repos/schulzenrico/e-sources/actions/runs?per_page=2&branch=main` (ohne `&branch=main` lieferte WebFetch einen alten Zwischenstand aus dem Zwischenspeicher).
>
> Sonst wie V274: Enricos Daten nicht verändern (Prüfen auf `127.0.0.1`); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V275:** **1477** grün (**120** `*.test.ts`, neu `v275.test.ts` 6), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V275 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare (neueste weiter vom 28./29.11.), Start-Prüfliste V272 – „Befund Enrico“ leer; keine Feedback-Meldungen in E-Sources.
2. **Online:** Bau V274 erfolgreich (Lauf #312 „success“, 13:05 UTC).
3. **Rückgängig in jeder Meldung am Ort führt den Fokus** (`SheetViews.tsx` `NoticeLine`/`useNotice`): `Notice.back` = wer beim Melden den Fokus hatte; Meldungen zu einer Notiz nennen `focus: cardSel(id)` (Kanban 6×, Eisenhower 4×, To-do 2×, „Verschieben nach …“ 2×). `focusAfterUndo` (`keepFocus.ts`) sucht vom Ort der Meldung nach außen: Ziel → vorheriger Fokus → nächste Karte/Zeile → erstes Bedienbare. Gilt damit auch für Sprint, Backlog, Regeln und Kartenknöpfe.
4. **Fokus-Wache überall** (`installFocusGuard`, aufgerufen in `main.tsx`): Knopf hatte den Fokus und ist nach dem Klick gesperrt → nächstes Textfeld (dann Karte, dann Bedienbares); fort → nächste Karte (dann Textfeld, dann Bedienbares); Suche nie über Fenster/Pad (`[role=dialog]`, `.pad`, `.cardwin`, `main`) hinaus. Läuft nach den eigenen Zielen (doppeltes `setTimeout`), greift nur bei verlorenem Fokus. Reine Regeln in `workspace/focusPlan.ts` (`cardSel`, `undoOrder`, `guardTiers`).
5. Im Browser nicht prüfbar (verdeckt, kein Fokus) – in die Prüfliste. Keine neuen Oberflächen/Farben, kein Erklär-Katalog-Eintrag nötig. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V275“ und F-267, APP_VERSION V275, Live-Projekt V275 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen).

## Offen für V276

- **Fokus-Regeln am sichtbaren Browser durchspielen** (Prüfliste 26–28), dazu 21/22 aus V274.
- Rad „Arbeitsweise“ (schnelles Mehrfachdrehen), F-253 Schritt 6 (ruht), Punkte aus V260/V267.

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–25 aus V273/V274, dazu neu:

- 26. Kanban-Board: Karte per Tastatur als erledigt markieren, in der Meldung „Rückgängig“ → die Karte ist zurück und hat den Fokus.
- 27. To-do-Liste: Aufgabe entfernen, „Rückgängig“ → Fokus auf der Zeile dieser Aufgabe.
- 28. Irgendwo „Speichern“ oder „Hinzufügen“ per Tastatur drücken → du kannst sofort weitertippen (Fokus nicht verloren, Tab beginnt nicht wieder oben).
