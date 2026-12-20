/**
 * A387 (F-282, Doc A361 Schritt 4 vorbereitet, K8 „der Kurzbefehl kommt fest dazu“): Körperwerte als Text – vom Kurzbefehl
 * auf dem iPhone, aus der Zwischenablage oder als Link `…/es-zen/#werte=…`. Welcher Weg bleibt, entscheiden wir am iPhone;
 * ES-zen nimmt beide an. Reine Logik, wie `vitalRead.ts`: lieber nichts als ein falscher Wert, gespeichert wird nichts
 * von selbst – alles kommt als Vorschlag mit „bitte prüfen“ ins Fenster „Werte aus Bild“.
 *
 * Format (eine Messung je Zeile, Teile getrennt mit „;“, Tab oder „|“; die erste Zeile „ES-zen Werte“ darf fehlen):
 *   Herzfrequenz; 72; 18.12.2026 20:15
 *   Blutsauerstoff; 0,97; 2026-12-18T20:10:00+01:00      (Apple Health liefert 0,97 statt 97 %)
 *   Blutdruck systolisch; 128; 18.12.2026 08:00           (gehört mit „diastolisch“ zur selben Zeit zusammen)
 *   Blutdruck diastolisch; 82; 18.12.2026 08:00
 *   Gewicht; 81,4 kg; 18. Dezember 2026 um 07:00
 */
import { keep } from './keep';
import { kindOf } from './vitals';
import { type Found, GEWICHT, NOT_A_VALUE, type ReadKind, dayIn, readVitals, timeIn } from './vitalRead';

export const VITALS_HASH = 'werte';
export const SHORT_HEAD = 'ES-zen Werte';
/** Längster angenommener Text – ein Kurzbefehl schickt einen Tag, keine Jahre */
export const TEXT_MAX = 20_000;
export const ROWS_MAX = 50;
const MMOL = 18.02;

type Name = ReadKind | 'sys' | 'dia';
/** Reihenfolge zählt: „Blutdruck systolisch“ vor „Blutdruck“, „Ruheherzfrequenz“ vor „Herzfrequenz“ */
const NAMES: [Name, RegExp][] = [
  ['sys', /systol|blutdruck\s*\(?\s*sys|\bsys\b/i],
  ['dia', /diastol|blutdruck\s*\(?\s*dia|\bdia\b/i],
  ['rr', /blutdruck|blood\s*pressure/i],
  ['puls', /herzfrequenz|ruhepuls|\bpuls\b|heart\s*rate/i],
  ['spo2', /blutsauerstoff|sauerstoffs[äa]ttigung|oxygen|\bspo2\b/i],
  ['temp', /temperatur|body\s*temp/i],
  ['atem', /atemfrequenz|respirat/i],
  ['zucker', /blutzucker|glukose|glucose/i],
  ['gewicht', /gewicht|weight|body\s*mass/i],
];
const num = (t: string) => Number(t.replace(',', '.'));
const pad = (n: number) => String(n).padStart(2, '0');
const inKind = (k: Exclude<ReadKind, 'gewicht'>, v: number) => { const x = kindOf(k); return v >= x.lo && v <= x.hi; };

/** Text aus einem Link `#werte=…` (auch als ganze Adresse); null = kein solcher Link */
export function textOfLink(s: string): string | null {
  const i = s.indexOf(`#${VITALS_HASH}=`); if (i < 0) return null;
  const raw = s.slice(i + VITALS_HASH.length + 2).trim(); if (!raw || raw.length > TEXT_MAX * 3) return null;
  try { const t = decodeURIComponent(raw.replace(/\+/g, ' ')); return t.length <= TEXT_MAX ? t : null; } catch { return null; }
}

/** Tag und Uhrzeit: ISO wie vom Kurzbefehl (2026-12-18T20:15:00+01:00, Uhrzeit wie geschrieben) oder deutsch; nie in der Zukunft */
export function whenOf(s: string, today: string): { day?: string; time?: string; future?: true } {
  const iso = /\b(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s);
  // A392: Zeit mit Zeitzone („…Z“, „+01:00“, „+0100“) – in Ortszeit dieses Geräts umrechnen, sonst stimmen Stunde und um Mitternacht auch der Tag nicht
  const zone = /\b(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})(?![\d:])/.exec(s);
  if (zone) {
    const z = zone[4] === 'Z' ? 'Z' : `${zone[4]!.slice(0, 3)}:${zone[4]!.slice(-2)}`; const t = new Date(`${zone[1]}T${zone[2]}:${zone[3] ?? '00'}${z}`);
    if (!Number.isNaN(t.getTime())) { const day = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; return day > today ? { future: true } : { day, time: `${pad(t.getHours())}:${pad(t.getMinutes())}` }; }
  }
  if (iso) {
    const day = `${iso[1]}-${iso[2]}-${iso[3]}`; const m = Number(iso[2]), d = Number(iso[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return {};
    if (day > today) return { future: true };
    const h = iso[4] === undefined ? undefined : Number(iso[4]);
    return { day, ...(h !== undefined && h < 24 && Number(iso[5]) < 60 ? { time: `${pad(h)}:${iso[5]}` } : {}) };
  }
  // dayIn rückt ein Datum ohne Jahr ins Vorjahr; ein ausgeschriebenes Jahr in der Zukunft gilt als Zukunft
  const y = /\b(20\d{2})\b/.exec(s); if (y && `${y[1]}-01-01` > today) return { future: true };
  const day = dayIn(s, today), time = timeIn(s);
  if (!day && /\d{1,2}\.\d{1,2}\.\d{2,4}/.test(s)) return { future: true };
  return { ...(day ? { day } : {}), ...(time ? { time } : {}) };
}

/** Zahl und Einheit aus dem Wertfeld, schon umgerechnet; undefined = unmöglich oder unklar */
function valueOf(k: Name, s: string): { v: number; v2?: number } | undefined {
  const t = s.replace(/\s+/g, ' ').trim();
  if (k === 'rr') {
    const m = /^(\d{2,3})\s*[/|]\s*(\d{2,3})\b/.exec(t); if (!m) return undefined;
    const a = Number(m[1]), b = Number(m[2]); return a > b && inKind('rr', a) && b >= 30 && b <= 160 ? { v: a, v2: b } : undefined;
  }
  const m = /^(\d{1,3}(?:[.,]\d+)?)(?:\s*(.*))?$/.exec(t); if (!m) return undefined;
  const n = num(m[1]!); const unit = (m[2] ?? '').toLowerCase();
  switch (k) {
    case 'sys': case 'dia': return n >= 30 && n <= 260 && (!unit || /mm\s*hg/.test(unit)) ? { v: Math.round(n) } : undefined;
    case 'puls': return (!unit || /count|min|spm|bpm|schl/.test(unit)) && inKind('puls', Math.round(n)) ? { v: Math.round(n) } : undefined;
    case 'atem': return (!unit || /count|min|atem/.test(unit)) && inKind('atem', Math.round(n)) ? { v: Math.round(n) } : undefined;
    case 'spo2': { if (unit && unit !== '%') return undefined; const v = n <= 1 && !unit ? Math.round(n * 100) : Math.round(n); return inKind('spo2', v) ? { v } : undefined; }
    case 'temp': { const f = /°?\s*f\b|fahrenheit/.test(unit); if (unit && !f && !/°?\s*c\b|celsius|grad/.test(unit)) return undefined; const v = Math.round((f ? ((n - 32) * 5) / 9 : n) * 10) / 10; return inKind('temp', v) ? { v } : undefined; }
    case 'zucker': { const mm = /mmol/.test(unit); if (unit && !mm && !/mg/.test(unit)) return undefined; const v = Math.round(mm ? n * MMOL : n); return inKind('zucker', v) ? { v } : undefined; }
    case 'gewicht': { const lb = /\blbs?\b|pfund|pound/.test(unit); if (unit && !lb && !/^kg\b/.test(unit)) return undefined; const v = Math.round((lb ? n * 0.45359237 : n) * 10) / 10; return v >= GEWICHT.lo && v <= GEWICHT.hi ? { v } : undefined; }
    default: return undefined;
  }
}

const restIn = (k: ReadKind, name: string): string | undefined => (k !== 'gewicht' && k !== 'temp' && /ruhe|resting/i.test(name) && kindOf(k).when.includes('in Ruhe') ? 'in Ruhe' : undefined);

/**
 * Zeilen im festen Format. Gibt [] zurück, wenn keine Zeile so aussieht – dann liest `readPasted` den Text wie ein Bild.
 * Blutdruck aus zwei Zeilen (systolisch, diastolisch) gilt nur, wenn beide dieselbe Zeit haben; ein einzelner Teil fällt weg.
 */
export function readShortcut(text: string, today: string): Found[] {
  const out = new Map<string, Found>(); const halves: { k: 'sys' | 'dia'; v: number; day?: string; time?: string; line: string; sec: number; at: number }[] = [];
  // A395: Sekunden und Reihenfolge merken – nur, um in einer Minute die letzte Messung zu finden (gespeichert wird auf die Minute)
  const order = new Map<Found, { sec: number; at: number }>(); let at = 0;
  const put = (f: Found, sec: number, n: number) => { const key = `${f.kind}|${f.v}|${f.v2 ?? ''}|${f.day ?? ''}|${f.time ?? ''}`; if (!out.has(key)) { out.set(key, f); order.set(f, { sec, at: n }); } };
  for (const raw of text.slice(0, TEXT_MAX).split(/\r?\n/)) {
    at++;
    const parts = raw.split(/[;\t|]/).map((x) => x.replace(/\s+/g, ' ').trim()); const line = parts.filter(Boolean).join('; ');
    if (parts.length < 2 || NOT_A_VALUE.test(parts[0]!)) continue;
    const k = NAMES.find(([, re]) => re.test(parts[0]!))?.[0]; if (!k) continue;
    const when = whenOf(parts.slice(2).join(' '), today); if (when.future) continue;
    const val = valueOf(k, parts[1]!); if (!val) continue;
    const sec = secIn(parts.slice(2).join(' '));
    const base = { line: line.slice(0, 80), ...(when.day ? { day: when.day } : {}), ...(when.time ? { time: when.time } : {}) };
    if (k === 'sys' || k === 'dia') { halves.push({ k, v: val.v, ...base, sec, at }); continue; }
    const rest = restIn(k, parts[0]!);
    put({ kind: k, ...val, ...base, ...(rest ? { when: rest } : {}) }, sec, at);
  }
  for (const s of halves.filter((h) => h.k === 'sys')) {
    const ok = (h: (typeof halves)[number]) => h.k === 'dia' && h.day === s.day && h.time === s.time && h.v < s.v;
    const d = halves.find((h) => ok(h) && h.sec === s.sec) ?? halves.find(ok); // A395: in einer Minute erst die Hälfte derselben Sekunde
    if (d && s.time && inKind('rr', s.v)) put({ kind: 'rr', v: s.v, v2: d.v, line: `${s.line.slice(0, 38)} · ${d.line.slice(0, 38)}`, ...(s.day ? { day: s.day } : {}), time: s.time }, s.sec, s.at);
  }
  const all = sameMinute([...out.values()], (f) => order.get(f) ?? { sec: -1, at: 0 });
  // A388: Bei mehr als ROWS_MAX Messungen bleiben die neuesten (vorher die ältesten); A395: in einer Minute steht die gewählte Messung zuletzt
  return all.sort((a, b) => `${a.day ?? ''}${a.time ?? ''}`.localeCompare(`${b.day ?? ''}${b.time ?? ''}`) || Number(!a.same) - Number(!b.same)).slice(-ROWS_MAX);
}

/** Sekunden einer Uhrzeit („20:15:07“, „…T20:15:07+01:00“); -1 = nicht angegeben */
export function secIn(s: string): number { const m = /(?<!\d)\d{1,2}:\d{2}:(\d{2})(?!\d)/.exec(s); return m ? Number(m[1]) : -1; }

/**
 * A395 (Enrico 19.12. 13:51: 10 Herzfrequenzen einer Messung kamen sekundenweise): je Art, Tag und Minute bleibt eine Messung vorgewählt –
 * die letzte (höchste Sekunde; ohne Sekunden die erste Zeile, Apple Health liefert die neueste zuerst). Ruheherzfrequenz (`when`) ist eine eigene Art. Die übrigen bekommen `same`
 * und stehen als „gleiche Minute“ da. Nie ein Schnitt, nichts gelöscht: man kann jede andere stattdessen wählen.
 */
export function sameMinute(found: Found[], meta: (f: Found) => { sec: number; at: number }): Found[] {
  const best = new Map<string, Found>();
  for (const f of found) {
    if (!f.day || !f.time) continue;
    const key = `${f.kind}|${f.when ?? ''}|${f.day}|${f.time}`; const b = best.get(key);
    if (!b) { best.set(key, f); continue; }
    const x = meta(f), y = meta(b);
    if (x.sec > y.sec || (x.sec === y.sec && x.at < y.at)) best.set(key, f);
  }
  return found.map((f) => {
    const { same: _, ...g } = f;
    return !f.day || !f.time || best.get(`${f.kind}|${f.when ?? ''}|${f.day}|${f.time}`) === f ? g : { ...g, same: true as const };
  });
}

/** Eingefügter Text oder Link: erst das feste Format, sonst wie ein Bild gelesen (z. B. aus Apple Health kopiert) */
export function readPasted(s: string, today: string): { found: Found[]; strict: boolean } {
  const text = textOfLink(s) ?? s.slice(0, TEXT_MAX);
  const strict = readShortcut(text, today);
  return strict.length ? { found: strict, strict: true } : { found: readVitals([text], today), strict: false };
}

// ---------------------------------------------------------------- A388: Kurzbefehl aus ES-zen starten, Doppelte erkennen

/** Name des Kurzbefehls aus dem Handbuch (Kap. 15) – so muss er in der Kurzbefehle-App heißen */
/** A413 (Enrico 20.12. 12:27, Foto „Der Kurzbefehl „ES-zen Werte“ konnte nicht gefunden werden“): Das iPhone benennt den Kurzbefehl nach der Datei `ES-zen-Werte.shortcut` – also mit Bindestrich (Lehre 252). Die Kopfzeile des gelieferten Texts (`SHORT_HEAD`) bleibt „ES-zen Werte“. */
export const SHORTCUT_NAME = 'ES-zen-Werte';
export const shortcutUrl = (name = SHORTCUT_NAME) => `shortcuts://run-shortcut?name=${encodeURIComponent(name)}`;
/** Merker „Kurzbefehl gerade gestartet“: Kommt ES-zen innerhalb dieser Zeit zurück, öffnet sich „Werte aus Health“ von selbst */
export const PENDING_KEY = 'esource.zen.short.v1';
export const PENDING_MS = 10 * 60_000;
type Store = { get: (k: string) => string | null; set: (k: string, v: string) => void; remove: (k: string) => void };
const box = (): Store | null => keep; // über keep.ts: als Gast nur im Arbeitsspeicher
export function markPending(now: number, st: Store | null = box()) { try { st?.set(PENDING_KEY, String(now)); } catch { /* ohne Speicher: dann eben nicht von selbst */ } }
/** true = der Kurzbefehl wurde vor kurzem aus ES-zen gestartet; der Merker wird dabei gelöscht */
export function takePending(now: number, st: Store | null = box()): boolean {
  try {
    const t = Number(st?.get(PENDING_KEY) ?? ''); if (!t) return false;
    st?.remove(PENDING_KEY); return now >= t && now - t <= PENDING_MS;
  } catch { return false; }
}

/** Steht dieser Wert schon so im Profil? (gleiche Art, Tag, Uhrzeit, Wert) – dann „schon eingetragen“, nicht vorgewählt */
/** A395: Steht von dieser Art zu Tag und Minute schon ein anderer Wert im Profil? Dann auch „gleiche Minute“, nicht vorgewählt */
export function minuteTaken(vitals: readonly { kind: string; day: string; time?: string }[], f: Found): boolean {
  return f.kind !== 'gewicht' && !!f.day && !!f.time && vitals.some((x) => x.kind === f.kind && x.day === f.day && x.time === f.time);
}

export function knownIn(vitals: readonly { kind: string; day: string; time?: string; v: number; v2?: number }[], weights: readonly { day: string; kg: number }[], f: Found): boolean {
  if (f.kind === 'gewicht') return weights.some((w) => w.day === f.day && Math.abs(w.kg - f.v) < 0.05);
  return vitals.some((x) => x.kind === f.kind && x.day === f.day && (x.time ?? '') === (f.time ?? '') && Math.abs(x.v - f.v) < 0.05 && (f.v2 === undefined || x.v2 === f.v2));
}
