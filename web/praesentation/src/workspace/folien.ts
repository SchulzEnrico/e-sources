/**
 * V351 (Bestellung P03 14:35, Freigabe P04 16:45): Vortragsfolien und Countdown in der Präsentationsfassung.
 * Ein Bildschirm, ein Timer: Die Folien laufen als Schrittbilder in /praesentation/ mit, dazwischen die Live-Anwendung.
 *
 * Folienplan kommt allein aus den Dateinamen (allgemeine Regel – neue Bilder von P brauchen keine Code-Änderung):
 *   Folie_NN.png        Folie ohne Animation (1 Schritt)
 *   Folie_NN_K.png      Schritt K (0, 1, 2 …) – jedes Bild zeigt alles bis zu diesem Schritt
 *   Reserve_RN.png      Reservefolie, nur über das Reserve-Menü
 * Live-Folien (Sprung in die Anwendung) stehen in LIVE_SLIDES; Rücksprung = die Folie nach der, von der man kam.
 */

export type Slide = { no: number; steps: string[] };
export type Reserve = { no: number; url: string };
export type Deck = { slides: Slide[]; reserves: Reserve[] };

/** Folie 5 „Live A“ und Folie 9 „Live B–D“ (Freigabe P04 16:45, Punkt 2) */
export const LIVE_SLIDES = [5, 9];
/** Reserve R1–R3 gehören zu Live A, R4–R6 zu Live B–D (Freigabe P04 16:45, Punkt 3) */
export const RESERVE_GROUPS: { label: string; from: number; to: number }[] = [
  { label: 'zu Live A', from: 1, to: 3 },
  { label: 'zu Live B–D', from: 4, to: 6 },
];
/** Minutenplan (Sprechzettel-Bausteine Abschnitt 1, P04): Soll-Minuten je Vortragsfolie */
export const SOLL: Record<number, string> = {
  1: '0–1', 2: '1–3', 3: '3–5', 4: '5–7', 5: '7–11', 6: '11–13',
  7: '13–14', 8: '14–17', 9: '17–24', 10: '24–26', 11: '26–29', 12: '29–30',
};
/** Länge des Vortrags (Regelwerk / K-W01: 30 Minuten, Fragen zusätzlich) */
export const TALK_MS = 30 * 60 * 1000;
/** Verblassen wie in der Abgabe-PowerPoint (P03 14:40) */
export const FADE_MS = 450;

const FILE = /(?:^|\/)(Folie|Reserve)_(R?)(\d+)(?:_(\d+))?\.png(?:\?.*)?$/;

/** Folienplan aus Datei-Pfad → Adresse (z. B. import.meta.glob). Lücken in den Schritten werden übersprungen. */
export function buildDeck(files: Record<string, string>): Deck {
  const slides = new Map<number, { k: number; url: string }[]>();
  const reserves: Reserve[] = [];
  for (const [path, url] of Object.entries(files)) {
    const m = FILE.exec(path);
    if (!m) continue;
    const no = Number(m[3]);
    if (m[1] === 'Reserve') {
      if (m[2] === 'R') reserves.push({ no, url });
      continue;
    }
    const k = m[4] === undefined ? 0 : Number(m[4]);
    const list = slides.get(no) ?? [];
    list.push({ k, url });
    slides.set(no, list);
  }
  return {
    slides: [...slides.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([no, list]) => ({ no, steps: list.sort((a, b) => a.k - b.k).map((s) => s.url) })),
    reserves: reserves.sort((a, b) => a.no - b.no),
  };
}

/** Stelle im Vortrag: Index der Folie im Plan (nicht die Foliennummer) und Schritt darin */
export type Pos = { i: number; step: number };
/** Ergebnis von „weiter“: neue Stelle oder Sprung in die Live-Anwendung */
export type Next = { pos: Pos; live: boolean };

const clampPos = (deck: Deck, p: Pos): Pos => {
  const n = deck.slides.length;
  if (!n) return { i: 0, step: 0 };
  const i = Math.min(Math.max(0, Math.floor(p.i) || 0), n - 1);
  const max = deck.slides[i].steps.length - 1;
  return { i, step: Math.min(Math.max(0, Math.floor(p.step) || 0), max) };
};
export const isLive = (deck: Deck, i: number) => LIVE_SLIDES.includes(deck.slides[i]?.no ?? -1);
export const atEnd = (deck: Deck, p: Pos) => p.i >= deck.slides.length - 1 && p.step >= (deck.slides[p.i]?.steps.length ?? 1) - 1;

/**
 * Weiter (Pfeil rechts, Leertaste, Klick): nächster Schritt; nach dem letzten Schritt die nächste Folie (Schritt 0).
 * Auf einer Live-Folie geht es nach dem letzten Schritt in die Anwendung – zurück kommt man auf die Folie danach.
 */
export function next(deck: Deck, p0: Pos): Next {
  const p = clampPos(deck, p0);
  const s = deck.slides[p.i];
  if (!s) return { pos: p, live: false };
  if (p.step < s.steps.length - 1) return { pos: { i: p.i, step: p.step + 1 }, live: false };
  if (isLive(deck, p.i)) return { pos: p, live: true };
  if (p.i < deck.slides.length - 1) return { pos: { i: p.i + 1, step: 0 }, live: false };
  return { pos: p, live: false };
}

/** Zurück (Pfeil links): einen Schritt zurück; vor Schritt 0 die vorige Folie fertig aufgebaut. */
export function prev(deck: Deck, p0: Pos): Pos {
  const p = clampPos(deck, p0);
  if (p.step > 0) return { i: p.i, step: p.step - 1 };
  if (p.i > 0) return { i: p.i - 1, step: deck.slides[p.i - 1].steps.length - 1 };
  return p;
}

/** Rücksprung aus der Live-Anwendung: die Folie nach der, von der man kam (Schritt 0); auf der letzten bleibt man. */
export function backFromLive(deck: Deck, from: Pos): Pos {
  const p = clampPos(deck, from);
  return p.i < deck.slides.length - 1 ? { i: p.i + 1, step: 0 } : p;
}

/** Stelle per Foliennummer (Pos1 = Folie 1, Ende = letzte Folie fertig aufgebaut) */
export function gotoSlide(deck: Deck, no: number, full = false): Pos {
  const i = deck.slides.findIndex((s) => s.no === no);
  if (i < 0) return { i: 0, step: 0 };
  return { i, step: full ? deck.slides[i].steps.length - 1 : 0 };
}

// ---------- Countdown ----------

/** Timer: läuft nach Uhrzeit (start = Zeitpunkt des Starts bzw. Weiter), acc = bis zur letzten Pause verbrauchte Zeit */
export type Timer = { start: number | null; acc: number };
export const TIMER_IDLE: Timer = { start: null, acc: 0 };

export const used = (t: Timer, now: number) => t.acc + (t.start === null ? 0 : Math.max(0, now - t.start));
export const remaining = (t: Timer, now: number) => TALK_MS - used(t, now);
export const running = (t: Timer) => t.start !== null;
export const started = (t: Timer) => t.start !== null || t.acc > 0;
/** Start bzw. Weiter ↔ Pause */
export const toggle = (t: Timer, now: number): Timer => (t.start === null ? { start: now, acc: t.acc } : { start: null, acc: used(t, now) });

/** mm:ss, nach 0:00 mit Minus (−0:45); ganze Sekunden, aufgerundet (30:00 bleibt beim Start eine Sekunde stehen) */
export function clock(ms: number): string {
  const neg = ms < 0;
  const s = neg ? Math.floor(-ms / 1000) : Math.ceil(ms / 1000);
  const t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return neg && s > 0 ? `−${t}` : t;
}
/** Ampel wie die Kacheln: grün bis 5:00 Rest, gelb 5:00–2:00, rot unter 2:00 und nach 0:00 */
export function timerTone(ms: number): 'ok' | 'mid' | 'bad' {
  if (ms > 5 * 60 * 1000) return 'ok';
  if (ms >= 2 * 60 * 1000) return 'mid';
  return 'bad';
}
/** Laufende Minute im Vortrag (für den Vergleich mit dem Soll) */
export const minuteOf = (t: Timer, now: number) => Math.floor(used(t, now) / 60000);

// ---------- A352 (Enrico 13.12.): Timer zählt vorwärts – passend zum Spickzettel ----------
// Der Spickzettel nennt das Soll als Minuten ab Beginn („Folie 6 · 11–13“). Deshalb zeigt die Uhr die vergangene Zeit
// (0:00 → 30:00, danach weiter: 31:15) statt der Restzeit. Gespeichert wird weiter derselbe Timer (start/acc) – nichts geht verloren.

/** Vergangene Zeit als m:ss, ganze Sekunden abgerundet (0:00 beim Start, 0:01 nach einer Sekunde) */
export function clockUp(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
/** Ampel der Uhr: grün bis 25:00, gelb 25:00–28:00, rot ab 28:00 (gleiche Grenzen wie früher 5:00/2:00 Rest) */
export function elapsedTone(ms: number): 'ok' | 'mid' | 'bad' {
  if (ms < 25 * 60 * 1000) return 'ok';
  if (ms < 28 * 60 * 1000) return 'mid';
  return 'bad';
}
/** „11–13“ → [11, 13] */
export function sollRange(soll: string): [number, number] | null {
  const m = /(\d+)\s*[–-]\s*(\d+)/.exec(soll);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
/**
 * Regel vom Spickzettel: jetzt kleiner als Soll → Extra-Satz („vor“), größer → Extra-Satz weglassen („hinter“). Wortlaut A354 (P05 13.12. 10:25).
 * Im Soll ist die laufende Minute ab Beginn bis vor dem Ende (Folie 6, 11–13: Minute 11 und 12).
 */
export type Pace = 'vor' | 'im' | 'hinter';
export function pace(soll: string, minute: number): Pace | null {
  const r = sollRange(soll);
  if (!r) return null;
  if (minute < r[0]) return 'vor';
  if (minute >= r[1]) return 'hinter';
  return 'im';
}
export const PACE_TEXT: Record<Pace, { lang: string; kurz: string; sag: string }> = {
  vor: { lang: '→ Extra-Satz', kurz: '→ Extra-Satz', sag: 'vor dem Soll, Zeit für den Extra-Satz' },
  im: { lang: 'im Plan', kurz: 'im Plan', sag: 'im Plan' },
  hinter: { lang: '→ Extra-Satz weglassen', kurz: '→ Extra-Satz weglassen', sag: 'hinter dem Soll, Extra-Satz weglassen' },
};

// ---------- Speicher ----------
// Eigene Schlüssel – „Demo zurücksetzen“ und Neuladen berühren sie nicht; nur „Timer zurücksetzen“ setzt den Timer zurück.
export const TIMER_KEY = 'esource.praes.timer.v1';
export const FOLIEN_KEY = 'esource.praes.folien.v1';

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
const store = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function parseTimer(raw: string | null): Timer {
  try {
    const o = JSON.parse(raw ?? 'null');
    if (!o || typeof o !== 'object') return TIMER_IDLE;
    const start = typeof o.start === 'number' && Number.isFinite(o.start) ? o.start : null;
    const acc = typeof o.acc === 'number' && Number.isFinite(o.acc) && o.acc > 0 ? o.acc : 0;
    return { start, acc };
  } catch {
    return TIMER_IDLE;
  }
}
export const loadTimer = (s: Store | null = store()): Timer => parseTimer(s?.getItem(TIMER_KEY) ?? null);
export function saveTimer(t: Timer, s: Store | null = store()) {
  try {
    s?.setItem(TIMER_KEY, JSON.stringify(t));
  } catch {
    /* Speicher voll oder gesperrt – der Timer läuft im Fenster weiter */
  }
}

/** Stand der Folien: Stelle und ob gerade die Live-Anwendung offen ist (from = Folie, von der man kam) */
export type FolienState = { pos: Pos; live: boolean; from: Pos | null };
export const FOLIEN_START: FolienState = { pos: { i: 0, step: 0 }, live: false, from: null };

export function parseFolien(raw: string | null, deck: Deck): FolienState {
  try {
    const o = JSON.parse(raw ?? 'null');
    if (!o || typeof o !== 'object' || !o.pos) return FOLIEN_START;
    const pos = clampPos(deck, { i: Number(o.pos.i), step: Number(o.pos.step) });
    const from = o.from ? clampPos(deck, { i: Number(o.from.i), step: Number(o.from.step) }) : null;
    return { pos, live: o.live === true, from };
  } catch {
    return FOLIEN_START;
  }
}
export const loadFolien = (deck: Deck, s: Store | null = store()) => parseFolien(s?.getItem(FOLIEN_KEY) ?? null, deck);
export function saveFolien(f: FolienState, s: Store | null = store()) {
  try {
    s?.setItem(FOLIEN_KEY, JSON.stringify(f));
  } catch {
    /* egal */
  }
}

/** Tastenbelegung (für Sprechzettel und Hilfe-Zeile) */
export const KEYS = {
  next: ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'],
  prev: ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'],
};
