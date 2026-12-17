# A370 – Übergabe E-Sources (ES-zen: Ansicht beim Arzttermin)

Stand: 17.12.2026 · Chat A370 · Nächster Chat: **A371 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A371 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A370-Commit prüfen (445 erwartet; 444 zu A369 war grün). Dann in „Briefe an Maike/ES-zen Austausch/2 Aus ES-zen/Feedback“ nachsehen: Liegen dort Meldungen, diese zuerst bearbeiten. Das Dashboard mit Erkenntnissen erst bauen, wenn Enricos Antworten T1–T9 da sind. Fehlen sie noch: Strichcode bauen. Die Schutzregeln aus Doc A362 gelten weiter fest.

## Vorgefunden
Lauf 444 grün. „2 Aus ES-zen“ war am 17.12. um 19:20 leer, es gab also kein Feedback. T1–T9 sind im Doc unbeantwortet, ohne Kommentare. Im Briefkasten ist nichts offen.

## Gebaut
1. **E6 „Beim Arzttermin zeigen“** (Überblick, unten): der Bericht im Vollbild, große Schrift, immer hell, nur das X oben links. Gleicher Inhalt wie das PDF: oben alles auf einen Blick, darunter „Tag für Tag“. Name und Zeitraum bleiben oben stehen, der Bildschirm bleibt an, wo der Browser es kann.
2. **Alkohol in Gerichten zählt nicht mehr** (Enrico 19:21: „nie ermittelbar, wieviel Alkohol davon überhaupt noch darin ist“). Das gilt für Gramm, Einordnung, alkoholfreie Tage, Bericht und die Warnung beim Mischen, auch für schon Eingetragenes. Gemischte Getränke und Wein unter „Trinken“ zählen weiter, Koffein im Gericht auch. Nimmt man eine Zutat mit Alkohol ins Gericht, steht dort ein Satz dazu (nur wenn „Gewohnheiten“ genutzt wird).
3. Umgebaut ohne sichtbare Änderung: Grafiken und Kartenkopf in `ui/Charts.tsx`, Kopf des Berichts in `reportHead`, „Bildschirm anlassen“ in `ui/useAwake.ts`.
4. Hilfe, Rundgang, Handbuch, Lastenheft und LIESMICH ergänzt.

## Selbst entschieden (Enrico kann es ändern)
- Die Spezifikation sagt „ohne Bedienelemente“. Das X bleibt trotzdem sichtbar, sonst käme man auf dem iPhone nicht zurück.
- Hinweise, Einordnungen und Tagesziele stehen nicht in der Ansicht. Das passt zum PDF und greift T8 nicht vor.
- „Tag für Tag“ beginnt mit dem neuesten Tag (im PDF mit dem ältesten).

## Geprüft
- 2449 Tests grün, 4 davon neu. In Chromium an der gebauten Fassung: Woche, Monat, Jahr und einzelner Tag, 390, 320, quer 844, 820 und 1200 Punkte ohne Querrollen, aus hellem und dunklem Aussehen heraus; Tastatur (Öffnen, Scrollen, Esc, Fokus zurück auf den Knopf, Hilfe); Bildschirmsperre wird gesetzt und wieder freigegeben; Gericht mit 200 ml Wein zählt nicht, ein Glas Wein zählt.
- **Nicht geprüft:** echtes iPhone/Safari (auch Vollbild und „Bildschirm bleibt an“), echtes GitHub mit Enricos Konto, echter Ordner in Chrome, Sprachausgabe, Ausfüllen der AUDIT-PDFs.

## Einmal nötig (Enrico)
Am Mac in Chrome: ES-zen › Menü › „Mit einem Ordner auf diesem Rechner“ › „ES-zen Austausch“ wählen. Auf beiden Geräten „Jetzt laden“, falls „Neue Fassung da“ erscheint. Ohne das kommt kein Feedback im Ordner an.

## Danach
Dashboard mit Erkenntnissen und „An Tagen mit …“ (S10), beide warten auf T1–T9 (https://claude.ai/artifact/WRWMapob464MMzeWgsFXEZ). Ohne Warten möglich: Strichcode, App verkleinern, PIN für Workbooks. Beim Testen aufgefallen: Die Suche findet „Wein“, aber nicht „Rotwein“ oder „Weißwein“. Andere Wörter für dasselbe Lebensmittel wären eine kleine, nützliche Ergänzung.

## Lehren
- **134:** Ein Fenster muss sich in `useLayoutEffect` schließen. In `useEffect` ist es schon abgebaut, und der Fokus kehrt nicht zum Knopf zurück.
- **135:** Was sich nicht bestimmen lässt, zählt ES-zen nicht, und es sagt das an der Stelle, an der man es einträgt.
