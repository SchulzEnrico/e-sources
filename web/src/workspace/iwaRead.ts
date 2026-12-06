/**
 * V315 (Übergabe V314 (c), Prüfpunkt 10 „Pages, Numbers … ohne Einschränkung“): Volltext aus Pages, Numbers und
 * Keynote für die Suche. Seit iWork 2013 liegt der Inhalt als `Index/*.iwa` im ZIP: jede Datei ist eine Folge von
 * Stücken (1 Byte Art, 3 Byte Länge, Snappy-Daten ohne Prüfsumme); entpackt ist sie eine Folge von Archiven
 * (Länge + `ArchiveInfo` mit Art und Länge je Nachricht, dann die Nachrichten als Protobuf).
 * Text steht in `TSWP.StorageArchive` (Arten 2001–2099, Feld 3 = Textstücke; Pages-Fließtext, Textfelder, Folien,
 * Notizen, Formen) und in den Text-Listen der Tabellen `TST.TableDataList` (Art 6005/6201, Listenart 1 = Text,
 * je Eintrag Feld 3). Kein vollständiger Leser – nur so viel, dass die Suche den Inhalt findet.
 * Rein und mit Test (`v315.test.ts`).
 */
import { iwork09Text } from './iwork09';
import { readZip, unzipEntry, type ZipEntry } from './zipRead';

/** Snappy ohne Rahmen (wie in `.iwa`): Länge als Varint, dann Literale und Kopien. */
export function unsnappy(b: Uint8Array): Uint8Array {
  let i = 0;
  let n = 0;
  for (let s = 0; ; s += 7) {
    const c = b[i++];
    if (c === undefined) throw new Error('snappy: kurz');
    n += (c & 0x7f) * 2 ** s;
    if (c < 0x80) break;
  }
  const out = new Uint8Array(n);
  let o = 0;
  while (i < b.length) {
    const t = b[i++];
    const k = t & 3;
    if (k === 0) {
      let len = t >> 2;
      if (len >= 60) {
        const nb = len - 59;
        len = 0;
        for (let j = 0; j < nb; j++) len += b[i + j] * 2 ** (8 * j);
        i += nb;
      }
      len += 1;
      if (o + len > n || i + len > b.length) throw new Error('snappy: Literal');
      out.set(b.subarray(i, i + len), o);
      o += len;
      i += len;
      continue;
    }
    let len: number;
    let off: number;
    if (k === 1) {
      len = ((t >> 2) & 7) + 4;
      off = ((t >> 5) << 8) | b[i++];
    } else if (k === 2) {
      len = (t >> 2) + 1;
      off = b[i] | (b[i + 1] << 8);
      i += 2;
    } else {
      len = (t >> 2) + 1;
      off = (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + b[i + 3] * 2 ** 24;
      i += 4;
    }
    if (!off || off > o || o + len > n) throw new Error('snappy: Kopie');
    for (let j = 0; j < len; j++, o++) out[o] = out[o - off];
  }
  return o === n ? out : out.subarray(0, o);
}

/** Eine `.iwa`-Datei entpacken (Stücke aneinander). */
export function unIwa(b: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [];
  let i = 0;
  let total = 0;
  while (i + 4 <= b.length) {
    const len = b[i + 1] | (b[i + 2] << 8) | (b[i + 3] << 16);
    const p = unsnappy(b.subarray(i + 4, i + 4 + len));
    parts.push(p);
    total += p.length;
    i += 4 + len;
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) (out.set(p, o), (o += p.length));
  return out;
}

type Field = { f: number; w: number; v: number; b?: Uint8Array };

function varint(b: Uint8Array, at: number): [number, number] {
  let n = 0;
  for (let s = 0; ; s += 7) {
    const c = b[at++];
    if (c === undefined) throw new Error('pb: kurz');
    if (s < 53) n += (c & 0x7f) * 2 ** s;
    if (c < 0x80) return [n, at];
  }
}

/** Felder einer Protobuf-Nachricht (flach). */
export function pbFields(b: Uint8Array): Field[] {
  const out: Field[] = [];
  let i = 0;
  while (i < b.length) {
    const [key, j] = varint(b, i);
    i = j;
    const f = Math.floor(key / 8);
    const w = key & 7;
    if (w === 0) {
      const [v, k] = varint(b, i);
      out.push({ f, w, v });
      i = k;
    } else if (w === 2) {
      const [len, k] = varint(b, i);
      if (k + len > b.length) throw new Error('pb: Länge');
      out.push({ f, w, v: len, b: b.subarray(k, k + len) });
      i = k + len;
    } else if (w === 1) i += 8;
    else if (w === 5) i += 4;
    else throw new Error('pb: Art');
  }
  return out;
}

/** Nachrichten (Art, Inhalt) einer entpackten `.iwa`. */
export function* iwaMessages(d: Uint8Array): Generator<{ type: number; body: Uint8Array }> {
  let i = 0;
  while (i < d.length) {
    const [len, j] = varint(d, i);
    const info = pbFields(d.subarray(j, j + len));
    i = j + len;
    for (const x of info) {
      if (x.f !== 2 || !x.b) continue;
      const mi = pbFields(x.b);
      const type = mi.find((y) => y.f === 1 && y.w === 0)?.v ?? 0;
      const ln = mi.find((y) => y.f === 3 && y.w === 0)?.v ?? 0;
      yield { type, body: d.subarray(i, i + ln) };
      i += ln;
    }
  }
}

// als Text gebaut: ein Übersetzer schreibt die Zeichen sonst roh in den Ausdruck
const OBJ = new RegExp('\\ufffc', 'g');
const SEP = new RegExp('[\\u2028\\u2029]', 'g');
const utf8 = new TextDecoder('utf-8', { fatal: true });
/** Lesbarer Text oder `undefined` (kein UTF-8, Steuerzeichen außer Zeilenumbruch/Tab). Objekt-Platzhalter fallen weg. */
function asText(b: Uint8Array): string | undefined {
  let s: string;
  try {
    s = utf8.decode(b);
  } catch {
    return undefined;
  }
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)) return undefined;
  s = s.replace(OBJ, '').replace(SEP, '\n').trim();
  return s || undefined;
}

/** Textstücke einer entpackten `.iwa` in der Reihenfolge der Datei. */
export function iwaTexts(d: Uint8Array): string[] {
  const out: string[] = [];
  for (const m of iwaMessages(d)) {
    try {
      if (m.type >= 2001 && m.type <= 2099) {
        for (const x of pbFields(m.body)) if (x.f === 3 && x.b) {
          const t = asText(x.b);
          if (t) out.push(t);
        }
      } else if (m.type === 6005 || m.type === 6201) {
        const fs = pbFields(m.body);
        if (fs.find((x) => x.f === 1 && x.w === 0)?.v !== 1) continue; // nur Text-Listen
        for (const e of fs) if (e.f === 3 && e.b) for (const y of pbFields(e.b)) if (y.f === 3 && y.b) {
          const t = asText(y.b);
          if (t) out.push(t);
        }
      }
    } catch {
      /* eine kaputte Nachricht überspringen */
    }
  }
  return out;
}

/** Reihenfolge: Hauptdokument zuerst, dann Folien/Tabellen nach Name. */
const rank = (n: string) => (/\/Document\.iwa$/.test(n) ? 0 : 1);

/** Volltext einer Pages-, Numbers- oder Keynote-Datei (ZIP); ohne `.iwa` liest seit V318 `iwork09Text` das XML von iWork ’09, sonst `undefined`. */
export async function iworkText(z: Map<string, ZipEntry>, max = Infinity): Promise<string | undefined> {
  // frühe iWork-2013-Dateien: der Inhalt liegt in einem inneren `Index.zip`
  const inner = z.get('Index.zip');
  if (inner) {
    try {
      z = readZip(await unzipEntry(inner));
    } catch {
      /* dann wie gehabt */
    }
  }
  const names = [...z.keys()].filter((n) => n.endsWith('.iwa')).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  if (!names.length) return await iwork09Text(z, max);
  const seen = new Set<string>();
  const parts: string[] = [];
  let size = 0;
  for (const n of names) {
    try {
      for (const t of iwaTexts(unIwa(await unzipEntry(z.get(n)!)))) {
        if (seen.has(t)) continue; // Vorlagen wiederholen Texte (Stile, Musterfolien)
        seen.add(t);
        parts.push(t);
        size += t.length + 1;
        if (size >= max) return parts.join('\n');
      }
    } catch {
      /* unlesbare Datei überspringen */
    }
  }
  return parts.join('\n');
}
