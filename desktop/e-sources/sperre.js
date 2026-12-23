/**
 * A481 (F-43, F-80): Verbietet eine Seite, sie in E-Sources online einzubetten? Der Browser verrät das nicht, die App
 * sieht die Antwort des Servers. Ohne Electron, damit `web/src/workspace/a481.test.ts` die Regel prüfen kann.
 */
/** Trifft ein Eintrag aus `frame-ancestors` auf die Adresse von E-Sources zu? 'self' meint die fremde Seite selbst, also nie. */
function trifft(eintrag, ursprung) {
  const e = eintrag.toLowerCase();
  if (e === '*' || e === `${ursprung.protocol}` || (e === 'http:' && ursprung.protocol === 'https:')) return true;
  const m = e.match(/^(?:(https?):\/\/)?(\*\.)?([a-z0-9.-]+)(?::(\d+|\*))?(?:\/.*)?$/);
  if (!m) return false;
  const [, art, stern, host, port] = m;
  if (art === 'https' && ursprung.protocol !== 'https:') return false;
  if (port && port !== '*' && port !== (ursprung.port || (ursprung.protocol === 'https:' ? '443' : '80'))) return false;
  return stern ? ursprung.hostname.endsWith(`.${host}`) : ursprung.hostname === host;
}

/** `kopf`: Antwortkopf, wie Electron ihn liefert (Name → Liste von Werten) */
function verbietetEinbetten(kopf, start) {
  const ursprung = new URL(start);
  const werte = (name) => Object.entries(kopf ?? {}).filter(([n]) => n.toLowerCase() === name).flatMap(([, w]) => [].concat(w)).flatMap((w) => String(w).split(','));
  const regeln = werte('content-security-policy').flatMap((r) => r.split(';')).map((r) => r.trim().split(/\s+/)).filter(([n]) => n.toLowerCase() === 'frame-ancestors');
  // Steht frame-ancestors da, beachtet der Browser X-Frame-Options nicht. Mehrere Regeln müssen alle zustimmen.
  if (regeln.length) return regeln.some(([, ...wer]) => !wer.some((e) => trifft(e, ursprung)));
  return werte('x-frame-options').some((w) => /^(deny|sameorigin)$/i.test(w.trim()));
}
module.exports = { verbietetEinbetten };
