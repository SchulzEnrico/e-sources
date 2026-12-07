/**
 * V318 (Übergabe V317 „Offen d“): Volltext aus iWork ’09 – Pages, Numbers und Keynote bis 2012. Diese Fassungen legen
 * den Inhalt nicht als `Index/*.iwa` ab, sondern als XML: `index.xml(.gz)` (Pages, Numbers) bzw. `index.apxl(.gz)`
 * (Keynote), meist mit gzip gepackt. Gelesen wird in Dokument-Reihenfolge:
 *  - Absätze `<sf:p>` (Fließtext, Textfelder, Folien, lange Zelltexte); Tab, Zeilen- und Seitenumbruch bleiben Trenner,
 *  - Text-Zellen `<sf:ct sfa:s="…">` (Numbers, Tabellen in Pages/Keynote),
 *  - Zahlen `<sf:n sf:v="…">` und Formel-Ergebnisse `<sf:rn sf:v="…">` – mit deutschem Komma („12,5“), damit die Suche
 *    sie so findet, wie man sie liest.
 * Stilvorlagen (`sf:stylesheet`) und Musterfolien/Themen (`key:master-slides`, `key:theme`) fallen weg – dort stehen nur
 * Platzhalter („Doppelklicken zum Bearbeiten“). Wiederholungen nur einmal. Rein bis auf das Entpacken (mit Test).
 */
import { unzipEntry, type ZipEntry } from './zipRead';

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** XML-Zeichen („&amp;“, „&#228;“, „&#xE4;“) zurück in Text; Unbekanntes bleibt stehen. */
export function xmlUnescape(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== '#') return ENT[e] ?? m;
    const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    try {
      return String.fromCodePoint(n);
    } catch {
      return m;
    }
  });
}

/** Bereiche ohne Inhalt des Anwenders (Stilvorlagen, Musterfolien, Themen). */
const SKIP = /<(sf:stylesheet|key:master-slides|key:theme)\b[\s\S]*?<\/\1>/g;
/** Ein Treffer: Absatz, Text-Zelle oder Zahl – in der Reihenfolge der Datei. */
const HIT = /<sf:p\b[^>]*?(?:\/>|>([\s\S]*?)<\/sf:p>)|<sf:ct\b[^>]*?\bsfa:s="([^"]*)"|<sf:r?n\b[^>]*?\bsf:v="([^"]*)"/g;

const paraText = (inner: string): string =>
  xmlUnescape(
    inner
      .replace(/<sf:tab\b[^>]*\/>/g, '\t')
      .replace(/<sf:(?:br|lnbr|crbr|pgbr|sectbr|contbr)\b[^>]*\/>/g, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[\u{FFFC}\u{FFFD}]/gu, '')
    .trim();

/** Zahl wie gelesen: Punkt → Komma, ohne Exponent bei normalen Größen. */
const numText = (v: string): string => {
  const n = Number(v);
  const s = Number.isFinite(n) && Math.abs(n) < 1e15 ? String(n) : v;
  return s.replace('.', ',');
};

/** Textstücke aus dem XML eines iWork-’09-Dokuments, in Dokument-Reihenfolge, Wiederholungen nur einmal. */
export function iwork09Texts(xml: string): string[] {
  const body = xml.replace(SKIP, '');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of body.matchAll(HIT)) {
    const t = m[1] !== undefined ? paraText(m[1]) : m[2] !== undefined ? xmlUnescape(m[2]).trim() : m[3] !== undefined ? numText(m[3]) : '';
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

/** Name der Inhaltsdatei im Paket (auch in einem Unterordner „Name.pages/…“), sonst `undefined`. */
export function iwork09Entry(names: string[]): string | undefined {
  return names.filter((n) => /(^|\/)index\.(xml|apxl)(\.gz)?$/i.test(n)).sort((a, b) => a.length - b.length)[0];
}

async function gunzip(b: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Volltext einer iWork-’09-Datei (ZIP); ohne Inhaltsdatei oder ohne Text → `undefined`. */
export async function iwork09Text(z: Map<string, ZipEntry>, max = Infinity): Promise<string | undefined> {
  const name = iwork09Entry([...z.keys()]);
  if (!name) return undefined;
  let b = await unzipEntry(z.get(name)!);
  if (b[0] === 0x1f && b[1] === 0x8b) b = await gunzip(b); // gzip – an den Bytes erkannt, nicht am Namen
  const parts: string[] = [];
  let size = 0;
  for (const t of iwork09Texts(new TextDecoder().decode(b))) {
    parts.push(t);
    size += t.length + 1;
    if (size >= max) break;
  }
  return parts.length ? parts.join('\n') : undefined;
}
