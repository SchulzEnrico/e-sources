/**
 * A481 (F-07, F-80 Schritt 5): Auf welchem Bildschirm liegt welcher Desk? Gemerkt je Anordnung der Bildschirme: Am
 * Schreibtisch mit drei Monitoren gilt eine andere Lage als unterwegs, und keine überschreibt die andere.
 * Ohne Electron, damit `web/src/workspace/a481.test.ts` die Regeln prüfen kann.
 *
 * Stand: { anordnungen: { [Bildschirme]: { [Desk]: Lage } }, offen: [Desk, …] } · Desk '' = Main Desk
 * Lage: { schirm, dx, dy, width, height, voll, vollbild, zeit } · dx/dy ab der freien Fläche des Bildschirms
 */
const ANORDNUNGEN = 12;
const zahl = Number.isFinite;

/** Name je Bildschirm. Die Nummer unterscheidet gleiche Modelle, von links nach rechts. */
function namen(schirme) {
  const nr = new Map();
  const out = new Map();
  for (const d of [...schirme].sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)) {
    const n = d.label || `Bildschirm ${d.id}`;
    nr.set(n, (nr.get(n) ?? 0) + 1);
    out.set(d.id, `${n} #${nr.get(n)}`);
  }
  return out;
}
const anordnung = (schirme) => [...namen(schirme).values()].sort().join(' + ');

const ueberlappt = (a, b) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
/** Bildschirm, auf dem der größte Teil des Fensters liegt */
function schirmVon(r, schirme) {
  return schirme.reduce((best, d) => (ueberlappt(r, d.bounds) > ueberlappt(r, best.bounds) ? d : best), schirme[0]);
}
/** Die Titelleiste muss mit der Maus erreichbar sein. */
const erreichbar = (r, schirme) => schirme.some(({ workArea: f }) => r.x < f.x + f.width - 100 && r.x + r.width > f.x + 100 && r.y >= f.y - 5 && r.y < f.y + f.height - 60);

function gueltig(l) {
  return !!l && typeof l === 'object' && typeof l.schirm === 'string' && [l.dx, l.dy, l.width, l.height].every(zahl) && l.width > 0 && l.height > 0;
}
/** Gespeicherten Stand lesen; Unbrauchbares fällt weg. Bis Fassung 1.2.0 lag hier nur die Lage des einen Fensters. */
function lies(roh, schirme) {
  const leer = { anordnungen: {}, offen: [] };
  if (!roh || typeof roh !== 'object') return leer;
  if ([roh.x, roh.y, roh.width, roh.height].every(zahl)) return merke(leer, '', schirme, { x: roh.x, y: roh.y, width: roh.width, height: roh.height }, { voll: roh.voll === true }, 0);
  const anordnungen = {};
  for (const [k, desks] of Object.entries(roh.anordnungen ?? {})) {
    const gut = Object.entries(desks ?? {}).filter(([, l]) => gueltig(l));
    if (gut.length) anordnungen[k] = Object.fromEntries(gut);
  }
  return { anordnungen, offen: Array.isArray(roh.offen) ? [...new Set(roh.offen.filter((d) => typeof d === 'string' && /^[\w-]{1,40}$/.test(d)))] : [] };
}

/** Lage eines Desks für die jetzige Anordnung merken */
function merke(stand, desk, schirme, r, { voll = false, vollbild = false } = {}, zeit = Date.now()) {
  const s = schirmVon(r, schirme);
  const k = anordnung(schirme);
  const lage = { schirm: namen(schirme).get(s.id), dx: r.x - s.workArea.x, dy: r.y - s.workArea.y, width: r.width, height: r.height, voll, vollbild, zeit };
  const alle = { ...stand.anordnungen, [k]: { ...stand.anordnungen[k], [desk]: lage } };
  const juengste = (d) => Math.max(...Object.values(d).map((l) => l.zeit ?? 0));
  const behalten = Object.entries(alle).sort(([a, x], [b, y]) => (b === k) - (a === k) || juengste(y) - juengste(x)).slice(0, ANORDNUNGEN);
  return { ...stand, anordnungen: Object.fromEntries(behalten) };
}

/**
 * Wohin gehört dieser Desk? Zuerst zählt die Lage aus genau dieser Anordnung, sonst die aus der ähnlichsten, in der sein
 * Bildschirm noch da ist. null = nichts gemerkt oder der Bildschirm fehlt.
 */
function suche(stand, desk, schirme) {
  const jetzt = namen(schirme);
  const da = new Set(jetzt.values());
  const k = anordnung(schirme);
  const gemeinsam = (a) => a.split(' + ').filter((n) => da.has(n)).length;
  const treffer = Object.entries(stand.anordnungen)
    .filter(([, desks]) => desks[desk] && da.has(desks[desk].schirm))
    .sort(([a, x], [b, y]) => (b === k) - (a === k) || gemeinsam(b) - gemeinsam(a) || (y[desk].zeit ?? 0) - (x[desk].zeit ?? 0))[0];
  if (!treffer) return null;
  const l = treffer[1][desk];
  const f = schirme.find((d) => jetzt.get(d.id) === l.schirm).workArea;
  const frei = { x: f.x + l.dx, y: f.y + l.dy, width: l.width, height: l.height };
  // In derselben Anordnung darf ein Fenster auch über zwei Bildschirme reichen.
  if (treffer[0] === k && erreichbar(frei, schirme)) return { ...frei, voll: !!l.voll, vollbild: !!l.vollbild };
  const width = Math.min(l.width, f.width);
  const height = Math.min(l.height, f.height);
  const klemme = (v, min, max) => Math.max(min, Math.min(v, max));
  return { x: klemme(frei.x, f.x, f.x + f.width - width), y: klemme(frei.y, f.y, f.y + f.height - height), width, height, voll: !!l.voll, vollbild: !!l.vollbild };
}

/** Platz für einen Desk ohne gemerkte Lage: der größte Bildschirm ohne Desk, sonst etwas kleiner auf demselben. */
function platz(schirme, fenster, von) {
  const belegt = new Set(fenster.map((r) => schirmVon(r, schirme).id));
  const flaeche = (d) => d.workArea.width * d.workArea.height;
  const frei = schirme.filter((d) => !belegt.has(d.id)).sort((a, b) => flaeche(b) - flaeche(a))[0];
  const f = (frei ?? (von ? schirmVon(von, schirme) : schirme[0])).workArea;
  const width = Math.round(f.width * 0.8);
  const height = Math.round(f.height * 0.8);
  return { x: Math.round(f.x + (f.width - width) / 2), y: Math.round(f.y + (f.height - height) / 2), width, height, voll: !!frei, vollbild: false };
}
module.exports = { anordnung, lies, merke, namen, platz, suche };
