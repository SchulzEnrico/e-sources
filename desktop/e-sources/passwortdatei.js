/**
 * A502 (F-288, Enrico 24.12. 16:39 „ja sagten wir, dass es eine Sicherungsdatei geben soll“): Sicherungsdatei für gespeicherte Passwörter,
 * ohne Electron darin. Sie hängt an einem eigenen Kennwort statt am Schlüsselbund dieses Macs und lässt sich darum auf einem neuen Mac laden.
 * Aus dem Kennwort macht scrypt den Schlüssel (rund 128 MB je Versuch, das bremst Durchprobieren), AES-256-GCM verschlüsselt und merkt jede
 * Veränderung. Aufbau: Kennzeichen (6) · Stärke (1) · Salz (16) · Startwert (12) · Prüfwert (16) · Inhalt. Das Kennwort steht nirgends.
 */
const { createCipheriv, createDecipheriv, randomBytes, scrypt } = require('node:crypto');

const KENNZEICHEN = Buffer.from('ESPW1\n', 'latin1');
const KOPF = KENNZEICHEN.length + 1 + 16 + 12;
const STAERKE = 17;
const MINDESTENS = 12;
/** Mehr liest die App nicht ein, auch nicht aus einer untergeschobenen Datei */
const HOECHSTENS = 20 * 1024 * 1024;

/** ä kann auf zwei Arten geschrieben sein, je nach Tastatur und Gerät: immer dieselbe nehmen */
const gleich = (kennwort) => Buffer.from(String(kennwort).normalize('NFC'), 'utf8');
const taugt = (kennwort) => typeof kennwort === 'string' && [...kennwort].length >= MINDESTENS && kennwort.length <= 1000;
const schluessel = (kennwort, salz, staerke) => new Promise((ok, nein) => {
  scrypt(gleich(kennwort), salz, 32, { N: 2 ** staerke, r: 8, p: 1, maxmem: 512 * 1024 * 1024 }, (e, k) => (e ? nein(e) : ok(k)));
});

async function verpacke(inhalt, kennwort, staerke = STAERKE) {
  if (!taugt(kennwort)) throw new Error('kurz');
  const salz = randomBytes(16);
  const start = randomBytes(12);
  const kopf = Buffer.concat([KENNZEICHEN, Buffer.from([staerke]), salz, start]);
  const c = createCipheriv('aes-256-gcm', await schluessel(kennwort, salz, staerke), start);
  c.setAAD(kopf);
  const zu = Buffer.concat([c.update(JSON.stringify({ v: 1, ...inhalt }), 'utf8'), c.final()]);
  return Buffer.concat([kopf, c.getAuthTag(), zu]);
}

/** Wirft „datei“ (keine Sicherungsdatei) oder „kennwort“ (falsch getippt oder Datei verändert, beides ist nicht zu unterscheiden) */
async function packeAus(roh, kennwort) {
  if (roh.length < KOPF + 16 || !roh.subarray(0, KENNZEICHEN.length).equals(KENNZEICHEN)) throw new Error('datei');
  const staerke = roh[KENNZEICHEN.length];
  if (staerke < 14 || staerke > 18) throw new Error('datei'); // sonst könnte eine fremde Datei den Speicher füllen
  const kopf = roh.subarray(0, KOPF);
  const salz = kopf.subarray(KENNZEICHEN.length + 1, KENNZEICHEN.length + 17);
  const d = createDecipheriv('aes-256-gcm', await schluessel(kennwort, salz, staerke), kopf.subarray(KOPF - 12));
  d.setAAD(kopf);
  d.setAuthTag(roh.subarray(KOPF, KOPF + 16));
  let text;
  try { text = Buffer.concat([d.update(roh.subarray(KOPF + 16)), d.final()]).toString('utf8'); } catch { throw new Error('kennwort'); }
  const x = JSON.parse(text);
  if (x?.v !== 1 || !Array.isArray(x.eintraege)) throw new Error('datei');
  return { eintraege: x.eintraege, nie: Array.isArray(x.nie) ? x.nie : [], saetze: Array.isArray(x.saetze) ? x.saetze : [] };
}
module.exports = { verpacke, packeAus, taugt, MINDESTENS, HOECHSTENS };
