/**
 * F-226 Stufe 2 (V113, Doc F-226 „Ausgabe“): Projektbericht nach GPM-Leitfaden Z01D Rev. 09 – alle Formulare der
 * Vorlage in Kapitelreihenfolge als ein druckbares HTML-Dokument (im Browser „Als PDF sichern“), mit Kopf- und
 * Fußzeile wie im Report („Z20-0173 · Projekt · Version · Seite x von y“). Dazu die Grafiken als SVG-Text:
 * Kostenganglinie mit Summenlinie (ICB4 4.5.7), Umfeld- und Stakeholder-Portfolio (ICB4 4.5.12) – dieselben
 * Bausteine zeigt die Oberfläche (ProjectForms). Reine Funktionen; Tests in gpm.test.ts („Stufe 2“).
 */
import { wordEm } from './textWidth';
import { qrSvg } from './qr';
import { projectLinkUrl } from './projectLink';
import type { FormDef, FormTemplate, Project, Workspace } from './types';
import * as Fk from './formKit';
import { costCurve, earnedValue, evCurve, mtaOf, portfolioOf, projectStatus, type CostCurve, type EvCurve, type Mta } from './gpmCalc';
import { personById } from './persons';
import { projectById, rolesOf } from './projects';
import { envPortfolioSvg, figureSvg, ganttSheetSvg, pspSheetPages, shPortfolioSvg, withLook } from './gpmFigures';
import { ganttOf } from './gantt';
import * as Sh from './sheets';
import { charterView, CHARTER_EXTRAS } from './charterSheet';
import { staffLines, wpView } from './wpSheet';
import { BELBIN } from './gpm';
import { SPRINT_SIGN } from './sprints';
import * as Fb from './feedback';
import * as Dc from './decisions';
import { embedMedia, logoId, splitMedia } from './fieldMedia';
import { ABBREV_CSS, BACK_SCRIPT, type GlossRow, glossaryRowsOf, withGlossary } from './abbrevs';
import { FONT_CSS, PRINT_BANDS, REPORT_LAYOUT, bandsOf, fillBand, layoutOf, svgColorsOf, textOn, type PrintBands, type PrintToken } from './layoutRules';

export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dmy = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : d);
const eur = (v: number) => `${v.toLocaleString('de-DE', { maximumFractionDigits: 0 })} €`;

/** Wert einer Zelle als lesbarer Text (Auswahl als Name, Person als Name, Datum TT.MM.JJJJ, Geld mit €). */
export function displayValue(ws: Workspace, p: Project, col: Fk.FormCol, v: Fk.CellValue): string {
  if (v === undefined || v === '' || v === null) return '';
  if (col.scale && typeof v === 'number') return col.scale.words[v - col.scale.from] ?? Fk.fmtNumber(v, col.kind); // V269: Zahl als Wort
  if (col.kind === 'bool') return col.words ? col.words[v === true ? 1 : 0] : v === true ? 'ja' : 'nein'; // V269: Wort wie im Report
  if (col.kind === 'date' && typeof v === 'string') return dmy(v);
  if (col.kind === 'money' && typeof v === 'number') return `${Fk.fmtNumber(v, 'money')} €`;
  if (col.kind === 'pct' && typeof v === 'number') return `${String(v).replace('.', ',')} %`;
  if (typeof v === 'number') return Fk.fmtNumber(v, col.kind, col.digits);
  if (col.kind === 'choice') return col.options?.find((o) => o.v === v)?.label ?? String(v);
  if (col.kind === 'person') return personById(ws, String(v))?.name ?? String(v);
  if (col.kind === 'goal') {
    const g = p.goals?.find((x) => x.id === v);
    return g ? `${g.code ? `${g.code} ` : ''}${g.text.split('\n')[0]}` : String(v);
  }
  if (col.kind === 'phase') return p.phases?.find((x) => x.id === v)?.name ?? String(v);
  if (col.kind === 'role') return p.roles?.find((x) => x.id === v)?.name ?? String(v);
  return String(v);
}

// ---------------------------------------------------------------- Grafiken (SVG-Text)

export interface SvgColors {
  ink: string;
  muted: string;
  line: string;
  bar: string;
  sum: string;
  budget: string;
  dot: string;
}
export const PRINT_COLORS: SvgColors = { ink: '#1b1b1b', muted: '#666', line: '#ccc', bar: '#9bb7d4', sum: '#b3261e', budget: '#2e7d32', dot: '#b3261e' };
/** V154 (F-236 B): Druckfarben aus der Layout-Vorlage des Projekts (Vorgabe = PRINT_COLORS) */
export const printColorsOf = (p: Pick<Project, 'layout'> | undefined): SvgColors => (p?.layout ? svgColorsOf(layoutOf(p)) : PRINT_COLORS);

/** Kostenganglinie (Balken je Monat) mit Summenlinie und Budget als Linie; `w` × `h` in px. */
export function curveSvg(c: CostCurve, col: SvgColors, w = 640, h = 260, title = 'Kostenganglinie'): string {
  const ms = c.months;
  if (!ms.length) return '';
  const pad = { l: 64, r: 64, t: 16, b: 40 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const maxBar = Math.max(1, ...ms.map((m) => m.cost));
  const maxSum = Math.max(1, c.budget ?? 0, ms[ms.length - 1].costSum);
  const bw = iw / ms.length;
  const y1 = (v: number) => pad.t + ih - (v / maxBar) * ih;
  const y2 = (v: number) => pad.t + ih - (v / maxSum) * ih;
  const parts: string[] = [];
  parts.push(`<line x1="${pad.l}" y1="${pad.t + ih}" x2="${pad.l + iw}" y2="${pad.t + ih}" stroke="${col.line}"/>`);
  for (const f of [0.5, 1]) {
    parts.push(`<line x1="${pad.l}" y1="${y1(maxBar * f)}" x2="${pad.l + iw}" y2="${y1(maxBar * f)}" stroke="${col.line}" stroke-dasharray="2 4"/>`);
    parts.push(`<text x="${pad.l - 6}" y="${y1(maxBar * f) + 4}" text-anchor="end" font-size="10" fill="${col.muted}">${esc(eur(maxBar * f))}</text>`);
    parts.push(`<text x="${pad.l + iw + 6}" y="${y2(maxSum * f) + 4}" font-size="10" fill="${col.sum}">${esc(eur(maxSum * f))}</text>`);
  }
  ms.forEach((m, i) => {
    const x = pad.l + i * bw;
    parts.push(`<rect x="${(x + bw * 0.15).toFixed(1)}" y="${y1(m.cost).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${(pad.t + ih - y1(m.cost)).toFixed(1)}" fill="${col.bar}"><title>${esc(`${m.month.slice(5, 7)}/${m.month.slice(0, 4)}: ${eur(m.cost)}`)}</title></rect>`);
    if (ms.length <= 18 || i % Math.ceil(ms.length / 12) === 0) parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${pad.t + ih + 14}" text-anchor="middle" font-size="10" fill="${col.muted}">${m.month.slice(5, 7)}/${m.month.slice(2, 4)}</text>`);
  });
  const pts = ms.map((m, i) => `${(pad.l + i * bw + bw / 2).toFixed(1)},${y2(m.costSum).toFixed(1)}`).join(' ');
  parts.push(`<polyline points="${pts}" fill="none" stroke="${col.sum}" stroke-width="2"/>`);
  ms.forEach((m, i) => parts.push(`<circle cx="${(pad.l + i * bw + bw / 2).toFixed(1)}" cy="${y2(m.costSum).toFixed(1)}" r="2.5" fill="${col.sum}"><title>${esc(`Summe ${m.month.slice(5, 7)}/${m.month.slice(0, 4)}: ${eur(m.costSum)}`)}</title></circle>`));
  if (c.budget) parts.push(`<line x1="${pad.l}" y1="${y2(c.budget)}" x2="${pad.l + iw}" y2="${y2(c.budget)}" stroke="${col.budget}" stroke-dasharray="6 3"/><text x="${pad.l + 4}" y="${y2(c.budget) - 4}" font-size="10" fill="${col.budget}">Budget ${esc(eur(c.budget))}</text>`);
  // Legende
  parts.push(`<rect x="${pad.l}" y="${h - 14}" width="10" height="10" fill="${col.bar}"/><text x="${pad.l + 14}" y="${h - 5}" font-size="10" fill="${col.ink}">Plan-Kosten je Monat (linke Achse)</text>`);
  parts.push(`<line x1="${pad.l + 220}" y1="${h - 9}" x2="${pad.l + 240}" y2="${h - 9}" stroke="${col.sum}" stroke-width="2"/><text x="${pad.l + 244}" y="${h - 5}" font-size="10" fill="${col.ink}">Summenlinie (rechte Achse)</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(`${title}: ${ms.length} Monate, gesamt ${eur(c.total)}`)}">${parts.join('')}</svg>`;
}

/** V115: Meilenstein-Trendanalyse – waagerecht die Berichtszeitpunkte, senkrecht der prognostizierte Termin je Meilenstein;
 * die Winkelhalbierende (Prognose = Berichtstag) zeigt, wann ein Meilenstein erreicht ist. Steigt eine Linie, rutscht der Termin.
 * V134 (Enrico 11:30 „Darstellung eine Katastrophe“): klassisches MTA-Dreieck – beide Achsen dieselbe Zeitachse (Monate),
 * Berichte nach Datum statt gleichmäßig verteilt, Diagonale über die ganze Fläche, Raster je Monat, Meilensteine als
 * Linien bis zum letzten Bericht, Beschriftung rechts voll ausgeschrieben, ohne Überlappung, mit Führungslinie. */
export function mtaSvg(m0: Mta, names: Map<string, string>, col: SvgColors, w = 720, h = 440): string {
  const m = mtaClip(m0);
  const rows = m.rows.filter((r) => r.series.some(Boolean));
  if (!rows.length || !m.points.length) return '';
  const days = [...m.points.map((x) => x.day), ...rows.flatMap((r) => r.series.filter((x): x is string => !!x))].sort();
  // Monatsanfang vor dem frühesten bis Monatsende nach dem spätesten Termin
  const lo = Date.parse(`${days[0].slice(0, 7)}-01`);
  const last = new Date(Date.parse(days[days.length - 1]));
  const hi = Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1);
  const pad = { l: 62, r: 230, t: 12, b: 52 };
  const side = Math.min(w - pad.l - pad.r, h - pad.t - pad.b);
  const iw = side;
  const ih = side;
  const t = (d: string) => (Date.parse(d) - lo) / (hi - lo);
  const x = (d: string) => pad.l + t(d) * iw;
  const y = (d: string) => pad.t + ih - t(d) * ih;
  const f = (n: number) => n.toFixed(1);
  const dm = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(2, 4)}`;
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const parts: string[] = [];
  // Raster je Monat (beide Achsen), Beschriftung bei höchstens 12 Monaten jeden, sonst jeden zweiten
  const months: string[] = [];
  for (let d = new Date(lo); d.getTime() <= hi; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push(d.toISOString().slice(0, 10));
  const every = months.length > 13 ? 2 : 1;
  months.forEach((d, i) => {
    parts.push(`<line x1="${f(x(d))}" y1="${pad.t}" x2="${f(x(d))}" y2="${pad.t + ih}" stroke="${col.line}" stroke-opacity="0.6"/>`);
    parts.push(`<line x1="${pad.l}" y1="${f(y(d))}" x2="${pad.l + iw}" y2="${f(y(d))}" stroke="${col.line}" stroke-opacity="0.6"/>`);
    if (i % every || i === months.length - 1) return;
    const mid = new Date(Date.parse(d) + 15 * 864e5).toISOString().slice(0, 10);
    const lab = `${MON[Number(d.slice(5, 7)) - 1]} ${d.slice(2, 4)}`;
    parts.push(`<text x="${f(x(mid))}" y="${pad.t + ih + 13}" text-anchor="middle" font-size="9" fill="${col.muted}">${lab}</text>`);
    parts.push(`<text x="${pad.l - 5}" y="${f(y(mid) + 3)}" text-anchor="end" font-size="9" fill="${col.muted}">${lab}</text>`);
  });
  parts.push(`<rect x="${pad.l}" y="${pad.t}" width="${iw}" height="${ih}" fill="none" stroke="${col.ink}" stroke-opacity="0.5"/>`);
  // Winkelhalbierende: Prognose = Berichtstag; darüber noch offen, auf der Linie erreicht
  parts.push(`<line x1="${pad.l}" y1="${pad.t + ih}" x2="${pad.l + iw}" y2="${pad.t}" stroke="${col.ink}" stroke-opacity="0.55" stroke-dasharray="5 3"/>`);
  parts.push(`<polygon points="${pad.l},${pad.t + ih} ${pad.l + iw},${pad.t} ${pad.l + iw},${pad.t + ih}" fill="${col.line}" fill-opacity="0.25"/>`);
  // Berichtszeitpunkte als senkrechte Marken unten; V248: Beschriftung nur, wo Platz ist (erster und letzter immer)
  const shown = mtaLabelIdx(m.points.map((pt) => ({ x: x(pt.day), w: pt.label.length * 5.6 })));
  m.points.forEach((pt, i) => {
    parts.push(`<line x1="${f(x(pt.day))}" y1="${pad.t}" x2="${f(x(pt.day))}" y2="${pad.t + ih}" stroke="${col.muted}" stroke-dasharray="2 3"/>`);
    if (shown.has(i)) parts.push(`<text x="${f(x(pt.day))}" y="${pad.t + ih + 26}" text-anchor="middle" font-size="9.5" font-weight="bold" fill="${col.ink}">${esc(pt.label)}</text>`);
  });
  parts.push(`<text x="${pad.l + iw / 2}" y="${pad.t + ih + 40}" text-anchor="middle" font-size="10.5" fill="${col.ink}">Berichtszeitpunkt</text>`);
  parts.push(`<text x="12" y="${pad.t + ih / 2}" text-anchor="middle" font-size="10.5" fill="${col.ink}" transform="rotate(-90 12 ${pad.t + ih / 2})">Prognostizierter Termin</text>`);
  const palette = [col.sum, col.budget, '#3f6fa8', '#c88a2e', '#7a5cc4', '#3a9bb0', '#b0567a', '#6b8e23', '#8a6d3b', '#d0606a'];
  // Beschriftung rechts: nach Termin sortiert, Mindestabstand 13 px, in die Fläche geklemmt
  const labs = rows.map((r, k) => {
    const c = palette[k % palette.length];
    const idx = r.series.map((d, i) => (d ? i : -1)).filter((i) => i >= 0);
    const lastI = idx[idx.length - 1];
    return { r, c, lastI, lastD: r.series[lastI]!, ly: y(r.series[lastI]!) };
  }).sort((a, b) => b.ly - a.ly);
  const gap = 13;
  for (let i = 1; i < labs.length; i++) labs[i].ly = Math.min(labs[i].ly, labs[i - 1].ly - gap);
  const over = pad.t + 4 - labs[labs.length - 1].ly;
  if (over > 0) for (const l of labs) l.ly += over;
  for (let i = labs.length - 2; i >= 0; i--) labs[i].ly = Math.max(labs[i].ly, labs[i + 1].ly + gap);
  for (const { r, c, lastI, lastD, ly } of labs) {
    const nm = names.get(r.id) ?? r.id;
    const pts = r.series.map((d, i) => (d ? `${f(x(m.points[i].day))},${f(y(d))}` : '')).filter(Boolean);
    if (pts.length > 1) parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>`);
    r.series.forEach((d, i) => d && parts.push(`<circle cx="${f(x(m.points[i].day))}" cy="${f(y(d))}" r="3.5" fill="${r.done ? '#fff' : c}" stroke="${c}" stroke-width="1.5"><title>${esc(`${nm}: ${dm(d)} (${m.points[i].label})`)}</title></circle>`));
    const lx = x(m.points[lastI].day);
    const tx = pad.l + iw + 10;
    parts.push(`<polyline points="${f(lx + 4)},${f(y(lastD))} ${f(pad.l + iw + 2)},${f(y(lastD))} ${f(tx - 2)},${f(ly)}" fill="none" stroke="${c}" stroke-opacity="0.45"/>`);
    // V248: so viel Name, wie rechts Platz hat (vorher fest 38 Zeichen)
    // zu lange Namen erst kleiner (bis 7,5), dann gekürzt – der volle Name steht im Tooltip und in der Tabelle darunter
    const room = Math.max(20, Math.floor((w - tx - 4) / 5.4));
    const fs = nm.length > room ? Math.max(7.5, (9.5 * room) / nm.length) : 9.5;
    const room2 = Math.floor((room * 9.5) / fs);
    const full = nm.length > room2 ? `${nm.slice(0, room2 - 1)}…` : nm;
    parts.push(`<text x="${f(tx)}" y="${f(ly + 3.5)}" font-size="${f(fs)}" fill="${c}">${esc(full)}<title>${esc(`${nm}: ${dm(lastD)}`)}</title></text>`);
  }
  parts.push(`<text x="${pad.l + iw + 10}" y="${h - 6}" font-size="9" fill="${col.muted}">Gestrichelt: Termin = Berichtstag (erreicht) · ○ erledigt</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(`Meilenstein-Trendanalyse: ${rows.length} Meilensteine, ${m.points.length} Zeitpunkte`)}">${parts.join('')}</svg>`;
}

/**
 * V248 (Enrico 01.12. 20:35, „alle Linien unten zusammengedrückt“): Achsen auf den Bereich der Daten – ein Zeitpunkt
 * „heute“ nach dem Ende eines abgeschlossenen Projekts (alle Meilensteine erreicht, heute nach dem letzten Termin)
 * dehnt sonst beide Achsen um Jahre. In der Tabelle bleibt die Spalte „Heute (Gantt)“.
 */
export function mtaClip(m: Mta): Mta {
  const i = m.points.length - 1;
  if (i < 1 || m.points[i].label !== 'heute') return m;
  const rows = m.rows.filter((r) => r.series.some(Boolean));
  const before = rows.flatMap((r) => r.series.slice(0, i).filter((x): x is string => !!x));
  const lastDay = [...before, ...m.points.slice(0, i).map((p) => p.day)].sort().pop();
  if (!rows.length || !rows.every((r) => r.done) || !lastDay || m.points[i].day <= lastDay) return m;
  return { points: m.points.slice(0, i), rows: m.rows.map((r) => ({ ...r, series: r.series.slice(0, i) })) };
}
/** V248: welche Beschriftungen der x-Achse gezeigt werden – von links nach rechts ohne Überlappung, der letzte immer */
export function mtaLabelIdx(pts: readonly { x: number; w: number }[], gap = 6): Set<number> {
  const out = new Set<number>();
  if (!pts.length) return out;
  const n = pts.length - 1;
  const fits = (a: number, b: number) => pts[a].x + pts[a].w / 2 + gap <= pts[b].x - pts[b].w / 2;
  out.add(0);
  let last = 0;
  for (let i = 1; i < n; i++) if (fits(last, i) && fits(i, n)) { out.add(i); last = i; }
  if (n > 0) { if (!fits(last, n) && last !== 0) out.delete(last); out.add(n); }
  return out;
}

/**
 * V248: Liegt der Stichtag (heute) nach dem Projektende und nach dem letzten Bericht, wird sein Punkt beim Projektende
 * gezeichnet – sonst dehnt sich die Zeitachse über Jahre und alle Linien liegen links zusammengedrückt (wie bei der MTA).
 */
export function evClip(c: EvCurve): EvCurve {
  const pts = c.points;
  const last = pts[pts.length - 1];
  if (!last || !c.end || last.day <= c.end) return c;
  const before = [c.end, ...pts.slice(0, -1).map((p) => p.day), ...c.pv.map((p) => p.day)].sort().pop()!;
  if (last.day <= before) return c;
  return { ...c, points: [...pts.slice(0, -1), { ...last, day: before }] };
}

/** V118: Earned Value über die Zeit (ICB4 4.5.7) – Planwert PV als Linie über die Laufzeit, Fertigstellungswert EV
 * und Ist-Kosten AC aus den Statusberichten bis zum Stichtag, gestrichelt die Prognose bis EAC am Ende; BAC und Budget
 * als Bezugslinien. Eine Achse (€), Linien unterscheiden sich auch in Strich und Punktform (nicht nur in der Farbe). */
export function evSvg(c0: EvCurve, col: SvgColors, w = 640, h = 300): string {
  if (c0.bac <= 0 || (!c0.pv.length && c0.points.length < 2)) return '';
  const real = c0.points[c0.points.length - 1]?.day;
  const c = evClip(c0);
  const clipped = c !== c0;
  const all = [...c.pv.map((x) => x.day), ...c.points.map((x) => x.day)].sort();
  const lo = Date.parse(all[0]);
  const hi = Math.max(lo + 864e5, Date.parse(all[all.length - 1]));
  const raw = Math.max(1, c.bac, c.eac, c.budget ?? 0, ...c.points.map((x) => Math.max(x.ev, x.ac))) * 1.06;
  // runde Teilung: 1, 2, 2,5 oder 5 × 10^k, höchstens 5 Linien
  const mag = 10 ** Math.floor(Math.log10(raw / 4));
  const tick = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((t) => raw / t <= 5) ?? 10 * mag;
  const top = Math.ceil(raw / tick) * tick;
  const pad = { l: 70, r: 96, t: 16, b: 52 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const x = (d: string) => pad.l + ((Date.parse(d) - lo) / (hi - lo)) * iw;
  const y = (v: number) => pad.t + ih - (v / top) * ih;
  const f = (n: number) => n.toFixed(1);
  const dm = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(2, 4)}`;
  const c3 = { pv: col.bar, ev: col.budget, ac: col.sum };
  const parts: string[] = [];
  parts.push(`<line x1="${pad.l}" y1="${pad.t + ih}" x2="${pad.l + iw}" y2="${pad.t + ih}" stroke="${col.line}"/>`);
  for (let v = tick; v <= top + 0.5; v += tick) {
    parts.push(`<line x1="${pad.l}" y1="${f(y(v))}" x2="${pad.l + iw}" y2="${f(y(v))}" stroke="${col.line}" stroke-dasharray="2 4"/>`);
    parts.push(`<text x="${pad.l - 6}" y="${f(y(v) + 4)}" text-anchor="end" font-size="10" fill="${col.muted}">${esc(eur(v))}</text>`);
  }
  // Monatsmarken unten (höchstens 12 Beschriftungen)
  const isMonthEnd = (d: string) => new Date(Date.parse(d) + 864e5).getUTCDate() === 1;
  const months = c.pv.map((p) => p.day).filter(isMonthEnd);
  const step = Math.max(1, Math.ceil(months.length / 12));
  months.forEach((d, i) => {
    if (i % step) return;
    parts.push(`<text x="${f(x(d))}" y="${pad.t + ih + 14}" text-anchor="middle" font-size="10" fill="${col.muted}">${d.slice(5, 7)}/${d.slice(2, 4)}</text>`);
  });
  const ref = (v: number, label: string, color: string, dash: string, right = false) => {
    parts.push(`<line x1="${pad.l}" y1="${f(y(v))}" x2="${pad.l + iw}" y2="${f(y(v))}" stroke="${color}" stroke-dasharray="${dash}"/><text x="${right ? pad.l + iw / 2 : pad.l + 4}" y="${f(y(v) - 4)}" font-size="10" fill="${col.ink}">${esc(`${label} ${eur(v)}`)}</text>`);
  };
  if (c.bac > 0) ref(c.bac, 'BAC (Plan-Kosten)', col.muted, '6 3');
  // Budget nah an BAC: Beschriftung in die Mitte, damit sie sich nicht überdecken
  if (c.budget && Math.abs(c.budget - c.bac) > 0.5) ref(c.budget, 'Budget', col.budget, '1 3', Math.abs(y(c.budget) - y(c.bac)) < 14);
  // Stichtag
  const today = c.points[c.points.length - 1];
  parts.push(`<line x1="${f(x(today.day))}" y1="${pad.t}" x2="${f(x(today.day))}" y2="${pad.t + ih}" stroke="${col.muted}" stroke-dasharray="3 3"/><text x="${f(x(today.day))}" y="${pad.t + ih + 26}" text-anchor="${clipped ? 'end' : 'middle'}" font-size="10" fill="${col.ink}">${esc(clipped && real ? `Stand ${dm(real)} (nach Projektende)` : `Stichtag ${dm(today.day)}`)}</text>`);
  // PV
  if (c.pv.length > 1) {
    parts.push(`<polyline points="${c.pv.map((p) => `${f(x(p.day))},${f(y(p.v))}`).join(' ')}" fill="none" stroke="${c3.pv}" stroke-width="3"/>`);
    c.pv.forEach((p) => parts.push(`<circle cx="${f(x(p.day))}" cy="${f(y(p.v))}" r="6" fill="transparent"><title>${esc(`PV ${dm(p.day)}: ${eur(p.v)}`)}</title></circle>`));
    const last = c.pv[c.pv.length - 1];
    parts.push(`<text x="${f(x(last.day) + 8)}" y="${f(y(last.v) + 4)}" font-size="10" fill="${col.ink}">PV</text>`);
  }
  // EV und AC mit Prognose
  const line = (key: 'ev' | 'ac', color: string, shape: 'circle' | 'square', label: string) => {
    const pts = c.points;
    if (pts.length > 1) parts.push(`<polyline points="${pts.map((p) => `${f(x(p.day))},${f(y(p[key]))}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>`);
    for (const p of pts) {
      const tip = `<title>${esc(`${label} ${dm(p.day)}: ${eur(p[key])}${p.from === 'report' ? ' (Statusbericht)' : ' (Stichtag)'}${key === 'ev' && p.est ? ', geschätzt aus Fortschritt Leistung' : ''}`)}</title>`;
      const hollow = key === 'ev' && p.est;
      const fill = hollow ? 'none' : color;
      parts.push(shape === 'circle'
        ? `<circle cx="${f(x(p.day))}" cy="${f(y(p[key]))}" r="4" fill="${fill}" stroke="${color}" stroke-width="2">${tip}</circle>`
        : `<rect x="${f(x(p.day) - 4)}" y="${f(y(p[key]) - 4)}" width="8" height="8" fill="${fill}" stroke="${color}" stroke-width="2">${tip}</rect>`);
    }
    parts.push(`<text x="${f(x(today.day) + 8)}" y="${f(y(today[key]) + (key === 'ac' && Math.abs(y(today.ac) - y(today.ev)) < 12 ? (today.ac >= today.ev ? -6 : 14) : 4))}" font-size="10" fill="${col.ink}">${key.toUpperCase()}</text>`);
  };
  line('ev', c3.ev, 'circle', 'EV');
  line('ac', c3.ac, 'square', 'AC');
  if (c.end && today.day < c.end && (!c.start || today.day >= c.start) && today.ac > 0 && c.eac > 0) {
    parts.push(`<line x1="${f(x(today.day))}" y1="${f(y(today.ac))}" x2="${f(x(c.end))}" y2="${f(y(c.eac))}" stroke="${c3.ac}" stroke-width="2" stroke-dasharray="5 4"/><rect x="${f(x(c.end) - 4)}" y="${f(y(c.eac) - 4)}" width="8" height="8" fill="none" stroke="${c3.ac}" stroke-width="2"><title>${esc(`EAC (Prognose bei Abschluss) ${dm(c.end)}: ${eur(c.eac)}`)}</title></rect><text x="${f(x(c.end) + 8)}" y="${f(y(c.eac) + (Math.abs(y(c.eac) - y(c.bac)) < 14 ? (c.eac >= c.bac ? -8 : 18) : 4))}" font-size="10" fill="${col.ink}">${esc(`EAC ${eur(c.eac)}`)}</text>`);
  }
  // Legende
  const ly = h - 8;
  parts.push(`<line x1="${pad.l}" y1="${ly - 4}" x2="${pad.l + 18}" y2="${ly - 4}" stroke="${c3.pv}" stroke-width="3"/><text x="${pad.l + 22}" y="${ly}" font-size="10" fill="${col.ink}">PV Planwert</text>`);
  parts.push(`<circle cx="${pad.l + 106}" cy="${ly - 4}" r="4" fill="${c3.ev}"/><text x="${pad.l + 114}" y="${ly}" font-size="10" fill="${col.ink}">EV Fertigstellungswert</text>`);
  parts.push(`<rect x="${pad.l + 236}" y="${ly - 8}" width="8" height="8" fill="${c3.ac}"/><text x="${pad.l + 248}" y="${ly}" font-size="10" fill="${col.ink}">AC Ist-Kosten · gestrichelt: Prognose EAC</text>`);
  const t = c.points[c.points.length - 1];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(`Earned Value am ${dm(t.day)}: EV ${eur(t.ev)}, AC ${eur(t.ac)}, BAC ${eur(c.bac)}, EAC ${eur(c.eac)}`)}">${parts.join('')}</svg>`;
}

/** Grafik eines Formulars mit Layout `chart` bzw. `portfolio` (sonst ''). */
/** Code + Titel der Meilensteine für die MTA-Beschriftung. */
export function mtaNames(ws: Workspace, pid: string): Map<string, string> {
  const f = Fk.GPM_D.forms.find((x) => x.source === 'mta')!;
  return new Map(Fk.rowsOf(ws, pid, f).map((r) => [r.id, [Fk.cellValue(ws, pid, f, r.id, 'code'), Fk.cellValue(ws, pid, f, r.id, 'title')].filter(Boolean).join(' ')]));
}
export function formSvg(ws: Workspace, pid: string, form: FormDef, col: SvgColors): string {
  const p = projectById(ws, pid);
  if (form.source === 'mta') return mtaSvg(mtaOf(ws, pid, Fk.evDay()), mtaNames(ws, pid), col);
  if (form.source === 'ev') return evSvg(evCurve(ws, pid, Fk.evDay()), col);
  if (form.layout === 'chart') return curveSvg(costCurve(ws, pid), col);
  // V141 (Enrico 14:58): Portfolios im Aussehen der Eisenhower-Matrix
  if (form.layout === 'portfolio' && p) return form.filter === 'sh' ? shPortfolioSvg(p, portfolioOf(p), undefined, true) : envPortfolioSvg(p, portfolioOf(p), undefined, true);
  return '';
}

// ---------------------------------------------------------------- Bericht

/** Projektbericht als HTML-Dokument; `version` z. B. App-Version oder Berichtsstand, `day` Stichtag. */
/** V144 (F-238 S6): Unterschriften eines Projekts – Steckbrief (2.1), Arbeitspaketbeschreibung (8.3), AP-Statusbericht (12.1). */
export interface ReportSign {
  label: string;
  name?: string;
  date?: string;
  ref?: string;
}
/** V145: Name der Projektleitung aus der Rolle „lead“ (Organigramm) – für die Freigabe-Zeilen ohne eigenes Namensfeld. */
export const leadName = (ws: Workspace, p: Project): string | undefined => personById(ws, rolesOf(p).find((x) => x.id === 'lead')?.person)?.name || undefined;
const ownerName = (ws: Workspace, noteId?: string): string | undefined => {
  const n = noteId ? (ws.notes ?? []).find((x) => x.id === noteId) : undefined;
  return (n?.assignee && personById(ws, n.assignee)?.name) || undefined;
};
export function reportSigns(ws: Workspace, p: Project, f: FormDef, rowId?: string): ReportSign[] {
  if (f.source === 'charter') {
    const c = p.charter ?? {};
    return [
      { label: 'Unterschrift Auftraggeber', name: c.signAg, date: c.releaseAg, ref: c.inkAg },
      { label: 'Unterschrift Projektleitung', name: c.signPl, date: c.releasePl, ref: c.inkPl },
    ];
  }
  if (f.source === 'wp' && rowId) {
    const n = (ws.notes ?? []).find((x) => x.id === rowId);
    const w = n?.wp ?? {};
    return [
      { label: 'Unterschrift AP-Verantwortlich', name: ownerName(ws, rowId), date: w.releaseOwner, ref: w.inkOwner },
      { label: 'Unterschrift Projektleitung', name: leadName(ws, p), date: w.releasePl, ref: w.inkPl },
    ];
  }
  if (f.source === 'reports' && rowId) {
    const r = (p.reports ?? []).find((x) => x.id === rowId);
    return r ? [{ label: 'Unterschrift Projektleitung', name: leadName(ws, p), date: r.date, ref: r.inkPl }] : [];
  }
  if (f.source === 'wpReports' && rowId) {
    const r = (p.wpReports ?? []).find((x) => x.id === rowId);
    if (!r) return [];
    return [
      { label: 'Unterschrift AP-Verantwortlich', name: ownerName(ws, r.wp), date: r.date, ref: r.inkOwner },
      { label: 'Unterschrift Projektleitung', name: leadName(ws, p), date: r.date, ref: r.inkPl },
    ];
  }
  // V217 (F-104): Sprint-Bericht – Product Owner, Retrospektive – Scrum Master (Name aus der Rolle, Datum = Abschluss bzw. Ende)
  if (f.source === 'sprints' && rowId) {
    const s = (p.sprints ?? []).find((x) => x.id === rowId);
    const g = SPRINT_SIGN[f.id as keyof typeof SPRINT_SIGN];
    if (!s || !g) return [];
    const name = personById(ws, rolesOf(p).find((x) => x.id === g.role)?.person)?.name;
    const date = s.closed ? new Date(s.closed.at).toISOString().slice(0, 10) : s.end;
    return [{ label: g.label, name, date, ref: s[g.key] }];
  }
  // V148: Projektabschluss – Abnahme durch den Auftraggeber und Projektleitung (wie die Freigabe im Steckbrief)
  if (f.source === 'close') {
    const c = p.close ?? {};
    return [
      { label: 'Abnahme Auftraggeber', name: c.acceptedBy, date: c.acceptedOn },
      { label: 'Unterschrift Projektleitung', name: leadName(ws, p), date: c.date },
    ];
  }
  return [];
}
/** Alle Tinten-Schlüssel, die der Bericht eines Projekts braucht (zum Vorladen aus dem Gerätespeicher). */
export function reportInkRefs(ws: Workspace, pid: string): string[] {
  const p = projectById(ws, pid);
  if (!p) return [];
  const out = new Set<string>();
  const add = (l: ReportSign[]) => l.forEach((g) => g.ref && out.add(g.ref));
  for (const f of Fk.templateOf(ws, p).forms) {
    // V268: Tinte des Unterschriftsblocks unter einem Blatt
    const own = f.sign ? p.texts?.[Fk.signKey(f.id, 'ink')] : undefined;
    if (own) out.add(own);
    if (f.source === 'charter') add(reportSigns(ws, p, f));
    else if (f.source === 'wp' || f.source === 'wpReports' || f.source === 'reports' || f.source === 'sprints') for (const r of Fk.rowsOf(ws, pid, f)) add(reportSigns(ws, p, f, r.id));
  }
  return [...out];
}
/** Freigabe-Zeile: Tinte (SVG) bzw. Name in Schreibschrift über der Linie, darunter Rolle und Datum. */
export function signRowHtml(signs: ReportSign[], inks?: ReadonlyMap<string, string>): string {
  if (!signs.length) return '';
  const one = (g: ReportSign) => {
    const svg = g.ref ? inks?.get(g.ref) : undefined;
    const top = svg
      ? `<img class="sign__ink" alt="${esc(`${g.label}${g.name ? ` (${g.name})` : ''}`)}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`
      : g.name
        ? `<span class="sign__name">${esc(g.name)}</span>`
        : '<span class="sign__blank"></span>';
    return `<div class="sign">${top}${svg && g.name ? `<span class="sign__who">${esc(g.name)}</span>` : ''}<div class="sign__line">${esc([g.date ? dmy(g.date) : 'Datum', g.label].join(', '))}</div></div>`;
  };
  return `<tr class="release"><th scope="row">Freigabe</th><td><div class="signs">${signs.map(one).join('')}</div></td></tr>`;
}

/** V152: Bild-Schlüssel der Meldungen am Projekt (Anlage A) – zum Vorladen aus dem Gerätespeicher. */
export function reportPicRefs(ws: Workspace, pid: string): string[] {
  const out = Fb.feedbackOf(ws)
    .filter((f) => f.project === pid)
    .flatMap((f) => f.pics ?? []);
  // V154 (F-232 P12): Bilder in den Feldern der Blätter und das Logo (nur Bilder – PDF, Ton, Video bleiben Verweis)
  const p = projectById(ws, pid);
  const own = JSON.stringify([p, Fb.feedbackOf(ws).filter((f) => f.project === pid), (ws.decisions ?? []).filter((d) => d.projectId === pid)]);
  for (const m of own.matchAll(/es-img:([A-Za-z0-9_-]+)/g)) out.push(m[1]);
  return [...new Set(out)];
}

const BAND_BOX: Record<keyof PrintBands, string> = { tl: 'top-left', tc: 'top-center', tr: 'top-right', bl: 'bottom-left', bc: 'bottom-center', br: 'bottom-right' };
/**
 * V247 (F-265): @page-Regeln aus den sechs Feldern – Texte, Seitenzähler, Logo (laufendes Element, nur mit Paged.js).
 * Ein Feld mit {Logo} zeigt nur das Logo; ohne Logo den übrigen Text. Deckblatt (erste Seite) ohne Kopf/Fuß, außer `cover`.
 */
export function bandsCss(b: PrintBands, vals: Partial<Record<PrintToken, string>>, logo: boolean, cover: boolean): string {
  const boxes = PRINT_BANDS.map((k) => {
    const parts = fillBand(b[k], vals, logo);
    const top = k[0] === 't';
    const font = `font: 9pt sans-serif; color: ${top ? '#555' : '#888'};`;
    if (parts.some((x) => 'logo' in x)) return `@${BAND_BOX[k]} { content: element(pagelogo); vertical-align: ${top ? 'bottom' : 'top'}; text-align: ${k[1] === 'l' ? 'left' : k[1] === 'c' ? 'center' : 'right'}; }`;
    if (!parts.length) return '';
    const content = parts.map((x) => ('text' in x ? `"${cssText(x.text)}"` : 'counter' in x ? `counter(${x.counter})` : '')).join(' ');
    return `@${BAND_BOX[k]} { content: ${content}; ${font} }`;
  }).filter(Boolean);
  const first = cover ? '' : `\n@page :first { ${PRINT_BANDS.map((k) => `@${BAND_BOX[k]} { content: none; }`).join(' ')} }`;
  return `@page { size: A4; margin: 22mm 16mm 20mm;\n  ${boxes.join('\n  ')} }${first}`;
}

export function reportHtml(ws: Workspace, pid: string, o: { version?: string; day: string; inks?: ReadonlyMap<string, string>; base?: string; pics?: ReadonlyMap<string, string>; paged?: string; noGloss?: boolean }): string {
  const p = projectById(ws, pid);
  if (!p) return '';
  const tpl = Fk.templateOf(ws, p);
  const no = p.charter?.no ?? '';
  const head = [no, p.name].filter(Boolean).join(' · ');
  const st = projectStatus(ws, pid, o.day);
  const logo = logoId(p.charter?.logo);
  const logoUrl = logo ? o.pics?.get(logo) : undefined;
  const logoOk = !!logoUrl && layoutOf(p).printLogo && /^data:image\//.test(logoUrl);
  // V158: Logo oben rechts auf jeder Seite wie im Report (laufendes Element – nur mit Paged.js, sonst nur auf dem Deckblatt)
  const runLogo = logoOk && !!o.paged;
  // V247 (F-265): Kopf- und Fußzeile aus sechs Feldern mit Platzhaltern (Layout-Vorlage › Druck), leer = nichts
  const lay = layoutOf(p);
  const vals = { Projektnummer: no, Projekt: p.name, Auftraggeber: p.charter?.client ?? '', Projektleitung: leadName(ws, p) ?? '', Vorlage: tpl.name, Stand: dmy(o.day), Version: String(docVersion(p) ?? o.version ?? '1') };
  const pageCss = bandsCss(bandsOf(lay), vals, runLogo, lay.printCover);
  const out: string[] = [];
  out.push(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${esc(`Projektbericht ${head}`)}</title><style>
${pageCss}
body { font: 10.5pt/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1b1b1b; margin: 0; }
h1 { font-size: 20pt; margin: 0 0 4pt; } h2 { font-size: 13pt; margin: 18pt 0 6pt; border-bottom: 1px solid #999; padding-bottom: 2pt; break-after: avoid; }
h3 { font-size: 11pt; margin: 10pt 0 4pt; break-after: avoid; }
.meta { color: #555; margin: 0 0 12pt; } .icb { color: #666; font-weight: normal; font-size: 9pt; } .sub { color: #555; font-style: italic; margin: -4pt 0 10pt; }
.calc { display: block; color: #666; font-style: italic; font-weight: normal; font-size: 8.5pt; } .over { color: #d00000; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 8pt; font-size: 9pt; table-layout: fixed; } th, td { border: 1px solid #bbb; padding: 3pt 4pt; vertical-align: top; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; hyphens: none; -webkit-hyphens: none; }
@page wide { size: A4 landscape; margin: 18mm 14mm 16mm; }
figure.figpart { break-inside: avoid; } .pg-break { break-before: page; } #f-charter { break-before: page; } #f-charter + section { break-before: page; } .keep { break-inside: avoid; } figure.figpart + figure.figpart { break-before: page; }
${o.paged ? 'section.wide table { font-size: 7.5pt; } section.wide th, section.wide td { padding: 2pt 2.5pt; }' : 'section.wide { page: wide; }'} #an-fb, #an-dc { break-before: page; } .annex__item { break-before: page; break-inside: avoid; } h2 + .annex__item { break-before: auto; } tr.annex__sec th { background: #d9d9d9; } .annex__pics { display: flex; flex-wrap: wrap; gap: 6px; } .annex__pics figure { margin: 0; break-inside: avoid; } .annex__pics img { display: block; max-width: 100%; max-height: 8cm; border: 1px solid #bbb; } .annex__pics figcaption { font-size: 8pt; color: #555; } ${o.paged ? '' : 'section.wide table { font-size: 8pt; }'}
/* F-266 (V246): Paged.js kennt nur ein Seitenformat – breite Formulare bleiben dort hochkant (sonst rechts abgeschnitten) */
th { background: #eee; } thead { display: table-header-group; } tr { break-inside: avoid; } .nw { white-space: nowrap; } .tcont { color: #555; font-size: 8.5pt; font-style: italic; margin: 6pt 0 2pt; break-after: avoid; }
table.kv th { width: 34%; } .empty { color: #777; font-style: italic; } .cover { break-after: page; } section { break-inside: auto; }
.sum td { font-weight: bold; } .band td { font-weight: bold; background: #ececec; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
.signs { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12pt; } .sign { display: flex; flex-direction: column; justify-content: flex-end; min-height: 40pt; }
.sign__ink { height: 34pt; width: auto; align-self: flex-start; } .sign__name { font: 16pt "Segoe Script", "Brush Script MT", "Snell Roundhand", cursive; color: #1b2f8a; }
table.wpsheet { border: 2px solid #111; break-inside: avoid; } table.kv.wpsheet th { width: auto; background: #d9d9d9; } table.wpsheet col.wpsheet__l { width: 17%; } table.wpsheet th.wpsheet__head { background: #8a8a8a; color: #fff; font-size: 18pt; vertical-align: middle; padding-left: 12pt; } table.wpsheet td.sheethead__qr { padding: 3pt; background: #fff; } table.wpsheet td.sheethead__qr svg { display: block; width: 74pt; height: 74pt; }
table.charter > tbody > tr > th { width: 26%; } .charterbox { break-inside: avoid; } .charterbox table { font-size: 8.5pt; line-height: 1.25; margin-bottom: 2pt; } .charterbox th, .charterbox td { padding: 1.5pt 3pt; } .charterbox .grid th, .charterbox .grid td { padding: 1pt 3pt; } .charterbox .calc { font-size: 7.5pt; } .charterbox .sign { min-height: 30pt; } .charterbox .sign__ink { height: 24pt; } .charterbox .meta { margin: 0 0 6pt; } table.charter td.sub { padding: 0; } table.charter .grid { margin: 0; border: 0; } table.charter .grid th { background: #f6f6f6; font-weight: normal; } table.charter .grid.rows th { width: 34%; } td.is-strong { font-weight: bold; }
.sheetqr { float: right; position: relative; background: #fff; width: 92pt; margin: 0 0 4pt 10pt; display: flex; flex-direction: column; align-items: flex-end; gap: 1pt; color: #666; text-decoration: none; break-inside: avoid; } .sheetqr svg { display: block; width: 46pt; height: 46pt; } .sheetqr__url { font-size: 6pt; line-height: 1.2; text-align: right; overflow-wrap: anywhere; } .sheetqr--cover { float: none; margin: 14pt 0 0 auto; }
.sign__who { font-size: 8.5pt; } .formsign { margin-top: 18pt; break-inside: avoid; } .sign__at { font-size: 10pt; min-height: 14pt; } .sign__line { border-top: 1px solid #999; font-size: 8pt; color: #555; padding-top: 1pt; } tr.release td { white-space: normal; } figure { margin: 6pt 0; break-inside: avoid; } img.fig { display: block; width: 100%; height: auto; max-height: 215mm; object-fit: contain; } ${o.paged ? '' : 'section.wide img.fig { max-height: 150mm; }'} section figure.figpart img.fig { max-height: 215mm; }
.logo { float: right; max-height: 22mm; max-width: 50mm; }
.cover--own { display: flex; flex-direction: column; min-height: 240mm; } .cover__logo { display: block; margin: 0 auto 4pt; max-height: 34mm; max-width: 150mm; } .cover__title { text-align: center; font-size: 26pt; margin: 2pt 0; } .cover__sub { text-align: center; font-size: 14pt; margin: 0 0 6pt; padding-top: 4pt; border-top: 2px solid #5a130c; color: #333; }
.cover__pic { flex: 1; display: flex; align-items: center; justify-content: center; text-align: center; white-space: pre-wrap; } .cover__pic figure.media img { max-height: 140mm; max-width: 150mm; border: 0; } .cover__pic figure.media figcaption { display: none; }
table.cover__kv { width: auto; border: 0; margin: 10pt 0 0; font-size: 9.5pt; } table.cover__kv th, table.cover__kv td { border: 0; background: none; padding: 1.5pt 18pt 1.5pt 0; font-weight: bold; } .pagelogo { position: running(pagelogo); text-align: right; } .pagelogo img { max-height: 13mm; max-width: 40mm; } figure.media { display: inline-block; margin: 3pt 6pt 3pt 0; vertical-align: top; } figure.media img { display: block; max-width: 100%; max-height: 7cm; border: 1px solid #bbb; } figure.media figcaption { font-size: 8pt; color: #555; } .media--file, .media--missing { display: inline-block; font-size: 8.5pt; color: #555; }
@media screen { body:not(.paged) { max-width: 900px; margin: 24px auto; padding: 0 16px; } .bar { position: sticky; top: 0; background: #fff; padding: 8px 0; border-bottom: 1px solid #ddd; } }
@media print { .bar { display: none; } }
nav.toc { break-after: page; } nav.toc h2 { border: 0; font-size: 15pt; margin: 0 0 8pt; color: #1b1b1b; }
.toc ol { list-style: none; margin: 0; padding: 0; } .toc li { margin: 0; } .toc a { display: flex; align-items: baseline; gap: 4pt; color: inherit; text-decoration: none; padding: 0.7pt 0; }
.toc__no { flex: none; min-width: 2.6em; } .toc__t { flex: 0 1 auto; } .toc__dots { flex: 1 1 1.5em; } .toc__pg { flex: none; min-width: 1.6em; text-align: right; }
h2.chap { font-size: 15pt; color: var(--toc-head, #a3141b); border-bottom: 0; margin: 20pt 0 4pt; } .tcap { margin: 8pt 0 2pt; break-after: avoid; } .vz .toc a { font-size: 9.5pt; font-weight: normal; }
.toc__main > a { font-weight: bold; color: var(--toc-head, #a3141b); font-size: 10pt; margin-top: 2pt; } .toc__sub > a { font-size: 9pt; font-weight: 600; color: #333; } .toc__sub .toc__no { color: #6b6b6b; padding-left: 0; }
.paged .toc__dots { border-bottom: 1.4px dotted currentColor; transform: translateY(-3pt); }
${ABBREV_CSS}
${layoutCss(p)}</style>${BACK_SCRIPT}${o.paged ? pagedScript(o.paged) : ''}</head><body${o.paged ? ' class="paged"' : ''}>`);
  // V156: mit Paged.js steht der Knopf außerhalb der Seiten (wird nach dem Aufteilen eingefügt)
  if (!o.paged) out.push(`<div class="bar"><button type="button" onclick="window.print()">Drucken bzw. als PDF sichern</button></div>`);
  if (runLogo) out.push(`<div class="pagelogo"><img src="${esc(logoUrl!)}" alt=""></div>`);
  // V204: Deckblatt aus dem Formular „Deckblatt“ wie Seite 1 im Report – sonst wie bisher mit Kennzahlen
  const ch = p.charter ?? {};
  const own = !!(ch.coverSub || ch.coverPic || ch.author || ch.basis || ch.submitted);
  if (own) {
    out.push(`<div class="cover cover--own">${logoOk ? `<img class="cover__logo" src="${esc(logoUrl!)}" alt="Logo">` : ''}<h1 class="cover__title">${esc(p.name)}</h1>${ch.coverSub ? `<p class="cover__sub">${esc(ch.coverSub)}</p>` : ''}`);
    out.push(`<div class="cover__pic">${ch.coverPic ? esc(ch.coverPic) : ''}</div><table class="cover__kv"><tbody>`);
    const row = (k: string, v?: string) => v && out.push(`<tr><th scope="row">${esc(k)}:</th><td>${esc(v)}</td></tr>`);
    row('Verfasser', ch.author);
    row('Report erstellt gemäß', ch.basis);
    row('Vorgelegt am', ch.submitted ? dmy(ch.submitted) : '');
    out.push(`</tbody></table>`);
    if (o.base) out.push(sheetQr(projectLinkUrl(o.base, { project: p.id }), `Projekt ${p.name}`).replace('class="sheetqr"', 'class="sheetqr sheetqr--cover"'));
    out.push(`</div>`);
  } else {
  out.push(`<div class="cover">${logoOk ? `<img class="logo" src="${esc(logoUrl!)}" alt="Logo">` : ''}<h1>Projektbericht ${esc(p.name)}</h1><p class="meta">${esc([no ? `Projektnummer ${no}` : '', p.charter?.client ? `Auftraggeber ${p.charter.client}` : '', `Stand ${dmy(o.day)}`].filter(Boolean).join(' · '))}</p>`);
  out.push(`<table class="kv"><tbody>`);
  const kv = (k: string, v: string) => v && out.push(`<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`);
  kv('Projektzeitraum', [p.start ? dmy(p.start) : '', p.end ? dmy(p.end) : ''].filter(Boolean).join(' – '));
  kv('Budget', p.budget !== undefined ? eur(p.budget) : '');
  kv('Plan-Aufwand / Ist', `${st.planHours.toLocaleString('de-DE')} Ph / ${st.actHours.toLocaleString('de-DE')} Ph`);
  kv('Plan-Kosten / Ist', `${eur(st.planCost)} / ${eur(st.actCost)}`);
  kv('Fortschritt Leistung', `${st.progWork} %`);
  kv('Arbeitspakete', `${st.done} erledigt · ${st.doing} laufend · ${st.open} offen`);
  kv('Vorlage', tpl.name);
  out.push(`</tbody></table>`);
  // V201 (F-211): Deckblatt mit QR-Code zum Projekt in E-Sources
  if (o.base) out.push(sheetQr(projectLinkUrl(o.base, { project: p.id }), `Projekt ${p.name}`).replace('class="sheetqr"', 'class="sheetqr sheetqr--cover"'));
  out.push(`</div>`);
  }
  const annex = annexSheets(ws, p, o.pics);
  const annexToc = [...(p.annexes ?? []).filter((a) => a.form && tpl.forms.some((x) => x.id === a.form)).map((a) => ({ id: `a-${a.id}`, name: `${a.code ? `${a.code}: ` : ''}${a.title}` })), ...annex.toc];
  // V270 (Doc V225 R10): Hauptkapitel und Unterkapitel wie im Report – dieselbe Regel wie das Inhaltsverzeichnis
  const heads = reportHeads(tpl, tpl.forms);
  const body: string[] = [];
  // F-243 (V177): das Abkürzungsverzeichnis steht nach allen Anlagen (A2) – es wird erst am Ende aus dem fertigen Text gebaut
  for (const f of tpl.forms) if (f.source !== 'abbrevs' && f.id !== 'cover') body.push(formSection(ws, p, f, o.inks, o.base, !!o.paged, heads.get(f.id)));
  // F-234 D7 (V137): Kapitel als Anlage einreihen (z. B. Zentraltabelle der Kosten)
  for (const a of p.annexes ?? []) {
    const f = a.form ? tpl.forms.find((x) => x.id === a.form) : undefined;
    if (!f) continue;
    // V270 (R10): Inhalte einer Anlage zählen nicht als Tabelle/Abbildung – die Anlage selbst steht im Anlagenverzeichnis
    body.push(formSection(ws, p, f, o.inks, o.base, !!o.paged).replace(/ data-cap="(abb\+?|tab)"/g, '').replace(/<h2>[\s\S]*?<\/h2>/, `<h2>${esc(`${a.code ? `${a.code}: ` : ''}${a.title}`)} <span class="icb">${esc(`${f.chapter} ${f.name}`)}</span></h2>`).replace(/id="f-[^"]*"/, `id="a-${esc(a.id)}"`));
  }
  // V149 (F-232 P9): Problemstellungen und Entscheidungsvorlagen als Anlage – je Blatt eine Seite wie am Bildschirm
  body.push(annex.html);
  const gl = tpl.forms.find((f) => f.source === 'abbrevs');
  // V270: Hauptkapitel des Glossars (18. Anhang) steht vor ihm
  const glChap = gl ? heads.get(gl.id)?.chap : undefined;
  if (glChap) body.push(`<h2 class="chap">${esc(glChap)}</h2>`);
  // V270 (R10): „Tabelle n“ / „Abbildung n“ durchzählen; daraus die Verzeichnisse nach dem Glossar
  const num = numberCaptions(body.join('\n'));
  const lists = captionLists(gl?.chapter ?? '', num.figs, num.tabs, annexToc);
  // V156 (F-232 P13, Doc „Seitenzahlen im Druck-Inhaltsverzeichnis“): Inhalt auf eigener Seite wie Seite 2 im Report
  out.push(tocHtml(tpl, tpl.forms.filter((f) => f.id !== 'cover'), annexToc, lists.toc));
  out.push(num.html);
  out.push(`</body></html>`);
  // V154 (F-232 P12): Verweise auf Medien in den Feldern als Bild bzw. Anlage-Zeile
  const html = embedMedia(out.join('\n'), o.pics);
  // F-243 (V177): Abkürzungsverzeichnis anhängen und jede Abkürzung im Text dorthin verlinken (auch im PDF klickbar)
  const done = gl && !o.noGloss ? withGlossary(html, p, gl.chapter) : html;
  const at = done.lastIndexOf('</body>');
  // A445: ohne Paged.js misst der Bericht seine Tabellen gleich beim Öffnen nach (keine geteilten Wörter)
  const fit = o.paged || o.noGloss ? '' : FIT_PLAIN;
  return at < 0 ? done + lists.html + fit : `${done.slice(0, at)}${lists.html}${fit}\n${done.slice(at)}`;
}
/** V179 (F-243): Zeilen des Abkürzungsverzeichnisses, wie der Bericht sie heute bauen würde – für Formular 17.1. */
export function reportGlossRows(ws: Workspace, pid: string, day: string): GlossRow[] {
  const p = ws.projects?.find((x) => x.id === pid);
  // vor dem Verlinken (verlinkte Kürzel zählen beim Suchen nicht mehr mit)
  return p ? glossaryRowsOf(reportHtml(ws, pid, { day, noGloss: true }), p) : [];
}
/** V146 (F-232 P10): Version in der Fußzeile wie im Report („Version 1“) – aus 6.4 Dokumentation der Eintrag „Projektbericht“
 *  bzw. „Report“ (Titel oder Art), sonst die Version von E-Sources. */
export function docVersion(p: Project): string | undefined {
  const d = (p.docs ?? []).find((x) => /projektbericht|report/i.test(`${x.title} ${x.kind ?? ''}`) && x.version?.trim());
  return d?.version?.trim().replace(/^v(ersion)?\s*/i, '') || undefined;
}
const cssText = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');

/** Datumsfelder, die in der Freigabe-Zeile unter der Unterschrift stehen (nicht doppelt als eigene Zeile). */
const SIGN_DATES = new Set(['charter:releaseAg', 'charter:releasePl', 'wp:releasePl', 'wp:releaseOwner', 'close:acceptedBy', 'close:acceptedOn']);
/** V148: Blätter, die alle Felder des Eintrags schon zeigen (Abb. 15) – darunter keine zweite Feldliste, nur eigene Felder. */
/** V248: Spalten, die eine Zeile kennzeichnen (Code, Bezeichnung, Name) – bleiben beim Teilen einer Tabelle in jedem Teil */
const KEY_COLS = new Set(['code', 'no', 'title', 'name', 'stakeholder']);
const SHEET_HAS_ALL = new Set(['wpReport', 'statusReport', 'sprintReport', 'retro']);
/** V149: Blätter, die einen Teil der Felder zeigen (Belbin: Person und Punkte; Nachrichtenquadrat: Anlass als Überschrift,
 *  Nachricht, Reaktion und die acht Seiten) – darunter stehen nur die übrigen Felder. */
const SHEET_SHOWS: Record<string, ReadonlySet<string>> = {
  belbin: new Set(['person', ...BELBIN]),
  square: new Set(['topic', 'message', 'reaction', 'sFact', 'rFact', 'sSelf', 'rSelf', 'sRel', 'rRel', 'sAppeal', 'rAppeal']),
};

/** V268 (F-253 Schritt 5, Doc V225 R7): Unterschriftsblock eines Blatts – Ort und Datum, daneben Tinte bzw. Name in
 *  Schreibschrift über der Linie; leere Felder bleiben als Linie zum Ausfüllen von Hand. */
export function formSignHtml(p: Pick<Project, 'texts'>, f: Pick<FormDef, 'id' | 'sign'>, inks?: ReadonlyMap<string, string>): string {
  if (!f.sign) return '';
  const get = (part: Fk.SignPart) => p.texts?.[Fk.signKey(f.id, part)]?.trim() ?? '';
  const place = get('place');
  const date = get('date');
  const name = get('name');
  const ref = get('ink');
  const svg = ref ? inks?.get(ref) : undefined;
  const top = svg
    ? `<img class="sign__ink" alt="${esc(`${f.sign.label}${name ? ` (${name})` : ''}`)}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`
    : name
      ? `<span class="sign__name">${esc(name)}</span>`
      : '<span class="sign__blank"></span>';
  const at = [place, date ? dmy(date) : ''].filter(Boolean).join(', ');
  return `<div class="signs formsign"><div class="sign"><span class="sign__at">${esc(at)}</span><div class="sign__line">Ort, Datum</div></div><div class="sign">${top}${svg && name ? `<span class="sign__who">${esc(name)}</span>` : ''}<div class="sign__line">${esc(f.sign.label)}</div></div></div>`;
}

/** V267 (F-253 Schritt 5): Erläuterung eines Blatts als eigener Absatz mit Zwischenüberschrift; leer → nichts. */
export function reportNote(text: string | undefined, label: string): string {
  const t = splitMedia(text ?? '').text.trim();
  if (!t) return '';
  return `<div class="note">${label ? `<h3>${esc(label)}</h3>` : ''}${t.split(/\n{2,}/).map((x) => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
}

/** V147 (F-232): Kapitel 2.1 im Bericht in der Anordnung von Abbildung 3 – dieselben Werte wie das Blatt
 *  (`charterView`); eigene Felder der Vorlage vor der Freigabe, Ergänzungen nach ICB4 als Abschnitt darunter. */
export function charterHtml(ws: Workspace, p: Project, f: FormDef, cols: Fk.FormCol[], inks?: ReadonlyMap<string, string>): string {
  const c = p.charter ?? {};
  const v = charterView(ws, p);
  const shown = new Set(cols.map((x) => x.key));
  const txt = (x?: string | number) => (x === undefined || x === null ? '' : esc(String(x)));
  const num = (x?: number, unit = '€') => (x === undefined ? '' : `${x.toLocaleString('de-DE', { maximumFractionDigits: 2 })} ${unit}`);
  const row = (k: string, val: string, strong = false) => `<tr><th scope="row">${esc(k)}</th><td${strong ? ' class="is-strong"' : ''}>${val}</td></tr>`;
  const sub = (k: string, inner: string) => `<tr class="block"><th scope="row">${esc(k)}</th><td class="sub">${inner}</td></tr>`;
  const pairs = (list: [string, string][]) => `<table class="grid rows"><tbody>${list.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td class="is-strong">${b}</td></tr>`).join('')}</tbody></table>`;
  // F-266 (V246): das Blatt steht zusammen auf einer Seite (kompakter Satz, siehe CSS .charterbox)
  const out: string[] = ['<div class="charterbox"><table class="kv charter"><tbody>'];
  out.push(row('Projekttitel', txt(p.name), true));
  out.push(row('Projektnummer', txt(c.no), true));
  out.push(row('AG extern/Kunde', v.clientIn ? 'n/v' : txt(v.client) || 'n/v'));
  out.push(row('AG intern', v.clientIn ? txt(v.client) || 'n/v' : 'n/v'));
  out.push(row('Projektleiter/in', txt(v.lead)));
  out.push(row('Projektart', txt(c.kind)));
  out.push(row('Oberziel', txt(p.brief?.goal)));
  out.push(row('Hauptziele/ Kurzbeschreibung Projektinhalt', txt(c.main), true));
  out.push(row('Angestrebter Nutzen', txt(c.benefit)));
  const miles = v.fixed.length ? v.fixed.map((m) => esc([m.title, m.due ? dmy(m.due) : ''].filter(Boolean).join(' '))).join('<br>') : '';
  out.push(sub('Termine', `<table class="grid"><thead><tr><th scope="col">Starttermin</th><th scope="col">Endtermin</th><th scope="col">Fixierte Meilensteine</th><th scope="col">Gesamtdauer</th></tr></thead><tbody><tr><td class="is-strong">${v.start ? dmy(v.start) : ''}${v.datesFrom.start === 'gantt' ? '<span class="calc">aus dem Gantt</span>' : ''}</td><td class="is-strong">${v.end ? dmy(v.end) : ''}${v.datesFrom.end === 'gantt' ? '<span class="calc">aus dem Gantt</span>' : ''}</td><td class="is-strong">${miles}</td><td class="is-strong">${v.months !== undefined ? `${v.months} ${v.months === 1 ? 'Monat' : 'Monate'}<span class="calc">${v.datesFrom.start === 'gantt' || v.datesFrom.end === 'gantt' ? 'gerechnet aus dem Gantt' : 'gerechnet aus Start und Ende'}</span>` : ''}</td></tr></tbody></table>`));
  const plan: [string, string][] = v.planHours > 0 || v.planCost > 0 ? [['Plan aus den Arbeitspaketen', `${num(v.planHours, 'Ph')} · ${num(v.planCost)}<span class="calc">gerechnet</span>`]] : [];
  out.push(sub('Kapazitätsaufwand', pairs([['Eigenaufwand (ph)', num(c.ownEffort, 'Ph')], ['Fremdaufwand (€)', num(c.extEffort)], ...plan])));
  out.push(row('Budget insgesamt', num(p.budget), true));
  const costs: [string, string][] = [['PM-Kosten', num(c.costPm)], ['Personalkosten allg.', num(c.costStaff)], ['Sachkosten allg.', num(c.costMaterial)]];
  if (v.costSum) costs.push(['Summe (gerechnet)', `${v.over ? '<span class="over">' : ''}${num(v.costSum)}${v.rest !== undefined ? ` · mit Rücklage ${num(Math.abs(v.rest))} ${v.over ? 'über' : 'unter'} Budget` : ''}${v.over ? '</span>' : ''}<span class="calc">gerechnet aus PM-, Personal- und Sachkosten</span>`]);
  out.push(sub('Kosten €', pairs(costs)));
  out.push(sub('Risikorücklage €', pairs([[v.reservePct !== undefined ? `${v.reservePct.toLocaleString('de-DE')} % vom Budget` : '% vom Budget', num(c.reserve)]])));
  out.push(sub('Projektbeteiligte', pairs([['Fachteam', txt(c.team)], ['Lenkungsausschuss', txt(c.steering)], ['Externe Dienstleister', txt(c.vendors)], ['Weitere wichtige SH', txt(c.others)]])));
  out.push(row('Berichterstattung', txt(c.reporting)));
  out.push(row('Mögliche Störungen/Risiken', `${esc(v.risks.join('; '))}${v.riskCount ? `<span class="calc">${esc(`Risikowert gesamt ${v.riskSum} (W × A aus ${v.riskCount} offenen Risiken${v.riskHigh ? `, davon ${v.riskHigh} hoch` : ''})`)}</span>` : ''}`));
  out.push(row('Besonderheiten', txt(c.special)));
  // eigene Felder der Vorlage bzw. des Projekts – vor der Freigabe wie eine weitere Zeile des Blatts
  for (const x of cols) if (x.custom) out.push(row(x.label, esc(displayValue(ws, p, x, Fk.cellValue(ws, p.id, f, p.id, x.key)))));
  out.push(signRowHtml(reportSigns(ws, p, f), inks));
  out.push('</tbody></table><p class="meta" data-cap="abb">' + esc(f.caption ?? `Formular: ${f.name}`) + '</p></div>');
  // Ergänzungen nach ICB4 (nicht auf dem Blatt des Reports) – nur ausgefüllte Felder
  const extras = CHARTER_EXTRAS.filter((k) => shown.has(k)).map((k) => cols.find((x) => x.key === k)!).map((x) => [x.label, displayValue(ws, p, x, Fk.cellValue(ws, p.id, f, p.id, x.key))] as const).filter(([, val]) => val);
  // V247 (Enrico 19:56): Ergänzungen als ein Block – auf der Seite des Steckbriefs, wenn sie passen, sonst ganz auf der nächsten
  if (extras.length) out.push(`<div class="keep charter__extras"><h3>Ergänzungen nach ICB4 <span class="icb">4.3.1 · 4.5.1</span></h3><table class="kv"><tbody>${extras.map(([k, val]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(val)}</td></tr>`).join('')}</tbody></table></div>`);
  return out.join('');
}

/** V148 (F-232, Abgleich 8.3 mit dem Report): Arbeitspaketbeschreibung wie Abbildung 11 – vier Spalten (Bezeichnung grau,
 *  Wert), Paare nebeneinander, Chancen/Risiken neben Start/Ende/Dauer, Personal neben Sachmittel, Anlagen neben
 *  Fortschrittsmessung, unten die Freigabe „Datum, Unterschrift PL“ links und „Unterschrift AP-V“ rechts. Dieselben
 *  Werte wie das Blatt (`wpView`); „Ziel und Inhalt“ und eigene Felder als Ergänzung darunter. */
export function wpSheetHtml(ws: Workspace, p: Project, f: FormDef, cols: Fk.FormCol[], rowId: string, inks?: ReadonlyMap<string, string>, base?: string, title = ''): string {
  const v = wpView(ws, p, rowId);
  const val = (k: string) => { const c = cols.find((x) => x.key === k); return c ? displayValue(ws, p, c, Fk.cellValue(ws, p.id, f, rowId, k)) : ''; };
  const t = (s: string) => esc(s);
  const lines = (l: string[]) => l.map(esc).join('<br>');
  const th = (k: string, rows = 1) => `<th scope="row"${rows > 1 ? ` rowspan="${rows}"` : ''}>${esc(k)}</th>`;
  const td = (x: string, span = 1, rows = 1) => `<td${span > 1 ? ` colspan="${span}"` : ''}${rows > 1 ? ` rowspan="${rows}"` : ''}>${x}</td>`;
  const out: string[] = [];
  const link = base ? projectLinkUrl(base, { project: p.id, form: f.id, row: rowId }) : '';
  out.push('<table class="kv wpsheet"><colgroup><col class="wpsheet__l"><col><col class="wpsheet__l"><col></colgroup><tbody><tr>');
  out.push(link ? `<td class="sheethead__qr"><a href="${esc(link)}">${qrSvg(link, 74, `QR-Code: ${title} in E-Sources öffnen`)}</a></td><th scope="col" colspan="3" class="wpsheet__head">${esc(f.name)}</th>` : `<th scope="col" colspan="4" class="wpsheet__head">${esc(f.name)}</th>`);
  out.push('</tr>');
  out.push(`<tr>${th('AP Bezeichnung')}${td(t(val('title')))}${th('AP.Nr. (PSP CODE)')}${td(t(val('code')))}</tr>`);
  out.push(`<tr>${th('Projektname')}${td(t(v.project))}${th('Projekt.Nr.')}${td(t(v.projectNo))}</tr>`);
  out.push(`<tr>${th('Teilaufgabe')}${td(t(v.part))}${th('Phase')}${td(t(v.phase))}</tr>`);
  out.push(`<tr>${th('Projektleiter')}${td(t(v.lead))}${th('Verantwortlicher')}${td(t(v.owner))}</tr>`);
  out.push(`<tr>${th('Start')}${td(t(v.start ? dmy(v.start) : ''))}${th('Chancen/Risiken', 3)}${td(t(val('risks')), 1, 3)}</tr>`);
  out.push(`<tr>${th('Ende')}${td(t(v.end ? dmy(v.end) : ''))}</tr>`);
  out.push(`<tr>${th('Dauer')}${td(t(v.duration))}</tr>`);
  const pre = [...v.preds, ...(val('inputs') ? [val('inputs')] : [])];
  out.push(`<tr>${th('Vorgänger/Voraussetzungen')}${td(lines(pre), 3)}</tr>`);
  out.push(`<tr>${th('Nachfolger')}${td(lines(v.succs), 3)}</tr>`);
  out.push(`<tr>${th('Aktivitäten')}${td(t(val('activities')), 3)}</tr>`);
  out.push(`<tr>${th('Ergebnisse')}${td(t(val('results')), 3)}</tr>`);
  const staff = [...staffLines(v), '', ...(val('hours') ? [`Arbeitsaufwand: ${val('hours')} Ph`] : []), ...(val('cost') ? [`Personalkosten: ${val('cost')}`] : [])];
  out.push(`<tr>${th('Personal')}${td(lines(staff.join('\n').trim().split('\n')))}${th('Sachmittel')}${td(t(val('material')))}</tr>`);
  const meth = [val('method'), val('progress') ? `Fertigstellungsgrad ${val('progress')}` : ''].filter(Boolean).join(' · ');
  out.push(`<tr>${th('Anlagen')}${td(t(val('annex') || 'keine'))}${th('Fortschrittsmessung')}${td(t(meth))}</tr>`);
  // Freigabe wie im Report: PL links, AP-Verantwortliche/r rechts
  const signs = reportSigns(ws, p, f, rowId).map((g) => ({ ...g, label: g.label.replace('Projektleitung', 'PL').replace('AP-Verantwortlich', 'AP-V') })).reverse();
  out.push(signRowHtml(signs, inks).replace('<td>', '<td colspan="3">'));
  out.push('</tbody></table>');
  const extra = cols.filter((c) => c.key === 'goal' || c.custom).map((c) => [c.label, val(c.key)] as const).filter(([, x]) => x);
  if (extra.length) out.push(`<table class="kv"><tbody>${extra.map(([k, x]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(x)}</td></tr>`).join('')}</tbody></table>`);
  return out.join('');
}

/** F-266 (V246): Balkenplan in Seiten zu 50 Zeilen, 680 px breit gezeichnet (rund 6 pt Schrift auf A4 hochkant). */
const GANTT_ROWS = 50;
function ganttPages(ws: Workspace, p: Project): string[] {
  return withLook(p, () => {
    const g = ganttOf(ws, p.id);
    const n = g.rows.filter((r) => r.planned).length;
    const out: string[] = [];
    for (let from = 0; from < n; from += GANTT_ROWS) out.push(ganttSheetSvg(ws, p.id, g, { width: 680, colName: 160, from, count: GANTT_ROWS }));
    return out.filter(Boolean);
  });
}

/**
 * F-266 (V246): Spaltenbreiten einer Tabelle nach Inhalt – lange Texte bekommen mehr Platz, kurze Spalten nur so viel,
 * wie ihr längstes Wort (bzw. ihre Überschrift) braucht. Vorher waren alle Spalten gleich breit (`table-layout: fixed`).
 * V248 (Enrico 01.12. 20:35, „Buchstabe für Buchstabe“): jetzt in Punkt gerechnet – jede Spalte hält mindestens ihr
 * längstes Wort, erst der Rest geht an die langen Texte. Passen die Mindestbreiten nicht auf die Seite, wird die Schrift
 * etwas kleiner, danach teilt `fitTable` die Tabelle in Spaltengruppen (siehe dort).
 * A445 (Enrico 21.12. „Keine Silbentrennung“): kein Wort wird geteilt, auch lange nicht – gerechnet mit der Breite der
 * Zeichen statt mit ihrer Anzahl; im Browser misst `esFit` mit der echten Schrift nach.
 */
export interface TableBox { /** nutzbare Breite in pt */ width: number; /** Schriftgröße in pt */ font: number; /** Innenabstand + Rand je Spalte in pt */ pad: number }
/** A4 hochkant, 178 mm nutzbar: normal 9 pt, breite Formulare 7,5 pt (Paged.js), ohne Paged.js breite im Querformat 8 pt */
export const TABLE_BOX: Readonly<Record<'normal' | 'wide' | 'landscape', TableBox>> = {
  normal: { width: 504, font: 9, pad: 9 },
  wide: { width: 504, font: 7.5, pad: 6 },
  landscape: { width: 762, font: 8, pad: 6 },
};
/** Kennungen wie „CG-R-3“ bleiben in einer Zeile (wie auf den Blättern, `sheetFit.ts`) */
const CODE = /^[A-ZÄÖÜ]{1,4}[A-Z\d.-]*[ -]?\d[\d.]*$/;
/** Zahl und Zeichen bleiben zusammen („50 %“, „1.000 €“) */
const unitsOf = (s: string) => s.replace(/(\d) (?=[%€])/g, '$1\u00a0');
// Wörter: getrennt an Leerzeichen, „/“ zwischen Buchstaben und nach einem geschriebenen Bindestrich – „(1–5)“ und „10.000“ bleiben ganz
const wordsOf = (s: string) => (CODE.test(s.trim()) ? [s.trim()] : unitsOf(s).split(/[^\S\u00a0]+|(?<=[A-Za-zÄÖÜäöüß)]\/)(?=[A-Za-zÄÖÜäöüß(])|(?<=[A-Za-zÄÖÜäöüß)][-–])(?=[A-Za-zÄÖÜäöüß(])/).filter(Boolean));
const longestEm = (s: string, bold = false) => Math.max(0, ...wordsOf(s).map((x) => wordEm(x, bold)));
/** Breiter wird eine Spalte wegen eines einzelnen Worts nie (Anteil der Seite) – nur Adressen brechen dann noch um */
const WORD_CAP = 0.45;
/** So klein darf die Schrift einer Tabelle werden, bevor die Tabelle geteilt wird (pt) */
const FONT_LEAST = 7;
interface ColNeed { min: number; pref: number }
function colNeeds(head: readonly string[], rows: readonly (readonly string[])[], box: TableBox): ColNeed[] {
  const bc = box.font * 0.56;
  const cap = box.width * WORD_CAP;
  return head.map((h, i) => {
    const cells = rows.map((r) => r[i] ?? '');
    const hw = Math.min(cap, longestEm(h, true) * box.font);
    const bw = Math.min(cap, Math.max(0, ...cells.map((c) => longestEm(c))) * box.font);
    const avg = cells.length ? cells.reduce((s, c) => s + Math.min(c.length, 160), 0) / cells.length : 0;
    const min = Math.max(hw, bw) + box.pad;
    // leere Spalten bekommen nur ihre Mindestbreite – der Platz geht an die Spalten mit Text
    const pref = bw === 0 ? min : Math.max(min, Math.min(48, Math.sqrt(avg) * 4.2) * bc + box.pad);
    return { min, pref };
  });
}
/** Breiten (pt) einer Spaltengruppe auf `width` verteilen: erst Mindestbreiten, dann Richtung Wunschbreite, dann anteilig */
function spread(need: readonly ColNeed[], width: number): number[] {
  const smin = need.reduce((s, n) => s + n.min, 0);
  const spref = need.reduce((s, n) => s + n.pref, 0);
  if (smin >= width) return need.map((n) => (n.min / smin) * width);
  if (spref <= width) return need.map((n) => n.pref + ((width - spref) * n.pref) / spref);
  const gap = spref - smin;
  return need.map((n) => n.min + ((width - smin) * (n.pref - n.min)) / gap);
}
export interface TableFit { /** Spalten je Teiltabelle (Indizes) */ groups: number[][]; /** Breiten je Teiltabelle in % */ widths: number[][]; /** kleinere Schrift in pt, wenn die Tabelle nur so (oder in weniger Teilen) auf die Seite passt */ font?: number }
/**
 * V248: Tabelle auf die Seite bringen. Passen alle Mindestbreiten nebeneinander, bleibt es eine Tabelle. Sonst wird sie
 * in Spaltengruppen geteilt (wie „Fortsetzung“ im Report): jede Gruppe wiederholt die Kennspalten `keep` (z. B. Code und
 * Bezeichnung), die übrigen Spalten bleiben in ihrer Reihenfolge und werden möglichst gleichmäßig aufgeteilt.
 * A445: vorher wird die Schrift etwas kleiner (bis `FONT_LEAST`), wenn dadurch weniger Teile entstehen.
 */
export function fitTable(head: readonly string[], rows: readonly (readonly string[])[], box: TableBox = TABLE_BOX.normal, keep: readonly number[] = [0]): TableFit {
  let best = fitAt(head, rows, box, keep);
  for (let font = box.font - 0.25; font >= FONT_LEAST && (best.groups.length > 1 || best.tight); font -= 0.25) {
    const f = fitAt(head, rows, { ...box, font }, keep);
    if (f.tight ? false : best.tight || f.groups.length < best.groups.length) best = { ...f, font };
  }
  return best.font ? { groups: best.groups, widths: best.widths, font: best.font } : { groups: best.groups, widths: best.widths };
}
/** `tight` = passt auch geteilt nicht ganz */
function fitAt(head: readonly string[], rows: readonly (readonly string[])[], box: TableBox, keep: readonly number[]): TableFit & { tight?: boolean } {
  const need = colNeeds(head, rows, box);
  const pct = (g: number[]) => { const w = spread(g.map((i) => need[i]), box.width); return w.map((x) => Math.round((x / box.width) * 1000) / 10); };
  const all = head.map((_, i) => i);
  const sum = (g: readonly number[]) => g.reduce((s, i) => s + need[i].min, 0);
  if (sum(all) <= box.width || head.length < 3) return { groups: [all], widths: [pct(all)], tight: sum(all) > box.width };
  const k0 = keep.filter((i) => i >= 0 && i < head.length);
  const ks = sum(k0);
  const rest = all.filter((i) => !k0.includes(i));
  const room = box.width - ks;
  // zusammenhängende Aufteilung der übrigen Spalten in möglichst wenige Gruppen, die breiteste so schmal wie möglich
  let best: number[][] | undefined;
  for (let k = 2; k <= rest.length && !best; k++) {
    const memo = new Map<string, { cost: number; cut: number[][] } | undefined>();
    const go = (from: number, left: number): { cost: number; cut: number[][] } | undefined => {
      const key = `${from}:${left}`;
      if (memo.has(key)) return memo.get(key);
      let res: { cost: number; cut: number[][] } | undefined;
      if (left === 1) { const g = rest.slice(from); res = sum(g) <= room ? { cost: sum(g), cut: [g] } : undefined; }
      else for (let to = from + 1; to <= rest.length - (left - 1); to++) {
        const g = rest.slice(from, to);
        if (sum(g) > room) break;
        const r = go(to, left - 1);
        if (r && (!res || Math.max(sum(g), r.cost) < res.cost)) res = { cost: Math.max(sum(g), r.cost), cut: [g, ...r.cut] };
      }
      memo.set(key, res);
      return res;
    };
    best = go(0, k)?.cut;
  }
  if (!best) return { groups: [all], widths: [pct(all)], tight: true };
  const groups = best.map((g) => [...k0, ...g].sort((a, b) => a - b));
  return { groups, widths: groups.map(pct) };
}
/** Spaltenbreiten in % (eine Tabelle, ohne Teilen) – für Aufrufer, die nur die Breiten brauchen */
export function colWidths(head: readonly string[], rows: readonly (readonly string[])[], box: TableBox = TABLE_BOX.normal): number[] {
  const need = colNeeds(head, rows, box);
  const w = spread(need, box.width);
  return w.map((x) => Math.round((x / box.width) * 1000) / 10);
}
/** Text einer Zelle: nach „/“ zwischen Wörtern darf umbrochen werden (intern/extern, Macht/Einfluss) */
// kurze Klammern wie „(1–5)“ bleiben zusammen (Wortverbinder am Strich; ein <span> verlöre bei Paged.js das Leerzeichen davor)
const cellText = (s: string): string => esc(unitsOf(s)).replace(/([A-Za-zÄÖÜäöüß)])\/(?=[A-Za-zÄÖÜäöüß(])/g, '$1/<wbr>').replace(/\(([^()\s]{1,6})\)/g, (m) => m.replace(/–/g, '\u2060–\u2060'));
/**
 * Tabelle mit Kopf und Spaltenbreiten nach Inhalt; zu breite Tabellen als Teiltabellen untereinander (`fitTable`).
 * Breiten an jeder Zelle: Paged.js übernimmt beim Seitenumbruch weder colgroup noch Kopf – sonst bestimmt die erste Zeile
 * der Folgeseite die Spalten.
 */
const tableOf = (head: readonly string[], rows: readonly (readonly string[])[], o: { sum?: readonly string[]; keep?: readonly number[]; box?: TableBox; bands?: ReadonlyMap<number, string> } = {}): string => {
  const fit = fitTable(head, rows, o.box, o.keep);
  return fit.groups.map((g, gi) => {
    const w = fit.widths[gi];
    const tr = (r: readonly string[]) => g.map((i, j) => `<td style="width:${w[j]}%">${cellText(r[i] ?? '')}</td>`).join('');
    const cap = gi ? `<p class="tcont">Fortsetzung der Tabelle (Teil ${gi + 1} von ${fit.groups.length}): ${esc(g.filter((i) => !(o.keep ?? [0]).includes(i)).map((i) => head[i]).join(', '))}</p>` : '';
    return `${cap}<table${fit.groups.length > 1 ? ' class="tpart"' : ''}${fit.font ? ` style="font-size:${fit.font}pt"` : ''}><colgroup>${w.map((x) => `<col style="width:${x}%">`).join('')}</colgroup><thead><tr>${g.map((i, j) => `<th scope="col" style="width:${w[j]}%">${cellText(head[i])}</th>`).join('')}</tr></thead><tbody>${rows.map((r, ri) => (o.bands?.has(ri) ? `<tr class="band"><td colspan="${g.length}">${cellText(o.bands.get(ri)!)}</td></tr>` : `<tr>${tr(r)}</tr>`)).join('')}${o.sum ? `<tr class="sum">${tr(o.sum)}</tr>` : ''}</tbody></table>`;
  }).join('');
};

/** V270 (F-253 Schritt 5, Doc V225 R10): Überschrift eines Blatts im Bericht und im Inhalt – Unterkapitel im Wortlaut des
 *  Leitfadens (`sub`), sonst der Name. */
export const headingOf = (f: Pick<FormDef, 'sub' | 'name'>): string => f.sub?.trim() || f.name;
/** Platzhalter für die Nummer der Abbildung über einer Tabelle (setzt `numberCaptions`) */
const ABB_NO = '\u00a7ABB\u00a7';
/** Beschriftung, die `numberCaptions` später durchzählt: `abb` Abbildung, `abb+` Fortsetzung (gleiche Nummer), `tab` Tabelle */
const capTag = (tag: 'figcaption' | 'p', kind: 'abb' | 'abb+' | 'tab', text: string): string =>
  `<${tag} class="${kind === 'tab' ? 'meta tcap' : 'meta'}" data-cap="${kind}">${esc(text)}</${tag}>`;
/** Eintrag im Abbildungs- bzw. Tabellenverzeichnis (`text` ist schon HTML-sicher) */
export interface CaptionEntry { id: string; text: string }
/**
 * V270 (R10): zählt die Beschriftungen in Bericht-Reihenfolge – „Abbildung n: …“ unter Grafiken, „Tabelle n: …“ über
 * Tabellen; nur was im Bericht steht, zählt. Liefert die Einträge für die Verzeichnisse.
 */
export function numberCaptions(html: string): { html: string; figs: CaptionEntry[]; tabs: CaptionEntry[] } {
  const figs: CaptionEntry[] = [];
  const tabs: CaptionEntry[] = [];
  const out = html.replace(/<(figcaption|p) class="([^"]*)" data-cap="(abb\+?|tab)">([\s\S]*?)<\/\1>/g, (_m, tag: string, cls: string, kind: string, text: string) => {
    if (kind === 'tab') {
      const e = { id: `tab-${tabs.length + 1}`, text: `Tabelle ${tabs.length + 1}: ${text.split(ABB_NO).join(String(figs.length))}` };
      tabs.push(e);
      return `<${tag} class="${cls}" id="${e.id}">${e.text}</${tag}>`;
    }
    if (kind === 'abb+') return `<${tag} class="${cls}">Abbildung ${Math.max(1, figs.length)}: ${text}</${tag}>`;
    const e = { id: `abb-${figs.length + 1}`, text: `Abbildung ${figs.length + 1}: ${text}` };
    figs.push(e);
    return `<${tag} class="${cls}" id="${e.id}">${e.text}</${tag}>`;
  });
  return { html: out, figs, tabs };
}
/** Nummern der drei Verzeichnisse nach dem Glossar: „18.1“ → 18.2, 18.3, 18.4; ohne Glossar ohne Nummer */
export function listNumbers(glossary: string): [string, string, string] {
  if (!glossary) return ['', '', ''];
  const parts = glossary.split('.');
  const last = Number(parts[parts.length - 1]);
  if (parts.length < 2 || !Number.isInteger(last)) return [`${glossary}.1`, `${glossary}.2`, `${glossary}.3`];
  const pre = parts.slice(0, -1).join('.');
  return [`${pre}.${last + 1}`, `${pre}.${last + 2}`, `${pre}.${last + 3}`];
}
/**
 * V270 (R10): Abbildungs-, Tabellen- und Anlagenverzeichnis nach dem Glossar (wie 18.2–18.4 im Report) – je Eintrag ein
 * Verweis; mit Paged.js trägt jeder Eintrag die Seitenzahl wie das Inhaltsverzeichnis (`toc__pg`).
 */
export function captionLists(glossary: string, figs: readonly CaptionEntry[], tabs: readonly CaptionEntry[], annexes: readonly { id: string; name: string }[]): { html: string; toc: TocEntry[] } {
  const no = listNumbers(glossary);
  const lists = [
    { id: 'vz-abb', name: 'Abbildungsverzeichnis', empty: 'Keine Abbildungen im Bericht.', items: figs },
    { id: 'vz-tab', name: 'Tabellenverzeichnis', empty: 'Keine Tabellen im Bericht.', items: tabs },
    { id: 'vz-anl', name: 'Anlagenverzeichnis', empty: 'Keine Anlagen im Bericht.', items: annexes.map((a) => ({ id: a.id, text: esc(a.name) })) },
  ];
  const li = (e: CaptionEntry) => `<li class="toc__sub"><a href="#${esc(e.id)}"><span class="toc__t">${e.text}</span><span class="toc__dots" aria-hidden="true"></span><span class="toc__pg" href="#${esc(e.id)}"></span></a></li>`;
  const html = lists.map((l, i) => `<section id="${l.id}" class="vz" data-noabk=""><h2>${esc([no[i], l.name].filter(Boolean).join(' '))}</h2>${l.items.length ? `<div class="toc"><ol>${l.items.map(li).join('')}</ol></div>` : `<p class="empty">${esc(l.empty)}</p>`}</section>`).join('');
  return { html, toc: lists.map((l, i) => ({ no: no[i] ? `${no[i]}.` : '', name: l.name, href: `#${l.id}`, main: !no[i] })) };
}
/** V270 (R10): Titel des Hauptkapitels eines Blatts – aus der Vorlage (`chapters`), sonst wie bisher bei GPM Level D */
export function chapterTitle(tpl: Pick<FormTemplate, 'id' | 'chapters'> | string, f: Pick<FormDef, 'id' | 'chapter'>): string | undefined {
  const major = f.chapter.split('.')[0];
  if (typeof tpl !== 'string' && tpl.chapters) return tpl.chapters[major];
  const tplId = typeof tpl === 'string' ? tpl : tpl.id;
  const gpm = Fk.GPM_D.forms.find((x) => x.id === f.id)?.chapter.split('.')[0];
  return (tplId === Fk.GPM_D_ID || gpm === major) && GPM_CHAPTERS[major] ? GPM_CHAPTERS[major] : undefined;
}
/** V270 (R10): je Blatt, ob davor ein Hauptkapitel beginnt und ob es eine eigene Unterkapitel-Überschrift bekommt –
 *  dieselbe Regel wie im Inhaltsverzeichnis (`tocEntries`). */
export function reportHeads(tpl: Pick<FormTemplate, 'id' | 'chapters'> | string, allForms: readonly FormDef[]): Map<string, SectionHead> {
  const forms = allForms.filter((f) => f.id !== 'cover');
  const out = new Map<string, SectionHead>();
  let major: string | undefined;
  let key = '';
  for (const f of forms) {
    const m = f.chapter.split('.')[0];
    const title = chapterTitle(tpl, f);
    const first = m !== major;
    const alone = !!title && !f.chapter.includes('.') && forms.filter((x) => x.chapter.split('.')[0] === m).length === 1;
    const k = `${f.chapter}|${headingOf(f)}`;
    out.set(f.id, { ...(first && title ? { chap: `${m}. ${title}` } : {}), head: !alone && (first || k !== key) });
    major = m;
    key = k;
  }
  return out;
}
/** V270 (F-253 Schritt 5, Doc V225 R10): Überschriften eines Blatts im Bericht – `chap` = Hauptkapitel davor
 *  („2. Anforderung und Ziele [4.5.2]“), `head` = Unterkapitel zeigen (gleiche Nummer und Überschrift nur einmal). */
export interface SectionHead { chap?: string; head: boolean }
function formSection(ws: Workspace, p: Project, f: FormDef, inks?: ReadonlyMap<string, string>, base?: string, paged = false, sh: SectionHead = { head: true }): string {
  const cols = Fk.columnsOf(p, f, false, true); // V240: Bericht bleibt deutsch
  const rows = Fk.rowsOf(ws, p.id, f);
  const wide = Fk.isWideForm(f, cols.length);
  // V248: Platz der Tabelle (Paged.js: alles hochkant, breite Formulare kleiner; ohne Paged.js breite im Querformat)
  const box = wide ? (paged ? TABLE_BOX.wide : TABLE_BOX.landscape) : TABLE_BOX.normal;
  // Kennspalten, die beim Teilen einer zu breiten Tabelle in jeder Teiltabelle wiederkommen
  const keyIdx = cols.map((c, i) => (i < 3 && KEY_COLS.has(c.key) ? i : -1)).filter((i) => i >= 0).slice(0, 2);
  const keep = keyIdx.length ? keyIdx : [0];
  // F-253 (V226): Untertitel unter der Überschrift
  // V270 (Doc V225 R10): Überschrift = Unterkapitel im Wortlaut des Leitfadens (`sub`), sonst der Name; der Name steht in
  // der Beschriftung „Tabelle n: …“ bzw. „Abbildung n: …“ (`caption`, sonst der Name)
  const heading = headingOf(f);
  const cap = f.caption ?? f.name;
  const out: string[] = [`<section id="f-${esc(f.id)}"${wide ? ' class="wide"' : ''}>${sh.chap ? `<h2 class="chap">${esc(sh.chap)}</h2>` : ''}${sh.head ? `<h2>${esc([f.chapter, heading].filter(Boolean).join(' '))}${f.icb ? ` <span class="icb">ICB4 ${esc(f.icb)}</span>` : ''}</h2>` : ''}`];
  // V267 (F-253 Schritt 5, Doc V225 R7): Erläuterungs-Absatz über bzw. unter dem Blattinhalt (ohne Gedankenstütze);
  // V270: gleicht seine Zwischenüberschrift der Überschrift des Blatts, steht sie nur einmal
  const noteHtml = f.note ? reportNote(p.texts?.[Fk.noteKey(f.id)], f.note.label === heading ? '' : f.note.label) : '';
  if (f.note?.pos === 'above') out.push(noteHtml);
  // V269 (Doc V225 R8): zweites Feld in derselben Zelle („Ziel: …“ unter dem Tätigkeitsschwerpunkt)
  const one = (rowId: string, c: Fk.FormCol) => displayValue(ws, p, c, Fk.cellValue(ws, p.id, f, rowId, c.key));
  const val = (rowId: string, c: Fk.FormCol) => {
    const a = one(rowId, c);
    const parts = [a && c.lead ? `${c.lead} ${a}` : a, ...(c.join ?? []).map((j) => { const b = one(rowId, j); return b && j.prefix ? `${j.prefix} ${b}` : b; })];
    return parts.filter(Boolean).join('\n');
  };
  if (f.layout === 'figure') {
    // F-234: Grafik-Blatt (Zielhierarchie, Organigramm, Phasenplan, PSP, Balkenplan, Auslastung)
    // F-266 (V246): Balkenplan und PSP auf mehrere Seiten, damit die Schrift auf A4 lesbar bleibt
    const parts = f.figure === 'gantt' ? ganttPages(ws, p) : f.figure === 'psp' ? pspSheetPages(ws, p.id, { perPage: 5, maxItems: 13 }) : [];
    // V270 (R10): eine Abbildung auf mehreren Seiten behält ihre Nummer (nur der erste Teil steht im Verzeichnis)
    if (parts.length > 1) parts.forEach((svg, i) => out.push(`<figure class="figpart">${svg}${capTag('figcaption', i ? 'abb+' : 'abb', `${cap} (Teil ${i + 1} von ${parts.length})`)}</figure>`));
    else {
      const svg = parts[0] ?? figureSvg(ws, p.id, f.figure);
      out.push(svg ? `<figure>${svg}${capTag('figcaption', 'abb', cap)}</figure>` : `<p class="empty">Noch nichts zu zeichnen.</p>`);
    }
  } else if (f.layout === 'fields' && f.source === 'charter') {
    // V147 (F-232): Projektsteckbrief wie Abbildung 3 im Report – Blöcke Termine, Kapazität, Kosten, Projektbeteiligte, Freigabe
    out.push(charterHtml(ws, p, f, cols, inks));
  } else if (f.source === 'texts') {
    // F-253 Schritt 3 (V227): Textkapitel als Fließtext (Absätze), ohne Gedankenstütze
    const t = p.texts?.[f.id]?.trim();
    out.push(t ? t.split(/\n{2,}/).map((x) => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('') : `<p class="empty">Noch kein Text.</p>`);
  } else if (f.layout === 'fields') {
    const r = rows[0]?.id ?? p.id;
    const sign = signRowHtml(reportSigns(ws, p, f), inks);
    out.push(`<table class="kv"><tbody>${cols.filter((c) => !SIGN_DATES.has(`${f.source}:${c.key}`)).map((c) => `<tr><th scope="row">${esc(c.label)}</th><td>${esc(val(r, c))}</td></tr>`).join('')}${f.source === 'close' ? sign.replace('>Freigabe<', '>Abnahme<') : sign}</tbody></table>`);
  } else if (f.layout === 'record') {
    // Arbeitspakete: nur die beschriebenen (wie im Report – sonst stünde jedes Arbeitspaket leer da)
    const shown = f.source === 'wp' ? rows.filter((r) => { const n = (ws.notes ?? []).find((x) => x.id === r.id); return !!(n?.wp && Object.keys(n.wp).length) || !!n?.results?.length; }) : rows;
    if (!shown.length) out.push(`<p class="empty">${f.source === 'wp' && rows.length ? `Noch keine Arbeitspaketbeschreibung ausgefüllt (${rows.length} Arbeitspakete, siehe Kapitel 8).` : 'Keine Einträge.'}</p>`);
    else if (shown.length < rows.length) out.push(`<p class="meta">${shown.length} von ${rows.length} Arbeitspaketen beschrieben.</p>`);
    for (const r of shown) {
      const title =
        f.source === 'wpReports' ? `${val(r.id, cols.find((c) => c.key === 'task')!)} – ${val(r.id, cols.find((c) => c.key === 'date')!)}`
        : f.source === 'sprints' ? val(r.id, cols.find((c) => c.key === 'name') ?? cols[0])
        : f.source === 'teamRoles' ? val(r.id, cols.find((c) => c.key === 'person') ?? cols[0])
        : f.source === 'messages' ? val(r.id, cols.find((c) => c.key === 'topic') ?? cols[0])
        // V270: gleiche Teile nur einmal (z. B. Statusbericht mit Datum als Code und Titel)
        : [...new Set([val(r.id, cols.find((c) => c.key === 'code') ?? cols[0]), val(r.id, cols.find((c) => c.key === 'title') ?? cols[0])].filter(Boolean))].join(' ');
      out.push(`<h3>${esc(title)}</h3>`);
      // V148 (F-232, Report Abb. 11): Arbeitspaketbeschreibung als Blatt mit QR-Code statt Feldliste
      if (f.source === 'wp') { out.push(wpSheetHtml(ws, p, f, cols, r.id, inks, base, title), capTag('p', 'abb', `${cap} – ${title}`)); continue; }
      // F-234 (V137): Blatt wie im Report (AP-Statusbericht, Teamrollen, Nachrichtenquadrat) vor den Feldern
      if (f.figure) {
        const svg = figureSvg(ws, p.id, f.figure, { row: r.id, inks, base });
        if (svg) out.push(`<figure>${svg}${capTag('figcaption', 'abb', `${cap} – ${title}`)}</figure>`);
      }
      // V148: Statusberichte (Abb. 15) zeigen schon alle Felder und die Unterschrift – darunter nur eigene Felder
      if (f.figure && SHEET_HAS_ALL.has(f.figure)) {
        const own = cols.filter((c) => c.custom).map((c) => [c.label, val(r.id, c)] as const).filter(([, x]) => x);
        if (own.length) out.push(`<table class="kv"><tbody>${own.map(([k, x]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(x)}</td></tr>`).join('')}</tbody></table>`);
        continue;
      }
      const onSheet = f.figure ? SHEET_SHOWS[f.figure] : undefined;
      out.push(`<table class="kv"><tbody>${cols.filter((c) => c.key !== 'code' && c.key !== 'title' && !SIGN_DATES.has(`${f.source}:${c.key}`) && !(onSheet?.has(c.key) && !c.custom)).map((c) => `<tr><th scope="row">${esc(c.label)}</th><td>${esc(val(r.id, c))}</td></tr>`).join('')}${signRowHtml(reportSigns(ws, p, f, r.id), inks)}</tbody></table>`);
    }
  } else if (f.source === 'eisenhower') {
    // V140 (F-237 H6): je abgebildeter Matrix eine Seite wie Abb. 17 – Grafik und Tabelle der offenen Einträge
    const mats = Sh.projectMatrices(ws, p.id);
    if (!mats.length) out.push(`<p class="empty">Keine Eisenhower-Matrix.</p>`);
    for (const v of mats) {
      const head = [v.name, v.person, v.date ? v.date.split('-').reverse().join('.') : ''].filter(Boolean).join(' · ');
      if (mats.length > 1) out.push(`<h3>${esc(head)}</h3>`);
      const svg = figureSvg(ws, p.id, 'eisenhower', { row: v.id });
      if (svg) out.push(`<figure>${svg}${capTag('figcaption', 'abb', `${cap} – ${v.name}`)}</figure>`);
      const list = Sh.matrixEntries(ws, v);
      if (!list.length) out.push(`<p class="empty">Keine offenen Einträge.</p>`);
      else {
        const one = { ...p, eisenSel: v.id };
        const w2 = { ...ws, projects: (ws.projects ?? []).map((x) => (x.id === p.id ? one : x)) };
        out.push(capTag('p', 'tab', `${cap} – ${v.name}: offene Einträge`), tableOf(cols.map((c) => c.label), list.map(({ note }) => cols.map((c) => displayValue(w2, one, c, Fk.cellValue(w2, p.id, f, note.id, c.key)))), { box, keep }));
      }
    }
  } else {
    // V270 (R10): steht eine Abbildung über der Tabelle, sagt die Beschriftung der Tabelle, zu welcher sie gehört
    let fig = false;
    if (f.figure) {
      const svg = figureSvg(ws, p.id, f.figure);
      if (svg) { out.push(`<figure>${svg}${capTag('figcaption', 'abb', cap)}</figure>`); fig = true; }
    }
    if (f.layout === 'chart' || f.layout === 'portfolio' || f.source === 'ev') {
      const svg = formSvg(ws, p.id, f, printColorsOf(p));
      if (svg && !fig) { out.push(`<figure>${svg}${capTag('figcaption', 'abb', cap)}</figure>`); fig = true; }
      else if (svg) out.push(`<figure>${svg}</figure>`);
    }
    if (!rows.length) out.push(`<p class="empty">Keine Einträge.</p>`);
    else {
      const cells = rows.map((r) => cols.map((c) => val(r.id, c)));
      let tail: string[] | undefined;
      if (f.source === 'ev') {
        const t = earnedValue(ws, p.id, Fk.evDay()).total;
        const sum: Record<string, string> = { title: `Projekt (Stichtag ${Fk.evDay().split('-').reverse().join('.')})`, bac: eur(t.bac), pv: eur(t.pv), ev: eur(t.ev), ac: eur(t.ac), sv: eur(t.sv), cv: eur(t.cv), spi: t.spi !== undefined ? Fk.fmtNumber(t.spi, 'number', 2) : '–', cpi: t.cpi !== undefined ? Fk.fmtNumber(t.cpi, 'number', 2) : '–', eac: eur(t.eac) };
        tail = cols.map((x) => sum[x.key] ?? '');
      }
      // V269 (Doc V225 R9): Summenzeile nach `FormDef.sum` (z. B. RW vor/nach Maßnahme, Kosten der Maßnahmen)
      const sr = Fk.sumRow(ws, p.id, f, cols, rows);
      if (sr) tail = cols.map((x) => sr[x.key] ?? '');
      if (f.source === 'costs') {
        const c = costCurve(ws, p.id);
        const sum: Record<string, string> = { month: 'Summe', cost: eur(c.total), hours: `${c.hours.toLocaleString('de-DE')}` };
        tail = cols.map((x) => sum[x.key] ?? '');
      }
      // V269 (Doc V225 R8): Zwischenzeilen (Oberziele) über die ganze Breite – Code und Bezeichnung
      const bandIds = Fk.bandRows(f, rows);
      const bandText = (rowId: string) => {
        const code = cols.find((c) => c.key === 'code');
        const label = cols.find((c) => c.key !== 'code' && !c.readonly && (c.kind === 'text' || c.kind === 'long'));
        return [code ? val(rowId, code) : '', label ? val(rowId, label).split('\n')[0] : ''].filter(Boolean).join(' ');
      };
      const bands = bandIds.size ? new Map(rows.map((r, i) => [i, r] as const).filter(([, r]) => bandIds.has(r.id)).map(([i, r]) => [i, bandText(r.id)] as const)) : undefined;
      out.push(capTag('p', 'tab', fig ? `${cap} – Werte zur Abbildung ${ABB_NO}` : cap), tableOf(cols.map((c) => c.label), cells, { sum: tail, box, keep, bands }));
    }
  }
  if (f.note?.pos === 'below') out.push(noteHtml);
  // V268 (F-253 Schritt 5, Doc V225 R7): Ort, Datum und Unterschrift unter dem Blatt (z. B. 16 Eigenständigkeitserklärung)
  if (f.sign) out.push(formSignHtml(p, f, inks));
  out.push(`</section>`);
  // V201 (F-211): jedes Blatt des Berichts trägt einen QR-Code zu diesem Formular in E-Sources, die Adresse steht als Text
  // darunter (Barrierefreiheit); Blätter mit eigenem QR-Code im Kopf (Arbeitspaket, wie Abb. 11) behalten nur diesen
  const html = out.join('');
  if (!base || html.includes('sheethead__qr')) return html;
  const qr = sheetQr(projectLinkUrl(base, { project: p.id, form: f.id }), `${f.chapter} ${f.name}`);
  // A445: der QR-Code steht neben der ersten Überschrift, auch neben der Kapitelüberschrift – darunter schob er z. B. den
  // Steckbrief auf die nächste Seite, und die Kapitelüberschrift blieb allein
  return html.replace(/<h2[ >]|<section[^>]*>(?!<h2)/, (m) => (m.startsWith('<h2') ? `${qr}${m}` : `${m}${qr}`));
}

/** V201 (F-211): kleiner QR-Code rechts oben am Blatt mit der Adresse als Text – nur Kennungen, nie Inhalte. */
export function sheetQr(link: string, title: string): string {
  return `<a class="sheetqr" href="${esc(link)}">${qrSvg(link, 52, `QR-Code: ${title} in E-Sources öffnen`)}<span class="sheetqr__url">${esc(link)}</span></a>`;
}

const DC_STATE: Record<string, string> = { draft: 'Entwurf', rated: 'bewertet', decided: 'entschieden' };
const dmyIso = (iso?: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('.') : '');

/** V149 (F-232 P9): Anlagen des Berichts – Blätter „Problemstellung“ (Meldungen am Projekt) und
 *  „Entscheidungsvorlage“ (Nutzwertanalysen am Projekt) in der Anordnung der Blätter am Bildschirm. */
export function annexSheets(ws: Workspace, p: Project, pics?: ReadonlyMap<string, string>): { toc: { id: string; name: string }[]; html: string } {
  const fbs = Fb.feedbackOf(ws).filter((f) => f.project === p.id).sort((a, b) => a.at.localeCompare(b.at));
  const dcs = Dc.decisionsOf(ws).filter((d) => d.projectId === p.id).sort((a, b) => a.at.localeCompare(b.at));
  const toc: { id: string; name: string }[] = [];
  const out: string[] = [];
  const row = (k: string, v: string) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`;
  const sec = (h: string) => `<tr class="annex__sec"><th scope="rowgroup" colspan="2">${esc(h)}</th></tr>`;
  if (fbs.length) {
    toc.push({ id: 'an-fb', name: `Anlage A Problemstellungen (${fbs.length})` });
    out.push(`<section id="an-fb"><h2>Anlage A: Problemstellungen <span class="icb">Meldungen im Projekt</span></h2>`);
    fbs.forEach((f, i) => {
      const raw = p.feedbackForm;
      const rows: string[] = [
        row('Titel', `<b>${esc(f.title)}</b>`),
        row('Art', esc(Fb.kindName(raw, f.kind))),
        row('Gemeldet am', esc(dmyIso(f.at))),
        row('An', esc(rolesOf(p).find((r) => r.id === f.to)?.name ?? '–')),
        row('Zustand', esc(`${Fb.FILE_LABELS.state[f.state]}${f.fixedIn ? ` · ${f.fixedIn}` : ''}`)),
      ];
      const place = Fb.placeLine(f);
      if (place) rows.push(row('Ort', esc(place)));
      for (const s of Fb.problemSheet(f, raw)) {
        rows.push(sec(s.head));
        for (const r of s.rows) {
          const v =
            r.kind === 'text' ? f[r.key] ?? ''
            : r.kind === 'severity' ? (f.severity ? Fb.FILE_LABELS.severity[f.severity] : '')
            : (() => { const x = f.extra?.[r.def.id]; return x === true ? Fb.FILE_LABELS.yes : x === false ? Fb.FILE_LABELS.no : x === undefined || x === null ? '' : String(x); })();
          rows.push(row(r.label, esc(String(v))));
        }
      }
      // V152 (kleiner Punkt V149): Bilder eingebettet (vorab als Daten-URL geladen); was fehlt, steht als Anzahl da
      if (f.pics?.length) {
        const shown = f.pics.map((r, k) => ({ url: pics?.get(r), k })).filter((x): x is { url: string; k: number } => !!x.url && x.url.startsWith('data:image/'));
        const rest = f.pics.length - shown.length;
        const figs = shown.map((x) => `<figure><img src="${esc(x.url)}" alt="${esc(`Bild ${x.k + 1} zu „${f.title}“`)}"><figcaption>${esc(`Bild ${x.k + 1}`)}</figcaption></figure>`).join('');
        const note = rest ? `<p>${esc(`${rest} ${rest === 1 ? 'Bild' : 'Bilder'} nur im Gerät gespeichert`)}</p>` : '';
        rows.push(sec('Bilder'), row('Bilder', `${figs ? `<div class="annex__pics">${figs}</div>` : ''}${note}`));
      }
      if (f.marks?.length) {
        rows.push(sec('Spur'));
        rows.push(row('Spur', `<ol>${f.marks.map((m) => `<li>${esc(`${dmyIso(m.at)} · ${m.text}${m.by ? ` (${m.by})` : ''}`)}</li>`).join('')}</ol>`));
      }
      out.push(`<div class="annex__item"><h3>${esc(`A${i + 1} ${f.title}`)}</h3><table class="kv"><tbody>${rows.join('')}</tbody></table></div>`);
    });
    out.push(`</section>`);
  }
  if (dcs.length) {
    toc.push({ id: 'an-dc', name: `Anlage B Entscheidungsvorlagen (${dcs.length})` });
    out.push(`<section id="an-dc"><h2>Anlage B: Entscheidungsvorlagen <span class="icb">Nutzwertanalyse</span></h2>`);
    dcs.forEach((d, i) => {
      const res = Dc.ranking(d);
      const weighed = d.criteria.filter((c) => !c.must);
      const musts = d.criteria.filter((c) => c.must);
      const win = Dc.winner(d);
      const chosen = d.options.find((o) => o.id === d.chosen);
      const de1 = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
      const head: string[] = [
        row('Entscheidung', `<b>${esc(d.title)}</b>`),
        row('Frage', esc(d.question ?? '')),
        row('Angelegt am', esc(dmyIso(d.at))),
        row('Stand', esc(DC_STATE[d.state] ?? d.state)),
      ];
      out.push(`<div class="annex__item"><h3>${esc(`B${i + 1} ${d.title}`)}</h3><table class="kv"><tbody>${head.join('')}</tbody></table>`);
      if (d.options.length && d.criteria.length) {
        const opts = res.map((r) => r.option);
        const th = opts.map((o) => `<th scope="col">${esc(o.name)}</th>`).join('');
        const body: string[] = [];
        for (const c of musts) body.push(`<tr><th scope="row">${esc(`${c.name} (Muss)`)}</th><td>–</td>${opts.map((o) => `<td>${o.fails?.includes(c.id) ? 'nicht erfüllt' : 'erfüllt'}</td>`).join('')}</tr>`);
        for (const c of weighed) body.push(`<tr><th scope="row">${esc(c.name)}</th><td>${c.weight === undefined ? '' : `${de1(c.weight)} %`}</td>${opts.map((o) => { const v = Dc.scoreOf(d, c.id, o.id)?.v; return `<td>${v === undefined ? '' : de1(v)}</td>`; }).join('')}</tr>`);
        body.push(`<tr class="sum"><th scope="row">Nutzwert</th><td>${de1(weighed.reduce((s, c) => s + (c.weight ?? 0), 0))} %</td>${res.map((r) => `<td>${r.out ? 'scheidet aus' : de1(r.total)}</td>`).join('')}</tr>`);
        body.push(`<tr><th scope="row">Rang</th><td></td>${res.map((r) => `<td>${r.rank ?? '–'}</td>`).join('')}</tr>`);
        out.push(`<table><thead><tr><th scope="col">Kriterium</th><th scope="col">Gewicht</th>${th}</tr></thead><tbody>${body.join('')}</tbody></table>`);
      }
      const tail: string[] = [row('Empfehlung', esc(win ? win.name : d.options.length ? 'Gleichstand bzw. noch nicht bewertet' : ''))];
      if (chosen) tail.push(row('Gewählte Lösung', `<b>${esc(chosen.name)}</b>`));
      if (d.why) tail.push(row('Begründung', esc(d.why)));
      if (d.marks?.length) tail.push(row('Spur', `<ol>${d.marks.map((m) => `<li>${esc(`${dmyIso(m.at)} · ${m.text}${m.by ? ` (${m.by})` : ''}`)}</li>`).join('')}</ol>`));
      out.push(`<table class="kv"><tbody>${tail.join('')}</tbody></table></div>`);
    });
    out.push(`</section>`);
  }
  return { toc, html: out.join('') };
}

/** V154 (F-236 B): Bericht nimmt die Regeln der Layout-Vorlage (Text, Hervorhebung, Bezeichnungen, Raster) */
/** V156: Hauptkapitel der Vorlage „GPM Level D“ mit ICB4-Element wie im Inhaltsverzeichnis des Reports (Z20-0173) */
export const GPM_CHAPTERS: Record<string, string> = {
  '1': 'Projektdesign [4.5.1]',
  '2': 'Anforderung und Ziele [4.5.2]',
  '3': 'Qualität [4.5.6]',
  '4': 'Stakeholder [4.5.12]',
  '5': 'Chancen und Risiken [4.5.11]',
  '6': 'Organisation, Information und Dokumentation [4.5.9]',
  '7': 'Ablauf und Termine [4.5.4] - Teil 1',
  '8': 'Leistungsumfang und Lieferobjekte [4.5.3]',
  '9': 'Ablauf und Termine [4.5.4] - Teil 2',
  '10': 'Ressourcen [4.5.8]',
  '11': 'Kosten und Finanzierung [4.5.7]',
  '12': 'Planung und Steuerung [4.5.5]',
  '13': 'Veränderung und Transformation [4.5.13]',
  '14': 'Projektabschluss [4.5.5]',
  '15': 'Selbstreflexion, Kommunikation und Vielseitigkeit [4.4]',
  '16': 'Anlagen',
  // F-243 (V177): Anhang wie Kapitel 18 im Report – 17.1 Abkürzungsverzeichnis/Glossar
  '17': 'Anhang',
};
export interface TocEntry {
  /** Kapitel-Nummer mit Punkt („2.“, „2.1.“) oder leer */
  no: string;
  name: string;
  href: string;
  main: boolean;
}
/**
 * V156: Einträge des Inhaltsverzeichnisses – je Hauptkapitel eine Zeile (Name aus GPM_CHAPTERS, sonst nur die
 * Nummer weglassen), darunter die Formulare mit Unternummer; Anlagen am Ende unter „Anlagen“.
 */
export function tocEntries(tpl: string | Pick<FormTemplate, 'id' | 'chapters'>, allForms: readonly FormDef[], annexes: readonly { id: string; name: string }[], lists: readonly TocEntry[] = []): TocEntry[] {
  // V204: das Deckblatt steht nicht im Inhaltsverzeichnis
  const forms = allForms.filter((f) => f.id !== 'cover');
  // V270 (R10): Hauptkapitel aus der Vorlage, Unterkapitel im Wortlaut des Leitfadens – gleiche Nummer und Überschrift einmal
  const heads = reportHeads(tpl, forms);
  const out: TocEntry[] = [];
  let annexAt = -1;
  let glossAt = -1;
  for (const f of forms) {
    const major = f.chapter.split('.')[0];
    const named = chapterTitle(tpl, f);
    const h = heads.get(f.id)!;
    if (h.chap) out.push({ no: `${major}.`, name: named!, href: `#f-${f.id}`, main: true });
    // allein in seinem Hauptkapitel ohne Unternummer (z. B. 16 Anlagen): die Kapitelzeile genügt, wie im Report
    if (h.head) {
      const sub = f.chapter.includes('.') ? `${f.chapter}.` : named ? '' : f.chapter ? `${f.chapter}.` : '';
      out.push({ no: sub, name: headingOf(f), href: `#f-${f.id}`, main: !named && !f.chapter.includes('.') });
    }
    if (f.id === 'annexes') annexAt = out.length;
    if (f.source === 'abbrevs') glossAt = out.length;
  }
  // V270: Abbildungs-, Tabellen- und Anlagenverzeichnis direkt nach dem Glossar
  if (lists.length) out.splice(glossAt < 0 ? out.length : glossAt, 0, ...lists);
  if (glossAt >= 0 && annexAt > glossAt) annexAt += lists.length;
  if (annexes.length) {
    if (annexAt < 0) {
      out.push({ no: '', name: 'Anlagen', href: `#${annexes[0].id}`, main: true });
      annexAt = out.length;
    }
    out.splice(annexAt, 0, ...annexes.map((a) => ({ no: '', name: a.name, href: `#${a.id}`, main: false })));
  }
  return out;
}
function tocHtml(tpl: Pick<FormTemplate, 'id' | 'chapters'>, forms: readonly FormDef[], annexes: readonly { id: string; name: string }[], lists: readonly TocEntry[] = []): string {
  const li = (e: TocEntry) => `<li class="${e.main ? 'toc__main' : 'toc__sub'}"><a href="${esc(e.href)}"><span class="toc__no">${esc(e.no)}</span><span class="toc__t">${esc(e.name)}</span><span class="toc__dots" aria-hidden="true"></span><span class="toc__pg" href="${esc(e.href)}"></span></a></li>`;
  return `<nav class="toc" aria-labelledby="toc-h"><h2 id="toc-h">Inhalt</h2><ol>${tocEntries(tpl, forms, annexes, lists).map(li).join('')}</ol></nav>`;
}
/** Tabellen im Browser nachmessen (`esFit`) – im Seiten-Vorlauf und im Bericht ohne Paged.js */
const FIT_SCRIPT = `/* V248 Sicherheitsnetz (Enrico: „muss immer gesichert sein“), seit A445 für ganze Wörter: jede Tabelle auf Seitenbreite
   nachmessen, mit der echten Schrift. Ist eine Spalte schmaler als ihr längstes Wort, bekommt sie Platz von den anderen;
   reicht die Seite nicht, wird die Schrift dieser Tabelle schrittweise kleiner (bis 6,5 pt). */
function esFit(){var cv=document.createElement('canvas').getContext('2d'),n=0,P=parseFloat,CODE=/^[A-ZÄÖÜ]{1,4}[A-Z\\d.-]*[ -]?\\d[\\d.]*$/,L='A-Za-zÄÖÜäöüß';
var DASH=new RegExp('(['+L+')][-–])(?=['+L+'(])','g');
var wide=function(c,cap){var w=document.createTreeWalker(c,5),cur=0,max=0,blk=null,code=CODE.test((c.textContent||'').trim());
var end=function(){if(cur>max)max=cur;cur=0;};
for(var x=w.nextNode();x;x=w.nextNode()){if(x.nodeType===1){if(/^(BR|WBR)$/.test(x.tagName))end();continue;}
var e=x.parentElement;if(e.closest('svg'))continue;var b=e,side=0;while(b!==c&&/^inline$/.test(getComputedStyle(b).display))b=b.parentElement;if(b!==blk){end();blk=b;}
for(var q=b;q!==c;q=q.parentElement){var qs=getComputedStyle(q);side+=P(qs.paddingLeft)+P(qs.paddingRight)+P(qs.marginLeft)+P(qs.marginRight);}
var st=getComputedStyle(e);cv.font=st.fontStyle+' '+st.fontWeight+' '+st.fontSize+' '+st.fontFamily;var one=st.whiteSpace==='nowrap'||code;
var l=one?[x.data.trim()]:x.data.replace(DASH,'$1\u200b').split(/((?:[^\\S\u00a0]|\u200b)+)/);
l.forEach(function(t,i){if(i%2){end();return;}if(t)cur+=cv.measureText(t).width+(cur?0:side);});}
end();return Math.min(max,cap);};
var need=function(t,W){var m=[],span=[],cells=[];[].slice.call(t.rows).forEach(function(r){var i=0;[].slice.call(r.cells).forEach(function(c){while(span[i]){span[i]--;i++;}
var st=getComputedStyle(c),pad=P(st.paddingLeft)+P(st.paddingRight)+P(st.borderLeftWidth)+P(st.borderRightWidth)+1,nest=c.querySelector('table,svg,img');
if(c.colSpan===1){m[i]=Math.max(m[i]||0,(nest?0:wide(c,W*.5))+pad);cells.push([c,i]);}
for(var j=0;j<c.colSpan;j++)if(c.rowSpan>1)span[i+j]=c.rowSpan-1;i+=c.colSpan;});while(i<span.length){if(span[i])span[i]--;i++;}});
var cur=[];cells.forEach(function(x){if(!cur[x[1]])cur[x[1]]=x[0].getBoundingClientRect().width;});return {m:m,cur:cur,cells:cells};};
[].slice.call(document.querySelectorAll('table')).forEach(function(t){if(t.closest('.cover'))return;var W=t.getBoundingClientRect().width;if(!W)return;
var d=need(t,W),k=0,i,sum=function(l){return l.reduce(function(a,x){return a+(x||0);},0);};
var tight=function(){for(i=0;i<d.m.length;i++)if(d.m[i]>(d.cur[i]||W)+.5)return true;return false;};
if(!d.cells.length||!tight())return;for(i=0;i<d.m.length;i++)if(!d.cur[i])return;
var f=P(getComputedStyle(t).fontSize);while(sum(d.m)>W&&f>8.7){f=Math.max(8.67,f*.97);t.style.fontSize=f+'px';if(!k)t.querySelectorAll('th,td').forEach(function(c){c.style.paddingLeft=c.style.paddingRight='2px';});d=need(t,W);k++;}
var tot=sum(d.m),free=W-tot,more=d.m.map(function(x,j){return Math.max(0,d.cur[j]-x);}),all=sum(more)||1;
var w=d.m.map(function(x,j){return free<0?x/tot*100:(x+free*more[j]/all)/W*100;});
var cg=t.querySelector(':scope>colgroup');if(!cg){cg=document.createElement('colgroup');t.insertBefore(cg,t.firstChild);}cg.innerHTML=w.map(function(x){return '<col style="width:'+x.toFixed(2)+'%">';}).join('');
d.cells.forEach(function(x){x[0].style.width=w[x[1]].toFixed(2)+'%';});n++;t.dataset.fit=String(k);if(free<0)t.dataset.tight='1';});
return n;}
`;
/**
 * V247 (F-266, Enrico 19:56): Seiten-Vorlauf vor Paged.js – misst den Bericht auf Seitenbreite (178 mm) und setzt
 * `pg-break` (Seitenumbruch davor), wo ein Abschnitt, der auf eine Seite passt, sonst geteilt würde. Längere Abschnitte
 * fließen; darin bleiben Überschriften bei ihrem Inhalt und Blöcke (`.keep`, Abbildungen, Steckbrief-Blatt) ganz.
 * Wartet vorher, bis die Grafiken (Bilder) ihre Höhe haben.
 */
export const KEEP_SCRIPT = `function esKeep(){
var imgs=[].slice.call(document.images);
return Promise.all(imgs.map(function(i){return i.decode?i.decode().catch(function(){}):0;})).then(function(){
var mm=96/25.4,H=(297-22-20)*mm*0.99,FIT=H*0.95,b=document.body,w=b.style.width;b.style.width=((210-32)*mm)+'px';
var fr=document.createElement('style');fr.textContent='section,nav,div.keep,div.charterbox,div.annex__item{display:flow-root}';document.head.append(fr);
esFit();
var cs=function(e){return getComputedStyle(e);};
var hOf=function(e){var c=cs(e);return e.getBoundingClientRect().height+parseFloat(c.marginTop)+parseFloat(c.marginBottom);};
var forced=function(e){var c=cs(e);return c.breakBefore==='page'||c.pageBreakBefore==='always'||e.classList.contains('annex__item');};
var after=function(e){var c=cs(e);return c.breakAfter==='page'||c.pageBreakAfter==='always';};
var y=0,hold=false,qr=null,only=true; /* only: auf der Seite stehen bisher nur Überschriften – dann nie noch einmal umbrechen (A445) */
var row1=function(t){var hd=t.tHead,r=t.tBodies[0]&&t.tBodies[0].rows[0],c=cs(t);return (hd?hd.getBoundingClientRect().height:0)+(r?r.getBoundingClientRect().height:0)+parseFloat(c.marginTop);};
var first=function(n,nh){if(!n)return 0;if(n.tagName==='TABLE')return Math.min(nh,row1(n));var t=n.nextElementSibling;if(n.tagName==='P'&&t&&t.tagName==='TABLE')return hOf(n)+Math.min(hOf(t),row1(t));return Math.min(nh,90);};
var skip=function(e){var c=cs(e);return /^(SCRIPT|STYLE)$/.test(e.tagName)||e.classList.contains('bar')||e.classList.contains('pagelogo')||c.display==='none'||c.position==='fixed'||c.position==='absolute'||c.float!=='none';};
var brk=function(e){if(y<=0||only)return;var t=e;for(;;){var p=t.previousElementSibling;while(p&&skip(p))p=p.previousElementSibling;if(p||!t.parentElement||t.parentElement===b)break;t=t.parentElement;}t.classList.add('pg-break');y=0;only=true;};
var walk=function(list){for(var i=0;i<list.length;i++){var e=list[i];if(skip(e)){if(e.classList.contains('sheetqr'))qr=e;continue;}if(e.classList.contains('cover')){y=0;hold=false;only=true;continue;}
if(forced(e)){y=0;hold=false;only=true;}var h=hOf(e);
var q=qr&&qr.nextElementSibling===e?qr:null;qr=null;
if(/^H[2-4]$/.test(e.tagName)||e.classList.contains('tcont')||e.classList.contains('tcap')){if(q)h=Math.max(h,hOf(q));var j=i+1,ex=0;for(;;){while(list[j]&&skip(list[j]))j++;var nx=list[j];if(nx&&(/^H[2-4]$/.test(nx.tagName)||nx.classList.contains('sub')||nx.classList.contains('meta'))){ex+=hOf(nx);j++;continue;}break;}
var n=list[j],nh=n?hOf(n):0,whole=n&&nh+ex<=H;if(!hold&&y>0&&y+h+ex+(whole?nh:first(n,nh))>FIT)brk(q||e);y+=h;hold=whole;continue;}
if(h<=H){if(!hold&&y>0&&y+h>FIT)brk(e);hold=false;only=false;y+=h;if(y>H)y=y%H;}
else{if(e.tagName==='TABLE'&&!hold&&y>0&&y+row1(e)>FIT)brk(e);hold=false;if(e.tagName==='SECTION'||e.tagName==='NAV'||e.tagName==='DIV')walk([].slice.call(e.children));else{y=(y+h)%H;only=false;}}
if(after(e)){y=0;only=true;}}};
walk([].slice.call(b.children));
fr.remove();b.style.width=w;});}
${FIT_SCRIPT}/* nach dem Aufteilen: Seiten ohne Inhalt entfernen (Paged.js setzt bei zwei Umbrüchen am Seitenende eine leere Seite) */
function esDropBlank(){var ps=[].slice.call(document.querySelectorAll('.pagedjs_page'));var gone=0;ps.forEach(function(p){var c=p.querySelector('.pagedjs_page_content');var real=c&&[].slice.call(c.querySelectorAll('img,svg,table,figure')).some(function(x){return !x.closest('.pagelogo');});if(c&&!c.innerText.trim()&&!real){p.remove();gone++;}});
if(gone){var left=[].slice.call(document.querySelectorAll('.pagedjs_page'));left.forEach(function(p,i){p.dataset.pageNumber=String(i+1);});var root=document.querySelector('.pagedjs_pages');if(root)root.style.setProperty('--pagedjs-page-count',String(left.length));}
return gone;}
`;

/** A445: Bericht ohne Paged.js – Tabellen in der Breite der gedruckten Seite nachmessen (hochkant 178 mm, breite Formulare quer 269 mm) */
const FIT_PLAIN = `<script>${FIT_SCRIPT}(function(){var b=document.body,w=b.style.width,l=[].slice.call(document.querySelectorAll('section.wide'));b.style.width='178mm';l.forEach(function(e){e.style.width='269mm';});esFit();b.style.width=w;l.forEach(function(e){e.style.width='';});})();</script>`;

/**
 * V248: Tabellenkopf auf jeder Folgeseite wiederholen – Paged.js tut das nicht. Beim Setzen der ersten Zeile eines
 * Tabellenteils ohne Kopf wird der Kopf der Vorlage davor gesetzt; Paged.js misst ihn beim Umbruch mit.
 */
export const HEAD_REPEAT = `if(window.Paged&&Paged.registerHandlers)Paged.registerHandlers(class extends Paged.Handler{renderNode(c,n){if(!c||c.nodeType!==1||c.tagName!=='TR'||!n||!n.closest||n.closest('thead'))return;var tb=c.parentElement,t=tb&&tb.parentElement;if(!t||t.tagName!=='TABLE'||t.querySelector(':scope>thead'))return;var o=n.closest('table');if(!o||!o.tHead)return;var h=o.tHead.cloneNode(true);h.removeAttribute('data-ref');h.querySelectorAll('[data-ref]').forEach(function(e){e.removeAttribute('data-ref');});h.classList.add('thead--rep');t.insertBefore(h,tb);}});`;

/** V156: Paged.js teilt den Bericht vor dem Druck in Seiten und rechnet die Seitenzahlen im Inhalt (target-counter) */
function pagedScript(src: string): string {
  // Nach dem Aufteilen: Seitenzahlen aus der Seite, auf der das Kapitel steht (target-counter rechnet Paged.js 0.4 hier
  // nicht zuverlässig), Bildschirm-Ansicht als graue Fläche mit weißen Seiten (Paged.js verwirft @media screen) und
  // der Knopf „Drucken“ über den Seiten. Alles erst danach eingefügt, damit es nicht mit aufgeteilt wird.
  const after = `function(){
esDropBlank();
var pg=function(el){var p=el&&el.closest('.pagedjs_page');return p?(p.dataset.pageNumber||''):'';};
document.querySelectorAll('.toc__pg').forEach(function(s){var id=(s.getAttribute('href')||'').slice(1);s.textContent=pg(id&&document.getElementById(id));});
var st=document.createElement('style');st.textContent='@media screen{html{background:#8a8a8a;color-scheme:light}.pagedjs_pages{padding:56px 0 24px}.pagedjs_page{background:#fff;margin:0 auto 18px;box-shadow:0 1px 6px rgba(0,0,0,.45)}.bar--paged{position:fixed;top:0;left:0;right:0;z-index:9;text-align:center;padding:8px;background:#fff;border-bottom:1px solid #ccc}}@media print{.bar--paged{display:none}}';document.head.append(st);
var b=document.createElement('div');b.className='bar bar--paged';b.innerHTML='<button type="button" onclick="window.print()">Drucken bzw. als PDF sichern</button>';document.body.prepend(b);
document.documentElement.dataset.paged='fertig';}`;
  // Vorher: Grafiken als Bild (ein Block) – sonst versucht Paged.js, den SVG-Text zu teilen, und bricht ab
  const before = `function(){document.querySelectorAll('figure > svg').forEach(function(s){if(!s.getAttribute('xmlns'))s.setAttribute('xmlns','http://www.w3.org/2000/svg');var vb=(s.getAttribute('viewBox')||'').split(/\\s+/);if(vb.length===4){s.setAttribute('width',vb[2]);s.setAttribute('height',vb[3]);}var i=document.createElement('img');i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(s));i.alt=(s.querySelector('title')||{}).textContent||'Abbildung';i.className='fig';s.replaceWith(i);});}`;
  return `<script>${KEEP_SCRIPT}window.PagedConfig={auto:true,before:function(){(${before})();return esKeep();},after:${after}};</script><script src="${esc(src)}"></script><script>${HEAD_REPEAT}</script>`;
}
function layoutCss(p: Project): string {
  if (!p.layout) return '';
  const l = layoutOf(p);
  const D = REPORT_LAYOUT;
  const css: string[] = [];
  if (l.ink !== D.ink) css.push(`body { color: ${l.ink}; }`);
  if (l.head !== D.head) css.push(`td.is-strong, .over, .toc__main > a, h2.chap { color: ${l.head}; }`);
  if (l.label !== D.label) css.push(`th, table.kv th, table.charter .grid th { background: ${l.label}; }`);
  if (l.line !== D.line) css.push(`th, td { border-color: ${l.line}; } h2 { border-bottom-color: ${l.line}; }`);
  if (l.muted !== D.muted) css.push(`.calc, .meta, .icb, .sub { color: ${l.muted}; }`);
  // V155 (G3 Rest): Schrift und Größen, Tabellen (Kopf, Raster)
  if (l.font !== D.font) css.push(`body { font-family: ${FONT_CSS[l.font]}; }`);
  if (l.textSize !== D.textSize) css.push(`body { font-size: ${(10.5 * l.textSize) / 100}pt; }`);
  if (l.headFont !== D.headFont) css.push(`h1, h2, h3 { font-family: ${FONT_CSS[l.headFont]}; }`);
  if (l.headSize !== D.headSize) css.push(`h1 { font-size: ${(20 * l.headSize) / 100}pt; } h2 { font-size: ${(13 * l.headSize) / 100}pt; } h3 { font-size: ${(11 * l.headSize) / 100}pt; }`);
  if (l.tableSize !== D.tableSize) css.push(`table { font-size: ${(9 * l.tableSize) / 100}pt; } section.wide table { font-size: ${(8 * l.tableSize) / 100}pt; }`);
  // V158: die Zeilenköpfe im Steckbrief (Starttermin …) behalten ihren hellen Grund – dort keine weiße Schrift (sonst unlesbar)
  if (l.tableHead !== D.tableHead) css.push(`thead th, table.wpsheet th.wpsheet__head { background: ${l.tableHead}; color: ${textOn(l.tableHead)}; } table.charter .grid thead th { color: inherit; }`);
  if (l.tableGrid === 'rows') css.push('th, td { border-left-color: transparent; border-right-color: transparent; }');
  if (l.tableGrid === 'none') css.push('th, td { border-color: transparent; } table.wpsheet { border-color: transparent; }');
  return css.join(' ');
}
