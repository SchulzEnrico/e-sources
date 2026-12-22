/*
 * Kontrast-Messung für E-Sources (V316, Übergabe V315 „Offen a“) – wiederverwendbar.
 *
 * Misst für jeden sichtbaren Text im Dokument (oder unter `wurzel`) das Kontrastverhältnis nach WCAG 2.x
 * gegen die tatsächlich darunterliegende Fläche. Ziel in E-Sources: alles ≥ 4,5 : 1 (auch große Schrift).
 *
 * So wird gemessen (Lehre V313 Nr. 11):
 *  - Farben werden über ein Canvas in sRGB umgerechnet – damit gehen auch color(srgb …), oklch(), color-mix().
 *  - Die Fläche hinter einem Text wird aus allen Vorfahren zusammengesetzt (background-color mit Deckkraft,
 *    Verläufe mit allen Farbstellen, ::before/::after mit position absolute/fixed und z-index ≤ 0), bis eine
 *    voll deckende Fläche erreicht ist. Bei Verläufen zählt die ungünstigste Farbstelle.
 *  - Deckkraft (opacity) der Vorfahren wird auf die Schrift gerechnet.
 *  - Hintergrundbilder (url) werden als „unsicher“ markiert statt gemessen; background-clip: text und schmale
 *    Streifen (background-size unter 8 px) zählen nicht als Fläche.
 *  - Deaktivierte Bedienelemente tragen `deaktiviert: true` (nach WCAG 1.4.3 ausgenommen) – beim Auswerten herausfiltern.
 *  - Übergänge und Animationen werden für die Messung abgeschaltet.
 *
 * Darstellung umstellen: Zahnrad › Darstellung › „Design anpassen …“, Rad „Darstellung“ (1 Dunkel, 2 Hell, 3 Wie System;
 * Pfeil hoch = kleinere Stufe; der erste Tastendruck nach dem Öffnen geht verloren, die Darstellung folgt
 * dem Rad einen Augenblick später) – nicht data-theme direkt setzen. Der Dev-Server gibt diese Datei nicht heraus (403
 * für /@fs/…): Inhalt als Text in den Browser geben und per p.evaluate('(' + quelle + ')(' + JSON.stringify(opt) + ')') starten.
 *
 * Aufruf im eingebauten Browser (Seite von E-Sources ist offen):
 *   const src = <Inhalt dieser Datei>;         // oder per fetch('/@fs/…/docs/uebergaben/kontrast.js')
 *   await p.evaluate(src + '; kontrastMessen()');
 *   const r = await p.waitForFunction(() => window.__kontrast);
 *   r.fehler  → Liste { text, wo, verhaeltnis, schrift, flaeche, px, deaktiviert }; r.klein → Schrift unter 12 px
 * Gemessen in V316 (hell und dunkel): Task Desk, Sources, Project Desk mit allen 14 Ansichten, Einstellungsmenü,
 * „Design anpassen“, Notiz-Pads im Dock. V317: alle 13 alten Systeme (Design anpassen › „Alte Systeme“, Radio-Knöpfe
 * `.design__retros input`), ganze Seite – danach 0 Fehler, keine Schrift unter 12 px.
 * Laden ohne Einfügen (V317): Datei nach web/node_modules/.kontrast-mess.js kopieren (gitignore, liegt im Dev-Server-
 * Wurzelordner), dann im Browser `(0,eval)(await (await fetch('/node_modules/.kontrast-mess.js')).text() + ';window.kontrastMessen=kontrastMessen')`
 * und `p.evaluate((o) => window.kontrastMessen(o), { wurzel: 'body' })` – p.evaluate nimmt höchstens 20 000 Zeichen.
 * A474: `alles: true` misst auch sichtbare Texte unter aria-hidden und Symbole in Knöpfen (Lehre 398).
 * Optionen: kontrastMessen({ wurzel: '.task-desk', grenze: 4.5, max: 400 })
 */
/* eslint-disable */
function kontrastMessen(opt) {
  opt = opt || {};
  var grenze = opt.grenze || 4.5;
  var max = opt.max || 400;
  var wurzel = typeof opt.wurzel === 'string' ? document.querySelector(opt.wurzel) : opt.wurzel || document.body;
  window.__kontrast = undefined;

  if (!document.getElementById('kontrast-ruhe')) {
    var st = document.createElement('style');
    st.id = 'kontrast-ruhe';
    st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.head.appendChild(st);
  }

  var cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  var cx = cv.getContext('2d', { willReadFrequently: true });
  var cache = new Map();
  /** beliebige CSS-Farbe → [r, g, b, a] (0–255, a 0–1) */
  function farbe(c) {
    if (cache.has(c)) return cache.get(c);
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = 'rgba(0,0,0,0)';
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    var d = cx.getImageData(0, 0, 1, 1).data;
    var r = [d[0], d[1], d[2], d[3] / 255];
    cache.set(c, r);
    return r;
  }
  function ueber(oben, unten) {
    var a = oben[3];
    return [oben[0] * a + unten[0] * (1 - a), oben[1] * a + unten[1] * (1 - a), oben[2] * a + unten[2] * (1 - a), 1];
  }
  function lum(c) {
    var f = function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
  function verh(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /** Farbstellen aus einem background-image (Verläufe); url(…) → null (unsicher) */
  function stellen(bild) {
    if (!bild || bild === 'none') return [];
    if (/url\(/.test(bild)) return null;
    var m = bild.match(/(rgba?\([^)]*\)|color\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|hsla?\([^)]*\)|#[0-9a-f]{3,8}\b|transparent)/gi);
    return (m || []).map(farbe);
  }
  /** Ebenen eines background-image auf oberster Ebene trennen (Kommas in Klammern bleiben) */
  function teile(t) {
    var out = [], tiefe = 0, an = 0;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (ch === '(') tiefe++;
      else if (ch === ')') tiefe--;
      else if (ch === ',' && tiefe === 0) { out.push(t.slice(an, i).trim()); an = i + 1; }
    }
    out.push(t.slice(an).trim());
    return out;
  }
  /** Ebenen (je Liste der Farbstellen), die eine Fläche bilden – schmale Streifen (unter 8 px breit oder hoch) zählen nicht */
  function flaechenStellen(cs) {
    if (!cs.backgroundImage || cs.backgroundImage === 'none') return [];
    var bilder = teile(cs.backgroundImage), groessen = teile(cs.backgroundSize || 'auto');
    var ebenen = [];
    for (var i = 0; i < bilder.length; i++) {
      var g = groessen[i % groessen.length] || 'auto';
      if (g.split(/\s+/).some(function (x) { return /px$/.test(x) && parseFloat(x) < 8; })) continue;
      var st = stellen(bilder[i]);
      if (st === null) return null;
      if (st.length) ebenen.push(st);
    }
    return ebenen; // oberste Ebene zuerst; jede Ebene = Liste ihrer Farbstellen
  }
  /** Schichten eines Elements (eigene Fläche, Verlauf, Pseudo-Elemente dahinter): Liste von Kandidaten-Listen */
  function schichten(el) {
    var out = [];
    var unsicher = false;
    ['::before', '::after'].forEach(function (ps) {
      var s = getComputedStyle(el, ps);
      if (!s || s.content === 'none' || s.display === 'none') return;
      if (s.position !== 'absolute' && s.position !== 'fixed') return;
      // schmale Linien (Akzentstrich unter einem Reiter, Rahmen) sind keine Fläche hinter dem Text
      if (parseFloat(s.width) < 8 || parseFloat(s.height) < 8) return;
      var z = parseInt(s.zIndex, 10);
      if (!isNaN(z) && z > 0) return;
      var k = [];
      var bc = farbe(s.backgroundColor);
      if (bc[3] > 0) k.push(bc);
      var st2 = stellen(s.backgroundImage);
      if (st2 === null) unsicher = true;
      else k = k.concat(st2);
      var op = parseFloat(s.opacity);
      if (k.length) out.push(k.map(function (c) { return [c[0], c[1], c[2], c[3] * (isNaN(op) ? 1 : op)]; }));
    });
    var cs = getComputedStyle(el);
    // Verlauf nur als Schriftfüllung (background-clip: text) ist keine Fläche hinter dem Text
    if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') return { liste: out, unsicher: unsicher };
    var st3 = flaechenStellen(cs);
    if (st3 === null) unsicher = true;
    else for (var e = 0; e < st3.length; e++) out.push(st3[e]);
    var b = farbe(cs.backgroundColor);
    if (b[3] > 0) out.push([b]);
    return { liste: out, unsicher: unsicher };
  }
  /** mögliche Flächenfarben hinter `el` (alle Kombinationen der Kandidaten, gedeckelt) */
  function flaechen(el) {
    var stapel = [];
    var unsicher = false;
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var s = schichten(n);
      if (s.unsicher) unsicher = true;
      // eigene Fläche liegt unter den Pseudo-Elementen dahinter – Reihenfolge von oben nach unten: Verlauf, Farbe
      for (var i = 0; i < s.liste.length; i++) stapel.push(s.liste[i]);
      // deckend: eine Ebene, deren Farbstellen alle voll decken (Farbe oder Verlauf)
      var deckt = s.liste.some(function (k) { return k.every(function (c) { return c[3] >= 0.999; }); });
      if (deckt) break;
      if (!n.parentElement) stapel.push([farbe('#ffffff')]);
    }
    // von unten nach oben zusammensetzen
    var ergebnis = [[255, 255, 255, 1]];
    for (var j = stapel.length - 1; j >= 0; j--) {
      var neu = [];
      for (var a = 0; a < ergebnis.length; a++) for (var b2 = 0; b2 < stapel[j].length; b2++) neu.push(ueber(stapel[j][b2], ergebnis[a]));
      // nur hellste und dunkelste behalten (dazwischen liegt nie das ungünstigste Paar)
      neu.sort(function (x, y) { return lum(x) - lum(y); });
      ergebnis = neu.length > 2 ? [neu[0], neu[neu.length - 1]] : neu;
    }
    return { farben: ergebnis, unsicher: unsicher };
  }
  function sichtbar(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return false;
    for (var n = el; n; n = n.parentElement) {
      var c = getComputedStyle(n);
      if (parseFloat(c.opacity) === 0) return false;
      if (c.clip === 'rect(0px, 0px, 0px, 0px)') return false;
    }
    return true;
  }
  function deckkraft(el) {
    var o = 1;
    for (var n = el; n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity) || 1;
    return o;
  }
  function wo(el) {
    var t = [];
    for (var n = el; n && n !== document.body && t.length < 4; n = n.parentElement) {
      var c = typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
      t.unshift(n.tagName.toLowerCase() + c);
    }
    return t.join(' > ');
  }

  var fehler = [];
  var klein = []; // Leitlinie E-Sources: Schrift nie unter 12 px
  var unsicher = [];
  var gezaehlt = 0;
  var alle = wurzel.querySelectorAll('*');
  for (var k = 0; k < alle.length && fehler.length < max; k++) {
    var el = alle[k];
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|TITLE|OPTION)$/i.test(el.tagName)) continue;
    var txt = '';
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) txt += c.nodeValue;
    // Kontrollkästchen, Schieber usw. haben keinen lesbaren Text (der Wert „on“ ist keiner)
    if (el.tagName === 'INPUT' && /^(checkbox|radio|range|color|file|hidden|image)$/i.test(el.type)) continue;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') txt = el.value || el.placeholder || '';
    txt = txt.replace(/\s+/g, ' ').trim();
    // A474: Symbole in Knöpfen nur mit `alles`
    var knopf = opt.alles && !txt && el.closest('button');
    if (knopf && el.querySelector(':scope > svg')) txt = 'Symbol: ' + (knopf.getAttribute('aria-label') || knopf.className).slice(0, 40);
    if (!txt) continue;
    if (!sichtbar(el)) continue;
    if (el.closest(opt.alles ? '[inert]' : '[aria-hidden="true"], [inert]')) continue;
    var cs = getComputedStyle(el);
    var schrift = farbe(el.tagName === 'INPUT' && !el.value ? getComputedStyle(el, '::placeholder').color : cs.color);
    var fl = flaechen(el);
    var op = deckkraft(el);
    gezaehlt++;
    var schlecht = Infinity, beiFl = null;
    for (var q = 0; q < fl.farben.length; q++) {
      var s1 = ueber([schrift[0], schrift[1], schrift[2], schrift[3] * op], fl.farben[q]);
      var v = verh(s1, fl.farben[q]);
      if (v < schlecht) { schlecht = v; beiFl = fl.farben[q]; }
    }
    var eintrag = {
      text: txt.slice(0, 50),
      wo: wo(el),
      verhaeltnis: Math.round(schlecht * 100) / 100,
      schrift: cs.color,
      flaeche: 'rgb(' + beiFl.slice(0, 3).map(Math.round).join(',') + ')',
      px: parseFloat(cs.fontSize),
      deaktiviert: !!el.closest(':disabled, [aria-disabled="true"]'),
    };
    if (eintrag.px < 11.95 && klein.length < 30) klein.push(eintrag);
    if (fl.unsicher) unsicher.push(eintrag);
    else if (schlecht < grenze) fehler.push(eintrag);
  }
  fehler.sort(function (a, b) { return a.verhaeltnis - b.verhaeltnis; });
  window.__kontrast = { theme: document.documentElement.dataset.theme, gezaehlt: gezaehlt, fehler: fehler, klein: klein, unsicher: unsicher.slice(0, 30) };
  return window.__kontrast;
}
