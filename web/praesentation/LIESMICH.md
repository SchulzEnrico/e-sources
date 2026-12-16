# Präsentation 17.12. – eigene Kopie (Doc P-03 V337, Option B)

Dieser Ordner **ist** die Präsentation unter https://schulzenrico.github.io/e-sources/praesentation/.

- Abgezweigt vom Stand **V337** (Commit `fca05be`): `src` und `index.html`, ohne Testdateien.
- Startet immer als Präsentation (nur „Kundenfeedback im CRM“, gelbe Leiste) – `VITE_PRAES` steht fest in `vite.config.ts`.
- Eigene Daten: Speicher `esource.praes.crm.v1`, kein Abgleich. „Demo zurücksetzen“ legt den Ausgangsstand an.
- „Ganze Anwendung zeigen“ zeigt die ganze Anwendung dieser Kopie (Stand V337) mit denselben Beispieldaten.
- Der Baulauf baut den Ordner nach `dist/praesentation/` (`web/praesentation.sh`), mit denselben Paketen wie die App.
- Änderungen an E-Sources kommen **nicht** hierher; Fehler aus der App werden nur auf Zuruf übertragen.
- Anpassungen aus den Übungen: direkt hier ändern, ein cpo genügt. Letzter Stand So 14.12., danach nur auf Zuruf.

## Abweichungen vom Stand V337

| Chat | Datei | Was | Warum |
|---|---|---|---|
| V338 | `src/components/ProjectForms.tsx` | Pfad zu pagedjs eine Ebene höher (`../../../node_modules/…`) | Die Kopie liegt eine Ebene tiefer als `web/src` – sonst scheitert der Bau. |
| V338 | `src/components/CrmView.tsx` | Während „Vergleichen“ bleibt die Reihenfolge der Themen stehen (Rang und Pfeil zählen sofort mit, neu sortiert wird bei „Fertig“); danach Fokus zurück auf „Vergleichen“ | Beim Fotografieren gefunden: Das offene Feld wanderte nach jedem Klick bis zu 134 px nach oben – live hätte die Maus über der falschen Zeile gestanden (Lehre 77, 85). In der App noch nicht übertragen (nur auf Zuruf). |
| V338 | `tsconfig.json` | nur für die Typprüfung von Hand: `npx tsc -p praesentation` | Der Baulauf prüft die Kopie nicht. |
| V339 | `src/components/CrmView.tsx`, `src/App.css` | Gelbe Leiste bleibt ab 1000 px Breite einzeilig; bei Platzmangel kürzt sich nur die Erklärung (ganzer Text im Tooltip) | Beim Prüfen gefunden: Die Meldung „Ausgangsstand wiederhergestellt. · Rückgängig“ brach die Leiste bei 1280 × 720 auf zwei Zeilen um (38 → 62 px) – die ganze Seite rutschte für 2 s um 24 px (Lehre 87). Nach dem Bau (Lauf 380) zuckte sie noch 36 → 38 px („Rückgängig“ ist höher) – deshalb feste Mindesthöhe 38 px; eingespielt nachgemessen: 38 → 38 px, nach 2 s 38. |
| V351 | `src/components/Folien.tsx`, `src/workspace/folien.ts`, `src/components/Praesentation.tsx`, `src/App.css`, `src/assets/folien/`, `folien_holen.sh` | Vortragsfolien (Schrittbilder von P) + Countdown 30:00 in derselben Seite; Folien ↔ Live mit L/F; Reserve R1–R6; Folienplan allein aus den Dateinamen | Bestellung P03 14:35 / Freigabe P04 16:45: ein Bildschirm, ein Timer. Neue Bilder von P: `./folien_holen.sh` im Ordner `web/praesentation`, dann cpo. |
| A352 | `src/workspace/folien.ts`, `src/components/Folien.tsx`, `src/components/Praesentation.tsx`, `src/App.css` | Timer zählt vorwärts (0:00 → 30:00 und weiter), Uhr und Soll ohne Farben (nur hell, Enrico 09:26); Soll-Anzeige mit Regel „→ Happen erzählen / im Plan / → weglassen“ (`pace`), unter 960 px Kurzform statt ausgeblendet | Enrico 13.12. 08:55 (passt zum Spickzettel) + Bitte P05 18:25. Gespeichert wird derselbe Timer (`esource.praes.timer.v1`). |
| A354 | `src/assets/folien/`, `src/workspace/folien.ts` | Letzter Bildersatz von P (53 Bilder, Stand 16.12. 17:20; `Folie_05_5`, `Folie_08_5`, `Folie_09_5` entfernt); Soll-Anzeige „→ Extra-Satz“ / „→ Extra-Satz weglassen“ | Bestellungen P05 16.12. 17:20 und 13.12. 10:25. Achtung: `folien_holen.sh` kopiert nur – weggefallene Bilder vorher von Hand löschen. |
| A355 | `src/components/CrmView.tsx` | Markierung der neuen Rückmeldung („neu“, farbige Zeile in Kunden, Vergleich, Scoring und Matrix, „vorher“) bleibt beim Wechsel Live ↔ Folien stehen (`keptMark`) | Enrico 16.12. 18:28: Nach dem ersten Feedback von Frau K. war „Hanse College Hamburg“ nicht mehr rot, wenn man von den Folien zurückkam – die Live-Ansicht wird dabei neu aufgebaut. Nach „Neu starten“, „Demo zurücksetzen“ und Neuladen ist die Markierung wie bisher weg. |
| A355 | `src/App.css` | Scoring-Tabelle bleibt zwischen 1400 und 1799 px in ihrem Kasten (engere Einstellung wie unter 1400 px); Spaltenköpfe „Kunden-“/„NPS-“ mit Abstand | Enrico 16.12. 18:38 (Bildschirmfoto): „Die Zahlen beim Scoring laufen aus dem Bild“ – bis 33 px, auch bei Windows mit 125 %. Nachgemessen bei 117 Breiten von 900 bis 2560 px, vor und nach dem Feedback. |
