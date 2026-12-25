/**
 * A494 (F-289, Doc „A494 – Kontaktdaten mit einem Klick“, Option A): „Meine Angaben“ der Desktop-App, ohne Electron darin.
 * Wie bei den Passwörtern eine verschlüsselte Datei im Speicher der App, der Schlüssel liegt im Schlüsselbund (`krypto` aus main.js).
 * Der Ordner liegt außerhalb der Daten von E-Sources, Abgleich und Sicherungen kommen nicht heran.
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

/** Mehr nimmt der Speicher nicht an, auch nicht von der eigenen Oberfläche (M2). */
const FELDER = ['anrede', 'vorname', 'nachname', 'firma', 'strasse', 'hausnummer', 'plz', 'ort', 'land', 'telefon', 'email', 'geburtstag'];
const HOECHSTENS = 20;
const text = (x) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 200) : '');

/** A509: Geburtstag als JJJJ-MM-TT, nur echte Tage */
function tag(x) {
  const t = text(x);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(t) ? new Date(`${t}T00:00:00Z`) : null;
  return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(t) ? t : '';
}
/** Nur bekannte Felder, nur Text. null = es steht nichts drin, was sich einsetzen ließe */
function sauber(roh) {
  if (!roh || typeof roh !== 'object') return null;
  const satz = { id: /^[\w-]{1,60}$/.test(roh.id ?? '') ? roh.id : '', titel: text(roh.titel).slice(0, 40) };
  for (const f of FELDER) satz[f] = f === 'geburtstag' ? tag(roh[f]) : text(roh[f]);
  return FELDER.some((f) => f !== 'anrede' && f !== 'geburtstag' && satz[f]) ? satz : null;
}
/** So heißt ein Satz im Menü: Name, sonst die erste Angabe. Bei mehreren steht der Titel davor. */
function heisst(satz, mehrere) {
  const wer = [satz.vorname, satz.nachname].filter(Boolean).join(' ') || satz.firma || satz.email || satz.telefon || satz.ort || satz.strasse;
  return mehrere && satz.titel ? `${satz.titel}: ${wer}` : wer;
}

function angaben(ordner, krypto) {
  const datei = path.join(ordner, 'angaben.bin');
  let stand = null; // { saetze, nicht }
  let kette = Promise.resolve();
  const nacheinander = (f) => { const p = kette.then(f, f); kette = p.catch(() => {}); return p; };
  /** Lässt sich die Datei nicht öffnen, wirft das hier – und sie wird nie überschrieben. */
  async function lade() {
    if (stand) return stand;
    let roh;
    try { roh = await fs.readFile(datei); } catch (e) { if (e.code !== 'ENOENT') throw e; return (stand = { saetze: [], nicht: [] }); }
    const d = JSON.parse(await krypto.auf(roh));
    if (d.v !== 1 || !Array.isArray(d.saetze) || !Array.isArray(d.nicht)) throw new Error('unbekannter Aufbau');
    return (stand = { saetze: d.saetze, nicht: d.nicht });
  }
  async function schreibe(neu) {
    await krypto.ordner(ordner);
    const tmp = `${datei}.neu`;
    await fs.writeFile(tmp, await krypto.zu(JSON.stringify({ v: 1, ...neu })), { mode: 0o600 });
    await fs.rename(tmp, datei);
    stand = neu;
  }
  return {
    liste: async () => { const s = await lade(); return { saetze: s.saetze.map((x) => ({ ...x })), nicht: [...s.nicht].sort() }; },
    /** Legt an oder ändert. false = leer oder schon zu viele */
    sichere: (roh) => nacheinander(async () => {
      const satz = sauber(roh);
      const s = await lade();
      if (!satz) return false;
      const da = s.saetze.findIndex((x) => x.id === satz.id);
      if (da < 0 && s.saetze.length >= HOECHSTENS) return false;
      const neu = { ...satz, id: da < 0 ? randomUUID() : satz.id };
      await schreibe({ ...s, saetze: da < 0 ? [...s.saetze, neu] : s.saetze.map((x, i) => (i === da ? neu : x)) });
      return true;
    }),
    /** A502: aus der Sicherungsdatei. Was hier schon steht, bleibt unverändert. */
    uebernimm: (roh) => nacheinander(async () => {
      const s = await lade();
      const inhalt = (x) => JSON.stringify(FELDER.map((f) => x[f] ?? ''));
      const neu = [];
      for (const r of roh) {
        const satz = sauber(r);
        if (!satz || s.saetze.length + neu.length >= HOECHSTENS || [...s.saetze, ...neu].some((x) => (satz.id && x.id === satz.id) || inhalt(x) === inhalt(satz))) continue;
        neu.push({ ...satz, id: satz.id || randomUUID() });
      }
      if (neu.length) await schreibe({ ...s, saetze: [...s.saetze, ...neu] });
      return neu.length;
    }),
    loesche: (id) => nacheinander(async () => { const s = await lade(); await schreibe({ ...s, saetze: s.saetze.filter((x) => x.id !== id) }); return true; }),
    /** M4: „Auf dieser Seite nicht mehr“ und zurück */
    nicht: (o) => nacheinander(async () => { const s = await lade(); if (o && !s.nicht.includes(o)) await schreibe({ ...s, nicht: [...s.nicht, o] }); }),
    doch: (o) => nacheinander(async () => { const s = await lade(); await schreibe({ ...s, nicht: s.nicht.filter((x) => x !== o) }); return true; }),
    /** Alles löschen, auch wenn sich die Datei nicht mehr öffnen lässt */
    leere: () => nacheinander(async () => { await fs.rm(datei, { force: true }); stand = { saetze: [], nicht: [] }; return true; }),
  };
}
module.exports = { angaben, heisst, sauber, FELDER };
