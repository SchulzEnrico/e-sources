import { describe, expect, it } from 'vitest';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';
import * as IW from './iwaRead';
import { textFrom } from './docText';
import { writeZip, zipEntryOf } from './zipRead';

const enc = new TextEncoder();
const vint = (n: number): number[] => {
  const o: number[] = [];
  while (n >= 0x80) (o.push((n & 0x7f) | 0x80), (n = Math.floor(n / 128)));
  o.push(n);
  return o;
};
const cat = (...xs: (number[] | Uint8Array)[]) => Uint8Array.from(xs.flatMap((x) => [...x]));
const fv = (f: number, v: number) => cat(vint(f * 8), vint(v));
const fb = (f: number, b: Uint8Array | string) => {
  const u = typeof b === 'string' ? enc.encode(b) : b;
  return cat(vint(f * 8 + 2), vint(u.length), u);
};
/** wie `v315.test.ts`: Nachrichten → `.iwa` (Snappy nur mit Literalen). */
function iwa(msgs: { type: number; body: Uint8Array }[]): Uint8Array {
  const info = cat(fv(1, 1), ...msgs.map((m) => fb(2, cat(fv(1, m.type), fv(3, m.body.length)))));
  const raw = cat(vint(info.length), info, ...msgs.map((m) => m.body));
  const lits: number[] = [];
  for (let i = 0; i < raw.length; i += 60) {
    const part = raw.subarray(i, i + 60);
    lits.push((part.length - 1) << 2, ...part);
  }
  const sn = cat(vint(raw.length), lits);
  return cat([0, sn.length & 0xff, (sn.length >> 8) & 0xff, sn.length >> 16], sn);
}

/** decimal128 (BID) aus Mantisse und Exponent. */
function d128(mant: bigint, exp: number, neg = false): Uint8Array {
  const b = new Uint8Array(16);
  let m = mant;
  for (let i = 0; i < 14; i++) (b[i] = Number(m & 255n), (m >>= 8n));
  const e = exp + 0x1820;
  b[14] = ((e & 0x7f) << 1) | Number(m & 1n);
  b[15] = ((e >> 7) & 0x7f) | (neg ? 0x80 : 0);
  return b;
}
const f64 = (n: number) => {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setFloat64(0, n, true);
  return b;
};
/** Zelle Fassung 5: Art, Kennzeichen, Werte (am Ende auf 4 Byte aufgefüllt). */
function cell(type: number, flags: number, ...vals: Uint8Array[]): Uint8Array {
  const h = new Uint8Array(12);
  h[0] = 5;
  h[1] = type;
  new DataView(h.buffer).setUint32(8, flags, true);
  const c = cat(h, ...vals);
  return cat(c, new Array((4 - (c.length % 4)) % 4).fill(0));
}
/** Zeile eines Tiles: Zellspeicher (Feld 6) und Versätze (Feld 7, 16 Bit, 0xFFFF = leer). */
function row(cells: (Uint8Array | null)[], wide = false): Uint8Array {
  let buf = new Uint8Array(0);
  const offs: number[] = [];
  for (const c of cells) {
    if (!c) {
      offs.push(0xff, 0xff);
      continue;
    }
    const o = wide ? buf.length / 4 : buf.length;
    offs.push(o & 0xff, o >> 8);
    buf = cat(buf, c);
  }
  return cat(fv(1, 0), fv(2, cells.length), fb(6, buf), fb(7, Uint8Array.from(offs)), ...(wide ? [fv(8, 1)] : []));
}
const tile = (...rows: Uint8Array[]) => ({ type: 6002, body: cat(fv(1, 3), fv(2, rows.length), ...rows.map((r) => fb(5, r))) });
const strings = (...texts: string[]) => ({ type: 6005, body: cat(fv(1, 1), fv(2, texts.length), ...texts.map((t, i) => fb(3, cat(fv(1, i + 1), fv(2, 1), fb(3, t))))) });

/** V319 (Übergabe V318 „Offen d“): Zahlen aus Numbers ab 2013 – Zellspeicher `TST.Tile`. */
describe('V319 Zahlen aus Numbers-Tabellen (`TST.Tile`)', () => {
  it('decimal128 genau und mit deutschem Komma', () => {
    expect(IW.decimal128Text(d128(125n, -1))).toBe('12,5');
    expect(IW.decimal128Text(d128(1250n, 0))).toBe('1250');
    expect(IW.decimal128Text(d128(5n, -3, true))).toBe('-0,005');
    expect(IW.decimal128Text(d128(1200n, -2))).toBe('12');
    expect(IW.decimal128Text(d128(3n, 2))).toBe('300');
    expect(IW.decimal128Text(d128(0n, 0, true))).toBe('0');
  });
  it('Zahl, Währung, Kommazahl, Datum; leere Zellen, Wahr/Falsch und ältere Zeilen fallen weg', () => {
    const r1 = row([cell(2, 1, d128(125n, -1)), null, cell(10, 1 | 0x20, d128(1250n, 0), Uint8Array.of(7, 0, 0, 0)), cell(6, 2, f64(1))]);
    const r2 = row([cell(2, 2, f64(0.1 + 0.2)), cell(5, 4, f64(Date.UTC(2026, 11, 6) / 1000 - Date.UTC(2001, 0, 1) / 1000))], true);
    const alt = cat(fv(1, 2), fv(2, 1), fb(3, cell(2, 1, d128(99n, 0))), fb(4, Uint8Array.of(0, 0)));
    expect(IW.tileValues(tile(r1, r2, alt).body)).toEqual(['12,5', '1250', '0,3', '06.12.2026']);
  });
  it('Werte nach Kennzeichen-Folge: Dezimalzahl vor Kommazahl; abgeschnittene Zelle bricht nichts ab', () => {
    expect(IW.cellValue(cell(2, 3, d128(7n, 0), f64(8)), 0)).toBe('7');
    expect(IW.cellValue(cell(2, 2, f64(8)), 0)).toBe('8');
    expect(IW.cellValue(cell(2, 1).subarray(0, 12), 0)).toBeUndefined();
    expect(IW.cellValue(Uint8Array.of(4, 2, 0, 0), 0)).toBeUndefined();
  });
  it('ganze Datei: Text-Zellen und Zahlen kommen in die Suche (`textFrom`)', async () => {
    const zip = writeZip([
      await zipEntryOf('Index/Document.iwa', iwa([strings('Kriterium')]), false),
      await zipEntryOf('Index/Tables/Tile-1.iwa', iwa([tile(row([cell(2, 1, d128(125n, -1)), cell(2, 1, d128(125n, -1))]))]), false),
    ]);
    expect(await textFrom('iwork', zip)).toBe('Kriterium\n12,5');
  });
});

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V319 (Übergabe V318 „Offen e“): Dialoge der alten Systeme gemessen – Kontrast gut, aber Schrift unter 12 px. */
describe('V319 Schrift nie unter 12 px in Menü, Kalender, Cockpit', () => {
  it('Menü-Hinweise, Kalenderwochen und Kachel-Namen mindestens 12 px', async () => {
    const css = await src('App.css');
    expect(css).toContain('.menu__hint { font-size: max(12px, 0.9em); }');
    expect(css.lastIndexOf('.menu__hint { font-size: max(12px, 0.9em); }')).toBeGreaterThan(css.lastIndexOf('.menu__hint { color: var(--muted); font-size: 0.9em; }'));
    expect(css).toContain('.clk-grid__kw { width: 30px; font-size: 12px !important;');
    expect(css).not.toMatch(/\.radar__front \{\s*color: var\(--name-accent\);\s*font-size: 11px/);
  });
});

describe('V319 Prüfliste und Version', () => {
  it('neue Punkte 190–191 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(189, 191).map((p) => p.nr)).toEqual([190, 191]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(191);
    expect(Pl.PRUEFLISTE[189].titel).toBe('Suche nach Zahlen in Numbers-Tabellen');
  });
  it('APP_VERSION ≥ V319', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(319));
});
