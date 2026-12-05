# Übergabe V274 → V275 E-Sources

Stand: 05.12.2026 · Chat V274 · Nächster Chat: **V275 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V275 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V274“**, **„Gebaut V273“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**: die 30 bisherigen plus **Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1`** – dort trägt Enrico in der Spalte „Befund Enrico“ direkt ein, also auch den Inhalt lesen, nicht nur Kommentare). Feedback in E-Sources nur lesend prüfen: im eingebauten Browser eine reine Datei-Seite auf `localhost` öffnen (z. B. `http://localhost:2910/scripts/kontrastMesser.js`) und dort `JSON.parse(localStorage.getItem('esource.workspace.v8')).feedback` lesen – die App selbst nicht starten.
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten, neue Oberflächen gleich in allen 15 Darstellungen messen. Neue Funktionen in den Erklär-Katalog (`explain.ts` + `terms.ts`/`terms.en.ts`). **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V272 (Test-Gerüst `$HOME/vt2`: `sed -n 11,17p docs/uebergaben/V157_Uebergabe_E-Sources.md > $HOME/s.sh; bash $HOME/s.sh`, dann `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`). **Messen geht jetzt auch bei verdecktem Browser** (V273 geprüft: `requestAnimationFrame` läuft, `document.visibilityState` = visible) – Helfer: `L.THEMES` ohne „system“, je Darstellung `m.darstellung(id)` (mit `Promise.race` 4 s Zeitgrenze) und `m.messen(el,{max:400})`. Der Messer liest nur Textknoten – Werte in Eingabefeldern gesondert prüfen (Probe-`span` mit Schrift/Farbe/Grund des Felds). Rad „Arbeitsweise“ im verdeckten Browser: fokussieren, `Home`/`ArrowRight`, **Enter**, dann auf `main.area.is-tasks` warten (Wert springt erst nach dem Einrasten). Leerer Testzustand: `http://127.0.0.1:2910/?lang=de` (Prüfdaten „Prüfnotiz Dokumente“, zwei Prüfdokumente; dort ist „Details“ zurzeit zugeklappt).
>
> Sonst wie V272: Enricos Daten nicht verändern; vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V274:** **1471** grün (**119** `*.test.ts`, neu `v274.test.ts` 7), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V274 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare (neueste weiter vom 28./29.11.), Start-Prüfliste V272 – Spalte „Befund Enrico“ leer; keine Feedback-Meldungen in E-Sources (`feedback` fehlt im Speicher).
2. **Online:** Bau V273 erfolgreich (GitHub Actions „success“, 12:50 UTC). Prüfen ging per WebFetch auf `api.github.com/repos/schulzenrico/e-sources/actions/runs` (die VM hat kein Netz).
3. **Regel „Esc schließt nur die innerste Ebene“ überall** (`escLayer.ts`): Kartenfenster (`SheetViews.tsx` `CardWindow`), Pad-Kopf (`Pad.tsx`), Pad im Vollbild (`WorkPad.tsx`), Zoom-Leiste (`PanelFrame.tsx`) prüfen `escClosesLayer` bzw. `defaultPrevented` und setzen selbst `preventDefault`. **Neu `escForLoose`** für Ebenen, die ohne Fokus offen sein können: Überlauf-Leiste (`Overflow.tsx`: Einfang-Phase nur mit Fokus innen, sonst normale Phase und nur ungenommenes Esc) und Hinweis der Sprach-Eingabe (`PadFooter.tsx`: laufende Eingabe zuerst, Hinweis zuletzt). Notiz mit offener Rückfrage nimmt Esc auch bei Fokus in der Schreibfläche und setzt den Fokus auf die Rückfrage; Rückfrage-Knöpfe setzen `preventDefault`. `PicView`/`ShowMe` sind selbst oberste Ebene – bleiben in der Einfang-Phase.
4. **Regel „Fokus geht nie verloren“** (`components/keepFocus.ts`): Speichern → Schreibfläche, Verwerfen → „Rückgängig“ in der Meldung, Rückgängig → Schreibfläche (vorher Body). Im Browser geprüft.
5. **„Neue Notiz zu dieser Seite“ als Entwurf** (`noteForPage` mit `unsaved: true`, wie `padNote`/`padOpen`); leer verschwindet sie beim Schließen still (die Seite als Quelle zählt nicht als Inhalt).
6. **Source Desk: schon offene Notiz sichtbar** (`pads.ts` `openNoteInPad`): mit Bereich zählen nur dort sichtbare Pads; sonst neues bzw. oberstes schwebendes Pad. Ohne Bereich (Notes & Docs, Task Desk) unverändert.
7. **Kartenfenster-Höhe geprüft:** wächst mit langem Text bis zur vollen Höhe (820 von 856 px), erst dann rollt der Text – nichts zu ändern.
8. Keine neuen Oberflächen/Farben – keine Messung nötig, kein neuer Erklär-Katalog-Eintrag. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V274“ und F-267, APP_VERSION V274, Live-Projekt V274 (235 F-Punkte, 187 fertig, 18 teilweise, 26 offen; `gpm.test.ts` Z. 761 unverändert **231 / 235**).

## Offen für V275

- **Andere `NoticeLine`-Meldungen** (Sheets, Kanban, Board): „Rückgängig“ verschwindet nach dem Klick – Fokus dort noch nicht mit `keepFocus` geführt (Ziel je Ort wählen, z. B. die Karte).
- Weitere Knöpfe, die sich nach dem Klick selbst sperren (z. B. „Speichern“ in Dokument, Projekt-Formularen) – mit `keepFocus` durchgehen.
- Überlauf-Leiste und Sprach-Hinweis im Browser noch nicht durchgespielt (nur Tests) – siehe Prüfliste 21/22.
- Rad „Arbeitsweise“ (schnelles Mehrfachdrehen), F-253 Schritt 6 (ruht), Punkte aus V260/V267.

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), Punkte 18–20 aus V273, dazu neu:

- 21. Schmales Portal, Leiste per Maus aufklappen („»“), in eine Notiz klicken und Esc → die Notiz-Ebene reagiert zuerst, die Leiste schließt erst danach.
- 22. Task Desk › Aufgabe öffnen, Text ändern, Esc (Rückfrage erscheint), in die Schreibfläche klicken, Esc → Fenster bleibt, Fokus springt zur Rückfrage.
- 23. In der Notiz „Verwerfen“ → Fokus auf „Rückgängig“; Enter → Text wieder da, Fokus in der Schreibfläche.
- 24. Source Desk › Notizen der Seite › „Neue Notiz zu dieser Seite“ → Entwurf mit „Speichern“; leer schließen → Notiz ist wieder weg.
- 25. Notiz in Notes & Docs im Pad offen lassen, in den Source Desk wechseln und dieselbe Notiz über die Suche öffnen → erscheint in einem schwebenden Pad neben der Seite.
