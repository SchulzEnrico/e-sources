# E-Sources Untersuchen (Chrome-Erweiterung)

Zeigt im Untersuchen-Slot von E-Sources auch fremde Seiten: Elemente, Stile, Quelltext, Konsole und Ändern zum Ausprobieren.

- **Einrichten:** `chrome://extensions` › „Entwicklermodus“ an › „Entpackte Erweiterung laden“ › diesen Ordner wählen › E-Sources neu laden.
- **Wann sie tätig wird:** nur in Seiten, die direkt in einem Portal von E-Sources liegen (`https://schulzenrico.github.io`, beim Entwickeln `http://localhost:2910`), und nur, solange der Untersuchen-Slot offen ist.
- **Was sie nicht tut:** nichts speichern, nichts ins Internet senden, keinen fremden Programmcode ausführen.
- **Nicht von Hand ändern:** `leser.js`, `konsole.js` und `manifest.json` entstehen aus `web/src/erweiterung/` mit `npm run erweiterung` (im Ordner `web`).
