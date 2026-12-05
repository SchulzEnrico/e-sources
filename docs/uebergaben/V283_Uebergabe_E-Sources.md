# Übergabe V283 → V284 E-Sources

Stand: 05.12.2026 · Chat V283 · Nächster Chat: **V284 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V284 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V283“**, **F-268** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V282_Uebergabe_E-Sources.md` – weiter **32 Docs** (Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md` plus Doc V282 `5a1a7853-2e38-4010-8ea0-2c33901dc692`; dort jetzt in „Antwort Enrico“ „Vorschlag – gebaut V283“ – neue Kommentare dazu sind Rückmeldung zu F-268). Abfrage je Doc `query` mit `container: {kind: "project", id}`, `object: "utterance"`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen: Knoten `6b68f17f-6a96`, Spalte „Befund Enrico“. Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback` – den Tab mit `browser.tabs.create('about:blank')` öffnen und dann `goto`, sonst druckt er die ganze Datei).
>
> **Enrico 05.12.: Heute (Sa) und morgen (So) so viel wie möglich bauen; Testphase in Teilen morgen, ab Montag 07.12. weiter.** Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht. **„Du sollst so automatisiert laufen wie möglich“:** nicht fragen, wo es nicht nötig ist; den eingebauten Browser für Fokus-Prüfungen selbst mit `browser.show()` nach vorn holen. **„Wir bauen nach deinen Vorschlägen.“**
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Docs V272 und V282) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** „Offen für V284“. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V282 (Test-Gerüst aus V157 + `timeout 178` + `KEEP`-Zeile aus V279, Übersetzen mit `node $HOME/tp.js`), Liste jetzt **128** Dateien: erste Hälfte `head -64`, zweite `tail -n +65`. Neu V283: **Verweise** liegen in `workspace/noteRefs.ts` (reine Rechnungen, testbar) und `noteDoc.ts` (`REF_RE`, `refsPlain`); Ausgaben, die Notiztext ausgeben, immer über `refsPlain` (Regel „Ausgaben zeigen Titel, nie Kennungen“). Playwright: `keyboard.press('[')` tippt im Editor nichts – für „[[“ `keyboard.insertText`. Vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **232 / 236**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V283:** **1527** grün (**128** `*.test.ts`, neu `v283.test.ts` 11), Typen der geänderten Dateien sauber. Dateiformat unverändert (Verweise stehen im Notiztext).

## Was in V283 geschah

1. **Docs geprüft:** alle 32 ohne neue Kommentare, „Befund Enrico“ leer, Doc V282 ohne Antwort; keine Feedback-Meldungen. **Online:** Bau V282 erfolgreich (Lauf #320, 1 min 36 s).
2. **F-268 Notizen verknüpfen gebaut** (Doc V282 Option B, V1–V7, nach Enricos „Wir bauen nach deinen Vorschlägen“; Antworten im Doc vermerkt): „[[“ bzw. Knopf „Verweis“ → Auswahl am Ort (Notizen/Dokumente getrennt, „Neue Notiz ‚…‘ anlegen“), Chip mit aktuellem Titel (Klick bzw. Tab + Enter öffnet als Kartenfenster bzw. Dokument), „Erwähnt in (n)“ in den Details, gelöschtes Ziel durchgestrichen. Im Browser geprüft, Lesbarkeit Dunkel/Hell ohne Befund.
3. **Allgemeine Regeln:** ein fertiger Verweis trennt (kein „[[“-Rest öffnet die Auswahl); verschiedene Dinge heißen verschieden („„…“ von der Notiz lösen“ statt „Verweis auf … lösen“); Ausgaben zeigen Titel statt Kennungen.
4. Handbuch 5 + Änderungsverzeichnis, Erklär-Katalog `noteRef`/`noteMentions`, Lastenheft F-268 + „Gebaut V283“, APP_VERSION V283, Live-Projekt V283 (236 F-Punkte, 188 fertig, 18 teilweise, 26 offen).

## Offen für V284

- Rückmeldung zu F-268 (Doc V282, Chat).
- **F-268 Feinschliff (Vorschlag, ohne Rückfrage bauen):** Verweise auch im Kartenfenster-Kopf „Erwähnt in“ zählen lassen, solange die schreibende Notiz noch Entwurf ist (zurzeit erst nach Speichern); Graph später (Doc V282).
- **Frage an Enrico (ohne Antwort so lassen):** Neuer Tab merkt sich die letzte Stellung von „Zeigen“ – soll „+“ immer mit der Adresszeile beginnen?
- Durchgang fortsetzen: Dokument aus dem Chip der Notiz öffnen und umbenennen; Notiz → Kanban-Karte/To-do; „Alle offen“ mit vielen Aufgaben; „Notizen zu dieser Seite“ im Portal-Kopf nach Verknüpfen über „+ Quelle“; Tooltip an „+ Quelle“ (mit `focus()` im Browser erschien keiner – nur mit echter Tab-Taste prüfbar).
- Testdaten auf 127.0.0.1: an „Recherche Wärmepumpen“ hing „Neues Dokument 2.docx“ – im Test gelöst (Prüfskript traf „Verweis auf … lösen“; daraus Regel 2). Bei Bedarf wieder anhängen.
- „Zuletzt geschlossen“ für Pads (F-24) und Kanban Strg+Enter – nur auf Wunsch; F-253 Schritt 6 ruht; Fragen aus V260/V267.

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–49 aus V273–V282, dazu neu:

- 50. In einer Notiz **„[[“** tippen → Auswahl am Ort mit „Notizen“ und „Dokumente“; weitertippen grenzt ein, Pfeile wählen, **Enter** setzt einen Chip mit dem Titel. **Esc** schließt nur die Auswahl, die Notiz bleibt offen.
- 51. Knopf **„Verweis“** in der Schreib-Leiste → dieselbe Auswahl.
- 52. Chip anklicken oder mit **Tab** hin und **Enter** → Notiz öffnet als Kartenfenster; **Esc** → Fokus wieder auf dem Chip. Ein Dokument-Chip öffnet das Dokument.
- 53. Notiz speichern, verwiesene Notiz öffnen → in den Details **„Erwähnt in (1)“**, Klick öffnet die verweisende Notiz.
- 54. In der Auswahl einen neuen Titel tippen → **„Neue Notiz ‚…‘ anlegen“** → neue Notiz steht im selben Sheet, Chip im Text.
- 55. Verwiesene Notiz löschen → Chip durchgestrichen mit **„gelöscht“**; „Rückgängig“ → Chip wieder normal.
- 56. Verwiesene Notiz umbenennen → Chip zeigt den neuen Titel.
