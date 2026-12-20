# A414 – Übergabe E-Sources (ES-zen: A413 online geprüft; Griff mit vier Pfeilen, Gruppe beim Zurückschieben, „Wert speichern“ in einer Zeile)

Stand: 20.12.2026, Mittag · Chat A414 · Nächster Chat: **A415 E-Sources** · ein Commit (nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A415 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A414: `homeGroup`/`groupAt`, Symbol `dragMove`, `.hint .icon`) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2991 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (liegt unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A414 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A414 neu angelegt).

## Auftrag A415
1. **A414 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A415“, danach löschen, Darstellung „Dunkel“): Plan mit Gruppe „Kraft“ (3 Übungen) und „Rumpf“ (1 Übung, zuletzt). In „Plan ändern“ am Griff der Rumpf-Übung Pfeil hoch, dann Pfeil runter → Überschrift „Rumpf“ ist wieder da. Griff zeigt vier Pfeile, im Hinweis „Zum Sortieren am Griff ✥ ziehen“ in einer Zeile. Im Training steht der Haken neben „Wert speichern“. 390 px und Tastatur.
2. Rückmeldungen von Enrico (Kurzbefehl „ES-zen-Werte“, Training am iPhone, Prüflisten) bearbeiten, wenn sie kommen.
3. Doc A409b W1–W8 und Doc A412 V1–V8 sind nach Vorschlag gebaut – widerspricht Enrico bei einer Nummer, anpassen.
4. Am Ende: Übergabe A415, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A414
- **Online-Lauf zu `90878ec` (A413) grün:** build (mit „Run npm test“) und deploy „success“, Anmerkungen nur Node-20-Hinweise. „2 Aus ES-zen“ und Briefkasten (`offen: []`) leer.
- **„In App öffnen“ zeigt das E statt das Z** (Enrico 12:44, Bildschirmfoto): Ursache: Die E-Sources-App ist in Chrome für `/e-sources/` installiert (ihr Manifest hat keinen `scope`, gilt also für den ganzen Ordner), ES-zen liegt darunter in `/e-sources/es-zen/`. Solange ES-zen nicht selbst installiert ist, bietet Chrome dort E-Sources an. Online geprüft: ES-zen-Manifest hat `id`/`scope` `./`, Symbole `?v=z2`. Sobald ES-zen installiert ist, nimmt Chrome den genaueren Bereich → Z. Kein Code nötig.
- **A413 online (Prüfprofil „Prüfung A414“, danach gelöscht – 0 Profile, nichts von A414 übrig, `dark`):**
  - Plan ändern: kein Haken „Mit Gewicht“ ✓; Griff + Pfeil hoch/runter verschiebt, Fokus bleibt am Griff ✓; Ziehen mit der Maus (Liegestütz vor Kniebeuge) ✓; „i“ mit Beschreibung, Link darin `target=_blank` anklickbar ✓ (auch im Training); „Änderungen übernehmen“ → „Plan geändert ✓“.
  - Training heute: Gewicht-Rad bei jeder Übung ✓; „Wert speichern“ ohne Wert → „Erst einen Wert einstellen.“, nach 2 s weg ✓; mit Wert → zu („12, 5 kg · rotes Band | Ändern“), Fokus auf nächste offene Übung ✓; „Ändern“ öffnet ✓; „Zuletzt benutzt: rotes Band“ ✓; Griff im Training → Satz „Die neue Reihenfolge gilt für dieses Training. Mit „Änderungen übernehmen“ …“ ✓.
  - Nur Gespeichertes zählt: Kniebeuge gedreht, nicht gespeichert → vor „Fertig“ „Gedreht, aber nicht gespeichert – zählt nicht: „Kniebeuge“.“, nach „Fertig“ leer ✓; Tag in der Tabelle → Training zugeklappt ✓; „Nicht gemacht“ → „Nicht gemacht – zählt nicht ✓“ ✓.
  - Plan umbenennen → „Plan geändert ✓ – neuer Name auch in 1 Training“, Tagesliste und Überblick mit neuem Namen ✓.
  - Seiten-Rad: Eintragen · Training · Überblick · Workbooks; Workbooks mit „Tag“, Woche → Überblick, Tag → Workbooks, kein Springen ✓.
  - Suche: Esc schließt, Fokus zurück auf „Suchen“ ✓; Treffer „Stress“ unter „Was mir guttut“ liegt oben ✓.
  - 390 px: Seite Training, „Plan ändern“, „Training heute“ ohne Überstand ✓.

## Behoben in A414 (beim Prüfen gefunden)
- **Griff zeigte „→|“ statt vier Pfeilen:** `<Icon name="move">` ist im Symbolsatz von E-Sources „verschieben nach …“. Neues Symbol `dragMove` (vier Pfeile) in `web/src/workspace/icons.ts`, in `DragSort.tsx` und beiden Hinweisen in `Train.tsx`.
- **Symbol im Hinweis stand auf eigener Zeile** (`.icon { display: block }`) → `.hint .icon { display: inline-block; vertical-align: -2px }`.
- **Haken über „Wert speichern“ statt daneben** (`.go` ist `display: block`) → `.today__take` als `inline-flex`.
- **Gruppe ging beim Hin- und Zurückschieben verloren:** Plank (einzige Übung in „Rumpf“) Pfeil hoch → „Kraft“, Pfeil runter → blieb „Kraft“, die Überschrift „Rumpf“ war weg (auch in der Tabelle). `T.moveEx(plan, id, to, home)` mit `T.homeGroup` (Gruppe im gespeicherten Plan) und Regel `T.groupAt`: Nachbar in der Heimgruppe › am Rand zurück in die Heimgruppe › eigene Gruppe › Gruppe des Nachbarn. In „Plan ändern“ ist der gespeicherte Plan `stored`, im Training `plan`.
- Tests `a414.test.ts` (6). **Ganzer Lauf 2991 grün** (1407 + 840 + 744), Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, `live_project.py A414 2026-12-20`.

## Für Enrico
ES-zen neu laden. **ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“ bzw. „ES-zen installieren“) – danach zeigt „In App öffnen“ das Z. Training: Der Griff hat jetzt vier Pfeile; schiebst du eine Übung zurück, bekommt sie ihre Gruppe wieder.

## Prüfliste A414 für Enrico (wenn er Zeit hat)
1. ES-zen in Chrome installiert → auf `…/e-sources/es-zen/` zeigt „In App öffnen“ das Z?
2. Griff mit vier Pfeilen gut zu erkennen (Mac und iPhone)?
3. Übung per Griff in eine andere Gruppe und zurück → alte Gruppe wieder da?

## Offen
- **Tabelle und Reihenfolge im Training:** Die Tabelle folgt immer dem Plan (wie das Blatt). Eine nur im Training geänderte Reihenfolge steht nicht in der Tabelle und auch nicht beim Wiederöffnen eines gespeicherten Trainings – erst mit „Änderungen übernehmen“. Die Prüfliste A413 erwartete das anders („nach „Fertig“ steht die Reihenfolge des Trainings in der Tabelle“). Falls Enrico es so will: beim Wiederöffnen `local` aus der Reihenfolge von `s.done` bauen.
- **Plan übernehmen aus Text:** eine reine Liste von Namen ohne Werte („Kniebeuge / Liegestütz …“) wird nicht erkannt („Darin habe ich keine Übungen gefunden.“) – nur mit Spalten. Vielleicht Namen allein als Übungen ohne Tage nehmen.
- Mausrad dreht beim Scrollen die Räder mit (harmlos, aber störend) – Idee aus A413.
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A414, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **255:** Ein Symbolname aus dem gemeinsamen Symbolsatz von E-Sources bedeutet dort etwas Bestimmtes (`move` = „verschieben nach“). Vor dem Benutzen in `icons.ts` nachsehen, wie es aussieht.
- **256:** Eine Regel „nimmt die Gruppe des neuen Nachbarn“ muss Hin und Zurück überstehen – sonst verschwindet eine Gruppe mit nur einem Mitglied schon nach zwei Pfeiltasten. Die gespeicherte Gruppe mitgeben.
- **257:** `.icon { display: block }` gilt auch mitten im Text und in Knöpfen mit `display: block` – Symbol und Wort brauchen `inline-block` bzw. `inline-flex`.
- **258:** „In App öffnen“ in Chrome nimmt die installierte App, deren Bereich (`scope`) die Adresse enthält. Eine App ohne `scope` gilt für ihren ganzen Ordner – auch für eine zweite App darunter, solange diese nicht installiert ist.
