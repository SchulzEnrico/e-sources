# Übergabe V278 → V279 E-Sources

Stand: 05.12.2026 · Chat V278 · Nächster Chat: **V279 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V279 E-Sources**. Lies diese Übergabedatei, dann im Lastenheft **„Gebaut V278“**, **„Gebaut V277“** und **F-267** und die Leitlinien wie in `V192_Uebergabe_E-Sources.md`. **Docs prüfen** wie in `V270_Uebergabe_E-Sources.md` (**31 Docs**, Kennungen per `grep` wie in `V275_Uebergabe_E-Sources.md`; Doc V272 Start-Prüfliste `a1559ad3-8709-4c66-8087-308f3f2adfe1` – Inhalt lesen, Spalte „Befund Enrico“). Feedback in E-Sources nur lesend prüfen wie V274 (`localhost`-Datei-Seite, `…feedback`).
>
> **Testphase läuft ab 07.12.2026** (Weiterbildung). Schwerpunkt: **Recherche, Notizen, Dokumente/Docs, Tasks** – Funktion, Zusammenspiel, UX/UI. Projektmanagement (F-253 Schritt 6) ruht.
>
> **Zuerst Enricos Rückmeldung** (Chat, Feedback in E-Sources, Doc V272) einarbeiten – jede Korrektur als allgemeine Regel, Lesbarkeit mit dem Kontrast-Messer. **Danach (Funktion vor Design)** die offenen Punkte unten. Neue Funktionen in den Erklär-Katalog. **Nicht nach einem neuen Wunsch fragen.**
>
> **Werkzeuge** wie V277 (Fokus: erst `document.hasFocus()` lesen – nur wenn false, zeigt Enrico den Browser mit Cmd+Shift+B; danach einmal auf eine leere Stelle klicken; Test-Gerüst `$HOME/vt.sh` + `sed -i 's/^npx tsc/timeout 178 npx tsc/' $HOME/vt2/run.sh`; ganze Reihe in **zwei Hälften** à ~62 Dateien, sonst Zeitgrenze). **Neu V278:** (1) GitHub-Läufe: `api.github.com` meldet oft „rate limit exceeded“, WebFetch liefert alte Stände – zuverlässig: `browser.tabs.create("https://github.com/SchulzEnrico/e-sources/actions")` im eingebauten Browser (großer Snapshot, nur einmal). (2) Zieh-Prüfungen ohne echte Maus: im Seitenskript `new DataTransfer()` + `setData('application/x-es-doc', <docId>)` und `DragEvent('dragenter'|'dragover'|'drop', {bubbles, cancelable, dataTransfer})` an das Ziel; `defaultPrevented` zeigt, wer es nahm. (3) In Prüfskripten Knöpfe nie per Wortteil suchen („Sheet“ traf „Sheet … schließen“) – genaue Namen (`{ exact: true }`); Reiter im Überlauf mit `.filter({ visible: true })`. (4) Hilfsfunktion „liegt der Fokus vorne?“: `document.elementFromPoint` an der Mitte von `activeElement` muss es selbst oder ein Kind sein.
>
> Sonst wie V277: Enricos Daten nicht verändern (Prüfen auf `127.0.0.1`); vor der Übergabe `python3 tools/live_project.py V<n> <JJJJ-MM-TT>` und `gpm.test.ts` Z. 761 (zurzeit **231 / 235**); Handbuch mitführen; am Ende Commit-Text, Begrüßungstext + Projektstand; **immer Deutsch**; bei ca. 80 % auf die Übergabe hinweisen.

**Tests V278:** **1499** grün (**123** `*.test.ts`, neu `v278.test.ts` 7), `npx tsc --noEmit -p .` sauber. Dateiformat unverändert.

## Was in V278 geschah

1. **Docs geprüft:** alle 31 ohne neue Kommentare, Start-Prüfliste V272 – „Befund Enrico“ leer; keine Feedback-Meldungen. **Online:** Bau V277 erfolgreich (Lauf #315).
2. **Rückmeldung Enrico 15:22** („ich habe kein Word. Nur Pages“): Knopf heißt für jede Dateiart **„Original herunterladen“**, Hinweise nennen Pages/Numbers neben Word/Excel; Formel-Texte „dein Tabellenprogramm“ (de + en, Hilfe). Regel: **Knöpfe sagen, was passiert – kein fremdes Programm versprechen.**
3. **Prüfliste 20 am Bildschirm → Fehler:** Dokument in „Dokumente“ abgelegt → Pad öffnete es zusätzlich als Reiter. Regel **„Ein Ablegen gehört dem innersten Ziel“** (`workspace/dropClaim.ts`), ganze Notiz nimmt Dokumente an.
4. **Fokus-Wege aus Leisten geprüft:** „+ Neues Sheet“, ⋮, „Platz wählen …“, Portal-Kopf hinter einem Pad › „Notizen zu dieser Seite“ › Notiz – bestanden. **Gefunden und gebaut:** ⋮ › „Sheet umbenennen …“ im schmalen Pad unsichtbar → `revealFocus` (`Overflow.tsx`) klappt die Leiste auf; Notiz ansehen trug sie in fremde Sheets ein → **„Ansehen verändert nichts“** (`pads.ts`); letzter Reiter schließen ohne Rückgängig → wie „Pad schließen“, Fokus auf „Rückgängig“, **Alt/⌥+Z** holt das Pad zurück; „Ohne Titel“/„Neue Notiz“ vereinheitlicht.
5. Handbuch 5 + Änderungsverzeichnis, Lastenheft „Gebaut V278“ und F-267, APP_VERSION V278, Live-Projekt V278.

## Offen für V279

- Mit `revealFocus` weitere Stellen prüfen, die Fokus in eine Leiste setzen (`focusPadHead`, Fokus nach Rückgängig in Kopfleisten, Tour-Ziele) – überall, wo ein Ziel im Überlauf stecken kann.
- „Zuletzt geschlossen“ (Liste, F-24) kennt nur Portale und Tabs; Pads nur über die 6-s-Meldung bzw. Alt+Z darin. Falls Enrico Pads auch später zurückholen will: `Closed` um `kind: 'pad'` erweitern.
- Nach Kanban **Strg+Enter** Fokus auf „Karte hinzufügen“ – so lassen, außer Enrico wünscht anderes.
- F-253 Schritt 6 (ruht), Punkte aus V260/V267 (Fragen an Enrico: Browser beim PDF-Sichern; Spruch „Bereit, wenn du es bist.“; Amiga-Signalrot; erledigte Karten auf dunklem Silber).

## Prüfliste für Enrico

Doc **„V272 – Start-Prüfliste Testphase E-Sources“** (17 Punkte), 18–35 aus V273–V277, dazu neu:

- 36. Dokument öffnen → Knopf heißt „Original herunterladen“; Klick lädt die Datei, öffnen mit Pages bzw. Numbers.
- 37. Dokument aus einer Notiz auf die **Schreibfläche** einer anderen Notiz ziehen → hängt dort an, Meldung unter „Dokumente“, kein neuer Reiter im Pad.
- 38. Schmales Pad, ⋮ › „Sheet umbenennen …“ → Reiterleiste klappt auf, Name markiert, neuer Name + Enter.
- 39. Source Desk: Portal-Kopf „»“ › „Notizen zu dieser Seite“ › vorhandene Notiz → ihr Notizblock kommt als Reiter; das vorher sichtbare Sheet bleibt unverändert.
- 40. Letzten Reiter eines Pads mit × schließen → „Pad geschlossen · Rückgängig“ am alten Platz, Fokus darauf; Alt/⌥+Z holt das Pad zurück.
