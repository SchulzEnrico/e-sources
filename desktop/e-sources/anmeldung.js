/**
 * A489 (F-288, F-289, Doc „A489 – Passwörter speichern“, Option D): der einzige eigene Baustein in fremden Seiten.
 * Er erkennt Felder zum Anmelden, für Kontaktdaten und für Kreditkarten und meldet der App zwei Dinge: „hier gibt es eins“ und „es wurde eins
 * angeklickt“. Dabei wird nur die Art des Feldes gelesen und ob es leer ist; ausfüllen tun Apples Fenster „Passwörter“, „Kontakt“
 * und „Kreditkarte“.
 * A491 (Option A): Beim Absenden einer Anmeldung gehen Benutzername und Passwort an die App – nur an sie, nicht an die Oberfläche
 * von E-Sources – für die Frage „Speichern?“. Eingesetzt wird nur, was die App nach der Freigabe schickt. Karten und Kontakte nie. Läuft abgeschirmt von der Seite (contextIsolation, sandbox) auch in eingebetteten Fenstern (A490), jedes für sich.
 */
const { contextBridge, ipcRenderer } = require('electron');

/**
 * A493 (Enrico 24.12. 11:09, Absturz nach der Anmeldung bei der Telekom): Schließt sich eine Seite selbst und öffnet danach ein Fenster,
 * stürzt Electron 45 samt E-Sources ab (github.com/electron/electron/issues/56288, behoben ab 46). Ein Portal schließt nur Enrico, darum tut
 * `window.close()` hier nichts – wie im Browser bei einem Tab, den man selbst geöffnet hat. Kommt eine Seite daran vorbei, fängt es webPage.ts ab.
 */
try { contextBridge.executeInMainWorld({ func: () => { window.close = () => {}; } }); } catch { /* dann greift webPage.ts */ }

/**
 * A492 (Enrico 24.12. 10:26, GMX: keine Frage „Speichern?“): Viele Seiten kapseln ihre Felder in eigenen Bausteinen (Shadow DOM).
 * `document.querySelectorAll` sieht sie nicht, darum hier alle Felder samt denen in offenen Bausteinen.
 */
function eingaben(wurzel = document) {
  const alle = [];
  const gehe = (w) => {
    for (const el of w.querySelectorAll('*')) {
      if (el instanceof HTMLInputElement) alle.push(el);
      if (el.shadowRoot) gehe(el.shadowRoot);
    }
  };
  gehe(wurzel);
  return alle;
}
/** Felder, die zusammengehören: das Formular, sonst alle der Seite */
const gruppe = (el) => (el.form ? [...el.form.elements].filter((x) => x instanceof HTMLInputElement) : eingaben());
/** Das wirklich gewählte Feld, auch in einem Baustein */
function gewaehlt() {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}
/** eine Ebene nach außen, aus einem Baustein heraus zu seinem Träger */
const hinauf = (el) => el.parentElement ?? (el.getRootNode() instanceof ShadowRoot ? el.getRootNode().host : null);

const zuSehen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const vorgabe = (el) => (el.getAttribute('autocomplete') ?? '').toLowerCase();
const NAME = /user|mail|log.?in|benutzer|kennung|konto|account|anmeld|nutzer|identi|kunden/i;
const SUCHE = /such|search|query/i;

/** Ist das ein Feld zum Anmelden? Neue Passwörter (Registrieren, Ändern), Codes, Karten und Suchfelder zählen nicht. */
function anmeldefeld(el) {
  if (!(el instanceof HTMLInputElement) || el.disabled || el.readOnly || !zuSehen(el)) return false;
  const v = vorgabe(el);
  if (/new-password|one-time-code|\bcc-/.test(v)) return false;
  const kreis = gruppe(el);
  const alle = kreis.filter((x) => x.type === 'password' && zuSehen(x));
  if (istKarte(el)) return false; // Prüfziffern sind oft als Passwortfeld gebaut
  if (el.type === 'password') return /current-password/.test(v) || alle.length === 1;
  if (!['text', 'email', 'tel'].includes(el.type)) return false;
  const worte = [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), ...[...(el.labels ?? [])].map((l) => l.textContent)].join(' ');
  if (el.getAttribute('role') === 'searchbox' || el.inputMode === 'search' || SUCHE.test(worte)) return false;
  if (alle.length > 1 || alle.some((p) => /new-password/.test(vorgabe(p)))) return false;
  if (/\busername\b/.test(v)) return true;
  if (!(el.type === 'email' || /\bemail\b/.test(v) || NAME.test(worte))) return false;
  return alle.length === 1 || (alle.length === 0 && ersterSchritt(el, kreis));
}
/**
 * A490 (Enrico 24.12. 09:11 Miro, 09:17 GMX): Viele Seiten fragen zuerst nur die E-Mail ab, das Passwort kommt auf der nächsten.
 * Ein einzelnes Feld zählt, wenn rundherum vom Anmelden die Rede ist – aber nicht beim Newsletter, Job-Alarm oder Registrieren.
 */
const ANMELDEN = /anmeld|einlogg|log.?in\b|sign.?in\b|willkommen zurück|welcome back/i;
const ANDERES = /newsletter|abonn|subscribe|benachrichtig|job.?(alert|alarm|agent|mail)|per e-?mail erhalten|passwort vergessen\?? zurück/i;
function ersterSchritt(el, kreis) {
  const felder = kreis.filter((x) => ['text', 'email', 'tel'].includes(x.type) && zuSehen(x));
  if (felder.length !== 1) return false;
  let um = el.form ?? el;
  for (let i = 0; i < 5 && um && um !== document.documentElement; i++) {
    const text = um.innerText ?? '';
    if (um === document.body && text.length > 600) break; // eine große Seite hat „Anmelden“ auch nur im Menü
    if (ANDERES.test(text)) return false;
    if (ANMELDEN.test(text)) return true;
    if (text.length > 600) break;
    um = hinauf(um);
  }
  return ANMELDEN.test(document.title);
}

const KONTAKT = /\b(name|given-name|family-name|email|tel|tel-national|street-address|address-line[1-3]|address-level[12]|postal-code|country-name|organization)\b/;
const KONTAKT_WORT = /vorname|nachname|familienname|\bname\b|first.?name|last.?name|surname|stra(ß|ss)e|street|hausn|\bplz\b|postleit|zip|postal|\bort\b|wohnort|stadt|\bcity\b|telefon|phone|mobil|handy|e-?mail|anschrift|adresse|address/i;
const NIE = /iban|\bbic\b|karten|card|cvc|cvv|steuer|ausweis|sozialv|geburt|birth|captcha/i;
const istKontakt = (el) => {
  if (!(el instanceof HTMLInputElement) || el.disabled || el.readOnly || !['text', 'email', 'tel'].includes(el.type) || !zuSehen(el)) return false;
  const v = vorgabe(el);
  const w = [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), ...[...(el.labels ?? [])].map((l) => l.textContent)].join(' ');
  if (/one-time-code|\bcc-|username/.test(v) || NIE.test(w) || SUCHE.test(w) || el.getAttribute('role') === 'searchbox') return false;
  return KONTAKT.test(v) || KONTAKT_WORT.test(w);
};
/** Kontaktformular: mindestens zwei solche Felder zusammen. Ein einzelnes (Newsletter, „Ort“ in einer Jobsuche) zählt nicht. */
function kontaktfeld(el) {
  if (!istKontakt(el) || el.closest('[role=search]')) return false;
  const kreis = gruppe(el);
  return !kreis.some((x) => x.type === 'search') && kreis.filter(istKontakt).length > 1;
}

const KARTE_WORT = /karten.?(nummer|nr|inhaber)|card.?(number|no\b|holder|name)|cardnumber|\bcvc\b|\bcvv2?\b|\bcsc\b|prüfziffer|prüfnummer|gültig bis|ablaufdatum|expir|security.?code/i;
const istKarte = (el) => el instanceof HTMLInputElement && !el.disabled && !el.readOnly && ['text', 'tel', 'password'].includes(el.type) && zuSehen(el)
  && (/\bcc-/.test(vorgabe(el)) || KARTE_WORT.test([el.name, el.id, el.placeholder, el.getAttribute('aria-label'), ...[...(el.labels ?? [])].map((l) => l.textContent)].join(' ')));
/** Kreditkarte: Die Seite kennzeichnet das Feld selbst, oder Nummer und Ablauf bzw. Prüfziffer stehen zusammen (eine „Kartennummer“ allein kann auch die der Krankenkasse sein). */
const kartenfeld = (el) => istKarte(el) && (/\bcc-/.test(vorgabe(el)) || gruppe(el).filter(istKarte).length > 1);

const ART = { passwort: anmeldefeld, kontakt: kontaktfeld, karte: kartenfeld };
const erstes = (art) => {
  const alle = eingaben().filter(ART[art]);
  return alle.find((el) => !el.value) ?? alle[0];
};

/* „Hier gibt es ein Anmeldefeld“ (oder ein Kontaktformular): für den Knopf am Portal. Viele Seiten bauen ihr Formular erst nach dem Laden auf. */
let gemeldet = null;
function melde() {
  const da = erstes('passwort') ? 'passwort' : erstes('karte') ? 'karte' : erstes('kontakt') ? 'kontakt' : '';
  if (da !== gemeldet) ipcRenderer.send('anmeldung-da', (gemeldet = da));
}
let bald = 0;
const spaeter = () => { bald ||= setTimeout(() => { bald = 0; melde(); }, 400); };
addEventListener('DOMContentLoaded', () => {
  melde();
  new MutationObserver(spaeter).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['type', 'hidden', 'style', 'class'] });
});

/* K3: beim ersten Klick in ein leeres Feld, je Feld einmal. Nur echte Klicks, nichts, was die Seite selbst auslöst. */
const schon = new WeakSet();
const getippt = new WeakSet();
let letztes = null;
let stumm = false;
let zurueck = 0;
let wartet = 0; // 1 = Fenster angefordert, 2 = es ist offen (die Seite hat den Fokus verloren)
addEventListener('blur', (e) => { if (e.target === window && wartet === 1) wartet = 2; }, true);
addEventListener('focus', (e) => { if (e.target === window && wartet === 2) { zurueck = Date.now(); wartet = 0; } }, true);
addEventListener('click', (e) => {
  const el = e.composedPath()[0];
  if (!e.isTrusted || !(el instanceof HTMLInputElement) || el.value) return;
  // A491 (Enrico 24.12. 09:40 „geht jetzt nicht wieder automatisch“): jeder Klick in ein leeres Feld öffnet wieder. Nur der Klick,
  // der das Fenster gerade geschlossen hat, zählt nicht.
  if (anmeldefeld(el)) { if (Date.now() - zurueck > 600) { wartet = 1; ipcRenderer.send('anmeldefeld', 'passwort'); } return; }
  if (schon.has(el)) return;
  const art = kartenfeld(el) ? 'karte' : kontaktfeld(el) ? 'kontakt' : '';
  if (stumm || !art) return;
  // F-289: Blieb das letzte Fenster ungenutzt (Feld leer oder von Hand getippt), stört es auf dieser Seite nicht weiter.
  if (letztes && (!letztes.value || getippt.has(letztes))) { stumm = true; return; }
  schon.add(el);
  letztes = el;
  ipcRenderer.send('anmeldefeld', art);
}, true);
addEventListener('keydown', (e) => { if (e.isTrusted && e.key.length === 1 && !e.metaKey && !e.ctrlKey) getippt.add(e.composedPath()[0]); }, true);

/* Knopf am Portal: Steht der Cursor noch in keinem Feld, kommt er in das erste leere passende. */
ipcRenderer.on('anmeldefeld-fokus', (_e, art) => {
  const a = gewaehlt();
  const drin = a instanceof HTMLInputElement || a instanceof HTMLIFrameElement;
  const el = drin ? a : erstes(art);
  // Auch ein schon gewähltes Feld neu anwählen: Nur so kennt macOS seine Stelle, sonst liegt Apples Fenster daneben (Enrico 09:42)
  if (el) { el.blur(); el.focus(); schon.add(el); }
  setTimeout(() => ipcRenderer.send('anmeldefeld-bereit', !!el), 120);
});

/* ---------- A491: Speichern und Einsetzen ---------- */
const nameZu = (pw) => {
  const alle = gruppe(pw);
  const davor = alle.slice(0, alle.indexOf(pw)).filter((x) => ['text', 'email', 'tel'].includes(x.type) && x.value);
  // Im zweiten Schritt steht der Name oft nur noch in einem versteckten Feld
  return (alle.find((x) => /\busername\b/.test(vorgabe(x)) && x.value) ?? davor.filter(zuSehen).at(-1) ?? davor.at(-1))?.value.trim() ?? '';
};
const pwFelder = () => eingaben().filter((x) => x.type === 'password' && anmeldefeld(x));
let zuletzt = '';
function schicke(name, pw) {
  const was = JSON.stringify([name, pw]);
  if ((!pw && !name) || was === zuletzt) return;
  zuletzt = was;
  ipcRenderer.send('anmeldung-gesendet', { name: name.slice(0, 200), pw: pw.slice(0, 1000) });
}
/** Beim Absenden: Passwort samt Name, im ersten Schritt nur der Name. */
function abgesendet() {
  const pw = pwFelder().find((x) => x.value);
  if (pw) return schicke(nameZu(pw), pw.value);
  schicke(eingaben().find((x) => x.type !== 'password' && x.value && anmeldefeld(x))?.value.trim() ?? '', '');
}
/**
 * Manche Seiten schicken ohne Formular und ohne echten Knopf ab oder räumen das Feld vorher weg. Darum merkt sich der Baustein das
 * zuletzt gefüllte Passwortfeld und meldet es auch, wenn das Feld verschwindet oder die Seite geht.
 */
let gefuellt = null; // { feld, name, pw }
function merke(e) {
  const el = e.composedPath()[0];
  if (el instanceof HTMLInputElement && el.type === 'password' && anmeldefeld(el)) gefuellt = el.value ? { feld: el, name: nameZu(el), pw: el.value } : null;
}
function verschwunden() {
  if (!gefuellt || (gefuellt.feld.isConnected && zuSehen(gefuellt.feld))) return;
  schicke(gefuellt.name, gefuellt.pw);
  gefuellt = null;
}
addEventListener('input', merke, true);
addEventListener('change', merke, true);
addEventListener('pagehide', () => { if (gefuellt) schicke(gefuellt.name, gefuellt.pw); abgesendet(); }, true);
addEventListener('submit', () => abgesendet(), true);
addEventListener('keydown', (e) => { if (e.isTrusted && e.key === 'Enter' && e.composedPath()[0] instanceof HTMLInputElement && anmeldefeld(e.composedPath()[0])) abgesendet(); }, true);
// Viele Seiten melden ohne Formular an: ein Klick auf einen Knopf, während ein Anmeldefeld gefüllt ist
addEventListener('click', (e) => { if (e.isTrusted && e.composedPath().some((x) => x instanceof HTMLElement && (x.matches('button, input[type=submit], [role=button], a') || /-button\b/i.test(x.localName)))) abgesendet(); }, true);
setInterval(() => { verschwunden(); if (gemeldet === '' || document.hasFocus()) melde(); }, 1500); // Änderungen in Bausteinen meldet kein Beobachter
ipcRenderer.on('noch-anmeldung', () => ipcRenderer.send('noch-anmeldung', pwFelder().length > 0));

const setzer = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
function fuelle(el, wert) {
  el.focus();
  setzer.call(el, wert);
  el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
ipcRenderer.on('setze-ein', (_e, { name, pw }) => {
  const feld = pwFelder()[0];
  const alle = feld ? gruppe(feld) : eingaben();
  const nameFeld = alle.filter((x) => x.type !== 'password' && anmeldefeld(x)).at(feld ? -1 : 0);
  if (nameFeld && name) fuelle(nameFeld, name);
  if (feld && pw) fuelle(feld, pw);
});
