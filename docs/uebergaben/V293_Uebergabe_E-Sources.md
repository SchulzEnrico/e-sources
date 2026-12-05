# V293 – Übergabe E-Sources

Stand: 05.12.2026 · Chat V293 · Nächster Chat: **V294 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V294 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V293“**, **F-273**, **F-221** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V292_Uebergabe_E-Sources.md` (32 Docs, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V245, V247, V272, V282). Doc V272 Start-Prüfliste, Knoten `6b68f17f-6a96`: **jetzt 90 Punkte**, Tabelle `memxwjne4af.2224`, **rev 26** (ist die rev unverändert, ist „Befund“ leer). Doc V282 Knoten `49709289-ad07` (rev 6). Stand V293: alle 32 ohne neue Kommentare, „Befund Enrico“ leer. **Feedback** lesend wie V292 (`…feedback`, Ergebnis V293: `null`; eine Prüfmeldung wurde angelegt und wieder entfernt).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12.** Schwerpunkt **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„So automatisiert wie möglich“**; eingebauter Browser: `browser.show()` ging in V293 (`true`) – Kontrast-Messer misst nur sichtbar. **„Wir bauen nach deinen Vorschlägen.“** Nicht nach einem neuen Wunsch fragen.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback, Docs V272 und V282) – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer (`await import('/scripts/kontrastMesser.js')`, `darstellung(t)`, `messen(el)`, 15 Darstellungen). **Danach (Funktion vor Design)** „Offen für V294“. Online-Bau von V293 auf https://github.com/SchulzEnrico/e-sources/actions lesen wie in V292 (Zeile mit „V293“).
>
> **Prüfliste (F-269):** neue Punkte ans Ende von `PRUEFLISTE` in `web/src/workspace/pruefliste.ts` (**hinter 90**, Nummern nie wiederverwenden; ☑/↗ mit U+FE0E) **und kurz ins Doc V272** (Zeile per `insert` `side: "end"` an `memxwjne4af.2224`, `as: "blocks"`, vier Zellen, vierte leer; Kopf per `find` „(1–90)“ und „(V293) “ ersetzen, `replace` mit `with: {as: "text", from: {kind: "inline", content: …}}`). `PRUEF_REV` = 4.
>
> **Werkzeuge** wie V292 (Test-Gerüst V157 + `timeout 178` + `KEEP`-Zeile V279; Übersetzen im Ordner **`web`** mit `node $HOME/tp.js` – im Ordner `src` schlägt es fehl). Liste jetzt **138** Dateien: erste Hälfte `head -69`, zweite `tail -n +70`. Typprüfung `timeout 175 npx tsc --noEmit -p .`. Prüfen ohne sichtbaren Browser wie V292; Aufgabe als Kartenfenster öffnen: `window.dispatchEvent(new CustomEvent('es-note-open', {detail: id}))` (Testaufgabe „BAFA anrufen“ `0770ad55-ffcb-4178-85f0-e4428f7d2dde`). Feedback öffnen: Maus über ein Element (`hover`), dann `Alt+f`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>`, `gpm.test.ts` Z. 761 (237 / 241); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V293:** **1662** grün (**138** `*.test.ts`, neu `v293.test.ts` 21), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert (gezeigte Stelle als `place.spot`).

## Was in V293 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer (V272 rev 23), Doc V282 rev 6, Feedback `null`. **Online:** Bau V292 erfolgreich (Lauf #330, 1 min 52 s).
2. **F-273 – Herkunft im Kartenfenster:** Oben unter der Kopfzeile der Knopf „↗︎ Aus der Notiz „…““ (`SheetViews.tsx` `CardWindow`, `.cardwin__from`/`.cardwin__frombtn`) – schließt die Karte und öffnet die Notiz über `NOTE_OPEN_EVENT`. Aussehen aus der allgemeinen Knopf-Regel des Kartenfensters (V131/V262). **Filter „Alle Aufgaben“** findet auch über den Titel der Herkunfts-Notiz (`taskList(…, fromOf)`, `noteTasks.originTitle`); Platzhalter nennt „Notiz“.
3. **Fund beim Prüfen – Regel „Ein Fenster über dem Desk ist in jedem Desk sichtbar“:** `.area.is-notes`/`.is-projects > :not(…) { visibility: hidden }` verbargen das Kartenfenster (Verweis öffnete unsichtbar, Fokus darin). Markierung `desk-over` (Kartenfenster), alle drei Verbergen-Regeln nehmen `:not(.desk-over)` aus; Test sperrt neue Regeln ohne.
4. **F-221 Feedback (Enrico 21:21 + 21:22):** **Pflichtfelder** beim schnellen Erfassen (`feedback.MUST`, `mustOf`, `mustMissing`): Fehler – was passiert, erwartet, Schweregrad (Rad mit „offen“ = nicht gewählt); Wunsch – was fehlt, Ziel; Frage – was unklar; Lob – nur Titel; Stern, Hinweis am Feld, Fokus ins erste leere Feld. **„Stelle zeigen …“** (`components/FeedbackSpot.tsx` `SpotPick`, nutzt `pick`/`visibleRect` aus `ExplainMode.tsx`): Dialog schließt kurz (`pickingRef` verhindert das Schließen des Formulars), Klick löst nichts aus, Name → `place.spot`, Fokus zurück auf den Knopf. **„Deine letzten Schritte“** (`workspace/feedbackTrail.ts` rein; Aufzeichnung `startTrail()` in `main.tsx`): nur Namen von Bedienelementen und Esc/Enter/Kürzel, höchstens 10 aus 3 Minuten, bei Fehler mit Haken → `steps`. Fenster setzt sich per `ResizeObserver` neu.
5. **Fund beim Messen – Regel „Ein Fenster liegt auf der Fensterfarbe, nie auf dem Schreibtisch“:** Feedback-Fenster u. a. auf `--bg` → in 11 Retro-Designs 1,0–2,4 : 1. Eine Regel `:root[data-theme]:not(light, dark, terminal) :is(dialog.fbq, dialog.inkdlg, .tour__card, .zoompanel, .greeting, .update) { background: var(--panel) }`; Test sperrt neue `--bg`-Fenster. Gemessen: Herkunftsknopf und Feedback-Fenster (mit Hinweisen, Stelle, Schritten) in allen 15 Darstellungen fehlerfrei.
6. Prüfpunkte **85–90**, Doc V272 (rev 26), Handbuch (Kap. 5 zwei Punkte, Kap. 9 vier Absätze, Änderungsverzeichnis), Hilfe „Aufgaben und Task Desk“ (de/en), Erklär-Katalog `cardFrom`, `fbSpot`, `fbSteps` (de/en), Lastenheft F-273/F-221 und „Gebaut V293“, APP_VERSION V293, Live-Projekt V293.

## Offen für V294

- Rückmeldung zu V287–V293.
- Fokus-Prüfungen im sichtbaren Browser (Punkte 79, 81, 82, 85, 88); `.tdk__from` und Kalender `.clk-item--again` in 15 Darstellungen messen (Task Desk hier über Projekt-Filter nicht erreichbar).
- Feedback weiter (Vorschlag): Feedback-Karte (Stufe 2) markiert die Pflichtfelder ebenfalls mit * und „Noch offen“ nennt sie zuerst; gezeigte Stelle beim Öffnen der Karte am Bildschirm kurz hervorheben, falls das Element noch da ist („Stelle zeigen“ rückwärts).
- Andere Fenster prüfen, ob sie in Retro-Designs auf `--bg` liegen, ohne die Klasse `background: var(--bg)` zu tragen (z. B. eigene Hintergründe per Verlauf).
- F-271: Ende einer Serie – erst nach Enricos Rückmeldung. Doc V272 Punkte 1–65 bei Gelegenheit an `pruefliste.ts` angleichen.
- Fragen an Enrico (so lassen): „+“ im neuen Tab immer mit Adresszeile? „Prüfliste Testphase“ als Ziel in „Punkte als Aufgaben“ ausnehmen?
- F-268 Graph später; F-253 Schritt 6 ruht.
- Testdaten auf localhost: „Prüfnotiz Punkte“ (`pruef-punkte-v289`), „BAFA anrufen“, „Angebot vergleichen“, „Notizblock 2.docx“, „Notizblock 2 2.docx“, „Kanban-Board.docx“ – dürfen weg.

## Prüfliste für Enrico

In E-Sources: Task Desk › „Prüfliste Testphase“ (90 Punkte). Befunde ins Doc **„V272 – Start-Prüfliste“** (Spalte „Befund Enrico“) oder über Feedback (Alt/⌥+F). Neu: **85** Herkunft im Kartenfenster · **86** Verweis in jedem Desk sichtbar · **87** Feedback-Pflichtfelder · **88** Stelle zeigen · **89** Letzte Schritte · **90** Feedback-Fenster in Retro-Designs lesbar.
