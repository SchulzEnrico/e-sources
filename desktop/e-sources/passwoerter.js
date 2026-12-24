/**
 * A491 (F-288, Doc „A489 – Passwörter speichern“, Option A): eigener Passwortspeicher der Desktop-App, ohne Electron darin.
 * Eine verschlüsselte Datei im Speicher der App. Den Schlüssel hält der Schlüsselbund von macOS (`krypto` aus main.js).
 * Die Datei ist ganz verschlüsselt, jedes Passwort darin noch einmal einzeln: Im Arbeitsspeicher steht es nur beim Einsetzen offen.
 * Der Ordner liegt außerhalb der Daten von E-Sources. Abgleich und Sicherungen lesen nur den Speicher der Seite und kommen nicht heran.
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

/** Adresse, für die ein Eintrag gilt: https und genau dieser Name. Nachgemachte und unverschlüsselte Seiten bekommen nichts. */
function herkunft(url, auchHttp = false) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || (auchHttp && u.protocol === 'http:') ? u.origin : null;
  } catch { return null; }
}
const seiteVon = (o) => o.replace(/^https?:\/\/(www\.)?/, '');

function speicher(ordner, krypto) {
  const datei = path.join(ordner, 'passwoerter.bin');
  let stand = null; // { eintraege, nie }
  let kette = Promise.resolve();
  /** Reihenfolge: nie zwei Schreibvorgänge zugleich */
  const nacheinander = (f) => { const p = kette.then(f, f); kette = p.catch(() => {}); return p; };

  /** Lässt sich die Datei nicht öffnen (Schlüsselbund abgelehnt), wirft das hier – und sie wird nie überschrieben. */
  async function lade() {
    if (stand) return stand;
    let roh;
    try { roh = await fs.readFile(datei); } catch (e) { if (e.code !== 'ENOENT') throw e; return (stand = { eintraege: [], nie: [] }); }
    const d = JSON.parse(await krypto.auf(roh));
    if (d.v !== 1 || !Array.isArray(d.eintraege) || !Array.isArray(d.nie)) throw new Error('unbekannter Aufbau');
    return (stand = { eintraege: d.eintraege, nie: d.nie });
  }
  async function schreibe(neu) {
    await krypto.ordner(ordner);
    const tmp = `${datei}.neu`;
    await fs.writeFile(tmp, await krypto.zu(JSON.stringify({ v: 1, ...neu })), { mode: 0o600 });
    await fs.rename(tmp, datei);
    stand = neu; // erst, wenn es wirklich auf der Platte liegt
  }
  const passtName = (e, name) => e.name.toLowerCase() === name.toLowerCase();

  return {
    /** Einträge für diese Adresse: `pw` = Passwort gilt hier, sonst nur der Benutzername (Anmeldung in zwei Schritten) */
    async fuer(o) {
      if (!o) return [];
      return (await lade()).eintraege.filter((e) => e.seite === o || e.auch.includes(o)).map((e) => ({ id: e.id, name: e.name, pw: e.seite === o }));
    },
    /** neu, anders (gleicher Name, anderes Passwort) oder null = nichts zu fragen */
    async frage(o, name, pw) {
      const s = await lade();
      if (!o || !pw || s.nie.includes(o)) return null;
      const da = s.eintraege.find((e) => e.seite === o && passtName(e, name));
      if (!da) return 'neu';
      return (await krypto.auf(Buffer.from(da.geheim, 'base64'))) === pw ? null : 'anders';
    },
    sichere: (o, auch, name, pw) => nacheinander(async () => {
      const s = await lade();
      const alt = s.eintraege.find((e) => e.seite === o && passtName(e, name));
      const e = { id: alt?.id ?? randomUUID(), seite: o, auch: [...new Set([...(alt?.auch ?? []), ...auch])].filter((x) => x && x !== o), name, geheim: (await krypto.zu(pw)).toString('base64'), zeit: Date.now() };
      await schreibe({ ...s, eintraege: [...s.eintraege.filter((x) => x !== alt), e] });
    }),
    nie: (o) => nacheinander(async () => { const s = await lade(); if (o && !s.nie.includes(o)) await schreibe({ ...s, nie: [...s.nie, o] }); }),
    dochFragen: (o) => nacheinander(async () => { const s = await lade(); await schreibe({ ...s, nie: s.nie.filter((x) => x !== o) }); }),
    /** Für die Liste in E-Sources: nie ein Passwort */
    async liste() {
      const s = await lade();
      return { eintraege: s.eintraege.map((e) => ({ id: e.id, seite: seiteVon(e.seite), name: e.name, zeit: e.zeit })).sort((a, b) => a.seite.localeCompare(b.seite) || a.name.localeCompare(b.name)), nie: [...s.nie].sort() };
    },
    async geheim(id) {
      const e = (await lade()).eintraege.find((x) => x.id === id);
      return e ? { name: e.name, seite: e.seite, auch: e.auch, pw: await krypto.auf(Buffer.from(e.geheim, 'base64')) } : null;
    },
    /** A502: alles offen, nur für die Sicherungsdatei – geht nie an die Oberfläche */
    async alles() {
      const s = await lade();
      const eintraege = [];
      for (const e of s.eintraege) eintraege.push({ seite: e.seite, auch: [...e.auch], name: e.name, zeit: e.zeit, pw: await krypto.auf(Buffer.from(e.geheim, 'base64')) });
      return { eintraege, nie: [...s.nie] };
    },
    /** A502: aus der Sicherungsdatei. Gibt es dieselbe Anmeldung schon, gilt die jüngere; gelöscht wird nichts. */
    uebernimm: (roh, nie = [], auchHttp = false) => nacheinander(async () => {
      const s = await lade();
      const ort = (x) => typeof x === 'string' && herkunft(x, auchHttp) === x;
      const da = [...s.eintraege];
      const zahl = { neu: 0, ersetzt: 0, gleich: 0 };
      for (const r of roh) {
        if (!r || !ort(r.seite) || typeof r.name !== 'string' || r.name.length > 500 || typeof r.pw !== 'string' || !r.pw || r.pw.length > 5000) continue;
        const i = da.findIndex((e) => e.seite === r.seite && passtName(e, r.name));
        const zeit = Number.isFinite(r.zeit) ? Math.min(r.zeit, Date.now()) : 0;
        if (i >= 0 && (da[i].zeit >= zeit || (await krypto.auf(Buffer.from(da[i].geheim, 'base64'))) === r.pw)) { zahl.gleich++; continue; }
        const auch = [...new Set([...(da[i]?.auch ?? []), ...(Array.isArray(r.auch) ? r.auch.filter(ort) : [])])].filter((x) => x !== r.seite);
        const e = { id: da[i]?.id ?? randomUUID(), seite: r.seite, auch, name: r.name, geheim: (await krypto.zu(r.pw)).toString('base64'), zeit };
        if (i >= 0) { da[i] = e; zahl.ersetzt++; } else { da.push(e); zahl.neu++; }
      }
      const mehr = nie.filter((o) => ort(o) && !s.nie.includes(o) && !da.some((e) => e.seite === o));
      if (zahl.neu || zahl.ersetzt || mehr.length) await schreibe({ ...s, eintraege: da, nie: [...s.nie, ...new Set(mehr)] });
      return zahl;
    }),
    loesche: (id) => nacheinander(async () => { const s = await lade(); await schreibe({ ...s, eintraege: s.eintraege.filter((e) => e.id !== id) }); }),
    /** Auch dann, wenn sich die Datei nicht mehr öffnen lässt */
    leere: () => nacheinander(async () => { await fs.rm(datei, { force: true }); stand = { eintraege: [], nie: [] }; }),
  };
}
module.exports = { speicher, herkunft, seiteVon };
