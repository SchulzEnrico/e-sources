# V348 – Übergabe E-Sources (Zwischenstand 09.12.2026 morgens)

Stand: 09.12.2026 ~06:45 · Enrico ist mit dem Rechner unterwegs. **Heute Abend geht es in diesem Chat (V348) weiter**; falls ein neuer Chat nötig ist: **V349 E-Sources**.

## Startanweisung (falls neuer Chat)

> Das ist Chat **V349 E-Sources**. Zuerst Regelwerk der Weiterbildung lesen (`~/Desktop/WB Key Account Manager/00_Steuerung/00_LIESMICH_ZUERST.md`, R7), offene Einträge „an V“ und „an alle“ in `03_Austausch.md`, `01_Basis_Weiterbildung.md`. Dann diese Datei, `V347_…` (Was in V347 geschah), `V346_…` (Startanweisung mit **Dauerregeln** und Schritten 1–7 von F-281), `V344_…`/`V343_…`/`V340_…` wie dort beschrieben.
>
> **Korrektur zu V347:** V347 ist **doch online** – Enrico hat per cpo hochgeladen (Commit **936d41d**, **Lauf 389 grün**: build, `npm test`, „Präsentation (eigene Kopie)“, deploy alle `success`). F-281 Schritt 1–2 (Tab-Art „Ordner“) ist also online; **APP_VERSION steht aber noch auf V344** und es gibt **noch keine Prüfpunkte** für F-281. Alle „nur lokal“-Stellen in V347 sind überholt.
>
> **V348:** F-281 **Schritt 3** gebaut (siehe unten). Enrico hat um 06:53 gefragt, ob doch cpo – **falls er hochgeladen hat:** zuerst den Lauf zum V348-Commit (**390** erwartet) prüfen (`completed/success`, Schritt „Präsentation (eigene Kopie)“ `success`, `npm test` grün – die ganze Testreihe lief lokal nicht). Ist der Lauf rot, bleibt online V347 (deploy läuft dann nicht) → Fehler beheben, erneut cpo. Falls nicht hochgeladen: alles lokal, wie unten.
>
> **Heute Abend mit Enrico, Reihenfolge:**
> 1. **Ordner-Tab in Chrome prüfen** (der eingebaute Browser kann keine Ordner lesen): online `https://schulzenrico.github.io/e-sources/` (V347-Stand) oder lokal Dev-Server: leerer Tab › Rad „Zeigen“ › Ordner › Zeigen › „Ordner wählen …“ › `WB Key Account Manager` → Baum, PDF öffnen, Fassung Hell, Drucken, Zum Ordner, Neu einlesen, Browser neu starten → „Freigabe bestätigen“.
> 2. Schritt 3 lokal zeigen: Library (Rad „Sources“) › unten **„Weiterbildung KAM“** – 8 neueste Dateien, Suche „pruefung“, Klick auf Datei (Tab mit Seite → neuer Tab), „Ganzer Ordner (n)“.
> 3. **Schritte 4–7** (V346): 4 Notizen aus einer Datei → Notizblock „Key Account Manager“ (fehlt er: einmal anlegen), Datei als Quelle · 5 Knopf „Weiterbildung einrichten“ (Source Desk: links Slot mit Ordner-Tab, rechts 2 Slots, schwebendes Pad mit Notizblock; Rückgängig am Ort; Enrico drückt selbst, Lehre 91) · 6 iPad/Safari „Datei wählen …“ · 7 Abnahme online Taste für Taste (Checkliste im Doc V346).
> 4. Dann **APP_VERSION** (auf V348/V349), **Prüfpunkte hinter 226** (Ordner-Tab, Library-Kategorie, Notizen, Einrichten, iPad), `v344.test.ts` auf „≥“, ganze Testreihe (187 + Dateien: `head -94` / `tail -n +95`), Handbuch, Lastenheft, Live-Projekt, Austausch-Eintrag 04:40 (L04 an V) `[x]`, `04_Status_Anwendung.md`.

## Nachtrag 08:30 – Lauf 390 rot, behoben

- Lauf 390 (a6e9ca7) **rot** bei `npm test`, online blieb V347. Ursache: `akzenttinte.test.ts` (Regel V258) – `.wb-lib__all` hatte `color: var(--accent)`; jetzt `var(--accent-ink)`.
- Danach **ganze Testreihe lokal grün** (187 Dateien, 0 rot; Aufruf aus `web/` mit `NODE_PATH=$HOME/vt2/node_modules:$PWD/node_modules`). Nächster Lauf nach cpo: **391** erwartet.
- **Lehre 97:** Neue CSS-Regeln mit Schrift in Akzentfarbe immer `--accent-ink`; vor jedem cpo mindestens die CSS-Tests (`akzent*`, `knopfschrift`, `signalschrift`, `kartenflaeche`, `ebenen`) aus `web/` laufen lassen.
- Der „vorbereitete Desk“ (Schritt 5, Knopf „Weiterbildung einrichten“) ist **noch nicht gebaut**.

## Nachtrag 09:15 – Ordner-Tab sprang bei Enrico sofort zurück (online, Lauf 391)

- **Befund Enrico 08:32** (App-Fenster „E-Sources“, Main Desk, Portal 11 als Stage): Rad „Ordner“ › „Zeigen“ – nur Millisekunden sichtbar, dann wieder der leere Tab. In Testbelegung und frischem Browser **nicht** nachstellbar (Ordner bleibt).
- **Diagnose über die Konsole in Enricos Fenster** (`setItem` mitgeschnitten + `storage`-Ereignisse): Nach jedem eigenen Speichern (MIT Ordner) schreibt sofort **ein anderes Dokument** `esource.workspace.v8` und `esource.sync.v1` – ohne Ordner. Über `BroadcastChannel('esource.windows')` (hello) meldet sich **kein** anderes Fenster. Wer es ist, ist noch offen (vermutlich ein Fenster/Tab mit sehr altem Stand; Enrico: im Browser kein Tab offen). **Heute Abend mit Enrico suchen** (Chrome › Fenster-Menü, Chrome-Apps, anderes Gerät mit derselben Chrome-Anmeldung ist es nicht – localStorage ist je Browser).
- **Allgemeine Regel gebaut – „Ein älteres Fenster löscht nichts, was es nicht kennt“** (`storage.ts`): Jeder Speicherstand trägt oben `_w: 1` (`stampWs`, auch `storeImported`); `sharedPart` lässt `_w` weg (zählt nicht als Änderung). Kommt per `storage`-Ereignis oder beim Aufwachen ein Stand **ohne** `_w` (`fromOldWriter`), übernimmt `useWorkspace` ihn mit `keepNewTabFields`: Ist ein Tab dort leer, hier aber nicht, bleiben die hiesigen Felder (z. B. `folder`); gelöschte Tabs/Portale bleiben gelöscht; **nicht** zurückgeschrieben (keine Schreib-Schleife). Konsole warnt einmal je Ereignis. `v348.test.ts` (3). Ganze Testreihe **188 Dateien grün**, `tsc` sauber.
- **Grenze:** Im Speicher steht weiter der Stand des alten Fensters – nach einem Neuladen von Enricos Fenster ist der Ordner-Tab wieder leer, bis das alte Fenster gefunden und geschlossen ist.
- **Lehre 98:** Bei „springt sofort zurück“ zuerst in der Konsole `setItem` und `storage`-Ereignisse mitschneiden (Zeilen im Chat V348) – zeigt sofort, ob ein anderes Dokument zurückschreibt.

## Nachtrag 10:30 – Prüfliste war am Rechner der Dozentin die erste Anzeige

- Austausch L04 10:15 (DRINGEND Datenschutz) geprüft: **keine privaten Daten öffentlich** (Info V348 10:25 an alle). Ein frischer Browser zeigte aber die fest eingebaute Prüfliste (226 Punkte) und öffnete sie als Pad.
- **Regel gebaut:** `ownPruefDevice` (`storage.ts`) – beim Laden kommt die Prüfliste nur noch dazu, wenn der Browser schon eine hatte (Sheet, `ws.pruef`, Merker `esource.pruefliste.v2`) oder mit dem Gist verbunden ist. Abgleich (`reseedPruefliste`) unverändert. `v348.test.ts` jetzt 5, Testreihe 188 grün, `tsc` sauber.
- **Achtung:** Der Browser der Dozentin hat die Prüfliste schon (Merker gesetzt) – dort bleibt sie, bis sie gelöscht wird; für den Vortrag ohnehin `/e-sources/praesentation/` nutzen.
- Offen als Angebot: Gastmodus auch ohne Live-Projekt „E-Sources“ (nur auf Bestellung).

## Nachtrag 16:35 – Wunsch: weitere Ordner (F-105)

- Enrico 16:21–16:33: Zugriff auf **weitere Ordner auf dem Mac** und **von anderen Rechnern**. Konkret: Ordner **`~/Desktop/Wissen`** (angelegt, noch leer) für Wissensdokumente (z. B. Programmierbücher) – wie der Weiterbildungsordner nur lesend, eigene Library-Kategorie, Suche, Notizen in einen eigenen Notizblock.
- Weiterbildungsordner **nicht** in „Wissen“ verschieben, solange die Weiterbildung läuft (Regelwerk, alle vier Chats und die Ordnerfreigaben hängen am Pfad `~/Desktop/WB Key Account Manager`).
- **Zu tun (V349):** Entscheidungs-Doc „F-105 Mehrere Ordner und andere Rechner“ an der Seite (Optionen: mehrere lokale Ordner je mit Name/Kategorie/Notizblock · Cloud-Ordner über iCloud auf eigenen Geräten · Cloud-Anbieter mit Anmeldung (Google Drive, OneDrive, Dropbox) · wenige Dateien verschlüsselt im Gist), erst nach Enricos Antwort bauen; Reihenfolge nach F-281 Schritt 4–7.

## Nachtrag 17:00 – Ordneransicht lesbarer (Enrico 16:39 „Hübsch ist das nicht“)

- `wbFolder.ts`: `dirLabel` (Nummer/Unterstriche weg, Umlaut-Wörter, Großbuchstabe), `fileInfo` (Titel, Art z. B. Handout, Tag, Datum, Format; Fotos „Foto 08:35“), `sizeText`. Allgemeine Regeln für jeden Ordner (auch künftig „Wissen“).
- `WbFolder.tsx`: Baum mit Pfeil (dreht beim Aufklappen), Ordnersymbol in Akzent-Tinte, Zähl-Etikett, Führungslinien, Hauptordner oben + „Weitere Ordner“; Datei-Zeile mit `DocKindIcon` (Farben F-275), Titel + Meta-Zeile, Etikett „Hell“, „neu“; Kopfzeile „n Dateien · m neu · eingelesen HH:MM Uhr“. Library-Gruppe nutzt dieselben Namen. CSS `.wb__…` ohne Schatten/Verläufe.
- Vorschau als Nachbildung geprüft (Bauen in der VM geht nicht – Mac-Module); `v348.test.ts` 9, Testreihe 188 grün, `tsc` sauber.

## Nachtrag 17:50 – Präsentation: Erklär-Modus und größere Schrift (Enrico 17:40/17:45, direkter Auftrag)

- Prüfung für P (P01 10:30): `/praesentation/` und „Ganze Anwendung zeigen“ nur Beispieldaten, eigener Speicher – Antwort an P 17:35. Offen bei P: Link „Zu meinen Daten“ ausblenden?
- **Erklär-Modus in der Präsentation** (beide Codestände `src/` und `praesentation/src/` gleich): 13 Katalog-Einträge `crm…`/`demoBar` in `explain.ts`, Texte DE (`terms.ts`) und EN (`terms.en.ts`), Knopf „Erklären“ in `DemoBar` (`CrmView.tsx`), `<ExplainMode>` in `Praesentation.tsx` (ohne Hilfe-Seite), Klasse `praes-big` am `<html>` → Erklär-Karten/Streifen/Schild in Beamer-Schrift.
- **Präsentationsansicht 150 %** (`.praes__zoom`, vorher 1.2; `.guest` = 1.2/1.5; `.praes__main` max. 1800 px), Eisenhower-Einträge `.praes .crm__quad` 17 px (× 1,5). `v337.test.ts` angepasst. Bei 1280 × 720 scrollt die Seite jetzt – Beamer im Raum ist vermutlich größer; bei der Probe mit Enrico prüfen.
- Lauf 395 grün, online geprüft (1920 × 1080): „Erklären“ › NPS → Karte in Beamer-Schrift. Danach: roter Streifen unten statt Mitte (überdeckte die Karte), Demo-Leiste 18 px.
- **Neue Rückmeldung hervorgehoben** (Enrico 17:58, nur `praesentation/src`): nach „Absenden“ in der Kundenansicht `is-fresh` + Etikett „neu“ an NPS-Kachel, Kundenzeile, Thema in Rangfolge und Eisenhower (`GuestView.onSent`, Zustand `fresh` in `CrmView`, bleibt bis zur nächsten Rückmeldung/Reset). Hergang und Darstellung an P (Austausch 18:05); neue Ersatzfotos bei 1920 × 1080 macht V auf Bestellung.
- Lauf 396 grün, online durchgespielt: NPS +11 → 0, Kundenzeile und T1 mit „neu“. **T1 bleibt nach dem Absenden auf Rang 5** – Rang 1 erst über „Vergleichen“ (5× T1 wichtiger, ↑4); Korrektur an P 18:15.
- Enrico 18:04: Erklär-Karte deckend (`:root.praes-big .tour__card`), roter Balken in der Präsentation unsichtbar (bleibt für Bildschirmleser), dafür roter Kreis `.crm__explaindot` neben der Kachel „Kundenansicht“ (18:22: eigenes Element in `.crm__kpis`, 116 px × Zoom 1,5, Aufschrift „Erklär-Modus“, Weiß auf #c5221f) (nur bei `body.is-explaining`, Klick beendet; in `OWN` von ExplainMode).
- Enrico 18:09: Link „Zu meinen Daten“ in der Präsentationsfassung entfernt (`!PRAES_FROZEN`); Idee: Teilnehmende bekommen den Link `/e-sources/praesentation/` (unbedenklich, Info an P 18:20, QR-Code auf Bestellung).
- 10.12. 07:50: kein QR-Code (BESCHLUSS an alle). 07:53: NPS-Rechnung live unter „NPS gesamt“ (`R.npsCalc`, `.crm__npscalc`, nur Präsentationsfassung); Erklärtext für den Gesprächsleitfaden an P (Austausch 08:00).
- Bruhn-Seiten entfallen (BESCHLUSS 17:50 an alle).
- Testreihe 188 grün, `tsc` sauber (beide Fassungen). **Online nach cpo: Lauf prüfen inkl. „Präsentation (eigene Kopie)“.**

## Was in V348 geschah

1. **Lauf 389 geprüft:** `completed/success`, alle Schritte grün, auch „Präsentation (eigene Kopie)“. V347 (Ordner-Tab) online, App-Kennung noch V344.
2. **F-281 Schritt 3 – Library-Kategorie „Weiterbildung KAM“ + Suche:**
   - `workspace/wbFolder.ts`: `searchWb(entries, query, max)` – jedes Wort muss im Pfad stehen (Groß/klein, Umlaute, `_ - . /` egal), `_alt_` nie, helle Fassung aus `Druckversionen hell/` nur, wenn es keine dunkle gibt; leer = neueste zuerst. `dirOf(path)`.
   - `components/WbFolder.tsx`: `WbLibraryGroup` – Kopf „Weiterbildung KAM“ mit Knopf „Ganzer Ordner (n)“; nicht verbunden: „Ordner wählen …“ bzw. „Freigabe bestätigen“ mit Hinweis, Meldung am Ort (≤ 2 s); Safari: Hinweis „kann keine Ordner lesen“; bei Suche ohne Treffer verschwindet die Gruppe.
   - `components/Bookmarks.tsx` (`CollectionDrawer`): neue Eigenschaft `onShowFolder`, Gruppe unter den Kategorien (nicht bei „Notizen von …“). `PanelFrame.tsx` übergibt `tabShow` mit `folder` und schließt die Library.
   - `workspace/useWorkspace.ts` (`tabShow`): Zeigt der Tab eine Seite, legt der Reducer **einen neuen Tab** an und zeigt dort den Ordner/die Datei (vorher passierte nichts).
   - Texte `WB_TEXT.libLabel/libAll/libAllHint/libOpenHint/libNewest`, CSS `.wb-lib…` (keine Schatten, Fokusrahmen).
   - Tests: `wbFolder.test.ts` 9 grün (2 neu), `explain.test.ts` 14 grün; `tsc --noEmit` sauber. **Ganze Testreihe noch nicht gelaufen** (Zeit) – heute Abend zuerst.
   - Handbuch Kap. 3 (neuer Absatz + Änderungsverzeichnis V348), Lastenheft F-281 (Stand) + „Gebaut V348“.
3. **Nicht angefasst:** APP_VERSION (V344), Prüfliste (226), Live-Projekt, `web/praesentation/`.

## Offen

- F-281 Schritte 4–7, Prüfpunkte, APP_VERSION, Abnahme (siehe oben). Reducer-Regel „neuer Tab, wenn der Tab eine Seite zeigt“ ist noch ohne eigenen Test (Abend: in `wbFolder.test.ts` über `reducer` ergänzen).
- Prüfpunkt 224 („Termine entfernen“) bei Enrico. F-278 Bauplan 5 (Punkt 217) nur mit Enrico.

## Prüfliste für Enrico

226 Punkte (unverändert). Neue Punkte für F-281 kommen mit der Abnahme.

## Nachtrag 11.12. 19:10 – Update R10, BESCHLUSS R8 (Tagesordner + Ukrainisch)
- `wbFolder.ts`: helle Fassung = **gleicher relativer Pfad** unter `Druckversionen hell/` – auch innerhalb von `Ukrainisch/` (`Ukrainisch/eigene Handouts/…` zu `Ukrainisch/Druckversionen hell/…`); ältere flache Ablage bleibt als Rückfall. Neu `isLightPath()` (hell auf jeder Ebene). Kyrillische Namen getestet (Suche „кампаніями“).
- Tagesordner `2026-12-10_Tag-04` heißen in der Ansicht „Tag 4 · 10.12.2026“, datierte Ordner neueste zuerst.
- `WbFolder.tsx`: „Hell“-Kennzeichen über `lightOf` je Pfad statt Dateiname.
- Tests: v348.test.ts +4 (13). Volle Suite 188 Dateien grün (textzeichen: Pfeil ↔ im Kommentar entfernt, Regel V180).
- Austausch: 13:50 und 14:05 (L06) → erledigt V348.

## Nachtrag 12.12. 07:55 – Bestellung P02: Scoring + Eisenhower aus den Teil-Scores (nur web/praesentation/)
- Neu `praesentation/src/workspace/scoring.ts` (Regeln siehe Kopf), `crmDemo.ts`: `DEMO_ABC` (Kunde → A/B/C), `DEMO_EFFORT` (Thema → 1–5).
- `CrmView.tsx` (Präsentation): Rad „Darstellung der Themen“ und Häkchen dringend/wichtig entfernt; `.crm__eval` mit Rang | Eisenhower oben, Scoring-Tabelle darunter; nach der Kundenansicht „neu“ + alter Wert (`before`-Stand beim Absenden).
- Erklär-Modus: `crmTopicWheel` raus, `crmScore` neu, `crmMatrix` neu getextet (DE+EN).
- Zahlen weichen von E-P01 ab (an P gemeldet 07:55): T1 2,7 → 3,5, Rang 5 → 1, planen → sofort.
- Test `src/workspace/v348scoring.test.ts` (4). Volle Suite 188 grün + 4.
- Offen: nach cpo online prüfen (1280 × 720, 150 %), Ersatzfotos, Meldung an P, P02-Einträge erledigt markieren.

## Nachtrag 12.12. 08:10 – Präsentation Feinschliff (Läufe 403–405)
- Portfolio-Design (Neumorph-Karten, rote Eyebrows, Pillen-Knöpfe), Schritt-Köpfe 1–2–3 nach Folie 7, oben Paarvergleich volle Breite, darunter Scoring | Eisenhower (1,6 : 1); unter 1100 px untereinander.
- Ersatzfotos: 13 Bilder (2560 × 1440) aus lokalem esbuild-Bau im Cloud-Arbeitsbereich (`/opt/npm-tools/node_modules/@esbuild/linux-x64/bin/esbuild`, react/formulajs per tgz vom Gerät, pagedjs-`?url` gestubbt) + Playwright/Chrome, `locale de-DE`, `color_scheme dark`. Alte Fassungen in `_alt_2026-12-12/` und `_alt_2026-12-12_0805/`.
- Austausch: P02 07:08/07:10 erledigt; an P 07:55 (Zahlen), 07:50 (Folie 7 „Gewichte“), 08:20 (Fotos).
- 08:15 Kundenansicht (Enrico 08:09): im Demo-Bereich vorausgefüllt (Thema T1 + Text der Karte), nur noch NPS wählen; die 3 pulsiert mit „Hier klicken“, danach Pfeil „Jetzt senden →“ an „Senden“. Geber jetzt „Frau K. Beispiel · Hanse College Hamburg“ (statt „Dozentin … · Bildungswerk“), ohne „Beispiel – fiktiv“ (`DEMO_REAL`). Neuer Eintrag bleibt überall markiert (NPS, Kundentabelle, Rang, Scoring, Eisenhower).
- 08:52 „Dozentin“ nirgends mehr (Enrico 08:49): `refreshDemoPersons()` in crmDemo.ts stellt beim Laden gespeicherte Demo-Stände auf aktuelle Namen/Firmen um (storage.ts `loadDemo`); Erklär-Karte und Prüfliste (Präsentation) ohne „Dozentin“. Feedbackgeber klein/grau unter jedem Thema im Paarvergleich (`.crm__givers`). Test v348scoring +1 (5).
- 09:20 Bestellung P02 07:40 (b) + 07:46: Eisenhower mit Achsen (oben dringend | nicht dringend, links wichtig | nicht wichtig, `.crm__mx`), Feldnamen kurz (Sofort/Planen/Abgeben/Später), Themen untereinander mit rotem Aufzählungspunkt, nach Score sortiert (scoreMatrix übernimmt die Score-Reihenfolge). 07:40 (a) erledigt mit „Frau K. Beispiel · Hanse College Hamburg“ (Enrico 08:49). **Offen 07:40 (c):** Einzelfotos Scoring-Tabelle und Eisenhower-Matrix (nachher) – mit den nächsten Ersatzfotos.
- **Offen – BESTELLUNG P02 09:10 „Vom Opponenten zum Promotor“** (siehe Austausch, ganz lesen). Plan V348 (noch nicht gebaut):
  1. `crm.ts` (nur Präsentation): NPS je Person = **letzte Bewertung** (npsBoard gesamt und je Kunde) → nach dem 2. Feedback NPS 0 → +20 (5/2/3 von 10), Hanse College −100 → +100.
  2. Damit die Schleife von Frau K. offen ist, muss ihre Rückmeldung „erledigt“ sein: im Demo nach dem Paarvergleich (T1 auf Rang 1) an der T1-Zeile markierter Knopf **„Umsetzen“** („Hier klicken“) → alle T1-Rückmeldungen `done`, T1 „umgesetzt“ (Feld am Thema, z. B. `done: true` in praes FeedbackTopic + parseTopics).
  3. LoopItem: im Demo bei Frau K. Antwort **vorausgefüllt** (Text aus Bestellung), Knopf „Zurückmelden“ markiert.
  4. GuestView: wenn Frau K. eine Antwort hat → oben „Antwort von ESources“ (Nachricht), darunter 2. Feedback vorausgefüllt (T1, Text aus Bestellung), **9 markiert**, „Jetzt senden →“.
  5. Nach dem Senden kurz am Eintrag „Vom Opponenten zum Promotor“; „neu“ + alte Werte durchgestrichen (NPS-Kachel, Kundentabelle).
  6. Scoring/Eisenhower: umgesetzte Themen raus aus Rang/Matrix, als graue Zeile „umgesetzt“ unter der Tabelle bzw. Feld „Erledigt“ unter der Matrix (Vorschlag – Zahlen an P melden).
  7. „Demo zurücksetzen“ stellt alles her; Ersatzfotos Schritt 1–3 + Einzelfotos (07:40 c); Meldung an P mit allen Endzahlen.
