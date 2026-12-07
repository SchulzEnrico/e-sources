/**
 * V315 (Übergabe V314 (c), Prüfpunkt 10 „Pages, Numbers … ohne Einschränkung“): Volltext aus Pages, Numbers und
 * Keynote für die Suche. Seit iWork 2013 liegt der Inhalt als `Index/*.iwa` im ZIP: jede Datei ist eine Folge von
 * Stücken (1 Byte Art, 3 Byte Länge, Snappy-Daten ohne Prüfsumme); entpackt ist sie eine Folge von Archiven
 * (Länge + `ArchiveInfo` mit Art und Länge je Nachricht, dann die Nachrichten als Protobuf).
 * Text steht in `TSWP.StorageArchive` (Arten 2001–2099, Feld 3 = Textstücke; Pages-Fließtext, Textfelder, Folien,
 * Notizen, Formen) und in den Text-Listen der Tabellen `TST.TableDataList` (Art 6005/6201, Listenart 1 = Text,
 * je Eintrag Feld 3). Seit V319 auch Zahlen, Währungen und Daten aus dem Zellspeicher der Tabellen (`TST.Tile`,
 * Art 6002, siehe `tileValues`). Kein vollständiger Leser – nur so viel, dass die Suche den Inhalt findet.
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

/** Dezimalzahl (IEEE 754 decimal128, BID wie Numbers sie schreibt) genau als Text mit deutschem Komma. */
export function decimal128Text(b: Uint8Array): string {
  const exp = (((b[15] & 0x7f) << 7) | (b[14] >> 1)) - 0x1820;
  let m = BigInt(b[14] & 1);
  for (let i = 13; i >= 0; i--) m = m * 256n + BigInt(b[i]);
  const neg = (b[15] & 0x80) !== 0 && m !== 0n;
  let s = m.toString();
  if (exp >= 0) s += '0'.repeat(Math.min(exp, 400));
  else {
    s = s.padStart(-exp + 1, '0');
    s = `${s.slice(0, s.length + exp)},${s.slice(s.length + exp)}`.replace(/0+$/, '').replace(/,$/, '');
  }
  return (neg ? '-' : '') + s;
}

/** Kommazahl (double) ohne Rundungsrest („0,30000000000000004“ → „0,3“), deutsches Komma. */
function doubleText(n: number): string | undefined {
  if (!Number.isFinite(n)) return undefined;
  const r = Number(n.toPrecision(15));
  return (Math.abs(r) < 1e15 ? String(r) : r.toExponential()).replace('.', ',');
}

/** Datum aus Sekunden seit 1.1.2001 (Numbers) als „TT.MM.JJJJ“. */
function dateText(sec: number): string | undefined {
  const d = new Date(Date.UTC(2001, 0, 1) + sec * 1000);
  if (!Number.isFinite(d.getTime())) return undefined;
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/**
 * V319 (Übergabe V318 „Offen d“): Werte einer Zelle im Zellspeicher ab Numbers 2013 (Fassung 5): Byte 0 Fassung,
 * Byte 1 Art (2 Zahl, 5 Datum, 10 Währung; Text steht in der Text-Liste), ab Byte 8 die Kennzeichen (32 Bit),
 * dann ab Byte 12 die Werte in fester Folge – 0x1 Dezimalzahl (16 Byte), 0x2 Kommazahl (8), 0x4 Datum (8).
 * Formel-Ergebnisse stehen genauso darin. Wahr/Falsch, Dauer und Fehler fallen weg (für die Suche ohne Nutzen).
 */
export function cellValue(b: Uint8Array, at: number): string | undefined {
  if (at + 12 > b.length || b[at] !== 5) return undefined;
  const type = b[at + 1];
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const flags = dv.getUint32(at + 8, true);
  let p = at + 12;
  let dec: Uint8Array | undefined;
  let dbl: number | undefined;
  let sec: number | undefined;
  if (flags & 1) {
    if (p + 16 > b.length) return undefined;
    dec = b.subarray(p, p + 16);
    p += 16;
  }
  if (flags & 2) {
    if (p + 8 > b.length) return undefined;
    dbl = dv.getFloat64(p, true);
    p += 8;
  }
  if (flags & 4) {
    if (p + 8 > b.length) return undefined;
    sec = dv.getFloat64(p, true);
  }
  if (type === 2 || type === 10) return dec ? decimal128Text(dec) : dbl !== undefined ? doubleText(dbl) : undefined;
  if (type === 5 && sec !== undefined) return dateText(sec);
  return undefined;
}

/** Zahlen, Währungen und Daten eines `TST.Tile` (Art 6002) Zeile für Zeile: Zeilen Feld 5, darin Zellspeicher Feld 6, Versätze Feld 7 (16 Bit, 0xFFFF = leer; Feld 8 = Versätze ×4). Ältere Zeilen ohne Feld 6 fallen weg. */
export function tileValues(body: Uint8Array): string[] {
  const out: string[] = [];
  for (const r of pbFields(body)) {
    if (r.f !== 5 || !r.b) continue;
    try {
      const fs = pbFields(r.b);
      const buf = fs.find((x) => x.f === 6 && x.b)?.b;
      const offs = fs.find((x) => x.f === 7 && x.b)?.b;
      if (!buf || !offs) continue;
      const wide = fs.find((x) => x.f === 8 && x.w === 0)?.v === 1;
      for (let i = 0; i + 1 < offs.length; i += 2) {
        const o = offs[i] | (offs[i + 1] << 8);
        if (o === 0xffff) continue;
        const v = cellValue(buf, wide ? o * 4 : o);
        if (v !== undefined) out.push(v);
      }
    } catch {
      /* kaputte Zeile überspringen */
    }
  }
  return out;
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
      } else if (m.type === 6002) {
        out.push(...tileValues(m.body));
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
