# A437 – Übergabe E-Sources (ES-zen: Bericht je Arzt, übersichtlichere Berichte, graue Knöpfe edler, X mit Abstand)

Stand: 21.12.2026, Vormittag · Chat A437 · Nächster Chat: **A438 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A438 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A437: graue Knöpfe `--key`, Kopf der Fenster, Bericht je Praxis, Lehren 307–308) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3185 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; 3–4 Minuten; Zwischendatei nur unter `$HOME/w`, `head_sha` und Uhrzeit mit ausgeben, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A437 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` **im Vordergrund neu installieren**, Lehre 279). **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“.

## Auftrag A438
1. **A437 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A438“, danach löschen, dunkel und hell, breit und 390 px, per Tastatur). Zuerst neu laden.
   - Graue Knöpfe und Kacheln: Graphit bzw. Perlmutt mit Chromkante, gedrückt und gewählt eingesenkt; Orange und Räder unverändert; „Beim Arzttermin zeigen“ weiter schlicht.
   - Fenster öffnen: X mit Abstand zum Rand, in einer Flucht mit dem Inhalt; per Tastatur mit Rahmen, mit dem Finger ohne.
   - Rad „Zeitraum“ aus allen vier Seiten auf „Tag“ und zurück: Rad und Seite stimmen immer überein.
   - „Oft genutzt“: Anheften, Lösen, „Rückgängig“ neben der Überschrift, „Eingetragen“ in der Kachel, letzten Plan-Haken setzen – nichts rutscht.
   - **Bericht je Arzt:** anlegen, Bereiche wählen, speichern, Fenster schließen, wieder öffnen (steht auf „Allgemein“), Namen antippen, PDF und Arztansicht; „Auswahl ändern“, „Nicht ändern“; über „Meine Praxen“; Tagesbericht ohne Zeitraum; Workbooks mit PIN gesperrt → Hinweis.
2. Rückmeldungen von Enrico bearbeiten – zum Bericht je Arzt, zur neuen Oberfläche, zu den Rädern am iPhone und mit seiner Maus und zum QR-Code am iPad.
3. Danach aus „Offen“.
4. Am Ende: Übergabe A438, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A437
- **Online-Lauf zu `f271b14` (A436):** build „success“ 08:00:19 UTC, deploy „success“ 08:00:52 UTC; Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer (auch am Ende noch einmal).
- **A436 online** (Prüfprofil „Prüfung A437“, gelöscht): Räder (Schwung, Anhalten, Mausrad, Pfeile, Pos1/Ende, Zahl eintippen, „Eintragen“ mitten im Lauf), Umschalt-Räder je Klick eins weiter, „Oft genutzt“, Arzttermin ohne Schatten, dunkel und hell, breit und 390 px. Finger nachgestellt, nicht am echten iPhone.
- **Neuer Stand vor dem Hochladen** im Testbrowser im Container: 296 Ansichten (dunkel und hell, 390 und 1160 px), jeder Knopf auf Kontrast ≥ 4,5 : 1 und abgeschnittenen Text geprüft; kein echter Befund (Meldungen „P“ = Kennzeichen und „Ruhe“ = Farbformat sind Messfehler). Zeitraum-Rad, Meldungen und Fokus per Tasten geprüft.

## Gebaut in A437
- **Graue Knöpfe und Kacheln edler** (Enrico 09:05): `--key`, `--key-glow`, `--key-sheen`, `--key-rim`, `--key-lift`, `--main` in `zen.css`; „Strichcode“ ohne gestrichelten Rahmen.
- **X im Fenster** (09:06, Bild vom iPhone): `.sheet .pad__head`, `data-touch` aus `ui/focusKeep.ts`.
- **Bericht je Arzt, Praxis oder Institut** (09:24): `Praxis.report`, `model/praxisReport.ts`, `ui/PraxisReport.tsx`, `ui/ReportSheet.tsx` neu; Kopf nennt die Praxis; Hilfe und Datenschutz (Stand 21.12.2026) ergänzt.
- **Berichte übersichtlicher** (09:25): `focus`, `medSplit`, `doc.pairs`, „Wie ausführlich?“ (`b:tage`). Beispiel mit 30 Tagen: 2 statt 7 Seiten. Im Container als PDF gerendert und angesehen, auch per Tastatur durchgegangen.
- **Beim Prüfen gefunden und behoben:** Rad „Zeitraum“ vom Überblick auf „Tag“ ohne Wirkung (`turn`, dazu Rückstellung in `useBand`); „Rückgängig“ in „Oft genutzt“ brach mitten im Wort um, die Meldung schob Kacheln weg; Hinweis zum Beipackzettel verschob beim letzten Haken die Liste; Überschrift „Medikamente“ jetzt wie die anderen.
- Test `a437.test.ts` (13), a422, a435 und a436 angepasst. **Ganzer Lauf 3185 grün**, Typprüfung sauber, Probebau gelungen.
- Handbuch, LIESMICH (Regeln A437, Lehren 307–308), Lastenheft F-282, `live_project.py A437 2026-12-21`.

## Für Enrico
ES-zen neu laden (ggf. „Neue Fassung da – Jetzt laden“). **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“). „Werte aus Health“, das Training und die PIN-Sperre prüfst du selbst.

## Prüfliste A437 für Enrico (wenn er Zeit hat)
1. Gefallen die grauen Knöpfe und Kacheln jetzt, dunkel und hell?
2. iPhone: Fenster öffnen – steht das X frei und ohne Rahmen?
3. Bericht für einen deiner Ärzte festlegen und einmal erstellen – ist er so übersichtlich, wie du ihn dir vorstellst?

## Offen
- Seite „Eintragen › Medikamente“: Kacheln haben weiter farbige Rahmen mit Legende „Farbe = Art“ – ob dort auch nur der Streifen links bleiben soll (Frage an Enrico).
- Bericht je Arzt: ein Zeitraum „seit dem letzten Termin“ wäre möglich – nur auf Enricos Wunsch.
- Bei Bedarf-Mitteln wächst das Feld um eine Zeile, wenn die Uhrzeit dazukommt – darunter rückt alles um diese Zeile.
- Im eingebauten Browser liegt noch das Prüf-Produkt „Prüfteig A420“ (eigene Produkte gelten geräteweit).
- Plan oben in „Oft genutzt“ bleibt nach Uhrzeit geordnet, nur die Angehefteten nach Häufigkeit.
- „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so, bis Enrico etwas anderes sagt.
- Ob „Oft genutzt“ auch auf Training, Überblick, Workbooks stehen soll (heute nur „Eintragen“ + Alt/⌥+O).
- Eigene Produkte geräteweit (Frage).
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung Trainingsblatt (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A437, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9. Hersteller bei einmaligen Einträgen ohne Kachel nur auf Enricos Wunsch.

## Lehren
- **307:** Ein Bedienelement, das seine Stellung selbst anzeigt, muss prüfen, ob sie gilt – jede Stellung aus jeder Ausgangslage prüfen.
- **308:** Zwischendateien in der VM nie unter festem Namen in `/tmp`; beim Online-Lauf `head_sha` und Uhrzeit mit ausgeben.
