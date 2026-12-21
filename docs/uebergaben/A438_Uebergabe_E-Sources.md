# A438 – Übergabe E-Sources (ES-zen: graue Knöpfe als Onyx und Porzellan mit doppelter Kante, Plan ohne Verrutschen)

Stand: 21.12.2026, Vormittag · Chat A438 · Nächster Chat: **A439 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A439 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A438: graue Knöpfe, Plan in „Oft genutzt“, Lehren 309–310) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3191 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten; Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A438 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A439
1. **A438 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A439“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur). Zuerst neu laden.
   - Graue Knöpfe und Kacheln: Onyx bzw. Porzellan mit doppelter Kante; Orange und Räder unverändert.
   - „Oft genutzt“: jeden Haken setzen, auch bei Bedarf – nichts rutscht; Anheften, Lösen, „Rückgängig“ – Fokus auf der Kachel.
   - „Beim Arzttermin zeigen“ ohne leere Fläche neben einer kurzen Karte; „Meine Praxen“ › „Praxis entfernen …“ mit Nachfrage.
2. Rückmeldungen von Enrico bearbeiten – zu den grauen Knöpfen, zum Bericht je Arzt, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
3. Danach aus „Offen“.
4. Am Ende: Übergabe A439, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A438
- **Online-Lauf zu `ea6b921` (A437):** build „success“ 08:46:36 UTC, deploy „success“ 08:46:55 UTC; Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (auch am Ende noch einmal).
- **A437 online** (Prüfprofil „Prüfung A438“, gelöscht): Bericht je Arzt per Tastatur (anlegen, wählen, speichern, „Auswahl ändern“, „Nicht ändern“, wieder öffnen auf „Allgemein“, Tagesbericht ohne Zeitraum, Arztansicht, „Meine Praxen“), Rad „Zeitraum“ aus allen vier Seiten, „Oft genutzt“, X im Fenster, dunkel und hell, breit und 390 px. PDF und PIN-Hinweis im Testbrowser im Container (PIN nicht eingetippt, nur Prüfwert gesetzt).
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container: 76 Ansichten (dunkel und hell, 390 und 1160 px), Kontrast ≥ 4,5 : 1, nichts abgeschnitten, keine Fehler in der Konsole. Nicht am echten iPhone.

## Gebaut in A438
- **Graue Knöpfe und Kacheln noch edler** (Enrico 09:55): `--key-*`, `--key-drop`, `--main-lift` in `zen.css`. Vier Fassungen verglichen, Bild ging an Enrico.
- **Behoben:** Uhrzeit der Einnahme brach mitten um, Bedarf-Mittel schoben alles darunter weg (`.medday__state`, `.medday__none`); Fokus nach „Lösen“ und „Rückgängig“ (`toTile`); Lücken in der Arztansicht (`ui/useMason.ts`); unterste Zahl der Achse berührte das erste Datum; „Praxis entfernen …“ jetzt mit Nachfrage; „PDF gesichert“ blieb beim Wechsel der Praxis stehen.
- Test `a438.test.ts` (6), a401 angepasst. **Ganzer Lauf 3191 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, Hilfe, LIESMICH (Regeln A438, Lehren 309–310), Lastenheft F-282, `live_project.py A438 2026-12-21`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A438 für Enrico (wenn er Zeit hat)
1. Sind die grauen Knöpfe und Kacheln jetzt edel genug, dunkel und hell, auch am iPhone?
2. „Oft genutzt“: ein Mittel bei Bedarf abhaken – bleibt alles stehen?

## Offen
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- Im eingebauten Browser liegt noch das Prüf-Produkt „Prüfteig A420“ (eigene Produkte gelten geräteweit).
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A438, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Werkzeuge
- **Ganzer Testlauf im Container** statt in der VM: Repo klonen, `npm ci` im Ordner `web`, geänderte Dateien darüberlegen, `npx vitest run` (rund 160 s am Stück). Geänderte Dateien danach über `device_commit_files` zurück.

## Lehren
- **309:** Wer an ein vorhandenes Ding etwas Wertvolles hängt, prüft auch, wie man es löscht.
- **310:** Ob etwas verrutscht, mit langen Texten und aus der kürzesten Ausgangslage messen.
