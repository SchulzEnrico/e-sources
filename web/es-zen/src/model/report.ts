/**
 * A355 (F-282, E3/W8): Berichte als PDF – für Arzt oder Therapeut und zum Ausdrucken. Nur Zahlen und Einträge, keine Bewertung.
 * Aufbau nach Enricos Regeln für Papier: hell, Zeilen abwechselnd grau und weiß, keine Schatten oder Verläufe.
 */
import { INKS, INK_W, STATUS, type Page, bookOf, filled, inOrder, inkSpan, isInk, shownFields, pagesOf } from './books';
import * as D from './data';
import { type DrawGlyph, type Font, H, Pdf, type Rgb, W, rgb } from './pdf';
import { AUDIT, ONLY, askedIn, resultOf, sumOf } from './screen';
import { groupColor } from './meds';
import { NOTHING, dayListOn, tonesOf, type CatId, type Chart, type Col, cutText, dotSums, perCol, tickAt, unitOfCols, viewCols, type DotRow, type Section, answers, dayFacts, sections, spanText, usedText } from './stats';
import { de } from './units';
import { AIMS, ENERGY_ON, aimOf, inHalt } from './energy';

export const L = 51, R = W - 51, TOP = 64, END = H - 62;
export const INK: Rgb = [0.1, 0.1, 0.12], SOFT: Rgb = [0.35, 0.36, 0.4], LINE: Rgb = [0.78, 0.79, 0.82], GREY: Rgb = [0.945, 0.948, 0.956];
const dayLong = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
export interface Kit { fonts: [Font, Font]; draw?: DrawGlyph; now?: Date }
export interface Out { name: string; bytes: Uint8Array<ArrayBuffer> }
/** Farbe der Grafiken: Akzent des Profils, für Papier notfalls abgedunkelt */
export function paperAccent(hex: string): Rgb { let c = rgb(hex); const lum = (x: Rgb) => { const f = x.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * f[0]! + 0.7152 * f[1]! + 0.0722 * f[2]!; }; while (1.05 / (lum(c) + 0.05) < 3.2) c = c.map((v) => v * 0.94) as Rgb; return c; }

export class Doc {
  pdf: Pdf; y = TOP;
  constructor(kit: Kit, readonly accent: Rgb) { this.pdf = new Pdf(kit.fonts, kit.draw); this.pdf.addPage(); }
  page() { this.pdf.addPage(); this.y = TOP; }
  need(h: number) { if (this.y + h > END) this.page(); }
  gap(h: number) { this.y += h; }
  title(t: string, sub: string) {
    for (const l of this.pdf.wrap(t, 22, R - L, true)) { this.pdf.text(L, this.y + 18, l, 22, { bold: true }); this.y += 28; }
    if (sub) this.para(sub, 11, SOFT);
    this.pdf.rect(L, this.y + 4, R - L, 1.5, this.accent); this.y += 18;
  }
  head(t: string, keep = 60) { this.need(keep); this.y += 14; for (const l of this.pdf.wrap(t, 15, R - L, true)) { this.pdf.text(L, this.y + 12, l, 15, { bold: true }); this.y += 20; } this.y += 2; }
  sub(t: string, keep = 40) { this.need(keep); this.y += 6; for (const l of this.pdf.wrap(t, 11, R - L, true)) { this.need(16); this.pdf.text(L, this.y + 10, l, 11, { bold: true }); this.y += 15.5; } }
  para(t: string, size = 11, color = INK, x = L, max = R - L) { for (const l of this.pdf.wrap(t, size, max)) { this.need(size * 1.45); this.pdf.text(x, this.y + size * 0.95, l, size, { color }); this.y += size * 1.45; } }
  /** A442 (Enrico 21.12. 12:15 „Mach vorne immer nur einen farbigen Balken davor“): Farbe der Art, mit feiner grauer Kante – Gelb und Hellgrau wären auf Papier sonst kaum zu sehen */
  bar(x: number, y: number, h: number, tone: string) { this.pdf.rect(x, y, 4.6, h, [0.5, 0.51, 0.55]); this.pdf.rect(x + 0.4, y + 0.4, 3.8, h - 0.8, rgb(groupColor(tone))); }
  /** Legende zu den Balken, wie „Farbe = Art“ unter den Kacheln */
  legend(l: { id: string; name: string }[]) {
    if (!l.length) return; const size = 9.5, lh = 15; this.y += 5; this.need(lh); let x = L; const say = (t: string) => { this.pdf.text(x, this.y + 10.5, t, size, { color: SOFT }); x += this.pdf.width(t, size); };
    say('Farbe = Art:'); x += 10;
    for (const g of l) { const w = 9 + this.pdf.width(g.name, size); if (x + w > R) { this.y += lh; this.need(lh); x = L; } this.bar(x, this.y + 2, 10, g.id); x += 9; say(g.name); x += 14; }
    this.y += lh + 2;
  }
  /** Zeilen mit Tag links; lange Tage laufen über den Seitenrand weiter, der Tag steht dann noch einmal da */
  rows(rows: { day: string; lines: string[]; tones?: string[] }[]) {
    const x2 = L + 96, size = 10.5, lh = 15;
    rows.forEach((r, i) => {
      const dent = r.tones ? 10 : 0; const from: number[] = []; const lines = r.lines.flatMap((t, k) => { const w = this.pdf.wrap(t, size, R - x2 - 6 - dent); from.push(...w.map(() => k)); return w; });
      let at = 0;
      while (at < lines.length) {
        if (this.y + lh + 8 > END) this.page();
        const n = Math.min(lines.length - at, Math.max(1, Math.floor((END - this.y - 8) / lh)));
        const h = n * lh + 7;
        if (i % 2 === 0) this.pdf.rect(L, this.y, R - L, h, GREY);
        this.pdf.text(L + 6, this.y + 14.5, dayLong(r.day).replace(/(\d{2}\.\d{2}\.)\d{4}/, '$1'), size, { bold: true });
        for (let k = 0; k < n; k++) this.pdf.text(x2 + dent, this.y + 14.5 + k * lh, lines[at + k]!, size);
        if (r.tones) for (let k = 0; k < n;) { let e = k + 1; while (e < n && from[at + e] === from[at + k]) e++; this.bar(x2, this.y + 5 + k * lh, (e - k) * lh - 3, r.tones[from[at + k]!]!); k = e; }
        this.y += h; at += n;
      }
    });
  }
  /** Zwei Spalten: links fett der Name, rechts der Rest (A437, Medikation) */
  pairs(list: [string, string][], tones?: string[]) {
    const size = 10.5, lh = 15, x2 = L + 176, x1 = L + (tones ? 12 : 6); this.y += 5;
    list.forEach(([a, b], i) => {
      const l = this.pdf.wrap(a, size, x2 - x1 - 12, true); const r = this.pdf.wrap(b, size, R - x2 - 6); const n = Math.max(l.length, r.length); const h = n * lh + 7; this.need(h);
      if (i % 2 === 0) this.pdf.rect(L, this.y, R - L, h, GREY);
      l.forEach((t, k) => this.pdf.text(x1, this.y + 14.5 + k * lh, t, size, { bold: true })); if (tones) this.bar(L + 2, this.y + 3, h - 6, tones[i]!); r.forEach((t, k) => this.pdf.text(x2, this.y + 14.5 + k * lh, t, size));
      this.y += h;
    });
  }
  /** Zeilen eines einzelnen Tags – ohne das Datum jedes Mal davor */
  lines(list: string[], tones?: string[]) {
    const size = 10.5, lh = 15;
    list.forEach((t, i) => {
      const x1 = L + (tones ? 12 : 6); const l = this.pdf.wrap(t, size, R - x1 - 6); const h = l.length * lh + 7;
      if (h < END - TOP) this.need(h);
      if (i % 2 === 0 && h < END - TOP) this.pdf.rect(L, this.y, R - L, h, GREY);
      if (tones && h < END - TOP) this.bar(L + 2, this.y + 3, h - 6, tones[i]!);
      for (const x of l) { this.need(lh); this.pdf.text(x1, this.y + 14.5, x, size); this.y += lh; }
      this.y += 7;
    });
  }
  ticks(cols: Col[], x0: number, w: number, y: number) {
    const n = cols.length, cw = w / n;
    for (const i of tickAt(n, n <= 13 ? n : 8)) this.pdf.text(x0 + cw * (i + 0.5), y, cols[i]!.tick, 9, { color: SOFT, align: 'center' });
  }
  /** A445: Spalten wie am Bildschirm (`viewCols`) – ohne leere Zeit davor und danach, bei langen Zeiträumen je Woche oder Monat */
  chart(raw: Chart, days: string[]) {
    const cols = viewCols(days, [raw.values]), c = { ...raw, values: perCol(cols, raw.values) }, unit = unitOfCols(cols); const more = [unit !== 'Tag' && `Tagesschnitt je ${unit}`, cutText(cols, days)].filter(Boolean).join(' · ');
    const h = 92, x0 = L + 62, w = R - x0;
    this.need(h + 48);
    this.pdf.text(L, this.y + 11, c.name, 11, { bold: true }); if (more) { this.pdf.text(L, this.y + 24, more, 9, { color: SOFT }); this.y += 12; } this.y += 22;
    const { lo, hi, marks } = scale(c); const Y = (v: number) => this.y + h - ((v - lo) / (hi - lo)) * h;
    for (const m of marks) { this.pdf.path([x0, Y(m), R, Y(m)], 0.5, LINE); this.pdf.text(x0 - 6, Y(m) + 3, (c.axis ?? c.show)(m), 9, { color: SOFT, align: 'right' }); }
    const cw = w / cols.length;
    if (c.kind === 'bar') c.values.forEach((v, i) => { if (v !== null && v > 0) { const bw = Math.min(22, cw * 0.72); this.pdf.rect(x0 + cw * (i + 0.5) - bw / 2, Y(v), bw, this.y + h - Y(v), this.accent); } });
    else { const pts = c.values.flatMap((v, i) => (v === null ? [] : [x0 + cw * (i + 0.5), Y(v)])); this.pdf.path(pts, 1.6, this.accent); for (let i = 0; i < pts.length; i += 2) this.pdf.circle(pts[i]!, pts[i + 1]!, 2.6, this.accent); }
    this.ticks(cols, x0, w, this.y + h + 13); this.y += h + 22;
  }
  dots(raw: DotRow[], days: string[]) {
    const cols = viewCols(days, raw.map((r) => r.values)), rows = raw.map((r) => ({ ...r, values: perCol(cols, r.values, true) })), unit = unitOfCols(cols);
    const x0 = L + 112, w = R - x0, cw = w / cols.length, rh = 19; const cut = cutText(cols, days); const sums = unit === 'Tag' ? null : dotSums(cols, raw); const most = Math.max(1, ...(sums ?? []).flatMap((x) => x.days));
    this.need(60); this.para(`${sums ? `Größe des Punkts: an wie vielen Tagen im ${unit === 'Monat' ? 'Monat' : 'Zeitraum einer Woche'} (höchstens ${most})` : 'Größe des Punkts: etwas · deutlich · stark'}${cut ? `. ${cut}` : ''}`, 9.5, SOFT); this.y += 4;
    rows.forEach((r, i) => {
      if (this.y + rh + 16 > END) { this.ticks(cols, x0, w, this.y + 11); this.page(); }
      if (i % 2 === 0) this.pdf.rect(L, this.y, R - L, rh, GREY);
      const name = this.pdf.wrap(r.name, 10.5, x0 - L - 10); this.pdf.text(L + 6, this.y + 13, name.length > 1 ? `${name[0]}…` : name[0]!, 10.5);
      r.values.forEach((v, k) => { if (v) this.pdf.circle(x0 + cw * (k + 0.5), this.y + rh / 2, Math.min(cw / 2, sums ? 1.6 + Math.sqrt(sums[i]!.days[k]! / most) * 5 : [2.2, 4, 6][v - 1] ?? 4), this.accent); });
      this.y += rh;
    });
    this.ticks(cols, x0, w, this.y + 11); this.y += 20;
  }
  async out(name: string, title: string, foot: string): Promise<Out> {
    const n = this.pdf.pages.length;
    for (let i = 0; i < n; i++) { this.pdf.text(L, H - 34, foot, 9, { color: SOFT, page: i }); this.pdf.text(R, H - 34, `Seite ${i + 1} von ${n}`, 9, { color: SOFT, align: 'right', page: i }); }
    return { name, bytes: await this.pdf.bytes(title) };
  }
}
/** Achse mit 2 bis 4 runden Marken. Balken beginnen immer bei 0, der Gewichtsverlauf in der Nähe der Werte. */
/**
 * A423 (beim Prüfen: WHO-5-Kurve ging bis 30 statt 25): feste Achse genau von `lo` bis `hi`, Teilstriche so, dass sie den Höchstwert treffen
 * (0–25 in 5ern, 0–27 in 9ern, 0–21 in 7ern, 0–6 in 2ern) – 4 bis 7 Striche, sonst nur Anfang und Ende.
 */
export function fixedScale(lo: number, hi: number): { lo: number; hi: number; marks: number[] } {
  const span = hi - lo; const ok = (n: number) => n >= 3 && n <= 6;
  const step = [1, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 20, 25, 50, 100].find((k) => Number.isInteger(+(span / k).toFixed(6)) && ok(span / k));
  return { lo, hi, marks: step ? Array.from({ length: Math.round(span / step) + 1 }, (_, i) => +(lo + i * step).toFixed(4)) : [lo, hi] };
}
export function scale(c: Pick<Chart, 'kind' | 'values'>): { lo: number; hi: number; marks: number[] } {
  const v = c.values.filter((x): x is number => x !== null);
  let max = Math.max(...v), min = c.kind === 'bar' ? 0 : Math.min(...v);
  if (c.kind === 'line' && max - min < 2) { const m = (max + min) / 2; max = m + 1; min = m - 1; }
  if (max <= min) max = min + 1;
  const raw = (max - min) / 3, p = 10 ** Math.floor(Math.log10(raw)); let step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw)!;
  if (c.kind === 'bar' && v.every(Number.isInteger) && step < 1) step = 1;
  const lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
  return { lo, hi, marks: Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => +(lo + i * step).toFixed(4)) };
}

export const safe = (s: string) => s.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'ES-zen';
export const stampOf = (d: Date) => `${D.dayKey(d).split('-').reverse().join('.')}, ${D.clock(d)} Uhr`;
const GAP = /^(Medikamente ohne Eintrag|Ohne Eintrag):/;
const sectionOut = (doc: Doc, x: Section, days: string[]) => {
  if (x.empty) { doc.head(x.name, 60); for (const f of x.facts) doc.para(f, 10.5, SOFT); doc.gap(4); return; } // A372: gewählt, nichts eingetragen
  // A373: Ein Bereich, der auf eine leere Seite passt, wird nicht zerrissen (sonst stand eine Grafik allein auf der nächsten Seite)
  const tall = 60 + [`Eingetragen`, ...x.facts].reduce((a, f) => a + doc.pdf.wrap(f, 10.5, R - L).length * 15.3, 0) + x.charts.length * 140 + (x.dots ? 60 + x.dots.length * 19 : 0) + (x.tones ? 40 : 0);
  if (tall <= END - TOP) doc.need(tall);
  doc.head(x.name, x.charts.length || x.dots ? 190 : 90);
  doc.para(`${usedText(x, days.length)}.`, 10.5, SOFT);
  if (x.id === 'medikation') { doc.pairs(x.facts.map(medSplit), x.tones); doc.legend(tonesOf(x)); } else for (const f of x.facts) doc.para(f, 10.5);
  doc.gap(6);
  for (const c of x.charts) doc.chart(c, days);
  if (x.dots) doc.dots(x.dots, days);
};

const dayFull = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export interface Head { title: string; span: string; facts: string; note: string }
/** Kopf des Berichts – im PDF und in der Ansicht beim Arzttermin derselbe */
/** A395 (Doc A395): Bericht und Arzttermin nennen nur die Stellung des Rads „Ausrichtung“ – keine Zahl, kein Zielgewicht, nie in der Ausnahmesituation */
function alignFact(p: D.Profile, day: string, want: (c: CatId) => boolean): string | false {
  if (!ENERGY_ON || !(want('essen') || want('gewicht')) || inHalt(p, day)) return false;
  const a = aimOf(p, day); if (a === 'halten') return false;
  const pace = a === 'zu' || a === 'ab' ? (p.energy?.pace === 'mittel' ? ' (mittel)' : ' (sanft)') : '';
  return `Ausrichtung: ${AIMS.find((x) => x.id === a)!.name.toLowerCase()}${pace}`;
}
export function reportHead(p: D.Profile, days: string[], want: (c: CatId) => boolean, /** A437: für welche Praxis */ wem?: string): Head {
  const one = days.length === 1; const b = p.base; const last = b.weights.filter((w) => w.day <= days.at(-1)!).at(-1);
  return {
    title: `${one ? 'Tagesbericht' : 'Bericht'} ${p.name}`, span: `${one ? dayFull(days[0]!) : spanText(days)}${wem ? ` · für ${wem}` : ''}`,
    facts: [b.birthYear && `Geburtsjahr ${b.birthYear}`, b.height && `Größe ${de(b.height)} cm`, want('gewicht') && last && `Gewicht zuletzt ${de(last.kg)} kg (${dayLong(last.day)})`, alignFact(p, days.at(-1)!, want)].filter(Boolean).join(' · '),
    note: one ? 'Alle Angaben sind selbst eingetragen.' : 'Alle Angaben sind selbst eingetragen. Ein leerer Tag heißt: nichts eingetragen – nicht, dass nichts war.',
  };
}
/** Bereiche, die nur unter „Tag für Tag“ stehen: lange Texte und Nährwerte passen nicht auf einen Blick */
export const atGlance = (x: Section): boolean => !!x.empty || (x.id !== 'notizen' && x.id !== 'naehr' && x.id !== 'momente');
/** Was unter „Tag für Tag“ steht: nur Bereiche mit Einträgen */
export const dayByDay = (l: Section[], p?: Pick<D.Profile, 'view'>): Section[] => l.filter((x) => !x.empty && (!p || dayListOn(p) || !atGlance(x)));
/**
 * A437 (Enrico 21.12. 09:25 „sehr übersichtlich … gut fokussiert“): Bereiche ohne jeden Eintrag stehen zusammen in einer Zeile statt jeder mit
 * eigener Überschrift – aufgeführt bleiben sie (Enrico 18.12. 07:54). Wer mehr zu sagen hat („nicht eingerichtet“), behält seinen Abschnitt.
 */
export function focus(l: Section[], days: string[]): { list: Section[]; none: string } {
  const bare = (x: Section) => !!x.empty && x.facts.length === 1 && x.facts[0] === NOTHING(days); const names = l.filter(bare).map((x) => x.name);
  return { list: l.filter((x) => !bare(x)), none: names.length ? `${days.length === 1 ? 'An diesem Tag' : 'In diesem Zeitraum'} nichts eingetragen: ${names.join(', ')}.` : '' };
}
/** Medikament und der Rest der Zeile – der Name steht im Bericht fett vorn. A440: in jeder Zeile derselbe Wortlaut „Genommen an …“ */
export const medSplit = (t: string): [string, string] => { const i = t.search(/, |: an /); return i > 0 ? [t.slice(0, i), t.slice(i).replace(/^[,:] /, '').replace(/^an (?=\d+ von )/, 'Genommen an ').replace(/: an (?=\d+ von )/, '. Genommen an ')] : [t, '']; };
/** Bericht über einen Zeitraum mit den angehakten Kategorien (E3) */
export async function healthPdf(kit: Kit, s: Pick<D.State, 'foods'>, p: D.Profile, days: string[], want: (c: CatId) => boolean, wem?: string): Promise<Out> {
  const now = kit.now ?? new Date(); const doc = new Doc(kit, paperAccent(p.accent)); const one = days.length === 1; const { title, span, facts, note } = reportHead(p, days, want, wem);
  doc.title(title, span);
  if (facts) doc.para(facts);
  doc.para(note, 10.5, SOFT);
  // A372: Gewähltes steht immer da, ohne Eintrag mit „nichts eingetragen“ – auch die Workbooks
  const all = sections(s, p, days, want, true); const { list, none } = focus(all.filter((x) => x.id !== 'momente' || x.empty), days);
  // Erst alles auf einen Blick, danach die Einträge zum Nachlesen – beim Termin reichen die ersten Seiten
  // A373: „ohne Eintrag“ kommt nach den Einträgen – erst, was war, dann, was nicht war
  if (one) for (const x of list) { const f = x.empty ? x.facts : dayFacts(x); const gap = (t: string) => !x.empty && GAP.test(t); doc.head(x.name, 60); if (x.tones) { doc.pairs(x.facts.map(medSplit), x.tones); doc.gap(6); } else for (const t of f.filter((t) => !gap(t))) doc.para(t, 10.5, SOFT); doc.gap(4); doc.lines(x.rows[0]?.lines ?? [], x.rows[0]?.tones); if (x.tones) doc.legend(tonesOf(x)); for (const t of f.filter(gap)) doc.para(t, 10.5, SOFT); if (f.some(gap)) doc.gap(4); }
  else for (const x of list.filter(atGlance)) sectionOut(doc, x, days);
  if (none) { doc.gap(12); doc.para(none, 10.5, SOFT); }
  const read = dayByDay(list, p);
  if (read.length && !one) {
    doc.page(); doc.title('Tag für Tag', 'Alle Einträge zum Nachlesen');
    for (const x of read) { doc.head(x.name, 90); if (x.id === 'naehr') doc.para(x.facts.join(' '), 10.5, SOFT); doc.rows(x.rows); }
  }
  const pages = want('momente') ? p.pages.filter((x) => !x.undated && x.day >= days[0]! && x.day <= days.at(-1)!).sort((a, c) => a.day.localeCompare(c.day) || a.time.localeCompare(c.time)) : [];
  if (pages.length) { doc.head('Workbooks'); for (const x of pages) pageOut(doc, p, x, true); }
  if (!all.length) { doc.gap(10); doc.para('Für diesen Bericht ist kein Bereich gewählt.'); }
  return doc.out(`ES-zen_${one ? 'Tagesbericht' : 'Bericht'}_${safe(p.name)}_${days[0]}${one ? '' : `_bis_${days.at(-1)}`}.pdf`, title, `ES-zen · erstellt am ${stampOf(now)}`);
}

function pageOut(doc: Doc, p: D.Profile, x: Page, withBook: boolean) {
  const b = bookOf(p, x.book); if (!b) return;
  doc.need(90); doc.gap(8);
  doc.pdf.rect(L, doc.y, R - L, 22, GREY); doc.pdf.rect(L, doc.y, 3, 22, doc.accent);
  doc.pdf.text(L + 10, doc.y + 15, `${x.undated ? 'Ohne Datum' : dayLong(x.day)}${x.time ? `, ${x.time}` : ''}${withBook ? ` · ${b.name}` : ''}`, 12, { bold: true });
  doc.pdf.text(R - 8, doc.y + 15, STATUS.find((s) => s.id === x.status)!.name, 9.5, { color: SOFT, align: 'right' });
  doc.y += 28;
  for (const part of b.parts) {
    const fs = shownFields(part, x).filter((f) => filled(x.values[f.id]));
    if (!fs.length) continue;
    if (b.parts.length > 1) { doc.need(60); doc.gap(4); doc.pdf.text(L, doc.y + 11, part.name, 12, { bold: true, color: doc.accent }); doc.y += 18; }
    for (const f of fs) {
      doc.sub(f.name);
      const v = x.values[f.id]!;
      if (isInk(v)) {
        const [a, z] = inkSpan(v); const low = z - a;
        let k = (R - L) / INK_W; if (low * k > 330) k = 330 / low;
        doc.need(low * k + 8);
        for (const s of v.s) doc.pdf.path(s.p.map((n, i) => (i % 2 ? doc.y + 4 + (n - a) * k : L + n * k)), Math.max(0.5, s.w * k), INKS[s.c] ? rgb(INKS[s.c]!) : INK);
        doc.y += low * k + 8;
      } else if (Array.isArray(v)) { for (const t of v.filter((q) => q.trim())) { doc.need(16); doc.pdf.text(L + 2, doc.y + 10.5, '•', 11); doc.para(t.trim(), 11, INK, L + 14, R - L - 14); } }
      else doc.para(answers(p, { ...x, values: { [f.id]: v } })[0]?.a ?? '');
      doc.gap(3);
    }
  }
}
/** Ein Eintrag oder ein ganzes Workbook (W8) */
export async function pagesPdf(kit: Kit, p: D.Profile, pages: Page[], title: string): Promise<Out> {
  const now = kit.now ?? new Date(); const doc = new Doc(kit, paperAccent(p.accent));
  doc.title(title, [p.name, pages.length > 1 ? `${pages.length} Einträge` : ''].filter(Boolean).join(' · '));
  for (const x of pages) pageOut(doc, p, x, false);
  return doc.out(`ES-zen_${safe(title)}_${pages.length === 1 && !pages[0]!.undated ? pages[0]!.day : D.dayKey(now)}.pdf`, title, `ES-zen · erstellt am ${stampOf(now)}`);
}
/**
 * AUDIT als ausfüllbares PDF (Enrico 17.12. 16:39): leer zum Ausfüllen oder mit den Antworten aus der App, beides bleibt änderbar. Der Wortlaut ist
 * der aus `screen.ts`; als Hinweis reicht, dass es ein WHO-Instrument ist (auditscreen.org). Die Punkte zählt Acrobat von selbst zusammen,
 * Vorschau und iPhone können das nicht – deshalb stehen sie an jeder Antwort.
 */
export async function auditPdf(kit: Kit, o: { name?: string; day?: string; answers?: (number | null)[] } = {}): Promise<Out> {
  const now = kit.now ?? new Date(); const doc = new Doc(kit, [0.2, 0.24, 0.32]); const a = o.answers ?? []; const pdf = doc.pdf; const at = () => pdf.pages.length - 1;
  doc.title('AUDIT – Fragebogen zum Alkohol', 'Ausfüllbar am Bildschirm oder auf Papier');
  doc.para('Bitte zu jeder Frage eine Antwort wählen. Rechts stehen die Punkte. Wer bei Frage 1 „Niemals“ wählt, macht mit Frage 9 weiter.', 10.5); doc.gap(6);
  pdf.text(L, doc.y + 15, 'Name (freiwillig)', 10.5); pdf.fields.push({ kind: 'text', name: 'Name', tip: 'Name, freiwillig', page: at(), x: L + 92, y: doc.y, w: 220, h: 22, value: o.name });
  pdf.text(L + 336, doc.y + 15, 'Datum', 10.5); pdf.fields.push({ kind: 'text', name: 'Datum', tip: 'Datum', page: at(), x: L + 376, y: doc.y, w: R - L - 376, h: 22, value: o.day ? o.day.split('-').reverse().join('.') : undefined }); doc.y += 32;
  AUDIT.forEach((f, i) => {
    const q = pdf.wrap(f.q, 11, R - L - 26, true); const s = f.sub ? pdf.wrap(f.sub, 10, R - L - 26) : []; const row = 18;
    doc.need(q.length * 15 + s.length * 14 + f.a.length * row + 16); const p = at();
    q.forEach((t, k) => { if (!k) pdf.text(L, doc.y + 11, `${i + 1}.`, 11, { bold: true }); pdf.text(L + 22, doc.y + 11, t, 11, { bold: true }); doc.y += 15; });
    s.forEach((t) => { pdf.text(L + 22, doc.y + 10, t, 10, { color: SOFT }); doc.y += 14; }); doc.y += 3;
    const skip = !askedIn(a[0]).includes(i);
    pdf.fields.push({ kind: 'pick', name: `Frage ${i + 1}`, tip: `Frage ${i + 1}: ${f.q} Antworten: ${f.a.map(([t, n]) => `${t} (${n})`).join(', ')}`, page: p, value: skip || a[i] == null ? undefined : String(a[i]), spots: f.a.map(([t, n], k) => {
      const y = doc.y + k * row; if (k % 2 === 0) pdf.rect(L + 18, y, R - L - 18, row, GREY);
      pdf.text(L + 46, y + 12.8, t, 10.5); pdf.text(R - 8, y + 12.8, String(n), 10.5, { bold: true, align: 'right' });
      return { x: L + 25, y: y + 2.5, d: 13, value: String(n) };
    }) });
    doc.y += f.a.length * row + 9;
  });
  const sum = a.length ? sumOf(a) : null;
  doc.need(220); doc.gap(4); pdf.text(L, doc.y + 17, 'Punkte zusammen', 12, { bold: true }); pdf.fields.push({ kind: 'text', name: 'Punkte', tip: 'Summe der Punkte aus allen Fragen', page: at(), x: L + 120, y: doc.y, w: 64, h: 24, value: sum === null ? undefined : String(sum), sum: AUDIT.map((_, i) => `Frage ${i + 1}`) }); doc.y += 32;
  doc.para('Rechnet dein Programm nicht mit, zähl die Punkte bitte selbst zusammen.', 10, SOFT); doc.gap(4);
  const safe = resultOf({ kind: 'audit', points: 15 }).safe!;
  for (const [t, n] of [['1 bis 7 Punkte', 1], ['8 bis 14 Punkte', 8], ['15 bis 40 Punkte', 15]] as const) { const r = resultOf({ kind: 'audit', points: n }); doc.need(44); pdf.text(L, doc.y + 11, `${t}: ${r.word}`, 10.5, { bold: true }); doc.y += 15; doc.para(r.text, 10.5); doc.gap(4); }
  doc.need(60); doc.para(safe, 10.5); doc.gap(4);
  doc.para(`${ONLY} Sucht- und Drogen-Hotline 01806 313031, rund um die Uhr (20 Cent je Anruf, mobil bis 60 Cent).`, 10.5); doc.gap(6);
  doc.para('AUDIT: Alcohol Use Disorders Identification Test der Weltgesundheitsorganisation (WHO). Als WHO-Instrument ist er gemeinfrei. Deutsche Fassung Lübeck, Einteilung nach auditscreen.org. Saunders, Aasland, Babor, de la Fuente, Grant: Addiction 1993; 88: 791–804.', 9, SOFT);
  return doc.out(`AUDIT_Fragebogen${o.day && a.length ? `_${o.day}` : '_leer'}.pdf`, 'AUDIT – Fragebogen zum Alkohol', `ES-zen · erstellt am ${stampOf(now)}`);
}
const rulesOut = (doc: Doc, p: D.Profile) => p.rules.list.forEach((r, i) => { doc.need(30); doc.pdf.text(L + 18, doc.y + 11.4, `${i + 1}.`, 12, { bold: true, align: 'right', color: doc.accent }); doc.para(r.text.trim(), 12, INK, L + 28, R - L - 28); doc.gap(8); });
/** Alle Workbooks mit allen Einträgen, auch ohne Datum, danach die Spielregeln – jedes beginnt auf einer neuen Seite */
export async function booksPdf(kit: Kit, p: D.Profile): Promise<Out> {
  const now = kit.now ?? new Date(); const doc = new Doc(kit, paperAccent(p.accent));
  const n = (k: number) => `${k} ${k === 1 ? 'Eintrag' : 'Einträge'}`;
  const list = p.books.map((b) => ({ b, pages: inOrder(pagesOf(p, b.id)) })).filter((x) => x.pages.length);
  doc.title('Workbooks', p.name);
  doc.lines([...list.map((x) => `${x.b.name}: ${n(x.pages.length)}`), ...(p.rules.list.length ? [`${p.rules.name}: ${p.rules.list.length} ${p.rules.list.length === 1 ? 'Satz' : 'Sätze'}`] : [])]);
  for (const { b, pages } of list) { doc.page(); doc.title(b.name, n(pages.length)); for (const x of pages) pageOut(doc, p, x, false); }
  if (p.rules.list.length) { doc.page(); doc.title(p.rules.name, ''); rulesOut(doc, p); }
  return doc.out(`ES-zen_Workbooks_${safe(p.name)}_${D.dayKey(now)}.pdf`, 'Workbooks', `ES-zen · erstellt am ${stampOf(now)}`);
}
export async function rulesPdf(kit: Kit, p: D.Profile): Promise<Out> {
  const now = kit.now ?? new Date(); const doc = new Doc(kit, paperAccent(p.accent));
  doc.title(p.rules.name, p.name);
  rulesOut(doc, p);
  return doc.out(`ES-zen_${safe(p.rules.name)}_${D.dayKey(now)}.pdf`, p.rules.name, `ES-zen · erstellt am ${stampOf(now)}`);
}
