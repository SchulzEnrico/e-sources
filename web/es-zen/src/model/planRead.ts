/**
 * A391 (F-282, Doc A390 P11): „Plan übernehmen“ – Text (aus der Texterkennung eines Fotos oder eingefügt), CSV (Strong, Hevy,
 * allgemein) und ES-zen-Datei werden zu einem Entwurf. Nie direkt übernehmen: Der Entwurf geht immer in eine Vorschau „bitte
 * prüfen“. Lieber leer als geraten – Unklares (fehlende Werte in einer Zeile, Handschrift ohne Übung) bleibt leer.
 */
import { addDays, dayKey, newId } from './data';
import { type Count, type Done, type Exercise, MAX, type Plan, type Session, type TrainArea, cleanTrain, newPlan, putPlan, putSession, sessionsOf } from './training';

/** Ein Wert im Entwurf: Zahlen je Satz, „erledigt“ oder leer */
export type Cell = { v: number[]; kg?: number } | 'ok' | null;
export interface DraftEx { name: string; count: Count; group?: string; band?: string; sets?: number; kg?: true; goal?: string; how?: string; /** Werte dieser Zeile sind nicht eindeutig – bitte prüfen */ unsure?: true; cells: Cell[] }
export interface Draft { name?: string; /** A415 (R2a): reine Namensliste – die erste Zeile könnte der Name des Plans sein; `headName` = Vorschlag für den Haken */ head?: true; headName?: boolean; days: string[]; ex: DraftEx[]; /** z. B. Zahlen ohne Übung (Handschrift unter den Tagen) – nicht übernommen */ left: string[]; from: 'text' | 'csv' | 'file' }

/** „5.12.“ oder „05.12.2026“ → Tag; ohne Jahr der letzte solche Tag bis heute */
export function dayOf(t: string, today: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})?$/.exec(t.trim()); if (!m) return null;
  const d = Number(m[1]), mo = Number(m[2]); if (d < 1 || d > 31 || mo < 1 || mo > 12) return null;
  const p = (n: number) => String(n).padStart(2, '0');
  if (m[3]) { const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]); return `${y}-${p(mo)}-${p(d)}`; }
  const y = Number(today.slice(0, 4)); const k = `${y}-${p(mo)}-${p(d)}`;
  return k > today ? `${y - 1}-${p(mo)}-${p(d)}` : k;
}
const DONE = /^[xX×✓✔☑]$/;
const VALUE = /^\d{1,4}([,.]\d)?$/;
/** Band oder Hilfsmittel aus dem Namen, z. B. „rotes Band“, „Band (grau)“ */
export function bandIn(name: string): string | undefined {
  const m = /\b(\p{L}+es\s+Band|Band\s*\(\p{L}+\)|Band\s+\p{L}+)\b/u.exec(name) ?? /\bmit\s+(Band\s*\(\p{L}+\))/u.exec(name);
  return m ? m[1]!.replace(/\s+/g, ' ').replace(/[()]/g, '').replace(/^Band (\p{L}+)$/u, 'Band $1') : undefined;
}
const clean = (t: string) => t.replace(/[|¦_—–]+/g, ' ').replace(/\s[.,·'`]\s/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Text wie auf einem Blatt: Kopfzeile mit Tagen („Nr Übung 5.12. 6.12. …“), darunter je Zeile Nummer (optional), Übung und Werte
 * je Tag. Zeilen ohne Übung (nur Zahlen, z. B. 76 75 handschriftlich) werden nicht übernommen, sondern genannt.
 */
export function readPlanText(text: string, today: string): Draft {
  const lines = text.split(/\r?\n/).map(clean).filter(Boolean);
  let dates: string[] = []; const ex: DraftEx[] = []; const left: string[] = []; let name: string | undefined;
  for (const line of lines) {
    const words = line.split(' ');
    const ds = words.map((w) => dayOf(w, today)).filter((d): d is string => !!d);
    // A398 (Selbstprüfung): ein einzelner Tag zählt als Kopf, wenn sonst nur „Nr“/„Übung“ dasteht – vorher landeten die Werte dann auf heute
    const headOnly = words.every((w) => dayOf(w, today) || /^(nr\.?|übung(en)?|uebung(en)?)$/i.test(w));
    if ((ds.length >= 2 || (ds.length === 1 && headOnly)) && !dates.length) { dates = ds; continue; }
    // Werte von hinten: Zahlen und Haken
    const vals: string[] = []; let i = words.length;
    while (i > 0 && (VALUE.test(words[i - 1]!) || DONE.test(words[i - 1]!))) vals.unshift(words[--i]!);
    let head = words.slice(0, i);
    if (head.length && /^\d{1,2}[.)]?$/.test(head[0]!)) head = head.slice(1); // laufende Nummer
    const title = head.join(' ').replace(/^[^\p{L}]+/u, '').trim();
    if (!title) { if (vals.length > 1 && ex.length) left.push(vals.join(' ')); continue; } // eine Zahl allein: leere Zeile mit Nummer
    if (!dates.length && !vals.length) { if (!name && !/^(nr|übung)\b/i.test(title)) name = title; continue; }
    if (/^nr\b/i.test(title) && !vals.length) continue;
    if (title.length < 3 || !/\p{L}{3}/u.test(title)) continue;
    const cells: Cell[] = vals.map((v) => (DONE.test(v) ? 'ok' : Number(v.replace(',', '.')) > 0 ? { v: [Number(v.replace(',', '.'))] } : null));
    ex.push({ name: title, count: 'wdh', ...(bandIn(title) ? { band: bandIn(title)! } : {}), ...(/dehn/i.test(title) ? { group: 'Dehnen' } : {}), cells });
  }
  // So viele Tage, wie die längste Zeile Werte hat – weitere Spalten im Kopf sind leer
  const n = Math.min(dates.length || Math.max(0, ...ex.map((e) => e.cells.length)), Math.max(0, ...ex.map((e) => e.cells.length)));
  const days = (dates.length ? dates : Array.from({ length: n }, (_, k) => addDays(today, k - n + 1))).slice(0, n);
  for (const e of ex) {
    if (e.cells.length !== n && e.cells.length) { e.unsure = true; e.cells = []; } // nicht eindeutig, welche Spalte – lieber leer
    while (e.cells.length < n) e.cells.push(null);
    const got = e.cells.filter(Boolean); if (got.length && got.every((c) => c === 'ok')) e.count = 'ok';
    else if (got.some((c) => c === 'ok')) e.cells = e.cells.map((c) => (c === 'ok' ? null : c)); // Haken neben Zahlen: unklar
    // Dehnen mit „0“ und „x“ auf dem Blatt: 0 heißt nicht gemacht – nichts zu tun, 0 ist schon leer
  }
  if (!ex.length && !dates.length) { const l = readNameList(text); if (l.ex.length) return l; }
  // Tage ganz ohne Werte fallen weg
  const keep = days.map((_, k) => ex.some((e) => e.cells[k]));
  return { ...(name ? { name } : {}), days: days.filter((_, k) => keep[k]), ex: ex.map((e) => ({ ...e, cells: e.cells.filter((_, k) => keep[k]) })), left, from: 'text' };
}

/**
 * A415 (Doc A415 R2, Enrico 20.12. 13:07 „io“): reine Liste von Übungen ohne Werte, z. B. aus Notizen oder einem Chat.
 * Aufzählungszeichen fallen weg, eine Zeile mit Doppelpunkt am Ende („Kraft:“) ist die Gruppe der folgenden Übungen,
 * doppelte Namen zählen einmal. Ob die erste Zeile der Name des Plans ist, entscheidet der Haken in der Vorschau (`head`).
 * Zählart „Sekunden“ nur als Vorschlag bei Plank/Halten/Sek. Keine Tage, keine Werte.
 */
export const LIST_SEC = /\b(plank|unterarmstütz|halten|hold|sek(\.|unden)?)\b/i;
export function readNameList(text: string): Draft {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-–•*·>]+|\d{1,2}[.)]|\[[ xX]?\])\s*/u, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const ex: DraftEx[] = []; const seen = new Set<string>(); let group: string | undefined; let head: string | undefined;
  lines.forEach((line, i) => {
    const g = /^(.{2,40}?)\s*:$/.exec(line); if (g) { group = g[1]!.trim(); return; }
    const name = line.slice(0, 80); if (!/\p{L}{3}/u.test(name)) return;
    const k = name.toLocaleLowerCase('de'); if (seen.has(k)) return; seen.add(k);
    if (i === 0) head = name;
    ex.push({ name, count: LIST_SEC.test(name) ? 'sek' : /dehn/i.test(name) ? 'ok' : 'wdh', ...(group ? { group } : /dehn/i.test(name) ? { group: 'Dehnen' } : {}), ...(bandIn(name) ? { band: bandIn(name)! } : {}), cells: [] });
  });
  return { ...(head && ex.length > 1 ? { head: true as const, headName: /(plan|training|workout|routine)/i.test(head) } : {}), days: [], ex, left: [], from: 'text' };
}

/** CSV mit Komma oder Semikolon, Anführungszeichen erlaubt */
export function csvRows(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? ''; const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ''; } else cell += c;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
  return rows.map((r) => r.map((x) => x.trim()));
}
const COLS = {
  day: ['date', 'start_time', 'datum', 'tag'],
  ex: ['exercise name', 'exercise_title', 'exercise', 'übung', 'uebung'],
  reps: ['reps', 'wiederholungen', 'wdh'],
  sec: ['seconds', 'duration_seconds', 'sekunden'],
  kg: ['weight', 'weight_kg', 'gewicht', 'kg'],
  plan: ['workout name', 'title', 'plan', 'routine'],
  set: ['set order', 'set_index', 'satz'],
  type: ['set_type'],
};
/** Tag aus „2026-12-05 18:30:00“, „5 Dec 2026, 18:30“ oder „05.12.2026“ */
function csvDay(t: string, today: string): string | null {
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(t); if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dm = /^(\d{1,2}\.\d{1,2}\.\d{2,4})/.exec(t); if (dm) return dayOf(dm[1]!, today);
  const d = new Date(t.replace(',', '')); return Number.isNaN(d.getTime()) ? null : dayKey(d);
}
export function readPlanCsv(text: string, today: string): Draft | null {
  const rows = csvRows(text.replace(/^\uFEFF/, '')); if (rows.length < 2) return null;
  const head = rows[0]!.map((h) => h.toLowerCase());
  const col = (k: keyof typeof COLS) => head.findIndex((h) => COLS[k].includes(h));
  const [cDay, cEx, cReps, cSec, cKg, cPlan, cType] = [col('day'), col('ex'), col('reps'), col('sec'), col('kg'), col('plan'), col('type')];
  if (cEx < 0 || cDay < 0) return null;
  const days: string[] = []; const by = new Map<string, Map<string, { v: number[]; kg?: number; sec: boolean }>>(); const order: string[] = []; const plans = new Map<string, number>();
  for (const r of rows.slice(1)) {
    const day = csvDay(r[cDay] ?? '', today); const name = (r[cEx] ?? '').trim(); if (!day || !name || day > today) continue;
    if (cType >= 0 && /warm/i.test(r[cType] ?? '')) continue; // Aufwärmsätze nicht
    const reps = Number((r[cReps] ?? '').replace(',', '.')), sec = Number((r[cSec] ?? '').replace(',', '.')), kg = Number((r[cKg] ?? '').replace(',', '.'));
    const useSec = !(reps > 0) && sec > 0; const v = useSec ? sec : reps; if (!(v > 0) || v > (useSec ? MAX.sek : MAX.wdh)) continue;
    if (!days.includes(day)) days.push(day); if (!order.includes(name)) order.push(name);
    if (cPlan >= 0 && r[cPlan]) plans.set(r[cPlan]!, (plans.get(r[cPlan]!) ?? 0) + 1);
    const m = by.get(name) ?? new Map(); by.set(name, m); const c = m.get(day) ?? { v: [], sec: useSec }; c.v.push(Math.round(v * 10) / 10);
    if (kg > 0 && kg <= MAX.kg) c.kg = Math.max(c.kg ?? 0, Math.round(kg * 10) / 10); m.set(day, c);
  }
  if (!order.length) return null;
  days.sort();
  const ex: DraftEx[] = order.map((name) => {
    const m = by.get(name)!; const cs = [...m.values()]; const sets = Math.max(...cs.map((c) => c.v.length));
    return { name, count: cs.every((c) => c.sec) ? 'sek' : 'wdh', ...(sets > 1 ? { sets: Math.min(MAX.sets, sets) } : {}), ...(cs.some((c) => c.kg) ? { kg: true as const } : {}), ...(bandIn(name) ? { band: bandIn(name)! } : {}), cells: days.map((d) => { const c = m.get(d); return c ? { v: c.v.slice(0, MAX.sets), ...(c.kg ? { kg: c.kg } : {}) } : null; }) };
  });
  const plan = [...plans].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { ...(plan ? { name: plan } : {}), days, ex, left: [], from: 'csv' };
}

/** Eigene Datei: ein Plan ohne Trainings (zum Weitergeben an sich selbst oder später an Freunde) */
export const PLAN_FILE = 'es-zen-trainingsplan';
export const planFile = (plan: Plan): string => JSON.stringify({ [PLAN_FILE]: 1, plan: { name: plan.name, rest: plan.rest, ex: plan.ex.filter((e) => !e.off).map(({ off: _, ...e }) => e) } }, null, 1);
export function readPlanFile(text: string): Draft | null {
  try {
    const j = JSON.parse(text) as Record<string, unknown>; if (!j || j[PLAN_FILE] !== 1) return null;
    const t = cleanTrain({ plans: [{ id: 'x', created: 0, ...(j.plan as object) }] }); const p = t?.plans?.[0]; if (!p) return null;
    return { name: p.name, days: [], ex: p.ex.map((e) => ({ name: e.name, count: e.count, ...(e.group ? { group: e.group } : {}), ...(e.band ? { band: e.band } : {}), ...(e.sets ? { sets: e.sets } : {}), ...(e.kg ? { kg: true as const } : {}), ...(e.goal ? { goal: e.goal } : {}), ...(e.how ? { how: e.how } : {}), cells: [] })), left: [], from: 'file' };
  } catch { return null; }
}
/** Erkennt die Art selbst: ES-zen-Datei, CSV mit Kopfzeile, sonst Text */
export function readPlanAny(text: string, today: string): Draft {
  return readPlanFile(text) ?? (/[,;]/.test(text.split(/\r?\n/, 1)[0] ?? '') ? readPlanCsv(text, today) : null) ?? readPlanText(text, today);
}

/**
 * Entwurf übernehmen: neuer Plan (oder in einen vorhandenen, gleiche Namen werden zusammengelegt) und – wenn gewählt – je Tag
 * mit Werten ein Training. Gibt es an einem Tag schon ein Training dieses Plans, bleibt es unberührt („schon eingetragen“).
 */
export function takeDraft<X extends { train?: TrainArea }>(p: X, d: Draft, o: { name: string; into?: string; days: boolean }): { profile: X; plan: string; added: number; skipped: string[] } {
  const old = o.into ? (p.train?.plans ?? []).find((x) => x.id === o.into && !x.gone) : undefined;
  const plan: Plan = old ? { ...old, ex: [...old.ex] } : { ...newPlan(o.name.trim() || 'Trainingsplan') };
  const ids = d.ex.map((e) => {
    const same = plan.ex.find((x) => x.name.toLowerCase() === e.name.trim().toLowerCase()); if (same) return same.id;
    const x: Exercise = { id: newId(), name: e.name.trim(), count: e.count };
    if (e.group) x.group = e.group; if (e.band) x.band = e.band; if (e.sets) x.sets = e.sets; if (e.kg) x.kg = true;
    if (e.goal) x.goal = e.goal; if (e.how) x.how = e.how;
    plan.ex.push(x); return x.id;
  });
  let out = putPlan(p, plan); let added = 0; const skipped: string[] = [];
  if (o.days) d.days.forEach((day, k) => {
    const done: Done[] = d.ex.flatMap((e, j) => {
      const c = e.cells[k]; const ex = plan.ex.find((x) => x.id === ids[j])!; if (!c) return [];
      return [{ ex: ex.id, name: ex.name, count: ex.count, ...(ex.group ? { group: ex.group } : {}), ...(ex.band ? { band: ex.band } : {}), v: c === 'ok' ? [1] : c.v, ...(c !== 'ok' && c.kg ? { kg: c.kg } : {}) }];
    });
    if (!done.length) return;
    if (sessionsOf(out, plan.id).some((s) => s.day === day)) { skipped.push(day); return; }
    const s: Session = { id: newId(), day, plan: plan.id, planName: plan.name, done, created: Date.now() };
    out = putSession(out, s); added++;
  });
  return { profile: out, plan: plan.id, added, skipped };
}
