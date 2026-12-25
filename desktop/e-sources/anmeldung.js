/**
 * A489 (F-288, F-289, Doc „A489 – Passwörter speichern“, Option D): der einzige eigene Baustein in fremden Seiten.
 * Er erkennt Felder zum Anmelden, für Kontaktdaten und für Kreditkarten und meldet der App zwei Dinge: „hier gibt es eins“ und „es wurde eins
 * angeklickt“. Dabei wird nur die Art des Feldes gelesen und ob es leer ist; ausfüllen tun Apples Fenster „Passwörter“, „Kontakt“
 * und „Kreditkarte“.
 * A491 (Option A): Beim Absenden einer Anmeldung gehen Benutzername und Passwort an die App – nur an sie, nicht an die Oberfläche
 * von E-Sources – für die Frage „Speichern?“. Eingesetzt wird nur, was die App nach der Freigabe schickt. Karten nie.
 * A494 (F-289): „Meine Angaben“ füllt ein ganzes Kontaktformular, erst nach Enricos Klick im Menü; gelesen wird dabei nichts. Läuft abgeschirmt von der Seite (contextIsolation, sandbox) auch in eingebetteten Fenstern (A490), jedes für sich.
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
  // A498: „Firma“ zählt mit, aber nur neben zwei anderen Kontaktfeldern. Allein mit einer E-Mail ist es oft eine Anmeldung.
  const firma = !istKontakt(el) && el instanceof HTMLInputElement && el.type === 'text' && !el.disabled && !el.readOnly && zuSehen(el) && kontaktArt(el) === 'firma';
  if ((!firma && !istKontakt(el)) || el.closest('[role=search]')) return false;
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

/* K3: beim Klick in ein leeres Feld. Nur echte Klicks, nichts, was die Seite selbst auslöst. */
let geklickt = null; // von hier aus füllt „Meine Angaben“
const blieb = new WeakSet(); // nach dem Einsetzen leer geblieben: dazu gibt es keine Angabe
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
  // A494 (M4, M8): auch hier bei jedem Klick in ein leeres Feld. Was „Meine Angaben“ gerade leer ließ, fragt nicht noch einmal.
  const art = kartenfeld(el) ? 'karte' : kontaktfeld(el) && kontaktArt(el) && !blieb.has(el) ? 'kontakt' : '';
  if (!art) return;
  if (art === 'kontakt') geklickt = el; // ein Menü schließt sich selbst: der Klick zurück aus „Meine Angaben“ muss gleich zählen
  else if (Date.now() - zurueck < 600) return;
  else wartet = 1;
  ipcRenderer.send('anmeldefeld', art);
}, true);

/* Knopf am Portal: Steht der Cursor noch in keinem Feld, kommt er in das erste leere passende. */
ipcRenderer.on('anmeldefeld-fokus', (_e, art) => {
  const a = gewaehlt();
  const drin = a instanceof HTMLInputElement || a instanceof HTMLIFrameElement;
  const el = drin ? a : erstes(art);
  // Auch ein schon gewähltes Feld neu anwählen: Nur so kennt macOS seine Stelle, sonst liegt Apples Fenster daneben (Enrico 09:42)
  if (el) { el.blur(); el.focus(); if (art === 'kontakt') geklickt = el; }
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

/* ---------- A494: „Meine Angaben“ einsetzen (F-289, Option A) ---------- */
/** „adresse_plz“, „hausNr“ und „first-name“ in einzelne Wörter zerlegen */
const zerlegt = (t) => t.replace(/([a-zäöüß])([A-ZÄÖÜ])/g, '$1 $2').replace(/[_\-.:[\]*]+/g, ' ').replace(/\s+/g, ' ').trim();
const beschriftung = (el) => zerlegt([el.name, el.id, el.placeholder, el.getAttribute('aria-label'), ...[...(el.labels ?? [])].map((l) => l.textContent)].filter(Boolean).join(' · '));
const VORGABE = { 'honorific-prefix': 'anrede', 'given-name': 'vorname', 'family-name': 'nachname', name: 'voll', organization: 'firma', 'street-address': 'strasseNr', 'address-line1': 'strasseNr', 'postal-code': 'plz', 'address-level2': 'ort', country: 'land', 'country-name': 'land', tel: 'telefon', 'tel-national': 'telefonNational', email: 'email' };
const VORN = /vor ?name|first ?name|fore ?name|given ?name|\bfname\b/i;
const HINTEN = /nach ?name|familien ?name|zu ?name|last ?name|sur ?name|family ?name|\blname\b/i;
const NUMMER = /haus ?(nr|nummer)|\bhausn|street ?n(o|r|umber)\b|house ?n(o|r|umber)/i;
const STRASSE = /stra(ß|ss)e|street|\bstr\b|anschrift|adresse|address/i;
/* A509 (Enrico 25.12. 06:22 „Bei meinen Angaben fehlt noch mein Geburtstag“) */
const GEBURT = /geburts? ?(tag|datum|date|jahr|monat)?s?(?![a-zäöüß])|birth ?(day|date|month|year)?(?![a-z])|\bdob\b|\bb ?day\b/gi;
const GEB_NICHT = /geburts? ?(ort|name|land|stadt|urkunde)|birth ?(place|name|country|city)|place of birth|country of birth|city of birth|kind|child|partner|ehe|spouse|mutter|vater|mother|father/i;
/** Geburtstag ganz, oder nur Tag, Monat, Jahr in eigenen Feldern */
function geburtArt(el, v, w) {
  if (v.some((x) => x === 'bday')) return 'geburtstag';
  for (const [x, a] of [['bday-day', 'gebTag'], ['bday-month', 'gebMonat'], ['bday-year', 'gebJahr']]) if (v.includes(x)) return a;
  const rest = w.replace(GEBURT, ' ');
  if (rest === w) return '';
  if (GEB_NICHT.test(w) || NIE.test(rest)) return '';
  const teile = [['gebTag', /\b(tag|day|dd)\b/i, /birth ?day|geburts? ?tag/i], ['gebMonat', /\b(monat|month|mm)\b/i, /birth ?month|geburts? ?monat/i], ['gebJahr', /\b(jahr|year|jjjj|yyyy)\b/i, /birth ?year|geburts? ?jahr/i]];
  const einzeln = teile.filter(([a, r, g]) => r.test(rest) || (a !== 'gebTag' && g.test(w)));
  return einzeln.length === 1 ? einzeln[0][0] : 'geburtstag'; // „Tag.Monat.Jahr“ zusammen beschreibt nur die Schreibweise
}
const zwei = (n) => String(n).padStart(2, '0');
/** Schreibweise für ein Textfeld: was die Seite vorgibt, sonst deutsch. Auf fremdsprachigen Seiten ohne Vorgabe bleibt es leer. */
function geburtText(el, iso) {
  const [j, m, t] = iso.split('-');
  const muster = [el.placeholder, el.title, el.getAttribute('aria-label'), ...[...(el.labels ?? [])].map((l) => l.textContent)].join(' ');
  const g = /(tt|dd|mm|jjjj|yyyy)\s?([./-])\s?(tt|dd|mm)\s?\2\s?(tt|dd|jjjj|yyyy)/i.exec(muster);
  if (g) return [g[1], g[3], g[4]].map((x) => (/^[td]/i.test(x) ? t : /^m/i.test(x) ? m : j)).join(g[2]);
  const sprache = (el.closest('[lang]')?.lang ?? '').toLowerCase();
  return !sprache || sprache.startsWith('de') || /geburt/i.test(muster) ? `${t}.${m}.${j}` : '';
}
/** Tag, Monat oder Jahr so, wie eine Auswahlliste sie schreiben könnte */
function geburtWorte(art, iso) {
  const [j, m, t] = iso.split('-');
  if (art === 'gebJahr') return [j];
  const n = Number(art === 'gebTag' ? t : m);
  const worte = [zwei(n), String(n)];
  if (art === 'gebMonat') for (const l of ['de', 'en']) for (const k of ['long', 'short']) worte.push(klein(new Intl.DateTimeFormat(l, { month: k, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, n - 1, 1)))));
  return worte;
}
/** Welche Angabe gehört in dieses Feld? '' = keine. Zuerst zählt, was die Seite selbst sagt, dann die Beschriftung. */
function kontaktArt(el) {
  const v = vorgabe(el).split(/\s+/);
  if (v.some((x) => /^(cc-|one-time-code|username|new-password|current-password|tel-country-code|tel-area-code|tel-extension|address-line[23]|address-level[134]|additional-name|nickname|url|transaction-)/.test(x))) return '';
  const w = beschriftung(el);
  const geb = SUCHE.test(w) ? '' : geburtArt(el, v, w);
  if (geb) return geb;
  if (el.type === 'date' || NIE.test(w) || SUCHE.test(w)) return '';
  for (const x of v) if (Object.hasOwn(VORGABE, x)) return VORGABE[x];
  if (/anrede|salutation|honorific/i.test(w)) return 'anrede';
  if (/e ?mail/i.test(w) || el.type === 'email') return 'email';
  if (/vorwahl|dial ?code|country ?calling|\bfax|durchwahl|extension/i.test(w)) return '';
  if (/telefon|phone|mobil|handy|\btel\b/i.test(w) || el.type === 'tel') return /\bplz\b|postleit|zip|postal|haus/i.test(w) ? (NUMMER.test(w) ? 'hausnummer' : 'plz') : 'telefon';
  if (/vor ?-? ?(und|&|\/|\+) ?(nach|zu) ?name/i.test(w) || (VORN.test(w) && HINTEN.test(w))) return 'voll';
  if (VORN.test(w)) return 'vorname';
  if (HINTEN.test(w)) return 'nachname';
  if (/firma|firmen|unternehmen|company|organi[sz]ation/i.test(w)) return 'firma';
  if (/zusatz|address ?(line)? ?[23]\b|adresse ?[23]\b|adress ?zeile ?[23]|apartment|\bapt\b|c\/o|\bsuite\b|etage|stockwerk|homepage|web ?(seite|site|adresse)|\burl\b|bundesland|\bstate\b|province/i.test(w)) return '';
  const plz = /\bplz\b|postleit|\bzip\b|zip ?code|post(al)? ?code/i.test(w);
  const ort = /\bort\b|wohn ?ort|\bstadt\b|\bcity\b|\btown\b/i.test(w);
  if (plz) return ort ? 'plzOrt' : 'plz';
  if (NUMMER.test(w)) return STRASSE.test(w.replace(/street ?n(o|r|umber)\b/gi, '')) ? 'strasseNr' : 'hausnummer';
  if (ort) return 'ort';
  if (/\bland\b|country/i.test(w)) return 'land';
  if (STRASSE.test(w)) return 'strasseNr';
  if (/\bname\b/i.test(w) && !/benutzer|user|nutzer|login|projekt|project|datei|file|produkt|product|spitz|nick|\bpet\b|tier|hund|kind|schule|school|bank/i.test(w)) return 'voll';
  return '';
}

/** Wirklich zu sehen: Köder für automatisches Ausfüllen sind durchsichtig, winzig oder aus dem Bild geschoben und bekommen nichts. */
function wirklichZuSehen(el) {
  if (!zuSehen(el) || el.closest('[aria-hidden=true], [inert]')) return false;
  if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 8 || r.height < 8 || r.right + scrollX <= 0 || r.bottom + scrollY <= 0) return false;
  for (let u = el; u && u !== document.documentElement; u = hinauf(u)) {
    const c = getComputedStyle(u);
    if (parseFloat(c.opacity) < 0.05 || /inset\((50|100)%|circle\(0/.test(c.clipPath) || /rect\((0|1)(px)?,? ?(0|1)?/.test(c.clip)) return false;
    const b = u.getBoundingClientRect();
    if (u !== el && c.overflow !== 'visible' && (b.width < 8 || b.height < 8)) return false;
  }
  return true;
}

/** Felder rund um `el`: das Formular, sonst alle ohne eigenes Formular, samt Auswahllisten */
function umfeld(el) {
  const alle = [];
  const gehe = (w) => { for (const x of w.querySelectorAll('*')) { if (x instanceof HTMLInputElement || x instanceof HTMLSelectElement) alle.push(x); if (x.shadowRoot) gehe(x.shadowRoot); } };
  if (el.form) alle.push(...[...el.form.elements].filter((x) => x instanceof HTMLInputElement || x instanceof HTMLSelectElement));
  else gehe(document);
  return alle.filter((x) => (el.form || !x.form) && !x.disabled && !x.readOnly && wirklichZuSehen(x)
    && (x instanceof HTMLSelectElement || ['text', 'email', 'tel', 'radio'].includes(x.type) || (x.type === 'date' && kontaktArt(x) === 'geburtstag') || (x.type === 'number' && /plz|hausnummer|geb(Tag|Monat|Jahr)/.test(kontaktArt(x)))));
}
const klein = (t) => t.toLowerCase().replace(/[.\s]+/g, ' ').trim();
const ANREDEN = [['herr', 'hr', 'mr', 'mister'], ['frau', 'fr', 'mrs', 'ms', 'miss']];
const anredeWie = (a) => ANREDEN.find((x) => x.includes(klein(a))) ?? [klein(a)];
/** Ländernamen auf Deutsch und Englisch samt Kürzel, für Auswahllisten */
function landWie(land) {
  const ziel = klein(land);
  const namen = ['de', 'en'].map((l) => new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }));
  for (let i = 0; i < 676; i++) {
    const code = String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26));
    const da = namen.map((n) => klein(n.of(code) ?? '')).filter(Boolean);
    if (da.includes(ziel) || ziel === code.toLowerCase()) return [...new Set([ziel, ...da, code.toLowerCase()])];
  }
  return [ziel];
}
const leeresFeld = (x) => (x instanceof HTMLSelectElement ? !x.value || x.selectedIndex <= 0 : !x.value);
const auswahl = (x, worte) => [...x.options].find((o) => !o.disabled && worte.includes(klein(o.text))) ?? [...x.options].find((o) => !o.disabled && o.value && worte.includes(klein(o.value)));

function wertFuer(art, satz, da) {
  const ganz = [satz.vorname, satz.nachname].filter(Boolean).join(' ');
  switch (art) {
    // „Name“ neben „Vorname“ meint den Nachnamen
    case 'voll': return da.has('vorname') && !da.has('nachname') ? satz.nachname : ganz;
    // Hat das Formular ein eigenes Feld für die Hausnummer, bleibt sie dort
    case 'strasseNr': return da.has('hausnummer') ? satz.strasse : [satz.strasse, satz.hausnummer].filter(Boolean).join(' ');
    case 'plzOrt': return [satz.plz, satz.ort].filter(Boolean).join(' ');
    case 'telefonNational': return satz.telefon.replace(/^(\+|00)49\s*(\(0\)|0)?\s*/, '0');
    case 'gebTag': case 'gebMonat': case 'gebJahr': return satz.geburtstag ?? '';
    default: return satz[art] ?? '';
  }
}
function setzeWert(x, art, wert) {
  const teil = /^geb[TMJ]/.test(art);
  if (x instanceof HTMLSelectElement) {
    const o = wert && auswahl(x, teil ? geburtWorte(art, wert) : art === 'anrede' ? anredeWie(wert) : art === 'land' ? landWie(wert) : [klein(wert)]);
    if (!o || o.selected) return false;
    x.focus();
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(x, o.value);
    x.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    x.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  if (wert && teil) wert = geburtWorte(art, wert)[0];
  else if (wert && art === 'geburtstag' && x.type !== 'date') wert = geburtText(x, wert);
  if (!wert || x.value || (x.maxLength > 0 && wert.length > x.maxLength) || (x.type === 'number' && !/^\d+$/.test(wert))) return false;
  fuelle(x, wert);
  return true;
}
/* ---------- A498: Welche Felder bilden zusammen eine Anschrift? ---------- */
const ORTSTEIL = new Set(['strasseNr', 'hausnummer', 'plz', 'plzOrt', 'ort', 'land', 'firma']);
const TEILT = new Set(['vorname', 'nachname', 'voll', 'strasseNr', 'plz', 'plzOrt', 'ort']); // kommt eins davon wieder, beginnt die nächste Anschrift
const TITEL = /liefer|rechnung|versand|abweich|shipping|billing|delivery|invoice/i;
const istAnrede = (x) => x.type === 'radio' && ANREDEN.flat().some((w) => klein(x.value) === w || [...(x.labels ?? [])].some((l) => klein(l.textContent) === w));
const kette = (el) => { const k = []; for (let u = el; u; u = hinauf(u)) k.unshift(u); return k; };
const gemeinsam = (a, b) => { const x = kette(a), y = kette(b); let i = 0; while (i < x.length && x[i] === y[i]) i++; return i; };
const zweck = (el) => /\b(shipping|billing)\b/.exec(vorgabe(el))?.[1] ?? '';
/**
 * Nummer der Anschrift je Feld, `null` bei nur einer. Es sind erst dann mehrere, wenn sich zwei Angaben wiederholen und eine davon zum Ort
 * gehört: Zwei Mitreisende mit einer Anschrift bleiben zusammen. Die Grenze liegt dort, wo die Seite selbst trennt: zuerst `autocomplete`,
 * dann der Kasten, dann eine Überschrift, zuletzt Firma oder Anrede am Anfang (A501).
 */
function anschriften(alle, arten) {
  const art = (x) => (x.type === 'radio' ? (istAnrede(x) ? 'anrede' : '') : arten.get(x));
  const felder = alle.filter((x) => ['anrede', 'hausnummer', 'land', 'firma'].includes(art(x)) || TEILT.has(art(x)));
  const doppelt = [...TEILT].filter((a) => felder.filter((x) => art(x) === a).length > 1);
  if (doppelt.length < 2 || !doppelt.some((a) => ORTSTEIL.has(a))) return null;
  const titel = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, legend, [role=heading], div, p, span, strong, b')]
    .filter((h) => /^(H\d|LEGEND)$/.test(h.tagName) || h.getAttribute('role') === 'heading' || (h.textContent.length < 60 && TITEL.test(h.textContent) && !h.querySelector('input, select') && !h.closest('label')));
  const titelVor = (i) => titel.some((h) => (felder[i - 1].compareDocumentPosition(h) & 5) === 4 && (h.compareDocumentPosition(felder[i]) & 5) === 4);
  /* A501: Firma oder Anrede direkt vor der Wiederholung (i) eröffnen die nächste Anschrift, auch wenn die Seite dort nicht sichtbar trennt.
   * Steht hinter i noch eine Firma und davor keine, nennt die Seite sie jeweils am Schluss: Dann gehört sie zur Anschrift davor. */
  const vorspann = (j, i) => {
    const arten2 = felder.slice(j, i).map(art);
    if (!arten2.every((a) => a === 'firma' || a === 'anrede')) return 0;
    const firma = (l) => l.some((x) => art(x) === 'firma');
    if (arten2.includes('firma') && !firma(felder.slice(ab, j)) && firma(felder.slice(i))) return 0;
    return i - j;
  };
  const nummer = new Map();
  let n = 0, ab = 0;
  felder.forEach((x, i) => {
    const vorher = TEILT.has(art(x)) ? felder.findIndex((y, j) => j >= ab && j < i && art(y) === art(x)) : -1;
    if (vorher >= 0) {
      let grenze = i, best = null;
      for (let j = vorher + 1; j <= i; j++) {
        const rang = [zweck(felder[j]) !== zweck(felder[j - 1]) ? 1 : 0, -gemeinsam(felder[j - 1], felder[j]), titelVor(j) ? 1 : 0, vorspann(j, i), j];
        const k = best ? rang.findIndex((r, m) => r !== best[m]) : 0;
        if (!best || rang[k] > best[k]) { best = rang; grenze = j; }
      }
      n++; ab = grenze;
      for (let j = grenze; j < i; j++) nummer.set(felder[j], n);
    }
    nummer.set(x, n);
  });
  return nummer;
}
/** Anrede zum Anklicken („Herr“, „Frau“): nur, wenn noch nichts gewählt ist */
function setzeAnrede(alle, anrede, hierher = () => true) {
  const worte = anredeWie(anrede);
  const radios = alle.filter((x) => x.type === 'radio');
  const eigene = radios.filter((x) => istAnrede(x) && hierher(x));
  const runde = eigene.length ? eigene : radios;
  const treffer = runde.find((x) => [...(x.labels ?? [])].some((l) => worte.includes(klein(l.textContent))) || worte.includes(klein(x.value)));
  if (!anrede || !treffer || runde.some((x) => x.name === treffer.name && x.checked)) return false;
  treffer.click();
  return true;
}
/**
 * Füllt jede Angabe einmal, und zwar in das passende Feld, das dem angeklickten am nächsten steht: Bei zwei Anschriften auf einer Seite
 * bleibt die andere, wie sie ist. Was schon drinsteht, bleibt immer.
 * A498: Hat nur die andere Anschrift ein Feld für Firma, Straße, Ort oder Land, bleibt es leer. Der Klick dorthin zeigt das Menü weiter.
 */
async function setzeKontakt(satz) {
  let von = geklickt?.isConnected ? geklickt : erstes('kontakt');
  if (!von) return 0;
  let gesetzt = 0;
  const runde = (nurLand) => {
    const alle = umfeld(von);
    const arten = new Map(alle.filter((x) => x.type !== 'radio').map((x) => [x, kontaktArt(x)]));
    const da = new Set(arten.values());
    const hier = Math.max(0, alle.indexOf(von));
    const teile = anschriften(alle, arten);
    const abstand = (x) => Math.abs(alle.indexOf(x) - hier);
    const meine = teile && (teile.get(von) ?? teile.get([...teile.keys()].sort((a, b) => abstand(a) - abstand(b))[0]));
    const hierher = (x) => !teile || teile.get(x) === meine;
    for (const art of nurLand ? ['land'] : da) {
      if (!art) continue;
      const passend = alle.filter((x) => arten.get(x) === art).sort((a, b) => abstand(a) - abstand(b));
      const eigene = passend.filter(hierher);
      const wahl = eigene.length || (teile && ORTSTEIL.has(art)) ? eigene : passend;
      // Die E-Mail wird oft zur Sicherheit zweimal verlangt
      const ziele = art === 'email' ? wahl.filter((x, i) => i === 0 || /wiederhol|bestätig|confirm|repeat|erneut|again/i.test(beschriftung(x))) : wahl.slice(0, 1);
      const wert = wertFuer(art, satz, eigene.length ? new Set([...arten].filter(([x]) => hierher(x)).map(([, a]) => a)) : da);
      for (const x of ziele) if (setzeWert(x, art, wert)) gesetzt++;
      // A497: Nur was leer bleiben musste, fragt nicht noch einmal. Die zweite Anschrift der Seite (Lieferung, Rechnung) schon
      if (!nurLand) for (const x of wert ? ziele : passend) if (leeresFeld(x)) blieb.add(x);
    }
    if (!nurLand) {
      if (setzeAnrede(alle, satz.anrede, hierher)) gesetzt++;
    }
  };
  // Das Land zuerst: Manche Seiten bauen das Formular danach um
  const vorher = gesetzt;
  runde(true);
  if (gesetzt > vorher) await new Promise((r) => setTimeout(r, 300));
  if (!von.isConnected) von = erstes('kontakt');
  if (von) { runde(false); von.focus(); }
  return gesetzt;
}
ipcRenderer.on('setze-kontakt', (_e, satz) => { void setzeKontakt(satz).catch(() => 0).then((n) => ipcRenderer.send('kontakt-gesetzt', n)); });
