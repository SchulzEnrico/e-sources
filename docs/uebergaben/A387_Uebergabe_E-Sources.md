# A387 – Übergabe E-Sources (ES-zen: Werte vom Kurzbefehl vorbereitet)

Stand: 18.12.2026 · Chat A387 · Nächster Chat: **A388 E-Sources**

## Startanweisung für den neuen Chat
> Das ist Chat **A388 E-Sources**. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` und Lastenheft F-282. Den Lauf zum A387-Commit prüfen (462 erwartet, **2662 Tests**). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ nachsehen – Meldungen dort zuerst. Rückmeldung Enricos zu den Prüflisten A379–A387 am iPhone zuerst bearbeiten. Schritt 4 (Kurzbefehl) nur zusammen mit Enrico am iPhone. Gemeinschaftspool bleibt **zurückgestellt**. Stufe 2 nur auf Enricos Wunsch, vorher Doc. Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest.

## Vorgefunden
Lauf 461 zum A386-Commit grün (**2653 Tests**). „2 Aus ES-zen“ leer, Briefkasten ohne offene Punkte. Kein neuer Wunsch – Enrico hat gewählt: „Kurzbefehl vorbereiten (Empfang in ES-zen)“. Der Kurzbefehl selbst und die Wahl des Wegs bleiben für die gemeinsame Sitzung am iPhone.

## Gebaut
1. **`model/vitalLink.ts`**: `readShortcut` liest ein festes Zeilenformat **„Bezeichnung; Wert; Zeit“** (Trenner „;“, Tab oder „|“; erste Zeile „ES-zen Werte“ darf dabeistehen). Zeit deutsch („18.12.2026 20:15“, „18. Dezember 2026 um 07:00“, „gestern“) oder ISO wie vom Kurzbefehl (`2026-12-18T20:15:00+01:00`, Uhrzeit wie geschrieben). Umrechnung: Blutsauerstoff 0,97 → 97 %, mmol/l → mg/dl, °F → °C, lb → kg; fremde Einheiten → weg. Blutdruck als „128/82“ oder zwei Zeilen systolisch/diastolisch **nur bei gleicher Zeit**. Mehrere Messungen bleiben getrennt (höchstens 50, nach Zeit sortiert). „Ruheherzfrequenz“ → „in Ruhe“, sonst „Wann gemessen?“ leer. Nie Schnitte, HRV, Zukunft (`NOT_A_VALUE` aus `vitalRead.ts`, jetzt exportiert). `textOfLink` holt den Text aus `#werte=…` (URL-kodiert). `readPasted`: erst das feste Format, sonst wie ein Bild (`readVitals`).
2. **Fenster „Werte aus Bild“** (`ui/VitalScan.tsx`): neuer Knopf **„Werte vom Kurzbefehl einfügen“** (Zwischenablage nur auf Antippen, sonst Feld zum Einfügen mit „Werte lesen“); Zeilen wie bisher „bitte prüfen“, darunter „Aus: …“. Untertitel „Screenshot, Foto vom Messgerät oder Kurzbefehl“.
3. **Link `#werte=…`**: `useVitalLink` (App) nimmt die Adresse sofort mit `replaceState` aus der Adresszeile; mit Profil öffnet sich „Werte aus Bild“ mit den Zeilen (`seed`), nichts wird eingetragen. Ohne Profil (Safari ≠ App vom Home-Bildschirm): Fenster **„Werte vom Kurzbefehl“** mit „In meine ES-zen-App übernehmen“ (kopiert den Link, wie KT4).
4. Hilfe: Ort „Werte vom Kurzbefehl“, Themen `ko-scan-short`, `ko-link-app`; Texte von „Werte aus Bild“ und `ko-scan` ergänzt. Datenschutz: Absatz Kurzbefehl (Zwischenablage nur auf Antippen; Link-Teil hinter „#“ geht nicht an GitHub; ob Safari die Adresse im Verlauf behält, entscheidet Safari – Zwischenablage hinterlässt dort nichts). CSS `.vitread__paste`.
5. Handbuch Kap. 15 (Absatz „Werte vom Kurzbefehl“) + Änderungsverzeichnis, LIESMICH (Tabelle, Regel), Lastenheft F-282.

## Selbst entschieden (Enrico kann es ändern)
- **Beide Wege** (Zwischenablage und Link) bleiben, bis wir am iPhone entschieden haben. Empfehlung für die Sitzung: Zwischenablage – sie landet direkt in der App vom Home-Bildschirm und hinterlässt nichts im Safari-Verlauf; der Link öffnet Safari mit getrenntem Speicher.
- Ohne Datum in der Zeile gilt wie bei „Werte aus Bild“ der angezeigte Tag – sichtbar und änderbar.

## Geprüft
- `a387.test.ts` 9 Tests; ES-zen **413 grün** (45 Dateien). **Ganzer Lauf in der VM: 2662 grün** (237 Dateien, in drei Abschnitten `--shard`, weil Hintergrundprozesse in der VM nicht überleben). `tsc -p es-zen` sauber. **Probebau** gelungen (`sw.js` entsteht).
- `$HOME/lx` neu angelegt wie in A383.
- **Nicht geprüft:** am iPhone (Zwischenablage in Safari und in der App vom Home-Bildschirm, Link aus der Kurzbefehle-App); eingebauter Browser (neue Fassung erst nach dem Hochladen online).

## Für die Sitzung am iPhone (Doc A361 Schritt 4) – Entwurf, dort prüfen
Kurzbefehl „ES-zen Werte“: (1) Health-Samples suchen – Typ z. B. Herzfrequenz, Startdatum heute, sortiert nach Startdatum; (2) Wiederholen mit jedem: Text `Herzfrequenz; [Wert]; [Startdatum im Format ISO 8601]`; (3) Text kombinieren (neue Zeilen); (4) für Blutsauerstoff, Blutdruck systolisch/diastolisch usw. wiederholen; (5) **In Zwischenablage kopieren** (Weg A) oder **URLs öffnen** `https://schulzenrico.github.io/e-sources/es-zen/#werte=[URL-kodierter Text]` (Weg B). Dann ES-zen › Körper › „Werte aus Bild“ › „Werte vom Kurzbefehl einfügen“. Was Apple als Einheit mitliefert (z. B. „count/min“), liest ES-zen mit.

## Prüfliste für Enrico (nach dem Hochladen, „Jetzt laden“)
1. In Notizen diese zwei Zeilen schreiben und kopieren: `Herzfrequenz; 72; 18.12.2026 20:15` und `Blutsauerstoff; 0,97; 18.12.2026 20:10`.
2. ES-zen › Eintragen › Körper › „Werte aus Bild“ › **„Werte vom Kurzbefehl einfügen“** → ggf. „Einsetzen“ erlauben.
3. Zwei Zeilen „bitte prüfen“ mit 72 und 97 %, Tag 18.12., Uhrzeiten richtig? Darunter „Aus: …“.
4. „2 Werte eintragen“ → Werte stehen im Tag und an der Kachel.

## Offen
- Doc A361 Schritt 4: Kurzbefehl am iPhone mit Enrico einrichten, Weg wählen, Anleitung ins Handbuch; danach den nicht gewählten Weg ggf. entfernen.
- Gemeinschaftspool zurückgestellt (Doc A384). Rundgang „Freunde“ mit Testprofil prüfen.
- Dashboard mit Erkenntnissen und Hinweise aus Workbooks erst nach T1–T9. Stufe 2 nur auf Wunsch.

## Lehren
- **173:** In der VM überleben Hintergrundprozesse (`nohup … &`) den Aufruf nicht – der ganze Lauf geht in drei Abschnitten mit `--shard=1/3` usw.
- **174:** Erst Tabs trennen, dann Leerzeichen zusammenziehen – sonst wird aus „Gewicht⇥81,4 kg“ eine einzige Zeile ohne Teile.
