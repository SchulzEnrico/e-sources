# A417 – Übergabe E-Sources (ES-zen: A416 online bestätigt, weitere Reihen in einer Flucht)

Stand: 20.12.2026, Nachmittag · Chat A417 · Nächster Chat: **A418 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A418 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Stand A417: `.dial__all`, `chips--even`, „nicht global `.chips`“, Fokus nach „Hinzufügen“) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3018 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A417 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` in A417 neu angelegt).

## Auftrag A418
1. **A417 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A418“, danach löschen, „Dunkel“, breit und 390 px): Auswahl unter Rädern (Gast › „Abmelden nach …“: 3 bzw. 4 gleich breite Spalten), „Wasser“ eintragen (Gläser/Flaschen/ml, „Nur ein Teil von 1 Glas?“, „Gemischt mit oder dazu“, „Wie ging es?“ gleich breit, „Anderes suchen“ ohne Überstand), Timer bei einer Sekunden-Übung (+15 s / Neu starten / Ton gleich breit, „Abbrechen“ volle Zeile), Rundgang im Training („Weiter“ bleibt an seinem Platz), Menü oben („Synchronisieren“ und „Werte aus Health“ gleich breit, Text bündig), ärztliche Empfehlungen „Springen zu“ (2 × 2, gleich hoch). „Plan ändern“ › „Weitere Gruppe“ › Hinzufügen → Fokus im Feld. Alles vorab per eingeschobenem Stil online geprüft – nur bestätigen.
2. **Weitere `.chips`-Gruppen einzeln ansehen** (nicht global umstellen, s. LIESMICH): Kandidaten „Kacheln zum Start“ (Willkommen), Gruppen-Chips in „Plan ändern“, „Zuletzt genommen“ (`habit__recent`, `owntile__recent`), `ex__used`, `ex__others`, `arts`, `about__now`, `chips--size`, `chips--day`, Wochentage (Mo–So kompakt lassen). Dazu `.fedask div`, `.invite div`, `.row--hint div`, `.friends__list .row`, `.fb-row`. Im Browser ansehen, nicht nach Gefühl.
3. Rückmeldungen von Enrico (Kurzbefehl „ES-zen-Werte“, Training am iPhone, Prüflisten) bearbeiten, wenn sie kommen. Doc A409b W1–W8, Doc A412 V1–V8, Doc A415 R1–R3 bleiben nach Vorschlag – widerspricht Enrico bei einer Nummer, anpassen.
4. Am Ende: Übergabe A418, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A417
- **Online-Lauf zu `2f9560a` (A416)**: build und deploy „success“, Anmerkungen nur Node-20-Hinweis. „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A416 online** (Prüfprofil „Prüfung A417“, danach gelöscht, `dark`): Plan aus Namensliste (Kraft: Kniebeuge, Liegestütz, Klimmzug; Rumpf: Plank). „Plan ändern“: Gewicht-Vorgabe 10 kg per Tastatur ✓, Band „rotes Band“, „Weitere Gruppe“ „Beine“ → Chip sofort bei Liegestütz ✓, Band sofort in der Liste bei Liegestütz ✓, Chip „Rumpf“ an/ab ✓, „Plan geändert ✓“. Training: „auch Beine“ ✓, Gewicht-Rad startet auf 10 kg ✓, Band vorausgefüllt ✓; Kniebeuge 12 gespeichert, Liegestütz „Nicht gemacht“, Klimmzug mit 0 → „Nicht gemacht“, Fokus springt jeweils weiter ✓; „Wert speichern“/„Nicht gemacht“ gleich breit (330 bzw. schmal untereinander) ✓. Tabelle „12, 10 kg“ ✓; Tag oben → Liegestütz, Klimmzug und die leere Plank als „Nicht gemacht“ ✓. Plan-Knöpfe gleich breit, „Training heute“ einzeilig (auch 390) ✓. Medikamente am Tag (Magnesium 08:00, Ibuprofen bei Bedarf zweimal): breit Uhrzeit/Name/Knopf bündig (27/95/555 px), Einnahmen darunter ✓; 390 px Knopf unter dem Namen, Name 268 px, kein Überstand ✓. Gewohnheiten: „Einstellen“/„Fragebögen“/„Hilfe und Beratung“ gleich breit (248 bzw. 336) ✓.
- Zweites Prüfprofil „Prüfung A417b“ für Menü und Räder, danach gelöscht. Kein Profil übrig.

## Gebaut in A417 (Regel Enrico 13:19 „in einer Flucht“)
- Vorher je Stelle online per eingeschobenem `<style>` gemessen (Lehre 264). Gestaffelt waren: Timer (63/138/101 px), „Springen zu“ (122/122/202/68), „Abmelden nach …“ (115/126/123/105, dann 200/200), „Nur ein Teil …“ und „Gemischt mit oder dazu“ nach Text, Menü oben (171/179, Text bei 337/345), Rundgang „Zurück“ 76 / „Weiter“ 91 (Weiter wanderte je Schritt).
- CSS am Ende von `zen.css` (Block „A417“): `.ttimer__do`, `.gd__foot`, `.chips.jumps`, `.moodbox__foot`, `.consent__more`, `.movevit__when/__add`, `.dial__all`, `.syncbar > .btn`, `.chips--even`/`.chips.adds-edit`. `Chips` in `ui/Sheet.tsx` trägt `chips--even`, „Springen zu“ in `ui/Soll.tsx` `chips jumps`.
- `AddGroup` (`ui/Train.tsx`): Fokus nach „Hinzufügen“ zurück ins Feld (vorher blieb er auf dem abgeschalteten Knopf).
- Tests `src/a417.test.ts` (4). **Ganzer Lauf 3018 grün** (1419 + 843 + 756) nach der letzten Änderung, Typprüfung sauber, Probebau gelungen. Handbuch Kap. 15 und Änderungsverzeichnis, LIESMICH, Lastenheft F-282, `live_project.py A417 2026-12-20`.

## Für Enrico
ES-zen neu laden. **Erinnerung: ES-zen am Mac in Chrome als App installieren** (Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“).

## Prüfliste A417 für Enrico (wenn er Zeit hat)
1. Training › Timer bei einer Sekunden-Übung: Knöpfe gleich breit?
2. „Wasser“ antippen: Gläser/Flaschen/ml, „Nur ein Teil von 1 Glas?“ und „Gemischt mit oder dazu“ in gleich breiten Spalten? Gefällt dir das, auch wenn es etwas mehr Platz braucht?
3. Menü oben: „Synchronisieren“ und „Werte aus Health“ gleich breit?
4. Rundgang: „Weiter“ bleibt bei jedem Schritt an derselben Stelle?
5. Aus A416 weiter offen: Esc in „Ärztliche Empfehlungen“ (aus dem Medikamenten-Plan) geht ins Menü statt ganz zu schließen – so lassen?

## Offen
- Eigene Produkte geräteweit (Frage), E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A417, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.
- Hersteller bei einmaligen Einträgen ohne Kachel und ohne Plan nur auf Enricos Wunsch (`Once` hat kein `herst`).

## Lehren
- **265:** `.chips` ist der allgemeine Baustein für 45 Stellen – darunter Fieldsets mit eigenem Inhalt (`.chips.movevit`) und kurze Reihen (Wochentage). „In einer Flucht“ dort nur je Stelle mit eigener Klasse umstellen (`chips--even`), nie den Baustein global.
- **266:** Ein Rundgang-Knopf „Weiter“ mit Breite nach Text wandert, sobald „Zurück“ dazukommt – feste Breite hält ihn am Platz.
