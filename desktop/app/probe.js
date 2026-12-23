/* A476: Oberfläche der Probe. Der Baustein für fremde Seiten steht nur in neueSeite() (Entscheidung 2 in F-80). */
const $ = (id) => document.getElementById(id);
const el = (tag, eig = {}, ...kinder) => {
  const e = Object.assign(document.createElement(tag), eig);
  e.append(...kinder);
  return e;
};
const portale = new Map();

/* ---------- Prüfliste: hakt sich beim Benutzen selbst ab ---------- */
const punkte = new Map();
function punkt(id, titel, hilfe) {
  const stand = el('span', { className: 'stand', textContent: 'offen' });
  $('punkte').append(el('li', {}, el('span', { textContent: titel }), stand, el('small', { textContent: hilfe })));
  punkte.set(id, { stand, wert: 'offen' });
}
function setze(id, wert, text) {
  const p = punkte.get(id);
  if (!p || p.wert === 'gut' || (p.wert === wert && p.stand.textContent === text)) return;
  p.wert = wert;
  p.stand.textContent = text;
  p.stand.className = 'stand ' + wert;
  window.esApp.notiz('punkt-' + id, { wert: wert === 'gut' });
}

/* ---------- Fremde Seite ---------- */
function neueSeite(p, url) {
  const w = document.createElement('webview');
  w.setAttribute('partition', 'persist:portale');
  w.setAttribute('allowpopups', ''); // ohne das kommen Links mit neuem Fenster gar nicht erst an
  w.setAttribute('aria-label', 'Seite ' + p.name);
  w.setAttribute('src', url);
  const seite = { w, titel: p.name, id: 0, url, fehler: null };
  w.addEventListener('dom-ready', () => { seite.id = w.getWebContentsId(); zeichne(p); });
  w.addEventListener('page-title-updated', (e) => { seite.titel = e.title; zeichne(p); });
  for (const art of ['did-navigate', 'did-navigate-in-page']) {
    w.addEventListener(art, (e) => {
      if (art === 'did-navigate-in-page' && !e.isMainFrame) return;
      seite.url = e.url;
      zeichne(p);
    });
  }
  w.addEventListener('did-start-navigation', (e) => { if (e.isMainFrame && !e.isInPlace) meldung(p, seite, null); });
  w.addEventListener('did-fail-load', (e) => {
    if (!e.isMainFrame || e.errorCode === -3) return; // -3: von einer neuen Seite abgelöst
    window.esApp.notiz('ladefehler', { portal: p.id, url: e.validatedURL, wert: e.errorCode });
    meldung(p, seite, 'Die Seite lässt sich nicht laden. Prüfe die Internetverbindung und lade sie neu.');
  });
  w.addEventListener('focus', () => window.esApp.notiz('fokus-hinein', { portal: p.id }));
  p.seiten.push(seite);
  p.box.append(w);
  waehle(p, seite);
  return seite;
}
function meldung(p, seite, text) {
  seite.fehler?.remove();
  seite.fehler = text ? el('div', { className: 'meldung', textContent: text }) : null;
  if (seite.fehler) seite.fehler.setAttribute('role', 'alert');
  if (seite.fehler) p.box.append(seite.fehler);
  zeichne(p);
}
function waehle(p, seite) {
  p.aktiv = seite;
  zeichne(p);
}
const bereit = (s) => s.id > 0;
function zurueckVor(p, richtung) {
  const s = p.aktiv;
  if (!bereit(s)) return;
  if (richtung < 0 && s.w.canGoBack()) s.w.goBack();
  if (richtung > 0 && s.w.canGoForward()) s.w.goForward();
  window.esApp.notiz(richtung < 0 ? 'zurueck' : 'vor', { portal: p.id });
  setze('verlauf', 'gut', 'benutzt');
}

function neuesPortal(d) {
  const p = { ...d, seiten: [], aktiv: null };
  p.kopf = el('h2', { textContent: d.name });
  p.zurueck = el('button', { type: 'button', className: 'pfeil', textContent: '←', title: 'Zurück' });
  p.zurueck.setAttribute('aria-label', 'Zurück in ' + d.name);
  p.vor = el('button', { type: 'button', className: 'pfeil', textContent: '→', title: 'Vor' });
  p.vor.setAttribute('aria-label', 'Vor in ' + d.name);
  p.extern = el('button', { type: 'button', textContent: 'Im Browser öffnen' });
  p.extern.setAttribute('aria-label', d.name + ' im Browser öffnen');
  p.zurueck.onclick = () => zurueckVor(p, -1);
  p.vor.onclick = () => zurueckVor(p, 1);
  p.extern.onclick = () => window.esApp.imBrowser(p.aktiv.url);
  p.tabs = el('div', { className: 'tabs', hidden: true });
  p.tabs.setAttribute('role', 'tablist');
  p.tabs.setAttribute('aria-label', 'Tabs in ' + d.name);
  p.box = el('div', { className: 'seiten' });
  const rahmen = el('section', { className: 'portal' },
    el('div', { className: 'leiste' }, p.zurueck, p.vor, p.kopf, p.extern), p.tabs, p.box);
  rahmen.setAttribute('aria-label', d.name);
  $('flaeche').append(rahmen);
  portale.set(d.id, p);
  neueSeite(p, d.url);
}
function zeichne(p) {
  const s = p.aktiv;
  if (!s) return;
  p.zurueck.disabled = !bereit(s) || !s.w.canGoBack();
  p.vor.disabled = !bereit(s) || !s.w.canGoForward();
  for (const x of p.seiten) {
    x.w.classList.toggle('weg', x !== s);
    if (x.fehler) x.fehler.hidden = x !== s;
  }
  p.tabs.hidden = p.seiten.length < 2;
  const fokus = p.tabs.contains(document.activeElement);
  p.tabs.replaceChildren(...p.seiten.map((x) => {
    const b = el('button', { type: 'button', textContent: x.titel || p.name, title: x.titel, tabIndex: x === s ? 0 : -1 });
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(x === s));
    b.onclick = () => waehle(p, x);
    b.onkeydown = (e) => {
      const r = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!r) return;
      e.preventDefault();
      waehle(p, p.seiten[(p.seiten.indexOf(x) + r + p.seiten.length) % p.seiten.length]);
      p.tabs.querySelector('[aria-selected="true"]').focus();
    };
    return b;
  }));
  if (fokus) p.tabs.querySelector('[aria-selected="true"]')?.focus();
}
const zuSeite = (id) => {
  for (const p of portale.values()) {
    const s = p.seiten.find((x) => x.id === id || (!x.id && safeId(x.w) === id));
    if (s) return { p, s };
  }
  return null;
};
const safeId = (w) => { try { return w.getWebContentsId(); } catch { return 0; } };

/* ---------- Menü ---------- */
function menue(auf, zurueckZumKnopf = true) {
  if (auf === !$('menue').hidden) return;
  $('menue').hidden = !auf;
  $('menueknopf').setAttribute('aria-expanded', String(auf));
  if (auf) $('menue').querySelector('button').focus();
  else if (zurueckZumKnopf) $('menueknopf').focus();
  if (auf) setze('menue', 'gut', 'geöffnet');
}
function baueMenue() {
  const eintrag = (text, tu) => {
    const b = el('button', { type: 'button', textContent: text });
    b.setAttribute('role', 'menuitem');
    b.onclick = () => { menue(false); tu(); };
    $('menue').append(b);
  };
  for (const p of portale.values()) {
    eintrag(p.name + ' neu laden', () => { if (bereit(p.aktiv)) p.aktiv.w.reload(); });
  }
  for (const p of portale.values()) eintrag(p.name + ' auf Anfang', () => bereit(p.aktiv) && p.aktiv.w.loadURL(p.url).catch(() => {}));
  eintrag('Prüfliste zeigen', () => pad(true));
  $('menue').onkeydown = (e) => {
    const alle = [...$('menue').querySelectorAll('button')];
    const i = alle.indexOf(document.activeElement);
    const ziel = { ArrowDown: (i + 1) % alle.length, ArrowUp: (i - 1 + alle.length) % alle.length, Home: 0, End: alle.length - 1 }[e.key];
    if (ziel !== undefined) { e.preventDefault(); alle[ziel].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); menue(false); }
    if (e.key === 'Tab') menue(false);
  };
}
$('menueknopf').onclick = () => menue($('menue').hidden);
document.addEventListener('pointerdown', (e) => {
  if (!$('menue').hidden && !$('menue').contains(e.target) && e.target !== $('menueknopf')) menue(false, false);
});
// In eine fremde Seite gewechselt: Mit der Tabulatortaste meldet das <webview> „focus“ (nur mit capture, nie „focusin“),
// beim Mausklick kommt gar nichts am <webview> an, nur „blur“ am Fenster.
const inSeite = () => document.activeElement?.tagName === 'WEBVIEW';
window.addEventListener('focus', (e) => { if (e.target.tagName === 'WEBVIEW') menue(false, false); }, true);
window.addEventListener('blur', () => setTimeout(() => { if (inSeite()) menue(false, false); }));

/* ---------- Pad ---------- */
function pad(auf) {
  $('pad').hidden = !auf;
  $('padknopf').setAttribute('aria-expanded', String(auf));
  (auf ? $('padzu') : $('padknopf')).focus();
}
$('padknopf').onclick = () => pad($('pad').hidden);
$('padzu').onclick = () => pad(false);
$('pad').addEventListener('keydown', (e) => { if (e.key === 'Escape') pad(false); });
function lege(x, y) {
  const r = $('pad').getBoundingClientRect();
  $('pad').style.left = Math.max(0, Math.min(innerWidth - r.width, x)) + 'px';
  $('pad').style.top = Math.max(0, Math.min(innerHeight - 48, y)) + 'px';
}
window.addEventListener('resize', () => { if (!$('pad').hidden) lege($('pad').offsetLeft, $('pad').offsetTop); });
$('padgriff').onkeydown = (e) => {
  const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
  if (!d) return;
  e.preventDefault();
  lege($('pad').offsetLeft + d[0], $('pad').offsetTop + d[1]);
  setze('pad', 'gut', 'verschoben');
};
$('padkopf').addEventListener('pointerdown', (e) => {
  if (e.target === $('padzu') || e.button !== 0) return;
  const kopf = $('padkopf');
  const dx = e.clientX - $('pad').offsetLeft;
  const dy = e.clientY - $('pad').offsetTop;
  const start = [e.clientX, e.clientY];
  let weit = 0;
  kopf.setPointerCapture(e.pointerId);
  document.body.classList.add('zieht');
  const zieh = (ev) => {
    if (!(ev.buttons & 1)) return ende(); // Loslassen ging verloren (z. B. über einem anderen Fenster)
    weit = Math.max(weit, Math.hypot(ev.clientX - start[0], ev.clientY - start[1]));
    lege(ev.clientX - dx, ev.clientY - dy);
  };
  const ende = () => {
    window.removeEventListener('pointermove', zieh, true);
    kopf.removeEventListener('lostpointercapture', ende);
    window.removeEventListener('pointerup', ende, true);
    window.removeEventListener('pointercancel', ende, true);
    window.removeEventListener('blur', ende);
    if (kopf.hasPointerCapture(e.pointerId)) kopf.releasePointerCapture(e.pointerId);
    document.body.classList.remove('zieht');
    if (weit > 100) setze('pad', 'gut', 'verschoben');
  };
  window.addEventListener('pointermove', zieh, true);
  kopf.addEventListener('lostpointercapture', ende);
  // Mehrere Wege zum Ende: Bliebe „zieht“ stehen, wären alle fremden Seiten für die Maus gesperrt.
  window.addEventListener('pointerup', ende, true);
  window.addEventListener('pointercancel', ende, true);
  window.addEventListener('blur', ende);
});

/* ---------- Tab-Weg: in eine Seite hinein und wieder heraus ---------- */
let letzteTab = 0;
let drin = false;
document.addEventListener('keydown', (e) => { if (e.key === 'Tab') letzteTab = Date.now(); }, true);
document.addEventListener('focus', (e) => {
  if (e.target.tagName === 'WEBVIEW') {
    if (Date.now() - letzteTab < 500) drin = true;
  } else if (drin) {
    drin = false;
    window.esApp.notiz('fokus-heraus');
    setze('tab', 'gut', 'hinein und heraus');
  }
}, true);

/* ---------- Start ---------- */
window.esApp.beiNeuemTab(({ von, url }) => {
  const t = zuSeite(von);
  if (!t) return;
  neueSeite(t.p, url);
  setze('fenster', 'gut', 'als Tab');
});
window.esApp.beiGeladen(({ von, url, code }) => {
  const t = zuSeite(von);
  if (!t) return;
  if (t.p.id !== 'google') {
    if (code >= 200 && code < 400) setze('laden-' + t.p.id, 'gut', 'geladen');
    else setze('laden-' + t.p.id, 'achtung', 'Antwort ' + code);
  } else if (/\/signin\/rejected/.test(url)) {
    setze('google', 'gut', 'gesperrt, wie erwartet');
  }
});
async function anmeldungen(beimStart) {
  const stand = await window.esApp.anmeldung();
  if (!stand) return;
  if (stand.github) setze('anmelden', beimStart ? 'gut' : 'achtung', beimStart ? 'erhalten geblieben' : 'angemeldet, jetzt neu starten');
  if (stand.google) setze('google', 'gut', 'angemeldet');
}
(async () => {
  const start = await window.esApp.start();
  punkt('laden-github', 'GitHub lädt', 'Online ist die Seite im Portal gesperrt.');
  punkt('laden-chatgpt', 'ChatGPT lädt', 'Online ist die Seite im Portal gesperrt.');
  punkt('anmelden', 'Anmeldung bei GitHub bleibt', 'Melde dich an, beende die App mit Cmd+Q und öffne sie wieder.');
  punkt('menue', 'Menü liegt über den Seiten', 'Öffne oben links „Menü“.');
  punkt('pad', 'Pad liegt über den Seiten', 'Ziehe diese Prüfliste über alle drei Portale.');
  punkt('verlauf', 'Zurück und Vor', 'Folge einem Link. Die Pfeile gelten nur für ihr Portal.');
  punkt('fenster', 'Neues Fenster wird ein Tab', 'Klicke einen Link mit gedrückter Cmd-Taste an.');
  punkt('tab', 'Tabulatortaste', 'Gehe mit Tab in eine Seite hinein und wieder heraus.');
  punkt('google', 'Google-Anmeldung', 'Versuche dich anzumelden. Erwartet wird, dass Google ablehnt.');
  for (const d of start) neuesPortal(d);
  baueMenue();
  await anmeldungen(true);
  setInterval(() => void anmeldungen(false), 3000);
})();
