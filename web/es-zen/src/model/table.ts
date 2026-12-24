/** A355 (F-282, E4): Tabellen für Excel – je Kategorie eine CSV-Datei (Strichpunkt, Komma als Dezimalzeichen, UTF-8 mit Kennung), mehrere als ZIP. */
import { type Book, STATUS, bookOf, fieldsOf, filled, inOrder, isInk, pagesOf, pagesOn } from './books';
import * as D from './data';
import { addExtras } from './extras';
import { fromEntry, gramsIn, thcIn } from './habitRate';
import { agreed, groupOf, habitsOf } from './habits';
import { bogenOf, maxOf, subOf, testsOf } from './screen';
import { type CatId, answers, dayNutrients, drinkName, isCalm, habitOn, isDrink, mlOf, vitalOn } from './stats';
import { workDay, workOf, workedOf } from './work';
import { kindOf, toShown, unitOf, vitalsOf } from './vitals';
import { MED_GROUPS, WEEK, inMedsPart, medLinesOf, medsOf, medsOk, praxisName, ticked } from './meds';
import { fuerLong } from './medLabel';
import { EFFORT, LEVELS, qty, unitName } from './units';
import { COUNTS, sessionsOf, totalOf } from './training';

type Cell = string | number | null | undefined;
/** Text, den Excel als Formel ausführen würde, bekommt ein Hochkomma davor */
const cell = (c: Cell): string => {
  if (c == null) return '';
  if (typeof c === 'number') return String(c).replace('.', ',');
  const t = /^[=+\-@\t]/.test(c) ? `'${c}` : c;
  return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const csv = (rows: Cell[][]): string => `﻿${rows.map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`;
const date = (k: string) => k.split('-').reverse().join('.');

export function tables(s: Pick<D.State, 'foods'>, p: D.Profile, days: string[], want: (c: CatId) => boolean): { name: string; text: string }[] {
  const all = days.flatMap((d) => D.entriesOf(p, d));
  const notes = want('notizen');
  const out: { name: string; text: string }[] = [];
  const add = (id: CatId, name: string, head: string[], rows: Cell[][]) => { if (want(id) && rows.length) out.push({ name: `${name}.csv`, text: csv([head, ...rows]) }); };
  const n = (e: D.Entry) => (notes ? [e.note] : []);
  const N = notes ? ['Notiz'] : [];
  const inside = (e: D.Entry) => e.dish && `${e.dish.parts.map((a) => `${a.name} (${qty(a.amount, a.unit ?? '')})`).join(', ')}${e.dish.makes === 1 ? '' : ` für ${qty(e.dish.makes, e.unit)}`}`;
  // A377 (Doc A374, M7): Medikamente als Tabelle – nur mit Einwilligung und nur angetippt (wie im Bericht), nie eingeordnet.
  // Plan samt früheren Ständen (M11), dazu jede abgehakte Einnahme. Nicht Abgehaktes steht nicht als Zeile da (kein „verpasst“).
  if (medsOk(p) && days.length) {
    const first = days[0]!, last = days.at(-1)!;
    const when = (x: { need?: true; times: string[]; days?: number[] }) => [x.need ? 'bei Bedarf' : x.times.join(', '), x.need ? '' : x.days?.length && x.days.length < 7 ? x.days.map((d) => WEEK[d - 1]).join(', ') : 'täglich'] as const;
    const art = (g: string | undefined) => (g ? MED_GROUPS.find((x) => x.id === g)?.name : undefined);
    add('medikation', 'Medikamente', ['Medikament', 'Stärke', 'Menge je Einnahme', 'Uhrzeiten', 'Wochentage', 'Art', 'Seit', 'Bis', 'Praxis', 'Vermerk', 'Stand', 'Abgehakt im Zeitraum', 'Indikation', 'Quelle zu Indikation', 'Wirkstoff', 'Form', 'PZN'], medsOf(p).flatMap((m) => {
      const info = [m.fuer?.text, m.fuer && fuerLong(m.fuer.src), m.wirk, m.form, m.pzn] as Cell[]; // A380 (MD3/MD4)
      const now = m.from <= last && (!m.to || m.to >= first) ? [[m.name, m.strength, m.dose, ...when(m), art(m.group), date(m.from), m.to && date(m.to), praxisName(p, m.praxis), m.note, 'aktuell', ((t) => (t ? `an ${t.x} von ${t.y} ${t.y === 1 ? 'Tag' : 'Tagen'}` : ''))(ticked(p, m, days)), ...info] as Cell[]] : [];
      const old = (m.was ?? []).filter((w) => w.from <= last && w.until >= first).map((w): Cell[] => [m.name, w.strength, w.dose, ...when(w), art(w.group), date(w.from), date(w.until), praxisName(p, w.praxis), w.note, 'früherer Stand', '', ...info]);
      return [...now, ...old];
    }));
    const byId = new Map((p.meds?.list ?? []).map((m) => [m.id, m] as const));
    add('medikation', 'Medikamente_Einnahmen', ['Datum', 'Uhrzeit', 'Medikament', 'Stärke', 'Menge', 'Geplant'], (p.meds?.takes ?? []).filter((x) => !x.gone && days.includes(x.day)).sort((a, b) => a.day.localeCompare(b.day) || (a.time || a.slot || '').localeCompare(b.time || b.slot || '')).map((x) => { const m = byId.get(x.med); return [date(x.day), x.time, m?.name, m?.strength, x.dose ?? m?.dose, x.slot ? `geplant ${x.slot}` : 'bei Bedarf']; }));
    // A401 (Doc A399 MB8): einmal Genommenes – Art, Name mit Stärke, Menge, nie eingeordnet
    add('medikation', 'Medikamente_ohne_Plan', ['Datum', 'Uhrzeit', 'Art', 'Medikament', 'Menge', 'Ärztlich verordnet'], medLinesOf(p, days, (g) => habitOn(p, g)).map((x) => [date(x.day), x.time, art(x.group), x.title, x.dose, x.rx ? 'ja' : '']));
  }
  add('essen', 'Essen', ['Datum', 'Uhrzeit', 'Bezeichnung', 'Menge', 'Einheit', 'Dazu', 'Wie es ging', ...N, 'Zutaten'], all.filter((e) => e.cat === 'essen').map((e) => [date(e.day), e.time || e.label, e.name, e.amount, unitName(e.unit), e.adds && D.addsText(e.adds), e.how, ...n(e), inside(e)]));
  add('trinken', 'Trinken', ['Datum', 'Uhrzeit', 'Bezeichnung', 'Menge', 'Einheit', 'ml', 'Dazu', 'Wie es ging', ...N, 'Zutaten'], all.filter((e) => isDrink(s, e)).map((e) => (e.cat === 'trinken' ? [date(e.day), e.time || e.label, e.name, e.amount, unitName(e.unit), mlOf(s, e), e.adds && D.addsText(e.adds), e.how, ...n(e), inside(e)] : [date(e.day), e.time || e.label, drinkName(s, e), mlOf(s, e), 'ml', mlOf(s, e), `mit ${e.name}`, e.how, ...n(e)])));
  const nut = days.map((d) => [d, dayNutrients(s, D.entriesOf(p, d))] as const).filter(([, x]) => x.sum.kcal !== undefined || x.extra.length);
  const more = addExtras(nut.map(([, x]) => x.extra));
  add('naehr', 'Naehrwerte', ['Datum', ...D.NUTRIENTS.map(([, name, u]) => `${name} (${u})`), 'Einträge ohne Nährwerte', ...more.map((x) => `${x.name} (${x.unit}, soweit angegeben)`)], nut.map(([d, x]) => [date(d), ...D.NUTRIENTS.map(([id]) => x.sum[id]), x.missing, ...more.map((m) => { const v = x.extra.find((y) => y.id === m.id)?.v; return v === undefined ? undefined : +v.toFixed(3); })]));
  add('gewicht', 'Gewicht', ['Datum', 'kg'], p.base.weights.filter((w) => days.includes(w.day)).map((w) => [date(w.day), w.kg]));
  add('koerper', 'Koerperwerte', ['Datum', 'Uhrzeit', 'Wert', 'Messung', 'Unterer Wert', 'Einheit', 'Wann', ...N], days.flatMap((d) => vitalsOf(p, d)).filter((x) => vitalOn(p, x.kind)).map((x) => [date(x.day), x.time, kindOf(x.kind).name, toShown(x.kind, x.v, p.body?.mmol), x.v2, unitOf(kindOf(x.kind), p.body?.mmol), x.when, ...(notes ? [x.note] : [])]));
  const move = (l: D.Entry[]) => l.map((e) => [date(e.day), e.time || e.label, e.name, e.amount, unitName(e.unit), e.effort ? EFFORT[e.effort - 1] : '', e.how, ...n(e)]);
  const MOVE = ['Datum', 'Uhrzeit', 'Aktivität', 'Menge', 'Einheit', 'Anstrengung', 'Wie es war', ...N];
  add('aktiv', 'Aktivitaeten', MOVE, move(all.filter((e) => e.cat === 'bewegung' && !isCalm(e))));
  // A392 (Doc A390, Stufe 1): je Übung eines Trainings eine Zeile, wie die Abschrift an jenem Tag; leer heißt nicht gemacht (keine Zeile)
  const inSpan = new Set(days);
  add('training', 'Training', ['Datum', 'Uhrzeit', 'Plan', 'Dauer (Min.)', 'Übung', 'Gruppe', 'Zählart', 'Werte je Satz', 'Summe', 'kg', 'Band oder Hilfsmittel', 'Je Seite', ...N], sessionsOf(p).filter((x) => inSpan.has(x.day)).flatMap((x) => (x.done.length ? x.done : [null]).map((d): Cell[] => [date(x.day), x.start, x.planName, x.min, d?.name, d?.group, d && COUNTS.find((c) => c.id === d.count)!.name, d && d.count !== 'ok' ? d.v.join(' | ') : d ? 'erledigt' : '', d && d.count !== 'ok' ? totalOf(d) : undefined, d?.kg, d?.band, d?.side ? 'ja' : '', ...(notes ? [x.note] : [])])));
  add('medi', 'Meditation_und_Ruhe', MOVE, move(all.filter(isCalm)));
  add('befinden', 'Befinden', ['Datum', 'Uhrzeit', 'Befinden', 'Stärke', ...N], all.filter((e) => e.cat === 'befinden' && !e.sleep).map((e) => [date(e.day), e.time || e.label, e.name, e.amount ? LEVELS[e.amount - 1] : '', ...n(e)]));
  add('schlaf', 'Schlaf', ['Datum', 'Zu Bett', 'Auf', 'Stunden', 'Wie es war', 'Nachts wach', ...N], all.filter((e) => e.sleep).map((e) => [date(e.day), e.sleep!.to, e.sleep!.up, +(D.sleepMinutes(e.sleep!) / 60).toFixed(2), e.how, e.sleep!.woke?.join(', '), ...n(e)]));
  add('arbeit', 'Arbeit_und_Erholung', ['Datum', 'Beginn', 'Ende', 'Pause (Min.)', 'Arbeitszeit (Std.)', 'Ruhezeit davor (Std.)', ...N], days.flatMap((d) => workOf(p, d).map((x, i) => { const rest = i ? null : workDay(p, d)!.rest; return [date(d), x.from, x.to, x.pause, +(workedOf(x) / 60).toFixed(2), rest === null ? undefined : +(rest / 60).toFixed(2), ...(notes ? [x.note] : [])]; })));
  if (agreed(p)) {
    const round = (x: number | null | undefined) => (x == null ? undefined : +x.toFixed(1));
    add('gewohn', 'Gewohnheiten', ['Datum', 'Uhrzeit', 'Gruppe', 'Bezeichnung', 'Stärke', 'Anzahl', 'Größe (ml)', 'Alkohol (%)', 'Alkohol (g, geschätzt)', 'Koffein (mg, geschätzt)', 'Menge in eigenen Worten', 'Wie genommen', 'Cannabis (g)', 'THC (%)', 'CBD (%)', 'THC (mg, geschätzt)', 'Ärztlich verordnet', 'Steht unter Trinken', ...N], days.flatMap((d) => [
      ...habitsOf(p, d).filter((h) => habitOn(p, h.group) && !inMedsPart(p, h.group)).map((h): Cell[] => [date(d), h.time, groupOf(h.group).name, h.name, h.str, h.n, h.ml, h.vol, round(gramsIn(h)), h.mg ? round(h.mg * (h.n ?? 1)) : undefined, h.dose, h.way, h.gr, h.thc, h.cbd, round(thcIn(h)), h.rx ? 'ja' : '', '', ...(notes ? [h.note] : [])]),
      ...D.entriesOf(p, d).flatMap((e) => fromEntry(s, e)).filter((x) => !x.low && habitOn(p, x.group)).map((x): Cell[] => [date(d), x.time, groupOf(x.group).name, x.name, undefined, undefined, undefined, undefined, round(x.g), round(x.mg), undefined, undefined, undefined, undefined, undefined, undefined, '', 'ja', ...(notes ? [''] : [])]),
    ]));
    add('gewohn', 'Frageboegen', ['Datum', 'Fragebogen', 'Stoff', 'Punkte', 'Höchstens'], habitOn(p, 'tests') ? testsOf(p).filter((t) => days.includes(t.day)).reverse().map((t) => [date(t.day), bogenOf(t.kind).name, t.kind === 'assist' ? subOf(t.sub)?.name : bogenOf(t.kind).about, t.points, maxOf(t.kind, t.sub)]) : []);
  }
  add('notizen', 'Kurznotizen', ['Datum', 'Kurznotiz'], days.filter((d) => p.notes[d]?.trim()).map((d) => [date(d), p.notes[d]]));
  add('momente', 'Workbooks', ['Datum', 'Uhrzeit', 'Workbook', 'Stand', 'Frage', 'Antwort'], days.flatMap((d) => pagesOn(p, d)).flatMap((x) => answers(p, x).map((a) => [date(x.day), x.time, bookOf(p, x.book)?.name, STATUS.find((t) => t.id === x.status)!.name, a.q, a.a])));
  return out;
}

/**
 * Workbooks als Tabellen (17.12.): je Workbook eine Datei, je Eintrag eine Zeile, je Frage eine Spalte – mit allen Einträgen, auch ohne
 * Datum. Ohne `only` alle Workbooks und die Spielregeln.
 */
export function bookTables(p: D.Profile, only?: Book): { name: string; text: string }[] {
  const out: { name: string; text: string }[] = [];
  const add = (title: string, rows: Cell[][]) => {
    const base = title.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '') || 'Workbook';
    let name = base; for (let i = 2; out.some((x) => x.name.toLowerCase() === `${name}.csv`.toLowerCase()); i++) name = `${base}_${i}`;
    out.push({ name: `${name}.csv`, text: csv(rows) });
  };
  for (const b of only ? [only] : p.books) {
    const pages = inOrder(pagesOf(p, b.id));
    if (!pages.length) continue;
    const fields = fieldsOf(b).filter((f) => !f.off || pages.some((x) => filled(x.values[f.id])));
    const twice = (n: string) => fields.filter((f) => f.name === n).length > 1;
    const head = fields.map((f) => (twice(f.name) ? `${f.name} (${b.parts.find((x) => x.fields.includes(f))?.name ?? ''})` : f.name));
    add(b.name, [['Datum', 'Uhrzeit', 'Stand', ...head], ...pages.map((x) => [x.undated ? 'ohne Datum' : date(x.day), x.time, STATUS.find((t) => t.id === x.status)!.name, ...fields.map((f) => { const v = x.values[f.id]; return !filled(v) ? null : typeof v === 'number' ? v : isInk(v) ? '(Gekritzeltes)' : answers(p, { ...x, values: { [f.id]: v! } })[0]?.a; })])]);
  }
  if (!only && p.rules.list.length) add(p.rules.name, [['Satz', 'Aus'], ...p.rules.list.map((r) => { const from = p.pages.find((x) => x.id === r.page); return [r.text, from && `${bookOf(p, from.book)?.name ?? ''}${from.undated ? '' : `, ${date(from.day)}`}`]; })]);
  return out;
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b: Uint8Array): number => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** ZIP ohne Kompression – die Tabellen sind klein, jedes Gerät öffnet sie */
export function zip(files: { name: string; text: string }[], at = new Date()): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const time = (at.getHours() << 11) | (at.getMinutes() << 5) | (at.getSeconds() >> 1);
  const day = ((at.getFullYear() - 1980) << 9) | ((at.getMonth() + 1) << 5) | at.getDate();
  const parts: Uint8Array[] = []; const dir: Uint8Array[] = []; let pos = 0;
  const head = (sig: number, fields: [number, 2 | 4][], name: Uint8Array) => { const b = new Uint8Array(4 + fields.reduce((a, [, n]) => a + n, 0) + name.length); const v = new DataView(b.buffer); v.setUint32(0, sig, true); let o = 4; for (const [x, n] of fields) { if (n === 2) v.setUint16(o, x, true); else v.setUint32(o, x, true); o += n; } b.set(name, o); return b; };
  for (const f of files) {
    const name = enc.encode(f.name); const data = enc.encode(f.text); const crc = crc32(data);
    const core: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [time, 2], [day, 2], [crc, 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
    const local = head(0x04034b50, core, name);
    dir.push(head(0x02014b50, [[20, 2], ...core, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]], name));
    parts.push(local, data); pos += local.length + data.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0);
  const end = head(0x06054b50, [[0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [pos, 4], [0, 2]], new Uint8Array());
  const all = [...parts, ...dir, end]; const out = new Uint8Array(pos + size + end.length); let o = 0;
  for (const x of all) { out.set(x, o); o += x.length; }
  return out;
}
