# V332 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V332 · Nächster Chat: **V333 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V333 E-Sources**. Lies diese Übergabedatei, dann `V331_Uebergabe_E-Sources.md`, `V330_…`, `V329_…` (neue Arbeitsweise) und `V328_…` (Werkzeuge, Docs-Prüfung, Lehren 26–68 – alles gilt weiter, außer Lehre 68). **Docs prüfen** wie V328 (jetzt 37 Docs: die 36 bisherigen plus **F-278 V332** `8c1b0457-8bfb-4bc3-88d0-c2353ab7d3b9`, rev 8). Doc V272: noch **214 Punkte** (rev 135) – **Punkte 215 und 216 fehlen dort noch** (erste Aufgabe, `(V332) `, Kopf „Punkte 215–216“, „1–216“).
>
> **Zuerst Baulauf prüfen (Lehre 71):** `https://api.github.com/repos/SchulzEnrico/e-sources/actions/runs?per_page=3` im eingebauten Browser (nur `goto` + `innerText` + `JSON.parse`; höchstens alle 10 s; ein Skript nie länger als ~40 s warten lassen, sonst bricht die Verbindung ab). Lauf zum V332-Übergabe-Commit muss `completed/success` sein. **Dann Briefkasten** (`docs/Briefkasten/an-Claude.json`, `lage.pruef`): online App „V332“, **216 von 216**. Achtung: Ein Briefkasten-Stand kann auch aus einem localhost-Tab kommen (Testdaten) – localhost-Tabs nach Prüfungen schließen.
>
> **HAUPTAUFGABE V333: F-278 bauen – Abgleich auf mehreren Geräten, Zusammenführen statt Ersetzen.** Entschieden 13:04 (Enrico: „Mach das es funktioniert. Wir bauen nach deinen Vorschlägen.“): **Option B**, Fragen **Z1–Z10 wie vorgeschlagen** (Doc F-278 V332, https://claude.ai/artifact/JJSzJWNemLTKDNo8ZypEde, PDF in `docs/Arbeitspakete/`). Bauplan:
> 1. Änderungszeit + Löschvermerk je Eintrag (Notizen, Sheets, Dokumente, Projekte mit Vorgängen, Personen, Kommentare, Pläne, Prüfliste), optional im Dateiformat, im Reducer gesetzt; Geräte-Einstellungen bleiben je Gerät, Desks/Layouts: neuere gewinnt.
> 2. Reine Funktion `mergeWorkspaces(hier, dort, syncedAt)`: je Liste und **je Feld** (Z4), neuere Änderung gewinnt, die andere bleibt als „andere Fassung“ an der Notiz (Z3); Ändern schlägt Löschen, Löschvermerke 30 Tage (Z5); Reihenfolge: neuere gilt, Fehlendes ans Ende (Z6). Tests für jeden der 4 Datenverluste als Fall.
> 3. `useGistSync`: bei `both` zusammenführen und senden; Rückfrage `ONLY_HERE_TEXT` (V332) nur noch, wenn Zusammenführen nicht geht (Stand ohne Zeiten) (Z9); Takt: senden 5 s nach der letzten Änderung, holen beim Zurückkehren und alle 60 s sichtbar (Z7).
> 4. Anzeige: „Geräte“ im Abgleich (wer wann gesendet hat), Hinweis „n Änderungen vom iPad übernommen“ am Abgleich-Knopf (2 s, am Ort), „andere Fassung“ an der Notiz (Z8).
> 5. Prüfen mit zwei Browsern, Hilfe/Handbuch/Prüfpunkte.
> Dazu Enricos Frage zum **Server im Heimnetz** (F-81, Option D) – im Chat V332 beantwortet; falls er nachfragt, dort anknüpfen.
>
> **Offen sonst (Funktion vor Design):** Prüfpunkte 212–216 von Enrico bestätigen lassen (online), Tagesboard Di 08.12. bestätigen, Test-Browser aufräumen.
>
> **Werkzeuge:** wie V330/V331 (`tp.js` frisch kopieren). Liste jetzt **177** Dateien: erste Hälfte `head -89`, zweite `tail -n +90`. Prüfliste: neue Punkte hinter **216**. `v332.test.ts` prüft `slice(214, 216)`, Länge 216 und APP_VERSION „V332“ – bei neuen Punkten/Version auf „≥“ stellen. `gpm.test.ts` Z. 761: **242 / 246**.
>
> **Lehre 73:** Eine Schutzregel mit Schwelle („weniger als die Hälfte“) schützt nicht vor kleinen Verlusten – der Abgleich darf nie still ersetzen, was es nur auf einem Gerät gibt. **Lehre 74:** Tastatureingaben per Automat (insertText/press ohne Pause) bringen den Editor durcheinander – beim Prüfen zwischen den Schritten 250 ms warten.

## Was in V332 geschah

1. Nachtrag V331 (Details im breiten Pad, Punkt 214) gelesen, Stand bestätigt.
2. **Enrico 11:52 „Mir fehlt in den Listen der Notizen eine Abstufbarkeit (Unterlisten 1.1 usw)“ → F-277 gebaut:** Ebenen 0–5 (`Block.ind`, 4 Leerzeichen je Ebene), Gliederung 1. / 1.1 / 1.1.1 (`listNums`), `shiftList` (Unterpunkte wandern mit), Tab/Umschalt+Tab (ohne Tastaturfalle), Knöpfe „Einrücken“/„Ausrücken“, Enter/Rückschritt im leeren eingerückten Punkt rücken aus, • ◦ ▪︎, Word-Export. Auf localhost geprüft. Prüfpunkt 215. cpo 12:23, Lauf 372 grün.
3. **Datenverlust Nr. 4 (12:52):** Notizblock „Key Account Management“ + 2 Notizen weg nach Neuladen (Enrico per „Frühere Fassungen …“ gerettet). Ursache: beide Seiten geändert → neuerer Stand geholt, V304/V329 griffen nicht. **Sofort-Schutz:** `gist.onlyHere` + `ONLY_HERE_TEXT`, Knopf „Von hier senden“ in `Sync.tsx`. Prüfpunkt 216.
4. **Entscheidungs-Doc F-278** angelegt, PDF abgelegt, entschieden 13:04 (s. o.).
5. APP_VERSION V332, `v332.test.ts` (13), Handbuch Kap. 5 + Änderungsverzeichnis, Lastenheft F-277, F-278, „Gebaut V332“, Live-Projekt V332 (246 F-Punkte: 197 fertig, 18 teilweise, 27 offen). **Tests 2102 grün, 0 rot (177 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**216** Punkte. Neu: **215** (Unterlisten) und **216** (Abgleich ersetzt nie still, was es nur hier gibt – nur mit zweitem Gerät prüfbar).
