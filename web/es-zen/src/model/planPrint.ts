/**
 * A449 (Enrico 21.12. 18:47): Trainingsplan als PDF zum Drucken – Tabelle wie auf dem Blatt (Übungen × Tage) und je Übung die Steigerungskurve.
 * Hell, Zeilen abwechselnd grau und weiß, keine Schatten; keine Bewertung. Bis 21 Trainings eine Spalte je Training, sonst je Monat.
 */
import * as D from './data';
import { exCurve } from './exCurve';
import type { Rgb } from './pdf';
import { type PrintSpan, printSay } from './planPdf';
import { Doc, END, GREY, type Kit, L, LINE, type Out, R, SOFT, safe, scale, stampOf } from './report';
import * as T from './training';
import { de } from './units';
import type { Curve } from './vitalCurve';

/** Orange wie die Kurve in der App, für Papier dunkler */
export const PAPER_ORANGE: Rgb = [0.84, 0.36, 0.02];
const NAME = 158, PER_ROW = 6, EACH = 21; // Breite der Namen, Spalten je Block, so viele Trainings einzeln
const wd = (d: string) => D.dayDate(d).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
/** Spalten je Block: sechs, damit „10 · 10 · 10“ in eine Zeile passt – sieben, wenn sonst eine einzelne Spalte übrig bliebe */
export const perRow = (n: number): number => (n > PER_ROW && n % PER_ROW === 1 ? Math.ceil(n / Math.floor(n / PER_ROW)) : PER_ROW);
export interface PrintCol { head: string; sub: string; cells: string[]; dur: string }
/** Vorgaben einer Übung aus dem Plan in einer Zeile */
export const goalText = (e: T.Exercise | undefined): string => (e ? [e.goal && `Ziel ${e.goal}`, e.sets && `${e.sets} Sätze`, e.kgStd && `${de(e.kgStd)} kg`, e.band, e.side && 'je Seite'].filter(Boolean).join(' · ') : '');
/** Spalten der Tabelle: je Training, bei vielen je Monat (Zahl der Trainings und der letzte Wert) */
export function printCols(t: ReturnType<typeof T.tableOf>): { cols: PrintCol[]; monthly: boolean } {
  const cell = (c: T.Done | null | undefined) => (!c ? '' : c.count === 'ok' ? '✓' : T.doneText(c)); const min = (n: number) => (n ? `${de(n)} Min.` : '');
  if (t.sessions.length <= EACH) return { monthly: false, cols: t.sessions.map((s, k) => ({ head: T.dayLabel(s.day), sub: wd(s.day), cells: t.rows.map((r) => cell(r.cells[k])), dur: min(s.min ?? 0) })) };
  const by = new Map<string, number[]>(); t.sessions.forEach((s, k) => by.set(s.day.slice(0, 7), [...(by.get(s.day.slice(0, 7)) ?? []), k]));
  return { monthly: true, cols: [...by].map(([m, l]) => ({ head: D.dayDate(`${m}-01`).toLocaleDateString('de-DE', { month: 'short' }).replace('.', ''), sub: m.slice(0, 4), dur: min(l.reduce((a, k) => a + (t.sessions[k]!.min ?? 0), 0)),
    cells: t.rows.map((r) => { const h = l.map((k) => r.cells[k]).filter((c) => !!c); const z = h.at(-1); return !z ? '' : `${h.length}×${z.count === 'ok' ? '' : `\n${T.doneText(z)}`}`; }) })) };
}
function table(doc: Doc, names: { name: string; goal: string; group?: string }[], cols: PrintCol[]) {
  const pdf = doc.pdf; const size = 9, lh = 12; const per = perRow(cols.length); const blocks = Math.max(1, Math.ceil(cols.length / per));
  for (let b = 0; b < blocks; b++) {
    const part = cols.slice(b * per, (b + 1) * per); const cw = (R - L - NAME) / (blocks > 1 ? per : Math.max(3, part.length));
    const head = () => { part.forEach((c, k) => { const x = L + NAME + cw * (k + 0.5); pdf.text(x, doc.y + 11, c.head, 10, { bold: true, align: 'center' }); pdf.text(x, doc.y + 22, c.sub, 8.5, { color: SOFT, align: 'center' }); }); pdf.text(L + 6, doc.y + 11, 'Übung', 10, { bold: true }); doc.y += 27; pdf.path([L, doc.y, R, doc.y], 1, PAPER_ORANGE); };
    if (b) doc.gap(16); doc.need(90); head();
    const line = (name: string[], goal: string[], cells: string[], i: number, bold = true) => {
      const l = cells.map((c) => (c ? pdf.wrap(c, size, cw - 6) : [])); const h = Math.max(name.length * 13 + goal.length * 11, ...l.map((x) => x.length * lh)) + 9;
      if (doc.y + h > END) { doc.page(); head(); }
      if (i % 2 === 0) pdf.rect(L, doc.y, R - L, h, GREY);
      name.forEach((t, k) => pdf.text(L + 6, doc.y + 13 + k * 13, t, 10.5, { bold })); goal.forEach((t, k) => pdf.text(L + 6, doc.y + 12 + name.length * 13 + k * 11, t, 8.5, { color: SOFT }));
      l.forEach((x, k) => x.forEach((t, m) => pdf.text(L + NAME + cw * (k + 0.5), doc.y + 13 + m * lh, t, size, { align: 'center' }))); doc.y += h;
    };
    names.forEach((n, i) => {
      if (n.group && n.group !== names[i - 1]?.group) { if (doc.y + 50 > END) { doc.page(); head(); } pdf.text(L + 6, doc.y + 15, n.group, 9.5, { bold: true, color: PAPER_ORANGE }); doc.y += 20; }
      line(pdf.wrap(n.name, 10.5, NAME - 12, true), n.goal ? pdf.wrap(n.goal, 8.5, NAME - 12) : [], part.map((c) => c.cells[i]!), i);
    });
    if (part.some((c) => c.dur)) line(['Dauer'], [], part.map((c) => c.dur), names.length, false);
  }
}
const CW = (R - L - 24) / 2, CH = 86; // zwei Kurven nebeneinander
function curveAt(doc: Doc, x: number, y: number, c: Curve) {
  const pdf = doc.pdf; const first = c.points[0]!, last = c.points.at(-1)!; const unit = c.unit === 'Sekunden' ? ' s' : ''; const name = pdf.wrap(c.name, 11, CW, true);
  pdf.text(x, y + 11, name.length > 1 ? `${name[0]!.replace(/\s+$/, '')} …` : name[0]!, 11, { bold: true }); pdf.text(x, y + 24, `${c.points.length} Trainings · zuerst ${de(first.v)}${unit}, zuletzt ${de(last.v)}${unit}`, 9, { color: SOFT });
  const { lo, hi, marks } = scale({ kind: 'line', values: c.points.map((q) => q.v) }); const x0 = x + 30, w = CW - 30, top = y + 34; const Y = (v: number) => top + CH - ((v - lo) / (hi - lo)) * CH;
  for (const m of marks) { pdf.path([x0, Y(m), x + CW, Y(m)], 0.5, LINE); pdf.text(x0 - 5, Y(m) + 3, de(m), 8.5, { color: SOFT, align: 'right' }); }
  pdf.path(c.points.flatMap((q) => [x0 + q.at * w, Y(q.v)]), 1.8, PAPER_ORANGE); const r = c.points.length > 40 ? 1.3 : 2.5; for (const q of c.points) pdf.circle(x0 + q.at * w, Y(q.v), r, PAPER_ORANGE);
  // Tage unter der Achse, ohne dass sie sich berühren
  let end = -Infinity; for (const t of c.ticks) { const half = pdf.width(t.label, 8.5) / 2; const at = Math.min(x + CW - half, Math.max(x0 + half, x0 + t.at * w)); if (at - half < end + 6) continue; pdf.text(at, top + CH + 13, t.label, 8.5, { color: SOFT, align: 'center' }); end = at + half; }
}
export async function planPdf(kit: Kit, p: D.Profile, id: string, span: PrintSpan, days: string[]): Promise<Out> {
  const now = kit.now ?? new Date(); const plan = T.planOf(p, id); const doc = new Doc(kit, PAPER_ORANGE); const to = days.at(-1)!; const t = T.tableOf(p, id, 1e6, days); const name = plan?.name ?? 'Trainingsplan'; const n = t.sessions.length;
  doc.title(name, `${p.name} · ${printSay(span, days)}`);
  doc.para(n ? `${n} ${n === 1 ? 'Training' : 'Trainings'} in ${days.length === 1 ? 'diesem Tag' : 'dieser Zeit'}. Leer heißt: nicht gemacht.`.replace('in diesem Tag', 'an diesem Tag') : 'In dieser Zeit steht kein Training. Hier ist der Plan mit deinen Vorgaben.', 10.5, SOFT); doc.gap(8);
  const { cols, monthly } = printCols(t); if (monthly) { doc.para('Je Monat: oben, wie oft die Übung dran war, darunter der letzte Wert.', 9.5, SOFT); doc.gap(4); }
  table(doc, t.rows.map((r) => ({ name: r.name, goal: goalText(plan?.ex.find((e) => e.id === r.ex)), group: r.group })), cols);
  // Kurven: immer alle Trainings bis zum letzten Tag des Zeitraums (Enrico 21.12. 14:57 „immer in Gänze“), nie, was danach kam
  const until = { train: { sessions: T.sessionsOf(p).filter((s) => s.day <= to) } }; const all = t.rows.map((r) => ({ r, ...exCurve(until, r.ex, r.name) })); const curves = all.flatMap((x) => (x.curve ? [x.curve] : []));
  const rest = all.filter((x) => !x.curve).map((x) => x.r.name);
  if (curves.length) {
    const h = CH + 62; doc.head('Steigerungskurven', h + 60); doc.para(`Alle Trainings bis ${T.dayLabel(to)}${to.slice(0, 4)}. Mehrere Sätze sind zusammengezählt.${rest.length ? ` Ohne Kurve, weil nur abgehakt oder noch keine zwei Trainings: ${rest.join(', ')}.` : ''}`, 10, SOFT); doc.gap(8);
    for (let i = 0; i < curves.length; i += 2) { doc.need(h); curveAt(doc, L, doc.y, curves[i]!); if (curves[i + 1]) curveAt(doc, L + CW + 24, doc.y, curves[i + 1]!); doc.y += h; }
  }
  else if (n) { doc.gap(14); doc.para('Steigerungskurven gibt es ab zwei Trainings mit Wiederholungen oder Sekunden.', 10, SOFT); }
  return doc.out(`ES-zen_Trainingsplan_${safe(name)}_${days[0]}${days.length > 1 ? `_bis_${to}` : ''}.pdf`, name, `ES-zen · erstellt am ${stampOf(now)}`);
}
