/**
 * V50: Hinweis unten (Flash) aus beliebigen Bauteilen auslösen, ohne Props durch alle Ebenen zu reichen.
 * App.tsx hört auf das Ereignis und zeigt den Text mit optionalem Knopf (z. B. „Rückgängig“).
 */
export const FLASH_EVENT = 'esource:flash';

export interface FlashRequest {
  text: string;
  ms?: number;
  action?: { label: string; run: () => void };
  /** A543: fester Ort (Selektor) statt des Bedienelements mit dem Fokus, etwa nach einem Desk-Wechsel */
  at?: string;
}

export function flash(r: FlashRequest): void {
  window.dispatchEvent(new CustomEvent<FlashRequest>(FLASH_EVENT, { detail: r }));
}

/** V79 (Wunsch Enrico): Meldungen am Ort – z. B. „gelöscht · Rückgängig“ – stehen nur 2 Sekunden (Werk). */
export const NOTICE_MS = 2000;
/**
 * V309 (Enrico 12:55 „Die Meldung bleibt zu lange stehen. keine Popups länger als 2 Sekunden“): allgemeine Regel –
 * keine Meldung steht länger als 2 s, gleich was der Aufrufer verlangt (vorher z. B. 3–12 s, „Kein Ziel …“ über 5 s).
 * Ausnahme bleibt nur: Zeiger oder Tastaturfokus auf der Meldung hält sie an (Barrierefreiheit, `whenFree`).
 */
export const POPUP_MAX = 2000;
export const popupMs = (ms?: number | null): number => Math.min(POPUP_MAX, ms ?? POPUP_MAX);

/**
 * F-218 A1 (V92): eingestellte Dauer der Meldungen am Ort; `null` = bis zum nächsten Klick. App setzt den Wert
 * aus `noticeMs(ws)`, sobald sich die Regel ändert – so müssen die Bauteile die Arbeitsfläche nicht kennen.
 */
let noticeSetting: number | null = NOTICE_MS;
export const setNoticeMs = (ms: number | null) => void (noticeSetting = ms);
export const noticeNow = () => noticeSetting;

/**
 * Meldung am Ort nach der eingestellten Dauer schließen (`factor` = länger, z. B. 3 für Meldungen mit mehr Text;
 * `cap` = höchstens so lange). „Bis zum nächsten Klick“: schließt beim nächsten Zeigerdruck irgendwo; gibt 0 zurück
 * (clearTimeout(0) schadet nicht – ein späterer Klick schließt dann eben auch die neuere Meldung, wie gewünscht).
 */
export function noticeLater(close: () => void, factor = 1, cap?: number): number {
  // V309: auch „bis zum nächsten Klick“ und lange Faktoren höchstens POPUP_MAX
  const ms = (noticeSetting ?? POPUP_MAX) * factor;
  const wait = popupMs(cap === undefined ? ms : Math.min(cap, ms));
  return window.setTimeout(() => whenFree(close, wait), wait);
}

/** V281: Teile einer Meldung am Ort – die Meldung selbst und ihre Knöpfe (Rückgängig, ×). */
export const NOTICE_PARTS = '[role="status"], [role="alert"], .note__undo, .padgone';

/**
 * V281 (F-267, allgemeine Regel „Eine Meldung mit dem Fokus bleibt stehen“): Steht der Fokus in einer Meldung am Ort
 * (z. B. auf „Rückgängig“ nach dem Verwerfen), schließt sie nicht von selbst – sonst fiele der Fokus auf die Seite
 * und „Rückgängig“ wäre fort, bevor man es drücken kann (Tastatur, Vorlesen, WCAG 2.2.1). Verlässt der Fokus die
 * Meldung, läuft die Dauer noch einmal ab; dann schließt sie, ohne dass der Fokus verloren geht.
 */
export function heldBy(a: Element | null): boolean {
  return !!a && a.tagName !== 'BODY' && !!a.closest?.(NOTICE_PARTS);
}
function whenFree(close: () => void, wait: number): void {
  const a = typeof document === 'undefined' ? null : document.activeElement;
  if (!heldBy(a)) return close();
  a!.addEventListener('focusout', () => window.setTimeout(() => whenFree(close, wait), Math.max(wait, 1000)), { once: true });
}

/**
 * V163 (F-214, „Meldungen am Ort“ für alle Stellen): Taugt ein Bedienelement als Ort einer Meldung? – sichtbar im
 * Fenster, nicht der Seiten-Rahmen eines Portals (iframe), keine große Fläche (die Meldung stünde sonst weit weg).
 */
export const ANCHOR_MAX_H = 160;
export function anchorFits(r: { width: number; height: number; top: number; bottom: number }, tag: string, viewH: number): boolean {
  if (tag.toUpperCase() === 'IFRAME' || tag.toUpperCase() === 'WEBVIEW' || tag.toUpperCase() === 'BODY') return false;
  return r.width > 0 && r.height > 0 && r.height < ANCHOR_MAX_H && r.bottom > 0 && r.top < viewH;
}

/**
 * V165 (F-214 Rest, Hintergrund-Meldungen): Lage eines Hinweises unter seinem festen Ort (z. B. „Neue Version“ unter
 * der Hilfe „?“) – rechtsbündig zum Ort, ganz im Fenster (8 px Rand). `null` = kein Ort, Rückfall unten.
 */
export function placeBelow(
  r: { left: number; right: number; bottom: number; width: number; height: number } | null,
  w: number,
  viewW: number,
  viewH: number,
): { top: number; left: number } | null {
  if (!r || r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.bottom > viewH - 40) return null;
  const left = Math.max(8, Math.min(r.right - w, viewW - w - 8));
  return { top: Math.round(r.bottom + 6), left: Math.round(left) };
}

/**
 * V166 (offen aus V165): Stehen zwei Hinweise oben rechts (Begrüßung und „Neue Version“), darf der zweite den
 * ersten nicht überdecken – er rückt unter ihn. Passt er darunter nicht mehr ins Fenster, bleibt er, wo er war
 * (die Begrüßung verschwindet nach wenigen Sekunden von selbst).
 */
export function clearOf(
  at: { top: number; left: number },
  w: number,
  h: number,
  r: { top: number; left: number; right: number; bottom: number } | null,
  viewH: number,
): { top: number; left: number } {
  if (!r) return at;
  const hit = at.left < r.right && at.left + w > r.left && at.top < r.bottom && at.top + h > r.top;
  if (!hit) return at;
  const top = Math.round(r.bottom + 8);
  return top + h > viewH - 8 ? at : { top, left: at.left };
}

/**
 * V165 (F-214 Rest): fester Ort einer Hintergrund-Meldung in der Kopfleiste. Liegt das Element gerade unter
 * „weitere Elemente“ (eingeklappt, Breite 0), steht die Meldung an diesem Knopf der Leiste.
 */
export function barSpot(sel: string): Element | null {
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) return el;
  return el.closest('.toolbar')?.querySelector('.ovf__knob') ?? null;
}
