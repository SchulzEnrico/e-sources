# A388 – Übergabe E-Sources (ES-zen: Werte aus Health – Kurzbefehl am iPhone eingerichtet)

Stand: 19.12.2026 · Chat A388 · Nächster Chat: **A389 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A389 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A388-Commit prüfen (463 erwartet, **2667 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Enricos Ergebnis der **Prüfliste A388** (unten) zuerst bearbeiten, danach seine Rückmeldung zu den Prüflisten A379–A387. Dann **Kurve je Körperwert** im Überblick bauen (Wunsch 19.12. 08:54). Gemeinschaftspool bleibt **zurückgestellt**. Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
„2 Aus ES-zen“ leer, Briefkasten ohne neue Punkte. Lauf zum A387-Commit nicht eigens geprüft (Enrico: hochgeladen, Lauf 462).

## Am iPhone mit Enrico (Doc A361 Schritt 4)
- Kurzbefehl Schritt für Schritt gebaut: Health-Messungen suchen (Herzfrequenz) › Wiederholen mit jedem › Text `Herzfrequenz; [Wert]; [Startdatum ISO 8601 mit Zeit]` › Text kombinieren › Zwischenablage. **Weg A (Zwischenablage) funktioniert:** 10 Herzfrequenz-Werte kamen um 08:51 richtig im Tag an.
- Für „alle auf einmal“: Kurzbefehl am Mac exportiert (Ablage › Exportieren, „Jede Person“), hier entpackt (AEA1-Kopf, LZFSE ab `bvxn`, darin Plist), daraus der Bauplan **`web/es-zen/kurzbefehl/gen.py`** + `vorlage.plist`; signiert am Mac im Terminal mit `shortcuts sign --mode anyone`. Werte je Typ in Variable „Werte“, am Ende kombiniert, Zwischenablage, Mitteilung.
- **Erkenntnis:** Ein Health-Typ ohne je eine Messung bricht den Kurzbefehl ab („Keine Messungen gefunden“) – auch der Blutdruck, den es in Enricos Health nicht gibt. Deshalb nur **Herzfrequenz (10), Ruheherzfrequenz (3), Blutsauerstoff (5)**, **ohne** Filter „heute“ (sonst bricht ein Tag ohne Messung ab), je Typ die neuesten. Typnamen intern englisch: „Heart Rate“, „Resting Heart Rate“, „Oxygen Saturation“, „Systolic/Diastolic Blood Pressure“.
- Umbenennen in der Kurzbefehle-App sprang zurück (iOS-Fehler); Editor flackerte einmal (App-Neustart half).

## Gebaut (Wünsche Enrico 08:52, 08:54, 09:49)
1. **Fenster „Werte aus Health“** (`VitalScan` mit `health`): Knopf **oben auf jeder Seite** (`HealthBar`, neben Synchronisieren/Strichcode, nicht als Gast) und im Bereich Körper **auf gleicher Ebene** wie „Werte aus Bild“; „Werte aus Bild“ hat nur noch Bild/Foto.
2. **„Werte aus Health holen“** startet `shortcuts://run-shortcut?name=ES-zen%20Werte`, merkt sich den Zeitpunkt (`esource.zen.short.v1` über `keep.ts`, 10 Min.). Beim Zurückkommen (`visibilitychange`/`pageshow`) öffnet sich das Fenster von selbst, „Einfügen“ hervorgehoben (`back`). Ganz von selbst einfügen geht nicht (iOS: Zwischenablage nur nach Antippen; Regel „bitte prüfen“).
3. **Doppelte:** `knownIn` (Art, Tag, Uhrzeit, Wert) → „schon eingetragen“, nicht vorgewählt; Meldung „x neu, y schon eingetragen“.
4. **Mehr als 50:** die neuesten bleiben (`slice(-ROWS_MAX)`).
5. Hilfe: Ort „Werte aus Health“, Themen `ko-health`, `top-health`, `ko-health-get`, `ko-scan-short` (jetzt dort), `ko-scan-list` in beiden; Datenschutz (Merker), Handbuch Kap. 15 mit Anleitung (einrichten, Alltag, Automation „Tageszeit“), Lastenheft F-282, LIESMICH.

## Geprüft
- `a388.test.ts` 5 Tests (u. a. genau Enricos Zeilen vom 19.12.). **Ganzer Lauf in der VM: 2667 grün** (1296 + 751 + 620, drei Abschnitte `--shard`). `tsc -p es-zen` sauber. **Probebau** gelungen (`sw.js`). Gast-Regel: Merker geht über `keep.ts`.
- `$HOME/lx` neu angelegt wie in A383.
- **Nicht geprüft:** am iPhone (Start aus ES-zen, „◀ ES-zen“, Fenster öffnet sich von selbst, „schon eingetragen“), neue Mitteilung des Kurzbefehls, Download der signierten Datei.

## Vor dem Hochladen (Enrico, Terminal am Mac)
```
cd ~/Projects/e-sources/web/es-zen && shortcuts sign --mode anyone --input kurzbefehl/"ES-zen Werte unsigniert.shortcut" --output public/ES-zen-Werte.shortcut
```
Damit liegt die signierte Datei für das Handbuch in `public/` und wird mit hochgeladen.

## Prüfliste A388 für Enrico (nach dem Hochladen, „Jetzt laden“)
1. Kurzbefehle-App: alte Kachel „ES-zen Werte“ löschen. In Safari `https://schulzenrico.github.io/e-sources/es-zen/ES-zen-Werte.shortcut` öffnen › „Kurzbefehl hinzufügen“ – heißt er „ES-zen Werte“?
2. Kachel einmal antippen – Mitteilung „ES-zen: Werte bereit – zurück zu ES-zen …“?
3. ES-zen (Home-Bildschirm): Oben auf jeder Seite der Knopf „Werte aus Health“? Unter Eintragen › Körper „Werte aus Health“ neben „Werte aus Bild“, und in „Werte aus Bild“ kein Kurzbefehl-Knopf mehr?
4. „Werte aus Health“ › „Werte aus Health holen“ → Kurzbefehl läuft → oben links „◀ ES-zen“ → öffnet sich „Werte aus Health“ von selbst mit hervorgehobenem „Einfügen“?
5. „Einfügen“ → die 10 Werte von heute früh als „schon eingetragen“ (ohne Haken), neue Messungen (EKG-Puls, Blutsauerstoff von 09:5x) mit „bitte prüfen“ und Haken? Blutsauerstoff als z. B. 97 %?
6. „… Werte eintragen“ → stehen im Tag, nichts doppelt?

## Offen
- **Kurve je Körperwert** in der Karte „Körperwerte“ im Überblick (Wunsch 08:54, Blutdruck mit zwei Linien).
- Blutdruck usw. kommen erst in den Kurzbefehl, wenn es sie in Apple Health gibt (Bauplan `gen.py`).
- Rückmeldung Enricos zu Prüflisten A379–A387. Gemeinschaftspool zurückgestellt (Doc A384). Dashboard mit Erkenntnissen erst nach T1–T9. Stufe 2 nur auf Wunsch.
- In `~/Projects/_to_delete/` liegen die Zwischenstände der Kurzbefehl-Dateien (Enrico kann den Ordner löschen).

## Lehren
- **175:** Kurzbefehl-Dateien lassen sich hier entpacken (AEA1 → ab `bvxn` LZFSE mit `pyliblzfse` → Apple Archive → `bplist00`) und als Plist neu bauen; signieren nur am Mac (`shortcuts sign`). Texte in Aktionen (z. B. Mitteilung) brauchen `WFTextTokenString`, ein bloßer String wird ignoriert.
- **176:** „Health-Messungen suchen“ bricht den ganzen Kurzbefehl ab, wenn ein Typ keine Messung hat – nur Typen aufnehmen, die es sicher gibt, und keinen Datumsfilter, der leer sein kann.
- **177:** In ES-zen nie direkt `localStorage` – immer `keep.ts` (Test `guest.test.ts` prüft das).
