# A494 – Übergabe E-Sources („Meine Angaben“ füllt Kontaktformulare mit einem Klick)

Stand: 24.12.2026 mittags · Chat A494 · Nächster Chat: **A495 E-Sources** · **ein Repo** nach Enricos „cpo“: E-Sources

## Versionen, die nach dem cpo gelten müssen
| Teil | Version | Was zu tun ist |
| --- | --- | --- |
| E-Sources im Browser und in der Desktop-App | **A494** | einen Desk neu laden, die anderen folgen |
| Hülle der Desktop-App | **1.6.0** | **neu bauen**, erst wenn A494 online ist. Macht Claude über den Finder (Lehre 434), Enrico muss nur Finder und E-Sources freigeben |
| ES-zen | **A494** | nichts |
| Erweiterung „E-Sources Untersuchen“ | **1.1.0** | nicht neu laden |

## Startanweisung für den neuen Chat
> Das ist Chat **A495 E-Sources**. **Möglichst selbstständig arbeiten**, Enrico will wenig klicken. Zuerst diese Datei, dann Lastenheft **F-289**, **F-288**, **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–478). **Zuerst `git log -1` und `git status` lesen** (in der VM nur lesend, `GIT_OPTIONAL_LOCKS=0`, Lehre 392): Steht A494 noch nicht im Commit, fehlt das cpo. Dann auf den Dateien im Projektordner weiterbauen und den Commit-Text für A494 und A495 zusammen liefern. Nach dem cpo: Online-Lauf prüfen (build und deploy grün, 0 Anmerkungen; GitHub-API mit `curl` aus `device_bash`). **Vor dem Bauen der Hülle** `desktop/protokoll/bau.jsonl` und die Fassung der gebauten App lesen (Lehre 478). Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) und „2 Aus ES-zen“ nachsehen. Prüflisten A379–A494 und P9 (76/75) kommen von Enrico, nicht danach fragen. Schutzregeln aus Doc A362 gelten fest. **PIN, Kennwörter und Schlüssel tippt Claude nie ein** (Lehre 282).

## Geändert in A494
- **„Meine Angaben“ (F-289, Enrico 12:06 und 12:08):** Name, Anschrift, Telefon und E-Mail einmal eintragen, ein Klick in ein leeres Kontaktfeld füllt das ganze Formular. Fenster unter Zahnrad › Daten & Geräte, mehrere Sätze, je Seite abschaltbar, ⌘⇧E und Personen-Knopf ohne Menü. Verschlüsselt nur auf diesem Mac. Entscheidungen M1–M8 im Doc „A494 – Kontaktdaten mit einem Klick“ (https://claude.ai/artifact/CpHan6peY9azqNGZrxrggt, PDF in `docs/Arbeitspakete/`).
- Apples „Kreditkarte“ öffnet jetzt bei jedem Klick in ein leeres Kartenfeld, vorher nur einmal je Seite.
- **Am Mac bestätigt:** kein Absturz mehr nach der Anmeldung bei der Telekom (11:48, zwei Anmeldungen, Hülle 1.5.2); Apples „Kontakt“ öffnet am richtigen Feld (12:05).
- A493 (`43fb7df`) online geprüft: build und deploy „success“, 0 Anmerkungen.
- Neu: `desktop/e-sources/angaben.js`, `web/src/components/MyDetails.tsx`, `a494.test.ts`, `desktop/pruefen/angaben.mjs`, Lehren 476–478. 3643 Tests.

## Mit Enrico, immer nur ein Schritt
1. **„Meine Angaben“ am Mac:** Hülle 1.6.0 baut Claude. Enrico trägt seine Angaben selbst ein, dann Testseite https://rsolomakhin.github.io/autofill/ (nie „Submit“, das geht an einen fremden Server). Erscheint das Menü am Feld, sind alle Felder richtig gefüllt?
2. **Karte (F-289):** auf derselben Seite unter „Credit Card autofill“ in ein leeres Feld klicken. Öffnet sich Apples „Kreditkarte“?
3. **Gelbe Leiste „Anmeldung speichern?“ (F-288):** noch nicht gesehen. Sie kommt nur bei neuen oder geänderten Passwörtern, Telekom und GMX sind schon gespeichert. Ergibt sich bei der nächsten neuen Anmeldung.
4. Passwörter aus Chrome nach „Passwörter“ übernehmen (K2), nur wenn Enrico das will. Die Zwischendatei ist unverschlüsselt und muss danach weg.
5. „New“ in „Notes & Docs“: Das Rad steht auf „Pad“, „Slot“ wechselt nach „Sources“.
6. Ziehen am Mac: ein Sheet am Reiter und einen Tab. Pad zurück in den Main Desk: Der leere Notizblock muss verschwinden.
7. **Profilbild:** Enrico setzt eins, danach Main Desk, Desk 2 und ein zweites Gerät prüfen.
8. **Monitore:** Desk 2 breiter als 1728 ziehen, einen dritten Desk auf den HP M27f legen, neu starten, dann einmal umstecken.
9. **Aus A488:** am Mac Desk 2 ändern und am iPhone den Main Desk: Beides muss bleiben.

## Offene Entscheidung
Verschlüsselte Sicherungsdatei für Passwörter mit eigenem Kennwort und frei wählbarem Ordner. **Nicht ohne Enricos Ja bauen.** Sagt er ja, gehören „Meine Angaben“ mit in die Frage.

## Grenzen
- „Meine Angaben“ füllt keine nachgebauten Auswahllisten (nur echte) und keine mehrzeiligen Felder.
- Das Menü am Feld und den Schlüsselbund gibt es nur am Mac, unter Linux ist beides nachgestellt.
- Apples Liste ist nicht nach der Seite gefiltert. Der Befehl ist von Apple nicht öffentlich beschrieben, nach großen Updates von macOS prüfen.
- Aus A488: Ändern beide Geräte denselben Desk und fehlt danach nur ein Tab in einem Portal, das beide haben, legt der Abgleich kein Layout an.

## Offen
- „2 Aus ES-zen“ in A494 nicht nachgesehen. Der Briefkasten im Projektordner ist vom 18.12., offen: 0.
- Prüflisten A379–A494, P9 (76/75). In „Downloads“ zwei unverschlüsselte Sicherungen vom 23.12. (09-01 und 09-23), können weg.
- Hat ein Desk nur ein Layout, geht dessen eigener Name beim Neuladen verloren (`parseDeskLayouts`).
- `~/Projects/_to_delete/` und in `Claude outputs`: `A487_fertig.tgz`, `A493_*.tgz`, `A494_*.tgz` können weg.
